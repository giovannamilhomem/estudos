'use strict';
// =====================================================================
// app/prazos.js: Provas e prazos: a tela, o cartão do Início, a janela de criar e editar, as
// revisões automáticas no Planner e o aviso de prazo chegando.
// =====================================================================

const TIPOS_PRAZO = [
  ['prova', 'Prova', 'lapis', '#C2412F'],
  ['trabalho', 'Trabalho acadêmico', 'documento', '#5B4BDB'],
  ['projeto', 'Projeto', 'ferramenta', '#138A6E'],
  ['casa', 'Tarefa de casa', 'home', '#E08A00'],
  ['apresentacao', 'Apresentação', 'microfone', '#C2417A'],
  ['entrega', 'Entrega', 'caixa', '#2F6FB5'],
  ['outro', 'Outro', 'alfinete', '#6B6880']
];
// ícone de linha do tipo, na cor do tipo (1.11: antes era um emoji)
const iconePrazo = (t, tam) =>
  '<span class="pz-ic" style="color:' + t[3] + '">' + svg(I[t[2]], tam || 22) + '</span>';
// quantas provas e prazos ainda vêm (não feitos, de hoje em diante)
const prazosQueVem = () => (S.prazos || []).filter((p) => !p.feito && p.data >= diaKey()).length;
// informações do tipo de prazo: nome, ícone (chave de I) e cor
const tipoPrazo = (k) => TIPOS_PRAZO.find((t) => t[0] === k) || TIPOS_PRAZO[TIPOS_PRAZO.length - 1];
// quantos dias faltam até a data
const diasAte = (k) => Math.round((keyParaData(k) - keyParaData(diaKey())) / 86400000);
// texto da contagem ("Amanhã", "Em 5 dias", "Atrasado 2 dias")
function contagem(p) {
  if (p.feito) return { txt: 'Feito', cls: 'pz-feito' };
  const d = diasAte(p.data);
  if (d < 0) return { txt: d === -1 ? 'Era ontem' : 'Atrasado ' + -d + ' dias', cls: 'pz-atraso' };
  if (d === 0) return { txt: 'Hoje' + (p.hora ? ' · ' + p.hora : ''), cls: 'pz-hoje' };
  if (d === 1) return { txt: 'Amanhã' + (p.hora ? ' · ' + p.hora : ''), cls: 'pz-amanha' };
  if (d <= 7) return { txt: 'Em ' + d + ' dias', cls: 'pz-perto' };
  return { txt: 'Em ' + d + ' dias', cls: 'pz-longe' };
}
// data curta: "ter, 15/12"
const dataCurta = (k) => {
  const d = keyParaData(k);
  return DIAS_LONGOS[d.getDay()].slice(0, 3) + ', ' + d.getDate() + '/' + pad(d.getMonth() + 1);
};
// prazos não feitos, dos últimos 14 dias em diante, em ordem
function proximosPrazos() {
  const hoje = diaKey();
  return (S.prazos || [])
    .filter((p) => !p.feito && p.data >= diaKey(addDias(new Date(), -14)))
    .sort((a, b) => (a.data + (a.hora || '99')).localeCompare(b.data + (b.hora || '99')))
    .filter((p) => p.data >= hoje || diasAte(p.data) >= -14);
}
// uma linha da lista de prazos
function linhaPrazo(p, compacta) {
  const t = tipoPrazo(p.tipo),
    c = contagem(p);
  const cat = S.categorias.find((x) => x.id === p.categoriaId);
  return (
    '<div class="pz-item' +
    (p.feito ? ' feito' : '') +
    '" style="--pz:' +
    t[3] +
    '">' +
    (compacta
      ? ''
      : '<span class="ck"><input type="checkbox" class="check" data-input="prazo-feito" data-id="' +
        p.id +
        '" ' +
        (p.feito ? 'checked' : '') +
        ' aria-label="Marcar como feito: ' +
        esc(p.titulo) +
        '">' +
        CK_SVG +
        '</span>') +
    '<button class="pz-corpo" data-a="prazo-editar" data-id="' +
    p.id +
    '"><span class="pz-emoji" aria-hidden="true">' +
    iconePrazo(t) +
    '</span><span style="flex:1;min-width:0"><span class="pz-titulo">' +
    esc(p.titulo) +
    '</span>' +
    '<span class="tiny muted">' +
    t[1] +
    ' · ' +
    dataCurta(p.data) +
    (p.hora ? ' às ' + p.hora : '') +
    (cat ? ' · ' + esc(cat.nome) : '') +
    '</span></span>' +
    '<span class="pz-conta ' +
    c.cls +
    '">' +
    c.txt +
    '</span></button>' +
    // 1.14: atalho para a página ligada ao prazo
    (paginaViva(p.paginaId)
      ? '<a class="pz-pagina icon-btn mini" href="#pagina-' +
        p.paginaId +
        '" aria-label="Abrir a página ligada">' +
        svg(I.documento, 16) +
        '</a>'
      : '') +
    '</div>'
  );
}
// cartão de prazos do Início (próximos 30 dias)
function cardPrazosInicio() {
  const lista = proximosPrazos().filter((p) => diasAte(p.data) <= 30);
  if (!lista.length) return '';
  return (
    '<div class="card col" style="gap:8px"><div class="row between">' +
    '<span class="bold">Provas e prazos</span>' +
    '<a class="link small" href="#prazos">Ver todos</a></div>' +
    lista
      .slice(0, 3)
      .map((p) => linhaPrazo(p, true))
      .join('') +
    (lista.length > 3
      ? '<a class="tiny muted" href="#prazos">e mais ' + (lista.length - 3) + '</a>'
      : '') +
    '</div>'
  );
}
// a tela Provas e prazos
function telaPrazos() {
  const aba = ui.prazosAba || 'proximos';
  let h =
    '<div class="row between"><div class="row"><a class="icon-btn" href="#planner" aria-label="Voltar">' +
    svg(I.back) +
    '</a><h1>Provas e prazos</h1></div>' +
    '<button class="btn peq" data-a="prazo-novo">+ Novo</button></div>';
  h +=
    '<div class="seg" role="group" aria-label="Mostrar"><button class="' +
    (aba === 'proximos' ? 'on' : '') +
    '" data-a="prazos-aba" data-v="proximos">Próximos</button><button class="' +
    (aba === 'feitos' ? 'on' : '') +
    '" data-a="prazos-aba" data-v="feitos">Feitos e passados</button></div>';
  const todos = (S.prazos || [])
    .slice()
    .sort((a, b) => (a.data + (a.hora || '99')).localeCompare(b.data + (b.hora || '99')));
  const hoje = diaKey();
  const lista =
    aba === 'proximos'
      ? todos.filter((p) => !p.feito && (p.data >= hoje || diasAte(p.data) >= -14))
      : todos.filter((p) => p.feito || diasAte(p.data) < -14).reverse();
  if (!lista.length) {
    h +=
      '<div class="card vazio">' +
      (aba === 'proximos'
        ? 'Nenhuma prova ou prazo marcado. Toque em <b>+ Novo</b> para marcar uma prova, um trabalho, um projeto ou uma tarefa de casa.'
        : 'Nada por aqui ainda.') +
      '</div>';
    return h;
  }
  let mesAtual = '';
  lista.forEach((p) => {
    const d = keyParaData(p.data),
      m =
        capital(MESES[d.getMonth()]) +
        (d.getFullYear() !== new Date().getFullYear() ? ' de ' + d.getFullYear() : '');
    if (m !== mesAtual) {
      if (mesAtual) h += '</div>';
      mesAtual = m;
      h +=
        '<div class="small bold muted" style="margin-top:4px">' +
        m +
        '</div><div class="card col" style="gap:6px">';
    }
    h += linhaPrazo(p, false);
  });
  h += '</div>';
  return h;
}

let rascPrazo = null;
// janela de criar ou editar prova ou prazo. extra (1.14): valores iniciais de um prazo novo,
// ex.: { paginaId, categoriaId } quando ele é criado pelo botão + de uma página
function modalPrazo(id, dataPadrao, extra) {
  const p = id ? (S.prazos || []).find((x) => x.id === id) : null;
  rascPrazo = p
    ? JSON.parse(JSON.stringify(p))
    : {
        id: '',
        titulo: '',
        tipo: 'prova',
        data: dataPadrao || diaKey(addDias(new Date(), 7)),
        hora: '',
        categoriaId: '',
        nota: '',
        feito: false
      };
  if (!p && extra) Object.assign(rascPrazo, extra);
  const r = rascPrazo;
  const pagPrazo = paginaViva(r.paginaId);
  cdtNovo('prazo-data', r.data, { recolhe: true });
  abrirModal(
    topoJanela(p ? 'Editar' : 'Nova prova ou prazo') +
      (pagPrazo
        ? '<div class="small muted pz-da-pagina">' +
          svg(I.documento, 14) +
          ' Ligado à página <b>' +
          esc(pagPrazo.titulo || 'Sem título') +
          '</b></div>'
        : '') +
      '<form class="col" data-form="prazo"><label class="campo">O que é<input name="titulo" value="' +
      esc(r.titulo) +
      '" placeholder="Prova de Cálculo, entrega do TCC…" maxlength="80" required></label>' +
      '<div class="campo">Tipo<div class="pz-tipos">' +
      TIPOS_PRAZO.map(
        (t) =>
          '<button type="button" class="pz-tipo' +
          (r.tipo === t[0] ? ' on' : '') +
          '" style="--pz:' +
          t[3] +
          '" data-a="prazo-tipo" data-v="' +
          t[0] +
          '"><span aria-hidden="true">' +
          svg(I[t[2]], 16) +
          '</span>' +
          t[1] +
          '</button>'
      ).join('') +
      '</div></div>' +
      '<div class="row" style="gap:8px;align-items:flex-end">' +
      '<div class="campo" style="flex:1;min-width:0">Data' +
      cdtValor('prazo-data', 'data') +
      cdtCampo('prazo-data') +
      '</div>' +
      '<label class="campo" style="width:120px">Hora (opcional)<input type="time" name="hora" value="' +
      esc(r.hora || '') +
      '"></label></div>' +
      cdtPainel('prazo-data') +
      '<label class="campo">Categoria (opcional)<select name="cat"><option value="">Nenhuma</option>' +
      S.categorias
        .map(
          (c) =>
            '<option value="' +
            c.id +
            '"' +
            (r.categoriaId === c.id ? ' selected' : '') +
            '>' +
            esc(c.nome) +
            '</option>'
        )
        .join('') +
      '</select></label>' +
      '<label class="campo">Anotações (opcional)<textarea name="nota" rows="2" placeholder="Conteúdo da prova, sala, o que entregar…">' +
      esc(r.nota || '') +
      '</textarea></label>' +
      (p
        ? ''
        : '<label class="row small" style="gap:10px"><span class="ck">' +
          '<input type="checkbox" class="check" name="revisao" checked>' +
          CK_SVG +
          '</span>' +
          '<span style="flex:1">Criar tarefas de preparação no Planner (7, 3 e 1 dia antes)</span>' +
          '</label>') +
      '<button class="btn bloco" type="submit">Salvar</button></form>' +
      (p
        ? '<div class="row" style="gap:8px">' +
          '<button class="btn contorno" style="flex:1" data-a="prazo-revisao" data-id="' +
          p.id +
          '">Criar revisões</button>' +
          '<button class="btn contorno" style="flex:1" data-a="prazo-apagar" data-id="' +
          p.id +
          '">Apagar</button></div>'
        : '')
  );
}
// cria tarefas de revisão 7, 3 e 1 dia antes do prazo
function criarRevisoes(p) {
  let n = 0;
  [7, 3, 1].forEach((d) => {
    const k = diaKey(addDias(keyParaData(p.data), -d));
    if (k < diaKey()) return;
    const id = 'rev-' + p.id + '-' + d;
    if (S.tarefas.some((x) => x.id === id)) return;
    const prova = p.tipo === 'prova';
    S.tarefas.push({
      id,
      texto:
        (d === 1
          ? prova
            ? 'Revisão final: '
            : 'Finalizar: '
          : prova
            ? 'Revisar para: '
            : 'Trabalhar em: ') + p.titulo,
      data: k,
      feita: false,
      assuntoId: (paginaViva(p.paginaId) || {}).assuntoId || '',
      estMin: d === 1 ? 60 : 45,
      // 1.14: prazo criado numa página: as revisões também abrem a página
      ...(p.paginaId ? { paginaId: p.paginaId } : {})
    });
    S.removidos = S.removidos.filter((x) => x !== id);
    n++;
  });
  return n;
}
// avisos: 7, 3 e 1 dia antes e no dia
function checarPrazos() {
  const hoje = diaKey();
  S.avisos.prazos = S.avisos.prazos || {};
  (S.prazos || []).forEach((p) => {
    if (p.feito) return;
    const d = diasAte(p.data);
    if (![7, 3, 1, 0].includes(d)) return;
    const k = p.id + ':' + d;
    if (S.avisos.prazos[k]) return;
    S.avisos.prazos[k] = hoje;
    const t = tipoPrazo(p.tipo);
    const msg =
      p.titulo +
      ': ' +
      (d === 0
        ? 'é hoje' + (p.hora ? ' às ' + p.hora : '')
        : d === 1
          ? 'é amanhã'
          : 'faltam ' + d + ' dias');
    if (Push.estado !== 'ativo') notificar(t[1], msg);
    toast(msg);
  });
  // limpa avisos antigos
  Object.keys(S.avisos.prazos).forEach((k) => {
    if (S.avisos.prazos[k] < diaKey(addDias(new Date(), -30))) delete S.avisos.prazos[k];
  });
  gravarLocal();
}

// ações dos botões desta parte
Object.assign(acoes, {
  'prazo-novo': (el) =>
    modalPrazo(null, el.dataset.k && el.dataset.k >= diaKey() ? el.dataset.k : null),
  'prazo-editar': (el) => modalPrazo(el.dataset.id),
  'prazo-tipo': (el) => {
    if (rascPrazo) rascPrazo.tipo = el.dataset.v;
    document.querySelectorAll('.pz-tipo').forEach((b) => b.classList.toggle('on', b === el));
  },
  'prazo-apagar': async (el) => {
    const p = (S.prazos || []).find((x) => x.id === el.dataset.id);
    if (!p) return;
    if (!(await confirmar('Apagar "' + p.titulo + '"?', 'Apagar'))) {
      modalPrazo(p.id);
      return;
    }
    S.prazos = S.prazos.filter((x) => x.id !== p.id);
    S.removidos.push(p.id);
    salvar();
    fecharModal();
    render();
    toast('Apagado');
  },
  'prazo-revisao': (el) => {
    const p = (S.prazos || []).find((x) => x.id === el.dataset.id);
    if (!p) return;
    const n = criarRevisoes(p);
    salvar();
    fecharModal();
    render();
    toast(
      n
        ? n + (n === 1 ? ' revisão criada' : ' revisões criadas') + ' no Planner'
        : 'As revisões já existem ou as datas já passaram'
    );
  },
  'prazos-aba': (el) => {
    ui.prazosAba = el.dataset.v;
    render();
  }
});
