// What the ground is made of. Four pavings are drawn once on the card at the start (nothing to download): 0 cobbles laid
// in arcs, 1 big broken flagstones, 2 frozen earth and grass, 3 long dressed slabs. Each is two pictures: colour with
// height, and slope with gloss and how deep in a joint it lies. Then the plan's own maps: where snow lies, where it is
// wet, what is dark under a wall; and the lamps' light on the stones with every wall's shadow in it.
import { T, U, night } from "./engine.js";
import { AREAS, PASSAGES, THINGS, LAMPS, EDGES, BOUNDS, floors } from "./map.js";
import { hash, maker } from "./util.js";

export const TILE = 8;                                       // metres one picture covers
const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
vec2 h2(vec2 p){ float n = h1(p); return vec2(n, h1(p + n + 17.17)); }
float wn(vec2 p, float per){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 a = mod(i, per), b = mod(i + 1.0, per); return mix(mix(h1(a), h1(vec2(b.x, a.y)), f.x), mix(h1(vec2(a.x, b.y)), h1(b), f.x), f.y); }
float wf(vec2 u, float per){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * wn(u * per, per); per *= 2.0; a *= 0.5; u += 0.0; } return s; }
`;
const DRAW = `varying vec2 vUv; uniform float kind; ${NOISE}
vec3 tone(vec3 a, vec3 b, float t){ return mix(a, b, t); }
void main(){ vec2 u = vUv; vec3 c = vec3(0.4); float h = 0.5;
  float big = wf(u, 4.0), mid = wf(u + 0.37, 16.0), fine = wf(u + 0.11, 64.0);
  if (kind < 0.5) {                                          // cobbles in arcs, each a little pillow
    vec2 p = u * vec2(4.0, 34.0); float col = floor(p.x), x = fract(p.x); float arc = (1.0 - pow(abs(x * 2.0 - 1.0), 2.0)) * 2.8; p.y += arc + (wn(u * 24.0, 24.0) - 0.5) * 0.25;
    float row = mod(floor(p.y), 34.0), n = 8.0; float bx = x * n + (mod(row, 2.0) * 0.5) + (wn(u * 20.0 + 3.0, 20.0) - 0.5) * 0.22; float cell = floor(bx);
    vec2 f = vec2(fract(bx), fract(p.y)) - 0.5; vec2 id = vec2(cell + col * 9.0, row); float r = h1(id + 3.1), r2 = h1(id * 1.7 + 9.0);
    vec2 q = abs(f) * (1.02 + 0.08 * r2); float d = pow(pow(q.x * 2.0, 4.2) + pow(q.y * 2.0, 4.2), 1.0 / 4.2);
    float top = 1.0 - smoothstep(0.74, 1.04, d); h = top * (0.72 + 0.28 * r) + (mid - 0.5) * 0.10 * top;
    c = tone(vec3(0.345, 0.330, 0.350), vec3(0.520, 0.470, 0.430), r); c = mix(c, vec3(0.30, 0.335, 0.40), step(0.72, r2) * 0.75); c = mix(c, vec3(0.50, 0.375, 0.31), step(r2, 0.13) * 0.7);
    c *= 0.80 + 0.42 * fine; c = mix(vec3(0.235, 0.215, 0.225), c, smoothstep(0.02, 0.36, top)); c *= 0.8 + 0.4 * big;
  } else if (kind < 1.5) {                                   // flagstones: broken polygons, some cracked, some sunk
    float per = 7.0; vec2 p = u * per + (vec2(wn(u * 12.0, 12.0), wn(u * 12.0 + 5.0, 12.0)) - 0.5) * 0.14; vec2 n = floor(p), f = fract(p); vec2 mg, mr; float md = 8.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j); vec2 o = 0.5 + (h2(mod(n + g, per)) - 0.5) * 0.62; vec2 r = g + o - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
    float bd = 8.0; for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(i, j); vec2 o = 0.5 + (h2(mod(n + g, per)) - 0.5) * 0.62; vec2 r = g + o - f; if (dot(mr - r, mr - r) > 0.0001) bd = min(bd, dot(0.5 * (mr + r), normalize(r - mr))); }
    vec2 id = mod(n + mg, per); float r = h1(id + 0.7), r2 = h1(id * 2.3 + 4.0), r3 = h1(id * 3.1 + 1.0);
    float e = smoothstep(0.003, 0.032, bd + (fine - 0.5) * 0.024); float slope = dot(mr, normalize(vec2(r - 0.5, r2 - 0.5) + 0.01)) * 0.10;
    float crack = r3 > 0.8 ? smoothstep(0.0, 0.022, abs(dot(mr, normalize(vec2(r2 - 0.5, r - 0.5) + 0.02)) + (wn(u * 48.0, 48.0) - 0.5) * 0.22 + (r - 0.5) * 0.3)) : 1.0;
    h = e * (0.72 + 0.16 * r + slope) + (mid - 0.5) * 0.10 * e + (fine - 0.5) * 0.06; h *= mix(0.95, 1.0, crack); h += smoothstep(0.07, 0.11, bd) * 0.0;
    c = tone(vec3(0.390, 0.365, 0.370), vec3(0.560, 0.505, 0.470), r); c = mix(c, vec3(0.375, 0.400, 0.455), step(0.6, r2) * 0.7); c = mix(c, vec3(0.50, 0.41, 0.37), step(r2, 0.2) * 0.6);
    c *= 0.74 + 0.34 * mid + 0.22 * fine; c *= 0.86 + 0.28 * big; float worn = smoothstep(0.075, 0.12, bd) * (1.0 - smoothstep(0.12, 0.2, bd)); c += worn * 0.035;
    c = mix(vec3(0.215, 0.20, 0.215), c, smoothstep(0.05, 0.9, e) * mix(0.76, 1.0, crack)); c = mix(c, vec3(0.20, 0.25, 0.17), smoothstep(0.64, 0.8, wf(u + 0.6, 10.0)) * 0.45 * (1.0 - smoothstep(0.08, 0.3, bd)));
  } else if (kind < 2.5) {                                   // the graveyard's earth: grass gone stiff with frost, leaves, small stones
    float tuft = wf(u * vec2(1.0, 1.0) + 0.2, 32.0), blades = wn(u * vec2(220.0, 90.0), 10000.0) * 0.5 + wn(u.yx * vec2(210.0, 96.0) + 9.0, 10000.0) * 0.5;
    float g = smoothstep(0.36, 0.62, big * 0.55 + tuft * 0.6); vec3 earth = mix(vec3(0.20, 0.165, 0.15), vec3(0.33, 0.27, 0.235), mid), grass = mix(vec3(0.115, 0.185, 0.135), vec3(0.27, 0.36, 0.235), blades);
    c = mix(earth, grass, g); h = mix(0.34 + mid * 0.22, 0.46 + blades * 0.36 + tuft * 0.16, g);
    vec2 sp = u * 34.0, si = floor(sp); vec2 so = h2(mod(si, 34.0)); float sd = length(fract(sp) - 0.2 - so * 0.6); float st = step(0.80, h1(mod(si, 34.0) + 5.0)) * (1.0 - smoothstep(0.13, 0.2, sd)); c = mix(c, vec3(0.50, 0.48, 0.46) * (0.7 + so.x * 0.4), st); h = max(h, st * 0.82);
    vec2 lp = u * 22.0, li = floor(lp); vec2 lo = h2(mod(li, 22.0) + 8.0); vec2 lf = fract(lp) - 0.3 - lo * 0.4; float la = lo.x * 6.28; lf = mat2(cos(la), -sin(la), sin(la), cos(la)) * lf; float leaf = step(0.7, h1(mod(li, 22.0) + 2.0)) * (1.0 - smoothstep(0.10, 0.15, length(lf * vec2(1.0, 2.1)))); c = mix(c, mix(vec3(0.42, 0.22, 0.10), vec3(0.50, 0.36, 0.13), lo.y), leaf * 0.85); h = max(h, leaf * 0.7);
  } else {                                                   // dressed slabs: long courses, tight joints, worn smooth in the middle
    float rows = 8.0; float row = floor(u.y * rows), fy = fract(u.y * rows); float r0 = h1(vec2(row, 3.0)); float n = 5.0 + floor(r0 * 2.0); float x = u.x * n + r0 * 5.0; float col = mod(floor(x), n), fx = fract(x);
    vec2 sz = vec2(8.0 / n, 1.0); vec2 e2 = min(vec2(fx, fy), 1.0 - vec2(fx, fy)) * sz; float bd = min(e2.x, e2.y) + (fine - 0.5) * 0.02; vec2 id = vec2(col, row); float r = h1(id + 1.3), r2 = h1(id * 1.9 + 6.0);
    float e = smoothstep(0.004, 0.034, bd); h = e * (0.78 + 0.12 * r) + (fine - 0.5) * 0.07 + (mid - 0.5) * 0.05;
    c = tone(vec3(0.43, 0.42, 0.44), vec3(0.585, 0.55, 0.52), r); c = mix(c, vec3(0.40, 0.425, 0.48), step(0.66, r2) * 0.7); c *= 0.80 + 0.22 * mid + 0.2 * fine; c *= 0.88 + 0.24 * big;
    float cr = r2 < 0.16 ? smoothstep(0.0, 0.02, abs((fx - 0.5) * sz.x + (fy - 0.5) * (r - 0.5) * 2.0 + (wn(u * 40.0, 40.0) - 0.5) * 0.3)) : 1.0; h *= mix(0.8, 1.0, cr); c *= mix(0.5, 1.0, cr);
    c = mix(vec3(0.17, 0.155, 0.165), c, smoothstep(0.05, 0.95, e));
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), clamp(h, 0.0, 1.0)); }`;
const SLOPE = `varying vec2 vUv; uniform sampler2D t; uniform float px, deep;
void main(){ float a = texture2D(t, vUv + vec2(px, 0)).a, b = texture2D(t, vUv - vec2(px, 0)).a, c = texture2D(t, vUv + vec2(0, px)).a, d = texture2D(t, vUv - vec2(0, px)).a, h = texture2D(t, vUv).a;
  vec3 n = normalize(vec3((b - a) * deep, (d - c) * deep, 1.0)); gl_FragColor = vec4(n.xy * 0.5 + 0.5, h, smoothstep(0.05, 0.55, h)); }`;

export function pave(engine, size = 1024) {
  const { R, pass, FS } = engine, A = [], N = [];
  const draw = new T.ShaderMaterial({ ...FS, uniforms: { kind: { value: 0 } }, fragmentShader: DRAW }), slope = new T.ShaderMaterial({ ...FS, uniforms: { t: { value: null }, px: { value: 1 / size }, deep: { value: 3 } }, fragmentShader: SLOPE });
  const o = { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 8 };
  for (let k = 0; k < 4; k++) {
    const a = new T.WebGLRenderTarget(size, size, o), n = new T.WebGLRenderTarget(size, size, o);
    draw.uniforms.kind.value = k; pass(draw, a); slope.uniforms.t.value = a.texture; slope.uniforms.deep.value = [2.2, 2.0, 2.2, 2.1][k]; pass(slope, n); A.push(a.texture); N.push(n.texture);
  }
  R.setRenderTarget(null);
  return { A, N };
}

/* ------------------------------------------------------------------------------------------ the plan's maps -- */
const PX = 11, MW = Math.round((BOUNDS.x1 - BOUNDS.x0) * PX), MH = Math.round((BOUNDS.z1 - BOUNDS.z0) * PX);
const X = (x) => (x - BOUNDS.x0) * PX, Z = (z) => (z - BOUNDS.z0) * PX;
const sheet = (fill) => { const c = document.createElement("canvas"); c.width = MW; c.height = MH; const x = c.getContext("2d", { willReadFrequently: true }); x.fillStyle = fill; x.fillRect(0, 0, MW, MH); return x; };
const box = (x, r, p = 0) => x.fillRect(X(r.x0 - p), Z(r.z0 - p), (r.x1 - r.x0 + p * 2) * PX, (r.z1 - r.z0 + p * 2) * PX);
const disc = (x, a, b, r) => { x.beginPath(); x.arc(X(a), Z(b), r * PX, 0, 7); x.fill(); };
// softened by drawing it small and large again (every browser can)
function soften(x, k, times = 2) { const s = document.createElement("canvas"); for (let n = 0; n < times; n++) { s.width = Math.max(2, Math.round(MW / k)); s.height = Math.max(2, Math.round(MH / k)); const y = s.getContext("2d"); y.imageSmoothingQuality = "high"; y.drawImage(x.canvas, 0, 0, s.width, s.height); x.imageSmoothingQuality = "high"; x.drawImage(s, 0, 0, MW, MH); } }
const wallRect = (e, t) => { const s = e.n[0] === "-" ? -1 : 1, a = e.at, b = e.at + s * t; return e.n[1] === "x" ? { x0: Math.min(a, b), x1: Math.max(a, b), z0: e.a, z1: e.b } : { x0: e.a, x1: e.b, z0: Math.min(a, b), z1: Math.max(a, b) }; };

export function layMaps(engine) {
  const rnd = maker(77);
  // how high what stands here is: 255 = 8 m
  const hi = sheet("#000"), grey = (h) => { const v = Math.round(Math.min(8, h) * 31.8); return `rgb(${v},${v},${v})`; };
  for (const e of EDGES) { hi.fillStyle = grey(e.tall ? 4 : 0.95); box(hi, wallRect(e, 0.8)); }
  for (const t of THINGS) { hi.fillStyle = grey(t.is === "tree" ? 2.6 : t.h * 0.92); const p = t.is === "tree" ? -0.2 : t.is === "thonet" ? -0.35 : t.is === "table" ? -0.1 : 0; if (t.box) box(hi, t, p); else disc(hi, t.x, t.z, Math.max(0.15, t.r + p)); }
  // dark under walls and round the feet of things
  const ao = sheet("#fff"); ao.fillStyle = "#000"; for (const e of EDGES) box(ao, wallRect(e, 1.2)); for (const t of THINGS) if (t.box) box(ao, t, 0.1); else disc(ao, t.x, t.z, t.r + 0.1); soften(ao, 9, 2);
  // snow: drifted along the walls and in the corners, thin in the middle where people walk
  const sn = sheet("#383838"); sn.fillStyle = "#fff"; for (const e of EDGES) box(sn, wallRect(e, 0.7), 0.55); for (const t of THINGS) if (t.is !== "thonet" && t.is !== "angel") { if (t.box) box(sn, t, 0.4); else disc(sn, t.x, t.z, t.r + 0.35); }
  for (let i = 0; i < 34; i++) { const f = floors[Math.floor(rnd() * floors.length)], a = f.x0 + rnd() * (f.x1 - f.x0), b = f.z0 + rnd() * (f.z1 - f.z0); sn.globalAlpha = 0.25 + rnd() * 0.5; disc(sn, a, b, 0.5 + rnd() * 1.5); } sn.globalAlpha = 1;
  sn.fillStyle = "#777"; for (const r of AREAS[2].rects) { sn.globalAlpha = 0.5; box(sn, r, -0.8); } sn.globalAlpha = 1; soften(sn, 12, 2);
  // wet: puddles, and the stones round the fountain
  const we = sheet("#3a3a3a"); we.fillStyle = "#fff"; for (let i = 0; i < 46; i++) { const f = floors[Math.floor(rnd() * floors.length)], a = f.x0 + 1 + rnd() * (f.x1 - f.x0 - 2), b = f.z0 + 1 + rnd() * (f.z1 - f.z0 - 2), r = 0.4 + rnd() * 1.1; for (let k = 0; k < 4; k++) disc(we, a + (rnd() - 0.5) * r * 1.6, b + (rnd() - 0.5) * r * 1.6, r * (0.4 + rnd() * 0.6)); } disc(we, -0.5, -16.5, 4.3); soften(we, 5, 2);
  // where the second paving lies: the path through the graves, the slabs down the lane, the road before the Opera
  const pa = sheet("#000"); pa.fillStyle = "#fff"; pa.strokeStyle = "#fff"; pa.lineCap = pa.lineJoin = "round";
  const path = (w, pts) => { pa.lineWidth = w * PX; pa.beginPath(); pts.forEach(([a, b], i) => pa[i ? "lineTo" : "moveTo"](X(a), Z(b))); pa.stroke(); };
  path(2.2, [[-19, -16], [-25, -16], [-27.6, -18], [-30.5, -21.2], [-32, -25], [-32, -36]]); path(1.7, [[-26, -16.4], [-29.4, -13.4], [-33, -14], [-35, -18], [-33.6, -21], [-30.5, -21.4]]); path(1.5, [[-35, -17.6], [-41, -17.4], [-45, -17.4]]); path(1.5, [[-30, -13.6], [-30, -6]]); path(1.4, [[-27, -18], [-22.8, -20.2], [-22.8, -30]]);
  box(pa, { x0: -2.1, x1: 2.1, z0: -4, z1: 2.4 }); box(pa, { x0: -19, x1: -13, z0: -18.1, z1: -13.9 }); box(pa, { x0: -34.1, x1: -29.9, z0: -42, z1: -35 }); path(2.0, [[0, 31], [0, 2]]); path(1.6, [[0, 15], [-9, 15]]);
  box(pa, { x0: -50, x1: -18, z0: -49.6, z1: -42 }); soften(pa, 2.4, 1);

  const im = [ao, sn, we, pa].map((x) => x.getImageData(0, 0, MW, MH).data), px = new Uint8Array(MW * MH * 4);
  for (let i = 0; i < MW * MH; i++) { px[i * 4] = im[0][i * 4]; px[i * 4 + 1] = im[1][i * 4]; px[i * 4 + 2] = im[2][i * 4]; px[i * 4 + 3] = im[3][i * 4]; }
  const tex = (data, f = T.RGBAFormat) => { const t = new T.DataTexture(data, MW, MH, f); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; };
  U.uMask.value = tex(px);
  const hd = hi.getImageData(0, 0, MW, MH).data, hp = new Uint8Array(MW * MH * 4); hp.set(hd);
  bake(engine, tex(hp));
  return { MW, MH };
}

// each lamp in turn adds its light to every stone it can see; its rays are stopped by whatever stands higher than they pass
function bake(engine, high) {
  const { R } = engine, o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  const A = new T.WebGLRenderTarget(MW, MH, o), B = new T.WebGLRenderTarget(MW, MH, o), s = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uni = { high: { value: high }, uWB: U.uWB, L: { value: new T.Vector4() }, C: { value: new T.Vector3() }, what: { value: 0 } };
  const m = new T.ShaderMaterial({ uniforms: uni, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, depthTest: false, depthWrite: false, side: T.DoubleSide,
    vertexShader: "uniform vec4 L, uWB; varying vec2 p; void main(){ p = L.xz + position.xy * L.w; gl_Position = vec4((p - uWB.xy) * uWB.zw * 2.0 - 1.0, 0.0, 1.0); }",
    fragmentShader: `uniform sampler2D high; uniform vec4 uWB, L; uniform vec3 C; uniform float what; varying vec2 p;
      float at(vec2 q){ return texture2D(high, (q - uWB.xy) * uWB.zw).r * 8.0; }
      float open(float y0){ float o = 1.0; for (int i = 1; i < 40; i++) { float t = float(i) / 40.0; if (t > 0.965) break; vec2 q = mix(p, L.xz, t * t * 0.35 + t * 0.65); float tt = t * t * 0.35 + t * 0.65; float ray = mix(y0, L.y, tt); if (distance(q, L.xz) < 0.55) break; o = min(o, 1.0 - smoothstep(-0.10, 0.34, at(q) - ray)); } return o; }
      void main(){ vec2 d = L.xz - p; float d2 = dot(d, d) + L.y * L.y, r = L.w; float a = max(0.0, 1.0 - d2 / (r * r)); a = a * a / (1.7 + d2 * 0.27);
        if (what < 0.5) gl_FragColor = vec4(C * a * (L.y / sqrt(d2) * 0.88 + 0.12) * open(0.02), 1.0); else gl_FragColor = vec4(a * open(1.1), a, 0.0, 1.0); }` });
  const g = new T.PlaneGeometry(2, 2), mesh = new T.Mesh(g, m); mesh.frustumCulled = false; s.add(mesh);
  const was = R.autoClear; R.autoClear = false;
  for (const [k, to] of [[0, A], [1, B]]) {
    uni.what.value = k; R.setRenderTarget(to); R.setClearColor(0x000000, 0); R.clear();
    for (const l of LAMPS) { uni.L.value.set(l.x, l.y, l.z, l.r); const c = lampColour(l); uni.C.value.set(c[0], c[1], c[2]); R.render(s, cam); }
  }
  R.autoClear = was; R.setRenderTarget(null);
  U.uBake.value = A.texture; U.uBakeV.value = B.texture;
}
// torches burn orange, the gas lamps a paler gold, the candles on the graves red
export function lampColour(l) { const c = l.kind === "candle" ? [2.6, 0.62, 0.28] : l.kind === "post" ? [4.6, 3.05, 1.45] : l.kind === "arcade" ? [5.2, 3.3, 1.55] : l.kind === "stall" ? [4.6, 2.9, 1.3] : [5.0, 2.5, 0.9]; return c.map((v) => v * l.k); }

/* ------------------------------------------------------------------------------------------------ the ground -- */
export function layGround(engine, keysTex) {
  const { A, N } = pave(engine), pos = [], zone = [], idx = [], nor = [];
  const SECOND = [3, 0, 3, 0], FIRST = [0, 1, 2, 3], wide = 0.9;
  for (const f of floors) {
    const a = f.pass != null ? 3 : f.area, z0 = f.pass != null ? [3, 3] : [FIRST[a], SECOND[a]], n = pos.length / 3, p = f.pass != null ? 0 : 0;
    for (const [x, z] of [[f.x0 - p, f.z0 - p], [f.x1 + p, f.z0 - p], [f.x1 + p, f.z1 + p], [f.x0 - p, f.z1 + p]]) { pos.push(x, 0, z); nor.push(0, 1, 0); zone.push(z0[0], z0[1]); }
    idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setAttribute("zone", new T.Float32BufferAttribute(zone, 2)); g.setIndex(idx);
  const uniforms = { uKeys: { value: keysTex } }; for (let i = 0; i < 4; i++) { uniforms["pA" + i] = { value: A[i] }; uniforms["pN" + i] = { value: N[i] }; }
  const m = night(new T.MeshLambertMaterial({ color: "#ffffff" }), "ground", {
    uniforms, hole: false, parsV: "attribute vec2 zone; varying vec2 vZone;", begin: "vZone = zone;",
    pars: `varying vec2 vZone; uniform sampler2D pA0, pA1, pA2, pA3, pN0, pN1, pN2, pN3, uKeys; float wet_, cav_; vec3 gN_; vec3 glow_; float inlay_;
      void lay(float k, vec2 u, vec2 dx, vec2 dy, out vec4 a, out vec4 n){ if (k < 0.5) { a = textureGrad(pA0, u, dx, dy); n = textureGrad(pN0, u, dx, dy); } else if (k < 1.5) { a = textureGrad(pA1, u, dx, dy); n = textureGrad(pN1, u, dx, dy); } else if (k < 2.5) { a = textureGrad(pA2, u, dx, dy); n = textureGrad(pN2, u, dx, dy); } else { a = textureGrad(pA3, u, dx, dy); n = textureGrad(pN3, u, dx, dy); } }
      // a keyboard laid in the stones round (c), between two radii: x which key, y 0 white 1 black, z how near its edge, w inside
      vec4 keyring(vec2 p, vec2 c, float r0, float r1, float oct){ vec2 d = p - c; float r = length(d), a = atan(d.y, d.x) / 6.2831853 + 0.5; float n = 7.0 * oct, w = a * n; float wi = floor(w), f = fract(w); float px = 6.2831853 * r / n; float e = min(f, 1.0 - f) * px; float in_ = smoothstep(r0, r0 + 0.04, r) * (1.0 - smoothstep(r1 - 0.04, r1, r));
        float deg = mod(wi, 7.0), o = floor(wi / 7.0); float semi = deg < 2.5 ? deg * 2.0 : deg * 2.0 - 1.0; float bl = 0.0; float outer = smoothstep(mix(r0, r1, 0.40), mix(r0, r1, 0.40) + 0.04, r);
        if (f > 0.70 && deg != 2.0 && deg != 6.0) { bl = outer; if (bl > 0.5) { semi += 1.0; e = min(e, (f - 0.70) * px); } } if (f < 0.30 && deg != 0.0 && deg != 3.0) { bl = outer; if (bl > 0.5) { semi -= 1.0; e = min(e, (0.30 - f) * px); } }
        return vec4(o * 12.0 + semi, bl, e, in_); }
      // a star of four rays: how far inside it, and which half of a ray
      vec2 rays(vec2 d, float turn, float R, float r0){ float r = length(d), a = atan(d.y, d.x) + turn; float u = mod(a + 0.7853982, 1.5707963) - 0.7853982, g = abs(u); vec2 q = r * vec2(cos(g), sin(g)), A = vec2(R, 0.0), B = r0 * vec2(0.7071, 0.7071), t = normalize(B - A); return vec2(t.x * q.y - t.y * (q.x - A.x), u); }`,
    color: `vec2 gu = vWp.xz / ${TILE.toFixed(1)}; vec2 dx_ = dFdx(gu), dy_ = dFdy(gu); vec4 mk = texture2D(uMask, mapUv(vWp.xz)); vec4 a0, n0, a1, n1; lay(vZone.x, gu, dx_, dy_, a0, n0); lay(vZone.y, gu * 1.0 + 0.31, dx_, dy_, a1, n1);
      float edge_ = mk.a + (a0.a - 0.5) * 0.35 + (vn(vWp.xz * 3.1) - 0.5) * 0.3; float mx = vZone.x == vZone.y ? 0.0 : smoothstep(0.42, 0.56, edge_); vec4 al = mix(a0, a1, mx), no = mix(n0, n1, mx);
      float mac = fbm(vWp.xz * 0.21 + 4.0), mac2 = fbm(vWp.xz * 0.9); float sn = smoothstep(0.46, 0.66, mk.g * 0.92 + (0.55 - al.a) * 0.30 + (mac2 - 0.5) * 0.5 + (fbm(vWp.xz * 4.0) - 0.5) * 0.22) * uSnowK;
      float puddle = smoothstep(0.46, 0.78, mk.b + (mac2 - 0.5) * 0.5 - al.a * 0.22) * (1.0 - sn); wet_ = clamp(0.16 + (1.0 - mac) * 0.26 + puddle, 0.0, 1.0) * (1.0 - sn * 0.9);
      if (vZone.x > 1.5 && vZone.x < 2.5) wet_ *= mix(0.3, 1.0, mx);
      vec3 gc = pow(al.rgb, vec3(1.9)) * 0.86; gc *= 0.62 + mac * 0.76; if (vZone.x > 1.5 && vZone.x < 2.5) gc *= mix(1.9, 1.0, mx); gc = mix(gc, gc * vec3(0.94, 0.97, 1.08), mac2); { float g1 = vn(vWp.xz * 31.0), g2 = vn(vWp.xz * 77.0 + 5.0), far_ = 1.0 - smoothstep(0.006, 0.02, fwidth(vWp.x) + fwidth(vWp.z)); gc *= 1.0 + ((g1 - 0.5) * 0.30 + (g2 - 0.5) * 0.34) * (0.35 + 0.65 * far_); gc *= 1.0 - smoothstep(0.80, 0.9, vn(vWp.xz * 13.0 + 40.0)) * 0.22; } gc *= mix(1.0, 0.42, puddle);
      vec2 nn = (no.xy * 2.0 - 1.0) * mix(1.0, 0.12, puddle); glow_ = vec3(0.0); inlay_ = 0.0;
      if (vZone.x > 2.5) {                                    // the Opera square: rails in the road, a keyboard inlaid round the middle
        float rz = vWp.z + 46.6 + sin((vWp.x + 34.0) * 0.045) * 1.6; for (int i = 0; i < 2; i++) { float q = abs(abs(rz - (i == 0 ? -1.5 : 1.6)) - 0.72); float rail = 1.0 - smoothstep(0.055, 0.07, q); float groove = 1.0 - smoothstep(0.07, 0.13, q); if (vWp.x > -50.0 && vWp.x < -18.0) { gc = mix(gc, gc * 0.35, groove); gc = mix(gc, vec3(0.30, 0.31, 0.34), rail); wet_ = mix(wet_, 0.95, rail); nn *= 1.0 - rail; sn *= 1.0 - rail * 0.8; } }
        vec4 k = keyring(vWp.xz, vec2(-34.0, -58.6), 6.6, 8.5, 5.0);
        if (k.w > 0.01) { float lit_ = texture2D(uKeys, vec2((36.0 + k.x + 0.5) / 128.0, 0.5)).r; vec3 kc = mix(vec3(0.60, 0.555, 0.47), vec3(0.016, 0.015, 0.022), k.y) * (0.75 + al.a * 0.35); kc = mix(vec3(0.02), kc, smoothstep(0.012, 0.035, k.z)); float w_ = k.w * 0.92; gc = mix(gc, kc, w_); inlay_ = w_; nn *= 1.0 - w_ * 0.96; wet_ = mix(wet_, 0.8, w_); sn *= 1.0 - w_ * 0.55; glow_ += vec3(1.0, 0.62, 0.18) * lit_ * k.w * smoothstep(0.0, 0.10, k.z) * 1.9; }
        vec2 ed = vWp.xz - vec2(-34.0, -58.6); float rr = length(ed);
        if (rr < 3.6) { float aa = 0.012; vec2 s1 = rays(ed, 0.7853982, 3.0, 0.86), s2 = rays(ed, 0.0, 2.25, 0.9); float i1 = smoothstep(0.0, aa, s1.x), i2 = smoothstep(0.0, aa, s2.x); vec3 em = gc; float on = 0.0;
          if (i2 > 0.0) { em = s2.y > 0.0 ? vec3(0.40, 0.345, 0.26) : vec3(0.055, 0.05, 0.07); on = i2; em = mix(em, vec3(0.50, 0.31, 0.085), 1.0 - smoothstep(0.025, 0.045, s2.x)); } if (i1 > 0.0) { em = s1.y > 0.0 ? vec3(0.56, 0.50, 0.40) : vec3(0.23, 0.022, 0.035); on = i1; em = mix(em, vec3(0.50, 0.31, 0.085), 1.0 - smoothstep(0.03, 0.05, s1.x)); }
          float c1 = 1.0 - smoothstep(0.035, 0.05, abs(rr - 3.35)), c2 = 1.0 - smoothstep(0.02, 0.035, abs(rr - 3.18)); em = mix(em, vec3(0.50, 0.31, 0.085), max(c1, c2) * (1.0 - on)); on = max(on, max(c1, c2)); em *= 0.7 + al.a * 0.4; gc = mix(gc, em, on * 0.94); inlay_ = max(inlay_, on); nn *= 1.0 - on * 0.9; wet_ = mix(wet_, 0.8, on); sn *= 1.0 - on * 0.5; }
        float band = smoothstep(6.28, 6.32, rr) * (1.0 - smoothstep(6.56, 6.6, rr)) + smoothstep(8.5, 8.54, rr) * (1.0 - smoothstep(8.78, 8.82, rr)); gc = mix(gc, vec3(0.50, 0.31, 0.085), band * 0.95); inlay_ = max(inlay_, band); nn *= 1.0 - band; wet_ = mix(wet_, 0.85, band);
      } else if (vZone.x > 0.5 && vZone.x < 1.5) {            // the court: rings of small dark and pale stones about the fountain
        vec2 fd = vWp.xz - vec2(-0.5, -16.5); float r = length(fd), a = atan(fd.y, fd.x); float ring = smoothstep(4.3, 4.34, r) * (1.0 - smoothstep(5.5, 5.54, r)); if (ring > 0.01) { float seg = a / 6.2831853 * 24.0; float tri = abs(fract(seg) - 0.5) * 2.0; float inT = step((r - 4.34) / 1.16, tri); float rw = floor((r - 4.3) / 0.2), cl = floor(a / 6.2831853 * floor(r * 28.0) + rw * 0.5); float rj = h21(vec2(rw, cl)); vec3 mc = mix(vec3(0.075, 0.078, 0.095), vec3(0.36, 0.33, 0.30), inT) * (0.75 + rj * 0.5); vec2 fj = vec2(fract((r - 4.3) / 0.2), fract(a / 6.2831853 * floor(r * 28.0) + rw * 0.5)); float jn = smoothstep(0.0, 0.14, min(min(fj.x, 1.0 - fj.x), min(fj.y, 1.0 - fj.y))); mc *= 0.35 + 0.65 * jn; gc = mix(gc, mc, ring * 0.95); wet_ = max(wet_, ring * 0.55); }
      }
      gc = mix(gc, vec3(0.55, 0.66, 0.86) * (0.82 + 0.25 * fbm(vWp.xz * 5.0)), sn); nn = mix(nn, (vec2(fbm(vWp.xz * 2.6), fbm(vWp.xz * 2.6 + 9.0)) - 0.5) * 0.9, sn * 0.8);
      cav_ = mix(0.25, 1.0, no.a); float ao_ = mix(0.20, 1.0, smoothstep(0.02, 0.86, mk.r)); gc *= ao_ * mix(mix(0.62, 1.0, no.a), 1.0, inlay_); cav_ *= ao_;
      gN_ = normalize(vec3(nn.x, 1.0, nn.y)); diffuseColor.rgb = gc;`,
    light: "totalEmissiveRadiance += glow_;",
    done(s) { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(gN_, 0.0)).xyz);"); },
  });
  const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; return mesh;
}
