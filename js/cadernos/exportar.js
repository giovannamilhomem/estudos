'use strict';
// =====================================================================
// cadernos/exportar.js: Cadernos: exportar uma página ou um caderno. Markdown (só o texto) e
// PDF: pela tela de impressão no PC e no Android, ou montado no próprio app no iPhone
// (html2canvas).
// =====================================================================

let exportPend = null;
// janela de exportar: escolher PDF ou Markdown
function modalExportar(tipo, id) {
  exportPend = { tipo, id, formato: 'pdf', respostas: true };
  const nome =
    tipo === 'pagina'
      ? (paginas.get(id) || {}).titulo || 'Sem título'
      : (acharCaderno(id) || {}).nome || 'Caderno';
  const temQuiz = (tipo === 'pagina' ? [paginas.get(id)] : paginasDe(id)).some(
    (p) => p && p.blocos.some((b) => b.t === 'quiz')
  );
  abrirModal(
    topoJanela('Exportar ' + (tipo === 'pagina' ? 'página' : 'caderno')) +
      '<div class="small muted">' +
      esc(nome) +
      '</div>' +
      '<div class="exp-opcoes">' +
      '<button class="exp-op on" data-c="exp-formato" data-v="pdf">' +
      '<span class="exp-ic">PDF</span><span><b>PDF</b><br>' +
      '<span class="small muted">Do jeito que está no caderno, com escrita à mão, imagens e PDFs. ' +
      (ehIOS()
        ? 'O app monta o arquivo e abre o compartilhar.'
        : 'Abre a tela de impressão: escolha "Salvar como PDF".') +
      '</span></span></button>' +
      '<button class="exp-op" data-c="exp-formato" data-v="md">' +
      '<span class="exp-ic" style="background:#E2EEFA;color:#1F4F86">MD</span>' +
      '<span><b>Markdown (.md)</b><br>' +
      '<span class="small muted">Só o texto, para Notion, Obsidian ou GitHub. Desenhos e imagens entram como um aviso.</span>' +
      '</span></button>' +
      '</div>' +
      (temQuiz
        ? '<label class="row small" style="gap:10px"><span class="ck">' +
          '<input type="checkbox" class="check" data-exp-resp checked>' +
          CK_SVG +
          '</span><span style="flex:1">Mostrar as respostas certas dos questionários</span></label>'
        : '') +
      '<div class="exp-acao">' +
      botaoBaixar('exp-ir', 'Exportar') +
      '<span class="small muted" id="exp-status" aria-live="polite">Toque para exportar</span></div>'
  );
}
// páginas que vão ser exportadas (uma ou o caderno todo)
const paginasExport = () =>
  exportPend.tipo === 'pagina'
    ? [paginas.get(exportPend.id)].filter(Boolean)
    : paginasDe(exportPend.id);
// nome de arquivo sem acentos nem espaços
const nomeArquivo = (t) =>
  String(t || 'estudos')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 60) || 'estudos';

// --- Markdown ---
function htmlParaMd(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = limparHTML(html || '');
  const inline = (no) =>
    Array.from(no.childNodes)
      .map((n) => {
        if (n.nodeType === 3) return n.textContent.replace(/ /g, ' ');
        if (n.nodeType !== 1) return '';
        const t = inline(n);
        switch (n.tagName) {
          case 'B':
          case 'STRONG':
            return t.trim() ? '**' + t + '**' : t;
          case 'I':
          case 'EM':
            return t.trim() ? '*' + t + '*' : t;
          case 'S':
            return t.trim() ? '~~' + t + '~~' : t;
          case 'U':
            return '<u>' + t + '</u>';
          case 'CODE':
            return '`' + t + '`';
          case 'MARK':
            return t.trim() ? '==' + t + '==' : t;
          case 'BR':
            return '\n';
          default:
            return t;
        }
      })
      .join('');
  const out = [];
  const bloco = (n) => {
    if (n.nodeType === 3) {
      const t = n.textContent.trim();
      if (t) out.push(t);
      return;
    }
    if (n.nodeType !== 1) return;
    const tag = n.tagName;
    if (tag === 'HR') out.push('---');
    else if (tag === 'H2') out.push('### ' + inline(n).trim());
    else if (tag === 'H3') out.push('#### ' + inline(n).trim());
    else if (tag === 'BLOCKQUOTE')
      out.push(
        inline(n)
          .trim()
          .split('\n')
          .map((l) => '> ' + l)
          .join('\n')
      );
    else if (tag === 'UL' || tag === 'OL') {
      // listas dentro de listas ganham recuo de 3 espaços por nível
      const linhas = [];
      const lista = (l, nivel) => {
        let i = 0;
        Array.from(l.children).forEach((li) => {
          if (/^(UL|OL)$/.test(li.tagName)) {
            lista(li, nivel + 1);
            return;
          }
          const subs = Array.from(li.children).filter((c) => /^(UL|OL)$/.test(c.tagName));
          const so = { childNodes: Array.from(li.childNodes).filter((c) => !subs.includes(c)) };
          linhas.push(
            '   '.repeat(nivel) + (l.tagName === 'OL' ? ++i + '. ' : '- ') + inline(so).trim()
          );
          subs.forEach((s) => lista(s, nivel + 1));
        });
      };
      lista(n, 0);
      out.push(linhas.join('\n'));
    } else if (tag === 'DIV' && n.classList.contains('tg')) {
      // lista suspensa: no Markdown vira <details>, que abre e fecha no GitHub e no Obsidian
      const t = n.querySelector(':scope > .tg-t'),
        c = n.querySelector(':scope > .tg-c');
      const dentro = c ? htmlParaMd(c.innerHTML) : '';
      out.push(
        '<details><summary>' +
          (t ? inline(t).trim() : '') +
          '</summary>\n\n' +
          dentro +
          (dentro ? '\n\n' : '') +
          '</details>'
      );
    } else if (tag === 'DIV' || tag === 'P') {
      if (Array.from(n.children).some((c) => /^(UL|OL|H2|H3|BLOCKQUOTE|DIV|P|HR)$/.test(c.tagName)))
        Array.from(n.childNodes).forEach(bloco);
      else {
        const t = inline(n).trim();
        if (t) out.push(t);
      }
    } else {
      const t = inline({ childNodes: [n] }).trim();
      if (t) out.push(t);
    }
  };
  // texto solto no começo vira um parágrafo
  let solto = [];
  const fecharSolto = () => {
    const t = solto
      .map((n) => inline({ childNodes: [n] }))
      .join('')
      .trim();
    if (t) out.push(t);
    solto = [];
  };
  Array.from(tpl.content.childNodes).forEach((n) => {
    if (n.nodeType === 3 || /^(B|STRONG|I|EM|S|U|CODE|MARK|SPAN|BR)$/.test(n.tagName || ''))
      solto.push(n);
    else {
      fecharSolto();
      bloco(n);
    }
  });
  fecharSolto();
  return out.join('\n\n');
}
// um bloco -> texto em Markdown
function blocoMd(b, resp) {
  const cerca = (lang, txt) =>
    '```' + (lang || '') + '\n' + String(txt || '').replace(/\n+$/, '') + '\n```';
  switch (b.t) {
    case 'texto':
      return htmlParaMd(b.html);
    case 'mapa': {
      const ls = [];
      const andar = (no, d) => {
        ls.push('  '.repeat(d) + '- ' + no.txt);
        (no.filhos || []).forEach((f) => andar(f, d + 1));
      };
      andar(b.raiz, 0);
      return '**Mapa mental**\n\n' + ls.join('\n');
    }
    case 'folha': {
      const txts = (b.adesivos || [])
        .filter((a) => a.k === 'txt' || a.k === 'etq')
        .map((a) => '- ' + a.txt.replace(/\n/g, ' '));
      return (
        '*(Folha escrita à mão' +
        (b.fundo
          ? ' sobre o PDF "' + (b.fundo.nome || 'PDF') + '", página ' + b.fundo.pagina
          : '') +
        '. Veja a versão em PDF.)*' +
        (txts.length ? '\n\nTextos na folha:\n' + txts.join('\n') : '')
      );
    }
    case 'imagem':
      return '*(Imagem' + (b.legenda ? ': ' + b.legenda : '') + ')*';
    case 'arquivo':
      return '📎 ' + (b.nome || 'Arquivo');
    case 'audio':
      return '🎧 ' + (b.nome || 'Áudio');
    case 'link':
      return /^https?:\/\//i.test(b.url || '')
        ? '[' + (b.titulo || b.url) + '](' + b.url + ')'
        : b.titulo || '';
    case 'checklist':
      return (b.itens || [])
        .filter((it) => (it.t || '').trim())
        .map((it) => '- [' + (it.ok ? 'x' : ' ') + '] ' + it.t)
        .join('\n');
    case 'tabela': {
      const L = b.linhas || [];
      if (!L.length) return '';
      const linha = (r) =>
        '| ' +
        r
          .map((c) =>
            String(c || '')
              .replace(/\|/g, '\\|')
              .replace(/\n/g, ' ')
          )
          .join(' | ') +
        ' |';
      return [linha(L[0]), '| ' + L[0].map(() => '---').join(' | ') + ' |']
        .concat(L.slice(1).map(linha))
        .join('\n');
    }
    case 'flashcards':
      return (
        '**Flashcards**\n\n' +
        (b.cards || [])
          .filter(cartaoValido)
          .map((c, i) =>
            b.codigo
              ? i + 1 + '. Frente:\n\n' + cerca('', c.f) + '\n\n   Verso: ' + c.v
              : i +
                1 +
                '. **' +
                (c.f || '').trim() +
                (c.fImg ? ' (imagem)' : '') +
                '** — ' +
                c.v +
                (c.vImg ? ' (imagem)' : '')
          )
          .join('\n')
      );
    case 'codigo':
      return (
        cerca(mdLang(b.lang || 'python'), b.codigo) +
        (b.saida && b.saida.texto ? '\n\nSaída:\n\n' + cerca('', b.saida.texto) : '')
      );
    case 'desafio':
      return (
        '**Desafio:** ' +
        (b.enunciado || '') +
        '\n\n' +
        cerca(mdLang(b.lang || 'python'), b.codigo) +
        (b.esperado ? '\n\nSaída esperada:\n\n' + cerca('', b.esperado) : '')
      );
    case 'quiz':
      return (
        '**' +
        (b.titulo || 'Questionário') +
        '**\n\n' +
        (b.perguntas || [])
          .filter((q) => q.p.trim())
          .map(
            (q, i) =>
              i +
              1 +
              '. ' +
              q.p +
              '\n' +
              q.opcoes
                .filter((o) => o.trim())
                .map(
                  (o) =>
                    '   - ' + (resp ? '[' + (q.opcoes[q.certa] === o ? 'x' : ' ') + '] ' : '') + o
                )
                .join('\n')
          )
          .join('\n')
      );
    default:
      return '';
  }
}
// uma página -> texto em Markdown
function paginaMd(p, nivel, resp) {
  const h = '#'.repeat(nivel);
  return (
    h +
    ' ' +
    (p.titulo || 'Sem título') +
    '\n\n' +
    p.blocos
      .map((b) => blocoMd(b, resp))
      .filter((x) => x && x.trim())
      .join('\n\n')
  );
}
// iPhone e iPad (o iPad recente se apresenta como Mac, mas tem tela de toque)
// Importante: no iPhone, o "compartilhar" só abre se for chamado logo depois do toque.
// Por isso esta função precisa ser chamada sem nenhuma espera (await) antes dela.
// Devolve 'texto' quando mostrou o texto para copiar (a janela foi trocada).
async function salvarArquivoTexto(nome, txt, tipo) {
  const blob = new Blob([txt], { type: tipo });
  const celular = ehIOS() || /Android/i.test(navigator.userAgent);
  if (celular && navigator.canShare) {
    // alguns celulares não aceitam o tipo "markdown"; aí manda como texto simples, com o mesmo nome .md
    let arq = new File([blob], nome, { type: tipo });
    if (!navigator.canShare({ files: [arq] })) arq = new File([blob], nome, { type: 'text/plain' });
    if (navigator.canShare({ files: [arq] })) {
      try {
        await navigator.share({ files: [arq], title: nome });
        return 'feito';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'feito';
      }
    }
  }
  // no app instalado do iPhone, o download comum não faz nada: mostra o texto para copiar
  if (ehIOS() && appInstalado()) {
    mostrarTextoParaCopiar(nome, txt);
    return 'texto';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1500);
  return 'feito';
}
let textoParaCopiar = '';
// mostra o Markdown numa janela para copiar (quando o iPhone não deixa salvar)
function mostrarTextoParaCopiar(nome, txt) {
  textoParaCopiar = txt;
  abrirModal(
    topoJanela('Copiar o Markdown') +
      '<div class="small muted">O iPhone não deixou salvar o arquivo ' +
      esc(nome) +
      '. Copie o texto e cole no Notion, Obsidian ou no app Notas.</div>' +
      '<textarea class="exp-texto" readonly rows="10">' +
      esc(txt) +
      '</textarea>' +
      '<button class="btn bloco" data-c="exp-copiar">Copiar tudo</button>'
  );
}
// copia o Markdown para a área de transferência
async function copiarTextoExportado() {
  try {
    await navigator.clipboard.writeText(textoParaCopiar);
    toast('Texto copiado');
  } catch (e) {
    const t = $('.exp-texto');
    if (t) {
      t.focus();
      t.select();
    }
    toast('Selecionei o texto: toque em Copiar');
  }
}

// --- PDF (versão para impressão) ---
async function folhaComoImagem(b) {
  const W = 1240,
    H = Math.round(W * (b.prop || 1.414));
  const f = {
    b,
    W,
    H,
    dpr: 1,
    reg: { x: 0, y: 0, w: W, h: H, cheia: true },
    alocado: true,
    fundo: document.createElement('canvas'),
    tinta: document.createElement('canvas'),
    el: document.createElement('div')
  };
  f.tinta.width = W;
  f.tinta.height = H;
  f.tinta.style.cssText = '';
  const final = document.createElement('canvas');
  final.width = W;
  final.height = H;
  const cx = final.getContext('2d');
  if (b.fundo) {
    try {
      const doc = await docPdf(b.fundo.arquivoId);
      const pg = await doc.getPage(b.fundo.pagina);
      const v1 = pg.getViewport({ scale: 1 });
      const vp = pg.getViewport({ scale: W / v1.width });
      f.fundo.width = W;
      f.fundo.height = H;
      const c2 = f.fundo.getContext('2d');
      c2.fillStyle = '#fff';
      c2.fillRect(0, 0, W, H);
      await pg.render({ canvasContext: c2, viewport: vp }).promise;
    } catch (e) {
      const c2 = f.fundo.getContext('2d');
      f.fundo.width = W;
      f.fundo.height = H;
      c2.fillStyle = '#fff';
      c2.fillRect(0, 0, W, H);
    }
  } else desenharFundo(f);
  desenharTinta(f);
  cx.drawImage(f.fundo, 0, 0, W, H);
  cx.drawImage(f.tinta, 0, 0, W, H);
  return final.toDataURL('image/jpeg', 0.92);
}
// nome da linguagem na exportação: no PDF, o mesmo rótulo da tela; no Markdown, o nome que os editores reconhecem.
// O id interno continua igual ('xml' é o HTML, nome que o highlight.js usa).
const nomeLang = (l) => (LINGUAGENS.find((x) => x[0] === l) || [l, l || ''])[1];
const MD_LANG = { xml: 'html', plaintext: 'text' };
// nome da linguagem que os leitores de Markdown reconhecem
const mdLang = (l) => (l in MD_LANG ? MD_LANG[l] : l || '');
// um bloco -> HTML para o PDF
// 1.13: a imagem de um lado do cartão, no PDF
async function imgCartaoPdf(id) {
  if (!id) return '';
  const u = await urlDe(id);
  return u
    ? '<img class="ex-fc-img" src="' + u + '" alt="Imagem do cartão">'
    : '<p class="ex-nota">(Imagem indisponível sem internet)</p>';
}
async function blocoParaImpressao(b, resp) {
  switch (b.t) {
    case 'texto':
      return '<div class="ex-txt">' + limparHTML(b.html) + '</div>';
    case 'mapa':
      return '<div class="ex-mapa">' + svgMapa(b, true) + '</div>';
    case 'folha':
      return (
        '<img class="ex-folha" src="' + (await folhaComoImagem(b)) + '" alt="Folha escrita à mão">'
      );
    case 'imagem': {
      const u = await urlDe(b.arquivoId);
      return u
        ? '<figure class="ex-fig"><img src="' +
            u +
            '" alt="' +
            esc(b.legenda || 'Imagem') +
            '">' +
            (b.legenda ? '<figcaption>' + esc(b.legenda) + '</figcaption>' : '') +
            '</figure>'
        : '<p class="ex-nota">(Imagem indisponível sem internet)</p>';
    }
    case 'arquivo':
      return '<p class="ex-anexo">📎 ' + esc(b.nome || 'Arquivo') + '</p>';
    case 'audio':
      return '<p class="ex-anexo">🎧 ' + esc(b.nome || 'Áudio') + '</p>';
    case 'link':
      return (
        '<p class="ex-anexo">🔗 <b>' +
        esc(b.titulo || b.url || '') +
        '</b><br><span class="ex-url">' +
        esc(b.url || '') +
        '</span></p>'
      );
    case 'checklist':
      return (
        '<ul class="ex-ck">' +
        (b.itens || [])
          .filter((it) => (it.t || '').trim())
          .map(
            (it) =>
              '<li class="' +
              (it.ok ? 'ok' : '') +
              '"><span>' +
              (it.ok ? '☑' : '☐') +
              '</span>' +
              esc(it.t) +
              '</li>'
          )
          .join('') +
        '</ul>'
      );
    case 'tabela':
      return (
        '<table class="ex-tab">' +
        (b.linhas || [])
          .map(
            (r, i) =>
              '<tr>' +
              r
                .map((c) => (i === 0 ? '<th>' : '<td>') + esc(c) + (i === 0 ? '</th>' : '</td>'))
                .join('') +
              '</tr>'
          )
          .join('') +
        '</table>'
      );
    case 'flashcards':
      return (
        '<div class="ex-titulo-bloco">Flashcards</div>' +
        '<table class="ex-tab ex-fc"><tr><th>Frente</th><th>Verso</th></tr>' +
        (
          await Promise.all(
            (b.cards || []).filter(cartaoValido).map(
              async (c) =>
                '<tr><td>' +
                (await imgCartaoPdf(c.fImg)) +
                (b.codigo ? '<pre>' + esc(c.f) + '</pre>' : esc(c.f)) +
                '</td><td>' +
                (await imgCartaoPdf(c.vImg)) +
                (b.codigo ? '<pre>' + esc(c.v) + '</pre>' : esc(c.v)) +
                '</td></tr>'
            )
          )
        ).join('') +
        '</table>'
      );
    case 'codigo':
      return (
        '<pre class="ex-code"><span class="ex-lang">' +
        esc(nomeLang(b.lang || 'python')) +
        '</span>' +
        esc(b.codigo || '') +
        '</pre>' +
        (b.saida && b.saida.texto ? '<pre class="ex-saida">' + esc(b.saida.texto) + '</pre>' : '')
      );
    case 'desafio':
      return (
        '<div class="ex-titulo-bloco">Desafio</div><p>' +
        esc(b.enunciado || '') +
        '</p><pre class="ex-code"><span class="ex-lang">' +
        esc(nomeLang(b.lang || 'python')) +
        '</span>' +
        esc(b.codigo || '') +
        '</pre>' +
        (b.esperado
          ? '<div class="ex-titulo-bloco">Saída esperada</div><pre class="ex-saida">' +
            esc(b.esperado) +
            '</pre>'
          : '')
      );
    case 'quiz':
      return (
        '<div class="ex-titulo-bloco">' +
        esc(b.titulo || 'Questionário') +
        '</div><ol class="ex-quiz">' +
        (b.perguntas || [])
          .filter((q) => q.p.trim())
          .map(
            (q) =>
              '<li><b>' +
              esc(q.p) +
              '</b><ul>' +
              q.opcoes
                .map((o, k) =>
                  o.trim()
                    ? '<li class="' +
                      (resp && q.certa === k ? 'certa' : '') +
                      '">' +
                      esc(o) +
                      (resp && q.certa === k ? ' ✓' : '') +
                      '</li>'
                    : ''
                )
                .join('') +
              '</ul></li>'
          )
          .join('') +
        '</ol>'
      );
    default:
      return '';
  }
}
// tira da página o conteúdo preparado para impressão
let tituloAntesImpressao = null;
// volta a tela ao normal depois de imprimir
function limparImpressao() {
  document.body.classList.remove('imprimindo');
  if (tituloAntesImpressao !== null) {
    document.title = tituloAntesImpressao;
    tituloAntesImpressao = null;
  }
  const el = document.getElementById('exportar');
  if (el) {
    el.innerHTML = '';
    el.classList.remove('ex-render');
  }
}
window.addEventListener('hashchange', () => {
  if (document.body.classList.contains('imprimindo')) limparImpressao();
});
// monta o conteúdo da exportação (capa, páginas e blocos) dentro de #exportar
async function montarExportacao(pags, cad, resp, progresso) {
  limparImpressao();
  const total = Math.max(
    1,
    pags.reduce((n, p) => n + p.blocos.length, 0)
  );
  let feitos = 0;
  let h = '';
  if (cad && pags.length > 1)
    h +=
      '<section class="ex-capa"><div class="ex-capa-livro">' +
      capaHTML(cad, true) +
      '</div><h1>' +
      esc(cad.nome) +
      '</h1><p>' +
      pags.length +
      ' páginas</p><ol class="ex-indice">' +
      pags.map((p) => '<li>' + esc(p.titulo || 'Sem título') + '</li>').join('') +
      '</ol></section>';
  for (const p of pags) {
    let corpo = '';
    for (const b of p.blocos) {
      corpo +=
        '<div class="ex-bloco ex-' + b.t + '">' + (await blocoParaImpressao(b, resp)) + '</div>';
      feitos++;
      if (progresso) progresso(feitos / total);
    }
    h +=
      '<section class="ex-pagina"><h1>' +
      esc(p.titulo || 'Sem título') +
      '</h1>' +
      (cad && pags.length === 1 ? '<div class="ex-sub">' + esc(cad.nome) + '</div>' : '') +
      corpo +
      '</section>';
  }
  let el = document.getElementById('exportar');
  if (!el) {
    el = document.createElement('div');
    el.id = 'exportar';
    document.body.appendChild(el);
  }
  el.innerHTML = h;
  ajustarContraste(el);
  await Promise.all(
    Array.from(el.querySelectorAll('img')).map((i) =>
      i.complete
        ? null
        : new Promise((ok) => {
            i.onload = ok;
            i.onerror = ok;
          })
    )
  );
  return el;
}
// PC e Android: abre a tela de impressão ("Salvar como PDF")
async function imprimir(pags, titulo, cad, resp, progresso) {
  await montarExportacao(pags, cad, resp, progresso && ((v) => progresso(0.95 * v)));
  tituloAntesImpressao = document.title;
  document.title = titulo;
  document.body.classList.add('imprimindo');
  const limpar = () => {
    limparImpressao();
    window.removeEventListener('afterprint', limpar);
  };
  window.addEventListener('afterprint', limpar);
  if (progresso) {
    progresso(1);
    await new Promise((ok) => setTimeout(ok, 380));
    fecharModal();
  }
  try {
    window.print();
  } catch (e) {
    limpar();
    toast('Este navegador não deixou abrir a impressão');
  }
}

// ---------- PDF gerado no próprio app (iPhone) ----------
// O app instalado do iPhone não abre a tela de impressão. Então o app "fotografa" cada página
// com o html2canvas (lib/, licença MIT), monta o arquivo PDF e o entrega pelo compartilhar.
let html2canvasPronto = null;
// carrega a biblioteca que "fotografa" as páginas (html2canvas) só quando precisa
function carregarHtml2canvas() {
  if (!html2canvasPronto) {
    html2canvasPronto = new Promise((res, rej) => {
      if (window.html2canvas) {
        res(window.html2canvas);
        return;
      }
      const s = document.createElement('script');
      s.src = 'lib/html2canvas.min.js';
      s.onload = () => res(window.html2canvas);
      s.onerror = () => {
        html2canvasPronto = null;
        rej(new Error('html2canvas'));
      };
      document.head.appendChild(s);
    });
  }
  return html2canvasPronto;
}
// folha A4 em pontos (a unidade do PDF), com margem de 12,7 mm
const A4 = { w: 595.28, h: 841.89, margem: 36 };
const LARG_CSS = 700; // largura do conteúdo na tela (tem que ser igual à de #exportar.ex-render no style.css)
const PT_POR_PX = (A4.w - 2 * A4.margem) / LARG_CSS;
const ALT_CSS = Math.floor((A4.h - 2 * A4.margem) / PT_POR_PX); // altura de uma folha, em pixels da tela
// imagem em texto (data:) -> bytes
function dataUrlParaBytes(url) {
  const bin = atob(url.slice(url.indexOf(',') + 1));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return b;
}
// monta um arquivo PDF simples: uma imagem JPEG por folha
function montarPdf(folhas) {
  const partes = [];
  let pos = 0;
  const offs = [];
  const add = (x) => {
    let b = x;
    if (typeof x === 'string') {
      b = new Uint8Array(x.length);
      for (let i = 0; i < x.length; i++) b[i] = x.charCodeAt(i) & 255;
    }
    partes.push(b);
    pos += b.length;
  };
  add('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  offs[1] = pos;
  add('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  offs[2] = pos;
  add(
    '2 0 obj\n<< /Type /Pages /Kids [' +
      folhas.map((_, i) => 3 + i * 3 + ' 0 R').join(' ') +
      '] /Count ' +
      folhas.length +
      ' >>\nendobj\n'
  );
  folhas.forEach((f, i) => {
    const pid = 3 + i * 3,
      cid = pid + 1,
      iid = pid + 2;
    const y = A4.h - A4.margem - f.altPt;
    const cs =
      'q ' +
      f.largPt.toFixed(2) +
      ' 0 0 ' +
      f.altPt.toFixed(2) +
      ' ' +
      A4.margem +
      ' ' +
      y.toFixed(2) +
      ' cm /Im0 Do Q\n';
    offs[pid] = pos;
    add(
      pid +
        ' 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' +
        A4.w +
        ' ' +
        A4.h +
        '] /Resources << /XObject << /Im0 ' +
        iid +
        ' 0 R >> >> /Contents ' +
        cid +
        ' 0 R >>\nendobj\n'
    );
    offs[cid] = pos;
    add(cid + ' 0 obj\n<< /Length ' + cs.length + ' >>\nstream\n' + cs + 'endstream\nendobj\n');
    offs[iid] = pos;
    add(
      iid +
        ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' +
        f.w +
        ' /Height ' +
        f.h +
        ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
        f.jpeg.length +
        ' >>\nstream\n'
    );
    add(f.jpeg);
    add('\nendstream\nendobj\n');
  });
  const total = 3 + folhas.length * 3;
  const xref = pos;
  let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
  for (let i = 1; i < total; i++) x += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
  add(x + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(partes, { type: 'application/pdf' });
}
let pdfPronto = null;
// bloco maior que a folha: sobe a partir do fim até achar uma faixa toda branca (o vão entre duas linhas de texto)
function linhaEmBranco(cv, k, fim, minimo) {
  const cx = cv.getContext('2d');
  for (let yc = fim; yc > minimo; yc -= 1) {
    const d = cx.getImageData(0, Math.round(yc * k), cv.width, 1).data;
    let branca = true;
    for (let i = 0; i < d.length; i += 16) {
      if (d[i] < 235 || d[i + 1] < 235 || d[i + 2] < 235) {
        branca = false;
        break;
      }
    }
    if (branca) return yc;
  }
  return fim;
}
// monta o PDF no próprio app (iPhone): fotografa cada página e junta
async function gerarPdfNoApp(pags, titulo, cad, resp, progresso) {
  const [h2c, el] = await Promise.all([
    carregarHtml2canvas(),
    montarExportacao(pags, cad, resp, (v) => progresso(0.4 * v))
  ]);
  el.classList.add('ex-render');
  if (document.fonts && document.fonts.ready) await document.fonts.ready;
  const secoes = Array.from(el.children);
  const folhas = [];
  for (let s = 0; s < secoes.length; s++) {
    const sec = secoes[s];
    const topo = sec.getBoundingClientRect().top;
    const altura = Math.ceil(sec.getBoundingClientRect().height);
    // o iPhone tem limite de tamanho de imagem: páginas muito compridas saem com menos resolução
    const escala = Math.max(0.6, Math.min(2, Math.sqrt(16e6 / (LARG_CSS * Math.max(1, altura)))));
    const cv = await h2c(sec, {
      scale: escala,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false
    });
    const k = cv.height / altura;
    // pontos bons para virar a folha: o começo de cada bloco
    const quebras = Array.from(sec.children)
      .map((b) => b.getBoundingClientRect().top - topo)
      .filter((q) => q > 0);
    let y = 0;
    while (y < altura - 1) {
      let fim = Math.min(altura, y + ALT_CSS);
      if (fim < altura) {
        const boas = quebras.filter((q) => q > y + ALT_CSS * 0.25 && q <= fim);
        if (boas.length) fim = Math.max(...boas);
        else fim = linhaEmBranco(cv, k, fim, y + ALT_CSS * 0.6);
      }
      const hpx = Math.max(1, Math.round((fim - y) * k));
      const pedaco = document.createElement('canvas');
      pedaco.width = cv.width;
      pedaco.height = hpx;
      const cx = pedaco.getContext('2d');
      cx.fillStyle = '#fff';
      cx.fillRect(0, 0, pedaco.width, hpx);
      cx.drawImage(cv, 0, Math.round(y * k), cv.width, hpx, 0, 0, cv.width, hpx);
      folhas.push({
        jpeg: dataUrlParaBytes(pedaco.toDataURL('image/jpeg', 0.88)),
        w: pedaco.width,
        h: hpx,
        largPt: LARG_CSS * PT_POR_PX,
        altPt: (fim - y) * PT_POR_PX
      });
      y = fim;
    }
    progresso(0.4 + (0.55 * (s + 1)) / secoes.length);
  }
  limparImpressao();
  if (!folhas.length) throw new Error('vazio');
  return new File([montarPdf(folhas)], nomeArquivo(titulo) + '.pdf', { type: 'application/pdf' });
}
// o compartilhar só abre logo depois de um toque: por isso o PDF pronto espera o toque em "Salvar PDF"
async function salvarPdfPronto() {
  const arq = pdfPronto;
  if (!arq) return;
  if (navigator.canShare && navigator.canShare({ files: [arq] })) {
    try {
      await navigator.share({ files: [arq], title: arq.name });
      pdfPronto = null;
      fecharModal();
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(arq);
  a.download = arq.name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 4000);
}
// faz a exportação escolhida na janela
async function exportarAgora() {
  const ep = exportPend;
  if (!ep) return;
  const chk = $('[data-exp-resp]');
  ep.respostas = chk ? chk.checked : true;
  lerTextosAbertos && editando && lerTextosAbertos();
  const pags = paginasExport();
  if (!pags.length) {
    toast('Nada para exportar ainda');
    return;
  }
  const cad = ep.tipo === 'pagina' ? acharCaderno(pags[0].cadernoId) : acharCaderno(ep.id);
  const titulo = ep.tipo === 'pagina' ? pags[0].titulo || 'Página' : cad ? cad.nome : 'Caderno';
  const btn = $('[data-c="exp-ir"]'),
    st = $('#exp-status');
  if (btn && btn.disabled) return;
  if (btn) btn.disabled = true;
  const prog = (v) => {
    progressoBaixar(btn, v);
    if (st) st.textContent = v >= 1 ? 'Pronto!' : 'Preparando… ' + Math.round(v * 100) + '%';
  };
  if (ep.formato === 'md') {
    // sem nenhuma espera antes de salvar: no iPhone o compartilhar só abre logo depois do toque
    const md =
      ep.tipo === 'pagina'
        ? paginaMd(pags[0], 1, ep.respostas)
        : '# ' +
          titulo +
          '\n\n' +
          pags.map((p) => paginaMd(p, 2, ep.respostas)).join('\n\n---\n\n');
    prog(1);
    const r = await salvarArquivoTexto(nomeArquivo(titulo) + '.md', md + '\n', 'text/markdown');
    if (r !== 'texto') fecharModal();
    return;
  }
  prog(0.02);
  await new Promise((ok) => setTimeout(ok, 120));
  if (ehIOS()) {
    try {
      pdfPronto = await gerarPdfNoApp(pags, titulo, cad, ep.respostas, prog);
    } catch (e) {
      limparImpressao();
      if (btn) btn.disabled = false;
      if (st) st.textContent = 'Não deu para gerar o PDF. Tente de novo.';
      return;
    }
    prog(1);
    const acao = $('.exp-acao');
    if (acao)
      acao.innerHTML =
        '<button class="btn bloco" data-c="exp-salvar-pdf">Salvar PDF</button>' +
        '<span class="small muted" style="text-align:center">Vai abrir o compartilhar: escolha <b>Salvar em Arquivos</b> ou mande para onde quiser.</span>';
    return;
  }
  try {
    await imprimir(pags, titulo, cad, ep.respostas, prog);
    prog(1);
  } catch (e) {
    limparImpressao();
    fecharModal();
    toast('Não deu para preparar o PDF');
    return;
  }
  await new Promise((ok) => setTimeout(ok, 350));
  fecharModal();
}

// ações dos botões desta parte
Object.assign(acoesCaderno, {
  'exportar-pagina': (el) => {
    lerTextosAbertos();
    gravarPagina(editando);
    modalExportar('pagina', el.dataset.id);
  },
  'exportar-caderno': (el) => modalExportar('caderno', el.dataset.id),
  'exp-formato': (el) => {
    if (exportPend) exportPend.formato = el.dataset.v;
    $$('.exp-op').forEach((b) => b.classList.toggle('on', b === el));
  },
  'exp-ir': () => exportarAgora(),
  'exp-salvar-pdf': () => salvarPdfPronto(),
  'exp-copiar': () => copiarTextoExportado()
});
