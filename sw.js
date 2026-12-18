// Service worker: deixa o app abrir mesmo sem internet.
const VERSAO = 'estudos-v1.14.0';
const ARQUIVOS = [
  './',
  'index.html',
  'style.css',
  'js/base.js',
  'js/cadernos/constantes.js',
  'js/cadernos/banco.js',
  'js/cadernos/sincronizacao.js',
  'js/cadernos/telas.js',
  'js/cadernos/codigo.js',
  'js/cadernos/texto-seguro.js',
  'js/cadernos/mapa-mental.js',
  'js/cadernos/exportar.js',
  'js/cadernos/escrita-a-mao.js',
  'js/cadernos/pdfs.js',
  'js/cadernos/janelas.js',
  'js/cadernos/flashcards.js',
  'js/cadernos/importar-flashcards.js',
  'js/cadernos/editor-texto.js',
  'js/cadernos/botao-mais.js',
  'js/cadernos/eventos.js',
  'js/app/visual.js',
  'js/app/estado.js',
  'js/app/consultas.js',
  'js/app/conquistas.js',
  'js/app/niveis.js',
  'js/app/cronometro.js',
  'js/app/interface.js',
  'js/app/inicio.js',
  'js/app/habitos.js',
  'js/app/planner.js',
  'js/app/dia.js',
  'js/app/planos.js',
  'js/app/plano.js',
  'js/app/meus-planos.js',
  'js/app/assunto.js',
  'js/app/calendario.js',
  'js/app/prazos.js',
  'js/app/semana.js',
  'js/app/revisao.js',
  'js/app/estatisticas.js',
  'js/app/amigos.js',
  'js/app/sala.js',
  'js/app/ajustes.js',
  'js/app/lembretes.js',
  'js/app/sincronizacao.js',
  'js/app/boasvindas.js',
  'js/app/eventos.js',
  'js/app/componentes.js',
  'js/app/menu.js',
  'js/app/iniciar.js',
  'lib/pdf.min.js',
  'lib/pdf.worker.min.js',
  'lib/highlight.min.js',
  'config.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'icons/icon-maskable-512.png',
  'icons/icon.svg'
];

self.addEventListener('install', (e) => {
  // 1.13.1: cache 'reload' busca tudo direto do site, nunca uma cópia velha guardada pelo navegador
  e.waitUntil(
    caches
      .open(VERSAO)
      .then((c) => c.addAll(ARQUIVOS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // nunca guarda as respostas do banco de dados
  if (url.hostname.endsWith('supabase.co') || url.hostname.endsWith('supabase.in')) return;

  if (url.origin === self.location.origin) {
    // arquivos do app: tenta a rede primeiro (para pegar atualizações), cai no cache se estiver offline
    e.respondWith(
      // 1.13.1: 'no-cache' confere com o site antes de usar a cópia do navegador. Antes, um
      // style.css velho podia vir junto com o JavaScript novo (o menu ficava sem estilo).
      fetch(req, { cache: 'no-cache' }).then((res) => {
        const copia = res.clone();
        caches.open(VERSAO).then((c) => c.put(req, copia));
        return res;
      }).catch(() => caches.match(req).then((r) => r || caches.match('index.html')))
    );
    return;
  }

  // fontes e biblioteca do Supabase: usa o cache e atualiza em segundo plano
  e.respondWith(
    caches.match(req).then((cache) => {
      const rede = fetch(req).then((res) => {
        if (res && (res.ok || res.type === 'opaque')) { const copia = res.clone(); caches.open(VERSAO).then((c) => c.put(req, copia)); }
        return res;
      }).catch(() => cache);
      return cache || rede;
    })
  );
});

// Lembretes push: chegam do Supabase (função "lembretes") mesmo com o app fechado
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (er) { d = { corpo: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Estudos', {
    body: d.corpo || '',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    tag: d.tag || 'estudos',
    data: { url: d.url || './' }
  }));
});

// tocar na notificação abre o app (na tela do lembrete, se tiver)
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs[0];
    if (!c) return self.clients.openWindow(url);
    return c.focus().then((w) => (url.includes('#') && w && w.navigate ? w.navigate(url).catch(() => w) : w));
  }));
});
