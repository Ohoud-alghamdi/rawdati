// الفن (المرحلة الثالثة): لا توجد إجابة خاطئة. التلوين باللمس، والرسم الحر، وتوصيل النقاط، والملصقات.
import { registerSkill } from '../engine.js';
import * as audio from '../audio.js';
import { ART, DRAW_PROMPTS } from '../speech.js';
import { h, toAr, TEST, confetti } from '../ui.js';
import { starPop } from './kit.js';
import { praise } from '../engine.js';

const D = { domain: 'HP', domain2: 'AL', area: 'art' };
const PALETTE = ['#ef476f', '#ff9f1c', '#ffd166', '#06d6a0', '#118ab2', '#7b2cbf', '#f4a3c0', '#8d6e4a', '#111111', '#ffffff'];

// زر «انتهيت» الأخضر: يُنهي النشاط بنجمة دائماً
function finish(api, stage, extra = []) {
  return new Promise((resolve) => {
    const b = h('button', { class: 'opt go', 'data-ok': TEST ? '1' : null, 'aria-label': 'انتهيت' }, '✅');
    b.addEventListener('click', async () => {
      if (b.disabled) return; b.disabled = true; audio.unlock();
      window.__round.q++; api.star(); starPop(b); confetti(document.body, 18);
      await audio.say(praise(), ART.lovely, ...extra);
      resolve(true);
    });
    stage.append(h('div', { class: 'opts one art-done' }, b));
  });
}
function palette(onPick, withSizes) {
  let cur = PALETTE[0];
  const row = h('div', { class: 'palette' });
  PALETTE.forEach((c, i) => {
    const b = h('button', { class: 'swatch-btn' + (i === 0 ? ' sel' : ''), style: { background: c }, 'aria-label': c, onclick: () => { audio.unlock(); cur = c; row.querySelectorAll('.swatch-btn').forEach((x) => x.classList.toggle('sel', x === b)); onPick(c); } });
    row.append(b);
  });
  if (withSizes) for (const [s, e] of [[8, '•'], [18, '●']]) row.append(h('button', { class: 'size-btn', 'aria-label': 'حجم', onclick: () => withSizes(s) }, e));
  return { row, get: () => cur };
}

// ---------- رسومات التلوين (كل جزء له data-r) ----------
const S = 'stroke="#333" stroke-width="2" fill="#fff"';
const r = (i, shape) => shape.replace(/^<(\w+)/, `<$1 data-r="${i}" ${S}`);
const DRAWINGS = {
  house: ['<rect x="22" y="48" width="56" height="42"/>', '<polygon points="16,50 50,18 84,50"/>', '<rect x="44" y="64" width="14" height="26"/>', '<rect x="28" y="56" width="12" height="12"/>', '<rect x="62" y="56" width="12" height="12"/>', '<circle cx="84" cy="14" r="9"/>'],
  flower: ['<ellipse cx="50" cy="22" rx="8" ry="12"/>', '<ellipse cx="64" cy="32" rx="12" ry="8"/>', '<ellipse cx="36" cy="32" rx="12" ry="8"/>', '<ellipse cx="58" cy="46" rx="8" ry="10"/>', '<ellipse cx="42" cy="46" rx="8" ry="10"/>', '<circle cx="50" cy="36" r="8"/>', '<rect x="48" y="52" width="4" height="26"/>', '<ellipse cx="62" cy="66" rx="10" ry="5"/>', '<polygon points="34,78 66,78 60,96 40,96"/>'],
  fish: ['<ellipse cx="46" cy="50" rx="30" ry="18"/>', '<polygon points="74,50 94,34 94,66"/>', '<polygon points="40,34 54,20 58,36"/>', '<circle cx="30" cy="46" r="5"/>', '<circle cx="14" cy="26" r="4"/>', '<circle cx="20" cy="16" r="3"/>'],
  car: ['<rect x="10" y="50" width="80" height="22" rx="6"/>', '<polygon points="26,50 36,32 66,32 76,50"/>', '<polygon points="38,48 42,36 50,36 50,48"/>', '<polygon points="54,48 54,36 62,36 68,48"/>', '<circle cx="28" cy="74" r="9"/>', '<circle cx="72" cy="74" r="9"/>'],
  tree: ['<rect x="44" y="58" width="12" height="36"/>', '<circle cx="50" cy="32" r="20"/>', '<circle cx="32" cy="46" r="15"/>', '<circle cx="68" cy="46" r="15"/>', '<circle cx="42" cy="28" r="4"/>', '<circle cx="62" cy="40" r="4"/>', '<circle cx="34" cy="50" r="4"/>'],
  butterfly: ['<ellipse cx="32" cy="36" rx="18" ry="14"/>', '<ellipse cx="68" cy="36" rx="18" ry="14"/>', '<ellipse cx="36" cy="62" rx="13" ry="11"/>', '<ellipse cx="64" cy="62" rx="13" ry="11"/>', '<ellipse cx="50" cy="50" rx="5" ry="22"/>'],
  balloons: ['<ellipse cx="30" cy="30" rx="14" ry="18"/>', '<ellipse cx="54" cy="24" rx="14" ry="18"/>', '<ellipse cx="74" cy="36" rx="13" ry="16"/>', '<rect x="10" y="84" width="80" height="10" rx="4"/>'],
  boat: ['<polygon points="14,64 86,64 74,80 26,80"/>', '<polygon points="50,14 50,60 20,60"/>', '<polygon points="54,22 54,60 78,60"/>', '<rect x="0" y="82" width="100" height="18"/>', '<circle cx="86" cy="16" r="8"/>'],
  cat: ['<circle cx="50" cy="54" r="30"/>', '<polygon points="24,36 28,12 44,28"/>', '<polygon points="76,36 72,12 56,28"/>', '<circle cx="38" cy="50" r="5"/>', '<circle cx="62" cy="50" r="5"/>', '<polygon points="46,62 54,62 50,68"/>'],
  rocket: ['<rect x="38" y="30" width="24" height="46" rx="6"/>', '<polygon points="38,30 50,8 62,30"/>', '<polygon points="38,60 26,80 38,76"/>', '<polygon points="62,60 74,80 62,76"/>', '<circle cx="50" cy="44" r="6"/>', '<polygon points="42,78 58,78 50,96"/>'],
  umbrella: ['<path d="M10 50 Q50 0 90 50 Z"/>', '<path d="M10 50 Q30 40 30 50 Z"/>', '<path d="M70 50 Q70 40 90 50 Z"/>', '<rect x="48" y="50" width="4" height="34"/>', '<circle cx="80" cy="80" r="5"/>'],
  icecream: ['<polygon points="34,50 66,50 50,94"/>', '<circle cx="40" cy="44" r="12"/>', '<circle cx="60" cy="44" r="12"/>', '<circle cx="50" cy="28" r="12"/>', '<circle cx="50" cy="14" r="4"/>'],
};
const drawingSVG = (key) => DRAWINGS[key].map((s, i) => r(i, s)).join('');

// ---------- توصيل النقاط ----------
const star = (n) => Array.from({ length: n * 2 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / n, R = i % 2 ? 18 : 42; return [50 + R * Math.cos(a), 52 + R * Math.sin(a)]; });
const DOTS_SHAPES = {
  triangle: [[50, 12], [88, 82], [12, 82]], square: [[18, 18], [82, 18], [82, 82], [18, 82]], diamond: [[50, 8], [86, 50], [50, 92], [14, 50]],
  house: [[50, 10], [86, 42], [86, 88], [14, 88], [14, 42]], star: star(5),
  heart: [[50, 30], [62, 14], [80, 14], [90, 30], [86, 50], [50, 88], [14, 50], [10, 30], [20, 14], [38, 14]],
  fish: [[10, 50], [30, 30], [56, 26], [74, 40], [92, 26], [92, 74], [74, 60], [56, 74], [30, 70]],
  boat: [[50, 8], [50, 56], [88, 62], [74, 86], [26, 86], [12, 62], [46, 56], [24, 50]],
  tree: [[50, 6], [76, 36], [62, 36], [84, 62], [56, 62], [56, 92], [44, 92], [44, 62], [16, 62], [38, 36], [24, 36]],
  arrow: [[10, 40], [56, 40], [56, 20], [90, 50], [56, 80], [56, 60], [10, 60]],
};
const dotsLevel = (lvl) => (lvl <= 3 ? 5 : lvl <= 6 ? 9 : 12);

// ---------- الملصقات ----------
const SCENES = {
  sea: ['linear-gradient(#bde0fe 0 55%, #4dabf7 55% 90%, #f1d6a6 90%)', ['🐟', '🐠', '🐙', '🐚', '🦀', '🐬', '⛵']],
  farm: ['linear-gradient(#caf0f8 0 45%, #95d5b2 45%)', ['🐄', '🐑', '🐔', '🐴', '🌾', '🚜', '🏡']],
  sky: ['linear-gradient(#90e0ef, #caf0f8)', ['☁️', '🐦', '✈️', '🎈', '🌈', '☀️', '🪁']],
  garden: ['linear-gradient(#e0f7fa 0 40%, #74c69d 40%)', ['🌷', '🌻', '🦋', '🐝', '🌳', '🐞', '🐌']],
  desert: ['linear-gradient(#ffe8b3 0 50%, #f4c27a 50%)', ['🐫', '🌵', '⛺', '🦎', '☀️', '🌴', '🦂']],
  night: ['linear-gradient(#0b1d51, #3a4f8a)', ['🌙', '⭐', '🦉', '🏠', '🪐', '✨', '☁️']],
};

registerSkill({
  ...D, id: 'art_studio', emoji: '🎨', title: 'مرسمي', std: 'creative-arts',
  bank: (lvl) => [...Object.keys(DRAWINGS).map((k) => ({ id: 'c:' + k, type: 'color', k })), ...DRAW_PROMPTS.map((p) => ({ id: p.id, type: 'draw', p })),
    ...Object.keys(DOTS_SHAPES).filter((k) => DOTS_SHAPES[k].length <= dotsLevel(lvl)).map((k) => ({ id: 'd:' + k, type: 'dots', k })), ...Object.keys(SCENES).map((k) => ({ id: 's:' + k, type: 'stickers', k }))],
  games: [
    { id: 'color', emoji: '🖍️', title: 'لوّني', noWrong: true, async run(api) {
      const [it] = api.items(1, (x) => x.type === 'color');
      const { stage } = api; stage.innerHTML = '';
      const pal = palette(() => {});
      const box = h('div', { class: 'color-box', html: `<svg viewBox="0 0 100 100">${drawingSVG(it.k)}</svg>` });
      box.addEventListener('click', (e) => { const el = e.target.closest('[data-r]'); if (el) { audio.unlock(); el.setAttribute('fill', pal.get()); } });
      stage.append(box, pal.row);
      audio.prompt([ART.color, ART.done]);
      await finish(api, stage);
    } },
    { id: 'draw', emoji: '✏️', title: 'ارسمي', noWrong: true, async run(api) {
      const [it] = api.items(1, (x) => x.type === 'draw');
      const { stage } = api; stage.innerHTML = '';
      let size = 10;
      const pal = palette(() => {}, (s) => (size = s));
      const cv = h('canvas', { class: 'free-canvas' });
      stage.append(cv, pal.row);
      requestAnimationFrame(() => {
        const rc = cv.getBoundingClientRect(); cv.width = rc.width; cv.height = rc.height;
        const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
        let last = null;
        const pt = (e) => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
        const line = (a, b) => { c.strokeStyle = pal.get(); c.lineWidth = pal.get() === '#ffffff' ? size * 2.5 : size; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
        cv.addEventListener('pointerdown', (e) => { audio.unlock(); cv.setPointerCapture(e.pointerId); last = pt(e); line(last, last); });
        cv.addEventListener('pointermove', (e) => { if (!last) return; const p = pt(e); line(last, p); last = p; });
        const up = () => { last = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      });
      audio.prompt([it.p.p, ART.draw, ART.done]);
      await finish(api, stage);
    } },
    { id: 'dots', emoji: '🔢', title: 'صلي النقاط', noWrong: true, async run(api) {
      const [it] = api.items(1, (x) => x.type === 'dots');
      const pts = DOTS_SHAPES[it.k];
      const { stage } = api; stage.innerHTML = '';
      const NS = 'http://www.w3.org/2000/svg';
      const box = h('div', { class: 'dots-box' });
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 100 100');
      const path = document.createElementNS(NS, 'polyline'); path.setAttribute('fill', 'none'); path.setAttribute('stroke', '#ef476f'); path.setAttribute('stroke-width', '2.5'); path.setAttribute('stroke-linejoin', 'round');
      svg.append(path); box.append(svg);
      let next = 0; const drawn = [];
      pts.forEach(([x, y], i) => {
        const d = h('button', { class: 'dot', 'data-i': i, style: { left: x + '%', top: y + '%' } }, toAr(i + 1));
        d.addEventListener('click', async () => {
          audio.unlock();
          if (i !== next) { d.classList.add('nope'); setTimeout(() => d.classList.remove('nope'), 500); return; }
          d.classList.add('on'); drawn.push(`${x},${y}`); next++;
          if (next === pts.length) { drawn.push(drawn[0]); path.setAttribute('fill', '#ffd16688'); await audio.say(ART.shapeIs); }
          path.setAttribute('points', drawn.join(' '));
        });
        box.append(d);
      });
      stage.append(box);
      audio.prompt([ART.dots, ART.done]);
      await finish(api, stage);
    } },
    { id: 'stickers', emoji: '🌟', title: 'الملصقات', noWrong: true, async run(api) {
      const [it] = api.items(1, (x) => x.type === 'stickers');
      const [bg, set] = SCENES[it.k];
      const { stage } = api; stage.innerHTML = '';
      let cur = set[0];
      const scene = h('div', { class: 'sticker-scene', style: { background: bg } });
      const tray = h('div', { class: 'tray' });
      set.forEach((e, i) => { const b = h('button', { class: 'stk' + (i === 0 ? ' sel' : ''), onclick: () => { audio.unlock(); cur = e; tray.querySelectorAll('.stk').forEach((x) => x.classList.toggle('sel', x === b)); } }, e); tray.append(b); });
      tray.append(h('button', { class: 'stk undo', 'aria-label': 'تراجع', onclick: () => scene.lastElementChild && scene.lastElementChild.remove() }, '↩️'));
      scene.addEventListener('click', (e) => {
        audio.unlock();
        const b = scene.getBoundingClientRect();
        scene.append(h('span', { class: 'placed', style: { left: (e.clientX - b.left) + 'px', top: (e.clientY - b.top) + 'px' } }, cur));
      });
      stage.append(scene, tray);
      audio.prompt([ART.stickers, ART.done]);
      await finish(api, stage);
    } },
  ],
});
