'use strict';
// =====================================================================
// app/menu.js: O menu lateral (gaveta) e o menu que dá para esconder no PC e no tablet (com o
// alfinete para fixar de novo).
// =====================================================================

// ---------- menu que dá para esconder (PC e tablet) — 1.9.0 ----------
// a escolha fica só neste aparelho (não sincroniza): no PC você pode querer o menu, no tablet não
const MENU_KEY = 'estudos-menu-recolhido';
// tela de tablet ou PC (600 px ou mais)?
const telaGrande = () => window.matchMedia('(min-width: 600px)').matches;
// esconde ou mostra o menu (e lembra a escolha); sem valor, só responde se está escondido
function menuRecolhido(v) {
  if (v !== undefined) {
    try {
      if (v) localStorage.setItem(MENU_KEY, '1');
      else localStorage.removeItem(MENU_KEY);
    } catch (e) {
      /* sem espaço */
    }
    document.documentElement.classList.toggle('menu-recolhido', !!v);
    if (!v) setTimeout(() => moverIndicadorNav(true), 0);
  }
  return document.documentElement.classList.contains('menu-recolhido');
}
try {
  document.documentElement.classList.toggle(
    'menu-recolhido',
    localStorage.getItem(MENU_KEY) === '1'
  );
} catch (e) {
  /* ok */
}
const flutBtn = document.createElement('button');
flutBtn.id = 'gaveta-flut';
flutBtn.type = 'button';
flutBtn.className = 'gaveta-btn gaveta-flut';
flutBtn.dataset.a = 'menu';
flutBtn.setAttribute('aria-label', 'Abrir menu');
flutBtn.setAttribute('aria-expanded', 'false');
flutBtn.setAttribute('aria-controls', 'gaveta');
flutBtn.innerHTML = LINHAS_MENU;
$('#app').appendChild(flutBtn);

// ---------- menu lateral (gaveta) ----------
const gaveta = document.createElement('div');
gaveta.id = 'gaveta';
gaveta.className = 'gaveta';
gaveta.setAttribute('aria-hidden', 'true');
gaveta.innerHTML =
  '<div class="gaveta-fundo" data-a="menu-fechar"></div>' +
  '<aside class="gaveta-painel" role="dialog" aria-modal="true" aria-label="Menu">' +
  '<button class="gaveta-btn aberto" data-a="menu-fechar" aria-label="Fechar menu">' +
  LINHAS_MENU +
  '</button><nav aria-label="Telas do app"><ul class="gaveta-lista"></ul>' +
  '</nav><div class="gaveta-fixar"></div><div class="gaveta-rodape">' +
  '</div></aside>';
document.body.appendChild(gaveta);
// abre o menu lateral (gaveta)
function abrirMenu() {
  const r = rota();
  // a tela aberta agora (o Planner na aba Hábitos conta como "Hábitos")
  const aqui = r === 'planner' && ui.plannerAba === 'habitos' ? 'habitos' : r;
  const nCartoes = cartoesParaHoje().length;
  // [chave, nome, ícone, número (opcional), endereço, ação (opcional)]
  // 1.11: um ícone de linha antes de cada nome, Hábitos e Revisar com entrada própria
  const itens = [
    ['inicio', 'Início', I.home],
    ['planner', 'Planner', I.cal],
    ['habitos', 'Hábitos', I.habito, '', 'planner', 'atalho-habitos'],
    ['prazos', 'Provas e prazos', I.prazo, prazosQueVem() || ''],
    ['cadernos', 'Cadernos', I.caderno],
    ['revisao', 'Revisar flashcards', I.cartoes, nCartoes || '', 'revisao', 'revisao-abrir'],
    ['amigos', 'Amigos', I.amigos],
    ['stats', 'Estatísticas', I.stats],
    ['conquistas', 'Conquistas', I.trofeu],
    ['semana', 'Resumo da semana', I.resumo],
    ['ajustes', 'Ajustes', I.gear]
  ];
  gaveta.querySelector('.gaveta-lista').innerHTML = itens
    .map(
      (x, i) =>
        '<li class="gaveta-item" style="--i:' +
        i +
        '"><span class="gaveta-sobe"><a class="gaveta-link' +
        (aqui === x[0] ? ' atual' : '') +
        '" href="#' +
        (x[4] || x[0]) +
        '"' +
        (x[5] ? ' data-a="' + x[5] + '"' : '') +
        (aqui === x[0] ? ' aria-current="page"' : '') +
        '><span class="gaveta-ic" aria-hidden="true">' +
        svg(x[2], 22) +
        '</span><span class="gaveta-txt">' +
        x[1] +
        '</span>' +
        (x[3] ? '<span class="gaveta-num">' + x[3] + '</span>' : '') +
        '</a></span></li>'
    )
    .join('');
  // menu escondido no PC ou no tablet: opção de mostrar de novo
  // (1.9.1: um alfinete pequeno no canto, no lugar do botão com texto)
  const rotuloPino = window.matchMedia('(min-width: 900px)').matches
    ? 'Fixar o menu na lateral'
    : 'Fixar a barra de baixo';
  gaveta.querySelector('.gaveta-fixar').innerHTML =
    menuRecolhido() && telaGrande()
      ? '<button type="button" class="gaveta-pino" data-a="menu-mostrar" aria-label="' +
        rotuloPino +
        '" data-dica="' +
        rotuloPino +
        '">' +
        svg(I.fixar, 18) +
        '</button>'
      : '';
  const nv = nivelDe(resumoXP().xp);
  gaveta.querySelector('.gaveta-rodape').innerHTML =
    '<img src="icons/icon.svg" alt="" width="28" height="28"><span style="flex:1">Nível ' +
    nv.nivel +
    ' · ' +
    esc(nv.titulo) +
    '<br><span style="opacity:.6">versão ' +
    VERSAO +
    '</span></span>' +
    botaoTema();
  gaveta.classList.add('aberta');
  gaveta.setAttribute('aria-hidden', 'false');
  document
    .querySelectorAll('[data-a="menu"]')
    .forEach((b) => b.setAttribute('aria-expanded', 'true'));
  document.body.classList.add('sem-rolar');
  setTimeout(() => {
    const a = gaveta.querySelector('.gaveta-link');
    if (a) a.focus({ preventScroll: true });
  }, 200);
}
let temaPendente = false;
// fecha o menu lateral
function fecharMenu() {
  if (!gaveta.classList.contains('aberta')) return;
  if (temaPendente) {
    temaPendente = false;
    setTimeout(render, 0);
  }
  gaveta.classList.remove('aberta');
  gaveta.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('sem-rolar');
  document.querySelectorAll('[data-a="menu"]').forEach((b) => {
    b.setAttribute('aria-expanded', 'false');
  });
  const t = [flutBtn]
    .concat(Array.from(document.querySelectorAll('.view [data-a="menu"]')))
    .find((b) => b.offsetParent);
  if (t) t.focus({ preventScroll: true });
}
gaveta.addEventListener('click', (e) => {
  if (e.target.closest('.gaveta-link')) setTimeout(fecharMenu, 60);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') fecharMenu();
});
window.addEventListener('hashchange', fecharMenu);

// ações dos botões desta parte
Object.assign(acoes, {
  'menu': () => abrirMenu(),
  'menu-recolher': () => {
    menuRecolhido(true);
    toast('Menu escondido. Abra pelo botão ☰ no topo');
    setTimeout(() => flutBtn.focus({ preventScroll: true }), 50);
  },
  'menu-mostrar': () => {
    menuRecolhido(false);
    fecharMenu();
  },
  'menu-fechar': () => fecharMenu()
});
