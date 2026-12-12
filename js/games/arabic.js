// مهارات العربي (٧ مهارات × ٣ ألعاب على الأقل لكل مهارة)
import { registerSkill } from '../engine.js';
import { LETTERS, LETTER, LOOKALIKE, SOUNDALIKE, WORDS, WORD, RHYMES, HARAKAT, SUKUN, syllable, letterForms, formOf, firstLetter, lastLetter } from '../data/arabic.js';
import { AR, syl, NUM } from '../speech.js';
import { h, shuffle, sample, rnd } from '../ui.js';
import { nOpts, balloons, memory, order, trace } from './kit.js';
import * as audio from '../audio.js';

const ALL = LETTERS.map((l) => l.ch);
const D = { domain: 'LL', area: 'arabic' };
function lookalikes(ch) { return (LOOKALIKE.find((g) => g.includes(ch)) || []).filter((c) => c !== ch); }
function soundalikes(ch) { return (SOUNDALIKE.find((g) => g.includes(ch)) || []).filter((c) => c !== ch); }
// مشتّتات حروف: تتشابه شكلاً في المستويات العليا
export function letterDistractors(ch, lvl, n, pool = ALL) {
  const out = [];
  if (lvl >= 6) out.push(...shuffle(lookalikes(ch).filter((c) => pool.includes(c))));
  out.push(...shuffle(pool.filter((c) => c !== ch && !out.includes(c))));
  return out.slice(0, n);
}
const big = (t, cls = '') => h('span', { class: 'glyph ' + cls }, t);
const pic = (w, withWord = true) => h('span', { class: 'pic' }, h('span', { class: 'emoji' }, w.emoji), withWord ? h('span', { class: 'word' }, w.word) : null);
const wordOnly = (w) => h('span', { class: 'pic' }, h('span', { class: 'emoji' }, w.emoji));

// ===== ١) أسماء الحروف وأشكالها =====
const FORMS = ['isolated', 'first', 'middle', 'last'];
registerSkill({
  ...D, id: 'ar_letters', emoji: 'أ', title: 'أسماء الحروف وأصواتها', std: 'alphabet-knowledge',
  bank: (lvl) => LETTERS.flatMap((l) => FORMS.map((f) => ({ id: l.ch + ':' + f, ch: l.ch, form: f, letters: [l.ch] })))
    .filter((it) => (lvl <= 3 ? it.form === 'isolated' : lvl <= 6 ? ['isolated', 'first'].includes(it.form) : true)),
  games: [
    { id: 'hear', emoji: '🎧', title: 'اسمعي واختاري', async run(api) {
      for (const it of api.items(5)) {
        const opts = shuffle([it.ch, ...letterDistractors(it.ch, api.level, nOpts(api.level) - 1)]);
        await api.choice({ prompt: [AR.hearPick, AR.whereLetter[it.ch]], hint: [AR.whereLetter[it.ch]],
          options: opts.map((c) => ({ label: big(formOf(c, it.form)), value: c })), answer: it.ch, after: [AR.letterIs[it.ch]] });
      }
    } },
    { id: 'balloons', emoji: '🎈', title: 'فرقعة البالونات', async run(api) {
      const [it] = api.items(1);
      const d = letterDistractors(it.ch, api.level, 2 + Math.ceil(api.level / 3));
      await balloons(api, { prompt: [AR.popLetter[it.ch]], target: it.ch, distract: d, need: api.level < 5 ? 3 : 4, speed: api.level,
        display: (c) => formOf(c, api.level >= 7 ? rnd(FORMS) : it.form) });
    } },
    { id: 'memory', emoji: '🃏', title: 'بطاقات الذاكرة', async run(api) {
      const its = api.items(api.level <= 3 ? 3 : 4);
      const uniq = [...new Map(its.map((i) => [i.ch, i])).values()];
      await memory(api, { prompt: [AR.memory], pairs: uniq.map((it) => ({ key: it.ch, a: big(it.ch), b: big(formOf(it.ch, api.level <= 3 ? 'isolated' : (it.form === 'isolated' ? 'first' : it.form))), onMatch: [AR.letterIs[it.ch]] })) });
    } },
  ],
});

// ===== ٢) موضع الحرف وشكله في الكلمة =====
const formItems = WORDS.flatMap((w) => {
  const f = letterForms(w.word);
  return f.map((x, i) => ({ x, i })).filter(({ x }) => LETTER[x.ch] && f.filter((y) => y.ch === x.ch).length === 1)
    .map(({ x, i }) => ({ id: w.id + ':' + i, w, ch: x.ch, pos: x.pos, len: f.length, letters: [x.ch] }));
});
const TRAIN = { first: '⬜⬜🟨', middle: '⬜🟨⬜', last: '🟨⬜⬜' };
function wordStrip(w, hiCh) {
  return h('span', { class: 'strip' }, ...letterForms(w.word).map((f) => h('span', { class: 'lt' + (hiCh && f.ch === hiCh ? ' hi' : '') }, f.display)));
}
registerSkill({
  ...D, id: 'ar_forms', emoji: 'بـ', title: 'شكل الحرف في أول الكلمة ووسطها وآخرها', std: 'alphabet-knowledge',
  bank: (lvl) => formItems.filter((it) => (lvl <= 3 ? it.len <= 4 : lvl <= 6 ? it.len <= 5 : true)),
  games: [
    { id: 'where', emoji: '📍', title: 'أين الحرف؟', async run(api) {
      for (const it of api.items(5)) {
        const stem = h('div', { class: 'col' }, wordOnly(it.w), h('span', { class: 'word-big' }, api.level <= 5 ? wordStrip(it.w, it.ch) : it.w.word), big(it.ch, 'small'));
        await api.choice({ stem, prompt: [AR.word[it.w.id], AR.letterIs[it.ch], AR.whereInWord], hint: [AR.letterIs[it.ch]],
          options: ['first', 'middle', 'last'].map((p) => ({ label: h('span', { class: 'train' }, TRAIN[p]), value: p, aria: p })), answer: it.pos, after: [AR.pos[it.pos]] });
      }
    } },
    { id: 'form', emoji: '🪞', title: 'طابقي الشكل', async run(api) {
      for (const it of api.items(5)) {
        const opts = shuffle([it.ch, ...letterDistractors(it.ch, api.level, nOpts(api.level) - 1)]);
        await api.choice({ stem: big(it.ch), prompt: [AR.letterIs[it.ch], AR.pickForm[it.pos]], hint: [AR.pickForm[it.pos]],
          options: opts.map((c) => ({ label: big(formOf(c, it.pos)), value: c })), answer: it.ch, after: [AR.letterIs[it.ch]] });
      }
    } },
    { id: 'find', emoji: '🔍', title: 'صيد الحرف', async run(api) {
      for (const it of api.items(4)) {
        const f = letterForms(it.w.word);
        await api.choice({ stem: wordOnly(it.w), cls: 'letters-row', prompt: [AR.word[it.w.id], AR.findInWord, AR.whereLetter[it.ch]], hint: [AR.whereLetter[it.ch]],
          options: f.map((x, i) => ({ label: big(x.display, 'mid'), value: x.ch === it.ch ? it.ch : 'i' + i })), answer: it.ch, after: [AR.letterIs[it.ch]] });
      }
    } },
  ],
});

// ===== ٣) الحركات، ثم السكون والمدود، ثم التنوين =====
const H3 = Object.keys(HARAKAT);
const harakaItems = [];
for (const l of LETTERS) for (const hk of H3) for (const kind of ['short', 'madd', 'tanwin']) harakaItems.push({ id: kind + ':' + l.ch + hk, ch: l.ch, h: hk, kind, text: syllable(l.ch, hk, kind), letters: [l.ch] });
for (const s of SUKUN) harakaItems.push({ id: 'sukun:' + s, kind: 'sukun', text: s, ch: s[0] === 'أ' || s[0] === 'إ' ? 'ا' : s[0], letters: [] });
function harakaKinds(lvl) { return lvl <= 3 ? ['short'] : lvl === 4 ? ['sukun', 'short'] : lvl <= 7 ? ['madd', 'short'] : ['tanwin', 'madd']; }
function sylDistractors(it, lvl, n) {
  const same = H3.filter((x) => x !== it.h).map((x) => syllable(it.ch, x, it.kind === 'sukun' ? 'short' : it.kind));
  if (it.kind === 'sukun') return sample(SUKUN.filter((s) => s !== it.text), n);
  if (lvl === 1 || lvl === 5 || lvl === 8) {
    const contrast = it.kind === 'madd' ? [syllable(it.ch, it.h, 'short')] : it.kind === 'tanwin' ? [syllable(it.ch, it.h, 'short'), syllable(it.ch, it.h, 'madd')] : [];
    return shuffle([...same, ...contrast]).slice(0, n);
  }
  const others = (lvl >= 7 ? soundalikes(it.ch) : []).concat(shuffle(ALL.filter((c) => c !== it.ch)));
  const out = [rnd(same)];
  for (const c of others) { if (out.length >= n) break; const t = syllable(c, rnd(H3), it.kind); if (!out.includes(t) && t !== it.text) out.push(t); }
  return out.slice(0, n);
}
registerSkill({
  ...D, id: 'ar_harakat', emoji: 'بَ', title: 'الحركات والسكون والمدود والتنوين', std: 'phonological-awareness',
  bank: (lvl) => harakaItems.filter((it) => harakaKinds(lvl).includes(it.kind)),
  games: [
    { id: 'hearSyl', emoji: '🎧', title: 'اسمعي المقطع', async run(api) {
      for (const it of api.items(5)) {
        const opts = shuffle([it.text, ...sylDistractors(it, api.level, nOpts(api.level) - 1)]);
        await api.choice({ prompt: [AR.hearSyl, syl(it.text)], hint: [syl(it.text)], options: opts.map((t) => ({ label: big(t), value: t })), answer: it.text, after: [syl(it.text)] });
      }
    } },
    { id: 'whichHaraka', emoji: '🎯', title: 'أي حركة؟', async run(api) {
      for (const it of api.items(5, (x) => x.kind !== 'sukun')) {
        // الحركة على مدّة (ـ) حتى تظهر واضحة بدون حرف
        const TAT = 'ـ';
        const mark = (hk) => it.kind === 'short' ? TAT + HARAKAT[hk].mark : it.kind === 'madd' ? TAT + syllable('ب', hk, 'madd').slice(1) : TAT + syllable('ب', hk, 'tanwin').slice(1);
        const opts = H3.slice(0, Math.max(2, Math.min(3, nOpts(api.level)))).includes(it.h) ? H3.slice(0, Math.max(2, Math.min(3, nOpts(api.level)))) : [it.h, ...H3.filter((x) => x !== it.h).slice(0, 1)];
        await api.choice({ stem: big(it.ch === 'ا' ? 'أ' : it.ch), prompt: [AR.whichHaraka, syl(it.text)], hint: [syl(it.text)],
          options: shuffle(opts).map((hk) => ({ label: big(mark(hk), 'mark'), value: hk })), answer: it.h, after: it.kind === 'short' ? [AR.harakaIs[it.h]] : [syl(it.text)] });
      }
    } },
    { id: 'popSyl', emoji: '🎈', title: 'بالونات المقاطع', async run(api) {
      const [it] = api.items(1);
      await balloons(api, { prompt: [AR.popSyl, syl(it.text)], target: it.text, distract: sylDistractors(it, api.level, 3), need: api.level < 5 ? 3 : 4, speed: api.level });
    } },
  ],
});

// ===== ٤) تركيب المقاطع =====
const multi = WORDS.filter((w) => w.syl.length >= 2);
registerSkill({
  ...D, id: 'ar_blend', emoji: '🧩', title: 'تركيب المقاطع وتقطيع الكلمة', std: 'phonological-awareness',
  bank: (lvl) => WORDS.map((w) => ({ id: w.id, w, n: w.syl.length, letters: [firstLetter(w)] }))
    .filter((it) => (lvl <= 3 ? it.n <= 2 && it.w.word.length <= 8 : lvl <= 7 ? it.n <= 2 : true)),
  games: [
    { id: 'blendPic', emoji: '🧩', title: 'ركّبي الكلمة', async run(api) {
      for (const it of api.items(4, (x) => x.n >= 2)) {
        const sylP = it.w.syl.flatMap((s, i) => (i ? [audio.pause(350), syl(s)] : [syl(s)]));
        const d = sample(multi.filter((w) => w.id !== it.w.id && (api.level >= 6 ? w.syl[0][0] === it.w.syl[0][0] || Math.random() < 0.5 : true)), nOpts(api.level) - 1);
        await api.choice({ stem: h('div', { class: 'syl-cards' }, ...it.w.syl.map((s) => h('span', { class: 'sylc' }, s))),
          prompt: [AR.blendListen, ...sylP, AR.blendWhat], hint: sylP,
          options: shuffle([it.w, ...d]).map((w) => ({ label: wordOnly(w), value: w.id })), answer: it.w.id, after: [AR.word[it.w.id]] });
      }
    } },
    { id: 'build', emoji: '🚂', title: 'قطار المقاطع', async run(api) {
      for (const it of api.items(3, (x) => x.n >= 2)) {
        const extra = api.level >= 6 ? [rnd(multi.filter((w) => w.id !== it.w.id)).syl[0]].filter((s) => !it.w.syl.includes(s)).map((s) => ({ label: s, say: syl(s) })) : [];
        await order(api, { stem: wordOnly(it.w), prompt: [AR.buildWord, AR.word[it.w.id]], parts: it.w.syl.map((s) => ({ label: s, say: syl(s) })), extra });
      }
    } },
    { id: 'count', emoji: '👏', title: 'صفّقي المقاطع', async run(api) {
      for (const it of api.items(4)) {
        const n = it.n;
        const choices = api.level <= 2 ? [1, 2, 3].filter((x) => Math.abs(x - n) <= 1).slice(0, 2) : [1, 2, 3];
        if (!choices.includes(n)) choices[0] = n;
        await api.choice({ stem: wordOnly(it.w), prompt: [AR.word[it.w.id], AR.countSyl], hint: [AR.word[it.w.id]],
          options: choices.map((c) => ({ label: h('span', { class: 'claps' }, '👏'.repeat(c)), value: c })), answer: n,
          after: [...it.w.syl.map((s) => syl(s)), NUM[n]] });
      }
    } },
  ],
});

// ===== ٥) أول صوت وآخر صوت =====
const soundItems = WORDS.flatMap((w) => {
  const out = [{ id: w.id + ':f', w, which: 'first', ch: firstLetter(w), letters: [firstLetter(w)] }];
  const l = lastLetter(w); if (l) out.push({ id: w.id + ':l', w, which: 'last', ch: l, letters: [l] });
  return out;
});
registerSkill({
  ...D, id: 'ar_sounds', emoji: '🔊', title: 'أول صوت وآخر صوت في الكلمة', std: 'phonological-awareness',
  bank: (lvl) => soundItems.filter((it) => (lvl <= 3 ? it.w.syl.length <= 2 : true)),
  games: [
    { id: 'firstLetter', emoji: '🥇', title: 'بماذا تبدأ؟', async run(api) {
      for (const it of api.items(5, (x) => x.which === 'first')) {
        const opts = shuffle([it.ch, ...letterDistractors(it.ch, api.level, nOpts(api.level) - 1)]);
        await api.choice({ stem: pic(it.w, false), prompt: [AR.word[it.w.id], AR.firstOf], hint: [AR.word[it.w.id]], options: opts.map((c) => ({ label: big(c), value: c })), answer: it.ch, after: [AR.letterIs[it.ch]] });
      }
    } },
    { id: 'picStarts', emoji: '🖼️', title: 'صورة الحرف', async run(api) {
      for (const it of api.items(5, (x) => x.which === 'first')) {
        const d = sample(WORDS.filter((w) => firstLetter(w) !== it.ch && (api.level < 7 || lookalikes(it.ch).includes(firstLetter(w)) || Math.random() < 0.6)), nOpts(api.level) - 1);
        await api.choice({ stem: big(it.ch), prompt: [AR.picStarts[it.ch]], hint: [AR.picStarts[it.ch]], options: shuffle([it.w, ...d]).map((w) => ({ label: wordOnly(w), value: w.id })), answer: it.w.id, after: [AR.word[it.w.id], AR.letterIs[it.ch]] });
      }
    } },
    { id: 'lastLetter', emoji: '🏁', title: 'بماذا تنتهي؟', async run(api) {
      for (const it of api.items(5, (x) => x.which === 'last')) {
        const opts = shuffle([it.ch, ...letterDistractors(it.ch, api.level, nOpts(api.level) - 1)]);
        await api.choice({ stem: pic(it.w, false), prompt: [AR.word[it.w.id], AR.lastOf], hint: [AR.word[it.w.id]], options: opts.map((c) => ({ label: big(c), value: c })), answer: it.ch, after: [AR.letterIs[it.ch]] });
      }
    } },
  ],
});

// ===== ٦) القافية =====
const groupOf = {};
RHYMES.forEach(([a, b]) => { const g = groupOf[a] || groupOf[b] || new Set(); g.add(a); g.add(b); groupOf[a] = groupOf[b] = g; });
const tail = (w) => w.syl[w.syl.length - 1].replace(/[ً-ْ]/g, '').slice(-2);
export const rhymes = (a, b) => (groupOf[a] && groupOf[a].has(b)) || tail(WORD[a]) === tail(WORD[b]);
const nonRhyme = (a, n, exclude = []) => sample(WORDS.filter((w) => w.id !== a && !rhymes(a, w.id) && !exclude.includes(w.id) && !exclude.some((e) => rhymes(e, w.id))), n);
const rhymeItems = RHYMES.flatMap(([a, b]) => [{ id: a + '>' + b, a, b, letters: [] }, { id: b + '>' + a, a: b, b: a, letters: [] }]);
registerSkill({
  ...D, id: 'ar_rhyme', emoji: '🎵', title: 'الكلمات المتشابهة في القافية', std: 'phonological-awareness',
  bank: () => rhymeItems,
  games: [
    { id: 'rhymePick', emoji: '🎵', title: 'أي كلمة تشبهها؟', async run(api) {
      for (const it of api.items(4)) {
        const opts = shuffle([WORD[it.b], ...nonRhyme(it.a, nOpts(api.level) - 1, [it.b])]);
        const naming = api.level <= 6 ? opts.map((w) => AR.word[w.id]) : [];
        await api.choice({ stem: pic(WORD[it.a], false), prompt: [AR.word[it.a], AR.rhymePick, ...naming], hint: naming,
          options: opts.map((w) => ({ label: wordOnly(w), value: w.id })), answer: it.b, after: [AR.word[it.a], AR.word[it.b]] });
      }
    } },
    { id: 'rhymeYesNo', emoji: '👍', title: 'تتشابهان؟', async run(api) {
      for (const it of api.items(5)) {
        const yes = Math.random() < 0.5;
        const other = yes ? WORD[it.b] : nonRhyme(it.a, 1)[0];
        await api.choice({ stem: h('div', { class: 'pair' }, wordOnly(WORD[it.a]), wordOnly(other)), prompt: [AR.word[it.a], AR.word[other.id], AR.rhymeYesNo], hint: [AR.word[it.a], AR.word[other.id]],
          options: [{ label: h('span', { class: 'emoji' }, '👍'), value: true, aria: 'نعم' }, { label: h('span', { class: 'emoji' }, '👎'), value: false, aria: 'لا' }], answer: yes, after: [yes ? AR.rhymeYes : AR.rhymeNo] });
      }
    } },
    { id: 'rhymeOdd', emoji: '🙈', title: 'المختلفة', async run(api) {
      for (const it of api.items(4)) {
        const odd = nonRhyme(it.a, 1, [it.b])[0];
        const opts = shuffle([WORD[it.a], WORD[it.b], odd]);
        await api.choice({ prompt: [AR.rhymeOdd, ...opts.map((w) => AR.word[w.id])], hint: opts.map((w) => AR.word[w.id]),
          options: opts.map((w) => ({ label: wordOnly(w), value: w.id })), answer: odd.id, after: [AR.word[it.a], AR.word[it.b]] });
      }
    } },
  ],
});

// ===== ٧) تتبّع الخطوط والحروف =====
const P2 = (fn) => (W, H) => { const p = new Path2D(); fn(p, W, H); return p; };
// الخطوط تبدأ من اليمين (اتجاه الكتابة العربية)
const LINES = [
  ['hline', P2((p, W, H) => { p.moveTo(W * 0.85, H / 2); p.lineTo(W * 0.15, H / 2); }), (W, H) => [W * 0.85, H / 2], (W, H) => [W * 0.15, H / 2], 1],
  ['vline', P2((p, W, H) => { p.moveTo(W / 2, H * 0.15); p.lineTo(W / 2, H * 0.85); }), (W, H) => [W / 2, H * 0.15], (W, H) => [W / 2, H * 0.85], 1],
  ['diag', P2((p, W, H) => { p.moveTo(W * 0.8, H * 0.2); p.lineTo(W * 0.2, H * 0.8); }), (W, H) => [W * 0.8, H * 0.2], (W, H) => [W * 0.2, H * 0.8], 1],
  ['diag2', P2((p, W, H) => { p.moveTo(W * 0.8, H * 0.8); p.lineTo(W * 0.2, H * 0.2); }), (W, H) => [W * 0.8, H * 0.8], (W, H) => [W * 0.2, H * 0.2], 2],
  ['bowl', P2((p, W, H) => { p.moveTo(W * 0.85, H * 0.35); p.quadraticCurveTo(W / 2, H * 1.0, W * 0.15, H * 0.35); }), (W, H) => [W * 0.85, H * 0.35], (W, H) => [W * 0.15, H * 0.35], 2],
  ['hill', P2((p, W, H) => { p.moveTo(W * 0.85, H * 0.7); p.quadraticCurveTo(W / 2, H * 0.0, W * 0.15, H * 0.7); }), (W, H) => [W * 0.85, H * 0.7], (W, H) => [W * 0.15, H * 0.7], 2],
  ['zigzag', P2((p, W, H) => { p.moveTo(W * 0.88, H * 0.35); [0.72, 0.56, 0.4, 0.24, 0.12].forEach((x, i) => p.lineTo(W * x, H * (i % 2 ? 0.35 : 0.65))); }), (W, H) => [W * 0.88, H * 0.35], (W, H) => [W * 0.12, H * 0.65], 3],
  ['wave', P2((p, W, H) => { p.moveTo(W * 0.88, H / 2); p.bezierCurveTo(W * 0.7, H * 0.15, W * 0.6, H * 0.85, W * 0.5, H / 2); p.bezierCurveTo(W * 0.4, H * 0.15, W * 0.3, H * 0.85, W * 0.12, H / 2); }), (W, H) => [W * 0.88, H / 2], (W, H) => [W * 0.12, H / 2], 3],
  ['circle', P2((p, W, H) => { const r = Math.min(W, H) * 0.32; p.arc(W / 2, H / 2, r, -Math.PI / 2, Math.PI * 1.5); }), (W, H) => [W / 2, H / 2 - Math.min(W, H) * 0.32], (W, H) => [W / 2 + 0.01, H / 2 - Math.min(W, H) * 0.32], 3],
  ['spiral', P2((p, W, H) => { const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.38; for (let t = 0; t < 4 * Math.PI; t += 0.1) { const r = R * (1 - t / (4.4 * Math.PI)); const x = cx + r * Math.cos(t), y = cy + r * Math.sin(t); t ? p.lineTo(x, y) : p.moveTo(x, y); } }), (W, H) => [W / 2 + Math.min(W, H) * 0.38, H / 2], (W, H) => [W / 2, H / 2], 4],
  ['loops', P2((p, W, H) => { p.moveTo(W * 0.88, H * 0.6); for (let i = 0; i < 3; i++) { const x = W * (0.75 - i * 0.22); p.bezierCurveTo(x + W * 0.05, H * 0.1, x - W * 0.12, H * 0.1, x - W * 0.05, H * 0.6); } }), (W, H) => [W * 0.88, H * 0.6], (W, H) => [W * 0.12, H * 0.6], 4],
  ['steps', P2((p, W, H) => { p.moveTo(W * 0.88, H * 0.25); [[0.7, 0.25], [0.7, 0.45], [0.5, 0.45], [0.5, 0.65], [0.3, 0.65], [0.3, 0.8], [0.12, 0.8]].forEach(([x, y]) => p.lineTo(W * x, H * y)); }), (W, H) => [W * 0.88, H * 0.25], (W, H) => [W * 0.12, H * 0.8], 4],
].map(([id, d, start, end, min]) => ({ id: 'line:' + id, type: 'line', guide: { type: 'path', d, start, end }, min, letters: [] }));
const traceLetters = LETTERS.map((l) => ({ id: 'letter:' + l.ch, type: 'letter', ch: l.ch, letters: [l.ch] }));
const traceForms = LETTERS.filter((l) => l.joins).map((l) => ({ id: 'form:' + l.ch, type: 'letter', ch: l.ch, form: 'first', letters: [l.ch], min: 8 }));
registerSkill({
  ...D, id: 'ar_trace', emoji: '✍️', title: 'تتبّع الخطوط والحروف بالإصبع', std: 'emergent-writing', domain2: 'HP',
  bank: (lvl) => [...LINES.filter((x) => x.min <= Math.max(1, Math.ceil(lvl / 2))), ...traceLetters, ...traceForms.filter((x) => lvl >= x.min)],
  games: [
    { id: 'traceLine', emoji: '〰️', title: 'طريق الإصبع', async run(api) {
      for (const it of api.items(2, (x) => x.type === 'line')) await trace(api, { prompt: [AR.traceLine], guide: it.guide, opacity: 0.45, need: 0.55 + api.level * 0.015 });
    } },
    { id: 'traceLetter', emoji: '✍️', title: 'تتبّعي الحرف', async run(api) {
      for (const it of api.items(2, (x) => x.type === 'letter')) {
        const text = it.form ? formOf(it.ch, it.form) : it.ch;
        await trace(api, { prompt: [AR.letterIs[it.ch], AR.traceLetter], guide: { type: 'glyph', text }, opacity: Math.max(0.18, 0.45 - api.level * 0.025), need: 0.5 + api.level * 0.02 });
      }
    } },
    { id: 'sand', emoji: '🏖️', title: 'الكتابة على الرمل', async run(api) {
      for (const it of api.items(2, (x) => x.type === 'letter')) {
        await trace(api, { prompt: [AR.letterIs[it.ch], AR.sandLook], guide: { type: 'glyph', text: it.ch }, opacity: 0.6, sand: true, hideAfter: Math.max(1200, 3500 - api.level * 220), need: 0.45 + api.level * 0.015 });
      }
    } },
  ],
});
