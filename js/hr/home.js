// The Hover Racer panel on the home page: the car leans with the pointer and flies through the petals.
import { $, $$, state, scene, film, fit, put, view, span, small, WORLD } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
import { weather } from './weather.js';
import { magnet, flat } from './magnet.js';
const panel = $('.racer-panel'), video = $('video', panel), canvas = $('[data-panel-car]'), front = $('[data-panel-weather]'), kanji = $('.racer-panel__kanji'), falls = weather(front);
let car = null, asked = false, near = 0; falls.set('sakura');
// Each project stays put while the next slides over it. Where each one lies is worked out once, so scrolling only changes a shade.
const stack = $$('#projects > section'), list = $('#projects'), about = $('.about-band'); let lies = [], size = '';
const shades = stack.map((s) => { const d = document.createElement('div'); d.className = 'shade'; s.append(d); return d; });
const cover = () => { const [W, H] = view(); stack.forEach((s, i) => { const next = lies[i + 1][0] - scrollY, under = next <= W * -0.05; put(shades[i], 'opacity', (span(H - next, 0, H) * 0.7).toFixed(2)); if (!!s.under !== under) { s.under = under; if (under) s.dataset.under = 1; else delete s.dataset.under; if (s === panel) film(video, !under && !!panel.seen); } }); };
const stick = () => {
  const H = innerHeight, now = [innerWidth, H, list.offsetHeight].join(); if (now === size) return; size = now;
  const m = stack[1] ? parseFloat(getComputedStyle(stack[1]).marginTop) || 0 : 0; let y = list.getBoundingClientRect().top + scrollY + (parseFloat(getComputedStyle(list).paddingTop) || 0);
  lies = stack.map((s) => { const h = s.offsetHeight, one = [y, Math.min(0, H - h)]; s.style.setProperty('--stick', one[1] + 'px'); y += h + m; return one; }); lies.push([about.getBoundingClientRect().top + scrollY, 0]); cover();
};
const held = (el) => { stick(); return lies[stack.indexOf(el)]; };
addEventListener('scroll', cover, { passive: true });

panel.addEventListener('enter', async () => { panel.seen = true; film(video, !panel.under); if (cars && !asked) { asked = true; car = await cars.load(0, 4).catch(() => null); } }); panel.addEventListener('leave', () => { panel.seen = false; film(video, false); });
const go = $('.racer-btn', panel); let rev = 0, want = 0; go.addEventListener('pointerenter', () => { want = 1; }); go.addEventListener('pointerleave', () => { want = 0; });
scene(panel, (p, dt) => {
  const { px, py, time } = state; near = Math.min(1, near + dt / 1.2); rev += (want - rev) * Math.min(1, dt * 5); const a = 1 - (1 - near) ** 3;
  put(video, 'transform', `translate3d(${(px * -22).toFixed(1)}px, ${(py * -14).toFixed(1)}px, 0) scale(1.07)`); put(kanji, 'transform', `translate3d(${(px * 34).toFixed(1)}px, ${(py * 20 + (p - 0.5) * -80).toFixed(1)}px, 0)`);
  if (car) { fit(canvas); const wide = canvas.width / canvas.height > 1; cars.draw(canvas, car, { ...cars.stand(), yaw: 0.72 + (1 - a) * 1.2 + (p - 0.5) * 0.9 + px * 0.5, pitch: 0.16 + py * 0.1, roll: px * -0.14, dist: wide ? 7.6 : 12, fov: 34, x: wide ? 0.2 : 0.04, y: wide ? -0.03 : 0.31, hover: Math.sin(time * 1.7) * 0.035, light: LIGHTS.sakura, flame: 0.25 + rev * 1.1 + (1 - a), fire: rev > 0.5 ? [1, 0.16, 0.75] : WORLD.sakura.fire, time, shadow: 0.85 }); }
  fit(front, 0.8); falls.draw(dt, 1 + rev * 3, px);
}, () => held(panel));

// The strips behind the name
const intro = $('.intro'), strip = $('.strip video'); intro.addEventListener('enter', () => film(strip, true)); intro.addEventListener('leave', () => film(strip, false));
const strips = $$('.strip :is(img, video)'); scene(intro, () => { const t = `skewX(9deg) translate3d(${(state.px * -34).toFixed(1)}px, ${(state.py * -20).toFixed(1)}px, 0) scale(1.04)`; strips.forEach((x) => put(x, 'transform', t)); });

// Tabbing back into a project that lies under another brings it to the front
addEventListener('focusin', (e) => { const s = e.target.closest('#projects > section[data-under]'); if (!s) return; let y = list.offsetTop; for (const x of stack) { if (x === s) break; y += x.offsetHeight - innerWidth * 0.05; } scrollTo({ top: y, behavior: 'instant' }); });

// Pips & Peril: a room, then its king
const pips = $('#pips'), rooms = $$('.pips-rooms img'), kings = $$('.pips-kings span'), court = $('.pips-kings'); let room = 0, stay = 0;
const enterRoom = (n) => { rooms.forEach((r, i) => { r.classList.toggle('was-on', i === room && i !== n); r.classList.toggle('is-on', i === n); }); kings.forEach((k, i) => k.classList.toggle('is-on', i === n - 1)); room = n; };
enterRoom(0); scene(pips, (p, dt) => { put(court, 'transform', `translate3d(${(state.px * 40).toFixed(1)}px, ${(state.py * 20).toFixed(1)}px, 0)`); const t = `translate3d(${(state.px * -24).toFixed(1)}px, ${(state.py * -14).toFixed(1)}px, 0)`; rooms.forEach((x, i) => { if (i === room || x.classList.contains('was-on')) put(x, 'transform', t); }); if (!state.paused) stay += dt; if (stay > 3.6) { stay = 0; enterRoom((room + 1) % rooms.length); } }, () => held(pips));

// Focus Home: phones at different depths, in front of the time it is
const focus = $('#focus'), phones = $$('.focus-phones span'), clock = $('[data-clock]'), DEEP = [0.35, 0.6, 1.25, 0.9]; let minute = '';
scene(focus, (p, dt, s) => { put(clock, 'transform', `translate3d(${(state.px * -40).toFixed(1)}px, 0, 0)`); const d = new Date(), t = (d.getHours() % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0'); if (t !== minute) clock.textContent = minute = t; const up = s.top / view()[1]; phones.forEach((x, i) => { const k = DEEP[i]; put(x, 'transform', `translate3d(${(state.px * 60 * k).toFixed(1)}px, ${(up * 420 * k + Math.sin(state.time * 0.8 + i * 1.9) * 12 * k + state.py * 34 * k).toFixed(1)}px, 0) rotate(${([7, -8, 5, -3][i] + state.px * 3 * k).toFixed(2)}deg)`); }); }, () => held(focus));

// Last Lantern: you only see what the lamp reaches
const cave = $('#lantern'), lamp = $('.lantern-lamp'), seen = $('.lantern-lamp span'), halo = $('.lantern-light i'), embers = $('[data-embers]'), sparks = weather(embers); sparks.set('warehouse'); let lx = 0.68, ly = 0.48, hand = null;
cave.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { const r = cave.getBoundingClientRect(); hand = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; } }); cave.addEventListener('pointerleave', () => { hand = null; });
let tall = 0; const sceneTall = () => tall || (tall = cave.offsetHeight); addEventListener('resize', () => { tall = 0; });
scene(cave, (p, dt) => { const t = state.time, n = small.matches, home = n ? [0.52 + Math.sin(t * 0.5) * 0.2, 0.26 + Math.sin(t * 0.8) * 0.04] : [0.68 + Math.sin(t * 0.45) * 0.1, 0.47 + Math.sin(t * 0.7) * 0.09], to = hand && !state.paused ? hand : home, k = Math.min(1, dt * 4); lx += (to[0] - lx) * k; ly += (to[1] - ly) * k; const [W] = view(), h = sceneTall(), x = (lx * W).toFixed(1), y = ly * h, mid = h * (n ? 0.27 : 0.5); put(lamp, 'transform', `translate3d(${x}px, ${y.toFixed(1)}px, 0)`); put(seen, 'transform', `translate3d(${-x}px, ${(mid - y).toFixed(1)}px, 0)`); put(halo, 'transform', `translate3d(${x}px, ${y.toFixed(1)}px, 0) scale(${(1 + Math.sin(t * 7) * 0.02 + Math.sin(t * 11.3) * 0.015).toFixed(3)})`); fit(embers, 0.7); sparks.draw(dt, 0.4, state.px); }, () => held(cave));

// One scroll goes to the next project
magnet(() => { stick(); return [{ y: 0, el: intro }, ...stack.flatMap((s, i) => flat(s, lies[i][0])), ...flat(about)]; });
