// رسومات «رحلة البطلة»: جزر مرسومة بالكامل (SVG أصلي)، والبحر، والمنطاد الذي تسافر فيه البطلة.
// كل جزيرة لها معلم يدل على مادتها. لا صور خارجية ولا شيء منقول من ألعاب موجودة.

let uid = 0;
const id = (p) => `${p}${++uid}`;

// قاعدة الجزيرة: ظل في الماء، وزبد، ورمل، وعشب، ثم المعلم فوقها
function base(inner, { grass = ['#8ee06a', '#3fae4a'], sand = ['#fff1c1', '#f3c46b'], night = false } = {}) {
  const g = id('g'), s = id('s'), w = id('w');
  return `<svg viewBox="0 0 200 170" class="isl-svg" aria-hidden="true">
  <defs>
    <radialGradient id="${w}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${night ? '#1d2b6b' : '#2a8fd6'}" stop-opacity=".55"/><stop offset="1" stop-color="${night ? '#1d2b6b' : '#2a8fd6'}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sand[0]}"/><stop offset="1" stop-color="${sand[1]}"/></linearGradient>
    <linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${grass[0]}"/><stop offset="1" stop-color="${grass[1]}"/></linearGradient>
  </defs>
  <ellipse cx="100" cy="146" rx="96" ry="22" fill="url(#${w})"/>
  <ellipse cx="100" cy="138" rx="86" ry="17" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="10 7" opacity=".75" class="foam"/>
  <path d="M18 132 C22 116 50 108 100 108 C150 108 178 116 182 132 C176 148 140 154 100 154 C60 154 24 148 18 132 Z" fill="url(#${s})"/>
  <path d="M28 124 C36 106 64 98 100 98 C136 98 164 106 172 124 C160 134 136 138 100 138 C64 138 40 134 28 124 Z" fill="url(#${g})"/>
  <path d="M40 118 C60 108 80 106 100 106" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${inner}
</svg>`;
}

const palm = (x, y, s = 1, flip = false) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
  <path d="M0 0 C2 -14 6 -26 4 -40" stroke="#9a6234" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M4 -40 C-8 -46 -20 -44 -26 -36 C-14 -40 -6 -38 4 -40 Z M4 -40 C14 -50 28 -48 32 -40 C22 -44 12 -42 4 -40 Z M4 -40 C0 -54 10 -60 18 -58 C10 -54 6 -48 4 -40 Z M4 -40 C-4 -52 -16 -56 -22 -50 C-12 -50 -4 -46 4 -40 Z" fill="#2fa84f"/>
  <circle cx="2" cy="-38" r="3" fill="#7a4a22"/><circle cx="7" cy="-37" r="3" fill="#7a4a22"/></g>`;
const flower = (x, y, c = '#ff6fae') => `<g transform="translate(${x} ${y})"><path d="M0 0 V-8" stroke="#2e8b3d" stroke-width="2"/>
  <circle cx="-3" cy="-10" r="3" fill="${c}"/><circle cx="3" cy="-10" r="3" fill="${c}"/><circle cx="0" cy="-13" r="3" fill="${c}"/><circle cx="0" cy="-7" r="3" fill="${c}"/><circle cx="0" cy="-10" r="2" fill="#ffd84d"/></g>`;
const bush = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-8" cy="-4" r="8" fill="#37a447"/><circle cx="4" cy="-7" r="10" fill="#45b653"/><circle cx="12" cy="-2" r="7" fill="#2f9a40"/><circle cx="2" cy="-10" r="3" fill="#fff" opacity=".25"/></g>`;

// ١) جزيرة الحروف: قلعة بأبراج وأعلام ولافتة «أ»
const castle = () => base(`
  ${palm(34, 122, .8)}${bush(160, 124, .9)}${flower(52, 128)}${flower(150, 130, '#b388ff')}
  <g>
    <rect x="62" y="64" width="76" height="58" rx="4" fill="#f2e6ff"/><rect x="62" y="64" width="76" height="58" rx="4" fill="none" stroke="#b79be0" stroke-width="2.5"/>
    <path d="M62 64 h10 v-8 h10 v8 h12 v-8 h12 v8 h12 v-8 h10 v8 h10" fill="none" stroke="#b79be0" stroke-width="2.5"/>
    <rect x="52" y="44" width="22" height="78" rx="3" fill="#fbe2f1" stroke="#e39bc4" stroke-width="2.5"/>
    <rect x="126" y="44" width="22" height="78" rx="3" fill="#fbe2f1" stroke="#e39bc4" stroke-width="2.5"/>
    <path d="M48 46 L63 18 L78 46 Z" fill="#ff6fae" stroke="#d6337f" stroke-width="2"/><path d="M122 46 L137 18 L152 46 Z" fill="#ff6fae" stroke="#d6337f" stroke-width="2"/>
    <path d="M63 18 V8 l12 4 l-12 4" fill="#ffd84d"/><path d="M137 18 V8 l12 4 l-12 4" fill="#5ab8ff"/>
    <path d="M86 122 V100 a14 14 0 0 1 28 0 V122 Z" fill="#8a5a3c"/><path d="M100 86 V122" stroke="#6b4129" stroke-width="2"/>
    <rect x="57" y="62" width="12" height="14" rx="6" fill="#7fc8ff"/><rect x="131" y="62" width="12" height="14" rx="6" fill="#7fc8ff"/>
    <rect x="78" y="70" width="44" height="22" rx="7" fill="#fff" stroke="#d6337f" stroke-width="2"/>
    <text x="100" y="88" text-anchor="middle" font-size="19" font-weight="800" fill="#d6337f" font-family="Baloo Bhaijaan 2, sans-serif">أ ب</text>
  </g>`);

// ٢) جزيرة الأرقام: منارة مخططة بأرقام
const lighthouse = () => base(`
  ${palm(158, 124, .85, true)}${bush(40, 126, .9)}${flower(60, 130, '#ffd84d')}
  <g>
    <path d="M84 122 L90 48 H110 L116 122 Z" fill="#fff"/>
    <path d="M86.5 96 L88.5 74 H111.5 L113.5 96 Z" fill="#ff5c7a"/><path d="M84.6 122 L85.6 110 H114.4 L115.4 122 Z" fill="#ff5c7a"/>
    <path d="M84 122 L90 48 H110 L116 122 Z" fill="none" stroke="#c9c2d9" stroke-width="2"/>
    <rect x="86" y="36" width="28" height="14" rx="3" fill="#ffe680" stroke="#e0a800" stroke-width="2"/>
    <path d="M84 36 L100 20 L116 36 Z" fill="#ff5c7a" stroke="#c23552" stroke-width="2"/>
    <path d="M114 42 L150 30 L150 54 Z M86 42 L50 30 L50 54 Z" fill="#fff6a8" opacity=".55" class="beam"/>
    <text x="100" y="69" text-anchor="middle" font-size="13" font-weight="800" fill="#ff5c7a" font-family="Baloo Bhaijaan 2, sans-serif">١٢٣</text>
    <text x="100" y="107" text-anchor="middle" font-size="12" font-weight="800" fill="#5b4b8a" font-family="Baloo Bhaijaan 2, sans-serif">٤٥٦</text>
    <path d="M94 122 V110 a6 6 0 0 1 12 0 V122 Z" fill="#5b8bd6"/>
  </g>`);

// ٣) جزيرة الحفظ: حامل مصحف (رَحْل) بين الزهور
const quranIsle = () => base(`
  ${flower(40, 126)}${flower(52, 132, '#b388ff')}${flower(150, 128, '#ffd84d')}${flower(162, 132)}${flower(140, 134, '#5ab8ff')}${bush(30, 124, .8)}${bush(172, 124, .8)}
  <g>
    <path d="M70 120 L100 84 L130 120" stroke="#a0662f" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M70 120 L100 84 L130 120" stroke="#c98a4b" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M100 86 C88 72 70 70 58 74 L64 100 C76 96 90 98 100 108 Z" fill="#1f8a5b" stroke="#136843" stroke-width="2"/>
    <path d="M100 86 C112 72 130 70 142 74 L136 100 C124 96 110 98 100 108 Z" fill="#1f8a5b" stroke="#136843" stroke-width="2"/>
    <path d="M100 88 C90 78 76 76 66 79 L70 97 C80 95 92 97 100 104 Z" fill="#fffbea"/><path d="M100 88 C110 78 124 76 134 79 L130 97 C120 95 108 97 100 104 Z" fill="#fffbea"/>
    <path d="M73 85 C82 83 90 85 96 89 M74 91 C82 89 90 91 96 95 M104 89 C110 85 118 83 127 85 M104 95 C110 91 118 89 126 91" stroke="#2e7d5b" stroke-width="1.6" fill="none" opacity=".7"/>
    <path d="M100 60 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 Z" fill="#ffd84d" class="twinkle"/>
  </g>`, { grass: ['#a8ec8a', '#4fbf5c'] });

// ٤) جزيرة الإنجليزي: برج ساعة ومكعبات ABC
const clockTower = () => base(`
  ${palm(36, 124, .8)}${bush(166, 124, .8)}
  <g>
    <rect x="86" y="44" width="28" height="78" fill="#c9b8ff" stroke="#8d74d6" stroke-width="2"/>
    <path d="M82 46 L100 20 L118 46 Z" fill="#7d5fd6" stroke="#5b3fb3" stroke-width="2"/>
    <circle cx="100" cy="60" r="10" fill="#fff" stroke="#5b3fb3" stroke-width="2.5"/><path d="M100 60 V53 M100 60 L105 63" stroke="#5b3fb3" stroke-width="2" stroke-linecap="round"/>
    <rect x="92" y="78" width="16" height="12" rx="2" fill="#7fc8ff"/><rect x="92" y="96" width="16" height="12" rx="2" fill="#7fc8ff"/>
    <g font-family="Baloo 2, Baloo Bhaijaan 2, sans-serif" font-weight="800" font-size="15" text-anchor="middle">
      <rect x="42" y="100" width="22" height="22" rx="4" fill="#ff6fae" stroke="#d6337f" stroke-width="2"/><text x="53" y="116" fill="#fff">A</text>
      <rect x="128" y="100" width="22" height="22" rx="4" fill="#5ab8ff" stroke="#2a7fc4" stroke-width="2"/><text x="139" y="116" fill="#fff">B</text>
      <rect x="138" y="78" width="22" height="22" rx="4" fill="#ffc93c" stroke="#d89b00" stroke-width="2" transform="rotate(8 149 89)"/><text x="149" y="94" fill="#fff" transform="rotate(8 149 89)">C</text>
    </g>
  </g>`);

// ٥) جزيرة الاكتشاف: شجرة كبيرة وعدسة مكبّرة وفطر
const forest = () => base(`
  ${flower(150, 132, '#ffd84d')}${flower(60, 132)}
  <g>
    <path d="M96 122 C98 104 96 92 92 82 H108 C104 92 102 104 104 122 Z" fill="#9a6234"/>
    <circle cx="80" cy="66" r="22" fill="#3fae4a"/><circle cx="118" cy="62" r="24" fill="#35a043"/><circle cx="100" cy="46" r="26" fill="#4cc157"/>
    <circle cx="92" cy="38" r="7" fill="#fff" opacity=".2"/>
    <circle cx="84" cy="58" r="4" fill="#ff5c7a"/><circle cx="116" cy="50" r="4" fill="#ff5c7a"/><circle cx="108" cy="72" r="4" fill="#ff5c7a"/>
    <g transform="translate(140 96) rotate(-30)"><circle r="13" fill="#bfe8ff" fill-opacity=".7" stroke="#5b4b8a" stroke-width="4"/><rect x="-3" y="12" width="6" height="18" rx="3" fill="#5b4b8a"/><path d="M-6 -5 a8 8 0 0 1 8 -6" stroke="#fff" stroke-width="2.5" fill="none"/></g>
    <g transform="translate(52 120)"><rect x="-3" y="-10" width="6" height="10" fill="#fff4e0"/><path d="M-12 -10 a12 10 0 0 1 24 0 Z" fill="#ff5c7a"/><circle cx="-4" cy="-15" r="2" fill="#fff"/><circle cx="4" cy="-13" r="1.6" fill="#fff"/></g>
  </g>`, { grass: ['#7ed957', '#2f9a40'] });

// ٦) جزيرة الإيمان: مسجد بقبة ومئذنة وهلال
const mosque = () => base(`
  ${palm(30, 124, .75)}${palm(172, 124, .75, true)}
  <g>
    <rect x="66" y="78" width="68" height="44" fill="#fff8ec" stroke="#e2c690" stroke-width="2"/>
    <path d="M74 78 C74 50 126 50 126 78 Z" fill="#2bb5a3" stroke="#1b8a7c" stroke-width="2"/>
    <path d="M84 62 C90 56 98 54 104 54" stroke="#fff" stroke-opacity=".4" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M100 52 V42" stroke="#d6a400" stroke-width="2.5"/><path d="M104 36 a6 6 0 1 1 -6 -4 a4.6 4.6 0 1 0 6 4 Z" fill="#ffc93c"/>
    <rect x="140" y="50" width="12" height="72" fill="#fff8ec" stroke="#e2c690" stroke-width="2"/><rect x="137" y="64" width="18" height="5" rx="2" fill="#2bb5a3"/>
    <path d="M140 50 L146 34 L152 50 Z" fill="#2bb5a3" stroke="#1b8a7c" stroke-width="1.5"/>
    <path d="M92 122 V104 a8 8 0 0 1 16 0 V122 Z" fill="#1b8a7c"/>
    <path d="M74 98 V90 a4 4 0 0 1 8 0 V98 Z M118 98 V90 a4 4 0 0 1 8 0 V98 Z" fill="#7fd6c8"/>
  </g>`, { sand: ['#fff4d6', '#f0cf86'] });

// ٧) جزيرة الأبطال: بيت تدريب بسقف ودرع وحزام
const dojo = () => base(`
  ${bush(36, 124, .9)}${palm(166, 124, .8, true)}
  <g>
    <rect x="68" y="80" width="64" height="42" fill="#fff3e6" stroke="#e0a070" stroke-width="2"/>
    <path d="M56 82 C70 74 80 62 100 56 C120 62 130 74 144 82 Z" fill="#ff7a59" stroke="#c94e30" stroke-width="2"/>
    <path d="M62 66 C74 60 86 50 100 46 C114 50 126 60 138 66 L130 66 C120 60 110 54 100 52 C90 54 80 60 70 66 Z" fill="#ff9a7a"/>
    <rect x="80" y="92" width="16" height="30" fill="#c94e30"/><rect x="104" y="92" width="16" height="30" fill="#c94e30"/>
    <path d="M70 88 H130" stroke="#222" stroke-width="5"/><path d="M98 88 l-6 10 M102 88 l6 10" stroke="#222" stroke-width="4" stroke-linecap="round"/>
    <path d="M100 26 l14 5 v10 c0 9 -6 14 -14 18 c-8 -4 -14 -9 -14 -18 v-10 Z" fill="#5ab8ff" stroke="#2a7fc4" stroke-width="2"/>
    <path d="M94 41 l5 5 9 -10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
  </g>`);

// ٨) جزيرة الألوان: قوس قزح ولوح رسم
const rainbow = () => base(`
  ${flower(40, 130)}${flower(160, 130, '#5ab8ff')}${bush(30, 124, .7)}
  <g>
    <path d="M44 118 a56 56 0 0 1 112 0" stroke="#ff5c7a" stroke-width="7" fill="none"/>
    <path d="M51 118 a49 49 0 0 1 98 0" stroke="#ff9f43" stroke-width="7" fill="none"/>
    <path d="M58 118 a42 42 0 0 1 84 0" stroke="#ffd84d" stroke-width="7" fill="none"/>
    <path d="M65 118 a35 35 0 0 1 70 0" stroke="#4cc157" stroke-width="7" fill="none"/>
    <path d="M72 118 a28 28 0 0 1 56 0" stroke="#5ab8ff" stroke-width="7" fill="none"/>
    <path d="M79 118 a21 21 0 0 1 42 0" stroke="#a678ff" stroke-width="7" fill="none"/>
    <g transform="translate(100 96)"><path d="M-16 26 L0 -6 L16 26 M0 -6 V26" stroke="#9a6234" stroke-width="3" fill="none"/>
      <rect x="-14" y="-2" width="28" height="22" rx="2" fill="#fff" stroke="#9a6234" stroke-width="2"/>
      <circle cx="-5" cy="7" r="4" fill="#ff6fae"/><path d="M2 14 q5 -10 9 -4" stroke="#5ab8ff" stroke-width="3" fill="none" stroke-linecap="round"/></g>
  </g>`);

// ٩) جزيرة الحكايات: بيت صغير بنافذة مضيئة تحت الهلال
const nightIsle = () => base(`
  <g>
    <path d="M150 34 a14 14 0 1 1 -12 -18 a11 11 0 1 0 12 18 Z" fill="#ffe680"/>
    <path d="M50 30 l2 4 4 1 -3 3 1 4 -4 -2 -4 2 1 -4 -3 -3 4 -1 Z M70 50 l1.5 3 3 .5 -2 2 .5 3 -3 -1.5 -3 1.5 .5 -3 -2 -2 3 -.5 Z M126 60 l1.5 3 3 .5 -2 2 .5 3 -3 -1.5 -3 1.5 .5 -3 -2 -2 3 -.5 Z" fill="#fff6a8" class="twinkle"/>
    ${bush(42, 124, .8)}
    <rect x="76" y="82" width="48" height="40" fill="#ffe3c2" stroke="#c98a4b" stroke-width="2"/>
    <path d="M70 84 L100 58 L130 84 Z" fill="#7d5fd6" stroke="#5b3fb3" stroke-width="2"/>
    <rect x="84" y="92" width="14" height="12" rx="2" fill="#ffd84d"/><rect x="84" y="92" width="14" height="12" rx="2" fill="#fff" opacity=".35" class="glow"/>
    <path d="M106 122 V100 h12 V122 Z" fill="#8a5a3c"/>
    <path d="M140 124 C146 112 156 112 160 124 Z" fill="#5b3fb3"/>
  </g>`, { grass: ['#6ccf8a', '#2f8f5a'], sand: ['#f5e1b0', '#d9b46a'], night: true });

// جزيرة الأسبوع: جزيرة عشبية وفي وسطها رسمة موضوع الأسبوع
export const themeIsland = (src) => base(`${palm(36, 124, .85)}${palm(166, 124, .8, true)}${flower(58, 130)}${flower(146, 132, '#b388ff')}
  ${src ? `<image href="${src}" x="62" y="38" width="76" height="76"/>` : ''}`);

export const ISLAND_ART = { arabic: castle, math: lighthouse, garden: quranIsle, english: clockTower, unit: forest, islamic: mosque, safety: dojo, art: rainbow, story: nightIsle };

// المنطاد: البطلة تجلس في السلة وتلوّح
export function balloonSVG(heroSVG = '') {
  const b = id('b');
  return `<svg viewBox="0 0 160 200" class="balloon-svg" aria-hidden="true">
  <defs><radialGradient id="${b}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  <path d="M80 8 C40 8 18 38 18 68 C18 100 52 120 64 140 H96 C108 120 142 100 142 68 C142 38 120 8 80 8 Z" fill="#ff6fae"/>
  <path d="M80 8 C62 8 52 38 52 68 C52 100 66 120 70 140 H90 C94 120 108 100 108 68 C108 38 98 8 80 8 Z" fill="#ffd84d"/>
  <path d="M80 8 C74 8 70 38 70 68 C70 100 76 120 78 140 H82 C84 120 90 100 90 68 C90 38 86 8 80 8 Z" fill="#5ab8ff"/>
  <path d="M80 8 C40 8 18 38 18 68 C18 100 52 120 64 140 H96 C108 120 142 100 142 68 C142 38 120 8 80 8 Z" fill="url(#${b})"/>
  <path d="M30 72 C50 80 110 80 130 72" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none"/>
  <path d="M66 140 L60 160 M94 140 L100 160 M78 140 L76 160 M82 140 L84 160" stroke="#8a5a3c" stroke-width="2"/>
  <g transform="translate(58 118) scale(.36)">${heroSVG}</g>
  <rect x="54" y="158" width="52" height="30" rx="6" fill="#c98a4b"/><path d="M54 168 H106 M54 178 H106 M66 158 V188 M80 158 V188 M94 158 V188" stroke="#9a6234" stroke-width="1.6"/>
  </svg>`;
}
