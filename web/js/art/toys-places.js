// LAMPLIT TOYS, places 5 to 10: the night market, the Kaffeehaus square, the fair,
// the toymaker's workshop, the rooftops, the clock tower. toys-world.js lays them.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { mix, PI, TAU, maker } from "./kit.js";
import { bell } from "./toys-figures2.js";
import { PLACES8, GROUND8 } from "./toys-places8.js";
import { PLACES9, GROUND9 } from "./toys-places9.js";
import { PLACES10, GROUND10 } from "./toys-places10.js";
import { PLACES11, GROUND11 } from "./toys-places11.js";
import { PLACES2, GROUND2 } from "./toys-places2.js";
import { PLACES3, GROUND3 } from "./toys-places3.js";
import { PLACES4, GROUND4 } from "./toys-places4.js";
import { PLACES5, GROUND5 } from "./toys-places5.js";
import { PLACES6, GROUND6 } from "./toys-places6.js";
import { PLACES7, GROUND7 } from "./toys-places7.js";
import { PLACES_W, GROUND_W } from "./toys-woods.js";
import { PLACES_M, GROUND_M } from "./toys-marsh.js";
import { PLACES_M2, GROUND_M2 } from "./toys-marsh2.js";
import { PLACES_D2, GROUND_D2 } from "./toys-danube2.js";
import { PLACES_D3, GROUND_D3 } from "./toys-danube3.js";
import { PLACES_D4, GROUND_D4 } from "./toys-danube4.js";

const GOLD = "#f2bd3f", LIT = ["#ffd27a", "#ffbf5e", "#ffe0a0"], OFF = "#12142e", WOOD = "#7a5030", DARK = "#4a3040";
const stripes = (s, cols, a, b, y, z, d, drop = 0.16, n0) => { const n = n0 || Math.max(4, Math.round((b - a) / 0.28)), w = (b - a) / n; for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * w; s.box(cols[i % cols.length], x, y, z, w, 0.05, d, { r: [0.16, 0, 0] }); s.box(cols[i % cols.length], x, y - drop * 0.5 - d * 0.08, z + d / 2, w, drop, 0.04); } };
const gear = (s, col, x, y, z, r, n, o = {}) => { s.add(new T.CylinderGeometry(r * 0.86, r * 0.86, o.d || 0.16, 28), col, { p: [x, y, z], r: [PI / 2, 0, 0] }); s.add(new T.CylinderGeometry(r * 0.3, r * 0.3, (o.d || 0.16) + 0.08, 16), mix(col, "#1a1020", 0.4), { p: [x, y, z], r: [PI / 2, 0, 0] }); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + (o.a || 0); s.box(col, x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94, z, r * 0.22, (TAU * r) / n * 0.5, o.d || 0.16, { r: [0, 0, a] }); } for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.ball(mix(col, "#1a1020", 0.5), x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, z + (o.d || 0.16) * 0.5, [r * 0.12, r * 0.12, 0.02]); } };
const bulbs = (s, x0, y0, x1, y1, z, sag, n, cols) => { const p = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - Math.sin(u * PI) * sag, z]; s.tube("#2a2450", [p(0), p(0.25), p(0.5), p(0.75), p(1)], 0.012, { seg: 16 }); for (let i = 1; i < n; i++) { const [x, y, zz] = p(i / n); s.ball(cols[i % cols.length], x, y - 0.06, zz, [0.06, 0.075, 0.06], { glow: true }); } };
const lantern = (s, x, y, z, col, r = 0.16) => { s.cyl("#2a2450", [x, y, z], [x, y + r * 1.6, z], 0.012, 0.012, { seg: 5 }); s.ball(col, x, y, z, [r, r * 1.12, r], { glow: true }); s.cyl(GOLD, [x, y + r, z], [x, y + r * 1.25, z], r * 0.4, r * 0.4, { seg: 10 }); s.cyl(GOLD, [x, y - r * 1.2, z], [x, y - r, z], r * 0.36, r * 0.36, { seg: 10 }); };
const pile = (s, q, x, y, z, w, cols, r = 0.075) => { for (let i = 0; i < Math.round(w / (r * 1.7)); i++) for (let j = 0; j < 2; j++) s.ball(cols[Math.floor(q() * cols.length)], x - w / 2 + r + i * r * 1.7, y + (j ? r * 0.9 : 0), z + (j ? -r : r * 0.6) + q() * 0.03, r * (0.85 + q() * 0.3)); };
const table = (s, q, x, z, k = 1) => { s.cyl("#f4ead8", [x, 0.56, z], [x, 0.6, z], 0.36 * k, 0.36 * k, { seg: 22 }); s.ring("#c9a45a", x, 0.58, z, 0.36 * k, 0.018, { r: [PI / 2, 0, 0] }); s.cyl("#2c3468", [x, 0.04, z], [x, 0.56, z], 0.035); s.lathe("#2c3468", [[0.001, 0], [0.2, 0], [0.1, 0.06], [0.001, 0.08]], { p: [x, 0, z], seg: 14 }); s.lathe("#fffaf0", [[0.001, 0], [0.05, 0], [0.08, 0.1], [0.001, 0.1]], { p: [x + 0.1, 0.6, z + 0.06], seg: 12 }); s.cyl("#fff0b8", [x - 0.12, 0.6, z], [x - 0.12, 0.72, z], 0.035, 0.03, { seg: 8, glow: true }); };
const chair = (s, x, z, f) => { s.cyl("#8a4a2c", [x, 0.34, z], [x, 0.38, z], 0.17, 0.17, { seg: 14 }); for (const [a, b] of [[0.12, 0.1], [-0.12, 0.1], [0.12, -0.1], [-0.12, -0.1]]) s.cyl("#5a2f1c", [x + a, 0, z + b], [x + a * 0.8, 0.34, z + b * 0.8], 0.02, 0.02, { seg: 6 }); s.add(new T.TorusGeometry(0.16, 0.022, 6, 18, PI * 1.2), "#8a4a2c", { p: [x - 0.14 * f, 0.6, z], r: [0, PI / 2, 0.0] }); for (const b of [0.14, -0.14]) s.cyl("#8a4a2c", [x - 0.14 * f, 0.36, z + b], [x - 0.14 * f, 0.6, z + b], 0.02, 0.02, { seg: 6 }); };

export const PLACES = {
  /* ------------------------------------------------------------ the night market */
  market: {
    fog: "#231c4e", ground: "#8078a0", sky: [[0, "#06061f"], [0.45, "#15124a"], [0.8, "#372363"], [1, "#6a3a72"]], halo: "#ffb060", ledge: ["#6b4a3a", "#7a5844", "#c9b08a"],
    build(s, pl, q, { house, L, under }) {
      const cols = ["#7a4c6c", "#4f5a8a", "#8a5a46", "#3f6a6a", "#6a4a80", "#7a6a44"];
      let x = 0, i = 0; for (const w of [3.4, 2.8, 3.8, 2.6, 3.6, 3.0, 2.8, 3.2]) { if (x + w > L + 0.01) break; house(s, q, x + w / 2, -6.6, w - 0.06, 2.9 + q() * 1.3, 2, cols[i % 6], { lit: 0.42 }); x += w; i++; } if (x < L) house(s, q, (x + L) / 2, -6.6, L - x - 0.06, 3.4, 2, cols[i % 6]);
      // stalls where no roof is walked on
      for (const [sx, c, kind] of [[8.6, ["#c8415a", "#f0e2c8"], 0], [15.9, ["#3a8f7a", "#f0e2c8"], 1], [24.6, ["#d98a2e", "#f0e2c8"], 2], [1.0, ["#5a6ac8", "#f0e2c8"], 3]]) {
        for (const d of [-0.75, 0.75]) s.cyl("#8a5a3a", [sx + d, 0, -3.9], [sx + d, 1.5, -3.9], 0.045); for (const d of [-0.75, 0.75]) s.cyl("#8a5a3a", [sx + d, 0, -4.7], [sx + d, 1.75, -4.7], 0.045);
        stripes(s, c, sx - 0.95, sx + 0.95, 1.62, -4.3, 1.1, 0.2); s.box(WOOD, sx, 0.25, -4.1, 1.5, 0.5, 0.5); s.box("#b07a4a", sx, 0.53, -4.05, 1.6, 0.06, 0.66);
        if (kind === 0) pile(s, q, sx, 0.62, -3.95, 1.3, ["#d8452e", "#e8a03a", "#c8352e"]); else if (kind === 1) { for (const d of [-0.5, 0, 0.5]) { s.ball("#e07a2c", sx + d, 0.72, -4.0, [0.2, 0.16, 0.18]); s.cyl("#4f7a2c", [sx + d, 0.86, -4.0], [sx + d + 0.03, 0.94, -4.0], 0.025); } }
        else if (kind === 2) { for (const d of [-0.45, 0.02, 0.5]) { s.cyl("#e8d2a0", [sx + d, 0.56, -4], [sx + d, 0.66, -4], 0.18, 0.2, { seg: 16 }); s.ball("#f2dca8", sx + d, 0.7, -4, [0.17, 0.06, 0.17]); } } else { for (let k = 0; k < 7; k++) { s.cyl(["#7ac8a0", "#c88ad8", "#e8b04a"][k % 3], [sx - 0.6 + k * 0.2, 0.56, -4.02], [sx - 0.6 + k * 0.2, 0.8, -4.02], 0.06, 0.05, { seg: 10 }); s.ball("#c9a45a", sx - 0.6 + k * 0.2, 0.83, -4.02, 0.035); } }
        lantern(s, sx - 0.5, 1.3, -3.72, "#ffcf7a", 0.11); lantern(s, sx + 0.5, 1.3, -3.72, "#ff9a6a", 0.11);
      }
      // the great scales, barrels of pickles, a cart with one wheel
      const SX = 11.9; s.cyl("#8a6a3a", [SX, 0, -5.2], [SX, 2.7, -5.2], 0.09); s.ball(GOLD, SX, 2.76, -5.2, 0.13); s.cyl(GOLD, [SX - 1.0, 2.46, -5.2], [SX + 1.0, 2.66, -5.2], 0.045); for (const [d, y] of [[-1, 1.5], [1, 1.75]]) { for (const k of [-0.3, 0.3]) s.cyl("#c9a45a", [SX + d, y + 0.95, -5.2], [SX + d + k, y, -5.2], 0.012, 0.012, { seg: 5 }); s.lathe("#d9a441", [[0.001, -0.14], [0.25, -0.1], [0.4, 0.0], [0.36, 0.02], [0.2, -0.05], [0.001, -0.06]], { p: [SX + d, y, -5.2], seg: 20 }); pile(s, q, SX + d, y + 0.04, -5.2, 0.4, d < 0 ? ["#9ad05a", "#7ab83e"] : ["#e8a03a", "#d8452e"], 0.08); }
      for (const [bx, bz] of [[7.3, -3.85], [7.75, -4.05], [16.9, -3.9], [23.7, -3.85]]) { s.cyl("#6b4630", [bx, 0, bz], [bx, 0.56, bz], 0.21, 0.21, { seg: 14 }); for (const h of [0.12, 0.44]) s.ring("#2c3468", bx, h, bz, 0.215, 0.022, { r: [PI / 2, 0, 0] }); s.cyl("#7a9a3a", [bx, 0.55, bz], [bx, 0.57, bz], 0.18, 0.18, { seg: 12 }); for (let k = 0; k < 4; k++) s.ball("#5a8a2e", bx - 0.08 + (k % 2) * 0.14, 0.58, bz - 0.07 + (k > 1 ? 0.13 : 0), [0.045, 0.035, 0.09]); }
      // strings of lanterns from side to side
      for (let k = 0; k < 6; k++) { const a = k * 4.4 + 0.4; bulbs(s, a, 3.3, a + 4.2, 3.5, -3.3, 0.55, 9, ["#ffcf7a", "#ff8a5a", "#ffd9a0"]); if (k % 2) lantern(s, a + 2.1, 2.62, -3.3, "#ff7a5a", 0.2); else lantern(s, a + 2.1, 2.6, -3.3, "#ffcf5a", 0.2); }
      for (let k = 0; k < 26; k++) pl.box(["#b89a5a", "#9ad05a", "#8a7a4a"][k % 3], q() * L, 0.02, -2.4 + q() * 5, 0.18, 0.012, 0.03, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B, cols = [["#c8415a", "#f0e2c8"], ["#3a7fae", "#f0e2c8"], ["#d98a2e", "#f0e2c8"], ["#3a8f7a", "#f0e2c8"], ["#8a5ac0", "#f0e2c8"]][k % 5];
      for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / Math.max(2, Math.round((b - a) / 1.4))) for (const z of [zb + 0.1, zf - 0.08]) s.cyl("#6b4630", [x, y0, z], [x, y, z], 0.045);
      if (l.h === 1) {
        s.box("#1a1234", (a + b) / 2, 0.5, zb + 0.02, b - a - 0.1, 0.9, 0.05); s.box(WOOD, (a + b) / 2, 0.2, mid + 0.14, b - a - 0.2, 0.4, 0.56); s.box("#b07a4a", (a + b) / 2, 0.42, mid + 0.18, b - a - 0.1, 0.05, 0.7);
        for (let x = a + 0.4; x < b - 0.3; x += 0.5) pile(s, q, x, 0.5, mid + 0.34, 0.4, [["#d8452e", "#e8a03a"], ["#9ad05a", "#7ab83e", "#c8e46c"], ["#c8a0e0", "#8a5ac0"], ["#f0d25a", "#e8a03a"]][Math.floor(q() * 4)], 0.065);
        for (let x = a + 0.5; x < b; x += 0.95) lantern(s, x, y - 0.3, zf + 0.1, ["#ffcf7a", "#ff8a5a"][Math.floor(q() * 2)], 0.085);
      } else { s.box("#5a3a30", (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.1); for (let x = a + 0.4; x < b; x += 0.8) { const lit = q() < 0.6; s.box(lit ? LIT[1] : OFF, x, (y0 + y) / 2, zb + 0.17, 0.4, 0.4, 0.03, { glow: lit }); } }
      const n = Math.round((b - a) / 0.26), w = (b - a + 0.2) / n; for (let i = 0; i < n; i++) { const x = a - 0.1 + (i + 0.5) * w; s.box(cols[i % 2], x, y - 0.04, (zf + zb) / 2, w, 0.07, zd + 0.14); s.add(new T.CylinderGeometry(w / 2, w / 2, 0.05, 10, 1, false, 0, PI), cols[i % 2], { p: [x, y - 0.1, zf + 0.1], r: [PI / 2, 0, PI] }); }
      slab(a - 0.1, b + 0.1, y + 0.02, "#e4d4b4", 0.04);
    },
  },
  /* -------------------------------------------------------- the Kaffeehaus square */
  kaffeehaus: {
    fog: "#1b2350", ground: "#8d8aa6", sky: [[0, "#050a24"], [0.45, "#0f1f4e"], [0.8, "#28407a"], [1, "#5a5a92"]], halo: "#ffd08a", ledge: ["#8a7f9a", "#9a90aa", "#cfc4d8"],
    build(s, pl, q, { house, L }) {
      // the long front of the café, cream and gold, every window lit
      const front = (x0, x1, h, col) => {
        s.box(col, (x0 + x1) / 2, h / 2, -6.2, x1 - x0, h, 1.6); s.box("#f2e6c8", (x0 + x1) / 2, h + 0.05, -6.1, x1 - x0 + 0.1, 0.16, 1.6); s.box("#c9a45a", (x0 + x1) / 2, 2.3, -5.36, x1 - x0, 0.08, 0.1); s.box("#3a3058", (x0 + x1) / 2, h + 0.5, -6.3, x1 - x0 - 0.2, 0.8, 1.2);
        for (let x = x0 + 0.75; x < x1 - 0.4; x += 1.22) { s.box("#fff6dc", x, 1.1, -5.37, 0.86, 1.9, 0.06); s.box("#ffcf7a", x, 1.05, -5.33, 0.7, 1.6, 0.04, { glow: true }); s.add(new T.CircleGeometry(0.35, 18, 0, PI), "#ffcf7a", { p: [x, 1.85, -5.3], glow: true }); s.box("#7a5a3a", x, 1.05, -5.29, 0.03, 1.6, 0.02); s.box("#7a5a3a", x, 1.2, -5.29, 0.7, 0.03, 0.02); if (q() < 0.7) { s.ball("#2a1c3a", x - 0.14 + q() * 0.28, 0.62, -5.28, [0.1, 0.12, 0.02]); s.box("#2a1c3a", x, 0.4, -5.28, 0.3, 0.3, 0.02); }
          const lit = q() < 0.55; s.box("#fff6dc", x, 3.0, -5.37, 0.6, 0.9, 0.06); s.box(lit ? LIT[0] : OFF, x, 3.0, -5.33, 0.46, 0.74, 0.04, { glow: lit }); s.box("#c9a45a", x, 3.52, -5.34, 0.74, 0.08, 0.14); }
        for (let x = x0 + 0.14; x < x1; x += 1.22) s.cyl("#fff6dc", [x, 0, -5.32], [x, 2.3, -5.32], 0.07, 0.06, { seg: 10 });
      };
      front(2.2, 11.6, 4.2, "#d8c49a"); house(s, q, 1.1, -6, 2.2, 3.4, 1.8, "#8a5a6a"); house(s, q, 13.0, -6, 2.6, 3.8, 1.8, "#5a7a8a"); front(14.4, 23.4, 4.0, "#c0b0c8"); house(s, q, 24.9, -6, 2.9, 3.5, 1.8, "#7a6a9a");
      // awning and the sign: a steaming cup
      stripes(s, ["#a83a4a", "#f4ead2"], 3.0, 10.8, 2.16, -4.95, 0.8, 0.18); s.lathe("#fffaf0", [[0.001, 0], [0.2, 0], [0.42, 0.3], [0.46, 0.56], [0.001, 0.56]], { p: [6.9, 4.5, -5.6], seg: 20 }); s.add(new T.TorusGeometry(0.2, 0.06, 8, 18), "#fffaf0", { p: [7.42, 4.8, -5.6] }); s.ring("#c9a45a", 6.9, 5.04, -5.6, 0.45, 0.04, { r: [PI / 2, 0, 0] }); for (const d of [-0.14, 0.14]) s.tube("#e8e2f4", [[6.9 + d, 5.2, -5.6], [6.98 + d, 5.4, -5.6], [6.84 + d, 5.6, -5.6], [6.94 + d, 5.8, -5.6]], 0.035, { seg: 12 });
      // the fountain
      const FX = 13.0; s.lathe("#9a94b4", [[0.001, 0], [1.2, 0], [1.26, 0.06], [1.2, 0.36], [1.1, 0.38], [1.06, 0.2], [0.001, 0.2]], { p: [FX, 0, -4.3], seg: 34 }); s.cyl("#8ad0f0", [FX, 0.28, -4.3], [FX, 0.3, -4.3], 1.06, 1.06, { seg: 34 }); s.lathe("#b4aecb", [[0.2, 0.2], [0.16, 0.6], [0.1, 0.9], [0.5, 1.0], [0.54, 1.08], [0.1, 1.1], [0.07, 1.4], [0.001, 1.42]], { p: [FX, 0, -4.3], seg: 24 }); s.ball("#c9a45a", FX, 1.52, -4.3, 0.13); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.tube("#bfe9ff", [[FX + Math.cos(a) * 0.5, 1.06, -4.3 + Math.sin(a) * 0.5], [FX + Math.cos(a) * 0.72, 0.9, -4.3 + Math.sin(a) * 0.72], [FX + Math.cos(a) * 0.86, 0.32, -4.3 + Math.sin(a) * 0.86]], 0.024, { seg: 10 }); }
      // tables, chairs, newspapers on sticks
      for (const [x, z] of [[1.6, -3.75], [12.0, -3.4], [14.3, -3.45], [23.3, -3.7], [25.4, -3.6]]) { table(s, q, x, z); chair(s, x - 0.55, z, 1); chair(s, x + 0.55, z + 0.1, -1); }
      for (const x of [2.5, 24.4]) { s.cyl("#5a3a24", [x, 0, -4.1], [x, 1.5, -4.1], 0.03); for (const y of [0.7, 1.15]) { s.cyl("#8a5a34", [x - 0.4, y + 0.14, -4.05], [x + 0.4, y + 0.14, -4.05], 0.022); s.box("#f4ecd8", x, y - 0.06, -4.04, 0.66, 0.36, 0.02); for (let i = 0; i < 4; i++) s.box("#7a7488", x - 0.16 + (i % 2) * 0.3, y + 0.04 - Math.floor(i / 2) * 0.16, -4.02, 0.24, 0.09, 0.01); } }
      for (const x of [2.0, 11.8, 14.5, 23.6]) { s.cyl("#b0584a", [x, 0, -5.0], [x, 0.3, -5.0], 0.16, 0.22, { seg: 12 }); s.ball("#3a7a52", x, 0.62, -5.0, [0.3, 0.36, 0.3]); s.ball("#2f6a4c", x + 0.06, 0.92, -5.0, [0.22, 0.26, 0.22]); }
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      if (l.h === 1) { s.box(C[0], (a + b) / 2, y / 2, (zb + zf) / 2 - 0.02, b - a, y, zd); for (let x = a + 0.3; x < b - 0.1; x += 0.62) { s.box(C[1], x, y * 0.46, zf + 0.0, 0.5, y * 0.66, 0.06); s.ball("#c9a45a", x, y * 0.46, zf + 0.04, [0.09, 0.09, 0.02]); } slab(a, b, y, C[2], 0.1); for (let x = a + 0.9; x < b - 0.6; x += 1.5) if (q() < 0.55) { s.cyl("#f4ead8", [x, y + 0.3, zb + 0.4], [x, y + 0.33, zb + 0.4], 0.2, 0.2, { seg: 16 }); s.cyl("#2c3468", [x, y, zb + 0.4], [x, y + 0.3, zb + 0.4], 0.02); s.cyl("#fff0b8", [x, y + 0.33, zb + 0.4], [x, y + 0.42, zb + 0.4], 0.02, 0.02, { seg: 6, glow: true }); } }
      else { for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 4) { s.cyl("#f2e6c8", [x, y0, zf - 0.16], [x, y, zf - 0.16], 0.06, 0.05, { seg: 10 }); s.ball("#c9a45a", x, y - 0.06, zf - 0.16, 0.09); } s.box("#b8a6c0", (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.1); for (let x = a + 0.4; x < b - 0.2; x += 0.8) { s.box("#ffcf7a", x, (y0 + y) / 2 - 0.02, zb + 0.17, 0.46, 0.62, 0.03, { glow: true }); } slab(a, b, y, "#e6dcc8", 0.12); s.box("#3a3f7a", (a + b) / 2, y + 0.34, zb + 0.28, b - a, 0.04, 0.05); for (let x = a + 0.06; x < b; x += 0.18) s.cyl("#3a3f7a", [x, y, zb + 0.28], [x, y + 0.34, zb + 0.28], 0.015, 0.015, { seg: 5 }); }
    },
  },
  /* ----------------------------------------------------- the fair, the big wheel */
  fair: {
    fog: "#2a1a52", ground: "#8a6f92", sky: [[0, "#0a0626"], [0.45, "#24104e"], [0.8, "#5a226e"], [1, "#8a3f72"]], halo: "#ffb0c0", ledge: ["#7a3f5a", "#8a4f6a", "#d9a441"],
    build(s, pl, q, { house, tree, L }) {
      const tent = (x, z, r, h, c) => { const n = 14; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, g = new T.ConeGeometry(r * 1.12, h * 0.62, n, 1, true, a, TAU / n); s.add(g, i % 2 ? c : "#f4e6d2", { p: [x, h * 0.4 + h * 0.31 + 0.001, z] }); s.add(new T.CylinderGeometry(r, r * 1.02, h * 0.42, n, 1, true, a, TAU / n), i % 2 ? c : "#f4e6d2", { p: [x, h * 0.21, z] }); } s.add(new T.CylinderGeometry(r * 1.13, r * 1.13, 0.16, n), GOLD, { p: [x, h * 0.42, z] }); s.ball(GOLD, x, h * 1.04, z, 0.12); s.cyl("#5a3a4a", [x, h, z], [x, h + 0.6, z], 0.03); s.box(c, x + 0.24, h + 0.5, z, 0.46, 0.2, 0.02); s.box("#1a0f2a", x, h * 0.18, z + r * 0.99, 0.6, h * 0.36, 0.05); s.box("#ffcf7a", x, h * 0.17, z + r * 1.01, 0.4, h * 0.3, 0.04, { glow: true }); };
      tent(3.6, -8.4, 2.2, 3.8, "#c8415a"); tent(13.2, -9.6, 2.6, 4.4, "#3a6fc8"); tent(21.4, -8.6, 2.0, 3.5, "#3a8f7a"); tent(8.4, -10.4, 1.8, 3.2, "#d98a2e"); tent(25.6, -10.6, 1.6, 3.0, "#8a4ac0");
      // the carousel
      const CX = 17.0, CZ = -5.6; s.cyl("#a83a4a", [CX, 0, CZ], [CX, 0.22, CZ], 1.5, 1.5, { seg: 30 }); s.ring(GOLD, CX, 0.22, CZ, 1.5, 0.05, { r: [PI / 2, 0, 0] }); s.cyl("#f4e6d2", [CX, 0.2, CZ], [CX, 2.3, CZ], 0.3, 0.3, { seg: 16 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.add(new T.ConeGeometry(1.72, 1.0, 12, 1, true, a, TAU / 12), i % 2 ? "#c8415a" : "#f4e6d2", { p: [CX, 2.9, CZ] }); s.ball(i % 2 ? "#ffd27a" : "#ff9a8a", CX + Math.cos(a) * 1.7, 2.36, CZ + Math.sin(a) * 1.7, 0.075, { glow: true }); } s.add(new T.CylinderGeometry(1.72, 1.72, 0.2, 24), GOLD, { p: [CX, 2.36, CZ] }); s.ball(GOLD, CX, 3.46, CZ, 0.13);
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3, x = CX + Math.cos(a) * 1.12, z = CZ + Math.sin(a) * 1.12, y = 0.8 + (i % 2) * 0.24; s.cyl("#f2d58a", [x, 0.2, z], [x, 2.3, z], 0.03); const c = ["#f3ead8", "#8fb4ff", "#ff9ab0", "#c8e46c"][i % 4]; s.pill(c, [x - 0.2, y, z], [x + 0.2, y, z], 0.13); s.pill(c, [x + 0.22, y + 0.04, z], [x + 0.36, y + 0.3, z], 0.08); s.ball(c, x + 0.44, y + 0.3, z, [0.12, 0.07, 0.07]); for (const d of [-0.16, 0.16]) s.cyl(c, [x + d, y - 0.1, z], [x + d * 1.5, y - 0.34, z], 0.035); s.ball("#c8323f", x, y + 0.12, z, [0.1, 0.05, 0.1]); }
      // the ticket booth, the strong man's hammer, balloons
      const BX = 7.2; s.box("#3a6fc8", BX, 0.8, -4.6, 1.1, 1.6, 0.9); s.box("#f4e6d2", BX, 1.0, -4.13, 0.8, 0.6, 0.05); s.box("#ffcf7a", BX, 1.02, -4.1, 0.64, 0.46, 0.04, { glow: true }); stripes(s, ["#c8415a", "#f4e6d2"], BX - 0.7, BX + 0.7, 1.72, -4.4, 1.0, 0.18); s.star(GOLD, BX, 2.15, -4.3, 0.26, 0.06);
      const HX = 24.6; s.box("#8a4ac0", HX, 1.6, -4.7, 0.5, 3.2, 0.2); for (let i = 0; i < 9; i++) s.box(i % 2 ? "#f4e6d2" : "#ffd27a", HX, 0.4 + i * 0.3, -4.58, 0.4 - i * 0.02, 0.06, 0.03); bell(s, HX, 3.3, -4.6, 0.2); s.cyl("#5a3a4a", [HX, 0, -4.4], [HX, 0.16, -4.4], 0.3, 0.3, { seg: 16 }); s.cyl("#8a5a34", [HX + 0.5, 0.05, -4.3], [HX + 0.95, 0.75, -4.4], 0.035); s.cyl("#c8415a", [HX + 0.36, 0.08, -4.3], [HX + 0.66, 0.0, -4.2], 0.14, 0.14, { seg: 12 });
      for (const [x, z] of [[8.5, -4.3], [0.6, -4.2], [18.9, -4.1]]) for (let i = 0; i < 6; i++) { const bx = x + Math.cos(i * 2.2) * 0.3, by = 1.5 + (i % 3) * 0.28, bz = z + Math.sin(i * 2.2) * 0.2; s.cyl("#c9c4dc", [x, 0.4, z], [bx, by - 0.16, bz], 0.008, 0.008, { seg: 4 }); s.ball(["#ff6f81", "#ffd24a", "#7be3ff", "#a4dd55", "#c98bff", "#ff9a3c"][i], bx, by, bz, [0.15, 0.18, 0.15]); }
      for (let k = 0; k < 6; k++) bulbs(s, k * 4.4 + 0.2, 3.1, k * 4.4 + 4.5, 3.1, -3.4, 0.5, 11, ["#ffd27a", "#ff9ab0", "#9fe8ff", "#c8f07a"]);
      for (let k = 0; k < 60; k++) pl.box(["#ff8fb1", "#ffd24a", "#7be3ff", "#a4dd55"][k % 4], q() * L, 0.015, -2.5 + q() * 5.2, 0.07, 0.01, 0.05, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B, c = ["#c8415a", "#3a6fc8", "#3a8f7a", "#8a4ac0", "#d98a2e"][k % 5];
      if (l.h === 1) { for (let x = a; x < b - 0.05; x += 0.3) s.box(Math.round((x - a) / 0.3) % 2 ? c : "#f4e6d2", x + 0.15, y / 2, zf - 0.06, 0.3, y, 0.06); s.box(mix(c, "#1a0f2a", 0.5), (a + b) / 2, y / 2, (zb + zf) / 2 - 0.06, b - a, y, zd - 0.12); for (let x = a + 0.15; x < b; x += 0.45) s.ball(["#ffd27a", "#ff9ab0"][Math.round(x * 2) % 2], x, y - 0.1, zf + 0.02, 0.05, { glow: true }); }
      else { for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 3) { s.cyl("#f4e6d2", [x, y0, zf - 0.14], [x, y, zf - 0.14], 0.055); for (let i = 0; i < 4; i++) s.ring(c, x, y0 + 0.14 + i * 0.2, zf - 0.14, 0.057, 0.02, { r: [PI / 2 + 0.5, 0, 0] }); } s.box(mix(c, "#1a0f2a", 0.55), (a + b) / 2, (y0 + y) / 2, zb + 0.08, b - a, y - y0, 0.08); for (let x = a + 0.1; x < b; x += 0.36) s.ball("#ffd27a", x, y - 0.12, zf + 0.02, 0.045, { glow: true }); }
      slab(a, b, y, C[2], 0.1); s.box(c, (a + b) / 2, y - 0.1, zf + 0.04, b - a + 0.1, 0.12, 0.05);
    },
    // the big wheel turns
    live(group) {
      const b = new Solid(), w = new Solid(), R = 4.6;
      for (const z of [-0.6, 0.6]) for (const d of [-1, 1]) b.cyl("#6a4a9a", [d * 2.4, 0, z], [0, 5.4, z], 0.16, 0.1);
      for (const z of [-0.42, 0.42]) { w.ring("#8a6ac0", 0, 0, z, R, 0.09); w.ring("#6a4a9a", 0, 0, z, R * 0.6, 0.06); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; w.cyl("#6a4a9a", [0, 0, z], [Math.cos(a) * R, Math.sin(a) * R, z], 0.045, 0.045, { seg: 6 }); } }
      for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; w.ball(["#ffd27a", "#ff9ab0", "#9fe8ff"][i % 3], Math.cos(a) * R, Math.sin(a) * R, 0.52, 0.1, { glow: true }); } w.cyl(GOLD, [0, 0, -0.6], [0, 0, 0.6], 0.4, 0.4, { seg: 18 });
      const car = new Solid(); car.box("#c8415a", 0, -0.62, 0, 0.8, 0.5, 0.7); car.box("#f4e6d2", 0, -0.36, 0, 0.84, 0.06, 0.74); for (const d of [-0.34, 0.34]) car.cyl(GOLD, [d, -0.34, 0], [d * 0.4, 0.06, 0], 0.03); car.add(new T.ConeGeometry(0.6, 0.34, 10), "#c8415a", { p: [0, 0.08, 0] }); car.box("#ffcf7a", 0, -0.3, 0, 0.6, 0.16, 0.5, { glow: true });
      const mats = [toon({ color: "#b0a8d8" }), outline("#05061a", 0.03)];
      const glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
      const mesh = (o) => { const g = new T.Group(), geo = weld(o.l); g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1])); if (o.glow.length) g.add(new T.Mesh(weld(o.glow), glow)); return g; };
      const base = mesh(b), wheel = mesh(w), cars = Array.from({ length: 12 }, () => mesh(car)), all = new T.Group(); wheel.position.y = 5.4; all.add(base, wheel, ...cars); all.position.z = -13; all.scale.setScalar(1.18); group.add(all);
      return (f, cx, LEN) => { all.position.x = (Math.floor((cx - 6) / LEN + 0.5)) * LEN + 8.4; const t = f.t * 0.16; wheel.rotation.z = t; cars.forEach((c, i) => { const a = t + (i / 12) * TAU; c.position.set(Math.cos(a) * 4.6, 5.4 + Math.sin(a) * 4.6, 0); c.rotation.z = Math.sin(f.t * 1.4 + i) * 0.08; }); };
    },
  },
  /* -------------------------------------------------------- the toymaker's workshop */
  workshop: {
    fog: "#2a1c34", ground: "#a08468", sky: [[0, "#1a1026"], [0.5, "#241630"], [1, "#2e1c36"]], halo: "#ffc080", inside: true, ledge: ["#6b4630", "#7a5238", "#a8764a"],
    build(s, pl, q, { L }) {
      // the wall: planks, a wainscot, beams overhead
      for (let x = 0; x < L; x += 0.66) s.box(["#5a3a4a", "#53344a", "#613f4c"][Math.floor(q() * 3)], x + 0.33, 3.4, -6.4, 0.64, 6.8, 0.3); s.box("#7a4f44", L / 2, 1.3, -6.2, L, 0.12, 0.16); s.box("#7a4f44", L / 2, 6.0, -6.1, L, 0.4, 0.4);
      for (let x = 2; x < L; x += 6.6) { s.box("#4a2f34", x, 3.0, -6.1, 0.4, 6.2, 0.36); s.box("#4a2f34", x + 0.9, 5.5, -6.0, 0.24, 1.9, 0.24, { r: [0, 0, 0.8] }); s.box("#4a2f34", x - 0.9, 5.5, -6.0, 0.24, 1.9, 0.24, { r: [0, 0, -0.8] }); }
      // a great window with the moon's blue in it
      for (const wx of [10.0, 21.6]) { s.box("#7a4f44", wx, 3.7, -6.2, 2.5, 3.0, 0.16); s.box("#3a4a9a", wx, 3.7, -6.1, 2.2, 2.7, 0.06); s.box("#5a74c8", wx + 0.4, 4.2, -6.06, 0.8, 0.9, 0.02); for (const d of [-0.55, 0, 0.55]) s.box("#7a4f44", wx + d, 3.7, -6.02, 0.07, 2.7, 0.06); for (const d of [-0.7, 0, 0.7]) s.box("#7a4f44", wx, 3.7 + d, -6.02, 2.2, 0.07, 0.06); }
      // giant tools on the wall
      const saw = (x, y) => { s.box("#cfd6e4", x, y, -5.95, 2.2, 0.5, 0.05, { r: [0, 0, 0.2] }); for (let i = 0; i < 12; i++) s.cone("#cfd6e4", [x - 0.95 + i * 0.17, y - 0.42 + i * 0.034, -5.95], [x - 0.95 + i * 0.17, y - 0.6 + i * 0.034, -5.95], 0.08, { seg: 4 }); s.box("#a8562c", x + 1.36, y + 0.3, -5.9, 0.7, 0.62, 0.14, { r: [0, 0, 0.2] }); }; saw(5.4, 4.3); saw(17.4, 4.6);
      const hammer = (x, y, r) => { s.box("#9a6a42", x, y, -5.9, 0.16, 2.0, 0.14, { r: [0, 0, r] }); s.box("#8a94b0", x - Math.sin(r) * 1.0, y + Math.cos(r) * 1.0, -5.86, 0.9, 0.36, 0.34, { r: [0, 0, r] }); }; hammer(1.0, 4.0, 0.2); hammer(14.2, 4.2, -0.25); hammer(25.4, 4.1, 0.1);
      for (const [x, y, c] of [[7.6, 4.4, "#c8323f"], [8.0, 4.2, "#3a8f7a"], [19.4, 4.3, "#d98a2e"], [23.8, 4.5, "#5a6ac8"]]) { s.cyl(c, [x, y, -5.9], [x, y + 0.8, -5.9], 0.11); s.cyl("#cfd6e4", [x, y, -5.9], [x, y - 0.8, -5.9], 0.04); }
      // shelves of half-built toys
      for (const [x, y, w] of [[3.4, 2.3, 2.6], [12.2, 2.4, 2.0], [16.6, 2.6, 2.4], [24.2, 2.4, 2.4]]) { s.box("#8a5a3a", x, y, -5.7, w, 0.08, 0.6); for (let i = 0; i < w / 0.5; i++) { const tx = x - w / 2 + 0.3 + i * 0.5, k = Math.floor(q() * 5), c = ["#ff8fb1", "#ffa245", "#6fb0ff", "#a4dd55", "#ffd24a", "#c98bff"][Math.floor(q() * 6)]; if (k === 0) { s.ball(c, tx, y + 0.2, -5.6, 0.16); s.ball(mix(c, "#fff", 0.3), tx, y + 0.42, -5.6, 0.11); } else if (k === 1) { s.box(c, tx, y + 0.18, -5.6, 0.28, 0.28, 0.28); } else if (k === 2) { s.cyl(c, [tx, y + 0.04, -5.6], [tx, y + 0.36, -5.6], 0.13, 0.1, { seg: 12 }); s.ball("#ffd9b8", tx, y + 0.46, -5.6, 0.1); } else if (k === 3) { s.cone(c, [tx, y + 0.04, -5.6], [tx, y + 0.5, -5.6], 0.15); s.ball(GOLD, tx, y + 0.52, -5.6, 0.05); } else { s.ring(c, tx, y + 0.24, -5.6, 0.16, 0.05); } } }
      // blocks, a train of thought, pots of paint on the floor
      for (const [x, z, c, r] of [[9.4, -4.2, "#c8415a", 0.3], [9.95, -4.1, "#3a6fc8", -0.2], [9.6, -4.1, "#f2bd3f", 0.6], [17.0, -4.1, "#3a8f7a", 0.2]]) { const up = c === "#f2bd3f" ? 0.5 : 0; s.box(c, x, 0.24 + up, z, 0.46, 0.46, 0.46, { r: [0, r, 0] }); s.box("#fff6e0", x, 0.24 + up, z + 0.2, 0.3, 0.3, 0.1, { r: [0, r, 0] }); }
      for (const [x, z, c] of [[8.9, -3.7, "#ff6f61"], [16.5, -3.8, "#6fb0ff"], [17.5, -3.75, "#ffd24a"], [25.6, -3.8, "#a4dd55"]]) { s.cyl("#aeb9d0", [x, 0, z], [x, 0.3, z], 0.15, 0.17, { seg: 14 }); s.cyl(c, [x, 0.3, z], [x, 0.31, z], 0.15, 0.15, { seg: 14 }); s.ball(c, x + 0.15, 0.2, z + 0.09, [0.04, 0.12, 0.04]); }
      for (let k = 0; k < 70; k++) pl.add(new T.TorusGeometry(0.05 + q() * 0.05, 0.012, 4, 8, PI * 1.4), ["#d9b48a", "#c49a6a", "#e8cfa0"][k % 3], { p: [q() * L, 0.02, -2.6 + q() * 5.6], r: [PI / 2, 0, q() * 6] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      if (l.h === 1) { for (let x = a + 0.12; x <= b; x += (b - a - 0.24) / Math.max(2, Math.round((b - a) / 1.9))) for (const z of [zb + 0.12, zf - 0.12]) { s.box(C[0], x, y / 2, z, 0.16, y, 0.16); } s.box(C[1], (a + b) / 2, 0.24, (zb + zf) / 2, b - a - 0.2, 0.08, zd - 0.2); for (let x = a + 0.5; x < b - 0.4; x += 0.62) { const c = ["#c8415a", "#3a6fc8", "#8a6240", "#f2bd3f"][Math.floor(q() * 4)]; if (q() < 0.5) s.box(c, x, 0.42, zb + 0.5, 0.36, 0.3, 0.36); else s.cyl(c, [x, 0.28, zb + 0.5], [x, 0.6, zb + 0.5], 0.13); } slab(a, b, y, C[2], 0.14); s.box("#5a3a28", (a + b) / 2, y - 0.16, zf + 0.0, b - a, 0.14, 0.06); for (let x = a + 0.6; x < b - 0.4; x += 1.6) { s.box("#8a5a3a", x, y - 0.17, zf + 0.04, 0.5, 0.18, 0.04); s.ball(GOLD, x, y - 0.17, zf + 0.08, 0.035); } if (b - a > 5.5) { s.box("#8a94b0", b - 0.5, y + 0.14, zf - 0.2, 0.4, 0.22, 0.3); s.cyl("#8a94b0", [b - 0.3, y + 0.3, zf - 0.2], [b - 0.3, y + 0.3, zf + 0.2], 0.04); } }
      else { s.box(C[0], (a + b) / 2, (y0 + y) / 2, zb + 0.06, b - a, y - y0, 0.06); for (const x of [a + 0.06, b - 0.06, (a + b) / 2]) s.box(C[1], x, (y0 + y) / 2, (zb + zf) / 2, 0.1, y - y0, zd); for (let x = a + 0.3; x < b - 0.2; x += 0.34) if (q() < 0.75) { const c = ["#c8415a", "#3a6fc8", "#3a8f7a", "#f2bd3f", "#8a4ac0"][Math.floor(q() * 5)], h = 0.3 + q() * 0.3; if (q() < 0.6) s.box(c, x, y0 + h / 2, zb + 0.3, 0.14 + q() * 0.1, h, 0.3); else s.ball(c, x, y0 + 0.14, zb + 0.34, 0.14); } slab(a, b, y, C[2], 0.1); }
    },
    live(group) {
      const mats = [toon({ color: "#c8b0a0" }), outline("#1a0c14", 0.026)], gs = [];
      for (const [x, y, r, n, c, sp] of [[5.8, 5.2, 0.9, 12, "#c9a45a", 0.4], [7.15, 4.75, 0.55, 8, "#a8563a", -0.66], [13.6, 5.2, 0.7, 10, "#8a94b0", 0.5], [14.7, 5.1, 0.46, 7, "#c9a45a", -0.72], [22.9, 5.4, 0.8, 11, "#a8563a", -0.45]]) { const s = new Solid(); gear(s, c, 0, 0, 0, r, n); const geo = weld(s.l), g = new T.Group(); g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1])); g.position.set(x, y, -5.8); g.userData = { x, sp }; group.add(g); gs.push(g); }
      return (f, cx, LEN) => { for (const g of gs) { g.rotation.z = f.t * g.userData.sp; g.position.x = Math.round((cx - g.userData.x) / LEN) * LEN + g.userData.x; } };
    },
  },
  /* ------------------------------------------------------------------- the rooftops */
  rooftops: {
    fog: "#24387a", ground: "#7a8aa8", sky: [[0, "#060c30"], [0.4, "#12235e"], [0.75, "#2f4a96"], [1, "#6a78b8"]], halo: "#ffd890", high: true, ledge: ["#7a4a50", "#8a5658", "#b8706a"],
    build(s, pl, q, { house, L, under }) {
      // the roofs below, climbing away: tiles, gables, chimneys with a light in them
      const roof = (x, y, z, w, h, d, c) => { const g = new T.BufferGeometry(), a = w / 2, b = d / 2, v = [[-a, 0, b], [a, 0, b], [-a, h, 0], [a, h, 0], [-a, 0, -b], [a, 0, -b]], f = [[0, 1, 3], [0, 3, 2], [4, 2, 3], [4, 3, 5], [0, 2, 4], [1, 5, 3]], P = []; for (const t of f) for (const i of t) P.push(...v[i]); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); s.add(g, c, { p: [x, y, z] }); s.box(mix(c, "#ffffff", 0.2), x, y + h, z, w, 0.1, 0.12); for (let k = 1; k < 4; k++) s.box(mix(c, "#10122e", 0.25), x, y + h * (k / 4), z + b * (1 - k / 4) + 0.01, w, 0.03, 0.04); };
      const cols = ["#b0585a", "#6a6ab0", "#a05a7a", "#4f86a0", "#b8764e"];
      const row = (z, y0, hh, d, i0, fade, kd) => { for (let x = 0, i = i0; x < L - 0.5; i++) { const w = Math.min(L - x, 2.6 + q() * 2), c = mix(cols[i % 5], "#1a2460", fade), y = y0 + q() * 0.5, h = hh + q() * 0.7; s.box(mix("#d8cce0", "#1a2460", 0.2 + fade), x + w / 2, y - 1.4, z, w - 0.14, 2.9, d * 0.8); roof(x + w / 2, y, z, w - 0.06, h, d, c); const n = Math.max(1, Math.round(w / 1.4)); for (let k = 0; k < n; k++) { const dx = x + ((k + 0.5) / n) * w, lit = q() < 0.62; s.box("#e0d6ea", dx, y + h * 0.36, z + d * 0.36, 0.56 * kd, 0.62 * kd, 0.5); s.box(lit ? LIT[k % 3] : OFF, dx, y + h * 0.36, z + d * 0.36 + 0.27, 0.34 * kd, 0.4 * kd, 0.04, { glow: lit }); s.add(new T.ConeGeometry(0.46 * kd, 0.4 * kd, 4), mix(c, "#10122e", 0.25), { p: [dx, y + h * 0.36 + 0.5 * kd, z + d * 0.36], r: [0, PI / 4, 0] }); } if (q() < 0.75) { const bx = x + w * (0.2 + q() * 0.6); s.box(mix("#a8605a", "#1a2460", fade), bx, y + h * 0.9, z - 0.2, 0.36, 0.9, 0.36); s.box("#c9b4c4", bx, y + h * 0.9 + 0.48, z - 0.2, 0.46, 0.1, 0.46); for (const k of [-0.09, 0.09]) s.cyl("#b8643e", [bx + k, y + h * 0.9 + 0.5, z - 0.2], [bx + k, y + h * 0.9 + 0.74, z - 0.2], 0.07, 0.06, { seg: 8 }); } x += w; } };
      row(-7.4, 0.35, 1.5, 3.0, 0, 0, 1); row(-11.0, 1.7, 1.7, 3.2, 2, 0.28, 1.05);
      // a cathedral, its zigzag roof; a dome, far off
      const cx = 8.8, cz = -15; s.box("#4a5aa0", cx, 2, cz, 2.0, 6, 2); s.add(new T.ConeGeometry(1.4, 6.4, 8), "#3f4f94", { p: [cx, 8, cz] }); s.ball(GOLD, cx, 11.3, cz, 0.14); s.box("#4a5aa0", cx + 3.6, 1.6, cz, 5.4, 2.6, 2); roof(cx + 3.6, 2.8, cz, 5.5, 2.0, 2.6, "#5a4a8a"); for (let i = 0; i < 9; i++) s.box(i % 2 ? "#f2bd3f" : "#7be3c0", cx + 1.3 + i * 0.56, 3.5 + (i % 2) * 0.4, cz + 0.8, 0.5, 0.2, 0.08, { r: [-0.6, 0, 0.6 * (i % 2 ? 1 : -1)] }); s.cyl("#ffe9b0", [cx, 4.4, cz + 1.02], [cx, 4.4, cz + 1.06], 0.5, 0.5, { seg: 20, glow: true });
      s.ball("#4a8a94", 20.6, 2.6, -16, [2.2, 2.4, 2.2]); s.box("#4a5aa0", 20.6, 0.9, -16, 4.2, 3.6, 4); s.cyl(GOLD, [20.6, 4.9, -16], [20.6, 5.8, -16], 0.12, 0.03);
      // chimneys along the edge, with caps and one lit window each; washing; a weathercock
      for (const [x, h, c] of [[1.9, 1.1, "#8a5450"], [9.8, 1.5, "#7a4a5a"], [17.0, 1.2, "#8a5c48"], [25.6, 1.4, "#7a4a50"]]) { s.box(c, x, h / 2, -4.3, 0.7, h, 0.6); for (let k = 0; k < h / 0.22; k++) s.box(mix(c, k % 2 ? "#ffffff" : "#10122e", 0.14), x + (k % 2 ? 0.14 : -0.12), 0.14 + k * 0.22, -3.99, 0.3, 0.1, 0.03); s.box("#b4a0b0", x, h + 0.05, -4.3, 0.86, 0.12, 0.76); for (const d of [-0.18, 0.18]) s.cyl("#a8563a", [x + d, h + 0.1, -4.3], [x + d, h + 0.4, -4.3], 0.1, 0.08, { seg: 10 }); }
      s.cyl("#3a3f6a", [12.6, 0, -4.8], [12.6, 2.3, -4.8], 0.04); s.ball(GOLD, 12.6, 2.34, -4.8, 0.08); s.ball("#d98a2e", 12.6, 2.62, -4.8, [0.22, 0.14, 0.05]); s.cone("#d98a2e", [12.4, 2.66, -4.8], [12.2, 2.95, -4.8], 0.1); s.ball("#d98a2e", 12.84, 2.8, -4.8, 0.1); s.cone("#ff9a3c", [12.92, 2.8, -4.8], [13.06, 2.78, -4.8], 0.04); for (const [a, b] of [[-0.4, 0], [0.4, 0]]) s.cyl("#3a3f6a", [12.6, 1.95, -4.8], [12.6 + a, 1.95 + b, -4.8], 0.02);
      s.tube("#c8c8e0", [[14.0, 1.7, -4.6], [15.4, 1.5, -4.5], [16.8, 1.8, -4.6]], 0.012, { seg: 12 }); for (let j = 0; j < 6; j++) s.box(["#e6e2f4", "#8fb4ff", "#ff9ab0", "#ffe0a0", "#e6e2f4", "#a4dd9a"][j], 14.4 + j * 0.42, 1.36 + Math.abs(j - 2.5) * 0.04, -4.52, 0.28, 0.42, 0.02, { r: [0, 0, 0.05 * (j % 2 ? 1 : -1)] });
      for (const x of [4.6, 20.4]) { s.box("#6a78b0", x, 0.28, -4.5, 1.2, 0.56, 0.5); s.box("#9fc4ff", x, 0.6, -4.45, 1.1, 0.06, 0.6, { r: [0.4, 0, 0] }); }
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      s.box("#b8a8bc", (a + b) / 2, (y0 + y) / 2 - 0.04, (zb + zf) / 2 - 0.1, b - a - 0.16, y - y0, zd - 0.2);
      for (let x = a + 0.45; x < b - 0.3; x += 0.95) { const lit = q() < 0.55; s.box("#e6dcea", x, y0 + (y - y0) * 0.44, zf - 0.17, 0.46, 0.5, 0.06); s.box(lit ? LIT[1] : OFF, x, y0 + (y - y0) * 0.44, zf - 0.13, 0.36, 0.4, 0.04, { glow: lit }); s.box("#e6dcea", x, y0 + (y - y0) * 0.44, zf - 0.1, 0.03, 0.4, 0.02); }
      for (let r = 0; r < 3; r++) for (let x = a; x < b; x += 0.22) s.add(new T.CylinderGeometry(0.11, 0.11, 0.08, 8, 1, false, 0, PI), r % 2 ? C[0] : C[1], { p: [x + 0.1 + (r % 2) * 0.11, y - 0.06 - r * 0.03, zf + 0.06 - r * 0.02], r: [PI / 2, 0, PI] });
      slab(a - 0.06, b + 0.06, y, C[2], 0.1);
    },
  },
  /* ----------------------------------------------------------------- the clock tower */
  clocktower: {
    fog: "#2a1a3a", ground: "#8a7068", sky: [[0, "#0c0820"], [0.45, "#241440"], [0.8, "#5a2c50"], [1, "#a85a4a"]], halo: "#ffb060", bare: true, ledge: ["#5a3a34", "#6b4636", "#9a6a48"],
    build(s, pl, q, { L, house }) {
      // the belfry: great posts, braces, arches open on the night
      for (let x = 1.1; x < L; x += 4.4) { s.box("#5a4250", x, 3.6, -6.0, 0.9, 7.2, 0.8); for (let k = 0; k < 12; k++) s.box(k % 2 ? "#664c5a" : "#4e3846", x + (k % 3 - 1) * 0.16, 0.3 + k * 0.58, -5.58, 0.5, 0.36, 0.06); }
      for (let x = 1.1; x < L; x += 4.4) { s.add(new T.TorusGeometry(1.75, 0.24, 8, 24, PI), "#5a4250", { p: [x + 2.2, 4.0, -6.0] }); s.box("#5a4250", x + 2.2, 6.5, -6.0, 4.4, 1.5, 0.8); s.box("#4e3846", x + 2.2, 0.36, -5.9, 3.6, 0.72, 0.4); s.box("#7a5a64", x + 2.2, 0.74, -5.86, 3.7, 0.1, 0.6); }
      s.box("#4a2f2c", L / 2, 5.3, -4.6, L, 0.36, 0.4);
      // bells on the beam
      for (const [x, r] of [[4.2, 0.5], [9.0, 0.72], [13.0, 0.42], [21.8, 0.6], [25.2, 0.38]]) { s.cyl("#3a2430", [x, 5.2, -4.6], [x, 4.6, -4.6], 0.05); s.box("#4a2f2c", x, 4.68, -4.6, r * 1.6, 0.18, 0.3); bell(s, x, 4.5, -4.6, r); s.cyl("#c9985a", [x, 4.5 - r * 1.5, -4.6], [x, 0.9, -4.4], 0.025, 0.025, { seg: 6 }); s.ball("#c8323f", x, 1.0, -4.4, [0.06, 0.14, 0.06]); }
      // the clock's great face, seen from behind, with the light coming through
      const fx = 11.2, fy = 3.9, fz = -10; s.cyl("#ffdf9a", [fx, fy, fz], [fx, fy, fz + 0.1], 3.4, 3.4, { seg: 48, glow: true }); s.add(new T.TorusGeometry(3.45, 0.26, 10, 48), "#4a2f3a", { p: [fx, fy, fz + 0.1] }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.box("#5a3020", fx + Math.cos(a) * 2.8, fy + Math.sin(a) * 2.8, fz + 0.14, 0.62, i % 3 ? 0.12 : 0.24, 0.08, { r: [0, 0, a] }); } s.add(new T.TorusGeometry(2.2, 0.05, 6, 40), "#b9803a", { p: [fx, fy, fz + 0.12] });
      // roofs far below
      for (let x = 0; x < L; x += 2.2) house(s, q, x + 1.1, -12.6, 2.1, 0.6 + q() * 0.9, 1.4, mix("#4a3a6a", "#7a3f52", q()), { lit: 0.5, roof: "#33204a", plain: true });
      for (const [x, z] of [[6.2, -4.0], [19.2, -4.1]]) { s.box("#6b4630", x, 0.3, z, 0.6, 0.6, 0.6); s.box("#8a6240", x, 0.3, z + 0.31, 0.7, 0.08, 0.03, { r: [0, 0, 0.7] }); s.tube("#c9985a", [[x - 0.3, 0.66, z], [x - 0.1, 0.8, z + 0.2], [x + 0.2, 0.7, z], [x, 0.66, z - 0.2], [x - 0.3, 0.66, z]], 0.05, { seg: 20 }); }
      for (let k = 0; k < 24; k++) pl.box("#c9b8a0", q() * L, 0.015, -2.4 + q() * 5, 0.1, 0.01, 0.03, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      for (let x = a + 0.14; x <= b; x += (b - a - 0.28) / Math.max(2, Math.round((b - a) / 1.7))) for (const z of [zb + 0.12, zf - 0.12]) s.box(C[0], x, (y0 + y) / 2, z, 0.2, y - y0, 0.2);
      for (let x = a + 0.14; x < b - 0.9; x += 1.4) { s.box(C[1], x + 0.6, (y0 + y) / 2 + 0.1, zf - 0.1, 1.25, 0.1, 0.1, { r: [0, 0, 0.6] }); }
      if (l.h === 1) { s.box("#2a1a2a", (a + b) / 2, y / 2, zb + 0.04, b - a, y, 0.05); for (let x = a + 0.8; x < b - 0.6; x += 1.5) gear(s, ["#a8764a", "#8a94b0", "#a8563a"][Math.floor(q() * 3)], x, 0.42, zb + 0.24, 0.3 + q() * 0.1, 9, { d: 0.12, a: q() }); }
      for (let x = a; x < b - 0.1; x += 0.3) s.box(q() < 0.5 ? C[2] : mix(C[2], "#3a2430", 0.25), x + 0.15, y - 0.05, (zf + zb) / 2, 0.28, 0.1, zd + 0.1);
      slab(a, b, y - 0.02, mix(C[2], "#3a2430", 0.1), 0.05);
      if (l.h === 2) for (let x = a + 0.6; x < b; x += 1.3) bell(s, x, y - 0.12, zf + 0.1, 0.11);
    },
    live(group) {
      const mats = [toon({ color: "#a89088" }), outline("#14080e", 0.03)], gs = [];
      const put = (make, x, y, z, sp, k) => { const s = new Solid(); make(s); const geo = weld(s.l), g = new T.Group(); g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1])); g.position.set(x, y, z); g.userData = { x, sp, k }; group.add(g); gs.push(g); };
      put((s) => gear(s, "#c9a45a", 0, 0, 0, 1.5, 18, { d: 0.24 }), 15.8, 4.4, -7.4, 0.16); put((s) => gear(s, "#8a5a4a", 0, 0, 0, 0.95, 12, { d: 0.24 }), 18.0, 3.5, -7.3, -0.25); put((s) => gear(s, "#8a94b0", 0, 0, 0, 0.7, 9, { d: 0.2 }), 17.6, 5.5, -7.2, 0.34); put((s) => gear(s, "#c9a45a", 0, 0, 0, 1.1, 14, { d: 0.24 }), 6.4, 4.9, -7.6, -0.2);
      put((s) => { s.box("#4a1f2a", 0, 1.05, 0, 0.22, 2.5, 0.06); s.ball("#4a1f2a", 0, 0, 0, 0.26); }, 11.2, 3.9, -9.7, 0, "m"); put((s) => { s.box("#4a1f2a", 0, 0.7, 0, 0.3, 1.8, 0.06); }, 11.2, 3.9, -9.74, 0, "h");
      return (f, cx, LEN) => { for (const g of gs) { const u = g.userData; g.position.x = Math.round((cx - u.x) / LEN) * LEN + u.x; g.rotation.z = u.k === "m" ? 0.14 - Math.floor(f.t) * 0.02 : u.k === "h" ? 0.1 : f.t * u.sp; } };
    },
  },
};
export const GROUND = {
  market: (x, N, q) => { cobbles(x, N, q, "#40375a", "#74688a", "#4a3f60", "#948aa8"); for (let i = 0; i < 90; i++) { x.strokeStyle = "rgba(216,180,96,.4)"; x.lineWidth = 2; const a = q() * N, b = q() * N, r = q() * 6; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(r) * 12, b + Math.sin(r) * 12); x.stroke(); } },
  kaffeehaus: (x, N, q) => { const n = 6, w = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = mix((i + j) % 2 ? "#8e8aa8" : "#5e5f86", "#3a3c66", q() * 0.25); x.fillRect(i * w, j * w, w, w); x.fillStyle = "rgba(255,255,255,.09)"; x.fillRect(i * w + 4, j * w + 4, w - 8, 5); x.strokeStyle = "rgba(20,20,50,.5)"; x.lineWidth = 3; x.strokeRect(i * w, j * w, w, w); } },
  fair: (x, N, q) => { x.fillStyle = "#54406a"; x.fillRect(0, 0, N, N); for (let i = 0; i < 900; i++) { x.fillStyle = ["rgba(150,110,140,.25)", "rgba(40,24,60,.35)", "rgba(190,140,110,.22)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 14, 2 + q() * 5, q() * 3, 0, TAU); x.fill(); } for (let i = 0; i < 70; i++) { x.fillStyle = ["#ff8fb1", "#ffd24a", "#7be3ff", "#a4dd55"][i % 4]; x.globalAlpha = 0.5; x.fillRect(q() * N, q() * N, 5, 4); x.globalAlpha = 1; } },
  workshop: (x, N, q) => planks(x, N, q, ["#8a6248", "#7c563f", "#946b4e", "#83593e"], "#3a2420"),
  rooftops: (x, N, q) => { x.fillStyle = "#4c5a86"; x.fillRect(0, 0, N, N); const R = 12, h = N / R, w = N / 10; for (let r = 0; r < R; r++) for (let i = -1; i < 11; i++) { const px = i * w + (r % 2) * (w / 2), py = r * h; x.fillStyle = mix(["#6c7aa6", "#62709c", "#7886b0", "#56648e"][Math.floor(q() * 4)], "#8a5a6a", q() < 0.14 ? 0.6 : 0); x.beginPath(); x.moveTo(px + 1, py); x.lineTo(px + w - 1, py); x.lineTo(px + w - 1, py + h * 0.6); x.quadraticCurveTo(px + w - 2, py + h * 1.04, px + w / 2, py + h * 1.06); x.quadraticCurveTo(px + 2, py + h * 1.04, px + 1, py + h * 0.6); x.fill(); x.strokeStyle = "rgba(16,20,50,.6)"; x.lineWidth = 2.4; x.stroke(); x.fillStyle = "rgba(255,255,255,.1)"; x.fillRect(px + 5, py + 4, w - 12, 5); } },
  clocktower: (x, N, q) => planks(x, N, q, ["#6e5248", "#63483f", "#775a4c", "#5c4038"], "#2a1820"),
};
Object.assign(PLACES, PLACES8, PLACES9); Object.assign(GROUND, GROUND8, GROUND9);       // map 6, levels 76 to 90
Object.assign(PLACES, PLACES10, PLACES11); Object.assign(GROUND, GROUND10, GROUND11);   // map 3, levels 31 to 45
function planks(x, N, q, cols, line) { const R = 8, h = N / R; for (let r = 0; r < R; r++) { let px = -q() * 120; while (px < N) { const w = 150 + q() * 130; x.fillStyle = cols[Math.floor(q() * cols.length)]; x.fillRect(px, r * h, w, h); x.strokeStyle = line; x.lineWidth = 3; x.strokeRect(px, r * h, w, h); for (let k = 0; k < 3; k++) { x.strokeStyle = "rgba(30,14,14,.22)"; x.lineWidth = 2; const y = r * h + h * (0.25 + k * 0.25); x.beginPath(); x.moveTo(px + 6, y); x.bezierCurveTo(px + w * 0.3, y - 6 + q() * 12, px + w * 0.6, y - 6 + q() * 12, px + w - 6, y); x.stroke(); } x.fillStyle = "rgba(20,10,10,.6)"; for (const d of [8, w - 8]) { x.beginPath(); x.arc(px + d, r * h + h / 2, 2.6, 0, TAU); x.fill(); } px += w; } } }
function cobbles(x, N, q, bg, base, lo, hi) { x.fillStyle = bg; x.fillRect(0, 0, N, N); const R = 13, h = N / R; for (let r = 0; r < R; r++) { let px = -((r % 2) * 22); while (px < N) { const w = 34 + q() * 22, b = q(); x.fillStyle = mix(base, b < 0.5 ? lo : hi, b < 0.5 ? b : (b - 0.5) * 0.9); x.beginPath(); x.roundRect(px + 2, r * h + 2, w - 4, h - 4, 10); x.fill(); x.fillStyle = "rgba(255,255,255,.12)"; x.beginPath(); x.roundRect(px + 6, r * h + 5, w - 14, 7, 4); x.fill(); x.fillStyle = "rgba(10,10,30,.22)"; x.beginPath(); x.roundRect(px + 5, r * h + h - 12, w - 10, 7, 4); x.fill(); px += w; } } }
Object.assign(PLACES, PLACES2, PLACES3, PLACES4, PLACES5, PLACES6, PLACES7, PLACES_W);
Object.assign(GROUND, GROUND2, GROUND3, GROUND4, GROUND5, GROUND6, GROUND7, GROUND_W);
Object.assign(PLACES, PLACES_M); Object.assign(GROUND, GROUND_M);       // Feux follets' night marsh (toys-marsh*.js)
Object.assign(PLACES, PLACES_M2); Object.assign(GROUND, GROUND_M2);     // and its maps 2 to 4
Object.assign(PLACES, PLACES_D2, PLACES_D3, PLACES_D4); Object.assign(GROUND, GROUND_D2, GROUND_D3, GROUND_D4);       // down the Danube, levels 106 to 120
