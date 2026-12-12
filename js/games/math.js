// مهارات الرياضيات (المرحلة الثانية): ١١ مهارة × ٣ ألعاب على الأقل لكل مهارة
import { registerSkill } from '../engine.js';
import { COUNT, TENS, MA, ORDQ, ORDIS, ADD_STORIES, SUB_STORIES, SHAPES, SHAPE_OBJECTS, DIR, DIR_RELS, DAY, DAY_AFTER, DAY_BEFORE, SEASONS, DAYTIME } from '../speech.js';
import { h, shuffle, sample, rnd, toAr, TEST } from '../ui.js';
import { nOpts, balloons, order, trace } from './kit.js';

const D = { domain: 'CG', area: 'math' };
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const numL = (n, cls = '') => h('span', { class: 'glyph num ' + cls }, toAr(n));
const numSay = (n) => (n <= 20 ? COUNT[n] : TENS[n]);
const OBJ = ['🍎', '⭐', '🐟', '🌸', '🚗', '🎈', '🐤', '🍪', '🦋', '⚽'];
// مجموعة صور مرتّبة في صفوف من خمسة (مثل إطار العشرة)
const objs = (n, e, cls = '') => h('span', { class: 'objs ' + cls + (n > 10 ? ' many' : '') }, ...Array.from({ length: n }, () => h('i', {}, e)));
// خيارات أعداد قريبة من الجواب
function numOpts(ans, lvl, lo = 0, hi = 20, n = nOpts(lvl)) {
  const near = shuffle([ans - 1, ans + 1, ans - 2, ans + 2, ans + 3, ans - 3]).filter((x) => x >= lo && x <= hi && x !== ans);
  const far = shuffle(range(lo, hi).filter((x) => x !== ans && !near.includes(x)));
  return shuffle([ans, ...[...near, ...far].slice(0, n - 1)]);
}
const numChoice = (ans, lvl, lo, hi, n) => numOpts(ans, lvl, lo, hi, n).map((x) => ({ label: numL(x), value: x }));
const maxN = (lvl) => (lvl <= 3 ? 5 : lvl <= 6 ? 10 : 20);

// ===== ١) الأعداد ٠–٢٠: التعرّف والعدّ والتتبّع =====
registerSkill({
  ...D, id: 'math_numbers', emoji: '١٢٣', title: 'الأعداد من ٠ إلى ٢٠', std: 'number-sense',
  bank: (lvl) => range(0, maxN(lvl)).flatMap((n) => ['a', 'b'].map((v) => ({ id: n + v, n }))),
  games: [
    { id: 'hearNum', emoji: '🎧', title: 'اسمعي الرقم', async run(api) {
      for (const it of api.items(5)) await api.choice({ prompt: [MA.hearNum, COUNT[it.n]], hint: [COUNT[it.n]], options: numChoice(it.n, api.level, 0, maxN(api.level)), answer: it.n, after: [COUNT[it.n]] });
    } },
    { id: 'countObj', emoji: '👆', title: 'عُدّي الصور', async run(api) {
      for (const it of api.items(4, (x) => x.n > 0)) {
        const e = rnd(OBJ);
        await api.choice({ stem: objs(it.n, e), prompt: [MA.countObj], options: numChoice(it.n, api.level, 1, maxN(api.level)), answer: it.n, after: [COUNT[it.n]] });
      }
    } },
    { id: 'popNum', emoji: '🎈', title: 'بالونات الأرقام', async run(api) {
      const [it] = api.items(1);
      const d = sample(range(0, maxN(api.level)).filter((x) => x !== it.n), 2 + Math.ceil(api.level / 3)).map(toAr);
      await balloons(api, { prompt: [MA.popNum, COUNT[it.n]], target: toAr(it.n), distract: d, need: api.level < 5 ? 3 : 4, speed: api.level });
    } },
    { id: 'traceNum', emoji: '✍️', title: 'تتبّعي الرقم', async run(api) {
      for (const it of api.items(2, (x) => x.n <= 9)) {
        await trace(api, { prompt: [COUNT[it.n], MA.traceNum], guide: { type: 'glyph', text: toAr(it.n) }, opacity: Math.max(0.2, 0.45 - api.level * 0.02), need: 0.5 + api.level * 0.02 });
      }
    } },
  ],
});

// ===== ٢) العدّ والتسلسل (بالآحاد ثم بالعشرات حتى ١٠٠) =====
const seqItems = [];
for (let s = 1; s <= 17; s++) for (let off = 0; off < 4; off++) seqItems.push({ id: `o${s}:${off}`, step: 1, start: s, off, top: s + 3 });
for (let s = 10; s <= 70; s += 10) for (let off = 0; off < 4; off++) seqItems.push({ id: `t${s}:${off}`, step: 10, start: s, off, top: s + 30 });
const seqVals = (it) => range(0, 3).map((k) => it.start + k * it.step);
registerSkill({
  ...D, id: 'math_tens', emoji: '🔟', title: 'العدّ والتسلسل حتى ١٠٠ بالعشرات', std: 'counting',
  bank: (lvl) => seqItems.filter((it) => (lvl <= 3 ? it.step === 1 && it.top <= 10 : lvl <= 6 ? it.step === 1 : it.step === 10 || it.top > 10)),
  games: [
    { id: 'missing', emoji: '❓', title: 'العدد الناقص', async run(api) {
      for (const it of api.items(4)) {
        const v = seqVals(it), ans = v[it.off];
        const stem = h('div', { class: 'seq' }, ...v.map((x, i) => (i === it.off ? h('span', { class: 'cell q' }, '؟') : h('span', { class: 'cell' }, toAr(x)))));
        const lo = it.step === 10 ? 10 : 0, hi = it.step === 10 ? 100 : 20;
        const opts = it.step === 10 ? shuffle([ans, ...sample(range(1, 10).map((x) => x * 10).filter((x) => x !== ans), nOpts(api.level) - 1)]) : numOpts(ans, api.level, lo, hi);
        await api.choice({ stem, prompt: [...(it.step === 10 ? [MA.countTens] : []), MA.missing], options: opts.map((x) => ({ label: numL(x), value: x })), answer: ans, after: v.map(numSay) });
      }
    } },
    { id: 'next', emoji: '➡️', title: 'ماذا بعد؟', async run(api) {
      for (const it of api.items(4)) {
        const v = seqVals(it), ans = v[3];
        const stem = h('div', { class: 'seq' }, ...v.slice(0, 3).map((x) => h('span', { class: 'cell' }, toAr(x))), h('span', { class: 'cell q' }, '؟'));
        const opts = it.step === 10 ? shuffle([ans, ...sample(range(1, 10).map((x) => x * 10).filter((x) => x !== ans), nOpts(api.level) - 1)]) : numOpts(ans, api.level, 0, 20);
        await api.choice({ stem, prompt: [...(it.step === 10 ? [MA.countTens] : []), ...v.slice(0, 3).map(numSay), MA.patNext], hint: v.slice(0, 3).map(numSay), options: opts.map((x) => ({ label: numL(x), value: x })), answer: ans, after: [numSay(ans)] });
      }
    } },
    { id: 'orderNums', emoji: '🪜', title: 'رتّبي الأعداد', async run(api) {
      for (const it of api.items(2)) {
        const v = seqVals(it);
        await order(api, { prompt: [MA.orderNums], parts: v.map((x) => ({ label: numL(x, 'mid'), say: numSay(x) })) });
      }
    } },
  ],
});

// ===== ٣) المقارنة: أكثر وأقل ويساوي =====
const cmpItems = [];
for (let a = 1; a <= 20; a++) for (let b = 1; b <= 20; b++) if (a !== b) cmpItems.push({ id: `${a}-${b}`, a, b });
const grp = (n, e, lvl) => (lvl >= 7 ? numL(n) : objs(n, e, 'grp'));
registerSkill({
  ...D, id: 'math_compare', emoji: '⚖️', title: 'أكثر وأقل ويساوي', std: 'comparing-numbers',
  bank: (lvl) => cmpItems.filter((it) => Math.max(it.a, it.b) <= maxN(lvl) && (lvl < 4 || Math.abs(it.a - it.b) <= (lvl >= 8 ? 3 : 5))),
  games: [
    { id: 'moreLess', emoji: '🔼', title: 'أيها أكثر؟', async run(api) {
      let k = Math.random() < 0.5 ? 0 : 1;
      for (const it of api.items(4)) {
        const more = k++ % 2 === 0, e = rnd(OBJ);
        const ans = more ? Math.max(it.a, it.b) : Math.min(it.a, it.b);
        const q = api.level >= 7 ? (more ? MA.bigger : MA.smaller) : (more ? MA.more : MA.less);
        await api.choice({ prompt: [q], cls: 'two-groups', options: [it.a, it.b].map((n) => ({ label: grp(n, e, api.level), value: n })), answer: ans,
          after: api.level >= 7 ? [numSay(ans)] : [more ? MA.isMore : MA.isLess] });
      }
    } },
    { id: 'equal', emoji: '🟰', title: 'متساويتان؟', async run(api) {
      for (const it of api.items(4)) {
        const yes = Math.random() < 0.5, e = rnd(OBJ);
        const b = yes ? it.a : it.b;
        await api.choice({ stem: h('div', { class: 'pair' }, objs(it.a, e, 'grp'), objs(b, e, 'grp')), prompt: [MA.equalQ],
          options: [{ label: h('span', { class: 'emoji' }, '👍'), value: true, aria: 'نعم' }, { label: h('span', { class: 'emoji' }, '👎'), value: false, aria: 'لا' }], answer: yes, after: [yes ? MA.eqYes : MA.eqNo] });
      }
    } },
    { id: 'sameAs', emoji: '👯', title: 'المجموعة المساوية', async run(api) {
      for (const it of api.items(3)) {
        const e = rnd(OBJ);
        const others = sample([it.b, ...range(1, maxN(api.level)).filter((x) => x !== it.a && x !== it.b)], nOpts(api.level) - 1);
        await api.choice({ stem: objs(it.a, e), prompt: [MA.sameAs], cls: 'groups', options: shuffle([it.a, ...others]).map((n) => ({ label: objs(n, e, 'grp'), value: n })), answer: it.a, after: [COUNT[it.a]] });
      }
    } },
  ],
});

// ===== ٤) الأعداد الترتيبية =====
const ANIMALS = ['🐶', '🐱', '🐰', '🐻', '🐼', '🦊', '🐸', '🐵', '🐯', '🦁'];
const qLen = (lvl) => (lvl <= 3 ? 3 : lvl <= 6 ? 5 : lvl <= 8 ? 7 : 10);
const queue = (animals, hi = -1) => h('div', { class: 'queue' }, h('span', { class: 'flag' }, '🚩'), ...animals.map((a, i) => h('span', { class: 'qa' + (hi === i ? ' hi' : hi >= 0 ? ' dim' : '') }, a)));
registerSkill({
  ...D, id: 'math_ordinal', emoji: '🥇', title: 'الأول والثاني والثالث… حتى العاشر', std: 'ordinal-numbers',
  bank: (lvl) => range(1, qLen(lvl)).flatMap((pos) => range(0, 3).map((v) => ({ id: `${pos}:${v}`, pos }))),
  games: [
    { id: 'whoIs', emoji: '🚩', title: 'من في هذا المكان؟', async run(api) {
      for (const it of api.items(4)) {
        const q = sample(ANIMALS, qLen(api.level));
        await api.choice({ stem: h('span', { class: 'flag big' }, '🚩'), cls: 'queue-opts', cols: q.length, prompt: [...(api.level <= 3 ? [MA.front] : []), ORDQ[it.pos - 1]], hint: [ORDQ[it.pos - 1]],
          options: q.map((a, i) => ({ label: h('span', { class: 'qa' }, a), value: i + 1 })), answer: it.pos, after: [ORDIS[it.pos - 1]] });
      }
    } },
    { id: 'whichPlace', emoji: '🔢', title: 'في أي مكان؟', async run(api) {
      for (const it of api.items(4)) {
        const q = sample(ANIMALS, Math.max(it.pos, qLen(api.level)));
        const opts = shuffle([it.pos, ...sample(range(1, q.length).filter((x) => x !== it.pos), nOpts(api.level) - 1)]);
        await api.choice({ stem: queue(q, it.pos - 1), prompt: [MA.whichPlace], options: opts.map((p) => ({ label: numL(p), value: p, say: ORDIS[p - 1] })), answer: it.pos, after: [ORDIS[it.pos - 1]] });
      }
    } },
    { id: 'ordTap', emoji: '👆', title: 'بالترتيب', async run(api) {
      const n = Math.min(5, qLen(api.level));
      for (let r = 0; r < 2; r++) {
        api.items(1);
        const q = sample(ANIMALS, n);
        await order(api, { stem: queue(q), prompt: [MA.ordTap], parts: q.map((a, i) => ({ label: h('span', { class: 'qa' }, a), say: ORDIS[i] })) });
      }
    } },
  ],
});

// ===== ٥) الجمع والطرح (ضمن ١٠ ثم ضمن ٢٠)، بالتناوب =====
const asMax = (lvl) => (lvl <= 2 ? 5 : lvl <= 7 ? 10 : 20);
const asItems = [];
for (let a = 0; a <= 20; a++) for (let b = 1; b <= 20; b++) {
  if (a >= 1 && a + b <= 20) asItems.push({ id: `+${a}_${b}`, op: '+', a, b, r: a + b, top: a + b });
  if (b <= a) asItems.push({ id: `-${a}_${b}`, op: '-', a, b, r: a - b, top: a });
}
const opSay = (it) => [COUNT[it.a], it.op === '+' ? MA.plus : MA.minus, COUNT[it.b], MA.howMuch];
// المعادلة تُكتب من اليمين كما في كتب الرياضيات العربية
const equation = (it) => h('div', { class: 'eq' }, h('b', {}, toAr(it.a)), h('i', {}, it.op === '+' ? '+' : '−'), h('b', {}, toAr(it.b)), h('i', {}, '='), h('b', { class: 'q' }, '؟'));
function pictures(it, e) {
  if (it.op === '+') return h('div', { class: 'addpic' }, objs(it.a, e, 'grp'), h('span', { class: 'op' }, '+'), objs(it.b, e, 'grp'));
  const o = objs(it.a, e, 'grp');
  [...o.children].slice(it.a - it.b).forEach((x) => x.classList.add('gone'));
  return h('div', { class: 'addpic' }, o);
}
// أسئلة متناوبة: جمع ثم طرح ثم جمع…
async function alternating(api, n, filter, ask) {
  let op = Math.random() < 0.5 ? '+' : '-';
  for (let i = 0; i < n; i++) {
    const [it] = api.items(1, (x) => x.op === op && (!filter || filter(x, api.level)));
    if (it) await ask(it);
    op = op === '+' ? '-' : '+';
  }
}
function numberLine(it, max) {
  const hops = new Set(range(1, it.b).map((k) => (it.op === '+' ? it.a + k : it.a - k)));
  return h('div', { class: 'numline' + (max > 10 ? ' long' : ''), dir: 'ltr' }, ...range(0, max).map((x) => h('span', { class: 'tick' + (hops.has(x) ? ' hop' : '') + (x === it.a ? ' from' : '') },
    h('span', { class: 'mark' }, x === it.a ? '🐸' : hops.has(x) ? '⌒' : ''), h('span', { class: 'lbl' }, toAr(x)))));
}
// يد مرسومة: عدد الأصابع المرفوعة، وما يُطوى عند الطرح
function hand(up, gone = 0, flip = false) {
  const xs = [20, 34, 48, 62, 80];
  const f = xs.map((x, i) => {
    const raised = i < up, g = raised && i >= up - gone;
    const hgt = i === 4 ? 26 : 42;
    return raised ? `<rect x="${x - 6}" y="${(i === 4 ? 46 : 14)}" width="12" height="${hgt}" rx="6" fill="${g ? '#cfd8dc' : '#f4c7a1'}" stroke="#c48b5c" stroke-width="2"/>${g ? `<path d="M${x - 7} ${i === 4 ? 50 : 20} l14 14 m0 -14 l-14 14" stroke="#ef476f" stroke-width="3"/>` : ''}`
      : `<rect x="${x - 6}" y="48" width="12" height="12" rx="6" fill="#f4c7a1" stroke="#c48b5c" stroke-width="2"/>`;
  }).join('');
  return h('span', { class: 'hand', html: `<svg viewBox="0 0 100 100" width="92" height="92" style="${flip ? 'transform:scaleX(-1)' : ''}"><rect x="12" y="50" width="62" height="40" rx="16" fill="#f4c7a1" stroke="#c48b5c" stroke-width="2"/>${f}</svg>` });
}
const hands = (n, gone = 0) => {
  const a = Math.min(5, n), b = n - a;
  const goneB = Math.min(gone, b), goneA = gone - goneB;
  return h('span', { class: 'hands' }, hand(a, goneA), ...(b > 0 || n > 5 ? [hand(b, goneB, true)] : []));
};
registerSkill({
  ...D, id: 'math_addsub', emoji: '➕', title: 'الجمع والطرح', std: 'operations',
  bank: (lvl) => asItems.filter((it) => it.top <= asMax(lvl) && (lvl < 8 || it.top > 5)),
  games: [
    { id: 'pictures', emoji: '🍎', title: 'احسبي بالصور', async run(api) {
      await alternating(api, 4, null, (it) => api.choice({ stem: h('div', { class: 'col' }, pictures(it, rnd(OBJ)), equation(it)), prompt: [MA.lookCalc, ...opSay(it)], hint: opSay(it),
        options: numChoice(it.r, api.level, 0, asMax(api.level)), answer: it.r, after: [COUNT[it.a], it.op === '+' ? MA.plus : MA.minus, COUNT[it.b], MA.equals, COUNT[it.r]] }));
    } },
    { id: 'story', emoji: '📖', title: 'مسألة قصة', async run(api) {
      await alternating(api, 3, (x) => x.top <= 10, (it) => {
        const s = rnd(it.op === '+' ? ADD_STORIES : SUB_STORIES);
        return api.choice({ stem: h('div', { class: 'col' }, h('span', { class: 'story-bg' }, s.bg), pictures(it, s.emoji)), prompt: [s.p, ...opSay(it)], hint: opSay(it),
          options: numChoice(it.r, api.level, 0, 10), answer: it.r, after: [COUNT[it.a], it.op === '+' ? MA.plus : MA.minus, COUNT[it.b], MA.equals, COUNT[it.r]] });
      });
    } },
    { id: 'numberLine', emoji: '🐸', title: 'خط الأعداد', async run(api) {
      await alternating(api, 4, null, (it) => {
        const max = it.top <= 10 ? 10 : 20;
        return api.choice({ stem: h('div', { class: 'col' }, numberLine(it, max), equation(it)), prompt: [MA.lineHop, ...opSay(it)], hint: opSay(it),
          options: numChoice(it.r, api.level, 0, max), answer: it.r, after: [COUNT[it.r]] });
      });
    } },
    { id: 'fingers', emoji: '🖐️', title: 'بالأصابع', async run(api) {
      await alternating(api, 4, (x) => (x.op === '+' ? x.a <= 5 && x.b <= 5 : x.a <= 10), (it) => {
        const pic = it.op === '+' ? h('div', { class: 'addpic' }, hands(it.a), h('span', { class: 'op' }, '+'), hands(it.b)) : hands(it.a, it.b);
        return api.choice({ stem: h('div', { class: 'col' }, pic, equation(it)), prompt: [MA.fingers, ...opSay(it)], hint: opSay(it),
          options: numChoice(it.r, api.level, 0, 10), answer: it.r, after: [COUNT[it.r]] });
      });
    } },
  ],
});

// ===== ٦) الأشكال المستوية والمجسّمة =====
const SHAPE = Object.fromEntries(SHAPES.map((s) => [s.id, s]));
const COLORS = ['#ef476f', '#118ab2', '#06d6a0', '#ffb703', '#8338ec', '#fb8500'];
function starPts(cx, cy, R, r) { return range(0, 9).map((i) => { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`; }).join(' '); }
export function shapeSVG(id, c = '#118ab2', size = 64) {
  const s = 'stroke="#33333355" stroke-width="2"';
  const body = {
    circle: `<circle cx="50" cy="50" r="40" fill="${c}" ${s}/>`,
    square: `<rect x="14" y="14" width="72" height="72" rx="3" fill="${c}" ${s}/>`,
    triangle: `<polygon points="50,10 92,86 8,86" fill="${c}" ${s}/>`,
    rect: `<rect x="6" y="28" width="88" height="44" rx="3" fill="${c}" ${s}/>`,
    oval: `<ellipse cx="50" cy="50" rx="44" ry="28" fill="${c}" ${s}/>`,
    star: `<polygon points="${starPts(50, 53, 44, 19)}" fill="${c}" ${s}/>`,
    heart: `<path d="M50 88 C12 60 6 34 22 22 C34 13 46 20 50 30 C54 20 66 13 78 22 C94 34 88 60 50 88Z" fill="${c}" ${s}/>`,
    rhombus: `<polygon points="50,6 86,50 50,94 14,50" fill="${c}" ${s}/>`,
    sphere: `<circle cx="50" cy="50" r="40" fill="${c}" ${s}/><ellipse cx="50" cy="50" rx="40" ry="11" fill="none" stroke="#00000030" stroke-width="2"/><ellipse cx="36" cy="34" rx="11" ry="7" fill="#ffffff80"/>`,
    cube: `<polygon points="18,34 62,34 62,86 18,86" fill="${c}" ${s}/><polygon points="18,34 36,16 80,16 62,34" fill="${c}" ${s}/><polygon points="18,34 36,16 80,16 62,34" fill="#ffffff55"/><polygon points="62,34 80,16 80,68 62,86" fill="${c}" ${s}/><polygon points="62,34 80,16 80,68 62,86" fill="#00000030"/>`,
    cylinder: `<path d="M20 24 L20 78 A30 10 0 0 0 80 78 L80 24" fill="${c}" ${s}/><path d="M20 78 A30 10 0 0 0 80 78" fill="none" stroke="#00000030" stroke-width="2"/><ellipse cx="50" cy="24" rx="30" ry="10" fill="${c}" ${s}/><ellipse cx="50" cy="24" rx="30" ry="10" fill="#ffffff55"/>`,
    cone: `<path d="M50 8 L82 80 A32 10 0 0 1 18 80 Z" fill="${c}" ${s}/><path d="M18 80 A32 10 0 0 0 82 80" fill="none" stroke="#00000030" stroke-width="2"/>`,
    pyramid: `<polygon points="50,8 14,80 58,92" fill="${c}" ${s}/><polygon points="50,8 58,92 88,74" fill="${c}" ${s}/><polygon points="50,8 58,92 88,74" fill="#00000030"/>`,
  }[id];
  return h('span', { class: 'shape', html: `<svg viewBox="0 0 100 100" width="${size}" height="${size}">${body}</svg>` });
}
const shapeItems = [...SHAPES.flatMap((s) => range(0, 2).map((v) => ({ id: `${s.id}:${v}`, type: 'shape', shape: s.id, kind: s.kind, min: s.min }))),
  ...SHAPE_OBJECTS.map(([e, sh]) => ({ id: 'o:' + e, type: 'obj', emoji: e, shape: sh, kind: SHAPE[sh].kind, min: SHAPE[sh].min }))];
function shapeDistract(it, lvl, n) {
  const pool = SHAPES.filter((s) => s.min <= Math.max(lvl, 1) && s.id !== it.shape);
  const same = shuffle(pool.filter((s) => s.kind === it.kind)), other = shuffle(pool.filter((s) => s.kind !== it.kind));
  return [...same, ...other].slice(0, n).map((s) => s.id);
}
registerSkill({
  ...D, id: 'math_shapes', emoji: '🔺', title: 'الأشكال المستوية والمجسّمة', std: 'geometry',
  bank: (lvl) => shapeItems.filter((it) => it.min <= lvl),
  games: [
    { id: 'hearShape', emoji: '🎧', title: 'أين الشكل؟', async run(api) {
      for (const it of api.items(5, (x) => x.type === 'shape')) {
        const opts = shuffle([it.shape, ...shapeDistract(it, api.level, nOpts(api.level) - 1)]);
        await api.choice({ prompt: [SHAPE[it.shape].where], hint: [SHAPE[it.shape].where], options: opts.map((id) => ({ label: shapeSVG(id, rnd(COLORS)), value: id })), answer: it.shape, after: [SHAPE[it.shape].is] });
      }
    } },
    { id: 'objShape', emoji: '🍕', title: 'شكل الأشياء', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'obj')) {
        const opts = shuffle([it.shape, ...shapeDistract(it, api.level, nOpts(api.level) - 1)]);
        await api.choice({ stem: h('span', { class: 'emoji huge' }, it.emoji), prompt: [MA.shapeOf], options: opts.map((id) => ({ label: shapeSVG(id, '#9aa5b1'), value: id })), answer: it.shape, after: [SHAPE[it.shape].is] });
      }
    } },
    { id: 'popShape', emoji: '🎈', title: 'بالونات الأشكال', async run(api) {
      const [it] = api.items(1, (x) => x.type === 'shape');
      await balloons(api, { prompt: [MA.popShape, SHAPE[it.shape].is], target: it.shape, distract: shapeDistract(it, api.level, 2 + Math.ceil(api.level / 4)), need: api.level < 5 ? 3 : 4, speed: api.level, display: (id) => shapeSVG(id, '#ffffff', 52) });
    } },
  ],
});

// ===== ٧) الأنماط =====
const PAT_SETS = [['🔴', '🔵', '🟡'], ['🍎', '🍌', '🍇'], ['⭐', '🌙', '☀️'], ['🐱', '🐶', '🐰'], ['🟥', '🔺', '🟢'], ['🌸', '🍃', '🌼'], ['🚗', '🚌', '🚲'], ['❤️', '💙', '💚']];
const PAT_TYPES = { AB: [0, 1], AAB: [0, 0, 1], ABB: [0, 1, 1], ABC: [0, 1, 2], AABB: [0, 0, 1, 1] };
const patItems = Object.keys(PAT_TYPES).flatMap((t) => PAT_SETS.map((_, s) => ({ id: `${t}:${s}`, t, s })));
const patTypes = (lvl) => (lvl <= 3 ? ['AB'] : lvl <= 6 ? ['AB', 'AAB', 'ABB'] : ['AAB', 'ABB', 'ABC', 'AABB']);
const seqOf = (it, n) => { const u = PAT_TYPES[it.t], set = PAT_SETS[it.s]; return range(0, n - 1).map((i) => set[u[i % u.length]]); };
const tok = (e) => h('span', { class: 'tok' }, e);
registerSkill({
  ...D, id: 'math_patterns', emoji: '🔁', title: 'الأنماط', std: 'patterns',
  bank: (lvl) => patItems.filter((it) => patTypes(lvl).includes(it.t)),
  games: [
    { id: 'next', emoji: '➡️', title: 'ماذا بعد؟', async run(api) {
      for (const it of api.items(4)) {
        const u = PAT_TYPES[it.t].length, L = u * 2 + Math.floor(Math.random() * u);
        const seq = seqOf(it, L + 1), ans = seq[L];
        const opts = shuffle([...new Set(seqOf(it, u))].concat(api.level >= 5 ? PAT_SETS[it.s].filter((e) => !seq.includes(e)) : []));
        await api.choice({ stem: h('div', { class: 'pattern' }, ...seq.slice(0, L).map(tok), h('span', { class: 'tok q' }, '؟')), prompt: [MA.patNext], options: opts.map((e) => ({ label: h('span', { class: 'emoji' }, e), value: e })), answer: ans });
      }
    } },
    { id: 'missing', emoji: '🧩', title: 'الناقص', async run(api) {
      for (const it of api.items(4)) {
        const u = PAT_TYPES[it.t].length, seq = seqOf(it, Math.min(9, u * 3)), i = 1 + Math.floor(Math.random() * (seq.length - 1));
        const ans = seq[i];
        const opts = [...new Set(seqOf(it, u))].concat(api.level >= 5 ? PAT_SETS[it.s].filter((e) => !seq.includes(e)) : []);
        await api.choice({ stem: h('div', { class: 'pattern' }, ...seq.map((e, k) => (k === i ? h('span', { class: 'tok q' }, '؟') : tok(e)))), prompt: [MA.patMissing], options: shuffle([...new Set(opts)]).map((e) => ({ label: h('span', { class: 'emoji' }, e), value: e })), answer: ans });
      }
    } },
    { id: 'build', emoji: '🧱', title: 'أكملي النمط', async run(api) {
      for (const it of api.items(2)) {
        const u = PAT_TYPES[it.t].length, seq = seqOf(it, u * 3);
        const shown = seq.slice(0, u * 2), parts = seq.slice(u * 2).map((e) => ({ label: h('span', { class: 'emoji' }, e), key: e }));
        const extra = PAT_SETS[it.s].filter((e) => !seq.includes(e)).map((e) => ({ label: h('span', { class: 'emoji' }, e), key: e }));
        await order(api, { stem: h('div', { class: 'pattern' }, ...shown.map(tok)), prompt: [MA.patBuild], parts, extra });
      }
    } },
  ],
});

// ===== ٨) القياس: أطول/أقصر، أثقل/أخف، الترتيب بالطول =====
const BARC = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#8338ec'];
const bar = (len, c) => h('span', { class: 'bar' }, h('i', { style: { width: len + '%', background: c } }));
const WEIGHTS = [['🐘', '🐭'], ['🍉', '🍒'], ['🚗', '🚲'], ['🪨', '🪶'], ['📚', '📄'], ['🎃', '🍓'], ['🐄', '🐔'], ['🛋️', '🧸'], ['🏠', '⚽'], ['🐻', '🐝'], ['🍍', '🥜'], ['🧳', '🎈']];
const measItems = [
  ...['longer', 'shorter'].flatMap((q) => range(0, 9).map((v) => ({ id: `len:${q}:${v}`, type: 'len', q }))),
  ...WEIGHTS.flatMap(([hv, lt], i) => ['heavier', 'lighter'].map((q) => ({ id: `w:${q}:${i}`, type: 'w', q, hv, lt }))),
  ...range(0, 5).map((v) => ({ id: `ord:${v}`, type: 'ord' })),
];
// أطوال مختلفة بفرق يصغر مع المستوى
function lengths(n, lvl) {
  const gap = Math.max(8, 26 - lvl * 2);
  for (;;) { const ls = range(0, n - 1).map(() => 25 + Math.floor(Math.random() * 70)).sort((a, b) => a - b); if (ls.every((x, i) => !i || x - ls[i - 1] >= gap)) return shuffle(ls); }
}
function scale(hv, lt, hint) {
  // الكفّة الأثقل تنزل (اليمين أو اليسار عشوائياً)
  const heavyRight = Math.random() < 0.5;
  const [r, l] = heavyRight ? [hv, lt] : [lt, hv];
  return h('div', { class: 'scale' + (hint ? (heavyRight ? ' tilt-r' : ' tilt-l') : '') }, h('div', { class: 'beam' }, h('span', { class: 'pan pr' }, r), h('span', { class: 'pan pl' }, l)), h('div', { class: 'post' }));
}
registerSkill({
  ...D, id: 'math_measure', emoji: '📏', title: 'القياس: الطول والوزن', std: 'measurement',
  bank: () => measItems,
  games: [
    { id: 'length', emoji: '📏', title: 'أطول أم أقصر؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'len')) {
        const n = api.level <= 3 ? 2 : 3, ls = lengths(n, api.level), cs = sample(BARC, n);
        const ans = it.q === 'longer' ? Math.max(...ls) : Math.min(...ls);
        await api.choice({ prompt: [it.q === 'longer' ? MA.longer : MA.shorter], cls: 'bars', cols: 1, options: ls.map((l, i) => ({ label: bar(l, cs[i]), value: l })), answer: ans });
      }
    } },
    { id: 'weight', emoji: '⚖️', title: 'أثقل أم أخف؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'w')) {
        await api.choice({ stem: scale(it.hv, it.lt, api.level <= 5), prompt: [it.q === 'heavier' ? MA.heavier : MA.lighter],
          options: shuffle([it.hv, it.lt]).map((e) => ({ label: h('span', { class: 'emoji' }, e), value: e })), answer: it.q === 'heavier' ? it.hv : it.lt });
      }
    } },
    { id: 'orderLen', emoji: '🪜', title: 'رتّبي بالطول', async run(api) {
      for (const it of api.items(2, (x) => x.type === 'ord')) {
        void it;
        const n = api.level <= 3 ? 3 : api.level <= 7 ? 4 : 5;
        const ls = lengths(n, Math.min(api.level, 6)).sort((a, b) => a - b), cs = sample(BARC, n);
        await order(api, { prompt: [MA.orderLen], parts: ls.map((l, i) => ({ label: bar(l, cs[i]), cls: 'bar-tile' })) });
      }
    } },
  ],
});

// ===== ٩) التصنيف =====
const GROUPS = {
  fruit: ['🍎', '🍌', '🍇', '🍊', '🍓', '🍉', '🍐', '🍒'], animal: ['🐱', '🐶', '🐮', '🐴', '🐑', '🐫', '🐰', '🐔'],
  vehicle: ['🚗', '🚌', '🚲', '✈️', '🚂', '🚢', '🚕', '🚜'], clothes: ['👕', '👖', '👗', '🧢', '🧦', '👟', '🧥', '🧤'], school: ['✏️', '📏', '✂️', '🖍️', '📚', '🎒'],
};
const COLOR_GROUPS = { '#e63946': ['🍎', '🍓', '🍒', '🚒', '🌹', '🍅'], '#facc15': ['🍌', '🌻', '🧀', '🐤', '🍋', '🌽'], '#16a34a': ['🥦', '🥒', '🐸', '🍀', '🌲', '🥝'], '#1d4ed8': ['🐳', '🫐', '💎', '👖', '🧢', '🌊'], '#f97316': ['🍊', '🥕', '🎃', '🏀', '🦊', '🧡'] };
const GK = Object.keys(GROUPS), CK = Object.keys(COLOR_GROUPS);
const clsItems = [
  ...GK.flatMap((g) => range(0, 5).map((v) => ({ id: `odd:${g}:${v}`, type: 'odd', g }))),
  ...GK.flatMap((g) => GROUPS[g].map((e) => ({ id: 'bk:' + e, type: 'basket', g, e }))),
  ...CK.flatMap((c) => COLOR_GROUPS[c].map((e) => ({ id: 'col:' + e, type: 'color', c, e }))),
];
registerSkill({
  ...D, id: 'math_classify', emoji: '🧺', title: 'التصنيف', std: 'classification',
  bank: () => clsItems,
  games: [
    { id: 'odd', emoji: '🙈', title: 'المختلف', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'odd')) {
        const n = api.level <= 3 ? 3 : 4;
        const odd = rnd(GROUPS[rnd(GK.filter((g) => g !== it.g))]);
        const opts = shuffle([...sample(GROUPS[it.g], n - 1), odd]);
        await api.choice({ prompt: [MA.odd], options: opts.map((e) => ({ label: h('span', { class: 'emoji' }, e), value: e })), answer: odd });
      }
    } },
    { id: 'basket', emoji: '🧺', title: 'في أي سلة؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'basket')) {
        const gs = shuffle([it.g, ...sample(GK.filter((g) => g !== it.g), api.level <= 5 ? 1 : 2)]);
        await api.choice({ stem: h('span', { class: 'emoji huge' }, it.e), prompt: [MA.basket],
          options: gs.map((g) => ({ label: h('span', { class: 'basket' }, h('span', { class: 'emoji' }, '🧺'), h('span', { class: 'rep' }, ...sample(GROUPS[g].filter((e) => e !== it.e), 2))), value: g })), answer: it.g });
      }
    } },
    { id: 'sameColor', emoji: '🎨', title: 'نفس اللون', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'color')) {
        const others = sample(CK.filter((c) => c !== it.c), nOpts(api.level) - 1).map((c) => rnd(COLOR_GROUPS[c]));
        await api.choice({ stem: h('span', { class: 'swatch', style: { background: it.c } }), prompt: [MA.sameColor], options: shuffle([it.e, ...others]).map((e) => ({ label: h('span', { class: 'emoji' }, e), value: e })), answer: it.e });
      }
    } },
  ],
});

// ===== ١٠) الاتجاهات والمواقع =====
// العبارات التي تصدق معاً في المشهد نفسه لا تُجمع في سؤال واحد (مثل «بجانب» مع «يمين»)
const CONFLICT = { outside: ['above', 'front', 'behind', 'right', 'left', 'beside', 'between'], beside: ['right', 'left', 'outside', 'between'], right: ['beside', 'outside', 'between'], left: ['beside', 'outside', 'between'],
  above: ['outside'], front: ['outside'], behind: ['outside'], between: ['outside', 'beside', 'right', 'left'] };
const clash = (a, b) => a === b || (CONFLICT[a] || []).includes(b) || (CONFLICT[b] || []).includes(a);
const dirLevel = (lvl) => (lvl <= 3 ? ['above', 'below', 'inside', 'outside'] : lvl <= 6 ? ['above', 'below', 'inside', 'outside', 'front', 'behind', 'near', 'far'] : DIR_RELS);
const BOX = '<svg viewBox="0 0 80 64" width="80" height="64"><polygon points="4,14 16,2 76,2 64,14" fill="#8d6e4a"/><rect x="4" y="14" width="60" height="48" fill="#c89f6d" stroke="#8d6e4a" stroke-width="2"/><polygon points="64,14 76,2 76,50 64,62" fill="#a9825a"/></svg>';
const OPENBOX_BACK = '<svg viewBox="0 0 80 64" width="80" height="64"><polygon points="4,14 16,2 76,2 64,14" fill="#5d4037"/></svg>';
const OPENBOX_FRONT = '<svg viewBox="0 0 80 64" width="80" height="64"><rect x="4" y="30" width="60" height="32" fill="#c89f6d" stroke="#8d6e4a" stroke-width="2"/><polygon points="64,30 76,18 76,50 64,62" fill="#a9825a"/></svg>';
const TABLE = '<svg viewBox="0 0 140 80" width="140" height="80"><rect x="4" y="4" width="132" height="12" rx="4" fill="#8d6e4a"/><rect x="14" y="16" width="10" height="62" fill="#a9825a"/><rect x="116" y="16" width="10" height="62" fill="#a9825a"/></svg>';
function scene(subj, rel, mini = false) {
  const el = (html, x, y, z = 1, size) => h('span', { class: 'sc', style: { left: `calc(50% + ${x}px)`, bottom: y + 'px', zIndex: z, fontSize: size ? size + 'px' : null }, html });
  const S = (x, y, z = 2, size = 38) => el(subj, x, y, z, size);
  const parts = [];
  const box = (x = 0) => el(BOX, x, 8);
  switch (rel) {
    case 'above': parts.push(box(), S(-4, 66)); break;
    case 'below': parts.push(el(TABLE, 0, 8), S(0, 10)); break;
    case 'inside': parts.push(el(OPENBOX_BACK, 0, 8, 1), S(-6, 30, 2, 32), el(OPENBOX_FRONT, 0, 8, 3)); break;
    case 'outside': parts.push(el(OPENBOX_BACK, -50, 8, 1), el(OPENBOX_FRONT, -50, 8, 3), S(70, 10)); break;
    case 'front': parts.push(box(), S(-8, 2, 3, 46)); break;
    case 'behind': parts.push(S(14, 40, 0, 32), box()); break;
    case 'right': parts.push(box(-20), S(54, 10)); break;
    case 'left': parts.push(box(20), S(-58, 10)); break;
    case 'beside': parts.push(...(Math.random() < 0.5 ? [box(-20), S(54, 10)] : [box(20), S(-58, 10)])); break;
    case 'between': parts.push(box(-74), box(74), S(0, 10)); break;
    case 'near': parts.push(el('<span style="font-size:64px">🏠</span>', -70, 4), S(-14, 8)); break;
    case 'far': parts.push(el('<span style="font-size:64px">🏠</span>', -90, 4), S(100, 30, 2, 26)); break;
  }
  return h('div', { class: 'scene' + (mini ? ' mini' : ''), 'data-rel': TEST ? rel : null }, h('span', { class: 'ground' }), ...parts);
}
const dirItems = DIR.flatMap((s) => DIR_RELS.map((rel) => ({ id: `${s.id}:${rel}`, s, rel })));
const otherRels = (rel, lvl, n) => shuffle(dirLevel(lvl).filter((r) => !clash(rel, r))).slice(0, n);
const DOTS = ['🟢', '🟡', '🔵', '🟣'];
registerSkill({
  ...D, id: 'math_directions', emoji: '🧭', title: 'الاتجاهات والمواقع', std: 'spatial-sense',
  bank: (lvl) => dirItems.filter((it) => dirLevel(lvl).includes(it.rel)),
  games: [
    { id: 'pickScene', emoji: '🖼️', title: 'أي صورة؟', async run(api) {
      for (const it of api.items(4)) {
        const rels = shuffle([it.rel, ...otherRels(it.rel, api.level, Math.min(nOpts(api.level), 3) - 1)]);
        await api.choice({ prompt: [MA.pickScene, it.s.p[it.rel]], hint: [it.s.p[it.rel]], cls: 'scenes', cols: 1, options: rels.map((r) => ({ label: scene(it.s.emoji, r, true), value: r })), answer: it.rel });
      }
    } },
    { id: 'trueFalse', emoji: '👍', title: 'صح أم لا؟', async run(api) {
      for (const it of api.items(4)) {
        const yes = Math.random() < 0.5;
        const said = yes ? it.rel : otherRels(it.rel, api.level, 1)[0];
        await api.choice({ stem: scene(it.s.emoji, it.rel), prompt: [it.s.p[said], MA.trueQ], hint: [it.s.p[said]],
          options: [{ label: h('span', { class: 'emoji' }, '👍'), value: true, aria: 'نعم' }, { label: h('span', { class: 'emoji' }, '👎'), value: false, aria: 'لا' }], answer: yes, after: [it.s.p[it.rel]] });
      }
    } },
    { id: 'whereIs', emoji: '👂', title: 'أين هو؟', async run(api) {
      for (const it of api.items(3)) {
        const rels = shuffle([it.rel, ...otherRels(it.rel, api.level, Math.min(nOpts(api.level), 3) - 1)]);
        await api.choice({ stem: scene(it.s.emoji, it.rel), prompt: [MA.whereIs], options: rels.map((r, i) => ({ label: h('span', { class: 'emoji' }, DOTS[i]), value: r, say: it.s.p[r] })), answer: it.rel, after: [it.s.p[it.rel]] });
      }
    } },
  ],
});

// ===== ١١) الوقت: أيام الأسبوع، والفصول، والصباح والمساء =====
const timeItems = [
  ...range(0, 6).flatMap((d) => ['after', 'before'].map((q) => ({ id: `day:${q}:${d}`, type: 'day', q, d }))),
  ...SEASONS.flatMap((s) => s.scenes.map((e) => ({ id: `sea:${e}`, type: 'season', s: s.id, e }))),
  ...DAYTIME.map(([e, t]) => ({ id: `dt:${e}`, type: 'daytime', e, t })),
];
const SEA = Object.fromEntries(SEASONS.map((s) => [s.id, s]));
registerSkill({
  ...D, id: 'math_time', emoji: '🗓️', title: 'الأيام والفصول والصباح والمساء', std: 'time',
  bank: () => timeItems,
  games: [
    { id: 'days', emoji: '🗓️', title: 'قبل وبعد', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'day')) {
        const ans = (it.d + (it.q === 'after' ? 1 : 6)) % 7;
        const opts = shuffle([ans, ...sample(range(0, 6).filter((x) => x !== ans && x !== it.d), Math.min(3, nOpts(api.level)) - 1)]);
        // شريط الأسبوع: الأحد في اليمين، واليوم المذكور مضاء، ومكان الجواب «؟»
        const week = h('div', { class: 'week' }, ...range(0, 6).map((d) => h('span', { class: 'wd' + (d === it.d ? ' on' : d === ans ? ' q' : '') }, d === ans ? '؟' : d === it.d ? '⭐' : '')));
        await api.choice({ stem: week, prompt: [(it.q === 'after' ? DAY_AFTER : DAY_BEFORE)[it.d], MA.hearPick], hint: [(it.q === 'after' ? DAY_AFTER : DAY_BEFORE)[it.d]],
          options: opts.map((d, i) => ({ label: h('span', { class: 'emoji' }, DOTS[i]), value: d, say: DAY[d] })), answer: ans, after: [DAY[ans]] });
      }
    } },
    { id: 'season', emoji: '🌦️', title: 'أي فصل؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'season')) {
        const opts = shuffle([it.s, ...sample(Object.keys(SEA).filter((s) => s !== it.s), Math.min(4, nOpts(api.level)) - 1)]);
        await api.choice({ stem: h('span', { class: 'emoji huge' }, it.e), prompt: [MA.season], options: opts.map((s) => ({ label: h('span', { class: 'emoji' }, SEA[s].emoji), value: s, aria: s })), answer: it.s, after: [SEA[it.s].p] });
      }
    } },
    { id: 'daytime', emoji: '🌗', title: 'صباح أم مساء؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'daytime')) {
        await api.choice({ stem: h('span', { class: 'emoji huge' }, it.e), prompt: [MA.when], options: [{ label: h('span', { class: 'emoji' }, '🌞'), value: 'morning', aria: 'صباح' }, { label: h('span', { class: 'emoji' }, '🌙'), value: 'evening', aria: 'مساء' }],
          answer: it.t, after: [it.t === 'morning' ? MA.morning : MA.evening] });
      }
    } },
  ],
});
