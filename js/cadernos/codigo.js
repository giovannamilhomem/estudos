'use strict';
// =====================================================================
// cadernos/codigo.js: Cadernos: blocos de código. Editor com cores (highlight.js), "Ver a
// página" (junta HTML, CSS e JavaScript num quadro isolado) e "Rodar" JavaScript e Python.
// =====================================================================

// HTML do editor de código: linguagem, botões, números das linhas e saída
function editorCodigo(b, comBarra) {
  const lang = b.lang || 'python';
  const linhas = String(b.codigo || '').split('\n').length;
  const opcoes = (comBarra ? LINGUAGENS : LINGUAGENS.filter((l) => RODA[l[0]]))
    .map(
      (l) =>
        '<option value="' +
        l[0] +
        '" ' +
        (l[0] === lang ? 'selected' : '') +
        '>' +
        l[1] +
        '</option>'
    )
    .join('');
  let h =
    '<div class="code-topo"><select data-campo="code-lang" data-id="' +
    b.id +
    '" aria-label="Linguagem">' +
    opcoes +
    '</select><span class="spacer"></span>';
  if (comBarra) {
    h +=
      '<button class="btn peq claro" data-c="code-copiar" data-id="' +
      b.id +
      '">' +
      svg(IC.copiar, 14) +
      'Copiar</button>' +
      (VP_LANGS[lang]
        ? '<button class="btn peq claro" data-c="vp-abrir" data-id="' +
          b.id +
          '">' +
          svg(IC.olho, 14) +
          'Ver a página</button>'
        : '') +
      (RODA[lang]
        ? '<button class="btn peq amarelo" data-c="code-rodar" data-id="' +
          b.id +
          '">' +
          svg(IC.rodar, 14) +
          'Rodar</button>'
        : '');
  } else {
    h +=
      '<button class="btn peq claro" data-c="code-rodar" data-id="' +
      b.id +
      '">' +
      svg(IC.rodar, 14) +
      'Testar</button>';
  }
  h += '</div>';
  h +=
    '<div class="code-ed"><div class="code-gutter" aria-hidden="true" data-gutter="' +
    b.id +
    '">' +
    Array.from({ length: linhas }, (_, i) => i + 1).join('<br>') +
    '</div>' +
    '<div class="code-area" data-code-area="' +
    b.id +
    '"><pre class="code-hl" aria-hidden="true"><code class="hljs" data-hl="' +
    b.id +
    '">' +
    esc(b.codigo || '') +
    '\n</code></pre>' +
    '<textarea class="code-in" data-code="' +
    b.id +
    '" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="Código" placeholder="' +
    (lang === 'python' ? 'print(&quot;olá&quot;)' : 'Escreva seu código aqui') +
    '">' +
    esc(b.codigo || '') +
    '</textarea></div></div>';
  if (b.saida)
    h +=
      '<pre class="code-saida' +
      (b.saida.erro ? ' erro-saida' : '') +
      '" data-saida="' +
      b.id +
      '">' +
      esc(b.saida.texto || '(sem saída)') +
      '</pre>';
  else h += '<pre class="code-saida" data-saida="' + b.id + '" hidden></pre>';
  if (comBarra && vpAbertos.has(b.id)) h += caixaVerPagina(b.id);
  return h;
}

// ---------- Ver a página (1.9.0): junta os blocos de HTML, CSS e JavaScript da página num documento só e mostra o resultado numa caixinha isolada (iframe com sandbox) ----------
const VP_LANGS = { xml: true, css: true, javascript: true };
const vpAbertos = new Set();
// HTML da caixa "Resultado" do Ver a página
function caixaVerPagina(id) {
  return (
    '<div class="vp" data-vp="' +
    id +
    '"><div class="vp-topo"><span class="bold small">Resultado</span><span class="spacer"></span>' +
    '<button class="btn peq claro" data-c="vp-atualizar" data-id="' +
    id +
    '" aria-label="Atualizar o resultado">' +
    svg(IC.atualizar, 14) +
    '<span class="vp-rot">Atualizar</span></button>' +
    '<button class="icon-btn mini" data-c="vp-fechar" data-id="' +
    id +
    '" aria-label="Fechar o resultado">' +
    svg(I.x, 14) +
    '</button></div>' +
    '<iframe class="vp-quadro" sandbox="allow-scripts allow-forms" title="Resultado da página" referrerpolicy="no-referrer">' +
    '</iframe>' +
    '<div class="tiny muted vp-dica" data-vp-info="' +
    id +
    '"></div>' +
    '<pre class="code-saida vp-console" data-vp-console="' +
    id +
    '" hidden></pre></div>'
  );
}
// monta o documento: HTML (head e body, se tiver), depois o CSS e, no fim do body, cada bloco de JavaScript
function montarDocPagina() {
  const blocos = (editando ? editando.blocos : []).filter((b) => b.t === 'codigo');
  const de = (l) =>
    blocos.filter((b) => (b.lang || 'python') === l).map((b) => String(b.codigo || ''));
  const htmls = de('xml'),
    csss = de('css'),
    jss = de('javascript');
  let cabeca = '',
    corpo = htmls.join('\n');
  corpo = corpo
    .replace(/<!doctype[^>]*>/gi, '')
    .replace(/<head[^>]*>([\s\S]*?)<\/head>/gi, (m, dentro) => {
      cabeca += dentro;
      return '';
    })
    .replace(/<\/?(html|body)\b[^>]*>/gi, '');
  const semFechar = (t, tag) => t.replace(new RegExp('<\\/(' + tag + ')', 'gi'), '<\\/$1');
  const linhas = (t) => t.split('\n').length - 1;
  // o script que pega o console.log fica numa linha só, para a conta das linhas dos erros dar certo
  const MARCA = '__ESTUDOS_INICIOS__';
  let doc =
    '<!doctype html><html><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<script>' +
    MARCA +
    '<\/script>' +
    cabeca +
    (csss.length ? '<style>' + semFechar(csss.join('\n'), 'style') + '</style>' : '') +
    '</head><body>' +
    corpo;
  const inicios = [];
  jss.forEach((c, i) => {
    doc += '\n<script>';
    inicios.push([linhas(doc) + 1, linhas(c) + 1, jss.length > 1 ? i + 1 : 0]);
    doc += semFechar(c, 'script') + '\n<\/script>';
  });
  doc += '\n</body></html>';
  const captura =
    'const __I=' +
    JSON.stringify(inicios) +
    ';' +
    'const P=(t,x)=>parent.postMessage({__estudosVp:1,tipo:t,txt:x},"*");' +
    'const F=a=>a.map(v=>{if(typeof v==="string")return v;try{return JSON.stringify(v)}catch(e){return String(v)}}).join(" ");' +
    'console.log=(...a)=>P("log",F(a));console.info=console.log;console.warn=console.log;console.error=(...a)=>P("erro",F(a));' +
    'window.alert=m=>P("log","alert: "+String(m));window.prompt=()=>null;window.confirm=()=>false;' +
    'window.onerror=(m,s,l)=>{let o="";const b=__I.find(x=>l>=x[0]&&l<x[0]+x[1]);if(b)o=" (linha "+(l-b[0]+1)+(b[2]?" do "+b[2]+"º bloco de JavaScript":"")+")";P("erro",String(m)+o);return true};' +
    'window.addEventListener("unhandledrejection",e=>P("erro",String(e.reason)));';
  return {
    doc: doc.replace(MARCA, captura),
    n: { html: htmls.length, css: csss.length, js: jss.length }
  };
}
// monta a página com os blocos e mostra no quadro do Ver a página
function vpAtualizar(id) {
  const box = document.querySelector('[data-vp="' + id + '"]');
  if (!box) return;
  lerTextosAbertos();
  const fr = box.querySelector('iframe'),
    cons = box.querySelector('[data-vp-console]'),
    info = box.querySelector('[data-vp-info]');
  const m = montarDocPagina();
  const partes = [
    [m.n.html, 'HTML'],
    [m.n.css, 'CSS'],
    [m.n.js, 'JavaScript']
  ]
    .filter((x) => x[0])
    .map((x) => x[0] + ' de ' + x[1]);
  info.textContent = partes.length
    ? 'Juntei os blocos desta página: ' + partes.join(', ') + '.'
    : 'Esta página ainda não tem blocos de HTML, CSS ou JavaScript.';
  const linhas = [];
  let erro = false;
  cons.hidden = true;
  cons.textContent = '';
  cons.className = 'code-saida vp-console';
  if (fr._ouvir) window.removeEventListener('message', fr._ouvir);
  fr._ouvir = (ev) => {
    if (ev.source !== fr.contentWindow || !ev.data || ev.data.__estudosVp !== 1) return;
    if (ev.data.tipo === 'erro') erro = true;
    linhas.push(String(ev.data.txt));
    if (linhas.length > 300) linhas.splice(0, linhas.length - 300);
    cons.hidden = false;
    cons.textContent = linhas.join('\n');
    cons.className = 'code-saida vp-console' + (erro ? ' erro-saida' : '');
  };
  window.addEventListener('message', fr._ouvir);
  fr.srcdoc = m.doc;
}
// atualiza as caixas do Ver a página que estiverem abertas
function vpMontar() {
  vpAbertos.forEach((id) => {
    if (document.querySelector('[data-vp="' + id + '"]')) vpAtualizar(id);
  });
}

let hljsPronto = null;
// carrega a biblioteca de cores do código (highlight.js) só quando precisa
function carregarHljs() {
  if (!hljsPronto) {
    hljsPronto = new Promise((res) => {
      if (window.hljs) {
        res(window.hljs);
        return;
      }
      const sc = document.createElement('script');
      sc.src = 'lib/highlight.min.js';
      sc.onload = () => res(window.hljs || null);
      sc.onerror = () => {
        hljsPronto = null;
        res(null);
      };
      document.head.appendChild(sc);
    });
  }
  return hljsPronto;
}
// pinta o código do bloco com as cores da linguagem
function colorir(id) {
  const b = acharBloco(id);
  if (!b) return;
  const el = document.querySelector('[data-hl="' + id + '"]');
  const ta = document.querySelector('[data-code="' + id + '"]');
  const g = document.querySelector('[data-gutter="' + id + '"]');
  if (!el || !ta) return;
  const codigo = ta.value;
  const lang = b.lang || 'python';
  let html = esc(codigo);
  if (window.hljs && lang !== 'plaintext' && window.hljs.getLanguage(lang)) {
    try {
      html = window.hljs.highlight(codigo, { language: lang, ignoreIllegals: true }).value;
    } catch (e) {
      /* sem cor */
    }
  }
  el.innerHTML = html + '\n';
  if (g)
    g.innerHTML = Array.from({ length: codigo.split('\n').length }, (_, i) => i + 1).join('<br>');
  ajustarCodigo(id);
}
// ajusta a altura do editor e os números das linhas
function ajustarCodigo(id) {
  const ta = document.querySelector('[data-code="' + id + '"]');
  const area = document.querySelector('[data-code-area="' + id + '"]');
  if (!ta || !area) return;
  const pre = area.querySelector('.code-hl');
  pre.style.width = 'auto';
  pre.style.height = 'auto';
  ta.style.height = '0px';
  ta.style.width = '0px';
  const w = Math.max(area.clientWidth, pre.scrollWidth, ta.scrollWidth);
  const h = Math.max(pre.scrollHeight, ta.scrollHeight, 44);
  ta.style.width = w + 'px';
  ta.style.height = h + 'px';
  pre.style.width = w + 'px';
  pre.style.height = h + 'px';
}
// prepara todos os editores de código da tela
async function montarCodigos() {
  const ids = $$('[data-code]').map((t) => t.dataset.code);
  if (!ids.length) return;
  ids.forEach(ajustarCodigo);
  await carregarHljs();
  ids.forEach(colorir);
}

// JavaScript roda numa caixinha isolada (iframe sem acesso ao app)
function rodarJS(codigo) {
  return new Promise((res) => {
    const fr = document.createElement('iframe');
    fr.setAttribute('sandbox', 'allow-scripts');
    fr.style.display = 'none';
    const saida = [];
    let fim = false,
      limite = null;
    const acabar = (erro) => {
      if (fim) return;
      fim = true;
      window.removeEventListener('message', ouvir);
      clearTimeout(limite);
      setTimeout(() => fr.remove(), 50);
      res({ texto: saida.join('\n'), erro: !!erro });
    };
    const ouvir = (ev) => {
      if (ev.source !== fr.contentWindow || !ev.data || ev.data.__estudos !== 1) return;
      if (ev.data.tipo === 'log') saida.push(String(ev.data.txt));
      else if (ev.data.tipo === 'pronto')
        fr.contentWindow.postMessage({ __estudos: 1, codigo }, '*');
      else if (ev.data.tipo === 'erro') {
        saida.push(String(ev.data.txt));
        acabar(true);
      } else if (ev.data.tipo === 'fim') setTimeout(() => acabar(false), 250);
    };
    window.addEventListener('message', ouvir);
    limite = setTimeout(() => {
      saida.push('Parou: demorou mais de 5 segundos (será um loop infinito?)');
      acabar(true);
    }, 5000);
    fr.srcdoc =
      '<!doctype html><meta charset="utf-8"><script>' +
      'const P=(t,x)=>parent.postMessage({__estudos:1,tipo:t,txt:x},"*");' +
      'const F=a=>a.map(v=>{if(typeof v==="string")return v;try{return JSON.stringify(v)}catch(e){return String(v)}}).join(" ");' +
      'console.log=(...a)=>P("log",F(a));console.info=console.log;console.warn=console.log;console.error=console.log;' +
      'window.alert=m=>P("log",String(m));window.prompt=()=>null;' +
      'window.onerror=(m,s,l)=>{P("erro",String(m)+(l?" (linha "+l+")":""));return true};' +
      'window.addEventListener("unhandledrejection",e=>P("erro",String(e.reason)));' +
      'window.addEventListener("message",async e=>{if(!e.data||e.data.__estudos!==1)return;try{const r=(0,eval)(e.data.codigo);if(r&&typeof r.then==="function")await r;P("fim")}catch(err){P("erro",(err&&err.name?err.name+": ":"")+(err&&err.message?err.message:String(err)))}});' +
      'P("pronto");<\/script>';
    document.body.appendChild(fr);
  });
}

// Python roda no próprio navegador (Pyodide), num "trabalhador" separado para não travar o app
const PY_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
let pyWorker = null,
  pyPronto = false;
// cria o "trabalhador" que roda Python (Pyodide) sem travar o app
function criarPyWorker() {
  const fonte =
    'let py=null;importScripts("' +
    PY_URL +
    'pyodide.js");' +
    'onmessage=async(e)=>{const out=[];try{if(!py){postMessage({tipo:"status",txt:"carregando"});py=await loadPyodide({indexURL:"' +
    PY_URL +
    '"});}' +
    'postMessage({tipo:"status",txt:"pronto"});' +
    'py.setStdout({batched:s=>out.push(s)});py.setStderr({batched:s=>out.push(s)});' +
    'try{await py.loadPackagesFromImports(e.data.codigo)}catch(x){}' +
    'const ns=py.globals.get("dict")();await py.runPythonAsync(e.data.codigo,{globals:ns});ns.destroy();postMessage({tipo:"fim",out:out.join("\\n")});}' +
    'catch(err){let m=String(err&&err.message||err);const l=m.trim().split("\\n");const i=l.findIndex(x=>x.indexOf("File \\"<exec>\\"")>=0);m=(i>=0?l.slice(i):l.slice(-3)).join("\\n").replace(/File "<exec>", /g,"");if(/input\\(/.test(e.data.codigo))m="Dica: input() não funciona aqui, coloque os valores direto no código.\\n"+m;postMessage({tipo:"fim",out:out.join("\\n"),erro:m});}};';
  const w = new Worker(URL.createObjectURL(new Blob([fonte], { type: 'text/javascript' })));
  pyPronto = false;
  return w;
}
// roda um código Python e devolve a saída (com limite de tempo)
function rodarPython(codigo, aoStatus) {
  return new Promise((res) => {
    if (!pyWorker) pyWorker = criarPyWorker();
    const w = pyWorker;
    let limite = null;
    const parar = (msg) => {
      w.terminate();
      if (pyWorker === w) pyWorker = null;
      res({ texto: msg, erro: true });
    };
    const armar = () => {
      clearTimeout(limite);
      limite = setTimeout(
        () => parar('Parou: demorou mais de 15 segundos (será um loop infinito?)'),
        15000
      );
    };
    if (pyPronto) armar();
    else
      limite = setTimeout(
        () => parar('O Python demorou demais para carregar. Verifique a internet e tente de novo.'),
        120000
      );
    w.onmessage = (ev) => {
      const d = ev.data;
      if (d.tipo === 'status') {
        if (d.txt === 'carregando' && aoStatus)
          aoStatus('Baixando o Python (só na primeira vez, uns 10 MB)…');
        if (d.txt === 'pronto') {
          pyPronto = true;
          armar();
          if (aoStatus) aoStatus('Rodando…');
        }
        return;
      }
      clearTimeout(limite);
      res({ texto: [d.out, d.erro].filter(Boolean).join('\n'), erro: !!d.erro });
    };
    w.onerror = (ev) => {
      clearTimeout(limite);
      w.terminate();
      if (pyWorker === w) pyWorker = null;
      res({
        texto: 'Não foi possível carregar o Python (sem internet?). ' + (ev.message || ''),
        erro: true
      });
    };
    w.postMessage({ codigo });
  });
}
// roda o código do bloco na linguagem certa
async function executar(b, aoStatus) {
  const lang = b.lang || 'python';
  if (lang === 'javascript') return rodarJS(b.codigo || '');
  if (lang === 'python') return rodarPython(b.codigo || '', aoStatus);
  return { texto: 'Rodar só funciona com Python e JavaScript.', erro: true };
}
// saída sem espaços sobrando, para comparar com a esperada (desafios)
const normalizarSaida = (t) =>
  String(t || '')
    .replace(/\r/g, '')
    .split('\n')
    .map((l) => l.replace(/\s+$/, ''))
    .join('\n')
    .trim();

// ações dos botões desta parte
Object.assign(acoesCaderno, {
  'code-copiar': async (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    try {
      await navigator.clipboard.writeText(b.codigo || '');
      toast('Código copiado');
    } catch (e) {
      const ta = document.querySelector('[data-code="' + b.id + '"]');
      if (ta) {
        ta.focus();
        ta.select();
      }
      toast('Selecionei o código: use Ctrl+C para copiar');
    }
  },
  'vp-abrir': (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    let box = document.querySelector('[data-vp="' + b.id + '"]');
    if (!box) {
      vpAbertos.add(b.id);
      const saida = document.querySelector('[data-saida="' + b.id + '"]');
      if (saida) saida.insertAdjacentHTML('afterend', caixaVerPagina(b.id));
      box = document.querySelector('[data-vp="' + b.id + '"]');
    }
    vpAtualizar(b.id);
    if (box) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  },
  'vp-atualizar': (el) => vpAtualizar(el.dataset.id),
  'vp-fechar': (el) => {
    vpAbertos.delete(el.dataset.id);
    const box = document.querySelector('[data-vp="' + el.dataset.id + '"]');
    if (box) {
      const fr = box.querySelector('iframe');
      if (fr && fr._ouvir) window.removeEventListener('message', fr._ouvir);
      box.remove();
    }
  },
  'code-rodar': async (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    const out = document.querySelector('[data-saida="' + b.id + '"]');
    if (!RODA[b.lang || 'python']) {
      toast('Rodar só funciona com Python e JavaScript');
      return;
    }
    el.disabled = true;
    const girando = (msg) => {
      if (out) out.innerHTML = '<span class="giro" aria-hidden="true"></span> ' + esc(msg);
    };
    if (out) {
      out.hidden = false;
      out.className = 'code-saida';
      girando('Rodando…');
    }
    const r = await executar(b, girando);
    el.disabled = false;
    b.saida = { texto: r.texto, erro: !!r.erro };
    if (out) {
      out.textContent = r.texto || '(sem saída)';
      out.className = 'code-saida' + (r.erro ? ' erro-saida' : '');
    }
    gravarDepois(editando);
  },
  'dsf-conferir': async (el) => {
    const b = acharBloco(el.dataset.id);
    if (!b) return;
    if (!(b.esperado || '').trim()) {
      toast('Escreva a saída esperada primeiro');
      return;
    }
    el.disabled = true;
    el.textContent = 'Conferindo…';
    const r = await executar(b);
    const ok = !r.erro && normalizarSaida(r.texto) === normalizarSaida(b.esperado);
    b.resultado = { ok, saida: r.texto };
    b.saida = null;
    if (ok) {
      b.resolvido = true;
      const g = darXP(b, 'desafio', 10, 'Desafio de código');
      toast(g ? 'Certinho! +' + g + ' XP' : 'Certinho!');
    }
    gravarPagina(editando);
    rerenderPagina();
  }
});
