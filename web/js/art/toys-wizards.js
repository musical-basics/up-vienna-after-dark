// LAMPLIT TOYS: the wizards one can be. Seven of them, all turned wood and painted
// tin, each with a keytar for a staff and its own way of holding it. Number 1 is
// the one the game began with and stays the default.
//   plan   the joints (see toys-kit mould)
//   hold   at, aim: where the keytar is and how it points; cast: how far it dips
//          when a spell goes; reach: how far it goes forward; lay: turned flat;
//          near, far: where along it the two hands hold (null: not at all)
import { TAU, PI, smooth, lerp } from "./kit.js";
import { PLANS, eyes } from "./toys-figures.js";
import { T, V } from "./toys-kit.js";

const WHITE = "#fff8ea", BLACK = "#14101c", GOLD = "#f2bd3f", WOOD = "#8a5630", IVORY = "#f3e6cf";

// the keytar: a slab of keys on a neck, along +x
function keytar(s, body = "#8f2436", trim = GOLD, neck = 1.06, o = {}) {
  s.cyl(o.wood || WOOD, [0.28, 0, 0], [neck, 0, 0], 0.048); s.ring(trim, 0.36, 0, 0, 0.055, 0.025, { r: [0, PI / 2, 0] }); s.ring(trim, neck - 0.08, 0, 0, 0.055, 0.025, { r: [0, PI / 2, 0] });
  if (o.back) s.cyl(o.wood || WOOD, [-0.3, 0, 0], [-o.back, 0, 0], 0.06);
  s.box(body, 0, 0, 0, 0.78, 0.32, 0.12); s.box(trim, 0, 0.145, 0.03, 0.78, 0.035, 0.1);
  for (let i = 0; i < 8; i++) s.box(WHITE, -0.315 + i * 0.09, -0.012, 0.075, 0.083, 0.25, 0.04);
  for (const i of [0, 1, 3, 4, 5, 7]) s.box(BLACK, -0.27 + i * 0.09, 0.045, 0.1, 0.045, 0.14, 0.045);
}
const shield = { at: [0.46, 0.75, 0.2], make: PLANS.wizard.shield.make }, sword = { at: [0.3, 0.8, 0.2], make: PLANS.wizard.sword.make };
const leg = (col, boot, len = 0.22, big = 1) => (s) => { s.cyl(col, [0, 0.06, 0], [0, -len, 0], 0.075); s.ball(boot, 0.07, -len - 0.04, 0, [0.17 * big, 0.09 * big, 0.1 * big]); };
const arm = (col, hand, r = 0.085, len = 0.4) => (s) => { s.pill(col, [0, 0, 0], [len, 0, 0], r); s.ball(hand, len + 0.085, 0, 0, r * 1.14); };

export const WIZARDS = [
  null,
  { n: 1, name: "Edward", line: "Young, curly, in the pointed hat he came with", plan: PLANS.wizard, hold: { at: [0.2, 0.86, 0.34], aim: 0.62, cast: 0.42, reach: 0.14, near: -0.18, far: 0.5 }, scale: 1 },

  { n: 2, name: "Madame Holunder", line: "Old and thin as a candle; conducted the opera for fifty years and never sat down", scale: 1.02,
    hold: { at: [0.42, 0.86, 0.3], aim: 1.2, cast: 0.62, reach: 0.1, near: -0.1, far: 0.72 },
    plan: {
      legL: { at: [0, 0.16, 0.08], make: (s) => s.ball("#2a1430", 0.08, -0.1, 0, [0.15, 0.06, 0.07]) }, legR: { at: [0, 0.16, -0.08], make: (s) => s.ball("#2a1430", 0.08, -0.1, 0, [0.15, 0.06, 0.07]) },
      body: { at: [0, 0.08, 0], make(s) {
        s.lathe("#7a2f73", [[0.001, 0.0], [0.36, 0.0], [0.37, 0.05], [0.28, 0.2], [0.2, 0.55], [0.14, 0.86], [0.2, 1.12], [0.13, 1.28], [0.001, 1.3]]);
        for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; s.ball(IVORY, Math.cos(a) * 0.35, 0.03, Math.sin(a) * 0.35, [0.07, 0.05, 0.07]); }
        s.ring(GOLD, 0, 0.86, 0, 0.15, 0.028, { r: [PI / 2, 0, 0] });
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.ball(IVORY, Math.cos(a) * 0.17, 1.25, Math.sin(a) * 0.17, [0.075, 0.05, 0.075]); }
        for (let i = 0; i < 4; i++) s.ball(GOLD, 0.2 - i * 0.004 + (i > 1 ? 0.0 : -0.02), 1.06 - i * 0.16 * (i ? 1 : 0), 0.06, 0.028);
      } },
      head: { at: [0.02, 1.36, 0], make(s) {
        s.cyl("#f0cfae", [0, -0.08, 0], [0, 0.08, 0], 0.06); s.ball("#f0cfae", 0, 0.2, 0, [0.2, 0.25, 0.2]); s.cone("#f0cfae", [0.14, 0.18, 0], [0.36, 0.13, 0], 0.06);
        s.ball("#d9d5e6", -0.06, 0.27, 0, [0.2, 0.22, 0.22]); s.ball("#e6e2f0", -0.08, 0.5, 0, [0.16, 0.13, 0.16]); s.ball("#d9d5e6", -0.08, 0.68, 0, [0.12, 0.1, 0.12]); s.ball("#e6e2f0", -0.08, 0.81, 0, [0.08, 0.07, 0.08]);
        eyes(s, 0.145, 0.24, 0, 0.06, { gap: 0.085 });
        s.ring(GOLD, 0.2, 0.24, 0.085, 0.08, 0.014, { r: [0, PI / 2, 0] }); s.cyl(GOLD, [0.2, 0.16, 0.12], [0.12, -0.06, 0.22], 0.008);
        for (const k of [-1, 1]) { s.box("#8f8aa6", 0.17, 0.335, 0.085 * k, 0.03, 0.02, 0.09, { r: [-0.35 * k, 0, 0] }); s.ball("#ff8f9e", 0.14, 0.14, 0.12 * k, [0.03, 0.035, 0.04]); s.ball(GOLD, 0.0, 0.08, 0.2 * k, 0.03); }
        s.ball("#c2304a", 0.19, 0.06, 0, [0.02, 0.02, 0.05]);
      } },
      hat: { at: [-0.08, 0.5, 0], parent: "head", make(s) { for (let i = -2; i <= 2; i++) { s.cyl(GOLD, [0, 0.02, 0.0], [-0.08 - Math.abs(i) * 0.02, 0.5 - Math.abs(i) * 0.06, i * 0.15], 0.016); s.ball("#ff8fd0", -0.085 - Math.abs(i) * 0.02, 0.52 - Math.abs(i) * 0.06, i * 0.155, 0.04); } } },
      armB: { at: [0.02, 1.28, -0.17], make: arm("#7a2f73", IVORY, 0.06, 0.42) },
      staff: { at: [0.42, 0.86, 0.3], make: (s) => keytar(s, "#4a1f5c", GOLD, 1.0) },
      star: { at: [1.1, 0, 0], parent: "staff", make(s) { s.lathe("#ffe9a6", [[0.02, 0.16], [0.07, 0.13], [0.09, 0.0], [0.17, -0.12], [0.15, -0.13], [0.001, -0.1]], { r: [0, 0, -PI / 2], glow: true }); s.ball(GOLD, 0.16, 0, 0, 0.05); } },
      armF: { at: [0.02, 1.28, 0.18], make: arm("#8c3a84", IVORY, 0.062, 0.42) }, shield, sword,
    } },

  { n: 3, name: "Bartl Docht", line: "Round as his barrel; lights every lamp in the third district, and has had enough", scale: 1.0,
    hold: { at: [0.26, 0.62, 0.46], aim: 0.12, cast: -0.22, reach: 0.18, near: -0.2, far: 0.46 },
    plan: {
      legL: { at: [0, 0.26, 0.17], make: leg("#4a3a2a", "#2a1c16", 0.14, 1.2) }, legR: { at: [0, 0.26, -0.17], make: leg("#4a3a2a", "#2a1c16", 0.14, 1.2) },
      body: { at: [0, 0.18, 0], make(s) {
        s.lathe("#3f8a56", [[0.001, 0.0], [0.34, 0.02], [0.5, 0.2], [0.55, 0.42], [0.5, 0.66], [0.34, 0.86], [0.16, 0.94], [0.001, 0.95]]);
        s.ball("#b9814a", 0.1, 0.36, 0, [0.47, 0.4, 0.42]); s.ring("#6b4226", 0, 0.5, 0, 0.545, 0.03, { r: [PI / 2, 0, 0] });
        for (const k of [-1, 1]) { s.box("#6b4226", 0.48, 0.3, 0.14 * k, 0.04, 0.16, 0.18, { r: [0, -0.3 * k, 0.15] }); s.cyl(IVORY, [0.5, 0.34, 0.12 * k], [0.52, 0.48, 0.12 * k], 0.02); }
        s.ring("#d84a36", 0, 0.88, 0, 0.26, 0.08, { r: [PI / 2, 0, 0] }); s.cone("#d84a36", [-0.2, 0.88, 0.1], [-0.46, 0.66, 0.2], 0.12);
      } },
      head: { at: [0.02, 1.1, 0], make(s) {
        s.ball("#eeb48c", 0, 0.2, 0, [0.3, 0.27, 0.29]); s.ball("#e2705a", 0.29, 0.17, 0, 0.095);
        eyes(s, 0.23, 0.27, 0, 0.066, { gap: 0.1 });
        for (const k of [-1, 1]) { s.tube("#8a4a1c", [[0.27, 0.1, 0.02 * k], [0.29, 0.06, 0.15 * k], [0.22, 0.1, 0.32 * k], [0.16, 0.22, 0.4 * k]], 0.06, { seg: 16 }); s.box("#8a4a1c", 0.25, 0.36, 0.1 * k, 0.06, 0.045, 0.14, { r: [0.12 * k, 0, 0] }); s.ball("#ff8a70", 0.2, 0.14, 0.2 * k, [0.05, 0.05, 0.06]); s.ball("#8a4a1c", -0.08, 0.16, 0.26 * k, [0.12, 0.18, 0.07]); }
      } },
      hat: { at: [0, 0.4, 0], parent: "head", make(s) {
        s.lathe("#2c2438", [[0.001, 0.0], [0.4, 0.0], [0.43, 0.04], [0.33, 0.07], [0.3, 0.2], [0.18, 0.3], [0.001, 0.32]]); s.lathe("#d84a36", [[0.335, 0.06], [0.345, 0.08], [0.325, 0.15], [0.31, 0.15]]);
        s.cyl(IVORY, [0.02, 0.28, 0], [0.02, 0.5, 0], 0.06); s.cone("#ffd46a", [0.02, 0.5, 0], [0.04, 0.68, 0], 0.05, { glow: true }); s.tube(IVORY, [[0.07, 0.48, 0.03], [0.09, 0.4, 0.04], [0.08, 0.34, 0.04]], 0.022, { seg: 8 });
      } },
      armB: { at: [0.1, 0.96, -0.36], make: arm("#357548", "#eeb48c", 0.105, 0.36) },
      staff: { at: [0.26, 0.62, 0.46], make: (s) => keytar(s, "#5a3a22", "#cfa24a", 1.0) },
      star: { at: [1.12, 0, 0], parent: "staff", make(s) { s.box("#ffe6a0", 0.02, 0, 0, 0.2, 0.2, 0.2, { glow: true }); for (const x of [-0.1, 0.14]) s.box("#2c2438", x, 0, 0, 0.035, 0.26, 0.26); for (const [y, z] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) s.box("#2c2438", 0.02, y * 0.11, z * 0.11, 0.24, 0.025, 0.025); s.cone("#2c2438", [0.15, 0, 0], [0.27, 0, 0], 0.14, { seg: 4 }); } },
      armF: { at: [0.06, 0.96, 0.36], make: arm("#4a9a62", "#eeb48c", 0.11, 0.36) }, shield: { ...shield, at: [0.62, 0.72, 0.25] }, sword: { ...sword, at: [0.46, 0.76, 0.25] },
    } },

  { n: 4, name: "Mimi Knopf", line: "Nine years old, the hat is her grandfather's, the keytar is bigger than she is", scale: 1.0,
    hold: { at: [0.22, 0.6, 0.36], aim: 0.3, cast: 0.14, reach: 0.2, near: -0.3, far: 0.34 },
    plan: {
      legL: { at: [0, 0.26, 0.1], make: leg("#5c3a7a", "#e0559a", 0.16, 1.25) }, legR: { at: [0, 0.26, -0.1], make: leg("#5c3a7a", "#e0559a", 0.16, 1.25) },
      body: { at: [0, 0.24, 0], make(s) {
        s.lathe("#f2a62e", [[0.001, 0.0], [0.4, 0.0], [0.41, 0.05], [0.32, 0.26], [0.2, 0.5], [0.001, 0.54]]); s.lathe(WHITE, [[0.4, -0.01], [0.425, 0.0], [0.42, 0.06], [0.4, 0.07]]);
        for (const [a, y] of [[0.3, 0.16], [1.1, 0.22], [2, 0.16]]) s.ball("#d84a36", Math.cos(a) * 0.36, y, Math.sin(a) * 0.36, 0.05); s.ring("#2aa79b", 0, 0.5, 0, 0.17, 0.075, { r: [PI / 2, 0, 0] });
      } },
      scarf: { at: [-0.14, 0.76, 0.08], make(s) { for (let i = 0; i < 5; i++) s.box(i % 2 ? "#1f8a80" : "#2aa79b", -0.06 - i * 0.08, -0.01 - i * 0.02, 0, 0.085, 0.13, 0.05); } },
      head: { at: [0.02, 0.8, 0], make(s) {
        s.ball("#f7d0aa", 0, 0.2, 0, [0.31, 0.29, 0.3]); s.ball("#f7c096", 0.31, 0.17, 0, 0.055);
        eyes(s, 0.22, 0.2, 0, 0.1, { gap: 0.125 });
        for (const k of [-1, 1]) { s.ball("#ff9d88", 0.22, 0.09, 0.19 * k, [0.04, 0.045, 0.055]); for (const d of [0, 1, 2]) s.ball("#c98a5a", 0.275 - d * 0.015, 0.13 + (d === 1 ? 0.025 : 0), (0.1 + d * 0.04) * k, 0.013); for (let i = 0; i < 4; i++) s.ball("#c2502c", -0.08 - i * 0.02, 0.1 - i * 0.12, 0.31 * k, [0.085 - i * 0.008, 0.085, 0.08 - i * 0.008]); s.ball("#2aa79b", -0.15, -0.38, 0.31 * k, 0.05); }
        s.tube("#a03a3a", [[0.26, 0.07, 0.08], [0.3, 0.03, 0.0], [0.26, 0.07, -0.08]], 0.02, { seg: 8 }); s.box(WHITE, 0.295, 0.045, 0.0, 0.015, 0.03, 0.05);
      } },
      hat: { at: [-0.06, 0.42, 0], parent: "head", make(s) {
        s.lathe("#1f8a80", [[0.001, 0.0], [0.72, -0.1], [0.75, -0.06], [0.6, 0.02], [0.34, 0.07], [0.001, 0.09]]); s.lathe("#2aa79b", [[0.36, 0.05], [0.32, 0.22], [0.24, 0.44], [0.16, 0.6], [0.001, 0.66]]); s.lathe("#f2a62e", [[0.362, 0.05], [0.38, 0.07], [0.36, 0.17], [0.345, 0.17]]);
        s.tube("#2aa79b", [[-0.02, 0.56, 0], [-0.1, 0.74, 0], [-0.28, 0.82, 0.02], [-0.42, 0.72, 0.04], [-0.38, 0.6, 0.05]], 0.1, { seg: 24 }); s.ball("#f2a62e", -0.36, 0.56, 0.05, 0.1); s.box(IVORY, 0.2, 0.3, 0.2, 0.02, 0.15, 0.15, { r: [0.2, 0.75, -0.3] });
      } },
      armB: { at: [0.06, 0.72, -0.2], make: arm("#e0941f", "#f7d0aa", 0.075, 0.3) },
      staff: { at: [0.22, 0.6, 0.36], make: (s) => keytar(s, "#d84a36", "#ffd46a", 1.2, { back: 0.62 }) },
      star: { at: [1.36, 0, 0], parent: "staff", make(s) { s.star("#ffe79a", 0, 0, -0.045, 0.27, 0.09, { glow: true }); s.star("#e0559a", 0, 0, -0.065, 0.33, 0.06); } },
      armF: { at: [0.02, 0.72, 0.22], make: arm("#f2a62e", "#f7d0aa", 0.078, 0.3) }, shield: { ...shield, at: [0.5, 0.62, 0.2] }, sword: { ...sword, at: [0.34, 0.62, 0.2] },
    } },

  { n: 5, name: "Father Metronome", line: "Older than the city, keeps its time; his heart swings to and fro for all to see", scale: 1.0,
    hold: { at: [0.34, 0.7, 0.52], aim: 0.9, cast: 0.55, reach: 0.12, near: -0.22, far: 0.6 },
    pose(J, w, t) { J.pend.rotation.x = Math.sin(t * 3.4) * 0.42; },
    plan: {
      legL: { at: [0.1, 0.1, 0.26], make: (s) => s.ball("#5a3018", 0.14, -0.05, 0, [0.17, 0.07, 0.11]) }, legR: { at: [0.1, 0.1, -0.26], make: (s) => s.ball("#5a3018", 0.14, -0.05, 0, [0.17, 0.07, 0.11]) },
      body: { at: [0, 0.06, 0], make(s) {
        s.add(new T.CylinderGeometry(0.24, 0.66, 1.22, 4, 1), "#8a4e2a", { p: [0, 0.64, 0], r: [0, PI / 4, 0] }); s.box("#5c3018", 0, 0.06, 0, 1.0, 0.12, 1.0); s.box(GOLD, 0, 0.135, 0, 0.96, 0.03, 0.96); s.box(GOLD, 0, 1.25, 0, 0.38, 0.04, 0.38);
        s.add(new T.CylinderGeometry(0.13, 0.36, 0.82, 4, 1), IVORY, { p: [0.17, 0.66, 0], s: [0.55, 1, 1], r: [0, PI / 4, 0] });
        for (let i = 0; i < 6; i++) s.box("#5c3018", 0.385 - i * 0.036, 0.36 + i * 0.13, 0.0, 0.02, 0.014, 0.28 - i * 0.032);
      } },
      pend: { at: [0.43, 0.36, 0], make(s) { s.cyl("#cfd6e4", [0, -0.04, 0], [-0.13, 0.86, 0], 0.018, 0.018, { seg: 8 }); s.cyl("#d83f5c", [-0.105, 0.52, 0], [-0.06, 0.52, 0], 0.11, 0.11, { seg: 18 }); s.ball(GOLD, 0, -0.02, 0, 0.05); } },
      head: { at: [0.02, 1.3, 0], make(s) {
        s.ball("#e9b890", 0, 0.2, 0, [0.28, 0.27, 0.28]); s.cone("#e9b890", [0.2, 0.2, 0], [0.42, 0.14, 0], 0.075); s.ball("#e2907a", 0.4, 0.145, 0, 0.055);
        s.ball(WHITE, -0.04, 0.17, 0, [0.29, 0.27, 0.3]); s.lathe(WHITE, [[0.001, -0.72], [0.1, -0.6], [0.2, -0.32], [0.25, 0.0], [0.2, 0.12], [0.001, 0.13]], { p: [0.12, 0, 0], s: [0.62, 1, 1], r: [0, 0, 0.14] });
        for (const k of [-1, 1]) { s.tube(WHITE, [[0.28, 0.07, 0.02 * k], [0.29, 0.03, 0.13 * k], [0.2, -0.06, 0.27 * k]], 0.055, { seg: 12 }); s.ball(WHITE, 0.23, 0.33, 0.11 * k, [0.06, 0.045, 0.1]); }
        eyes(s, 0.22, 0.24, 0, 0.06, { gap: 0.1 });
      } },
      hat: { at: [-0.02, 0.4, 0], parent: "head", make(s) { s.lathe("#a8243a", [[0.001, 0.0], [0.27, 0.0], [0.29, 0.03], [0.22, 0.42], [0.2, 0.44], [0.001, 0.45]]); s.lathe(GOLD, [[0.285, 0.02], [0.3, 0.03], [0.285, 0.1], [0.275, 0.1]]); s.ball(GOLD, 0, 0.47, 0, 0.045); s.tube(GOLD, [[0, 0.47, 0], [-0.16, 0.5, 0.05], [-0.3, 0.36, 0.08], [-0.32, 0.18, 0.08]], 0.016, { seg: 14 }); s.cone(GOLD, [-0.32, 0.04, 0.08], [-0.32, 0.2, 0.08], 0.05); } },
      armB: { at: [0.1, 1.1, -0.26], make: arm("#6b3a1e", "#e9b890", 0.085, 0.4) },
      staff: { at: [0.34, 0.7, 0.52], make: (s) => keytar(s, "#2c2a5c", GOLD, 0.98) },
      star: { at: [1.06, 0, 0], parent: "staff", make(s) { s.cyl("#e6eefc", [0, 0, 0], [0.08, 0, 0], 0.035); for (const k of [-1, 1]) s.tube("#e6eefc", [[0.08, 0, 0], [0.12, 0.09 * k, 0], [0.2, 0.1 * k, 0], [0.4, 0.1 * k, 0]], 0.032, { seg: 14 }); s.ball("#ffe79a", 0.28, 0, 0, 0.075, { glow: true }); } },
      armF: { at: [0.08, 1.1, 0.28], make: arm("#8a4e2a", "#e9b890", 0.09, 0.4) }, shield: { ...shield, at: [0.66, 0.8, 0.25] }, sword: { ...sword, at: [0.5, 0.82, 0.25] },
    } },

  { n: 6, name: "Count Nachtfalter", line: "A moth of a gentleman: lives on lamplight, fences with his keytar, says little", scale: 1.0,
    hold: { at: [0.62, 1.06, 0.22], aim: 0.06, cast: -0.16, reach: 0.34, near: -0.32, far: null },
    pose(J, w, t) { const k = Math.sin(t * 2.1) * 0.12 + w.cast * 0.5 + Math.min(0.5, Math.abs(w.vx) * 0.0012); J.wingL.rotation.y = 0.5 + k; J.wingR.rotation.y = -0.5 - k; J.armB.rotation.set(0, 0.9, -2.2); J.armB.scale.set(0.9, 1, 1); },
    plan: {
      legL: { at: [0, 0.52, 0.11], make(s) { s.cyl("#e9dcc0", [0, 0.06, 0], [0, -0.22, 0], 0.07); s.cyl("#1c1a3a", [0, -0.2, 0], [0, -0.44, 0], 0.085, 0.095); s.ball("#1c1a3a", 0.1, -0.47, 0, [0.18, 0.06, 0.08]); } }, legR: { at: [0, 0.52, -0.11], make(s) { s.cyl("#e9dcc0", [0, 0.06, 0], [0, -0.22, 0], 0.07); s.cyl("#1c1a3a", [0, -0.2, 0], [0, -0.44, 0], 0.085, 0.095); s.ball("#1c1a3a", 0.1, -0.47, 0, [0.18, 0.06, 0.08]); } },
      wingL: { at: [-0.12, 1.16, 0.12], make(s) { wing(s, 1); } }, wingR: { at: [-0.12, 1.16, -0.12], make(s) { wing(s, -1); } },
      body: { at: [0, 0.5, 0], make(s) {
        s.lathe("#2a2a62", [[0.001, -0.06], [0.2, -0.04], [0.15, 0.16], [0.2, 0.36], [0.32, 0.62], [0.28, 0.76], [0.1, 0.82], [0.001, 0.83]]); for (const k of [-1, 1]) { s.box("#2a2a62", -0.16, -0.16, 0.1 * k, 0.06, 0.4, 0.16, { r: [0, 0, -0.25] }); s.ball(GOLD, 0.02, 0.7, 0.34 * k, [0.15, 0.06, 0.12]); }
        for (let i = 0; i < 4; i++) for (const k of [-1, 1]) s.ball(GOLD, 0.2 + i * 0.03, 0.24 + i * 0.12, (0.06 + i * 0.015) * k, 0.026); s.box(IVORY, 0.21, 0.72, 0, 0.08, 0.16, 0.14, { r: [0, 0, 0.3] }); s.ring(GOLD, 0, 0.13, 0, 0.165, 0.03, { r: [PI / 2, 0, 0] });
      } },
      head: { at: [0.02, 1.34, 0], make(s) {
        s.ball("#e6d2c0", 0, 0.2, 0, [0.25, 0.28, 0.25]); s.cone("#e6d2c0", [0.18, 0.18, 0], [0.34, 0.14, 0], 0.05);
        s.ball("#17153a", 0.1, 0.25, 0, [0.2, 0.1, 0.25]); eyes(s, 0.23, 0.25, 0, 0.066, { gap: 0.1, col: "#5a2a9a" });
        for (const k of [-1, 1]) { s.cone("#17153a", [0.08, 0.26, 0.22 * k], [-0.02, 0.4, 0.36 * k], 0.06); s.tube("#17153a", [[0.22, 0.09, 0.0], [0.24, 0.07, 0.08 * k], [0.2, 0.12, 0.16 * k]], 0.016, { seg: 8 }); s.tube("#e9dcc0", [[0.06, 0.46, 0.08 * k], [0.2, 0.66, 0.16 * k], [0.36, 0.74, 0.26 * k]], 0.018, { seg: 12 }); s.ball("#e9dcc0", 0.38, 0.75, 0.27 * k, 0.04); }
        s.ball("#17153a", -0.08, 0.22, 0, [0.2, 0.24, 0.23]); s.cone("#17153a", [0.21, 0.0, 0], [0.23, -0.12, 0], 0.035);
      } },
      hat: { at: [0, 0.42, 0], parent: "head", make(s) { s.ball("#2a2a62", 0, 0.1, 0, [0.22, 0.17, 0.46]); s.ball("#1c1a3a", 0.02, 0.02, 0, [0.26, 0.07, 0.52]); for (const k of [-1, 1]) s.ball(GOLD, 0, 0.05, 0.5 * k, 0.05); s.ball("#c83a5a", 0.2, 0.14, 0.12, [0.03, 0.07, 0.07]); s.tube("#e9dcc0", [[0.14, 0.2, 0.1], [0.02, 0.46, 0.14], [-0.24, 0.5, 0.18], [-0.4, 0.36, 0.2]], 0.05, { seg: 18 }); } },
      armB: { at: [0, 1.2, -0.28], make: arm("#23235a", IVORY, 0.072, 0.4) },
      staff: { at: [0.62, 1.06, 0.22], make: (s) => keytar(s, "#1c1a3a", "#cfd6e4", 1.1, { wood: "#cfd6e4" }) },
      star: { at: [1.22, 0, 0], parent: "staff", make(s) { s.add(new T.OctahedronGeometry(0.16, 0), "#d9a6ff", { s: [1.5, 1, 1], glow: true }); } },
      armF: { at: [0, 1.2, 0.28], make: arm("#33337a", IVORY, 0.075, 0.4) }, shield: { ...shield, at: [0.5, 0.9, 0.3] }, sword: { ...sword, at: [0.34, 0.92, 0.3] },
    } },

  { n: 7, name: "Zofia Sternfeld", line: "Reads the sky from a roof in Alsergrund; the planets come down to listen", scale: 1.0,
    hold: { at: [0.44, 0.92, 0.06], aim: 0.14, cast: 0.1, reach: 0.22, lay: -1.0, near: -0.22, far: 0.3, back: 0.2 },
    pose(J, w, t) { J.orbit.rotation.y = t * 0.9 + w.cast; J.orbit.rotation.x = 0.22 + Math.sin(t * 0.7) * 0.06; J.orbit2.rotation.y = -t * 0.6; J.orbit2.rotation.z = 0.5; },
    plan: {
      legL: { at: [0, 0.12, 0.12], make: (s) => s.ball("#d9a441", 0.12, -0.06, 0, [0.16, 0.06, 0.08]) }, legR: { at: [0, 0.12, -0.12], make: (s) => s.ball("#d9a441", 0.12, -0.06, 0, [0.16, 0.06, 0.08]) },
      body: { at: [0, 0.04, 0], make(s) {
        s.lathe("#127a86", [[0.001, 0.0], [0.5, 0.0], [0.52, 0.06], [0.42, 0.26], [0.22, 0.56], [0.15, 0.72], [0.22, 0.94], [0.26, 1.06], [0.12, 1.16], [0.001, 1.17]]); s.lathe(GOLD, [[0.5, -0.01], [0.53, 0.0], [0.525, 0.08], [0.49, 0.09]]); s.ring(GOLD, 0, 0.72, 0, 0.16, 0.035, { r: [PI / 2, 0, 0] });
        for (const [a, y, r, q] of [[0.2, 0.22, 0.075, 0.44], [0.9, 0.36, 0.055, 0.35], [1.5, 0.2, 0.08, 0.455], [2.2, 0.32, 0.06, 0.38], [0.7, 0.14, 0.05, 0.485]]) s.star(GOLD, Math.cos(a) * q, y, Math.sin(a) * q, r, 0.05, { r: [0, PI / 2 - a, 0] });
        s.ring("#f7efe0", 0, 1.1, 0, 0.16, 0.06, { r: [PI / 2, 0, 0] });
      } },
      orbit: { at: [0, 0.86, 0], make(s) { s.ring(GOLD, 0, 0, 0, 0.62, 0.016, { r: [PI / 2, 0, 0] }); s.ball("#ff8f6a", 0.62, 0, 0, 0.085); s.ball("#9fe0ff", -0.5, 0, 0.36, 0.06); } },
      orbit2: { at: [0, 0.8, 0], make(s) { s.ring("#cfd6e4", 0, 0, 0, 0.74, 0.012, { r: [PI / 2, 0, 0] }); s.ball("#d9a6ff", 0.74, 0, 0, 0.07); } },
      head: { at: [0.02, 1.22, 0], make(s) {
        const K = "#8f5a38"; s.ball(K, 0, 0.22, 0, [0.27, 0.28, 0.27]); s.ball("#a86c46", 0.27, 0.18, 0, [0.06, 0.05, 0.07]);
        for (const [x, y, z, r] of [[-0.2, 0.1, 0.18, 0.14], [-0.2, 0.1, -0.18, 0.14], [-0.22, -0.04, 0.12, 0.13], [-0.22, -0.04, -0.12, 0.13], [-0.16, 0.24, 0.2, 0.12], [-0.16, 0.24, -0.2, 0.12]]) s.ball("#241622", x, y, z, r);
        eyes(s, 0.2, 0.26, 0, 0.085, { gap: 0.11 }); for (const k of [-1, 1]) { s.box("#241622", 0.24, 0.37, 0.11 * k, 0.03, 0.025, 0.13, { r: [-0.14 * k, 0, 0] }); s.ring(GOLD, 0.0, 0.06, 0.27 * k, 0.06, 0.014); s.ball("#d97a5a", 0.2, 0.15, 0.17 * k, [0.035, 0.04, 0.05]); }
        s.ball("#c23a54", 0.25, 0.08, 0, [0.03, 0.028, 0.065]);
      } },
      hat: { at: [-0.02, 0.36, 0], parent: "head", make(s) { s.add(new T.SphereGeometry(0.31, 26, 14, 0, TAU, 0, PI / 2), "#e9eef7", {}); s.lathe(GOLD, [[0.31, -0.03], [0.335, -0.02], [0.335, 0.05], [0.3, 0.06]]); s.box("#1a2348", 0.15, 0.2, 0, 0.3, 0.24, 0.1, { r: [0, 0, 0.7] }); s.cyl(GOLD, [0.12, 0.18, 0], [0.5, 0.48, 0], 0.07, 0.085); s.cyl("#7fd4ee", [0.5, 0.48, 0], [0.515, 0.492, 0], 0.07, 0.07, { glow: true }); s.ring("#8a5a1c", 0.3, 0.32, 0, 0.078, 0.02, { r: [0, PI / 2, 0.67] }); } },
      armB: { at: [0.06, 1.06, -0.24], make: arm("#0f6a74", "#8f5a38", 0.075, 0.38) },
      staff: { at: [0.44, 0.92, 0.06], make: (s) => keytar(s, "#5a2a7a", GOLD, 0.94) },
      star: { at: [1.06, 0, 0], parent: "staff", make(s) { s.ball("#ffd98a", 0, 0, 0, 0.13, { glow: true }); s.ring("#ff9d6a", 0, 0, 0, 0.21, 0.025, { r: [1.1, 0.4, 0] }); } },
      armF: { at: [0.06, 1.06, 0.26], make: arm("#16929f", "#8f5a38", 0.078, 0.38) }, shield, sword,
    } },
];
function wing(s, k) {
  const sh = new T.Shape(); sh.moveTo(0, 0.1); sh.bezierCurveTo(-0.2, 0.5, -0.75, 0.55, -0.8, 0.15); sh.bezierCurveTo(-0.82, -0.1, -0.6, -0.12, -0.52, -0.2); sh.bezierCurveTo(-0.66, -0.5, -0.4, -0.86, -0.2, -0.72); sh.bezierCurveTo(-0.04, -0.6, 0.0, -0.3, 0, 0.1);
  s.add(new T.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 10 }), "#d9c397", { p: [0, 0, k * 0.02] });
  for (const z of [0.05, -0.012]) { s.add(new T.CircleGeometry(0.14, 18), "#7a3a5c", { p: [-0.5, 0.2, k * 0.02 + z], r: [0, z > 0 ? 0 : PI, 0] }); s.add(new T.CircleGeometry(0.075, 14), "#ffd46a", { p: [-0.5, 0.2, k * 0.02 + z + (z > 0 ? 0.006 : -0.006)], r: [0, z > 0 ? 0 : PI, 0] }); s.add(new T.CircleGeometry(0.1, 16), "#8a5a3a", { p: [-0.32, -0.45, k * 0.02 + z], r: [0, z > 0 ? 0 : PI, 0] }); }
}

// the pose, for the game and for the portraits. w: the stage's wizard
export function poseWizard(t, D, w, tt, o = {}) {
  const J = t.J, H = D.hold, st = Math.hypot(w.vx, (w.vz || 0) * 230) > 8, q = w.walk * 0.95, c = w.cast;
  J.legL.rotation.z = st ? Math.sin(q) * 0.9 : 0; J.legR.rotation.z = st ? -Math.sin(q) * 0.9 : 0;
  J.body.rotation.y = Math.sin(tt * 1.6) * 0.03;
  J.head.rotation.set(0, Math.sin(tt * 0.8) * 0.08 + (o.look || 0), 0.14 - c * 0.1 + Math.sin(tt * 1.7) * 0.02 + w.hurt * 0.2);
  J.hat.rotation.z = (D.n === 1 ? 0.2 : D.n === 4 ? 0.2 : 0.06) + Math.sin(tt * 1.7 + 1) * 0.02;
  if (J.scarf) { J.scarf.rotation.z = -0.5 + Math.abs(w.vx) * 0.0022 + Math.sin(tt * 3) * 0.1; J.scarf.rotation.y = Math.sin(tt * 2.3) * 0.12; }
  const aim = H.aim - c * H.cast + w.joy * 0.5 + Math.sin(tt * 1.9) * 0.02, at = J.staff.position;
  at.set(H.at[0] + c * H.reach, H.at[1], H.at[2]);
  J.staff.rotation.set(H.lay || 0, 0, aim, "ZXY");
  J.star.rotation.z = D.n === 1 || D.n === 4 ? tt * 1.2 : 0; if (D.n === 6) J.star.rotation.x = tt * 1.5; if (D.n === 7) J.star.rotation.y = tt * 1.4;
  J.star.scale.setScalar(1 + c * 0.6 + w.lights * 0.07);
  const point = (j, d, off) => { const hx = at.x + Math.cos(aim) * d, hy = at.y + Math.sin(aim) * d, v = V(hx, hy, at.z + off).sub(j.position); j.quaternion.setFromUnitVectors(V(1, 0, 0), v.clone().normalize()); j.scale.set(v.length() / 0.49, 1, 1); };
  if (H.far != null) point(J.armB, H.far, H.back ? -H.back : 0);
  point(J.armF, H.near + Math.sin(tt * 15) * 0.06 * Math.max(c, w.gather), H.lay ? 0.16 : 0.1);
  J.shield.visible = w.block > 0; J.shield.scale.setScalar(Math.max(0.01, smooth(w.block * 1.8)));
  J.sword.visible = w.slash < 0.28; if (J.sword.visible) J.sword.rotation.z = lerp(1.9, -0.8, smooth(w.slash / 0.28));
  if (D.pose) D.pose(J, w, tt);
}
export const REST = { vx: 0, vz: 0, walk: 0, cast: 0, hurt: 0, joy: 0, lights: 0, gather: 0, block: 0, slash: 9 };
