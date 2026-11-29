// الصوت: نطق الجهاز (UI-PLAN.md، القسم 1). النص المنطوق يُشكَّل هنا ويُقطَّع قبل أن يصل إلى المحرك (قرار الأب، 29 نوفمبر):
//  - العربية مشكولة من tashkeel-ar.mjs، والأعداد بأسمائها موقوفًا عليها: الحرف الأخير ساكن، والتاء المربوطة هاء («خَمْسَهْ»).
//    كَمْ وزائِدْ وناقِصْ ساكنة الآخر بلا تنوين.
//  - المعادلة التي تبدأ الجملة أو تختمها مقطع وحدها، فيقف الصوت بينها وبين الكلام (كان يصل المعادلة بالجملة بلا توقف).
import { AR_VOWELED } from './tashkeel-ar.mjs';

const WORDS = { ar: { '+': ' زائد ', '−': ' ناقص ', '-': ' ناقص ', '=': ' يساوي ', '▢': ' كم ' },
  en: { '+': ' plus ', '−': ' minus ', '-': ' minus ', '=': ' equals ', '▢': ' what ' } };

// الصيغة المنطوقة بلا تشكيل ولا تقطيع (تبقى لاختبارات تقارن النص)
export function spoken(text, lang = 'ar') {
  return text.replace(/[⁦-⁩]/g, '').replace(/[+−\-=▢]/g, (c) => WORDS[lang][c]).replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------- الأعداد بالعربية موقوفًا عليها
// صيغة النصب والجر في الاثنين والعقود («اثْنَيْنْ»، «عِشْرينْ») لأنها لا تخطئ بعد حروف الجر، وهي المعتادة في قراءة الأعداد
const ONES = ['صِفْرْ', 'واحِدْ', 'اثْنَيْنْ', 'ثَلاثَهْ', 'أَرْبَعَهْ', 'خَمْسَهْ', 'سِتَّهْ', 'سَبْعَهْ', 'ثَمانِيَهْ', 'تِسْعَهْ', 'عَشَرَهْ'];
const TEENS = ['', 'أَحَدَ عَشَرْ', 'اثْنَيْ عَشَرْ', 'ثَلاثَةَ عَشَرْ', 'أَرْبَعَةَ عَشَرْ', 'خَمْسَةَ عَشَرْ', 'سِتَّةَ عَشَرْ', 'سَبْعَةَ عَشَرْ',
  'ثَمانِيَةَ عَشَرْ', 'تِسْعَةَ عَشَرْ'];
const TENS = ['', '', 'عِشْرينْ', 'ثَلاثينْ', 'أَرْبَعينْ', 'خَمْسينْ', 'سِتّينْ', 'سَبْعينْ', 'ثَمانينْ', 'تِسْعينْ'];
const HUNDREDS = ['', 'مِئَهْ', 'مِئَتَيْنْ', 'ثَلاثُمِئَهْ', 'أَرْبَعُمِئَهْ', 'خَمْسُمِئَهْ', 'سِتُّمِئَهْ', 'سَبْعُمِئَهْ', 'ثَمانِمِئَهْ', 'تِسْعُمِئَهْ'];
const COUNT = ['', '', '', 'ثَلاثَةُ', 'أَرْبَعَةُ', 'خَمْسَةُ', 'سِتَّةُ', 'سَبْعَةُ', 'ثَمانِيَةُ', 'تِسْعَةُ', 'عَشَرَةُ'];   // مضافة: ثلاثةُ آلافْ

function below100(n) {
  if (n <= 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  const u = n % 10, t = TENS[Math.floor(n / 10)];
  return u ? `${ONES[u]} وَ${t}` : t;
}
function below1000(n) {
  const h = Math.floor(n / 100), r = n % 100;
  if (!h) return below100(r);
  return r ? `${HUNDREDS[h]} وَ${below100(r)}` : HUNDREDS[h];
}
function scaled(n, [one, two, plural]) {          // ألف، ألفين، ثلاثةُ آلافْ، أحد عشر ألفْ
  if (n === 1) return one;
  if (n === 2) return two;
  if (n <= 10) return `${COUNT[n]} ${plural}`;
  const head = below1000(n).replace(/مِئَهْ$/, 'مِئَةِ').replace(/مِئَتَيْنْ$/, 'مِئَتَيْ');   // مِئَةُ أَلْفْ، مِئَتَيْ أَلْفْ
  return `${head.replace(/^مِئَةِ$/, 'مِئَةُ')} ${one}`;
}
export function intAr(n) {
  if (!Number.isSafeInteger(n) || n < 0) return String(n);
  if (n < 1000) return below1000(n);
  const parts = [];
  for (const [size, names] of [[1e9, ['مِلْيارْ', 'مِلْيارَيْنْ', 'مِلْياراتْ']], [1e6, ['مِلْيونْ', 'مِلْيونَيْنْ', 'مَلايينْ']],
    [1e3, ['أَلْفْ', 'أَلْفَيْنْ', 'آلافْ']]]) {
    const k = Math.floor(n / size);
    if (k) parts.push(scaled(k, names));
    n %= size;
  }
  if (n) parts.push(below1000(n));
  return parts.join(' وَ');
}

const DIGITS = (s) => [...s].map((d) => ONES[+d]).join(' ');
// الجزء العشري: بعدده إن كان رقمًا أو رقمين لا يبدآن بصفر («فاصِلَهْ خَمْسَهْ وَسَبْعينْ»)، وإلا رقمًا رقمًا
// («فاصِلَهْ صِفْرْ ثَلاثَهْ»، «فاصِلَهْ اثْنَيْنْ ثَلاثَهْ ثَلاثَهْ») ليُسمع كل منزل
function decimalAr(s) {
  const [i, f] = s.split('.');
  return `${intAr(+i)} فاصِلَهْ ${f.startsWith('0') || f.length > 2 ? DIGITS(f) : intAr(+f)}`;
}
const FRAC = { 2: ['نِصْفْ', 'نِصْفَيْنْ', 'أَنْصافْ'], 3: ['ثُلْثْ', 'ثُلْثَيْنْ', 'أَثْلاثْ'], 4: ['رُبْعْ', 'رُبْعَيْنْ', 'أَرْباعْ'],
  5: ['خُمْسْ', 'خُمْسَيْنْ', 'أَخْماسْ'], 6: ['سُدْسْ', 'سُدْسَيْنْ', 'أَسْداسْ'], 7: ['سُبْعْ', 'سُبْعَيْنْ', 'أَسْباعْ'],
  8: ['ثُمْنْ', 'ثُمْنَيْنْ', 'أَثْمانْ'], 9: ['تُسْعْ', 'تُسْعَيْنْ', 'أَتْساعْ'], 10: ['عُشْرْ', 'عُشْرَيْنْ', 'أَعْشارْ'] };
// الكسر باسمه إلى العُشر («ثَلاثَةُ أَرْباعْ»، «كَمْ ثُمْنْ»)، وما وراءه بـ«عَلى»
function fractionAr(a, d) {
  const names = FRAC[d];
  if (a === '▢') return names ? `كَمْ ${names[0]}` : `كَمْ عَلى ${intAr(d)}`;
  const n = +a;
  if (!names || n > 10 || n < 1) return `${intAr(n)} عَلى ${intAr(d)}`;
  return n === 1 ? names[0] : n === 2 ? names[1] : `${COUNT[n]} ${names[2]}`;
}
// الساعة على الوجه («11:10»): الساعة بترتيبها، والدقائق بعدها
const HOURS = ['الثّانِيَةَ عَشْرَهْ', 'الواحِدَهْ', 'الثّانِيَهْ', 'الثّالِثَهْ', 'الرّابِعَهْ', 'الخامِسَهْ', 'السّادِسَهْ', 'السّابِعَهْ',
  'الثّامِنَهْ', 'التّاسِعَهْ', 'العاشِرَهْ', 'الحادِيَةَ عَشْرَهْ'];
const FEW_MIN = ['', '', '', 'ثَلاثُ', 'أَرْبَعُ', 'خَمْسُ', 'سِتُّ', 'سَبْعُ', 'ثَماني', 'تِسْعُ', 'عَشْرُ'];
function timeAr(s) {
  const [h, m] = s.split(':').map(Number);
  const hour = HOURS[h % 12];
  if (!m) return `${hour} تَمامًا`;
  const min = m === 15 ? 'وَالرُّبْعْ' : m === 30 ? 'وَالنِّصْفْ' : m === 1 ? 'وَدَقيقَهْ' : m === 2 ? 'وَدَقيقَتَيْنْ'
    : m <= 10 ? `وَ${FEW_MIN[m]} دَقائِقْ` : `وَ${intAr(m)} دَقيقَهْ`;
  return `${hour} ${min}`;
}

// عدد واحد كما يُكتب في النص أو المعادلة
export function numberAr(tok) {
  if (/^\d{1,2}:\d{2}$/.test(tok)) return timeAr(tok);
  if (tok.endsWith('%')) return `${numberAr(tok.slice(0, -1))} بِالمِئَهْ`;
  const fr = /^(\d+|▢)\/(\d+)$/.exec(tok);
  if (fr) return fractionAr(fr[1], +fr[2]);
  if (tok.includes('.')) return decimalAr(tok);
  return intAr(+tok);
}

const OPS_AR = { '+': 'زائِدْ', '−': 'ناقِصْ', '-': 'ناقِصْ', '×': 'في', '÷': 'عَلى', '=': 'يُساوي', '≈': 'يُقارِبْ', '▢': 'كَمْ',
  'من': 'مِنْ' };
const TOKEN = /\d{1,2}:\d{2}|(?:\d+|▢)\/\d+|\d+(?:\.\d+)?%?/;
// معادلة كاملة: كل رمز وعدد بكلمته
export function equationAr(expr) {
  return expr.trim().split(/\s+/).filter(Boolean)
    .map((t) => (new RegExp(`^(?:${TOKEN.source})$`).test(t) ? numberAr(t) : OPS_AR[t] ?? t)).join(' ');
}

// ---------------------------------------------------------------- الهيكل والتقطيع
const SPAN = /⁦([^⁩]*)⁩/g;
const NUM = new RegExp(TOKEN.source, 'g');
// مفتاح tashkeel-ar.mjs: المعادلة §، والعدد #
export function skeleton(text) {
  return text.replace(SPAN, '§').replace(NUM, '#').replace(/\s+/g, ' ').trim();
}

// قطع النص: معادلات (eq) وكلام (text)، بالعربية مشكولة. null إن لم يُعرف الهيكل
function piecesAr(text) {
  const tpl = AR_VOWELED[skeleton(text)];
  if (tpl === undefined) return null;
  const eqs = [...text.matchAll(SPAN)].map((m) => equationAr(m[1]));
  const nums = text.replace(SPAN, '§').match(NUM) ?? [];
  const out = [];
  let buf = '';
  for (const part of tpl.split(/([§#])/)) {
    if (part === '§') { out.push({ t: 'text', s: buf }, { t: 'eq', s: eqs.shift() }); buf = ''; }
    else if (part === '#') buf += numberAr(nums.shift());
    else buf += part;
  }
  out.push({ t: 'text', s: buf });
  return out;
}

// النص الذي لا هيكل له في الجدول: الأعداد والمعادلات مقروءة، والكلام كما هو. الجواب المركّب («ساعتان و15 دقيقة») يُقرأ
// جزءًا جزءًا إن عُرفت أجزاؤه
function fallbackAr(text) {
  const parts = text.split(/ و(?=\d|ساع|دقي|جني|قر)/);   // لا «واحد»
  if (parts.length > 1) {
    const each = parts.map(piecesAr);
    if (each.every(Boolean)) return each.flatMap((p, i) => (i ? [{ t: 'text', s: ' وَ' }, ...p] : p));
  }
  const out = [];
  let last = 0;
  for (const m of text.matchAll(SPAN)) {
    out.push({ t: 'text', s: text.slice(last, m.index).replace(NUM, numberAr) }, { t: 'eq', s: equationAr(m[1]) });
    last = m.index + m[0].length;
  }
  out.push({ t: 'text', s: text.slice(last).replace(NUM, numberAr) });
  return out;
}

function piecesEn(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(SPAN)) {
    out.push({ t: 'text', s: text.slice(last, m.index) }, { t: 'eq', s: spoken(m[1], 'en') });
    last = m.index + m[0].length;
  }
  out.push({ t: 'text', s: text.slice(last) });
  return out;
}

// المعادلة التي تبدأ الجملة (أول النص أو بعد نقطة أو نقطتين أو علامة سؤال) مقطع وحدها، ومعها ما يليها من علامة الوقف.
// التي تأتي بعد كلام في جملتها («أي البطاقات تساوي §؟») تبقى معه
const STOP = /[.:؟?!]$/;
function segments(pieces) {
  const segs = [];
  let cur = '';
  const flush = () => { if (cur.trim()) segs.push(cur.replace(/\s+/g, ' ').trim()); cur = ''; };
  pieces.forEach((p, i) => {
    if (p.t === 'text') { cur += p.s; return; }
    if (cur.trim() && !STOP.test(cur.trim())) { cur += ' ' + p.s; return; }
    flush();
    cur = p.s;
    flush();
    const next = pieces[i + 1];
    const lead = /^\s*[.:؟?!،,]?/.exec(next.s)[0];
    segs[segs.length - 1] += lead.trim();
    pieces[i + 1] = { t: 'text', s: next.s.slice(lead.length) };
  });
  flush();
  return segs;
}

// ما يقوله المحرك: مقاطع بينها وقفة
// أجزاء الكلام المنفصلة (مقدمة النشاط، السؤال، الجواب في العرض) بينها سطر جديد، ولكل جزء هيكله
export function utter(text, lang = 'ar') {
  if (text.includes('\n')) return text.split('\n').flatMap((t) => utter(t, lang));
  if (lang !== 'ar') return segments(piecesEn(text)).map((s) => spoken(s, 'en')).filter(Boolean);
  return segments(piecesAr(text) ?? fallbackAr(text));
}
export const covered = (text) => AR_VOWELED[skeleton(text)] !== undefined;

const PAUSE_MS = 450;

// يعيد { available(), say(text) }. available: هل للغة صوت على هذا الجهاز؟ الأصوات تُحمَّل متأخرة في بعض المتصفحات
export function browserSpeaker(lang = 'ar', synth = globalThis.speechSynthesis) {
  // أفضل صوت للغة: الطبيعي (Edge على ويندوز: «Natural»، يحتاج اتصالًا) ثم المحلي ثم أي صوت لها
  const voice = () => {
    if (!synth) return undefined;
    const all = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang));
    return all.find((v) => /natural/i.test(v.name) && (navigator.onLine ?? true)) ?? all.find((v) => v.localService) ?? all[0];
  };
  let run = 0;
  return {
    async available() {
      if (!synth) return false;
      if (voice()) return true;
      await new Promise((r) => {
        const t = setTimeout(r, 1500);
        synth.addEventListener('voiceschanged', () => { clearTimeout(t); r(); }, { once: true });
      });
      return Boolean(voice());
    },
    say(text) {
      const mine = ++run;
      synth.cancel();
      const parts = utter(text, lang);
      const next = (k) => {
        if (mine !== run || k >= parts.length) return;
        const u = new SpeechSynthesisUtterance(parts[k]);
        u.voice = voice() ?? null;
        u.lang = lang;
        u.rate = 0.9;
        u.onend = () => setTimeout(() => next(k + 1), PAUSE_MS);
        synth.speak(u);
      };
      next(0);
    },
  };
}

// داخل تطبيق أندرويد (android/): نطق المتصفح لا يعمل في WebView، فالنطق من TextToSpeech عبر الجسر AndroidTTS.
// available: ينتظر تهيئة المحرك حتى 3 ثوانٍ، ثم يسأل هل للغة صوت مثبت. speakParts يقف بين المقاطع (النسخ الأقدم بلا
// speakParts تأخذها موصولة بفاصلة)
export function androidSpeaker(lang = 'ar', bridge = globalThis.AndroidTTS) {
  return {
    async available() {
      for (let k = 0; k < 30 && !bridge.ready(); k++) await new Promise((r) => setTimeout(r, 100));
      return bridge.has(lang);
    },
    say(text) {
      const parts = utter(text, lang);
      if (bridge.speakParts) bridge.speakParts(JSON.stringify(parts), lang, PAUSE_MS);
      else bridge.speak(parts.join('، '), lang);
    },
  };
}
