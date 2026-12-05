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
    copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    mao: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3 14a1.5 1.5 0 0 1 2.5-1.7L8 15"/>'
  };

  const ESTAMPAS = [['lisa', 'Lisa'], ['bolinha', 'Bolinha'], ['listra', 'Listra'], ['xadrez', 'Xadrez'], ['foto', 'Foto']];
  const MODELOS = [['lisa', 'Lisa'], ['pautada', 'Pautada'], ['quadriculada', 'Quadriculada'], ['pontilhada', 'Pontilhada'], ['cornell', 'Cornell']];
  const EMOJIS_PADRAO = ['📚', '🩺', '🧠', '✏️', '💡', '🎮', '🎨', '🧪', '🌍', '💻', '🌿', '☕', '⭐', '❤️', '🎵', '📐'];
  const CORES_TINTA = ['#1E1B3A', '#5B4BDB', '#C2412F', '#1E7A4F', '#2F6FB5', '#E08A00'];
  const CORES_MARCA = ['#FFE066', '#9BE7A1', '#FFB3C7', '#A7D3FF', '#D6C2FF', '#FFC48A'];
  const LINGUAGENS = [['python', 'Python'], ['javascript', 'JavaScript'], ['cpp', 'C++'], ['c', 'C'], ['java', 'Java'], ['csharp', 'C#'], ['xml', 'HTML'], ['css', 'CSS'], ['sql', 'SQL'], ['bash', 'Terminal'], ['json', 'JSON'], ['plaintext', 'Texto']];
  const RODA = { python: true, javascript: true };
  const ESP = { caneta: [0.0022, 0.0038, 0.0065], marca: [0.018, 0.028, 0.042] };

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
    if (!pronto) { iniciar(usuario); return '<h1>Cadernos</h1><div class="vazio">Abrindo seus cadernos…</div>'; }
    if (param && param.indexOf('caderno-') === 0) return telaCaderno(param.slice(8));
    if (param && param.indexOf('pagina-') === 0) return telaPagina(param.slice(7));
    return telaLista();
  }

  function textoDaPagina(p) {
    return (p.titulo || '') + ' ' + p.blocos.map((b) => b.t === 'texto' ? String(b.html || '').replace(/<[^>]+>/g, ' ') : b.t === 'checklist' ? (b.itens || []).map((i) => i.t).join(' ') : b.t === 'flashcards' ? (b.cards || []).map((c) => c.f + ' ' + c.v).join(' ') : b.t === 'arquivo' || b.t === 'imagem' ? (b.nome || b.legenda || '') : b.t === 'codigo' ? (b.codigo || '') : b.t === 'desafio' ? (b.enunciado || '') + ' ' + (b.codigo || '') : '').join(' ');
  }

  function telaLista() {
    const lista = cadernos();
    let h = '<div class="row between"><h1>Cadernos</h1><button class="btn peq" data-c="novo-caderno">+ Novo</button></div>';
    h += '<label class="busca">' + svg(IC.busca, 18) + '<input type="search" data-cbusca placeholder="Buscar em cadernos e páginas" aria-label="Buscar"></label>';
    if (!lista.length) {
      h += '<div class="card vazio">Crie seu primeiro caderno. Dá para digitar, escrever à mão, anexar PDFs, fotos, áudios e montar flashcards e questionários.</div>';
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
    let h = '<div class="row"><a class="icon-btn" href="#cadernos" aria-label="Voltar aos cadernos">' + svg(C().I.back) + '</a><h1 style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c.nome) + '</h1><button class="btn peq claro" data-c="editar-capa" data-id="' + c.id + '">Editar capa</button></div>';
    h += '<div class="caderno-topo">' + capaHTML(c, true) + '<div class="col" style="flex:1;gap:8px"><div class="small muted">' + lista.length + (lista.length === 1 ? ' página' : ' páginas') + '</div>' +
      '<button class="btn bloco" data-c="nova-pagina" data-id="' + c.id + '" data-tipo="texto">' + svg(IC.texto, 18) + 'Página para digitar</button>' +
      '<button class="btn bloco claro" data-c="nova-pagina" data-id="' + c.id + '" data-tipo="folha">' + svg(IC.folha, 18) + 'Folha para escrever</button>' +
      '<label class="btn bloco contorno">' + svg(IC.pdf, 18) + 'Importar PDF<input type="file" accept="application/pdf,.pdf" class="sr-only" data-carq="pdf-novo" data-id="' + c.id + '"></label></div></div>';
    if (!lista.length) h += '<div class="card vazio">Este caderno ainda está vazio.</div>';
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
  let ui = { modo: 'digitar', ferr: 'caneta', corCaneta: '#1E1B3A', corMarca: '#FFE066', esp: 1, emoji: '⭐', soCaneta: false, blocoAtual: null, zoom: 1 };
  try { const s = JSON.parse(localStorage.getItem('estudos:cadernos-ui') || '{}'); Object.assign(ui, s, { blocoAtual: null }); ui.zoom = Math.min(4, Math.max(1, Number(ui.zoom) || 1)); } catch (e) { /* */ }
  const guardarUi = () => { try { localStorage.setItem('estudos:cadernos-ui', JSON.stringify({ ultimaLang: ui.ultimaLang, modo: ui.modo, ferr: ui.ferr, corCaneta: ui.corCaneta, corMarca: ui.corMarca, esp: ui.esp, emoji: ui.emoji, soCaneta: ui.soCaneta, zoom: ui.zoom })); } catch (e) { /* */ } };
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
      (S.atual ? '<a href="#timer" class="pill" style="background:var(--noite);color:#fff">' + svg(C().I.clock, 14) + '<span id="vivo-mini">…</span></a>' : '') + '</div>';
    h += '<div class="row between"><span class="tiny muted">' + esc(cad ? cad.nome : '') + '</span><div class="seg" style="width:220px" role="group" aria-label="Modo"><button class="' + (ui.modo === 'digitar' ? 'on' : '') + '" data-c="modo" data-v="digitar" aria-pressed="' + (ui.modo === 'digitar') + '">Digitar</button><button class="' + (ui.modo === 'escrever' ? 'on' : '') + '" data-c="modo" data-v="escrever" aria-pressed="' + (ui.modo === 'escrever') + '">Escrever</button></div></div>';
    h += '<div class="pg-blocos' + (ui.modo === 'escrever' ? ' escrevendo' : '') + (ui.soCaneta ? ' so-caneta' : '') + '" id="pg-blocos">';
    p.blocos.forEach((b, i) => { h += blocoHTML(b, i, p); });
    h += '<button class="add-bloco" data-c="inserir">' + svg(C().I.plus, 18) + ' Inserir</button></div>';
    h += barraHTML();
    return h;
  }

  function barraHTML() {
    let h = '<div class="pg-barra" id="pg-barra">';
    if (ui.modo === 'digitar') {
      h += '<button class="fbtn" data-fmt="bold" aria-label="Negrito"><b>B</b></button><button class="fbtn" data-fmt="italic" aria-label="Itálico"><i>I</i></button><button class="fbtn" data-fmt="underline" aria-label="Sublinhado"><u>U</u></button>' +
        '<button class="fbtn" data-fmt="h3" aria-label="Título">H</button><button class="fbtn" data-fmt="insertUnorderedList" aria-label="Lista">' + svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', 18) + '</button>' +
        '<button class="fbtn" data-fmt="mark" aria-label="Destacar"><span style="background:#FFE066;padding:0 4px;border-radius:3px;color:#1E1B3A">A</span></button>' +
        '<button class="fbtn" data-fmt="code" aria-label="Código no meio do texto">' + svg(IC.codigo, 18) + '</button>';
    } else {
      [['caneta', 'Caneta'], ['marca', 'Marca-texto'], ['borracha', 'Borracha'], ['adesivo', 'Adesivo']].forEach((f) => {
        h += '<button class="fbtn' + (ui.ferr === f[0] ? ' on' : '') + '" data-c="ferr" data-v="' + f[0] + '" aria-label="' + f[1] + '" aria-pressed="' + (ui.ferr === f[0]) + '">' + (f[0] === 'adesivo' ? '<span style="font-size:18px">' + esc(ui.emoji) + '</span>' : svg(IC[f[0]], 18)) + '</button>';
      });
      if (ui.ferr === 'caneta' || ui.ferr === 'marca') {
        const cores = ui.ferr === 'marca' ? CORES_MARCA : CORES_TINTA;
        const atual = ui.ferr === 'marca' ? ui.corMarca : ui.corCaneta;
        h += '<span class="sep"></span>' + cores.map((c) => '<button class="cor' + (c === atual ? ' on' : '') + '" style="background:' + c + '" data-c="cor" data-v="' + c + '" aria-label="Cor"></button>').join('');
        h += '<span class="sep"></span>' + [0, 1, 2].map((i) => '<button class="fbtn esp' + (ui.esp === i ? ' on' : '') + '" data-c="esp" data-v="' + i + '" aria-label="Espessura ' + (i + 1) + '"><span style="width:' + (4 + i * 4) + 'px;height:' + (4 + i * 4) + 'px"></span></button>').join('');
      }
      h += '<span class="sep"></span><button class="fbtn" data-c="desfazer" aria-label="Desfazer">' + svg(IC.desfazer, 18) + '</button><button class="fbtn" data-c="refazer" aria-label="Refazer">' + svg(IC.refazer, 18) + '</button>' +
        '<button class="fbtn' + (ui.soCaneta ? ' on' : '') + '" data-c="so-caneta" aria-label="Só a caneta escreve (o dedo rola a página)" title="Só a caneta escreve">' + svg(IC.mao, 18) + '</button>';
    }
    if (editando && editando.blocos.some((b) => b.t === 'folha')) {
      h += '<span class="sep"></span><button class="fbtn" data-c="zoom" data-v="-1" aria-label="Diminuir zoom">−</button><button class="fbtn zoom-txt" data-c="zoom" data-v="0" aria-label="Voltar o zoom para 100%" id="zoom-txt">' + Math.round(ui.zoom * 100) + '%</button><button class="fbtn" data-c="zoom" data-v="1" aria-label="Aumentar zoom">+</button>';
    }
    h += '<span class="spacer"></span><button class="btn peq amarelo" data-c="inserir">+ Inserir</button></div>';
    return h;
  }

  function menuBloco(b) { return '<button class="bloco-menu" data-c="menu-bloco" data-id="' + b.id + '" aria-label="Opções do bloco">' + svg(IC.menu, 18) + '</button>'; }

  function blocoHTML(b, i, p) {
    let h = '<div class="blk blk-' + b.t + '" data-bloco="' + b.id + '">' + menuBloco(b);
    if (b.t === 'texto') {
      h += '<div class="txt" contenteditable="true" data-txt="' + b.id + '" data-placeholder="Escreva aqui…">' + limparHTML(b.html) + '</div>';
    } else if (b.t === 'folha') {
      h += '<div class="folha-wrap" data-wrap="' + b.id + '"><div class="folha" data-folha="' + b.id + '" style="aspect-ratio:1/' + (b.prop || 1.414) + ';width:' + (ui.zoom * 100) + '%"><canvas class="fundo"></canvas><canvas class="tinta"></canvas>' + (b.fundo ? '<span class="pdf-carregando">Carregando PDF…</span>' : '') + '</div></div>';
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
      h += (b.itens || []).map((it, j) => '<div class="ck-item"><input type="checkbox" class="check" data-ck="' + b.id + '" data-i="' + j + '" ' + (it.ok ? 'checked' : '') + ' aria-label="Concluído"><input class="ck-txt' + (it.ok ? ' feito' : '') + '" data-campo="ck" data-id="' + b.id + '" data-i="' + j + '" value="' + esc(it.t) + '" placeholder="Item"><button class="icon-btn mini" data-c="ck-del" data-id="' + b.id + '" data-i="' + j + '" aria-label="Remover item">' + svg(C().I.x, 14) + '</button></div>').join('') +
        '<button class="link small" data-c="ck-add" data-id="' + b.id + '">+ Item</button>';
    } else if (b.t === 'tabela') {
      const L = b.linhas || [['', ''], ['', '']];
      h += '<div class="scroll"><table class="tab"><tbody>' + L.map((lin, r) => '<tr>' + lin.map((cel, c) => '<td contenteditable="true" data-tb="' + b.id + '" data-r="' + r + '" data-col="' + c + '">' + esc(cel) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>' +
        '<div class="row" style="gap:12px"><button class="link small" data-c="tb-linha" data-id="' + b.id + '">+ Linha</button><button class="link small" data-c="tb-coluna" data-id="' + b.id + '">+ Coluna</button><button class="link small" data-c="tb-menos-linha" data-id="' + b.id + '">− Linha</button><button class="link small" data-c="tb-menos-coluna" data-id="' + b.id + '">− Coluna</button></div>';
    } else if (b.t === 'flashcards') {
      const cards = b.cards || [];
      h += '<div class="row between"><span class="bold">' + svg(IC.flash, 18) + ' Flashcards</span><button class="btn peq amarelo" data-c="revisar" data-id="' + b.id + '" ' + (cards.filter((c) => c.f.trim()).length ? '' : 'disabled') + '>Revisar (' + cards.filter((c) => c.f.trim()).length + ')</button></div>' +
        '<label class="row tiny muted" style="gap:6px;margin-top:2px"><input type="checkbox" data-fc-codigo="' + b.id + '" ' + (b.codigo ? 'checked' : '') + ' style="width:18px;height:18px;accent-color:#5B4BDB">Cards com código</label>' +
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
    return h;
  }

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
  const PERMITIDAS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'H3', 'UL', 'OL', 'LI', 'BR', 'P', 'DIV', 'MARK', 'SPAN', 'CODE']);
  function limparHTML(html) {
    const tpl = document.createElement('template');
    tpl.innerHTML = String(html || '');
    const andar = (no) => {
      Array.from(no.childNodes).forEach((n) => {
        if (n.nodeType === 1) {
          if (!PERMITIDAS.has(n.tagName)) {
            if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|svg|SVG)$/.test(n.tagName)) { n.remove(); return; }
            const frag = document.createDocumentFragment();
            while (n.firstChild) frag.appendChild(n.firstChild);
            n.replaceWith(frag); andar(no); return;
          }
          const marcado = n.tagName === 'SPAN' && /background/i.test(n.getAttribute('style') || '');
          Array.from(n.attributes).forEach((a) => n.removeAttribute(a.name));
          if (marcado) { const m = document.createElement('mark'); while (n.firstChild) m.appendChild(n.firstChild); n.replaceWith(m); andar(m); return; }
          andar(n);
        } else if (n.nodeType !== 3) n.remove();
      });
    };
    andar(tpl.content);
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
    $$('.dsf-enun').forEach((t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; });
  }

  // ------------------------------------------------------------------
  // Folha para escrever à mão
  // ------------------------------------------------------------------
  const folhas = new Map();
  let ro = null, io = null, pinchando = false;
  function pararFolhas() { if (ro) ro.disconnect(); if (io) io.disconnect(); ro = null; io = null; folhas.clear(); }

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
    f.W = W; f.H = H; f.dpr = dprPara(W, H);
    f.alocado = false;
    if (f.visivel) alocar(f);
  }
  function alocar(f) {
    if (!f.W) { const r = f.el.getBoundingClientRect(); f.W = Math.round(r.width); f.H = Math.round(r.height); f.dpr = dprPara(f.W, f.H); }
    if (!f.W) return;
    if (!f.alocado) {
      f.tinta.width = Math.round(f.W * f.dpr); f.tinta.height = Math.round(f.H * f.dpr);
      f.alocado = true; f.fundoPronto = false;
      desenharTinta(f);
    }
    if (!f.fundoPronto) desenharFundo(f);
  }
  function liberar(f) {
    if (!f.alocado && !f.fundoPronto) return;
    f.tinta.width = 1; f.tinta.height = 1; f.fundo.width = 1; f.fundo.height = 1;
    f.alocado = false; f.fundoPronto = false;
  }

  function aplicarZoom(novo, foco) {
    novo = Math.min(4, Math.max(1, Math.round(novo * 100) / 100));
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
    if (f.b.fundo) { renderizarPdf(f); return; }
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const m = f.b.modelo || 'lisa';
    const passo = W * 0.045;
    ctx.strokeStyle = '#DEDAEC'; ctx.lineWidth = 1; ctx.fillStyle = '#C3BEDA';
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
      const dpr = Math.min(f.dpr, 2);
      const vp = pg.getViewport({ scale: (f.W * dpr) / v1.width });
      const cv = f.fundo;
      if (!f.alocado) { f.fundoPronto = false; return; }
      cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      if (aviso) aviso.remove();
    } catch (e) {
      f.fundoPronto = false;
      if (aviso) aviso.textContent = e.message === 'sem-arquivo' ? 'PDF indisponível (sem internet?)' : 'Não deu para abrir este PDF';
    }
  }

  function desenharTinta(f) {
    if (!f.alocado) return;
    const dpr = f.dpr;
    const ctx = f.tinta.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, f.W, f.H);
    (f.b.tracos || []).forEach((t) => desenharTraco(ctx, t, f.W));
    (f.b.adesivos || []).forEach((a) => { ctx.globalAlpha = 1; ctx.font = (a.s * f.W) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(a.e, a.x * f.W, a.y * f.W); });
    ctx.globalAlpha = 1;
  }
  function desenharTraco(ctx, t, W) {
    const p = t.p;
    if (!p || !p.length) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = t.c; ctx.fillStyle = t.c;
    if (t.f === 'marca') {
      ctx.globalAlpha = 0.38;
      ctx.lineWidth = t.w * W;
      ctx.beginPath(); ctx.moveTo(p[0][0] * W, p[0][1] * W);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] * W, p[i][1] * W);
      if (p.length === 1) ctx.lineTo(p[0][0] * W + 0.1, p[0][1] * W);
      ctx.stroke(); ctx.globalAlpha = 1; return;
    }
    ctx.globalAlpha = 1;
    if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0][0] * W, p[0][1] * W, t.w * W * 0.6, 0, Math.PI * 2); ctx.fill(); return; }
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i];
      const pr = ((a[2] || 0.5) + (b[2] || 0.5)) / 2;
      ctx.lineWidth = t.w * W * (0.45 + pr * 1.1);
      ctx.beginPath();
      if (i > 1) { const z = p[i - 2]; ctx.moveTo(((z[0] + a[0]) / 2) * W, ((z[1] + a[1]) / 2) * W); ctx.quadraticCurveTo(a[0] * W, a[1] * W, ((a[0] + b[0]) / 2) * W, ((a[1] + b[1]) / 2) * W); }
      else { ctx.moveTo(a[0] * W, a[1] * W); ctx.lineTo(((a[0] + b[0]) / 2) * W, ((a[1] + b[1]) / 2) * W); }
      ctx.stroke();
    }
    const u = p[p.length - 1], v = p[p.length - 2];
    ctx.beginPath(); ctx.moveTo(((v[0] + u[0]) / 2) * W, ((v[1] + u[1]) / 2) * W); ctx.lineTo(u[0] * W, u[1] * W); ctx.stroke();
  }

  function ligarCaneta(f) {
    const cv = f.tinta;
    let rolando = null, pinca = null;
    const dedos = new Map();
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / f.W, (e.clientY - r.top) / f.W, e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5]; };
    const iniciarPinca = () => {
      const [a, b] = Array.from(dedos.values());
      if (f.traco) { f.traco = null; desenharTinta(f); }
      rolando = null;
      pinca = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: ui.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      pinchando = true;
    };
    cv.addEventListener('wheel', (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      aplicarZoom(ui.zoom * (e.deltaY < 0 ? 1.1 : 0.9), { f, x: e.clientX, y: e.clientY });
    }, { passive: false });
    cv.addEventListener('pointerdown', (e) => {
      if (ui.modo !== 'escrever') return;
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
      if (ui.ferr === 'adesivo') {
        const a = { e: ui.emoji, x: pt[0], y: pt[1], s: Math.round((0.09 / ui.zoom) * 1000) / 1000 };
        (f.b.adesivos = f.b.adesivos || []).push(a);
        desfazer.push({ bid: f.b.id, lista: 'adesivos', tipo: 'add', item: a }); refazer = [];
        desenharTinta(f); gravarDepois(editando);
        return;
      }
      if (ui.ferr === 'borracha') { f.traco = { borracha: true, id: e.pointerId }; apagarEm(f, pt); return; }
      const ehMarca = ui.ferr === 'marca';
      f.traco = { id: e.pointerId, t: { f: ehMarca ? 'marca' : 'caneta', c: ehMarca ? ui.corMarca : ui.corCaneta, w: ESP[ehMarca ? 'marca' : 'caneta'][ui.esp] || ESP.caneta[1], p: [pt.map((n) => Math.round(n * 10000) / 10000)] } };
      if (ehMarca) desenharTinta(f);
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
      if (tr.borracha) { evs.forEach((ev) => apagarEm(f, pos(ev))); return; }
      if (!f.alocado) return;
      const dpr = f.dpr;
      const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      evs.forEach((ev) => {
        const pt = pos(ev).map((n) => Math.round(n * 10000) / 10000);
        const ult = tr.t.p[tr.t.p.length - 1];
        if (Math.abs(pt[0] - ult[0]) + Math.abs(pt[1] - ult[1]) < 0.0012 / ui.zoom) return;
        tr.t.p.push(pt);
      });
      if (tr.t.f === 'marca') { desenharTinta(f); desenharTraco(ctx, tr.t, f.W); }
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
      f.traco = null;
      if (tr.borracha) { gravarDepois(editando); return; }
      (f.b.tracos = f.b.tracos || []).push(tr.t);
      desfazer.push({ bid: f.b.id, lista: 'tracos', tipo: 'add', item: tr.t }); refazer = [];
      desenharTinta(f);
      gravarDepois(editando);
    };
    cv.addEventListener('pointerup', fim);
    cv.addEventListener('pointercancel', fim);
  }
  function apagarEm(f, pt) {
    const raio = 0.018 / ui.zoom;
    let mudou = false;
    ['tracos', 'adesivos'].forEach((lista) => {
      const arr = f.b[lista] || [];
      for (let i = arr.length - 1; i >= 0; i--) {
        const it = arr[i];
        const perto = lista === 'tracos'
          ? it.p.some((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < raio + it.w / 2)
          : Math.hypot(it.x - pt[0], it.y - pt[1]) < it.s * 0.6;
        if (perto) { arr.splice(i, 1); desfazer.push({ bid: f.b.id, lista, tipo: 'del', item: it, idx: i }); mudou = true; }
      }
    });
    if (mudou) { refazer = []; desenharTinta(f); }
  }
  function aplicarOp(op, inverso) {
    const b = acharBloco(op.bid); if (!b) return;
    const arr = (b[op.lista] = b[op.lista] || []);
    const adicionar = (op.tipo === 'add') !== inverso;
    if (adicionar) { if (op.tipo === 'del') arr.splice(Math.min(op.idx, arr.length), 0, op.item); else arr.push(op.item); }
    else { const i = arr.indexOf(op.item); if (i >= 0) arr.splice(i, 1); }
    const f = folhas.get(op.bid); if (f) desenharTinta(f);
    gravarDepois(editando);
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
    h += '<div class="campo">Estampa<div class="seg" style="grid-auto-flow:column">' + ESTAMPAS.map((e) => '<button type="button" class="' + (c.estampa === e[0] ? 'on' : '') + '" data-c="rc-estampa" data-v="' + e[0] + '">' + e[1] + '</button>').join('') + '</div></div>';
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
    h += sec('Estudar e criar', [['flashcards', 'Flashcards', 'amarelo', '', 'flash'], ['quiz', 'Questionário', 'amarelo'], ['checklist', 'Checklist', 'rosa', '', 'check'], ['tabela', 'Tabela', 'rosa'], ['adesivo', 'Adesivos', 'rosa']]);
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
    'ferr': (el) => { if (el.dataset.v === 'adesivo' && ui.ferr === 'adesivo') { modalAdesivo(); return; } ui.ferr = el.dataset.v; guardarUi(); trocarBarra(); if (ui.ferr === 'adesivo' && !trocarBarra.avisouAdesivo) { trocarBarra.avisouAdesivo = true; C().toast('Toque na folha para colar. Toque de novo no botão para trocar o emoji.'); } },
    'cor': (el) => { if (ui.ferr === 'marca') ui.corMarca = el.dataset.v; else ui.corCaneta = el.dataset.v; guardarUi(); trocarBarra(); },
    'esp': (el) => { ui.esp = Number(el.dataset.v); guardarUi(); trocarBarra(); },
    'so-caneta': () => { ui.soCaneta = !ui.soCaneta; guardarUi(); const pb = $('#pg-blocos'); if (pb) pb.classList.toggle('so-caneta', ui.soCaneta); trocarBarra(); C().toast(ui.soCaneta ? 'Só a caneta escreve. Use o dedo para rolar.' : 'Dedo e caneta escrevem'); },
    'escolher-adesivo': () => modalAdesivo(),
    'usar-adesivo': (el) => { ui.emoji = el.dataset.v; ui.ferr = 'adesivo'; ui.modo = 'escrever'; guardarUi(); C().fecharModal(); rerenderPagina(); },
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
        (acharBloco(id) && acharBloco(id).t === 'folha' && !acharBloco(id).fundo ? '<div class="campo">Modelo da folha<div class="seg" style="grid-auto-flow:column">' + MODELOS.map((m) => '<button class="' + (acharBloco(id).modelo === m[0] ? 'on' : '') + '" data-c="bloco-modelo" data-id="' + id + '" data-v="' + m[0] + '">' + m[1] + '</button>').join('') + '</div></div>' : '') +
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
    'code-rodar': async (el) => {
      const b = acharBloco(el.dataset.id); if (!b) return;
      const out = document.querySelector('[data-saida="' + b.id + '"]');
      if (!RODA[b.lang || 'python']) { C().toast('Rodar só funciona com Python e JavaScript'); return; }
      el.disabled = true;
      if (out) { out.hidden = false; out.className = 'code-saida'; out.textContent = 'Rodando…'; }
      const r = await executar(b, (msg) => { if (out) out.textContent = msg; });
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
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-c]');
    if (!el) return;
    const fn = acoes[el.dataset.c];
    if (fn) { e.preventDefault(); fn(el); }
  });
  // formatação do texto (mantém a seleção)
  document.addEventListener('mousedown', (e) => { if (e.target.closest('[data-fmt]')) e.preventDefault(); });
  document.addEventListener('pointerdown', (e) => {
    const bl = e.target.closest('[data-bloco]'); if (bl) ui.blocoAtual = bl.dataset.bloco;
    const f = e.target.closest('[data-fmt]'); if (!f) return;
    e.preventDefault();
    const cmd = f.dataset.fmt;
    try {
      if (cmd === 'h3') { const atual = document.queryCommandValue('formatBlock'); document.execCommand('formatBlock', false, /h3/i.test(atual) ? 'div' : 'h3'); }
      else if (cmd === 'mark') document.execCommand('hiliteColor', false, '#FFE066');
      else if (cmd === 'code') { const sel = String(window.getSelection() || ''); document.execCommand('insertHTML', false, '<code>' + esc(sel || 'código') + '</code>&nbsp;'); }
      else document.execCommand(cmd, false, null);
    } catch (er) { /* */ }
    const ativo = document.activeElement && document.activeElement.closest('[data-txt]');
    if (ativo) { const b = acharBloco(ativo.dataset.txt); if (b) { b.html = limparHTML(ativo.innerHTML); gravarDepois(editando); } }
  });
  document.addEventListener('focusin', (e) => { const bl = e.target.closest && e.target.closest('[data-bloco]'); if (bl) ui.blocoAtual = bl.dataset.bloco; });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (!editando) {
      if (el.dataset.rc === 'emoji') { const v = Array.from(el.value || '').filter((ch) => /\p{Extended_Pictographic}|\p{Emoji_Presentation}/u.test(ch) || /[‍️]/.test(ch)).join('') || Array.from(el.value).pop(); if (v && rasc) { lerRasc(); rasc.emoji = Array.from(v).slice(0, 8).join(''); modalCapa(); } return; }
      if (el.dataset.rc === 'nome' && rasc) { rasc.nome = el.value; const pv = $('#capa-previa'); if (pv) { pv.innerHTML = capaHTML(Object.assign({}, rasc, { nome: rasc.nome || 'Nome do caderno' }), true); hidratarCapas(); } }
      return;
    }
    if (el.hasAttribute('data-adesivo-input')) { const v = el.value.trim(); if (v) { ui.emoji = Array.from(v).slice(0, 8).join(''); ui.ferr = 'adesivo'; guardarUi(); C().fecharModal(); rerenderPagina(); } return; }
    if (el.dataset.rc === 'emoji') return;
    if (el.matches('[data-pg-titulo]')) { editando.titulo = el.value.slice(0, 120); gravarDepois(editando); return; }
    if (el.dataset.txt) { const b = acharBloco(el.dataset.txt); if (b) { b.html = el.innerHTML; gravarDepois(editando); } return; }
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
    paraTeste: { paginas, folhas, ui, acoes, limparHTML }
  };
})();
