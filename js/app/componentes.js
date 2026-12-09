'use strict';
// =====================================================================
// app/componentes.js: Peças visuais que se ajustam sozinhas: o fundo que desliza nas abas (.seg)
// e a dica flutuante com o nome do botão.
// =====================================================================

// ---------- abas com indicador que desliza (baseado em Uiverse.io, por zanina-yassine) ----------
const posSeg = new Map();
// põe o fundo deslizante embaixo da aba ativa de cada .seg
function ajustarSegs() {
  rafSeg = 0;
  document.querySelectorAll('.seg').forEach((seg) => {
    const on = seg.querySelector(':scope > button.on');
    let ind = seg.querySelector(':scope > .seg-ind');
    if (!on || !on.offsetWidth) {
      if (ind) ind.style.opacity = '0';
      return;
    }
    if (!ind) {
      ind = document.createElement('span');
      ind.className = 'seg-ind';
      ind.setAttribute('aria-hidden', 'true');
      seg.prepend(ind);
    }
    const chave = Array.from(seg.querySelectorAll(':scope > button'))
      .map((b) => (b.dataset.a || b.dataset.c || '') + ':' + b.textContent.trim())
      .join('|');
    const alvo = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight };
    const igual = (a, b) => a && b && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
    const por = (q, anim) => {
      ind.style.transition = anim ? '' : 'none';
      ind.style.opacity = '1';
      ind.style.width = q.w + 'px';
      ind.style.height = q.h + 'px';
      ind.style.transform = 'translate(' + q.x + 'px,' + q.y + 'px)';
    };
    if (!ind._pos) {
      const ant = posSeg.get(chave);
      if (ant && !igual(ant, alvo)) {
        por(ant, false);
        void ind.offsetWidth;
        por(alvo, true);
      } else por(alvo, false);
    } else if (!igual(ind._pos, alvo)) por(alvo, true);
    ind._pos = alvo;
    posSeg.set(chave, alvo);
  });
}
let rafSeg = 0;
// pede para ajustar as abas no próximo quadro
const pedirSegs = () => {
  if (!rafSeg) rafSeg = requestAnimationFrame(ajustarSegs);
};
new MutationObserver(pedirSegs).observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ['class']
});
window.addEventListener('resize', () => {
  document.querySelectorAll('.seg-ind').forEach((i) => {
    i._pos = null;
  });
  pedirSegs();
});

// ---------- dica flutuante com o nome do botão (baseada em Uiverse.io, por gharsh11032000) ----------
const dica = document.createElement('div');
dica.id = 'dica-flut';
dica.setAttribute('role', 'tooltip');
document.body.appendChild(dica);
const ALVO_DICA =
  '.pg-barra button[aria-label], .pg-barra label[aria-label], .icon-btn[aria-label], .ctrl-grande[aria-label], [data-dica]';
let dicaT = 0,
  dicaSai = 0,
  dicaEl = null;
// mostra a dica com o nome do botão
function mostrarDica(el) {
  if (!el.isConnected) return;
  if (el.title) {
    el.dataset.titulo = el.title;
    el.removeAttribute('title');
  }
  const txt = el.dataset.dica || el.dataset.titulo || el.getAttribute('aria-label');
  if (!txt) return;
  dica.textContent = txt;
  dica.className = 'on' + (el.closest('.pg-barra, .ctrl-grande, .laco-menu') ? ' clara' : '');
  dicaEl = el;
  const r = el.getBoundingClientRect(),
    d = { width: dica.offsetWidth, height: dica.offsetHeight };
  let x = r.left + r.width / 2 - d.width / 2;
  x = Math.max(8, Math.min(window.innerWidth - d.width - 8, x));
  let y = r.top - d.height - 10,
    baixo = false;
  if (y < 8) {
    y = r.bottom + 10;
    baixo = true;
  }
  dica.style.left = x + 'px';
  dica.style.top = y + 'px';
  dica.classList.toggle('baixo', baixo);
  dica.style.setProperty('--seta', r.left + r.width / 2 - x + 'px');
}
// esconde a dica
function esconderDica() {
  clearTimeout(dicaT);
  dica.className = '';
  dicaEl = null;
}
document.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch') return;
  const el = e.target.closest && e.target.closest(ALVO_DICA);
  if (!el || el === dicaEl) return;
  clearTimeout(dicaT);
  dicaT = setTimeout(() => mostrarDica(el), 380);
});
document.addEventListener('pointerout', (e) => {
  if (e.pointerType === 'touch') return;
  const el = e.target.closest && e.target.closest(ALVO_DICA);
  if (el && !el.contains(e.relatedTarget)) esconderDica();
});
document.addEventListener('pointerdown', (e) => {
  clearTimeout(dicaSai);
  if (e.pointerType !== 'touch') {
    esconderDica();
    return;
  }
  const el = e.target.closest && e.target.closest(ALVO_DICA);
  if (!el) {
    esconderDica();
    return;
  }
  clearTimeout(dicaT);
  dicaT = setTimeout(() => mostrarDica(el), 450);
});
['pointerup', 'pointercancel'].forEach((ev) =>
  document.addEventListener(ev, (e) => {
    if (e.pointerType !== 'touch') return;
    clearTimeout(dicaT);
    if (dicaEl) dicaSai = setTimeout(esconderDica, 1200);
  })
);
window.addEventListener('scroll', esconderDica, { passive: true });
