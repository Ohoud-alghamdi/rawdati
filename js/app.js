// «روضتي» — التطبيق الرئيسي
import * as db from './db.js';
import * as audio from './audio.js';
import { G, AR } from './speech.js';
import { h, $, TEST } from './ui.js';
import { mountTeacher } from './teacher.js';
import { startEmojiArt } from './emoji-art.js';
import { VERSION } from './version.js';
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
import { runSession, STATIONS, stopBreakTimer, circle, story, moveBreak, weekTheme } from './session.js';
import { gardenScreen, listenScreen, loadQuran } from './quran.js';
import { QURAN_DEFAULT } from './quran-logic.js';
import { gate, dashboard, SETTINGS_DEFAULT } from './parent.js';
import { toAr } from './ui.js';
import { W } from './speech.js';
import { hud, worldMap, levelPath, treasure, album, wardrobe, LANDS, avatar, tripIntro, tripEnd } from './world.js';

const app = $('#app');
let screenToken = 0;

async function boot() {
  await Promise.all([db.load('settings', SETTINGS_DEFAULT), db.load('progress', PROGRESS_DEFAULT), db.load('quran', QURAN_DEFAULT), audio.init(), loadQuran()]);
  if ('serviceWorker' in navigator && !TEST) {
    // عند وصول إصدار جديد: يُعاد تحميل الصفحة مرة واحدة فيظهر التحديث مباشرة
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    }).catch(() => {});
  }
  startEmojiArt(document.body);
  window.__app = { go, SKILLS, AREAS, db, engine, audio };
  startScreen();
}

function shell({ back = true, parentBtn = false, scene = '' } = {}) {
  screenToken++;
  app.innerHTML = '';
  app.className = 'world ' + scene;
  window.scrollTo(0, 0);
  const { bar, bump } = hud(go, { back, parentBtn });
  const teach = h('div', { class: 'teacher-area' });
  const main = h('main', { class: 'main' });
  bar.insertBefore(teach, bar.children[1]);
  app.append(bar, main);
  mountTeacher(teach);
  return { main, head: bar, bumpStar: bump, token: screenToken };
}

function startScreen() {
  app.innerHTML = '';
  app.className = 'world start-scene';
  const b = h('button', { class: 'start-btn no-em', 'aria-label': 'ابدئي', 'data-nav': 'start', html: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 9 L31 20 L14 31 Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/></svg>' });
  b.addEventListener('click', () => { audio.unlock(); go('home', { greet: true }); });
  app.append(h('div', { class: 'start' },
    h('div', { class: 'logo' }, h('span', { class: 'l1' }, 'روضتي'), h('span', { class: 'spark' }, '✨')),
    avatar(150), b,
    h('div', { class: 'ver', dir: 'ltr' }, 'v ' + VERSION),
    h('div', { class: 'hills', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))));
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
    const { main } = shell({ back: false, parentBtn: true, scene: 'map-scene' });
    worldMap(main, go, weekTheme());
    if (greet) audio.prompt(G.hello, W.map); else audio.prompt(W.mapShort);
  },
  async area({ area }) {
    const land = LANDS.find((l) => l.id === area);
    const { main } = shell({ scene: 'land-scene bg-' + (land?.bg || 'rose') });
    const extra = area === 'english' ? [{ label: '📖', name: 'Learn', ltr: true, attrs: { 'data-nav': 'learnTopics', 'aria-label': 'تعلّمي الإنجليزي' }, onclick: () => go('learnTopics') }] : [];
    levelPath(main, area, go, { extra });
    if (area === 'safety') main.querySelectorAll('[data-skill=safety_body]').forEach((n) => n.append(beltSVG(beltOf(engine.skillState('safety_body').level).color, 34)));
    audio.prompt(land?.say || G.pickGame);
  },
  async learnTopics() {
    const { main } = shell({ scene: 'play-scene' });
    topicsGrid(main, go);
  },
  async learn({ topic }) {
    const { main } = shell({ scene: 'play-scene' });
    runLesson(main, topic, go);
  },
  async play({ skill, game, level, fromParent }) {
    const { main, bumpStar, token } = shell({ scene: 'play-scene' });
    const stage = h('div', { class: 'play' });
    main.append(stage);
    const res = await playRound(stage, skill, { gameId: game, level, onStar: bumpStar });
    if (token !== screenToken) return;
    stage.innerHTML = '';
    const end = h('div', { class: 'round-end' });
    stage.append(end);
    await treasure(end, { stars: res.stars, levelUp: res.change > 0 });
    if (token !== screenToken) return;
    const again = h('button', { class: 'tile primary', 'data-nav': 'again', 'aria-label': 'جولة أخرى', onclick: () => go('play', { skill, game: fromParent ? game : undefined, level: fromParent ? level : undefined, fromParent }) }, h('span', { class: 'emoji' }, '🔁'));
    const back = SKILLS[skill]?.area;
    const home = h('button', { class: 'tile', 'data-nav': fromParent ? 'parent' : 'home', onclick: () => go(fromParent ? 'parentIn' : back ? 'area' : 'home', { area: back }) }, h('span', { class: 'emoji' }, fromParent ? '🔒' : '🗺️'));
    end.append(h('div', { class: 'tiles two' }, again, home));
    audio.prompt(G.again);
  },
  async session() {
    const { main, bumpStar, token } = shell({ scene: 'play-scene' });
    { const intro = h('div', { class: 'play' }); main.append(intro); await tripIntro(intro, weekTheme()); intro.remove(); if (token !== screenToken) return; }
    const path = h('div', { class: 'path' }, ...STATIONS.map((s) => h('span', { class: 'node' + (s.available ? '' : ' off'), 'data-st': s.id }, s.emoji)));
    const stage = h('div', { class: 'play' });
    main.append(path, stage);
    const done = await runSession(stage, { onStar: bumpStar, onStation: (id) => path.querySelectorAll('.node').forEach((n) => { n.classList.toggle('cur', n.dataset.st === id); if (n.dataset.st === id) n.classList.add('seen'); }) });
    if (token !== screenToken || !done) return;
    const end = h('div', { class: 'round-end' });
    stage.append(end);
    await tripEnd();
    await treasure(end, { stars: 0 });
    if (token !== screenToken) return;
    stage.append(h('div', { class: 'tiles two' }, h('button', { class: 'tile', 'data-nav': 'home', onclick: () => go('home') }, h('span', { class: 'emoji' }, '🗺️'))));
  },
  async garden() {
    const { main } = shell({ scene: 'play-scene' });
    const stage = h('div', { class: 'play' });
    main.append(stage);
    await gardenScreen(stage, { onListen: (n) => go('listen', { n }) });
  },
  async listen({ n }) {
    const { main, token } = shell({ scene: 'play-scene' });
    const stage = h('div', { class: 'play' });
    main.append(stage);
    await listenScreen(stage, n);
    if (token === screenToken) stage.append(h('div', { class: 'tiles two' }, h('button', { class: 'tile', 'data-nav': 'garden', onclick: () => go('garden') }, h('span', { class: 'emoji' }, '🌷'))));
  },
  async story() {
    const { main, token } = shell({ scene: 'play-scene' });
    const stage = h('div', { class: 'play' });
    main.append(stage);
    await story(stage);
    if (token === screenToken) stage.append(h('div', { class: 'tiles two' }, h('button', { class: 'tile', 'data-nav': 'home', onclick: () => go('home') }, h('span', { class: 'emoji' }, '🗺️'))));
  },
  async album() {
    const { main } = shell({ scene: 'album-scene' });
    album(main);
  },
  async wardrobe() {
    const s = shell({ scene: 'wardrobe-scene' });
    wardrobe(s.main, s.bumpStar);
  },
  async parent() {
    const ok = await gate();
    if (ok) go('parentIn'); else if (!app.querySelector('header')) go('home');
  },
  async parentIn() {
    screenToken++;
    app.innerHTML = ''; app.className = '';
    const root = h('div', { class: 'parent' });
    app.append(root);
    await dashboard(root, { playGame: (skill, game, level) => go('play', { skill, game, level, fromParent: true }), goHome: () => go('home') });
  },
};

boot();
