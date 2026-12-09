'use strict';
// =====================================================================
// cadernos/flashcards.js: Cadernos: revisar flashcards (um cartão por vez) e responder
// questionários (ganha XP).
// =====================================================================

// revisar flashcards
let rev = null;
// começa a revisão dos flashcards do bloco
function abrirRevisao(bid) {
  const b = acharBloco(bid);
  if (!b) return;
  const cards = (b.cards || []).filter((c) => c.f.trim());
  if (!cards.length) return;
  rev = {
    bid,
    fila: cards.slice().sort(() => Math.random() - 0.5),
    i: 0,
    virado: false,
    acertos: 0
  };
  desenharRevisao();
}
// mostra o cartão atual (ou o fim da revisão)
function desenharRevisao() {
  const r = rev;
  let h = topoJanela('Revisar flashcards');
  if (r.i >= r.fila.length) {
    const b = acharBloco(r.bid);
    const ganho = darXP(b, 'revisao', r.acertos, 'Flashcards');
    h +=
      '<div class="col" style="align-items:center;text-align:center;gap:10px;padding:10px 0">' +
      '<div class="display" style="font-size:30px">' +
      r.acertos +
      ' de ' +
      r.fila.length +
      '</div><div class="muted">' +
      (r.acertos === r.fila.length ? 'Gabaritou!' : 'Bora revisar de novo depois.') +
      '</div>' +
      (ganho
        ? '<div class="pill amarelo">+' + ganho + ' XP</div>'
        : '<div class="small muted">XP de revisão deste baralho já contou hoje.</div>') +
      '</div><button class="btn bloco" data-c="revisar" data-id="' +
      r.bid +
      '">Revisar de novo</button>';
  } else {
    const c = r.fila[r.i];
    h +=
      '<div class="small muted">' +
      (r.i + 1) +
      ' de ' +
      r.fila.length +
      '</div><button class="flashcard' +
      (r.virado ? ' virado' : '') +
      '" data-c="virar">' +
      '<span class="tiny muted">' +
      (r.virado ? 'Resposta' : 'Pergunta · toque para virar') +
      '</span>' +
      (acharBloco(r.bid) && acharBloco(r.bid).codigo
        ? '<pre class="fc-pre">' + esc(r.virado ? c.v || '(sem resposta)' : c.f) + '</pre>'
        : '<span class="fc-texto">' + esc(r.virado ? c.v || '(sem resposta)' : c.f) + '</span>') +
      '</button>';
    if (r.virado)
      h +=
        '<div class="grid2">' +
        '<button class="btn perigo" data-c="rev-resp" data-v="0">Errei</button>' +
        '<button class="btn" style="background:var(--verde)" data-c="rev-resp" data-v="1">Acertei</button>' +
        '</div>';
  }
  abrirModal(h);
}

// treinar questionário
let qz = null;
// começa o questionário do bloco
function abrirQuiz(bid) {
  const b = acharBloco(bid);
  if (!b) return;
  const qs = (b.perguntas || []).filter(quizValida);
  if (!qs.length) return;
  qz = { bid, qs, i: 0, resp: null, acertos: 0 };
  desenharQuiz();
}
// mostra a pergunta atual (ou o resultado)
function desenharQuiz() {
  const r = qz;
  const b = acharBloco(r.bid);
  let h = topoJanela(esc((b && b.titulo) || 'Questionário'));
  if (r.i >= r.qs.length) {
    if (b && (b.melhor == null || r.acertos > b.melhor)) {
      b.melhor = r.acertos;
      gravarPagina(editando);
    }
    const ganho = darXP(
      b,
      'quiz',
      r.acertos * 3 + (r.acertos === r.qs.length ? 10 : 0),
      'Questionário'
    );
    h +=
      '<div class="col" style="align-items:center;text-align:center;gap:10px;padding:10px 0">' +
      '<div class="display" style="font-size:30px">' +
      r.acertos +
      ' de ' +
      r.qs.length +
      '</div><div class="muted">' +
      (r.acertos === r.qs.length ? 'Gabaritou!' : 'Revise as que errou e tente de novo.') +
      '</div>' +
      (ganho
        ? '<div class="pill amarelo">+' + ganho + ' XP</div>'
        : '<div class="small muted">O XP deste questionário já contou hoje.</div>') +
      '</div><button class="btn bloco" data-c="treinar" data-id="' +
      r.bid +
      '">Fazer de novo</button>';
  } else {
    const q = r.qs[r.i];
    h +=
      '<div class="barra"><div style="width:' +
      (100 * r.i) / r.qs.length +
      '%"></div></div><div class="display" style="font-size:20px;font-weight:500;line-height:1.3">' +
      esc(q.p) +
      '</div>';
    q.opcoes.forEach((o, k) => {
      if (!o.trim()) return;
      let cls = '';
      if (r.resp != null) {
        if (k === q.certa) cls = ' certa';
        else if (k === r.resp) cls = ' errada';
      }
      h +=
        '<button class="qz-resp' +
        cls +
        '" data-c="qz-responder" data-v="' +
        k +
        '" ' +
        (r.resp != null ? 'disabled' : '') +
        '><span class="qz-letra">' +
        'ABCD'[k] +
        '</span><span>' +
        esc(o) +
        '</span></button>';
    });
    if (r.resp != null)
      h +=
        '<div class="' +
        (r.resp === q.certa ? 'aviso' : 'erro') +
        ' bold">' +
        (r.resp === q.certa ? 'Isso! +3 XP' : 'Quase. A certa é a ' + 'ABCD'[q.certa] + '.') +
        '</div><button class="btn bloco" data-c="qz-prox">' +
        (r.i + 1 < r.qs.length ? 'Próxima' : 'Ver resultado') +
        '</button>';
  }
  abrirModal(h);
}
// dá XP pela revisão ou questionário (uma vez por dia por bloco)
function darXP(b, tipo, xp, motivo) {
  if (!b || xp <= 0) return 0;
  const hoje = diaKey();
  b.xpDias = b.xpDias || {};
  if (b.xpDias[tipo] === hoje) return 0;
  b.xpDias[tipo] = hoje;
  gravarPagina(editando);
  S.xpExtra = S.xpExtra || [];
  S.xpExtra.push({ id: uid(), xp, em: Date.now(), motivo });
  salvar();
  return xp;
}

// ações dos botões desta parte
Object.assign(acoesCaderno, {
  'fc-add': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    b.cards.push({ f: '', v: '' });
    gravarPagina(editando);
    rerenderPagina();
    focarUltimo('[data-campo="fc-f"][data-id="' + b.id + '"]');
  },
  'fc-del': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    b.cards.splice(Number(el.dataset.i), 1);
    gravarPagina(editando);
    rerenderPagina();
  },
  'qz-add': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    b.perguntas.push({ p: '', opcoes: ['', '', '', ''], certa: 0 });
    gravarPagina(editando);
    rerenderPagina();
    focarUltimo('[data-campo="qz-p"][data-id="' + b.id + '"]');
  },
  'qz-del': (el) => {
    lerTextosAbertos();
    const b = acharBloco(el.dataset.id);
    b.perguntas.splice(Number(el.dataset.i), 1);
    gravarPagina(editando);
    rerenderPagina();
  },
  'revisar': (el) => {
    gravarAgora();
    abrirRevisao(el.dataset.id);
  },
  'virar': () => {
    if (rev) {
      rev.virado = !rev.virado;
      desenharRevisao();
    }
  },
  'rev-resp': (el) => {
    if (!rev) return;
    if (el.dataset.v === '1') rev.acertos++;
    rev.i++;
    rev.virado = false;
    desenharRevisao();
  },
  'treinar': (el) => {
    gravarAgora();
    abrirQuiz(el.dataset.id);
  },
  'qz-responder': (el) => {
    if (!qz || qz.resp != null) return;
    qz.resp = Number(el.dataset.v);
    if (qz.resp === qz.qs[qz.i].certa) qz.acertos++;
    desenharQuiz();
  },
  'qz-prox': () => {
    if (!qz) return;
    qz.i++;
    qz.resp = null;
    desenharQuiz();
  }
});
