// تخزين محلي بـ IndexedDB (بدون أي خادم). مخزنان: kv للبيانات، rec لتسجيلات الأم.
const DB_NAME = 'rawdati';
let dbp;
// إن لم يتوفر IndexedDB (وضع خاص في بعض المتصفحات، أو إطار محمي)، نعمل من الذاكرة
// حتى لا يتعطل التطبيق. لا يُحفظ التقدم حينها بعد إغلاق الصفحة.
const mem = { kv: new Map(), rec: new Map() };
export let memoryOnly = false;
function open() {
  if (!dbp) dbp = new Promise((res, rej) => {
    if (typeof indexedDB === 'undefined') throw new Error('no idb');
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('rec'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
  }).catch(() => { memoryOnly = true; return null; });
  return dbp;
}
function memTx(store, mode, fn) {
  const m = mem[store];
  const fake = {
    get: (k) => ({ result: structuredClone(m.get(k)) }),
    put: (v, k) => { m.set(k, structuredClone(v)); return {}; },
    delete: (k) => { m.delete(k); return {}; },
    getAllKeys: () => ({ result: [...m.keys()] }),
    clear: () => { m.clear(); return {}; },
  };
  const out = fn(fake);
  return Promise.resolve(out && 'result' in out ? out.result : undefined);
}
async function tx(store, mode, fn) {
  let db = null;
  try { db = await open(); } catch { db = null; }
  if (!db) { memoryOnly = true; return memTx(store, mode, fn); }
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const out = fn(t.objectStore(store));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
  });
}
export const get = (k, store = 'kv') => tx(store, 'readonly', (s) => s.get(k));
export const set = (k, v, store = 'kv') => tx(store, 'readwrite', (s) => s.put(v, k));
export const del = (k, store = 'kv') => tx(store, 'readwrite', (s) => s.delete(k));
export const keys = (store = 'kv') => tx(store, 'readonly', (s) => s.getAllKeys());
export const clear = (store) => tx(store, 'readwrite', (s) => s.clear());

// حالة في الذاكرة تُحفظ تلقائياً
const cache = {};
export async function load(key, dflt) {
  const v = await get(key);
  cache[key] = v === undefined ? structuredClone(dflt) : { ...structuredClone(dflt), ...v };
  return cache[key];
}
export function state(key) { return cache[key]; }
const timers = {};
export function save(key) {
  clearTimeout(timers[key]);
  return new Promise((r) => { timers[key] = setTimeout(async () => { await set(key, cache[key]); r(); }, 50); });
}
export async function saveNow(key) { clearTimeout(timers[key]); await set(key, cache[key]); }

export async function exportAll() {
  const out = { app: 'rawdati', version: 1, at: new Date().toISOString(), kv: {}, rec: {} };
  for (const k of await keys('kv')) out.kv[k] = await get(k);
  for (const k of await keys('rec')) {
    const b = await get(k, 'rec');
    out.rec[k] = { type: b.type, data: await blobToB64(b) };
  }
  return out;
}
export async function importAll(obj) {
  if (!obj || obj.app !== 'rawdati') throw new Error('ملف غير صالح');
  await clear('kv'); await clear('rec');
  for (const [k, v] of Object.entries(obj.kv || {})) await set(k, v);
  for (const [k, v] of Object.entries(obj.rec || {})) await set(k, b64ToBlob(v.data, v.type), 'rec');
}
export async function wipe() { await clear('kv'); await clear('rec'); }
function blobToB64(b) { return new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(b); }); }
function b64ToBlob(s, type) { const bin = atob(s); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type }); }
