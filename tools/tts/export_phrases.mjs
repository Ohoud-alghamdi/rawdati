// يصدّر كل الجمل المسموعة إلى tools/out/phrases.json
import fs from 'fs';
import { catalog } from '../../js/speech.js';
const out = new URL('../out/', import.meta.url).pathname;
fs.mkdirSync(out, { recursive: true });
const all = catalog();
fs.writeFileSync(out + 'phrases.json', JSON.stringify(all, null, 1));
console.log(all.length, 'phrases →', out + 'phrases.json');
