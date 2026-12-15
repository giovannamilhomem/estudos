'use strict';
// =====================================================================
// app/niveis.js: os desenhos dos níveis (1.13). Um desenho de linha (vazado) para cada fase,
// da Semente (nível 1) ao Mundo verde (nível 20; dali em diante fica o último). Eles usam a cor
// do texto em volta (currentColor), então ficam escuros no quadrado amarelo, brancos no cartão
// roxo e roxos no menu. Também tem a janelinha que aparece quando a pessoa sobe de nível.
// =====================================================================

// os traços de cada desenho, numa grade de 32 x 32 (posição 0 = nível 1)
const DESENHOS_NIVEL = [
  // 1 Semente: montinho de terra, a semente e uns risquinhos de "brotando"
  '<path d="M4 26h24"/><path d="M7 26c1-4 5-6 9-6s8 2 9 6"/>' +
    '<ellipse cx="16" cy="20.5" rx="3.4" ry="2.3" transform="rotate(-18 16 20.5)"/>' +
    '<path d="M14.4 20.6c.8-.8 2.2-1 3.2-.5"/><path d="M10 24h.01M21 23.5h.01M13 25h.01"/>' +
    '<path d="M16 15v-2M12.5 16l-1-1.4M19.5 16l1-1.4"/>',
  // 2 Broto: duas folhas com nervura
  '<path d="M4 26h24"/><path d="M9 26c1-2 4-3 7-3s6 1 7 3"/><path d="M16 23v-8"/>' +
    '<path d="M16 18c-4 0-6.5-2.5-6.5-6 4 0 6.5 2.4 6.5 6z"/><path d="M16 18l-3.6-3.6"/>' +
    '<path d="M16 16c4 0 6.5-2.6 6.5-6.2-4 0-6.5 2.5-6.5 6.2z"/><path d="M16 16l3.8-3.8"/>',
  // 3 Muda: num vasinho, quatro folhas
  '<path d="M9 26h14l-1.5 4h-11z"/><path d="M8 26h16"/><path d="M16 26V8"/>' +
    '<path d="M16 22c-4 0-6-2.2-6-5 3.4 0 6 2 6 5z"/><path d="M16 22l-3-3"/>' +
    '<path d="M16 17.5c4 0 6-2.2 6-5-3.4 0-6 2-6 5z"/><path d="M16 17.5l3-3"/>' +
    '<path d="M16 12c-3 0-4.4-1.7-4.4-3.8 2.5 0 4.4 1.5 4.4 3.8z"/>' +
    '<path d="M16 10c2.7 0 4-1.6 4-3.6-2.3 0-4 1.4-4 3.6z"/>',
  // 4 Folhagem: folhas grandes abertas
  '<path d="M9 26h14l-1.5 4h-11z"/><path d="M8 26h16"/><path d="M16 26v-8"/>' +
    '<path d="M16 18c0-5 2.4-8.5 0-13-2.4 4.5 0 8 0 13z"/><path d="M16 15V8"/>' +
    '<path d="M16 21c-2-3.6-5.5-5-10-4.2 1.4 3.8 5.2 5 10 4.2z"/><path d="M16 21l-6-3"/>' +
    '<path d="M16 21c2-3.6 5.5-5 10-4.2-1.4 3.8-5.2 5-10 4.2z"/><path d="M16 21l6-3"/>',
  // 5 Flor: pétalas abertas e miolo, no vasinho
  '<path d="M9 26h14l-1.5 4h-11z"/><path d="M8 26h16"/><path d="M16 26V14"/>' +
    '<path d="M16 22c-4 0-6-2.2-6-5 3.4 0 6 2 6 5z"/><path d="M16 22l-3-3"/>' +
    '<path d="M16 20c3.4 0 5.2-1.9 5.2-4.3-2.9 0-5.2 1.7-5.2 4.3z"/><circle cx="16" cy="9" r="2"/>' +
    '<path d="M16 7c-1.3-2.4-.2-4.6 0-4.6s1.3 2.2 0 4.6"/>' +
    '<path d="M14.1 8.4c-2.6-.6-3.6-2.6-3.5-2.8.2-.2 2.4.2 3.5 2.8"/>' +
    '<path d="M17.9 8.4c2.6-.6 3.6-2.6 3.5-2.8-.2-.2-2.4.2-3.5 2.8"/>' +
    '<path d="M14.7 10.6c-1.8 1.9-1.4 4.1-1.2 4.2.3 0 2-1.4 1.2-4.2"/>' +
    '<path d="M17.3 10.6c1.8 1.9 1.4 4.1 1.2 4.2-.3 0-2-1.4-1.2-4.2"/>',
  // 6 Árvore jovem: tronco fino e copa redonda
  '<path d="M5 27h22"/><path d="M16 27v-9"/><path d="M16 21.5l2.8-2.3"/><path d="M16 23l-2.2-1.6"/>' +
    '<circle cx="16" cy="11.5" r="6.5"/><path d="M13 10.5c.5-1.6 1.8-2.6 3.4-2.8"/>' +
    '<path d="M12 27c1-1 2.5-1.4 4-1.4s3 .4 4 1.4"/>',
  // 7 Árvore: tronco grosso, galhos e copa de nuvem
  '<path d="M4 27h24"/><path d="M14.5 27l.8-9h1.4l.8 9"/><path d="M15.6 21l-3.4-3M16.4 20l3.4-3"/>' +
    '<path d="M9.5 18a4.8 4.8 0 0 1 .6-9.3 6 6 0 0 1 11.8 0 4.8 4.8 0 0 1 .6 9.3z"/>' +
    '<path d="M12 13.5a2.4 2.4 0 0 1 2.4-2.4M18 15a2 2 0 0 0 2-2"/>' +
    '<circle cx="13" cy="16" r=".6"/><circle cx="19.5" cy="10.5" r=".6"/>',
  // 8 Bosque: duas árvores
  '<path d="M3 27h26"/><path d="M10 27v-6"/><path d="M10 23.5l-1.8-1.5"/><circle cx="10" cy="16" r="5"/>' +
    '<path d="M8 15a2 2 0 0 1 2-2"/><path d="M21.5 27v-8"/><path d="M21.5 22l2-1.6"/>' +
    '<path d="M17.5 19a4.2 4.2 0 0 1 .3-8 4.6 4.6 0 0 1 7.4 0 4.2 4.2 0 0 1 .3 8z"/>' +
    '<path d="M20 14.5a2 2 0 0 1 2-2"/><path d="M14.5 27c.3-1.4 1.2-2 2-2s1.5.6 1.8 2"/>',
  // 9 Floresta: pinheiros
  '<path d="M3 27h26"/><path d="M16 4l5.5 8.5h-2.6l4 7h-3l3.6 4.5H8.5l3.6-4.5h-3l4-7h-2.6z"/>' +
    '<path d="M16 24v3"/>' +
    '<path d="M16 9.5v11M16 13l-2 1.5M16 13l2 1.5M16 17l-2.5 1.8M16 17l2.5 1.8"/>' +
    '<path d="M7 11l-4 7h2.5L3 22h8"/><path d="M7 22v5"/><path d="M25 11l4 7h-2.5l2.5 4h-8"/>' +
    '<path d="M25 22v5"/>',
  // 10 Floresta antiga: árvore com raízes e um cogumelo
  '<path d="M3 27h26"/><path d="M14 27l.7-8.5h2.6L18 27"/>' +
    '<path d="M14.4 27c-1-.3-1.8-1-2.2-1.8M17.6 27c1-.3 1.8-1 2.2-1.8"/>' +
    '<path d="M15.4 21.5v2M16.6 20.5v1.4"/>' +
    '<path d="M10.5 18.5a5.2 5.2 0 0 1 .4-9.8 6.2 6.2 0 0 1 10.2 0 5.2 5.2 0 0 1 .4 9.8z"/>' +
    '<path d="M13 13a2.6 2.6 0 0 1 2.6-2.6"/><path d="M6 27v-4.5"/><circle cx="6" cy="19" r="3.4"/>' +
    '<path d="M24.5 27v-1.6"/><path d="M22 25.4a2.5 2.5 0 0 1 5 0z"/>' +
    '<path d="M23.6 24.2h.01M25.4 24.6h.01"/>',
  // 11 Floresta lendária: três árvores e estrelinhas
  '<path d="M3 27h26"/><path d="M14 27l.7-8.5h2.6L18 27"/>' +
    '<path d="M10.5 18.5a5.2 5.2 0 0 1 .4-9.8 6.2 6.2 0 0 1 10.2 0 5.2 5.2 0 0 1 .4 9.8z"/>' +
    '<path d="M13 13a2.6 2.6 0 0 1 2.6-2.6"/><path d="M6 27v-4.5"/><circle cx="6" cy="19" r="3.4"/>' +
    '<path d="M26 27v-4.5"/><circle cx="26" cy="19" r="3.4"/>' +
    '<path d="M16 1.5l.8 1.7 1.7.8-1.7.8-.8 1.7-.8-1.7-1.7-.8 1.7-.8z"/>' +
    '<path d="M26.5 8.5v2.4M25.3 9.7h2.4"/><path d="M5.5 8.5v2.4M4.3 9.7h2.4"/>' +
    '<path d="M18.5 14h.01M14 16h.01"/>',
  // 12 Fruto: uma maçã com folha
  '<path d="M16 10c-1.5-1.6-4.5-2-6.6-.4C6.6 11.8 7 17.6 9.6 21.6c1.8 2.8 3.8 3.8 6.4 2.6 2.6 1.2 4.6.2 6.4-2.6 2.6-4 3-9.8.2-12-2.1-1.6-5.1-1.2-6.6.4z"/>' +
    '<path d="M16 10c0-2 .6-3.6 1.8-5"/><path d="M17.4 7.4c1.4-2.2 4-3 6-2.4-.8 2.2-3.4 3.2-6 2.4z"/>' +
    '<path d="M11 14a3.4 3.4 0 0 1 2-2.4"/><path d="M5 28h22"/>',
  // 13 Pomar: duas árvores com frutas e uma cesta
  '<path d="M3 27h26"/><path d="M9.5 27v-7"/><circle cx="9.5" cy="15" r="5.5"/><path d="M22.5 27v-7"/>' +
    '<circle cx="22.5" cy="15" r="5.5"/><circle cx="7.5" cy="14" r="1"/><circle cx="11.5" cy="17" r="1"/>' +
    '<circle cx="10" cy="12" r="1"/><circle cx="20.5" cy="16.5" r="1"/><circle cx="24.5" cy="14" r="1"/>' +
    '<circle cx="22.5" cy="11.8" r="1"/><path d="M14.5 27l1.5-3h3l-1 3"/><circle cx="16.4" cy="22.8" r=".8"/>',
  // 14 Primavera: árvore florida e pétalas no ar
  '<path d="M4 27h24"/><path d="M14.6 27l.8-8h1.2l.8 8"/><path d="M16 21l-3.5-3M16 20l3.5-3.2"/>' +
    '<path d="M9.5 17.5a4.8 4.8 0 0 1 .6-9.2 6 6 0 0 1 11.8 0 4.8 4.8 0 0 1 .6 9.2z"/>' +
    '<circle cx="12" cy="12" r="1.3"/><circle cx="17" cy="10" r="1.3"/><circle cx="20" cy="14.5" r="1.3"/>' +
    '<circle cx="14" cy="15.5" r="1.3"/>' +
    '<path d="M24.5 21.5c.6.6.6 1.4 0 2-.6-.6-.6-1.4 0-2zM7 22c.6.6.6 1.4 0 2-.6-.6-.6-1.4 0-2z"/>',
  // 15 Verão: árvore e sol
  '<path d="M3 27h26"/><path d="M11.6 27l.8-8.5h1.2l.8 8.5"/>' +
    '<path d="M6.5 18.5a4.6 4.6 0 0 1 .6-8.8 5.8 5.8 0 0 1 11.6 0 4.6 4.6 0 0 1 .6 8.8z"/>' +
    '<path d="M9 13.5a2.4 2.4 0 0 1 2.4-2.4"/><circle cx="25" cy="7" r="2.6"/>' +
    '<path d="M25 1.8v1.2M25 11v1.2M19.8 7H21M29 7h1.2M21.3 3.3l.9.9M27.8 9.8l.9.9M28.7 3.3l-.9.9M22.2 9.8l-.9.9"/>' +
    '<path d="M20 27c.6-1.6 2-2.4 3.5-2.4S26.4 25.4 27 27"/>',
  // 16 Outono: folhas caindo
  '<path d="M3 27h26"/><path d="M14.6 27l.8-9h1.2l.8 9"/><path d="M16 22l-3.4-3M16 21l3.4-3.2"/>' +
    '<path d="M9.5 17.5a4.8 4.8 0 0 1 .6-9.2 6 6 0 0 1 11.8 0 4.8 4.8 0 0 1 .6 9.2z"/>' +
    '<path d="M6 20.5c1.2-.4 2.2.2 2.4 1.4-1.2.4-2.2-.2-2.4-1.4z"/>' +
    '<path d="M24.5 19c1.2-.2 2 .6 2 1.8-1.2.2-2-.6-2-1.8z"/>' +
    '<path d="M21.6 24.4c1-.6 2-.2 2.4.8-1 .6-2 .2-2.4-.8z"/>' +
    '<path d="M8.5 25.5c.8-.8 1.8-.8 2.4 0-.8.8-1.8.8-2.4 0z"/><path d="M7.5 14.5l-1 1.2M26 12.5l1.2.8"/>',
  // 17 Inverno: galhos secos, neve no chão e flocos
  '<path d="M3 27h26"/><path d="M5 27c3-2 7-2.4 11-2.4S24 25 27 27"/><path d="M16 24.6V13"/>' +
    '<path d="M16 20l-4-4M16 17.5l3.6-3.6M12 16l-2.6.4M12 16v-2.6M19.6 13.9l2.6.2M19.6 13.9l-.2-2.6M16 13l-1.6-2.4M16 13l1.6-2.4"/>' +
    '<path d="M8.6 15.4c.4-.8 1.4-1 2.2-.6"/><path d="M20.4 12.6c.6-.6 1.6-.6 2.2 0"/>' +
    '<path d="M6 5v3M4.5 6.5h3M5 5.5l2 2M7 5.5l-2 2"/><path d="M25 4v3M23.5 5.5h3M24 4.5l2 2M26 4.5l-2 2"/>' +
    '<path d="M15.5 4.5v2M14.5 5.5h2"/>',
  // 18 Jardim secreto: portão em arco com plantas
  '<path d="M3 27h26"/><path d="M9 27V15a7 7 0 0 1 14 0v12"/><path d="M12 27V16a4 4 0 0 1 8 0v11"/>' +
    '<path d="M16 12v15"/><path d="M14.8 21h.01M17.2 21h.01"/>' +
    '<path d="M5.5 27v-6c-1.8-.4-2.6-2-2.2-3.6 1.8 0 2.8 1.4 2.2 3.6"/>' +
    '<path d="M26.5 27v-6c1.8-.4 2.6-2 2.2-3.6-1.8 0-2.8 1.4-2.2 3.6"/>' +
    '<path d="M9 10.5c-1.4-.4-2-1.8-1.4-3 1.4.4 2 1.6 1.4 3zM23 10.5c1.4-.4 2-1.8 1.4-3-1.4.4-2 1.6-1.4 3z"/>',
  // 19 Árvore da vida: copa redonda, galhos e raízes
  '<circle cx="16" cy="11" r="8"/><path d="M14.6 27l.8-8h1.2l.8 8"/>' +
    '<path d="M16 15v4M16 13l-3-3M16 13l3-3M13 10l-1-2.6M13 10l-2.6-.4M19 10l1-2.6M19 10l2.6-.4"/>' +
    '<path d="M14.6 27c-2 0-4-.8-5.6-2.4M17.4 27c2 0 4-.8 5.6-2.4"/>' +
    '<path d="M15 27c-1 1-2.6 1.6-4 1.6M17 27c1 1 2.6 1.6 4 1.6"/><path d="M5 27h4M23 27h4"/>',
  // 20 Mundo verde: um planeta com um broto em cima
  '<circle cx="16" cy="17" r="10"/>' +
    '<path d="M8 12c2 1 3 0 4.5 1.5s.5 3 2 3.5 2.5-1 3.5 0 .5 3 2 3.6 2.6-.4 3.8.4"/>' +
    '<path d="M11 24.4c.6-1.6 1.6-2.2 2.8-1.8s1.6 1.8 1.2 3.2"/><path d="M19.6 8.8c-.6 1.4.2 2.6 1.6 2.8"/>' +
    '<path d="M16 7V3.5"/><path d="M16 4.8c-1.6-1.4-3.8-1.2-4.8.2 1.6 1.2 3.6 1 4.8-.2z"/>' +
    '<path d="M16 4c1.4-1.8 3.6-2 4.8-.8-1.4 1.4-3.6 1.6-4.8.8z"/>'
];

// o desenho do nível n (do 20 em diante, o último), com o tamanho em pixels
function desenhoNivel(n, tam) {
  const i = clamp(n || 1, 1, DESENHOS_NIVEL.length) - 1;
  return (
    '<svg class="des-nivel" viewBox="0 0 32 32" width="' +
    (tam || 32) +
    '" height="' +
    (tam || 32) +
    '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true">' +
    DESENHOS_NIVEL[i] +
    '</svg>'
  );
}

// ---------- janelinha "Você subiu de nível" ----------
// O nível novo fica guardado aqui até poder aparecer (se outra janela estiver aberta, espera ela
// fechar, por exemplo o fim da revisão dos flashcards)
let nivelNovoPendente = 0;
// chame com o nível de antes, depois de ganhar XP: se subiu, mostra a janelinha
function avisarNivelNovo(nivelAntes, espera) {
  const n = nivelDe(resumoXP().xp).nivel;
  if (n <= nivelAntes) return;
  nivelNovoPendente = Math.max(nivelNovoPendente, n);
  setTimeout(mostrarNivelNovo, espera || 0);
}
// mostra a janelinha, se não houver outra janela aberta
function mostrarNivelNovo() {
  if (!nivelNovoPendente) return;
  const root = $('#modal-root');
  if (root && root.innerHTML) return; // tenta de novo quando a janela aberta fechar
  const n = nivelNovoPendente;
  nivelNovoPendente = 0;
  abrirModal(
    '<div class="nivel-novo">' +
      '<div class="logo nivel-novo-des">' +
      desenhoNivel(n, 64) +
      '</div>' +
      '<div class="small muted">Nível ' +
      n +
      '</div>' +
      '<h2>Você virou ' +
      esc(tituloDoNivel(n)) +
      '!</h2>' +
      '<p class="small muted">' +
      (n < DESENHOS_NIVEL.length
        ? 'Continue estudando para a próxima fase: ' + esc(tituloDoNivel(n + 1)) + '.'
        : 'Você chegou à última fase. Os níveis continuam subindo!') +
      '</p>' +
      '<button class="btn bloco" data-a="fechar-modal">Oba!</button></div>'
  );
}
