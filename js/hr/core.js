// What every scene shares: the chosen track, the clock, scrolling, the pointer and the videos.
export const { tracks, bodies } = window.HOVER_RACER;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
export const span = (v, a, b) => clamp((v - a) / (b - a)), ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const small = matchMedia('(max-width: 60rem)');

// The car, paint and names that go with each track
export const WORLD = {
  shibuya: { name: 'Shibuya Crossing', kanji: '渋谷', look: [0, 0], fire: [0.1, 0.75, 1], text: 'A hairpin, a loop, a wall ride, a long drop and a run round the city blocks.' },
  sakura: { name: 'Sakura Forest', kanji: '桜の森', look: [0, 4], fire: [0.15, 0.62, 1], text: 'Climbing S-bends, a hairpin, a slow garden climb and a bridge over your own road.' },
  undersea: { name: 'Sunken Shrine', kanji: '海底神社', look: [3, 0], fire: [0.2, 1, 0.9], text: 'A dive to the sea floor, a loop, one huge left and a trench hairpin.' },
  warehouse: { name: 'Warehouse Nine', kanji: '九番倉庫', look: [2, 3], fire: [1, 0.5, 0.15], text: 'A lap of the whole site: two halls, the container port and the loading bays.' },
  satoyama: { name: 'Satoyama Road', kanji: '里山', look: [4, 0], fire: [0.35, 0.7, 1], text: 'A steep climb, a long ridge straight, five quick bends and a run round the village.' },
};
export const KEYS = Object.keys(WORLD);

export const state = { track: document.body.dataset.track || 'sakura', paused: calm.matches, time: 0, speed: 0, px: 0, py: 0 };
const heard = [];
export const onTrack = (f) => { heard.push(f); f(state.track); };
export const setTrack = (key) => { if (key === state.track) return; state.track = key; document.body.dataset.track = key; heard.forEach((f) => f(key)); };

// Scenes: called on every picture while they are on screen. p runs from 0 to 1 while a tall scene is held in place.
const scenes = [];
export const scene = (el, draw) => {
  const s = { el, draw, seen: false, p: 0 }; scenes.push(s);
  new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; if (s.seen) s.p = where(el); el.dispatchEvent(new CustomEvent(s.seen ? 'enter' : 'leave')); wake(); }, { rootMargin: '10% 0px' }).observe(el);
  return s;
};
const where = (el) => { const r = el.getBoundingClientRect(), room = r.height - innerHeight; return room > 40 ? clamp(-r.top / room) : clamp((innerHeight - r.top) / (innerHeight + r.height)); };

// A computer that cannot keep up gets smaller pictures instead of a jerky page
let pace = 1 / 60, quality = 1, since = 0;
let last = 0, y = scrollY, tx = 0, ty = 0, busy = false;
addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });
const frame = (now) => {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  if (!state.paused) state.time += dt;
  pace += (dt - pace) * 0.04; since += dt; if (since > 1.5 && pace > 1 / 40 && quality > 0.5) { quality -= 0.17; since = 0; pace = 1 / 60; }
  const v = (scrollY - y) / Math.max(dt, 0.004) / innerHeight; y = scrollY; state.speed += (v - state.speed) * Math.min(1, dt * 8);
  const k = Math.min(1, dt * 5), still = state.paused || calm.matches; state.px += ((still ? 0 : tx) - state.px) * k; state.py += ((still ? 0 : ty) - state.py) * k;
  let any = false;
  for (const s of scenes) if (s.seen) { any = true; if (s.el.dataset.under) continue; // another scene lies over it
    const p = where(s.el); s.p += (p - s.p) * (calm.matches ? 1 : Math.min(1, dt * 11)); s.draw(s.p, dt, s); }
  busy = any; if (any) requestAnimationFrame(frame);
};
const wake = () => { if (!busy) { busy = true; last = performance.now(); requestAnimationFrame(frame); } };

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

// A canvas that keeps the size of its box
export const fit = (canvas, most = 1.5) => { const r = canvas.getBoundingClientRect(), k = Math.min(most, devicePixelRatio || 1) * quality, w = Math.round(canvas.clientWidth * k), h = Math.round(canvas.clientHeight * k); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } return k; };
