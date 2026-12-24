import './hero.js';
import './shutter.js';
import './tour.js';
import './garage.js';
import './drive.js';
import './together.js';
import './made.js';
import './start.js';
import { cars } from './garage-door.js';
import { small } from './core.js';
// Fetch the next cars while the first scene is being looked at, so none arrives in the middle of a scroll
if (cars && !small.matches) addEventListener('load', () => setTimeout(async () => { for (const look of [[0, 0], [1, 0], [1, 5], [4, 0]]) { await cars.load(...look).catch(() => null); await new Promise((r) => setTimeout(r, 300)); } cars.ready(); }, 2500));
document.documentElement.classList.add('is-live');
