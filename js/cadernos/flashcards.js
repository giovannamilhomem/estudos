'use strict';
// =====================================================================
// cadernos/flashcards.js: Cadernos: revisar flashcards (um cartão por vez) e responder
// questionários (ganha XP).
// =====================================================================

// ---------- agenda de revisão (revisão espaçada) ----------
// Cada cartão guarda duas coisas a mais, junto com a pergunta (f) e a resposta (v):
//   revisarEm: o dia em que deve ser revisado, como "2026-12-09";
//   intervalo: quantos dias faltam entre uma revisão e a próxima.
// Cartão sem revisarEm (os que já existiam) conta como "para revisar hoje".
// A agenda fica dentro da página, então sincroniza junto com ela.

// os intervalos, em dias, conforme a pessoa vai acertando
const INTERVALOS_REVISAO = [1, 3, 7, 14, 30];

// o próximo intervalo depois de "Acertei" (1 -> 3 -> 7 -> 14 -> 30, e fica em 30)
function proximoIntervalo(atual) {
  const maior = INTERVALOS_REVISAO.find((d) => d > (atual || 0));
  return maior || INTERVALOS_REVISAO[INTERVALOS_REVISAO.length - 1];
}

// muda a agenda do cartão conforme a resposta: 'errei', 'dificil' ou 'acertei'
//   errei: volta amanhã (e o intervalo recomeça em 1 dia)
//   dificil: mantém o intervalo de agora
//   acertei: o intervalo aumenta
function agendarCartao(c, resposta) {
  if (resposta === 'errei') c.intervalo = 1;
  else if (resposta === 'dificil') c.intervalo = c.intervalo || 1;
  else c.intervalo = proximoIntervalo(c.intervalo);
  c.revisarEm = diaKey(addDias(new Date(), c.intervalo));
}

// 1.13: cartão que conta (tem texto ou imagem na frente)
const cartaoValido = (c) => !!(((c && c.f) || '').trim() || (c && c.fImg));
// o lado do cartão na revisão: imagem (se tiver) e texto. lado 'f' ou 'v'
function ladoNaRevisao(c, lado, codigo) {
  const txt = lado === 'f' ? c.f : c.v;
  const img = c[lado + 'Img'];
  const vazio = !(txt || '').trim() && !img;
  return (
    (img ? '<img class="fc-img fc-img-grande" data-arq-img="' + esc(img) + '" alt="Imagem">' : '') +
    (vazio
      ? '<span class="fc-texto">(sem resposta)</span>'
      : (txt || '').trim()
        ? codigo
          ? '<pre class="fc-pre">' + esc(txt) + '</pre>'
          : '<span class="fc-texto">' + esc(txt) + '</span>'
        : '')
  );
}
// imagem do cartão em tela cheia: tocar nela abre; tocar de novo fecha (e não vira o cartão)
document.addEventListener(
  'click',
  (e) => {
    const img = e.target.closest && e.target.closest('img.fc-img');
    if (!img || !img.src) return;
    e.preventDefault();
    e.stopPropagation();
    const z = document.createElement('div');
    z.className = 'fc-zoom';
    z.setAttribute('role', 'dialog');
    z.setAttribute('aria-label', 'Imagem em tela cheia (toque para fechar)');
    z.innerHTML = '<img alt="">';
    z.firstChild.src = img.src;
    z.addEventListener('click', () => z.remove());
    document.body.appendChild(z);
  },
  true
);
// carrega as imagens guardadas (data-arq-img) que ainda não apareceram
async function hidratarImgs(raiz) {
  for (const img of (raiz || document).querySelectorAll('img[data-arq-img]:not([src])')) {
    const u = await urlDe(img.dataset.arqImg);
    if (u) img.src = u;
  }
}
// o cartão está para revisar hoje? (sem data, ou com a data de hoje ou de antes)
function cartaoParaHoje(c, hoje) {
  return !c.revisarEm || c.revisarEm <= (hoje || diaKey());
}

// todos os cartões para revisar hoje, de todos os cadernos (os atrasados primeiro).
// Cada item diz onde o cartão está: caderno, página, bloco e a posição (i) no bloco.
function cartoesParaHoje() {
  const hoje = diaKey();
  const lista = [];
  cadernos().forEach((cad) => {
    paginasDe(cad.id).forEach((p) => {
      (p.blocos || []).forEach((b) => {
        if (b.t !== 'flashcards') return;
        (b.cards || []).forEach((c, i) => {
          if (!cartaoValido(c) || !cartaoParaHoje(c, hoje)) return;
          lista.push({
            cadernoId: cad.id,
            paginaId: p.id,
            blocoId: b.id,
            i,
            codigo: !!b.codigo,
            cartao: c
          });
        });
      });
    });
  });
  // quem não tem data vem antes; depois, a data mais antiga
  return lista.sort((a, b) => (a.cartao.revisarEm || '').localeCompare(b.cartao.revisarEm || ''));
}

// responde um cartão da revisão do dia (um item de cartoesParaHoje): muda a agenda e grava a página
function responderCartao(item, resposta) {
  const p = paginas.get(item.paginaId);
  const b = p && (p.blocos || []).find((x) => x.id === item.blocoId);
  let c = b && b.cards && b.cards[item.i];
  // se a página mudou nesse meio-tempo (ex.: veio outra versão da nuvem), usa o cartão guardado
  if (!c || c.f !== item.cartao.f) c = item.cartao;
  agendarCartao(c, resposta);
  if (p) gravarPagina(p);
}

// revisar flashcards
let rev = null;
// começa a revisão dos flashcards do bloco
function abrirRevisao(bid) {
  const b = acharBloco(bid);
  if (!b) return;
  const cards = (b.cards || []).filter(cartaoValido);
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
    // 1.13: conquistas "Primeira revisão" e "Gabarito" (uma vez por revisão)
    if (!r.contada) {
      r.contada = true;
      contar('revisoes');
      if (r.fila.length >= 5 && r.acertos === r.fila.length) contar('gabaritos');
    }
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
      ladoNaRevisao(c, r.virado ? 'v' : 'f', acharBloco(r.bid) && acharBloco(r.bid).codigo) +
      '</button>';
    // as três respostas mudam a agenda do cartão (veja agendarCartao, no começo do arquivo)
    if (r.virado)
      h +=
        '<div class="grid3">' +
        '<button class="btn perigo" data-c="rev-resp" data-v="errei">Errei</button>' +
        '<button class="btn amarelo" data-c="rev-resp" data-v="dificil">Difícil</button>' +
        '<button class="btn" style="background:var(--verde)" data-c="rev-resp" data-v="acertei">Acertei</button>' +
        '</div>';
  }
  abrirModal(h);
  hidratarImgs($('#modal-root'));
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
  const nivelAntes = nivelDe(resumoXP().xp).nivel;
  gravarPagina(editando);
  S.xpExtra = S.xpExtra || [];
  S.xpExtra.push({ id: uid(), xp, em: Date.now(), motivo });
  salvar();
  // 1.13: subiu de nível? a janelinha aparece quando a janela do resultado fechar
  avisarNivelNovo(nivelAntes);
  return xp;
}

// ações dos botões desta parte
Object.assign(acoesCaderno, {
  // 1.13: tira a imagem da frente ou do verso
  'fc-img-tirar': (el) => {
    const b = acharBloco(el.dataset.id);
    const c = b && b.cards && b.cards[+el.dataset.i];
    if (!c) return;
    lerTextosAbertos();
    delete c[el.dataset.lado === 'v' ? 'vImg' : 'fImg'];
    gravarPagina(editando);
    rerenderPagina();
  },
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
    const resposta = el.dataset.v; // 'errei', 'dificil' ou 'acertei'
    // "Difícil" também conta como acerto no placar do fim
    if (resposta !== 'errei') rev.acertos++;
    // guarda a nova agenda do cartão na página (e a página vai para a sincronização)
    agendarCartao(rev.fila[rev.i], resposta);
    if (editando) gravarPagina(editando);
    // 1.13: conquistas "Memória afiada" e "Em dia"
    if (resposta === 'acertei') contar('acertos');
    registrarRevisaoZerada();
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
