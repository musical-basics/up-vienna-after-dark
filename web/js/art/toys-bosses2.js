// LAMPLIT TOYS, the bosses' second box: the Countess of the Maze, the Skeleton Quartet and the Silent Conductor, made
// and moved as in toys-bosses.js.
import { TAU, PI, smooth, clamp, lerp } from "./kit.js";
import { T } from "./toys-kit.js";
import { eyes, WHITE, BLACK, GOLD, WOOD } from "./toys-figures.js";

const rest = (j) => j.userData.rest;
const leaf = ["#1f5a34", "#2f7a46", "#3f9256", "#58b56a"], ico = new T.IcosahedronGeometry(1, 1);
const tuft = (s, x, y, z, r, i) => s.add(ico, leaf[i % 4], { p: [x, y, z], s: [r, r * 0.85, r], r: [i, i * 2, 0] });
const rose = (s, x, y, z, r = 0.07, col = "#e8415a") => { for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; s.ball(col, x, y + Math.sin(a) * r * 0.6, z + Math.cos(a) * r * 0.6, r * 0.55); } s.ball("#ff8fa8", x + r * 0.2, y, z, r * 0.5); };
const radiusAt = (pts, y) => { for (let i = 1; i < pts.length; i++) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1); } return pts[pts.length - 1][0]; };

/* ---------------------------------------------------------------------------- the Countess of the Maze -- */
// a great lady whose gown is a clipped hedge, roses in it; a powdered wig like a tower, a little topiary on top; a fan
const GOWN = [[0.001, 0.02], [1.0, 0], [1.04, 0.1], [0.92, 0.6], [0.72, 1.2], [0.5, 1.7], [0.36, 1.86], [0.001, 1.88]];
const BONE = "#f2ead6", BONE2 = "#e2d6ba", SOCKET = "#2a1a2a";
// a skeleton player, `h` tall to the top of his skull: legs (or sitting), ribs, a tailcoat, a bow tie, a skull with
// lights in it, and the arm that holds the neck of his instrument; the bow arm is a joint of its own
function player(s, h, o = {}) {
  const k = h / 2.2, coat = o.coat || "#2a2150", sit = !!o.sit, hip = sit ? 0.62 * k : 0.98 * k;
  if (sit) { s.box("#6a6a8a", -0.12 * k, 0.3 * k, 0, 0.36 * k, 0.6 * k, 0.6 * k); s.box("#8a8aa8", -0.12 * k, 0.62 * k, 0, 0.4 * k, 0.05 * k, 0.64 * k); s.ball("#5a7a4a", -0.3 * k, 0.4 * k, 0.24 * k, 0.06 * k); }
  for (const d of [-1, 1]) {
    if (sit) { s.cyl(d > 0 ? BONE : BONE2, [0, hip, 0.12 * k * d], [0.36 * k, hip, 0.14 * k * d], 0.05 * k); s.cyl(d > 0 ? BONE : BONE2, [0.36 * k, hip, 0.14 * k * d], [0.38 * k, 0.04 * k, 0.14 * k * d], 0.045 * k); s.ball(BONE2, 0.46 * k, 0.03 * k, 0.14 * k * d, [0.14 * k, 0.05 * k, 0.07 * k]); }
    else { s.cyl(d > 0 ? BONE : BONE2, [0, hip, 0.11 * k * d], [0.02 * k, 0.5 * k, 0.11 * k * d], 0.05 * k); s.ball(BONE, 0.02 * k, 0.5 * k, 0.11 * k * d, 0.07 * k); s.cyl(d > 0 ? BONE : BONE2, [0.02 * k, 0.48 * k, 0.11 * k * d], [0, 0.06 * k, 0.11 * k * d], 0.045 * k); s.ball(BONE2, 0.08 * k, 0.03 * k, 0.11 * k * d, [0.15 * k, 0.05 * k, 0.08 * k]); }
  }
  s.ball(BONE, 0, hip, 0, [0.15 * k, 0.1 * k, 0.22 * k]); s.cyl(BONE, [0, hip, 0], [0, hip + 0.72 * k, 0], 0.05 * k);
  for (let i = 0; i < 4; i++) s.add(new T.TorusGeometry((0.2 - i * 0.012) * k, 0.034 * k, 7, 22), i % 2 ? BONE2 : "#f8f0de", { p: [0.04 * k, hip + (0.32 + i * 0.1) * k, 0], r: [PI / 2 + 0.15, 0, 0], s: [1, 1.1, 1] });
  s.cyl(BONE, [0, hip + 0.7 * k, -0.24 * k], [0, hip + 0.7 * k, 0.24 * k], 0.05 * k);
  for (const d of [-1, 1]) { s.box(coat, -0.17 * k, hip + 0.36 * k, 0.15 * k * d, 0.12 * k, 0.72 * k, 0.16 * k, { r: [0.08 * d, 0, 0.1] }); s.cone(coat, [-0.2 * k, hip + 0.08 * k, 0.13 * k * d], [-0.38 * k, hip - 0.36 * k, 0.15 * k * d], 0.11 * k, { seg: 4 }); s.cone(o.tie || "#d83f5c", [0.2 * k, hip + 0.72 * k, 0.15 * k * d], [0.2 * k, hip + 0.72 * k, 0], 0.085 * k, { seg: 8 }); }
  s.ball(o.tie || "#d83f5c", 0.22 * k, hip + 0.72 * k, 0, 0.045 * k);
  const hy = hip + 1.0 * k;
  s.ball("#fbf4e4", 0, hy, 0, [0.28 * k, 0.27 * k, 0.26 * k]); s.box(BONE, 0.14 * k, hy - 0.22 * k, 0, 0.2 * k, 0.14 * k, 0.26 * k);
  for (const d of [-1, 1]) { s.ball(SOCKET, 0.2 * k, hy + 0.02 * k, 0.11 * k * d, [0.09 * k, 0.1 * k, 0.085 * k]); s.ball(o.light || "#ffb04a", 0.27 * k, hy + 0.02 * k, 0.11 * k * d, [0.02 * k, 0.035 * k, 0.035 * k], { glow: true }); }
  s.cone(SOCKET, [0.24 * k, hy - 0.1 * k, 0], [0.3 * k, hy - 0.07 * k, 0], 0.045 * k, { seg: 3 }); for (let i = -2; i <= 2; i++) s.box(SOCKET, 0.245 * k, hy - 0.21 * k, i * 0.05 * k, 0.02 * k, 0.1 * k, 0.014 * k);
  if (o.wig) for (let i = 0; i < 5; i++) s.ball("#e8e0f0", -0.1 * k + Math.cos(i) * 0.08 * k, hy + 0.2 * k, (i - 2) * 0.1 * k, 0.1 * k);
  if (o.hat) { s.lathe("#1e1840", [[0.001, 0], [0.3 * k, 0], [0.32 * k, 0.03 * k], [0.001, 0.04 * k]], { p: [0, hy + 0.2 * k, 0] }); s.lathe("#2a2150", [[0.19 * k, 0.03 * k], [0.21 * k, 0.32 * k], [0.001, 0.32 * k]], { p: [0, hy + 0.2 * k, 0] }); }
  if (o.specs) for (const d of [-1, 1]) s.ring(GOLD, 0.27 * k, hy + 0.02 * k, 0.11 * k * d, 0.075 * k, 0.012 * k, { r: [0, PI / 2, 0] });
  return { hip, hy, k };
}
// a fiddle (violin or viola) under his chin, along +x and a little toward us
const fiddle = (s, x, y, z, k, col) => { s.ball(col, x + 0.1 * k, y, z, [0.17 * k, 0.05 * k, 0.14 * k]); s.ball(col, x + 0.34 * k, y + 0.01 * k, z, [0.12 * k, 0.045 * k, 0.11 * k]); s.box("#c8703a", x + 0.22 * k, y + 0.03 * k, z, 0.3 * k, 0.03 * k, 0.1 * k); s.cyl("#3a2010", [x + 0.42 * k, y + 0.03 * k, z], [x + 0.8 * k, y + 0.08 * k, z], 0.03 * k); s.ball("#3a2010", x + 0.84 * k, y + 0.09 * k, z, 0.05 * k); for (const d of [-0.02, 0, 0.02]) s.cyl("#f4f0e0", [x + 0.06 * k, y + 0.06 * k, z + d * k], [x + 0.78 * k, y + 0.1 * k, z + d * k], 0.005 * k, 0.005 * k, { seg: 4 }); };
// a great fiddle stood on its end (a cello, a double bass)
const upright = (s, x, z, k, h, col) => { s.cyl("#8a8a9a", [x, 0, z], [x, 0.16 * h, z], 0.015 * k); s.ball(col, x, 0.36 * h, z, [0.17 * h, 0.2 * h, 0.08 * h]); s.ball(col, x, 0.62 * h, z, [0.13 * h, 0.15 * h, 0.07 * h]); s.box("#c8703a", x, 0.48 * h, z, 0.2 * h, 0.07 * h, 0.12 * h); s.cyl("#3a2010", [x, 0.74 * h, z], [x, 1.08 * h, z], 0.025 * h); s.tube("#3a2010", [[x, 1.08 * h, z], [x + 0.04 * h, 1.12 * h, z], [x + 0.02 * h, 1.15 * h, z]], 0.025 * h, { seg: 8 }); for (const d of [-0.03, -0.01, 0.01, 0.03]) s.cyl("#f4f0e0", [x + 0.085 * h, 0.22 * h, z + d * h], [x + 0.03 * h, 1.04 * h, z + d * h], 0.003 * h, 0.003 * h, { seg: 4 }); for (const d of [-1, 1]) s.box("#2a1408", x + 0.08 * h, 0.4 * h, z + 0.05 * h * d, 0.02 * h, 0.1 * h, 0.012 * h, { r: [0, 0, 0.3 * d] }); };
// a bow, in a bony hand at the end of an arm (its shoulder at 0)
const bowArm = (s, k, tx, ty, tz, len, a = 0) => { s.cyl(BONE, [0, 0, 0], [tx * 0.5, ty * 0.5 - 0.1 * k, tz * 0.5], 0.035 * k); s.cyl(BONE, [tx * 0.5, ty * 0.5 - 0.1 * k, tz * 0.5], [tx, ty, tz], 0.032 * k); s.ball("#f8f0de", tx, ty, tz, 0.06 * k); s.cyl("#6b3a1c", [tx - Math.cos(a) * len * 0.15, ty, tz - Math.sin(a) * len * 0.15], [tx + Math.cos(a) * len * 0.85, ty + 0.05 * k, tz + Math.sin(a) * len * 0.85], 0.016 * k); s.cyl("#fff6e0", [tx - Math.cos(a) * len * 0.1, ty - 0.04 * k, tz - Math.sin(a) * len * 0.1], [tx + Math.cos(a) * len * 0.8, ty + 0.01 * k, tz + Math.sin(a) * len * 0.8], 0.01 * k); };

export const PLANS6 = {
  countess: {
    gown: { at: [0, 0, 0], make(s) {
      s.lathe("#2a6a3e", GOWN);
      let i = 0;
      for (let y = 0.12; y < 1.82; y += 0.19) { const r = radiusAt(GOWN, y), n = Math.max(5, Math.round(r * 11)); for (let q = 0; q < n; q++) { const a = (q / n) * TAU + y * 2.3; tuft(s, Math.cos(a) * r, y, Math.sin(a) * r, 0.11 + r * 0.06, i++); } }
      for (const [a, y] of [[0.3, 0.4], [1.1, 0.9], [-0.6, 0.7], [0.0, 1.4], [2.0, 0.5], [-1.5, 1.1], [0.7, 1.6], [-0.2, 0.15]]) { const r = radiusAt(GOWN, y) + 0.09; rose(s, Math.cos(a) * r, y, Math.sin(a) * r, 0.075); }
      s.ring(GOLD, 0, 1.8, 0, 0.38, 0.04, { r: [PI / 2, 0, 0] }); s.ring("#ffd9e6", 0, 0.05, 0, 1.0, 0.04, { r: [PI / 2, 0, 0] });
    } },
    body: { at: [0, 1.82, 0], make(s) {
      s.lathe("#f0a8c0", [[0.001, 0], [0.34, 0], [0.27, 0.3], [0.31, 0.56], [0.24, 0.66], [0.001, 0.68]]);
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; s.ball(WHITE, Math.cos(a) * 0.25, 0.64, Math.sin(a) * 0.25, 0.04); }
      s.ring("#fff8ea", 0, 0.78, 0, 0.12, 0.025, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 7; i++) s.ball("#ffffff", 0.12 * Math.cos((i - 3) * 0.3), 0.74 - Math.abs(i - 3) * 0.01, 0.12 * Math.sin((i - 3) * 0.3), 0.025);
      s.ball("#ff6f9a", 0.3, 0.42, 0, [0.05, 0.07, 0.1]); for (const d of [-1, 1]) { s.ball("#ff8fb4", 0.31, 0.42, 0.09 * d, [0.04, 0.06, 0.08]); s.ball("#f6b8cc", 0, 0.58, 0.32 * d, [0.15, 0.14, 0.15]); }
    } },
    head: { at: [0.02, 2.58, 0], make(s) {
      s.cyl("#fbe6e0", [0, -0.06, 0], [0, 0.08, 0], 0.09); s.ball("#fbe6e0", 0, 0.2, 0, [0.25, 0.27, 0.24]);
      eyes(s, 0.2, 0.24, 0, 0.06, { gap: 0.09, col: "#2a4a6a" }); for (const d of [-1, 1]) { s.box("#e8c8d0", 0.23, 0.28, 0.09 * d, 0.03, 0.05, 0.09); s.box("#3a2a3a", 0.25, 0.34, 0.09 * d, 0.02, 0.016, 0.1, { r: [-0.3 * d, 0, 0] }); s.ball("#ff9ab0", 0.18, 0.12, 0.16 * d, [0.03, 0.04, 0.05]); }
      s.ball("#2a1a2a", 0.22, 0.12, 0.14, 0.014); s.ball("#d83f5c", 0.24, 0.06, 0, [0.03, 0.025, 0.05]); s.ball("#f6d0d0", 0.26, 0.18, 0, [0.04, 0.05, 0.035]);
      s.lathe("#eceaf6", [[0.001, 0.22], [0.29, 0.26], [0.33, 0.5], [0.3, 0.9], [0.22, 1.3], [0.12, 1.5], [0.001, 1.55]], { p: [-0.05, 0, 0] });
      for (let y = 0.3; y < 1.4; y += 0.22) for (const d of [-1, 1]) s.ball("#f6f4fc", -0.05 + 0.04, y, d * (radiusAt([[0.29, 0.26], [0.33, 0.5], [0.3, 0.9], [0.22, 1.3], [0.12, 1.5]], y) + 0.02), 0.08);
      for (const d of [-1, 1]) s.ball("#f6f4fc", 0.02, 0.18, 0.26 * d, [0.08, 0.13, 0.08]);
      s.ball("#ff8fb4", -0.02, 0.9, 0.3, [0.06, 0.08, 0.04]); for (const d of [-1, 1]) s.cone("#ff8fb4", [-0.02, 0.9, 0.3], [-0.02 + 0.12 * d, 0.96, 0.32], 0.06, { seg: 4 });
      s.cyl("#c8642a", [-0.05, 1.5, 0], [-0.05, 1.64, 0], 0.07, 0.09); s.cyl("#6b4630", [-0.05, 1.64, 0], [-0.05, 1.76, 0], 0.02);
      let i = 0; for (const [x, y, z, r] of [[-0.05, 1.86, 0, 0.13], [0.02, 1.92, 0.07, 0.08], [-0.1, 1.94, -0.06, 0.08]]) tuft(s, x, y, z, r, i++);
      s.cone(GOLD, [0.05, 1.99, 0], [0.12, 1.98, 0], 0.02); s.ball("#3a4080", 0.03, 1.99, 0, 0.035);
    } },
    armF: { at: [0.02, 2.3, 0.34], make(s) { s.pill("#f0a8c0", [0, 0, 0], [0.16, -0.3, 0.1], 0.07); for (let i = 0; i < 6; i++) s.ball(WHITE, 0.16 + Math.cos(i) * 0.06, -0.32, 0.1 + Math.sin(i) * 0.06, 0.03); s.ball("#fbe6e0", 0.2, -0.38, 0.12, 0.06); } },
    fan: { at: [0.22, -0.42, 0.14], parent: "armF", make(s) { for (let i = 0; i < 11; i++) { const a = -0.3 + i * 0.16; s.box(i % 2 ? "#ffd9e6" : "#ff9ab8", Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0, 0.4, 0.08, 0.014, { r: [0, 0, a] }); } s.ball(GOLD, 0, 0, 0, 0.03); for (let i = 0; i < 9; i++) { const a = -0.25 + i * 0.19; s.ball(WHITE, Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0, 0.022); } } },
    armB: { at: [0.02, 2.3, -0.34], make(s) { s.pill("#f0a8c0", [0, 0, 0], [0.14, -0.36, -0.12], 0.07); s.ball("#fbe6e0", 0.18, -0.44, -0.14, 0.06); s.cyl("#2f7a46", [0.18, -0.44, -0.14], [0.32, -0.2, -0.16], 0.012); rose(s, 0.34, -0.17, -0.16, 0.06, "#d8203a"); } },
  },

  /* ------------------------------------------------------------------------------ the Skeleton Quartet -- */
  // four players, always arguing: a violin and a viola standing, a cello on a tombstone, a double bass taller than he
  // is. Each is a joint of its own and its bow another; toys-bosses2.js sits them where bosses/quartet.js says
  quartet: {
    vn: { at: [0, 0, 0], make(s) { const { hy, k } = player(s, 2.1, { coat: "#2a2150", tie: "#d83f5c" }); fiddle(s, 0.06, hy - 0.3 * k, 0.24 * k, k * 1.1, "#b0562a"); s.cyl(BONE2, [0, hy - 0.3 * k, -0.24 * k], [0.4 * k, hy - 0.36 * k, 0.04 * k], 0.034 * k); s.cyl(BONE2, [0.4 * k, hy - 0.36 * k, 0.04 * k], [0.76 * k, hy - 0.2 * k, 0.24 * k], 0.03 * k); s.ball("#f8f0de", 0.78 * k, hy - 0.18 * k, 0.24 * k, 0.05 * k); } },
    vnBow: { at: [0, 1.62, 0.24], parent: "vn", make(s) { bowArm(s, 0.95, 0.3, -0.16, 0.22, 0.85, -1.2); } },
    va: { at: [0, 0, 0], make(s) { const { hy, k } = player(s, 2.0, { coat: "#3a2a5a", tie: "#4aa8d8", specs: true }); fiddle(s, 0.06, hy - 0.3 * k, 0.24 * k, k * 1.25, "#8a4422"); s.cyl(BONE2, [0, hy - 0.3 * k, -0.24 * k], [0.42 * k, hy - 0.36 * k, 0.04 * k], 0.034 * k); s.cyl(BONE2, [0.42 * k, hy - 0.36 * k, 0.04 * k], [0.84 * k, hy - 0.18 * k, 0.24 * k], 0.03 * k); s.ball("#f8f0de", 0.86 * k, hy - 0.16 * k, 0.24 * k, 0.05 * k); } },
    vaBow: { at: [0, 1.54, 0.24], parent: "va", make(s) { bowArm(s, 0.9, 0.3, -0.16, 0.22, 0.85, -1.2); } },
    vc: { at: [0, 0, 0], make(s) { const { k } = player(s, 1.8, { sit: true, coat: "#2a2150", tie: "#ffd24a", hat: true }); upright(s, 0.52 * k, 0, k, 1.3, "#a24e26"); s.cyl(BONE2, [0, 1.2 * k, -0.24 * k], [0.4 * k, 1.12 * k, -0.06 * k], 0.034 * k); s.cyl(BONE2, [0.4 * k, 1.12 * k, -0.06 * k], [0.56 * k, 1.28 * k, -0.02 * k], 0.03 * k); s.ball("#f8f0de", 0.57 * k, 1.3 * k, 0, 0.05 * k); } },
    vcBow: { at: [0, 1.06, 0.22], parent: "vc", make(s) { bowArm(s, 0.82, 0.44, -0.4, -0.1, 0.9, PI / 2 - 0.2); } },
    cb: { at: [0, 0, 0], make(s) { const { hy, k } = player(s, 2.2, { coat: "#1e1840", tie: "#8ff0b8", wig: true }); upright(s, 0.4 * k, -0.06 * k, k, 2.05, "#7a3a1c"); s.cyl(BONE2, [0, hy - 0.3 * k, -0.24 * k], [0.36 * k, hy - 0.2 * k, -0.14 * k], 0.034 * k); s.cyl(BONE2, [0.36 * k, hy - 0.2 * k, -0.14 * k], [0.46 * k, hy - 0.02 * k, -0.06 * k], 0.03 * k); s.ball("#f8f0de", 0.47 * k, hy, -0.06 * k, 0.05 * k); } },
    cbBow: { at: [0, 1.66, 0.24], parent: "cb", make(s) { bowArm(s, 1.0, 0.42, -0.62, -0.1, 0.95, PI / 2 - 0.2); } },
  },

  /* ---------------------------------------------------------------------------- the Silent Conductor -- */
  // a tailcoat with no face: white gloves, a baton, a collar and nobody in it, on a podium with his stand
  conductor: {
    podium: { at: [0, 0, 0], make(s) {
      s.cyl("#3a2440", [0, 0, 0], [0, 0.34, 0], 0.72, 0.68, { seg: 8 }); s.cyl("#8f1f3c", [0, 0.34, 0], [0, 0.38, 0], 0.64, 0.64, { seg: 8 });
      for (const y of [0.03, 0.33]) s.ring(GOLD, 0, y, 0, y > 0.1 ? 0.68 : 0.72, 0.03, { r: [PI / 2, 0, 0] });
      s.cyl("#1c1a2e", [0.62, 0.0, -0.62], [0.62, 1.5, -0.62], 0.025); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; s.cyl("#1c1a2e", [0.62, 0.3, -0.62], [0.62 + Math.cos(a) * 0.24, 0.0, -0.62 + Math.sin(a) * 0.24], 0.018); }
      s.box("#2a2440", 0.62, 1.62, -0.62, 0.04, 0.4, 0.6, { r: [0, 0, 0.5] }); s.box(WHITE, 0.6, 1.64, -0.62, 0.02, 0.34, 0.52, { r: [0, 0, 0.5] }); for (let i = 0; i < 5; i++) s.box("#4a4468", 0.585 - i * 0.025, 1.56 + i * 0.045, -0.62, 0.012, 0.008, 0.44, { r: [0, 0, 0.5] });
    } },
    legs: { at: [0, 0.38, 0], make(s) { for (const d of [-1, 1]) { s.pill("#16142a", [0, 0.92, 0.13 * d], [0.02, 0.14, 0.14 * d], 0.1); s.ball(BLACK, 0.1, 0.06, 0.14 * d, [0.2, 0.08, 0.1]); s.ball("#9a96c8", 0.18, 0.1, 0.12 * d, [0.04, 0.02, 0.03]); } } },
    coat: { at: [0, 1.32, 0], make(s) {
      s.lathe("#16142a", [[0.001, 0], [0.3, 0], [0.34, 0.3], [0.32, 0.7], [0.42, 1.0], [0.36, 1.14], [0.16, 1.2], [0.001, 1.21]]);
      s.box(WHITE, 0.26, 0.66, 0, 0.1, 0.92, 0.28); for (let i = 0; i < 3; i++) s.ball("#d0c4ff", 0.32, 0.4 + i * 0.16, 0, 0.025, { glow: true });
      for (const d of [-1, 1]) { s.box("#2a2650", 0.28, 0.8, 0.15 * d, 0.08, 0.62, 0.07, { r: [0.22 * d, 0, 0.1] }); s.cone("#16142a", [-0.22, 0.3, 0.12 * d], [-0.44, -1.0, 0.16 * d], 0.15, { seg: 4 }); s.cone(WHITE, [0.32, 1.12, 0.1 * d], [0.32, 1.12, 0], 0.07, { seg: 8 }); }
      s.ball(WHITE, 0.33, 1.12, 0, 0.035); for (const d of [-1, 1]) s.ball("#22203a", 0, 0.98, 0.38 * d, [0.16, 0.12, 0.13]);
    } },
    collar: { at: [0, 2.5, 0], make(s) {
      s.add(new T.CylinderGeometry(0.2, 0.17, 0.32, 20, 1, true), WHITE, { p: [0, 0.16, 0] }); s.add(new T.CylinderGeometry(0.17, 0.2, 0.32, 20, 1, true), "#cfc8e8", { p: [0, 0.16, 0], s: [0.97, 1, 0.97] });
      s.cyl("#05040e", [0, 0.06, 0], [0, 0.08, 0], 0.16); s.ball("#6a5aa8", 0, 0.1, 0, [0.11, 0.04, 0.11], { glow: true });
      for (const d of [-1, 1]) s.cone(WHITE, [0.18, 0.06, 0.06 * d], [0.26, 0.0, 0.1 * d], 0.05, { seg: 5 });
    } },
    armF: { at: [0.04, 2.28, 0.38], make(s) {
      s.pill("#16142a", [0, 0, 0], [0.3, -0.12, 0.12], 0.09); s.ring(WHITE, 0.32, -0.13, 0.13, 0.08, 0.03, { r: [0, PI / 2, 0] });
      s.ball(WHITE, 0.44, -0.14, 0.14, [0.13, 0.11, 0.1]); for (let i = 0; i < 3; i++) s.pill(WHITE, [0.5, -0.12 + i * 0.03 - 0.04, 0.1 + i * 0.04], [0.56, -0.2 + i * 0.03, 0.1 + i * 0.04], 0.028); s.pill(WHITE, [0.46, -0.1, 0.22], [0.54, -0.04, 0.22], 0.03);
      s.cyl("#c9a46a", [0.46, -0.1, 0.14], [0.56, -0.05, 0.15], 0.03); s.cyl(WHITE, [0.54, -0.06, 0.15], [1.26, 0.2, 0.18], 0.013); s.ball("#fff2c0", 1.26, 0.2, 0.18, 0.035, { glow: true });
    } },
    armB: { at: [0.04, 2.28, -0.38], make(s) {
      s.pill("#16142a", [0, 0, 0], [0.3, -0.12, -0.12], 0.09); s.ring(WHITE, 0.32, -0.13, -0.13, 0.08, 0.03, { r: [0, PI / 2, 0] });
      s.ball(WHITE, 0.44, -0.14, -0.14, [0.12, 0.13, 0.05]); for (let i = 0; i < 4; i++) s.pill(WHITE, [0.48, -0.08 - i * 0.04 + 0.04, -0.14], [0.62, -0.06 - i * 0.05 + 0.04, -0.14], 0.026); s.pill(WHITE, [0.42, -0.06, -0.2], [0.48, 0.06, -0.24], 0.03);
    } },
  },
};

/* ---------------------------------------------------------------------------------------- how they move -- */
export const SCALE6 = { countess: 1.1, quartet: 1.12, conductor: 1.45 };
export const GHOSTLY6 = {};
// the quartet faces us, all four of them; toys.js turns the others three-quarters toward where they go
export const TURN6 = { quartet: PI / 2 };
const tintBy = (t, M, col, k) => t.body.emissive.add(M.col(col).multiplyScalar(k));
function open(a, t, f, M) {
  const B = a.boss;
  if (!B || !(B.take > 1) || a.dead >= 0) return;
  t.edge.uniforms.col.value.set("#ffd86a"); t.edge.uniforms.w.value = 0.075 + Math.sin(f.t * 9) * 0.02;
  tintBy(t, M, "#ffcf5a", 0.08 + Math.sin(f.t * 9) * 0.04);
  if (f.dt > 0 && Math.random() < 0.5) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.8, 0.4 + Math.random() * a.tall * 0.01, M.wz(a.z) + 0.4, { vy: 1.2, s: 0.3, col: Math.random() < 0.5 ? "#ffd86a" : "#fff3c0", life: 0.7 });
}
// where each of the four sits (bosses/quartet.js SEATS, along the street and across it), in this toy's own units
const SEATS = { vn: [-70, -0.17], va: [-55, 0.17], vc: [60, -0.2], cb: [80, 0.2] }, WHO = { vn: "violin", va: "viola", vc: "cello", cb: "bass" };

export const CAST6 = {
  countess(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, mv = Math.abs(a.vx) > 6, end = a.dead >= 0 ? a.dead : 0, doing = B && B.doing, fwd = Math.sign(a.vx) * a.face;
    t.root.position.y = 0; J.gown.rotation.set(Math.sin(tt * 1.3) * 0.02, Math.sin(tt * 0.6) * 0.06, (mv ? -0.04 * fwd : 0) + Math.sin(tt * 1.7) * 0.015);
    J.gown.scale.set(1 + Math.sin(tt * 2.4) * 0.012 + a.rage * Math.sin(tt * 9) * 0.02, 1, 1 + Math.cos(tt * 2.4) * 0.012);
    J.body.rotation.z = Math.sin(tt * 1.2) * 0.03 + (doing === "hedge" ? -0.08 * p : 0); J.head.rotation.set(Math.sin(tt * 0.9) * 0.05, Math.sin(tt * 0.5) * 0.2 - 0.1, 0.12 + Math.sin(tt * 1.4) * 0.03);
    // the fan: fluttered; flicked for a hedge; the rose arm thrown for roses
    const flick = doing === "hedge" ? p : 0, toss = doing === "roses" ? p : 0;
    J.armF.rotation.set(-0.2 - flick * 0.5, 0, 0.4 + Math.sin(tt * 1.4) * 0.05 + flick * (0.9 + Math.sin(tt * 24) * 0.3));
    J.fan.rotation.set(Math.sin(tt * (6 + flick * 20)) * (0.2 + flick * 0.5), 0, 0.2);
    J.armB.rotation.z = 0.1 + toss * 1.5 + Math.sin(tt * 1.1) * 0.04;
    if (B) tintBy(t, M, "#46e08a", a.rage * (0.05 + Math.sin(tt * 5) * 0.03));
    if (f.dt > 0 && mv && Math.random() < 0.15) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.4, 0.1 + Math.random() * 0.8, M.wz(a.z) + 0.4, { vy: 0.2, vx: -a.face * 0.4, g: 1, s: 0.24, col: Math.random() < 0.7 ? "#58b56a" : "#ff8fa8", life: 0.8 });
    if (f.dt > 0 && flick > 0.2 && Math.random() < 0.4) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 2, 0.2 + Math.random() * 1.5, M.wz(a.z) + 0.4, { vx: (Math.random() - 0.5) * 2, vy: 0.5, g: 0.6, s: 0.26, col: "#58b56a", life: 0.9 });
    if (end) {                                              // her garden lets you go: the hedge withers, the wig comes down
      const k = smooth(clamp(end / 2.4)); J.gown.scale.set(1 - k * 0.25, 1 - k * 0.45, 1 - k * 0.25); J.body.position.y = rest(J.body).y - k * 0.8; J.head.position.y = rest(J.head).y - k * 0.8; J.armF.position.y = rest(J.armF).y - k * 0.8; J.armB.position.y = rest(J.armB).y - k * 0.8; J.head.rotation.z = -k * 0.9;
      if (f.dt > 0) for (let i = 0; i < 2; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 2, 0.4 + Math.random() * 1.6, M.wz(a.z) + 0.3, { vy: -0.4, vx: (Math.random() - 0.5), g: 1.5, s: 0.26, col: ["#58b56a", "#8a7a3a", "#ff8fa8"][i + (Math.random() < 0.3 ? 1 : 0)], life: 1 });
    }
  },
  quartet(a, t, J, f, M) {
    const B = a.boss, tt = f.t, end = a.dead >= 0 ? a.dead : 0, side = a.face < 0 ? 1 : -1, R = SCALE6.quartet * 0.66, argue = !!(B && B.arguing > 0);
    const playing = (B && B.playing) || [], who = B && B.who, enter = !!(B && B.state === "enter");
    for (const [n, [dx, dz]] of Object.entries(SEATS)) {
      const j = J[n], me = WHO[n], play = playing.includes(me) ? 1 : 0, speak = argue && who === me ? 1 : 0, q = tt * (play ? 9 : 3) + dx;
      j.position.set((dz * 5.4) / R, 0, (-side * dx * 0.01) / R);          // toys.js turns this toy to face us: its x is our depth, its z our left
      j.rotation.set(0, -side * (argue ? 1.2 + Math.sin(tt * 3 + dx) * 0.3 : 0.75) + (speak ? Math.sin(tt * 8) * 0.25 : 0), Math.sin(q * 0.5) * 0.04 + (speak ? -0.1 : 0));
      j.position.y = Math.abs(Math.sin(tt * 2 + dx)) * 0.03 + (speak ? Math.abs(Math.sin(tt * 12)) * 0.08 : 0) + (enter ? Math.abs(Math.sin(tt * 6 + dx)) * 0.05 : 0);
      const bow = J[n + "Bow"]; bow.rotation.set(0, Math.sin(q) * (play ? 0.55 : 0.12) - (n === "vc" || n === "cb" ? 0 : 0.1), argue ? 0.4 + Math.sin(tt * 7 + dx) * 0.4 : Math.sin(q * 0.5) * 0.05);
      if (f.dt > 0 && play && Math.random() < 0.35) { j.getWorldPosition(M.tmp); M.dust(M.tmp.x + (Math.random() - 0.5) * 0.6, M.tmp.y + 1.1 + Math.random() * 0.6, M.tmp.z + 0.3, { vy: 0.9, vx: (Math.random() - 0.5) * 0.6, s: 0.28, col: Math.random() < 0.5 ? "#ffe6b0" : "#ffb04a", life: 0.7 }); }
      if (f.dt > 0 && speak && Math.random() < 0.25) { j.getWorldPosition(M.tmp); M.dust(M.tmp.x, M.tmp.y + 2.0, M.tmp.z + 0.3, { vy: 0.6, vx: (Math.random() - 0.5) * 1.2, s: 0.3, col: "#ff6a5a", life: 0.5 }); }
    }
    if (B) tintBy(t, M, "#ff9a3c", a.rage * (0.05 + Math.sin(tt * 6) * 0.03));
    open(a, t, f, M);
    if (end) {                                              // the last chord: they fall apart, one after another
      for (const [i, n] of ["vn", "va", "vc", "cb"].entries()) { const k = smooth(clamp((end - i * 0.4) / 1.2)); J[n].rotation.z = -k * 1.3 * (i % 2 ? 1 : -1); J[n].position.y = -k * 0.4; }
    }
  },
  conductor(a, t, J, f, M) {
    const B = a.boss, tt = f.t, end = a.dead >= 0 ? a.dead : 0, doing = B && B.doing, hold = !!(B && B.holding > 0), cue = B && B.cue;
    const beat = B ? B.beat || 0 : 0, k = B ? B.beatK || 0 : 0, enter = !!(B && B.state === "enter");
    a.tutti = cue ? 0 : a.hadCue ? 0.7 : Math.max(0, (a.tutti || 0) - f.dt); a.hadCue = !!cue;
    a.holdK = (a.holdK || 0) + ((hold ? 1 : 0) - (a.holdK || 0)) * Math.min(1, f.dt * 6);
    // four in a bar: down, in, out, up
    const pat = [[-0.55, 0], [-0.2, 0.45], [-0.25, -0.5], [0.35, 0]][beat % 4], bounce = Math.sin(k * PI);
    let fz = 0.25 + pat[0] * (1 - k) * 0.9 + bounce * 0.25, fy = pat[1] * bounce, bz = 0.1 - pat[0] * 0.3 * (1 - k), by = 0;
    if (cue) { fz = 0.05 + Math.sin(tt * 30) * 0.02; fy = 0; bz = 1.0 + bounce * 0.35; by = 0.3; }     // the baton at you; the other hand counts
    if (a.tutti > 0) { const u = a.tutti / 0.7; fz = 1.6 * u; bz = 1.6 * u; by = -0.4 * u; fy = 0.4 * u; }
    if (doing === "horde") { by = Math.sin(tt * 4) * 0.9; bz = 0.6; }
    if (enter) { const tap = Math.max(0, Math.sin(tt * 9)); fz = -0.15 + tap * 0.25; fy = -0.6; bz = 0; }
    fz = lerp(fz, 2.2, a.holdK); bz = lerp(bz, 2.2, a.holdK); fy *= 1 - a.holdK; by = lerp(by, -0.3, a.holdK);
    J.armF.rotation.set(0, fy, fz); J.armB.rotation.set(0, by, bz);
    const sway = hold ? 0 : Math.sin((beat + k) * PI) * 0.04;
    J.coat.rotation.set(0, Math.sin(tt * 0.7) * 0.1 * (1 - a.holdK), sway - (cue ? 0.06 : 0)); J.collar.rotation.z = sway * 1.4; J.collar.position.y = rest(J.collar).y + (hold ? 0.06 : 0);
    J.legs.rotation.z = sway * 0.3;
    if (B) tintBy(t, M, "#a07aff", a.rage * (0.06 + Math.sin(tt * 5) * 0.03));
    if (f.dt > 0 && Math.random() < 0.15) { J.collar.getWorldPosition(M.tmp); M.dust(M.tmp.x + (Math.random() - 0.5) * 0.2, M.tmp.y + 0.3, M.tmp.z, { vy: 0.5, s: 0.26, col: "#8a7ad0", life: 0.8 }); }
    if (f.dt > 0 && a.tutti > 0.4) for (let i = 0; i < 3; i++) { const an = Math.random() * TAU; M.dust(M.wx(a.x) + Math.cos(an) * 1.2, 2 + Math.sin(an), M.wz(a.z) + 0.4, { vx: Math.cos(an) * 3, vy: Math.sin(an) * 2, s: 0.34, col: i ? "#ffd86a" : "#ffffff", life: 0.5 }); }
    open(a, t, f, M);
    if (end) {                                              // the house is quiet: the coat comes down; the gloves go up
      const u = smooth(clamp(end / 2.4)); J.coat.scale.y = 1 - u * 0.6; J.coat.position.y = rest(J.coat).y - u * 0.5; J.collar.position.y = rest(J.collar).y - u * 1.3; J.legs.scale.y = 1 - u * 0.7;
      J.armF.position.y = rest(J.armF).y + u * 1.6; J.armB.position.y = rest(J.armB).y + u * 1.9; J.armF.rotation.set(0, end * 3, 1.2); J.armB.rotation.set(0, -end * 3, 1.2);
    }
  },
};
