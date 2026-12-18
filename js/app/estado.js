'use strict';
// =====================================================================
// app/estado.js: Configuração (Supabase, versão) e o estado S: o objeto com todos os dados
// (categorias, sessões, tarefas, hábitos, prazos...). Carrega e salva no aparelho (localStorage)
// e junta os dados de dois aparelhos (mesclar), sem perder nada.
// =====================================================================

const CFG = window.ESTUDOS_CONFIG || {};
const SYNC_ATIVO = !!(CFG.supabaseUrl && CFG.supabaseKey);
const VERSAO = '1.14.0';
const BASE_CHAVE = 'estudos:v1';

// ---------- Estado ----------
function estadoInicial() {
  const c1 = uid(),
    c2 = uid(),
    c3 = uid();
  return {
    versao: 1,
    atualizadoEm: 0,
    perfil: { nome: '' },
    categorias: [
      {
        id: c1,
        nome: 'Faculdade',
        cor: '#5B4BDB',
        metaSemanalMin: 300,
        assuntos: [
          { id: uid(), nome: 'TCC' },
          { id: uid(), nome: 'Estágio' }
        ]
      },
      {
        id: c2,
        nome: 'Férias',
        cor: '#138A6E',
        metaSemanalMin: 240,
        assuntos: [{ id: uid(), nome: 'Projeto de férias' }]
      },
      {
        id: c3,
        nome: 'Hobby',
        cor: '#C2417A',
        metaSemanalMin: 0,
        assuntos: [{ id: uid(), nome: 'Desenho' }]
      }
    ],
    sessoes: [],
    tarefas: [],
    removidos: [],
    cadernos: [],
    xpExtra: [],
    prazos: [],
    habitos: [],
    metas: { diariaMin: 180 },
    config: {
      pomodoro: { foco: 25, pausa: 5, longa: 15, ciclos: 4 },
      lembrete: { ativo: false, hora: '20:00' },
      telaLigada: true,
      alarme: true
    },
    atual: null,
    pendente: null,
    avisos: { lembrete: '', localFechado: false, prazos: {}, resumoFechado: '' },
    conquistasVistas: [],
    // 1.13: contagens para as conquistas que o app não guardava antes (acertos nos
    // flashcards, baralhos gabaritados, revisões, reações mandadas, maior número de amigos)
    // e os dias em que a revisão do dia foi zerada (diasZerados)
    contadores: {}
  };
}

// completa um estado antigo ou incompleto com os valores padrão
function normalizar(s) {
  const base = estadoInicial();
  s = s || {};
  const r = Object.assign({}, base, s);
  r.perfil = Object.assign({}, base.perfil, s.perfil);
  r.metas = Object.assign({}, base.metas, s.metas);
  r.config = Object.assign({}, base.config, s.config);
  r.config.pomodoro = Object.assign({}, base.config.pomodoro, (s.config || {}).pomodoro);
  r.config.lembrete = Object.assign({}, base.config.lembrete, (s.config || {}).lembrete);
  r.config.lembretePrazo = Object.assign(
    { ativo: false, hora: '09:00' },
    (s.config || {}).lembretePrazo
  );
  r.config.lembreteHabito = Object.assign(
    { ativo: false, hora: '21:00' },
    (s.config || {}).lembreteHabito
  );
  r.avisos = Object.assign({}, base.avisos, s.avisos);
  r.contadores = Object.assign({}, s.contadores);
  [
    'sessoes',
    'tarefas',
    'removidos',
    'conquistasVistas',
    'cadernos',
    'xpExtra',
    'prazos',
    'habitos'
  ].forEach((k) => {
    if (!Array.isArray(r[k])) r[k] = [];
  });
  if (!Array.isArray(r.categorias)) r.categorias = base.categorias;
  return r;
}

let chave = BASE_CHAVE;
let S = null;

// lê o estado guardado no aparelho (ou cria um novo)
function carregar() {
  try {
    const t = localStorage.getItem(chave);
    if (t) return normalizar(JSON.parse(t));
  } catch (e) {
    /* armazenamento indisponível */
  }
  return estadoInicial();
}
// grava o estado no aparelho
function gravarLocal() {
  try {
    localStorage.setItem(chave, JSON.stringify(S));
  } catch (e) {
    /* cheio ou bloqueado */
  }
}
// grava o estado e agenda o envio para a nuvem
function salvar() {
  S.atualizadoEm = Date.now();
  gravarLocal();
  Sync.agendar();
}

// Junta dois estados (de aparelhos diferentes) sem perder sessões nem tarefas.
function mesclar(a, b) {
  a = normalizar(a);
  b = normalizar(b);
  const novo = (b.atualizadoEm || 0) > (a.atualizadoEm || 0) ? b : a;
  const velho = novo === a ? b : a;
  const removidos = Array.from(new Set([].concat(a.removidos, b.removidos))).slice(-2000);
  const fora = new Set(removidos);
  const unir = (k) => {
    const mapa = new Map();
    velho[k].forEach((x) => mapa.set(x.id, x));
    novo[k].forEach((x) => mapa.set(x.id, x));
    return Array.from(mapa.values()).filter((x) => !fora.has(x.id));
  };
  const r = JSON.parse(JSON.stringify(novo));
  r.sessoes = unir('sessoes').sort((x, y) => x.inicio - y.inicio);
  // tarefas: em cada uma vale a mudança mais recente (marcar feita, agendar, desagendar), venha do aparelho que vier
  const mt = new Map();
  velho.tarefas.forEach((x) => mt.set(x.id, x));
  novo.tarefas.forEach((x) => {
    const v = mt.get(x.id);
    if (!v || (x.atualizadoEm || 0) >= (v.atualizadoEm || 0)) mt.set(x.id, x);
  });
  r.tarefas = Array.from(mt.values()).filter((x) => !fora.has(x.id));
  r.xpExtra = unir('xpExtra');
  const mpz = new Map();
  [].concat(a.prazos, b.prazos).forEach((x) => {
    const v = mpz.get(x.id);
    if (!v || (x.atualizadoEm || 0) >= (v.atualizadoEm || 0)) mpz.set(x.id, x);
  });
  r.prazos = Array.from(mpz.values()).filter((x) => !fora.has(x.id));
  const mhb = new Map();
  [].concat(a.habitos, b.habitos).forEach((x) => {
    const v = mhb.get(x.id);
    if (!v || (x.atualizadoEm || 0) >= (v.atualizadoEm || 0)) mhb.set(x.id, x);
  });
  r.habitos = Array.from(mhb.values())
    .filter((x) => !fora.has(x.id))
    .sort((x, y) => (x.criadoEm || 0) - (y.criadoEm || 0));
  const mp = new Map();
  [].concat(a.planos || [], b.planos || []).forEach((x) => mp.set(x.base, x));
  // planos removidos deixam a lápide com o base (1.13.2)
  r.planos = Array.from(mp.values()).filter((x) => !fora.has(x.base));
  const mapaC = new Map();
  [].concat(a.cadernos, b.cadernos).forEach((c) => {
    const x = mapaC.get(c.id);
    if (!x || (c.atualizadoEm || 0) > (x.atualizadoEm || 0)) mapaC.set(c.id, c);
  });
  r.cadernos = Array.from(mapaC.values()).sort((x, y) => (x.criadoEm || 0) - (y.criadoEm || 0));
  r.removidos = removidos;
  r.conquistasVistas = Array.from(new Set([].concat(a.conquistasVistas, b.conquistasVistas)));
  // 1.13: nas contagens vale o maior número dos dois aparelhos; os dias zerados se juntam
  r.contadores = {};
  new Set(Object.keys(a.contadores).concat(Object.keys(b.contadores))).forEach((k) => {
    const x = a.contadores[k],
      y = b.contadores[k];
    r.contadores[k] =
      Array.isArray(x) || Array.isArray(y)
        ? Array.from(new Set([].concat(x || [], y || [])))
            .sort()
            .slice(-400)
        : Math.max(x || 0, y || 0);
  });
  r.atualizadoEm = Math.max(a.atualizadoEm || 0, b.atualizadoEm || 0);
  return r;
}
