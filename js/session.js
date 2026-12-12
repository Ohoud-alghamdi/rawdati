// الجلسة اليومية: محطات قصيرة (٣–٥ دقائق) وبينها «قومي وقلّدي»، وتذكير بالاستراحة بعد المدة المحددة.
import * as db from './db.js';
import * as audio from './audio.js';
import { CIRCLE, SESSION, MOVES, STORY, DUA, G, NUM, QURAN } from './speech.js';
import { THEMES } from './data/arabic.js';
import { h, sleep, TEST, toAr, confetti, shuffle } from './ui.js';
import { playRound } from './games/kit.js';
import { nextSkill, SKILLS } from './engine.js';
import * as L from './quran-logic.js';
import { listenScreen, loadQuran, gardenScreen } from './quran.js';

// المحطات بالترتيب. available=false → تظهر «قريباً» ولا تدخل الجلسة في المرحلة الأولى.
export const STATIONS = [
  { id: 'circle', emoji: '🌞', min: 2, available: true },
  { id: 'quran', emoji: '📖', min: 4, available: true },
  { id: 'arabic', emoji: 'أ', min: 4, available: true },
  { id: 'math', emoji: '🔢', min: 3, available: true },
  { id: 'english', emoji: '🔤', min: 3, available: true },
  { id: 'unit', emoji: '🧭', min: 3, available: true },
  { id: 'art', emoji: '🎨', min: 3, available: true },
  { id: 'story', emoji: '📚', min: 3, available: true },
];

// موضوع الأسبوع: يختاره الأهل، وإلا يدور أسبوعياً
export function weekTheme() {
  const s = db.state('settings');
  if (s.theme && s.theme !== 'auto') return THEMES.find((t) => t.id === s.theme) || THEMES[0];
  const week = Math.floor((Date.now() / 864e5 + 4) / 7); // الأسبوع يبدأ الأحد
  return THEMES[week % THEMES.length];
}

// عنصر لم يُعرض منذ أطول مدة (بدون تكرار حتى بين الأيام)
function fresh(key, list, prefer) {
  const p = db.state('progress');
  let seen = p.seen[key];
  if (!seen || Array.isArray(seen)) seen = p.seen[key] = {};
  p.tick = p.tick || 0;
  const ranked = list.map((x) => ({ x, t: seen[x.id] ?? -1, f: prefer && prefer(x) ? 0 : 1, r: Math.random() }))
    .sort((a, b) => a.t - b.t || a.f - b.f || a.r - b.r);
  // نفضّل موضوع الأسبوع فقط بين العناصر التي لم تُشاهد بعد في الدورة الحالية
  const minT = ranked[0].t;
  const pick = ranked.filter((y) => y.t === minT || (minT === -1 && y.t === -1)).sort((a, b) => a.f - b.f || a.r - b.r)[0].x;
  seen[pick.id] = ++p.tick; db.save('progress');
  return pick;
}

// ---------- تذكير الاستراحة ----------
let breakTimer = null;
export function startBreakTimer() {
  clearTimeout(breakTimer);
  const min = db.state('settings').breakMin || 25;
  breakTimer = setTimeout(showBreak, (window.__breakMs ?? min * 60000));
}
export function stopBreakTimer() { clearTimeout(breakTimer); }
async function showBreak() {
  const ov = h('div', { class: 'overlay break', 'data-break': '1' }, h('div', { class: 'break-box' }, h('div', { class: 'big-emoji' }, '🧃🌿'),
    h('button', { class: 'btn', onclick: () => ov.remove() }, '👍')));
  document.body.append(ov);
  await audio.say(G.breakTime);
}

// ---------- قومي وقلّدي ----------
export async function moveBreak(root) {
  const m = fresh('moves', MOVES);
  root.innerHTML = '';
  const ring = h('div', { class: 'move-timer' });
  root.append(h('div', { class: 'move' }, h('div', { class: 'move-emoji' }, m.emoji), ring));
  await audio.prompt(SESSION.move, m.p);
  const secs = TEST ? 0 : 12;
  for (let s = secs; s > 0; s--) { ring.textContent = toAr(s); await sleep(1000); if (!root.isConnected) return; }
  await audio.say(SESSION.moveDone);
}

// ---------- الحلقة الصباحية ----------
export async function circle(root) {
  root.innerHTML = '';
  const box = h('div', { class: 'circle' });
  root.append(box);
  const now = new Date();
  await audio.prompt(CIRCLE.morning);
  // اليوم والتاريخ
  const dayName = new Intl.DateTimeFormat('ar-SA', { weekday: 'long' }).format(now);
  let hd = 1, hm = 1, hijriTxt = '';
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric' }).formatToParts(now);
    hd = +parts.find((p) => p.type === 'day').value; hm = +parts.find((p) => p.type === 'month').value;
    hijriTxt = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  } catch {}
  const gregTxt = new Intl.DateTimeFormat('ar-SA-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  box.append(h('div', { class: 'cal' }, h('div', { class: 'cal-day' }, dayName), h('div', { class: 'cal-num' }, toAr(hd)), h('div', {}, hijriTxt), h('div', { class: 'muted' }, gregTxt)));
  await audio.say(CIRCLE.day[now.getDay()], CIRCLE.hijriIntro, NUM[hd], CIRCLE.hmonth[hm - 1], CIRCLE.gregIntro, NUM[now.getDate()], CIRCLE.gmonth[now.getMonth()]);
  // الطقس
  box.innerHTML = '';
  await askChoice(box, CIRCLE.weatherQ, CIRCLE.weather, 'weather');
  // المشاعر
  box.innerHTML = '';
  await askChoice(box, CIRCLE.feelQ, CIRCLE.feel, 'feel');
  // موضوع الأسبوع
  const th = weekTheme();
  box.innerHTML = '';
  box.append(h('div', { class: 'theme-card' }, h('div', { class: 'big-emoji' }, th.emoji)));
  await audio.prompt(CIRCLE.theme[th.id]);
}
function askChoice(box, q, list, key) {
  return new Promise((resolve) => {
    const grid = h('div', { class: 'opts emoji-opts' });
    for (const o of list) grid.append(h('button', { class: 'opt', 'data-ok': TEST ? '1' : null, 'aria-label': o.id, onclick: async (e) => {
      audio.unlock();
      grid.querySelectorAll('button').forEach((b) => (b.disabled = true));
      e.currentTarget.classList.add('right');
      const log = db.state('progress'); (log.circle ||= {})[L.isoToday()] = { ...(log.circle[L.isoToday()] || {}), [key]: o.id }; db.save('progress');
      await audio.say(o.p); resolve(o.id);
    } }, h('span', { class: 'emoji' }, o.emoji)));
    box.append(grid);
    audio.prompt(q);
  });
}

// ---------- القصة ودعاء الختام ----------
export async function story(root) {
  const th = weekTheme();
  const s = fresh('stories', STORY, (x) => x.theme === th.id);
  root.innerHTML = '';
  const scene = h('div', { class: 'story-scene' });
  root.append(scene);
  scene.append(h('div', { class: 'big-emoji' }, '📚'));
  await audio.prompt(s.titleP);
  for (const ln of s.lines) {
    scene.innerHTML = '';
    scene.append(h('div', { class: 'big-emoji pop' }, ln.emoji), h('p', { class: 'story-line' }, ln.p.t));
    await audio.say(ln.p);
    if (!root.isConnected) return;
  }
  await dua(root);
}
export async function dua(root) {
  root.innerHTML = '';
  root.append(h('div', { class: 'story-scene' }, h('div', { class: 'big-emoji' }, '🤲'), h('p', { class: 'story-line dua' }, DUA.text.t)));
  await audio.prompt(DUA.intro, DUA.text);
}

// ---------- محطة القرآن ----------
export async function quranStation(root) {
  await loadQuran();
  const q = db.state('quran');
  const settings = db.state('settings');
  const t = L.todayTasks(q, (await loadQuran()).suras, settings.newPerDay || 2);
  if (t.newWork) {
    await audio.say(QURAN.todayNew, QURAN.suraName[t.newWork.n]);
    await listenScreen(root, t.newWork.n, { from: t.newWork.from, to: t.newWork.to, reps: Math.max(2, settings.ayahReps || 2) });
  }
  if (t.reviews.length) {
    const n = t.reviews[0];
    await audio.say(QURAN.todayReview, QURAN.suraName[n]);
    await listenScreen(root, n, { reps: 1 });
  }
  L.markActive(q); db.save('quran');
  await gardenScreen(root);
  await audio.idle();
  await sleep(TEST ? 0 : 2500);
}

// ---------- محطة مجال (عربي، رياضيات، إنجليزي) ----------
export async function areaStation(root, area, minutes, onStar) {
  const end = Date.now() + (TEST ? 0 : minutes * 60000);
  let rounds = 0;
  do {
    const sk = nextSkill(area);
    await playRound(root, sk, { onStar });
    rounds++;
  } while (Date.now() < end && root.isConnected && rounds < (area === 'arabic' ? 4 : 3));
}

// ---------- محطة الوحدة: مهارة موضوع الأسبوع، ثم جولة تربية إسلامية أو أمان بالتناوب يومياً ----------
export function themeSkill(theme = weekTheme()) {
  return Object.values(SKILLS).find((s) => s.area === 'unit' && (s.themes || []).includes(theme.id))?.id || nextSkill('unit');
}
export async function unitStation(root, onStar) {
  await playRound(root, themeSkill(), { onStar });
  if (!root.isConnected) return;
  const day = Math.floor(Date.now() / 864e5);
  await playRound(root, nextSkill(day % 2 ? 'islamic' : 'safety'), { onStar });
}
// ---------- محطة الفن: نشاط فني واحد (لا توجد إجابة خاطئة) ----------
export async function artStation(root, onStar) {
  await playRound(root, 'art_studio', { onStar });
}

// ---------- تشغيل الجلسة ----------
export async function runSession(root, { onStar, onStation } = {}) {
  startBreakTimer();
  const stations = STATIONS.filter((s) => s.available);
  await audio.prompt(SESSION.start);
  for (let i = 0; i < stations.length; i++) {
    const st = stations[i];
    onStation && onStation(st.id);
    root.innerHTML = '';
    root.append(h('div', { class: 'station-intro' }, h('div', { class: 'big-emoji' }, st.emoji)));
    await audio.prompt(SESSION.station[st.id]);
    if (st.id === 'circle') await circle(root);
    if (st.id === 'quran') await quranStation(root);
    if (['arabic', 'math', 'english'].includes(st.id)) await areaStation(root, st.id, st.min, onStar);
    if (st.id === 'unit') await unitStation(root, onStar);
    if (st.id === 'art') await artStation(root, onStar);
    if (st.id === 'story') await story(root);
    if (!root.isConnected) return false;
    if (i < stations.length - 1) await moveBreak(root);
  }
  const q = db.state('quran'); L.markActive(q); await db.saveNow('quran');
  const p = db.state('progress'); (p.sessions ||= []).push(L.isoToday()); await db.saveNow('progress');
  root.innerHTML = '';
  root.append(h('div', { class: 'station-intro' }, h('div', { class: 'big-emoji' }, '🏆')));
  confetti(document.body, 40);
  await audio.prompt(SESSION.end);
  stopBreakTimer();
  return true;
}
export { SKILLS };
