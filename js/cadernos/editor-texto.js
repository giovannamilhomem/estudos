'use strict';
// =====================================================================
// cadernos/editor-texto.js: Cadernos: o editor dos blocos de texto. Barra de formatação
// (negrito, títulos, listas, cores), recuo das listas, lista suspensa, colar, atalhos de
// digitação no começo da linha ("# ", "- ", "1. ", "--- ") e virar bloco de código.
// =====================================================================

// ---------- texto (1.8.3): texto normal, recuo das listas e lista suspensa ----------
const faixaTxt = () => {
  const s = window.getSelection();
  return s && s.rangeCount ? s.getRangeAt(0) : null;
};
// lembra onde está a seleção do texto
const guardarSel = () => {
  const r = faixaTxt();
  return r ? [r.startContainer, r.startOffset, r.endContainer, r.endOffset] : null;
};
// volta a seleção que foi lembrada
function voltarSel(g) {
  if (!g) return;
  try {
    const r = document.createRange();
    r.setStart(g[0], g[1]);
    r.setEnd(g[2], g[3]);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
  } catch (er) {
    /* */
  }
}
// põe o cursor no começo (ou no fim) de um elemento
function cursorEm(el, noFim) {
  const r = document.createRange();
  r.selectNodeContents(el);
  r.collapse(!noFim);
  const s = window.getSelection();
  s.removeAllRanges();
  s.addRange(r);
}
// elemento onde o cursor está
const noCursor = () => {
  const r = faixaTxt();
  if (!r) return null;
  const n = r.startContainer;
  return n.nodeType === 1 ? n : n.parentElement;
};
// o elemento é uma "linha" do texto (parágrafo, título, lista...)?
const ehBlocoTxt = (n) =>
  n && n.nodeType === 1 && /^(DIV|P|H2|H3|BLOCKQUOTE|UL|OL|LI)$/.test(n.tagName);
// uma linha vazia nova
const linhaVazia = () => {
  const d = document.createElement('div');
  d.innerHTML = '<br>';
  return d;
};
// guarda o texto do bloco e grava a página daqui a pouco
function salvarTxt(ed) {
  const b = acharBloco(ed.dataset.txt);
  if (b) {
    b.html = limparHTML(ed.innerHTML);
    gravarDepois(editando);
  }
}
// a "linha" onde está o cursor, como filho direto de cont (o editor ou o conteúdo de uma lista suspensa)
function linhaEm(cont) {
  const r = faixaTxt();
  if (!r) return null;
  let n = r.startContainer;
  if (n === cont) n = cont.childNodes[r.startOffset] || cont.childNodes[r.startOffset - 1] || null;
  while (n && n.parentNode !== cont) n = n.parentNode;
  return n;
}
// junta o texto solto (sem linha própria) em linhas <div>, para o Enter não duplicar a caixa de fora
function envolverSoltos(cont) {
  const g = guardarSel();
  let grupo = null;
  Array.from(cont.childNodes).forEach((n) => {
    if (ehBlocoTxt(n)) {
      grupo = null;
      return;
    }
    if (!grupo) {
      grupo = document.createElement('div');
      cont.insertBefore(grupo, n);
    }
    grupo.appendChild(n);
    if (n.nodeName === 'BR') grupo = null;
  });
  voltarSel(g);
}

// aumenta ou diminui o recuo do item da lista
function recuoLista(mais) {
  const no = noCursor(),
    ed = no && no.closest('[data-txt]');
  if (!ed) return;
  const li = no.closest('li');
  if (!li || !ed.contains(li)) {
    toast('O recuo funciona nas listas com marcadores ou números');
    return;
  }
  const g = guardarSel(),
    lista = li.parentElement;
  if (mais) {
    const ant = li.previousElementSibling;
    if (!ant || ant.tagName !== 'LI') {
      toast('O primeiro item da lista não tem onde entrar');
      return;
    }
    // 1.12.1: só usa a sub-lista que já fica no FIM do item de cima (depois do texto). Uma lista
    // vazia esquecida no começo do item fazia o subtópico novo aparecer em cima do texto.
    ant.querySelectorAll(':scope > ul:empty, :scope > ol:empty').forEach((x) => x.remove());
    const ultimo = Array.from(ant.childNodes)
      .filter((n) => !(n.nodeType === 3 && !n.textContent.trim()) && n.nodeName !== 'BR')
      .pop();
    let sub = ultimo && ultimo.nodeType === 1 && /^(UL|OL)$/.test(ultimo.tagName) ? ultimo : null;
    if (!sub) {
      sub = document.createElement(lista.tagName);
      ant.appendChild(sub);
    }
    sub.appendChild(li);
  } else {
    const pai = lista.parentElement;
    if (pai && pai.tagName === 'LI' && ed.contains(pai)) {
      // os itens de baixo continuam embaixo deste, como filhos
      const resto = [];
      for (let n = li.nextElementSibling; n; n = n.nextElementSibling) resto.push(n);
      if (resto.length) {
        let sub = li.lastElementChild;
        if (!sub || !/^(UL|OL)$/.test(sub.tagName)) {
          sub = document.createElement(lista.tagName);
          li.appendChild(sub);
        }
        resto.forEach((n) => sub.appendChild(n));
      }
      pai.after(li);
      if (!lista.children.length) lista.remove();
    } else {
      // já está na margem: sai da lista e vira texto normal
      voltarSel(g);
      document.execCommand(lista.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
      return;
    }
  }
  voltarSel(g);
}

// cria uma lista suspensa (título que abre e fecha)
function criarToggle() {
  const no = noCursor(),
    ed = no && no.closest('[data-txt]');
  if (!ed) return;
  if (no.closest('.tg-t')) return;
  const cont = no.closest('.tg-c, [data-txt]');
  const tg = document.createElement('div');
  tg.className = 'tg';
  const t = document.createElement('div');
  t.className = 'tg-t';
  const c = document.createElement('div');
  c.className = 'tg-c';
  c.appendChild(linhaVazia());
  tg.append(t, c);
  let linha = linhaEm(cont);
  // usa a linha mais de dentro (uma <div> sem outras linhas dentro), e não a caixa de fora inteira
  const interna = no.closest('div, p, h2, h3');
  if (
    interna &&
    interna !== cont &&
    cont.contains(interna) &&
    !interna.className &&
    !Array.from(interna.children).some(ehBlocoTxt)
  )
    linha = interna;
  if (!linha) cont.appendChild(tg);
  else if (linha.nodeType === 1 && /^(DIV|P|H2|H3)$/.test(linha.tagName) && !linha.className) {
    // a linha vira o título da lista suspensa
    if (linha.tagName === 'H2') t.classList.add('g1');
    else if (linha.tagName === 'H3') t.classList.add('g2');
    while (linha.firstChild) t.appendChild(linha.firstChild);
    linha.replaceWith(tg);
  } else if (ehBlocoTxt(linha) || (linha.classList && linha.classList.contains('tg')))
    linha.after(tg);
  else {
    // texto solto: pega o pedaço da linha (até a quebra) e usa como título
    let ini = linha,
      fim = linha;
    while (
      ini.previousSibling &&
      !ehBlocoTxt(ini.previousSibling) &&
      ini.previousSibling.nodeName !== 'BR'
    )
      ini = ini.previousSibling;
    while (fim.nodeName !== 'BR' && fim.nextSibling && !ehBlocoTxt(fim.nextSibling))
      fim = fim.nextSibling;
    cont.insertBefore(tg, ini);
    for (let n = ini, prox; n; n = prox) {
      prox = n === fim ? null : n.nextSibling;
      if (n.nodeName === 'BR') n.remove();
      else t.appendChild(n);
    }
  }
  if (!t.textContent && !t.querySelector('img')) t.innerHTML = '<br>';
  cursorEm(t, true);
}

// virar bloco de código (1.8.3): as linhas selecionadas (ou a linha do cursor) saem do texto e viram um bloco de código.
// O texto de antes fica neste bloco; o de depois vai para um bloco de texto novo, embaixo do código.
function textoComLinhas(raiz) {
  let s = '';
  const andar = (n) => {
    if (n.nodeType === 3) {
      s += n.textContent.replace(/ /g, ' ');
      return;
    }
    if (n.nodeType !== 1 && n.nodeType !== 11) return;
    if (n.nodeName === 'BR') {
      s += '\n';
      return;
    }
    const bloco = n.nodeType === 1 && /^(DIV|P|H2|H3|LI|BLOCKQUOTE|UL|OL|HR)$/.test(n.tagName);
    if (bloco && s && !s.endsWith('\n')) s += '\n';
    Array.from(n.childNodes).forEach(andar);
    if (bloco && s && !s.endsWith('\n')) s += '\n';
  };
  andar(raiz);
  return s.replace(/\n+$/, '');
}
// adivinha a linguagem de um código colado
function adivinharLang(c) {
  if (/^\s*</.test(c) && /<\/?[a-z][\w-]*[\s>/]/i.test(c)) return 'xml';
  if (/^\s*[{[]/.test(c) && /"\s*:/.test(c)) return 'json';
  if (/(^|\n)\s*(def |class \w+:|import \w|from \w+ import|elif |print\()/.test(c)) return 'python';
  if (
    /\b(SELECT|INSERT|UPDATE|DELETE|CREATE TABLE)\b/i.test(c) &&
    /\b(FROM|INTO|SET|TABLE|WHERE)\b/i.test(c)
  )
    return 'sql';
  if (/#include|std::|cout\s*<</.test(c)) return 'cpp';
  if (/public\s+(static\s+)?(class|void)|System\.out/.test(c)) return 'java';
  if (/\b(const|let|var|function)\s|=>|document\.|console\./.test(c)) return 'javascript';
  if (/[\w\-.#:\]]+\s*\{[^}]*:[^}]*\}/.test(c)) return 'css';
  if (/(^|\n)\s*(\$ |npm |git |cd |ls\b|pip |python )/.test(c)) return 'bash';
  return 'plaintext';
}
// transforma o texto selecionado num bloco de código
function virarCodigo() {
  const no = noCursor(),
    ed = no && no.closest('[data-txt]');
  if (!ed || !editando) return;
  const b = acharBloco(ed.dataset.txt);
  if (!b) return;
  envolverSoltos(ed);
  const r = faixaTxt();
  if (!r) return;
  // pega as linhas inteiras do começo ao fim da seleção
  const linhaDe = (n) => {
    const x = (n.nodeType === 1 ? n : n.parentElement).closest('div, p, h2, h3, li, blockquote');
    return x && x !== ed && ed.contains(x) && !x.matches('.tg, .tg-c') ? x : null;
  };
  const a = linhaDe(r.startContainer),
    z = linhaDe(r.endContainer);
  const sel = document.createRange();
  if (a) sel.setStartBefore(a);
  else sel.setStart(r.startContainer, r.startOffset);
  if (z) sel.setEndAfter(z);
  else sel.setEnd(r.endContainer, r.endOffset);
  const codigo = textoComLinhas(sel.cloneContents());
  if (!codigo.trim()) {
    toast('Ponha o cursor na linha do código (ou selecione as linhas) antes');
    return;
  }
  const antes = document.createRange();
  antes.setStart(ed, 0);
  antes.setEnd(sel.startContainer, sel.startOffset);
  const depois = document.createRange();
  depois.setStart(sel.endContainer, sel.endOffset);
  depois.setEnd(ed, ed.childNodes.length);
  const htmlDe = (rg) => {
    const d = document.createElement('div');
    d.appendChild(rg.cloneContents());
    return d.textContent.trim() || d.querySelector('img, hr') ? limparHTML(d.innerHTML) : '';
  };
  const hA = htmlDe(antes),
    hD = htmlDe(depois);
  const p = editando,
    i = p.blocos.indexOf(b);
  const cod = { id: uid(), t: 'codigo', lang: adivinharLang(codigo), codigo };
  const novos = [cod];
  if (hD) novos.push({ id: uid(), t: 'texto', html: hD });
  if (hA) {
    b.html = hA;
    ed.innerHTML = hA;
    p.blocos.splice(i + 1, 0, ...novos);
  } else {
    ed.removeAttribute('data-txt');
    p.blocos.splice(i, 1, ...novos);
  } // o texto todo virou código
  uiCaderno.blocoAtual = cod.id;
  gravarPagina(p);
  rerenderPagina();
  toast('Virou bloco de código. Troque a linguagem no topo do bloco, se precisar.');
}

// linha divisória (1.8.3): entra abaixo da linha do cursor (ou no lugar dela, se estiver vazia)
function inserirDivisor() {
  const no = noCursor(),
    ed = no && no.closest('[data-txt]');
  if (!ed) return;
  const t = no.closest('.tg-t');
  const cont = t ? t.parentElement.parentElement : no.closest('.tg-c, [data-txt]');
  if (!t) envolverSoltos(cont);
  let linha = t ? t.parentElement : linhaEm(cont);
  const hr = document.createElement('hr');
  if (!linha) {
    const v = linhaVazia();
    cont.append(hr, v);
    cursorEm(v, false);
    return;
  }
  if (
    linha.nodeType === 1 &&
    linha.tagName === 'DIV' &&
    !linha.className &&
    !linha.textContent.trim() &&
    !linha.querySelector('img, hr')
  ) {
    linha.before(hr);
    cursorEm(linha, false);
    return;
  }
  const v = linhaVazia();
  linha.after(hr, v);
  cursorEm(v, false);
}

// tira a lista suspensa: o título vira uma linha e o conteúdo fica embaixo
function desfazerToggle(tg) {
  const t = tg.querySelector(':scope > .tg-t'),
    c = tg.querySelector(':scope > .tg-c');
  const linha = document.createElement(
    t && t.classList.contains('g1') ? 'h2' : t && t.classList.contains('g2') ? 'h3' : 'div'
  );
  if (t) while (t.firstChild) linha.appendChild(t.firstChild);
  if (!linha.firstChild) linha.innerHTML = '<br>';
  const frag = document.createDocumentFragment();
  frag.appendChild(linha);
  if (c)
    Array.from(c.childNodes).forEach((n) => {
      if (!(
        n.nodeType === 1 &&
        n.tagName === 'DIV' &&
        !n.textContent.trim() &&
        !n.querySelector('img')
      ))
        frag.appendChild(n);
    });
  tg.replaceWith(frag);
  cursorEm(linha, false);
}

// lembra o cursor contando letras desde o começo do texto (sobrevive quando a linha vira lista ou título)
function posTexto(ed) {
  const r = faixaTxt();
  if (!r || !r.collapsed || !ed.contains(r.startContainer)) return null;
  const a = document.createRange();
  a.selectNodeContents(ed);
  a.setEnd(r.startContainer, r.startOffset);
  return a.toString().length;
}
// põe o cursor numa posição (contada em letras) do texto
function irParaPos(ed, n) {
  if (n == null) return;
  const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
  let t,
    ult = null;
  while ((t = w.nextNode())) {
    ult = t;
    if (n <= t.length) {
      const r = document.createRange();
      r.setStart(t, n);
      r.collapse(true);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
      return;
    }
    n -= t.length;
  }
  if (ult) {
    const r = document.createRange();
    r.setStart(ult, ult.length);
    r.collapse(true);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
  }
}
// aplica um botão da barra de texto (negrito, título, lista...)
function formatarTexto(cmd, f) {
  const no0 = noCursor(),
    ed0 = no0 && no0.closest('[data-txt]');
  if (ed0 && /^(h2|h3|quote|normal|insertUnorderedList|insertOrderedList)$/.test(cmd)) {
    const p = posTexto(ed0);
    formatarTexto2(cmd, f);
    if (p != null) irParaPos(ed0, p);
    return;
  }
  formatarTexto2(cmd, f);
}
// parte da formatação feita à mão (títulos em listas, recuo, lista suspensa)
function formatarTexto2(cmd, f) {
  const no = noCursor();
  const ed = no && no.closest('[data-txt]');
  const titulo = ed && no.closest('.tg-t');
  if (cmd === 'recuo-mais' || cmd === 'recuo-menos') {
    recuoLista(cmd === 'recuo-mais');
    return;
  }
  if (cmd === 'toggle') {
    if (titulo) desfazerToggle(titulo.parentElement);
    else criarToggle();
    return;
  }
  if (cmd === 'divisor') {
    inserirDivisor();
    return;
  }
  if (cmd === 'virar-codigo') {
    virarCodigo();
    return;
  }
  if (titulo && /^(h2|h3|normal)$/.test(cmd)) {
    // no título da lista suspensa, H1 e H2 só mudam o tamanho
    const k = cmd === 'h2' ? 'g1' : cmd === 'h3' ? 'g2' : null;
    if (!k) {
      if (titulo.classList.contains('g1') || titulo.classList.contains('g2'))
        titulo.classList.remove('g1', 'g2');
      else desfazerToggle(titulo.parentElement);
      return;
    }
    const tinha = titulo.classList.contains(k);
    titulo.classList.remove('g1', 'g2');
    if (!tinha) titulo.classList.add(k);
    return;
  }
  if (titulo && /^(quote|insertUnorderedList|insertOrderedList)$/.test(cmd)) return;
  // item de lista: H1/H2 vão dentro do item, sem quebrar a lista (o navegador quebraria)
  const liT = no && ed && no.closest('li');
  if (liT && ed.contains(liT) && /^(h2|h3|normal)$/.test(cmd)) {
    const ja = Array.from(liT.children).find((c) => /^H[23]$/.test(c.tagName));
    if (cmd === 'normal' && !ja) {
      const l = liT.parentElement;
      document.execCommand(l.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
      return;
    }
    const g = guardarSel();
    if (ja) {
      const tira = () => {
        while (ja.firstChild) ja.before(ja.firstChild);
        ja.remove();
      };
      if (cmd === 'normal' || ja.tagName.toLowerCase() === cmd) tira();
      else {
        const n = document.createElement(cmd);
        while (ja.firstChild) n.appendChild(ja.firstChild);
        ja.replaceWith(n);
      }
    } else {
      const h = document.createElement(cmd);
      Array.from(liT.childNodes)
        .filter((n) => !(n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName)))
        .forEach((n) => h.appendChild(n));
      if (!h.firstChild) h.innerHTML = '<br>';
      liT.prepend(h);
    }
    voltarSel(g);
    return;
  }
  if (cmd === 'normal') {
    const li = no && no.closest('li');
    if (li && ed && ed.contains(li)) {
      const l = li.parentElement;
      document.execCommand(l.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
      return;
    }
    if (/h[23]|blockquote/i.test(document.queryCommandValue('formatBlock') || ''))
      document.execCommand('formatBlock', false, 'div');
    return;
  }
  if (cmd === 'h3' || cmd === 'h2' || cmd === 'quote') {
    const tg = cmd === 'quote' ? 'blockquote' : cmd;
    const atual = document.queryCommandValue('formatBlock');
    document.execCommand('formatBlock', false, new RegExp(tg, 'i').test(atual) ? 'div' : tg);
  } else if (cmd === 'cor') {
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('foreColor', false, f.dataset.v || '#1E1B3A');
  } else if (cmd === 'fundo') {
    document.execCommand('styleWithCSS', false, true);
    document.execCommand('hiliteColor', false, f.dataset.v || 'transparent');
  } else if (cmd === 'mark') document.execCommand('hiliteColor', false, '#FFE066');
  else if (cmd === 'code') {
    const sel = String(window.getSelection() || '');
    document.execCommand('insertHTML', false, '<code>' + esc(sel || 'código') + '</code>&nbsp;');
  } else {
    document.execCommand('styleWithCSS', false, false);
    document.execCommand(cmd, false, null);
    if (cmd === 'insertUnorderedList' || cmd === 'insertOrderedList') tirarCaixaDaLista();
  }
}
// o Chrome às vezes cria a lista dentro de uma <div> que só tem ela: tira essa caixa extra
function tirarCaixaDaLista() {
  const no = noCursor(),
    li = no && no.closest('li');
  if (!li) return;
  const lista = li.closest('ul, ol'),
    pai = lista && lista.parentElement;
  if (!pai || pai.tagName !== 'DIV' || pai.className || pai.matches('[data-txt]')) return;
  if (
    Array.from(pai.childNodes).some(
      (n) => n !== lista && !(n.nodeType === 3 && !n.textContent.trim()) && n.nodeName !== 'BR'
    )
  )
    return;
  const g = guardarSel();
  pai.replaceWith(lista);
  voltarSel(g);
}

// setinha da lista suspensa: abre e fecha (sem mexer no cursor)
const naSeta = (e) => {
  const t = e.target.closest && e.target.closest('[data-txt] .tg-t');
  if (!t) return null;
  const p = e.touches ? e.touches[0] : e,
    r = t.getBoundingClientRect();
  return p.clientX - r.left < 24 && p.clientY - r.top < 30 ? t : null;
};
let setaTocada = 0;
// abre ou fecha a lista suspensa ao tocar na setinha
const abrirFecharSeta = (e) => {
  const t = naSeta(e);
  if (!t) return false;
  e.preventDefault();
  if (Date.now() - setaTocada < 400) return true; // o mesmo toque chega como touch e como pointer
  setaTocada = Date.now();
  t.parentElement.classList.toggle('fechado');
  salvarTxt(t.closest('[data-txt]'));
  return true;
};
document.addEventListener(
  'touchstart',
  (e) => {
    abrirFecharSeta(e);
  },
  { passive: false }
);
document.addEventListener('mousedown', (e) => {
  if (naSeta(e)) e.preventDefault();
});
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'touch') abrirFecharSeta(e);
});

// colar no texto: entra a formatação básica, sem as cores do site de onde veio
document.addEventListener('paste', (e) => {
  const ed = e.target.closest && e.target.closest('[data-txt]');
  if (!ed || !e.clipboardData) return;
  const html = e.clipboardData.getData('text/html');
  const txt = e.clipboardData.getData('text/plain');
  // 1.13: imagens coladas viram blocos Imagem logo depois deste bloco (o texto, se tiver,
  // fica aqui)
  const col = imagensColadas(e.clipboardData);
  const temImagem = col.arquivos.length || col.enderecos.length;
  if (!html && !txt && !temImagem) return;
  e.preventDefault();
  const limpo = html ? htmlColado(html) : '';
  const temTexto = html
    ? (new DOMParser().parseFromString(limpo, 'text/html').body.textContent || '').trim()
    : (txt || '').trim();
  if (temTexto) {
    if (html) document.execCommand('insertHTML', false, limpo);
    else document.execCommand('insertText', false, txt);
    salvarTxt(ed);
  }
  if (temImagem) {
    const bloco = ed.closest('[data-bloco]');
    colarImagens(col, bloco && bloco.dataset.bloco);
  }
});

// barra de texto (1.8.3): acende os botões do que está ligado onde o cursor está
function marcarBarra() {
  const bar = $('#pg-barra');
  if (!bar) return;
  const no = noCursor(),
    ed = no && no.closest('[data-txt]');
  const on = new Set();
  if (ed) {
    try {
      ['bold', 'italic', 'underline', 'strikeThrough'].forEach((c) => {
        if (document.queryCommandState(c)) on.add(c);
      });
    } catch (er) {
      /* */
    }
    const t = no.closest('.tg-t'),
      li = no.closest('li'),
      q = no.closest('blockquote'),
      h = no.closest('h2, h3');
    if (t) {
      on.add('toggle');
      if (t.classList.contains('g1')) on.add('h2');
      else if (t.classList.contains('g2')) on.add('h3');
    } else if (h && ed.contains(h)) on.add(h.tagName.toLowerCase());
    if (li && ed.contains(li))
      on.add(li.parentElement.tagName === 'OL' ? 'insertOrderedList' : 'insertUnorderedList');
    if (q && ed.contains(q)) on.add('quote');
    if (
      !on.has('h2') &&
      !on.has('h3') &&
      !on.has('toggle') &&
      !(li && ed.contains(li)) &&
      !(q && ed.contains(q))
    )
      on.add('normal');
    if (no.closest('code')) on.add('code');
    if (on.has('h2') || on.has('h3')) on.delete('bold'); // título já é negrito de nascença
  }
  bar.querySelectorAll('[data-fmt]').forEach((b) => {
    const f = b.dataset.fmt;
    if (f === 'painel' || f === 'cor' || f === 'fundo') return; // esses já usam o "on" para o painel aberto
    const liga = on.has(f);
    b.classList.toggle('on', liga);
    if (!/^(recuo-|removeFormat)/.test(f)) b.setAttribute('aria-pressed', liga ? 'true' : 'false');
  });
}
let marcarPend = 0;
document.addEventListener('selectionchange', () => {
  cancelAnimationFrame(marcarPend);
  marcarPend = requestAnimationFrame(marcarBarra);
});

// atalhos de digitação (1.8.3), como no Notion: no começo da linha, o sinal + espaço muda a linha
const ATALHOS_MD = {
  '-': 'insertUnorderedList',
  '*': 'insertUnorderedList',
  '•': 'insertUnorderedList',
  '1.': 'insertOrderedList',
  '#': 'h2',
  '##': 'h3',
  '>': 'toggle',
  '---': 'divisor',
  '—': 'divisor',
  '—-': 'divisor',
  '"': 'quote',
  '“': 'quote',
  '”': 'quote'
};
// atalho no começo da linha ("# ", "- ", "1. "...) vira título, lista etc.
function atalhoMd(ed, r) {
  const cont = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement;
  const caixa = cont.closest('.tg-c, [data-txt]');
  const linha = linhaEm(caixa);
  if (!linha) return false;
  // onde a linha começa
  let ini;
  if (
    linha.nodeType === 1 &&
    /^(DIV|P|H2|H3|BLOCKQUOTE)$/.test(linha.tagName) &&
    !linha.className
  ) {
    // dentro de uma <div> pode haver outra <div> (linhas aninhadas): usa a mais de dentro
    let bl = cont.closest('div, p, h2, h3, blockquote');
    if (!bl || !linha.contains(bl)) bl = linha;
    ini = document.createRange();
    ini.setStart(bl, 0);
  } else if (linha.nodeType === 1 && ehBlocoTxt(linha)) return false;
  else {
    let a = linha;
    while (
      a.previousSibling &&
      !ehBlocoTxt(a.previousSibling) &&
      a.previousSibling.nodeName !== 'BR'
    )
      a = a.previousSibling;
    ini = document.createRange();
    ini.setStartBefore(a);
  }
  ini.setEnd(r.startContainer, r.startOffset);
  const sinal = ini.toString();
  const cmd = ATALHOS_MD[sinal];
  if (!cmd) return false;
  // já é título e digitou # de novo: deixa como está
  if (
    (cmd === 'h2' || cmd === 'h3') &&
    /^H[23]$/.test((cont.closest('h2, h3') || {}).tagName || '')
  )
    return false;
  // texto solto (sem linha própria) ganha uma <div>, senão o navegador não consegue transformar a linha
  if (!(linha.nodeType === 1 && ehBlocoTxt(linha))) envolverSoltos(caixa);
  // apaga o sinal do jeito do navegador (assim a linha não fica sem lugar para o cursor)
  const r2 = faixaTxt();
  if (!r2) return false;
  const apagar = document.createRange();
  apagar.setStart(r2.startContainer, r2.startOffset);
  apagar.collapse(true);
  const tn = r2.startContainer;
  if (tn.nodeType === 3 && r2.startOffset >= sinal.length)
    apagar.setStart(tn, r2.startOffset - sinal.length);
  else {
    const b2 = (tn.nodeType === 1 ? tn : tn.parentElement).closest('div, p, h2, h3, blockquote');
    apagar.setStart(b2, 0);
  }
  const s = window.getSelection();
  s.removeAllRanges();
  s.addRange(apagar);
  document.execCommand('delete');
  if (cmd === 'toggle') criarToggle();
  else formatarTexto2(cmd); // o cursor já está no começo da linha: não precisa guardar a posição
  return true;
}

// Enter e apagar dentro da lista suspensa
document.addEventListener('beforeinput', (e) => {
  const ed = e.target.closest && e.target.closest('[data-txt]');
  if (!ed) return;
  const r = faixaTxt(),
    no = noCursor();
  if (!r || !no || !ed.contains(no)) return;
  const t = no.closest('.tg-t'),
    c = no.closest('.tg-c');
  if (
    e.inputType === 'insertText' &&
    e.data === ' ' &&
    r.collapsed &&
    !t &&
    !no.closest('li, pre, code') &&
    atalhoMd(ed, r)
  ) {
    e.preventDefault();
    salvarTxt(ed);
    return;
  }
  if (e.inputType === 'insertParagraph') {
    // Enter numa citação vazia: vira texto normal (como nas listas)
    const cit = no.closest('blockquote');
    if (cit && ed.contains(cit) && !cit.textContent.trim() && !cit.querySelector('img')) {
      e.preventDefault();
      document.execCommand('formatBlock', false, 'div');
      salvarTxt(ed);
      return;
    }
    if (t) {
      e.preventDefault();
      const tg = t.parentElement;
      if (tg.classList.contains('fechado')) {
        // fechada: cria outra lista suspensa embaixo
        const nova = document.createElement('div');
        nova.className = 'tg';
        const nt = document.createElement('div');
        nt.className =
          'tg-t' + (t.classList.contains('g1') ? ' g1' : t.classList.contains('g2') ? ' g2' : '');
        nt.innerHTML = '<br>';
        const nc = document.createElement('div');
        nc.className = 'tg-c';
        nc.appendChild(linhaVazia());
        nova.append(nt, nc);
        tg.after(nova);
        cursorEm(nt, true);
      } else {
        // aberta: vai para a primeira linha de dentro
        let cc = tg.querySelector(':scope > .tg-c');
        if (!cc) {
          cc = document.createElement('div');
          cc.className = 'tg-c';
          tg.appendChild(cc);
        }
        let pri = cc.firstElementChild;
        if (!pri || pri.textContent.trim() || pri.tagName !== 'DIV') {
          pri = linhaVazia();
          cc.prepend(pri);
        }
        cursorEm(pri, false);
      }
      salvarTxt(ed);
      return;
    }
    if (c && ed.contains(c)) {
      const linha = linhaEm(c);
      if (
        linha &&
        linha.nodeType === 1 &&
        linha.tagName === 'DIV' &&
        !linha.className &&
        !linha.textContent.trim() &&
        !linha.querySelector('img') &&
        linha === c.lastChild
      ) {
        // Enter numa linha vazia no fim: sai da lista suspensa
        e.preventDefault();
        if (c.childNodes.length > 1) linha.remove();
        const fora = linhaVazia();
        c.parentElement.after(fora);
        cursorEm(fora, false);
        salvarTxt(ed);
        return;
      }
      if (!linha || !ehBlocoTxt(linha)) envolverSoltos(c);
    }
    return;
  }
  if (e.inputType === 'deleteContentBackward' && t && r.collapsed) {
    const antes = document.createRange();
    antes.setStart(t, 0);
    antes.setEnd(r.startContainer, r.startOffset);
    if (antes.toString() === '' && !antes.cloneContents().querySelector('img')) {
      e.preventDefault();
      desfazerToggle(t.parentElement);
      salvarTxt(ed);
    }
  }
});
