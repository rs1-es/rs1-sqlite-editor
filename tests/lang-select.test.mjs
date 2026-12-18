// End-to-end test of the language selector (src/lang-select.js).
// Run: npm run build && npm test   (needs playwright and a Chromium install; PW_CHANNEL=chrome uses an installed Chrome)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };

const server = createServer(async (req, res) => {
  try {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    res.end(await readFile(file));
  } catch { res.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, r));
const url = `http://localhost:${server.address().port}/index.html`;

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || undefined });
const context = await browser.newContext({ locale: 'en-US' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));

let failed = 0;
const check = (name, ok) => { console.log(ok ? 'PASS' : 'FAIL', name); if (!ok) failed++; };
const menuHidden = () => page.$eval('#lang-menu', e => e.hidden);
const code = () => page.$eval('#btn-lang span', e => e.textContent);

try {
  await page.goto(url);
  await page.waitForFunction(() => !document.getElementById('btn-new').disabled);
  check('starts in the browser language', (await code()) === 'EN' && (await page.evaluate(() => document.documentElement.lang)) === 'en');
  check('the list starts closed', await menuHidden());

  await page.click('#btn-lang');
  check('the button opens the list', !(await menuHidden()) && (await page.getAttribute('#btn-lang', 'aria-expanded')) === 'true');
  check('the list names the languages in their own language', (await page.$$eval('#lang-menu button', b => b.map(x => x.textContent))).join() === 'English,Español');
  check('the current language is marked', (await page.$eval('#lang-menu [aria-current]', e => e.dataset.lang)) === 'en');

  await page.click('#lang-menu [data-lang="es"]');
  check('choosing Spanish closes the list', await menuHidden());
  check('the page changes language', (await page.evaluate(() => document.documentElement.lang)) === 'es' && (await page.textContent('#btn-open')) === 'Abrir base de datos');
  check('the button shows the new code and name', (await code()) === 'ES' && (await page.getAttribute('#btn-lang', 'aria-label')).startsWith('ES – '));
  check('the choice is remembered', (await page.evaluate(() => localStorage.getItem('rs1-lang'))) === 'es');

  await page.reload();
  await page.waitForFunction(() => !document.getElementById('btn-new').disabled);
  check('the choice survives a reload', (await code()) === 'ES');

  await page.click('#btn-lang');
  await page.keyboard.press('Escape');
  check('Escape closes the list', await menuHidden());
  await page.click('#btn-lang');
  await page.mouse.click(5, 300);
  check('clicking outside closes the list', await menuHidden());

  await page.click('#btn-lang');
  await page.click('#lang-menu [data-lang="es"]');
  check('choosing the current language changes nothing', (await code()) === 'ES' && (await menuHidden()));
  await page.click('#btn-lang');
  await page.click('#lang-menu [data-lang="en"]');
  check('back to English', (await code()) === 'EN' && (await page.textContent('#btn-open')) === 'Open database');

  check('no page errors', errors.length === 0);
} catch (e) {
  console.error(e); failed++;
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
