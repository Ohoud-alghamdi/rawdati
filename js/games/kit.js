// أدوات الألعاب المشتركة: الجولة، والاختيار من متعدد، والبالونات، والبطاقات، والترتيب، والتتبّع.
import * as audio from '../audio.js';
import { SKILLS, skillState, recordRound, nextGame, pickItems, praise, encourage } from '../engine.js';
import { G } from '../speech.js';
import { h, shuffle, sleep, TEST, confetti, rnd } from '../ui.js';

// عدد الخيارات حسب المستوى
export const nOpts = (lvl) => [2, 3, 3, 3, 3, 4, 4, 4, 4, 4][lvl - 1];

// ---------- الجولة ----------
export async function playRound(host, skillId, { gameId, level, onStar } = {}) {
  const skill = SKILLS[skillId];
  const st = skillState(skillId);
  const lvl = level || st.level;
  const game = gameId ? skill.games.find((g) => g.id === gameId) : nextGame(skillId);
  const r = { mistakes: 0, stars: 0 };
  host.innerHTML = '';
  const head = h('div', { class: 'game-head' },
    h('span', { class: 'game-emoji' }, game.emoji),
    h('span', { class: 'lvl', title: 'المستوى' }, ...Array.from({ length: 10 }, (_, i) => h('i', { class: i < lvl ? 'on' : '' }))));
  const stage = h('div', { class: 'stage', dir: skill.area === 'english' ? 'ltr' : 'rtl' });
  host.append(head, stage);
  window.__round = { skill: skillId, game: game.id, level: lvl, state: 'playing', q: 0 };
  const api = {
    level: lvl, stage, skill,
    items: (n, filter) => pickItems(skillId, lvl, n, filter),
    mistake() { r.mistakes++; },
    star() { r.stars++; onStar && onStar(); },
    choice: (spec) => choice(stage, spec, api),
    r,
  };
  await game.run(api);
  window.__round.state = 'done';
  const change = recordRound(skillId, r.mistakes, r.stars);
  if (change > 0) { confetti(document.body, 30); await audio.say(G.levelUp, ...(skill.levelUpSay ? [skill.levelUpSay(skillState(skillId).level)] : [])); }
  else await audio.say(G.roundEnd);
  window.__round.result = { ...r, change };
  return { ...r, change, game: game.id, level: lvl };
}

// ---------- سؤال اختيار ----------
// spec: {prompt:[phrases], stem: Node, options:[{label, value, cls}], answer, after:[phrases], cols, wide}
export function choice(stage, spec, api) {
  return new Promise((resolve) => {
    stage.innerHTML = '';
    if (spec.stem) stage.append(h('div', { class: 'stem' }, spec.stem));
    const grid = h('div', { class: 'opts ' + (spec.cls || ''), style: spec.cols ? { gridTemplateColumns: `repeat(${spec.cols}, 1fr)` } : null });
    let busy = false, wrong = 0, heard = null;
    const same = spec.eq || ((a, b) => a === b);
    for (const o of spec.options) {
      const ok = same(o.value, spec.answer);
      const b = h('button', { class: 'opt ' + (o.cls || '') + (o.say ? ' hearable' : ''), 'data-ok': TEST && ok ? '1' : null, 'data-say': o.say ? '1' : null, 'aria-label': o.aria || null }, o.label);
      b.addEventListener('click', async () => {
        if (busy) return; audio.unlock();
        busy = true;
        // خيار مسموع: اللمسة الأولى تُسمِع الخيار، والثانية تختاره (للطفلة التي لا تقرأ)
        if (o.say && heard !== b) {
          grid.querySelectorAll('.heard').forEach((x) => x.classList.remove('heard'));
          heard = b; b.classList.add('heard');
          await audio.say(o.say); busy = false; return;
        }
        if (ok) {
          b.classList.add('right');
          if (wrong === 0) { api.star(); starPop(b); }
          window.__round.q++;
          await audio.say(praise(), ...(spec.after || []));
          resolve(wrong === 0);
        } else {
          wrong++; api.mistake(); b.classList.add('wrong');
          setTimeout(() => b.classList.remove('wrong'), 600);
          await audio.say(encourage(), ...(spec.hint || []));
          busy = false;
        }
      });
      grid.append(b);
    }
    stage.append(grid);
    audio.prompt(spec.prompt || []);
  });
}
// سؤال نعم/لا (👍 / 👎)
export const ynOpts = () => [{ label: h('span', { class: 'emoji' }, '👍'), value: true, aria: 'نعم' }, { label: h('span', { class: 'emoji' }, '👎'), value: false, aria: 'لا' }];
// تدريب بلا خطأ: يُعرض الشيء، وتضغط الطفلة ✅ بعد أن تؤدّيه
export function practice(api, { stem, prompt }) {
  return api.choice({ stem, prompt, cls: 'one', options: [{ label: h('span', { class: 'emoji' }, '✅'), value: 1, aria: 'انتهيت', cls: 'go' }], answer: 1 });
}
export function starPop(el) {
  const s = h('span', { class: 'star-pop' }, '⭐');
  const r = el.getBoundingClientRect();
  Object.assign(s.style, { left: r.left + r.width / 2 + 'px', top: r.top + 'px' });
  document.body.append(s); setTimeout(() => s.remove(), 900);
}

// ---------- البالونات ----------
// target: نص، distract: مصفوفة نصوص، need: كم بالوناً صحيحاً
export function balloons(api, { prompt, target, distract, need = 3, speed = 1, display = (x) => x }) {
  const { stage } = api;
  return new Promise((resolve) => {
    stage.innerHTML = '';
    const sky = h('div', { class: 'sky' });
    const counter = h('div', { class: 'pop-count' }, ...Array.from({ length: need }, () => h('i')));
    stage.append(counter, sky);
    let got = 0, busy = false, wrong = 0, alive = true, spawned = 0;
    const colors = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#c77dff', '#ff9f1c'];
    function spawn() {
      if (!alive) return;
      spawned++;
      // نضمن ظهور الهدف بانتظام
      const isT = spawned % 2 === 1 || Math.random() < 0.35;
      const val = isT ? target : rnd(distract);
      const b = h('button', { class: 'balloon', 'data-ok': TEST && isT ? '1' : null, style: { left: 5 + Math.random() * 70 + '%', background: rnd(colors), animationDuration: (TEST ? 60 : (9 - speed * 0.5)) + 's' } }, h('span', {}, display(val)));
      b.addEventListener('animationend', () => b.remove());
      b.addEventListener('click', async () => {
        if (busy || b.classList.contains('popped')) return; audio.unlock();
        if (val === target) {
          b.classList.add('popped'); got++; counter.children[got - 1]?.classList.add('on');
          setTimeout(() => b.remove(), 300);
          if (got >= need) {
            alive = false; busy = true; window.__round.q++;
            if (wrong === 0) api.star();
            await audio.say(praise());
            resolve(wrong === 0);
          }
        } else {
          busy = true; wrong++; api.mistake(); b.classList.add('wrong');
          await audio.say(encourage(), ...(prompt.slice(-1)));
          b.classList.remove('wrong'); busy = false;
        }
      });
      sky.append(b);
    }
    audio.prompt(prompt).then(() => {
      for (let i = 0; i < 4; i++) setTimeout(spawn, i * 700);
      const iv = setInterval(() => { if (!alive || !stage.isConnected) { clearInterval(iv); alive = false; return; } spawn(); }, TEST ? 400 : Math.max(700, 1500 - speed * 80));
    });
  });
}

// ---------- بطاقات الذاكرة ----------
// pairs: [{key, a: label, b: label, onMatch: [phrases]}]
export function memory(api, { prompt, pairs }) {
  const { stage } = api;
  return new Promise((resolve) => {
    stage.innerHTML = '';
    const cards = shuffle(pairs.flatMap((p) => [{ key: p.key, label: p.a, p }, { key: p.key, label: p.b, p }]));
    const grid = h('div', { class: 'memory', style: { gridTemplateColumns: `repeat(${cards.length > 6 ? 4 : 3}, 1fr)` } });
    const seenIdx = new Set(); // البطاقات التي انكشفت من قبل
    const partnerSeen = (i) => cards.some((o, j) => j !== i && o.key === cards[i].key && seenIdx.has(j));
    let open = [], busy = false, matched = 0, wrong = 0;
    cards.forEach((c, i) => {
      const b = h('button', { class: 'mcard', 'data-key': TEST ? c.key : null, 'data-i': i }, h('span', { class: 'back' }, '⭐'), h('span', { class: 'face' }, c.label));
      b.addEventListener('click', async () => {
        if (busy || b.classList.contains('up')) return; audio.unlock();
        b.classList.add('up'); open.push({ b, c, i });
        if (open.length === 2) {
          busy = true;
          const [x, y] = open; open = [];
          if (x.c.key === y.c.key) {
            x.b.classList.add('done'); y.b.classList.add('done'); matched++;
            await audio.say(...(x.c.p.onMatch || []));
            if (matched === pairs.length) {
              window.__round.q++;
              if (wrong === 0) api.star();
              await audio.say(praise());
              return resolve(wrong === 0);
            }
          } else {
            // خطأ فقط إذا كانت البطاقة المطابقة قد ظهرت من قبل (تذكّر)
            if (partnerSeen(x.i) || partnerSeen(y.i)) { wrong++; api.mistake(); }
            seenIdx.add(x.i); seenIdx.add(y.i);
            await sleep(TEST ? 10 : 900);
            x.b.classList.remove('up'); y.b.classList.remove('up');
          }
          busy = false;
        }
      });
      grid.append(b);
    });
    stage.append(grid);
    audio.prompt(prompt);
  });
}

// ---------- الترتيب (تركيب المقاطع) ----------
// parts: بالترتيب الصحيح [{label, say}], extra: مقاطع زائدة
export function order(api, { prompt, parts, extra = [], stem }) {
  const { stage } = api;
  return new Promise((resolve) => {
    stage.innerHTML = '';
    if (stem) stage.append(h('div', { class: 'stem' }, stem));
    const slots = h('div', { class: 'slots' }, ...parts.map(() => h('div', { class: 'slot' })));
    const tiles = h('div', { class: 'opts tiles' });
    let next = 0, wrong = 0, busy = false;
    const all = shuffle([...parts.map((p, i) => ({ ...p, i })), ...extra.map((p) => ({ ...p, i: -1 }))]);
    for (const t of all) {
      const b = h('button', { class: 'opt tile' + (t.cls ? ' ' + t.cls : ''), 'data-order': TEST ? t.i : null, 'data-k': TEST && t.key !== undefined ? t.key : null }, t.label);
      b.addEventListener('click', async () => {
        if (busy || b.disabled) return; audio.unlock();
        busy = true;
        // قطع متطابقة (نفس key) تصلح لأي موضع يطلبها
        if (t.i === next || (t.key !== undefined && t.key === parts[next].key && !b.disabled)) {
          b.disabled = true; b.classList.add('used');
          slots.children[next].append(h('span', {}, t.label)); slots.children[next].classList.add('filled');
          next++;
          await audio.say(t.say);
          if (next === parts.length) { window.__round.q++; if (wrong === 0) { api.star(); starPop(slots); } await audio.say(praise()); return resolve(wrong === 0); }
        } else {
          wrong++; api.mistake(); b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 600);
          await audio.say(encourage());
        }
        busy = false;
      });
      tiles.append(b);
    }
    stage.append(slots, tiles);
    audio.prompt(prompt);
  });
}

// ---------- التتبّع بالإصبع ----------
// guide: {type:'glyph', text, font} أو {type:'path', d: (w,h)=>Path2D}
// opacity: شفافية الدليل، hideAfter: يختفي الدليل بعد ms (لعبة الرمل)
export function trace(api, { prompt, guide, opacity = 0.35, hideAfter = 0, sand = false, need = 0.6 }) {
  const { stage } = api;
  return new Promise((resolve) => {
    stage.innerHTML = '';
    const box = h('div', { class: 'trace-box' + (sand ? ' sand' : '') });
    const gcv = h('canvas', { class: 'guide' }), dcv = h('canvas', { class: 'draw' });
    const btns = h('div', { class: 'trace-btns' },
      h('button', { class: 'opt small', 'aria-label': 'امسحي', onclick: () => clearDraw() }, '🧽'),
      h('button', { class: 'opt small go', 'aria-label': 'انتهيت', 'data-ok': TEST ? '1' : null, onclick: () => check() }, '✅'));
    box.append(gcv, dcv); stage.append(box, btns);
    const dpr = 1; // دقة كافية للفحص
    let W, H, target = [], near = null, wrong = 0, busy = false;
    const lw = () => Math.max(18, Math.min(W, H) * 0.075);
    function setup() {
      const r = box.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height);
      for (const c of [gcv, dcv]) { c.width = W * dpr; c.height = H * dpr; }
      // قناع الهدف
      const m = document.createElement('canvas'); m.width = W; m.height = H; const mx = m.getContext('2d');
      paintGuide(mx, '#000', 1, false);
      const md = mx.getImageData(0, 0, W, H).data;
      target = [];
      const step = Math.max(6, Math.round(Math.min(W, H) / 40));
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (md[(y * W + x) * 4 + 3] > 128) target.push([x, y]);
      // منطقة مسموحة (الهدف مع هامش)
      const n = document.createElement('canvas'); n.width = W; n.height = H; const nx = n.getContext('2d');
      paintGuide(nx, '#000', 1, true);
      near = nx.getImageData(0, 0, W, H).data;
      drawGuide(opacity);
      window.__trace = { target, W, H, rect: box.getBoundingClientRect() };
    }
    function paintGuide(ctx, color, alpha, fat) {
      ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = ctx.strokeStyle = color; ctx.lineCap = ctx.lineJoin = 'round';
      if (guide.type === 'glyph') {
        const fs = Math.min(W * 0.8, H * 0.78);
        ctx.font = `700 ${fs}px "Baloo Bhaijaan 2", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
        if (fat) { ctx.lineWidth = lw() * 1.6; ctx.strokeText(guide.text, W / 2, H * 0.52); }
        ctx.fillText(guide.text, W / 2, H * 0.52);
      } else {
        ctx.lineWidth = fat ? lw() * 2.6 : lw();
        ctx.stroke(guide.d(W, H));
      }
      ctx.restore();
    }
    function drawGuide(a) {
      const g = gcv.getContext('2d'); g.clearRect(0, 0, W, H);
      if (a <= 0) return;
      paintGuide(g, sand ? '#8d6e4a' : '#9aa5b1', a, false);
      if (guide.type === 'path' && guide.start) {
        const [sx, sy] = guide.start(W, H); g.fillStyle = '#06d6a0'; g.beginPath(); g.arc(sx, sy, lw() * 0.7, 0, 7); g.fill();
        const [ex, ey] = guide.end(W, H); g.font = `${lw() * 1.6}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⭐', ex, ey);
      }
    }
    const dctx = () => dcv.getContext('2d');
    function clearDraw() { dctx().clearRect(0, 0, W, H); }
    let last = null;
    const pt = (e) => { const r = dcv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    dcv.addEventListener('pointerdown', (e) => { audio.unlock(); dcv.setPointerCapture(e.pointerId); last = pt(e); line(last, last); });
    dcv.addEventListener('pointermove', (e) => { if (!last) return; const p = pt(e); line(last, p); last = p; });
    const up = () => { last = null; };
    dcv.addEventListener('pointerup', up); dcv.addEventListener('pointercancel', up);
    function line(a, b) {
      const c = dctx(); c.strokeStyle = sand ? '#5d4037' : '#ef476f'; c.lineWidth = lw(); c.lineCap = c.lineJoin = 'round';
      c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
    }
    async function check() {
      if (busy) return; busy = true; audio.unlock();
      const d = dctx().getImageData(0, 0, W, H).data;
      const covered = target.filter(([x, y]) => d[(y * W + x) * 4 + 3] > 0).length / Math.max(1, target.length);
      let ink = 0, inside = 0;
      for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const i = (y * W + x) * 4 + 3; if (d[i] > 0) { ink++; if (near[i] > 0) inside++; } }
      const precision = ink ? inside / ink : 0;
      window.__trace.last = { covered, precision };
      if (covered >= need && precision >= 0.55) {
        window.__round.q++;
        if (wrong === 0) { api.star(); starPop(box); }
        drawGuide(0.9);
        await audio.say(praise());
        return resolve(wrong === 0);
      }
      wrong++; api.mistake();
      await audio.say(encourage(), ...(covered < need ? [prompt[prompt.length - 1]] : []));
      clearDraw();
      if (hideAfter) drawGuide(0.15);
      busy = false;
    }
    requestAnimationFrame(async () => {
      if (document.fonts) await document.fonts.ready;
      setup();
      audio.prompt(prompt);
      if (hideAfter) { await audio.idle(); await sleep(TEST ? 1 : hideAfter); drawGuide(api.level >= 8 ? 0 : 0.12); }
    });
  });
}
