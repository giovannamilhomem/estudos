'use strict';
// =====================================================================
// app/calendario.js: Calendário para escolher data (baseado em Uiverse.io, por dexter-st), nas
// cores do app. Substitui o calendário do navegador. Cada calendário tem um id; o valor vai num
// input escondido.
// =====================================================================

const CDT = {};
const CDT_MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro'
];
// recolhe: o calendário fica fechado e abre ao tocar no campo (fecha sozinho ao escolher o dia)
function cdtNovo(id, k, opc) {
  if (!ehData(k)) k = diaKey();
  const d = keyParaData(k);
  CDT[id] = Object.assign(
    {
      sel: k,
      mes: new Date(d.getFullYear(), d.getMonth(), 1),
      recolhe: false,
      aberto: true,
      prefixo: ''
    },
    opc || {}
  );
  if (CDT[id].recolhe) CDT[id].aberto = false;
}
// "hoje" ou a data curta
const cdtNome = (k) => (k === diaKey() ? 'hoje' : dataCurta(k));
// quantas tarefas e prazos tem no dia escolhido
function cdtResumo(k) {
  const nt = S.tarefas.filter((t) => t.data === k && !t.feita).length;
  const np = (S.prazos || []).filter((p) => p.data === k && !p.feito).length;
  const partes = [];
  if (nt) partes.push(nt + (nt === 1 ? ' tarefa' : ' tarefas'));
  if (np) partes.push(np + (np === 1 ? ' prova ou prazo' : ' provas ou prazos'));
  return partes.join(' · ') || 'Nada planejado';
}
// valor escondido que vai junto com o formulário (attrs: ex. data-input para avisar mudanças)
function cdtValor(id, nome, attrs) {
  return (
    '<input type="hidden" name="' +
    nome +
    '" value="' +
    CDT[id].sel +
    '" data-cdt-valor="' +
    id +
    '"' +
    (attrs ? ' ' + attrs : '') +
    '>'
  );
}
// o campo que mostra a data escolhida (abre o calendário)
function cdtCampo(id) {
  const st = CDT[id];
  return (
    '<button type="button" class="cdt-campo" data-a="cdt-abrir" data-cal="' +
    id +
    '" data-cdt-campo="' +
    id +
    '" aria-expanded="' +
    st.aberto +
    '">' +
    svg(I.cal, 18) +
    '<span>' +
    capital(cdtNome(st.sel)) +
    (st.sel === diaKey() ? ', ' + dataCurta(st.sel).split(', ')[1] : '') +
    '</span>' +
    svg(I.chevR, 16) +
    '</button>'
  );
}
// lugar do calendário (vazio se estiver fechado)
function cdtPainel(id) {
  return (
    '<div class="cdt-lugar" data-cdt="' +
    id +
    '">' +
    (CDT[id].aberto ? cdtMiolo(id) : '') +
    '</div>'
  );
}
// o calendário do mês
function cdtMiolo(id) {
  const st = CDT[id],
    hoje = diaKey(),
    m = st.mes;
  const ini = (m.getDay() + 6) % 7,
    nDias = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const ocupados = new Set(
    S.tarefas
      .filter((t) => ehData(t.data) && !t.feita)
      .map((t) => t.data)
      .concat((S.prazos || []).filter((p) => !p.feito).map((p) => p.data))
  );
  let h =
    '<div class="cdt"><span class="cdt-canto c1" aria-hidden="true"></span>' +
    '<span class="cdt-canto c2" aria-hidden="true"></span>' +
    '<span class="cdt-ano">' +
    m.getFullYear() +
    '</span>' +
    '<div class="cdt-topo"><span class="cdt-mes">' +
    CDT_MESES[m.getMonth()] +
    '</span>' +
    '<button type="button" class="cdt-seta" data-a="cdt-mes" data-cal="' +
    id +
    '" data-d="-1" aria-label="Mês anterior">' +
    svg(I.back, 18) +
    '</button>' +
    '<button type="button" class="cdt-seta" data-a="cdt-mes" data-cal="' +
    id +
    '" data-d="1" aria-label="Próximo mês">' +
    svg(I.chevR, 18) +
    '</button></div>' +
    '<div class="cdt-grade">' +
    ['S', 'T', 'Q', 'Q', 'S', 'S', 'D']
      .map((s) => '<span class="cdt-sem" aria-hidden="true">' + s + '</span>')
      .join('');
  for (let i = 0; i < ini; i++) h += '<span></span>';
  for (let d = 1; d <= nDias; d++) {
    const k = diaKey(new Date(m.getFullYear(), m.getMonth(), d));
    h +=
      '<button type="button" class="cdt-dia' +
      (k < hoje ? ' passado' : '') +
      (k === hoje ? ' hoje' : '') +
      (ocupados.has(k) ? ' tem' : '') +
      (k === st.sel ? ' on' : '') +
      '" data-a="cdt-dia" data-cal="' +
      id +
      '" data-k="' +
      k +
      '" aria-pressed="' +
      (k === st.sel) +
      '" aria-label="' +
      dataCurta(k) +
      (ocupados.has(k) ? ', já tem coisa marcada' : '') +
      '">' +
      d +
      '</button>';
  }
  h +=
    '</div><div class="cdt-rodape"><div class="cdt-linha"><span>Hoje</span><span>' +
    cdtResumo(hoje) +
    '</span></div>' +
    (st.sel !== hoje
      ? '<div class="cdt-linha"><b>' +
        dataCurta(st.sel) +
        '</b><span>' +
        cdtResumo(st.sel) +
        '</span></div>'
      : '') +
    '</div></div>';
  return h;
}
// redesenha só o calendário (e o campo, o valor escondido e o texto do botão), sem redesenhar a tela
function cdtAtualizar(id) {
  const st = CDT[id];
  if (!st) return;
  const lugar = $('[data-cdt="' + id + '"]');
  if (lugar) lugar.innerHTML = st.aberto ? cdtMiolo(id) : '';
  const campo = $('[data-cdt-campo="' + id + '"]');
  if (campo) campo.outerHTML = cdtCampo(id);
  const rot = $('[data-cdt-rotulo="' + id + '"]');
  if (rot) rot.textContent = st.prefixo + cdtNome(st.sel);
  const v = $('[data-cdt-valor="' + id + '"]');
  if (v && v.value !== st.sel) {
    v.value = st.sel;
    v.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

// ações dos botões desta parte
Object.assign(acoes, {
  'cdt-mes': (el) => {
    const st = CDT[el.dataset.cal];
    if (!st) return;
    st.mes = new Date(st.mes.getFullYear(), st.mes.getMonth() + Number(el.dataset.d), 1);
    cdtAtualizar(el.dataset.cal);
  },
  'cdt-dia': (el) => {
    const st = CDT[el.dataset.cal];
    if (!st || !ehData(el.dataset.k)) return;
    st.sel = el.dataset.k;
    if (st.recolhe) st.aberto = false;
    cdtAtualizar(el.dataset.cal);
  },
  'cdt-abrir': (el) => {
    const st = CDT[el.dataset.cal];
    if (!st) return;
    st.aberto = !st.aberto;
    if (st.aberto) {
      const d = keyParaData(st.sel);
      st.mes = new Date(d.getFullYear(), d.getMonth(), 1);
    }
    cdtAtualizar(el.dataset.cal);
    const lugar = $('[data-cdt="' + el.dataset.cal + '"]');
    if (st.aberto && lugar && lugar.scrollIntoView)
      lugar.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
});
