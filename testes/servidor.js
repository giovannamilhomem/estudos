// Servidor bem simples só para os testes: entrega os arquivos da pasta do app (a de cima).
// (O "python -m http.server" recusava conexões quando muitos testes abriam o app ao mesmo tempo.)
const http = require('http');
const fs = require('fs');
const path = require('path');

const PASTA = path.resolve(__dirname, '..');
const PORTA = Number(process.argv[2]) || 8770;
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json'
};

http.createServer((req, res) => {
  let caminho = decodeURIComponent(req.url.split('?')[0]);
  if (caminho.endsWith('/')) caminho += 'index.html';
  const arquivo = path.join(PASTA, caminho);
  if (!arquivo.startsWith(PASTA)) { res.writeHead(403); res.end(); return; }
  fs.readFile(arquivo, (erro, dados) => {
    if (erro) { res.writeHead(404); res.end('não encontrado'); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arquivo)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(dados);
  });
}).listen(PORTA, '127.0.0.1', 511);
