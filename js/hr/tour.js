// Five tracks, one after the other: each wipes in along a leaning edge, with its road turning in front of the footage.
import { $, $$, WORLD, KEYS, tracks, state, scene, setTrack, film, makeFilm, fit, clamp, ease, span, mix } from './core.js';
import { drawMap } from './map.js';
const tour = $('.hr-tour'), stack = $('[data-tour-films]'), map = $('[data-map]'), cards = $$('.hr-tour__card'), rail = $$('.hr-tour__rail a'), order = ['shibuya', 'sakura', 'undersea', 'warehouse', 'satoyama'], n = order.length;
const panes = order.map((k) => { const d = document.createElement('div'); d.append(makeFilm('show-' + k, `img/hr/film/show-${k}.jpg`)); stack.append(d); return d; });
order.forEach((k, i) => {
  const t = tracks.find((x) => x.key === k), ys = t.points.filter((_, j) => j % 3 === 1), dd = $$('dd', cards[i]);
  dd[0].textContent = (t.length / 1000).toFixed(1) + ' km'; dd[1].textContent = Math.floor(t.lap / 60) + ':' + (t.lap % 60).toFixed(1).padStart(4, '0'); dd[2].textContent = t.top + ' km/h'; dd[3].textContent = Math.max(...ys) - Math.min(...ys) + ' m';
});
let now = -1, since = 0;
rail.forEach((a, i) => a.addEventListener('click', (e) => { e.preventDefault(); const r = tour.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + ((tour.offsetHeight - innerHeight) * (i + 0.55)) / n, behavior: 'smooth' }); }));
scene(tour, (p, dt) => {
  const f = Math.min(n - 0.001, p * n), i = Math.floor(f), part = f - i;
  if (i !== now) { now = i; since = 0; cards.forEach((c, j) => { c.classList.toggle('is-on', j === i); c.inert = j !== i; }); rail.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); setTrack(order[i]); }
  since += state.paused ? 1 : dt;
  panes.forEach((d, j) => {
    // the next picture starts coming in during the last part of the one before
    const k = j === 0 ? 1 : ease(clamp((f - j + 0.32) / 0.32)), on = k > 0 && (j >= i || j === i) && j <= i + 1;
    d.style.visibility = k > 0 && j >= i - 1 ? '' : 'hidden'; const e = mix(125, -25, k); d.style.clipPath = k >= 1 ? 'none' : `polygon(${e + 22}% 0, 130% 0, 130% 100%, ${e}% 100%)`;
    d.firstChild.style.transform = `translate3d(${(1 - k) * 18 + state.px * -1.5}%, 0, 0) scale(${1.05 + (j === i ? part * 0.07 : 0)})`; film(d.firstChild, on);
  });
  fit(map); drawMap(map, order[i], { angle: 0.5 + state.time * 0.13 + p * 5, time: state.time * 3 + 20, grow: clamp(since / 1.1), hot: getComputedStyle(document.body).getPropertyValue('--hr-hot') });
});
tour.addEventListener('leave', () => panes.forEach((d) => film(d.firstChild, false)));
