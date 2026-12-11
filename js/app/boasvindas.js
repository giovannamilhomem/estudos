'use strict';
// =====================================================================
// app/boasvindas.js: Boas-vindas (1.11) para quem abre o app pela primeira vez: nome,
// categorias e matérias (com sugestões para tocar) e meta do dia; no fim, criar conta ou
// continuar sem conta. Também o "sem conta" no site com sincronização e levar os dados
// preenchidos para a conta nova.
// =====================================================================

const CHAVE_BV = BASE_CHAVE + ':boas-vindas'; // 'feito' depois de ver (ou pular) as boas-vindas
const CHAVE_SEM_CONTA = BASE_CHAVE + ':sem-conta'; // '1' = usa o site sem conta, só neste aparelho
const CHAVE_LEVAR = BASE_CHAVE + ':levar-para-conta'; // '1' = a próxima conta nova leva os dados daqui

// lê e grava as marcas acima sem quebrar quando o armazenamento está bloqueado
function marcaLocal(k, v) {
  try {
    if (v === undefined) return localStorage.getItem(k);
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch (e) {
    /* armazenamento indisponível */
  }
  return null;
}
// usa o site sem conta? (só faz diferença quando a sincronização está ligada)
const semConta = () => marcaLocal(CHAVE_SEM_CONTA) === '1';

// é a primeira vez neste aparelho? (nenhum dado guardado e nenhuma conta usada aqui)
function primeiraVez() {
  if (marcaLocal(CHAVE_BV) === 'feito') return false;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k === BASE_CHAVE || k.indexOf(BASE_CHAVE + ':') === 0) {
        if (k !== CHAVE_BV) return false;
      }
    }
  } catch (e) {
    return false;
  }
  return true;
}
// mostra as boas-vindas agora? (decidido uma vez, ao abrir o app)
let bvMostrar = false;
function decidirBoasVindas() {
  bvMostrar = primeiraVez();
}

// sugestões: categoria e matérias de cada uma
const SUGESTOES_BV = [
  ['Faculdade', ['Cálculo', 'Física', 'Programação', 'Anatomia', 'Estatística', 'TCC']],
  ['Escola', ['Matemática', 'Português', 'História', 'Geografia', 'Biologia', 'Inglês']],
  [
    'ENEM e vestibular',
    ['Matemática', 'Português', 'Redação', 'Biologia', 'História', 'Química', 'Física']
  ],
  ['Concurso', ['Português', 'Raciocínio lógico', 'Direito', 'Informática', 'Atualidades']],
  ['Idiomas', ['Inglês', 'Espanhol', 'Francês', 'Japonês', 'Coreano']],
  ['Trabalho', ['Projeto', 'Reuniões', 'Estudo da área']],
  ['Cursos', ['Curso online', 'Certificação']],
  ['Leitura', ['Livro do mês', 'Artigos']]
];
// metas para tocar, em minutos
const METAS_BV = [30, 60, 120, 180, 240, 300];

// rascunho das boas-vindas (só vale até terminar)
const bv = { passo: 1, nome: '', cats: [], aberta: '', meta: 120 };
const bvCat = (nome) => bv.cats.find((c) => c.nome === nome);
// guarda o nome digitado antes de redesenhar
function lerNomeBv() {
  // só no passo 1 (os campos "+ Outra" dos outros passos também se chamam "nome")
  if (bv.passo !== 1) return;
  const i = $('.bv input[name="nome"]');
  if (i) bv.nome = i.value.trim().slice(0, 40);
}

// bolinhas de progresso dos passos
function bolinhasBv() {
  return (
    '<div class="bv-pontos" aria-label="Passo ' +
    Math.min(bv.passo, 3) +
    ' de 3">' +
    [1, 2, 3]
      .map((n) => '<span class="bv-ponto' + (n <= bv.passo ? ' on' : '') + '"></span>')
      .join('') +
    '</div>'
  );
}
// botão "Voltar" pequeno
const voltarBv = () =>
  '<button type="button" class="link bv-voltar" data-a="bv-passo" data-v="' +
  (bv.passo - 1) +
  '">' +
  svg(I.back, 14) +
  ' Voltar</button>';

// a tela de boas-vindas
function telaBoasVindas() {
  let h = '<div class="bv"><div class="bv-caixa">';
  if (bv.passo === 1) {
    h +=
      bolinhasBv() +
      '<div class="bv-logo">' +
      svg(I.broto, 34) +
      '</div>' +
      '<h1 class="bv-titulo">Oi! Vamos montar seu cantinho de estudos</h1>' +
      '<form class="col" data-form="bv-nome">' +
      '<label class="campo">Como podemos te chamar?' +
      '<input name="nome" autocomplete="given-name" maxlength="40" placeholder="Seu nome ou apelido" value="' +
      esc(bv.nome) +
      '"></label>' +
      '<button class="btn bloco" type="submit">Continuar</button></form>' +
      '<button type="button" class="link bv-pular" data-a="bv-passo" data-v="2">Pular</button>' +
      (SYNC_ATIVO
        ? '<div class="bv-entrar small muted">Já tem conta? <button type="button" class="link" data-a="bv-entrar">Entrar</button></div>'
        : '');
  } else if (bv.passo === 2) {
    h +=
      bolinhasBv() +
      '<h1 class="bv-titulo">O que você estuda?</h1>' +
      '<p class="small muted">Toque para escolher. Dá para mudar depois.</p>' +
      '<div class="bv-chips" role="group" aria-label="Categorias">' +
      SUGESTOES_BV.map((s) => s[0])
        .concat(bv.cats.map((c) => c.nome).filter((n) => !SUGESTOES_BV.some((s) => s[0] === n)))
        .map(
          (n) =>
            '<button type="button" class="bv-chip' +
            (bvCat(n) ? ' on' : '') +
            '" data-a="bv-cat" data-v="' +
            esc(n) +
            '" aria-pressed="' +
            !!bvCat(n) +
            '">' +
            (bvCat(n) ? svg(I.check, 14) : '') +
            esc(n) +
            '</button>'
        )
        .join('') +
      '</div>' +
      '<form class="bv-outra" data-form="bv-outra-cat">' +
      '<input class="campo-linha" name="nome" maxlength="40" placeholder="+ Outra categoria" aria-label="Outra categoria">' +
      '<button class="btn peq claro" type="submit">Adicionar</button></form>';
    bv.cats.forEach((c) => {
      const sug = (SUGESTOES_BV.find((s) => s[0] === c.nome) || [0, []])[1];
      const todas = sug.concat(c.assuntos.filter((a) => sug.indexOf(a) < 0));
      h +=
        '<div class="bv-cat card col"><div class="bold small">Matérias de ' +
        esc(c.nome) +
        '</div>' +
        (todas.length
          ? '<div class="bv-chips">' +
            todas
              .map((a) => {
                const on = c.assuntos.indexOf(a) >= 0;
                return (
                  '<button type="button" class="bv-chip peq' +
                  (on ? ' on' : '') +
                  '" data-a="bv-mat" data-cat="' +
                  esc(c.nome) +
                  '" data-v="' +
                  esc(a) +
                  '" aria-pressed="' +
                  on +
                  '">' +
                  (on ? svg(I.check, 12) : '') +
                  esc(a) +
                  '</button>'
                );
              })
              .join('') +
            '</div>'
          : '') +
        '<form class="bv-outra" data-form="bv-outra-mat" data-cat="' +
        esc(c.nome) +
        '"><input class="campo-linha" name="nome" maxlength="40" placeholder="+ Outra matéria" aria-label="Outra matéria de ' +
        esc(c.nome) +
        '"><button class="btn peq claro" type="submit">Adicionar</button></form></div>';
    });
    h +=
      '<button class="btn bloco" data-a="bv-passo" data-v="3">' +
      (bv.cats.length ? 'Continuar' : 'Continuar sem categorias') +
      '</button>' +
      voltarBv();
  } else if (bv.passo === 3) {
    h +=
      bolinhasBv() +
      '<h1 class="bv-titulo">Quanto você quer estudar por dia?</h1>' +
      '<div class="bv-chips bv-metas" role="group" aria-label="Meta do dia">' +
      METAS_BV.map(
        (m) =>
          '<button type="button" class="bv-chip' +
          (bv.meta === m ? ' on' : '') +
          '" data-a="bv-meta" data-v="' +
          m +
          '" aria-pressed="' +
          (bv.meta === m) +
          '">' +
          (m < 60 ? m + ' min' : m / 60 + ' h') +
          '</button>'
      ).join('') +
      '</div>' +
      '<p class="small muted">Dá para mudar depois em Ajustes.</p>' +
      '<button class="btn bloco" data-a="bv-passo" data-v="4">Continuar</button>' +
      voltarBv();
  } else {
    h +=
      '<div class="bv-logo">' +
      svg(I.check, 34) +
      '</div>' +
      '<h1 class="bv-titulo">Tudo pronto' +
      (bv.nome ? ', ' + esc(bv.nome) : '') +
      '!</h1>' +
      (SYNC_ATIVO
        ? '<button class="btn bloco bv-fim" data-a="bv-fim" data-v="conta">Criar conta para sincronizar</button>' +
          '<p class="small muted bv-expl">Use no celular e no computador e estude junto com amigos.</p>' +
          '<button class="btn bloco contorno bv-fim" data-a="bv-fim" data-v="local">Continuar sem conta</button>' +
          '<p class="small muted bv-expl">Fica salvo só neste aparelho. Dá para criar a conta depois em Ajustes.</p>'
        : '<button class="btn bloco bv-fim" data-a="bv-fim" data-v="local">Começar</button>') +
      voltarBv();
  }
  return h + '</div></div>';
}

// aplica o que foi escolhido no estado do app
function aplicarBoasVindas() {
  S.perfil.nome = bv.nome;
  S.categorias = bv.cats.map((c, i) => ({
    id: uid(),
    nome: c.nome,
    cor: PALETA[i % PALETA.length].cor,
    metaSemanalMin: 0,
    assuntos: c.assuntos.map((a) => ({ id: uid(), nome: a }))
  }));
  S.metas.diariaMin = bv.meta;
  marcaLocal(CHAVE_BV, 'feito');
  bvMostrar = false;
  salvar();
}

// conta nova: leva os dados preenchidos neste aparelho (sem conta) para ela
function levarDadosParaConta(userId) {
  if (marcaLocal(CHAVE_LEVAR) !== '1') return;
  const k = BASE_CHAVE + ':' + userId;
  const local = marcaLocal(BASE_CHAVE);
  if (local && !marcaLocal(k)) {
    // 1.11.1: a cópia vai com data zero. Se a conta já existia (a pessoa entrou numa conta
    // antiga num aparelho novo), os dados dela na nuvem são "mais novos" e ganham na junção;
    // as categorias e a meta das boas-vindas não passam mais por cima delas.
    // Numa conta nova não há nada na nuvem, e os dados daqui sobem como estão.
    try {
      const d = JSON.parse(local);
      d.atualizadoEm = 0;
      marcaLocal(k, JSON.stringify(d));
    } catch (e) {
      /* dados ilegíveis: não leva nada */
    }
  }
  marcaLocal(CHAVE_LEVAR, null);
}

// ---------- Categorias que sumiram na sincronização (1.11.1) ----------
// Na junção com a nuvem, as categorias e a meta vêm inteiras do lado mais novo. Se nesse
// momento sumirem daqui categorias que tinham sessões, tarefas ou planos, elas ficam
// guardadas neste aparelho para a pessoa recuperar com um toque.
const chavePerdidas = () => chave + ':categorias-perdidas';
function guardarSeSumiram(antes, depois) {
  const ficaram = new Set((depois.categorias || []).map((c) => c.id));
  const fora = new Set(depois.removidos || []);
  const sumiram = (antes.categorias || []).filter((c) => !ficaram.has(c.id) && !fora.has(c.id));
  if (!sumiram.length) return;
  // só conta se eram categorias usadas de verdade (não as de exemplo, nunca usadas)
  const ids = new Set(sumiram.map((c) => c.id));
  const assuntos = new Set();
  sumiram.forEach((c) => (c.assuntos || []).forEach((a) => assuntos.add(a.id)));
  const usada =
    (depois.sessoes || []).some((s) => ids.has(s.categoriaId)) ||
    (depois.tarefas || []).some((t) => assuntos.has(t.assuntoId)) ||
    (depois.planos || []).some((p) => ids.has(p.catId));
  if (!usada || marcaLocal(chavePerdidas())) return;
  marcaLocal(
    chavePerdidas(),
    JSON.stringify({
      em: Date.now(),
      categorias: antes.categorias,
      diariaMin: antes.metas && antes.metas.diariaMin
    })
  );
}
// as categorias guardadas (ou null)
function categoriasPerdidas() {
  try {
    const d = JSON.parse(marcaLocal(chavePerdidas()) || 'null');
    return d && Array.isArray(d.categorias) && d.categorias.length ? d : null;
  } catch (e) {
    return null;
  }
}
// cartão "Recuperar categorias" (no Início e em Ajustes)
function cartaoRecuperar() {
  const d = categoriasPerdidas();
  if (!d) return '';
  return (
    '<div class="card col recuperar"><div class="bold">Encontrei categorias que sumiram</div>' +
    '<div class="small">' +
    d.categorias.map((c) => esc(c.nome)).join(', ') +
    ' estavam neste aparelho e foram trocadas ao sincronizar. Quer trazer de volta?</div>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap">' +
    '<button class="btn peq" data-a="recuperar-categorias">Recuperar</button>' +
    '<button class="btn peq contorno" data-a="descartar-perdidas">Não, deixar como está</button>' +
    '</div></div>'
  );
}
// abre a tela de criar conta (das boas-vindas ou de Ajustes)
function irParaCriarConta() {
  marcaLocal(CHAVE_SEM_CONTA, null);
  marcaLocal(CHAVE_LEVAR, '1');
  ui.loginAba = 'criar';
  ui.loginErro = '';
  ui.loginInfo = '';
  render();
}

// formulários das boas-vindas (Enter ou "Adicionar")
document.addEventListener('submit', (e) => {
  const f = e.target;
  const tipo = f.dataset.form || '';
  if (tipo.indexOf('bv-') !== 0) return;
  e.preventDefault();
  const valor = String(new FormData(f).get('nome') || '')
    .trim()
    .slice(0, 40);
  if (tipo === 'bv-nome') {
    bv.nome = valor;
    bv.passo = 2;
  } else if (tipo === 'bv-outra-cat') {
    if (!valor) return;
    if (!bvCat(valor)) bv.cats.push({ nome: valor, assuntos: [] });
  } else if (tipo === 'bv-outra-mat') {
    const c = bvCat(f.dataset.cat);
    if (!c || !valor) return;
    if (c.assuntos.indexOf(valor) < 0) c.assuntos.push(valor);
  }
  render();
  const i = tipo === 'bv-nome' ? null : $('.bv form[data-form="' + tipo + '"] input');
  if (i && tipo === 'bv-outra-cat') i.focus({ preventScroll: true });
});

// ações dos botões desta parte
Object.assign(acoes, {
  'bv-passo': (el) => {
    lerNomeBv();
    bv.passo = clamp(Number(el.dataset.v) || 1, 1, 4);
    render();
    window.scrollTo(0, 0);
  },
  'bv-cat': (el) => {
    const n = el.dataset.v;
    if (bvCat(n)) bv.cats = bv.cats.filter((c) => c.nome !== n);
    else bv.cats.push({ nome: n, assuntos: [] });
    render();
  },
  'bv-mat': (el) => {
    const c = bvCat(el.dataset.cat);
    if (!c) return;
    const a = el.dataset.v;
    const i = c.assuntos.indexOf(a);
    if (i >= 0) c.assuntos.splice(i, 1);
    else c.assuntos.push(a);
    render();
  },
  'bv-meta': (el) => {
    bv.meta = Number(el.dataset.v) || 120;
    render();
  },
  // já tem conta: pula as boas-vindas e vai para Entrar
  'bv-entrar': () => {
    marcaLocal(CHAVE_BV, 'feito');
    bvMostrar = false;
    ui.loginAba = 'entrar';
    render();
  },
  'bv-fim': (el) => {
    aplicarBoasVindas();
    if (el.dataset.v === 'conta') irParaCriarConta();
    else {
      if (SYNC_ATIVO) marcaLocal(CHAVE_SEM_CONTA, '1');
      if (window.EstudosCadernos && SYNC_ATIVO) window.EstudosCadernos.iniciar('local');
      location.hash = '#inicio';
      render();
    }
  },
  'recuperar-categorias': async () => {
    const d = categoriasPerdidas();
    if (!d) return;
    if (
      !(await confirmar(
        'Trocar as categorias de agora (' +
          (S.categorias.map((c) => c.nome).join(', ') || 'nenhuma') +
          ') pelas de antes (' +
          d.categorias.map((c) => c.nome).join(', ') +
          ')' +
          (d.diariaMin ? ' e a meta do dia volta para ' + fmtDur(d.diariaMin * 60) : '') +
          '? As sessões e tarefas não mudam.',
        'Recuperar',
        true
      ))
    )
      return;
    S.categorias = d.categorias;
    if (d.diariaMin) S.metas.diariaMin = d.diariaMin;
    marcaLocal(chavePerdidas(), null);
    salvar(); // fica mais novo que a nuvem: volta para os outros aparelhos também
    render();
    toast('Categorias recuperadas');
  },
  'descartar-perdidas': () => {
    marcaLocal(chavePerdidas(), null);
    render();
  },
  // em Ajustes, no "sem conta": criar a conta agora
  'criar-conta': () => irParaCriarConta(),
  // na tela de login: usar sem conta, só neste aparelho
  'usar-sem-conta': () => {
    marcaLocal(CHAVE_SEM_CONTA, '1');
    marcaLocal(CHAVE_LEVAR, '1');
    if (window.EstudosCadernos) window.EstudosCadernos.iniciar('local');
    location.hash = '#inicio';
    render();
  }
});
