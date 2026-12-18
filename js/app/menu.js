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

// ---------- itens do menu (1.12.2: o menu fixo e o do ☰ são o mesmo) ----------
// [chave, nome, ícone, número (opcional), endereço (se diferente da chave), ação (opcional)]
function itensMenu() {
  const nCartoes = cartoesParaHoje().length;
  return {
    principais: [
      ['inicio', 'Início', I.home],
      ['planner', 'Planner', I.cal],
      ['cadernos', 'Cadernos', I.caderno],
      ['amigos', 'Amigos', I.amigos],
      ['stats', 'Estatísticas', I.stats]
    ],
    atalhos: [
      ['habitos', 'Hábitos', I.habito, '', 'planner', 'atalho-habitos'],
      // 1.14: planos de estudo (o número é o de tarefas atrasadas dos planos)
      ['planos', 'Planos de estudo', I.plano, atrasadasDosPlanos() || ''],
      ['prazos', 'Provas e prazos', I.prazo, prazosQueVem() || ''],
      ['revisao', 'Revisar flashcards', I.cartoes, nCartoes || '', 'revisao', 'revisao-abrir'],
      ['conquistas', 'Conquistas', I.trofeu],
      ['semana', 'Resumo da semana', I.resumo],
      ['ajustes', 'Ajustes', I.gear]
    ]
  };
}
// um link do menu (aqui = a tela aberta, para acender)
function linkMenu(x, aqui) {
  return (
    '<a href="#' +
    (x[4] || x[0]) +
    '" data-aba="' +
    x[0] +
    '"' +
    (x[5] ? ' data-a="' + x[5] + '"' : '') +
    (aqui === x[0] ? ' class="ativo" aria-current="page"' : '') +
    '>' +
    // 1.13.1: tamanho no próprio ícone, para não ficar gigante se o CSS demorar a chegar
    svg(x[2], 22) +
    '<span>' +
    x[1] +
    '</span>' +
    (x[3] ? '<b class="ml-num">' + x[3] + '</b>' : '') +
    '</a>'
  );
}
// os atalhos (com o título do grupo)
function htmlAtalhosMenu(aqui) {
  return (
    '<div class="ml-grupo">Atalhos</div>' +
    itensMenu()
      .atalhos.map((x) => linkMenu(x, aqui))
      .join('')
  );
}
// rodapé do menu: nível e o interruptor de sol e lua
function htmlRodapeMenu() {
  const nv = nivelDe(resumoXP().xp);
  return (
    desenhoNivel(nv.nivel, 28) +
    '<span class="ml-nivel">Nível ' +
    nv.nivel +
    ' · ' +
    esc(nv.titulo) +
    '<small>versão ' +
    VERSAO +
    '</small></span>' +
    botaoTema()
  );
}
// a tela aberta agora (o Planner na aba Hábitos conta como "Hábitos")
// (1.14: a tela de um plano conta como "Planos de estudo")
const telaDoMenu = (r) =>
  r === 'planner' && ui.plannerAba === 'habitos' ? 'habitos' : r === 'plano' ? 'planos' : r;

// ---------- menu aberto pelo ☰ (gaveta): o mesmo menu, por cima da tela ----------
const gaveta = document.createElement('div');
gaveta.id = 'gaveta';
gaveta.className = 'gaveta';
gaveta.setAttribute('aria-hidden', 'true');
gaveta.innerHTML =
  '<div class="gaveta-fundo" data-a="menu-fechar"></div>' +
  '<aside class="gaveta-painel" role="dialog" aria-modal="true" aria-label="Menu"></aside>';
document.body.appendChild(gaveta);
// abre o menu lateral (gaveta)
function abrirMenu() {
  const aqui = telaDoMenu(rota());
  const fixar = menuRecolhido() && telaGrande();
  gaveta.querySelector('.gaveta-painel').innerHTML =
    '<div class="ml-topo"><div class="marca"><img src="icons/icon.svg" alt="" width="28" height="28">Estudos</div>' +
    '<button type="button" class="ml-fechar" data-a="menu-fechar" aria-label="Fechar menu">' +
    svg(I.x, 20) +
    '</button></div>' +
    '<nav class="ml-lista" aria-label="Telas do app">' +
    itensMenu()
      .principais.map((x) => linkMenu(x, aqui))
      .join('') +
    htmlAtalhosMenu(aqui) +
    '</nav><div class="ml-rodape">' +
    htmlRodapeMenu() +
    '</div>' +
    // menu escondido no PC ou no tablet: fixar de novo na lateral
    (fixar
      ? '<button type="button" class="ml-botao" data-a="menu-mostrar">' +
        svg(I.fixar, 22) +
        '<span>' +
        (window.matchMedia('(min-width: 900px)').matches ? 'Fixar menu' : 'Fixar a barra de baixo') +
        '</span></button>'
      : '');
  gaveta.classList.add('aberta');
  gaveta.setAttribute('aria-hidden', 'false');
  document
    .querySelectorAll('[data-a="menu"]')
    .forEach((b) => b.setAttribute('aria-expanded', 'true'));
  document.body.classList.add('sem-rolar');
  setTimeout(() => {
    const a = gaveta.querySelector('.ml-lista a');
    // o foco vai para o primeiro item (para o teclado), sem o contorno forte ao abrir com o mouse
    if (a) a.focus({ preventScroll: true, focusVisible: false });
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
  if (e.target.closest('.ml-lista a')) setTimeout(fecharMenu, 60);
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
