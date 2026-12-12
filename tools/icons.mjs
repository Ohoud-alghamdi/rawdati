// يرسم أيقونات التطبيق من رسم المعلمة (SVG أصلي) — node tools/icons.mjs
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs';
const src = fs.readFileSync(new URL('../js/teacher.js', import.meta.url), 'utf8');
const svg = src.match(/TEACHER_SVG = `([\s\S]*?)`;/)[1];
const b = await chromium.launch(); const p = await b.newPage();
for (const [name, size, pad, round] of [['icon-192', 192, 14, 40], ['icon-512', 512, 40, 110], ['icon-maskable-512', 512, 90, 0], ['apple-touch-icon', 180, 14, 0]]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<body style="margin:0"><div style="width:${size}px;height:${size}px;background:linear-gradient(#fff3c4,#ffd166);border-radius:${round}px;display:grid;place-items:center"><div style="width:${size - pad * 2}px;height:${size - pad * 2}px">${svg.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body>`);
  await p.screenshot({ path: new URL(`../icons/${name}.png`, import.meta.url).pathname, omitBackground: true });
}
await b.close(); console.log('icons ok');
