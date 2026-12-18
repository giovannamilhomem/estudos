'use strict';
// =====================================================================
// app/cronometro.js: Cronômetro e pomodoro: começar, pausar, trocar de fase (foco e pausa),
// alarme e notificação, deixar a tela ligada, encerrar e salvar a sessão. Telas Timer e
// Encerrar, o relógio de placas e a janela de uma sessão salva.
// =====================================================================

let ultimoPP = 0; // para a animação do play/pause (baseada em Uiverse.io, por catraco)

// ---------- Timer (cronômetro e pomodoro) ----------
// as durações do pomodoro: as da sala em dupla, se a sessão entrou num pomodoro junto (1.10),
// ou as dos Ajustes
const cfgPomodoro = () => (S.atual && S.atual.salaCfg) || S.config.pomodoro;
const faseDur = (fase) => {
  const p = cfgPomodoro();
  return 60 * (fase === 'foco' ? p.foco : fase === 'longa' ? p.longa : p.pausa);
};
// segundos passados na fase atual
function faseDecorrida(now) {
  const a = S.atual;
  return a.faseAcum + (a.rodando && a.faseInicio ? (now - a.faseInicio) / 1000 : 0);
}
// segundos estudados na sessão até agora
function estudadoAgora(now) {
  const a = S.atual;
  if (!a) return 0;
  let t = a.estudadoSeg;
  if (a.fase === 'foco' || a.fase === 'livre') {
    let f = faseDecorrida(now);
    if (a.fase === 'foco') f = Math.min(f, faseDur('foco'));
    t += f;
  }
  return t;
}
// processa as trocas de fase do pomodoro; devolve a última troca (ou null)
// no fim de cada fase o pomodoro para e espera você escolher o que fazer
function avancarPomodoro(now) {
  const a = S.atual;
  if (!a || a.modo !== 'pomodoro' || !a.rodando) return null;
  const dur = faseDur(a.fase);
  if (faseDecorrida(now) < dur) return null;
  const fimFase = a.faseInicio + (dur - a.faseAcum) * 1000;
  const acabou = a.fase;
  if (a.fase === 'foco') {
    a.estudadoSeg += dur;
    a.pomodoros += 1;
    a.fase = a.pomodoros % cfgPomodoro().ciclos === 0 ? 'longa' : 'pausa';
  } else {
    a.fase = 'foco';
  }
  a.faseAcum = 0;
  a.faseInicio = null;
  a.rodando = false;
  a.aguardando = { acabou, quando: fimFase };
  salvar();
  return { acabou, fase: a.fase, quando: fimFase };
}
// começa uma fase (foco ou pausa) do zero
function comecarFase(fase) {
  const a = S.atual;
  if (!a) return;
  a.fase = fase;
  a.faseAcum = 0;
  a.faseInicio = Date.now();
  a.rodando = true;
  a.aguardando = null;
  Alarme.parar();
  salvar();
  pedirTelaLigada();
}

// começa uma sessão de estudo de um assunto
function iniciarSessao(assuntoId, modo) {
  const info = acharAssunto(assuntoId);
  if (!info) return;
  const now = Date.now();
  S.atual = {
    assuntoId,
    categoriaId: info.cat.id,
    modo: modo || 'livre',
    inicio: now,
    fase: modo === 'pomodoro' ? 'foco' : 'livre',
    faseInicio: now,
    faseAcum: 0,
    estudadoSeg: 0,
    pomodoros: 0,
    rodando: true
  };
  salvar();
  desbloquearAudio();
  pedirTelaLigada();
}
// pausa ou continua a sessão
function pausarRetomar() {
  const a = S.atual;
  if (!a) return;
  if (a.aguardando) {
    comecarFase(a.fase);
    return;
  }
  const now = Date.now();
  avancarPomodoro(now);
  if (a.rodando) {
    a.faseAcum = faseDecorrida(now);
    a.faseInicio = null;
    a.rodando = false;
  } else {
    a.faseInicio = now;
    a.rodando = true;
  }
  salvar();
}
// troca entre cronômetro livre e pomodoro no meio da sessão
function trocarModo(modo) {
  const a = S.atual;
  if (!a || a.modo === modo) return;
  const now = Date.now();
  avancarPomodoro(now);
  a.estudadoSeg = estudadoAgora(now);
  a.modo = modo;
  a.aguardando = null;
  Alarme.parar();
  a.fase = modo === 'pomodoro' ? 'foco' : 'livre';
  a.faseAcum = 0;
  a.faseInicio = a.rodando ? now : null;
  salvar();
}
// pula para a próxima fase do pomodoro
function pularFase() {
  const a = S.atual;
  if (!a || a.modo !== 'pomodoro') return;
  const now = Date.now();
  a.aguardando = null;
  Alarme.parar();
  if (a.fase === 'foco') {
    a.estudadoSeg += Math.min(faseDecorrida(now), faseDur('foco'));
    a.fase = 'pausa';
  } else {
    a.fase = 'foco';
  }
  a.faseAcum = 0;
  a.faseInicio = a.rodando ? now : null;
  salvar();
}
// termina a sessão e prepara a tela de salvar
function encerrarSessao() {
  const a = S.atual;
  if (!a) return;
  const now = Date.now();
  avancarPomodoro(now);
  const dur = Math.round(estudadoAgora(now));
  const info = acharAssunto(a.assuntoId);
  S.pendente = {
    id: uid(),
    assuntoId: a.assuntoId,
    categoriaId: a.categoriaId,
    assuntoNome: info ? info.assunto.nome : '',
    categoriaNome: info ? info.cat.nome : '',
    cor: info ? info.cat.cor : '',
    inicio: a.inicio,
    fim: now,
    duracaoSeg: dur,
    modo: a.modo,
    pomodoros: a.pomodoros,
    nota: '',
    foco: '',
    tarefaId: a.tarefaId || '',
    // 1.13: terminou dentro da sala de estudo em dupla (para a conquista "Estudar junto")
    sala: !!(typeof SALA !== 'undefined' && SALA.atual)
  };
  S.atual = null;
  Alarme.parar();
  salvar();
  soltarTelaLigada();
}

// som, vibração e notificação nas trocas de fase
let audioCtx = null;
// libera o som (o navegador só deixa depois de um toque)
function desbloquearAudio() {
  try {
    Alarme.preparar();
  } catch (e) {
    /* */
  }
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) {
    audioCtx = null;
  }
}
// toca bipes
function tocar(vezes) {
  try {
    if (!audioCtx) return;
    for (let i = 0; i < vezes; i++) {
      const o = audioCtx.createOscillator(),
        g = audioCtx.createGain();
      o.type = 'sine';
      o.frequency.value = 880;
      const t0 = audioCtx.currentTime + i * 0.35;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.25);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(t0);
      o.stop(t0 + 0.3);
    }
  } catch (e) {
    /* sem som */
  }
}
// mostra uma notificação do aparelho (se permitida e o app estiver escondido)
function notificar(titulo, corpo) {
  try {
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready.then((r) =>
          r.showNotification(titulo, { body: corpo, icon: 'icons/icon-192.png' })
        );
      } else {
        new Notification(titulo, { body: corpo, icon: 'icons/icon-192.png' });
      }
    }
  } catch (e) {
    /* sem notificação */
  }
}
// alarme: usa um elemento de áudio (toca mesmo com o iPhone no modo silencioso, se o volume estiver alto)
const Alarme = {
  el: null,
  tocando: false,
  t: null,
  criarWav() {
    const sr = 22050,
      dur = 1.5,
      n = Math.floor(sr * dur);
    const buf = new ArrayBuffer(44 + n * 2),
      v = new DataView(buf);
    const str = (o, x) => {
      for (let i = 0; i < x.length; i++) v.setUint8(o + i, x.charCodeAt(i));
    };
    str(0, 'RIFF');
    v.setUint32(4, 36 + n * 2, true);
    str(8, 'WAVE');
    str(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, sr, true);
    v.setUint32(28, sr * 2, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    str(36, 'data');
    v.setUint32(40, n * 2, true);
    const bips = [
      [0, 0.16, 988],
      [0.22, 0.38, 1319],
      [0.44, 0.6, 1568],
      [0.75, 0.91, 988],
      [0.97, 1.13, 1319]
    ];
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      let x = 0;
      for (const b of bips)
        if (t >= b[0] && t < b[1]) {
          const env = Math.min(1, (t - b[0]) / 0.008, (b[1] - t) / 0.02);
          x =
            (Math.sin(2 * Math.PI * b[2] * t) + 0.3 * Math.sin(4 * Math.PI * b[2] * t)) *
            0.62 *
            env;
        }
      v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true);
    }
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  },
  preparar() {
    if (this.el) return;
    try {
      this.el = new Audio(this.criarWav());
      this.el.loop = true;
      this.el.preload = 'auto';
      this.el.muted = true;
      const pr = this.el.play();
      const fim = () => {
        if (!this.tocando) {
          this.el.pause();
          this.el.currentTime = 0;
        }
        this.el.muted = false;
      };
      if (pr && pr.then) pr.then(fim).catch(fim);
      else fim();
    } catch (e) {
      this.el = null;
    }
  },
  tocar(seg) {
    if (S.config.alarme === false) return;
    this.preparar();
    this.tocando = true;
    try {
      if (this.el) {
        this.el.muted = false;
        this.el.currentTime = 0;
        const pr = this.el.play();
        if (pr && pr.catch) pr.catch(() => tocar(4));
      } else tocar(4);
    } catch (e) {
      tocar(4);
    }
    try {
      if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 500]);
    } catch (e) {
      /* */
    }
    clearTimeout(this.t);
    this.t = setTimeout(() => this.parar(), (seg || 45) * 1000);
  },
  parar() {
    this.tocando = false;
    clearTimeout(this.t);
    try {
      if (this.el) {
        this.el.pause();
        this.el.currentTime = 0;
      }
    } catch (e) {
      /* */
    }
  }
};

// avisa (som, vibração e notificação) que a fase acabou
function avisarTroca(t) {
  const atraso = Date.now() - t.quando;
  const msg =
    t.acabou === 'foco'
      ? 'Pomodoro concluído! O tempo está parado: abra o app para iniciar o intervalo.'
      : 'Fim do intervalo. Abra o app para começar o próximo pomodoro.';
  Alarme.tocar(atraso > 60000 ? 6 : 45);
  notificar('Pomodoro', msg);
  if (rota() !== 'timer') modalFimPomodoro();
}

// HTML do aviso de fim de foco ou de pausa
function htmlFimPomodoro(escuro) {
  const a = S.atual;
  if (!a || !a.aguardando) return '';
  const acabouFoco = a.aguardando.acabou === 'foco';
  const atrasado = Date.now() - a.aguardando.quando > 60000;
  const durPausa = Math.round(faseDur(a.fase === 'foco' ? 'pausa' : a.fase) / 60);
  const sec = escuro
    ? 'btn bloco contorno" style="color:#fff;border-color:var(--noite-3)'
    : 'btn bloco claro';
  let h =
    '<div class="col" style="align-items:center;text-align:center;gap:6px">' +
    '<div class="logo" style="width:64px;height:64px;border-radius:20px">' +
    svg(acabouFoco ? I.tomate : I.clock, 32) +
    '</div>' +
    '<div class="display" style="font-size:22px">' +
    (acabouFoco ? 'Pomodoro concluído!' : 'Fim do intervalo') +
    '</div>' +
    '<div class="small" style="' +
    (escuro ? 'color:var(--noite-texto)' : 'color:var(--ink-2)') +
    '">' +
    (acabouFoco
      ? a.pomodoros + (a.pomodoros === 1 ? ' pomodoro' : ' pomodoros') + ' nesta sessão'
      : 'Pronta para mais um?') +
    (atrasado ? ' · acabou às ' + fmtHora(a.aguardando.quando) : '') +
    '</div></div>';
  if (acabouFoco) {
    h +=
      '<button class="btn amarelo bloco" data-a="pomo-intervalo">' +
      svg(I.play, 16) +
      'Iniciar intervalo (' +
      durPausa +
      ' min' +
      (a.fase === 'longa' ? ', pausa longa' : '') +
      ')</button>' +
      '<button class="' +
      sec +
      '" data-a="pomo-foco">' +
      svg(I.skip, 16) +
      'Pular intervalo e começar outro pomodoro</button>';
  } else {
    h +=
      '<button class="btn amarelo bloco" data-a="pomo-foco">' +
      svg(I.play, 16) +
      'Começar próximo pomodoro (' +
      cfgPomodoro().foco +
      ' min)</button>' +
      '<button class="' +
      sec +
      '" data-a="pomo-mais">Mais ' +
      cfgPomodoro().pausa +
      ' min de intervalo</button>';
  }
  h +=
    '<button class="link" style="align-self:center;' +
    (escuro ? 'color:var(--noite-texto)' : '') +
    '" data-a="encerrar">Encerrar sessão</button>';
  return h;
}
// abre a janela de fim de foco ou de pausa
function modalFimPomodoro() {
  if (!S.atual || !S.atual.aguardando) return;
  if ($('#modal-root [data-fim-pomodoro]')) return;
  abrirModal(
    '<div data-fim-pomodoro class="col" style="gap:10px">' + htmlFimPomodoro(false) + '</div>'
  );
}

// manter a tela ligada durante a sessão
let wakeLock = null;
// pede para a tela não apagar durante a sessão
async function pedirTelaLigada() {
  if (!S.config.telaLigada || !S.atual) return;
  try {
    if ('wakeLock' in navigator && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => {
        wakeLock = null;
      });
    }
  } catch (e) {
    wakeLock = null;
  }
}
// deixa a tela apagar de novo
function soltarTelaLigada() {
  try {
    if (wakeLock) wakeLock.release();
  } catch (e) {
    /* */
  }
  wakeLock = null;
}

// a tela do cronômetro (ou a escolha do assunto, se não há sessão)
function telaTimer() {
  if (!S.atual) {
    let h =
      '<div class="row"><a class="icon-btn" href="#inicio" aria-label="Voltar">' +
      svg(I.back) +
      '</a><h1 style="color:#fff">O que vamos estudar?</h1></div>';
    if (!S.categorias.some((c) => c.assuntos.length))
      h += '<div class="caixa-escura">Crie um assunto no Início primeiro.</div>';
    S.categorias.forEach((c) => {
      if (!c.assuntos.length) return;
      h +=
        '<div class="small bold" style="color:var(--noite-texto);margin-top:6px">' +
        esc(c.nome) +
        '</div>';
      c.assuntos.forEach((a) => {
        h +=
          '<button class="caixa-escura row" style="border:none;text-align:left;color:#fff" data-a="play" data-id="' +
          a.id +
          '"><span class="dot" style="background:' +
          c.cor +
          '"></span><span style="flex:1">' +
          esc(a.nome) +
          '</span>' +
          svg(I.play, 14) +
          '</button>';
      });
    });
    return h;
  }
  const a = S.atual;
  const info = acharAssunto(a.assuntoId);
  const pomo = a.modo === 'pomodoro';
  const p = S.config.pomodoro;
  let h =
    '<div class="row between"><a class="icon-btn" href="#inicio" aria-label="Voltar ao início">' +
    svg(I.back) +
    '</a><span class="chip-escuro">' +
    esc(info ? info.cat.nome + ' › ' + info.assunto.nome : 'Sessão') +
    '</span><span style="width:44px"></span></div>';
  h +=
    '<div class="seg escuro" role="group" aria-label="Modo do timer"><button class="' +
    (!pomo ? 'on' : '') +
    '" data-a="modo" data-modo="livre" aria-pressed="' +
    !pomo +
    '">Cronômetro</button><button class="' +
    (pomo ? 'on' : '') +
    '" data-a="modo" data-modo="pomodoro" aria-pressed="' +
    pomo +
    '">Pomodoro</button></div>';
  // relógio de placas (flip clock): as placas são montadas por flipMostrar() em atualizarAoVivo()
  h +=
    '<div class="timer-wrap"><div class="flip-relogio' +
    (a.rodando && !a.aguardando ? ' rodando' : '') +
    '" id="t-tempo" role="timer"></div>' +
    '<div class="flip-sub" id="t-sub"></div>' +
    '<div class="flip-barra" aria-hidden="true"><i id="t-barra" style="background:' +
    (pomo ? '#FF8A7A' : '#8B7FEA') +
    '"></i></div>';
  h += '<div class="display" style="font-size:20px;font-weight:500" id="t-fase"></div>';
  if (pomo) h += '<div class="ciclos" id="t-ciclos" aria-hidden="true"></div>';
  h += '<div class="small" style="color:var(--noite-texto)" id="t-info"></div></div>';
  // no pomodoro junto (sala em dupla), as durações são as da sala e não dá para mudar aqui
  if (pomo && a.salaCfg) {
    h +=
      '<div class="small" style="color:var(--noite-texto);text-align:center">Pomodoro junto: ' +
      a.salaCfg.foco +
      ' min de foco, ' +
      a.salaCfg.pausa +
      ' de pausa e ' +
      a.salaCfg.longa +
      ' de pausa longa</div>';
  } else if (pomo) {
    h +=
      '<div class="cfg-pomo">' +
      '<label>Foco (min)<input type="number" min="1" max="180" inputmode="numeric" value="' +
      p.foco +
      '" data-cfg-pomo="foco"></label>' +
      '<label>Pausa (min)<input type="number" min="1" max="60" inputmode="numeric" value="' +
      p.pausa +
      '" data-cfg-pomo="pausa"></label>' +
      '<label>Pausa longa<input type="number" min="1" max="90" inputmode="numeric" value="' +
      p.longa +
      '" data-cfg-pomo="longa"></label></div>';
  }
  h += '<div class="xp-faixa">' + svg(I.star, 18) + '<span id="t-xp"></span></div>';
  h += cartaoTarefasTimer();
  h += '<div class="spacer"></div>';
  if (a.aguardando) {
    h += htmlFimPomodoro(true);
    return h;
  }
  h +=
    '<div class="row" style="justify-content:center;gap:16px">' +
    '<button class="ctrl-grande" data-a="pausar" aria-label="' +
    (a.rodando ? 'Pausar' : 'Continuar') +
    '"><span class="pp-ic' +
    (Date.now() - ultimoPP < 700 ? ' gira' : '') +
    '">' +
    svg(a.rodando ? I.pause : I.play) +
    '</span></button>' +
    (pomo
      ? '<button class="ctrl-grande" data-a="pular" aria-label="Pular fase" title="Pular fase">' +
        svg(I.skip) +
        '</button>'
      : '') +
    '<button class="btn amarelo" style="height:72px;border-radius:999px;padding:0 28px" data-a="encerrar">' +
    svg(I.stop, 18) +
    'Encerrar</button></div>';
  if (!a.rodando)
    h += '<div class="small" style="text-align:center;color:var(--noite-texto)">Pausado</div>';
  return h;
}

// Flip clock: cada número é uma placa com 4 metades (duas fixas e duas que viram).
// Quando o número muda, a aba de cima cai com o número velho e a de baixo sobe com o novo.
function flipPlaca(d) {
  return (
    '<div class="flip" data-d="' +
    d +
    '"><div class="f-cima"><span>' +
    d +
    '</span></div><div class="f-baixo"><span>' +
    d +
    '</span></div>' +
    '<div class="f-aba-cima"><span>' +
    d +
    '</span></div><div class="f-aba-baixo"><span>' +
    d +
    '</span></div></div>'
  );
}
// mostra o tempo no relógio de placas, virando só as placas que mudaram
function flipMostrar(el, texto) {
  if (!el) return;
  const partes = texto.split(':');
  const fmt = partes.map((p) => p.length).join(',');
  if (el.dataset.fmt !== fmt) {
    // primeira vez ou mudou o número de placas (ex.: 59:59 → 1:00:00): monta sem animar
    el.dataset.fmt = fmt;
    el.classList.toggle('com-hora', partes.length === 3);
    el.innerHTML = partes
      .map((p) => '<div class="flip-par">' + p.split('').map(flipPlaca).join('') + '</div>')
      .join('<div class="flip-sep" aria-hidden="true"><i></i><i></i></div>');
  }
  if (el.getAttribute('aria-label') !== texto) el.setAttribute('aria-label', texto);
  const novos = partes.join('').split('');
  el.querySelectorAll('.flip').forEach((f, i) => {
    const n = novos[i],
      v = f.dataset.d;
    if (n === v) return;
    const q = (c) => f.querySelector(c + ' span');
    q('.f-cima').textContent = n;
    q('.f-aba-cima').textContent = v;
    q('.f-aba-baixo').textContent = n;
    q('.f-baixo').textContent = v;
    f.dataset.d = n;
    f.classList.remove('vira');
    void f.offsetWidth;
    f.classList.add('vira');
    clearTimeout(f._t);
    f._t = setTimeout(() => {
      q('.f-baixo').textContent = n;
      q('.f-aba-cima').textContent = n;
      f.classList.remove('vira');
    }, 620);
  });
}

// atualiza os números que mudam a cada segundo, sem redesenhar a tela
function atualizarAoVivo() {
  const now = Date.now();
  const r = rota();
  const a = S.atual;
  const mini = $('#vivo-mini');
  if (mini && a) mini.textContent = fmtRelogio(estudadoAgora(now));
  if (r === 'inicio' && a) {
    const hoje = diaKey();
    const tot = totalDiaSeg(hoje, true);
    const el = $('#total-hoje');
    if (el) el.textContent = fmtDur(tot);
    const meta = metaSeg(hoje);
    const mh = $('#meta-hoje');
    if (mh && meta) {
      const f = Math.max(0, meta - tot);
      mh.textContent =
        'Meta do dia: ' + fmtDur(meta) + ' · ' + (f ? 'faltam ' + fmtDur(f) : 'batida!');
    }
    const an = $('#anel-hoje');
    if (an && meta) an.innerHTML = anel(tot / meta, 80, ['#7D70E6', '#FFC46B']);
    const va = document.querySelector('[data-vivo-assunto="' + a.assuntoId + '"]');
    if (va) va.textContent = fmtDur(totalAssuntoDia(a.assuntoId, hoje));
  }
  if (r !== 'timer' || !a) {
    document.title = a ? fmtRelogio(estudadoAgora(now)) + ' · Estudos' : 'Estudos';
    return;
  }
  const est = estudadoAgora(now);
  let tempo,
    sub,
    pct,
    fase = '',
    info = '';
  if (a.modo === 'pomodoro' && a.aguardando) {
    tempo = '00:00';
    pct = 1;
    sub = a.aguardando.acabou === 'foco' ? 'foco concluído' : 'intervalo concluído';
    fase = '';
    info = 'Estudado nesta sessão: ' + fmtDur(est);
    const ci = $('#t-ciclos');
    if (ci) {
      let s2 = '';
      const n = cfgPomodoro().ciclos;
      const feitos = a.pomodoros % n || (a.pomodoros ? n : 0);
      for (let i = 0; i < n; i++) s2 += '<span class="' + (i < feitos ? 'feito' : '') + '"></span>';
      ci.innerHTML = s2;
    }
  } else if (a.modo === 'pomodoro') {
    const dur = faseDur(a.fase),
      dec = Math.min(faseDecorrida(now), dur);
    tempo = fmtRelogio(dur - dec);
    pct = dec / dur;
    sub = a.fase === 'foco' ? 'restam do foco de ' + Math.round(dur / 60) + ' min' : 'de pausa';
    const n = cfgPomodoro().ciclos;
    fase =
      a.fase === 'foco'
        ? 'Foco · ciclo ' + ((a.pomodoros % n) + 1) + ' de ' + n
        : a.fase === 'longa'
          ? 'Pausa longa'
          : 'Pausa curta';
    info = 'Estudado nesta sessão: ' + fmtDur(est);
    const ci = $('#t-ciclos');
    if (ci) {
      let s = '';
      const feitos = a.pomodoros % n;
      for (let i = 0; i < n; i++)
        s +=
          '<span class="' +
          (i < feitos ? 'feito' : i === feitos && a.fase === 'foco' ? 'atual' : '') +
          '"></span>';
      ci.innerHTML = s;
    }
    const an = $('#t-barra');
    if (an) an.style.background = a.fase === 'foco' ? '#FF8A7A' : '#5FD39A';
  } else {
    tempo = fmtRelogio(est);
    pct = (est % 3600) / 3600;
    sub = 'contando, sem limite';
    fase = 'Cronômetro';
    info = 'Total hoje neste assunto: ' + fmtDur(totalAssuntoDia(a.assuntoId, diaKey()));
  }
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el && el.textContent !== v) el.textContent = v;
  };
  flipMostrar($('#t-tempo'), tempo);
  set('t-sub', sub);
  set('t-fase', fase);
  set('t-info', info);
  const an = $('#t-barra');
  if (an) an.style.width = (100 * clamp(pct, 0, 1)).toFixed(1) + '%';
  const xpAgora = Math.floor(est / 60) + XP_POMODORO * a.pomodoros;
  const meta = metaSeg(diaKey());
  const falta = meta ? meta - totalDiaSeg(diaKey(), true) : 0;
  set(
    't-xp',
    '+' +
      xpAgora +
      ' XP até agora' +
      (meta
        ? falta > 0
          ? ' · faltam ' + fmtDur(falta) + ' para a meta do dia'
          : ' · meta do dia batida!'
        : '')
  );
  document.title = tempo + ' · Estudos';
}

// a tela de salvar a sessão (nota e tarefa concluída)
function telaEncerrar() {
  const p = S.pendente;
  const nome = nomeAssuntoSessao(p);
  const xp = xpSessao(p);
  const meta = metaSeg(diaKey(p.inicio));
  const totalComEsta = totalDiaSeg(diaKey(p.inicio), false) + p.duracaoSeg;
  const antes = totalComEsta - p.duracaoSeg;
  const bonus = meta && antes < meta && totalComEsta >= meta;
  const curta = p.duracaoSeg < 60;
  let h =
    '<div class="col" style="align-items:center;text-align:center;gap:10px;margin-top:20px">' +
    '<div class="logo">' +
    svg(I.star, 42) +
    '</div><h1 style="font-size:28px;color:#fff">Sessão concluída</h1>' +
    '<div style="color:var(--noite-texto)">' +
    esc(nome) +
    ' · ' +
    fmtDur(p.duracaoSeg) +
    (p.pomodoros ? ' · ' + p.pomodoros + (p.pomodoros === 1 ? ' pomodoro' : ' pomodoros') : '') +
    '</div></div>';
  h +=
    '<div class="grid2"><div class="caixa-escura">' +
    '<div class="small">XP ganho</div>' +
    '<div class="display" style="font-size:24px;color:#FFD08A">+' +
    (xp + (bonus ? XP_META_DIA : 0)) +
    ' XP</div></div><div class="caixa-escura">' +
    '<div class="small">Meta do dia</div>' +
    '<div class="display" style="font-size:24px;color:#fff">' +
    (!meta ? '—' : totalComEsta >= meta ? 'Batida!' : 'Faltam ' + fmtDur(meta - totalComEsta)) +
    '</div></div></div>';
  if (curta)
    h +=
      '<div class="caixa-escura">Sessões com menos de 1 minuto não contam tempo, mas você pode salvar a anotação mesmo assim.</div>';
  const tarefa = p.tarefaId ? S.tarefas.find((t) => t.id === p.tarefaId && !t.feita) : null;
  if (tarefa)
    h +=
      '<label class="caixa-escura row" style="color:#fff;font-size:15px">' +
      '<span class="ck claro">' +
      '<input type="checkbox" id="concluir-tarefa" class="check" checked>' +
      CK_SVG +
      '</span><span style="flex:1">Concluí a tarefa: <b>' +
      esc(tarefa.texto) +
      '</b></span></label>';
  h +=
    '<label class="campo" style="color:#fff">O que você fez nesta sessão?<textarea id="nota" placeholder="Ex.: li 2 artigos e fiz um resumo" style="background:var(--noite-2);border-color:var(--noite-3);color:#fff">' +
    esc(p.nota) +
    '</textarea></label>';
  h +=
    '<div class="small" style="color:var(--noite-texto)">Vai para o seu diário, na aba Dia das estatísticas.</div>';
  h +=
    '<div class="col">' +
    '<div class="bold" style="font-size:15px">Como foi o foco?</div>' +
    '<div class="cfg-pomo" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
    [
      ['dificil', 'Difícil'],
      ['ok', 'Ok'],
      ['otimo', 'Ótimo']
    ]
      .map(
        (f) =>
          '<button class="btn peq ' +
          (p.foco === f[0] ? '' : 'contorno') +
          '" style="' +
          // a tela é sempre escura: o botão não escolhido é transparente (no modo claro o
          // .contorno vinha com fundo branco e a letra branca sumia)
          (p.foco === f[0]
            ? 'background:#8B7FEA'
            : 'background:transparent;color:#fff;border-color:var(--noite-3);--btn-lado:var(--noite-3)') +
          '" data-a="foco" data-v="' +
          f[0] +
          '" aria-pressed="' +
          (p.foco === f[0]) +
          '">' +
          f[1] +
          '</button>'
      )
      .join('') +
    '</div></div>';
  h +=
    '<div class="spacer"></div>' +
    '<button class="btn amarelo bloco" data-a="salvar-sessao">Salvar no diário</button>' +
    '<button class="link" style="color:var(--noite-texto);align-self:center" data-a="descartar-sessao">Descartar sessão</button>';
  return h;
}

// janela com os detalhes de uma sessão salva
function modalSessao(id) {
  const s = S.sessoes.find((x) => x.id === id);
  if (!s) return;
  const d = new Date(s.inicio);
  abrirModal(
    topoJanela(esc(nomeAssuntoSessao(s))) +
      '<div class="small muted">' +
      d.getDate() +
      ' de ' +
      MESES[d.getMonth()] +
      ' · ' +
      fmtHora(s.inicio) +
      ' · ' +
      fmtDur(s.duracaoSeg) +
      (s.pomodoros ? ' · ' + s.pomodoros + ' pomodoros' : '') +
      ' · +' +
      xpSessao(s) +
      ' XP</div>' +
      '<form class="col" data-form="sessao" data-id="' +
      s.id +
      '"><label class="campo">Anotação<textarea name="nota" placeholder="O que você fez nesta sessão?">' +
      esc(s.nota) +
      '</textarea></label><button class="btn bloco" type="submit">Salvar anotação</button></form>' +
      '<button class="btn perigo bloco" data-a="apagar-sessao" data-id="' +
      s.id +
      '">Apagar sessão</button>'
  );
}

// ações dos botões desta parte
Object.assign(acoes, {
  'play': (el) => {
    const id = el.dataset.id;
    if (S.atual && S.atual.assuntoId !== id) {
      toast('Encerre a sessão atual antes de começar outra');
      ir('timer');
      return;
    }
    if (!S.atual) iniciarSessao(id, S.config.modoPadrao || 'livre');
    ir('timer');
  },
  'modo': (el) => {
    trocarModo(el.dataset.modo);
    S.config.modoPadrao = el.dataset.modo;
    salvar();
    render();
  },
  'pausar': () => {
    ultimoPP = Date.now();
    pausarRetomar();
    if (S.atual && S.atual.rodando) pedirTelaLigada();
    render();
  },
  'pular': () => {
    pularFase();
    render();
  },
  'pomo-intervalo': () => {
    if (!S.atual) return;
    comecarFase(S.atual.fase === 'foco' ? 'pausa' : S.atual.fase);
    fecharModal();
    render();
  },
  'pomo-foco': () => {
    if (!S.atual) return;
    comecarFase('foco');
    fecharModal();
    render();
  },
  'pomo-mais': () => {
    if (!S.atual) return;
    comecarFase('pausa');
    fecharModal();
    render();
  },
  'testar-alarme': () => {
    Alarme.preparar();
    Alarme.tocar(4);
    toast('Se não ouviu, aumente o volume do aparelho');
  },
  'comecar-estudar': () => {
    if (S.atual) {
      ir('timer');
      return;
    }
    const u = ultimoAssunto();
    if (u) iniciarSessao(u.assunto.id, S.config.modoPadrao || 'livre');
    ir('timer');
  },
  'play-tarefa': (el) => {
    const t = S.tarefas.find((x) => x.id === el.dataset.id);
    if (!t || !t.assuntoId) return;
    if (S.atual && S.atual.assuntoId !== t.assuntoId) {
      toast('Encerre a sessão atual antes de começar outra');
      ir('timer');
      return;
    }
    if (!S.atual) iniciarSessao(t.assuntoId, S.config.modoPadrao || 'livre');
    if (S.atual) {
      S.atual.tarefaId = t.id;
      salvar();
    }
    ir('timer');
  },
  'encerrar': () => {
    encerrarSessao();
    fecharModal();
    ir('encerrar');
  },
  'foco': (el) => {
    S.pendente.nota = ($('#nota') || {}).value || S.pendente.nota;
    S.pendente.foco = el.dataset.v;
    gravarLocal();
    render();
  },
  'salvar-sessao': () => {
    const p = S.pendente;
    p.nota = (($('#nota') || {}).value || '').trim();
    const ck = $('#concluir-tarefa');
    if (ck && ck.checked) {
      const t = S.tarefas.find((x) => x.id === p.tarefaId);
      if (t) {
        t.feita = true;
        t.atualizadoEm = Date.now();
      }
    }
    const nivelAntes = nivelDe(resumoXP().xp).nivel;
    const xpAntes = resumoXP().xp;
    if (p.duracaoSeg >= 60 || p.nota) {
      S.sessoes.push(p);
    }
    S.pendente = null;
    salvar();
    const ganho = resumoXP().xp - xpAntes;
    toast(ganho > 0 ? '+' + ganho + ' XP!' : 'Salvo');
    verificarNovidades(xpAntes, nivelAntes);
    ir('inicio');
  },
  'descartar-sessao': async () => {
    if (!(await confirmar('Descartar esta sessão? O tempo não vai contar.', 'Descartar'))) return;
    S.pendente = null;
    salvar();
    ir('inicio');
  },
  'ver-sessao': (el) => modalSessao(el.dataset.id),
  'apagar-sessao': async (el) => {
    const id = el.dataset.id;
    if (
      !(await confirmar(
        'Apagar esta sessão? O tempo e o XP dela saem das estatísticas.',
        'Apagar sessão'
      ))
    )
      return;
    S.sessoes = S.sessoes.filter((s) => s.id !== id);
    S.removidos.push(id);
    salvar();
    fecharModal();
    render();
  }
});
