'use strict';
// =====================================================================
// app/revisao.js: Revisão do dia (revisão espaçada). O cartão "X cartões para revisar hoje" do
// Início e a tela #revisao: mostra a frente, toca para virar, responde Errei, Difícil ou
// Acertei (cada resposta muda a agenda do cartão) e, no fim, o resumo. Filtro por caderno no
// topo. Os cartões vêm de cartoesParaHoje(), em js/cadernos/flashcards.js.
// =====================================================================

// a revisão aberta agora (null = nenhuma)
//   filtro: id do caderno escolhido ('' = todos)
//   fila: os cartões desta revisão; i: o cartão da vez; virado: mostrando a resposta?
//   contas: quantas vezes cada resposta foi dada
let revDia = null;

// começa uma revisão nova com os cartões de hoje (de um caderno ou de todos)
function comecarRevisaoDia(filtro) {
  const todos = cartoesParaHoje();
  revDia = {
    filtro: filtro || '',
    fila: filtro ? todos.filter((x) => x.cadernoId === filtro) : todos,
    i: 0,
    virado: false,
    contas: { errei: 0, dificil: 0, acertei: 0 }
  };
}

// cartão do Início (só aparece se houver cartões para hoje)
function cardRevisaoInicio() {
  const n = cartoesParaHoje().length;
  if (!n) return '';
  return (
    '<a href="#revisao" data-a="revisao-abrir" class="card pad-s row">' +
    '<span class="pill amarelo" style="padding:4px 8px">' +
    n +
    '</span><span style="flex:1" class="small">' +
    (n === 1 ? 'cartão para revisar hoje' : 'cartões para revisar hoje') +
    '</span>' +
    svg(I.chevR, 18) +
    '</a>'
  );
}

// a lista de escolha de caderno, no topo da revisão (com quantos cartões cada um tem hoje)
function filtroRevisao() {
  const todos = cartoesParaHoje();
  const porCaderno = {};
  todos.forEach((x) => {
    porCaderno[x.cadernoId] = (porCaderno[x.cadernoId] || 0) + 1;
  });
  // o caderno escolhido continua na lista mesmo depois de revisar tudo dele
  const ids = cadernos()
    .map((c) => c.id)
    .filter((id) => porCaderno[id] || id === revDia.filtro);
  let h =
    '<label class="campo">Caderno<select data-input="revisao-caderno">' +
    '<option value="">Todos os cadernos (' +
    todos.length +
    ')</option>';
  ids.forEach((id) => {
    h +=
      '<option value="' +
      esc(id) +
      '"' +
      (id === revDia.filtro ? ' selected' : '') +
      '>' +
      esc(acharCaderno(id).nome || 'Sem nome') +
      ' (' +
      (porCaderno[id] || 0) +
      ')</option>';
  });
  return h + '</select></label>';
}

// a tela #revisao
function telaRevisao() {
  // sem revisão aberta, ou ainda vazia (os cadernos podem ter acabado de carregar): começa uma
  if (!revDia || (!revDia.fila.length && revDia.i === 0))
    comecarRevisaoDia(revDia && revDia.filtro);
  const r = revDia;
  let h =
    '<div class="row"><a class="icon-btn" href="#inicio" aria-label="Voltar">' +
    svg(I.back) +
    '</a><h1>Revisar flashcards</h1></div>';
  h += filtroRevisao();

  // nada para revisar
  if (!r.fila.length) {
    return (
      h +
      '<div class="card vazio">Nenhum cartão para revisar hoje' +
      (r.filtro ? ' neste caderno' : '') +
      '. Volte amanhã!</div>' +
      '<button class="btn bloco" data-a="revisao-voltar">Voltar ao Início</button>'
    );
  }

  // fim: o resumo
  if (r.i >= r.fila.length) {
    const acertos = r.contas.acertei + r.contas.dificil;
    return (
      h +
      '<div class="card col" style="align-items:center;text-align:center;gap:8px">' +
      '<div class="display" style="font-size:34px">' +
      acertos +
      ' de ' +
      r.fila.length +
      '</div><div class="muted">' +
      (acertos === r.fila.length ? 'Gabaritou!' : 'Os que você errou voltam amanhã.') +
      '</div><div class="row" style="gap:6px;flex-wrap:wrap;justify-content:center">' +
      '<span class="pill verde">Acertei ' +
      r.contas.acertei +
      '</span><span class="pill amarelo">Difícil ' +
      r.contas.dificil +
      '</span><span class="pill vermelho">Errei ' +
      r.contas.errei +
      '</span></div></div>' +
      '<button class="btn bloco" data-a="revisao-voltar">Voltar ao Início</button>'
    );
  }

  // o cartão da vez
  const item = r.fila[r.i];
  const c = item.cartao;
  const cad = acharCaderno(item.cadernoId);
  h +=
    '<div class="small muted">' +
    (r.i + 1) +
    ' de ' +
    r.fila.length +
    ' · ' +
    esc((cad && cad.nome) || 'Caderno') +
    '</div>' +
    '<button class="flashcard' +
    (r.virado ? ' virado' : '') +
    '" data-a="revisao-virar">' +
    '<span class="tiny muted">' +
    (r.virado ? 'Resposta' : 'Pergunta · toque para virar') +
    '</span>' +
    ladoNaRevisao(c, r.virado ? 'v' : 'f', item.codigo) +
    '</button>';
  // as respostas só aparecem depois de virar
  if (r.virado)
    h +=
      '<div class="grid3">' +
      '<button class="btn perigo" data-a="revisao-resp" data-v="errei">Errei</button>' +
      '<button class="btn amarelo" data-a="revisao-resp" data-v="dificil">Difícil</button>' +
      '<button class="btn" style="background:var(--verde)" data-a="revisao-resp" data-v="acertei">Acertei</button>' +
      '</div>';
  return h;
}

// ações dos botões desta parte
Object.assign(acoes, {
  // pelo cartão do Início: sempre começa uma revisão nova, com todos os cadernos
  'revisao-abrir': () => {
    revDia = null;
    ir('revisao');
  },
  'revisao-virar': () => {
    if (!revDia) return;
    revDia.virado = !revDia.virado;
    render();
  },
  'revisao-resp': (el) => {
    const r = revDia;
    if (!r || !r.virado || r.i >= r.fila.length) return;
    const resposta = el.dataset.v; // 'errei', 'dificil' ou 'acertei'
    responderCartao(r.fila[r.i], resposta);
    r.contas[resposta]++;
    r.i++;
    // 1.13: conquistas dos flashcards
    if (resposta === 'acertei') contar('acertos');
    if (r.i >= r.fila.length) contar('revisoes');
    registrarRevisaoZerada();
    r.virado = false;
    render();
  },
  'revisao-voltar': () => {
    revDia = null;
    ir('inicio');
  }
});
