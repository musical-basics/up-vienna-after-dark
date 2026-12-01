// LAMPLIT TOYS, the workshop: toys are turned out of simple solids, painted by
// the vertex, and joined at a few pins. One unit here is 100 of the game's.
import * as T from "../../vendor/three/three.module.js";
import { TAU } from "./kit.js";
export { T };

export const V = (x, y, z) => new T.Vector3(x, y, z);

// many painted solids in one geometry, with a smoothed normal for the outline
export function weld(list) {
  let n = 0;
  const parts = list.map(({ g, col, m }) => {
    const geo = (g.index ? g.toNonIndexed() : g.clone());
    if (m) geo.applyMatrix4(m);
    if (m && m.determinant() < 0) flip(geo);
    n += geo.attributes.position.count;
    return { geo, col: new T.Color(col) };
  });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), colr = new Float32Array(n * 3), sn = new Float32Array(n * 3);
  let o = 0;
  for (const { geo, col } of parts) {
    const p = geo.attributes.position.array, q = geo.attributes.normal.array, c = geo.attributes.position.count;
    pos.set(p, o * 3); nor.set(q, o * 3);
    for (let i = 0; i < c; i++) { colr[(o + i) * 3] = col.r; colr[(o + i) * 3 + 1] = col.g; colr[(o + i) * 3 + 2] = col.b; }
    // smoothed within this solid only
    const at = new Map();
    for (let i = 0; i < c; i++) { const k = `${p[i * 3].toFixed(3)},${p[i * 3 + 1].toFixed(3)},${p[i * 3 + 2].toFixed(3)}`; let v = at.get(k); if (!v) at.set(k, (v = [0, 0, 0])); v[0] += q[i * 3]; v[1] += q[i * 3 + 1]; v[2] += q[i * 3 + 2]; }
    for (let i = 0; i < c; i++) { const v = at.get(`${p[i * 3].toFixed(3)},${p[i * 3 + 1].toFixed(3)},${p[i * 3 + 2].toFixed(3)}`), l = Math.hypot(...v) || 1; for (let k = 0; k < 3; k++) sn[(o + i) * 3 + k] = v[k] / l; }
    o += c;
    geo.dispose();
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.BufferAttribute(pos, 3));
  out.setAttribute("normal", new T.BufferAttribute(nor, 3));
  out.setAttribute("color", new T.BufferAttribute(colr, 3));
  out.setAttribute("sn", new T.BufferAttribute(sn, 3));
  out.computeBoundingSphere();
  return out;
}
function flip(geo) { const p = geo.attributes.position.array, n = geo.attributes.normal.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { let t = p[i + k]; p[i + k] = p[i + 6 + k]; p[i + 6 + k] = t; t = n[i + k]; n[i + k] = n[i + 6 + k]; n[i + 6 + k] = t; } }

// a list of solids being made
export class Solid {
  constructor() { this.l = []; this.glow = []; }
  add(g, col, o = {}) {
    const m = new T.Matrix4().compose(V(...(o.p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r || [0, 0, 0]))), V(...(Array.isArray(o.s) ? o.s : [o.s ?? 1, o.s ?? 1, o.s ?? 1])));
    if (o.m) m.premultiply(o.m);
    (o.glow ? this.glow : this.l).push({ g, col, m });
    return this;
  }
  ball(col, x, y, z, r, o = {}) { return this.add(ball, col, { p: [x, y, z], s: Array.isArray(r) ? r : [r, r, r], ...o }); }
  cyl(col, a, b, r0, r1 = r0, o = {}) { const { m, len } = along(a, b); return this.add(new T.CylinderGeometry(r1, r0, len, o.seg || 16, 1, false), col, { m, glow: o.glow }); }
  pill(col, a, b, r, o = {}) { const { m, len } = along(a, b); return this.add(new T.CapsuleGeometry(r, len, 5, 14), col, { m, ...o }); }
  cone(col, a, b, r, o = {}) { const { m, len } = along(a, b); return this.add(new T.ConeGeometry(r, len, o.seg || 14), col, { m, ...o }); }
  box(col, x, y, z, w, h, d, o = {}) { return this.add(new T.BoxGeometry(w, h, d), col, { p: [x, y, z], ...o }); }
  ring(col, x, y, z, R, r, o = {}) { return this.add(new T.TorusGeometry(R, r, 8, 28), col, { p: [x, y, z], ...o }); }
  lathe(col, pts, o = {}) { if (pts[0][1] > pts[pts.length - 1][1]) pts = [...pts].reverse(); return this.add(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), o.seg || 26), col, o); }
  tube(col, pts, r, o = {}) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => V(...p))), o.seg || 24, r, 8), col, o); }
  star(col, x, y, z, r, d, o = {}) { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.46 : r, a = (i / 10) * TAU + Math.PI / 2; s[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return this.add(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), col, { p: [x, y, z], ...o }); }
}
const ball = new T.SphereGeometry(1, 30, 22);
function along(a, b) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length() || 1e-4;
  const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
  return { m: new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, V(1, 1, 1)), len };
}

/* ---------------------------------------------------------------- materials -- */
export const ramp = (() => { const t = new T.DataTexture(new Uint8Array([86, 86, 86, 255, 150, 150, 150, 255, 214, 214, 214, 255, 255, 255, 255, 255]), 4, 1, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (o = {}) => new T.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o });
export const glowMat = () => new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
// `back` pushes it away from the eye, so a rim shows round the toy and not between its parts
export function outline(col, w, back = 0) {
  return new T.ShaderMaterial({
    side: T.BackSide, uniforms: { w: { value: w }, back: { value: back }, col: { value: new T.Color(col) } },
    vertexShader: "uniform float w; uniform float back; attribute vec3 sn; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); mv.xyz += normalize(normalMatrix * sn) * w; mv.xyz *= 1.0 + back / length(mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0);\n#include <colorspace_fragment>\n}",
  });
}
export function sprite(size = 128, stops = [[0, 1], [0.18, 0.62], [0.5, 0.16], [1, 0]]) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const x = c.getContext("2d"), r = size / 2, g = x.createRadialGradient(r, r, 0, r, r, r);
  for (const [o, a] of stops) g.addColorStop(o, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return new T.CanvasTexture(c);
}

/* -------------------------------------------------------------------- a toy -- */
// plan: { joints: { name: { at: [x,y,z], parent?, make(Solid) } } }, welded once
const moulds = new Map();
export function mould(key, plan) {
  if (moulds.has(key)) return moulds.get(key);
  const out = {};
  for (const [name, j] of Object.entries(plan)) { const s = new Solid(); j.make(s); out[name] = { at: j.at || [0, 0, 0], parent: j.parent, geo: s.l.length ? weld(s.l) : null, glow: s.glow.length ? weld(s.glow) : null }; }
  moulds.set(key, out);
  return out;
}
export function assemble(m, { rim = "#ffffff", rimW = 0.05, inkW = 0.024, glow }) {
  const root = new T.Group(), J = {}, body = toon(), ink = outline("#04050d", inkW, 0.03), edge = outline(rim, rimW, 0.42);
  for (const [name, j] of Object.entries(m)) {
    const g = new T.Group();
    g.position.set(...j.at);
    if (j.geo) {
      const a = new T.Mesh(j.geo, body); a.castShadow = true; a.receiveShadow = false;
      const b = new T.Mesh(j.geo, ink), e = new T.Mesh(j.geo, edge); e.renderOrder = -1;
      g.add(a, b, e);
    }
    if (j.glow) g.add(new T.Mesh(j.glow, glow));
    J[name] = g;
  }
  for (const [name, j] of Object.entries(m)) (j.parent ? J[j.parent] : root).add(J[name]);
  for (const [name, j] of Object.entries(m)) J[name].userData.rest = J[name].position.clone();
  return { root, J, body, ink, edge, rim: new T.Color(rim), dispose() { body.dispose(); ink.dispose(); edge.dispose(); } };
}
