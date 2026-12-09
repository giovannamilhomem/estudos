// Configuração dos testes automáticos (Playwright).
// Como rodar: abra o terminal na pasta "testes" e digite:  npx playwright test
// Os testes abrem o app num Chrome de verdade, em tamanhos de iPhone e de PC.
const { defineConfig } = require('@playwright/test');

const PORTA = 8770;

module.exports = defineConfig({
  testDir: '.',
  timeout: 60000,
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['json', { outputFile: 'resultados/ultimo.json' }]],
  use: {
    baseURL: 'http://127.0.0.1:' + PORTA + '/',
    channel: 'chrome',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    serviceWorkers: 'block'
  },
  // serve a pasta do app (a de cima) enquanto os testes rodam
  webServer: {
    command: 'node servidor.js ' + PORTA,
    url: 'http://127.0.0.1:' + PORTA + '/index.html',
    reuseExistingServer: true,
    stdout: 'ignore',
    stderr: 'ignore'
  },
  projects: [
    { name: 'iphone-320', use: { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true, colorScheme: 'light' } },
    { name: 'iphone-375-escuro', use: { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true, colorScheme: 'dark' } },
    { name: 'iphone-390', use: { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true, colorScheme: 'light' } },
    { name: 'pc', use: { viewport: { width: 1280, height: 800 }, colorScheme: 'light' } }
  ]
});
