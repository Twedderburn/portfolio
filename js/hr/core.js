// What every scene shares: the chosen track, the clock, scrolling, the pointer and the videos.
export const { tracks, bodies } = window.HOVER_RACER;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
export const span = (v, a, b) => clamp((v - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const small = matchMedia('(max-width: 60rem)');

// The car, paint and names that go with each track
export const WORLD = {
  shibuya: { hot: '#ff5c9e', name: 'Shibuya Crossing', kanji: '渋谷', look: [0, 0], fire: [0.1, 0.75, 1], text: 'A hairpin, a loop, a wall ride, a long drop and a run round the city blocks.' },
  sakura: { hot: '#ff6f9f', name: 'Sakura Forest', kanji: '桜の森', look: [0, 4], fire: [0.15, 0.62, 1], text: 'Climbing S-bends, a hairpin, a slow garden climb and a bridge over your own road.' },
  undersea: { hot: '#4be8e0', name: 'Sunken Shrine', kanji: '海底神社', look: [3, 0], fire: [0.2, 1, 0.9], text: 'A dive to the sea floor, a loop, one huge left and a trench hairpin.' },
  warehouse: { hot: '#ffa23a', name: 'Warehouse Nine', kanji: '九番倉庫', look: [2, 3], fire: [1, 0.5, 0.15], text: 'A lap of the whole site: two halls, the container port and the loading bays.' },
  satoyama: { hot: '#ffc24b', name: 'Satoyama Road', kanji: '里山', look: [4, 0], fire: [0.35, 0.7, 1], text: 'A steep climb, a long ridge straight, five quick bends and a run round the village.' },
};
export const KEYS = Object.keys(WORLD);

export const state = { track: document.body.dataset.track || 'sakura', paused: calm.matches, time: 0, speed: 0, px: 0, py: 0, light: false };
const heard = [];
export const onTrack = (f) => { heard.push(f); f(state.track); };
export const setTrack = (key) => { if (key === state.track) return; state.track = key; document.body.dataset.track = key; heard.forEach((f) => f(key)); };

// Style writes that change nothing are skipped, so a still page costs nothing
const kept = new WeakMap();
export const put = (el, prop, v) => { let o = kept.get(el); if (!o) kept.set(el, (o = {})); if (o[prop] !== v) { o[prop] = v; el.style[prop] = v; } };

// Scenes: called on every picture while they are on screen. p runs from 0 to 1 while a tall scene is held in place.
// Positions are measured once and again only when the page changes size: reading them while drawing would make the browser lay out the page each time.
const scenes = []; let W = innerWidth, H = innerHeight;
export const view = () => [W, H];
const measure = () => { W = innerWidth; H = innerHeight; for (const s of scenes) { const m = s.place ? s.place() : null; s.h = s.el.offsetHeight; s.y = m ? m[0] : s.el.getBoundingClientRect().top + scrollY; s.hold = m ? m[1] : -Infinity; } };
const topOf = (s) => Math.max(s.hold, s.y - scrollY);
const where = (s) => { const t = topOf(s), room = s.h - H; return room > 40 ? clamp(-t / room) : clamp((H - t) / (H + s.h)); };
export const scene = (el, draw, place) => {
  const s = { el, draw, place, seen: false, p: 0, top: 0 }; scenes.push(s); measure();
  new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; if (s.seen) s.p = where(s); el.dispatchEvent(new CustomEvent(s.seen ? 'enter' : 'leave')); wake(); }, { rootMargin: '10% 0px' }).observe(el);
  return s;
};
addEventListener('resize', measure); addEventListener('load', measure); new ResizeObserver(measure).observe(document.body);

// A computer that cannot keep up gets smaller pictures, then fewer of them, instead of a jerky page
let quality = 1, slow = 0, count = 0;
const watch = (ms) => { count++; if (ms > 22) slow++; if (count < 40) return; if (slow > 14) { if (quality > 0.5) quality *= 0.8; else state.light = true; } count = slow = 0; };

let last = 0, y = scrollY, tx = 0, ty = 0, busy = false;
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = e.clientX / W - 0.5; ty = e.clientY / H - 0.5; }, { passive: true });
const frame = (now) => {
  // Fast screens (120 Hz and up) are drawn at every second or third refresh
  if (now - last < 9.5) { requestAnimationFrame(frame); return; }
  watch(now - last); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  if (!state.paused) state.time += dt;
  const v = (scrollY - y) / Math.max(dt, 0.004) / H; y = scrollY; state.speed += (v - state.speed) * Math.min(1, dt * 8);
  const k = Math.min(1, dt * 5), still = state.paused || calm.matches; state.px += ((still ? 0 : tx) - state.px) * k; state.py += ((still ? 0 : ty) - state.py) * k;
  let any = false;
  for (const s of scenes) if (s.seen) { any = true; if (s.el.under) continue; // another scene lies over it
    s.top = topOf(s); s.p += (where(s) - s.p) * (calm.matches ? 1 : Math.min(1, dt * 11)); s.draw(s.p, dt, s); }
  busy = any; if (any) requestAnimationFrame(frame);
};
const wake = () => { if (!busy) { busy = true; last = performance.now(); count = slow = 0; requestAnimationFrame(frame); } };

// Videos load when first needed and run only while they are seen
const wanted = new Set(), sharp = document.createElement('video').canPlayType('video/webm; codecs="vp9"') !== '';
export const film = (video, on) => {
  if (on) { wanted.add(video); if (!video.src) { video.src = `img/hr/film/${video.dataset.film}${sharp ? (small.matches ? '-s.webm' : '.webm') : '-s.mp4'}`; } if (!state.paused && video.paused) video.play().catch(() => {}); }
  else if (wanted.delete(video) || !video.paused) video.pause();
};
export const makeFilm = (name, still) => { const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', poster: still }); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.dataset.film = name; return v; };

const button = $('[data-pause]');
const label = () => { button.textContent = state.paused ? 'Play motion' : 'Pause motion'; document.body.classList.toggle('is-still', state.paused); };
button?.addEventListener('click', () => { state.paused = !state.paused; label(); wanted.forEach((v) => (state.paused ? v.pause() : v.play().catch(() => {}))); });
if (button) label();

// Changing the speed is work for the video player, so only in clear steps
export const pace = (video, r) => { r = Math.round(r * 4) / 4; if (video.readyState > 2 && video.playbackRate !== r) video.playbackRate = r; };

// A canvas that keeps the size of its box, up to a fixed number of pixels
const sizes = new WeakMap(), sizer = new ResizeObserver((all) => all.forEach((e) => sizes.set(e.target, [e.contentRect.width, e.contentRect.height])));
export const fit = (canvas, most = 1.5, room = 2.2e6) => {
  let r = sizes.get(canvas); if (!r) { r = [canvas.clientWidth, canvas.clientHeight]; sizes.set(canvas, r); sizer.observe(canvas); }
  const k = Math.min(most, devicePixelRatio || 1, Math.sqrt(room / Math.max(1, r[0] * r[1]))) * quality, w = Math.round(r[0] * k), h = Math.round(r[1] * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } return k;
};
