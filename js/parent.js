// بوابة الأهل ولوحة الأم والإعدادات
import * as db from './db.js';
import * as audio from './audio.js';
import { SKILLS, AREAS, skillState, PROGRESS_DEFAULT, freshLeft } from './engine.js';
import { catalog } from './speech.js';
import { LETTERS, THEMES } from './data/arabic.js';
import { h, toAr, TEST } from './ui.js';
import { trackerPanel, RECITERS, ayahUrl, loadQuran } from './quran.js';
import { ORDER } from './quran-logic.js';
import { QURAN_DEFAULT } from './quran-logic.js';

export const SETTINGS_DEFAULT = { childName: '', focus: [], duration: 25, breakMin: 25, volume: 1, reciter: 'Husary_Muallim_128kbps', ayahReps: 2, newPerDay: 2, theme: 'auto' };
export const DOMAIN_NAMES = { LL: 'اللغة والتواصل والقراءة والكتابة الناشئة', HP: 'الصحة والتطور البدني', CG: 'العمليات المعرفية والمعلومات العامة', IE: 'التربية الإسلامية', SE: 'التطور الاجتماعي-العاطفي', PS: 'الوطنية والدراسات الاجتماعية', AL: 'نهج التعلم' };
const AREA_NAMES = { arabic: 'العربي', math: 'الرياضيات', english: 'English', unit: 'وحدات الروضة', art: 'الفن', safety: 'الأمان', islamic: 'التربية الإسلامية' };

// ---------- البوابة: جمع عددين من رقمين، بلوحة أرقام (بدون ضغط مطوّل) ----------
export function gate() {
  return new Promise((resolve) => {
    const a = 10 + Math.floor(Math.random() * 40), b = 10 + Math.floor(Math.random() * 40);
    let val = '', tries = 0;
    const disp = h('div', { class: 'gate-disp' }, '؟');
    const ov = h('div', { class: 'overlay gate', role: 'dialog', 'aria-label': 'بوابة الأهل', 'data-sum': TEST ? a + b : null },
      h('div', { class: 'gate-box' },
        h('h2', {}, 'للأهل فقط'),
        h('p', { class: 'gate-q' }, `${toAr(a)} + ${toAr(b)} = `, disp),
        h('div', { class: 'keypad' }, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(key), h('button', { class: 'key del', 'aria-label': 'مسح', onclick: () => { val = val.slice(0, -1); show(); } }, '⌫'), key(0),
          h('button', { class: 'key ok', 'aria-label': 'تأكيد', onclick: check }, '✓')),
        h('button', { class: 'btn ghost', onclick: () => close(false) }, 'إلغاء')));
    function key(n) { return h('button', { class: 'key', 'data-k': n, onclick: () => { if (val.length < 3) { val += n; show(); } } }, toAr(n)); }
    function show() { disp.textContent = val ? toAr(val) : '؟'; }
    function check() {
      if (+val === a + b) return close(true);
      tries++; val = ''; show(); ov.querySelector('.gate-box').classList.add('shake');
      setTimeout(() => ov.querySelector('.gate-box')?.classList.remove('shake'), 500);
      if (tries >= 3) close(false);
    }
    function close(ok) { ov.remove(); resolve(ok); }
    document.body.append(ov);
  });
}

// ---------- اللوحة ----------
export async function dashboard(root, { playGame, goHome }) {
  let tab = 'progress';
  const tabs = h('div', { class: 'tabs' });
  const body = h('div', { class: 'tab-body' });
  root.innerHTML = '';
  root.append(h('div', { class: 'parent-head' }, h('h2', {}, 'لوحة الأم'), h('button', { class: 'btn ghost', onclick: goHome }, '🏠 رجوع للبنت')), tabs, body);
  const T = { progress: '📊 التقدّم', quran: '📖 القرآن', settings: '⚙️ الإعدادات', voice: '🎙️ الأصوات' };
  function renderTabs() {
    tabs.innerHTML = '';
    for (const [k, v] of Object.entries(T)) tabs.append(h('button', { class: 'tab' + (k === tab ? ' on' : ''), 'data-tab': k, onclick: () => { tab = k; render(); } }, v));
  }
  async function render() {
    renderTabs();
    body.innerHTML = '';
    if (tab === 'progress') progress(body, playGame);
    if (tab === 'quran') await trackerPanel(body, render);
    if (tab === 'settings') settings(body, render);
    if (tab === 'voice') voices(body);
  }
  await render();
}

function rel(iso) {
  if (!iso) return 'لم تلعب بعد';
  const d = Math.round((Date.now() - new Date(iso)) / 864e5);
  return d <= 0 ? 'اليوم' : d === 1 ? 'أمس' : `قبل ${toAr(d)} أيام`;
}
function progress(body, playGame) {
  const p = db.state('progress');
  body.append(h('div', { class: 'card' }, h('p', {}, `⭐ مجموع النجوم: ${toAr(p.stars)}`), h('p', {}, `جلسات مكتملة: ${toAr((p.sessions || []).length)}`)));
  for (const [area, ids] of Object.entries(AREAS)) {
    const c = h('div', { class: 'card' }, h('h3', {}, AREA_NAMES[area] || area));
    for (const id of ids) {
      const s = SKILLS[id], st = skillState(id);
      const lvlSel = h('select', { 'aria-label': 'المستوى', 'data-skill': id }, ...Array.from({ length: 10 }, (_, i) => h('option', { value: i + 1, selected: i + 1 === st.level }, 'مستوى ' + toAr(i + 1))));
      c.append(h('div', { class: 'skill-row', 'data-skill': id },
        h('div', { class: 'sk-title' }, h('b', {}, s.title), h('small', {}, ` — ${DOMAIN_NAMES[s.domain]}`)),
        h('div', { class: 'sk-meta' }, h('span', { class: 'bar' }, h('i', { style: { width: st.level * 10 + '%' } })), ` المستوى ${toAr(st.level)} من ١٠ · ⭐ ${toAr(st.stars)} · ${rel(st.last)} · أمثلة جديدة: ${(({ left, total }) => toAr(left) + ' من ' + toAr(total))(freshLeft(id, st.level))}`),
        h('div', { class: 'sk-games' }, lvlSel, ...s.games.map((g) => h('button', { class: 'play-btn', 'data-game': g.id, title: g.title, onclick: () => playGame(id, g.id, +lvlSel.value) }, `▶ ${g.emoji} ${g.title}`)))));
    }
    body.append(c);
  }
}

function settings(body, rerender) {
  const s = db.state('settings');
  const save = () => db.saveNow('settings');
  const field = (label, el) => h('label', { class: 'field' }, h('span', {}, label), el);
  const name = h('input', { value: s.childName, placeholder: 'اسم البنت', 'data-f': 'name' });
  name.addEventListener('change', () => { s.childName = name.value.trim(); save(); });
  const dur = h('select', { 'data-f': 'duration' }, ...[15, 20, 25, 30].map((m) => h('option', { value: m, selected: s.duration === m }, toAr(m) + ' دقيقة')));
  dur.addEventListener('change', () => { s.duration = +dur.value; s.breakMin = +dur.value; save(); });
  const theme = h('select', {}, h('option', { value: 'auto', selected: s.theme === 'auto' }, 'تلقائي (يتغيّر كل أسبوع)'), ...THEMES.map((t) => h('option', { value: t.id, selected: s.theme === t.id }, t.emoji + ' ' + t.name.replace(/[ً-ْ]/g, ''))));
  theme.addEventListener('change', () => { s.theme = theme.value; save(); });
  const vol = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: s.volume });
  vol.addEventListener('change', () => { s.volume = +vol.value; save(); });
  const rec = h('select', {}, ...Object.entries(RECITERS).map(([k, v]) => h('option', { value: k, selected: s.reciter === k }, v)));
  rec.addEventListener('change', () => { s.reciter = rec.value; save(); });
  const reps = h('select', {}, ...[1, 2, 3].map((n) => h('option', { value: n, selected: s.ayahReps === n }, `تكرار الآية ${toAr(n)}`)));
  reps.addEventListener('change', () => { s.ayahReps = +reps.value; save(); });
  const per = h('select', {}, ...[1, 2, 3, 4, 5].map((n) => h('option', { value: n, selected: s.newPerDay === n }, `${toAr(n)} آية جديدة يومياً`)));
  per.addEventListener('change', () => { s.newPerDay = +per.value; save(); });
  const chips = h('div', { class: 'chips' }, ...LETTERS.map((l) => {
    const b = h('button', { class: 'chip' + (s.focus.includes(l.ch) ? ' on' : ''), 'data-ch': l.ch }, l.ch);
    b.onclick = () => { s.focus = s.focus.includes(l.ch) ? s.focus.filter((c) => c !== l.ch) : [...s.focus, l.ch]; b.classList.toggle('on'); save(); };
    return b;
  }));
  body.append(h('div', { class: 'card' }, h('h3', {}, 'عام'), field('اسم البنت', name), field('مدة الجلسة (وتذكير الاستراحة)', dur), field('موضوع الأسبوع', theme), field('مستوى الصوت', vol)),
    h('div', { class: 'card' }, h('h3', {}, 'الحروف التي نركّز عليها'), h('p', { class: 'muted' }, 'تظهر أكثر في الألعاب. اتركيها فارغة للتوزيع المتساوي.'), chips),
    h('div', { class: 'card' }, h('h3', {}, 'القرآن'), field('القارئ', rec), field('التكرار', reps), field('الحفظ الجديد', per)));

  const file = h('input', { type: 'file', accept: 'application/json', hidden: true });
  file.addEventListener('change', async () => {
    const f = file.files[0]; if (!f) return;
    try { await db.importAll(JSON.parse(await f.text())); alert('تم الاستيراد. سيُعاد تحميل التطبيق.'); location.reload(); }
    catch (e) { alert('تعذّر الاستيراد: ' + e.message); }
  });
  body.append(h('div', { class: 'card' }, h('h3', {}, 'النسخ الاحتياطي'),
    h('button', { class: 'btn', 'data-a': 'export', onclick: async () => {
      const data = await db.exportAll();
      const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })), download: `rawdati-backup-${new Date().toISOString().slice(0, 10)}.json` });
      document.body.append(a); a.click(); a.remove();
    } }, '⬇️ تصدير نسخة احتياطية'),
    h('button', { class: 'btn ghost', onclick: () => file.click() }, '⬆️ استيراد نسخة'), file),
  h('div', { class: 'card danger' }, h('h3', {}, 'تصفير'),
    h('p', { class: 'muted' }, 'يحذف كل التقدّم والنجوم وتتبّع القرآن والتسجيلات من هذا الجهاز.'),
    h('button', { class: 'btn red', 'data-a': 'reset', onclick: async () => {
      if (!confirm('متأكدة؟ سيُحذف كل التقدّم. يُنصح بالتصدير أولاً.')) return;
      if (!confirm('تأكيد أخير: حذف كل شيء؟')) return;
      await db.wipe(); location.reload();
    } }, '🗑️ تصفير كل شيء')));
}

// ---------- الأصوات: حالة الملفات وتسجيل الأم ----------
function voices(body) {
  const all = catalog();
  const missing = all.filter((p) => !audio.hasAudio(p));
  body.append(h('div', { class: 'card' }, h('h3', {}, 'ملفات الصوت'),
    h('p', {}, `جمل التطبيق: ${toAr(all.length)} — لها صوت مفحوص: ${toAr(all.length - missing.length)} — تظهر نصاً: ${toAr(missing.length)}`),
    downloader('⬇️ تحميل كل أصوات التطبيق للاستخدام بدون إنترنت', async () => audio.allFiles()),
    downloader('⬇️ تحميل تلاوة جزء عمّ والفاتحة (حجم كبير، يُفضّل على الواي فاي)', async () => {
      const data = await loadQuran(); const rec = db.state('settings').reciter;
      return [ayahUrl(rec, 1, 1), ...ORDER.flatMap((n) => Array.from({ length: data.suras.find((x) => x.n === n).ayahs }, (_, i) => ayahUrl(rec, n, i + 1)))];
    })));
  const packs = [...new Set(all.map((p) => p.pack))];
  const sel = h('select', {}, ...packs.map((k) => h('option', { value: k }, k)));
  const list = h('div', { class: 'rec-list' });
  const draw = () => {
    list.innerHTML = '';
    for (const p of all.filter((x) => x.pack === sel.value).slice(0, 400)) list.append(recRow(p));
  };
  sel.addEventListener('change', draw);
  body.append(h('div', { class: 'card' }, h('h3', {}, 'سجّلي بصوتك (اختياري)'),
    h('p', { class: 'muted' }, 'تسجيلك يحلّ محلّ الصوت الآلي لهذه الجملة. يبقى على هذا الجهاز فقط.'), sel, list));
  draw();
}
function downloader(label, listFn) {
  const out = h('small', { class: 'muted' });
  const b = h('button', { class: 'btn ghost', onclick: async () => {
    b.disabled = true;
    const files = await listFn(); let done = 0, bad = 0;
    for (let i = 0; i < files.length; i += 6) {
      await Promise.all(files.slice(i, i + 6).map((f) => fetch(f).then((r) => { if (!r.ok) bad++; }).catch(() => bad++)));
      done = Math.min(files.length, i + 6); out.textContent = ` ${toAr(done)} / ${toAr(files.length)}`;
    }
    out.textContent = bad ? ` اكتمل مع ${toAr(bad)} ملفات لم تُحمَّل — أعيدي المحاولة` : ' ✓ اكتمل التحميل';
    b.disabled = false;
  } }, label);
  return h('div', {}, b, out);
}
function recRow(p) {
  const row = h('div', { class: 'rec-row' }, h('span', { class: 'rec-t' }, p.t + (audio.hasAudio(p) ? '' : ' ⚠️')));
  const play = h('button', { class: 'pm', 'aria-label': 'تشغيل', onclick: () => { audio.unlock(); audio.say(p); } }, '▶');
  const recB = h('button', { class: 'pm', 'aria-label': 'تسجيل' }, '🎙️');
  const delB = h('button', { class: 'pm', 'aria-label': 'حذف التسجيل', onclick: async () => { await db.del(p.id, 'rec'); delB.hidden = true; } }, '🗑');
  db.get(p.id, 'rec').then((b) => { delB.hidden = !b; });
  let mr = null;
  recB.onclick = async () => {
    if (mr) { mr.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      mr = new MediaRecorder(stream);
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        await db.set(p.id, new Blob(chunks, { type: mr.mimeType || 'audio/mp4' }), 'rec');
        mr = null; recB.textContent = '🎙️'; delB.hidden = false;
      };
      mr.start(); recB.textContent = '⏹';
    } catch (e) { alert('لم نتمكن من استعمال الميكروفون: ' + e.message); }
  };
  row.append(play, recB, delB);
  return row;
}
export { PROGRESS_DEFAULT, QURAN_DEFAULT };
