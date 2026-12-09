'use strict';
// =====================================================================
// cadernos/pdfs.js: Cadernos: PDFs. Carrega a biblioteca pdf.js quando precisa, desenha as
// páginas de um PDF e importa um PDF inteiro como páginas do caderno.
// =====================================================================

// PDF (pdf.js)
let pdfjs = null;
const pdfDocs = new Map();
// carrega a biblioteca pdf.js só quando precisa
function carregarPdfjs() {
  if (!pdfjs) {
    pdfjs = new Promise((res, rej) => {
      if (window.pdfjsLib) {
        res(window.pdfjsLib);
        return;
      }
      const s = document.createElement('script');
      s.src = 'lib/pdf.min.js';
      s.onload = () => {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
        res(window.pdfjsLib);
      };
      s.onerror = () => {
        pdfjs = null;
        rej(new Error('pdfjs'));
      };
      document.head.appendChild(s);
    });
  }
  return pdfjs;
}
// abre um PDF guardado (lembra os que já abriu)
async function docPdf(arqId) {
  if (pdfDocs.has(arqId)) return pdfDocs.get(arqId);
  const pr = (async () => {
    const lib = await carregarPdfjs();
    const blob = await obterBlob(arqId);
    if (!blob) throw new Error('sem-arquivo');
    const data = new Uint8Array(await blob.arrayBuffer());
    return lib.getDocument({ data }).promise;
  })();
  pdfDocs.set(arqId, pr);
  pr.catch(() => pdfDocs.delete(arqId));
  return pr;
}
// desenha a página do PDF no fundo da folha
async function renderizarPdf(f) {
  const aviso = f.el.querySelector('.pdf-carregando');
  try {
    const doc = await docPdf(f.b.fundo.arquivoId);
    const pg = await doc.getPage(f.b.fundo.pagina);
    const v1 = pg.getViewport({ scale: 1 });
    const dpr = f.dpr,
      g = f.reg || { x: 0, y: 0 };
    const vp = pg.getViewport({ scale: (f.W * dpr) / v1.width });
    const cv = f.fundo;
    if (!f.alocado) {
      f.fundoPronto = false;
      return;
    }
    const regAntes = f.reg;
    const ctx = cv.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, cv.width, cv.height);
    await pg.render({
      canvasContext: ctx,
      viewport: vp,
      transform: [1, 0, 0, 1, -g.x * dpr, -g.y * dpr]
    }).promise;
    if (f.reg !== regAntes) return;
    if (aviso) aviso.remove();
  } catch (e) {
    f.fundoPronto = false;
    if (aviso)
      aviso.textContent =
        e.message === 'sem-arquivo'
          ? 'PDF indisponível (sem internet?)'
          : 'Não deu para abrir este PDF';
  }
}

// ---------- Importar PDF ----------
async function importarPdf(file) {
  toast('Abrindo PDF…');
  let lib;
  try {
    lib = await carregarPdfjs();
  } catch (e) {
    toast('Não foi possível carregar o leitor de PDF');
    return null;
  }
  const meta = await adicionarArquivo(file);
  if (!meta) return null;
  try {
    const doc = await docPdf(meta.id);
    const n = Math.min(doc.numPages, 300);
    const blocos = [];
    for (let i = 1; i <= n; i++) {
      const pg = await doc.getPage(i);
      const v = pg.getViewport({ scale: 1 });
      blocos.push({
        id: uid(),
        t: 'folha',
        modelo: 'lisa',
        prop: Math.round((v.height / v.width) * 1000) / 1000,
        fundo: { arquivoId: meta.id, pagina: i, nome: meta.nome },
        tracos: [],
        adesivos: []
      });
    }
    if (doc.numPages > 300) toast('Importei as primeiras 300 páginas');
    void lib;
    return { meta, blocos };
  } catch (e) {
    toast('Esse PDF não abriu. Ele pode estar protegido por senha.');
    return null;
  }
}
