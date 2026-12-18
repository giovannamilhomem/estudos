'use strict';
// =====================================================================
// app/assunto.js: a tela de um assunto (#assunto?id=<id>, 1.14). Abre ao tocar no nome do
// assunto em "Suas categorias" (Início). Mostra o botão de estudar, quanto estudou (hoje,
// semana, total, última vez), as tarefas do assunto em grupos, as páginas ligadas a ele, os
// cadernos da mesma categoria, os planos que têm tarefas dele e as últimas sessões.
// Renomear e apagar o assunto continuam na janela da categoria (lápis no Início).
// =====================================================================

// endereço da tela de um assunto; "de" é a tela para onde o voltar leva (ex.: "pagina-abc")
const linkAssunto = (id, de) =>
  '#assunto?id=' + encodeURIComponent(id) + (de ? '&de=' + encodeURIComponent(de) : '');

// o assunto aberto agora (pelo endereço): { assunto, cat } ou null
function assuntoAberto() {
  const q = new URLSearchParams(location.hash.split('?')[1] || '');
  return acharAssunto(q.get('id') || '');
}
// para onde o voltar leva: a tela de onde veio (só telas conhecidas) ou o Início
function voltarDoAssunto() {
  const de = new URLSearchParams(location.hash.split('?')[1] || '').get('de') || '';
  return /^(pagina|caderno)-[\w-]+$/.test(de) || ROTAS.includes(de) ? '#' + de : '#inicio';
}

// "hoje", "ontem", "há 3 dias" ou "12/11" para a última vez que estudou
function quandoFoi(ms) {
  if (!ms) return 'nunca';
  const hoje = keyParaData(diaKey());
  const dias = Math.round((hoje - keyParaData(diaKey(ms))) / 86400000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 7) return 'há ' + dias + ' dias';
  const d = new Date(ms);
  return d.getDate() + '/' + pad(d.getMonth() + 1);
}

// tarefas do assunto separadas em grupos
function tarefasDoAssunto(id) {
  const hoje = diaKey();
  const ts = S.tarefas.filter((t) => t.assuntoId === id && !APAGANDO.has(t.id));
  const porData = (a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0);
  const faltam = ts.filter((t) => !t.feita);
  return {
    total: ts.length,
    agora: faltam.filter((t) => ehData(t.data) && t.data <= hoje).sort(porData),
    proximas: faltam.filter((t) => ehData(t.data) && t.data > hoje).sort(porData),
    aAgendar: faltam.filter((t) => !ehData(t.data)).sort(ordemPlano),
    feitas: ts
      .filter((t) => t.feita)
      .sort((a, b) => (b.atualizadoEm || 0) - (a.atualizadoEm || 0))
  };
}

// um grupo de tarefas com título (nada, se o grupo estiver vazio)
function grupoTarefasAssunto(nome, lista, opc) {
  if (!lista.length) return '';
  return (
    '<div class="as-grupo">' +
    esc(nome) +
    '</div>' +
    lista.map((t) => linhaDia(t, opc ? opc(t) : {})).join('')
  );
}

// planos que têm tarefas deste assunto
function planosDoAssunto(id) {
  return (S.planos || [])
    .map((pl) => ({ pl, p: progressoPlano(pl) }))
    .filter((x) => x.p.ts.some((t) => t.assuntoId === id));
}

// a tela do assunto
function telaAssunto() {
  const info = assuntoAberto();
  const voltar =
    '<a class="icon-btn" href="' + voltarDoAssunto() + '" aria-label="Voltar">' + svg(I.back) + '</a>';
  if (!info)
    return (
      '<div class="row">' +
      voltar +
      '<h1>Assunto</h1></div><div class="card vazio">Esse assunto não existe mais.</div>'
    );
  const a = info.assunto,
    c = info.cat,
    tc = tons(c.cor);
  // páginas e cadernos só existem depois que os cadernos carregam (aí a tela é redesenhada)
  if (typeof pronto !== 'undefined' && !pronto) iniciarCadernos(usuario);
  const tempo = tempoDoAssunto(a.id);
  const rodando = S.atual && S.atual.assuntoId === a.id;

  // topo: voltar, nome, cor e categoria
  let h =
    '<div class="row as-topo">' +
    voltar +
    '<div class="col" style="min-width:0;gap:2px">' +
    '<h1 class="as-nome"><span class="dot" style="background:' +
    c.cor +
    '"></span>' +
    esc(a.nome) +
    '</h1><span class="small muted">' +
    esc(c.nome) +
    '</span></div></div>';

  // botão de estudar (ou voltar à sessão deste assunto)
  h += rodando
    ? '<a class="btn bloco btn-ic as-estudar" href="#timer">' +
      svg(I.clock, 18) +
      'Voltar à sessão</a>'
    : '<button class="btn bloco btn-ic as-estudar" data-a="play" data-id="' +
      a.id +
      '">' +
      svg(I.play, 18) +
      'Começar a estudar</button>';

  // números
  const num = (valor, rotulo, attrs) =>
    '<div class="as-num"><b' +
    (attrs || '') +
    '>' +
    valor +
    '</b><span>' +
    rotulo +
    '</span></div>';
  h +=
    '<div class="as-nums">' +
    num(fmtDur(tempo.hoje), 'hoje', ' data-vivo-assunto="' + a.id + '"') +
    num(fmtDur(tempo.semana), 'semana') +
    num(fmtDur(tempo.total), 'total') +
    num(quandoFoi(tempo.ultima), 'última vez') +
    '</div>';

  // tarefas
  const g = tarefasDoAssunto(a.id);
  // 1.14 (fase 4): a data é um botão que abre o calendário; sem data, "Agendar"
  const comData = () => ({ data: true });
  h +=
    '<section class="card col as-card" aria-labelledby="as-t-tarefas">' +
    '<div class="row between"><h2 id="as-t-tarefas">Tarefas</h2>' +
    (g.total
      ? '<span class="small muted">' + g.feitas.length + ' de ' + g.total + ' feitas</span>'
      : '') +
    '</div>';
  if (!g.total)
    h += '<div class="small muted as-vazio">Nenhuma tarefa deste assunto ainda.</div>';
  h +=
    grupoTarefasAssunto('Atrasadas e de hoje', g.agora, comData) +
    grupoTarefasAssunto('Próximas', g.proximas, comData) +
    grupoTarefasAssunto('A agendar', g.aAgendar, comData);
  if (g.feitas.length)
    h +=
      '<details class="as-feitas"><summary>Feitas (' +
      g.feitas.length +
      ')</summary>' +
      g.feitas
        .slice(0, 30)
        .map((t) => linhaDia(t))
        .join('') +
      '</details>';
  // nova tarefa: para hoje, já neste assunto (mesmo formulário do timer)
  h +=
    '<form class="as-nova" data-form="tarefa-dia" autocomplete="off">' +
    '<input type="hidden" name="assunto" value="' +
    esc(a.id) +
    '"><input class="campo-linha" name="texto" maxlength="200" placeholder="+ Nova tarefa para hoje" aria-label="Nova tarefa para hoje">' +
    '<button class="btn peq" type="submit">Adicionar</button></form></section>';

  // páginas ligadas ao assunto
  const pags = typeof pronto !== 'undefined' && pronto ? paginasDoAssunto(a.id) : [];
  h +=
    '<section class="card col as-card" aria-labelledby="as-t-paginas">' +
    '<div class="row between"><h2 id="as-t-paginas">Páginas deste assunto</h2>' +
    (pags.length ? '<span class="small muted">' + pags.length + '</span>' : '') +
    '</div>' +
    (pags.length
      ? '<div class="as-paginas">' +
        pags
          .slice(0, 20)
          .map((p) => linhaPagina(p, true))
          .join('') +
        '</div>'
      : '<div class="small muted as-vazio">' +
        (typeof pronto !== 'undefined' && !pronto
          ? 'Abrindo seus cadernos…'
          : 'Nenhuma página ligada ainda. Numa página de caderno, escolha este assunto para ela aparecer aqui.') +
        '</div>') +
    '</section>';

  // cadernos da mesma categoria
  const cads =
    typeof pronto !== 'undefined' && pronto ? cadernos().filter((x) => x.categoriaId === c.id) : [];
  if (cads.length)
    h +=
      '<section class="card col as-card" aria-labelledby="as-t-cadernos">' +
      '<div class="row between"><h2 id="as-t-cadernos">Cadernos de ' +
      esc(c.nome) +
      '</h2><span class="small muted">' +
      cads.length +
      '</span></div><div class="capas as-capas">' +
      cads.map((x) => '<a href="#caderno-' + x.id + '" class="capa-link">' + capaHTML(x) + '</a>').join('') +
      '</div></section>';

  // planos com tarefas deste assunto
  const pls = planosDoAssunto(a.id);
  if (pls.length)
    h +=
      '<section class="card col as-card" aria-labelledby="as-t-planos">' +
      '<h2 id="as-t-planos">Planos</h2>' +
      pls
        .map((x) => {
          const tot = x.p.ts.length,
            pct = tot ? Math.round((100 * x.p.feitas) / tot) : 0;
          return (
            '<a class="as-plano" href="' +
            linkPlano(x.pl) +
            '"><span class="row between" style="gap:8px"><span class="bold as-plano-nome">' +
            esc(x.pl.nome) +
            '</span><span class="small muted">' +
            x.p.feitas +
            ' de ' +
            tot +
            ' · ' +
            pct +
            '%</span></span><span class="barra" style="background:' +
            tc.claro +
            '" role="progressbar" aria-label="Progresso de ' +
            esc(x.pl.nome) +
            '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
            pct +
            '"><span style="display:block;height:100%;border-radius:999px;background:' +
            c.cor +
            ';width:' +
            pct +
            '%"></span></span></a>'
          );
        })
        .join('') +
      '</section>';

  // últimas sessões
  const sess = S.sessoes
    .filter((s) => s.assuntoId === a.id)
    .sort((x, y) => y.inicio - x.inicio)
    .slice(0, 5);
  if (sess.length)
    h +=
      '<section class="card col as-card" aria-labelledby="as-t-sessoes">' +
      '<h2 id="as-t-sessoes">Últimas sessões</h2>' +
      sess
        .map((s) => {
          const d = new Date(s.inicio);
          const q = quandoFoi(s.inicio);
          return (
            '<div class="lista-item"><span style="flex:1">' +
            (q === 'hoje' || q === 'ontem' ? q[0].toUpperCase() + q.slice(1) : dataCurta(diaKey(d))) +
            ', ' +
            pad(d.getHours()) +
            ':' +
            pad(d.getMinutes()) +
            '</span><span class="small muted">' +
            fmtDur(s.duracaoSeg || 0) +
            '</span></div>'
          );
        })
        .join('') +
      '</section>';
  return h;
}
