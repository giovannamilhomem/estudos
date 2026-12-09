'use strict';
// =====================================================================
// base.js: ferramentas pequenas usadas por todos os outros arquivos.
// É o primeiro arquivo carregado (veja a lista no fim do index.html).
// Tudo o que é criado aqui fica disponível para os arquivos de baixo.
// =====================================================================

// ---------- achar elementos na página ----------

// $('#view') devolve o primeiro elemento que combina com o seletor
const $ = (s, r) => (r || document).querySelector(s);
// $$('.blk') devolve todos, numa lista (array)
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

// ---------- textos ----------

// "escapa" um texto para pôr dentro do HTML sem virar código (ex.: < vira &lt;)
// duas colunas (1.11): no celular uma embaixo da outra; em telas largas, lado a lado (CSS .colunas)
const duasColunas = (esq, dir) =>
  '<div class="colunas"><div class="coluna">' +
  esq +
  '</div><div class="coluna">' +
  dir +
  '</div></div>';
const esc = (s) =>
  String(s == null ? '' : s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
// cria um id novo e único, como "mxepids6ehm28x" (data e hora + letras sorteadas)
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
// 5 -> "05"
const pad = (n) => String(n).padStart(2, '0');
// prende um número entre um mínimo e um máximo
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// "março" -> "Março"
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- datas ----------
// O app guarda os dias como texto "AAAA-MM-DD" (a "chave" do dia), ex.: "2026-12-08".

// data (ou agora) -> "2026-12-08"
const diaKey = (d) => {
  d = new Date(d == null ? Date.now() : d);
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
};
// "2026-12-08" -> data (meia-noite daquele dia)
const keyParaData = (k) => {
  const p = k.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
};
// soma (ou tira) dias de uma data
const addDias = (date, n) => {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};
// a segunda-feira da semana de uma data (a semana do app começa na segunda)
const segunda = (date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};
// chave da semana = chave da segunda-feira
const semanaKey = (ts) => diaKey(segunda(ts));
const DIAS_CURTOS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];
const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro'
];

// ---------- tempo ----------

// segundos -> "1h 25min" ou "40min"
function fmtDur(seg) {
  const m = Math.floor(Math.max(0, seg) / 60);
  const h = Math.floor(m / 60),
    mm = m % 60;
  if (h > 0) return mm ? h + 'h ' + mm + 'min' : h + 'h';
  return m + 'min';
}
// segundos -> "1:05:09" ou "05:09" (como num relógio)
function fmtRelogio(seg) {
  const s = Math.max(0, Math.floor(seg));
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60),
    ss = s % 60;
  return h ? h + ':' + pad(m) + ':' + pad(ss) : pad(m) + ':' + pad(ss);
}
// data -> "14:30"
const fmtHora = (ts) => {
  const d = new Date(ts);
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
};

// ---------- aparelho ----------

// o app foi instalado na tela inicial (e não está aberto no navegador)?
const appInstalado = () =>
  (window.matchMedia && matchMedia('(display-mode: standalone)').matches) ||
  navigator.standalone === true;
// é iPhone ou iPad?
const ehIOS = () =>
  /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// ---------- desenhos (ícones) ----------

// monta um ícone SVG a partir do "miolo" (os traços); w = tamanho em pixels
const svg = (inner, w) =>
  '<svg viewBox="0 0 24 24" ' +
  (w ? 'width="' + w + '" height="' + w + '" ' : '') +
  'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  inner +
  '</svg>';
// caixa de marcar animada (baseada em Uiverse.io, por andrew-manzyk); interruptor .sw baseado em Uiverse.io, por RaspberryBee
const CK_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true">' +
  '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">' +
  '<rect x="1.5" y="1.5" width="21" height="21" rx="5" ry="5" stroke-width="3">' +
  '</rect><polyline points="7 10 12 16 22 2" stroke-width="4"></polyline>' +
  '</g></svg>';

// ---------- ações dos botões ----------
// Um botão com data-a="pausar" chama acoes['pausar'] quando é tocado (veja js/app/eventos.js).
// Cada arquivo do app junta aqui as ações da sua parte, com Object.assign(acoes, { ... }).
// (Os cadernos usam data-c e têm a lista deles: acoesCaderno, em js/cadernos/constantes.js.)
const acoes = {};
