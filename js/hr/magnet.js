// One scroll, swipe or key press plays the whole way to the next resting place. Nothing is ever left half done.
import { clamp, calm } from './core.js';

// A page gives its resting places from top to bottom: [{ y, el }]. They are read again for every move, so a resized window is no trouble.
let read = null, move = null;
const end = () => document.documentElement.scrollHeight - innerHeight;
const places = () => { const last = end(), out = []; for (const s of [...read(), { y: last }]) { const y = Math.round(clamp(s.y, 0, last)); if (!out.length || y > out.at(-1).y + 24) out.push({ y, el: s.el }); else if (s.y >= last) out.at(-1).y = y; } return out; };

// Leaves at once, lands softly
const curve = (u) => { const a = 1 - (1 - u) ** 3, b = u * u * (3 - 2 * u); return b + (a - b) * u; };
const run = (to) => {
  const from = scrollY, far = Math.abs(to - from); if (far < 2) { move = null; return; }
  const m = { to, dir: Math.sign(to - from), part: 0 }, time = clamp(650 + (480 * far) / innerHeight, 700, 2300); let last = 0, spent = 0; move = m; // a hitch holds the move up, it never skips a part of it
  const step = (now) => { if (move !== m) return; spent += last ? Math.min(34, now - last) : 16; last = now; m.part = clamp(spent / time); scrollTo({ top: from + (to - from) * curve(m.part), behavior: 'instant' }); if (m.part < 1) requestAnimationFrame(step); else { move = null; quiet = now; } };
  requestAnimationFrame(step);
};
let quiet = 0;

// To the next place in a direction. On the way there, turning back works at once and going further works once most of the move has been seen.
const go = (dir) => {
  if (move && move.dir === dir && move.part < 0.6) return false;
  const base = move && move.dir === dir ? move.to : scrollY, all = places(), next = dir > 0 ? all.find((s) => s.y > base + 4) : all.findLast((s) => s.y < base - 4);
  if (next) run(next.y); return true;
};
// The nth resting place of a section
export const goTo = (el, nth = 0) => { const s = read && places().filter((x) => x.el === el)[nth]; if (!s) return false; if (calm.matches) scrollTo({ top: s.y, behavior: 'instant' }); else run(s.y); return true; };
const settle = () => { if (move) return; const near = places().reduce((a, b) => (Math.abs(b.y - scrollY) < Math.abs(a.y - scrollY) ? b : a)); run(near.y); };

// A section taller than the window is read in two stops, its top and its end. One that is only slightly taller rests at its end.
export const flat = (el, y = el.getBoundingClientRect().top + scrollY, slight = 0.2) => { const more = el.offsetHeight - innerHeight; return more <= innerWidth * 0.05 + 20 ? [{ y, el }] : more <= innerHeight * slight ? [{ y: y + more, el }] : [{ y, el }, { y: y + more, el }]; };
// A section that holds the screen rests at these parts of its scene
export const pinned = (el, parts) => { const y = el.getBoundingClientRect().top + scrollY, room = el.offsetHeight - innerHeight; return parts.map((p) => ({ y: y + room * p, el })); };

export function magnet(list) {
  read = list;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || a.classList.contains('skip')) return;
    const el = document.getElementById(a.hash.slice(1)); if (!el || !goTo(el)) return;
    e.preventDefault(); history.pushState(null, '', a.hash); el.tabIndex = -1; el.focus({ preventScroll: true });
  });
  if (calm.matches) return; // with reduced motion the page scrolls as usual

  // A trackpad keeps sending for a second after the fingers have left: that tail is part of the same gesture
  // The browser bundles events, so a new push shows in the speed and not in the size of one event
  let last = 0, size = 0, sign = 0, begun = 0, sum = 0, done = false, speed = 0, low = 0;
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    e.preventDefault(); const now = e.timeStamp, dir = Math.sign(e.deltaY), d = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1), gap = Math.max(4, now - last), age = now - begun; speed += (d / gap - speed) * (1 - Math.exp(-gap / 70));
    const fresh = gap > 170 || dir !== sign || (age > 350 && speed > low * 2 + 0.6), notches = age > 450 && gap > 20 && d === size && d >= 60;
    if (fresh || (notches && done)) { begun = now; sum = 0; done = false; low = speed = d / Math.min(gap, 16); }
    low = age < 350 ? speed : Math.min(low, speed); last = now; size = d; sign = dir; sum += d; if (!done && sum >= 10) done = go(dir);
  }, { passive: false });

  let touch = null;
  addEventListener('touchstart', (e) => { touch = e.touches.length === 1 && (visualViewport?.scale ?? 1) < 1.05 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, done: false, way: 0 } : null; }, { passive: true });
  addEventListener('touchmove', (e) => {
    if (!touch || e.touches.length > 1) { touch = null; return; }
    const x = touch.x - e.touches[0].clientX, y = touch.y - e.touches[0].clientY; if (!touch.way && Math.hypot(x, y) > 6) touch.way = Math.abs(x) > Math.abs(y) ? 1 : 2;
    if (touch.way !== 2 || (y < 0 && scrollY <= 0 && !move)) return; // sideways, or pulling the top of the page down
    if (e.cancelable) e.preventDefault(); if (!touch.done && Math.abs(y) > 22) touch.done = go(Math.sign(y));
  }, { passive: false });

  let tab = -1e9;
  addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { tab = performance.now(); return; }
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.target.closest('input, textarea, select, [contenteditable]') || (e.key === ' ' && e.target.closest('button, summary'))) return;
    const dir = { ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (dir) { e.preventDefault(); go(dir); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); run(e.key === 'Home' ? 0 : end()); }
  });

  // Moved some other way, such as with the scroll bar: the nearest place pulls the page in
  let timer = 0, bar = false; const later = () => { clearTimeout(timer); timer = setTimeout(() => { if (bar) later(); else if (performance.now() - tab > 900) settle(); }, 220); };
  addEventListener('mousedown', (e) => { bar = e.clientX >= document.documentElement.clientWidth; if (bar) move = null; }); addEventListener('mouseup', () => { bar = false; }); addEventListener('mousemove', (e) => { if (!e.buttons) bar = false; });
  addEventListener('scroll', () => { if (!move && performance.now() - quiet > 120) later(); }, { passive: true }); addEventListener('resize', later);
}
