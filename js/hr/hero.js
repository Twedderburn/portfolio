// The first screen is the game's main menu. Scrolling on, the car leaves and the television switches off.
import { $, $$, state, scene, fit, put, view, span, ease, out, mix, clamp, calm, small } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
import { goTo } from './magnet.js';

const hero = $('.hr-hero'), pic = $('.hr-hero__pic'), beam = $('.hr-hero__beam'), canvas = $('[data-hero-car]'), items = $$('.hr-menu a'), get = $('.hr-title a');
let car = null, arrive = 0, asked = false, seen = '', low = 1;
const pick = (a) => items.forEach((x) => x.classList.toggle('is-on', x === a));
items.forEach((a, i) => {
  a.addEventListener('pointerenter', () => pick(a)); a.addEventListener('focus', () => pick(a));
  a.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); items[(i + d + items.length) % items.length].focus({ preventScroll: true }); } });
  a.addEventListener('click', (e) => { if (goTo($(a.hash))) e.preventDefault(); });
});
hero.addEventListener('enter', async () => { if (cars && !asked) { asked = true; car = await cars.load(1, 0).catch(() => null); } });

scene(hero, (p, dt) => {
  const { px, py, time } = state, narrow = small.matches, go = narrow ? 0 : ease(span(p, 0.04, 0.5)), off = narrow || calm.matches ? 0 : span(p, 0.52, 0.8);
  // switching off: the picture falls together into a bright line, then the line into nothing
  const flat = ease(span(off, 0, 0.55)), thin = ease(span(off, 0.55, 1));
  put(pic, 'transform', off ? `scale(${(1 - thin * 0.995).toFixed(4)}, ${mix(1, 0.004, flat).toFixed(4)})` : 'none'); put(pic, 'visibility', off >= 1 ? 'hidden' : '');
  put(beam, 'opacity', off ? (flat * (1 - span(off, 0.85, 1))).toFixed(2) : '0'); put(beam, 'transform', `scaleX(${(1 - thin).toFixed(3)})`);
  if (!car) return; arrive = Math.min(1, arrive + dt / 1.15); const a = calm.matches ? 1 : out(arrive), [W, H] = view();
  if (seen !== W + 'x' + H) { seen = W + 'x' + H; low = clamp(0.385 * H / (H - (get.getBoundingClientRect().bottom - pic.getBoundingClientRect().top)), 1, 1.7); } // the car shrinks until it is clear of the download button
  fit(canvas, 1.75);
  cars.draw(canvas, car, { ...cars.stand(), yaw: 2.13 + px * 0.24, pitch: 0.09 + py * 0.05, roll: px * -0.05, fov: 22, dist: narrow ? 10.4 : 15.6 * low, x: narrow ? 0 : 0.085, y: narrow ? 0 : -0.29 - (low - 1) * 0.13, light: LIGHTS.paper, mirror: false, shadow: 0.62, hover: Math.sin(time * 1.7) * 0.03, flame: go * 1.3, time });
  put(canvas, 'transform', `translate3d(${(((a - 1) * 0.9 + go * go * 1.15) * W).toFixed(1)}px, 0, 0)`);
});
