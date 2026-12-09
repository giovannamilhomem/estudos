'use strict';
// =====================================================================
// cadernos/janelas.js: Cadernos: janelas (modais) de capa do caderno, inserir bloco, escolher
// adesivo, link ou vídeo e gravar áudio.
// =====================================================================

let rasc = null;
// janela da capa: nome, categoria, emoji, cor, estampa ou foto
function modalCapa() {
  const c = rasc;
  let h = topoJanela(c.novo ? 'Novo caderno' : 'Capa do caderno');
  h +=
    '<div style="display:flex;justify-content:center"><div id="capa-previa" style="width:150px">' +
    capaHTML(Object.assign({}, c, { nome: c.nome || 'Nome do caderno' }), true) +
    '</div></div>';
  h +=
    '<label class="campo">Nome<input data-rc="nome" value="' +
    esc(c.nome) +
    '" placeholder="Ex.: TCC"></label>';
  h +=
    '<label class="campo">Categoria<select data-rc="categoriaId"><option value="">Nenhuma</option>' +
    (S.categorias || [])
      .map(
        (k) =>
          '<option value="' +
          k.id +
          '" ' +
          (k.id === c.categoriaId ? 'selected' : '') +
          '>' +
          esc(k.nome) +
          '</option>'
      )
      .join('') +
    '</select></label>';
  h +=
    '<div class="campo">Ícone (emoji)<div class="row"><span class="emoji-atual" id="emoji-atual">' +
    esc(c.emoji || '—') +
    '</span>' +
    '<input data-rc="emoji" placeholder="Toque e escolha no teclado de emojis" aria-label="Emoji" style="flex:1">' +
    '</div><div class="emojis">' +
    EMOJIS_PADRAO.map(
      (e) =>
        '<button type="button" class="' +
        (c.emoji === e ? 'on' : '') +
        '" data-c="rc-emoji" data-v="' +
        e +
        '">' +
        e +
        '</button>'
    ).join('') +
    '<button type="button" data-c="rc-emoji" data-v="" style="font-size:12px">Sem</button></div></div>';
  h +=
    '<div class="campo">Cor<div class="cores">' +
    PALETA.map(
      (p) =>
        '<button type="button" class="' +
        (c.cor === p.cor ? 'on' : '') +
        '" style="background:' +
        p.cor +
        '" data-c="rc-cor" data-v="' +
        p.cor +
        '" aria-label="' +
        p.nome +
        '"></button>'
    ).join('') +
    '</div></div>';
  h +=
    '<div class="campo">Estampa<div class="seg seg-3">' +
    ESTAMPAS.map(
      (e) =>
        '<button type="button" class="' +
        (c.estampa === e[0] ? 'on' : '') +
        '" data-c="rc-estampa" data-v="' +
        e[0] +
        '">' +
        e[1] +
        '</button>'
    ).join('') +
    '</div></div>';
  if (c.estampa === 'foto')
    h +=
      '<label class="btn peq contorno" style="align-self:flex-start">' +
      svg(IC.imagem, 16) +
      (c.fotoId ? 'Trocar foto' : 'Escolher foto') +
      '<input type="file" accept="image/*" class="sr-only" data-carq="capa-foto"></label>';
  h += '<button class="btn bloco" data-c="salvar-capa">Salvar</button>';
  if (!c.novo)
    h += '<button class="btn perigo bloco" data-c="apagar-caderno">Apagar caderno</button>';
  abrirModal(h);
  hidratarCapas();
}
// copia os campos da janela da capa para o rascunho
function lerRasc() {
  if (!rasc) return;
  const n = $('[data-rc="nome"]');
  if (n) rasc.nome = n.value;
  const k = $('[data-rc="categoriaId"]');
  if (k) rasc.categoriaId = k.value;
}

// janela de inserir bloco (texto, folha, anexos, código, estudar)
function modalInserir() {
  lerTextosAbertos();
  const sec = (titulo, itens) =>
    '<div class="tiny bold muted">' +
    titulo +
    '</div><div class="ins-grade">' +
    itens
      .map(
        (i) =>
          (i[3]
            ? '<label class="ins ' + i[2] + '">'
            : '<button class="ins ' + i[2] + '" data-c="ins" data-v="' + i[0] + '">') +
          svg(IC[i[4] || i[0]], 20) +
          '<span>' +
          i[1] +
          '</span>' +
          (i[3]
            ? '<input type="file" class="sr-only" ' + i[3] + ' data-carq="' + i[0] + '"></label>'
            : '</button>')
      )
      .join('') +
    '</div>';
  let h = topoJanela('Inserir');
  h += sec('Escrever', [
    ['texto', 'Texto', 'roxo'],
    ['folha', 'Folha para escrever', 'roxo']
  ]);
  h +=
    '<div class="tiny muted" style="margin-top:-4px">Modelo da folha: ' +
    MODELOS.map(
      (m) =>
        '<button class="chip-mod" data-c="ins-folha" data-v="' + m[0] + '">' + m[1] + '</button>'
    ).join(' ') +
    '</div>';
  h += sec('Anexar', [
    ['pdf', 'PDF', 'verde', 'accept="application/pdf,.pdf"'],
    ['imagem', 'Imagem', 'verde', 'accept="image/*"'],
    ['camera', 'Escanear folha', 'verde', 'accept="image/*" capture="environment"'],
    ['arquivo', 'Qualquer arquivo', 'verde', 'multiple'],
    ['audio', 'Gravar áudio', 'verde'],
    ['link', 'Link ou vídeo', 'verde']
  ]);
  h += sec('Programação', [
    ['codigo', 'Código', 'roxo'],
    ['desafio', 'Desafio de código', 'roxo'],
    ['flashcod', 'Flashcards de código', 'roxo', '', 'flash']
  ]);
  h += sec('Estudar e criar', [
    ['mapa', 'Mapa mental', 'amarelo'],
    ['flashcards', 'Flashcards', 'amarelo', '', 'flash'],
    ['quiz', 'Questionário', 'amarelo'],
    ['checklist', 'Checklist', 'rosa', '', 'check'],
    ['tabela', 'Tabela', 'rosa'],
    ['adesivo', 'Adesivos', 'rosa']
  ]);
  abrirModal(h);
}

// janela de escolher adesivo (emoji)
function modalAdesivo() {
  abrirModal(
    topoJanela('Escolher adesivo') +
      '<label class="campo">Qualquer emoji do teclado<input data-adesivo-input placeholder="Toque e escolha um emoji">' +
      '</label>' +
      '<div class="emojis">' +
      [
        '⭐',
        '❤️',
        '✅',
        '❗',
        '❓',
        '💡',
        '📌',
        '🔥',
        '🎯',
        '📝',
        '👀',
        '😊',
        '🥳',
        '🌸',
        '☕',
        '🧠'
      ]
        .map(
          (e) => '<button type="button" data-c="usar-adesivo" data-v="' + e + '">' + e + '</button>'
        )
        .join('') +
      '</div>' +
      '<div class="small muted">Depois toque na folha onde quer colar. A borracha remove adesivos.</div>'
  );
}

// janela de colar um link ou vídeo
function modalLink() {
  abrirModal(
    topoJanela('Link ou vídeo') +
      '<form class="col" data-cform="link">' +
      '<label class="campo">Endereço<input name="url" type="text" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="https://..." required>' +
      '</label>' +
      '<label class="campo">Nome (opcional)<input name="titulo" placeholder="Ex.: Aula no YouTube">' +
      '</label><button class="btn bloco" type="submit">Adicionar</button>' +
      '</form>'
  );
}

// gravação de áudio
let gravador = null;
// janela de gravar áudio
function modalAudio() {
  abrirModal(
    topoJanela('Gravar áudio', { fechar: 'data-c="cancelar-audio"' }) +
      '<div class="col" style="align-items:center;gap:14px;padding:10px 0">' +
      '<div class="display" style="font-size:40px" id="audio-tempo">00:00</div>' +
      '<button class="btn" data-c="gravar" id="btn-gravar" style="min-width:180px">' +
      svg(IC.audio, 18) +
      'Começar a gravar</button>' +
      '<div class="small muted" id="audio-info">O áudio fica salvo nesta página.</div>' +
      '</div>'
  );
}
// começa ou termina a gravação do áudio
async function alternarGravacao() {
  const btn = $('#btn-gravar');
  if (gravador && gravador.rec.state === 'recording') {
    gravador.rec.stop();
    if (btn) btn.disabled = true;
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const tipos = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
    const tipo =
      tipos.find(
        (t) =>
          window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)
      ) || '';
    const rec = new MediaRecorder(stream, tipo ? { mimeType: tipo } : undefined);
    const partes = [];
    const inicio = Date.now();
    gravador = {
      rec,
      stream,
      timer: setInterval(() => {
        const s = Math.floor((Date.now() - inicio) / 1000);
        const el = $('#audio-tempo');
        if (el)
          el.textContent =
            String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      }, 300),
      cancelado: false
    };
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size) partes.push(ev.data);
    };
    rec.onstop = async () => {
      clearInterval(gravador.timer);
      stream.getTracks().forEach((t) => t.stop());
      const cancel = gravador.cancelado;
      gravador = null;
      if (cancel || !partes.length) return;
      const mt = rec.mimeType || tipo || 'audio/webm';
      const ext = /mp4/.test(mt) ? 'm4a' : /ogg/.test(mt) ? 'ogg' : 'webm';
      const d = new Date();
      const nome =
        'Áudio ' +
        d.getDate() +
        '-' +
        (d.getMonth() + 1) +
        ' ' +
        String(d.getHours()).padStart(2, '0') +
        'h' +
        String(d.getMinutes()).padStart(2, '0') +
        '.' +
        ext;
      const meta = await adicionarArquivo(new File(partes, nome, { type: mt }), nome);
      if (meta)
        inserirBlocos([
          {
            id: uid(),
            t: 'audio',
            arquivoId: meta.id,
            nome: nome.replace(/\.\w+$/, ''),
            tamanho: meta.tamanho
          }
        ]);
    };
    rec.start(1000);
    if (btn) btn.innerHTML = svg(I.stop, 18) + 'Parar e salvar';
    const info = $('#audio-info');
    if (info) info.textContent = 'Gravando…';
  } catch (e) {
    const info = $('#audio-info');
    if (info)
      info.textContent = 'Não foi possível usar o microfone. Verifique a permissão do navegador.';
  }
}

// ações dos botões desta parte
Object.assign(acoesCaderno, {
  'novo-caderno': () => {
    rasc = {
      novo: true,
      id: uid(),
      nome: '',
      categoriaId: '',
      cor: PALETA[(S.cadernos || []).length % PALETA.length].cor,
      estampa: 'lisa',
      emoji: '📚',
      fotoId: ''
    };
    modalCapa();
  },
  'editar-capa': (el) => {
    const c = acharCaderno(el.dataset.id);
    if (!c) return;
    rasc = JSON.parse(JSON.stringify(c));
    modalCapa();
  },
  'rc-emoji': (el) => {
    lerRasc();
    rasc.emoji = el.dataset.v;
    modalCapa();
  },
  'rc-cor': (el) => {
    lerRasc();
    rasc.cor = el.dataset.v;
    modalCapa();
  },
  'rc-estampa': (el) => {
    lerRasc();
    rasc.estampa = el.dataset.v;
    modalCapa();
  },
  'salvar-capa': () => {
    lerRasc();
    const c = rasc;
    c.nome = (c.nome || '').trim();
    if (!c.nome) {
      toast('Dê um nome para o caderno');
      return;
    }
    S.cadernos = S.cadernos || [];
    const limpo = {
      id: c.id,
      nome: c.nome.slice(0, 60),
      categoriaId: c.categoriaId || '',
      cor: c.cor,
      estampa: c.estampa,
      emoji: c.emoji || '',
      fotoId: c.fotoId || '',
      criadoEm: c.criadoEm || Date.now(),
      atualizadoEm: Date.now(),
      apagado: false
    };
    const i = S.cadernos.findIndex((x) => x.id === c.id);
    if (i >= 0) S.cadernos[i] = limpo;
    else S.cadernos.push(limpo);
    salvar();
    fecharModal();
    if (c.novo) ir('caderno-' + c.id);
    else render();
  },
  'apagar-caderno': async () => {
    const c = rasc;
    if (
      !(await confirmar('Apagar o caderno "' + c.nome + '" e todas as páginas?', 'Apagar caderno'))
    ) {
      modalCapa();
      return;
    }
    const real = acharCaderno(c.id);
    if (real) {
      real.apagado = true;
      real.atualizadoEm = Date.now();
    }
    paginasDe(c.id).forEach((p) => {
      p.apagado = true;
      gravarPagina(p);
    });
    salvar();
    fecharModal();
    ir('cadernos');
  },
  'escolher-adesivo': () => modalAdesivo(),
  'usar-adesivo': (el) => {
    uiCaderno.emoji = el.dataset.v;
    uiCaderno.adesSel = { k: 'emoji', e: el.dataset.v };
    uiCaderno.ferr = 'adesivo';
    uiCaderno.modo = 'escrever';
    guardarUi();
    fecharModal();
    rerenderPagina();
  },
  'inserir': () => modalInserir(),
  'ins': (el) => {
    const v = el.dataset.v;
    if (v === 'texto') inserirBlocos([{ id: uid(), t: 'texto', html: '' }]);
    else if (v === 'folha')
      inserirBlocos([
        { id: uid(), t: 'folha', modelo: 'pautada', prop: 1.414, tracos: [], adesivos: [] }
      ]);
    else if (v === 'audio') modalAudio();
    else if (v === 'link') modalLink();
    else if (v === 'flashcards')
      inserirBlocos([{ id: uid(), t: 'flashcards', cards: [{ f: '', v: '' }] }]);
    else if (v === 'mapa') {
      uiCaderno.modo = 'digitar';
      guardarUi();
      const m = novoMapa();
      mapaUi[m.id + ':lista'] = true;
      inserirBlocos([m]);
    } else if (v === 'codigo') {
      uiCaderno.modo = 'digitar';
      guardarUi();
      inserirBlocos([
        { id: uid(), t: 'codigo', lang: uiCaderno.ultimaLang || 'python', codigo: '' }
      ]);
    } else if (v === 'desafio') {
      uiCaderno.modo = 'digitar';
      guardarUi();
      inserirBlocos([
        {
          id: uid(),
          t: 'desafio',
          lang: uiCaderno.ultimaLang === 'javascript' ? 'javascript' : 'python',
          enunciado: '',
          codigo: '',
          esperado: ''
        }
      ]);
    } else if (v === 'flashcod')
      inserirBlocos([{ id: uid(), t: 'flashcards', codigo: true, cards: [{ f: '', v: '' }] }]);
    else if (v === 'quiz')
      inserirBlocos([
        {
          id: uid(),
          t: 'quiz',
          titulo: '',
          perguntas: [{ p: '', opcoes: ['', '', '', ''], certa: 0 }]
        }
      ]);
    else if (v === 'checklist')
      inserirBlocos([{ id: uid(), t: 'checklist', itens: [{ t: '', ok: false }] }]);
    else if (v === 'tabela')
      inserirBlocos([
        {
          id: uid(),
          t: 'tabela',
          linhas: [
            ['', '', ''],
            ['', '', ''],
            ['', '', '']
          ]
        }
      ]);
    else if (v === 'adesivo') {
      uiCaderno.modo = 'escrever';
      uiCaderno.ferr = 'adesivo';
      guardarUi();
      if (editando && !editando.blocos.some((b) => b.t === 'folha'))
        inserirBlocos([
          { id: uid(), t: 'folha', modelo: 'lisa', prop: 1.414, tracos: [], adesivos: [] }
        ]);
      else {
        fecharModal();
        rerenderPagina();
      }
      modalAdesivo();
    }
  },
  'ins-folha': (el) => {
    uiCaderno.modo = 'escrever';
    guardarUi();
    inserirBlocos([
      { id: uid(), t: 'folha', modelo: el.dataset.v, prop: 1.414, tracos: [], adesivos: [] }
    ]);
  },
  'gravar': () => alternarGravacao(),
  'cancelar-audio': () => {
    if (gravador) {
      gravador.cancelado = true;
      try {
        gravador.rec.stop();
      } catch (e) {
        /* */
      }
    }
    fecharModal();
  }
});
