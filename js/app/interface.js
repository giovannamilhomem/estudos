'use strict';
// =====================================================================
// app/interface.js: A base das telas: a lista de telas (rotas pelo #), o menu de baixo/lateral,
// render() (que redesenha a tela toda), os avisos (toast) com Desfazer e as janelas (modais),
// com topoJanela() e confirmar().
// =====================================================================

// o <main> onde as telas são desenhadas
const view = () => $('#view');
let ui = {
  statsAba: 'semana',
  statsDia: null,
  statsSemana: 0,
  statsMes: 0,
  plannerDia: null,
  plannerSemana: 0,
  loginAba: 'entrar',
  loginErro: '',
  loginInfo: '',
  carregando: false
};

// desfazer (opcional): mostra o botão "Desfazer" no aviso, que fica 5 segundos na tela
function toast(msg, desfazer) {
  const t = $('#toast');
  t.textContent = msg;
  toast._desfazer = desfazer || null;
  if (desfazer)
    t.insertAdjacentHTML(
      'beforeend',
      '<button type="button" class="toast-acao" data-a="toast-desfazer">Desfazer</button>'
    );
  t.classList.toggle('com-acao', !!desfazer);
  t.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(
    () => {
      t.classList.remove('on', 'com-acao');
      toast._desfazer = null;
    },
    desfazer ? 5000 : 2600
  );
}
// tarefa apagada: some da tela na hora, mas só sai de verdade (e vai para a sincronização) quando o "Desfazer" acaba
const APAGANDO = new Map();
// apaga de vez uma tarefa (depois dos 5 s do Desfazer)
function apagarTarefaDeVez(id) {
  clearTimeout(APAGANDO.get(id));
  APAGANDO.delete(id);
  if (!S.tarefas.some((t) => t.id === id)) return;
  S.tarefas = S.tarefas.filter((t) => t.id !== id);
  S.removidos.push(id);
  salvar();
}
// apaga de vez todas as tarefas que esperavam o Desfazer
const apagarPendentes = () => Array.from(APAGANDO.keys()).forEach(apagarTarefaDeVez);
window.addEventListener('pagehide', apagarPendentes);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') apagarPendentes();
});

const ROTAS = [
  'inicio',
  'timer',
  'encerrar',
  'planner',
  'cadernos',
  'stats',
  'conquistas',
  'ajustes',
  'amigos',
  'prazos',
  'semana',
  'agendar',
  'plano',
  'planos',
  'assunto',
  'revisao',
  'sala'
];
// nome da tela atual, pelo endereço (#planner -> "planner")
function rota() {
  const r = (location.hash || '#inicio').slice(1).split('?')[0];
  if (/^(caderno|pagina)-/.test(r)) return 'cadernos';
  return ROTAS.includes(r) ? r : 'inicio';
}
// parte extra do endereço dos cadernos (ex.: "pagina-abc")
function rotaParam() {
  const r = (location.hash || '').slice(1).split('?')[0];
  return /^(caderno|pagina)-/.test(r) ? r : '';
}
// vai para uma tela
function ir(r) {
  if (location.hash === '#' + r) render();
  else location.hash = '#' + r;
}

// desenha o menu e acende a aba da tela atual
function renderNav(r) {
  const nav = $('#nav');
  const escondida = r === 'timer' || r === 'encerrar' || r === 'login';
  nav.classList.toggle('hidden', escondida);
  nav.classList.toggle('esconde-celular', r === 'cadernos' && rotaParam().indexOf('pagina-') === 0);
  const flut = $('#gaveta-flut');
  if (flut) flut.hidden = escondida;
  // 1.14: no celular e no tablet o ☰ flutua no canto em todas as telas (o Início tem o dele)
  document.documentElement.classList.toggle('com-flut', !escondida && r !== 'inicio');
  if (escondida) {
    nav.innerHTML = '';
    return;
  }
  // o menu é montado uma vez só; nas outras vezes só troca a aba ativa, para o fundo poder deslizar
  if (!nav.querySelector('.nav-ind')) {
    // 1.12.2: os mesmos itens do menu do ☰ (itensMenu, em menu.js). No celular e no tablet a
    // barra de baixo só mostra os 5 principais; no PC aparecem também os atalhos e o rodapé
    nav.innerHTML =
      '<div class="marca">' +
      '<img src="icons/icon.svg" alt="" width="28" height="28">Estudos</div>' +
      '<span class="nav-ind" aria-hidden="true"></span>' +
      itensMenu()
        .principais.map((x) => linkMenu(x))
        .join('') +
      '<div class="ml-extras"></div><div class="ml-rodape"></div>' +
      // botão de esconder o menu (só no PC e no tablet; no celular o CSS esconde) — 1.9.0
      '<button type="button" class="nav-recolher" data-a="menu-recolher" aria-label="Esconder o menu">' +
      svg(I.recolher) +
      '<span>Esconder menu</span></button>';
  }
  // atalhos (com os números do dia) e rodapé (nível): só troca se mudou
  const aqui = telaDoMenu(r);
  const ex = nav.querySelector('.ml-extras'),
    rp = nav.querySelector('.ml-rodape');
  const hEx = htmlAtalhosMenu(),
    hRp = htmlRodapeMenu();
  if (ex._h !== hEx) {
    ex.innerHTML = hEx;
    ex._h = hEx;
  }
  if (rp._h !== hRp) {
    rp.innerHTML = hRp;
    rp._h = hRp;
  }
  // telas que abrem de dentro de uma aba acendem a aba de onde vieram (1.8.3)
  const abaDe =
    {
      agendar: 'planner',
      plano: 'planner',
      planos: 'planner',
      assunto: 'inicio',
      prazos: 'planner',
      semana: 'inicio',
      revisao: 'inicio',
      sala: 'amigos',
      conquistas: 'stats'
    }[r] || r;
  // a tela tem item próprio no menu à vista (no PC, os atalhos também)? então acende ele
  const proprio = nav.querySelector('a[data-aba="' + aqui + '"]');
  const acesa = proprio && proprio.offsetWidth ? aqui : abaDe;
  nav.querySelectorAll('a[data-aba]').forEach((a) => {
    const on = a.dataset.aba === acesa;
    a.classList.toggle('ativo', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  moverIndicadorNav();
}

// fundo da aba ativa que desliza (baseado em Uiverse.io, por zanina-yassine)
function moverIndicadorNav(semAnimacao) {
  const nav = $('#nav');
  const ind = nav.querySelector('.nav-ind');
  const a = nav.querySelector('a.ativo');
  if (!ind) return;
  // menu escondido (ex.: página de caderno no celular): esquece a posição para não deslizar do lugar errado depois
  if (!a || !a.offsetWidth) {
    ind.style.opacity = '0';
    ind._pos = null;
    return;
  }
  const alvo = { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight };
  const anim = !semAnimacao && ind._pos;
  ind.style.transition = anim ? '' : 'none';
  ind.style.opacity = '1';
  ind.style.width = alvo.w + 'px';
  ind.style.height = alvo.h + 'px';
  ind.style.transform = 'translate(' + alvo.x + 'px,' + alvo.y + 'px)';
  if (!anim) {
    void ind.offsetWidth;
    ind.style.transition = '';
  }
  ind._pos = alvo;
}
window.addEventListener('resize', () => moverIndicadorNav(true));
if (document.fonts && document.fonts.ready)
  document.fonts.ready.then(() => moverIndicadorNav(true));

// redesenha a tela atual inteira
function render() {
  // primeira vez neste aparelho: boas-vindas (1.11)
  if (bvMostrar) {
    document.body.classList.remove('escuro');
    renderNav('login');
    view().className = 'view full bv-view';
    view().innerHTML = telaBoasVindas();
    return;
  }
  if (SYNC_ATIVO && !Sync.user && !Sync.offline && !semConta()) {
    document.body.classList.remove('escuro');
    renderNav('login');
    view().className = 'view full login-view';
    view().innerHTML = telaLogin();
    return;
  }
  let r = rota();
  if (r === 'encerrar' && !S.pendente) r = 'inicio';
  if (S.pendente && r !== 'encerrar') r = 'encerrar';
  if (r === 'timer' && !S.atual && !S.pendente) r = 'timer';
  document.body.classList.toggle('escuro', r === 'timer' || r === 'encerrar');
  renderNav(r);
  // abrir Ajustes conta como ter visto o aviso "Seus dados estão só neste aparelho" (1.11)
  if (r === 'ajustes' && (!SYNC_ATIVO || semConta()) && !S.avisos.localFechado) {
    S.avisos.localFechado = true;
    gravarLocal();
  }
  const pag = r === 'cadernos' && rotaParam().indexOf('pagina-') === 0;
  // 1.11: Início e Planner (dia a dia) ganham duas colunas em telas largas (classe "dupla")
  const dupla = r === 'inicio' || (r === 'planner' && ui.plannerAba !== 'habitos');
  view().className =
    'view' +
    (r === 'timer' || r === 'encerrar' ? ' full' : '') +
    (pag ? ' larga' : '') +
    (dupla ? ' dupla' : '');
  const telas = {
    inicio: telaInicio,
    timer: telaTimer,
    encerrar: telaEncerrar,
    planner: telaPlanner,
    cadernos: telaCadernos,
    stats: telaStats,
    conquistas: telaConquistas,
    ajustes: telaAjustes,
    amigos: telaAmigos,
    prazos: telaPrazos,
    semana: telaSemana,
    agendar: telaAgendar,
    plano: telaPlano,
    planos: telaPlanos,
    assunto: telaAssunto,
    revisao: telaRevisao,
    sala: telaSala
  };
  view().innerHTML = telas[r]();
  if (r === 'cadernos' && window.EstudosCadernos) window.EstudosCadernos.depoisDeRender();
  atualizarAoVivo();
  if (
    r === 'inicio' &&
    amigosOk() &&
    !AMG.carregando &&
    (!AMG.carregado || Date.now() - AMG.ultimo > 120000)
  )
    setTimeout(() => Amigos.carregar(true), 0);
  if (S.atual && S.atual.aguardando && r !== 'timer' && r !== 'encerrar')
    setTimeout(modalFimPomodoro, 50);
  // 1.13: medalhas novas (ex.: 10 tarefas feitas, um caderno novo) e o XP delas
  agendarConquistas();
  // 1.13: imagens dos flashcards na revisão do dia
  if (r === 'revisao') hidratarImgs(view());
  // 1.14: fotos das capas dos cadernos na tela do assunto
  if (r === 'assunto') hidratarCapas();
}
// re-desenha só se ninguém estiver escrevendo numa página de caderno
function renderSuave() {
  if (window.EstudosCadernos && window.EstudosCadernos.editando()) return;
  if ($('#modal-root').innerHTML) return;
  render();
}

// A tela dos cadernos é montada em js/cadernos/telas.js
function telaCadernos() {
  return window.EstudosCadernos.render(rotaParam());
}

// ---------- janelas (modais) ----------

// Abre uma janela por cima da tela com o HTML recebido
function abrirModal(html) {
  $('#modal-root').innerHTML =
    '<div class="modal-fundo" data-fundo="1"><div class="modal" role="dialog" aria-modal="true">' +
    html +
    '</div></div>';
  const f = $('#modal-root input, #modal-root textarea');
  if (f && window.matchMedia('(min-width: 600px)').matches) f.focus();
}
// fecha a janela aberta
function fecharModal() {
  $('#modal-root').innerHTML = '';
  rascunho = null;
  // 1.13: um nível novo que esperava esta janela fechar
  if (nivelNovoPendente) setTimeout(mostrarNivelNovo, 300);
  if (confirmResolver) {
    const r = confirmResolver;
    confirmResolver = null;
    r(false);
  }
}

// Topo de uma janela: o título e o botão de fechar (X).
// opcoes.estiloTitulo: estilo extra do título; opcoes.fechar: outra ação no X (o normal é fechar a janela)
function topoJanela(titulo, opcoes) {
  opcoes = opcoes || {};
  return (
    '<div class="row between"><h2' +
    (opcoes.estiloTitulo ? ' style="' + opcoes.estiloTitulo + '"' : '') +
    '>' +
    titulo +
    '</h2><button class="icon-btn" style="background:var(--bg)" ' +
    (opcoes.fechar || 'data-a="fechar-modal"') +
    ' aria-label="Fechar">' +
    svg(I.x) +
    '</button></div>'
  );
}

// Janela de "tem certeza?": devolve uma promessa que vira true (sim) ou false (cancelar)
let confirmResolver = null;
// neutro: para confirmar algo que não apaga nada (importar, restaurar); aí o botão é roxo, não vermelho
function confirmar(texto, botao, neutro) {
  if (confirmResolver) {
    const r = confirmResolver;
    confirmResolver = null;
    r(false);
  }
  return new Promise((res) => {
    confirmResolver = res;
    $('#modal-root').innerHTML =
      '<div class="modal-fundo" data-fundo="1">' +
      '<div class="modal" role="alertdialog" aria-modal="true">' +
      '<div class="bold" style="font-size:17px">' +
      esc(texto) +
      '</div><button class="btn ' +
      (neutro ? '' : 'perigo ') +
      'bloco" data-a="conf-sim">' +
      esc(botao) +
      '</button><button class="btn contorno bloco" data-a="conf-nao">Cancelar</button></div></div>';
  });
}

// ações dos botões desta parte
Object.assign(acoes, {
  'fechar-modal': () => fecharModal(),
  'toast-desfazer': () => {
    const f = toast._desfazer;
    toast._desfazer = null;
    clearTimeout(toast._t);
    $('#toast').classList.remove('on', 'com-acao');
    if (f) f();
  },
  'conf-sim': () => {
    const r = confirmResolver;
    confirmResolver = null;
    $('#modal-root').innerHTML = '';
    if (r) r(true);
  },
  'conf-nao': () => fecharModal()
});
