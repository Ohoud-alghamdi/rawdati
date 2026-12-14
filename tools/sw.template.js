// يُولَّد تلقائياً بواسطة tools/build.mjs — لا تعدّليه يدوياً
const VERSION = '__VERSION__';
const SHELL = __FILES__;
const SHELL_CACHE = 'rawdati-shell-' + VERSION;
const AUDIO_CACHE = 'rawdati-audio-v1';
const QURAN_CACHE = 'rawdati-recitation-v1';

self.addEventListener('install', (e) => {
  // cache: 'reload' يتجاوز ذاكرة المتصفح، فلا تُحفظ نسخة قديمة من ملف داخل الإصدار الجديد
  e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('rawdati-shell-') && k !== SHELL_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// سفاري على الآيفون يطلب الصوت بأجزاء (Range) ويحتاج ردّ 206
async function rangeReply(req, res) {
  const range = req.headers.get('range');
  if (!range || res.status !== 200 || res.type === 'opaque') return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? +m[1] : 0;
  const end = m && m[2] ? Math.min(+m[2], buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
    'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
}
async function cacheFirst(req, name, cors) {
  const c = await caches.open(name);
  const key = req.url;
  let hit = await c.match(key, { ignoreSearch: true });
  if (!hit) {
    const res = await fetch(key, cors ? { mode: 'cors' } : {});
    if (!res.ok) return res;
    await c.put(key, res.clone());
    hit = res;
  }
  return rangeReply(req, hit.clone());
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (url.hostname === 'everyayah.com') return e.respondWith(cacheFirst(e.request, QURAN_CACHE, true).catch(() => fetch(e.request)));
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) return e.respondWith(cacheFirst(e.request, AUDIO_CACHE).catch(() => fetch(e.request)));
  // الصفحة والملفات: من الذاكرة أولاً، مع تحديث في الخلفية
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => {
    const net = fetch(e.request, { cache: 'no-cache' }).then((res) => { if (res.ok) caches.open(SHELL_CACHE).then((c) => c.put(e.request, res.clone())); return res; }).catch(() => hit);
    return hit || net;
  }));
});
