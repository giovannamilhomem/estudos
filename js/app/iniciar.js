'use strict';
// =====================================================================
// app/iniciar.js: Liga tudo: o relógio que atualiza a tela a cada instante (tick), o aviso de
// versão nova, a função iniciar() e o que fica exposto para os testes. A última linha chama
// iniciar().
// =====================================================================

let ultimoSeg = 0;
// roda 4 vezes por segundo: avança o pomodoro e atualiza os números ao vivo
function tick() {
  const now = Date.now();
  if (S && S.atual) {
    const t = avancarPomodoro(now);
    if (t) {
      if (rota() === 'timer') render();
      avisarTroca(t);
    }
    atualizarAoVivo();
  }
  if (rota() === 'amigos') atualizarAmigosVivo();
  // sala em dupla: liga para o usuário certo e atualiza os dois cronômetros
  if (SYNC_ATIVO) vigiarSala();
  if (rota() === 'sala') atualizarSalaVivo();
  if (now - ultimoSeg > 30000) {
    ultimoSeg = now;
    if (S) {
      checarLembrete();
      checarPrazos();
    }
  }
}

// avisa quando tem versão nova publicada (o iPhone pode manter a versão antiga aberta por dias)
let ultimaChecagem = 0;
// confere se tem versão nova do app (version.json)
async function checarVersao(forcar) {
  if (!forcar && Date.now() - ultimaChecagem < 5 * 60000) return;
  ultimaChecagem = Date.now();
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const v = (await r.json()).versao;
    const maior = (x, y) => {
      const a = String(x).split('.').map(Number),
        b = String(y).split('.').map(Number);
      for (let i = 0; i < 3; i++) {
        if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
      }
      return false;
    };
    if (v && maior(v, VERSAO) && !$('#aviso-versao')) {
      const d = document.createElement('div');
      d.id = 'aviso-versao';
      d.setAttribute('role', 'status');
      d.innerHTML =
        '<span>Nova versão do app (' +
        esc(v) +
        ')</span><button data-a="atualizar-app">Atualizar</button>';
      document.body.appendChild(d);
    }
  } catch (e) {
    /* sem internet */
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    checarVersao();
    if (S && S.atual) {
      pedirTelaLigada();
    }
    if (Sync.user) Sync.puxar();
    if (amigosOk() && (rota() === 'amigos' || rota() === 'inicio')) Amigos.carregar(true);
    if (S) {
      tick();
      renderSuave();
    }
  }
});

// começa o app: carrega os dados, entra na conta, desenha a tela e liga os relógios
async function iniciar() {
  decidirBoasVindas();
  S = carregar();
  if (SYNC_ATIVO) {
    view().innerHTML =
      '<div class="vazio carregando">' +
      '<span class="giro grande" aria-hidden="true"></span>Carregando…</div>';
    await Sync.iniciar();
    if (Sync.user) {
      chave = BASE_CHAVE + ':' + Sync.user.id;
      levarDadosParaConta(Sync.user.id);
      try {
        localStorage.setItem(BASE_CHAVE + ':ultimo-usuario', Sync.user.id);
      } catch (e) {
        /* */
      }
      S = carregar();
      const nome = (Sync.user.user_metadata || {}).nome;
      if (!S.perfil.nome && nome) S.perfil.nome = nome;
      Sync.puxar();
    }
  }
  if (window.EstudosCadernos && (!SYNC_ATIVO || Sync.user || semConta()))
    window.EstudosCadernos.iniciar(Sync.user ? Sync.user.id : 'local');
  render();
  if (S.atual && S.atual.rodando) pedirTelaLigada();
  setInterval(tick, 250);
  checarVersao(true);
  setInterval(() => {
    if (document.visibilityState === 'visible') checarVersao();
  }, 30 * 60000);
  setInterval(() => {
    if (Sync.user && document.visibilityState === 'visible') {
      Sync.puxar();
      if (rota() === 'amigos') Amigos.carregar(true);
    }
  }, 60000);
  let emMoldura = true;
  try {
    emMoldura = window.top !== window;
  } catch (e) {
    emMoldura = true;
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !emMoldura) {
    navigator.serviceWorker.register('sw.js').then(
      () => Push.checar(),
      () => {
        /* sem modo offline */
      }
    );
  } else Push.checar();
}

// exposto só para testes
window.EstudosCore = {
  get S() {
    return S;
  },
  salvar,
  render,
  renderSuave,
  toast,
  svg,
  I,
  esc,
  uid,
  abrirModal,
  fecharModal,
  confirmar,
  PALETA,
  tons,
  diaKey,
  fmtDur,
  fmtHora,
  MESES,
  Sync,
  ir,
  rotaAtual: rota,
  Amigos,
  AMG,
  botaoBaixar,
  progressoBaixar
};
window.__estudos = {
  Alarme: () => Alarme,
  get S() {
    return S;
  },
  set S(v) {
    S = v;
  },
  render,
  mesclar,
  nivelDe,
  resumoXP,
  avancarPomodoro,
  estudadoAgora,
  conquistasObtidas,
  Push
};

iniciar();

// ações dos botões desta parte
Object.assign(acoes, {
  // 1.13.1: apaga as cópias guardadas e pede o service worker novo antes de recarregar, para
  // não misturar arquivos da versão velha com os da nova
  'atualizar-app': async () => {
    gravarLocal();
    try {
      const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
      if (reg) await reg.update();
      if (window.caches) await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    } catch (e) {
      /* se não der, recarrega mesmo assim */
    }
    location.reload();
  }
});
