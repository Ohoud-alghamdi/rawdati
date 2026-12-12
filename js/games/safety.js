// المشاعر واللطف والأمان (المرحلة الثالثة)
import { registerSkill, skillState } from '../engine.js';
import * as audio from '../audio.js';
import { P3, FEELINGS, FEEL_SIT, FEEL_Q, FEEL_IS, FEEL_CLOSE, COPING, KIND, SHARE_Q, SHARE_OK, SHARE_NOT, MOVES_SAFE, PRACTICE, NO_HIT, BODY_RULES, SCENARIOS, SCEN_SAY, BELTS, COUNT } from '../speech.js';
import { h, shuffle, sample, rnd, TEST } from '../ui.js';
import { nOpts, practice, starPop } from './kit.js';
import { tfQuestion, pickTrue } from './units.js';
import { praise, encourage } from '../engine.js';

const D = { area: 'safety' };
const emo = (e, cls = '') => h('span', { class: 'emoji ' + cls }, e);
const huge = (e) => h('span', { class: 'emoji huge' }, e);
const DOTS = ['🟢', '🟡', '🔵'];
const FEEL = Object.fromEntries(FEELINGS.map((f) => [f.id, f]));

// ===== ١) المشاعر =====
const feelDistract = (ans, n) => sample(FEELINGS.filter((f) => f.id !== ans && !(FEEL_CLOSE[ans] || []).includes(f.id)), n);
registerSkill({
  ...D, domain: 'SE', id: 'se_feelings', emoji: '😊', title: 'مشاعري', std: 'emotions',
  bank: () => [...FEELINGS.map((f) => ({ id: 'f:' + f.id, type: 'face', f })), ...FEEL_SIT.map((s) => ({ id: s.id, type: 'sit', s })), ...COPING.map((s) => ({ id: 'c:' + s.id, type: 'cope', s }))],
  games: [
    { id: 'faces', emoji: '😊', title: 'أين الوجه؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'face')) {
        const opts = shuffle([it.f, ...sample(FEELINGS.filter((x) => x.id !== it.f.id), nOpts(api.level) - 1)]);
        await api.choice({ prompt: [it.f.where], hint: [it.f.where], options: opts.map((x) => ({ label: emo(x.emoji), value: x.id, aria: x.id })), answer: it.f.id, after: [FEEL_IS[it.f.id]] });
      }
    } },
    { id: 'howFeel', emoji: '💭', title: 'كيف تشعرين؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'sit')) {
        const opts = shuffle([FEEL[it.s.ans], ...feelDistract(it.s.ans, Math.min(3, nOpts(api.level)) - 1)]);
        await api.choice({ prompt: [it.s.p, FEEL_Q], hint: [it.s.p], options: opts.map((x) => ({ label: emo(x.emoji), value: x.id, aria: x.id })), answer: it.s.ans, after: [FEEL_IS[it.s.ans]] });
      }
    } },
    { id: 'cope', emoji: '🫶', title: 'ماذا أفعل؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'cope')) await tfQuestion(api, it.s, { q: P3.goodQ, yes: P3.goodYes, no: P3.goodNo });
    } },
  ],
});

// ===== ٢) اللطف والمشاركة =====
// لعبة القسمة بالتساوي: تختار الطفلة صحناً ثم تضغط على الطعام لتضعه فيه
function share(api, n, food) {
  const { stage } = api;
  return new Promise((resolve) => {
    stage.innerHTML = '';
    let target = 'me', wrong = 0, busy = false;
    const counts = { me: 0, friend: 0 };
    const plate = (who, e) => h('button', { class: 'plate' + (who === 'me' ? ' sel' : ''), 'data-who': who, onclick: () => { audio.unlock(); target = who; plates.querySelectorAll('.plate').forEach((x) => x.classList.toggle('sel', x.dataset.who === who)); } },
      h('span', { class: 'who' }, e), h('span', { class: 'pile' }));
    const plates = h('div', { class: 'plates' }, plate('me', '👧'), plate('friend', '🧒'));
    const pool = h('div', { class: 'food-pool' });
    for (let i = 0; i < n; i++) {
      const b = h('button', { class: 'food', 'data-food': '1' }, food);
      b.addEventListener('click', () => {
        if (busy) return; audio.unlock();
        counts[target]++; plates.querySelector(`[data-who=${target}] .pile`).append(h('i', {}, food)); b.remove();
      });
      pool.append(b);
    }
    const done = h('button', { class: 'opt go', 'data-done': '1', 'aria-label': 'انتهيت' }, '✅');
    done.addEventListener('click', async () => {
      if (busy) return; busy = true; audio.unlock();
      if (!pool.children.length && counts.me === counts.friend) {
        window.__round.q++; if (wrong === 0) { api.star(); starPop(done); }
        await audio.say(praise(), SHARE_OK, COUNT[counts.me]); return resolve(wrong === 0);
      }
      wrong++; api.mistake(); await audio.say(encourage(), SHARE_NOT);
      // نعيد الطعام للبداية لتحاول مرة أخرى
      plates.querySelectorAll('.pile').forEach((p) => (p.innerHTML = '')); counts.me = counts.friend = 0; pool.innerHTML = '';
      for (let i = 0; i < n; i++) { const b = h('button', { class: 'food', 'data-food': '1' }, food); b.addEventListener('click', () => { if (busy) return; counts[target]++; plates.querySelector(`[data-who=${target}] .pile`).append(h('i', {}, food)); b.remove(); }); pool.append(b); }
      busy = false;
    });
    stage.append(plates, pool, h('div', { class: 'opts one' }, done));
    if (TEST) window.__share = { n };
    audio.prompt([SHARE_Q]);
  });
}
const SHARE_FOOD = ['🍎', '🍪', '🍓', '🍬', '🍊', '🧁'];
registerSkill({
  ...D, domain: 'SE', id: 'se_kind', emoji: '🤝', title: 'اللطف والمشاركة', std: 'prosocial',
  bank: (lvl) => [...KIND.flatMap((s) => [{ id: 'k:' + s.id, type: 'tf', s }, { id: 'p:' + s.id, type: 'pick', s }]), ...[2, 4, 6, 8, 10].filter((n) => n <= (lvl <= 3 ? 4 : lvl <= 6 ? 6 : 10)).flatMap((n) => [0, 1].map((v) => ({ id: `sh${n}:${v}`, type: 'share', n })))],
  games: [
    { id: 'kindTF', emoji: '👍', title: 'لطيف أم لا؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'tf')) await tfQuestion(api, it.s, { q: P3.goodQ, yes: P3.goodYes, no: P3.goodNo });
    } },
    { id: 'pickKind', emoji: '🌟', title: 'الأجمل', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'pick')) await pickTrue(api, it.s, KIND, P3.pickGood);
    } },
    { id: 'share', emoji: '🍪', title: 'نقسم بالتساوي', async run(api) {
      for (const it of api.items(2, (x) => x.type === 'share')) await share(api, it.n, rnd(SHARE_FOOD));
    } },
  ],
});

// ===== ٣) جسمي ملكي: الأمان والدفاع عن النفس، مع الأحزمة =====
export const beltOf = (level) => BELTS[Math.max(0, Math.min(9, level - 1))];
export const beltSVG = (color, size = 44) => h('span', { class: 'belt', html: `<svg viewBox="0 0 60 30" width="${size}" height="${size / 2}"><rect x="2" y="9" width="56" height="10" rx="3" fill="${color}" stroke="#333" stroke-width="1.5"/><rect x="25" y="6" width="10" height="16" rx="2" fill="${color}" stroke="#333" stroke-width="1.5"/><path d="M28 21 L22 29 M32 21 L38 29" stroke="${color === '#ffffff' ? '#bbb' : color}" stroke-width="5" stroke-linecap="round"/></svg>` });
registerSkill({
  ...D, domain: 'SE', domain2: 'HP', id: 'safety_body', emoji: '🥋', title: 'جسمي ملكي: الأمان والدفاع عن النفس', std: 'body-safety',
  levelUpSay: (level) => beltOf(level).p,
  bank: () => [...MOVES_SAFE.map((m) => ({ id: 'mv:' + m.id, type: 'move', m })), ...BODY_RULES.map((s) => ({ id: 'r:' + s.id, type: 'rule', s })), ...SCENARIOS.map((s) => ({ id: s.id, type: 'scen', s }))],
  games: [
    { id: 'train', emoji: '🥋', title: 'تدرّبي معي', noWrong: true, async run(api) {
      const belt = beltOf(skillState('safety_body').level);
      const its = api.items(3, (x) => x.type === 'move');
      await audio.say(NO_HIT);
      for (const it of its) await practice(api, { stem: h('div', { class: 'col' }, h('span', { class: 'emoji huge' }, it.m.emoji), beltSVG(belt.color, 60)), prompt: [PRACTICE, it.m.p] });
    } },
    { id: 'rules', emoji: '🛡️', title: 'صح أم لا؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'rule')) await tfQuestion(api, it.s);
    } },
    { id: 'scenario', emoji: '🚸', title: 'ماذا تفعلين؟', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'scen')) {
        const opts = shuffle([it.s.good, ...it.s.bad.slice(0, api.level <= 3 ? 1 : 2)]);
        await api.choice({ stem: huge(it.s.emoji), prompt: [it.s.q, SCEN_SAY], hint: [it.s.q], cls: 'says',
          options: opts.map((p, i) => ({ label: h('span', { class: 'say-opt' }, emo(DOTS[i], 'dot')), value: p.id, say: p })), answer: it.s.good.id, after: [it.s.good] });
      }
    } },
  ],
});
