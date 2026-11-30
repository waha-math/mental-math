// شاشة البند على مقاسات الأجهزة: الرسم يظهر، ولا يفيض النص (لقطة الأب في 29 نوفمبر: «14 قرصًا على الإطارين» بالإنجليزية على
// هاتف بالعرض، والرسم غائب: النص الطويل ملأ المساحة فصار ارتفاع الرسم صفرًا).
//
//     node tests/browser/test_layout_browser.mjs [مسار Chrome]
//
// البنود: لكل نوع رسم أطول بنوده نصًا في كل لغة، وأطول عشرة نصوص في كل لغة. المقاسات: هاتف بالعرض (915×412، وهو مقاس
// لقطة الأب: 2400×1080 بكثافة 2.625)، وهاتف أصغر (780×360)، وجهاز لوحي (1180×820). المتوقع لكل بند على كل مقاس:
//  1. الرسم إن كان للبند رسم: داخل بطاقة البند كله، ولا يغطي النص، ويُقرأ: أصغر نص فيه 12 نقطة على الأقل (10 على الهاتف
//     الأصغر)، وارتفاعه 60 نقطة على الأقل.
//  2. لا شيء يفيض: لا البطاقة ولا الشاشة تحتاج تمريرًا، وأزرار البطاقة (الاستماع والمساعدة) داخلها.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = resolve(new URL('../..', import.meta.url).pathname);
const CHROME = process.argv[2] || '/usr/bin/google-chrome';
const PACK = JSON.parse(readFileSync(join(ROOT, 'slice-content.json'), 'utf8'));
const results = [];
const fails = [];

// البنود المختارة: لكل نوع رسم ولغة أطول نص، وأطول عشرة في كل لغة
const pick = new Map();
for (const lang of ['ar', 'en']) {
  const len = (i) => (i['text_' + lang] ?? '').length;
  const byKind = new Map();
  for (const i of PACK.items) {
    if (process.env.SHOT && !process.env.SHOT.split(',').includes(i.id)) continue;   // لقطة بند بعينه: SHOT=معرّف
    const k = i.model ? i.model.kind ?? (i.model.pair ? 'pair' : '?') : 'none';
    if (!byKind.has(k) || len(i) > len(byKind.get(k))) byKind.set(k, i);
  }
  for (const i of byKind.values()) pick.set(i.id + '|' + lang, [i, lang]);
  for (const i of process.env.SHOT ? [] : [...PACK.items].sort((a, b) => len(b) - len(a)).slice(0, 10)) pick.set(i.id + '|' + lang, [i, lang]);
}
// أصغر نص في الرسم: 12 نقطة، وعلى الهاتف الأصغر (أصغر من هاتف الأب) 10، لأن الرسوم العريضة (جدول الضرب، المنازل) تُصغَّر
// لتتسع بعرضها كاملًا
const SIZES = [['هاتف بالعرض', 915, 412, 2.625, 12], ['هاتف أصغر', 780, 360, 2, 10], ['جهاز لوحي', 1180, 820, 2, 12]];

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
const errors = [];
console.log(`=== شاشة البند على مقاسات الأجهزة، Chrome ${browser.version()}: ${pick.size} بندًا ولغة`);
for (const [name, W, H, dpr, minFont] of SIZES) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: dpr, hasTouch: true });
  await context.addInitScript(() => {
    const M = { spoken: [], clock: { now: Date.UTC(2026, 10, 29, 8), mono: 0 }, noWorker: true };
    M.now = () => M.clock.now; M.mono = () => M.clock.mono;
    M.speaker = { available: async () => true, say: (x) => M.spoken.push(x) };
    const v = sessionStorage.getItem('mm-item');
    if (v) M.viewItem = JSON.parse(v);
    window.MM_TEST = M;
  });
  const page = await context.newPage();
  page.on('pageerror', (x) => errors.push(x.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/app/index.html`);
  await page.waitForSelector('[data-screen="who"]');
  // ملف للكبير الأول بـ «ابدأ»، ثم كل بند في شاشة البند بلغته
  await page.click('[data-child="older1"]');
  await page.waitForSelector('[data-screen="call"]');
  await page.click('#adult');
  await page.fill('#pin', '4821');
  await page.fill('#pin2', '4821');
  await page.click('#pin-ok');
  await page.waitForSelector('#setup-auto');
  await page.click('#setup-auto');
  await page.waitForSelector('[data-screen="workshop"]');
  let lang = 'ar', bad = 0;
  for (const [it, want] of pick.values()) {
    await page.evaluate((x) => sessionStorage.setItem('mm-item', JSON.stringify(x)), it);
    await page.reload();
    await page.waitForSelector('[data-screen="who"]');
    await page.click('[data-child="older1"]');
    await page.waitForSelector('[data-screen="workshop"]');
    await page.click('#start');
    // كل إعادة تحميل انقطاع، والانقطاعات تنهي الجلسة: «تابع» إلى جلسة أخرى، والبند المختار يُعرض فيها كذلك
    for (let k = 0; k < 3 && !(await page.waitForSelector('.task', { timeout: 4000 }).catch(() => null)); k++) {
      if (await page.$('#more')) await page.click('#more');
      else if (await page.$('#start')) await page.click('#start');
    }
    await page.waitForSelector('.task', { timeout: 8000 }).catch(async () => {
      throw new Error(JSON.stringify([it.id, [...pick.keys()].indexOf(it.id + '|' + want), await page.evaluate(() => [document.getElementById('app').dataset.screen,
        document.getElementById('app').textContent.slice(0, 200)]), errors]));
    });
    if (lang !== want) {
      await page.click('#lang');
      lang = want;
      await page.waitForSelector('.task');
    }
    const m = await page.evaluate(() => {
      const r = (n) => { if (!n) return null; const b = n.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
      const stage = document.querySelector('.stage'), svg = document.querySelector('#model svg');
      const doc = document.scrollingElement;
      const texts = svg ? [...document.querySelectorAll('#model svg text')].map((t) => t.getBoundingClientRect().height).filter((x) => x > 0) : [];
      return { minText: texts.length ? Math.min(...texts) : null, stage: r(stage), prompt: r(document.querySelector('.prompt')), svg: r(svg), tools: r(document.querySelector('.tools')),
        over: stage.scrollHeight > stage.clientHeight + 1 || stage.scrollWidth > stage.clientWidth + 1,
        page: doc.scrollHeight > innerHeight + 1 || doc.scrollWidth > innerWidth + 1 };
    });
    if (process.env.SHOT || (process.env.SHOTALL && W === 915)) await page.screenshot({ path: `/tmp/shot-${W}-${want}-${it.id.replaceAll('/', '_')}.png` });
    const why = [];
    const inside = (a, b) => a && b && a[0] >= b[0] - 1 && a[1] >= b[1] - 1 && a[2] <= b[2] + 1 && a[3] <= b[3] + 1;
    if (it.model && !it.model.pair) {
      if (!m.svg || m.svg[3] - m.svg[1] < 60) why.push(`ارتفاع الرسم ${m.svg ? Math.round(m.svg[3] - m.svg[1]) : 'لا رسم'}`);
      else if (m.minText !== null && m.minText < minFont) why.push(`أصغر نص في الرسم ${m.minText.toFixed(1)} نقطة`);
      else if (!inside(m.svg, m.stage)) why.push('الرسم خارج البطاقة');
      else if (m.prompt && m.svg[1] < m.prompt[3] - 1 && m.svg[0] < m.prompt[2] - 1 && m.svg[2] > m.prompt[0] + 1) why.push('الرسم فوق النص');
    }
    if (m.over) why.push('البطاقة تفيض');
    if (m.page) why.push('الشاشة تحتاج تمريرًا');
    if (!inside(m.tools, m.stage)) why.push('الأزرار خارج البطاقة');
    if (why.length) {
      bad += 1;
      fails.push(`${name} ${it.id} (${want}، ${it.model ? it.model.kind ?? 'pair' : 'بلا رسم'}): ${why.join('، ')}`);
      if (bad <= 3) await page.screenshot({ path: `/tmp/layout-${W}-${bad}.png` });
    }
  }
  const ok = bad === 0;
  results.push(ok);
  console.log(`  ${ok ? 'نجح' : 'أخفق'}  ${results.length}. ${name} ${W}×${H}: الرسم ظاهر ولا فيض في ${pick.size - bad} من ${pick.size}`);
  await context.close();
}
for (const f of fails.slice(0, 30)) console.log('        ' + f);
results.push(errors.length === 0);
console.log(`  ${errors.length ? 'أخفق' : 'نجح'}  ${results.length}. لا خطأ في الصفحة ${errors.slice(0, 3).join(' | ')}`);
await browser.close();
server.close();
console.log(results.every(Boolean) ? `نجحت الاختبارات كلها: ${results.length}` : `النتيجة: نجح ${results.filter(Boolean).length} من ${results.length}`);
process.exit(results.every(Boolean) ? 0 : 1);
