// «روضتي» — التطبيق الرئيسي
import * as db from './db.js';
import * as audio from './audio.js';
import { G, AR } from './speech.js';
import { h, $, TEST } from './ui.js';
import { mountTeacher } from './teacher.js';
import * as engine from './engine.js';
import { PROGRESS_DEFAULT, SKILLS, AREAS } from './engine.js';
import './games/arabic.js';
import './games/math.js';
import './games/english.js';
import './games/units.js';
import './games/islamic.js';
import './games/safety.js';
import './games/art.js';
import { beltOf, beltSVG } from './games/safety.js';
import { topicsGrid, runLesson } from './learn-en.js';
import { playRound } from './games/kit.js';
import { runSession, STATIONS, stopBreakTimer, circle, story, moveBreak } from './session.js';
import { gardenScreen, listenScreen, loadQuran } from './quran.js';
import { QURAN_DEFAULT } from './quran-logic.js';
import { gate, dashboard, SETTINGS_DEFAULT } from './parent.js';
import { toAr } from './ui.js';

const app = $('#app');
let screenToken = 0;

async function boot() {
  await Promise.all([db.load('settings', SETTINGS_DEFAULT), db.load('progress', PROGRESS_DEFAULT), db.load('quran', QURAN_DEFAULT), audio.init(), loadQuran()]);
  if ('serviceWorker' in navigator && !TEST) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__app = { go, SKILLS, AREAS, db, engine, audio };
  startScreen();
}

function shell({ title = '', back = true, parentBtn = false } = {}) {
  screenToken++;
  app.innerHTML = '';
  const stars = h('span', { class: 'stars', 'aria-label': 'النجوم' }, '⭐ ' + toAr(db.state('progress').stars));
  const head = h('header', { class: 'top' },
    back ? h('button', { class: 'icon-btn', 'aria-label': 'الرئيسية', 'data-nav': 'home', onclick: () => go('home') }, '🏠') : h('span', { class: 'brand' }, 'روضتي'),
    h('span', { class: 'title' }, title), stars,
    parentBtn ? h('button', { class: 'icon-btn small', 'aria-label': 'لوحة الأم', 'data-nav': 'parent', onclick: () => go('parent') }, '🔒') : null);
  const teach = h('div', { class: 'teacher-area' });
  const main = h('main', { class: 'main' });
  app.append(head, teach, main);
  mountTeacher(teach);
  const bumpStar = () => { stars.textContent = '⭐ ' + toAr(db.state('progress').stars); stars.classList.remove('bump'); void stars.offsetWidth; stars.classList.add('bump'); };
  return { main, head, bumpStar, token: screenToken };
}

function startScreen() {
  app.innerHTML = '';
  const b = h('button', { class: 'start-btn', 'aria-label': 'ابدئي', 'data-nav': 'start' }, '▶');
  b.addEventListener('click', () => { audio.unlock(); go('home', { greet: true }); });
  app.append(h('div', { class: 'start' }, h('h1', {}, 'روضتي'), b));
}

export async function go(name, params = {}) {
  audio.stop();
  if (name !== 'session') stopBreakTimer();
  window.__screen = name;
  const S = SCREENS[name];
  await S(params);
}

const SCREENS = {
  async home({ greet } = {}) {
    const name = db.state('settings').childName;
    const { main } = shell({ title: name ? `روضة ${name}` : '', back: false, parentBtn: true });
    const tile = (id, emoji, cls, fn) => h('button', { class: 'tile ' + cls, 'data-nav': id, 'aria-label': id, onclick: () => { audio.unlock(); fn(); } }, h('span', { class: 'emoji' }, emoji));
    main.append(h('div', { class: 'tiles' },
      tile('session', '🌞', 'primary', () => go('session')),
      tile('garden', '🌷', '', () => go('garden')),
      ...[['arabic', 'أ ب ت'], ['math', '١ ٢ ٣'], ['english', 'A B C']].map(([area, label]) => h('button', { class: 'tile', 'data-nav': area, 'aria-label': area, onclick: () => { audio.unlock(); go('area', { area }); } }, h('span', { class: 'glyph-tile' + (area === 'english' ? ' en' : ''), dir: area === 'english' ? 'ltr' : null }, label))),
      ...[['unit', '🧭'], ['islamic', '🕌'], ['safety', '💖'], ['art', '🎨']].map(([area, e]) => tile(area, e, '', () => go('area', { area }))),
      tile('story', '📚', '', () => go('story'))));
    if (greet) audio.prompt(G.hello);
  },
  async area({ area }) {
    const { main } = shell({ title: '' });
    const grid = h('div', { class: 'tiles skills area-' + area });
    // قسم «تعلّمي الإنجليزي»: دروس قبل الألعاب
    if (area === 'english') grid.append(h('button', { class: 'tile primary learn-tile', 'data-nav': 'learnTopics', 'aria-label': 'تعلّمي الإنجليزي', onclick: () => { audio.unlock(); go('learnTopics'); } },
      h('span', { class: 'emoji' }, '📖'), h('span', { class: 'glyph-tile en', dir: 'ltr' }, 'Learn')));
    for (const id of AREAS[area] || []) grid.append(h('button', { class: 'tile', 'data-skill': id, 'aria-label': SKILLS[id].title, onclick: () => go('play', { skill: id }) }, h('span', { class: 'glyph-tile' }, SKILLS[id].emoji),
      id === 'safety_body' ? beltSVG(beltOf(engine.skillState(id).level).color, 40) : null));
    main.append(grid);
    audio.prompt(G.pickGame);
  },
  async learnTopics() {
    const { main } = shell({ title: '' });
    topicsGrid(main, go);
  },
  async learn({ topic }) {
    const { main } = shell({ title: '' });
    runLesson(main, topic, go);
  },
  async play({ skill, game, level, fromParent }) {
    const { main, bumpStar, token } = shell({ title: '' });
    const stage = h('div', { class: 'play' });
    main.append(stage);
    const res = await playRound(stage, skill, { gameId: game, level, onStar: bumpStar });
    if (token !== screenToken) return;
    stage.innerHTML = '';
    const again = h('button', { class: 'tile primary', 'data-nav': 'again', 'aria-label': 'جولة أخرى', onclick: () => go('play', { skill, game: fromParent ? game : undefined, level: fromParent ? level : undefined, fromParent }) }, h('span', { class: 'emoji' }, '🔁'));
    const home = h('button', { class: 'tile', 'data-nav': fromParent ? 'parent' : 'home', onclick: () => go(fromParent ? 'parentIn' : 'home') }, h('span', { class: 'emoji' }, fromParent ? '🔒' : '🏠'));
    stage.append(h('div', { class: 'round-end' }, h('div', { class: 'big-emoji' }, res.change > 0 ? '🏆' : '⭐'), h('div', { class: 'tiles two' }, again, home)));
    audio.prompt(G.again);
  },
  async session() {
    const { main, bumpStar, token } = shell({ title: '' });
    const path = h('div', { class: 'path' }, ...STATIONS.map((s) => h('span', { class: 'node' + (s.available ? '' : ' off'), 'data-st': s.id }, s.emoji)));
    const stage = h('div', { class: 'play' });
    main.append(path, stage);
    const done = await runSession(stage, { onStar: bumpStar, onStation: (id) => path.querySelectorAll('.node').forEach((n) => { n.classList.toggle('cur', n.dataset.st === id); if (n.dataset.st === id) n.classList.add('seen'); }) });
    if (token !== screenToken || !done) return;
    stage.append(h('div', { class: 'tiles two' }, h('button', { class: 'tile', 'data-nav': 'home', onclick: () => go('home') }, h('span', { class: 'emoji' }, '🏠'))));
  },
  async garden() {
    const { main } = shell({ title: '' });
    const stage = h('div', { class: 'play' });
    main.append(stage);
    await gardenScreen(stage, { onListen: (n) => go('listen', { n }) });
  },
  async listen({ n }) {
    const { main, token } = shell({ title: '' });
    const stage = h('div', { class: 'play' });
    main.append(stage);
    await listenScreen(stage, n);
    if (token === screenToken) stage.append(h('div', { class: 'tiles two' }, h('button', { class: 'tile', 'data-nav': 'garden', onclick: () => go('garden') }, h('span', { class: 'emoji' }, '🌷'))));
  },
  async story() {
    const { main, token } = shell({ title: '' });
    const stage = h('div', { class: 'play' });
    main.append(stage);
    await story(stage);
    if (token === screenToken) stage.append(h('div', { class: 'tiles two' }, h('button', { class: 'tile', 'data-nav': 'home', onclick: () => go('home') }, h('span', { class: 'emoji' }, '🏠'))));
  },
  async parent() {
    const ok = await gate();
    if (ok) go('parentIn'); else if (!app.querySelector('header')) go('home');
  },
  async parentIn() {
    screenToken++;
    app.innerHTML = '';
    const root = h('div', { class: 'parent' });
    app.append(root);
    await dashboard(root, { playGame: (skill, game, level) => go('play', { skill, game, level, fromParent: true }), goHome: () => go('home') });
  },
};

boot();
