'use strict';
// =====================================================================
// cadernos/banco.js: Cadernos: o banco do aparelho (IndexedDB). Abre o banco, cria e grava
// páginas, guarda os arquivos (PDF, imagem, áudio) e reduz imagens grandes. Os dados dos
// cadernos (nome, capa) ficam no estado S; as páginas e os arquivos ficam aqui.
// =====================================================================

let db = null,
  usuario = 'local',
  pronto = false,
  carregando = null;
const paginas = new Map();
const memBlobs = new Map();
const urls = new Map();
let sujas = new Set();
let ultimoPull = 0;

// abre (ou cria) o banco do aparelho, com as "gavetas" paginas, arqmeta, arqblob e meta
function abrirDB(nome) {
  return new Promise((res, rej) => {
    let r;
    try {
      r = indexedDB.open(nome, 1);
    } catch (e) {
      rej(e);
      return;
    }
    r.onupgradeneeded = () => {
      const d = r.result;
      ['paginas', 'arqmeta', 'arqblob'].forEach((s) => {
        if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: 'id' });
      });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
// faz um pedido ao banco e devolve uma promessa com o resultado
const req = (store, mode, fn) =>
  new Promise((res, rej) => {
    if (!db) {
      res(undefined);
      return;
    }
    try {
      const t = db.transaction(store, mode);
      const r = fn(t.objectStore(store));
      t.oncomplete = () => res(r ? r.result : undefined);
      t.onerror = () => rej(t.error);
    } catch (e) {
      rej(e);
    }
  });
// lê um item de uma gaveta do banco
const idbGet = (s, k) => req(s, 'readonly', (o) => o.get(k));
// lê todos os itens de uma gaveta do banco
const idbAll = (s) => req(s, 'readonly', (o) => o.getAll());
// grava (ou troca) um item numa gaveta do banco
const idbPut = (s, v) => req(s, 'readwrite', (o) => o.put(v)).catch(() => {});

// abre o banco do usuário (ou "local") e carrega as páginas na memória; depois sincroniza
async function iniciarCadernos(uidUsuario) {
  const alvo = uidUsuario || 'local';
  if (pronto && usuario === alvo) return;
  if (carregando && usuario === alvo) return carregando;
  usuario = alvo;
  pronto = false;
  paginas.clear();
  sujas = new Set();
  ultimoPull = 0;
  urls.forEach((u) => URL.revokeObjectURL(u));
  urls.clear();
  pdfDocs.clear();
  carregando = (async () => {
    try {
      db = await abrirDB('estudos-' + alvo);
    } catch (e) {
      db = null;
    }
    try {
      const lista = (await idbAll('paginas')) || [];
      lista.forEach((p) => paginas.set(p.id, p));
      const m1 = await idbGet('meta', 'sujas');
      if (m1 && Array.isArray(m1.v)) sujas = new Set(m1.v);
      const m2 = await idbGet('meta', 'ultimoPull');
      if (m2) ultimoPull = m2.v || 0;
    } catch (e) {
      /* começa vazio */
    }
    pronto = true;
    carregando = null;
    if (rota() === 'cadernos') render();
    // o Início, a revisão e a tela do assunto (1.14) mostram os cartões para hoje, que só existem depois de carregar
    else if (rota() === 'inicio' || rota() === 'revisao' || rota() === 'assunto') renderSuave();
    sincronizar();
    reenviarArquivos();
  })();
  return carregando;
}

// guarda a lista de páginas que ainda não foram enviadas para a nuvem
function guardarSujas() {
  idbPut('meta', { k: 'sujas', v: Array.from(sujas) });
}

// ---------- Páginas ----------
// páginas do caderno na ordem; as fixadas no topo vêm primeiro (1.14)
function paginasDe(cadId) {
  return Array.from(paginas.values())
    .filter((p) => p.cadernoId === cadId && !p.apagado)
    .sort(
      (a, b) =>
        (b.fixada ? 1 : 0) - (a.fixada ? 1 : 0) || a.ordem - b.ordem || a.criadoEm - b.criadoEm
    );
}
// cria uma página nova no fim do caderno e grava
function novaPagina(cadId, titulo, blocos) {
  const lista = paginasDe(cadId);
  const p = {
    id: uid(),
    cadernoId: cadId,
    titulo: titulo || '',
    ordem: lista.length ? lista[lista.length - 1].ordem + 1 : 1,
    blocos: blocos || [{ id: uid(), t: 'texto', html: '' }],
    criadoEm: Date.now(),
    atualizadoEm: Date.now(),
    apagado: false
  };
  paginas.set(p.id, p);
  gravarPagina(p);
  tocarCaderno(cadId);
  return p;
}
// grava a página no banco e marca para enviar à nuvem
function gravarPagina(p) {
  p.atualizadoEm = Date.now();
  idbPut('paginas', p);
  sujas.add(p.id);
  guardarSujas();
  agendarEnvio();
}
let tGravar = null,
  paginaPendente = null;
// grava a página daqui a pouco (espera a pessoa parar de digitar)
function gravarDepois(p) {
  paginaPendente = p;
  clearTimeout(tGravar);
  tGravar = setTimeout(() => {
    if (paginaPendente) gravarPagina(paginaPendente);
    paginaPendente = null;
  }, 700);
}
// grava já o que estava esperando (ao sair da página ou fechar o app)
function gravarAgora() {
  lerTextosAbertos();
  if (paginaPendente) {
    clearTimeout(tGravar);
    gravarPagina(paginaPendente);
    paginaPendente = null;
  }
}

// ---------- Cadernos (metadados ficam no estado principal e sincronizam com ele) ----------
const cadernos = () => (S.cadernos || []).filter((c) => !c.apagado);
// acha um caderno pelo id (inclusive apagado)
const acharCaderno = (id) => (S.cadernos || []).find((c) => c.id === id);
// marca o caderno como alterado agora (para sincronizar)
function tocarCaderno(id) {
  const c = acharCaderno(id);
  if (c) {
    c.atualizadoEm = Date.now();
    salvar();
  }
}

// ---------- Arquivos (PDF, imagens, áudio, qualquer arquivo) ----------
async function adicionarArquivo(file, nome) {
  if (file.size > LIMITE_ARQUIVO) {
    toast('Arquivo muito grande (máximo 50 MB)');
    return null;
  }
  const id = uid();
  const meta = {
    id,
    nome: nome || file.name || 'arquivo',
    tipo: file.type || 'application/octet-stream',
    tamanho: file.size,
    enviado: false,
    criadoEm: Date.now()
  };
  if (db) {
    await idbPut('arqblob', { id, blob: file });
    await idbPut('arqmeta', meta);
  } else memBlobs.set(id, file);
  enviarArquivo(meta);
  return meta;
}
// envia um arquivo para o Supabase (bucket "arquivos"), se ainda não foi
async function enviarArquivo(meta) {
  const Sy = Sync;
  if (!Sy.cli || !Sy.user || meta.enviado) return;
  try {
    const reg = await idbGet('arqblob', meta.id);
    const blob = reg ? reg.blob : memBlobs.get(meta.id);
    if (!blob) return;
    const { error } = await Sy.cli.storage
      .from('arquivos')
      .upload(Sy.user.id + '/' + meta.id, blob, { upsert: true, contentType: meta.tipo });
    if (error) throw error;
    meta.enviado = true;
    idbPut('arqmeta', meta);
  } catch (e) {
    /* tenta de novo depois */
  }
}
// tenta de novo enviar os arquivos que ficaram para trás
async function reenviarArquivos() {
  const Sy = Sync;
  if (!Sy.cli || !Sy.user || !db) return;
  const metas = (await idbAll('arqmeta')) || [];
  for (const m of metas) if (!m.enviado) await enviarArquivo(m);
}
// pega o conteúdo de um arquivo: do banco, da memória ou baixando da nuvem
async function obterBlob(id) {
  const reg = await idbGet('arqblob', id).catch(() => null);
  if (reg && reg.blob) return reg.blob;
  if (memBlobs.has(id)) return memBlobs.get(id);
  const Sy = Sync;
  if (Sy.cli && Sy.user) {
    try {
      const { data, error } = await Sy.cli.storage.from('arquivos').download(Sy.user.id + '/' + id);
      if (error) throw error;
      if (data) {
        idbPut('arqblob', { id, blob: data });
        return data;
      }
    } catch (e) {
      /* sem conexão */
    }
  }
  return null;
}
// endereço temporário (blob:) para mostrar um arquivo na tela
async function urlDe(id) {
  if (urls.has(id)) return urls.get(id);
  const b = await obterBlob(id);
  if (!b) return null;
  const u = URL.createObjectURL(b);
  urls.set(id, u);
  return u;
}
// tamanho em bytes -> "1,2 MB" ou "300 KB"
const tamanhoTxt = (n) =>
  n > 1048576
    ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB'
    : Math.max(1, Math.round(n / 1024)) + ' KB';

// diminui fotos grandes antes de guardar (para não ocupar espaço demais)
async function reduzirImagem(file, max) {
  try {
    if (!/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type) || file.size < 400 * 1024)
      return file;
    const url = URL.createObjectURL(file);
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const esc2 = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement('canvas');
    cv.width = Math.round(img.naturalWidth * esc2);
    cv.height = Math.round(img.naturalHeight * esc2);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.85));
    return blob
      ? new File([blob], (file.name || 'imagem').replace(/\.\w+$/, '') + '.jpg', {
          type: 'image/jpeg'
        })
      : file;
  } catch (e) {
    return file;
  }
}
