// Hover Racer page: one track choice colours the page, opens its picture and draws its map.
(() => {
  const { tracks, bodies } = window.HOVER_RACER;
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const about = {
    shibuya: 'A hairpin, a loop, a wall ride, a long drop and a run round the city blocks.',
    sakura: 'Climbing S-bends, a hairpin, a slow garden climb and a bridge over your own road.',
    undersea: 'A dive to the sea floor, a loop, one huge left and a trench hairpin.',
    warehouse: 'A lap of the whole site: two halls, the container port and the loading bays.',
    satoyama: 'A steep climb, a long ridge straight, five quick bends and a run round the village.',
  };

  // ---- The map: the real road from the game, and one real lap ----
  const canvas = $('[data-map]'), g = canvas.getContext('2d');
  let track = tracks[1], line = [], colours = {}, w = 0, h = 0, clock = 0, last = 0, seen = false, paused = still.matches;

  const flat = (t) => {
    // seen from above at an angle, so climbs and loops show; the angle that fills the box best
    const best = { scale: 0 };
    for (let a = 0; a < 180; a += 6) {
      const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), p = [];
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < t.points.length; i += 3) {
        const [x, y, z] = [t.points[i], t.points[i + 1], t.points[i + 2]];
        const u = x * c - z * s, v = -(x * s + z * c) * 0.72 - y * 1.1;
        p.push([u, v]);
        x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v);
      }
      const pad = 26, scale = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (y1 - y0));
      if (scale > best.scale) Object.assign(best, { scale, line: p.map(([u, v]) => [(u - (x0 + x1) / 2) * scale + w / 2, (v - (y0 + y1) / 2) * scale + h / 2]) });
    }
    return best.line;
  };

  const at = (part) => {
    const f = (((part % 1) + 1) % 1) * line.length, i = Math.floor(f), a = line[i % line.length], b = line[(i + 1) % line.length], k = f - i;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  // where a car is after this many seconds of the lap, as a part of the lap
  const lapPart = (seconds) => {
    const f = ((((seconds % track.lap) + track.lap) % track.lap) * 4), i = Math.min(Math.floor(f), track.run.length - 1);
    const a = track.run[i], b = i + 1 < track.run.length ? track.run[i + 1] : 1000;
    return (a + (b - a) * Math.min(1, f - i)) / 1000;
  };

  const draw = () => {
    g.clearRect(0, 0, w, h);
    g.lineJoin = g.lineCap = 'round';
    g.beginPath(); line.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
    g.strokeStyle = colours.ink; g.lineWidth = 13; g.stroke();
    const [sx, sy] = at(0), [ax, ay] = at(0.004), d = Math.hypot(ax - sx, ay - sy) || 1;
    g.strokeStyle = colours.paper; g.lineWidth = 3; g.beginPath();
    g.moveTo(sx - ((ay - sy) / d) * 6, sy + ((ax - sx) / d) * 6); g.lineTo(sx + ((ay - sy) / d) * 6, sy - ((ax - sx) / d) * 6); g.stroke();
    for (let i = 11; i >= 0; i--) {
      const [x, y] = at(lapPart(clock - i * 0.75 - Math.sin(clock * 0.21 + i * 1.7) * 0.5));
      g.beginPath(); g.arc(x, y, i ? 5.5 : 10, 0, 7); g.fillStyle = i ? colours.paper : colours.hot; g.fill();
      if (!i) { g.lineWidth = 3; g.strokeStyle = colours.paper; g.stroke(); }
    }
  };
  const palette = () => {
    const s = getComputedStyle(document.body);
    colours = { ink: s.getPropertyValue('--hr-ink'), paper: s.getPropertyValue('--hr-paper'), hot: s.getPropertyValue('--hr-hot') };
  };
  const size = () => {
    const r = canvas.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
    w = r.width; h = r.height; canvas.width = w * k; canvas.height = h * k; g.setTransform(k, 0, 0, k, 0, 0);
    line = flat(track); draw();
  };
  const frame = (now) => {
    if (!seen || paused) { last = 0; return; }
    if (last) clock += Math.min(0.1, (now - last) / 1000) * 3; // three times race speed
    last = now; draw(); requestAnimationFrame(frame);
  };
  const go = () => { if (seen && !paused && !last) requestAnimationFrame(frame); };

  const pick = (key) => {
    track = tracks.find((t) => t.key === key);
    document.body.dataset.track = key;
    $$('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.pick === key));
    const ys = track.points.filter((_, i) => i % 3 === 1);
    $('[data-track-about]').textContent = about[key];
    $('[data-track-length]').textContent = (track.length / 1000).toFixed(1) + ' km';
    $('[data-track-lap]').textContent = Math.floor(track.lap / 60) + ':' + (track.lap % 60).toFixed(1).padStart(4, '0');
    $('[data-track-climb]').textContent = Math.max(...ys) - Math.min(...ys) + ' m';
    palette(); clock = 12; if (w) { line = flat(track); draw(); }
  };
  $$('[data-pick]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.pick)));
  const toggle = $('[data-map-toggle]');
  const label = () => { toggle.textContent = paused ? 'Start the cars' : 'Pause the cars'; };
  toggle.removeAttribute('aria-pressed');
  toggle.addEventListener('click', () => { paused = !paused; label(); go(); });
  label(); pick('sakura');
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(canvas);

  // ---- The showroom ----
  const shot = $('[data-car]'), chips = $('[data-chips]'), tabs = $('[data-bodies]'), paint = $('[data-paint]');
  const chosen = bodies.map(() => 0); let body = 0, wanted = '';
  const show = () => {
    const look = bodies[body].colours[chosen[body]], src = `img/hr/cars/${body}-${chosen[body]}.jpg`;
    paint.textContent = look.name;
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', i === body));
    [...chips.children].forEach((b, i) => b.setAttribute('aria-pressed', i === chosen[body]));
    wanted = src;
    const next = new Image(); next.src = src; // swap when it is here, so the car never blinks
    next.decode().catch(() => {}).then(() => { if (wanted === src) { shot.src = src; shot.alt = bodies[body].name + ' in ' + look.name; } });
  };
  const fill = () => {
    chips.replaceChildren(...bodies[body].colours.map((c, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', c.name); b.style.setProperty('--a', c.main); b.style.setProperty('--b', c.accent);
      b.addEventListener('click', () => { chosen[body] = i; show(); });
      return b;
    }));
    show();
  };
  tabs.append(...bodies.map((x, i) => {
    const b = document.createElement('button'), k = document.createElement('span');
    b.type = 'button'; b.textContent = x.name + ' '; k.lang = 'ja'; k.textContent = x.kanji; b.append(k);
    b.addEventListener('click', () => { body = i; fill(); });
    return b;
  }));
  fill();
})();
