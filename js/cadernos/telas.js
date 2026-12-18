'use strict';
// =====================================================================
// cadernos/telas.js: Cadernos: as telas. Lista de cadernos (com as capas), um caderno (lista de
// páginas) e a página aberta, com a barra de ferramentas e o HTML de cada bloco. Também:
// desfazer e refazer, inserir blocos e o que roda depois de desenhar a tela (imagens, áudios,
// folhas).
// =====================================================================

// estilo do fundo da capa: cor + estampa (bolinha, listra, xadrez...)
function fundoEstampa(cor, est) {
  let s = 'background-color:' + cor + ';';
  if (est === 'bolinha')
    s +=
      'background-image:radial-gradient(rgba(255,255,255,.32) 2.5px,transparent 3px);background-size:18px 18px;';
  if (est === 'listra')
    s +=
      'background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.2) 0 10px,transparent 10px 20px);';
  // grade dupla baseada em Uiverse.io, por kennyotsu-monochromia
  if (est === 'grade')
    s +=
      'background-image:linear-gradient(0deg,transparent 24%,rgba(255,255,255,.22) 25%,rgba(255,255,255,.22) 26%,transparent 27%,transparent 74%,rgba(255,255,255,.22) 75%,rgba(255,255,255,.22) 76%,transparent 77%,transparent),linear-gradient(90deg,transparent 24%,rgba(255,255,255,.22) 25%,rgba(255,255,255,.22) 26%,transparent 27%,transparent 74%,rgba(255,255,255,.22) 75%,rgba(255,255,255,.22) 76%,transparent 77%,transparent);background-size:44px 44px;';
  if (est === 'xadrez')
    s +=
      'background-image:linear-gradient(rgba(255,255,255,.15) 50%,transparent 50%),linear-gradient(90deg,rgba(255,255,255,.15) 50%,transparent 50%);background-size:28px 28px;';
  return s;
}
// HTML da capa de um caderno (nome, emoji ou foto, número de páginas)
function capaHTML(c, grande) {
  const cat = (S.categorias || []).find((x) => x.id === c.categoriaId);
  const n = paginasDe(c.id).length;
  return (
    '<div class="capa' +
    (grande ? ' grande' : '') +
    '" style="' +
    fundoEstampa(c.cor, c.estampa) +
    '"' +
    (c.estampa === 'foto' && c.fotoId ? ' data-capa-foto="' + esc(c.fotoId) + '"' : '') +
    '>' +
    '<span class="lombada"></span>' +
    (c.emoji ? '<span class="capa-emoji">' + esc(c.emoji) + '</span>' : '<span></span>') +
    '<span class="capa-nome"><span class="tiny bold" style="color:var(--ink-2)">' +
    esc(cat ? cat.nome : 'Caderno') +
    '</span><span class="capa-titulo">' +
    esc(c.nome) +
    '</span>' +
    (grande
      ? ''
      : '<span class="tiny muted">' + n + (n === 1 ? ' página' : ' páginas') + '</span>') +
    '</span></div>'
  );
}
// coloca as fotos nas capas depois que a tela foi desenhada
async function hidratarCapas() {
  for (const el of $$('[data-capa-foto]')) {
    const u = await urlDe(el.dataset.capaFoto);
    if (u) {
      el.style.backgroundImage = 'url("' + u + '")';
      el.style.backgroundSize = 'cover';
      el.style.backgroundPosition = 'center';
    }
  }
}

// ---------- Telas ----------
let editando = null;

// monta a tela certa dos cadernos conforme o endereço: lista, caderno ou página
function renderCadernos(param) {
  editando = null;
  pararFolhas();
  if (!pronto) {
    iniciarCadernos(usuario);
    return (
      '<h1>Cadernos</h1><div class="vazio carregando">' +
      '<span class="giro grande" aria-hidden="true">' +
      '</span>Abrindo seus cadernos…</div>'
    );
  }
  if (param && param.indexOf('caderno-') === 0) return telaCaderno(param.slice(8));
  if (param && param.indexOf('pagina-') === 0) return telaPagina(param.slice(7));
  return telaLista();
}

// todo o texto de uma página junto (para a busca)
function textoDaPagina(p) {
  return (
    (p.titulo || '') +
    ' ' +
    p.blocos
      .map((b) =>
        b.t === 'texto'
          ? String(b.html || '').replace(/<[^>]+>/g, ' ')
          : b.t === 'checklist'
            ? (b.itens || []).map((i) => i.t).join(' ')
            : b.t === 'flashcards'
              ? (b.cards || []).map((c) => c.f + ' ' + c.v).join(' ')
              : b.t === 'mapa'
                ? mapaParaTexto(b.raiz)
                : b.t === 'arquivo' || b.t === 'imagem'
                  ? b.nome || b.legenda || ''
                  : b.t === 'codigo'
                    ? b.codigo || ''
                    : b.t === 'desafio'
                      ? (b.enunciado || '') + ' ' + (b.codigo || '')
                      : ''
      )
      .join(' ')
  );
}

// tela com a lista de cadernos e a busca
function telaLista() {
  const lista = cadernos();
  let h =
    '<div class="row between"><h1>Cadernos</h1><div class="row" style="gap:8px">' +
    // 1.13: importar flashcards (arquivo do Estudos, Anki ou Quizlet)
    '<button class="btn peq claro" data-c="fc-importar-abrir" aria-label="Importar flashcards">Importar</button>' +
    '<button class="btn peq" data-c="novo-caderno">+ Novo</button></div></div>';
  h +=
    '<label class="busca">' +
    svg(IC.busca, 18) +
    '<input type="search" data-cbusca placeholder="Buscar em cadernos e páginas" aria-label="Buscar">' +
    '</label>';
  if (!lista.length) {
    h +=
      '<div class="card vazio-convite">' +
      '<span class="vc-ic" aria-hidden="true">' +
      svg(I.caderno, 28) +
      '</span>' +
      '<span class="bold">Crie seu primeiro caderno</span>' +
      '<span class="small muted">Dá para digitar, escrever à mão, anexar PDFs, fotos, áudios e montar flashcards e questionários.</span>' +
      '<button class="btn peq" data-c="novo-caderno">+ Novo caderno</button>' +
      '</div>';
    return h;
  }
  h += '<div class="capas" id="grade-capas">';
  lista.forEach((c) => {
    const texto = (c.nome + ' ' + paginasDe(c.id).map(textoDaPagina).join(' '))
      .toLowerCase()
      .slice(0, 20000);
    h +=
      '<a href="#caderno-' +
      c.id +
      '" class="capa-link" data-busca-txt="' +
      esc(texto) +
      '">' +
      capaHTML(c) +
      '</a>';
  });
  h += '</div><div id="busca-paginas" class="col"></div>';
  const recentes = Array.from(paginas.values())
    .filter((p) => !p.apagado && acharCaderno(p.cadernoId) && !acharCaderno(p.cadernoId).apagado)
    .sort((a, b) => b.atualizadoEm - a.atualizadoEm)
    .slice(0, 5);
  if (recentes.length) {
    h +=
      '<h2 id="titulo-recentes">Recentes</h2>' +
      '<div class="card" id="lista-recentes" style="padding:4px 14px">' +
      recentes.map((p) => linhaPagina(p, true)).join('') +
      '</div>';
  }
  return h;
}

// ícone e cor que representam a página na lista (pelo tipo de bloco que ela tem)
function iconeBloco(p) {
  const tipos = p.blocos.map((b) => b.t);
  if (tipos.some((t) => t === 'folha' && p.blocos.find((b) => b.t === 'folha' && b.fundo)))
    return ['pdf', '#FDE7E4', '#A33A2A'];
  if (tipos.includes('folha')) return ['folha', '#ECE9FF', '#3B2FA8'];
  if (tipos.includes('codigo') || tipos.includes('desafio'))
    return ['codigo', '#1E1B3A', '#C9C4F0'];
  if (tipos.includes('quiz')) return ['quiz', '#FFF1DC', '#7A4A00'];
  if (tipos.includes('flashcards')) return ['flash', '#FFF1DC', '#7A4A00'];
  if (tipos.includes('imagem')) return ['imagem', '#DDF3EC', '#0E6B55'];
  return ['texto', '#ECE9FF', '#3B2FA8'];
}
// uma linha da lista de páginas (título, resumo e data)
function linhaPagina(p, comCaderno) {
  const ic = iconeBloco(p);
  const cad = acharCaderno(p.cadernoId);
  const d = new Date(p.atualizadoEm);
  const resumo = textoDaPagina(p)
    .replace(/\s+/g, ' ')
    .trim()
    .replace(p.titulo || '', '')
    .trim()
    .slice(0, 80);
  return (
    '<a href="#pagina-' +
    p.id +
    '" class="lista-item" style="gap:12px"><span class="ic-quad" style="background:' +
    ic[1] +
    ';color:' +
    ic[2] +
    '">' +
    svg(IC[ic[0]], 20) +
    '</span><span style="flex:1;min-width:0">' +
    '<span class="bold" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
    (p.fixada ? '<span class="pg-fixa" aria-label="Fixada no topo">' + svg(I.alfinete, 14) + '</span>' : '') +
    esc(p.titulo || 'Sem título') +
    '</span>' +
    '<span class="small muted" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
    (comCaderno && cad ? esc(cad.nome) + ' · ' : '') +
    d.getDate() +
    '/' +
    String(d.getMonth() + 1).padStart(2, '0') +
    (resumo ? ' · ' + esc(resumo) : '') +
    '</span></span></a>'
  );
}

// esconde as páginas que não combinam com o texto buscado
function filtrarBusca(q) {
  q = q.trim().toLowerCase();
  $$('[data-busca-txt]').forEach((el) => {
    el.style.display = !q || el.dataset.buscaTxt.indexOf(q) >= 0 ? '' : 'none';
  });
  const box = $('#busca-paginas');
  if (!box) return;
  const rec = $('#lista-recentes'),
    tr = $('#titulo-recentes');
  if (rec) rec.style.display = q ? 'none' : '';
  if (tr) tr.style.display = q ? 'none' : '';
  if (!q) {
    box.innerHTML = '';
    return;
  }
  const achadas = Array.from(paginas.values())
    .filter(
      (p) =>
        !p.apagado &&
        acharCaderno(p.cadernoId) &&
        !acharCaderno(p.cadernoId).apagado &&
        textoDaPagina(p).toLowerCase().indexOf(q) >= 0
    )
    .slice(0, 20);
  box.innerHTML =
    '<h2>Páginas encontradas</h2>' +
    (achadas.length
      ? '<div class="card" style="padding:4px 14px">' +
        achadas.map((p) => linhaPagina(p, true)).join('') +
        '</div>'
      : '<div class="card vazio">Nada encontrado.</div>');
}

// tela de um caderno: capa e lista de páginas
function telaCaderno(id) {
  const c = acharCaderno(id);
  if (!c || c.apagado)
    return (
      '<div class="row"><a class="icon-btn" href="#cadernos" aria-label="Voltar">' +
      svg(I.back) +
      '</a><h1>Caderno não encontrado</h1></div>'
    );
  const lista = paginasDe(id);
  let h =
    '<div class="row"><a class="icon-btn" href="#cadernos" aria-label="Voltar aos cadernos">' +
    svg(I.back) +
    '</a><h1 style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
    esc(c.nome) +
    '</h1><button class="icon-btn" data-c="exportar-caderno" data-id="' +
    c.id +
    '" aria-label="Exportar caderno (PDF ou Markdown)">' +
    svg('<path d="M12 4v11M7 10l5 5 5-5M5 19h14"/>', 20) +
    '</button><button class="btn peq claro" data-c="editar-capa" data-id="' +
    c.id +
    '">Editar capa</button></div>';
  h +=
    '<div class="caderno-topo">' +
    capaHTML(c, true) +
    '<div class="col" style="flex:1;gap:8px"><div class="small muted">' +
    lista.length +
    (lista.length === 1 ? ' página' : ' páginas') +
    '</div>' +
    '<button class="btn bloco" data-c="nova-pagina" data-id="' +
    c.id +
    '" data-tipo="texto">' +
    svg(IC.texto, 18) +
    'Página para digitar</button>' +
    '<button class="btn bloco claro" data-c="nova-pagina" data-id="' +
    c.id +
    '" data-tipo="folha">' +
    svg(IC.folha, 18) +
    'Folha para escrever</button>' +
    '<label class="btn bloco contorno">' +
    svg(IC.pdf, 18) +
    'Importar PDF<input type="file" accept="application/pdf,.pdf" class="sr-only" data-carq="pdf-novo" data-id="' +
    c.id +
    '"></label></div></div>';
  if (!lista.length)
    h +=
      '<div class="card vazio-convite">' +
      '<span class="vc-ic" aria-hidden="true">' +
      svg(I.lapis, 28) +
      '</span>' +
      '<span class="bold">Escreva a primeira página</span>' +
      '<span class="small muted">Este caderno ainda está vazio. Comece com uma página para digitar; depois dá para juntar folhas de escrever à mão e PDFs.</span>' +
      '<button class="btn peq" data-c="nova-pagina" data-id="' +
      c.id +
      '" data-tipo="texto">+ Primeira página</button></div>';
  else {
    h += '<div class="card" style="padding:4px 14px">';
    lista.forEach((p, i) => {
      h +=
        '<div class="row" style="gap:4px">' +
        '<div style="flex:1;min-width:0">' +
        linhaPagina(p, false) +
        '</div>' +
        '<button class="icon-btn mini" data-c="mover-pagina" data-id="' +
        p.id +
        '" data-d="-1" aria-label="Subir página" ' +
        (i === 0 ? 'disabled' : '') +
        '>' +
        svg(IC.cima, 16) +
        '</button>' +
        '<button class="icon-btn mini" data-c="mover-pagina" data-id="' +
        p.id +
        '" data-d="1" aria-label="Descer página" ' +
        (i === lista.length - 1 ? 'disabled' : '') +
        '>' +
        svg(IC.baixo, 16) +
        '</button>' +
        '<button class="icon-btn mini" data-c="apagar-pagina" data-id="' +
        p.id +
        '" aria-label="Apagar página">' +
        svg(IC.lixo, 16) +
        '</button></div>';
    });
    h += '</div>';
  }
  return h;
}

// ---------- página ----------
let uiCaderno = {
  modo: 'digitar',
  ferr: 'caneta',
  corCaneta: '#1E1B3A',
  corMarca: '#FFE066',
  esp: 2,
  espMarca: 2,
  espBorr: 1,
  borrParcial: false,
  forma: 'linha',
  formaCheia: false,
  autoForma: true,
  adesTam: 1,
  adesSel: null,
  coresExtra: [],
  coresMarcaExtra: [],
  txtTam: 1,
  canetaVista: false,
  painelTxt: null,
  emoji: '⭐',
  soCaneta: false,
  blocoAtual: null,
  zoom: 1,
  v15: true
};
try {
  const s = JSON.parse(localStorage.getItem('estudos:cadernos-ui') || '{}');
  Object.assign(uiCaderno, s, { blocoAtual: null, painelTxt: null });
  if (!s.v15 && typeof s.esp === 'number')
    uiCaderno.esp = [1, 2, 4][s.esp] == null ? 2 : [1, 2, 4][s.esp];
  uiCaderno.v15 = true;
  uiCaderno.zoom = Math.min(8, Math.max(1, Number(uiCaderno.zoom) || 1));
} catch (e) {
  /* */
}
// lembra no aparelho as escolhas da barra (caneta, cor, modo...)
const guardarUi = () => {
  try {
    localStorage.setItem(
      'estudos:cadernos-ui',
      JSON.stringify(
        Object.fromEntries(
          [
            'ultimaLang',
            'modo',
            'ferr',
            'corCaneta',
            'corMarca',
            'esp',
            'espMarca',
            'espBorr',
            'borrParcial',
            'forma',
            'formaCheia',
            'autoForma',
            'adesTam',
            'adesSel',
            'coresExtra',
            'coresMarcaExtra',
            'txtTam',
            'canetaVista',
            'lacoModo',
            'emoji',
            'soCaneta',
            'zoom',
            'v15'
          ].map((k) => [k, uiCaderno[k]])
        )
      )
    );
  } catch (e) {
    /* */
  }
};
let desfazer = [],
  refazer = [];

// tela da página aberta: título, blocos e barra de ferramentas
function telaPagina(id) {
  const p = paginas.get(id);
  if (!p || p.apagado)
    return (
      '<div class="row"><a class="icon-btn" href="#cadernos" aria-label="Voltar">' +
      svg(I.back) +
      '</a><h1>Página não encontrada</h1></div>'
    );
  editando = p;
  if (!telaPagina.ultima || telaPagina.ultima !== id) {
    desfazer = [];
    refazer = [];
    telaPagina.ultima = id;
  }
  const cad = acharCaderno(p.cadernoId);
  let h =
    '<div class="pg-topo"><a class="icon-btn" href="#caderno-' +
    p.cadernoId +
    '" aria-label="Voltar ao caderno">' +
    svg(I.back) +
    '</a>' +
    '<input class="pg-titulo" data-pg-titulo value="' +
    esc(p.titulo) +
    '" placeholder="Título da página" aria-label="Título da página">' +
    (S.atual
      ? '<a href="#timer" class="pill" style="background:var(--noite);color:#fff">' +
        svg(I.clock, 14) +
        '<span id="vivo-mini">…</span></a>'
      : '') +
    '<button class="icon-btn" data-c="exportar-pagina" data-id="' +
    p.id +
    '" aria-label="Exportar página (PDF ou Markdown)">' +
    svg('<path d="M12 4v11M7 10l5 5 5-5M5 19h14"/>', 20) +
    '</button></div>';
  h +=
    '<div class="row between pg-meta-linha"><span class="pg-meta"><span class="tiny muted">' +
    esc(cad ? cad.nome : '') +
    '</span>' +
    assuntoNaPagina(p) +
    '</span><div class="seg" style="width:220px" role="group" aria-label="Modo"><button class="' +
    (uiCaderno.modo === 'digitar' ? 'on' : '') +
    '" data-c="modo" data-v="digitar" aria-pressed="' +
    (uiCaderno.modo === 'digitar') +
    '">Digitar</button><button class="' +
    (uiCaderno.modo === 'escrever' ? 'on' : '') +
    '" data-c="modo" data-v="escrever" aria-pressed="' +
    (uiCaderno.modo === 'escrever') +
    '">Escrever</button></div></div>';
  h +=
    '<div class="pg-blocos' +
    (uiCaderno.modo === 'escrever' ? ' escrevendo' : '') +
    (uiCaderno.soCaneta ? ' so-caneta' : '') +
    '" id="pg-blocos">';
  p.blocos.forEach((b, i) => {
    h += blocoHTML(b, i, p);
  });
  h += '<button class="add-bloco" data-c="inserir">' + svg(I.plus, 18) + ' Inserir</button></div>';
  h += barraHTML();
  // 1.14: botão + com o leque de opções da página (cadernos/botao-mais.js)
  h += htmlBotaoMais(p);
  return h;
}

// ---------- 1.14: o assunto da página ----------
// Cada página tem no máximo um assunto (p.assuntoId). Ao lado do nome do caderno aparece a
// etiqueta do assunto (abre a tela do assunto) e um lápis para trocar; sem assunto, "+ Assunto".
function assuntoNaPagina(p) {
  const info = assuntoDaPagina(p);
  if (!info)
    return (
      '<button type="button" class="pg-assunto vazio" data-c="pg-assunto" data-id="' +
      p.id +
      '">' +
      svg(I.plus, 14) +
      'Assunto</button>'
    );
  const t = tons(info.cat.cor);
  return (
    '<span class="pg-assunto-grupo"><a class="pg-assunto" href="' +
    linkAssunto(info.assunto.id, 'pagina-' + p.id) +
    '" style="background:' +
    t.claro +
    ';color:' +
    t.escuro +
    '" aria-label="Abrir o assunto ' +
    esc(info.assunto.nome) +
    '"><span class="dot" style="background:' +
    info.cat.cor +
    '"></span><span class="pg-assunto-nome">' +
    esc(info.assunto.nome) +
    '</span></a><button type="button" class="pg-assunto-trocar" data-c="pg-assunto" data-id="' +
    p.id +
    '" aria-label="Trocar o assunto da página">' +
    svg(I.lapis, 14) +
    '</button></span>'
  );
}

// janela para escolher o assunto da página: os assuntos agrupados por categoria e "Nenhum".
// depois: 'estudar' começa a sessão logo depois de escolher (botão Estudar sem assunto)
let assuntoDepois = '';
function modalAssuntoPagina(id, depois) {
  const p = paginas.get(id);
  if (!p) return;
  assuntoDepois = depois || '';
  const atual = p.assuntoId && acharAssunto(p.assuntoId) ? p.assuntoId : '';
  const opcao = (valor, conteudo, marcado) =>
    '<button type="button" class="pa-op' +
    (marcado ? ' on' : '') +
    '" data-c="pg-assunto-escolher" data-id="' +
    p.id +
    '" data-v="' +
    esc(valor) +
    '" aria-pressed="' +
    marcado +
    '">' +
    conteudo +
    (marcado ? '<span class="pa-ck">' + svg(I.check, 16) + '</span>' : '') +
    '</button>';
  let h =
    topoJanela('Assunto da página') +
    (assuntoDepois === 'estudar'
      ? '<div class="small muted">Escolha o assunto desta página para começar a estudar.</div>'
      : '') +
    '<div class="pa-lista">';
  const cats = S.categorias.filter((c) => c.assuntos.length);
  if (!cats.length)
    h +=
      '<div class="small muted">Você ainda não tem assuntos. Crie uma categoria com assuntos no Início.</div>';
  cats.forEach((c) => {
    h += '<div class="pa-cat">' + esc(c.nome) + '</div>';
    c.assuntos.forEach((a) => {
      h += opcao(
        a.id,
        '<span class="dot" style="background:' + c.cor + '"></span><span>' + esc(a.nome) + '</span>',
        a.id === atual
      );
    });
  });
  if (atual) h += '<div class="pa-cat"></div>' + opcao('', '<span>Nenhum assunto</span>', false);
  abrirModal(h + '</div>');
}

Object.assign(acoesCaderno, {
  'pg-assunto': (el) => modalAssuntoPagina(el.dataset.id),
  'pg-assunto-escolher': (el) => {
    const p = paginas.get(el.dataset.id);
    if (!p) return;
    lerTextosAbertos();
    const v = el.dataset.v || '';
    if (v && acharAssunto(v)) p.assuntoId = v;
    else delete p.assuntoId;
    gravarPagina(p);
    const depois = assuntoDepois;
    assuntoDepois = '';
    fecharModal();
    // 1.14: veio do "Estudar" sem assunto: já começa a sessão
    if (depois === 'estudar' && v) {
      acoes.play({ dataset: { id: v } });
      return;
    }
    rerenderPagina();
    toast(v ? 'Assunto da página: ' + acharAssunto(v).assunto.nome : 'Página sem assunto');
  }
});

const FERRAMENTAS = [
  ['caneta', 'Caneta'],
  ['lapis', 'Lápis'],
  ['pincel', 'Caneta-tinteiro'],
  ['marca', 'Marca-texto'],
  ['forma', 'Formas'],
  ['texto', 'Texto'],
  ['laco', 'Laço (selecionar e mover)'],
  ['borracha', 'Borracha'],
  ['adesivo', 'Adesivos']
];
const FORMAS = [
  ['linha', 'Linha'],
  ['seta', 'Seta'],
  ['ret', 'Retângulo'],
  ['elipse', 'Círculo'],
  ['balao', 'Balão']
];
const ETIQUETAS = [
  ['IMPORTANTE', '#FFD6DE', '#A3315F'],
  ['REVISAR', '#FFF0C2', '#7A4D00'],
  ['PROVA', '#E1DCFF', '#3B2FA8'],
  ['DÚVIDA', '#D8ECFF', '#1F5A96'],
  ['FEITO ✓', '#D7F5E7', '#0E6B55'],
  ['DICA', '#FFE3CC', '#9A4A12'],
  ['DEFINIÇÃO', '#EDE7F6', '#4A3B8C'],
  ['FÓRMULA', '#E3F2FD', '#0D4F8B'],
  ['EXEMPLO', '#F1F8E9', '#33691E'],
  ['ATENÇÃO', '#FFE0B2', '#8A3B00']
];
const EMOJIS_ADESIVO = [
  '⭐',
  '❤️',
  '✅',
  '❗',
  '❓',
  '💡',
  '📌',
  '🔥',
  '🎯',
  '📝',
  '👀',
  '😊',
  '🥳',
  '🌸',
  '☕',
  '🧠',
  '📚',
  '✨',
  '👉',
  '⚠️'
];
const CORES_TEXTO = [
  '#1E1B3A',
  '#5B4BDB',
  '#2F6FB5',
  '#138A6E',
  '#E08A00',
  '#C2412F',
  '#C2417A',
  '#8A8799'
];
const FUNDOS_TEXTO = ['#FFE066', '#9BE7A1', '#FFB3C7', '#A7D3FF', '#D6C2FF', '#FFC48A'];
// desenho dos ícones das ferramentas de escrita (lápis, pincel, marca-texto...)
const icFerr = (k) =>
  ({
    lapis:
      '<path d="M4 20l1.2-4.6L15.6 5a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/>' +
      '<path d="M5.2 15.4l3.4 3.4M14 6.6l3.4 3.4"/>',
    pincel: '<path d="M14.5 4.5l5 5L10 19H5v-5z"/><path d="M12 7l5 5M5 19l4-4"/>',
    forma: '<rect x="3.5" y="11" width="8" height="8" rx="1.5"/><circle cx="16" cy="8" r="4.5"/>',
    texto: '<path d="M5 6V4.5h14V6M12 4.5v15M9 19.5h6"/>',
    laco:
      '<path d="M12 4c4.4 0 8 2.2 8 5s-3.6 5-8 5-8-2.2-8-5 3.6-5 8-5z" stroke-dasharray="3 2.5"/>' +
      '<path d="M8 13.5c-1 1.5-.5 3.5 1.5 4 1.4.4 2.2 1.5 2 2.5"/>'
  })[k];
// ícone pronto de uma ferramenta
const svgFerr = (k) => (IC[k] ? svg(IC[k], 18) : svg(icFerr(k), 18));
// cores da barra + as cores extras que a pessoa já usou
function coresComExtras(base, extras) {
  return base.concat((extras || []).filter((c) => base.indexOf(c) < 0)).slice(0, base.length + 4);
}

// HTML da barra de ferramentas da página (digitar ou escrever à mão)
function barraHTML() {
  let h = '',
    topo = '';
  if (uiCaderno.modo === 'digitar') {
    const p = uiCaderno.painelTxt;
    if (p === 'cor' || p === 'fundo') {
      const lista = p === 'cor' ? CORES_TEXTO : FUNDOS_TEXTO;
      topo =
        '<div class="pg-opcoes"><span class="tiny" style="opacity:.75;margin-right:4px">' +
        (p === 'cor' ? 'Cor do texto' : 'Marca-texto') +
        '</span>' +
        lista
          .map(
            (c) =>
              '<button class="cor" style="background:' +
              c +
              '" data-fmt="' +
              p +
              '" data-v="' +
              c +
              '" aria-label="Cor ' +
              c +
              '"></button>'
          )
          .join('') +
        '<button class="fbtn" data-fmt="' +
        p +
        '" data-v="" aria-label="Tirar cor" title="Tirar cor">' +
        svg('<circle cx="12" cy="12" r="8"/><path d="M6.5 17.5l11-11"/>', 18) +
        '</button></div>';
    }
    h +=
      '<button class="fbtn" data-fmt="bold" aria-label="Negrito"><b>B</b>' +
      '</button><button class="fbtn" data-fmt="italic" aria-label="Itálico">' +
      '<i>I</i></button>' +
      '<button class="fbtn" data-fmt="underline" aria-label="Sublinhado">' +
      '<u>U</u></button>' +
      '<button class="fbtn" data-fmt="strikeThrough" aria-label="Riscado"><s>S</s></button>' +
      '<button class="fbtn" data-fmt="normal" aria-label="Texto normal" style="font-weight:700;font-size:15px">Aa</button>' +
      '<button class="fbtn" data-fmt="h2" aria-label="Título grande" style="font-weight:800">H1</button>' +
      '<button class="fbtn" data-fmt="h3" aria-label="Subtítulo">H2</button>' +
      '<button class="fbtn" data-fmt="insertUnorderedList" aria-label="Lista com marcadores">' +
      svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>', 18) +
      '</button>' +
      '<button class="fbtn" data-fmt="insertOrderedList" aria-label="Lista numerada">' +
      svg(
        '<path d="M10 6h10M10 12h10M10 18h10M4 4.5h1.5V9M4 9h3M4 14.5c0-.8.7-1.3 1.5-1.3s1.5.5 1.5 1.2c0 1.3-3 2.1-3 3.6h3"/>',
        18
      ) +
      '</button>' +
      '<button class="fbtn" data-fmt="recuo-menos" aria-label="Diminuir recuo da lista">' +
      svg('<path d="M11 6h9M11 12h9M11 18h9M7 9l-3 3 3 3"/>', 18) +
      '</button>' +
      '<button class="fbtn" data-fmt="recuo-mais" aria-label="Aumentar recuo da lista">' +
      svg('<path d="M11 6h9M11 12h9M11 18h9M4 9l3 3-3 3"/>', 18) +
      '</button>' +
      '<button class="fbtn" data-fmt="toggle" aria-label="Lista suspensa (abre e fecha)">' +
      svg('<path d="M4 5l4 3-4 3z" fill="currentColor"/><path d="M11 8h9M8 14h12M8 19h12"/>', 18) +
      '</button>' +
      '<button class="fbtn" data-fmt="quote" aria-label="Citação ou destaque">' +
      svg('<path d="M5 18V9a4 4 0 0 1 4-4M13 18V9a4 4 0 0 1 4-4"/>', 18) +
      '</button>' +
      '<button class="fbtn" data-fmt="divisor" aria-label="Linha divisória">' +
      svg('<path d="M3 12h18"/><path d="M8 6h8M8 18h8" opacity=".45"/>', 18) +
      '</button>' +
      '<button class="fbtn' +
      (p === 'cor' ? ' on' : '') +
      '" data-fmt="painel" data-v="cor" aria-label="Cor do texto">' +
      '<span style="font-weight:800;border-bottom:3px solid #C2417A;line-height:1">A</span>' +
      '</button>' +
      '<button class="fbtn' +
      (p === 'fundo' ? ' on' : '') +
      '" data-fmt="painel" data-v="fundo" aria-label="Marca-texto">' +
      '<span style="background:#FFE066;padding:0 4px;border-radius:3px;color:#1E1B3A">A</span>' +
      '</button>' +
      '<button class="fbtn" data-fmt="code" aria-label="Código no meio do texto">' +
      svg(IC.codigo, 18) +
      '</button>' +
      '<button class="fbtn" data-fmt="virar-codigo" aria-label="Virar bloco de código (com cores)">' +
      svg(
        '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M10 10l-2 2 2 2M14 10l2 2-2 2"/>',
        18
      ) +
      '</button>' +
      '<button class="fbtn" data-fmt="removeFormat" aria-label="Limpar formatação">' +
      svg('<path d="M6 5h12M12 5l-3 14M15 13l5 5M20 13l-5 5"/>', 18) +
      '</button>';
  } else {
    // linha de opções da ferramenta escolhida
    let op = '';
    const f = uiCaderno.ferr;
    if (['caneta', 'lapis', 'pincel', 'forma', 'texto', 'marca'].includes(f)) {
      const ehMarca = f === 'marca';
      const cores = ehMarca
        ? coresComExtras(CORES_MARCA, uiCaderno.coresMarcaExtra)
        : coresComExtras(CORES_TINTA, uiCaderno.coresExtra);
      const atual = ehMarca ? uiCaderno.corMarca : uiCaderno.corCaneta;
      op +=
        cores
          .map(
            (c) =>
              '<button class="cor' +
              (c === atual ? ' on' : '') +
              '" style="background:' +
              c +
              (c.toUpperCase() === '#FFFFFF' ? ';box-shadow:inset 0 0 0 1px #888' : '') +
              '" data-c="cor" data-v="' +
              c +
              '" aria-label="Cor ' +
              c +
              '"></button>'
          )
          .join('') +
        '<label class="cor cor-livre" title="Outra cor" aria-label="Escolher outra cor">' +
        '<input type="color" data-cor-livre value="' +
        esc(atual) +
        '"></label>';
      if (f !== 'texto') {
        const espAtual = ehMarca
          ? uiCaderno.espMarca == null
            ? 2
            : uiCaderno.espMarca
          : uiCaderno.esp;
        op +=
          '<span class="sep"></span>' +
          [0, 1, 2, 3, 4]
            .map(
              (i) =>
                '<button class="fbtn esp' +
                (espAtual === i ? ' on' : '') +
                '" data-c="esp" data-v="' +
                i +
                '" aria-label="Espessura ' +
                (i + 1) +
                '"><span style="width:' +
                (3 + i * 3) +
                'px;height:' +
                (3 + i * 3) +
                'px"></span></button>'
            )
            .join('');
      }
      if (f === 'forma') {
        op +=
          '<span class="sep"></span>' +
          FORMAS.map(
            (x) =>
              '<button class="fbtn' +
              ((uiCaderno.forma || 'linha') === x[0] ? ' on' : '') +
              '" data-c="forma" data-v="' +
              x[0] +
              '" aria-label="' +
              x[1] +
              '" title="' +
              x[1] +
              '">' +
              svg(
                {
                  linha: '<path d="M5 19L19 5"/>',
                  seta: '<path d="M5 19L19 5M11 5h8v8"/>',
                  ret: '<rect x="4" y="6" width="16" height="12" rx="1.5"/>',
                  elipse: '<circle cx="12" cy="12" r="8"/>',
                  balao: '<rect x="3" y="7" width="18" height="10" rx="5"/>'
                }[x[0]],
                18
              ) +
              '</button>'
          ).join('') +
          '<button class="fbtn' +
          (uiCaderno.formaCheia ? ' on' : '') +
          '" data-c="forma-cheia" aria-label="Preencher a forma" title="Preencher">' +
          svg(
            '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" fill-opacity=".35"/>',
            18
          ) +
          '</button>';
      }
      if (['caneta', 'lapis', 'pincel', 'marca'].includes(f))
        op +=
          '<span class="sep"></span><button class="fbtn chip-txt' +
          (uiCaderno.autoForma !== false ? ' on' : '') +
          '" data-c="auto-forma" title="Desenhe uma forma e segure a caneta parada no fim: ela vira uma forma perfeita">Forma auto</button>';
    } else if (f === 'borracha') {
      op +=
        '<span class="tiny" style="opacity:.75">Tamanho</span>' +
        [0, 1, 2]
          .map(
            (i) =>
              '<button class="fbtn esp' +
              ((uiCaderno.espBorr == null ? 1 : uiCaderno.espBorr) === i ? ' on' : '') +
              '" data-c="esp-borr" data-v="' +
              i +
              '" aria-label="Borracha ' +
              ['pequena', 'média', 'grande'][i] +
              '"><span style="width:' +
              (5 + i * 5) +
              'px;height:' +
              (5 + i * 5) +
              'px"></span></button>'
          )
          .join('') +
        '<span class="sep"></span><button class="fbtn chip-txt' +
        (!uiCaderno.borrParcial ? ' on' : '') +
        '" data-c="borr-modo" data-v="0">Traço inteiro</button><button class="fbtn chip-txt' +
        (uiCaderno.borrParcial ? ' on' : '') +
        '" data-c="borr-modo" data-v="1">Só onde passar</button>';
    } else if (f === 'adesivo') {
      const sel = uiCaderno.adesSel || { k: 'emoji', e: uiCaderno.emoji };
      op +=
        EMOJIS_ADESIVO.map(
          (e) =>
            '<button class="fbtn emo' +
            (sel.k === 'emoji' && sel.e === e ? ' on' : '') +
            '" data-c="ades-emoji" data-v="' +
            e +
            '" aria-label="Adesivo ' +
            e +
            '">' +
            e +
            '</button>'
        ).join('') +
        '<button class="fbtn chip-txt" data-c="escolher-adesivo">Outro emoji</button>' +
        '<span class="sep"></span>' +
        ETIQUETAS.map(
          (x, i) =>
            '<button class="etq' +
            (sel.k === 'etq' && sel.txt === x[0] ? ' on' : '') +
            '" style="background:' +
            x[1] +
            ';color:' +
            x[2] +
            '" data-c="ades-etq" data-v="' +
            i +
            '">' +
            esc(x[0]) +
            '</button>'
        ).join('') +
        '<span class="sep"></span>' +
        ['P', 'M', 'G']
          .map(
            (n, i) =>
              '<button class="fbtn' +
              ((uiCaderno.adesTam == null ? 1 : uiCaderno.adesTam) === i ? ' on' : '') +
              '" data-c="ades-tam" data-v="' +
              i +
              '" aria-label="Tamanho ' +
              n +
              '">' +
              n +
              '</button>'
          )
          .join('');
    } else if (f === 'laco') {
      op +=
        '<button class="fbtn chip-txt' +
        (uiCaderno.lacoModo !== 'ret' ? ' on' : '') +
        '" data-c="laco-modo" data-v="livre">' +
        svg(icFerr('laco'), 16) +
        ' Livre</button><button class="fbtn chip-txt' +
        (uiCaderno.lacoModo === 'ret' ? ' on' : '') +
        '" data-c="laco-modo" data-v="ret">' +
        svg('<rect x="4" y="5" width="16" height="14" rx="1" stroke-dasharray="3 2.5"/>', 16) +
        ' Retângulo</button>' +
        '<span class="tiny" style="opacity:.85;padding:0 6px;white-space:nowrap">Arraste a seleção para mover · puxe a bolinha do canto para mudar o tamanho</span>';
    }
    if (op) topo = '<div class="pg-opcoes">' + op + '</div>';
    FERRAMENTAS.forEach((x) => {
      const sel = uiCaderno.adesSel || { k: 'emoji', e: uiCaderno.emoji };
      const conteudo =
        x[0] === 'adesivo'
          ? '<span style="font-size:18px">' +
            (sel.k === 'etq' ? '🏷️' : esc(sel.e || uiCaderno.emoji)) +
            '</span>'
          : svgFerr(x[0]);
      h +=
        '<button class="fbtn' +
        (uiCaderno.ferr === x[0] ? ' on' : '') +
        '" data-c="ferr" data-v="' +
        x[0] +
        '" aria-label="' +
        x[1] +
        '" title="' +
        x[1] +
        '" aria-pressed="' +
        (uiCaderno.ferr === x[0]) +
        '">' +
        conteudo +
        '</button>';
    });
    h +=
      '<span class="sep"></span><button class="fbtn" data-c="desfazer" aria-label="Desfazer">' +
      svg(IC.desfazer, 18) +
      '</button><button class="fbtn" data-c="refazer" aria-label="Refazer">' +
      svg(IC.refazer, 18) +
      '</button>' +
      '<button class="fbtn' +
      (uiCaderno.soCaneta ? ' on' : '') +
      '" data-c="so-caneta" aria-label="Só a caneta escreve (o dedo rola a página)" title="Só a caneta escreve">' +
      svg(IC.mao, 18) +
      '</button>';
  }
  if (editando && editando.blocos.some((b) => b.t === 'folha')) {
    h +=
      '<span class="sep"></span>' +
      '<button class="fbtn" data-c="zoom" data-v="-1" aria-label="Diminuir zoom">−</button>' +
      '<button class="fbtn zoom-txt" data-c="zoom" data-v="0" aria-label="Voltar o zoom para 100%" id="zoom-txt">' +
      Math.round(uiCaderno.zoom * 100) +
      '%</button><button class="fbtn" data-c="zoom" data-v="1" aria-label="Aumentar zoom">+</button>';
  }
  h +=
    '<span class="spacer"></span><button class="btn peq amarelo" data-c="inserir">+ Inserir</button>';
  return (
    '<div class="pg-barra" id="pg-barra">' + topo + '<div class="pg-linha">' + h + '</div></div>'
  );
}

// botão de opções (três pontinhos) de um bloco
function menuBloco(b) {
  return (
    '<button class="bloco-menu" data-c="menu-bloco" data-id="' +
    b.id +
    '" aria-label="Opções do bloco">' +
    svg(IC.menu, 18) +
    '</button>'
  );
}

// HTML de um bloco, conforme o tipo (texto, folha, imagem, código, tabela...)
function blocoHTML(b, i, p) {
  let h = '<div class="blk blk-' + b.t + '" data-bloco="' + b.id + '">' + menuBloco(b);
  if (b.t === 'texto') {
    h +=
      '<div class="txt" contenteditable="true" data-txt="' +
      b.id +
      '" data-placeholder="Escreva aqui…">' +
      limparHTML(b.html) +
      '</div>';
  } else if (b.t === 'mapa') {
    h += mapaHTML(b);
  } else if (b.t === 'folha') {
    h +=
      '<div class="folha-wrap" data-wrap="' +
      b.id +
      '"><div class="folha" data-folha="' +
      b.id +
      '" style="aspect-ratio:1/' +
      (b.prop || 1.414) +
      ';width:' +
      uiCaderno.zoom * 100 +
      '%"><canvas class="fundo"></canvas><canvas class="tinta"></canvas>' +
      (b.fundo
        ? '<span class="pdf-carregando"><span class="giro" aria-hidden="true"></span> Carregando PDF…</span>'
        : '') +
      '</div></div>';
    if (b.fundo)
      h +=
        '<div class="tiny muted" style="text-align:right;padding-top:4px">' +
        esc(b.fundo.nome || 'PDF') +
        ' · página ' +
        b.fundo.pagina +
        '</div>';
  } else if (b.t === 'imagem') {
    h +=
      '<figure><img data-arq-img="' +
      esc(b.arquivoId) +
      '" alt="' +
      esc(b.legenda || 'Imagem') +
      '"><figcaption><input data-campo="legenda" data-id="' +
      b.id +
      '" value="' +
      esc(b.legenda || '') +
      '" placeholder="Legenda (opcional)" aria-label="Legenda"></figcaption></figure>';
  } else if (b.t === 'arquivo') {
    h +=
      '<div class="anexo"><span class="ic-quad" style="background:#ECE9FF;color:#3B2FA8">' +
      svg(IC.arquivo, 20) +
      '</span><span style="flex:1;min-width:0">' +
      '<span class="bold" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
      esc(b.nome) +
      '</span><span class="small muted">' +
      tamanhoTxt(b.tamanho || 0) +
      '</span></span><button class="btn peq claro" data-c="abrir-arquivo" data-id="' +
      b.id +
      '">Abrir</button></div>';
  } else if (b.t === 'audio') {
    h +=
      '<div class="anexo" style="flex-wrap:wrap">' +
      '<span class="ic-quad" style="background:#DDF3EC;color:#0E6B55">' +
      svg(IC.audio, 20) +
      '</span><span class="bold" style="flex:1">' +
      esc(b.nome || 'Áudio') +
      '</span><audio controls preload="metadata" data-arq-audio="' +
      esc(b.arquivoId) +
      '" style="width:100%"></audio></div>';
  } else if (b.t === 'link') {
    const url = /^https?:\/\//i.test(b.url || '') ? b.url : '';
    h +=
      '<div class="anexo"><span class="ic-quad" style="background:#E2EEFA;color:#1F4F86">' +
      svg(IC.link, 20) +
      '</span><span style="flex:1;min-width:0">' +
      (url
        ? '<a href="' +
          esc(url) +
          '" target="_blank" rel="noopener noreferrer" class="bold" style="color:var(--roxo-link);display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
          esc(b.titulo || url) +
          '</a>' +
          '<span class="small muted" style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
          esc(url) +
          '</span>'
        : '<span class="muted">Link inválido</span>') +
      '</span></div>';
  } else if (b.t === 'checklist') {
    h +=
      (b.itens || [])
        .map(
          (it, j) =>
            '<div class="ck-item"><span class="ck"><input type="checkbox" class="check" data-ck="' +
            b.id +
            '" data-i="' +
            j +
            '" ' +
            (it.ok ? 'checked' : '') +
            ' aria-label="Concluído">' +
            CK_SVG +
            '</span><input class="ck-txt' +
            (it.ok ? ' feito' : '') +
            '" data-campo="ck" data-id="' +
            b.id +
            '" data-i="' +
            j +
            '" value="' +
            esc(it.t) +
            '" placeholder="Item"><button class="icon-btn mini" data-c="ck-del" data-id="' +
            b.id +
            '" data-i="' +
            j +
            '" aria-label="Remover item">' +
            svg(I.x, 14) +
            '</button></div>'
        )
        .join('') +
      '<button class="link small" data-c="ck-add" data-id="' +
      b.id +
      '">+ Item</button>';
  } else if (b.t === 'tabela') {
    const L = b.linhas || [
      ['', ''],
      ['', '']
    ];
    h +=
      '<div class="scroll"><table class="tab"><tbody>' +
      L.map(
        (lin, r) =>
          '<tr>' +
          lin
            .map(
              (cel, c) =>
                '<td contenteditable="true" data-tb="' +
                b.id +
                '" data-r="' +
                r +
                '" data-col="' +
                c +
                '">' +
                esc(cel) +
                '</td>'
            )
            .join('') +
          '</tr>'
      ).join('') +
      '</tbody></table></div>' +
      '<div class="row" style="gap:12px"><button class="link small" data-c="tb-linha" data-id="' +
      b.id +
      '">+ Linha</button><button class="link small" data-c="tb-coluna" data-id="' +
      b.id +
      '">+ Coluna</button><button class="link small" data-c="tb-menos-linha" data-id="' +
      b.id +
      '">− Linha</button><button class="link small" data-c="tb-menos-coluna" data-id="' +
      b.id +
      '">− Coluna</button></div>';
  } else if (b.t === 'flashcards') {
    const cards = b.cards || [];
    h +=
      '<div class="row between"><span class="bold">' +
      svg(IC.flash, 18) +
      ' Flashcards</span><button class="btn peq amarelo" data-c="revisar" data-id="' +
      b.id +
      '" ' +
      (cards.filter(cartaoValido).length ? '' : 'disabled') +
      '>Revisar (' +
      cards.filter(cartaoValido).length +
      ')</button></div>' +
      '<label class="row tiny muted" style="gap:6px;margin-top:2px">' +
      '<span class="ck peq">' +
      '<input type="checkbox" class="check" data-fc-codigo="' +
      b.id +
      '" ' +
      (b.codigo ? 'checked' : '') +
      '>' +
      CK_SVG +
      '</span>Cards com código</label>' +
      cards
        .map(
          (c, j) =>
            '<div class="fc-item' +
            (b.codigo ? ' fc-cod' : '') +
            '">' +
            ladoCartao(b, c, j, 'f') +
            ladoCartao(b, c, j, 'v') +
            '<button class="icon-btn mini" data-c="fc-del" data-id="' +
            b.id +
            '" data-i="' +
            j +
            '" aria-label="Remover card">' +
            svg(I.x, 14) +
            '</button></div>'
        )
        .join('') +
      '<button class="link small" data-c="fc-add" data-id="' +
      b.id +
      '">+ Card</button>';
  } else if (b.t === 'codigo') {
    h += editorCodigo(b, true);
  } else if (b.t === 'desafio') {
    h +=
      '<div class="row" style="gap:8px"><span class="bold">' +
      svg(IC.desafio, 18) +
      ' Desafio</span>' +
      (b.resolvido
        ? '<span class="pill verde" style="padding:2px 8px;font-size:12px">resolvido</span>'
        : '') +
      '</div>' +
      '<textarea class="dsf-enun" data-campo="dsf-enun" data-id="' +
      b.id +
      '" rows="2" placeholder="Enunciado. Ex.: escreva um código que mostre os números de 1 a 5">' +
      esc(b.enunciado || '') +
      '</textarea>' +
      editorCodigo(b, false) +
      '<label class="campo" style="margin-top:8px">Saída esperada<textarea class="dsf-esp" data-campo="dsf-esp" data-id="' +
      b.id +
      '" rows="3" spellcheck="false" placeholder="O que o código deve mostrar na tela">' +
      esc(b.esperado || '') +
      '</textarea></label>' +
      '<div class="row" style="margin-top:8px;flex-wrap:wrap">' +
      '<button class="btn peq amarelo" data-c="dsf-conferir" data-id="' +
      b.id +
      '">' +
      svg(IC.rodar, 14) +
      'Conferir</button>' +
      '<span class="tiny muted">Python ou JavaScript · +10 XP na primeira vez do dia</span>' +
      '</div>' +
      (b.resultado
        ? '<div class="' +
          (b.resultado.ok ? 'aviso' : 'erro') +
          '" style="margin-top:8px;display:block"><b>' +
          (b.resultado.ok ? 'Certinho!' : 'Ainda não.') +
          '</b>' +
          (b.resultado.ok
            ? ''
            : '<div class="dsf-dif"><span class="tiny bold">Esperado</span><pre>' +
              esc(b.esperado || '') +
              '</pre><span class="tiny bold">Seu código mostrou</span><pre>' +
              esc(b.resultado.saida || '(nada)') +
              '</pre></div>') +
          '</div>'
        : '');
  } else if (b.t === 'quiz') {
    const qs = b.perguntas || [];
    h +=
      '<div class="row between"><input class="quiz-titulo" data-campo="quiz-titulo" data-id="' +
      b.id +
      '" value="' +
      esc(b.titulo || '') +
      '" placeholder="Nome do questionário"><button class="btn peq amarelo" data-c="treinar" data-id="' +
      b.id +
      '" ' +
      (qs.some(quizValida) ? '' : 'disabled') +
      '>Treinar</button></div>';
    qs.forEach((q, j) => {
      h +=
        '<div class="qz-item"><div class="row"><span class="bold small">' +
        (j + 1) +
        '.</span><input data-campo="qz-p" data-id="' +
        b.id +
        '" data-i="' +
        j +
        '" value="' +
        esc(q.p) +
        '" placeholder="Pergunta"><button class="icon-btn mini" data-c="qz-del" data-id="' +
        b.id +
        '" data-i="' +
        j +
        '" aria-label="Remover pergunta">' +
        svg(I.x, 14) +
        '</button></div>' +
        q.opcoes
          .map(
            (o, k) =>
              '<label class="qz-op"><input type="radio" name="qz-' +
              b.id +
              '-' +
              j +
              '" data-qz-certa="' +
              b.id +
              '" data-i="' +
              j +
              '" data-k="' +
              k +
              '" ' +
              (q.certa === k ? 'checked' : '') +
              ' aria-label="Marcar como certa"><input data-campo="qz-o" data-id="' +
              b.id +
              '" data-i="' +
              j +
              '" data-k="' +
              k +
              '" value="' +
              esc(o) +
              '" placeholder="Opção ' +
              'ABCD'[k] +
              '"></label>'
          )
          .join('') +
        '<div class="tiny muted">Marque a bolinha da resposta certa.</div></div>';
    });
    h += '<button class="link small" data-c="qz-add" data-id="' + b.id + '">+ Pergunta</button>';
    if (b.melhor != null)
      h +=
        '<div class="tiny muted">Melhor resultado: ' +
        b.melhor +
        ' de ' +
        qs.filter(quizValida).length +
        '</div>';
  }
  h += '</div>';
  return h;
}
// a pergunta do questionário está completa? (texto, 2 opções e a certa preenchida)
const quizValida = (q) =>
  q.p.trim() &&
  q.opcoes.filter((o) => o.trim()).length >= 2 &&
  q.opcoes[q.certa] &&
  q.opcoes[q.certa].trim();

// acha um bloco da página aberta pelo id
function acharBloco(id) {
  return editando ? editando.blocos.find((b) => b.id === id) : null;
}

// copia o que está escrito na tela para os blocos da página
function lerTextosAbertos() {
  if (!editando) return;
  $$('[data-txt]').forEach((el) => {
    const b = acharBloco(el.dataset.txt);
    if (b) b.html = limparHTML(el.innerHTML);
  });
  $$('[data-tb]').forEach((el) => {
    const b = acharBloco(el.dataset.tb);
    if (b && b.linhas[el.dataset.r]) b.linhas[el.dataset.r][el.dataset.col] = el.textContent;
  });
  $$('[data-code]').forEach((el) => {
    const b = acharBloco(el.dataset.code);
    if (b) b.codigo = el.value;
  });
  const t = $('[data-pg-titulo]');
  if (t) editando.titulo = t.value;
}

// redesenha a página sem perder a posição da rolagem
function rerenderPagina() {
  if (!editando) return;
  gravarAgora();
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
}

// põe blocos novos logo depois do bloco onde a pessoa está
function inserirBlocos(novos) {
  const p = editando;
  if (!p) return;
  lerTextosAbertos();
  let idx = p.blocos.findIndex((b) => b.id === uiCaderno.blocoAtual);
  if (idx < 0) idx = p.blocos.length - 1;
  p.blocos.splice(idx + 1, 0, ...novos);
  uiCaderno.blocoAtual = novos[novos.length - 1].id;
  gravarPagina(p);
  fecharModal();
  rerenderPagina();
  setTimeout(() => {
    const el = document.querySelector('[data-bloco="' + novos[0].id + '"]');
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const t =
      el &&
      el.querySelector(
        '[contenteditable], input:not([type=checkbox]):not([type=radio]):not([type=file])'
      );
    if (t && novos[0].t !== 'folha') t.focus();
  }, 60);
}

// um lado do cartão no editor (lado 'f' = frente, 'v' = verso): o campo de texto e a imagem.
// 1.13: cada lado pode ter uma imagem (c.fImg e c.vImg guardam o id do arquivo)
function ladoCartao(b, c, j, lado) {
  const attrs = 'data-id="' + b.id + '" data-i="' + j + '"';
  const valor = lado === 'f' ? c.f : c.v;
  const ph =
    lado === 'f'
      ? b.codigo
        ? 'Frente (ex.: um trecho de código)'
        : 'Frente (pergunta)'
      : b.codigo
        ? 'Verso (o que ele faz)'
        : 'Verso (resposta)';
  const campo = b.codigo
    ? '<textarea data-campo="fc-' +
      lado +
      '" ' +
      attrs +
      ' rows="3" spellcheck="false" placeholder="' +
      ph +
      '">' +
      esc(valor) +
      '</textarea>'
    : '<input data-campo="fc-' +
      lado +
      '" ' +
      attrs +
      ' value="' +
      esc(valor) +
      '" placeholder="' +
      ph +
      '">';
  const img = c[lado + 'Img'];
  const nome = lado === 'f' ? 'frente' : 'verso';
  return (
    '<div class="fc-lado">' +
    campo +
    (img
      ? '<span class="fc-mini"><img class="fc-img" data-arq-img="' +
        esc(img) +
        '" alt="Imagem da ' +
        nome +
        '"><button class="icon-btn mini" data-c="fc-img-tirar" ' +
        attrs +
        ' data-lado="' +
        lado +
        '" aria-label="Tirar a imagem da ' +
        nome +
        '">' +
        svg(I.x, 12) +
        '</button></span>'
      : '<label class="fc-add-img" aria-label="Pôr uma imagem na ' +
        nome +
        '">' +
        svg(IC.imagem, 14) +
        '<span>Imagem</span><input type="file" accept="image/*" class="sr-only" data-carq="fc-img" ' +
        attrs +
        ' data-lado="' +
        lado +
        '"></label>') +
    '</div>'
  );
}

// ---------- Depois de desenhar a tela: imagens, áudios e folhas ----------
async function depoisDeRender() {
  hidratarCapas();
  const bb = $('[data-cbusca]');
  if (bb) bb.addEventListener('input', () => filtrarBusca(bb.value));
  for (const img of $$('[data-arq-img]')) {
    const u = await urlDe(img.dataset.arqImg);
    if (u) img.src = u;
    else img.alt = 'Imagem indisponível sem internet';
  }
  for (const au of $$('[data-arq-audio]')) {
    const u = await urlDe(au.dataset.arqAudio);
    if (u) au.src = u;
  }
  montarFolhas();
  montarCodigos();
  vpMontar();
  centralizarMapas();
  ajustarCoresTela();
  montarBotaoMais();
  $$('.dsf-enun').forEach((t) => {
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + 'px';
  });
}
// põe o cursor no último campo que combina com o seletor
function focarUltimo(sel) {
  setTimeout(() => {
    const l = $$(sel);
    if (l.length) l[l.length - 1].focus();
  }, 30);
}

// redesenha só a barra de ferramentas
function trocarBarra() {
  const b = $('#pg-barra');
  if (!b) return;
  const novo = document.createElement('div');
  novo.innerHTML = barraHTML();
  b.replaceWith(novo.firstChild);
  marcarBarra();
}

// ações dos botões desta parte
Object.assign(acoesCaderno, {
  'nova-pagina': (el) => {
    const tipo = el.dataset.tipo;
    const blocos =
      tipo === 'folha'
        ? [{ id: uid(), t: 'folha', modelo: 'pautada', prop: 1.414, tracos: [], adesivos: [] }]
        : [{ id: uid(), t: 'texto', html: '' }];
    if (tipo === 'folha') {
      uiCaderno.modo = 'escrever';
      guardarUi();
    } else {
      uiCaderno.modo = 'digitar';
      guardarUi();
    }
    const p = novaPagina(el.dataset.id, '', blocos);
    ir('pagina-' + p.id);
  },
  'mover-pagina': (el) => {
    const p = paginas.get(el.dataset.id);
    if (!p) return;
    const lista = paginasDe(p.cadernoId);
    const i = lista.indexOf(p),
      j = i + Number(el.dataset.d);
    if (j < 0 || j >= lista.length) return;
    const outro = lista[j];
    const o = p.ordem;
    p.ordem = outro.ordem;
    outro.ordem = o;
    if (p.ordem === outro.ordem) p.ordem += Number(el.dataset.d) * 0.5;
    gravarPagina(p);
    gravarPagina(outro);
    render();
  },
  'apagar-pagina': async (el) => {
    const p = paginas.get(el.dataset.id);
    if (!p) return;
    if (
      !(await confirmar('Apagar a página "' + (p.titulo || 'Sem título') + '"?', 'Apagar página'))
    )
      return;
    p.apagado = true;
    gravarPagina(p);
    render();
  },
  'modo': (el) => {
    lerTextosAbertos();
    uiCaderno.modo = el.dataset.v;
    guardarUi();
    if (
      uiCaderno.modo === 'escrever' &&
      editando &&
      !editando.blocos.some((b) => b.t === 'folha')
    ) {
      inserirBlocos([
        { id: uid(), t: 'folha', modelo: 'pautada', prop: 1.414, tracos: [], adesivos: [] }
      ]);
      return;
    }
    rerenderPagina();
  },
  'desfazer': () => {
    const op = desfazer.pop();
    if (op) {
      aplicarOp(op, true);
      refazer.push(op);
    }
  },
  'refazer': () => {
    const op = refazer.pop();
    if (op) {
      aplicarOp(op, false);
      desfazer.push(op);
    }
  },
  'menu-bloco': (el) => {
    const id = el.dataset.id;
    abrirModal(
      topoJanela('Bloco') +
        '<button class="btn bloco claro" data-c="bloco-mover" data-id="' +
        id +
        '" data-d="-1">' +
        svg(IC.cima, 18) +
        'Mover para cima</button><button class="btn bloco claro" data-c="bloco-mover" data-id="' +
        id +
        '" data-d="1">' +
        svg(IC.baixo, 18) +
        'Mover para baixo</button>' +
        (acharBloco(id) && acharBloco(id).t === 'folha' && !acharBloco(id).fundo
          ? '<div class="campo">Modelo da folha<div class="seg" style="grid-auto-flow:column">' +
            MODELOS.map(
              (m) =>
                '<button class="' +
                (acharBloco(id).modelo === m[0] ? 'on' : '') +
                '" data-c="bloco-modelo" data-id="' +
                id +
                '" data-v="' +
                m[0] +
                '">' +
                m[1] +
                '</button>'
            ).join('') +
            '</div></div>' +
            '<div class="campo">Cor do papel<div class="papeis">' +
            PAPEIS.map(
              (x) =>
                '<button class="papel' +
                ((acharBloco(id).papel || 'branco') === x[0] ? ' on' : '') +
                '" style="background:' +
                x[2] +
                '" data-c="bloco-papel" data-id="' +
                id +
                '" data-v="' +
                x[0] +
                '" aria-label="' +
                x[1] +
                '"><span>' +
                x[1] +
                '</span></button>'
            ).join('') +
            '</div></div>'
          : '') +
        '<button class="btn bloco perigo" data-c="bloco-apagar" data-id="' +
        id +
        '">' +
        svg(IC.lixo, 18) +
        'Apagar bloco</button>'
    );
  },
  'bloco-mover': (el) => {
    const p = editando;
    if (!p) return;
    lerTextosAbertos();
    const i = p.blocos.findIndex((b) => b.id === el.dataset.id),
      j = i + Number(el.dataset.d);
    if (i < 0 || j < 0 || j >= p.blocos.length) {
      fecharModal();
      return;
    }
    const t = p.blocos[i];
    p.blocos[i] = p.blocos[j];
    p.blocos[j] = t;
    gravarPagina(p);
    fecharModal();
    rerenderPagina();
  },
  'bloco-modelo': (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    b.modelo = el.dataset.v;
    gravarPagina(editando);
    fecharModal();
    rerenderPagina();
  },
  'bloco-apagar': async (el) => {
    const id = el.dataset.id;
    if (!(await confirmar('Apagar este bloco?', 'Apagar'))) return;
    const p = editando;
    if (!p) return;
    lerTextosAbertos();
    p.blocos = p.blocos.filter((b) => b.id !== id);
    if (!p.blocos.length) p.blocos.push({ id: uid(), t: 'texto', html: '' });
    gravarPagina(p);
    rerenderPagina();
  },
  'abrir-arquivo': async (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    const u = await urlDe(b.arquivoId);
    if (!u) {
      toast('Arquivo indisponível sem internet');
      return;
    }
    const a = document.createElement('a');
    a.href = u;
    a.target = '_blank';
    a.rel = 'noopener';
    if (!/^(application\/pdf|image\/|audio\/|video\/|text\/)/.test(b.tipo || ''))
      a.download = b.nome || 'arquivo';
    document.body.appendChild(a);
    a.click();
    a.remove();
  },
  'ck-add': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    b.itens.push({ t: '', ok: false });
    gravarPagina(editando);
    rerenderPagina();
    focarUltimo('[data-campo="ck"][data-id="' + b.id + '"]');
  },
  'ck-del': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    b.itens.splice(Number(el.dataset.i), 1);
    gravarPagina(editando);
    rerenderPagina();
  },
  'tb-linha': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    b.linhas.push(new Array(b.linhas[0] ? b.linhas[0].length : 2).fill(''));
    gravarPagina(editando);
    rerenderPagina();
  },
  'tb-coluna': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    if (b.linhas[0] && b.linhas[0].length >= 8) return;
    b.linhas.forEach((l) => l.push(''));
    gravarPagina(editando);
    rerenderPagina();
  },
  'tb-menos-linha': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    if (b.linhas.length > 1) b.linhas.pop();
    gravarPagina(editando);
    rerenderPagina();
  },
  'tb-menos-coluna': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    if (b.linhas[0] && b.linhas[0].length > 1) b.linhas.forEach((l) => l.pop());
    gravarPagina(editando);
    rerenderPagina();
  }
});
