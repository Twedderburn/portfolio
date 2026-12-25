// The showroom: turn the car by hand, change the body, and watch new paint run along it.
import { $, $$, bodies, state, scene, fit, mix, clamp } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
const room = $('.hr-garage'), canvas = $('[data-garage-car]'), tabs = $('[data-bodies]'), chips = $('[data-chips]'), paint = $('[data-paint]'), about = $('[data-about]'), big = $('[data-garage-name]'), kanji = $('[data-garage-kanji]'), count = $('[data-count]');
const chosen = bodies.map((_, i) => [0, 0, 1, 2, 0][i]); let body = 0, car = null, old = null, sweep = 9, yaw = 2.1, spin = 0, held = false, swap = 0, ticket = 0;
const show = async (fresh) => {
  const look = bodies[body].colours[chosen[body]], mineNow = ++ticket;
  paint.textContent = look.name; about.textContent = bodies[body].about;
  $$('button', tabs).forEach((b, i, all) => { b.setAttribute('aria-pressed', i === body); if (i === body) tabs.scrollTo({ left: b.offsetLeft - all[0].offsetLeft - 40 }); }); $$('button', chips).forEach((b, i) => b.setAttribute('aria-pressed', i === chosen[body]));
  big.textContent = bodies[body].name; kanji.textContent = bodies[body].kanji; count.textContent = `${chosen[body] + 1}/${bodies[body].colours.length}`;
  if (!cars) { let im = $('.hr-garage__still'); if (!im) { im = Object.assign(new Image(), { className: 'hr-garage__still', alt: '' }); canvas.after(im); } im.src = `img/hr/cars/${body}-${chosen[body]}.jpg`; return; }
  const next = await cars.load(body, chosen[body]).catch(() => null); if (!next || mineNow !== ticket) return;
  if (fresh || !car) { old = null; sweep = 9; swap = 1; spin = 4; yaw = 0.2; } else { old = car; sweep = -2.7; }
  car = next;
};
const lay = () => { chips.replaceChildren(...bodies[body].colours.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', c.name); b.style.setProperty('--a', c.main); b.style.setProperty('--b', c.accent); b.addEventListener('click', () => { chosen[body] = i; show(false); }); return b; })); paint.textContent = bodies[body].colours[chosen[body]].name; about.textContent = bodies[body].about; };
const fill = () => { lay(); show(true); };
tabs.append(...bodies.map((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = x.name; b.addEventListener('click', () => { if (i !== body) { body = i; fill(); } }); return b; }));
lay(); let started = false; room.addEventListener('enter', () => { if (!started) { started = true; fill(); } });
let from = 0; canvas.addEventListener('pointerdown', (e) => { held = true; from = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (!held) return; const d = (e.clientX - from) * 0.009; from = e.clientX; yaw += d; spin = d * 60; }); ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => { held = false; }));
canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); spin = d * 3; } });
scene(room, (p, dt) => {
  if (!car) return;
  if (!held) { yaw += spin * dt; spin += ((state.paused ? 0 : 0.22) - spin) * Math.min(1, dt * 2.2); }
  if (sweep < 9) { sweep += dt * 5.2; if (sweep > 2.8) { sweep = 9; old = null; } } swap = Math.max(0, swap - dt * 1.6);
  fit(canvas, 1.75); const c = cars.stand(), wide = canvas.width / canvas.height > 1.1;
  Object.assign(c, { yaw, pitch: 0.12 + state.py * 0.1, fov: 24, dist: (wide ? 11 : 13) + swap * 4, x: 0, y: wide ? -0.05 : 0, light: LIGHTS.paper, mirror: false, shadow: 0.62, old, sweep: old ? sweep : 9, line: [0.9, 0.15, 0.08], hover: Math.sin(state.time * 1.5) * 0.03, flame: swap * 0.6, time: state.time, power: mix(1, 0.2, swap), roll: clamp(-spin * 0.02, -0.12, 0.12) });
  cars.draw(canvas, car, c);
});
