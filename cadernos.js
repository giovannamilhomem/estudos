'use strict';
// Cadernos: capas, páginas e blocos (texto, folha para escrever à mão, PDF, imagem,
// arquivo, áudio, link, checklist, tabela, flashcards e questionário).
(function () {
  const C = () => window.EstudosCore;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const svg = (inner, w) => C().svg(inner, w);
  const LIMITE_ARQUIVO = 50 * 1024 * 1024;

  // caixa de marcar animada (baseada em Uiverse.io, por andrew-manzyk)
  const CK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="1.5" width="21" height="21" rx="5" ry="5" stroke-width="3"></rect><polyline points="7 10 12 16 22 2" stroke-width="4"></polyline></g></svg>';
  const IC = {
    texto: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    folha: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    pdf: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/><path d="M9 13h6M9 17h4"/>',
    imagem: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    arquivo: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
    audio: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
    flash: '<rect x="3" y="7" width="13" height="12" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v9"/>',
    mapa: '<rect x="9" y="9.5" width="6" height="5" rx="2"/><circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="4" cy="19" r="2"/><circle cx="20" cy="19" r="2"/><path d="M9 10.5L5.5 6.3M15 10.5l3.5-4.2M9 13.5l-3.5 4.2M15 13.5l3.5 4.2"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7V14M12 18h.01"/>',
    check: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
    tabela: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>',
    adesivo: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 10h.01M15 10h.01"/>',
    caneta: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    marca: '<path d="M9 15l-4 4h6l1-1M9 15l8-8 3 3-8 8z"/>',
    borracha: '<path d="M8 20h12M5 15l9-9 5 5-9 9H8z"/>',
    desfazer: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
    refazer: '<path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"/>',
    menu: '<circle cx="12" cy="5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="19" r="1.2" fill="currentColor"/>',
    busca: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    cima: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    baixo: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    codigo: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
    desafio: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
    rodar: '<path d="M7 4v16l13-8z" fill="currentColor" stroke="none"/>',
    olho: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    atualizar: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
    copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    mao: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3 14a1.5 1.5 0 0 1 2.5-1.7L8 15"/>'
  };

  const ESTAMPAS = [['lisa', 'Lisa'], ['bolinha', 'Bolinha'], ['listra', 'Listra'], ['xadrez', 'Xadrez'], ['grade', 'Grade'], ['foto', 'Foto']];
  const MODELOS = [['lisa', 'Lisa'], ['pautada', 'Pautada'], ['quadriculada', 'Quadriculada'], ['pontilhada', 'Pontilhada'], ['cornell', 'Cornell']];
  const EMOJIS_PADRAO = ['📚', '🩺', '🧠', '✏️', '💡', '🎮', '🎨', '🧪', '🌍', '💻', '🌿', '☕', '⭐', '❤️', '🎵', '📐'];
  const CORES_TINTA = ['#1E1B3A', '#6B6880', '#FFFFFF', '#5B4BDB', '#2F6FB5', '#0E8FA3', '#1E7A4F', '#7CB342', '#E08A00', '#C2412F', '#C2417A', '#8B5A2B'];
  const CORES_MARCA = ['#FFE066', '#FFC48A', '#FFB3C7', '#D6C2FF', '#A7D3FF', '#9BE7A1', '#B8F2E6', '#E0E0E0'];
  const PAPEIS = [['branco', 'Branco', '#FFFFFF'], ['creme', 'Creme', '#FFF8E7'], ['cinza', 'Cinza', '#F1F1F5'], ['rosa', 'Rosa', '#FFF0F4'], ['azul', 'Azul', '#EEF5FF'], ['menta', 'Menta', '#EAF8F1'], ['escuro', 'Escuro', '#26233A']];
  const LINGUAGENS = [['python', 'Python'], ['javascript', 'JavaScript'], ['cpp', 'C++'], ['c', 'C'], ['java', 'Java'], ['csharp', 'C#'], ['xml', 'HTML'], ['css', 'CSS'], ['sql', 'SQL'], ['bash', 'Terminal'], ['json', 'JSON'], ['plaintext', 'Texto']];
  const RODA = { python: true, javascript: true };
  const ESP = { caneta: [0.0015, 0.0022, 0.0032, 0.0046, 0.0066], lapis: [0.0018, 0.0026, 0.0036, 0.005, 0.007], pincel: [0.0028, 0.004, 0.0058, 0.008, 0.011], marca: [0.012, 0.018, 0.026, 0.036, 0.05] };

  // ------------------------------------------------------------------
  // Banco local (IndexedDB) — páginas e arquivos ficam aqui
  // ------------------------------------------------------------------
  let db = null, usuario = 'local', pronto = false, carregando = null;
  const paginas = new Map();
  const memBlobs = new Map();
  const urls = new Map();
  let sujas = new Set();
  let ultimoPull = 0;

  function abrirDB(nome) {
    return new Promise((res, rej) => {
      let r;
      try { r = indexedDB.open(nome, 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => {
        const d = r.result;
        ['paginas', 'arqmeta', 'arqblob'].forEach((s) => { if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' }); });
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  const req = (store, mode, fn) => new Promise((res, rej) => {
    if (!db) { res(undefined); return; }
    try {
      const t = db.transaction(store, mode);
      const r = fn(t.objectStore(store));
      t.oncomplete = () => res(r ? r.result : undefined);
      t.onerror = () => rej(t.error);
    } catch (e) { rej(e); }
  });
  const idbGet = (s, k) => req(s, 'readonly', (o) => o.get(k));
  const idbAll = (s) => req(s, 'readonly', (o) => o.getAll());
  const idbPut = (s, v) => req(s, 'readwrite', (o) => o.put(v)).catch(() => {});

  async function iniciar(uidUsuario) {
    const alvo = uidUsuario || 'local';
    if (pronto && usuario === alvo) return;
    if (carregando && usuario === alvo) return carregando;
    usuario = alvo; pronto = false;
    paginas.clear(); sujas = new Set(); ultimoPull = 0;
    urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); pdfDocs.clear();
    carregando = (async () => {
      try { db = await abrirDB('estudos-' + alvo); } catch (e) { db = null; }
      try {
        const lista = (await idbAll('paginas')) || [];
        lista.forEach((p) => paginas.set(p.id, p));
        const m1 = await idbGet('meta', 'sujas'); if (m1 && Array.isArray(m1.v)) sujas = new Set(m1.v);
        const m2 = await idbGet('meta', 'ultimoPull'); if (m2) ultimoPull = m2.v || 0;
      } catch (e) { /* começa vazio */ }
      pronto = true; carregando = null;
      if (C().rotaAtual() === 'cadernos') C().render();
      sincronizar();
      reenviarArquivos();
    })();
    return carregando;
  }

  function guardarSujas() { idbPut('meta', { k: 'sujas', v: Array.from(sujas) }); }

  // ------------------------------------------------------------------
  // Páginas
  // ------------------------------------------------------------------
  function paginasDe(cadId) {
    return Array.from(paginas.values()).filter((p) => p.cadernoId === cadId && !p.apagado).sort((a, b) => a.ordem - b.ordem || a.criadoEm - b.criadoEm);
  }
  function novaPagina(cadId, titulo, blocos) {
    const lista = paginasDe(cadId);
    const p = {
      id: uid(), cadernoId: cadId, titulo: titulo || '', ordem: lista.length ? lista[lista.length - 1].ordem + 1 : 1,
      blocos: blocos || [{ id: uid(), t: 'texto', html: '' }], criadoEm: Date.now(), atualizadoEm: Date.now(), apagado: false
    };
    paginas.set(p.id, p);
    gravarPagina(p);
    tocarCaderno(cadId);
    return p;
  }
  function gravarPagina(p) {
    p.atualizadoEm = Date.now();
    idbPut('paginas', p);
    sujas.add(p.id); guardarSujas();
    agendarEnvio();
  }
  let tGravar = null, paginaPendente = null;
  function gravarDepois(p) {
    paginaPendente = p;
    clearTimeout(tGravar);
    tGravar = setTimeout(() => { if (paginaPendente) gravarPagina(paginaPendente); paginaPendente = null; }, 700);
  }
  function gravarAgora() {
    lerTextosAbertos();
    if (paginaPendente) { clearTimeout(tGravar); gravarPagina(paginaPendente); paginaPendente = null; }
  }

  // ------------------------------------------------------------------
  // Cadernos (metadados ficam no estado principal e sincronizam com ele)
  // ------------------------------------------------------------------
  const cadernos = () => (C().S.cadernos || []).filter((c) => !c.apagado);
  const acharCaderno = (id) => (C().S.cadernos || []).find((c) => c.id === id);
  function tocarCaderno(id) {
    const c = acharCaderno(id);
    if (c) { c.atualizadoEm = Date.now(); C().salvar(); }
  }

  // ------------------------------------------------------------------
  // Arquivos (PDF, imagens, áudio, qualquer arquivo)
  // ------------------------------------------------------------------
  async function adicionarArquivo(file, nome) {
    if (file.size > LIMITE_ARQUIVO) { C().toast('Arquivo muito grande (máximo 50 MB)'); return null; }
    const id = uid();
    const meta = { id, nome: nome || file.name || 'arquivo', tipo: file.type || 'application/octet-stream', tamanho: file.size, enviado: false, criadoEm: Date.now() };
    if (db) { await idbPut('arqblob', { id, blob: file }); await idbPut('arqmeta', meta); } else memBlobs.set(id, file);
    enviarArquivo(meta);
    return meta;
  }
  async function enviarArquivo(meta) {
    const Sy = C().Sync;
    if (!Sy.cli || !Sy.user || meta.enviado) return;
    try {
      const reg = await idbGet('arqblob', meta.id);
      const blob = reg ? reg.blob : memBlobs.get(meta.id);
      if (!blob) return;
      const { error } = await Sy.cli.storage.from('arquivos').upload(Sy.user.id + '/' + meta.id, blob, { upsert: true, contentType: meta.tipo });
      if (error) throw error;
      meta.enviado = true;
      idbPut('arqmeta', meta);
    } catch (e) { /* tenta de novo depois */ }
  }
  async function reenviarArquivos() {
    const Sy = C().Sync;
    if (!Sy.cli || !Sy.user || !db) return;
    const metas = (await idbAll('arqmeta')) || [];
    for (const m of metas) if (!m.enviado) await enviarArquivo(m);
  }
  async function obterBlob(id) {
    const reg = await idbGet('arqblob', id).catch(() => null);
    if (reg && reg.blob) return reg.blob;
    if (memBlobs.has(id)) return memBlobs.get(id);
    const Sy = C().Sync;
    if (Sy.cli && Sy.user) {
      try {
        const { data, error } = await Sy.cli.storage.from('arquivos').download(Sy.user.id + '/' + id);
        if (error) throw error;
        if (data) { idbPut('arqblob', { id, blob: data }); return data; }
      } catch (e) { /* sem conexão */ }
    }
    return null;
  }
  async function urlDe(id) {
    if (urls.has(id)) return urls.get(id);
    const b = await obterBlob(id);
    if (!b) return null;
    const u = URL.createObjectURL(b);
    urls.set(id, u);
    return u;
  }
  const tamanhoTxt = (n) => n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

  async function reduzirImagem(file, max) {
    try {
      if (!/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type) || file.size < 400 * 1024) return file;
      const url = URL.createObjectURL(file);
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const esc2 = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * esc2); cv.height = Math.round(img.naturalHeight * esc2);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.85));
      return blob ? new File([blob], (file.name || 'imagem').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
    } catch (e) { return file; }
  }

  // ------------------------------------------------------------------
  // Sincronização das páginas com o Supabase
  // ------------------------------------------------------------------
  let tEnvio = null, enviando = false;
  function agendarEnvio() { clearTimeout(tEnvio); tEnvio = setTimeout(enviar, 2000); }
  async function enviar() {
    const Sy = C().Sync;
    if (!Sy.cli || !Sy.user || !sujas.size) return;
    if (enviando) { agendarEnvio(); return; }
    enviando = true;
    const ids = Array.from(sujas);
    const linhas = ids.map((id) => paginas.get(id)).filter(Boolean).map((p) => ({ id: p.id, user_id: Sy.user.id, caderno_id: p.cadernoId, dados: p, atualizado_em: p.atualizadoEm, apagado: !!p.apagado }));
    try {
      for (let i = 0; i < linhas.length; i += 20) {
        const { error } = await Sy.cli.from('paginas').upsert(linhas.slice(i, i + 20));
        if (error) throw error;
      }
      ids.forEach((id) => sujas.delete(id));
      guardarSujas();
    } catch (e) { setTimeout(agendarEnvio, 20000); }
    enviando = false;
  }
  async function sincronizar() {
    const Sy = C().Sync;
    if (!pronto || !Sy.cli || !Sy.user) return;
    try {
      const { data, error } = await Sy.cli.from('paginas').select('id, dados, atualizado_em').eq('user_id', Sy.user.id).gt('atualizado_em', Math.max(0, ultimoPull - 10 * 60 * 1000));
      if (error) throw error;
      let mudou = false, maior = ultimoPull;
      (data || []).forEach((linha) => {
        const local = paginas.get(linha.id);
        maior = Math.max(maior, Number(linha.atualizado_em) || 0);
        if (!local || (Number(linha.atualizado_em) > local.atualizadoEm && !sujas.has(linha.id))) {
          if (editando && editando.id === linha.id) return;
          paginas.set(linha.id, linha.dados); idbPut('paginas', linha.dados); mudou = true;
        }
      });
      ultimoPull = maior; idbPut('meta', { k: 'ultimoPull', v: ultimoPull });
      if (mudou && C().rotaAtual() === 'cadernos' && !editando) C().render();
    } catch (e) { /* tenta depois */ }
    enviar();
  }

  // ------------------------------------------------------------------
  // Capas
  // ------------------------------------------------------------------
  function fundoEstampa(cor, est) {
    let s = 'background-color:' + cor + ';';
    if (est === 'bolinha') s += 'background-image:radial-gradient(rgba(255,255,255,.32) 2.5px,transparent 3px);background-size:18px 18px;';
    if (est === 'listra') s += 'background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.2) 0 10px,transparent 10px 20px);';
    // grade dupla baseada em Uiverse.io, por kennyotsu-monochromia
    if (est === 'grade') s += 'background-image:linear-gradient(0deg,transparent 24%,rgba(255,255,255,.22) 25%,rgba(255,255,255,.22) 26%,transparent 27%,transparent 74%,rgba(255,255,255,.22) 75%,rgba(255,255,255,.22) 76%,transparent 77%,transparent),linear-gradient(90deg,transparent 24%,rgba(255,255,255,.22) 25%,rgba(255,255,255,.22) 26%,transparent 27%,transparent 74%,rgba(255,255,255,.22) 75%,rgba(255,255,255,.22) 76%,transparent 77%,transparent);background-size:44px 44px;';
    if (est === 'xadrez') s += 'background-image:linear-gradient(rgba(255,255,255,.15) 50%,transparent 50%),linear-gradient(90deg,rgba(255,255,255,.15) 50%,transparent 50%);background-size:28px 28px;';
    return s;
  }
  function capaHTML(c, grande) {
    const cat = (C().S.categorias || []).find((x) => x.id === c.categoriaId);
    const n = paginasDe(c.id).length;
    return '<div class="capa' + (grande ? ' grande' : '') + '" style="' + fundoEstampa(c.cor, c.estampa) + '"' + (c.estampa === 'foto' && c.fotoId ? ' data-capa-foto="' + esc(c.fotoId) + '"' : '') + '>' +
      '<span class="lombada"></span>' +
      (c.emoji ? '<span class="capa-emoji">' + esc(c.emoji) + '</span>' : '<span></span>') +
      '<span class="capa-nome"><span class="tiny bold" style="color:var(--ink-2)">' + esc(cat ? cat.nome : 'Caderno') + '</span><span class="capa-titulo">' + esc(c.nome) + '</span>' + (grande ? '' : '<span class="tiny muted">' + n + (n === 1 ? ' página' : ' páginas') + '</span>') + '</span></div>';
  }
  async function hidratarCapas() {
    for (const el of $$('[data-capa-foto]')) {
      const u = await urlDe(el.dataset.capaFoto);
      if (u) { el.style.backgroundImage = 'url("' + u + '")'; el.style.backgroundSize = 'cover'; el.style.backgroundPosition = 'center'; }
    }
  }

  // ------------------------------------------------------------------
  // Telas
  // ------------------------------------------------------------------
  let editando = null;

  function render(param) {
    editando = null;
    pararFolhas();
    if (!pronto) { iniciar(usuario); return '<h1>Cadernos</h1><div class="vazio carregando"><span class="giro grande" aria-hidden="true"></span>Abrindo seus cadernos…</div>'; }
    if (param && param.indexOf('caderno-') === 0) return telaCaderno(param.slice(8));
    if (param && param.indexOf('pagina-') === 0) return telaPagina(param.slice(7));
    return telaLista();
  }

  function textoDaPagina(p) {
    return (p.titulo || '') + ' ' + p.blocos.map((b) => b.t === 'texto' ? String(b.html || '').replace(/<[^>]+>/g, ' ') : b.t === 'checklist' ? (b.itens || []).map((i) => i.t).join(' ') : b.t === 'flashcards' ? (b.cards || []).map((c) => c.f + ' ' + c.v).join(' ') : b.t === 'mapa' ? mapaParaTexto(b.raiz) : b.t === 'arquivo' || b.t === 'imagem' ? (b.nome || b.legenda || '') : b.t === 'codigo' ? (b.codigo || '') : b.t === 'desafio' ? (b.enunciado || '') + ' ' + (b.codigo || '') : '').join(' ');
  }

  function telaLista() {
    const lista = cadernos();
    let h = '<div class="row between"><h1>Cadernos</h1><button class="btn peq" data-c="novo-caderno">+ Novo</button></div>';
    h += '<label class="busca">' + svg(IC.busca, 18) + '<input type="search" data-cbusca placeholder="Buscar em cadernos e páginas" aria-label="Buscar"></label>';
    if (!lista.length) {
      h += '<div class="card vazio-convite"><span class="vc-ic" aria-hidden="true">📒</span><span class="bold">Crie seu primeiro caderno</span><span class="small muted">Dá para digitar, escrever à mão, anexar PDFs, fotos, áudios e montar flashcards e questionários.</span><button class="btn peq" data-c="novo-caderno">+ Novo caderno</button></div>';
      return h;
    }
    h += '<div class="capas" id="grade-capas">';
    lista.forEach((c) => {
      const texto = (c.nome + ' ' + paginasDe(c.id).map(textoDaPagina).join(' ')).toLowerCase().slice(0, 20000);
      h += '<a href="#caderno-' + c.id + '" class="capa-link" data-busca-txt="' + esc(texto) + '">' + capaHTML(c) + '</a>';
    });
    h += '</div><div id="busca-paginas" class="col"></div>';
    const recentes = Array.from(paginas.values()).filter((p) => !p.apagado && acharCaderno(p.cadernoId) && !acharCaderno(p.cadernoId).apagado).sort((a, b) => b.atualizadoEm - a.atualizadoEm).slice(0, 5);
    if (recentes.length) {
      h += '<h2 id="titulo-recentes">Recentes</h2><div class="card" id="lista-recentes" style="padding:4px 14px">' + recentes.map((p) => linhaPagina(p, true)).join('') + '</div>';
    }
    return h;
  }

  function iconeBloco(p) {
    const tipos = p.blocos.map((b) => b.t);
    if (tipos.some((t) => t === 'folha' && p.blocos.find((b) => b.t === 'folha' && b.fundo))) return ['pdf', '#FDE7E4', '#A33A2A'];
    if (tipos.includes('folha')) return ['folha', '#ECE9FF', '#3B2FA8'];
    if (tipos.includes('codigo') || tipos.includes('desafio')) return ['codigo', '#1E1B3A', '#C9C4F0'];
    if (tipos.includes('quiz')) return ['quiz', '#FFF1DC', '#7A4A00'];
    if (tipos.includes('flashcards')) return ['flash', '#FFF1DC', '#7A4A00'];
    if (tipos.includes('imagem')) return ['imagem', '#DDF3EC', '#0E6B55'];
    return ['texto', '#ECE9FF', '#3B2FA8'];
  }
  function linhaPagina(p, comCaderno) {
    const ic = iconeBloco(p);
    const cad = acharCaderno(p.cadernoId);
    const d = new Date(p.atualizadoEm);
    const resumo = textoDaPagina(p).replace(/\s+/g, ' ').trim().replace(p.titulo || '', '').trim().slice(0, 80);
    return '<a href="#pagina-' + p.id + '" class="lista-item" style="gap:12px"><span class="ic-quad" style="background:' + ic[1] + ';color:' + ic[2] + '">' + svg(IC[ic[0]], 20) + '</span><span style="flex:1;min-width:0"><span class="bold" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(p.titulo || 'Sem título') + '</span><span class="small muted" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
      (comCaderno && cad ? esc(cad.nome) + ' · ' : '') + d.getDate() + '/' + String(d.getMonth() + 1).padStart(2, '0') + (resumo ? ' · ' + esc(resumo) : '') + '</span></span></a>';
  }

  function filtrarBusca(q) {
    q = q.trim().toLowerCase();
    $$('[data-busca-txt]').forEach((el) => { el.style.display = !q || el.dataset.buscaTxt.indexOf(q) >= 0 ? '' : 'none'; });
    const box = $('#busca-paginas'); if (!box) return;
    const rec = $('#lista-recentes'), tr = $('#titulo-recentes');
    if (rec) rec.style.display = q ? 'none' : ''; if (tr) tr.style.display = q ? 'none' : '';
    if (!q) { box.innerHTML = ''; return; }
    const achadas = Array.from(paginas.values()).filter((p) => !p.apagado && acharCaderno(p.cadernoId) && !acharCaderno(p.cadernoId).apagado && textoDaPagina(p).toLowerCase().indexOf(q) >= 0).slice(0, 20);
    box.innerHTML = '<h2>Páginas encontradas</h2>' + (achadas.length ? '<div class="card" style="padding:4px 14px">' + achadas.map((p) => linhaPagina(p, true)).join('') + '</div>' : '<div class="card vazio">Nada encontrado.</div>');
  }

  function telaCaderno(id) {
    const c = acharCaderno(id);
    if (!c || c.apagado) return '<div class="row"><a class="icon-btn" href="#cadernos" aria-label="Voltar">' + svg(C().I.back) + '</a><h1>Caderno não encontrado</h1></div>';
    const lista = paginasDe(id);
    let h = '<div class="row"><a class="icon-btn" href="#cadernos" aria-label="Voltar aos cadernos">' + svg(C().I.back) + '</a><h1 style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c.nome) + '</h1><button class="icon-btn" data-c="exportar-caderno" data-id="' + c.id + '" aria-label="Exportar caderno (PDF ou Markdown)">' + svg('<path d="M12 4v11M7 10l5 5 5-5M5 19h14"/>', 20) + '</button><button class="btn peq claro" data-c="editar-capa" data-id="' + c.id + '">Editar capa</button></div>';
    h += '<div class="caderno-topo">' + capaHTML(c, true) + '<div class="col" style="flex:1;gap:8px"><div class="small muted">' + lista.length + (lista.length === 1 ? ' página' : ' páginas') + '</div>' +
      '<button class="btn bloco" data-c="nova-pagina" data-id="' + c.id + '" data-tipo="texto">' + svg(IC.texto, 18) + 'Página para digitar</button>' +
      '<button class="btn bloco claro" data-c="nova-pagina" data-id="' + c.id + '" data-tipo="folha">' + svg(IC.folha, 18) + 'Folha para escrever</button>' +
      '<label class="btn bloco contorno">' + svg(IC.pdf, 18) + 'Importar PDF<input type="file" accept="application/pdf,.pdf" class="sr-only" data-carq="pdf-novo" data-id="' + c.id + '"></label></div></div>';
    if (!lista.length) h += '<div class="card vazio-convite"><span class="vc-ic" aria-hidden="true">✏️</span><span class="bold">Escreva a primeira página</span><span class="small muted">Este caderno ainda está vazio. Comece com uma página para digitar; depois dá para juntar folhas de escrever à mão e PDFs.</span><button class="btn peq" data-c="nova-pagina" data-id="' + c.id + '" data-tipo="texto">+ Primeira página</button></div>';
    else {
      h += '<div class="card" style="padding:4px 14px">';
      lista.forEach((p, i) => {
        h += '<div class="row" style="gap:4px">' + '<div style="flex:1;min-width:0">' + linhaPagina(p, false) + '</div>' +
          '<button class="icon-btn mini" data-c="mover-pagina" data-id="' + p.id + '" data-d="-1" aria-label="Subir página" ' + (i === 0 ? 'disabled' : '') + '>' + svg(IC.cima, 16) + '</button>' +
          '<button class="icon-btn mini" data-c="mover-pagina" data-id="' + p.id + '" data-d="1" aria-label="Descer página" ' + (i === lista.length - 1 ? 'disabled' : '') + '>' + svg(IC.baixo, 16) + '</button>' +
          '<button class="icon-btn mini" data-c="apagar-pagina" data-id="' + p.id + '" aria-label="Apagar página">' + svg(IC.lixo, 16) + '</button></div>';
      });
      h += '</div>';
    }
    return h;
  }

  // ---------- página ----------
  let ui = { modo: 'digitar', ferr: 'caneta', corCaneta: '#1E1B3A', corMarca: '#FFE066', esp: 2, espMarca: 2, espBorr: 1, borrParcial: false, forma: 'linha', formaCheia: false, autoForma: true, adesTam: 1, adesSel: null, coresExtra: [], coresMarcaExtra: [], txtTam: 1, canetaVista: false, painelTxt: null, emoji: '⭐', soCaneta: false, blocoAtual: null, zoom: 1, v15: true };
  try { const s = JSON.parse(localStorage.getItem('estudos:cadernos-ui') || '{}'); Object.assign(ui, s, { blocoAtual: null, painelTxt: null }); if (!s.v15 && typeof s.esp === 'number') ui.esp = [1, 2, 4][s.esp] == null ? 2 : [1, 2, 4][s.esp]; ui.v15 = true; ui.zoom = Math.min(8, Math.max(1, Number(ui.zoom) || 1)); } catch (e) { /* */ }
  const guardarUi = () => { try { localStorage.setItem('estudos:cadernos-ui', JSON.stringify(Object.fromEntries(['ultimaLang', 'modo', 'ferr', 'corCaneta', 'corMarca', 'esp', 'espMarca', 'espBorr', 'borrParcial', 'forma', 'formaCheia', 'autoForma', 'adesTam', 'adesSel', 'coresExtra', 'coresMarcaExtra', 'txtTam', 'canetaVista', 'lacoModo', 'emoji', 'soCaneta', 'zoom', 'v15'].map((k) => [k, ui[k]])))); } catch (e) { /* */ } };
  let desfazer = [], refazer = [];

  function telaPagina(id) {
    const p = paginas.get(id);
    if (!p || p.apagado) return '<div class="row"><a class="icon-btn" href="#cadernos" aria-label="Voltar">' + svg(C().I.back) + '</a><h1>Página não encontrada</h1></div>';
    editando = p;
    if (!telaPagina.ultima || telaPagina.ultima !== id) { desfazer = []; refazer = []; telaPagina.ultima = id; }
    const cad = acharCaderno(p.cadernoId);
    const S = C().S;
    let h = '<div class="pg-topo"><a class="icon-btn" href="#caderno-' + p.cadernoId + '" aria-label="Voltar ao caderno">' + svg(C().I.back) + '</a>' +
      '<input class="pg-titulo" data-pg-titulo value="' + esc(p.titulo) + '" placeholder="Título da página" aria-label="Título da página">' +
      (S.atual ? '<a href="#timer" class="pill" style="background:var(--noite);color:#fff">' + svg(C().I.clock, 14) + '<span id="vivo-mini">…</span></a>' : '') +
      '<button class="icon-btn" data-c="exportar-pagina" data-id="' + p.id + '" aria-label="Exportar página (PDF ou Markdown)">' + svg('<path d="M12 4v11M7 10l5 5 5-5M5 19h14"/>', 20) + '</button></div>';
    h += '<div class="row between"><span class="tiny muted">' + esc(cad ? cad.nome : '') + '</span><div class="seg" style="width:220px" role="group" aria-label="Modo"><button class="' + (ui.modo === 'digitar' ? 'on' : '') + '" data-c="modo" data-v="digitar" aria-pressed="' + (ui.modo === 'digitar') + '">Digitar</button><button class="' + (ui.modo === 'escrever' ? 'on' : '') + '" data-c="modo" data-v="escrever" aria-pressed="' + (ui.modo === 'escrever') + '">Escrever</button></div></div>';
    h += '<div class="pg-blocos' + (ui.modo === 'escrever' ? ' escrevendo' : '') + (ui.soCaneta ? ' so-caneta' : '') + '" id="pg-blocos">';
    p.blocos.forEach((b, i) => { h += blocoHTML(b, i, p); });
    h += '<button class="add-bloco" data-c="inserir">' + svg(C().I.plus, 18) + ' Inserir</button></div>';
    h += barraHTML();
    return h;
  }

  const FERRAMENTAS = [['caneta', 'Caneta'], ['lapis', 'Lápis'], ['pincel', 'Caneta-tinteiro'], ['marca', 'Marca-texto'], ['forma', 'Formas'], ['texto', 'Texto'], ['laco', 'Laço (selecionar e mover)'], ['borracha', 'Borracha'], ['adesivo', 'Adesivos']];
  const FORMAS = [['linha', 'Linha'], ['seta', 'Seta'], ['ret', 'Retângulo'], ['elipse', 'Círculo'], ['balao', 'Balão']];
  const ETIQUETAS = [['IMPORTANTE', '#FFD6DE', '#A3315F'], ['REVISAR', '#FFF0C2', '#7A4D00'], ['PROVA', '#E1DCFF', '#3B2FA8'], ['DÚVIDA', '#D8ECFF', '#1F5A96'], ['FEITO ✓', '#D7F5E7', '#0E6B55'], ['DICA', '#FFE3CC', '#9A4A12'], ['DEFINIÇÃO', '#EDE7F6', '#4A3B8C'], ['FÓRMULA', '#E3F2FD', '#0D4F8B'], ['EXEMPLO', '#F1F8E9', '#33691E'], ['ATENÇÃO', '#FFE0B2', '#8A3B00']];
  const EMOJIS_ADESIVO = ['⭐', '❤️', '✅', '❗', '❓', '💡', '📌', '🔥', '🎯', '📝', '👀', '😊', '🥳', '🌸', '☕', '🧠', '📚', '✨', '👉', '⚠️'];
  const CORES_TEXTO = ['#1E1B3A', '#5B4BDB', '#2F6FB5', '#138A6E', '#E08A00', '#C2412F', '#C2417A', '#8A8799'];
  const FUNDOS_TEXTO = ['#FFE066', '#9BE7A1', '#FFB3C7', '#A7D3FF', '#D6C2FF', '#FFC48A'];
  const icFerr = (k) => ({
    lapis: '<path d="M4 20l1.2-4.6L15.6 5a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M5.2 15.4l3.4 3.4M14 6.6l3.4 3.4"/>',
    pincel: '<path d="M14.5 4.5l5 5L10 19H5v-5z"/><path d="M12 7l5 5M5 19l4-4"/>',
    forma: '<rect x="3.5" y="11" width="8" height="8" rx="1.5"/><circle cx="16" cy="8" r="4.5"/>',
    texto: '<path d="M5 6V4.5h14V6M12 4.5v15M9 19.5h6"/>',
    laco: '<path d="M12 4c4.4 0 8 2.2 8 5s-3.6 5-8 5-8-2.2-8-5 3.6-5 8-5z" stroke-dasharray="3 2.5"/><path d="M8 13.5c-1 1.5-.5 3.5 1.5 4 1.4.4 2.2 1.5 2 2.5"/>'
  }[k]);
  const svgFerr = (k) => (IC[k] ? svg(IC[k], 18) : svg(icFerr(k), 18));
  function coresComExtras(base, extras) { return base.concat((extras || []).filter((c) => base.indexOf(c) < 0)).slice(0, base.length + 4); }

  function barraHTML() {
    let h = '', topo = '';
    if (ui.modo === 'digitar') {
      const p = ui.painelTxt;
      if (p === 'cor' || p === 'fundo') {
        const lista = p === 'cor' ? CORES_TEXTO : FUNDOS_TEXTO;
        topo = '<div class="pg-opcoes"><span class="tiny" style="opacity:.75;margin-right:4px">' + (p === 'cor' ? 'Cor do texto' : 'Marca-texto') + '</span>' +
          lista.map((c) => '<button class="cor" style="background:' + c + '" data-fmt="' + p + '" data-v="' + c + '" aria-label="Cor ' + c + '"></button>').join('') +
          '<button class="fbtn" data-fmt="' + p + '" data-v="" aria-label="Tirar cor" title="Tirar cor">' + svg('<circle cx="12" cy="12" r="8"/><path d="M6.5 17.5l11-11"/>', 18) + '</button></div>';
      }
      h += '<button class="fbtn" data-fmt="bold" aria-label="Negrito"><b>B</b></button><button class="fbtn" data-fmt="italic" aria-label="Itálico"><i>I</i></button><button class="fbtn" data-fmt="underline" aria-label="Sublinhado"><u>U</u></button>' +
        '<button class="fbtn" data-fmt="strikeThrough" aria-label="Riscado"><s>S</s></button>' +
        '<button class="fbtn" data-fmt="normal" aria-label="Texto normal" style="font-weight:700;font-size:15px">Aa</button>' +
        '<button class="fbtn" data-fmt="h2" aria-label="Título grande" style="font-weight:800">H1</button><button class="fbtn" data-fmt="h3" aria-label="Subtítulo">H2</button>' +
        '<button class="fbtn" data-fmt="insertUnorderedList" aria-label="Lista com marcadores">' + svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', 18) + '</button>' +
        '<button class="fbtn" data-fmt="insertOrderedList" aria-label="Lista numerada">' + svg('<path d="M10 6h10M10 12h10M10 18h10M4 4.5h1.5V9M4 9h3M4 14.5c0-.8.7-1.3 1.5-1.3s1.5.5 1.5 1.2c0 1.3-3 2.1-3 3.6h3"/>', 18) + '</button>' +
        '<button class="fbtn" data-fmt="recuo-menos" aria-label="Diminuir recuo da lista">' + svg('<path d="M11 6h9M11 12h9M11 18h9M7 9l-3 3 3 3"/>', 18) + '</button>' +
        '<button class="fbtn" data-fmt="recuo-mais" aria-label="Aumentar recuo da lista">' + svg('<path d="M11 6h9M11 12h9M11 18h9M4 9l3 3-3 3"/>', 18) + '</button>' +
        '<button class="fbtn" data-fmt="toggle" aria-label="Lista suspensa (abre e fecha)">' + svg('<path d="M4 5l4 3-4 3z" fill="currentColor"/><path d="M11 8h9M8 14h12M8 19h12"/>', 18) + '</button>' +
        '<button class="fbtn" data-fmt="quote" aria-label="Citação ou destaque">' + svg('<path d="M5 18V9a4 4 0 0 1 4-4M13 18V9a4 4 0 0 1 4-4"/>', 18) + '</button>' +
        '<button class="fbtn" data-fmt="divisor" aria-label="Linha divisória">' + svg('<path d="M3 12h18"/><path d="M8 6h8M8 18h8" opacity=".45"/>', 18) + '</button>' +
        '<button class="fbtn' + (p === 'cor' ? ' on' : '') + '" data-fmt="painel" data-v="cor" aria-label="Cor do texto"><span style="font-weight:800;border-bottom:3px solid #C2417A;line-height:1">A</span></button>' +
        '<button class="fbtn' + (p === 'fundo' ? ' on' : '') + '" data-fmt="painel" data-v="fundo" aria-label="Marca-texto"><span style="background:#FFE066;padding:0 4px;border-radius:3px;color:#1E1B3A">A</span></button>' +
        '<button class="fbtn" data-fmt="code" aria-label="Código no meio do texto">' + svg(IC.codigo, 18) + '</button>' +
        '<button class="fbtn" data-fmt="virar-codigo" aria-label="Virar bloco de código (com cores)">' + svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 10l-2 2 2 2M14 10l2 2-2 2"/>', 18) + '</button>' +
        '<button class="fbtn" data-fmt="removeFormat" aria-label="Limpar formatação">' + svg('<path d="M6 5h12M12 5l-3 14M15 13l5 5M20 13l-5 5"/>', 18) + '</button>';
    } else {
      // linha de opções da ferramenta escolhida
      let op = '';
      const f = ui.ferr;
      if (['caneta', 'lapis', 'pincel', 'forma', 'texto', 'marca'].includes(f)) {
        const ehMarca = f === 'marca';
        const cores = ehMarca ? coresComExtras(CORES_MARCA, ui.coresMarcaExtra) : coresComExtras(CORES_TINTA, ui.coresExtra);
        const atual = ehMarca ? ui.corMarca : ui.corCaneta;
        op += cores.map((c) => '<button class="cor' + (c === atual ? ' on' : '') + '" style="background:' + c + (c.toUpperCase() === '#FFFFFF' ? ';box-shadow:inset 0 0 0 1px #888' : '') + '" data-c="cor" data-v="' + c + '" aria-label="Cor ' + c + '"></button>').join('') +
          '<label class="cor cor-livre" title="Outra cor" aria-label="Escolher outra cor"><input type="color" data-cor-livre value="' + esc(atual) + '"></label>';
        if (f !== 'texto') {
          const espAtual = ehMarca ? (ui.espMarca == null ? 2 : ui.espMarca) : ui.esp;
          op += '<span class="sep"></span>' + [0, 1, 2, 3, 4].map((i) => '<button class="fbtn esp' + (espAtual === i ? ' on' : '') + '" data-c="esp" data-v="' + i + '" aria-label="Espessura ' + (i + 1) + '"><span style="width:' + (3 + i * 3) + 'px;height:' + (3 + i * 3) + 'px"></span></button>').join('');
        }
        if (f === 'forma') {
          op += '<span class="sep"></span>' + FORMAS.map((x) => '<button class="fbtn' + ((ui.forma || 'linha') === x[0] ? ' on' : '') + '" data-c="forma" data-v="' + x[0] + '" aria-label="' + x[1] + '" title="' + x[1] + '">' + svg({ linha: '<path d="M5 19L19 5"/>', seta: '<path d="M5 19L19 5M11 5h8v8"/>', ret: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>', elipse: '<circle cx="12" cy="12" r="8"/>', balao: '<rect x="3" y="7" width="18" height="10" rx="5"/>' }[x[0]], 18) + '</button>').join('') +
            '<button class="fbtn' + (ui.formaCheia ? ' on' : '') + '" data-c="forma-cheia" aria-label="Preencher a forma" title="Preencher">' + svg('<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" fill-opacity=".35"/>', 18) + '</button>';
        }
        if (['caneta', 'lapis', 'pincel', 'marca'].includes(f)) op += '<span class="sep"></span><button class="fbtn chip-txt' + (ui.autoForma !== false ? ' on' : '') + '" data-c="auto-forma" title="Desenhe uma forma e segure a caneta parada no fim: ela vira uma forma perfeita">Forma auto</button>';
      } else if (f === 'borracha') {
        op += '<span class="tiny" style="opacity:.75">Tamanho</span>' + [0, 1, 2].map((i) => '<button class="fbtn esp' + ((ui.espBorr == null ? 1 : ui.espBorr) === i ? ' on' : '') + '" data-c="esp-borr" data-v="' + i + '" aria-label="Borracha ' + ['pequena', 'média', 'grande'][i] + '"><span style="width:' + (5 + i * 5) + 'px;height:' + (5 + i * 5) + 'px"></span></button>').join('') +
          '<span class="sep"></span><button class="fbtn chip-txt' + (!ui.borrParcial ? ' on' : '') + '" data-c="borr-modo" data-v="0">Traço inteiro</button><button class="fbtn chip-txt' + (ui.borrParcial ? ' on' : '') + '" data-c="borr-modo" data-v="1">Só onde passar</button>';
      } else if (f === 'adesivo') {
        const sel = ui.adesSel || { k: 'emoji', e: ui.emoji };
        op += EMOJIS_ADESIVO.map((e) => '<button class="fbtn emo' + (sel.k === 'emoji' && sel.e === e ? ' on' : '') + '" data-c="ades-emoji" data-v="' + e + '" aria-label="Adesivo ' + e + '">' + e + '</button>').join('') +
          '<button class="fbtn chip-txt" data-c="escolher-adesivo">Outro emoji</button><span class="sep"></span>' +
          ETIQUETAS.map((x, i) => '<button class="etq' + (sel.k === 'etq' && sel.txt === x[0] ? ' on' : '') + '" style="background:' + x[1] + ';color:' + x[2] + '" data-c="ades-etq" data-v="' + i + '">' + esc(x[0]) + '</button>').join('') +
          '<span class="sep"></span>' + ['P', 'M', 'G'].map((n, i) => '<button class="fbtn' + ((ui.adesTam == null ? 1 : ui.adesTam) === i ? ' on' : '') + '" data-c="ades-tam" data-v="' + i + '" aria-label="Tamanho ' + n + '">' + n + '</button>').join('');
      } else if (f === 'laco') {
        op += '<button class="fbtn chip-txt' + (ui.lacoModo !== 'ret' ? ' on' : '') + '" data-c="laco-modo" data-v="livre">' + svg(icFerr('laco'), 16) + ' Livre</button><button class="fbtn chip-txt' + (ui.lacoModo === 'ret' ? ' on' : '') + '" data-c="laco-modo" data-v="ret">' + svg('<rect x="4" y="5" width="16" height="14" rx="1" stroke-dasharray="3 2.5"/>', 16) + ' Retângulo</button>' +
          '<span class="tiny" style="opacity:.85;padding:0 6px;white-space:nowrap">Arraste a seleção para mover · puxe a bolinha do canto para mudar o tamanho</span>';
      }
      if (op) topo = '<div class="pg-opcoes">' + op + '</div>';
      FERRAMENTAS.forEach((x) => {
        const sel = ui.adesSel || { k: 'emoji', e: ui.emoji };
        const conteudo = x[0] === 'adesivo' ? '<span style="font-size:18px">' + (sel.k === 'etq' ? '🏷️' : esc(sel.e || ui.emoji)) + '</span>' : svgFerr(x[0]);
        h += '<button class="fbtn' + (ui.ferr === x[0] ? ' on' : '') + '" data-c="ferr" data-v="' + x[0] + '" aria-label="' + x[1] + '" title="' + x[1] + '" aria-pressed="' + (ui.ferr === x[0]) + '">' + conteudo + '</button>';
      });
      h += '<span class="sep"></span><button class="fbtn" data-c="desfazer" aria-label="Desfazer">' + svg(IC.desfazer, 18) + '</button><button class="fbtn" data-c="refazer" aria-label="Refazer">' + svg(IC.refazer, 18) + '</button>' +
        '<button class="fbtn' + (ui.soCaneta ? ' on' : '') + '" data-c="so-caneta" aria-label="Só a caneta escreve (o dedo rola a página)" title="Só a caneta escreve">' + svg(IC.mao, 18) + '</button>';
    }
    if (editando && editando.blocos.some((b) => b.t === 'folha')) {
      h += '<span class="sep"></span><button class="fbtn" data-c="zoom" data-v="-1" aria-label="Diminuir zoom">−</button><button class="fbtn zoom-txt" data-c="zoom" data-v="0" aria-label="Voltar o zoom para 100%" id="zoom-txt">' + Math.round(ui.zoom * 100) + '%</button><button class="fbtn" data-c="zoom" data-v="1" aria-label="Aumentar zoom">+</button>';
    }
    h += '<span class="spacer"></span><button class="btn peq amarelo" data-c="inserir">+ Inserir</button>';
    return '<div class="pg-barra" id="pg-barra">' + topo + '<div class="pg-linha">' + h + '</div></div>';
  }

  function menuBloco(b) { return '<button class="bloco-menu" data-c="menu-bloco" data-id="' + b.id + '" aria-label="Opções do bloco">' + svg(IC.menu, 18) + '</button>'; }

  function blocoHTML(b, i, p) {
    let h = '<div class="blk blk-' + b.t + '" data-bloco="' + b.id + '">' + menuBloco(b);
    if (b.t === 'texto') {
      h += '<div class="txt" contenteditable="true" data-txt="' + b.id + '" data-placeholder="Escreva aqui…">' + limparHTML(b.html) + '</div>';
    } else if (b.t === 'mapa') {
      h += mapaHTML(b);
    } else if (b.t === 'folha') {
      h += '<div class="folha-wrap" data-wrap="' + b.id + '"><div class="folha" data-folha="' + b.id + '" style="aspect-ratio:1/' + (b.prop || 1.414) + ';width:' + (ui.zoom * 100) + '%"><canvas class="fundo"></canvas><canvas class="tinta"></canvas>' + (b.fundo ? '<span class="pdf-carregando"><span class="giro" aria-hidden="true"></span> Carregando PDF…</span>' : '') + '</div></div>';
      if (b.fundo) h += '<div class="tiny muted" style="text-align:right;padding-top:4px">' + esc(b.fundo.nome || 'PDF') + ' · página ' + b.fundo.pagina + '</div>';
    } else if (b.t === 'imagem') {
      h += '<figure><img data-arq-img="' + esc(b.arquivoId) + '" alt="' + esc(b.legenda || 'Imagem') + '"><figcaption><input data-campo="legenda" data-id="' + b.id + '" value="' + esc(b.legenda || '') + '" placeholder="Legenda (opcional)" aria-label="Legenda"></figcaption></figure>';
    } else if (b.t === 'arquivo') {
      h += '<div class="anexo"><span class="ic-quad" style="background:#ECE9FF;color:#3B2FA8">' + svg(IC.arquivo, 20) + '</span><span style="flex:1;min-width:0"><span class="bold" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(b.nome) + '</span><span class="small muted">' + tamanhoTxt(b.tamanho || 0) + '</span></span><button class="btn peq claro" data-c="abrir-arquivo" data-id="' + b.id + '">Abrir</button></div>';
    } else if (b.t === 'audio') {
      h += '<div class="anexo" style="flex-wrap:wrap"><span class="ic-quad" style="background:#DDF3EC;color:#0E6B55">' + svg(IC.audio, 20) + '</span><span class="bold" style="flex:1">' + esc(b.nome || 'Áudio') + '</span><audio controls preload="metadata" data-arq-audio="' + esc(b.arquivoId) + '" style="width:100%"></audio></div>';
    } else if (b.t === 'link') {
      const url = /^https?:\/\//i.test(b.url || '') ? b.url : '';
      h += '<div class="anexo"><span class="ic-quad" style="background:#E2EEFA;color:#1F4F86">' + svg(IC.link, 20) + '</span><span style="flex:1;min-width:0">' + (url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" class="bold" style="color:var(--roxo-link);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(b.titulo || url) + '</a><span class="small muted" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(url) + '</span>' : '<span class="muted">Link inválido</span>') + '</span></div>';
    } else if (b.t === 'checklist') {
      h += (b.itens || []).map((it, j) => '<div class="ck-item"><span class="ck"><input type="checkbox" class="check" data-ck="' + b.id + '" data-i="' + j + '" ' + (it.ok ? 'checked' : '') + ' aria-label="Concluído">' + CK_SVG + '</span><input class="ck-txt' + (it.ok ? ' feito' : '') + '" data-campo="ck" data-id="' + b.id + '" data-i="' + j + '" value="' + esc(it.t) + '" placeholder="Item"><button class="icon-btn mini" data-c="ck-del" data-id="' + b.id + '" data-i="' + j + '" aria-label="Remover item">' + svg(C().I.x, 14) + '</button></div>').join('') +
        '<button class="link small" data-c="ck-add" data-id="' + b.id + '">+ Item</button>';
    } else if (b.t === 'tabela') {
      const L = b.linhas || [['', ''], ['', '']];
      h += '<div class="scroll"><table class="tab"><tbody>' + L.map((lin, r) => '<tr>' + lin.map((cel, c) => '<td contenteditable="true" data-tb="' + b.id + '" data-r="' + r + '" data-col="' + c + '">' + esc(cel) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
        '<div class="row" style="gap:12px"><button class="link small" data-c="tb-linha" data-id="' + b.id + '">+ Linha</button><button class="link small" data-c="tb-coluna" data-id="' + b.id + '">+ Coluna</button><button class="link small" data-c="tb-menos-linha" data-id="' + b.id + '">− Linha</button><button class="link small" data-c="tb-menos-coluna" data-id="' + b.id + '">− Coluna</button></div>';
    } else if (b.t === 'flashcards') {
      const cards = b.cards || [];
      h += '<div class="row between"><span class="bold">' + svg(IC.flash, 18) + ' Flashcards</span><button class="btn peq amarelo" data-c="revisar" data-id="' + b.id + '" ' + (cards.filter((c) => c.f.trim()).length ? '' : 'disabled') + '>Revisar (' + cards.filter((c) => c.f.trim()).length + ')</button></div>' +
        '<label class="row tiny muted" style="gap:6px;margin-top:2px"><span class="ck peq"><input type="checkbox" class="check" data-fc-codigo="' + b.id + '" ' + (b.codigo ? 'checked' : '') + '>' + CK_SVG + '</span>Cards com código</label>' +
        cards.map((c, j) => '<div class="fc-item' + (b.codigo ? ' fc-cod' : '') + '">' + (b.codigo
          ? '<textarea data-campo="fc-f" data-id="' + b.id + '" data-i="' + j + '" rows="3" spellcheck="false" placeholder="Frente (ex.: um trecho de código)">' + esc(c.f) + '</textarea><textarea data-campo="fc-v" data-id="' + b.id + '" data-i="' + j + '" rows="3" spellcheck="false" placeholder="Verso (o que ele faz)">' + esc(c.v) + '</textarea>'
          : '<input data-campo="fc-f" data-id="' + b.id + '" data-i="' + j + '" value="' + esc(c.f) + '" placeholder="Frente (pergunta)"><input data-campo="fc-v" data-id="' + b.id + '" data-i="' + j + '" value="' + esc(c.v) + '" placeholder="Verso (resposta)">') +
          '<button class="icon-btn mini" data-c="fc-del" data-id="' + b.id + '" data-i="' + j + '" aria-label="Remover card">' + svg(C().I.x, 14) + '</button></div>').join('') +
        '<button class="link small" data-c="fc-add" data-id="' + b.id + '">+ Card</button>';
    } else if (b.t === 'codigo') {
      h += editorCodigo(b, true);
    } else if (b.t === 'desafio') {
      h += '<div class="row" style="gap:8px"><span class="bold">' + svg(IC.desafio, 18) + ' Desafio</span>' + (b.resolvido ? '<span class="pill verde" style="padding:2px 8px;font-size:12px">resolvido</span>' : '') + '</div>' +
        '<textarea class="dsf-enun" data-campo="dsf-enun" data-id="' + b.id + '" rows="2" placeholder="Enunciado. Ex.: escreva um código que mostre os números de 1 a 5">' + esc(b.enunciado || '') + '</textarea>' +
        editorCodigo(b, false) +
        '<label class="campo" style="margin-top:8px">Saída esperada<textarea class="dsf-esp" data-campo="dsf-esp" data-id="' + b.id + '" rows="3" spellcheck="false" placeholder="O que o código deve mostrar na tela">' + esc(b.esperado || '') + '</textarea></label>' +
        '<div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="btn peq amarelo" data-c="dsf-conferir" data-id="' + b.id + '">' + svg(IC.rodar, 14) + 'Conferir</button><span class="tiny muted">Python ou JavaScript · +10 XP na primeira vez do dia</span></div>' +
        (b.resultado ? '<div class="' + (b.resultado.ok ? 'aviso' : 'erro') + '" style="margin-top:8px;display:block"><b>' + (b.resultado.ok ? 'Certinho!' : 'Ainda não.') + '</b>' + (b.resultado.ok ? '' : '<div class="dsf-dif"><span class="tiny bold">Esperado</span><pre>' + esc(b.esperado || '') + '</pre><span class="tiny bold">Seu código mostrou</span><pre>' + esc(b.resultado.saida || '(nada)') + '</pre></div>') + '</div>' : '');
    } else if (b.t === 'quiz') {
      const qs = b.perguntas || [];
      h += '<div class="row between"><input class="quiz-titulo" data-campo="quiz-titulo" data-id="' + b.id + '" value="' + esc(b.titulo || '') + '" placeholder="Nome do questionário"><button class="btn peq amarelo" data-c="treinar" data-id="' + b.id + '" ' + (qs.some(quizValida) ? '' : 'disabled') + '>Treinar</button></div>';
      qs.forEach((q, j) => {
        h += '<div class="qz-item"><div class="row"><span class="bold small">' + (j + 1) + '.</span><input data-campo="qz-p" data-id="' + b.id + '" data-i="' + j + '" value="' + esc(q.p) + '" placeholder="Pergunta"><button class="icon-btn mini" data-c="qz-del" data-id="' + b.id + '" data-i="' + j + '" aria-label="Remover pergunta">' + svg(C().I.x, 14) + '</button></div>' +
          q.opcoes.map((o, k) => '<label class="qz-op"><input type="radio" name="qz-' + b.id + '-' + j + '" data-qz-certa="' + b.id + '" data-i="' + j + '" data-k="' + k + '" ' + (q.certa === k ? 'checked' : '') + ' aria-label="Marcar como certa"><input data-campo="qz-o" data-id="' + b.id + '" data-i="' + j + '" data-k="' + k + '" value="' + esc(o) + '" placeholder="Opção ' + 'ABCD'[k] + '"></label>').join('') +
          '<div class="tiny muted">Marque a bolinha da resposta certa.</div></div>';
      });
      h += '<button class="link small" data-c="qz-add" data-id="' + b.id + '">+ Pergunta</button>';
      if (b.melhor != null) h += '<div class="tiny muted">Melhor resultado: ' + b.melhor + ' de ' + qs.filter(quizValida).length + '</div>';
    }
    h += '</div>';
    return h;
  }
  const quizValida = (q) => q.p.trim() && q.opcoes.filter((o) => o.trim()).length >= 2 && q.opcoes[q.certa] && q.opcoes[q.certa].trim();

  // ------------------------------------------------------------------
  // Código: editor com cores, rodar Python e JavaScript
  // ------------------------------------------------------------------
  function editorCodigo(b, comBarra) {
    const lang = b.lang || 'python';
    const linhas = String(b.codigo || '').split('\n').length;
    const opcoes = (comBarra ? LINGUAGENS : LINGUAGENS.filter((l) => RODA[l[0]])).map((l) => '<option value="' + l[0] + '" ' + (l[0] === lang ? 'selected' : '') + '>' + l[1] + '</option>').join('');
    let h = '<div class="code-topo"><select data-campo="code-lang" data-id="' + b.id + '" aria-label="Linguagem">' + opcoes + '</select><span class="spacer"></span>';
    if (comBarra) {
      h += '<button class="btn peq claro" data-c="code-copiar" data-id="' + b.id + '">' + svg(IC.copiar, 14) + 'Copiar</button>' +
        (VP_LANGS[lang] ? '<button class="btn peq claro" data-c="vp-abrir" data-id="' + b.id + '">' + svg(IC.olho, 14) + 'Ver a página</button>' : '') +
        (RODA[lang] ? '<button class="btn peq amarelo" data-c="code-rodar" data-id="' + b.id + '">' + svg(IC.rodar, 14) + 'Rodar</button>' : '');
    } else {
      h += '<button class="btn peq claro" data-c="code-rodar" data-id="' + b.id + '">' + svg(IC.rodar, 14) + 'Testar</button>';
    }
    h += '</div>';
    h += '<div class="code-ed"><div class="code-gutter" aria-hidden="true" data-gutter="' + b.id + '">' + Array.from({ length: linhas }, (_, i) => i + 1).join('<br>') + '</div>' +
      '<div class="code-area" data-code-area="' + b.id + '"><pre class="code-hl" aria-hidden="true"><code class="hljs" data-hl="' + b.id + '">' + esc(b.codigo || '') + '\n</code></pre>' +
      '<textarea class="code-in" data-code="' + b.id + '" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Código" placeholder="' + (lang === 'python' ? 'print(&quot;olá&quot;)' : 'Escreva seu código aqui') + '">' + esc(b.codigo || '') + '</textarea></div></div>';
    if (b.saida) h += '<pre class="code-saida' + (b.saida.erro ? ' erro-saida' : '') + '" data-saida="' + b.id + '">' + esc(b.saida.texto || '(sem saída)') + '</pre>';
    else h += '<pre class="code-saida" data-saida="' + b.id + '" hidden></pre>';
    if (comBarra && vpAbertos.has(b.id)) h += caixaVerPagina(b.id);
    return h;
  }

  // ------------------------------------------------------------------
  // Ver a página (1.9.0): junta os blocos de HTML, CSS e JavaScript da página
  // num documento só e mostra o resultado numa caixinha isolada (iframe com sandbox)
  // ------------------------------------------------------------------
  const VP_LANGS = { xml: true, css: true, javascript: true };
  const vpAbertos = new Set();
  function caixaVerPagina(id) {
    return '<div class="vp" data-vp="' + id + '"><div class="vp-topo"><span class="bold small">Resultado</span><span class="spacer"></span>' +
      '<button class="btn peq claro" data-c="vp-atualizar" data-id="' + id + '" aria-label="Atualizar o resultado">' + svg(IC.atualizar, 14) + '<span class="vp-rot">Atualizar</span></button>' +
      '<button class="icon-btn mini" data-c="vp-fechar" data-id="' + id + '" aria-label="Fechar o resultado">' + svg(C().I.x, 14) + '</button></div>' +
      '<iframe class="vp-quadro" sandbox="allow-scripts allow-forms" title="Resultado da página" referrerpolicy="no-referrer"></iframe>' +
      '<div class="tiny muted vp-dica" data-vp-info="' + id + '"></div>' +
      '<pre class="code-saida vp-console" data-vp-console="' + id + '" hidden></pre></div>';
  }
  // monta o documento: HTML (head e body, se tiver), depois o CSS e, no fim do body, cada bloco de JavaScript
  function montarDocPagina() {
    const blocos = (editando ? editando.blocos : []).filter((b) => b.t === 'codigo');
    const de = (l) => blocos.filter((b) => (b.lang || 'python') === l).map((b) => String(b.codigo || ''));
    const htmls = de('xml'), csss = de('css'), jss = de('javascript');
    let cabeca = '', corpo = htmls.join('\n');
    corpo = corpo.replace(/<!doctype[^>]*>/gi, '').replace(/<head[^>]*>([\s\S]*?)<\/head>/gi, (m, dentro) => { cabeca += dentro; return ''; })
      .replace(/<\/?(html|body)\b[^>]*>/gi, '');
    const semFechar = (t, tag) => t.replace(new RegExp('<\\/(' + tag + ')', 'gi'), '<\\/$1');
    const linhas = (t) => t.split('\n').length - 1;
    // o script que pega o console.log fica numa linha só, para a conta das linhas dos erros dar certo
    const MARCA = '__ESTUDOS_INICIOS__';
    let doc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script>' + MARCA + '<\/script>' + cabeca +
      (csss.length ? '<style>' + semFechar(csss.join('\n'), 'style') + '</style>' : '') + '</head><body>' + corpo;
    const inicios = [];
    jss.forEach((c, i) => {
      doc += '\n<script>';
      inicios.push([linhas(doc) + 1, linhas(c) + 1, jss.length > 1 ? i + 1 : 0]);
      doc += semFechar(c, 'script') + '\n<\/script>';
    });
    doc += '\n</body></html>';
    const captura = 'const __I=' + JSON.stringify(inicios) + ';' +
      'const P=(t,x)=>parent.postMessage({__estudosVp:1,tipo:t,txt:x},"*");' +
      'const F=a=>a.map(v=>{if(typeof v==="string")return v;try{return JSON.stringify(v)}catch(e){return String(v)}}).join(" ");' +
      'console.log=(...a)=>P("log",F(a));console.info=console.log;console.warn=console.log;console.error=(...a)=>P("erro",F(a));' +
      'window.alert=m=>P("log","alert: "+String(m));window.prompt=()=>null;window.confirm=()=>false;' +
      'window.onerror=(m,s,l)=>{let o="";const b=__I.find(x=>l>=x[0]&&l<x[0]+x[1]);if(b)o=" (linha "+(l-b[0]+1)+(b[2]?" do "+b[2]+"º bloco de JavaScript":"")+")";P("erro",String(m)+o);return true};' +
      'window.addEventListener("unhandledrejection",e=>P("erro",String(e.reason)));';
    return { doc: doc.replace(MARCA, captura), n: { html: htmls.length, css: csss.length, js: jss.length } };
  }
  function vpAtualizar(id) {
    const box = document.querySelector('[data-vp="' + id + '"]'); if (!box) return;
    lerTextosAbertos();
    const fr = box.querySelector('iframe'), cons = box.querySelector('[data-vp-console]'), info = box.querySelector('[data-vp-info]');
    const m = montarDocPagina();
    const partes = [[m.n.html, 'HTML'], [m.n.css, 'CSS'], [m.n.js, 'JavaScript']].filter((x) => x[0]).map((x) => x[0] + ' de ' + x[1]);
    info.textContent = partes.length ? 'Juntei os blocos desta página: ' + partes.join(', ') + '.' : 'Esta página ainda não tem blocos de HTML, CSS ou JavaScript.';
    const linhas = [];
    let erro = false;
    cons.hidden = true; cons.textContent = ''; cons.className = 'code-saida vp-console';
    if (fr._ouvir) window.removeEventListener('message', fr._ouvir);
    fr._ouvir = (ev) => {
      if (ev.source !== fr.contentWindow || !ev.data || ev.data.__estudosVp !== 1) return;
      if (ev.data.tipo === 'erro') erro = true;
      linhas.push(String(ev.data.txt));
      if (linhas.length > 300) linhas.splice(0, linhas.length - 300);
      cons.hidden = false; cons.textContent = linhas.join('\n'); cons.className = 'code-saida vp-console' + (erro ? ' erro-saida' : '');
    };
    window.addEventListener('message', fr._ouvir);
    fr.srcdoc = m.doc;
  }
  function vpMontar() { vpAbertos.forEach((id) => { if (document.querySelector('[data-vp="' + id + '"]')) vpAtualizar(id); }); }

  let hljsPronto = null;
  function carregarHljs() {
    if (!hljsPronto) {
      hljsPronto = new Promise((res) => {
        if (window.hljs) { res(window.hljs); return; }
        const sc = document.createElement('script');
        sc.src = 'lib/highlight.min.js';
        sc.onload = () => res(window.hljs || null);
        sc.onerror = () => { hljsPronto = null; res(null); };
        document.head.appendChild(sc);
      });
    }
    return hljsPronto;
  }
  function colorir(id) {
    const b = acharBloco(id); if (!b) return;
    const el = document.querySelector('[data-hl="' + id + '"]');
    const ta = document.querySelector('[data-code="' + id + '"]');
    const g = document.querySelector('[data-gutter="' + id + '"]');
    if (!el || !ta) return;
    const codigo = ta.value;
    const lang = b.lang || 'python';
    let html = esc(codigo);
    if (window.hljs && lang !== 'plaintext' && window.hljs.getLanguage(lang)) {
      try { html = window.hljs.highlight(codigo, { language: lang, ignoreIllegals: true }).value; } catch (e) { /* sem cor */ }
    }
    el.innerHTML = html + '\n';
    if (g) g.innerHTML = Array.from({ length: codigo.split('\n').length }, (_, i) => i + 1).join('<br>');
    ajustarCodigo(id);
  }
  function ajustarCodigo(id) {
    const ta = document.querySelector('[data-code="' + id + '"]');
    const area = document.querySelector('[data-code-area="' + id + '"]');
    if (!ta || !area) return;
    const pre = area.querySelector('.code-hl');
    pre.style.width = 'auto'; pre.style.height = 'auto';
    ta.style.height = '0px'; ta.style.width = '0px';
    const w = Math.max(area.clientWidth, pre.scrollWidth, ta.scrollWidth);
    const h = Math.max(pre.scrollHeight, ta.scrollHeight, 44);
    ta.style.width = w + 'px'; ta.style.height = h + 'px';
    pre.style.width = w + 'px'; pre.style.height = h + 'px';
  }
  async function montarCodigos() {
    const ids = $$('[data-code]').map((t) => t.dataset.code);
    if (!ids.length) return;
    ids.forEach(ajustarCodigo);
    await carregarHljs();
    ids.forEach(colorir);
  }

  // JavaScript roda numa caixinha isolada (iframe sem acesso ao app)
  function rodarJS(codigo) {
    return new Promise((res) => {
      const fr = document.createElement('iframe');
      fr.setAttribute('sandbox', 'allow-scripts');
      fr.style.display = 'none';
      const saida = [];
      let fim = false, limite = null;
      const acabar = (erro) => {
        if (fim) return; fim = true;
        window.removeEventListener('message', ouvir);
        clearTimeout(limite);
        setTimeout(() => fr.remove(), 50);
        res({ texto: saida.join('\n'), erro: !!erro });
      };
      const ouvir = (ev) => {
        if (ev.source !== fr.contentWindow || !ev.data || ev.data.__estudos !== 1) return;
        if (ev.data.tipo === 'log') saida.push(String(ev.data.txt));
        else if (ev.data.tipo === 'pronto') fr.contentWindow.postMessage({ __estudos: 1, codigo }, '*');
        else if (ev.data.tipo === 'erro') { saida.push(String(ev.data.txt)); acabar(true); }
        else if (ev.data.tipo === 'fim') setTimeout(() => acabar(false), 250);
      };
      window.addEventListener('message', ouvir);
      limite = setTimeout(() => { saida.push('Parou: demorou mais de 5 segundos (será um loop infinito?)'); acabar(true); }, 5000);
      fr.srcdoc = '<!doctype html><meta charset="utf-8"><script>' +
        'const P=(t,x)=>parent.postMessage({__estudos:1,tipo:t,txt:x},"*");' +
        'const F=a=>a.map(v=>{if(typeof v==="string")return v;try{return JSON.stringify(v)}catch(e){return String(v)}}).join(" ");' +
        'console.log=(...a)=>P("log",F(a));console.info=console.log;console.warn=console.log;console.error=console.log;' +
        'window.alert=m=>P("log",String(m));window.prompt=()=>null;' +
        'window.onerror=(m,s,l)=>{P("erro",String(m)+(l?" (linha "+l+")":""));return true};' +
        'window.addEventListener("unhandledrejection",e=>P("erro",String(e.reason)));' +
        'window.addEventListener("message",async e=>{if(!e.data||e.data.__estudos!==1)return;try{const r=(0,eval)(e.data.codigo);if(r&&typeof r.then==="function")await r;P("fim")}catch(err){P("erro",(err&&err.name?err.name+": ":"")+(err&&err.message?err.message:String(err)))}});' +
        'P("pronto");<\/script>';
      document.body.appendChild(fr);
    });
  }

  // Python roda no próprio navegador (Pyodide), num "trabalhador" separado para não travar o app
  const PY_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  let pyWorker = null, pyPronto = false;
  function criarPyWorker() {
    const fonte = 'let py=null;importScripts("' + PY_URL + 'pyodide.js");' +
      'onmessage=async(e)=>{const out=[];try{if(!py){postMessage({tipo:"status",txt:"carregando"});py=await loadPyodide({indexURL:"' + PY_URL + '"});}' +
      'postMessage({tipo:"status",txt:"pronto"});' +
      'py.setStdout({batched:s=>out.push(s)});py.setStderr({batched:s=>out.push(s)});' +
      'try{await py.loadPackagesFromImports(e.data.codigo)}catch(x){}' +
      'const ns=py.globals.get("dict")();await py.runPythonAsync(e.data.codigo,{globals:ns});ns.destroy();postMessage({tipo:"fim",out:out.join("\\n")});}' +
      'catch(err){let m=String(err&&err.message||err);const l=m.trim().split("\\n");const i=l.findIndex(x=>x.indexOf("File \\"<exec>\\"")>=0);m=(i>=0?l.slice(i):l.slice(-3)).join("\\n").replace(/File "<exec>", /g,"");if(/input\\(/.test(e.data.codigo))m="Dica: input() não funciona aqui, coloque os valores direto no código.\\n"+m;postMessage({tipo:"fim",out:out.join("\\n"),erro:m});}};';
    const w = new Worker(URL.createObjectURL(new Blob([fonte], { type: 'text/javascript' })));
    pyPronto = false;
    return w;
  }
  function rodarPython(codigo, aoStatus) {
    return new Promise((res) => {
      if (!pyWorker) pyWorker = criarPyWorker();
      const w = pyWorker;
      let limite = null;
      const parar = (msg) => { w.terminate(); if (pyWorker === w) pyWorker = null; res({ texto: msg, erro: true }); };
      const armar = () => { clearTimeout(limite); limite = setTimeout(() => parar('Parou: demorou mais de 15 segundos (será um loop infinito?)'), 15000); };
      if (pyPronto) armar(); else limite = setTimeout(() => parar('O Python demorou demais para carregar. Verifique a internet e tente de novo.'), 120000);
      w.onmessage = (ev) => {
        const d = ev.data;
        if (d.tipo === 'status') {
          if (d.txt === 'carregando' && aoStatus) aoStatus('Baixando o Python (só na primeira vez, uns 10 MB)…');
          if (d.txt === 'pronto') { pyPronto = true; armar(); if (aoStatus) aoStatus('Rodando…'); }
          return;
        }
        clearTimeout(limite);
        res({ texto: [d.out, d.erro].filter(Boolean).join('\n'), erro: !!d.erro });
      };
      w.onerror = (ev) => { clearTimeout(limite); w.terminate(); if (pyWorker === w) pyWorker = null; res({ texto: 'Não foi possível carregar o Python (sem internet?). ' + (ev.message || ''), erro: true }); };
      w.postMessage({ codigo });
    });
  }
  async function executar(b, aoStatus) {
    const lang = b.lang || 'python';
    if (lang === 'javascript') return rodarJS(b.codigo || '');
    if (lang === 'python') return rodarPython(b.codigo || '', aoStatus);
    return { texto: 'Rodar só funciona com Python e JavaScript.', erro: true };
  }
  const normalizarSaida = (t) => String(t || '').replace(/\r/g, '').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n').trim();

  // HTML seguro para os blocos de texto
  const PERMITIDAS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL', 'H2', 'H3', 'BLOCKQUOTE', 'UL', 'OL', 'LI', 'BR', 'P', 'DIV', 'MARK', 'SPAN', 'FONT', 'CODE', 'HR']);
  // ---------- contraste das cores do texto (1.8.3) ----------
  // texto colado de sites no modo escuro vem com letra clara (some no papel branco) ou com fundo escuro
  const rgbDe = (c) => {
    const s = String(c || '').trim();
    const m = s.match(/^rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)(?:\D+([\d.]+))?/i);
    if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
    const h = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (h) { const x = h[1].length === 3 ? h[1].replace(/./g, '$&$&') : h[1]; return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16), 1]; }
    return null;
  };
  const luz = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // escurece (ou clareia, se o fundo for escuro) a cor, mantendo o tom, até ficar legível
  function corLegivel(cor, fundo) {
    let c = cor.slice(0, 3); if (contraste(c, fundo) >= 4.5) return null;
    const escurecer = luz(fundo) > 0.18;
    for (let i = 0; i < 30 && contraste(c, fundo) < 4.5; i++) c = c.map((v) => (escurecer ? Math.round(v * 0.85) : Math.round(v + (255 - v) * 0.2)));
    return 'rgb(' + c.join(', ') + ')';
  }
  // usado no PDF: o papel é branco, então toda letra clara demais fica mais escura
  function ajustarContraste(raiz) {
    raiz.querySelectorAll('.ex-txt [style]').forEach((n) => {
      const cor = rgbDe(n.style.color); if (!cor) return;
      let fundo = [255, 255, 255];
      for (let p = n; p && p !== raiz; p = p.parentElement) { const f = p.style && rgbDe(p.style.backgroundColor); if (f && f[3] > 0.5) { fundo = f; break; } }
      const nova = corLegivel(cor, fundo); if (nova) n.style.color = nova;
    });
  }
  // na tela: cor legível no tema atual, sem mudar o que fica guardado. A cor ajustada vai na variável --cl,
  // que o limparHTML não guarda (ele só copia color e background-color), e o style.css usa no lugar da original.
  function ajustarCoresTela(so) {
    (so ? [so] : $$('[data-txt]')).forEach((ed) => {
      const fb = rgbDe(getComputedStyle(ed.closest('.blk') || ed).backgroundColor);
      const fundoBloco = fb && fb[3] > 0.5 ? fb : (document.documentElement.getAttribute('data-tema-atual') === 'escuro' ? [29, 26, 51, 1] : [255, 255, 255, 1]);
      ed.querySelectorAll('[style]').forEach((n) => {
        n.style.removeProperty('--cl');
        const cor = rgbDe(n.style.color); if (!cor) return;
        let fundo = fundoBloco;
        for (let p = n; p && p !== ed; p = p.parentElement) { const f = rgbDe(p.style.backgroundColor); if (f && f[3] > 0.5) { fundo = f; break; } }
        const nova = corLegivel(cor, fundo); if (nova) n.style.setProperty('--cl', nova);
      });
    });
  }
  // trocou o tema (claro/escuro): refaz
  new MutationObserver(() => ajustarCoresTela()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema-atual'] });
  const CLASSES_TG = new Set(['tg', 'fechado', 'tg-t', 'tg-c', 'g1', 'g2']);
  // colado (1.8.3): limpa o que vem de outro site, deixando negrito, itálico, listas e títulos, mas sem as cores de lá
  function htmlColado(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
    // código (<pre>): cada linha vira uma linha do texto, sem perder os espaços do começo
    tpl.content.querySelectorAll('pre').forEach((pre) => {
      const frag = document.createDocumentFragment();
      pre.textContent.replace(/\n$/, '').split('\n').forEach((l) => {
        const d = document.createElement('div');
        d.textContent = l.replace(/^ +/, (s) => ' '.repeat(s.length)).replace(/\t/g, '    ') || '';
        if (!d.textContent) d.innerHTML = '<br>';
        frag.appendChild(d);
      });
      pre.replaceWith(frag);
    });
    // títulos de fora viram os do app (H1 → título grande; os outros → subtítulo)
    tpl.content.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
      const novo = document.createElement(h.tagName === 'H1' ? 'h2' : 'h3');
      while (h.firstChild) novo.appendChild(h.firstChild); h.replaceWith(novo);
    });
    // o Google Docs embrulha tudo num <b> que não é negrito
    tpl.content.querySelectorAll('b, strong').forEach((b) => { if (/^(normal|400)$/.test(b.style.fontWeight)) { while (b.firstChild) b.before(b.firstChild); b.remove(); } });
    return limparHTML(tpl.innerHTML, true);
  }
  // conserta listas quebradas pelo navegador (1.8.4): título que engoliu a lista e item vazio só com sub-itens
  function arrumarListas(raiz) {
    const sohListas = (el) => { const f = Array.from(el.childNodes).filter((n) => !(n.nodeType === 3 && !n.textContent.trim()) && n.nodeName !== 'BR'); return f.length && f.every((n) => n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName)) ? f : null; };
    // <h3><ul><li>X</li></ul></h3>  →  <ul><li><h3>X</h3></li></ul>
    raiz.querySelectorAll('h2, h3').forEach((h) => {
      const f = sohListas(h); if (!f || f.length !== 1) return;
      const lista = f[0];
      Array.from(lista.children).forEach((li) => {
        const t = document.createElement(h.tagName);
        Array.from(li.childNodes).filter((n) => !(n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName))).forEach((n) => t.appendChild(n));
        li.prepend(t);
      });
      h.replaceWith(lista);
    });
    // <li> que só tem sub-lista  →  a sub-lista vai para o item de cima
    raiz.querySelectorAll('li').forEach((li) => {
      const f = sohListas(li); if (!f) return;
      const lista = li.parentElement;
      let alvo = li.previousElementSibling;
      if (!alvo && lista && lista.previousElementSibling && lista.previousElementSibling.tagName === lista.tagName) alvo = lista.previousElementSibling.lastElementChild;
      if (!alvo || alvo.tagName !== 'LI') return;
      f.forEach((s) => alvo.appendChild(s));
      li.remove();
      if (lista && !lista.children.length) lista.remove();
    });
  }
  function limparHTML(html, semCores) {
    const tpl = document.createElement('template');
    tpl.innerHTML = String(html || '');
    const corOk = (v) => { v = String(v || '').trim(); return /^(#[0-9a-f]{3,8}|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+\s*)?\))$/i.test(v) && !/^rgba\([^)]*,\s*0\s*\)$/i.test(v) ? v : ''; };
    const andar = (no) => {
      Array.from(no.childNodes).forEach((n) => {
        if (n.nodeType === 1) {
          if (!PERMITIDAS.has(n.tagName)) {
            if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|svg|SVG)$/.test(n.tagName)) { n.remove(); return; }
            const frag = document.createDocumentFragment();
            while (n.firstChild) frag.appendChild(n.firstChild);
            n.replaceWith(frag); andar(no); return;
          }
          const st = n.style || {};
          const cor = semCores ? '' : corOk(n.tagName === 'FONT' ? n.getAttribute('color') : st.color);
          const fundo = semCores ? '' : corOk(st.backgroundColor);
          const riscado = /line-through/i.test(st.textDecoration || st.textDecorationLine || '');
          // lista suspensa (1.8.3): só estas classes passam
          const classes = n.tagName === 'DIV' ? Array.from(n.classList).filter((c) => CLASSES_TG.has(c)) : [];
          Array.from(n.attributes).forEach((a) => n.removeAttribute(a.name));
          if (classes.length) n.className = classes.join(' ');
          let tag = n.tagName === 'FONT' ? 'SPAN' : (n.tagName === 'STRIKE' || n.tagName === 'DEL' || (riscado && n.tagName === 'SPAN')) ? 'S' : n.tagName;
          if (fundo && (tag === 'SPAN' || tag === 'MARK')) tag = 'MARK';
          if (semCores && tag === 'MARK') tag = 'SPAN';
          let el = n;
          if (tag !== n.tagName) { el = document.createElement(tag); while (n.firstChild) el.appendChild(n.firstChild); n.replaceWith(el); }
          if (cor && cor.replace(/\s/g, '').toLowerCase() !== 'rgb(30,27,58)') el.style.color = cor;
          if (tag === 'MARK' && fundo) {
            el.style.backgroundColor = fundo;
            // fundo escuro sem cor própria: letra branca (senão some)
            const f = rgbDe(fundo); if (!el.style.color && f && luz(f) < 0.18) el.style.color = '#FFFFFF';
          }
          andar(el);
        } else if (n.nodeType !== 3) n.remove();
      });
    };
    andar(tpl.content);
    arrumarListas(tpl.content);
    return tpl.innerHTML;
  }

  function acharBloco(id) { return editando ? editando.blocos.find((b) => b.id === id) : null; }

  function lerTextosAbertos() {
    if (!editando) return;
    $$('[data-txt]').forEach((el) => { const b = acharBloco(el.dataset.txt); if (b) b.html = limparHTML(el.innerHTML); });
    $$('[data-tb]').forEach((el) => { const b = acharBloco(el.dataset.tb); if (b && b.linhas[el.dataset.r]) b.linhas[el.dataset.r][el.dataset.col] = el.textContent; });
    $$('[data-code]').forEach((el) => { const b = acharBloco(el.dataset.code); if (b) b.codigo = el.value; });
    const t = $('[data-pg-titulo]'); if (t) editando.titulo = t.value;
  }

  function rerenderPagina() {
    if (!editando) return;
    gravarAgora();
    const y = window.scrollY;
    C().render();
    window.scrollTo(0, y);
  }

  function inserirBlocos(novos) {
    const p = editando; if (!p) return;
    lerTextosAbertos();
    let idx = p.blocos.findIndex((b) => b.id === ui.blocoAtual);
    if (idx < 0) idx = p.blocos.length - 1;
    p.blocos.splice(idx + 1, 0, ...novos);
    ui.blocoAtual = novos[novos.length - 1].id;
    gravarPagina(p);
    C().fecharModal();
    rerenderPagina();
    setTimeout(() => { const el = document.querySelector('[data-bloco="' + novos[0].id + '"]'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); const t = el && el.querySelector('[contenteditable], input:not([type=checkbox]):not([type=radio]):not([type=file])'); if (t && novos[0].t !== 'folha') t.focus(); }, 60);
  }

  // ------------------------------------------------------------------
  // Depois de desenhar a tela: imagens, áudios e folhas
  // ------------------------------------------------------------------
  async function depoisDeRender() {
    hidratarCapas();
    const bb = $('[data-cbusca]'); if (bb) bb.addEventListener('input', () => filtrarBusca(bb.value));
    for (const img of $$('[data-arq-img]')) { const u = await urlDe(img.dataset.arqImg); if (u) img.src = u; else img.alt = 'Imagem indisponível sem internet'; }
    for (const au of $$('[data-arq-audio]')) { const u = await urlDe(au.dataset.arqAudio); if (u) au.src = u; }
    montarFolhas();
    montarCodigos();
    vpMontar();
    centralizarMapas();
    ajustarCoresTela();
    $$('.dsf-enun').forEach((t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; });
  }

  // ------------------------------------------------------------------
  // Mapa mental (automático a partir de lista + modo livre)
  // ------------------------------------------------------------------
  const MAPA_CORES = ['#5B4BDB', '#C2417A', '#138A6E', '#E08A00', '#2F6FB5', '#C2412F', '#7CB342', '#8B5A2B'];
  const mapaUi = {};
  function novoMapa() {
    const n = (txt, filhos) => ({ id: uid(), txt, filhos: filhos || [] });
    return { id: uid(), t: 'mapa', livre: false, pos: {}, raiz: n('Tema central', [n('Ideia 1', [n('Detalhe')]), n('Ideia 2'), n('Ideia 3')]) };
  }
  function linhasNo(txt) {
    const pal = String(txt || '').split(/\s+/); const ls = []; let l = '';
    pal.forEach((w) => { if ((l + ' ' + w).trim().length > 20 && l) { ls.push(l); l = w; } else l = (l + ' ' + w).trim(); });
    if (l || !ls.length) ls.push(l);
    return ls.slice(0, 3);
  }
  function medidas(no, nivel) {
    const ls = linhasNo(no.txt);
    const fs = nivel === 0 ? 16 : nivel === 1 ? 14 : 13;
    const larg = Math.max(56, Math.min(190, Math.max(...ls.map((x) => x.length)) * fs * 0.56 + 26));
    return { ls, fs, w: larg, h: ls.length * fs * 1.25 + 16 };
  }
  // calcula posição (centro) de cada nó; devolve lista de nós com x,y,w,h,cor,nivel,pai
  function layoutMapa(b) {
    const out = [], arestas = [];
    const raiz = b.raiz;
    const mr = medidas(raiz, 0);
    out.push(Object.assign({ no: raiz, x: 0, y: 0, nivel: 0, cor: raiz.cor || '#5B4BDB', pai: null }, mr));
    const filhos = raiz.filhos || [];
    const altura = (no, nivel) => { const m = medidas(no, nivel); const fs = no.filhos || []; if (!fs.length) return m.h; return Math.max(m.h, fs.reduce((s, f) => s + altura(f, nivel + 1), 0) + (fs.length - 1) * 12); };
    const pesos = filhos.map((f) => altura(f, 1));
    const total = pesos.reduce((s, x) => s + x, 0);
    let acc = 0; const lado = filhos.map((f, i) => { const l = acc < total / 2 || i === 0 ? 1 : -1; acc += pesos[i]; return l; });
    if (filhos.length >= 2 && lado.every((l) => l === 1)) lado[lado.length - 1] = -1;
    [1, -1].forEach((sinal) => {
      const doLado = filhos.map((f, i) => ({ f, i })).filter((x) => lado[x.i] === sinal);
      const alt = doLado.reduce((s, x) => s + altura(x.f, 1), 0) + Math.max(0, doLado.length - 1) * 18;
      let y = -alt / 2;
      const colocar = (no, nivel, yTopo, pai, cor) => {
        const m = medidas(no, nivel), h = altura(no, nivel);
        const borda = mr.w / 2 + 56 + (nivel - 1) * 215;
        const cx = sinal * (borda + m.w / 2), cy = yTopo + h / 2;
        const item = Object.assign({ no, x: cx, y: cy, nivel, cor: no.cor || cor, pai, lado: sinal }, m);
        out.push(item); arestas.push([pai, item]);
        let yy = yTopo + (h - ((no.filhos || []).reduce((s, f) => s + altura(f, nivel + 1), 0) + Math.max(0, (no.filhos || []).length - 1) * 12)) / 2;
        (no.filhos || []).forEach((f) => { colocar(f, nivel + 1, yy, item, item.cor); yy += altura(f, nivel + 1) + 12; });
      };
      doLado.forEach((x) => { colocar(x.f, 1, y, out[0], x.f.cor || MAPA_CORES[x.i % MAPA_CORES.length]); y += altura(x.f, 1) + 18; });
    });
    if (b.livre && b.pos) out.forEach((it) => { const p = b.pos[it.no.id]; if (p) { it.x = p[0]; it.y = p[1]; } });
    if (b.livre) {
      // nós novos (sem posição salva) ficam perto do pai
      out.forEach((it) => { if (it.pai && !(b.pos || {})[it.no.id]) { const irmaos = (it.pai.no.filhos || []).indexOf(it.no); it.x = it.pai.x + (it.pai.x >= 0 ? 1 : -1) * (it.pai.w / 2 + 50 + it.w / 2); it.y = it.pai.y + (irmaos - ((it.pai.no.filhos || []).length - 1) / 2) * (it.h + 12); } });
    }
    return { nos: out, arestas: out.filter((it) => it.pai).map((it) => [it.pai, it]) };
  }
  function svgMapa(b, paraImagem) {
    const L = layoutMapa(b);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    L.nos.forEach((n) => { x0 = Math.min(x0, n.x - n.w / 2); x1 = Math.max(x1, n.x + n.w / 2); y0 = Math.min(y0, n.y - n.h / 2); y1 = Math.max(y1, n.y + n.h / 2); });
    const m = 24; x0 -= m; y0 -= m; x1 += m; y1 += m;
    const W = x1 - x0, H = y1 - y0;
    let s = '<svg xmlns="http://www.w3.org/2000/svg" class="mapa-svg" viewBox="' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + W.toFixed(1) + ' ' + H.toFixed(1) + '" width="' + Math.round(W) + '" height="' + Math.round(H) + '" role="img" aria-label="Mapa mental: ' + esc(b.raiz.txt) + '" style="font-family:Nunito,system-ui,sans-serif">';
    if (paraImagem) s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + H + '" fill="#FFFFFF"/>';
    L.arestas.forEach(([a, c]) => {
      const sx = a.x + (c.x >= a.x ? a.w / 2 : -a.w / 2), ex = c.x - (c.x >= a.x ? c.w / 2 : -c.w / 2);
      const mx = (sx + ex) / 2;
      s += '<path d="M' + sx.toFixed(1) + ' ' + a.y.toFixed(1) + ' C' + mx.toFixed(1) + ' ' + a.y.toFixed(1) + ' ' + mx.toFixed(1) + ' ' + c.y.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + c.y.toFixed(1) + '" fill="none" stroke="' + c.cor + '" stroke-width="' + (c.nivel === 1 ? 3 : 2) + '" stroke-linecap="round" opacity="' + (c.nivel === 1 ? 0.9 : 0.7) + '"/>';
    });
    L.nos.forEach((n) => {
      const fill = n.nivel === 0 ? n.cor : n.nivel === 1 ? n.cor + '22' : '#FFFFFF';
      const stroke = n.nivel === 0 ? 'none' : n.cor;
      const tc = n.nivel === 0 ? '#FFFFFF' : '#1E1B3A';
      s += '<g class="mapa-no" data-mno="' + n.no.id + '" transform="translate(' + n.x.toFixed(1) + ' ' + n.y.toFixed(1) + ')">' +
        '<rect x="' + (-n.w / 2).toFixed(1) + '" y="' + (-n.h / 2).toFixed(1) + '" width="' + n.w.toFixed(1) + '" height="' + n.h.toFixed(1) + '" rx="' + (n.nivel === 0 ? Math.min(n.h / 2, 22) : 10) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (n.nivel === 1 ? 1.6 : 1.2) + '"/>';
      n.ls.forEach((l, i) => { s += '<text x="0" y="' + ((i - (n.ls.length - 1) / 2) * n.fs * 1.25 + n.fs * 0.36).toFixed(1) + '" text-anchor="middle" font-size="' + n.fs + '" font-weight="' + (n.nivel <= 1 ? 700 : 600) + '" fill="' + tc + '">' + esc(l) + '</text>'; });
      s += '</g>';
    });
    return s + '</svg>';
  }
  function mapaParaTexto(raiz) {
    const ls = [];
    const andar = (no, d) => { ls.push('  '.repeat(d) + no.txt); (no.filhos || []).forEach((f) => andar(f, d + 1)); };
    andar(raiz, 0);
    return ls.join('\n');
  }
  function textoParaMapa(txt, antigo) {
    const velhos = []; const andar = (no) => { velhos.push(no); (no.filhos || []).forEach(andar); }; if (antigo) andar(antigo);
    const usados = new Set();
    const linhas = String(txt || '').replace(/\t/g, '  ').split('\n').filter((l) => l.trim());
    if (!linhas.length) return { id: (antigo && antigo.id) || uid(), txt: 'Tema central', filhos: [] };
    const reaproveitar = (t) => { const v = velhos.find((x) => !usados.has(x.id) && x.txt === t); if (v) { usados.add(v.id); return v; } return null; };
    const mk = (t) => { const v = reaproveitar(t); return { id: v ? v.id : uid(), txt: t.slice(0, 120), filhos: [], cor: v ? v.cor : undefined }; };
    const raiz = mk(linhas[0].trim());
    const pilha = [{ no: raiz, nivel: -1 }];
    linhas.slice(1).forEach((l) => {
      const nivel = Math.floor((l.match(/^ */)[0].length) / 2);
      const no = mk(l.trim());
      while (pilha.length > 1 && pilha[pilha.length - 1].nivel >= nivel) pilha.pop();
      pilha[pilha.length - 1].no.filhos.push(no);
      pilha.push({ no, nivel });
    });
    const limpar = (n) => { if (!n.cor) delete n.cor; n.filhos.forEach(limpar); }; limpar(raiz);
    return raiz;
  }
  function acharNo(raiz, id, pai) {
    if (raiz.id === id) return { no: raiz, pai: pai || null };
    for (const f of raiz.filhos || []) { const r = acharNo(f, id, raiz); if (r) return r; }
    return null;
  }
  function mapaHTML(b) {
    const lista = !!mapaUi[b.id + ':lista'];
    const grande = !mapaUi[b.id + ':caber'];
    let h = '<div class="mapa-barra"><div class="seg" style="width:150px"><button class="' + (lista ? '' : 'on') + '" data-c="mapa-ver" data-id="' + b.id + '" data-v="mapa">Mapa</button><button class="' + (lista ? 'on' : '') + '" data-c="mapa-ver" data-id="' + b.id + '" data-v="lista">Lista</button></div>' +
      (b.livre && !lista ? '<button class="btn peq claro" data-c="mapa-reorg" data-id="' + b.id + '">Reorganizar</button>' : '') +
      '<span style="flex:1"></span>' +
      (!lista ? '<button class="icon-btn" style="background:var(--bg)" data-c="mapa-grande" data-id="' + b.id + '" aria-label="' + (grande ? 'Ajustar à tela' : 'Ver no tamanho real') + '" title="' + (grande ? 'Ajustar à tela' : 'Tamanho real') + '">' + svg(grande ? '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>' : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', 18) + '</button>' : '') +
      '<button class="icon-btn" style="background:var(--bg)" data-c="mapa-mais" data-id="' + b.id + '" aria-label="Mais opções do mapa">' + svg('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>', 18) + '</button></div>';
    if (lista) {
      h += '<div class="small muted">Uma ideia por linha. A primeira é o tema central. Use os botões para pôr uma linha dentro da outra.</div>' +
        '<textarea class="mapa-lista" data-mapa-lista="' + b.id + '" spellcheck="true" rows="' + Math.min(18, Math.max(6, mapaParaTexto(b.raiz).split('\n').length + 1)) + '">' + esc(mapaParaTexto(b.raiz)) + '</textarea>' +
        '<div class="row" style="gap:6px"><button class="btn peq claro" data-c="mapa-recuo" data-id="' + b.id + '" data-v="-1">← Voltar</button><button class="btn peq claro" data-c="mapa-recuo" data-id="' + b.id + '" data-v="1">Dentro →</button><span style="flex:1"></span><button class="btn peq" data-c="mapa-ver" data-id="' + b.id + '" data-v="mapa">Ver mapa</button></div>';
    } else {
      h += '<div class="mapa-area' + (grande ? ' grande' : '') + '" data-mapa-area="' + b.id + '">' + svgMapa(b) + '</div>' +
        '<div class="tiny muted">Toque numa ideia para editar ou criar outra ligada a ela. Arraste para mudar de lugar.</div>';
    }
    return h;
  }
  function trocarMapa(id) {
    const b = acharBloco(id); const el = $('[data-bloco="' + id + '"]'); if (!b || !el) return;
    const menu = el.querySelector('.bloco-menu');
    el.innerHTML = ''; if (menu) el.appendChild(menu);
    el.insertAdjacentHTML('beforeend', mapaHTML(b));
    centralizarMapas(el);
  }
  function centralizarMapas(raiz) {
    (raiz || document).querySelectorAll('[data-mapa-area]').forEach((a) => {
      const b = acharBloco(a.dataset.mapaArea); const g = b && a.querySelector('[data-mno="' + b.raiz.id + '"]');
      if (!g) return; const r = g.getBoundingClientRect(), ra = a.getBoundingClientRect();
      a.scrollLeft += (r.left + r.width / 2) - (ra.left + ra.width / 2); a.scrollTop += (r.top + r.height / 2) - (ra.top + ra.height / 2);
    });
  }
  function modalNoMapa(bid, nid) {
    const b = acharBloco(bid); if (!b) return;
    const r = acharNo(b.raiz, nid); if (!r) return;
    const ehRaiz = !r.pai;
    C().abrirModal('<div class="row between"><h2>' + (ehRaiz ? 'Tema central' : 'Ideia') + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>' +
      '<label class="campo">Texto<input data-mno-txt value="' + esc(r.no.txt) + '" maxlength="120"></label>' +
      '<div class="campo">Cor' + (ehRaiz ? '' : ' (vale para os galhos que saem daqui)') + '<div class="row" style="gap:8px;flex-wrap:wrap">' + MAPA_CORES.map((c) => '<button class="cor-bola' + (r.no.cor === c ? ' on' : '') + '" style="background:' + c + '" data-c="mno-cor" data-v="' + c + '" aria-label="Cor"></button>').join('') + '<button class="btn peq claro" data-c="mno-cor" data-v="">Automática</button></div></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn claro" style="flex:1" data-c="mno-filho">+ Ideia ligada a esta</button>' + (ehRaiz ? '' : '<button class="btn claro" style="flex:1" data-c="mno-irmao">+ Ideia do lado</button>') + '</div>' +
      '<div class="row" style="gap:8px">' + (ehRaiz ? '' : '<button class="btn contorno" style="flex:1" data-c="mno-apagar">Apagar</button>') + '<button class="btn" style="flex:2" data-c="mno-ok">Salvar</button></div>');
    mapaUi.edit = { bid, nid, cor: r.no.cor };
    setTimeout(() => { const i = $('[data-mno-txt]'); if (i) { i.focus(); i.select(); } }, 60);
  }
  function salvarNo(acao) {
    const ed = mapaUi.edit; if (!ed) return;
    const b = acharBloco(ed.bid); if (!b) return;
    const r = acharNo(b.raiz, ed.nid); if (!r) return;
    const t = (($('[data-mno-txt]') || {}).value || '').trim();
    if (t) r.no.txt = t.slice(0, 120);
    if (ed.cor) r.no.cor = ed.cor; else delete r.no.cor;
    let novo = null;
    if (acao === 'filho') { novo = { id: uid(), txt: 'Nova ideia', filhos: [] }; (r.no.filhos = r.no.filhos || []).push(novo); }
    if (acao === 'irmao' && r.pai) { novo = { id: uid(), txt: 'Nova ideia', filhos: [] }; r.pai.filhos.splice(r.pai.filhos.indexOf(r.no) + 1, 0, novo); }
    if (acao === 'apagar' && r.pai) { r.pai.filhos.splice(r.pai.filhos.indexOf(r.no), 1); }
    mapaUi.edit = null;
    C().fecharModal(); gravarPagina(editando); trocarMapa(b.id);
    if (novo) setTimeout(() => modalNoMapa(b.id, novo.id), 80);
  }
  function mapaParaFlashcards(b) {
    const cards = [];
    const andar = (no, caminho) => {
      const fs = no.filhos || [];
      if (fs.length) cards.push({ f: (caminho.length ? caminho.slice(-1)[0] + ' › ' : '') + no.txt, v: fs.map((f) => '• ' + f.txt).join('\n') });
      fs.forEach((f) => andar(f, caminho.concat([no.txt])));
    };
    andar(b.raiz, []);
    return cards;
  }
  async function mapaImagem(b) {
    const svgTxt = svgMapa(b, true);
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgTxt);
    const img = new Image();
    await new Promise((ok, erro) => { img.onload = ok; img.onerror = erro; img.src = url; });
    const esc2 = 2, cv = document.createElement('canvas');
    cv.width = img.width * esc2; cv.height = img.height * esc2;
    const ctx = cv.getContext('2d'); ctx.scale(esc2, esc2); ctx.drawImage(img, 0, 0);
    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    const nome = 'mapa-' + (b.raiz.txt || 'mental').toLowerCase().replace(/[^a-z0-9à-ú]+/gi, '-').slice(0, 40) + '.png';
    const arq = new File([blob], nome, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [arq] })) { try { await navigator.share({ files: [arq], title: b.raiz.txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  // arrastar nós (modo livre) e tocar para editar
  let arrastoMapa = null;
  document.addEventListener('pointerdown', (e) => {
    const g = e.target.closest && e.target.closest('[data-mno]'); if (!g) return;
    const area = g.closest('[data-mapa-area]'); if (!area) return;
    const svgEl = area.querySelector('svg');
    const ctm = svgEl.getScreenCTM(); if (!ctm) return;
    arrastoMapa = { bid: area.dataset.mapaArea, nid: g.dataset.mno, x0: e.clientX, y0: e.clientY, mexeu: false, esc: 1 / ctm.a, g, id: e.pointerId };
  });
  document.addEventListener('pointermove', (e) => {
    const a = arrastoMapa; if (!a || e.pointerId !== a.id) return;
    const dx = (e.clientX - a.x0) * a.esc, dy = (e.clientY - a.y0) * a.esc;
    if (!a.mexeu && Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 8) return;
    e.preventDefault();
    if (!a.mexeu) {
      a.mexeu = true;
      const b = acharBloco(a.bid); if (!b) { arrastoMapa = null; return; }
      if (!b.livre) { b.livre = true; b.pos = {}; layoutMapa(Object.assign({}, b, { livre: false })).nos.forEach((n) => { b.pos[n.no.id] = [Math.round(n.x), Math.round(n.y)]; }); }
      const r = acharNo(b.raiz, a.nid); const ids = []; const junta = (n) => { ids.push(n.id); (n.filhos || []).forEach(junta); }; if (r) junta(r.no);
      a.ids = ids; a.base = ids.map((id) => (b.pos[id] || [0, 0]).slice()); a.b = b;
      try { a.g.ownerSVGElement.setPointerCapture(e.pointerId); } catch (er) { /* */ }
    }
    a.ids.forEach((id, i) => { a.b.pos[id] = [Math.round(a.base[i][0] + dx), Math.round(a.base[i][1] + dy)]; });
    const area = $('[data-mapa-area="' + a.bid + '"]'); if (area) { area.innerHTML = svgMapa(a.b); }
  }, { passive: false });
  document.addEventListener('pointerup', (e) => {
    const a = arrastoMapa; if (!a || e.pointerId !== a.id) return;
    arrastoMapa = null;
    if (a.mexeu) { gravarPagina(editando); const ar = $('[data-mapa-area="' + a.bid + '"]'); const sl = ar ? [ar.scrollLeft, ar.scrollTop] : null; trocarMapa(a.bid); const ar2 = $('[data-mapa-area="' + a.bid + '"]'); if (ar2 && sl) { ar2.scrollLeft = sl[0]; ar2.scrollTop = sl[1]; } return; }
    modalNoMapa(a.bid, a.nid);
  });
  document.addEventListener('pointercancel', () => { arrastoMapa = null; });
  document.addEventListener('touchstart', (e) => { if (e.target.closest && e.target.closest('[data-mapa-area] [data-mno]')) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', (e) => {
    const t = e.target.closest && e.target.closest('[data-mapa-lista]'); if (!t) return;
    if (e.key === 'Tab') { e.preventDefault(); acoes['mapa-recuo']({ dataset: { id: t.dataset.mapaLista, v: e.shiftKey ? '-1' : '1' } }); }
    else if (e.key === 'Enter' && !e.shiftKey) {
      const v = t.value, ini = v.lastIndexOf('\n', t.selectionStart - 1) + 1, rec = (v.slice(ini).match(/^ */) || [''])[0];
      const nivel = ini === 0 ? '  ' : rec;
      e.preventDefault(); document.execCommand('insertText', false, '\n' + nivel);
    }
  });

  // ------------------------------------------------------------------
  // Exportar página ou caderno (PDF pela impressão, ou Markdown)
  // ------------------------------------------------------------------
  let exportPend = null;
  function modalExportar(tipo, id) {
    exportPend = { tipo, id, formato: 'pdf', respostas: true };
    const nome = tipo === 'pagina' ? ((paginas.get(id) || {}).titulo || 'Sem título') : ((acharCaderno(id) || {}).nome || 'Caderno');
    const temQuiz = (tipo === 'pagina' ? [paginas.get(id)] : paginasDe(id)).some((p) => p && p.blocos.some((b) => b.t === 'quiz'));
    C().abrirModal('<div class="row between"><h2>Exportar ' + (tipo === 'pagina' ? 'página' : 'caderno') + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>' +
      '<div class="small muted">' + esc(nome) + '</div>' +
      '<div class="exp-opcoes">' +
      '<button class="exp-op on" data-c="exp-formato" data-v="pdf"><span class="exp-ic">PDF</span><span><b>PDF</b><br><span class="small muted">Do jeito que está no caderno, com escrita à mão, imagens e PDFs. ' + (ehIOS() ? 'O app monta o arquivo e abre o compartilhar.' : 'Abre a tela de impressão: escolha "Salvar como PDF".') + '</span></span></button>' +
      '<button class="exp-op" data-c="exp-formato" data-v="md"><span class="exp-ic" style="background:#E2EEFA;color:#1F4F86">MD</span><span><b>Markdown (.md)</b><br><span class="small muted">Só o texto, para Notion, Obsidian ou GitHub. Desenhos e imagens entram como um aviso.</span></span></button>' +
      '</div>' +
      (temQuiz ? '<label class="row small" style="gap:10px"><span class="ck"><input type="checkbox" class="check" data-exp-resp checked>' + CK_SVG + '</span><span style="flex:1">Mostrar as respostas certas dos questionários</span></label>' : '') +
      '<div class="exp-acao">' + C().botaoBaixar('exp-ir', 'Exportar') + '<span class="small muted" id="exp-status" aria-live="polite">Toque para exportar</span></div>');
  }
  const paginasExport = () => exportPend.tipo === 'pagina' ? [paginas.get(exportPend.id)].filter(Boolean) : paginasDe(exportPend.id);
  const nomeArquivo = (t) => String(t || 'estudos').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 60) || 'estudos';

  // --- Markdown ---
  function htmlParaMd(html) {
    const tpl = document.createElement('template'); tpl.innerHTML = limparHTML(html || '');
    const inline = (no) => Array.from(no.childNodes).map((n) => {
      if (n.nodeType === 3) return n.textContent.replace(/ /g, ' ');
      if (n.nodeType !== 1) return '';
      const t = inline(n);
      switch (n.tagName) {
        case 'B': case 'STRONG': return t.trim() ? '**' + t + '**' : t;
        case 'I': case 'EM': return t.trim() ? '*' + t + '*' : t;
        case 'S': return t.trim() ? '~~' + t + '~~' : t;
        case 'U': return '<u>' + t + '</u>';
        case 'CODE': return '`' + t + '`';
        case 'MARK': return t.trim() ? '==' + t + '==' : t;
        case 'BR': return '\n';
        default: return t;
      }
    }).join('');
    const out = [];
    const bloco = (n) => {
      if (n.nodeType === 3) { const t = n.textContent.trim(); if (t) out.push(t); return; }
      if (n.nodeType !== 1) return;
      const tag = n.tagName;
      if (tag === 'HR') out.push('---');
      else if (tag === 'H2') out.push('### ' + inline(n).trim());
      else if (tag === 'H3') out.push('#### ' + inline(n).trim());
      else if (tag === 'BLOCKQUOTE') out.push(inline(n).trim().split('\n').map((l) => '> ' + l).join('\n'));
      else if (tag === 'UL' || tag === 'OL') {
        // listas dentro de listas ganham recuo de 3 espaços por nível
        const linhas = [];
        const lista = (l, nivel) => {
          let i = 0;
          Array.from(l.children).forEach((li) => {
            if (/^(UL|OL)$/.test(li.tagName)) { lista(li, nivel + 1); return; }
            const subs = Array.from(li.children).filter((c) => /^(UL|OL)$/.test(c.tagName));
            const so = { childNodes: Array.from(li.childNodes).filter((c) => !subs.includes(c)) };
            linhas.push('   '.repeat(nivel) + (l.tagName === 'OL' ? (++i) + '. ' : '- ') + inline(so).trim());
            subs.forEach((s) => lista(s, nivel + 1));
          });
        };
        lista(n, 0); out.push(linhas.join('\n'));
      }
      else if (tag === 'DIV' && n.classList.contains('tg')) {
        // lista suspensa: no Markdown vira <details>, que abre e fecha no GitHub e no Obsidian
        const t = n.querySelector(':scope > .tg-t'), c = n.querySelector(':scope > .tg-c');
        const dentro = c ? htmlParaMd(c.innerHTML) : '';
        out.push('<details><summary>' + (t ? inline(t).trim() : '') + '</summary>\n\n' + dentro + (dentro ? '\n\n' : '') + '</details>');
      }
      else if (tag === 'DIV' || tag === 'P') { if (Array.from(n.children).some((c) => /^(UL|OL|H2|H3|BLOCKQUOTE|DIV|P|HR)$/.test(c.tagName))) Array.from(n.childNodes).forEach(bloco); else { const t = inline(n).trim(); if (t) out.push(t); } }
      else { const t = inline({ childNodes: [n] }).trim(); if (t) out.push(t); }
    };
    // texto solto no começo vira um parágrafo
    let solto = [];
    const fecharSolto = () => { const t = solto.map((n) => inline({ childNodes: [n] })).join('').trim(); if (t) out.push(t); solto = []; };
    Array.from(tpl.content.childNodes).forEach((n) => { if (n.nodeType === 3 || /^(B|STRONG|I|EM|S|U|CODE|MARK|SPAN|BR)$/.test(n.tagName || '')) solto.push(n); else { fecharSolto(); bloco(n); } });
    fecharSolto();
    return out.join('\n\n');
  }
  function blocoMd(b, resp) {
    const cerca = (lang, txt) => '```' + (lang || '') + '\n' + String(txt || '').replace(/\n+$/, '') + '\n```';
    switch (b.t) {
      case 'texto': return htmlParaMd(b.html);
      case 'mapa': { const ls = []; const andar = (no, d) => { ls.push('  '.repeat(d) + '- ' + no.txt); (no.filhos || []).forEach((f) => andar(f, d + 1)); }; andar(b.raiz, 0); return '**Mapa mental**\n\n' + ls.join('\n'); }
      case 'folha': { const txts = (b.adesivos || []).filter((a) => a.k === 'txt' || a.k === 'etq').map((a) => '- ' + a.txt.replace(/\n/g, ' ')); return '*(Folha escrita à mão' + (b.fundo ? ' sobre o PDF "' + (b.fundo.nome || 'PDF') + '", página ' + b.fundo.pagina : '') + '. Veja a versão em PDF.)*' + (txts.length ? '\n\nTextos na folha:\n' + txts.join('\n') : ''); }
      case 'imagem': return '*(Imagem' + (b.legenda ? ': ' + b.legenda : '') + ')*';
      case 'arquivo': return '📎 ' + (b.nome || 'Arquivo');
      case 'audio': return '🎧 ' + (b.nome || 'Áudio');
      case 'link': return /^https?:\/\//i.test(b.url || '') ? '[' + (b.titulo || b.url) + '](' + b.url + ')' : (b.titulo || '');
      case 'checklist': return (b.itens || []).filter((it) => (it.t || '').trim()).map((it) => '- [' + (it.ok ? 'x' : ' ') + '] ' + it.t).join('\n');
      case 'tabela': { const L = b.linhas || []; if (!L.length) return ''; const linha = (r) => '| ' + r.map((c) => String(c || '').replace(/\|/g, '\\|').replace(/\n/g, ' ')).join(' | ') + ' |'; return [linha(L[0]), '| ' + L[0].map(() => '---').join(' | ') + ' |'].concat(L.slice(1).map(linha)).join('\n'); }
      case 'flashcards': return '**Flashcards**\n\n' + (b.cards || []).filter((c) => (c.f || '').trim()).map((c, i) => b.codigo ? (i + 1) + '. Frente:\n\n' + cerca('', c.f) + '\n\n   Verso: ' + c.v : (i + 1) + '. **' + c.f + '** — ' + c.v).join('\n');
      case 'codigo': return cerca(mdLang(b.lang || 'python'), b.codigo) + (b.saida && b.saida.texto ? '\n\nSaída:\n\n' + cerca('', b.saida.texto) : '');
      case 'desafio': return '**Desafio:** ' + (b.enunciado || '') + '\n\n' + cerca(mdLang(b.lang || 'python'), b.codigo) + (b.esperado ? '\n\nSaída esperada:\n\n' + cerca('', b.esperado) : '');
      case 'quiz': return '**' + (b.titulo || 'Questionário') + '**\n\n' + (b.perguntas || []).filter((q) => q.p.trim()).map((q, i) => (i + 1) + '. ' + q.p + '\n' + q.opcoes.filter((o) => o.trim()).map((o) => '   - ' + (resp ? '[' + (q.opcoes[q.certa] === o ? 'x' : ' ') + '] ' : '') + o).join('\n')).join('\n');
      default: return '';
    }
  }
  function paginaMd(p, nivel, resp) {
    const h = '#'.repeat(nivel);
    return h + ' ' + (p.titulo || 'Sem título') + '\n\n' + p.blocos.map((b) => blocoMd(b, resp)).filter((x) => x && x.trim()).join('\n\n');
  }
  // iPhone e iPad (o iPad recente se apresenta como Mac, mas tem tela de toque)
  const ehIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const appInstalado = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  // Importante: no iPhone, o "compartilhar" só abre se for chamado logo depois do toque.
  // Por isso esta função precisa ser chamada sem nenhuma espera (await) antes dela.
  // Devolve 'texto' quando mostrou o texto para copiar (a janela foi trocada).
  async function salvarArquivoTexto(nome, txt, tipo) {
    const blob = new Blob([txt], { type: tipo });
    const celular = ehIOS() || /Android/i.test(navigator.userAgent);
    if (celular && navigator.canShare) {
      // alguns celulares não aceitam o tipo "markdown"; aí manda como texto simples, com o mesmo nome .md
      let arq = new File([blob], nome, { type: tipo });
      if (!navigator.canShare({ files: [arq] })) arq = new File([blob], nome, { type: 'text/plain' });
      if (navigator.canShare({ files: [arq] })) {
        try { await navigator.share({ files: [arq], title: nome }); return 'feito'; } catch (e) { if (e && e.name === 'AbortError') return 'feito'; }
      }
    }
    // no app instalado do iPhone, o download comum não faz nada: mostra o texto para copiar
    if (ehIOS() && appInstalado()) { mostrarTextoParaCopiar(nome, txt); return 'texto'; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    return 'feito';
  }
  let textoParaCopiar = '';
  function mostrarTextoParaCopiar(nome, txt) {
    textoParaCopiar = txt;
    C().abrirModal('<div class="row between"><h2>Copiar o Markdown</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>' +
      '<div class="small muted">O iPhone não deixou salvar o arquivo ' + esc(nome) + '. Copie o texto e cole no Notion, Obsidian ou no app Notas.</div>' +
      '<textarea class="exp-texto" readonly rows="10">' + esc(txt) + '</textarea>' +
      '<button class="btn bloco" data-c="exp-copiar">Copiar tudo</button>');
  }
  async function copiarTextoExportado() {
    try { await navigator.clipboard.writeText(textoParaCopiar); C().toast('Texto copiado'); }
    catch (e) { const t = $('.exp-texto'); if (t) { t.focus(); t.select(); } C().toast('Selecionei o texto: toque em Copiar'); }
  }

  // --- PDF (versão para impressão) ---
  async function folhaComoImagem(b) {
    const W = 1240, H = Math.round(W * (b.prop || 1.414));
    const f = { b, W, H, dpr: 1, reg: { x: 0, y: 0, w: W, h: H, cheia: true }, alocado: true, fundo: document.createElement('canvas'), tinta: document.createElement('canvas'), el: document.createElement('div') };
    f.tinta.width = W; f.tinta.height = H; f.tinta.style.cssText = '';
    const final = document.createElement('canvas'); final.width = W; final.height = H;
    const cx = final.getContext('2d');
    if (b.fundo) {
      try {
        const doc = await docPdf(b.fundo.arquivoId); const pg = await doc.getPage(b.fundo.pagina);
        const v1 = pg.getViewport({ scale: 1 }); const vp = pg.getViewport({ scale: W / v1.width });
        f.fundo.width = W; f.fundo.height = H;
        const c2 = f.fundo.getContext('2d'); c2.fillStyle = '#fff'; c2.fillRect(0, 0, W, H);
        await pg.render({ canvasContext: c2, viewport: vp }).promise;
      } catch (e) { const c2 = f.fundo.getContext('2d'); f.fundo.width = W; f.fundo.height = H; c2.fillStyle = '#fff'; c2.fillRect(0, 0, W, H); }
    } else desenharFundo(f);
    desenharTinta(f);
    cx.drawImage(f.fundo, 0, 0, W, H); cx.drawImage(f.tinta, 0, 0, W, H);
    return final.toDataURL('image/jpeg', 0.92);
  }
  // nome da linguagem na exportação: no PDF, o mesmo rótulo da tela; no Markdown, o nome que os editores reconhecem.
  // O id interno continua igual ('xml' é o HTML, nome que o highlight.js usa).
  const nomeLang = (l) => (LINGUAGENS.find((x) => x[0] === l) || [l, l || ''])[1];
  const MD_LANG = { xml: 'html', plaintext: 'text' };
  const mdLang = (l) => (l in MD_LANG ? MD_LANG[l] : l || '');
  async function blocoParaImpressao(b, resp) {
    switch (b.t) {
      case 'texto': return '<div class="ex-txt">' + limparHTML(b.html) + '</div>';
      case 'mapa': return '<div class="ex-mapa">' + svgMapa(b, true) + '</div>';
      case 'folha': return '<img class="ex-folha" src="' + (await folhaComoImagem(b)) + '" alt="Folha escrita à mão">';
      case 'imagem': { const u = await urlDe(b.arquivoId); return u ? '<figure class="ex-fig"><img src="' + u + '" alt="' + esc(b.legenda || 'Imagem') + '">' + (b.legenda ? '<figcaption>' + esc(b.legenda) + '</figcaption>' : '') + '</figure>' : '<p class="ex-nota">(Imagem indisponível sem internet)</p>'; }
      case 'arquivo': return '<p class="ex-anexo">📎 ' + esc(b.nome || 'Arquivo') + '</p>';
      case 'audio': return '<p class="ex-anexo">🎧 ' + esc(b.nome || 'Áudio') + '</p>';
      case 'link': return '<p class="ex-anexo">🔗 <b>' + esc(b.titulo || b.url || '') + '</b><br><span class="ex-url">' + esc(b.url || '') + '</span></p>';
      case 'checklist': return '<ul class="ex-ck">' + (b.itens || []).filter((it) => (it.t || '').trim()).map((it) => '<li class="' + (it.ok ? 'ok' : '') + '"><span>' + (it.ok ? '☑' : '☐') + '</span>' + esc(it.t) + '</li>').join('') + '</ul>';
      case 'tabela': return '<table class="ex-tab">' + (b.linhas || []).map((r, i) => '<tr>' + r.map((c) => (i === 0 ? '<th>' : '<td>') + esc(c) + (i === 0 ? '</th>' : '</td>')).join('') + '</tr>').join('') + '</table>';
      case 'flashcards': return '<div class="ex-titulo-bloco">Flashcards</div><table class="ex-tab ex-fc"><tr><th>Frente</th><th>Verso</th></tr>' + (b.cards || []).filter((c) => (c.f || '').trim()).map((c) => '<tr><td>' + (b.codigo ? '<pre>' + esc(c.f) + '</pre>' : esc(c.f)) + '</td><td>' + (b.codigo ? '<pre>' + esc(c.v) + '</pre>' : esc(c.v)) + '</td></tr>').join('') + '</table>';
      case 'codigo': return '<pre class="ex-code"><span class="ex-lang">' + esc(nomeLang(b.lang || 'python')) + '</span>' + esc(b.codigo || '') + '</pre>' + (b.saida && b.saida.texto ? '<pre class="ex-saida">' + esc(b.saida.texto) + '</pre>' : '');
      case 'desafio': return '<div class="ex-titulo-bloco">Desafio</div><p>' + esc(b.enunciado || '') + '</p><pre class="ex-code"><span class="ex-lang">' + esc(nomeLang(b.lang || 'python')) + '</span>' + esc(b.codigo || '') + '</pre>' + (b.esperado ? '<div class="ex-titulo-bloco">Saída esperada</div><pre class="ex-saida">' + esc(b.esperado) + '</pre>' : '');
      case 'quiz': return '<div class="ex-titulo-bloco">' + esc(b.titulo || 'Questionário') + '</div><ol class="ex-quiz">' + (b.perguntas || []).filter((q) => q.p.trim()).map((q) => '<li><b>' + esc(q.p) + '</b><ul>' + q.opcoes.map((o, k) => o.trim() ? '<li class="' + (resp && q.certa === k ? 'certa' : '') + '">' + esc(o) + (resp && q.certa === k ? ' ✓' : '') + '</li>' : '').join('') + '</ul></li>').join('') + '</ol>';
      default: return '';
    }
  }
  // tira da página o conteúdo preparado para impressão
  let tituloAntesImpressao = null;
  function limparImpressao() {
    document.body.classList.remove('imprimindo');
    if (tituloAntesImpressao !== null) { document.title = tituloAntesImpressao; tituloAntesImpressao = null; }
    const el = document.getElementById('exportar'); if (el) { el.innerHTML = ''; el.classList.remove('ex-render'); }
  }
  window.addEventListener('hashchange', () => { if (document.body.classList.contains('imprimindo')) limparImpressao(); });
  // monta o conteúdo da exportação (capa, páginas e blocos) dentro de #exportar
  async function montarExportacao(pags, cad, resp, progresso) {
    limparImpressao();
    const total = Math.max(1, pags.reduce((n, p) => n + p.blocos.length, 0)); let feitos = 0;
    let h = '';
    if (cad && pags.length > 1) h += '<section class="ex-capa"><div class="ex-capa-livro">' + capaHTML(cad, true) + '</div><h1>' + esc(cad.nome) + '</h1><p>' + pags.length + ' páginas</p><ol class="ex-indice">' + pags.map((p) => '<li>' + esc(p.titulo || 'Sem título') + '</li>').join('') + '</ol></section>';
    for (const p of pags) {
      let corpo = '';
      for (const b of p.blocos) { corpo += '<div class="ex-bloco ex-' + b.t + '">' + (await blocoParaImpressao(b, resp)) + '</div>'; feitos++; if (progresso) progresso(feitos / total); }
      h += '<section class="ex-pagina"><h1>' + esc(p.titulo || 'Sem título') + '</h1>' + (cad && pags.length === 1 ? '<div class="ex-sub">' + esc(cad.nome) + '</div>' : '') + corpo + '</section>';
    }
    let el = document.getElementById('exportar');
    if (!el) { el = document.createElement('div'); el.id = 'exportar'; document.body.appendChild(el); }
    el.innerHTML = h;
    ajustarContraste(el);
    await Promise.all(Array.from(el.querySelectorAll('img')).map((i) => (i.complete ? null : new Promise((ok) => { i.onload = ok; i.onerror = ok; }))));
    return el;
  }
  // PC e Android: abre a tela de impressão ("Salvar como PDF")
  async function imprimir(pags, titulo, cad, resp, progresso) {
    await montarExportacao(pags, cad, resp, progresso && ((v) => progresso(0.95 * v)));
    tituloAntesImpressao = document.title;
    document.title = titulo;
    document.body.classList.add('imprimindo');
    const limpar = () => { limparImpressao(); window.removeEventListener('afterprint', limpar); };
    window.addEventListener('afterprint', limpar);
    if (progresso) { progresso(1); await new Promise((ok) => setTimeout(ok, 380)); C().fecharModal(); }
    try { window.print(); } catch (e) { limpar(); C().toast('Este navegador não deixou abrir a impressão'); }
  }

  // ---------- PDF gerado no próprio app (iPhone) ----------
  // O app instalado do iPhone não abre a tela de impressão. Então o app "fotografa" cada página
  // com o html2canvas (lib/, licença MIT), monta o arquivo PDF e o entrega pelo compartilhar.
  let html2canvasPronto = null;
  function carregarHtml2canvas() {
    if (!html2canvasPronto) {
      html2canvasPronto = new Promise((res, rej) => {
        if (window.html2canvas) { res(window.html2canvas); return; }
        const s = document.createElement('script');
        s.src = 'lib/html2canvas.min.js';
        s.onload = () => res(window.html2canvas);
        s.onerror = () => { html2canvasPronto = null; rej(new Error('html2canvas')); };
        document.head.appendChild(s);
      });
    }
    return html2canvasPronto;
  }
  // folha A4 em pontos (a unidade do PDF), com margem de 12,7 mm
  const A4 = { w: 595.28, h: 841.89, margem: 36 };
  const LARG_CSS = 700; // largura do conteúdo na tela (tem que ser igual à de #exportar.ex-render no style.css)
  const PT_POR_PX = (A4.w - 2 * A4.margem) / LARG_CSS;
  const ALT_CSS = Math.floor((A4.h - 2 * A4.margem) / PT_POR_PX); // altura de uma folha, em pixels da tela
  function dataUrlParaBytes(url) {
    const bin = atob(url.slice(url.indexOf(',') + 1)); const b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return b;
  }
  // monta um arquivo PDF simples: uma imagem JPEG por folha
  function montarPdf(folhas) {
    const partes = []; let pos = 0; const offs = [];
    const add = (x) => { let b = x; if (typeof x === 'string') { b = new Uint8Array(x.length); for (let i = 0; i < x.length; i++) b[i] = x.charCodeAt(i) & 255; } partes.push(b); pos += b.length; };
    add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    offs[1] = pos; add('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    offs[2] = pos; add('2 0 obj\n<< /Type /Pages /Kids [' + folhas.map((_, i) => (3 + i * 3) + ' 0 R').join(' ') + '] /Count ' + folhas.length + ' >>\nendobj\n');
    folhas.forEach((f, i) => {
      const pid = 3 + i * 3, cid = pid + 1, iid = pid + 2;
      const y = A4.h - A4.margem - f.altPt;
      const cs = 'q ' + f.largPt.toFixed(2) + ' 0 0 ' + f.altPt.toFixed(2) + ' ' + A4.margem + ' ' + y.toFixed(2) + ' cm /Im0 Do Q\n';
      offs[pid] = pos; add(pid + ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + A4.w + ' ' + A4.h + '] /Resources << /XObject << /Im0 ' + iid + ' 0 R >> >> /Contents ' + cid + ' 0 R >>\nendobj\n');
      offs[cid] = pos; add(cid + ' 0 obj\n<< /Length ' + cs.length + ' >>\nstream\n' + cs + 'endstream\nendobj\n');
      offs[iid] = pos; add(iid + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + f.w + ' /Height ' + f.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + f.jpeg.length + ' >>\nstream\n');
      add(f.jpeg); add('\nendstream\nendobj\n');
    });
    const total = 3 + folhas.length * 3; const xref = pos;
    let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (let i = 1; i < total; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    add(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(partes, { type: 'application/pdf' });
  }
  let pdfPronto = null;
  // bloco maior que a folha: sobe a partir do fim até achar uma faixa toda branca (o vão entre duas linhas de texto)
  function linhaEmBranco(cv, k, fim, minimo) {
    const cx = cv.getContext('2d');
    for (let yc = fim; yc > minimo; yc -= 1) {
      const d = cx.getImageData(0, Math.round(yc * k), cv.width, 1).data;
      let branca = true;
      for (let i = 0; i < d.length; i += 16) { if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) { branca = false; break; } }
      if (branca) return yc;
    }
    return fim;
  }
  async function gerarPdfNoApp(pags, titulo, cad, resp, progresso) {
    const [h2c, el] = await Promise.all([carregarHtml2canvas(), montarExportacao(pags, cad, resp, (v) => progresso(0.4 * v))]);
    el.classList.add('ex-render');
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const secoes = Array.from(el.children);
    const folhas = [];
    for (let s = 0; s < secoes.length; s++) {
      const sec = secoes[s]; const topo = sec.getBoundingClientRect().top;
      const altura = Math.ceil(sec.getBoundingClientRect().height);
      // o iPhone tem limite de tamanho de imagem: páginas muito compridas saem com menos resolução
      const escala = Math.max(0.6, Math.min(2, Math.sqrt(16e6 / (LARG_CSS * Math.max(1, altura)))));
      const cv = await h2c(sec, { scale: escala, backgroundColor: '#ffffff', useCORS: true, logging: false });
      const k = cv.height / altura;
      // pontos bons para virar a folha: o começo de cada bloco
      const quebras = Array.from(sec.children).map((b) => b.getBoundingClientRect().top - topo).filter((q) => q > 0);
      let y = 0;
      while (y < altura - 1) {
        let fim = Math.min(altura, y + ALT_CSS);
        if (fim < altura) {
          const boas = quebras.filter((q) => q > y + ALT_CSS * 0.25 && q <= fim);
          if (boas.length) fim = Math.max(...boas);
          else fim = linhaEmBranco(cv, k, fim, y + ALT_CSS * 0.6);
        }
        const hpx = Math.max(1, Math.round((fim - y) * k));
        const pedaco = document.createElement('canvas'); pedaco.width = cv.width; pedaco.height = hpx;
        const cx = pedaco.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, pedaco.width, hpx);
        cx.drawImage(cv, 0, Math.round(y * k), cv.width, hpx, 0, 0, cv.width, hpx);
        folhas.push({ jpeg: dataUrlParaBytes(pedaco.toDataURL('image/jpeg', 0.88)), w: pedaco.width, h: hpx, largPt: LARG_CSS * PT_POR_PX, altPt: (fim - y) * PT_POR_PX });
        y = fim;
      }
      progresso(0.4 + 0.55 * (s + 1) / secoes.length);
    }
    limparImpressao();
    if (!folhas.length) throw new Error('vazio');
    return new File([montarPdf(folhas)], nomeArquivo(titulo) + '.pdf', { type: 'application/pdf' });
  }
  // o compartilhar só abre logo depois de um toque: por isso o PDF pronto espera o toque em "Salvar PDF"
  async function salvarPdfPronto() {
    const arq = pdfPronto; if (!arq) return;
    if (navigator.canShare && navigator.canShare({ files: [arq] })) {
      try { await navigator.share({ files: [arq], title: arq.name }); pdfPronto = null; C().fecharModal(); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(arq); a.download = arq.name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  async function exportarAgora() {
    const ep = exportPend; if (!ep) return;
    const chk = $('[data-exp-resp]'); ep.respostas = chk ? chk.checked : true;
    lerTextosAbertos && editando && lerTextosAbertos();
    const pags = paginasExport();
    if (!pags.length) { C().toast('Nada para exportar ainda'); return; }
    const cad = ep.tipo === 'pagina' ? acharCaderno(pags[0].cadernoId) : acharCaderno(ep.id);
    const titulo = ep.tipo === 'pagina' ? (pags[0].titulo || 'Página') : (cad ? cad.nome : 'Caderno');
    const btn = $('[data-c="exp-ir"]'), st = $('#exp-status');
    if (btn && btn.disabled) return;
    if (btn) btn.disabled = true;
    const prog = (v) => { C().progressoBaixar(btn, v); if (st) st.textContent = v >= 1 ? 'Pronto!' : 'Preparando… ' + Math.round(v * 100) + '%'; };
    if (ep.formato === 'md') {
      // sem nenhuma espera antes de salvar: no iPhone o compartilhar só abre logo depois do toque
      const md = ep.tipo === 'pagina' ? paginaMd(pags[0], 1, ep.respostas) : '# ' + titulo + '\n\n' + pags.map((p) => paginaMd(p, 2, ep.respostas)).join('\n\n---\n\n');
      prog(1);
      const r = await salvarArquivoTexto(nomeArquivo(titulo) + '.md', md + '\n', 'text/markdown');
      if (r !== 'texto') C().fecharModal();
      return;
    }
    prog(0.02);
    await new Promise((ok) => setTimeout(ok, 120));
    if (ehIOS()) {
      try { pdfPronto = await gerarPdfNoApp(pags, titulo, cad, ep.respostas, prog); }
      catch (e) { limparImpressao(); if (btn) btn.disabled = false; if (st) st.textContent = 'Não deu para gerar o PDF. Tente de novo.'; return; }
      prog(1);
      const acao = $('.exp-acao');
      if (acao) acao.innerHTML = '<button class="btn bloco" data-c="exp-salvar-pdf">Salvar PDF</button>' +
        '<span class="small muted" style="text-align:center">Vai abrir o compartilhar: escolha <b>Salvar em Arquivos</b> ou mande para onde quiser.</span>';
      return;
    }
    try { await imprimir(pags, titulo, cad, ep.respostas, prog); prog(1); } catch (e) { limparImpressao(); C().fecharModal(); C().toast('Não deu para preparar o PDF'); return; }
    await new Promise((ok) => setTimeout(ok, 350));
    C().fecharModal();
  }

  // ------------------------------------------------------------------
  // Folha para escrever à mão
  // ------------------------------------------------------------------
  const folhas = new Map();
  let ro = null, io = null, pinchando = false;
  function pararFolhas() { selAtual = null; if (ro) ro.disconnect(); if (io) io.disconnect(); ro = null; io = null; folhas.clear(); }

  // limita o tamanho do desenho para não estourar a memória do celular quando o zoom é grande
  function dprPara(W, H) {
    const base = Math.min(window.devicePixelRatio || 1, 2.5);
    const max = Math.sqrt(10e6 / Math.max(1, W * H));
    return Math.max(0.6, Math.min(base, max));
  }

  function montarFolhas() {
    pararFolhas();
    if (!editando) return;
    ro = new ResizeObserver((ents) => { if (pinchando) return; ents.forEach((e) => { const f = folhas.get(e.target.dataset.folha); if (f) dimensionar(f); }); });
    io = new IntersectionObserver((ents) => ents.forEach((e) => {
      const f = folhas.get(e.target.dataset.folha); if (!f) return;
      f.visivel = e.isIntersecting;
      if (f.visivel) alocar(f); else liberar(f);
    }), { rootMargin: '900px 0px' });
    $$('[data-folha]').forEach((el) => {
      const b = acharBloco(el.dataset.folha); if (!b) return;
      const f = { el, b, wrap: el.parentElement, fundo: el.querySelector('.fundo'), tinta: el.querySelector('.tinta'), W: 0, H: 0, dpr: 1, fundoPronto: false, alocado: false, visivel: false, traco: null };
      folhas.set(b.id, f);
      ligarCaneta(f);
      ro.observe(el); io.observe(el);
    });
  }
  function dimensionar(f, forcar) {
    const r = f.el.getBoundingClientRect();
    const W = Math.round(r.width), H = Math.round(r.height);
    if (!W) return;
    if (!forcar && W === f.W && H === f.H && f.alocado) return;
    f.W = W; f.H = H;
    f.alocado = false;
    if (f.visivel) alocar(f);
  }
  // com zoom grande, desenha só a parte da folha que está na tela (mais uma margem), para ficar nítido sem pesar
  const ORCAMENTO = 8e6;
  function calcRegiao(f) {
    const W = f.W, H = f.H;
    const base = Math.min(window.devicePixelRatio || 1, 2.5);
    if (W * H * base * base <= ORCAMENTO) return { x: 0, y: 0, w: W, h: H, cheia: true };
    const r = f.el.getBoundingClientRect(), wr = f.wrap ? f.wrap.getBoundingClientRect() : r;
    const vl = Math.max(r.left, wr.left, 0), vr = Math.min(r.right, wr.right, window.innerWidth);
    const vt = Math.max(r.top, 0), vb = Math.min(r.bottom, window.innerHeight);
    const mx = window.innerWidth * 0.5, my = window.innerHeight * 0.6;
    let x0 = vl - r.left - mx, x1 = vr - r.left + mx, y0 = vt - r.top - my, y1 = vb - r.top + my;
    if (vr <= vl || vb <= vt) { x0 = 0; x1 = Math.min(W, window.innerWidth * 2); y0 = (vb <= 0 ? H - window.innerHeight * 2 : 0); y1 = y0 + window.innerHeight * 2; }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
    return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0), cheia: false };
  }
  function prepararCanvas(f, cv) {
    const g = f.reg, d = f.dpr;
    cv.width = Math.max(1, Math.round(g.w * d)); cv.height = Math.max(1, Math.round(g.h * d));
    cv.style.left = (100 * g.x / f.W) + '%'; cv.style.top = (100 * g.y / f.H) + '%';
    cv.style.width = (100 * g.w / f.W) + '%'; cv.style.height = (100 * g.h / f.H) + '%';
  }
  // contexto já posicionado nas coordenadas da folha inteira
  function ctxDe(f, cv) { const c = cv.getContext('2d'); const g = f.reg || { x: 0, y: 0 }; c.setTransform(f.dpr, 0, 0, f.dpr, -g.x * f.dpr, -g.y * f.dpr); return c; }
  function alocar(f) {
    if (!f.W) { const r = f.el.getBoundingClientRect(); f.W = Math.round(r.width); f.H = Math.round(r.height); }
    if (!f.W) return;
    if (!f.alocado) {
      f.reg = calcRegiao(f);
      const base = Math.min(window.devicePixelRatio || 1, 2.5);
      f.dpr = Math.max(0.6, Math.min(base, Math.sqrt(ORCAMENTO / Math.max(1, f.reg.w * f.reg.h))));
      prepararCanvas(f, f.tinta);
      f.alocado = true; f.fundoPronto = false;
      desenharTinta(f);
    }
    if (!f.fundoPronto) desenharFundo(f);
  }
  // ao rolar ou dar zoom, redesenha a região quando a parte visível sai dela
  let rafRegiao = 0;
  function checarRegioes() {
    rafRegiao = 0;
    folhas.forEach((f) => {
      if (!f.alocado || !f.reg || f.reg.cheia || f.traco || pinchando) return;
      const r = f.el.getBoundingClientRect(), wr = f.wrap ? f.wrap.getBoundingClientRect() : r;
      const vl = Math.max(r.left, wr.left, 0) - r.left, vr = Math.min(r.right, wr.right, window.innerWidth) - r.left;
      const vt = Math.max(r.top, 0) - r.top, vb = Math.min(r.bottom, window.innerHeight) - r.top;
      if (vr <= vl || vb <= vt) return;
      const g = f.reg;
      if (vl < g.x - 1 || vr > g.x + g.w + 1 || vt < g.y - 1 || vb > g.y + g.h + 1) { f.alocado = false; alocar(f); }
    });
  }
  const pedirRegioes = () => { if (!rafRegiao && folhas.size) rafRegiao = requestAnimationFrame(checarRegioes); };
  window.addEventListener('scroll', pedirRegioes, { passive: true });
  document.addEventListener('scroll', (e) => { if (e.target && e.target.classList && e.target.classList.contains('folha-wrap')) pedirRegioes(); }, { passive: true, capture: true });
  window.addEventListener('resize', pedirRegioes);
  function liberar(f) {
    if (!f.alocado && !f.fundoPronto) return;
    f.tinta.width = 1; f.tinta.height = 1; f.fundo.width = 1; f.fundo.height = 1;
    f.alocado = false; f.fundoPronto = false;
  }

  function aplicarZoom(novo, foco) {
    novo = Math.min(8, Math.max(1, Math.round(novo * 100) / 100));
    if (novo === ui.zoom) return;
    const alvo = foco && foco.f ? foco.f : null;
    let antes = null;
    if (alvo) { const r = alvo.el.getBoundingClientRect(); antes = { fx: (foco.x - r.left) / r.width, fy: (foco.y - r.top) / r.height }; }
    ui.zoom = novo;
    folhas.forEach((f) => { f.el.style.width = (novo * 100) + '%'; });
    if (alvo && antes) {
      const r2 = alvo.el.getBoundingClientRect();
      window.scrollBy(0, (r2.top + antes.fy * r2.height) - foco.y);
      if (alvo.wrap) alvo.wrap.scrollLeft += (r2.left + antes.fx * r2.width) - foco.x;
    }
    const t = $('#zoom-txt'); if (t) t.textContent = Math.round(novo * 100) + '%';
    guardarUi();
  }
  function zoomCentro(delta) {
    let f = null, melhor = Infinity;
    folhas.forEach((x) => { const r = x.el.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - window.innerHeight / 2); if (r.bottom > 0 && r.top < window.innerHeight && d < melhor) { melhor = d; f = x; } });
    const novo = delta === 0 ? 1 : ui.zoom * (delta > 0 ? 1.25 : 0.8);
    aplicarZoom(novo, f ? { f, x: Math.max(f.wrap.getBoundingClientRect().left, 0) + Math.min(window.innerWidth, f.wrap.clientWidth) / 2, y: window.innerHeight / 2 } : null);
  }

  function desenharFundo(f) {
    if (!f.W || !f.alocado) return;
    f.fundoPronto = true;
    const dpr = f.dpr;
    const cv = f.fundo, W = f.W, H = f.H;
    prepararCanvas(f, cv);
    if (f.b.fundo) { renderizarPdf(f); return; }
    const ctx = ctxDe(f, cv);
    ctx.clearRect(0, 0, W, H);
    const papel = PAPEIS.find((x) => x[0] === f.b.papel) || PAPEIS[0];
    const escuro = papel[0] === 'escuro';
    ctx.fillStyle = papel[2]; ctx.fillRect(0, 0, W, H);
    const m = f.b.modelo || 'lisa';
    const passo = W * 0.045;
    ctx.strokeStyle = escuro ? '#45405F' : '#DEDAEC'; ctx.lineWidth = 1; ctx.fillStyle = escuro ? '#5A5480' : '#C3BEDA';
    if (m === 'pautada' || m === 'cornell') {
      for (let y = passo * 2.2; y < H - passo * 0.5; y += passo) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      if (m === 'pautada') { ctx.strokeStyle = '#F0B8B0'; ctx.beginPath(); ctx.moveTo(W * 0.1, 0); ctx.lineTo(W * 0.1, H); ctx.stroke(); }
    }
    if (m === 'quadriculada') {
      const g = W * 0.04;
      for (let x = g; x < W; x += g) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = g; y < H; y += g) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    }
    if (m === 'pontilhada') {
      const g = W * 0.04;
      for (let x = g; x < W; x += g) for (let y = g; y < H; y += g) { ctx.beginPath(); ctx.arc(x, y, 1.2, 0, Math.PI * 2); ctx.fill(); }
    }
    if (m === 'cornell') {
      ctx.strokeStyle = '#B9B2DA'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(W * 0.3, passo * 1.2); ctx.lineTo(W * 0.3, H * 0.78); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, H * 0.78); ctx.lineTo(W, H * 0.78); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, passo * 1.2); ctx.lineTo(W, passo * 1.2); ctx.stroke();
      ctx.fillStyle = '#9A94B8'; ctx.font = Math.max(10, W * 0.022) + 'px Nunito, sans-serif';
      ctx.fillText('Palavras-chave', W * 0.02, passo * 0.85); ctx.fillText('Anotações', W * 0.32, passo * 0.85); ctx.fillText('Resumo', W * 0.02, H * 0.78 + passo * 0.8);
    }
  }

  // PDF (pdf.js)
  let pdfjs = null;
  const pdfDocs = new Map();
  function carregarPdfjs() {
    if (!pdfjs) {
      pdfjs = new Promise((res, rej) => {
        if (window.pdfjsLib) { res(window.pdfjsLib); return; }
        const s = document.createElement('script');
        s.src = 'lib/pdf.min.js';
        s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js'; res(window.pdfjsLib); };
        s.onerror = () => { pdfjs = null; rej(new Error('pdfjs')); };
        document.head.appendChild(s);
      });
    }
    return pdfjs;
  }
  async function docPdf(arqId) {
    if (pdfDocs.has(arqId)) return pdfDocs.get(arqId);
    const pr = (async () => {
      const lib = await carregarPdfjs();
      const blob = await obterBlob(arqId);
      if (!blob) throw new Error('sem-arquivo');
      const data = new Uint8Array(await blob.arrayBuffer());
      return lib.getDocument({ data }).promise;
    })();
    pdfDocs.set(arqId, pr);
    pr.catch(() => pdfDocs.delete(arqId));
    return pr;
  }
  async function renderizarPdf(f) {
    const aviso = f.el.querySelector('.pdf-carregando');
    try {
      const doc = await docPdf(f.b.fundo.arquivoId);
      const pg = await doc.getPage(f.b.fundo.pagina);
      const v1 = pg.getViewport({ scale: 1 });
      const dpr = f.dpr, g = f.reg || { x: 0, y: 0 };
      const vp = pg.getViewport({ scale: (f.W * dpr) / v1.width });
      const cv = f.fundo;
      if (!f.alocado) { f.fundoPronto = false; return; }
      const regAntes = f.reg;
      const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
      await pg.render({ canvasContext: ctx, viewport: vp, transform: [1, 0, 0, 1, -g.x * dpr, -g.y * dpr] }).promise;
      if (f.reg !== regAntes) return;
      if (aviso) aviso.remove();
    } catch (e) {
      f.fundoPronto = false;
      if (aviso) aviso.textContent = e.message === 'sem-arquivo' ? 'PDF indisponível (sem internet?)' : 'Não deu para abrir este PDF';
    }
  }

  // ---------- desenho: itens (traços, formas, adesivos, etiquetas, textos) ----------
  const FONTE_EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const ehForma = (it) => it && it.f === 'forma';
  function pontosDe(it) {
    if (it.p) return it.p;
    if (ehForma(it)) {
      const [x1, y1] = it.a, [x2, y2] = it.b, out = [];
      if (it.k === 'linha' || it.k === 'seta') { for (let i = 0; i <= 12; i++) out.push([x1 + (x2 - x1) * i / 12, y1 + (y2 - y1) * i / 12]); return out; }
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, rx = Math.abs(x2 - x1) / 2, ry = Math.abs(y2 - y1) / 2;
      if (it.k === 'elipse') { for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2; out.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]); } return out; }
      const xa = Math.min(x1, x2), xb = Math.max(x1, x2), ya = Math.min(y1, y2), yb = Math.max(y1, y2);
      for (let i = 0; i <= 8; i++) { const u = i / 8; out.push([xa + (xb - xa) * u, ya], [xa + (xb - xa) * u, yb], [xa, ya + (yb - ya) * u], [xb, ya + (yb - ya) * u]); }
      return out;
    }
    return [[it.x, it.y]];
  }
  function caixaDe(it) {
    if (it.p || ehForma(it)) {
      const ps = pontosDe(it); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      ps.forEach((q) => { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
      const m = (it.w || 0.003) / 2; return [x0 - m, y0 - m, x1 + m, y1 + m];
    }
    if (it.k === 'txt') { const ls = String(it.txt || '').split('\n'); const larg = Math.max(...ls.map((l) => l.length), 1) * it.s * 0.56; return [it.x, it.y, it.x + larg, it.y + ls.length * it.s * 1.25]; }
    if (it.k === 'etq') { const larg = String(it.txt || '').length * it.s * 0.26 + it.s * 0.5; return [it.x - larg / 2, it.y - it.s * 0.3, it.x + larg / 2, it.y + it.s * 0.3]; }
    return [it.x - it.s / 2, it.y - it.s / 2, it.x + it.s / 2, it.y + it.s / 2];
  }
  function moverItem(it, dx, dy) {
    if (it.p) it.p.forEach((q) => { q[0] = Math.round((q[0] + dx) * 10000) / 10000; q[1] = Math.round((q[1] + dy) * 10000) / 10000; });
    else if (ehForma(it)) { it.a = [it.a[0] + dx, it.a[1] + dy]; it.b = [it.b[0] + dx, it.b[1] + dy]; }
    else { it.x += dx; it.y += dy; }
  }
  function rRect(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  function desenharAdesivo(ctx, a, W) {
    ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (a.k === 'etq') {
      const fs = a.s * W * 0.42; ctx.font = '800 ' + fs + 'px Nunito, system-ui, sans-serif';
      const tw = ctx.measureText(a.txt).width, pw = tw + fs * 1.3, ph = fs * 1.55;
      ctx.fillStyle = a.cor || '#FFE3CC'; rRect(ctx, a.x * W - pw / 2, a.y * W - ph / 2, pw, ph, ph * 0.32); ctx.fill();
      ctx.fillStyle = a.tc || '#1E1B3A'; ctx.fillText(a.txt, a.x * W, a.y * W + fs * 0.05); return;
    }
    if (a.k === 'txt') {
      const fs = a.s * W; ctx.font = '600 ' + fs + 'px Nunito, system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = a.cor || '#1E1B3A';
      String(a.txt || '').split('\n').forEach((l, i) => ctx.fillText(l, a.x * W, a.y * W + i * fs * 1.25)); return;
    }
    ctx.font = (a.s * W) + 'px ' + FONTE_EMOJI; ctx.fillText(a.e, a.x * W, a.y * W);
  }
  function desenharForma(ctx, t, W) {
    const [x1, y1] = t.a.map((n) => n * W), [x2, y2] = t.b.map((n) => n * W);
    ctx.globalAlpha = 1; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = t.c; ctx.lineWidth = Math.max(1, t.w * W * 1.1);
    const enche = () => { if (t.fill) { ctx.globalAlpha = 0.16; ctx.fillStyle = t.c; ctx.fill(); ctx.globalAlpha = 1; } ctx.stroke(); };
    if (t.k === 'linha' || t.k === 'seta') {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (t.k === 'seta') {
        const ang = Math.atan2(y2 - y1, x2 - x1), L = Math.max(10, Math.min(Math.hypot(x2 - x1, y2 - y1) * 0.35, ctx.lineWidth * 5 + 8));
        ctx.beginPath(); ctx.moveTo(x2 - L * Math.cos(ang - 0.5), y2 - L * Math.sin(ang - 0.5)); ctx.lineTo(x2, y2); ctx.lineTo(x2 - L * Math.cos(ang + 0.5), y2 - L * Math.sin(ang + 0.5)); ctx.stroke();
      }
      return;
    }
    const x = Math.min(x1, x2), y = Math.min(y1, y2), w = Math.abs(x2 - x1), h = Math.abs(y2 - y1);
    if (t.k === 'elipse') { ctx.beginPath(); ctx.ellipse(x + w / 2, y + h / 2, Math.max(0.5, w / 2), Math.max(0.5, h / 2), 0, 0, Math.PI * 2); enche(); return; }
    if (t.k === 'balao') { rRect(ctx, x, y, w, h, Math.min(h / 2, w / 4)); enche(); return; }
    rRect(ctx, x, y, w, h, W * 0.004); enche();
  }
  function desenharTinta(f, extra) {
    if (!f.alocado) return;
    const ctx = ctxDe(f, f.tinta);
    ctx.clearRect(0, 0, f.W, f.H);
    (f.b.tracos || []).forEach((t) => desenharTraco(ctx, t, f.W));
    (f.b.adesivos || []).forEach((a) => desenharAdesivo(ctx, a, f.W));
    if (extra) extra(ctx);
    if (f.sel && f.sel.itens.length) {
      const c = f.sel.caixa, W = f.W, pad = 6;
      ctx.globalAlpha = 1; ctx.setLineDash([6, 4]); ctx.strokeStyle = '#5B4BDB'; ctx.lineWidth = 1.5;
      ctx.strokeRect(c[0] * W - pad, c[1] * W - pad, (c[2] - c[0]) * W + pad * 2, (c[3] - c[1]) * W + pad * 2); ctx.setLineDash([]);
      const hx = c[2] * W + pad, hy = c[3] * W + pad;
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(hx, hy, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#5B4BDB'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx - 4, hy - 4); ctx.lineTo(hx + 4, hy + 4); ctx.moveTo(hx + 1, hy + 4); ctx.lineTo(hx + 4, hy + 4); ctx.lineTo(hx + 4, hy + 1); ctx.moveTo(hx - 1, hy - 4); ctx.lineTo(hx - 4, hy - 4); ctx.lineTo(hx - 4, hy - 1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function desenharTraco(ctx, t, W) {
    if (ehForma(t)) { desenharForma(ctx, t, W); return; }
    const p = t.p;
    if (!p || !p.length) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = t.c; ctx.fillStyle = t.c;
    if (t.f === 'marca') {
      ctx.globalAlpha = 0.38;
      ctx.lineWidth = t.w * W; ctx.lineCap = 'square';
      ctx.beginPath(); ctx.moveTo(p[0][0] * W, p[0][1] * W);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] * W, p[i][1] * W);
      if (p.length === 1) ctx.lineTo(p[0][0] * W + 0.1, p[0][1] * W);
      ctx.stroke(); ctx.globalAlpha = 1; return;
    }
    if (t.f === 'lapis') {
      const passadas = [[0, 0, 0.62, 0.9], [0.35, -0.3, 0.3, 0.6], [-0.3, 0.35, 0.25, 0.5]];
      passadas.forEach(([ox, oy, al, lw]) => {
        ctx.globalAlpha = al; ctx.lineWidth = Math.max(0.6, t.w * W * lw);
        ctx.beginPath(); ctx.moveTo(p[0][0] * W + ox, p[0][1] * W + oy);
        for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] * W + ox, p[i][1] * W + oy);
        if (p.length === 1) ctx.lineTo(p[0][0] * W + ox + 0.5, p[0][1] * W + oy);
        ctx.stroke();
      });
      ctx.globalAlpha = 1; return;
    }
    ctx.globalAlpha = 1;
    if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0][0] * W, p[0][1] * W, t.w * W * 0.6, 0, Math.PI * 2); ctx.fill(); return; }
    const pincel = t.f === 'pincel';
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i];
      const pr = ((a[2] || 0.5) + (b[2] || 0.5)) / 2;
      if (pincel) {
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        ctx.lineWidth = t.w * W * (0.25 + 1.15 * Math.abs(Math.sin(ang - Math.PI / 4))) * (0.6 + pr * 0.8);
      } else ctx.lineWidth = t.w * W * (0.45 + pr * 1.1);
      ctx.beginPath();
      if (i > 1) { const z = p[i - 2]; ctx.moveTo(((z[0] + a[0]) / 2) * W, ((z[1] + a[1]) / 2) * W); ctx.quadraticCurveTo(a[0] * W, a[1] * W, ((a[0] + b[0]) / 2) * W, ((a[1] + b[1]) / 2) * W); }
      else { ctx.moveTo(a[0] * W, a[1] * W); ctx.lineTo(((a[0] + b[0]) / 2) * W, ((a[1] + b[1]) / 2) * W); }
      ctx.stroke();
    }
    const u = p[p.length - 1], v = p[p.length - 2];
    ctx.beginPath(); ctx.moveTo(((v[0] + u[0]) / 2) * W, ((v[1] + u[1]) / 2) * W); ctx.lineTo(u[0] * W, u[1] * W); ctx.stroke();
  }

  // reconhece uma forma desenhada à mão (segurar a caneta parada no fim do traço)
  function reconhecerForma(t) {
    const p = t.p; if (!p || p.length < 8) return null;
    let L = 0, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    p.forEach((q, i) => { if (i) L += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    const w = x1 - x0, h = y1 - y0, diag = Math.hypot(w, h);
    if (diag < 0.025) return null;
    const ini = p[0], fim = p[p.length - 1], dEnds = Math.hypot(fim[0] - ini[0], fim[1] - ini[1]);
    const base = { f: 'forma', c: t.c, w: t.f === 'marca' ? 0.004 : Math.max(0.0018, t.w) };
    if (dEnds > 0.75 * L) {
      const dx = fim[0] - ini[0], dy = fim[1] - ini[1];
      const desvio = Math.max(...p.map((q) => Math.abs((q[0] - ini[0]) * dy - (q[1] - ini[1]) * dx) / (dEnds || 1)));
      if (desvio / (dEnds || 1) < 0.07) return Object.assign(base, { k: 'linha', a: [ini[0], ini[1]], b: [fim[0], fim[1]] });
      return null;
    }
    if (dEnds > 0.25 * diag + 0.01 || w < 0.01 || h < 0.01) return null;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = w / 2, ry = h / 2;
    const errE = p.reduce((s, q) => s + Math.abs(Math.hypot((q[0] - cx) / rx, (q[1] - cy) / ry) - 1), 0) / p.length;
    const errR = p.reduce((s, q) => s + Math.min(Math.abs(q[0] - x0), Math.abs(q[0] - x1), Math.abs(q[1] - y0), Math.abs(q[1] - y1)), 0) / p.length / Math.min(w, h);
    if (errR < 0.07 && errR * 1.7 < errE) return Object.assign(base, { k: 'ret', a: [x0, y0], b: [x1, y1] });
    if (errE < 0.16) {
      if (Math.abs(w - h) / Math.max(w, h) < 0.15) { const r = (w + h) / 4; return Object.assign(base, { k: 'elipse', a: [cx - r, cy - r], b: [cx + r, cy + r] }); }
      return Object.assign(base, { k: 'elipse', a: [x0, y0], b: [x1, y1] });
    }
    if (errR < 0.1) return Object.assign(base, { k: 'ret', a: [x0, y0], b: [x1, y1] });
    return null;
  }

  function dentroPoligono(pt, poli) {
    let dentro = false;
    for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
      const [xi, yi] = poli[i], [xj, yj] = poli[j];
      if (((yi > pt[1]) !== (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / ((yj - yi) || 1e-9) + xi)) dentro = !dentro;
    }
    return dentro;
  }
  function caixaSel(itens) {
    let c = [Infinity, Infinity, -Infinity, -Infinity];
    itens.forEach((x) => { const k = caixaDe(x.item); c = [Math.min(c[0], k[0]), Math.min(c[1], k[1]), Math.max(c[2], k[2]), Math.max(c[3], k[3])]; });
    return c;
  }
  let selAtual = null;
  function limparSelecao(redesenhar) {
    if (!selAtual) return;
    const f = selAtual; selAtual = null; f.sel = null;
    const m = f.el.querySelector('.laco-menu'); if (m) m.remove();
    if (redesenhar !== false) desenharTinta(f);
  }
  function mostrarMenuLaco(f) {
    let m = f.el.querySelector('.laco-menu');
    if (!f.sel || !f.sel.itens.length) { if (m) m.remove(); return; }
    if (!m) { m = document.createElement('div'); m.className = 'laco-menu'; f.el.appendChild(m); }
    const umTexto = f.sel.itens.length === 1 && f.sel.itens[0].item.k === 'txt';
    m.innerHTML = '<button data-c="laco-cor">Pintar</button><button data-c="laco-duplicar">Duplicar</button>' + (umTexto ? '<button data-c="laco-editar">Editar</button>' : '') + '<button data-c="laco-apagar">Apagar</button>';
    const c = f.sel.caixa, W = f.W;
    const topo = c[1] * W - 52;
    m.style.left = Math.max(4, Math.min(W - 250, c[0] * W)) + 'px';
    m.style.top = (topo < 4 ? Math.min(f.H - 48, c[3] * W + 22) : topo) + 'px';
  }

  // cópia só dos campos de posição e tamanho (para desfazer redimensionar)
  function fotoItem(it) {
    const o = {};
    ['p', 'a', 'b', 'w', 'x', 'y', 's'].forEach((k) => { if (it[k] != null) o[k] = JSON.parse(JSON.stringify(it[k])); });
    return o;
  }
  function escalarItem(it, orig, anc, k) {
    const esc = (q) => [Math.round((anc[0] + (q[0] - anc[0]) * k) * 10000) / 10000, Math.round((anc[1] + (q[1] - anc[1]) * k) * 10000) / 10000].concat(q.length > 2 ? [q[2]] : []);
    if (orig.p) it.p = orig.p.map(esc);
    if (orig.a) { it.a = esc(orig.a); it.b = esc(orig.b); }
    if (orig.w != null) it.w = Math.max(0.0008, orig.w * k);
    if (orig.x != null) { const q = esc([orig.x, orig.y]); it.x = q[0]; it.y = q[1]; }
    if (orig.s != null) it.s = Math.max(0.008, orig.s * k);
  }
  function ligarCaneta(f) {
    const cv = f.tinta;
    let rolando = null, pinca = null;
    const dedos = new Map();
    const pos = (e) => { const r = f.el.getBoundingClientRect(); return [(e.clientX - r.left) / f.W, (e.clientY - r.top) / f.W, e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5]; };
    const r4 = (n) => Math.round(n * 10000) / 10000;
    const iniciarPinca = () => {
      const [a, b] = Array.from(dedos.values());
      if (f.traco) { clearTimeout(f.traco.hold); f.traco = null; desenharTinta(f); }
      rolando = null;
      pinca = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: ui.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      pinchando = true;
    };
    const tentarForma = () => {
      const tr = f.traco; if (!tr || !tr.t || !tr.t.p || tr.forma) return;
      const nova = reconhecerForma(tr.t); if (!nova) return;
      tr.t = nova; tr.virouForma = true;
      desenharTinta(f, (ctx) => desenharTraco(ctx, nova, f.W));
      if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* */ }
    };
    cv.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      aplicarZoom(ui.zoom * (e.deltaY < 0 ? 1.1 : 0.9), { f, x: e.clientX, y: e.clientY });
    }, { passive: false });
    cv.addEventListener('pointerdown', (e) => {
      if (ui.modo !== 'escrever') return;
      if (e.pointerType === 'pen' && !ui.canetaVista) {
        ui.canetaVista = true;
        if (!ui.soCaneta) { ui.soCaneta = true; const pb = $('#pg-blocos'); if (pb) pb.classList.add('so-caneta'); trocarBarra(); C().toast('Caneta detectada: agora só ela escreve e o dedo rola a página.'); }
        guardarUi();
      }
      if (e.pointerType === 'touch') {
        dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (dedos.size === 2) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } iniciarPinca(); return; }
        if (dedos.size > 2) return;
      }
      if (ui.soCaneta && e.pointerType === 'touch') { rolando = { x: e.clientX, y: e.clientY, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } return; }
      e.preventDefault();
      ui.blocoAtual = f.b.id;
      try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      const pt = pos(e);
      // botão lateral da S-Pen ou ponta borracha = borracha
      const borrachaCaneta = e.pointerType === 'pen' && ((e.buttons & 2) || (e.buttons & 32) || e.button === 5);
      const ferr = borrachaCaneta ? 'borracha' : ui.ferr;
      if (ferr !== 'laco' && selAtual) limparSelecao();
      if (ferr === 'adesivo') {
        const tam = [0.06, 0.09, 0.13][ui.adesTam == null ? 1 : ui.adesTam] / ui.zoom;
        const sel = ui.adesSel || { k: 'emoji', e: ui.emoji };
        const a = sel.k === 'etq' ? { k: 'etq', txt: sel.txt, cor: sel.cor, tc: sel.tc, x: pt[0], y: pt[1], s: r4(tam) } : { e: sel.e || ui.emoji, x: pt[0], y: pt[1], s: r4(tam) };
        (f.b.adesivos = f.b.adesivos || []).push(a);
        desfazer.push({ bid: f.b.id, lista: 'adesivos', tipo: 'add', item: a }); refazer = [];
        desenharTinta(f); gravarDepois(editando);
        return;
      }
      if (ferr === 'texto') {
        const existente = (f.b.adesivos || []).find((a) => a.k === 'txt' && (() => { const c = caixaDe(a); return pt[0] >= c[0] && pt[0] <= c[2] && pt[1] >= c[1] && pt[1] <= c[3]; })());
        modalTextoFolha(f, pt, existente);
        return;
      }
      if (ferr === 'laco') {
        if (f.sel && f.sel.itens.length) {
          const c0 = f.sel.caixa, padN = 6 / f.W;
          if (Math.hypot((pt[0] - (c0[2] + padN)) * f.W, (pt[1] - (c0[3] + padN)) * f.W) < 24) {
            const ancora = [c0[0], c0[1]];
            f.traco = { id: e.pointerId, escala: true, ancora, base: [c0[2] - ancora[0], c0[3] - ancora[1]], antes: f.sel.itens.map((x) => fotoItem(x.item)), k: 1 };
            const mm = f.el.querySelector('.laco-menu'); if (mm) mm.style.display = 'none';
            return;
          }
          const c = f.sel.caixa, m = 0.015;
          if (pt[0] >= c[0] - m && pt[0] <= c[2] + m && pt[1] >= c[1] - m && pt[1] <= c[3] + m) { f.traco = { id: e.pointerId, arrasto: true, ult: pt, dx: 0, dy: 0 }; const mm = f.el.querySelector('.laco-menu'); if (mm) mm.style.display = 'none'; return; }
          limparSelecao();
        }
        f.traco = { id: e.pointerId, laco: [pt.slice(0, 2)], ret: ui.lacoModo === 'ret' };
        return;
      }
      if (ferr === 'borracha') { f.traco = { borracha: true, id: e.pointerId, ops: [] }; apagarEm(f, pt, f.traco.ops); return; }
      if (ferr === 'forma') {
        f.traco = { id: e.pointerId, forma: true, t: { f: 'forma', k: ui.forma || 'linha', c: ui.corCaneta, w: ESP.caneta[ui.esp] || ESP.caneta[2], fill: !!ui.formaCheia, a: [r4(pt[0]), r4(pt[1])], b: [r4(pt[0]), r4(pt[1])] } };
        return;
      }
      const tipo = ['marca', 'lapis', 'pincel'].includes(ferr) ? ferr : 'caneta';
      const cor = tipo === 'marca' ? ui.corMarca : ui.corCaneta;
      const w = tipo === 'marca' ? (ESP.marca[ui.espMarca == null ? 2 : ui.espMarca] || ESP.marca[2]) : (ESP[tipo][ui.esp] || ESP[tipo][2]);
      f.traco = { id: e.pointerId, t: { f: tipo, c: cor, w, p: [pt.map(r4)] } };
      if (ui.autoForma !== false) f.traco.hold = setTimeout(tentarForma, 650);
      if (tipo === 'marca') desenharTinta(f);
    });
    cv.addEventListener('pointermove', (e) => {
      if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinca && dedos.size >= 2) {
        e.preventDefault();
        const [a, b] = Array.from(dedos.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        window.scrollBy(0, pinca.my - my);
        if (f.wrap) f.wrap.scrollLeft += pinca.mx - mx;
        pinca.mx = mx; pinca.my = my;
        aplicarZoom(pinca.z0 * d / pinca.d0, { f, x: mx, y: my });
        return;
      }
      if (rolando && e.pointerId === rolando.id) { window.scrollBy(0, rolando.y - e.clientY); if (f.wrap) f.wrap.scrollLeft += rolando.x - e.clientX; rolando.y = e.clientY; rolando.x = e.clientX; return; }
      const tr = f.traco;
      if (!tr || e.pointerId !== tr.id) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      if (tr.borracha) { evs.forEach((ev) => apagarEm(f, pos(ev), tr.ops)); return; }
      if (tr.escala) {
        const pt = pos(e);
        const kx = (pt[0] - tr.ancora[0]) / (tr.base[0] || 1e-6), ky = (pt[1] - tr.ancora[1]) / (tr.base[1] || 1e-6);
        const k = Math.max(0.15, Math.min(8, (kx + ky) / 2));
        tr.k = k;
        f.sel.itens.forEach((x, i) => escalarItem(x.item, tr.antes[i], tr.ancora, k));
        f.sel.caixa = caixaSel(f.sel.itens);
        desenharTinta(f); return;
      }
      if (tr.laco && tr.ret) {
        const a = tr.laco[0], b = pos(e).slice(0, 2);
        tr.laco = [a, [b[0], a[1]], b, [a[0], b[1]]]; tr.laco.ini = a;
        desenharTinta(f, (ctx) => { ctx.setLineDash([5, 5]); ctx.strokeStyle = '#5B4BDB'; ctx.lineWidth = 1.5; ctx.strokeRect(Math.min(a[0], b[0]) * f.W, Math.min(a[1], b[1]) * f.W, Math.abs(b[0] - a[0]) * f.W, Math.abs(b[1] - a[1]) * f.W); ctx.setLineDash([]); });
        return;
      }
      if (tr.laco) {
        evs.forEach((ev) => tr.laco.push(pos(ev).slice(0, 2)));
        desenharTinta(f, (ctx) => { ctx.setLineDash([5, 5]); ctx.strokeStyle = '#5B4BDB'; ctx.lineWidth = 1.5; ctx.beginPath(); tr.laco.forEach((q, i) => (i ? ctx.lineTo(q[0] * f.W, q[1] * f.W) : ctx.moveTo(q[0] * f.W, q[1] * f.W))); ctx.stroke(); ctx.setLineDash([]); });
        return;
      }
      if (tr.arrasto) {
        const pt = pos(e), dx = pt[0] - tr.ult[0], dy = pt[1] - tr.ult[1]; tr.ult = pt;
        tr.dx += dx; tr.dy += dy;
        f.sel.itens.forEach((x) => moverItem(x.item, dx, dy));
        f.sel.caixa = caixaSel(f.sel.itens);
        desenharTinta(f); return;
      }
      if (tr.forma) {
        const pt = pos(e); tr.t.b = [r4(pt[0]), r4(pt[1])];
        desenharTinta(f, (ctx) => desenharTraco(ctx, tr.t, f.W)); return;
      }
      if (tr.virouForma) return;
      if (!f.alocado) return;
      const ctx = ctxDe(f, cv);
      let mexeu = false;
      evs.forEach((ev) => {
        const pt = pos(ev).map(r4);
        const ult = tr.t.p[tr.t.p.length - 1];
        if (Math.abs(pt[0] - ult[0]) + Math.abs(pt[1] - ult[1]) < 0.0012 / ui.zoom) return;
        tr.t.p.push(pt); mexeu = true;
      });
      if (mexeu && tr.hold != null) { clearTimeout(tr.hold); tr.hold = setTimeout(tentarForma, 650); }
      if (tr.t.f === 'marca' || tr.t.f === 'lapis') { desenharTinta(f, (c2) => desenharTraco(c2, tr.t, f.W)); }
      else { const n = tr.t.p.length; desenharTraco(ctx, { f: tr.t.f, c: tr.t.c, w: tr.t.w, p: tr.t.p.slice(Math.max(0, n - 3)) }, f.W); }
    });
    const fim = (e) => {
      if (dedos.has(e.pointerId)) {
        dedos.delete(e.pointerId);
        if (pinca) {
          if (dedos.size < 2) { pinca = null; pinchando = false; folhas.forEach((x) => dimensionar(x, true)); }
          return;
        }
      }
      if (rolando && e.pointerId === rolando.id) { rolando = null; return; }
      const tr = f.traco;
      if (!tr || e.pointerId !== tr.id) return;
      clearTimeout(tr.hold);
      f.traco = null;
      if (tr.borracha) { if (tr.ops.length) { desfazer.push({ bid: f.b.id, tipo: 'lote', ops: tr.ops }); refazer = []; } gravarDepois(editando); return; }
      if (tr.escala) {
        const ops = f.sel.itens.map((x, i) => ({ bid: f.b.id, tipo: 'mudar', item: x.item, antes: tr.antes[i], depois: fotoItem(x.item) }));
        if (Math.abs(tr.k - 1) > 0.01) { desfazer.push({ bid: f.b.id, tipo: 'lote', ops }); refazer = []; gravarDepois(editando); }
        mostrarMenuLaco(f); const mm = f.el.querySelector('.laco-menu'); if (mm) mm.style.display = '';
        desenharTinta(f); return;
      }
      if (tr.laco) {
        const poli = tr.laco;
        const itens = [];
        if (poli.length > 3) {
          (f.b.tracos || []).forEach((it) => { const ps = pontosDe(it); const dentro = ps.filter((q) => dentroPoligono(q, poli)).length; if (dentro >= ps.length * 0.5) itens.push({ lista: 'tracos', item: it }); });
          (f.b.adesivos || []).forEach((it) => { const c = caixaDe(it); if (dentroPoligono([(c[0] + c[2]) / 2, (c[1] + c[3]) / 2], poli)) itens.push({ lista: 'adesivos', item: it }); });
        }
        if (itens.length) { f.sel = { itens, caixa: caixaSel(itens) }; selAtual = f; desenharTinta(f); mostrarMenuLaco(f); }
        else { f.sel = null; desenharTinta(f); }
        return;
      }
      if (tr.arrasto) {
        if (Math.abs(tr.dx) + Math.abs(tr.dy) > 0) { desfazer.push({ bid: f.b.id, tipo: 'mover', itens: f.sel.itens, dx: tr.dx, dy: tr.dy }); refazer = []; gravarDepois(editando); }
        mostrarMenuLaco(f); const mm = f.el.querySelector('.laco-menu'); if (mm) mm.style.display = '';
        return;
      }
      if (tr.forma) {
        const t = tr.t; if (Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]) < 0.006) { desenharTinta(f); return; }
      }
      (f.b.tracos = f.b.tracos || []).push(tr.t);
      desfazer.push({ bid: f.b.id, lista: 'tracos', tipo: 'add', item: tr.t }); refazer = [];
      desenharTinta(f);
      gravarDepois(editando);
    };
    cv.addEventListener('pointerup', fim);
    cv.addEventListener('pointercancel', fim);
  }
  function apagarEm(f, pt, ops) {
    const raio = [0.008, 0.018, 0.035][ui.espBorr == null ? 1 : ui.espBorr] / ui.zoom;
    let mudou = false;
    const tr = f.b.tracos || [];
    for (let i = tr.length - 1; i >= 0; i--) {
      const it = tr[i];
      const ps = pontosDe(it);
      const tocados = ps.map((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < raio + (it.w || 0) / 2);
      if (!tocados.some(Boolean)) continue;
      tr.splice(i, 1); ops.push({ bid: f.b.id, lista: 'tracos', tipo: 'del', item: it, idx: i }); mudou = true;
      if (ui.borrParcial && it.p && !ehForma(it)) {
        let run = [];
        const runs = [];
        it.p.forEach((q, j) => { if (tocados[j]) { if (run.length) runs.push(run); run = []; } else run.push(q); });
        if (run.length) runs.push(run);
        runs.filter((r) => r.length >= 2).forEach((r) => {
          const novo = Object.assign({}, it, { p: r.map((q) => q.slice()) });
          tr.splice(i, 0, novo); ops.push({ bid: f.b.id, lista: 'tracos', tipo: 'add', item: novo, idx: i });
        });
      }
    }
    const ad = f.b.adesivos || [];
    for (let i = ad.length - 1; i >= 0; i--) {
      const c = caixaDe(ad[i]);
      if (pt[0] > c[0] - raio && pt[0] < c[2] + raio && pt[1] > c[1] - raio && pt[1] < c[3] + raio) { ops.push({ bid: f.b.id, lista: 'adesivos', tipo: 'del', item: ad[i], idx: i }); ad.splice(i, 1); mudou = true; }
    }
    if (mudou) { refazer = []; desenharTinta(f); }
  }
  function executarOp(b, op, inverso) {
    if (op.tipo === 'lote') { (inverso ? op.ops.slice().reverse() : op.ops).forEach((o) => executarOp(b, o, inverso)); return; }
    if (op.tipo === 'mover') { const s = inverso ? -1 : 1; op.itens.forEach((x) => moverItem(x.item, op.dx * s, op.dy * s)); return; }
    if (op.tipo === 'mudar') { Object.assign(op.item, JSON.parse(JSON.stringify(inverso ? op.antes : op.depois))); return; }
    const arr = (b[op.lista] = b[op.lista] || []);
    const adicionar = (op.tipo === 'add') !== inverso;
    if (adicionar) { if (op.idx != null) arr.splice(Math.min(op.idx, arr.length), 0, op.item); else arr.push(op.item); }
    else { const i = arr.indexOf(op.item); if (i >= 0) arr.splice(i, 1); }
  }
  function aplicarOp(op, inverso) {
    const b = acharBloco(op.bid); if (!b) return;
    limparSelecao(false);
    executarOp(b, op, inverso);
    const f = folhas.get(op.bid); if (f) desenharTinta(f);
    gravarDepois(editando);
  }
  // ações do laço
  function acaoLaco(qual) {
    const f = selAtual; if (!f || !f.sel) return;
    const itens = f.sel.itens;
    if (qual === 'apagar') {
      const ops = [];
      itens.forEach((x) => { const arr = f.b[x.lista] || []; const i = arr.indexOf(x.item); if (i >= 0) { arr.splice(i, 1); ops.push({ bid: f.b.id, lista: x.lista, tipo: 'del', item: x.item, idx: i }); } });
      desfazer.push({ bid: f.b.id, tipo: 'lote', ops }); refazer = [];
      limparSelecao(); gravarDepois(editando); return;
    }
    if (qual === 'duplicar') {
      const ops = [], novos = [];
      itens.forEach((x) => {
        const c = JSON.parse(JSON.stringify(x.item)); moverItem(c, 0.03, 0.03);
        (f.b[x.lista] = f.b[x.lista] || []).push(c); ops.push({ bid: f.b.id, lista: x.lista, tipo: 'add', item: c }); novos.push({ lista: x.lista, item: c });
      });
      desfazer.push({ bid: f.b.id, tipo: 'lote', ops }); refazer = [];
      f.sel = { itens: novos, caixa: caixaSel(novos) }; desenharTinta(f); mostrarMenuLaco(f); gravarDepois(editando); return;
    }
    if (qual === 'cor') {
      const ops = [];
      itens.forEach((x) => {
        const it = x.item; if (it.e) return;
        const campo = it.k === 'etq' ? null : 'c';
        if (it.k === 'txt') { ops.push({ bid: f.b.id, tipo: 'mudar', item: it, antes: { cor: it.cor }, depois: { cor: ui.corCaneta } }); it.cor = ui.corCaneta; return; }
        if (!campo) return;
        const nova = it.f === 'marca' ? ui.corMarca : ui.corCaneta;
        ops.push({ bid: f.b.id, tipo: 'mudar', item: it, antes: { c: it.c }, depois: { c: nova } }); it.c = nova;
      });
      if (ops.length) { desfazer.push({ bid: f.b.id, tipo: 'lote', ops }); refazer = []; }
      desenharTinta(f); gravarDepois(editando); C().toast('Pintado com a cor atual'); return;
    }
    if (qual === 'editar') { const it = itens[0].item; limparSelecao(); modalTextoFolha(f, [it.x, it.y], it); }
  }
  // texto digitado em cima da folha
  let textoPend = null;
  function modalTextoFolha(f, pt, existente) {
    textoPend = { f, x: pt[0], y: pt[1], item: existente || null };
    const tam = existente ? (existente.s * ui.zoom > 0.06 ? 2 : existente.s * ui.zoom > 0.042 ? 1 : 0) : (ui.txtTam == null ? 1 : ui.txtTam);
    C().abrirModal('<div class="row between"><h2>' + (existente ? 'Editar texto' : 'Texto na folha') + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>' +
      '<label class="campo">Texto<textarea data-txt-folha rows="3" placeholder="Escreva aqui">' + esc(existente ? existente.txt : '') + '</textarea></label>' +
      '<div class="campo">Tamanho<div class="seg" style="grid-auto-flow:column">' + ['Pequeno', 'Médio', 'Grande'].map((n, i) => '<button type="button" class="' + (tam === i ? 'on' : '') + '" data-c="txt-tam" data-v="' + i + '">' + n + '</button>').join('') + '</div></div>' +
      '<div class="small muted">Usa a cor da caneta. Para mover, use o laço.</div>' +
      '<div class="row">' + (existente ? '<button class="btn contorno" style="flex:1" data-c="txt-folha-apagar">Apagar</button>' : '') + '<button class="btn" style="flex:2" data-c="txt-folha-ok">' + (existente ? 'Salvar' : 'Colocar na folha') + '</button></div>');
    textoPend.tam = tam;
    setTimeout(() => { const t = $('[data-txt-folha]'); if (t) t.focus(); }, 60);
  }
  function salvarTextoFolha(apagar) {
    const tp = textoPend; if (!tp) return;
    const f = tp.f, txt = (($('[data-txt-folha]') || {}).value || '').replace(/\s+$/, '');
    const s = Math.round(([0.03, 0.045, 0.07][tp.tam] / ui.zoom) * 10000) / 10000;
    const arr = (f.b.adesivos = f.b.adesivos || []);
    if (tp.item) {
      if (apagar || !txt) { const i = arr.indexOf(tp.item); if (i >= 0) { arr.splice(i, 1); desfazer.push({ bid: f.b.id, lista: 'adesivos', tipo: 'del', item: tp.item, idx: i }); } }
      else { desfazer.push({ bid: f.b.id, tipo: 'mudar', item: tp.item, antes: { txt: tp.item.txt, s: tp.item.s }, depois: { txt, s } }); tp.item.txt = txt; tp.item.s = s; }
    } else if (txt) {
      const it = { k: 'txt', txt, cor: ui.corCaneta, x: tp.x, y: tp.y, s };
      arr.push(it); desfazer.push({ bid: f.b.id, lista: 'adesivos', tipo: 'add', item: it });
    }
    refazer = []; ui.txtTam = tp.tam; guardarUi();
    textoPend = null; C().fecharModal(); desenharTinta(f); gravarDepois(editando);
  }

  // ------------------------------------------------------------------
  // Modais: capa, inserir, adesivo, link, áudio, revisar, treinar
  // ------------------------------------------------------------------
  let rasc = null;
  function modalCapa() {
    const c = rasc;
    const S = C().S;
    let h = '<div class="row between"><h2>' + (c.novo ? 'Novo caderno' : 'Capa do caderno') + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>';
    h += '<div style="display:flex;justify-content:center"><div id="capa-previa" style="width:150px">' + capaHTML(Object.assign({}, c, { nome: c.nome || 'Nome do caderno' }), true) + '</div></div>';
    h += '<label class="campo">Nome<input data-rc="nome" value="' + esc(c.nome) + '" placeholder="Ex.: TCC"></label>';
    h += '<label class="campo">Categoria<select data-rc="categoriaId"><option value="">Nenhuma</option>' + (S.categorias || []).map((k) => '<option value="' + k.id + '" ' + (k.id === c.categoriaId ? 'selected' : '') + '>' + esc(k.nome) + '</option>').join('') + '</select></label>';
    h += '<div class="campo">Ícone (emoji)<div class="row"><span class="emoji-atual" id="emoji-atual">' + esc(c.emoji || '—') + '</span><input data-rc="emoji" placeholder="Toque e escolha no teclado de emojis" aria-label="Emoji" style="flex:1"></div><div class="emojis">' +
      EMOJIS_PADRAO.map((e) => '<button type="button" class="' + (c.emoji === e ? 'on' : '') + '" data-c="rc-emoji" data-v="' + e + '">' + e + '</button>').join('') + '<button type="button" data-c="rc-emoji" data-v="" style="font-size:12px">Sem</button></div></div>';
    h += '<div class="campo">Cor<div class="cores">' + C().PALETA.map((p) => '<button type="button" class="' + (c.cor === p.cor ? 'on' : '') + '" style="background:' + p.cor + '" data-c="rc-cor" data-v="' + p.cor + '" aria-label="' + p.nome + '"></button>').join('') + '</div></div>';
    h += '<div class="campo">Estampa<div class="seg seg-3">' + ESTAMPAS.map((e) => '<button type="button" class="' + (c.estampa === e[0] ? 'on' : '') + '" data-c="rc-estampa" data-v="' + e[0] + '">' + e[1] + '</button>').join('') + '</div></div>';
    if (c.estampa === 'foto') h += '<label class="btn peq contorno" style="align-self:flex-start">' + svg(IC.imagem, 16) + (c.fotoId ? 'Trocar foto' : 'Escolher foto') + '<input type="file" accept="image/*" class="sr-only" data-carq="capa-foto"></label>';
    h += '<button class="btn bloco" data-c="salvar-capa">Salvar</button>';
    if (!c.novo) h += '<button class="btn perigo bloco" data-c="apagar-caderno">Apagar caderno</button>';
    C().abrirModal(h);
    hidratarCapas();
  }
  function lerRasc() {
    if (!rasc) return;
    const n = $('[data-rc="nome"]'); if (n) rasc.nome = n.value;
    const k = $('[data-rc="categoriaId"]'); if (k) rasc.categoriaId = k.value;
  }

  function modalInserir() {
    lerTextosAbertos();
    const sec = (titulo, itens) => '<div class="tiny bold muted">' + titulo + '</div><div class="ins-grade">' + itens.map((i) => (i[3] ? '<label class="ins ' + i[2] + '">' : '<button class="ins ' + i[2] + '" data-c="ins" data-v="' + i[0] + '">') + svg(IC[i[4] || i[0]], 20) + '<span>' + i[1] + '</span>' + (i[3] ? '<input type="file" class="sr-only" ' + i[3] + ' data-carq="' + i[0] + '"></label>' : '</button>')).join('') + '</div>';
    let h = '<div class="row between"><h2>Inserir</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>';
    h += sec('Escrever', [['texto', 'Texto', 'roxo'], ['folha', 'Folha para escrever', 'roxo']]);
    h += '<div class="tiny muted" style="margin-top:-4px">Modelo da folha: ' + MODELOS.map((m) => '<button class="chip-mod" data-c="ins-folha" data-v="' + m[0] + '">' + m[1] + '</button>').join(' ') + '</div>';
    h += sec('Anexar', [['pdf', 'PDF', 'verde', 'accept="application/pdf,.pdf"'], ['imagem', 'Imagem', 'verde', 'accept="image/*"'], ['camera', 'Escanear folha', 'verde', 'accept="image/*" capture="environment"'], ['arquivo', 'Qualquer arquivo', 'verde', 'multiple'], ['audio', 'Gravar áudio', 'verde'], ['link', 'Link ou vídeo', 'verde']]);
    h += sec('Programação', [['codigo', 'Código', 'roxo'], ['desafio', 'Desafio de código', 'roxo'], ['flashcod', 'Flashcards de código', 'roxo', '', 'flash']]);
    h += sec('Estudar e criar', [['mapa', 'Mapa mental', 'amarelo'], ['flashcards', 'Flashcards', 'amarelo', '', 'flash'], ['quiz', 'Questionário', 'amarelo'], ['checklist', 'Checklist', 'rosa', '', 'check'], ['tabela', 'Tabela', 'rosa'], ['adesivo', 'Adesivos', 'rosa']]);
    C().abrirModal(h);
  }

  function modalAdesivo() {
    C().abrirModal('<div class="row between"><h2>Escolher adesivo</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>' +
      '<label class="campo">Qualquer emoji do teclado<input data-adesivo-input placeholder="Toque e escolha um emoji"></label>' +
      '<div class="emojis">' + ['⭐', '❤️', '✅', '❗', '❓', '💡', '📌', '🔥', '🎯', '📝', '👀', '😊', '🥳', '🌸', '☕', '🧠'].map((e) => '<button type="button" data-c="usar-adesivo" data-v="' + e + '">' + e + '</button>').join('') + '</div>' +
      '<div class="small muted">Depois toque na folha onde quer colar. A borracha remove adesivos.</div>');
  }

  function modalLink() {
    C().abrirModal('<div class="row between"><h2>Link ou vídeo</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>' +
      '<form class="col" data-cform="link"><label class="campo">Endereço<input name="url" type="text" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="https://..." required></label><label class="campo">Nome (opcional)<input name="titulo" placeholder="Ex.: Aula no YouTube"></label><button class="btn bloco" type="submit">Adicionar</button></form>');
  }

  // gravação de áudio
  let gravador = null;
  function modalAudio() {
    C().abrirModal('<div class="row between"><h2>Gravar áudio</h2><button class="icon-btn" style="background:var(--bg)" data-c="cancelar-audio" aria-label="Fechar">' + svg(C().I.x) + '</button></div>' +
      '<div class="col" style="align-items:center;gap:14px;padding:10px 0"><div class="display" style="font-size:40px" id="audio-tempo">00:00</div><button class="btn" data-c="gravar" id="btn-gravar" style="min-width:180px">' + svg(IC.audio, 18) + 'Começar a gravar</button><div class="small muted" id="audio-info">O áudio fica salvo nesta página.</div></div>');
  }
  async function alternarGravacao() {
    const btn = $('#btn-gravar');
    if (gravador && gravador.rec.state === 'recording') { gravador.rec.stop(); if (btn) btn.disabled = true; return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const tipos = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
      const tipo = tipos.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
      const rec = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined);
      const partes = [];
      const inicio = Date.now();
      gravador = { rec, stream, timer: setInterval(() => { const s = Math.floor((Date.now() - inicio) / 1000); const el = $('#audio-tempo'); if (el) el.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 300), cancelado: false };
      rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) partes.push(ev.data); };
      rec.onstop = async () => {
        clearInterval(gravador.timer); stream.getTracks().forEach((t) => t.stop());
        const cancel = gravador.cancelado; gravador = null;
        if (cancel || !partes.length) return;
        const mt = rec.mimeType || tipo || 'audio/webm';
        const ext = /mp4/.test(mt) ? 'm4a' : /ogg/.test(mt) ? 'ogg' : 'webm';
        const d = new Date();
        const nome = 'Áudio ' + d.getDate() + '-' + (d.getMonth() + 1) + ' ' + String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0') + '.' + ext;
        const meta = await adicionarArquivo(new File(partes, nome, { type: mt }), nome);
        if (meta) inserirBlocos([{ id: uid(), t: 'audio', arquivoId: meta.id, nome: nome.replace(/\.\w+$/, ''), tamanho: meta.tamanho }]);
      };
      rec.start(1000);
      if (btn) btn.innerHTML = svg(C().I.stop, 18) + 'Parar e salvar';
      const info = $('#audio-info'); if (info) info.textContent = 'Gravando…';
    } catch (e) {
      const info = $('#audio-info'); if (info) info.textContent = 'Não foi possível usar o microfone. Verifique a permissão do navegador.';
    }
  }

  // revisar flashcards
  let rev = null;
  function abrirRevisao(bid) {
    const b = acharBloco(bid); if (!b) return;
    const cards = (b.cards || []).filter((c) => c.f.trim());
    if (!cards.length) return;
    rev = { bid, fila: cards.slice().sort(() => Math.random() - 0.5), i: 0, virado: false, acertos: 0 };
    desenharRevisao();
  }
  function desenharRevisao() {
    const r = rev;
    let h = '<div class="row between"><h2>Revisar flashcards</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>';
    if (r.i >= r.fila.length) {
      const b = acharBloco(r.bid);
      const ganho = darXP(b, 'revisao', r.acertos, 'Flashcards');
      h += '<div class="col" style="align-items:center;text-align:center;gap:10px;padding:10px 0"><div class="display" style="font-size:30px">' + r.acertos + ' de ' + r.fila.length + '</div><div class="muted">' + (r.acertos === r.fila.length ? 'Gabaritou!' : 'Bora revisar de novo depois.') + '</div>' + (ganho ? '<div class="pill amarelo">+' + ganho + ' XP</div>' : '<div class="small muted">XP de revisão deste baralho já contou hoje.</div>') + '</div><button class="btn bloco" data-c="revisar" data-id="' + r.bid + '">Revisar de novo</button>';
    } else {
      const c = r.fila[r.i];
      h += '<div class="small muted">' + (r.i + 1) + ' de ' + r.fila.length + '</div><button class="flashcard' + (r.virado ? ' virado' : '') + '" data-c="virar">' + '<span class="tiny muted">' + (r.virado ? 'Resposta' : 'Pergunta · toque para virar') + '</span>' + (acharBloco(r.bid) && acharBloco(r.bid).codigo ? '<pre class="fc-pre">' + esc(r.virado ? (c.v || '(sem resposta)') : c.f) + '</pre>' : '<span class="fc-texto">' + esc(r.virado ? (c.v || '(sem resposta)') : c.f) + '</span>') + '</button>';
      if (r.virado) h += '<div class="grid2"><button class="btn perigo" data-c="rev-resp" data-v="0">Errei</button><button class="btn" style="background:var(--verde)" data-c="rev-resp" data-v="1">Acertei</button></div>';
    }
    C().abrirModal(h);
  }

  // treinar questionário
  let qz = null;
  function abrirQuiz(bid) {
    const b = acharBloco(bid); if (!b) return;
    const qs = (b.perguntas || []).filter(quizValida);
    if (!qs.length) return;
    qz = { bid, qs, i: 0, resp: null, acertos: 0 };
    desenharQuiz();
  }
  function desenharQuiz() {
    const r = qz;
    const b = acharBloco(r.bid);
    let h = '<div class="row between"><h2>' + esc((b && b.titulo) || 'Questionário') + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>';
    if (r.i >= r.qs.length) {
      if (b && (b.melhor == null || r.acertos > b.melhor)) { b.melhor = r.acertos; gravarPagina(editando); }
      const ganho = darXP(b, 'quiz', r.acertos * 3 + (r.acertos === r.qs.length ? 10 : 0), 'Questionário');
      h += '<div class="col" style="align-items:center;text-align:center;gap:10px;padding:10px 0"><div class="display" style="font-size:30px">' + r.acertos + ' de ' + r.qs.length + '</div><div class="muted">' + (r.acertos === r.qs.length ? 'Gabaritou!' : 'Revise as que errou e tente de novo.') + '</div>' + (ganho ? '<div class="pill amarelo">+' + ganho + ' XP</div>' : '<div class="small muted">O XP deste questionário já contou hoje.</div>') + '</div><button class="btn bloco" data-c="treinar" data-id="' + r.bid + '">Fazer de novo</button>';
    } else {
      const q = r.qs[r.i];
      h += '<div class="barra"><div style="width:' + (100 * r.i / r.qs.length) + '%"></div></div><div class="display" style="font-size:20px;font-weight:500;line-height:1.3">' + esc(q.p) + '</div>';
      q.opcoes.forEach((o, k) => {
        if (!o.trim()) return;
        let cls = '';
        if (r.resp != null) { if (k === q.certa) cls = ' certa'; else if (k === r.resp) cls = ' errada'; }
        h += '<button class="qz-resp' + cls + '" data-c="qz-responder" data-v="' + k + '" ' + (r.resp != null ? 'disabled' : '') + '><span class="qz-letra">' + 'ABCD'[k] + '</span><span>' + esc(o) + '</span></button>';
      });
      if (r.resp != null) h += '<div class="' + (r.resp === q.certa ? 'aviso' : 'erro') + ' bold">' + (r.resp === q.certa ? 'Isso! +3 XP' : 'Quase. A certa é a ' + 'ABCD'[q.certa] + '.') + '</div><button class="btn bloco" data-c="qz-prox">' + (r.i + 1 < r.qs.length ? 'Próxima' : 'Ver resultado') + '</button>';
    }
    C().abrirModal(h);
  }
  function darXP(b, tipo, xp, motivo) {
    if (!b || xp <= 0) return 0;
    const hoje = C().diaKey();
    b.xpDias = b.xpDias || {};
    if (b.xpDias[tipo] === hoje) return 0;
    b.xpDias[tipo] = hoje;
    gravarPagina(editando);
    const S = C().S;
    S.xpExtra = S.xpExtra || [];
    S.xpExtra.push({ id: uid(), xp, em: Date.now(), motivo });
    C().salvar();
    return xp;
  }

  // ------------------------------------------------------------------
  // Importar PDF
  // ------------------------------------------------------------------
  async function importarPdf(file) {
    C().toast('Abrindo PDF…');
    let lib;
    try { lib = await carregarPdfjs(); } catch (e) { C().toast('Não foi possível carregar o leitor de PDF'); return null; }
    const meta = await adicionarArquivo(file);
    if (!meta) return null;
    try {
      const doc = await docPdf(meta.id);
      const n = Math.min(doc.numPages, 300);
      const blocos = [];
      for (let i = 1; i <= n; i++) {
        const pg = await doc.getPage(i);
        const v = pg.getViewport({ scale: 1 });
        blocos.push({ id: uid(), t: 'folha', modelo: 'lisa', prop: Math.round((v.height / v.width) * 1000) / 1000, fundo: { arquivoId: meta.id, pagina: i, nome: meta.nome }, tracos: [], adesivos: [] });
      }
      if (doc.numPages > 300) C().toast('Importei as primeiras 300 páginas');
      void lib;
      return { meta, blocos };
    } catch (e) {
      C().toast('Esse PDF não abriu. Ele pode estar protegido por senha.');
      return null;
    }
  }

  // ------------------------------------------------------------------
  // Eventos
  // ------------------------------------------------------------------
  const acoes = {
    'novo-caderno': () => {
      const S = C().S;
      rasc = { novo: true, id: uid(), nome: '', categoriaId: '', cor: C().PALETA[(S.cadernos || []).length % C().PALETA.length].cor, estampa: 'lisa', emoji: '📚', fotoId: '' };
      modalCapa();
    },
    'editar-capa': (el) => { const c = acharCaderno(el.dataset.id); if (!c) return; rasc = JSON.parse(JSON.stringify(c)); modalCapa(); },
    'rc-emoji': (el) => { lerRasc(); rasc.emoji = el.dataset.v; modalCapa(); },
    'rc-cor': (el) => { lerRasc(); rasc.cor = el.dataset.v; modalCapa(); },
    'rc-estampa': (el) => { lerRasc(); rasc.estampa = el.dataset.v; modalCapa(); },
    'salvar-capa': () => {
      lerRasc();
      const c = rasc;
      c.nome = (c.nome || '').trim();
      if (!c.nome) { C().toast('Dê um nome para o caderno'); return; }
      const S = C().S;
      S.cadernos = S.cadernos || [];
      const limpo = { id: c.id, nome: c.nome.slice(0, 60), categoriaId: c.categoriaId || '', cor: c.cor, estampa: c.estampa, emoji: c.emoji || '', fotoId: c.fotoId || '', criadoEm: c.criadoEm || Date.now(), atualizadoEm: Date.now(), apagado: false };
      const i = S.cadernos.findIndex((x) => x.id === c.id);
      if (i >= 0) S.cadernos[i] = limpo; else S.cadernos.push(limpo);
      C().salvar(); C().fecharModal();
      if (c.novo) C().ir('caderno-' + c.id); else C().render();
    },
    'apagar-caderno': async () => {
      const c = rasc;
      if (!(await C().confirmar('Apagar o caderno "' + c.nome + '" e todas as páginas?', 'Apagar caderno'))) { modalCapa(); return; }
      const real = acharCaderno(c.id);
      if (real) { real.apagado = true; real.atualizadoEm = Date.now(); }
      paginasDe(c.id).forEach((p) => { p.apagado = true; gravarPagina(p); });
      C().salvar(); C().fecharModal(); C().ir('cadernos');
    },
    'nova-pagina': (el) => {
      const tipo = el.dataset.tipo;
      const blocos = tipo === 'folha' ? [{ id: uid(), t: 'folha', modelo: 'pautada', prop: 1.414, tracos: [], adesivos: [] }] : [{ id: uid(), t: 'texto', html: '' }];
      if (tipo === 'folha') { ui.modo = 'escrever'; guardarUi(); } else { ui.modo = 'digitar'; guardarUi(); }
      const p = novaPagina(el.dataset.id, '', blocos);
      C().ir('pagina-' + p.id);
    },
    'mover-pagina': (el) => {
      const p = paginas.get(el.dataset.id); if (!p) return;
      const lista = paginasDe(p.cadernoId);
      const i = lista.indexOf(p), j = i + Number(el.dataset.d);
      if (j < 0 || j >= lista.length) return;
      const outro = lista[j];
      const o = p.ordem; p.ordem = outro.ordem; outro.ordem = o;
      if (p.ordem === outro.ordem) p.ordem += Number(el.dataset.d) * 0.5;
      gravarPagina(p); gravarPagina(outro); C().render();
    },
    'apagar-pagina': async (el) => {
      const p = paginas.get(el.dataset.id); if (!p) return;
      if (!(await C().confirmar('Apagar a página "' + (p.titulo || 'Sem título') + '"?', 'Apagar página'))) return;
      p.apagado = true; gravarPagina(p); C().render();
    },
    'modo': (el) => { lerTextosAbertos(); ui.modo = el.dataset.v; guardarUi(); if (ui.modo === 'escrever' && editando && !editando.blocos.some((b) => b.t === 'folha')) { inserirBlocos([{ id: uid(), t: 'folha', modelo: 'pautada', prop: 1.414, tracos: [], adesivos: [] }]); return; } rerenderPagina(); },
    'ferr': (el) => {
      if (ui.ferr !== el.dataset.v) limparSelecao();
      ui.ferr = el.dataset.v; guardarUi(); trocarBarra();
      const dicas = { adesivo: 'Escolha um adesivo ou etiqueta e toque na folha para colar.', forma: 'Arraste na folha para desenhar a forma.', texto: 'Toque na folha onde quer escrever. Toque num texto para editar.', laco: 'Circule (ou arraste um retângulo) em volta do que quer selecionar.' };
      ui.dicasVistas = ui.dicasVistas || {};
      if (dicas[ui.ferr] && !ui.dicasVistas[ui.ferr]) { ui.dicasVistas[ui.ferr] = true; C().toast(dicas[ui.ferr]); }
    },
    'cor': (el) => { if (ui.ferr === 'marca') ui.corMarca = el.dataset.v; else ui.corCaneta = el.dataset.v; guardarUi(); trocarBarra(); },
    'esp': (el) => { if (ui.ferr === 'marca') ui.espMarca = Number(el.dataset.v); else ui.esp = Number(el.dataset.v); guardarUi(); trocarBarra(); },
    'esp-borr': (el) => { ui.espBorr = Number(el.dataset.v); guardarUi(); trocarBarra(); },
    'borr-modo': (el) => { ui.borrParcial = el.dataset.v === '1'; guardarUi(); trocarBarra(); },
    'forma': (el) => { ui.forma = el.dataset.v; guardarUi(); trocarBarra(); },
    'forma-cheia': () => { ui.formaCheia = !ui.formaCheia; guardarUi(); trocarBarra(); },
    'auto-forma': () => { ui.autoForma = ui.autoForma === false; guardarUi(); trocarBarra(); C().toast(ui.autoForma ? 'Forma automática ligada: desenhe e segure a caneta parada no fim.' : 'Forma automática desligada'); },
    'ades-emoji': (el) => { ui.adesSel = { k: 'emoji', e: el.dataset.v }; ui.emoji = el.dataset.v; guardarUi(); trocarBarra(); },
    'ades-etq': (el) => { const x = ETIQUETAS[Number(el.dataset.v)]; if (!x) return; ui.adesSel = { k: 'etq', txt: x[0], cor: x[1], tc: x[2] }; guardarUi(); trocarBarra(); },
    'ades-tam': (el) => { ui.adesTam = Number(el.dataset.v); guardarUi(); trocarBarra(); },
    'laco-modo': (el) => { ui.lacoModo = el.dataset.v; limparSelecao(); guardarUi(); trocarBarra(); },
    'laco-apagar': () => acaoLaco('apagar'),
    'laco-duplicar': () => acaoLaco('duplicar'),
    'laco-cor': () => acaoLaco('cor'),
    'laco-editar': () => acaoLaco('editar'),
    'txt-tam': (el) => { if (textoPend) textoPend.tam = Number(el.dataset.v); $$('[data-c="txt-tam"]').forEach((b) => b.classList.toggle('on', b === el)); },
    'txt-folha-ok': () => salvarTextoFolha(false),
    'txt-folha-apagar': () => salvarTextoFolha(true),
    'mapa-ver': (el) => { mapaUi[el.dataset.id + ':lista'] = el.dataset.v === 'lista'; trocarMapa(el.dataset.id); if (el.dataset.v === 'lista') setTimeout(() => { const t = $('[data-mapa-lista="' + el.dataset.id + '"]'); if (t) t.focus(); }, 40); },
    'mapa-grande': (el) => { mapaUi[el.dataset.id + ':caber'] = !mapaUi[el.dataset.id + ':caber']; trocarMapa(el.dataset.id); },
    'mapa-reorg': (el) => { const b = acharBloco(el.dataset.id); if (!b) return; b.livre = false; b.pos = {}; gravarPagina(editando); trocarMapa(b.id); C().toast('Mapa reorganizado'); },
    'mapa-mais': (el) => {
      const id = el.dataset.id;
      C().abrirModal('<div class="row between"><h2>Mapa mental</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>' +
        '<button class="btn bloco claro" data-c="mapa-flash" data-id="' + id + '">' + svg(IC.flash, 18) + 'Virar flashcards</button>' +
        '<div class="tiny muted" style="margin-top:-6px">Cada ideia com galhos vira um cartão: a ideia na frente, os galhos no verso.</div>' +
        '<button class="btn bloco claro" data-c="mapa-img" data-id="' + id + '">' + svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>', 18) + 'Salvar como imagem</button>' +
        (acharBloco(id) && acharBloco(id).livre ? '<button class="btn bloco claro" data-c="mapa-reorg" data-id="' + id + '">Reorganizar sozinho</button>' : ''));
    },
    'mapa-flash': (el) => {
      const b = acharBloco(el.dataset.id); if (!b) return;
      const cards = mapaParaFlashcards(b);
      if (!cards.length) { C().toast('Crie ideias ligadas ao tema primeiro'); return; }
      const p = editando; lerTextosAbertos();
      const i = p.blocos.indexOf(b);
      p.blocos.splice(i + 1, 0, { id: uid(), t: 'flashcards', cards });
      gravarPagina(p); C().fecharModal(); rerenderPagina(); C().toast(cards.length + (cards.length === 1 ? ' flashcard criado' : ' flashcards criados') + ' logo abaixo do mapa');
    },
    'mapa-img': async (el) => { const b = acharBloco(el.dataset.id); if (!b) return; C().fecharModal(); try { await mapaImagem(b); } catch (e) { C().toast('Não deu para criar a imagem'); } },
    'mapa-recuo': (el) => {
      const t = $('[data-mapa-lista="' + el.dataset.id + '"]'); if (!t) return;
      const v = t.value, ini = v.lastIndexOf('\n', t.selectionStart - 1) + 1;
      let fimSel = v.indexOf('\n', Math.max(t.selectionEnd, t.selectionStart)); if (fimSel < 0) fimSel = v.length;
      const linhas = v.slice(ini, fimSel).split('\n');
      const novas = linhas.map((l) => (el.dataset.v === '1' ? '  ' + l : l.replace(/^ {1,2}/, '')));
      const novo = novas.join('\n');
      t.value = v.slice(0, ini) + novo + v.slice(fimSel);
      t.focus(); t.setSelectionRange(ini, ini + novo.length);
      t.dispatchEvent(new Event('input', { bubbles: true }));
    },
    'mno-cor': (el) => { if (!mapaUi.edit) return; mapaUi.edit.cor = el.dataset.v || ''; $$('.cor-bola').forEach((x) => x.classList.toggle('on', x === el)); },
    'mno-ok': () => salvarNo(''),
    'mno-filho': () => salvarNo('filho'),
    'mno-irmao': () => salvarNo('irmao'),
    'mno-apagar': async () => { salvarNo('apagar'); },
    'exportar-pagina': (el) => { lerTextosAbertos(); gravarPagina(editando); modalExportar('pagina', el.dataset.id); },
    'exportar-caderno': (el) => modalExportar('caderno', el.dataset.id),
    'exp-formato': (el) => { if (exportPend) exportPend.formato = el.dataset.v; $$('.exp-op').forEach((b) => b.classList.toggle('on', b === el)); },
    'exp-ir': () => exportarAgora(),
    'exp-salvar-pdf': () => salvarPdfPronto(),
    'exp-copiar': () => copiarTextoExportado(),
    'bloco-papel': (el) => { const b = acharBloco(el.dataset.id); if (!b) return; b.papel = el.dataset.v; gravarPagina(editando); C().fecharModal(); rerenderPagina(); },
    'so-caneta': () => { ui.soCaneta = !ui.soCaneta; guardarUi(); const pb = $('#pg-blocos'); if (pb) pb.classList.toggle('so-caneta', ui.soCaneta); trocarBarra(); C().toast(ui.soCaneta ? 'Só a caneta escreve. Use o dedo para rolar.' : 'Dedo e caneta escrevem'); },
    'escolher-adesivo': () => modalAdesivo(),
    'usar-adesivo': (el) => { ui.emoji = el.dataset.v; ui.adesSel = { k: 'emoji', e: el.dataset.v }; ui.ferr = 'adesivo'; ui.modo = 'escrever'; guardarUi(); C().fecharModal(); rerenderPagina(); },
    'zoom': (el) => zoomCentro(Number(el.dataset.v)),
    'desfazer': () => { const op = desfazer.pop(); if (op) { aplicarOp(op, true); refazer.push(op); } },
    'refazer': () => { const op = refazer.pop(); if (op) { aplicarOp(op, false); desfazer.push(op); } },
    'inserir': () => modalInserir(),
    'ins': (el) => {
      const v = el.dataset.v;
      if (v === 'texto') inserirBlocos([{ id: uid(), t: 'texto', html: '' }]);
      else if (v === 'folha') inserirBlocos([{ id: uid(), t: 'folha', modelo: 'pautada', prop: 1.414, tracos: [], adesivos: [] }]);
      else if (v === 'audio') modalAudio();
      else if (v === 'link') modalLink();
      else if (v === 'flashcards') inserirBlocos([{ id: uid(), t: 'flashcards', cards: [{ f: '', v: '' }] }]);
      else if (v === 'mapa') { ui.modo = 'digitar'; guardarUi(); const m = novoMapa(); mapaUi[m.id + ':lista'] = true; inserirBlocos([m]); }
      else if (v === 'codigo') { ui.modo = 'digitar'; guardarUi(); inserirBlocos([{ id: uid(), t: 'codigo', lang: ui.ultimaLang || 'python', codigo: '' }]); }
      else if (v === 'desafio') { ui.modo = 'digitar'; guardarUi(); inserirBlocos([{ id: uid(), t: 'desafio', lang: ui.ultimaLang === 'javascript' ? 'javascript' : 'python', enunciado: '', codigo: '', esperado: '' }]); }
      else if (v === 'flashcod') inserirBlocos([{ id: uid(), t: 'flashcards', codigo: true, cards: [{ f: '', v: '' }] }]);
      else if (v === 'quiz') inserirBlocos([{ id: uid(), t: 'quiz', titulo: '', perguntas: [{ p: '', opcoes: ['', '', '', ''], certa: 0 }] }]);
      else if (v === 'checklist') inserirBlocos([{ id: uid(), t: 'checklist', itens: [{ t: '', ok: false }] }]);
      else if (v === 'tabela') inserirBlocos([{ id: uid(), t: 'tabela', linhas: [['', '', ''], ['', '', ''], ['', '', '']] }]);
      else if (v === 'adesivo') {
        ui.modo = 'escrever'; ui.ferr = 'adesivo'; guardarUi();
        if (editando && !editando.blocos.some((b) => b.t === 'folha')) inserirBlocos([{ id: uid(), t: 'folha', modelo: 'lisa', prop: 1.414, tracos: [], adesivos: [] }]);
        else { C().fecharModal(); rerenderPagina(); }
        modalAdesivo();
      }
    },
    'ins-folha': (el) => { ui.modo = 'escrever'; guardarUi(); inserirBlocos([{ id: uid(), t: 'folha', modelo: el.dataset.v, prop: 1.414, tracos: [], adesivos: [] }]); },
    'menu-bloco': (el) => {
      const id = el.dataset.id;
      C().abrirModal('<div class="row between"><h2>Bloco</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(C().I.x) + '</button></div>' +
        '<button class="btn bloco claro" data-c="bloco-mover" data-id="' + id + '" data-d="-1">' + svg(IC.cima, 18) + 'Mover para cima</button><button class="btn bloco claro" data-c="bloco-mover" data-id="' + id + '" data-d="1">' + svg(IC.baixo, 18) + 'Mover para baixo</button>' +
        (acharBloco(id) && acharBloco(id).t === 'folha' && !acharBloco(id).fundo ? '<div class="campo">Modelo da folha<div class="seg" style="grid-auto-flow:column">' + MODELOS.map((m) => '<button class="' + (acharBloco(id).modelo === m[0] ? 'on' : '') + '" data-c="bloco-modelo" data-id="' + id + '" data-v="' + m[0] + '">' + m[1] + '</button>').join('') + '</div></div>' +
          '<div class="campo">Cor do papel<div class="papeis">' + PAPEIS.map((x) => '<button class="papel' + ((acharBloco(id).papel || 'branco') === x[0] ? ' on' : '') + '" style="background:' + x[2] + '" data-c="bloco-papel" data-id="' + id + '" data-v="' + x[0] + '" aria-label="' + x[1] + '"><span>' + x[1] + '</span></button>').join('') + '</div></div>' : '') +
        '<button class="btn bloco perigo" data-c="bloco-apagar" data-id="' + id + '">' + svg(IC.lixo, 18) + 'Apagar bloco</button>');
    },
    'bloco-mover': (el) => {
      const p = editando; if (!p) return;
      lerTextosAbertos();
      const i = p.blocos.findIndex((b) => b.id === el.dataset.id), j = i + Number(el.dataset.d);
      if (i < 0 || j < 0 || j >= p.blocos.length) { C().fecharModal(); return; }
      const t = p.blocos[i]; p.blocos[i] = p.blocos[j]; p.blocos[j] = t;
      gravarPagina(p); C().fecharModal(); rerenderPagina();
    },
    'bloco-modelo': (el) => { const b = acharBloco(el.dataset.id); if (!b) return; b.modelo = el.dataset.v; gravarPagina(editando); C().fecharModal(); rerenderPagina(); },
    'bloco-apagar': async (el) => {
      const id = el.dataset.id;
      if (!(await C().confirmar('Apagar este bloco?', 'Apagar'))) return;
      const p = editando; if (!p) return;
      lerTextosAbertos();
      p.blocos = p.blocos.filter((b) => b.id !== id);
      if (!p.blocos.length) p.blocos.push({ id: uid(), t: 'texto', html: '' });
      gravarPagina(p); rerenderPagina();
    },
    'abrir-arquivo': async (el) => {
      const b = acharBloco(el.dataset.id); if (!b) return;
      const u = await urlDe(b.arquivoId);
      if (!u) { C().toast('Arquivo indisponível sem internet'); return; }
      const a = document.createElement('a');
      a.href = u; a.target = '_blank'; a.rel = 'noopener';
      if (!/^(application\/pdf|image\/|audio\/|video\/|text\/)/.test(b.tipo || '')) a.download = b.nome || 'arquivo';
      document.body.appendChild(a); a.click(); a.remove();
    },
    'ck-add': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); b.itens.push({ t: '', ok: false }); gravarPagina(editando); rerenderPagina(); focarUltimo('[data-campo="ck"][data-id="' + b.id + '"]'); },
    'ck-del': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); b.itens.splice(Number(el.dataset.i), 1); gravarPagina(editando); rerenderPagina(); },
    'tb-linha': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); b.linhas.push(new Array(b.linhas[0] ? b.linhas[0].length : 2).fill('')); gravarPagina(editando); rerenderPagina(); },
    'tb-coluna': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); if (b.linhas[0] && b.linhas[0].length >= 8) return; b.linhas.forEach((l) => l.push('')); gravarPagina(editando); rerenderPagina(); },
    'tb-menos-linha': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); if (b.linhas.length > 1) b.linhas.pop(); gravarPagina(editando); rerenderPagina(); },
    'tb-menos-coluna': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); if (b.linhas[0] && b.linhas[0].length > 1) b.linhas.forEach((l) => l.pop()); gravarPagina(editando); rerenderPagina(); },
    'fc-add': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); b.cards.push({ f: '', v: '' }); gravarPagina(editando); rerenderPagina(); focarUltimo('[data-campo="fc-f"][data-id="' + b.id + '"]'); },
    'fc-del': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); b.cards.splice(Number(el.dataset.i), 1); gravarPagina(editando); rerenderPagina(); },
    'qz-add': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); b.perguntas.push({ p: '', opcoes: ['', '', '', ''], certa: 0 }); gravarPagina(editando); rerenderPagina(); focarUltimo('[data-campo="qz-p"][data-id="' + b.id + '"]'); },
    'qz-del': (el) => { lerTextosAbertos(); const b = acharBloco(el.dataset.id); b.perguntas.splice(Number(el.dataset.i), 1); gravarPagina(editando); rerenderPagina(); },
    'revisar': (el) => { gravarAgora(); abrirRevisao(el.dataset.id); },
    'virar': () => { if (rev) { rev.virado = !rev.virado; desenharRevisao(); } },
    'rev-resp': (el) => { if (!rev) return; if (el.dataset.v === '1') rev.acertos++; rev.i++; rev.virado = false; desenharRevisao(); },
    'treinar': (el) => { gravarAgora(); abrirQuiz(el.dataset.id); },
    'qz-responder': (el) => { if (!qz || qz.resp != null) return; qz.resp = Number(el.dataset.v); if (qz.resp === qz.qs[qz.i].certa) qz.acertos++; desenharQuiz(); },
    'qz-prox': () => { if (!qz) return; qz.i++; qz.resp = null; desenharQuiz(); },
    'code-copiar': async (el) => {
      const b = acharBloco(el.dataset.id); if (!b) return;
      try { await navigator.clipboard.writeText(b.codigo || ''); C().toast('Código copiado'); }
      catch (e) { const ta = document.querySelector('[data-code="' + b.id + '"]'); if (ta) { ta.focus(); ta.select(); } C().toast('Selecionei o código: use Ctrl+C para copiar'); }
    },
    'vp-abrir': (el) => {
      const b = acharBloco(el.dataset.id); if (!b) return;
      let box = document.querySelector('[data-vp="' + b.id + '"]');
      if (!box) {
        vpAbertos.add(b.id);
        const saida = document.querySelector('[data-saida="' + b.id + '"]');
        if (saida) saida.insertAdjacentHTML('afterend', caixaVerPagina(b.id));
        box = document.querySelector('[data-vp="' + b.id + '"]');
      }
      vpAtualizar(b.id);
      if (box) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    'vp-atualizar': (el) => vpAtualizar(el.dataset.id),
    'vp-fechar': (el) => {
      vpAbertos.delete(el.dataset.id);
      const box = document.querySelector('[data-vp="' + el.dataset.id + '"]');
      if (box) { const fr = box.querySelector('iframe'); if (fr && fr._ouvir) window.removeEventListener('message', fr._ouvir); box.remove(); }
    },
    'code-rodar': async (el) => {
      const b = acharBloco(el.dataset.id); if (!b) return;
      const out = document.querySelector('[data-saida="' + b.id + '"]');
      if (!RODA[b.lang || 'python']) { C().toast('Rodar só funciona com Python e JavaScript'); return; }
      el.disabled = true;
      const girando = (msg) => { if (out) out.innerHTML = '<span class="giro" aria-hidden="true"></span> ' + esc(msg); };
      if (out) { out.hidden = false; out.className = 'code-saida'; girando('Rodando…'); }
      const r = await executar(b, girando);
      el.disabled = false;
      b.saida = { texto: r.texto, erro: !!r.erro };
      if (out) { out.textContent = r.texto || '(sem saída)'; out.className = 'code-saida' + (r.erro ? ' erro-saida' : ''); }
      gravarDepois(editando);
    },
    'dsf-conferir': async (el) => {
      const b = acharBloco(el.dataset.id); if (!b) return;
      if (!(b.esperado || '').trim()) { C().toast('Escreva a saída esperada primeiro'); return; }
      el.disabled = true; el.textContent = 'Conferindo…';
      const r = await executar(b);
      const ok = !r.erro && normalizarSaida(r.texto) === normalizarSaida(b.esperado);
      b.resultado = { ok, saida: r.texto };
      b.saida = null;
      if (ok) { b.resolvido = true; const g = darXP(b, 'desafio', 10, 'Desafio de código'); C().toast(g ? 'Certinho! +' + g + ' XP' : 'Certinho!'); }
      gravarPagina(editando);
      rerenderPagina();
    },
    'gravar': () => alternarGravacao(),
    'cancelar-audio': () => { if (gravador) { gravador.cancelado = true; try { gravador.rec.stop(); } catch (e) { /* */ } } C().fecharModal(); }
  };
  function focarUltimo(sel) { setTimeout(() => { const l = $$(sel); if (l.length) l[l.length - 1].focus(); }, 30); }

  function trocarBarra() {
    const b = $('#pg-barra'); if (!b) return;
    const novo = document.createElement('div'); novo.innerHTML = barraHTML();
    b.replaceWith(novo.firstChild);
    marcarBarra();
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-c]');
    if (!el) return;
    const fn = acoes[el.dataset.c];
    if (fn) { e.preventDefault(); fn(el); }
  });
  // ---------- texto (1.8.3): texto normal, recuo das listas e lista suspensa ----------
  const faixaTxt = () => { const s = window.getSelection(); return s && s.rangeCount ? s.getRangeAt(0) : null; };
  const guardarSel = () => { const r = faixaTxt(); return r ? [r.startContainer, r.startOffset, r.endContainer, r.endOffset] : null; };
  function voltarSel(g) { if (!g) return; try { const r = document.createRange(); r.setStart(g[0], g[1]); r.setEnd(g[2], g[3]); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (er) { /* */ } }
  function cursorEm(el, noFim) { const r = document.createRange(); r.selectNodeContents(el); r.collapse(!noFim); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
  const noCursor = () => { const r = faixaTxt(); if (!r) return null; const n = r.startContainer; return n.nodeType === 1 ? n : n.parentElement; };
  const ehBlocoTxt = (n) => n && n.nodeType === 1 && /^(DIV|P|H2|H3|BLOCKQUOTE|UL|OL|LI)$/.test(n.tagName);
  const linhaVazia = () => { const d = document.createElement('div'); d.innerHTML = '<br>'; return d; };
  function salvarTxt(ed) { const b = acharBloco(ed.dataset.txt); if (b) { b.html = limparHTML(ed.innerHTML); gravarDepois(editando); } }
  // a "linha" onde está o cursor, como filho direto de cont (o editor ou o conteúdo de uma lista suspensa)
  function linhaEm(cont) {
    const r = faixaTxt(); if (!r) return null;
    let n = r.startContainer;
    if (n === cont) n = cont.childNodes[r.startOffset] || cont.childNodes[r.startOffset - 1] || null;
    while (n && n.parentNode !== cont) n = n.parentNode;
    return n;
  }
  // junta o texto solto (sem linha própria) em linhas <div>, para o Enter não duplicar a caixa de fora
  function envolverSoltos(cont) {
    const g = guardarSel(); let grupo = null;
    Array.from(cont.childNodes).forEach((n) => {
      if (ehBlocoTxt(n)) { grupo = null; return; }
      if (!grupo) { grupo = document.createElement('div'); cont.insertBefore(grupo, n); }
      grupo.appendChild(n);
      if (n.nodeName === 'BR') grupo = null;
    });
    voltarSel(g);
  }

  function recuoLista(mais) {
    const no = noCursor(), ed = no && no.closest('[data-txt]'); if (!ed) return;
    const li = no.closest('li');
    if (!li || !ed.contains(li)) { C().toast('O recuo funciona nas listas com marcadores ou números'); return; }
    const g = guardarSel(), lista = li.parentElement;
    if (mais) {
      const ant = li.previousElementSibling;
      if (!ant || ant.tagName !== 'LI') { C().toast('O primeiro item da lista não tem onde entrar'); return; }
      let sub = ant.lastElementChild;
      if (!sub || !/^(UL|OL)$/.test(sub.tagName)) { sub = document.createElement(lista.tagName); ant.appendChild(sub); }
      sub.appendChild(li);
    } else {
      const pai = lista.parentElement;
      if (pai && pai.tagName === 'LI' && ed.contains(pai)) {
        // os itens de baixo continuam embaixo deste, como filhos
        const resto = []; for (let n = li.nextElementSibling; n; n = n.nextElementSibling) resto.push(n);
        if (resto.length) {
          let sub = li.lastElementChild;
          if (!sub || !/^(UL|OL)$/.test(sub.tagName)) { sub = document.createElement(lista.tagName); li.appendChild(sub); }
          resto.forEach((n) => sub.appendChild(n));
        }
        pai.after(li);
        if (!lista.children.length) lista.remove();
      } else {
        // já está na margem: sai da lista e vira texto normal
        voltarSel(g); document.execCommand(lista.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList'); return;
      }
    }
    voltarSel(g);
  }

  function criarToggle() {
    const no = noCursor(), ed = no && no.closest('[data-txt]'); if (!ed) return;
    if (no.closest('.tg-t')) return;
    const cont = no.closest('.tg-c, [data-txt]');
    const tg = document.createElement('div'); tg.className = 'tg';
    const t = document.createElement('div'); t.className = 'tg-t';
    const c = document.createElement('div'); c.className = 'tg-c'; c.appendChild(linhaVazia());
    tg.append(t, c);
    let linha = linhaEm(cont);
    // usa a linha mais de dentro (uma <div> sem outras linhas dentro), e não a caixa de fora inteira
    const interna = no.closest('div, p, h2, h3');
    if (interna && interna !== cont && cont.contains(interna) && !interna.className && !Array.from(interna.children).some(ehBlocoTxt)) linha = interna;
    if (!linha) cont.appendChild(tg);
    else if (linha.nodeType === 1 && /^(DIV|P|H2|H3)$/.test(linha.tagName) && !linha.className) {
      // a linha vira o título da lista suspensa
      if (linha.tagName === 'H2') t.classList.add('g1'); else if (linha.tagName === 'H3') t.classList.add('g2');
      while (linha.firstChild) t.appendChild(linha.firstChild);
      linha.replaceWith(tg);
    } else if (ehBlocoTxt(linha) || (linha.classList && linha.classList.contains('tg'))) linha.after(tg);
    else {
      // texto solto: pega o pedaço da linha (até a quebra) e usa como título
      let ini = linha, fim = linha;
      while (ini.previousSibling && !ehBlocoTxt(ini.previousSibling) && ini.previousSibling.nodeName !== 'BR') ini = ini.previousSibling;
      while (fim.nodeName !== 'BR' && fim.nextSibling && !ehBlocoTxt(fim.nextSibling)) fim = fim.nextSibling;
      cont.insertBefore(tg, ini);
      for (let n = ini, prox; n; n = prox) { prox = n === fim ? null : n.nextSibling; if (n.nodeName === 'BR') n.remove(); else t.appendChild(n); }
    }
    if (!t.textContent && !t.querySelector('img')) t.innerHTML = '<br>';
    cursorEm(t, true);
  }

  // virar bloco de código (1.8.3): as linhas selecionadas (ou a linha do cursor) saem do texto e viram um bloco de código.
  // O texto de antes fica neste bloco; o de depois vai para um bloco de texto novo, embaixo do código.
  function textoComLinhas(raiz) {
    let s = '';
    const andar = (n) => {
      if (n.nodeType === 3) { s += n.textContent.replace(/ /g, ' '); return; }
      if (n.nodeType !== 1 && n.nodeType !== 11) return;
      if (n.nodeName === 'BR') { s += '\n'; return; }
      const bloco = n.nodeType === 1 && /^(DIV|P|H2|H3|LI|BLOCKQUOTE|UL|OL|HR)$/.test(n.tagName);
      if (bloco && s && !s.endsWith('\n')) s += '\n';
      Array.from(n.childNodes).forEach(andar);
      if (bloco && s && !s.endsWith('\n')) s += '\n';
    };
    andar(raiz);
    return s.replace(/\n+$/, '');
  }
  function adivinharLang(c) {
    if (/^\s*</.test(c) && /<\/?[a-z][\w-]*[\s>/]/i.test(c)) return 'xml';
    if (/^\s*[{[]/.test(c) && /"\s*:/.test(c)) return 'json';
    if (/(^|\n)\s*(def |class \w+:|import \w|from \w+ import|elif |print\()/.test(c)) return 'python';
    if (/\b(SELECT|INSERT|UPDATE|DELETE|CREATE TABLE)\b/i.test(c) && /\b(FROM|INTO|SET|TABLE|WHERE)\b/i.test(c)) return 'sql';
    if (/#include|std::|cout\s*<</.test(c)) return 'cpp';
    if (/public\s+(static\s+)?(class|void)|System\.out/.test(c)) return 'java';
    if (/\b(const|let|var|function)\s|=>|document\.|console\./.test(c)) return 'javascript';
    if (/[\w\-.#:\]]+\s*\{[^}]*:[^}]*\}/.test(c)) return 'css';
    if (/(^|\n)\s*(\$ |npm |git |cd |ls\b|pip |python )/.test(c)) return 'bash';
    return 'plaintext';
  }
  function virarCodigo() {
    const no = noCursor(), ed = no && no.closest('[data-txt]'); if (!ed || !editando) return;
    const b = acharBloco(ed.dataset.txt); if (!b) return;
    envolverSoltos(ed);
    const r = faixaTxt(); if (!r) return;
    // pega as linhas inteiras do começo ao fim da seleção
    const linhaDe = (n) => { const x = (n.nodeType === 1 ? n : n.parentElement).closest('div, p, h2, h3, li, blockquote'); return x && x !== ed && ed.contains(x) && !x.matches('.tg, .tg-c') ? x : null; };
    const a = linhaDe(r.startContainer), z = linhaDe(r.endContainer);
    const sel = document.createRange();
    if (a) sel.setStartBefore(a); else sel.setStart(r.startContainer, r.startOffset);
    if (z) sel.setEndAfter(z); else sel.setEnd(r.endContainer, r.endOffset);
    const codigo = textoComLinhas(sel.cloneContents());
    if (!codigo.trim()) { C().toast('Ponha o cursor na linha do código (ou selecione as linhas) antes'); return; }
    const antes = document.createRange(); antes.setStart(ed, 0); antes.setEnd(sel.startContainer, sel.startOffset);
    const depois = document.createRange(); depois.setStart(sel.endContainer, sel.endOffset); depois.setEnd(ed, ed.childNodes.length);
    const htmlDe = (rg) => { const d = document.createElement('div'); d.appendChild(rg.cloneContents()); return (d.textContent.trim() || d.querySelector('img, hr')) ? limparHTML(d.innerHTML) : ''; };
    const hA = htmlDe(antes), hD = htmlDe(depois);
    const p = editando, i = p.blocos.indexOf(b);
    const cod = { id: uid(), t: 'codigo', lang: adivinharLang(codigo), codigo };
    const novos = [cod]; if (hD) novos.push({ id: uid(), t: 'texto', html: hD });
    if (hA) { b.html = hA; ed.innerHTML = hA; p.blocos.splice(i + 1, 0, ...novos); }
    else { ed.removeAttribute('data-txt'); p.blocos.splice(i, 1, ...novos); } // o texto todo virou código
    ui.blocoAtual = cod.id;
    gravarPagina(p);
    rerenderPagina();
    C().toast('Virou bloco de código. Troque a linguagem no topo do bloco, se precisar.');
  }

  // linha divisória (1.8.3): entra abaixo da linha do cursor (ou no lugar dela, se estiver vazia)
  function inserirDivisor() {
    const no = noCursor(), ed = no && no.closest('[data-txt]'); if (!ed) return;
    const t = no.closest('.tg-t');
    const cont = t ? t.parentElement.parentElement : no.closest('.tg-c, [data-txt]');
    if (!t) envolverSoltos(cont);
    let linha = t ? t.parentElement : linhaEm(cont);
    const hr = document.createElement('hr');
    if (!linha) { const v = linhaVazia(); cont.append(hr, v); cursorEm(v, false); return; }
    if (linha.nodeType === 1 && linha.tagName === 'DIV' && !linha.className && !linha.textContent.trim() && !linha.querySelector('img, hr')) { linha.before(hr); cursorEm(linha, false); return; }
    const v = linhaVazia(); linha.after(hr, v); cursorEm(v, false);
  }

  // tira a lista suspensa: o título vira uma linha e o conteúdo fica embaixo
  function desfazerToggle(tg) {
    const t = tg.querySelector(':scope > .tg-t'), c = tg.querySelector(':scope > .tg-c');
    const linha = document.createElement(t && t.classList.contains('g1') ? 'h2' : t && t.classList.contains('g2') ? 'h3' : 'div');
    if (t) while (t.firstChild) linha.appendChild(t.firstChild);
    if (!linha.firstChild) linha.innerHTML = '<br>';
    const frag = document.createDocumentFragment(); frag.appendChild(linha);
    if (c) Array.from(c.childNodes).forEach((n) => { if (!(n.nodeType === 1 && n.tagName === 'DIV' && !n.textContent.trim() && !n.querySelector('img'))) frag.appendChild(n); });
    tg.replaceWith(frag);
    cursorEm(linha, false);
  }

  // lembra o cursor contando letras desde o começo do texto (sobrevive quando a linha vira lista ou título)
  function posTexto(ed) {
    const r = faixaTxt(); if (!r || !r.collapsed || !ed.contains(r.startContainer)) return null;
    const a = document.createRange(); a.selectNodeContents(ed); a.setEnd(r.startContainer, r.startOffset);
    return a.toString().length;
  }
  function irParaPos(ed, n) {
    if (n == null) return;
    const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let t, ult = null;
    while ((t = w.nextNode())) { ult = t; if (n <= t.length) { const r = document.createRange(); r.setStart(t, n); r.collapse(true); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); return; } n -= t.length; }
    if (ult) { const r = document.createRange(); r.setStart(ult, ult.length); r.collapse(true); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); }
  }
  function formatarTexto(cmd, f) {
    const no0 = noCursor(), ed0 = no0 && no0.closest('[data-txt]');
    if (ed0 && /^(h2|h3|quote|normal|insertUnorderedList|insertOrderedList)$/.test(cmd)) {
      const p = posTexto(ed0); formatarTexto2(cmd, f); if (p != null) irParaPos(ed0, p); return;
    }
    formatarTexto2(cmd, f);
  }
  function formatarTexto2(cmd, f) {
    const no = noCursor();
    const ed = no && no.closest('[data-txt]');
    const titulo = ed && no.closest('.tg-t');
    if (cmd === 'recuo-mais' || cmd === 'recuo-menos') { recuoLista(cmd === 'recuo-mais'); return; }
    if (cmd === 'toggle') { if (titulo) desfazerToggle(titulo.parentElement); else criarToggle(); return; }
    if (cmd === 'divisor') { inserirDivisor(); return; }
    if (cmd === 'virar-codigo') { virarCodigo(); return; }
    if (titulo && /^(h2|h3|normal)$/.test(cmd)) {
      // no título da lista suspensa, H1 e H2 só mudam o tamanho
      const k = cmd === 'h2' ? 'g1' : cmd === 'h3' ? 'g2' : null;
      if (!k) { if (titulo.classList.contains('g1') || titulo.classList.contains('g2')) titulo.classList.remove('g1', 'g2'); else desfazerToggle(titulo.parentElement); return; }
      const tinha = titulo.classList.contains(k); titulo.classList.remove('g1', 'g2'); if (!tinha) titulo.classList.add(k);
      return;
    }
    if (titulo && /^(quote|insertUnorderedList|insertOrderedList)$/.test(cmd)) return;
    // item de lista: H1/H2 vão dentro do item, sem quebrar a lista (o navegador quebraria)
    const liT = no && ed && no.closest('li');
    if (liT && ed.contains(liT) && /^(h2|h3|normal)$/.test(cmd)) {
      const ja = Array.from(liT.children).find((c) => /^H[23]$/.test(c.tagName));
      if (cmd === 'normal' && !ja) { const l = liT.parentElement; document.execCommand(l.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList'); return; }
      const g = guardarSel();
      if (ja) {
        const tira = () => { while (ja.firstChild) ja.before(ja.firstChild); ja.remove(); };
        if (cmd === 'normal' || ja.tagName.toLowerCase() === cmd) tira();
        else { const n = document.createElement(cmd); while (ja.firstChild) n.appendChild(ja.firstChild); ja.replaceWith(n); }
      } else {
        const h = document.createElement(cmd);
        Array.from(liT.childNodes).filter((n) => !(n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName))).forEach((n) => h.appendChild(n));
        if (!h.firstChild) h.innerHTML = '<br>';
        liT.prepend(h);
      }
      voltarSel(g);
      return;
    }
    if (cmd === 'normal') {
      const li = no && no.closest('li');
      if (li && ed && ed.contains(li)) { const l = li.parentElement; document.execCommand(l.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList'); return; }
      if (/h[23]|blockquote/i.test(document.queryCommandValue('formatBlock') || '')) document.execCommand('formatBlock', false, 'div');
      return;
    }
    if (cmd === 'h3' || cmd === 'h2' || cmd === 'quote') { const tg = cmd === 'quote' ? 'blockquote' : cmd; const atual = document.queryCommandValue('formatBlock'); document.execCommand('formatBlock', false, new RegExp(tg, 'i').test(atual) ? 'div' : tg); }
    else if (cmd === 'cor') { document.execCommand('styleWithCSS', false, true); document.execCommand('foreColor', false, f.dataset.v || '#1E1B3A'); }
    else if (cmd === 'fundo') { document.execCommand('styleWithCSS', false, true); document.execCommand('hiliteColor', false, f.dataset.v || 'transparent'); }
    else if (cmd === 'mark') document.execCommand('hiliteColor', false, '#FFE066');
    else if (cmd === 'code') { const sel = String(window.getSelection() || ''); document.execCommand('insertHTML', false, '<code>' + esc(sel || 'código') + '</code>&nbsp;'); }
    else {
      document.execCommand('styleWithCSS', false, false); document.execCommand(cmd, false, null);
      if (cmd === 'insertUnorderedList' || cmd === 'insertOrderedList') tirarCaixaDaLista();
    }
  }
  // o Chrome às vezes cria a lista dentro de uma <div> que só tem ela: tira essa caixa extra
  function tirarCaixaDaLista() {
    const no = noCursor(), li = no && no.closest('li'); if (!li) return;
    const lista = li.closest('ul, ol'), pai = lista && lista.parentElement;
    if (!pai || pai.tagName !== 'DIV' || pai.className || pai.matches('[data-txt]')) return;
    if (Array.from(pai.childNodes).some((n) => n !== lista && !(n.nodeType === 3 && !n.textContent.trim()) && n.nodeName !== 'BR')) return;
    const g = guardarSel(); pai.replaceWith(lista); voltarSel(g);
  }

  // setinha da lista suspensa: abre e fecha (sem mexer no cursor)
  const naSeta = (e) => {
    const t = e.target.closest && e.target.closest('[data-txt] .tg-t'); if (!t) return null;
    const p = e.touches ? e.touches[0] : e, r = t.getBoundingClientRect();
    return p.clientX - r.left < 24 && p.clientY - r.top < 30 ? t : null;
  };
  let setaTocada = 0;
  const abrirFecharSeta = (e) => {
    const t = naSeta(e); if (!t) return false;
    e.preventDefault();
    if (Date.now() - setaTocada < 400) return true; // o mesmo toque chega como touch e como pointer
    setaTocada = Date.now();
    t.parentElement.classList.toggle('fechado');
    salvarTxt(t.closest('[data-txt]'));
    return true;
  };
  document.addEventListener('touchstart', (e) => { abrirFecharSeta(e); }, { passive: false });
  document.addEventListener('mousedown', (e) => { if (naSeta(e)) e.preventDefault(); });
  document.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') abrirFecharSeta(e); });

  // colar no texto: entra a formatação básica, sem as cores do site de onde veio
  document.addEventListener('paste', (e) => {
    const ed = e.target.closest && e.target.closest('[data-txt]'); if (!ed || !e.clipboardData) return;
    const html = e.clipboardData.getData('text/html');
    const txt = e.clipboardData.getData('text/plain');
    if (!html && !txt) return; // imagem ou arquivo: deixa o navegador cuidar
    e.preventDefault();
    if (html) document.execCommand('insertHTML', false, htmlColado(html));
    else document.execCommand('insertText', false, txt);
    salvarTxt(ed);
  });

  // barra de texto (1.8.3): acende os botões do que está ligado onde o cursor está
  function marcarBarra() {
    const bar = $('#pg-barra'); if (!bar) return;
    const no = noCursor(), ed = no && no.closest('[data-txt]');
    const on = new Set();
    if (ed) {
      try { ['bold', 'italic', 'underline', 'strikeThrough'].forEach((c) => { if (document.queryCommandState(c)) on.add(c); }); } catch (er) { /* */ }
      const t = no.closest('.tg-t'), li = no.closest('li'), q = no.closest('blockquote'), h = no.closest('h2, h3');
      if (t) { on.add('toggle'); if (t.classList.contains('g1')) on.add('h2'); else if (t.classList.contains('g2')) on.add('h3'); }
      else if (h && ed.contains(h)) on.add(h.tagName.toLowerCase());
      if (li && ed.contains(li)) on.add(li.parentElement.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
      if (q && ed.contains(q)) on.add('quote');
      if (!on.has('h2') && !on.has('h3') && !on.has('toggle') && !(li && ed.contains(li)) && !(q && ed.contains(q))) on.add('normal');
      if (no.closest('code')) on.add('code');
      if (on.has('h2') || on.has('h3')) on.delete('bold'); // título já é negrito de nascença
    }
    bar.querySelectorAll('[data-fmt]').forEach((b) => {
      const f = b.dataset.fmt; if (f === 'painel' || f === 'cor' || f === 'fundo') return; // esses já usam o "on" para o painel aberto
      const liga = on.has(f); b.classList.toggle('on', liga);
      if (!/^(recuo-|removeFormat)/.test(f)) b.setAttribute('aria-pressed', liga ? 'true' : 'false');
    });
  }
  let marcarPend = 0;
  document.addEventListener('selectionchange', () => { cancelAnimationFrame(marcarPend); marcarPend = requestAnimationFrame(marcarBarra); });

  // atalhos de digitação (1.8.3), como no Notion: no começo da linha, o sinal + espaço muda a linha
  const ATALHOS_MD = { '-': 'insertUnorderedList', '*': 'insertUnorderedList', '•': 'insertUnorderedList', '1.': 'insertOrderedList', '#': 'h2', '##': 'h3', '>': 'toggle', '---': 'divisor', '—': 'divisor', '—-': 'divisor','"': 'quote', '“': 'quote', '”': 'quote' };
  function atalhoMd(ed, r) {
    const cont = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
    const caixa = cont.closest('.tg-c, [data-txt]');
    const linha = linhaEm(caixa); if (!linha) return false;
    // onde a linha começa
    let ini;
    if (linha.nodeType === 1 && /^(DIV|P|H2|H3|BLOCKQUOTE)$/.test(linha.tagName) && !linha.className) {
      // dentro de uma <div> pode haver outra <div> (linhas aninhadas): usa a mais de dentro
      let bl = cont.closest('div, p, h2, h3, blockquote'); if (!bl || !linha.contains(bl)) bl = linha;
      ini = document.createRange(); ini.setStart(bl, 0);
    } else if (linha.nodeType === 1 && ehBlocoTxt(linha)) return false;
    else {
      let a = linha; while (a.previousSibling && !ehBlocoTxt(a.previousSibling) && a.previousSibling.nodeName !== 'BR') a = a.previousSibling;
      ini = document.createRange(); ini.setStartBefore(a);
    }
    ini.setEnd(r.startContainer, r.startOffset);
    const sinal = ini.toString();
    const cmd = ATALHOS_MD[sinal]; if (!cmd) return false;
    // já é título e digitou # de novo: deixa como está
    if ((cmd === 'h2' || cmd === 'h3') && /^H[23]$/.test((cont.closest('h2, h3') || {}).tagName || '') ) return false;
    // texto solto (sem linha própria) ganha uma <div>, senão o navegador não consegue transformar a linha
    if (!(linha.nodeType === 1 && ehBlocoTxt(linha))) envolverSoltos(caixa);
    // apaga o sinal do jeito do navegador (assim a linha não fica sem lugar para o cursor)
    const r2 = faixaTxt(); if (!r2) return false;
    const apagar = document.createRange();
    apagar.setStart(r2.startContainer, r2.startOffset); apagar.collapse(true);
    const tn = r2.startContainer;
    if (tn.nodeType === 3 && r2.startOffset >= sinal.length) apagar.setStart(tn, r2.startOffset - sinal.length);
    else { const b2 = (tn.nodeType === 1 ? tn : tn.parentElement).closest('div, p, h2, h3, blockquote'); apagar.setStart(b2, 0); }
    const s = window.getSelection(); s.removeAllRanges(); s.addRange(apagar);
    document.execCommand('delete');
    if (cmd === 'toggle') criarToggle();
    else formatarTexto2(cmd); // o cursor já está no começo da linha: não precisa guardar a posição
    return true;
  }

  // Enter e apagar dentro da lista suspensa
  document.addEventListener('beforeinput', (e) => {
    const ed = e.target.closest && e.target.closest('[data-txt]'); if (!ed) return;
    const r = faixaTxt(), no = noCursor(); if (!r || !no || !ed.contains(no)) return;
    const t = no.closest('.tg-t'), c = no.closest('.tg-c');
    if (e.inputType === 'insertText' && e.data === ' ' && r.collapsed && !t && !no.closest('li, pre, code') && atalhoMd(ed, r)) { e.preventDefault(); salvarTxt(ed); return; }
    if (e.inputType === 'insertParagraph') {
      // Enter numa citação vazia: vira texto normal (como nas listas)
      const cit = no.closest('blockquote');
      if (cit && ed.contains(cit) && !cit.textContent.trim() && !cit.querySelector('img')) { e.preventDefault(); document.execCommand('formatBlock', false, 'div'); salvarTxt(ed); return; }
      if (t) {
        e.preventDefault();
        const tg = t.parentElement;
        if (tg.classList.contains('fechado')) {
          // fechada: cria outra lista suspensa embaixo
          const nova = document.createElement('div'); nova.className = 'tg';
          const nt = document.createElement('div'); nt.className = 'tg-t' + (t.classList.contains('g1') ? ' g1' : t.classList.contains('g2') ? ' g2' : ''); nt.innerHTML = '<br>';
          const nc = document.createElement('div'); nc.className = 'tg-c'; nc.appendChild(linhaVazia());
          nova.append(nt, nc); tg.after(nova); cursorEm(nt, true);
        } else {
          // aberta: vai para a primeira linha de dentro
          let cc = tg.querySelector(':scope > .tg-c'); if (!cc) { cc = document.createElement('div'); cc.className = 'tg-c'; tg.appendChild(cc); }
          let pri = cc.firstElementChild;
          if (!pri || pri.textContent.trim() || pri.tagName !== 'DIV') { pri = linhaVazia(); cc.prepend(pri); }
          cursorEm(pri, false);
        }
        salvarTxt(ed); return;
      }
      if (c && ed.contains(c)) {
        const linha = linhaEm(c);
        if (linha && linha.nodeType === 1 && linha.tagName === 'DIV' && !linha.className && !linha.textContent.trim() && !linha.querySelector('img') && linha === c.lastChild) {
          // Enter numa linha vazia no fim: sai da lista suspensa
          e.preventDefault();
          if (c.childNodes.length > 1) linha.remove();
          const fora = linhaVazia(); c.parentElement.after(fora); cursorEm(fora, false);
          salvarTxt(ed); return;
        }
        if (!linha || !ehBlocoTxt(linha)) envolverSoltos(c);
      }
      return;
    }
    if (e.inputType === 'deleteContentBackward' && t && r.collapsed) {
      const antes = document.createRange(); antes.setStart(t, 0); antes.setEnd(r.startContainer, r.startOffset);
      if (antes.toString() === '' && !antes.cloneContents().querySelector('img')) { e.preventDefault(); desfazerToggle(t.parentElement); salvarTxt(ed); }
    }
  });

  // formatação do texto (mantém a seleção)
  document.addEventListener('mousedown', (e) => { if (e.target.closest('[data-fmt]')) e.preventDefault(); });
  document.addEventListener('pointerdown', (e) => {
    const bl = e.target.closest('[data-bloco]'); if (bl) ui.blocoAtual = bl.dataset.bloco;
    const f = e.target.closest('[data-fmt]'); if (!f) return;
    e.preventDefault();
    const cmd = f.dataset.fmt;
    if (cmd === 'painel') { ui.painelTxt = ui.painelTxt === f.dataset.v ? null : f.dataset.v; trocarBarra(); return; }
    try { formatarTexto(cmd, f); } catch (er) { /* */ }
    const edCor = document.activeElement && document.activeElement.closest('[data-txt]'); if (edCor && (cmd === 'cor' || cmd === 'fundo')) ajustarCoresTela(edCor);
    marcarBarra();
    const ativo = document.activeElement && document.activeElement.closest('[data-txt]');
    if (ativo) { const b = acharBloco(ativo.dataset.txt); if (b) { b.html = limparHTML(ativo.innerHTML); gravarDepois(editando); } }
  });
  document.addEventListener('focusin', (e) => { const bl = e.target.closest && e.target.closest('[data-bloco]'); if (bl) ui.blocoAtual = bl.dataset.bloco; });

  document.addEventListener('change', (e) => {
    const el = e.target.closest && e.target.closest('[data-cor-livre]'); if (!el) return;
    const c = String(el.value || '').toUpperCase(); if (!/^#[0-9A-F]{6}$/.test(c)) return;
    if (ui.ferr === 'marca') { ui.corMarca = c; ui.coresMarcaExtra = [c].concat((ui.coresMarcaExtra || []).filter((x) => x !== c)).slice(0, 4); }
    else { ui.corCaneta = c; ui.coresExtra = [c].concat((ui.coresExtra || []).filter((x) => x !== c)).slice(0, 4); }
    guardarUi(); trocarBarra();
  });
  document.addEventListener('input', (e) => {
    const ml = e.target.closest && e.target.closest('[data-mapa-lista]');
    if (ml) { const b = acharBloco(ml.dataset.mapaLista); if (b) { b.raiz = textoParaMapa(ml.value, b.raiz); gravarDepois(editando); } return; }
    const el = e.target;
    if (!editando) {
      if (el.dataset.rc === 'emoji') { const v = Array.from(el.value || '').filter((ch) => /\p{Extended_Pictographic}|\p{Emoji_Presentation}/u.test(ch) || /[‍️]/.test(ch)).join('') || Array.from(el.value).pop(); if (v && rasc) { lerRasc(); rasc.emoji = Array.from(v).slice(0, 8).join(''); modalCapa(); } return; }
      if (el.dataset.rc === 'nome' && rasc) { rasc.nome = el.value; const pv = $('#capa-previa'); if (pv) { pv.innerHTML = capaHTML(Object.assign({}, rasc, { nome: rasc.nome || 'Nome do caderno' }), true); hidratarCapas(); } }
      return;
    }
    if (el.hasAttribute('data-adesivo-input')) { const v = el.value.trim(); if (v) { ui.emoji = Array.from(v).slice(0, 8).join(''); ui.ferr = 'adesivo'; guardarUi(); C().fecharModal(); rerenderPagina(); } return; }
    if (el.dataset.rc === 'emoji') return;
    if (el.matches('[data-pg-titulo]')) { editando.titulo = el.value.slice(0, 120); gravarDepois(editando); return; }
    if (el.dataset.txt) {
      const b = acharBloco(el.dataset.txt); if (b) { b.html = el.innerHTML; gravarDepois(editando); }
      clearTimeout(el._cores); el._cores = setTimeout(() => ajustarCoresTela(el), 300);
      return;
    }
    if (el.dataset.tb) { const b = acharBloco(el.dataset.tb); if (b && b.linhas[el.dataset.r]) { b.linhas[el.dataset.r][el.dataset.col] = el.textContent; gravarDepois(editando); } return; }
    if (el.dataset.code) { const b = acharBloco(el.dataset.code); if (b) { b.codigo = el.value; colorir(b.id); gravarDepois(editando); } return; }
    const campo = el.dataset.campo;
    if (!campo) return;
    const b = acharBloco(el.dataset.id); if (!b) return;
    const i = Number(el.dataset.i);
    if (campo === 'legenda') b.legenda = el.value;
    else if (campo === 'ck') b.itens[i].t = el.value;
    else if (campo === 'fc-f') b.cards[i].f = el.value;
    else if (campo === 'fc-v') b.cards[i].v = el.value;
    else if (campo === 'quiz-titulo') b.titulo = el.value;
    else if (campo === 'qz-p') b.perguntas[i].p = el.value;
    else if (campo === 'qz-o') b.perguntas[i].opcoes[Number(el.dataset.k)] = el.value;
    else if (campo === 'dsf-enun') { b.enunciado = el.value; el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }
    else if (campo === 'dsf-esp') b.esperado = el.value;
    if (b.t === 'flashcards') {
      const n = b.cards.filter((c) => c.f.trim()).length;
      const bt = document.querySelector('[data-c="revisar"][data-id="' + b.id + '"]');
      if (bt) { bt.disabled = !n; bt.textContent = 'Revisar (' + n + ')'; }
    }
    if (b.t === 'quiz') {
      const bt = document.querySelector('[data-c="treinar"][data-id="' + b.id + '"]');
      if (bt) bt.disabled = !b.perguntas.some(quizValida);
    }
    gravarDepois(editando);
  });

  document.addEventListener('keydown', (e) => {
    if (!editando) return;
    const el = e.target;
    if (el.dataset && el.dataset.code && (e.key === 'Tab' || e.key === 'Enter') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const ini = el.selectionStart, fimSel = el.selectionEnd, v = el.value;
      const py = (acharBloco(el.dataset.code) || {}).lang === 'python';
      if (e.key === 'Tab') {
        e.preventDefault();
        if (e.shiftKey) {
          const li = v.lastIndexOf('\n', ini - 1) + 1;
          const tira = v.slice(li, li + 4).match(/^ {1,4}/);
          if (tira) { el.value = v.slice(0, li) + v.slice(li + tira[0].length); el.selectionStart = el.selectionEnd = Math.max(li, ini - tira[0].length); }
        } else {
          const n = py ? '    ' : '  ';
          el.value = v.slice(0, ini) + n + v.slice(fimSel); el.selectionStart = el.selectionEnd = ini + n.length;
        }
      } else {
        e.preventDefault();
        const li = v.lastIndexOf('\n', ini - 1) + 1;
        let ind = (v.slice(li, ini).match(/^[ \t]*/) || [''])[0];
        if (/[:{(\[]\s*$/.test(v.slice(li, ini))) ind += py ? '    ' : '  ';
        el.value = v.slice(0, ini) + '\n' + ind + v.slice(fimSel); el.selectionStart = el.selectionEnd = ini + 1 + ind.length;
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey && el.closest && el.closest('[data-txt]')) {
      const no = noCursor(), li = no && no.closest('li');
      if (li && el.contains(li)) { e.preventDefault(); recuoLista(!e.shiftKey); salvarTxt(el.closest('[data-txt]')); return; }
    }
    if (e.key === 'Enter' && el.dataset && el.dataset.campo === 'ck') { e.preventDefault(); acoes['ck-add']({ dataset: { id: el.dataset.id } }); }
    if (e.key === 'Enter' && el.dataset && el.dataset.campo === 'fc-v') { e.preventDefault(); acoes['fc-add']({ dataset: { id: el.dataset.id } }); }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && ui.modo === 'escrever' && !el.closest('[contenteditable],input,textarea')) { e.preventDefault(); acoes[e.shiftKey ? 'refazer' : 'desfazer'](); }
  });

  document.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.ck) { const b = acharBloco(el.dataset.ck); if (b) { b.itens[Number(el.dataset.i)].ok = el.checked; const t = el.parentElement.querySelector('.ck-txt'); if (t) t.classList.toggle('feito', el.checked); gravarDepois(editando); } return; }
    if (el.dataset.qzCerta) { const b = acharBloco(el.dataset.qzCerta); if (b) { b.perguntas[Number(el.dataset.i)].certa = Number(el.dataset.k); gravarPagina(editando); const bt = document.querySelector('[data-c="treinar"][data-id="' + b.id + '"]'); if (bt) bt.disabled = !b.perguntas.some(quizValida); } return; }
    if (el.dataset.rc === 'categoriaId' && rasc) { rasc.categoriaId = el.value; return; }
    if (el.dataset.campo === 'code-lang') { const b = acharBloco(el.dataset.id); if (b) { lerTextosAbertos(); b.lang = el.value; ui.ultimaLang = el.value; guardarUi(); b.saida = null; gravarPagina(editando); rerenderPagina(); } return; }
    if (el.dataset.fcCodigo) { const b = acharBloco(el.dataset.fcCodigo); if (b) { lerTextosAbertos(); b.codigo = el.checked; gravarPagina(editando); rerenderPagina(); } return; }
    const tipo = el.dataset.carq;
    if (!tipo || !el.files || !el.files.length) return;
    const arquivos = Array.from(el.files);
    el.value = '';
    if (tipo === 'capa-foto') {
      const f = await reduzirImagem(arquivos[0], 1200);
      const meta = await adicionarArquivo(f);
      if (meta && rasc) { lerRasc(); rasc.fotoId = meta.id; rasc.estampa = 'foto'; modalCapa(); }
      return;
    }
    if (tipo === 'pdf-novo') {
      const cadId = el.dataset.id;
      const r = await importarPdf(arquivos[0]);
      if (!r) return;
      ui.modo = 'escrever'; guardarUi();
      const p = novaPagina(cadId, r.meta.nome.replace(/\.pdf$/i, ''), r.blocos);
      C().ir('pagina-' + p.id);
      return;
    }
    if (!editando) return;
    if (tipo === 'pdf') {
      const r = await importarPdf(arquivos[0]);
      if (r) { ui.modo = 'escrever'; guardarUi(); inserirBlocos(r.blocos); }
    } else if (tipo === 'imagem' || tipo === 'camera') {
      const novos = [];
      for (const f0 of arquivos) {
        const f = await reduzirImagem(f0, 2000);
        const meta = await adicionarArquivo(f);
        if (meta) novos.push({ id: uid(), t: 'imagem', arquivoId: meta.id, legenda: '', nome: meta.nome });
      }
      if (novos.length) inserirBlocos(novos);
    } else if (tipo === 'arquivo') {
      const novos = [];
      for (const f of arquivos) {
        const meta = await adicionarArquivo(f);
        if (meta) novos.push({ id: uid(), t: 'arquivo', arquivoId: meta.id, nome: meta.nome, tamanho: meta.tamanho, tipo: meta.tipo });
      }
      if (novos.length) inserirBlocos(novos);
    }
  });

  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.dataset.cform !== 'link') return;
    e.preventDefault();
    const fd = new FormData(f);
    let url = String(fd.get('url') || '').trim();
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(url)) { C().toast('Esse endereço não parece um link'); return; }
    inserirBlocos([{ id: uid(), t: 'link', url, titulo: String(fd.get('titulo') || '').trim() }]);
  });

  window.addEventListener('pagehide', () => gravarAgora());
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { gravarAgora(); enviar(); } });
  window.addEventListener('hashchange', () => { gravarAgora(); });

  window.EstudosCadernos = {
    iniciar, render, depoisDeRender, sincronizar, enviar, gravarAgora,
    editando: () => !!editando,
    paraTeste: { paginas, folhas, ui, acoes, limparHTML, gravarPagina, rerenderPagina }
  };
})();
