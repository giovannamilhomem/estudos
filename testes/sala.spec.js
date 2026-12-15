// Sala de estudo em dupla: duas abas, cada uma logada numa conta (Gi e Leo),
// usando o Supabase de mentira (supabase-falso.js) no lugar do de verdade.
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { AGORA, estadoExemplo, semRolagemLateral, medalhasJaContadas } = require('./apoio');

const GI = 'aaaaaaaa-0000-4000-8000-00000000000a';
const LEO = 'bbbbbbbb-0000-4000-8000-00000000000b';
const FALSO = fs.readFileSync(path.join(__dirname, 'supabase-falso.js'), 'utf8');

// abre o app numa aba nova, logado como "quem"
async function abrirComo(context, quem, nome, rota, mudar) {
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
  await page.route('https://fonts.googleapis.com/**', (r) =>
    r.fulfill({ contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.gstatic.com/**', (r) => r.abort());
  const estado = estadoExemplo();
  estado.perfil.nome = nome;
  if (mudar) mudar(estado);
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
  await medalhasJaContadas(page);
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

// lê a sessão (S.atual) e o tempo estudado de uma aba
const sessao = (page) =>
  page.evaluate(() => {
    const a = window.EstudosCore.S.atual;
    return a && { ...a, estudado: Math.round(estudadoAgora(Date.now())) };
  });

test('Sala em dupla: pomodoro junto (fases juntas, pausar, pular e seguir sozinho)', async ({
  context
}) => {
  await context.clock.install({ time: AGORA });
  const gi = await abrirComo(context, GI, 'Gi', 'amigos');
  // o Leo usa outras durações nos Ajustes: no pomodoro junto valem as de quem começou (a Gi)
  const leo = await abrirComo(context, LEO, 'Leo', 'inicio', (e) => {
    e.config.pomodoro = { foco: 50, pausa: 10, longa: 30, ciclos: 4 };
  });
  await gi.click('[data-a="sala-convidar"]');
  await leo.click('#modal-root [data-a="sala-aceitar"]');
  await expect(gi.locator('.sala-lado')).toHaveCount(2);

  // 1. a Gi começa o pomodoro junto; o Leo entra sozinho no mesmo ciclo
  await gi.click('[data-a="sala-pomo"]');
  await expect(gi.locator('.sala-pomo')).toContainText(/Foco · faltam 2[45]:/);
  await expect(leo.locator('.sala-pomo')).toContainText('Foco · faltam');
  let g = await sessao(gi);
  let l = await sessao(leo);
  expect(l.modo).toBe('pomodoro');
  expect(l.faseInicio).toBe(g.faseInicio);
  expect(l.salaCfg.foco).toBe(25);
  expect(await semRolagemLateral(leo)).toBe(true);

  // 2. 25 minutos depois, o foco acaba nos dois ao mesmo tempo
  await context.clock.runFor(25 * 60e3 + 1000);
  await expect
    .poll(async () => (await sessao(gi)).aguardando && (await sessao(gi)).fase)
    .toBe('pausa');
  await expect
    .poll(async () => (await sessao(leo)).aguardando && (await sessao(leo)).fase)
    .toBe('pausa');

  // 3. o Leo começa o intervalo; a pausa da Gi começa junto
  await leo.evaluate(() => (location.hash = '#timer'));
  await leo.click('[data-a="pomo-intervalo"]');
  await expect.poll(async () => (await sessao(gi)).rodando).toBe(true);
  g = await sessao(gi);
  l = await sessao(leo);
  expect([g.fase, g.faseInicio]).toEqual([l.fase, l.faseInicio]);

  // 4. a Gi pausa; o Leo vê e acompanha. O Leo pula a pausa; a Gi vai junto para o foco
  await gi.evaluate(() => (location.hash = '#timer'));
  await gi.click('[data-a="pausar"]');
  await expect.poll(async () => (await sessao(leo)).rodando).toBe(false);
  await leo.click('[data-a="pular"]');
  await expect.poll(async () => (await sessao(gi)).fase).toBe('foco');
  await gi.click('[data-a="pausar"]'); // a Gi continua
  await expect.poll(async () => (await sessao(leo)).rodando).toBe(true);
  g = await sessao(gi);
  l = await sessao(leo);
  expect(l.faseInicio).toBe(g.faseInicio);
  // cada um tem o próprio tempo estudado, e os dois estudaram o mesmo foco
  expect(Math.abs(g.estudado - l.estudado)).toBeLessThan(3);
  expect(g.estudado).toBeGreaterThanOrEqual(25 * 60);

  // 5. o Leo fecha o app; a Gi continua sozinha e o foco dela acaba normalmente
  await leo.close();
  await gi.evaluate(() => (location.hash = '#sala'));
  await expect(gi.locator('.sala-lado >> nth=1')).toContainText('Fora do app agora');
  await context.clock.runFor(25 * 60e3 + 1000);
  await expect
    .poll(async () => (await sessao(gi)).aguardando && (await sessao(gi)).fase)
    .toBe('pausa');
  expect((await sessao(gi)).estudado).toBeGreaterThanOrEqual(50 * 60);

  expect(gi.__erros, 'erros na aba da Gi').toEqual([]);
  expect(leo.__erros, 'erros na aba do Leo').toEqual([]);
});

test('Boas-vindas no site com contas: continuar sem conta e criar conta depois', async ({
  context
}) => {
  // ninguém logado e nenhum dado: primeira vez neste aparelho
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
  await page.route('https://fonts.googleapis.com/**', (r) =>
    r.fulfill({ contentType: 'text/css', body: '' })
  );
  await page.route('https://fonts.gstatic.com/**', (r) => r.abort());
  const erros = [];
  page.on('pageerror', (e) => erros.push(String((e && e.stack) || e)));
  await page.goto('index.html#inicio');
  // as boas-vindas vêm antes do login, com "Já tem conta? Entrar"
  await expect(page.locator('.bv-titulo')).toHaveText('Oi! Vamos montar seu cantinho de estudos');
  await expect(page.locator('[data-a="bv-entrar"]')).toBeVisible();
  await page.fill('.bv input[name="nome"]', 'Ana');
  await page.click('.bv button[type=submit]');
  await page.click('[data-a="bv-cat"][data-v="Idiomas"]');
  await page.click('[data-a="bv-passo"][data-v="3"]');
  await page.click('[data-a="bv-passo"][data-v="4"]');
  // no fim: criar conta ou continuar sem conta
  await expect(page.locator('[data-a="bv-fim"]')).toHaveText([
    'Criar conta para sincronizar',
    'Continuar sem conta'
  ]);
  expect(await semRolagemLateral(page)).toBe(true);
  await page.click('[data-a="bv-fim"][data-v="local"]');
  await expect(page.locator('.topo-inicio h1')).toHaveText('Oi, Ana');
  await expect(page.locator('.aviso-fino', { hasText: 'só neste aparelho' })).toBeVisible();
  // amigos pedem conta
  await page.goto('index.html#amigos');
  await expect(page.locator('#view')).toContainText('Para ter amigos, crie uma conta');
  // recarregar continua sem conta (não volta para o login)
  await page.reload();
  await expect(page.locator('.login')).toHaveCount(0);
  // criar a conta depois, em Ajustes: abre o cadastro, que também deixa voltar sem conta
  await page.goto('index.html#ajustes');
  await page.click('[data-a="criar-conta"]');
  await expect(page.locator('.login-btn1')).toHaveText('Criar conta');
  // a conta nova vai levar os dados daqui
  expect(
    await page.evaluate(() => {
      levarDadosParaConta('nova');
      return JSON.parse(localStorage.getItem('estudos:v1:nova')).perfil.nome;
    })
  ).toBe('Ana');
  await page.click('[data-a="usar-sem-conta"]');
  await expect(page.locator('.topo-inicio h1')).toHaveText('Oi, Ana');
  expect(erros).toEqual([]);
});
