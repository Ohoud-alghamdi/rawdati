// منطق تتبّع الحفظ (بدون واجهة) — قابل للاختبار.
export const INTERVALS = [1, 3, 7, 14, 30]; // المراجعة المتباعدة بالأيام
export const ORDER = [1, ...Array.from({ length: 37 }, (_, i) => 114 - i)]; // الفاتحة ثم الناس … النبأ
export const STATUS = { none: 'لم تبدأ', learning: 'تحفظ الآن', done: 'محفوظة', review: 'تحتاج مراجعة' };
export const QURAN_DEFAULT = { suras: {}, log: [], certs: [], activeDays: [], juzCert: null };

const z = (x) => String(x).padStart(2, '0');
export const isoToday = (d = new Date()) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
export function addDays(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoToday(d); }
export function diff(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }

export function sura(q, n) { return (q.suras[n] ||= { memorized: 0, status: 'none', lastReview: null, stage: 0, due: null, doneAt: null }); }

// يقبل الأرقام العربية والإنجليزية
export function parseNum(s) {
  const t = String(s ?? '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^0-9]/g, '');
  return t === '' ? null : parseInt(t, 10);
}
function log(q, type, n, extra = {}, day = isoToday()) { q.log.push({ d: day, type, n, ...extra }); markActive(q, day); }
export function markActive(q, day = isoToday()) { if (!q.activeDays.includes(day)) q.activeDays.push(day); }

// تعديل عدد الآيات المحفوظة. يرجع {completed:true} عند إتمام السورة لأول مرة.
export function setMemorized(q, n, value, total, day = isoToday()) {
  const s = sura(q, n);
  const v = Math.max(0, Math.min(total, value | 0));
  const delta = v - s.memorized;
  s.memorized = v;
  if (delta) log(q, 'ayat', n, { k: delta }, day);
  if (v > 0 && s.status === 'none') s.status = 'learning';
  if (v === 0 && s.status === 'learning') s.status = 'none';
  if (v === total && s.status !== 'done' && s.status !== 'review') return setStatus(q, n, 'done', total, day);
  if (v < total && s.status === 'done') s.status = 'learning';
  return {};
}
export function setStatus(q, n, status, total, day = isoToday()) {
  const s = sura(q, n);
  const prev = s.status;
  s.status = status;
  const out = {};
  if (status === 'done') {
    s.memorized = total;
    if (prev !== 'done' && prev !== 'review') { s.stage = 0; s.lastReview = day; s.due = addDays(day, INTERVALS[0]); }
    if (!s.doneAt) { s.doneAt = day; log(q, 'done', n, {}, day); out.completed = true; q.certs.push({ n, d: day }); }
  }
  if (status === 'review') { s.due = day; s.stage = 0; }
  if (status === 'none') { s.memorized = 0; s.due = null; s.stage = 0; }
  if (status === 'learning' && prev === 'done') { s.due = null; }
  return out;
}
// تمّت المراجعة اليوم: تتقدّم المرحلة ويُحسب موعد المراجعة التالية
export function reviewed(q, n, day = isoToday()) {
  const s = sura(q, n);
  if (s.status === 'review') { s.status = 'done'; s.stage = 0; }
  else if (s.status === 'done') s.stage = Math.min(s.stage + 1, INTERVALS.length - 1);
  else return;
  s.lastReview = day;
  s.due = addDays(day, INTERVALS[s.stage]);
  log(q, 'review', n, {}, day);
}
export const isDue = (s, day = isoToday()) => (s.status === 'done' || s.status === 'review') && s.due && s.due <= day;

// مهام اليوم: حفظ جديد + مراجعة
export function todayTasks(q, suras, perDay = 2, day = isoToday()) {
  const total = (n) => suras.find((x) => x.n === n).ayahs;
  let cur = ORDER.find((n) => sura(q, n).status === 'learning') ?? ORDER.find((n) => sura(q, n).status === 'none');
  const tasks = { newWork: null, reviews: [] };
  if (cur != null) {
    const s = sura(q, cur);
    const from = s.memorized + 1, to = Math.min(total(cur), s.memorized + perDay);
    tasks.newWork = { n: cur, from, to };
  }
  tasks.reviews = ORDER.filter((n) => isDue(sura(q, n), day));
  return tasks;
}
export function streak(q, day = isoToday()) {
  const set = new Set(q.activeDays);
  let d = set.has(day) ? day : addDays(day, -1);
  let k = 0;
  while (set.has(d)) { k++; d = addDays(d, -1); }
  return k;
}
export function monthReport(q, ym) { // ym = '2026-12'
  const L = q.log.filter((e) => e.d.startsWith(ym));
  return {
    ayat: L.filter((e) => e.type === 'ayat').reduce((a, e) => a + Math.max(0, e.k), 0),
    completed: L.filter((e) => e.type === 'done').map((e) => e.n),
    reviews: L.filter((e) => e.type === 'review').length,
    days: q.activeDays.filter((d) => d.startsWith(ym)).length,
  };
}
export const JUZ = Array.from({ length: 37 }, (_, i) => 78 + i);
export function juzComplete(q) { return JUZ.every((n) => ['done', 'review'].includes(sura(q, n).status)); }
