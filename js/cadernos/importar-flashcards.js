'use strict';
// =====================================================================
// cadernos/importar-flashcards.js: importar flashcards (1.13). Aceita dois tipos de arquivo:
//   1. o arquivo do Estudos (.estudos.json, "tipo": "estudos-flashcards"), que pode trazer o
//      link de uma imagem na frente e no verso;
//   2. texto simples, uma linha por cartão, com a frente e o verso separados por Tab ou por
//      ponto e vírgula. É o que o Anki ("Notas em texto simples") e o Quizlet exportam.
// Mostra uma prévia, a pessoa escolhe o caderno (ou um novo) e o app cria uma página com um
// bloco de flashcards. Importar de novo não repete os cartões que já estão no caderno.
// =====================================================================

// o que foi lido e ainda não foi importado: { nome, codigo, cartoes, avisos }
let impFc = null;

// ---------- ler o arquivo ----------
// texto -> { nome, codigo, cartoes: [{ f, v, fUrl, vUrl }], avisos: [...] }
function lerFlashcards(texto, nomeArquivo) {
  texto = String(texto || '').replace(/^﻿/, '');
  const t = texto.trim();
  if (t[0] === '{' || t[0] === '[') return lerFlashcardsJson(t);
  return lerFlashcardsTexto(texto, nomeArquivo);
}
// o arquivo do Estudos (aceita também só a lista de cartões)
function lerFlashcardsJson(t) {
  let d;
  try {
    d = JSON.parse(t);
  } catch (e) {
    throw new Error('Esse arquivo não parece um arquivo de flashcards');
  }
  if (Array.isArray(d)) d = { cartoes: d };
  if (d.tipo && d.tipo !== 'estudos-flashcards')
    throw new Error('Esse arquivo é de outro tipo (' + String(d.tipo).slice(0, 30) + ')');
  const lista = d.cartoes || d.cards || [];
  if (!Array.isArray(lista)) throw new Error('Esse arquivo não tem a lista "cartoes"');
  const link = (u) => (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');
  const cartoes = lista
    .map((c) => ({
      f: String(c.frente ?? c.pergunta ?? c.f ?? '').trim(),
      v: String(c.verso ?? c.resposta ?? c.v ?? '').trim(),
      fUrl: link(c.imagemFrente || c.frenteImagem),
      vUrl: link(c.imagemVerso || c.versoImagem)
    }))
    .filter((c) => c.f || c.fUrl);
  return { nome: String(d.nome || '').slice(0, 80), codigo: !!d.codigo, cartoes, avisos: [] };
}
// HTML do Anki -> texto: quebras de linha, sem tags, sem [sound:...]; conta as imagens que caem
function textoDoAnki(s, conta) {
  if (!/[<&]/.test(s)) return s.replace(/\[sound:[^\]]*\]/g, '').trim();
  conta.imagens += (s.match(/<img\b/gi) || []).length;
  const html = s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li)>/gi, '\n');
  const txt = new DOMParser().parseFromString(html, 'text/html').body.textContent || '';
  return txt
    .replace(/\[sound:[^\]]*\]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
// divide o texto em linhas e campos, respeitando aspas ("campo com ; ou quebra de linha")
function camposDoTexto(texto, sep) {
  const linhas = [];
  let campo = '',
    linha = [],
    aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i];
    if (aspas) {
      if (ch === '"' && texto[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (ch === '"') aspas = false;
      else campo += ch;
    } else if (ch === '"' && campo === '') aspas = true;
    else if (ch === sep) {
      linha.push(campo);
      campo = '';
    } else if (ch === '\n') {
      linha.push(campo.replace(/\r$/, ''));
      linhas.push(linha);
      linha = [];
      campo = '';
    } else campo += ch;
  }
  if (campo || linha.length) {
    linha.push(campo.replace(/\r$/, ''));
    linhas.push(linha);
  }
  return linhas;
}
// texto simples (Anki, Quizlet ou feito à mão)
function lerFlashcardsTexto(texto, nomeArquivo) {
  // o Anki põe umas linhas de configuração no começo, como "#separator:tab" e "#deck column:3"
  const cfg = {};
  const corpo = texto
    .split('\n')
    .filter((l) => {
      const m = l.match(/^#([\w ]+):(.*)$/);
      if (m) cfg[m[1].trim().toLowerCase()] = m[2].trim();
      return !m;
    })
    .join('\n');
  const sepCfg = (cfg.separator || '').toLowerCase();
  const sep =
    { tab: '\t', semicolon: ';', comma: ',', pipe: '|', space: ' ', colon: ':' }[sepCfg] ||
    (corpo.includes('\t') ? '\t' : ';');
  // colunas que não são frente nem verso (identificador, tipo de nota, baralho, etiquetas)
  const col = (k) => parseInt(cfg[k + ' column'], 10) - 1;
  const fora = new Set(['guid', 'notetype', 'deck', 'tags'].map(col).filter((n) => n >= 0));
  const colDeck = col('deck');
  const conta = { imagens: 0, omissoes: 0 };
  let baralho = '';
  const cartoes = [];
  camposDoTexto(corpo, sep).forEach((campos) => {
    if (colDeck >= 0 && campos[colDeck] && !baralho) baralho = campos[colDeck];
    const resto = campos.filter((x, i) => !fora.has(i));
    // linha sem separador (um título, uma linha em branco) não é cartão, a não ser a omissão
    if (resto.length < 2 && !/\{\{c\d+::/.test(resto[0] || '')) return;
    let f = textoDoAnki(resto[0] || '', conta);
    let v = textoDoAnki(resto[1] || '', conta);
    // omissão de palavras do Anki: "{{c1::Camberra}} é a capital" -> "[...] é a capital" / "Camberra"
    const respostas = [];
    if (/\{\{c\d+::/.test(f)) {
      f = f.replace(/\{\{c\d+::(.*?)(?:::.*?)?\}\}/g, (x, r) => {
        respostas.push(r);
        return '[...]';
      });
      v = respostas.join(', ') + (v ? '\n' + v : '');
      conta.omissoes++;
    }
    if (f) cartoes.push({ f, v, fUrl: '', vUrl: '' });
  });
  const avisos = [];
  if (conta.omissoes)
    avisos.push(
      conta.omissoes +
        (conta.omissoes === 1 ? ' cartão de omissão virou' : ' cartões de omissão viraram') +
        ' "[...]" na frente e a resposta no verso.'
    );
  if (conta.imagens)
    avisos.push(
      conta.imagens +
        (conta.imagens === 1 ? ' imagem não veio' : ' imagens não vieram') +
        ': o texto do Anki não leva as imagens junto. Dá para pôr depois, cartão por cartão.'
    );
  const nome =
    (baralho.split('::').pop() || '').trim() ||
    String(nomeArquivo || '')
      .replace(/\.[^.]+$/, '')
      .trim();
  return { nome: nome.slice(0, 80), codigo: false, cartoes, avisos };
}

// ---------- não repetir ----------
const chaveCartao = (f, v) =>
  (String(f || '') + '|' + String(v || ''))
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
// as chaves dos cartões que já estão no caderno (texto e, nos importados, a origem)
function chavesDoCaderno(cadId) {
  const set = new Set();
  paginasDe(cadId).forEach((p) =>
    (p.blocos || []).forEach((b) => {
      if (b.t !== 'flashcards') return;
      (b.cards || []).forEach((c) => {
        set.add(chaveCartao(c.f, c.v));
        if (c.imp) set.add(c.imp);
      });
    })
  );
  return set;
}
const chaveImportado = (c) =>
  chaveCartao(c.f, c.v) + (c.fUrl || c.vUrl ? '|' + c.fUrl + '|' + c.vUrl : '');

// ---------- janelas ----------
// 1º passo: escolher o arquivo ou colar o texto
function modalImportarFc() {
  impFc = null;
  abrirModal(
    topoJanela('Importar flashcards') +
      '<div class="col" style="gap:10px">' +
      '<div class="small muted">Use o arquivo do Estudos (.estudos.json) ou um texto com um cartão ' +
      'por linha, a frente e o verso separados por Tab ou ponto e vírgula. No Anki: Arquivo › ' +
      'Exportar › "Notas em texto simples". No Quizlet: Exportar.</div>' +
      '<label class="btn claro">Escolher arquivo<input type="file" ' +
      'accept=".json,.txt,.csv,.tsv,application/json,text/plain" data-carq="fc-importar" ' +
      'class="sr-only"></label>' +
      '<label class="campo">Ou cole o texto aqui<textarea id="fc-imp-txt" rows="6" spellcheck="false" ' +
      'placeholder="O que é mitose?;Divisão que gera 2 células iguais" ' +
      'style="font-family:ui-monospace,Menlo,monospace;font-size:13px"></textarea></label>' +
      '<button class="btn bloco" data-c="fc-imp-ler">Continuar</button></div>'
  );
}
// lê o texto e mostra a prévia
function prepararImportacao(texto, nomeArquivo) {
  let r;
  try {
    r = lerFlashcards(texto, nomeArquivo);
  } catch (e) {
    toast(e.message || 'Não consegui ler esse arquivo');
    return;
  }
  if (!r.cartoes.length) {
    toast('Não achei nenhum cartão. Confira se cada linha tem a frente e o verso.');
    return;
  }
  impFc = r;
  modalPreviaFc();
}
// 2º passo: prévia, caderno e nome da página
function modalPreviaFc() {
  const r = impFc;
  const n = r.cartoes.length;
  const comImg = r.cartoes.filter((c) => c.fUrl || c.vUrl).length;
  const lista = cadernos();
  abrirModal(
    topoJanela('Importar flashcards') +
      '<div class="col" style="gap:10px">' +
      '<div class="bold">' +
      n +
      (n === 1 ? ' cartão encontrado' : ' cartões encontrados') +
      '</div>' +
      '<div class="fc-imp-previa">' +
      r.cartoes
        .slice(0, 3)
        .map(
          (c) =>
            '<div class="fc-imp-item"><b>' +
            esc(c.f || '(imagem)') +
            '</b><span>' +
            esc(c.v || (c.vUrl ? '(imagem)' : '')) +
            '</span></div>'
        )
        .join('') +
      (n > 3 ? '<div class="tiny muted">e mais ' + (n - 3) + '...</div>' : '') +
      '</div>' +
      r.avisos.map((a) => '<div class="aviso-fino small">' + esc(a) + '</div>').join('') +
      (comImg
        ? '<div class="small muted">' +
          comImg +
          (comImg === 1 ? ' cartão tem imagem' : ' cartões têm imagem') +
          ' por link: o app baixa e guarda uma cópia.</div>'
        : '') +
      '<label class="campo">Caderno<select id="fc-imp-cad">' +
      lista
        .map(
          (c, i) =>
            '<option value="' +
            esc(c.id) +
            '"' +
            (i === 0 ? ' selected' : '') +
            '>' +
            esc(c.nome || 'Sem nome') +
            '</option>'
        )
        .join('') +
      '<option value=""' +
      (lista.length ? '' : ' selected') +
      '>+ Caderno novo</option></select></label>' +
      '<label class="campo">Nome da página<input id="fc-imp-nome" maxlength="80" value="' +
      esc(r.nome || 'Flashcards') +
      '"></label>' +
      '<button class="btn bloco" data-c="fc-imp-ok">Importar ' +
      n +
      (n === 1 ? ' cartão' : ' cartões') +
      '</button></div>'
  );
}
// cria um caderno novo para a importação
function cadernoParaImportar(nome) {
  S.cadernos = S.cadernos || [];
  const c = {
    id: uid(),
    nome: (nome || 'Flashcards').slice(0, 60),
    categoriaId: '',
    cor: PALETA[S.cadernos.length % PALETA.length].cor,
    estampa: 'lisa',
    emoji: '📚',
    fotoId: '',
    criadoEm: Date.now(),
    atualizadoEm: Date.now(),
    apagado: false
  };
  S.cadernos.push(c);
  salvar();
  return c.id;
}
// baixa a imagem de um link e guarda (devolve o id do arquivo, ou '' se não deu)
async function imagemDoLink(url) {
  try {
    const resp = await fetch(url);
    const blob = await resp.blob();
    if (!resp.ok || !/^image\//.test(blob.type)) return '';
    const nome = 'imagem.' + blob.type.split('/')[1];
    const meta = await guardarImagem(new File([blob], nome, { type: blob.type }), 1600);
    return meta ? meta.id : '';
  } catch (e) {
    return ''; // o site não deixa baixar, ou o link não funciona
  }
}
// 3º passo: importa
async function importarFlashcards() {
  const r = impFc;
  if (!r) return;
  const nomePag = (($('#fc-imp-nome') || {}).value || '').trim() || r.nome || 'Flashcards';
  let cadId = ($('#fc-imp-cad') || {}).value || '';
  const ja = cadId ? chavesDoCaderno(cadId) : new Set();
  const novos = r.cartoes.filter((c) => {
    const k = chaveImportado(c);
    if (ja.has(k) || ja.has(chaveCartao(c.f, c.v))) return false;
    ja.add(k); // também não repete dentro do próprio arquivo
    return true;
  });
  if (!novos.length) {
    toast('Esses cartões já foram importados neste caderno');
    return;
  }
  const bt = $('[data-c="fc-imp-ok"]');
  if (bt) {
    bt.disabled = true;
    bt.textContent = novos.some((c) => c.fUrl || c.vUrl)
      ? 'Baixando as imagens...'
      : 'Importando...';
  }
  let falhas = 0;
  const cards = [];
  for (const c of novos) {
    const card = { f: c.f, v: c.v, imp: chaveImportado(c) };
    if (c.fUrl) card.fImg = (await imagemDoLink(c.fUrl)) || (falhas++, undefined);
    if (c.vUrl) card.vImg = (await imagemDoLink(c.vUrl)) || (falhas++, undefined);
    if (!card.fImg) delete card.fImg;
    if (!card.vImg) delete card.vImg;
    if (card.f || card.fImg) cards.push(card);
  }
  if (!cadId) cadId = cadernoParaImportar(r.nome || nomePag);
  const p = novaPagina(cadId, nomePag, [{ id: uid(), t: 'flashcards', codigo: r.codigo, cards }]);
  impFc = null;
  fecharModal();
  ir('pagina-' + p.id);
  const repetidos = r.cartoes.length - novos.length;
  toast(
    cards.length +
      (cards.length === 1 ? ' cartão importado' : ' cartões importados') +
      (repetidos ? ' · ' + repetidos + ' já existiam' : '') +
      (falhas ? ' · ' + falhas + (falhas === 1 ? ' imagem não veio' : ' imagens não vieram') : '')
  );
}

// ações dos botões desta parte
Object.assign(acoesCaderno, {
  'fc-importar-abrir': () => modalImportarFc(),
  'fc-imp-ler': () => prepararImportacao(($('#fc-imp-txt') || {}).value || ''),
  'fc-imp-ok': () => importarFlashcards()
});
