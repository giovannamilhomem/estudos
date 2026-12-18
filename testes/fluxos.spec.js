// Testes dos fluxos principais: cada teste faz o que uma pessoa faria no app
// (tocar nos botões, digitar) e confere se o resultado foi guardado certo.
const { test, expect } = require('@playwright/test');
const { HOJE, abrirApp, irPara, lerS, semRolagemLateral } = require('./apoio');

// depois de cada teste: nenhum erro de JavaScript e nada de rolagem para o lado
test.afterEach(async ({ page }) => {
  if (!page.__erros) return; // teste pulado
  expect(page.__erros, 'erros de JavaScript na página').toEqual([]);
  expect(await semRolagemLateral(page), 'rolagem para o lado').toBe(true);
});

test('criar categoria e matéria (assunto)', async ({ page }) => {
  await abrirApp(page, 'inicio');
  await page.click('[data-a="nova-cat"]');
  await page.fill('[data-rasc="nome"]', 'Concurso');
  await page.click('[data-a="salvar-cat"]');
  let S = await lerS(page);
  const cat = S.categorias.find((c) => c.nome === 'Concurso');
  expect(cat).toBeTruthy();

  await page.click('[data-a="novo-assunto"][data-id="' + cat.id + '"]');
  await page.fill('[data-form="assunto"] [name="nome"]', 'Português');
  await page.click('[data-form="assunto"] [type="submit"]');
  S = await lerS(page);
  expect(S.categorias.find((c) => c.id === cat.id).assuntos.map((a) => a.nome)).toEqual([
    'Português'
  ]);
  await expect(page.locator('#view')).toContainText('Português');
});

test('cronômetro: estudar 10 minutos e salvar a sessão', async ({ page }) => {
  await abrirApp(page, 'inicio');
  const antes = (await lerS(page)).sessoes.length;
  await page.click('[data-a="play"][data-id="as-voc"]');
  await expect(page).toHaveURL(/#timer/);
  await page.clock.runFor(10 * 60 * 1000);
  // pausa e retoma
  await page.click('[data-a="pausar"]');
  expect((await lerS(page)).atual.rodando).toBe(false);
  await page.click('[data-a="pausar"]');
  expect((await lerS(page)).atual.rodando).toBe(true);
  await page.click('[data-a="encerrar"]');
  await expect(page).toHaveURL(/#encerrar/);
  await page.click('[data-a="salvar-sessao"]');
  const S = await lerS(page);
  expect(S.sessoes.length).toBe(antes + 1);
  const nova = S.sessoes[S.sessoes.length - 1];
  expect(nova.assuntoId).toBe('as-voc');
  expect(nova.duracaoSeg).toBeGreaterThanOrEqual(600);
  expect(S.atual).toBeNull();
});

test('pomodoro: 25 minutos de foco e o aviso de pausa', async ({ page }) => {
  await abrirApp(page, 'inicio');
  await page.click('[data-a="play"][data-id="as-tcc"]');
  await page.click('[data-a="modo"][data-modo="pomodoro"]');
  let S = await lerS(page);
  expect(S.atual.modo).toBe('pomodoro');
  expect(S.atual.fase).toBe('foco');
  await page.clock.runFor(25 * 60 * 1000 + 2000);
  // o pomodoro espera a pessoa tocar para começar a pausa
  await page.click('[data-a="pomo-intervalo"]');
  S = await lerS(page);
  expect(S.atual.fase).toMatch(/pausa/);
  expect(S.atual.pomodoros).toBe(1);
  await page.click('[data-a="encerrar"]');
  await page.click('[data-a="salvar-sessao"]');
  S = await lerS(page);
  expect(S.sessoes[S.sessoes.length - 1].pomodoros).toBe(1);
});

test('Planner: nova tarefa, editar link, adiar e desfazer', async ({ page }) => {
  await abrirApp(page, 'planner');
  await page.fill('[data-form="tarefa"] [name="texto"]', 'Fazer resumo');
  await page.press('[data-form="tarefa"] [name="texto"]', 'Enter');
  let S = await lerS(page);
  const t = S.tarefas.find((x) => x.texto === 'Fazer resumo');
  expect(t.data).toBe(HOJE);

  // editar: tocar no nome abre a janela; colocar um link
  await page.click('[data-a="tarefa-editar"][data-id="' + t.id + '"]');
  await page.fill('[data-form="tarefa-editar"] [name="link"]', 'youtube.com/aula');
  await page.click('[data-form="tarefa-editar"] [type="submit"]');
  S = await lerS(page);
  expect(S.tarefas.find((x) => x.id === t.id).link).toBe('https://youtube.com/aula');

  // adiar para amanhã
  await page.click('[data-a="adiar-tarefa"][data-id="' + t.id + '"]');
  S = await lerS(page);
  expect(S.tarefas.find((x) => x.id === t.id).data).toBe('2026-12-09');
  // desfazer (botão do aviso)
  await page.click('[data-a="toast-desfazer"]');
  S = await lerS(page);
  expect(S.tarefas.find((x) => x.id === t.id).data).toBe(HOJE);

  // marcar como feita
  await page.check('[data-input="tarefa"][data-id="' + t.id + '"]', { force: true });
  S = await lerS(page);
  expect(S.tarefas.find((x) => x.id === t.id).feita).toBe(true);
});

test('Planner: levar as não feitas para amanhã', async ({ page }) => {
  await abrirApp(page, 'planner');
  await page.click('[data-a="adiar-todas"]');
  const S = await lerS(page);
  // as não feitas de hoje e de antes vão para amanhã; a feita fica
  expect(S.tarefas.find((x) => x.id === 't1').data).toBe('2026-12-09');
  expect(S.tarefas.find((x) => x.id === 't3').data).toBe('2026-12-09');
  expect(S.tarefas.find((x) => x.id === 't2').data).toBe(HOJE);
});

test('A agendar: agendar o plano todo', async ({ page }) => {
  await abrirApp(page, 'agendar');
  await page.click('[data-a="ag-plano"]');
  await expect(page.locator('#modal-root form')).toBeVisible();
  await page.click('#modal-root form [type="submit"]');
  const S = await lerS(page);
  const datas = ['plano-demo-2', 'plano-demo-3'].map(
    (id) => S.tarefas.find((x) => x.id === id).data
  );
  datas.forEach((d) => expect(d).toMatch(/^\d{4}-\d{2}-\d{2}$/));
  // continuam marcadas como parte do plano
  expect(S.tarefas.find((x) => x.id === 'plano-demo-2').aAgendar).toBe(true);
});

test('Planner: reagendar atrasadas do plano', async ({ page }) => {
  await abrirApp(page, 'planner');
  await page.click('[data-a="reagendar-plano"]');
  await page.click('#modal-root form [type="submit"]');
  const S = await lerS(page);
  // "Derivadas" estava atrasada (dia 3) e foi para hoje ou depois
  expect(S.tarefas.find((x) => x.id === 'plano-demo-1').data >= HOJE).toBe(true);
});

test('Hábitos: criar, marcar hoje e ver o ano', async ({ page }) => {
  await abrirApp(page, 'planner');
  await page.click('[data-a="planner-aba"][data-v="habitos"]');
  await page.click('[data-a="hb-novo"]');
  await page.fill('#modal-root [name="nome"]', 'Meditar');
  await page.click('#modal-root [type="submit"]');
  let S = await lerS(page);
  const h = S.habitos.find((x) => x.nome === 'Meditar');
  expect(h).toBeTruthy();
  // a caixinha do checklist fica escondida atrás do desenho; o clique vai direto nela
  await page.locator('[data-input="hb-ck"][data-id="' + h.id + '"]').evaluate((el) => el.click());
  S = await lerS(page);
  expect(S.habitos.find((x) => x.id === h.id).marcas[HOJE]).toBe(1);
  // hábito com meta de 8 copos: mais um
  await page.click('[data-a="hb-mais"][data-id="hb1"]');
  S = await lerS(page);
  expect(S.habitos.find((x) => x.id === 'hb1').marcas[HOJE]).toBe(4);
  await page.click('[data-a="hb-vista"][data-v="ano"]');
  await expect(page.locator('#view')).toContainText('Beber água');
});

test('Cadernos: texto, código, Rodar e exportar Markdown', async ({ page }) => {
  await abrirApp(page, 'cadernos');
  await page.click('[data-c="novo-caderno"] >> nth=0');
  await page.fill(
    '#modal-root [data-rasc="nome"], #modal-root input[name="nome"], #modal-root input',
    'Biologia'
  );
  await page.click('[data-c="salvar-capa"]');
  await expect(page).toHaveURL(/#caderno-/);
  await page.click('[data-c="nova-pagina"][data-tipo="texto"] >> nth=0');
  await expect(page).toHaveURL(/#pagina-/);

  // escreve no bloco de texto
  const texto = page.locator('[contenteditable="true"]').first();
  await texto.click();
  await page.keyboard.type('Células e tecidos');

  // insere um bloco de código JavaScript e roda
  await page.click('[data-c="inserir"]');
  await page.click('[data-c="ins"][data-v="codigo"]');
  const sel = page.locator('select[data-campo="code-lang"]').last();
  await sel.selectOption('javascript');
  const area = page.locator('textarea.code-in').last();
  await area.fill('console.log(2 + 3)');
  await page.locator('[data-c="code-rodar"]').last().click();
  await expect(page.locator('pre.code-saida').last()).toHaveText('5', { timeout: 15000 });

  // a página guardou os dois blocos
  const blocos = await page.evaluate(() => {
    const id = location.hash.replace('#pagina-', '');
    return window.EstudosCadernos.paraTeste.paginas.get(id).blocos.map((b) => b.t);
  });
  expect(blocos).toContain('texto');
  expect(blocos).toContain('codigo');

  // exportar em Markdown baixa um arquivo .md
  await page.click('[data-c="exportar-pagina"]');
  await page.click('[data-c="exp-formato"][data-v="md"]');
  const [baixado] = await Promise.all([
    page.waitForEvent('download'),
    page.click('[data-c="exp-ir"]')
  ]);
  expect(baixado.suggestedFilename()).toMatch(/\.md$/);
  const fs = require('fs');
  const md = fs.readFileSync(await baixado.path(), 'utf8');
  expect(md).toContain('Células e tecidos');
  expect(md).toContain('console.log(2 + 3)');
});

test('Cadernos: agenda de revisão dos flashcards', async ({ page }) => {
  await abrirApp(page, 'cadernos');
  await page.click('[data-c="novo-caderno"] >> nth=0');
  await page.fill('#modal-root input', 'Inglês');
  await page.click('[data-c="salvar-capa"]');
  await page.click('[data-c="nova-pagina"][data-tipo="texto"] >> nth=0');
  await page.click('[data-c="inserir"]');
  await page.click('[data-c="ins"][data-v="flashcards"]');
  // dois cartões
  await page.fill('[data-campo="fc-f"] >> nth=0', 'dog');
  await page.fill('[data-campo="fc-v"] >> nth=0', 'cachorro');
  await page.click('[data-c="fc-add"]');
  await page.fill('[data-campo="fc-f"] >> nth=1', 'cat');
  await page.fill('[data-campo="fc-v"] >> nth=1', 'gato');
  // cartões novos (sem agenda) contam como "para revisar hoje"
  expect(await page.evaluate(() => window.EstudosCadernos.cartoesParaHoje().length)).toBe(2);

  // revisar: um "Acertei" e um "Errei"
  await page.click('[data-c="revisar"]');
  for (const resposta of ['acertei', 'errei']) {
    await page.click('[data-c="virar"]');
    await page.click('[data-c="rev-resp"][data-v="' + resposta + '"]');
  }
  await expect(page.locator('#modal-root')).toContainText('1 de 2');
  const cards = await page.evaluate(() => {
    const id = location.hash.replace('#pagina-', '');
    return window.EstudosCadernos.paraTeste.paginas.get(id).blocos.find((b) => b.t === 'flashcards')
      .cards;
  });
  // os dois voltam amanhã (Errei: amanhã; Acertei no primeiro: intervalo de 1 dia)
  expect(cards.map((c) => [c.intervalo, c.revisarEm])).toEqual([
    [1, '2026-12-09'],
    [1, '2026-12-09']
  ]);
  expect(await page.evaluate(() => window.EstudosCadernos.cartoesParaHoje().length)).toBe(0);

  // a regra, cartão por cartão (hoje é 08/12/2026)
  const regra = await page.evaluate(() => {
    const ag = window.EstudosCadernos.paraTeste.agendarCartao;
    const casos = [
      [{}, 'acertei'],
      [{ intervalo: 1 }, 'acertei'],
      [{ intervalo: 3 }, 'acertei'],
      [{ intervalo: 7 }, 'acertei'],
      [{ intervalo: 14 }, 'acertei'],
      [{ intervalo: 30 }, 'acertei'],
      [{ intervalo: 7 }, 'dificil'],
      [{}, 'dificil'],
      [{ intervalo: 14 }, 'errei']
    ];
    return casos.map(([c, r]) => {
      ag(c, r);
      return [c.intervalo, c.revisarEm];
    });
  });
  expect(regra).toEqual([
    [1, '2026-12-09'],
    [3, '2026-12-11'],
    [7, '2026-12-15'],
    [14, '2026-12-22'],
    [30, '2027-01-07'],
    [30, '2027-01-07'],
    [7, '2026-12-15'],
    [1, '2026-12-09'],
    [1, '2026-12-09']
  ]);
});

// cria um caderno com uma página de flashcards (cartoes = [[frente, verso], ...])
async function criarCadernoComCartoes(page, nome, cartoes) {
  await irPara(page, 'cadernos');
  await page.click('[data-c="novo-caderno"] >> nth=0');
  await page.fill('#modal-root input', nome);
  await page.click('[data-c="salvar-capa"]');
  await page.click('[data-c="nova-pagina"][data-tipo="texto"] >> nth=0');
  await page.click('[data-c="inserir"]');
  await page.click('[data-c="ins"][data-v="flashcards"]');
  for (let i = 0; i < cartoes.length; i++) {
    // o app põe o cursor na frente do cartão logo depois de criar o bloco (inserirBlocos, 60 ms)
    // e de criar um cartão novo (focarUltimo, 30 ms); espera, senão o texto do verso vai para lá
    if (i) await page.click('[data-c="fc-add"]');
    await expect(page.locator('[data-campo="fc-f"] >> nth=' + i)).toBeFocused();
    await page.fill('[data-campo="fc-f"] >> nth=' + i, cartoes[i][0]);
    await page.fill('[data-campo="fc-v"] >> nth=' + i, cartoes[i][1]);
  }
}

test('Revisão do dia: cartão no Início, filtro, respostas e resumo', async ({ page }) => {
  await abrirApp(page, 'inicio');
  // sem cartões, o Início não mostra o cartão da revisão
  await expect(page.locator('#view .card[data-a="revisao-abrir"]')).toHaveCount(0);
  await criarCadernoComCartoes(page, 'Inglês', [
    ['dog', 'cachorro'],
    ['cat', 'gato']
  ]);
  await criarCadernoComCartoes(page, 'Química', [['H2O', 'água']]);
  await irPara(page, 'inicio');
  await expect(page.locator('#view .card[data-a="revisao-abrir"]')).toHaveText(
    /3\s*cartões para revisar hoje/
  );
  // o atalho "Revisar" no topo do Início mostra o mesmo número (1.11)
  await expect(page.locator('.atalhos [data-a="revisao-abrir"]')).toContainText('3');

  // abre a revisão e filtra pelo caderno Inglês
  await page.click('#view .card[data-a="revisao-abrir"]');
  await expect(page).toHaveURL(/#revisao$/);
  await expect(page.locator('[data-input="revisao-caderno"] option')).toHaveCount(3);
  expect(await semRolagemLateral(page)).toBe(true);
  await page.selectOption('[data-input="revisao-caderno"]', { label: 'Inglês (2)' });
  await expect(page.locator('#view')).toContainText('1 de 2 · Inglês');

  // as respostas só aparecem depois de virar
  await expect(page.locator('[data-a="revisao-resp"]')).toHaveCount(0);
  await page.click('[data-a="revisao-virar"]');
  await expect(page.locator('.flashcard')).toContainText('cachorro');
  expect(await semRolagemLateral(page)).toBe(true);
  await page.click('[data-a="revisao-resp"][data-v="errei"]');
  await page.click('[data-a="revisao-virar"]');
  await page.click('[data-a="revisao-resp"][data-v="acertei"]');

  // o resumo
  await expect(page.locator('#view')).toContainText('1 de 2');
  await expect(page.locator('#view')).toContainText('Errei 1');
  await expect(page.locator('#view')).toContainText('Acertei 1');
  const agenda = await page.evaluate(() =>
    window.EstudosCadernos.cartoesParaHoje().map((x) => x.cartao.f)
  );
  expect(agenda).toEqual(['H2O']); // só sobrou o de Química

  // voltar ao Início: agora é 1 cartão
  await page.click('[data-a="revisao-voltar"]');
  await expect(page).toHaveURL(/#inicio$/);
  await expect(page.locator('#view .card[data-a="revisao-abrir"]')).toHaveText(
    /1\s*cartão para revisar hoje/
  );

  // revisar o último (de todos os cadernos) e o cartão some do Início
  await page.click('#view .card[data-a="revisao-abrir"]');
  await page.click('[data-a="revisao-virar"]');
  await page.click('[data-a="revisao-resp"][data-v="dificil"]');
  await expect(page.locator('#view')).toContainText('Gabaritou!');
  await page.click('[data-a="revisao-voltar"]');
  await expect(page.locator('#view .card[data-a="revisao-abrir"]')).toHaveCount(0);
});

test('Cadernos: Tab no tópico novo vira subtópico embaixo do texto (1.12.1)', async ({ page }) => {
  await abrirApp(page, 'cadernos');
  await page.click('[data-c="novo-caderno"] >> nth=0');
  await page.fill('#modal-root input', 'Git');
  await page.click('[data-c="salvar-capa"]');
  await page.click('[data-c="nova-pagina"][data-tipo="texto"] >> nth=0');
  const ed = page.locator('[contenteditable="true"]').first();
  await ed.click();
  const k = page.keyboard;
  await k.type('Git - Versionamento local');
  await k.press('Enter');
  await k.type('- software de controle de versão');
  await k.press('Enter');
  await k.type('VCS distribuído');
  // o caso do erro: uma lista vazia esquecida no começo do tópico (vem de edições antigas)
  await page.evaluate(() => {
    const li = document.querySelectorAll('[contenteditable="true"] li')[1];
    li.prepend(document.createElement('ul'));
    const r = document.createRange();
    r.selectNodeContents(li);
    r.collapse(false);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  });
  await k.press('Enter');
  await k.press('Tab');
  await k.type('commits locais');
  const html = await ed.evaluate((el) => el.innerHTML);
  expect(html).toContain('<li>VCS distribuído<ul><li>commits locais</li></ul></li>');

  // uma nota que já ficou assim é consertada ao guardar: a sub-lista vai para depois do texto
  const arrumado = await page.evaluate(() =>
    limparHTML('<ul><li>A<ul></ul></li><li><ul><li>filho</li></ul>B</li></ul>')
  );
  expect(arrumado).toBe('<ul><li>A</li><li>B<ul><li>filho</li></ul></li></ul>');
});

test('Cadernos: escrita à mão (um traço na folha)', async ({ page }) => {
  await abrirApp(page, 'cadernos');
  await page.click('[data-c="novo-caderno"] >> nth=0');
  await page.fill('#modal-root input', 'Desenhos');
  await page.click('[data-c="salvar-capa"]');
  await page.click('[data-c="nova-pagina"][data-tipo="folha"] >> nth=0');
  const canvas = page.locator('.folha canvas, canvas').first();
  await expect(canvas).toBeVisible();
  await canvas.scrollIntoViewIfNeeded();
  const caixa = await canvas.boundingBox();
  const x = caixa.x + 40,
    y = caixa.y + 60;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) await page.mouse.move(x + i * 12, y + i * 6);
  await page.mouse.up();
  await page.waitForTimeout(300);
  const tracos = await page.evaluate(() => {
    const id = location.hash.replace('#pagina-', '');
    const p = window.EstudosCadernos.paraTeste.paginas.get(id);
    return p.blocos[0].tracos.length;
  });
  expect(tracos).toBe(1);
});

test('Escrita à mão: rejeição da palma (caneta, palma, pinça e toque grande)', async ({ page }) => {
  await abrirApp(page, 'cadernos');
  await page.click('[data-c="novo-caderno"] >> nth=0');
  await page.fill('#modal-root input', 'Palma');
  await page.click('[data-c="salvar-capa"]');
  await page.click('[data-c="nova-pagina"][data-tipo="folha"] >> nth=0');
  const canvas = page.locator('.folha canvas.tinta').first();
  await expect(canvas).toBeVisible();
  await canvas.scrollIntoViewIfNeeded();
  // manda eventos de ponteiro "de mentira" para a folha e conta rolagens e traços
  await page.evaluate(() => {
    window.__rolou = 0;
    const scrollBy = window.scrollBy.bind(window);
    window.scrollBy = (x, y) => {
      if (y || x) window.__rolou++;
      scrollBy(x, y);
    };
    window.__ev = (tipo, id, pt, dx, dy, extra) => {
      const cv = document.querySelector('.folha canvas.tinta');
      const r = cv.getBoundingClientRect();
      cv.dispatchEvent(
        new PointerEvent(tipo, {
          bubbles: true,
          cancelable: true,
          pointerId: id,
          pointerType: pt,
          isPrimary: pt === 'pen' || id === 11,
          clientX: r.left + dx,
          clientY: r.top + dy,
          buttons: tipo === 'pointerup' || tipo === 'pointerover' ? 0 : extra && extra.solto ? 0 : 1,
          pressure: pt === 'pen' ? 0.6 : 0.5,
          width: (extra && extra.w) || 10,
          height: (extra && extra.w) || 10
        })
      );
    };
    window.__tracos = () => {
      const id = location.hash.replace('#pagina-', '');
      const p = window.EstudosCadernos.paraTeste.paginas.get(id);
      return (p.blocos[0].tracos || []).length;
    };
  });
  const passo = (js) => page.evaluate(js);

  // 1) caneta escrevendo + palma encostando e se mexendo: só a caneta risca, nada rola
  await passo(() => {
    __ev('pointerdown', 1, 'pen', 40, 60);
    __ev('pointerdown', 11, 'touch', 150, 220);
    __ev('pointerdown', 12, 'touch', 200, 260);
    for (let i = 1; i <= 8; i++) {
      __ev('pointermove', 1, 'pen', 40 + i * 10, 60 + i * 4);
      __ev('pointermove', 11, 'touch', 150 - i * 8, 220 - i * 12);
      __ev('pointermove', 12, 'touch', 200 + i * 8, 260 + i * 12);
    }
    __ev('pointerup', 11, 'touch', 90, 130);
    __ev('pointerup', 12, 'touch', 260, 350);
    __ev('pointerup', 1, 'pen', 120, 92);
  });
  expect(await passo(() => __tracos())).toBe(1);
  expect(await passo(() => window.__rolou)).toBe(0);
  const zoom0 = await passo(() => uiCaderno.zoom);
  expect(await passo(() => uiCaderno.soCaneta)).toBe(true);

  // 2) pinça com dois dedos durante o traço da caneta: não dá zoom e não corta o traço
  await page.waitForTimeout(600);
  await passo(() => {
    __ev('pointerdown', 2, 'pen', 40, 120);
    __ev('pointermove', 2, 'pen', 70, 130);
    __ev('pointerdown', 21, 'touch', 150, 200);
    __ev('pointerdown', 22, 'touch', 170, 220);
    for (let i = 1; i <= 6; i++) {
      __ev('pointermove', 21, 'touch', 150 - i * 15, 200 - i * 15);
      __ev('pointermove', 22, 'touch', 170 + i * 15, 220 + i * 15);
      __ev('pointermove', 2, 'pen', 70 + i * 8, 130 + i * 3);
    }
    __ev('pointerup', 21, 'touch', 60, 110);
    __ev('pointerup', 22, 'touch', 260, 310);
    __ev('pointerup', 2, 'pen', 118, 148);
  });
  expect(await passo(() => __tracos())).toBe(2);
  expect(await passo(() => uiCaderno.zoom)).toBe(zoom0);

  // 3) caneta pairando (sem encostar): o dedo que chega não rola
  await page.waitForTimeout(600);
  await passo(() => {
    __ev('pointerover', 3, 'pen', 60, 60, { solto: true });
    __ev('pointermove', 3, 'pen', 62, 62, { solto: true });
    __ev('pointerdown', 31, 'touch', 150, 300);
    for (let i = 1; i <= 5; i++) __ev('pointermove', 31, 'touch', 150, 300 - i * 20);
    __ev('pointerup', 31, 'touch', 150, 200);
    __ev('pointerout', 3, 'pen', 62, 62, { solto: true });
  });
  expect(await passo(() => window.__rolou)).toBe(0);

  // 4) sem a caneta (depois da folga), o dedo volta a rolar no modo "Só caneta"
  await page.waitForTimeout(600);
  await passo(() => {
    __ev('pointerdown', 41, 'touch', 150, 300);
    for (let i = 1; i <= 5; i++) __ev('pointermove', 41, 'touch', 150, 300 - i * 20);
    __ev('pointerup', 41, 'touch', 150, 200);
  });
  expect(await passo(() => window.__rolou)).toBeGreaterThan(0);
  expect(await passo(() => __tracos())).toBe(2);

  // 5) modo dedo: toque grande (palma) não risca; dedo normal risca
  await passo(() => {
    uiCaderno.soCaneta = false;
    __ev('pointerdown', 51, 'touch', 40, 200, { w: 60 });
    for (let i = 1; i <= 6; i++) __ev('pointermove', 51, 'touch', 40 + i * 12, 200 + i * 5, { w: 60 });
    __ev('pointerup', 51, 'touch', 112, 230, { w: 60 });
    __ev('pointerdown', 52, 'touch', 40, 260);
    for (let i = 1; i <= 6; i++) __ev('pointermove', 52, 'touch', 40 + i * 12, 260 + i * 5);
    __ev('pointerup', 52, 'touch', 112, 290);
  });
  expect(await passo(() => __tracos())).toBe(3);

  // 6) modo dedo: a palma encosta antes e já começa a riscar; quando a caneta encosta, o risco da palma some
  await passo(() => {
    __ev('pointerdown', 61, 'touch', 40, 330);
    for (let i = 1; i <= 4; i++) __ev('pointermove', 61, 'touch', 40 + i * 10, 330 + i * 4);
    __ev('pointerdown', 6, 'pen', 60, 380);
    for (let i = 1; i <= 5; i++) __ev('pointermove', 6, 'pen', 60 + i * 10, 380 + i * 3);
    __ev('pointerup', 61, 'touch', 80, 346);
    __ev('pointerup', 6, 'pen', 110, 395);
  });
  expect(await passo(() => __tracos())).toBe(4);
});

test('Estatísticas: dia, semana e mês', async ({ page }) => {
  await abrirApp(page, 'stats');
  for (const aba of ['dia', 'semana', 'mes']) {
    await page.click('[data-a="stats-aba"][data-v="' + aba + '"]');
    await expect(page.locator('#view')).toContainText(/\d+h|\d+min/);
  }
});

test('Conquistas: mostra nível e medalhas', async ({ page }) => {
  await abrirApp(page, 'conquistas');
  await expect(page.locator('#view')).toContainText(/Nível/i);
  await expect(page.locator('#view')).toContainText('Primeira sessão');
});

test('Modo escuro: o interruptor troca o tema e lembra a escolha', async ({ page }) => {
  await abrirApp(page, 'ajustes');
  const antes = await page.evaluate(() => document.documentElement.dataset.temaAtual);
  await page.locator('#view [data-input="tema-sw"]').evaluate((el) => el.click());
  // o tema troca depois da animação do interruptor (um pouquinho depois)
  await expect
    .poll(() => page.evaluate(() => document.documentElement.dataset.temaAtual))
    .not.toBe(antes);
  const depois = await page.evaluate(() => document.documentElement.dataset.temaAtual);
  await page.reload();
  await page.waitForSelector('#view > *');
  expect(await page.evaluate(() => document.documentElement.dataset.temaAtual)).toBe(depois);
});

test('Prazos: criar uma prova', async ({ page }) => {
  await abrirApp(page, 'prazos');
  await page.click('[data-a="prazo-novo"]');
  await page.fill('#modal-root [name="titulo"]', 'Prova de Física');
  await page.click('#modal-root [type="submit"]');
  const S = await lerS(page);
  expect(S.prazos.some((p) => p.titulo === 'Prova de Física')).toBe(true);
});

test('Menu e atalhos: Amigos na barra, atalhos do Início e menu ☰ com ícones', async ({
  page
}, info) => {
  await abrirApp(page, 'inicio');
  // a barra tem Amigos (e não mais Conquistas); os atalhos (só no PC) ficam em .ml-extras
  await expect(page.locator('#nav > a[data-aba]')).toHaveText([
    'Início',
    'Planner',
    'Cadernos',
    'Amigos',
    'Estatísticas'
  ]);
  // atalho Hábitos: abre o Planner já na aba Hábitos (0 de 2 completos hoje)
  await expect(page.locator('.atalhos .atalho >> nth=0')).toContainText('Hábitos');
  await expect(page.locator('.atalhos .atalho >> nth=0')).toContainText('0/2');
  await page.click('.atalhos [data-a="atalho-habitos"]');
  await expect(page).toHaveURL(/#planner$/);
  await expect(page.locator('[data-a="planner-aba"][data-v="habitos"]')).toHaveClass(/on/);
  // Conquistas pelas Estatísticas, com a aba Estatísticas acesa
  await page.goto('index.html#stats');
  await page.click('#view a[href="#conquistas"]');
  await expect(page).toHaveURL(/#conquistas$/);
  // no PC a barra fixa tem Conquistas (acende ela); no celular a barra de baixo acende Estatísticas
  await expect(page.locator('#nav a.ativo')).toContainText(
    info.project.name === 'pc' ? 'Conquistas' : 'Estatísticas'
  );
  // menu ☰ (1.12.2: o mesmo do menu fixo): 5 telas + 7 atalhos (1.14: Planos de estudo), cada uma com ícone, e o rodapé
  await page.goto('index.html#inicio');
  // no PC o botão ☰ fica escondido (o menu lateral já aparece); abre a gaveta direto
  await page.evaluate(() => abrirMenu());
  const lista = page.locator('.gaveta-painel .ml-lista a[data-aba]');
  await expect(lista).toHaveCount(12);
  await expect(page.locator('.gaveta-painel .ml-lista a[data-aba] svg')).toHaveCount(12);
  await expect(page.locator('.gaveta-painel .ml-grupo')).toHaveText('Atalhos');
  await expect(page.locator('.gaveta-painel .ml-rodape')).toContainText('Nível');
  await expect(page.locator('.gaveta-painel a.ativo')).toContainText('Início');
  if (info.project.name === 'pc') {
    // o menu fixo tem os mesmos itens, na mesma ordem
    const fixo = await page.$$eval('#nav a[data-aba]', (as) => as.map((a) => a.dataset.aba));
    const doMenu = await lista.evaluateAll((as) => as.map((a) => a.dataset.aba));
    expect(fixo).toEqual(doMenu);
  }
  expect(await semRolagemLateral(page)).toBe(true);
  await page.click('.gaveta-painel a[href="#prazos"]');
  await expect(page).toHaveURL(/#prazos$/);
});

test('Início: nível no cartão roxo, aviso discreto que some e duas colunas no PC', async ({
  page
}, info) => {
  await abrirApp(page, 'inicio');
  // o nível fica dentro do cartão roxo, junto do "Estudado hoje"
  await expect(page.locator('.hero-junto .hero-nivel')).toContainText(/Nível \d+ · /);
  await expect(page.locator('.hero-junto .hero-btn')).toBeVisible();
  // o campo do nome não aparece mais no Início
  await expect(page.locator('[data-form="nome"]')).toHaveCount(0);
  // duas colunas só no PC
  const display = await page.locator('.colunas').evaluate((el) => getComputedStyle(el).display);
  expect(display).toBe(info.project.name === 'pc' ? 'grid' : 'flex');
  expect(await semRolagemLateral(page)).toBe(true);
  // o aviso do resumo da semana some depois de aberto
  const aviso = page.locator('.aviso-fino [data-a="abrir-resumo"]');
  await expect(aviso).toContainText('Semana passada');
  await aviso.click();
  await expect(page).toHaveURL(/#semana$/);
  await page.goto('index.html#inicio');
  await expect(page.locator('.aviso-fino')).toHaveCount(0);
});

test('Plano: tela com todas as tarefas, marcar feita, exportar, desagendar e agendar', async ({
  page
}) => {
  await abrirApp(page, 'planner');
  // tocar no nome do plano abre a tela dele
  await page.click('.pl-cartao a.pl-nome');
  await expect(page).toHaveURL(/#plano\?b=plano-demo-/);
  await expect(page.locator('h1')).toHaveText('Plano de Cálculo');
  await expect(page.locator('.pl-topo')).toContainText('1 de 4 feitas');
  // agrupadas por semana; 1.14: a data é um botão (vermelho se atrasada, "Agendar" se não tem)
  await expect(page.locator('.pl-grupo > .row .bold')).toHaveText(['Semana 1', 'Semana 2']);
  const linha = (txt) => page.locator('.pl-t', { hasText: txt });
  const data = (txt) => linha(txt).locator('.tarefa-data');
  await expect(linha('Limites').locator('.pl-sit')).toHaveText('Feita');
  await expect(data('Derivadas')).toHaveClass(/atraso/);
  await expect(data('Derivadas')).toHaveText('qui, 3/12');
  await expect(data('Integrais')).toHaveClass(/sem/);
  await expect(data('Integrais')).toHaveText('Agendar');
  await expect(linha('Séries').locator('a.tarefa-link')).toHaveAttribute(
    'href',
    'https://exemplo.com/series'
  );
  expect(await semRolagemLateral(page)).toBe(true);
  // marcar como feita daqui
  await linha('Integrais').locator('.ck').click();
  await expect(page.locator('.pl-topo')).toContainText('2 de 4 feitas');
  // o Markdown tem o progresso e a lista de tarefas
  const md = await page.evaluate(() => mdPlano(planoAberto()));
  expect(md).toContain('# Plano de Cálculo');
  expect(md).toContain('Progresso: 2 de 4 tarefas feitas (50%)');
  expect(md).toContain('## Semana 1');
  expect(md).toContain('- [x] Limites · 01/12/2026');
  expect(md).toContain('- [ ] Séries · [material](https://exemplo.com/series)');
  // desagendar o que falta: a Derivadas volta para "A agendar"
  await page.click('[data-a="plano-desagendar"]');
  await page.click('.modal .btn:not(.contorno):not(.claro) >> text=Desagendar');
  await expect(data('Derivadas')).toHaveText('Agendar');
  // agendar as que faltam (Derivadas e Séries), na ordem do plano
  await page.click('[data-a="plano-agendar"]');
  await expect(page.locator('.modal')).toContainText('2 tarefas não feitas');
  await page.click('.modal button[type=submit]');
  await expect(page).toHaveURL(/#planner$/);
  await page.goto('index.html#plano?b=plano-demo-');
  await expect(data('Derivadas')).not.toHaveText('Agendar');
  await expect(linha('Limites').locator('.pl-sit')).toHaveText('Feita');
});

test('Boas-vindas: nome, categorias com sugestões, meta e começar', async ({ page }) => {
  // sem nenhum dado guardado: é a primeira vez neste aparelho
  await abrirApp(page, 'inicio', null);
  await expect(page.locator('.bv-titulo')).toHaveText('Oi! Vamos montar seu cantinho de estudos');
  await expect(page.locator('#nav')).toBeHidden();
  expect(await semRolagemLateral(page)).toBe(true);
  // passo 1: nome
  await page.fill('.bv input[name="nome"]', 'Gi');
  await page.click('.bv button[type=submit]');
  // passo 2: categoria sugerida, matérias sugeridas e uma matéria própria
  await expect(page.locator('.bv-titulo')).toHaveText('O que você estuda?');
  await page.click('[data-a="bv-cat"][data-v="ENEM e vestibular"]');
  await page.click('[data-a="bv-mat"][data-v="Redação"]');
  await page.click('[data-a="bv-mat"][data-v="Matemática"]');
  await page.fill('[data-form="bv-outra-mat"] input', 'Filosofia');
  await page.press('[data-form="bv-outra-mat"] input', 'Enter');
  await expect(page.locator('[data-a="bv-mat"].on')).toHaveCount(3);
  expect(await semRolagemLateral(page)).toBe(true);
  await page.click('[data-a="bv-passo"][data-v="3"]');
  // passo 3: meta do dia
  await page.click('[data-a="bv-meta"][data-v="60"]');
  await page.click('[data-a="bv-passo"][data-v="4"]');
  await expect(page.locator('.bv-titulo')).toHaveText('Tudo pronto, Gi!');
  // sem sincronização (modo local) aparece só "Começar"
  await expect(page.locator('[data-a="bv-fim"]')).toHaveCount(1);
  await page.click('[data-a="bv-fim"]');
  // no Início: nome, só a categoria escolhida e a meta de 1 h
  await expect(page.locator('.topo-inicio h1')).toHaveText('Oi, Gi');
  await expect(page.locator('[data-a="editar-cat"]')).toHaveCount(1);
  await expect(page.locator('[data-a="editar-cat"]')).toContainText('ENEM e vestibular');
  await expect(page.locator('#view')).toContainText('Filosofia');
  await expect(page.locator('#meta-hoje')).toContainText('1h');
  // quem já usa (tem dados) não vê de novo
  await page.reload();
  await expect(page.locator('.bv')).toHaveCount(0);
  await expect(page.locator('.topo-inicio h1')).toHaveText('Oi, Gi');
});

test('Categorias que sumiram ao sincronizar: guarda e recupera (1.11.1)', async ({ page }) => {
  await abrirApp(page, 'inicio');
  // a "nuvem" mais nova veio com as categorias das boas-vindas no lugar das antigas
  await page.evaluate(() => {
    const nuvem = JSON.parse(JSON.stringify(S));
    nuvem.categorias = [{ id: 'cat-nova', nome: 'Cursos', cor: '#5B4BDB', assuntos: [{ id: 'as-n', nome: 'Curso online' }] }];
    nuvem.metas.diariaMin = 60;
    nuvem.atualizadoEm = Date.now() + 1000;
    const velho = S;
    S = mesclar(S, nuvem);
    guardarSeSumiram(velho, S);
    render();
  });
  const cartao = page.locator('#view .card.recuperar');
  await expect(cartao).toContainText('Faculdade, Inglês');
  await cartao.locator('[data-a="recuperar-categorias"]').click();
  await page.click('[data-a="conf-sim"]');
  await expect(cartao).toHaveCount(0);
  const dados = await lerS(page);
  expect(dados.categorias.map((c) => c.nome)).toEqual(['Faculdade', 'Inglês']);
  await semRolagemLateral(page);

  // levar os dados para a conta: a cópia vai com data zero (a conta antiga ganha)
  const data = await page.evaluate(() => {
    localStorage.setItem(BASE_CHAVE + ':levar-para-conta', '1');
    localStorage.removeItem(BASE_CHAVE + ':conta-x');
    levarDadosParaConta('conta-x');
    return JSON.parse(localStorage.getItem(BASE_CHAVE + ':conta-x')).atualizadoEm;
  });
  expect(data).toBe(0);
});

test('Seu dia no Início e tarefas de hoje durante o timer (1.12)', async ({ page }, info) => {
  const foto = (nome) =>
    process.env.FOTOS &&
    page.screenshot({ path: process.env.FOTOS + '/' + nome + '-' + info.project.name + '.png', fullPage: true });
  await abrirApp(page, 'inicio');
  const dia = page.locator('#view .seu-dia');
  // hoje: Ler capítulo 2 (TCC), Revisar slides (feita), e as atrasadas Lista de exercícios e Derivadas
  await expect(dia).toContainText('1 de 4 feitas');
  await expect(dia.locator('.dia-grupo')).toHaveText([/TCC/, /Sem assunto/]);
  await expect(dia).toContainText('de ontem');
  await expect(dia).not.toContainText('Revisar slides');
  await foto('seu-dia');
  await dia.locator('[data-input="tarefa"][data-id="t1"]').check();
  await expect(dia).toContainText('2 de 4 feitas');
  expect(await semRolagemLateral(page)).toBe(true);

  // estudar a tarefa "Derivadas": o timer mostra as tarefas de hoje, a da sessão em destaque
  await dia.locator('[data-a="play-tarefa"][data-id="plano-demo-1"]').click();
  await expect(page).toHaveURL(/#timer/);
  const caixa = page.locator('#view .dia-timer');
  await expect(caixa).toContainText('2 de 4 feitas');
  await expect(caixa.locator('.dia-item').first()).toHaveClass(/daqui/);
  await expect(caixa.locator('.dia-item').first()).toContainText('Derivadas');
  await expect(caixa.locator('.dia-item').last()).toHaveClass(/feita/);

  // nova tarefa durante a sessão: hoje, no assunto da sessão
  await caixa.locator('[name="texto"]').fill('Resumo do artigo');
  await caixa.locator('[name="texto"]').press('Enter');
  await expect(caixa).toContainText('2 de 5 feitas');
  const S1 = await lerS(page);
  const nova = S1.tarefas.find((t) => t.texto === 'Resumo do artigo');
  expect(nova.data).toBe('2026-12-08');
  expect(nova.assuntoId).toBe('as-tcc');
  await expect(page.locator('#view [data-form="tarefa-dia"] [name="texto"]')).toBeFocused();
  await foto('timer-tarefas');

  // marcar como feita no timer
  await caixa.locator('[data-input="tarefa"][data-id="plano-demo-1"]').check();
  await expect(caixa).toContainText('3 de 5 feitas');
  expect((await lerS(page)).tarefas.find((t) => t.id === 'plano-demo-1').feita).toBe(true);
  expect(await semRolagemLateral(page)).toBe(true);
});

test('Menu: esconder e mostrar no PC', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'só no PC');
  await abrirApp(page, 'inicio');
  await page.click('[data-a="menu-recolher"]');
  expect(
    await page.evaluate(() => document.documentElement.classList.contains('menu-recolhido'))
  ).toBe(true);
  await expect(page.locator('#nav')).toBeHidden();
  await page.click('#gaveta-flut');
  // o ☰ abre o mesmo menu, com "Fixar menu" no lugar de "Esconder menu"
  await expect(page.locator('.gaveta-painel .ml-lista a[data-aba]')).toHaveCount(12);
  await expect(page.locator('.gaveta-painel [data-a="menu-mostrar"]')).toHaveText('Fixar menu');
  await page.click('[data-a="menu-mostrar"]');
  expect(
    await page.evaluate(() => document.documentElement.classList.contains('menu-recolhido'))
  ).toBe(false);
  await expect(page.locator('#nav')).toBeVisible();
});

test('Níveis: fases até o 20, desenhos e janelinha ao subir (1.13)', async ({ page }) => {
  await abrirApp(page, 'conquistas');
  // até o 11 igual a antes; do 11 em diante +250 por nível; do 20 em diante o título fica o último
  const r = await page.evaluate(() => ({
    xp: [1, 10, 11, 12, 20].map(xpParaSubir),
    t: [1, 5, 11, 12, 20, 25].map(tituloDoNivel),
    total11: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].reduce((s, n) => s + xpParaSubir(n), 0)
  }));
  expect(r.xp).toEqual([100, 550, 800, 1050, 3050]);
  expect(r.total11).toBe(3250);
  expect(r.t).toEqual(['Semente', 'Flor', 'Floresta lendária', 'Fruto', 'Mundo verde', 'Mundo verde']);
  // o desenho no quadrado de Conquistas, no Início e no menu
  await expect(page.locator('.hero .nivel-quadro svg.des-nivel')).toHaveCount(1);
  // o nível de agora (os dados de exemplo já somam o XP das medalhas)
  const n = await page.evaluate(() => nivelDe(resumoXP().xp).nivel);
  const t = (k) => page.evaluate((x) => tituloDoNivel(x), k);
  await expect(page.locator('.hero .display')).toContainText('Nível ' + n + ' · ' + (await t(n)));
  // sobe de nível com outra janela aberta: espera ela fechar
  await page.evaluate(() => {
    abrirModal('<p id="outra">outra janela</p>');
    const nv = nivelDe(resumoXP().xp);
    S.xpExtra.push({ id: 'xp-teste', xp: nv.prox - nv.atual, em: Date.now(), motivo: 'teste' });
    salvar();
    avisarNivelNovo(nv.nivel);
  });
  await page.waitForTimeout(300);
  await expect(page.locator('#outra')).toBeVisible();
  await expect(page.locator('.nivel-novo')).toHaveCount(0);
  await page.evaluate(() => fecharModal());
  await expect(page.locator('.nivel-novo h2')).toHaveText('Você virou ' + (await t(n + 1)) + '!');
  await expect(page.locator('.nivel-novo svg.des-nivel')).toHaveCount(1);
  expect(await semRolagemLateral(page)).toBe(true);
  await page.click('.nivel-novo [data-a="fechar-modal"]');
  await expect(page.locator('.nivel-novo')).toHaveCount(0);
  await page.goto('index.html#inicio');
  await expect(page.locator('.hero-nivel svg.des-nivel')).toHaveCount(1);
  await expect(page.locator('.hero-nivel')).toContainText('Nível ' + (n + 1) + ' · ' + (await t(n + 1)));
});

// ---------- 1.14 ----------
// abre o leque do botão + da página e toca numa opção
async function noBotaoMais(page, opcao) {
  // tira o cursor do texto (o botão some enquanto a pessoa digita)
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  await expect(page.locator('#pm')).not.toHaveClass(/oculto/);
  await page.click('#pm .pm-btn');
  await expect(page.locator('#pm')).toHaveClass(/aberto/);
  await page.click('#pm .pm-sub[data-v="' + opcao + '"]');
}
const idDaPagina = (page) => page.evaluate(() => location.hash.replace('#pagina-', ''));
const lerPagina = (page, id) =>
  page.evaluate(
    (x) => JSON.parse(JSON.stringify(window.EstudosCadernos.paraTeste.paginas.get(x))),
    id
  );

test('Página: assunto, botão + (tarefa, revisar, fixar, duplicar, estudar) e tela do assunto (1.14)', async ({
  page
}) => {
  await abrirApp(page, 'cadernos');
  await page.click('[data-c="novo-caderno"] >> nth=0');
  await page.fill('#modal-root input', 'Biologia');
  await page.click('[data-c="salvar-capa"]');
  await page.click('[data-c="nova-pagina"][data-tipo="texto"] >> nth=0');
  await expect(page).toHaveURL(/#pagina-/);
  const id = await idDaPagina(page);
  await page.evaluate((x) => {
    const t = window.EstudosCadernos.paraTeste;
    const p = t.paginas.get(x);
    p.titulo = 'Mitose';
    t.gravarPagina(p);
    t.rerenderPagina();
  }, id);

  // assunto da página: "+ Assunto" e escolher TCC
  await page.click('[data-c="pg-assunto"]');
  await page.click('#modal-root .pa-op[data-v="as-tcc"]');
  expect((await lerPagina(page, id)).assuntoId).toBe('as-tcc');
  await expect(page.locator('.pg-assunto:not(.vazio)')).toContainText('TCC');
  expect(await semRolagemLateral(page)).toBe(true);

  // + › Tarefa: tarefa para hoje ligada à página e ao assunto
  await noBotaoMais(page, 'tarefa');
  await expect(page.locator('#modal-root [name="texto"]')).toHaveValue('Revisar: Mitose');
  await page.fill('#modal-root [name="texto"]', 'Resumo da mitose');
  await page.click('#modal-root [data-form="tarefa-pagina"] [type="submit"]');
  let S = await lerS(page);
  const t = S.tarefas.find((x) => x.texto === 'Resumo da mitose');
  expect(t.paginaId).toBe(id);
  expect(t.assuntoId).toBe('as-tcc');
  expect(t.data).toBe(HOJE);

  // + › Mais: lembrar de revisar em 1 dia e fixar no topo
  await noBotaoMais(page, 'mais');
  await page.click('#modal-root [data-c="pg-revisar"][data-d="1"]');
  expect((await lerPagina(page, id)).revisarEm).toBe('2026-12-09');
  await noBotaoMais(page, 'mais');
  await page.click('#modal-root [data-c="pg-fixar"]');
  expect((await lerPagina(page, id)).fixada).toBe(true);

  // + › Mais › Duplicar: abre a cópia (com o mesmo assunto, sem o lembrete e sem fixar)
  await noBotaoMais(page, 'mais');
  await page.click('#modal-root [data-c="pg-duplicar"]');
  await expect(page).not.toHaveURL(new RegExp('#pagina-' + id + '$'));
  const copia = await lerPagina(page, await idDaPagina(page));
  expect(copia.titulo).toBe('Mitose (cópia)');
  expect(copia.assuntoId).toBe('as-tcc');
  expect(copia.revisarEm).toBeUndefined();
  expect(copia.fixada).toBeUndefined();

  // a lista do caderno: a fixada vem primeiro, com o alfinete
  await page.goto('index.html#caderno-' + copia.cadernoId);
  await expect(page.locator('.pg-fixa')).toHaveCount(1);

  // a tarefa no Planner mostra o link da página
  await irPara(page, 'planner');
  const linhaT = page.locator('.lista-item.tarefa', { hasText: 'Resumo da mitose' });
  await expect(linhaT.locator('a.tarefa-pagina')).toHaveAttribute('href', '#pagina-' + id);

  // revisar hoje: aparece no Seu dia; "Revisei" tira o lembrete
  await page.evaluate((x) => {
    const t = window.EstudosCadernos.paraTeste;
    const p = t.paginas.get(x);
    p.revisarEm = '2026-12-08';
    t.gravarPagina(p);
  }, id);
  await irPara(page, 'inicio');
  const dia = page.locator('#view .seu-dia');
  await expect(dia).toContainText('Páginas para revisar');
  await expect(dia.locator('.dia-pag')).toContainText('Mitose');
  await dia.locator('[data-a="pagina-revisei"]').click();
  await expect(page.locator('#view .dia-pag')).toHaveCount(0);
  expect((await lerPagina(page, id)).revisarEm).toBeUndefined();

  // tela do assunto: a página aparece em "Páginas deste assunto"
  await page.goto('index.html#assunto?id=as-tcc');
  await expect(page.locator('.as-nome')).toContainText('TCC');
  await expect(page.locator('#view')).toContainText('Mitose');
  expect(await semRolagemLateral(page)).toBe(true);

  // + › Estudar: começa a sessão no assunto da página
  await page.goto('index.html#pagina-' + id);
  await noBotaoMais(page, 'estudar');
  await expect(page).toHaveURL(/#timer/);
  S = await lerS(page);
  expect(S.atual.assuntoId).toBe('as-tcc');
});

test('Planos de estudo: lista, criar, reordenar, subtarefas, data e apagar (1.14)', async ({
  page
}) => {
  await abrirApp(page, 'inicio');
  // item no menu, com o número de atrasadas dos planos (a Derivadas)
  await page.evaluate(() => abrirMenu());
  await expect(page.locator('.gaveta-painel a[data-aba="planos"]')).toContainText('Planos de estudo');
  await expect(page.locator('.gaveta-painel a[data-aba="planos"] .ml-num')).toHaveText('1');
  await page.click('.gaveta-painel a[href="#planos"]');
  await expect(page).toHaveURL(/#planos$/);
  const cartao = page.locator('.mp-cartao');
  await expect(cartao).toHaveCount(1);
  await expect(cartao).toContainText('Plano de Cálculo');
  await expect(cartao).toContainText('1 atrasada');
  await expect(cartao).toContainText('2 a agendar');
  expect(await semRolagemLateral(page)).toBe(true);

  // criar um plano no app: # abre uma semana
  await page.click('[data-a="plano-criar"] >> nth=0');
  await page.fill('#modal-root [name="nome"]', 'Inglês');
  await page.selectOption('#modal-root [name="cat"]', 'cat-ing');
  await page.selectOption('#modal-root [name="assunto"]', 'as-voc');
  await page.fill(
    '#modal-root [name="tarefas"]',
    '# Semana 1\nLer cap 1\nExercícios 1\n# Semana 2\nLer cap 2'
  );
  await page.click('#modal-root [data-form="plano-criar"] [type="submit"]');
  await expect(page).toHaveURL(/#plano\?b=plano-app/);
  let S = await lerS(page);
  const pl = S.planos.find((x) => x.nome === 'Inglês');
  expect(pl.catId).toBe('cat-ing');
  const doPl = (S2) => S2.tarefas.filter((x) => x.id.indexOf(pl.base) === 0);
  expect(doPl(S).map((x) => [x.texto, x.semana, x.ordem, x.assuntoId, x.aAgendar])).toEqual([
    ['Ler cap 1', 1, 0, 'as-voc', true],
    ['Exercícios 1', 1, 1, 'as-voc', true],
    ['Ler cap 2', 2, 2, 'as-voc', true]
  ]);
  await expect(page.locator('.pl-grupo > .row .bold')).toHaveText(['Semana 1', 'Semana 2']);
  const sem1 = page.locator('.pl-grupo >> nth=0').locator('.pl-t-txt');
  const linha = (txt) => page.locator('.pl-item', { hasText: txt });
  const menu = async (txt, acao) => {
    await linha(txt).locator('[data-a="pl-menu"]').click();
    await page.click('#modal-root [data-a="' + acao + '"]');
  };

  // ⋯ › Descer
  await menu('Ler cap 1', 'pl-mover-baixo');
  await expect(sem1).toHaveText(['Exercícios 1', 'Ler cap 1']);
  // arrastar pela alça ⋮⋮: "Ler cap 1" volta para cima
  const alca = await linha('Ler cap 1').locator('.pl-alca').boundingBox();
  const topo = await linha('Exercícios 1').boundingBox();
  await page.mouse.move(alca.x + alca.width / 2, alca.y + alca.height / 2);
  await page.mouse.down();
  await page.mouse.move(alca.x + alca.width / 2, topo.y + 4, { steps: 6 });
  await page.mouse.up();
  await expect(sem1).toHaveText(['Ler cap 1', 'Exercícios 1']);

  // ⋯ › Adicionar subtarefa; marcar; o contador vira 1/1
  await menu('Ler cap 1', 'pl-sub-nova');
  const campoSub = page.locator('[data-form="subtarefa"] [name="texto"]');
  await campoSub.fill('Resumo');
  await campoSub.press('Enter');
  await expect(linha('Ler cap 1').locator('.pl-sub')).toHaveCount(1);
  await expect(linha('Ler cap 1').locator('.pl-sub-btn')).toContainText('0/1');
  await linha('Ler cap 1').locator('.pl-sub .ck').click();
  await expect(linha('Ler cap 1').locator('.pl-sub-btn')).toContainText('1/1');
  expect(await semRolagemLateral(page)).toBe(true);

  // a data: "Agendar" abre a janela; Amanhã; depois devolver para "A agendar"
  await linha('Ler cap 1').locator('.tarefa-data').click();
  await page.click('#modal-root [data-a="ag-tarefa-dia"][data-k="2026-12-09"]');
  await expect(linha('Ler cap 1').locator('.tarefa-data')).toHaveText('qua, 9/12');
  await menu('Ler cap 1', 'tarefa-sem-data');
  await expect(linha('Ler cap 1').locator('.tarefa-data')).toHaveText('Agendar');
  // a ordem continua a mesma
  await expect(sem1).toHaveText(['Ler cap 1', 'Exercícios 1']);

  // nova tarefa no plano, na semana 2 (vai para o fim dela)
  await page.fill('[data-form="plano-tarefa"] [name="texto"]', 'Ler cap 3');
  await page.selectOption('[data-form="plano-tarefa"] [name="semana"]', '2');
  await page.click('[data-form="plano-tarefa"] [type="submit"]');
  await expect(page.locator('.pl-grupo >> nth=1').locator('.pl-t-txt')).toHaveText([
    'Ler cap 2',
    'Ler cap 3'
  ]);

  // ⋯ › Apagar e Desfazer
  await menu('Ler cap 3', 'pl-apagar');
  await expect(linha('Ler cap 3')).toHaveCount(0);
  await page.click('[data-a="toast-desfazer"]');
  await expect(linha('Ler cap 3')).toHaveCount(1);

  // agendada para hoje, o contador 1/1 aparece no Planner
  await linha('Ler cap 1').locator('.tarefa-data').click();
  await page.click('#modal-root [data-a="ag-tarefa-dia"][data-k="' + HOJE + '"]');
  await irPara(page, 'planner');
  await expect(
    page.locator('.lista-item.tarefa', { hasText: 'Ler cap 1' }).locator('.tarefa-sub')
  ).toContainText('1/1');
});
