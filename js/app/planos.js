'use strict';
// =====================================================================
// app/planos.js: Planos de estudo: a tela "A agendar" (tarefas sem data), agendar o plano todo
// ou uma tarefa (com prévia), progresso de cada plano, reagendar atrasadas e importar um plano
// (arquivo .estudos.json ou texto colado).
// =====================================================================

const DIAS_AG = [
  [1, 'Seg'],
  [2, 'Ter'],
  [3, 'Qua'],
  [4, 'Qui'],
  [5, 'Sex'],
  [6, 'Sáb'],
  [0, 'Dom']
];
// agrupa as tarefas que vieram de planos sem datas, por plano (na ordem em que os planos foram importados)
function gruposAAgendar() {
  const mapa = new Map();
  S.tarefas
    .filter((t) => t.aAgendar)
    .forEach((t) => {
      const pl = planoDaTarefa(t);
      const k = pl ? pl.base : '';
      if (!mapa.has(k)) mapa.set(k, { base: k, plano: pl, pend: [], agend: [], feitas: [] });
      const g = mapa.get(k);
      if (t.feita) g.feitas.push(t);
      else if (ehData(t.data)) g.agend.push(t);
      else g.pend.push(t);
    });
  return Array.from(mapa.values())
    .filter((g) => g.pend.length || g.agend.length)
    .sort((a, b) => ((a.plano && a.plano.em) || 0) - ((b.plano && b.plano.em) || 0))
    .map((g) => {
      g.pend.sort(ordemPlano);
      return g;
    });
}
// cor do grupo de tarefas (a da categoria do plano)
function corDoGrupo(g) {
  const cat = g.plano && g.plano.catId ? S.categorias.find((c) => c.id === g.plano.catId) : null;
  if (cat) return cat;
  const t = g.pend.concat(g.agend, g.feitas).find((x) => x.assuntoId && acharAssunto(x.assuntoId));
  return t ? acharAssunto(t.assuntoId).cat : null;
}
// a tela A agendar
function telaAgendar() {
  let h =
    '<div class="row"><a class="icon-btn" href="#planner" aria-label="Voltar">' +
    svg(I.back) +
    '</a><h1>A agendar</h1></div>';
  const grupos = gruposAAgendar();
  if (!grupos.length) {
    return (
      h +
      '<div class="card vazio">Nenhuma tarefa esperando um dia. Quando você importar um plano sem datas (em <a class="link" href="#ajustes">Ajustes</a>), as tarefas aparecem aqui para você agendar.</div>'
    );
  }
  h +=
    '<div class="small muted">Agende o plano todo de uma vez ou escolha o dia de cada tarefa. Elas só aparecem no Planner depois de agendadas.</div>';
  grupos.forEach((g) => {
    const cat = corDoGrupo(g);
    const tc = cat ? tons(cat.cor) : null;
    h +=
      '<div class="card col ag-plano">' +
      '<div class="row between" style="align-items:flex-start;gap:8px">' +
      '<span style="min-width:0"><span class="bold" style="display:block">' +
      esc(g.plano ? g.plano.nome : 'Plano') +
      '</span>' +
      (cat
        ? '<span class="tiny" style="background:' +
          tc.claro +
          ';color:' +
          tc.escuro +
          ';padding:2px 8px;border-radius:999px;display:inline-block;margin-top:3px">' +
          esc(cat.nome) +
          '</span>'
        : '') +
      '</span>' +
      '<span class="tiny muted" style="text-align:right;flex-shrink:0">' +
      g.pend.length +
      ' a agendar<br>' +
      g.agend.length +
      (g.agend.length === 1 ? ' agendada' : ' agendadas') +
      '</span></div>' +
      '<div class="row" style="flex-wrap:wrap;gap:8px">' +
      (g.pend.length
        ? '<button class="btn peq" data-a="ag-plano" data-id="' +
          esc(g.base) +
          '">Agendar o plano todo</button>'
        : '') +
      (g.agend.length
        ? '<button class="btn peq contorno" data-a="ag-devolver" data-id="' +
          esc(g.base) +
          '">Desagendar as não feitas</button>'
        : '') +
      '</div>';
    if (!g.pend.length)
      h += '<div class="small muted">Todas as tarefas deste plano já têm dia.</div>';
    let semAtual;
    g.pend.forEach((t) => {
      const s = t.semana == null ? '' : t.semana;
      if (s !== semAtual) {
        semAtual = s;
        h += '<div class="ag-semana">' + (s === '' ? 'Sem semana' : 'Semana ' + s) + '</div>';
      }
      const info = t.assuntoId ? acharAssunto(t.assuntoId) : null;
      const tt = info ? tons(info.cat.cor) : null;
      h +=
        '<div class="lista-item ag-item"><span style="flex:1;min-width:0"><span style="display:block">' +
        esc(t.texto) +
        '</span><span class="tarefa-meta">' +
        (t.sessao != null ? '<span class="tiny muted">Sessão ' + t.sessao + '</span>' : '') +
        (info
          ? '<span class="tiny" style="background:' +
            tt.claro +
            ';color:' +
            tt.escuro +
            ';padding:2px 8px;border-radius:999px">' +
            esc(info.assunto.nome) +
            '</span>'
          : '') +
        (t.estMin
          ? '<span class="tiny muted">' + svg(I.clock, 12) + ' ' + fmtDur(t.estMin * 60) + '</span>'
          : '') +
        '</span></span>' +
        '<button class="btn peq claro" data-a="ag-tarefa" data-id="' +
        t.id +
        '" aria-label="Agendar: ' +
        esc(t.texto) +
        '">Agendar</button></div>';
    });
    h += '</div>';
  });
  return h;
}
// distribui as tarefas na ordem, a partir do início, só nos dias da semana escolhidos
function calcAgenda(tarefas, inicio, dias, porDia) {
  const res = [];
  if (!tarefas.length || !dias.length || !ehData(inicio)) return res;
  let d = keyParaData(inicio),
    i = 0;
  for (let n = 0; n < 3660 && i < tarefas.length; n++, d = addDias(d, 1)) {
    if (dias.indexOf(d.getDay()) < 0) continue;
    res.push({ data: diaKey(d), tarefas: tarefas.slice(i, i + porDia) });
    i += porDia;
  }
  return res;
}
// lê a janela de agendar: início, dias da semana e tarefas por dia
function lerFormAgenda(f) {
  const fd = new FormData(f);
  return {
    inicio: String(fd.get('inicio') || ''),
    dias: fd.getAll('dias').map(Number),
    porDia: clamp(parseInt(fd.get('pordia'), 10) || 1, 1, 10)
  };
}
// mostra a prévia de como as tarefas vão ficar
function previaAgenda(f) {
  const pend = tarefasDoAgendamento(f.dataset.base, f.dataset.modo);
  const box = $('#ag-previa');
  const btn = f.querySelector('[type=submit]');
  if (!pend.length || !box) return;
  const g = { pend };
  const o = lerFormAgenda(f);
  const plano = calcAgenda(g.pend, o.inicio, o.dias, o.porDia);
  const verbo = f.dataset.modo === 'atrasadas' ? 'Reagendar ' : 'Agendar ';
  if (btn) {
    btn.disabled = !plano.length;
    btn.textContent = plano.length
      ? verbo + g.pend.length + (g.pend.length === 1 ? ' tarefa' : ' tarefas')
      : verbo.trim();
  }
  if (!o.dias.length) {
    box.innerHTML = '<div class="small muted">Escolha pelo menos um dia da semana.</div>';
    return;
  }
  if (!plano.length) {
    box.innerHTML = '<div class="small muted">Escolha a data de início.</div>';
    return;
  }
  box.innerHTML =
    '<div class="small"><b>' +
    g.pend.length +
    (g.pend.length === 1 ? ' tarefa' : ' tarefas') +
    ' em ' +
    plano.length +
    (plano.length === 1 ? ' dia' : ' dias') +
    '</b>, de ' +
    dataCurta(plano[0].data) +
    ' a ' +
    dataCurta(plano[plano.length - 1].data) +
    '</div>' +
    '<div class="ag-previa-lista">' +
    plano
      .map(
        (p) =>
          '<div class="ag-previa-dia"><span class="ag-previa-data">' +
          dataCurta(p.data) +
          '</span><span style="flex:1;min-width:0">' +
          p.tarefas.map((t) => '<span class="ag-previa-t">' + esc(t.texto) + '</span>').join('') +
          '</span></div>'
      )
      .join('') +
    '</div>';
}
// dia sugerido para agendar (o dia aberto no Planner, se for futuro)
function diaPadraoAgenda() {
  const hoje = diaKey();
  return ui.plannerDia && ui.plannerDia > hoje ? ui.plannerDia : hoje;
}
// janela de agendar o plano todo (ou reagendar as atrasadas)
function modalAgendarPlano(base, modo) {
  const atr = modo === 'atrasadas';
  const pend = tarefasDoAgendamento(base, modo);
  if (!pend.length) return;
  const g = { pend, plano: (S.planos || []).find((x) => x.base === base) };
  cdtNovo('ag-inicio', atr ? diaKey() : diaPadraoAgenda(), { recolhe: true });
  abrirModal(
    topoJanela(atr ? 'Reagendar atrasadas' : 'Agendar o plano') +
      '<div class="small muted">' +
      esc(g.plano ? g.plano.nome : 'Plano') +
      ' · ' +
      g.pend.length +
      (g.pend.length === 1 ? ' tarefa' : ' tarefas') +
      (atr
        ? (g.pend.length === 1 ? ' atrasada' : ' atrasadas') +
          ', na ordem em que estavam. Elas continuam no plano; só muda o dia.'
        : modo === 'todas'
          ? (g.pend.length === 1 ? ' não feita' : ' não feitas') +
            ', na ordem do plano. As feitas não mudam.'
          : ', na ordem das semanas e sessões.') +
      '</div>' +
      '<form class="col" data-form="agendar-plano" data-base="' +
      esc(base) +
      '" data-modo="' +
      (modo === 'atrasadas' || modo === 'todas' ? modo : '') +
      '">' +
      '<div class="row" style="gap:8px;align-items:flex-end">' +
      '<div class="campo" style="flex:1;min-width:0">Começar em' +
      cdtValor('ag-inicio', 'inicio', 'data-input="ag-previa"') +
      cdtCampo('ag-inicio') +
      '</div>' +
      '<label class="campo" style="width:118px">Por dia<select name="pordia" data-input="ag-previa">' +
      [1, 2, 3, 4, 5, 6]
        .map(
          (n) => '<option value="' + n + '">' + n + (n === 1 ? ' tarefa' : ' tarefas') + '</option>'
        )
        .join('') +
      '</select></label></div>' +
      cdtPainel('ag-inicio') +
      '<div class="campo">Dias da semana<div class="ag-dias">' +
      DIAS_AG.map(
        (d) =>
          '<label class="ag-dia"><input type="checkbox" name="dias" value="' +
          d[0] +
          '" data-input="ag-previa"' +
          ([1, 3, 5].indexOf(d[0]) >= 0 ? ' checked' : '') +
          '><span>' +
          d[1] +
          '</span></label>'
      ).join('') +
      '</div></div>' +
      '<div class="ag-previa" id="ag-previa" aria-live="polite"></div>' +
      '<button class="btn bloco" type="submit">Agendar</button></form>'
  );
  previaAgenda($('[data-form="agendar-plano"]'));
}
// janela de agendar uma tarefa
function modalAgendarTarefa(id) {
  const t = S.tarefas.find((x) => x.id === id);
  if (!t) return;
  const dia = diaPadraoAgenda();
  cdtNovo('ag-tarefa', dia, { prefixo: 'Agendar para ' });
  abrirModal(
    topoJanela('Agendar tarefa') +
      '<div class="bold">' +
      esc(t.texto) +
      '</div>' +
      '<button class="btn bloco" data-a="ag-tarefa-dia" data-id="' +
      t.id +
      '" data-k="' +
      dia +
      '">Para ' +
      cdtNome(dia) +
      '</button>' +
      '<div class="small muted" style="text-align:center">ou escolha outra data</div>' +
      '<form class="col" data-form="agendar-tarefa" data-id="' +
      t.id +
      '">' +
      cdtValor('ag-tarefa', 'data') +
      cdtPainel('ag-tarefa') +
      '<button class="btn bloco contorno" type="submit" data-cdt-rotulo="ag-tarefa">Agendar para ' +
      cdtNome(dia) +
      '</button></form>'
  );
}
// põe a tarefa num dia
function agendarTarefa(t, k) {
  t.data = k;
  t.atualizadoEm = Date.now();
}

// progresso de cada plano importado (1.9.0)
function progressoPlano(pl) {
  const hoje = diaKey();
  const ts = S.tarefas.filter(
    (t) => !APAGANDO.has(t.id) && (planoDaTarefa(t) || {}).base === pl.base
  );
  const feitas = ts.filter((t) => t.feita).length;
  const atrasadas = ts.filter((t) => !t.feita && ehData(t.data) && t.data < hoje);
  const comSemana = ts.filter((t) => t.semana != null);
  let semana = null,
    semanas = null;
  if (comSemana.length) {
    semanas = Math.max.apply(
      null,
      comSemana.map((t) => t.semana)
    );
    const prox = comSemana.filter((t) => !t.feita).sort(ordemPlano)[0];
    semana = prox ? prox.semana : semanas;
  }
  return { ts, feitas, atrasadas, semana, semanas };
}
// cartão "Seus planos" no fim do Planner
function cartaoPlanos() {
  const linhas = (S.planos || [])
    .slice()
    .sort((a, b) => (a.em || 0) - (b.em || 0))
    .map((pl) => [pl, progressoPlano(pl)])
    .filter((x) => x[1].ts.length);
  if (!linhas.length) return '';
  return (
    '<div class="card col pl-cartao"><div class="bold">' +
    (linhas.length === 1 ? 'Seu plano' : 'Seus planos') +
    '</div>' +
    linhas
      .map((x) => {
        const pl = x[0],
          p = x[1],
          tot = p.ts.length,
          at = p.atrasadas.length;
        const cat = pl.catId ? S.categorias.find((c) => c.id === pl.catId) : null;
        const cor = cat ? cat.cor : '#7D70E6',
          tc = tons(cor);
        const info = [p.feitas + ' de ' + tot + ' feitas'];
        if (p.semana != null)
          info.push(
            p.feitas === tot
              ? p.semanas + (p.semanas === 1 ? ' semana' : ' semanas')
              : 'semana ' + p.semana + ' de ' + p.semanas
          );
        return (
          '<div class="pl-linha">' +
          '<div class="row between" style="gap:8px;align-items:baseline">' +
          '<a class="bold small pl-nome" href="' +
          linkPlano(pl) +
          '">' +
          esc(pl.nome) +
          svg(I.chevR, 14) +
          '</a>' +
          (p.feitas === tot
            ? '<span class="pill verde" style="flex-shrink:0">Concluído</span>'
            : '<span class="tiny muted" style="flex-shrink:0">' +
              Math.round((100 * p.feitas) / tot) +
              '%</span>') +
          '</div>' +
          '<div class="barra" style="height:7px;background:' +
          tc.claro +
          '" role="progressbar" aria-label="Progresso de ' +
          esc(pl.nome) +
          '" aria-valuemin="0" aria-valuemax="' +
          tot +
          '" aria-valuenow="' +
          p.feitas +
          '"><div style="background:' +
          cor +
          ';width:' +
          ((100 * p.feitas) / tot).toFixed(1) +
          '%"></div></div>' +
          '<div class="row between" style="gap:8px;flex-wrap:wrap"><span class="tiny muted">' +
          info.join(' · ') +
          (at
            ? ' · <b class="pl-atraso">' + at + (at === 1 ? ' atrasada' : ' atrasadas') + '</b>'
            : '') +
          '</span>' +
          (at
            ? '<button class="ag-voltar" data-a="reagendar-plano" data-id="' +
              esc(pl.base) +
              '">Reagendar atrasadas</button>'
            : '') +
          '</div></div>'
        );
      })
      .join('') +
    '</div>'
  );
}
// tarefas que o formulário de agendar vai distribuir: as que esperam um dia, ou as atrasadas do plano
function tarefasDoAgendamento(base, modo) {
  // 1.11: "todas" = as não feitas do plano, na ordem do plano (planos com ou sem datas)
  if (modo === 'todas') return tarefasQueFaltam(base);
  if (modo === 'atrasadas') {
    const pl = (S.planos || []).find((x) => x.base === base);
    return pl
      ? progressoPlano(pl).atrasadas.sort((a, b) =>
          a.data < b.data ? -1 : a.data > b.data ? 1 : ordemPlano(a, b)
        )
      : [];
  }
  const g = gruposAAgendar().find((x) => x.base === base);
  return g ? g.pend : [];
}
// tira a tarefa do dia (volta para A agendar)
function desagendarTarefa(t) {
  t.data = '';
  t.atualizadoEm = Date.now();
}

// ---------- Importar plano de estudos ----------
function hashTexto(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
// texto -> plano (confere se é um plano do app)
function lerPlano(texto) {
  const pl = JSON.parse(texto);
  if (!pl || pl.tipo !== 'estudos-plano' || !Array.isArray(pl.tarefas)) throw new Error('formato');
  return pl;
}
// resumo do plano para a pergunta "importar?"
function resumoPlano(pl) {
  const datas = pl.tarefas
    .map((t) => t && t.data)
    .filter((d) => ehData(d))
    .sort();
  const semData = pl.tarefas.filter((t) => t && !ehData(t.data)).length;
  const f = (k) => {
    const d = keyParaData(k);
    return d.getDate() + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  };
  const partes = [];
  if (datas.length)
    partes.push(datas.length + ' tarefas de ' + f(datas[0]) + ' a ' + f(datas[datas.length - 1]));
  if (semData)
    partes.push(
      semData +
        (semData === 1 ? ' tarefa sem data, que vai' : ' tarefas sem data, que vão') +
        ' para "A agendar"'
    );
  return (
    (partes.join(' e ') || '0 tarefas') +
    ' em "' +
    ((pl.categoria && pl.categoria.nome) || 'Plano') +
    '"' +
    (pl.categoria && pl.categoria.metaSemanalMin
      ? ', com meta de ' + fmtDur(pl.categoria.metaSemanalMin * 60) + ' por semana'
      : '')
  );
}
// coloca as tarefas do plano no app (cria categoria e assuntos)
function importarPlano(pl) {
  const nomeCat =
    String((pl.categoria && pl.categoria.nome) || 'Plano')
      .trim()
      .slice(0, 40) || 'Plano';
  let cat = S.categorias.find((c) => c.nome.trim().toLowerCase() === nomeCat.toLowerCase());
  if (!cat) {
    const cor = (
      PALETA.find((x) => x.cor === (pl.categoria && pl.categoria.cor)) ||
      PALETA[S.categorias.length % PALETA.length]
    ).cor;
    cat = { id: uid(), nome: nomeCat, cor, metaSemanalMin: 0, assuntos: [] };
    S.categorias.push(cat);
  }
  if (pl.categoria && pl.categoria.metaSemanalMin)
    cat.metaSemanalMin = clamp(parseInt(pl.categoria.metaSemanalMin, 10) || 0, 0, 6000);
  const mapa = {};
  (pl.assuntos || [])
    .concat(pl.tarefas.map((t) => t.assunto))
    .filter(Boolean)
    .forEach((n0) => {
      const n = String(n0).trim().slice(0, 60),
        k = n.toLowerCase();
      if (!n || mapa[k]) return;
      let a = cat.assuntos.find((x) => x.nome.trim().toLowerCase() === k);
      if (!a) {
        a = { id: uid(), nome: n };
        cat.assuntos.push(a);
      }
      mapa[k] = a.id;
    });
  // sem "id" no arquivo, o id sai do conteúdo (nome e textos): assim importar o mesmo arquivo de novo não duplica
  const idPlano =
    String(pl.id || '')
      .replace(/[^\w-]/g, '')
      .slice(0, 40) ||
    'h' +
      hashTexto(
        String(pl.nome || '') +
          '|' +
          nomeCat +
          '|' +
          pl.tarefas.map((t) => (t && t.texto) || '').join('|')
      );
  const base = 'plano-' + idPlano + '-';
  let novas = 0,
    semData = 0;
  const num = (v) => {
    const n = parseInt(v, 10);
    return isFinite(n) && n >= 0 ? Math.min(n, 9999) : null;
  };
  pl.tarefas.forEach((t, i) => {
    if (!t || typeof t !== 'object') return;
    // o id vem da posição no arquivo: importar o mesmo plano de novo não duplica
    const id = base + i;
    if (S.tarefas.some((x) => x.id === id)) return;
    const nova = {
      id,
      texto: String(t.texto || 'Tarefa').slice(0, 200),
      data: '',
      feita: false,
      assuntoId: t.assunto ? mapa[String(t.assunto).trim().toLowerCase()] || '' : '',
      estMin: clamp(parseInt(t.estMin, 10) || 0, 0, 600),
      atualizadoEm: Date.now()
    };
    const lk = limparLink(t.link);
    if (lk) nova.link = lk;
    if (ehData(t.data)) nova.data = t.data;
    else {
      // sem data: fica em "A agendar", guardando a ordem do plano (semana, sessão e posição no arquivo)
      Object.assign(nova, {
        aAgendar: true,
        semana: num(t.semana),
        sessao: num(t.sessao),
        ordem: i
      });
      semData++;
    }
    S.tarefas.push(nova);
    novas++;
  });
  // reimportar devolve o que tinha sido removido deste plano (e o próprio plano)
  S.removidos = S.removidos.filter((x) => !doPlano(x, base));
  S.planos = (S.planos || [])
    .filter((x) => x.base !== base)
    .concat([
      { base, nome: String(pl.nome || nomeCat).slice(0, 80), em: Date.now(), catId: cat.id }
    ]);
  salvar();
  return { novas, semData };
}
// pergunta se quer importar e importa
async function perguntarEImportar(texto) {
  let pl;
  try {
    pl = lerPlano(texto);
  } catch (e) {
    toast('Esse arquivo não parece um plano do app');
    return;
  }
  if (
    !(await confirmar(
      'Importar "' + (pl.nome || 'plano') + '"? ' + resumoPlano(pl) + '.',
      'Importar plano',
      true
    ))
  )
    return;
  const r = importarPlano(pl);
  fecharModal();
  if (!r.novas) toast('Esse plano já estava importado');
  else if (r.semData)
    toast(r.semData + (r.semData === 1 ? ' tarefa foi' : ' tarefas foram') + ' para "A agendar"');
  else toast(r.novas + ' tarefas adicionadas ao Planner');
  if (r.semData) ir('agendar');
  else render();
}

// ações dos botões desta parte
Object.assign(acoes, {
  'colar-plano': () =>
    abrirModal(
      topoJanela('Colar plano') +
        '<form class="col" data-form="plano-texto">' +
        '<label class="campo">Texto do plano (começa com {)<textarea name="txt" rows="8" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:13px" required>' +
        '</textarea></label>' +
        '<button class="btn bloco" type="submit">Continuar</button></form>'
    ),
  'remover-plano': async (el) => {
    const base = el.dataset.id;
    const pend = S.tarefas.filter((t) => doPlano(t.id, base) && !t.feita);
    if (
      !(await confirmar(
        'Remover as ' + pend.length + ' tarefas ainda não feitas deste plano? As feitas continuam.',
        'Remover pendentes'
      ))
    )
      return;
    const fora = new Set(pend.map((t) => t.id));
    S.tarefas = S.tarefas.filter((t) => !fora.has(t.id));
    S.removidos = S.removidos.concat(pend.map((t) => t.id));
    if (!S.tarefas.some((t) => doPlano(t.id, base))) {
      S.planos = (S.planos || []).filter((x) => x.base !== base);
      // lápide do próprio plano: sem ela, o plano voltava na junção com outro aparelho
      S.removidos.push(base);
    }
    salvar();
    render();
    toast('Tarefas pendentes removidas');
  },
  'ag-plano': (el) => modalAgendarPlano(el.dataset.id),
  'reagendar-plano': (el) => modalAgendarPlano(el.dataset.id, 'atrasadas'),
  'ag-tarefa': (el) => modalAgendarTarefa(el.dataset.id),
  'ag-tarefa-dia': (el) => {
    const t = S.tarefas.find((x) => x.id === el.dataset.id);
    const k = el.dataset.k;
    if (!t || !ehData(k)) return;
    agendarTarefa(t, k);
    salvar();
    fecharModal();
    render();
    toast('Agendada para ' + (k === diaKey() ? 'hoje' : dataCurta(k)));
  },
  'ag-devolver': async (el) => {
    const g = gruposAAgendar().find((x) => x.base === el.dataset.id);
    if (!g || !g.agend.length) return;
    if (
      !(await confirmar(
        'Devolver para "A agendar" as ' +
          g.agend.length +
          ' tarefas agendadas e ainda não feitas deste plano? As feitas continuam onde estão.',
        'Desagendar',
        true
      ))
    )
      return;
    g.agend.forEach(desagendarTarefa);
    salvar();
    render();
    toast(
      g.agend.length +
        (g.agend.length === 1 ? ' tarefa voltou' : ' tarefas voltaram') +
        ' para "A agendar"'
    );
  }
});
