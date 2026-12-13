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

// uma linha de tarefa. opc: { claro (caixinha clara, no timer), destaque, assunto (mostra a
// etiqueta do assunto), play (botão de estudar) }
function linhaDia(t, opc) {
  opc = opc || {};
  const info = t.assuntoId ? acharAssunto(t.assuntoId) : null;
  const tt = info ? tons(info.cat.cor) : null;
  const meta =
    rotuloAtraso(t) +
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
  if (!lista.length) return '';
  const faltam = ordenarDoDia(lista).filter((t) => !t.feita);
  const feitas = lista.length - faltam.length;
  let h =
    '<div class="card col seu-dia"><div class="dia-topo"><a href="#planner" class="bold">Seu dia</a>' +
    '<span class="small muted">' +
    feitas +
    ' de ' +
    lista.length +
    ' feitas</span></div>' +
    '<span class="dia-prog" aria-hidden="true"><span style="width:' +
    ((100 * feitas) / lista.length).toFixed(1) +
    '%"></span></span>';
  if (!faltam.length) {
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
  h +=
    '<a href="#planner" class="dia-todas small">' +
    (faltam.length > SEU_DIA_MAX ? 'Ver todas (' + faltam.length + ')' : 'Abrir o Planner') +
    svg(I.chevR, 16) +
    '</a></div>';
  return h;
}
