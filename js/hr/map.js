// The track from above, as in the race display: a white line, six numbered landmarks and the field on its way round.
import { tracks, clamp } from './core.js';
import { PLACES } from './places.js';
const cache = {};
const road = (key) => cache[key] ||= (() => {
  const t = tracks.find((x) => x.key === key), p = []; for (let i = 0; i < t.points.length; i += 3) p.push([t.points[i], -t.points[i + 2]]);
  const lo = [0, 1].map((a) => Math.min(...p.map((q) => q[a]))), hi = [0, 1].map((a) => Math.max(...p.map((q) => q[a])));
  return { ...t, p, lo, hi };
})();
const lapPart = (t, s) => { const f = (((s % t.lap) + t.lap) % t.lap) * 4, i = Math.floor(f), a = t.run[i] ?? 1000, b = t.run[i + 1] ?? 1000; return (a + (b - a) * (f - i)) / 1000; };
export const drawMap = (canvas, key, { grow = 1, spot = -1, time = 0 }) => {
  const g = canvas.getContext('2d'), w = canvas.width, h = canvas.height, t = road(key), n = t.p.length, u = Math.min(w, h) / 200, pad = 26 * u, k = Math.min((w - pad * 2) / (t.hi[0] - t.lo[0]), (h - pad * 2) / (t.hi[1] - t.lo[1]));
  const ox = (w - (t.hi[0] - t.lo[0]) * k) / 2 - t.lo[0] * k, oy = (h - (t.hi[1] - t.lo[1]) * k) / 2 - t.lo[1] * k;
  const at = (part) => { const f = (((part % 1) + 1) % 1) * n, i = Math.floor(f), a = t.p[i % n], b = t.p[(i + 1) % n], r = f - i; return [(a[0] + (b[0] - a[0]) * r) * k + ox, (a[1] + (b[1] - a[1]) * r) * k + oy]; };
  g.clearRect(0, 0, w, h); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 4.6 * u; g.beginPath(); const upto = Math.floor(n * clamp(grow)); for (let i = 0; i <= upto; i++) { const q = at(i / n); if (i) g.lineTo(...q); else g.moveTo(...q); } g.stroke();
  if (grow >= 1) for (let i = 11; i >= 0; i--) { const q = at(lapPart(t, time * 2.5 - i * 0.9)); g.fillStyle = i ? '#f26a1b' : '#e4261b'; g.beginPath(); g.arc(q[0], q[1], (i ? 2.7 : 4.6) * u, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  PLACES[key].forEach((m, i) => { if (m / t.length > grow) return; const on = i === spot, q = at(m / t.length), r = (on ? 13 : 9) * u; g.fillStyle = on ? '#f9b61a' : '#111'; g.strokeStyle = on ? '#111' : '#fff'; g.lineWidth = 1.8 * u; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill(); g.stroke(); g.fillStyle = on ? '#111' : '#fff'; g.font = `800 ${r * 1.3}px Saira, sans-serif`; g.fillText(i + 1, q[0], q[1] + r * 0.08); });
};
