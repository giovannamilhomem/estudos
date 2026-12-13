'use strict';
// =====================================================================
// cadernos/escrita-a-mao.js: Cadernos: a folha para escrever à mão. Canvas, caneta (e S-Pen),
// marca-texto, borracha, formas, adesivos, etiquetas, textos na folha, laço (selecionar e
// mover), zoom e fundos (pautada, quadriculada...). Só desenha a parte da folha que aparece na
// tela, para não pesar.
// =====================================================================

const folhas = new Map();
let ro = null,
  io = null,
  pinchando = false;
// para de acompanhar as folhas (ao sair da página)
function pararFolhas() {
  selAtual = null;
  if (ro) ro.disconnect();
  if (io) io.disconnect();
  ro = null;
  io = null;
  folhas.clear();
}

// limita o tamanho do desenho para não estourar a memória do celular quando o zoom é grande

// prepara as folhas da página: tamanho, canvas e caneta
function montarFolhas() {
  pararFolhas();
  if (!editando) return;
  ro = new ResizeObserver((ents) => {
    if (pinchando) return;
    ents.forEach((e) => {
      const f = folhas.get(e.target.dataset.folha);
      if (f) dimensionar(f);
    });
  });
  io = new IntersectionObserver(
    (ents) =>
      ents.forEach((e) => {
        const f = folhas.get(e.target.dataset.folha);
        if (!f) return;
        f.visivel = e.isIntersecting;
        if (f.visivel) alocar(f);
        else liberar(f);
      }),
    { rootMargin: '900px 0px' }
  );
  $$('[data-folha]').forEach((el) => {
    const b = acharBloco(el.dataset.folha);
    if (!b) return;
    const f = {
      el,
      b,
      wrap: el.parentElement,
      fundo: el.querySelector('.fundo'),
      tinta: el.querySelector('.tinta'),
      W: 0,
      H: 0,
      dpr: 1,
      fundoPronto: false,
      alocado: false,
      visivel: false,
      traco: null
    };
    folhas.set(b.id, f);
    ligarCaneta(f);
    ro.observe(el);
    io.observe(el);
  });
}
// ajusta a folha ao tamanho dela na tela
function dimensionar(f, forcar) {
  const r = f.el.getBoundingClientRect();
  const W = Math.round(r.width),
    H = Math.round(r.height);
  if (!W) return;
  if (!forcar && W === f.W && H === f.H && f.alocado) return;
  f.W = W;
  f.H = H;
  f.alocado = false;
  if (f.visivel) alocar(f);
}
// com zoom grande, desenha só a parte da folha que está na tela (mais uma margem), para ficar nítido sem pesar
const ORCAMENTO = 8e6;
// qual pedaço da folha desenhar (folhas grandes não cabem inteiras na memória)
function calcRegiao(f) {
  const W = f.W,
    H = f.H;
  const base = Math.min(window.devicePixelRatio || 1, 2.5);
  if (W * H * base * base <= ORCAMENTO) return { x: 0, y: 0, w: W, h: H, cheia: true };
  const r = f.el.getBoundingClientRect(),
    wr = f.wrap ? f.wrap.getBoundingClientRect() : r;
  const vl = Math.max(r.left, wr.left, 0),
    vr = Math.min(r.right, wr.right, window.innerWidth);
  const vt = Math.max(r.top, 0),
    vb = Math.min(r.bottom, window.innerHeight);
  const mx = window.innerWidth * 0.5,
    my = window.innerHeight * 0.6;
  let x0 = vl - r.left - mx,
    x1 = vr - r.left + mx,
    y0 = vt - r.top - my,
    y1 = vb - r.top + my;
  if (vr <= vl || vb <= vt) {
    x0 = 0;
    x1 = Math.min(W, window.innerWidth * 2);
    y0 = vb <= 0 ? H - window.innerHeight * 2 : 0;
    y1 = y0 + window.innerHeight * 2;
  }
  x0 = Math.max(0, Math.floor(x0));
  y0 = Math.max(0, Math.floor(y0));
  x1 = Math.min(W, Math.ceil(x1));
  y1 = Math.min(H, Math.ceil(y1));
  return { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0), cheia: false };
}
// posiciona e dimensiona um canvas na região da folha
function prepararCanvas(f, cv) {
  const g = f.reg,
    d = f.dpr;
  cv.width = Math.max(1, Math.round(g.w * d));
  cv.height = Math.max(1, Math.round(g.h * d));
  cv.style.left = (100 * g.x) / f.W + '%';
  cv.style.top = (100 * g.y) / f.H + '%';
  cv.style.width = (100 * g.w) / f.W + '%';
  cv.style.height = (100 * g.h) / f.H + '%';
}
// contexto já posicionado nas coordenadas da folha inteira
function ctxDe(f, cv) {
  const c = cv.getContext('2d');
  const g = f.reg || { x: 0, y: 0 };
  c.setTransform(f.dpr, 0, 0, f.dpr, -g.x * f.dpr, -g.y * f.dpr);
  return c;
}
// cria os canvas de uma folha que apareceu na tela
function alocar(f) {
  if (!f.W) {
    const r = f.el.getBoundingClientRect();
    f.W = Math.round(r.width);
    f.H = Math.round(r.height);
  }
  if (!f.W) return;
  if (!f.alocado) {
    f.reg = calcRegiao(f);
    const base = Math.min(window.devicePixelRatio || 1, 2.5);
    f.dpr = Math.max(0.6, Math.min(base, Math.sqrt(ORCAMENTO / Math.max(1, f.reg.w * f.reg.h))));
    prepararCanvas(f, f.tinta);
    f.alocado = true;
    f.fundoPronto = false;
    desenharTinta(f);
  }
  if (!f.fundoPronto) desenharFundo(f);
}
// ao rolar ou dar zoom, redesenha a região quando a parte visível sai dela
let rafRegiao = 0;
// confere se a parte desenhada ainda cobre o que aparece na tela
function checarRegioes() {
  rafRegiao = 0;
  folhas.forEach((f) => {
    if (!f.alocado || !f.reg || f.reg.cheia || f.traco || pinchando) return;
    const r = f.el.getBoundingClientRect(),
      wr = f.wrap ? f.wrap.getBoundingClientRect() : r;
    const vl = Math.max(r.left, wr.left, 0) - r.left,
      vr = Math.min(r.right, wr.right, window.innerWidth) - r.left;
    const vt = Math.max(r.top, 0) - r.top,
      vb = Math.min(r.bottom, window.innerHeight) - r.top;
    if (vr <= vl || vb <= vt) return;
    const g = f.reg;
    if (vl < g.x - 1 || vr > g.x + g.w + 1 || vt < g.y - 1 || vb > g.y + g.h + 1) {
      f.alocado = false;
      alocar(f);
    }
  });
}
// pede para conferir as regiões no próximo quadro (ao rolar)
const pedirRegioes = () => {
  if (!rafRegiao && folhas.size) rafRegiao = requestAnimationFrame(checarRegioes);
};
window.addEventListener('scroll', pedirRegioes, { passive: true });
document.addEventListener(
  'scroll',
  (e) => {
    if (e.target && e.target.classList && e.target.classList.contains('folha-wrap')) pedirRegioes();
  },
  { passive: true, capture: true }
);
window.addEventListener('resize', pedirRegioes);
// libera a memória de uma folha que saiu da tela
function liberar(f) {
  if (!f.alocado && !f.fundoPronto) return;
  f.tinta.width = 1;
  f.tinta.height = 1;
  f.fundo.width = 1;
  f.fundo.height = 1;
  f.alocado = false;
  f.fundoPronto = false;
}

// muda o zoom (de 1x a 8x) mantendo o ponto do toque no lugar
function aplicarZoom(novo, foco) {
  novo = Math.min(8, Math.max(1, Math.round(novo * 100) / 100));
  if (novo === uiCaderno.zoom) return;
  const alvo = foco && foco.f ? foco.f : null;
  let antes = null;
  if (alvo) {
    const r = alvo.el.getBoundingClientRect();
    antes = { fx: (foco.x - r.left) / r.width, fy: (foco.y - r.top) / r.height };
  }
  uiCaderno.zoom = novo;
  folhas.forEach((f) => {
    f.el.style.width = novo * 100 + '%';
  });
  if (alvo && antes) {
    const r2 = alvo.el.getBoundingClientRect();
    window.scrollBy(0, r2.top + antes.fy * r2.height - foco.y);
    if (alvo.wrap) alvo.wrap.scrollLeft += r2.left + antes.fx * r2.width - foco.x;
  }
  const t = $('#zoom-txt');
  if (t) t.textContent = Math.round(novo * 100) + '%';
  guardarUi();
}
// zoom pelos botões, centrado na folha do meio da tela
function zoomCentro(delta) {
  let f = null,
    melhor = Infinity;
  folhas.forEach((x) => {
    const r = x.el.getBoundingClientRect();
    const d = Math.abs(r.top + r.height / 2 - window.innerHeight / 2);
    if (r.bottom > 0 && r.top < window.innerHeight && d < melhor) {
      melhor = d;
      f = x;
    }
  });
  const novo = delta === 0 ? 1 : uiCaderno.zoom * (delta > 0 ? 1.25 : 0.8);
  aplicarZoom(
    novo,
    f
      ? {
          f,
          x:
            Math.max(f.wrap.getBoundingClientRect().left, 0) +
            Math.min(window.innerWidth, f.wrap.clientWidth) / 2,
          y: window.innerHeight / 2
        }
      : null
  );
}

// desenha o fundo da folha (pautada, quadriculada, PDF...)
function desenharFundo(f) {
  if (!f.W || !f.alocado) return;
  f.fundoPronto = true;
  const cv = f.fundo,
    W = f.W,
    H = f.H;
  prepararCanvas(f, cv);
  if (f.b.fundo) {
    renderizarPdf(f);
    return;
  }
  const ctx = ctxDe(f, cv);
  ctx.clearRect(0, 0, W, H);
  const papel = PAPEIS.find((x) => x[0] === f.b.papel) || PAPEIS[0];
  const escuro = papel[0] === 'escuro';
  ctx.fillStyle = papel[2];
  ctx.fillRect(0, 0, W, H);
  const m = f.b.modelo || 'lisa';
  const passo = W * 0.045;
  ctx.strokeStyle = escuro ? '#45405F' : '#DEDAEC';
  ctx.lineWidth = 1;
  ctx.fillStyle = escuro ? '#5A5480' : '#C3BEDA';
  if (m === 'pautada' || m === 'cornell') {
    for (let y = passo * 2.2; y < H - passo * 0.5; y += passo) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    if (m === 'pautada') {
      ctx.strokeStyle = '#F0B8B0';
      ctx.beginPath();
      ctx.moveTo(W * 0.1, 0);
      ctx.lineTo(W * 0.1, H);
      ctx.stroke();
    }
  }
  if (m === 'quadriculada') {
    const g = W * 0.04;
    for (let x = g; x < W; x += g) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = g; y < H; y += g) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }
  if (m === 'pontilhada') {
    const g = W * 0.04;
    for (let x = g; x < W; x += g)
      for (let y = g; y < H; y += g) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
  }
  if (m === 'cornell') {
    ctx.strokeStyle = '#B9B2DA';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(W * 0.3, passo * 1.2);
    ctx.lineTo(W * 0.3, H * 0.78);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, H * 0.78);
    ctx.lineTo(W, H * 0.78);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, passo * 1.2);
    ctx.lineTo(W, passo * 1.2);
    ctx.stroke();
    ctx.fillStyle = '#9A94B8';
    ctx.font = Math.max(10, W * 0.022) + 'px Nunito, sans-serif';
    ctx.fillText('Palavras-chave', W * 0.02, passo * 0.85);
    ctx.fillText('Anotações', W * 0.32, passo * 0.85);
    ctx.fillText('Resumo', W * 0.02, H * 0.78 + passo * 0.8);
  }
}

// ---------- desenho: itens (traços, formas, adesivos, etiquetas, textos) ----------
const FONTE_EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
// o item é uma forma (linha, seta, retângulo, círculo)?
const ehForma = (it) => it && it.f === 'forma';
// pontos de um item (traço ou forma), para apagar e selecionar
function pontosDe(it) {
  if (it.p) return it.p;
  if (ehForma(it)) {
    const [x1, y1] = it.a,
      [x2, y2] = it.b,
      out = [];
    if (it.k === 'linha' || it.k === 'seta') {
      for (let i = 0; i <= 12; i++)
        out.push([x1 + ((x2 - x1) * i) / 12, y1 + ((y2 - y1) * i) / 12]);
      return out;
    }
    const cx = (x1 + x2) / 2,
      cy = (y1 + y2) / 2,
      rx = Math.abs(x2 - x1) / 2,
      ry = Math.abs(y2 - y1) / 2;
    if (it.k === 'elipse') {
      for (let i = 0; i < 28; i++) {
        const t = (i / 28) * Math.PI * 2;
        out.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
      }
      return out;
    }
    const xa = Math.min(x1, x2),
      xb = Math.max(x1, x2),
      ya = Math.min(y1, y2),
      yb = Math.max(y1, y2);
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      out.push(
        [xa + (xb - xa) * u, ya],
        [xa + (xb - xa) * u, yb],
        [xa, ya + (yb - ya) * u],
        [xb, ya + (yb - ya) * u]
      );
    }
    return out;
  }
  return [[it.x, it.y]];
}
// retângulo que envolve um item
function caixaDe(it) {
  if (it.p || ehForma(it)) {
    const ps = pontosDe(it);
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    ps.forEach((q) => {
      x0 = Math.min(x0, q[0]);
      y0 = Math.min(y0, q[1]);
      x1 = Math.max(x1, q[0]);
      y1 = Math.max(y1, q[1]);
    });
    const m = (it.w || 0.003) / 2;
    return [x0 - m, y0 - m, x1 + m, y1 + m];
  }
  if (it.k === 'txt') {
    const ls = String(it.txt || '').split('\n');
    const larg = Math.max(...ls.map((l) => l.length), 1) * it.s * 0.56;
    return [it.x, it.y, it.x + larg, it.y + ls.length * it.s * 1.25];
  }
  if (it.k === 'etq') {
    const larg = String(it.txt || '').length * it.s * 0.26 + it.s * 0.5;
    return [it.x - larg / 2, it.y - it.s * 0.3, it.x + larg / 2, it.y + it.s * 0.3];
  }
  return [it.x - it.s / 2, it.y - it.s / 2, it.x + it.s / 2, it.y + it.s / 2];
}
// move um item na folha
function moverItem(it, dx, dy) {
  if (it.p)
    it.p.forEach((q) => {
      q[0] = Math.round((q[0] + dx) * 10000) / 10000;
      q[1] = Math.round((q[1] + dy) * 10000) / 10000;
    });
  else if (ehForma(it)) {
    it.a = [it.a[0] + dx, it.a[1] + dy];
    it.b = [it.b[0] + dx, it.b[1] + dy];
  } else {
    it.x += dx;
    it.y += dy;
  }
}
// desenha um retângulo de cantos redondos
function rRect(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
// desenha um adesivo (emoji) ou etiqueta
function desenharAdesivo(ctx, a, W) {
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (a.k === 'etq') {
    const fs = a.s * W * 0.42;
    ctx.font = '800 ' + fs + 'px Nunito, system-ui, sans-serif';
    const tw = ctx.measureText(a.txt).width,
      pw = tw + fs * 1.3,
      ph = fs * 1.55;
    ctx.fillStyle = a.cor || '#FFE3CC';
    rRect(ctx, a.x * W - pw / 2, a.y * W - ph / 2, pw, ph, ph * 0.32);
    ctx.fill();
    ctx.fillStyle = a.tc || '#1E1B3A';
    ctx.fillText(a.txt, a.x * W, a.y * W + fs * 0.05);
    return;
  }
  if (a.k === 'txt') {
    const fs = a.s * W;
    ctx.font = '600 ' + fs + 'px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = a.cor || '#1E1B3A';
    String(a.txt || '')
      .split('\n')
      .forEach((l, i) => ctx.fillText(l, a.x * W, a.y * W + i * fs * 1.25));
    return;
  }
  ctx.font = a.s * W + 'px ' + FONTE_EMOJI;
  ctx.fillText(a.e, a.x * W, a.y * W);
}
// desenha uma forma
function desenharForma(ctx, t, W) {
  const [x1, y1] = t.a.map((n) => n * W),
    [x2, y2] = t.b.map((n) => n * W);
  ctx.globalAlpha = 1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = t.c;
  ctx.lineWidth = Math.max(1, t.w * W * 1.1);
  const enche = () => {
    if (t.fill) {
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = t.c;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.stroke();
  };
  if (t.k === 'linha' || t.k === 'seta') {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    if (t.k === 'seta') {
      const ang = Math.atan2(y2 - y1, x2 - x1),
        L = Math.max(10, Math.min(Math.hypot(x2 - x1, y2 - y1) * 0.35, ctx.lineWidth * 5 + 8));
      ctx.beginPath();
      ctx.moveTo(x2 - L * Math.cos(ang - 0.5), y2 - L * Math.sin(ang - 0.5));
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2 - L * Math.cos(ang + 0.5), y2 - L * Math.sin(ang + 0.5));
      ctx.stroke();
    }
    return;
  }
  const x = Math.min(x1, x2),
    y = Math.min(y1, y2),
    w = Math.abs(x2 - x1),
    h = Math.abs(y2 - y1);
  if (t.k === 'elipse') {
    ctx.beginPath();
    ctx.ellipse(
      x + w / 2,
      y + h / 2,
      Math.max(0.5, w / 2),
      Math.max(0.5, h / 2),
      0,
      0,
      Math.PI * 2
    );
    enche();
    return;
  }
  if (t.k === 'balao') {
    rRect(ctx, x, y, w, h, Math.min(h / 2, w / 4));
    enche();
    return;
  }
  rRect(ctx, x, y, w, h, W * 0.004);
  enche();
}
// desenha todos os traços, adesivos e textos da folha
function desenharTinta(f, extra) {
  if (!f.alocado) return;
  const ctx = ctxDe(f, f.tinta);
  ctx.clearRect(0, 0, f.W, f.H);
  (f.b.tracos || []).forEach((t) => desenharTraco(ctx, t, f.W));
  (f.b.adesivos || []).forEach((a) => desenharAdesivo(ctx, a, f.W));
  if (extra) extra(ctx);
  if (f.sel && f.sel.itens.length) {
    const c = f.sel.caixa,
      W = f.W,
      pad = 6;
    ctx.globalAlpha = 1;
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#5B4BDB';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      c[0] * W - pad,
      c[1] * W - pad,
      (c[2] - c[0]) * W + pad * 2,
      (c[3] - c[1]) * W + pad * 2
    );
    ctx.setLineDash([]);
    const hx = c[2] * W + pad,
      hy = c[3] * W + pad;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(hx, hy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#5B4BDB';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx - 4, hy - 4);
    ctx.lineTo(hx + 4, hy + 4);
    ctx.moveTo(hx + 1, hy + 4);
    ctx.lineTo(hx + 4, hy + 4);
    ctx.lineTo(hx + 4, hy + 1);
    ctx.moveTo(hx - 1, hy - 4);
    ctx.lineTo(hx - 4, hy - 4);
    ctx.lineTo(hx - 4, hy - 1);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
// desenha um traço de caneta ou marca-texto
function desenharTraco(ctx, t, W) {
  if (ehForma(t)) {
    desenharForma(ctx, t, W);
    return;
  }
  const p = t.p;
  if (!p || !p.length) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = t.c;
  ctx.fillStyle = t.c;
  if (t.f === 'marca') {
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = t.w * W;
    ctx.lineCap = 'square';
    ctx.beginPath();
    ctx.moveTo(p[0][0] * W, p[0][1] * W);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] * W, p[i][1] * W);
    if (p.length === 1) ctx.lineTo(p[0][0] * W + 0.1, p[0][1] * W);
    ctx.stroke();
    ctx.globalAlpha = 1;
    return;
  }
  if (t.f === 'lapis') {
    const passadas = [
      [0, 0, 0.62, 0.9],
      [0.35, -0.3, 0.3, 0.6],
      [-0.3, 0.35, 0.25, 0.5]
    ];
    passadas.forEach(([ox, oy, al, lw]) => {
      ctx.globalAlpha = al;
      ctx.lineWidth = Math.max(0.6, t.w * W * lw);
      ctx.beginPath();
      ctx.moveTo(p[0][0] * W + ox, p[0][1] * W + oy);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] * W + ox, p[i][1] * W + oy);
      if (p.length === 1) ctx.lineTo(p[0][0] * W + ox + 0.5, p[0][1] * W + oy);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    return;
  }
  ctx.globalAlpha = 1;
  if (p.length === 1) {
    ctx.beginPath();
    ctx.arc(p[0][0] * W, p[0][1] * W, t.w * W * 0.6, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const pincel = t.f === 'pincel';
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1],
      b = p[i];
    const pr = ((a[2] || 0.5) + (b[2] || 0.5)) / 2;
    if (pincel) {
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      ctx.lineWidth =
        t.w * W * (0.25 + 1.15 * Math.abs(Math.sin(ang - Math.PI / 4))) * (0.6 + pr * 0.8);
    } else ctx.lineWidth = t.w * W * (0.45 + pr * 1.1);
    ctx.beginPath();
    if (i > 1) {
      const z = p[i - 2];
      ctx.moveTo(((z[0] + a[0]) / 2) * W, ((z[1] + a[1]) / 2) * W);
      ctx.quadraticCurveTo(a[0] * W, a[1] * W, ((a[0] + b[0]) / 2) * W, ((a[1] + b[1]) / 2) * W);
    } else {
      ctx.moveTo(a[0] * W, a[1] * W);
      ctx.lineTo(((a[0] + b[0]) / 2) * W, ((a[1] + b[1]) / 2) * W);
    }
    ctx.stroke();
  }
  const u = p[p.length - 1],
    v = p[p.length - 2];
  ctx.beginPath();
  ctx.moveTo(((v[0] + u[0]) / 2) * W, ((v[1] + u[1]) / 2) * W);
  ctx.lineTo(u[0] * W, u[1] * W);
  ctx.stroke();
}

// reconhece uma forma desenhada à mão (segurar a caneta parada no fim do traço)
function reconhecerForma(t) {
  const p = t.p;
  if (!p || p.length < 8) return null;
  let L = 0,
    x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  p.forEach((q, i) => {
    if (i) L += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]);
    x0 = Math.min(x0, q[0]);
    y0 = Math.min(y0, q[1]);
    x1 = Math.max(x1, q[0]);
    y1 = Math.max(y1, q[1]);
  });
  const w = x1 - x0,
    h = y1 - y0,
    diag = Math.hypot(w, h);
  if (diag < 0.025) return null;
  const ini = p[0],
    fim = p[p.length - 1],
    dEnds = Math.hypot(fim[0] - ini[0], fim[1] - ini[1]);
  const base = { f: 'forma', c: t.c, w: t.f === 'marca' ? 0.004 : Math.max(0.0018, t.w) };
  if (dEnds > 0.75 * L) {
    const dx = fim[0] - ini[0],
      dy = fim[1] - ini[1];
    const desvio = Math.max(
      ...p.map((q) => Math.abs((q[0] - ini[0]) * dy - (q[1] - ini[1]) * dx) / (dEnds || 1))
    );
    if (desvio / (dEnds || 1) < 0.07)
      return Object.assign(base, { k: 'linha', a: [ini[0], ini[1]], b: [fim[0], fim[1]] });
    return null;
  }
  if (dEnds > 0.25 * diag + 0.01 || w < 0.01 || h < 0.01) return null;
  const cx = (x0 + x1) / 2,
    cy = (y0 + y1) / 2,
    rx = w / 2,
    ry = h / 2;
  const errE =
    p.reduce((s, q) => s + Math.abs(Math.hypot((q[0] - cx) / rx, (q[1] - cy) / ry) - 1), 0) /
    p.length;
  const errR =
    p.reduce(
      (s, q) =>
        s +
        Math.min(
          Math.abs(q[0] - x0),
          Math.abs(q[0] - x1),
          Math.abs(q[1] - y0),
          Math.abs(q[1] - y1)
        ),
      0
    ) /
    p.length /
    Math.min(w, h);
  if (errR < 0.07 && errR * 1.7 < errE)
    return Object.assign(base, { k: 'ret', a: [x0, y0], b: [x1, y1] });
  if (errE < 0.16) {
    if (Math.abs(w - h) / Math.max(w, h) < 0.15) {
      const r = (w + h) / 4;
      return Object.assign(base, { k: 'elipse', a: [cx - r, cy - r], b: [cx + r, cy + r] });
    }
    return Object.assign(base, { k: 'elipse', a: [x0, y0], b: [x1, y1] });
  }
  if (errR < 0.1) return Object.assign(base, { k: 'ret', a: [x0, y0], b: [x1, y1] });
  return null;
}

// o ponto está dentro do laço?
function dentroPoligono(pt, poli) {
  let dentro = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const [xi, yi] = poli[i],
      [xj, yj] = poli[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi || 1e-9) + xi)
      dentro = !dentro;
  }
  return dentro;
}
// retângulo que envolve os itens selecionados
function caixaSel(itens) {
  let c = [Infinity, Infinity, -Infinity, -Infinity];
  itens.forEach((x) => {
    const k = caixaDe(x.item);
    c = [Math.min(c[0], k[0]), Math.min(c[1], k[1]), Math.max(c[2], k[2]), Math.max(c[3], k[3])];
  });
  return c;
}
let selAtual = null;
// desfaz a seleção do laço
function limparSelecao(redesenhar) {
  if (!selAtual) return;
  const f = selAtual;
  selAtual = null;
  f.sel = null;
  const m = f.el.querySelector('.laco-menu');
  if (m) m.remove();
  if (redesenhar !== false) desenharTinta(f);
}
// mostra o menu da seleção (mover, cor, duplicar, apagar)
function mostrarMenuLaco(f) {
  let m = f.el.querySelector('.laco-menu');
  if (!f.sel || !f.sel.itens.length) {
    if (m) m.remove();
    return;
  }
  if (!m) {
    m = document.createElement('div');
    m.className = 'laco-menu';
    f.el.appendChild(m);
  }
  const umTexto = f.sel.itens.length === 1 && f.sel.itens[0].item.k === 'txt';
  m.innerHTML =
    '<button data-c="laco-cor">Pintar</button><button data-c="laco-duplicar">Duplicar</button>' +
    (umTexto ? '<button data-c="laco-editar">Editar</button>' : '') +
    '<button data-c="laco-apagar">Apagar</button>';
  const c = f.sel.caixa,
    W = f.W;
  const topo = c[1] * W - 52;
  m.style.left = Math.max(4, Math.min(W - 250, c[0] * W)) + 'px';
  m.style.top = (topo < 4 ? Math.min(f.H - 48, c[3] * W + 22) : topo) + 'px';
}

// cópia só dos campos de posição e tamanho (para desfazer redimensionar)
function fotoItem(it) {
  const o = {};
  ['p', 'a', 'b', 'w', 'x', 'y', 's'].forEach((k) => {
    if (it[k] != null) o[k] = JSON.parse(JSON.stringify(it[k]));
  });
  return o;
}
// aumenta ou diminui um item a partir de um ponto
function escalarItem(it, orig, anc, k) {
  const esc = (q) =>
    [
      Math.round((anc[0] + (q[0] - anc[0]) * k) * 10000) / 10000,
      Math.round((anc[1] + (q[1] - anc[1]) * k) * 10000) / 10000
    ].concat(q.length > 2 ? [q[2]] : []);
  if (orig.p) it.p = orig.p.map(esc);
  if (orig.a) {
    it.a = esc(orig.a);
    it.b = esc(orig.b);
  }
  if (orig.w != null) it.w = Math.max(0.0008, orig.w * k);
  if (orig.x != null) {
    const q = esc([orig.x, orig.y]);
    it.x = q[0];
    it.y = q[1];
  }
  if (orig.s != null) it.s = Math.max(0.008, orig.s * k);
}
// liga a caneta, o dedo e o mouse à folha (desenhar, apagar, laço, pinça de zoom)
// ---------- Rejeição da palma (1.11.2) ----------
// Enquanto a caneta está encostada, pairando perto da tela, ou até CANETA_FOLGA ms depois que
// ela sai, os toques de dedo são ignorados (a palma apoiada não rola, não faz pinça nem risca).
// Toques grandes (largura ou altura acima de PALMA_PX) também são palma e ficam de fora.
const CANETA_FOLGA = 500;
const CANETA_PERTO_MAX = 3000; // se o navegador não avisar que a caneta saiu, solta depois disso
const PALMA_PX = 40;
const caneta = { encostada: false, perto: false, ultimo: 0 };
function canetaEmUso() {
  const agora = performance.now();
  if (caneta.encostada) return true;
  if (caneta.perto && agora - caneta.ultimo < CANETA_PERTO_MAX) return true;
  return agora - caneta.ultimo < CANETA_FOLGA;
}
// toque com área grande (só quando o navegador informa o tamanho)
function ehPalma(e) {
  return e.pointerType === 'touch' && ((e.width || 0) > PALMA_PX || (e.height || 0) > PALMA_PX);
}
(function vigiarCaneta() {
  const ver = (e) => {
    if (e.pointerType !== 'pen') return;
    caneta.ultimo = performance.now();
    if (e.type === 'pointerdown') caneta.encostada = true;
    else if (e.type === 'pointerup' || e.type === 'pointercancel') caneta.encostada = false;
    else if (e.type === 'pointerout' || e.type === 'pointerleave') {
      // saiu da tela (não só de um elemento para outro)
      if (!e.relatedTarget) caneta.perto = false;
    } else caneta.perto = true; // pointerover / pointermove (pairando ou escrevendo)
  };
  [
    'pointerover',
    'pointermove',
    'pointerdown',
    'pointerup',
    'pointercancel',
    'pointerout',
    'pointerleave'
  ].forEach((t) => window.addEventListener(t, ver, { capture: true, passive: true }));
})();

function ligarCaneta(f) {
  const cv = f.tinta;
  let rolando = null,
    pinca = null;
  const dedos = new Map();
  const ignorados = new Set(); // toques que são palma (ou chegaram com a caneta em uso)
  const tipos = new Map(); // pointerId -> 'pen' | 'touch' | 'mouse'
  // o traço atual é de dedo? (traço de caneta nunca é cancelado por toque)
  const tracoDeDedo = () => f.traco && tipos.get(f.traco.id) === 'touch';
  const descartarTracoDeDedo = () => {
    if (!tracoDeDedo()) return;
    clearTimeout(f.traco.hold);
    f.traco = null;
    desenharTinta(f);
  };
  const fimDaPinca = () => {
    if (!pinca) return;
    pinca = null;
    pinchando = false;
    folhas.forEach((x) => dimensionar(x, true));
  };
  // um toque passa a ser ignorado (palma): sai da rolagem, da pinça e do traço
  const ignorar = (id) => {
    ignorados.add(id);
    if (dedos.delete(id) && dedos.size < 2) fimDaPinca();
    if (rolando && rolando.id === id) rolando = null;
    if (f.traco && f.traco.id === id && tracoDeDedo()) descartarTracoDeDedo();
  };
  const pos = (e) => {
    const r = f.el.getBoundingClientRect();
    return [
      (e.clientX - r.left) / f.W,
      (e.clientY - r.top) / f.W,
      e.pointerType === 'pen' ? e.pressure || 0.5 : 0.5
    ];
  };
  const r4 = (n) => Math.round(n * 10000) / 10000;
  const iniciarPinca = () => {
    const [a, b] = Array.from(dedos.values());
    descartarTracoDeDedo();
    rolando = null;
    pinca = {
      d0: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      z0: uiCaderno.zoom,
      mx: (a.x + b.x) / 2,
      my: (a.y + b.y) / 2
    };
    pinchando = true;
  };
  const tentarForma = () => {
    const tr = f.traco;
    if (!tr || !tr.t || !tr.t.p || tr.forma) return;
    const nova = reconhecerForma(tr.t);
    if (!nova) return;
    tr.t = nova;
    tr.virouForma = true;
    desenharTinta(f, (ctx) => desenharTraco(ctx, nova, f.W));
    if (navigator.vibrate)
      try {
        navigator.vibrate(12);
      } catch (e) {
        /* */
      }
  };
  cv.addEventListener(
    'wheel',
    (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      aplicarZoom(uiCaderno.zoom * (e.deltaY < 0 ? 1.1 : 0.9), { f, x: e.clientX, y: e.clientY });
    },
    { passive: false }
  );
  cv.addEventListener('pointerdown', (e) => {
    if (uiCaderno.modo !== 'escrever') return;
    tipos.set(e.pointerId, e.pointerType);
    if (e.pointerType === 'touch' && (ehPalma(e) || canetaEmUso())) {
      // palma, ou dedo com a caneta em uso: não rola, não faz pinça, não risca
      e.preventDefault();
      ignorar(e.pointerId);
      return;
    }
    if (e.pointerType === 'pen') {
      // a caneta encostou: os dedos que já estavam na tela eram a palma
      Array.from(dedos.keys()).forEach(ignorar);
      if (rolando) ignorar(rolando.id);
      descartarTracoDeDedo();
    }
    if (e.pointerType === 'pen' && !uiCaderno.canetaVista) {
      uiCaderno.canetaVista = true;
      if (!uiCaderno.soCaneta) {
        uiCaderno.soCaneta = true;
        const pb = $('#pg-blocos');
        if (pb) pb.classList.add('so-caneta');
        trocarBarra();
        toast('Caneta detectada: agora só ela escreve e o dedo rola a página.');
      }
      guardarUi();
    }
    if (e.pointerType === 'touch') {
      dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (dedos.size === 2) {
        e.preventDefault();
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (er) {
          /* */
        }
        iniciarPinca();
        return;
      }
      if (dedos.size > 2) return;
    }
    if (uiCaderno.soCaneta && e.pointerType === 'touch') {
      rolando = { x: e.clientX, y: e.clientY, id: e.pointerId };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (er) {
        /* */
      }
      return;
    }
    e.preventDefault();
    uiCaderno.blocoAtual = f.b.id;
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (er) {
      /* */
    }
    const pt = pos(e);
    // botão lateral da S-Pen ou ponta borracha = borracha
    const borrachaCaneta =
      e.pointerType === 'pen' && (e.buttons & 2 || e.buttons & 32 || e.button === 5);
    const ferr = borrachaCaneta ? 'borracha' : uiCaderno.ferr;
    if (ferr !== 'laco' && selAtual) limparSelecao();
    if (ferr === 'adesivo') {
      const tam =
        [0.06, 0.09, 0.13][uiCaderno.adesTam == null ? 1 : uiCaderno.adesTam] / uiCaderno.zoom;
      const sel = uiCaderno.adesSel || { k: 'emoji', e: uiCaderno.emoji };
      const a =
        sel.k === 'etq'
          ? { k: 'etq', txt: sel.txt, cor: sel.cor, tc: sel.tc, x: pt[0], y: pt[1], s: r4(tam) }
          : { e: sel.e || uiCaderno.emoji, x: pt[0], y: pt[1], s: r4(tam) };
      (f.b.adesivos = f.b.adesivos || []).push(a);
      desfazer.push({ bid: f.b.id, lista: 'adesivos', tipo: 'add', item: a });
      refazer = [];
      desenharTinta(f);
      gravarDepois(editando);
      return;
    }
    if (ferr === 'texto') {
      const existente = (f.b.adesivos || []).find(
        (a) =>
          a.k === 'txt' &&
          (() => {
            const c = caixaDe(a);
            return pt[0] >= c[0] && pt[0] <= c[2] && pt[1] >= c[1] && pt[1] <= c[3];
          })()
      );
      modalTextoFolha(f, pt, existente);
      return;
    }
    if (ferr === 'laco') {
      if (f.sel && f.sel.itens.length) {
        const c0 = f.sel.caixa,
          padN = 6 / f.W;
        if (Math.hypot((pt[0] - (c0[2] + padN)) * f.W, (pt[1] - (c0[3] + padN)) * f.W) < 24) {
          const ancora = [c0[0], c0[1]];
          f.traco = {
            id: e.pointerId,
            escala: true,
            ancora,
            base: [c0[2] - ancora[0], c0[3] - ancora[1]],
            antes: f.sel.itens.map((x) => fotoItem(x.item)),
            k: 1
          };
          const mm = f.el.querySelector('.laco-menu');
          if (mm) mm.style.display = 'none';
          return;
        }
        const c = f.sel.caixa,
          m = 0.015;
        if (pt[0] >= c[0] - m && pt[0] <= c[2] + m && pt[1] >= c[1] - m && pt[1] <= c[3] + m) {
          f.traco = { id: e.pointerId, arrasto: true, ult: pt, dx: 0, dy: 0 };
          const mm = f.el.querySelector('.laco-menu');
          if (mm) mm.style.display = 'none';
          return;
        }
        limparSelecao();
      }
      f.traco = { id: e.pointerId, laco: [pt.slice(0, 2)], ret: uiCaderno.lacoModo === 'ret' };
      return;
    }
    if (ferr === 'borracha') {
      f.traco = { borracha: true, id: e.pointerId, ops: [] };
      apagarEm(f, pt, f.traco.ops);
      return;
    }
    if (ferr === 'forma') {
      f.traco = {
        id: e.pointerId,
        forma: true,
        t: {
          f: 'forma',
          k: uiCaderno.forma || 'linha',
          c: uiCaderno.corCaneta,
          w: ESP.caneta[uiCaderno.esp] || ESP.caneta[2],
          fill: !!uiCaderno.formaCheia,
          a: [r4(pt[0]), r4(pt[1])],
          b: [r4(pt[0]), r4(pt[1])]
        }
      };
      return;
    }
    const tipo = ['marca', 'lapis', 'pincel'].includes(ferr) ? ferr : 'caneta';
    const cor = tipo === 'marca' ? uiCaderno.corMarca : uiCaderno.corCaneta;
    const w =
      tipo === 'marca'
        ? ESP.marca[uiCaderno.espMarca == null ? 2 : uiCaderno.espMarca] || ESP.marca[2]
        : ESP[tipo][uiCaderno.esp] || ESP[tipo][2];
    f.traco = { id: e.pointerId, t: { f: tipo, c: cor, w, p: [pt.map(r4)] } };
    if (uiCaderno.autoForma !== false) f.traco.hold = setTimeout(tentarForma, 650);
    if (tipo === 'marca') desenharTinta(f);
  });
  cv.addEventListener('pointermove', (e) => {
    if (ignorados.has(e.pointerId)) {
      e.preventDefault();
      return;
    }
    // um dedo que cresceu (a palma deitou) ou que se mexe com a caneta em uso vira ignorado
    if (e.pointerType === 'touch' && (ehPalma(e) || canetaEmUso())) {
      e.preventDefault();
      ignorar(e.pointerId);
      return;
    }
    if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinca && dedos.size >= 2) {
      e.preventDefault();
      const [a, b] = Array.from(dedos.values());
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mx = (a.x + b.x) / 2,
        my = (a.y + b.y) / 2;
      window.scrollBy(0, pinca.my - my);
      if (f.wrap) f.wrap.scrollLeft += pinca.mx - mx;
      pinca.mx = mx;
      pinca.my = my;
      aplicarZoom((pinca.z0 * d) / pinca.d0, { f, x: mx, y: my });
      return;
    }
    if (rolando && e.pointerId === rolando.id) {
      window.scrollBy(0, rolando.y - e.clientY);
      if (f.wrap) f.wrap.scrollLeft += rolando.x - e.clientX;
      rolando.y = e.clientY;
      rolando.x = e.clientX;
      return;
    }
    const tr = f.traco;
    if (!tr || e.pointerId !== tr.id) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    if (tr.borracha) {
      evs.forEach((ev) => apagarEm(f, pos(ev), tr.ops));
      return;
    }
    if (tr.escala) {
      const pt = pos(e);
      const kx = (pt[0] - tr.ancora[0]) / (tr.base[0] || 1e-6),
        ky = (pt[1] - tr.ancora[1]) / (tr.base[1] || 1e-6);
      const k = Math.max(0.15, Math.min(8, (kx + ky) / 2));
      tr.k = k;
      f.sel.itens.forEach((x, i) => escalarItem(x.item, tr.antes[i], tr.ancora, k));
      f.sel.caixa = caixaSel(f.sel.itens);
      desenharTinta(f);
      return;
    }
    if (tr.laco && tr.ret) {
      const a = tr.laco[0],
        b = pos(e).slice(0, 2);
      tr.laco = [a, [b[0], a[1]], b, [a[0], b[1]]];
      tr.laco.ini = a;
      desenharTinta(f, (ctx) => {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = '#5B4BDB';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(
          Math.min(a[0], b[0]) * f.W,
          Math.min(a[1], b[1]) * f.W,
          Math.abs(b[0] - a[0]) * f.W,
          Math.abs(b[1] - a[1]) * f.W
        );
        ctx.setLineDash([]);
      });
      return;
    }
    if (tr.laco) {
      evs.forEach((ev) => tr.laco.push(pos(ev).slice(0, 2)));
      desenharTinta(f, (ctx) => {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = '#5B4BDB';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        tr.laco.forEach((q, i) =>
          i ? ctx.lineTo(q[0] * f.W, q[1] * f.W) : ctx.moveTo(q[0] * f.W, q[1] * f.W)
        );
        ctx.stroke();
        ctx.setLineDash([]);
      });
      return;
    }
    if (tr.arrasto) {
      const pt = pos(e),
        dx = pt[0] - tr.ult[0],
        dy = pt[1] - tr.ult[1];
      tr.ult = pt;
      tr.dx += dx;
      tr.dy += dy;
      f.sel.itens.forEach((x) => moverItem(x.item, dx, dy));
      f.sel.caixa = caixaSel(f.sel.itens);
      desenharTinta(f);
      return;
    }
    if (tr.forma) {
      const pt = pos(e);
      tr.t.b = [r4(pt[0]), r4(pt[1])];
      desenharTinta(f, (ctx) => desenharTraco(ctx, tr.t, f.W));
      return;
    }
    if (tr.virouForma) return;
    if (!f.alocado) return;
    const ctx = ctxDe(f, cv);
    let mexeu = false;
    evs.forEach((ev) => {
      const pt = pos(ev).map(r4);
      const ult = tr.t.p[tr.t.p.length - 1];
      if (Math.abs(pt[0] - ult[0]) + Math.abs(pt[1] - ult[1]) < 0.0012 / uiCaderno.zoom) return;
      tr.t.p.push(pt);
      mexeu = true;
    });
    if (mexeu && tr.hold != null) {
      clearTimeout(tr.hold);
      tr.hold = setTimeout(tentarForma, 650);
    }
    if (tr.t.f === 'marca' || tr.t.f === 'lapis') {
      desenharTinta(f, (c2) => desenharTraco(c2, tr.t, f.W));
    } else {
      const n = tr.t.p.length;
      desenharTraco(
        ctx,
        { f: tr.t.f, c: tr.t.c, w: tr.t.w, p: tr.t.p.slice(Math.max(0, n - 3)) },
        f.W
      );
    }
  });
  const fim = (e) => {
    if (ignorados.delete(e.pointerId)) {
      tipos.delete(e.pointerId);
      return;
    }
    tipos.delete(e.pointerId);
    if (dedos.has(e.pointerId)) {
      dedos.delete(e.pointerId);
      if (pinca) {
        if (dedos.size < 2) fimDaPinca();
        return;
      }
    }
    if (rolando && e.pointerId === rolando.id) {
      rolando = null;
      return;
    }
    const tr = f.traco;
    if (!tr || e.pointerId !== tr.id) return;
    clearTimeout(tr.hold);
    f.traco = null;
    if (tr.borracha) {
      if (tr.ops.length) {
        desfazer.push({ bid: f.b.id, tipo: 'lote', ops: tr.ops });
        refazer = [];
      }
      gravarDepois(editando);
      return;
    }
    if (tr.escala) {
      const ops = f.sel.itens.map((x, i) => ({
        bid: f.b.id,
        tipo: 'mudar',
        item: x.item,
        antes: tr.antes[i],
        depois: fotoItem(x.item)
      }));
      if (Math.abs(tr.k - 1) > 0.01) {
        desfazer.push({ bid: f.b.id, tipo: 'lote', ops });
        refazer = [];
        gravarDepois(editando);
      }
      mostrarMenuLaco(f);
      const mm = f.el.querySelector('.laco-menu');
      if (mm) mm.style.display = '';
      desenharTinta(f);
      return;
    }
    if (tr.laco) {
      const poli = tr.laco;
      const itens = [];
      if (poli.length > 3) {
        (f.b.tracos || []).forEach((it) => {
          const ps = pontosDe(it);
          const dentro = ps.filter((q) => dentroPoligono(q, poli)).length;
          if (dentro >= ps.length * 0.5) itens.push({ lista: 'tracos', item: it });
        });
        (f.b.adesivos || []).forEach((it) => {
          const c = caixaDe(it);
          if (dentroPoligono([(c[0] + c[2]) / 2, (c[1] + c[3]) / 2], poli))
            itens.push({ lista: 'adesivos', item: it });
        });
      }
      if (itens.length) {
        f.sel = { itens, caixa: caixaSel(itens) };
        selAtual = f;
        desenharTinta(f);
        mostrarMenuLaco(f);
      } else {
        f.sel = null;
        desenharTinta(f);
      }
      return;
    }
    if (tr.arrasto) {
      if (Math.abs(tr.dx) + Math.abs(tr.dy) > 0) {
        desfazer.push({ bid: f.b.id, tipo: 'mover', itens: f.sel.itens, dx: tr.dx, dy: tr.dy });
        refazer = [];
        gravarDepois(editando);
      }
      mostrarMenuLaco(f);
      const mm = f.el.querySelector('.laco-menu');
      if (mm) mm.style.display = '';
      return;
    }
    if (tr.forma) {
      const t = tr.t;
      if (Math.hypot(t.b[0] - t.a[0], t.b[1] - t.a[1]) < 0.006) {
        desenharTinta(f);
        return;
      }
    }
    (f.b.tracos = f.b.tracos || []).push(tr.t);
    desfazer.push({ bid: f.b.id, lista: 'tracos', tipo: 'add', item: tr.t });
    refazer = [];
    desenharTinta(f);
    gravarDepois(editando);
  };
  cv.addEventListener('pointerup', fim);
  cv.addEventListener('pointercancel', fim);
}
// apaga o que a borracha tocou
function apagarEm(f, pt, ops) {
  const raio =
    [0.008, 0.018, 0.035][uiCaderno.espBorr == null ? 1 : uiCaderno.espBorr] / uiCaderno.zoom;
  let mudou = false;
  const tr = f.b.tracos || [];
  for (let i = tr.length - 1; i >= 0; i--) {
    const it = tr[i];
    const ps = pontosDe(it);
    const tocados = ps.map((q) => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < raio + (it.w || 0) / 2);
    if (!tocados.some(Boolean)) continue;
    tr.splice(i, 1);
    ops.push({ bid: f.b.id, lista: 'tracos', tipo: 'del', item: it, idx: i });
    mudou = true;
    if (uiCaderno.borrParcial && it.p && !ehForma(it)) {
      let run = [];
      const runs = [];
      it.p.forEach((q, j) => {
        if (tocados[j]) {
          if (run.length) runs.push(run);
          run = [];
        } else run.push(q);
      });
      if (run.length) runs.push(run);
      runs
        .filter((r) => r.length >= 2)
        .forEach((r) => {
          const novo = Object.assign({}, it, { p: r.map((q) => q.slice()) });
          tr.splice(i, 0, novo);
          ops.push({ bid: f.b.id, lista: 'tracos', tipo: 'add', item: novo, idx: i });
        });
    }
  }
  const ad = f.b.adesivos || [];
  for (let i = ad.length - 1; i >= 0; i--) {
    const c = caixaDe(ad[i]);
    if (pt[0] > c[0] - raio && pt[0] < c[2] + raio && pt[1] > c[1] - raio && pt[1] < c[3] + raio) {
      ops.push({ bid: f.b.id, lista: 'adesivos', tipo: 'del', item: ad[i], idx: i });
      ad.splice(i, 1);
      mudou = true;
    }
  }
  if (mudou) {
    refazer = [];
    desenharTinta(f);
  }
}
// aplica (ou desfaz) uma alteração da folha
function executarOp(b, op, inverso) {
  if (op.tipo === 'lote') {
    (inverso ? op.ops.slice().reverse() : op.ops).forEach((o) => executarOp(b, o, inverso));
    return;
  }
  if (op.tipo === 'mover') {
    const s = inverso ? -1 : 1;
    op.itens.forEach((x) => moverItem(x.item, op.dx * s, op.dy * s));
    return;
  }
  if (op.tipo === 'mudar') {
    Object.assign(op.item, JSON.parse(JSON.stringify(inverso ? op.antes : op.depois)));
    return;
  }
  const arr = (b[op.lista] = b[op.lista] || []);
  const adicionar = (op.tipo === 'add') !== inverso;
  if (adicionar) {
    if (op.idx != null) arr.splice(Math.min(op.idx, arr.length), 0, op.item);
    else arr.push(op.item);
  } else {
    const i = arr.indexOf(op.item);
    if (i >= 0) arr.splice(i, 1);
  }
}
// aplica (ou desfaz) uma alteração e redesenha a folha
function aplicarOp(op, inverso) {
  const b = acharBloco(op.bid);
  if (!b) return;
  limparSelecao(false);
  executarOp(b, op, inverso);
  const f = folhas.get(op.bid);
  if (f) desenharTinta(f);
  gravarDepois(editando);
}
// ações do laço
function acaoLaco(qual) {
  const f = selAtual;
  if (!f || !f.sel) return;
  const itens = f.sel.itens;
  if (qual === 'apagar') {
    const ops = [];
    itens.forEach((x) => {
      const arr = f.b[x.lista] || [];
      const i = arr.indexOf(x.item);
      if (i >= 0) {
        arr.splice(i, 1);
        ops.push({ bid: f.b.id, lista: x.lista, tipo: 'del', item: x.item, idx: i });
      }
    });
    desfazer.push({ bid: f.b.id, tipo: 'lote', ops });
    refazer = [];
    limparSelecao();
    gravarDepois(editando);
    return;
  }
  if (qual === 'duplicar') {
    const ops = [],
      novos = [];
    itens.forEach((x) => {
      const c = JSON.parse(JSON.stringify(x.item));
      moverItem(c, 0.03, 0.03);
      (f.b[x.lista] = f.b[x.lista] || []).push(c);
      ops.push({ bid: f.b.id, lista: x.lista, tipo: 'add', item: c });
      novos.push({ lista: x.lista, item: c });
    });
    desfazer.push({ bid: f.b.id, tipo: 'lote', ops });
    refazer = [];
    f.sel = { itens: novos, caixa: caixaSel(novos) };
    desenharTinta(f);
    mostrarMenuLaco(f);
    gravarDepois(editando);
    return;
  }
  if (qual === 'cor') {
    const ops = [];
    itens.forEach((x) => {
      const it = x.item;
      if (it.e) return;
      const campo = it.k === 'etq' ? null : 'c';
      if (it.k === 'txt') {
        ops.push({
          bid: f.b.id,
          tipo: 'mudar',
          item: it,
          antes: { cor: it.cor },
          depois: { cor: uiCaderno.corCaneta }
        });
        it.cor = uiCaderno.corCaneta;
        return;
      }
      if (!campo) return;
      const nova = it.f === 'marca' ? uiCaderno.corMarca : uiCaderno.corCaneta;
      ops.push({ bid: f.b.id, tipo: 'mudar', item: it, antes: { c: it.c }, depois: { c: nova } });
      it.c = nova;
    });
    if (ops.length) {
      desfazer.push({ bid: f.b.id, tipo: 'lote', ops });
      refazer = [];
    }
    desenharTinta(f);
    gravarDepois(editando);
    toast('Pintado com a cor atual');
    return;
  }
  if (qual === 'editar') {
    const it = itens[0].item;
    limparSelecao();
    modalTextoFolha(f, [it.x, it.y], it);
  }
}
// texto digitado em cima da folha
let textoPend = null;
// janela para escrever um texto na folha
function modalTextoFolha(f, pt, existente) {
  textoPend = { f, x: pt[0], y: pt[1], item: existente || null };
  const tam = existente
    ? existente.s * uiCaderno.zoom > 0.06
      ? 2
      : existente.s * uiCaderno.zoom > 0.042
        ? 1
        : 0
    : uiCaderno.txtTam == null
      ? 1
      : uiCaderno.txtTam;
  abrirModal(
    topoJanela(existente ? 'Editar texto' : 'Texto na folha') +
      '<label class="campo">Texto<textarea data-txt-folha rows="3" placeholder="Escreva aqui">' +
      esc(existente ? existente.txt : '') +
      '</textarea></label>' +
      '<div class="campo">Tamanho<div class="seg" style="grid-auto-flow:column">' +
      ['Pequeno', 'Médio', 'Grande']
        .map(
          (n, i) =>
            '<button type="button" class="' +
            (tam === i ? 'on' : '') +
            '" data-c="txt-tam" data-v="' +
            i +
            '">' +
            n +
            '</button>'
        )
        .join('') +
      '</div></div>' +
      '<div class="small muted">Usa a cor da caneta. Para mover, use o laço.</div>' +
      '<div class="row">' +
      (existente
        ? '<button class="btn contorno" style="flex:1" data-c="txt-folha-apagar">Apagar</button>'
        : '') +
      '<button class="btn" style="flex:2" data-c="txt-folha-ok">' +
      (existente ? 'Salvar' : 'Colocar na folha') +
      '</button></div>'
  );
  textoPend.tam = tam;
  setTimeout(() => {
    const t = $('[data-txt-folha]');
    if (t) t.focus();
  }, 60);
}
// põe (ou apaga) o texto na folha
function salvarTextoFolha(apagar) {
  const tp = textoPend;
  if (!tp) return;
  const f = tp.f,
    txt = (($('[data-txt-folha]') || {}).value || '').replace(/\s+$/, '');
  const s = Math.round(([0.03, 0.045, 0.07][tp.tam] / uiCaderno.zoom) * 10000) / 10000;
  const arr = (f.b.adesivos = f.b.adesivos || []);
  if (tp.item) {
    if (apagar || !txt) {
      const i = arr.indexOf(tp.item);
      if (i >= 0) {
        arr.splice(i, 1);
        desfazer.push({ bid: f.b.id, lista: 'adesivos', tipo: 'del', item: tp.item, idx: i });
      }
    } else {
      desfazer.push({
        bid: f.b.id,
        tipo: 'mudar',
        item: tp.item,
        antes: { txt: tp.item.txt, s: tp.item.s },
        depois: { txt, s }
      });
      tp.item.txt = txt;
      tp.item.s = s;
    }
  } else if (txt) {
    const it = { k: 'txt', txt, cor: uiCaderno.corCaneta, x: tp.x, y: tp.y, s };
    arr.push(it);
    desfazer.push({ bid: f.b.id, lista: 'adesivos', tipo: 'add', item: it });
  }
  refazer = [];
  uiCaderno.txtTam = tp.tam;
  guardarUi();
  textoPend = null;
  fecharModal();
  desenharTinta(f);
  gravarDepois(editando);
}

// ações dos botões desta parte
Object.assign(acoesCaderno, {
  'ferr': (el) => {
    if (uiCaderno.ferr !== el.dataset.v) limparSelecao();
    uiCaderno.ferr = el.dataset.v;
    guardarUi();
    trocarBarra();
    const dicas = {
      adesivo: 'Escolha um adesivo ou etiqueta e toque na folha para colar.',
      forma: 'Arraste na folha para desenhar a forma.',
      texto: 'Toque na folha onde quer escrever. Toque num texto para editar.',
      laco: 'Circule (ou arraste um retângulo) em volta do que quer selecionar.'
    };
    uiCaderno.dicasVistas = uiCaderno.dicasVistas || {};
    if (dicas[uiCaderno.ferr] && !uiCaderno.dicasVistas[uiCaderno.ferr]) {
      uiCaderno.dicasVistas[uiCaderno.ferr] = true;
      toast(dicas[uiCaderno.ferr]);
    }
  },
  'cor': (el) => {
    if (uiCaderno.ferr === 'marca') uiCaderno.corMarca = el.dataset.v;
    else uiCaderno.corCaneta = el.dataset.v;
    guardarUi();
    trocarBarra();
  },
  'esp': (el) => {
    if (uiCaderno.ferr === 'marca') uiCaderno.espMarca = Number(el.dataset.v);
    else uiCaderno.esp = Number(el.dataset.v);
    guardarUi();
    trocarBarra();
  },
  'esp-borr': (el) => {
    uiCaderno.espBorr = Number(el.dataset.v);
    guardarUi();
    trocarBarra();
  },
  'borr-modo': (el) => {
    uiCaderno.borrParcial = el.dataset.v === '1';
    guardarUi();
    trocarBarra();
  },
  'forma': (el) => {
    uiCaderno.forma = el.dataset.v;
    guardarUi();
    trocarBarra();
  },
  'forma-cheia': () => {
    uiCaderno.formaCheia = !uiCaderno.formaCheia;
    guardarUi();
    trocarBarra();
  },
  'auto-forma': () => {
    uiCaderno.autoForma = uiCaderno.autoForma === false;
    guardarUi();
    trocarBarra();
    toast(
      uiCaderno.autoForma
        ? 'Forma automática ligada: desenhe e segure a caneta parada no fim.'
        : 'Forma automática desligada'
    );
  },
  'ades-emoji': (el) => {
    uiCaderno.adesSel = { k: 'emoji', e: el.dataset.v };
    uiCaderno.emoji = el.dataset.v;
    guardarUi();
    trocarBarra();
  },
  'ades-etq': (el) => {
    const x = ETIQUETAS[Number(el.dataset.v)];
    if (!x) return;
    uiCaderno.adesSel = { k: 'etq', txt: x[0], cor: x[1], tc: x[2] };
    guardarUi();
    trocarBarra();
  },
  'ades-tam': (el) => {
    uiCaderno.adesTam = Number(el.dataset.v);
    guardarUi();
    trocarBarra();
  },
  'laco-modo': (el) => {
    uiCaderno.lacoModo = el.dataset.v;
    limparSelecao();
    guardarUi();
    trocarBarra();
  },
  'laco-apagar': () => acaoLaco('apagar'),
  'laco-duplicar': () => acaoLaco('duplicar'),
  'laco-cor': () => acaoLaco('cor'),
  'laco-editar': () => acaoLaco('editar'),
  'txt-tam': (el) => {
    if (textoPend) textoPend.tam = Number(el.dataset.v);
    $$('[data-c="txt-tam"]').forEach((b) => b.classList.toggle('on', b === el));
  },
  'txt-folha-ok': () => salvarTextoFolha(false),
  'txt-folha-apagar': () => salvarTextoFolha(true),
  'bloco-papel': (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    b.papel = el.dataset.v;
    gravarPagina(editando);
    fecharModal();
    rerenderPagina();
  },
  'so-caneta': () => {
    uiCaderno.soCaneta = !uiCaderno.soCaneta;
    guardarUi();
    const pb = $('#pg-blocos');
    if (pb) pb.classList.toggle('so-caneta', uiCaderno.soCaneta);
    trocarBarra();
    toast(
      uiCaderno.soCaneta ? 'Só a caneta escreve. Use o dedo para rolar.' : 'Dedo e caneta escrevem'
    );
  },
  'zoom': (el) => zoomCentro(Number(el.dataset.v))
});
