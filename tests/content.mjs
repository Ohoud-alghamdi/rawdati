// اختبارات المحتوى — node tests/content.mjs
import fs from 'fs';
import { catalog } from '../js/speech.js';
import * as L from '../js/quran-logic.js';
const R = (p) => new URL('../' + p, import.meta.url);
let pass = 0, fail = 0; const warn = [];
const ok = (name, c, info = '') => { if (c) pass++; else { fail++; console.log('✗', name, info); } };

// ١) أعداد الآيات: ثلاثة مصادر متطابقة
const q = JSON.parse(fs.readFileSync(R('data/quran.json')));
const meta = fs.readFileSync(R('tools/sources/qdata.js'), 'utf8').split('QuranData.Sura = [')[1].split('];')[0];
const tan = [...meta.matchAll(/\[(\d+), (\d+), (\d+), (\d+), '/g)].map((m) => +m[2]);
const qc = Object.fromEntries(JSON.parse(fs.readFileSync(R('tools/sources/chapters.json'))).chapters.map((c) => [c.id, c.verses_count]));
ok('114 suras in Tanzil metadata', tan.length === 114);
ok('6236 ayat total (Tanzil)', tan.reduce((a, b) => a + b, 0) === 6236);
for (const s of q.suras) {
  ok(`sura ${s.n} count = Tanzil`, s.ayahs === tan[s.n - 1], `${s.ayahs} vs ${tan[s.n - 1]}`);
  ok(`sura ${s.n} count = quran.com`, s.ayahs === qc[s.n]);
  ok(`sura ${s.n} text lines = count`, s.text.length === s.ayahs);
}
ok('Fatiha + Juz Amma = 38 suras', q.suras.length === 38 && q.suras[0].n === 1 && q.suras.at(-1).n === 114);
ok('571 ayat in app', q.suras.reduce((a, s) => a + s.ayahs, 0) === 571);
ok('Tanzil notice kept', q.notice.includes('CHANGING IT IS NOT ALLOWED') && fs.existsSync(R('data/TANZIL-NOTICE.txt')));

// ٢) المراجعة المتباعدة ١ ثم ٣ ثم ٧ ثم ١٤ ثم ٣٠
const st = structuredClone(L.QURAN_DEFAULT);
L.setMemorized(st, 112, 4, 4, '2026-01-01');
const gaps = []; let d = '2026-01-01';
for (let i = 0; i < 6; i++) { const due = st.suras[112].due; gaps.push(L.diff(d, due)); d = due; L.reviewed(st, 112, d); }
ok('spaced review 1,3,7,14,30,30', JSON.stringify(gaps) === '[1,3,7,14,30,30]', JSON.stringify(gaps));
ok('parseNum arabic digits', L.parseNum('١٩') === 19 && L.parseNum('۷') === 7 && L.parseNum('12') === 12);
ok('certificate on completion', st.certs.length === 1 && st.certs[0].n === 112);

// ٣) الجمل: معرّفات فريدة، ونص عربي مشكول بالكامل
const all = catalog();
ok('phrase ids unique', new Set(all.map((p) => p.id)).size === all.length);
const unvowelled = [];
for (const p of all) {
  if (p.lang !== 'ar') continue;
  for (const w of (p.t + ' ' + (p.carrier || '')).split(/[\s،.؟!:]+/)) {
    const letters = w.replace(/[^ء-ي]/g, '');
    if (letters.length >= 2 && !/[ً-ْ]/.test(w)) unvowelled.push(w);
  }
}
ok('every Arabic word has tashkeel', unvowelled.length === 0, [...new Set(unvowelled)].slice(0, 20).join(' '));

// ٤) كل جملة مسموعة لها ملف صوت مفحوص (أو مدرجة في قائمة الفشل)
const man = JSON.parse(fs.readFileSync(R('audio/manifest.json')));
const failed = fs.existsSync(R('audio/failed.json')) ? JSON.parse(fs.readFileSync(R('audio/failed.json'))) : {};
const missing = all.filter((p) => !man[p.id] && !failed[p.id]);
const filesMissing = Object.values(man).filter((m) => !fs.existsSync(R('audio/' + m.f)));
ok('manifest files exist', filesMissing.length === 0, filesMissing.slice(0, 3).join(','));
if (missing.length) warn.push(`⏳ ${missing.length}/${all.length} جملة بلا صوت بعد (بانتظار توليد Azure)`);
if (Object.keys(failed).length) warn.push(`⚠️ ${Object.keys(failed).length} جملة فشل فحصها وتظهر نصاً: audio/failed.json`);
const strictAudio = process.argv.includes('--strict-audio');
if (strictAudio) ok('all phrases have verified audio', missing.length === 0, `${missing.length} missing`);

console.log(`\n${pass}/${pass + fail} passed`); warn.forEach((w) => console.log(w));
process.exit(fail ? 1 : 0);
