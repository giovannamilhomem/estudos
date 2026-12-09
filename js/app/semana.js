'use strict';
// =====================================================================
// app/semana.js: Resumo da semana: os números da semana, a frase, o cartão do Início e a imagem
// para compartilhar.
// =====================================================================

// números da semana: total, dias, assuntos, comparação com a anterior
function dadosSemana(seg) {
  const ini = seg.getTime(),
    fim = addDias(seg, 7).getTime();
  const ses = sessoesEntre(ini, fim);
  const total = somaSeg(ses);
  const segAnt = addDias(seg, -7);
  const totalAnt = somaSeg(sessoesEntre(segAnt.getTime(), ini));
  const dias = [];
  for (let i = 0; i < 7; i++) {
    const k = diaKey(addDias(seg, i));
    dias.push({ k, seg: totalDiaSeg(k, false), meta: metaSeg(k) });
  }
  const melhor = dias.reduce((m, d) => (d.seg > m.seg ? d : m), dias[0]);
  const porAssunto = {},
    porCat = {};
  ses.forEach((s) => {
    porAssunto[s.assuntoId] = (porAssunto[s.assuntoId] || 0) + s.duracaoSeg;
    porCat[s.categoriaId] = (porCat[s.categoriaId] || 0) + s.duracaoSeg;
  });
  const topAssId = Object.keys(porAssunto).sort((a, b) => porAssunto[b] - porAssunto[a])[0];
  const topAss = topAssId ? acharAssunto(topAssId) : null;
  const cats = S.categorias
    .map((c) => ({ c, seg: porCat[c.id] || 0 }))
    .filter((x) => x.seg > 0)
    .sort((a, b) => b.seg - a.seg);
  const pomos = ses.reduce((n, s) => n + (s.pomodoros || 0), 0);
  const kIni = diaKey(seg),
    kFim = diaKey(addDias(seg, 6));
  const tarefas = S.tarefas.filter((t) => ehData(t.data) && t.data >= kIni && t.data <= kFim);
  const prazos = (S.prazos || []).filter((p) => p.data >= kIni && p.data <= kFim);
  const diasMeta = dias.filter((d) => d.meta && d.seg >= d.meta).length;
  const comMeta = dias.filter((d) => d.meta).length;
  const catsMeta = S.categorias.filter(
    (c) => c.metaSemanalMin && (porCat[c.id] || 0) >= c.metaSemanalMin * 60
  ).length;
  const xp = Math.floor(total / 60) + pomos * 5 + diasMeta * 20 + catsMeta * 50;
  return {
    seg,
    total,
    totalAnt,
    dias,
    melhor,
    topAss,
    topAssSeg: topAssId ? porAssunto[topAssId] : 0,
    cats,
    pomos,
    sessoes: ses.length,
    tarefas,
    tarefasFeitas: tarefas.filter((t) => t.feita).length,
    prazos,
    prazosFeitos: prazos.filter((p) => p.feito).length,
    diasMeta,
    comMeta,
    xp,
    diasEstudo: dias.filter((d) => d.seg >= 60).length
  };
}
// texto da semana: "7 a 13 de dezembro"
const rotuloSemana = (seg) => {
  const f = addDias(seg, 6);
  return (
    seg.getDate() +
    (seg.getMonth() !== f.getMonth() ? ' de ' + MESES[seg.getMonth()] : '') +
    ' a ' +
    f.getDate() +
    ' de ' +
    MESES[f.getMonth()]
  );
};
// frase do resumo, conforme o desempenho
function fraseSemana(d) {
  if (!d.total) return 'Semana de descanso. Na próxima, que tal começar com um pomodoro?';
  if (d.totalAnt && d.total > d.totalAnt * 1.1)
    return 'Você estudou mais que na semana passada. Continue assim!';
  if (d.diasEstudo >= 5) return 'Estudou em ' + d.diasEstudo + ' dias. Constância é tudo!';
  if (d.totalAnt && d.total < d.totalAnt * 0.7)
    return 'Semana mais leve que a anterior. Tudo bem: o importante é voltar.';
  return 'Cada minuto conta. Boa semana!';
}
// semana que o resumo mostra: domingo = semana atual; segunda e terça = semana passada
function semanaDoCartao() {
  const hoje = new Date(),
    dia = hoje.getDay();
  if (dia === 0) return 0;
  if (dia === 1 || dia === 2) return -1;
  return null;
}
// cartão do resumo da semana passada no Início
function cardResumoInicio() {
  const off = semanaDoCartao();
  if (off === null) return '';
  const seg = addDias(segunda(new Date()), 7 * off);
  if (S.avisos.resumoFechado === diaKey(seg)) return '';
  const d = dadosSemana(seg);
  if (!d.total && off === 0) return '';
  return (
    '<div class="card resumo-card"><a href="#semana" data-a="abrir-resumo" data-v="' +
    off +
    '" class="row" style="gap:12px;color:inherit;text-decoration:none;flex:1">' +
    '<span class="resumo-ic" aria-hidden="true">' +
    svg(I.resumo, 22) +
    '</span>' +
    '<span style="flex:1"><span class="bold">' +
    (off === 0 ? 'Sua semana até agora' : 'Resumo da semana passada') +
    '</span><br><span class="small muted">' +
    fmtDur(d.total) +
    ' estudados · ' +
    d.diasEstudo +
    (d.diasEstudo === 1 ? ' dia' : ' dias') +
    '</span></span>' +
    svg(I.chevR, 18) +
    '</a>' +
    '<button class="icon-btn" style="width:32px;height:32px;background:transparent" data-a="fechar-resumo" data-k="' +
    diaKey(seg) +
    '" aria-label="Fechar resumo">' +
    svg(I.x, 16) +
    '</button></div>'
  );
}
// a tela Resumo da semana
function telaSemana() {
  const off =
    ui.resumoOff == null ? (semanaDoCartao() == null ? 0 : semanaDoCartao()) : ui.resumoOff;
  const seg = addDias(segunda(new Date()), 7 * off);
  const d = dadosSemana(seg);
  let h =
    '<div class="row"><a class="icon-btn" href="#stats" aria-label="Voltar">' +
    svg(I.back) +
    '</a><h1>Resumo da semana</h1></div>';
  h += navPeriodo('resumo-sem', rotuloSemana(seg), off < 0);
  const dif = d.totalAnt ? Math.round((100 * (d.total - d.totalAnt)) / d.totalAnt) : null;
  h +=
    '<div class="hero resumo-hero col" style="align-items:stretch;gap:6px">' +
    '<div class="small" style="opacity:.85">Total estudado</div>' +
    '<div class="display" style="font-size:40px;line-height:1">' +
    fmtDur(d.total) +
    '</div>' +
    '<div class="small" style="opacity:.9">' +
    (dif === null
      ? d.totalAnt === 0 && d.total
        ? 'Primeira semana com estudo registrado'
        : ''
      : (dif >= 0 ? '▲ ' + dif + '% ' : '▼ ' + -dif + '% ') +
        'em relação à semana anterior (' +
        fmtDur(d.totalAnt) +
        ')') +
    '</div>' +
    '<div class="resumo-dias">' +
    d.dias
      .map(
        (x, i) =>
          '<span class="' +
          (x.seg >= 60 ? 'on' : '') +
          (x.meta && x.seg >= x.meta ? ' meta' : '') +
          '" title="' +
          fmtDur(x.seg) +
          '"><b>' +
          DIAS_CURTOS[i].slice(0, 1).toUpperCase() +
          '</b></span>'
      )
      .join('') +
    '</div>' +
    '<div class="small" style="opacity:.9">' +
    d.diasEstudo +
    ' de 7 dias com estudo' +
    (d.comMeta ? ' · meta batida em ' + d.diasMeta + (d.diasMeta === 1 ? ' dia' : ' dias') : '') +
    '</div></div>';
  const cartao = (rot, val, sub) =>
    '<div class="card resumo-num"><div class="tiny muted">' +
    rot +
    '</div><div class="display" style="font-size:22px">' +
    val +
    '</div>' +
    (sub ? '<div class="tiny muted">' + sub + '</div>' : '') +
    '</div>';
  h +=
    '<div class="grid2">' +
    cartao(
      'Melhor dia',
      d.melhor.seg ? capital(DIAS_LONGOS[keyParaData(d.melhor.k).getDay()]) : '—',
      d.melhor.seg ? fmtDur(d.melhor.seg) : ''
    ) +
    cartao(
      'Mais estudado',
      d.topAss ? esc(d.topAss.assunto.nome) : '—',
      d.topAss ? fmtDur(d.topAssSeg) : ''
    ) +
    cartao('Pomodoros', d.pomos, d.sessoes + (d.sessoes === 1 ? ' sessão' : ' sessões')) +
    cartao(
      'XP da semana',
      '+' + d.xp,
      'sequência atual: ' + sequenciaAtual() + (sequenciaAtual() === 1 ? ' dia' : ' dias')
    ) +
    cartao('Tarefas', d.tarefasFeitas + ' de ' + d.tarefas.length, 'concluídas') +
    cartao(
      'Provas e prazos',
      d.prazos.length ? d.prazosFeitos + ' de ' + d.prazos.length : '—',
      d.prazos.length ? 'cumpridos' : 'nenhum nesta semana'
    ) +
    '</div>';
  if (d.cats.length) {
    const max = d.cats[0].seg;
    h +=
      '<div class="card col" style="gap:8px"><div class="bold">Por categoria</div>' +
      d.cats
        .map((x) => {
          const t = tons(x.c.cor);
          return (
            '<div class="col" style="gap:3px"><div class="row between small"><span class="bold" style="color:' +
            t.escuro +
            '">' +
            esc(x.c.nome) +
            '</span><span class="muted">' +
            fmtDur(x.seg) +
            (x.c.metaSemanalMin ? ' / ' + fmtDur(x.c.metaSemanalMin * 60) : '') +
            '</span></div><div class="barra" style="height:8px;background:' +
            t.claro +
            '"><div style="background:' +
            x.c.cor +
            ';width:' +
            ((100 * x.seg) / max).toFixed(1) +
            '%"></div></div></div>'
          );
        })
        .join('') +
      '</div>';
  }
  h +=
    '<div class="card" style="text-align:center;font-weight:700">' + esc(fraseSemana(d)) + '</div>';
  h +=
    '<button class="btn bloco" data-a="resumo-compartilhar">' +
    svg('<path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', 18) +
    'Compartilhar imagem</button>';
  return h;
}
// imagem do resumo para compartilhar
async function imagemResumo() {
  const off = ui.resumoOff == null ? 0 : ui.resumoOff;
  const seg = addDias(segunda(new Date()), 7 * off);
  const d = dadosSemana(seg);
  const W = 1080,
    H = 1920,
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  const fonte = (peso, px) => peso + ' ' + px + 'px Nunito, "Segoe UI", system-ui, sans-serif';
  const rr = (x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };
  c.fillStyle = '#5B4BDB';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#4A3BC4';
  c.beginPath();
  c.arc(W - 80, 260, 300, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(60, H - 200, 260, 0, Math.PI * 2);
  c.fill();
  try {
    const ic = new Image();
    ic.src = 'icons/icon-192.png';
    await new Promise((ok) => {
      ic.onload = ok;
      ic.onerror = ok;
    });
    rr(90, 120, 120, 120, 30);
    c.save();
    c.clip();
    c.drawImage(ic, 90, 120, 120, 120);
    c.restore();
  } catch (e) {
    /* */
  }
  c.fillStyle = '#FFFFFF';
  c.textBaseline = 'alphabetic';
  c.font = fonte(800, 64);
  c.fillText('Minha semana', 240, 195);
  c.font = fonte(600, 36);
  c.fillStyle = '#DCD8FF';
  c.fillText(rotuloSemana(seg), 240, 245);
  c.fillStyle = '#FFFFFF';
  c.font = fonte(800, 200);
  c.fillText(fmtDur(d.total), 90, 520);
  c.font = fonte(600, 40);
  c.fillStyle = '#DCD8FF';
  c.fillText(
    'estudados' +
      (d.totalAnt
        ? ' · ' +
          (d.total >= d.totalAnt ? '▲ ' : '▼ ') +
          Math.abs(Math.round((100 * (d.total - d.totalAnt)) / d.totalAnt)) +
          '% vs. semana anterior'
        : ''),
    94,
    590
  );
  // dias
  const letras = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
  d.dias.forEach((x, i) => {
    const cx = 150 + i * 130,
      cy = 720;
    c.beginPath();
    c.arc(cx, cy, 50, 0, Math.PI * 2);
    c.fillStyle =
      x.seg >= 60 ? (x.meta && x.seg >= x.meta ? '#FFC46B' : '#FFFFFF') : 'rgba(255,255,255,.18)';
    c.fill();
    c.fillStyle = x.seg >= 60 ? '#3B2FA8' : '#FFFFFF';
    c.font = fonte(800, 40);
    c.textAlign = 'center';
    c.fillText(letras[i], cx, cy + 14);
    c.textAlign = 'left';
  });
  c.fillStyle = '#FFFFFF';
  c.font = fonte(700, 38);
  c.fillText(d.diasEstudo + ' de 7 dias com estudo', 90, 850);
  // cartões
  const itens = [
    [
      'Melhor dia',
      d.melhor.seg ? capital(DIAS_LONGOS[keyParaData(d.melhor.k).getDay()]) : '—',
      d.melhor.seg ? fmtDur(d.melhor.seg) : ''
    ],
    ['Mais estudado', d.topAss ? d.topAss.assunto.nome : '—', d.topAss ? fmtDur(d.topAssSeg) : ''],
    ['Pomodoros', String(d.pomos), d.sessoes + ' sessões'],
    ['Sequência', sequenciaAtual() + (sequenciaAtual() === 1 ? ' dia' : ' dias'), 'seguidos'],
    ['Tarefas', d.tarefasFeitas + '/' + d.tarefas.length, 'concluídas'],
    ['XP', '+' + d.xp, 'nível ' + nivelDe(resumoXP().xp).nivel]
  ];
  itens.forEach((it, i) => {
    const x = 90 + (i % 2) * 460,
      y = 920 + Math.floor(i / 2) * 250;
    c.fillStyle = '#FFFFFF';
    rr(x, y, 440, 220, 36);
    c.fill();
    c.fillStyle = '#6B6880';
    c.font = fonte(700, 32);
    c.fillText(it[0], x + 36, y + 62);
    c.fillStyle = '#1E1B3A';
    c.font = fonte(800, 58);
    let v = it[1];
    while (c.measureText(v).width > 370 && v.length > 4) v = v.slice(0, -2) + '…';
    c.fillText(v, x + 36, y + 140);
    c.fillStyle = '#6B6880';
    c.font = fonte(600, 30);
    c.fillText(it[2], x + 36, y + 188);
  });
  c.fillStyle = '#FFFFFF';
  c.font = fonte(700, 36);
  c.textAlign = 'center';
  const frase = fraseSemana(d);
  const pal = frase.split(' ');
  let linha = '',
    y = 1730;
  const ls = [];
  pal.forEach((w) => {
    if (c.measureText(linha + ' ' + w).width > 880) {
      ls.push(linha);
      linha = w;
    } else linha = (linha + ' ' + w).trim();
  });
  ls.push(linha);
  ls.forEach((l, i) => c.fillText(l, W / 2, y + i * 48 - (ls.length - 1) * 24));
  c.font = fonte(800, 30);
  c.fillStyle = '#DCD8FF';
  c.fillText('Estudos', W / 2, H - 70);
  c.textAlign = 'left';
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const arq = new File([blob], 'minha-semana-' + diaKey(seg) + '.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [arq] })) {
    try {
      await navigator.share({ files: [arq], title: 'Minha semana de estudos' });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = arq.name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1500);
}

// ações dos botões desta parte
Object.assign(acoes, {
  'abrir-resumo': (el) => {
    ui.resumoOff = Number(el.dataset.v) || 0;
    ir('semana');
  },
  'fechar-resumo': (el) => {
    S.avisos.resumoFechado = el.dataset.k;
    salvar();
    render();
  },
  'resumo-sem': (el) => {
    ui.resumoOff = Math.min(0, (ui.resumoOff || 0) + Number(el.dataset.d));
    render();
  },
  'resumo-compartilhar': async () => {
    try {
      await imagemResumo();
    } catch (e) {
      toast('Não deu para criar a imagem');
    }
  }
});
