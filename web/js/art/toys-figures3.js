// LAMPLIT TOYS, the third box: blue rats, flute archers, knights on toy horses, those who
// are still to be converted, a tin bird, the priest, and the keeper of the toy shop.
import { TAU, PI } from "./kit.js";
import { T } from "./toys-kit.js";
import { PLANS, eyes, WHITE, BLACK, GOLD, WOOD } from "./toys-figures.js";
import { PLANS2 } from "./toys-figures2.js";
import { WIZARDS } from "./toys-wizards.js";

const key = (at, k = 1) => ({ at, make(s) { s.cyl(GOLD, [0, 0, 0], [-0.13 * k, 0, 0], 0.026 * k); s.ring(GOLD, -0.2 * k, 0.085 * k, 0, 0.066 * k, 0.025 * k, { r: [0, PI / 2, 0] }); s.ring(GOLD, -0.2 * k, -0.085 * k, 0, 0.066 * k, 0.025 * k, { r: [0, PI / 2, 0] }); } });
// the same toy in other paint
const paint = (plan, map) => Object.fromEntries(Object.entries(plan).map(([n, j]) => [n, { ...j, make(s) { const a = s.l.length; j.make(s); for (let i = a; i < s.l.length; i++) s.l[i].col = map[s.l[i].col] || s.l[i].col; } }]));
const RED = { "#2fae6a": "#b23350", "#46e08a": "#ff8fa8", "#1f9a58": "#7a1f3c", "#1f7a4a": "#5a1428", "#8ff0b8": "#ffb4c4" };
export const PLANS3 = {};
// the pink mouse's cousin, with a little flute and a beret
PLANS3.bluerat = {
  ...paint(PLANS.mouse, { "#ff8fb1": "#7fb4ff", "#e0668f": "#4f86e0", "#ffd6e0": "#d6e8ff", "#b4486f": "#2f5fb4", "#ffc2d4": "#c2dcff", "#5a1f3d": "#1b2a58" }),
  arm: { at: [0.14, 0.44, 0.16], make(s) { s.ball("#7fb4ff", 0, 0, 0, 0.075); s.ball("#7fb4ff", 0.28, 0.02, -0.04, 0.07); s.cyl("#e8c46a", [0.04, 0.02, -0.06], [0.74, 0.04, -0.1], 0.036); for (let i = 0; i < 4; i++) s.ball("#8a5a1c", 0.24 + i * 0.11, 0.062, -0.075, 0.02); s.ring("#b9791a", 0.72, 0.04, -0.1, 0.038, 0.014, { r: [0, PI / 2, 0] }); } },
  beret: { at: [-0.02, 0.34, 0], parent: "head", make(s) { s.ball("#c8323f", -0.04, 0.02, 0, [0.21, 0.075, 0.21]); s.cyl("#8f1f3c", [-0.05, 0.08, 0], [-0.06, 0.14, 0], 0.016); } },
};
// a flute player in a feathered cap: the flute is no use for dancing
PLANS3.archer = {
  legL: { at: [0, 0.42, 0.1], make(s) { s.cyl("#e8dcc0", [0, 0, 0], [0, -0.28, 0], 0.06); s.ball("#5a4030", 0.07, -0.36, 0, [0.15, 0.07, 0.08]); s.cone("#5a4030", [0.16, -0.36, 0], [0.28, -0.3, 0], 0.045); } },
  legR: { at: [0, 0.42, -0.1], make(s) { s.cyl("#e8dcc0", [0, 0, 0], [0, -0.28, 0], 0.06); s.ball("#5a4030", 0.07, -0.36, 0, [0.15, 0.07, 0.08]); s.cone("#5a4030", [0.16, -0.36, 0], [0.28, -0.3, 0], 0.045); } },
  body: { at: [0, 0.38, 0], make(s) { s.lathe("#2fae6a", [[0.001, 0], [0.26, 0], [0.28, 0.05], [0.17, 0.26], [0.2, 0.48], [0.12, 0.54], [0.001, 0.55]]); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.cone("#1f9a58", [Math.cos(a) * 0.24, 0.04, Math.sin(a) * 0.24], [Math.cos(a) * 0.3, -0.12, Math.sin(a) * 0.3], 0.085, { seg: 4 }); } s.ring("#e8c46a", 0, 0.25, 0, 0.18, 0.03, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 3; i++) s.ball("#e8c46a", 0.19, 0.32 + i * 0.07, 0, 0.024); } },
  quiver: { at: [-0.2, 0.66, 0.08], make(s) { s.cyl("#8a5630", [0.06, -0.2, 0], [-0.08, 0.22, 0], 0.075); for (const d of [-0.03, 0.03]) { s.cyl("#e8dcc0", [-0.07, 0.2, d], [-0.13, 0.38, d], 0.012); s.ball("#8ff0b8", -0.135, 0.4, d, [0.03, 0.05, 0.02]); } } },
  head: { at: [0, 0.94, 0], make(s) { s.ball("#ffd9b8", 0, 0.18, 0, [0.22, 0.22, 0.21]); eyes(s, 0.17, 0.22, 0, 0.066, { gap: 0.09 }); s.cone("#ffc9a0", [0.18, 0.16, 0], [0.34, 0.13, 0], 0.05); for (const k of [-1, 1]) { s.ball("#ff9a88", 0.17, 0.1, 0.12 * k, [0.03, 0.04, 0.045]); s.cone("#ffd9b8", [0, 0.2, 0.18 * k], [-0.06, 0.28, 0.34 * k], 0.06, { seg: 6 }); s.ball("#c9862c", -0.1, 0.12, 0.15 * k, [0.12, 0.16, 0.08]); } s.ball("#c9862c", -0.1, 0.22, 0, [0.16, 0.18, 0.19]);
    s.cone("#1f9a58", [0.02, 0.32, 0], [-0.3, 0.6, 0], 0.22); s.lathe("#2fae6a", [[0.001, 0.28], [0.3, 0.28], [0.32, 0.31], [0.22, 0.36], [0.001, 0.38]]); s.ball("#ff8f6a", -0.02, 0.44, 0.17, [0.2, 0.05, 0.02]); } },
  flute: { at: [0.2, 1.02, 0.02], make(s) { s.cyl(WOOD, [0, 0, 0], [0.78, -0.06, 0], 0.036); for (let i = 0; i < 5; i++) s.ball("#3a2010", 0.26 + i * 0.1, 0.02 - i * 0.008, 0.02, 0.018); s.ring(GOLD, 0.06, -0.004, 0, 0.038, 0.014, { r: [0, PI / 2, 0] }); s.ring(GOLD, 0.74, -0.058, 0, 0.04, 0.016, { r: [0, PI / 2, 0] }); } },
  armF: { at: [0.06, 0.86, 0.2], make(s) { s.pill("#2fae6a", [0, 0, 0], [0.28, 0.06, -0.06], 0.065); s.ball("#ffd9b8", 0.38, 0.1, -0.1, 0.07); } },
  armB: { at: [0.06, 0.86, -0.2], make(s) { s.pill("#1f9a58", [0, 0, 0], [0.42, 0.04, 0.1], 0.065); s.ball("#ffd9b8", 0.54, 0.08, 0.14, 0.07); } },
};
// a knight on a toy horse: wheels, a colander and a very long spoon
PLANS3.knight = {
  wheels: { at: [0, 0.16, 0], make(s) { for (const x of [-0.46, 0.46]) for (const z of [-0.24, 0.24]) { s.cyl("#c8323f", [x, 0, z - 0.04], [x, 0, z + 0.04], 0.16, 0.16, { seg: 18 }); s.cyl(GOLD, [x, 0, z - 0.06], [x, 0, z + 0.06], 0.05, 0.05, { seg: 10 }); } for (const x of [-0.46, 0.46]) s.cyl("#5a4030", [x, 0, -0.26], [x, 0, 0.26], 0.03); s.box("#e8c46a", 0, 0.12, 0, 1.2, 0.07, 0.36); } },
  horse: { at: [0, 0.3, 0], make(s) { for (const [x, z] of [[0.34, 0.12], [0.34, -0.12], [-0.34, 0.12], [-0.34, -0.12]]) s.cyl("#e9dfc8", [x, 0, z], [x * 0.92, 0.4, z], 0.07, 0.09); s.pill("#f3ead8", [-0.3, 0.52, 0], [0.3, 0.54, 0], 0.23); for (let i = 0; i < 4; i++) s.tube("#8a5630", [[-0.5, 0.6, (i - 1.5) * 0.05], [-0.7, 0.56, (i - 1.5) * 0.08], [-0.78, 0.3, (i - 1.5) * 0.09]], 0.045, { seg: 10 }); s.ball("#2fae6a", 0, 0.62, 0, [0.28, 0.16, 0.25]); s.ring("#e8c46a", 0, 0.5, 0, 0.245, 0.024, { r: [0, PI / 2, 0] }); } },
  neck: { at: [0.34, 0.92, 0], make(s) { s.pill("#f3ead8", [-0.02, -0.08, 0], [0.16, 0.28, 0], 0.14); s.pill("#f3ead8", [0.16, 0.32, 0], [0.4, 0.18, 0], 0.115); s.ball("#f0b8a8", 0.46, 0.15, 0, [0.09, 0.09, 0.1]); for (const k of [-1, 1]) { s.cone("#f3ead8", [0.1, 0.4, 0.07 * k], [0.06, 0.6, 0.1 * k], 0.05); s.ball(WHITE, 0.26, 0.34, 0.09 * k, [0.06, 0.08, 0.05]); s.ball(BLACK, 0.3, 0.34, 0.11 * k, [0.03, 0.045, 0.03]); } for (let i = 0; i < 6; i++) s.ball("#8a5630", -0.1 + (i / 5) * 0.2, 0.0 + (i / 5) * 0.46, i % 2 ? 0.03 : -0.03, [0.09, 0.08, 0.07]); s.tube("#1f9a58", [[0.3, 0.2, 0.12], [0.1, 0.06, 0.2], [-0.2, 0.1, 0.18]], 0.016, { seg: 10 }); } },
  rider: { at: [-0.02, 0.98, 0], make(s) { s.lathe("#c9d2e4", [[0.001, 0], [0.2, 0], [0.21, 0.06], [0.23, 0.26], [0.14, 0.42], [0.001, 0.43]]); s.ring("#2fae6a", 0, 0.1, 0, 0.215, 0.035, { r: [PI / 2, 0, 0] }); s.star("#e8c46a", 0.22, 0.24, 0, 0.1, 0.03, { r: [0, PI / 2, 0] }); for (const k of [-1, 1]) { s.pill("#aeb9d0", [0.02, 0.0, 0.2 * k], [0.12, -0.26, 0.26 * k], 0.075); s.ball("#5a4030", 0.18, -0.32, 0.27 * k, [0.11, 0.06, 0.07]); s.ball("#dfe6f4", 0, 0.36, 0.22 * k, [0.11, 0.09, 0.1]); } } },
  head: { at: [0, 1.46, 0], make(s) { s.ball("#ffd9b8", 0, 0.12, 0, [0.2, 0.19, 0.19]); eyes(s, 0.15, 0.14, 0, 0.058, { gap: 0.08 }); for (const k of [-1, 1]) s.tube("#e8c46a", [[0.18, 0.05, 0], [0.22, 0.02, 0.08 * k], [0.15, 0.08, 0.18 * k]], 0.03, { seg: 8 }); s.add(new T.SphereGeometry(0.25, 20, 12, 0, TAU, 0, PI / 2), "#c9d2e4", { p: [0, 0.16, 0] }); s.ring("#eef4ff", 0, 0.17, 0, 0.25, 0.03, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, y = 0.24 + (i % 2) * 0.07, r = i % 2 ? 0.2 : 0.235; s.ball("#5a6a94", Math.cos(a) * r, y, Math.sin(a) * r, 0.022); } for (const k of [-1, 1]) s.ring("#aeb9d0", 0, 0.16, 0.28 * k, 0.06, 0.018, { r: [PI / 2, 0, 0] }); s.ball("#46e08a", -0.04, 0.5, 0, [0.07, 0.16, 0.06]); s.ball("#2fae6a", -0.12, 0.6, 0, [0.1, 0.09, 0.06]); } },
  lance: { at: [0.1, 1.22, 0.28], make(s) { s.ball("#ffd9b8", 0, 0, 0, 0.075); s.cyl(WOOD, [-0.4, -0.04, 0], [0.86, 0.06, 0], 0.035); s.ball("#cfd6e4", 1.0, 0.075, 0, [0.16, 0.05, 0.1]); s.cone("#e8c46a", [0.14, 0.005, 0], [0.34, 0.02, 0], 0.1); s.box("#2fae6a", 0.56, -0.06, 0, 0.24, 0.2, 0.02); } },
  shieldarm: { at: [0.06, 1.2, -0.26], make(s) { s.ball("#2fae6a", 0.14, -0.06, 0, [0.05, 0.22, 0.2]); s.ring("#e8c46a", 0.14, -0.06, 0, 0.21, 0.024, { r: [0, PI / 2, 0] }); s.star("#e8c46a", 0.19, -0.06, 0, 0.1, 0.02, { r: [0, PI / 2, 0] }); } },
};
// who is still to be converted: the same in crimson
for (const k of ["swordsman", "archer", "knight"]) PLANS3["wild" + k] = paint(k === "swordsman" ? PLANS2.swordsman : PLANS3[k], RED);
// a bird of tin
PLANS3.bird = {
  body: { at: [0, 0, 0], make(s) { s.ball("#5fc8e0", 0, 0, 0, [0.21, 0.17, 0.17]); s.ball("#e6f6ff", 0.06, -0.05, 0, [0.15, 0.12, 0.14]); for (const x of [-0.1, 0.02]) s.ring("#2f7fa8", x, 0, 0, 0.168, 0.014, { r: [0, PI / 2, 0] }); s.box("#2f7fa8", -0.26, 0.02, 0, 0.2, 0.03, 0.14, { r: [0, 0, -0.3] }); for (const k of [-1, 1]) s.cyl(GOLD, [0.0, -0.15, 0.06 * k], [0.02, -0.24, 0.06 * k], 0.014); } },
  key: key([-0.1, 0.16, 0], 0.7),
  head: { at: [0.17, 0.13, 0], make(s) { s.ball("#5fc8e0", 0, 0.04, 0, 0.13); s.cone(GOLD, [0.1, 0.03, 0], [0.26, 0.01, 0], 0.045); for (const k of [-1, 1]) { s.ball(WHITE, 0.07, 0.07, 0.075 * k, 0.045); s.ball(BLACK, 0.1, 0.07, 0.09 * k, 0.024); } for (const [x, y] of [[-0.02, 0.17], [-0.07, 0.15], [0.03, 0.16]]) s.cone("#ff8f6a", [x, y - 0.03, 0], [x - 0.03, y + 0.08, 0], 0.025, { seg: 5 }); } },
  wingA: { at: [0, 0.05, 0.13], make(s) { s.ball("#2f7fa8", -0.03, 0, 0.11, [0.13, 0.025, 0.13]); s.ball("#8fe0f0", -0.02, 0.01, 0.08, [0.09, 0.02, 0.08]); for (let i = 0; i < 3; i++) s.ball("#2f7fa8", -0.1 - i * 0.03, 0, 0.12 + i * 0.05, [0.07, 0.018, 0.05]); } },
  wingB: { at: [0, 0.05, -0.13], make(s) { s.ball("#2f7fa8", -0.03, 0, -0.11, [0.13, 0.025, 0.13]); s.ball("#8fe0f0", -0.02, 0.01, -0.08, [0.09, 0.02, 0.08]); for (let i = 0; i < 3; i++) s.ball("#2f7fa8", -0.1 - i * 0.03, 0, -0.12 - i * 0.05, [0.07, 0.018, 0.05]); } },
};
// THE PRIEST: shaped like the bell he rings, with an organ on his head
const W1 = WIZARDS[1].plan;
export const PRIEST = {
  n: 8, name: "Brother Anselm", line: "Shaped like the bell he rings, with an organ on his head; he never fights them, he sings them round", scale: 1.06, hold: { ...WIZARDS[1].hold, at: [0.42, 0.66, 0.4] },
  pose(J, w, t) {
    const sing = Math.max(w.cast, w.gather * 0.6);
    J.mouth.scale.set(1, 0.4 + sing * 1.5, 0.7 + sing * 0.5); J.pipes.position.y = 0.4 + sing * 0.05; J.pipes.rotation.x = Math.sin(t * 3) * 0.03;
    J.body.rotation.z = Math.sin(t * 2.4) * 0.05 * (1 + sing); J.head.rotation.x = Math.sin(t * 2.4) * 0.1;
    J.book.rotation.z = -0.35 + Math.sin(t * 1.8) * 0.04; J.stole.rotation.z = Math.sin(t * 2.4 + 0.6) * 0.06;
  },
  plan: {
    legL: { at: [0.06, 0.1, 0.16], make: (s) => s.ball("#5a3018", 0.14, -0.05, 0, [0.17, 0.07, 0.1]) }, legR: { at: [0.06, 0.1, -0.16], make: (s) => s.ball("#5a3018", 0.14, -0.05, 0, [0.17, 0.07, 0.1]) },
    body: { at: [0, 0.06, 0], make(s) { s.lathe("#fff4dc", [[0.001, 0], [0.56, 0], [0.6, 0.06], [0.5, 0.22], [0.38, 0.5], [0.32, 0.8], [0.22, 1.0], [0.001, 1.04]]); s.ring(GOLD, 0, 0.05, 0, 0.585, 0.045, { r: [PI / 2, 0, 0] }); s.ring("#8a5ac0", 0, 0.26, 0, 0.475, 0.03, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.ball(WHITE, Math.cos(a) * 0.24, 1.0, Math.sin(a) * 0.24, [0.1, 0.06, 0.1]); } s.ring(WHITE, 0, 1.0, 0, 0.2, 0.07, { r: [PI / 2, 0, 0] }); } },
    stole: { at: [0.08, 1.0, 0], make(s) { for (const k of [-1, 1]) { s.box("#8a5ac0", 0.3, -0.36, 0.15 * k, 0.04, 0.72, 0.13, { r: [0, 0, 0.34] }); s.ball(GOLD, 0.35, -0.42, 0.16 * k, [0.02, 0.045, 0.055]); s.box(GOLD, 0.37, -0.36, 0.19 * k, 0.02, 0.14, 0.018, { r: [0, 0, 0.3] }); for (let i = 0; i < 3; i++) s.cyl(GOLD, [0.42, -0.7, (0.11 + i * 0.04) * k], [0.43, -0.78, (0.11 + i * 0.04) * k], 0.012); } } },
    head: { at: [0.02, 1.1, 0], make(s) { s.ball("#f3c9a0", 0, 0.2, 0, [0.33, 0.3, 0.32]); s.ball("#f0a890", 0.33, 0.17, 0, [0.09, 0.08, 0.08]); for (const k of [-1, 1]) { s.ball("#f08a78", 0.23, 0.1, 0.2 * k, [0.05, 0.06, 0.07]); s.tube("#3a1c10", [[0.27, 0.27, 0.07 * k], [0.3, 0.3, 0.13 * k], [0.25, 0.27, 0.19 * k]], 0.018, { seg: 8 }); s.ball(WHITE, 0.26, 0.37, 0.13 * k, [0.06, 0.045, 0.1]); s.ball(WHITE, -0.08, 0.16, 0.3 * k, [0.16, 0.14, 0.08]); } s.ball(WHITE, -0.22, 0.16, 0, [0.15, 0.16, 0.26]); } },
    mouth: { at: [0.3, 0.04, 0], parent: "head", make(s) { s.ball("#5a1420", 0, 0, 0, [0.05, 0.06, 0.09]); s.ball("#e0707a", 0.02, -0.025, 0, [0.035, 0.025, 0.055]); } },
    hat: { at: [-0.02, 0.4, 0], parent: "head", make(s) { s.lathe("#8a5ac0", [[0.001, 0.0], [0.29, 0.0], [0.3, 0.04], [0.27, 0.16], [0.001, 0.18]]); s.ring(GOLD, 0, 0.04, 0, 0.295, 0.03, { r: [PI / 2, 0, 0] }); } },
    pipes: { at: [-0.02, 0.4, 0], parent: "head", make(s) { for (const [z, h, r] of [[0, 0.62, 0.075], [0.13, 0.5, 0.065], [-0.13, 0.5, 0.065], [0.23, 0.36, 0.055], [-0.23, 0.36, 0.055]]) { s.cyl("#f2cf6a", [0, 0.12, z], [0, 0.12 + h, z], r); s.cyl("#8a5a14", [0, 0.11 + h, z], [0, 0.125 + h, z], r * 0.7, r * 0.7); s.box("#8a5a14", r * 0.9, 0.2, z, 0.02, 0.05, r); } } },
    armB: { ...W1.armB, at: [0.08, 0.96, -0.26] }, staff: W1.staff, star: W1.star,
    armF: { ...W1.armF, at: [0.06, 0.96, 0.28] },
    book: { at: [0.1, 0.62, -0.42], make(s) { s.box("#8f2436", 0, 0, 0, 0.34, 0.03, 0.46); for (const k of [-1, 1]) s.box(WHITE, 0, 0.03, 0.11 * k, 0.3, 0.03, 0.2, { r: [0.12 * k, 0, 0] }); for (let i = 0; i < 3; i++) s.box("#5a4a6a", -0.08 + i * 0.08, 0.055, 0.11, 0.012, 0.01, 0.16); } },
    shield: W1.shield, sword: W1.sword,
  },
};
// KASIMIR KREISEL keeps the toy shop: a spinning top with a moustache and a train round his hat
export const KEEPER = {
  top: { at: [0, 0, 0], make(s) { s.lathe("#c8323f", [[0.001, 0.0], [0.03, 0.02], [0.05, 0.12], [0.2, 0.26], [0.5, 0.46], [0.66, 0.66], [0.68, 0.74]]); s.lathe(GOLD, [[0.68, 0.74], [0.7, 0.78], [0.7, 0.86], [0.66, 0.9]]); s.lathe("#3a6fc8", [[0.66, 0.9], [0.56, 1.02], [0.36, 1.12], [0.001, 1.14]]); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; s.ball(i % 2 ? "#ffd86a" : "#fff6e0", Math.cos(a) * 0.6, 0.6, Math.sin(a) * 0.6, [0.07, 0.07, 0.07]); s.star("#ffd86a", Math.cos(a) * 0.5, 1.02, Math.sin(a) * 0.5, 0.07, 0.02, { r: [-PI / 2, 0, 0] }); } } },
  body: { at: [0, 1.1, 0], make(s) { s.lathe("#5a2f4a", [[0.001, 0], [0.3, 0.0], [0.36, 0.14], [0.33, 0.4], [0.2, 0.54], [0.001, 0.55]]); s.lathe("#fff6e0", [[0.31, 0.06], [0.37, 0.16], [0.34, 0.36], [0.28, 0.44]], {}); s.box("#c8323f", 0.33, 0.28, 0, 0.06, 0.3, 0.3); for (let i = 0; i < 3; i++) s.ball(GOLD, 0.375, 0.18 + i * 0.1, 0, 0.03); s.cone("#ffd86a", [0.26, 0.5, 0.12], [0.28, 0.5, 0], 0.08, { seg: 6 }); s.cone("#ffd86a", [0.26, 0.5, -0.12], [0.28, 0.5, 0], 0.08, { seg: 6 }); s.ball("#c8323f", 0.3, 0.5, 0, 0.05); } },
  head: { at: [0, 1.62, 0], make(s) { s.ball("#f3c9a0", 0, 0.24, 0, [0.31, 0.3, 0.3]); s.ball("#e8907a", 0.32, 0.2, 0, [0.1, 0.09, 0.09]); eyes(s, 0.23, 0.32, 0, 0.085, { gap: 0.12 }); for (const k of [-1, 1]) { s.ring(GOLD, 0.3, 0.32, 0.115 * k, 0.1, 0.014, { r: [0, PI / 2, 0] }); s.ball("#f08a78", 0.22, 0.14, 0.2 * k, [0.04, 0.05, 0.06]); s.tube("#7a4a1c", [[0.3, 0.11, 0.0], [0.34, 0.06, 0.12 * k], [0.26, 0.1, 0.28 * k], [0.2, 0.22, 0.38 * k]], 0.05, { seg: 14 }); s.box("#7a4a1c", 0.26, 0.47, 0.12 * k, 0.05, 0.05, 0.16, { r: [-0.2 * k, 0, 0] }); s.ball("#7a4a1c", -0.08, 0.2, 0.28 * k, [0.12, 0.16, 0.06]); } } },
  hat: { at: [0, 0.46, 0], parent: "head", make(s) { s.lathe("#2a2150", [[0.001, 0], [0.52, 0], [0.54, 0.03], [0.5, 0.06], [0.001, 0.07]]); s.lathe("#34296a", [[0.27, 0.05], [0.3, 0.46], [0.28, 0.5], [0.001, 0.51]]); s.lathe("#c8323f", [[0.275, 0.07], [0.285, 0.08], [0.29, 0.17], [0.28, 0.17]]); s.ring("#8a94b0", 0, 0.075, 0, 0.42, 0.014, { r: [PI / 2, 0, 0] }); } },
  train: { at: [0, 0.54, 0], parent: "head", make(s) { for (let i = 0; i < 3; i++) { const a = i * 0.48, x = Math.cos(a) * 0.42, z = Math.sin(a) * 0.42; s.box(["#1f9a58", "#ffd86a", "#c8323f"][i], x, 0.07, z, 0.1, 0.09, 0.15, { r: [0, -a, 0] }); for (const d of [-0.05, 0.05]) s.ball(BLACK, x - Math.sin(a) * d, 0.02, z + Math.cos(a) * d, 0.026); } s.cyl(BLACK, [Math.cos(0) * 0.42, 0.1, 0], [0.42, 0.18, 0], 0.025); } },
  armF: { at: [0.04, 1.5, 0.32], make(s) { s.pill("#5a2f4a", [0, 0, 0], [0.26, -0.2, 0.06], 0.085); s.ball("#fff6e0", 0.28, -0.22, 0.065, 0.09); s.ball("#f3c9a0", 0.38, -0.28, 0.08, 0.09); } },
  armB: { at: [0.04, 1.5, -0.32], make(s) { s.pill("#5a2f4a", [0, 0, 0], [0.26, -0.2, -0.06], 0.085); s.ball("#fff6e0", 0.28, -0.22, -0.065, 0.09); s.ball("#f3c9a0", 0.38, -0.28, -0.08, 0.09); } },
};

// the shelf of those who can be played: the seven wizards, and the priest (8)
export const SHELF = [...WIZARDS, PRIEST];
