'use strict';
// =====================================================================
// cadernos/texto-seguro.js: Cadernos: limpa o HTML dos blocos de texto (só deixa passar o que é
// seguro) e cuida das cores, para o texto ficar legível no modo claro, no escuro e no PDF.
// =====================================================================

// HTML seguro para os blocos de texto
const PERMITIDAS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'STRIKE',
  'DEL',
  'H2',
  'H3',
  'BLOCKQUOTE',
  'UL',
  'OL',
  'LI',
  'BR',
  'P',
  'DIV',
  'MARK',
  'SPAN',
  'FONT',
  'CODE',
  'HR'
]);
// ---------- contraste das cores do texto (1.8.3) ----------
// texto colado de sites no modo escuro vem com letra clara (some no papel branco) ou com fundo escuro
const rgbDe = (c) => {
  const s = String(c || '').trim();
  const m = s.match(/^rgba?\(\s*(\d+)\D+(\d+)\D+(\d+)(?:\D+([\d.]+))?/i);
  if (m) return [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]];
  const h = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (h) {
    const x = h[1].length === 3 ? h[1].replace(/./g, '$&$&') : h[1];
    return [
      parseInt(x.slice(0, 2), 16),
      parseInt(x.slice(2, 4), 16),
      parseInt(x.slice(4, 6), 16),
      1
    ];
  }
  return null;
};
// quanto uma cor é clara (de 0 a 1)
const luz = (c) => {
  const f = (v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
};
// contraste entre duas cores (4.5 ou mais é bom para ler)
const contraste = (a, b) => {
  const x = luz(a),
    y = luz(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
// escurece (ou clareia, se o fundo for escuro) a cor, mantendo o tom, até ficar legível
function corLegivel(cor, fundo) {
  let c = cor.slice(0, 3);
  if (contraste(c, fundo) >= 4.5) return null;
  const escurecer = luz(fundo) > 0.18;
  for (let i = 0; i < 30 && contraste(c, fundo) < 4.5; i++)
    c = c.map((v) => (escurecer ? Math.round(v * 0.85) : Math.round(v + (255 - v) * 0.2)));
  return 'rgb(' + c.join(', ') + ')';
}
// usado no PDF: o papel é branco, então toda letra clara demais fica mais escura
function ajustarContraste(raiz) {
  raiz.querySelectorAll('.ex-txt [style]').forEach((n) => {
    const cor = rgbDe(n.style.color);
    if (!cor) return;
    let fundo = [255, 255, 255];
    for (let p = n; p && p !== raiz; p = p.parentElement) {
      const f = p.style && rgbDe(p.style.backgroundColor);
      if (f && f[3] > 0.5) {
        fundo = f;
        break;
      }
    }
    const nova = corLegivel(cor, fundo);
    if (nova) n.style.color = nova;
  });
}
// na tela: cor legível no tema atual, sem mudar o que fica guardado. A cor ajustada vai na variável --cl,
// que o limparHTML não guarda (ele só copia color e background-color), e o style.css usa no lugar da original.
function ajustarCoresTela(so) {
  (so ? [so] : $$('[data-txt]')).forEach((ed) => {
    const fb = rgbDe(getComputedStyle(ed.closest('.blk') || ed).backgroundColor);
    const fundoBloco =
      fb && fb[3] > 0.5
        ? fb
        : document.documentElement.getAttribute('data-tema-atual') === 'escuro'
          ? [29, 26, 51, 1]
          : [255, 255, 255, 1];
    ed.querySelectorAll('[style]').forEach((n) => {
      n.style.removeProperty('--cl');
      const cor = rgbDe(n.style.color);
      if (!cor) return;
      let fundo = fundoBloco;
      for (let p = n; p && p !== ed; p = p.parentElement) {
        const f = rgbDe(p.style.backgroundColor);
        if (f && f[3] > 0.5) {
          fundo = f;
          break;
        }
      }
      const nova = corLegivel(cor, fundo);
      if (nova) n.style.setProperty('--cl', nova);
    });
  });
}
// trocou o tema (claro/escuro): refaz
new MutationObserver(() => ajustarCoresTela()).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['data-tema-atual']
});
const CLASSES_TG = new Set(['tg', 'fechado', 'tg-t', 'tg-c', 'g1', 'g2']);
// colado (1.8.3): limpa o que vem de outro site, deixando negrito, itálico, listas e títulos, mas sem as cores de lá
function htmlColado(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  // código (<pre>): cada linha vira uma linha do texto, sem perder os espaços do começo
  tpl.content.querySelectorAll('pre').forEach((pre) => {
    const frag = document.createDocumentFragment();
    pre.textContent
      .replace(/\n$/, '')
      .split('\n')
      .forEach((l) => {
        const d = document.createElement('div');
        d.textContent = l.replace(/^ +/, (s) => ' '.repeat(s.length)).replace(/\t/g, '    ') || '';
        if (!d.textContent) d.innerHTML = '<br>';
        frag.appendChild(d);
      });
    pre.replaceWith(frag);
  });
  // títulos de fora viram os do app (H1 → título grande; os outros → subtítulo)
  tpl.content.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((h) => {
    const novo = document.createElement(h.tagName === 'H1' ? 'h2' : 'h3');
    while (h.firstChild) novo.appendChild(h.firstChild);
    h.replaceWith(novo);
  });
  // o Google Docs embrulha tudo num <b> que não é negrito
  tpl.content.querySelectorAll('b, strong').forEach((b) => {
    if (/^(normal|400)$/.test(b.style.fontWeight)) {
      while (b.firstChild) b.before(b.firstChild);
      b.remove();
    }
  });
  return limparHTML(tpl.innerHTML, true);
}
// conserta listas quebradas pelo navegador (1.8.4): título que engoliu a lista e item vazio só com sub-itens
function arrumarListas(raiz) {
  const sohListas = (el) => {
    const f = Array.from(el.childNodes).filter(
      (n) => !(n.nodeType === 3 && !n.textContent.trim()) && n.nodeName !== 'BR'
    );
    return f.length && f.every((n) => n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName)) ? f : null;
  };
  // <h3><ul><li>X</li></ul></h3>  →  <ul><li><h3>X</h3></li></ul>
  raiz.querySelectorAll('h2, h3').forEach((h) => {
    const f = sohListas(h);
    if (!f || f.length !== 1) return;
    const lista = f[0];
    Array.from(lista.children).forEach((li) => {
      const t = document.createElement(h.tagName);
      Array.from(li.childNodes)
        .filter((n) => !(n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName)))
        .forEach((n) => t.appendChild(n));
      li.prepend(t);
    });
    h.replaceWith(lista);
  });
  // <li> que só tem sub-lista  →  a sub-lista vai para o item de cima
  raiz.querySelectorAll('li').forEach((li) => {
    const f = sohListas(li);
    if (!f) return;
    const lista = li.parentElement;
    let alvo = li.previousElementSibling;
    if (
      !alvo &&
      lista &&
      lista.previousElementSibling &&
      lista.previousElementSibling.tagName === lista.tagName
    )
      alvo = lista.previousElementSibling.lastElementChild;
    if (!alvo || alvo.tagName !== 'LI') return;
    f.forEach((s) => alvo.appendChild(s));
    li.remove();
    if (lista && !lista.children.length) lista.remove();
  });
  // 1.12.1: listas vazias (sem itens) saem; e sub-lista no começo do item, antes do texto,
  // vai para o fim dele (<li><ul>…</ul>Texto</li>  →  <li>Texto<ul>…</ul></li>)
  raiz.querySelectorAll('ul, ol').forEach((l) => {
    if (!l.querySelector('li')) l.remove();
  });
  raiz.querySelectorAll('li').forEach((li) => {
    const nos = Array.from(li.childNodes).filter(
      (n) => !(n.nodeType === 3 && !n.textContent.trim()) && n.nodeName !== 'BR'
    );
    const ehLista = (n) => n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName);
    const i = nos.findIndex((n) => !ehLista(n));
    if (i <= 0) return; // começa com texto, ou só tem listas
    // as listas do começo vão logo depois do texto (antes das sub-listas que já estavam no fim)
    const ultimoTexto = nos.filter((n) => !ehLista(n)).pop();
    ultimoTexto.after(...nos.slice(0, i));
  });
}
// deixa no HTML só as etiquetas e estilos permitidos (o resto sai)
function limparHTML(html, semCores) {
  const tpl = document.createElement('template');
  tpl.innerHTML = String(html || '');
  const corOk = (v) => {
    v = String(v || '').trim();
    return /^(#[0-9a-f]{3,8}|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+\s*)?\))$/i.test(v) &&
      !/^rgba\([^)]*,\s*0\s*\)$/i.test(v)
      ? v
      : '';
  };
  const andar = (no) => {
    Array.from(no.childNodes).forEach((n) => {
      if (n.nodeType === 1) {
        if (!PERMITIDAS.has(n.tagName)) {
          if (/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|svg|SVG)$/.test(n.tagName)) {
            n.remove();
            return;
          }
          const frag = document.createDocumentFragment();
          while (n.firstChild) frag.appendChild(n.firstChild);
          n.replaceWith(frag);
          andar(no);
          return;
        }
        const st = n.style || {};
        const cor = semCores
          ? ''
          : corOk(n.tagName === 'FONT' ? n.getAttribute('color') : st.color);
        const fundo = semCores ? '' : corOk(st.backgroundColor);
        const riscado = /line-through/i.test(st.textDecoration || st.textDecorationLine || '');
        // lista suspensa (1.8.3): só estas classes passam
        const classes =
          n.tagName === 'DIV' ? Array.from(n.classList).filter((c) => CLASSES_TG.has(c)) : [];
        Array.from(n.attributes).forEach((a) => n.removeAttribute(a.name));
        if (classes.length) n.className = classes.join(' ');
        let tag =
          n.tagName === 'FONT'
            ? 'SPAN'
            : n.tagName === 'STRIKE' || n.tagName === 'DEL' || (riscado && n.tagName === 'SPAN')
              ? 'S'
              : n.tagName;
        if (fundo && (tag === 'SPAN' || tag === 'MARK')) tag = 'MARK';
        if (semCores && tag === 'MARK') tag = 'SPAN';
        let el = n;
        if (tag !== n.tagName) {
          el = document.createElement(tag);
          while (n.firstChild) el.appendChild(n.firstChild);
          n.replaceWith(el);
        }
        if (cor && cor.replace(/\s/g, '').toLowerCase() !== 'rgb(30,27,58)') el.style.color = cor;
        if (tag === 'MARK' && fundo) {
          el.style.backgroundColor = fundo;
          // fundo escuro sem cor própria: letra branca (senão some)
          const f = rgbDe(fundo);
          if (!el.style.color && f && luz(f) < 0.18) el.style.color = '#FFFFFF';
        }
        andar(el);
      } else if (n.nodeType !== 3) n.remove();
    });
  };
  andar(tpl.content);
  arrumarListas(tpl.content);
  return tpl.innerHTML;
}
