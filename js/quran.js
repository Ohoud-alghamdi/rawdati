// واجهة القرآن: حديقة البنت، والاستماع آية آية، ولوحة التتبّع للأم.
import * as db from './db.js';
import * as audio from './audio.js';
import * as L from './quran-logic.js';
import { QURAN } from './speech.js';
import { h, toAr, confetti, TEST } from './ui.js';
import { SURA_NAMES } from './data/sura-names.js';

let DATA = null;
// نص تنزيل يضع البسملة في أول آية من كل سورة (عدا الفاتحة). نعرضها خطوةً مستقلة،
// فنحذفها من الآية الأولى عند العرض فقط، والملف نفسه يبقى كما هو بلا تغيير.
const BASMALA = /^\u0628(?:\u0651\u0650|\u0650\u0651?)\u0633\u0652\u0645\u0650 \u0671\u0644\u0644\u0651\u064e\u0647\u0650 \u0671\u0644\u0631\u0651\u064e\u062d\u0652\u0645\u064e\u0640\u0670\u0646\u0650 \u0671\u0644\u0631\u0651\u064e\u062d\u0650\u064a\u0645\u0650 /; // بسم الله الرحمن الرحيم
const ayahText = (sura, i) => (sura.n !== 1 && i === 1 ? sura.text[0].replace(BASMALA, '') : sura.text[i - 1]);
export async function loadQuran() {
  if (!DATA) DATA = await (await fetch('data/quran.json')).json();
  return DATA;
}
export const suraInfo = (n) => DATA.suras.find((s) => s.n === n);
const Q = () => db.state('quran');
const save = () => db.save('quran');
export const plainName = (n) => suraInfo(n).name;

export const RECITERS = {
  Husary_Muallim_128kbps: 'الحصري — المصحف المعلم (مع ترديد)',
  Minshawy_Teacher_128kbps: 'المنشاوي — المصحف المعلم',
  Husary_128kbps: 'الحصري — مرتل',
};
const pad = (n) => String(n).padStart(3, '0');
export const ayahUrl = (rec, s, a) => `https://everyayah.com/data/${rec}/${pad(s)}${pad(a)}.mp3`;

// ---------- رسم الزهرة ----------
export function flowerSVG(state, progress = 0) {
  const pot = '<path d="M30 92 h40 l-5 22 h-30z" fill="#c8753b"/><rect x="27" y="88" width="46" height="8" rx="3" fill="#a85d2c"/>';
  if (state === 'none') return `<svg viewBox="0 0 100 120">${pot}<ellipse cx="50" cy="88" rx="9" ry="5" fill="#7a4b2a"/></svg>`;
  if (state === 'learning') {
    const hgt = 18 + Math.round(progress * 46);
    const top = 88 - hgt;
    return `<svg viewBox="0 0 100 120">${pot}<path d="M50 88 V${top}" stroke="#2f9e44" stroke-width="5" stroke-linecap="round"/>
      <path d="M50 ${top + hgt * 0.55} q-16 -6 -20 -18 q14 0 20 12z" fill="#51cf66"/><path d="M50 ${top + hgt * 0.35} q16 -6 20 -18 q-14 0 -20 12z" fill="#51cf66"/>
      <circle cx="50" cy="${top}" r="${5 + progress * 6}" fill="#ffd8a8"/></svg>`;
  }
  const thirsty = state === 'thirsty';
  const petal = thirsty ? '#c9b8c9' : '#ff6b9d';
  const lean = thirsty ? 'rotate(28 50 88)' : '';
  const petals = Array.from({ length: 8 }, (_, i) => `<ellipse cx="50" cy="20" rx="8" ry="14" fill="${petal}" transform="rotate(${i * 45} 50 34)"/>`).join('');
  return `<svg viewBox="0 0 100 120">${pot}<g transform="${lean}"><path d="M50 88 V34" stroke="${thirsty ? '#8c9a6b' : '#2f9e44'}" stroke-width="5" stroke-linecap="round"/>
    <path d="M50 70 q-16 -6 -20 -18 q14 0 20 12z" fill="${thirsty ? '#a9b38a' : '#51cf66'}"/>${petals}<circle cx="50" cy="34" r="9" fill="${thirsty ? '#d6c38f' : '#ffd43b'}"/></g>
    ${thirsty ? '<text x="78" y="30" font-size="20">💧</text>' : ''}</svg>`;
}
export function flowerState(n) {
  const s = L.sura(Q(), n);
  if (L.isDue(s)) return 'thirsty';
  if (s.status === 'done' || s.status === 'review') return s.status === 'review' ? 'thirsty' : 'bloom';
  if (s.status === 'learning') return 'learning';
  return 'none';
}

// ---------- الحديقة (واجهة البنت) ----------
export async function gardenScreen(root, { onListen } = {}) {
  await loadQuran();
  root.innerHTML = '';
  const grid = h('div', { class: 'garden' });
  for (const n of L.ORDER) {
    const st = flowerState(n);
    const s = L.sura(Q(), n);
    const prog = s.memorized / suraInfo(n).ayahs;
    const b = h('button', { class: 'flower ' + st, 'data-n': n, 'aria-label': plainName(n), html: flowerSVG(st, prog) });
    b.append(h('span', { class: 'fname' }, plainName(n)));
    b.addEventListener('click', async () => {
      audio.unlock();
      const msg = { thirsty: QURAN.thirsty, bloom: QURAN.bloom, learning: QURAN.growing, none: QURAN.seed }[st];
      // كل سورة تُفتح للاستماع مباشرة، حتى قبل أن تبدأها الأم في لوحتها
      if (onListen) { await audio.prompt(QURAN.suraName[n]); onListen(n); }
      else await audio.prompt(QURAN.suraName[n], msg);
    });
    grid.append(b);
  }
  root.append(h('div', { class: 'garden-sky' }, '☀️ ☁️'), grid);
  audio.prompt(QURAN.garden);
}

// ---------- الاستماع آية آية ----------
// النص العثماني من Tanzil كما هو، والصوت من EveryAyah
export async function listenScreen(root, n, { from = 1, to, reps } = {}) {
  await loadQuran();
  const info = suraInfo(n);
  to = to || info.ayahs;
  const settings = db.state('settings');
  const rec = settings.reciter || 'Husary_Muallim_128kbps';
  reps = reps || settings.ayahReps || 1;
  root.innerHTML = '';
  const title = h('div', { class: 'sura-title' }, 'سورة ' + info.name);
  const ayahBox = h('div', { class: 'ayah', lang: 'ar', dir: 'rtl' });
  const nav = h('div', { class: 'ayah-nav' });
  const credit = h('div', { class: 'credit' }, 'النص: مشروع تنزيل tanzil.net (برخصة CC BY 3.0، بدون تعديل) — التلاوة: ' + RECITERS[rec] + ' عبر everyayah.com');
  root.append(title, ayahBox, nav, credit);
  let stop = false;
  const replay = h('button', { class: 'opt small', 'aria-label': 'أعيدي الآية' }, '🔁');
  const next = h('button', { class: 'opt small', 'aria-label': 'الآية التالية' }, '⬅️');
  nav.append(replay, next);
  let i = from, skip = false;
  const play = async (a) => {
    ayahBox.innerHTML = '';
    const text = a === 0 ? DATA.suras.find((s) => s.n === 1).text[0] : ayahText(info, a);
    ayahBox.append(h('span', {}, text), a ? h('span', { class: 'ayah-no' }, ' ﴿' + toAr(a) + '﴾') : '');
    for (let r = 0; r < (a ? reps : 1); r++) {
      if (stop || skip) break;
      await audio.say(audio.url(ayahUrl(rec, a ? n : 1, a || 1), text));
    }
  };
  replay.onclick = () => { audio.unlock(); audio.say(audio.url(ayahUrl(rec, n, i), ayahText(info, i))); };
  next.onclick = () => { audio.unlock(); skip = true; audio.stop(); };
  root.cleanup = () => { stop = true; };
  await audio.say(QURAN.listen);
  if (n !== 1 && n !== 9 && from === 1) await play(0); // البسملة قبل السورة
  for (i = from; i <= to && !stop; i++) {
    skip = false;
    await play(i);
    if (TEST) continue;
  }
  return !stop;
}

// ---------- لوحة الأم ----------
export async function trackerPanel(root, rerender) {
  await loadQuran();
  const q = Q();
  const settings = db.state('settings');
  root.innerHTML = '';
  const tasks = L.todayTasks(q, DATA.suras, settings.newPerDay || 2);
  const t = h('div', { class: 'card tasks' }, h('h3', {}, '📋 مهام اليوم'));
  if (tasks.newWork) {
    const { n, from, to } = tasks.newWork;
    t.append(h('p', {}, `حفظ جديد: سورة ${plainName(n)}، الآيات ${toAr(from)}–${toAr(to)}`),
      h('button', { class: 'btn', onclick: () => { L.setMemorized(q, n, to, suraInfo(n).ayahs); after(n); } }, `✓ حفظت الآيات ${toAr(from)}–${toAr(to)}`));
  } else t.append(h('p', {}, 'ما شاء الله! لا يوجد حفظ جديد.'));
  if (tasks.reviews.length) {
    t.append(h('p', {}, 'المراجعة:'));
    for (const n of tasks.reviews) t.append(h('button', { class: 'btn ghost', onclick: () => { L.reviewed(q, n); after(); } }, `✓ راجعنا سورة ${plainName(n)}`));
  } else t.append(h('p', {}, 'لا مراجعة مستحقة اليوم.'));
  const st = L.streak(q);
  t.append(h('p', { class: 'streak' }, `🔥 سلسلة الأيام: ${toAr(st)} ${st === 1 ? 'يوم' : 'أيام'}`));
  root.append(t);

  // تقرير شهري
  const ym = L.isoToday().slice(0, 7);
  const rep = L.monthReport(q, ym);
  root.append(h('div', { class: 'card' }, h('h3', {}, '🗓️ تقرير هذا الشهر'),
    h('p', {}, `آيات جديدة: ${toAr(rep.ayat)} — مراجعات: ${toAr(rep.reviews)} — أيام نشاط: ${toAr(rep.days)}`),
    h('p', {}, 'سور أُتمّت: ' + (rep.completed.length ? rep.completed.map(plainName).join('، ') : '—')),
    h('button', { class: 'btn ghost', onclick: () => printReport(ym, rep) }, '🖨️ طباعة التقرير')));

  // الشهادات
  if (q.certs.length || q.juzCert) {
    const c = h('div', { class: 'card' }, h('h3', {}, '🏅 الشهادات'));
    if (q.juzCert) c.append(h('button', { class: 'btn', onclick: () => showCert({ juz: true, d: q.juzCert }) }, '🏆 شهادة إتمام جزء عمّ'));
    for (const x of q.certs) c.append(h('button', { class: 'btn ghost', onclick: () => showCert(x) }, `شهادة سورة ${plainName(x.n)}`));
    root.append(c);
  }

  // كل السور
  const list = h('div', { class: 'sura-list' });
  for (const n of L.ORDER) {
    const s = L.sura(q, n);
    const total = suraInfo(n).ayahs;
    const inp = h('input', { class: 'num', inputmode: 'numeric', value: toAr(s.memorized), 'aria-label': 'عدد الآيات المحفوظة', 'data-n': n });
    const apply = (v) => { if (v == null) return; const r = L.setMemorized(q, n, v, total); after(r.completed ? n : null); };
    inp.addEventListener('change', () => apply(L.parseNum(inp.value)));
    const sel = h('select', { 'aria-label': 'الحالة', 'data-n': n }, ...Object.entries(L.STATUS).map(([k, v]) => h('option', { value: k, selected: s.status === k }, v)));
    sel.addEventListener('change', () => { const r = L.setStatus(q, n, sel.value, total); after(r.completed ? n : null); });
    const due = L.isDue(s) ? ' 💧 مستحقة' : s.due ? ' — التالية: ' + s.due : '';
    list.append(h('div', { class: 'sura-row ' + flowerState(n), 'data-n': n },
      h('div', { class: 'sr-name' }, h('b', {}, plainName(n)), h('small', {}, ` (${toAr(total)} آية)`)),
      h('div', { class: 'sr-ctrl' },
        h('button', { class: 'pm', 'aria-label': 'ناقص', onclick: () => apply(s.memorized - 1) }, '−'), inp,
        h('button', { class: 'pm', 'aria-label': 'زائد', onclick: () => apply(s.memorized + 1) }, '+'), sel),
      h('div', { class: 'sr-meta' }, 'آخر مراجعة: ' + (s.lastReview || '—') + due,
        h('button', { class: 'link', onclick: () => { L.reviewed(q, n); after(); } }, s.status === 'done' || s.status === 'review' ? '✓ راجعنا اليوم' : ''))));
  }
  root.append(h('div', { class: 'card' }, h('h3', {}, '📖 جزء عمّ والفاتحة'), list,
    h('p', { class: 'credit' }, 'أعداد الآيات من بيانات مشروع تنزيل (tanzil.net)، ومطابقة لواجهة quran.com.')));

  async function after(completedN) {
    if (completedN) {
      if (!q.juzCert && L.juzComplete(q)) q.juzCert = L.isoToday();
      await db.saveNow('quran');
      showCert({ n: completedN, d: L.isoToday() });
    } else await db.saveNow('quran');
    rerender && rerender();
  }
}

// ---------- الشهادة ----------
export function certSVG({ n, juz, d }) {
  const name = db.state('settings').childName || 'بطلتنا';
  const what = juz ? 'أتمّت حفظ جزء عمّ' : 'أتمّت حفظ سورة ' + plainName(n);
  let hijri = '';
  try { hijri = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d + 'T12:00:00')); } catch {}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" direction="rtl" font-family="Baloo Bhaijaan 2, sans-serif">
  <rect width="800" height="560" rx="28" fill="#fffaf0"/><rect x="18" y="18" width="764" height="524" rx="22" fill="none" stroke="#1c8f83" stroke-width="8"/>
  <rect x="34" y="34" width="732" height="492" rx="16" fill="none" stroke="#ffd166" stroke-width="4" stroke-dasharray="14 8"/>
  <text x="400" y="120" text-anchor="middle" font-size="54" font-weight="800" fill="#1c8f83">شهادة تقدير</text>
  <text x="400" y="200" text-anchor="middle" font-size="30" fill="#444">تُمنح هذه الشهادة للبطلة</text>
  <text x="400" y="270" text-anchor="middle" font-size="56" font-weight="800" fill="#ef476f">${escapeXml(name)}</text>
  <text x="400" y="340" text-anchor="middle" font-size="36" font-weight="700" fill="#333">${escapeXml(what)}</text>
  <text x="400" y="395" text-anchor="middle" font-size="26" fill="#666">بارك الله فيكِ وجعل القرآن ربيع قلبكِ</text>
  <text x="400" y="470" text-anchor="middle" font-size="22" fill="#888">${escapeXml(hijri)} — ${d}</text>
  <text x="110" y="150" font-size="70">${juz ? '🏆' : '🌸'}</text><text x="640" y="150" font-size="70">⭐</text></svg>`;
}
const escapeXml = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
export function showCert(x) {
  const ov = h('div', { class: 'overlay cert' },
    h('div', { class: 'cert-box', html: certSVG(x) }),
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => window.print() }, '🖨️ طباعة'),
      h('button', { class: 'btn ghost', onclick: () => ov.remove() }, 'إغلاق')));
  document.body.append(ov);
  confetti(document.body, 40);
  audio.say(QURAN.newFlower);
}
function printReport(ym, rep) {
  const ov = h('div', { class: 'overlay cert' }, h('div', { class: 'cert-box report' },
    h('h2', {}, `تقرير شهر ${ym} — ${db.state('settings').childName || ''}`),
    h('p', {}, `آيات جديدة: ${toAr(rep.ayat)}`), h('p', {}, `مراجعات: ${toAr(rep.reviews)}`), h('p', {}, `أيام النشاط: ${toAr(rep.days)}`),
    h('p', {}, 'سور أُتمّت: ' + (rep.completed.map(plainName).join('، ') || '—')), h('p', {}, `سلسلة الأيام الحالية: ${toAr(L.streak(Q()))}`)),
  h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => window.print() }, '🖨️ طباعة'), h('button', { class: 'btn ghost', onclick: () => ov.remove() }, 'إغلاق')));
  document.body.append(ov);
}
export { SURA_NAMES };
