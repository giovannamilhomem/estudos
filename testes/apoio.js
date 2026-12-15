// Apoio dos testes: dados de exemplo e funções que abrem o app já preparado.
// O "hoje" dos testes é sempre terça, 8 de dezembro de 2026, às 10h (horário de Brasília).
// Assim as telas saem iguais em todas as rodadas e dá para comparar antes e depois.

const HOJE = '2026-12-08';
const AGORA = new Date('2026-12-08T10:00:00-03:00');

// transforma "2026-12-08" + "08:30" num número de milissegundos (como o Date.now() do app)
function ts(dia, hora) {
  return new Date(dia + 'T' + (hora || '12:00') + ':00-03:00').getTime();
}

// uma sessão de estudo pronta
function sessao(id, dia, hora, minutos, assuntoId, categoriaId, extra) {
  const inicio = ts(dia, hora);
  return Object.assign({
    id, assuntoId, categoriaId, assuntoNome: '', categoriaNome: '', cor: '',
    inicio, fim: inicio + minutos * 60000, duracaoSeg: minutos * 60,
    modo: 'livre', pomodoros: 0, nota: '', foco: '', tarefaId: ''
  }, extra || {});
}

// Estado de exemplo (o mesmo formato que o app guarda no localStorage em "estudos:v1")
function estadoExemplo() {
  const criado = ts('2026-11-01');
  return {
    versao: 1,
    atualizadoEm: ts('2026-12-08', '09:00'),
    perfil: { nome: 'Teste' },
    categorias: [
      { id: 'cat-fac', nome: 'Faculdade', cor: '#5B4BDB', metaSemanalMin: 300,
        assuntos: [{ id: 'as-tcc', nome: 'TCC' }, { id: 'as-est', nome: 'Estágio' }] },
      { id: 'cat-ing', nome: 'Inglês', cor: '#138A6E', metaSemanalMin: 120,
        assuntos: [{ id: 'as-voc', nome: 'Vocabulário' }] }
    ],
    sessoes: [
      sessao('s1', '2026-12-08', '08:00', 60, 'as-tcc', 'cat-fac', { modo: 'pomodoro', pomodoros: 2, nota: 'Capítulo 1' }),
      sessao('s2', '2026-12-07', '14:00', 30, 'as-est', 'cat-fac'),
      sessao('s3', '2026-12-05', '19:00', 45, 'as-voc', 'cat-ing'),
      sessao('s4', '2026-11-20', '10:00', 90, 'as-tcc', 'cat-fac'),
      sessao('s5', '2026-12-01', '09:00', 120, 'as-tcc', 'cat-fac')
    ],
    tarefas: [
      { id: 't1', texto: 'Ler capítulo 2', data: HOJE, feita: false, assuntoId: 'as-tcc', estMin: 30, link: 'https://exemplo.com/cap2', atualizadoEm: criado },
      { id: 't2', texto: 'Revisar slides', data: HOJE, feita: true, assuntoId: 'as-est', estMin: 20, atualizadoEm: criado },
      { id: 't3', texto: 'Lista de exercícios', data: '2026-12-07', feita: false, assuntoId: '', estMin: 0, atualizadoEm: criado },
      { id: 't4', texto: 'Simulado', data: '2026-12-10', feita: false, assuntoId: 'as-voc', estMin: 60, atualizadoEm: criado },
      { id: 'plano-demo-0', texto: 'Limites', data: '2026-12-01', feita: true, assuntoId: 'as-tcc', estMin: 40, aAgendar: true, semana: 1, sessao: 1, ordem: 0, atualizadoEm: criado },
      { id: 'plano-demo-1', texto: 'Derivadas', data: '2026-12-03', feita: false, assuntoId: 'as-tcc', estMin: 40, aAgendar: true, semana: 1, sessao: 2, ordem: 1, atualizadoEm: criado },
      { id: 'plano-demo-2', texto: 'Integrais', data: '', feita: false, assuntoId: 'as-tcc', estMin: 50, aAgendar: true, semana: 2, sessao: 1, ordem: 2, atualizadoEm: criado },
      { id: 'plano-demo-3', texto: 'Séries', data: '', feita: false, assuntoId: 'as-tcc', estMin: 50, aAgendar: true, semana: 2, sessao: 2, ordem: 3, link: 'https://exemplo.com/series', atualizadoEm: criado }
    ],
    planos: [{ base: 'plano-demo-', nome: 'Plano de Cálculo', em: criado, catId: 'cat-fac' }],
    removidos: [],
    cadernos: [],
    xpExtra: [],
    prazos: [
      { id: 'p1', titulo: 'Prova de Cálculo', tipo: 'prova', data: '2026-12-15', hora: '14:00', categoriaId: 'cat-fac', nota: '', feito: false, criadoEm: criado, atualizadoEm: criado },
      { id: 'p2', titulo: 'Entrega do TCC', tipo: 'entrega', data: '2026-12-20', hora: '', categoriaId: '', nota: 'Versão final', feito: false, criadoEm: criado, atualizadoEm: criado }
    ],
    habitos: [
      { id: 'hb1', nome: 'Beber água', emoji: '💧', cor: '#2F6FB5', alvo: 8, unidade: 'copos', freq: 7,
        marcas: { '2026-12-08': 3, '2026-12-07': 8, '2026-12-06': 8, '2026-11-30': 8 }, criadoEm: criado, atualizadoEm: criado },
      { id: 'hb2', nome: 'Ler', emoji: '📚', cor: '#C2417A', alvo: 1, unidade: '', freq: 5,
        marcas: { '2026-12-07': 1, '2026-12-04': 1 }, criadoEm: criado, atualizadoEm: criado }
    ],
    metas: { diariaMin: 120 },
    config: {
      pomodoro: { foco: 25, pausa: 5, longa: 15, ciclos: 4 },
      lembrete: { ativo: false, hora: '20:00' }, telaLigada: true, alarme: true
    },
    atual: null,
    pendente: null,
    avisos: { lembrete: '', localFechado: true, prazos: {}, resumoFechado: '' },
    // todas as medalhas já "vistas", para não aparecer aviso no meio dos testes
    conquistasVistas: ['primeira', 'meta1', 'seq5', 'pomo10', 'h10', 'diario10', 'metasem', 'explorar',
      'maratona', 'cedo', 'coruja', 'h50', 'seq30', 'pomo100', 'h100']
  };
}

// Abre o app com o relógio parado em AGORA e sem Supabase (modo local).
// estado: o que colocar no localStorage antes (null = app vazio, como no primeiro uso).
async function abrirApp(page, rota, estado) {
  // sem Supabase: troca o config.js por um vazio, para o app rodar em "modo local"
  await page.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.ESTUDOS_CONFIG = {};' }));
  // as fontes do Google ficam de fora: se a internet demorar, o app esperaria por elas para começar
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.route('https://fonts.gstatic.com/**', (r) => r.abort());
  await page.clock.install({ time: AGORA });
  const dados = estado === undefined ? estadoExemplo() : estado;
  await page.addInitScript((d) => {
    if (window !== window.top) return; // as caixinhas de "Rodar" código não precisam disso
    if (sessionStorage.getItem('__pronto')) return; // só na primeira vez (recarregar não apaga o que o teste fez)
    sessionStorage.setItem('__pronto', '1');
    localStorage.clear();
    if (d) localStorage.setItem('estudos:v1', JSON.stringify(d));
  }, dados);
  // guarda os erros de JavaScript da página, para o teste falhar se aparecer algum
  page.__erros = [];
  page.on('pageerror', (e) => page.__erros.push(String(e && e.stack || e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|fonts\.g/.test(m.text())) page.__erros.push(m.text()); });
  await page.goto('index.html#' + (rota || 'inicio'));
  await page.waitForSelector('#view > *');
  await medalhasJaContadas(page);
}

// 1.13: os dados de exemplo já ganham várias medalhas, e cada uma vale XP. Sem isto, o app
// somaria esse XP 1,5 s depois de abrir e mostraria a janelinha "Você virou..." por cima da
// tela no meio do teste. Aqui o XP das medalhas já entra na abertura, sem a janelinha.
async function medalhasJaContadas(page) {
  await page.evaluate(() => {
    if (typeof verificarConquistas !== 'function') return;
    verificarConquistas();
    nivelNovoPendente = 0;
    if (typeof render === 'function') render();
  });
}

// vai para outra tela pelo endereço (#rota) e espera desenhar
async function irPara(page, rota) {
  await page.evaluate((r) => { location.hash = '#' + r; }, rota);
  await page.waitForTimeout(150);
}

// estado atual do app (o objeto S)
const lerS = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.EstudosCore.S)));

// confere que não tem rolagem para o lado
async function semRolagemLateral(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
}

// HTML da tela, sem as partes que mudam a cada rodada:
// - ids criados na hora (cadernos, páginas e blocos novos ganham um id aleatório);
// - o fundo deslizante das abas (posição calculada depois de desenhar).
async function htmlDaTela(page, seletor) {
  const r = await page.evaluate((s) => {
    const el = document.querySelector(s);
    const ids = new Set();
    const juntar = (o) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(juntar); return; }
      Object.keys(o).forEach((k) => {
        if ((k === 'id' || k === 'cadernoId') && typeof o[k] === 'string' && o[k].length >= 10) ids.add(o[k]);
        else juntar(o[k]);
      });
    };
    juntar(window.EstudosCore.S.cadernos);
    const cad = window.EstudosCadernos && window.EstudosCadernos.paraTeste;
    if (cad) juntar(Array.from(cad.paginas.values()));
    return { html: el ? el.innerHTML : '', ids: Array.from(ids) };
  }, seletor || '#view');
  let html = r.html.replace(/<span class="seg-ind"[^>]*><\/span>/g, '');
  r.ids.sort((a, b) => b.length - a.length).forEach((id) => { html = html.split(id).join('ID'); });
  return html.replace(/></g, '>\n<'); // uma etiqueta por linha, para a diferença ficar fácil de ler
}

module.exports = { HOJE, AGORA, ts, estadoExemplo, abrirApp, medalhasJaContadas, irPara, lerS, semRolagemLateral, htmlDaTela };
