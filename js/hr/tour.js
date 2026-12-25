// Choose a course: five labels and one television. Its film passes the track's six landmarks, and the map and the list say which one it is.
import { $, $$, tracks, state, scene, setTrack, film, makeFilm, fit, clamp } from './core.js';
import { drawMap } from './map.js';
import { goTo } from './magnet.js';
import { makeSnow } from './snow.js';
import { SHOT, PLACES } from './places.js';
const tour = $('.hr-tour'), box = $('[data-tour-films]'), map = $('[data-map]'), cards = $$('.hr-tour__card'), rail = $$('[data-rail] a'), sign = $('[data-place]'), snow = makeSnow($('[data-snow]')), order = Object.keys(PLACES), n = order.length;
const films = order.map((k) => { const v = makeFilm('land-' + k, `img/hr/film/land-${k}.jpg`); box.append(v); return v; }), lands = cards.map((c) => $$('[data-land]', c));
order.forEach((k, i) => {
  const t = tracks.find((x) => x.key === k), ys = t.points.filter((_, j) => j % 3 === 1), dd = $$('dd', cards[i]);
  dd[0].textContent = (t.length / 1000).toFixed(1) + ' km'; dd[1].textContent = Math.floor(t.lap / 60) + ':' + (t.lap % 60).toFixed(1).padStart(4, '0'); dd[2].textContent = t.top + ' km/h'; dd[3].textContent = Math.max(...ys) - Math.min(...ys) + ' m';
  lands[i].forEach((b, j) => b.addEventListener('click', () => { const v = films[i]; at(i, j); try { v.currentTime = j * SHOT + 0.05; } catch { /* not loaded yet */ } }));
});
let now = -1, land = -1, since = 0;
const at = (i, j) => { if (j === land) return; land = j; lands[i].forEach((b, k) => (k === j ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); sign.textContent = lands[i][j].textContent; snow.start(); };
rail.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); goTo(tour, i); }));
scene(tour, (p, dt) => {
  const i = Math.floor(Math.min(n - 0.001, p * n));
  if (i !== now) {
    now = i; since = 0; land = -1; setTrack(order[i]); cards.forEach((c, j) => { c.classList.toggle('is-on', j === i); c.inert = j !== i; });
    rail.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); rail[i].parentElement.scrollTo({ left: rail[i].offsetLeft - rail[0].offsetLeft - 40 }); films.forEach((v, j) => { v.classList.toggle('is-on', j === i); if (j !== i) film(v, false); });
  }
  film(films[i], true); since += state.paused ? 1 : dt; at(i, Math.min(5, Math.floor((films[i].currentTime + 0.02) / SHOT))); snow.tick(dt);
  fit(map, 1.75, 6e5); drawMap(map, order[i], { grow: clamp(since / 0.9), spot: land, time: state.time });
});
tour.addEventListener('leave', () => films.forEach((v) => film(v, false)));
