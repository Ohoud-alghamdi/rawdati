// محرك المهارات: المستويات (١–١٠) بالإتقان، وعدم التكرار، وتناوب المديح.
import * as db from './db.js';
import * as audio from './audio.js';
import { PRAISE, ENCOURAGE } from './speech.js';
import { shuffle } from './ui.js';

export const SKILLS = {};
export const AREAS = {};
export function registerSkill(s) {
  if (!s.games || s.games.length < 3) throw new Error('كل مهارة تحتاج ٣ ألعاب على الأقل: ' + s.id);
  SKILLS[s.id] = s; (AREAS[s.area] ||= []).push(s.id);
}
export const PROGRESS_DEFAULT = { skills: {}, seen: {}, bags: {}, last: {}, stars: 0, rotation: {} };
const P = () => db.state('progress');

export function skillState(id) {
  const p = P();
  return (p.skills[id] ||= { level: 1, clean: 0, fail: 0, stars: 0, plays: 0, last: null });
}

// القاعدة: يصعد المستوى بعد جولتين متتاليتين بلا أخطاء، وينزل بعد جولتين متتاليتين فيهما أخطاء.
export function applyRound(st, mistakes) {
  let change = 0;
  if (mistakes === 0) {
    st.fail = 0; st.clean++;
    if (st.clean >= 2) { if (st.level < 10) { st.level++; change = 1; } st.clean = 0; }
  } else {
    st.clean = 0; st.fail++;
    if (st.fail >= 2) { if (st.level > 1) { st.level--; change = -1; } st.fail = 0; }
  }
  return change;
}
export function recordRound(skillId, mistakes, stars) {
  const st = skillState(skillId);
  const change = applyRound(st, mistakes);
  st.plays++; st.stars += stars; st.last = new Date().toISOString();
  P().stars += stars;
  db.save('progress');
  return change;
}

// اختيار الأمثلة: الأقدم مشاهدةً أولاً (وما لم يُشاهد أبداً قبل الجميع).
// بهذا لا يُعاد مثال قبل المرور على كل أمثلة المستوى، حتى بين الأيام (الحالة محفوظة في IndexedDB).
export const MAX_USES = 3;
// كم مثالاً بقي لم يُستعمل ٣ مرات في مستوى المهارة الحالي (يظهر في لوحة الأم)
export function freshLeft(skillId, level) {
  const uses = (P().uses || {})[skillId] || {};
  const pool = SKILLS[skillId].bank(level);
  return { left: pool.filter((it) => (uses[it.id] || 0) < MAX_USES).length, total: pool.length };
}

export function pickItems(skillId, level, n, filter) {
  const skill = SKILLS[skillId];
  let pool = skill.bank(level);
  if (filter) pool = pool.filter(filter);
  const p = P();
  let seen = p.seen[skillId];
  if (!seen || Array.isArray(seen)) seen = p.seen[skillId] = {}; // id -> رقم آخر مشاهدة
  p.tick = p.tick || 0;
  const focus = (db.state('settings')?.focus || []);
  const isFocus = (it) => focus.length && it.letters && it.letters.some((l) => focus.includes(l));
  // كل مثال يُعرض ٣ مرات على الأكثر: ما بلغ ٣ مرات يتأخر دائماً، وما دونه بالترتيب «الأقدم ظهوراً أولاً»
  const uses = ((p.uses ||= {})[skillId] ||= {});
  const capped = (it) => ((uses[it.id] || 0) >= MAX_USES ? 1 : 0);
  const lru = (list) => list.map((it) => ({ it, u: capped(it), t: seen[it.id] ?? -1, r: Math.random() })).sort((a, b) => a.u - b.u || a.t - b.t || a.r - b.r);
  // حروف التركيز (يختارها الأهل) تظهر أكثر: ٦٠٪ من الاختيارات تأتي منها، بترتيب «الأقدم أولاً» أيضاً
  const focusPool = pool.filter(isFocus);
  const out = [];
  for (let k = 0; k < Math.min(n, pool.length); k++) {
    const src = focusPool.length >= 3 && Math.random() < 0.6 ? focusPool : pool;
    const next = lru(src.filter((it) => !out.includes(it)))[0] || lru(pool.filter((it) => !out.includes(it)))[0];
    if (!next) break;
    out.push(next.it); seen[next.it.id] = ++p.tick; uses[next.it.id] = (uses[next.it.id] || 0) + 1;
  }
  db.save('progress');
  return out;
}

// اختيار نوع اللعبة: لا تتكرر نفس اللعبة ورا بعض
export function nextGame(skillId) {
  const skill = SKILLS[skillId];
  const p = P();
  const last = p.last[skillId];
  const opts = skill.games.filter((g) => g.id !== last);
  const g = opts[Math.floor(Math.random() * opts.length)];
  p.last[skillId] = g.id;
  return g;
}

// كيس عشوائي بلا تكرار متتالٍ
function fromBag(name, list) {
  const p = P();
  let bag = p.bags[name];
  if (!bag || !bag.q.length) {
    let q = shuffle(list.map((_, i) => i));
    if (bag && q[0] === bag.prev) q.push(q.shift());
    bag = p.bags[name] = { q, prev: bag ? bag.prev : null };
  }
  const i = bag.q.shift(); bag.prev = i; db.save('progress');
  return list[i];
}
export const praise = () => fromBag('praise', PRAISE);
export const encourage = () => fromBag('enc', ENCOURAGE);

// المهارة التالية في محطة ما (تدوير على مهارات القسم)
export function nextSkill(area) {
  const ids = AREAS[area] || [];
  const p = P();
  const i = ((p.rotation[area] ?? -1) + 1) % ids.length;
  p.rotation[area] = i; db.save('progress');
  return ids[i];
}
export const audioRef = audio;
