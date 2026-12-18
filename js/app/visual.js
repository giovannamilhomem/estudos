'use strict';
// =====================================================================
// app/visual.js: Visual: cores das categorias (PALETA e tons), modo claro e escuro, ícones (I),
// botão de instalar o app e botão de baixar com anel de progresso.
// =====================================================================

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
// mistura duas cores (t = quanto da segunda)
const misturar = (a, b, t) => {
  const h = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const A = h(a),
    B = h(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v * (1 - t) + B[i] * t)
        .toString(16)
        .padStart(2, '0')
    ).join('')
  );
};
const tonsEscuros = {};
// os tons de uma cor da paleta (claro e escuro), já adaptados ao modo escuro
const tons = (cor) => {
  const p = PALETA.find((x) => x.cor === cor) || PALETA[0];
  if (!temaEscuro()) return p;
  return (
    tonsEscuros[p.cor] ||
    (tonsEscuros[p.cor] = Object.assign({}, p, {
      claro: misturar(p.cor, '#1D1A33', 0.74),
      escuro: misturar(p.cor, '#FFFFFF', 0.5)
    }))
  );
};
// tema escolhido: "claro", "escuro" ou "auto" (igual ao aparelho)
function lerTema() {
  try {
    return localStorage.getItem('estudos:tema') || 'auto';
  } catch (e) {
    return 'auto';
  }
}
// aplica o tema na página (atributo data-tema-atual do <html>)
function aplicarTema() {
  const t = lerTema();
  const escuro =
    t === 'escuro' ||
    (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-tema-atual', escuro ? 'escuro' : 'claro');
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', escuro ? '#121022' : '#5B4BDB');
}
aplicarTema();
// botão de baixar com anel de progresso (baseado em Uiverse.io, por stepan_4398)
let idAnel = 0;
// HTML do botão de baixar com anel de progresso
function botaoBaixar(acao, rotulo, extra) {
  const m = 'anel-' + ++idAnel;
  return (
    '<button class="baixar-btn" type="button" data-' +
    (acao.indexOf('exp-') === 0 ? 'c' : 'a') +
    '="' +
    acao +
    '" aria-label="' +
    esc(rotulo) +
    '"' +
    (extra || '') +
    '>' +
    '<svg class="baixar-anel" viewBox="0 0 100 100" aria-hidden="true"><defs><mask id="' +
    m +
    '">' +
    '<circle cx="50" cy="50" r="42" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="39.2 13.6" stroke-linecap="round"/>' +
    '</mask></defs>' +
    '<circle class="baixar-trilha" cx="50" cy="50" r="42" stroke-dasharray="39.2 13.6" stroke-linecap="round"/>' +
    '<circle class="baixar-enche" cx="50" cy="50" r="42" mask="url(#' +
    m +
    ')"/></svg>' +
    '<svg class="baixar-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>' +
    '<polyline points="7 10 12 15 17 10"/>' +
    '<line x1="12" y1="15" x2="12" y2="3"/></svg></button>'
  );
}
// enche o anel do botão de baixar (v de 0 a 1)
function progressoBaixar(btn, v) {
  if (!btn) return;
  const c = btn.querySelector('.baixar-enche');
  if (!c) return;
  btn.classList.add('ativo');
  c.style.strokeDashoffset = String(264 * (1 - Math.max(0, Math.min(1, v))));
}
// instalar o app (PWA)
let pedidoInstalar = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  pedidoInstalar = e;
  if (S && rota() === 'ajustes') render();
});
window.addEventListener('appinstalled', () => {
  pedidoInstalar = null;
  toast('App instalado!');
  if (S && rota() === 'ajustes') render();
});
// botão sol/lua (baseado em Uiverse.io, por metanef)
const SOL =
  '<svg class="ic-sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="4"/>' +
  '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>' +
  '</svg>';
const LUA =
  '<svg class="ic-lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
// HTML do interruptor de sol e lua (modo escuro)
const botaoTema = () =>
  '<label class="tema-sw">' +
  '<input type="checkbox" class="tema-chk" role="switch" data-input="tema-sw" aria-label="Modo escuro"' +
  (temaEscuro() ? ' checked' : '') +
  '><span class="tema-trilho">' +
  SOL +
  LUA +
  '</span></label>';
try {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (lerTema() === 'auto') {
      aplicarTema();
      if (typeof render === 'function' && S) render();
    }
  });
} catch (e) {
  /* navegador antigo */
}
// animação de carregamento .giro baseada em Uiverse.io, por Fernando-sv
const CORACAO =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<path d="M16.4,4C14.6,4,13,4.9,12,6.3C11,4.9,9.4,4,7.6,4C4.5,4,2,6.5,2,9.6C2,14,12,22,12,22s10-8,10-12.4C22,6.5,19.5,4,16.4,4z"/>' +
  '</svg>'; // coração baseado em Uiverse.io, por andrew-demchenk0
const LINHAS_MENU =
  '<span class="gaveta-linhas" aria-hidden="true"><span class="gl gl-1">' +
  '</span><span class="gl gl-2"></span></span>'; // menu lateral baseado em Uiverse.io, por santhosh_2608
const I = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  recolher: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M16 10l-2 2 2 2"/>',
  fixar: '<path d="M9 3h6M10 3v6l-3 4h10l-3-4V3M12 13v8"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  caderno: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12 8h4M12 12h4"/>',
  stats: '<path d="M6 20V12M12 20V5M18 20v-9"/>',
  trofeu:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 21h8M9 17h6"/>',
  play: '<path transform="translate(6.2 3) scale(0.0352)" d="M73 39c-14.8-9.1-33.4-9.4-48.5-.9S0 62.6 0 80V432c0 17.4 9.4 33.4 24.5 41.9s33.7 8.1 48.5-.9L361 297c14.3-8.7 23-24.2 23-41s-8.7-32.2-23-41L73 39z" fill="currentColor" stroke="none"/>',
  pause:
    '<path transform="translate(6.4 3) scale(0.0352)" d="M48 64C21.5 64 0 85.5 0 112V400c0 26.5 21.5 48 48 48H80c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H48zm192 0c-26.5 0-48 21.5-48 48V400c0 26.5 21.5 48 48 48h32c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H240z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chevR: '<path d="M9 5l7 7-7 7"/>',
  gear:
    '<circle cx="12" cy="12" r="3"/>' +
    '<path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  flame: '<path d="M12 3c1 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
  star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
  check: '<path d="M5 13l4 4L19 7"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  amigos:
    '<circle cx="9" cy="8" r="3.5"/>' +
    '<path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5M20 20v-4h-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
  skip: '<path d="M5 5l9 7-9 7zM18 5v14"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>',
  broto:
    '<circle cx="12" cy="14.5" r="6.5"/>' +
    '<path d="M12 14.5v-3M12 14.5l2.4 1.5M12 8V6.8M12 6.8C12 4.6 10.6 3.4 8.4 3c-.1 2.2 1.3 3.5 3.6 3.8zM12 6.8c.1-2.3 1.6-3.6 4-3.9.1 2.3-1.5 3.7-4 3.9z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  sun:
    '<circle cx="12" cy="12" r="4"/>' +
    '<path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  tomate: '<circle cx="12" cy="13" r="8"/><path d="M12 5V3M9 5.5c1 1 5 1 6 0"/>',
  livro: '<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 19V5"/>',
  bussola: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  raio: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z"/>',
  // 1.11: ícones de linha no lugar dos emojis da interface
  habito: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  prazo:
    '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M12 13v3M12 18.5v.01"/>',
  resumo: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 17v-4M12 17V7M16 17v-7"/>',
  cartoes: '<rect x="3" y="7" width="14" height="13" rx="2"/><path d="M7 4h12a2 2 0 0 1 2 2v11"/>',
  desfazer: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  lapis: '<path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/>',
  documento:
    '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  ferramenta:
    '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  microfone:
    '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  caixa: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  alfinete:
    '<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  // 1.14: planos de estudo (uma lista com etapas)
  plano: '<path d="M9 4h10v16H9zM5 8h4M5 12h4M5 16h4M12 8h4M12 12h4M12 16h2"/>'
};

// ações dos botões desta parte
Object.assign(acoes, {
  'instalar': async (el) => {
    if (el.classList.contains('ativo')) return;
    el.classList.add('ativo', 'animando');
    await new Promise((ok) => setTimeout(ok, 1100));
    if (pedidoInstalar) {
      try {
        pedidoInstalar.prompt();
        const r = await pedidoInstalar.userChoice;
        if (r && r.outcome === 'accepted') pedidoInstalar = null;
      } catch (e) {
        /* */
      }
    } else if (ehIOS()) {
      abrirModal(
        topoJanela('Instalar no iPhone') +
          '<ol class="passos-inst"><li>Abra este site no <b>Safari</b>.</li>' +
          '<li>Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima).</li>' +
          '<li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li>' +
          '</ol>' +
          '<div class="small muted">O ícone do broto aparece na tela inicial e o app abre em tela cheia.</div>'
      );
    } else toast('Use o menu do navegador (⋮) › Instalar app ou Adicionar à tela inicial');
    setTimeout(() => {
      el.classList.remove('ativo', 'animando');
    }, 600);
  }
});
