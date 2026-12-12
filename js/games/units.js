// وحدات الروضة (المرحلة الثالثة): ٦ مهارات، تُربط بموضوع الأسبوع
import { registerSkill } from '../engine.js';
import { MA, P3, BODY, ORGANS, SENSE_IS, SENSE_Q, HOMES, ANIMAL_HOMES, HOME_Q, PLANT_PARTS, PLANT_NEEDS, NEED_Q, NOT_NEEDS, LIVING, LIVING_Q, LIVING_IS,
  WEAR, WEAR_POOL, WEATHER_NAME, WATER, HEALTHY, TREATS, HEALTHY_Q, FOOD_GROUPS, FOOD_Q, FOOD, SAFETY, WASH, WASH_Q, JOBS, TOOL_Q, FAMILY, HOMELAND, HOMELAND_TF } from '../speech.js';
import { h, shuffle, sample, rnd } from '../ui.js';
import { nOpts, balloons, order, ynOpts } from './kit.js';

const emo = (e, cls = '') => h('span', { class: 'emoji ' + cls }, e);
const huge = (e) => h('span', { class: 'emoji huge' }, e);
const eOpts = (list) => list.map((e) => ({ label: emo(e), value: e, aria: e }));
// سؤال صح/خطأ على عبارة مسموعة
export function tfQuestion(api, it, { q = P3.yesNo, yes = P3.yes, no = P3.no } = {}) {
  return api.choice({ stem: huge(it.emoji), prompt: [it.p, q], hint: [it.p], options: ynOpts(), answer: it.ok, after: [it.ok ? yes : no] });
}
// اختيار العبارة الصحيحة من بين عبارتين أو ثلاث (خيارات مسموعة)
export function pickTrue(api, it, pool, prompt) {
  const n = api.level <= 5 ? 2 : 3;
  const good = it.ok ? it : rnd(pool.filter((x) => x.ok));
  const bads = it.ok ? sample(pool.filter((x) => !x.ok), n - 1) : [it, ...sample(pool.filter((x) => !x.ok && x !== it), n - 2)];
  const DOTS = ['🟢', '🟡', '🔵'];
  const opts = shuffle([good, ...bads]);
  return api.choice({ prompt: [prompt], cls: 'says', options: opts.map((x, i) => ({ label: h('span', { class: 'say-opt' }, emo(x.emoji), emo(DOTS[i], 'dot')), value: x.id, say: x.p })), answer: good.id, after: [good.p] });
}

// ===== ١) جسمي وحواسي =====
registerSkill({
  domain: 'HP', area: 'unit', id: 'unit_body', emoji: '🧍‍♀️', title: 'جسمي وحواسي', std: 'body-senses', themes: ['body', 'senses'],
  bank: (lvl) => [...BODY.map((b) => ({ id: 'b:' + b.id, type: 'body', b })), ...SENSE_Q.filter((q) => lvl >= 3 || q.plain).map((q) => ({ id: 's:' + q.id, type: 'sense', q }))],
  games: [
    { id: 'wherePart', emoji: '👆', title: 'أين؟', async run(api) {
      for (const it of api.items(5, (x) => x.type === 'body')) {
        const opts = shuffle([it.b, ...sample(BODY.filter((x) => x.id !== it.b.id), nOpts(api.level) - 1)]);
        await api.choice({ prompt: [it.b.where], hint: [it.b.where], options: opts.map((x) => ({ label: emo(x.emoji), value: x.id, aria: x.id })), answer: it.b.id });
      }
    } },
    { id: 'sense', emoji: '👃', title: 'بأي عضو؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'sense')) {
        const organs = shuffle([it.q.organ, ...sample(Object.keys(ORGANS).filter((o) => o !== it.q.organ), Math.min(4, nOpts(api.level)) - 1)]);
        await api.choice({ stem: it.q.plain ? null : huge(it.q.emoji), prompt: [it.q.p], hint: [it.q.p], options: organs.map((o) => ({ label: emo(ORGANS[o]), value: o, aria: o })), answer: it.q.organ, after: [SENSE_IS[it.q.organ]] });
      }
    } },
    { id: 'popPart', emoji: '🎈', title: 'بالونات الجسم', async run(api) {
      const [it] = api.items(1, (x) => x.type === 'body');
      await balloons(api, { prompt: [it.b.where], target: it.b.emoji, distract: sample(BODY.filter((x) => x.id !== it.b.id), 3).map((x) => x.emoji), need: api.level < 5 ? 3 : 4, speed: api.level });
    } },
  ],
});

// ===== ٢) النبات والحيوان =====
function plantSVG(hi) {
  const c = (part, col) => (hi && hi !== part ? '#d9d9d9' : col);
  const glow = (part) => (hi === part ? 'stroke="#ef476f" stroke-width="3"' : '');
  return h('span', { class: 'plant', html: `<svg viewBox="0 0 100 120" width="78" height="94">
    <rect x="0" y="86" width="100" height="34" fill="#e9dcc9"/>
    <path d="M50 88 L50 112 M50 100 L38 114 M50 102 L62 116 M50 94 L42 104" stroke="${c('root', '#8d6e4a')}" stroke-width="4" fill="none" ${glow('root') ? 'filter="drop-shadow(0 0 2px #ef476f)"' : ''}/>
    <path d="M50 88 L50 34" stroke="${c('stem', '#2d6a4f')}" stroke-width="6" ${glow('stem') ? 'filter="drop-shadow(0 0 2px #ef476f)"' : ''}/>
    <ellipse cx="36" cy="62" rx="14" ry="7" transform="rotate(-25 36 62)" fill="${c('leaf', '#52b788')}" ${glow('leaf')}/>
    <ellipse cx="64" cy="54" rx="14" ry="7" transform="rotate(25 64 54)" fill="${c('leaf', '#52b788')}" ${glow('leaf')}/>
    <g ${glow('flower')}>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="50" cy="16" rx="7" ry="11" transform="rotate(${a} 50 28)" fill="${c('flower', '#ff8fab')}"/>`).join('')}<circle cx="50" cy="28" r="7" fill="${c('flower', '#ffd166')}"/></g>
    <circle cx="74" cy="76" r="8" fill="${c('fruit', '#e63946')}" ${glow('fruit')}/><path d="M74 68 L72 62" stroke="${c('fruit', '#2d6a4f')}" stroke-width="2"/>
    <path d="M50 70 Q64 70 72 70" stroke="${c('stem', '#2d6a4f')}" stroke-width="3" fill="none"/>
  </svg>` });
}
const HOME_KEYS = Object.keys(HOMES);
registerSkill({
  domain: 'CG', area: 'unit', id: 'unit_living', emoji: '🌱', title: 'النبات والحيوان', std: 'life-science', themes: ['plants', 'animals'],
  bank: () => [...ANIMAL_HOMES.map(([e, home]) => ({ id: 'h:' + e, type: 'home', e, home })), ...PLANT_PARTS.map((p) => ({ id: 'p:' + p.id, type: 'part', p })),
    ...PLANT_NEEDS.map((n) => ({ id: 'n:' + n.id, type: 'need', n })), ...LIVING.map(([e, k]) => ({ id: 'l:' + e, type: 'living', e, k }))],
  games: [
    { id: 'home', emoji: '🏡', title: 'أين يعيش؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'home')) {
        const opts = shuffle([it.home, ...sample(HOME_KEYS.filter((k) => k !== it.home), Math.min(3, nOpts(api.level)) - 1)]);
        await api.choice({ stem: huge(it.e), prompt: [HOME_Q], options: opts.map((k) => ({ label: emo(HOMES[k][0]), value: k, aria: k })), answer: it.home, after: [HOMES[it.home][1]] });
      }
    } },
    { id: 'plantPart', emoji: '🌷', title: 'أجزاء النبات', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'part' || x.type === 'need')) {
        if (it.type === 'need') {
          const opts = shuffle([it.n.emoji, ...sample(NOT_NEEDS, Math.min(3, nOpts(api.level)) - 1)]);
          await api.choice({ stem: plantSVG(null), prompt: [NEED_Q], options: eOpts(opts), answer: it.n.emoji, after: [it.n.is] });
        } else {
          const opts = shuffle([it.p.id, ...sample(PLANT_PARTS.map((p) => p.id).filter((x) => x !== it.p.id), Math.min(3, nOpts(api.level)) - 1)]);
          await api.choice({ prompt: [it.p.where], hint: [it.p.where], options: opts.map((id) => ({ label: plantSVG(id), value: id, aria: id })), answer: it.p.id, after: [it.p.is] });
        }
      }
    } },
    { id: 'living', emoji: '🐾', title: 'نبات أم حيوان؟', async run(api) {
      for (const it of api.items(5, (x) => x.type === 'living')) {
        await api.choice({ stem: huge(it.e), prompt: [LIVING_Q], options: [{ label: emo('🌱'), value: 'plant', aria: 'نبات' }, { label: emo('🐾'), value: 'animal', aria: 'حيوان' }], answer: it.k, after: [LIVING_IS[it.k]] });
      }
    } },
  ],
});

// ===== ٣) الماء والطقس =====
registerSkill({
  domain: 'CG', area: 'unit', id: 'unit_world', emoji: '⛅', title: 'الماء والطقس', std: 'earth-science', themes: ['water', 'weather'],
  bank: () => [...WEAR.map((w) => ({ id: 'w:' + w.id, type: 'wear', w })), ...WEATHER_NAME.map((w) => ({ id: 'n:' + w.id, type: 'name', w })), ...WATER.map((s) => ({ id: 'tf:' + s.id, type: 'tf', s }))],
  games: [
    { id: 'wear', emoji: '☂️', title: 'ماذا نلبس؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'wear')) {
        const opts = shuffle([it.w.ans, ...sample(WEAR_POOL.filter((e) => e !== it.w.ans), nOpts(api.level) - 1)]);
        await api.choice({ stem: huge(it.w.emoji), prompt: [it.w.p], hint: [it.w.p], options: eOpts(opts), answer: it.w.ans });
      }
    } },
    { id: 'weatherName', emoji: '🌦️', title: 'كيف الجو؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'name')) {
        const opts = shuffle([it.w, ...sample(WEATHER_NAME.filter((x) => x.id !== it.w.id), nOpts(api.level) - 1)]);
        await api.choice({ prompt: [it.w.where], hint: [it.w.where], options: opts.map((x) => ({ label: emo(x.emoji), value: x.id, aria: x.id })), answer: it.w.id });
      }
    } },
    { id: 'water', emoji: '💧', title: 'صح أم لا؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'tf')) await tfQuestion(api, it.s);
    } },
  ],
});

// ===== ٤) الغذاء الصحي =====
const GROUP_ICON = { fruitveg: '🥗', dairy: '🥛', protein: '🍳', grain: '🌾' };
registerSkill({
  domain: 'HP', area: 'unit', id: 'unit_food', emoji: '🥕', title: 'الغذاء الصحي', std: 'nutrition', themes: ['food'],
  bank: () => [...HEALTHY.map((e) => ({ id: 'h:' + e, type: 'healthy', e })), ...Object.entries(FOOD_GROUPS).flatMap(([g, list]) => list.map((e) => ({ id: 'g:' + e, type: 'group', g, e }))), ...FOOD.map((s) => ({ id: 'tf:' + s.id, type: 'tf', s }))],
  games: [
    { id: 'healthy', emoji: '🥦', title: 'أيهما أفيد؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'healthy')) {
        await api.choice({ prompt: [HEALTHY_Q], options: eOpts(shuffle([it.e, rnd(TREATS)])), answer: it.e });
      }
    } },
    { id: 'group', emoji: '🧺', title: 'مجموعات الطعام', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'group')) {
        const gs = shuffle([it.g, ...sample(Object.keys(FOOD_GROUPS).filter((g) => g !== it.g), api.level <= 5 ? 1 : 2)]);
        await api.choice({ stem: huge(it.e), prompt: [FOOD_Q], options: gs.map((g) => ({ label: h('span', { class: 'basket' }, emo('🧺'), h('span', { class: 'rep' }, ...sample(FOOD_GROUPS[g].filter((e) => e !== it.e), 2))), value: g, aria: GROUP_ICON[g] })), answer: it.g });
      }
    } },
    { id: 'foodTF', emoji: '👍', title: 'صح أم لا؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'tf')) await tfQuestion(api, it.s);
    } },
  ],
});

// ===== ٥) الصحة والسلامة =====
registerSkill({
  domain: 'HP', area: 'unit', id: 'unit_health', emoji: '🧼', title: 'الصحة والنظافة والسلامة', std: 'health-safety', themes: ['health', 'safety', 'home'],
  bank: () => [...SAFETY.map((s) => ({ id: 'tf:' + s.id, type: 'tf', s })), ...range5().map((k) => ({ id: 'wash:' + k, type: 'wash', k }))],
  games: [
    { id: 'safeTF', emoji: '🦺', title: 'آمن أم خطر؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'tf')) await tfQuestion(api, it.s, { q: P3.safeQ, yes: P3.safeYes, no: P3.safeNo });
    } },
    { id: 'pickSafe', emoji: '✅', title: 'أيها آمن؟', async run(api) {
      for (const it of api.items(3, (x) => x.type === 'tf')) await pickTrue(api, it.s, SAFETY, P3.pickSafe);
    } },
    { id: 'wash', emoji: '👐', title: 'غسل اليدين', async run(api) {
      api.items(1, (x) => x.type === 'wash');
      const n = api.level <= 3 ? 3 : api.level <= 6 ? 4 : 5;
      const start = Math.floor(Math.random() * (WASH.length - n + 1));
      await order(api, { prompt: [WASH_Q], parts: WASH.slice(start, start + n).map((w) => ({ label: emo(w.emoji), say: w.p })) });
    } },
  ],
});
function range5() { return [0, 1, 2, 3, 4, 5]; }

// ===== ٦) وطني وأسرتي والمهن =====
registerSkill({
  domain: 'PS', area: 'unit', id: 'unit_society', emoji: '🇸🇦', title: 'وطني وأسرتي والمهن', std: 'social-studies', themes: ['homeland', 'family', 'jobs'],
  bank: () => [...JOBS.map((j) => ({ id: 'j:' + j.id, type: 'job', j })), ...JOBS.map((j) => ({ id: 't:' + j.id, type: 'tool', j })), ...HOMELAND.map((x) => ({ id: 'hl:' + x.id, type: 'land', x })),
    ...HOMELAND_TF.map((s) => ({ id: 'htf:' + s.id, type: 'landtf', s })), ...FAMILY.map((f) => ({ id: 'f:' + f.id, type: 'family', f }))],
  games: [
    { id: 'jobs', emoji: '👩‍⚕️', title: 'من يعمل هذا؟', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'job' || x.type === 'tool')) {
        const opts = shuffle([it.j, ...sample(JOBS.filter((x) => x.id !== it.j.id), nOpts(api.level) - 1)]);
        await api.choice({ stem: it.type === 'tool' ? huge(it.j.tool) : null, prompt: [it.type === 'tool' ? TOOL_Q : it.j.q], hint: it.type === 'tool' ? [] : [it.j.q],
          options: opts.map((x) => ({ label: emo(x.emoji), value: x.id, aria: x.id })), answer: it.j.id, after: [it.j.is] });
      }
    } },
    { id: 'homeland', emoji: '🇸🇦', title: 'وطني', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'land' || x.type === 'landtf')) {
        if (it.type === 'landtf') { await tfQuestion(api, it.s); continue; }
        const opts = shuffle([it.x.ans, ...sample(it.x.wrong, Math.min(3, nOpts(api.level)) - 1)]);
        await api.choice({ prompt: [it.x.q], hint: [it.x.q], options: eOpts(opts), answer: it.x.ans, after: [it.x.is] });
      }
    } },
    { id: 'family', emoji: '👨‍👩‍👧', title: 'أسرتي', async run(api) {
      for (const it of api.items(4, (x) => x.type === 'family')) {
        const opts = shuffle([it.f, ...sample(FAMILY.filter((x) => x.id !== it.f.id), nOpts(api.level) - 1)]);
        await api.choice({ prompt: [it.f.where], hint: [it.f.where], options: opts.map((x) => ({ label: emo(x.emoji), value: x.id, aria: x.id })), answer: it.f.id });
      }
    } },
  ],
});
void MA;
