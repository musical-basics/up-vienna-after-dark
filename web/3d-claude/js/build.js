// A heap of painted solids that becomes one mesh: chamfered blocks above all (their edges catch the moon), and turned,
// round and flat pieces. Everything static in the city is heaped here, so a whole quarter is drawn in one call.
import { T } from "./engine.js";
import { TAU } from "./util.js";

const cols = new Map();
export const rgb = (h) => { if (Array.isArray(h)) return h; let c = cols.get(h); if (!c) { const k = new T.Color(h); cols.set(h, (c = [k.r, k.g, k.b])); } return c; };
export const shade = (h, k) => rgb(h).map((v) => v * k);
export const blend = (a, b, t) => { const x = rgb(a), y = rgb(b); return [0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * t); };
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), w3 = new T.Vector3(), one = new T.Vector3(1, 1, 1), n3 = new T.Matrix3();
const shapes = new Map(), shape = (k, f) => { let g = shapes.get(k); if (!g) { g = f(); if (g.index) g = g.toNonIndexed(); shapes.set(k, g); } return g; };

export class Heap {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.M = new T.Matrix4(); this.stack = []; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.stack.push(this.M.clone()); m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(0, ry, 0)), w3.set(s, s, s)); this.M.multiply(m4); return this; }
  pushM(m) { this.stack.push(this.M.clone()); this.M.multiply(m); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  _m(x, y, z, o) { m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(o.rx || 0, o.ry || 0, o.rz || 0)), Array.isArray(o.s) ? w3.set(...o.s) : o.s ? w3.set(o.s, o.s, o.s) : one); return m4.premultiply(this.M); }
  _tri(A, B, C, n, c, mt) { this.p.push(...A, ...B, ...C); for (let i = 0; i < 3; i++) { this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.m.push(mt[0], mt[1], 0); } }
  // a block, w by h by d round (x, y from its foot, z), its edges cut; o: c the cut, rx ry rz, grain, snow (0 none), low (its underside too)
  box(x, y, z, w, h, d, col, o = {}) {
    const c = Math.min(o.c ?? 0.035, w * 0.45, h * 0.45, d * 0.45), M = this._m(x, y + h / 2, z, o).clone(), mt = [o.grain ?? 0.5, o.snow ?? 1], k = rgb(col);
    const X = w / 2, Y = h / 2, Z = d / 2, xi = X - c, yi = Y - c, zi = Z - c, P = (a, b, e) => { v3.set(a, b, e).applyMatrix4(M); return [v3.x, v3.y, v3.z]; };
    n3.setFromMatrix4(M); const N = (a, b, e) => { v3.set(a, b, e).applyMatrix3(n3).normalize(); return [v3.x, v3.y, v3.z]; };
    const quad = (a, b, e, f, n) => { this._tri(a, b, e, n, k, mt); this._tri(a, e, f, n, k, mt); };
    quad(P(-xi, Y, zi), P(xi, Y, zi), P(xi, Y, -zi), P(-xi, Y, -zi), N(0, 1, 0));
    quad(P(-xi, -Y, Z), P(xi, -Y, Z), P(xi, yi, Z), P(-xi, yi, Z), N(0, 0, 1)); quad(P(xi, -Y, -Z), P(-xi, -Y, -Z), P(-xi, yi, -Z), P(xi, yi, -Z), N(0, 0, -1));
    quad(P(X, -Y, zi), P(X, -Y, -zi), P(X, yi, -zi), P(X, yi, zi), N(1, 0, 0)); quad(P(-X, -Y, -zi), P(-X, -Y, zi), P(-X, yi, zi), P(-X, yi, -zi), N(-1, 0, 0));
    if (o.low) quad(P(-X, -Y, -Z), P(X, -Y, -Z), P(X, -Y, Z), P(-X, -Y, Z), N(0, -1, 0));
    if (c > 0.001) {
      quad(P(-xi, yi, Z), P(xi, yi, Z), P(xi, Y, zi), P(-xi, Y, zi), N(0, 1, 1)); quad(P(xi, yi, -Z), P(-xi, yi, -Z), P(-xi, Y, -zi), P(xi, Y, -zi), N(0, 1, -1));
      quad(P(X, yi, zi), P(X, yi, -zi), P(xi, Y, -zi), P(xi, Y, zi), N(1, 1, 0)); quad(P(-X, yi, -zi), P(-X, yi, zi), P(-xi, Y, zi), P(-xi, Y, -zi), N(-1, 1, 0));
      quad(P(xi, -Y, Z), P(X, -Y, zi), P(X, yi, zi), P(xi, yi, Z), N(1, 0, 1)); quad(P(-X, -Y, zi), P(-xi, -Y, Z), P(-xi, yi, Z), P(-X, yi, zi), N(-1, 0, 1));
      quad(P(X, -Y, -zi), P(xi, -Y, -Z), P(xi, yi, -Z), P(X, yi, -zi), N(1, 0, -1)); quad(P(-xi, -Y, -Z), P(-X, -Y, -zi), P(-X, yi, -zi), P(-xi, yi, -Z), N(-1, 0, -1));
      this._tri(P(xi, yi, Z), P(X, yi, zi), P(xi, Y, zi), N(1, 1, 1), k, mt); this._tri(P(-X, yi, zi), P(-xi, yi, Z), P(-xi, Y, zi), N(-1, 1, 1), k, mt);
      this._tri(P(X, yi, -zi), P(xi, yi, -Z), P(xi, Y, -zi), N(1, 1, -1), k, mt); this._tri(P(-xi, yi, -Z), P(-X, yi, -zi), P(-xi, Y, -zi), N(-1, 1, -1), k, mt);
    }
    return this;
  }
  // any three.js geometry, put at (x, y, z)
  add(g, x, y, z, col, o = {}) {
    if (g.index) g = g.toNonIndexed();
    const M = this._m(x, y, z, o), k = rgb(col), mt = [o.grain ?? 0.35, o.snow ?? 1], p = g.attributes.position, n = g.attributes.normal; n3.getNormalMatrix(M); const flip = M.determinant() < 0;
    for (let t = 0; t < p.count; t += 3) for (const j of flip ? [0, 2, 1] : [0, 1, 2]) { const i = t + j; v3.fromBufferAttribute(p, i).applyMatrix4(M); this.p.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); this.n.push(v3.x, v3.y, v3.z); const kk = o.paint ? o.paint(p.getX(i), p.getY(i), p.getZ(i), k) : k; this.c.push(kk[0], kk[1], kk[2]); this.m.push(mt[0], mt[1], 0); }
    return this;
  }
  cyl(x, y, z, r0, r1, h, col, o = {}) { const s = o.seg || 12; return this.add(shape(`cy${r0}|${r1}|${h}|${s}|${o.open ? 1 : 0}`, () => new T.CylinderGeometry(r1, r0, h, s, 1, !!o.open)), x, y + h / 2, z, col, o); }
  // a rod between two points
  rod(a, b, r, col, o = {}) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), l = d.length(); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), M = new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, one); this.pushM(M); this.add(shape(`rd${r}|${o.r1 ?? r}|${l.toFixed(2)}|${o.seg || 7}`, () => new T.CylinderGeometry(o.r1 ?? r, r, l, o.seg || 7)), 0, 0, 0, col, { ...o, seg: 0 }); return this.pop(); }
  cone(x, y, z, r, h, col, o = {}) { const s = o.seg || 10; return this.add(shape(`co${r}|${h}|${s}`, () => new T.ConeGeometry(r, h, s)), x, y + h / 2, z, col, o); }
  ball(x, y, z, r, col, o = {}) { const s = o.seg || 10; return this.add(shape(`ba${s}`, () => new T.SphereGeometry(1, s, Math.max(5, Math.round(s * 0.7)))), x, y, z, col, { ...o, s: Array.isArray(r) ? r : [r, r, r] }); }
  ico(x, y, z, r, col, o = {}) { return this.add(shape("ico" + (o.d || 0), () => new T.IcosahedronGeometry(1, o.d || 0)), x, y, z, col, { ...o, s: Array.isArray(r) ? r : [r, r, r] }); }
  ring(x, y, z, R, r, col, o = {}) { return this.add(shape(`to${R}|${r}|${o.seg || 18}|${o.arc || TAU}`, () => new T.TorusGeometry(R, r, 6, o.seg || 18, o.arc || TAU)), x, y, z, col, o); }
  lathe(x, y, z, pts, col, o = {}) { return this.add(shape("la" + JSON.stringify(pts) + (o.seg || 18), () => new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), o.seg || 18)), x, y, z, col, o); }
  quad(a, b, c, d, col, o = {}) { const A = new T.Vector3(...a).applyMatrix4(this.M), B = new T.Vector3(...b).applyMatrix4(this.M), C = new T.Vector3(...c).applyMatrix4(this.M), D = new T.Vector3(...d).applyMatrix4(this.M), n = B.clone().sub(A).cross(C.clone().sub(A)).normalize(), N = [n.x, n.y, n.z], mt = [o.grain ?? 0.4, o.snow ?? 1], k = rgb(col), f = (v) => [v.x, v.y, v.z]; this._tri(f(A), f(B), f(C), N, k, mt); this._tri(f(A), f(C), f(D), N, k, mt); return this; }
  // an arch: a ring of wedge stones standing in the plane u-y, from its left foot over the top to its right
  arch(u, y, w, r, t, d, col, o = {}) { const n = o.n || 11, R = r + t / 2, l = (R * Math.PI / n) * 0.985; for (let i = 0; i < n; i++) { const a = Math.PI * (1 - (i + 0.5) / n); this.box(u + Math.cos(a) * R, y + Math.sin(a) * R - l / 2, w, t, l, d, o.vary === false ? col : shade(col, 0.84 + ((i * 7) % 5) * 0.08), { rz: a, c: o.c ?? 0.03, snow: o.snow ?? 0.4, low: true, grain: o.grain }); } return this; }
  get size() { return this.p.length / 9; }
  mesh(mat, o = {}) {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); if (!o.plain) g.setAttribute("mt", new T.Float32BufferAttribute(this.m, 3));
    g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.matrixAutoUpdate = false; m.castShadow = o.cast ?? true; m.receiveShadow = o.receive ?? true; this.p = this.n = this.c = this.m = null; return m;
  }
}
