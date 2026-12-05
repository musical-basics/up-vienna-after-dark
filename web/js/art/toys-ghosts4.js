// LAMPLIT TOYS, four more ghosts, as Beethoven's and Mozart's are made (toys-figures4.js): Chopin, Liszt, Bach and
// Rachmaninoff, and what they bring with them, Bach's organ pipes and Rachmaninoff's great bell. Looking along +x,
// standing on y = 0, one unit = 100 of the game's. Looks only: what they do is in ghosts.js.
import { TAU, PI } from "./kit.js";
import { eyes } from "./toys-figures.js";
import { brow, wisp } from "./toys-figures4.js";

const mouth = (s, col, x, y, w, bend = 0.012) => s.tube(col, [[x, y + bend, w], [x + 0.012, y, 0], [x, y + bend, -w]], 0.014, { seg: 8 });
export const PLANS_G4 = {
  // CHOPIN'S GHOST: slim, in a dark tailcoat and a white cravat, his hair swept over to one side
  chopin: {
    tail: { at: [0, 0.64, 0], make(s) { wisp(s, "#c8d4ff", "#9fb0f0", 0.26, 0); } },
    body: { at: [0, 0.62, 0], make(s) {
      s.lathe("#2c3470", [[0.001, 0], [0.26, 0.02], [0.27, 0.12], [0.2, 0.44], [0.17, 0.66], [0.001, 0.7]]);
      for (const k of [-1, 1]) s.cone("#232a5c", [-0.1, 0.3, 0.08 * k], [-0.36, -0.14, 0.13 * k], 0.11, { seg: 5 });      // the tails of his coat
      s.box("#eef2ff", 0.15, 0.46, 0, 0.06, 0.34, 0.15);
      s.box("#8a9ae0", 0.17, 0.3, 0, 0.05, 0.16, 0.17);
      for (const k of [-1, 1]) s.box("#3a448a", 0.14, 0.5, 0.09 * k, 0.04, 0.26, 0.05, { r: [0.35 * k, 0, 0] });
      s.ball("#ffffff", 0.17, 0.64, 0, [0.06, 0.06, 0.07]);
      for (const k of [-1, 1]) s.cone("#ffffff", [0.17, 0.64, 0], [0.19, 0.6, 0.13 * k], 0.06, { seg: 6 });
      s.cone("#e8ecff", [0.17, 0.62, 0], [0.2, 0.48, 0], 0.05, { seg: 6 });
    } },
    head: { at: [0.02, 1.3, 0], make(s) {
      s.ball("#e8eeff", 0, 0.16, 0, [0.21, 0.25, 0.2]);
      eyes(s, 0.16, 0.2, 0, 0.055, { gap: 0.09 });
      brow(s, 0.2, 0.28, 0.09, { col: "#5a68b0", w: 0.12, h: 0.03, a: 0.25 });
      s.cone("#dfe6ff", [0.19, 0.17, 0], [0.27, 0.1, 0], 0.035, { seg: 8 });
      mouth(s, "#6a78c0", 0.19, 0.02, 0.05);
      for (let i = 0; i < 14; i++) { const u = i / 13; s.ball(i % 3 ? "#f4f6ff" : "#cfd8ff", 0.06 - u * 0.24, 0.34 - u * 0.12 + Math.sin(u * 3) * 0.04, -0.16 + u * 0.3, 0.12 - u * 0.02); }
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) s.ball("#eef2ff", -0.04 - i * 0.06, 0.18 - i * 0.05, 0.19 * k, 0.09);
      s.tube("#f4f6ff", [[0.12, 0.36, -0.14], [0.17, 0.38, 0], [0.1, 0.36, 0.16], [0.02, 0.3, 0.22]], 0.06, { seg: 10 });
      for (const k of [-1, 1]) s.box("#dfe4ff", 0.03, 0.06, 0.19 * k, 0.05, 0.14, 0.03);
    } },
    armF: { at: [0.02, 1.16, 0.2], make(s) { s.pill("#2c3470", [0, 0, 0], [0.24, 0.12, 0.04], 0.07); s.ring("#ffffff", 0.27, 0.13, 0.04, 0.06, 0.025, { r: [0, PI / 2, 0] }); s.ball("#e8eeff", 0.33, 0.15, 0.04, 0.07); } },
    armB: { at: [0.02, 1.16, -0.2], make(s) { s.pill("#232a5c", [0, 0, 0], [0.24, -0.08, -0.04], 0.07); s.ring("#ffffff", 0.27, -0.09, -0.04, 0.06, 0.025, { r: [0, PI / 2, 0] }); s.ball("#e8eeff", 0.33, -0.1, -0.04, 0.07); } },
  },
  // LISZT'S GHOST: long straight hair to his shoulders, a long face, an abbé's long coat buttoned to the collar, and a
  // little bell in his hand
  liszt: {
    tail: { at: [0, 0.62, 0], make(s) { wisp(s, "#d8c8ff", "#b09af0", 0.3, 0); } },
    body: { at: [0, 0.6, 0], make(s) {
      s.lathe("#3a2266", [[0.001, 0], [0.3, 0.02], [0.3, 0.14], [0.22, 0.5], [0.18, 0.72], [0.001, 0.76]]);
      for (let i = 0; i < 6; i++) { const y = 0.12 + i * 0.1; s.ball("#d8c8ff", 0.3 - (y / 0.72) * 0.12 + 0.005, y, 0, 0.022); }
      s.ring("#2a1650", 0, 0.72, 0, 0.16, 0.04, { r: [PI / 2, 0, 0] });
      s.box("#ffffff", 0.16, 0.73, 0, 0.04, 0.05, 0.1);
    } },
    head: { at: [0.02, 1.4, 0], make(s) {
      s.ball("#eceaff", 0, 0.16, 0, [0.2, 0.26, 0.19]);
      eyes(s, 0.15, 0.2, 0, 0.055, { gap: 0.09 });
      brow(s, 0.19, 0.28, 0.09, { col: "#6a58b0", w: 0.12, h: 0.035, a: -0.3 });
      s.cone("#e0dcff", [0.18, 0.18, 0], [0.27, 0.08, 0], 0.04, { seg: 8 });
      s.box("#7a68c0", 0.185, 0.0, 0, 0.02, 0.02, 0.08);
      s.ball("#cfc8f0", 0.16, 0.07, 0.1, 0.02);
      s.ball("#f6f4ff", -0.03, 0.27, 0, [0.22, 0.19, 0.22]);
      for (const k of [-1, 1]) for (let i = 0; i < 5; i++) s.pill(i % 2 ? "#f6f4ff" : "#dcd6ff", [0.07 - i * 0.07, 0.3, 0.16 * k], [0.03 - i * 0.08, -0.17, 0.2 * k], 0.055);
      for (let i = 0; i < 5; i++) s.pill("#f0eeff", [-0.16, 0.3, -0.16 + i * 0.08], [-0.21, -0.19, -0.16 + i * 0.08], 0.06);
    } },
    armF: { at: [0.02, 1.26, 0.22], make(s) { s.pill("#3a2266", [0, 0, 0], [0.26, 0.16, 0.04], 0.07); s.ball("#eceaff", 0.31, 0.2, 0.04, 0.07); s.cone("#ffe08a", [0.36, 0.36, 0.04], [0.36, 0.2, 0.04], 0.08, { seg: 12 }); s.ball("#fff3c0", 0.36, 0.19, 0.04, 0.03); s.ball("#ffe08a", 0.36, 0.38, 0.04, 0.025); } },
    armB: { at: [0.02, 1.26, -0.22], make(s) { s.pill("#2a1650", [0, 0, 0], [0.26, 0.2, -0.04], 0.07); s.ball("#eceaff", 0.3, 0.24, -0.04, 0.07); } },
  },
  // BACH'S GHOST: a broad man in a full wig, rolls of it down both sides, a brown coat and a white jabot; he plays
  bach: {
    tail: { at: [-0.1, 0.68, 0], make(s) { wisp(s, "#ffe6b0", "#f0c878", 0.38, 0); } },
    body: { at: [-0.1, 0.66, 0], make(s) {
      s.lathe("#6a3e1a", [[0.001, 0], [0.38, 0.02], [0.42, 0.18], [0.38, 0.5], [0.26, 0.74], [0.001, 0.78]]);
      s.box("#b8864a", 0.33, 0.34, 0, 0.1, 0.42, 0.24);
      for (let i = 0; i < 5; i++) s.ball("#ffd86a", 0.385, 0.16 + i * 0.09, 0, 0.026);
      for (let i = 0; i < 3; i++) s.ball("#ffffff", 0.25 + i * 0.03, 0.7 - i * 0.07, 0, [0.06, 0.05, 0.1 - i * 0.02]);
      for (const k of [-1, 1]) s.box("#8a5428", 0.18, 0.4, 0.3 * k, 0.32, 0.12, 0.05, { r: [0, 0.2 * k, -0.3] });
    } },
    head: { at: [-0.06, 1.48, 0], make(s) {
      s.ball("#f6ead8", 0.02, 0.18, 0, [0.27, 0.27, 0.26]);
      s.ball("#efe0cc", 0.12, 0.0, 0, [0.16, 0.1, 0.18]);
      eyes(s, 0.22, 0.24, 0, 0.065, { gap: 0.11 });
      brow(s, 0.27, 0.33, 0.11, { col: "#8a6a4a", w: 0.16, h: 0.05, a: -0.4 });
      s.ball("#ecd8c0", 0.29, 0.17, 0, 0.065);
      mouth(s, "#8a5a4a", 0.26, 0.08, 0.07, -0.012);
      for (const [x, y, z, r] of [[-0.02, 0.4, 0, 0.22], [0.08, 0.41, 0.12, 0.15], [0.08, 0.41, -0.12, 0.15], [-0.14, 0.36, 0.14, 0.18], [-0.14, 0.36, -0.14, 0.18], [-0.2, 0.24, 0, 0.2]]) s.ball("#fbf8ee", x, y, z, r);
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) s.ball(i % 2 ? "#f2ead6" : "#fbf8ee", -0.04 - i * 0.02, 0.24 - i * 0.14, 0.27 * k, 0.1);
      for (let i = 0; i < 3; i++) s.ball("#f2ead6", -0.24, 0.1 - i * 0.14, 0, 0.12);
    } },
    armF: { at: [-0.04, 1.34, 0.36], make(s) { s.pill("#6a3e1a", [0, 0, 0], [0.4, -0.12, -0.06], 0.11); s.ring("#ffffff", 0.44, -0.13, -0.06, 0.1, 0.04, { r: [0, PI / 2, 0] }); s.ball("#f6ead8", 0.54, -0.14, -0.06, 0.1); } },
    armB: { at: [-0.04, 1.34, -0.36], make(s) { s.pill("#5a3214", [0, 0, 0], [0.4, -0.12, 0.06], 0.11); s.ring("#ffffff", 0.44, -0.13, 0.06, 0.1, 0.04, { r: [0, PI / 2, 0] }); s.ball("#f6ead8", 0.54, -0.14, 0.06, 0.1); } },
  },
  // RACHMANINOFF'S GHOST: very tall, in a long dark coat, his hair cropped close, a long stern face and big hands
  rachmaninoff: {
    tail: { at: [-0.1, 0.7, 0], make(s) { wisp(s, "#bfe0ea", "#8fc0d0", 0.32, 0); } },
    body: { at: [-0.1, 0.68, 0], make(s) {
      s.lathe("#1e3a46", [[0.001, 0], [0.3, 0.02], [0.32, 0.16], [0.28, 0.6], [0.24, 0.92], [0.001, 0.96]]);
      s.box("#e8f0f4", 0.22, 0.86, 0, 0.05, 0.14, 0.12);
      s.box("#0c1c24", 0.25, 0.8, 0, 0.03, 0.14, 0.05);
      for (const k of [-1, 1]) s.box("#2a4a56", 0.21, 0.62, 0.1 * k, 0.04, 0.46, 0.06, { r: [0.12 * k, 0, 0] });
      for (let i = 0; i < 3; i++) s.ball("#8fb0bc", 0.3, 0.18 + i * 0.13, 0, 0.026);
    } },
    head: { at: [-0.06, 1.7, 0], make(s) {
      s.ball("#e2eef4", 0, 0.18, 0, [0.21, 0.29, 0.2]);
      s.ball("#9ab6c2", -0.04, 0.33, 0, [0.2, 0.15, 0.2]);
      for (const k of [-1, 1]) s.ball("#d6e6ee", -0.02, 0.17, 0.2 * k, [0.04, 0.07, 0.03]);
      eyes(s, 0.16, 0.22, 0, 0.05, { gap: 0.09 });
      brow(s, 0.2, 0.29, 0.09, { col: "#2a4a56", w: 0.13, h: 0.045, a: 0.05 });
      s.cone("#d6e6ee", [0.19, 0.2, 0], [0.27, 0.08, 0], 0.04, { seg: 8 });
      for (const k of [-1, 1]) s.box("#b8ccd6", 0.18, 0.05, 0.08 * k, 0.02, 0.1, 0.012, { r: [0.2 * k, 0, 0] });
      s.box("#2a4a56", 0.195, -0.02, 0, 0.02, 0.02, 0.09);
    } },
    armF: { at: [-0.06, 1.5, 0.28], make(s) { s.pill("#1e3a46", [0, 0, 0], [0.36, -0.08, 0], 0.085); s.ring("#e8f0f4", 0.4, -0.09, 0, 0.08, 0.03, { r: [0, PI / 2, 0] }); s.ball("#e2eef4", 0.5, -0.1, 0, 0.1); } },
    armB: { at: [-0.06, 1.5, -0.28], make(s) { s.pill("#163038", [0, 0, 0], [0.36, -0.08, 0], 0.085); s.ring("#e8f0f4", 0.4, -0.09, 0, 0.08, 0.03, { r: [0, PI / 2, 0] }); s.ball("#e2eef4", 0.5, -0.1, 0, 0.1); } },
  },
  // Bach's organ: a row of pipes across the street, tall in the middle, on a wooden case, their mouths toward the
  // enemy (+x); z runs across the street, half a street to either side
  bachpipes: {
    pipes: { at: [0, 0, 0], make(s) {
      s.box("#5a3214", 0, 0.16, 0, 0.36, 0.32, 5.0);
      s.box("#8a5428", 0, 0.34, 0, 0.42, 0.06, 5.1);
      for (let i = 0; i < 17; i++) {
        const z = -2.4 + i * 0.3, u = 1 - Math.abs(z) / 2.5, h = 0.9 + u * u * 1.7 + (i % 2) * 0.2, r = 0.1 + u * 0.05;
        s.cone("#d8c890", [0, 0.37, z], [0, 0.56, z], r * 0.6, { seg: 10 });
        s.cyl(i % 2 ? "#f0e4b8" : "#e2d29a", [0, 0.5, z], [0, 0.5 + h, z], r, r, { seg: 12 });
        s.box("#3a2a10", r * 0.9, 0.66, z, 0.02, 0.07, r * 0.9);
        s.ring("#fff3c0", 0, 0.5 + h, z, r, 0.012, { r: [PI / 2, 0, 0] });
      }
    } },
  },
  // Rachmaninoff's great bell, bronze, a crown on top and its clapper showing
  rachbell: {
    bell: { at: [0, 0, 0], make(s) {
      s.lathe("#b8862a", [[0.62, 0.0], [0.6, 0.05], [0.5, 0.16], [0.38, 0.46], [0.33, 0.74], [0.27, 0.92], [0.16, 0.99], [0.001, 1.0]]);
      s.cyl("#3a2a10", [0, 0.015, 0], [0, 0.03, 0], 0.58, 0.58, { seg: 24 });
      s.ring("#e0b04a", 0, 0.05, 0, 0.58, 0.035, { r: [PI / 2, 0, 0] });
      s.ring("#e0b04a", 0, 0.62, 0, 0.36, 0.02, { r: [PI / 2, 0, 0] });
      s.ring("#8a6020", 0, 1.06, 0, 0.1, 0.035);
      s.cyl("#8a6020", [0, 0.5, 0], [0, 0.12, 0], 0.025);
      s.ball("#6a4a1a", 0, 0.08, 0, 0.09);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.ball("#e0b04a", Math.cos(a) * 0.36, 0.5, Math.sin(a) * 0.36, 0.025); }
    } },
  },
};
