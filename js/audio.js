// طابور الصوت: لا يقطع صوتٌ صوتاً، والانتقال ينتظر انتهاء الكلام.
// لا نستعمل speechSynthesis إطلاقاً. إن لم يوجد ملف مفحوص للجملة، يظهر نصها بدلاً منه.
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

export async function init() {
  try { manifest = await (await fetch('audio/manifest.json', { cache: 'no-cache' })).json(); } catch { manifest = {}; }
}
export function hasAudio(p) { return !!manifest[p.id]; }
export function allFiles() { return [...new Set(Object.values(manifest).map((m) => 'audio/' + m.f))]; }
export function onSpeak(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit(ev) { listeners.forEach((f) => f(ev)); }

function settings() { return db.state('settings') || {}; }

async function srcFor(p) {
  if (p.url) return p.url;
  const rec = await db.get(p.id, 'rec').catch(() => null);
  if (rec) return URL.createObjectURL(rec);
  const m = manifest[p.id];
  return m ? 'audio/' + m.f : null;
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

async function playOne(p, myGen) {
  if (myGen !== gen) return;
  if (p.pause) { await wait(TEST ? 0 : p.pause); return; }
  spoken.push(p.id || p.url);
  emit({ type: 'start', p });
  const src = await srcFor(p);
  if (src && !TEST) await playSrc(src, myGen);
  else {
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
export function stop() { gen++; el.pause(); if (current) current(); chain = Promise.resolve(); emit({ type: 'stop' }); }

// فتح الصوت على الآيفون: أول تشغيل يجب أن يكون داخل لمسة
let unlocked = false;
export function unlock() {
  if (unlocked) return; unlocked = true;
  el.src = 'data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQxAADB8AhSmxhIIEVCSiJrDCQBTcu3UrAIwUdkRgQbFAZC1CQEwTJ9mjRvBA4UOLD8nKVOWfh+UlK3z/177OXrfOdKl7pyn3Xf//WreyTRUoAWgBgkOAGbZHBgG1OF6zM82DWbZaUmMBptgQhGjsyYqc9ae9XFz280948NMBWInljyzsNRFLPWdnZGWrddDsjK1unuSrVN9jJsK8KuQtQCtMBjCEtImISdNKJOopIpBFpNSMbIHCSRpRR5iakjTiyzLhchUUBwCgyKiweBv/7UsQbg8isVNoMPMjAAAA0gAAABEVFGmgqK////9bP/6XCykxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq';
  el.play().catch(() => {});
}
