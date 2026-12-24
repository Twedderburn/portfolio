import './hero.js';
import './shutter.js';
import './tour.js';
import './garage.js';
import './drive.js';
import './together.js';
import './made.js';
import './start.js';
import { cars } from './garage-door.js';
import { small, $ } from './core.js';
import { magnet, flat, pinned } from './magnet.js';
// Where one scroll comes to rest: each track, each control, each step of the build
magnet(() => [{ y: 0, el: $('.hr-hero') }, ...pinned($('.hr-tour'), [0.1, 0.3, 0.5, 0.7, 0.9]), ...flat($('.hr-garage')), ...pinned($('.hr-drive'), [0.18, 0.4, 0.7, 0.93]), ...pinned($('.hr-two'), [0.4, 0.96]), ...pinned($('.hr-made'), [0.12, 0.41, 0.66, 0.93]), ...flat($('.hr-get'), undefined, 0)]);
// Fetch the next cars while the first scene is being looked at, so none arrives in the middle of a scroll
if (cars && !small.matches) addEventListener('load', () => setTimeout(async () => { for (const look of [[0, 0], [1, 0], [1, 5], [4, 0]]) { await cars.load(...look).catch(() => null); await new Promise((r) => setTimeout(r, 300)); } cars.ready(); }, 2500));
document.documentElement.classList.add('is-live');
