'use strict';
// =====================================================================
// cadernos/eventos.js: Cadernos: liga os toques e a digitação às ações dos cadernos (botões com
// data-c="..."), grava a página ao sair e entrega ao resto do app o objeto
// window.EstudosCadernos (iniciar, desenhar a tela, sincronizar).
// =====================================================================

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-c]');
  if (!el) return;
  const fn = acoesCaderno[el.dataset.c];
  if (fn) {
    e.preventDefault();
    fn(el);
  }
});

// formatação do texto (mantém a seleção)
document.addEventListener('mousedown', (e) => {
  if (e.target.closest('[data-fmt]')) e.preventDefault();
});
document.addEventListener('pointerdown', (e) => {
  const bl = e.target.closest('[data-bloco]');
  if (bl) uiCaderno.blocoAtual = bl.dataset.bloco;
  const f = e.target.closest('[data-fmt]');
  if (!f) return;
  e.preventDefault();
  const cmd = f.dataset.fmt;
  if (cmd === 'painel') {
    uiCaderno.painelTxt = uiCaderno.painelTxt === f.dataset.v ? null : f.dataset.v;
    trocarBarra();
    return;
  }
  try {
    formatarTexto(cmd, f);
  } catch (er) {
    /* */
  }
  const edCor = document.activeElement && document.activeElement.closest('[data-txt]');
  if (edCor && (cmd === 'cor' || cmd === 'fundo')) ajustarCoresTela(edCor);
  marcarBarra();
  const ativo = document.activeElement && document.activeElement.closest('[data-txt]');
  if (ativo) {
    const b = acharBloco(ativo.dataset.txt);
    if (b) {
      b.html = limparHTML(ativo.innerHTML);
      gravarDepois(editando);
    }
  }
});
document.addEventListener('focusin', (e) => {
  const bl = e.target.closest && e.target.closest('[data-bloco]');
  if (bl) uiCaderno.blocoAtual = bl.dataset.bloco;
});

document.addEventListener('change', (e) => {
  const el = e.target.closest && e.target.closest('[data-cor-livre]');
  if (!el) return;
  const c = String(el.value || '').toUpperCase();
  if (!/^#[0-9A-F]{6}$/.test(c)) return;
  if (uiCaderno.ferr === 'marca') {
    uiCaderno.corMarca = c;
    uiCaderno.coresMarcaExtra = [c]
      .concat((uiCaderno.coresMarcaExtra || []).filter((x) => x !== c))
      .slice(0, 4);
  } else {
    uiCaderno.corCaneta = c;
    uiCaderno.coresExtra = [c]
      .concat((uiCaderno.coresExtra || []).filter((x) => x !== c))
      .slice(0, 4);
  }
  guardarUi();
  trocarBarra();
});
document.addEventListener('input', (e) => {
  const ml = e.target.closest && e.target.closest('[data-mapa-lista]');
  if (ml) {
    const b = acharBloco(ml.dataset.mapaLista);
    if (b) {
      b.raiz = textoParaMapa(ml.value, b.raiz);
      gravarDepois(editando);
    }
    return;
  }
  const el = e.target;
  if (!editando) {
    if (el.dataset.rc === 'emoji') {
      const v =
        Array.from(el.value || '')
          .filter(
            (ch) => /\p{Extended_Pictographic}|\p{Emoji_Presentation}/u.test(ch) || /[‍️]/.test(ch)
          )
          .join('') || Array.from(el.value).pop();
      if (v && rasc) {
        lerRasc();
        rasc.emoji = Array.from(v).slice(0, 8).join('');
        modalCapa();
      }
      return;
    }
    if (el.dataset.rc === 'nome' && rasc) {
      rasc.nome = el.value;
      const pv = $('#capa-previa');
      if (pv) {
        pv.innerHTML = capaHTML(
          Object.assign({}, rasc, { nome: rasc.nome || 'Nome do caderno' }),
          true
        );
        hidratarCapas();
      }
    }
    return;
  }
  if (el.hasAttribute('data-adesivo-input')) {
    const v = el.value.trim();
    if (v) {
      uiCaderno.emoji = Array.from(v).slice(0, 8).join('');
      uiCaderno.ferr = 'adesivo';
      guardarUi();
      fecharModal();
      rerenderPagina();
    }
    return;
  }
  if (el.dataset.rc === 'emoji') return;
  if (el.matches('[data-pg-titulo]')) {
    editando.titulo = el.value.slice(0, 120);
    gravarDepois(editando);
    return;
  }
  if (el.dataset.txt) {
    const b = acharBloco(el.dataset.txt);
    if (b) {
      b.html = el.innerHTML;
      gravarDepois(editando);
    }
    clearTimeout(el._cores);
    el._cores = setTimeout(() => ajustarCoresTela(el), 300);
    return;
  }
  if (el.dataset.tb) {
    const b = acharBloco(el.dataset.tb);
    if (b && b.linhas[el.dataset.r]) {
      b.linhas[el.dataset.r][el.dataset.col] = el.textContent;
      gravarDepois(editando);
    }
    return;
  }
  if (el.dataset.code) {
    const b = acharBloco(el.dataset.code);
    if (b) {
      b.codigo = el.value;
      colorir(b.id);
      gravarDepois(editando);
    }
    return;
  }
  const campo = el.dataset.campo;
  if (!campo) return;
  const b = acharBloco(el.dataset.id);
  if (!b) return;
  const i = Number(el.dataset.i);
  if (campo === 'legenda') b.legenda = el.value;
  else if (campo === 'ck') b.itens[i].t = el.value;
  else if (campo === 'fc-f') b.cards[i].f = el.value;
  else if (campo === 'fc-v') b.cards[i].v = el.value;
  else if (campo === 'quiz-titulo') b.titulo = el.value;
  else if (campo === 'qz-p') b.perguntas[i].p = el.value;
  else if (campo === 'qz-o') b.perguntas[i].opcoes[Number(el.dataset.k)] = el.value;
  else if (campo === 'dsf-enun') {
    b.enunciado = el.value;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  } else if (campo === 'dsf-esp') b.esperado = el.value;
  if (b.t === 'flashcards') {
    const n = b.cards.filter((c) => c.f.trim()).length;
    const bt = document.querySelector('[data-c="revisar"][data-id="' + b.id + '"]');
    if (bt) {
      bt.disabled = !n;
      bt.textContent = 'Revisar (' + n + ')';
    }
  }
  if (b.t === 'quiz') {
    const bt = document.querySelector('[data-c="treinar"][data-id="' + b.id + '"]');
    if (bt) bt.disabled = !b.perguntas.some(quizValida);
  }
  gravarDepois(editando);
});

document.addEventListener('keydown', (e) => {
  if (!editando) return;
  const el = e.target;
  if (
    el.dataset &&
    el.dataset.code &&
    (e.key === 'Tab' || e.key === 'Enter') &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey
  ) {
    const ini = el.selectionStart,
      fimSel = el.selectionEnd,
      v = el.value;
    const py = (acharBloco(el.dataset.code) || {}).lang === 'python';
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        const li = v.lastIndexOf('\n', ini - 1) + 1;
        const tira = v.slice(li, li + 4).match(/^ {1,4}/);
        if (tira) {
          el.value = v.slice(0, li) + v.slice(li + tira[0].length);
          el.selectionStart = el.selectionEnd = Math.max(li, ini - tira[0].length);
        }
      } else {
        const n = py ? '    ' : '  ';
        el.value = v.slice(0, ini) + n + v.slice(fimSel);
        el.selectionStart = el.selectionEnd = ini + n.length;
      }
    } else {
      e.preventDefault();
      const li = v.lastIndexOf('\n', ini - 1) + 1;
      let ind = (v.slice(li, ini).match(/^[ \t]*/) || [''])[0];
      if (/[:{(\[]\s*$/.test(v.slice(li, ini))) ind += py ? '    ' : '  ';
      el.value = v.slice(0, ini) + '\n' + ind + v.slice(fimSel);
      el.selectionStart = el.selectionEnd = ini + 1 + ind.length;
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  if (
    e.key === 'Tab' &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    el.closest &&
    el.closest('[data-txt]')
  ) {
    const no = noCursor(),
      li = no && no.closest('li');
    if (li && el.contains(li)) {
      e.preventDefault();
      recuoLista(!e.shiftKey);
      salvarTxt(el.closest('[data-txt]'));
      return;
    }
  }
  if (e.key === 'Enter' && el.dataset && el.dataset.campo === 'ck') {
    e.preventDefault();
    acoesCaderno['ck-add']({ dataset: { id: el.dataset.id } });
  }
  if (e.key === 'Enter' && el.dataset && el.dataset.campo === 'fc-v') {
    e.preventDefault();
    acoesCaderno['fc-add']({ dataset: { id: el.dataset.id } });
  }
  if (
    (e.metaKey || e.ctrlKey) &&
    e.key.toLowerCase() === 'z' &&
    uiCaderno.modo === 'escrever' &&
    !el.closest('[contenteditable],input,textarea')
  ) {
    e.preventDefault();
    acoesCaderno[e.shiftKey ? 'refazer' : 'desfazer']();
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.dataset.ck) {
    const b = acharBloco(el.dataset.ck);
    if (b) {
      b.itens[Number(el.dataset.i)].ok = el.checked;
      const t = el.parentElement.querySelector('.ck-txt');
      if (t) t.classList.toggle('feito', el.checked);
      gravarDepois(editando);
    }
    return;
  }
  if (el.dataset.qzCerta) {
    const b = acharBloco(el.dataset.qzCerta);
    if (b) {
      b.perguntas[Number(el.dataset.i)].certa = Number(el.dataset.k);
      gravarPagina(editando);
      const bt = document.querySelector('[data-c="treinar"][data-id="' + b.id + '"]');
      if (bt) bt.disabled = !b.perguntas.some(quizValida);
    }
    return;
  }
  if (el.dataset.rc === 'categoriaId' && rasc) {
    rasc.categoriaId = el.value;
    return;
  }
  if (el.dataset.campo === 'code-lang') {
    const b = acharBloco(el.dataset.id);
    if (b) {
      lerTextosAbertos();
      b.lang = el.value;
      uiCaderno.ultimaLang = el.value;
      guardarUi();
      b.saida = null;
      gravarPagina(editando);
      rerenderPagina();
    }
    return;
  }
  if (el.dataset.fcCodigo) {
    const b = acharBloco(el.dataset.fcCodigo);
    if (b) {
      lerTextosAbertos();
      b.codigo = el.checked;
      gravarPagina(editando);
      rerenderPagina();
    }
    return;
  }
  const tipo = el.dataset.carq;
  if (!tipo || !el.files || !el.files.length) return;
  const arquivos = Array.from(el.files);
  el.value = '';
  if (tipo === 'capa-foto') {
    const f = await reduzirImagem(arquivos[0], 1200);
    const meta = await adicionarArquivo(f);
    if (meta && rasc) {
      lerRasc();
      rasc.fotoId = meta.id;
      rasc.estampa = 'foto';
      modalCapa();
    }
    return;
  }
  if (tipo === 'pdf-novo') {
    const cadId = el.dataset.id;
    const r = await importarPdf(arquivos[0]);
    if (!r) return;
    uiCaderno.modo = 'escrever';
    guardarUi();
    const p = novaPagina(cadId, r.meta.nome.replace(/\.pdf$/i, ''), r.blocos);
    ir('pagina-' + p.id);
    return;
  }
  if (!editando) return;
  if (tipo === 'pdf') {
    const r = await importarPdf(arquivos[0]);
    if (r) {
      uiCaderno.modo = 'escrever';
      guardarUi();
      inserirBlocos(r.blocos);
    }
  } else if (tipo === 'imagem' || tipo === 'camera') {
    const novos = [];
    for (const f0 of arquivos) {
      const f = await reduzirImagem(f0, 2000);
      const meta = await adicionarArquivo(f);
      if (meta)
        novos.push({ id: uid(), t: 'imagem', arquivoId: meta.id, legenda: '', nome: meta.nome });
    }
    if (novos.length) inserirBlocos(novos);
  } else if (tipo === 'arquivo') {
    const novos = [];
    for (const f of arquivos) {
      const meta = await adicionarArquivo(f);
      if (meta)
        novos.push({
          id: uid(),
          t: 'arquivo',
          arquivoId: meta.id,
          nome: meta.nome,
          tamanho: meta.tamanho,
          tipo: meta.tipo
        });
    }
    if (novos.length) inserirBlocos(novos);
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.dataset.cform !== 'link') return;
  e.preventDefault();
  const fd = new FormData(f);
  let url = String(fd.get('url') || '').trim();
  if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
  if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(url)) {
    toast('Esse endereço não parece um link');
    return;
  }
  inserirBlocos([{ id: uid(), t: 'link', url, titulo: String(fd.get('titulo') || '').trim() }]);
});

window.addEventListener('pagehide', () => gravarAgora());
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    gravarAgora();
    enviar();
  }
});
window.addEventListener('hashchange', () => {
  gravarAgora();
});

window.EstudosCadernos = {
  iniciar: iniciarCadernos,
  render: renderCadernos,
  depoisDeRender,
  sincronizar,
  enviar,
  gravarAgora,
  editando: () => !!editando,
  // cartões de flashcards para revisar hoje, de todos os cadernos (1.10.0)
  cartoesParaHoje,
  paraTeste: {
    agendarCartao,
    paginas,
    folhas,
    ui: uiCaderno,
    acoes: acoesCaderno,
    limparHTML,
    gravarPagina,
    rerenderPagina
  }
};
