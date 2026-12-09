'use strict';
// =====================================================================
// cadernos/mapa-mental.js: Cadernos: mapa mental. Monta o desenho a partir de uma lista com
// recuos (ou no modo livre), arrastar ideias, janela de editar ideia, virar flashcards e virar
// imagem.
// =====================================================================

const MAPA_CORES = [
  '#5B4BDB',
  '#C2417A',
  '#138A6E',
  '#E08A00',
  '#2F6FB5',
  '#C2412F',
  '#7CB342',
  '#8B5A2B'
];
const mapaUi = {};
// cria um mapa mental novo com o tema central e três ideias
function novoMapa() {
  const n = (txt, filhos) => ({ id: uid(), txt, filhos: filhos || [] });
  return {
    id: uid(),
    t: 'mapa',
    livre: false,
    pos: {},
    raiz: n('Tema central', [n('Ideia 1', [n('Detalhe')]), n('Ideia 2'), n('Ideia 3')])
  };
}
// quebra o texto de uma ideia em linhas curtas
function linhasNo(txt) {
  const pal = String(txt || '').split(/\s+/);
  const ls = [];
  let l = '';
  pal.forEach((w) => {
    if ((l + ' ' + w).trim().length > 20 && l) {
      ls.push(l);
      l = w;
    } else l = (l + ' ' + w).trim();
  });
  if (l || !ls.length) ls.push(l);
  return ls.slice(0, 3);
}
// largura, altura e tamanho da letra de uma ideia
function medidas(no, nivel) {
  const ls = linhasNo(no.txt);
  const fs = nivel === 0 ? 16 : nivel === 1 ? 14 : 13;
  const larg = Math.max(56, Math.min(190, Math.max(...ls.map((x) => x.length)) * fs * 0.56 + 26));
  return { ls, fs, w: larg, h: ls.length * fs * 1.25 + 16 };
}
// calcula posição (centro) de cada nó; devolve lista de nós com x,y,w,h,cor,nivel,pai
function layoutMapa(b) {
  const out = [],
    arestas = [];
  const raiz = b.raiz;
  const mr = medidas(raiz, 0);
  out.push(
    Object.assign({ no: raiz, x: 0, y: 0, nivel: 0, cor: raiz.cor || '#5B4BDB', pai: null }, mr)
  );
  const filhos = raiz.filhos || [];
  const altura = (no, nivel) => {
    const m = medidas(no, nivel);
    const fs = no.filhos || [];
    if (!fs.length) return m.h;
    return Math.max(m.h, fs.reduce((s, f) => s + altura(f, nivel + 1), 0) + (fs.length - 1) * 12);
  };
  const pesos = filhos.map((f) => altura(f, 1));
  const total = pesos.reduce((s, x) => s + x, 0);
  let acc = 0;
  const lado = filhos.map((f, i) => {
    const l = acc < total / 2 || i === 0 ? 1 : -1;
    acc += pesos[i];
    return l;
  });
  if (filhos.length >= 2 && lado.every((l) => l === 1)) lado[lado.length - 1] = -1;
  [1, -1].forEach((sinal) => {
    const doLado = filhos.map((f, i) => ({ f, i })).filter((x) => lado[x.i] === sinal);
    const alt =
      doLado.reduce((s, x) => s + altura(x.f, 1), 0) + Math.max(0, doLado.length - 1) * 18;
    let y = -alt / 2;
    const colocar = (no, nivel, yTopo, pai, cor) => {
      const m = medidas(no, nivel),
        h = altura(no, nivel);
      const borda = mr.w / 2 + 56 + (nivel - 1) * 215;
      const cx = sinal * (borda + m.w / 2),
        cy = yTopo + h / 2;
      const item = Object.assign(
        { no, x: cx, y: cy, nivel, cor: no.cor || cor, pai, lado: sinal },
        m
      );
      out.push(item);
      arestas.push([pai, item]);
      let yy =
        yTopo +
        (h -
          ((no.filhos || []).reduce((s, f) => s + altura(f, nivel + 1), 0) +
            Math.max(0, (no.filhos || []).length - 1) * 12)) /
          2;
      (no.filhos || []).forEach((f) => {
        colocar(f, nivel + 1, yy, item, item.cor);
        yy += altura(f, nivel + 1) + 12;
      });
    };
    doLado.forEach((x) => {
      colocar(x.f, 1, y, out[0], x.f.cor || MAPA_CORES[x.i % MAPA_CORES.length]);
      y += altura(x.f, 1) + 18;
    });
  });
  if (b.livre && b.pos)
    out.forEach((it) => {
      const p = b.pos[it.no.id];
      if (p) {
        it.x = p[0];
        it.y = p[1];
      }
    });
  if (b.livre) {
    // nós novos (sem posição salva) ficam perto do pai
    out.forEach((it) => {
      if (it.pai && !(b.pos || {})[it.no.id]) {
        const irmaos = (it.pai.no.filhos || []).indexOf(it.no);
        it.x = it.pai.x + (it.pai.x >= 0 ? 1 : -1) * (it.pai.w / 2 + 50 + it.w / 2);
        it.y = it.pai.y + (irmaos - ((it.pai.no.filhos || []).length - 1) / 2) * (it.h + 12);
      }
    });
  }
  return { nos: out, arestas: out.filter((it) => it.pai).map((it) => [it.pai, it]) };
}
// desenho do mapa em SVG (na tela ou para virar imagem)
function svgMapa(b, paraImagem) {
  const L = layoutMapa(b);
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  L.nos.forEach((n) => {
    x0 = Math.min(x0, n.x - n.w / 2);
    x1 = Math.max(x1, n.x + n.w / 2);
    y0 = Math.min(y0, n.y - n.h / 2);
    y1 = Math.max(y1, n.y + n.h / 2);
  });
  const m = 24;
  x0 -= m;
  y0 -= m;
  x1 += m;
  y1 += m;
  const W = x1 - x0,
    H = y1 - y0;
  let s =
    '<svg xmlns="http://www.w3.org/2000/svg" class="mapa-svg" viewBox="' +
    x0.toFixed(1) +
    ' ' +
    y0.toFixed(1) +
    ' ' +
    W.toFixed(1) +
    ' ' +
    H.toFixed(1) +
    '" width="' +
    Math.round(W) +
    '" height="' +
    Math.round(H) +
    '" role="img" aria-label="Mapa mental: ' +
    esc(b.raiz.txt) +
    '" style="font-family:Nunito,system-ui,sans-serif">';
  if (paraImagem)
    s +=
      '<rect x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + H + '" fill="#FFFFFF"/>';
  L.arestas.forEach(([a, c]) => {
    const sx = a.x + (c.x >= a.x ? a.w / 2 : -a.w / 2),
      ex = c.x - (c.x >= a.x ? c.w / 2 : -c.w / 2);
    const mx = (sx + ex) / 2;
    s +=
      '<path d="M' +
      sx.toFixed(1) +
      ' ' +
      a.y.toFixed(1) +
      ' C' +
      mx.toFixed(1) +
      ' ' +
      a.y.toFixed(1) +
      ' ' +
      mx.toFixed(1) +
      ' ' +
      c.y.toFixed(1) +
      ' ' +
      ex.toFixed(1) +
      ' ' +
      c.y.toFixed(1) +
      '" fill="none" stroke="' +
      c.cor +
      '" stroke-width="' +
      (c.nivel === 1 ? 3 : 2) +
      '" stroke-linecap="round" opacity="' +
      (c.nivel === 1 ? 0.9 : 0.7) +
      '"/>';
  });
  L.nos.forEach((n) => {
    const fill = n.nivel === 0 ? n.cor : n.nivel === 1 ? n.cor + '22' : '#FFFFFF';
    const stroke = n.nivel === 0 ? 'none' : n.cor;
    const tc = n.nivel === 0 ? '#FFFFFF' : '#1E1B3A';
    s +=
      '<g class="mapa-no" data-mno="' +
      n.no.id +
      '" transform="translate(' +
      n.x.toFixed(1) +
      ' ' +
      n.y.toFixed(1) +
      ')">' +
      '<rect x="' +
      (-n.w / 2).toFixed(1) +
      '" y="' +
      (-n.h / 2).toFixed(1) +
      '" width="' +
      n.w.toFixed(1) +
      '" height="' +
      n.h.toFixed(1) +
      '" rx="' +
      (n.nivel === 0 ? Math.min(n.h / 2, 22) : 10) +
      '" fill="' +
      fill +
      '" stroke="' +
      stroke +
      '" stroke-width="' +
      (n.nivel === 1 ? 1.6 : 1.2) +
      '"/>';
    n.ls.forEach((l, i) => {
      s +=
        '<text x="0" y="' +
        ((i - (n.ls.length - 1) / 2) * n.fs * 1.25 + n.fs * 0.36).toFixed(1) +
        '" text-anchor="middle" font-size="' +
        n.fs +
        '" font-weight="' +
        (n.nivel <= 1 ? 700 : 600) +
        '" fill="' +
        tc +
        '">' +
        esc(l) +
        '</text>';
    });
    s += '</g>';
  });
  return s + '</svg>';
}
// mapa -> lista com recuos (um espaço por nível)
function mapaParaTexto(raiz) {
  const ls = [];
  const andar = (no, d) => {
    ls.push('  '.repeat(d) + no.txt);
    (no.filhos || []).forEach((f) => andar(f, d + 1));
  };
  andar(raiz, 0);
  return ls.join('\n');
}
// lista com recuos -> mapa (aproveita as ideias que já existiam)
function textoParaMapa(txt, antigo) {
  const velhos = [];
  const andar = (no) => {
    velhos.push(no);
    (no.filhos || []).forEach(andar);
  };
  if (antigo) andar(antigo);
  const usados = new Set();
  const linhas = String(txt || '')
    .replace(/\t/g, '  ')
    .split('\n')
    .filter((l) => l.trim());
  if (!linhas.length)
    return { id: (antigo && antigo.id) || uid(), txt: 'Tema central', filhos: [] };
  const reaproveitar = (t) => {
    const v = velhos.find((x) => !usados.has(x.id) && x.txt === t);
    if (v) {
      usados.add(v.id);
      return v;
    }
    return null;
  };
  const mk = (t) => {
    const v = reaproveitar(t);
    return { id: v ? v.id : uid(), txt: t.slice(0, 120), filhos: [], cor: v ? v.cor : undefined };
  };
  const raiz = mk(linhas[0].trim());
  const pilha = [{ no: raiz, nivel: -1 }];
  linhas.slice(1).forEach((l) => {
    const nivel = Math.floor(l.match(/^ */)[0].length / 2);
    const no = mk(l.trim());
    while (pilha.length > 1 && pilha[pilha.length - 1].nivel >= nivel) pilha.pop();
    pilha[pilha.length - 1].no.filhos.push(no);
    pilha.push({ no, nivel });
  });
  const limpar = (n) => {
    if (!n.cor) delete n.cor;
    n.filhos.forEach(limpar);
  };
  limpar(raiz);
  return raiz;
}
// acha uma ideia (e o pai dela) pelo id
function acharNo(raiz, id, pai) {
  if (raiz.id === id) return { no: raiz, pai: pai || null };
  for (const f of raiz.filhos || []) {
    const r = acharNo(f, id, raiz);
    if (r) return r;
  }
  return null;
}
// HTML do bloco de mapa mental: barra, lista e desenho
function mapaHTML(b) {
  const lista = !!mapaUi[b.id + ':lista'];
  const grande = !mapaUi[b.id + ':caber'];
  let h =
    '<div class="mapa-barra"><div class="seg" style="width:150px"><button class="' +
    (lista ? '' : 'on') +
    '" data-c="mapa-ver" data-id="' +
    b.id +
    '" data-v="mapa">Mapa</button><button class="' +
    (lista ? 'on' : '') +
    '" data-c="mapa-ver" data-id="' +
    b.id +
    '" data-v="lista">Lista</button></div>' +
    (b.livre && !lista
      ? '<button class="btn peq claro" data-c="mapa-reorg" data-id="' +
        b.id +
        '">Reorganizar</button>'
      : '') +
    '<span style="flex:1"></span>' +
    (!lista
      ? '<button class="icon-btn" style="background:var(--bg)" data-c="mapa-grande" data-id="' +
        b.id +
        '" aria-label="' +
        (grande ? 'Ajustar à tela' : 'Ver no tamanho real') +
        '" title="' +
        (grande ? 'Ajustar à tela' : 'Tamanho real') +
        '">' +
        svg(
          grande
            ? '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>'
            : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
          18
        ) +
        '</button>'
      : '') +
    '<button class="icon-btn" style="background:var(--bg)" data-c="mapa-mais" data-id="' +
    b.id +
    '" aria-label="Mais opções do mapa">' +
    svg(
      '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
      18
    ) +
    '</button></div>';
  if (lista) {
    h +=
      '<div class="small muted">Uma ideia por linha. A primeira é o tema central. Use os botões para pôr uma linha dentro da outra.</div>' +
      '<textarea class="mapa-lista" data-mapa-lista="' +
      b.id +
      '" spellcheck="true" rows="' +
      Math.min(18, Math.max(6, mapaParaTexto(b.raiz).split('\n').length + 1)) +
      '">' +
      esc(mapaParaTexto(b.raiz)) +
      '</textarea>' +
      '<div class="row" style="gap:6px"><button class="btn peq claro" data-c="mapa-recuo" data-id="' +
      b.id +
      '" data-v="-1">← Voltar</button><button class="btn peq claro" data-c="mapa-recuo" data-id="' +
      b.id +
      '" data-v="1">Dentro →</button><span style="flex:1"></span>' +
      '<button class="btn peq" data-c="mapa-ver" data-id="' +
      b.id +
      '" data-v="mapa">Ver mapa</button></div>';
  } else {
    h +=
      '<div class="mapa-area' +
      (grande ? ' grande' : '') +
      '" data-mapa-area="' +
      b.id +
      '">' +
      svgMapa(b) +
      '</div>' +
      '<div class="tiny muted">Toque numa ideia para editar ou criar outra ligada a ela. Arraste para mudar de lugar.</div>';
  }
  return h;
}
// redesenha só o bloco do mapa
function trocarMapa(id) {
  const b = acharBloco(id);
  const el = $('[data-bloco="' + id + '"]');
  if (!b || !el) return;
  const menu = el.querySelector('.bloco-menu');
  el.innerHTML = '';
  if (menu) el.appendChild(menu);
  el.insertAdjacentHTML('beforeend', mapaHTML(b));
  centralizarMapas(el);
}
// rola os mapas grandes para mostrar o meio
function centralizarMapas(raiz) {
  (raiz || document).querySelectorAll('[data-mapa-area]').forEach((a) => {
    const b = acharBloco(a.dataset.mapaArea);
    const g = b && a.querySelector('[data-mno="' + b.raiz.id + '"]');
    if (!g) return;
    const r = g.getBoundingClientRect(),
      ra = a.getBoundingClientRect();
    a.scrollLeft += r.left + r.width / 2 - (ra.left + ra.width / 2);
    a.scrollTop += r.top + r.height / 2 - (ra.top + ra.height / 2);
  });
}
// janela para editar uma ideia (texto, cor, filho, irmão, apagar)
function modalNoMapa(bid, nid) {
  const b = acharBloco(bid);
  if (!b) return;
  const r = acharNo(b.raiz, nid);
  if (!r) return;
  const ehRaiz = !r.pai;
  abrirModal(
    topoJanela(ehRaiz ? 'Tema central' : 'Ideia') +
      '<label class="campo">Texto<input data-mno-txt value="' +
      esc(r.no.txt) +
      '" maxlength="120"></label>' +
      '<div class="campo">Cor' +
      (ehRaiz ? '' : ' (vale para os galhos que saem daqui)') +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
      MAPA_CORES.map(
        (c) =>
          '<button class="cor-bola' +
          (r.no.cor === c ? ' on' : '') +
          '" style="background:' +
          c +
          '" data-c="mno-cor" data-v="' +
          c +
          '" aria-label="Cor"></button>'
      ).join('') +
      '<button class="btn peq claro" data-c="mno-cor" data-v="">Automática</button></div></div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap">' +
      '<button class="btn claro" style="flex:1" data-c="mno-filho">+ Ideia ligada a esta</button>' +
      (ehRaiz
        ? ''
        : '<button class="btn claro" style="flex:1" data-c="mno-irmao">+ Ideia do lado</button>') +
      '</div>' +
      '<div class="row" style="gap:8px">' +
      (ehRaiz
        ? ''
        : '<button class="btn contorno" style="flex:1" data-c="mno-apagar">Apagar</button>') +
      '<button class="btn" style="flex:2" data-c="mno-ok">Salvar</button></div>'
  );
  mapaUi.edit = { bid, nid, cor: r.no.cor };
  setTimeout(() => {
    const i = $('[data-mno-txt]');
    if (i) {
      i.focus();
      i.select();
    }
  }, 60);
}
// guarda o que foi editado na janela da ideia
function salvarNo(acao) {
  const ed = mapaUi.edit;
  if (!ed) return;
  const b = acharBloco(ed.bid);
  if (!b) return;
  const r = acharNo(b.raiz, ed.nid);
  if (!r) return;
  const t = (($('[data-mno-txt]') || {}).value || '').trim();
  if (t) r.no.txt = t.slice(0, 120);
  if (ed.cor) r.no.cor = ed.cor;
  else delete r.no.cor;
  let novo = null;
  if (acao === 'filho') {
    novo = { id: uid(), txt: 'Nova ideia', filhos: [] };
    (r.no.filhos = r.no.filhos || []).push(novo);
  }
  if (acao === 'irmao' && r.pai) {
    novo = { id: uid(), txt: 'Nova ideia', filhos: [] };
    r.pai.filhos.splice(r.pai.filhos.indexOf(r.no) + 1, 0, novo);
  }
  if (acao === 'apagar' && r.pai) {
    r.pai.filhos.splice(r.pai.filhos.indexOf(r.no), 1);
  }
  mapaUi.edit = null;
  fecharModal();
  gravarPagina(editando);
  trocarMapa(b.id);
  if (novo) setTimeout(() => modalNoMapa(b.id, novo.id), 80);
}
// cria flashcards a partir do mapa (ideia -> ideias filhas)
function mapaParaFlashcards(b) {
  const cards = [];
  const andar = (no, caminho) => {
    const fs = no.filhos || [];
    if (fs.length)
      cards.push({
        f: (caminho.length ? caminho.slice(-1)[0] + ' › ' : '') + no.txt,
        v: fs.map((f) => '• ' + f.txt).join('\n')
      });
    fs.forEach((f) => andar(f, caminho.concat([no.txt])));
  };
  andar(b.raiz, []);
  return cards;
}
// transforma o mapa numa imagem PNG
async function mapaImagem(b) {
  const svgTxt = svgMapa(b, true);
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgTxt);
  const img = new Image();
  await new Promise((ok, erro) => {
    img.onload = ok;
    img.onerror = erro;
    img.src = url;
  });
  const esc2 = 2,
    cv = document.createElement('canvas');
  cv.width = img.width * esc2;
  cv.height = img.height * esc2;
  const ctx = cv.getContext('2d');
  ctx.scale(esc2, esc2);
  ctx.drawImage(img, 0, 0);
  const blob = await new Promise((ok) => cv.toBlob(ok, 'image/png'));
  const nome =
    'mapa-' +
    (b.raiz.txt || 'mental')
      .toLowerCase()
      .replace(/[^a-z0-9à-ú]+/gi, '-')
      .slice(0, 40) +
    '.png';
  const arq = new File([blob], nome, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [arq] })) {
    try {
      await navigator.share({ files: [arq], title: b.raiz.txt });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1000);
}
// arrastar nós (modo livre) e tocar para editar
let arrastoMapa = null;
document.addEventListener('pointerdown', (e) => {
  const g = e.target.closest && e.target.closest('[data-mno]');
  if (!g) return;
  const area = g.closest('[data-mapa-area]');
  if (!area) return;
  const svgEl = area.querySelector('svg');
  const ctm = svgEl.getScreenCTM();
  if (!ctm) return;
  arrastoMapa = {
    bid: area.dataset.mapaArea,
    nid: g.dataset.mno,
    x0: e.clientX,
    y0: e.clientY,
    mexeu: false,
    esc: 1 / ctm.a,
    g,
    id: e.pointerId
  };
});
document.addEventListener(
  'pointermove',
  (e) => {
    const a = arrastoMapa;
    if (!a || e.pointerId !== a.id) return;
    const dx = (e.clientX - a.x0) * a.esc,
      dy = (e.clientY - a.y0) * a.esc;
    if (!a.mexeu && Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 8) return;
    e.preventDefault();
    if (!a.mexeu) {
      a.mexeu = true;
      const b = acharBloco(a.bid);
      if (!b) {
        arrastoMapa = null;
        return;
      }
      if (!b.livre) {
        b.livre = true;
        b.pos = {};
        layoutMapa(Object.assign({}, b, { livre: false })).nos.forEach((n) => {
          b.pos[n.no.id] = [Math.round(n.x), Math.round(n.y)];
        });
      }
      const r = acharNo(b.raiz, a.nid);
      const ids = [];
      const junta = (n) => {
        ids.push(n.id);
        (n.filhos || []).forEach(junta);
      };
      if (r) junta(r.no);
      a.ids = ids;
      a.base = ids.map((id) => (b.pos[id] || [0, 0]).slice());
      a.b = b;
      try {
        a.g.ownerSVGElement.setPointerCapture(e.pointerId);
      } catch (er) {
        /* */
      }
    }
    a.ids.forEach((id, i) => {
      a.b.pos[id] = [Math.round(a.base[i][0] + dx), Math.round(a.base[i][1] + dy)];
    });
    const area = $('[data-mapa-area="' + a.bid + '"]');
    if (area) {
      area.innerHTML = svgMapa(a.b);
    }
  },
  { passive: false }
);
document.addEventListener('pointerup', (e) => {
  const a = arrastoMapa;
  if (!a || e.pointerId !== a.id) return;
  arrastoMapa = null;
  if (a.mexeu) {
    gravarPagina(editando);
    const ar = $('[data-mapa-area="' + a.bid + '"]');
    const sl = ar ? [ar.scrollLeft, ar.scrollTop] : null;
    trocarMapa(a.bid);
    const ar2 = $('[data-mapa-area="' + a.bid + '"]');
    if (ar2 && sl) {
      ar2.scrollLeft = sl[0];
      ar2.scrollTop = sl[1];
    }
    return;
  }
  modalNoMapa(a.bid, a.nid);
});
document.addEventListener('pointercancel', () => {
  arrastoMapa = null;
});
document.addEventListener(
  'touchstart',
  (e) => {
    if (e.target.closest && e.target.closest('[data-mapa-area] [data-mno]')) e.preventDefault();
  },
  { passive: false }
);
document.addEventListener('keydown', (e) => {
  const t = e.target.closest && e.target.closest('[data-mapa-lista]');
  if (!t) return;
  if (e.key === 'Tab') {
    e.preventDefault();
    acoesCaderno['mapa-recuo']({
      dataset: { id: t.dataset.mapaLista, v: e.shiftKey ? '-1' : '1' }
    });
  } else if (e.key === 'Enter' && !e.shiftKey) {
    const v = t.value,
      ini = v.lastIndexOf('\n', t.selectionStart - 1) + 1,
      rec = (v.slice(ini).match(/^ */) || [''])[0];
    const nivel = ini === 0 ? '  ' : rec;
    e.preventDefault();
    document.execCommand('insertText', false, '\n' + nivel);
  }
});

// ações dos botões desta parte
Object.assign(acoesCaderno, {
  'mapa-ver': (el) => {
    mapaUi[el.dataset.id + ':lista'] = el.dataset.v === 'lista';
    trocarMapa(el.dataset.id);
    if (el.dataset.v === 'lista')
      setTimeout(() => {
        const t = $('[data-mapa-lista="' + el.dataset.id + '"]');
        if (t) t.focus();
      }, 40);
  },
  'mapa-grande': (el) => {
    mapaUi[el.dataset.id + ':caber'] = !mapaUi[el.dataset.id + ':caber'];
    trocarMapa(el.dataset.id);
  },
  'mapa-reorg': (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    b.livre = false;
    b.pos = {};
    gravarPagina(editando);
    trocarMapa(b.id);
    toast('Mapa reorganizado');
  },
  'mapa-mais': (el) => {
    const id = el.dataset.id;
    abrirModal(
      topoJanela('Mapa mental') +
        '<button class="btn bloco claro" data-c="mapa-flash" data-id="' +
        id +
        '">' +
        svg(IC.flash, 18) +
        'Virar flashcards</button>' +
        '<div class="tiny muted" style="margin-top:-6px">Cada ideia com galhos vira um cartão: a ideia na frente, os galhos no verso.</div>' +
        '<button class="btn bloco claro" data-c="mapa-img" data-id="' +
        id +
        '">' +
        svg(
          '<rect x="3" y="5" width="18" height="14" rx="2"/>' +
            '<circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/>',
          18
        ) +
        'Salvar como imagem</button>' +
        (acharBloco(id) && acharBloco(id).livre
          ? '<button class="btn bloco claro" data-c="mapa-reorg" data-id="' +
            id +
            '">Reorganizar sozinho</button>'
          : '')
    );
  },
  'mapa-flash': (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    const cards = mapaParaFlashcards(b);
    if (!cards.length) {
      toast('Crie ideias ligadas ao tema primeiro');
      return;
    }
    const p = editando;
    lerTextosAbertos();
    const i = p.blocos.indexOf(b);
    p.blocos.splice(i + 1, 0, { id: uid(), t: 'flashcards', cards });
    gravarPagina(p);
    fecharModal();
    rerenderPagina();
    toast(
      cards.length +
        (cards.length === 1 ? ' flashcard criado' : ' flashcards criados') +
        ' logo abaixo do mapa'
    );
  },
  'mapa-img': async (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    fecharModal();
    try {
      await mapaImagem(b);
    } catch (e) {
      toast('Não deu para criar a imagem');
    }
  },
  'mapa-recuo': (el) => {
    const t = $('[data-mapa-lista="' + el.dataset.id + '"]');
    if (!t) return;
    const v = t.value,
      ini = v.lastIndexOf('\n', t.selectionStart - 1) + 1;
    let fimSel = v.indexOf('\n', Math.max(t.selectionEnd, t.selectionStart));
    if (fimSel < 0) fimSel = v.length;
    const linhas = v.slice(ini, fimSel).split('\n');
    const novas = linhas.map((l) => (el.dataset.v === '1' ? '  ' + l : l.replace(/^ {1,2}/, '')));
    const novo = novas.join('\n');
    t.value = v.slice(0, ini) + novo + v.slice(fimSel);
    t.focus();
    t.setSelectionRange(ini, ini + novo.length);
    t.dispatchEvent(new Event('input', { bubbles: true }));
  },
  'mno-cor': (el) => {
    if (!mapaUi.edit) return;
    mapaUi.edit.cor = el.dataset.v || '';
    $$('.cor-bola').forEach((x) => x.classList.toggle('on', x === el));
  },
  'mno-ok': () => salvarNo(''),
  'mno-filho': () => salvarNo('filho'),
  'mno-irmao': () => salvarNo('irmao'),
  'mno-apagar': async () => {
    salvarNo('apagar');
  }
});
