'use strict';
(function () {
  // ====================================================================
  // Configuração e utilidades
  // ====================================================================
  const CFG = window.ESTUDOS_CONFIG || {};
  const SYNC_ATIVO = !!(CFG.supabaseUrl && CFG.supabaseKey);
  const VERSAO = '1.9.0';
  const BASE_CHAVE = 'estudos:v1';

  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const diaKey = (d) => { d = new Date(d == null ? Date.now() : d); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const keyParaData = (k) => { const p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  const addDias = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
  const segunda = (date) => { const d = new Date(date); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
  const semanaKey = (ts) => diaKey(segunda(ts));
  const DIAS_CURTOS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
  const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function fmtDur(seg) {
    const m = Math.floor(Math.max(0, seg) / 60);
    const h = Math.floor(m / 60), mm = m % 60;
    if (h > 0) return mm ? h + 'h ' + mm + 'min' : h + 'h';
    return m + 'min';
  }
  function fmtRelogio(seg) {
    const s = Math.max(0, Math.floor(seg));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    return h ? h + ':' + pad(m) + ':' + pad(ss) : pad(m) + ':' + pad(ss);
  }
  const fmtHora = (ts) => { const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  const PALETA = [
    { nome: 'Roxo', cor: '#5B4BDB', claro: '#ECE9FF', escuro: '#3B2FA8' },
    { nome: 'Lilás', cor: '#8B7FEA', claro: '#EEEBFF', escuro: '#3B2FA8' },
    { nome: 'Verde', cor: '#138A6E', claro: '#DDF3EC', escuro: '#0E6B55' },
    { nome: 'Rosa', cor: '#C2417A', claro: '#FBE3ED', escuro: '#A3315F' },
    { nome: 'Laranja', cor: '#C9612A', claro: '#FCE9DD', escuro: '#8A3F14' },
    { nome: 'Azul', cor: '#2F6FB5', claro: '#E2EEFA', escuro: '#1F4F86' },
    { nome: 'Mostarda', cor: '#A86F14', claro: '#FBF0D9', escuro: '#6E4708' },
    { nome: 'Cinza', cor: '#5F5E5A', claro: '#EEEDE8', escuro: '#3F3E3A' }
  ];
  // ---------- tema claro / escuro ----------
  const temaEscuro = () => document.documentElement.getAttribute('data-tema-atual') === 'escuro';
  const misturar = (a, b, t) => { const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)); const A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t).toString(16).padStart(2, '0')).join(''); };
  const tonsEscuros = {};
  const tons = (cor) => {
    const p = PALETA.find((x) => x.cor === cor) || PALETA[0];
    if (!temaEscuro()) return p;
    return tonsEscuros[p.cor] || (tonsEscuros[p.cor] = Object.assign({}, p, { claro: misturar(p.cor, '#1D1A33', 0.74), escuro: misturar(p.cor, '#FFFFFF', 0.5) }));
  };
  function lerTema() { try { return localStorage.getItem('estudos:tema') || 'auto'; } catch (e) { return 'auto'; } }
  function aplicarTema() {
    const t = lerTema();
    const escuro = t === 'escuro' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.setAttribute('data-tema-atual', escuro ? 'escuro' : 'claro');
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', escuro ? '#121022' : '#5B4BDB');
  }
  aplicarTema();
  // botão de baixar com anel de progresso (baseado em Uiverse.io, por stepan_4398)
  let idAnel = 0;
  function botaoBaixar(acao, rotulo, extra) {
    const m = 'anel-' + (++idAnel);
    return '<button class="baixar-btn" type="button" data-' + (acao.indexOf('exp-') === 0 ? 'c' : 'a') + '="' + acao + '" aria-label="' + esc(rotulo) + '"' + (extra || '') + '>' +
      '<svg class="baixar-anel" viewBox="0 0 100 100" aria-hidden="true"><defs><mask id="' + m + '"><circle cx="50" cy="50" r="42" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="39.2 13.6" stroke-linecap="round"/></mask></defs>' +
      '<circle class="baixar-trilha" cx="50" cy="50" r="42" stroke-dasharray="39.2 13.6" stroke-linecap="round"/><circle class="baixar-enche" cx="50" cy="50" r="42" mask="url(#' + m + ')"/></svg>' +
      '<svg class="baixar-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg></button>';
  }
  function progressoBaixar(btn, v) {
    if (!btn) return; const c = btn.querySelector('.baixar-enche'); if (!c) return;
    btn.classList.add('ativo'); c.style.strokeDashoffset = String(264 * (1 - Math.max(0, Math.min(1, v))));
  }
  // instalar o app (PWA)
  let pedidoInstalar = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pedidoInstalar = e; if (S && rota() === 'ajustes') render(); });
  window.addEventListener('appinstalled', () => { pedidoInstalar = null; toast('App instalado!'); if (S && rota() === 'ajustes') render(); });
  const appInstalado = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const ehIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // botão sol/lua (baseado em Uiverse.io, por metanef)
  const SOL = '<svg class="ic-sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const LUA = '<svg class="ic-lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  const botaoTema = () => '<label class="tema-sw"><input type="checkbox" class="tema-chk" role="switch" data-input="tema-sw" aria-label="Modo escuro"' + (temaEscuro() ? ' checked' : '') + '><span class="tema-trilho">' + SOL + LUA + '</span></label>';
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (lerTema() === 'auto') { aplicarTema(); if (typeof render === 'function' && S) render(); } }); } catch (e) { /* navegador antigo */ }

  const svg = (inner, w) => '<svg viewBox="0 0 24 24" ' + (w ? 'width="' + w + '" height="' + w + '" ' : '') + 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  // animação de carregamento .giro baseada em Uiverse.io, por Fernando-sv
  const CORACAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.4,4C14.6,4,13,4.9,12,6.3C11,4.9,9.4,4,7.6,4C4.5,4,2,6.5,2,9.6C2,14,12,22,12,22s10-8,10-12.4C22,6.5,19.5,4,16.4,4z"/></svg>'; // coração baseado em Uiverse.io, por andrew-demchenk0
  const LINHAS_MENU = '<span class="gaveta-linhas" aria-hidden="true"><span class="gl gl-1"></span><span class="gl gl-2"></span></span>'; // menu lateral baseado em Uiverse.io, por santhosh_2608
  let ultimoPP = 0; // para a animação do play/pause (baseada em Uiverse.io, por catraco)
  // caixa de marcar animada (baseada em Uiverse.io, por andrew-manzyk); interruptor .sw baseado em Uiverse.io, por RaspberryBee
  const CK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="1.5" width="21" height="21" rx="5" ry="5" stroke-width="3"></rect><polyline points="7 10 12 16 22 2" stroke-width="4"></polyline></g></svg>';
  const I = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    recolher: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M16 10l-2 2 2 2"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    caderno: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12 8h4M12 12h4"/>',
    stats: '<path d="M6 20V12M12 20V5M18 20v-9"/>',
    trofeu: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 21h8M9 17h6"/>',
    play: '<path transform="translate(6.2 3) scale(0.0352)" d="M73 39c-14.8-9.1-33.4-9.4-48.5-.9S0 62.6 0 80V432c0 17.4 9.4 33.4 24.5 41.9s33.7 8.1 48.5-.9L361 297c14.3-8.7 23-24.2 23-41s-8.7-32.2-23-41L73 39z" fill="currentColor" stroke="none"/>',
    pause: '<path transform="translate(6.4 3) scale(0.0352)" d="M48 64C21.5 64 0 85.5 0 112V400c0 26.5 21.5 48 48 48H80c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H48zm192 0c-26.5 0-48 21.5-48 48V400c0 26.5 21.5 48 48 48h32c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H240z" fill="currentColor" stroke="none"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chevR: '<path d="M9 5l7 7-7 7"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    flame: '<path d="M12 3c1 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
    star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    check: '<path d="M5 13l4 4L19 7"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    amigos: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
    skip: '<path d="M5 5l9 7-9 7zM18 5v14"/>',
    clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>',
    broto: '<circle cx="12" cy="14.5" r="6.5"/><path d="M12 14.5v-3M12 14.5l2.4 1.5M12 8V6.8M12 6.8C12 4.6 10.6 3.4 8.4 3c-.1 2.2 1.3 3.5 3.6 3.8zM12 6.8c.1-2.3 1.6-3.6 4-3.9.1 2.3-1.5 3.7-4 3.9z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    tomate: '<circle cx="12" cy="13" r="8"/><path d="M12 5V3M9 5.5c1 1 5 1 6 0"/>',
    livro: '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 19V5"/>',
    bussola: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    raio: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>'
  };

  // ====================================================================
  // Estado
  // ====================================================================
  function estadoInicial() {
    const c1 = uid(), c2 = uid(), c3 = uid();
    return {
      versao: 1,
      atualizadoEm: 0,
      perfil: { nome: '' },
      categorias: [
        { id: c1, nome: 'Faculdade', cor: '#5B4BDB', metaSemanalMin: 300, assuntos: [{ id: uid(), nome: 'TCC' }, { id: uid(), nome: 'Estágio' }] },
        { id: c2, nome: 'Férias', cor: '#138A6E', metaSemanalMin: 240, assuntos: [{ id: uid(), nome: 'Projeto de férias' }] },
        { id: c3, nome: 'Hobby', cor: '#C2417A', metaSemanalMin: 0, assuntos: [{ id: uid(), nome: 'Desenho' }] }
      ],
      sessoes: [],
      tarefas: [],
      removidos: [],
      cadernos: [],
      xpExtra: [],
      prazos: [],
      habitos: [],
      metas: { diariaMin: 180 },
      config: { pomodoro: { foco: 25, pausa: 5, longa: 15, ciclos: 4 }, lembrete: { ativo: false, hora: '20:00' }, telaLigada: true, alarme: true },
      atual: null,
      pendente: null,
      avisos: { lembrete: '', localFechado: false, prazos: {}, resumoFechado: '' },
      conquistasVistas: []
    };
  }

  function normalizar(s) {
    const base = estadoInicial();
    s = s || {};
    const r = Object.assign({}, base, s);
    r.perfil = Object.assign({}, base.perfil, s.perfil);
    r.metas = Object.assign({}, base.metas, s.metas);
    r.config = Object.assign({}, base.config, s.config);
    r.config.pomodoro = Object.assign({}, base.config.pomodoro, (s.config || {}).pomodoro);
    r.config.lembrete = Object.assign({}, base.config.lembrete, (s.config || {}).lembrete);
    r.config.lembretePrazo = Object.assign({ ativo: false, hora: '09:00' }, (s.config || {}).lembretePrazo);
    r.config.lembreteHabito = Object.assign({ ativo: false, hora: '21:00' }, (s.config || {}).lembreteHabito);
    r.avisos = Object.assign({}, base.avisos, s.avisos);
    ['sessoes', 'tarefas', 'removidos', 'conquistasVistas', 'cadernos', 'xpExtra', 'prazos', 'habitos'].forEach((k) => { if (!Array.isArray(r[k])) r[k] = []; });
    if (!Array.isArray(r.categorias)) r.categorias = base.categorias;
    return r;
  }

  let chave = BASE_CHAVE;
  let S = null;

  function carregar() {
    try { const t = localStorage.getItem(chave); if (t) return normalizar(JSON.parse(t)); } catch (e) { /* armazenamento indisponível */ }
    return estadoInicial();
  }
  function gravarLocal() {
    try { localStorage.setItem(chave, JSON.stringify(S)); } catch (e) { /* cheio ou bloqueado */ }
  }
  function salvar() {
    S.atualizadoEm = Date.now();
    gravarLocal();
    Sync.agendar();
  }

  // Junta dois estados (de aparelhos diferentes) sem perder sessões nem tarefas.
  function mesclar(a, b) {
    a = normalizar(a); b = normalizar(b);
    const novo = (b.atualizadoEm || 0) > (a.atualizadoEm || 0) ? b : a;
    const velho = novo === a ? b : a;
    const removidos = Array.from(new Set([].concat(a.removidos, b.removidos))).slice(-2000);
    const fora = new Set(removidos);
    const unir = (k) => {
      const mapa = new Map();
      velho[k].forEach((x) => mapa.set(x.id, x));
      novo[k].forEach((x) => mapa.set(x.id, x));
      return Array.from(mapa.values()).filter((x) => !fora.has(x.id));
    };
    const r = JSON.parse(JSON.stringify(novo));
    r.sessoes = unir('sessoes').sort((x, y) => x.inicio - y.inicio);
    // tarefas: em cada uma vale a mudança mais recente (marcar feita, agendar, desagendar), venha do aparelho que vier
    const mt = new Map();
    velho.tarefas.forEach((x) => mt.set(x.id, x));
    novo.tarefas.forEach((x) => { const v = mt.get(x.id); if (!v || (x.atualizadoEm || 0) >= (v.atualizadoEm || 0)) mt.set(x.id, x); });
    r.tarefas = Array.from(mt.values()).filter((x) => !fora.has(x.id));
    r.xpExtra = unir('xpExtra');
    const mpz = new Map(); [].concat(a.prazos, b.prazos).forEach((x) => { const v = mpz.get(x.id); if (!v || (x.atualizadoEm || 0) >= (v.atualizadoEm || 0)) mpz.set(x.id, x); }); r.prazos = Array.from(mpz.values()).filter((x) => !fora.has(x.id));
    const mhb = new Map(); [].concat(a.habitos, b.habitos).forEach((x) => { const v = mhb.get(x.id); if (!v || (x.atualizadoEm || 0) >= (v.atualizadoEm || 0)) mhb.set(x.id, x); }); r.habitos = Array.from(mhb.values()).filter((x) => !fora.has(x.id)).sort((x, y) => (x.criadoEm || 0) - (y.criadoEm || 0));
    const mp = new Map(); [].concat(a.planos || [], b.planos || []).forEach((x) => mp.set(x.base, x)); r.planos = Array.from(mp.values());
    const mapaC = new Map();
    [].concat(a.cadernos, b.cadernos).forEach((c) => { const x = mapaC.get(c.id); if (!x || (c.atualizadoEm || 0) > (x.atualizadoEm || 0)) mapaC.set(c.id, c); });
    r.cadernos = Array.from(mapaC.values()).sort((x, y) => (x.criadoEm || 0) - (y.criadoEm || 0));
    r.removidos = removidos;
    r.conquistasVistas = Array.from(new Set([].concat(a.conquistasVistas, b.conquistasVistas)));
    r.atualizadoEm = Math.max(a.atualizadoEm || 0, b.atualizadoEm || 0);
    return r;
  }

  // ====================================================================
  // Consultas
  // ====================================================================
  const ehData = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  // tarefas de plano sem datas: aAgendar marca que vieram desse tipo de plano; sem data, estão esperando ser agendadas
  const semAgenda = (t) => !!t.aAgendar && !ehData(t.data);
  const ordemPlano = (a, b) => ((a.semana == null ? 1e6 : a.semana) - (b.semana == null ? 1e6 : b.semana)) || ((a.sessao == null ? 1e6 : a.sessao) - (b.sessao == null ? 1e6 : b.sessao)) || ((a.ordem || 0) - (b.ordem || 0));
  function planoDaTarefa(t) {
    let achou = null;
    (S.planos || []).forEach((p) => { if (t.id.indexOf(p.base) === 0 && (!achou || p.base.length > achou.base.length)) achou = p; });
    return achou;
  }
  function acharAssunto(id) {
    for (const c of S.categorias) {
      const a = c.assuntos.find((x) => x.id === id);
      if (a) return { assunto: a, cat: c };
    }
    return null;
  }
  function corSessao(s) {
    const c = S.categorias.find((x) => x.id === s.categoriaId);
    return c ? c.cor : (s.cor || '#5F5E5A');
  }
  function nomeCatSessao(s) {
    const c = S.categorias.find((x) => x.id === s.categoriaId);
    return c ? c.nome : (s.categoriaNome || 'Sem categoria');
  }
  function nomeAssuntoSessao(s) {
    const a = acharAssunto(s.assuntoId);
    return a ? a.assunto.nome : (s.assuntoNome || 'Assunto removido');
  }

  function sessoesEntre(ini, fim) {
    return S.sessoes.filter((s) => s.inicio >= ini && s.inicio < fim);
  }
  function somaSeg(lista) { return lista.reduce((t, s) => t + (s.duracaoSeg || 0), 0); }

  // inclui a sessão em andamento (ao vivo)
  function vivoSeg(filtro) {
    if (!S.atual) return 0;
    if (filtro && !filtro(S.atual)) return 0;
    return estudadoAgora(Date.now());
  }
  function totalDiaSeg(key, comVivo) {
    const ini = keyParaData(key).getTime(), fim = addDias(keyParaData(key), 1).getTime();
    let t = somaSeg(sessoesEntre(ini, fim));
    if (comVivo && S.atual && diaKey(S.atual.inicio) === key) t += vivoSeg();
    return t;
  }
  function totalAssuntoDia(assuntoId, key) {
    const ini = keyParaData(key).getTime(), fim = addDias(keyParaData(key), 1).getTime();
    let t = somaSeg(sessoesEntre(ini, fim).filter((s) => s.assuntoId === assuntoId));
    if (S.atual && S.atual.assuntoId === assuntoId && diaKey(S.atual.inicio) === key) t += vivoSeg();
    return t;
  }
  function totalCatSemana(catId, segundaData) {
    const ini = segundaData.getTime(), fim = addDias(segundaData, 7).getTime();
    let t = somaSeg(sessoesEntre(ini, fim).filter((s) => s.categoriaId === catId));
    if (S.atual && S.atual.categoriaId === catId && S.atual.inicio >= ini && S.atual.inicio < fim) t += vivoSeg();
    return t;
  }

  // meta do dia: a mesma todos os dias, ou uma para cada dia da semana (segunda = 0)
  function metaMin(key) {
    const m = S.metas;
    if (Array.isArray(m.porDia) && m.porDia.length === 7) return m.porDia[(keyParaData(key).getDay() + 6) % 7] || 0;
    return m.diariaMin || 0;
  }
  const metaSeg = (key) => metaMin(key) * 60;

  function diasEstudados() {
    const set = new Set();
    const porDia = {};
    S.sessoes.forEach((s) => { const k = diaKey(s.inicio); porDia[k] = (porDia[k] || 0) + s.duracaoSeg; });
    Object.keys(porDia).forEach((k) => { if (porDia[k] >= 60) set.add(k); });
    return set;
  }
  function sequenciaAtual() {
    const set = diasEstudados();
    let d = new Date();
    if (!set.has(diaKey(d))) d = addDias(d, -1);
    let n = 0;
    while (set.has(diaKey(d))) { n++; d = addDias(d, -1); }
    return n;
  }
  function maiorSequencia(set, de, ate) {
    const dias = Array.from(set).filter((k) => (!de || k >= de) && (!ate || k <= ate)).sort();
    let melhor = 0, atual = 0, ant = null;
    dias.forEach((k) => {
      if (ant && diaKey(addDias(keyParaData(ant), 1)) === k) atual++; else atual = 1;
      melhor = Math.max(melhor, atual); ant = k;
    });
    return melhor;
  }

  // ====================================================================
  // XP, níveis e conquistas
  // ====================================================================
  const XP_POMODORO = 5, XP_META_DIA = 20, XP_META_SEMANA = 50;
  const TITULOS = ['Semente', 'Broto', 'Muda', 'Folhagem', 'Flor', 'Árvore jovem', 'Árvore', 'Bosque', 'Floresta', 'Floresta antiga', 'Floresta lendária'];

  function xpSessao(s) { return Math.floor((s.duracaoSeg || 0) / 60) + XP_POMODORO * (s.pomodoros || 0); }

  function resumoXP() {
    let xp = 0;
    const porDia = {}, porSemCat = {};
    S.sessoes.forEach((s) => {
      xp += xpSessao(s);
      const d = diaKey(s.inicio);
      porDia[d] = (porDia[d] || 0) + s.duracaoSeg;
      const k = semanaKey(s.inicio) + '|' + s.categoriaId;
      porSemCat[k] = (porSemCat[k] || 0) + s.duracaoSeg;
    });
    let diasMeta = 0, semanasMeta = 0;
    Object.keys(porDia).forEach((d) => { const meta = metaSeg(d); if (meta > 0 && porDia[d] >= meta) { diasMeta++; xp += XP_META_DIA; } });
    Object.keys(porSemCat).forEach((k) => {
      const cat = S.categorias.find((c) => c.id === k.split('|')[1]);
      if (cat && cat.metaSemanalMin > 0 && porSemCat[k] >= cat.metaSemanalMin * 60) { semanasMeta++; xp += XP_META_SEMANA; }
    });
    (S.xpExtra || []).forEach((x) => { xp += x.xp || 0; });
    return { xp, diasMeta, semanasMeta, porDia };
  }
  const xpParaSubir = (n) => 100 + 50 * (n - 1);
  function nivelDe(xp) {
    let n = 1, resto = xp;
    while (resto >= xpParaSubir(n)) { resto -= xpParaSubir(n); n++; }
    return { nivel: n, atual: resto, prox: xpParaSubir(n), titulo: TITULOS[Math.min(n - 1, TITULOS.length - 1)], proxTitulo: TITULOS[Math.min(n, TITULOS.length - 1)] };
  }

  const CONQUISTAS = [
    { id: 'primeira', nome: 'Primeira sessão', desc: 'Concluir uma sessão', ic: 'play', cor: 'roxo', ok: (c) => c.sessoes >= 1 },
    { id: 'meta1', nome: '1ª meta batida', desc: 'Bater a meta do dia', ic: 'check', cor: 'verde', ok: (c) => c.diasMeta >= 1 },
    { id: 'seq5', nome: '5 dias seguidos', desc: 'Estudar 5 dias sem pular', ic: 'flame', cor: 'amarelo', ok: (c) => c.seqMax >= 5 },
    { id: 'pomo10', nome: '10 pomodoros', desc: 'Completar 10 pomodoros', ic: 'tomate', cor: 'rosa', ok: (c) => c.pomodoros >= 10 },
    { id: 'h10', nome: '10 horas', desc: '10 horas no total', ic: 'clock', cor: 'roxo', ok: (c) => c.horas >= 10 },
    { id: 'diario10', nome: 'Diário em dia', desc: '10 anotações no diário', ic: 'livro', cor: 'verde', ok: (c) => c.notas >= 10 },
    { id: 'metasem', nome: 'Semana cheia', desc: 'Bater a meta semanal de uma categoria', ic: 'star', cor: 'amarelo', ok: (c) => c.semanasMeta >= 1 },
    { id: 'explorar', nome: 'Exploração', desc: '3 categorias na mesma semana', ic: 'bussola', cor: 'rosa', ok: (c) => c.catsSemana >= 3 },
    { id: 'maratona', nome: 'Maratona', desc: '4 horas num só dia', ic: 'raio', cor: 'amarelo', ok: (c) => c.maxDia >= 4 * 3600 },
    { id: 'cedo', nome: 'Começo cedo', desc: 'Estudar antes das 7h', ic: 'sun', cor: 'amarelo', ok: (c) => c.cedo },
    { id: 'coruja', nome: 'Coruja', desc: 'Estudar depois das 23h', ic: 'moon', cor: 'roxo', ok: (c) => c.tarde },
    { id: 'h50', nome: '50 horas', desc: '50 horas no total', ic: 'clock', cor: 'verde', ok: (c) => c.horas >= 50 },
    { id: 'seq30', nome: '30 dias seguidos', desc: 'Um mês sem pular', ic: 'flame', cor: 'rosa', ok: (c) => c.seqMax >= 30 },
    { id: 'pomo100', nome: '100 pomodoros', desc: 'Completar 100 pomodoros', ic: 'tomate', cor: 'roxo', ok: (c) => c.pomodoros >= 100 },
    { id: 'h100', nome: '100 horas', desc: '100 horas no total', ic: 'trofeu', cor: 'amarelo', ok: (c) => c.horas >= 100 }
  ];
  const COR_MEDALHA = {
    roxo: ['#ECE9FF', '#4A3CC9'], verde: ['#DDF3EC', '#0E6B55'], amarelo: ['#FFF1DC', '#B36A00'], rosa: ['#FBE3ED', '#A3315F']
  };
  function contextoConquistas() {
    const r = resumoXP();
    const catsPorSemana = {};
    let cedo = false, tarde = false;
    S.sessoes.forEach((s) => {
      const k = semanaKey(s.inicio);
      (catsPorSemana[k] = catsPorSemana[k] || new Set()).add(s.categoriaId);
      const h = new Date(s.inicio).getHours();
      if (h < 7 && h >= 4) cedo = true;
      if (h >= 23 || h < 3) tarde = true;
    });
    return {
      sessoes: S.sessoes.length,
      diasMeta: r.diasMeta,
      semanasMeta: r.semanasMeta,
      seqMax: maiorSequencia(diasEstudados()),
      pomodoros: S.sessoes.reduce((t, s) => t + (s.pomodoros || 0), 0),
      horas: somaSeg(S.sessoes) / 3600,
      notas: S.sessoes.filter((s) => (s.nota || '').trim()).length,
      catsSemana: Math.max(0, ...Object.values(catsPorSemana).map((x) => x.size)),
      maxDia: Math.max(0, ...Object.values(r.porDia)),
      cedo, tarde
    };
  }
  function conquistasObtidas() {
    const c = contextoConquistas();
    return CONQUISTAS.filter((q) => q.ok(c)).map((q) => q.id);
  }

  // ====================================================================
  // Timer (cronômetro e pomodoro)
  // ====================================================================
  const faseDur = (fase) => {
    const p = S.config.pomodoro;
    return 60 * (fase === 'foco' ? p.foco : fase === 'longa' ? p.longa : p.pausa);
  };
  function faseDecorrida(now) {
    const a = S.atual;
    return a.faseAcum + (a.rodando && a.faseInicio ? (now - a.faseInicio) / 1000 : 0);
  }
  function estudadoAgora(now) {
    const a = S.atual;
    if (!a) return 0;
    let t = a.estudadoSeg;
    if (a.fase === 'foco' || a.fase === 'livre') {
      let f = faseDecorrida(now);
      if (a.fase === 'foco') f = Math.min(f, faseDur('foco'));
      t += f;
    }
    return t;
  }
  // processa as trocas de fase do pomodoro; devolve a última troca (ou null)
  // no fim de cada fase o pomodoro para e espera você escolher o que fazer
  function avancarPomodoro(now) {
    const a = S.atual;
    if (!a || a.modo !== 'pomodoro' || !a.rodando) return null;
    const dur = faseDur(a.fase);
    if (faseDecorrida(now) < dur) return null;
    const fimFase = a.faseInicio + (dur - a.faseAcum) * 1000;
    const acabou = a.fase;
    if (a.fase === 'foco') {
      a.estudadoSeg += dur;
      a.pomodoros += 1;
      a.fase = a.pomodoros % S.config.pomodoro.ciclos === 0 ? 'longa' : 'pausa';
    } else {
      a.fase = 'foco';
    }
    a.faseAcum = 0; a.faseInicio = null; a.rodando = false;
    a.aguardando = { acabou, quando: fimFase };
    salvar();
    return { acabou, fase: a.fase, quando: fimFase };
  }
  function comecarFase(fase) {
    const a = S.atual; if (!a) return;
    a.fase = fase; a.faseAcum = 0; a.faseInicio = Date.now(); a.rodando = true; a.aguardando = null;
    Alarme.parar();
    salvar();
    pedirTelaLigada();
  }

  function iniciarSessao(assuntoId, modo) {
    const info = acharAssunto(assuntoId);
    if (!info) return;
    const now = Date.now();
    S.atual = {
      assuntoId, categoriaId: info.cat.id, modo: modo || 'livre', inicio: now,
      fase: modo === 'pomodoro' ? 'foco' : 'livre', faseInicio: now, faseAcum: 0,
      estudadoSeg: 0, pomodoros: 0, rodando: true
    };
    salvar();
    desbloquearAudio();
    pedirTelaLigada();
  }
  function pausarRetomar() {
    const a = S.atual; if (!a) return;
    if (a.aguardando) { comecarFase(a.fase); return; }
    const now = Date.now();
    avancarPomodoro(now);
    if (a.rodando) { a.faseAcum = faseDecorrida(now); a.faseInicio = null; a.rodando = false; }
    else { a.faseInicio = now; a.rodando = true; }
    salvar();
  }
  function trocarModo(modo) {
    const a = S.atual; if (!a || a.modo === modo) return;
    const now = Date.now();
    avancarPomodoro(now);
    a.estudadoSeg = estudadoAgora(now);
    a.modo = modo; a.aguardando = null; Alarme.parar();
    a.fase = modo === 'pomodoro' ? 'foco' : 'livre';
    a.faseAcum = 0;
    a.faseInicio = a.rodando ? now : null;
    salvar();
  }
  function pularFase() {
    const a = S.atual; if (!a || a.modo !== 'pomodoro') return;
    const now = Date.now();
    a.aguardando = null; Alarme.parar();
    if (a.fase === 'foco') {
      a.estudadoSeg += Math.min(faseDecorrida(now), faseDur('foco'));
      a.fase = 'pausa';
    } else {
      a.fase = 'foco';
    }
    a.faseAcum = 0; a.faseInicio = a.rodando ? now : null;
    salvar();
  }
  function encerrarSessao() {
    const a = S.atual; if (!a) return;
    const now = Date.now();
    avancarPomodoro(now);
    const dur = Math.round(estudadoAgora(now));
    const info = acharAssunto(a.assuntoId);
    S.pendente = {
      id: uid(), assuntoId: a.assuntoId, categoriaId: a.categoriaId,
      assuntoNome: info ? info.assunto.nome : '', categoriaNome: info ? info.cat.nome : '', cor: info ? info.cat.cor : '',
      inicio: a.inicio, fim: now, duracaoSeg: dur, modo: a.modo, pomodoros: a.pomodoros, nota: '', foco: '', tarefaId: a.tarefaId || ''
    };
    S.atual = null;
    Alarme.parar();
    salvar();
    soltarTelaLigada();
  }

  // som, vibração e notificação nas trocas de fase
  let audioCtx = null;
  function desbloquearAudio() {
    try { Alarme.preparar(); } catch (e) { /* */ }
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch (e) { audioCtx = null; }
  }
  function tocar(vezes) {
    try {
      if (!audioCtx) return;
      for (let i = 0; i < vezes; i++) {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        const t0 = audioCtx.currentTime + i * 0.35;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(t0); o.stop(t0 + 0.3);
      }
    } catch (e) { /* sem som */ }
  }
  function notificar(titulo, corpo) {
    try {
      if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready.then((r) => r.showNotification(titulo, { body: corpo, icon: 'icons/icon-192.png' }));
        } else {
          new Notification(titulo, { body: corpo, icon: 'icons/icon-192.png' });
        }
      }
    } catch (e) { /* sem notificação */ }
  }
  // alarme: usa um elemento de áudio (toca mesmo com o iPhone no modo silencioso, se o volume estiver alto)
  const Alarme = {
    el: null, tocando: false, t: null,
    criarWav() {
      const sr = 22050, dur = 1.5, n = Math.floor(sr * dur);
      const buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const str = (o, x) => { for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i)); };
      str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true);
      v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
      const bips = [[0, 0.16, 988], [0.22, 0.38, 1319], [0.44, 0.6, 1568], [0.75, 0.91, 988], [0.97, 1.13, 1319]];
      for (let i = 0; i < n; i++) {
        const t = i / sr; let x = 0;
        for (const b of bips) if (t >= b[0] && t < b[1]) { const env = Math.min(1, (t - b[0]) / 0.008, (b[1] - t) / 0.02); x = (Math.sin(2 * Math.PI * b[2] * t) + 0.3 * Math.sin(4 * Math.PI * b[2] * t)) * 0.62 * env; }
        v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true);
      }
      return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
    },
    preparar() {
      if (this.el) return;
      try {
        this.el = new Audio(this.criarWav());
        this.el.loop = true; this.el.preload = 'auto';
        this.el.muted = true;
        const pr = this.el.play();
        const fim = () => { if (!this.tocando) { this.el.pause(); this.el.currentTime = 0; } this.el.muted = false; };
        if (pr && pr.then) pr.then(fim).catch(fim); else fim();
      } catch (e) { this.el = null; }
    },
    tocar(seg) {
      if (S.config.alarme === false) return;
      this.preparar();
      this.tocando = true;
      try {
        if (this.el) { this.el.muted = false; this.el.currentTime = 0; const pr = this.el.play(); if (pr && pr.catch) pr.catch(() => tocar(4)); }
        else tocar(4);
      } catch (e) { tocar(4); }
      try { if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 500]); } catch (e) { /* */ }
      clearTimeout(this.t);
      this.t = setTimeout(() => this.parar(), (seg || 45) * 1000);
    },
    parar() {
      this.tocando = false; clearTimeout(this.t);
      try { if (this.el) { this.el.pause(); this.el.currentTime = 0; } } catch (e) { /* */ }
    }
  };

  function avisarTroca(t) {
    const atraso = Date.now() - t.quando;
    const msg = t.acabou === 'foco' ? 'Pomodoro concluído! O tempo está parado: abra o app para iniciar o intervalo.' : 'Fim do intervalo. Abra o app para começar o próximo pomodoro.';
    Alarme.tocar(atraso > 60000 ? 6 : 45);
    notificar('Pomodoro', msg);
    if (rota() !== 'timer') modalFimPomodoro();
  }

  function htmlFimPomodoro(escuro) {
    const a = S.atual; if (!a || !a.aguardando) return '';
    const acabouFoco = a.aguardando.acabou === 'foco';
    const atrasado = Date.now() - a.aguardando.quando > 60000;
    const durPausa = Math.round(faseDur(a.fase === 'foco' ? 'pausa' : a.fase) / 60);
    const sec = escuro ? 'btn bloco contorno" style="color:#fff;border-color:var(--noite-3)' : 'btn bloco claro';
    let h = '<div class="col" style="align-items:center;text-align:center;gap:6px"><div class="logo" style="width:64px;height:64px;border-radius:20px">' + svg(acabouFoco ? I.tomate : I.clock, 32) + '</div>' +
      '<div class="display" style="font-size:22px">' + (acabouFoco ? 'Pomodoro concluído!' : 'Fim do intervalo') + '</div>' +
      '<div class="small" style="' + (escuro ? 'color:var(--noite-texto)' : 'color:var(--ink-2)') + '">' + (acabouFoco ? a.pomodoros + (a.pomodoros === 1 ? ' pomodoro' : ' pomodoros') + ' nesta sessão' : 'Pronta para mais um?') + (atrasado ? ' · acabou às ' + fmtHora(a.aguardando.quando) : '') + '</div></div>';
    if (acabouFoco) {
      h += '<button class="btn amarelo bloco" data-a="pomo-intervalo">' + svg(I.play, 16) + 'Iniciar intervalo (' + durPausa + ' min' + (a.fase === 'longa' ? ', pausa longa' : '') + ')</button>' +
        '<button class="' + sec + '" data-a="pomo-foco">' + svg(I.skip, 16) + 'Pular intervalo e começar outro pomodoro</button>';
    } else {
      h += '<button class="btn amarelo bloco" data-a="pomo-foco">' + svg(I.play, 16) + 'Começar próximo pomodoro (' + S.config.pomodoro.foco + ' min)</button>' +
        '<button class="' + sec + '" data-a="pomo-mais">Mais ' + S.config.pomodoro.pausa + ' min de intervalo</button>';
    }
    h += '<button class="link" style="align-self:center;' + (escuro ? 'color:var(--noite-texto)' : '') + '" data-a="encerrar">Encerrar sessão</button>';
    return h;
  }
  function modalFimPomodoro() {
    if (!S.atual || !S.atual.aguardando) return;
    if ($('#modal-root [data-fim-pomodoro]')) return;
    abrirModal('<div data-fim-pomodoro class="col" style="gap:10px">' + htmlFimPomodoro(false) + '</div>');
  }

  // manter a tela ligada durante a sessão
  let wakeLock = null;
  async function pedirTelaLigada() {
    if (!S.config.telaLigada || !S.atual) return;
    try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) { wakeLock = null; }
  }
  function soltarTelaLigada() { try { if (wakeLock) wakeLock.release(); } catch (e) { /* */ } wakeLock = null; }

  // ====================================================================
  // Interface: base
  // ====================================================================
  const view = () => $('#view');
  let ui = { statsAba: 'semana', statsDia: null, statsSemana: 0, statsMes: 0, plannerDia: null, plannerSemana: 0, loginAba: 'entrar', loginErro: '', loginInfo: '', carregando: false };

  // desfazer (opcional): mostra o botão "Desfazer" no aviso, que fica 5 segundos na tela
  function toast(msg, desfazer) {
    const t = $('#toast');
    t.textContent = msg;
    toast._desfazer = desfazer || null;
    if (desfazer) t.insertAdjacentHTML('beforeend', '<button type="button" class="toast-acao" data-a="toast-desfazer">Desfazer</button>');
    t.classList.toggle('com-acao', !!desfazer);
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { t.classList.remove('on', 'com-acao'); toast._desfazer = null; }, desfazer ? 5000 : 2600);
  }
  // tarefa apagada: some da tela na hora, mas só sai de verdade (e vai para a sincronização) quando o "Desfazer" acaba
  const APAGANDO = new Map();
  function apagarTarefaDeVez(id) {
    clearTimeout(APAGANDO.get(id)); APAGANDO.delete(id);
    if (!S.tarefas.some((t) => t.id === id)) return;
    S.tarefas = S.tarefas.filter((t) => t.id !== id); S.removidos.push(id); salvar();
  }
  const apagarPendentes = () => Array.from(APAGANDO.keys()).forEach(apagarTarefaDeVez);
  window.addEventListener('pagehide', apagarPendentes);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') apagarPendentes(); });

  const ROTAS = ['inicio', 'timer', 'encerrar', 'planner', 'cadernos', 'stats', 'conquistas', 'ajustes', 'amigos', 'prazos', 'semana', 'agendar'];
  function rota() {
    const r = (location.hash || '#inicio').slice(1).split('?')[0];
    if (/^(caderno|pagina)-/.test(r)) return 'cadernos';
    return ROTAS.includes(r) ? r : 'inicio';
  }
  function rotaParam() {
    const r = (location.hash || '').slice(1).split('?')[0];
    return /^(caderno|pagina)-/.test(r) ? r : '';
  }
  function ir(r) { if (location.hash === '#' + r) render(); else location.hash = '#' + r; }

  function renderNav(r) {
    const nav = $('#nav');
    const escondida = r === 'timer' || r === 'encerrar' || r === 'login';
    nav.classList.toggle('hidden', escondida);
    nav.classList.toggle('esconde-celular', r === 'cadernos' && rotaParam().indexOf('pagina-') === 0);
    const flut = $('#gaveta-flut'); if (flut) flut.hidden = escondida;
    if (escondida) { nav.innerHTML = ''; return; }
    // o menu é montado uma vez só; nas outras vezes só troca a aba ativa, para o fundo poder deslizar
    if (!nav.querySelector('.nav-ind')) {
      const itens = [['inicio', 'Início', I.home], ['planner', 'Planner', I.cal], ['cadernos', 'Cadernos', I.caderno], ['stats', 'Estatísticas', I.stats], ['conquistas', 'Conquistas', I.trofeu]];
      nav.innerHTML = '<div class="marca"><img src="icons/icon.svg" alt="" width="28" height="28" style="border-radius:8px;vertical-align:-6px;margin-right:8px">Estudos</div><span class="nav-ind" aria-hidden="true"></span>' + itens.map((i) =>
        '<a href="#' + i[0] + '" data-aba="' + i[0] + '">' + svg(i[2]) + '<span>' + i[1] + '</span></a>').join('') +
        // botão de esconder o menu (só no PC e no tablet; no celular o CSS esconde) — 1.9.0
        '<button type="button" class="nav-recolher" data-a="menu-recolher" aria-label="Esconder o menu">' + svg(I.recolher) + '<span>Esconder menu</span></button>';
    }
    // telas que abrem de dentro de uma aba acendem a aba de onde vieram (1.8.3)
    const abaDe = { agendar: 'planner', prazos: 'planner', semana: 'inicio' }[r] || r;
    nav.querySelectorAll('a[data-aba]').forEach((a) => {
      const on = a.dataset.aba === abaDe;
      a.classList.toggle('ativo', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    moverIndicadorNav();
  }

  // fundo da aba ativa que desliza (baseado em Uiverse.io, por zanina-yassine)
  function moverIndicadorNav(semAnimacao) {
    const nav = $('#nav'); const ind = nav.querySelector('.nav-ind'); const a = nav.querySelector('a.ativo');
    if (!ind) return;
    // menu escondido (ex.: página de caderno no celular): esquece a posição para não deslizar do lugar errado depois
    if (!a || !a.offsetWidth) { ind.style.opacity = '0'; ind._pos = null; return; }
    const alvo = { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight };
    const anim = !semAnimacao && ind._pos;
    ind.style.transition = anim ? '' : 'none';
    ind.style.opacity = '1';
    ind.style.width = alvo.w + 'px'; ind.style.height = alvo.h + 'px';
    ind.style.transform = 'translate(' + alvo.x + 'px,' + alvo.y + 'px)';
    if (!anim) { void ind.offsetWidth; ind.style.transition = ''; }
    ind._pos = alvo;
  }
  window.addEventListener('resize', () => moverIndicadorNav(true));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moverIndicadorNav(true));

  function render() {
    if (SYNC_ATIVO && !Sync.user && !Sync.offline) { document.body.classList.remove('escuro'); renderNav('login'); view().className = 'view full login-view'; view().innerHTML = telaLogin(); return; }
    let r = rota();
    if (r === 'encerrar' && !S.pendente) r = 'inicio';
    if (S.pendente && r !== 'encerrar') r = 'encerrar';
    if (r === 'timer' && !S.atual && !S.pendente) r = 'timer';
    document.body.classList.toggle('escuro', r === 'timer' || r === 'encerrar');
    renderNav(r);
    const pag = r === 'cadernos' && rotaParam().indexOf('pagina-') === 0;
    view().className = 'view' + (r === 'timer' || r === 'encerrar' ? ' full' : '') + (pag ? ' larga' : '');
    const telas = { inicio: telaInicio, timer: telaTimer, encerrar: telaEncerrar, planner: telaPlanner, cadernos: telaCadernos, stats: telaStats, conquistas: telaConquistas, ajustes: telaAjustes, amigos: telaAmigos, prazos: telaPrazos, semana: telaSemana, agendar: telaAgendar };
    view().innerHTML = telas[r]();
    if (r === 'cadernos' && window.EstudosCadernos) window.EstudosCadernos.depoisDeRender();
    atualizarAoVivo();
    if (r === 'inicio' && amigosOk() && !AMG.carregando && (!AMG.carregado || Date.now() - AMG.ultimo > 120000)) setTimeout(() => Amigos.carregar(true), 0);
    if (S.atual && S.atual.aguardando && r !== 'timer' && r !== 'encerrar') setTimeout(modalFimPomodoro, 50);
  }
  // re-desenha só se ninguém estiver escrevendo numa página de caderno
  function renderSuave() {
    if (window.EstudosCadernos && window.EstudosCadernos.editando()) return;
    if ($('#modal-root').innerHTML) return;
    render();
  }

  // ====================================================================
  // Telas
  // ====================================================================
  function anel(pct, tam, cores) {
    const r = tam / 2 - 7, c = 2 * Math.PI * r;
    const p = clamp(pct, 0, 1);
    return '<svg width="' + tam + '" height="' + tam + '" viewBox="0 0 ' + tam + ' ' + tam + '" aria-hidden="true"><circle cx="' + tam / 2 + '" cy="' + tam / 2 + '" r="' + r + '" fill="none" stroke="' + cores[0] + '" stroke-width="9"/>' +
      (p > 0 ? '<circle cx="' + tam / 2 + '" cy="' + tam / 2 + '" r="' + r + '" fill="none" stroke="' + cores[1] + '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (c * p).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + tam / 2 + ' ' + tam / 2 + ')"/>' : '') + '</svg>';
  }

  // botão do cartão roxo (1.9.0): continua a última matéria ou abre a escolha
  function ultimoAssunto() {
    let ult = null; S.sessoes.forEach((x) => { if (x.assuntoId && (!ult || x.inicio > ult.inicio)) ult = x; });
    return ult ? acharAssunto(ult.assuntoId) : null;
  }
  function botaoComecar() {
    if (S.atual) return '<a class="hero-btn" href="#timer">' + svg(I.clock, 16) + 'Voltar à sessão</a>';
    const u = ultimoAssunto();
    return '<button class="hero-btn" data-a="comecar-estudar">' + svg(I.play, 16) + 'Começar a estudar</button>' + (u ? '<span class="tiny hero-sub">Continua em ' + esc(u.assunto.nome) + '</span>' : '');
  }
  function telaInicio() {
    const hoje = diaKey();
    const d = new Date();
    const totalHoje = totalDiaSeg(hoje, true);
    const meta = metaSeg(hoje);
    const nv = nivelDe(resumoXP().xp);
    const seq = sequenciaAtual();
    let h = '';
    h += '<div class="row between topo-inicio"><div class="row" style="gap:10px;min-width:0;align-items:center"><button class="gaveta-btn" data-a="menu" aria-label="Abrir menu" aria-expanded="false" aria-controls="gaveta">' + LINHAS_MENU + '</button><div style="min-width:0"><div class="small muted">' + capital(DIAS_LONGOS[d.getDay()]) + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()] + '</div><h1>Oi' + (S.perfil.nome ? ', ' + esc(S.perfil.nome) : '') + '</h1></div></div>' +
      '<div class="row" style="gap:8px"><span class="pill amarelo">' + svg(I.flame, 16) + seq + (seq === 1 ? ' dia' : ' dias') + '</span><span class="pill roxo">Nv ' + nv.nivel + '</span>' +
      (amigosOk() ? '<a class="icon-btn" href="#amigos" aria-label="Amigos">' + svg(I.amigos) + '</a>' : '') + '<a class="icon-btn" href="#ajustes" aria-label="Ajustes">' + svg(I.gear) + '</a></div></div>';

    if (!S.perfil.nome) {
      h += '<form class="card col" data-form="nome"><label class="campo">Como você quer ser chamada?<input name="nome" autocomplete="given-name" placeholder="Seu nome ou apelido" required></label><button class="btn peq" type="submit" style="align-self:flex-start">Salvar</button></form>';
    }

    if (!SYNC_ATIVO && !S.avisos.localFechado) {
      h += '<div class="aviso"><span style="flex:1">Seus dados estão salvos só neste aparelho. <a class="link" href="#ajustes">Como sincronizar</a></span><button class="icon-btn" style="width:32px;height:32px;background:transparent" data-a="fechar-aviso-local" aria-label="Fechar aviso">' + svg(I.x, 16) + '</button></div>';
    }

    if (S.atual) {
      const info = acharAssunto(S.atual.assuntoId);
      h += '<a href="#timer" class="card row" style="background:var(--noite);color:#fff"><span class="dot" style="background:#FF8A7A;width:10px;height:10px"></span><span style="flex:1"><span class="bold">' + (S.atual.aguardando ? (S.atual.aguardando.acabou === 'foco' ? 'Pomodoro concluído · escolha o próximo passo' : 'Intervalo acabou') : S.atual.rodando ? 'Estudando agora' : 'Sessão pausada') + '</span><br><span class="small" style="color:var(--noite-texto)">' + esc(info ? info.assunto.nome : 'Sessão') + ' · ' + (S.atual.modo === 'pomodoro' ? 'pomodoro' : 'cronômetro') + '</span></span><span class="display" style="font-size:22px" id="vivo-mini">' + fmtRelogio(estudadoAgora(Date.now())) + '</span>' + svg(I.chevR, 18) + '</a>';
    }

    h += '<a href="#conquistas" class="card col" style="gap:6px"><div class="row between small"><span class="bold">Nível ' + nv.nivel + ' · ' + nv.titulo + '</span><span class="muted">' + nv.atual + ' / ' + nv.prox + ' XP</span></div><div class="barra"><div style="width:' + (100 * nv.atual / nv.prox).toFixed(1) + '%"></div></div></a>';
    h += cardAmigosInicio();

    const faltam = Math.max(0, meta - totalHoje);
    h += '<div class="hero"><span id="anel-hoje">' + anel(meta ? totalHoje / meta : 0, 80, ['#7D70E6', '#FFC46B']) + '</span><div class="col" style="gap:2px"><div class="small muted">Estudado hoje</div><div class="display" style="font-size:32px;line-height:1.1" id="total-hoje">' + fmtDur(totalHoje) + '</div><div class="small muted" id="meta-hoje">' +
      (meta ? 'Meta do dia: ' + fmtDur(meta) + ' · ' + (faltam ? 'faltam ' + fmtDur(faltam) : 'batida!') : 'Sem meta hoje') + '</div>' + botaoComecar() + '</div></div>';
    h += cardPrazosInicio();

    const tarefasHoje = S.tarefas.filter((t) => ehData(t.data) && t.data <= hoje && !t.feita && !APAGANDO.has(t.id));
    if (tarefasHoje.length) {
      h += '<a href="#planner" class="card pad-s row"><span class="pill roxo" style="padding:4px 8px">' + tarefasHoje.length + '</span><span style="flex:1" class="small">' + (tarefasHoje.length === 1 ? 'tarefa' : 'tarefas') + ' para hoje: ' + esc(tarefasHoje.slice(0, 2).map((t) => t.texto).join(', ')) + (tarefasHoje.length > 2 ? '…' : '') + '</span>' + svg(I.chevR, 18) + '</a>';
    }

    h += cardResumoInicio();
    h += '<div class="row between" style="align-items:baseline"><h2>Suas categorias</h2><button class="link" data-a="nova-cat">+ Nova</button></div>';
    if (!S.categorias.length) h += '<div class="card vazio">Crie uma categoria (por exemplo, Faculdade) e coloque seus assuntos dentro.</div>';
    const seg = segunda(new Date());
    S.categorias.forEach((c) => {
      const t = tons(c.cor);
      const sem = totalCatSemana(c.id, seg);
      h += '<div class="card pad-s"><div class="row between" style="padding-bottom:6px"><button class="link" style="color:' + t.escuro + ';padding:4px 0" data-a="editar-cat" data-id="' + c.id + '">' + esc(c.nome) + ' ' + svg(I.edit, 13) + '</button><span class="tiny muted">' +
        (c.metaSemanalMin ? fmtDur(sem) + ' / ' + fmtDur(c.metaSemanalMin * 60) + ' na semana' : fmtDur(sem) + ' na semana') + '</span></div>';
      if (!c.assuntos.length) h += '<div class="lista-item small muted">Nenhum assunto ainda.</div>';
      c.assuntos.forEach((a) => {
        const rodando = S.atual && S.atual.assuntoId === a.id;
        h += '<div class="lista-item"><span class="dot" style="background:' + c.cor + '"></span><span style="flex:1">' + esc(a.nome) + '</span><span class="small muted" data-vivo-assunto="' + a.id + '">' + fmtDur(totalAssuntoDia(a.id, hoje)) + '</span>' +
          '<button class="play" style="background:' + (rodando ? c.cor : t.claro) + ';color:' + (rodando ? '#fff' : t.escuro) + '" data-a="play" data-id="' + a.id + '" aria-label="' + (rodando ? 'Abrir sessão de ' : 'Começar ') + esc(a.nome) + '">' + svg(rodando ? I.clock : I.play) + '</button></div>';
      });
      h += '<button class="link small" data-a="novo-assunto" data-id="' + c.id + '">+ Assunto</button></div>';
    });
    return h;
  }

  function telaTimer() {
    if (!S.atual) {
      let h = '<div class="row"><a class="icon-btn" href="#inicio" aria-label="Voltar">' + svg(I.back) + '</a><h1 style="color:#fff">O que vamos estudar?</h1></div>';
      if (!S.categorias.some((c) => c.assuntos.length)) h += '<div class="caixa-escura">Crie um assunto no Início primeiro.</div>';
      S.categorias.forEach((c) => {
        if (!c.assuntos.length) return;
        h += '<div class="small bold" style="color:var(--noite-texto);margin-top:6px">' + esc(c.nome) + '</div>';
        c.assuntos.forEach((a) => { h += '<button class="caixa-escura row" style="border:none;text-align:left;color:#fff" data-a="play" data-id="' + a.id + '"><span class="dot" style="background:' + c.cor + '"></span><span style="flex:1">' + esc(a.nome) + '</span>' + svg(I.play, 14) + '</button>'; });
      });
      return h;
    }
    const a = S.atual;
    const info = acharAssunto(a.assuntoId);
    const pomo = a.modo === 'pomodoro';
    const p = S.config.pomodoro;
    let h = '<div class="row between"><a class="icon-btn" href="#inicio" aria-label="Voltar ao início">' + svg(I.back) + '</a><span class="chip-escuro">' + esc(info ? info.cat.nome + ' › ' + info.assunto.nome : 'Sessão') + '</span><span style="width:44px"></span></div>';
    h += '<div class="seg escuro" role="group" aria-label="Modo do timer"><button class="' + (!pomo ? 'on' : '') + '" data-a="modo" data-modo="livre" aria-pressed="' + !pomo + '">Cronômetro</button><button class="' + (pomo ? 'on' : '') + '" data-a="modo" data-modo="pomodoro" aria-pressed="' + pomo + '">Pomodoro</button></div>';
    // relógio de placas (flip clock): as placas são montadas por flipMostrar() em atualizarAoVivo()
    h += '<div class="timer-wrap"><div class="flip-relogio' + (a.rodando && !a.aguardando ? ' rodando' : '') + '" id="t-tempo" role="timer"></div>' +
      '<div class="flip-sub" id="t-sub"></div>' +
      '<div class="flip-barra" aria-hidden="true"><i id="t-barra" style="background:' + (pomo ? '#FF8A7A' : '#8B7FEA') + '"></i></div>';
    h += '<div class="display" style="font-size:20px;font-weight:500" id="t-fase"></div>';
    if (pomo) h += '<div class="ciclos" id="t-ciclos" aria-hidden="true"></div>';
    h += '<div class="small" style="color:var(--noite-texto)" id="t-info"></div></div>';
    if (pomo) {
      h += '<div class="cfg-pomo"><label>Foco (min)<input type="number" min="1" max="180" inputmode="numeric" value="' + p.foco + '" data-cfg-pomo="foco"></label><label>Pausa (min)<input type="number" min="1" max="60" inputmode="numeric" value="' + p.pausa + '" data-cfg-pomo="pausa"></label><label>Pausa longa<input type="number" min="1" max="90" inputmode="numeric" value="' + p.longa + '" data-cfg-pomo="longa"></label></div>';
    }
    h += '<div class="xp-faixa">' + svg(I.star, 18) + '<span id="t-xp"></span></div>';
    h += '<div class="spacer"></div>';
    if (a.aguardando) { h += htmlFimPomodoro(true); return h; }
    h += '<div class="row" style="justify-content:center;gap:16px"><button class="ctrl-grande" data-a="pausar" aria-label="' + (a.rodando ? 'Pausar' : 'Continuar') + '"><span class="pp-ic' + (Date.now() - ultimoPP < 700 ? ' gira' : '') + '">' + svg(a.rodando ? I.pause : I.play) + '</span></button>' +
      (pomo ? '<button class="ctrl-grande" data-a="pular" aria-label="Pular fase" title="Pular fase">' + svg(I.skip) + '</button>' : '') +
      '<button class="btn amarelo" style="height:72px;border-radius:999px;padding:0 28px" data-a="encerrar">' + svg(I.stop, 18) + 'Encerrar</button></div>';
    if (!a.rodando) h += '<div class="small" style="text-align:center;color:var(--noite-texto)">Pausado</div>';
    return h;
  }

  // Flip clock: cada número é uma placa com 4 metades (duas fixas e duas que viram).
  // Quando o número muda, a aba de cima cai com o número velho e a de baixo sobe com o novo.
  function flipPlaca(d) {
    return '<div class="flip" data-d="' + d + '"><div class="f-cima"><span>' + d + '</span></div><div class="f-baixo"><span>' + d + '</span></div>' +
      '<div class="f-aba-cima"><span>' + d + '</span></div><div class="f-aba-baixo"><span>' + d + '</span></div></div>';
  }
  function flipMostrar(el, texto) {
    if (!el) return;
    const partes = texto.split(':');
    const fmt = partes.map((p) => p.length).join(',');
    if (el.dataset.fmt !== fmt) { // primeira vez ou mudou o número de placas (ex.: 59:59 → 1:00:00): monta sem animar
      el.dataset.fmt = fmt;
      el.classList.toggle('com-hora', partes.length === 3);
      el.innerHTML = partes.map((p) => '<div class="flip-par">' + p.split('').map(flipPlaca).join('') + '</div>').join('<div class="flip-sep" aria-hidden="true"><i></i><i></i></div>');
    }
    if (el.getAttribute('aria-label') !== texto) el.setAttribute('aria-label', texto);
    const novos = partes.join('').split('');
    el.querySelectorAll('.flip').forEach((f, i) => {
      const n = novos[i], v = f.dataset.d;
      if (n === v) return;
      const q = (c) => f.querySelector(c + ' span');
      q('.f-cima').textContent = n; q('.f-aba-cima').textContent = v; q('.f-aba-baixo').textContent = n; q('.f-baixo').textContent = v;
      f.dataset.d = n;
      f.classList.remove('vira'); void f.offsetWidth; f.classList.add('vira');
      clearTimeout(f._t);
      f._t = setTimeout(() => { q('.f-baixo').textContent = n; q('.f-aba-cima').textContent = n; f.classList.remove('vira'); }, 620);
    });
  }

  function atualizarAoVivo() {
    const now = Date.now();
    const r = rota();
    const a = S.atual;
    const mini = $('#vivo-mini');
    if (mini && a) mini.textContent = fmtRelogio(estudadoAgora(now));
    if (r === 'inicio' && a) {
      const hoje = diaKey();
      const tot = totalDiaSeg(hoje, true);
      const el = $('#total-hoje'); if (el) el.textContent = fmtDur(tot);
      const meta = metaSeg(hoje);
      const mh = $('#meta-hoje'); if (mh && meta) { const f = Math.max(0, meta - tot); mh.textContent = 'Meta do dia: ' + fmtDur(meta) + ' · ' + (f ? 'faltam ' + fmtDur(f) : 'batida!'); }
      const an = $('#anel-hoje'); if (an && meta) an.innerHTML = anel(tot / meta, 80, ['#7D70E6', '#FFC46B']);
      const va = document.querySelector('[data-vivo-assunto="' + a.assuntoId + '"]'); if (va) va.textContent = fmtDur(totalAssuntoDia(a.assuntoId, hoje));
    }
    if (r !== 'timer' || !a) { document.title = a ? fmtRelogio(estudadoAgora(now)) + ' · Estudos' : 'Estudos'; return; }
    const est = estudadoAgora(now);
    let tempo, sub, pct, fase = '', info = '';
    if (a.modo === 'pomodoro' && a.aguardando) {
      tempo = '00:00'; pct = 1; sub = a.aguardando.acabou === 'foco' ? 'foco concluído' : 'intervalo concluído';
      fase = ''; info = 'Estudado nesta sessão: ' + fmtDur(est);
      const ci = $('#t-ciclos');
      if (ci) { let s2 = ''; const n = S.config.pomodoro.ciclos; const feitos = a.pomodoros % n || (a.pomodoros ? n : 0); for (let i = 0; i < n; i++) s2 += '<span class="' + (i < feitos ? 'feito' : '') + '"></span>'; ci.innerHTML = s2; }
    } else if (a.modo === 'pomodoro') {
      const dur = faseDur(a.fase), dec = Math.min(faseDecorrida(now), dur);
      tempo = fmtRelogio(dur - dec);
      pct = dec / dur;
      sub = a.fase === 'foco' ? 'restam do foco de ' + Math.round(dur / 60) + ' min' : 'de pausa';
      const n = S.config.pomodoro.ciclos;
      fase = a.fase === 'foco' ? 'Foco · ciclo ' + ((a.pomodoros % n) + 1) + ' de ' + n : a.fase === 'longa' ? 'Pausa longa' : 'Pausa curta';
      info = 'Estudado nesta sessão: ' + fmtDur(est);
      const ci = $('#t-ciclos');
      if (ci) { let s = ''; const feitos = a.pomodoros % n; for (let i = 0; i < n; i++) s += '<span class="' + (i < feitos ? 'feito' : (i === feitos && a.fase === 'foco' ? 'atual' : '')) + '"></span>'; ci.innerHTML = s; }
      const an = $('#t-barra'); if (an) an.style.background = a.fase === 'foco' ? '#FF8A7A' : '#5FD39A';
    } else {
      tempo = fmtRelogio(est);
      pct = (est % 3600) / 3600;
      sub = 'contando, sem limite';
      fase = 'Cronômetro';
      info = 'Total hoje neste assunto: ' + fmtDur(totalAssuntoDia(a.assuntoId, diaKey()));
    }
    const set = (id, v) => { const el = document.getElementById(id); if (el && el.textContent !== v) el.textContent = v; };
    flipMostrar($('#t-tempo'), tempo); set('t-sub', sub); set('t-fase', fase); set('t-info', info);
    const an = $('#t-barra'); if (an) an.style.width = (100 * clamp(pct, 0, 1)).toFixed(1) + '%';
    const xpAgora = Math.floor(est / 60) + XP_POMODORO * a.pomodoros;
    const meta = metaSeg(diaKey());
    const falta = meta ? meta - totalDiaSeg(diaKey(), true) : 0;
    set('t-xp', '+' + xpAgora + ' XP até agora' + (meta ? (falta > 0 ? ' · faltam ' + fmtDur(falta) + ' para a meta do dia' : ' · meta do dia batida!') : ''));
    document.title = tempo + ' · Estudos';
  }

  function telaEncerrar() {
    const p = S.pendente;
    const nome = nomeAssuntoSessao(p);
    const xp = xpSessao(p);
    const meta = metaSeg(diaKey(p.inicio));
    const totalComEsta = totalDiaSeg(diaKey(p.inicio), false) + p.duracaoSeg;
    const antes = totalComEsta - p.duracaoSeg;
    const bonus = meta && antes < meta && totalComEsta >= meta;
    const curta = p.duracaoSeg < 60;
    let h = '<div class="col" style="align-items:center;text-align:center;gap:10px;margin-top:20px"><div class="logo">' + svg(I.star, 42) + '</div><h1 style="font-size:28px;color:#fff">Sessão concluída</h1><div style="color:var(--noite-texto)">' + esc(nome) + ' · ' + fmtDur(p.duracaoSeg) + (p.pomodoros ? ' · ' + p.pomodoros + (p.pomodoros === 1 ? ' pomodoro' : ' pomodoros') : '') + '</div></div>';
    h += '<div class="grid2"><div class="caixa-escura"><div class="small">XP ganho</div><div class="display" style="font-size:24px;color:#FFD08A">+' + (xp + (bonus ? XP_META_DIA : 0)) + ' XP</div></div><div class="caixa-escura"><div class="small">Meta do dia</div><div class="display" style="font-size:24px;color:#fff">' + (!meta ? '—' : totalComEsta >= meta ? 'Batida!' : 'Faltam ' + fmtDur(meta - totalComEsta)) + '</div></div></div>';
    if (curta) h += '<div class="caixa-escura">Sessões com menos de 1 minuto não contam tempo, mas você pode salvar a anotação mesmo assim.</div>';
    const tarefa = p.tarefaId ? S.tarefas.find((t) => t.id === p.tarefaId && !t.feita) : null;
    if (tarefa) h += '<label class="caixa-escura row" style="color:#fff;font-size:15px"><span class="ck claro"><input type="checkbox" id="concluir-tarefa" class="check" checked>' + CK_SVG + '</span><span style="flex:1">Concluí a tarefa: <b>' + esc(tarefa.texto) + '</b></span></label>';
    h += '<label class="campo" style="color:#fff">O que você fez nesta sessão?<textarea id="nota" placeholder="Ex.: li 2 artigos e fiz um resumo" style="background:var(--noite-2);border-color:var(--noite-3);color:#fff">' + esc(p.nota) + '</textarea></label>';
    h += '<div class="small" style="color:var(--noite-texto)">Vai para o seu diário, na aba Dia das estatísticas.</div>';
    h += '<div class="col"><div class="bold" style="font-size:15px">Como foi o foco?</div><div class="cfg-pomo" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
      [['dificil', 'Difícil'], ['ok', 'Ok'], ['otimo', 'Ótimo']].map((f) => '<button class="btn peq ' + (p.foco === f[0] ? '' : 'contorno') + '" style="' + (p.foco === f[0] ? 'background:#8B7FEA' : 'color:#fff;border-color:var(--noite-3)') + '" data-a="foco" data-v="' + f[0] + '" aria-pressed="' + (p.foco === f[0]) + '">' + f[1] + '</button>').join('') + '</div></div>';
    h += '<div class="spacer"></div><button class="btn amarelo bloco" data-a="salvar-sessao">Salvar no diário</button><button class="link" style="color:var(--noite-texto);align-self:center" data-a="descartar-sessao">Descartar sessão</button>';
    return h;
  }

  // ====================================================================
  // Hábitos (aba do Planner) — grade do ano, uma bolinha por dia
  // ====================================================================
  const SUGESTOES_HABITO = [
    ['💧', 'Beber água', 8, 'copos', 7, '#2F6FB5'],
    ['☀️', 'Acordar cedo', 1, '', 7, '#A86F14'],
    ['📚', 'Ler', 1, '', 7, '#C2417A'],
    ['🏃', 'Exercício', 1, '', 3, '#138A6E'],
    ['🧘', 'Alongar', 2, 'vezes', 7, '#8B7FEA'],
    ['📝', 'Diário', 1, '', 7, '#C9612A']
  ];
  const EMOJIS_HABITO = ['💧', '☀️', '📚', '🏃', '🧘', '📝', '🤓', '💊', '🥗', '🛏️', '🦷', '🎨', '🎸', '🧹', '📵', '🙏', '💸', '🌱',
    '🧠', '✍️', '💪', '🚶', '🚴', '🏋️', '🎧', '🎹', '🗣️', '💻', '☕', '🍎', '😴', '🌙', '🐶', '❤️', '🍳', '🚭'];
  // ícone próprio: um emoji digitado (teclado de emojis) ou uma imagem pequena guardada no próprio hábito
  const IMG_HABITO_OK = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  const hbImg = (x) => (x && typeof x.img === 'string' && x.img.length < 60000 && IMG_HABITO_OK.test(x.img) ? x.img : '');
  const hbIcone = (x) => (hbImg(x) ? '<img class="hb-img" src="' + hbImg(x) + '" alt="">' : esc((x && x.emoji) || '✅'));
  // pega só o primeiro emoji do texto (com tom de pele, bandeira etc.); devolve '' se não for emoji
  function primeiroEmoji(txt) {
    txt = String(txt || '').trim(); if (!txt) return '';
    let g = '';
    try { g = window.Intl && Intl.Segmenter ? new Intl.Segmenter('pt', { granularity: 'grapheme' }).segment(txt)[Symbol.iterator]().next().value.segment : ''; } catch (e) { g = ''; }
    if (!g) { const m = txt.match(/^(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*)*)/u); g = m ? m[0] : ''; }
    return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) && g.length <= 16 ? g : '';
  }
  const habitos = () => (S.habitos || (S.habitos = []));
  const hbAlvo = (h) => Math.max(1, h.alvo || 1);
  const hbQtd = (h, k) => (h.marcas && h.marcas[k]) || 0;
  const hbFeito = (h, k) => hbQtd(h, k) >= hbAlvo(h);
  function hbMetaTexto(h) {
    const f = h.freq && h.freq < 7 ? h.freq + 'x por semana' : 'todo dia';
    return hbAlvo(h) > 1 ? hbAlvo(h) + ' ' + (h.unidade || 'vezes') + ' por dia' + (h.freq && h.freq < 7 ? ' · ' + f : '') : capital(f);
  }
  function hbInicio(h) {
    const marcados = Object.keys(h.marcas || {}).filter((k) => h.marcas[k] > 0).sort();
    const criado = diaKey(new Date(h.criadoEm || Date.now()));
    return marcados.length && marcados[0] < criado ? marcados[0] : criado;
  }
  // porcentagem do ano cumprida (desde que o hábito começou)
  function hbPct(h, ano) {
    const hoje = diaKey();
    let ini = ano + '-01-01'; const fim = ano + '-12-31';
    const comeco = hbInicio(h); if (comeco > ini) ini = comeco;
    const ate = hoje < fim ? hoje : fim;
    if (ate < ini) return 0;
    let feitos = 0, dias = 0;
    for (let d = keyParaData(ini); diaKey(d) <= ate; d = addDias(d, 1)) { dias++; if (hbFeito(h, diaKey(d))) feitos++; }
    const esperado = dias * (h.freq && h.freq < 7 ? h.freq / 7 : 1);
    return esperado ? Math.min(100, Math.round(100 * feitos / esperado)) : 0;
  }
  function hbSequencia(h) {
    const hoje = new Date();
    if (!h.freq || h.freq >= 7) {
      let d = hbFeito(h, diaKey(hoje)) ? hoje : addDias(hoje, -1), n = 0;
      while (hbFeito(h, diaKey(d))) { n++; d = addDias(d, -1); }
      return { n, un: n === 1 ? 'dia' : 'dias' };
    }
    const naSemana = (seg) => { let c = 0; for (let i = 0; i < 7; i++) if (hbFeito(h, diaKey(addDias(seg, i)))) c++; return c; };
    let seg = segunda(hoje), n = 0;
    if (naSemana(seg) < h.freq) seg = addDias(seg, -7);
    while (naSemana(seg) >= h.freq) { n++; seg = addDias(seg, -7); }
    return { n, un: n === 1 ? 'semana' : 'semanas' };
  }
  // cor de uma bolinha: vazia, parcial ou cheia
  function hbCor(h, k, hoje) {
    const vazio = temaEscuro() ? '#2A2645' : '#ECEAF3';
    if (k > hoje) return temaEscuro() ? '#1F1C36' : '#F5F4F9';
    const q = hbQtd(h, k), a = hbAlvo(h);
    if (!q) return vazio;
    if (q >= a) return h.cor;
    return misturar(h.cor, vazio, 0.65 - 0.45 * (q / a));
  }
  function hbGrade(h, ano) {
    const hoje = diaKey(), ini = segunda(keyParaData(ano + '-01-01'));
    let out = '';
    for (let d = ini, i = 0; i < 53 * 7 + 7; i++, d = addDias(d, 1)) {
      const k = diaKey(d);
      if (d.getFullYear() > ano && d.getDay() === 1) break;
      out += d.getFullYear() !== ano ? '<i class="fora"></i>' : '<i style="background:' + hbCor(h, k, hoje) + '"' + (k === hoje ? ' class="hj"' : '') + '></i>';
    }
    return '<div class="hb-grade" aria-hidden="true">' + out + '</div>';
  }
  function telaHabitos() {
    const ano = ui.hbAno || new Date().getFullYear();
    const lista = habitos();
    const hoje = diaKey();
    let h = '';
    if (!lista.length) {
      h += '<div class="card col" style="gap:10px"><div class="bold">Comece um hábito</div><div class="small muted">Cada dia vira uma bolinha no ano. Toque numa sugestão ou crie o seu.</div><div class="hb-sug">' +
        SUGESTOES_HABITO.map((s, i) => '<button class="hb-chip" data-a="hb-sugestao" data-i="' + i + '">' + s[0] + ' ' + s[1] + '</button>').join('') + '</div><button class="btn bloco" data-a="hb-novo">+ Criar hábito</button></div>';
      return h;
    }
    const vista = ui.hbVista || 'hoje';
    h += '<div class="nm-seg" role="group" aria-label="Ver hábitos"><button class="' + (vista === 'ano' ? 'on' : '') + '" data-a="hb-vista" data-v="ano" aria-pressed="' + (vista === 'ano') + '">Ano</button><button class="' + (vista === 'hoje' ? 'on' : '') + '" data-a="hb-vista" data-v="hoje" aria-pressed="' + (vista === 'hoje') + '">Hoje</button></div>';
    if (vista === 'hoje') return h + telaHabitosHoje();
    h += '<div class="row between"><button class="icon-btn" data-a="hb-ano" data-d="-1" aria-label="Ano anterior">' + svg(I.back, 18) + '</button><span class="small bold">' + ano + '</span><button class="icon-btn" data-a="hb-ano" data-d="1" aria-label="Próximo ano"' + (ano >= new Date().getFullYear() ? ' disabled style="opacity:.3"' : '') + '>' + svg(I.chevR, 18) + '</button></div>';
    lista.forEach((x) => {
      const t = tons(x.cor), q = hbQtd(x, hoje), a = hbAlvo(x), feito = q >= a, seq = hbSequencia(x);
      h += '<div class="card col hb-card" style="gap:10px">' +
        '<button class="hb-topo" data-a="hb-detalhe" data-id="' + x.id + '" aria-label="Abrir ' + esc(x.nome) + '"><span class="hb-emoji" style="background:' + t.claro + '">' + hbIcone(x) + '</span><span style="flex:1;min-width:0;text-align:left"><span class="bold hb-nome">' + esc(x.nome) + '</span><span class="tiny muted">' + esc(hbMetaTexto(x)) + '</span></span><span class="hb-pct" style="color:' + t.escuro + '">' + hbPct(x, ano) + '%</span></button>' +
        '<button class="hb-grade-btn" data-a="hb-detalhe" data-id="' + x.id + '" aria-label="Ver calendário de ' + esc(x.nome) + '">' + hbGrade(x, ano) + '</button>' +
        '<div class="row between"><span class="small muted">' + (seq.n ? '🔥 ' + seq.n + ' ' + seq.un + (seq.un.indexOf('semana') === 0 ? ' seguidas' : ' seguidos') : 'Sem sequência ainda') + '</span>' +
        (a > 1
          ? '<span class="row" style="gap:6px"><button class="hb-mais menos" data-a="hb-menos" data-id="' + x.id + '" aria-label="Tirar um"' + (q ? '' : ' disabled') + '>−</button><span class="bold small" style="min-width:42px;text-align:center;color:' + (feito ? t.escuro : 'inherit') + '">' + q + '/' + a + '</span><button class="hb-mais" style="background:' + (feito ? x.cor : t.claro) + ';color:' + (feito ? '#fff' : t.escuro) + '" data-a="hb-mais" data-id="' + x.id + '" aria-label="Marcar mais um">+</button></span>'
          : '<button class="hb-hoje' + (feito ? ' on' : '') + '" style="--hb:' + x.cor + ';--hb-claro:' + t.claro + ';--hb-escuro:' + t.escuro + '" data-a="hb-hoje" data-id="' + x.id + '" aria-pressed="' + feito + '">' + (feito ? '✓ Feito hoje' : 'Marcar hoje') + '</button>') +
        '</div></div>';
    });
    h += '<div class="row" style="gap:8px"><button class="btn peq" style="flex:1" data-a="hb-novo">+ Novo hábito</button><button class="btn peq claro" style="flex:1" data-a="hb-compartilhar">' + svg('<path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', 16) + ' Compartilhar ano</button></div>';
    return h;
  }
  // ---- vista "Hoje": checklist neumórfico (baseado em Uiverse.io, por chase2k25) ----
  const NM_CK = '<span class="nm-ck" aria-hidden="true"><svg viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg></span>';
  function hbFeitosHoje() {
    const hoje = diaKey(), l = habitos();
    return { f: l.filter((x) => hbFeito(x, hoje)).length, t: l.length };
  }
  function hbFraseHoje(f, t) { return f >= t ? 'Dia completo! 🎉' : f === 0 ? 'Bora começar' : 'Faltam ' + (t - f) + ' para fechar o dia'; }
  function hbSubHoje(x) {
    if (x.freq && x.freq < 7) {
      const seg = segunda(new Date()); let c = 0; for (let i = 0; i < 7; i++) if (hbFeito(x, diaKey(addDias(seg, i)))) c++;
      return x.freq + 'x por semana · ' + c + ' de ' + x.freq + ' nesta semana';
    }
    const sq = hbSequencia(x);
    return (hbAlvo(x) > 1 ? hbAlvo(x) + ' ' + (x.unidade || 'vezes') + ' por dia' : 'todo dia') + (sq.n ? ' · ' + sq.n + ' ' + sq.un + ' seguidos' : '');
  }
  function telaHabitosHoje() {
    const hoje = new Date(), k = diaKey(hoje), c = hbFeitosHoje();
    const R = 125.7;
    let h = '<div class="nm"><div class="nm-card">' +
      '<div class="nm-top"><div class="nm-ring"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" class="nm-arco" stroke-dasharray="' + R + '" stroke-dashoffset="' + (R * (1 - (c.t ? c.f / c.t : 0))).toFixed(1) + '"/></svg><b class="nm-cnt">' + c.f + '/' + c.t + '</b></div>' +
      '<div style="min-width:0"><p class="nm-tt">' + capital(DIAS_LONGOS[hoje.getDay()]) + ', ' + hoje.getDate() + ' de ' + MESES[hoje.getMonth()] + '</p><p class="nm-sub nm-frase">' + hbFraseHoje(c.f, c.t) + '</p></div></div>';
    habitos().forEach((x) => {
      const q = hbQtd(x, k), a = hbAlvo(x), feito = q >= a;
      const nome = (hbImg(x) || (x.emoji && x.emoji !== '✅') ? '<span class="nm-em" aria-hidden="true">' + hbIcone(x) + '</span>' : '') + esc(x.nome);
      if (a > 1) {
        h += '<div class="nm-l nm-qtd' + (feito ? ' feito' : '') + '"><span class="nm-tx">' + nome + '<small>' + esc(hbSubHoje(x)) + '</small></span>' +
          '<button class="nm-b" data-a="hb-menos" data-id="' + x.id + '" aria-label="Tirar um de ' + esc(x.nome) + '">−</button><span class="nm-n">' + q + '/' + a + '</span><button class="nm-b" data-a="hb-mais" data-id="' + x.id + '" aria-label="Mais um de ' + esc(x.nome) + '">+</button></div>';
      } else {
        h += '<label class="nm-l"><input type="checkbox" class="nm-input" data-input="hb-ck" data-id="' + x.id + '"' + (feito ? ' checked' : '') + '>' + NM_CK + '<span class="nm-tx">' + nome + '<small>' + esc(hbSubHoje(x)) + '</small></span></label>';
      }
    });
    h += '</div></div><button class="btn peq claro" style="align-self:center" data-a="hb-novo">+ Novo hábito</button>';
    return h;
  }
  function hbAtualizarAnel() {
    const c = hbFeitosHoje(), R = 125.7;
    const arco = document.querySelector('.nm-arco'); if (arco) arco.setAttribute('stroke-dashoffset', (R * (1 - (c.t ? c.f / c.t : 0))).toFixed(1));
    const n = document.querySelector('.nm-cnt'); if (n) n.textContent = c.f + '/' + c.t;
    const fr = document.querySelector('.nm-frase'); if (fr) fr.textContent = hbFraseHoje(c.f, c.t);
  }
  function hbMarcar(id, k, delta, ciclo) {
    const x = habitos().find((y) => y.id === id); if (!x) return null;
    x.marcas = x.marcas || {};
    const a = hbAlvo(x); let q = hbQtd(x, k) + delta;
    if (ciclo && q > a) q = 0;
    q = clamp(q, 0, a);
    if (q) x.marcas[k] = q; else delete x.marcas[k];
    x.atualizadoEm = Date.now();
    salvar();
    return x;
  }
  // detalhe: calendário do mês com dias grandes para marcar dias passados
  function modalHabito(id) {
    const x = habitos().find((y) => y.id === id); if (!x) { fecharModal(); return; }
    const t = tons(x.cor), hoje = diaKey();
    const base = ui.hbMes ? keyParaData(ui.hbMes + '-01') : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const mesK = base.getFullYear() + '-' + pad(base.getMonth() + 1);
    const ini = segunda(base), a = hbAlvo(x);
    let cal = '';
    ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach((l) => { cal += '<span class="hb-dsem">' + l + '</span>'; });
    for (let d = ini; ; d = addDias(d, 1)) {
      if (d.getMonth() !== base.getMonth() && d > base && d.getDay() === 1) break;
      const k = diaKey(d), fora = d.getMonth() !== base.getMonth(), fut = k > hoje, q = hbQtd(x, k);
      if (fora) { cal += '<span></span>'; continue; }
      cal += '<button class="hb-cal-dia' + (k === hoje ? ' hj' : '') + '" style="background:' + hbCor(x, k, hoje) + ';color:' + (q >= a ? '#fff' : 'var(--ink)') + '" data-a="hb-cal" data-id="' + x.id + '" data-k="' + k + '"' + (fut ? ' disabled' : '') + ' aria-label="' + d.getDate() + ': ' + q + ' de ' + a + '">' + d.getDate() + (a > 1 && q ? '<small>' + q + '/' + a + '</small>' : '') + '</button>';
    }
    const ano = new Date().getFullYear(), seq = hbSequencia(x);
    const totalFeitos = Object.keys(x.marcas || {}).filter((k) => hbFeito(x, k)).length;
    abrirModal('<div class="row between"><h2 style="min-width:0;overflow:hidden;text-overflow:ellipsis">' + (hbImg(x) ? '<span class="hb-h2-img">' + hbIcone(x) + '</span> ' + esc(x.nome) : esc((x.emoji || '') + ' ' + x.nome)) + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
      '<div class="hb-stats"><div><b style="color:' + t.escuro + '">' + hbPct(x, ano) + '%</b><span>em ' + ano + '</span></div><div><b style="color:' + t.escuro + '">' + seq.n + '</b><span>' + seq.un + ' seguid' + (seq.un.indexOf('semana') === 0 ? 'as' : 'os') + '</span></div><div><b style="color:' + t.escuro + '">' + totalFeitos + '</b><span>dias cumpridos</span></div></div>' +
      '<div class="row between"><button class="icon-btn" style="background:var(--bg)" data-a="hb-mes" data-id="' + x.id + '" data-d="-1" aria-label="Mês anterior">' + svg(I.back, 18) + '</button><span class="bold">' + capital(MESES[base.getMonth()]) + ' de ' + base.getFullYear() + '</span><button class="icon-btn" style="background:var(--bg)" data-a="hb-mes" data-id="' + x.id + '" data-d="1" aria-label="Próximo mês"' + (mesK >= hoje.slice(0, 7) ? ' disabled style="opacity:.3;background:var(--bg)"' : '') + '>' + svg(I.chevR, 18) + '</button></div>' +
      '<div class="hb-cal">' + cal + '</div>' +
      '<div class="tiny muted" style="text-align:center">' + (a > 1 ? 'Toque num dia para somar um (depois de ' + a + ' volta para zero).' : 'Toque num dia para marcar ou desmarcar.') + '</div>' +
      '<div class="row" style="gap:8px"><button class="btn contorno" style="flex:1" data-a="hb-editar" data-id="' + x.id + '">Editar</button><button class="btn contorno" style="flex:1" data-a="hb-apagar" data-id="' + x.id + '">Apagar</button></div>');
  }
  let rascHabito = null;
  // grade de ícones: se o ícone escolhido é próprio (imagem ou emoji fora da lista), ele aparece primeiro, já marcado
  function hbGradeIcones(r) {
    const proprio = r.img ? '<button type="button" class="on" data-a="hb-rasc-emoji" data-v="__img" aria-pressed="true" aria-label="Sua imagem"><img class="hb-img" src="' + r.img + '" alt=""></button>'
      : (r.emoji && EMOJIS_HABITO.indexOf(r.emoji) < 0 && r.emoji !== '✅' ? '<button type="button" class="on" data-a="hb-rasc-emoji" data-v="' + esc(r.emoji) + '" aria-pressed="true">' + esc(r.emoji) + '</button>' : '');
    return proprio + EMOJIS_HABITO.map((e) => { const on = !r.img && r.emoji === e; return '<button type="button" class="' + (on ? 'on' : '') + '" data-a="hb-rasc-emoji" data-v="' + e + '" aria-pressed="' + on + '">' + e + '</button>'; }).join('');
  }
  function hbAtualizarGrade() { const g = $('.hb-emojis'); if (g && rascHabito) g.innerHTML = hbGradeIcones(rascHabito); }
  // imagem (PNG, JPG, ICO, SVG...) vira um quadradinho de 80 px, recortado no meio, para não pesar na sincronização
  async function lerImagemHabito(arq) {
    const url = URL.createObjectURL(arq);
    try {
      const img = new Image();
      await new Promise((ok, erro) => { img.onload = ok; img.onerror = erro; img.src = url; });
      const w = img.naturalWidth || img.width || 80, h = img.naturalHeight || img.height || 80, lado = Math.min(w, h);
      const cv = document.createElement('canvas'); cv.width = cv.height = 80;
      const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
      c.drawImage(img, (w - lado) / 2, (h - lado) / 2, lado, lado, 0, 0, 80, 80);
      let d = cv.toDataURL('image/png');
      if (d.length > 40000) d = cv.toDataURL('image/jpeg', 0.85);
      return IMG_HABITO_OK.test(d) ? d : '';
    } finally { URL.revokeObjectURL(url); }
  }
  function modalNovoHabito(id, sug) {
    const x = id ? habitos().find((y) => y.id === id) : null;
    rascHabito = x ? { id: x.id, emoji: x.emoji, img: hbImg(x), cor: x.cor } : { id: '', emoji: sug ? sug[0] : '✅', img: '', cor: sug ? sug[5] : PALETA[habitos().length % PALETA.length].cor };
    const r = rascHabito;
    const v = x || (sug ? { nome: sug[1], alvo: sug[2], unidade: sug[3], freq: sug[4] } : { nome: '', alvo: 1, unidade: '', freq: 7 });
    abrirModal('<div class="row between"><h2>' + (x ? 'Editar hábito' : 'Novo hábito') + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
      '<form class="col" data-form="habito"><label class="campo">Nome<input name="nome" value="' + esc(v.nome) + '" placeholder="Beber água, ler, alongar…" maxlength="40" required></label>' +
      '<div class="campo">Ícone<div class="hb-emojis">' + hbGradeIcones(r) + '</div></div>' +
      '<div class="hb-proprio"><span class="small muted">Ou use o seu:</span>' +
      '<input class="campo-linha hb-emoji-campo" name="emojiProprio" data-input="hb-emoji-proprio" placeholder="😀 emoji" aria-label="Digite um emoji do teclado" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="16">' +
      '<label class="btn peq claro">Imagem<input type="file" accept="image/*,.ico" data-input="hb-img" class="sr-only"></label></div>' +
      '<div class="campo">Cor<div class="cores">' + PALETA.map((p) => '<button type="button" class="' + (r.cor === p.cor ? 'on' : '') + '" style="background:' + p.cor + '" data-a="hb-rasc-cor" data-v="' + p.cor + '" aria-label="' + p.nome + '" aria-pressed="' + (r.cor === p.cor) + '"></button>').join('') + '</div></div>' +
      '<div class="row" style="gap:8px"><label class="campo" style="width:110px">Por dia<input type="number" name="alvo" min="1" max="50" inputmode="numeric" value="' + hbAlvo(v) + '"></label><label class="campo" style="flex:1">Unidade (opcional)<input name="unidade" value="' + esc(v.unidade || '') + '" placeholder="copos, páginas…" maxlength="16"></label></div>' +
      '<label class="campo">Com que frequência<select name="freq">' + [[7, 'Todo dia'], [6, '6x por semana'], [5, '5x por semana'], [4, '4x por semana'], [3, '3x por semana'], [2, '2x por semana'], [1, '1x por semana']].map((f) => '<option value="' + f[0] + '"' + ((v.freq || 7) === f[0] ? ' selected' : '') + '>' + f[1] + '</option>').join('') + '</select></label>' +
      '<button class="btn bloco" type="submit">Salvar</button></form>');
  }
  async function imagemHabitos() {
    const ano = ui.hbAno || new Date().getFullYear();
    const lista = habitos().slice(0, 8);
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const fonte = (peso, px) => peso + ' ' + px + 'px Nunito, "Segoe UI", system-ui, sans-serif';
    const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    c.fillStyle = '#121022'; c.fillRect(0, 0, W, H);
    try { const ic = new Image(); ic.src = 'icons/icon-192.png'; await new Promise((ok) => { ic.onload = ok; ic.onerror = ok; }); rr(90, 110, 110, 110, 28); c.save(); c.clip(); c.drawImage(ic, 90, 110, 110, 110); c.restore(); } catch (e) { /* */ }
    c.fillStyle = '#FFFFFF'; c.font = fonte(800, 62); c.fillText('Meus hábitos', 230, 180);
    c.fillStyle = '#ABA0FF'; c.font = fonte(700, 38); c.fillText(ano + ' em bolinhas', 232, 228);
    const cols = 53, gx = 90, gw = W - 180, passo = gw / cols, lado = passo * 0.78;
    const util = H - 300 - 140, bloco = Math.min(84 + 7 * passo + 46, util / Math.max(1, lista.length));
    const topo = 300 + Math.max(0, (util - bloco * lista.length) / 2);
    const linha = Math.min(passo, (bloco - 90) / 7);
    const hoje = diaKey(), ini = segunda(keyParaData(ano + '-01-01'));
    // ícones de imagem: carrega antes de desenhar
    const imgs = await Promise.all(lista.map((x) => (hbImg(x) ? new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = hbImg(x); }) : null)));
    lista.forEach((x, i) => {
      const y0 = topo + i * bloco;
      c.fillStyle = '#1D1A33'; rr(60, y0, W - 120, bloco - 24, 30); c.fill();
      c.fillStyle = '#FFFFFF'; c.font = fonte(800, 38);
      let nx = 90;
      if (imgs[i]) { c.save(); rr(90, y0 + 22, 46, 46, 12); c.clip(); c.drawImage(imgs[i], 90, y0 + 22, 46, 46); c.restore(); nx = 148; }
      let nome = (!imgs[i] && x.emoji ? x.emoji + ' ' : '') + x.nome; while (c.measureText(nome).width > 560 - (nx - 90) && nome.length > 4) nome = nome.slice(0, -2) + '…';
      c.fillText(nome, nx, y0 + 58);
      const nw = c.measureText(nome + '  ').width;
      c.fillStyle = '#8D88A8'; c.font = fonte(600, 28); c.fillText('· ' + hbMetaTexto(x), nx + nw, y0 + 58);
      c.textAlign = 'right'; c.fillStyle = misturar(x.cor, '#FFFFFF', 0.35); c.font = fonte(800, 40); c.fillText(hbPct(x, ano) + '%', W - 90, y0 + 58); c.textAlign = 'left';
      const vazio = '#2A2645', fut = '#1F1C36';
      let col = 0;
      for (let d = ini; ; d = addDias(d, 1)) {
        if (d.getFullYear() > ano && d.getDay() === 1) break;
        const row = (d.getDay() + 6) % 7; if (row === 0 && d > ini) col++;
        if (d.getFullYear() !== ano) continue;
        const k = diaKey(d), q = hbQtd(x, k), a = hbAlvo(x);
        c.fillStyle = k > hoje ? fut : !q ? vazio : q >= a ? x.cor : misturar(x.cor, vazio, 0.65 - 0.45 * (q / a));
        const l = Math.min(lado, linha * 0.78);
        rr(gx + col * passo, y0 + 84 + row * linha, l, l, l * 0.3); c.fill();
      }
    });
    c.fillStyle = '#8D88A8'; c.font = fonte(800, 30); c.textAlign = 'center'; c.fillText('Estudos', W / 2, H - 70); c.textAlign = 'left';
    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    const arq = new File([blob], 'meus-habitos-' + ano + '.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [arq] })) { try { await navigator.share({ files: [arq], title: 'Meus hábitos' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const el = document.createElement('a'); el.href = URL.createObjectURL(blob); el.download = arq.name; document.body.appendChild(el); el.click(); setTimeout(() => { URL.revokeObjectURL(el.href); el.remove(); }, 1500);
  }

  function telaPlanner() {
    const hoje = diaKey();
    const segBase = addDias(segunda(new Date()), 7 * ui.plannerSemana);
    if (!ui.plannerDia) ui.plannerDia = hoje;
    const dia = ui.plannerDia;
    const pzAbertos = (S.prazos || []).filter((p) => !p.feito && p.data >= hoje).length;
    let h = '<div class="row between"><h1>Planner</h1><a class="btn peq claro" href="#prazos">📝 Provas e prazos' + (pzAbertos ? ' · ' + pzAbertos : '') + '</a></div>';
    const abaHb = ui.plannerAba === 'habitos';
    h += '<div class="seg" role="group" aria-label="Mostrar"><button class="' + (!abaHb ? 'on' : '') + '" data-a="planner-aba" data-v="dia" aria-pressed="' + !abaHb + '">Dia a dia</button><button class="' + (abaHb ? 'on' : '') + '" data-a="planner-aba" data-v="habitos" aria-pressed="' + abaHb + '">Hábitos</button></div>';
    if (abaHb) return h + telaHabitos();
    const nAg = S.tarefas.filter(semAgenda).length;
    if (nAg) {
      const nPl = new Set(S.tarefas.filter(semAgenda).map((t) => (planoDaTarefa(t) || {}).base)).size;
      h += '<a href="#agendar" class="card pad-s row ag-cartao"><span class="pill roxo" style="padding:4px 8px">' + nAg + '</span><span style="flex:1;min-width:0"><span class="bold" style="display:block">A agendar</span><span class="tiny muted">' + (nAg === 1 ? 'tarefa' : 'tarefas') + ' de ' + (nPl === 1 ? '1 plano' : nPl + ' planos') + ' esperando um dia</span></span>' + svg(I.chevR, 18) + '</a>';
    }
    h += '<div class="row between"><button class="icon-btn" data-a="planner-sem" data-d="-1" aria-label="Semana anterior">' + svg(I.back, 18) + '</button><span class="small bold">' + (ui.plannerSemana === 0 ? 'Esta semana' : segBase.getDate() + ' de ' + MESES[segBase.getMonth()]) + '</span><button class="icon-btn" data-a="planner-sem" data-d="1" aria-label="Próxima semana">' + svg(I.chevR, 18) + '</button></div>';
    h += '<div class="semana">';
    for (let i = 0; i < 7; i++) {
      const d = addDias(segBase, i), k = diaKey(d);
      const pzDia = (S.prazos || []).filter((p) => p.data === k && !p.feito);
      h += '<button class="' + (k === dia ? 'on ' : '') + (k === hoje ? 'hoje' : '') + '" data-a="planner-dia" data-k="' + k + '" aria-pressed="' + (k === dia) + '">' + DIAS_CURTOS[i] + '<b>' + d.getDate() + '</b>' + (pzDia.length ? '<i class="pz-dot" style="background:' + tipoPrazo(pzDia[0].tipo)[3] + '" aria-label="' + pzDia.length + ' prazo"></i>' : '') + '</button>';
    }
    h += '</div>';
    const meta = metaSeg(dia);
    const tot = totalDiaSeg(dia, true);
    const tarefas = S.tarefas.filter((t) => ehData(t.data) && !APAGANDO.has(t.id) && (t.data === dia || (dia === hoje && t.data < hoje && !t.feita))).sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
    const planejado = tarefas.filter((t) => !t.feita).reduce((x, t) => x + (t.estMin || 0), 0) * 60;
    h += '<div class="card col"><div class="row between"><span class="bold">Meta do dia</span><button class="link" data-a="editar-meta">Editar</button></div>' +
      '<div class="row" style="align-items:baseline;gap:6px"><span class="display" style="font-size:26px">' + fmtDur(tot) + '</span><span class="small muted">' + (meta ? 'de ' + fmtDur(meta) : 'sem meta neste dia') + '</span>' + (Array.isArray(S.metas.porDia) ? '<span class="tiny muted" style="margin-left:auto">meta de ' + DIAS_LONGOS[keyParaData(dia).getDay()] + '</span>' : '') + '</div>' +
      (meta ? '<div class="barra"><div style="width:' + clamp(100 * tot / meta, 0, 100).toFixed(1) + '%"></div></div>' : '') +
      (planejado ? '<div class="small ' + (meta && planejado > Math.max(0, meta - tot) ? '' : 'muted') + '" style="' + (meta && planejado > Math.max(0, meta - tot) ? 'color:var(--amarelo-texto);font-weight:700' : '') + '">Planejado nas tarefas: ' + fmtDur(planejado) + (meta ? (planejado > Math.max(0, meta - tot) ? ' · passa do que falta para a meta' : ' · cabe na meta') : '') + '</div>' : '') +
      '<div class="lemb-meta"><div class="row" style="gap:8px">' + svg(I.bell, 18) + '<span class="bold small" style="flex:1">Lembrete da meta</span><span class="sw"><input type="checkbox" class="check" role="switch" data-input="lembrete-ativo" ' + (S.config.lembrete.ativo ? 'checked' : '') + ' aria-label="Ligar lembrete da meta"><span class="sw-trilho" aria-hidden="true"></span></span></div>' +
      '<div class="lemb-meta-hora small"><span>Às</span>' + campoHora(S.config.lembrete.hora, 'lembrete-hora', '', 'Hora do lembrete') + '<span class="muted">se a meta do dia não estiver batida</span></div></div></div>';

    const seg = segunda(keyParaData(dia));
    h += '<div class="card col"><div class="bold">Metas da semana por categoria</div>';
    S.categorias.forEach((c) => {
      const t = tons(c.cor), sem = totalCatSemana(c.id, seg);
      if (c.metaSemanalMin) {
        h += '<div class="col" style="gap:4px"><div class="row between small"><span class="bold" style="color:' + t.escuro + '">' + esc(c.nome) + '</span><span class="muted">' + fmtDur(sem) + ' / ' + fmtDur(c.metaSemanalMin * 60) + '</span></div><div class="barra" style="height:6px;background:' + t.claro + '"><div style="background:' + c.cor + ';width:' + clamp(100 * sem / (c.metaSemanalMin * 60), 0, 100).toFixed(1) + '%"></div></div></div>';
      } else {
        h += '<div class="row between small"><span class="bold" style="color:' + t.escuro + '">' + esc(c.nome) + '</span><button class="link" data-a="editar-cat" data-id="' + c.id + '">+ Definir meta</button></div>';
      }
    });
    if (!S.categorias.length) h += '<div class="small muted">Crie categorias no Início.</div>';
    h += '</div>';

    h += '<div class="card col" style="gap:2px"><div class="bold" style="padding-bottom:6px">Para estudar ' + (dia === hoje ? 'hoje' : 'em ' + keyParaData(dia).getDate() + '/' + pad(keyParaData(dia).getMonth() + 1)) + '</div>';
    const pzDoDia = (S.prazos || []).filter((p) => p.data === dia);
    if (pzDoDia.length) h += '<div class="col" style="gap:6px;padding-bottom:8px">' + pzDoDia.map((p) => linhaPrazo(p, false)).join('') + '</div>';
    if (!tarefas.length) h += '<div class="vazio-convite"><span class="bold">' + (S.tarefas.length ? 'Nada planejado para ' + (dia === hoje ? 'hoje' : 'este dia') : 'Planeje sua primeira tarefa') + '</span><span class="small muted">Escreva o que quer estudar' + (dia === hoje ? ' hoje' : ' neste dia') + ' e, se quiser, o assunto e o tempo.</span><button class="btn peq" data-a="focar-nova-tarefa">+ Nova tarefa</button></div>';
    tarefas.forEach((t) => {
      const info = t.assuntoId ? acharAssunto(t.assuntoId) : null;
      const tt = info ? tons(info.cat.cor) : null;
      const atrasada = t.data < dia;
      const rodando = S.atual && S.atual.tarefaId === t.id;
      h += '<div class="lista-item tarefa"><span class="ck"><input type="checkbox" class="check" data-input="tarefa" data-id="' + t.id + '" ' + (t.feita ? 'checked' : '') + ' aria-label="Concluir: ' + esc(t.texto) + '">' + CK_SVG + '</span>' +
        '<span style="flex:1;min-width:0"><button type="button" class="tarefa-txt" data-a="tarefa-editar" data-id="' + t.id + '" aria-label="Editar: ' + esc(t.texto) + '" style="' + (t.feita ? 'text-decoration:line-through;color:var(--ink-3)' : '') + '">' + esc(t.texto) + '</button>' +
        '<span class="tarefa-meta">' + (atrasada ? '<span class="tag-atraso">de ' + (diaKey(addDias(keyParaData(dia), -1)) === t.data ? 'ontem' : keyParaData(t.data).getDate() + '/' + pad(keyParaData(t.data).getMonth() + 1)) + '</span>' : '') +
        (info ? '<span class="tiny" style="background:' + tt.claro + ';color:' + tt.escuro + ';padding:2px 8px;border-radius:999px">' + esc(info.assunto.nome) + '</span>' : '') +
        (t.estMin ? '<span class="tiny muted">' + svg(I.clock, 12) + ' ' + fmtDur(t.estMin * 60) + '</span>' : '') +
        (t.link ? '<a class="tarefa-link" href="' + esc(t.link) + '" target="_blank" rel="noopener noreferrer">' + svg(I.link, 12) + ' Abrir material</a>' : '') +
        '</span>' + (!t.feita && (t.data <= hoje || t.aAgendar) ? '<span class="tarefa-acoes">' +
        (t.data <= hoje ? '<button class="ag-voltar" data-a="adiar-tarefa" data-id="' + t.id + '" aria-label="Adiar para amanhã: ' + esc(t.texto) + '">→ Adiar para amanhã</button>' : '') +
        (t.aAgendar ? '<button class="ag-voltar" data-a="desagendar" data-id="' + t.id + '" aria-label="Devolver para A agendar: ' + esc(t.texto) + '">↩ Desagendar</button>' : '') + '</span>' : '') + '</span>' +
        (info && !t.feita ? '<button class="play" style="background:' + (rodando ? info.cat.cor : tt.claro) + ';color:' + (rodando ? '#fff' : tt.escuro) + '" data-a="play-tarefa" data-id="' + t.id + '" aria-label="Estudar agora: ' + esc(t.texto) + '">' + svg(rodando ? I.clock : I.play) + '</button>' : '') +
        '<button class="icon-btn" style="width:36px;height:36px;background:transparent" data-a="apagar-tarefa" data-id="' + t.id + '" aria-label="Apagar tarefa">' + svg(I.x, 16) + '</button></div>';
    });
    const pendHoje = dia === hoje ? tarefas.filter((t) => !t.feita).length : 0;
    if (pendHoje) h += '<button class="link small pl-levar" data-a="adiar-todas">Levar as não feitas para amanhã (' + pendHoje + ')</button>';
    h += '<form class="col" data-form="tarefa" style="border-top:1px solid var(--line-2);padding-top:10px;margin-top:4px"><input name="texto" placeholder="Nova tarefa, ex.: ler capítulo 2" aria-label="Nova tarefa" class="campo-linha" required>' +
      '<div class="row"><select name="assunto" aria-label="Assunto (opcional)" class="campo-linha" style="flex:1;min-width:0;padding:0 10px"><option value="">Sem assunto</option>' +
      S.categorias.map((c) => '<optgroup label="' + esc(c.nome) + '">' + c.assuntos.map((a) => '<option value="' + a.id + '">' + esc(a.nome) + '</option>').join('') + '</optgroup>').join('') +
      '</select><select name="est" aria-label="Tempo estimado" class="campo-linha" style="width:96px;padding:0 6px"><option value="">Tempo</option>' + [15, 25, 30, 40, 45, 60, 90, 120, 180].map((n) => '<option value="' + n + '">' + fmtDur(n * 60) + '</option>').join('') + '</select></div><div class="row" style="gap:8px"><button class="btn peq" type="submit">Adicionar tarefa</button><button class="btn peq claro" type="button" data-a="prazo-novo" data-k="' + dia + '">+ Prova ou prazo</button></div></form></div>';
    h += cartaoPlanos();
    return h;
  }

  function telaCadernos() {
    if (window.EstudosCadernos) return window.EstudosCadernos.render(rotaParam());
    return '<h1>Cadernos</h1><div class="card col" style="gap:10px"><div class="row"><span class="logo" style="width:48px;height:48px;border-radius:14px">' + svg(I.caderno, 24) + '</span><div><div class="bold">Os cadernos chegam na etapa 3</div><div class="small muted">Primeiro deixamos o timer e as metas redondinhos.</div></div></div>' +
      '<div class="small">Vai ter: texto digitado, escrita à mão, PDFs, imagens, qualquer arquivo, áudio, links, flashcards, questionários, mapa mental, checklist, tabela, adesivos, modelos de página e capas com emoji, tudo igual no celular, tablet e computador.</div></div>';
  }

  function telaStats() {
    let h = '<h1>Estatísticas</h1>';
    h += '<div class="seg" role="group" aria-label="Período">' + [['dia', 'Dia'], ['semana', 'Semana'], ['mes', 'Mês']].map((p) => '<button class="' + (ui.statsAba === p[0] ? 'on' : '') + '" data-a="stats-aba" data-v="' + p[0] + '" aria-pressed="' + (ui.statsAba === p[0]) + '">' + p[1] + '</button>').join('') + '</div>';
    if (ui.statsAba === 'dia') h += statsDia();
    else if (ui.statsAba === 'mes') h += statsMes();
    else h += statsSemana();
    return h;
  }
  function navPeriodo(acao, rotulo, podeAvancar) {
    return '<div class="row between"><button class="icon-btn" data-a="' + acao + '" data-d="-1" aria-label="Anterior">' + svg(I.back, 18) + '</button><span class="small bold">' + rotulo + '</span><button class="icon-btn" data-a="' + acao + '" data-d="1" aria-label="Próximo" ' + (podeAvancar ? '' : 'disabled style="opacity:.3"') + '>' + svg(I.chevR, 18) + '</button></div>';
  }
  function statsDia() {
    const k = ui.statsDia || diaKey();
    const d = keyParaData(k);
    const hoje = k === diaKey();
    const lista = sessoesEntre(d.getTime(), addDias(d, 1).getTime()).slice().sort((a, b) => a.inicio - b.inicio);
    let h = navPeriodo('stats-dia', hoje ? 'Hoje' : capital(DIAS_LONGOS[d.getDay()]) + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()], !hoje);
    h += '<div class="card"><div class="small muted">' + d.getDate() + ' de ' + MESES[d.getMonth()] + '</div><div class="display" style="font-size:24px">' + fmtDur(totalDiaSeg(k, hoje)) + ' · ' + lista.length + (lista.length === 1 ? ' sessão' : ' sessões') + '</div></div>';
    h += '<h2>Diário de estudos</h2>';
    if (!lista.length) h += '<div class="card vazio">Nenhuma sessão neste dia.</div>';
    lista.forEach((s) => {
      const t = tons(corSessao(s));
      h += '<button class="card col" style="gap:4px;border:none;text-align:left;width:100%" data-a="ver-sessao" data-id="' + s.id + '"><div class="row between small"><span class="bold" style="color:' + t.escuro + '">' + esc(nomeAssuntoSessao(s)) + (s.pomodoros ? ' · pomodoro ×' + s.pomodoros : '') + '</span><span class="muted">' + fmtHora(s.inicio) + ' · ' + fmtDur(s.duracaoSeg) + '</span></div>' +
        '<div style="font-size:14px;' + (s.nota ? '' : 'color:var(--ink-3)') + '">' + (s.nota ? esc(s.nota) : 'Sem anotação · toque para escrever') + '</div></button>';
    });
    return h;
  }
  function statsSemana() {
    const seg = addDias(segunda(new Date()), 7 * ui.statsSemana);
    const fim = addDias(seg, 7);
    const lista = sessoesEntre(seg.getTime(), fim.getTime());
    const atualNaSemana = S.atual && S.atual.inicio >= seg.getTime() && S.atual.inicio < fim.getTime();
    const total = somaSeg(lista) + (atualNaSemana ? vivoSeg() : 0);
    const diasPassados = ui.statsSemana === 0 ? ((new Date().getDay() + 6) % 7) + 1 : 7;
    let h = navPeriodo('stats-sem', ui.statsSemana === 0 ? 'Esta semana' : seg.getDate() + '/' + pad(seg.getMonth() + 1) + ' a ' + addDias(seg, 6).getDate() + '/' + pad(addDias(seg, 6).getMonth() + 1), ui.statsSemana < 0);
    h += '<div class="grid2"><div class="card"><div class="small muted">Total da semana</div><div class="display" style="font-size:24px">' + fmtDur(total) + '</div></div><div class="card"><div class="small muted">Média por dia</div><div class="display" style="font-size:24px">' + fmtDur(total / diasPassados) + '</div></div></div>';
    const porDiaCat = [];
    let max = 0;
    for (let i = 0; i < 7; i++) {
      const di = addDias(seg, i), df = addDias(seg, i + 1);
      const m = {};
      sessoesEntre(di.getTime(), df.getTime()).forEach((s) => { const c = corSessao(s); m[c] = (m[c] || 0) + s.duracaoSeg; });
      if (S.atual && S.atual.inicio >= di.getTime() && S.atual.inicio < df.getTime()) { const c = (S.categorias.find((x) => x.id === S.atual.categoriaId) || {}).cor || '#5F5E5A'; m[c] = (m[c] || 0) + vivoSeg(); }
      porDiaCat.push(m);
      max = Math.max(max, Object.values(m).reduce((a, b) => a + b, 0));
    }
    const escala = Math.max(max, 3600);
    h += '<div class="card"><div class="bold" style="margin-bottom:10px">Tempo por dia</div><div class="barras" role="img" aria-label="Tempo estudado por dia da semana">';
    porDiaCat.forEach((m) => {
      const ent = Object.entries(m).filter((e) => e[1] > 0);
      h += '<div class="b">' + (ent.length ? ent.map((e) => '<div style="height:' + (150 * e[1] / escala).toFixed(1) + 'px;background:' + e[0] + '"></div>').join('') : '<div class="zero"></div>') + '</div>';
    });
    const hojeIdx = ui.statsSemana === 0 ? (new Date().getDay() + 6) % 7 : -1;
    h += '</div><div class="dias-lbl">' + DIAS_CURTOS.map((d, i) => '<span' + (i === hojeIdx ? ' style="color:var(--ink);font-weight:700"' : '') + '>' + d + '</span>').join('') + '</div></div>';

    const porCat = {};
    lista.forEach((s) => { const k = s.categoriaId; porCat[k] = porCat[k] || { seg: 0, cor: corSessao(s), nome: nomeCatSessao(s) }; porCat[k].seg += s.duracaoSeg; });
    if (atualNaSemana) { const c = S.categorias.find((x) => x.id === S.atual.categoriaId); if (c) { porCat[c.id] = porCat[c.id] || { seg: 0, cor: c.cor, nome: c.nome }; porCat[c.id].seg += vivoSeg(); } }
    const cats = Object.values(porCat).sort((a, b) => b.seg - a.seg);
    h += '<div class="card col"><div class="bold">Por categoria</div>';
    if (!cats.length) h += '<div class="small muted">Sem estudo nesta semana ainda.</div>';
    else {
      h += '<div class="empilhada">' + cats.map((c) => '<div style="width:' + (100 * c.seg / total).toFixed(2) + '%;background:' + c.cor + '"></div>').join('') + '</div>';
      cats.forEach((c) => { h += '<div class="row small"><span class="dot" style="background:' + c.cor + '"></span><span style="flex:1;font-size:14px">' + esc(c.nome) + '</span><span class="muted">' + fmtDur(c.seg) + ' · ' + Math.round(100 * c.seg / total) + '%</span></div>'; });
    }
    h += '</div>';
    const porAss = {};
    lista.forEach((s) => { porAss[s.assuntoId] = porAss[s.assuntoId] || { seg: 0, cor: corSessao(s), nome: nomeAssuntoSessao(s) }; porAss[s.assuntoId].seg += s.duracaoSeg; });
    const ass = Object.values(porAss).sort((a, b) => b.seg - a.seg).slice(0, 6);
    if (ass.length) {
      h += '<div class="card col"><div class="bold">Assuntos da semana</div>' + ass.map((a) => '<div class="row small"><span class="dot" style="background:' + a.cor + '"></span><span style="flex:1;font-size:14px">' + esc(a.nome) + '</span><span class="muted">' + fmtDur(a.seg) + '</span></div>').join('') + '</div>';
    }
    h += '<button class="btn bloco claro" data-a="abrir-resumo" data-v="' + ui.statsSemana + '">📊 Ver o resumo desta semana</button>';
    return h;
  }
  function statsMes() {
    const base = new Date(); base.setDate(1); base.setHours(0, 0, 0, 0); base.setMonth(base.getMonth() + ui.statsMes);
    const prox = new Date(base); prox.setMonth(prox.getMonth() + 1);
    const lista = sessoesEntre(base.getTime(), prox.getTime());
    const porDia = {};
    lista.forEach((s) => { const k = diaKey(s.inicio); porDia[k] = (porDia[k] || 0) + s.duracaoSeg; });
    const estudados = Object.keys(porDia).filter((k) => porDia[k] >= 60);
    const nDias = Math.round((prox - base) / 86400000);
    let h = navPeriodo('stats-mes', capital(MESES[base.getMonth()]) + ' ' + base.getFullYear(), ui.statsMes < 0);
    h += '<div class="grid2"><div class="card"><div class="small muted">Total no mês</div><div class="display" style="font-size:24px">' + fmtDur(somaSeg(lista)) + '</div></div><div class="card"><div class="small muted">Dias estudados</div><div class="display" style="font-size:24px">' + estudados.length + ' de ' + nDias + '</div></div></div>';
    
    const cores = temaEscuro() ? ['#26223F', '#3D3577', '#6C5FE0', '#A79DFF'] : ['#F1EFF7', '#CFC9FA', '#9A8FF0', '#5B4BDB'], txt = temaEscuro() ? ['#9C98B8', '#DCD8FF', '#FFFFFF', '#1E1B3A'] : ['#6B6785', '#3B2FA8', '#1E1B3A', '#FFFFFF'];
    h += '<div class="card"><div class="cal" style="margin-bottom:6px">' + ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l) => '<div style="height:auto;color:var(--ink-2);font-size:11px">' + l + '</div>').join('') + '</div><div class="cal">';
    const vazios = (base.getDay() + 6) % 7;
    for (let i = 0; i < vazios; i++) h += '<div></div>';
    const hojeK = diaKey();
    for (let dd = 1; dd <= nDias; dd++) {
      const k = diaKey(new Date(base.getFullYear(), base.getMonth(), dd));
      const v = porDia[k] || 0;
      const meta = metaSeg(k) || 3600;
      const nvl = v < 60 ? 0 : v < meta * 0.5 ? 1 : v < meta ? 2 : 3;
      h += '<div style="background:' + cores[nvl] + ';color:' + txt[nvl] + (k === hojeK ? ';box-shadow:inset 0 0 0 2px #1E1B3A' : '') + '" title="' + dd + ': ' + fmtDur(v) + '">' + dd + '</div>';
    }
    h += '</div><div class="legenda">menos' + cores.map((c) => '<span style="background:' + c + '"></span>').join('') + 'mais</div></div>';
    const ini = diaKey(base), fimK = diaKey(addDias(prox, -1));
    const seqMes = maiorSequencia(new Set(estudados), ini, fimK);
    h += '<div class="aviso bold">' + svg(I.flame, 18) + 'Maior sequência do mês: ' + seqMes + (seqMes === 1 ? ' dia' : ' dias seguidos') + '</div>';
    return h;
  }

  function telaConquistas() {
    const r = resumoXP();
    const nv = nivelDe(r.xp);
    const obtidas = new Set(conquistasObtidas());
    let h = '<h1>Conquistas</h1>';
    h += '<div class="hero" style="flex-direction:column;align-items:stretch;gap:10px"><div class="row" style="gap:14px"><div class="logo" style="width:60px;height:60px;border-radius:18px;font-family:Fredoka,sans-serif;font-weight:600;font-size:28px">' + nv.nivel + '</div><div><div class="display" style="font-size:20px">' + nv.titulo + '</div><div class="small muted">Próximo: nível ' + (nv.nivel + 1) + ' · ' + nv.proxTitulo + '</div></div></div>' +
      '<div class="barra" style="height:10px;background:#7D70E6"><div style="width:' + (100 * nv.atual / nv.prox).toFixed(1) + '%;background:#FFC46B"></div></div><div class="small muted">' + nv.atual + ' / ' + nv.prox + ' XP · faltam ' + (nv.prox - nv.atual) + ' XP · total ' + r.xp + ' XP</div></div>';
    h += '<div class="card col" style="gap:6px;font-size:14px"><div class="bold" style="font-size:15px">Como ganhar XP</div>' +
      [['Cada minuto estudado', '+1 XP'], ['Cada pomodoro completo', '+' + XP_POMODORO + ' XP'], ['Bater a meta do dia', '+' + XP_META_DIA + ' XP'], ['Bater a meta semanal de uma categoria', '+' + XP_META_SEMANA + ' XP']].map((x) => '<div class="row between"><span>' + x[0] + '</span><b style="color:var(--amarelo-texto)">' + x[1] + '</b></div>').join('') + '</div>';
    h += '<div class="row between" style="align-items:baseline"><h2>Medalhas</h2><span class="small muted">' + obtidas.size + ' de ' + CONQUISTAS.length + '</span></div><div class="medalhas">';
    CONQUISTAS.forEach((q) => {
      const ok = obtidas.has(q.id), c = COR_MEDALHA[q.cor];
      h += '<div class="medalha ' + (ok ? '' : 'bloq') + '"><div class="ic" style="' + (ok ? 'background:' + c[0] + ';color:' + c[1] : '') + '">' + svg(ok ? I[q.ic] : I.lock) + '</div><span>' + esc(q.nome) + '</span><span class="desc">' + esc(q.desc) + '</span></div>';
    });
    h += '</div>';
    return h;
  }

  function telaAjustes() {
    const p = S.config.pomodoro;
    let h = '<div class="row"><a class="icon-btn" href="#inicio" aria-label="Voltar">' + svg(I.back) + '</a><h1>Ajustes</h1></div>';
    if (!appInstalado()) h += '<div class="card row" style="gap:14px">' + botaoBaixar('instalar', 'Instalar o app neste aparelho') + '<span style="flex:1"><span class="bold">Instalar o app</span><br><span class="small muted">Fica com ícone na tela inicial, abre em tela cheia e funciona sem internet.</span></span></div>';
    h += '<div class="card row between"><span class="bold">Modo escuro</span>' + botaoTema() + '</div>';
    h += '<div class="card col"><label class="campo">Seu nome<input data-input="nome" value="' + esc(S.perfil.nome) + '" placeholder="Como você quer ser chamada?" autocomplete="given-name"></label></div>';
    h += '<div class="card col"><div class="bold">Conta e sincronização</div>';
    if (SYNC_ATIVO) {
      h += '<div class="small">' + (Sync.user ? 'Conectada como <b>' + esc(Sync.user.email) + '</b>' : 'Sem conexão agora (usando os dados salvos neste aparelho).') + '</div>' +
        '<div class="small muted" id="sync-status">' + (Sync.status === 'enviando' ? '<span class="giro" aria-hidden="true"></span> ' : '') + esc(Sync.textoStatus()) + '</div>' +
        '<div class="row"><button class="btn peq claro" data-a="sincronizar">Sincronizar agora</button><button class="btn peq contorno" data-a="sair">Sair</button></div>';
    } else {
      h += '<div class="small">Modo local: tudo fica salvo só neste aparelho e navegador. Para usar o mesmo progresso no iPhone, no tablet e no computador (e para a dupla), siga o GUIA que veio com o app para ligar a sincronização com o Supabase.</div>';
    }
    h += '</div>';
    h += '<div class="card col"><div class="bold">Pomodoro padrão</div><div class="grid2">' +
      [['foco', 'Foco (min)', 1, 180], ['pausa', 'Pausa (min)', 1, 60], ['longa', 'Pausa longa (min)', 1, 90], ['ciclos', 'Pausa longa a cada', 2, 12]].map((c) => '<label class="campo">' + c[1] + '<input type="number" inputmode="numeric" min="' + c[2] + '" max="' + c[3] + '" value="' + p[c[0]] + '" data-cfg-pomo="' + c[0] + '"></label>').join('') + '</div>' +
      '<label class="row" style="font-size:14px"><span style="flex:1">Manter a tela ligada durante a sessão</span><span class="sw"><input type="checkbox" class="check" role="switch" data-input="tela-ligada" ' + (S.config.telaLigada ? 'checked' : '') + '><span class="sw-trilho" aria-hidden="true"></span></span></label>' +
      '<label class="row" style="font-size:14px"><span style="flex:1">Tocar alarme no fim do pomodoro e do intervalo</span><span class="sw"><input type="checkbox" class="check" role="switch" data-input="alarme" ' + (S.config.alarme !== false ? 'checked' : '') + '><span class="sw-trilho" aria-hidden="true"></span></span></label>' +
      '<button class="btn peq claro" style="align-self:flex-start" data-a="testar-alarme">Testar alarme</button></div>';
    h += cartaoLembretes();
    h += '<div class="card col"><div class="bold">Importar plano de estudos</div><div class="small muted">Coloca no Planner as tarefas de um plano (arquivo .estudos.json) e cria a categoria, os assuntos e a meta semanal dele. Tarefas sem data vão para "A agendar", no Planner.</div>' +
      '<div class="row" style="flex-wrap:wrap"><label class="btn peq claro">Escolher arquivo<input type="file" accept="application/json,.json" data-input="importar-plano" class="sr-only"></label><button class="btn peq contorno" data-a="colar-plano">Colar texto do plano</button></div>' +
      (S.planos || []).map((pl) => {
        const ts = S.tarefas.filter((t) => (planoDaTarefa(t) || {}).base === pl.base);
        const falta = ts.filter(semAgenda).length, agendadas = ts.length - falta;
        return '<div class="row between small" style="border-top:1px solid var(--line-2);padding-top:8px;align-items:flex-start;gap:8px"><span style="min-width:0"><b>' + esc(pl.nome) + '</b><br><span class="muted">' + ts.filter((t) => t.feita).length + ' de ' + ts.length + ' tarefas feitas</span>' +
          (ts.some((t) => t.aAgendar) ? '<br><span class="muted">' + agendadas + (agendadas === 1 ? ' agendada' : ' agendadas') + ' · ' + (falta ? (falta === 1 ? 'falta 1' : 'faltam ' + falta) : 'nenhuma faltando') + '</span>' + (falta ? ' <a class="link" href="#agendar">Agendar</a>' : '') : '') +
          '</span><button class="link" data-a="remover-plano" data-id="' + esc(pl.base) + '" style="flex-shrink:0">Remover pendentes</button></div>';
      }).join('') + '</div>';
    h += '<div class="card col"><div class="bold">Cópia de segurança</div><div class="small muted">Baixe um arquivo com tudo (sessões, metas, categorias) e restaure quando quiser.</div><div class="row"><button class="btn peq claro" data-a="backup">Baixar cópia</button><label class="btn peq contorno">Restaurar<input type="file" accept="application/json,.json" data-input="restaurar" class="sr-only"></label></div></div>';
    h += '<div class="small muted" style="text-align:center">Estudos · versão ' + VERSAO + '</div>';
    return h;
  }

  function telaLogin() {
    const criar = ui.loginAba === 'criar';
    // formulário baseado em Uiverse.io, por Praashoo7 (nas cores do app)
    const ICONE_ARROBA = '<path d="M13.106 7.222c0-2.967-2.249-5.032-5.482-5.032-3.35 0-5.646 2.318-5.646 5.702 0 3.493 2.235 5.708 5.762 5.708.862 0 1.689-.123 2.304-.335v-.862c-.43.199-1.354.328-2.29.328-2.926 0-4.813-1.88-4.813-4.798 0-2.844 1.921-4.881 4.594-4.881 2.735 0 4.608 1.688 4.608 4.156 0 1.682-.554 2.769-1.416 2.769-.492 0-.772-.28-.772-.76V5.206H8.923v.834h-.11c-.266-.595-.881-.964-1.6-.964-1.4 0-2.378 1.162-2.378 2.823 0 1.737.957 2.906 2.379 2.906.8 0 1.415-.39 1.709-1.087h.11c.081.67.703 1.148 1.503 1.148 1.572 0 2.57-1.415 2.57-3.643zm-7.177.704c0-1.197.54-1.907 1.456-1.907.93 0 1.524.738 1.524 1.907S8.308 9.84 7.371 9.84c-.895 0-1.442-.725-1.442-1.914z"/>';
    const ICONE_CADEADO = '<path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2zm3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/>';
    const ICONE_PESSOA = '<path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-5 6s-1 0-1-1 1-4 6-4 6 3 6 4-1 1-1 1H3z"/>';
    const campo = (icone, input) => '<label class="login-campo"><svg class="login-ic" viewBox="0 0 16 16" aria-hidden="true">' + icone + '</svg>' + input + '</label>';
    return '<div class="login"><form class="login-form" data-form="login">' +
      '<div class="login-topo"><div class="login-logo">' + svg(I.broto, 34) + '</div><h1 class="login-titulo">Estudos</h1>' +
      '<p class="login-sub">' + (criar ? 'Crie sua conta para salvar seu progresso.' : 'Cronômetro, metas e XP. Sozinha ou em dupla.') + '</p></div>' +
      (ui.loginErro ? '<div class="erro" role="alert">' + esc(ui.loginErro) + '</div>' : '') +
      (ui.loginInfo ? '<div class="aviso" role="status">' + esc(ui.loginInfo) + '</div>' : '') +
      (criar ? campo(ICONE_PESSOA, '<input name="nome" autocomplete="given-name" placeholder="Seu nome" aria-label="Seu nome" required>') : '') +
      campo(ICONE_ARROBA, '<input name="email" type="email" autocomplete="email" placeholder="E-mail" aria-label="E-mail" required>') +
      campo(ICONE_CADEADO, '<input name="senha" type="password" autocomplete="' + (criar ? 'new-password' : 'current-password') + '" minlength="6" placeholder="Senha" aria-label="Senha" required>') +
      '<div class="login-btns">' +
      '<button class="login-btn1" type="submit" ' + (ui.carregando ? 'disabled' : '') + '>' + (ui.carregando ? '<span class="giro" aria-hidden="true"></span>' + (criar ? 'Criando…' : 'Entrando…') : criar ? 'Criar conta' : 'Entrar') + '</button>' +
      '<button class="login-btn2" type="button" data-a="login-aba" data-v="' + (criar ? 'entrar' : 'criar') + '">' + (criar ? 'Já tenho conta' : 'Criar conta') + '</button>' +
      '</div>' +
      (!criar ? '<button type="button" class="login-esqueci" data-a="esqueci">Esqueci a senha</button>' : '<div class="login-fim"></div>') +
      '</form></div>';
  }

  // ====================================================================
  // Modais
  // ====================================================================
  let rascunho = null;
  function abrirModal(html) {
    $('#modal-root').innerHTML = '<div class="modal-fundo" data-fundo="1"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
    const f = $('#modal-root input, #modal-root textarea');
    if (f && window.matchMedia('(min-width: 600px)').matches) f.focus();
  }
  function fecharModal() {
    $('#modal-root').innerHTML = ''; rascunho = null;
    if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(false); }
  }
  let confirmResolver = null;
  // neutro: para confirmar algo que não apaga nada (importar, restaurar); aí o botão é roxo, não vermelho
  function confirmar(texto, botao, neutro) {
    if (confirmResolver) { const r = confirmResolver; confirmResolver = null; r(false); }
    return new Promise((res) => {
      confirmResolver = res;
      $('#modal-root').innerHTML = '<div class="modal-fundo" data-fundo="1"><div class="modal" role="alertdialog" aria-modal="true"><div class="bold" style="font-size:17px">' + esc(texto) + '</div><button class="btn ' + (neutro ? '' : 'perigo ') + 'bloco" data-a="conf-sim">' + esc(botao) + '</button><button class="btn contorno bloco" data-a="conf-nao">Cancelar</button></div></div>';
    });
  }

  function modalCategoria() {
    const c = rascunho;
    let h = '<div class="row between"><h2>' + (c.nova ? 'Nova categoria' : 'Editar categoria') + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>';
    h += '<label class="campo">Nome<input data-rasc="nome" value="' + esc(c.nome) + '" placeholder="Ex.: Faculdade"></label>';
    h += '<div class="campo">Cor<div class="cores">' + PALETA.map((p) => '<button type="button" class="' + (c.cor === p.cor ? 'on' : '') + '" style="background:' + p.cor + '" data-a="rasc-cor" data-v="' + p.cor + '" aria-label="' + p.nome + '" aria-pressed="' + (c.cor === p.cor) + '"></button>').join('') + '</div></div>';
    h += '<div class="campo">Meta semanal (0 = sem meta)<div class="row"><input type="number" min="0" max="100" inputmode="numeric" data-rasc="metaH" value="' + Math.floor(c.metaSemanalMin / 60) + '" aria-label="Horas" style="width:90px"> h <input type="number" min="0" max="59" step="5" inputmode="numeric" data-rasc="metaM" value="' + (c.metaSemanalMin % 60) + '" aria-label="Minutos" style="width:90px"> min</div></div>';
    h += '<div class="campo">Assuntos';
    c.assuntos.forEach((a, i) => { h += '<div class="row"><input data-rasc-assunto="' + i + '" value="' + esc(a.nome) + '" aria-label="Nome do assunto"><button type="button" class="icon-btn" style="background:var(--bg)" data-a="rasc-del-assunto" data-i="' + i + '" aria-label="Remover assunto">' + svg(I.x, 16) + '</button></div>'; });
    h += '<button type="button" class="link" style="align-self:flex-start" data-a="rasc-add-assunto">+ Adicionar assunto</button></div>';
    h += '<button class="btn bloco" data-a="salvar-cat">Salvar</button>';
    if (!c.nova) h += '<button class="btn perigo bloco" data-a="apagar-cat">Apagar categoria</button><div class="tiny muted" style="text-align:center">Apagar não remove o tempo já estudado das estatísticas.</div>';
    abrirModal(h);
  }

  function modalNovoAssunto(catId) {
    const c = S.categorias.find((x) => x.id === catId);
    abrirModal('<div class="row between"><h2>Novo assunto em ' + esc(c.nome) + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
      '<form class="col" data-form="assunto" data-cat="' + c.id + '"><label class="campo">Nome do assunto<input name="nome" placeholder="Ex.: Anatomia" required></label><button class="btn bloco" type="submit">Adicionar</button></form>');
  }

  function modalMeta(modo) {
    const porDia = Array.isArray(S.metas.porDia) && S.metas.porDia.length === 7;
    if (!modo) modo = porDia ? 'dias' : 'igual';
    const m = S.metas.diariaMin || 0;
    const nomes = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
    const hm = (nome, v) => '<input name="h' + nome + '" type="number" min="0" max="16" inputmode="numeric" value="' + Math.floor(v / 60) + '" aria-label="Horas" style="width:64px"> h <input name="m' + nome + '" type="number" min="0" max="59" step="5" inputmode="numeric" value="' + (v % 60) + '" aria-label="Minutos" style="width:64px"> min';
    let h = '<div class="row between"><h2>Meta do dia</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>';
    h += '<div class="seg" role="group" aria-label="Tipo de meta"><button type="button" class="' + (modo === 'igual' ? 'on' : '') + '" data-a="meta-modo" data-v="igual">Igual todo dia</button><button type="button" class="' + (modo === 'dias' ? 'on' : '') + '" data-a="meta-modo" data-v="dias">Uma por dia</button></div>';
    h += '<form class="col" data-form="meta" data-modo="' + modo + '">';
    if (modo === 'igual') {
      h += '<div class="campo meta-linha">Todos os dias<div class="row">' + hm('', m) + '</div></div>';
    } else {
      const arr = porDia ? S.metas.porDia : new Array(7).fill(m);
      nomes.forEach((n, i) => { h += '<div class="row between meta-linha"><span class="bold" style="font-size:14px">' + n + '</span><span class="row" style="gap:6px;font-size:14px">' + hm(String(i), arr[i] || 0) + '</span></div>'; });
    }
    h += '<div class="small muted">0h 0min deixa o dia sem meta (bom para folgas e dias de estágio).</div><button class="btn bloco" type="submit">Salvar meta</button></form>';
    abrirModal(h);
  }

  function modalSessao(id) {
    const s = S.sessoes.find((x) => x.id === id);
    if (!s) return;
    const d = new Date(s.inicio);
    abrirModal('<div class="row between"><h2>' + esc(nomeAssuntoSessao(s)) + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
      '<div class="small muted">' + d.getDate() + ' de ' + MESES[d.getMonth()] + ' · ' + fmtHora(s.inicio) + ' · ' + fmtDur(s.duracaoSeg) + (s.pomodoros ? ' · ' + s.pomodoros + ' pomodoros' : '') + ' · +' + xpSessao(s) + ' XP</div>' +
      '<form class="col" data-form="sessao" data-id="' + s.id + '"><label class="campo">Anotação<textarea name="nota" placeholder="O que você fez nesta sessão?">' + esc(s.nota) + '</textarea></label><button class="btn bloco" type="submit">Salvar anotação</button></form>' +
      '<button class="btn perigo bloco" data-a="apagar-sessao" data-id="' + s.id + '">Apagar sessão</button>');
  }

  // ====================================================================
  // Provas e prazos
  // ====================================================================
  const TIPOS_PRAZO = [
    ['prova', 'Prova', '📝', '#C2412F'], ['trabalho', 'Trabalho acadêmico', '📄', '#5B4BDB'], ['projeto', 'Projeto', '🛠️', '#138A6E'],
    ['casa', 'Tarefa de casa', '🏠', '#E08A00'], ['apresentacao', 'Apresentação', '🎤', '#C2417A'], ['entrega', 'Entrega', '📦', '#2F6FB5'], ['outro', 'Outro', '📌', '#6B6880']
  ];
  const tipoPrazo = (k) => TIPOS_PRAZO.find((t) => t[0] === k) || TIPOS_PRAZO[TIPOS_PRAZO.length - 1];
  const diasAte = (k) => Math.round((keyParaData(k) - keyParaData(diaKey())) / 86400000);
  function contagem(p) {
    if (p.feito) return { txt: 'Feito', cls: 'pz-feito' };
    const d = diasAte(p.data);
    if (d < 0) return { txt: (d === -1 ? 'Era ontem' : 'Atrasado ' + (-d) + ' dias'), cls: 'pz-atraso' };
    if (d === 0) return { txt: 'Hoje' + (p.hora ? ' · ' + p.hora : ''), cls: 'pz-hoje' };
    if (d === 1) return { txt: 'Amanhã' + (p.hora ? ' · ' + p.hora : ''), cls: 'pz-amanha' };
    if (d <= 7) return { txt: 'Em ' + d + ' dias', cls: 'pz-perto' };
    return { txt: 'Em ' + d + ' dias', cls: 'pz-longe' };
  }
  const dataCurta = (k) => { const d = keyParaData(k); return DIAS_LONGOS[d.getDay()].slice(0, 3) + ', ' + d.getDate() + '/' + pad(d.getMonth() + 1); };
  function proximosPrazos() {
    const hoje = diaKey();
    return (S.prazos || []).filter((p) => !p.feito && p.data >= diaKey(addDias(new Date(), -14))).sort((a, b) => (a.data + (a.hora || '99')).localeCompare(b.data + (b.hora || '99'))).filter((p) => p.data >= hoje || diasAte(p.data) >= -14);
  }
  function linhaPrazo(p, compacta) {
    const t = tipoPrazo(p.tipo), c = contagem(p);
    const cat = S.categorias.find((x) => x.id === p.categoriaId);
    return '<div class="pz-item' + (p.feito ? ' feito' : '') + '" style="--pz:' + t[3] + '">' +
      (compacta ? '' : '<span class="ck"><input type="checkbox" class="check" data-input="prazo-feito" data-id="' + p.id + '" ' + (p.feito ? 'checked' : '') + ' aria-label="Marcar como feito: ' + esc(p.titulo) + '">' + CK_SVG + '</span>') +
      '<button class="pz-corpo" data-a="prazo-editar" data-id="' + p.id + '"><span class="pz-emoji" aria-hidden="true">' + t[2] + '</span><span style="flex:1;min-width:0"><span class="pz-titulo">' + esc(p.titulo) + '</span>' +
      '<span class="tiny muted">' + t[1] + ' · ' + dataCurta(p.data) + (p.hora ? ' às ' + p.hora : '') + (cat ? ' · ' + esc(cat.nome) : '') + '</span></span>' +
      '<span class="pz-conta ' + c.cls + '">' + c.txt + '</span></button></div>';
  }
  function cardPrazosInicio() {
    const lista = proximosPrazos().filter((p) => diasAte(p.data) <= 30);
    if (!lista.length) return '';
    return '<div class="card col" style="gap:8px"><div class="row between"><span class="bold">Provas e prazos</span><a class="link small" href="#prazos">Ver todos</a></div>' + lista.slice(0, 3).map((p) => linhaPrazo(p, true)).join('') +
      (lista.length > 3 ? '<a class="tiny muted" href="#prazos">e mais ' + (lista.length - 3) + '</a>' : '') + '</div>';
  }
  function telaPrazos() {
    const aba = ui.prazosAba || 'proximos';
    let h = '<div class="row between"><div class="row"><a class="icon-btn" href="#planner" aria-label="Voltar">' + svg(I.back) + '</a><h1>Provas e prazos</h1></div><button class="btn peq" data-a="prazo-novo">+ Novo</button></div>';
    h += '<div class="seg" role="group" aria-label="Mostrar"><button class="' + (aba === 'proximos' ? 'on' : '') + '" data-a="prazos-aba" data-v="proximos">Próximos</button><button class="' + (aba === 'feitos' ? 'on' : '') + '" data-a="prazos-aba" data-v="feitos">Feitos e passados</button></div>';
    const todos = (S.prazos || []).slice().sort((a, b) => (a.data + (a.hora || '99')).localeCompare(b.data + (b.hora || '99')));
    const hoje = diaKey();
    const lista = aba === 'proximos' ? todos.filter((p) => !p.feito && (p.data >= hoje || diasAte(p.data) >= -14)) : todos.filter((p) => p.feito || diasAte(p.data) < -14).reverse();
    if (!lista.length) {
      h += '<div class="card vazio">' + (aba === 'proximos' ? 'Nenhuma prova ou prazo marcado. Toque em <b>+ Novo</b> para marcar uma prova, um trabalho, um projeto ou uma tarefa de casa.' : 'Nada por aqui ainda.') + '</div>';
      return h;
    }
    let mesAtual = '';
    lista.forEach((p) => {
      const d = keyParaData(p.data), m = capital(MESES[d.getMonth()]) + (d.getFullYear() !== new Date().getFullYear() ? ' de ' + d.getFullYear() : '');
      if (m !== mesAtual) { if (mesAtual) h += '</div>'; mesAtual = m; h += '<div class="small bold muted" style="margin-top:4px">' + m + '</div><div class="card col" style="gap:6px">'; }
      h += linhaPrazo(p, false);
    });
    h += '</div>';
    return h;
  }
  // ====================================================================
  // Calendário para escolher data (baseado em Uiverse.io, por dexter-st), nas cores do app
  // Substitui o calendário do navegador. Cada calendário tem um id; o valor vai num input escondido.
  // ====================================================================
  const CDT = {};
  const CDT_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  // recolhe: o calendário fica fechado e abre ao tocar no campo (fecha sozinho ao escolher o dia)
  function cdtNovo(id, k, opc) {
    if (!ehData(k)) k = diaKey();
    const d = keyParaData(k);
    CDT[id] = Object.assign({ sel: k, mes: new Date(d.getFullYear(), d.getMonth(), 1), recolhe: false, aberto: true, prefixo: '' }, opc || {});
    if (CDT[id].recolhe) CDT[id].aberto = false;
  }
  const cdtNome = (k) => (k === diaKey() ? 'hoje' : dataCurta(k));
  function cdtResumo(k) {
    const nt = S.tarefas.filter((t) => t.data === k && !t.feita).length;
    const np = (S.prazos || []).filter((p) => p.data === k && !p.feito).length;
    const partes = [];
    if (nt) partes.push(nt + (nt === 1 ? ' tarefa' : ' tarefas'));
    if (np) partes.push(np + (np === 1 ? ' prova ou prazo' : ' provas ou prazos'));
    return partes.join(' · ') || 'Nada planejado';
  }
  // valor escondido que vai junto com o formulário (attrs: ex. data-input para avisar mudanças)
  function cdtValor(id, nome, attrs) { return '<input type="hidden" name="' + nome + '" value="' + CDT[id].sel + '" data-cdt-valor="' + id + '"' + (attrs ? ' ' + attrs : '') + '>'; }
  function cdtCampo(id) {
    const st = CDT[id];
    return '<button type="button" class="cdt-campo" data-a="cdt-abrir" data-cal="' + id + '" data-cdt-campo="' + id + '" aria-expanded="' + st.aberto + '">' + svg(I.cal, 18) + '<span>' + capital(cdtNome(st.sel)) + (st.sel === diaKey() ? ', ' + dataCurta(st.sel).split(', ')[1] : '') + '</span>' + svg(I.chevR, 16) + '</button>';
  }
  function cdtPainel(id) { return '<div class="cdt-lugar" data-cdt="' + id + '">' + (CDT[id].aberto ? cdtMiolo(id) : '') + '</div>'; }
  function cdtMiolo(id) {
    const st = CDT[id], hoje = diaKey(), m = st.mes;
    const ini = (m.getDay() + 6) % 7, nDias = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const ocupados = new Set(S.tarefas.filter((t) => ehData(t.data) && !t.feita).map((t) => t.data).concat((S.prazos || []).filter((p) => !p.feito).map((p) => p.data)));
    let h = '<div class="cdt"><span class="cdt-canto c1" aria-hidden="true"></span><span class="cdt-canto c2" aria-hidden="true"></span><span class="cdt-ano">' + m.getFullYear() + '</span>' +
      '<div class="cdt-topo"><span class="cdt-mes">' + CDT_MESES[m.getMonth()] + '</span>' +
      '<button type="button" class="cdt-seta" data-a="cdt-mes" data-cal="' + id + '" data-d="-1" aria-label="Mês anterior">' + svg(I.back, 18) + '</button>' +
      '<button type="button" class="cdt-seta" data-a="cdt-mes" data-cal="' + id + '" data-d="1" aria-label="Próximo mês">' + svg(I.chevR, 18) + '</button></div>' +
      '<div class="cdt-grade">' + ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((s) => '<span class="cdt-sem" aria-hidden="true">' + s + '</span>').join('');
    for (let i = 0; i < ini; i++) h += '<span></span>';
    for (let d = 1; d <= nDias; d++) {
      const k = diaKey(new Date(m.getFullYear(), m.getMonth(), d));
      h += '<button type="button" class="cdt-dia' + (k < hoje ? ' passado' : '') + (k === hoje ? ' hoje' : '') + (ocupados.has(k) ? ' tem' : '') + (k === st.sel ? ' on' : '') + '" data-a="cdt-dia" data-cal="' + id + '" data-k="' + k + '" aria-pressed="' + (k === st.sel) + '" aria-label="' + dataCurta(k) + (ocupados.has(k) ? ', já tem coisa marcada' : '') + '">' + d + '</button>';
    }
    h += '</div><div class="cdt-rodape"><div class="cdt-linha"><span>Hoje</span><span>' + cdtResumo(hoje) + '</span></div>' +
      (st.sel !== hoje ? '<div class="cdt-linha"><b>' + dataCurta(st.sel) + '</b><span>' + cdtResumo(st.sel) + '</span></div>' : '') + '</div></div>';
    return h;
  }
  // redesenha só o calendário (e o campo, o valor escondido e o texto do botão), sem redesenhar a tela
  function cdtAtualizar(id) {
    const st = CDT[id]; if (!st) return;
    const lugar = $('[data-cdt="' + id + '"]'); if (lugar) lugar.innerHTML = st.aberto ? cdtMiolo(id) : '';
    const campo = $('[data-cdt-campo="' + id + '"]'); if (campo) campo.outerHTML = cdtCampo(id);
    const rot = $('[data-cdt-rotulo="' + id + '"]'); if (rot) rot.textContent = st.prefixo + cdtNome(st.sel);
    const v = $('[data-cdt-valor="' + id + '"]');
    if (v && v.value !== st.sel) { v.value = st.sel; v.dispatchEvent(new Event('change', { bubbles: true })); }
  }

  // ====================================================================
  // A agendar: tarefas de planos sem datas
  // ====================================================================
  const DIAS_AG = [[1, 'Seg'], [2, 'Ter'], [3, 'Qua'], [4, 'Qui'], [5, 'Sex'], [6, 'Sáb'], [0, 'Dom']];
  // agrupa as tarefas que vieram de planos sem datas, por plano (na ordem em que os planos foram importados)
  function gruposAAgendar() {
    const mapa = new Map();
    S.tarefas.filter((t) => t.aAgendar).forEach((t) => {
      const pl = planoDaTarefa(t); const k = pl ? pl.base : '';
      if (!mapa.has(k)) mapa.set(k, { base: k, plano: pl, pend: [], agend: [], feitas: [] });
      const g = mapa.get(k);
      if (t.feita) g.feitas.push(t); else if (ehData(t.data)) g.agend.push(t); else g.pend.push(t);
    });
    return Array.from(mapa.values()).filter((g) => g.pend.length || g.agend.length)
      .sort((a, b) => ((a.plano && a.plano.em) || 0) - ((b.plano && b.plano.em) || 0))
      .map((g) => { g.pend.sort(ordemPlano); return g; });
  }
  function corDoGrupo(g) {
    const cat = g.plano && g.plano.catId ? S.categorias.find((c) => c.id === g.plano.catId) : null;
    if (cat) return cat;
    const t = g.pend.concat(g.agend, g.feitas).find((x) => x.assuntoId && acharAssunto(x.assuntoId));
    return t ? acharAssunto(t.assuntoId).cat : null;
  }
  function telaAgendar() {
    let h = '<div class="row"><a class="icon-btn" href="#planner" aria-label="Voltar">' + svg(I.back) + '</a><h1>A agendar</h1></div>';
    const grupos = gruposAAgendar();
    if (!grupos.length) {
      return h + '<div class="card vazio">Nenhuma tarefa esperando um dia. Quando você importar um plano sem datas (em <a class="link" href="#ajustes">Ajustes</a>), as tarefas aparecem aqui para você agendar.</div>';
    }
    h += '<div class="small muted">Agende o plano todo de uma vez ou escolha o dia de cada tarefa. Elas só aparecem no Planner depois de agendadas.</div>';
    grupos.forEach((g) => {
      const cat = corDoGrupo(g); const tc = cat ? tons(cat.cor) : null;
      h += '<div class="card col ag-plano"><div class="row between" style="align-items:flex-start;gap:8px"><span style="min-width:0"><span class="bold" style="display:block">' + esc(g.plano ? g.plano.nome : 'Plano') + '</span>' +
        (cat ? '<span class="tiny" style="background:' + tc.claro + ';color:' + tc.escuro + ';padding:2px 8px;border-radius:999px;display:inline-block;margin-top:3px">' + esc(cat.nome) + '</span>' : '') + '</span>' +
        '<span class="tiny muted" style="text-align:right;flex-shrink:0">' + g.pend.length + ' a agendar<br>' + g.agend.length + (g.agend.length === 1 ? ' agendada' : ' agendadas') + '</span></div>' +
        '<div class="row" style="flex-wrap:wrap;gap:8px">' + (g.pend.length ? '<button class="btn peq" data-a="ag-plano" data-id="' + esc(g.base) + '">Agendar o plano todo</button>' : '') +
        (g.agend.length ? '<button class="btn peq contorno" data-a="ag-devolver" data-id="' + esc(g.base) + '">Desagendar as não feitas</button>' : '') + '</div>';
      if (!g.pend.length) h += '<div class="small muted">Todas as tarefas deste plano já têm dia.</div>';
      let semAtual;
      g.pend.forEach((t) => {
        const s = t.semana == null ? '' : t.semana;
        if (s !== semAtual) { semAtual = s; h += '<div class="ag-semana">' + (s === '' ? 'Sem semana' : 'Semana ' + s) + '</div>'; }
        const info = t.assuntoId ? acharAssunto(t.assuntoId) : null; const tt = info ? tons(info.cat.cor) : null;
        h += '<div class="lista-item ag-item"><span style="flex:1;min-width:0"><span style="display:block">' + esc(t.texto) + '</span><span class="tarefa-meta">' +
          (t.sessao != null ? '<span class="tiny muted">Sessão ' + t.sessao + '</span>' : '') +
          (info ? '<span class="tiny" style="background:' + tt.claro + ';color:' + tt.escuro + ';padding:2px 8px;border-radius:999px">' + esc(info.assunto.nome) + '</span>' : '') +
          (t.estMin ? '<span class="tiny muted">' + svg(I.clock, 12) + ' ' + fmtDur(t.estMin * 60) + '</span>' : '') + '</span></span>' +
          '<button class="btn peq claro" data-a="ag-tarefa" data-id="' + t.id + '" aria-label="Agendar: ' + esc(t.texto) + '">Agendar</button></div>';
      });
      h += '</div>';
    });
    return h;
  }
  // distribui as tarefas na ordem, a partir do início, só nos dias da semana escolhidos
  function calcAgenda(tarefas, inicio, dias, porDia) {
    const res = []; if (!tarefas.length || !dias.length || !ehData(inicio)) return res;
    let d = keyParaData(inicio), i = 0;
    for (let n = 0; n < 3660 && i < tarefas.length; n++, d = addDias(d, 1)) {
      if (dias.indexOf(d.getDay()) < 0) continue;
      res.push({ data: diaKey(d), tarefas: tarefas.slice(i, i + porDia) });
      i += porDia;
    }
    return res;
  }
  function lerFormAgenda(f) {
    const fd = new FormData(f);
    return { inicio: String(fd.get('inicio') || ''), dias: fd.getAll('dias').map(Number), porDia: clamp(parseInt(fd.get('pordia'), 10) || 1, 1, 10) };
  }
  function previaAgenda(f) {
    const pend = tarefasDoAgendamento(f.dataset.base, f.dataset.modo); const box = $('#ag-previa'); const btn = f.querySelector('[type=submit]');
    if (!pend.length || !box) return;
    const g = { pend };
    const o = lerFormAgenda(f);
    const plano = calcAgenda(g.pend, o.inicio, o.dias, o.porDia);
    const verbo = f.dataset.modo === 'atrasadas' ? 'Reagendar ' : 'Agendar ';
    if (btn) { btn.disabled = !plano.length; btn.textContent = plano.length ? verbo + g.pend.length + (g.pend.length === 1 ? ' tarefa' : ' tarefas') : verbo.trim(); }
    if (!o.dias.length) { box.innerHTML = '<div class="small muted">Escolha pelo menos um dia da semana.</div>'; return; }
    if (!plano.length) { box.innerHTML = '<div class="small muted">Escolha a data de início.</div>'; return; }
    box.innerHTML = '<div class="small"><b>' + g.pend.length + (g.pend.length === 1 ? ' tarefa' : ' tarefas') + ' em ' + plano.length + (plano.length === 1 ? ' dia' : ' dias') + '</b>, de ' + dataCurta(plano[0].data) + ' a ' + dataCurta(plano[plano.length - 1].data) + '</div>' +
      '<div class="ag-previa-lista">' + plano.map((p) => '<div class="ag-previa-dia"><span class="ag-previa-data">' + dataCurta(p.data) + '</span><span style="flex:1;min-width:0">' + p.tarefas.map((t) => '<span class="ag-previa-t">' + esc(t.texto) + '</span>').join('') + '</span></div>').join('') + '</div>';
  }
  function diaPadraoAgenda() { const hoje = diaKey(); return ui.plannerDia && ui.plannerDia > hoje ? ui.plannerDia : hoje; }
  function modalAgendarPlano(base, modo) {
    const atr = modo === 'atrasadas';
    const pend = tarefasDoAgendamento(base, modo); if (!pend.length) return;
    const g = { pend, plano: (S.planos || []).find((x) => x.base === base) };
    cdtNovo('ag-inicio', atr ? diaKey() : diaPadraoAgenda(), { recolhe: true });
    abrirModal('<div class="row between"><h2>' + (atr ? 'Reagendar atrasadas' : 'Agendar o plano') + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
      '<div class="small muted">' + esc(g.plano ? g.plano.nome : 'Plano') + ' · ' + g.pend.length + (g.pend.length === 1 ? ' tarefa' : ' tarefas') + (atr ? (g.pend.length === 1 ? ' atrasada' : ' atrasadas') + ', na ordem em que estavam. Elas continuam no plano; só muda o dia.' : ', na ordem das semanas e sessões.') + '</div>' +
      '<form class="col" data-form="agendar-plano" data-base="' + esc(base) + '" data-modo="' + (atr ? 'atrasadas' : '') + '">' +
      '<div class="row" style="gap:8px;align-items:flex-end"><div class="campo" style="flex:1;min-width:0">Começar em' + cdtValor('ag-inicio', 'inicio', 'data-input="ag-previa"') + cdtCampo('ag-inicio') + '</div>' +
      '<label class="campo" style="width:118px">Por dia<select name="pordia" data-input="ag-previa">' + [1, 2, 3, 4, 5, 6].map((n) => '<option value="' + n + '">' + n + (n === 1 ? ' tarefa' : ' tarefas') + '</option>').join('') + '</select></label></div>' + cdtPainel('ag-inicio') +
      '<div class="campo">Dias da semana<div class="ag-dias">' + DIAS_AG.map((d) => '<label class="ag-dia"><input type="checkbox" name="dias" value="' + d[0] + '" data-input="ag-previa"' + ([1, 3, 5].indexOf(d[0]) >= 0 ? ' checked' : '') + '><span>' + d[1] + '</span></label>').join('') + '</div></div>' +
      '<div class="ag-previa" id="ag-previa" aria-live="polite"></div>' +
      '<button class="btn bloco" type="submit">Agendar</button></form>');
    previaAgenda($('[data-form="agendar-plano"]'));
  }
  function modalAgendarTarefa(id) {
    const t = S.tarefas.find((x) => x.id === id); if (!t) return;
    const dia = diaPadraoAgenda();
    cdtNovo('ag-tarefa', dia, { prefixo: 'Agendar para ' });
    abrirModal('<div class="row between"><h2>Agendar tarefa</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
      '<div class="bold">' + esc(t.texto) + '</div>' +
      '<button class="btn bloco" data-a="ag-tarefa-dia" data-id="' + t.id + '" data-k="' + dia + '">Para ' + cdtNome(dia) + '</button>' +
      '<div class="small muted" style="text-align:center">ou escolha outra data</div>' +
      '<form class="col" data-form="agendar-tarefa" data-id="' + t.id + '">' + cdtValor('ag-tarefa', 'data') + cdtPainel('ag-tarefa') +
      '<button class="btn bloco contorno" type="submit" data-cdt-rotulo="ag-tarefa">Agendar para ' + cdtNome(dia) + '</button></form>');
  }
  // leva o Planner até o dia (semana certa e dia selecionado)
  function irParaDia(k) {
    ui.plannerAba = 'dia';
    ui.plannerSemana = Math.round((segunda(keyParaData(k)) - segunda(new Date())) / (7 * 864e5));
    ui.plannerDia = k;
  }
  function agendarTarefa(t, k) { t.data = k; t.atualizadoEm = Date.now(); }
  // link de material da tarefa (1.9.0): só http e https; "site.com/x" vira "https://site.com/x"
  function limparLink(v) {
    let u = String(v || '').trim().slice(0, 600);
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) { if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(u)) u = 'https://' + u; else return ''; }
    try { const x = new URL(u); return x.protocol === 'http:' || x.protocol === 'https:' ? x.href : ''; } catch (e) { return ''; }
  }
  // adiar (1.9.0): só muda a data; tarefa de plano continua ligada ao plano
  const amanhaKey = () => diaKey(addDias(new Date(), 1));
  function adiarTarefas(lista) {
    const k = amanhaKey(); const antes = lista.map((t) => [t, t.data]);
    lista.forEach((t) => agendarTarefa(t, k));
    salvar(); render();
    toast(lista.length === 1 ? 'Adiada para amanhã' : lista.length + ' tarefas levadas para amanhã', () => { antes.forEach((x) => agendarTarefa(x[0], x[1])); salvar(); render(); });
  }
  const naoFeitasAteHoje = () => { const hoje = diaKey(); return S.tarefas.filter((t) => ehData(t.data) && t.data <= hoje && !t.feita && !APAGANDO.has(t.id)); };
  function modalTarefa(id) {
    const t = S.tarefas.find((x) => x.id === id); if (!t) return;
    const pl = planoDaTarefa(t);
    const ests = [15, 25, 30, 40, 45, 60, 90, 120, 180]; if (t.estMin && ests.indexOf(t.estMin) < 0) ests.push(t.estMin);
    abrirModal('<div class="row between"><h2>Editar tarefa</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
      (pl ? '<div class="tiny muted">Do plano ' + esc(pl.nome) + (t.semana != null ? ' · semana ' + t.semana : '') + '</div>' : '') +
      '<form class="col" data-form="tarefa-editar" data-id="' + t.id + '"><label class="campo">Tarefa<input name="texto" value="' + esc(t.texto) + '" maxlength="200" required></label>' +
      '<div class="row" style="gap:8px;align-items:flex-end"><label class="campo" style="flex:1;min-width:0">Assunto<select name="assunto"><option value="">Sem assunto</option>' +
      S.categorias.map((c) => '<optgroup label="' + esc(c.nome) + '">' + c.assuntos.map((a) => '<option value="' + a.id + '"' + (t.assuntoId === a.id ? ' selected' : '') + '>' + esc(a.nome) + '</option>').join('') + '</optgroup>').join('') + '</select></label>' +
      '<label class="campo" style="width:104px">Tempo<select name="est"><option value="">—</option>' + ests.sort((a, b) => a - b).map((n) => '<option value="' + n + '"' + (t.estMin === n ? ' selected' : '') + '>' + fmtDur(n * 60) + '</option>').join('') + '</select></label></div>' +
      '<label class="campo">Link do material (opcional)<input name="link" type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" value="' + esc(t.link || '') + '" placeholder="https://… (vídeo, PDF, aula)"></label>' +
      '<button class="btn bloco" type="submit">Salvar</button></form>' +
      (!t.feita && ehData(t.data) && t.data <= diaKey() ? '<button class="btn bloco contorno" data-a="adiar-tarefa" data-id="' + t.id + '">Adiar para amanhã</button>' : ''));
  }

  // progresso de cada plano importado (1.9.0)
  function progressoPlano(pl) {
    const hoje = diaKey();
    const ts = S.tarefas.filter((t) => !APAGANDO.has(t.id) && (planoDaTarefa(t) || {}).base === pl.base);
    const feitas = ts.filter((t) => t.feita).length;
    const atrasadas = ts.filter((t) => !t.feita && ehData(t.data) && t.data < hoje);
    const comSemana = ts.filter((t) => t.semana != null);
    let semana = null, semanas = null;
    if (comSemana.length) {
      semanas = Math.max.apply(null, comSemana.map((t) => t.semana));
      const prox = comSemana.filter((t) => !t.feita).sort(ordemPlano)[0];
      semana = prox ? prox.semana : semanas;
    }
    return { ts, feitas, atrasadas, semana, semanas };
  }
  function cartaoPlanos() {
    const linhas = (S.planos || []).slice().sort((a, b) => (a.em || 0) - (b.em || 0)).map((pl) => [pl, progressoPlano(pl)]).filter((x) => x[1].ts.length);
    if (!linhas.length) return '';
    return '<div class="card col pl-cartao"><div class="bold">' + (linhas.length === 1 ? 'Seu plano' : 'Seus planos') + '</div>' + linhas.map((x) => {
      const pl = x[0], p = x[1], tot = p.ts.length, at = p.atrasadas.length;
      const cat = pl.catId ? S.categorias.find((c) => c.id === pl.catId) : null;
      const cor = cat ? cat.cor : '#7D70E6', tc = tons(cor);
      const info = [p.feitas + ' de ' + tot + ' feitas'];
      if (p.semana != null) info.push(p.feitas === tot ? p.semanas + (p.semanas === 1 ? ' semana' : ' semanas') : 'semana ' + p.semana + ' de ' + p.semanas);
      return '<div class="pl-linha"><div class="row between" style="gap:8px;align-items:baseline"><span class="bold small" style="min-width:0;overflow-wrap:anywhere">' + esc(pl.nome) + '</span>' +
        (p.feitas === tot ? '<span class="pill verde" style="flex-shrink:0">Concluído</span>' : '<span class="tiny muted" style="flex-shrink:0">' + Math.round(100 * p.feitas / tot) + '%</span>') + '</div>' +
        '<div class="barra" style="height:7px;background:' + tc.claro + '" role="progressbar" aria-label="Progresso de ' + esc(pl.nome) + '" aria-valuemin="0" aria-valuemax="' + tot + '" aria-valuenow="' + p.feitas + '"><div style="background:' + cor + ';width:' + (100 * p.feitas / tot).toFixed(1) + '%"></div></div>' +
        '<div class="row between" style="gap:8px;flex-wrap:wrap"><span class="tiny muted">' + info.join(' · ') + (at ? ' · <b class="pl-atraso">' + at + (at === 1 ? ' atrasada' : ' atrasadas') + '</b>' : '') + '</span>' +
        (at ? '<button class="ag-voltar" data-a="reagendar-plano" data-id="' + esc(pl.base) + '">Reagendar atrasadas</button>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  // tarefas que o formulário de agendar vai distribuir: as que esperam um dia, ou as atrasadas do plano
  function tarefasDoAgendamento(base, modo) {
    if (modo === 'atrasadas') {
      const pl = (S.planos || []).find((x) => x.base === base);
      return pl ? progressoPlano(pl).atrasadas.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : ordemPlano(a, b))) : [];
    }
    const g = gruposAAgendar().find((x) => x.base === base);
    return g ? g.pend : [];
  }
  function desagendarTarefa(t) { t.data = ''; t.atualizadoEm = Date.now(); }

  let rascPrazo = null;
  function modalPrazo(id, dataPadrao) {
    const p = id ? (S.prazos || []).find((x) => x.id === id) : null;
    rascPrazo = p ? JSON.parse(JSON.stringify(p)) : { id: '', titulo: '', tipo: 'prova', data: dataPadrao || diaKey(addDias(new Date(), 7)), hora: '', categoriaId: '', nota: '', feito: false };
    const r = rascPrazo;
    cdtNovo('prazo-data', r.data, { recolhe: true });
    abrirModal('<div class="row between"><h2>' + (p ? 'Editar' : 'Nova prova ou prazo') + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
      '<form class="col" data-form="prazo"><label class="campo">O que é<input name="titulo" value="' + esc(r.titulo) + '" placeholder="Prova de Cálculo, entrega do TCC…" maxlength="80" required></label>' +
      '<div class="campo">Tipo<div class="pz-tipos">' + TIPOS_PRAZO.map((t) => '<button type="button" class="pz-tipo' + (r.tipo === t[0] ? ' on' : '') + '" style="--pz:' + t[3] + '" data-a="prazo-tipo" data-v="' + t[0] + '"><span aria-hidden="true">' + t[2] + '</span>' + t[1] + '</button>').join('') + '</div></div>' +
      '<div class="row" style="gap:8px;align-items:flex-end"><div class="campo" style="flex:1;min-width:0">Data' + cdtValor('prazo-data', 'data') + cdtCampo('prazo-data') + '</div><label class="campo" style="width:120px">Hora (opcional)<input type="time" name="hora" value="' + esc(r.hora || '') + '"></label></div>' + cdtPainel('prazo-data') +
      '<label class="campo">Categoria (opcional)<select name="cat"><option value="">Nenhuma</option>' + S.categorias.map((c) => '<option value="' + c.id + '"' + (r.categoriaId === c.id ? ' selected' : '') + '>' + esc(c.nome) + '</option>').join('') + '</select></label>' +
      '<label class="campo">Anotações (opcional)<textarea name="nota" rows="2" placeholder="Conteúdo da prova, sala, o que entregar…">' + esc(r.nota || '') + '</textarea></label>' +
      (p ? '' : '<label class="row small" style="gap:10px"><span class="ck"><input type="checkbox" class="check" name="revisao" checked>' + CK_SVG + '</span><span style="flex:1">Criar tarefas de preparação no Planner (7, 3 e 1 dia antes)</span></label>') +
      '<button class="btn bloco" type="submit">Salvar</button></form>' +
      (p ? '<div class="row" style="gap:8px"><button class="btn contorno" style="flex:1" data-a="prazo-revisao" data-id="' + p.id + '">Criar revisões</button><button class="btn contorno" style="flex:1" data-a="prazo-apagar" data-id="' + p.id + '">Apagar</button></div>' : ''));
  }
  function criarRevisoes(p) {
    const t = tipoPrazo(p.tipo);
    let n = 0;
    [7, 3, 1].forEach((d) => {
      const k = diaKey(addDias(keyParaData(p.data), -d));
      if (k < diaKey()) return;
      const id = 'rev-' + p.id + '-' + d;
      if (S.tarefas.some((x) => x.id === id)) return;
      const prova = p.tipo === 'prova';
      S.tarefas.push({ id, texto: (d === 1 ? (prova ? 'Revisão final: ' : 'Finalizar: ') : (prova ? 'Revisar para: ' : 'Trabalhar em: ')) + p.titulo, data: k, feita: false, assuntoId: '', estMin: d === 1 ? 60 : 45 });
      S.removidos = S.removidos.filter((x) => x !== id);
      n++;
    });
    return n;
  }
  // avisos: 7, 3 e 1 dia antes e no dia
  function checarPrazos() {
    const hoje = diaKey();
    S.avisos.prazos = S.avisos.prazos || {};
    (S.prazos || []).forEach((p) => {
      if (p.feito) return;
      const d = diasAte(p.data);
      if (![7, 3, 1, 0].includes(d)) return;
      const k = p.id + ':' + d;
      if (S.avisos.prazos[k]) return;
      S.avisos.prazos[k] = hoje;
      const t = tipoPrazo(p.tipo);
      const msg = t[2] + ' ' + p.titulo + ': ' + (d === 0 ? 'é hoje' + (p.hora ? ' às ' + p.hora : '') : d === 1 ? 'é amanhã' : 'faltam ' + d + ' dias');
      if (Push.estado !== 'ativo') notificar(t[1], msg);
      toast(msg);
    });
    // limpa avisos antigos
    Object.keys(S.avisos.prazos).forEach((k) => { if (S.avisos.prazos[k] < diaKey(addDias(new Date(), -30))) delete S.avisos.prazos[k]; });
    gravarLocal();
  }

  // ====================================================================
  // Resumo da semana
  // ====================================================================
  function dadosSemana(seg) {
    const ini = seg.getTime(), fim = addDias(seg, 7).getTime();
    const ses = sessoesEntre(ini, fim);
    const total = somaSeg(ses);
    const segAnt = addDias(seg, -7);
    const totalAnt = somaSeg(sessoesEntre(segAnt.getTime(), ini));
    const dias = [];
    for (let i = 0; i < 7; i++) { const k = diaKey(addDias(seg, i)); dias.push({ k, seg: totalDiaSeg(k, false), meta: metaSeg(k) }); }
    const melhor = dias.reduce((m, d) => (d.seg > m.seg ? d : m), dias[0]);
    const porAssunto = {}, porCat = {};
    ses.forEach((s) => { porAssunto[s.assuntoId] = (porAssunto[s.assuntoId] || 0) + s.duracaoSeg; porCat[s.categoriaId] = (porCat[s.categoriaId] || 0) + s.duracaoSeg; });
    const topAssId = Object.keys(porAssunto).sort((a, b) => porAssunto[b] - porAssunto[a])[0];
    const topAss = topAssId ? acharAssunto(topAssId) : null;
    const cats = S.categorias.map((c) => ({ c, seg: porCat[c.id] || 0 })).filter((x) => x.seg > 0).sort((a, b) => b.seg - a.seg);
    const pomos = ses.reduce((n, s) => n + (s.pomodoros || 0), 0);
    const kIni = diaKey(seg), kFim = diaKey(addDias(seg, 6));
    const tarefas = S.tarefas.filter((t) => ehData(t.data) && t.data >= kIni && t.data <= kFim);
    const prazos = (S.prazos || []).filter((p) => p.data >= kIni && p.data <= kFim);
    const diasMeta = dias.filter((d) => d.meta && d.seg >= d.meta).length;
    const comMeta = dias.filter((d) => d.meta).length;
    const catsMeta = S.categorias.filter((c) => c.metaSemanalMin && (porCat[c.id] || 0) >= c.metaSemanalMin * 60).length;
    const xp = Math.floor(total / 60) + pomos * 5 + diasMeta * 20 + catsMeta * 50;
    return { seg, total, totalAnt, dias, melhor, topAss, topAssSeg: topAssId ? porAssunto[topAssId] : 0, cats, pomos, sessoes: ses.length, tarefas, tarefasFeitas: tarefas.filter((t) => t.feita).length, prazos, prazosFeitos: prazos.filter((p) => p.feito).length, diasMeta, comMeta, xp, diasEstudo: dias.filter((d) => d.seg >= 60).length };
  }
  const rotuloSemana = (seg) => { const f = addDias(seg, 6); return seg.getDate() + (seg.getMonth() !== f.getMonth() ? ' de ' + MESES[seg.getMonth()] : '') + ' a ' + f.getDate() + ' de ' + MESES[f.getMonth()]; };
  function fraseSemana(d) {
    if (!d.total) return 'Semana de descanso. Na próxima, que tal começar com um pomodoro?';
    if (d.totalAnt && d.total > d.totalAnt * 1.1) return 'Você estudou mais que na semana passada. Continue assim!';
    if (d.diasEstudo >= 5) return 'Estudou em ' + d.diasEstudo + ' dias. Constância é tudo!';
    if (d.totalAnt && d.total < d.totalAnt * 0.7) return 'Semana mais leve que a anterior. Tudo bem: o importante é voltar.';
    return 'Cada minuto conta. Boa semana!';
  }
  // semana que o resumo mostra: domingo = semana atual; segunda e terça = semana passada
  function semanaDoCartao() {
    const hoje = new Date(), dia = hoje.getDay();
    if (dia === 0) return 0;
    if (dia === 1 || dia === 2) return -1;
    return null;
  }
  function cardResumoInicio() {
    const off = semanaDoCartao(); if (off === null) return '';
    const seg = addDias(segunda(new Date()), 7 * off);
    if (S.avisos.resumoFechado === diaKey(seg)) return '';
    const d = dadosSemana(seg);
    if (!d.total && off === 0) return '';
    return '<div class="card resumo-card"><a href="#semana" data-a="abrir-resumo" data-v="' + off + '" class="row" style="gap:12px;color:inherit;text-decoration:none;flex:1"><span class="resumo-ic" aria-hidden="true">📊</span><span style="flex:1"><span class="bold">' + (off === 0 ? 'Sua semana até agora' : 'Resumo da semana passada') + '</span><br><span class="small muted">' + fmtDur(d.total) + ' estudados · ' + d.diasEstudo + (d.diasEstudo === 1 ? ' dia' : ' dias') + '</span></span>' + svg(I.chevR, 18) + '</a>' +
      '<button class="icon-btn" style="width:32px;height:32px;background:transparent" data-a="fechar-resumo" data-k="' + diaKey(seg) + '" aria-label="Fechar resumo">' + svg(I.x, 16) + '</button></div>';
  }
  function telaSemana() {
    const off = ui.resumoOff == null ? (semanaDoCartao() == null ? 0 : semanaDoCartao()) : ui.resumoOff;
    const seg = addDias(segunda(new Date()), 7 * off);
    const d = dadosSemana(seg);
    let h = '<div class="row"><a class="icon-btn" href="#stats" aria-label="Voltar">' + svg(I.back) + '</a><h1>Resumo da semana</h1></div>';
    h += navPeriodo('resumo-sem', rotuloSemana(seg), off < 0);
    const dif = d.totalAnt ? Math.round(100 * (d.total - d.totalAnt) / d.totalAnt) : null;
    h += '<div class="hero resumo-hero col" style="align-items:stretch;gap:6px"><div class="small" style="opacity:.85">Total estudado</div><div class="display" style="font-size:40px;line-height:1">' + fmtDur(d.total) + '</div>' +
      '<div class="small" style="opacity:.9">' + (dif === null ? (d.totalAnt === 0 && d.total ? 'Primeira semana com estudo registrado' : '') : (dif >= 0 ? '▲ ' + dif + '% ' : '▼ ' + (-dif) + '% ') + 'em relação à semana anterior (' + fmtDur(d.totalAnt) + ')') + '</div>' +
      '<div class="resumo-dias">' + d.dias.map((x, i) => '<span class="' + (x.seg >= 60 ? 'on' : '') + (x.meta && x.seg >= x.meta ? ' meta' : '') + '" title="' + fmtDur(x.seg) + '"><b>' + DIAS_CURTOS[i].slice(0, 1).toUpperCase() + '</b></span>').join('') + '</div>' +
      '<div class="small" style="opacity:.9">' + d.diasEstudo + ' de 7 dias com estudo' + (d.comMeta ? ' · meta batida em ' + d.diasMeta + (d.diasMeta === 1 ? ' dia' : ' dias') : '') + '</div></div>';
    const cartao = (rot, val, sub) => '<div class="card resumo-num"><div class="tiny muted">' + rot + '</div><div class="display" style="font-size:22px">' + val + '</div>' + (sub ? '<div class="tiny muted">' + sub + '</div>' : '') + '</div>';
    h += '<div class="grid2">' +
      cartao('Melhor dia', d.melhor.seg ? capital(DIAS_LONGOS[keyParaData(d.melhor.k).getDay()]) : '—', d.melhor.seg ? fmtDur(d.melhor.seg) : '') +
      cartao('Mais estudado', d.topAss ? esc(d.topAss.assunto.nome) : '—', d.topAss ? fmtDur(d.topAssSeg) : '') +
      cartao('Pomodoros', d.pomos, d.sessoes + (d.sessoes === 1 ? ' sessão' : ' sessões')) +
      cartao('XP da semana', '+' + d.xp, 'sequência atual: ' + sequenciaAtual() + (sequenciaAtual() === 1 ? ' dia' : ' dias')) +
      cartao('Tarefas', d.tarefasFeitas + ' de ' + d.tarefas.length, 'concluídas') +
      cartao('Provas e prazos', d.prazos.length ? d.prazosFeitos + ' de ' + d.prazos.length : '—', d.prazos.length ? 'cumpridos' : 'nenhum nesta semana') + '</div>';
    if (d.cats.length) {
      const max = d.cats[0].seg;
      h += '<div class="card col" style="gap:8px"><div class="bold">Por categoria</div>' + d.cats.map((x) => { const t = tons(x.c.cor); return '<div class="col" style="gap:3px"><div class="row between small"><span class="bold" style="color:' + t.escuro + '">' + esc(x.c.nome) + '</span><span class="muted">' + fmtDur(x.seg) + (x.c.metaSemanalMin ? ' / ' + fmtDur(x.c.metaSemanalMin * 60) : '') + '</span></div><div class="barra" style="height:8px;background:' + t.claro + '"><div style="background:' + x.c.cor + ';width:' + (100 * x.seg / max).toFixed(1) + '%"></div></div></div>'; }).join('') + '</div>';
    }
    h += '<div class="card" style="text-align:center;font-weight:700">' + esc(fraseSemana(d)) + '</div>';
    h += '<button class="btn bloco" data-a="resumo-compartilhar">' + svg('<path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', 18) + 'Compartilhar imagem</button>';
    return h;
  }
  async function imagemResumo() {
    const off = ui.resumoOff == null ? 0 : ui.resumoOff;
    const seg = addDias(segunda(new Date()), 7 * off);
    const d = dadosSemana(seg);
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const fonte = (peso, px) => peso + ' ' + px + 'px Nunito, "Segoe UI", system-ui, sans-serif';
    const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
    c.fillStyle = '#5B4BDB'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#4A3BC4'; c.beginPath(); c.arc(W - 80, 260, 300, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(60, H - 200, 260, 0, Math.PI * 2); c.fill();
    try { const ic = new Image(); ic.src = 'icons/icon-192.png'; await new Promise((ok) => { ic.onload = ok; ic.onerror = ok; }); rr(90, 120, 120, 120, 30); c.save(); c.clip(); c.drawImage(ic, 90, 120, 120, 120); c.restore(); } catch (e) { /* */ }
    c.fillStyle = '#FFFFFF'; c.textBaseline = 'alphabetic';
    c.font = fonte(800, 64); c.fillText('Minha semana', 240, 195);
    c.font = fonte(600, 36); c.fillStyle = '#DCD8FF'; c.fillText(rotuloSemana(seg), 240, 245);
    c.fillStyle = '#FFFFFF'; c.font = fonte(800, 200); c.fillText(fmtDur(d.total), 90, 520);
    c.font = fonte(600, 40); c.fillStyle = '#DCD8FF'; c.fillText('estudados' + (d.totalAnt ? ' · ' + (d.total >= d.totalAnt ? '▲ ' : '▼ ') + Math.abs(Math.round(100 * (d.total - d.totalAnt) / d.totalAnt)) + '% vs. semana anterior' : ''), 94, 590);
    // dias
    const letras = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
    d.dias.forEach((x, i) => {
      const cx = 150 + i * 130, cy = 720;
      c.beginPath(); c.arc(cx, cy, 50, 0, Math.PI * 2); c.fillStyle = x.seg >= 60 ? (x.meta && x.seg >= x.meta ? '#FFC46B' : '#FFFFFF') : 'rgba(255,255,255,.18)'; c.fill();
      c.fillStyle = x.seg >= 60 ? '#3B2FA8' : '#FFFFFF'; c.font = fonte(800, 40); c.textAlign = 'center'; c.fillText(letras[i], cx, cy + 14); c.textAlign = 'left';
    });
    c.fillStyle = '#FFFFFF'; c.font = fonte(700, 38); c.fillText(d.diasEstudo + ' de 7 dias com estudo', 90, 850);
    // cartões
    const itens = [
      ['Melhor dia', d.melhor.seg ? capital(DIAS_LONGOS[keyParaData(d.melhor.k).getDay()]) : '—', d.melhor.seg ? fmtDur(d.melhor.seg) : ''],
      ['Mais estudado', d.topAss ? d.topAss.assunto.nome : '—', d.topAss ? fmtDur(d.topAssSeg) : ''],
      ['Pomodoros', String(d.pomos), d.sessoes + ' sessões'],
      ['Sequência', sequenciaAtual() + (sequenciaAtual() === 1 ? ' dia' : ' dias'), '🔥'],
      ['Tarefas', d.tarefasFeitas + '/' + d.tarefas.length, 'concluídas'],
      ['XP', '+' + d.xp, 'nível ' + nivelDe(resumoXP().xp).nivel]
    ];
    itens.forEach((it, i) => {
      const x = 90 + (i % 2) * 460, y = 920 + Math.floor(i / 2) * 250;
      c.fillStyle = '#FFFFFF'; rr(x, y, 440, 220, 36); c.fill();
      c.fillStyle = '#6B6880'; c.font = fonte(700, 32); c.fillText(it[0], x + 36, y + 62);
      c.fillStyle = '#1E1B3A'; c.font = fonte(800, 58);
      let v = it[1]; while (c.measureText(v).width > 370 && v.length > 4) v = v.slice(0, -2) + '…';
      c.fillText(v, x + 36, y + 140);
      c.fillStyle = '#6B6880'; c.font = fonte(600, 30); c.fillText(it[2], x + 36, y + 188);
    });
    c.fillStyle = '#FFFFFF'; c.font = fonte(700, 36); c.textAlign = 'center';
    const frase = fraseSemana(d); const pal = frase.split(' '); let linha = '', y = 1730; const ls = [];
    pal.forEach((w) => { if (c.measureText(linha + ' ' + w).width > 880) { ls.push(linha); linha = w; } else linha = (linha + ' ' + w).trim(); }); ls.push(linha);
    ls.forEach((l, i) => c.fillText(l, W / 2, y + i * 48 - (ls.length - 1) * 24));
    c.font = fonte(800, 30); c.fillStyle = '#DCD8FF'; c.fillText('Estudos', W / 2, H - 70); c.textAlign = 'left';
    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
    const arq = new File([blob], 'minha-semana-' + diaKey(seg) + '.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [arq] })) { try { await navigator.share({ files: [arq], title: 'Minha semana de estudos' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = arq.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  // ====================================================================
  // Importar plano de estudos
  // ====================================================================
  function hashTexto(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function lerPlano(texto) {
    const pl = JSON.parse(texto);
    if (!pl || pl.tipo !== 'estudos-plano' || !Array.isArray(pl.tarefas)) throw new Error('formato');
    return pl;
  }
  function resumoPlano(pl) {
    const datas = pl.tarefas.map((t) => t && t.data).filter((d) => ehData(d)).sort();
    const semData = pl.tarefas.filter((t) => t && !ehData(t.data)).length;
    const f = (k) => { const d = keyParaData(k); return d.getDate() + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); };
    const partes = [];
    if (datas.length) partes.push(datas.length + ' tarefas de ' + f(datas[0]) + ' a ' + f(datas[datas.length - 1]));
    if (semData) partes.push(semData + (semData === 1 ? ' tarefa sem data, que vai' : ' tarefas sem data, que vão') + ' para "A agendar"');
    return (partes.join(' e ') || '0 tarefas') + ' em "' + ((pl.categoria && pl.categoria.nome) || 'Plano') + '"' + (pl.categoria && pl.categoria.metaSemanalMin ? ', com meta de ' + fmtDur(pl.categoria.metaSemanalMin * 60) + ' por semana' : '');
  }
  function importarPlano(pl) {
    const nomeCat = String((pl.categoria && pl.categoria.nome) || 'Plano').trim().slice(0, 40) || 'Plano';
    let cat = S.categorias.find((c) => c.nome.trim().toLowerCase() === nomeCat.toLowerCase());
    if (!cat) {
      const cor = (PALETA.find((x) => x.cor === (pl.categoria && pl.categoria.cor)) || PALETA[S.categorias.length % PALETA.length]).cor;
      cat = { id: uid(), nome: nomeCat, cor, metaSemanalMin: 0, assuntos: [] };
      S.categorias.push(cat);
    }
    if (pl.categoria && pl.categoria.metaSemanalMin) cat.metaSemanalMin = clamp(parseInt(pl.categoria.metaSemanalMin, 10) || 0, 0, 6000);
    const mapa = {};
    (pl.assuntos || []).concat(pl.tarefas.map((t) => t.assunto)).filter(Boolean).forEach((n0) => {
      const n = String(n0).trim().slice(0, 60), k = n.toLowerCase();
      if (!n || mapa[k]) return;
      let a = cat.assuntos.find((x) => x.nome.trim().toLowerCase() === k);
      if (!a) { a = { id: uid(), nome: n }; cat.assuntos.push(a); }
      mapa[k] = a.id;
    });
    // sem "id" no arquivo, o id sai do conteúdo (nome e textos): assim importar o mesmo arquivo de novo não duplica
    const idPlano = String(pl.id || '').replace(/[^\w-]/g, '').slice(0, 40) || ('h' + hashTexto(String(pl.nome || '') + '|' + nomeCat + '|' + pl.tarefas.map((t) => (t && t.texto) || '').join('|')));
    const base = 'plano-' + idPlano + '-';
    let novas = 0, semData = 0;
    const num = (v) => { const n = parseInt(v, 10); return isFinite(n) && n >= 0 ? Math.min(n, 9999) : null; };
    pl.tarefas.forEach((t, i) => {
      if (!t || typeof t !== 'object') return;
      // o id vem da posição no arquivo: importar o mesmo plano de novo não duplica
      const id = base + i;
      if (S.tarefas.some((x) => x.id === id)) return;
      const nova = { id, texto: String(t.texto || 'Tarefa').slice(0, 200), data: '', feita: false, assuntoId: t.assunto ? (mapa[String(t.assunto).trim().toLowerCase()] || '') : '', estMin: clamp(parseInt(t.estMin, 10) || 0, 0, 600), atualizadoEm: Date.now() };
      const lk = limparLink(t.link); if (lk) nova.link = lk;
      if (ehData(t.data)) nova.data = t.data;
      else {
        // sem data: fica em "A agendar", guardando a ordem do plano (semana, sessão e posição no arquivo)
        Object.assign(nova, { aAgendar: true, semana: num(t.semana), sessao: num(t.sessao), ordem: i });
        semData++;
      }
      S.tarefas.push(nova);
      novas++;
    });
    S.removidos = S.removidos.filter((x) => x.indexOf(base) !== 0);
    S.planos = (S.planos || []).filter((x) => x.base !== base).concat([{ base, nome: String(pl.nome || nomeCat).slice(0, 80), em: Date.now(), catId: cat.id }]);
    salvar();
    return { novas, semData };
  }
  async function perguntarEImportar(texto) {
    let pl;
    try { pl = lerPlano(texto); } catch (e) { toast('Esse arquivo não parece um plano do app'); return; }
    if (!(await confirmar('Importar "' + (pl.nome || 'plano') + '"? ' + resumoPlano(pl) + '.', 'Importar plano', true))) return;
    const r = importarPlano(pl);
    fecharModal();
    if (!r.novas) toast('Esse plano já estava importado');
    else if (r.semData) toast(r.semData + (r.semData === 1 ? ' tarefa foi' : ' tarefas foram') + ' para "A agendar"');
    else toast(r.novas + ' tarefas adicionadas ao Planner');
    if (r.semData) ir('agendar'); else render();
  }

  // ====================================================================
  // Amigos (resumo, estudando agora, reações, ranking, meta em dupla)
  // ====================================================================
  const EMOJIS = ['👏', '🔥', '💪', '❤️'];
  const AMG = { eu: null, lista: [], perfis: {}, resumos: {}, reacoes: [], enviadasHoje: {}, carregado: false, carregando: false, erro: '', ultimo: 0, pubT: null };

  function resetAmigos() {
    Object.assign(AMG, { eu: null, lista: [], perfis: {}, resumos: {}, reacoes: [], enviadasHoje: {}, carregado: false, carregando: false, erro: '', ultimo: 0 });
  }
  const meuId = () => (Sync.user ? Sync.user.id : '');
  const outroDe = (row) => (row.de === meuId() ? row.para : row.de);
  const amigosOk = () => SYNC_ATIVO && !!Sync.user && !!Sync.cli;

  function erroAmigos(e) {
    const m = String((e && e.message) || e || '');
    if (/does not exist|schema cache|relation|function/i.test(m)) return 'A parte de amigos ainda não foi ligada no Supabase. Rode o arquivo supabase-amigos.sql (veja o GUIA).';
    if (/permission denied/i.test(m)) return 'Faltam permissões no Supabase. Rode de novo o arquivo supabase-amigos.sql.';
    if (/fetch|network/i.test(m)) return 'Sem internet agora.';
    return 'Não deu certo: ' + m.slice(0, 120);
  }

  // o que os amigos veem sobre mim
  function meuResumo() {
    const now = Date.now();
    const hoje = diaKey(now);
    const seg = segunda(new Date(now));
    const semSessoes = somaSeg(sessoesEntre(seg.getTime(), addDias(seg, 7).getTime()));
    const nv = nivelDe(resumoXP().xp);
    const a = S.atual;
    let agora = null;
    if (a && a.rodando && !a.aguardando) {
      const cat = S.categorias.find((c) => c.id === a.categoriaId);
      agora = { pub: now, base: Math.round(estudadoAgora(now)), fase: a.fase, cat: cat ? cat.nome : '', cor: cat ? cat.cor : '' };
    }
    return { v: 1, nome: S.perfil.nome || '', nivel: nv.nivel, titulo: nv.titulo, seq: sequenciaAtual(), dia: hoje, hojeSeg: totalDiaSeg(hoje, false), semana: diaKey(seg), semanaSeg: semSessoes, agora };
  }
  // segundos "ao vivo" de um resumo (só conta tempo de foco, e no máximo 6h depois do último envio)
  function vivoDe(r) {
    const a = r && r.agora;
    if (!a || (a.fase !== 'foco' && a.fase !== 'livre')) return 0;
    const idade = (Date.now() - a.pub) / 1000;
    if (idade < 0 || idade > 6 * 3600) return 0;
    return (a.base || 0) + (a.fase === 'foco' ? Math.min(idade, faseDur('foco')) : idade);
  }
  const estudandoAgora = (r) => !!(r && r.agora && (Date.now() - r.agora.pub) < 6 * 3600e3);
  const hojeDe = (r) => (r && r.dia === diaKey() ? (r.hojeSeg || 0) + vivoDe(r) : 0);
  const semanaDe = (r) => (r && r.semana === semanaKey(Date.now()) ? (r.semanaSeg || 0) + vivoDe(r) : 0);
  const minhaSemana = () => { const seg = segunda(new Date()); return somaSeg(sessoesEntre(seg.getTime(), addDias(seg, 7).getTime())) + vivoSeg(); };

  const Amigos = {
    async carregar(silencioso) {
      if (!amigosOk() || AMG.carregando) return;
      AMG.carregando = true;
      try {
        const eu = meuId();
        if (AMG.eu) this.publicar(true);
        const rp = await Sync.cli.from('perfis').select('id,usuario,nome').eq('id', eu).maybeSingle();
        if (rp.error) throw rp.error;
        AMG.eu = rp.data || null;
        const ra = await Sync.cli.from('amizades').select('*');
        if (ra.error) throw ra.error;
        AMG.lista = ra.data || [];
        const ids = AMG.lista.map(outroDe);
        AMG.perfis = {}; AMG.resumos = {};
        if (ids.length) {
          const [pp, rr] = await Promise.all([
            Sync.cli.from('perfis').select('id,usuario,nome').in('id', ids),
            Sync.cli.from('resumos').select('id,dados').in('id', ids)
          ]);
          if (pp.error) throw pp.error;
          (pp.data || []).forEach((p) => { AMG.perfis[p.id] = p; });
          (rr.data || []).forEach((r) => { AMG.resumos[r.id] = r.dados || {}; });
        }
        const desde = diaKey(addDias(new Date(), -6));
        const rc = await Sync.cli.from('reacoes').select('id,de,para,dia,emoji,criado_em').gte('dia', desde).order('id', { ascending: false }).limit(200);
        if (rc.error) throw rc.error;
        AMG.reacoes = (rc.data || []).filter((x) => x.para === eu);
        AMG.enviadasHoje = {};
        (rc.data || []).filter((x) => x.de === eu).forEach((x) => { AMG.enviadasHoje[x.para + '|' + x.dia + '|' + x.emoji] = true; });
        AMG.erro = ''; AMG.ultimo = Date.now();
        this.avisarReacoes();
      } catch (e) {
        AMG.erro = erroAmigos(e);
      }
      AMG.carregado = true; AMG.carregando = false;
      const r = rota();
      if (r === 'amigos' || (r === 'inicio' && !silencioso)) renderSuave();
      else if (r === 'inicio') { const el = $('#card-amigos'); if (el) el.outerHTML = cardAmigosInicio(); }
    },
    avisarReacoes() {
      const k = BASE_CHAVE + ':reacao-vista:' + meuId();
      let vista = 0;
      try { vista = parseInt(localStorage.getItem(k), 10) || 0; } catch (e) { /* */ }
      const novas = AMG.reacoes.filter((x) => x.id > vista);
      if (!novas.length) return;
      try { localStorage.setItem(k, String(novas[0].id)); } catch (e) { /* */ }
      if (!vista && novas.length > 3) return; // primeira vez neste aparelho: não enche de avisos
      const x = novas[0];
      const p = AMG.perfis[x.de];
      toast((p ? (p.nome || '@' + p.usuario) : 'Um amigo') + ' mandou ' + x.emoji + (novas.length > 1 ? ' (+' + (novas.length - 1) + ')' : ''));
    },
    publicar(ja) {
      if (!amigosOk()) return;
      clearTimeout(AMG.pubT);
      AMG.pubT = setTimeout(async () => {
        try { await Sync.cli.from('resumos').upsert({ id: meuId(), dados: meuResumo(), atualizado_em: new Date().toISOString() }); } catch (e) { /* tenta de novo no próximo envio */ }
      }, ja ? 0 : 800);
    },
    async escolherUsuario(u) {
      u = String(u || '').trim().toLowerCase().replace(/^@/, '');
      if (!/^[a-z0-9_.]{3,20}$/.test(u)) { toast('Use de 3 a 20 letras minúsculas, números, _ ou .'); return false; }
      const { error } = await Sync.cli.from('perfis').upsert({ id: meuId(), usuario: u, nome: (S.perfil.nome || '').slice(0, 40) });
      if (error) { toast(/duplicate|unique/i.test(error.message) ? '@' + u + ' já é de outra pessoa' : erroAmigos(error)); return false; }
      this.publicar(true);
      toast('Agora você é @' + u);
      await this.carregar();
      return true;
    },
    async adicionar(u) {
      u = String(u || '').trim().toLowerCase().replace(/^@/, '');
      if (!u) return;
      if (AMG.eu && u === AMG.eu.usuario) { toast('Esse é o seu próprio @'); return; }
      const { data, error } = await Sync.cli.rpc('buscar_perfil', { u });
      if (error) { toast(erroAmigos(error)); return; }
      const p = (data || [])[0];
      if (!p) { toast('Não achei @' + u + '. Confira com a pessoa.'); return; }
      const ja = AMG.lista.find((x) => outroDe(x) === p.id);
      if (ja) {
        if (ja.status === 'aceita') toast('Vocês já são amigos');
        else if (ja.para === meuId()) await this.aceitar(ja.de);
        else toast('Pedido já enviado. Falta @' + u + ' aceitar.');
        return;
      }
      const r = await Sync.cli.from('amizades').insert({ de: meuId(), para: p.id });
      if (r.error) { toast(erroAmigos(r.error)); return; }
      toast('Pedido enviado para @' + p.usuario);
      await this.carregar();
    },
    async aceitar(de) {
      const r = await Sync.cli.from('amizades').update({ status: 'aceita' }).eq('de', de).eq('para', meuId());
      if (r.error) { toast(erroAmigos(r.error)); return; }
      this.publicar(true);
      toast('Amizade aceita');
      await this.carregar();
    },
    async remover(outro) {
      const row = AMG.lista.find((x) => outroDe(x) === outro); if (!row) return;
      const r = await Sync.cli.from('amizades').delete().eq('de', row.de).eq('para', row.para);
      if (r.error) { toast(erroAmigos(r.error)); return; }
      await this.carregar();
    },
    async metaDupla(outro, min) {
      const row = AMG.lista.find((x) => outroDe(x) === outro); if (!row) return;
      const r = await Sync.cli.from('amizades').update({ meta_dupla_min: min || null }).eq('de', row.de).eq('para', row.para);
      if (r.error) { toast(erroAmigos(r.error)); return; }
      toast(min ? 'Meta em dupla salva' : 'Meta em dupla desligada');
      await this.carregar();
    },
    async reagir(outro, emoji) {
      const r0 = AMG.resumos[outro] || {};
      const dia = r0.dia === diaKey() ? r0.dia : diaKey();
      const k = outro + '|' + dia + '|' + emoji;
      if (AMG.enviadasHoje[k]) { toast('Você já mandou ' + emoji + ' hoje'); return; }
      AMG.enviadasHoje[k] = true; AMG.ultimaReacao = k; AMG.ultimaReacaoEm = Date.now(); render();
      const r = await Sync.cli.from('reacoes').insert({ de: meuId(), para: outro, dia, emoji });
      if (r.error && !/duplicate|unique/i.test(r.error.message)) { delete AMG.enviadasHoje[k]; render(); toast(erroAmigos(r.error)); return; }
      const p = AMG.perfis[outro];
      toast(emoji + ' enviado para ' + (p ? (p.nome || '@' + p.usuario) : 'seu amigo'));
    }
  };

  const nomeAmigo = (id) => { const p = AMG.perfis[id]; const r = AMG.resumos[id]; return (r && r.nome) || (p && p.nome) || (p ? '@' + p.usuario : 'Amigo'); };
  const inicial = (n) => esc((String(n || '?').replace(/^@/, '').charAt(0) || '?').toUpperCase());
  function avatar(nome, cor, tam) {
    return '<span class="avatar" style="width:' + (tam || 40) + 'px;height:' + (tam || 40) + 'px;background:' + (cor || '#ECE9FF') + '">' + inicial(nome) + '</span>';
  }
  const amigosAceitos = () => AMG.lista.filter((x) => x.status === 'aceita').map(outroDe);

  function linhaAgora(r, id) {
    if (!estudandoAgora(r)) return '';
    const a = r.agora;
    const pausa = a.fase !== 'foco' && a.fase !== 'livre';
    return '<div class="agora-amigo"><span class="dot vivo"></span><span style="flex:1">' + (pausa ? 'No intervalo' : 'Estudando agora') + (a.cat ? ' · ' + esc(a.cat) : '') + '</span>' +
      (pausa ? '' : '<span class="display" data-amigo-vivo="' + esc(id) + '">' + fmtRelogio(vivoDe(r)) + '</span>') + '</div>';
  }

  function telaAmigos() {
    let h = '<div class="row between"><div class="row"><a class="icon-btn" href="#inicio" aria-label="Voltar">' + svg(I.back) + '</a><h1>Amigos</h1></div>' +
      (amigosOk() && AMG.eu ? '<button class="icon-btn" data-a="amigos-atualizar" aria-label="Atualizar">' + svg(I.refresh) + '</button>' : '') + '</div>';
    if (!SYNC_ATIVO) return h + '<div class="card vazio">Para ter amigos, o app precisa estar ligado ao Supabase (veja o GUIA).</div>';
    if (!Sync.user) return h + '<div class="card vazio">Sem conexão agora. Os amigos aparecem quando a internet voltar.</div>';
    if (!AMG.carregado) { Amigos.carregar(); return h + '<div class="vazio carregando"><span class="giro grande" aria-hidden="true"></span>Carregando seus amigos…</div>'; }
    if (AMG.erro) h += '<div class="aviso" role="alert">' + esc(AMG.erro) + '</div>';
    if (!AMG.eu) {
      if (AMG.erro) return h;
      return h + '<form class="card col" data-form="amigo-usuario"><div class="bold">Escolha seu @</div><div class="small muted">É como seus amigos vão te achar. Eles veem só o resumo: tempo de hoje e da semana, nível, sequência e se você está estudando agora.</div>' +
        '<label class="campo">Seu @<input name="u" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="ex.: giovanna.estuda" pattern="@?[a-zA-Z0-9_.]{3,20}" required></label><button class="btn bloco" type="submit">Salvar</button></form>';
    }
    const eu = meuId();
    const aceitos = amigosAceitos();
    const recebidos = AMG.lista.filter((x) => x.status === 'pendente' && x.para === eu);
    const enviados = AMG.lista.filter((x) => x.status === 'pendente' && x.de === eu);

    h += '<form class="card col" data-form="amigo-add"><div class="row between"><span class="bold">Adicionar amigo</span><button type="button" class="link small" data-a="amigo-meu-usuario">Você é @' + esc(AMG.eu.usuario) + '</button></div>' +
      '<div class="row"><input name="u" aria-label="@ do amigo" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="@ do amigo" class="campo-linha" style="flex:1;min-width:0" required><button class="btn peq" type="submit">Adicionar</button></div></form>';

    if (recebidos.length) {
      h += '<div class="card col"><div class="bold">Pedidos para você</div>' + recebidos.map((x) =>
        '<div class="lista-item">' + avatar(nomeAmigo(x.de), '#FBE3ED', 36) + '<span style="flex:1"><b>' + esc(nomeAmigo(x.de)) + '</b><br><span class="small muted">@' + esc((AMG.perfis[x.de] || {}).usuario || '') + '</span></span>' +
        '<button class="btn peq" data-a="amigo-aceitar" data-id="' + esc(x.de) + '">Aceitar</button><button class="icon-btn" style="background:var(--bg)" data-a="amigo-recusar" data-id="' + esc(x.de) + '" aria-label="Recusar">' + svg(I.x, 18) + '</button></div>').join('') + '</div>';
    }

    const hoje = diaKey();
    const recHoje = AMG.reacoes.filter((x) => x.dia === hoje);
    if (recHoje.length) {
      const por = {};
      recHoje.forEach((x) => { (por[x.de] = por[x.de] || []).push(x.emoji); });
      h += '<div class="card col" style="gap:6px"><div class="bold">Reações de hoje para você</div>' + Object.keys(por).map((id) =>
        '<div class="row small"><span style="flex:1">' + esc(nomeAmigo(id)) + '</span><span style="font-size:20px">' + por[id].join(' ') + '</span></div>').join('') + '</div>';
    }

    // metas em dupla
    AMG.lista.filter((x) => x.status === 'aceita' && x.meta_dupla_min).forEach((x) => {
      const id = outroDe(x);
      const meta = x.meta_dupla_min * 60;
      const mio = minhaSemana(), dele = semanaDe(AMG.resumos[id]);
      const tot = mio + dele;
      h += '<div class="card col dupla"><div class="row between"><span class="bold">Meta em dupla com ' + esc(nomeAmigo(id)) + '</span><button class="link small" data-a="amigo-dupla" data-id="' + esc(id) + '">Editar</button></div>' +
        '<div class="display" style="font-size:26px">' + fmtDur(tot) + ' <span class="small muted" style="font-family:inherit">de ' + fmtDur(meta) + ' na semana</span></div>' +
        '<div class="barra dupla-barra"><div style="width:' + (100 * Math.min(1, mio / meta)).toFixed(1) + '%;background:var(--roxo,#5B4BDB)"></div><div style="width:' + (100 * Math.min(1 - Math.min(1, mio / meta), dele / meta)).toFixed(1) + '%;background:#C2417A"></div></div>' +
        '<div class="row small" style="gap:14px"><span><span class="dot" style="background:#5B4BDB"></span> Você ' + fmtDur(mio) + '</span><span><span class="dot" style="background:#C2417A"></span> ' + esc(nomeAmigo(id)) + ' ' + fmtDur(dele) + '</span>' +
        (tot >= meta ? '<span class="pill verde" style="margin-left:auto">Batida!</span>' : '<span class="muted" style="margin-left:auto">faltam ' + fmtDur(meta - tot) + '</span>') + '</div></div>';
    });

    if (!aceitos.length) {
      h += '<div class="card vazio-convite"><span class="vc-ic" aria-hidden="true">👋</span><span class="bold">Chame alguém para estudar junto</span><span class="small muted">Mande um pedido pelo @ da pessoa. Quando ela aceitar, aparece aqui o resumo do dia dela e o ranking da semana.</span><button class="btn peq" data-a="focar-amigo">+ Adicionar amigo</button></div>';
    } else {
      // ranking da semana
      const linhas = aceitos.map((id) => ({ id, nome: nomeAmigo(id), seg: semanaDe(AMG.resumos[id]) }))
        .concat([{ id: eu, nome: 'Você', seg: minhaSemana(), eu: true }]).sort((a, b) => b.seg - a.seg);
      const max = Math.max(1, linhas[0].seg);
      h += '<div class="card col" style="gap:10px"><div class="row between"><span class="bold">Ranking da semana</span><span class="tiny muted">segunda a domingo</span></div>' + linhas.map((l, i) =>
        '<div class="rank' + (l.eu ? ' eu' : '') + '"><span class="pos">' + (i === 0 && l.seg > 0 ? '🏆' : i + 1) + '</span><span class="rank-nome">' + esc(l.nome) + '</span><span class="rank-barra"><span style="width:' + (100 * l.seg / max).toFixed(1) + '%"></span></span><span class="small bold" data-rank-id="' + esc(l.id) + '">' + fmtDur(l.seg) + '</span></div>').join('') + '</div>';

      // cartões dos amigos (quem está estudando primeiro)
      const ordem = aceitos.slice().sort((a, b) => (estudandoAgora(AMG.resumos[b]) ? 1 : 0) - (estudandoAgora(AMG.resumos[a]) ? 1 : 0) || hojeDe(AMG.resumos[b]) - hojeDe(AMG.resumos[a]));
      h += '<h2>Seus amigos</h2>';
      ordem.forEach((id) => {
        const r = AMG.resumos[id] || {};
        const row = AMG.lista.find((x) => outroDe(x) === id);
        const p = AMG.perfis[id] || {};
        const diaR = r.dia === hoje ? r.dia : hoje;
        h += '<div class="card col amigo"><div class="row">' + avatar(nomeAmigo(id), estudandoAgora(r) ? '#DDF3EC' : '#ECE9FF') +
          '<span style="flex:1"><b>' + esc(nomeAmigo(id)) + '</b><br><span class="small muted">@' + esc(p.usuario || '') + (r.nivel ? ' · Nv ' + r.nivel + ' ' + esc(r.titulo || '') : '') + '</span></span>' +
          (r.seq ? '<span class="pill amarelo">' + svg(I.flame, 14) + r.seq + '</span>' : '') + '</div>' +
          linhaAgora(r, id) +
          (r.v ? '<div class="grid2 small"><div><span class="muted">Hoje</span><br><b data-amigo-hoje="' + esc(id) + '">' + fmtDur(hojeDe(r)) + '</b></div><div><span class="muted">Semana</span><br><b>' + fmtDur(semanaDe(r)) + '</b></div></div>' : '<div class="small muted">Ainda não abriu o app desde que vocês viraram amigos.</div>') +
          '<div class="row reacoes">' + EMOJIS.map((em) => '<button class="reagir' + (em === '❤️' ? ' coracao' : '') + (AMG.enviadasHoje[id + '|' + diaR + '|' + em] ? ' on' : '') + (AMG.ultimaReacao === id + '|' + diaR + '|' + em && Date.now() - AMG.ultimaReacaoEm < 800 ? ' pop' : '') + '" data-a="amigo-reagir" data-id="' + esc(id) + '" data-v="' + em + '" aria-label="Mandar ' + em + '">' + (em === '❤️' ? CORACAO : em) + '</button>').join('') +
          '<button class="link small" style="margin-left:auto" data-a="amigo-menu" data-id="' + esc(id) + '">' + (row && row.meta_dupla_min ? 'Dupla ✓' : 'Mais') + '</button></div></div>';
      });
    }

    if (enviados.length) {
      h += '<div class="card col"><div class="bold">Esperando aceitar</div>' + enviados.map((x) =>
        '<div class="lista-item small"><span style="flex:1">@' + esc((AMG.perfis[x.para] || {}).usuario || '…') + '</span><button class="link" data-a="amigo-cancelar" data-id="' + esc(x.para) + '">Cancelar</button></div>').join('') + '</div>';
    }
    h += '<div class="tiny muted" style="text-align:center">Seus amigos veem só o resumo: tempo de hoje e da semana, nível, sequência e a categoria que você está estudando agora.</div>';
    return h;
  }

  // cartão pequeno no Início
  function cardAmigosInicio() {
    if (!amigosOk()) return '';
    if (!AMG.carregado) return '<span id="card-amigos"></span>';
    if (AMG.erro) return '<span id="card-amigos"></span>';
    if (!AMG.eu) return '<a id="card-amigos" href="#amigos" class="card pad-s row"><span class="pill rosa" style="padding:4px 8px">Novo</span><span style="flex:1" class="small">Estude junto com amigos: escolha seu @</span>' + svg(I.chevR, 18) + '</a>';
    const ac = amigosAceitos();
    const pend = AMG.lista.filter((x) => x.status === 'pendente' && x.para === meuId()).length;
    const agora = ac.filter((id) => estudandoAgora(AMG.resumos[id]));
    const rec = AMG.reacoes.filter((x) => x.dia === diaKey()).length;
    let txt;
    if (pend) txt = pend + (pend === 1 ? ' pedido de amizade' : ' pedidos de amizade');
    else if (agora.length) txt = agora.map(nomeAmigo).slice(0, 2).join(' e ') + (agora.length > 2 ? ' e mais ' + (agora.length - 2) : '') + (agora.length === 1 ? ' está' : ' estão') + ' estudando agora';
    else if (ac.length) {
      const pos = ac.map((id) => semanaDe(AMG.resumos[id])).filter((s) => s > minhaSemana()).length + 1;
      txt = 'Você está em ' + pos + 'º no ranking da semana';
    } else txt = 'Adicione amigos pelo @';
    return '<a id="card-amigos" href="#amigos" class="card pad-s row">' + (agora.length ? '<span class="dot vivo"></span>' : svg(I.amigos, 20)) + '<span style="flex:1" class="small">' + esc(txt) + (rec ? ' · ' + rec + ' reaç' + (rec === 1 ? 'ão' : 'ões') + ' hoje' : '') + '</span>' + svg(I.chevR, 18) + '</a>';
  }

  function atualizarAmigosVivo() {
    document.querySelectorAll('[data-amigo-vivo]').forEach((el) => { const r = AMG.resumos[el.dataset.amigoVivo]; if (r) el.textContent = fmtRelogio(vivoDe(r)); });
    document.querySelectorAll('[data-amigo-hoje]').forEach((el) => { const r = AMG.resumos[el.dataset.amigoHoje]; if (r) el.textContent = fmtDur(hojeDe(r)); });
  }

  // ====================================================================
  // Ações
  // ====================================================================
  function verificarNovidades(xpAntes, nivelAntes) {
    const nv = nivelDe(resumoXP().xp);
    const novas = conquistasObtidas().filter((id) => !S.conquistasVistas.includes(id));
    if (novas.length) {
      S.conquistasVistas = S.conquistasVistas.concat(novas);
      salvar();
      const q = CONQUISTAS.find((x) => x.id === novas[0]);
      setTimeout(() => toast('Nova medalha: ' + q.nome + '!'), 2800);
    }
    if (nv.nivel > nivelAntes) setTimeout(() => toast('Subiu para o nível ' + nv.nivel + ' · ' + nv.titulo + '!'), novas.length ? 5600 : 2800);
  }

  const acoes = {
    'play': (el) => {
      const id = el.dataset.id;
      if (S.atual && S.atual.assuntoId !== id) { toast('Encerre a sessão atual antes de começar outra'); ir('timer'); return; }
      if (!S.atual) iniciarSessao(id, S.config.modoPadrao || 'livre');
      ir('timer');
    },
    'modo': (el) => { trocarModo(el.dataset.modo); S.config.modoPadrao = el.dataset.modo; salvar(); render(); },
    'pausar': () => { ultimoPP = Date.now(); pausarRetomar(); if (S.atual && S.atual.rodando) pedirTelaLigada(); render(); },
    'pular': () => { pularFase(); render(); },
    'pomo-intervalo': () => { if (!S.atual) return; comecarFase(S.atual.fase === 'foco' ? 'pausa' : S.atual.fase); fecharModal(); render(); },
    'pomo-foco': () => { if (!S.atual) return; comecarFase('foco'); fecharModal(); render(); },
    'pomo-mais': () => { if (!S.atual) return; comecarFase('pausa'); fecharModal(); render(); },
    'testar-alarme': () => { Alarme.preparar(); Alarme.tocar(4); toast('Se não ouviu, aumente o volume do aparelho'); },
    'comecar-estudar': () => {
      if (S.atual) { ir('timer'); return; }
      const u = ultimoAssunto();
      if (u) iniciarSessao(u.assunto.id, S.config.modoPadrao || 'livre');
      ir('timer');
    },
    'play-tarefa': (el) => {
      const t = S.tarefas.find((x) => x.id === el.dataset.id); if (!t || !t.assuntoId) return;
      if (S.atual && S.atual.assuntoId !== t.assuntoId) { toast('Encerre a sessão atual antes de começar outra'); ir('timer'); return; }
      if (!S.atual) iniciarSessao(t.assuntoId, S.config.modoPadrao || 'livre');
      if (S.atual) { S.atual.tarefaId = t.id; salvar(); }
      ir('timer');
    },
    'meta-modo': (el) => modalMeta(el.dataset.v),
    'instalar': async (el) => {
      if (el.classList.contains('ativo')) return;
      el.classList.add('ativo', 'animando');
      await new Promise((ok) => setTimeout(ok, 1100));
      if (pedidoInstalar) {
        try { pedidoInstalar.prompt(); const r = await pedidoInstalar.userChoice; if (r && r.outcome === 'accepted') pedidoInstalar = null; } catch (e) { /* */ }
      } else if (ehIOS()) {
        abrirModal('<div class="row between"><h2>Instalar no iPhone</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
          '<ol class="passos-inst"><li>Abra este site no <b>Safari</b>.</li><li>Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima).</li><li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li></ol>' +
          '<div class="small muted">O ícone do broto aparece na tela inicial e o app abre em tela cheia.</div>');
      } else toast('Use o menu do navegador (⋮) › Instalar app ou Adicionar à tela inicial');
      setTimeout(() => { el.classList.remove('ativo', 'animando'); }, 600);
    },
    'menu': () => abrirMenu(),
    'menu-recolher': () => { menuRecolhido(true); toast('Menu escondido. Abra pelo botão ☰ no topo'); setTimeout(() => flutBtn.focus({ preventScroll: true }), 50); },
    'menu-mostrar': () => { menuRecolhido(false); fecharMenu(); },
    'menu-fechar': () => fecharMenu(),
    'tema': (el) => { try { localStorage.setItem('estudos:tema', el.dataset.v); } catch (e) { /* */ } aplicarTema(); render(); },
    'prazo-novo': (el) => modalPrazo(null, el.dataset.k && el.dataset.k >= diaKey() ? el.dataset.k : null),
    'prazo-editar': (el) => modalPrazo(el.dataset.id),
    'prazo-tipo': (el) => { if (rascPrazo) rascPrazo.tipo = el.dataset.v; document.querySelectorAll('.pz-tipo').forEach((b) => b.classList.toggle('on', b === el)); },
    'prazo-apagar': async (el) => { const p = (S.prazos || []).find((x) => x.id === el.dataset.id); if (!p) return; if (!(await confirmar('Apagar "' + p.titulo + '"?', 'Apagar'))) { modalPrazo(p.id); return; } S.prazos = S.prazos.filter((x) => x.id !== p.id); S.removidos.push(p.id); salvar(); fecharModal(); render(); toast('Apagado'); },
    'prazo-revisao': (el) => { const p = (S.prazos || []).find((x) => x.id === el.dataset.id); if (!p) return; const n = criarRevisoes(p); salvar(); fecharModal(); render(); toast(n ? n + (n === 1 ? ' revisão criada' : ' revisões criadas') + ' no Planner' : 'As revisões já existem ou as datas já passaram'); },
    'prazos-aba': (el) => { ui.prazosAba = el.dataset.v; render(); },
    'abrir-resumo': (el) => { ui.resumoOff = Number(el.dataset.v) || 0; ir('semana'); },
    'fechar-resumo': (el) => { S.avisos.resumoFechado = el.dataset.k; salvar(); render(); },
    'resumo-sem': (el) => { ui.resumoOff = Math.min(0, (ui.resumoOff || 0) + Number(el.dataset.d)); render(); },
    'resumo-compartilhar': async () => { try { await imagemResumo(); } catch (e) { toast('Não deu para criar a imagem'); } },
    'atualizar-app': () => { gravarLocal(); location.reload(); },
    'amigos-atualizar': () => { Amigos.carregar(); toast('Atualizando…'); },
    'amigo-aceitar': (el) => Amigos.aceitar(el.dataset.id),
    'amigo-recusar': async (el) => { if (await confirmar('Recusar o pedido de ' + nomeAmigo(el.dataset.id) + '?', 'Recusar')) Amigos.remover(el.dataset.id); },
    'amigo-cancelar': (el) => Amigos.remover(el.dataset.id),
    'amigo-reagir': (el) => Amigos.reagir(el.dataset.id, el.dataset.v),
    'amigo-menu': (el) => {
      const id = el.dataset.id, row = AMG.lista.find((x) => outroDe(x) === id) || {};
      abrirModal('<div class="row between"><h2>' + esc(nomeAmigo(id)) + '</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
        '<button class="btn bloco claro" data-a="amigo-dupla" data-id="' + esc(id) + '">' + (row.meta_dupla_min ? 'Editar meta em dupla (' + fmtDur(row.meta_dupla_min * 60) + ')' : 'Criar meta em dupla') + '</button>' +
        '<button class="btn bloco contorno" data-a="amigo-remover" data-id="' + esc(id) + '">Desfazer amizade</button>');
    },
    'amigo-dupla': (el) => {
      const id = el.dataset.id, row = AMG.lista.find((x) => outroDe(x) === id) || {};
      abrirModal('<div class="row between"><h2>Meta em dupla</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div>' +
        '<div class="small muted">O tempo de vocês dois na semana é somado. ' + esc(nomeAmigo(id)) + ' vê e pode editar a mesma meta.</div>' +
        '<form class="col" data-form="amigo-dupla" data-id="' + esc(id) + '"><label class="campo">Horas por semana, somando os dois<input name="h" type="number" inputmode="decimal" min="0.5" max="100" step="0.5" value="' + (row.meta_dupla_min ? row.meta_dupla_min / 60 : 10) + '" required></label><button class="btn bloco" type="submit">Salvar</button></form>' +
        (row.meta_dupla_min ? '<button class="btn bloco contorno" data-a="amigo-dupla-off" data-id="' + esc(id) + '">Desligar meta em dupla</button>' : ''));
    },
    'amigo-dupla-off': (el) => { fecharModal(); Amigos.metaDupla(el.dataset.id, 0); },
    'amigo-remover': async (el) => { const id = el.dataset.id; if (await confirmar('Desfazer a amizade com ' + nomeAmigo(id) + '? Vocês param de ver o resumo um do outro.', 'Desfazer')) { Amigos.remover(id); toast('Amizade desfeita'); } },
    'amigo-meu-usuario': () => abrirModal('<div class="row between"><h2>Seu @</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div><div class="small muted">Mande seu @ para quem quiser adicionar você.</div>' +
      '<form class="col" data-form="amigo-usuario"><label class="campo">Seu @<input name="u" autocapitalize="none" autocorrect="off" spellcheck="false" value="' + esc(AMG.eu ? AMG.eu.usuario : '') + '" required></label><button class="btn bloco" type="submit">Salvar</button></form>'),
    'colar-plano': () => abrirModal('<div class="row between"><h2>Colar plano</h2><button class="icon-btn" style="background:var(--bg)" data-a="fechar-modal" aria-label="Fechar">' + svg(I.x) + '</button></div><form class="col" data-form="plano-texto"><label class="campo">Texto do plano (começa com {)<textarea name="txt" rows="8" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:13px" required></textarea></label><button class="btn bloco" type="submit">Continuar</button></form>'),
    'remover-plano': async (el) => {
      const base = el.dataset.id;
      const pend = S.tarefas.filter((t) => t.id.indexOf(base) === 0 && !t.feita);
      if (!(await confirmar('Remover as ' + pend.length + ' tarefas ainda não feitas deste plano? As feitas continuam.', 'Remover pendentes'))) return;
      S.tarefas = S.tarefas.filter((t) => !(t.id.indexOf(base) === 0 && !t.feita));
      S.removidos = S.removidos.concat(pend.map((t) => t.id));
      if (!S.tarefas.some((t) => t.id.indexOf(base) === 0)) S.planos = (S.planos || []).filter((x) => x.base !== base);
      salvar(); render(); toast('Tarefas pendentes removidas');
    },
    'encerrar': () => { encerrarSessao(); fecharModal(); ir('encerrar'); },
    'foco': (el) => { S.pendente.nota = ($('#nota') || {}).value || S.pendente.nota; S.pendente.foco = el.dataset.v; gravarLocal(); render(); },
    'salvar-sessao': () => {
      const p = S.pendente;
      p.nota = (($('#nota') || {}).value || '').trim();
      const ck = $('#concluir-tarefa');
      if (ck && ck.checked) { const t = S.tarefas.find((x) => x.id === p.tarefaId); if (t) { t.feita = true; t.atualizadoEm = Date.now(); } }
      const nivelAntes = nivelDe(resumoXP().xp).nivel;
      const xpAntes = resumoXP().xp;
      if (p.duracaoSeg >= 60 || p.nota) {
        S.sessoes.push(p);
      }
      S.pendente = null;
      salvar();
      const ganho = resumoXP().xp - xpAntes;
      toast(ganho > 0 ? '+' + ganho + ' XP!' : 'Salvo');
      verificarNovidades(xpAntes, nivelAntes);
      ir('inicio');
    },
    'descartar-sessao': async () => {
      if (!(await confirmar('Descartar esta sessão? O tempo não vai contar.', 'Descartar'))) return;
      S.pendente = null; salvar(); ir('inicio');
    },
    'nova-cat': () => { rascunho = { nova: true, id: uid(), nome: '', cor: PALETA[S.categorias.length % PALETA.length].cor, metaSemanalMin: 0, assuntos: [{ id: uid(), nome: '' }] }; modalCategoria(); },
    'editar-cat': (el) => { const c = S.categorias.find((x) => x.id === el.dataset.id); if (!c) return; rascunho = JSON.parse(JSON.stringify(c)); modalCategoria(); },
    'novo-assunto': (el) => modalNovoAssunto(el.dataset.id),
    'rasc-cor': (el) => { lerRascunho(); rascunho.cor = el.dataset.v; modalCategoria(); },
    'rasc-add-assunto': () => { lerRascunho(); rascunho.assuntos.push({ id: uid(), nome: '' }); modalCategoria(); const ins = document.querySelectorAll('[data-rasc-assunto]'); if (ins.length) ins[ins.length - 1].focus(); },
    'rasc-del-assunto': (el) => { lerRascunho(); rascunho.assuntos.splice(Number(el.dataset.i), 1); modalCategoria(); },
    'salvar-cat': () => {
      lerRascunho();
      const c = rascunho;
      c.nome = c.nome.trim();
      if (!c.nome) { toast('Dê um nome para a categoria'); return; }
      c.assuntos = c.assuntos.map((a) => ({ id: a.id, nome: a.nome.trim() })).filter((a) => a.nome);
      if (S.atual && S.atual.categoriaId === c.id && !c.assuntos.some((a) => a.id === S.atual.assuntoId)) { toast('Encerre a sessão deste assunto antes de removê-lo'); return; }
      const limpa = { id: c.id, nome: c.nome, cor: c.cor, metaSemanalMin: c.metaSemanalMin, assuntos: c.assuntos };
      const i = S.categorias.findIndex((x) => x.id === c.id);
      if (i >= 0) S.categorias[i] = limpa; else S.categorias.push(limpa);
      salvar(); fecharModal(); render();
    },
    'apagar-cat': async () => {
      lerRascunho();
      const c = rascunho;
      if (S.atual && S.atual.categoriaId === c.id) { toast('Encerre a sessão atual antes'); return; }
      if (!(await confirmar('Apagar a categoria "' + c.nome + '" e seus assuntos?', 'Apagar categoria'))) { modalCategoria(); return; }
      S.categorias = S.categorias.filter((x) => x.id !== c.id);
      salvar(); fecharModal(); render();
    },
    'fechar-modal': () => fecharModal(),
    'fechar-aviso-local': () => { S.avisos.localFechado = true; salvar(); render(); },
    'planner-aba': (el) => { ui.plannerAba = el.dataset.v; render(); },
    'hb-ano': (el) => { const a = (ui.hbAno || new Date().getFullYear()) + Number(el.dataset.d); if (a > new Date().getFullYear()) return; ui.hbAno = a; render(); },
    'hb-vista': (el) => { ui.hbVista = el.dataset.v; render(); },
    'hb-novo': () => modalNovoHabito(),
    'hb-sugestao': (el) => modalNovoHabito(null, SUGESTOES_HABITO[Number(el.dataset.i)]),
    'hb-editar': (el) => modalNovoHabito(el.dataset.id),
    'hb-rasc-emoji': (el) => {
      if (!rascHabito || el.dataset.v === '__img') return;
      rascHabito.emoji = el.dataset.v; rascHabito.img = '';
      if (el.parentNode.querySelector('[data-v="__img"]') || EMOJIS_HABITO.indexOf(el.dataset.v) >= 0) hbAtualizarGrade();
      else el.parentNode.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', b === el); });
    },
    'hb-rasc-cor': (el) => { if (!rascHabito) return; rascHabito.cor = el.dataset.v; el.parentNode.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b === el); b.setAttribute('aria-pressed', b === el); }); },
    'hb-detalhe': (el) => { ui.hbMes = null; modalHabito(el.dataset.id); },
    'hb-mes': (el) => { const b = ui.hbMes ? keyParaData(ui.hbMes + '-01') : new Date(); const n = new Date(b.getFullYear(), b.getMonth() + Number(el.dataset.d), 1); if (diaKey(n) > diaKey()) return; ui.hbMes = n.getFullYear() + '-' + pad(n.getMonth() + 1); modalHabito(el.dataset.id); },
    'hb-cal': (el) => { if (el.dataset.k > diaKey()) return; hbMarcar(el.dataset.id, el.dataset.k, 1, true); modalHabito(el.dataset.id); render(); },
    'hb-hoje': (el) => { const x = habitos().find((y) => y.id === el.dataset.id); if (!x) return; const k = diaKey(); hbMarcar(x.id, k, hbFeito(x, k) ? -hbAlvo(x) : hbAlvo(x)); render(); if (hbFeito(x, k)) toast((hbImg(x) ? '' : (x.emoji || '✅') + ' ') + x.nome + ' feito hoje'); },
    'hb-mais': (el) => { const x = hbMarcar(el.dataset.id, diaKey(), 1); render(); if (x && hbQtd(x, diaKey()) === hbAlvo(x)) toast('🎉 Meta de ' + x.nome.toLowerCase() + ' batida hoje'); },
    'hb-menos': (el) => { hbMarcar(el.dataset.id, diaKey(), -1); render(); },
    'hb-apagar': async (el) => { const x = habitos().find((y) => y.id === el.dataset.id); if (!x) return; if (!(await confirmar('Apagar "' + x.nome + '" e todo o histórico dele?', 'Apagar'))) { modalHabito(x.id); return; } S.habitos = habitos().filter((y) => y.id !== x.id); S.removidos.push(x.id); salvar(); fecharModal(); render(); toast('Hábito apagado'); },
    'hb-compartilhar': async (el) => { el.disabled = true; try { await imagemHabitos(); } finally { el.disabled = false; } },
    'planner-dia': (el) => { ui.plannerDia = el.dataset.k; render(); },
    'planner-sem': (el) => { ui.plannerSemana += Number(el.dataset.d); ui.plannerDia = diaKey(addDias(segunda(new Date()), 7 * ui.plannerSemana + (ui.plannerSemana === 0 ? (new Date().getDay() + 6) % 7 : 0))); render(); },
    'editar-meta': () => modalMeta(),
    'cdt-mes': (el) => { const st = CDT[el.dataset.cal]; if (!st) return; st.mes = new Date(st.mes.getFullYear(), st.mes.getMonth() + Number(el.dataset.d), 1); cdtAtualizar(el.dataset.cal); },
    'cdt-dia': (el) => { const st = CDT[el.dataset.cal]; if (!st || !ehData(el.dataset.k)) return; st.sel = el.dataset.k; if (st.recolhe) st.aberto = false; cdtAtualizar(el.dataset.cal); },
    'cdt-abrir': (el) => {
      const st = CDT[el.dataset.cal]; if (!st) return;
      st.aberto = !st.aberto;
      if (st.aberto) { const d = keyParaData(st.sel); st.mes = new Date(d.getFullYear(), d.getMonth(), 1); }
      cdtAtualizar(el.dataset.cal);
      const lugar = $('[data-cdt="' + el.dataset.cal + '"]'); if (st.aberto && lugar && lugar.scrollIntoView) lugar.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    },
    'ag-plano': (el) => modalAgendarPlano(el.dataset.id),
    'reagendar-plano': (el) => modalAgendarPlano(el.dataset.id, 'atrasadas'),
    'tarefa-editar': (el) => modalTarefa(el.dataset.id),
    'focar-amigo': () => { const inp = $('[data-form="amigo-add"] input'); if (inp) { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); inp.focus({ preventScroll: true }); } },
    'focar-nova-tarefa': () => { const inp = $('[data-form="tarefa"] [name=texto]'); if (inp) { inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); inp.focus({ preventScroll: true }); } },
    'adiar-tarefa': (el) => { const t = S.tarefas.find((x) => x.id === el.dataset.id); if (!t) return; fecharModal(); adiarTarefas([t]); },
    'adiar-todas': () => { const l = naoFeitasAteHoje(); if (l.length) adiarTarefas(l); },
    'ag-tarefa': (el) => modalAgendarTarefa(el.dataset.id),
    'ag-tarefa-dia': (el) => {
      const t = S.tarefas.find((x) => x.id === el.dataset.id); const k = el.dataset.k; if (!t || !ehData(k)) return;
      agendarTarefa(t, k); salvar(); fecharModal(); render(); toast('Agendada para ' + (k === diaKey() ? 'hoje' : dataCurta(k)));
    },
    'desagendar': (el) => {
      const t = S.tarefas.find((x) => x.id === el.dataset.id); if (!t) return;
      desagendarTarefa(t); salvar(); render(); toast('Voltou para "A agendar"');
    },
    'ag-devolver': async (el) => {
      const g = gruposAAgendar().find((x) => x.base === el.dataset.id); if (!g || !g.agend.length) return;
      if (!(await confirmar('Devolver para "A agendar" as ' + g.agend.length + ' tarefas agendadas e ainda não feitas deste plano? As feitas continuam onde estão.', 'Desagendar', true))) return;
      g.agend.forEach(desagendarTarefa); salvar(); render(); toast(g.agend.length + (g.agend.length === 1 ? ' tarefa voltou' : ' tarefas voltaram') + ' para "A agendar"');
    },
    'apagar-tarefa': (el) => {
      const id = el.dataset.id; if (!S.tarefas.some((t) => t.id === id) || APAGANDO.has(id)) return;
      APAGANDO.set(id, setTimeout(() => apagarTarefaDeVez(id), 5000));
      render();
      toast('Tarefa apagada', () => { clearTimeout(APAGANDO.get(id)); APAGANDO.delete(id); render(); toast('Tarefa de volta'); });
    },
    'toast-desfazer': () => { const f = toast._desfazer; toast._desfazer = null; clearTimeout(toast._t); $('#toast').classList.remove('on', 'com-acao'); if (f) f(); },
    'stats-aba': (el) => { ui.statsAba = el.dataset.v; render(); },
    'stats-dia': (el) => { const k = ui.statsDia || diaKey(); const n = diaKey(addDias(keyParaData(k), Number(el.dataset.d))); if (n > diaKey()) return; ui.statsDia = n; render(); },
    'stats-sem': (el) => { ui.statsSemana = Math.min(0, ui.statsSemana + Number(el.dataset.d)); render(); },
    'stats-mes': (el) => { ui.statsMes = Math.min(0, ui.statsMes + Number(el.dataset.d)); render(); },
    'ver-sessao': (el) => modalSessao(el.dataset.id),
    'apagar-sessao': async (el) => {
      const id = el.dataset.id;
      if (!(await confirmar('Apagar esta sessão? O tempo e o XP dela saem das estatísticas.', 'Apagar sessão'))) return;
      S.sessoes = S.sessoes.filter((s) => s.id !== id); S.removidos.push(id);
      salvar(); fecharModal(); render();
    },
    'push-ativar': () => Push.ativar(),
    'push-desativar': () => Push.desativar(),
    'push-testar': () => Push.testar(),
    'permitir-notif': async () => {
      try {
        if (!('Notification' in window)) { toast('Este navegador não permite notificações aqui. No iPhone, instale o app na tela inicial primeiro.'); return; }
        const r = await Notification.requestPermission();
        toast(r === 'granted' ? 'Notificações ligadas' : 'Notificações não permitidas');
      } catch (e) { toast('Não foi possível pedir permissão'); }
    },
    'backup': () => {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'estudos-backup-' + diaKey() + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
    'sincronizar': async () => { await Sync.puxar(true); render(); },
    'sair': async () => { if (!(await confirmar('Sair desta conta neste aparelho?', 'Sair'))) return; await Sync.sair(); },
    'conf-sim': () => { const r = confirmResolver; confirmResolver = null; $('#modal-root').innerHTML = ''; if (r) r(true); },
    'conf-nao': () => fecharModal(),
    'login-aba': (el) => { ui.loginAba = el.dataset.v; ui.loginErro = ''; ui.loginInfo = ''; render(); },
    'esqueci': async () => {
      const email = (($('[name=email]') || {}).value || '').trim();
      if (!email) { ui.loginErro = 'Escreva seu e-mail primeiro.'; render(); return; }
      try { await Sync.cli.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); ui.loginErro = ''; ui.loginInfo = 'Se o e-mail tiver conta, chega um link para trocar a senha.'; } catch (e) { ui.loginErro = 'Não deu para enviar agora. Tente de novo.'; }
      render();
    }
  };

  function lerRascunho() {
    if (!rascunho) return;
    const nome = $('[data-rasc="nome"]'); if (nome) rascunho.nome = nome.value;
    const h = $('[data-rasc="metaH"]'), m = $('[data-rasc="metaM"]');
    if (h && m) rascunho.metaSemanalMin = clamp((parseInt(h.value, 10) || 0) * 60 + (parseInt(m.value, 10) || 0), 0, 6000);
    document.querySelectorAll('[data-rasc-assunto]').forEach((el) => { const a = rascunho.assuntos[Number(el.dataset.rascAssunto)]; if (a) a.nome = el.value; });
  }

  // no iPhone o efeito de "afundar" (:active) só aparece se a página escuta toques
  document.addEventListener('touchstart', () => {}, { passive: true });
  document.addEventListener('click', (e) => {
    const fundo = e.target.closest('[data-fundo]');
    if (fundo && e.target === fundo) { fecharModal(); return; }
    const el = e.target.closest('[data-a]');
    if (!el) return;
    const fn = acoes[el.dataset.a];
    if (fn) { e.preventDefault(); desbloquearAudio(); fn(el); }
  });

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#modal-root').innerHTML) fecharModal(); });

  document.addEventListener('change', (e) => {
    let el = e.target;
    let tipo = el.dataset.input;
    if (tipo === 'hora24') {
      const w = el.closest('[data-hora24]'); if (!w) return;
      const sel = w.querySelectorAll('select');
      el = { value: sel[0].value + ':' + sel[1].value, dataset: w.dataset, checked: false };
      tipo = w.dataset.hora24;
    }
    if (tipo === 'tema-sw') {
      const escuro = el.checked;
      try { localStorage.setItem('estudos:tema', escuro ? 'escuro' : 'claro'); } catch (er) { /* */ }
      document.querySelectorAll('.tema-chk').forEach((x) => { x.checked = escuro; });
      setTimeout(() => { aplicarTema(); if (!document.getElementById('gaveta').classList.contains('aberta')) render(); else temaPendente = true; }, 380);
      return;
    }
    if (tipo === 'hb-ck') {
      const x = habitos().find((y) => y.id === el.dataset.id); if (!x) return;
      hbMarcar(x.id, diaKey(), el.checked ? hbAlvo(x) : -hbAlvo(x));
      hbAtualizarAnel();
      const sm = el.closest('.nm-l').querySelector('small'); if (sm) sm.textContent = hbSubHoje(x);
      if (el.checked) { const c = hbFeitosHoje(); if (c.f === c.t) toast('🎉 Todos os hábitos de hoje feitos'); }
      return;
    }
    if (el.dataset.cfgPomo) {
      const k = el.dataset.cfgPomo;
      const lim = { foco: [1, 180], pausa: [1, 60], longa: [1, 90], ciclos: [2, 12] }[k];
      const v = clamp(parseInt(el.value, 10) || lim[0], lim[0], lim[1]);
      if (S.atual && S.atual.modo === 'pomodoro') avancarPomodoro(Date.now());
      S.config.pomodoro[k] = v; el.value = v; salvar();
      if (rota() === 'timer') render();
      return;
    }
    if (tipo === 'nome') { S.perfil.nome = el.value.trim().slice(0, 40); salvar(); toast('Nome salvo'); }
    else if (tipo === 'lemb-ativo' || tipo === 'lemb-hora') {
      const k = el.dataset.k, def = (LEMBRETES.find((x) => x[0] === k) || [])[3];
      if (!def) return;
      S.config[k] = S.config[k] || { ativo: false, hora: def };
      if (tipo === 'lemb-hora') S.config[k].hora = el.value || def; else S.config[k].ativo = el.checked;
      if (k === 'lembrete') S.avisos.lembrete = '';
      salvar();
      if (tipo === 'lemb-ativo') toast(el.checked ? (Push.estado === 'ativo' || Push.estado === 'carregando' ? 'Lembrete ligado' : 'Ligado. Toque em "Ativar neste aparelho" para receber com o app fechado') : 'Lembrete desligado');
    }
    else if (tipo === 'lembrete-hora') { S.config.lembrete.hora = el.value || '20:00'; S.avisos.lembrete = ''; salvar(); }
    else if (tipo === 'lembrete-ativo') {
      S.config.lembrete.ativo = el.checked; S.avisos.lembrete = ''; salvar();
      if (el.checked && 'Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (er) { /* */ } }
      toast(el.checked ? 'Lembrete ligado' : 'Lembrete desligado');
    }
    else if (tipo === 'tela-ligada') { S.config.telaLigada = el.checked; salvar(); }
    else if (tipo === 'alarme') { S.config.alarme = el.checked; salvar(); }
    else if (tipo === 'prazo-feito') { const p = (S.prazos || []).find((x) => x.id === el.dataset.id); if (p) { p.feito = el.checked; p.atualizadoEm = Date.now(); salvar(); setTimeout(render, 260); if (p.feito) toast('Feito! ' + tipoPrazo(p.tipo)[2] + ' ' + p.titulo); } }
    else if (tipo === 'tarefa') { const t = S.tarefas.find((x) => x.id === el.dataset.id); if (t) { t.feita = el.checked; t.atualizadoEm = Date.now(); salvar(); setTimeout(render, 260); } }
    else if (tipo === 'ag-previa') { const f = el.closest('form'); if (f) previaAgenda(f); }
    else if (tipo === 'hb-emoji-proprio') {
      if (!rascHabito || !el.value.trim()) return;
      const em = primeiroEmoji(el.value);
      if (!em) { toast('Isso não parece um emoji'); return; }
      rascHabito.emoji = em; rascHabito.img = ''; el.value = ''; hbAtualizarGrade();
    }
    else if (tipo === 'hb-img') {
      const f = el.files && el.files[0]; el.value = '';
      if (!f || !rascHabito) return;
      lerImagemHabito(f).then((img) => { if (!img) throw new Error('img'); if (!rascHabito) return; rascHabito.img = img; hbAtualizarGrade(); })
        .catch(() => toast('Não consegui abrir essa imagem'));
    }
    else if (tipo === 'importar-plano') {
      const f = el.files && el.files[0]; if (!f) return;
      el.value = '';
      const rd = new FileReader();
      rd.onload = () => perguntarEImportar(String(rd.result || ''));
      rd.readAsText(f);
    }
    else if (tipo === 'restaurar') {
      const f = el.files && el.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const dados = JSON.parse(rd.result);
          if (!dados || !Array.isArray(dados.sessoes)) throw new Error('arquivo');
          confirmar('Restaurar esta cópia? Ela vai se juntar aos dados atuais.', 'Restaurar', true).then((ok) => {
            if (!ok) return;
            S = mesclar(S, dados); S.atualizadoEm = Date.now(); salvar(); toast('Cópia restaurada'); render();
          });
        } catch (er) { toast('Esse arquivo não parece uma cópia do app'); }
      };
      rd.readAsText(f);
    }
  });

  document.addEventListener('submit', async (e) => {
    const f = e.target;
    const tipo = f.dataset.form;
    if (!tipo) return;
    e.preventDefault();
    const fd = new FormData(f);
    if (tipo === 'prazo') {
      const r = rascPrazo || {};
      const titulo = String(fd.get('titulo') || '').trim(); const data = String(fd.get('data') || '');
      if (!titulo || !/^\d{4}-\d{2}-\d{2}$/.test(data)) { toast('Preencha o nome e a data'); return; }
      S.prazos = S.prazos || [];
      let p = r.id ? S.prazos.find((x) => x.id === r.id) : null;
      const novo = !p;
      if (!p) { p = { id: uid(), criadoEm: Date.now(), feito: false }; S.prazos.push(p); }
      Object.assign(p, { titulo: titulo.slice(0, 80), tipo: r.tipo || 'prova', data, hora: String(fd.get('hora') || ''), categoriaId: String(fd.get('cat') || ''), nota: String(fd.get('nota') || '').slice(0, 500), atualizadoEm: Date.now() });
      let n = 0; if (novo && fd.get('revisao')) n = criarRevisoes(p);
      salvar(); fecharModal(); render();
      toast((novo ? 'Marcado' : 'Salvo') + (n ? ' · ' + n + (n === 1 ? ' revisão' : ' revisões') + ' no Planner' : ''));
      return;
    }
    if (tipo === 'habito') {
      const r = rascHabito || {};
      const nome = String(fd.get('nome') || '').trim(); if (!nome) { toast('Dê um nome ao hábito'); return; }
      const emDigitado = primeiroEmoji(String(fd.get('emojiProprio') || ''));
      if (emDigitado) { r.emoji = emDigitado; r.img = ''; }
      let x = r.id ? habitos().find((y) => y.id === r.id) : null;
      const novo = !x;
      if (!x) { x = { id: uid(), criadoEm: Date.now(), marcas: {} }; habitos().push(x); }
      Object.assign(x, { nome: nome.slice(0, 40), emoji: r.emoji || '✅', cor: r.cor || PALETA[0].cor, alvo: clamp(parseInt(fd.get('alvo'), 10) || 1, 1, 50), unidade: String(fd.get('unidade') || '').trim().slice(0, 16), freq: clamp(parseInt(fd.get('freq'), 10) || 7, 1, 7), atualizadoEm: Date.now() });
      if (hbImg(r)) x.img = r.img; else delete x.img;
      rascHabito = null; ui.plannerAba = 'habitos';
      salvar(); fecharModal(); render(); toast(novo ? 'Hábito criado' : 'Salvo');
      return;
    }
    if (tipo === 'agendar-plano') {
      const g = { pend: tarefasDoAgendamento(f.dataset.base, f.dataset.modo) }; if (!g.pend.length) { fecharModal(); return; }
      const o = lerFormAgenda(f);
      const plano = calcAgenda(g.pend, o.inicio, o.dias, o.porDia);
      if (!plano.length) { toast(o.dias.length ? 'Escolha a data de início' : 'Escolha pelo menos um dia da semana'); return; }
      plano.forEach((p) => p.tarefas.forEach((t) => agendarTarefa(t, p.data)));
      irParaDia(plano[0].data);
      salvar(); fecharModal(); ir('planner');
      toast(g.pend.length + (g.pend.length === 1 ? (f.dataset.modo === 'atrasadas' ? ' tarefa reagendada' : ' tarefa agendada') : (f.dataset.modo === 'atrasadas' ? ' tarefas reagendadas' : ' tarefas agendadas')) + ', até ' + dataCurta(plano[plano.length - 1].data));
      return;
    }
    if (tipo === 'tarefa-editar') {
      const t = S.tarefas.find((x) => x.id === f.dataset.id); if (!t) { fecharModal(); return; }
      const texto = String(fd.get('texto') || '').trim(); if (!texto) { toast('Escreva a tarefa'); return; }
      const bruto = String(fd.get('link') || '').trim(), link = limparLink(bruto);
      if (bruto && !link) { toast('Esse link não parece um endereço da internet (https://…)'); return; }
      t.texto = texto.slice(0, 200); t.assuntoId = String(fd.get('assunto') || ''); t.estMin = parseInt(fd.get('est'), 10) || 0;
      if (link) t.link = link; else delete t.link;
      t.atualizadoEm = Date.now(); salvar(); fecharModal(); render(); toast('Tarefa salva');
      return;
    }
    if (tipo === 'agendar-tarefa') {
      const t = S.tarefas.find((x) => x.id === f.dataset.id); const k = String(fd.get('data') || '');
      if (!t) { fecharModal(); return; }
      if (!ehData(k)) { toast('Escolha uma data'); return; }
      agendarTarefa(t, k); salvar(); fecharModal(); render(); toast('Agendada para ' + (k === diaKey() ? 'hoje' : dataCurta(k)));
      return;
    }
    if (tipo === 'tarefa') {
      const texto = String(fd.get('texto') || '').trim(); if (!texto) return;
      S.tarefas.push({ id: uid(), texto: texto.slice(0, 200), data: ui.plannerDia || diaKey(), feita: false, assuntoId: fd.get('assunto') || '', estMin: parseInt(fd.get('est'), 10) || 0 });
      salvar(); render();
      const inp = $('[data-form="tarefa"] [name=texto]'); if (inp) inp.focus();
    } else if (tipo === 'amigo-usuario') {
      if (await Amigos.escolherUsuario(fd.get('u'))) fecharModal();
    } else if (tipo === 'amigo-add') {
      await Amigos.adicionar(fd.get('u'));
    } else if (tipo === 'amigo-dupla') {
      const h = parseFloat(String(fd.get('h') || '').replace(',', '.')) || 0;
      fecharModal();
      await Amigos.metaDupla(f.dataset.id, clamp(Math.round(h * 60), 30, 6000));
    } else if (tipo === 'plano-texto') {
      await perguntarEImportar(String(fd.get('txt') || '').trim());
    } else if (tipo === 'nome') {
      const nome = String(fd.get('nome') || '').trim(); if (!nome) return;
      S.perfil.nome = nome.slice(0, 40); salvar(); render();
    } else if (tipo === 'assunto') {
      const nome = String(fd.get('nome') || '').trim(); if (!nome) return;
      const c = S.categorias.find((x) => x.id === f.dataset.cat); if (!c) return;
      c.assuntos.push({ id: uid(), nome: nome.slice(0, 60) }); salvar(); fecharModal(); render();
    } else if (tipo === 'meta') {
      const v = (suf) => clamp((parseInt(fd.get('h' + suf), 10) || 0) * 60 + (parseInt(fd.get('m' + suf), 10) || 0), 0, 1440);
      if (f.dataset.modo === 'dias') { S.metas.porDia = [0, 1, 2, 3, 4, 5, 6].map((i) => v(String(i))); }
      else { S.metas.porDia = null; S.metas.diariaMin = v(''); }
      S.avisos.lembrete = ''; salvar(); fecharModal(); render();
    } else if (tipo === 'sessao') {
      const s = S.sessoes.find((x) => x.id === f.dataset.id); if (!s) return;
      s.nota = String(fd.get('nota') || '').trim(); s.atualizadoEm = Date.now(); salvar(); fecharModal(); render(); toast('Anotação salva');
    } else if (tipo === 'nova-senha') {
      const senha = String(fd.get('senha') || '');
      if (senha.length < 6) { toast('A senha precisa ter pelo menos 6 caracteres'); return; }
      const { error } = await Sync.cli.auth.updateUser({ password: senha });
      fecharModal(); toast(error ? 'Não foi possível trocar a senha' : 'Senha trocada');
    } else if (tipo === 'login') {
      await Sync.entrar(ui.loginAba === 'criar', String(fd.get('email') || '').trim(), String(fd.get('senha') || ''), String(fd.get('nome') || '').trim());
    }
  });

  window.addEventListener('hashchange', () => { fecharModal(); render(); window.scrollTo(0, 0); });

  // ====================================================================
  // Lembrete da meta (enquanto o app está aberto ou em segundo plano)
  // ====================================================================
  function checarLembrete() {
    const L = S.config.lembrete;
    const hoje = diaKey();
    if (!L.ativo || !metaMin(hoje)) return;
    if (S.avisos.lembrete === hoje) return;
    const agora = new Date();
    const [hh, mm] = (L.hora || '20:00').split(':').map(Number);
    if (agora.getHours() * 60 + agora.getMinutes() < hh * 60 + mm) return;
    const falta = metaSeg(hoje) - totalDiaSeg(hoje, true);
    S.avisos.lembrete = hoje; gravarLocal();
    if (falta <= 0) return;
    const msg = 'Faltam ' + fmtDur(falta) + ' para a sua meta de hoje';
    if (Push.estado !== 'ativo') notificar('Lembrete de estudo', msg); // com push ativo, o aviso vem do servidor
    toast(msg);
  }

  // Cartão "Lembretes" em Ajustes
  const LEMBRETES = [
    ['lembrete', 'Estudar', 'se a meta do dia não estiver batida', '20:00'],
    ['lembretePrazo', 'Provas e prazos', 'no dia, na véspera, 3 e 7 dias antes', '09:00'],
    ['lembreteHabito', 'Hábitos', 'os que ainda faltam no dia', '21:00'],
  ];
  // hora sempre em 24 horas (1.9.0): duas listas (hora e minutos) em vez do input type=time,
  // que mostra AM/PM conforme o idioma do navegador. Minutos de 15 em 15, como o servidor dos lembretes
  function campoHora(valor, tipo, k, rotulo) {
    const p = String(valor || '20:00').split(':'); const hh = pad(clamp(parseInt(p[0], 10) || 0, 0, 23)), mm = pad(clamp(parseInt(p[1], 10) || 0, 0, 59));
    const mins = ['00', '15', '30', '45']; if (mins.indexOf(mm) < 0) { mins.push(mm); mins.sort(); }
    return '<span class="hora24" data-hora24="' + tipo + '"' + (k ? ' data-k="' + k + '"' : '') + ' role="group" aria-label="' + esc(rotulo) + '">' +
      '<select data-input="hora24" aria-label="Hora">' + Array.from({ length: 24 }, (_, i) => pad(i)).map((x) => '<option' + (x === hh ? ' selected' : '') + '>' + x + '</option>').join('') + '</select>' +
      '<b aria-hidden="true">:</b><select data-input="hora24" aria-label="Minutos">' + mins.map((x) => '<option' + (x === mm ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></span>';
  }
  function cartaoLembretes() {
    const e = Push.estado;
    const permitir = '<button class="btn peq claro" style="align-self:flex-start" data-a="permitir-notif">Permitir notificações</button>';
    const topo = {
      carregando: '<div class="small muted">Verificando este aparelho…</div>',
      'sem-conta': '<div class="small muted">Para receber lembretes com o app fechado, entre na sua conta. Sem conta, os avisos só aparecem com o app aberto.</div>' + permitir,
      instalar: '<div class="small muted">No iPhone, os lembretes só chegam com o app instalado na tela inicial: toque em Compartilhar › Adicionar à Tela de Início, abra o app por lá e volte aqui.</div>',
      'sem-suporte': '<div class="small muted">Este navegador não recebe notificações com o app fechado. Os avisos aparecem quando o app está aberto.</div>' + permitir,
      negado: '<div class="small muted">As notificações estão bloqueadas para o Estudos. Libere nos ajustes do aparelho (no iPhone: Ajustes › Notificações › Estudos) e volte aqui.</div>',
      inativo: '<div class="small muted">Receba os lembretes mesmo com o app fechado. Ative em cada aparelho em que quiser receber.</div><button class="btn peq" style="align-self:flex-start" data-a="push-ativar">' + svg(I.bell, 16) + ' Ativar neste aparelho</button>',
      ativo: '<div class="small lemb-ok">' + svg(I.bell, 16) + ' Ativos neste aparelho</div><div class="row" style="flex-wrap:wrap"><button class="btn peq claro" data-a="push-testar">Mandar um teste</button><button class="link" data-a="push-desativar">Desativar aqui</button></div>',
    }[e] || '';
    return '<div class="card col"><div class="bold">Lembretes</div>' + topo +
      LEMBRETES.map(([k, nome, desc, padrao]) => {
        const c = S.config[k] || { ativo: false, hora: padrao };
        return '<div class="lemb-linha"><span class="lemb-txt"><b>' + nome + '</b><span class="small muted">' + desc + '</span></span>' +
          '<span class="lemb-hora">' + campoHora(c.hora || padrao, 'lemb-hora', k, 'Horário do lembrete: ' + nome) + '</span>' +
          '<span class="sw"><input type="checkbox" class="check" role="switch" data-input="lemb-ativo" data-k="' + k + '"' + (c.ativo ? ' checked' : '') + ' aria-label="Lembrete: ' + nome + '"><span class="sw-trilho" aria-hidden="true"></span></span></div>';
      }).join('') + '</div>';
  }

  // ====================================================================
  // Lembretes push (chegam com o app fechado; quem manda é a função
  // "lembretes" do Supabase, a cada 15 minutos — ver supabase-push.sql)
  // ====================================================================
  const Push = {
    estado: 'carregando', // carregando | ativo | inativo | negado | sem-suporte | instalar | sem-conta
    suportado() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!CFG.vapidPublica; },
    chaveVapid() {
      const b = CFG.vapidPublica.replace(/-/g, '+').replace(/_/g, '/'), s = atob(b + '='.repeat((4 - (b.length % 4)) % 4));
      return Uint8Array.from(s, (c) => c.charCodeAt(0));
    },
    fuso() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Sao_Paulo'; } catch (e) { return 'America/Sao_Paulo'; } },
    async registro() { const reg = await navigator.serviceWorker.getRegistration(); if (!reg) throw new Error('sem service worker'); return reg; },
    async inscricao() { return (await this.registro()).pushManager.getSubscription(); },
    async guardar(sub) {
      const j = sub.toJSON();
      const { error } = await Sync.cli.from('push_inscricoes').upsert({ endpoint: j.endpoint, user_id: Sync.user.id, p256dh: j.keys.p256dh, auth: j.keys.auth, fuso: this.fuso() });
      if (error) throw error;
    },
    mudar(e) { if (this.estado !== e) { this.estado = e; if (rota() === 'ajustes') render(); } },
    // confere como está este aparelho (ao abrir o app e ao entrar na conta)
    async checar() {
      if (!SYNC_ATIVO || !Sync.user) return this.mudar('sem-conta');
      if (!this.suportado()) return this.mudar(ehIOS() && !appInstalado() ? 'instalar' : 'sem-suporte');
      if (Notification.permission === 'denied') return this.mudar('negado');
      if (!(await navigator.serviceWorker.getRegistration().catch(() => null))) return this.mudar('sem-suporte');
      try {
        const sub = await this.inscricao();
        if (sub && Notification.permission === 'granted') { this.mudar('ativo'); this.guardar(sub).catch(() => { /* tenta na próxima */ }); }
        else this.mudar('inativo');
      } catch (e) { this.mudar('inativo'); }
    },
    // precisa ser chamado direto do toque no botão (o iPhone exige)
    async ativar() {
      try {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') { this.mudar(perm === 'denied' ? 'negado' : 'inativo'); toast('Notificações não permitidas'); return; }
        const reg = await this.registro();
        let sub = await reg.pushManager.getSubscription();
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: this.chaveVapid() });
        await this.guardar(sub);
        this.mudar('ativo'); toast('Lembretes ativados neste aparelho');
      } catch (e) {
        console.error(e);
        toast(/push_inscricoes|relation|schema/i.test(String((e && e.message) || e)) ? 'Falta configurar os lembretes no Supabase (veja o GUIA)' : 'Não consegui ativar agora. Tente de novo.');
      }
    },
    async desativar(calado) {
      if (!this.suportado()) return;
      const sub = await this.inscricao().catch(() => null);
      if (sub) {
        if (Sync.cli && Sync.user) await Sync.cli.from('push_inscricoes').delete().eq('endpoint', sub.endpoint).then(() => {}, () => {});
        await sub.unsubscribe().catch(() => {});
      }
      this.mudar('inativo'); if (!calado) toast('Lembretes desativados neste aparelho');
    },
    async testar() {
      try {
        const { data, error } = await Sync.cli.functions.invoke('lembretes', { body: { teste: true } });
        if (error) throw error;
        toast(data && data.enviados ? 'Teste enviado! Deve chegar em alguns segundos.' : 'Nenhum aparelho ativado ainda');
      } catch (e) { console.error(e); toast('O teste falhou. Confira a função "lembretes" no Supabase.'); }
    },
  };

  // ====================================================================
  // Sincronização (Supabase)
  // ====================================================================
  const Sync = {
    cli: null, user: null, offline: false, status: 'parado', ultimo: 0, t: null, enviando: false,
    textoStatus() {
      if (this.status === 'erro') return 'Não conseguiu sincronizar agora' + (this.erro ? ' (' + this.erro + ')' : '') + '. Vai tentar de novo sozinho.';
      if (this.status === 'enviando') return 'Sincronizando…';
      return this.ultimo ? 'Sincronizado às ' + fmtHora(this.ultimo) : 'Ainda não sincronizado';
    },
    async iniciar() {
      try {
        const mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
        this.cli = mod.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true } });
        const { data } = await this.cli.auth.getSession();
        this.user = data && data.session ? data.session.user : null;
        this.cli.auth.onAuthStateChange((ev, sess) => {
          const antes = this.user ? this.user.id : null;
          this.user = sess ? sess.user : null;
          if (ev === 'PASSWORD_RECOVERY') { setTimeout(() => this.novaSenha(), 300); }
          if ((this.user ? this.user.id : null) !== antes) this.trocouUsuario();
        });
      } catch (e) {
        // sem internet: usa o último usuário deste aparelho
        const ult = localStorage.getItem(BASE_CHAVE + ':ultimo-usuario');
        if (ult) { this.offline = true; this.user = null; chave = BASE_CHAVE + ':' + ult; S = carregar(); if (window.EstudosCadernos) window.EstudosCadernos.iniciar(ult); }
      }
    },
    trocouUsuario() {
      resetAmigos();
      if (this.user) {
        chave = BASE_CHAVE + ':' + this.user.id;
        try { localStorage.setItem(BASE_CHAVE + ':ultimo-usuario', this.user.id); } catch (e) { /* */ }
        S = carregar();
        const nome = (this.user.user_metadata || {}).nome;
        if (!S.perfil.nome && nome) S.perfil.nome = nome;
        if (window.EstudosCadernos) window.EstudosCadernos.iniciar(this.user.id);
        render();
        this.puxar();
        Push.checar();
      } else if (!this.offline) {
        S = estadoInicial();
        render();
      }
    },
    async entrar(criar, email, senha, nome) {
      if (!this.cli) { ui.loginErro = 'Sem conexão com o servidor. Verifique a internet.'; render(); return; }
      ui.carregando = true; ui.loginErro = ''; ui.loginInfo = ''; render();
      try {
        if (criar) {
          const { data, error } = await this.cli.auth.signUp({ email, password: senha, options: { data: { nome }, emailRedirectTo: location.origin + location.pathname } });
          if (error) throw error;
          if (!data.session) { ui.loginAba = 'entrar'; ui.loginInfo = 'Conta criada! Abra o e-mail de confirmação e depois entre aqui.'; }
        } else {
          const { error } = await this.cli.auth.signInWithPassword({ email, password: senha });
          if (error) throw error;
        }
      } catch (e) {
        const m = String((e && e.message) || '');
        ui.loginErro = /invalid login/i.test(m) ? 'E-mail ou senha incorretos.' : /confirm/i.test(m) ? 'Confirme seu e-mail antes de entrar (veja sua caixa de entrada).' : /registered|exists/i.test(m) ? 'Esse e-mail já tem conta. Use Entrar.' : /password/i.test(m) ? 'A senha precisa ter pelo menos 6 caracteres.' : 'Não deu certo: ' + m;
      }
      ui.carregando = false;
      render();
    },
    novaSenha() {
      abrirModal('<h2>Escolha uma nova senha</h2><form class="col" data-form="nova-senha"><label class="campo">Nova senha<input name="senha" type="password" minlength="6" autocomplete="new-password" required></label><button class="btn bloco" type="submit">Trocar senha</button></form>');
    },
    async sair() {
      try { await Push.desativar(true); } catch (e) { /* */ } // não manda lembretes desta conta para este aparelho
      try { await this.cli.auth.signOut(); } catch (e) { /* */ }
      try { localStorage.removeItem(BASE_CHAVE + ':ultimo-usuario'); } catch (e) { /* */ }
      this.user = null; this.offline = false; resetAmigos(); render();
    },
    agendar() {
      if (!this.cli || !this.user) return;
      clearTimeout(this.t);
      this.t = setTimeout(() => this.enviar(), 1500);
    },
    async enviar() {
      if (!this.cli || !this.user) return;
      if (this.enviando) { this.agendar(); return; }
      this.enviando = true; this.status = 'enviando'; this.mostrar();
      try {
        const { error } = await this.cli.from('estados').upsert({ user_id: this.user.id, dados: S, atualizado_em: new Date().toISOString() });
        if (error) throw error;
        this.status = 'ok'; this.ultimo = Date.now(); this.erro = '';
        Amigos.publicar();
      } catch (e) { this.status = 'erro'; this.erro = String((e && e.message) || e).slice(0, 120); }
      this.enviando = false; this.mostrar();
    },
    async puxar(manual) {
      if (!this.cli || !this.user) { if (manual) toast('Sem conexão agora'); return; }
      try {
        const { data, error } = await this.cli.from('estados').select('dados').eq('user_id', this.user.id).maybeSingle();
        if (error) throw error;
        if (data && data.dados) {
          const antes = JSON.stringify(S);
          S = mesclar(S, data.dados);
          gravarLocal();
          if (JSON.stringify(S) !== antes) { if (!document.activeElement.matches('input,textarea,select,[contenteditable]')) renderSuave(); }
          if (JSON.stringify(S) !== JSON.stringify(normalizar(data.dados))) await this.enviar();
          else { this.status = 'ok'; this.ultimo = Date.now(); }
        } else {
          await this.enviar();
        }
        if (window.EstudosCadernos) window.EstudosCadernos.sincronizar();
        if (manual) toast('Sincronizado');
      } catch (e) {
        this.status = 'erro'; this.erro = String((e && e.message) || e).slice(0, 120);
        if (manual) toast('Não conseguiu sincronizar: ' + this.erro);
      }
      this.mostrar();
    },
    mostrar() { const el = $('#sync-status'); if (el) el.innerHTML = (this.status === 'enviando' ? '<span class="giro" aria-hidden="true"></span> ' : '') + esc(this.textoStatus()); }
  };

  // ====================================================================
  // Início do app
  // ====================================================================
  let ultimoSeg = 0;
  function tick() {
    const now = Date.now();
    if (S && S.atual) {
      const t = avancarPomodoro(now);
      if (t) { if (rota() === 'timer') render(); avisarTroca(t); }
      atualizarAoVivo();
    }
    if (rota() === 'amigos') atualizarAmigosVivo();
    if (now - ultimoSeg > 30000) { ultimoSeg = now; if (S) { checarLembrete(); checarPrazos(); } }
  }

  // avisa quando tem versão nova publicada (o iPhone pode manter a versão antiga aberta por dias)
  let ultimaChecagem = 0;
  async function checarVersao(forcar) {
    if (!forcar && Date.now() - ultimaChecagem < 5 * 60000) return;
    ultimaChecagem = Date.now();
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const v = (await r.json()).versao;
      const maior = (x, y) => { const a = String(x).split('.').map(Number), b = String(y).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return false; };
      if (v && maior(v, VERSAO) && !$('#aviso-versao')) {
        const d = document.createElement('div');
        d.id = 'aviso-versao'; d.setAttribute('role', 'status');
        d.innerHTML = '<span>Nova versão do app (' + esc(v) + ')</span><button data-a="atualizar-app">Atualizar</button>';
        document.body.appendChild(d);
      }
    } catch (e) { /* sem internet */ }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      checarVersao();
      if (S && S.atual) { pedirTelaLigada(); }
      if (Sync.user) Sync.puxar();
      if (amigosOk() && (rota() === 'amigos' || rota() === 'inicio')) Amigos.carregar(true);
      if (S) { tick(); renderSuave(); }
    }
  });

  async function iniciar() {
    S = carregar();
    if (SYNC_ATIVO) {
      view().innerHTML = '<div class="vazio carregando"><span class="giro grande" aria-hidden="true"></span>Carregando…</div>';
      await Sync.iniciar();
      if (Sync.user) {
        chave = BASE_CHAVE + ':' + Sync.user.id;
        try { localStorage.setItem(BASE_CHAVE + ':ultimo-usuario', Sync.user.id); } catch (e) { /* */ }
        S = carregar();
        const nome = (Sync.user.user_metadata || {}).nome;
        if (!S.perfil.nome && nome) S.perfil.nome = nome;
        Sync.puxar();
      }
    }
    if (window.EstudosCadernos && (!SYNC_ATIVO || Sync.user)) window.EstudosCadernos.iniciar(Sync.user ? Sync.user.id : 'local');
    render();
    if (S.atual && S.atual.rodando) pedirTelaLigada();
    setInterval(tick, 250);
    checarVersao(true);
    setInterval(() => { if (document.visibilityState === 'visible') checarVersao(); }, 30 * 60000);
    setInterval(() => { if (Sync.user && document.visibilityState === 'visible') { Sync.puxar(); if (rota() === 'amigos') Amigos.carregar(true); } }, 60000);
    let emMoldura = true;
    try { emMoldura = window.top !== window; } catch (e) { emMoldura = true; }
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !emMoldura) {
      navigator.serviceWorker.register('sw.js').then(() => Push.checar(), () => { /* sem modo offline */ });
    } else Push.checar();
  }

  // exposto só para testes
  window.EstudosCore = {
    get S() { return S; }, salvar, render, renderSuave, toast, svg, I, esc, uid, abrirModal, fecharModal, confirmar,
    PALETA, tons, diaKey, fmtDur, fmtHora, MESES, Sync, ir, rotaAtual: rota, Amigos, AMG, botaoBaixar, progressoBaixar
  };
  window.__estudos = { Alarme: () => Alarme, get S() { return S; }, set S(v) { S = v; }, render, mesclar, nivelDe, resumoXP, avancarPomodoro, estudadoAgora, conquistasObtidas, Push };

  // ---------- abas com indicador que desliza (baseado em Uiverse.io, por zanina-yassine) ----------
  const posSeg = new Map();
  function ajustarSegs() {
    rafSeg = 0;
    document.querySelectorAll('.seg').forEach((seg) => {
      const on = seg.querySelector(':scope > button.on');
      let ind = seg.querySelector(':scope > .seg-ind');
      if (!on || !on.offsetWidth) { if (ind) ind.style.opacity = '0'; return; }
      if (!ind) { ind = document.createElement('span'); ind.className = 'seg-ind'; ind.setAttribute('aria-hidden', 'true'); seg.prepend(ind); }
      const chave = Array.from(seg.querySelectorAll(':scope > button')).map((b) => (b.dataset.a || b.dataset.c || '') + ':' + b.textContent.trim()).join('|');
      const alvo = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight };
      const igual = (a, b) => a && b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
      const por = (q, anim) => { ind.style.transition = anim ? '' : 'none'; ind.style.opacity = '1'; ind.style.width = q.w + 'px'; ind.style.height = q.h + 'px'; ind.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)'; };
      if (!ind._pos) { const ant = posSeg.get(chave); if (ant && !igual(ant, alvo)) { por(ant, false); void ind.offsetWidth; por(alvo, true); } else por(alvo, false); }
      else if (!igual(ind._pos, alvo)) por(alvo, true);
      ind._pos = alvo; posSeg.set(chave, alvo);
    });
  }
  let rafSeg = 0;
  const pedirSegs = () => { if (!rafSeg) rafSeg = requestAnimationFrame(ajustarSegs); };
  new MutationObserver(pedirSegs).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', () => { document.querySelectorAll('.seg-ind').forEach((i) => { i._pos = null; }); pedirSegs(); });

  // ---------- dica flutuante com o nome do botão (baseada em Uiverse.io, por gharsh11032000) ----------
  const dica = document.createElement('div'); dica.id = 'dica-flut'; dica.setAttribute('role', 'tooltip'); document.body.appendChild(dica);
  const ALVO_DICA = '.pg-barra button[aria-label], .pg-barra label[aria-label], .icon-btn[aria-label], .ctrl-grande[aria-label], [data-dica]';
  let dicaT = 0, dicaSai = 0, dicaEl = null;
  function mostrarDica(el) {
    if (!el.isConnected) return;
    if (el.title) { el.dataset.titulo = el.title; el.removeAttribute('title'); }
    const txt = el.dataset.dica || el.dataset.titulo || el.getAttribute('aria-label'); if (!txt) return;
    dica.textContent = txt; dica.className = 'on' + (el.closest('.pg-barra, .ctrl-grande, .laco-menu') ? ' clara' : ''); dicaEl = el;
    const r = el.getBoundingClientRect(), d = { width: dica.offsetWidth, height: dica.offsetHeight };
    let x = r.left + r.width / 2 - d.width / 2; x = Math.max(8, Math.min(window.innerWidth - d.width - 8, x));
    let y = r.top - d.height - 10, baixo = false; if (y < 8) { y = r.bottom + 10; baixo = true; }
    dica.style.left = x + 'px'; dica.style.top = y + 'px'; dica.classList.toggle('baixo', baixo);
    dica.style.setProperty('--seta', (r.left + r.width / 2 - x) + 'px');
  }
  function esconderDica() { clearTimeout(dicaT); dica.className = ''; dicaEl = null; }
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    const el = e.target.closest && e.target.closest(ALVO_DICA); if (!el || el === dicaEl) return;
    clearTimeout(dicaT); dicaT = setTimeout(() => mostrarDica(el), 380);
  });
  document.addEventListener('pointerout', (e) => { if (e.pointerType === 'touch') return; const el = e.target.closest && e.target.closest(ALVO_DICA); if (el && !el.contains(e.relatedTarget)) esconderDica(); });
  document.addEventListener('pointerdown', (e) => {
    clearTimeout(dicaSai);
    if (e.pointerType !== 'touch') { esconderDica(); return; }
    const el = e.target.closest && e.target.closest(ALVO_DICA); if (!el) { esconderDica(); return; }
    clearTimeout(dicaT); dicaT = setTimeout(() => mostrarDica(el), 450);
  });
  ['pointerup', 'pointercancel'].forEach((ev) => document.addEventListener(ev, (e) => { if (e.pointerType !== 'touch') return; clearTimeout(dicaT); if (dicaEl) dicaSai = setTimeout(esconderDica, 1200); }));
  window.addEventListener('scroll', esconderDica, { passive: true });

  // ---------- menu que dá para esconder (PC e tablet) — 1.9.0 ----------
  // a escolha fica só neste aparelho (não sincroniza): no PC você pode querer o menu, no tablet não
  const MENU_KEY = 'estudos-menu-recolhido';
  const telaGrande = () => window.matchMedia('(min-width: 600px)').matches;
  function menuRecolhido(v) {
    if (v !== undefined) {
      try { if (v) localStorage.setItem(MENU_KEY, '1'); else localStorage.removeItem(MENU_KEY); } catch (e) { /* sem espaço */ }
      document.documentElement.classList.toggle('menu-recolhido', !!v);
      if (!v) setTimeout(() => moverIndicadorNav(true), 0);
    }
    return document.documentElement.classList.contains('menu-recolhido');
  }
  try { document.documentElement.classList.toggle('menu-recolhido', localStorage.getItem(MENU_KEY) === '1'); } catch (e) { /* ok */ }
  const flutBtn = document.createElement('button');
  flutBtn.id = 'gaveta-flut'; flutBtn.type = 'button'; flutBtn.className = 'gaveta-btn gaveta-flut';
  flutBtn.dataset.a = 'menu'; flutBtn.setAttribute('aria-label', 'Abrir menu'); flutBtn.setAttribute('aria-expanded', 'false'); flutBtn.setAttribute('aria-controls', 'gaveta');
  flutBtn.innerHTML = LINHAS_MENU;
  $('#app').appendChild(flutBtn);

  // ---------- menu lateral (gaveta) ----------
  const gaveta = document.createElement('div');
  gaveta.id = 'gaveta'; gaveta.className = 'gaveta'; gaveta.setAttribute('aria-hidden', 'true');
  gaveta.innerHTML = '<div class="gaveta-fundo" data-a="menu-fechar"></div><aside class="gaveta-painel" role="dialog" aria-modal="true" aria-label="Menu"><button class="gaveta-btn aberto" data-a="menu-fechar" aria-label="Fechar menu">' + LINHAS_MENU + '</button><nav aria-label="Telas do app"><ul class="gaveta-lista"></ul></nav><div class="gaveta-fixar"></div><div class="gaveta-rodape"></div></aside>';
  document.body.appendChild(gaveta);
  function abrirMenu() {
    const r = rota();
    const pz = (S.prazos || []).filter((p) => !p.feito && p.data >= diaKey()).length;
    const itens = [['inicio', 'Início'], ['planner', 'Planner'], ['cadernos', 'Cadernos'], ['stats', 'Estatísticas'], ['conquistas', 'Conquistas'], ['prazos', 'Provas e prazos', pz || ''], ['semana', 'Resumo da semana']]
      .concat(amigosOk() ? [['amigos', 'Amigos']] : []).concat([['ajustes', 'Ajustes']]);
    gaveta.querySelector('.gaveta-lista').innerHTML = itens.map((x, i) => '<li class="gaveta-item" style="--i:' + i + '"><span class="gaveta-sobe"><a class="gaveta-link' + (r === x[0] ? ' atual' : '') + '" href="#' + x[0] + '"' + (r === x[0] ? ' aria-current="page"' : '') + '><span class="gaveta-txt">' + x[1] + '</span>' + (x[2] ? '<span class="gaveta-num">' + x[2] + '</span>' : '') + '</a></span></li>').join('');
    // menu escondido no PC ou no tablet: opção de mostrar de novo
    gaveta.querySelector('.gaveta-fixar').innerHTML = menuRecolhido() && telaGrande() ? '<button type="button" data-a="menu-mostrar">' + svg(I.recolher, 18) + (window.matchMedia('(min-width: 900px)').matches ? 'Mostrar o menu na lateral' : 'Mostrar a barra de baixo') + '</button>' : '';
    const nv = nivelDe(resumoXP().xp);
    gaveta.querySelector('.gaveta-rodape').innerHTML = '<img src="icons/icon.svg" alt="" width="28" height="28"><span style="flex:1">Nível ' + nv.nivel + ' · ' + esc(nv.titulo) + '<br><span style="opacity:.6">versão ' + VERSAO + '</span></span>' + botaoTema();
    gaveta.classList.add('aberta'); gaveta.setAttribute('aria-hidden', 'false');
    document.querySelectorAll('[data-a="menu"]').forEach((b) => b.setAttribute('aria-expanded', 'true'));
    document.body.classList.add('sem-rolar');
    setTimeout(() => { const a = gaveta.querySelector('.gaveta-link'); if (a) a.focus({ preventScroll: true }); }, 200);
  }
  let temaPendente = false;
  function fecharMenu() {
    if (!gaveta.classList.contains('aberta')) return;
    if (temaPendente) { temaPendente = false; setTimeout(render, 0); }
    gaveta.classList.remove('aberta'); gaveta.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('sem-rolar');
    document.querySelectorAll('[data-a="menu"]').forEach((b) => { b.setAttribute('aria-expanded', 'false'); });
    const t = [flutBtn].concat(Array.from(document.querySelectorAll('.view [data-a="menu"]'))).find((b) => b.offsetParent); if (t) t.focus({ preventScroll: true });
  }
  gaveta.addEventListener('click', (e) => { if (e.target.closest('.gaveta-link')) setTimeout(fecharMenu, 60); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMenu(); });
  window.addEventListener('hashchange', fecharMenu);

  iniciar();
})();
