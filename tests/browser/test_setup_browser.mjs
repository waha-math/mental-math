// إنشاء ملف الطفل من الشاشة (قرار الأب، 29 نوفمبر: «نبدأ من الصفر»، والتطبيق يحدد المستوى).
//
//     node tests/browser/test_setup_browser.mjs [مسار Chrome]
//
// كانت الصفحة تُلزم البالغ بنقطة بداية في المرحلة الثالثة (بقية من حين لم يكن في التطبيق غيرها)، ولا تقبل المتابعة دونها.
// المتوقع مكتوب من القرار والقاعدة قبل التشغيل:
//  1. الظاهر: الاسم، وسطر واحد، وزر «ابدأ». البدء من نقطة محددة مطويّ، فلا يظهر منه شيء حتى يُفتح.
//  2. «ابدأ» بلا سبب ولا اختيار: يُنشأ الملف بلا قرار فتح، والاسم في سجل الجهاز.
//  3. أول بند للكبير: بوابة المهارة التي يختارها البحث الحر في المجدول (4.1)، محسوبة في Node قبل التشغيل.
//  4. وللصغير: بوابة 1-1-1، أول النطاق.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { Engine, canonical } from '../../app/engine.mjs';
import { Scheduler } from '../../app/scheduler.mjs';
import { ContentSource } from '../../app/items.mjs';
import { PROFILES } from '../../app/ui/config.mjs';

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
// أول بوابة يختارها المجدول لطفل بلا قرار: من المرجع في Node
function firstGate(kid) {
  const P = PROFILES[kid];
  const e = new Engine(undefined, { group: P.group });
  const src = new ContentSource(PACK.items, true, IDENT);
  const sc = new Scheduler(e, P.types, (k, w) => src.pick(k, w), null, { group: P.group, scope: P.scope, learning: true,
    cap: P.cap, item_seconds: () => 0, records: [], retention: true, content: IDENT, day_cap: P.day_cap });
  return sc.next_gate();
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
const visible = (page, sel) => page.evaluate((s) => {
  const n = document.querySelector(s);
  return !!n && n.checkVisibility({ visibilityProperty: true, opacityProperty: true });   // يحسب المطويّ في details
}, sel);
const rec = (page, key) => page.evaluate(async (k) => {
  const s = await import('/app/store.mjs');
  const db = await s.openDB();
  const r = await s.load(db, k);
  db.close();
  return r;
}, key);
async function setup(page, kid, pinFresh) {
  await page.click(`[data-child="${kid}"]`);
  await page.waitForSelector('[data-screen="call"]');
  await page.click('#adult');
  await page.fill('#pin', '4821');
  if (pinFresh) await page.fill('#pin2', '4821');
  await page.click('#pin-ok');
  await page.waitForSelector('#setup-auto');
}
const firstItem = async (page) => {
  await page.click('#start');
  await page.waitForFunction(() => document.querySelector('.task')?.dataset.ready === 'true');
  const [act, id] = await page.evaluate(() => [document.querySelector('.task').dataset.activity, document.querySelector('.task').dataset.item]);
  return [act, BY.get(id).skill];
};
console.log(`=== إنشاء ملف الطفل من الشاشة، Chrome ${browser.version()}`);
const want = { older1: firstGate('older1'), young: firstGate('young') };
let page = await open();
await setup(page, 'older1', true);
check('الظاهر: الاسم وسطر و«ابدأ»، والبدء من نقطة محددة مطويّ',
  [await visible(page, '#child-name'), await visible(page, '#setup-auto'), await visible(page, '#setup-advanced > summary'),
    await visible(page, '#dec-0'), await visible(page, '#setup-ok'), await visible(page, '#decision-reason')],
  [true, true, true, false, false, false]);
await page.screenshot({ path: '/tmp/setup-screen.png' });
await page.fill('#child-name', 'د');
await page.click('#setup-auto');
await page.waitForSelector('[data-screen="workshop"]');
const r = await rec(page, 'older1'), dev = await rec(page, '@device');
check('«ابدأ»: يُنشأ الملف بلا قرار فتح، والاسم في سجل الجهاز', [JSON.parse(r.engine).decisions, dev.names.older1], [[], 'د']);
check(`الكبير: أول بند بوابة ${want.older1} التي يختارها البحث الحر`, await firstItem(page), ['gate', want.older1]);
await page.close();
page = await open();
await setup(page, 'young', false);
await page.fill('#child-name', 'ك');
await page.click('#setup-auto');
await page.waitForSelector('[data-screen="workshop"]');
check('الصغير: أول بند بوابة 1-1-1، أول النطاق', [...await firstItem(page), want.young], ['gate', '1-1-1', '1-1-1']);
check('لا خطأ في الصفحة', errors, []);
await browser.close();
server.close();
console.log(results.every(Boolean) ? `نجحت الاختبارات كلها: ${results.length}` : `النتيجة: نجح ${results.filter(Boolean).length} من ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
