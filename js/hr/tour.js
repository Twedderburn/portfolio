// Five tracks, one after the other: each wipes in along a leaning edge, with its road turning in front of the footage.
import { $, $$, WORLD, KEYS, tracks, state, scene, setTrack, film, makeFilm, fit, put, clamp, ease, span, mix } from './core.js';
import { drawMap } from './map.js';
const tour = $('.hr-tour'), stack = $('[data-tour-films]'), map = $('[data-map]'), cards = $$('.hr-tour__card'), rail = $$('.hr-tour__rail a'), order = ['shibuya', 'sakura', 'undersea', 'warehouse', 'satoyama'], n = order.length;
const panes = order.map((k) => { const d = document.createElement('div'), back = document.createElement('div'), video = makeFilm('show-' + k, `img/hr/film/show-${k}.jpg`); back.append(video); d.append(back); stack.append(d); return { d, back, video }; });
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
  panes.forEach(({ d, back, video }, j) => {
    // the next picture starts coming in during the last part of the one before. A leaning frame slides in while the picture inside stays put.
    const k = j === 0 ? 1 : ease(clamp((f - j + 0.32) / 0.32)), on = j === i || (j === i + 1 && k > 0), x = ((1 - k) * 160).toFixed(2);
    put(d, 'visibility', on ? 'visible' : 'hidden'); film(video, on); if (!on) return;
    put(d, 'overflow', k < 1 ? 'hidden' : 'visible'); put(d, 'transform', k < 1 ? `translate3d(${x}vw, 0, 0) skewX(-18deg)` : 'none'); put(back, 'transform', k < 1 ? `skewX(18deg) translate3d(-${x}vw, 0, 0)` : 'none');
    put(video, 'transform', `translate3d(${((1 - k) * 18 + state.px * -1.5).toFixed(2)}%, 0, 0) scale(${(1.05 + (j === i ? part * 0.07 : 0)).toFixed(4)})`);
  });
  fit(map, 1.25, 1e6); drawMap(map, order[i], { angle: 0.5 + state.time * 0.13 + p * 5, time: state.time * 3 + 20, grow: clamp(since / 1.1), hot: WORLD[order[i]].hot });
});
tour.addEventListener('leave', () => panes.forEach((x) => film(x.video, false)));
