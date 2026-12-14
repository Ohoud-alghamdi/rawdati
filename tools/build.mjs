// يولّد sw.js بقائمة ملفات التطبيق وبصمة إصدار. شغّليه بعد أي تعديل: node tools/build.mjs
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = ['index.html', 'manifest.webmanifest', 'audio/manifest.json', ...walk('css'), ...walk('js'), ...walk('fonts').filter((f) => f.endsWith('.woff2')), 'data/quran.json', ...walk('icons'), ...walk('img').filter((f) => f.endsWith('.webp'))];
const hash = crypto.createHash('sha1');
const files0 = files.filter((f) => f !== 'js/version.js');
for (const f of files0) hash.update(f).update(fs.readFileSync(path.join(root, f)));
const v = hash.digest('hex').slice(0, 10);
// رقم إصدار يظهر صغيراً في شاشة البداية، لتعرف الأم أي نسخة عندها
const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '.') + '-' + v.slice(0, 4);
fs.writeFileSync(path.join(root, 'js/version.js'), `export const VERSION = '${stamp}';\n`);
const tpl = fs.readFileSync(path.join(root, 'tools/sw.template.js'), 'utf8');
fs.writeFileSync(path.join(root, 'sw.js'), tpl.replace('__VERSION__', v).replace('__FILES__', JSON.stringify(['./', ...files], null, 0)));
console.log('sw.js', v, files.length, 'files');
