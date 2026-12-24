// The real road of a track as a turning model: climbs, loops and bridges included, with cars on it.
import { tracks, clamp } from './core.js';
const cache = {};
const road = (key) => (cache[key] ||= (() => {
  const t = tracks.find((x) => x.key === key), p = []; for (let i = 0; i < t.points.length; i += 3) p.push([t.points[i], t.points[i + 1], t.points[i + 2]]);
  const mid = [0, 1, 2].map((a) => (Math.max(...p.map((q) => q[a])) + Math.min(...p.map((q) => q[a]))) / 2), low = Math.min(...p.map((q) => q[1]));
  const size = Math.max(...p.map((q) => Math.hypot(q[0] - mid[0], q[2] - mid[2])));
  return { ...t, p: p.map((q) => [(q[0] - mid[0]) / size, ((q[1] - low) / size) * 2.2, (q[2] - mid[2]) / size]) };
})());
export const lapPart = (key, seconds) => { const t = road(key), f = (((seconds % t.lap) + t.lap) % t.lap) * 4, i = Math.min(Math.floor(f), t.run.length - 1), a = t.run[i], b = i + 1 < t.run.length ? t.run[i + 1] : 1000; return (a + (b - a) * Math.min(1, f - i)) / 1000; };
export function drawMap(canvas, key, { angle, time, grow = 1, hot = '#ff5c9e', cars = 12, own = null }) {
  const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, t = road(key), n = t.p.length, c = Math.cos(angle), s = Math.sin(angle), k = Math.min(w * 0.44, h * 0.62), u = Math.min(w, h) / 420;
  g.clearRect(0, 0, w, h);
  const put = ([x, y, z]) => { const a = x * c - z * s, b = x * s + z * c, d = 3.4 / (3.4 + b * 0.9); return [w / 2 + a * k * d, h * 0.56 + b * k * 0.52 * d - y * k * 0.85 * d, b, d]; };
  const top = t.p.map(put), low = t.p.map((q) => put([q[0], 0, q[2]])), upto = Math.floor(n * clamp(grow));
  // light falling from the road to the ground shows how high it is
  const order = [...Array(upto).keys()].sort((a, b) => top[b][2] - top[a][2]);
  g.lineCap = 'round';
  for (let b = 0; b < 4; b++) { g.fillStyle = `rgba(255,255,255,${[0.2, 0.13, 0.07, 0.03][b]})`; g.beginPath(); for (let i = 0; i + 2 <= upto; i += 2) { const j = (i + 2) % n, a = top[i], c = top[j], e = low[i], f = low[j], y = (p, q, k) => p[1] + (q[1] - p[1]) * k; g.moveTo(a[0], y(a, e, b / 4)); g.lineTo(c[0], y(c, f, b / 4)); g.lineTo(c[0], y(c, f, (b + 1) / 4)); g.lineTo(a[0], y(a, e, (b + 1) / 4)); } g.fill(); }
  // pieces at about the same distance are drawn together
  for (const [wide, paint] of [[9, 'rgba(6,8,18,.55)'], [5.2, '#fff']]) { g.strokeStyle = paint; for (let q = 0; q < order.length; q += 26) { g.lineWidth = wide * u * top[order[Math.min(order.length - 1, q + 13)]][3]; g.beginPath(); for (const i of order.slice(q, q + 26)) { const j = (i + 1) % n; g.moveTo(top[i][0], top[i][1]); g.lineTo(top[j][0], top[j][1]); } g.stroke(); } }
  if (grow < 1) return null;
  const at = (part) => { const f = (((part % 1) + 1) % 1) * n, i = Math.floor(f) % n, j = (i + 1) % n, e = f - Math.floor(f); return [0, 1, 2, 3].map((x) => top[i][x] + (top[j][x] - top[i][x]) * e); };
  let me = null;
  for (let i = cars - 1; i >= 0; i--) {
    const sec = time - i * 0.8 - Math.sin(time * 0.2 + i * 1.7) * 0.6, mine = i === 0;
    for (let q = mine ? 14 : 5; q >= 0; q--) { const p = at(own !== null && mine ? own - q * 0.0025 : lapPart(key, sec - q * 0.12)); g.globalAlpha = q ? 0.5 * (1 - q / 15) : 1; g.fillStyle = mine ? hot : '#0b0d1c'; g.beginPath(); g.arc(p[0], p[1], (mine ? 7.5 : 3.4) * u * p[3] * (q ? 0.8 - q * 0.03 : 1), 0, 7); g.fill(); if (!q && mine) { g.strokeStyle = '#fff'; g.lineWidth = 2.2 * u; g.stroke(); me = p; } }
  }
  g.globalAlpha = 1; return me;
}
