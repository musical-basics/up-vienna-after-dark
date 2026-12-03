// LAMPLIT TOYS, the bosses' box: the Wind-up Governess, the Great Snow Mummy, the Fog Ferryman and the Phantom
// Waiter (the Countess, the Skeleton Quartet and the Silent Conductor are in toys-bosses2.js). How each is made, as
// in toys-figures*.js (looking along +x, standing on y = 0, one unit = 100 of the game's), and how each moves, as in
// toys-cast*.js. What they send, and the warnings on the ground: toys-bosses-things.js. Their rules: bosses/.
import { TAU, PI, smooth, clamp, lerp } from "./kit.js";
import { T } from "./toys-kit.js";
import { eyes, WHITE, BLACK, GOLD, WOOD, SKIN } from "./toys-figures.js";
import { PLANS6, CAST6, SCALE6, GHOSTLY6, TURN6 } from "./toys-bosses2.js";

const rest = (j) => j.userData.rest;
const brow = (s, x, y, z, o = {}) => { for (const k of [-1, 1]) s.box(o.col || "#3a1c10", x, y, z * k, 0.04, o.h || 0.036, o.w || 0.16, { r: [(o.a ?? -0.5) * k, 0, 0] }); };
// a great wind-up key: its stem out of the back (along -x), two bows
const bigKey = (s, k = 1) => { s.cyl(GOLD, [0, 0, 0], [-0.32 * k, 0, 0], 0.05 * k); s.ring(GOLD, -0.44 * k, 0.17 * k, 0, 0.14 * k, 0.045 * k, { r: [0, PI / 2, 0] }); s.ring(GOLD, -0.44 * k, -0.17 * k, 0, 0.14 * k, 0.045 * k, { r: [0, PI / 2, 0] }); s.ball(GOLD, -0.42 * k, 0, 0, 0.08 * k); s.ring("#c9962c", -0.06 * k, 0, 0, 0.07 * k, 0.025 * k, { r: [0, PI / 2, 0] }); };
// old linen wound round a ball (r): each turn a circle on the ball itself, so far from its middle (d, as a part of r)
// along its own tilted axis, never a hoop standing off it
const LINEN = "#e6dccb";
const bandage = (s, x, y, z, r, list) => { for (const [d, tilt, w] of list) { const e = [PI / 2 + tilt, 0, tilt * 0.4], n = new T.Vector3(0, 0, 1).applyEuler(new T.Euler(...e)); s.ring(LINEN, x + n.x * d * r, y + n.y * d * r, z + n.z * d * r, r * Math.sqrt(1 - d * d) * 1.01, w || r * 0.045, { r: e }); } };
// a point on a lathe's outline, at height y
const radiusAt = (pts, y) => { for (let i = 1; i < pts.length; i++) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; if (y >= y0 && y <= y1) return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1); } return pts[pts.length - 1][0]; };

/* -------------------------------------------------------------------------------- the Wind-up Governess -- */
// a governess of painted tin: a bell of a skirt on little brass wheels, a high lace collar, spectacles, a bun with a
// pencil through it, a ruler, and a great key in her back
const SKIRT = [[0.001, 0], [0.92, 0], [0.95, 0.06], [0.84, 0.5], [0.66, 1.1], [0.46, 1.6], [0.34, 1.78], [0.001, 1.8]];
export const PLANS5 = {
  governess: {
    wheels: { at: [0, 0.1, 0], make(s) { s.cyl("#3a2a1a", [0, -0.02, 0], [0, 0.08, 0], 0.72, 0.72, { seg: 24 }); for (const [x, z] of [[0.52, 0.42], [0.52, -0.42], [-0.52, 0.42], [-0.52, -0.42]]) { s.cyl("#c9962c", [x, 0, z - 0.06], [x, 0, z + 0.06], 0.11, 0.11, { seg: 16 }); s.ball("#6a4a20", x, 0, z, 0.045); } } },
    skirt: { at: [0, 0.16, 0], make(s) {
      s.lathe("#2f3f7a", SKIRT);
      s.lathe(GOLD, [[0.935, -0.01], [0.975, 0.0], [0.975, 0.08], [0.935, 0.1]]);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; if (Math.cos(a) > 0.55) continue; const p = (y) => [Math.cos(a) * radiusAt(SKIRT, y) * 1.02, y, Math.sin(a) * radiusAt(SKIRT, y) * 1.02]; s.tube("#24326a", [p(0.08), p(0.7), p(1.5)], 0.024, { seg: 10 }); }
      // the apron, laid on the skirt's front in bands that follow its slope, narrower towards the waist
      for (let i = 0; i < 9; i++) { const y0 = 0.06 + i * 0.17, y1 = y0 + 0.17, r0 = radiusAt(SKIRT, y0), r1 = radiusAt(SKIRT, y1), w = 0.5 - i * 0.022; s.box(WHITE, (r0 + r1) / 2 + 0.015, (y0 + y1) / 2, 0, 0.02, Math.hypot(y1 - y0, r1 - r0) + 0.01, w, { r: [0, 0, Math.atan2(r0 - r1, y1 - y0)] }); }
      for (let i = -3; i <= 3; i++) s.ball(WHITE, 0.93, 0.08, i * 0.075, 0.042);
      { const y = 0.6, r = radiusAt(SKIRT, y) + 0.03; s.box("#dfe6f4", r, y, 0, 0.02, 0.2, 0.26, { r: [0, 0, Math.atan2(0.18, 0.6)] }); }
    } },
    body: { at: [0, 1.86, 0], make(s) {
      s.lathe("#3a4f9a", [[0.001, 0], [0.36, 0], [0.32, 0.2], [0.3, 0.42], [0.36, 0.62], [0.3, 0.78], [0.14, 0.84], [0.001, 0.85]]);
      s.ring(GOLD, 0, 0.03, 0, 0.355, 0.035, { r: [PI / 2, 0, 0] }); s.box(GOLD, 0.35, 0.03, 0, 0.04, 0.1, 0.12);
      for (let i = 0; i < 4; i++) s.ball(GOLD, 0.33, 0.18 + i * 0.13, 0, 0.028);
      s.cyl(WHITE, [0, 0.78, 0], [0, 1.02, 0], 0.17, 0.15); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.ball(WHITE, Math.cos(a) * 0.17, 1.02, Math.sin(a) * 0.17, 0.045); }
      s.ball("#f2e6d0", 0.18, 0.88, 0, [0.03, 0.07, 0.06]); s.ring(GOLD, 0.18, 0.88, 0, 0.065, 0.016, { r: [0, PI / 2, 0] });
      for (const k of [-1, 1]) s.ball("#4a62b0", 0, 0.7, 0.33 * k, [0.17, 0.15, 0.16]);
    } },
    key: { at: [-0.34, 2.2, 0], make: (s) => bigKey(s, 1) },
    head: { at: [0.02, 2.86, 0], make(s) {
      s.ball(SKIN, 0, 0.26, 0, [0.3, 0.32, 0.29]);
      s.ball("#6a4030", -0.07, 0.36, 0, [0.29, 0.29, 0.31]); s.ball("#6a4030", -0.09, 0.72, 0, [0.2, 0.17, 0.2]); s.ring("#5a3426", -0.09, 0.62, 0, 0.15, 0.04, { r: [PI / 2, 0, 0] });
      s.cyl("#f2c84e", [-0.09, 0.66, -0.32], [-0.09, 0.8, 0.28], 0.025); s.cone("#3a2a1a", [-0.09, 0.8, 0.28], [-0.09, 0.83, 0.36], 0.025, { seg: 6 });
      eyes(s, 0.25, 0.3, 0, 0.072, { gap: 0.11 });
      for (const k of [-1, 1]) s.ring(GOLD, 0.29, 0.3, 0.11 * k, 0.085, 0.014, { r: [0, PI / 2, 0] }); s.cyl(GOLD, [0.31, 0.31, -0.03], [0.31, 0.31, 0.03], 0.01);
      brow(s, 0.28, 0.42, 0.11, { col: "#4a2a1a", w: 0.13, a: 0.45 });
      s.ball("#f0b8a0", 0.3, 0.2, 0, [0.06, 0.07, 0.05]); s.box("#a83a4a", 0.27, 0.1, 0, 0.02, 0.022, 0.12);
      for (const k of [-1, 1]) { s.ball("#f08a78", 0.22, 0.18, 0.19 * k, [0.03, 0.04, 0.05]); s.ball(GOLD, 0.0, 0.14, 0.29 * k, 0.03); }
    } },
    armF: { at: [0.02, 2.56, 0.4], make(s) {
      s.pill("#3a4f9a", [0, 0, 0], [0.12, -0.42, 0.08], 0.09); s.ring(WHITE, 0.13, -0.46, 0.08, 0.08, 0.03, { r: [PI / 2, 0, 0] }); s.ball(SKIN, 0.16, -0.55, 0.08, 0.085);
      s.box("#e8c46a", 0.56, -0.5, 0.1, 0.86, 0.09, 0.03, { r: [0, 0, 0.12] }); for (let i = 0; i < 8; i++) s.box("#6a4a20", 0.22 + i * 0.1, -0.48 + i * 0.012, 0.117, 0.012, 0.045, 0.006, { r: [0, 0, 0.12] });
    } },
    armB: { at: [0.02, 2.56, -0.4], make(s) {
      s.pill("#3a4f9a", [0, 0, 0], [-0.02, -0.4, -0.12], 0.09); s.ring(WHITE, -0.02, -0.44, -0.12, 0.08, 0.03, { r: [PI / 2, 0, 0] }); s.ball(SKIN, -0.02, -0.53, -0.13, 0.085);
      s.box("#2a1a2a", 0.1, -0.56, -0.17, 0.2, 0.26, 0.06); s.box("#fff6e0", 0.1, -0.56, -0.135, 0.17, 0.23, 0.012); s.box("#c8323f", 0.03, -0.56, -0.13, 0.02, 0.24, 0.014);
    } },
  },

  /* ---------------------------------------------------------------------------- the Great Snow Mummy -- */
  // three great snowballs in old linen, coal for a scowl, a carrot, and a battered top hat
  snowmummy: {
    base: { at: [0, 1.0, 0], make(s) {
      s.ball("#f2f7ff", 0, 0, 0, [1.0, 0.94, 0.98]);                          // round all over: it rolls, and stays as it stopped
      bandage(s, 0, 0, 0, 0.97, [[0.3, 0.25], [-0.15, -0.3], [0.62, 0.12], [-0.55, 0.5]]);
      s.tube(LINEN, [[-0.6, 0.5, 0.6], [-0.85, 0.2, 0.62], [-0.95, -0.2, 0.5]], 0.04, { seg: 10 });
    } },
    face2: { at: [0, 1.0, 0], make(s) {
      for (const k of [-1, 1]) { s.ball(BLACK, 0.9, 0.28, 0.27 * k, [0.09, 0.12, 0.12]); s.ball("#8ff0ff", 0.97, 0.29, 0.27 * k, [0.03, 0.05, 0.05], { glow: true }); }
      brow(s, 0.93, 0.44, 0.27, { col: BLACK, w: 0.24, h: 0.07, a: 0.5 }); s.cone("#ff8a2a", [0.92, 0.1, 0], [1.4, 0.04, 0], 0.12);
      for (let i = -3; i <= 3; i++) s.ball(BLACK, 0.93 - Math.abs(i) * 0.02, -0.2 - Math.abs(i) * 0.03, i * 0.08, 0.045);
    } },
    mid: { at: [0, 2.5, 0], make(s) {
      s.ball("#f7faff", 0, 0, 0, [0.78, 0.72, 0.76]);
      bandage(s, 0, 0, 0, 0.75, [[0.1, -0.3], [-0.4, 0.2], [0.45, 0.35]]);
      for (let i = 0; i < 3; i++) s.ball(BLACK, 0.75 - Math.abs(i - 1) * 0.02, 0.22 - i * 0.24, 0.04, 0.075);
      s.tube("#4aa8d8", [[0.4, 0.62, 0.42], [0.5, 0.6, -0.4], [-0.5, 0.62, -0.45], [-0.48, 0.62, 0.44], [0.4, 0.62, 0.42]], 0.1, { seg: 28 });
      s.tube("#4aa8d8", [[-0.5, 0.6, 0.3], [-0.78, 0.3, 0.36], [-0.86, -0.2, 0.3]], 0.09, { seg: 12 }); s.tube("#2f7ab0", [[-0.5, 0.58, 0.1], [-0.8, 0.2, 0.06], [-0.9, -0.1, -0.02]], 0.08, { seg: 12 });
      for (const z of [0.36, 0.0]) for (let i = 0; i < 3; i++) s.cone("#4aa8d8", [-0.88, -0.18, z - 0.02 + i * 0.04 - (z ? 0 : 0.08)], [-0.9, -0.36, z - 0.04 + i * 0.05 - (z ? 0 : 0.08)], 0.03, { seg: 5 });
    } },
    head: { at: [0, 3.55, 0], make(s) {
      s.ball("#ffffff", 0, 0, 0, [0.58, 0.55, 0.57]);
      for (const k of [-1, 1]) { s.ball(BLACK, 0.5, 0.1, 0.2 * k, [0.08, 0.1, 0.1]); s.ball("#8ff0ff", 0.56, 0.11, 0.2 * k, [0.03, 0.045, 0.045], { glow: true }); }
      brow(s, 0.53, 0.24, 0.2, { col: BLACK, w: 0.2, h: 0.06, a: 0.5 });
      s.cone("#ff8a2a", [0.5, 0.0, 0], [1.05, -0.06, 0], 0.11); for (const u of [0.25, 0.5]) s.ring("#d86a1a", 0.5 + u * 0.55, -0.03 * u, 0, 0.11 * (1 - u) + 0.01, 0.012, { r: [0, PI / 2, 0] });
      for (let i = -3; i <= 3; i++) s.ball(BLACK, 0.53 - Math.abs(i) * 0.012, -0.22 - Math.abs(i) * 0.02, i * 0.065, 0.035);
      bandage(s, 0, 0, 0, 0.56, [[0.35, -0.35, 0.03], [-0.5, 0.25, 0.025]]);
    } },
    hat: { at: [0, 4.0, 0], make(s) {
      s.lathe("#2a2150", [[0.001, 0], [0.52, 0], [0.55, 0.04], [0.5, 0.07], [0.001, 0.08]]);
      s.lathe("#34296a", [[0.33, 0.05], [0.36, 0.7], [0.34, 0.74], [0.001, 0.74]]);
      s.lathe("#d83f5c", [[0.335, 0.08], [0.345, 0.09], [0.35, 0.2], [0.34, 0.2]]); s.box(GOLD, 0.35, 0.14, 0, 0.03, 0.1, 0.1);
      s.ball(WHITE, 0.02, 0.75, 0, [0.3, 0.07, 0.3]); s.box("#5a4a8a", 0.33, 0.46, 0.14, 0.02, 0.16, 0.13, { r: [0, 0.4, 0.2] });
      for (const [x, z] of [[0.3, -0.12], [0.36, 0.14]]) s.box("#e6dccb", x + 0.01, 0.46, z * 0.9, 0.01, 0.02, 0.12, { r: [0, 0.4, 0.6] });
    } },
    armF: { at: [0.1, 2.75, 0.66], make(s) { s.cyl("#6b4630", [0, 0, 0], [0.55, 0.3, 0.32], 0.055, 0.035); s.cyl("#6b4630", [0.34, 0.19, 0.2], [0.44, 0.48, 0.18], 0.025); s.cyl("#6b4630", [0.42, 0.24, 0.24], [0.62, 0.2, 0.46], 0.02); s.ball("#3f8fd0", 0.62, 0.34, 0.36, [0.17, 0.15, 0.14]); s.ball("#3f8fd0", 0.66, 0.46, 0.3, [0.07, 0.09, 0.06]); } },
    armB: { at: [0.1, 2.75, -0.66], make(s) { s.cyl("#6b4630", [0, 0, 0], [0.5, 0.36, -0.3], 0.055, 0.035); s.cyl("#6b4630", [0.3, 0.22, -0.18], [0.36, 0.5, -0.16], 0.025); s.ball("#3f8fd0", 0.56, 0.4, -0.34, [0.17, 0.15, 0.14]); } },
  },

  /* ---------------------------------------------------------------------------------- the Fog Ferryman -- */
  // a hooded boatman standing in his skiff, a long oar, a lamp on a pole at the prow; in the hood, two lights
  ferryman: {
    boat: { at: [0, 0.06, 0], make(s) {
      s.lathe("#4a2e1c", [[0.001, -0.02], [0.3, 0.0], [0.5, 0.12], [0.58, 0.34], [0.6, 0.46], [0.53, 0.46], [0.5, 0.34], [0.42, 0.2], [0.2, 0.12], [0.001, 0.12]], { s: [2.6, 1, 1], seg: 30 });
      s.ring("#8a6a3a", 0, 0.46, 0, 0.565, 0.035, { r: [PI / 2, 0, 0], s: [2.6, 1, 1] }); s.ring("#3a2416", 0, 0.26, 0, 0.56, 0.02, { r: [PI / 2, 0, 0], s: [2.62, 1, 1] });
      for (const x of [-0.7, 0, 0.7]) s.box("#6a4a2a", x, 0.3, 0, 0.12, 0.04, 0.9);
      s.tube(WOOD, [[1.4, 0.4, 0], [1.6, 0.7, 0], [1.56, 1.0, 0]], 0.06, { seg: 10 }); s.ball(GOLD, 1.56, 1.02, 0, 0.06);
      s.tube(WOOD, [[-1.4, 0.4, 0], [-1.52, 0.6, 0], [-1.5, 0.76, 0]], 0.05, { seg: 8 });
      s.ring("#9aa8d0", 0, -0.04, 0, 0.66, 0.025, { r: [PI / 2, 0, 0], s: [2.7, 1, 1] }); s.ring("#7a88b8", 0, -0.04, 0, 0.76, 0.02, { r: [PI / 2, 0, 0], s: [2.6, 1, 1] });
    } },
    lamp: { at: [1.5, 0.95, 0], make(s) {
      s.cyl(WOOD, [0, 0, 0], [0.16, 1.0, 0], 0.035); s.cyl("#2c3468", [0.16, 1.0, 0], [0.4, 0.98, 0], 0.02); s.cyl("#2c3468", [0.4, 0.98, 0], [0.4, 0.86, 0], 0.012);
      s.box("#ffe6a0", 0.4, 0.7, 0, 0.18, 0.22, 0.18, { glow: true }); s.add(new T.ConeGeometry(0.17, 0.14, 4), "#2c3468", { p: [0.4, 0.86, 0], r: [0, PI / 4, 0] }); s.box("#2c3468", 0.4, 0.57, 0, 0.22, 0.03, 0.22);
      for (const [x, z] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) s.cyl("#2c3468", [0.4 + x, 0.58, z], [0.4 + x, 0.82, z], 0.014);
    } },
    body: { at: [-0.25, 0.42, 0], make(s) {
      s.lathe("#3b4466", [[0.001, 0], [0.46, 0], [0.48, 0.1], [0.4, 0.8], [0.34, 1.5], [0.36, 1.86], [0.2, 2.0], [0.001, 2.02]]);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.cone(i % 2 ? "#3b4466" : "#2e3654", [Math.cos(a) * 0.42, 0.14, Math.sin(a) * 0.42], [Math.cos(a) * 0.52, -0.1 - (i % 3) * 0.05, Math.sin(a) * 0.52], 0.09, { seg: 5 }); }
      s.ring("#a88a5a", 0, 1.0, 0, 0.37, 0.035, { r: [PI / 2, 0, 0] }); s.tube("#a88a5a", [[0.36, 1.0, 0.1], [0.44, 0.7, 0.16], [0.42, 0.5, 0.14]], 0.025, { seg: 8 }); s.ball("#a88a5a", 0.42, 0.48, 0.14, 0.04);
      s.ball("#465078", 0, 1.78, 0, [0.42, 0.22, 0.44]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; s.cone("#465078", [Math.cos(a) * 0.36, 1.72, Math.sin(a) * 0.38], [Math.cos(a) * 0.46, 1.5, Math.sin(a) * 0.46], 0.08, { seg: 4 }); }
    } },
    head: { at: [-0.2, 2.42, 0], make(s) {
      s.ball("#465078", -0.04, 0.24, 0, [0.36, 0.4, 0.36]); s.cone("#465078", [-0.22, 0.5, 0], [-0.52, 0.86, 0], 0.16, { seg: 8 });
      s.ball("#0a0c1a", 0.16, 0.18, 0, [0.2, 0.27, 0.23]);
      for (const k of [-1, 1]) s.ball("#ffe08a", 0.33, 0.24, 0.085 * k, [0.03, 0.05, 0.045], { glow: true });
      for (let i = 0; i < 6; i++) s.cone(i % 2 ? "#c8cad8" : "#aeb2c8", [0.24, 0.05, (i - 2.5) * 0.05], [0.3 + (i % 2) * 0.05, -0.4 - (i % 3) * 0.08, (i - 2.5) * 0.06], 0.06, { seg: 6 });
    } },
    oar: { at: [0.1, 1.9, 0.38], make(s) {
      s.cyl(WOOD, [-0.5, 1.2, 0], [0.68, -1.7, 0.08], 0.045); s.ball("#5a3a24", 0.72, -1.82, 0.08, [0.08, 0.24, 0.15]);
      s.pill("#3b4466", [-0.3, 0.1, -0.36], [-0.02, 0.06, 0], 0.09); s.pill("#3b4466", [-0.26, -0.24, -0.36], [0.18, -0.46, 0.04], 0.085);
      s.ball("#e6e0d0", -0.02, 0.06, 0.02, 0.085); s.ball("#e6e0d0", 0.2, -0.48, 0.05, 0.085);
    } },
  },

  /* -------------------------------------------------------------------------------- the Phantom Waiter -- */
  // a waiter long since passed on: tailcoat and a long white apron, a napkin over his arm, a silver tray held high
  waiter: {
    tail: { at: [0, 0.45, 0], make(s) { for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; s.cone(i % 2 ? "#d4d8ec" : "#b8bed8", [Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2], [Math.cos(a) * 0.3 - 0.14, -0.38 - (i % 3) * 0.08, Math.sin(a) * 0.28], 0.15, { seg: 6 }); } s.lathe("#e0e4f4", [[0.001, 0.0], [0.28, 0.02], [0.32, 0.24], [0.3, 0.42], [0.001, 0.44]]); } },
    body: { at: [0, 0.8, 0], make(s) {
      s.lathe("#1c1a2e", [[0.001, 0.36], [0.34, 0.36], [0.38, 0.6], [0.33, 1.06], [0.38, 1.38], [0.3, 1.52], [0.12, 1.58], [0.001, 1.59]]);
      s.box(WHITE, 0.33, 0.36, 0, 0.05, 1.12, 0.46, { r: [0, 0, 0.06] }); s.box("#e8e0d0", 0.36, 0.86, 0, 0.02, 0.05, 0.5, { r: [0, 0, 0.06] });
      s.box("#8a2a3c", 0.3, 1.18, 0, 0.1, 0.36, 0.26); for (let i = 0; i < 3; i++) s.ball(GOLD, 0.36, 1.06 + i * 0.1, 0, 0.022);
      s.box(WHITE, 0.3, 1.44, 0, 0.08, 0.2, 0.16); for (const k of [-1, 1]) { s.cone(BLACK, [0.36, 1.5, 0.1 * k], [0.36, 1.5, 0], 0.06, { seg: 8 }); s.box("#2a2650", 0.32, 1.28, 0.16 * k, 0.08, 0.42, 0.06, { r: [0.25 * k, 0, 0] }); s.cone("#1c1a2e", [-0.2, 0.7, 0.12 * k], [-0.46, 0.0, 0.16 * k], 0.13, { seg: 4 }); }
      s.ball(BLACK, 0.37, 1.5, 0, 0.035);
    } },
    head: { at: [0.02, 2.44, 0], make(s) {
      s.ball("#e8e4f4", 0, 0.24, 0, [0.26, 0.32, 0.25]);
      s.ball("#2a2440", -0.05, 0.42, 0, [0.26, 0.17, 0.27]); s.box("#4a4468", 0.02, 0.58, 0, 0.3, 0.015, 0.02);
      eyes(s, 0.21, 0.3, 0, 0.06, { gap: 0.1, col: "#3a2a6a" }); for (const k of [-1, 1]) s.box("#d0cce4", 0.25, 0.34, 0.1 * k, 0.03, 0.04, 0.09);
      s.box("#2a2440", 0.24, 0.42, 0.1, 0.03, 0.025, 0.1, { r: [-0.4, 0, 0] }); s.box("#2a2440", 0.24, 0.39, -0.1, 0.03, 0.025, 0.1);
      s.ball("#d8d0ec", 0.27, 0.22, 0, [0.07, 0.09, 0.05]);
      for (const k of [-1, 1]) s.tube("#2a2440", [[0.27, 0.13, 0], [0.29, 0.11, 0.09 * k], [0.25, 0.14, 0.19 * k], [0.21, 0.21, 0.21 * k], [0.22, 0.24, 0.17 * k]], 0.024, { seg: 14 });
      s.ball("#b8b0d8", 0.22, 0.04, 0, [0.05, 0.03, 0.08]);
    } },
    armF: { at: [0.02, 2.2, 0.34], make(s) { s.pill("#1c1a2e", [0, 0, 0], [0.1, 0.3, 0.12], 0.08); s.pill("#1c1a2e", [0.1, 0.3, 0.12], [0.18, 0.6, 0.14], 0.07); s.ring(WHITE, 0.18, 0.6, 0.14, 0.07, 0.025, { r: [PI / 2, 0, 0] }); s.ball(WHITE, 0.18, 0.68, 0.14, [0.11, 0.06, 0.1]); } },
    tray: { at: [0.18, 0.75, 0.14], parent: "armF", make(s) { s.cyl("#d8dce8", [0, -0.02, 0], [0, 0.02, 0], 0.5, 0.5, { seg: 28 }); s.ring("#f4f6ff", 0, 0.02, 0, 0.5, 0.03, { r: [PI / 2, 0, 0] }); } },
    cloche: { at: [0, 0.03, 0], parent: "tray", make(s) { s.lathe("#e8ecf6", [[0.4, 0], [0.38, 0.14], [0.3, 0.3], [0.12, 0.38], [0.001, 0.4]], { seg: 24 }); s.ring("#c9cfe0", 0, 0.01, 0, 0.4, 0.02, { r: [PI / 2, 0, 0] }); s.ball(GOLD, 0, 0.43, 0, 0.05); } },
    armB: { at: [0.02, 2.2, -0.34], make(s) { s.pill("#1c1a2e", [0, 0, 0], [0.04, -0.4, -0.06], 0.08); s.pill("#1c1a2e", [0.04, -0.4, -0.06], [0.36, -0.42, -0.08], 0.07); s.ball(WHITE, 0.44, -0.42, -0.08, [0.1, 0.06, 0.09]); s.box(WHITE, 0.2, -0.5, -0.1, 0.34, 0.03, 0.2, { r: [0, 0, 0] }); s.box(WHITE, 0.2, -0.62, -0.18, 0.3, 0.26, 0.02); s.box(WHITE, 0.2, -0.62, -0.02, 0.3, 0.26, 0.02); } },
  },
  ...PLANS6,
};

/* ---------------------------------------------------------------------------------------- how they move -- */
export const SCALE5 = { governess: 1.25, snowmummy: 0.98, ferryman: 1.38, waiter: 1.3, ...SCALE6 };
export const GHOSTLY5 = { waiter: 0.86, ferryman: 1, ...GHOSTLY6 };
export const TURN5 = { ...TURN6 };
const tintBy = (t, M, col, k) => t.body.emissive.add(M.col(col).multiplyScalar(k));
// open (winding her key, holding out his tray, arguing, holding a pause): a golden edge, and gold in the air
function open(a, t, f, M) {
  const B = a.boss;
  if (!B || !(B.take > 1) || a.dead >= 0) return;
  t.edge.uniforms.col.value.set("#ffd86a"); t.edge.uniforms.w.value = 0.075 + Math.sin(f.t * 9) * 0.02;
  tintBy(t, M, "#ffcf5a", 0.08 + Math.sin(f.t * 9) * 0.04);
  if (f.dt > 0 && Math.random() < 0.5) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.6, 0.4 + Math.random() * a.tall * 0.01, M.wz(a.z) + 0.4, { vy: 1.2, s: 0.3, col: Math.random() < 0.5 ? "#ffd86a" : "#fff3c0", life: 0.7 });
}
// the end: round and round, and down
function spinDown(a, t, f, k = 1) { const end = a.dead, spin = smooth(clamp(end / 0.5)) * (1 - smooth(clamp((end - 2.4) / 0.6))); t.yaw = (t.yaw || 0) + spin * f.dt * 14 * k; t.root.rotation.y = t.yaw; return smooth(clamp((end - 0.4) / 2.4)); }

export const CAST5 = {
  governess(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, mv = Math.abs(a.vx) > 6, end = a.dead >= 0 ? a.dead : 0;
    const wind = !!(B && B.winding > 0), spring = B ? B.spring ?? 1 : 1, low = clamp(1 - spring / 0.22), doing = B && B.doing, fwd = Math.sign(a.vx) * a.face;
    a.keyA = (a.keyA || 0) + f.dt * (end ? 0.4 : wind ? 11 : 0.5 + spring * 2.4);
    J.key.rotation.x = -a.keyA;
    t.root.position.y = mv ? Math.abs(Math.sin(tt * 24)) * 0.012 : 0;
    J.skirt.rotation.z = (mv ? -0.05 * fwd : 0) + Math.sin(tt * 1.8) * 0.012;
    J.body.rotation.set(0, Math.sin(tt * 0.9) * 0.08, (mv ? -0.06 * fwd : 0) + low * 0.22 - (wind ? 0.1 : 0));
    J.head.rotation.set(Math.sin(tt * 1.3) * 0.05, Math.sin(tt * 0.7) * 0.14 - (wind ? 0.6 : 0), -low * 0.35 + (wind ? 0.2 : 0) + Math.sin(tt * 2.1) * 0.03);
    J.head.position.y = rest(J.head).y - low * 0.06;
    // the ruler: wagged at you through a lesson, raised and brought down for a rap
    a.rapT = doing === "rap" ? 0.22 : Math.max(-1, (a.rapT ?? -1) - f.dt);
    let rz = 0.1 + Math.sin(tt * 1.7) * 0.06 - low * 0.3;
    if (doing === "lesson") rz = 0.4 + p * 0.8 + Math.sin(tt * 16) * 0.16 * p;
    if (doing === "rap") rz = 0.3 + smooth(p) * 2.1;
    else if (a.rapT > 0) rz = -0.35;
    J.armF.rotation.set(doing === "rap" ? -0.2 * p : 0, 0, rz);
    // winding her own key: an arm round to her back
    const wk = wind ? 1 : 0; a.wk = (a.wk || 0) + (wk - (a.wk || 0)) * Math.min(1, f.dt * 8);
    J.armB.rotation.set(-0.8 * a.wk + Math.sin(tt * 10) * 0.1 * a.wk, 0, -0.95 * a.wk + Math.sin(tt * 1.5) * 0.05 * (1 - a.wk) - low * 0.2);
    if (B) tintBy(t, M, "#ff4a6a", a.rage * (0.06 + Math.sin(tt * 6) * 0.03));
    if (f.dt > 0 && wind && Math.random() < 0.6) { J.key.getWorldPosition(M.tmp); M.dust(M.tmp.x, M.tmp.y + (Math.random() - 0.5) * 0.3, M.tmp.z, { vx: (Math.random() - 0.5) * 2, vy: 0.8, s: 0.26, col: Math.random() < 0.5 ? "#ffd86a" : "#ffffff", life: 0.45 }); }
    if (f.dt > 0 && low > 0.5 && Math.random() < 0.08) { J.key.getWorldPosition(M.tmp); M.dust(M.tmp.x, M.tmp.y, M.tmp.z, { vy: -0.6, g: 2, s: 0.2, col: "#8a92c8", life: 0.6 }); }
    open(a, t, f, M);
    if (end) {                                              // her spring runs down for good: round, slower, and down
      const k = spinDown(a, t, f, 0.8); t.root.scale.y *= 1 - k * 0.3; J.head.rotation.z = -0.6 * k; J.armF.rotation.z = -0.4 * k; J.armB.rotation.z = -0.3 * k; J.key.rotation.x = -a.keyA - end * (6 - end);
      if (f.dt > 0 && Math.random() < 0.5) { J.key.getWorldPosition(M.tmp); M.dust(M.tmp.x, M.tmp.y, M.tmp.z, { vx: (Math.random() - 0.5) * 3, vy: 1.5, g: 3, s: 0.3, col: ["#ffd86a", "#c9962c", "#ffffff"][Math.floor(Math.random() * 3)], life: 0.7 }); }
    }
  },
  snowmummy(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, end = a.dead >= 0 ? a.dead : 0, doing = B && B.doing;
    const enter = !!(B && B.state === "enter"), up = enter ? smooth(B.up || 0) : 1, split = !!(B && B.balls), air = a.y > 4, rolling = doing === "roll" && Math.abs(a.vx) > 150 && !air;
    const all = ["base", "face2", "mid", "head", "hat", "armF", "armB"];
    for (const n of all) { J[n].visible = true; J[n].scale.setScalar(1); J[n].position.copy(rest(J[n])); J[n].rotation.set(0, 0, 0); }
    if (split) {
      // one ball of three, and the hat: only this one is hurt
      const r = [1, 0.8, 0.62][B.size | 0];
      for (const n of ["mid", "head", "armF", "armB"]) J[n].visible = false;
      for (const n of ["base", "face2"]) { J[n].scale.setScalar(r); J[n].position.y = r * 0.98; }
      J.base.rotation.z = Math.sin(tt * 2.6) * 0.04; J.face2.rotation.z = J.base.rotation.z;
      const wob = B.wobble || 0;
      J.hat.position.y = r * 1.86 + Math.abs(Math.sin(tt * 16)) * 0.16 * wob; J.hat.rotation.set(Math.sin(tt * 23) * 0.3 * wob, 0, -0.12 + Math.sin(tt * 19) * 0.35 * wob);
      if (f.dt > 0 && wob > 0.3 && Math.random() < 0.4) M.dust(M.wx(a.x), (a.y * 0.01) + r * 1.3, M.wz(a.z) + 0.3, { vx: (Math.random() - 0.5) * 2, vy: 1, s: 0.24, col: "#ffd86a", life: 0.5 });
    } else {
      J.face2.visible = false;
      // rolled in as one great ball; it stands up out of itself
      const ball = enter && up < 1, k = ball ? up : 1;
      a.spinA = (a.spinA || 0) + f.dt * (ball ? 7 : rolling ? Math.abs(a.vx) * 0.012 : 0) * (ball ? 1 : 1);
      J.base.rotation.z = -a.spinA; if (ball) J.base.scale.setScalar(1 + 0.2 * (1 - k));
      for (const [n, from] of [["mid", 1.0], ["head", 1.2]]) { J[n].position.y = lerp(from, rest(J[n]).y, k); J[n].scale.setScalar(lerp(0.2, 1, k)); J[n].visible = k > 0.02; }
      for (const n of ["armF", "armB"]) J[n].visible = k > 0.85;
      J.hat.position.y = lerp(1.9, rest(J.hat).y, k); J.hat.visible = k > 0.15;
      // rolling at you: everything leans in, the arms fly back
      const lean = rolling ? 0.32 : doing === "roll" ? 0.12 * p : 0;
      J.mid.rotation.z = -lean * 0.6 + Math.sin(tt * 1.6) * 0.03; J.head.rotation.set(Math.sin(tt * 1.1) * 0.08, Math.sin(tt * 0.7) * 0.2, -lean + Math.sin(tt * 1.6 + 0.5) * 0.04); J.hat.rotation.z = -0.12 - lean * 1.3 + Math.sin(tt * 2.2) * 0.05;
      J.mid.position.x = rest(J.mid).x + lean * 0.4; J.head.position.x = rest(J.head).x + lean * 0.9; J.hat.position.x = rest(J.hat).x + lean * 1.1;
      // a lob: the mitten scoops back and flings
      const scoop = doing === "lob" ? p : 0;
      J.armF.rotation.set(0, 0, -0.9 * scoop + Math.sin(tt * 1.9) * 0.08 + (rolling ? -0.8 : 0)); J.armB.rotation.set(0, 0, -0.6 * scoop - Math.sin(tt * 1.9) * 0.08 + (rolling ? -0.8 : 0));
      if (f.dt > 0 && (rolling || (ball && f.dt > 0))) for (let i = 0; i < 2; i++) M.dust(M.wx(a.x) - a.face * 0.5, 0.1, M.wz(a.z) + (Math.random() - 0.5) * 0.8, { vx: -a.face * 1.6, vy: 1 + Math.random(), g: 3, s: 0.36, col: Math.random() < 0.6 ? "#ffffff" : "#bfe0ff", life: 0.6 });
    }
    t.root.rotation.z = air ? Math.sin(tt * 10) * 0.2 : 0;
    if (B) tintBy(t, M, "#5ac8ff", a.rage * (0.06 + Math.sin(tt * 6) * 0.03));
    if (f.dt > 0 && Math.random() < 0.08) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 2, 3 + Math.random() * 2, M.wz(a.z) + 0.3, { vy: -0.6, vx: (Math.random() - 0.5) * 0.3, g: 0, s: 0.2, col: "#ffffff", life: 2, drag: 0.1 });
    if (end) {                                              // it melts, and only a hat is left
      const k = smooth(clamp(end / 2.6)); t.root.scale.y *= 1 - k * 0.78; t.root.scale.x *= 1 + k * 0.35; t.root.scale.z *= 1 + k * 0.35;
      J.hat.position.y += k * 0.6; J.hat.rotation.z = -0.12 - k * 0.5;
      if (f.dt > 0) for (let i = 0; i < 2; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.8, 0.1 + Math.random() * 1.5 * (1 - k), M.wz(a.z) + 0.3, { vy: -1, g: 2, s: 0.3, col: i ? "#bfe0ff" : "#ffffff", life: 0.8 });
    }
  },
  ferryman(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, mv = Math.abs(a.vx) > 30, fast = Math.abs(a.vx) > 300, end = a.dead >= 0 ? a.dead : 0, doing = B && B.doing;
    const fade = B ? B.fade || 0 : 0, lampsOut = !!(B && B.lamps && B.lamps.length);
    t.alpha = clamp(1 - fade * 0.92 - (end ? smooth(clamp(end / 2.6)) * 0.9 : 0), 0.05, 1);
    // the boat rides on the fog; poling, he leans into it
    t.root.position.y = 0.04 + Math.sin(tt * 1.4) * 0.05; t.root.rotation.z = Math.sin(tt * 1.1) * 0.025 + (fast ? -0.06 : 0); t.root.rotation.x = Math.sin(tt * 0.9) * 0.03;
    a.pole = (a.pole || 0) + f.dt * (fast ? 7 : mv ? 3 : 0.8);
    const push = fast ? Math.sin(a.pole) : mv ? Math.sin(a.pole) * 0.7 : Math.sin(a.pole) * 0.15, aim = doing === "lamp" && !fast ? p : 0;
    J.oar.rotation.set(0, 0, push * 0.32 - aim * 0.25); J.oar.position.x = rest(J.oar).x + push * 0.12;
    J.body.rotation.z = -push * 0.08 - (fast ? 0.12 : 0) - aim * 0.1; J.head.rotation.set(Math.sin(tt * 0.8) * 0.06, Math.sin(tt * 0.5) * 0.25 * (1 - aim), -push * 0.06 - aim * 0.15);
    J.lamp.visible = !lampsOut; J.lamp.rotation.z = Math.sin(tt * 2) * 0.06;
    if (B) tintBy(t, M, "#ffcf6a", a.rage * (0.05 + Math.sin(tt * 4) * 0.03));
    if (f.dt > 0 && Math.random() < (fast ? 1 : 0.35)) for (let i = 0; i < (fast ? 3 : 1); i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 3.2, 0.1 + Math.random() * 0.3, M.wz(a.z) + (Math.random() - 0.5) * 1.2, { vx: fast ? -Math.sign(a.vx) * 2 : (Math.random() - 0.5) * 0.4, vy: 0.2, s: 0.7 + Math.random() * 0.5, col: Math.random() < 0.5 ? "#8a90b8" : "#5c6290", life: 1.1, drag: 0.6 });
    if (end) { const k = smooth(clamp(end / 2.8)); t.root.position.y -= k * 1.2; J.lamp.visible = false; if (f.dt > 0) for (let i = 0; i < 3; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 3, 0.2 + Math.random(), M.wz(a.z) + 0.3, { vy: 0.4, s: 0.8, col: "#8a90b8", life: 1.2, drag: 0.6 }); }
  },
  waiter(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, end = a.dead >= 0 ? a.dead : 0, doing = B && B.doing;
    const tip = !!(B && B.tipping > 0), bow = B ? clamp((B.bow || 0) / 0.5) : 0, g = f.game;
    a.tipK = (a.tipK || 0) + ((tip ? 1 : 0) - (a.tipK || 0)) * Math.min(1, f.dt * 7);
    const flying = !!(g && g.spells.some((s) => s.look === "tray" && s.from === a.id)), toss = doing === "tip" && !tip && B.toss ? p : 0;
    t.alpha = 0.9 + Math.sin(tt * 3.1 + a.seed) * 0.06 - (end ? smooth(clamp(end / 2.6)) * 0.85 : 0);
    t.root.position.y = 0.1 + Math.sin(tt * 2) * 0.06; t.root.rotation.z = clamp(-a.vx * 0.0012 * a.face, -0.12, 0.12);
    J.tail.rotation.z = Math.sin(tt * 3) * 0.12; J.tail.scale.set(1, 1 + Math.sin(tt * 4) * 0.06, 1);
    J.body.rotation.z = -bow * 0.55 + Math.sin(tt * 1.4) * 0.02; J.head.rotation.set(Math.sin(tt * 1.1) * 0.05, Math.sin(tt * 0.6) * 0.15, -bow * 0.3 + a.tipK * 0.1 + Math.sin(tt * 1.7) * 0.03);
    J.head.position.x = rest(J.head).x + bow * 0.5; J.head.position.y = rest(J.head).y - bow * 0.28;
    // the tray: held high; held out for a tip; flung at you
    J.armF.rotation.set(0, 0, -a.tipK * 0.95 - toss * 0.5 + Math.sin(tt * 1.6) * 0.04);
    J.tray.rotation.set(0, toss * 9 * tt, a.tipK * 0.95 + toss * 0.5); J.tray.visible = !flying;
    J.armF.position.x = rest(J.armF).x + bow * 0.4; J.armF.position.y = rest(J.armF).y - bow * 0.22;
    J.armB.position.x = rest(J.armB).x + bow * 0.4; J.armB.position.y = rest(J.armB).y - bow * 0.22; J.armB.rotation.z = bow * 0.6 + Math.sin(tt * 1.3) * 0.04;
    // the cloche lifted: cups come out from under it
    const serve = doing === "serve" ? p : 0;
    J.cloche.position.y = rest(J.cloche).y + serve * 0.34; J.cloche.rotation.z = serve * 0.55; J.cloche.position.x = rest(J.cloche).x - serve * 0.12;
    if (B) tintBy(t, M, "#ff6a8a", a.rage * (0.06 + Math.sin(tt * 5) * 0.03));
    if (f.dt > 0 && serve > 0.3 && Math.random() < 0.5) { J.tray.getWorldPosition(M.tmp); M.dust(M.tmp.x + (Math.random() - 0.5) * 0.3, M.tmp.y + 0.2, M.tmp.z, { vy: 0.9, s: 0.34, col: "#e8e0f0", life: 0.8, drag: 0.4 }); }
    if (f.dt > 0 && Math.random() < 0.06) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 0.8, 0.3 + Math.random() * 0.6, M.wz(a.z) + 0.2, { vy: 0.4, s: 0.26, col: "#c9d0f0", life: 0.9 });
    open(a, t, f, M);
    if (end) { const k = smooth(clamp(end / 2.6)); t.root.position.y += k * 1.6; J.armB.rotation.z = 1.0 * k; J.body.rotation.z = -0.5 * Math.sin(k * PI); }
  },
  ...CAST6,
};
