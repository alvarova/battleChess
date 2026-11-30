// Prueba de humo: abre el juego en Chrome headless, juega unas jugadas y saca capturas.
// Requiere: npm i -D puppeteer-core   y un Chrome/Chromium instalado.
// Uso: python3 -m http.server 8766 & node tools/smoke.js [http://localhost:8766/index.html]
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const URL = process.argv[2] || 'http://localhost:8766/index.html';
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => fs.existsSync(p));
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage();
  const errors = [];
  pg.on('pageerror', e => errors.push(e.message));
  await pg.setViewport({ width: 1366, height: 820 });
  await pg.goto(URL);
  fs.mkdirSync('shots', { recursive: true });
  const status = () => pg.$eval('#status', e => e.textContent);

  await sleep(6000);
  console.log('vigía:', await status(), '·', await pg.$eval('#moves', e => e.textContent));
  await pg.screenshot({ path: 'shots/vigia.png' });

  await pg.keyboard.press('Escape'); await sleep(300);
  await pg.click('#optMode [data-v=ai]'); await pg.click('#optSide [data-v=w]'); await pg.click('#optTc [data-v="300+0"]');
  await pg.click('#bStart'); await sleep(3500);
  await pg.keyboard.press('t'); await sleep(500);
  await pg.click('[data-sq=e2]'); await sleep(300); await pg.click('[data-sq=e4]'); await sleep(2500);
  await pg.keyboard.press('t'); await sleep(2500);
  console.log('contra IA:', await status(), '·', await pg.$eval('#moves', e => e.textContent));
  await pg.screenshot({ path: 'shots/contra-ia.png' });

  // IA en worker, pista y un problema de mate
  console.log('worker:', await pg.evaluate(() => !!AI.w));
  await pg.keyboard.press('h'); await sleep(2500);
  console.log('pista:', await pg.$eval('#sub', e => e.textContent));
  await pg.evaluate(() => startPuzzle(0)); await sleep(2500);
  await pg.evaluate(() => { UI.clickSq('d1'); UI.clickSq('d8'); }); await sleep(7000);
  console.log('problema:', await pg.$eval('#overT', e => e.textContent));
  await pg.evaluate(() => closeModal('over')); await sleep(300);
  for (const a of ['p', 'n', 'b', 'r', 'q', 'k']) {
    await pg.evaluate(() => openMenu()); await sleep(300);
    await pg.click('[data-a=' + a + ']'); await sleep(2700);
    await pg.screenshot({ path: 'shots/arena-' + a + '.png' });
    await sleep(5500);
  }
  for (const bi of ['ceniza', 'hielo', 'cienaga', 'ascuas', 'ocaso']) {
    await pg.goto(URL.split('?')[0] + '?biome=' + bi); await sleep(4000);
    await pg.screenshot({ path: 'shots/territorio-' + bi + '.png' });
  }
  console.log(errors.length ? 'ERRORES:\n' + errors.join('\n') : 'Sin errores de página');
  await b.close();
  process.exit(errors.length ? 1 : 0);
})();
