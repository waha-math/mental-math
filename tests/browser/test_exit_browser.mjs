// زر الخروج من الشاشة (قرار الأب، 29 نوفمبر: ضغط مطوّل لثانيتين حتى لا يخرج الطفل بالخطأ).
//
//     node tests/browser/test_exit_browser.mjs [مسار Chrome]
//
// لم يكن في شاشة البند ما يُخرج منها. المتوقع مكتوب من القرار قبل التشغيل:
//  1. الزر ظاهر في شاشة البند وفي شاشة الطفل الأولى، وليس في شاشة اختيار الطفل.
//  2. ضغطة قصيرة، أو ضغط ثانية واحدة ثم رفع: يبقى البند نفسه، ويقول التطبيق «اضغط مطوّلًا للخروج».
//  3. ضغط ثانيتين: يعود إلى شاشة اختيار الطفل، والسجل محفوظ والجلسة مفتوحة فيه (لم تُختم).
//  4. الدخول ثانية و«ابدأ»: تُستكمل الجلسة نفسها (رقم الجلسة نفسه)، ويُعرض بند.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { canonical } from '../../app/engine.mjs';

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const CHROME = process.argv[2] || '/usr/bin/google-chrome';
const PACK = JSON.parse(readFileSync(join(ROOT, 'slice-content.json'), 'utf8'));
const IDENT = { version: PACK.version, digest: PACK.digest };
const BY = new Map(PACK.items.map((i) => [i.id, i]));
const results = [];
function check(name, got, want) {
  const ok = canonical(got) === canonical(want);
  results.push(ok);
  console.log(`  ${ok ? 'نجح' : 'أخفق'}  ${results.length}. ${name}`);
  if (!ok) console.log(`        المتوقع ${JSON.stringify(want).slice(0, 600)}\n        الناتج  ${JSON.stringify(got).slice(0, 600)}`);
}
const MIME = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const server = createServer(async (rq, rs) => {
  const path = normalize(join(ROOT, decodeURIComponent(new URL(rq.url, 'http://x').pathname)));
  try {
    if (!path.startsWith(ROOT)) throw new Error('خارج المستودع');
    rs.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' }).end(await readFile(path));
  } catch { rs.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 1180, height: 820 }, hasTouch: true });
const errors = [];
const NOW = { t: Date.UTC(2026, 10, 29, 8) };
async function open() {
  const page = await context.newPage();
  page.on('pageerror', (x) => errors.push(x.message));
  await page.addInitScript((t) => {
    const M = { spoken: [], clock: { now: t, mono: 0 }, noWorker: true };
    M.now = () => M.clock.now; M.mono = () => M.clock.mono;
    M.speaker = { available: async () => true, say: (x) => M.spoken.push(x) };
    window.MM_TEST = M;
  }, NOW.t);
  await page.goto(`http://127.0.0.1:${server.address().port}/app/index.html`);
  await page.waitForSelector('[data-screen="who"]');
  return page;
}
const rec = (page, key) => page.evaluate(async (k) => {
  const s = await import('/app/store.mjs');
  const db = await s.openDB();
  const r = await s.load(db, k);
  db.close();
  return r;
}, key);
const visible = (page, sel) => page.evaluate((s) => !!document.querySelector(s)?.checkVisibility(), sel);
const screenOf = (page) => page.evaluate(() => document.getElementById('app').dataset.screen);
async function hold(page, ms) {
  const b = await page.$('#leave');
  const box = await b.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}
console.log(`=== زر الخروج من الشاشة، Chrome ${browser.version()}`);
const page = await open();
const whoHas = await visible(page, '#leave');
await page.click('[data-child="older1"]');
await page.waitForSelector('[data-screen="call"]');
await page.click('#adult');
await page.fill('#pin', '4821');
await page.fill('#pin2', '4821');
await page.click('#pin-ok');
await page.waitForSelector('#setup-auto');
await page.click('#setup-auto');
await page.waitForSelector('[data-screen="workshop"]');
const workshopHas = await visible(page, '#leave');
await page.click('#start');
await page.waitForFunction(() => document.querySelector('.task')?.dataset.ready === 'true');
const item0 = await page.evaluate(() => document.querySelector('.task').dataset.item);
check('الزر في شاشة البند وفي شاشة الطفل الأولى، وليس في شاشة اختيار الطفل', [whoHas, workshopHas, await visible(page, '#leave')],
  [false, true, true]);
await page.evaluate(() => { window.MM_TEST.spoken.length = 0; });
await hold(page, 150);
await hold(page, 1000);
check('ضغطة قصيرة وضغط ثانية: يبقى البند نفسه، ويقول «اضغط مطوّلًا للخروج» مرتين',
  [await screenOf(page), await page.evaluate(() => document.querySelector('.task').dataset.item), await page.evaluate(() => window.MM_TEST.spoken)],
  ['item', item0, ['اضغط مطوّلًا للخروج', 'اضغط مطوّلًا للخروج']]);
await hold(page, 2300);
await page.waitForSelector('[data-screen="who"]');
const r = await rec(page, 'older1');
const eng = JSON.parse(r.engine);
const open1 = Object.entries(eng.sessions).filter(([, x]) => !x.ended).map(([k]) => k);
check('ضغط ثانيتين: شاشة اختيار الطفل، والجلسة مفتوحة في السجل', [await screenOf(page), open1.length], ['who', 1]);
await page.click('[data-child="older1"]');
await page.waitForSelector('[data-screen="workshop"]');
await page.click('#start');
await page.waitForFunction(() => document.querySelector('.task')?.dataset.ready === 'true');
const eng2 = JSON.parse((await rec(page, 'older1')).engine);
check('الدخول ثانية: تُستكمل الجلسة نفسها ويُعرض بند',
  [await screenOf(page), Object.entries(eng2.sessions).filter(([, x]) => !x.ended).map(([k]) => k)], ['item', open1]);
check('لا خطأ في الصفحة', errors, []);
await browser.close();
server.close();
console.log(results.every(Boolean) ? `نجحت الاختبارات كلها: ${results.length}` : `النتيجة: نجح ${results.filter(Boolean).length} من ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
