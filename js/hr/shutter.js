// Changing track: five leaning bars close over the page, the world behind them changes, and they open again.
import { $, $$, WORLD, setTrack, state, calm } from './core.js';
const door = $('.hr-shutter'), sign = $('[data-shutter-sign]'); let moving = false;
const wait = (n) => new Promise((r) => setTimeout(r, n));
export async function change(key) {
  if (key === state.track || moving) return;
  if (calm.matches || state.paused) { setTrack(key); return; }
  moving = true; door.dataset.next = key; sign.textContent = WORLD[key].kanji;
  door.className = 'hr-shutter is-closing'; await wait(560);
  setTrack(key); await wait(260);
  door.className = 'hr-shutter is-opening'; await wait(620);
  door.className = 'hr-shutter'; moving = false;
}
$$('[data-pick]').forEach((b) => b.addEventListener('click', () => change(b.dataset.pick)));
