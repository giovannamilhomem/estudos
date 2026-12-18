'use strict';
// =====================================================================
// app/plano.js: A tela de um plano importado (#plano?b=<base>, 1.11): todas as tarefas
// agrupadas por semana (ou por data), com a situação de cada uma; agendar ou desagendar o que
// falta e exportar o plano para Markdown.
// =====================================================================

// o plano aberto agora (pelo endereço)
function planoAberto() {
  const b = new URLSearchParams(location.hash.split('?')[1] || '').get('b') || '';
  return (S.planos || []).find((x) => x.base === b) || null;
}
// endereço da tela de um plano
const linkPlano = (pl) => '#plano?b=' + encodeURIComponent(pl.base);
// posição da tarefa no arquivo do plano (o número no fim do id)
const posNoPlano = (t) => parseInt(String(t.id).split('-').pop(), 10) || 0;
// ordem do plano: semana, sessão e posição no arquivo
const ordemDoPlano = (a, b) => ordemPlano(a, b) || posNoPlano(a) - posNoPlano(b);
// o plano usa semanas? (planos sem datas costumam ter)
const planoTemSemanas = (ts) => ts.some((t) => t.semana != null);

// grupos de tarefas: por semana (se o plano tiver semanas) ou por data
function gruposDoPlano(ts) {
  const lista = ts.slice().sort(ordemDoPlano);
  const grupos = [];
  const pegar = (nome) => {
    let g = grupos.find((x) => x.nome === nome);
    if (!g) grupos.push((g = { nome, ts: [] }));
    return g;
  };
  if (planoTemSemanas(lista)) {
    lista.forEach((t) => pegar(t.semana != null ? 'Semana ' + t.semana : 'Sem semana').ts.push(t));
    return grupos;
  }
  lista
    .slice()
    .sort((a, b) => {
      const da = ehData(a.data) ? a.data : '9999',
        db = ehData(b.data) ? b.data : '9999';
      return da < db ? -1 : da > db ? 1 : ordemDoPlano(a, b);
    })
    .forEach((t) => pegar(ehData(t.data) ? dataCurta(t.data) : 'A agendar').ts.push(t));
  return grupos;
}

// a tela do plano
function telaPlano() {
  const pl = planoAberto();
  let h =
    '<div class="row" style="min-width:0"><a class="icon-btn" href="#planos" aria-label="Voltar">' +
    svg(I.back) +
    '</a><h1 style="min-width:0;overflow-wrap:anywhere">' +
    esc(pl ? pl.nome : 'Plano') +
    '</h1></div>';
  if (!pl) return h + '<div class="card vazio">Esse plano não existe mais.</div>';
  const p = progressoPlano(pl);
  const tot = p.ts.length;
  const cat = pl.catId ? S.categorias.find((c) => c.id === pl.catId) : null;
  const cor = cat ? cat.cor : '#7D70E6',
    tc = tons(cor);
  const faltam = p.ts.filter((t) => !t.feita);
  const comDia = faltam.filter((t) => ehData(t.data));
  const pct = tot ? Math.round((100 * p.feitas) / tot) : 0;
  h +=
    '<div class="card col pl-topo">' +
    '<div class="row between" style="gap:8px;flex-wrap:wrap">' +
    (cat
      ? '<span class="pill" style="background:' +
        tc.claro +
        ';color:' +
        tc.escuro +
        '">' +
        esc(cat.nome) +
        '</span>'
      : '<span></span>') +
    '<span class="small bold">' +
    p.feitas +
    ' de ' +
    tot +
    ' feitas · ' +
    pct +
    '%</span></div>' +
    '<div class="barra" style="background:' +
    tc.claro +
    '" role="progressbar" aria-label="Progresso do plano" aria-valuemin="0" aria-valuemax="' +
    tot +
    '" aria-valuenow="' +
    p.feitas +
    '"><div style="background:' +
    cor +
    ';width:' +
    pct +
    '%"></div></div>' +
    '<div class="pl-botoes">' +
    (faltam.length
      ? '<button class="btn peq btn-ic" data-a="plano-agendar" data-id="' +
        esc(pl.base) +
        '">' +
        svg(I.cal, 16) +
        'Agendar</button>'
      : '') +
    (comDia.length
      ? '<button class="btn peq claro btn-ic" data-a="plano-desagendar" data-id="' +
        esc(pl.base) +
        '">' +
        svg(I.desfazer, 16) +
        'Desagendar o que falta</button>'
      : '') +
    '<button class="btn peq contorno btn-ic" data-a="plano-exportar" data-id="' +
    esc(pl.base) +
    '">' +
    svg(I.documento, 16) +
    'Exportar</button></div></div>';
  const grupos = gruposDoPlano(p.ts);
  grupos.forEach((g) => {
    const feitasG = g.ts.filter((t) => t.feita).length;
    h +=
      '<div class="card col pl-grupo" style="gap:2px" data-pl-grupo>' +
      '<div class="row between" style="padding-bottom:4px">' +
      '<span class="bold">' +
      esc(g.nome) +
      '</span><span class="tiny muted">' +
      feitasG +
      '/' +
      g.ts.length +
      '</span></div>' +
      g.ts.map(linhaTarefaPlano).join('') +
      '</div>';
  });
  // 1.14: nova tarefa no plano (vai para "A agendar", na semana escolhida)
  const semanas = p.semanas || 0;
  h +=
    '<form class="card col pl-nova" data-form="plano-tarefa" data-base="' +
    esc(pl.base) +
    '" autocomplete="off"><span class="bold">Nova tarefa no plano</span>' +
    '<div class="row" style="gap:8px">' +
    '<input class="campo-linha" style="flex:1;min-width:0" name="texto" maxlength="200" required placeholder="O que fazer" aria-label="Nova tarefa no plano">' +
    (semanas
      ? '<select class="campo-linha" name="semana" aria-label="Semana" style="width:auto;padding:0 6px">' +
        Array.from({ length: semanas + 1 }, (_, i) => i + 1)
          .map(
            (n) =>
              '<option value="' +
              n +
              '"' +
              (n === (p.semana || 1) ? ' selected' : '') +
              '>Semana ' +
              n +
              '</option>'
          )
          .join('') +
        '</select>'
      : '') +
    '</div><button class="btn peq" type="submit" style="align-self:flex-start">Adicionar</button></form>';
  if (p.ts.length > 1)
    h += '<div class="tiny muted pl-dica">Segure ⋮⋮ e arraste para mudar a ordem dentro da semana.</div>';
  return h;
}

// 1.14: subtarefas abertas na tela do plano (só neste aparelho, enquanto o app está aberto)
const PL_SUB_ABERTAS = new Set();

// uma tarefa na tela do plano: alça de arrastar, caixinha, texto, data (abre o calendário),
// subtarefas, link da página e o menu ⋯
function linhaTarefaPlano(t) {
  const info = t.assuntoId ? acharAssunto(t.assuntoId) : null;
  const tt = info ? tons(info.cat.cor) : null;
  const sub = contaSubtarefas(t);
  const aberta = PL_SUB_ABERTAS.has(t.id);
  return (
    '<div class="pl-item" data-tid="' +
    esc(t.id) +
    '"><div class="lista-item tarefa pl-t">' +
    '<button type="button" class="pl-alca" data-arrastar aria-label="Arrastar para mudar a ordem: ' +
    esc(t.texto) +
    '">' +
    svg('<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>', 16) +
    '</button><span class="ck">' +
    '<input type="checkbox" class="check" data-input="tarefa" data-id="' +
    t.id +
    '" ' +
    (t.feita ? 'checked' : '') +
    ' aria-label="Concluir: ' +
    esc(t.texto) +
    '">' +
    CK_SVG +
    '</span><span style="flex:1;min-width:0" class="col pl-t-corpo">' +
    '<span class="pl-t-txt' +
    (t.feita ? ' feita' : '') +
    '">' +
    esc(t.texto) +
    '</span><span class="pl-t-info">' +
    (t.feita ? '<span class="pl-sit pl-sit-feita">Feita</span>' : botaoData(t)) +
    (info
      ? '<span class="pill" style="background:' +
        tt.claro +
        ';color:' +
        tt.escuro +
        ';padding:2px 8px">' +
        esc(info.assunto.nome) +
        '</span>'
      : '') +
    (t.estMin
      ? '<span class="tiny muted">' + svg(I.clock, 12) + ' ' + fmtDur(t.estMin * 60) + '</span>'
      : '') +
    (sub.total
      ? '<button type="button" class="pl-sub-btn" data-a="pl-sub-abrir" data-id="' +
        t.id +
        '" aria-expanded="' +
        aberta +
        '">' +
        svg(I.check, 12) +
        sub.feitas +
        '/' +
        sub.total +
        ' subtarefas</button>'
      : '') +
    (t.link
      ? '<a class="tarefa-link" href="' +
        esc(t.link) +
        '" target="_blank" rel="noopener noreferrer">' +
        svg(I.link, 12) +
        ' Abrir material</a>'
      : '') +
    linkPaginaTarefa(t) +
    '</span></span>' +
    '<button type="button" class="icon-btn mini pl-mais" data-a="pl-menu" data-id="' +
    t.id +
    '" aria-label="Mais opções: ' +
    esc(t.texto) +
    '">' +
    svg('<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>', 18) +
    '</button></div>' +
    (aberta ? subtarefasHTML(t) : '') +
    '</div>'
  );
}

// a lista de subtarefas de uma tarefa (com o campo para adicionar)
function subtarefasHTML(t) {
  const l = Array.isArray(t.subtarefas) ? t.subtarefas : [];
  return (
    '<div class="pl-subs">' +
    l
      .map(
        (s) =>
          '<div class="pl-sub' +
          (s.feita ? ' feita' : '') +
          '"><span class="ck"><input type="checkbox" class="check" data-input="subtarefa" data-id="' +
          t.id +
          '" data-s="' +
          esc(s.id) +
          '" ' +
          (s.feita ? 'checked' : '') +
          ' aria-label="Concluir subtarefa: ' +
          esc(s.texto) +
          '">' +
          CK_SVG +
          '</span><span class="pl-sub-txt">' +
          esc(s.texto) +
          '</span><button type="button" class="icon-btn mini" data-a="pl-sub-apagar" data-id="' +
          t.id +
          '" data-s="' +
          esc(s.id) +
          '" aria-label="Apagar subtarefa: ' +
          esc(s.texto) +
          '">' +
          svg(I.x, 14) +
          '</button></div>'
      )
      .join('') +
    '<form class="pl-sub-nova" data-form="subtarefa" data-id="' +
    t.id +
    '" autocomplete="off"><input class="campo-linha" name="texto" maxlength="120" placeholder="+ Subtarefa" aria-label="Nova subtarefa">' +
    '<button class="btn peq claro" type="submit">Adicionar</button></form></div>'
  );
}

// janela do ⋯ de uma tarefa do plano
function modalMenuTarefaPlano(id) {
  const t = S.tarefas.find((x) => x.id === id);
  if (!t) return;
  const grupo = grupoDaTarefaNoPlano(t);
  const i = grupo ? grupo.indexOf(t) : -1;
  const op = (acao, icone, nome, extra) =>
    '<button type="button" class="pm-op' +
    (extra || '') +
    '" data-a="' +
    acao +
    '" data-id="' +
    t.id +
    '">' +
    svg(icone, 20) +
    '<span class="pm-op-txt">' +
    nome +
    '</span></button>';
  abrirModal(
    topoJanela('Tarefa') +
      '<div class="bold" style="overflow-wrap:anywhere">' +
      esc(t.texto) +
      '</div><div class="pm-ops">' +
      (t.feita ? '' : op('tarefa-data', I.cal, ehData(t.data) ? 'Mudar a data' : 'Agendar')) +
      op('pl-sub-nova', I.check, 'Adicionar subtarefa') +
      op('tarefa-editar', I.lapis, 'Editar (texto, assunto, tempo e link)') +
      (i > 0 ? op('pl-mover', '<path d="M12 19V5M6 11l6-6 6 6"/>', 'Subir') : '') +
      (grupo && i >= 0 && i < grupo.length - 1
        ? op('pl-mover-baixo', '<path d="M12 5v14M6 13l6 6 6-6"/>', 'Descer')
        : '') +
      (ehData(t.data) && !t.feita
        ? op('tarefa-sem-data', I.desfazer, 'Devolver para "A agendar"')
        : '') +
      '<div class="pm-sep"></div>' +
      op('pl-apagar', '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 'Apagar tarefa', ' perigo') +
      '</div>'
  );
}

// as tarefas do mesmo grupo (semana ou dia) da tela do plano, na ordem da tela
function grupoDaTarefaNoPlano(t) {
  const pl = planoDaTarefa(t);
  if (!pl) return null;
  const g = gruposDoPlano(progressoPlano(pl).ts).find((x) => x.ts.indexOf(t) >= 0);
  return g ? g.ts : null;
}

// nova ordem de um grupo (lista de ids, na ordem nova). A ordem do plano é semana, sessão e
// posição: dentro do grupo a sessão deixa de valer (vira null) e a posição passa a ser a nova
function reordenarPlano(ids) {
  const agora = Date.now();
  ids.forEach((id, i) => {
    const t = S.tarefas.find((x) => x.id === id);
    if (!t) return;
    if (t.ordem !== i || t.sessao != null) {
      t.ordem = i;
      t.sessao = null;
      t.atualizadoEm = agora;
    }
  });
}
// sobe (d = -1) ou desce (d = 1) uma tarefa dentro do grupo
function moverNoPlano(id, d) {
  const t = S.tarefas.find((x) => x.id === id);
  const g = t ? grupoDaTarefaNoPlano(t) : null;
  if (!g) return;
  const i = g.indexOf(t),
    j = i + d;
  if (i < 0 || j < 0 || j >= g.length) return;
  const ids = g.map((x) => x.id);
  ids.splice(i, 1);
  ids.splice(j, 0, t.id);
  reordenarPlano(ids);
  salvar();
  fecharModal();
  render();
}

// ---------- arrastar pela alça ⋮⋮ (dentro do mesmo grupo) ----------
let plArrasto = null;
document.addEventListener('pointerdown', (e) => {
  const al = e.target.closest && e.target.closest('[data-arrastar]');
  if (!al) return;
  const item = al.closest('[data-tid]');
  const grupo = item && item.closest('[data-pl-grupo]');
  if (!grupo) return;
  e.preventDefault();
  plArrasto = { item, grupo, id: e.pointerId, mudou: false };
  item.classList.add('arrastando');
  try {
    al.setPointerCapture(e.pointerId);
  } catch (er) {
    /* ok */
  }
});
document.addEventListener(
  'pointermove',
  (e) => {
    const a = plArrasto;
    if (!a || e.pointerId !== a.id) return;
    e.preventDefault();
    const outros = Array.from(a.grupo.querySelectorAll(':scope > [data-tid]')).filter(
      (x) => x !== a.item
    );
    const antes = outros.find((x) => {
      const r = x.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2;
    });
    if (antes) {
      if (a.item.nextElementSibling !== antes) {
        a.grupo.insertBefore(a.item, antes);
        a.mudou = true;
      }
    } else if (outros.length && outros[outros.length - 1].nextElementSibling !== a.item) {
      outros[outros.length - 1].after(a.item);
      a.mudou = true;
    }
    // perto da borda da tela, rola junto
    if (e.clientY < 70) window.scrollBy(0, -12);
    else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 12);
  },
  { passive: false }
);
['pointerup', 'pointercancel'].forEach((tipo) =>
  document.addEventListener(tipo, (e) => {
    const a = plArrasto;
    if (!a || e.pointerId !== a.id) return;
    plArrasto = null;
    a.item.classList.remove('arrastando');
    if (!a.mudou) return;
    reordenarPlano(
      Array.from(a.grupo.querySelectorAll(':scope > [data-tid]')).map((x) => x.dataset.tid)
    );
    salvar();
    render();
  })
);

// ---------- formulários e caixinhas desta tela ----------
document.addEventListener('submit', (e) => {
  const f = e.target;
  const tipo = f.dataset && f.dataset.form;
  if (tipo !== 'plano-tarefa' && tipo !== 'subtarefa') return;
  e.preventDefault();
  const fd = new FormData(f);
  const texto = String(fd.get('texto') || '').trim();
  if (!texto) return;
  if (tipo === 'subtarefa') {
    const t = S.tarefas.find((x) => x.id === f.dataset.id);
    if (!t) return;
    t.subtarefas = (Array.isArray(t.subtarefas) ? t.subtarefas : []).concat([
      { id: uid(), texto: texto.slice(0, 120), feita: false }
    ]);
    t.atualizadoEm = Date.now();
    PL_SUB_ABERTAS.add(t.id);
    salvar();
    render();
    const inp = $('[data-form="subtarefa"][data-id="' + t.id + '"] [name=texto]');
    if (inp) inp.focus();
    return;
  }
  // nova tarefa no plano: no fim da semana escolhida, em "A agendar"
  const base = f.dataset.base;
  const pl = (S.planos || []).find((x) => x.base === base);
  if (!pl) return;
  const ts = progressoPlano(pl).ts;
  const sem = parseInt(fd.get('semana'), 10);
  const semana = isFinite(sem) ? sem : null;
  const daSemana = ts.filter((t) => (t.semana == null ? null : t.semana) === semana);
  const assunto = (ts.find((t) => t.assuntoId && acharAssunto(t.assuntoId)) || {}).assuntoId || '';
  S.tarefas.push({
    id: idTarefaDoPlano(base),
    texto: texto.slice(0, 200),
    data: '',
    feita: false,
    assuntoId: assunto,
    estMin: 0,
    aAgendar: true,
    semana,
    sessao: null,
    ordem: daSemana.reduce((m, t) => Math.max(m, t.ordem || 0), -1) + 1,
    atualizadoEm: Date.now()
  });
  salvar();
  render();
  toast('Tarefa adicionada ao plano');
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (!el.dataset || el.dataset.input !== 'subtarefa') return;
  const t = S.tarefas.find((x) => x.id === el.dataset.id);
  const s = t && (t.subtarefas || []).find((x) => x.id === el.dataset.s);
  if (!s) return;
  s.feita = el.checked;
  t.atualizadoEm = Date.now();
  salvar();
  setTimeout(render, 200);
});

// o plano em Markdown: nome, progresso e as tarefas como lista de tarefas
function mdPlano(pl) {
  const p = progressoPlano(pl);
  const tot = p.ts.length;
  const cat = pl.catId ? S.categorias.find((c) => c.id === pl.catId) : null;
  const umaLinha = (s) =>
    String(s || '')
      .replace(/\s+/g, ' ')
      .trim();
  let md = '# ' + umaLinha(pl.nome) + '\n\n';
  md +=
    'Progresso: ' +
    p.feitas +
    ' de ' +
    tot +
    ' tarefas feitas (' +
    (tot ? Math.round((100 * p.feitas) / tot) : 0) +
    '%)\n';
  if (cat) md += 'Categoria: ' + umaLinha(cat.nome) + '\n';
  gruposDoPlano(p.ts).forEach((g) => {
    md += '\n## ' + g.nome + '\n\n';
    g.ts.forEach((t) => {
      const extra = [];
      if (ehData(t.data)) {
        const d = keyParaData(t.data);
        extra.push(pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear());
      }
      if (t.link) extra.push('[material](' + t.link + ')');
      md +=
        '- [' +
        (t.feita ? 'x' : ' ') +
        '] ' +
        umaLinha(t.texto) +
        (extra.length ? ' · ' + extra.join(' · ') : '') +
        '\n';
    });
  });
  return md;
}

// tarefas não feitas do plano, na ordem do plano (para o "Agendar" de qualquer plano)
function tarefasQueFaltam(base) {
  const pl = (S.planos || []).find((x) => x.base === base);
  return pl
    ? progressoPlano(pl)
        .ts.filter((t) => !t.feita)
        .sort(ordemDoPlano)
    : [];
}

// ações dos botões desta parte
Object.assign(acoes, {
  'plano-agendar': (el) => modalAgendarPlano(el.dataset.id, 'todas'),
  'plano-desagendar': async (el) => {
    const ts = tarefasQueFaltam(el.dataset.id).filter((t) => ehData(t.data));
    if (!ts.length) return;
    if (
      !(await confirmar(
        'Devolver para "A agendar" as ' +
          ts.length +
          (ts.length === 1 ? ' tarefa não feita' : ' tarefas não feitas') +
          ' deste plano? As feitas continuam onde estão.',
        'Desagendar',
        true
      ))
    )
      return;
    ts.forEach((t) => {
      // vira tarefa "a agendar", guardando a posição para manter a ordem do plano
      t.aAgendar = true;
      if (t.ordem == null) t.ordem = posNoPlano(t);
      desagendarTarefa(t);
    });
    salvar();
    render();
    toast(
      ts.length + (ts.length === 1 ? ' tarefa voltou' : ' tarefas voltaram') + ' para "A agendar"'
    );
  },
  // sem nenhuma espera antes: no iPhone o compartilhar só abre logo depois do toque
  'plano-exportar': (el) => {
    const pl = (S.planos || []).find((x) => x.base === el.dataset.id);
    if (!pl) return;
    salvarArquivoTexto(nomeArquivo(pl.nome) + '.md', mdPlano(pl), 'text/markdown');
  },
  // 1.14: o ⋯ de cada tarefa e as subtarefas
  'pl-menu': (el) => modalMenuTarefaPlano(el.dataset.id),
  'pl-sub-abrir': (el) => {
    const id = el.dataset.id;
    if (PL_SUB_ABERTAS.has(id)) PL_SUB_ABERTAS.delete(id);
    else PL_SUB_ABERTAS.add(id);
    render();
  },
  'pl-sub-nova': (el) => {
    PL_SUB_ABERTAS.add(el.dataset.id);
    fecharModal();
    render();
    const inp = $('[data-form="subtarefa"][data-id="' + el.dataset.id + '"] [name=texto]');
    if (inp) inp.focus();
  },
  'pl-sub-apagar': (el) => {
    const t = S.tarefas.find((x) => x.id === el.dataset.id);
    if (!t || !Array.isArray(t.subtarefas)) return;
    t.subtarefas = t.subtarefas.filter((s) => s.id !== el.dataset.s);
    t.atualizadoEm = Date.now();
    salvar();
    render();
  },
  'pl-mover': (el) => moverNoPlano(el.dataset.id, -1),
  'pl-mover-baixo': (el) => moverNoPlano(el.dataset.id, 1),
  // apagar usa o mesmo "Desfazer" do Planner
  'pl-apagar': (el) => {
    fecharModal();
    acoes['apagar-tarefa'](el);
  }
});
