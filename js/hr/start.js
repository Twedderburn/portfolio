// The end is a start: five lamps, lights out, and a car goes.
import { $, $$, state, scene, film, fit, view, span, mix, calm } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
const get = $('.hr-get'), video = $('.hr-get video'), lamps = $$('.hr-lamps i'), canvas = $('[data-start-car]'); let car = null, t = -1, asked = false, shown = -1;
get.addEventListener('enter', async () => { film(video, true); if (cars && !asked) { asked = true; car = await cars.load(4, 0).catch(() => null); } }); get.addEventListener('leave', () => { film(video, false); t = -1; });
scene(get, (p, dt, s) => {
  if (t < 0 && s.top < view()[1] * 0.45) t = 0; if (t < 0) return; if (!state.paused) t += dt;
  const go = 3.4, on = calm.matches ? 5 : t < go ? Math.min(5, Math.floor(t / 0.55)) : 0; const go2 = t >= go || calm.matches, look = on + (go2 ? 10 : 0); if (look !== shown) { shown = look; lamps.forEach((l, i) => l.classList.toggle('is-on', i < on)); get.classList.toggle('is-go', go2); }
  if (!car) return; fit(canvas); const wide = canvas.width / canvas.height > 1, r = t >= go ? t - go : 0, back = 6.5, away = calm.matches ? 0 : r < 1.6 ? r ** 2.6 * 26 : null, home = r > back ? 1 - span(r, back, back + 1.6) : 0; if (r > back + 1.6) t = 0;
  const c = { ...cars.stand(), yaw: Math.PI - 0.38, pitch: 0.2, dist: wide ? 16 : 17, x: wide ? 0.24 : 0, y: wide ? -0.035 : 0.3, light: LIGHTS.paper, mirror: false, flame: t < go ? 0.12 + span(t, 1.5, go) * 0.35 + (t > 1.5 ? Math.random() * 0.12 : 0) : 1.6, fire: r > 0.05 ? [1, 0.16, 0.75] : [0.35, 0.7, 1], hover: Math.sin(state.time * 1.7) * 0.03, time: state.time, shadow: 0.62 };
  if (away === null) { if (r < back) { canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height); return; } c.ahead = -home * 12; c.flame = 0.5; } else c.ahead = away;
  cars.draw(canvas, car, c);
});
