// LAMPLIT TOYS, the kit of the places down the Danube (levels 106 to 120, toys-danube2.js to toys-danube4.js): the
// game's own toy pieces gathered in one place (the river and its far bank from the steamer quay, the forest's trees
// and lanterns, the Prater's rounds, windows and balustrades), and the few the valley adds: stone towers and walls with
// their crenels, baroque domes, mountains with snow on them, vineyard terraces, and the rain and snow a hall shows
// through its windows when it keeps the weather outside (dry: toys-weather.js keptOutside).
import { T, Solid, weld, toon, outline, glowMat } from "./toys-kit.js";
import { mix, PI, TAU, hash } from "./kit.js";
import { puff, chip, BARK, WOOD, DARKWOOD, IRON, STONE, MOSS, LEAF, DEEP, fir, oak, willow, made, onTiles, lanternPost } from "./toys-woods-kit.js";
import { danube, firAt, vine } from "./toys-places7.js";
import { orb, crown, sided, facesOf, pane, lampLite, parkTree, put, toyGroup, keepTint, nearTile, balustrade, urn, figure, track } from "./toys-places8.js";

export { T, Solid, weld, toon, outline, glowMat, mix, PI, TAU, hash, puff, chip, BARK, WOOD, DARKWOOD, IRON, STONE, MOSS, LEAF, DEEP, fir, oak, willow, made, onTiles, lanternPost };
export { danube, firAt, vine, orb, crown, sided, facesOf, pane, lampLite, parkTree, put, toyGroup, keepTint, nearTile, balustrade, urn, figure, track };
export const GOLD = "#f2bd3f", LIT = ["#ffd27a", "#ffbf5e", "#ffe0a0"], OFF = "#12142e", WHITE = "#f2eee4";

// a small round thing, far cheaper than a ball; a stone
export const dot = (s, col, x, y, z, r, o = {}) => s.add(puff, col, { p: [x, y, z], s: Array.isArray(r) ? r : [r, r, r], ...o });
export const pebble = (s, q, col, x, y, z, r) => s.add(chip, col, { p: [x, y, z], s: [r * (1 + q() * 0.4), r * (0.6 + q() * 0.3), r * (0.8 + q() * 0.3)], r: [q(), q() * 3, q() * 0.3] });

// a round tower: its stones, a ring of crenels or a cone of a roof, a slit of light
export function tower(s, x, y, z, r, h, col, o = {}) {
  s.cyl(col, [x, y, z], [x, y + h, z], r * 1.04, r, { seg: o.seg || 12 });
  if (o.roof) { s.cone(o.roof, [x, y + h - 0.02, z], [x, y + h + r * (o.steep || 1.8), z], r * 1.2, { seg: o.seg || 12 }); if (o.flag) { s.cyl(IRON, [x, y + h + r * (o.steep || 1.8), z], [x, y + h + r * (o.steep || 1.8) + 0.5, z], 0.015, 0.015, { seg: 4 }); s.box(o.flag, x + 0.16, y + h + r * (o.steep || 1.8) + 0.4, z, 0.3, 0.16, 0.01); } }
  else for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.box(mix(col, "#ffffff", 0.08), x + Math.cos(a) * r * 0.9, y + h + 0.1, z + Math.sin(a) * r * 0.9, 0.22, 0.2, 0.22, { r: [0, -a, 0] }); }
  if (o.lit !== false) s.box(o.lit || LIT[1], x, y + h * 0.62, z + r - 0.02, 0.1, 0.26, 0.05, { glow: true });
}
// crenels along a wall's top
export function crenels(s, x0, x1, y, z, col, step = 0.34, w = 0.2, d = 0.22) { for (let x = x0 + step / 2; x < x1; x += step) s.box(col, x, y + 0.1, z, w, 0.2, d); }
// a stretch of stone wall, its stones picked out, crenels on top
export function wall(s, q, x0, x1, y0, y1, z, d, col, o = {}) {
  s.box(col, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, d);
  if (o.stones !== false) for (let i = 0; i < (x1 - x0) * (y1 - y0) * 3; i++) s.box(q() < 0.5 ? mix(col, "#ffffff", 0.1) : mix(col, "#14142e", 0.2), x0 + 0.15 + q() * (x1 - x0 - 0.3), y0 + 0.1 + q() * (y1 - y0 - 0.2), z + d / 2 + 0.01, 0.26 + q() * 0.14, 0.12, 0.03);
  if (o.crenels !== false) crenels(s, x0, x1, y1, z, mix(col, "#ffffff", 0.08));
}
// a baroque dome: an onion on a drum, a lantern on top and a cross or a star
export function onion(s, x, y, z, r, col, o = {}) {
  s.lathe(col, [[0.001, 0], [r, 0], [r * 1.12, r * 0.5], [r * 0.9, r * 1.1], [r * 0.4, r * 1.5], [r * 0.18, r * 1.9], [0.001, r * 2.1]], { p: [x, y, z], seg: o.seg || 16 });
  s.cyl(o.tip || GOLD, [x, y + r * 2.05, z], [x, y + r * 2.6, z], r * 0.06, r * 0.04, { seg: 6 }); dot(s, o.tip || GOLD, x, y + r * 2.4, z, r * 0.12);
  if (o.cross !== false) { s.box(o.tip || GOLD, x, y + r * 2.75, z, r * 0.05, r * 0.4, r * 0.05); s.box(o.tip || GOLD, x, y + r * 2.8, z, r * 0.24, r * 0.05, r * 0.05); }
}
// a mountain: a long round heap, its snow on top
export function mountain(s, x, z, rx, ry, col, snow = null) {
  s.ball(col, x, -0.2, z, [rx, ry, 4]);
  if (snow) s.ball(snow, x, ry * 0.72 - 0.2, z + 0.6, [rx * 0.42, ry * 0.3, 3.2]);
}
// rows of vines on a terrace: posts, leaves, grapes, wires
export function vineRow(s, q, x0, x1, y, z, o = {}) {
  for (let x = x0 + 0.2; x < x1; x += o.step || 0.9) {
    if (o.skip && o.skip(x)) continue;
    s.cyl("#6b4630", [x, y, z], [x, y + 0.78, z], 0.035, 0.03, { seg: 5 });
    for (let k = 0; k < 4; k++) s.add(chip, ["#3f8a4a", "#357a48", "#59a850", "#2f6f4a"][Math.floor(q() * 4)], { p: [x + (q() - 0.5) * 0.8, y + 0.42 + q() * 0.34, z + (q() - 0.5) * 0.16], s: [0.15, 0.11, 0.1], r: [q() * 3, q() * 3, 0] });
    if (o.grapes && q() < 0.6) for (let k = 0; k < 3; k++) s.add(chip, o.grapes, { p: [x + (k % 2) * 0.06 - 0.03, y + 0.34 - Math.floor(k / 2) * 0.07, z + 0.12], s: [0.05, 0.05, 0.05] });
  }
  for (const h of [0.5, 0.74]) s.box("#8a8fb8", (x0 + x1) / 2, y + h, z, x1 - x0, 0.012, 0.012);
}
// a dry-stone terrace wall from x0 to x1, its top at y1 and its foot at y0, at z
export function stoneWall(s, q, x0, x1, y0, y1, z, cols, k = 1) {
  s.box(mix(cols[0], "#1a1a2e", 0.35), (x0 + x1) / 2, (y0 + y1) / 2, z - 0.15, x1 - x0, y1 - y0, 0.3);
  for (let yy = y0 + 0.08 * k; yy < y1 - 0.02; yy += 0.16 * k) for (let x = x0 + q() * 0.1; x < x1; x += (0.3 + q() * 0.12) * k) s.box(cols[Math.floor(q() * cols.length)], x + 0.12 * k, yy, z, (0.26 + q() * 0.06) * k, 0.13 * k, 0.06);
}
// a town house front, plain or with a gable: the game's own house (toys-world.js) is lent by chunk()
export function gable(s, x, y, z, w, h, col) {
  const g = new T.BufferGeometry(), a = w / 2, b = 0.12, v = [[-a, 0, b], [a, 0, b], [0, h, b], [-a, 0, -b], [a, 0, -b], [0, h, -b]], f = [[0, 1, 2], [4, 3, 5], [0, 2, 5], [0, 5, 3], [2, 1, 4], [2, 4, 5]], P = [];
  for (const t of f) for (const i of t) P.push(...v[i]);
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  s.add(g, col, { p: [x, y, z] });
}

/* --------------------------------------------------------------- a hall keeps its weather outside -- */
// three tiles of the windows kept beside the camera, as the town's tiles are. panes: [x, y0, y1] of each window in a
// tile, z: just before the glass
const tiles3 = (cx, LEN) => Math.floor(cx / LEN) * LEN - LEN;
// rain outside: drops running down the panes, on the glass and not in the room
export function rainOnPanes(group, panes, z, per = 5) {
  const d = new Solid(); d.box("#ffffff", 0, 0, 0, 0.014, 0.16, 0.004, { glow: true }); d.box("#ffffff", 0, -0.09, 0, 0.026, 0.026, 0.004, { glow: true });
  const n = panes.length * per, m = new T.InstancedMesh(weld(d.glow), new T.MeshBasicMaterial({ color: "#a8c4f0", toneMapped: false, transparent: true, opacity: 0.75, depthWrite: false }), n * 3);
  m.frustumCulled = false; group.add(m);
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1);
  return (f, cx, LEN) => {
    const x0 = tiles3(cx, LEN);
    panes.forEach(([px, y0, y1, w = 0.62], i) => {
      for (let j = 0; j < per; j++) {
        const id = i * per + j, H = y1 - y0 - 0.2, v = 0.45 + hash(id + 5) * 0.8, y = y1 - 0.1 - ((f.t * v + hash(id + 9) * H) % H), x = px + (hash(id * 7 + 1) - 0.5) * w;
        for (let c = 0; c < 3; c++) { M.compose(P.set(x0 + c * LEN + x, y, z), Q, S); m.setMatrixAt(id * 3 + c, M); }
      }
    });
    m.instanceMatrix.needsUpdate = true;
  };
}
// snow outside: flakes drifting down past the windows, beyond the glass (they are drawn just behind it)
export function snowBeyond(group, panes, z, per = 7) {
  const d = new Solid(); d.add(new T.IcosahedronGeometry(0.035, 0), "#ffffff", { glow: true });
  const n = panes.length * per, m = new T.InstancedMesh(weld(d.glow), new T.MeshBasicMaterial({ color: "#e8f0ff", toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false }), n * 3);
  m.frustumCulled = false; group.add(m);
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1);
  return (f, cx, LEN) => {
    const x0 = tiles3(cx, LEN);
    panes.forEach(([px, y0, y1, w = 0.6], i) => {
      for (let j = 0; j < per; j++) {
        const id = i * per + j, H = y1 - y0 - 0.1, v = 0.22 + hash(id + 3) * 0.3, y = y1 - 0.05 - ((f.t * v + hash(id + 17) * H) % H), x = px + (hash(id * 5 + 2) - 0.5) * w + Math.sin(f.t * 0.9 + id) * 0.06;
        S.setScalar(0.7 + hash(id + 29) * 0.8);
        for (let c = 0; c < 3; c++) { M.compose(P.set(x0 + c * LEN + x, y, z), Q, S); m.setMatrixAt(id * 3 + c, M); }
      }
    });
    m.instanceMatrix.needsUpdate = true;
  };
}
