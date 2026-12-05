// LAMPLIT TOYS, down the Danube, levels 111 to 115, Melk and the Strudengau: Melk Abbey, Melk's River Terrace, The
// White Prow Castle, The Whirlpool Narrows and Grein's Tiny Theatre (a hall: its rain stays outside, running down
// its windows). Each is built from the game's toy pieces (toys-danube-kit.js) and one landmark of its own. Merged
// into toys-places.js.
import {
  T, Solid, mix, PI, TAU, chip, BARK, WOOD, DARKWOOD, IRON, MOSS, fir, oak, lanternPost, danube, firAt, orb, crown, pane, lampLite, parkTree, toyGroup, keepTint, balustrade, urn, figure,
  GOLD, LIT, OFF, WHITE, dot, pebble, tower, crenels, wall, onion, gable, rainOnPanes, onTiles,
} from "./toys-danube-kit.js";

const YEL = "#e8bc52", YEL2 = "#d4a640", CREAM = "#f2e8d0", ROCK = ["#5c6070", "#6a6e80", "#4e5262", "#767a8c"];
// a baroque street lamp: a fluted post, a lantern with a little gilt crown
export const baroqueLamp = (s, x, z, post = "#2c3048") => {
  s.lathe(post, [[0.001, 0], [0.17, 0], [0.13, 0.12], [0.07, 0.38], [0.001, 0.4]], { p: [x, 0, z], seg: 8 });
  s.cyl(post, [x, 0.36, z], [x, 1.95, z], 0.05, 0.035, { seg: 8 }); s.box(post, x, 1.96, z, 0.3, 0.04, 0.3);
  s.add(new T.CylinderGeometry(0.19, 0.12, 0.36, 6, 1), "#fff0c0", { p: [x, 2.16, z], glow: true });
  s.add(new T.ConeGeometry(0.22, 0.2, 6), post, { p: [x, 2.44, z] }); dot(s, GOLD, x, 2.56, z, 0.05);
};
// a long baroque front: two floors of windows under a hipped roof, pilasters between them
export function front(s, q, x0, x1, z, h, col, o = {}) {
  s.box(col, (x0 + x1) / 2, h / 2, z - 0.7, x1 - x0, h, 1.4);
  s.add(new T.CylinderGeometry(0.62, Math.SQRT1_2, 1, 4, 1), o.roof || "#5a4a5a", { p: [(x0 + x1) / 2, h + 0.32, z - 0.7], s: [x1 - x0 + 0.3, 0.64, 1.8], r: [0, PI / 4, 0] });
  s.box(mix(col, "#ffffff", 0.3), (x0 + x1) / 2, h - 0.04, z + 0.03, x1 - x0 + 0.06, 0.1, 0.1); s.box(mix(col, "#2a1a10", 0.25), (x0 + x1) / 2, 0.12, z + 0.03, x1 - x0 + 0.06, 0.24, 0.1);
  for (let x = x0 + 0.42; x < x1 - 0.2; x += 0.64) {
    s.box(mix(col, "#ffffff", 0.35), x - 0.32, h / 2, z + 0.02, 0.08, h - 0.2, 0.06);
    for (let y = 0.7; y < h - 0.4; y += o.floor || 0.95) pane(s, x, y, z + 0.02, 0.26, 0.46, q() < (o.lit ?? 0.5), { frame: WHITE });
  }
}

export const PLACES_D3 = {
  /* ------------------------------------------------------------ 111: Melk Abbey */
  // the abbey on its rock over the river, yellow and as long as a ship: two floors of windows end to end, the
  // church in the middle with its twin towers and their copper caps, its dome behind them, every window lit
  melk: {
    fog: "#1e2640", ground: "#8a8478", sky: [[0, "#050818"], [0.45, "#121a3a"], [0.8, "#2c3a66"], [1, "#5c6894"]], halo: "#ffe2a0", ledge: ["#a89c84", "#bcb098", "#e8e0cc"], city: false, near: "#3a3a5a",
    lamp(s, x, z) { baroqueLamp(s, x, z); },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -20, z1: -32, W: ["#16283e", "#2a4462", "#44607e"], hills: [[4, -34, 10, 3.2, "#1a2a3a"], [20, -35, 12, 4.0, "#18263a"]], lights: 7 });
      // the rock under it, a bastion wall along its foot
      s.ball("#2e3242", 13.4, -0.4, -11.4, [14, 1.6, 3.2]);
      wall(s, q, -0.2, L + 0.2, 0, 0.8, -7.6, 0.4, "#a89c84", { crenels: false });
      // the two long wings, yellow, their windows lit, set back for the church in the middle
      const Z = -9.0, H = 2.5, CX = 13.4;
      front(s, q, 0.0, CX - 2.6, Z, H, YEL, { lit: 0.7 }); front(s, q, CX + 2.6, L, Z, H, YEL, { lit: 0.7 });
      // the church's front: the twin towers, the gable between them, a great arched window, and the dome behind
      const FZ = -8.6, W = 4.4;
      s.box(YEL, CX, 1.6, FZ - 0.8, W, 3.2, 1.6);
      for (const d of [-1, 1]) {
        const tx = CX + d * 1.7;
        s.box(YEL2, tx, 2.1, FZ - 0.6, 1.0, 4.2, 1.2);
        for (const e of [-0.42, 0.42]) s.box(CREAM, tx + e, 2.1, FZ + 0.02, 0.1, 4.0, 0.06);
        s.box(CREAM, tx, 4.24, FZ - 0.6, 1.1, 0.12, 1.3);
        s.cyl("#f6f2e6", [tx, 3.6, FZ + 0.01], [tx, 3.6, FZ + 0.05], 0.22, 0.22, { seg: 16 }); s.ring(GOLD, tx, 3.6, FZ + 0.05, 0.23, 0.025);
        s.box("#2a2a3a", tx, 3.65, FZ + 0.07, 0.025, 0.14, 0.02); s.box("#2a2a3a", tx + 0.05, 3.6, FZ + 0.07, 0.12, 0.025, 0.02);
        pane(s, tx, 2.5, FZ + 0.02, 0.24, 0.5, true, { frame: CREAM }); pane(s, tx, 1.3, FZ + 0.02, 0.24, 0.5, true, { frame: CREAM });
        onion(s, tx, 4.3, FZ - 0.6, 0.42, "#4a8a78", { tip: GOLD });
      }
      gable(s, CX, 3.2, FZ - 0.1, 2.6, 0.9, YEL); s.box(CREAM, CX, 3.22, FZ + 0.04, 2.5, 0.08, 0.06);
      s.box(LIT[0], CX, 2.0, FZ + 0.02, 0.9, 1.5, 0.03, { glow: true }); s.add(new T.CircleGeometry(0.45, 14, 0, PI), LIT[0], { p: [CX, 2.75, FZ + 0.02], glow: true });
      s.box(CREAM, CX, 2.0, FZ + 0.05, 0.04, 1.6, 0.03); s.box(CREAM, CX, 2.2, FZ + 0.05, 0.9, 0.04, 0.03);
      s.box("#3a2a20", CX, 0.55, FZ + 0.02, 0.6, 1.0, 0.04); s.box(LIT[1], CX, 0.55, FZ + 0.03, 0.5, 0.9, 0.03, { glow: true });
      dot(s, GOLD, CX, 3.75, FZ + 0.06, 0.14);
      s.cyl(YEL2, [CX, 3.0, -11.0], [CX, 3.9, -11.0], 1.1, 1.1, { seg: 16 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; if (Math.sin(a) < -0.2) continue; s.box(LIT[1], CX + Math.cos(a) * 1.08, 3.45, -11.0 + Math.sin(a) * 1.08, 0.18, 0.4, 0.04, { r: [0, -a + PI / 2, 0], glow: true }); }
      onion(s, CX, 3.9, -11.0, 1.0, "#4a8a78", { tip: GOLD });
      // the forecourt before it: snow-white urns on the bastion's wall, a lamp post at either end
      for (let x = 1.0; x < L; x += 2.4) { if (Math.abs(x - CX) < 2.6) continue; s.lathe(WHITE, [[0.001, 0], [0.1, 0], [0.06, 0.06], [0.14, 0.2], [0.09, 0.32], [0.12, 0.36], [0.001, 0.38]], { p: [x, 0.8, -7.5], seg: 8 }); }
      for (let k = 0; k < 24; k++) pl.box(["#8a8478", "#a8a294"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.01, 0.12, { r: [0, q() * 3, 0] });
    },
    // the bastion's terraces: pale stone, a white balustrade on the upper ones
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, block, slab, C } = B;
      block(a, b, y0, y - 0.08); slab(a - 0.06, b + 0.06, y, C[2], 0.12);
      if (l.h === 2) balustrade(s, a, b, y, zb + 0.12, "#f2eee4", 0.3, 0.18);
    },
  },

  /* ------------------------------------------------------------ 112: Melk's River Terrace */
  // a terrace high over the river at the end of the abbey's garden: a stone balustrade with urns on it, a little
  // painted pavilion at its corner, a telescope for the view, potted orange trees, and the whole valley below, its
  // river winding off between the hills, the villages' lights all along it
  melkterrace: {
    fog: "#1a2440", ground: "#9a9080", sky: [[0, "#040818"], [0.45, "#101c40"], [0.8, "#2a3e70"], [1, "#6070a0"]], halo: "#ffe0a0", ledge: ["#b0a48c", "#c4b8a0", "#ece4d2"], city: false, near: "#2c3a4a",
    lamp(s, x, z) { baroqueLamp(s, x, z, "#3a3a52"); },
    build(s, pl, q, { L, under }) {
      // the valley far below: its slopes falling away, the river along its floor, hills and lights beyond
      s.box("#1c2838", L / 2, -1.6, -10.2, L + 0.4, 0.1, 6.0, { r: [-0.5, 0, 0] });
      danube(s, q, L, { z0: -15, z1: -36, W: ["#16294e", "#2a4c80", "#466ea4"], hills: [[2, -38, 10, 4.6, "#18283a"], [14, -40, 12, 5.6, "#16243a"], [26, -37, 10, 4.2, "#1a2a3c"], [8, -24, 7, 2.2, "#1c2c3a"], [21, -25, 8, 2.6, "#1a2a38"]], lights: 18 });
      for (let i = 0; i < 14; i++) { const x = q() * L, z = -16 - q() * 12; s.box(LIT[i % 3], x, 0.12, z, 0.1, 0.12, 0.04, { glow: true }); }
      // the terrace's edge: a balustrade the whole way along, urns on its posts
      const BZ = -6.8;
      s.box("#8a8070", L / 2, 0.2, BZ, L + 0.04, 0.4, 0.5);
      balustrade(s, -0.2, L + 0.2, 0.4, BZ, "#e8e0cc", 0.42, 0.2);
      for (let x = 0.6; x < L; x += 2.6) { s.box("#e8e0cc", x, 0.62, BZ, 0.3, 0.5, 0.3); s.lathe(WHITE, [[0.001, 0], [0.1, 0], [0.06, 0.06], [0.15, 0.2], [0.1, 0.34], [0.13, 0.38], [0.001, 0.4]], { p: [x, 0.88, BZ], seg: 8 }); }
      // the pavilion at the corner: eight-sided, painted rose and cream, a copper roof and a gilt tip
      const PX = 12.6, PZ = -8.2, R = 1.25;
      s.cyl("#8a8070", [PX, 0, PZ], [PX, 0.3, PZ], R + 0.2, R + 0.25, { seg: 8 });
      s.cyl("#e8b0a0", [PX, 0.3, PZ], [PX, 2.3, PZ], R, R, { seg: 8 });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + PI / 8; s.box(CREAM, PX + Math.cos(a) * R, 1.3, PZ + Math.sin(a) * R, 0.14, 2.0, 0.14); if (Math.sin(a + PI / 8) > -0.3) { const b = a + PI / 8; s.box(LIT[i % 3], PX + Math.cos(b) * R * 0.97, 1.3, PZ + Math.sin(b) * R * 0.97, 0.5, 1.1, 0.04, { r: [0, -b + PI / 2, 0], glow: true }); } }
      s.cyl(CREAM, [PX, 2.3, PZ], [PX, 2.45, PZ], R + 0.12, R + 0.12, { seg: 8 });
      s.lathe("#4a8a78", [[R + 0.1, 0], [R * 0.9, 0.3], [R * 0.5, 0.75], [0.2, 1.05], [0.001, 1.15]], { p: [PX, 2.45, PZ], seg: 8 });
      dot(s, GOLD, PX, 3.66, PZ, 0.1); s.cone(GOLD, [PX, 3.7, PZ], [PX, 4.0, PZ], 0.05, { seg: 6 });
      // the telescope on its legs, pointed down the valley
      const TX = 9.2, TZ = -6.3;
      for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; s.cyl("#6a4a30", [TX + Math.cos(a) * 0.3, 0, TZ + Math.sin(a) * 0.3], [TX, 1.1, TZ], 0.025, 0.02, { seg: 4 }); }
      s.cyl(GOLD, [TX - 0.4, 1.1, TZ + 0.15], [TX + 0.5, 1.32, TZ - 0.25], 0.07, 0.1, { seg: 10 }); s.ring("#8a6a2a", TX + 0.5, 1.32, TZ - 0.25, 0.1, 0.02, { r: [0, PI / 2 - 0.4, -0.25] });
      // orange trees in tubs, cones of clipped yew between them
      for (const x of [2.4, 7.2, 17.8, 23.0]) { s.box("#2f5a3a", x, 0.25, -6.0, 0.5, 0.5, 0.5); for (const d of [-0.22, 0.22]) s.box("#e8e0cc", x + d, 0.25, -5.74, 0.04, 0.5, 0.02); s.cyl(BARK, [x, 0.5, -6.0], [x, 1.1, -6.0], 0.05, 0.04, { seg: 5 }); crown(s, "#2f6a3a", x, 1.35, -6.0, [0.4, 0.36, 0.36]); for (let i = 0; i < 6; i++) dot(s, "#f29a3a", x + Math.cos(i) * 0.32, 1.3 + Math.sin(i * 2) * 0.2, -5.7, 0.06); }
      for (const x of [4.8, 15.6, 20.4]) { s.cone("#1d4a34", [x, 0, -6.2], [x, 1.7, -6.2], 0.36, { seg: 9 }); }
      for (let k = 0; k < 24; k++) pl.box(["#b0a890", "#8a8270"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.16, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the garden's steps: pale stone with a coping, a balustrade on the upper ones and a pot of geraniums
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, block, slab, C } = B;
      block(a, b, y0, y - 0.08); slab(a - 0.06, b + 0.06, y, C[2], 0.12);
      if (l.h === 2) balustrade(s, a, b, y, zb + 0.12, "#ece4d2", 0.3, 0.18);
      else for (let x = a + 0.5; x < b - 0.3; x += 1.6) { s.cyl("#b0584a", [x, y, zb + 0.2], [x, y + 0.16, zb + 0.2], 0.08, 0.11, { seg: 8 }); for (let i = 0; i < 4; i++) dot(s, i % 2 ? "#e8415a" : "#3f8a4a", x + Math.cos(i * 1.6) * 0.07, y + 0.22, zb + 0.2 + Math.sin(i * 1.6) * 0.07, 0.06); }
    },
  },

  /* ------------------------------------------------------------ 113: The White Prow Castle */
  // a white castle on a rock that runs out into the river like the prow of a ship: the rock narrowing to a point at
  // the water, the castle's white walls and windows on it, its tall tower with a red roof, steps down to a jetty
  prow: {
    fog: "#18203a", ground: "#7c7a74", sky: [[0, "#030614"], [0.45, "#0c1430"], [0.8, "#22305a"], [1, "#4a5884"]], halo: "#ffdca0", ledge: ["#6a6c7c", "#7c7e8e", "#a8aab4"], city: false, near: "#2a3040",
    lamp(s, x, z) { lampLite(s, x, z, 1.9, "#2a2c3c"); },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -6.6, z1: -26, W: ["#14244a", "#284880", "#4468a0"], hills: [[3, -29, 9, 3.0, "#18283a"], [15, -31, 11, 4.0, "#16243a"], [26, -28, 8, 2.6, "#1a2a3c"]], lights: 9 });
      // the river's bank along the road: a low wall of rough stones
      s.box("#4c4e5c", L / 2, 0.2, -6.25, L + 0.04, 0.4, 0.36);
      // the rock: a prow of tumbled stone, its point toward us at the water, widening and rising behind
      const PX = 13.4, tip = -7.4;
      for (let r = 0; r < 14; r++) { const z = tip - r * 0.42, w = 0.4 + r * 0.32, h = 0.3 + Math.min(r, 8) * 0.22; for (let x = PX - w; x <= PX + w; x += 0.4) pebble(s, q, q() < 0.12 ? MOSS : ROCK[Math.floor(q() * 4)], x + (q() - 0.5) * 0.2, h * (1 - Math.abs(x - PX) / (w + 0.6)) + q() * 0.2, z, 0.34 + q() * 0.14); }
      s.ball("#343846", PX, 0, -11.6, [4.2, 2.2, 3.0]);
      // the castle on the rock: white walls, two rows of windows, a hipped roof; the tower at the prow's end
      const Y = 2.0, CZ = -11.0;
      s.box(WHITE, PX + 0.6, Y + 0.8, CZ, 4.0, 1.6, 2.0); s.add(new T.CylinderGeometry(0.62, Math.SQRT1_2, 1, 4, 1), "#8a3a30", { p: [PX + 0.6, Y + 2.0, CZ], s: [4.3, 0.8, 2.3], r: [0, PI / 4, 0] });
      for (let x = PX - 1.1; x < PX + 2.4; x += 0.5) for (const y of [Y + 0.5, Y + 1.15]) pane(s, x, y, CZ + 1.01, 0.18, 0.28, q() < 0.55, { frame: "#e0dccc" });
      const TX = PX - 1.5, TZ = -9.6;
      s.box(WHITE, TX, Y + 1.4, TZ, 1.1, 2.8, 1.1); s.box("#e0dccc", TX, Y + 2.84, TZ, 1.2, 0.1, 1.2);
      for (const y of [Y + 0.8, Y + 1.6, Y + 2.3]) pane(s, TX, y, TZ + 0.56, 0.2, 0.32, true, { frame: "#e0dccc" });
      s.add(new T.ConeGeometry(0.85, 1.3, 4), "#8a3a30", { p: [TX, Y + 3.5, TZ], r: [0, PI / 4, 0] });
      s.cyl(IRON, [TX, Y + 4.1, TZ], [TX, Y + 4.6, TZ], 0.015, 0.015, { seg: 4 }); s.box("#c0303a", TX + 0.18, Y + 4.48, TZ, 0.34, 0.2, 0.01); s.box(WHITE, TX + 0.18, Y + 4.48, TZ + 0.006, 0.34, 0.07, 0.01);
      // a little chapel on the rock's shoulder, its bell turret
      s.box("#e8e4d8", PX + 3.0, Y + 0.5, CZ + 0.6, 1.1, 1.0, 0.9); s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#8a3a30", { p: [PX + 3.0, Y + 1.25, CZ + 0.6], s: [1.3, 0.5, 1.1], r: [0, PI / 4, 0] });
      s.box("#e8e4d8", PX + 3.3, Y + 1.6, CZ + 0.6, 0.24, 0.4, 0.24); s.cone("#8a3a30", [PX + 3.3, Y + 1.8, CZ + 0.6], [PX + 3.3, Y + 2.2, CZ + 0.6], 0.2, { seg: 4 });
      // steps down the rock to a jetty, a lantern at the bottom, a boat tied up
      for (let k = 0; k < 6; k++) s.box(k % 2 ? "#8e889c" : "#7c7488", PX + 1.0 + k * 0.24, 1.3 - k * 0.22, -8.1 + k * 0.14, 0.26, 0.08, 0.5);
      s.box("#8a6a48", PX + 2.6, 0.32, -7.4, 1.4, 0.06, 0.6); for (const d of [-0.6, 0.6]) s.cyl(DARKWOOD, [PX + 2.6 + d, 0, -7.4], [PX + 2.6 + d, 0.5, -7.4], 0.04, 0.04, { seg: 5 });
      s.box(LIT[2], PX + 3.2, 0.7, -7.3, 0.12, 0.16, 0.12, { glow: true });
      s.lathe("#7a4a3a", [[0.001, -0.18], [0.36, -0.12], [0.44, 0.08], [0.4, 0.12], [0.001, 0.0]], { p: [PX + 4.4, 0.1, -8.0], s: [2.0, 1, 0.8], seg: 16 });
      // on this bank: willows and a pair of firs, stones fallen to the road
      for (const [x, h] of [[3.6, 2.4], [22.8, 2.2]]) parkTree(s, q, x, -7.0, h, "#2a5a44");
      for (const [x, z, r] of [[9.2, -5.6, 0.28], [17.4, -5.6, 0.26], [1.4, -5.7, 0.24]]) pebble(s, q, ROCK[Math.floor(q() * 4)], x, r * 0.5, z, r);
      for (let k = 0; k < 24; k++) pl.box(["#6a6870", "#8a8890"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.18, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // shelves of the rock, the castle's outworks on the upper ones: white walls with a dark coping
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, block, slab, C } = B;
      if (l.h === 1) { block(a, b, y0, y - 0.06); slab(a - 0.04, b + 0.04, y, C[2], 0.1); for (let x = a + 0.2; x < b; x += 0.5) pebble(s, q, ROCK[Math.floor(q() * 4)], x, y * 0.3, zf + 0.04, 0.18); }
      else { s.box("#e8e4d8", (a + b) / 2, (y0 + y) / 2, (zf + zb) / 2 - 0.05, b - a, y - y0, zf - zb - 0.1); slab(a - 0.04, b + 0.04, y, "#5a5c6c", 0.1); crenels(s, a, b, y, zb + 0.12, "#e8e4d8", 0.36); }
    },
  },

  /* ------------------------------------------------------------ 114: The Whirlpool Narrows */
  // the river squeezed between rocks, and in the middle of it the old whirlpool turning; on a rock over it a little
  // bell in its turret, which the boatmen rang for luck as they went through
  narrows: {
    fog: "#182838", ground: "#6e7068", sky: [[0, "#030812"], [0.45, "#0c1a2c"], [0.8, "#22384e"], [1, "#4a6074"]], halo: "#ffdca0", ledge: ["#4e3e34", "#6a5444", "#9a8466"], city: false, near: "#2a3a3a",
    lamp(s, x, z) { lanternPost(s, x, z, 2.0); },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -6.6, z1: -24, W: ["#12283e", "#24486a", "#3e6888"], hills: [[3, -27, 9, 3.6, "#162630"], [14, -28, 10, 4.6, "#14222c"], [25, -26, 8, 3.2, "#182830"]], lights: 5 });
      s.box("#4c4e54", L / 2, 0.18, -6.3, L + 0.04, 0.36, 0.36);
      // the rocks of the narrows, out in the water, foam round their feet
      for (const [x, z, r] of [[4.4, -9.4, 0.7], [7.0, -12.6, 0.9], [18.6, -10.4, 0.8], [21.8, -13.4, 1.0], [16.0, -15.4, 0.7], [9.4, -16.8, 0.8], [2.2, -14.0, 0.6], [25.0, -9.0, 0.6]]) {
        pebble(s, q, ROCK[Math.floor(q() * 4)], x, r * 0.4, z, r); pebble(s, q, ROCK[Math.floor(q() * 4)], x + r * 0.6, r * 0.2, z + 0.2, r * 0.6);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.box("#dfe9ff", x + Math.cos(a) * r * 1.1, 0.05, z + Math.sin(a) * r * 0.8, 0.3, 0.01, 0.06, { r: [0, -a, 0], glow: true }); }
      }
      // the rock with the bell on it, steps cut up its side, the bell's turret: four posts, a little roof, a cross
      const BX = 16.2, BZ = -8.4;
      pebble(s, q, "#5c6070", BX, 0.6, BZ, 1.2); pebble(s, q, "#4e5262", BX - 0.7, 0.3, BZ + 0.4, 0.8); pebble(s, q, "#6a6e80", BX + 0.6, 0.9, BZ - 0.3, 0.9);
      for (let k = 0; k < 5; k++) s.box("#7c7488", BX - 1.2 + k * 0.2, 0.2 + k * 0.24, BZ + 0.7 - k * 0.1, 0.24, 0.07, 0.4);
      const Y = 1.65;
      s.box("#8a8478", BX, Y, BZ, 0.9, 0.16, 0.9);
      for (const [dx, dz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) s.cyl(DARKWOOD, [BX + dx, Y, BZ + dz], [BX + dx, Y + 1.1, BZ + dz], 0.045, 0.045, { seg: 6 });
      s.add(new T.ConeGeometry(0.72, 0.6, 4), "#5a3a30", { p: [BX, Y + 1.4, BZ], r: [0, PI / 4, 0] });
      s.box(GOLD, BX, Y + 1.85, BZ, 0.03, 0.3, 0.03); s.box(GOLD, BX, Y + 1.9, BZ, 0.16, 0.03, 0.03);
      s.box(LIT[2], BX + 0.4, Y + 0.25, BZ + 0.4, 0.1, 0.14, 0.1, { glow: true });
      // the rope from the bell down to the water's edge, a boatman's ring on it
      s.tube("#c8b48a", [[BX, Y + 0.6, BZ], [BX - 0.6, Y - 0.2, BZ + 0.6], [BX - 1.3, 0.4, BZ + 1.2]], 0.015, { seg: 10 });
      s.ring(IRON, BX - 1.3, 0.36, BZ + 1.2, 0.07, 0.015);
      // a wayside shrine on this bank, a painted board of the old boatmen and their boat
      s.box("#e8e4d8", 9.4, 0.7, -6.8, 0.6, 1.4, 0.5); s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#5a3a30", { p: [9.4, 1.6, -6.8], s: [0.8, 0.4, 0.7], r: [0, PI / 4, 0] });
      s.box("#3a4a8a", 9.4, 0.9, -6.54, 0.36, 0.5, 0.02); s.box(LIT[0], 9.4, 0.9, -6.53, 0.12, 0.16, 0.02, { glow: true });
      s.box("#e8dcc0", 11.2, 1.0, -6.6, 0.9, 0.6, 0.04); s.box("#3a5a8a", 11.2, 0.92, -6.58, 0.8, 0.2, 0.01); s.box("#7a4a2a", 11.2, 1.02, -6.57, 0.5, 0.08, 0.01);
      for (const d of [-0.4, 0.4]) s.cyl(DARKWOOD, [11.2 + d, 0, -6.62], [11.2 + d, 1.3, -6.62], 0.03, 0.03, { seg: 5 });
      for (let x = 0.3; x < L; x += 0.5 + q() * 0.4) { if (under(x, -0.4)) continue; for (let k = 0; k < 3; k++) s.cone(["#3f6a3e", "#4a7a44"][k % 2], [x + k * 0.05, 0, -5.9], [x + k * 0.07, 0.2 + q() * 0.14, -5.95], 0.03, { seg: 4 }); }
      for (let k = 0; k < 24; k++) pl.box(["#6a6c64", "#8a8a80"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the towpath's piers: tarred posts, planks, a rail
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, C } = B, n = Math.max(2, Math.round((b - a) / 1.1)), st = (b - a - 0.2) / n;
      for (let i = 0; i <= n; i++) { const x = a + 0.1 + st * i; for (const z of [zb + 0.1, zf - 0.1]) s.cyl(C[0], [x, y0, z], [x, y - 0.1, z], 0.07, 0.07, { seg: 8 }); }
      s.box(C[1], (a + b) / 2, y - 0.12, (zf + zb) / 2, b - a, 0.1, zd);
      for (let x = a; x < b - 0.01; x += 0.24) s.box(q() < 0.5 ? C[2] : mix(C[2], "#3a2a22", 0.2), x + 0.12, y - 0.035, (zf + zb) / 2, 0.22, 0.07, zd + 0.06);
      s.box("#6a5444", (a + b) / 2, y + 0.38, zb + 0.06, b - a, 0.05, 0.05); for (let x = a + 0.12; x < b; x += 0.6) s.cyl("#6a5444", [x, y, zb + 0.06], [x, y + 0.38, zb + 0.06], 0.025, 0.025, { seg: 4 });
    },
    // the whirlpool turning, a drifting barrel going round in it, and the bell swinging now and then
    live(group) {
      const ring = (R, n, col) => { const m = new Solid(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; m.box(col, Math.cos(a) * R, 0, Math.sin(a) * R, 0.36, 0.02, 0.07, { r: [0, -a + PI / 2, 0], glow: true }); } return toyGroup(m, "#dfe9ff"); };
      const pools = [0, 1, 2].map(() => { const g = new T.Group(); const rs = [ring(0.5, 6, "#ffffff"), ring(1.0, 10, "#dfe9ff"), ring(1.6, 14, "#b8cff0"), ring(2.2, 18, "#8fb0e0")]; rs.forEach((r) => g.add(r)); const b = new Solid(); b.cyl("#7a4c2c", [0, 0, 0], [0, 0.4, 0], 0.16, 0.16, { seg: 10 }); b.ring("#3a4078", 0, 0.1, 0, 0.165, 0.02, { r: [PI / 2, 0, 0] }); const barrel = toyGroup(b, "#9a9cc4"); g.add(barrel); group.add(g); return { g, rs, barrel }; });
      const bm = new Solid(); bm.lathe(GOLD, [[0.001, 0], [0.16, 0], [0.13, 0.08], [0.09, 0.26], [0.001, 0.3]], { seg: 12 }); bm.ball(IRON, 0, -0.02, 0, 0.04);
      const bells = [0, 1, 2].map(() => { const b = toyGroup(bm, "#c8b060"); group.add(b); return b; });
      return (f, cx, LEN) => {
        pools.forEach(({ g, rs, barrel }, j) => {
          g.position.set((Math.floor(cx / LEN) + j - 1) * LEN + 11.6, 0.05, -10.0); g.scale.set(1, 1, 0.62);
          rs.forEach((r, i) => { r.rotation.y = f.t * (1.6 - i * 0.3); });
          const a = f.t * 0.9, R = 1.2 + Math.sin(f.t * 0.3) * 0.5; barrel.position.set(Math.cos(a) * R, 0.05 + Math.sin(f.t * 3) * 0.04, Math.sin(a) * R); barrel.rotation.set(PI / 2, 0, a);
        });
        bells.forEach((b, j) => { keepTint(b, f); b.position.set((Math.floor(cx / LEN) + j - 1) * LEN + 16.2, 1.65 + 0.72, -8.4); const sw = Math.max(0, Math.sin(f.t * 0.5)) ** 4; b.rotation.z = Math.sin(f.t * 6) * 0.5 * sw; });
      };
    },
  },

  /* ------------------------------------------------------------ 115: Grein's Tiny Theatre */
  // the tiniest of old town theatres, up in the town hall: a painted proscenium, a red curtain half drawn on a
  // painted wood, the boxes either side, and its rows of old seats, each with its own little lock and the key in
  // it (who had a seat kept it locked). The rain runs down its windows; nothing falls in the room
  greintheatre: {
    fog: "#24182a", ground: "#7a4a3e", sky: [[0, "#140a14"], [0.5, "#20121e"], [1, "#2e1a2a"]], halo: "#ffdca0", inside: true, dry: true, hung: true, ledge: ["#6a2a34", "#8a3a44", "#e0b850"],
    build(s, pl, q, { L, under }) {
      // the walls: deep red below, cream above, a gilt moulding between, the ceiling's painted sky
      const Z = -7.6;
      s.box("#5a1e28", L / 2, 1.3, Z, L + 0.4, 2.6, 0.3); s.box("#e8dcc0", L / 2, 4.4, Z, L + 0.4, 3.6, 0.3); s.box(GOLD, L / 2, 2.62, Z + 0.16, L + 0.4, 0.08, 0.06);
      s.box("#2a2a5a", L / 2, 6.2, Z + 1.6, L + 0.4, 0.1, 4.0);
      // the windows high in the wall, rain on their glass (live)
      for (const wx of [2.6, 5.4, 19.6, 22.6]) { s.box("#c8b890", wx, 3.9, Z + 0.16, 0.9, 1.8, 0.05); s.box("#1a2244", wx, 3.9, Z + 0.18, 0.74, 1.64, 0.04); s.box("#c8b890", wx, 3.9, Z + 0.21, 0.04, 1.64, 0.03); s.box("#c8b890", wx, 4.2, Z + 0.21, 0.74, 0.04, 0.03); s.add(new T.CircleGeometry(0.37, 12, 0, PI), "#1a2244", { p: [wx, 4.72, Z + 0.18] }); }
      // the stage: its floor, the gilt proscenium with a lyre at the top, the red curtain looped back, the scene
      const SX = 12.2, SW = 6.2, SY = 1.0, SH = 3.0, SZ = Z + 0.2;
      s.box("#6a4a30", SX, SY / 2, SZ + 0.5, SW + 0.4, SY, 1.2); s.box("#8a6440", SX, SY + 0.02, SZ + 0.5, SW + 0.4, 0.04, 1.2);
      for (let i = 0; i < 9; i++) { s.box("#ffe8a0", SX - SW / 2 + 0.4 + i * 0.68, SY + 0.07, SZ + 1.08, 0.1, 0.06, 0.06, { glow: true }); }
      s.box("#3a5a3a", SX, SY + SH / 2, SZ - 0.05, SW, SH, 0.04);
      for (let i = 0; i < 7; i++) { const x = SX - SW / 2 + 0.5 + i * 0.86; s.cyl("#4a3024", [x, SY, SZ - 0.02], [x, SY + 1.6 + (i % 3) * 0.3, SZ - 0.02], 0.08, 0.06, { seg: 6 }); crown(s, ["#2f6a3a", "#3a7a40", "#28603a"][i % 3], x, SY + 1.9 + (i % 3) * 0.3, SZ, [0.5, 0.45, 0.1]); }
      dot(s, "#fff0c0", SX + 1.6, SY + 2.6, SZ, 0.18, { glow: true });
      for (const d of [-1, 1]) { s.box("#a8202e", SX + d * (SW / 2 - 0.7), SY + SH / 2, SZ + 0.2, 1.4, SH, 0.08); s.tube("#a8202e", [[SX + d * (SW / 2 - 1.4), SY + SH, SZ + 0.24], [SX + d * (SW / 2 - 0.9), SY + SH * 0.5, SZ + 0.26], [SX + d * (SW / 2 - 0.3), SY + 0.8, SZ + 0.24]], 0.12, { seg: 10 }); s.ring(GOLD, SX + d * (SW / 2 - 0.5), SY + 1.0, SZ + 0.3, 0.12, 0.03); }
      s.box("#a8202e", SX, SY + SH - 0.2, SZ + 0.22, SW, 0.4, 0.08); for (let i = 0; i < 12; i++) s.box(GOLD, SX - SW / 2 + 0.25 + i * 0.52, SY + SH - 0.42, SZ + 0.27, 0.08, 0.12, 0.02);
      for (const d of [-1, 1]) { s.box(GOLD, SX + d * (SW / 2 + 0.15), SY + SH / 2, SZ + 0.3, 0.3, SH + 0.4, 0.14); s.box("#c89a3a", SX + d * (SW / 2 + 0.15), SY + SH / 2, SZ + 0.38, 0.14, SH, 0.04); }
      s.box(GOLD, SX, SY + SH + 0.2, SZ + 0.3, SW + 0.6, 0.4, 0.14);
      s.add(new T.TorusGeometry(0.3, 0.05, 6, 16, PI), GOLD, { p: [SX, SY + SH + 0.5, SZ + 0.38], r: [0, 0, PI] }); for (let i = -2; i <= 2; i++) s.box(GOLD, SX + i * 0.1, SY + SH + 0.52, SZ + 0.38, 0.015, 0.4, 0.015);
      // the rows of seats in the gaps before the boxes: red plush, wooden backs, a brass lock on each, a key in it
      const seat = (x, z) => {
        s.box("#5a2a20", x, 0.22, z, 0.42, 0.44, 0.4); s.box("#b8283a", x, 0.46, z + 0.02, 0.4, 0.08, 0.38); s.box("#6a3424", x, 0.72, z - 0.18, 0.42, 0.56, 0.06); s.box("#b8283a", x, 0.72, z - 0.14, 0.34, 0.46, 0.03);
        s.box(GOLD, x, 0.98, z - 0.15, 0.1, 0.1, 0.04); s.cyl(GOLD, [x, 0.98, z - 0.12], [x + 0.12, 0.98, z - 0.1], 0.012, 0.012, { seg: 4 }); s.ring(GOLD, x + 0.16, 0.98, z - 0.1, 0.04, 0.012);
      };
      for (const [x0, x1] of [[7.5, 11.2], [15.6, 18.4]]) for (const z of [-5.7, -6.4, -7.0]) for (let x = x0; x < x1; x += 0.5) seat(x, z);
      // a small chandelier over the stalls, a big brass key on a board by the door: the key to it all
      s.cyl(IRON, [SX, 6.2, -5.6], [SX, 5.0, -5.6], 0.012, 0.012, { seg: 4 }); s.ring(GOLD, SX, 4.9, -5.6, 0.4, 0.03, { r: [PI / 2, 0, 0] });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.cyl("#fff6e0", [SX + Math.cos(a) * 0.4, 4.92, -5.6 + Math.sin(a) * 0.4], [SX + Math.cos(a) * 0.4, 5.08, -5.6 + Math.sin(a) * 0.4], 0.02, 0.02, { seg: 4 }); dot(s, "#ffe8a0", SX + Math.cos(a) * 0.4, 5.12, -5.6 + Math.sin(a) * 0.4, 0.04, { glow: true }); }
      s.box("#6a3424", 20.6, 1.4, Z + 0.2, 0.9, 0.6, 0.04); s.cyl(GOLD, [20.3, 1.4, Z + 0.25], [20.8, 1.4, Z + 0.25], 0.03, 0.03, { seg: 6 }); s.ring(GOLD, 20.92, 1.4, Z + 0.25, 0.1, 0.025); s.box(GOLD, 20.28, 1.34, Z + 0.25, 0.06, 0.1, 0.03);
      for (let k = 0; k < 20; k++) pl.box(["#8a3a3a", "#6a2a2a"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.3, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the boxes: red plush fronts with a gilt rail, little gilt pillars, a lamp in each
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab, C } = B;
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, mid, b - a, y - y0, zd - 0.1);
      slab(a - 0.04, b + 0.04, y, "#6a3a2a", 0.08);
      s.box(C[1], (a + b) / 2, y + 0.2, zf - 0.04, b - a, 0.4, 0.06); s.box(GOLD, (a + b) / 2, y + 0.42, zf - 0.04, b - a + 0.04, 0.05, 0.1);
      for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / Math.max(2, Math.round((b - a) / 1.3))) s.cyl(GOLD, [x, y0, zf - 0.08], [x, y, zf - 0.08], 0.04, 0.04, { seg: 6 });
      if (l.h === 1 && b - a > 4) for (let x = a + 0.8; x < b - 0.6; x += 1.4) s.box(LIT[0], x, y + 0.6, zb + 0.1, 0.1, 0.14, 0.08, { glow: true });
    },
    // the rain outside, on the windows' glass
    live(group) { return rainOnPanes(group, [[2.6, 3.0, 4.9], [5.4, 3.0, 4.9], [19.6, 3.0, 4.9], [22.6, 3.0, 4.9]], -7.33, 6); },
  },
};

export const GROUND_D3 = {
  // pale flagstones before the abbey
  melk: (x, N, q) => {
    x.fillStyle = "#5a5650"; x.fillRect(0, 0, N, N);
    const n = 6, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = mix("#b4ac9c", "#8a8476", q()); x.fillRect(i * w + 3 + ((j % 2) * w) / 2, j * w + 3, w - 6, w - 6); x.fillRect(i * w + 3 - w / 2 + ((j % 2) * w) / 2, j * w + 3, w - 6, w - 6); }
  },
  // raked gravel of the abbey garden
  melkterrace: (x, N, q) => {
    x.fillStyle = "#7a7264"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 2600; i++) { x.fillStyle = mix("#c4b8a0", "#8a8270", q()); x.beginPath(); x.arc(q() * N, q() * N, 1.5 + q() * 2.5, 0, TAU); x.fill(); }
    x.strokeStyle = "rgba(60,54,44,.25)"; x.lineWidth = 2; for (let y = 8; y < N; y += 16) { x.beginPath(); x.moveTo(0, y); x.lineTo(N, y + 4); x.stroke(); }
  },
  // a riverside road under the rock, wet slabs
  prow: (x, N, q) => {
    x.fillStyle = "#44464c"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 700; i++) { x.fillStyle = mix("#7c7a74", "#5a5a5e", q()); x.beginPath(); x.ellipse(q() * N, q() * N, 10 + q() * 12, 7 + q() * 8, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 10; i++) { x.fillStyle = "rgba(120,140,190,.18)"; x.beginPath(); x.ellipse(q() * N, q() * N, 20 + q() * 30, 6 + q() * 8, 0, 0, TAU); x.fill(); }
  },
  // the towpath: trodden earth, puddles, river stones
  narrows: (x, N, q) => {
    x.fillStyle = "#4e4c44"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1300; i++) { const a = q(); x.fillStyle = a < 0.4 ? "rgba(120,116,100,.5)" : a < 0.75 ? "rgba(60,80,60,.4)" : "rgba(34,34,32,.5)"; x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 10, 2 + q() * 5, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 12; i++) { x.fillStyle = "rgba(100,130,170,.3)"; x.beginPath(); x.ellipse(q() * N, q() * N, 16 + q() * 26, 5 + q() * 8, 0, 0, TAU); x.fill(); }
  },
  // the theatre's floor: old boards, a red runner down the middle
  greintheatre: (x, N, q) => {
    x.fillStyle = "#4a2e24"; x.fillRect(0, 0, N, N);
    const R = 10, h = N / R;
    for (let r = 0; r < R; r++) { let px = -q() * 100; while (px < N) { const w = 120 + q() * 120; x.fillStyle = mix("#8a5e40", "#6a4430", q()); x.fillRect(px, r * h + 1, w - 2, h - 2); px += w; } }
    x.fillStyle = "rgba(160,30,46,.55)"; x.fillRect(0, N * 0.36, N, N * 0.28); x.fillStyle = "rgba(230,190,90,.5)"; x.fillRect(0, N * 0.36, N, 4); x.fillRect(0, N * 0.64 - 4, N, 4);
  },
};
