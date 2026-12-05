// LAMPLIT TOYS, places 101 to 105, up the Danube out of the city: The Steamer Quay, Greifenstein Rock,
// The Krems Gate, The Apricot Orchards and The Blue Tower. No city behind them: the river, the far bank's
// hills and the lights of its villages (danube, below). Merged into toys-places.js.
import { T, Solid, weld, toon, outline, glowMat } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";
import { puff, chip, BARK, WOOD, DARKWOOD, IRON, STONE, MOSS, made } from "./toys-woods-kit.js";

const GOLD = "#f2bd3f", LIT = ["#ffd27a", "#ffbf5e", "#ffe0a0"], OFF = "#12142e";
// a small round thing, far cheaper than a ball
const dot = (s, col, x, y, z, r, o = {}) => s.add(puff, col, { p: [x, y, z], s: Array.isArray(r) ? r : [r, r, r], ...o });
const pebble = (s, q, col, x, y, z, r) => s.add(chip, col, { p: [x, y, z], s: [r * (1 + q() * 0.4), r * (0.6 + q() * 0.3), r * (0.8 + q() * 0.3)], r: [q(), q() * 3, q() * 0.3] });

// the Danube a little way off: the water, its ripples and the moon on it, the far bank's hills, and the lights of
// its villages at their feet
export function danube(s, q, L, { z0, z1 = -24, W, hills, lights = 10, x0 = 0, x1 = L }) {
  const w = x1 - x0;
  s.box(W[0], (x0 + x1) / 2, 0.016, (z0 + z1) / 2, w + 0.04, 0.03, z0 - z1);
  for (let k = 0; k < 40; k++) s.box(W[1 + (k % 2)], x0 + q() * w, 0.034, z0 - 0.3 - q() * (z0 - z1 - 3), 0.5 + q() * 1.5, 0.01, 0.06);
  for (let k = 0; k < 9; k++) s.box("#dfe9ff", x0 + q() * w, 0.038, z0 - 0.5 - q() * 7, 0.4 + q() * 1.0, 0.006, 0.04, { glow: true });
  for (const [x, z, rx, ry, c] of hills) s.ball(c, x, -0.2, z, [rx, ry, 4.5]);
  for (let k = 0; k < lights; k++) { const x = q() * L, y = 0.2 + q() * 0.7; s.box(LIT[k % 3], x, y, z1 - 0.6 - q() * 1.5, 0.16, 0.2, 0.04, { glow: true }); if (q() < 0.4) s.box(LIT[(k + 1) % 3], x + 0.3, y + 0.1, z1 - 0.8, 0.14, 0.18, 0.04, { glow: true }); }
}
// a fir standing on a slope, its foot at y
export function firAt(s, x, y, z, h, col) {
  s.cyl(BARK, [x, y, z], [x, y + h * 0.25, z], 0.09, 0.07, { seg: 6 });
  for (let i = 0; i < 3; i++) s.cone(mix(col, "#ffffff", i * 0.04), [x, y + h * (0.16 + i * 0.22), z], [x, y + h * (0.58 + i * 0.2), z], (0.7 - i * 0.17) * h * 0.34, { seg: 8 });
}
// a vine along a wall: a crooked stem, a garland of leaves under the eaves, grapes hanging from it
export function vine(s, q, x0, x1, y, z, grapes = "#6a3a7a") {
  s.cyl("#4a3026", [x0, 0, z], [x0 + 0.08, y, z], 0.05, 0.035, { seg: 6 });
  for (let x = x0; x < x1; x += 0.2) s.add(chip, ["#3f7a3e", "#4f8a44", "#356a38"][Math.floor(q() * 3)], { p: [x, y + (q() - 0.5) * 0.14, z + 0.04], s: [0.14, 0.1, 0.06], r: [q() * 3, q() * 3, 0] });
  for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.55 + q() * 0.3) for (let j = 0; j < 4; j++) dot(s, grapes, x + (j === 3 ? 0 : (j - 1) * 0.05), y - 0.1 - (j === 3 ? 0.08 : 0), z + 0.08, 0.045);
}
// a crate of apricots
function apricots(s, q, x, y, z, k = 1) {
  s.box("#9a7448", x, y + 0.13 * k, z, 0.42 * k, 0.26 * k, 0.32 * k); s.box("#7a5634", x, y + 0.13 * k, z + 0.165 * k, 0.44 * k, 0.05 * k, 0.01);
  for (let i = 0; i < 6; i++) dot(s, ["#f29a3a", "#f6b24a", "#e8822e"][i % 3], x - 0.13 * k + (i % 3) * 0.13 * k, y + 0.29 * k, z - 0.06 * k + Math.floor(i / 3) * 0.12 * k, 0.07 * k);
}

export const PLACES7 = {
  /* --------------------------------------------------- 101: The Steamer Quay */
  steamer: {
    fog: "#1a2c48", ground: "#8c8578", sky: [[0, "#030a1c"], [0.45, "#0b1f40"], [0.8, "#1f4068"], [1, "#4a6e90"]], halo: "#ffe2a6", ledge: ["#4e3e34", "#6a5444", "#b0926c"], city: false, near: "#2f5a4e",
    // a quay lamp: a fluted iron post painted green, a white globe
    lamp(s, x, z) {
      s.lathe("#1f3a36", [[0.001, 0], [0.17, 0], [0.13, 0.14], [0.07, 0.42], [0.001, 0.44]], { p: [x, 0, z], seg: 10 });
      s.cyl("#1f3a36", [x, 0.4, z], [x, 2.0, z], 0.055, 0.04, { seg: 8 });
      s.cyl("#2c4c46", [x, 1.98, z], [x, 2.06, z], 0.14, 0.12, { seg: 10 });
      s.ball("#fff2c8", x, 2.26, z, 0.2, { glow: true });
      s.cone("#1f3a36", [x, 2.42, z], [x, 2.58, z], 0.1, { seg: 8 }); dot(s, "#1f3a36", x, 2.6, z, 0.04);
    },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -6.95, W: ["#16294e", "#2a4c80", "#466ea4"], hills: [[3, -27, 9, 2.6, "#1a3040"], [16, -28, 11, 3.4, "#172a3c"], [26, -26, 8, 2.2, "#1c3444"]], lights: 12 });
      // the quay's edge: granite coping over the water, iron bollards along it
      s.box("#a49c8c", L / 2, 0.08, -6.75, L + 0.02, 0.16, 0.42); s.box("#4e4a4c", L / 2, 0.03, -6.98, L + 0.02, 0.06, 0.08);
      const bollard = (x, z) => { s.cyl("#2a3a3a", [x, 0.14, z], [x, 0.46, z], 0.12, 0.1, { seg: 10 }); s.cyl("#2a3a3a", [x, 0.46, z], [x, 0.52, z], 0.15, 0.15, { seg: 10 }); };
      for (let x = 0.9; x < L; x += 2.2) bollard(x, -6.68);

      // the paddle steamer, moored along the quay: SX its middle, its near side at SZ
      const SX = 13.2, SZ = -7.2, B = 2.2, ZC = SZ - B / 2, A = SX - 5.4, F = SX + 4.8, HULL = "#2c3e66";
      const half = (r, h, t0, sx) => new T.CylinderGeometry(r, r, h, 18, 1, false, t0, PI);
      for (const [col, y, h, g] of [[HULL, 0.55, 1.1, 0], ["#b8323c", 0.1, 0.12, 0.03], [GOLD, 0.92, 0.05, 0.02], ["#ece6d6", 1.08, 0.14, 0.03]]) {
        s.box(col, (A + F) / 2, y, ZC, F - A, h, B + g * 2);
        s.add(half(B / 2 + g, h, 0), col, { p: [F, y, ZC], s: [1.9, 1, 1] });
        s.add(half(B / 2 + g, h, PI), col, { p: [A, y, ZC], s: [0.9, 1, 1] });
      }
      // portholes along her side, most of them lit
      for (let x = A + 0.3; x < F + 1.2; x += 0.5) { if (Math.abs(x - SX) < 1.6) continue; const lit = q() < 0.75; s.add(new T.CircleGeometry(0.085, 10), lit ? LIT[2] : OFF, { p: [x, 0.66, SZ + 0.05], glow: lit }); }
      // the saloon on the main deck: white, a long row of lit windows
      const D0 = SX - 4.3, D1 = SX + 3.7, DZ = ZC + 0.1, DD = B - 0.6;
      s.box("#ece6d6", (D0 + D1) / 2, 1.62, DZ, D1 - D0, 0.94, DD);
      for (let x = D0 + 0.35; x < D1 - 0.2; x += 0.46) { const lit = q() < 0.85; s.box("#c8c0b0", x, 1.66, DZ + DD / 2 + 0.01, 0.34, 0.46, 0.03); s.box(lit ? LIT[Math.floor(q() * 3)] : OFF, x, 1.66, DZ + DD / 2 + 0.03, 0.26, 0.38, 0.02, { glow: lit }); }
      s.box("#8a2c34", (D0 + D1) / 2, 1.18, DZ + DD / 2 + 0.03, D1 - D0, 0.06, 0.03);
      // the upper deck, its white rail, the wheelhouse
      s.box("#d8d0bc", SX - 0.3, 2.13, ZC, 9.2, 0.08, B + 0.1);
      for (let x = SX - 4.8; x < SX + 4.3; x += 0.38) s.cyl("#f0ece0", [x, 2.16, SZ + 0.02], [x, 2.48, SZ + 0.02], 0.018, 0.018, { seg: 4 });
      s.box("#f0ece0", SX - 0.25, 2.48, SZ + 0.02, 9.1, 0.04, 0.05);
      const WX = SX + 2.7;
      s.box("#ece6d6", WX, 2.5, ZC, 1.3, 0.72, 1.1); s.box("#7a2a30", WX, 2.9, ZC, 1.5, 0.08, 1.3);
      for (const d of [-0.36, 0, 0.36]) s.box(LIT[0], WX + d, 2.56, ZC + 0.56, 0.26, 0.3, 0.02, { glow: true });
      // the funnel, cream with a red band and a black top
      const FX = SX + 0.1;
      s.lathe("#e9c35e", [[0.3, 0], [0.3, 2.05], [0.38, 2.36], [0.36, 2.42], [0.001, 2.42]], { p: [FX, 2.14, ZC], seg: 18 });
      s.cyl("#b8323c", [FX, 3.5, ZC], [FX, 3.78, ZC], 0.31, 0.31, { seg: 18 }); s.cyl("#1c1a24", [FX, 4.36, ZC], [FX, 4.58, ZC], 0.39, 0.38, { seg: 18 });
      // the paddle box: a red half wheel standing out from her side, gold rays and a gold rim
      const PY = 1.2, PZ = SZ + 0.26, R = 1.42;
      s.add(new T.CylinderGeometry(R, R, 0.56, 26, 1, false, -PI / 2, PI), "#b8323c", { p: [SX, PY, PZ], r: [-PI / 2, 0, 0] });
      s.add(new T.TorusGeometry(R, 0.07, 6, 22, PI), GOLD, { p: [SX, PY, PZ + 0.28] });
      for (let i = 1; i < 10; i++) { const a = (i / 10) * PI; s.box(GOLD, SX + Math.cos(a) * 0.82, PY + Math.sin(a) * 0.82, PZ + 0.29, 0.86, 0.05, 0.02, { r: [0, 0, a] }); }
      s.add(new T.CylinderGeometry(0.36, 0.36, 0.06, 14, 1, false, -PI / 2, PI), GOLD, { p: [SX, PY, PZ + 0.29], r: [-PI / 2, 0, 0] });
      s.box("#5a1a22", SX, PY - 0.04, PZ + 0.1, R * 2 + 0.1, 0.08, 0.4);
      for (let i = 0; i < 5; i++) { const a = PI + 0.45 + i * 0.55; s.box("#5a1a22", SX + Math.cos(a) * 0.95, PY + Math.sin(a) * 0.95, PZ, 0.12, 0.46, 0.46, { r: [0, 0, a + PI / 2] }); }
      // her masts, dressed with little flags, a lamp at the top, and the flag at the stern
      const MX = SX + 4.6, FL = SX - 5.6;
      s.cyl("#2a2230", [MX, 1.1, ZC], [MX, 4.3, ZC], 0.05, 0.035, { seg: 6 }); s.box(LIT[2], MX, 4.34, ZC, 0.1, 0.12, 0.1, { glow: true });
      s.cyl("#2a2230", [FL, 1.1, ZC], [FL, 2.9, ZC], 0.035, 0.03, { seg: 6 });
      for (const [k, c] of [[0, "#c0303a"], [1, "#f0ece0"], [2, "#c0303a"]]) s.box(c, FL - 0.36, 2.78 - k * 0.13, ZC, 0.66, 0.13, 0.02);
      const flags = (a, b, n) => { s.cyl("#c8c0b0", a, b, 0.008, 0.008, { seg: 3 }); for (let i = 1; i < n; i++) { const t = i / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * 0.18, a[2]]; s.box(["#c0303a", "#f2bd3f", "#f0ece0", "#3a7fae"][i % 4], p[0], p[1] - 0.08, p[2], 0.12, 0.12, 0.012, { r: [0, 0, PI / 4] }); } };
      flags([MX, 4.24, ZC], [F + 1.9, 1.2, ZC], 9); flags([MX, 4.24, ZC], [FX + 0.4, 4.5, ZC], 11); flags([FX - 0.4, 4.5, ZC], [FL, 2.88, ZC], 13);
      // two lifebuoys on the saloon, mooring ropes to the bollards
      for (const x of [SX - 2.4, SX + 2.0]) { s.ring("#f0ece0", x, 1.66, DZ + DD / 2 + 0.06, 0.18, 0.05); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; s.box("#c0303a", x + Math.cos(a) * 0.18, 1.66 + Math.sin(a) * 0.18, DZ + DD / 2 + 0.1, 0.09, 0.1, 0.06, { r: [0, 0, a] }); } }
      for (const [bx, sx] of [[A + 0.6, A + 0.2], [F - 0.2, F + 0.8]]) s.tube("#c8b48a", [[bx, 0.48, -6.68], [(bx + sx) / 2, 0.35, -7.0], [sx, 1.1, SZ]], 0.022, { seg: 8 });
      // the gangway, from the upper landing stage to her deck
      const GX = SX + 1.4, y0 = 1.86, z0 = -5.36, y1 = 1.16, z1 = SZ + 0.02, len = Math.hypot(z0 - z1, y0 - y1), tilt = -Math.atan2(y0 - y1, z0 - z1);
      s.box("#9a7a54", GX, (y0 + y1) / 2, (z0 + z1) / 2, 0.5, 0.05, len, { r: [tilt, 0, 0] });
      for (const d of [-0.24, 0.24]) s.cyl("#d8d0bc", [GX + d, y0 + 0.42, z0], [GX + d, y1 + 0.42, z1], 0.015, 0.015, { seg: 4 });
      for (const d of [-0.24, 0.24]) for (const [yy, zz] of [[y0, z0], [y1, z1]]) s.cyl("#d8d0bc", [GX + d, yy, zz], [GX + d, yy + 0.42, zz], 0.018, 0.018, { seg: 4 });

      // the ticket booth: teal boards, a lit window under a striped awning, a sign with a steamer on it
      const TX = 8.6, TZ = -5.95;
      s.box("#2e5a68", TX, 0.86, TZ, 1.3, 1.72, 0.9);
      for (let x = TX - 0.6; x < TX + 0.62; x += 0.2) s.box("#3a6a78", x, 0.86, TZ + 0.455, 0.06, 1.7, 0.02);
      s.box(LIT[1], TX, 1.08, TZ + 0.47, 0.7, 0.48, 0.03, { glow: true }); s.box("#1c2e34", TX, 1.08, TZ + 0.49, 0.03, 0.48, 0.02);
      s.box("#e8dcc0", TX, 0.8, TZ + 0.52, 0.86, 0.06, 0.18);
      for (let i = 0; i < 6; i++) s.box(i % 2 ? "#e8dcc0" : "#c0303a", TX - 0.45 + i * 0.18, 1.44, TZ + 0.62, 0.18, 0.04, 0.36, { r: [0.5, 0, 0] });
      s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#7a2a30", { p: [TX, 1.98, TZ], s: [1.7, 0.52, 1.24], r: [0, PI / 4, 0] });
      s.cyl("#2a2230", [TX, 2.2, TZ], [TX, 2.36, TZ], 0.03, 0.03, { seg: 5 });
      s.box("#e8dcc0", TX, 2.56, TZ, 1.06, 0.4, 0.06); s.box("#7a2a30", TX, 2.56, TZ - 0.04, 1.14, 0.48, 0.04);
      s.box(HULL, TX - 0.05, 2.5, TZ + 0.04, 0.5, 0.08, 0.01); s.box("#ece6d6", TX - 0.05, 2.58, TZ + 0.04, 0.32, 0.08, 0.01); s.box("#e9c35e", TX + 0.02, 2.67, TZ + 0.04, 0.06, 0.12, 0.01);
      // the timetable on two legs, and a ship's bell on a post
      for (const d of [-0.26, 0.26]) s.cyl(DARKWOOD, [TX - 1.25 + d, 0, TZ + 0.2], [TX - 1.25 + d, 1.3, TZ + 0.2], 0.03, 0.03, { seg: 5 });
      s.box("#e8dcc0", TX - 1.25, 1.05, TZ + 0.22, 0.66, 0.5, 0.03); for (let k = 0; k < 4; k++) s.box("#5a5a6a", TX - 1.25, 1.2 - k * 0.1, TZ + 0.24, 0.5, 0.025, 0.01);
      s.cyl("#2a3a3a", [TX + 0.95, 0, TZ + 0.1], [TX + 0.95, 1.4, TZ + 0.1], 0.04, 0.04, { seg: 6 }); s.box("#2a3a3a", TX + 1.07, 1.4, TZ + 0.1, 0.26, 0.04, 0.04);
      s.lathe(GOLD, [[0.001, 0], [0.12, 0], [0.1, 0.06], [0.07, 0.2], [0.001, 0.22]], { p: [TX + 1.17, 1.16, TZ + 0.1], seg: 12 });
      // crates, barrels and sacks waiting to go aboard, coils of rope, a hand cart
      for (const [x, z, n] of [[25.0, -5.9, 3], [1.4, -6.1, 2], [17.9, -6.1, 2]]) for (let i = 0; i < n; i++) { s.box("#8a6240", x + i * 0.34 - 0.2, 0.15, z, 0.3, 0.3, 0.3); if (i < n - 1) s.box("#a07448", x + i * 0.34 - 0.03, 0.45, z, 0.3, 0.3, 0.3); s.box("#6b4630", x + i * 0.34 - 0.2, 0.15, z + 0.155, 0.34, 0.04, 0.01, { r: [0, 0, 0.75] }); }
      for (const [x, z] of [[24.2, -6.2], [24.5, -5.9], [2.3, -6.25]]) { s.cyl("#7a4c2c", [x, 0, z], [x, 0.5, z], 0.17, 0.17, { seg: 12 }); s.cyl("#3a4048", [x, 0.12, z], [x, 0.16, z], 0.175, 0.175, { seg: 12 }); s.cyl("#3a4048", [x, 0.36, z], [x, 0.4, z], 0.175, 0.175, { seg: 12 }); }
      for (const [x, z] of [[18.6, -6.15], [0.6, -6.3]]) for (let k = 0; k < 3; k++) s.add(new T.TorusGeometry(0.17 - k * 0.03, 0.035, 5, 14), "#c8b48a", { p: [x, 0.04 + k * 0.05, z], r: [PI / 2, 0, 0] });
      s.box("#7a5234", 17.6, 0.36, -5.85, 0.9, 0.06, 0.5); for (const d of [-1, 1]) s.cyl(DARKWOOD, [17.6 + 0.45 * d, 0.36, -5.85], [17.6 + 0.45 * d, 0.0, -5.85], 0.03, 0.03, { seg: 5 });
      s.add(new T.CylinderGeometry(0.2, 0.2, 0.05, 12), "#4a3424", { p: [17.25, 0.2, -5.58], r: [PI / 2, 0, 0] });
      for (let i = 0; i < 3; i++) s.ball("#a0927a", 17.35 + i * 0.26, 0.54, -5.85, [0.14, 0.13, 0.12]);
      for (let k = 0; k < 28; k++) pl.box(["#6a6660", "#a8a090"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2 + q() * 0.2, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // landing stages of tarred timber on posts, planks across, a white rail at the back
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, C } = B, n = Math.max(2, Math.round((b - a) / 1.1)), st = (b - a - 0.2) / n;
      for (let i = 0; i <= n; i++) { const x = a + 0.1 + st * i; for (const z of [zb + 0.1, zf - 0.1]) s.cyl(C[0], [x, y0, z], [x, y - 0.1, z], 0.07, 0.07, { seg: 8 }); if (i < n) s.cyl(C[1], [x, y0 + 0.08, zf - 0.1], [x + st, y - 0.18, zf - 0.1], 0.028, 0.028, { seg: 5 }); }
      s.box(C[1], (a + b) / 2, y - 0.12, (zf + zb) / 2, b - a, 0.1, zd);
      for (let x = a; x < b - 0.01; x += 0.24) s.box(q() < 0.5 ? C[2] : mix(C[2], "#3a2a22", 0.2), x + 0.12, y - 0.035, (zf + zb) / 2, 0.22, 0.07, zd + 0.06);
      s.box("#e6e0d0", (a + b) / 2, y + 0.01, zf + 0.02, b - a, 0.05, 0.05);
      if (l.h === 1) { const x = b - 0.5; s.ring("#f0ece0", x, y - 0.42, zf + 0.02, 0.17, 0.045); for (let i = 0; i < 4; i++) { const t = (i / 4) * TAU + 0.4; s.box("#c0303a", x + Math.cos(t) * 0.17, y - 0.42 + Math.sin(t) * 0.17, zf + 0.06, 0.08, 0.09, 0.05, { r: [0, 0, t] }); } }
    },
    // steam up, waiting: puffs climbing from her funnel
    live(group) {
      const steam = new T.MeshBasicMaterial({ color: "#aab6cc", transparent: true, opacity: 0.55, depthWrite: false }), FX = 13.3, FY = 4.6, FZ = -8.3;
      const tiles = [0, 1, 2].map(() => { const g = new T.Group(); for (let i = 0; i < 6; i++) g.add(new T.Mesh(puff, steam)); group.add(g); return g; });
      return (f, cx, LEN) => tiles.forEach((g, j) => {
        g.position.x = (Math.floor(cx / LEN) + j - 1) * LEN;
        g.children.forEach((p, i) => { const k = (f.t * 0.2 + i / 6) % 1; p.position.set(FX - k * 1.3, FY + 0.15 + k * 1.2, FZ); p.scale.setScalar(0.16 + k * 0.4); });
      });
    },
  },

  /* --------------------------------------------------- 102: Greifenstein Rock */
  greifenstein: {
    fog: "#1c2638", ground: "#6e7468", sky: [[0, "#04070f"], [0.45, "#101a2e"], [0.8, "#283850"], [1, "#4e5c70"]], halo: "#ffd894", ledge: ["#5c6070", "#6e7284", "#5e8048"], city: false, near: "#2a3a30",
    // a stone pillar by the road, an iron lantern on it
    lamp(s, x, z) {
      s.box("#6a6c7a", x, 0.6, z, 0.34, 1.2, 0.34); s.box("#7c7e8c", x, 1.24, z, 0.42, 0.1, 0.42);
      s.cyl(IRON, [x, 1.28, z], [x, 1.9, z], 0.03, 0.03, { seg: 6 });
      s.box(IRON, x, 1.92, z, 0.26, 0.04, 0.26); s.box("#ffe0a0", x, 2.1, z, 0.2, 0.3, 0.2, { glow: true });
      for (const d of [-1, 1]) for (const e of [-1, 1]) s.box(IRON, x + d * 0.1, 2.1, z + e * 0.1, 0.025, 0.32, 0.025);
      s.cone(IRON, [x, 2.26, z], [x, 2.44, z], 0.2, { seg: 4, r: [0, PI / 4, 0] }); dot(s, IRON, x, 2.46, z, 0.035);
    },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -6.6, W: ["#18283e", "#2c4462", "#44607e"], hills: [[2, -27, 9, 2.8, "#1a2a30"], [14, -29, 10, 3.6, "#18262e"], [25, -26, 8, 2.4, "#1c2c32"]], lights: 7 });
      // the river side, where the rock steps back: a low wall of rough stones
      const wall = (x0, x1) => { s.box("#4c4e5c", (x0 + x1) / 2, 0.24, -6.3, x1 - x0, 0.48, 0.42); for (let x = x0 + 0.15; x < x1; x += 0.3 + q() * 0.12) pebble(s, q, STONE[Math.floor(q() * 3)], x, 0.36 + q() * 0.2, -6.08, 0.14); for (let x = x0 + 0.1; x < x1; x += 0.36) pebble(s, q, "#8c8e9c", x, 0.5, -6.3, 0.17); };
      wall(-0.6, 5.4); wall(23.6, L + 0.6);
      // the rock: a heart of dark stone, a face of tumbled blocks leaning back, moss in the cracks
      const CX = 13.6, CZ = -8.6, top = (x) => 0.5 + 1.6 * Math.exp(-(((x - CX) / 4.3) ** 2)), ROCK = ["#686c80", "#767a8e", "#585c70", "#84889c"];
      s.ball("#343846", CX, 0, CZ - 0.4, [8.6, 2.5, 2.8]);
      s.ball("#2e3240", 21.6, 0, -8.2, [3.2, 1.3, 2.2]);
      for (let x = 5.2; x < 22.4; x += 0.42) { const h = x < 21 ? top(x) : 0.5 + (22.4 - x) * 0.4; for (let y = 0.15; y < h; y += 0.4) { const z = -5.8 - y * 0.62 - q() * 0.3; pebble(s, q, q() < 0.14 ? MOSS : ROCK[Math.floor(q() * 4)], x + (q() - 0.5) * 0.3, y, z, 0.34 + q() * 0.16); } }
      // firs on its shoulders and along its foot, ferns where it meets the road
      for (const [x, z, h] of [[6.2, -6.9, 2.2], [7.3, -7.6, 2.8], [8.6, -8.6, 2.4], [18.6, -8.4, 2.6], [19.8, -7.6, 2.2], [21.2, -7.0, 2.6], [22.6, -6.8, 2.0]]) firAt(s, x, Math.max(0, top(x) - 0.6 - (z + 8.6) * 0.4), z, h, ["#1d4a34", "#22553a", "#183f2d"][Math.floor(q() * 3)]);
      for (const [x, h] of [[10.2, 2.0], [11.0, 2.3], [16.6, 2.2], [17.4, 2.0]]) firAt(s, x, top(x) - 0.25, CZ + 0.2 - q() * 0.4, h * 0.7, "#183f2d");
      // the castle on top: a wall with battlements, a round tower, and the keep with its lit window
      const Y = top(CX) - 0.2, KX = CX + 0.8, STN = "#a49c8c", STL = "#bcb4a2";
      s.box(STN, CX - 0.3, Y + 0.45, CZ, 3.4, 0.9, 0.7);
      for (let x = CX - 1.9; x < CX + 1.4; x += 0.34) s.box(STL, x, Y + 1.0, CZ + 0.24, 0.2, 0.2, 0.2);
      s.box(LIT[1], CX - 0.8, Y + 0.5, CZ + 0.36, 0.16, 0.26, 0.02, { glow: true }); s.box(LIT[2], CX + 0.1, Y + 0.45, CZ + 0.36, 0.14, 0.22, 0.02, { glow: true });
      s.cyl(STN, [CX - 2.0, Y - 0.2, CZ], [CX - 2.0, Y + 1.35, CZ], 0.4, 0.44, { seg: 12 }); s.cone("#4a3a48", [CX - 2.0, Y + 1.32, CZ], [CX - 2.0, Y + 2.0, CZ], 0.5, { seg: 12 });
      s.box(LIT[2], CX - 2.0, Y + 0.9, CZ + 0.42, 0.1, 0.26, 0.02, { glow: true });
      s.cyl(IRON, [CX - 2.0, Y + 1.95, CZ], [CX - 2.0, Y + 2.5, CZ], 0.012, 0.012, { seg: 4 }); s.box("#b8323c", CX - 1.84, Y + 2.38, CZ, 0.3, 0.16, 0.01);
      s.box(STL, KX, Y + 0.95, CZ - 0.05, 1.0, 1.9, 1.0); s.box(STN, KX, Y + 1.94, CZ - 0.05, 1.16, 0.12, 1.16);
      s.box("#3a2a30", KX, Y + 1.5, CZ + 0.46, 0.34, 0.5, 0.03); s.box(LIT[0], KX, Y + 1.5, CZ + 0.48, 0.26, 0.42, 0.02, { glow: true }); s.box("#3a2a30", KX, Y + 1.5, CZ + 0.5, 0.03, 0.42, 0.02);
      s.add(new T.CircleGeometry(0.13, 10, 0, PI), LIT[0], { p: [KX, Y + 1.71, CZ + 0.48], glow: true });
      s.box(OFF, KX, Y + 0.7, CZ + 0.46, 0.07, 0.24, 0.03);
      s.add(new T.ConeGeometry(0.84, 0.6, 4), "#4a3a48", { p: [KX, Y + 2.3, CZ - 0.05], r: [0, PI / 4, 0] });
      s.cyl(IRON, [KX, Y + 2.55, CZ - 0.05], [KX, Y + 2.78, CZ - 0.05], 0.02, 0.02, { seg: 5 });
      for (const [dx, dz] of [[0.18, 0], [-0.18, 0], [0, 0.18], [0, -0.18]]) s.box(IRON, KX + dx / 2, Y + 2.66, CZ - 0.05 + dz / 2, Math.abs(dx) + 0.015, 0.015, Math.abs(dz) + 0.015);
      // the way up, with a lantern at each turn
      for (const [x, y] of [[CX - 3.4, 0.9], [CX - 2.6, 1.4], [CX - 3.0, 1.85]]) { s.box(LIT[2], x, y + 0.12, -6.7 - y * 0.6, 0.1, 0.14, 0.04, { glow: true }); s.cyl(IRON, [x, y - 0.1, -6.72 - y * 0.6], [x, y + 0.04, -6.72 - y * 0.6], 0.012, 0.012, { seg: 4 }); }
      // stones fallen to the road, ferns and tufts
      for (const [x, z, r] of [[9.2, -5.6, 0.3], [9.8, -5.7, 0.22], [17.4, -5.6, 0.28], [0.9, -5.7, 0.26], [25.4, -5.6, 0.3]]) pebble(s, q, ROCK[Math.floor(q() * 4)], x, r * 0.5, z, r);
      for (let x = 0.2; x < L; x += 0.5 + q() * 0.5) { if (under(x, -0.4)) continue; const z = -5.5 - q() * 0.4; for (let k = 0; k < 4; k++) s.cone(q() < 0.5 ? "#3f6a3e" : "#4a7a44", [x + (k - 1.5) * 0.05, 0, z], [x + (k - 1.5) * 0.09, 0.2 + q() * 0.16, z + (q() - 0.5) * 0.06], 0.03, { seg: 4 }); }
      // a signpost at the bend, its arms pointing up the river
      s.cyl(DARKWOOD, [1.8, 0, -5.9], [1.8, 1.5, -5.9], 0.045, 0.04, { seg: 6 });
      s.box("#e0d4b4", 2.1, 1.34, -5.86, 0.6, 0.16, 0.03); s.cone("#e0d4b4", [2.4, 1.34, -5.86], [2.52, 1.34, -5.86], 0.08, { seg: 3 });
      s.box("#e0d4b4", 1.55, 1.12, -5.86, 0.5, 0.14, 0.03); s.cone("#e0d4b4", [1.3, 1.12, -5.86], [1.18, 1.12, -5.86], 0.07, { seg: 3 });
      for (let k = 0; k < 30; k++) pl.add(new T.CircleGeometry(1, 12), "#3a4a66", { p: [q() * L, 0.006, -2.4 + q() * 4.8], s: [0.3 + q() * 0.4, 0.14 + q() * 0.12, 1], r: [-PI / 2, 0, 0] });
    },
    // shelves of the rock: tumbled blocks, moss on top, tufts in the cracks
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      s.box(C[0], (a + b) / 2, (y0 + y - 0.08) / 2, (zb + zf) / 2 - 0.04, b - a, y - 0.08 - y0, zd - 0.1);
      for (let yy = y0 + 0.12; yy < y - 0.1; yy += 0.22) for (let x = a + 0.1 + q() * 0.12; x < b - 0.08; x += 0.3 + q() * 0.16) pebble(s, q, q() < 0.5 ? C[1] : STONE[Math.floor(q() * 3)], x, yy, zf - 0.08, 0.15);
      slab(a - 0.04, b + 0.04, y, C[2], 0.1);
      for (let x = a + 0.12; x < b; x += 0.26) if (q() < 0.25) for (let j = 0; j < 3; j++) s.cone("#5f8a50", [x + (j - 1) * 0.05, y - 0.02, zf - 0.06], [x + (j - 1) * 0.08, y + 0.14 + q() * 0.1, zf - 0.02], 0.025, { seg: 4 });
    },
    // the griffin on the keep's roof, turning as the wind goes
    live(group) {
      const vane = made((m) => {
        m.cyl(GOLD, [-0.42, 0, 0], [0.42, 0, 0], 0.014, 0.014, { seg: 5 }); m.cone(GOLD, [0.42, 0, 0], [0.58, 0, 0], 0.05, { seg: 4 }); m.box(GOLD, -0.44, 0, 0, 0.16, 0.16, 0.015, { r: [0, 0, PI / 4] });
        m.box(GOLD, 0, 0.17, 0, 0.36, 0.14, 0.04); for (const d of [-0.12, 0.1]) m.box(GOLD, d, 0.06, 0, 0.04, 0.14, 0.03, { r: [0, 0, d < 0 ? 0.3 : -0.2] });
        m.box(GOLD, -0.05, 0.36, 0, 0.36, 0.08, 0.02, { r: [0, 0, 0.9] }); m.box(GOLD, -0.12, 0.33, 0, 0.3, 0.07, 0.02, { r: [0, 0, 0.6] });
        m.box(GOLD, 0.2, 0.3, 0, 0.12, 0.16, 0.05); m.cone(GOLD, [0.26, 0.31, 0], [0.36, 0.28, 0], 0.035, { seg: 4 });
        m.cyl(GOLD, [-0.17, 0.18, 0], [-0.3, 0.3, 0], 0.014, 0.01, { seg: 4 }); dot(m, GOLD, -0.31, 0.32, 0, 0.035);
      }, "#a4a6c8");
      const g = new T.Group(); g.add(vane); vane.scale.setScalar(1.35);
      const tiles = [0, 1, 2].map(() => { const o = g.clone(); group.add(o); return o; });
      return (f, cx, LEN) => tiles.forEach((o, j) => { o.position.set((Math.floor(cx / LEN) + j - 1) * LEN + 14.4, 0.5 + 1.6 - 0.2 + 2.8, -8.65); o.rotation.y = Math.sin(f.t * 0.5) * 0.6 + Math.sin(f.t * 1.7) * 0.12; });
    },
  },

  /* --------------------------------------------------- 103: The Krems Gate */
  krems: {
    fog: "#2a2034", ground: "#8a7c6c", sky: [[0, "#0a0614"], [0.45, "#1c1230"], [0.8, "#3c2a4c"], [1, "#6c5068"]], halo: "#ffd48a", ledge: ["#a07a52", "#b48c62", "#d4b88a"], city: false, near: "#4a3828",
    // a wrought iron arm on a post, a lantern hanging from it
    lamp(s, x, z) {
      s.cyl("#2a2230", [x, 0, z], [x, 2.3, z], 0.05, 0.04, { seg: 8 }); s.lathe("#2a2230", [[0.001, 0], [0.15, 0], [0.1, 0.14], [0.05, 0.36], [0.001, 0.36]], { p: [x, 0, z], seg: 8 });
      s.box("#2a2230", x + 0.24, 2.3, z, 0.5, 0.04, 0.04); s.cyl("#2a2230", [x + 0.05, 2.0, z], [x + 0.4, 2.28, z], 0.015, 0.015, { seg: 4 });
      s.add(new T.TorusGeometry(0.09, 0.015, 4, 10), "#2a2230", { p: [x + 0.12, 2.14, z] });
      s.cone("#2a2230", [x + 0.46, 2.12, z], [x + 0.46, 2.28, z], 0.15, { seg: 6 }); s.box("#ffe0a0", x + 0.46, 1.97, z, 0.18, 0.24, 0.18, { glow: true }); s.box("#2a2230", x + 0.46, 1.84, z, 0.2, 0.04, 0.2);
    },
    build(s, pl, q, { L, house, under }) {
      // the vine hills behind the town, rows of vines drawn on them, a church tower on the hill
      for (const [hx, hz, rx, ry, c] of [[6, -20, 12, 4.4, "#2a2a3c"], [20, -22, 13, 5.2, "#262638"]]) { s.ball(c, hx, -0.4, hz, [rx, ry, 5]); for (let r = 0; r < 6; r++) for (let k = -18; k <= 18; k++) { const u = (k / 18) * 0.9, v = 0.2 + r * 0.13, yy = ry * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - r * 0.13) - 0.4; if (yy > 0.4) pl.add(chip, k % 2 ? "#3a5440" : "#324a3c", { p: [hx + u * rx * Math.sqrt(1 - v * v * 0.5), yy, hz + 5 * Math.sqrt(Math.max(0, 1 - u * u - ((yy + 0.4) / ry) ** 2))], s: [0.3, 0.12, 0.16] }); } }
      s.box("#3a3448", 15.4, 3.8, -18.6, 1.1, 3.6, 1.1); s.cone("#2c2838", [15.4, 5.6, -18.6], [15.4, 7.4, -18.6], 0.8, { seg: 4, r: [0, PI / 4, 0] }); s.box("#ffcf74", 15.4, 4.6, -18.0, 0.22, 0.4, 0.04, { glow: true });
      s.box("#342e42", 13.2, 2.6, -18.8, 3.0, 2.2, 1.6); s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#2c2838", { p: [13.2, 4.0, -18.8], s: [3.4, 0.9, 1.8], r: [0, PI / 4, 0] });
      // the second row of roofs, darker
      for (let x = 0.4; x < L - 0.5; ) { const w = 1.6 + q() * 1.1; house(s, q, x + w / 2, -8.6, w, 2.6 + q() * 0.9, 1.4, mix(["#8a6a4a", "#7a5a5a", "#6a6a4e"][Math.floor(q() * 3)], "#14102a", 0.5), { lit: 0.25, roof: "#3a2630", plain: true }); x += w + 0.15; }
      // the street: low wine houses in warm paint, vines along their fronts, a pine bush over the doors where
      // this year's wine is poured
      const GX = 26.3, cols = ["#b07a44", "#a85c4c", "#bf9f62", "#6f8c5e", "#a8667a", "#c48a52"];
      let x = 1.4, i = 0;
      while (x < GX - 1.45 - 0.9) {
        const w = Math.min(GX - 1.45 - x, 1.9 + q() * 1.2), h = 2.2 + q() * 0.7, hx = x + w / 2, c = cols[i % cols.length];
        house(s, q, hx, -5.5, w - 0.06, h, 2.0, c, { kind: 1, lit: 0.45, roof: q() < 0.6 ? "#8a3a30" : "#5a3a3a", plain: true });
        if (q() < 0.8) vine(s, q, x + 0.15, x + w - 0.2, Math.min(h - 0.25, 1.95), -5.42);
        if (i % 3 === 1) { const bx = hx + w * 0.26; s.cyl("#3a2820", [bx, 1.62, -5.44], [bx, 1.62, -4.9], 0.02, 0.02, { seg: 4 }); s.cone("#2f5a34", [bx, 1.34, -4.92], [bx, 1.6, -4.92], 0.14, { seg: 6 }); s.box("#ffe0a0", bx, 1.26, -4.92, 0.08, 0.1, 0.08, { glow: true }); }
        x += w; i++;
      }
      // little lights strung along the street, house to house
      for (let k = 0; k < 3; k++) { const a = 2.0 + k * 7.6, b = a + 6.4, n = 16; for (let j = 0; j <= n; j++) { const t = j / n, xx = a + (b - a) * t, yy = 2.35 - Math.sin(t * PI) * 0.3; s.box(LIT[j % 3], xx, yy, -5.36, 0.07, 0.09, 0.07, { glow: true }); } s.cyl("#3a2a30", [a, 2.36, -5.38], [b, 2.36, -5.38], 0.006, 0.006, { seg: 3 }); }

      // the town gate: a painted tower, cream with ochre corners, its arch lit from the far side, and a big clock
      // over it that has never hung straight
      const GZ = -6.5, GW = 2.8, GD = 2.2, GH = 3.5, FZ = GZ + GD / 2;
      s.box("#dcc690", GX, GH / 2, GZ, GW, GH, GD);
      for (const d of [-1, 1]) for (let y = 0.15, j = 0; y < GH - 0.1; y += 0.3, j++) s.box("#b0603c", GX + d * (GW / 2 - (j % 2 ? 0.11 : 0.16)), y, FZ + 0.01, j % 2 ? 0.22 : 0.32, 0.26, 0.04);
      s.box("#9a4a34", GX, 1.78, FZ + 0.02, GW + 0.02, 0.12, 0.05); s.box("#e8d8a8", GX, GH + 0.05, GZ, GW + 0.2, 0.14, GD + 0.2);
      for (let k = 0; k < 7; k++) s.box(k % 2 ? "#4a7a5a" : "#9a4a34", GX - 1.0 + k * 0.333, 1.98, FZ + 0.02, 0.14, 0.14, 0.03, { r: [0, 0, PI / 4] });
      s.box("#140c18", GX, 0.72, FZ + 0.01, 1.2, 1.44, 0.03); s.add(new T.CircleGeometry(0.6, 16, 0, PI), "#140c18", { p: [GX, 1.44, FZ + 0.012] });
      s.box("#ffc66a", GX, 0.52, FZ + 0.02, 0.62, 1.0, 0.02, { glow: true }); s.add(new T.CircleGeometry(0.31, 12, 0, PI), "#ffc66a", { p: [GX, 1.02, FZ + 0.022], glow: true });
      s.add(new T.TorusGeometry(0.66, 0.08, 6, 16, PI), "#e8d8a8", { p: [GX, 1.44, FZ + 0.03] }); for (const d of [-1, 1]) s.box("#e8d8a8", GX + d * 0.66, 0.72, FZ + 0.03, 0.16, 1.44, 0.08);
      // the clock: a blue frame set crooked, a lit face, its hands at ten to two
      const KY = 2.62, tilt = -0.17;
      s.box("#3c5f86", GX, KY, FZ + 0.02, 1.5, 1.5, 0.05, { r: [0, 0, tilt] }); s.box(GOLD, GX, KY, FZ + 0.005, 1.62, 1.62, 0.04, { r: [0, 0, tilt] });
      s.add(new T.CylinderGeometry(0.6, 0.6, 0.05, 28), "#fbefc8", { p: [GX, KY, FZ + 0.06], r: [PI / 2, 0, 0], glow: true });
      s.ring("#2a1c24", GX, KY, FZ + 0.07, 0.6, 0.045);
      for (let h = 0; h < 12; h++) { const a = (h / 12) * TAU + tilt; s.box("#2a1c24", GX + Math.sin(a) * 0.48, KY + Math.cos(a) * 0.48, FZ + 0.1, h % 3 ? 0.04 : 0.07, h % 3 ? 0.08 : 0.14, 0.02, { r: [0, 0, -a] }); }
      for (const [a, len, w] of [[-PI / 3 + tilt, 0.3, 0.06], [PI / 3 + tilt, 0.44, 0.04]]) s.box("#2a1c24", GX + Math.sin(a) * len / 2, KY + Math.cos(a) * len / 2, FZ + 0.11, w, len, 0.02, { r: [0, 0, -a] });
      dot(s, GOLD, GX, KY, FZ + 0.12, 0.05);
      // the turrets at its corners, and its baroque helm in copper green, a gilt ball on top
      for (const d of [-1, 1]) { const tx = GX + d * (GW / 2 + 0.05); s.cyl("#d4be88", [tx, 2.2, FZ - 0.15], [tx, 3.35, FZ - 0.15], 0.27, 0.27, { seg: 12 }); s.cone("#d4be88", [tx, 2.2, FZ - 0.15], [tx, 1.9, FZ - 0.15], 0.27, { seg: 12 }); s.cone("#4a8a7a", [tx, 3.32, FZ - 0.15], [tx, 3.95, FZ - 0.15], 0.33, { seg: 12 }); s.box(LIT[0], tx, 2.8, FZ + 0.12, 0.1, 0.22, 0.02, { glow: true }); }
      s.lathe("#4a8a7a", [[1.55, 0], [1.4, 0.22], [0.9, 0.5], [0.98, 0.76], [0.6, 1.02], [0.22, 1.2], [0.26, 1.32], [0.1, 1.42], [0.001, 1.48]], { p: [GX, GH + 0.1, GZ], seg: 8 });
      dot(s, GOLD, GX, GH + 1.62, GZ, 0.1); s.cyl(IRON, [GX, GH + 1.7, GZ], [GX, GH + 1.86, GZ], 0.012, 0.012, { seg: 4 });
      // barrels by the gate, and the vintner's cart
      for (const [bx, bz] of [[GX - 2.1, -5.7], [GX + 1.95, -5.65], [GX - 1.75, -5.9]]) { s.add(new T.CylinderGeometry(0.24, 0.24, 0.56, 14), "#7a4c2c", { p: [bx, 0.24, bz], r: [PI / 2, 0, 0] }); for (const kz of [-0.18, 0.18]) s.ring("#2c3468", bx, 0.24, bz + kz, 0.245, 0.022); }
      for (let k = 0; k < 24; k++) pl.box(["#a89480", "#6a5a50"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.18, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the town wall, plastered and capped with stone; the wine press's loft above, timber and a rail
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab, C } = B;
      if (l.h === 1) {
        s.box(C[0], (a + b) / 2, (y - 0.06) / 2, (zb + zf) / 2 - 0.04, b - a, y - 0.06, zd - 0.1);
        for (let x = a + 0.5; x < b - 0.4; x += 1.2) { s.box("#4a2a24", x, 0.42, zf - 0.08, 0.36, 0.44, 0.03); s.add(new T.CircleGeometry(0.18, 10, 0, PI), "#4a2a24", { p: [x, 0.64, zf - 0.07] }); if (q() < 0.5) { s.box("#7a3a30", x, 0.28, zf - 0.04, 0.3, 0.12, 0.08); for (let j = 0; j < 3; j++) dot(s, "#c84a5a", x - 0.08 + j * 0.08, 0.38, zf - 0.02, 0.05); } }
        for (let x = a + 0.2; x < b; x += 0.5 + q() * 0.5) s.box(C[1], x, 0.15 + q() * (y - 0.4), zf - 0.07, 0.2, 0.12, 0.02);
        slab(a - 0.06, b + 0.06, y, C[2], 0.12);
      } else {
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 3) for (const z of [zb + 0.1, zf - 0.1]) s.cyl("#5a3a28", [x, y0, z], [x, y - 0.06, z], 0.06, 0.06, { seg: 8 });
        for (let x = a; x < b - 0.01; x += 0.26) s.box(q() < 0.5 ? "#9a7450" : "#8a6444", x + 0.13, y - 0.04, mid, 0.24, 0.08, zd + 0.06);
        for (let x = a + 0.1; x < b; x += 0.34) s.cyl("#5a3a28", [x, y, zb + 0.06], [x, y + 0.36, zb + 0.06], 0.02, 0.02, { seg: 4 });
        s.box("#6a4630", (a + b) / 2, y + 0.38, zb + 0.06, b - a, 0.05, 0.06);
        s.add(new T.CylinderGeometry(0.22, 0.22, 0.5, 12), "#7a4c2c", { p: [b - 0.45, y + 0.22, zb + 0.3], r: [PI / 2, 0, 0] });
      }
    },
  },

  /* --------------------------------------------------- 104: The Apricot Orchards */
  orchard: {
    fog: "#183230", ground: "#7a7a58", sky: [[0, "#040d10"], [0.45, "#0c2628"], [0.8, "#24504a"], [1, "#6a8a6a"]], halo: "#ffcf86", ledge: ["#8a7458", "#a08a6a", "#5f8a44"], city: false, near: "#5a4a2a",
    // a tall picker's pole: a little shingled hood, a lantern under it, a basket hung on a hook
    lamp(s, x, z) {
      s.cyl(WOOD, [x, 0, z], [x, 2.5, z], 0.06, 0.05, { seg: 7 });
      for (const d of [-1, 1]) s.box("#8a4a32", x + d * 0.16, 2.5, z, 0.36, 0.05, 0.4, { r: [0, 0, -d * 0.45] });
      s.cyl(IRON, [x, 2.42, z], [x, 2.34, z], 0.008, 0.008, { seg: 4 }); s.box("#ffd890", x, 2.22, z, 0.16, 0.22, 0.16, { glow: true }); s.box(IRON, x, 2.1, z, 0.19, 0.03, 0.19); s.box(IRON, x, 2.34, z, 0.19, 0.03, 0.19);
      s.cyl(IRON, [x, 1.3, z], [x + 0.18, 1.3, z], 0.012, 0.012, { seg: 4 }); s.cyl("#a07a44", [x + 0.2, 0.92, z], [x + 0.2, 1.1, z], 0.1, 0.13, { seg: 8 });
      for (let j = 0; j < 3; j++) dot(s, "#f29a3a", x + 0.15 + j * 0.05, 1.14, z + 0.02, 0.05);
    },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -14.2, z1: -29, W: ["#1c3a4e", "#34607a", "#5a88a0"], hills: [[4, -34, 11, 4.4, "#183028"], [17, -35, 12, 5.2, "#162c26"], [27, -33, 9, 3.8, "#1a3229"]], lights: 9 });
      // three terraces climbing away, each held by a wall of dry sandstone
      const T3 = [[-5.7, 0, 0.45], [-8.4, 0.45, 0.9], [-11.1, 0.9, 1.35]], SAND = ["#b49a72", "#a48a64", "#c2a87e"];
      for (const [z, y0, y1] of T3) {
        s.box("#7a6a50", L / 2, (y0 + y1) / 2, z - 0.15, L + 0.02, y1 - y0, 0.3);
        for (let yy = y0 + 0.1; yy < y1; yy += 0.17) for (let x = 0.1 + q() * 0.1; x < L; x += 0.26 + q() * 0.1) pebble(s, q, SAND[Math.floor(q() * 3)], x, yy, z, 0.13);
        s.box("#44603a", L / 2, y1 + 0.01, z - 1.35, L + 0.02, 0.04, 2.7);
      }
      s.box("#3c5634", L / 2, 1.36, -14.2 + 0.2, L + 0.02, 0.04, 0.6);
      // apricot trees on every terrace: a short crooked trunk, a round crown, orange fruit all over it
      const tree = (x, y, z, h) => {
        s.cyl(BARK, [x, y, z], [x + (q() - 0.5) * 0.2, y + h * 0.42, z], 0.1, 0.07, { seg: 7 });
        for (const d of [-1, 1]) s.cyl(BARK, [x, y + h * 0.34, z], [x + d * h * 0.2, y + h * 0.56, z], 0.045, 0.03, { seg: 5 });
        for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + q(), r = h * (0.17 + q() * 0.07); dot(s, ["#2f6a3a", "#3a7a40", "#28603a", "#46864a"][Math.floor(q() * 4)], x + Math.cos(a) * h * 0.2, y + h * (0.62 + q() * 0.18), z + Math.sin(a) * h * 0.1, [r, r * 0.84, r]); }
        dot(s, "#3a7a40", x, y + h * 0.82, z, [h * 0.22, h * 0.18, h * 0.18]);
        for (let i = 0; i < 13; i++) { const a = q() * PI * 1.1 - 0.05, b = q() * TAU; dot(s, ["#f29a3a", "#f6b24a", "#e8822e"][i % 3], x + Math.cos(b) * h * 0.32 * Math.sin(a + 0.6), y + h * (0.55 + q() * 0.38), z + h * 0.2 + q() * 0.06, 0.07 + q() * 0.02, { glow: i % 5 === 0 }); }
      };
      const ladder = (x, y, z, h, lean = 0.5) => { const top = [x - lean, y + h, z - 0.12]; for (const d of [-0.13, 0.13]) s.cyl("#b08a58", [x + d, y, z], [top[0] + d, top[1], top[2]], 0.025, 0.022, { seg: 5 }); for (let k = 1; k < Math.round(h / 0.26); k++) { const t = k / Math.round(h / 0.26); s.cyl("#9a7448", [x - 0.13 + (top[0] - x) * t, y + h * t, z + (top[2] - z) * t], [x + 0.13 + (top[0] - x) * t, y + h * t, z + (top[2] - z) * t], 0.018, 0.018, { seg: 4 }); } };
      for (let r = 0; r < 3; r++) { const [wz, , y1] = T3[r], z = wz - 1.1; for (let x = 1.0 + (r % 2) * 1.3; x < L; x += 2.7 + r * 0.25 + q() * 0.3) { if (r === 0 && Math.abs(x - 10.4) < 1.8) continue; const h = 1.9 - r * 0.1 + q() * 0.4; tree(x, y1, z, h); if (q() < 0.4) ladder(x + 0.5, y1, z + 0.35, h * 0.72, 0.36); } }
      // the old tree by the road, the biggest of them: two ladders in it, a basket half full
      const HX = 10.4, HZ = -6.7, HY = 0.45;
      s.cyl(BARK, [HX, HY, HZ], [HX - 0.1, HY + 1.3, HZ], 0.18, 0.12, { seg: 8 });
      for (const [dx, dy] of [[-0.7, 1.9], [0.7, 2.0], [0.1, 2.3]]) s.cyl(BARK, [HX - 0.1, HY + 1.1, HZ], [HX + dx, HY + dy, HZ + 0.1], 0.08, 0.05, { seg: 6 });
      for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU, r = 0.55 + q() * 0.25; dot(s, ["#2f6a3a", "#3a7a40", "#28603a", "#46864a"][i % 4], HX + Math.cos(a) * 1.0, HY + 2.3 + Math.sin(a) * 0.5 + q() * 0.2, HZ + (q() - 0.5) * 0.4, [r, r * 0.8, r]); }
      dot(s, "#3a7a40", HX, HY + 2.6, HZ, [0.9, 0.7, 0.7]);
      for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU + q() * 0.3, rr = 0.6 + q() * 0.75; dot(s, ["#f29a3a", "#f6b24a", "#e8822e"][i % 3], HX + Math.cos(a) * rr * 1.25, HY + 2.35 + Math.sin(a) * rr * 0.62, HZ + 0.55 + q() * 0.15, 0.085 + q() * 0.02, { glow: i % 6 === 0 }); }
      ladder(HX + 1.0, HY, HZ + 0.55, 2.4, 0.5); ladder(HX - 1.3, HY, HZ + 0.6, 2.0, -0.45);
      s.cyl(IRON, [HX + 0.62, HY + 1.98, HZ + 0.5], [HX + 0.62, HY + 1.75, HZ + 0.55], 0.008, 0.008, { seg: 4 }); s.cyl("#a07a44", [HX + 0.62, HY + 1.5, HZ + 0.55], [HX + 0.62, HY + 1.72, HZ + 0.55], 0.14, 0.18, { seg: 10 });
      for (let j = 0; j < 4; j++) dot(s, "#f29a3a", HX + 0.55 + j * 0.05, HY + 1.75, HZ + 0.58, 0.06);
      // crates of apricots, filled and stacked, along the first terrace and by the road
      for (const [x, y, z] of [[8.4, HY, -6.0], [8.9, HY, -6.05], [8.65, HY + 0.27, -6.02], [11.9, HY, -6.1], [17.0, HY, -6.0], [17.5, HY, -6.0], [25.6, HY, -6.05], [26.1, HY, -6.0], [25.85, HY + 0.27, -6.0]]) apricots(s, q, x, y, z);
      for (const [x, z] of [[9.85, -5.35], [10.3, -5.4], [18.1, -5.4]]) apricots(s, q, x, 0, z, 0.9);
      // a wheelbarrow full of them
      s.box("#8a6240", 17.9, 0.36, -6.2, 0.7, 0.2, 0.42); s.add(new T.CylinderGeometry(0.16, 0.16, 0.05, 12), "#4a3424", { p: [17.45, 0.16, -6.2], r: [PI / 2, 0, 0] });
      for (const d of [-0.15, 0.15]) s.cyl(DARKWOOD, [17.55, 0.4, -6.2 + d], [18.6, 0.3, -6.2 + d], 0.025, 0.025, { seg: 4 });
      for (let i = 0; i < 6; i++) dot(s, "#f29a3a", 17.7 + (i % 3) * 0.16, 0.5, -6.3 + Math.floor(i / 3) * 0.18, 0.08);
      // fallen fruit and grass along the foot of the wall
      for (let x = 0.2; x < L; x += 0.4 + q() * 0.4) { if (under(x, -0.4)) continue; const z = -5.45 - q() * 0.1; for (let k = 0; k < 3; k++) s.cone("#4a7a3e", [x + (k - 1) * 0.05, 0, z], [x + (k - 1) * 0.08, 0.16 + q() * 0.12, z], 0.03, { seg: 4 }); if (q() < 0.3) dot(s, "#e8822e", x + 0.1, 0.05, z + 0.12, 0.05); }
      for (let k = 0; k < 26; k++) pl.box(["#6a5a3a", "#8a7a4a"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.16, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the terraces' front walls, grass on top; the picking platform on poles, a ladder up the back
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab, block, C } = B;
      if (l.h === 1) { block(a, b, y0, y - 0.06); slab(a - 0.04, b + 0.04, y, C[2], 0.1); for (let x = a + 0.1; x < b; x += 0.2) if (q() < 0.5) s.cone("#6a9a4a", [x, y - 0.02, zf], [x + (q() - 0.5) * 0.06, y + 0.12 + q() * 0.06, zf + 0.02], 0.03, { seg: 4 }); for (let x = a + 0.6; x < b - 0.4; x += 1.7) if (q() < 0.7) apricots(s, q, x, y, zb + 0.22, 0.8); }
      else {
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 3) for (const z of [zb + 0.1, zf - 0.1]) s.cyl("#8a6440", [x, y0, z], [x, y - 0.05, z], 0.05, 0.045, { seg: 6 });
        for (let x = a; x < b - 0.01; x += 0.22) s.box(q() < 0.5 ? "#b08a58" : "#9a7448", x + 0.11, y - 0.04, mid, 0.2, 0.07, zd + 0.06);
        s.box("#8a6440", (a + b) / 2, y + 0.34, zb + 0.06, b - a, 0.05, 0.05); for (let x = a + 0.12; x < b; x += 0.5) s.cyl("#8a6440", [x, y, zb + 0.06], [x, y + 0.34, zb + 0.06], 0.022, 0.022, { seg: 4 });
        apricots(s, q, b - 0.5, y, mid - 0.1, 0.8);
      }
    },
  },

  /* --------------------------------------------------- 105: The Blue Tower */
  bluetower: {
    fog: "#18223e", ground: "#82808a", sky: [[0, "#050818"], [0.45, "#0f1838"], [0.8, "#283c6c"], [1, "#5a6c9c"]], halo: "#ffe0a4", ledge: ["#7c7488", "#8e889c", "#cac2b2"], city: false, near: "#2c3458",
    // a slender iron post painted blue, a four-sided lantern with a little crown
    lamp(s, x, z) {
      s.lathe("#24305a", [[0.001, 0], [0.16, 0], [0.12, 0.12], [0.06, 0.34], [0.001, 0.36]], { p: [x, 0, z], seg: 8 });
      s.cyl("#2c3c70", [x, 0.3, z], [x, 1.9, z], 0.05, 0.035, { seg: 8 }); s.box("#24305a", x, 1.92, z, 0.3, 0.04, 0.3);
      s.add(new T.CylinderGeometry(0.2, 0.13, 0.36, 4, 1), "#fff0c0", { p: [x, 2.12, z], r: [0, PI / 4, 0], glow: true });
      s.add(new T.ConeGeometry(0.25, 0.2, 4), "#24305a", { p: [x, 2.4, z], r: [0, PI / 4, 0] }); dot(s, GOLD, x, 2.53, z, 0.045);
    },
    build(s, pl, q, { L, house, under }) {
      danube(s, q, L, { z0: -7.4, W: ["#162a52", "#2a4a84", "#4a6eaa"], hills: [[20, -27, 11, 3.6, "#1a2840"], [30, -26, 8, 2.6, "#1c2a44"], [10, -29, 9, 3.0, "#18263c"]], lights: 10 });
      // the hill over the town, its terraces of vines, and on top what is left of the castle
      const RX = 8.6, RZ = -13.2, RY = 3.1, RUIN = "#aca8c0", RUIN2 = "#8e8aa6";
      s.ball("#22304a", RX, -0.3, RZ, [7.6, RY + 0.3, 5.4]);
      for (let r = 0; r < 6; r++) for (let k = -16; k <= 16; k++) { const u = (k / 16) * 0.86, yy = (RY + 0.3) * Math.sqrt(Math.max(0, 1 - u * u)) * (0.86 - r * 0.13) - 0.3; if (yy > 0.4) pl.add(chip, k % 2 ? "#2f5a48" : "#28503f", { p: [RX + u * 7.6, yy, RZ + 5.4 * Math.sqrt(Math.max(0, 1 - u * u - ((yy + 0.3) / (RY + 0.3)) ** 2)) - 0.1], s: [0.26, 0.1, 0.14] }); }
      const Y = RY - 0.5;
      s.box(RUIN2, RX - 0.6, Y + 0.3, RZ - 1.0, 4.6, 0.7, 1.4);
      for (const [x, w, h] of [[RX - 2.3, 0.6, 1.3], [RX - 1.6, 0.5, 0.9], [RX - 0.9, 0.7, 1.6], [RX + 0.6, 0.5, 1.1], [RX + 1.3, 0.4, 0.7]]) s.box(RUIN, x, Y + 0.6 + h / 2, RZ - 0.7, w, h, 0.4);
      s.box(OFF, RX - 0.9, Y + 1.5, RZ - 0.48, 0.24, 0.42, 0.04); s.add(new T.CircleGeometry(0.12, 10, 0, PI), OFF, { p: [RX - 0.9, Y + 1.71, RZ - 0.47] });
      s.cyl(RUIN, [RX + 2.3, Y, RZ - 0.9], [RX + 2.3, Y + 2.0, RZ - 0.9], 0.62, 0.66, { seg: 14 });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, h = [0.5, 0.2, 0.7, 0.1, 0.4, 0.6, 0.15, 0.35, 0.55][i]; s.box(RUIN, RX + 2.3 + Math.cos(a) * 0.56, Y + 2.0 + h / 2, RZ - 0.9 + Math.sin(a) * 0.56, 0.32, h, 0.22, { r: [0, -a, 0] }); }
      s.box(OFF, RX + 2.3, Y + 1.2, RZ - 0.25, 0.14, 0.3, 0.04);
      // the town under the hill: white houses with blue shutters and vines
      let x = 0.4;
      while (x < 9.0) { const w = 1.6 + q() * 0.9, h = 2.0 + q() * 0.6; house(s, q, x + w / 2, -5.6, w - 0.06, h, 2.0, ["#c8c0b0", "#b8b4b0", "#d0c4a8"][Math.floor(q() * 3)], { kind: q() < 0.5 ? 0 : 1, lit: 0.4, roof: "#4a4a6a", plain: true }); if (q() < 0.7) vine(s, q, x + 0.2, x + w - 0.3, h - 0.3, -5.52, "#4a3a6a"); x += w; }
      // the abbey: a long white wing and its portal
      const AX0 = 9.3, AX1 = 12.75, AZ = -6.5;
      s.box("#cfc8bc", (AX0 + AX1) / 2, 1.15, AZ - 1.0, AX1 - AX0, 2.3, 2.0);
      s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#3a4462", { p: [(AX0 + AX1) / 2, 2.62, AZ - 1.0], s: [AX1 - AX0 + 0.3, 0.7, 2.3], r: [0, PI / 4, 0] });
      for (let wx = AX0 + 0.4; wx < AX1 - 0.2; wx += 0.6) for (const wy of [0.8, 1.7]) { const lit = q() < 0.45; s.box("#eae4d8", wx, wy, AZ + 0.01, 0.34, 0.5, 0.03); s.box(lit ? LIT[Math.floor(q() * 3)] : OFF, wx, wy, AZ + 0.03, 0.24, 0.4, 0.02, { glow: lit }); }
      // the blue tower, at the water's edge: blue walls, white corners and cornices, a clock, a belfry
      // with its arches, a balustrade with urns, and the onion dome, a gilt star on top
      const TX = 13.55, TZ = -6.9, W = 1.3, BLUE = "#90b8ec", WHITE = "#ffffff", F = TZ + W / 2;
      s.box("#8a8a9a", TX, 0.2, TZ, W + 0.24, 0.4, W + 0.24);
      s.box(BLUE, TX, 1.4, TZ, W, 2.0, W);
      for (const d of [-1, 1]) for (const e of [-1, 1]) s.box(WHITE, TX + d * (W / 2 - 0.05), 1.4, TZ + e * (W / 2 - 0.05), 0.14, 2.0, 0.14);
      s.box(WHITE, TX, 2.42, TZ, W + 0.12, 0.1, W + 0.12);
      s.box(LIT[0], TX, 1.3, F + 0.01, 0.3, 0.7, 0.03, { glow: true }); s.add(new T.CircleGeometry(0.15, 10, 0, PI), LIT[0], { p: [TX, 1.65, F + 0.012], glow: true }); s.box(WHITE, TX, 1.3, F + 0.03, 0.03, 0.7, 0.02); s.box(WHITE, TX, 0.92, F + 0.03, 0.4, 0.06, 0.06);
      s.box(BLUE, TX, 2.84, TZ, W - 0.12, 0.76, W - 0.12);
      for (const d of [-1, 1]) for (const e of [-1, 1]) s.box(WHITE, TX + d * (W / 2 - 0.1), 2.84, TZ + e * (W / 2 - 0.1), 0.12, 0.76, 0.12);
      s.add(new T.CylinderGeometry(0.26, 0.26, 0.04, 22), "#f6f2e6", { p: [TX, 2.86, F - 0.04], r: [PI / 2, 0, 0] }); s.ring(GOLD, TX, 2.86, F - 0.02, 0.27, 0.03);
      s.box("#2a2a3a", TX, 2.92, F, 0.03, 0.15, 0.02); s.box("#2a2a3a", TX + 0.06, 2.86, F, 0.14, 0.03, 0.02);
      s.box(WHITE, TX, 3.26, TZ, W + 0.06, 0.1, W + 0.06);
      for (let k = 0; k < 7; k++) s.cyl(WHITE, [TX - 0.54 + k * 0.18, 3.31, F + 0.01], [TX - 0.54 + k * 0.18, 3.47, F + 0.01], 0.03, 0.03, { seg: 5 });
      s.box(WHITE, TX, 3.49, F + 0.01, W, 0.05, 0.06);
      for (const d of [-1, 1]) s.lathe(WHITE, [[0.001, 0], [0.07, 0], [0.05, 0.05], [0.09, 0.14], [0.05, 0.22], [0.001, 0.24]], { p: [TX + d * 0.6, 3.31, F + 0.01], seg: 8 });
      s.box(BLUE, TX, 3.62, TZ, W - 0.36, 0.72, W - 0.36);
      for (const d of [-1, 1]) for (const e of [-1, 1]) s.box(WHITE, TX + d * (W / 2 - 0.22), 3.62, TZ + e * (W / 2 - 0.22), 0.1, 0.72, 0.1);
      s.box(LIT[1], TX, 3.55, F - 0.17, 0.32, 0.42, 0.03, { glow: true }); s.add(new T.CircleGeometry(0.16, 10, 0, PI), LIT[1], { p: [TX, 3.76, F - 0.168], glow: true });
      s.lathe("#3a2a20", [[0.001, 0], [0.1, 0], [0.09, 0.1], [0.05, 0.18], [0.001, 0.2]], { p: [TX, 3.42, F - 0.12], seg: 10 });
      s.box(WHITE, TX, 4.0, TZ, W - 0.26, 0.08, W - 0.26);
      s.lathe("#5a8ad4", [[0.42, 0], [0.48, 0.1], [0.4, 0.26], [0.47, 0.44], [0.4, 0.6], [0.18, 0.74], [0.1, 0.84]], { p: [TX, 4.04, TZ], seg: 16 });
      s.ring(WHITE, TX, 4.48, TZ, 0.47, 0.03, { r: [PI / 2, 0, 0] });
      s.cyl(WHITE, [TX, 4.86, TZ], [TX, 5.0, TZ], 0.1, 0.1, { seg: 8 }); s.lathe("#4f7ec4", [[0.12, 0], [0.13, 0.06], [0.05, 0.16], [0.001, 0.2]], { p: [TX, 5.0, TZ], seg: 10 });
      dot(s, GOLD, TX, 5.24, TZ, 0.06); s.star(GOLD, TX, 5.38, TZ, 0.1, 0.02);
      // the quay wall beyond the tower, a jetty and a boat drawn up
      s.box("#6e6a7c", (TX + 0.8 + L + 0.4) / 2, 0.16, -7.05, L + 0.4 - TX - 0.8, 0.32, 0.4); for (let xx = TX + 1.0; xx < L + 0.4; xx += 0.42) s.box(q() < 0.5 ? "#7e7a8c" : "#5e5a6e", xx, 0.2, -6.84, 0.36, 0.2, 0.03);
      for (const d of [0, 1.2]) s.cyl(DARKWOOD, [16.6 + d, 0, -7.6], [16.6 + d, 0.4, -7.6], 0.05, 0.05, { seg: 6 });
      s.box("#8a6a48", 17.2, 0.36, -7.9, 1.5, 0.06, 0.9);
      s.lathe("#7a4a3a", [[0.001, -0.18], [0.36, -0.12], [0.44, 0.08], [0.4, 0.12], [0.001, 0.0]], { p: [18.6, 0.1, -8.6], s: [2.2, 1, 0.8], seg: 18 });
      s.box("#9a6a48", 18.6, 0.14, -8.6, 1.4, 0.04, 0.3);
      // steps down to the water by the tower
      for (let k = 0; k < 4; k++) s.box(k % 2 ? "#8e889c" : "#7c7488", TX + 1.1 + k * 0.22, 0.32 - k * 0.08, -6.6, 0.24, 0.08, 0.6);
      for (let k = 0; k < 26; k++) pl.box(["#9a96a4", "#6a6878"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.18, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the abbey's terraces: grey stone with a pale coping; the upper ones with a white balustrade
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, block, C } = B;
      block(a, b, y0, y - 0.08); slab(a - 0.06, b + 0.06, y, C[2], 0.12);
      if (l.h === 2) { for (let x = a + 0.12; x < b - 0.05; x += 0.2) s.lathe("#e8e4dc", [[0.03, 0], [0.06, 0.06], [0.035, 0.18], [0.06, 0.28], [0.035, 0.32]], { p: [x, y, zb + 0.12], seg: 6 }); s.box("#e8e4dc", (a + b) / 2, y + 0.34, zb + 0.12, b - a, 0.05, 0.1); }
      else for (let x = a + 0.7; x < b - 0.5; x += 1.5) { s.lathe("#c8c0b0", [[0.001, 0], [0.12, 0], [0.08, 0.06], [0.16, 0.2], [0.1, 0.3], [0.001, 0.3]], { p: [x, y, zf - 0.2], seg: 10 }); for (let j = 0; j < 4; j++) dot(s, ["#6a8ac8", "#f0f2f6", "#a8c0e8"][j % 3], x - 0.07 + j * 0.05, y + 0.34, zf - 0.2, 0.05); }
    },
  },
};

export const GROUND7 = {
  // granite setts on the quay, wet with the fog
  steamer: (x, N, q) => {
    x.fillStyle = "#4e4a48"; x.fillRect(0, 0, N, N);
    const R = 16, h = N / R;
    for (let r = 0; r < R; r++) { let px = -((r % 2) * 14); while (px < N) { const w = 26 + q() * 16; x.fillStyle = mix("#8c8678", "#64605c", q()); x.beginPath(); x.roundRect(px + 2, r * h + 2, w - 4, h - 4, 5); x.fill(); px += w; } }
    for (let i = 0; i < 16; i++) { x.fillStyle = "rgba(170,195,230,.16)"; x.beginPath(); x.ellipse(q() * N, q() * N, 16 + q() * 30, 5 + q() * 9, 0, 0, TAU); x.fill(); }
  },
  // the old road under the rock: rough cobbles, puddles
  greifenstein: (x, N, q) => {
    x.fillStyle = "#4a4c50"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 900; i++) { x.fillStyle = mix("#7a7e78", "#585c5e", q()); x.beginPath(); x.ellipse(q() * N, q() * N, 8 + q() * 10, 6 + q() * 7, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 12; i++) { x.fillStyle = "rgba(90,110,150,.45)"; x.beginPath(); x.ellipse(q() * N, q() * N, 18 + q() * 34, 6 + q() * 10, 0, 0, TAU); x.fill(); }
  },
  // warm cobbles laid in fans
  krems: (x, N, q) => {
    x.fillStyle = "#5a4a44"; x.fillRect(0, 0, N, N);
    const R = 8, w = N / R;
    for (let i = 0; i < R; i++) for (let j = 0; j < R; j++) for (let k = 0; k < 4; k++) for (let a = 0; a < 5; a++) {
      const cx = i * w + w / 2, cy = j * w + w, rr = w * (0.25 + k * 0.2), t = PI + (a + 0.5) * (PI / 5);
      x.fillStyle = mix("#a89280", "#7a6a60", q()); x.beginPath(); x.ellipse(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, 7, 5, t, 0, TAU); x.fill();
    }
  },
  // a farm track between grass, fallen apricots and leaves on it
  orchard: (x, N, q) => {
    x.fillStyle = "#6a5e44"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1400; i++) { const a = q(); x.fillStyle = a < 0.45 ? "rgba(70,96,52,.55)" : a < 0.8 ? "rgba(130,112,80,.4)" : "rgba(50,44,32,.4)"; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 10, 2 + q() * 5, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = ["#e8822e", "#f29a3a", "#3f7a3e"][i % 3]; x.beginPath(); x.arc(q() * N, q() * N, 3 + q() * 2, 0, TAU); x.fill(); }
  },
  // pale flagstones by the abbey
  bluetower: (x, N, q) => {
    x.fillStyle = "#4a4858"; x.fillRect(0, 0, N, N);
    const n = 6, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = mix("#a8a4b4", "#7c7a8c", q()); x.fillRect(i * w + 3 + ((j % 2) * w) / 2, j * w + 3, w - 6, w - 6); x.fillRect(i * w + 3 - w / 2 + ((j % 2) * w) / 2, j * w + 3, w - 6, w - 6); }
    for (let i = 0; i < 10; i++) { x.fillStyle = "rgba(140,170,220,.14)"; x.beginPath(); x.ellipse(q() * N, q() * N, 20 + q() * 30, 6 + q() * 8, 0, 0, TAU); x.fill(); }
  },
};
