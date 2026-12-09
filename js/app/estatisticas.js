'use strict';
// =====================================================================
// app/estatisticas.js: A tela Estatísticas: abas Dia, Semana e Mês.
// =====================================================================

// a tela Estatísticas
function telaStats() {
  let h = '<h1>Estatísticas</h1>';
  h +=
    '<div class="seg" role="group" aria-label="Período">' +
    [
      ['dia', 'Dia'],
      ['semana', 'Semana'],
      ['mes', 'Mês']
    ]
      .map(
        (p) =>
          '<button class="' +
          (ui.statsAba === p[0] ? 'on' : '') +
          '" data-a="stats-aba" data-v="' +
          p[0] +
          '" aria-pressed="' +
          (ui.statsAba === p[0]) +
          '">' +
          p[1] +
          '</button>'
      )
      .join('') +
    '</div>';
  if (ui.statsAba === 'dia') h += statsDia();
  else if (ui.statsAba === 'mes') h += statsMes();
  else h += statsSemana();
  return h;
}
// setas para voltar e avançar o período
function navPeriodo(acao, rotulo, podeAvancar) {
  return (
    '<div class="row between"><button class="icon-btn" data-a="' +
    acao +
    '" data-d="-1" aria-label="Anterior">' +
    svg(I.back, 18) +
    '</button><span class="small bold">' +
    rotulo +
    '</span><button class="icon-btn" data-a="' +
    acao +
    '" data-d="1" aria-label="Próximo" ' +
    (podeAvancar ? '' : 'disabled style="opacity:.3"') +
    '>' +
    svg(I.chevR, 18) +
    '</button></div>'
  );
}
// aba Dia
function statsDia() {
  const k = ui.statsDia || diaKey();
  const d = keyParaData(k);
  const hoje = k === diaKey();
  const lista = sessoesEntre(d.getTime(), addDias(d, 1).getTime())
    .slice()
    .sort((a, b) => a.inicio - b.inicio);
  let h = navPeriodo(
    'stats-dia',
    hoje
      ? 'Hoje'
      : capital(DIAS_LONGOS[d.getDay()]) + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()],
    !hoje
  );
  h +=
    '<div class="card"><div class="small muted">' +
    d.getDate() +
    ' de ' +
    MESES[d.getMonth()] +
    '</div><div class="display" style="font-size:24px">' +
    fmtDur(totalDiaSeg(k, hoje)) +
    ' · ' +
    lista.length +
    (lista.length === 1 ? ' sessão' : ' sessões') +
    '</div></div>';
  h += '<h2>Diário de estudos</h2>';
  if (!lista.length) h += '<div class="card vazio">Nenhuma sessão neste dia.</div>';
  lista.forEach((s) => {
    const t = tons(corSessao(s));
    h +=
      '<button class="card col" style="gap:4px;border:none;text-align:left;width:100%" data-a="ver-sessao" data-id="' +
      s.id +
      '"><div class="row between small"><span class="bold" style="color:' +
      t.escuro +
      '">' +
      esc(nomeAssuntoSessao(s)) +
      (s.pomodoros ? ' · pomodoro ×' + s.pomodoros : '') +
      '</span><span class="muted">' +
      fmtHora(s.inicio) +
      ' · ' +
      fmtDur(s.duracaoSeg) +
      '</span></div>' +
      '<div style="font-size:14px;' +
      (s.nota ? '' : 'color:var(--ink-3)') +
      '">' +
      (s.nota ? esc(s.nota) : 'Sem anotação · toque para escrever') +
      '</div></button>';
  });
  return h;
}
// aba Semana
function statsSemana() {
  const seg = addDias(segunda(new Date()), 7 * ui.statsSemana);
  const fim = addDias(seg, 7);
  const lista = sessoesEntre(seg.getTime(), fim.getTime());
  const atualNaSemana =
    S.atual && S.atual.inicio >= seg.getTime() && S.atual.inicio < fim.getTime();
  const total = somaSeg(lista) + (atualNaSemana ? vivoSeg() : 0);
  const diasPassados = ui.statsSemana === 0 ? ((new Date().getDay() + 6) % 7) + 1 : 7;
  let h = navPeriodo(
    'stats-sem',
    ui.statsSemana === 0
      ? 'Esta semana'
      : seg.getDate() +
          '/' +
          pad(seg.getMonth() + 1) +
          ' a ' +
          addDias(seg, 6).getDate() +
          '/' +
          pad(addDias(seg, 6).getMonth() + 1),
    ui.statsSemana < 0
  );
  h +=
    '<div class="grid2"><div class="card">' +
    '<div class="small muted">Total da semana</div>' +
    '<div class="display" style="font-size:24px">' +
    fmtDur(total) +
    '</div></div><div class="card">' +
    '<div class="small muted">Média por dia</div>' +
    '<div class="display" style="font-size:24px">' +
    fmtDur(total / diasPassados) +
    '</div></div></div>';
  const porDiaCat = [];
  let max = 0;
  for (let i = 0; i < 7; i++) {
    const di = addDias(seg, i),
      df = addDias(seg, i + 1);
    const m = {};
    sessoesEntre(di.getTime(), df.getTime()).forEach((s) => {
      const c = corSessao(s);
      m[c] = (m[c] || 0) + s.duracaoSeg;
    });
    if (S.atual && S.atual.inicio >= di.getTime() && S.atual.inicio < df.getTime()) {
      const c = (S.categorias.find((x) => x.id === S.atual.categoriaId) || {}).cor || '#5F5E5A';
      m[c] = (m[c] || 0) + vivoSeg();
    }
    porDiaCat.push(m);
    max = Math.max(
      max,
      Object.values(m).reduce((a, b) => a + b, 0)
    );
  }
  const escala = Math.max(max, 3600);
  h +=
    '<div class="card">' +
    '<div class="bold" style="margin-bottom:10px">Tempo por dia</div>' +
    '<div class="barras" role="img" aria-label="Tempo estudado por dia da semana">';
  porDiaCat.forEach((m) => {
    const ent = Object.entries(m).filter((e) => e[1] > 0);
    h +=
      '<div class="b">' +
      (ent.length
        ? ent
            .map(
              (e) =>
                '<div style="height:' +
                ((150 * e[1]) / escala).toFixed(1) +
                'px;background:' +
                e[0] +
                '"></div>'
            )
            .join('')
        : '<div class="zero"></div>') +
      '</div>';
  });
  const hojeIdx = ui.statsSemana === 0 ? (new Date().getDay() + 6) % 7 : -1;
  h +=
    '</div><div class="dias-lbl">' +
    DIAS_CURTOS.map(
      (d, i) =>
        '<span' +
        (i === hojeIdx ? ' style="color:var(--ink);font-weight:700"' : '') +
        '>' +
        d +
        '</span>'
    ).join('') +
    '</div></div>';

  const porCat = {};
  lista.forEach((s) => {
    const k = s.categoriaId;
    porCat[k] = porCat[k] || { seg: 0, cor: corSessao(s), nome: nomeCatSessao(s) };
    porCat[k].seg += s.duracaoSeg;
  });
  if (atualNaSemana) {
    const c = S.categorias.find((x) => x.id === S.atual.categoriaId);
    if (c) {
      porCat[c.id] = porCat[c.id] || { seg: 0, cor: c.cor, nome: c.nome };
      porCat[c.id].seg += vivoSeg();
    }
  }
  const cats = Object.values(porCat).sort((a, b) => b.seg - a.seg);
  h += '<div class="card col"><div class="bold">Por categoria</div>';
  if (!cats.length) h += '<div class="small muted">Sem estudo nesta semana ainda.</div>';
  else {
    h +=
      '<div class="empilhada">' +
      cats
        .map(
          (c) =>
            '<div style="width:' +
            ((100 * c.seg) / total).toFixed(2) +
            '%;background:' +
            c.cor +
            '"></div>'
        )
        .join('') +
      '</div>';
    cats.forEach((c) => {
      h +=
        '<div class="row small"><span class="dot" style="background:' +
        c.cor +
        '"></span><span style="flex:1;font-size:14px">' +
        esc(c.nome) +
        '</span><span class="muted">' +
        fmtDur(c.seg) +
        ' · ' +
        Math.round((100 * c.seg) / total) +
        '%</span></div>';
    });
  }
  h += '</div>';
  const porAss = {};
  lista.forEach((s) => {
    porAss[s.assuntoId] = porAss[s.assuntoId] || {
      seg: 0,
      cor: corSessao(s),
      nome: nomeAssuntoSessao(s)
    };
    porAss[s.assuntoId].seg += s.duracaoSeg;
  });
  const ass = Object.values(porAss)
    .sort((a, b) => b.seg - a.seg)
    .slice(0, 6);
  if (ass.length) {
    h +=
      '<div class="card col"><div class="bold">Assuntos da semana</div>' +
      ass
        .map(
          (a) =>
            '<div class="row small"><span class="dot" style="background:' +
            a.cor +
            '"></span><span style="flex:1;font-size:14px">' +
            esc(a.nome) +
            '</span><span class="muted">' +
            fmtDur(a.seg) +
            '</span></div>'
        )
        .join('') +
      '</div>';
  }
  h +=
    '<button class="btn bloco claro" data-a="abrir-resumo" data-v="' +
    ui.statsSemana +
    '">' +
    svg(I.resumo, 18) +
    'Ver o resumo desta semana</button>' +
    // 1.11: Conquistas saiu da barra do menu; daqui também se chega lá
    '<a class="btn bloco contorno btn-ic" href="#conquistas">' +
    svg(I.trofeu, 18) +
    'Ver conquistas</a>';
  return h;
}
// aba Mês
function statsMes() {
  const base = new Date();
  base.setDate(1);
  base.setHours(0, 0, 0, 0);
  base.setMonth(base.getMonth() + ui.statsMes);
  const prox = new Date(base);
  prox.setMonth(prox.getMonth() + 1);
  const lista = sessoesEntre(base.getTime(), prox.getTime());
  const porDia = {};
  lista.forEach((s) => {
    const k = diaKey(s.inicio);
    porDia[k] = (porDia[k] || 0) + s.duracaoSeg;
  });
  const estudados = Object.keys(porDia).filter((k) => porDia[k] >= 60);
  const nDias = Math.round((prox - base) / 86400000);
  let h = navPeriodo(
    'stats-mes',
    capital(MESES[base.getMonth()]) + ' ' + base.getFullYear(),
    ui.statsMes < 0
  );
  h +=
    '<div class="grid2"><div class="card">' +
    '<div class="small muted">Total no mês</div>' +
    '<div class="display" style="font-size:24px">' +
    fmtDur(somaSeg(lista)) +
    '</div></div><div class="card">' +
    '<div class="small muted">Dias estudados</div>' +
    '<div class="display" style="font-size:24px">' +
    estudados.length +
    ' de ' +
    nDias +
    '</div></div></div>';

  const cores = temaEscuro()
      ? ['#26223F', '#3D3577', '#6C5FE0', '#A79DFF']
      : ['#F1EFF7', '#CFC9FA', '#9A8FF0', '#5B4BDB'],
    txt = temaEscuro()
      ? ['#9C98B8', '#DCD8FF', '#FFFFFF', '#1E1B3A']
      : ['#6B6785', '#3B2FA8', '#1E1B3A', '#FFFFFF'];
  h +=
    '<div class="card"><div class="cal" style="margin-bottom:6px">' +
    ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
      .map((l) => '<div style="height:auto;color:var(--ink-2);font-size:11px">' + l + '</div>')
      .join('') +
    '</div><div class="cal">';
  const vazios = (base.getDay() + 6) % 7;
  for (let i = 0; i < vazios; i++) h += '<div></div>';
  const hojeK = diaKey();
  for (let dd = 1; dd <= nDias; dd++) {
    const k = diaKey(new Date(base.getFullYear(), base.getMonth(), dd));
    const v = porDia[k] || 0;
    const meta = metaSeg(k) || 3600;
    const nvl = v < 60 ? 0 : v < meta * 0.5 ? 1 : v < meta ? 2 : 3;
    h +=
      '<div style="background:' +
      cores[nvl] +
      ';color:' +
      txt[nvl] +
      (k === hojeK ? ';box-shadow:inset 0 0 0 2px #1E1B3A' : '') +
      '" title="' +
      dd +
      ': ' +
      fmtDur(v) +
      '">' +
      dd +
      '</div>';
  }
  h +=
    '</div><div class="legenda">menos' +
    cores.map((c) => '<span style="background:' + c + '"></span>').join('') +
    'mais</div></div>';
  const ini = diaKey(base),
    fimK = diaKey(addDias(prox, -1));
  const seqMes = maiorSequencia(new Set(estudados), ini, fimK);
  h +=
    '<div class="aviso bold">' +
    svg(I.flame, 18) +
    'Maior sequência do mês: ' +
    seqMes +
    (seqMes === 1 ? ' dia' : ' dias seguidos') +
    '</div>';
  return h;
}

// ações dos botões desta parte
Object.assign(acoes, {
  'stats-aba': (el) => {
    ui.statsAba = el.dataset.v;
    render();
  },
  'stats-dia': (el) => {
    const k = ui.statsDia || diaKey();
    const n = diaKey(addDias(keyParaData(k), Number(el.dataset.d)));
    if (n > diaKey()) return;
    ui.statsDia = n;
    render();
  },
  'stats-sem': (el) => {
    ui.statsSemana = Math.min(0, ui.statsSemana + Number(el.dataset.d));
    render();
  },
  'stats-mes': (el) => {
    ui.statsMes = Math.min(0, ui.statsMes + Number(el.dataset.d));
    render();
  }
});
