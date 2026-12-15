// طابور الصوت: لا يقطع صوتٌ صوتاً، والانتقال ينتظر انتهاء الكلام.
// الترتيب: تسجيل الأم ← ملف صوتي مفحوص ← صوت المتصفح (بإذن الأم، مؤقتاً حتى تُولَّد ملفات Azure)
// ← وإن لم يوجد صوت عربي في الجهاز، يظهر نص الجملة في فقاعة المعلمة.
import * as db from './db.js';

let manifest = {};
const el = new Audio();
el.preload = 'auto';
let chain = Promise.resolve();
let gen = 0; // يزداد عند الإيقاف لإلغاء ما في الطابور
let lastGroup = [];
const listeners = new Set();
export const TEST = new URLSearchParams(location.search).has('test');
export const spoken = []; // سجلّ للاختبارات
window.__spoken = spoken;

// في نسخة المعاينة (رابط Claude) تُجلب ملفات الصوت من نسخة GitHub عبر CDN، لأن المعاينة لا تتسع لها
const BASE = (typeof window !== 'undefined' && window.RAWDATI_AUDIO_BASE) || '';
export async function init() {
  try { manifest = await (await fetch(BASE + 'audio/manifest.json', { cache: 'no-cache' })).json(); } catch { manifest = {}; }
}
export function hasAudio(p) { return !!manifest[p.id]; }
export function allFiles() { return [...new Set(Object.values(manifest).map((m) => BASE + 'audio/' + m.f))]; }
export function onSpeak(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(ev) { listeners.forEach((f) => f(ev)); }

function settings() { return db.state('settings') || {}; }

async function srcFor(p) {
  if (p.url) return p.url;
  const rec = await db.get(p.id, 'rec').catch(() => null);
  if (rec) return URL.createObjectURL(rec);
  const m = manifest[p.id];
  return m ? BASE + 'audio/' + m.f : null;
}

let current = null; // إنهاء التشغيل الحالي (يُستدعى عند الإيقاف)
function playSrc(src, myGen) {
  return new Promise((resolve) => {
    if (myGen !== gen) return resolve();
    let done = false;
    const finish = () => {
      if (done) return; done = true;
      if (el.onended === finish) { el.onended = null; el.onerror = null; }
      if (current === finish) current = null;
      clearTimeout(guard); resolve();
    };
    current = finish;
    el.onended = finish; el.onerror = finish;
    el.src = src;
    el.volume = settings().volume ?? 1;
    const guard = setTimeout(finish, 60000);
    const pr = el.play();
    if (pr && pr.catch) pr.catch(finish);
  });
}
function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

// ---------- صوت المتصفح ----------
const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
let voices = [];
function loadVoices() { try { voices = synth ? synth.getVoices() : []; } catch { voices = []; } }
if (synth) { loadVoices(); synth.addEventListener?.('voiceschanged', loadVoices); }
function pickVoice(lang) {
  if (!voices.length) loadVoices();
  const pref = lang === 'en' ? ['en-US', 'en-GB', 'en'] : ['ar-SA', 'ar-AE', 'ar-EG', 'ar'];
  for (const code of pref) {
    const list = voices.filter((v) => v.lang && v.lang.replace('_', '-').toLowerCase().startsWith(code.toLowerCase()));
    if (list.length) return list.find((v) => /female|zariyah|hoda|salma|laila|mariam|samantha|jenny|aria|google/i.test(v.name)) || list[0];
  }
  return null;
}
// أصوات الحروف الإنجليزية تقريبية، لأن صوت المتصفح ينطق اسم الحرف لا صوته
const PHON = { s: 'sss', a: 'ah', t: 'tuh', p: 'puh', i: 'ih', n: 'nnn', m: 'mmm', d: 'duh', g: 'guh', o: 'oh', c: 'kuh', k: 'kuh', e: 'eh', u: 'uh', r: 'rrr', h: 'huh', b: 'buh', f: 'fff', l: 'lll', j: 'juh', v: 'vvv', w: 'wuh', x: 'ks', y: 'yuh', z: 'zzz', q: 'kwuh' };
// بعض الجوالات (كروم أندرويد) تحمّل قائمة الأصوات متأخرة قليلاً، فننتظرها حتى ثانيتين أول مرة
let voicesWait = null;
function waitVoices() {
  if (!synth || voices.length) return Promise.resolve();
  voicesWait ||= new Promise((res) => {
    const t = setTimeout(res, 2000);
    synth.addEventListener?.('voiceschanged', () => { loadVoices(); if (voices.length) { clearTimeout(t); res(); } });
    const poll = setInterval(() => { loadVoices(); if (voices.length) { clearInterval(poll); clearTimeout(t); res(); } }, 150);
    setTimeout(() => clearInterval(poll), 2100);
  });
  return voicesWait;
}
export function canSpeak(p) { return !!(synth && p && p.t && pickVoice(p.lang)); }
function speakTTS(p, myGen) {
  return new Promise((resolve) => {
    if (myGen !== gen) return resolve();
    const lang = p.lang === 'en' ? 'en' : 'ar';
    const text = p.kind === 'phoneme' ? (PHON[p.t.toLowerCase()] || p.t) : p.t;
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice(lang);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = lang === 'en' ? 'en-US' : 'ar-SA';
    u.rate = lang === 'en' ? 0.8 : 0.88; u.pitch = 1.05; u.volume = settings().volume ?? 1;
    let done = false;
    const finish = () => { if (done) return; done = true; clearTimeout(guard); if (current === finish) current = null; resolve(); };
    current = () => { try { synth.cancel(); } catch {} finish(); };
    u.onend = finish; u.onerror = finish;
    const guard = setTimeout(finish, 4000 + text.length * 160);
    try { synth.speak(u); } catch { finish(); }
  });
}

async function playOne(p, myGen) {
  if (myGen !== gen) return;
  if (p.pause) { await wait(TEST ? 0 : p.pause); return; }
  spoken.push(p.id || p.url);
  emit({ type: 'start', p });
  const src = await srcFor(p);
  if (!src && !TEST && synth) await waitVoices();
  if (src && !TEST) await playSrc(src, myGen);
  else if (!TEST && settings().browserVoice !== false && canSpeak(p)) {
    emit({ type: 'text', p, soft: true });
    await speakTTS(p, myGen);
  } else {
    // بديل نصي: تظهر الجملة في فقاعة المعلمة لمدة تناسب طولها
    emit({ type: 'text', p });
    await wait(TEST ? 5 : Math.min(6500, 900 + (p.t || '').length * 70));
  }
  emit({ type: 'end', p });
}

// say(p1, p2, …) → وعد ينتهي حين ينتهي آخر جزء. الأجزاء تُضاف لنهاية الطابور.
export function say(...parts) {
  parts = parts.flat().filter(Boolean);
  const myGen = gen;
  chain = chain.then(async () => { for (const p of parts) await playOne(p, myGen); });
  return chain;
}
// يحدد ما تعيده المعلمة عند الضغط عليها، ثم يقوله
export function prompt(...parts) { lastGroup = parts.flat().filter(Boolean); return say(lastGroup); }
export function repeat() { return say(lastGroup); }
export const pause = (ms) => ({ pause: ms });
export const url = (u, label) => ({ url: u, t: label || '' });
export function idle() { return chain; }
// إيقاف كل شيء (عند الخروج من نشاط فقط)
export function stop() { gen++; el.pause(); try { synth && synth.cancel(); } catch {} if (current) current(); chain = Promise.resolve(); emit({ type: 'stop' }); }

// فتح الصوت على الآيفون: أول تشغيل يجب أن يكون داخل لمسة
let unlocked = false;
export function unlock() {
  if (unlocked) return; unlocked = true;
  el.src = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQxAADB8AhSmxhIIEVCSiJrDCQBTcu3UrAIwUdkRgQbFAZC1CQEwTJ9mjRvBA4UOLD8nKVOWfh+UlK3z/177OXrfOdKl7pyn3Xf//WreyTRUoAWgBgkOAGbZHBgG1OF6zM82DWbZaUmMBptgQhGjsyYqc9ae9XFz280948NMBWInljyzsNRFLPWdnZGWrddDsjK1unuSrVN9jJsK8KuQtQCtMBjCEtImISdNKJOopIpBFpNSMbIHCSRpRR5iakjTiyzLhchUUBwCgyKiweBv/7UsQbg8isVNoMPMjAAAA0gAAABEVFGmgqK////9bP/6XCykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq';
  el.play().catch(() => {});
  // الآيفون يسمح بصوت المتصفح فقط بعد أول كلام داخل لمسة
  try { if (synth) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } } catch {}
}
