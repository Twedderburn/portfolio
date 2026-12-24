// The Hover Racer panel on the home page: the car leans with the pointer and flies through the petals.
import { $, $$, state, scene, film, fit, span, small, WORLD } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
import { weather } from './weather.js';
const panel = $('.racer-panel'), video = $('video', panel), canvas = $('[data-panel-car]'), front = $('[data-panel-weather]'), kanji = $('.racer-panel__kanji'), falls = weather(front);
let car = null, asked = false, near = 0; falls.set('sakura');
panel.addEventListener('enter', async () => { film(video, true); if (cars && !asked) { asked = true; car = await cars.load(0, 4).catch(() => null); } }); panel.addEventListener('leave', () => film(video, false));
const go = $('.racer-btn', panel); let rev = 0, want = 0; go.addEventListener('pointerenter', () => { want = 1; }); go.addEventListener('pointerleave', () => { want = 0; });
scene(panel, (p, dt) => {
  const { px, py, time } = state; near = Math.min(1, near + dt / 1.2); rev += (want - rev) * Math.min(1, dt * 5); const a = 1 - (1 - near) ** 3;
  video.style.transform = `translate3d(${px * -22}px, ${py * -14}px, 0) scale(1.07)`; kanji.style.transform = `translate3d(${px * 34}px, ${py * 20 + (p - 0.5) * -80}px, 0)`;
  if (car) { fit(canvas); const wide = canvas.width / canvas.height > 1; cars.draw(canvas, car, { ...cars.stand(), yaw: 0.72 + (1 - a) * 1.2 + (p - 0.5) * 0.9 + px * 0.5, pitch: 0.16 + py * 0.1, roll: px * -0.14, dist: wide ? 7.6 : 12, fov: 34, x: wide ? 0.2 : 0.04, y: wide ? -0.03 : 0.31, hover: Math.sin(time * 1.7) * 0.035, light: LIGHTS.sakura, flame: 0.25 + rev * 1.1 + (1 - a), fire: rev > 0.5 ? [1, 0.16, 0.75] : WORLD.sakura.fire, time, shadow: 0.85 }); }
  fit(front, 1); falls.draw(dt, 1 + rev * 3, px);
});

// The strips behind the name
const intro = $('.intro'), strip = $('.strip video'); intro.addEventListener('enter', () => film(strip, true)); intro.addEventListener('leave', () => film(strip, false));
const lean = (el) => { el.style.setProperty('--px', state.px.toFixed(4)); el.style.setProperty('--py', state.py.toFixed(4)); };
scene(intro, () => lean(intro));

// Each project stays put while the next slides over it
const stack = $$('#projects > section'), about = $('.about-band');
const stick = () => stack.forEach((s) => s.style.setProperty('--stick', Math.min(0, innerHeight - s.offsetHeight) + 'px')); stick(); addEventListener('resize', stick); addEventListener('load', stick);
const cover = () => stack.forEach((s, i) => { const n = (stack[i + 1] || about).getBoundingClientRect().top; s.style.setProperty('--cover', span(innerHeight - n, 0, innerHeight).toFixed(3)); const under = n <= -innerWidth * 0.05; if (!!s.dataset.under !== under) { if (under) s.dataset.under = 1; else delete s.dataset.under; if (s === panel) film(video, !under); } });
addEventListener('scroll', cover, { passive: true }); cover();
// Tabbing back into a project that lies under another brings it to the front
addEventListener('focusin', (e) => { const s = e.target.closest('#projects > section[data-under]'); if (!s) return; let y = $('#projects').offsetTop; for (const x of stack) { if (x === s) break; y += x.offsetHeight - innerWidth * 0.05; } scrollTo({ top: y, behavior: 'instant' }); });

// Pips & Peril: a room, then its king
const pips = $('#pips'), rooms = $$('.pips-rooms img'), kings = $$('.pips-kings img'); let room = 0, stay = 0;
const enterRoom = (n) => { rooms.forEach((r, i) => { r.classList.toggle('was-on', i === room && i !== n); r.classList.toggle('is-on', i === n); }); kings.forEach((k, i) => k.classList.toggle('is-on', i === n - 1)); room = n; };
enterRoom(0); scene(pips, (p, dt) => { lean(pips); if (!state.paused) stay += dt; if (stay > 3.6) { stay = 0; enterRoom((room + 1) % rooms.length); } });

// Focus Home: phones at different depths, in front of the time it is
const focus = $('#focus'), phones = $$('.focus-phones img'), clock = $('[data-clock]'), DEEP = [0.35, 0.6, 1.25, 0.9]; let minute = '';
scene(focus, () => { lean(focus); const d = new Date(), t = (d.getHours() % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0'); if (t !== minute) clock.textContent = minute = t; const up = focus.getBoundingClientRect().top / innerHeight; phones.forEach((x, i) => { const k = DEEP[i]; x.style.transform = `translate3d(${state.px * 60 * k}px, ${up * 420 * k + Math.sin(state.time * 0.8 + i * 1.9) * 12 * k + state.py * 34 * k}px, 0) rotate(${[7, -8, 5, -3][i] + state.px * 3 * k}deg)`; }); });

// Last Lantern: you only see what the lamp reaches
const cave = $('#lantern'), light = $('.lantern-light'), embers = $('[data-embers]'), sparks = weather(embers); sparks.set('warehouse'); let lx = 0.68, ly = 0.48, hand = null;
cave.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') { const r = cave.getBoundingClientRect(); hand = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; } }); cave.addEventListener('pointerleave', () => { hand = null; });
scene(cave, (p, dt) => { const t = state.time, n = small.matches, home = n ? [0.52 + Math.sin(t * 0.5) * 0.2, 0.26 + Math.sin(t * 0.8) * 0.04] : [0.68 + Math.sin(t * 0.45) * 0.1, 0.47 + Math.sin(t * 0.7) * 0.09], to = hand && !state.paused ? hand : home, k = Math.min(1, dt * 4); lx += (to[0] - lx) * k; ly += (to[1] - ly) * k; light.style.setProperty('--lx', lx * 100 + '%'); light.style.setProperty('--ly', ly * 100 + '%'); light.style.setProperty('--lr', (n ? 27 : 42) + Math.sin(t * 7) * 0.5 + Math.sin(t * 11.3) * 0.4 + 'vh'); fit(embers, 1); sparks.draw(dt, 0.4, state.px); });
