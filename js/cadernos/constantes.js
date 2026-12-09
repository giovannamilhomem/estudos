'use strict';
// =====================================================================
// cadernos/constantes.js: Cadernos: listas fixas usadas por todas as partes dos cadernos: ícones
// (IC), estampas das capas, modelos de folha, cores de caneta, papéis e linguagens de
// programação. Um caderno tem capa e páginas; cada página tem blocos (texto, folha para escrever
// à mão, PDF, imagem, arquivo, áudio, link, checklist, tabela, flashcards, questionário, mapa
// mental e código).
// =====================================================================

const LIMITE_ARQUIVO = 50 * 1024 * 1024;

// (a caixa de marcar animada, CK_SVG, baseada em Uiverse.io, por andrew-manzyk, fica em js/base.js)

// ícones dos cadernos (o miolo do desenho; svg() em base.js monta o ícone)
const IC = {
  texto: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
  folha: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
  pdf: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/><path d="M9 13h6M9 17h4"/>',
  imagem: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  arquivo: '<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>',
  audio: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  flash: '<rect x="3" y="7" width="13" height="12" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v9"/>',
  mapa:
    '<rect x="9" y="9.5" width="6" height="5" rx="2"/>' +
    '<circle cx="4" cy="5" r="2"/><circle cx="20" cy="5" r="2"/>' +
    '<circle cx="4" cy="19" r="2"/><circle cx="20" cy="19" r="2"/>' +
    '<path d="M9 10.5L5.5 6.3M15 10.5l3.5-4.2M9 13.5l-3.5 4.2M15 13.5l3.5 4.2"/>',
  quiz: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7V14M12 18h.01"/>',
  check: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
  tabela: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M10 4v16"/>',
  adesivo:
    '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 10h.01M15 10h.01"/>',
  caneta: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>',
  marca: '<path d="M9 15l-4 4h6l1-1M9 15l8-8 3 3-8 8z"/>',
  borracha: '<path d="M8 20h12M5 15l9-9 5 5-9 9H8z"/>',
  desfazer: '<path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
  refazer: '<path d="M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3"/>',
  menu:
    '<circle cx="12" cy="5" r="1.2" fill="currentColor"/>' +
    '<circle cx="12" cy="12" r="1.2" fill="currentColor"/>' +
    '<circle cx="12" cy="19" r="1.2" fill="currentColor"/>',
  busca: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  cima: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  baixo: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  codigo: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  desafio:
    '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
  rodar: '<path d="M7 4v16l13-8z" fill="currentColor" stroke="none"/>',
  olho: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  atualizar: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
  copiar: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  mao: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3 14a1.5 1.5 0 0 1 2.5-1.7L8 15"/>'
};

const ESTAMPAS = [
  ['lisa', 'Lisa'],
  ['bolinha', 'Bolinha'],
  ['listra', 'Listra'],
  ['xadrez', 'Xadrez'],
  ['grade', 'Grade'],
  ['foto', 'Foto']
];
const MODELOS = [
  ['lisa', 'Lisa'],
  ['pautada', 'Pautada'],
  ['quadriculada', 'Quadriculada'],
  ['pontilhada', 'Pontilhada'],
  ['cornell', 'Cornell']
];
const EMOJIS_PADRAO = [
  '📚',
  '🩺',
  '🧠',
  '✏️',
  '💡',
  '🎮',
  '🎨',
  '🧪',
  '🌍',
  '💻',
  '🌿',
  '☕',
  '⭐',
  '❤️',
  '🎵',
  '📐'
];
const CORES_TINTA = [
  '#1E1B3A',
  '#6B6880',
  '#FFFFFF',
  '#5B4BDB',
  '#2F6FB5',
  '#0E8FA3',
  '#1E7A4F',
  '#7CB342',
  '#E08A00',
  '#C2412F',
  '#C2417A',
  '#8B5A2B'
];
const CORES_MARCA = [
  '#FFE066',
  '#FFC48A',
  '#FFB3C7',
  '#D6C2FF',
  '#A7D3FF',
  '#9BE7A1',
  '#B8F2E6',
  '#E0E0E0'
];
const PAPEIS = [
  ['branco', 'Branco', '#FFFFFF'],
  ['creme', 'Creme', '#FFF8E7'],
  ['cinza', 'Cinza', '#F1F1F5'],
  ['rosa', 'Rosa', '#FFF0F4'],
  ['azul', 'Azul', '#EEF5FF'],
  ['menta', 'Menta', '#EAF8F1'],
  ['escuro', 'Escuro', '#26233A']
];
const LINGUAGENS = [
  ['python', 'Python'],
  ['javascript', 'JavaScript'],
  ['cpp', 'C++'],
  ['c', 'C'],
  ['java', 'Java'],
  ['csharp', 'C#'],
  ['xml', 'HTML'],
  ['css', 'CSS'],
  ['sql', 'SQL'],
  ['bash', 'Terminal'],
  ['json', 'JSON'],
  ['plaintext', 'Texto']
];
const RODA = { python: true, javascript: true };
const ESP = {
  caneta: [0.0015, 0.0022, 0.0032, 0.0046, 0.0066],
  lapis: [0.0018, 0.0026, 0.0036, 0.005, 0.007],
  pincel: [0.0028, 0.004, 0.0058, 0.008, 0.011],
  marca: [0.012, 0.018, 0.026, 0.036, 0.05]
};
// Ações dos botões dos cadernos (data-c="..."): cada arquivo junta aqui as suas, com Object.assign.
const acoesCaderno = {};
