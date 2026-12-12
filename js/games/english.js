// مهارات الإنجليزي (المرحلة الثانية): التعليمات بالعربي، والكلمة نفسها بالإنجليزي.
import { registerSkill } from '../engine.js';
import { EN_AR, LETTERS_EN, EN_LETTER, PHONICS_ORDER, SOUND, KEYWORDS, CVC, VOCAB, EN_WORD, PHRASES, ORDER_SENTENCES } from '../speech.js';
import { h, shuffle, sample } from '../ui.js';
import { nOpts, balloons, memory, order } from './kit.js';

const D = { domain: 'LL', area: 'english' };
const big = (t, cls = '') => h('span', { class: 'glyph en ' + cls, lang: 'en' }, t);
const emo = (e) => h('span', { class: 'emoji' }, e);

// ===== ١) الحروف A–Z كبيرة وصغيرة =====
const caseOf = (lvl) => (lvl <= 3 ? ['U'] : lvl <= 6 ? ['L'] : ['U', 'L']);
const show = (L, c) => (c === 'U' ? L : L.toLowerCase());
const letterItems = LETTERS_EN.flatMap((L) => ['U', 'L'].map((c) => ({ id: L + c, L, c })));
registerSkill({
  ...D, id: 'en_letters', emoji: 'Aa', title: 'الحروف الإنجليزية الكبيرة والصغيرة', std: 'alphabet-knowledge-en',
  bank: (lvl) => letterItems.filter((it) => caseOf(lvl).includes(it.c)),
  games: [
    { id: 'hear', emoji: '🎧', title: 'اسمعي واختاري', async run(api) {
      for (const it of api.items(5)) {
        const opts = shuffle([it.L, ...sample(LETTERS_EN.filter((x) => x !== it.L), nOpts(api.level) - 1)]);
        await api.choice({ prompt: [EN_AR.whereLetter, EN_LETTER[it.L]], hint: [EN_LETTER[it.L]], options: opts.map((L) => ({ label: big(show(L, it.c)), value: L })), answer: it.L, after: [EN_LETTER[it.L]] });
      }
    } },
    { id: 'memory', emoji: '🃏', title: 'الكبير والصغير', async run(api) {
      const its = [...new Map(api.items(api.level <= 3 ? 3 : 4).map((i) => [i.L, i])).values()];
      await memory(api, { prompt: [EN_AR.bigSmall], pairs: its.map((it) => ({ key: it.L, a: big(it.L), b: big(it.L.toLowerCase()), onMatch: [EN_LETTER[it.L]] })) });
    } },
    { id: 'balloons', emoji: '🎈', title: 'بالونات الحروف', async run(api) {
      const [it] = api.items(1);
      const d = sample(LETTERS_EN.filter((x) => x !== it.L), 2 + Math.ceil(api.level / 3));
      await balloons(api, { prompt: [EN_AR.popLetter, EN_LETTER[it.L]], target: it.L, distract: d, need: api.level < 5 ? 3 : 4, speed: api.level, display: (L) => show(L, it.c) });
    } },
  ],
});

// ===== ٢) الأصوات (Phonics) بالترتيب: s a t p ثم i n m d … =====
const unlocked = (lvl) => PHONICS_ORDER.slice(0, [4, 8, 12, 15, 19, 23, 26, 26, 26, 26][lvl - 1]);
const phonItems = [
  ...PHONICS_ORDER.map((l) => ({ id: 'snd:' + l, type: 'sound', l })),
  ...PHONICS_ORDER.map((l) => ({ id: 'kw:' + l, type: 'kw', l })),
  ...CVC.map(([w, e]) => ({ id: 'cvc:' + w, type: 'cvc', w, e })),
];
const soundOpts = (l, lvl) => shuffle([l, ...sample(unlocked(lvl).filter((x) => x !== l && !(l === 'c' && x === 'k') && !(l === 'k' && x === 'c')), nOpts(lvl) - 1)]);
registerSkill({
  ...D, id: 'en_phonics', emoji: '🔊', title: 'أصوات الحروف الإنجليزية', std: 'phonics-en',
  bank: (lvl) => phonItems.filter((it) => it.type === 'cvc' || unlocked(lvl).includes(it.l)),
  games: [
    { id: 'whichSound', emoji: '👂', title: 'أي حرف؟', async run(api) {
      for (const it of api.items(5, (x) => x.type === 'sound')) {
        await api.choice({ prompt: [EN_AR.whichSound, SOUND[it.l]], hint: [SOUND[it.l]], options: soundOpts(it.l, api.level).map((l) => ({ label: big(l), value: l })), answer: it.l, after: [SOUND[it.l]] });
      }
    } },
    { id: 'firstSound', emoji: '🥇', title: 'الصوت الأول', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'kw')) {
        const [w, e] = KEYWORDS[it.l];
        await api.choice({ stem: h('span', { class: 'emoji huge' }, e), prompt: [EN_AR.firstSound, EN_WORD[w]], hint: [EN_WORD[w]], options: soundOpts(it.l, api.level).map((l) => ({ label: big(l), value: l })), answer: it.l, after: [SOUND[it.l], EN_WORD[w]] });
      }
    } },
    { id: 'blend', emoji: '🧩', title: 'ركّبي الأصوات', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'cvc')) {
        const sounds = it.w.split('').map((l) => SOUND[l]);
        const opts = shuffle([[it.w, it.e], ...sample(CVC.filter(([w]) => w !== it.w), Math.min(3, nOpts(api.level)) - 1)]);
        await api.choice({ prompt: [EN_AR.blend, ...sounds], hint: sounds, options: opts.map(([w, e]) => ({ label: emo(e), value: w, aria: w })), answer: it.w, after: [...sounds, EN_WORD[it.w]] });
      }
    } },
  ],
});

// ===== ٣) المفردات =====
const topics = (lvl) => (lvl <= 3 ? ['colors', 'animals', 'fruits'] : lvl <= 6 ? ['colors', 'animals', 'fruits', 'numbers', 'body', 'family'] : Object.keys(VOCAB));
const vocabItems = Object.entries(VOCAB).flatMap(([t, list]) => list.map(([w, v]) => ({ id: `${t}:${w}`, t, w, v })))
  .filter((it) => it.t !== 'numbers' || +it.v <= 20);
function picOf(it) {
  if (it.t === 'colors') return h('span', { class: 'swatch' + (it.w === 'white' ? ' light' : ''), style: { background: it.v } });
  if (it.t === 'numbers') return h('span', { class: 'glyph en num' }, it.v);
  return emo(it.v);
}
const sameTopic = (it, n) => sample(vocabItems.filter((x) => x.t === it.t && x.w !== it.w), n);
registerSkill({
  ...D, id: 'en_vocab', emoji: '🍎', title: 'كلمات إنجليزية', std: 'vocabulary-en',
  bank: (lvl) => vocabItems.filter((it) => topics(lvl).includes(it.t) && (it.t !== 'numbers' || lvl >= 7 || +it.v <= 10)),
  games: [
    { id: 'hearPick', emoji: '🎧', title: 'اسمعي واختاري الصورة', async run(api) {
      for (const it of api.items(5)) {
        const opts = shuffle([it, ...sameTopic(it, nOpts(api.level) - 1)]);
        await api.choice({ prompt: [EN_AR.hearWord, EN_WORD[it.w]], hint: [EN_WORD[it.w]], options: opts.map((x) => ({ label: picOf(x), value: x.w, aria: x.w })), answer: it.w, after: [EN_WORD[it.w]] });
      }
    } },
    { id: 'sayName', emoji: '🗣️', title: 'ما اسمه؟', async run(api) {
      for (const it of api.items(4)) {
        const opts = shuffle([it, ...sameTopic(it, Math.min(3, nOpts(api.level)) - 1)]);
        await api.choice({ stem: picOf(it), prompt: [EN_AR.sayName], options: opts.map((x) => ({ label: h('span', { class: 'word en', lang: 'en' }, x.w), value: x.w, say: EN_WORD[x.w] })), answer: it.w, after: [EN_WORD[it.w]] });
      }
    } },
    { id: 'popPic', emoji: '🎈', title: 'بالونات الكلمات', async run(api) {
      const [it] = api.items(1, (x) => x.t !== 'colors');
      const d = sameTopic(it, 2 + Math.ceil(api.level / 4)).map((x) => x.w);
      const V = Object.fromEntries(vocabItems.filter((x) => x.t === it.t).map((x) => [x.w, x.v]));
      await balloons(api, { prompt: [EN_AR.popWord, EN_WORD[it.w]], target: it.w, distract: d, need: api.level < 5 ? 3 : 4, speed: api.level, display: (w) => V[w] });
    } },
  ],
});

// ===== ٤) العبارات والجمل البسيطة =====
const phraseItems = [
  ...PHRASES.map((p) => ({ id: 'sit:' + p.id, type: 'sit', p })),
  ...PHRASES.map((p) => ({ id: 'pic:' + p.id, type: 'pic', p })),
  ...ORDER_SENTENCES.map((s) => ({ id: 'ord:' + s.id, type: 'ord', s })),
];
const BASIC = ['hello', 'goodbye', 'thanks', 'name', 'morning', 'night'];
registerSkill({
  ...D, id: 'en_phrases', emoji: '👋', title: 'عبارات: Hello و Thank you و My name is', std: 'speaking-en',
  bank: (lvl) => phraseItems.filter((it) => lvl >= 4 || it.type === 'ord' || BASIC.includes(it.p.id)),
  games: [
    { id: 'situation', emoji: '💬', title: 'ماذا نقول؟', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'sit')) {
        const opts = shuffle([it.p, ...sample(PHRASES.filter((x) => x.id !== it.p.id), Math.min(3, nOpts(api.level)) - 1)]);
        await api.choice({ stem: emo(it.p.emoji), prompt: [it.p.sit, EN_AR.whatSay], hint: [it.p.sit], cls: 'phrases', cols: 1,
          options: opts.map((x) => ({ label: h('span', { class: 'word en', lang: 'en' }, x.en), value: x.id, say: x.p })), answer: it.p.id, after: [it.p.p] });
      }
    } },
    { id: 'whichPic', emoji: '🖼️', title: 'أي صورة؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'pic')) {
        const opts = shuffle([it.p, ...sample(PHRASES.filter((x) => x.id !== it.p.id && x.emoji !== it.p.emoji), nOpts(api.level) - 1)]);
        await api.choice({ prompt: [EN_AR.whichPic, it.p.p], hint: [it.p.p], options: opts.map((x) => ({ label: emo(x.emoji), value: x.id, aria: x.id })), answer: it.p.id, after: [it.p.p] });
      }
    } },
    { id: 'orderSentence', emoji: '🧱', title: 'رتّبي الجملة', async run(api) {
      for (const it of api.items(2, (x) => x.type === 'ord')) {
        const s = it.s;
        // كلمات متكررة (نادراً) تُعامل كقطع متطابقة
        await order(api, { prompt: [EN_AR.order, s.p], parts: s.words.map((w, i) => ({ label: h('span', { class: 'word en', lang: 'en' }, w), say: s.wp[i], key: w })) });
      }
    } },
  ],
});
