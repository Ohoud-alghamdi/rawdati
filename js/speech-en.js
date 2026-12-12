// جمل الإنجليزي: التعليمات بالعربي، والكلمة نفسها بالإنجليزي.
import { ph } from './phrase-core.js';
const A = (t) => ph(t, { pack: 'english' });
// كلمات/حروف إنجليزية مفردة: تُولَّد داخل جملة حاملة ثم يُقصّ آخرها
const LET = (t) => ph(t, { lang: 'en', kind: 'syllable', pack: 'english', carrier: 'The letter' });
const WRD = (t) => ph(t, { lang: 'en', kind: 'syllable', pack: 'english', carrier: 'The word is' });
const SND = (t, ipa) => { const p = ph(t, { lang: 'en', kind: 'phoneme', pack: 'english', carrier: 'The sound is' }); p.ipa = ipa; return p; };
const SEN = (t) => ph(t, { lang: 'en', pack: 'english' });

export const EN_AR = {
  whereLetter: A('أَيْنَ هَذَا الْحَرْفُ؟'),
  bigSmall: A('ابْحَثِي عَنِ الْحَرْفِ الْكَبِيرِ وَالْحَرْفِ الصَّغِيرِ الْمُتَشَابِهَيْنِ.'),
  popLetter: A('فَرْقِعِي بَالُونَاتِ هَذَا الْحَرْفِ:'),
  whichSound: A('أَيُّ حَرْفٍ يُصْدِرُ هَذَا الصَّوْتَ؟'),
  firstSound: A('مَا الصَّوْتُ الْأَوَّلُ فِي هَذِهِ الْكَلِمَةِ؟'),
  blend: A('اسْمَعِي الْأَصْوَاتَ، وَرَكِّبِيهَا. مَا الْكَلِمَةُ؟'),
  hearWord: A('اسْمَعِي الْكَلِمَةَ بِالْإِنْجِلِيزِيِّ، وَاخْتَارِي الصُّورَةَ.'),
  sayName: A('مَا اسْمُ هَذَا بِالْإِنْجِلِيزِيِّ؟ اضْغَطِي لِتَسْمَعِي، ثُمَّ اضْغَطِي مَرَّةً ثَانِيَةً لِتَخْتَارِي.'),
  popWord: A('فَرْقِعِي بَالُونَاتِ هَذِهِ الْكَلِمَةِ:'),
  whatSay: A('مَاذَا نَقُولُ بِالْإِنْجِلِيزِيِّ؟ اضْغَطِي لِتَسْمَعِي، ثُمَّ اضْغَطِي مَرَّةً ثَانِيَةً لِتَخْتَارِي.'),
  whichPic: A('اسْمَعِي الْجُمْلَةَ، وَاخْتَارِي الصُّورَةَ الْمُنَاسِبَةَ.'),
  order: A('اسْمَعِي الْجُمْلَةَ، ثُمَّ رَتِّبِي كَلِمَاتِهَا.'),
};
// الحروف A–Z
export const LETTERS_EN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const EN_LETTER = Object.fromEntries(LETTERS_EN.map((L) => [L, LET(L + '.')]));
// الأصوات بترتيب Letters and Sounds (المرحلة ٢ ثم ٣): s a t p / i n m d / g o c k / e u r / h b f l / j v w x / y z qu
export const PHONICS_ORDER = ['s', 'a', 't', 'p', 'i', 'n', 'm', 'd', 'g', 'o', 'c', 'k', 'e', 'u', 'r', 'h', 'b', 'f', 'l', 'j', 'v', 'w', 'x', 'y', 'z', 'q'];
const IPA = { s: 's', a: 'æ', t: 't', p: 'p', i: 'ɪ', n: 'n', m: 'm', d: 'd', g: 'ɡ', o: 'ɒ', c: 'k', k: 'k', e: 'ɛ', u: 'ʌ', r: 'r', h: 'h', b: 'b', f: 'f', l: 'l', j: 'dʒ', v: 'v', w: 'w', x: 'ks', y: 'j', z: 'z', q: 'kw' };
export const SOUND = Object.fromEntries(PHONICS_ORDER.map((l) => [l, SND(l, IPA[l])]));
// كلمة مفتاحية لكل صوت (صورة + كلمة)
export const KEYWORDS = { s: ['sun', '☀️'], a: ['ant', '🐜'], t: ['tiger', '🐯'], p: ['pig', '🐷'], i: ['insect', '🐞'], n: ['nest', '🪺'], m: ['moon', '🌙'], d: ['dog', '🐕'],
  g: ['goat', '🐐'], o: ['octopus', '🐙'], c: ['cat', '🐱'], k: ['kite', '🪁'], e: ['egg', '🥚'], u: ['umbrella', '☂️'], r: ['rabbit', '🐰'], h: ['hat', '👒'], b: ['ball', '⚽'],
  f: ['fish', '🐟'], l: ['lion', '🦁'], j: ['jellyfish', '🪼'], v: ['van', '🚐'], w: ['worm', '🪱'], x: ['fox', '🦊'], y: ['yo-yo', '🪀'], z: ['zebra', '🦓'], q: ['queen', '👸'] };
// كلمات CVC للتركيب
export const CVC = [['cat', '🐱'], ['sun', '☀️'], ['pig', '🐷'], ['dog', '🐕'], ['hat', '👒'], ['bed', '🛏️'], ['bus', '🚌'], ['map', '🗺️'], ['van', '🚐'], ['fox', '🦊'],
  ['box', '📦'], ['pen', '🖊️'], ['bat', '🦇'], ['rat', '🐀'], ['hen', '🐔'], ['bug', '🐛'], ['log', '🪵'], ['fan', '🪭'], ['net', '🥅'], ['mug', '☕']];

// المفردات حسب الموضوع
export const VOCAB = {
  colors: [['red', '#e63946'], ['blue', '#1d4ed8'], ['yellow', '#facc15'], ['green', '#16a34a'], ['orange', '#f97316'], ['purple', '#7c3aed'], ['pink', '#f472b6'], ['brown', '#8b5a2b'], ['black', '#111111'], ['white', '#ffffff']],
  numbers: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'].map((w, i) => [w, String(i + 1)]),
  animals: [['cat', '🐱'], ['dog', '🐕'], ['cow', '🐄'], ['horse', '🐴'], ['sheep', '🐑'], ['camel', '🐫'], ['lion', '🦁'], ['elephant', '🐘'], ['rabbit', '🐰'], ['fish', '🐟'], ['bird', '🐦'], ['duck', '🦆'], ['chicken', '🐔']],
  fruits: [['apple', '🍎'], ['banana', '🍌'], ['orange', '🍊'], ['grapes', '🍇'], ['watermelon', '🍉'], ['strawberry', '🍓'], ['mango', '🥭'], ['pear', '🍐'], ['lemon', '🍋'], ['cherry', '🍒']],
  body: [['head', '🙂'], ['eyes', '👀'], ['ear', '👂'], ['nose', '👃'], ['mouth', '👄'], ['hand', '✋'], ['foot', '🦶'], ['teeth', '🦷'], ['arm', '💪'], ['hair', '💇‍♀️']],
  family: [['mother', '👩'], ['father', '👨'], ['sister', '👧'], ['brother', '👦'], ['baby', '👶'], ['grandmother', '👵'], ['grandfather', '👴'], ['family', '👨‍👩‍👧']],
  classroom: [['book', '📖'], ['pencil', '✏️'], ['bag', '🎒'], ['chair', '🪑'], ['crayon', '🖍️'], ['scissors', '✂️'], ['teacher', '👩‍🏫'], ['ruler', '📏']],
  feelings: [['happy', '😊'], ['sad', '😢'], ['angry', '😠'], ['scared', '😨'], ['tired', '😴'], ['surprised', '😮']],
};
export const EN_WORD = {};
for (const list of [...Object.values(VOCAB), CVC, Object.values(KEYWORDS)]) for (const [w] of list) EN_WORD[w] = WRD(w + '.');

// عبارات وجمل بسيطة، ومواقفها
export const PHRASES = [
  ['hello', 'Hello!', '👋', 'قَابَلْتِ صَدِيقَتَكِ فِي الصَّبَاحِ، مَاذَا تَقُولِينَ؟'],
  ['goodbye', 'Goodbye!', '🚶‍♀️', 'انْتَهَى اللَّعِبُ، وَصَدِيقَتُكِ ذَاهِبَةٌ إِلَى بَيْتِهَا، مَاذَا تَقُولِينَ؟'],
  ['thanks', 'Thank you!', '🎁', 'أَعْطَتْكِ صَدِيقَتُكِ هَدِيَّةً، مَاذَا تَقُولِينَ؟'],
  ['morning', 'Good morning!', '🌅', 'اسْتَيْقَظْتِ، وَرَأَيْتِ مَامَا فِي الصَّبَاحِ، مَاذَا تَقُولِينَ؟'],
  ['night', 'Good night!', '🛏️', 'حَانَ وَقْتُ النَّوْمِ، مَاذَا تَقُولِينَ؟'],
  ['please', 'Please.', '🙏', 'تُرِيدِينَ أَنْ تَطْلُبِي الْقَلَمَ بِأَدَبٍ، مَاذَا تَقُولِينَ؟'],
  ['sorry', 'Sorry.', '😟', 'اصْطَدَمْتِ بِصَدِيقَتِكِ بِدُونِ قَصْدٍ، مَاذَا تَقُولِينَ؟'],
  ['name', 'My name is…', '🙋‍♀️', 'سَأَلَتْكِ الْمُعَلِّمَةُ عَنِ اسْمِكِ، مَاذَا تَقُولِينَ؟'],
  ['howare', 'How are you?', '🤗', 'تُرِيدِينَ أَنْ تَسْأَلِي صَدِيقَتَكِ عَنْ حَالِهَا، مَاذَا تَقُولِينَ؟'],
  ['fine', "I'm fine, thank you.", '😊', 'سَأَلَتْكِ صَدِيقَتُكِ: كَيْفَ حَالُكِ؟ مَاذَا تَقُولِينَ؟'],
  ['yes', 'Yes, please.', '🍪', 'عَرَضَتْ عَلَيْكِ صَدِيقَتُكِ كَعْكَةً وَأَنْتِ تُرِيدِينَهَا، مَاذَا تَقُولِينَ؟'],
  ['no', 'No, thank you.', '🙅‍♀️', 'عَرَضَتْ عَلَيْكِ صَدِيقَتُكِ شَيْئًا لَا تُرِيدِينَهُ، مَاذَا تَقُولِينَ بِأَدَبٍ؟'],
  ['welcome', "You're welcome.", '🤝', 'قَالَتْ لَكِ صَدِيقَتُكِ: شُكْرًا، مَاذَا تَقُولِينَ؟'],
  ['excuse', 'Excuse me.', '🚪', 'تُرِيدِينَ أَنْ تَمُرِّي، وَالطَّرِيقُ ضَيِّقٌ، مَاذَا تَقُولِينَ؟'],
].map(([id, en, emoji, sit]) => ({ id, en, emoji, p: SEN(en), sit: A(sit) }));
// جمل للترتيب
export const ORDER_SENTENCES = [['My', 'name', 'is'], ['Thank', 'you'], ['Good', 'morning'], ['How', 'are', 'you'], ['Good', 'night'], ['I', 'am', 'happy'], ['I', 'like', 'apples'], ['This', 'is', 'a', 'cat'], ['I', 'am', 'fine'], ['I', 'love', 'my', 'family']]
  .map((ws) => ({ id: ws.join('_'), words: ws, p: SEN(ws.join(' ') + (ws[0] === 'How' ? '?' : '.')), wp: ws.map((w) => WRD(w + '.')) }));

// ===== قسم «تعلّمي الإنجليزي»: دروس بطاقات قبل اللعب =====
export const LEARN = {
  intro: A('هَيَّا نَتَعَلَّمُ كَلِمَاتٍ جَدِيدَةً بِالْإِنْجِلِيزِيِّ!'),
  pick: A('اخْتَارِي الدَّرْسَ الَّذِي تُحِبِّينَهُ.'),
  repeat: A('اسْمَعِي، وَرَدِّدِي مَعِي:'),
  tapCard: A('اضْغَطِي عَلَى الْبِطَاقَةِ لِتَسْمَعِي مَرَّةً أُخْرَى، وَعَلَى السَّهْمِ لِلْبِطَاقَةِ التَّالِيَةِ.'),
  letter: A('هَذَا الْحَرْفُ، وَهَذَا صَوْتُهُ، وَهَذِهِ كَلِمَةٌ تَبْدَأُ بِهِ:'),
  done: A('أَحْسَنْتِ! تَعَلَّمْتِ كَلِمَاتٍ جَدِيدَةً. هَيَّا نَلْعَبُ بِهَا!'),
  topic: {
    letters: A('دَرْسُ الْحُرُوفِ.'), colors: A('دَرْسُ الْأَلْوَانِ.'), numbers: A('دَرْسُ الْأَعْدَادِ.'), animals: A('دَرْسُ الْحَيَوَانَاتِ.'), fruits: A('دَرْسُ الْفَوَاكِهِ.'),
    body: A('دَرْسُ جِسْمِي.'), family: A('دَرْسُ أُسْرَتِي.'), classroom: A('دَرْسُ أَشْيَاءِ الْفَصْلِ.'), feelings: A('دَرْسُ الْمَشَاعِرِ.'), phrases: A('دَرْسُ التَّحِيَّاتِ وَالْكَلِمَاتِ الْمُهَذَّبَةِ.'),
  },
};
