'use strict';
// =====================================================================
// app/meus-planos.js: a aba "Planos de estudo" do menu (#planos, 1.14). Um cartão por plano
// (progresso, semana atual, atrasadas, a agendar, próxima data e os botões Abrir, Agendar e
// Reagendar atrasadas); os planos concluídos ficam no fim, menores. Também importa um plano e
// cria um plano direto no app (nome, categoria, assunto e as tarefas, uma por linha).
// A tela de um plano continua em app/plano.js.
// =====================================================================

// tarefas atrasadas de todos os planos (o número no item do menu)
function atrasadasDosPlanos() {
  return (S.planos || []).reduce((n, pl) => n + progressoPlano(pl).atrasadas.length, 0);
}

// o que o cartão de um plano mostra
function resumoDoPlano(pl) {
  const p = progressoPlano(pl);
  const hoje = diaKey();
  const faltam = p.ts.filter((t) => !t.feita);
  const proxima = faltam
    .filter((t) => ehData(t.data) && t.data >= hoje)
    .map((t) => t.data)
    .sort()[0];
  return {
    p,
    tot: p.ts.length,
    aAgendar: faltam.filter((t) => !ehData(t.data)).length,
    proxima: proxima || '',
    concluido: p.ts.length > 0 && p.feitas === p.ts.length
  };
}

// o cartão de um plano na lista
function cartaoDePlano(pl, r) {
  const cat = pl.catId ? S.categorias.find((c) => c.id === pl.catId) : null;
  const cor = cat ? cat.cor : '#7D70E6',
    tc = tons(cor);
  const pct = r.tot ? Math.round((100 * r.p.feitas) / r.tot) : 0;
  const topo =
    '<div class="mp-topo"><span class="dot" style="background:' +
    cor +
    '"></span><a class="mp-nome" href="' +
    linkPlano(pl) +
    '">' +
    esc(pl.nome) +
    '</a>' +
    (r.concluido
      ? '<span class="pill verde mp-pill">Concluído</span>'
      : cat
        ? '<span class="tiny muted mp-cat">' + esc(cat.nome) + '</span>'
        : '') +
    '</div>';
  if (r.concluido)
    return (
      '<div class="card mp-cartao mp-feito">' +
      topo +
      '<span class="small muted">' +
      r.tot +
      ' de ' +
      r.tot +
      ' feitas</span></div>'
    );
  const info = [r.p.feitas + ' de ' + r.tot + ' feitas'];
  if (r.p.semana != null) info.push('semana ' + r.p.semana + ' de ' + r.p.semanas);
  const at = r.p.atrasadas.length;
  const etq = [];
  if (at) etq.push('<span class="mp-etq atraso">' + at + (at === 1 ? ' atrasada' : ' atrasadas') + '</span>');
  if (r.aAgendar) etq.push('<span class="mp-etq agendar">' + r.aAgendar + ' a agendar</span>');
  if (r.proxima)
    etq.push('<span class="mp-etq">próxima: ' + (r.proxima === diaKey() ? 'hoje' : dataCurta(r.proxima)) + '</span>');
  return (
    '<div class="card col mp-cartao">' +
    topo +
    (r.tot
      ? '<div class="row between small" style="gap:8px"><span class="muted">' +
        info.join(' · ') +
        '</span><b>' +
        pct +
        '%</b></div>' +
        '<div class="barra" style="background:' +
        tc.claro +
        '" role="progressbar" aria-label="Progresso de ' +
        esc(pl.nome) +
        '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
        pct +
        '"><div style="background:' +
        cor +
        ';width:' +
        pct +
        '%"></div></div>'
      : '<span class="small muted">Ainda sem tarefas. Abra o plano para adicionar.</span>') +
    (etq.length ? '<div class="mp-etqs">' + etq.join('') + '</div>' : '') +
    '<div class="mp-botoes"><a class="btn peq" href="' +
    linkPlano(pl) +
    '">Abrir plano</a>' +
    (at
      ? '<button class="btn peq claro" data-a="reagendar-plano" data-id="' +
        esc(pl.base) +
        '">Reagendar atrasadas</button>'
      : r.tot > r.p.feitas
        ? '<button class="btn peq claro" data-a="plano-agendar" data-id="' +
          esc(pl.base) +
          '">Agendar</button>'
        : '') +
    '</div></div>'
  );
}

// a tela "Planos de estudo"
function telaPlanos() {
  const lista = (S.planos || [])
    .slice()
    .sort((a, b) => (a.em || 0) - (b.em || 0))
    .map((pl) => [pl, resumoDoPlano(pl)]);
  const ativos = lista.filter((x) => !x[1].concluido),
    feitos = lista.filter((x) => x[1].concluido);
  const at = ativos.reduce((n, x) => n + x[1].p.atrasadas.length, 0),
    ag = ativos.reduce((n, x) => n + x[1].aAgendar, 0);
  let h =
    '<div class="row between" style="gap:8px;flex-wrap:wrap"><h1>Planos de estudo</h1>' +
    '<div class="row" style="gap:8px">' +
    '<button class="btn peq claro" data-a="planos-importar">Importar</button>' +
    '<button class="btn peq" data-a="plano-criar">+ Criar</button></div></div>';
  if (!lista.length)
    return (
      h +
      '<div class="card vazio-convite"><span class="vc-ic" aria-hidden="true">' +
      svg(I.plano, 28) +
      '</span><span class="bold">Monte seu primeiro plano</span>' +
      '<span class="small muted">Um plano junta as tarefas de um curso, uma matéria ou uma prova, ' +
      'em semanas. Crie aqui no app ou importe um arquivo de plano.</span>' +
      '<button class="btn peq" data-a="plano-criar">+ Criar plano</button></div>'
    );
  h +=
    '<div class="mp-resumo"><span class="mp-etq">' +
    lista.length +
    (lista.length === 1 ? ' plano' : ' planos') +
    '</span>' +
    (at ? '<span class="mp-etq atraso">' + at + (at === 1 ? ' atrasada' : ' atrasadas') + '</span>' : '') +
    (ag
      ? '<a class="mp-etq agendar" href="#agendar">' + ag + ' a agendar</a>'
      : '') +
    '</div>';
  h += ativos.map((x) => cartaoDePlano(x[0], x[1])).join('');
  if (feitos.length)
    h +=
      '<h2 class="mp-h2">Concluídos</h2>' + feitos.map((x) => cartaoDePlano(x[0], x[1])).join('');
  return h;
}

// janela de criar um plano no app
function modalCriarPlano() {
  const cats = S.categorias;
  abrirModal(
    topoJanela('Criar plano') +
      '<form class="col" data-form="plano-criar" autocomplete="off">' +
      '<label class="campo">Nome do plano<input name="nome" maxlength="80" required placeholder="Cálculo 1, inglês para viagem…"></label>' +
      '<label class="campo">Categoria' +
      '<select name="cat"><option value="">Nenhuma</option>' +
      cats.map((c) => '<option value="' + c.id + '">' + esc(c.nome) + '</option>').join('') +
      '</select></label>' +
      '<label class="campo">Assunto das tarefas (opcional)<select name="assunto"><option value="">Nenhum</option>' +
      cats
        .filter((c) => c.assuntos.length)
        .map(
          (c) =>
            '<optgroup label="' +
            esc(c.nome) +
            '">' +
            c.assuntos.map((a) => '<option value="' + a.id + '">' + esc(a.nome) + '</option>').join('') +
            '</optgroup>'
        )
        .join('') +
      '</select></label>' +
      '<label class="campo">Tarefas (uma por linha, opcional)<textarea name="tarefas" rows="7" placeholder="# Semana 1&#10;Ler o capítulo 1&#10;Lista de exercícios 1&#10;# Semana 2&#10;Ler o capítulo 2"></textarea></label>' +
      '<div class="tiny muted">Uma linha que começa com # abre uma semana nova. As tarefas ficam em "A agendar" ' +
      'até você agendar o plano. Dá para adicionar mais depois.</div>' +
      '<button class="btn bloco" type="submit">Criar plano</button></form>'
  );
}

// texto -> tarefas: { texto, semana } (as linhas com # trocam de semana)
function lerTarefasDoTexto(txt) {
  let semana = null;
  const out = [];
  String(txt || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .forEach((l) => {
      if (l[0] === '#') semana = (semana || 0) + 1;
      else out.push({ texto: l.replace(/^[-*•]\s*/, '').slice(0, 200), semana });
    });
  return out.slice(0, 500);
}

document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!f.dataset || f.dataset.form !== 'plano-criar') return;
  e.preventDefault();
  const fd = new FormData(f);
  const nome = String(fd.get('nome') || '').trim();
  if (!nome) {
    toast('Dê um nome ao plano');
    return;
  }
  const catId = String(fd.get('cat') || '');
  const assuntoId = acharAssunto(String(fd.get('assunto') || '')) ? String(fd.get('assunto')) : '';
  const base = basePlanoNovo();
  const agora = Date.now();
  lerTarefasDoTexto(fd.get('tarefas')).forEach((t, i) => {
    S.tarefas.push({
      id: idTarefaDoPlano(base),
      texto: t.texto,
      data: '',
      feita: false,
      assuntoId,
      estMin: 0,
      aAgendar: true,
      semana: t.semana,
      sessao: null,
      ordem: i,
      atualizadoEm: agora
    });
  });
  S.planos = (S.planos || []).concat([
    { base, nome: nome.slice(0, 80), em: agora, catId: S.categorias.some((c) => c.id === catId) ? catId : '' }
  ]);
  salvar();
  fecharModal();
  toast('Plano criado');
  location.hash = linkPlano({ base });
});

// ações dos botões desta parte
Object.assign(acoes, {
  'plano-criar': () => modalCriarPlano(),
  'planos-importar': () =>
    abrirModal(
      topoJanela('Importar plano') +
        '<div class="small muted">Arquivo de plano do Estudos (.estudos.json). Tarefas sem data vão para "A agendar".</div>' +
        '<label class="btn bloco claro">Escolher arquivo<input type="file" accept="application/json,.json" data-input="importar-plano" class="sr-only"></label>' +
        '<button class="btn bloco contorno" data-a="colar-plano">Colar texto do plano</button>'
    )
});
