// One screen, then two halves, then a full grid of players.
import { $, $$, bodies, scene, film, put, view, span, ease, mix, small } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
const two = $('.hr-two'), halves = $$('.hr-half'), films = $$('.hr-half video'), screen = $('.hr-two__screen'), seats = $$('.hr-seat'), says = $$('.hr-two__say'); let ready = false, next = 0, shown = '';
two.addEventListener('enter', async () => {
  films.forEach((v) => film(v, true)); if (ready || !cars) return; ready = true;
  const looks = [[0, 4], [1, 6], [2, 8], [3, 5], [4, 1], [0, 7], [1, 9], [3, 3], [2, 2], [4, 6], [1, 11], [3, 8]];
  for (let i = 0; i < 12; i++) { const car = await cars.load(...looks[i]).catch(() => null), v = $('canvas', seats[i]); if (!car) continue; v.width = 360; v.height = 190; cars.draw(v, car, { ...cars.stand(), yaw: 0.95, pitch: 0.16, dist: 8.6, fov: 28, light: i ? LIGHTS.paper : LIGHTS.studio, flame: 0, mirror: false, shadow: 0 }); seats[i].classList.add('has-car'); }
}); two.addEventListener('leave', () => films.forEach((v) => film(v, false)));
scene(two, (p) => {
  const open = ease(span(p, 0.08, 0.3)), away = ease(span(p, 0.48, 0.68)), narrow = small.matches;
  // the two halves are one recording: look now and then whether they still agree
  const now = performance.now(); if (now > next) { next = now + 1500; const d = Math.abs(films[0].currentTime - films[1].currentTime); if (d > 0.12 && d < 8 && films[1].readyState > 2 && !films[1].seeking) films[1].currentTime = films[0].currentTime; }
  put(halves[0], 'height', mix(100, 50, open).toFixed(2) + '%'); put(halves[1], 'height', mix(0, 50, open).toFixed(2) + '%'); put(halves[1], 'transform', open < 1 ? `translate3d(0, ${((1 - open) * 40).toFixed(1)}%, 0)` : 'none');
  // the television moves over to make room for the list of players
  const [W, H] = view(), sw = Math.min(W * 0.86, (H * 0.84 - 64) * 16 / 9), to = Math.min((W * 0.44 - 20) / sw, 0.6), side = Math.min(72, Math.max(20, W * 0.04)), dx = side - (W - sw) / 2, dy = H * 0.55 - (64 + H * 0.04 + (sw * 9 / 16) * (0.4 + 0.1 * to));
  put(screen, 'transform', !away ? 'none' : narrow ? `translate3d(0, ${(away * -120).toFixed(1)}%, 0)` : `translate3d(${(away * dx).toFixed(1)}px, ${(away * dy).toFixed(1)}px, 0) scale(${mix(1, to, away).toFixed(4)})`);
  const look = [p > 0.1 && p < 0.5, p >= (narrow ? 0.67 : 0.58), Math.ceil((p - (narrow ? 0.68 : 0.62)) / 0.022)].join(); if (look === shown) return; shown = look;
  says[0].classList.toggle('is-on', p > 0.1 && p < 0.5); says[1].classList.toggle('is-on', p >= (narrow ? 0.67 : 0.58));
  seats.forEach((s, i) => s.classList.toggle('is-on', p > (narrow ? 0.68 : 0.62) + i * 0.022));
});
