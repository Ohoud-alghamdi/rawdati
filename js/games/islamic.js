// التربية الإسلامية (المرحلة الثالثة): الأذكار، والوضوء والصلاة والأركان، والآداب
import { registerSkill } from '../engine.js';
import { P3, ADHKAR, DHIKR_Q, DHIKR_SAY, REPEAT, SEQ, SEQ_INTRO, MANNERS, POLITE, POLITE_WORDS, POLITE_SIT } from '../speech.js';
import { h, shuffle, sample, rnd } from '../ui.js';
import { nOpts, order, practice } from './kit.js';
import { tfQuestion, pickTrue } from './units.js';

const D = { domain: 'IE', area: 'islamic' };
const emo = (e, cls = '') => h('span', { class: 'emoji ' + cls }, e);
const huge = (e) => h('span', { class: 'emoji huge' }, e);
const DOTS = ['🟢', '🟡', '🔵', '🟣'];

// رسوم بسيطة لهيئات الصلاة: فتاة بحجاب على سجادة
export function poseSVG(kind, size = 72) {
  const body = '#7b5ea7', scarf = '#2a9d8f', face = '#f4c7a1';
  const L = (d) => `<path d="${d}" stroke="${body}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  const head = (x, y, turned) => `<circle cx="${x}" cy="${y}" r="9" fill="${scarf}"/><circle cx="${x + (turned ? 2 : 0)}" cy="${y + 1}" r="5.5" fill="${face}"/>`;
  const P = {
    takbir: L('M50 34 L50 84') + L('M50 40 L38 26') + L('M50 40 L62 26') + head(50, 20),
    qiyam: L('M50 34 L50 84') + L('M44 50 L56 50') + head(50, 22),
    rise: L('M50 34 L50 84') + L('M50 40 L42 62') + L('M50 40 L58 62') + head(50, 22),
    ruku: L('M66 86 L66 56') + L('M66 56 L32 56') + L('M58 56 L62 74') + head(24, 56),
    sujud: L('M76 86 L68 70') + L('M68 70 L36 82') + L('M46 80 L32 88') + head(26, 84),
    jalsa: L('M56 86 L36 86') + L('M50 86 L50 52') + L('M50 60 L42 78') + head(50, 42),
    salam: L('M56 86 L36 86') + L('M50 86 L50 52') + L('M50 60 L42 78') + head(50, 42, true) + '<path d="M64 34 q8 6 0 14" stroke="#ef476f" stroke-width="3" fill="none"/><path d="M60 46 l4 3 l1 -5" stroke="#ef476f" stroke-width="3" fill="none"/>',
  }[kind];
  return h('span', { class: 'pose', html: `<svg viewBox="0 0 100 100" width="${size}" height="${size}"><rect x="10" y="90" width="80" height="7" rx="3" fill="#e9c46a"/>${P}</svg>` });
}
const picOf = (pic) => (pic.startsWith('pose:') ? poseSVG(pic.slice(5)) : emo(pic));

// ===== ١) الأذكار اليومية =====
const dhikrDistract = (it, n) => {
  const used = new Set([it.d.id]);
  const out = [];
  for (const x of shuffle(ADHKAR)) { if (out.length >= n) break; if (!used.has(x.d.id)) { used.add(x.d.id); out.push(x); } }
  return out;
};
registerSkill({
  ...D, id: 'isl_adhkar', emoji: '🤲', title: 'الأذكار اليومية', std: 'adhkar',
  bank: (lvl) => ADHKAR.filter((a, i) => lvl >= 4 || i < 12).flatMap((a) => ['say', 'when', 'rep'].map((t) => ({ id: t + ':' + a.id, type: t, a }))),
  games: [
    { id: 'whatSay', emoji: '💬', title: 'ماذا نقول؟', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'say')) {
        const opts = shuffle([it.a, ...dhikrDistract(it.a, Math.min(3, nOpts(api.level)) - 1)]);
        await api.choice({ stem: huge(it.a.emoji), prompt: [it.a.q, DHIKR_SAY], hint: [it.a.q], cls: 'says',
          options: opts.map((x, i) => ({ label: h('span', { class: 'say-opt' }, emo(DOTS[i], 'dot')), value: x.d.id, say: x.d })), answer: it.a.d.id, after: [it.a.d] });
      }
    } },
    { id: 'whenSay', emoji: '🖼️', title: 'متى نقوله؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'when')) {
        const opts = shuffle([it.a, ...dhikrDistract(it.a, nOpts(api.level) - 1)]);
        await api.choice({ prompt: [DHIKR_Q, it.a.d], hint: [it.a.d], options: opts.map((x) => ({ label: emo(x.emoji), value: x.d.id, aria: x.id })), answer: it.a.d.id, after: [it.a.q, it.a.d] });
      }
    } },
    { id: 'repeat', emoji: '🗣️', title: 'ردّدي معي', noWrong: true, async run(api) {
      for (const it of api.items(2, (x) => x.type === 'rep')) {
        await practice(api, { stem: h('div', { class: 'col' }, huge(it.a.emoji), h('span', { class: 'dhikr-text' }, it.a.d.t)), prompt: [REPEAT, it.a.q, it.a.d, it.a.d] });
      }
    } },
  ],
});

// ===== ٢) الوضوء والصلاة وأركان الإسلام =====
const SEQ_KEYS = Object.keys(SEQ);
const seqKeys = (lvl) => (lvl <= 3 ? ['wudu', 'five', 'pillars'] : SEQ_KEYS);
registerSkill({
  ...D, id: 'isl_worship', emoji: '🕌', title: 'الوضوء والصلاة وأركان الإسلام', std: 'worship',
  bank: (lvl) => [...seqKeys(lvl).flatMap((k) => SEQ[k].map((s) => ({ id: s.id, type: 'step', k, s }))), ...seqKeys(lvl).map((k) => ({ id: 'ord:' + k, type: 'ord', k }))],
  games: [
    { id: 'orderSteps', emoji: '🪜', title: 'رتّبي الخطوات', async run(api) {
      for (const it of api.items(2, (x) => x.type === 'ord')) {
        const list = SEQ[it.k], n = Math.min(list.length, api.level <= 3 ? 3 : api.level <= 6 ? 4 : 5);
        const start = Math.floor(Math.random() * (list.length - n + 1));
        await order(api, { prompt: [SEQ_INTRO[it.k], P3.orderSteps], parts: list.slice(start, start + n).map((s) => ({ label: picOf(s.pic), say: s.p, key: s.pic })) });
      }
    } },
    { id: 'whatNext', emoji: '➡️', title: 'ماذا بعد؟', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'step' && x.s.i < SEQ[x.k].length - 1)) {
        const list = SEQ[it.k], next = list[it.s.i + 1];
        const others = sample(list.filter((s) => s.i !== it.s.i + 1 && s.pic !== next.pic), Math.min(3, nOpts(api.level)) - 1);
        await api.choice({ stem: picOf(it.s.pic), prompt: [SEQ_INTRO[it.k], it.s.p, P3.whatNext], hint: [it.s.p],
          options: shuffle([next, ...others]).map((s) => ({ label: picOf(s.pic), value: s.pic, aria: s.id })), answer: next.pic, after: [next.p] });
      }
    } },
    { id: 'hearPick', emoji: '🎧', title: 'اسمعي واختاري', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'step')) {
        const others = sample(SEQ[it.k].filter((s) => s.pic !== it.s.pic), Math.min(3, nOpts(api.level)) - 1);
        await api.choice({ prompt: [P3.hearPick, it.s.p], hint: [it.s.p], options: shuffle([it.s, ...others]).map((s) => ({ label: picOf(s.pic), value: s.pic, aria: s.id })), answer: it.s.pic });
      }
    } },
  ],
});

// ===== ٣) الآداب والكلمات الطيبة =====
registerSkill({
  ...D, domain2: 'SE', id: 'isl_manners', emoji: '🌸', title: 'الآداب الإسلامية', std: 'manners',
  bank: () => [...MANNERS.map((s) => ({ id: 'm:' + s.id, type: 'tf', s })), ...POLITE_SIT.map((p) => ({ id: p.id, type: 'polite', p }))],
  games: [
    { id: 'goodTF', emoji: '👍', title: 'جميل أم لا؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'tf')) await tfQuestion(api, it.s, { q: P3.goodQ, yes: P3.goodYes, no: P3.goodNo });
    } },
    { id: 'pickGood', emoji: '🌟', title: 'الأجمل', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'tf')) await pickTrue(api, it.s, MANNERS, P3.pickGood);
    } },
    { id: 'polite', emoji: '🙏', title: 'الكلمة الطيبة', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'polite')) {
        const keys = shuffle([it.p.ans, ...sample(Object.keys(POLITE_WORDS).filter((k) => k !== it.p.ans), Math.min(3, nOpts(api.level)) - 1)]);
        await api.choice({ stem: huge(it.p.emoji), prompt: [it.p.p, DHIKR_SAY], hint: [it.p.p], cls: 'says',
          options: keys.map((k, i) => ({ label: h('span', { class: 'say-opt' }, emo(DOTS[i], 'dot')), value: k, say: POLITE[k] })), answer: it.p.ans, after: [POLITE[it.p.ans]] });
      }
    } },
  ],
});
void rnd;
