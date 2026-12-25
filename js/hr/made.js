// The car as it was built: mesh, clay, paint, light. A bright line runs along it and leaves the next step behind.
import { $, $$, state, scene, fit, put, span, mix, ease } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
const made = $('.hr-made'), canvas = $('[data-made-car]'), counter = $('[data-counter]'), steps = $$('.hr-made__step'), stage = $('.hr-made__stage'); let car = null, asked = false, now = -1, told = '';
made.addEventListener('enter', async () => { if (cars && !asked) { asked = true; car = await cars.load(1, 5).catch(() => null); } });
scene(made, (p) => {
  const f = p * 4, i = Math.min(3, Math.floor(f)); if (i !== now) { now = i; steps.forEach((s, j) => s.classList.toggle('is-on', j === i)); }
  const at = Math.round(p * 5400), clock = `${Math.floor(at / 3600)}:${String(Math.floor(at / 60) % 60).padStart(2, '0')}:${String(at % 60).padStart(2, '0')}`; if (clock !== told) counter.textContent = told = clock;
  put(stage, 'opacity', ease(span(p, 0.7, 0.86)).toFixed(3)); if (!car) return;
  // the line crosses the car as each step begins
  let from = 0, to = 0, plane = 9; for (const [k, a] of [[1, 0.22], [2, 0.47], [3, 0.72]]) if (p > a) { from = k - 1; to = k; plane = mix(-2.7, 2.7, ease(span(p, a, a + 0.13))); if (p > a + 0.13) { from = to = k; plane = 9; } }
  fit(canvas, 1.75); const wide = canvas.width / canvas.height > 1.1, lit = span(p, 0.72, 0.85);
  cars.draw(canvas, car, { ...cars.stand(), yaw: 0.95 - p * 2.3 + state.px * 0.3, pitch: 0.24, dist: wide ? 7.8 : 9.6, x: wide ? 0.13 : 0, y: wide ? 0 : -0.08, light: LIGHTS.studio, plane, from, to, line: [0.35, 0.92, 1], flame: lit * 0.5, glow: 5, power: mix(0.8, 1, lit), mirror: to > 0, shadow: to > 0 ? 0.8 : 0, hover: Math.sin(state.time * 1.5) * 0.03, time: state.time });
});
