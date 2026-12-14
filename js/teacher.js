// المعلمة: امرأة بحجاب، رسم SVG أصلي. تتحرك شفتاها أثناء الكلام، والضغط عليها يعيد التعليمات.
import * as audio from './audio.js';

export const TEACHER_SVG = `
<svg viewBox="0 0 120 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="hj" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c084fc"/><stop offset="1" stop-color="#a855f7"/></linearGradient>
  </defs>
  <!-- الكتفان والعباءة -->
  <path d="M14 130 C16 98 34 86 60 86 C86 86 104 98 106 130 Z" fill="#5b4b8a"/>
  <!-- الحجاب الخلفي -->
  <path d="M60 8 C30 8 18 32 20 58 C21 78 30 96 60 100 C90 96 99 78 100 58 C102 32 90 8 60 8 Z" fill="url(#hj)"/>
  <!-- الوجه -->
  <ellipse cx="60" cy="56" rx="27" ry="31" fill="#f3c9a4"/>
  <!-- إطار الحجاب حول الوجه -->
  <path d="M60 20 C40 20 31 36 32 56 C32 70 36 80 42 86 C36 84 28 74 27 58 C26 34 40 16 60 16 C80 16 94 34 93 58 C92 74 84 84 78 86 C84 80 88 70 88 56 C89 36 80 20 60 20 Z" fill="#9333ea"/>
  <!-- طرف الحجاب تحت الذقن -->
  <path d="M38 84 C46 94 74 94 82 84 C80 96 70 104 60 104 C50 104 40 96 38 84 Z" fill="url(#hj)"/>
  <!-- الحاجبان -->
  <path d="M43 45 Q49 41 55 44" stroke="#5a3b2a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <path d="M65 44 Q71 41 77 45" stroke="#5a3b2a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <!-- العينان -->
  <g class="eyes">
    <ellipse cx="49" cy="53" rx="4" ry="5" fill="#3b2a20"/><circle cx="50.3" cy="51.4" r="1.4" fill="#fff"/>
    <ellipse cx="71" cy="53" rx="4" ry="5" fill="#3b2a20"/><circle cx="72.3" cy="51.4" r="1.4" fill="#fff"/>
  </g>
  <!-- الخدّان -->
  <ellipse cx="42" cy="64" rx="5" ry="3" fill="#f29c9c" opacity=".55"/>
  <ellipse cx="78" cy="64" rx="5" ry="3" fill="#f29c9c" opacity=".55"/>
  <!-- الأنف -->
  <path d="M60 57 Q58 63 61 64" stroke="#d9a07c" stroke-width="2" fill="none" stroke-linecap="round"/>
  <!-- الفم: مبتسم، ويُفتح أثناء الكلام -->
  <path class="mouth-closed" d="M51 71 Q60 78 69 71" stroke="#b5485a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <ellipse class="mouth-open" display="none" cx="60" cy="73" rx="6" ry="4.5" fill="#b5485a"/>
  <!-- دبوس الحجاب -->
  <circle cx="84" cy="88" r="3" fill="#ffd166"/>
</svg>`;

export function mountTeacher(host) {
  const wrap = document.createElement('div');
  wrap.className = 'teacher-wrap';
  wrap.innerHTML = `<button class="teacher" aria-label="المعلمة — اضغطي لتعيد الكلام">${TEACHER_SVG}</button><div class="bubble" hidden></div>`;
  host.appendChild(wrap);
  const btn = wrap.querySelector('.teacher');
  const bubble = wrap.querySelector('.bubble');
  btn.addEventListener('click', () => { audio.unlock(); audio.repeat(); });
  const off = audio.onSpeak((ev) => {
    if (!wrap.isConnected) return off();
    if (ev.type === 'start') { btn.classList.add('talking'); }
    if (ev.type === 'text') { bubble.hidden = false; bubble.textContent = ev.p.t; bubble.classList.toggle('fallback', !ev.soft); }
    if (ev.type === 'end' || ev.type === 'stop') { btn.classList.remove('talking'); bubble.hidden = true; bubble.classList.remove('fallback'); }
  });
  return wrap;
}
