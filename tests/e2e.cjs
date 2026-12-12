// اختبارات Playwright الشاملة — شغّليها: node tests/e2e.cjs  (والخادم يعمل على المنفذ 8765)
// كل لعبة × المستويات ١ و٥ و١٠ × إجابات صحيحة وغلط × مقاسين، مع صفر أخطاء في Console.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8765/';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const VIEWPORTS = [{ width: 360, height: 640 }, { width: 390, height: 844 }];
const LEVELS = [1, 5, 10];
const results = []; let fails = 0;
const ok = (name, cond, info = '') => { results.push({ name, pass: !!cond, info }); if (!cond) { fails++; console.log('✗', name, info); } };

async function answer(p, { wrong }) {
  // يجيب على السؤال الحالي أيًّا كان نوعه. يرجع false إذا لم يجد شيئاً.
  return p.evaluate(async ({ wrong }) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const st = document.querySelector('.stage');
    if (!st) return false;
    const click = (el) => el && el.click();
    // القسمة بالتساوي
    const pool = st.querySelector('.food-pool');
    if (pool && pool.children.length) {
      const plate = (w) => st.querySelector(`.plate[data-who=${w}]`);
      const done = st.querySelector('[data-done]');
      if (wrong) { click(plate('me')); [...pool.children].forEach((f) => click(f)); click(done); await sleep(80); }
      const foods = [...st.querySelectorAll('.food-pool .food')], half = foods.length / 2;
      click(plate('me')); foods.slice(0, half).forEach((f) => click(f));
      click(plate('friend')); foods.slice(half).forEach((f) => click(f));
      click(done); return 'share';
    }
    // اختيار من متعدد
    const opts = [...st.querySelectorAll('.opts .opt:not(.tile)')];
    if (opts.length && !st.querySelector('.trace-box')) {
      const tap = async (o) => { if (!o) return; if (o.dataset.say) { click(o); await sleep(40); } click(o); await sleep(40); };
      if (wrong) { await tap(opts.find((o) => !o.dataset.ok)); await sleep(60); }
      await tap(opts.find((o) => o.dataset.ok)); return 'choice';
    }
    // ترتيب
    const tiles = [...st.querySelectorAll('.opt.tile')];
    if (tiles.length) {
      const order = tiles.filter((t) => t.dataset.order >= 0).sort((a, b) => a.dataset.order - b.dataset.order);
      const k0 = order[0] && order[0].dataset.k;
      if (wrong) { click(tiles.find((t) => t.dataset.order !== '0' && (k0 === undefined || t.dataset.k !== k0))); await sleep(60); }
      for (const t of order) { click(t); await sleep(40); }
      return 'order';
    }
    // بالونات
    if (st.querySelector('.sky')) {
      for (let k = 0; k < 300 && document.querySelector('.sky'); k++) {
        if (wrong && !st.querySelector('.balloon:not([data-ok]):not(.popped)')) { await sleep(60); continue; }
        const bad = st.querySelector('.balloon:not([data-ok]):not(.popped)');
        if (wrong && bad) { click(bad); wrong = false; await sleep(80); continue; }
        const good = st.querySelector('.balloon[data-ok]:not(.popped)');
        if (good) click(good);
        await sleep(60);
        if (window.__round.q > 0 || window.__round.state === 'done') break;
      }
      return 'balloons';
    }
    // ذاكرة
    const cards = [...st.querySelectorAll('.mcard[data-key]')];
    if (cards.length) {
      const byKey = {};
      cards.forEach((c) => (byKey[c.dataset.key] ||= []).push(c));
      const keys = Object.keys(byKey);
      if (wrong && keys.length >= 2) {
        const [A, B] = keys;
        click(byKey[A][0]); await sleep(30); click(byKey[B][0]); await sleep(120); // عدم تطابق أول مرة (ليس خطأ)
        click(byKey[A][1]); await sleep(30); click(byKey[B][0]); await sleep(120); // الآن رأت A من قبل → خطأ
      }
      for (const k of keys) { click(byKey[k][0]); await sleep(30); click(byKey[k][1]); await sleep(60); }
      return 'memory';
    }
    // تتبّع
    const box = st.querySelector('.trace-box');
    if (box && window.__trace && window.__trace.target) {
      const cv = box.querySelector('canvas.draw');
      const r = cv.getBoundingClientRect();
      const fire = (type, x, y) => cv.dispatchEvent(new PointerEvent(type, { clientX: r.left + x, clientY: r.top + y, pointerId: 1, bubbles: true }));
      const go = st.querySelector('.go');
      if (wrong) { fire('pointerdown', 5, 5); fire('pointermove', 30, 8); fire('pointerup', 30, 8); go.click(); await sleep(80); }
      for (const [x, y] of window.__trace.target) { fire('pointerdown', x, y); fire('pointermove', x + 1, y + 1); fire('pointerup', x + 1, y + 1); }
      go.click();
      return 'trace';
    }
    return false;
  }, { wrong });
}

async function playOne(p, skill, game, level, wrong, shotName) {
  await p.evaluate(({ skill, game, level }) => { window.__round = null; window.__app.go('play', { skill, game, level, fromParent: true }); }, { skill, game, level });
  await p.waitForFunction(() => window.__round && window.__round.state === 'playing', null, { timeout: 5000 });
  let shot = false, firstWrong = wrong;
  for (let i = 0; i < 60; i++) {
    const r = await p.evaluate(() => window.__round);
    if (r.state === 'done') break;
    await p.waitForTimeout(80);
    if (!shot && shotName) { await p.waitForTimeout(150); await p.screenshot({ path: path.join(SHOTS, shotName) }); shot = true; }
    const kind = await answer(p, { wrong: firstWrong });
    if (kind) firstWrong = false;
    await p.waitForTimeout(kind === 'trace' ? 150 : 60);
  }
  await p.waitForFunction(() => window.__round && window.__round.result, null, { timeout: 8000 });
  return p.evaluate(() => window.__round);
}

(async () => {
  const browser = await chromium.launch();
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    const errors = [];
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
    const tag = `${vp.width}x${vp.height}`;
    await p.goto(BASE + '?test=1');
    await p.click('[data-nav=start]');
    await p.waitForSelector('.tiles');
    await p.screenshot({ path: path.join(SHOTS, `${tag}-home.png`) });
    const skills = await p.evaluate(() => Object.values(window.__app.SKILLS).map((s) => ({ id: s.id, games: s.games.map((g) => g.id), noWrong: s.games.filter((g) => g.noWrong).map((g) => g.id) })));

    // ---- كل لعبة × مستويات × صح/غلط ----
    for (const s of skills) for (const g of s.games) for (const lvl of LEVELS) {
      for (const wrong of [false, true]) {
        const name = `${tag} ${s.id}/${g} L${lvl} ${wrong ? 'wrong' : 'right'}`;
        try {
          const r = await playOne(p, s.id, g, lvl, wrong, wrong ? null : `${tag}-${s.id}-${g}-L${lvl}.png`);
          ok(name + ' finishes', r.state === 'done' && r.level === lvl, JSON.stringify(r.result));
          if (wrong && s.noWrong.includes(g)) ok(name + ' no wrong answers (art/practice)', r.result.mistakes === 0, JSON.stringify(r.result));
          else if (wrong) ok(name + ' counts mistake', r.result.mistakes >= 1, JSON.stringify(r.result));
          else ok(name + ' no mistakes + stars', r.result.mistakes === 0 && r.result.stars >= 1, JSON.stringify(r.result));
        } catch (e) { ok(name, false, e.message.split('\n')[0]); }
      }
    }

    // ---- قواعد المستوى: صعود بعد جولتين نظيفتين، نزول بعد تعثّرين، لا صعود من أول مرة ----
    const lv = await p.evaluate(() => {
      const { engine } = window.__app;
      const st = { level: 3, clean: 0, fail: 0 };
      const a = engine.applyRound(st, 0), l1 = st.level; const b = engine.applyRound(st, 0), l2 = st.level;
      const c = engine.applyRound(st, 2), l3 = st.level; const d = engine.applyRound(st, 1), l4 = st.level;
      const top = { level: 10, clean: 0, fail: 0 }; engine.applyRound(top, 0); engine.applyRound(top, 0);
      const bot = { level: 1, clean: 0, fail: 0 }; engine.applyRound(bot, 1); engine.applyRound(bot, 1);
      return { l1, l2, l3, l4, top: top.level, bot: bot.level };
    });
    ok(`${tag} level rules`, lv.l1 === 3 && lv.l2 === 4 && lv.l3 === 4 && lv.l4 === 3 && lv.top === 10 && lv.bot === 1, JSON.stringify(lv));

    // ---- لا تكرار: كل مهارة، كل مستوى ----
    const rep = await p.evaluate(() => {
      const { engine, SKILLS, db } = window.__app;
      const out = {};
      for (const id of Object.keys(SKILLS)) {
        db.state('progress').seen[id] = {};
        for (const lvl of [1, 5, 10]) {
          db.state('progress').seen[id] = {}; (db.state('progress').uses ||= {})[id] = {};
          const pool = SKILLS[id].bank(lvl);
          const seen = []; let dup = false;
          for (let k = 0; k < Math.ceil(pool.length / 5); k++) for (const it of engine.pickItems(id, lvl, 5)) { if (seen.includes(it.id) && seen.length < pool.length) dup = true; seen.push(it.id); }
          out[id + '@' + lvl] = { pool: pool.length, dup, total: SKILLS[id].bank(10).length + 0 };
        }
      }
      return out;
    });
    for (const [k, v] of Object.entries(rep)) ok(`${tag} no-repeat ${k}`, !v.dup, JSON.stringify(v));
    // قاعدة «المثال لا يتكرر أكثر من ٣ مرات»: لا يصل مثال إلى ٤ مرات ما دام في البنك مثال لم يبلغ ٣
    const cap = await p.evaluate(() => {
      const { engine, SKILLS, db } = window.__app;
      const bad = [];
      for (const id of Object.keys(SKILLS)) {
        db.state('progress').seen[id] = {}; db.state('progress').uses[id] = {};
        const pool = SKILLS[id].bank(1);
        const count = {};
        for (let left = pool.length * 3; left > 0; left -= 4) for (const it of engine.pickItems(id, 1, Math.min(4, left))) count[it.id] = (count[it.id] || 0) + 1;
        if (Object.values(count).some((c) => c > 3)) bad.push(id);
        db.state('progress').seen[id] = {}; db.state('progress').uses[id] = {};
      }
      return bad;
    });
    ok(`${tag} no example shown more than 3 times`, cap.length === 0, cap.join(','));
    const bankSizes = await p.evaluate(() => Object.fromEntries(Object.values(window.__app.SKILLS).map((s) => [s.id, new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((l) => s.bank(l).map((i) => i.id))).size])));
    for (const [k, v] of Object.entries(bankSizes)) ok(`${tag} bank>=30 ${k}`, v >= 30, String(v));

    // ---- صحة إجابات الرياضيات ----
    const mathChk = await p.evaluate(() => {
      const { SKILLS } = window.__app; const bad = [];
      for (const lvl of [1, 2, 3, 5, 7, 8, 10]) {
        const max = lvl <= 2 ? 5 : lvl <= 7 ? 10 : 20;
        for (const it of SKILLS.math_addsub.bank(lvl)) {
          const r = it.op === '+' ? it.a + it.b : it.a - it.b;
          if (r !== it.r || r < 0 || it.top > max || (it.op === '+' ? it.r : it.a) > max) bad.push(lvl + ':' + it.id);
        }
        for (const it of SKILLS.math_tens.bank(lvl)) { const v = [0, 1, 2, 3].map((k) => it.start + k * it.step); if (v[3] > 100 || v.some((x, i) => i && x - v[i - 1] !== it.step)) bad.push('tens:' + it.id); }
      }
      return bad;
    });
    ok(`${tag} math answers correct`, mathChk.length === 0, mathChk.slice(0, 5).join(','));

    // ---- قسم تعلّمي الإنجليزي: كل درس يُفتح ويُكمل ----
    for (const topic of ['letters', 'colors', 'numbers', 'animals', 'fruits', 'body', 'family', 'classroom', 'feelings', 'phrases']) {
      await p.evaluate((topic) => { window.__learn = null; window.__app.go('learn', { topic }); }, topic);
      await p.waitForFunction(() => window.__learn && window.__learn.n > 0, null, { timeout: 4000 });
      const n = await p.evaluate(() => window.__learn.n);
      if (topic === 'animals') await p.screenshot({ path: path.join(SHOTS, `${tag}-learn-${topic}.png`) });
      for (let k = 0; k < n; k++) { await p.click('[data-next]'); await p.waitForTimeout(40); }
      const L = await p.evaluate(() => ({ ...window.__learn, end: !!document.querySelector('[data-nav=playLesson]'), txt: document.querySelector('.learn, .round-end')?.textContent || '' }));
      ok(`${tag} learn ${topic}`, L.done && L.end && n === 6 && !L.txt.includes('null'), JSON.stringify({ n, done: L.done }));
    }

    // ---- المديح: ١٢ جملة على الأقل ولا تتكرر ورا بعض ----
    const pr = await p.evaluate(() => { const { engine } = window.__app; const xs = Array.from({ length: 60 }, () => engine.praise().id); return { n: new Set(xs).size, adj: xs.some((x, i) => i && x === xs[i - 1]) }; });
    ok(`${tag} praise rotation`, pr.n >= 12 && !pr.adj, JSON.stringify(pr));

    // ---- عالم اللعبة: الخريطة، وطريق المستويات، والكنز، والألبوم، والخزانة ----
    await p.evaluate(() => { window.__app.go('home'); });
    await p.waitForSelector('.map .land');
    const lands = await p.evaluate(() => [...document.querySelectorAll('.map .land')].map((b) => b.dataset.nav));
    ok(`${tag} world map has 9 lands`, lands.length === 9 && lands.includes('garden') && lands.includes('story'), lands.join(','));
    ok(`${tag} map lands are big enough`, await p.evaluate(() => [...document.querySelectorAll('.land, .quest, .hud-btn, .coin')].every((b) => b.offsetWidth >= 48 && b.offsetHeight >= 48)));
    for (const area of ['arabic', 'math', 'english', 'unit', 'islamic', 'safety', 'art']) {
      await p.click(`.land[data-nav=${area}]`, { force: true });
      await p.waitForSelector('.lpath .lnode');
      const lp = await p.evaluate((area) => ({ n: document.querySelectorAll('.lpath .lnode[data-skill]').length, want: window.__app.AREAS[area].length, learn: !!document.querySelector('.lnode[data-nav=learnTopics]') }), area);
      ok(`${tag} level path ${area}`, lp.n === lp.want && (area !== 'english' || lp.learn), JSON.stringify(lp));
      if (area === 'math') await p.screenshot({ path: path.join(SHOTS, `${tag}-levelpath.png`) });
      await p.click('[data-nav=home]', { force: true }); await p.waitForSelector('.map .land');
    }
    // صندوق الكنز يعطي ملصقاً جديداً
    const before = await p.evaluate(() => (window.__app.db.state('progress').stickers || []).length);
    await playOne(p, 'math_numbers', null, 1, false, null);
    await p.waitForSelector('[data-chest]');
    await p.screenshot({ path: path.join(SHOTS, `${tag}-chest.png`) });
    await p.click('[data-chest]', { force: true });
    await p.waitForSelector('.sticker-pop');
    await p.waitForSelector('.round-end .tiles.two');
    const after = await p.evaluate(() => (window.__app.db.state('progress').stickers || []).length);
    ok(`${tag} chest gives a new sticker`, after === before + 1, before + '->' + after);
    await p.evaluate(() => { window.__app.go('album'); });
    await p.waitForSelector('.album');
    ok(`${tag} album shows collected stickers`, await p.evaluate(() => document.querySelectorAll('.alb.got').length) === after);
    // الخزانة: شراء بالنجوم، ورفض عند قلّة النجوم
    const shop = await p.evaluate(async () => {
      const { db, go } = window.__app; const P = db.state('progress');
      P.stars = 10; P.spent = 0; P.owned = ['d-pink', 'd-lilac']; P.wear = { dress: 'd-pink' };
      await go('wardrobe');
      document.querySelector('[data-slot=head]').click();
      document.querySelector('[data-item=crown]').click(); // ٢٠ نجمة: لا تكفي
      const poor = { owned: P.owned.includes('crown'), spent: P.spent };
      document.querySelector('[data-item=bow]').click(); // ٥ نجوم
      const rich = { owned: P.owned.includes('bow'), spent: P.spent, wear: P.wear.head, coin: document.querySelector('.coin .n').textContent, onHero: !!document.querySelector('.wr-hero .acc.head') };
      document.querySelector('[data-item=bow]').click(); // لبس بلا دفع مرة ثانية
      return { poor, rich, spent2: P.spent };
    });
    ok(`${tag} wardrobe refuses when stars are not enough`, !shop.poor.owned && shop.poor.spent === 0, JSON.stringify(shop));
    ok(`${tag} wardrobe buys and wears`, shop.rich.owned && shop.rich.spent === 5 && shop.rich.wear === 'bow' && shop.rich.coin === '٥' && shop.rich.onHero && shop.spent2 === 5, JSON.stringify(shop));
    await p.screenshot({ path: path.join(SHOTS, `${tag}-wardrobe.png`) });

    // ---- بوابة الأهل ----
    await p.evaluate(() => { window.__app.go('home'); });
    await p.click('[data-nav=parent]');
    await p.waitForSelector('.gate');
    await p.screenshot({ path: path.join(SHOTS, `${tag}-gate.png`) });
    const sum = await p.getAttribute('.gate', 'data-sum');
    await p.click('.key[data-k="0"]'); await p.click('.key.ok'); // إجابة خاطئة
    ok(`${tag} gate rejects wrong`, await p.isVisible('.gate'));
    for (const d of String(sum)) await p.click(`.key[data-k="${d}"]`);
    await p.click('.key.ok');
    await p.waitForSelector('.parent');
    ok(`${tag} gate opens dashboard`, await p.isVisible('.tabs'));
    await p.screenshot({ path: path.join(SHOTS, `${tag}-dash.png`), fullPage: true });

    // ▶ من اللوحة يشغّل اللعبة مباشرة
    await p.click('.skill-row[data-skill=ar_letters] .play-btn[data-game=hear]');
    await p.waitForFunction(() => window.__round && window.__round.game === 'hear' && window.__round.state === 'playing');
    ok(`${tag} ▶ launches game`, true);
    await p.evaluate(() => { window.__app.go('parentIn'); });
    await p.waitForSelector('.tabs');

    // ---- تتبّع القرآن ----
    await p.click('[data-tab=quran]');
    await p.waitForSelector('.sura-row');
    await p.fill('input.num[data-n="114"]', '٣'); await p.press('input.num[data-n="114"]', 'Enter'); await p.click('h3');
    await p.waitForTimeout(150);
    let q = await p.evaluate(() => window.__app.db.state('quran').suras[114]);
    ok(`${tag} quran arabic digits`, q.memorized === 3 && q.status === 'learning', JSON.stringify(q));
    await p.fill('input.num[data-n="114"]', '6'); await p.press('input.num[data-n="114"]', 'Enter');
    await p.waitForSelector('.overlay.cert');
    await p.screenshot({ path: path.join(SHOTS, `${tag}-cert.png`) });
    q = await p.evaluate(() => window.__app.db.state('quran').suras[114]);
    ok(`${tag} quran complete → done + certificate`, q.status === 'done' && q.due, JSON.stringify(q));
    await p.click('.overlay.cert .btn.ghost');
    await p.waitForSelector('.sura-row');
    await p.click('.sura-row[data-n="113"] .pm[aria-label="زائد"]');
    await p.waitForTimeout(150);
    q = await p.evaluate(() => window.__app.db.state('quran').suras[113]);
    ok(`${tag} quran + button`, q.memorized === 1, JSON.stringify(q));
    await p.screenshot({ path: path.join(SHOTS, `${tag}-quran.png`), fullPage: true });
    await p.click('[data-tab=settings]');
    await p.fill('input[data-f=name]', 'جود'); await p.press('input[data-f=name]', 'Tab');
    await p.click('.chip[data-ch="ب"]');
    await p.waitForTimeout(150);
    const s = await p.evaluate(() => window.__app.db.state('settings'));
    ok(`${tag} settings saved`, s.childName === 'جود' && s.focus.includes('ب'));
    const dl = p.waitForEvent('download');
    await p.click('[data-a=export]');
    const file = await dl; const fp = await file.path();
    const exp = JSON.parse(fs.readFileSync(fp, 'utf8'));
    ok(`${tag} export backup`, exp.app === 'rawdati' && exp.kv.settings.childName === 'جود');
    await p.click('[data-tab=voice]');
    await p.screenshot({ path: path.join(SHOTS, `${tag}-voice.png`) });

    // ---- الحديقة ----
    await p.evaluate(() => { window.__app.go('garden'); });
    await p.waitForSelector('.flower[data-n="114"]');
    ok(`${tag} garden bloom for done sura`, await p.evaluate(() => document.querySelector('.flower[data-n="114"]').classList.contains('bloom')));
    await p.screenshot({ path: path.join(SHOTS, `${tag}-garden.png`) });

    // ---- الجلسة الكاملة مع تذكير الاستراحة ----
    await p.evaluate(() => { window.__breakMs = 300; window.__app.go('session'); });
    for (let i = 0; i < 400; i++) {
      const sc = await p.evaluate(() => ({ end: !!document.querySelector('.play .tiles.two'), br: !!document.querySelector('[data-break]') }));
      if (sc.br) { await p.screenshot({ path: path.join(SHOTS, `${tag}-break.png`) }); await p.click('[data-break] .btn'); }
      if (sc.end) break;
      if (i === 3) await p.screenshot({ path: path.join(SHOTS, `${tag}-session-circle.png`) });
      await p.evaluate(() => { document.querySelector('[data-chest]:not([disabled])')?.click(); document.querySelector('[data-nav=tripGo]')?.click(); });
      await answer(p, { wrong: false });
      await p.evaluate(() => { document.querySelector('.emoji-opts .opt[data-ok]:not([disabled])')?.click(); });
      await p.waitForTimeout(120);
    }
    ok(`${tag} full session completes`, await p.isVisible('.play .tiles.two'));
    ok(`${tag} session started with the trip story`, await p.evaluate(() => (window.__spoken || []).some((x) => String(x).length > 0)));
    const sessLog = await p.evaluate(() => window.__app.db.state('progress').sessions || []);
    ok(`${tag} session logged`, sessLog.length >= 1);
    const spokenUnknown = await p.evaluate(async () => { const { catalog } = await import('./js/speech.js'); const ids = new Set(catalog().map((x) => x.id)); return window.__spoken.filter((x) => !ids.has(x) && !String(x).startsWith('http')); });
    ok(`${tag} every spoken sentence is in the catalog`, spokenUnknown.length === 0, spokenUnknown.slice(0, 5).join(','));
    await p.screenshot({ path: path.join(SHOTS, `${tag}-session-end.png`) });

    ok(`${tag} zero console errors`, errors.length === 0, errors.slice(0, 5).join(' | '));
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync(path.join(__dirname, 'e2e-results.json'), JSON.stringify(results, null, 1));
  console.log(`\n${results.length - fails}/${results.length} passed`);
  process.exit(fails ? 1 : 0);
})();
