'use strict';
// =====================================================================
// app/consultas.js: Consultas: perguntas sobre os dados, sem mudar nada. Quanto estudou num dia
// ou numa semana, a meta do dia, os dias estudados e a sequência.
// =====================================================================

// o texto é uma data "AAAA-MM-DD"?
const ehData = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
// tarefas de plano sem datas: aAgendar marca que vieram desse tipo de plano; sem data, estão esperando ser agendadas
const semAgenda = (t) => !!t.aAgendar && !ehData(t.data);
// ordem das tarefas de um plano: semana, sessão e posição no arquivo
const ordemPlano = (a, b) =>
  (a.semana == null ? 1e6 : a.semana) - (b.semana == null ? 1e6 : b.semana) ||
  (a.sessao == null ? 1e6 : a.sessao) - (b.sessao == null ? 1e6 : b.sessao) ||
  (a.ordem || 0) - (b.ordem || 0);
// de qual plano a tarefa veio (pelo começo do id)
function planoDaTarefa(t) {
  let achou = null;
  (S.planos || []).forEach((p) => {
    if (t.id.indexOf(p.base) === 0 && (!achou || p.base.length > achou.base.length)) achou = p;
  });
  return achou;
}
// o id (de tarefa ou de lápide) é deste plano? Começar com o base não basta: o plano "a"
// (base "plano-a-") também casaria com "plano-a-b-3", do plano "a-b". Vale o base mais longo.
function doPlano(id, base) {
  id = String(id);
  if (id.indexOf(base) !== 0) return false;
  return !(S.planos || []).some(
    (p) => p.base.length > base.length && id.indexOf(p.base) === 0
  );
}
// acha um assunto e a categoria dele pelo id
function acharAssunto(id) {
  for (const c of S.categorias) {
    const a = c.assuntos.find((x) => x.id === id);
    if (a) return { assunto: a, cat: c };
  }
  return null;
}
// cor da categoria da sessão
function corSessao(s) {
  const c = S.categorias.find((x) => x.id === s.categoriaId);
  return c ? c.cor : s.cor || '#5F5E5A';
}
// nome da categoria da sessão
function nomeCatSessao(s) {
  const c = S.categorias.find((x) => x.id === s.categoriaId);
  return c ? c.nome : s.categoriaNome || 'Sem categoria';
}
// nome do assunto da sessão
function nomeAssuntoSessao(s) {
  const a = acharAssunto(s.assuntoId);
  return a ? a.assunto.nome : s.assuntoNome || 'Assunto removido';
}

// sessões que começaram entre dois momentos
function sessoesEntre(ini, fim) {
  return S.sessoes.filter((s) => s.inicio >= ini && s.inicio < fim);
}
// soma o tempo (em segundos) de uma lista de sessões
function somaSeg(lista) {
  return lista.reduce((t, s) => t + (s.duracaoSeg || 0), 0);
}

// inclui a sessão em andamento (ao vivo)
function vivoSeg(filtro) {
  if (!S.atual) return 0;
  if (filtro && !filtro(S.atual)) return 0;
  return estudadoAgora(Date.now());
}
// tempo estudado num dia (com a sessão em andamento, se pedir)
function totalDiaSeg(key, comVivo) {
  const ini = keyParaData(key).getTime(),
    fim = addDias(keyParaData(key), 1).getTime();
  let t = somaSeg(sessoesEntre(ini, fim));
  if (comVivo && S.atual && diaKey(S.atual.inicio) === key) t += vivoSeg();
  return t;
}
// tempo estudado de um assunto num dia
function totalAssuntoDia(assuntoId, key) {
  const ini = keyParaData(key).getTime(),
    fim = addDias(keyParaData(key), 1).getTime();
  let t = somaSeg(sessoesEntre(ini, fim).filter((s) => s.assuntoId === assuntoId));
  if (S.atual && S.atual.assuntoId === assuntoId && diaKey(S.atual.inicio) === key) t += vivoSeg();
  return t;
}
// tempo estudado de uma categoria numa semana
function totalCatSemana(catId, segundaData) {
  const ini = segundaData.getTime(),
    fim = addDias(segundaData, 7).getTime();
  let t = somaSeg(sessoesEntre(ini, fim).filter((s) => s.categoriaId === catId));
  if (S.atual && S.atual.categoriaId === catId && S.atual.inicio >= ini && S.atual.inicio < fim)
    t += vivoSeg();
  return t;
}

// meta do dia: a mesma todos os dias, ou uma para cada dia da semana (segunda = 0)
function metaMin(key) {
  const m = S.metas;
  if (Array.isArray(m.porDia) && m.porDia.length === 7)
    return m.porDia[(keyParaData(key).getDay() + 6) % 7] || 0;
  return m.diariaMin || 0;
}
// meta do dia em segundos
const metaSeg = (key) => metaMin(key) * 60;

// dias em que estudou (os que bateram o mínimo para contar)
function diasEstudados() {
  const set = new Set();
  const porDia = {};
  S.sessoes.forEach((s) => {
    const k = diaKey(s.inicio);
    porDia[k] = (porDia[k] || 0) + s.duracaoSeg;
  });
  Object.keys(porDia).forEach((k) => {
    if (porDia[k] >= 60) set.add(k);
  });
  return set;
}
// quantos dias seguidos de estudo até hoje
function sequenciaAtual() {
  const set = diasEstudados();
  let d = new Date();
  if (!set.has(diaKey(d))) d = addDias(d, -1);
  let n = 0;
  while (set.has(diaKey(d))) {
    n++;
    d = addDias(d, -1);
  }
  return n;
}
// a maior sequência de dias seguidos num período
function maiorSequencia(set, de, ate) {
  const dias = Array.from(set)
    .filter((k) => (!de || k >= de) && (!ate || k <= ate))
    .sort();
  let melhor = 0,
    atual = 0,
    ant = null;
  dias.forEach((k) => {
    if (ant && diaKey(addDias(keyParaData(ant), 1)) === k) atual++;
    else atual = 1;
    melhor = Math.max(melhor, atual);
    ant = k;
  });
  return melhor;
}
