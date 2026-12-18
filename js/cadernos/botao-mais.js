'use strict';
// =====================================================================
// cadernos/botao-mais.js: o botão + das páginas de caderno (1.14). Fica no canto de baixo à
// direita, acima da barra de ferramentas, e abre um leque para cima e para a esquerda com
// Estudar, Tarefa, Assunto, Prazo e Mais. Some enquanto a pessoa digita ou escreve à mão.
// Baseado em Uiverse.io, por kennyotsu-monochromia (menu radial), no estilo "relevo suave"
// nas cores do app.
// =====================================================================

// os 5 botões do leque, na ordem do arco (de cima para a esquerda)
const PM_ITENS = [
  ['estudar', 'Estudar', '<path d="M7 4l13 8-13 8z"/>'],
  ['tarefa', 'Tarefa', '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>'],
  ['assunto', 'Assunto', '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>'],
  ['prazo', 'Prazo', '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 11h16M12 14v3"/>'],
  ['mais', 'Mais', '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>']
];
let pmAberto = false;

// o HTML do botão (vai junto com a página; começa sempre fechado)
function htmlBotaoMais(p) {
  pmAberto = false;
  return (
    '<div class="pm" id="pm" data-id="' +
    p.id +
    '">' +
    '<div class="pm-fundo" data-c="pm-fechar" aria-hidden="true"></div>' +
    '<div class="pm-leque" id="pm-leque">' +
    PM_ITENS.map(
      (x, i) =>
        '<button type="button" class="pm-sub" style="--i:' +
        i +
        '" data-c="pm-acao" data-v="' +
        x[0] +
        '" data-id="' +
        p.id +
        '" tabindex="-1" aria-label="' +
        x[1] +
        '">' +
        svg(x[2], 20) +
        '<span class="pm-rot" aria-hidden="true">' +
        x[1] +
        '</span></button>'
    ).join('') +
    '</div>' +
    '<button type="button" class="pm-btn" data-c="pm-abrir" aria-expanded="false" aria-controls="pm-leque" aria-label="Opções da página">' +
    svg('<path d="M12 5v14M5 12h14"/>', 26) +
    '</button></div>'
  );
}

// abre ou fecha o leque (sem redesenhar a página)
function pmMostrar(abrir) {
  const pm = $('#pm');
  if (!pm) return;
  pmAberto = !!abrir;
  pm.classList.toggle('aberto', pmAberto);
  const b = pm.querySelector('.pm-btn');
  b.setAttribute('aria-expanded', String(pmAberto));
  b.setAttribute('aria-label', pmAberto ? 'Fechar as opções da página' : 'Opções da página');
  pm.querySelectorAll('.pm-sub').forEach((s) => (s.tabIndex = pmAberto ? 0 : -1));
  if (pmAberto) setTimeout(() => pm.querySelector('.pm-sub') && pm.querySelector('.pm-sub').focus({ preventScroll: true }), 60);
}

// a barra de ferramentas muda de altura (uma ou duas linhas, digitar ou escrever): o botão
// fica sempre logo acima dela
let pmObs = null;
function pmAcompanharBarra() {
  const barra = $('#pg-barra');
  if (pmObs) pmObs.disconnect();
  if (!barra || !window.ResizeObserver) return;
  pmObs = new ResizeObserver(() => {
    document.documentElement.style.setProperty('--pgb-h', barra.offsetHeight + 'px');
  });
  pmObs.observe(barra);
}

// esconde enquanto digita (algum campo da página com o cursor) ou escreve à mão
let pmTimer = null;
const pmCampo = (el) =>
  el &&
  el.closest &&
  el.closest('#pg-blocos, .pg-topo') &&
  (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
function pmEsconder(sim) {
  const pm = $('#pm');
  if (!pm) return;
  clearTimeout(pmTimer);
  if (sim) {
    if (pmAberto) pmMostrar(false);
    pm.classList.add('oculto');
  } else
    pmTimer = setTimeout(() => {
      if (!pmCampo(document.activeElement) && !pmRiscando) pm.classList.remove('oculto');
    }, 250);
}
let pmRiscando = false;
document.addEventListener('focusin', (e) => {
  if (pmCampo(e.target)) pmEsconder(true);
});
document.addEventListener('focusout', (e) => {
  if (pmCampo(e.target)) pmEsconder(false);
});
document.addEventListener(
  'pointerdown',
  (e) => {
    if (e.target.closest && e.target.closest('.folha')) {
      pmRiscando = true;
      pmEsconder(true);
    }
  },
  true
);
['pointerup', 'pointercancel'].forEach((tipo) =>
  document.addEventListener(
    tipo,
    () => {
      if (!pmRiscando) return;
      pmRiscando = false;
      clearTimeout(pmTimer);
      // espera um pouco: quem escreve à mão levanta a caneta entre as letras
      pmTimer = setTimeout(() => pmEsconder(false), 900);
    },
    true
  )
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pmAberto) {
    pmMostrar(false);
    const b = $('#pm .pm-btn');
    if (b) b.focus();
  }
});

// chamado depois que a página é desenhada
function montarBotaoMais() {
  pmAberto = false;
  if (!$('#pm')) return;
  pmAcompanharBarra();
  if (pmCampo(document.activeElement)) $('#pm').classList.add('oculto');
}

// ---------- as ações do leque ----------
// estudar o assunto da página (sem assunto: escolhe um primeiro e já começa)
function pmEstudar(p) {
  const info = assuntoDaPagina(p);
  if (!info) {
    modalAssuntoPagina(p.id, 'estudar');
    return;
  }
  acoes.play({ dataset: { id: info.assunto.id } });
}

// nova tarefa ligada à página: texto e data (no calendário)
function modalTarefaPagina(p) {
  cdtNovo('pg-tarefa', diaKey(), { prefixo: 'Criar para ' });
  const info = assuntoDaPagina(p);
  abrirModal(
    topoJanela('Nova tarefa') +
      '<div class="small muted pz-da-pagina">' +
      svg(I.documento, 14) +
      ' Ligada à página <b>' +
      esc(p.titulo || 'Sem título') +
      '</b>' +
      (info ? ' · ' + esc(info.assunto.nome) : '') +
      '</div>' +
      '<form class="col" data-form="tarefa-pagina" data-id="' +
      p.id +
      '" autocomplete="off">' +
      '<label class="campo">O que fazer<input name="texto" maxlength="200" required placeholder="Revisar esta página, fazer os exercícios…" value="' +
      esc(p.titulo ? 'Revisar: ' + p.titulo : '') +
      '"></label>' +
      cdtValor('pg-tarefa', 'data') +
      cdtPainel('pg-tarefa') +
      '<button class="btn bloco" type="submit" data-cdt-rotulo="pg-tarefa">Criar para hoje</button></form>'
  );
}
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!f.dataset || f.dataset.form !== 'tarefa-pagina') return;
  e.preventDefault();
  const p = paginas.get(f.dataset.id);
  const fd = new FormData(f);
  const texto = String(fd.get('texto') || '').trim();
  const k = String(fd.get('data') || '');
  if (!p || !texto || !ehData(k)) {
    toast(texto ? 'Escolha uma data' : 'Escreva a tarefa');
    return;
  }
  S.tarefas.push({
    id: uid(),
    texto: texto.slice(0, 200),
    data: k,
    feita: false,
    assuntoId: p.assuntoId && acharAssunto(p.assuntoId) ? p.assuntoId : '',
    paginaId: p.id,
    estMin: 0,
    atualizadoEm: Date.now()
  });
  salvar();
  fecharModal();
  toast('Tarefa criada para ' + cdtNome(k));
});

// nova prova ou prazo ligado à página (categoria do assunto ou do caderno)
function pmPrazo(p) {
  const info = assuntoDaPagina(p);
  const cad = acharCaderno(p.cadernoId);
  modalPrazo(null, null, {
    paginaId: p.id,
    categoriaId: info ? info.cat.id : (cad && cad.categoriaId) || ''
  });
}

// ícones do "Mais"
const PM_IC = {
  revisar: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>',
  mover: '<path d="M3 7h7l2 2h9v10H3zM12 14h6M15 11l3 3-3 3"/>',
  duplicar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 4H6a2 2 0 0 0-2 2v10"/>',
  lixo: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'
};
// a janela "Mais": lembrar de revisar, fixar, mover, duplicar e apagar
function modalMaisPagina(p) {
  const item = (acao, icone, titulo, sub, extra) =>
    '<button type="button" class="pm-op' +
    (extra || '') +
    '" data-c="' +
    acao +
    '" data-id="' +
    p.id +
    '">' +
    svg(icone, 20) +
    '<span class="pm-op-txt">' +
    titulo +
    (sub ? '<small>' + sub + '</small>' : '') +
    '</span></button>';
  const rev = ehData(p.revisarEm) ? p.revisarEm : '';
  const dia = (n) =>
    '<button type="button" class="btn peq claro" data-c="pg-revisar" data-id="' +
    p.id +
    '" data-d="' +
    n +
    '">' +
    (n === 1 ? '1 dia' : n + ' dias') +
    '</button>';
  abrirModal(
    topoJanela('Mais opções') +
      '<div class="pm-ops">' +
      '<div class="pm-op pm-op-rev">' +
      svg(PM_IC.revisar, 20) +
      '<span class="pm-op-txt">Lembrar de revisar<small>' +
      (rev
        ? 'Marcada para ' + cdtNome(rev) + '. Ela aparece em "Seu dia" no Início.'
        : 'A página aparece em "Seu dia" no Início.') +
      '</small><span class="pm-dias">' +
      dia(1) +
      dia(3) +
      dia(7) +
      (rev
        ? '<button type="button" class="btn peq contorno" data-c="pg-revisar" data-id="' +
          p.id +
          '" data-d="0">Tirar</button>'
        : '') +
      '</span></span></div>' +
      item(
        'pg-fixar',
        I.alfinete,
        p.fixada ? 'Desafixar do topo' : 'Fixar no topo',
        p.fixada ? 'Volta para o lugar dela no caderno' : 'Fica em primeiro no caderno'
      ) +
      item('pg-mover-abrir', PM_IC.mover, 'Mover para outro caderno') +
      item('pg-duplicar', PM_IC.duplicar, 'Duplicar página') +
      '<div class="pm-sep"></div>' +
      item('pg-apagar', PM_IC.lixo, 'Apagar página', 'Pede confirmação antes', ' perigo') +
      '</div>'
  );
}

// a janela de escolher para qual caderno mover
function modalMoverPagina(p) {
  const outros = cadernos().filter((c) => c.id !== p.cadernoId);
  abrirModal(
    topoJanela('Mover para') +
      '<div class="pa-lista">' +
      (outros.length
        ? outros
            .map(
              (c) =>
                '<button type="button" class="pa-op" data-c="pg-mover" data-id="' +
                p.id +
                '" data-v="' +
                c.id +
                '"><span class="dot" style="background:' +
                esc(c.cor || '#7D70E6') +
                '"></span><span>' +
                esc(c.nome) +
                '</span></button>'
            )
            .join('')
        : '<div class="small muted">Você só tem este caderno. Crie outro em Cadernos para poder mover.</div>') +
      '</div>'
  );
}

// a página aberta agora (só se o botão for desta página)
const pmPagina = (el) => {
  const p = paginas.get(el.dataset.id);
  return p && !p.apagado ? p : null;
};

Object.assign(acoesCaderno, {
  'pm-abrir': () => pmMostrar(!pmAberto),
  'pm-fechar': () => pmMostrar(false),
  'pm-acao': (el) => {
    pmMostrar(false);
    const p = pmPagina(el);
    if (!p) return;
    // grava o que estava sendo escrito antes de abrir qualquer janela
    gravarAgora();
    const v = el.dataset.v;
    if (v === 'estudar') pmEstudar(p);
    else if (v === 'tarefa') modalTarefaPagina(p);
    else if (v === 'assunto') modalAssuntoPagina(p.id);
    else if (v === 'prazo') pmPrazo(p);
    else if (v === 'mais') modalMaisPagina(p);
  },
  'pg-revisar': (el) => {
    const p = pmPagina(el);
    if (!p) return;
    const n = Number(el.dataset.d) || 0;
    if (n) p.revisarEm = diaKey(addDias(new Date(), n));
    else delete p.revisarEm;
    gravarPagina(p);
    fecharModal();
    toast(n ? 'Vou lembrar ' + (n === 1 ? 'amanhã' : 'em ' + n + ' dias') : 'Lembrete tirado');
  },
  'pg-fixar': (el) => {
    const p = pmPagina(el);
    if (!p) return;
    if (p.fixada) delete p.fixada;
    else p.fixada = true;
    gravarPagina(p);
    tocarCaderno(p.cadernoId);
    fecharModal();
    toast(p.fixada ? 'Fixada no topo do caderno' : 'Desafixada');
  },
  'pg-mover-abrir': (el) => {
    const p = pmPagina(el);
    if (p) modalMoverPagina(p);
  },
  'pg-mover': (el) => {
    const p = pmPagina(el);
    const destino = acharCaderno(el.dataset.v);
    if (!p || !destino || destino.apagado) return;
    const antes = p.cadernoId;
    const lista = paginasDe(destino.id);
    p.cadernoId = destino.id;
    p.ordem = lista.length ? Math.max(...lista.map((x) => x.ordem || 0)) + 1 : 1;
    gravarPagina(p);
    tocarCaderno(antes);
    tocarCaderno(destino.id);
    fecharModal();
    rerenderPagina();
    toast('Movida para ' + destino.nome);
  },
  'pg-duplicar': (el) => {
    const p = pmPagina(el);
    if (!p) return;
    // cópia com ids novos nos blocos. Os arquivos (PDFs, imagens, áudios) não são copiados:
    // a cópia aponta para os mesmos. O app nunca apaga arquivos; se um dia apagar, precisa
    // conferir antes se outra página ainda usa o arquivo.
    const blocos = JSON.parse(JSON.stringify(p.blocos)).map((b) =>
      Object.assign(b, { id: uid() })
    );
    const nova = novaPagina(p.cadernoId, (p.titulo || 'Sem título') + ' (cópia)', blocos);
    if (p.assuntoId) {
      nova.assuntoId = p.assuntoId;
      gravarPagina(nova);
    }
    fecharModal();
    toast('Página duplicada');
    ir('pagina-' + nova.id);
  },
  'pg-apagar': async (el) => {
    const p = pmPagina(el);
    if (!p) return;
    fecharModal();
    if (
      !(await confirmar('Apagar a página "' + (p.titulo || 'Sem título') + '"?', 'Apagar página'))
    )
      return;
    p.apagado = true;
    gravarPagina(p);
    toast('Página apagada');
    ir('caderno-' + p.cadernoId);
  }
});
