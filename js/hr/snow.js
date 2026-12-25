// What an old television shows between two channels.
import { calm } from './core.js';
export const makeSnow = (canvas) => {
  canvas.width = 160; canvas.height = 90; const g = canvas.getContext('2d'), im = g.createImageData(160, 90); let left = 0;
  return { start() { if (!calm.matches) left = 0.3; }, tick(dt) {
    if (left <= 0) return; left -= dt; if (left <= 0) { canvas.style.opacity = 0; return; }
    const bar = Math.random() * 90; for (let i = 0; i < im.data.length; i += 4) { const near = Math.abs((i / 640) - bar) < 9 ? 90 : 0, v = Math.random() * 150 + near; im.data[i] = im.data[i + 1] = v; im.data[i + 2] = v + 18; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); canvas.style.opacity = Math.min(1, left * 7).toFixed(2);
  } };
};
