'use strict';
// =====================================================================
// app/habitos.js: Hábitos (aba do Planner): vista "Hoje" (checklist) e vista "Ano" (uma bolinha
// por dia), calendário do mês, janela de criar e editar hábito (ícone, cor, meta) e imagem do
// ano para compartilhar.
// =====================================================================

const SUGESTOES_HABITO = [
  ['💧', 'Beber água', 8, 'copos', 7, '#2F6FB5'],
  ['☀️', 'Acordar cedo', 1, '', 7, '#A86F14'],
  ['📚', 'Ler', 1, '', 7, '#C2417A'],
  ['🏃', 'Exercício', 1, '', 3, '#138A6E'],
  ['🧘', 'Alongar', 2, 'vezes', 7, '#8B7FEA'],
  ['📝', 'Diário', 1, '', 7, '#C9612A']
];
const EMOJIS_HABITO = [
  '💧',
  '☀️',
  '📚',
  '🏃',
  '🧘',
  '📝',
  '🤓',
  '💊',
  '🥗',
  '🛏️',
  '🦷',
  '🎨',
  '🎸',
  '🧹',
  '📵',
  '🙏',
  '💸',
  '🌱',
  '🧠',
  '✍️',
  '💪',
  '🚶',
  '🚴',
  '🏋️',
  '🎧',
  '🎹',
  '🗣️',
  '💻',
  '☕',
  '🍎',
  '😴',
  '🌙',
  '🐶',
  '❤️',
  '🍳',
  '🚭'
];
// ícone próprio: um emoji digitado (teclado de emojis) ou uma imagem pequena guardada no próprio hábito
const IMG_HABITO_OK = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
// imagem própria do hábito (se tiver e for válida)
const hbImg = (x) =>
  x && typeof x.img === 'string' && x.img.length < 60000 && IMG_HABITO_OK.test(x.img) ? x.img : '';
// ícone do hábito: a imagem própria ou o emoji
const hbIcone = (x) =>
  hbImg(x) ? '<img class="hb-img" src="' + hbImg(x) + '" alt="">' : esc((x && x.emoji) || '✅');
// pega só o primeiro emoji do texto (com tom de pele, bandeira etc.); devolve '' se não for emoji
function primeiroEmoji(txt) {
  txt = String(txt || '').trim();
  if (!txt) return '';
  let g = '';
  try {
    g =
      window.Intl && Intl.Segmenter
        ? new Intl.Segmenter('pt', { granularity: 'grapheme' })
            .segment(txt)
            [Symbol.iterator]()
            .next().value.segment
        : '';
  } catch (e) {
    g = '';
  }
  if (!g) {
    const m = txt.match(
      /^(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*)*)/u
    );
    g = m ? m[0] : '';
  }
  return /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(g) && g.length <= 16 ? g : '';
}
// lista de hábitos
const habitos = () => S.habitos || (S.habitos = []);
// quantas vezes por dia o hábito pede (mínimo 1)
const hbAlvo = (h) => Math.max(1, h.alvo || 1);
// quantas vezes foi feito num dia
const hbQtd = (h, k) => (h.marcas && h.marcas[k]) || 0;
// o hábito foi completado no dia?
const hbFeito = (h, k) => hbQtd(h, k) >= hbAlvo(h);
// texto da meta: "8 copos por dia" ou "Todo dia"
function hbMetaTexto(h) {
  const f = h.freq && h.freq < 7 ? h.freq + 'x por semana' : 'todo dia';
  return hbAlvo(h) > 1
    ? hbAlvo(h) +
        ' ' +
        (h.unidade || 'vezes') +
        ' por dia' +
        (h.freq && h.freq < 7 ? ' · ' + f : '')
    : capital(f);
}
// primeiro dia do hábito (criação ou primeira marca)
function hbInicio(h) {
  const marcados = Object.keys(h.marcas || {})
    .filter((k) => h.marcas[k] > 0)
    .sort();
  const criado = diaKey(new Date(h.criadoEm || Date.now()));
  return marcados.length && marcados[0] < criado ? marcados[0] : criado;
}
// porcentagem do ano cumprida (desde que o hábito começou)
function hbPct(h, ano) {
  const hoje = diaKey();
  let ini = ano + '-01-01';
  const fim = ano + '-12-31';
  const comeco = hbInicio(h);
  if (comeco > ini) ini = comeco;
  const ate = hoje < fim ? hoje : fim;
  if (ate < ini) return 0;
  let feitos = 0,
    dias = 0;
  for (let d = keyParaData(ini); diaKey(d) <= ate; d = addDias(d, 1)) {
    dias++;
    if (hbFeito(h, diaKey(d))) feitos++;
  }
  const esperado = dias * (h.freq && h.freq < 7 ? h.freq / 7 : 1);
  return esperado ? Math.min(100, Math.round((100 * feitos) / esperado)) : 0;
}
// sequência atual (dias seguidos, ou semanas seguidas se não é todo dia)
function hbSequencia(h) {
  const hoje = new Date();
  if (!h.freq || h.freq >= 7) {
    let d = hbFeito(h, diaKey(hoje)) ? hoje : addDias(hoje, -1),
      n = 0;
    while (hbFeito(h, diaKey(d))) {
      n++;
      d = addDias(d, -1);
    }
    return { n, un: n === 1 ? 'dia' : 'dias' };
  }
  const naSemana = (seg) => {
    let c = 0;
    for (let i = 0; i < 7; i++) if (hbFeito(h, diaKey(addDias(seg, i)))) c++;
    return c;
  };
  let seg = segunda(hoje),
    n = 0;
  if (naSemana(seg) < h.freq) seg = addDias(seg, -7);
  while (naSemana(seg) >= h.freq) {
    n++;
    seg = addDias(seg, -7);
  }
  return { n, un: n === 1 ? 'semana' : 'semanas' };
}
// cor de uma bolinha: vazia, parcial ou cheia
function hbCor(h, k, hoje) {
  const vazio = temaEscuro() ? '#2A2645' : '#ECEAF3';
  if (k > hoje) return temaEscuro() ? '#1F1C36' : '#F5F4F9';
  const q = hbQtd(h, k),
    a = hbAlvo(h);
  if (!q) return vazio;
  if (q >= a) return h.cor;
  return misturar(h.cor, vazio, 0.65 - 0.45 * (q / a));
}
// grade do ano: uma bolinha por dia
function hbGrade(h, ano) {
  const hoje = diaKey(),
    ini = segunda(keyParaData(ano + '-01-01'));
  let out = '';
  for (let d = ini, i = 0; i < 53 * 7 + 7; i++, d = addDias(d, 1)) {
    const k = diaKey(d);
    if (d.getFullYear() > ano && d.getDay() === 1) break;
    out +=
      d.getFullYear() !== ano
        ? '<i class="fora"></i>'
        : '<i style="background:' +
          hbCor(h, k, hoje) +
          '"' +
          (k === hoje ? ' class="hj"' : '') +
          '></i>';
  }
  return '<div class="hb-grade" aria-hidden="true">' + out + '</div>';
}
// a aba Hábitos (vista Hoje ou Ano)
function telaHabitos() {
  const ano = ui.hbAno || new Date().getFullYear();
  const lista = habitos();
  const hoje = diaKey();
  let h = '';
  if (!lista.length) {
    h +=
      '<div class="card col" style="gap:10px">' +
      '<div class="bold">Comece um hábito</div>' +
      '<div class="small muted">Cada dia vira uma bolinha no ano. Toque numa sugestão ou crie o seu.</div>' +
      '<div class="hb-sug">' +
      SUGESTOES_HABITO.map(
        (s, i) =>
          '<button class="hb-chip" data-a="hb-sugestao" data-i="' +
          i +
          '">' +
          s[0] +
          ' ' +
          s[1] +
          '</button>'
      ).join('') +
      '</div><button class="btn bloco" data-a="hb-novo">+ Criar hábito</button></div>';
    return h;
  }
  const vista = ui.hbVista || 'hoje';
  h +=
    '<div class="nm-seg" role="group" aria-label="Ver hábitos"><button class="' +
    (vista === 'ano' ? 'on' : '') +
    '" data-a="hb-vista" data-v="ano" aria-pressed="' +
    (vista === 'ano') +
    '">Ano</button><button class="' +
    (vista === 'hoje' ? 'on' : '') +
    '" data-a="hb-vista" data-v="hoje" aria-pressed="' +
    (vista === 'hoje') +
    '">Hoje</button></div>';
  if (vista === 'hoje') return h + telaHabitosHoje();
  h +=
    '<div class="row between">' +
    '<button class="icon-btn" data-a="hb-ano" data-d="-1" aria-label="Ano anterior">' +
    svg(I.back, 18) +
    '</button><span class="small bold">' +
    ano +
    '</span><button class="icon-btn" data-a="hb-ano" data-d="1" aria-label="Próximo ano"' +
    (ano >= new Date().getFullYear() ? ' disabled style="opacity:.3"' : '') +
    '>' +
    svg(I.chevR, 18) +
    '</button></div>';
  lista.forEach((x) => {
    const t = tons(x.cor),
      q = hbQtd(x, hoje),
      a = hbAlvo(x),
      feito = q >= a,
      seq = hbSequencia(x);
    h +=
      '<div class="card col hb-card" style="gap:10px">' +
      '<button class="hb-topo" data-a="hb-detalhe" data-id="' +
      x.id +
      '" aria-label="Abrir ' +
      esc(x.nome) +
      '"><span class="hb-emoji" style="background:' +
      t.claro +
      '">' +
      hbIcone(x) +
      '</span><span style="flex:1;min-width:0;text-align:left"><span class="bold hb-nome">' +
      esc(x.nome) +
      '</span><span class="tiny muted">' +
      esc(hbMetaTexto(x)) +
      '</span></span><span class="hb-pct" style="color:' +
      t.escuro +
      '">' +
      hbPct(x, ano) +
      '%</span></button>' +
      '<button class="hb-grade-btn" data-a="hb-detalhe" data-id="' +
      x.id +
      '" aria-label="Ver calendário de ' +
      esc(x.nome) +
      '">' +
      hbGrade(x, ano) +
      '</button>' +
      '<div class="row between"><span class="small muted">' +
      (seq.n
        ? '<span class="hb-seq">' +
          svg(I.flame, 14) +
          '</span>' +
          seq.n +
          ' ' +
          seq.un +
          (seq.un.indexOf('semana') === 0 ? ' seguidas' : ' seguidos')
        : 'Sem sequência ainda') +
      '</span>' +
      (a > 1
        ? '<span class="row" style="gap:6px"><button class="hb-mais menos" data-a="hb-menos" data-id="' +
          x.id +
          '" aria-label="Tirar um"' +
          (q ? '' : ' disabled') +
          '>−</button><span class="bold small" style="min-width:42px;text-align:center;color:' +
          (feito ? t.escuro : 'inherit') +
          '">' +
          q +
          '/' +
          a +
          '</span><button class="hb-mais" style="background:' +
          (feito ? x.cor : t.claro) +
          ';color:' +
          (feito ? '#fff' : t.escuro) +
          '" data-a="hb-mais" data-id="' +
          x.id +
          '" aria-label="Marcar mais um">+</button></span>'
        : '<button class="hb-hoje' +
          (feito ? ' on' : '') +
          '" style="--hb:' +
          x.cor +
          ';--hb-claro:' +
          t.claro +
          ';--hb-escuro:' +
          t.escuro +
          '" data-a="hb-hoje" data-id="' +
          x.id +
          '" aria-pressed="' +
          feito +
          '">' +
          (feito ? '✓ Feito hoje' : 'Marcar hoje') +
          '</button>') +
      '</div></div>';
  });
  h +=
    '<div class="row" style="gap:8px">' +
    '<button class="btn peq" style="flex:1" data-a="hb-novo">+ Novo hábito</button>' +
    '<button class="btn peq claro" style="flex:1" data-a="hb-compartilhar">' +
    svg('<path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', 16) +
    ' Compartilhar ano</button></div>';
  return h;
}
// ---- vista "Hoje": checklist neumórfico (baseado em Uiverse.io, por chase2k25) ----
const NM_CK =
  '<span class="nm-ck" aria-hidden="true"><svg viewBox="0 0 24 24">' +
  '<polyline points="20 6 9 17 4 12"/></svg></span>';
// quantos hábitos foram feitos hoje, de quantos
function hbFeitosHoje() {
  const hoje = diaKey(),
    l = habitos();
  return { f: l.filter((x) => hbFeito(x, hoje)).length, t: l.length };
}
// frase do anel de hoje
function hbFraseHoje(f, t) {
  return f >= t
    ? 'Dia completo! 🎉'
    : f === 0
      ? 'Bora começar'
      : 'Faltam ' + (t - f) + ' para fechar o dia';
}
// linha de baixo de cada hábito na vista Hoje
function hbSubHoje(x) {
  if (x.freq && x.freq < 7) {
    const seg = segunda(new Date());
    let c = 0;
    for (let i = 0; i < 7; i++) if (hbFeito(x, diaKey(addDias(seg, i)))) c++;
    return x.freq + 'x por semana · ' + c + ' de ' + x.freq + ' nesta semana';
  }
  const sq = hbSequencia(x);
  return (
    (hbAlvo(x) > 1 ? hbAlvo(x) + ' ' + (x.unidade || 'vezes') + ' por dia' : 'todo dia') +
    (sq.n ? ' · ' + sq.n + ' ' + sq.un + ' seguidos' : '')
  );
}
// a vista Hoje: anel e checklist
function telaHabitosHoje() {
  const hoje = new Date(),
    k = diaKey(hoje),
    c = hbFeitosHoje();
  const R = 125.7;
  let h =
    '<div class="nm"><div class="nm-card">' +
    '<div class="nm-top"><div class="nm-ring">' +
    '<svg viewBox="0 0 48 48" aria-hidden="true">' +
    '<circle cx="24" cy="24" r="20" class="nm-arco" stroke-dasharray="' +
    R +
    '" stroke-dashoffset="' +
    (R * (1 - (c.t ? c.f / c.t : 0))).toFixed(1) +
    '"/></svg><b class="nm-cnt">' +
    c.f +
    '/' +
    c.t +
    '</b></div>' +
    '<div style="min-width:0"><p class="nm-tt">' +
    capital(DIAS_LONGOS[hoje.getDay()]) +
    ', ' +
    hoje.getDate() +
    ' de ' +
    MESES[hoje.getMonth()] +
    '</p><p class="nm-sub nm-frase">' +
    hbFraseHoje(c.f, c.t) +
    '</p></div></div>';
  habitos().forEach((x) => {
    const q = hbQtd(x, k),
      a = hbAlvo(x),
      feito = q >= a;
    const nome =
      (hbImg(x) || (x.emoji && x.emoji !== '✅')
        ? '<span class="nm-em" aria-hidden="true">' + hbIcone(x) + '</span>'
        : '') + esc(x.nome);
    if (a > 1) {
      h +=
        '<div class="nm-l nm-qtd' +
        (feito ? ' feito' : '') +
        '"><span class="nm-tx">' +
        nome +
        '<small>' +
        esc(hbSubHoje(x)) +
        '</small></span>' +
        '<button class="nm-b" data-a="hb-menos" data-id="' +
        x.id +
        '" aria-label="Tirar um de ' +
        esc(x.nome) +
        '">−</button><span class="nm-n">' +
        q +
        '/' +
        a +
        '</span><button class="nm-b" data-a="hb-mais" data-id="' +
        x.id +
        '" aria-label="Mais um de ' +
        esc(x.nome) +
        '">+</button></div>';
    } else {
      h +=
        '<label class="nm-l"><input type="checkbox" class="nm-input" data-input="hb-ck" data-id="' +
        x.id +
        '"' +
        (feito ? ' checked' : '') +
        '>' +
        NM_CK +
        '<span class="nm-tx">' +
        nome +
        '<small>' +
        esc(hbSubHoje(x)) +
        '</small></span></label>';
    }
  });
  h +=
    '</div></div>' +
    '<button class="btn peq claro" style="align-self:center" data-a="hb-novo">+ Novo hábito</button>';
  return h;
}
// atualiza só o anel de hoje
function hbAtualizarAnel() {
  const c = hbFeitosHoje(),
    R = 125.7;
  const arco = document.querySelector('.nm-arco');
  if (arco) arco.setAttribute('stroke-dashoffset', (R * (1 - (c.t ? c.f / c.t : 0))).toFixed(1));
  const n = document.querySelector('.nm-cnt');
  if (n) n.textContent = c.f + '/' + c.t;
  const fr = document.querySelector('.nm-frase');
  if (fr) fr.textContent = hbFraseHoje(c.f, c.t);
}
// soma (ou tira) marcas de um hábito num dia
function hbMarcar(id, k, delta, ciclo) {
  const x = habitos().find((y) => y.id === id);
  if (!x) return null;
  x.marcas = x.marcas || {};
  const a = hbAlvo(x);
  let q = hbQtd(x, k) + delta;
  if (ciclo && q > a) q = 0;
  q = clamp(q, 0, a);
  if (q) x.marcas[k] = q;
  else delete x.marcas[k];
  x.atualizadoEm = Date.now();
  salvar();
  return x;
}
// detalhe: calendário do mês com dias grandes para marcar dias passados
function modalHabito(id) {
  const x = habitos().find((y) => y.id === id);
  if (!x) {
    fecharModal();
    return;
  }
  const t = tons(x.cor),
    hoje = diaKey();
  const base = ui.hbMes
    ? keyParaData(ui.hbMes + '-01')
    : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const mesK = base.getFullYear() + '-' + pad(base.getMonth() + 1);
  const ini = segunda(base),
    a = hbAlvo(x);
  let cal = '';
  ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach((l) => {
    cal += '<span class="hb-dsem">' + l + '</span>';
  });
  for (let d = ini; ; d = addDias(d, 1)) {
    if (d.getMonth() !== base.getMonth() && d > base && d.getDay() === 1) break;
    const k = diaKey(d),
      fora = d.getMonth() !== base.getMonth(),
      fut = k > hoje,
      q = hbQtd(x, k);
    if (fora) {
      cal += '<span></span>';
      continue;
    }
    cal +=
      '<button class="hb-cal-dia' +
      (k === hoje ? ' hj' : '') +
      '" style="background:' +
      hbCor(x, k, hoje) +
      ';color:' +
      (q >= a ? '#fff' : 'var(--ink)') +
      '" data-a="hb-cal" data-id="' +
      x.id +
      '" data-k="' +
      k +
      '"' +
      (fut ? ' disabled' : '') +
      ' aria-label="' +
      d.getDate() +
      ': ' +
      q +
      ' de ' +
      a +
      '">' +
      d.getDate() +
      (a > 1 && q ? '<small>' + q + '/' + a + '</small>' : '') +
      '</button>';
  }
  const ano = new Date().getFullYear(),
    seq = hbSequencia(x);
  const totalFeitos = Object.keys(x.marcas || {}).filter((k) => hbFeito(x, k)).length;
  abrirModal(
    topoJanela(
      hbImg(x)
        ? '<span class="hb-h2-img">' + hbIcone(x) + '</span> ' + esc(x.nome)
        : esc((x.emoji || '') + ' ' + x.nome),
      { estiloTitulo: 'min-width:0;overflow:hidden;text-overflow:ellipsis' }
    ) +
      '<div class="hb-stats"><div><b style="color:' +
      t.escuro +
      '">' +
      hbPct(x, ano) +
      '%</b><span>em ' +
      ano +
      '</span></div><div><b style="color:' +
      t.escuro +
      '">' +
      seq.n +
      '</b><span>' +
      seq.un +
      ' seguid' +
      (seq.un.indexOf('semana') === 0 ? 'as' : 'os') +
      '</span></div><div><b style="color:' +
      t.escuro +
      '">' +
      totalFeitos +
      '</b><span>dias cumpridos</span></div></div>' +
      '<div class="row between">' +
      '<button class="icon-btn" style="background:var(--bg)" data-a="hb-mes" data-id="' +
      x.id +
      '" data-d="-1" aria-label="Mês anterior">' +
      svg(I.back, 18) +
      '</button><span class="bold">' +
      capital(MESES[base.getMonth()]) +
      ' de ' +
      base.getFullYear() +
      '</span><button class="icon-btn" style="background:var(--bg)" data-a="hb-mes" data-id="' +
      x.id +
      '" data-d="1" aria-label="Próximo mês"' +
      (mesK >= hoje.slice(0, 7) ? ' disabled style="opacity:.3;background:var(--bg)"' : '') +
      '>' +
      svg(I.chevR, 18) +
      '</button></div>' +
      '<div class="hb-cal">' +
      cal +
      '</div>' +
      '<div class="tiny muted" style="text-align:center">' +
      (a > 1
        ? 'Toque num dia para somar um (depois de ' + a + ' volta para zero).'
        : 'Toque num dia para marcar ou desmarcar.') +
      '</div>' +
      '<div class="row" style="gap:8px">' +
      '<button class="btn contorno" style="flex:1" data-a="hb-editar" data-id="' +
      x.id +
      '">Editar</button><button class="btn contorno" style="flex:1" data-a="hb-apagar" data-id="' +
      x.id +
      '">Apagar</button></div>'
  );
}
let rascHabito = null;
// grade de ícones: se o ícone escolhido é próprio (imagem ou emoji fora da lista), ele aparece primeiro, já marcado
function hbGradeIcones(r) {
  const proprio = r.img
    ? '<button type="button" class="on" data-a="hb-rasc-emoji" data-v="__img" aria-pressed="true" aria-label="Sua imagem">' +
      '<img class="hb-img" src="' +
      r.img +
      '" alt=""></button>'
    : r.emoji && EMOJIS_HABITO.indexOf(r.emoji) < 0 && r.emoji !== '✅'
      ? '<button type="button" class="on" data-a="hb-rasc-emoji" data-v="' +
        esc(r.emoji) +
        '" aria-pressed="true">' +
        esc(r.emoji) +
        '</button>'
      : '';
  return (
    proprio +
    EMOJIS_HABITO.map((e) => {
      const on = !r.img && r.emoji === e;
      return (
        '<button type="button" class="' +
        (on ? 'on' : '') +
        '" data-a="hb-rasc-emoji" data-v="' +
        e +
        '" aria-pressed="' +
        on +
        '">' +
        e +
        '</button>'
      );
    }).join('')
  );
}
// redesenha a grade de ícones da janela do hábito
function hbAtualizarGrade() {
  const g = $('.hb-emojis');
  if (g && rascHabito) g.innerHTML = hbGradeIcones(rascHabito);
}
// imagem (PNG, JPG, ICO, SVG...) vira um quadradinho de 80 px, recortado no meio, para não pesar na sincronização
async function lerImagemHabito(arq) {
  const url = URL.createObjectURL(arq);
  try {
    const img = new Image();
    await new Promise((ok, erro) => {
      img.onload = ok;
      img.onerror = erro;
      img.src = url;
    });
    const w = img.naturalWidth || img.width || 80,
      h = img.naturalHeight || img.height || 80,
      lado = Math.min(w, h);
    const cv = document.createElement('canvas');
    cv.width = cv.height = 80;
    const c = cv.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(img, (w - lado) / 2, (h - lado) / 2, lado, lado, 0, 0, 80, 80);
    let d = cv.toDataURL('image/png');
    if (d.length > 40000) d = cv.toDataURL('image/jpeg', 0.85);
    return IMG_HABITO_OK.test(d) ? d : '';
  } finally {
    URL.revokeObjectURL(url);
  }
}
// janela de criar ou editar hábito
function modalNovoHabito(id, sug) {
  const x = id ? habitos().find((y) => y.id === id) : null;
  rascHabito = x
    ? { id: x.id, emoji: x.emoji, img: hbImg(x), cor: x.cor }
    : {
        id: '',
        emoji: sug ? sug[0] : '✅',
        img: '',
        cor: sug ? sug[5] : PALETA[habitos().length % PALETA.length].cor
      };
  const r = rascHabito;
  const v =
    x ||
    (sug
      ? { nome: sug[1], alvo: sug[2], unidade: sug[3], freq: sug[4] }
      : { nome: '', alvo: 1, unidade: '', freq: 7 });
  abrirModal(
    topoJanela(x ? 'Editar hábito' : 'Novo hábito') +
      '<form class="col" data-form="habito"><label class="campo">Nome<input name="nome" value="' +
      esc(v.nome) +
      '" placeholder="Beber água, ler, alongar…" maxlength="40" required></label>' +
      '<div class="campo">Ícone<div class="hb-emojis">' +
      hbGradeIcones(r) +
      '</div></div>' +
      '<div class="hb-proprio"><span class="small muted">Ou use o seu:</span>' +
      '<input class="campo-linha hb-emoji-campo" name="emojiProprio" data-input="hb-emoji-proprio" placeholder="😀 emoji" aria-label="Digite um emoji do teclado" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="16">' +
      '<label class="btn peq claro">Imagem<input type="file" accept="image/*,.ico" data-input="hb-img" class="sr-only">' +
      '</label></div>' +
      '<div class="campo">Cor<div class="cores">' +
      PALETA.map(
        (p) =>
          '<button type="button" class="' +
          (r.cor === p.cor ? 'on' : '') +
          '" style="background:' +
          p.cor +
          '" data-a="hb-rasc-cor" data-v="' +
          p.cor +
          '" aria-label="' +
          p.nome +
          '" aria-pressed="' +
          (r.cor === p.cor) +
          '"></button>'
      ).join('') +
      '</div></div>' +
      '<div class="row" style="gap:8px">' +
      '<label class="campo" style="width:110px">Por dia<input type="number" name="alvo" min="1" max="50" inputmode="numeric" value="' +
      hbAlvo(v) +
      '"></label><label class="campo" style="flex:1">Unidade (opcional)<input name="unidade" value="' +
      esc(v.unidade || '') +
      '" placeholder="copos, páginas…" maxlength="16"></label></div>' +
      '<label class="campo">Com que frequência<select name="freq">' +
      [
        [7, 'Todo dia'],
        [6, '6x por semana'],
        [5, '5x por semana'],
        [4, '4x por semana'],
        [3, '3x por semana'],
        [2, '2x por semana'],
        [1, '1x por semana']
      ]
        .map(
          (f) =>
            '<option value="' +
            f[0] +
            '"' +
            ((v.freq || 7) === f[0] ? ' selected' : '') +
            '>' +
            f[1] +
            '</option>'
        )
        .join('') +
      '</select></label>' +
      '<button class="btn bloco" type="submit">Salvar</button></form>'
  );
}
// imagem do ano dos hábitos para compartilhar
async function imagemHabitos() {
  const ano = ui.hbAno || new Date().getFullYear();
  const lista = habitos().slice(0, 8);
  const W = 1080,
    H = 1920,
    cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d');
  const fonte = (peso, px) => peso + ' ' + px + 'px Nunito, "Segoe UI", system-ui, sans-serif';
  const rr = (x, y, w, h, r) => {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };
  c.fillStyle = '#121022';
  c.fillRect(0, 0, W, H);
  try {
    const ic = new Image();
    ic.src = 'icons/icon-192.png';
    await new Promise((ok) => {
      ic.onload = ok;
      ic.onerror = ok;
    });
    rr(90, 110, 110, 110, 28);
    c.save();
    c.clip();
    c.drawImage(ic, 90, 110, 110, 110);
    c.restore();
  } catch (e) {
    /* */
  }
  c.fillStyle = '#FFFFFF';
  c.font = fonte(800, 62);
  c.fillText('Meus hábitos', 230, 180);
  c.fillStyle = '#ABA0FF';
  c.font = fonte(700, 38);
  c.fillText(ano + ' em bolinhas', 232, 228);
  const cols = 53,
    gx = 90,
    gw = W - 180,
    passo = gw / cols,
    lado = passo * 0.78;
  const util = H - 300 - 140,
    bloco = Math.min(84 + 7 * passo + 46, util / Math.max(1, lista.length));
  const topo = 300 + Math.max(0, (util - bloco * lista.length) / 2);
  const linha = Math.min(passo, (bloco - 90) / 7);
  const hoje = diaKey(),
    ini = segunda(keyParaData(ano + '-01-01'));
  // ícones de imagem: carrega antes de desenhar
  const imgs = await Promise.all(
    lista.map((x) =>
      hbImg(x)
        ? new Promise((ok) => {
            const im = new Image();
            im.onload = () => ok(im);
            im.onerror = () => ok(null);
            im.src = hbImg(x);
          })
        : null
    )
  );
  lista.forEach((x, i) => {
    const y0 = topo + i * bloco;
    c.fillStyle = '#1D1A33';
    rr(60, y0, W - 120, bloco - 24, 30);
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.font = fonte(800, 38);
    let nx = 90;
    if (imgs[i]) {
      c.save();
      rr(90, y0 + 22, 46, 46, 12);
      c.clip();
      c.drawImage(imgs[i], 90, y0 + 22, 46, 46);
      c.restore();
      nx = 148;
    }
    let nome = (!imgs[i] && x.emoji ? x.emoji + ' ' : '') + x.nome;
    while (c.measureText(nome).width > 560 - (nx - 90) && nome.length > 4)
      nome = nome.slice(0, -2) + '…';
    c.fillText(nome, nx, y0 + 58);
    const nw = c.measureText(nome + '  ').width;
    c.fillStyle = '#8D88A8';
    c.font = fonte(600, 28);
    c.fillText('· ' + hbMetaTexto(x), nx + nw, y0 + 58);
    c.textAlign = 'right';
    c.fillStyle = misturar(x.cor, '#FFFFFF', 0.35);
    c.font = fonte(800, 40);
    c.fillText(hbPct(x, ano) + '%', W - 90, y0 + 58);
    c.textAlign = 'left';
    const vazio = '#2A2645',
      fut = '#1F1C36';
    let col = 0;
    for (let d = ini; ; d = addDias(d, 1)) {
      if (d.getFullYear() > ano && d.getDay() === 1) break;
      const row = (d.getDay() + 6) % 7;
      if (row === 0 && d > ini) col++;
      if (d.getFullYear() !== ano) continue;
      const k = diaKey(d),
        q = hbQtd(x, k),
        a = hbAlvo(x);
      c.fillStyle =
        k > hoje
          ? fut
          : !q
            ? vazio
            : q >= a
              ? x.cor
              : misturar(x.cor, vazio, 0.65 - 0.45 * (q / a));
      const l = Math.min(lado, linha * 0.78);
      rr(gx + col * passo, y0 + 84 + row * linha, l, l, l * 0.3);
      c.fill();
    }
  });
  c.fillStyle = '#8D88A8';
  c.font = fonte(800, 30);
  c.textAlign = 'center';
  c.fillText('Estudos', W / 2, H - 70);
  c.textAlign = 'left';
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const arq = new File([blob], 'meus-habitos-' + ano + '.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [arq] })) {
    try {
      await navigator.share({ files: [arq], title: 'Meus hábitos' });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const el = document.createElement('a');
  el.href = URL.createObjectURL(blob);
  el.download = arq.name;
  document.body.appendChild(el);
  el.click();
  setTimeout(() => {
    URL.revokeObjectURL(el.href);
    el.remove();
  }, 1500);
}

// ações dos botões desta parte
Object.assign(acoes, {
  'hb-ano': (el) => {
    const a = (ui.hbAno || new Date().getFullYear()) + Number(el.dataset.d);
    if (a > new Date().getFullYear()) return;
    ui.hbAno = a;
    render();
  },
  'hb-vista': (el) => {
    ui.hbVista = el.dataset.v;
    render();
  },
  'hb-novo': () => modalNovoHabito(),
  'hb-sugestao': (el) => modalNovoHabito(null, SUGESTOES_HABITO[Number(el.dataset.i)]),
  'hb-editar': (el) => modalNovoHabito(el.dataset.id),
  'hb-rasc-emoji': (el) => {
    if (!rascHabito || el.dataset.v === '__img') return;
    rascHabito.emoji = el.dataset.v;
    rascHabito.img = '';
    if (el.parentNode.querySelector('[data-v="__img"]') || EMOJIS_HABITO.indexOf(el.dataset.v) >= 0)
      hbAtualizarGrade();
    else
      el.parentNode.querySelectorAll('button').forEach((b) => {
        b.classList.toggle('on', b === el);
        b.setAttribute('aria-pressed', b === el);
      });
  },
  'hb-rasc-cor': (el) => {
    if (!rascHabito) return;
    rascHabito.cor = el.dataset.v;
    el.parentNode.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', b === el);
      b.setAttribute('aria-pressed', b === el);
    });
  },
  'hb-detalhe': (el) => {
    ui.hbMes = null;
    modalHabito(el.dataset.id);
  },
  'hb-mes': (el) => {
    const b = ui.hbMes ? keyParaData(ui.hbMes + '-01') : new Date();
    const n = new Date(b.getFullYear(), b.getMonth() + Number(el.dataset.d), 1);
    if (diaKey(n) > diaKey()) return;
    ui.hbMes = n.getFullYear() + '-' + pad(n.getMonth() + 1);
    modalHabito(el.dataset.id);
  },
  'hb-cal': (el) => {
    if (el.dataset.k > diaKey()) return;
    hbMarcar(el.dataset.id, el.dataset.k, 1, true);
    modalHabito(el.dataset.id);
    render();
  },
  'hb-hoje': (el) => {
    const x = habitos().find((y) => y.id === el.dataset.id);
    if (!x) return;
    const k = diaKey();
    hbMarcar(x.id, k, hbFeito(x, k) ? -hbAlvo(x) : hbAlvo(x));
    render();
    if (hbFeito(x, k)) toast((hbImg(x) ? '' : (x.emoji || '✅') + ' ') + x.nome + ' feito hoje');
  },
  'hb-mais': (el) => {
    const x = hbMarcar(el.dataset.id, diaKey(), 1);
    render();
    if (x && hbQtd(x, diaKey()) === hbAlvo(x))
      toast('🎉 Meta de ' + x.nome.toLowerCase() + ' batida hoje');
  },
  'hb-menos': (el) => {
    hbMarcar(el.dataset.id, diaKey(), -1);
    render();
  },
  'hb-apagar': async (el) => {
    const x = habitos().find((y) => y.id === el.dataset.id);
    if (!x) return;
    if (!(await confirmar('Apagar "' + x.nome + '" e todo o histórico dele?', 'Apagar'))) {
      modalHabito(x.id);
      return;
    }
    S.habitos = habitos().filter((y) => y.id !== x.id);
    S.removidos.push(x.id);
    salvar();
    fecharModal();
    render();
    toast('Hábito apagado');
  },
  'hb-compartilhar': async (el) => {
    el.disabled = true;
    try {
      await imagemHabitos();
    } finally {
      el.disabled = false;
    }
  }
});
