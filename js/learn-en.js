// قسم «تعلّمي الإنجليزي» لعمر ٥ سنوات: دروس بطاقات مصوّرة (اسمعي ورددي)، ثم لعبة على الدرس.
// الكلمة تُقال بالإنجليزي، والتعليمات بالعربي. ٦ بطاقات في الدرس، والأقدم مشاهدةً أولاً.
import * as db from './db.js';
import * as audio from './audio.js';
import { LEARN, VOCAB, EN_WORD, EN_LETTER, LETTERS_EN, SOUND, KEYWORDS, PHRASES } from './speech.js';
import { h, TEST, confetti } from './ui.js';

export const TOPICS = [
  ['letters', '🔤', 'en_letters'], ['colors', '🎨', 'en_vocab'], ['numbers', '🔢', 'en_vocab'], ['animals', '🐶', 'en_vocab'], ['fruits', '🍓', 'en_vocab'],
  ['body', '👀', 'en_vocab'], ['family', '👨‍👩‍👧', 'en_vocab'], ['classroom', '✏️', 'en_vocab'], ['feelings', '😊', 'en_vocab'], ['phrases', '👋', 'en_phrases'],
].map(([id, emoji, skill]) => ({ id, emoji, skill }));

function cards(topic) {
  if (topic === 'letters') return LETTERS_EN.map((L) => {
    const l = L.toLowerCase(), [w, e] = KEYWORDS[l];
    return { id: L, big: `${L} ${l}`, pic: e, word: w, say: [EN_LETTER[L], SOUND[l], EN_WORD[w]], intro: w[0] === l ? LEARN.letter : LEARN.repeat };
  });
  if (topic === 'phrases') return PHRASES.map((p) => ({ id: p.id, pic: p.emoji, word: p.en, say: [p.p, audio.pause(500), p.p] }));
  return VOCAB[topic].map(([w, v]) => ({ id: w, pic: v, word: w, color: topic === 'colors', num: topic === 'numbers', say: [EN_WORD[w], audio.pause(500), EN_WORD[w]] }));
}
// الأقدم مشاهدةً أولاً (محفوظ بين الأيام)
function lesson(topic, n = 6) {
  const p = db.state('progress');
  const seen = (p.seen['learn:' + topic] ||= {});
  p.tick = p.tick || 0;
  const list = cards(topic).map((c) => ({ c, t: seen[c.id] ?? -1, r: Math.random() })).sort((a, b) => a.t - b.t || a.r - b.r).slice(0, n).map((x) => x.c);
  for (const c of list) seen[c.id] = ++p.tick;
  db.save('progress');
  return list;
}
function picture(c) {
  if (c.color) return h('span', { class: 'swatch big' + (c.pic === '#ffffff' ? ' light' : ''), style: { background: c.pic } });
  if (c.num) return h('span', { class: 'glyph en num huge-num' }, c.pic);
  return h('span', { class: 'emoji huge' }, c.pic);
}

// شاشة اختيار الدرس
export function topicsGrid(main, go) {
  const grid = h('div', { class: 'tiles learn-topics' });
  for (const t of TOPICS) grid.append(h('button', { class: 'tile pastel', 'data-topic': t.id, 'aria-label': t.id, onclick: () => { audio.unlock(); go('learn', { topic: t.id }); } }, h('span', { class: 'emoji' }, t.emoji)));
  main.append(grid);
  audio.prompt([LEARN.intro, LEARN.pick]);
}

// درس البطاقات
export function runLesson(main, topic, go) {
  const list = lesson(topic);
  const t = TOPICS.find((x) => x.id === topic);
  let i = 0;
  const card = h('button', { class: 'learn-card', 'aria-label': 'اسمعي' });
  const dots = h('div', { class: 'learn-dots' }, ...list.map(() => h('i')));
  const next = h('button', { class: 'icon-btn big-arrow', 'data-next': '1', 'aria-label': 'التالي' }, '⬅️');
  const prev = h('button', { class: 'icon-btn big-arrow', 'aria-label': 'السابق' }, '➡️');
  const nav = h('div', { class: 'learn-nav' }, prev, dots, next);
  main.append(h('div', { class: 'learn' }, card, nav));
  window.__learn = { topic, n: list.length, i: 0, done: false };
  function show(first) {
    const c = list[i];
    card.innerHTML = '';
    card.append(...[picture(c), c.big && h('span', { class: 'learn-letter', dir: 'ltr', lang: 'en' }, c.big), h('span', { class: 'learn-word', dir: 'ltr', lang: 'en' }, c.word)].filter(Boolean));
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k <= i));
    prev.disabled = i === 0;
    window.__learn.i = i;
    audio.prompt([...(first ? [LEARN.topic[topic], LEARN.repeat] : []), ...(c.intro && c.intro !== LEARN.repeat ? [c.intro] : []), ...c.say]);
  }
  card.addEventListener('click', () => { audio.unlock(); audio.say(list[i].say); });
  prev.addEventListener('click', () => { if (i > 0) { i--; show(); } });
  next.addEventListener('click', async () => {
    audio.unlock();
    if (i < list.length - 1) { i++; show(); return; }
    // نهاية الدرس: احتفال ثم لعبة على نفس المهارة
    window.__learn.done = true;
    confetti(document.body, 30);
    main.querySelector('.learn').replaceChildren(h('div', { class: 'round-end' }, h('div', { class: 'big-emoji' }, '🏆'),
      h('div', { class: 'tiles two' },
        h('button', { class: 'tile primary', 'data-nav': 'playLesson', 'aria-label': 'العبي', onclick: () => go('play', { skill: t.skill }) }, h('span', { class: 'emoji' }, '🎮')),
        h('button', { class: 'tile', 'data-nav': 'again', 'aria-label': 'درس آخر', onclick: () => go('learn', { topic }) }, h('span', { class: 'emoji' }, '🔁')))));
    await audio.say(LEARN.done);
  });
  show(true);
  if (TEST) window.__learn.cards = list.map((c) => c.id);
}
