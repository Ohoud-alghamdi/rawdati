// أدوات واجهة صغيرة
export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function sample(a, n) { return shuffle(a).slice(0, n); }
export function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const TEST = new URLSearchParams(location.search).has('test');
export function toAr(n) { return String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]); }
export function toEn(s) { return String(s).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); }
export function today(d = new Date()) { const z = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }
export function addDays(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return today(d); }
export function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
export function confetti(host, n = 18) {
  const box = h('div', { class: 'confetti' });
  for (let i = 0; i < n; i++) box.append(h('i', { style: { left: Math.random() * 100 + '%', animationDelay: Math.random() * 0.4 + 's', background: rnd(['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#c77dff']) } }));
  host.append(box); setTimeout(() => box.remove(), 1800);
}
