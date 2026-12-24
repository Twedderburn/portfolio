// The one car engine of the page. Null when the browser has no WebGL 2: then the page shows its pictures alone.
import { createCars } from './car.js';
import { bodies, state } from './core.js';
let made = null; try { made = createCars(bodies, state); } catch (e) { console.warn('No 3D cars:', e.message); }
export const cars = made;
document.documentElement.classList.toggle('no-3d', !cars);
