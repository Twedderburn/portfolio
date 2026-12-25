// One lap of the controls. Scrolling is the throttle: the display, the footage and the car all follow it.
import { $, $$, state, scene, film, fit, put, pace, span, ease, mix, clamp, calm } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
const drive = $('.hr-drive'), video = $('.hr-drive video'), canvas = $('[data-drive-car]'), lines = $('[data-lines]'), steps = $$('.hr-drive__step'), num = $('[data-speed]'), glow = $('.hr-drive__glow');
const SPEED = [[0, 0], [0.2, 412], [0.3, 438], [0.42, 246], [0.52, 268], [0.7, 560], [0.78, 566], [0.93, 706], [1, 706]];
const speedAt = (p) => { let i = SPEED.findIndex((s) => s[0] >= p); if (i < 1) return SPEED[0][1]; const [a, b] = [SPEED[i - 1], SPEED[i]]; return mix(a[1], b[1], ease((p - a[0]) / (b[0] - a[0]))); };
let car = null, asked = false, now = -1; const streaks = Array.from({ length: 90 }, () => ({ a: Math.random() * 6.283, r: Math.random(), v: 0.4 + Math.random(), w: Math.random() }));
drive.addEventListener('enter', async () => { film(video, true); if (cars && !asked) { asked = true; car = await cars.load(0, 0).catch(() => null); } }); drive.addEventListener('leave', () => film(video, false));
// The race display: five stripes trail the speed, the tank underneath fills with every boost pad
const runs = $$('[data-run] i'), cells = $$('[data-fuel] i'); let shown = -1, full = -1;
scene(drive, (p, dt) => {
  const v = speedAt(p) + (calm.matches ? 0 : Math.sin(state.time * 9) * 2 * span(p, 0.02, 0.1)), rate = clamp(v / 760), nitro = span(p, 0.76, 0.84), brake = span(p, 0.27, 0.33) * (1 - span(p, 0.46, 0.54)), i = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;
  if (i !== now) { now = i; steps.forEach((s, j) => s.classList.toggle('is-on', j === i)); }
  if (!state.paused) pace(video, mix(0.5, 2, rate));
  const jolt = state.paused || calm.matches ? 0 : nitro * 3; put(video, 'transform', `translate3d(${((Math.random() - 0.5) * jolt + state.px * -18).toFixed(1)}px, ${((Math.random() - 0.5) * jolt).toFixed(1)}px, 0) scale(${(1.05 + rate * 0.12 + nitro * 0.08).toFixed(4)}) rotate(${(brake * -2.2).toFixed(2)}deg)`);
put(glow, 'opacity', nitro.toFixed(2)); const kmh = Math.max(0, Math.round(v)); if (kmh !== shown) num.textContent = shown = kmh;
  runs.forEach((r, j) => put(r, 'transform', `scaleX(${clamp(rate * (1.12 - j * 0.07) + (state.paused || calm.matches ? 0 : Math.sin(state.time * (7 + j) + j * 2) * 0.012 * rate)).toFixed(3)})`));
  const tank = Math.round(mix(3, 10, span(p, 0.3, 0.74)) * (1 - span(p, 0.84, 1) * 0.8)); if (tank !== full) { full = tank; cells.forEach((c, j) => c.classList.toggle('is-on', j < tank)); }
  if (car) { fit(canvas); const c = cars.stand(), wide = canvas.width / canvas.height > 1; Object.assign(c, { yaw: Math.PI + brake * 0.62 + state.px * -0.2, pitch: 0.24, roll: brake * 0.2, nose: rate * -0.03 + brake * 0.03, dist: mix(8.6, 11, rate) + (wide ? 0 : 3), fov: mix(32, 40, rate), y: wide ? -0.12 : 0.07, x: brake * -0.06, hover: Math.sin(state.time * 2) * 0.03 + (Math.random() - 0.5) * jolt * 0.006, light: LIGHTS.shibuya, flame: mix(0.05, 0.75, rate) * (1 - brake * 0.85) + nitro * 0.9, fire: nitro > 0.4 ? [1, 0.16, 0.75] : [0.1, 0.75, 1], time: state.time, shadow: 0.9 }); cars.draw(canvas, car, c); }
  fit(lines, 0.8); const g = lines.getContext('2d'), w = lines.width, h = lines.height, R = Math.hypot(w, h) / 2; g.clearRect(0, 0, w, h); g.lineCap = 'round';
  for (const s of streaks) { if (!state.paused) s.r += dt * s.v * mix(0.05, 2.6, rate * rate) * (0.3 + s.r); if (s.r > 1.1) { s.r = 0.22 + Math.random() * 0.2; s.a = Math.random() * 6.283; } const a = Math.max(0, rate - 0.3) * span(s.r, 0.25, 0.7), x = Math.cos(s.a), y = Math.sin(s.a), l = 0.05 + rate * 0.16 * s.r; g.strokeStyle = nitro > 0.4 && s.w > 0.4 ? `rgba(255,110,215,${a})` : `rgba(255,255,255,${a * 0.75})`; g.lineWidth = 0.6 + s.w * 2.4 * s.r; g.beginPath(); g.moveTo(w / 2 + x * R * s.r, h * 0.48 + y * R * s.r); g.lineTo(w / 2 + x * R * (s.r + l), h * 0.48 + y * R * (s.r + l)); g.stroke(); }
});
