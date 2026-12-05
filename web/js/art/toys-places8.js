// LAMPLIT TOYS, map 6, the Prater and Schonbrunn, levels 76 to 83: the Lusthaus, the
// chestnut avenue, the Liliput railway, the ghost train, the Augarten's clipped alleys,
// the emperor's own station at Hietzing, the zoo, the obelisk on its tortoises. Each
// level stands on the ledges of the place it was played in before (config.js), so
// it plays as it did; what is round them is its own. Merged into toys-places.js.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";

export const GOLD = "#f2bd3f", LIT = ["#ffd27a", "#ffbf5e", "#ffe0a0"], OFF = "#12142e", CREAM = "#efe4cc", YELLOW = "#e6bf52";
// cheap rounds: a leafy crown, a small ball, a rock (a full ball costs as much as a hundred boxes)
const ICO = new T.IcosahedronGeometry(1, 1), BALL = new T.SphereGeometry(1, 12, 9), DODE = new T.DodecahedronGeometry(1, 0);
const sc = (r) => (Array.isArray(r) ? r : [r, r, r]);
export const crown = (s, col, x, y, z, r, o = {}) => s.add(ICO, col, { p: [x, y, z], s: sc(r), ...o });
export const orb = (s, col, x, y, z, r, o = {}) => s.add(BALL, col, { p: [x, y, z], s: sc(r), ...o });
export const rock = (s, col, x, y, z, r, o = {}) => s.add(DODE, col, { p: [x, y, z], s: sc(r), ...o });
// an n-sided storey or roof, and where its faces are (t: the way a face looks)
export const sided = (s, col, x, y0, y1, z, r0, r1 = r0, n = 8) => s.add(new T.CylinderGeometry(r1, r0, y1 - y0, n, 1), col, { p: [x, (y0 + y1) / 2, z] });
export const facesOf = (n, r) => Array.from({ length: n }, (_, k) => { const t = ((k + 0.5) * TAU) / n, a = r * Math.cos(PI / n); return { t, x: a * Math.sin(t), z: a * Math.cos(t) }; });
// a window: frame, pane (lit or not), the bar across
export const pane = (s, x, y, z, w, h, lit, o = {}) => {
  s.box(o.frame || "#f4ead8", x, y, z, w + 0.1, h + 0.1, 0.05, { r: o.r });
  const t = o.r ? o.r[1] : 0;
  s.box(lit ? o.light || LIT[Math.floor(Math.abs(x * 7.3 + y * 3.1)) % 3] : OFF, x + Math.sin(t) * 0.025, y, z + Math.cos(t) * 0.025, w, h, 0.05, { r: o.r, glow: lit });
};
// a small lamp on a post, for far off (the street's own costs a full ball)
export const lampLite = (s, x, z, h = 1.5, post = "#2c3468") => {
  s.cyl(post, [x, 0, z], [x, h, z], 0.04, 0.03, { seg: 6 });
  s.box("#fff0b8", x, h + 0.12, z, 0.16, 0.22, 0.16, { glow: true });
  s.add(new T.ConeGeometry(0.15, 0.14, 4), post, { p: [x, h + 0.3, z], r: [0, PI / 4, 0] });
};
// a park tree: a trunk and a round crown in three
export const parkTree = (s, q, x, z, h, col, snow = false) => {
  s.cyl("#4a2f2a", [x, 0, z], [x, h * 0.45, z], 0.1 * h * 0.3 + 0.06, 0.07, { seg: 7 });
  for (let k = 0; k < 3; k++) crown(s, mix(col, "#ffffff", k * 0.05), x + (k - 1) * 0.3 * h * 0.18, h * (0.62 + (k % 2) * 0.12), z + (k - 1) * 0.1, [h * 0.24, h * 0.22, h * 0.22]);
  if (snow) crown(s, "#eef4ff", x, h * 0.8, z + 0.05, [h * 0.2, h * 0.07, h * 0.16]);
};
// a clipped wall of trees (the Augarten's lindens, a hedge)
export const clipped = (s, q, x0, x1, z, h, d, cols) => {
  s.box(cols[0], (x0 + x1) / 2, h / 2, z, x1 - x0, h, d);
  s.box(cols[1], (x0 + x1) / 2, h - 0.04, z, x1 - x0 + 0.06, 0.1, d + 0.06);
  for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.3 + q() * 0.3) crown(s, cols[(Math.floor(q() * 3) % 2) + 1], x, 0.25 + q() * (h - 0.5), z + d / 2, [0.12, 0.12, 0.05]);
};
export const urn = (s, x, y, z, k = 1, col = "#e8e4dc", band) => {
  s.lathe(col, [[0.001, 0], [0.12, 0], [0.07, 0.08], [0.16, 0.26], [0.11, 0.42], [0.14, 0.46], [0.001, 0.48]].map(([a, b]) => [a * k, b * k]), { p: [x, y, z], seg: 10 });
  if (band) s.cyl(band, [x, y + 0.2 * k, z], [x, y + 0.3 * k, z], 0.162 * k, 0.15 * k, { seg: 10 });
};
// a little stone figure on a plinth
export const figure = (s, x, y, z, k = 1, col = "#e2ddd0", arm = 0) => {
  s.box(mix(col, "#2a2a44", 0.25), x, y + 0.3 * k, z, 0.5 * k, 0.6 * k, 0.44 * k);
  s.lathe(col, [[0.001, 0], [0.2, 0], [0.15, 0.3], [0.11, 0.52], [0.16, 0.66], [0.06, 0.78], [0.001, 0.8]].map(([a, b]) => [a * k, b * k]), { p: [x, y + 0.6 * k, z], seg: 10 });
  orb(s, col, x, y + 1.52 * k, z, 0.12 * k);
  if (arm) s.cyl(col, [x + 0.12 * k, y + 1.25 * k, z], [x + 0.3 * k * arm, y + 1.62 * k, z + 0.04], 0.04 * k, 0.035 * k, { seg: 6 });
};
// a balustrade: rail, balusters, plinth
export const balustrade = (s, a, b, y, z, col, h = 0.34, step = 0.17) => {
  s.box(col, (a + b) / 2, y + 0.03, z, b - a, 0.06, 0.16);
  for (let x = a + step / 2; x < b; x += step) s.cyl(mix(col, "#ffffff", 0.08), [x, y + 0.06, z], [x, y + h, z], 0.035, 0.05, { seg: 6 });
  s.box(col, (a + b) / 2, y + h + 0.03, z, b - a + 0.04, 0.07, 0.2);
};
// rails and their sleepers
export const track = (s, x0, x1, y, z, col = "#8a8fb8") => {
  for (let x = x0 + 0.15; x < x1; x += 0.42) s.box("#4a3428", x, y, z, 0.14, 0.05, 0.62);
  for (const d of [-0.2, 0.2]) s.box(col, (x0 + x1) / 2, y + 0.05, z + d, x1 - x0, 0.05, 0.045);
};
const darkOf = (col, f, base) => { const want = f.weather === "dark" ? "#5a5e88" : base; if (col.userData !== want) { col.copy(new T.Color(want)); col.userData = want; } };
// a thing made at its own origin and set down in the town, turned and as large as wanted
export function put(s, make, x, y, z, k = 1, ry = 0) {
  const g = new Solid(); make(g);
  const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(k, k, k));
  for (const o of g.l) s.l.push({ ...o, m: m.clone().multiply(o.m) });
  for (const o of g.glow) s.glow.push({ ...o, m: m.clone().multiply(o.m) });
}
// a group made of one Solid, lit as the town is, with its outline and its own lights
export function toyGroup(m, tint = "#8e90b8", ink = "#05061a") {
  const g = new T.Group(), geo = weld(m.l), mat = toon({ color: tint });
  g.add(new T.Mesh(geo, mat), new T.Mesh(geo, outline(ink, 0.028)));
  if (m.glow.length) g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
  g.userData.mat = mat; g.userData.tint = tint;
  return g;
}
// the toys that move keep step with the town: dim in a power cut
export const keepTint = (g, f) => darkOf(g.userData.mat.color, f, g.userData.tint);
// one of a moving thing, kept beside the camera, as each tile of the town is
export const nearTile = (cx, LEN, x) => Math.floor((cx - 4) / LEN + 0.5) * LEN + x;

export const PLACES8 = {
  /* ------------------------------------------------------------- 76: the Lusthaus */
  // the far end of the Prater, where the avenue stops: an eight-sided pavilion of two storeys, a meadow, the woods
  lusthaus: {
    fog: "#20305e", ground: "#9a9a96", sky: [[0, "#060c28"], [0.45, "#14225a"], [0.8, "#2e4686"], [1, "#5e6ea6"]], halo: "#ffe2a4", ledge: ["#b8ae98", "#cfc6b0", "#ece4d0"], bare: true, city: false, near: "#2a4a40",
    build(s, pl, q, { L, under, tree }) {
      // the woods behind, and the meadow before them
      s.box("#24463a", L / 2, 0.01, -9.5, L, 0.03, 5);
      for (let x = 0.3; x < L; x += 1.5 + q() * 0.9) tree(s, q, x, -12.5 - q() * 4, 4.6 + q() * 2.6, ["#1f4e44", "#24584a", "#1c4640"][Math.floor(q() * 3)]);
      for (let x = 1.2; x < L; x += 3.4 + q() * 1.6) parkTree(s, q, x, -10.2 - q() * 1.2, 4.2 + q() * 1.4, "#2a5a46");
      // the Lusthaus: a stone plinth, the ground storey with its tall windows, a cornice, the upper storey, the roof, the lantern
      const X = 0, Z = 0;
      put(s, (g) => {
        sided(g, "#9a927e", X, 0, 0.34, Z, 2.55, 2.45);
        sided(g, CREAM, X, 0.34, 2.5, Z, 2.1);
        sided(g, "#d9ccb0", X, 2.5, 2.72, Z, 2.32, 2.32);
        sided(g, "#e6dac0", X, 2.72, 4.3, Z, 1.8);
        sided(g, "#d9ccb0", X, 4.3, 4.46, Z, 1.98, 1.98);
        g.lathe("#4c6670", [[1.98, 0], [1.66, 0.46], [1.0, 0.92], [0.42, 1.2], [0.001, 1.24]], { p: [X, 4.46, Z], seg: 8 });
        sided(g, CREAM, X, 5.6, 6.1, Z, 0.32);
        g.add(new T.ConeGeometry(0.4, 0.4, 8), "#4c6670", { p: [X, 6.3, Z] });
        orb(g, GOLD, X, 6.62, Z, 0.11);
        for (const f of facesOf(8, 2.1)) {
          if (Math.cos(f.t) < -0.15) continue;
          const r = [0, f.t, 0], ox = X + f.x * 1.005, oz = Z + f.z * 1.005;
          pane(g, ox, 1.36, oz, 0.62, 1.4, q() < 0.75, { r, frame: "#fbf4e2" });
          g.box("#fbf4e2", ox, 2.18, oz, 0.82, 0.12, 0.08, { r });
          const u = 1.8 / 2.1, ux = X + f.x * u * 1.005, uz = Z + f.z * u * 1.005;
          pane(g, ux, 3.5, uz, 0.5, 0.9, q() < 0.5, { r, frame: "#fbf4e2" });
        }
        // the balcony round the upper storey, its railing in iron
        g.add(new T.TorusGeometry(2.24, 0.03, 4, 8), "#2c3048", { p: [X, 3.08, Z], r: [PI / 2, 0, PI / 8] });
        for (const f of facesOf(16, 2.26)) if (Math.cos(f.t) > -0.3) g.cyl("#2c3048", [X + f.x, 2.72, Z + f.z], [X + f.x, 3.08, Z + f.z], 0.015, 0.015, { seg: 4 });
        // the steps up to its door, two urns beside them
        for (let i = 0; i < 3; i++) g.box("#b8ae98", X, 0.06 + i * 0.1, Z + 2.2 + (2 - i) * 0.22, 1.4 - i * 0.12, 0.12, 0.44);
        for (const d of [-0.95, 0.95]) urn(g, X + d, 0.34, Z + 2.35, 1.1);
      }, 4.4, 0, -8.6, 0.8);
      // the riders' path along the front: a white rail on posts where nobody stands on a terrace
      for (let x = 0.4; x < L; x += 1.1) if (!under(x, 0.2)) { s.box("#e8e2d4", x, 0.36, -5.9, 0.08, 0.72, 0.08); s.box("#e8e2d4", x + 0.55, 0.6, -5.9, 1.1, 0.06, 0.05); s.box("#e8e2d4", x + 0.55, 0.32, -5.9, 1.1, 0.05, 0.05); }
      // a bench under the old oak, white park benches along the path
      for (const x of [1.3, 15.9, 25.2]) { s.box("#3f6a4a", x, 0.36, -4.4, 1.0, 0.06, 0.32); s.box("#3f6a4a", x, 0.6, -4.56, 1.0, 0.28, 0.05); for (const d of [-0.4, 0.4]) s.box("#2c3048", x + d, 0.18, -4.4, 0.06, 0.36, 0.3); }
      // a little round temple of the woods further on, its dome green
      const RX = 20.6, RZ = -8.6;
      sided(s, "#a49c88", RX, 0, 0.24, RZ, 1.3, 1.3, 12);
      for (const f of facesOf(6, 1.05)) s.cyl("#ece4d0", [RX + f.x, 0.24, RZ + f.z], [RX + f.x, 2.2, RZ + f.z], 0.09, 0.08, { seg: 8 });
      sided(s, "#ddd4be", RX, 2.2, 2.4, RZ, 1.2, 1.2, 12);
      s.lathe("#4f8a7a", [[1.15, 0], [0.9, 0.5], [0.4, 0.8], [0.001, 0.86]], { p: [RX, 2.4, RZ], seg: 12 });
      // rain on the gravel
      for (let k = 0; k < 18; k++) pl.box("#5e6a8e", q() * L, 0.006, -2.4 + q() * 5, 0.5 + q() * 0.7, 0.006, 0.2 + q() * 0.2);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, block, C } = B;
      if (l.h === 1) { block(a, b, 0, y - 0.04); for (let x = a + 0.7; x < b - 0.4; x += 1.4) urn(s, x, y, zf - 0.16, 0.9); slab(a - 0.04, b + 0.04, y, C[2], 0.1); }
      else { s.box(C[1], (a + b) / 2, (y0 + y) / 2, zb + 0.12, b - a, y - y0, 0.2); for (let x = a + 0.15; x <= b; x += (b - a - 0.3) / 3) s.cyl(C[2], [x, y0, zf - 0.14], [x, y, zf - 0.14], 0.08, 0.07, { seg: 8 }); slab(a - 0.04, b + 0.04, y, C[2], 0.1); balustrade(s, a, b, y, zb + 0.14, C[1], 0.3, 0.2); }
    },
  },

  /* ------------------------------------------------------- 77: the chestnut avenue */
  // the Prater's main avenue, straight as a rule for miles, its chestnuts in snow and its lamps in a line to the end
  chestnuts: {
    fog: "#2c3a72", ground: "#b8bfd6", sky: [[0, "#080e30"], [0.45, "#1a2664"], [0.8, "#3e529a"], [1, "#7a8cc4"]], halo: "#ffd9a0", ledge: ["#3f5a4a", "#4f6e5a", "#e4dccb"], bare: true, city: false, near: "#3a5068",
    build(s, pl, q, { L, under }) {
      const CH = ["#24503c", "#2c5e44", "#1e4636"];
      // the avenue itself, running away from the street to the end of the world, its lamps on both sides
      const AX = 8.4;
      s.box("#c4c4cc", AX, 0.012, -22, 2.4, 0.02, 33);
      for (let i = 0; i < 12; i++) {
        const z = -6.4 - i * 2.6, h = 4.6 - i * 0.04;
        for (const d of [-1, 1]) {
          const x = AX + d * (1.75 + i * 0.02);
          s.cyl("#4a2f2a", [x, 0, z], [x, h * 0.4, z], 0.12, 0.09, { seg: 7 });
          crown(s, CH[i % 3], x, h * 0.62, z, [1.05, 1.15, 1.0]);
          crown(s, CH[(i + 1) % 3], x + d * 0.3, h * 0.78, z - 0.3, [0.8, 0.8, 0.8]);
          crown(s, "#eef4ff", x, h * 0.88, z, [0.8, 0.22, 0.7]);
          if (i % 2 === 0) lampLite(s, AX + d * 1.05, z + 1.3, 1.45);
        }
      }
      // the avenue's lamps at its very end, small as stars, and a moon over them
      for (let i = 0; i < 8; i++) for (const d of [-1, 1]) s.box("#fff0b8", AX + d * 0.85, 1.4, -38 - i * 1.6, 0.1, 0.12, 0.1, { glow: true });
      // chestnuts along the street's back, in rows, snow on every crown
      for (let x = 0.6; x < L; x += 2.3) {
        if (Math.abs(x - AX) < 2.4) continue;
        s.cyl("#4a2f2a", [x, 0, -6.6], [x, 1.9, -6.6], 0.13, 0.1, { seg: 7 });
        crown(s, CH[Math.floor(q() * 3)], x, 2.9, -6.6, [1.15, 1.1, 0.9]);
        crown(s, CH[Math.floor(q() * 3)], x + 0.5, 3.4, -6.9, [0.8, 0.8, 0.7]);
        crown(s, "#eef4ff", x + 0.1, 3.75, -6.6, [0.85, 0.24, 0.6]);
        crown(s, CH[Math.floor(q() * 3)], x + 1.1, 2.6, -9.4, [1.0, 1.0, 0.8]);
      }
      // the chestnut roaster's stove between the terraces: an iron drum, its grate aglow, a chimney, a tin hut
      const RX = 15.9, RZ = -4.4;
      s.box("#5a3a30", RX, 0.95, RZ - 0.45, 1.3, 1.9, 0.3); s.box("#7a2a2a", RX, 2.0, RZ - 0.25, 1.6, 0.12, 0.9, { r: [0.12, 0, 0] });
      s.cyl("#2a2638", [RX - 0.2, 0, RZ], [RX - 0.2, 0.8, RZ], 0.32, 0.32, { seg: 10 });
      s.box("#ff8a3a", RX - 0.2, 0.62, RZ + 0.3, 0.36, 0.2, 0.04, { glow: true });
      s.cyl("#ffb050", [RX - 0.2, 0.8, RZ], [RX - 0.2, 0.84, RZ], 0.3, 0.3, { seg: 10, glow: true });
      s.cyl("#2a2638", [RX - 0.36, 0.8, RZ - 0.1], [RX - 0.36, 2.4, RZ - 0.1], 0.06, 0.06, { seg: 6 });
      for (let k = 0; k < 7; k++) orb(s, "#6a3a24", RX + 0.2 + (k % 3) * 0.12, 0.84 + Math.floor(k / 3) * 0.06, RZ + 0.1 + (k % 2) * 0.08, 0.05);
      s.box("#c8a26a", RX + 0.35, 0.42, RZ, 0.5, 0.84, 0.42);
      // a sign on a post: "heisse Maroni", in pictures
      s.cyl("#5a3a30", [RX + 0.75, 0, RZ + 0.2], [RX + 0.75, 1.5, RZ + 0.2], 0.03);
      s.box("#f4ead8", RX + 0.75, 1.55, RZ + 0.22, 0.5, 0.32, 0.04);
      for (const d of [-0.12, 0, 0.12]) orb(s, "#6a3a24", RX + 0.75 + d, 1.55, RZ + 0.26, 0.05);
      // footprints in the snow
      for (let k = 0; k < 22; k++) pl.box("#9aa6c8", q() * L, 0.007, -2.4 + q() * 5, 0.09, 0.006, 0.16, { r: [0, q() * 0.6, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // green park benches stacked, the riding track's rail above
      for (let x = a + 0.12; x <= b; x += (b - a - 0.24) / Math.max(2, Math.round((b - a) / 1.3))) for (const z of [zb + 0.1, zf - 0.1]) s.cyl("#2c3048", [x, y0, z], [x, y, z], 0.045, 0.045, { seg: 6 });
      s.box(mix(C[0], "#14182e", 0.4), (a + b) / 2, (y0 + y) / 2, zb + 0.06, b - a, y - y0, 0.08);
      for (let yy = y0 + 0.2; yy < y - 0.1; yy += 0.16) s.box(C[1], (a + b) / 2, yy, zf - 0.04, b - a, 0.07, 0.05);
      slab(a - 0.04, b + 0.04, y, C[2], 0.1);
      for (let x = a + 0.08; x < b; x += 0.18) s.box(C[0], x, y + 0.02, zf + 0.02, 0.12, 0.03, 0.04);
    },
  },

  /* --------------------------------------------------------- 78: the Liliput railway */
  // a steam train for children, through the Prater woods on its little line, a station of its own
  liliput: {
    fog: "#281c4e", ground: "#8c7c86", sky: [[0, "#070624"], [0.45, "#1a1250"], [0.8, "#41287a"], [1, "#7a4a8a"]], halo: "#ffcf86", ledge: ["#7a4a3a", "#8e5a46", "#e0c890"], bare: true, city: false, near: "#3a2c50",
    build(s, pl, q, { L, under, tree }) {
      // the woods the line runs through
      for (let x = 0.2; x < L; x += 1.3 + q() * 1.0) tree(s, q, x, -10.5 - q() * 5, 3.8 + q() * 2.6, ["#1e4a44", "#23544a", "#1a403e"][Math.floor(q() * 3)]);
      for (let x = 2.0; x < L; x += 4.2 + q() * 2) parkTree(s, q, x, -9.4, 3.6 + q() * 1.2, "#2a5446");
      // the embankment and the line, the whole length
      s.box("#4a3a40", L / 2, 0.22, -7.0, L, 0.44, 1.5);
      track(s, 0, L, 0.46, -7.0);
      // the station: a platform, a canopy on posts, a board with a train on it, a bell
      const SX = 9.8;
      s.box("#9a8a7a", SX, 0.34, -6.1, 3.0, 0.68, 0.6);
      for (const d of [-1.3, 0, 1.3]) s.cyl("#2f5a4a", [SX + d, 0.68, -6.0], [SX + d, 2.3, -6.0], 0.05, 0.05, { seg: 6 });
      s.box("#c8415a", SX, 2.36, -6.15, 3.2, 0.1, 0.9, { r: [-0.18, 0, 0] });
      for (let i = 0; i < 9; i++) s.box(i % 2 ? "#f4e6d2" : "#c8415a", SX - 1.5 + i * 0.375, 2.2, -5.66, 0.375, 0.2, 0.04);
      s.box("#2f5a4a", SX, 2.85, -6.05, 1.5, 0.5, 0.06); s.box("#f4ead8", SX, 2.85, -6.0, 1.34, 0.36, 0.04);
      for (const [d, c] of [[-0.36, "#3a3a4a"], [0, "#c8415a"], [0.3, "#3a7fae"]]) s.box(c, SX + d, 2.85, -5.97, 0.24, 0.16, 0.02);
      s.cyl(GOLD, [SX + 1.1, 1.8, -5.9], [SX + 1.1, 2.0, -5.9], 0.07, 0.12, { seg: 8 });
      // a water tower for the engine, and a signal at the end of the platform
      const WX = 1.0;
      for (const [dx, dz] of [[-0.45, -0.4], [0.45, -0.4], [-0.45, 0.4], [0.45, 0.4]]) s.cyl("#5a3a2a", [WX + dx, 0, -8.3 + dz], [WX + dx * 0.7, 2.2, -8.3 + dz * 0.7], 0.06, 0.05, { seg: 6 });
      s.cyl("#6a4a3a", [WX, 2.2, -8.3], [WX, 3.3, -8.3], 0.62, 0.62, { seg: 12 });
      for (const h of [2.4, 2.8, 3.2]) s.cyl("#2c3048", [WX, h, -8.3], [WX, h + 0.05, -8.3], 0.64, 0.64, { seg: 12 });
      s.add(new T.ConeGeometry(0.72, 0.5, 12), "#7a2a2a", { p: [WX, 3.55, -8.3] });
      s.cyl("#2c3048", [WX + 0.5, 2.6, -8.0], [WX + 0.9, 1.6, -7.4], 0.04, 0.04, { seg: 5 });
      const GX = 13.0;
      s.cyl("#2c3048", [GX, 0.46, -7.9], [GX, 2.6, -7.9], 0.05, 0.05, { seg: 6 });
      s.box("#c8415a", GX + 0.28, 2.4, -7.9, 0.56, 0.1, 0.06, { r: [0, 0, 0.5] });
      orb(s, "#5aff8a", GX, 2.0, -7.78, 0.08, { glow: true }); orb(s, "#3a2020", GX, 1.8, -7.78, 0.08);
      // a tunnel mouth where the line goes into the hill
      const TX = 22.6;
      rock(s, "#3a4450", TX, 0.6, -8.0, [2.2, 2.0, 1.4]); rock(s, "#2e3844", TX + 1.6, 0.3, -8.6, [1.6, 1.6, 1.2]);
      s.box("#141428", TX - 1.0, 0.9, -6.9, 1.1, 1.0, 0.1); s.add(new T.CircleGeometry(0.55, 14, 0, PI), "#141428", { p: [TX - 1.0, 1.4, -6.84] });
      s.add(new T.TorusGeometry(0.62, 0.1, 5, 12, PI), "#8a7a6a", { p: [TX - 1.0, 1.4, -6.82] });
      // strings of bulbs between the trees, for the fireworks night
      for (let k = 0; k < 5; k++) { const a = 0.4 + k * 5.3, b = a + 4.6; for (let i = 1; i < 10; i++) { const u = i / 10, x = a + (b - a) * u; orb(s, ["#ffcf7a", "#ff8fb1", "#8fe3ff"][i % 3], x, 3.4 - Math.sin(u * PI) * 0.5, -6.8, 0.06, { glow: true }); } }
      for (let k = 0; k < 20; k++) pl.box("#6a5a6a", q() * L, 0.006, -2.4 + q() * 5, 0.3 + q() * 0.3, 0.006, 0.1, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the station's platforms and its footbridge, planks on posts, a white rail
      for (let x = a + 0.12; x <= b; x += (b - a - 0.24) / Math.max(2, Math.round((b - a) / 1.4))) for (const z of [zb + 0.1, zf - 0.1]) s.cyl(C[0], [x, y0, z], [x, y, z], 0.06, 0.06, { seg: 6 });
      for (let x = a; x < b - 0.05; x += 0.3) s.box(Math.round((x - a) / 0.3) % 2 ? C[1] : C[0], x + 0.15, y - 0.05, (zf + zb) / 2, 0.28, 0.1, zd + 0.06);
      slab(a - 0.04, b + 0.04, y, C[2], 0.05);
      if (l.h === 2) { for (let x = a + 0.1; x < b; x += 0.4) s.cyl("#f4ead8", [x, y, zb + 0.08], [x, y + 0.36, zb + 0.08], 0.022, 0.022, { seg: 4 }); s.box("#f4ead8", (a + b) / 2, y + 0.38, zb + 0.08, b - a, 0.05, 0.06); }
      else for (let x = a + 0.5; x < b - 0.3; x += 1.2) s.box(["#c8415a", "#3a7fae", "#e0a83a"][Math.floor(q() * 3)], x, 0.36, B.mid + 0.3, 0.42, 0.42, 0.42);
    },
    live(group) {
      // the train: an engine with its funnel and cab, three open carriages, lamps lit
      const m = new Solid(), R = "#c8415a", G = "#2f6a4a";
      m.cyl("#2a2638", [-0.9, 0.62, 0], [0.4, 0.62, 0], 0.3, 0.3, { seg: 12 });
      m.cyl(G, [-0.86, 0.62, 0], [-0.86, 0.62, 0], 0.32, 0.32);
      m.box(G, 0.62, 0.78, 0, 0.6, 0.72, 0.62); m.box("#2a2638", 0.62, 1.2, 0, 0.74, 0.08, 0.72);
      m.box("#ffcf7a", 0.62, 0.86, 0.32, 0.26, 0.24, 0.02, { glow: true });
      m.cyl("#2a2638", [-0.55, 0.9, 0], [-0.55, 1.45, 0], 0.08, 0.13, { seg: 8 }); m.cyl(GOLD, [-0.1, 0.9, 0], [-0.1, 1.06, 0], 0.09, 0.09, { seg: 8 });
      m.box(R, -0.2, 0.3, 0, 1.6, 0.14, 0.56);
      for (const x of [-0.7, -0.15, 0.5]) for (const z of [-0.3, 0.3]) { m.cyl(R, [x, 0.22, z], [x, 0.22, z + 0.04 * Math.sign(z)], 0.2, 0.2, { seg: 10 }); m.cyl(GOLD, [x, 0.22, z * 1.15], [x, 0.22, z * 1.2], 0.05, 0.05, { seg: 6 }); }
      m.box("#ffe0a0", -1.15, 0.62, 0, 0.04, 0.16, 0.16, { glow: true });
      for (let c = 0; c < 3; c++) {
        const x = 1.6 + c * 1.25, col = [R, "#3a7fae", "#e0a83a"][c];
        m.box(col, x, 0.5, 0, 1.1, 0.36, 0.6); m.box("#f4ead8", x, 0.7, 0, 1.14, 0.05, 0.64);
        for (const d of [-0.4, 0.4]) m.cyl("#2c3048", [x + d, 0.72, 0.26], [x + d, 1.18, 0.26], 0.02, 0.02, { seg: 4 });
        m.box(col, x, 1.2, 0, 1.16, 0.06, 0.7);
        for (const d of [-0.32, 0.32]) for (const z of [-0.3, 0.3]) m.cyl("#2c3048", [x + d, 0.2, z], [x + d, 0.2, z + 0.03 * Math.sign(z)], 0.14, 0.14, { seg: 8 });
        m.box("#ffcf7a", x, 1.05, 0.3, 0.6, 0.06, 0.02, { glow: true });
      }
      const g = toyGroup(m, "#9a9cc4");
      g.position.set(0, 0.5, -7.0);
      group.add(g);
      return (f, cx) => {
        keepTint(g, f);
        const W = 40, x = ((f.t * 0.9 + 8) % W) - W / 2;
        g.position.x = Math.round((cx - x) / W) * W + x;
        g.position.y = 0.5 + Math.abs(Math.sin(f.t * 9)) * 0.012;
      };
    },
  },

  /* ------------------------------------------------------- 79: the Prater ghost train */
  // an old ghost train among the rides: a painted skull for a door, crooked towers, skeletons that spring out of the roof
  ghosttrain: {
    fog: "#2a1c48", ground: "#7e6a80", sky: [[0, "#08051e"], [0.45, "#1c1044"], [0.8, "#3e2066"], [1, "#6a3a7a"]], halo: "#c8ffb0", ledge: ["#3a2a4a", "#4c3660", "#9a7ac8"],
    build(s, pl, q, { L, under, house }) {
      const PUR = "#5a3c78", DK = "#3a2852";
      // the fair beyond: booths and the roofs of other rides
      for (let x = 0.4; x < L; x += 2.6 + q() * 1.2) house(s, q, x + 1, -11.5 - q() * 2, 2.2, 1.6 + q() * 1.4, 1.4, mix(["#6a3a5a", "#3a4a7a", "#7a5a3a"][Math.floor(q() * 3)], "#10102e", 0.4), { lit: 0.5, roof: "#2a1a3a", plain: true });
      // the ghost train's front: a long dark house, two crooked towers, a skull over the doors
      const X = 11.0, Z = -7.0, W = 7.6;
      s.box(PUR, X, 1.7, Z, W, 3.4, 1.2);
      s.box(DK, X, 3.46, Z + 0.1, W + 0.3, 0.16, 1.4);
      for (let x = X - W / 2 + 0.2; x < X + W / 2; x += 0.4) s.box(mix(PUR, "#000000", 0.2), x, 3.62, Z + 0.62, 0.22, 0.26, 0.06, { r: [0, 0, (Math.floor(x * 3) % 2 ? 0.2 : -0.2)] });
      for (const [d, lean, h] of [[-1, -0.06, 5.6], [1, 0.08, 5.0]]) {
        const tx = X + d * (W / 2 - 0.4);
        s.box("#6a4688", tx, h / 2, Z + 0.2, 1.2, h, 1.2, { r: [0, 0, lean] });
        s.add(new T.ConeGeometry(0.95, 1.6, 4), "#2a6a3a", { p: [tx - lean * h, h + 0.7, Z + 0.2], r: [0, PI / 4, lean] });
        pane(s, tx - lean * h * 0.7, h * 0.72, Z + 0.82, 0.34, 0.5, true, { light: "#9aff8a", frame: "#2a1a30" });
        pane(s, tx - lean * h * 0.4, h * 0.45, Z + 0.82, 0.3, 0.4, false, { frame: "#2a1a30" });
      }
      // the skull: a pale dome, its eyes alight in green, its teeth the lintel of the doors
      const SY = 2.5;
      s.add(new T.SphereGeometry(1, 16, 12), "#e8e2cc", { p: [X, SY, Z + 0.62], s: [1.5, 1.25, 0.45] });
      for (const d of [-0.52, 0.52]) { orb(s, "#140a18", X + d, SY + 0.05, Z + 1.02, [0.34, 0.38, 0.06]); orb(s, "#7aff6a", X + d, SY + 0.05, Z + 1.06, [0.12, 0.12, 0.03], { glow: true }); }
      s.add(new T.ConeGeometry(0.16, 0.28, 3), "#140a18", { p: [X, SY - 0.42, Z + 1.04], r: [0, 0, PI] });
      for (let i = -3; i <= 3; i++) s.box("#f4ecd4", X + i * 0.2, SY - 0.86, Z + 0.98, 0.17, 0.28, 0.08);
      // the doors, flapping a little, and the rails that run in under them
      s.box("#140a18", X, 0.7, Z + 0.62, 1.6, 1.4, 0.05);
      for (const d of [-0.4, 0.4]) { s.box("#8a2a3a", X + d, 0.7, Z + 0.72, 0.76, 1.3, 0.06, { r: [0, d * 0.4, 0] }); s.box(GOLD, X + d, 0.7, Z + 0.78, 0.5, 0.06, 0.02, { r: [0, d * 0.4, 0] }); }
      track(s, X - 4.6, X + 4.6, 0.02, Z + 1.55, "#9a8ab8");
      // a car at the door, waiting: green, with a bat on its front
      s.box("#2f8a5a", X - 2.6, 0.4, Z + 1.55, 0.9, 0.5, 0.6); s.box("#1f5a3a", X - 2.25, 0.8, Z + 1.55, 0.2, 0.36, 0.6);
      s.add(new T.ConeGeometry(0.2, 0.36, 3), "#22162e", { p: [X - 3.08, 0.6, Z + 1.55], r: [0, 0, PI / 2] });
      // bulbs round the front, green and orange
      for (let x = X - W / 2 + 0.2; x < X + W / 2; x += 0.34) orb(s, Math.round(x * 3) % 2 ? "#ffb040" : "#8aff6a", x, 3.36, Z + 0.64, 0.055, { glow: true });
      for (let y = 0.3; y < 3.2; y += 0.38) for (const d of [-1, 1]) orb(s, "#ffb040", X + d * (W / 2 - 1.08), y, Z + 0.64, 0.05, { glow: true });
      // painted ghosts on the boards either side
      for (const d of [-2.4, 2.4]) { s.box("#e8e2f4", X + d, 1.9, Z + 0.62, 0.7, 0.9, 0.04); s.add(new T.CircleGeometry(0.35, 12, 0, PI), "#e8e2f4", { p: [X + d, 2.35, Z + 0.63] }); for (const e of [-0.13, 0.13]) s.box("#140a18", X + d + e, 2.2, Z + 0.66, 0.08, 0.14, 0.02); s.box("#140a18", X + d, 1.86, Z + 0.66, 0.16, 0.2, 0.02); }
      // a ticket booth with its striped roof, and a fence of the fair
      const BX = 23.6;
      s.box("#6a3a5a", BX, 0.8, -5.9, 1.1, 1.6, 0.9); s.box("#ffcf7a", BX, 1.0, -5.43, 0.6, 0.4, 0.03, { glow: true });
      s.add(new T.ConeGeometry(0.9, 0.7, 8), "#c8415a", { p: [BX, 1.95, -5.9] }); orb(s, GOLD, BX, 2.35, -5.9, 0.08);
      for (let x = 0.3; x < L; x += 0.5) if (!under(x, 0.1) && Math.abs(x - X) > W / 2 + 0.4 && Math.abs(x - BX) > 0.8) s.box(Math.round(x * 2) % 2 ? "#4a3060" : "#2a1a3a", x, 0.4, -5.7, 0.1, 0.8, 0.06);
      for (let k = 0; k < 24; k++) pl.box(["#5a4a5e", "#6a5a70"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.006, 0.08, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the ride's painted balconies: dark boards, a rail of bulbs
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.05, b - a, y - y0, zd - 0.1);
      for (let x = a + 0.3; x < b - 0.2; x += 0.6) s.box(Math.round(x * 2) % 2 ? C[1] : "#2a1a3a", x, (y0 + y) / 2, zf - 0.06, 0.3, (y - y0) * 0.8, 0.04);
      slab(a - 0.05, b + 0.05, y, C[2], 0.08);
      for (let x = a + 0.15; x < b; x += 0.32) orb(s, (Math.round(x * 3) % 2) ? "#ffb040" : "#8aff6a", x, y - 0.12, zf + 0.04, 0.045, { glow: true });
    },
    live(group) {
      // three skeletons on springs, popping out of the roof and back
      const X = 11.0, Z = -6.6, out = [];
      for (const [i, dx] of [[0, -2.2], [1, 0.2], [2, 2.4]]) {
        const sp = new Solid(), sk = new Solid(), W_ = "#ece6d4";
        for (let k = 0; k < 8; k++) sp.cyl("#c0c4d8", [(k % 2 ? 0.1 : -0.1), k * 0.1, 0], [(k % 2 ? -0.1 : 0.1), (k + 1) * 0.1, 0], 0.018, 0.018, { seg: 4 });
        orb(sk, W_, 0, 0.62, 0, [0.2, 0.22, 0.18]);
        for (const d of [-0.07, 0.07]) orb(sk, "#140a18", d, 0.64, 0.15, 0.045);
        for (let r = 0; r < 4; r++) sk.box(W_, 0, 0.32 - r * 0.07, 0, 0.3 - r * 0.03, 0.035, 0.14);
        sk.cyl(W_, [0, 0.4, -0.03], [0, 0.04, -0.03], 0.025, 0.025, { seg: 5 });
        for (const d of [-1, 1]) { sk.cyl(W_, [d * 0.15, 0.34, 0], [d * 0.38, 0.6 + i * 0.05, 0.05], 0.022, 0.02, { seg: 5 }); orb(sk, W_, d * 0.4, 0.62 + i * 0.05, 0.05, 0.04); }
        const g = new T.Group(), spring = toyGroup(sp, "#9a9cc4"), body = toyGroup(sk, "#c8c8e0");
        g.add(spring, body); g.position.set(X + dx, 3.5, Z); group.add(g);
        out.push({ g, spring, body, x: X + dx, p: i * 2.1 });
      }
      return (f, cx, LEN) => {
        for (const o of out) {
          keepTint(o.spring, f); keepTint(o.body, f);
          const u = Math.max(0, Math.sin(f.t * 1.3 + o.p)), k = 0.25 + Math.pow(u, 0.6) * 1.0 + Math.sin(f.t * 14 + o.p) * 0.04 * u;
          o.g.position.x = nearTile(cx, LEN, o.x);
          o.spring.scale.y = k; o.body.position.y = 0.8 * k - 0.2; o.body.rotation.z = Math.sin(f.t * 5 + o.p) * 0.2 * u;
        }
      };
    },
  },

  /* ------------------------------------------------------- 80: the Augarten hedges */
  // a baroque park of alleys walled in clipped lindens, straight as corridors, the porcelain works lit at the end
  augarten: {
    fog: "#1c3a52", ground: "#a6a28e", sky: [[0, "#061224"], [0.45, "#102a4c"], [0.8, "#2a4e70"], [1, "#5a7a86"]], halo: "#ffe6b0", ledge: ["#2f5a3e", "#3d6e4a", "#e4e0d4"], bare: true, city: false, near: "#1a3a30",
    build(s, pl, q, { L, under }) {
      const G = ["#1f4a36", "#2b5e42", "#367048"], AX = 9.3;
      // the porcelain works at the far end of the alley: a white palace, every window lit, a clock in its gable
      const PZ = -27;
      s.box("#ece6dc", AX, 2.0, PZ, 9.0, 4.0, 2.0); s.box("#fbf6ee", AX, 4.1, PZ + 0.1, 9.2, 0.24, 2.2);
      s.box("#ece6dc", AX, 4.9, PZ, 3.0, 1.6, 2.0); s.add(new T.CylinderGeometry(0.001, 1.9, 1.0, 3, 1), "#4f7a8a", { p: [AX, 6.2, PZ], s: [1, 1, 0.5], r: [0, PI / 2, 0] });
      s.cyl("#f4ecd8", [AX, 5.0, PZ + 1.0], [AX, 5.0, PZ + 1.06], 0.42, 0.42, { seg: 16, glow: true });
      for (let x = AX - 4.1; x <= AX + 4.1; x += 0.72) for (const y of [1.0, 2.6]) s.box(LIT[Math.floor(q() * 3)], x, y, PZ + 1.02, 0.36, 0.8, 0.04, { glow: true });
      // the alley: two walls of clipped lindens running away from the street to the palace, gravel between
      s.box("#c4bfac", AX, 0.012, -16.5, 2.6, 0.02, 21);
      for (const d of [-1, 1]) for (let z = -6.2; z > -26; z -= 2.2) clipped(s, q, AX + d * 1.5 - 0.35, AX + d * 1.5 + 0.35, z - 1.1, 3.6, 2.1, G);
      // the cross walls along the street's back, with arches cut through them, the lindens over them clipped as boxes
      for (const [x0, x1] of [[0, AX - 1.9], [AX + 1.9, L]]) {
        clipped(s, q, x0, x1, -7.6, 3.4, 1.1, G);
        for (let x = x0 + 1.6; x < x1 - 1.0; x += 3.2) { s.box("#0c1a16", x, 0.9, -7.02, 0.9, 1.8, 0.04); s.add(new T.CircleGeometry(0.45, 12, 0, PI), "#0c1a16", { p: [x, 1.8, -7.01] }); }
      }
      // porcelain urns, white and blue, on plinths at the mouth of the alley and along the walls
      for (const [x, z] of [[AX - 1.5, -5.75], [AX + 1.5, -5.75], [3.1, -6.6], [15.8, -6.6], [21.6, -6.6]]) { s.box("#d8d2c4", x, 0.4, z, 0.5, 0.8, 0.5); urn(s, x, 0.8, z, 1.6, "#f4f2ee", "#3a62b8"); }
      for (let k = 0; k < 36; k++) pl.box(["#b8b49e", "#98947e"][k % 2], q() * L, 0.006, -2.5 + q() * 5.2, 0.08, 0.006, 0.06);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // clipped box hedges with a gravel walk on top, a white porcelain finial at each end
      clipped(s, q, a, b, (zb + zf) / 2 - 0.05, y - 0.06, zd - 0.12, [C[0], C[1], "#4a8256"]);
      if (y0 > 0) s.box(C[0], (a + b) / 2, y0 / 2, (zb + zf) / 2 - 0.1, b - a - 0.2, y0, zd - 0.3);
      slab(a - 0.04, b + 0.04, y, C[2], 0.08);
      for (const x of [a + 0.18, b - 0.18]) urn(s, x, y, zf - 0.2, 0.7, "#f4f2ee", "#3a62b8");
    },
  },

  /* ------------------------------------------------------ 81: the Hietzing pavilion */
  // the emperor's own railway station by the palace: green and gold, a dome with a crown, the line in its cutting
  hietzing: {
    fog: "#24304a", ground: "#8a8c94", sky: [[0, "#060c20"], [0.45, "#142246"], [0.8, "#2c4266"], [1, "#5a6a86"]], halo: "#ffe0a0", ledge: ["#2f5e4e", "#3f7462", "#e8d8a0"], near: "#2a4a40",
    lamp(s, x, z) {
      // Otto Wagner's lamps: green posts, a gold ring, a white globe
      s.cyl("#2f5e4e", [x, 0, z], [x, 2.1, z], 0.06, 0.04, { seg: 8 });
      s.cyl(GOLD, [x, 1.5, z], [x, 1.58, z], 0.07, 0.07, { seg: 8 });
      s.box("#2f5e4e", x, 2.1, z, 0.5, 0.05, 0.05);
      for (const d of [-0.22, 0.22]) orb(s, "#fff2c8", x + d, 2.32, z, 0.13, { glow: true });
    },
    build(s, pl, q, { L, under, house }) {
      const GR = "#2f5e4e", WH = "#ece4cc";
      // the old suburb behind: villas in their gardens
      for (let x = 0.6; x < L; x += 3.2 + q() * 1.2) house(s, q, x + 1.2, -13 - q() * 2, 2.4, 2.2 + q() * 1.2, 1.6, mix(["#c8b48a", "#a8a08a", "#b89a7a"][Math.floor(q() * 3)], "#1a1c3a", 0.45), { lit: 0.3, roof: "#3a2a3a", plain: true });
      // the line in its cutting, a train going by far off
      s.box("#2a2c3a", L / 2, -0.2, -10.2, L, 0.1, 2.2);
      track(s, 0, L, -0.14, -10.2);
      // the pavilion: a white block with a great arched window, wings with green canopies, the dome and the crown
      const X = 6.8, Z = -8.4;
      s.box(WH, X, 1.9, Z, 3.0, 3.8, 2.2);
      s.box("#d8ccb0", X, 3.9, Z + 0.05, 3.3, 0.24, 2.4);
      pane(s, X, 1.9, Z + 1.12, 1.6, 2.4, true, { frame: GR });
      s.add(new T.CircleGeometry(0.8, 16, 0, PI), LIT[0], { p: [X, 3.1, Z + 1.15], glow: true });
      s.add(new T.TorusGeometry(0.86, 0.08, 5, 16, PI), GR, { p: [X, 3.1, Z + 1.16] });
      for (let i = -3; i <= 3; i++) s.box(GR, X + i * 0.22, 1.9, Z + 1.18, 0.03, 2.4, 0.03);
      for (const d of [-1, 1]) {
        s.cyl(GOLD, [X + d * 1.6, 0, Z + 1.1], [X + d * 1.6, 3.8, Z + 1.1], 0.1, 0.1, { seg: 8 });
        s.box(WH, X + d * 3.0, 1.3, Z + 0.2, 2.8, 2.6, 1.6); s.box("#d8ccb0", X + d * 3.0, 2.65, Z + 0.25, 3.0, 0.16, 1.8);
        for (const e of [-0.8, 0, 0.8]) pane(s, X + d * 3.0 + e, 1.4, Z + 1.02, 0.4, 1.1, q() < 0.7, { frame: GR });
        s.box(GR, X + d * 3.1, 2.1, Z + 1.5, 2.6, 0.08, 1.0, { r: [-0.25, 0, 0] });
        for (const e of [-1.1, 1.1]) s.cyl(GR, [X + d * 3.1 + e, 0, Z + 1.9], [X + d * 3.1 + e, 2.0, Z + 1.9], 0.04, 0.04, { seg: 6 });
      }
      s.lathe("#3f8a74", [[1.3, 0], [1.24, 0.5], [0.95, 1.1], [0.5, 1.45], [0.001, 1.55]], { p: [X, 4.02, Z], seg: 16 });
      for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU; s.cyl(GOLD, [X + Math.sin(t) * 1.27, 4.05, Z + Math.cos(t) * 1.27], [X + Math.sin(t) * 0.5, 5.47, Z + Math.cos(t) * 0.5], 0.025, 0.025, { seg: 4 }); }
      // the crown on the dome: a gold ring, its arches, a ball and a cross
      s.cyl(GOLD, [X, 5.5, Z], [X, 5.72, Z], 0.32, 0.36, { seg: 12 });
      for (const t of [0, PI / 2]) s.add(new T.TorusGeometry(0.3, 0.035, 4, 12, PI), GOLD, { p: [X, 5.72, Z], r: [0, t, 0] });
      orb(s, GOLD, X, 6.06, Z, 0.08); s.box(GOLD, X, 6.22, Z, 0.04, 0.2, 0.04); s.box(GOLD, X, 6.24, Z, 0.14, 0.04, 0.04);
      // the iron railing along the cutting, green with gold knobs
      for (let x = 0.2; x < L; x += 0.24) s.cyl(GR, [x, 0, -9.0], [x, 0.7, -9.0], 0.015, 0.015, { seg: 4 });
      s.box(GR, L / 2, 0.72, -9.0, L, 0.05, 0.05);
      for (let x = 0.2; x < L; x += 2.4) orb(s, GOLD, x, 0.8, -9.0, 0.05);
      // a carriage drawn up for the emperor, empty
      const CX = 12.4;
      s.box("#1a1c2e", CX, 0.75, -6.4, 1.3, 0.7, 0.8); s.box("#2a2c44", CX, 1.2, -6.4, 1.0, 0.3, 0.8); pane(s, CX, 0.85, -5.98, 0.4, 0.34, true, { frame: GOLD });
      for (const d of [-0.5, 0.5]) for (const z of [-6.84, -5.96]) s.cyl("#7a2a2a", [CX + d, 0.36, z], [CX + d, 0.36, z + 0.05], 0.34, 0.34, { seg: 10 });
      for (let k = 0; k < 20; k++) pl.box("#6a6c7a", q() * L, 0.006, -2.4 + q() * 5, 0.26, 0.006, 0.26);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the platforms' canopies: slim green posts with gold capitals, a glazed roof edged in green
      for (let x = a + 0.12; x <= b; x += (b - a - 0.24) / Math.max(2, Math.round((b - a) / 1.2))) for (const z of [zb + 0.1, zf - 0.1]) { s.cyl(C[0], [x, y0, z], [x, y - 0.1, z], 0.05, 0.05, { seg: 6 }); s.cyl(GOLD, [x, y - 0.2, z], [x, y - 0.08, z], 0.05, 0.09, { seg: 6 }); }
      s.box(C[1], (a + b) / 2, y - 0.06, (zf + zb) / 2, b - a, 0.1, zd + 0.06);
      s.box("#9ad0c8", (a + b) / 2, y + 0.005, (zf + zb) / 2, b - a - 0.1, 0.02, zd - 0.06);
      slab(a - 0.04, b + 0.04, y, C[2], 0.04);
      for (let x = a + 0.1; x < b; x += 0.3) s.add(new T.ConeGeometry(0.06, 0.12, 4), C[0], { p: [x, y - 0.16, zf + 0.04], r: [PI, 0, 0] });
    },
  },

  /* -------------------------------------------------------------- 82: the imperial zoo */
  // the oldest zoo in the world, round the emperor's breakfast pavilion; a giraffe looking over the wall
  zoo: {
    fog: "#1e2c4c", ground: "#a49c84", sky: [[0, "#060a22"], [0.45, "#141e4a"], [0.8, "#2c3c72"], [1, "#5a608e"]], halo: "#ffd890", ledge: ["#c8a24a", "#d8b45c", "#e8e2d0"], bare: true, city: false, near: "#2a4a3c",
    build(s, pl, q, { L, under, tree }) {
      // trees of the park, and the high walls of the paddocks running out from the middle like slices of a cake
      for (let x = 0.4; x < L; x += 1.6 + q()) tree(s, q, x, -14 - q() * 3, 4 + q() * 2, ["#1f4a40", "#244e46"][Math.floor(q() * 2)]);
      const X = 4.0, Z = -10.2;
      for (const t of [-1.35, -0.95, -0.3, 0.2, 0.95, 1.35]) { const len = 3.4, cx = X + Math.sin(t) * (len / 2 + 1.6), cz = Z + Math.cos(t) * (len / 2 + 1.6); s.box(YELLOW, cx, 0.5, cz, 0.22, 1.0, len, { r: [0, t, 0] }); s.box("#f0e6c8", cx, 1.04, cz, 0.3, 0.08, len, { r: [0, t, 0] }); }
      // the pavilion: eight sides in Schonbrunn yellow, tall windows, a dome with a gilt top
      sided(s, "#b8ae98", X, 0, 0.3, Z, 1.9, 1.9);
      sided(s, YELLOW, X, 0.3, 2.8, Z, 1.6);
      sided(s, "#f0e6c8", X, 2.8, 3.0, Z, 1.78, 1.78);
      s.lathe("#3f7a6a", [[1.74, 0], [1.55, 0.7], [1.0, 1.4], [0.35, 1.8], [0.001, 1.84]], { p: [X, 3.0, Z], seg: 8 });
      s.cyl(GOLD, [X, 4.8, Z], [X, 5.3, Z], 0.12, 0.04, { seg: 8 }); orb(s, GOLD, X, 5.4, Z, 0.12);
      for (const f of facesOf(8, 1.6)) { if (Math.cos(f.t) < -0.15) continue; const r = [0, f.t, 0]; pane(s, X + f.x * 1.01, 1.5, Z + f.z * 1.01, 0.56, 1.5, q() < 0.6, { r, frame: "#f4ecd4" }); }
      // the giraffe: four long legs, a long neck over the wall, spots
      const GX = 1.4, GZ = -6.7, Y = "#e0b45a", SP = "#8a5a2a";
      for (const [dx, dz] of [[-0.3, -0.15], [0.3, -0.15], [-0.3, 0.15], [0.3, 0.15]]) s.cyl(Y, [GX + dx, 0, GZ + dz], [GX + dx * 0.8, 1.3, GZ + dz], 0.06, 0.07, { seg: 6 });
      s.add(new T.CapsuleGeometry(0.3, 0.6, 3, 8), Y, { p: [GX, 1.45, GZ], r: [0, 0, PI / 2 - 0.15] });
      for (let k = 0; k < 7; k++) s.box(SP, GX - 0.4 + (k % 4) * 0.25, 1.4 + (k > 3 ? 0.2 : 0), GZ + 0.3, 0.14, 0.12, 0.02);
      // (its neck and head move: live)
      // the elephant by the pool, his trunk up
      const EX = 6.5, EZ = -6.3, E = "#8e8aa0";
      crown(s, E, EX, 0.95, EZ, [0.85, 0.65, 0.55]);
      for (const [dx, dz] of [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]]) s.cyl(E, [EX + dx, 0, EZ + dz], [EX + dx, 0.6, EZ + dz], 0.15, 0.15, { seg: 7 });
      crown(s, E, EX - 0.85, 1.25, EZ, [0.38, 0.4, 0.36]);
      for (const d of [-1, 1]) s.add(new T.CircleGeometry(0.32, 10), "#a6a2b8", { p: [EX - 0.82, 1.25, EZ + d * 0.3], r: [0, d * 0.6, 0] });
      s.tube(E, [[EX - 1.1, 1.15, EZ], [EX - 1.35, 0.9, EZ + 0.05], [EX - 1.5, 1.2, EZ + 0.08], [EX - 1.45, 1.55, EZ + 0.1]], 0.07, { seg: 10 });
      for (const d of [-0.12, 0.12]) s.cone("#f4f0e4", [EX - 1.05, 1.08, EZ + d], [EX - 1.3, 1.02, EZ + d * 1.6], 0.035, { seg: 5 });
      s.lathe("#3a5a8a", [[0.001, 0], [0.6, 0], [0.64, 0.12], [0.001, 0.1]], { p: [EX - 1.0, 0, EZ + 0.75], seg: 14 });
      // flamingos by the far lamp, standing on one leg
      for (const [x, z, t] of [[15.0, -6.0, 0.2], [15.6, -6.4, -0.3], [16.3, -6.1, 0.1]]) { s.cyl("#e87a9a", [x, 0, z], [x, 0.7, z], 0.015, 0.015, { seg: 4 }); s.add(new T.CapsuleGeometry(0.13, 0.2, 3, 8), "#ff8fb1", { p: [x, 0.8, z], r: [0, t, PI / 2] }); s.tube("#ff8fb1", [[x + 0.15, 0.85, z], [x + 0.22, 1.1, z], [x + 0.16, 1.3, z], [x + 0.24, 1.32, z]], 0.03, { seg: 8 }); s.cone("#2a2030", [x + 0.26, 1.32, z], [x + 0.34, 1.26, z], 0.025, { seg: 4 }); }
      s.lathe("#2f5a9a", [[0.001, 0], [1.2, 0], [1.25, 0.08], [0.001, 0.06]], { p: [15.7, 0, -6.3], seg: 14 });
      // the zoo's yellow wall along the street's back, a gate in it
      for (let x = 8.2; x < L - 0.4; x += 0.9) if (Math.abs(x + 0.45 - 15.7) > 1.8) { s.box(YELLOW, x + 0.45, 0.5, -7.8, 0.9, 1.0, 0.24); s.box("#f0e6c8", x + 0.45, 1.04, -7.8, 0.94, 0.08, 0.3); }
      for (let k = 0; k < 24; k++) pl.box(["#8a826c", "#b4ac94"][k % 2], q() * L, 0.006, -2.5 + q() * 5, 0.12, 0.006, 0.08);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, block, C } = B;
      // the paddock walls: yellow stucco, a green iron railing on top
      block(a, b, y0, y - 0.04);
      slab(a - 0.04, b + 0.04, y, C[2], 0.1);
      for (let x = a + 0.05; x < b; x += 0.18) s.cyl("#2f5e4e", [x, y, zb + 0.08], [x, y + 0.42, zb + 0.08], 0.014, 0.014, { seg: 4 });
      s.box("#2f5e4e", (a + b) / 2, y + 0.42, zb + 0.08, b - a, 0.04, 0.04);
    },
    live(group) {
      // the giraffe's neck and head, nodding over the wall
      const m = new Solid(), Y = "#e0b45a", SP = "#8a5a2a";
      m.cyl(Y, [0, 0, 0], [0.05, 1.6, 0], 0.11, 0.07, { seg: 7 });
      for (let k = 0; k < 4; k++) m.box(SP, 0.02, 0.3 + k * 0.36, 0.09, 0.1, 0.1, 0.02);
      m.add(new T.CapsuleGeometry(0.11, 0.24, 3, 8), Y, { p: [0.18, 1.68, 0], r: [0, 0, PI / 2 + 0.3] });
      for (const d of [-0.06, 0.06]) { m.cyl("#8a5a2a", [0.04, 1.75, d], [0.02, 1.92, d], 0.02, 0.02, { seg: 4 }); orb(m, OFF, 0.12, 1.74, d + Math.sign(d) * 0.06, 0.03); }
      const g = toyGroup(m, "#9a9cc4");
      g.position.set(1.4 + 0.35, 1.55, -6.7); group.add(g);
      return (f, cx, LEN) => { keepTint(g, f); g.position.x = nearTile(cx, LEN, 1.75); g.rotation.z = -0.25 + Math.sin(f.t * 0.7) * 0.12; g.rotation.y = Math.sin(f.t * 0.4) * 0.5; };
    },
  },

  /* ---------------------------------------------------------- 83: the obelisk fountain */
  // in the palace park: an obelisk carried on four golden tortoises, over a grotto of rocks and a pool
  obelisk: {
    fog: "#2a3a6a", ground: "#b4b8c8", sky: [[0, "#081030"], [0.45, "#18285e"], [0.8, "#3a5094"], [1, "#7486ba"]], halo: "#ffdca0", ledge: ["#6a6a7e", "#80809a", "#c8ccd8"], bare: true, city: false, near: "#2a3a50",
    build(s, pl, q, { L, under }) {
      const RK = ["#5a5c70", "#6a6c82", "#4c4e64"], G = ["#1f4a3a", "#2a5a44", "#336a4a"];
      // the park's walls of hornbeam, left and right of the fountain, and the woods behind
      for (const [x0, x1] of [[0, 5.6], [13.4, L]]) clipped(s, q, x0, x1, -10.4, 3.0, 1.0, G);
      for (let x = 0.5; x < L; x += 2.0 + q()) parkTree(s, q, x, -13.5 - q() * 2, 4.4 + q() * 1.4, "#244e40", true);
      // the grotto: rocks heaped up, a dark mouth in them, water falling from it into the pool
      const X = 9.5, Z = -8.4;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * PI, r = 2.0 + q() * 0.4; rock(s, RK[i % 3], X - Math.cos(a) * r, 0.3 + Math.sin(a) * 0.8, Z - 0.2 - q() * 0.6, [0.7 + q() * 0.3, 0.6 + q() * 0.3, 0.6]); }
      for (let i = 0; i < 7; i++) rock(s, RK[i % 3], X - 1.4 + i * 0.46, 1.6 + Math.sin((i / 6) * PI) * 0.45, Z - 0.4, [0.55, 0.45, 0.6]);
      s.box("#10121e", X, 0.75, Z + 0.25, 1.2, 1.1, 0.1); s.add(new T.CircleGeometry(0.6, 12, 0, PI), "#10121e", { p: [X, 1.3, Z + 0.31] });
      s.box("#bfe3ff", X, 0.6, Z + 0.4, 0.5, 1.0, 0.05, { glow: true });
      s.lathe("#9a9aac", [[0.001, 0], [2.0, 0], [2.08, 0.3], [1.92, 0.32], [0.001, 0.2]], { p: [X, 0, Z + 1.3], seg: 20 });
      s.cyl("#3a5a9a", [X, 0.22, Z + 1.3], [X, 0.26, Z + 1.3], 1.88, 1.88, { seg: 20 });
      // on top: a plinth on four gold tortoises, the obelisk, its gold bands of signs, an eagle on a ball
      const TY = 2.25;
      s.box("#8a8a9c", X, TY, Z - 0.4, 1.8, 0.3, 1.4);
      for (const [dx, dz] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) { const tx = X + dx, tz = Z - 0.4 + dz; orb(s, GOLD, tx, TY + 0.28, tz, [0.32, 0.18, 0.28]); orb(s, "#d8a032", tx + dx * 0.5, TY + 0.26, tz + dz * 0.4, [0.1, 0.08, 0.09]); for (const e of [-1, 1]) orb(s, "#d8a032", tx + e * 0.22, TY + 0.14, tz + e * dz * 0.3, 0.06); }
      s.box("#9a8e98", X, TY + 0.66, Z - 0.4, 1.4, 0.4, 1.1);
      s.box("#b0a4ac", X, TY + 0.92, Z - 0.4, 1.5, 0.12, 1.2);
      s.add(new T.CylinderGeometry(0.2, 0.44, 5.6, 4, 1), "#b48a8e", { p: [X, TY + 3.78, Z - 0.4], r: [0, PI / 4, 0] });
      for (let i = 0; i < 5; i++) { const y = TY + 1.6 + i * 0.95, w = 0.58 - i * 0.045; s.box(GOLD, X, y, Z - 0.4 + w + 0.01, w * 1.1, 0.05, 0.02); for (let j = -1; j <= 1; j++) s.box("#7a4a3a", X + j * w * 0.3, y + 0.24, Z - 0.4 + w * 0.94 + 0.01, 0.08, 0.16, 0.02); }
      s.add(new T.CylinderGeometry(0.001, 0.2, 0.36, 4, 1), GOLD, { p: [X, TY + 6.74, Z - 0.4], r: [0, PI / 4, 0] });
      orb(s, GOLD, X, TY + 7.0, Z - 0.4, 0.14);
      for (const d of [-1, 1]) s.box(GOLD, X + d * 0.22, TY + 7.2, Z - 0.4, 0.34, 0.05, 0.12, { r: [0, 0, d * 0.5] });
      // stone benches and snowy urns before the hornbeams
      for (const x of [2.0, 16.4, 22.8]) if (!under(x, 0)) urn(s, x, 0, -7.6, 2.0, "#c8ccd8");
      for (let k = 0; k < 24; k++) pl.box("#9aa4c4", q() * L, 0.006, -2.4 + q() * 5, 0.3 + q() * 0.3, 0.006, 0.2);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // terraces of the grotto: rough rocks under a stone coping
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.08, b - a, y - y0, zd - 0.16);
      for (let x = a + 0.2; x < b - 0.1; x += 0.38 + q() * 0.2) rock(s, [C[0], C[1], "#5a5c70"][Math.floor(q() * 3)], x, y0 + 0.2 + q() * (y - y0 - 0.4), zf - 0.12, [0.24, 0.2, 0.12]);
      slab(a - 0.05, b + 0.05, y, C[2], 0.1);
      for (let x = a + 0.1; x < b; x += 0.26) s.cone("#dfeaff", [x, y - 0.1, zf + 0.06], [x, y - 0.24 - q() * 0.12, zf + 0.06], 0.03, { seg: 4 });
    },
  },
};

export const GROUND8 = {
  lusthaus: (x, N, q) => gravel(x, N, q, "#7a7a78", ["rgba(210,206,190,.3)", "rgba(60,60,70,.3)", "rgba(150,146,132,.3)"]),
  chestnuts: (x, N, q) => { gravel(x, N, q, "#c8cee0", ["rgba(255,255,255,.4)", "rgba(150,160,190,.3)", "rgba(220,228,245,.4)"]); for (let i = 0; i < 40; i++) { x.fillStyle = "rgba(110,70,50,.5)"; x.beginPath(); x.ellipse(q() * N, q() * N, 4, 3, 0, 0, TAU); x.fill(); } },
  liliput: (x, N, q) => { gravel(x, N, q, "#7a6a70", ["rgba(160,130,120,.3)", "rgba(50,40,50,.3)", "rgba(200,180,150,.25)"]); },
  ghosttrain: (x, N, q) => { x.fillStyle = "#4a3a50"; x.fillRect(0, 0, N, N); const R = 8, h = N / R; for (let r = 0; r < R; r++) { x.fillStyle = ["#5a4660", "#524058", "#62506a"][r % 3]; x.fillRect(0, r * h + 2, N, h - 4); for (let k = 0; k < 3; k++) { x.fillStyle = "rgba(20,10,20,.5)"; x.beginPath(); x.arc(q() * N, r * h + h / 2, 3, 0, TAU); x.fill(); } } },
  augarten: (x, N, q) => gravel(x, N, q, "#9a9682", ["rgba(220,214,190,.3)", "rgba(70,70,60,.3)", "rgba(170,164,140,.3)"]),
  hietzing: (x, N, q) => { x.fillStyle = "#5a5c66"; x.fillRect(0, 0, N, N); const n = 6, w = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = mix("#7a7c88", "#5a5c68", q()); x.fillRect(i * w + 3, j * w + 3, w - 6, w - 6); } x.fillStyle = "rgba(232,216,160,.35)"; x.fillRect(0, N * 0.47, N, 6); },
  zoo: (x, N, q) => gravel(x, N, q, "#8e866e", ["rgba(210,200,170,.3)", "rgba(70,60,50,.3)", "rgba(160,150,120,.3)"]),
  obelisk: (x, N, q) => gravel(x, N, q, "#aab0c4", ["rgba(255,255,255,.35)", "rgba(110,116,140,.3)", "rgba(200,206,225,.35)"]),
};
export function gravel(x, N, q, bg, cols) {
  x.fillStyle = bg; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 1400; i++) { x.fillStyle = cols[i % cols.length]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 4, 1.5 + q() * 3, q() * 3, 0, TAU); x.fill(); }
}
