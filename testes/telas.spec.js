// "Fotografia" do HTML de cada tela e janela, com os dados de exemplo.
// Na primeira rodada o Playwright guarda as fotografias (pasta telas.spec.js-snapshots).
// Nas próximas, compara: se qualquer tela sair diferente, o teste falha e mostra a diferença.
// Serve para provar que a reorganização do código não mudou nada para quem usa o app.
const { test, expect } = require('@playwright/test');
const { abrirApp, irPara, htmlDaTela, semRolagemLateral } = require('./apoio');

const TELAS = ['inicio', 'planner', 'agendar', 'prazos', 'semana', 'stats', 'conquistas', 'ajustes', 'amigos', 'cadernos', 'planos'];

test.afterEach(async ({ page }) => {
  if (!page.__erros) return; // teste pulado
  expect(page.__erros, 'erros de JavaScript na página').toEqual([]);
});

test('telas principais', async ({ page }) => {
  await abrirApp(page, 'inicio');
  expect(await htmlDaTela(page, '#nav')).toMatchSnapshot('menu.html');
  for (const r of TELAS) {
    await irPara(page, r);
    expect(await htmlDaTela(page), 'tela ' + r).toMatchSnapshot(r + '.html');
    expect(await semRolagemLateral(page), 'rolagem para o lado em ' + r).toBe(true);
  }
});

test('abas das telas', async ({ page }) => {
  await abrirApp(page, 'planner');
  await page.click('[data-a="planner-aba"][data-v="habitos"]');
  expect(await htmlDaTela(page)).toMatchSnapshot('habitos-hoje.html');
  await page.click('[data-a="hb-vista"][data-v="ano"]');
  expect(await htmlDaTela(page)).toMatchSnapshot('habitos-ano.html');
  expect(await semRolagemLateral(page)).toBe(true);

  await irPara(page, 'stats');
  for (const aba of ['dia', 'semana', 'mes']) {
    await page.click('[data-a="stats-aba"][data-v="' + aba + '"]');
    expect(await htmlDaTela(page)).toMatchSnapshot('stats-' + aba + '.html');
  }
  await irPara(page, 'prazos');
  await page.click('[data-a="prazos-aba"] >> nth=1');
  expect(await htmlDaTela(page)).toMatchSnapshot('prazos-passados.html');
});

// janelas (modais): abre cada uma e guarda o HTML
const JANELAS = [
  ['inicio', '[data-a="editar-cat"][data-id="cat-fac"]', 'janela-categoria'],
  ['inicio', '[data-a="novo-assunto"][data-id="cat-ing"]', 'janela-assunto'],
  ['planner', '[data-a="tarefa-editar"][data-id="t1"]', 'janela-tarefa'],
  ['planner', '[data-a="editar-meta"]', 'janela-meta'],
  ['planner', '[data-a="reagendar-plano"]', 'janela-reagendar'],
  ['agendar', '[data-a="ag-plano"]', 'janela-agendar-plano'],
  ['agendar', '[data-a="ag-tarefa"][data-id="plano-demo-2"]', 'janela-agendar-tarefa'],
  ['prazos', '[data-a="prazo-editar"][data-id="p1"]', 'janela-prazo'],
  ['prazos', '[data-a="prazo-novo"]', 'janela-prazo-novo'],
  ['ajustes', '[data-a="colar-plano"]', 'janela-colar-plano'],
  ['cadernos', '[data-c="novo-caderno"] >> nth=0', 'janela-caderno'],
  // 1.14
  ['planos', '[data-a="plano-criar"] >> nth=0', 'janela-criar-plano'],
  ['planner', '[data-a="tarefa-data"][data-id="t1"]', 'janela-mudar-data']
];
for (const [rota, botao, nome] of JANELAS) {
  test(nome, async ({ page }) => {
    await abrirApp(page, rota);
    await page.click(botao);
    await page.waitForSelector('#modal-root .modal');
    expect(await htmlDaTela(page, '#modal-root')).toMatchSnapshot(nome + '.html');
  });
}

test('janelas dos hábitos', async ({ page }) => {
  await abrirApp(page, 'planner');
  await page.click('[data-a="planner-aba"][data-v="habitos"]');
  await page.click('[data-a="hb-novo"]');
  expect(await htmlDaTela(page, '#modal-root')).toMatchSnapshot('janela-habito-novo.html');
  await page.click('[data-a="fechar-modal"] >> nth=0');
  await page.click('[data-a="hb-vista"][data-v="ano"]');
  await page.click('[data-a="hb-detalhe"][data-id="hb1"] >> nth=0');
  expect(await htmlDaTela(page, '#modal-root')).toMatchSnapshot('janela-habito.html');
});

test('caderno e página', async ({ page }) => {
  await abrirApp(page, 'cadernos');
  await page.click('[data-c="novo-caderno"] >> nth=0');
  await page.fill('#modal-root input', 'Química');
  await page.click('[data-c="salvar-capa"]');
  await page.click('[data-c="nova-pagina"][data-tipo="texto"] >> nth=0');
  await page.locator('[contenteditable="true"]').first().click();
  await page.keyboard.type('Tabela periódica');
  for (const tipo of ['codigo', 'checklist', 'tabela', 'flashcards']) {
    await page.click('[data-c="inserir"]');
    await page.click('[data-c="ins"][data-v="' + tipo + '"]');
  }
  await page.waitForTimeout(300);
  expect(await htmlDaTela(page)).toMatchSnapshot('pagina.html');
  expect(await semRolagemLateral(page)).toBe(true);
  await page.click('[data-c="inserir"]');
  expect(await htmlDaTela(page, '#modal-root')).toMatchSnapshot('janela-inserir.html');
  await page.click('[data-a="fechar-modal"] >> nth=0');
  await page.click('[data-c="exportar-pagina"]');
  expect(await htmlDaTela(page, '#modal-root')).toMatchSnapshot('janela-exportar.html');
  await page.click('[data-a="fechar-modal"] >> nth=0');
  await page.goBack();
  await page.waitForTimeout(200);
  expect(await htmlDaTela(page)).toMatchSnapshot('caderno.html');
});
