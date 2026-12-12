// سجلّ الجمل المسموعة (نواة مشتركة)
const REG = new Map();
export function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
export function ph(t, opts = {}) {
  const kind = opts.kind || 'sentence';
  const id = (opts.lang === 'en' ? 'e' : 'a') + kind[0] + '_' + fnv(t + '|' + (opts.carrier || ''));
  if (REG.has(id)) return REG.get(id);
  const p = { id, t, kind, lang: opts.lang || 'ar', pack: opts.pack || 'core', ...(opts.carrier ? { carrier: opts.carrier } : {}), ...(opts.alt ? { alt: opts.alt } : {}) };
  REG.set(id, p);
  return p;
}
export function catalog() { return [...REG.values()]; }
export function byId(id) { return REG.get(id); }

