// يُولَّد تلقائياً بواسطة tools/build.mjs — لا تعدّليه يدوياً
const VERSION = 'f3e67d7304';
const SHELL = ["./","index.html","manifest.webmanifest","audio/manifest.json","css/app.css","js/app.js","js/audio.js","js/data/arabic.js","js/data/stories.js","js/data/sura-names.js","js/db.js","js/engine.js","js/games/arabic.js","js/games/kit.js","js/parent.js","js/quran-logic.js","js/quran.js","js/session.js","js/speech.js","js/teacher.js","js/ui.js","fonts/amiri-quran-arabic-400-normal.woff2","fonts/baloo-bhaijaan-2-arabic-500-normal.woff2","fonts/baloo-bhaijaan-2-arabic-700-normal.woff2","fonts/baloo-bhaijaan-2-arabic-800-normal.woff2","fonts/baloo-bhaijaan-2-latin-500-normal.woff2","fonts/baloo-bhaijaan-2-latin-700-normal.woff2","data/quran.json","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png"];
const SHELL_CACHE = 'rawdati-shell-' + VERSION;
const AUDIO_CACHE = 'rawdati-audio-v1';
const QURAN_CACHE = 'rawdati-recitation-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('rawdati-shell-') && k !== SHELL_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
async function cacheFirst(req, name) {
  const c = await caches.open(name);
  const hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === 'opaque') c.put(req, res.clone());
  return res;
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname === 'everyayah.com') return e.respondWith(cacheFirst(e.request, QURAN_CACHE));
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) return e.respondWith(cacheFirst(e.request, AUDIO_CACHE));
  // الصفحة والملفات: من الذاكرة أولاً، مع تحديث في الخلفية
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => {
    const net = fetch(e.request).then((res) => { if (res.ok) caches.open(SHELL_CACHE).then((c) => c.put(e.request, res.clone())); return res; }).catch(() => hit);
    return hit || net;
  }));
});
