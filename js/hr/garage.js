// The showroom: turn the car by hand, change the body, and watch new paint run along it.
import { $, $$, bodies, state, scene, fit, mix, clamp } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
const room = $('.hr-garage'), canvas = $('[data-garage-car]'), tabs = $('[data-bodies]'), chips = $('[data-chips]'), paint = $('[data-paint]'), about = $('[data-about]'), big = $('[data-garage-name]');
const chosen = bodies.map((_, i) => [4, 0, 1, 2, 0][i]); let body = 1, car = null, old = null, sweep = 9, yaw = 0.75, spin = 0, held = false, swap = 0, ticket = 0;
const show = async (fresh) => {
  const look = bodies[body].colours[chosen[body]], mineNow = ++ticket;
  paint.textContent = look.name; about.textContent = bodies[body].about; room.style.setProperty('--main', look.main); room.style.setProperty('--trim', look.accent);
  $$('button', tabs).forEach((b, i) => b.setAttribute('aria-pressed', i === body)); $$('button', chips).forEach((b, i) => b.setAttribute('aria-pressed', i === chosen[body]));
  big.replaceChildren(...[0, 1].map(() => Object.assign(document.createElement('span'), { textContent: `${bodies[body].name} ${bodies[body].kanji} ` })));
  if (!cars) { let im = $('.hr-garage__still'); if (!im) { im = Object.assign(new Image(), { className: 'hr-garage__still', alt: '' }); canvas.after(im); } im.src = `img/hr/cars/${body}-${chosen[body]}.jpg`; return; }
  const next = await cars.load(body, chosen[body]).catch(() => null); if (!next || mineNow !== ticket) return;
  if (fresh || !car) { old = null; sweep = 9; swap = 1; spin = 5; yaw = -1.75; } else { old = car; sweep = -2.7; }
  car = next;
};
const lay = () => { chips.replaceChildren(...bodies[body].colours.map((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', c.name); b.style.setProperty('--a', c.main); b.style.setProperty('--b', c.accent); b.addEventListener('click', () => { chosen[body] = i; show(false); }); return b; })); paint.textContent = bodies[body].colours[chosen[body]].name; about.textContent = bodies[body].about; };
const fill = () => { lay(); show(true); };
tabs.append(...bodies.map((x, i) => { const b = document.createElement('button'), k = document.createElement('span'); b.type = 'button'; b.textContent = x.name + ' '; k.lang = 'ja'; k.textContent = x.kanji; b.append(k); b.addEventListener('click', () => { if (i !== body) { body = i; fill(); } }); return b; }));
lay(); let started = false; room.addEventListener('enter', () => { if (!started) { started = true; fill(); } });
let from = 0; canvas.addEventListener('pointerdown', (e) => { held = true; from = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => { if (!held) return; const d = (e.clientX - from) * 0.009; from = e.clientX; yaw += d; spin = d * 60; }); ['pointerup', 'pointercancel'].forEach((n) => canvas.addEventListener(n, () => { held = false; }));
canvas.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); spin = d * 3; } });
scene(room, (p, dt) => {
  if (!car) return;
  if (!held) { yaw += spin * dt; spin += ((state.paused ? 0 : 0.22) - spin) * Math.min(1, dt * 2.2); }
  if (sweep < 9) { sweep += dt * 5.2; if (sweep > 2.8) { sweep = 9; old = null; } } swap = Math.max(0, swap - dt * 1.6);
  fit(canvas, 1.75); const c = cars.stand(), wide = canvas.width / canvas.height > 1.1;
  Object.assign(c, { yaw, pitch: 0.2 + state.py * 0.12, dist: (wide ? 7.6 : 10.6) + swap * 4, x: wide ? 0.11 : 0, y: wide ? 0.0 : 0.02, light: LIGHTS.studio, old, sweep: old ? sweep : 9, line: [1, 1, 1], hover: Math.sin(state.time * 1.5) * 0.03, flame: 0.12 + swap, time: state.time, power: mix(1, 0.2, swap), roll: clamp(-spin * 0.02, -0.12, 0.12) });
  cars.draw(canvas, car, c);
});
