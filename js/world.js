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
  { id: 'arabic', name: 'الحروف', nav: 'area', home: '🏰', sign: 'أ ب ت', bg: 'rose', say: W.landArabic },
  { id: 'math', name: 'الأرقام', nav: 'area', home: '🎠', sign: '١ ٢ ٣', bg: 'sky', say: W.landMath },
  { id: 'garden', name: 'القرآن', nav: 'garden', home: '🌷', sign: '📖', bg: 'mint', say: null },
  { id: 'english', name: 'English', nav: 'area', home: '🎡', sign: 'ABC', bg: 'lilac', say: W.landEnglish, ltr: true },
  { id: 'unit', name: 'أكتشف العالم', nav: 'area', home: '🌳', sign: '🔍', bg: 'leaf', say: W.landUnit },
  { id: 'islamic', name: 'ديني', nav: 'area', home: '🕌', sign: '🤲', bg: 'sand', say: W.landIslamic },
  { id: 'safety', name: 'أنا قوية', nav: 'area', home: '🥋', sign: '💪', bg: 'peach', say: W.landSafety },
  { id: 'art', name: 'أرسم', nav: 'area', home: '🎨', sign: '🖍️', bg: 'sun', say: W.landArt },
  { id: 'story', name: 'قصة النوم', nav: 'story', home: '📚', sign: '🌙', bg: 'night', say: null },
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

// ---------- الشريط العلوي: هادئ وقليل الأزرار ----------
// لا عملات ولا متجر ولا ألبوم أمام الطفلة: المكافأة كلمة طيبة ونجمة هادئة فقط.
export function hud(go, { back = true, parentBtn = false } = {}) {
  const bar = h('header', { class: 'hud calm' },
    back ? h('button', { class: 'hud-btn', 'aria-label': 'الرئيسية', 'data-nav': 'home', onclick: () => go('home') }, '🏠') : null,
    h('span', { class: 'hud-gap' }),
    parentBtn ? h('button', { class: 'hud-btn lock', 'aria-label': 'لوحة الأم', 'data-nav': 'parent', onclick: () => go('parent') }, '🔒') : null);
  return { bar, bump: () => {} };
}

// ---------- الرئيسية ----------
// بطاقة كبيرة لدرس اليوم، ثم الأقسام بطاقاتٍ واضحة: صورة كبيرة واسم مكتوب (تقرؤه الأم، وتنطقه المعلمة عند اللمس).
export const SHORT = {
  ar_letters: 'الحروف', ar_forms: 'أشكال الحرف', ar_harakat: 'الحركات', ar_blend: 'تركيب الكلمة', ar_sounds: 'أول صوت',
  ar_rhyme: 'القافية', ar_trace: 'أكتب بإصبعي', art_studio: 'مرسمي', en_letters: 'ABC', en_phonics: 'Phonics', en_vocab: 'Words',
  en_phrases: 'Hello!', math_numbers: 'الأعداد', math_tens: 'العدّ بالعشرات', math_compare: 'أكثر وأقل', math_ordinal: 'الأول والثاني',
  math_addsub: 'جمع وطرح', math_shapes: 'الأشكال', math_patterns: 'الأنماط', math_measure: 'طويل وقصير', math_classify: 'التصنيف',
  math_directions: 'فوق وتحت', math_time: 'الأيام والفصول', isl_adhkar: 'الأذكار', isl_worship: 'الوضوء والصلاة', isl_manners: 'الآداب',
  se_feelings: 'مشاعري', se_kind: 'اللطف', safety_body: 'جسمي ملكي', unit_body: 'جسمي وحواسي', unit_living: 'النبات والحيوان',
  unit_world: 'الماء والطقس', unit_food: 'أكلي الصحي', unit_health: 'النظافة', unit_society: 'وطني وأسرتي',
};
const ENG = new Set(['en_letters', 'en_phonics', 'en_vocab', 'en_phrases']);
export function worldMap(main, go, theme) {
  const quest = h('button', { class: 'v3-today', 'data-nav': 'session', 'aria-label': 'جلسة اليوم', onclick: () => { audio.unlock(); go('session'); } },
    h('span', { class: 'v3-today-art' }, theme?.emoji || '🌤️'),
    h('span', { class: 'v3-today-txt' }, h('b', {}, 'درس اليوم'), h('small', {}, theme?.name ? 'موضوع الأسبوع: ' + theme.name : 'رحلة قصيرة مع المعلمة')),
    h('span', { class: 'v3-play no-em', html: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 9 L31 20 L14 31 Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/></svg>' }));
  const map = h('div', { class: 'v3-grid' });
  LANDS.forEach((l) => {
    const nav = l.nav === 'area' ? () => go('area', { area: l.id }) : () => go(l.nav);
    const st = l.nav === 'area' ? landStars(l.id) : -1;
    map.append(h('button', { class: 'v3-card tone-' + l.bg, 'data-nav': l.id, 'aria-label': l.name, onclick: () => { audio.unlock(); nav(); } },
      h('span', { class: 'v3-pic' }, l.home),
      h('span', { class: 'v3-name' + (l.ltr ? ' en' : ''), dir: l.ltr ? 'ltr' : null }, l.name),
      st >= 0 ? starRow(st) : null));
  });
  main.append(quest, map);
}

// ---------- داخل القسم: ألعاب القسم بطاقاتٍ عريضة ----------
export function levelPath(main, area, go, { extra = [] } = {}) {
  const land = LANDS.find((l) => l.id === area);
  main.append(h('div', { class: 'v3-banner tone-' + (land?.bg || 'rose') },
    h('span', { class: 'v3-banner-pic' }, land?.home || ''),
    h('span', { class: 'v3-banner-name' + (land?.ltr ? ' en' : ''), dir: land?.ltr ? 'ltr' : null }, land?.name || '')));
  const ids = AREAS[area] || [];
  const grid = h('div', { class: 'v3-list tone-' + (land?.bg || 'rose') });
  extra.forEach((n) => grid.append(h('button', { class: 'v3-row special', ...n.attrs, onclick: () => { audio.unlock(); n.onclick(); } },
    h('span', { class: 'v3-row-pic' + (n.ltr ? ' en' : '') }, n.label), h('span', { class: 'v3-row-name' }, n.name || ''))));
  ids.forEach((id) => {
    const st = skillState(id);
    grid.append(h('button', { class: 'v3-row', 'data-skill': id, 'aria-label': SKILLS[id].title, onclick: () => { audio.unlock(); go('play', { skill: id }); } },
      h('span', { class: 'v3-row-pic' }, SKILLS[id].emoji),
      h('span', { class: 'v3-row-name' + (ENG.has(id) ? ' en' : ''), dir: ENG.has(id) ? 'ltr' : null }, SHORT[id] || SKILLS[id].title),
      starRow(starsOf(st.level))));
  });
  main.append(grid);
}

// ---------- نهاية الجولة: نجمة هادئة وكلمة طيبة (بلا صندوق ولا مفاجآت) ----------
export async function treasure(host, { stars = 0, levelUp = false } = {}) {
  host.append(h('div', { class: 'calm-end' },
    h('span', { class: 'ce-star' }, '⭐'),
    stars ? h('span', { class: 'ce-n', dir: 'ltr' }, '+' + toAr(stars)) : null,
    levelUp ? h('span', { class: 'ce-up' }, '🌱') : null));
  if (TEST) await sleep(10);
  return {};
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

// ---------- بداية الجلسة: موضوع الأسبوع بهدوء ----------
export async function tripIntro(host, theme) {
  const scene = h('div', { class: 'calm-intro' }, h('span', { class: 'ci-e' }, theme.emoji));
  const go = h('button', { class: 'tile primary trip-go', 'data-nav': 'tripGo', 'aria-label': 'هيا' }, h('span', { class: 'emoji' }, '▶️'));
  host.append(scene);
  await audio.say(TRIP.intro[theme.id]);
  host.append(go);
  await new Promise((res) => go.addEventListener('click', res, { once: true }));
  audio.unlock();
  host.innerHTML = '';
}
export const tripEnd = () => audio.say(TRIP.end);
