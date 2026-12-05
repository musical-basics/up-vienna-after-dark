// LAMPLIT TOYS, down the Danube, levels 106 to 110, the Wachau: The Minstrel's Ruin, Weissenkirchen Terraces,
// Thousand Buckets (the thousand-bucket hill), The Cable Ferry and Aggstein Castle, where the Toll Knight keeps the
// road. Each is built from the game's toy pieces (toys-danube-kit.js: the river, the forest's trees and lanterns, the
// vineyard's rows) and one landmark of its own. No city behind them: the river and the far bank's hills. Merged into
// toys-places.js.
import {
  T, Solid, mix, PI, TAU, chip, BARK, WOOD, DARKWOOD, IRON, MOSS, fir, oak, lanternPost, danube, firAt, vine, orb, crown, pane, lampLite, parkTree, toyGroup, keepTint,
  GOLD, LIT, OFF, WHITE, dot, pebble, tower, crenels, wall, vineRow, stoneWall, gable,
} from "./toys-danube-kit.js";

const ROCK = ["#5c6070", "#6a6e80", "#4e5262", "#767a8c"], SAND = ["#b8a07a", "#a89070", "#c4ac84", "#9c8666"];
// a heap of tumbled rock along x, its top at top(x), its face leaning back from z0
const rockFace = (s, q, x0, x1, top, z0, lean = 0.72, cols = ROCK) => {
  for (let x = x0; x < x1; x += 0.44) { const h = top(x); for (let y = 0.15; y < h; y += 0.42) pebble(s, q, q() < 0.14 ? MOSS : cols[Math.floor(q() * cols.length)], x + (q() - 0.5) * 0.3, y, z0 - y * lean - q() * 0.3, 0.34 + q() * 0.16); }
};
// a quaver, as the minstrel sings them
function quaver(s, col, k = 1, glow = true) {
  s.ball(col, 0, 0, 0, [0.13 * k, 0.1 * k, 0.08 * k], { r: [0, 0, 0.4], glow });
  s.cyl(col, [0.11 * k, 0.02 * k, 0], [0.11 * k, 0.48 * k, 0], 0.02 * k, 0.02 * k, { seg: 5, glow });
  s.tube(col, [[0.11 * k, 0.48 * k, 0], [0.24 * k, 0.36 * k, 0], [0.25 * k, 0.22 * k, 0]], 0.02 * k, { seg: 6, glow });
}
// a wooden bucket of the grape harvest: staves, two iron hoops, a rope handle
function bucket(s, x, y, z, k = 1, full = null) {
  s.cyl("#9a6a3e", [x, y, z], [x, y + 0.36 * k, z], 0.17 * k, 0.21 * k, { seg: 10 });
  for (const h of [0.08, 0.28]) s.cyl("#3a3440", [x, y + h * k, z], [x, y + (h + 0.03) * k, z], (0.18 + h * 0.1) * k, (0.18 + h * 0.1) * k, { seg: 10 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.box("#7a5030", x + Math.cos(a) * 0.19 * k, y + 0.18 * k, z + Math.sin(a) * 0.19 * k, 0.015, 0.34 * k, 0.03, { r: [0, -a, 0] }); }
  if (full) for (let i = 0; i < 5; i++) dot(s, full, x + Math.cos(i * 1.3) * 0.1 * k, y + 0.38 * k, z + Math.sin(i * 1.3) * 0.1 * k, 0.06 * k);
}

export const PLACES_D2 = {
  /* ------------------------------------------------------------ 106: The Minstrel's Ruin */
  // a castle broken on its rock over the river, where a minstrel sang under the walls until the king they held there
  // sang the next line back: he sits at the hill's foot with his lute, the king's crown at the one lit window, and the
  // song goes up and comes down again between them
  minstrel: {
    fog: "#1e2638", ground: "#7a7466", sky: [[0, "#050812"], [0.45, "#121c30"], [0.8, "#2c3a52"], [1, "#56627a"]], halo: "#ffd894", ledge: ["#646070", "#77738a", "#5e7a48"], city: false, near: "#2c3a34",
    lamp(s, x, z) { lanternPost(s, x, z, 2.0); },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -15, z1: -30, W: ["#16283e", "#2a4462", "#44607e"], hills: [[3, -33, 10, 3.2, "#1a2a30"], [16, -34, 12, 4.0, "#18262e"], [26, -32, 9, 3.0, "#1c2c32"]], lights: 8 });
      // the rock: a dark heart, a face of tumbled stones leaning back, moss in the cracks
      const CX = 13.4, top = (x) => 0.3 + 2.0 * Math.exp(-(((x - CX) / 4.4) ** 2));
      s.ball("#2c303e", CX, 0, -10.6, [8.4, 2.9, 3.4]);
      rockFace(s, q, 6.0, 21.0, top, -6.9, 0.78);
      // vine terraces on its flanks, wall over wall
      for (const [x0, x1] of [[0.4, 6.4], [20.4, L - 0.2]]) for (let r = 0; r < 3; r++) { const z = -6.4 - r * 1.3, y = r * 0.32; stoneWall(s, q, x0, x1, 0, y + 0.3, z, SAND); vineRow(s, q, x0, x1, y + 0.3, z - 0.55, { grapes: r === 0 ? "#5a3a6a" : null, step: 1.0 }); }
      // the ruin on top: a broken curtain wall, a half tower, and the keep with its one lit window
      const Y = top(CX) - 0.35, KX = 14.4, KZ = -9.6, STN = "#a8a090", STL = "#bcb4a2";
      for (const [x0, x1, h] of [[9.6, 11.4, 0.9], [11.9, 13.4, 0.6], [15.4, 17.4, 1.0]]) wall(s, q, x0, x1, Y - 0.6, Y + h, KZ + 0.4, 0.5, STN, { crenels: false });
      for (const [x, h] of [[10.0, 1.1], [10.5, 1.3], [11.0, 1.05], [16.0, 1.2], [16.6, 1.35], [17.1, 1.1]]) s.box(STL, x, Y + h, KZ + 0.4, 0.22, 0.3, 0.3);
      s.cyl(STN, [10.2, Y - 0.6, KZ - 0.4], [10.2, Y + 1.6, KZ - 0.4], 0.62, 0.66, { seg: 12 });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, h = [0.5, 0.2, 0.7, 0.1, 0.4, 0.6, 0.15, 0.35, 0.55][i]; s.box(STL, 10.2 + Math.cos(a) * 0.56, Y + 1.6 + h / 2, KZ - 0.4 + Math.sin(a) * 0.56, 0.32, h, 0.22, { r: [0, -a, 0] }); }
      s.box(OFF, 10.2, Y + 0.8, KZ + 0.24, 0.12, 0.3, 0.04);
      s.box(STN, KX, Y + 0.8, KZ, 1.5, 2.8, 1.4);
      for (const [dx, h] of [[-0.6, 0.5], [-0.25, 0.2], [0.1, 0.62], [0.45, 0.32], [0.65, 0.1]]) s.box(STL, KX + dx, Y + 2.2 + h / 2, KZ + 0.6, 0.28, h, 0.24);
      for (let i = 0; i < 10; i++) pebble(s, q, ["#8c8676", "#a8a090"][i % 2], KX - 0.6 + q() * 1.3, Y + 2.3 + q() * 0.3, KZ - 0.4 + q() * 0.6, 0.12);
      // the window: lit, barred, a crown in it and a pale face under the crown
      const WY = Y + 1.55, WZ = KZ + 0.72;
      s.box("#3a2a30", KX, WY, WZ - 0.01, 0.5, 0.66, 0.04); s.box(LIT[0], KX, WY, WZ, 0.4, 0.56, 0.03, { glow: true }); s.add(new T.CircleGeometry(0.2, 12, 0, PI), LIT[0], { p: [KX, WY + 0.28, WZ], glow: true });
      orb(s, "#f0d8c0", KX, WY - 0.02, WZ + 0.04, [0.12, 0.13, 0.05]);
      s.cyl(GOLD, [KX, WY + 0.1, WZ + 0.05], [KX, WY + 0.2, WZ + 0.05], 0.12, 0.1, { seg: 10 }); for (let i = 0; i < 5; i++) s.cone(GOLD, [KX - 0.1 + i * 0.05, WY + 0.2, WZ + 0.1], [KX - 0.1 + i * 0.05, WY + 0.29, WZ + 0.1], 0.02, { seg: 4 });
      for (let i = -1; i <= 1; i++) s.cyl(IRON, [KX + i * 0.12, WY - 0.3, WZ + 0.08], [KX + i * 0.12, WY + 0.4, WZ + 0.08], 0.014, 0.014, { seg: 4 });
      s.box(IRON, KX, WY + 0.05, WZ + 0.08, 0.42, 0.02, 0.02);
      // the path up, a lantern at each turn
      for (const [x, y] of [[8.2, 0.5], [8.9, 0.9], [8.5, 1.3]]) { s.box(LIT[2], x, y + 0.12, -6.9 - y * 0.78, 0.1, 0.14, 0.04, { glow: true }); s.cyl(IRON, [x, y - 0.1, -6.92 - y * 0.78], [x, y + 0.04, -6.92 - y * 0.78], 0.012, 0.012, { seg: 4 }); }
      // the minstrel at the hill's foot, on a stone, with his lute: a green cap with a long red feather, a red
      // tunic, a cloak thrown back, his mouth open on a long note
      const MX = 10.15, MZ = -6.1;
      pebble(s, q, "#6a6e80", MX, 0.22, MZ, 0.38); s.box("#6a6e80", MX, 0.36, MZ, 0.62, 0.12, 0.44);
      s.cone("#3a4a7a", [MX - 0.1, 0.42, MZ - 0.1], [MX - 0.06, 1.2, MZ - 0.12], 0.36, { seg: 10 });
      s.lathe("#b8323c", [[0.001, 0.42], [0.22, 0.42], [0.2, 0.7], [0.16, 0.96], [0.08, 1.04], [0.001, 1.05]], { p: [MX, 0, MZ], seg: 12 });
      s.box(GOLD, MX, 0.58, MZ, 0.4, 0.05, 0.4);
      for (const d of [-1, 1]) { s.cyl("#e8d8b8", [MX + 0.06, 0.48, MZ + d * 0.1], [MX + 0.32, 0.4, MZ + d * 0.12], 0.06, 0.05, { seg: 6 }); s.cyl("#e8d8b8", [MX + 0.32, 0.4, MZ + d * 0.12], [MX + 0.34, 0.06, MZ + d * 0.12], 0.05, 0.045, { seg: 6 }); dot(s, "#4a3024", MX + 0.4, 0.05, MZ + d * 0.12, [0.1, 0.05, 0.06]); }
      orb(s, "#f0d0b0", MX + 0.02, 1.2, MZ, 0.16); dot(s, "#2a1a14", MX + 0.15, 1.16, MZ, [0.03, 0.04, 0.03]);
      for (const d of [-1, 1]) dot(s, "#1a1014", MX + 0.13, 1.24, MZ + d * 0.06, 0.02);
      s.cyl("#2f6a3a", [MX - 0.02, 1.3, MZ], [MX - 0.04, 1.42, MZ], 0.17, 0.12, { seg: 10 }); s.cone("#2f6a3a", [MX - 0.04, 1.4, MZ], [MX - 0.16, 1.56, MZ], 0.1, { seg: 8 });
      s.tube("#d8323c", [[MX - 0.08, 1.42, MZ + 0.08], [MX - 0.3, 1.66, MZ + 0.1], [MX - 0.56, 1.7, MZ + 0.12]], 0.03, { seg: 8 });
      // the lute on his knee: a pear of a body, a rose, a neck bent back at the pegs
      s.lathe("#c8843e", [[0.001, 0], [0.12, 0.02], [0.17, 0.12], [0.14, 0.26], [0.06, 0.34], [0.001, 0.35]], { p: [MX + 0.24, 0.62, MZ + 0.2], r: [0, 0, 1.05], seg: 12 });
      dot(s, "#3a2010", MX + 0.13, 0.66, MZ + 0.3, [0.05, 0.05, 0.01]);
      s.box("#6a3a1a", MX - 0.08, 0.88, MZ + 0.2, 0.06, 0.5, 0.05, { r: [0, 0, 1.0] }); s.box("#6a3a1a", MX - 0.3, 1.04, MZ + 0.2, 0.08, 0.16, 0.06, { r: [0, 0, 2.2] });
      s.cyl("#f0d0b0", [MX + 0.08, 0.9, MZ + 0.18], [MX + 0.2, 0.7, MZ + 0.24], 0.04, 0.035, { seg: 5 }); s.cyl("#f0d0b0", [MX - 0.02, 0.92, MZ - 0.1], [MX - 0.12, 0.88, MZ + 0.2], 0.04, 0.035, { seg: 5 });
      // a little fire of his own, a pack and a staff
      s.cyl(DARKWOOD, [MX + 0.75, 0, MZ - 0.2], [MX + 0.6, 1.5, MZ - 0.2], 0.03, 0.025, { seg: 5 });
      s.box("#7a5a3a", MX + 0.6, 0.18, MZ - 0.3, 0.34, 0.36, 0.24);
      const FX0 = MX - 1.05, FZ0 = MZ + 0.45;
      for (let i = 0; i < 5; i++) s.cyl(BARK, [FX0 + Math.cos(i * 1.3) * 0.18, 0.02, FZ0 + Math.sin(i * 1.3) * 0.12], [FX0, 0.16, FZ0], 0.025, 0.02, { seg: 4 });
      s.cone("#ff9a3c", [FX0, 0.08, FZ0], [FX0, 0.4, FZ0], 0.12, { seg: 6, glow: true }); s.cone("#ffe08a", [FX0, 0.08, FZ0], [FX0, 0.28, FZ0], 0.07, { seg: 6, glow: true });
      // firs on the rock's shoulders, ferns along its foot
      for (const [x, h] of [[6.6, 2.2], [7.5, 2.6], [19.4, 2.4], [20.3, 2.0]]) firAt(s, x, Math.max(0, top(x) - 0.4), -7.6 - top(x) * 0.5, h, ["#1d4a34", "#22553a", "#183f2d"][Math.floor(q() * 3)]);
      for (let x = 0.3; x < L; x += 0.55 + q() * 0.5) { if (under(x, -0.4) || Math.abs(x - MX) < 1.2) continue; const z = -5.5 - q() * 0.3; for (let k = 0; k < 4; k++) s.cone(q() < 0.5 ? "#3f6a3e" : "#4a7a44", [x + (k - 1.5) * 0.05, 0, z], [x + (k - 1.5) * 0.09, 0.18 + q() * 0.16, z + (q() - 0.5) * 0.06], 0.03, { seg: 4 }); }
      for (let k = 0; k < 26; k++) pl.box(["#6a6660", "#8a8476"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.01, 0.12, { r: [0, q() * 3, 0] });
    },
    // terraces of rough stone, ivy hanging over the front; the upper ones broken off along their back
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, block, slab, C } = B;
      block(a, b, y0, y - 0.06); slab(a - 0.04, b + 0.04, y, mix(C[1], "#ffffff", 0.08), 0.1);
      for (let x = a + 0.1; x < b; x += 0.26) if (q() < 0.55) s.add(chip, q() < 0.5 ? "#3f7a3e" : "#2f6a3a", { p: [x, y - 0.12 - q() * 0.3, zf + 0.02], s: [0.1, 0.16 + q() * 0.14, 0.05], r: [0, 0, q()] });
      if (l.h === 2) for (let x = a + 0.15; x < b; x += 0.36) s.box(C[1], x, y + 0.1 + q() * 0.12, zb + 0.1, 0.24, 0.2 + q() * 0.24, 0.22);
    },
    // the song between them: notes go up from the lute to the window, and the king's come down again
    live(group) {
      const mk = (col) => { const m = new Solid(); quaver(m, col); return toyGroup(m, "#f8f0d8"); };
      const tiles = [0, 1, 2].map(() => { const g = new T.Group(); for (let i = 0; i < 6; i++) g.add(mk(i % 2 ? "#ffe08a" : "#bfe8ff")); group.add(g); return g; });
      const A = [10.2, 1.5, -5.9], Bw = [14.4, 3.45, -8.7];
      return (f, cx, LEN) => tiles.forEach((g, j) => {
        g.position.x = (Math.floor(cx / LEN) + j - 1) * LEN;
        g.children.forEach((n, i) => {
          const up = i % 2 === 0, u = (f.t * 0.16 + i / 6) % 1, k = up ? u : 1 - u, P0 = up ? A : Bw;
          n.position.set(A[0] + (Bw[0] - A[0]) * k, A[1] + (Bw[1] - A[1]) * k + Math.sin(k * PI) * 1.2, A[2] + (Bw[2] - A[2]) * k);
          n.rotation.z = Math.sin(f.t * 3 + i) * 0.3; n.scale.setScalar(Math.sin(u * PI) * 1.1 + 0.05); void P0;
        });
      });
    },
  },

  /* ------------------------------------------------------------ 107: Weissenkirchen Terraces */
  // wall over wall of dry stone, vines on every one of them, climbing to the church: its tall tower with a steep
  // roof, a wall round the churchyard with round towers at its corners, the covered stair going up to it; the
  // vintners' bush hung out over a tavern door
  weissenkirchen: {
    fog: "#1a2c34", ground: "#7e7460", sky: [[0, "#040a12"], [0.45, "#0e2030"], [0.8, "#284a5a"], [1, "#5e7a84"]], halo: "#ffd890", ledge: ["#a08c6c", "#b49e7c", "#5f8a44"], city: false, near: "#3a4a2a",
    // a vintner's post: a lantern, and a bunch of pine twigs hung under it (a tavern is open)
    lamp(s, x, z) {
      lanternPost(s, x, z, 2.1);
      s.cyl(IRON, [x + 0.4, 1.38, z], [x + 0.4, 1.2, z], 0.008, 0.008, { seg: 4 });
      for (let i = 0; i < 6; i++) s.cone(["#2f6a3a", "#3a7a40"][i % 2], [x + 0.4, 1.2, z], [x + 0.4 + Math.cos(i) * 0.14, 0.92, z + Math.sin(i) * 0.12], 0.06, { seg: 4 });
    },
    build(s, pl, q, { L, house, under }) {
      danube(s, q, L, { z0: -17, z1: -30, W: ["#16283e", "#2a4462", "#44607e"], hills: [[4, -34, 11, 4.2, "#18302a"], [18, -35, 12, 5.0, "#162c26"], [28, -33, 9, 3.6, "#1a3229"]], lights: 9 });
      // four terraces climbing away, each held by a wall of dry stone, vines on all of them
      const R = 4, CX = 13.4, RISE = 0.27;
      for (let r = 0; r < R; r++) {
        const z = -6.0 - r * 1.7, y0 = r * RISE, y1 = y0 + RISE;
        stoneWall(s, q, -0.2, L + 0.2, y0, y1, z, SAND, r < 2 ? 1 : 1.6);
        s.box("#3a5a34", L / 2, y1 + 0.01, z - 0.9, L + 0.4, 0.04, 1.8);
        for (const zz of r < 2 ? [z - 0.55, z - 1.25] : [z - 0.9]) vineRow(s, q, -0.2, L + 0.2, y1, zz, { grapes: r < 2 ? "#e0d070" : null, step: 1.05, skip: (x) => r >= 2 && Math.abs(x - CX) < 3.4 });
      }
      // the covered stair, up the middle of the terraces to the church
      for (let r = 0; r < 3; r++) { const z = -6.4 - r * 1.7, y = r * RISE; s.box("#9a8a70", CX - 2.0, y + 0.3, z - 0.8, 0.8, 0.12, 1.9, { r: [-0.24, 0, 0] }); for (const d of [-0.38, 0.38]) for (let k = 0; k < 3; k++) s.cyl(DARKWOOD, [CX - 2.0 + d, y + 0.2, z - 0.2 - k * 0.6], [CX - 2.0 + d, y + 0.95, z - 0.2 - k * 0.6], 0.03, 0.03, { seg: 5 }); s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#7a3a30", { p: [CX - 2.0, y + 1.12, z - 0.8], s: [1.1, 0.34, 2.0], r: [0, PI / 4, 0] }); }
      // the churchyard wall and its round towers, on the top terrace
      const Y = R * RISE, CZ = -14.0, STN = "#d8d0bc";
      wall(s, q, CX - 4.2, CX + 4.2, Y, Y + 0.55, CZ + 1.5, 0.3, "#c8c0aa");
      for (const d of [-1, 1]) tower(s, CX + d * 4.3, Y, CZ + 1.5, 0.4, 1.0, "#c8c0aa", { roof: "#7a3a30", steep: 1.4 });
      // the church: a long nave with a steep roof, the choir behind, and the tower with its clock and its steep
      // pointed roof, a gilt ball and a cross on top
      s.box(STN, CX + 1.0, Y + 0.85, CZ, 4.6, 1.7, 1.8);
      s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#4a3a48", { p: [CX + 1.0, Y + 2.15, CZ], s: [4.9, 0.95, 2.1], r: [0, PI / 4, 0] });
      for (let x = CX - 0.8; x < CX + 3.3; x += 0.8) { s.box("#bcb4a2", x, Y + 0.95, CZ + 0.91, 0.34, 0.8, 0.03); s.box(LIT[Math.floor(q() * 3)], x, Y + 0.95, CZ + 0.93, 0.24, 0.7, 0.02, { glow: true }); s.add(new T.CircleGeometry(0.12, 10, 0, PI), LIT[0], { p: [x, Y + 1.3, CZ + 0.93], glow: true }); }
      const TX = CX - 1.6, TW = 1.2;
      const TH = 2.7;
      s.box(STN, TX, Y + TH / 2, CZ + 0.2, TW, TH, TW);
      for (const d of [-1, 1]) for (const e of [-1, 1]) s.box("#e8e2d2", TX + d * (TW / 2 - 0.05), Y + TH / 2, CZ + 0.2 + e * (TW / 2 - 0.05), 0.12, TH, 0.12);
      s.cyl("#f6f2e6", [TX, Y + 1.9, CZ + 0.8], [TX, Y + 1.9, CZ + 0.84], 0.28, 0.28, { seg: 18 }); s.ring(GOLD, TX, Y + 1.9, CZ + 0.84, 0.29, 0.03);
      s.box("#2a2a3a", TX, Y + 1.96, CZ + 0.86, 0.03, 0.17, 0.02); s.box("#2a2a3a", TX + 0.07, Y + 1.9, CZ + 0.86, 0.14, 0.03, 0.02);
      for (const d of [-0.25, 0.25]) { s.box(OFF, TX + d, Y + 2.38, CZ + 0.81, 0.16, 0.34, 0.03); s.add(new T.CircleGeometry(0.08, 8, 0, PI), OFF, { p: [TX + d, Y + 2.55, CZ + 0.81] }); }
      s.add(new T.ConeGeometry(0.88, 1.7, 4), "#3a3a5a", { p: [TX, Y + TH + 0.84, CZ + 0.2], r: [0, PI / 4, 0] });
      dot(s, GOLD, TX, Y + TH + 1.72, CZ + 0.2, 0.08); s.box(GOLD, TX, Y + TH + 1.94, CZ + 0.2, 0.04, 0.32, 0.04); s.box(GOLD, TX, Y + TH + 2.0, CZ + 0.2, 0.18, 0.04, 0.04);
      // the tavern on the first terrace: a white house, a lit door, the bush over it, a table and a bench outside
      house(s, q, 21.6, -6.4, 2.6, 1.9, 1.6, "#e2dac6", { kind: 1, lit: 0.9, roof: "#8a4038", plain: true });
      s.cyl(DARKWOOD, [20.6, 1.6, -6.3], [20.6, 1.6, -5.7], 0.03, 0.03, { seg: 5 }); for (let i = 0; i < 7; i++) s.cone(["#2f6a3a", "#3a7a40"][i % 2], [20.6, 1.55, -5.7], [20.6 + Math.cos(i) * 0.18, 1.16, -5.7 + Math.sin(i) * 0.14], 0.07, { seg: 4 });
      s.box("#8a6440", 22.4, 0.42, -5.4, 1.0, 0.05, 0.5); for (const d of [-0.42, 0.42]) s.box("#6a4a30", 22.4 + d, 0.2, -5.4, 0.06, 0.4, 0.4);
      for (const d of [-0.2, 0.2]) { s.cyl("#e8f0f8", [22.4 + d, 0.45, -5.4], [22.4 + d, 0.6, -5.4], 0.04, 0.035, { seg: 8 }); s.cyl("#e0d070", [22.4 + d, 0.46, -5.4], [22.4 + d, 0.56, -5.4], 0.036, 0.032, { seg: 8 }); }
      // grapes in tubs by the road, grass at the wall's foot
      for (const x of [2.2, 9.6, 17.8]) bucket(s, x, 0, -5.4, 1, "#e0d070");
      for (let x = 0.2; x < L; x += 0.5 + q() * 0.5) { if (under(x, -0.4)) continue; const z = -5.55 - q() * 0.1; for (let k = 0; k < 3; k++) s.cone("#4a7a3e", [x + (k - 1) * 0.05, 0, z], [x + (k - 1) * 0.08, 0.16 + q() * 0.12, z], 0.03, { seg: 4 }); }
      for (let k = 0; k < 24; k++) pl.box(["#6a5e44", "#4a6a3a"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.16, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the terraces' front walls of dry stone, vines along their tops
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, mid, slab } = B;
      stoneWall(s, q, a, b, y0, y - 0.04, zf - 0.02, SAND); s.box("#7a6a50", (a + b) / 2, (y0 + y) / 2, mid - 0.1, b - a, y - y0, (zf - zb) * 0.8);
      slab(a - 0.04, b + 0.04, y, "#5f8a44", 0.08);
      vineRow(s, q, a, b, y, zb + 0.16, { grapes: l.h === 1 ? "#e0d070" : "#5a3a6a", step: 0.9 });
    },
  },

  /* ------------------------------------------------------------ 108: Thousand Buckets */
  // a vineyard hill said to fill a thousand buckets a year: rows on rows up its side, and at its foot a stack of the
  // buckets as tall as a house, a tally board chalked to a thousand, a crane on the press-house hoisting full ones up
  buckets: {
    fog: "#20283a", ground: "#7a6e56", sky: [[0, "#04070f"], [0.45, "#0e1a2c"], [0.8, "#283a50"], [1, "#56687c"]], halo: "#ffd894", ledge: ["#8e7a5c", "#a48e6c", "#4f7a40"], city: false, near: "#3a3a2a",
    lamp(s, x, z) { lanternPost(s, x, z, 2.0); bucket(s, x - 0.05, 0, z + 0.3, 0.8); },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -22, z1: -32, W: ["#16283e", "#2a4462", "#44607e"], hills: [[2, -35, 10, 3.2, "#1a2a30"], [26, -34, 10, 3.6, "#18262e"]], lights: 6 });
      // the hill: one great round of it, rows of vines drawn up its face
      const HX = 14.0, HZ = -17.0, HR = 12.5, HY = 5.2;
      s.ball("#26402e", HX, -0.6, HZ, [HR, HY, 9.5]);
      for (let r = 0; r < 9; r++) for (let k = -30; k <= 30; k++) {
        const u = (k / 30) * 0.92, v = 0.12 + r * 0.1, x = HX + u * HR, yy = (HY * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - v * 0.9)) - 0.6;
        if (yy < 0.3) continue;
        const zz = HZ + 9.5 * Math.sqrt(Math.max(0, 1 - u * u - ((yy + 0.6) / HY) ** 2)) + 0.05;
        pl.add(chip, k % 2 ? "#3f7a4a" : "#2f6a40", { p: [x, yy, zz], s: [0.28, 0.14, 0.16] });
      }
      // the press-house at the hill's foot: thick white walls, a big arched door lit inside, a hipped roof
      const PX = 17.6, PZ = -8.4;
      s.box("#e0d8c4", PX, 1.1, PZ, 4.2, 2.2, 2.2);
      s.add(new T.CylinderGeometry(0.62, Math.SQRT1_2, 1, 4, 1), "#8a4a38", { p: [PX, 2.6, PZ], s: [4.6, 0.9, 2.6], r: [0, PI / 4, 0] });
      s.box("#3a2a20", PX, 0.7, PZ + 1.11, 1.3, 1.4, 0.03); s.box(LIT[1], PX, 0.7, PZ + 1.12, 1.1, 1.3, 0.02, { glow: true }); s.add(new T.CircleGeometry(0.55, 14, 0, PI), LIT[1], { p: [PX, 1.35, PZ + 1.12], glow: true });
      for (const d of [-1.5, 1.5]) pane(s, PX + d, 1.5, PZ + 1.12, 0.32, 0.42, q() < 0.7);
      // the crane on the press-house: a post, a jib, a pulley, a rope, a full bucket going up
      s.cyl(DARKWOOD, [PX - 1.8, 0, PZ + 1.3], [PX - 1.8, 3.6, PZ + 1.3], 0.08, 0.07, { seg: 7 });
      s.cyl(DARKWOOD, [PX - 1.8, 3.4, PZ + 1.3], [PX - 3.6, 3.6, PZ + 1.3], 0.06, 0.05, { seg: 6 }); s.cyl(DARKWOOD, [PX - 1.8, 2.6, PZ + 1.3], [PX - 2.9, 3.48, PZ + 1.3], 0.035, 0.035, { seg: 5 });
      s.ring(IRON, PX - 3.5, 3.5, PZ + 1.3, 0.12, 0.03); s.cyl("#c8b48a", [PX - 3.62, 3.48, PZ + 1.3], [PX - 3.62, 1.9, PZ + 1.3], 0.012, 0.012, { seg: 4 });
      bucket(s, PX - 3.62, 1.5, PZ + 1.3, 1, "#5a3a6a");
      // the stack of buckets: rings of them, smaller and smaller, to one on top with a flag in it
      const BX = 9.6, BZ = -7.4;
      for (let r = 0; r < 7; r++) { const n = Math.max(1, 11 - r * 2), R0 = Math.max(0, 1.25 - r * 0.21), y = r * 0.46; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r * 0.4; bucket(s, BX + Math.cos(a) * R0, y, BZ + Math.sin(a) * R0 * 0.7, 1.25, i % 3 === 0 ? "#5a3a6a" : null); } }
      s.cyl(IRON, [BX, 3.2, BZ], [BX, 4.2, BZ], 0.015, 0.015, { seg: 4 }); s.box("#c0303a", BX + 0.22, 4.05, BZ, 0.4, 0.22, 0.01); s.box(WHITE, BX + 0.22, 4.05, BZ + 0.01, 0.4, 0.07, 0.01);
      // the tally board, chalked: a thousand strokes in bundles of five, the last one just going on
      const TX = 13.4, TZ = -7.6, TY = 1.5;
      for (const d of [-0.9, 0.9]) s.cyl(DARKWOOD, [TX + d, 0, TZ], [TX + d, TY + 2.1, TZ], 0.05, 0.05, { seg: 6 });
      s.box("#2a3a30", TX, TY + 1.45, TZ, 2.0, 1.1, 0.06); s.box("#7a5234", TX, TY + 2.02, TZ, 2.1, 0.08, 0.1);
      for (let r = 0; r < 5; r++) for (let c = 0; c < 9; c++) { const x0 = TX - 0.88 + c * 0.2, y0 = TY + 1.85 - r * 0.2; for (let k = 0; k < 4; k++) s.box("#e8e4d8", x0 + k * 0.03, y0 - 0.05, TZ + 0.035, 0.008, 0.12, 0.004); s.box("#e8e4d8", x0 + 0.045, y0 - 0.05, TZ + 0.036, 0.012, 0.14, 0.004, { r: [0, 0, 1.1] }); }
      s.box("#f4f0e4", TX + 0.7, TY + 1.0, TZ + 0.04, 0.4, 0.1, 0.01); s.box("#e8e4d8", TX, TY + 2.3, TZ + 0.05, 0.9, 0.2, 0.01); for (let i = 0; i < 4; i++) s.box("#c0303a", TX - 0.3 + i * 0.2, TY + 2.3, TZ + 0.06, 0.08, 0.14, 0.01);
      // buckets in a row along the road, a cart of them, grapes spilled
      for (const x of [3.0, 3.5, 4.0, 24.6, 25.1]) bucket(s, x, 0, -5.5, 0.9, "#5a3a6a");
      s.box("#8a6240", 21.0, 0.5, -6.0, 1.6, 0.36, 0.9); for (const d of [-0.5, 0.5]) s.add(new T.CylinderGeometry(0.28, 0.28, 0.06, 14), "#4a3424", { p: [21.0 + d, 0.3, -5.52], r: [PI / 2, 0, 0] });
      for (let i = 0; i < 4; i++) bucket(s, 20.4 + i * 0.4, 0.68, -6.0, 0.8, "#5a3a6a");
      for (let x = 0.2; x < L; x += 0.5 + q() * 0.5) { if (under(x, -0.4)) continue; const z = -5.55 - q() * 0.1; for (let k = 0; k < 3; k++) s.cone("#4a7a3e", [x + (k - 1) * 0.05, 0, z], [x + (k - 1) * 0.08, 0.16 + q() * 0.12, z], 0.03, { seg: 4 }); if (q() < 0.2) dot(s, "#5a3a6a", x + 0.1, 0.04, z + 0.12, 0.04); }
      for (let k = 0; k < 26; k++) pl.box(["#6a5e44", "#4a3a5a"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.16, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the pickers' scaffold of poles and planks, buckets waiting along it; the walls under it of dry stone
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab, block, C } = B;
      if (l.h === 1) { block(a, b, y0, y - 0.06); slab(a - 0.04, b + 0.04, y, C[2], 0.1); for (let x = a + 0.5; x < b - 0.3; x += 0.9) bucket(s, x, y, zb + 0.24, 0.7, q() < 0.6 ? "#5a3a6a" : null); }
      else {
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 3) for (const z of [zb + 0.1, zf - 0.1]) s.cyl("#8a6440", [x, y0, z], [x, y - 0.05, z], 0.05, 0.045, { seg: 6 });
        for (let x = a; x < b - 0.01; x += 0.22) s.box(q() < 0.5 ? "#b08a58" : "#9a7448", x + 0.11, y - 0.04, mid, 0.2, 0.07, zd + 0.06);
        s.box("#8a6440", (a + b) / 2, y + 0.34, zb + 0.06, b - a, 0.05, 0.05);
      }
    },
  },

  /* ------------------------------------------------------------ 109: The Cable Ferry */
  // a ferry with no oar and no engine: a cable strung high over the river from a timber tower on either bank, a
  // pulley running along it, a rope down to the ferry, and the current itself pushing her across, turned a little
  cableferry: {
    fog: "#1a2a44", ground: "#857e70", sky: [[0, "#030a1c"], [0.45, "#0b1f40"], [0.8, "#203f66"], [1, "#4a6a8c"]], halo: "#ffe2a6", ledge: ["#4e3e34", "#6a5444", "#b0926c"], city: false, near: "#2f5a4e",
    lamp(s, x, z) { lampLite(s, x, z, 1.9, "#2a3a3a"); },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -6.4, z1: -26, W: ["#16294e", "#2a4c80", "#466ea4"], hills: [[3, -29, 9, 2.8, "#1a3040"], [16, -30, 11, 3.6, "#172a3c"], [26, -28, 8, 2.4, "#1c3444"]], lights: 12 });
      // the bank: a gravel slip down to the water, a ramp of planks
      s.box("#8c8474", L / 2, 0.06, -6.0, L + 0.02, 0.12, 0.8);
      s.box("#9a7a54", 8.9, 0.08, -6.9, 1.6, 0.08, 1.6, { r: [-0.08, 0, 0] }); for (let z = -7.6; z < -6.2; z += 0.2) s.box("#7a5a3a", 8.9, 0.13, z, 1.62, 0.02, 0.03);
      // the timber tower on this bank: four legs braced, a platform, the cable's wheel on top; the far one small
      const TX = 6.0, TZ = -7.4, H = 3.9;
      for (const [dx, dz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) s.cyl(WOOD, [TX + dx, 0, TZ + dz], [TX + dx * 0.4, H, TZ + dz * 0.4], 0.08, 0.06, { seg: 6 });
      for (let k = 0; k < 4; k++) { const y = 0.6 + k * 1.1, w = 1 - (y / H) * 0.6; for (const dz of [-0.5, 0.5]) s.cyl(DARKWOOD, [TX - 0.5 * w, y, TZ + dz * w], [TX + 0.5 * w, y + 1.0, TZ + dz * w], 0.03, 0.03, { seg: 4 }); }
      s.box("#8a6a48", TX, H, TZ, 0.8, 0.1, 0.8); s.add(new T.CylinderGeometry(0.36, 0.36, 0.08, 16), IRON, { p: [TX, H + 0.4, TZ], r: [PI / 2, 0, 0] });
      s.box("#c0303a", TX, H + 0.95, TZ, 0.04, 0.9, 0.04); s.box("#c0303a", TX + 0.2, H + 1.3, TZ, 0.36, 0.2, 0.01);
      s.box(LIT[2], TX, H + 0.15, TZ + 0.44, 0.14, 0.18, 0.06, { glow: true });
      const FX = 17.0, FZ = -24.0;
      for (const d of [-0.3, 0.3]) s.cyl(DARKWOOD, [FX + d, 0, FZ], [FX, 3.0, FZ], 0.06, 0.05, { seg: 5 });
      s.box(LIT[1], FX, 2.7, FZ + 0.2, 0.14, 0.18, 0.04, { glow: true });
      // the cable, across the river and high over it, sagging a little
      s.tube("#c8c0a8", [[TX, H + 0.4, TZ], [8.8, H - 0.1, -11.4], [12.4, H - 0.5, -17], [FX, 3.0, FZ]], 0.022, { seg: 30 });
      // the ferry's own landing: a hut with the timetable and the bell to call her
      const HX = 17.4, HZ = -6.6;
      s.box("#6a4a34", HX, 0.8, HZ, 1.2, 1.6, 1.0); s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#3a4a5a", { p: [HX, 1.86, HZ], s: [1.5, 0.6, 1.3], r: [0, PI / 4, 0] });
      s.box(LIT[1], HX, 0.95, HZ + 0.51, 0.5, 0.42, 0.02, { glow: true }); s.box("#e8dcc0", HX - 0.9, 1.0, HZ + 0.5, 0.5, 0.6, 0.03); for (let k = 0; k < 4; k++) s.box("#5a5a6a", HX - 0.9, 1.16 - k * 0.1, HZ + 0.52, 0.36, 0.025, 0.01);
      s.cyl(IRON, [HX + 0.85, 0, HZ + 0.4], [HX + 0.85, 1.7, HZ + 0.4], 0.035, 0.035, { seg: 6 }); s.box(IRON, HX + 0.95, 1.7, HZ + 0.4, 0.24, 0.04, 0.04);
      s.lathe(GOLD, [[0.001, 0], [0.13, 0], [0.1, 0.07], [0.07, 0.22], [0.001, 0.24]], { p: [HX + 1.05, 1.44, HZ + 0.4], seg: 12 });
      // reeds, a punt drawn up, gravel
      for (let x = 0.3; x < L; x += 0.35 + q() * 0.3) { if (Math.abs(x - 8.9) < 1.2) continue; for (let k = 0; k < 3; k++) s.cone(["#4a6a3a", "#5a7a44"][k % 2], [x + k * 0.05, 0, -6.35], [x + k * 0.07, 0.4 + q() * 0.3, -6.4], 0.02, { seg: 4 }); }
      s.lathe("#6a4a30", [[0.001, -0.14], [0.32, -0.1], [0.38, 0.06], [0.34, 0.1], [0.001, 0.0]], { p: [22.0, 0.12, -6.4], s: [2.4, 1, 0.7], seg: 14 });
      for (let k = 0; k < 28; k++) pl.box(["#6a6660", "#a8a090"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // landing stages of tarred timber on posts, planks across; a coil of rope on the upper ones
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, C } = B, n = Math.max(2, Math.round((b - a) / 1.1)), st = (b - a - 0.2) / n;
      for (let i = 0; i <= n; i++) { const x = a + 0.1 + st * i; for (const z of [zb + 0.1, zf - 0.1]) s.cyl(C[0], [x, y0, z], [x, y - 0.1, z], 0.07, 0.07, { seg: 8 }); }
      s.box(C[1], (a + b) / 2, y - 0.12, (zf + zb) / 2, b - a, 0.1, zd);
      for (let x = a; x < b - 0.01; x += 0.24) s.box(q() < 0.5 ? C[2] : mix(C[2], "#3a2a22", 0.2), x + 0.12, y - 0.035, (zf + zb) / 2, 0.22, 0.07, zd + 0.06);
      if (l.h === 2) for (let j = 0; j < 3; j++) s.add(new T.TorusGeometry(0.16 - j * 0.03, 0.035, 5, 12), "#c8b48a", { p: [b - 0.4, y + 0.03 + j * 0.05, zb + 0.3], r: [PI / 2, 0, 0] });
    },
    // the ferry, across and back on the current: a platform on two boats, a hut, a lantern, the rope up to the
    // pulley on the cable, which runs along it
    live(group) {
      const m = new Solid();
      for (const d of [-0.55, 0.55]) m.lathe("#5a3a2a", [[0.001, -0.18], [0.3, -0.12], [0.34, 0.06], [0.3, 0.1], [0.001, 0.0]], { p: [0, 0.05, d], s: [3.2, 1, 0.9], seg: 14 });
      m.box("#9a7a54", 0, 0.24, 0, 2.6, 0.08, 1.8); for (let x = -1.2; x < 1.3; x += 0.2) m.box("#7a5a3a", x, 0.29, 0, 0.02, 0.02, 1.8);
      m.box("#e8dcc0", 0.6, 0.62, -0.3, 0.8, 0.7, 0.7); m.box("#8a2c34", 0.6, 1.02, -0.3, 0.96, 0.08, 0.86); m.box(LIT[0], 0.6, 0.66, 0.06, 0.4, 0.3, 0.02, { glow: true });
      for (const x of [-1.25, 1.25]) for (const z of [-0.85, 0.85]) m.cyl("#d8d0bc", [x, 0.28, z], [x, 0.66, z], 0.02, 0.02, { seg: 4 });
      m.box("#d8d0bc", 0, 0.66, 0.85, 2.5, 0.03, 0.03); m.box("#d8d0bc", 0, 0.66, -0.85, 2.5, 0.03, 0.03);
      m.cyl(IRON, [-0.8, 0.28, 0], [-0.8, 1.6, 0], 0.03, 0.03, { seg: 5 }); m.box("#fff0b8", -0.8, 1.7, 0, 0.16, 0.2, 0.16, { glow: true });
      const boat = toyGroup(m, "#9a9cc4");
      const p = new Solid(); p.add(new T.CylinderGeometry(0.16, 0.16, 0.06, 14), IRON, { r: [PI / 2, 0, 0] }); p.box(IRON, 0, -0.2, 0, 0.04, 0.4, 0.04);
      const pulley = toyGroup(p, "#9a9cc4");
      const rope = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 4), new T.MeshBasicMaterial({ color: "#c8b48a" }));
      const g = new T.Group(); g.add(boat, pulley, rope); group.add(g);
      const A = [6.0, 4.3, -7.4], Bf = [17.0, 3.0, -24.0];
      return (f, cx, LEN) => {
        keepTint(boat, f); keepTint(pulley, f);
        g.position.x = Math.floor((cx - 4) / LEN + 0.5) * LEN;
        const c = Math.cos(f.t * 0.12), u = (1 - c) / 2, k = 0.1 + u * 0.78, cxp = A[0] + (Bf[0] - A[0]) * k, cyp = A[1] + (Bf[1] - A[1]) * k - Math.sin(k * PI) * 0.5, czp = A[2] + (Bf[2] - A[2]) * k;
        boat.position.set(cxp + 2.6, 0.02 + Math.sin(f.t * 1.3) * 0.03, czp + 0.6); boat.rotation.y = 0.5 + Math.sin(f.t * 0.12) * 0.25; boat.scale.setScalar(1.3);
        pulley.position.set(cxp, cyp, czp);
        const dx = cxp - (cxp + 0.6), dy = cyp - 1.8, dz = czp - (czp + 0.4), len = Math.hypot(dx, dy, dz);
        rope.position.set(cxp + 1.3, (cyp + 1.8) / 2, czp + 0.3); rope.scale.y = len; rope.lookAt(cxp, cyp, czp); rope.rotateX(PI / 2);
      };
    },
  },

  /* ------------------------------------------------------------ 110: Aggstein Castle */
  // a robber knight's castle strung along a ridge high over the river, two keeps on two rocks, and at its end the
  // Rose Garden: a ledge of the cliff with roses on it where nobody would choose to stand. Down on the road the
  // striped toll bar he lowers across it, his coat of arms, his money chest
  aggstein: {
    fog: "#1c2236", ground: "#6c6a66", sky: [[0, "#04050e"], [0.45, "#0e1428"], [0.8, "#262e48"], [1, "#4c5470"]], halo: "#ffd894", ledge: ["#5c6070", "#6e7284", "#8a8e9c"], city: false, near: "#2a3040",
    lamp(s, x, z) {
      s.box("#6a6c7a", x, 0.7, z, 0.36, 1.4, 0.36); s.box("#7c7e8c", x, 1.44, z, 0.44, 0.1, 0.44);
      s.lathe(IRON, [[0.001, 0], [0.16, 0], [0.2, 0.1], [0.14, 0.14], [0.001, 0.14]], { p: [x, 1.5, z], seg: 10 });
      s.cone("#ff9a3c", [x, 1.6, z], [x, 2.06, z], 0.13, { seg: 7, glow: true }); s.cone("#ffe08a", [x, 1.6, z], [x, 1.86, z], 0.07, { seg: 6, glow: true });
    },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -20, z1: -32, W: ["#18283e", "#2c4462", "#44607e"], hills: [[6, -34, 10, 3.4, "#1a2a30"], [22, -35, 12, 4.2, "#18262e"]], lights: 6 });
      // the ridge: a long rock, steep at the front
      const top = (x) => 1.4 + 1.2 * Math.exp(-(((x - 9.2) / 3.6) ** 2)) + 1.0 * Math.exp(-(((x - 18.2) / 3.2) ** 2));
      s.ball("#262a38", 13.4, 0, -12.6, [14, 3.6, 4.4]);
      rockFace(s, q, 0.2, L - 0.1, top, -8.2, 0.7);
      // the castle along it: a long wall with crenels between two keeps, the hall's roof, its lit windows
      const Z = -10.6, STN = "#9c968a", STL = "#b4ae9e";
      wall(s, q, 7.4, 19.6, top(13.4) - 0.6, top(13.4) + 0.9, Z + 0.6, 0.5, STN);
      s.box("#8a847a", 13.4, top(13.4) + 1.0, Z - 0.1, 4.8, 1.6, 1.4); s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#4a3a48", { p: [13.4, top(13.4) + 2.2, Z - 0.1], s: [5.1, 0.9, 1.7], r: [0, PI / 4, 0] });
      for (let x = 11.6; x < 15.4; x += 0.7) { const lit = q() < 0.6; s.box(lit ? LIT[Math.floor(q() * 3)] : OFF, x, top(13.4) + 1.2, Z + 0.62, 0.18, 0.34, 0.03, { glow: lit }); }
      for (const [x, h, w] of [[9.2, 2.0, 1.4], [18.2, 1.8, 1.3]]) {
        const y = top(x) - 0.3;
        s.box(STN, x, y + h / 2, Z, w, h, w); crenels(s, x - w / 2, x + w / 2, y + h, Z + w / 2, STL, 0.3);
        s.box(LIT[1], x, y + h * 0.7, Z + w / 2 + 0.01, 0.16, 0.34, 0.03, { glow: true }); s.box(OFF, x - 0.3, y + h * 0.4, Z + w / 2 + 0.01, 0.1, 0.24, 0.03);
        s.cyl(IRON, [x, y + h + 0.2, Z], [x, y + h + 1.1, Z], 0.015, 0.015, { seg: 4 }); s.box("#c0303a", x + 0.24, y + h + 0.95, Z, 0.44, 0.26, 0.01); s.box(WHITE, x + 0.24, y + h + 0.95, Z + 0.006, 0.12, 0.26, 0.01);
      }
      // the Rose Garden: a ledge of the cliff jutting out past the last keep, roses on it, a little iron gate
      const RX = 22.4, RY = top(RX) + 0.1, RZ = -8.6;
      s.box("#5c6070", RX, RY - 0.25, RZ, 2.4, 0.5, 1.4); for (let i = 0; i < 8; i++) pebble(s, q, ROCK[i % 4], RX - 1.1 + i * 0.32, RY - 0.6, RZ + 0.5, 0.3);
      for (let i = 0; i < 9; i++) { const x = RX - 1.0 + (i % 5) * 0.48, z = RZ - 0.3 + Math.floor(i / 5) * 0.5; dot(s, "#2f6a3a", x, RY + 0.15, z, [0.2, 0.16, 0.18]); for (let k = 0; k < 3; k++) dot(s, ["#e8415a", "#c8203a", "#ff6f8f"][k], x - 0.08 + k * 0.08, RY + 0.3, z + 0.12, 0.06); }
      for (let i = 0; i < 5; i++) s.cyl(IRON, [RX - 1.3, RY, RZ - 0.6 + i * 0.3], [RX - 1.3, RY + 0.6, RZ - 0.6 + i * 0.3], 0.012, 0.012, { seg: 4 }); s.box(IRON, RX - 1.3, RY + 0.58, RZ, 0.02, 0.03, 1.3);
      // down on the road, by the gate's foot: his coat of arms on a shield, and his money chest with its padlock
      const SX = 12.6, SZ = -6.9;
      s.box("#7a7e8c", SX, 0.7, SZ, 2.4, 1.4, 0.8); crenels(s, SX - 1.2, SX + 1.2, 1.4, SZ, "#8a8e9c", 0.3);
      s.add(new T.CylinderGeometry(0.4, 0.4, 0.06, 3), "#c0303a", { p: [SX, 0.82, SZ + 0.43], r: [PI / 2, 0, PI], s: [1, 1, 1.3] });
      s.box(WHITE, SX, 0.86, SZ + 0.47, 0.5, 0.1, 0.01); s.box(GOLD, SX, 0.86, SZ + 0.48, 0.1, 0.5, 0.01);
      s.box("#7a4a2a", SX + 1.8, 0.22, SZ + 0.4, 0.7, 0.44, 0.46); s.box(GOLD, SX + 1.8, 0.22, SZ + 0.64, 0.74, 0.06, 0.02); s.box(GOLD, SX + 1.8, 0.46, SZ + 0.4, 0.74, 0.04, 0.5); s.box(IRON, SX + 1.8, 0.3, SZ + 0.66, 0.12, 0.14, 0.04);
      for (let i = 0; i < 6; i++) s.cyl(GOLD, [SX + 1.5 + i * 0.1, 0.46, SZ + 0.3 + (i % 2) * 0.1], [SX + 1.5 + i * 0.1, 0.5, SZ + 0.3 + (i % 2) * 0.1], 0.05, 0.05, { seg: 10 });
      // the toll bar, raised for now: a striped boom on a post with its counterweight
      const BX = 15.6, BZ = -6.2;
      s.cyl("#3a3440", [BX, 0, BZ], [BX, 1.1, BZ], 0.09, 0.08, { seg: 8 });
      for (let i = 0; i < 8; i++) s.cyl(i % 2 ? WHITE : "#c0303a", [BX + 0.1 + Math.cos(1.1) * i * 0.32, 1.05 + Math.sin(1.1) * i * 0.32, BZ], [BX + 0.1 + Math.cos(1.1) * (i + 1) * 0.32, 1.05 + Math.sin(1.1) * (i + 1) * 0.32, BZ], 0.06, 0.06, { seg: 8 });
      s.box(IRON, BX - 0.3, 0.86, BZ, 0.36, 0.36, 0.3);
      // the road: old cobbles, ferns at the rock's foot
      for (let x = 0.3; x < L; x += 0.6 + q() * 0.5) { if (under(x, -0.4)) continue; const z = -6.5 - q() * 0.3; for (let k = 0; k < 4; k++) s.cone(q() < 0.5 ? "#3f6a3e" : "#4a7a44", [x + (k - 1.5) * 0.05, 0, z], [x + (k - 1.5) * 0.09, 0.18 + q() * 0.14, z], 0.03, { seg: 4 }); }
      for (let k = 0; k < 24; k++) pl.box(["#5a5a60", "#7a7a80"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.01, 0.12, { r: [0, q() * 3, 0] });
    },
    // the outer bailey's walls: grey stone, crenels along the upper ones, an arrow slit or two
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, block, slab, C } = B;
      block(a, b, y0, y - 0.06); slab(a - 0.04, b + 0.04, y, C[2], 0.1);
      if (l.h === 2) crenels(s, a, b, y, zb + 0.12, C[1], 0.34);
      else for (let x = a + 0.6; x < b - 0.4; x += 1.4) s.box(OFF, x, y * 0.5, zf + 0.0, 0.08, 0.3, 0.03);
    },
  },
};

export const GROUND_D2 = {
  // a path of beaten earth and stones under the ruin
  minstrel: (x, N, q) => {
    x.fillStyle = "#4e4a44"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1100; i++) { const a = q(); x.fillStyle = a < 0.4 ? "rgba(110,104,92,.55)" : a < 0.75 ? "rgba(70,92,60,.45)" : "rgba(40,38,36,.5)"; x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 12, 2 + q() * 6, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 60; i++) { x.fillStyle = mix("#8a8476", "#5a5650", q()); x.beginPath(); x.ellipse(q() * N, q() * N, 8 + q() * 12, 6 + q() * 8, q() * 3, 0, TAU); x.fill(); }
  },
  // a vineyard track: pale dust, leaves and fallen grapes
  weissenkirchen: (x, N, q) => {
    x.fillStyle = "#6e644e"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1300; i++) { const a = q(); x.fillStyle = a < 0.4 ? "rgba(150,136,100,.45)" : a < 0.8 ? "rgba(70,100,52,.4)" : "rgba(50,44,32,.4)"; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 10, 2 + q() * 5, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = ["#e0d070", "#3f7a3e", "#c8b860"][i % 3]; x.beginPath(); x.arc(q() * N, q() * N, 2.5 + q() * 2, 0, TAU); x.fill(); }
  },
  // churned earth after the harvest, wet with rain, purple where grapes fell
  buckets: (x, N, q) => {
    x.fillStyle = "#54483a"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1200; i++) { const a = q(); x.fillStyle = a < 0.45 ? "rgba(120,104,80,.5)" : a < 0.8 ? "rgba(80,60,90,.35)" : "rgba(40,34,28,.5)"; x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 11, 2 + q() * 5, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 14; i++) { x.fillStyle = "rgba(110,130,170,.3)"; x.beginPath(); x.ellipse(q() * N, q() * N, 18 + q() * 30, 6 + q() * 9, 0, 0, TAU); x.fill(); }
  },
  // gravel down to the ferry
  cableferry: (x, N, q) => {
    x.fillStyle = "#5c5850"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 2400; i++) { x.fillStyle = mix("#a8a090", "#6a665e", q()); x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 4, 2 + q() * 3, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 12; i++) { x.fillStyle = "rgba(170,195,230,.14)"; x.beginPath(); x.ellipse(q() * N, q() * N, 16 + q() * 30, 5 + q() * 9, 0, 0, TAU); x.fill(); }
  },
  // the castle road: big old cobbles, rain lying in them
  aggstein: (x, N, q) => {
    x.fillStyle = "#3a3a40"; x.fillRect(0, 0, N, N);
    const R = 10, h = N / R;
    for (let r = 0; r < R; r++) { let px = -((r % 2) * 26); while (px < N) { const w = 42 + q() * 24; x.fillStyle = mix("#7a7a80", "#55555c", q()); x.beginPath(); x.roundRect(px + 3, r * h + 3, w - 6, h - 6, 12); x.fill(); px += w; } }
    for (let i = 0; i < 14; i++) { x.fillStyle = "rgba(90,110,150,.4)"; x.beginPath(); x.ellipse(q() * N, q() * N, 18 + q() * 30, 6 + q() * 10, 0, 0, TAU); x.fill(); }
  },
};
