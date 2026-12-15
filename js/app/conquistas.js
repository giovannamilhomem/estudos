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
  'Floresta lendária',
  // 1.13: fases novas (estações e frutos), até o nível 20; depois dele o título fica o último
  'Fruto',
  'Pomar',
  'Primavera',
  'Verão',
  'Outono',
  'Inverno',
  'Jardim secreto',
  'Árvore da vida',
  'Mundo verde'
];
// o título de um nível (do 20 em diante, o último)
const tituloDoNivel = (n) => TITULOS[clamp(n, 1, TITULOS.length) - 1];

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
// XP para passar do nível n para o n+1. Até o 11: 100, 150, 200... (+50 por nível).
// 1.13: do 11 em diante sobe mais devagar: 800, 1050, 1300... (+250 por nível)
const xpParaSubir = (n) => (n <= 10 ? 100 + 50 * (n - 1) : 800 + 250 * (n - 11));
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
    titulo: tituloDoNivel(n),
    proxTitulo: tituloDoNivel(n + 1)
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
  },

  // ---------- 1.13: conquistas novas (cada conquista vale XP_CONQUISTA) ----------
  // tempo de estudo, para ir mais longe
  {
    id: 'seq60',
    grupo: 'tempo',
    nome: 'Imparável',
    desc: '60 dias seguidos',
    ic: 'flame',
    cor: 'amarelo',
    ok: (c) => c.seqMax >= 60
  },
  {
    id: 'seq365',
    grupo: 'tempo',
    nome: 'Um ano de estudo',
    desc: '365 dias seguidos',
    ic: 'flame',
    cor: 'roxo',
    ok: (c) => c.seqMax >= 365
  },
  {
    id: 'h250',
    grupo: 'tempo',
    nome: '250 horas',
    desc: '250 horas no total',
    ic: 'clock',
    cor: 'rosa',
    ok: (c) => c.horas >= 250
  },
  {
    id: 'h500',
    grupo: 'tempo',
    nome: '500 horas',
    desc: '500 horas no total',
    ic: 'trofeu',
    cor: 'roxo',
    ok: (c) => c.horas >= 500
  },
  {
    id: 'ultra',
    grupo: 'tempo',
    nome: 'Ultramaratona',
    desc: '8 horas num só dia',
    ic: 'raio',
    cor: 'rosa',
    ok: (c) => c.maxDia >= 8 * 3600
  },
  {
    id: 'fimsemana',
    grupo: 'tempo',
    nome: 'Fim de semana produtivo',
    desc: 'Estudar no sábado e no domingo seguidos',
    ic: 'sun',
    cor: 'verde',
    ok: (c) => c.fimDeSemana
  },
  {
    id: 'mescheio',
    grupo: 'tempo',
    nome: 'Mês completo',
    desc: 'Bater a meta do dia em todos os dias de um mês',
    ic: 'cal',
    cor: 'verde',
    ok: (c) => c.mesCompleto
  },
  // planner e tarefas
  {
    id: 'tarefas10',
    grupo: 'planner',
    nome: 'Mãos à obra',
    desc: '10 tarefas feitas',
    ic: 'check',
    cor: 'verde',
    ok: (c) => c.tarefasFeitas >= 10,
    meta: 10,
    val: (c) => c.tarefasFeitas
  },
  {
    id: 'tarefas100',
    grupo: 'planner',
    nome: 'Produtiva',
    desc: '100 tarefas feitas',
    ic: 'check',
    cor: 'roxo',
    ok: (c) => c.tarefasFeitas >= 100,
    meta: 100,
    val: (c) => c.tarefasFeitas
  },
  {
    id: 'dialimpo',
    grupo: 'planner',
    nome: 'Dia limpo',
    desc: 'Terminar todas as tarefas de um dia (pelo menos 3)',
    ic: 'star',
    cor: 'amarelo',
    ok: (c) => c.diaLimpo
  },
  {
    id: 'plano100',
    grupo: 'planner',
    nome: 'Plano cumprido',
    desc: 'Chegar a 100% de um plano de estudos',
    ic: 'trofeu',
    cor: 'verde',
    ok: (c) => c.planoCumprido
  },
  // hábitos
  {
    id: 'hab7',
    grupo: 'habitos',
    nome: 'Criando raízes',
    desc: 'Um hábito 7 dias seguidos',
    ic: 'habito',
    cor: 'verde',
    ok: (c) => c.habSeqMax >= 7,
    meta: 7,
    val: (c) => c.habSeqMax
  },
  {
    id: 'hab30',
    grupo: 'habitos',
    nome: 'Hábito de ferro',
    desc: 'Um hábito 30 dias seguidos',
    ic: 'habito',
    cor: 'roxo',
    ok: (c) => c.habSeqMax >= 30,
    meta: 30,
    val: (c) => c.habSeqMax
  },
  {
    id: 'diaperfeito',
    grupo: 'habitos',
    nome: 'Dia perfeito',
    desc: 'Todos os hábitos de um dia completos (pelo menos 2)',
    ic: 'star',
    cor: 'rosa',
    ok: (c) => c.diaPerfeito
  },
  // flashcards
  {
    id: 'rev1',
    grupo: 'flashcards',
    nome: 'Primeira revisão',
    desc: 'Revisar um baralho de flashcards',
    ic: 'cartoes',
    cor: 'amarelo',
    ok: (c) => c.revisoes >= 1
  },
  {
    id: 'acertos100',
    grupo: 'flashcards',
    nome: 'Memória afiada',
    desc: '100 cartões respondidos com "Acertei"',
    ic: 'cartoes',
    cor: 'roxo',
    ok: (c) => c.acertos >= 100,
    meta: 100,
    val: (c) => c.acertos
  },
  {
    id: 'gabarito',
    grupo: 'flashcards',
    nome: 'Gabarito',
    desc: 'Acertar todos os cartões de um baralho (pelo menos 5)',
    ic: 'star',
    cor: 'verde',
    ok: (c) => c.gabaritos >= 1
  },
  {
    id: 'emdia7',
    grupo: 'flashcards',
    nome: 'Em dia',
    desc: 'Zerar a revisão do dia 7 dias seguidos',
    ic: 'refresh',
    cor: 'rosa',
    ok: (c) => c.zeradosSeq >= 7,
    meta: 7,
    val: (c) => c.zeradosSeq
  },
  // cadernos
  {
    id: 'caderno1',
    grupo: 'cadernos',
    nome: 'Caderno novo',
    desc: 'Criar o primeiro caderno',
    ic: 'caderno',
    cor: 'roxo',
    ok: (c) => c.cadernos >= 1
  },
  {
    id: 'paginas20',
    grupo: 'cadernos',
    nome: 'Escritora',
    desc: '20 páginas escritas',
    ic: 'lapis',
    cor: 'verde',
    ok: (c) => c.paginas >= 20,
    meta: 20,
    val: (c) => c.paginas
  },
  {
    id: 'amao',
    grupo: 'cadernos',
    nome: 'Mão na massa',
    desc: 'Primeira página escrita à mão',
    ic: 'edit',
    cor: 'amarelo',
    ok: (c) => c.aMao
  },
  {
    id: 'mapa1',
    grupo: 'cadernos',
    nome: 'Mapa da mina',
    desc: 'Criar um mapa mental',
    ic: 'bussola',
    cor: 'rosa',
    ok: (c) => c.mapa
  },
  // provas e prazos
  {
    id: 'prova1',
    grupo: 'prazos',
    nome: 'Prevenida',
    desc: 'Cadastrar uma prova',
    ic: 'prazo',
    cor: 'roxo',
    ok: (c) => c.provas >= 1
  },
  {
    id: 'prazos5',
    grupo: 'prazos',
    nome: 'Missão cumprida',
    desc: 'Marcar 5 prazos como feitos',
    ic: 'check',
    cor: 'verde',
    ok: (c) => c.prazosFeitos >= 5,
    meta: 5,
    val: (c) => c.prazosFeitos
  },
  // amigos
  {
    id: 'amigo1',
    grupo: 'amigos',
    nome: 'Turma',
    desc: 'Adicionar o primeiro amigo',
    ic: 'amigos',
    cor: 'amarelo',
    ok: (c) => c.amigos >= 1
  },
  {
    id: 'sala1',
    grupo: 'amigos',
    nome: 'Estudar junto',
    desc: 'Terminar uma sessão na sala de estudo em dupla',
    ic: 'amigos',
    cor: 'roxo',
    ok: (c) => c.sessoesSala >= 1
  },
  {
    id: 'reacoes10',
    grupo: 'amigos',
    nome: 'Torcida',
    desc: 'Mandar 10 reações para amigos',
    ic: 'star',
    cor: 'rosa',
    ok: (c) => c.reacoes >= 10,
    meta: 10,
    val: (c) => c.reacoes
  }
];
// as 15 conquistas de antes são do grupo "tempo de estudo"
CONQUISTAS.forEach((q) => {
  q.grupo = q.grupo || 'tempo';
});
// quanto falta nas que são uma contagem: [meta, valor de agora] (a tela mostra "62 de 100")
const horasInteiras = (c) => Math.floor(c.horas);
[
  ['seq5', 5, (c) => c.seqMax],
  ['seq30', 30, (c) => c.seqMax],
  ['seq60', 60, (c) => c.seqMax],
  ['seq365', 365, (c) => c.seqMax],
  ['pomo10', 10, (c) => c.pomodoros],
  ['pomo100', 100, (c) => c.pomodoros],
  ['h10', 10, horasInteiras],
  ['h50', 50, horasInteiras],
  ['h100', 100, horasInteiras],
  ['h250', 250, horasInteiras],
  ['h500', 500, horasInteiras],
  ['diario10', 10, (c) => c.notas]
].forEach((x) => {
  const q = CONQUISTAS.find((y) => y.id === x[0]);
  q.meta = x[1];
  q.val = x[2];
});
// os grupos, na ordem da tela
const GRUPOS_CONQUISTA = [
  ['tempo', 'Tempo de estudo'],
  ['planner', 'Planner e tarefas'],
  ['habitos', 'Hábitos'],
  ['flashcards', 'Flashcards'],
  ['cadernos', 'Cadernos'],
  ['prazos', 'Provas e prazos'],
  ['amigos', 'Amigos']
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
  const cont = S.contadores || {};
  // 1.13: dias com estudo no sábado e no domingo seguinte
  const fimDeSemana = Object.keys(r.porDia).some(
    (d) =>
      r.porDia[d] >= 60 &&
      keyParaData(d).getDay() === 6 &&
      (r.porDia[diaKey(addDias(keyParaData(d), 1))] || 0) >= 60
  );
  // meta do dia batida em todos os dias de um mês que já terminou (ou termina hoje)
  const hoje = diaKey();
  const meses = new Set(Object.keys(r.porDia).map((d) => d.slice(0, 7)));
  const mesCompleto = Array.from(meses).some((m) => {
    const [ano, mes] = m.split('-').map(Number);
    const ultimo = new Date(ano, mes, 0).getDate();
    if (m + '-' + pad(ultimo) > hoje) return false;
    for (let dia = 1; dia <= ultimo; dia++) {
      const k = m + '-' + pad(dia);
      const meta = metaSeg(k);
      if (meta > 0 && (r.porDia[k] || 0) < meta) return false;
    }
    return true;
  });
  // tarefas: feitas, e um dia com pelo menos 3 tarefas, todas feitas
  const tarefasPorDia = {};
  S.tarefas.forEach((t) => {
    if (!t.data || t.data > hoje) return;
    const x = (tarefasPorDia[t.data] = tarefasPorDia[t.data] || [0, 0]);
    x[0]++;
    if (t.feita) x[1]++;
  });
  const diaLimpo = Object.values(tarefasPorDia).some((x) => x[0] >= 3 && x[0] === x[1]);
  const planoCumprido = (S.planos || []).some((pl) => {
    const p = progressoPlano(pl);
    return p.ts.length > 0 && p.feitas === p.ts.length;
  });
  // hábitos: maior sequência de dias de um hábito, e um dia com todos (pelo menos 2) feitos
  let habSeqMax = 0;
  const feitosPorDia = {};
  (S.habitos || []).forEach((h) => {
    const dias = Object.keys(h.marcas || {}).filter((k) => hbFeito(h, k));
    habSeqMax = Math.max(habSeqMax, maiorSequencia(new Set(dias)));
    dias.forEach((k) => {
      feitosPorDia[k] = (feitosPorDia[k] || 0) + 1;
    });
  });
  const diaPerfeito = Object.keys(feitosPorDia).some((k) => {
    const existiam = (S.habitos || []).filter((h) => hbInicio(h) <= k).length;
    return existiam >= 2 && feitosPorDia[k] >= existiam;
  });
  // cadernos (as páginas ficam no aparelho; enquanto não carregaram, contam zero)
  let paginas = 0,
    aMao = false,
    mapa = false;
  const listaCad = typeof cadernos === 'function' ? cadernos() : [];
  listaCad.forEach((cad) => {
    paginasDe(cad.id).forEach((pg) => {
      paginas++;
      (pg.blocos || []).forEach((b) => {
        if (b.t === 'folha' && (b.tracos || []).length) aMao = true;
        if (b.t === 'mapa') mapa = true;
      });
    });
  });
  // revisões de antes da 1.13 ficaram registradas no XP dos flashcards
  const revAntigas = (S.xpExtra || []).filter((x) => x.motivo === 'Flashcards').length;
  return {
    fimDeSemana,
    mesCompleto,
    tarefasFeitas: S.tarefas.filter((t) => t.feita).length,
    diaLimpo,
    planoCumprido,
    habSeqMax,
    diaPerfeito,
    revisoes: Math.max(cont.revisoes || 0, revAntigas),
    acertos: cont.acertos || 0,
    gabaritos: cont.gabaritos || 0,
    zeradosSeq: maiorSequencia(new Set(cont.diasZerados || [])),
    cadernos: listaCad.length,
    paginas,
    aMao,
    mapa,
    provas: (S.prazos || []).filter((p) => p.tipo === 'prova').length,
    prazosFeitos: (S.prazos || []).filter((p) => p.feito).length,
    amigos: cont.amigos || 0,
    sessoesSala: S.sessoes.filter((x) => x.sala).length,
    reacoes: cont.reacoes || 0,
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
    // 1.13: o desenho da fase no quadrado amarelo (o número foi para o título)
    '<div class="logo nivel-quadro">' +
    desenhoNivel(nv.nivel, 46) +
    '</div><div><div class="display" style="font-size:20px">Nível ' +
    nv.nivel +
    ' · ' +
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
      ['Bater a meta semanal de uma categoria', '+' + XP_META_SEMANA + ' XP'],
      ['Cada medalha ganha', '+' + XP_CONQUISTA + ' XP']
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
  // 1.13: as medalhas separadas por grupo, e quanto falta nas que são uma contagem
  const c = contextoConquistas();
  h +=
    '<div class="row between" style="align-items:baseline"><h2>Medalhas</h2><span class="small muted">' +
    obtidas.size +
    ' de ' +
    CONQUISTAS.length +
    '</span></div>';
  GRUPOS_CONQUISTA.forEach((g) => {
    const lista = CONQUISTAS.filter((q) => q.grupo === g[0]);
    const tem = lista.filter((q) => obtidas.has(q.id)).length;
    h +=
      '<div class="medalhas-grupo"><span>' +
      g[1] +
      '</span><span class="tiny muted">' +
      tem +
      ' de ' +
      lista.length +
      '</span></div><div class="medalhas">';
    lista.forEach((q) => {
      h += medalhaHtml(q, obtidas.has(q.id), c);
    });
    h += '</div>';
  });
  return h;
}
// uma medalha da tela Conquistas (com a barrinha de quanto falta, se ainda não ganhou)
function medalhaHtml(q, ok, c) {
  const cor = COR_MEDALHA[q.cor];
  let falta = '';
  if (!ok && q.meta && q.val) {
    const v = Math.max(0, Math.min(q.meta, q.val(c) || 0));
    falta =
      '<span class="med-prog"><span class="barra"><span style="width:' +
      ((100 * v) / q.meta).toFixed(1) +
      '%"></span></span><span class="tiny">' +
      v +
      ' de ' +
      q.meta +
      '</span></span>';
  }
  return (
    '<div class="medalha ' +
    (ok ? '' : 'bloq') +
    '"><div class="ic" style="' +
    (ok ? 'background:' + cor[0] + ';color:' + cor[1] : '') +
    '">' +
    svg(ok ? I[q.ic] : I.lock) +
    '</div><span>' +
    esc(q.nome) +
    '</span><span class="desc">' +
    esc(q.desc) +
    '</span>' +
    falta +
    '</div>'
  );
}

// ---------- aviso de medalha e nível novos ----------
// 1.13: cada conquista vale XP. O XP fica guardado em S.xpExtra com o id "conq-<id>", então
// se dois aparelhos derem a mesma conquista, a junção dos dados fica com uma só.
const XP_CONQUISTA = 25;
// confere as medalhas: dá o XP das que ainda não deram e avisa das novas
function verificarConquistas(espera) {
  const obtidas = conquistasObtidas();
  const comXP = new Set((S.xpExtra || []).map((x) => x.id));
  const semXP = obtidas.filter((id) => !comXP.has('conq-' + id));
  const novas = obtidas.filter((id) => !S.conquistasVistas.includes(id));
  if (!semXP.length && !novas.length) return 0;
  const nivelAntes = nivelDe(resumoXP().xp).nivel;
  S.xpExtra = S.xpExtra || [];
  semXP.forEach((id) => {
    const q = CONQUISTAS.find((x) => x.id === id);
    S.xpExtra.push({
      id: 'conq-' + id,
      xp: XP_CONQUISTA,
      em: Date.now(),
      motivo: 'Conquista: ' + q.nome
    });
  });
  S.conquistasVistas = S.conquistasVistas.concat(novas);
  salvar();
  if (novas.length) {
    const q = CONQUISTAS.find((x) => x.id === novas[0]);
    const txt =
      novas.length === 1
        ? 'Nova medalha: ' + q.nome + '! +' + XP_CONQUISTA + ' XP'
        : novas.length + ' medalhas novas! +' + novas.length * XP_CONQUISTA + ' XP';
    setTimeout(() => toast(txt), espera || 0);
  }
  avisarNivelNovo(nivelAntes, (espera || 0) + (novas.length ? 2800 : 0));
  return novas.length;
}
// depois de desenhar a tela, confere as medalhas (no máximo uma vez a cada 1,5 s)
let conquistasTimer = 0;
function agendarConquistas() {
  if (conquistasTimer) return;
  conquistasTimer = setTimeout(() => {
    conquistasTimer = 0;
    // não atrapalha a primeira vez nem a tela de entrar
    if (bvMostrar || !$('#view > *')) return;
    verificarConquistas();
  }, 1500);
}
// soma 1 (ou n) numa contagem de S.contadores
function contar(chave, n) {
  S.contadores = S.contadores || {};
  S.contadores[chave] = (S.contadores[chave] || 0) + (n || 1);
  salvar();
}
// guarda o maior valor já visto (ex.: quantos amigos)
function registrarMaximo(chave, n) {
  S.contadores = S.contadores || {};
  if ((S.contadores[chave] || 0) >= n) return;
  S.contadores[chave] = n;
  salvar();
}
// marca hoje como dia em que a revisão dos flashcards foi zerada
function registrarRevisaoZerada() {
  if (cartoesParaHoje().length) return;
  S.contadores = S.contadores || {};
  const dias = S.contadores.diasZerados || [];
  const hoje = diaKey();
  if (dias.includes(hoje)) return;
  S.contadores.diasZerados = dias.concat(hoje).slice(-400);
  salvar();
}
// depois de salvar uma sessão: medalhas e nível novos
function verificarNovidades(xpAntes, nivelAntes) {
  const novas = verificarConquistas(2800);
  // subiu de nível só com o XP da sessão (sem medalha nova no meio)
  avisarNivelNovo(nivelAntes, novas ? 5600 : 2800);
}
