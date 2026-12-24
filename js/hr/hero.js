// The first screen: footage, lettering, a car and weather, one in front of the other.
import { $, $$, WORLD, KEYS, state, scene, onTrack, film, makeFilm, fit, put, pace, view, span, ease, out, mix, clamp } from './core.js';
import { cars } from './garage-door.js';
import { LIGHTS } from './car.js';
import { weather } from './weather.js';

const hero = $('.hr-hero'), back = $('[data-hero-film]'), canvas = $('[data-hero-car]'), front = $('[data-weather]'), kanji = $('[data-hero-kanji]'), word = $$('.hr-hero h1 span'), say = $('.hr-hero__foot');
const films = {};
KEYS.forEach((k) => { films[k] = makeFilm('fly-' + k, `img/hr/film/fly-${k}.jpg`); });
let car = null, arrive = 0;
const falls = weather(front);

// Changed further down the page: the opening waits until it is seen again
let late = false, seen = scrollY < innerHeight;
const dress = async (key) => {
  if (!seen) { late = true; return; } late = false;
  back.replaceChildren(films[key]); KEYS.forEach((k) => film(films[k], k === key));
  kanji.textContent = WORLD[key].kanji; falls.set(key);
  $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === key));
  if (!cars) return;
  const next = await cars.load(...WORLD[key].look).catch(() => null);
  if (state.track === key && next) { car = next; arrive = 0; hero.classList.add('has-car'); }
};
onTrack(dress);

scene(hero, (p, dt) => {
  const { px, py, time } = state, go = ease(span(p, 0.12, 0.85));
  arrive = Math.min(1, arrive + dt / 1.1);
  pace(films[state.track], mix(1, 2.2, go)); const [W] = view();
  put(back, 'transform', `translate3d(${(px * -22).toFixed(1)}px, ${(py * -14).toFixed(1)}px, 0) scale(${(1.06 + go * 0.16).toFixed(4)})`);
  put(kanji, 'transform', `translate3d(${(px * 34).toFixed(1)}px, ${(py * 20 - p * 90).toFixed(1)}px, 0)`);
  put(word[0], 'transform', `translate3d(${(px * -46 - go * W * 0.75).toFixed(1)}px, ${(py * -18).toFixed(1)}px, 0)`);
  put(word[1], 'transform', `translate3d(${(px * -46 + go * W * 0.75).toFixed(1)}px, ${(py * -18).toFixed(1)}px, 0)`);
  put(say, 'opacity', (1 - span(p, 0.05, 0.35)).toFixed(2)); put(say, 'visibility', p > 0.4 ? 'hidden' : '');
  if (car) {
    fit(canvas); const wide = canvas.width / canvas.height > 1, c = cars.stand(), a = out(arrive);
    c.yaw = mix(mix(2.3, 0.62, a) + px * 0.5 + Math.sin(time * 0.35) * 0.06, Math.PI, ease(span(p, 0, 0.4)));
    c.pitch = mix(0.13, 0.2, go) + py * 0.1; c.roll = px * -0.14 + Math.sin(time * 1.1) * 0.012; c.nose = Math.sin(time * 1.4) * 0.012 - go * 0.05;
    c.hover = Math.sin(time * 1.7) * 0.035; c.dist = wide ? 8.2 : 11.5; c.fov = 34; c.y = wide ? -0.1 : 0.05; c.x = mix(wide ? 0.1 : 0, 0, ease(span(p, 0, 0.4))) + mix(0.55, 0, a);
    c.ahead = go * go * 60; c.flame = clamp(0.22 + (1 - a) * 0.9 + go * 1.6, 0, 1.7); c.fire = go > 0.25 ? [1, 0.16, 0.75] : WORLD[state.track].fire; c.time = time; c.light = LIGHTS[state.track]; c.shadow = 0.85;
    put(canvas, 'transform', `translate3d(${(px * 26).toFixed(1)}px, ${(py * 14).toFixed(1)}px, 0)`);
    cars.draw(canvas, car, c);
  }
  fit(front, 0.8); falls.draw(dt, 1 + go * 5 + Math.abs(state.speed) * 1.5, px);
});
hero.addEventListener('enter', () => { seen = true; if (late) dress(state.track); else film(films[state.track], true); });
hero.addEventListener('leave', () => { seen = false; KEYS.forEach((k) => film(films[k], false)); });
