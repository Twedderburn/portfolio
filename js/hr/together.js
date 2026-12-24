// One screen, then two halves, then a full grid of players.
import { $, $$, bodies, scene, film, span, ease, mix, small } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
const two = $('.hr-two'), halves = $$('.hr-half'), films = $$('.hr-half video'), screen = $('.hr-two__screen'), seats = $$('.hr-seat'), says = $$('.hr-two__say'); let ready = false;
two.addEventListener('enter', async () => {
  films.forEach((v) => film(v, true)); if (ready || !cars) return; ready = true;
  const looks = [[0, 4], [1, 6], [2, 8], [3, 5], [4, 1], [0, 7], [1, 9], [3, 3], [2, 2], [4, 6], [1, 11], [3, 8]];
  for (let i = 0; i < 12; i++) { const car = await cars.load(...looks[i]).catch(() => null), v = $('canvas', seats[i]); if (!car) continue; v.width = 360; v.height = 190; cars.draw(v, car, { ...cars.stand(), yaw: 0.95, pitch: 0.16, dist: 8.6, fov: 28, light: LIGHTS.studio, flame: 0.3, mirror: false, shadow: 0 }); seats[i].classList.add('has-car'); }
}); two.addEventListener('leave', () => films.forEach((v) => film(v, false)));
scene(two, (p) => {
  const open = ease(span(p, 0.08, 0.3)), away = ease(span(p, 0.48, 0.68)), narrow = small.matches;
  if (Math.abs(films[0].currentTime - films[1].currentTime) > 0.08 && films[1].readyState > 2) films[1].currentTime = films[0].currentTime;
  halves[0].style.height = mix(100, 50, open) + '%'; halves[1].style.height = mix(0, 50, open) + '%'; halves[1].style.transform = `translate3d(0, ${(1 - open) * 40}%, 0)`;
  screen.style.height = narrow ? mix(100, 33, away) + '%' : ''; screen.style.transform = narrow ? 'none' : `translate3d(${away * -27}%, 0, 0) scale(${mix(1, 0.44, away)}) skewX(${away * -8}deg)`;
  says[0].classList.toggle('is-on', p > 0.1 && p < 0.5); says[1].classList.toggle('is-on', p >= (narrow ? 0.67 : 0.58));
  seats.forEach((s, i) => s.classList.toggle('is-on', p > (narrow ? 0.68 : 0.62) + i * 0.022));
});
