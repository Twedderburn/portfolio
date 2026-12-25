// Draws the game's cars. One WebGL picture is shared by every car on the page; each place on the page gets a copy.
// Axes as in Blender: x to the side, y to the back of the car, z up.
const BASE = 'img/hr/3d/', IDS = ['car', 'hayate', 'tetsu', 'tsubame', 'kuma'];
const JETS = [[0.36, -0.2, 2.22, 1], [0.36, -0.2, 2.22, 1], [0.13, -0.34, 2.2, 0.8], [0.19, 0.04, 2.28, 1], [0.1, -0.47, 2.25, 0.7]];
const FINISH = { gloss: [0, 0.86, 0.75], metal: [0.75, 0.8, 0.8], matte: [0.1, 0.42, 0] }; // metal, smooth, clear coat

const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const light = (sky, horizon, ground, left, right, key, power) => ({ sky: hex(sky), horizon: hex(horizon), ground: hex(ground), left: hex(left), right: hex(right), key: hex(key), power });
export const LIGHTS = {
  shibuya: light('#10142c', '#2b2350', '#0b0a14', '#19d3ff', '#ff2e8c', '#b9ccff', 1.5),
  sakura: light('#aebbd6', '#eab7c4', '#3a262d', '#ffd9e4', '#ff9fbd', '#fff2e4', 1.25),
  undersea: light('#2b94b8', '#14607e', '#052330', '#69f0ff', '#1f7fd0', '#c9fbff', 1.3),
  warehouse: light('#4b3a2b', '#c98a4b', '#1b130d', '#ffb35c', '#ff7a2a', '#fff0d8', 1.5),
  satoyama: light('#7c95bd', '#f3b06a', '#232b17', '#ffd48a', '#ffb347', '#ffe9c2', 1.35),
  paper: light('#f6f1e6', '#d9cfba', '#8a7c62', '#ffffff', '#fff1d8', '#ffffff', 1.35),
  studio: light('#191b2b', '#2a2340', '#0a0913', '#38d9ff', '#ff3f8e', '#ffffff', 1.7),
};

const VS = `#version 300 es
layout(location=0) in vec4 aPos; layout(location=1) in vec4 aNor; layout(location=2) in vec2 aUv;
uniform mat4 uView, uModel; uniform float uSize, uFloor, uFlip;
out vec3 vW, vN, vO; out vec2 vUv;
void main() {
  vO = aPos.xyz * uSize; vec4 w = uModel * vec4(vO, 1.); vN = mat3(uModel) * aNor.xyz;
  if (uFlip > .5) { w.z = 2. * uFloor - w.z; vN.z = -vN.z; }
  vW = w.xyz; vUv = aUv; gl_Position = uView * w;
}`;
const FS = `#version 300 es
precision highp float;
//KIND
in vec3 vW, vN, vO; in vec2 vUv; out vec4 o;
uniform sampler2D uSurface, uSurfaceB, uNormal, uGlow, uZones, uRest, uBase, uBaseB;
uniform vec3 uEye, uSky, uHorizon, uGround, uLeft, uRight, uKey, uMain, uAcc, uMainB, uAccB, uFinish, uFinishB, uLine;
uniform float uPower, uSweep, uSkin, uFloor, uFlip, uPlane, uTime, uGlowing; uniform vec2 uStage;
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
float box(vec2 p, vec2 a, vec2 b, float s) { vec2 q = smoothstep(a - s, a + s, p) * (1. - smoothstep(b - s, b + s, p)); return q.x * q.y; }
vec3 env(vec3 d, float r) {
  float s = .03 + r * .9;
  vec3 c = mix(uHorizon, uSky, smoothstep(0., .75, d.z)); c = mix(c, uGround, smoothstep(.06 + r * .3, -.12 - r * .4, d.z));
  c += uHorizon * exp(-abs(d.z) * 14. / (1. + r * 6.)) * .8;
  float dim = 1. / (1. + r * 5.);
  if (d.z > .02) { vec2 p = d.xy / d.z; c += uKey * uPower * 2.6 * dim * (box(p, vec2(-.42, -2.6), vec2(.42, 2.6), s) + .55 * box(vec2(abs(p.x), p.y), vec2(1.25, -2.), vec2(1.6, 2.), s)); }
  vec2 q = vec2(d.y, d.z) / max(abs(d.x), .02);
  float side = box(q, vec2(-1.8, .1), vec2(1.8, .34), s * .7);
  c += (d.x < 0. ? uLeft : uRight) * uPower * 3.2 * dim * side;
  return c;
}
vec3 aces(vec3 x) { return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  float at = uPlane - vO.y; float stage = at > 0. ? uStage.y : uStage.x;
#ifdef SCAN
  if (stage < .5) discard;
#else
  stage = 3.;
#endif
  vec3 N = normalize(vN), V = normalize(uEye - vW);
  if (uFlip > .5) V = normalize(vec3(uEye.xy, uEye.z) - vW);
  if (dot(N, V) < 0. && !gl_FrontFacing) N = -N;
  vec3 G = N;
#ifndef MIRROR
  if (stage > 1.5) {
    vec3 dp = dFdx(vW), dq = dFdy(vW); vec2 du = dFdx(vUv), dv = dFdy(vUv);
    vec3 a = cross(dq, N), b = cross(N, dp); vec3 T = a * du.x + b * dv.x, B = a * du.y + b * dv.y;
    float m = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12)); vec3 n = texture(uNormal, vUv).xyz * 2. - 1.;
    N = normalize(T * m * n.x + B * m * n.y + N * n.z);
  }
#endif
  float k = smoothstep(uSweep - .06, uSweep + .06, vO.y); // behind this line the car still has its old paint
  vec3 s = texture(uSurface, vUv).rgb; vec3 col; float metal = s.r, rough = s.g, coat;
  if (uSkin > .5) {
    vec3 sb = texture(uSurfaceB, vUv).rgb; s = mix(s, sb, k); metal = s.r; rough = s.g;
    col = mix(lin(texture(uBase, vUv).rgb), lin(texture(uBaseB, vUv).rgb), k); coat = mix(uFinish.z, uFinishB.z, k) * smoothstep(.55, .3, rough);
  } else {
    vec3 z = texture(uZones, vUv).rgb; float paint = clamp(z.r + z.g, 0., 1.); vec3 f = mix(uFinish, uFinishB, k);
    col = mix(uMain, uMainB, k) * z.r * z.b + mix(uAcc, uAccB, k) * z.g * z.b + lin(texture(uRest, vUv).rgb) * (1. - paint);
    metal = max(metal, paint * f.x); rough = clamp(rough - paint * (f.y - .86), .04, 1.); coat = f.z * paint;
  }
  float ao = mix(1., s.b, .85); vec3 glow = lin(texture(uGlow, vUv).rgb) * uGlowing;
  if (stage < 1.5) { col = vec3(.34); metal = 0.; rough = .62; coat = 0.; glow *= 0.; ao = 1.; }
  if (stage > 1.5 && stage < 2.5) { metal = 0.; rough = .95; coat = 0.; glow *= .15; }
  vec3 dif = mix(uGround, mix(uHorizon, uSky, .5), N.z * .5 + .5) * 1.1 + uKey * uPower * .62 * pow(max(N.z * .85 + .15 - N.y * .25, 0.), 1.4) + uLeft * uPower * .22 * max(-N.x, 0.) + uRight * uPower * .22 * max(N.x, 0.);
#ifdef MIRROR
  vec3 c = col * dif * ao * (1. - metal * .6) + env(reflect(-V, N), .35) * mix(vec3(.12), col, metal) + glow; c = pow(aces(c * 1.05), vec3(1. / 2.2));
  float a = .42 * smoothstep(-1.15, -.05, vW.z - uFloor); o = vec4(c * a, a);
#else
  float nv = clamp(dot(N, V), 0., 1.); vec3 f0 = mix(vec3(.04), col, metal);
  vec3 F = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.);
  vec3 c = col * (1. - metal) * dif * ao + env(reflect(-V, N), rough) * F * mix(1., ao, .7);
  float fc = .04 + .96 * pow(1. - clamp(dot(G, V), 0., 1.), 5.); c = mix(c, env(reflect(-V, G), .03), fc * coat);
  c += glow; c = pow(aces(c * 1.05), vec3(1. / 2.2));
  c += uLine * exp(-abs(at) * 26.) * step(.5, abs(uStage.x - uStage.y)); c += uLine * exp(-abs(vO.y - uSweep) * 16.) * step(-2.6, uSweep) * step(uSweep, 2.6) * .8;
  o = vec4(c, 1.);
#endif
}`;
const LVS = `#version 300 es
layout(location=0) in vec4 aPos; uniform mat4 uView, uModel; uniform float uSize; out vec3 vO;
void main() { vO = aPos.xyz * uSize; gl_Position = uView * uModel * vec4(vO, 1.); gl_Position.z -= .0004 * gl_Position.w; }`;
const LFS = `#version 300 es
precision highp float; in vec3 vO; out vec4 o; uniform vec3 uLine; uniform float uPlane; uniform vec2 uStage;
void main() { float at = uPlane - vO.y; float s = at > 0. ? uStage.y : uStage.x; if (s > .5) discard; float a = .5 + .5 * exp(-abs(at) * 8.); o = vec4(uLine * a, a * .5); }`;
const QVS = `#version 300 es
layout(location=0) in vec2 aQ; uniform mat4 uView, uModel; uniform vec3 uA, uB, uC; out vec2 q;
void main() { q = aQ; gl_Position = uView * uModel * vec4(uA + uB * aQ.x + uC * aQ.y, 1.); }`;
const QFS = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float uKind, uTime, uAmount; uniform vec3 uLine;
void main() {
  if (uKind < .5) { float a = pow(max(1. - length(q), 0.), 1.5) * uAmount; o = vec4(0., 0., 0., a); return; }
  if (uKind > 1.5) { float d = length(q), a = exp(-d * d * 7.) * (1. - d) * uAmount; o = vec4(mix(uLine, vec3(1.), exp(-d * 9.)) * max(a, 0.), 0.); return; }
  float y = q.y * .5 + .5, w = mix(.55, .12, y) * (1. + .12 * sin(uTime * 61. + y * 9.));
  float core = exp(-pow(q.x / (w * .38), 2.)), halo = exp(-pow(q.x / w, 2.)) * smoothstep(1., .8, abs(q.x));
  float f = pow(1. - y, 1.6) * smoothstep(0., .04, y) * (.86 + .14 * sin(uTime * 83. - y * 26.));
  o = vec4((uLine * halo * 1.1 + vec3(1.) * core * (1. - y)) * f * uAmount, 0.);
}`;

const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const turn = (axis, t) => { const c = Math.cos(t), s = Math.sin(t); return new Float32Array(axis === 'z' ? [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] : axis === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const look = (e, t) => {
  const n = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const b = n(e.map((v, i) => v - t[i])), r = n(x3([0, 0, 1], b)), u = x3(b, r), d = (v) => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]);
  return new Float32Array([r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, d(r), d(u), d(b), 1]);
};
const lens = (fov, ratio) => { const f = 1 / Math.tan((fov * Math.PI) / 360), a = 0.2, b = 200; return new Float32Array([f / ratio, 0, 0, 0, 0, f, 0, 0, 0, 0, (b + a) / (a - b), -1, 0, 0, (2 * a * b) / (a - b), 0]); };

export function createCars(bodies, still) {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'default' });
  if (!gl) return null;
  let lost = false; canvas.addEventListener('webglcontextlost', () => { lost = true; });
  const program = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    gl.linkProgram(p); const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const kind = (k) => FS.replace('//KIND', '#define ' + k), paint = program(VS, kind('PLAIN')), mirror = program(VS, kind('MIRROR')), wire = program(LVS, LFS), quad = program(QVS, QFS);
  const quadVao = gl.createVertexArray(); gl.bindVertexArray(quadVao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const cache = new Map(), once = (k, f) => { if (!cache.has(k)) { const p = f(); p.catch(() => cache.delete(k)); cache.set(k, p); } return cache.get(k); };
  // One picture goes to the graphics card per frame, so a new car never makes the page jerk
  let line = Promise.resolve(); const turnToLoad = () => (line = line.then(() => new Promise((r) => setTimeout(() => requestAnimationFrame(r), document.hidden ? 0 : 8)))), busy = () => Promise.race([turnToLoad(), new Promise((r) => setTimeout(r, 1500))]);
  const anis = gl.getExtension('EXT_texture_filter_anisotropic');
  const texture = (name) => once(name, async () => {
    const r = await fetch(BASE + name + '.webp'); if (!r.ok) throw new Error(name);
    const im = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    await busy();
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (anis) gl.texParameteri(gl.TEXTURE_2D, anis.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
  });
  const mesh = (id) => once(id + '.bin', async () => {
    const b = await (await fetch(BASE + id + '.bin')).arrayBuffer(), h = new DataView(b), nv = h.getUint32(0, true), ni = h.getUint32(4, true), wide = h.getUint32(8, true), size = h.getFloat32(12, true);
    const idx = wide ? new Uint32Array(b, 16 + nv * 16, ni) : new Uint16Array(b, 16 + nv * 16, ni), vb = gl.createBuffer();
    const bind = () => { gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_SHORT, true, 16, 12); };
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(b, 16, nv * 16), gl.STATIC_DRAW); bind(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    const type = wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; let lines = null;
    const edges = () => { if (lines) return lines; const e = new Uint32Array(ni * 2); for (let i = 0, k = 0; i < ni; i += 3) for (let j = 0; j < 3; j++) { e[k++] = idx[i + j]; e[k++] = idx[i + ((j + 1) % 3)]; } const v = gl.createVertexArray(); gl.bindVertexArray(v); bind(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, e, gl.STATIC_DRAW); return (lines = { vao: v, count: e.length }); };
    return { vao, count: ni, type, size, edges };
  });
  const load = (body, colour) => once(`look ${body} ${colour}`, async () => {
    const id = IDS[body], c = bodies[body].colours[colour], skin = body === 0, own = skin && colour > 0 ? 'skin-' + c.name.toLowerCase() : null;
    const [m, surface, normal, glow, a, b] = await Promise.all([mesh(id), texture(own ? own + '-surface' : id + '-surface'), texture(id + '-normal'), texture(id + '-glow'), texture(skin ? own || 'car-0' : id + '-zones'), skin ? null : texture(id + '-rest')]);
    return { body, colour, skin, mesh: m, surface, normal, glow, base: skin ? a : null, zones: skin ? null : a, rest: b, main: hex(c.main), accent: hex(c.accent), finish: skin ? [0, 0, c.coat] : FINISH[c.finish] };
  });

  let scan = null; // the version that can cut the car open: only made when the page asks for it

  // The part of the picture the car, its shadow, reflection and flames can reach. Only that part is drawn and copied.
  const reach = (view, model, s, body, w, h) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, near = false;
    const at = (m, x, y, z) => { const c = m[3] * x + m[7] * y + m[11] * z + m[15]; if (c < 0.3) { near = true; return; } const a = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / c * 0.5 + 0.5) * w, b = (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / c * 0.5) * h; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); };
    const m = mul(view, model), [jx, jz, jy, js] = JETS[body], back = jy + (s.flame > 0.01 ? 1 + s.flame * 3.8 : 0.1), r = 0.62 * js;
    for (const x of [-1.35, 1.35]) for (const y of [-2.6, 2.6]) for (const z of [-0.95, 1]) at(m, x, y, z);
    for (const x of [-jx - r, jx + r]) for (const z of [jz - r, jz + r]) { at(m, x, jy, z); at(m, x * 0.9, back, z * 0.9); }
    if (s.floor !== null) { const f = mul(view, mul(move(0, s.ahead, 0), turn('z', s.yaw))); for (let i = 0; i < 12; i++) at(f, Math.cos(i * 0.5236) * 2.4, Math.sin(i * 0.5236) * 3.7, s.floor); if (s.mirror) for (const x of [-1.4, 1.4]) for (const y of [-2.7, 2.7]) at(f, x, y, s.floor - 1.2); }
    if (near) return [0, 0, w, h];
    x0 = Math.max(0, Math.floor(x0) - 6); y0 = Math.max(0, Math.floor(y0) - 6); return [x0, y0, Math.min(w, Math.ceil(x1) + 6) - x0, Math.min(h, Math.ceil(y1) + 6) - y0];
  };
  const drawn = new WeakMap(); let idle = 0;

  const v3 = (u, v) => gl.uniform3f(u, v[0], v[1], v[2]);
  // s: how the car stands and how it is lit. See the defaults in view().
  const draw = (target, car, s) => {
    if (lost || !car) return;
    const g = target.getContext('2d'), w = target.width, h = target.height; if (!w || !h) return;
    const p = s.pitch, eye = [0, -Math.cos(p) * s.dist, Math.sin(p) * s.dist + s.aim], ratio = w / h, proj = lens(ratio < 1 ? s.fov / Math.max(ratio, 0.55) ** 0.8 : s.fov, ratio);
    proj[8] = -s.x * 2; proj[9] = -s.y * 2; // where on the picture the car stands
    const view = mul(proj, look(eye, [0, 0, s.aim])), model = mul(move(0, s.ahead, s.hover), mul(turn('z', s.yaw), mul(turn('x', s.nose), turn('y', s.roll)))), L = s.light, floor = s.floor;
    const [rx, ry, rw, rh] = reach(view, model, s, car.body, w, h), was = drawn.get(target); if (was && was[4] === w && was[5] === h) g.clearRect(was[0], was[1], was[2], was[3]); else g.clearRect(0, 0, w, h);
    if (rw < 1 || rh < 1) { drawn.delete(target); return; } drawn.set(target, [rx, ry, rw, rh, w, h]);
    const cw = Math.ceil(rw / 96) * 96, ch = Math.ceil(rh / 96) * 96; idle = canvas.width * canvas.height > cw * ch * 2.2 ? idle + 1 : 0;
    if (canvas.width < cw || canvas.height < ch || idle > 90) { const fresh = idle > 90; canvas.width = fresh ? cw : Math.max(canvas.width, cw); canvas.height = fresh ? ch : Math.max(canvas.height, ch); idle = 0; }
    gl.viewport(-rx, canvas.height + ry - h, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, canvas.height - rh, rw, rh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const old = s.old && s.old.body === car.body ? s.old : car;

    if (floor !== null) {
      gl.useProgram(quad.p); gl.bindVertexArray(quadVao); gl.depthMask(false); gl.uniformMatrix4fv(quad.u.uView, false, view); gl.uniformMatrix4fv(quad.u.uModel, false, mul(move(0, s.ahead, 0), turn('z', s.yaw)));
      gl.uniform1f(quad.u.uKind, 0); gl.uniform1f(quad.u.uAmount, s.shadow); v3(quad.u.uA, [0, 0, floor]); v3(quad.u.uB, [2.3, 0, 0]); v3(quad.u.uC, [0, 3.6, 0]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true);
    }
    const body = (prog, flip) => {
    gl.useProgram(prog.p); const u = prog.u;
    gl.uniformMatrix4fv(u.uView, false, view); gl.uniformMatrix4fv(u.uModel, false, model); gl.uniform1f(u.uSize, car.mesh.size); v3(u.uEye, eye);
    v3(u.uSky, L.sky); v3(u.uHorizon, L.horizon); v3(u.uGround, L.ground); v3(u.uLeft, L.left); v3(u.uRight, L.right); v3(u.uKey, L.key); gl.uniform1f(u.uPower, L.power * s.power);
    v3(u.uMain, car.main); v3(u.uAcc, car.accent); v3(u.uFinish, car.finish); v3(u.uMainB, old.main); v3(u.uAccB, old.accent); v3(u.uFinishB, old.finish);
    gl.uniform1f(u.uSweep, s.sweep); gl.uniform1f(u.uSkin, car.skin ? 1 : 0); gl.uniform1f(u.uPlane, s.plane); gl.uniform2f(u.uStage, s.from, s.to); v3(u.uLine, s.line); gl.uniform1f(u.uGlowing, s.glow); gl.uniform1f(u.uFloor, floor ?? 0);
    [['uSurface', car.surface], ['uNormal', car.normal], ['uGlow', car.glow], ['uZones', car.zones || car.base], ['uRest', car.rest || car.base], ['uBase', car.base || car.zones], ['uBaseB', old.base || car.zones], ['uSurfaceB', old.surface]].forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); });
    gl.uniform1f(u.uFlip, flip); gl.bindVertexArray(car.mesh.vao); gl.drawElements(gl.TRIANGLES, car.mesh.count, car.mesh.type, 0);
    };
    if (floor !== null && s.mirror && !still.light) { body(mirror, 1); gl.clear(gl.DEPTH_BUFFER_BIT); }
    body(s.from === 3 && s.to === 3 ? paint : (scan ||= program(VS, kind('SCAN'))), 0);

    if (s.from < 0.5 || s.to < 0.5) { const e = car.mesh.edges(); gl.useProgram(wire.p); gl.uniformMatrix4fv(wire.u.uView, false, view); gl.uniformMatrix4fv(wire.u.uModel, false, model); gl.uniform1f(wire.u.uSize, car.mesh.size); gl.uniform1f(wire.u.uPlane, s.plane); gl.uniform2f(wire.u.uStage, s.from, s.to); v3(wire.u.uLine, s.line); gl.bindVertexArray(e.vao); gl.drawElements(gl.LINES, e.count, gl.UNSIGNED_INT, 0); }

    if (s.flame > 0.01) {
      gl.useProgram(quad.p); gl.bindVertexArray(quadVao); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE); gl.uniformMatrix4fv(quad.u.uView, false, view); gl.uniformMatrix4fv(quad.u.uModel, false, model); gl.uniform1f(quad.u.uTime, s.time); v3(quad.u.uLine, s.fire);
      const [jx, jz, jy, js] = JETS[car.body], len = 0.5 + s.flame * 1.9;
      for (const side of [-1, 1]) {
        gl.uniform1f(quad.u.uKind, 1); gl.uniform1f(quad.u.uAmount, 0.75 + s.flame * 0.5); v3(quad.u.uA, [jx * side, jy + len, jz]); v3(quad.u.uC, [0, len, 0]);
        for (const b of [[0.26 * js, 0, 0], [0, 0, 0.26 * js]]) { v3(quad.u.uB, b); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        gl.uniform1f(quad.u.uKind, 2); gl.uniform1f(quad.u.uAmount, 0.5 + s.flame * 0.5); v3(quad.u.uA, [jx * side, jy + 0.06, jz]); v3(quad.u.uB, [0.62 * js, 0, 0]); v3(quad.u.uC, [0, 0, 0.62 * js]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.depthMask(true);
    }
    gl.disable(gl.SCISSOR_TEST); g.drawImage(canvas, 0, 0, rw, rh, rx, ry, rw, rh);
  };
  const stand = () => ({ yaw: 0.7, pitch: 0.2, roll: 0, nose: 0, dist: 8.4, fov: 32, aim: -0.1, x: 0, y: 0, ahead: 0, hover: 0, floor: -0.95, shadow: 0.75, mirror: true, light: LIGHTS.studio, power: 1, sweep: 9, old: null, plane: 9, from: 3, to: 3, line: [0.3, 0.9, 1], fire: [0.15, 0.62, 1], flame: 0.25, glow: 5, time: 0 });
  const ready = () => { scan ||= program(VS, kind('SCAN')); };
  return { load, draw, stand, ready };
}
