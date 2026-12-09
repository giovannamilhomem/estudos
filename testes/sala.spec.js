// Sala de estudo em dupla: duas abas, cada uma logada numa conta (Gi e Leo),
// usando o Supabase de mentira (supabase-falso.js) no lugar do de verdade.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { AGORA, estadoExemplo, semRolagemLateral } = require('./apoio');

const GI = 'aaaaaaaa-0000-4000-8000-00000000000a';
const LEO = 'bbbbbbbb-0000-4000-8000-00000000000b';
const FALSO = fs.readFileSync(path.join(__dirname, 'supabase-falso.js'), 'utf8');

// abre o app numa aba nova, logado como "quem"
async function abrirComo(context, quem, nome, rota) {
  const page = await context.newPage();
  await page.route('**/config.js', (r) =>
    r.fulfill({
      contentType: 'text/javascript',
      body: 'window.ESTUDOS_CONFIG = { supabaseUrl: "https://falso.supabase.co", supabaseKey: "falsa" };'
    })
  );
  await page.route('**/supabase-js@2/+esm', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: FALSO
    })
  );
  await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/css', body: '' }));
  await page.route('https://fonts.gstatic.com/**', (r) => r.abort());
  const estado = estadoExemplo();
  estado.perfil.nome = nome;
  await page.addInitScript(
    ([q, e]) => {
      if (window !== window.top || sessionStorage.getItem('__usuario')) return;
      sessionStorage.setItem('__usuario', q);
      localStorage.setItem('estudos:v1:' + q, JSON.stringify(e));
    },
    [quem, estado]
  );
  page.__erros = [];
  page.on('pageerror', (e) => page.__erros.push(String((e && e.stack) || e)));
  await page.goto('index.html#' + rota);
  await page.waitForSelector('#view > *');
  return page;
}

test('Sala em dupla: convidar, recusar, aceitar, ver o outro e sair', async ({ context }) => {
  await context.clock.install({ time: AGORA });
  const gi = await abrirComo(context, GI, 'Gi', 'amigos');
  const leo = await abrirComo(context, LEO, 'Leo', 'inicio');

  // 1. Gi chama o Leo, e o Leo recusa
  await gi.click('[data-a="sala-convidar"]');
  await expect(gi).toHaveURL(/#sala$/);
  await expect(gi.locator('#view')).toContainText('Esperando Leo aceitar');
  await expect(leo.locator('#modal-root')).toContainText('Gi te chamou para estudar junto');
  await leo.click('#modal-root [data-a="sala-recusar"]');
  await expect(gi.locator('#toast')).toContainText('Leo não pode agora');
  await expect(gi.locator('#view')).toContainText('Nenhuma sala aberta');

  // 2. chama de novo; agora o Leo aceita pelo cartão do Início
  await gi.goto('index.html#amigos');
  await gi.click('[data-a="sala-convidar"]');
  await leo.click('#modal-root [aria-label="Fechar"]');
  await expect(leo.locator('.sala-convite')).toContainText('Gi te chamou');
  expect(await semRolagemLateral(leo)).toBe(true);
  await leo.click('.sala-convite [data-a="sala-aceitar"]');
  await expect(leo).toHaveURL(/#sala$/);
  await expect(gi.locator('.sala-lado')).toHaveCount(2);
  await expect(gi.locator('.sala-lado >> nth=1')).toContainText('Leo');
  await expect(leo.locator('.sala-lado >> nth=1')).toContainText('Gi');

  // 3. a Gi começa a estudar; o Leo vê a matéria e o cronômetro dela andando
  await gi.click('[data-a="comecar-estudar"]');
  await expect(gi).toHaveURL(/#timer$/);
  await gi.goto('index.html#sala');
  const ladoGi = leo.locator('.sala-lado >> nth=1');
  await expect(ladoGi).toContainText('TCC');
  await expect(ladoGi).toContainText('Estudando');
  await context.clock.runFor(65000);
  await expect(leo.locator('[data-sala-vivo="outro"]')).toHaveText(/^01:0\d$/);
  await expect(gi.locator('[data-sala-vivo="eu"]')).toHaveText(/^01:0\d$/);
  expect(await semRolagemLateral(gi)).toBe(true);
  expect(await semRolagemLateral(leo)).toBe(true);

  // 4. o Leo sai da sala; a Gi fica sabendo e continua com a própria sessão
  await leo.click('[data-a="sala-sair"]');
  await expect(leo).toHaveURL(/#amigos$/);
  await expect(gi.locator('#toast')).toContainText('Leo saiu da sala');
  await expect(gi).toHaveURL(/#amigos$/);
  const sessaoGi = await gi.evaluate(() => !!window.EstudosCore.S.atual);
  expect(sessaoGi).toBe(true);

  expect(gi.__erros, 'erros na aba da Gi').toEqual([]);
  expect(leo.__erros, 'erros na aba do Leo').toEqual([]);
});
