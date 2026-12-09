'use strict';
// =====================================================================
// app/planner.js: A tela Planner (dia a dia): semana, tarefas do dia, editar tarefa (texto,
// assunto, tempo, link do material), adiar para amanhã e levar as não feitas.
// =====================================================================

// a tela Planner: semana, tarefas do dia, meta, lembrete e planos
function telaPlanner() {
  const hoje = diaKey();
  const segBase = addDias(segunda(new Date()), 7 * ui.plannerSemana);
  if (!ui.plannerDia) ui.plannerDia = hoje;
  const dia = ui.plannerDia;
  const pzAbertos = (S.prazos || []).filter((p) => !p.feito && p.data >= hoje).length;
  let h =
    '<div class="row between"><h1>Planner</h1>' +
    '<a class="btn peq claro btn-ic" href="#prazos">' +
    svg(I.prazo, 16) +
    'Provas e prazos' +
    (pzAbertos ? ' · ' + pzAbertos : '') +
    '</a></div>';
  const abaHb = ui.plannerAba === 'habitos';
  h +=
    '<div class="seg" role="group" aria-label="Mostrar"><button class="' +
    (!abaHb ? 'on' : '') +
    '" data-a="planner-aba" data-v="dia" aria-pressed="' +
    !abaHb +
    '">Dia a dia</button><button class="' +
    (abaHb ? 'on' : '') +
    '" data-a="planner-aba" data-v="habitos" aria-pressed="' +
    abaHb +
    '">Hábitos</button></div>';
  if (abaHb) return h + telaHabitos();
  const topo = h;
  h = '';
  const nAg = S.tarefas.filter(semAgenda).length;
  if (nAg) {
    const nPl = new Set(S.tarefas.filter(semAgenda).map((t) => (planoDaTarefa(t) || {}).base)).size;
    h +=
      '<a href="#agendar" class="card pad-s row ag-cartao">' +
      '<span class="pill roxo" style="padding:4px 8px">' +
      nAg +
      '</span><span style="flex:1;min-width:0">' +
      '<span class="bold" style="display:block">A agendar</span>' +
      '<span class="tiny muted">' +
      (nAg === 1 ? 'tarefa' : 'tarefas') +
      ' de ' +
      (nPl === 1 ? '1 plano' : nPl + ' planos') +
      ' esperando um dia</span></span>' +
      svg(I.chevR, 18) +
      '</a>';
  }
  h +=
    '<div class="row between">' +
    '<button class="icon-btn" data-a="planner-sem" data-d="-1" aria-label="Semana anterior">' +
    svg(I.back, 18) +
    '</button><span class="small bold">' +
    (ui.plannerSemana === 0
      ? 'Esta semana'
      : segBase.getDate() + ' de ' + MESES[segBase.getMonth()]) +
    '</span><button class="icon-btn" data-a="planner-sem" data-d="1" aria-label="Próxima semana">' +
    svg(I.chevR, 18) +
    '</button></div>';
  h += '<div class="semana">';
  for (let i = 0; i < 7; i++) {
    const d = addDias(segBase, i),
      k = diaKey(d);
    const pzDia = (S.prazos || []).filter((p) => p.data === k && !p.feito);
    h +=
      '<button class="' +
      (k === dia ? 'on ' : '') +
      (k === hoje ? 'hoje' : '') +
      '" data-a="planner-dia" data-k="' +
      k +
      '" aria-pressed="' +
      (k === dia) +
      '">' +
      DIAS_CURTOS[i] +
      '<b>' +
      d.getDate() +
      '</b>' +
      (pzDia.length
        ? '<i class="pz-dot" style="background:' +
          tipoPrazo(pzDia[0].tipo)[3] +
          '" aria-label="' +
          pzDia.length +
          ' prazo"></i>'
        : '') +
      '</button>';
  }
  h += '</div>';
  const meta = metaSeg(dia);
  const tot = totalDiaSeg(dia, true);
  const tarefas = S.tarefas
    .filter(
      (t) =>
        ehData(t.data) &&
        !APAGANDO.has(t.id) &&
        (t.data === dia || (dia === hoje && t.data < hoje && !t.feita))
    )
    .sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));
  const planejado = tarefas.filter((t) => !t.feita).reduce((x, t) => x + (t.estMin || 0), 0) * 60;
  h +=
    '<div class="card col"><div class="row between">' +
    '<span class="bold">Meta do dia</span>' +
    '<button class="link" data-a="editar-meta">Editar</button></div>' +
    '<div class="row" style="align-items:baseline;gap:6px">' +
    '<span class="display" style="font-size:26px">' +
    fmtDur(tot) +
    '</span><span class="small muted">' +
    (meta ? 'de ' + fmtDur(meta) : 'sem meta neste dia') +
    '</span>' +
    (Array.isArray(S.metas.porDia)
      ? '<span class="tiny muted" style="margin-left:auto">meta de ' +
        DIAS_LONGOS[keyParaData(dia).getDay()] +
        '</span>'
      : '') +
    '</div>' +
    (meta
      ? '<div class="barra"><div style="width:' +
        clamp((100 * tot) / meta, 0, 100).toFixed(1) +
        '%"></div></div>'
      : '') +
    (planejado
      ? '<div class="small ' +
        (meta && planejado > Math.max(0, meta - tot) ? '' : 'muted') +
        '" style="' +
        (meta && planejado > Math.max(0, meta - tot)
          ? 'color:var(--amarelo-texto);font-weight:700'
          : '') +
        '">Planejado nas tarefas: ' +
        fmtDur(planejado) +
        (meta
          ? planejado > Math.max(0, meta - tot)
            ? ' · passa do que falta para a meta'
            : ' · cabe na meta'
          : '') +
        '</div>'
      : '') +
    '<div class="lemb-meta"><div class="row" style="gap:8px">' +
    svg(I.bell, 18) +
    '<span class="bold small" style="flex:1">Lembrete da meta</span>' +
    '<span class="sw">' +
    '<input type="checkbox" class="check" role="switch" data-input="lembrete-ativo" ' +
    (S.config.lembrete.ativo ? 'checked' : '') +
    ' aria-label="Ligar lembrete da meta">' +
    '<span class="sw-trilho" aria-hidden="true"></span></span></div>' +
    '<div class="lemb-meta-hora small"><span>Às</span>' +
    campoHora(S.config.lembrete.hora, 'lembrete-hora', '', 'Hora do lembrete') +
    '<span class="muted">se a meta do dia não estiver batida</span></div></div></div>';

  const seg = segunda(keyParaData(dia));
  h += '<div class="card col"><div class="bold">Metas da semana por categoria</div>';
  S.categorias.forEach((c) => {
    const t = tons(c.cor),
      sem = totalCatSemana(c.id, seg);
    if (c.metaSemanalMin) {
      h +=
        '<div class="col" style="gap:4px"><div class="row between small"><span class="bold" style="color:' +
        t.escuro +
        '">' +
        esc(c.nome) +
        '</span><span class="muted">' +
        fmtDur(sem) +
        ' / ' +
        fmtDur(c.metaSemanalMin * 60) +
        '</span></div><div class="barra" style="height:6px;background:' +
        t.claro +
        '"><div style="background:' +
        c.cor +
        ';width:' +
        clamp((100 * sem) / (c.metaSemanalMin * 60), 0, 100).toFixed(1) +
        '%"></div></div></div>';
    } else {
      h +=
        '<div class="row between small"><span class="bold" style="color:' +
        t.escuro +
        '">' +
        esc(c.nome) +
        '</span><button class="link" data-a="editar-cat" data-id="' +
        c.id +
        '">+ Definir meta</button></div>';
    }
  });
  if (!S.categorias.length) h += '<div class="small muted">Crie categorias no Início.</div>';
  h += '</div>';
  const esq = h;

  h =
    '<div class="card col" style="gap:2px"><div class="bold" style="padding-bottom:6px">Para estudar ' +
    (dia === hoje
      ? 'hoje'
      : 'em ' + keyParaData(dia).getDate() + '/' + pad(keyParaData(dia).getMonth() + 1)) +
    '</div>';
  const pzDoDia = (S.prazos || []).filter((p) => p.data === dia);
  if (pzDoDia.length)
    h +=
      '<div class="col" style="gap:6px;padding-bottom:8px">' +
      pzDoDia.map((p) => linhaPrazo(p, false)).join('') +
      '</div>';
  if (!tarefas.length)
    h +=
      '<div class="vazio-convite"><span class="bold">' +
      (S.tarefas.length
        ? 'Nada planejado para ' + (dia === hoje ? 'hoje' : 'este dia')
        : 'Planeje sua primeira tarefa') +
      '</span><span class="small muted">Escreva o que quer estudar' +
      (dia === hoje ? ' hoje' : ' neste dia') +
      ' e, se quiser, o assunto e o tempo.</span>' +
      '<button class="btn peq" data-a="focar-nova-tarefa">+ Nova tarefa</button>' +
      '</div>';
  tarefas.forEach((t) => {
    const info = t.assuntoId ? acharAssunto(t.assuntoId) : null;
    const tt = info ? tons(info.cat.cor) : null;
    const atrasada = t.data < dia;
    const rodando = S.atual && S.atual.tarefaId === t.id;
    h +=
      '<div class="lista-item tarefa"><span class="ck">' +
      '<input type="checkbox" class="check" data-input="tarefa" data-id="' +
      t.id +
      '" ' +
      (t.feita ? 'checked' : '') +
      ' aria-label="Concluir: ' +
      esc(t.texto) +
      '">' +
      CK_SVG +
      '</span>' +
      '<span style="flex:1;min-width:0">' +
      '<button type="button" class="tarefa-txt" data-a="tarefa-editar" data-id="' +
      t.id +
      '" aria-label="Editar: ' +
      esc(t.texto) +
      '" style="' +
      (t.feita ? 'text-decoration:line-through;color:var(--ink-3)' : '') +
      '">' +
      esc(t.texto) +
      '</button>' +
      '<span class="tarefa-meta">' +
      (atrasada
        ? '<span class="tag-atraso">de ' +
          (diaKey(addDias(keyParaData(dia), -1)) === t.data
            ? 'ontem'
            : keyParaData(t.data).getDate() + '/' + pad(keyParaData(t.data).getMonth() + 1)) +
          '</span>'
        : '') +
      (info
        ? '<span class="tiny" style="background:' +
          tt.claro +
          ';color:' +
          tt.escuro +
          ';padding:2px 8px;border-radius:999px">' +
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
      '</span>' +
      (!t.feita && (t.data <= hoje || t.aAgendar)
        ? '<span class="tarefa-acoes">' +
          (t.data <= hoje
            ? '<button class="ag-voltar" data-a="adiar-tarefa" data-id="' +
              t.id +
              '" aria-label="Adiar para amanhã: ' +
              esc(t.texto) +
              '">→ Adiar para amanhã</button>'
            : '') +
          (t.aAgendar
            ? '<button class="ag-voltar" data-a="desagendar" data-id="' +
              t.id +
              '" aria-label="Devolver para A agendar: ' +
              esc(t.texto) +
              '">' +
              svg(I.desfazer, 14) +
              'Desagendar</button>'
            : '') +
          '</span>'
        : '') +
      '</span>' +
      (info && !t.feita
        ? '<button class="play" style="background:' +
          (rodando ? info.cat.cor : tt.claro) +
          ';color:' +
          (rodando ? '#fff' : tt.escuro) +
          '" data-a="play-tarefa" data-id="' +
          t.id +
          '" aria-label="Estudar agora: ' +
          esc(t.texto) +
          '">' +
          svg(rodando ? I.clock : I.play) +
          '</button>'
        : '') +
      '<button class="icon-btn" style="width:36px;height:36px;background:transparent" data-a="apagar-tarefa" data-id="' +
      t.id +
      '" aria-label="Apagar tarefa">' +
      svg(I.x, 16) +
      '</button></div>';
  });
  const pendHoje = dia === hoje ? tarefas.filter((t) => !t.feita).length : 0;
  if (pendHoje)
    h +=
      '<button class="link small pl-levar" data-a="adiar-todas">Levar as não feitas para amanhã (' +
      pendHoje +
      ')</button>';
  h +=
    '<form class="col" data-form="tarefa" style="border-top:1px solid var(--line-2);padding-top:10px;margin-top:4px">' +
    '<input name="texto" placeholder="Nova tarefa, ex.: ler capítulo 2" aria-label="Nova tarefa" class="campo-linha" required>' +
    '<div class="row">' +
    '<select name="assunto" aria-label="Assunto (opcional)" class="campo-linha" style="flex:1;min-width:0;padding:0 10px">' +
    '<option value="">Sem assunto</option>' +
    S.categorias
      .map(
        (c) =>
          '<optgroup label="' +
          esc(c.nome) +
          '">' +
          c.assuntos
            .map((a) => '<option value="' + a.id + '">' + esc(a.nome) + '</option>')
            .join('') +
          '</optgroup>'
      )
      .join('') +
    '</select>' +
    '<select name="est" aria-label="Tempo estimado" class="campo-linha" style="width:96px;padding:0 6px">' +
    '<option value="">Tempo</option>' +
    [15, 25, 30, 40, 45, 60, 90, 120, 180]
      .map((n) => '<option value="' + n + '">' + fmtDur(n * 60) + '</option>')
      .join('') +
    '</select></div><div class="row" style="gap:8px">' +
    '<button class="btn peq" type="submit">Adicionar tarefa</button>' +
    '<button class="btn peq claro" type="button" data-a="prazo-novo" data-k="' +
    dia +
    '">+ Prova ou prazo</button></div></form></div>';
  h += cartaoPlanos();
  return topo + duasColunas(esq, h);
}
// leva o Planner até o dia (semana certa e dia selecionado)
function irParaDia(k) {
  ui.plannerAba = 'dia';
  ui.plannerSemana = Math.round((segunda(keyParaData(k)) - segunda(new Date())) / (7 * 864e5));
  ui.plannerDia = k;
}
// link de material da tarefa (1.9.0): só http e https; "site.com/x" vira "https://site.com/x"
function limparLink(v) {
  let u = String(v || '')
    .trim()
    .slice(0, 600);
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) {
    if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(u)) u = 'https://' + u;
    else return '';
  }
  try {
    const x = new URL(u);
    return x.protocol === 'http:' || x.protocol === 'https:' ? x.href : '';
  } catch (e) {
    return '';
  }
}
// adiar (1.9.0): só muda a data; tarefa de plano continua ligada ao plano
const amanhaKey = () => diaKey(addDias(new Date(), 1));
// leva tarefas para amanhã (com Desfazer)
function adiarTarefas(lista) {
  const k = amanhaKey();
  const antes = lista.map((t) => [t, t.data]);
  lista.forEach((t) => agendarTarefa(t, k));
  salvar();
  render();
  toast(
    lista.length === 1 ? 'Adiada para amanhã' : lista.length + ' tarefas levadas para amanhã',
    () => {
      antes.forEach((x) => agendarTarefa(x[0], x[1]));
      salvar();
      render();
    }
  );
}
// tarefas não feitas de hoje e dos dias anteriores
const naoFeitasAteHoje = () => {
  const hoje = diaKey();
  return S.tarefas.filter(
    (t) => ehData(t.data) && t.data <= hoje && !t.feita && !APAGANDO.has(t.id)
  );
};
// janela de editar tarefa
function modalTarefa(id) {
  const t = S.tarefas.find((x) => x.id === id);
  if (!t) return;
  const pl = planoDaTarefa(t);
  const ests = [15, 25, 30, 40, 45, 60, 90, 120, 180];
  if (t.estMin && ests.indexOf(t.estMin) < 0) ests.push(t.estMin);
  abrirModal(
    topoJanela('Editar tarefa') +
      (pl
        ? '<div class="tiny muted">Do plano ' +
          esc(pl.nome) +
          (t.semana != null ? ' · semana ' + t.semana : '') +
          '</div>'
        : '') +
      '<form class="col" data-form="tarefa-editar" data-id="' +
      t.id +
      '"><label class="campo">Tarefa<input name="texto" value="' +
      esc(t.texto) +
      '" maxlength="200" required></label>' +
      '<div class="row" style="gap:8px;align-items:flex-end">' +
      '<label class="campo" style="flex:1;min-width:0">Assunto<select name="assunto">' +
      '<option value="">Sem assunto</option>' +
      S.categorias
        .map(
          (c) =>
            '<optgroup label="' +
            esc(c.nome) +
            '">' +
            c.assuntos
              .map(
                (a) =>
                  '<option value="' +
                  a.id +
                  '"' +
                  (t.assuntoId === a.id ? ' selected' : '') +
                  '>' +
                  esc(a.nome) +
                  '</option>'
              )
              .join('') +
            '</optgroup>'
        )
        .join('') +
      '</select></label>' +
      '<label class="campo" style="width:104px">Tempo<select name="est"><option value="">—</option>' +
      ests
        .sort((a, b) => a - b)
        .map(
          (n) =>
            '<option value="' +
            n +
            '"' +
            (t.estMin === n ? ' selected' : '') +
            '>' +
            fmtDur(n * 60) +
            '</option>'
        )
        .join('') +
      '</select></label></div>' +
      '<label class="campo">Link do material (opcional)<input name="link" type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" value="' +
      esc(t.link || '') +
      '" placeholder="https://… (vídeo, PDF, aula)"></label>' +
      '<button class="btn bloco" type="submit">Salvar</button></form>' +
      (!t.feita && ehData(t.data) && t.data <= diaKey()
        ? '<button class="btn bloco contorno" data-a="adiar-tarefa" data-id="' +
          t.id +
          '">Adiar para amanhã</button>'
        : '')
  );
}

// ações dos botões desta parte
Object.assign(acoes, {
  'planner-aba': (el) => {
    ui.plannerAba = el.dataset.v;
    render();
  },
  'planner-dia': (el) => {
    ui.plannerDia = el.dataset.k;
    render();
  },
  'planner-sem': (el) => {
    ui.plannerSemana += Number(el.dataset.d);
    ui.plannerDia = diaKey(
      addDias(
        segunda(new Date()),
        7 * ui.plannerSemana + (ui.plannerSemana === 0 ? (new Date().getDay() + 6) % 7 : 0)
      )
    );
    render();
  },
  'tarefa-editar': (el) => modalTarefa(el.dataset.id),
  'focar-nova-tarefa': () => {
    const inp = $('[data-form="tarefa"] [name=texto]');
    if (inp) {
      inp.scrollIntoView({ block: 'center', behavior: 'smooth' });
      inp.focus({ preventScroll: true });
    }
  },
  'adiar-tarefa': (el) => {
    const t = S.tarefas.find((x) => x.id === el.dataset.id);
    if (!t) return;
    fecharModal();
    adiarTarefas([t]);
  },
  'adiar-todas': () => {
    const l = naoFeitasAteHoje();
    if (l.length) adiarTarefas(l);
  },
  'desagendar': (el) => {
    const t = S.tarefas.find((x) => x.id === el.dataset.id);
    if (!t) return;
    desagendarTarefa(t);
    salvar();
    render();
    toast('Voltou para "A agendar"');
  },
  'apagar-tarefa': (el) => {
    const id = el.dataset.id;
    if (!S.tarefas.some((t) => t.id === id) || APAGANDO.has(id)) return;
    APAGANDO.set(
      id,
      setTimeout(() => apagarTarefaDeVez(id), 5000)
    );
    render();
    toast('Tarefa apagada', () => {
      clearTimeout(APAGANDO.get(id));
      APAGANDO.delete(id);
      render();
      toast('Tarefa de volta');
    });
  }
});
