// What drifts between you and the car: petals, rain, bubbles, sparks or pollen. Near ones are big, soft and quick.
import { state } from './core.js';
const sprite = (size, blur, paint) => { const c = document.createElement('canvas'), pad = blur * 3; c.width = c.height = size + pad * 2; const g = c.getContext('2d'); if (blur) g.filter = `blur(${blur}px)`; g.translate(c.width / 2, c.height / 2); paint(g, size / 2); return c; };
const petal = (a, b) => (g, r) => { const f = g.createLinearGradient(0, -r, 0, r); f.addColorStop(0, a); f.addColorStop(1, b); g.fillStyle = f; g.beginPath(); g.moveTo(0, r); g.bezierCurveTo(-r * 1.1, r * 0.2, -r * 0.7, -r, -r * 0.12, -r * 0.8); g.lineTo(0, -r * 0.6); g.lineTo(r * 0.12, -r * 0.8); g.bezierCurveTo(r * 0.7, -r, r * 1.1, r * 0.2, 0, r); g.fill(); };
const bubble = (g, r) => { const f = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); f.addColorStop(0, 'rgba(255,255,255,.5)'); f.addColorStop(0.5, 'rgba(190,245,255,.06)'); f.addColorStop(0.88, 'rgba(190,245,255,.28)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
const dot = (c) => (g, r) => { const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, '#fff'); f.addColorStop(0.25, c); f.addColorStop(1, 'transparent'); g.fillStyle = f; g.fillRect(-r, -r, r * 2, r * 2); };
const KIND = {
  sakura: { n: 80, size: 15, make: petal('#fff0f4', '#f29dba'), vx: -120, vy: 62, sway: 40, spin: 2 },
  shibuya: { n: 190, rain: true },
  undersea: { n: 60, size: 16, make: bubble, vx: -14, vy: -78, sway: 22, spin: 0 },
  warehouse: { n: 60, size: 9, make: dot('#ffb45a'), vx: -90, vy: -34, sway: 34, spin: 0, add: true },
  satoyama: { n: 60, size: 9, make: dot('#ffe08a'), vx: -34, vy: -9, sway: 28, spin: 0, add: true },
};
export function weather(canvas) {
  const g = canvas.getContext('2d'); let kind = null, bits = [], pics = [];
  return {
    set(key) {
      kind = KIND[key]; const n = Math.round(kind.n * Math.min(1, innerWidth / 1100 + 0.25));
      bits = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() ** 2.2, a: Math.random() * 7, r: Math.random() * 2 - 1 }));
      pics = kind.rain ? [] : [0, 1, 2, 3].map((i) => sprite(kind.size * (0.7 + i * 1.1), i === 3 ? 5 : i === 2 ? 1.5 : 0, kind.make));
    },
    draw(dt, rush, px) {
      const w = canvas.width, h = canvas.height; if (state.light) { if (kind) g.clearRect(0, 0, w, h); kind = null; return; } g.clearRect(0, 0, w, h); if (!kind) return; if (state.paused) dt = 0;
      g.globalCompositeOperation = kind.add ? 'lighter' : 'source-over';
      if (kind.rain) {
        g.lineCap = 'round';
        for (const b of bits) { const v = 1.1 + b.z * 2.2, l = 14 + b.z * 60; b.y += dt * v * Math.min(rush, 2); b.x -= dt * 0.12 * v * rush; if (b.y > 1.1) { b.y = -0.1; b.x = Math.random() * 1.3; } if (b.x < -0.1) b.x += 1.2; g.strokeStyle = `rgba(190,215,255,${0.1 + b.z * 0.25})`; g.lineWidth = 0.7 + b.z * 1.8; const x = b.x * w - px * 60 * b.z, y = b.y * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.11 * rush, y + l); g.stroke(); }
        return;
      }
      for (const b of bits) {
        const near = 0.5 + b.z * 2.6; b.a += dt * (0.6 + Math.abs(b.r)) * Math.max(1, kind.spin);
        b.x += (dt * (kind.vx * rush + Math.sin(b.a) * kind.sway) * near) / w; b.y += (dt * (kind.vy + Math.cos(b.a * 0.7) * kind.sway * 0.5) * near) / h;
        if (b.x < -0.1) { b.x = 1.1; b.y = Math.random(); } if (b.x > 1.12) b.x = -0.08; if (b.y > 1.1) b.y = -0.08; if (b.y < -0.12) b.y = 1.08;
        const p = pics[Math.min(3, Math.floor(b.z * 4.4))]; g.globalAlpha = kind.add ? 0.5 + 0.5 * Math.sin(b.a * 2) : 0.95 - b.z * 0.25;
        g.setTransform(1, 0, 0, 1, b.x * w - px * 90 * b.z, b.y * h); if (kind.spin) { g.rotate(b.a * b.r); g.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(b.a))); }
        g.drawImage(p, -p.width / 2, -p.height / 2);
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    },
  };
}
