// يستبدل كل إيموجي في الصفحة برسمة ثلاثية الأبعاد موحّدة (Fluent Emoji 3D من Microsoft، رخصة MIT،
// انظري img/e/LICENSE). يبقى حرف الإيموجي نفسه داخل العنصر مخفياً، فلا يتغير نص الصفحة ولا الاختبارات.
// ما ليس له رسمة (مثل الأعلام) يبقى كما هو.
const HAVE = new Set(['1f0cf','1f300','1f303','1f304','1f305','1f307','1f308','1f30a','1f30d','1f317','1f319','1f31e','1f31f','1f324','1f326','1f327','1f32a','1f32c','1f32d','1f330','1f331','1f332','1f333','1f334','1f335','1f337','1f338','1f339','1f33a','1f33b','1f33c','1f33d','1f33e','1f33f','1f340','1f341','1f342','1f343','1f344','1f345','1f347','1f349','1f34a','1f34b','1f34c','1f34d','1f34e','1f350','1f352','1f353','1f354','1f355','1f357','1f35a','1f35e','1f35f','1f366','1f369','1f36a','1f36b','1f36c','1f36d','1f36f','1f370','1f373','1f375','1f37d','1f380','1f381','1f383','1f388','1f389','1f392','1f399','1f3a0','1f3a1','1f3a7','1f3a8','1f3ae','1f3af','1f3b2','1f3b5','1f3c0','1f3c1','1f3c3-200d-2640','1f3c5','1f3c6','1f3ca','1f3d6','1f3d9','1f3dc','1f3df','1f3e0','1f3e1','1f3e2','1f3e5','1f3ea','1f3eb','1f3f0','1f3f9','1f400','1f402','1f404','1f405','1f407','1f408','1f40a','1f40c','1f40d','1f410','1f411','1f412','1f413','1f414','1f415','1f418','1f419','1f41a','1f41b','1f41c','1f41d','1f41e','1f41f','1f420','1f422','1f424','1f425','1f426','1f427','1f428','1f42a','1f42b','1f42c','1f42d','1f42e','1f42f','1f430','1f431','1f433','1f434','1f435','1f436','1f437','1f438','1f43a','1f43b','1f43c','1f43e','1f440','1f441','1f442','1f443','1f444','1f445','1f446','1f44a','1f44b','1f44d','1f44e','1f44f','1f450','1f451','1f452','1f453','1f455','1f456','1f457','1f45f','1f466','1f467','1f468','1f468-200d-1f373','1f468-200d-1f692','1f468-200d-2708','1f469','1f469-200d-1f33e','1f469-200d-1f3eb','1f469-200d-2695','1f46e','1f46f','1f474','1f475','1f476','1f477','1f478','1f485','1f486-200d-2640','1f487-200d-2640','1f48a','1f48c','1f48e','1f490','1f499','1f49a','1f4a1','1f4a2','1f4a5','1f4a7','1f4aa','1f4ac','1f4ad','1f4b0','1f4ba','1f4c4','1f4ca','1f4cb','1f4cd','1f4cf','1f4d2','1f4d6','1f4d7','1f4da','1f4db','1f4de','1f4e2','1f4e3','1f4e6','1f4f1','1f4fa','1f501','1f50a','1f50c','1f50d','1f511','1f512','1f514','1f51f','1f522','1f524','1f525','1f527','1f52a','1f531','1f533','1f534','1f535','1f53a','1f53c','1f54a','1f54b','1f54c','1f552','1f56f','1f576','1f577','1f58a','1f58d','1f590','1f5a8','1f5bc','1f5d1','1f5d3','1f5e3','1f5e8','1f5fa','1f5ff','1f606','1f60a','1f60b','1f61d','1f61f','1f620','1f622','1f628','1f62e','1f634','1f637','1f642','1f645-200d-2640','1f646-200d-2640','1f647-200d-2640','1f648','1f64a','1f64b-200d-2640','1f64c','1f64f','1f680','1f682','1f68c','1f690','1f692','1f693','1f695','1f697','1f69c','1f6a2','1f6a9','1f6aa','1f6ab','1f6b0','1f6b2','1f6b6-200d-2640','1f6b8','1f6bd','1f6bf','1f6c1','1f6cb','1f6cd','1f6cf','1f6d2','1f6dd','1f6e1','1f6e3','1f7e1','1f7e2','1f7e3','1f7e5','1f7e8','1f7eb','1f7f0','1f912','1f915','1f917','1f91a','1f91d','1f925','1f927','1f929','1f92b','1f932','1f937-200d-2640','1f938-200d-2640','1f941','1f944','1f945','1f947','1f94b','1f950','1f952','1f955','1f957','1f95a','1f95b','1f95c','1f95d','1f963','1f964','1f966','1f969','1f96b','1f96d','1f96f','1f971','1f973','1f975','1f976','1f980','1f981','1f982','1f984','1f985','1f986','1f987','1f988','1f989','1f98a','1f98b','1f98c','1f98e','1f992','1f993','1f998','1f99a','1f99c','1f9a9','1f9ad','1f9b4','1f9b5','1f9b6','1f9b7','1f9b8-200d-2640','1f9ba','1f9c0','1f9c1','1f9c2','1f9c3','1f9c4','1f9ca','1f9cd-200d-2640','1f9d1-200d-1f3a8','1f9d1-200d-1f527','1f9d2','1f9e0','1f9e1','1f9e2','1f9e3','1f9e4','1f9e5','1f9e6','1f9e9','1f9ed','1f9f1','1f9f3','1f9f4','1f9f8','1f9f9','1f9fa','1f9fb','1f9fc','1f9fd','1fa70','1fa71','1fa73','1fa74','1fa7a','1fa80','1fa81','1fa84','1fa90','1fa91','1fa9c','1fa9e','1fa9f','1faa5','1faa8','1faad','1fab0','1fab1','1fab4','1fab5','1fab6','1faba','1fabb','1fabc','1fad0','1fad2','1fad7','1fae7','1faf6','2195','21a9','23f0','23f3','23f9','25b6','2600','2601','2602','2604','2615','261d','2694','2696','2699','26a0','26bd','26c4','26c5','26c8','26f5','26fa','2702','2705','2708','2709','270b','270d','270f','2728','2744','2753','2754','2764','2795','27a1','2b05','2b06','2b07','2b1c','2b50','2b55','3030']);
const RE = /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?|[\u{1F3FB}-\u{1F3FF}])*)/gu;
const keyOf = (e) => [...e].filter((c) => c !== '\uFE0F').map((c) => c.codePointAt(0).toString(16)).join('-');
export const emojiSrc = (e) => { const k = keyOf(e); return HAVE.has(k) ? `img/e/${k}.webp` : null; };
const SKIP = 'svg,script,style,textarea,input,canvas,.em,.no-em';

function wrapText(node) {
  const t = node.data;
  if (!t || !RE.test(t)) return;
  RE.lastIndex = 0;
  const p = node.parentElement;
  if (!p || p.closest(SKIP)) return;
  const frag = document.createDocumentFragment();
  let last = 0, m, changed = false;
  while ((m = RE.exec(t))) {
    const src = emojiSrc(m[0]);
    if (!src) continue;
    if (m.index > last) frag.append(t.slice(last, m.index));
    const s = document.createElement('span');
    s.className = 'em';
    s.style.backgroundImage = `url("${src}")`;
    const i = document.createElement('i');
    i.textContent = m[0];
    s.append(i);
    frag.append(s);
    last = m.index + m[0].length; changed = true;
  }
  if (!changed) return;
  if (last < t.length) frag.append(t.slice(last));
  node.replaceWith(frag);
}
function scan(root) {
  if (root.nodeType === 3) return wrapText(root);
  if (root.nodeType !== 1 || root.closest?.(SKIP)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const list = []; let n;
  while ((n = w.nextNode())) list.push(n);
  list.forEach(wrapText);
}
export function startEmojiArt(root = document.body) {
  scan(root);
  new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') wrapText(m.target);
      else m.addedNodes.forEach(scan);
    }
  }).observe(root, { childList: true, subtree: true, characterData: true });
}
