'use strict';
// =====================================================================
// app/inicio.js: A tela Início: anel do dia, botão "Começar a estudar", categorias e assuntos, e
// as janelas de categoria, assunto e meta do dia.
// =====================================================================

// desenho do anel de progresso (pct de 0 a 1)
function anel(pct, tam, cores) {
  const r = tam / 2 - 7,
    c = 2 * Math.PI * r;
  const p = clamp(pct, 0, 1);
  return (
    '<svg width="' +
    tam +
    '" height="' +
    tam +
    '" viewBox="0 0 ' +
    tam +
    ' ' +
    tam +
    '" aria-hidden="true"><circle cx="' +
    tam / 2 +
    '" cy="' +
    tam / 2 +
    '" r="' +
    r +
    '" fill="none" stroke="' +
    cores[0] +
    '" stroke-width="9"/>' +
    (p > 0
      ? '<circle cx="' +
        tam / 2 +
        '" cy="' +
        tam / 2 +
        '" r="' +
        r +
        '" fill="none" stroke="' +
        cores[1] +
        '" stroke-width="9" stroke-linecap="round" stroke-dasharray="' +
        (c * p).toFixed(1) +
        ' ' +
        c.toFixed(1) +
        '" transform="rotate(-90 ' +
        tam / 2 +
        ' ' +
        tam / 2 +
        ')"/>'
      : '') +
    '</svg>'
  );
}

// botão do cartão roxo (1.9.0): continua a última matéria ou abre a escolha
function ultimoAssunto() {
  let ult = null;
  S.sessoes.forEach((x) => {
    if (x.assuntoId && (!ult || x.inicio > ult.inicio)) ult = x;
  });
  return ult ? acharAssunto(ult.assuntoId) : null;
}
// botão "Começar a estudar" (ou "Voltar à sessão") do cartão roxo
function botaoComecar() {
  if (S.atual)
    return '<a class="hero-btn" href="#timer">' + svg(I.clock, 16) + 'Voltar à sessão</a>';
  const u = ultimoAssunto();
  return (
    '<button class="hero-btn" data-a="comecar-estudar">' +
    svg(I.play, 16) +
    'Começar a estudar</button>' +
    (u ? '<span class="tiny hero-sub">Continua em ' + esc(u.assunto.nome) + '</span>' : '')
  );
}
// atalhos do Início (1.11): Hábitos, Provas e prazos e Revisar (só com cartões para hoje)
function atalhosInicio() {
  // um atalho: ícone, nome e um número pequeno (opcional)
  const atalho = (attrs, icone, nome, num) =>
    '<a class="atalho" ' +
    attrs +
    '>' +
    svg(icone, 18) +
    '<span>' +
    nome +
    '</span>' +
    (num !== '' && num != null ? '<b class="atalho-num">' + num + '</b>' : '') +
    '</a>';
  const hb = hbFeitosHoje();
  const nCartoes = cartoesParaHoje().length;
  return (
    '<nav class="atalhos" aria-label="Atalhos">' +
    atalho(
      'href="#planner" data-a="atalho-habitos"',
      I.habito,
      'Hábitos',
      hb.t ? hb.f + '/' + hb.t : ''
    ) +
    atalho(
      'href="#prazos" aria-label="Provas e prazos"',
      I.prazo,
      // em telas pequenas (até 360px) aparece só "Prazos", para caber na linha
      '<span class="at-longo">Provas e prazos</span><span class="at-curto">Prazos</span>',
      prazosQueVem() || ''
    ) +
    (nCartoes
      ? atalho('href="#revisao" data-a="revisao-abrir"', I.cartoes, 'Revisar', nCartoes)
      : '') +
    '</nav>'
  );
}
// aviso discreto: uma linha fina com ícone, texto, setinha e X (1.11)
function avisoDiscreto(icone, texto, attrsLink, attrsFechar) {
  return (
    '<div class="aviso-fino"><a class="aviso-fino-link" ' +
    attrsLink +
    '>' +
    svg(icone, 16) +
    '<span>' +
    texto +
    '</span>' +
    svg(I.chevR, 14) +
    '</a><button type="button" class="aviso-fino-x" ' +
    attrsFechar +
    '>' +
    svg(I.x, 14) +
    '</button></div>'
  );
}
// a tela Início
function telaInicio() {
  const hoje = diaKey();
  const d = new Date();
  const totalHoje = totalDiaSeg(hoje, true);
  const meta = metaSeg(hoje);
  const nv = nivelDe(resumoXP().xp);
  const seq = sequenciaAtual();
  let h = '';
  h +=
    '<div class="row between topo-inicio">' +
    '<div class="row" style="gap:10px;min-width:0;align-items:center">' +
    '<button class="gaveta-btn" data-a="menu" aria-label="Abrir menu" aria-expanded="false" aria-controls="gaveta">' +
    LINHAS_MENU +
    '</button><div style="min-width:0"><div class="small muted">' +
    capital(DIAS_LONGOS[d.getDay()]) +
    ', ' +
    d.getDate() +
    ' de ' +
    MESES[d.getMonth()] +
    '</div><h1>Oi' +
    (S.perfil.nome ? ', ' + esc(S.perfil.nome) : '') +
    '</h1></div></div>' +
    '<div class="row" style="gap:8px"><span class="pill amarelo">' +
    svg(I.flame, 16) +
    seq +
    (seq === 1 ? ' dia' : ' dias') +
    '</span><span class="pill roxo">Nv ' +
    nv.nivel +
    '</span>' +
    '<a class="icon-btn" href="#ajustes" aria-label="Ajustes">' +
    svg(I.gear) +
    '</a></div></div>';

  h += atalhosInicio();
  h += cartaoRecuperar();
  const topo = h;
  h = '';

  // 1.11: o nome é pedido em Ajustes (o campo saiu daqui)

  if (S.atual) {
    const info = acharAssunto(S.atual.assuntoId);
    h +=
      '<a href="#timer" class="card row" style="background:var(--noite);color:#fff">' +
      '<span class="dot" style="background:#FF8A7A;width:10px;height:10px">' +
      '</span><span style="flex:1"><span class="bold">' +
      (S.atual.aguardando
        ? S.atual.aguardando.acabou === 'foco'
          ? 'Pomodoro concluído · escolha o próximo passo'
          : 'Intervalo acabou'
        : S.atual.rodando
          ? 'Estudando agora'
          : 'Sessão pausada') +
      '</span><br><span class="small" style="color:var(--noite-texto)">' +
      esc(info ? info.assunto.nome : 'Sessão') +
      ' · ' +
      (S.atual.modo === 'pomodoro' ? 'pomodoro' : 'cronômetro') +
      '</span></span><span class="display" style="font-size:22px" id="vivo-mini">' +
      fmtRelogio(estudadoAgora(Date.now())) +
      '</span>' +
      svg(I.chevR, 18) +
      '</a>';
  }

  const faltam = Math.max(0, meta - totalHoje);
  // 1.11: "Estudado hoje" e o nível num cartão só
  h +=
    '<div class="hero hero-junto"><div class="hero"><span id="anel-hoje">' +
    anel(meta ? totalHoje / meta : 0, 80, ['#7D70E6', '#FFC46B']) +
    '</span><div class="col" style="gap:2px">' +
    '<div class="small muted">Estudado hoje</div>' +
    '<div class="display" style="font-size:32px;line-height:1.1" id="total-hoje">' +
    fmtDur(totalHoje) +
    '</div><div class="small muted" id="meta-hoje">' +
    (meta
      ? 'Meta do dia: ' + fmtDur(meta) + ' · ' + (faltam ? 'faltam ' + fmtDur(faltam) : 'batida!')
      : 'Sem meta hoje') +
    '</div>' +
    botaoComecar() +
    '</div></div>' +
    '<a href="#conquistas" class="hero-nivel"><span class="row between tiny">' +
    '<span class="bold">Nível ' +
    nv.nivel +
    ' · ' +
    esc(nv.titulo) +
    '</span><span>' +
    nv.atual +
    ' / ' +
    nv.prox +
    ' XP</span></span><span class="barra"><span style="width:' +
    ((100 * nv.atual) / nv.prox).toFixed(1) +
    '%"></span></span></a></div>';
  h += cardConvitesSala();
  h += cardAmigosInicio();
  h += cardPrazosInicio();

  const tarefasHoje = S.tarefas.filter(
    (t) => ehData(t.data) && t.data <= hoje && !t.feita && !APAGANDO.has(t.id)
  );
  if (tarefasHoje.length) {
    h +=
      '<a href="#planner" class="card pad-s row"><span class="pill roxo" style="padding:4px 8px">' +
      tarefasHoje.length +
      '</span><span style="flex:1" class="small">' +
      (tarefasHoje.length === 1 ? 'tarefa' : 'tarefas') +
      ' para hoje: ' +
      esc(
        tarefasHoje
          .slice(0, 2)
          .map((t) => t.texto)
          .join(', ')
      ) +
      (tarefasHoje.length > 2 ? '…' : '') +
      '</span>' +
      svg(I.chevR, 18) +
      '</a>';
  }

  h += cardRevisaoInicio();
  // avisos discretos (1.11): somem ao fechar ou depois de vistos
  if ((!SYNC_ATIVO || semConta()) && !S.avisos.localFechado)
    h += avisoDiscreto(
      I.cloud,
      'Seus dados estão só neste aparelho',
      'href="#ajustes"',
      'data-a="fechar-aviso-local" aria-label="Fechar aviso"'
    );
  h += cardResumoInicio();
  const esq = h;
  h =
    '<div class="row between" style="align-items:baseline">' +
    '<h2>Suas categorias</h2>' +
    '<button class="link" data-a="nova-cat">+ Nova</button></div>';
  if (!S.categorias.length)
    h +=
      '<div class="card vazio">Crie uma categoria (por exemplo, Faculdade) e coloque seus assuntos dentro.</div>';
  const seg = segunda(new Date());
  S.categorias.forEach((c) => {
    const t = tons(c.cor);
    const sem = totalCatSemana(c.id, seg);
    h +=
      '<div class="card pad-s">' +
      '<div class="row between" style="padding-bottom:6px">' +
      '<button class="link" style="color:' +
      t.escuro +
      ';padding:4px 0" data-a="editar-cat" data-id="' +
      c.id +
      '">' +
      esc(c.nome) +
      ' ' +
      svg(I.edit, 13) +
      '</button><span class="tiny muted">' +
      (c.metaSemanalMin
        ? fmtDur(sem) + ' / ' + fmtDur(c.metaSemanalMin * 60) + ' na semana'
        : fmtDur(sem) + ' na semana') +
      '</span></div>';
    if (!c.assuntos.length) h += '<div class="lista-item small muted">Nenhum assunto ainda.</div>';
    c.assuntos.forEach((a) => {
      const rodando = S.atual && S.atual.assuntoId === a.id;
      h +=
        '<div class="lista-item"><span class="dot" style="background:' +
        c.cor +
        '"></span><span style="flex:1">' +
        esc(a.nome) +
        '</span><span class="small muted" data-vivo-assunto="' +
        a.id +
        '">' +
        fmtDur(totalAssuntoDia(a.id, hoje)) +
        '</span>' +
        '<button class="play" style="background:' +
        (rodando ? c.cor : t.claro) +
        ';color:' +
        (rodando ? '#fff' : t.escuro) +
        '" data-a="play" data-id="' +
        a.id +
        '" aria-label="' +
        (rodando ? 'Abrir sessão de ' : 'Começar ') +
        esc(a.nome) +
        '">' +
        svg(rodando ? I.clock : I.play) +
        '</button></div>';
    });
    h +=
      '<button class="link small" data-a="novo-assunto" data-id="' +
      c.id +
      '">+ Assunto</button></div>';
  });
  return topo + duasColunas(esq, h);
}

// ---------- janelas: categoria, assunto e meta do dia ----------
let rascunho = null;

// janela de criar ou editar categoria (nome, cor, meta, assuntos)
function modalCategoria() {
  const c = rascunho;
  let h = topoJanela(c.nova ? 'Nova categoria' : 'Editar categoria');
  h +=
    '<label class="campo">Nome<input data-rasc="nome" value="' +
    esc(c.nome) +
    '" placeholder="Ex.: Faculdade"></label>';
  h +=
    '<div class="campo">Cor<div class="cores">' +
    PALETA.map(
      (p) =>
        '<button type="button" class="' +
        (c.cor === p.cor ? 'on' : '') +
        '" style="background:' +
        p.cor +
        '" data-a="rasc-cor" data-v="' +
        p.cor +
        '" aria-label="' +
        p.nome +
        '" aria-pressed="' +
        (c.cor === p.cor) +
        '"></button>'
    ).join('') +
    '</div></div>';
  h +=
    '<div class="campo">Meta semanal (0 = sem meta)<div class="row">' +
    '<input type="number" min="0" max="100" inputmode="numeric" data-rasc="metaH" value="' +
    Math.floor(c.metaSemanalMin / 60) +
    '" aria-label="Horas" style="width:90px"> h <input type="number" min="0" max="59" step="5" inputmode="numeric" data-rasc="metaM" value="' +
    (c.metaSemanalMin % 60) +
    '" aria-label="Minutos" style="width:90px"> min</div></div>';
  h += '<div class="campo">Assuntos';
  c.assuntos.forEach((a, i) => {
    h +=
      '<div class="row"><input data-rasc-assunto="' +
      i +
      '" value="' +
      esc(a.nome) +
      '" aria-label="Nome do assunto">' +
      '<button type="button" class="icon-btn" style="background:var(--bg)" data-a="rasc-del-assunto" data-i="' +
      i +
      '" aria-label="Remover assunto">' +
      svg(I.x, 16) +
      '</button></div>';
  });
  h +=
    '<button type="button" class="link" style="align-self:flex-start" data-a="rasc-add-assunto">+ Adicionar assunto</button>' +
    '</div>';
  h += '<button class="btn bloco" data-a="salvar-cat">Salvar</button>';
  if (!c.nova)
    h +=
      '<button class="btn perigo bloco" data-a="apagar-cat">Apagar categoria</button>' +
      '<div class="tiny muted" style="text-align:center">Apagar não remove o tempo já estudado das estatísticas.</div>';
  abrirModal(h);
}

// janela de novo assunto numa categoria
function modalNovoAssunto(catId) {
  const c = S.categorias.find((x) => x.id === catId);
  abrirModal(
    topoJanela('Novo assunto em ' + esc(c.nome)) +
      '<form class="col" data-form="assunto" data-cat="' +
      c.id +
      '">' +
      '<label class="campo">Nome do assunto<input name="nome" placeholder="Ex.: Anatomia" required>' +
      '</label><button class="btn bloco" type="submit">Adicionar</button>' +
      '</form>'
  );
}

// janela da meta do dia (igual todo dia ou por dia da semana)
function modalMeta(modo) {
  const porDia = Array.isArray(S.metas.porDia) && S.metas.porDia.length === 7;
  if (!modo) modo = porDia ? 'dias' : 'igual';
  const m = S.metas.diariaMin || 0;
  const nomes = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
  const hm = (nome, v) =>
    '<input name="h' +
    nome +
    '" type="number" min="0" max="16" inputmode="numeric" value="' +
    Math.floor(v / 60) +
    '" aria-label="Horas" style="width:64px"> h <input name="m' +
    nome +
    '" type="number" min="0" max="59" step="5" inputmode="numeric" value="' +
    (v % 60) +
    '" aria-label="Minutos" style="width:64px"> min';
  let h = topoJanela('Meta do dia');
  h +=
    '<div class="seg" role="group" aria-label="Tipo de meta"><button type="button" class="' +
    (modo === 'igual' ? 'on' : '') +
    '" data-a="meta-modo" data-v="igual">Igual todo dia</button><button type="button" class="' +
    (modo === 'dias' ? 'on' : '') +
    '" data-a="meta-modo" data-v="dias">Uma por dia</button></div>';
  h += '<form class="col" data-form="meta" data-modo="' + modo + '">';
  if (modo === 'igual') {
    h +=
      '<div class="campo meta-linha">Todos os dias<div class="row">' + hm('', m) + '</div></div>';
  } else {
    const arr = porDia ? S.metas.porDia : new Array(7).fill(m);
    nomes.forEach((n, i) => {
      h +=
        '<div class="row between meta-linha"><span class="bold" style="font-size:14px">' +
        n +
        '</span><span class="row" style="gap:6px;font-size:14px">' +
        hm(String(i), arr[i] || 0) +
        '</span></div>';
    });
  }
  h +=
    '<div class="small muted">0h 0min deixa o dia sem meta (bom para folgas e dias de estágio).</div>' +
    '<button class="btn bloco" type="submit">Salvar meta</button></form>';
  abrirModal(h);
}

// copia os campos da janela de categoria para o rascunho
function lerRascunho() {
  if (!rascunho) return;
  const nome = $('[data-rasc="nome"]');
  if (nome) rascunho.nome = nome.value;
  const h = $('[data-rasc="metaH"]'),
    m = $('[data-rasc="metaM"]');
  if (h && m)
    rascunho.metaSemanalMin = clamp(
      (parseInt(h.value, 10) || 0) * 60 + (parseInt(m.value, 10) || 0),
      0,
      6000
    );
  document.querySelectorAll('[data-rasc-assunto]').forEach((el) => {
    const a = rascunho.assuntos[Number(el.dataset.rascAssunto)];
    if (a) a.nome = el.value;
  });
}

// ações dos botões desta parte
Object.assign(acoes, {
  // abre o Planner já na aba Hábitos (atalho do Início e do menu ☰)
  'atalho-habitos': () => {
    ui.plannerAba = 'habitos';
    ir('planner');
  },
  'meta-modo': (el) => modalMeta(el.dataset.v),
  'nova-cat': () => {
    rascunho = {
      nova: true,
      id: uid(),
      nome: '',
      cor: PALETA[S.categorias.length % PALETA.length].cor,
      metaSemanalMin: 0,
      assuntos: [{ id: uid(), nome: '' }]
    };
    modalCategoria();
  },
  'editar-cat': (el) => {
    const c = S.categorias.find((x) => x.id === el.dataset.id);
    if (!c) return;
    rascunho = JSON.parse(JSON.stringify(c));
    modalCategoria();
  },
  'novo-assunto': (el) => modalNovoAssunto(el.dataset.id),
  'rasc-cor': (el) => {
    lerRascunho();
    rascunho.cor = el.dataset.v;
    modalCategoria();
  },
  'rasc-add-assunto': () => {
    lerRascunho();
    rascunho.assuntos.push({ id: uid(), nome: '' });
    modalCategoria();
    const ins = document.querySelectorAll('[data-rasc-assunto]');
    if (ins.length) ins[ins.length - 1].focus();
  },
  'rasc-del-assunto': (el) => {
    lerRascunho();
    rascunho.assuntos.splice(Number(el.dataset.i), 1);
    modalCategoria();
  },
  'salvar-cat': () => {
    lerRascunho();
    const c = rascunho;
    c.nome = c.nome.trim();
    if (!c.nome) {
      toast('Dê um nome para a categoria');
      return;
    }
    c.assuntos = c.assuntos.map((a) => ({ id: a.id, nome: a.nome.trim() })).filter((a) => a.nome);
    if (
      S.atual &&
      S.atual.categoriaId === c.id &&
      !c.assuntos.some((a) => a.id === S.atual.assuntoId)
    ) {
      toast('Encerre a sessão deste assunto antes de removê-lo');
      return;
    }
    const limpa = {
      id: c.id,
      nome: c.nome,
      cor: c.cor,
      metaSemanalMin: c.metaSemanalMin,
      assuntos: c.assuntos
    };
    const i = S.categorias.findIndex((x) => x.id === c.id);
    if (i >= 0) S.categorias[i] = limpa;
    else S.categorias.push(limpa);
    salvar();
    fecharModal();
    render();
  },
  'apagar-cat': async () => {
    lerRascunho();
    const c = rascunho;
    if (S.atual && S.atual.categoriaId === c.id) {
      toast('Encerre a sessão atual antes');
      return;
    }
    if (
      !(await confirmar('Apagar a categoria "' + c.nome + '" e seus assuntos?', 'Apagar categoria'))
    ) {
      modalCategoria();
      return;
    }
    S.categorias = S.categorias.filter((x) => x.id !== c.id);
    salvar();
    fecharModal();
    render();
  },
  'fechar-aviso-local': () => {
    S.avisos.localFechado = true;
    salvar();
    render();
  },
  'editar-meta': () => modalMeta()
});
