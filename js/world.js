// عالم اللعبة: خريطة المغامرة، وطريق المستويات، وصندوق الكنز، وألبوم الملصقات، وخزانة البطلة.
// كل الرسوم أصلية (SVG/CSS + إيموجي)، ولا شيء من ألعاب موجودة.
import * as db from './db.js';
import * as audio from './audio.js';
import { G, W } from './speech.js';
import { h, toAr, confetti, rnd, TEST, sleep } from './ui.js';
import { SKILLS, AREAS, skillState } from './engine.js';
import { ISLAND_ART, balloonSVG, themeIsland } from './islands.js';
import { emojiSrc } from './emoji-art.js';
import { TRIP } from './speech.js';

const P = () => db.state('progress');
export const wallet = () => Math.max(0, (P().stars || 0) - (P().spent || 0));

// ---------- الأراضي ----------
export const LANDS = [
  { id: 'arabic', nav: 'area', home: '🏰', sign: 'أ ب ت', bg: 'rose', say: W.landArabic },
  { id: 'math', nav: 'area', home: '🎠', sign: '١ ٢ ٣', bg: 'sky', say: W.landMath },
  { id: 'garden', nav: 'garden', home: '🌷', sign: '📖', bg: 'mint', say: null },
  { id: 'english', nav: 'area', home: '🎡', sign: 'ABC', bg: 'lilac', say: W.landEnglish, ltr: true },
  { id: 'unit', nav: 'area', home: '🌳', sign: '🔍', bg: 'leaf', say: W.landUnit },
  { id: 'islamic', nav: 'area', home: '🕌', sign: '🤲', bg: 'sand', say: W.landIslamic },
  { id: 'safety', nav: 'area', home: '🥋', sign: '💪', bg: 'peach', say: W.landSafety },
  { id: 'art', nav: 'area', home: '🎨', sign: '🖍️', bg: 'sun', say: W.landArt },
  { id: 'story', nav: 'story', home: '📚', sign: '🌙', bg: 'night', say: null },
];

// نجوم الإتقان (٠–٣) من المستوى ١–١٠
export const starsOf = (level) => (level >= 8 ? 3 : level >= 4 ? 2 : level >= 2 ? 1 : 0);
function landStars(area) {
  const ids = AREAS[area] || [];
  if (!ids.length) return 0;
  const avg = ids.reduce((s, id) => s + skillState(id).level, 0) / ids.length;
  return starsOf(Math.round(avg));
}
const starRow = (n) => h('span', { class: 'mstars', 'aria-hidden': 'true' }, ...[0, 1, 2].map((i) => h('i', { class: i < n ? 'on' : '' }, '★')));

// ---------- البطلة (شخصية الطفلة) ----------
export const DRESS = [
  { id: 'd-pink', color: '#ff7eb6', price: 0 }, { id: 'd-lilac', color: '#b388ff', price: 0 },
  { id: 'd-mint', color: '#3ddbb0', price: 6 }, { id: 'd-sun', color: '#ffc93c', price: 6 },
  { id: 'd-sky', color: '#5ab8ff', price: 8 }, { id: 'd-red', color: '#ff5c7a', price: 8 },
];
export const ITEMS = [
  // slot: head | face | hand | pet
  { id: 'bow', e: '🎀', slot: 'head', price: 5 }, { id: 'flower', e: '🌸', slot: 'head', price: 5 },
  { id: 'crown', e: '👑', slot: 'head', price: 20 }, { id: 'hat', e: '👒', slot: 'head', price: 12 },
  { id: 'glasses', e: '👓', slot: 'face', price: 8 }, { id: 'sun', e: '🕶️', slot: 'face', price: 10 },
  { id: 'wand', e: '🪄', slot: 'hand', price: 15 }, { id: 'balloon', e: '🎈', slot: 'hand', price: 6 },
  { id: 'lolly', e: '🍭', slot: 'hand', price: 6 }, { id: 'teddy', e: '🧸', slot: 'hand', price: 10 },
  { id: 'cat', e: '🐱', slot: 'pet', price: 18 }, { id: 'bunny', e: '🐰', slot: 'pet', price: 18 },
  { id: 'chick', e: '🐥', slot: 'pet', price: 14 }, { id: 'unicorn', e: '🦄', slot: 'pet', price: 30 },
];
const wear = () => (P().wear ||= { dress: 'd-pink' });
const owned = () => (P().owned ||= ['d-pink', 'd-lilac']);

export function avatar(size = 120, w = wear()) {
  const dress = (DRESS.find((d) => d.id === w.dress) || DRESS[0]).color;
  const box = h('div', { class: 'hero', style: { width: size + 'px', height: size + 'px', fontSize: size + 'px' } });
  box.style.setProperty('--dress', dress);
  box.innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true">${heroInner(dress)}</svg>`;
  for (const slot of ['head', 'face', 'hand', 'pet']) {
    const it = ITEMS.find((x) => x.id === w[slot]);
    if (it) box.append(h('span', { class: 'acc ' + slot }, it.e));
  }
  return box;
}
export function heroInner(dress = (DRESS.find((d) => d.id === wear().dress) || DRESS[0]).color) {
  return `
    <ellipse cx="60" cy="114" rx="30" ry="5" fill="#000" opacity=".12"/>
    <path d="M34 112 C34 86 44 74 60 74 C76 74 86 86 86 112 Z" fill="${dress}"/>
    <path d="M44 112 L48 92 M76 112 L72 92" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>
    <circle cx="60" cy="80" r="5" fill="#fff" opacity=".8"/>
    <circle cx="36" cy="30" r="12" fill="#6b3f2a"/><circle cx="84" cy="30" r="12" fill="#6b3f2a"/>
    <circle cx="60" cy="48" r="29" fill="#6b3f2a"/>
    <ellipse cx="60" cy="52" rx="24" ry="25" fill="#f6cfaa"/>
    <path d="M36 44 C40 26 80 26 84 44 C76 34 66 32 60 38 C54 32 44 34 36 44 Z" fill="#6b3f2a"/>
    <ellipse cx="50" cy="54" rx="3.6" ry="4.6" fill="#33221a"/><circle cx="51.2" cy="52.4" r="1.3" fill="#fff"/>
    <ellipse cx="70" cy="54" rx="3.6" ry="4.6" fill="#33221a"/><circle cx="71.2" cy="52.4" r="1.3" fill="#fff"/>
    <ellipse cx="43" cy="62" rx="4.5" ry="2.6" fill="#ff8fa3" opacity=".6"/><ellipse cx="77" cy="62" rx="4.5" ry="2.6" fill="#ff8fa3" opacity=".6"/>
    <path d="M53 64 Q60 70 67 64" stroke="#c2485c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
}

// ---------- ملصقات الألبوم ----------
export const STICKERS = [
  ['🐶', '🐱', '🐰', '🦊', '🐼', '🐨', '🦁', '🐯'],
  ['🐠', '🐬', '🐳', '🐙', '🦀', '🐚', '🦈', '🦭'],
  ['🌙', '⭐', '🌈', '☁️', '🚀', '🪐', '☄️', '🌞'],
  ['🧁', '🍰', '🍩', '🍪', '🍭', '🍦', '🍓', '🍉'],
  ['🌸', '🌷', '🌻', '🌼', '🌹', '🪻', '🍀', '🌺'],
  ['🎈', '🎀', '🧸', '🪁', '🎠', '🎡', '👑', '💎'],
];
const ALL_STICKERS = STICKERS.flat();

// ---------- الشريط العلوي (HUD) ----------
export function hud(go, { back = true, parentBtn = false } = {}) {
  const coins = h('button', { class: 'coin', 'aria-label': 'النجوم', 'data-nav': 'wardrobe', onclick: () => go('wardrobe') }, h('b', {}, '⭐'), h('span', { class: 'n' }, toAr(wallet())));
  const bar = h('header', { class: 'hud' },
    back ? h('button', { class: 'hud-btn', 'aria-label': 'الخريطة', 'data-nav': 'home', onclick: () => go('home') }, '🗺️')
      : h('button', { class: 'hud-hero', 'aria-label': 'خزانتي', 'data-nav': 'wardrobe', onclick: () => go('wardrobe') }, avatar(46)),
    h('span', { class: 'hud-gap' }),
    coins,
    h('button', { class: 'hud-btn', 'aria-label': 'ألبومي', 'data-nav': 'album', onclick: () => go('album') }, '📒'),
    parentBtn ? h('button', { class: 'hud-btn lock', 'aria-label': 'لوحة الأم', 'data-nav': 'parent', onclick: () => go('parent') }, '🔒') : null);
  const bump = () => { coins.lastChild.textContent = toAr(wallet()); coins.classList.remove('bump'); void coins.offsetWidth; coins.classList.add('bump'); };
  return { bar, bump };
}

// ---------- خريطة الرحلة (الرئيسية): بحر وجزر، والبطلة في منطادها ----------
export function worldMap(main, go, theme) {
  const quest = h('button', { class: 'quest voyage', 'data-nav': 'session', 'aria-label': 'رحلة اليوم', onclick: () => { audio.unlock(); go('session'); } });
  quest.innerHTML = `<span class="sky-clouds" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="voy-balloon">${balloonSVG(heroInner())}</span>`;
  quest.append(h('span', { class: 'quest-go' }, h('span', { class: 'quest-play no-em', html: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 9 L31 20 L14 31 Z" fill="#ff4f9a" stroke="#ff4f9a" stroke-width="4" stroke-linejoin="round"/></svg>' })),
    theme ? h('span', { class: 'trip-tag' }, h('span', { class: 'tt-e' }, theme.emoji), h('span', { class: 'tt-n' }, theme.name.replace(/[\u064B-\u0652]/g, ''))) : null);
  const map = h('div', { class: 'map tiles sea' });
  const ROW = 170;
  const pts = LANDS.map((l, i) => ({ x: i % 2 ? 70 : 30, y: i * ROW + 92 }));
  const H = LANDS.length * ROW + 40;
  map.style.height = H + 'px';
  const d = pts.map((p, i) => (i ? `C ${pts[i - 1].x} ${pts[i - 1].y + ROW / 2}, ${p.x} ${p.y - ROW / 2}, ${p.x} ${p.y}` : `M ${p.x} ${p.y}`)).join(' ');
  map.innerHTML = `<svg class="road" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" class="flight"/></svg>`;
  const deco = ['⛵', '🐬', '🐠', '🐳', '🦩', '⛵', '🐢', '🐟', '🪸'];
  LANDS.forEach((l, i) => {
    const p = pts[i];
    map.append(h('span', { class: 'deco', style: { top: p.y - 20 + 'px', left: (i % 2 ? 6 : 78) + '%' }, 'aria-hidden': 'true' }, deco[i % deco.length]));
    const nav = l.nav === 'area' ? () => go('area', { area: l.id }) : () => go(l.nav);
    const btn = h('button', { class: 'land isle', 'data-nav': l.id, 'aria-label': l.id, style: { top: p.y - 82 + 'px', left: `calc(${p.x}% - 88px)` },
      onclick: () => { audio.unlock(); nav(); } },
    h('span', { class: 'land-sign' + (l.ltr ? ' en' : ''), dir: l.ltr ? 'ltr' : null }, l.sign),
    AREAS[l.id] ? starRow(landStars(l.id)) : null);
    btn.insertAdjacentHTML('afterbegin', ISLAND_ART[l.id]());
    map.append(btn);
  });
  main.append(quest, map);
}

// ---------- داخل الأرض: طريق المستويات ----------
export function levelPath(main, area, go, { extra = [] } = {}) {
  const land = LANDS.find((l) => l.id === area);
  const banner = h('div', { class: 'land-banner isle-banner bg-' + (land?.bg || 'rose') }, h('span', { class: 'lb-sign' + (land?.ltr ? ' en' : ''), dir: land?.ltr ? 'ltr' : null }, land?.sign || ''));
  if (ISLAND_ART[area]) banner.insertAdjacentHTML('afterbegin', ISLAND_ART[area]());
  main.append(banner);
  const ids = AREAS[area] || [];
  const nodes = [...extra, ...ids.map((id) => ({ id, skill: true }))];
  const path = h('div', { class: 'lpath tiles skills area-' + area });
  const XS = [50, 76, 50, 24];
  const ROW = 120, H = nodes.length * ROW + 20;
  path.style.height = H + 'px';
  const pts = nodes.map((_, i) => ({ x: XS[i % 4], y: i * ROW + 64 }));
  const d = pts.map((p, i) => (i ? `L ${p.x} ${p.y}` : `M ${p.x} ${p.y}`)).join(' ');
  path.innerHTML = `<svg class="road" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" class="road-base thin"/><path d="${d}" class="road-dash"/></svg>`;
  nodes.forEach((n, i) => {
    const p = pts[i];
    const pos = { top: p.y - 46 + 'px', left: `calc(${p.x}% - 46px)` };
    if (!n.skill) { path.append(h('button', { class: 'lnode special', style: pos, ...n.attrs, onclick: () => { audio.unlock(); n.onclick(); } }, h('span', { class: 'ln-e' + (n.ltr ? ' en' : '') }, n.label))); return; }
    const st = skillState(n.id);
    path.append(h('button', { class: 'lnode' + (st.level >= 10 ? ' crown' : ''), 'data-skill': n.id, 'aria-label': SKILLS[n.id].title, style: pos, onclick: () => { audio.unlock(); go('play', { skill: n.id }); } },
      h('span', { class: 'ln-e' }, SKILLS[n.id].emoji),
      h('span', { class: 'ln-lvl' }, toAr(st.level)),
      starRow(starsOf(st.level)),
      n.badge ? n.badge(st) : null));
  });
  main.append(path);
}

// ---------- صندوق الكنز بعد الجولة ----------
export async function treasure(host, { stars = 0, levelUp = false } = {}) {
  const box = h('div', { class: 'chest-wrap' });
  const chest = h('button', { class: 'chest', 'aria-label': 'افتحي الصندوق', 'data-chest': '1' });
  chest.innerHTML = `<svg viewBox="0 0 120 100" aria-hidden="true">
    <rect x="12" y="44" width="96" height="50" rx="10" fill="#c26a2e"/><rect x="12" y="44" width="96" height="50" rx="10" fill="none" stroke="#7a3d15" stroke-width="4"/>
    <rect x="52" y="44" width="16" height="50" fill="#ffd34d"/>
    <g class="lid"><path d="M12 48 C12 20 108 20 108 48 Z" fill="#e0843c" stroke="#7a3d15" stroke-width="4"/><rect x="52" y="24" width="16" height="24" fill="#ffd34d"/></g>
    <rect x="50" y="52" width="20" height="16" rx="4" fill="#fff4b8" stroke="#7a3d15" stroke-width="3"/></svg>`;
  box.append(h('div', { class: 'earned' }, h('b', {}, '⭐'), h('span', { dir: 'ltr' }, '+' + toAr(stars)), levelUp ? h('span', { class: 'lvl-up' }, '⬆️') : null), chest);
  host.append(box);
  audio.prompt(W.openChest);
  await new Promise((res) => chest.addEventListener('click', res, { once: true }));
  audio.unlock(); audio.stop();
  chest.classList.add('open'); chest.disabled = true;
  const have = (P().stickers ||= []);
  const missing = ALL_STICKERS.filter((s) => !have.includes(s));
  let got, isNew = false;
  if (missing.length) { got = rnd(missing); have.push(got); isNew = true; } else { got = rnd(ALL_STICKERS); P().stars++; }
  db.save('progress');
  confetti(document.body, 26);
  box.append(h('div', { class: 'sticker-pop' + (isNew ? ' new' : ''), 'data-sticker': got }, got));
  await audio.say(isNew ? W.newSticker : W.dupSticker);
  if (TEST) await sleep(10);
  return { sticker: got, isNew };
}

// ---------- ألبوم الملصقات ----------
export function album(main) {
  const have = P().stickers || [];
  main.append(h('div', { class: 'album-head' }, h('span', {}, '📒'), h('b', {}, toAr(have.length) + ' / ' + toAr(ALL_STICKERS.length))));
  const pages = h('div', { class: 'album' });
  STICKERS.forEach((page, i) => pages.append(h('div', { class: 'page p' + i }, ...page.map((s) => {
    const got = have.includes(s);
    return h('button', { class: 'alb' + (got ? ' got' : ''), 'aria-label': got ? s : 'ملصق لم تجمعيه', onclick: () => { if (got) { audio.unlock(); } } }, got ? s : '❔');
  }))));
  main.append(pages);
  audio.prompt(W.album);
}

// ---------- خزانة البطلة (متجر بالنجوم) ----------
export function wardrobe(main, onChange) {
  const stage = h('div', { class: 'wardrobe' });
  const heroBox = h('div', { class: 'wr-hero' });
  const tabs = h('div', { class: 'wr-tabs' });
  const shelf = h('div', { class: 'wr-shelf' });
  const SLOTS = [['dress', '👗'], ['head', '🎀'], ['face', '👓'], ['hand', '🪄'], ['pet', '🐾']];
  let slot = 'dress';
  const redraw = () => { heroBox.innerHTML = ''; heroBox.append(avatar(170)); };
  const buy = (id, price, apply) => {
    audio.unlock(); audio.stop();
    const o = owned();
    if (!o.includes(id)) {
      if (wallet() < price) { heroBox.classList.remove('shake'); void heroBox.offsetWidth; heroBox.classList.add('shake'); audio.say(W.needStars); return; }
      o.push(id); P().spent = (P().spent || 0) + price; apply(); confetti(document.body, 20); audio.say(W.bought);
    } else { apply(); audio.say(W.wear); }
    db.save('progress'); redraw(); fill(); onChange && onChange();
  };
  function fill() {
    shelf.innerHTML = '';
    const w = wear(), o = owned();
    const items = slot === 'dress' ? DRESS.map((d) => ({ id: d.id, price: d.price, label: h('span', { class: 'swatch', style: { background: d.color } }), on: w.dress === d.id, apply: () => { w.dress = d.id; } }))
      : [{ id: 'none-' + slot, price: 0, label: h('span', { class: 'none' }, '🚫'), on: !w[slot], apply: () => { delete w[slot]; }, free: true },
        ...ITEMS.filter((x) => x.slot === slot).map((x) => ({ id: x.id, price: x.price, label: h('span', { class: 'it' }, x.e), on: w[slot] === x.id, apply: () => { w[slot] = x.id; } }))];
    for (const it of items) {
      const mine = it.free || it.price === 0 || o.includes(it.id);
      shelf.append(h('button', { class: 'wr-item' + (it.on ? ' on' : '') + (mine ? ' mine' : ''), 'data-item': it.id, 'aria-label': it.id, onclick: () => buy(it.id, mine ? 0 : it.price, it.apply) },
        it.label, mine ? null : h('span', { class: 'price' }, '⭐' + toAr(it.price))));
    }
  }
  for (const [s, e] of SLOTS) tabs.append(h('button', { class: 'wr-tab' + (s === slot ? ' on' : ''), 'data-slot': s, onclick: (ev) => { slot = s; tabs.querySelectorAll('.wr-tab').forEach((t) => t.classList.toggle('on', t === ev.currentTarget)); fill(); } }, e));
  redraw(); fill();
  stage.append(heroBox, tabs, shelf);
  main.append(stage);
  audio.prompt(W.shop);
}

// ---------- بداية فصل الرحلة: المنطاد يطير فوق البحر إلى جزيرة الأسبوع ----------
export async function tripIntro(host, theme) {
  const scene = h('div', { class: 'trip-scene' });
  scene.innerHTML = `<div class="ts-sky"><i></i><i></i></div><div class="ts-sea"></div>
    <div class="ts-isle">${themeIsland(emojiSrc(theme.emoji))}</div>
    <div class="ts-balloon">${balloonSVG(heroInner())}</div>`;
  const go = h('button', { class: 'tile primary trip-go', 'data-nav': 'tripGo', 'aria-label': 'هيا' }, h('span', { class: 'emoji' }, '🚀'));
  host.append(scene);
  await audio.say(TRIP.intro[theme.id]);
  scene.classList.add('arrive');
  await sleep(TEST ? 10 : 2200);
  await audio.say(TRIP.arrive);
  host.append(go);
  await new Promise((res) => go.addEventListener('click', res, { once: true }));
  audio.unlock();
  host.innerHTML = '';
}
export const tripEnd = () => audio.say(TRIP.end);
