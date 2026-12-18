'use strict';
// =====================================================================
// app/dia.js: as tarefas do dia em dois lugares (1.12): o cartão "Tarefas de hoje" na tela do
// timer (marcar e criar tarefas durante a sessão) e o cartão "Seu dia" no Início (as tarefas de
// hoje por assunto, com progresso e botão de estudar).
// =====================================================================

// tarefas de hoje: as que faltam (com data até hoje, então as atrasadas também), as de hoje
// já feitas e as atrasadas que foram feitas hoje
function tarefasDeHoje() {
  const hoje = diaKey();
  return S.tarefas.filter(
    (t) =>
      ehData(t.data) &&
      !APAGANDO.has(t.id) &&
      t.data <= hoje &&
      (!t.feita || t.data === hoje || (t.atualizadoEm && diaKey(t.atualizadoEm) === hoje))
  );
}

// ordem: as que faltam primeiro (as do assunto da sessão na frente), as feitas no fim
function ordenarDoDia(lista, sessao) {
  const peso = (t) =>
    (t.feita ? 2 : 0) +
    (sessao && !t.feita && (t.id === sessao.tarefaId || t.assuntoId === sessao.assuntoId) ? -1 : 0);
  return lista
    .map((t, i) => ({ t, i }))
    .sort((a, b) => peso(a.t) - peso(b.t) || a.i - b.i)
    .map((x) => x.t);
}

// "de ontem" ou "de 9/12" para as atrasadas
function rotuloAtraso(t) {
  const hoje = diaKey();
  if (t.feita || t.data >= hoje) return '';
  const ontem = diaKey(addDias(keyParaData(hoje), -1));
  const d = keyParaData(t.data);
  return (
    '<span class="tag-atraso">de ' +
    (t.data === ontem ? 'ontem' : d.getDate() + '/' + pad(d.getMonth() + 1)) +
    '</span>'
  );
}

// ---------- 1.14: data que abre o calendário, subtarefas e link para a página da tarefa ----------
// (fase 5): quantas subtarefas estão feitas ("1/3"); vazio se a tarefa não tem
function contadorSub(t) {
  const c = contaSubtarefas(t);
  return c.total
    ? '<span class="tarefa-sub" aria-label="' +
        c.feitas +
        ' de ' +
        c.total +
        ' subtarefas feitas">' +
        svg(I.check, 12) +
        c.feitas +
        '/' +
        c.total +
        '</span>'
    : '';
}
// a data da tarefa como botão (abre o calendário para mudar); sem data, "Agendar"
function botaoData(t) {
  const hoje = diaKey();
  const cls = !ehData(t.data)
    ? ' sem'
    : t.feita
      ? ''
      : t.data < hoje
        ? ' atraso'
        : t.data === hoje
          ? ' hoje'
          : '';
  return (
    '<button type="button" class="tarefa-data' +
    cls +
    '" data-a="tarefa-data" data-id="' +
    t.id +
    '" aria-label="' +
    (ehData(t.data) ? 'Mudar a data (' + dataCurta(t.data) + ')' : 'Agendar') +
    ': ' +
    esc(t.texto) +
    '">' +
    svg(I.cal, 12) +
    (ehData(t.data) ? (t.data === hoje ? 'hoje' : dataCurta(t.data)) : 'Agendar') +
    '</button>'
  );
}
// link para a página de caderno ligada à tarefa (nada, se não tiver ou se ela foi apagada)
function linkPaginaTarefa(t) {
  const p = paginaDaTarefa(t);
  if (!p) return '';
  return (
    '<a class="tarefa-pagina" href="#pagina-' +
    p.id +
    '" aria-label="Abrir a página ' +
    esc(p.titulo || 'Sem título') +
    '">' +
    svg(I.documento, 12) +
    '<span>' +
    esc(p.titulo || 'Sem título') +
    '</span></a>'
  );
}
// janela de mudar a data: atalhos (hoje, amanhã, +1 semana), o calendário e "Tirar a data"
function modalDataTarefa(id) {
  const t = S.tarefas.find((x) => x.id === id);
  if (!t) return;
  const hoje = diaKey();
  const sel = ehData(t.data) ? t.data : diaPadraoAgenda();
  cdtNovo('tarefa-data', sel, { prefixo: 'Mudar para ' });
  const atalho = (k, nome) =>
    '<button type="button" class="btn peq ' +
    (k === t.data ? '' : 'claro') +
    '" data-a="ag-tarefa-dia" data-id="' +
    t.id +
    '" data-k="' +
    k +
    '">' +
    nome +
    '</button>';
  abrirModal(
    topoJanela(ehData(t.data) ? 'Mudar a data' : 'Agendar tarefa') +
      '<div class="bold" style="overflow-wrap:anywhere">' +
      esc(t.texto) +
      '</div>' +
      (ehData(t.data)
        ? '<div class="small muted">Agora: ' + capital(cdtNome(t.data)) + '</div>'
        : '') +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
      atalho(hoje, 'Hoje') +
      atalho(diaKey(addDias(new Date(), 1)), 'Amanhã') +
      atalho(diaKey(addDias(keyParaData(ehData(t.data) ? t.data : hoje), 7)), '+1 semana') +
      '</div>' +
      '<form class="col" data-form="agendar-tarefa" data-id="' +
      t.id +
      '">' +
      cdtValor('tarefa-data', 'data') +
      cdtPainel('tarefa-data') +
      '<button class="btn bloco" type="submit" data-cdt-rotulo="tarefa-data">Mudar para ' +
      cdtNome(sel) +
      '</button></form>' +
      (ehData(t.data) && !t.feita
        ? '<button class="btn bloco contorno" data-a="tarefa-sem-data" data-id="' +
          t.id +
          '">Tirar a data (vai para A agendar)</button>'
        : '')
  );
}

// uma linha de tarefa. opc: { claro (caixinha clara, no timer), destaque, assunto (mostra a
// etiqueta do assunto), play (botão de estudar), extra (HTML a mais nas informações), fim (HTML
// no fim da linha, ex.: um botão), data (mostra a data como botão que abre o calendário) }
function linhaDia(t, opc) {
  opc = opc || {};
  const info = t.assuntoId ? acharAssunto(t.assuntoId) : null;
  const tt = info ? tons(info.cat.cor) : null;
  const meta =
    (opc.data ? botaoData(t) : rotuloAtraso(t)) +
    (opc.extra || '') +
    contadorSub(t) +
    linkPaginaTarefa(t) +
    (opc.assunto && info
      ? '<span class="tiny" style="background:' +
        tt.claro +
        ';color:' +
        tt.escuro +
        ';padding:2px 8px;border-radius:999px">' +
        esc(info.assunto.nome) +
        '</span>'
      : '') +
    (t.estMin && !t.feita
      ? '<span class="tiny dia-est">' + svg(I.clock, 12) + ' ' + fmtDur(t.estMin * 60) + '</span>'
      : '');
  return (
    '<div class="dia-item' +
    (t.feita ? ' feita' : '') +
    (opc.destaque && opc.destaque(t) ? ' daqui' : '') +
    '"><span class="ck' +
    (opc.claro ? ' claro' : '') +
    '"><input type="checkbox" class="check" data-input="tarefa" data-id="' +
    t.id +
    '" ' +
    (t.feita ? 'checked' : '') +
    ' aria-label="Concluir: ' +
    esc(t.texto) +
    '">' +
    CK_SVG +
    '</span><span class="dia-txt">' +
    esc(t.texto) +
    (meta ? '<span class="dia-meta">' + meta + '</span>' : '') +
    '</span>' +
    (opc.play && info && !t.feita
      ? '<button class="play" style="background:' +
        tt.claro +
        ';color:' +
        tt.escuro +
        '" data-a="play-tarefa" data-id="' +
        t.id +
        '" aria-label="Estudar agora: ' +
        esc(t.texto) +
        '">' +
        svg(I.play) +
        '</button>'
      : '') +
    (opc.fim || '') +
    '</div>'
  );
}

// ---------- Tela do timer: "Tarefas de hoje" ----------
function cartaoTarefasTimer() {
  const a = S.atual;
  if (!a) return '';
  const lista = ordenarDoDia(tarefasDeHoje(), a);
  const feitas = lista.filter((t) => t.feita).length;
  const daSessao = (t) => !t.feita && (t.id === a.tarefaId || t.assuntoId === a.assuntoId);
  let h =
    '<section class="dia-timer" aria-label="Tarefas de hoje"><div class="dia-topo">' +
    '<span class="bold">Tarefas de hoje</span>' +
    (lista.length
      ? '<span class="small">' + feitas + ' de ' + lista.length + ' feitas</span>'
      : '') +
    '</div>';
  if (lista.length)
    h +=
      '<div class="dia-lista">' +
      lista.map((t) => linhaDia(t, { claro: true, destaque: daSessao, assunto: true })).join('') +
      '</div>';
  else
    h +=
      '<div class="small dia-vazio">Nada planejado para hoje. Anote aqui o que vai fazer nesta sessão.</div>';
  h +=
    '<form class="dia-nova" data-form="tarefa-dia" autocomplete="off">' +
    '<input type="hidden" name="assunto" value="' +
    esc(a.assuntoId || '') +
    '"><input name="texto" maxlength="200" placeholder="+ Nova tarefa" aria-label="Nova tarefa">' +
    '<button class="btn peq" type="submit">Adicionar</button></form></section>';
  return h;
}

// ---------- Início: "Seu dia" ----------
const SEU_DIA_MAX = 5;
function cartaoSeuDia() {
  const lista = tarefasDeHoje();
  // 1.14: páginas marcadas com "Lembrar de revisar" (hoje ou atrasadas)
  const pags = paginasParaRevisar();
  if (!lista.length && !pags.length) return '';
  const faltam = ordenarDoDia(lista).filter((t) => !t.feita);
  const feitas = lista.length - faltam.length;
  let h =
    '<div class="card col seu-dia"><div class="dia-topo"><a href="#planner" class="bold">Seu dia</a>' +
    (lista.length
      ? '<span class="small muted">' + feitas + ' de ' + lista.length + ' feitas</span>'
      : '') +
    '</div>' +
    (lista.length
      ? '<span class="dia-prog" aria-hidden="true"><span style="width:' +
        ((100 * feitas) / lista.length).toFixed(1) +
        '%"></span></span>'
      : '');
  // (sem tarefas hoje, o cartão mostra só as páginas para revisar)
  if (lista.length && !faltam.length) {
    h += '<div class="small dia-vazio">Tudo feito por hoje!</div>';
  } else {
    // agrupa por assunto, na ordem em que aparecem
    const grupos = new Map();
    faltam.slice(0, SEU_DIA_MAX).forEach((t) => {
      const k = t.assuntoId && acharAssunto(t.assuntoId) ? t.assuntoId : '';
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(t);
    });
    grupos.forEach((ts, k) => {
      const info = k ? acharAssunto(k) : null;
      h +=
        '<div class="dia-grupo">' +
        (info
          ? '<i style="background:' +
            info.cat.cor +
            '"></i>' +
            esc(info.assunto.nome) +
            '<span class="muted">' +
            esc(info.cat.nome) +
            '</span>'
          : '<i class="sem"></i>Sem assunto') +
        '</div>' +
        ts.map((t) => linhaDia(t, { play: true })).join('');
    });
  }
  if (pags.length) {
    h += '<div class="dia-grupo">' + svg(I.documento, 14) + 'Páginas para revisar</div>';
    pags.slice(0, SEU_DIA_MAX).forEach((p) => {
      const cad = acharCaderno(p.cadernoId);
      h +=
        '<div class="dia-item dia-pag"><a class="dia-txt dia-pag-link" href="#pagina-' +
        p.id +
        '">' +
        esc(p.titulo || 'Sem título') +
        '<span class="dia-meta">' +
        (p.revisarEm < diaKey() ? '<span class="tag-atraso">de ' + dataCurta(p.revisarEm) + '</span>' : '') +
        (cad ? '<span class="tiny dia-est">' + esc(cad.nome) + '</span>' : '') +
        '</span></a><button type="button" class="btn peq claro" data-a="pagina-revisei" data-id="' +
        p.id +
        '" aria-label="Revisei: ' +
        esc(p.titulo || 'Sem título') +
        '">Revisei</button></div>';
    });
  }
  h +=
    '<a href="#planner" class="dia-todas small">' +
    (faltam.length > SEU_DIA_MAX ? 'Ver todas (' + faltam.length + ')' : 'Abrir o Planner') +
    svg(I.chevR, 16) +
    '</a></div>';
  return h;
}

// ações dos botões desta parte (1.14)
Object.assign(acoes, {
  // página revisada: tira o lembrete (ela sai do "Seu dia")
  'pagina-revisei': (el) => {
    const p = paginaViva(el.dataset.id);
    if (!p) return;
    delete p.revisarEm;
    gravarPagina(p);
    render();
    toast('Boa! Página revisada');
  },
  'tarefa-data': (el) => modalDataTarefa(el.dataset.id),
  'tarefa-sem-data': (el) => {
    const t = S.tarefas.find((x) => x.id === el.dataset.id);
    if (!t) return;
    // sem data, ela vai para "A agendar" (onde as tarefas sem data aparecem)
    t.aAgendar = true;
    // tarefa de plano guarda a posição, para manter a ordem do plano
    if (t.ordem == null && planoDaTarefa(t)) t.ordem = posNoPlano(t);
    desagendarTarefa(t);
    salvar();
    fecharModal();
    render();
    toast('Voltou para "A agendar"');
  }
});
