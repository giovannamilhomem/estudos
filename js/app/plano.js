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

// situação da tarefa: feita, agendada, atrasada ou a agendar
function situacaoTarefa(t) {
  const hoje = diaKey();
  if (t.feita) return { txt: 'Feita', cls: 'feita' };
  if (!ehData(t.data)) return { txt: 'A agendar', cls: 'aagendar' };
  if (t.data < hoje) return { txt: 'Atrasada · era ' + dataCurta(t.data), cls: 'atraso' };
  if (t.data === hoje) return { txt: 'Para hoje', cls: 'hoje' };
  return { txt: 'Agendada para ' + dataCurta(t.data), cls: 'agendada' };
}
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
    '<div class="row" style="min-width:0"><a class="icon-btn" href="#planner" aria-label="Voltar">' +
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
  gruposDoPlano(p.ts).forEach((g) => {
    const feitasG = g.ts.filter((t) => t.feita).length;
    h +=
      '<div class="card col pl-grupo" style="gap:2px"><div class="row between" style="padding-bottom:4px">' +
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
  return h;
}
// uma tarefa na tela do plano
function linhaTarefaPlano(t) {
  const info = t.assuntoId ? acharAssunto(t.assuntoId) : null;
  const tt = info ? tons(info.cat.cor) : null;
  const sit = situacaoTarefa(t);
  return (
    '<div class="lista-item tarefa pl-t"><span class="ck">' +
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
    '<span class="pl-sit pl-sit-' +
    sit.cls +
    '">' +
    sit.txt +
    '</span>' +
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
    (t.link
      ? '<a class="tarefa-link" href="' +
        esc(t.link) +
        '" target="_blank" rel="noopener noreferrer">' +
        svg(I.link, 12) +
        ' Abrir material</a>'
      : '') +
    (ehData(t.data)
      ? '<button type="button" class="tarefa-link" data-a="plano-ir-dia" data-k="' +
        t.data +
        '">' +
        svg(I.cal, 12) +
        ' Ver no dia</button>'
      : '') +
    '</span></span></div>'
  );
}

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
  'plano-ir-dia': (el) => {
    irParaDia(el.dataset.k);
    ir('planner');
  }
});
