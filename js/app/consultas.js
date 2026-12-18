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
// ---------- 1.14: ligações entre páginas, assuntos, tarefas e prazos ----------
// Campos novos (todos opcionais; dados antigos continuam valendo):
//   página: assuntoId, fixada, revisarEm ("AAAA-MM-DD")
//   tarefa: paginaId, subtarefas [{ id, texto, feita }]
//   prazo:  paginaId
// As ligações não são apagadas quando o assunto ou a página somem: quem lê confere se o outro
// lado ainda existe. Assim um assunto devolvido pelo "Recuperar" (ou uma página que volta de
// outro aparelho) reaparece já ligado, e apagar um assunto não precisa regravar páginas.

// a página existe e não foi apagada? (as páginas só existem depois que os cadernos carregam)
function paginaViva(id) {
  if (!id || typeof paginas === 'undefined') return null;
  const p = paginas.get(id);
  return p && !p.apagado ? p : null;
}
// o assunto da página ({ assunto, cat }), ou null se ela não tem ou o assunto sumiu
function assuntoDaPagina(p) {
  return p && p.assuntoId ? acharAssunto(p.assuntoId) : null;
}
// a página ligada a uma tarefa ou a um prazo, ou null
const paginaDaTarefa = (t) => paginaViva(t && t.paginaId);
// páginas (não apagadas) de um assunto, das mexidas por último às mais antigas
function paginasDoAssunto(assuntoId) {
  if (!assuntoId || typeof paginas === 'undefined') return [];
  return Array.from(paginas.values())
    .filter((p) => !p.apagado && p.assuntoId === assuntoId)
    .sort((a, b) => (b.atualizadoEm || 0) - (a.atualizadoEm || 0));
}
// tarefas ligadas a uma página
const tarefasDaPagina = (paginaId) => S.tarefas.filter((t) => t.paginaId === paginaId);
// prazos ligados a uma página
const prazosDaPagina = (paginaId) => S.prazos.filter((p) => p.paginaId === paginaId);
// tempo de um assunto: hoje, nesta semana e no total (em segundos), e o início da última sessão
function tempoDoAssunto(assuntoId) {
  const hoje = keyParaData(diaKey()).getTime(),
    seg = segunda(new Date()).getTime();
  const r = { hoje: 0, semana: 0, total: 0, ultima: 0 };
  S.sessoes.forEach((s) => {
    if (s.assuntoId !== assuntoId) return;
    const d = s.duracaoSeg || 0;
    r.total += d;
    if (s.inicio >= seg) r.semana += d;
    if (s.inicio >= hoje) r.hoje += d;
    if (s.inicio > r.ultima) r.ultima = s.inicio;
  });
  if (S.atual && S.atual.assuntoId === assuntoId) {
    const v = vivoSeg();
    r.total += v;
    if (S.atual.inicio >= seg) r.semana += v;
    if (S.atual.inicio >= hoje) r.hoje += v;
    r.ultima = Math.max(r.ultima, S.atual.inicio);
  }
  return r;
}
// páginas marcadas para revisar até hoje (inclui as atrasadas), da mais atrasada à mais nova
function paginasParaRevisar() {
  if (typeof paginas === 'undefined') return [];
  const hoje = diaKey();
  return Array.from(paginas.values())
    .filter((p) => !p.apagado && ehData(p.revisarEm) && p.revisarEm <= hoje)
    .sort((a, b) => (a.revisarEm < b.revisarEm ? -1 : a.revisarEm > b.revisarEm ? 1 : 0));
}
// quantas subtarefas a tarefa tem e quantas estão feitas
function contaSubtarefas(t) {
  const l = Array.isArray(t && t.subtarefas) ? t.subtarefas : [];
  return { total: l.length, feitas: l.filter((x) => x.feita).length };
}
// base de um plano criado no app: "plano-app<uid>-". O uid só tem letras e números, então
// nenhum outro base começa com este (e o doPlano continua certo)
const basePlanoNovo = () => 'plano-app' + uid() + '-';
// id de uma tarefa nova dentro de um plano que já existe. Não usa "base + número" porque o
// número pode ser o de uma tarefa removida (lápide em S.removidos) e ela sumiria na junção;
// nem pode ser reaproveitado ao reimportar o arquivo
const idTarefaDoPlano = (base) => base + 'n' + uid();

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
