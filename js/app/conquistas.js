'use strict';
// =====================================================================
// app/conquistas.js: XP, níveis e medalhas: quanto XP cada sessão vale, o título de cada nível,
// as medalhas, o aviso de medalha nova e a tela Conquistas.
// =====================================================================

const XP_POMODORO = 5,
  XP_META_DIA = 20,
  XP_META_SEMANA = 50;
const TITULOS = [
  'Semente',
  'Broto',
  'Muda',
  'Folhagem',
  'Flor',
  'Árvore jovem',
  'Árvore',
  'Bosque',
  'Floresta',
  'Floresta antiga',
  'Floresta lendária'
];

// XP de uma sessão: 1 por minuto + bônus por pomodoro
function xpSessao(s) {
  return Math.floor((s.duracaoSeg || 0) / 60) + XP_POMODORO * (s.pomodoros || 0);
}

// XP total, somando sessões, metas batidas e extras
function resumoXP() {
  let xp = 0;
  const porDia = {},
    porSemCat = {};
  S.sessoes.forEach((s) => {
    xp += xpSessao(s);
    const d = diaKey(s.inicio);
    porDia[d] = (porDia[d] || 0) + s.duracaoSeg;
    const k = semanaKey(s.inicio) + '|' + s.categoriaId;
    porSemCat[k] = (porSemCat[k] || 0) + s.duracaoSeg;
  });
  let diasMeta = 0,
    semanasMeta = 0;
  Object.keys(porDia).forEach((d) => {
    const meta = metaSeg(d);
    if (meta > 0 && porDia[d] >= meta) {
      diasMeta++;
      xp += XP_META_DIA;
    }
  });
  Object.keys(porSemCat).forEach((k) => {
    const cat = S.categorias.find((c) => c.id === k.split('|')[1]);
    if (cat && cat.metaSemanalMin > 0 && porSemCat[k] >= cat.metaSemanalMin * 60) {
      semanasMeta++;
      xp += XP_META_SEMANA;
    }
  });
  (S.xpExtra || []).forEach((x) => {
    xp += x.xp || 0;
  });
  return { xp, diasMeta, semanasMeta, porDia };
}
// quanto XP falta para passar do nível n
const xpParaSubir = (n) => 100 + 50 * (n - 1);
// nível, XP dentro do nível e título, a partir do XP total
function nivelDe(xp) {
  let n = 1,
    resto = xp;
  while (resto >= xpParaSubir(n)) {
    resto -= xpParaSubir(n);
    n++;
  }
  return {
    nivel: n,
    atual: resto,
    prox: xpParaSubir(n),
    titulo: TITULOS[Math.min(n - 1, TITULOS.length - 1)],
    proxTitulo: TITULOS[Math.min(n, TITULOS.length - 1)]
  };
}

const CONQUISTAS = [
  {
    id: 'primeira',
    nome: 'Primeira sessão',
    desc: 'Concluir uma sessão',
    ic: 'play',
    cor: 'roxo',
    ok: (c) => c.sessoes >= 1
  },
  {
    id: 'meta1',
    nome: '1ª meta batida',
    desc: 'Bater a meta do dia',
    ic: 'check',
    cor: 'verde',
    ok: (c) => c.diasMeta >= 1
  },
  {
    id: 'seq5',
    nome: '5 dias seguidos',
    desc: 'Estudar 5 dias sem pular',
    ic: 'flame',
    cor: 'amarelo',
    ok: (c) => c.seqMax >= 5
  },
  {
    id: 'pomo10',
    nome: '10 pomodoros',
    desc: 'Completar 10 pomodoros',
    ic: 'tomate',
    cor: 'rosa',
    ok: (c) => c.pomodoros >= 10
  },
  {
    id: 'h10',
    nome: '10 horas',
    desc: '10 horas no total',
    ic: 'clock',
    cor: 'roxo',
    ok: (c) => c.horas >= 10
  },
  {
    id: 'diario10',
    nome: 'Diário em dia',
    desc: '10 anotações no diário',
    ic: 'livro',
    cor: 'verde',
    ok: (c) => c.notas >= 10
  },
  {
    id: 'metasem',
    nome: 'Semana cheia',
    desc: 'Bater a meta semanal de uma categoria',
    ic: 'star',
    cor: 'amarelo',
    ok: (c) => c.semanasMeta >= 1
  },
  {
    id: 'explorar',
    nome: 'Exploração',
    desc: '3 categorias na mesma semana',
    ic: 'bussola',
    cor: 'rosa',
    ok: (c) => c.catsSemana >= 3
  },
  {
    id: 'maratona',
    nome: 'Maratona',
    desc: '4 horas num só dia',
    ic: 'raio',
    cor: 'amarelo',
    ok: (c) => c.maxDia >= 4 * 3600
  },
  {
    id: 'cedo',
    nome: 'Começo cedo',
    desc: 'Estudar antes das 7h',
    ic: 'sun',
    cor: 'amarelo',
    ok: (c) => c.cedo
  },
  {
    id: 'coruja',
    nome: 'Coruja',
    desc: 'Estudar depois das 23h',
    ic: 'moon',
    cor: 'roxo',
    ok: (c) => c.tarde
  },
  {
    id: 'h50',
    nome: '50 horas',
    desc: '50 horas no total',
    ic: 'clock',
    cor: 'verde',
    ok: (c) => c.horas >= 50
  },
  {
    id: 'seq30',
    nome: '30 dias seguidos',
    desc: 'Um mês sem pular',
    ic: 'flame',
    cor: 'rosa',
    ok: (c) => c.seqMax >= 30
  },
  {
    id: 'pomo100',
    nome: '100 pomodoros',
    desc: 'Completar 100 pomodoros',
    ic: 'tomate',
    cor: 'roxo',
    ok: (c) => c.pomodoros >= 100
  },
  {
    id: 'h100',
    nome: '100 horas',
    desc: '100 horas no total',
    ic: 'trofeu',
    cor: 'amarelo',
    ok: (c) => c.horas >= 100
  }
];
const COR_MEDALHA = {
  roxo: ['#ECE9FF', '#4A3CC9'],
  verde: ['#DDF3EC', '#0E6B55'],
  amarelo: ['#FFF1DC', '#B36A00'],
  rosa: ['#FBE3ED', '#A3315F']
};
// números usados para conferir as medalhas
function contextoConquistas() {
  const r = resumoXP();
  const catsPorSemana = {};
  let cedo = false,
    tarde = false;
  S.sessoes.forEach((s) => {
    const k = semanaKey(s.inicio);
    (catsPorSemana[k] = catsPorSemana[k] || new Set()).add(s.categoriaId);
    const h = new Date(s.inicio).getHours();
    if (h < 7 && h >= 4) cedo = true;
    if (h >= 23 || h < 3) tarde = true;
  });
  return {
    sessoes: S.sessoes.length,
    diasMeta: r.diasMeta,
    semanasMeta: r.semanasMeta,
    seqMax: maiorSequencia(diasEstudados()),
    pomodoros: S.sessoes.reduce((t, s) => t + (s.pomodoros || 0), 0),
    horas: somaSeg(S.sessoes) / 3600,
    notas: S.sessoes.filter((s) => (s.nota || '').trim()).length,
    catsSemana: Math.max(0, ...Object.values(catsPorSemana).map((x) => x.size)),
    maxDia: Math.max(0, ...Object.values(r.porDia)),
    cedo,
    tarde
  };
}
// ids das medalhas já ganhas
function conquistasObtidas() {
  const c = contextoConquistas();
  return CONQUISTAS.filter((q) => q.ok(c)).map((q) => q.id);
}

// a tela Conquistas: nível, XP e medalhas
function telaConquistas() {
  const r = resumoXP();
  const nv = nivelDe(r.xp);
  const obtidas = new Set(conquistasObtidas());
  let h = '<h1>Conquistas</h1>';
  h +=
    '<div class="hero" style="flex-direction:column;align-items:stretch;gap:10px">' +
    '<div class="row" style="gap:14px">' +
    '<div class="logo" style="width:60px;height:60px;border-radius:18px;font-family:Fredoka,sans-serif;font-weight:600;font-size:28px">' +
    nv.nivel +
    '</div><div><div class="display" style="font-size:20px">' +
    nv.titulo +
    '</div><div class="small muted">Próximo: nível ' +
    (nv.nivel + 1) +
    ' · ' +
    nv.proxTitulo +
    '</div></div></div>' +
    '<div class="barra" style="height:10px;background:#7D70E6"><div style="width:' +
    ((100 * nv.atual) / nv.prox).toFixed(1) +
    '%;background:#FFC46B"></div></div><div class="small muted">' +
    nv.atual +
    ' / ' +
    nv.prox +
    ' XP · faltam ' +
    (nv.prox - nv.atual) +
    ' XP · total ' +
    r.xp +
    ' XP</div></div>';
  h +=
    '<div class="card col" style="gap:6px;font-size:14px">' +
    '<div class="bold" style="font-size:15px">Como ganhar XP</div>' +
    [
      ['Cada minuto estudado', '+1 XP'],
      ['Cada pomodoro completo', '+' + XP_POMODORO + ' XP'],
      ['Bater a meta do dia', '+' + XP_META_DIA + ' XP'],
      ['Bater a meta semanal de uma categoria', '+' + XP_META_SEMANA + ' XP']
    ]
      .map(
        (x) =>
          '<div class="row between"><span>' +
          x[0] +
          '</span><b style="color:var(--amarelo-texto)">' +
          x[1] +
          '</b></div>'
      )
      .join('') +
    '</div>';
  h +=
    '<div class="row between" style="align-items:baseline"><h2>Medalhas</h2><span class="small muted">' +
    obtidas.size +
    ' de ' +
    CONQUISTAS.length +
    '</span></div><div class="medalhas">';
  CONQUISTAS.forEach((q) => {
    const ok = obtidas.has(q.id),
      c = COR_MEDALHA[q.cor];
    h +=
      '<div class="medalha ' +
      (ok ? '' : 'bloq') +
      '"><div class="ic" style="' +
      (ok ? 'background:' + c[0] + ';color:' + c[1] : '') +
      '">' +
      svg(ok ? I[q.ic] : I.lock) +
      '</div><span>' +
      esc(q.nome) +
      '</span><span class="desc">' +
      esc(q.desc) +
      '</span></div>';
  });
  h += '</div>';
  return h;
}

// ---------- aviso de medalha e nível novos ----------
function verificarNovidades(xpAntes, nivelAntes) {
  const nv = nivelDe(resumoXP().xp);
  const novas = conquistasObtidas().filter((id) => !S.conquistasVistas.includes(id));
  if (novas.length) {
    S.conquistasVistas = S.conquistasVistas.concat(novas);
    salvar();
    const q = CONQUISTAS.find((x) => x.id === novas[0]);
    setTimeout(() => toast('Nova medalha: ' + q.nome + '!'), 2800);
  }
  if (nv.nivel > nivelAntes)
    setTimeout(
      () => toast('Subiu para o nível ' + nv.nivel + ' · ' + nv.titulo + '!'),
      novas.length ? 5600 : 2800
    );
}
