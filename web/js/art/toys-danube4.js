// LAMPLIT TOYS, down the Danube, levels 116 to 120, Linz and the lakes: Linz Main Square, The Dragon Grotto Train,
// St. Florian's Organ (a hall: its snow stays outside, drifting past its windows), The Green Pottery Town and The
// Lake Castle, where the Lake Serpent rises. Each is built from the game's toy pieces (toys-danube-kit.js) and one
// landmark of its own. Merged into toys-places.js.
import {
  T, Solid, mix, PI, TAU, chip, BARK, WOOD, DARKWOOD, IRON, MOSS, fir, oak, lanternPost, danube, orb, crown, pane, lampLite, parkTree, toyGroup, keepTint, balustrade, track,
  GOLD, LIT, OFF, WHITE, dot, pebble, tower, crenels, wall, onion, mountain, gable, snowBeyond,
} from "./toys-danube-kit.js";
import { baroqueLamp, front } from "./toys-danube3.js";

const ROCK = ["#5c6070", "#6a6e80", "#4e5262", "#767a8c"], GREEN = "#2f8a5a", GREEN2 = "#1f6a44";
// a jug of the green-and-white pottery: bands of the two round a fat belly, a spout and a handle
function jug(s, x, y, z, k = 1) {
  const P = [[0.001, 0], [0.2, 0], [0.3, 0.18], [0.32, 0.36], [0.24, 0.58], [0.14, 0.7], [0.16, 0.82], [0.001, 0.82]].map(([a, b]) => [a * k, b * k]);
  s.lathe(WHITE, P, { p: [x, y, z], seg: 14 });
  for (let i = 0; i < 6; i++) { const y0 = (0.06 + i * 0.11) * k, r = (i < 3 ? 0.27 + i * 0.02 : 0.32 - (i - 2) * 0.05) * k; s.cyl(GREEN, [x, y + y0, z], [x, y + y0 + 0.05 * k, z], r * 1.02, r * 1.02, { seg: 14 }); }
  s.cone(WHITE, [x + 0.14 * k, y + 0.72 * k, z], [x + 0.26 * k, y + 0.82 * k, z], 0.06 * k, { seg: 6 });
  s.tube(GREEN, [[x - 0.14 * k, y + 0.72 * k, z], [x - 0.36 * k, y + 0.6 * k, z], [x - 0.3 * k, y + 0.3 * k, z]], 0.03 * k, { seg: 8 });
}
// a plate on a wall, its green rim and a green flower in the middle
const plate = (s, x, y, z, r = 0.2) => { s.add(new T.CylinderGeometry(r, r, 0.03, 16), WHITE, { p: [x, y, z], r: [PI / 2, 0, 0] }); s.ring(GREEN, x, y, z + 0.02, r * 0.86, r * 0.06); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; dot(s, GREEN, x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, z + 0.02, [r * 0.14, r * 0.14, 0.01]); } };

export const PLACES_D4 = {
  /* ------------------------------------------------------------ 116: Linz Main Square */
  // the big square of Linz: in its middle the white column, clouds and saints wound round it up to a golden sun;
  // round it the baroque fronts; and behind the town, on its mountain, the pilgrims' church with its two towers and the
  // little tram that climbs up to it, lit, going up and coming down all evening
  linz: {
    fog: "#1e2440", ground: "#8a8680", sky: [[0, "#050818"], [0.45, "#121a3a"], [0.8, "#2c3866"], [1, "#5c6894"]], halo: "#ffe2a0", ledge: ["#9a8a7a", "#ae9e8c", "#e0d4c0"], city: false, near: "#3a3a5a",
    lamp(s, x, z) { baroqueLamp(s, x, z, "#2a2c44"); },
    build(s, pl, q, { L, under }) {
      // the mountain behind the town, the church on top, the tram's track up its side
      const MX = 1.6, MZ = -22.0, CY = 3.0, CZ0 = -21.4;
      s.ball("#1e2a3e", MX, -0.4, MZ, [8.0, 3.6, 4.6]);
      for (let i = 0; i < 18; i++) { const a = q() * PI, r = q(); fir(s, q, MX + Math.cos(a) * 8.4 * r, MZ + 2.6 + r, 0.8 + q() * 0.6, "#18302a"); }
      s.box("#e8e0cc", MX, CY + 0.3, CZ0, 1.2, 0.6, 0.7); s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#4a6a7a", { p: [MX, CY + 0.76, CZ0], s: [1.3, 0.34, 0.8], r: [0, PI / 4, 0] });
      for (const d of [-1, 1]) { s.box("#e8e0cc", MX + d * 0.66, CY + 0.5, CZ0 + 0.12, 0.34, 1.0, 0.34); onion(s, MX + d * 0.66, CY + 1.0, CZ0 + 0.12, 0.17, "#4a8a78"); s.box(LIT[1], MX + d * 0.66, CY + 0.66, CZ0 + 0.3, 0.09, 0.18, 0.02, { glow: true }); }
      const way = [[8.0, 0.2, -19.2], [6.6, 1.0, -18.74], [5.2, 1.8, -18.85], [3.8, 2.5, -19.44], [2.4, 3.0, -20.41]];
      s.tube("#8a8fb8", way, 0.03, { seg: 30 }); s.tube("#4a3428", way.map(([x, y, z]) => [x, y - 0.06, z + 0.06]), 0.05, { seg: 30 });
      // the square's fronts, behind the arcades; a gap in them for the column
      front(s, q, -0.2, 6.6, -11.0, 1.9, "#d8c098", { lit: 0.55, roof: "#4a3a4a" });
      front(s, q, 14.8, L + 0.2, -10.6, 2.4, "#c8a8a0", { lit: 0.55, roof: "#4a3a4a" });
      front(s, q, 6.6, 14.8, -13.2, 2.0, "#e8dcc4", { lit: 0.7, roof: "#4a3a4a" });
      // the column: a stepped plinth with its railing, the shaft, the clouds wound round it, three saints, the sun
      const CX = 10.6, CZ = -7.6;
      for (const [r, h] of [[1.1, 0.3], [0.9, 0.6], [0.7, 0.9]]) s.box(WHITE, CX, h - 0.15, CZ, r * 2, 0.3, r * 2);
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.cyl(IRON, [CX + Math.cos(a) * 1.2, 0, CZ + Math.sin(a) * 1.2], [CX + Math.cos(a) * 1.2, 0.5, CZ + Math.sin(a) * 1.2], 0.015, 0.015, { seg: 4 }); }
      s.ring(IRON, CX, 0.5, CZ, 1.2, 0.015, { r: [PI / 2, 0, 0] });
      s.box("#ece6d6", CX, 1.2, CZ, 1.0, 0.6, 1.0);
      s.cyl("#f4f0e4", [CX, 1.5, CZ], [CX, 4.6, CZ], 0.24, 0.18, { seg: 12 });
      for (let i = 0; i < 22; i++) { const u = i / 22, a = u * TAU * 2.4, y = 1.7 + u * 2.7, r = 0.34 + 0.18 * Math.sin(u * PI); dot(s, i % 4 ? "#f4f0f8" : "#e4e8f4", CX + Math.cos(a) * r, y, CZ + Math.sin(a) * r, [0.24, 0.17, 0.2]); }
      for (const [a, y] of [[0.6, 2.0], [2.6, 2.9], [4.6, 3.7]]) { const x = CX + Math.cos(a) * 0.5, z = CZ + Math.sin(a) * 0.5; s.lathe("#f0ece0", [[0.001, 0], [0.12, 0], [0.09, 0.2], [0.06, 0.34], [0.001, 0.36]], { p: [x, y, z], seg: 8 }); orb(s, "#f0ece0", x, y + 0.44, z, 0.07); s.ring(GOLD, x, y + 0.56, z, 0.07, 0.012, { r: [PI / 2, 0, 0] }); }
      // the sun on top: a gilt triangle in a burst of rays
      s.add(new T.CircleGeometry(0.34, 3), GOLD, { p: [CX, 4.96, CZ + 0.02], r: [0, 0, PI / 2] });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, l = i % 2 ? 0.42 : 0.62; s.box(GOLD, CX + Math.cos(a) * l / 2, 4.9 + Math.sin(a) * l / 2, CZ, l, 0.04, 0.03, { r: [0, 0, a], glow: i % 4 === 0 }); }
      dot(s, "#fff0b0", CX, 4.9, CZ + 0.05, 0.08, { glow: true });
      // market things about the square: a gingerbread stall, sacks, a bench
      s.box("#8a4a38", 18.0, 0.5, -6.4, 1.4, 1.0, 0.8); for (let i = 0; i < 6; i++) s.box(i % 2 ? "#e8dcc0" : "#c0303a", 17.5 + i * 0.2, 1.1, -6.0, 0.2, 0.04, 0.5, { r: [0.5, 0, 0] });
      for (let i = 0; i < 5; i++) s.add(new T.CylinderGeometry(0.1, 0.1, 0.02, 4), "#a8642c", { p: [17.5 + i * 0.25, 0.62, -5.98], r: [PI / 2, PI / 4, 0] });
      s.box(LIT[1], 18.0, 0.7, -5.99, 1.1, 0.2, 0.02, { glow: true });
      for (let k = 0; k < 24; k++) pl.box(["#8a8680", "#a8a49c"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.01, 0.12, { r: [0, q() * 3, 0] });
    },
    // arcades round the square: pale stone arches, a balcony with an iron rail over them
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, block, slab, C } = B;
      block(a, b, y0, y - 0.08); slab(a - 0.06, b + 0.06, y, C[2], 0.12);
      if (l.h === 1) for (let x = a + 0.6; x < b - 0.4; x += 1.0) { s.box(OFF, x, y * 0.42, zf + 0.0, 0.5, y * 0.84 - 0.1, 0.03); s.add(new T.CircleGeometry(0.25, 10, 0, PI), OFF, { p: [x, y * 0.84 - 0.05, zf + 0.0] }); if (q() < 0.4) s.box(LIT[1], x, y * 0.42, zf + 0.01, 0.3, 0.4, 0.02, { glow: true }); }
      else { s.box(IRON, (a + b) / 2, y + 0.34, zb + 0.08, b - a, 0.03, 0.03); for (let x = a + 0.06; x < b; x += 0.14) s.cyl(IRON, [x, y, zb + 0.08], [x, y + 0.34, zb + 0.08], 0.01, 0.01, { seg: 4 }); }
    },
    // the tram, up the mountain to the church and down again
    live(group) {
      const m = new Solid();
      m.box("#e8dcc0", 0, 0.22, 0, 0.9, 0.36, 0.42); m.box("#2f5a8a", 0, 0.1, 0, 0.94, 0.12, 0.44); m.box("#3a3a4a", 0, 0.44, 0, 1.0, 0.06, 0.48);
      for (let i = -1; i <= 1; i++) m.box(LIT[0], i * 0.28, 0.26, 0.215, 0.2, 0.16, 0.01, { glow: true });
      m.box("#fff0b8", 0.46, 0.2, 0, 0.02, 0.08, 0.08, { glow: true }); m.cyl(IRON, [0, 0.46, 0], [0.1, 0.72, 0], 0.01, 0.01, { seg: 4 });
      const trams = [0, 1, 2].map(() => { const t = toyGroup(m, "#9a9cc4"); group.add(t); return t; });
      const P = [[8.0, 0.2, -19.05], [6.6, 1.0, -18.59], [5.2, 1.8, -18.7], [3.8, 2.5, -19.29], [2.6, 2.94, -20.1]];
      const at = (u) => { const f = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), k = f - i, A = P[i], B = P[i + 1]; return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k, Math.atan2(B[1] - A[1], Math.abs(B[0] - A[0]))]; };
      return (f, cx, LEN) => trams.forEach((t, j) => {
        keepTint(t, f);
        const u = (1 - Math.cos(f.t * 0.09)) / 2, [x, y, z, tilt] = at(u);
        t.position.set((Math.floor(cx / LEN) + j - 1) * LEN + x, y + 0.04, z); t.rotation.z = -tilt * 0.6; t.scale.setScalar(1.4);
      });
    },
  },

  /* ------------------------------------------------------------ 117: The Dragon Grotto Train */
  // on the hilltop over the town, a little railway through a fairy-tale grotto: its engine is a green dragon with
  // glowing eyes and a puff of fire, its carriages his scaly back; it runs along its trestle and into the mouth of the
  // grotto, where the lights are coloured and the dwarves are at work
  grotto: {
    fog: "#1c1a34", ground: "#6a6470", sky: [[0, "#060414"], [0.45, "#141030"], [0.8, "#2c2458"], [1, "#56487e"]], halo: "#ffd890", ledge: ["#5c5470", "#6e6684", "#8a7aa0"], city: false, near: "#2a2a44",
    lamp(s, x, z) { lanternPost(s, x, z, 2.0); },
    build(s, pl, q, { L, under }) {
      // the town far below and behind: lights in the dark, the river's glint
      danube(s, q, L, { z0: -22, z1: -34, W: ["#14224a", "#243c74", "#3a5a90"], hills: [[6, -36, 10, 3.0, "#1a1a34"], [22, -36, 12, 3.6, "#18182e"]], lights: 22 });
      // the grotto's hill: rocks heaped high, a mouth in them lit from inside in red, green and blue
      const GX = 10.6, top = (x) => 0.6 + 2.8 * Math.exp(-(((x - 12.4) / 5.4) ** 2));
      s.ball("#2a2638", 12.4, 0, -11.6, [9.0, 3.8, 4.0]);
      for (let x = 4.0; x < 21.4; x += 0.46) { const h = top(x); for (let y = 0.15; y < h; y += 0.44) { if (Math.abs(x - GX) < 1.0 && y > 1.0 && y < 3.2) continue; pebble(s, q, ["#5c5470", "#6a6280", "#4e4862", "#766e8c"][Math.floor(q() * 4)], x + (q() - 0.5) * 0.3, y, -7.4 - y * 0.6 - q() * 0.3, 0.36 + q() * 0.16); } }
      s.box("#0a0814", GX, 2.1, -8.4, 1.8, 2.2, 0.2); s.add(new T.CircleGeometry(0.9, 16, 0, PI), "#0a0814", { p: [GX, 3.2, -8.3] });
      for (const [dx, dy, c] of [[-0.5, 1.4, "#ff5a6a"], [0.4, 2.0, "#5aff9a"], [-0.2, 2.7, "#6a8aff"], [0.5, 1.2, "#ffd24a"]]) { dot(s, c, GX + dx, dy, -8.25, 0.16, { glow: true }); }
      s.add(new T.TorusGeometry(0.95, 0.12, 6, 16, PI), "#8a7aa0", { p: [GX, 3.2, -8.1] }); for (const d of [-1, 1]) s.box("#8a7aa0", GX + d * 0.95, 2.1, -8.1, 0.24, 2.2, 0.24);
      s.box("#e8dcc0", GX, 4.5, -8.1, 1.8, 0.4, 0.06); for (let i = 0; i < 6; i++) s.box(["#c0303a", "#2f8a5a", "#3a5a9a"][i % 3], GX - 0.7 + i * 0.28, 4.5, -8.06, 0.16, 0.2, 0.02);
      // the trestle the dragon runs along, from the left to the grotto's mouth
      const TY = 1.6, TZ = -7.6;
      track(s, -0.2, GX, TY, TZ, "#c8c0d8");
      for (let x = 0.2; x < GX; x += 1.2) for (const d of [-0.3, 0.3]) s.cyl(DARKWOOD, [x, 0, TZ + d], [x, TY, TZ + d], 0.05, 0.05, { seg: 5 });
      // dwarves at the grotto: red caps, white beards, one with a lantern and one with a pick
      for (const [x, z, t] of [[12.6, -7.0, 0], [13.4, -6.8, 1], [8.4, -6.5, 2]]) {
        s.cyl(["#3a5a9a", "#6a4a2a", "#2f6a3a"][t], [x, 0, z], [x, 0.36, z], 0.14, 0.11, { seg: 8 }); orb(s, "#f0d0b0", x, 0.46, z, 0.09); dot(s, WHITE, x + 0.04, 0.38, z + 0.06, [0.08, 0.1, 0.05]); s.cone("#c0303a", [x, 0.52, z], [x - 0.05, 0.8, z], 0.1, { seg: 8 });
        if (t === 0) { s.cyl(IRON, [x + 0.14, 0.3, z], [x + 0.2, 0.5, z], 0.01, 0.01, { seg: 4 }); s.box("#ffd27a", x + 0.2, 0.44, z, 0.08, 0.1, 0.08, { glow: true }); }
        if (t === 1) { s.cyl(DARKWOOD, [x + 0.1, 0.3, z], [x + 0.26, 0.66, z], 0.015, 0.015, { seg: 4 }); s.box(IRON, x + 0.26, 0.68, z, 0.2, 0.04, 0.04, { r: [0, 0, 0.4] }); }
      }
      // mushrooms that glow, crystals in the rock
      for (const [x, z, h, c] of [[7.2, -6.4, 0.4, "#c84a5a"], [7.6, -6.3, 0.26, "#e8a030"], [14.4, -6.6, 0.34, "#c84a5a"], [16.2, -6.4, 0.3, "#8a5ad8"], [19.0, -6.6, 0.42, "#c84a5a"]]) { s.cyl("#f0e6d0", [x, 0, z], [x, h, z], h * 0.16, h * 0.12, { seg: 6 }); s.lathe(c, [[0.001, h], [h * 0.62, h * 0.96], [h * 0.5, h * 1.22], [0.001, h * 1.34]], { p: [x, 0, z], seg: 10 }); s.lathe("#ffe7a8", [[0.001, h * 0.96], [h * 0.5, h * 0.95], [0.001, h * 0.99]], { p: [x, 0, z], seg: 10, glow: true }); }
      for (const [x, y, z, c] of [[14.8, 1.8, -8.6, "#8affea"], [16.4, 1.2, -8.2, "#c88aff"], [6.4, 1.0, -8.0, "#8affea"], [17.6, 2.2, -9.0, "#ffd24a"]]) s.cone(c, [x, y, z], [x + 0.1, y + 0.5, z + 0.1], 0.12, { seg: 5, glow: true });
      for (let k = 0; k < 24; k++) pl.box(["#5a5464", "#7a7484"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.01, 0.12, { r: [0, q() * 3, 0] });
    },
    // rock shelves of the grotto, purple stone, crystals on their fronts; the station's platform of planks
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, block, slab, C } = B;
      if (k === 2 || k === 3) { for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 3) for (const z of [zb + 0.1, zf - 0.1]) s.cyl("#6a4a3a", [x, y0, z], [x, y - 0.05, z], 0.05, 0.045, { seg: 6 }); for (let x = a; x < b - 0.01; x += 0.22) s.box(q() < 0.5 ? "#9a7a5a" : "#8a6a4a", x + 0.11, y - 0.04, mid, 0.2, 0.07, zd + 0.06); return; }
      block(a, b, y0, y - 0.06); slab(a - 0.04, b + 0.04, y, C[2], 0.1);
      for (let x = a + 0.4; x < b - 0.2; x += 0.9) if (q() < 0.6) s.cone(["#8affea", "#c88aff", "#ffd24a"][Math.floor(q() * 3)], [x, y * 0.5, zf + 0.02], [x + 0.06, y * 0.5 + 0.3, zf + 0.1], 0.08, { seg: 5, glow: true });
    },
    // the dragon train: out along the trestle and into the grotto, again and again
    live(group) {
      const head = new Solid(), DR = "#3aa86a", DR2 = "#2a8a54";
      head.box(DR, 0, 0.36, 0, 0.8, 0.5, 0.5); head.cone(DR, [0.4, 0.46, 0], [0.9, 0.5, 0], 0.2, { seg: 8 }); head.box(DR2, 0.6, 0.32, 0, 0.5, 0.1, 0.3);
      for (const d of [-0.14, 0.14]) { head.ball("#ffe24a", 0.42, 0.62, d, 0.07, { glow: true }); head.cone("#e8dcc0", [0.1, 0.62, d], [-0.1, 0.92, d * 1.4], 0.05, { seg: 5 }); }
      head.cone("#ff7a3a", [0.92, 0.42, 0], [1.2, 0.42, 0], 0.08, { seg: 6, glow: true });
      for (let i = 0; i < 4; i++) head.cone("#ffd24a", [-0.3 + i * 0.18, 0.6, 0], [-0.3 + i * 0.18, 0.78, 0], 0.06, { seg: 4 });
      for (const d of [-0.22, 0.22]) head.cyl("#2a2638", [0, 0.12, d], [0, 0.12, d * 1.2], 0.12, 0.12, { seg: 10 });
      const car = new Solid();
      car.box(DR, 0, 0.32, 0, 0.8, 0.36, 0.5); for (let i = 0; i < 3; i++) car.cone("#ffd24a", [-0.24 + i * 0.24, 0.5, 0], [-0.24 + i * 0.24, 0.66, 0], 0.05, { seg: 4 }); car.box("#c0303a", 0, 0.52, 0, 0.6, 0.04, 0.4);
      for (const d of [-0.22, 0.22]) car.cyl("#2a2638", [0, 0.12, d], [0, 0.12, d * 1.2], 0.1, 0.1, { seg: 10 });
      const trains = [0, 1, 2].map(() => { const g = new T.Group(), parts = [toyGroup(head, "#9adcb4"), toyGroup(car, "#9adcb4"), toyGroup(car, "#9adcb4"), toyGroup(car, "#9adcb4")]; parts.forEach((p) => g.add(p)); group.add(g); return { g, parts }; });
      return (f, cx, LEN) => trains.forEach(({ g, parts }, j) => {
        g.position.set((Math.floor(cx / LEN) + j - 1) * LEN, 1.66, -7.6);
        const front = -2 + ((f.t * 1.4) % 16);
        parts.forEach((p, i) => { keepTint(p, f); const x = front - i * 0.92; p.position.set(x, Math.abs(Math.sin(f.t * 8 + i)) * 0.02, 0); p.visible = x > -1 && x < 10.4; });
      });
    },
  },

  /* ------------------------------------------------------------ 118: St. Florian's Organ */
  // the abbey church's great organ, filling its west end: a gilt case on a gallery, towers of silver pipes, angels on
  // top; and right beneath it, behind a grille, the plain stone tomb of the organist who loved it. Snow drifts past the
  // tall windows outside; nothing falls in the church
  florian: {
    fog: "#262038", ground: "#b4a894", sky: [[0, "#141022"], [0.5, "#221a34"], [1, "#30264a"]], halo: "#fff0c0", inside: true, dry: true, hung: true, ledge: ["#8a6a54", "#a0806a", "#e0b850"],
    // a tall brass candle stand
    lamp(s, x, z) { s.lathe(GOLD, [[0.001, 0], [0.2, 0], [0.12, 0.1], [0.05, 0.3], [0.001, 0.32]], { p: [x, 0, z], seg: 10 }); s.cyl(GOLD, [x, 0.3, z], [x, 1.9, z], 0.03, 0.03, { seg: 6 }); s.lathe(GOLD, [[0.001, 0], [0.12, 0.04], [0.14, 0.1], [0.001, 0.1]], { p: [x, 1.88, z], seg: 10 }); s.cyl("#fff6e0", [x, 1.96, z], [x, 2.3, z], 0.05, 0.05, { seg: 8 }); s.cone("#ffe08a", [x, 2.3, z], [x, 2.46, z], 0.04, { seg: 6, glow: true }); },
    build(s, pl, q, { L, under }) {
      // the church's walls: cream, red marble pilasters, the vault's painted sky, tall windows with the snow beyond
      const Z = -7.9;
      s.box("#e8dcc4", L / 2, 3.2, Z, L + 0.4, 6.4, 0.3); s.box("#3a3a6a", L / 2, 6.6, Z + 1.6, L + 0.4, 0.1, 4.0);
      for (let x = 0.9; x < L; x += 2.8) { if (Math.abs(x - 10.8) < 3.8) continue; s.box("#9a3a3a", x, 3.0, Z + 0.18, 0.4, 6.0, 0.1); s.box(GOLD, x, 6.0, Z + 0.24, 0.5, 0.16, 0.1); }
      for (const wx of [2.3, 5.1, 21.3, 24.1]) { s.box("#c8b890", wx, 3.6, Z + 0.16, 1.0, 2.6, 0.05); s.box("#1a2244", wx, 3.6, Z + 0.18, 0.84, 2.44, 0.04); s.box("#c8b890", wx, 3.6, Z + 0.21, 0.04, 2.44, 0.03); for (const y of [2.8, 3.6, 4.4]) s.box("#c8b890", wx, y, Z + 0.21, 0.84, 0.03, 0.03); s.add(new T.CircleGeometry(0.42, 12, 0, PI), "#1a2244", { p: [wx, 4.82, Z + 0.18] }); }
      // the gallery: its balustrade, its dark wood front; the case on it, gilt, five towers of pipes, angels
      const OX = 10.8, GY = 1.7, OZ = Z + 0.5;
      s.box("#4a2e24", OX, GY - 0.2, OZ + 0.7, 7.6, 0.4, 1.4); balustrade(s, OX - 3.8, OX + 3.8, GY, OZ + 1.36, "#e8dcc4", 0.4, 0.2);
      for (const d of [-3.4, -1.6, 1.6, 3.4]) s.cyl("#9a3a3a", [OX + d, 0, OZ + 1.2], [OX + d, GY - 0.4, OZ + 1.2], 0.14, 0.14, { seg: 10 });
      s.box("#3a2418", OX, GY + 1.7, OZ, 7.0, 3.4, 0.6);
      const towers = [[-2.9, 0.9, 2.2], [-1.6, 0.9, 2.7], [0, 1.3, 3.2], [1.6, 0.9, 2.7], [2.9, 0.9, 2.2]];
      for (const [dx, w, h] of towers) {
        const x = OX + dx;
        s.box("#4a2e20", x, GY + h / 2, OZ + 0.32, w + 0.2, h, 0.4);
        const n = Math.round(w / 0.16);
        for (let i = 0; i < n; i++) { const px = x - w / 2 + 0.08 + i * (w - 0.16) / Math.max(1, n - 1), ph = h * (0.55 + 0.4 * Math.sin((i / Math.max(1, n - 1)) * PI)); s.cyl("#d8dce8", [px, GY + 0.3, OZ + 0.56], [px, GY + 0.3 + ph * 0.8, OZ + 0.56], 0.06, 0.06, { seg: 8 }); s.cone("#a8aebc", [px, GY + 0.3, OZ + 0.56], [px, GY + 0.1, OZ + 0.56], 0.06, { seg: 8 }); }
        s.box(GOLD, x, GY + h + 0.06, OZ + 0.4, w + 0.3, 0.14, 0.5); s.box(GOLD, x, GY + 0.22, OZ + 0.4, w + 0.3, 0.1, 0.5);
        for (let i = 0; i < 4; i++) s.box(GOLD, x - w / 2 + 0.12 + i * (w - 0.24) / 3, GY + h - 0.2, OZ + 0.6, 0.08, 0.3, 0.04);
      }
      for (const dx of [-2.9, 0, 2.9]) { const x = OX + dx, y = GY + towers.find((t) => t[0] === dx)[2] + 0.14; orb(s, GOLD, x, y + 0.3, OZ + 0.4, 0.13); s.lathe(GOLD, [[0.001, 0], [0.12, 0], [0.08, 0.3], [0.001, 0.32]], { p: [x, y, OZ + 0.4], seg: 8 }); for (const e of [-1, 1]) s.box(GOLD, x + e * 0.16, y + 0.22, OZ + 0.36, 0.22, 0.12, 0.03, { r: [0, 0, e * 0.5] }); s.cyl(GOLD, [x + 0.1, y + 0.3, OZ + 0.48], [x + 0.32, y + 0.52, OZ + 0.52], 0.02, 0.03, { seg: 5 }); }
      // the tomb beneath it: an arch to the crypt, a grille, the plain sarcophagus, one small lamp, a laurel
      const TX = 10.8, TZ = -7.1;
      s.box("#5a5462", TX, 0.85, TZ - 0.1, 1.6, 1.7, 0.3); s.add(new T.CircleGeometry(0.62, 14, 0, PI), "#14101c", { p: [TX, 1.12, TZ + 0.06] }); s.box("#14101c", TX, 0.56, TZ + 0.06, 1.24, 1.12, 0.02);
      s.box("#8a8698", TX, 0.3, TZ + 0.0, 1.0, 0.42, 0.5); s.box("#9a96a8", TX, 0.56, TZ + 0.0, 1.06, 0.1, 0.56);
      s.ring("#3f7a3e", TX, 0.4, TZ + 0.27, 0.12, 0.025); s.box(GOLD, TX, 0.3, TZ + 0.26, 0.24, 0.06, 0.01);
      s.box("#ffd890", TX + 0.4, 0.8, TZ + 0.1, 0.08, 0.12, 0.08, { glow: true });
      for (let i = -4; i <= 4; i++) s.cyl(IRON, [TX + i * 0.15, 0, TZ + 0.32], [TX + i * 0.15, 1.3 - Math.abs(i) * 0.05, TZ + 0.32], 0.015, 0.015, { seg: 4 }); s.box(IRON, TX, 0.9, TZ + 0.32, 1.3, 0.025, 0.025);
      // pews in the gaps, a choir book on its stand
      for (const [x0, x1] of [[16.8, 18.6]]) for (const z of [-5.8, -6.5]) { s.box("#5a3424", (x0 + x1) / 2, 0.24, z, x1 - x0, 0.06, 0.4); s.box("#4a2a1c", (x0 + x1) / 2, 0.5, z - 0.2, x1 - x0, 0.5, 0.05); for (const x of [x0, x1]) s.box("#4a2a1c", x, 0.32, z, 0.06, 0.64, 0.42); }
      for (let k = 0; k < 20; k++) pl.box(["#c8bca8", "#a89c88"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.3, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the choir stalls: carved dark wood, gilt edges, a candle on each
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab, C } = B;
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, mid, b - a, y - y0, zd - 0.1);
      slab(a - 0.04, b + 0.04, y, "#5a3a2a", 0.08);
      for (let x = a + 0.3; x < b - 0.1; x += 0.6) s.box("#6a4a34", x, (y0 + y) / 2, zf - 0.02, 0.4, (y - y0) * 0.7, 0.03);
      s.box(GOLD, (a + b) / 2, y - 0.02, zf - 0.04, b - a + 0.04, 0.04, 0.06);
      if (l.h === 2) { s.box("#4a2e20", (a + b) / 2, y + 0.3, zb + 0.06, b - a, 0.6, 0.08); for (let x = a + 0.4; x < b - 0.3; x += 1.2) { s.cyl("#fff6e0", [x, y, zb + 0.24], [x, y + 0.26, zb + 0.24], 0.035, 0.035, { seg: 6 }); s.cone("#ffe08a", [x, y + 0.26, zb + 0.24], [x, y + 0.38, zb + 0.24], 0.03, { seg: 5, glow: true }); } }
    },
    // the snow outside, past the tall windows
    live(group) { return snowBeyond(group, [[2.3, 2.4, 4.8, 0.8], [5.1, 2.4, 4.8, 0.8], [21.3, 2.4, 4.8, 0.8], [24.1, 2.4, 4.8, 0.8]], -7.76, 9); },
  },

  /* ------------------------------------------------------------ 119: The Green Pottery Town */
  // a town on a lake where the pottery is green and white, in stripes: jugs as tall as a man by the doors, plates on
  // every wall, and in the town hall's loggia a peal of bells made of the same pottery, which play on the hour
  gmunden: {
    fog: "#1a2640", ground: "#8a8478", sky: [[0, "#040a1a"], [0.45, "#0e1c3a"], [0.8, "#263e66"], [1, "#5a7096"]], halo: "#ffe2a4", ledge: ["#c8b89c", "#dccaa8", "#f0e6d0"], city: false, near: "#2a3a4a",
    lamp(s, x, z) { baroqueLamp(s, x, z, "#1f4a3a"); },
    build(s, pl, q, { L, house, under }) {
      // the lake, the mountain over it, the far shore's lights
      danube(s, q, L, { z0: -11, z1: -30, W: ["#14284a", "#26487a", "#40689a"], hills: [[18, -33, 9, 3.4, "#1a2a3a"], [28, -32, 7, 2.6, "#1c2c3c"]], lights: 8 });
      mountain(s, 5.4, -30, 6.0, 7.0, "#26304a", "#e8eef8");
      // the houses along the shore: pastel, with plates on their walls
      let x = -0.2;
      for (const [w, col] of [[2.6, "#e8c8a8"], [2.2, "#c8d8c0"], [2.8, "#e8dcc0"]]) { house(s, q, x + w / 2, -8.2, w - 0.06, 2.4 + q() * 0.5, 1.8, col, { kind: 1, lit: 0.5, roof: "#5a3a3a", plain: true }); for (let i = 0; i < 2; i++) plate(s, x + 0.6 + i * (w - 1.2), 2.0, -8.15, 0.16); x += w; }
      x = 16.8;
      for (const [w, col] of [[2.4, "#d8c8e0"], [2.6, "#e8d0a8"], [2.4, "#c8d8c0"], [2.4, "#e8c8a8"]]) { if (x > L) break; house(s, q, x + w / 2, -8.2, w - 0.06, 2.4 + q() * 0.5, 1.8, col, { kind: q() < 0.5 ? 0 : 1, lit: 0.5, roof: "#5a3a3a", plain: true }); plate(s, x + w / 2, 2.0, -8.15, 0.16); x += w; }
      // the town hall: pale green, an arcade below, two floors, and the loggia on top with the pottery bells
      const HX = 12.6, HZ = -8.6, HW = 4.6;
      s.box("#cce0c8", HX, 1.6, HZ - 0.7, HW, 3.2, 1.4);
      for (let i = 0; i < 5; i++) { const ax = HX - HW / 2 + 0.46 + i * 0.92; s.box("#1a2a2a", ax, 0.5, HZ + 0.01, 0.6, 1.0, 0.03); s.add(new T.CircleGeometry(0.3, 10, 0, PI), "#1a2a2a", { p: [ax, 1.0, HZ + 0.01] }); s.box(LIT[i % 3], ax, 0.5, HZ + 0.02, 0.4, 0.6, 0.02, { glow: true }); }
      for (let i = 0; i < 5; i++) for (const y of [1.8, 2.7]) pane(s, HX - HW / 2 + 0.46 + i * 0.92, y, HZ + 0.02, 0.3, 0.5, q() < 0.7, { frame: WHITE });
      s.box(WHITE, HX, 3.24, HZ - 0.6, HW + 0.2, 0.12, 1.6);
      for (const d of [-1, 1]) s.box("#cce0c8", HX + d * (HW / 2 - 0.2), 3.9, HZ - 0.6, 0.3, 1.2, 1.2);
      for (let i = 0; i < 3; i++) s.box("#cce0c8", HX - 1.0 + i * 1.0, 3.9, HZ - 0.1, 0.16, 1.2, 0.16);
      s.add(new T.CylinderGeometry(0.62, Math.SQRT1_2, 1, 4, 1), "#5a3a3a", { p: [HX, 4.86, HZ - 0.6], s: [HW + 0.5, 0.7, 1.9], r: [0, PI / 4, 0] });
      s.box(GREEN, HX, 4.5, HZ - 0.06, HW - 0.4, 0.06, 0.06);
      // a jug as tall as a man by the door, plates on stands, a stall of pottery
      jug(s, 8.0, 0, -6.8, 2.2); jug(s, 16.0, 0, -6.6, 1.6);
      s.box("#8a6440", 18.4, 0.5, -6.4, 1.6, 0.06, 0.7); for (const d of [-0.7, 0.7]) s.box("#6a4a30", 18.4 + d, 0.25, -6.4, 0.06, 0.5, 0.6);
      for (let i = 0; i < 4; i++) jug(s, 17.8 + i * 0.4, 0.53, -6.4, 0.42);
      for (let i = 0; i < 3; i++) plate(s, 17.8 + i * 0.5, 1.1, -6.7, 0.18);
      for (let k = 0; k < 24; k++) pl.box(["#8a8478", "#a8a294"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.01, 0.12, { r: [0, q() * 3, 0] });
    },
    // the potters' arcades: pale fronts, green-and-white jugs along the top, a striped awning over the upper ones
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, block, slab, C } = B;
      block(a, b, y0, y - 0.08); slab(a - 0.06, b + 0.06, y, C[2], 0.12);
      if (l.h === 1) for (let x = a + 0.5; x < b - 0.3; x += 1.3) jug(s, x, y, zb + 0.3, 0.36);
      else { const n = Math.round((b - a) / 0.3), w = (b - a + 0.2) / n; for (let i = 0; i < n; i++) s.box(i % 2 ? WHITE : GREEN, a - 0.1 + (i + 0.5) * w, y + 0.9, zb + 0.2, w, 0.05, 0.6, { r: [0.4, 0, 0] }); for (const x of [a + 0.05, b - 0.05]) s.cyl(IRON, [x, y, zb + 0.06], [x, y + 0.9, zb + 0.06], 0.02, 0.02, { seg: 4 }); }
    },
    // the pottery bells in the loggia, swinging when they play
    live(group) {
      const m = new Solid(); m.lathe(WHITE, [[0.001, 0], [0.15, 0], [0.13, 0.06], [0.09, 0.24], [0.001, 0.28]], { seg: 12 }); m.cyl(GREEN, [0, 0.04, 0], [0, 0.08, 0], 0.15, 0.15, { seg: 12 }); m.cyl(GREEN, [0, 0.16, 0], [0, 0.19, 0], 0.11, 0.11, { seg: 12 }); m.ball(GREEN2, 0, -0.02, 0, 0.035);
      const bells = Array.from({ length: 3 * 8 }, () => { const b = toyGroup(m, "#c8e0d0"); group.add(b); return b; });
      return (f, cx, LEN) => bells.forEach((b, i) => {
        const j = Math.floor(i / 8), k = i % 8; keepTint(b, f);
        b.position.set((Math.floor(cx / LEN) + j - 1) * LEN + 12.6 - 1.75 + k * 0.5, 3.86 - (k % 2) * 0.22, -8.3);
        const play = Math.max(0, Math.sin(f.t * 0.6)) ** 3; b.rotation.z = Math.sin(f.t * 7 + k * 0.9) * 0.4 * play;
      });
    },
  },

  /* ------------------------------------------------------------ 120: The Lake Castle */
  // a castle on a little island in a mountain lake, a long wooden bridge out to it on piles, a tower with a clock and
  // an onion of a dome, the great rock of the mountain over the water; where the Lake Serpent rises
  lakecastle: {
    fog: "#18243c", ground: "#7a6e5e", sky: [[0, "#030816"], [0.45, "#0c1a36"], [0.8, "#223a60"], [1, "#4a6488"]], halo: "#ffe0a4", ledge: ["#4e3e34", "#6a5444", "#b0926c"], city: false, near: "#2a3a4a",
    lamp(s, x, z) { lampLite(s, x, z, 1.9, "#2a3a44"); },
    build(s, pl, q, { L, under }) {
      danube(s, q, L, { z0: -6.6, z1: -30, W: ["#122a4a", "#22487a", "#3a6898"], hills: [[24, -32, 8, 2.4, "#1a2a3a"]], lights: 6 });
      mountain(s, 0.6, -26, 7.0, 4.4, "#2a3248", "#e8eef8"); mountain(s, 22.0, -30, 6.0, 4.2, "#222a40", "#dfe8f4");
      // the shore's edge, a boat drawn up, reeds
      s.box("#6a5e4e", L / 2, 0.1, -6.3, L + 0.04, 0.2, 0.4);
      for (let x = 0.3; x < L; x += 0.4 + q() * 0.3) { if (Math.abs(x - 9.0) < 1.0) continue; for (let k = 0; k < 3; k++) s.cone(["#4a6a3a", "#5a7a44"][k % 2], [x + k * 0.05, 0, -6.5], [x + k * 0.07, 0.4 + q() * 0.3, -6.55], 0.02, { seg: 4 }); }
      // the island: rocks round its foot, the castle's white walls on it, the gate tower with its clock and dome
      const IX = 14.4, IZ = -14.0;
      s.ball("#3a3e4a", IX, -0.3, IZ, [4.4, 1.0, 2.6]);
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; pebble(s, q, ROCK[i % 4], IX + Math.cos(a) * 4.0, 0.2, IZ + Math.sin(a) * 2.2, 0.5); }
      s.box(WHITE, IX + 0.6, 1.4, IZ, 5.0, 2.2, 2.6); s.add(new T.CylinderGeometry(0.62, Math.SQRT1_2, 1, 4, 1), "#4a4a5a", { p: [IX + 0.6, 2.9, IZ], s: [5.3, 0.9, 2.9], r: [0, PI / 4, 0] });
      for (let x = IX - 1.5; x < IX + 2.8; x += 0.55) for (const y of [1.0, 1.8]) pane(s, x, y, IZ + 1.31, 0.18, 0.3, q() < 0.6, { frame: "#e0dccc" });
      const TX = IX - 1.6, TZ = IZ + 1.0;
      s.box(WHITE, TX, 2.0, TZ, 1.2, 3.6, 1.2); s.box("#3a2a20", TX, 0.8, TZ + 0.61, 0.6, 1.0, 0.03); s.add(new T.CircleGeometry(0.3, 10, 0, PI), "#3a2a20", { p: [TX, 1.3, TZ + 0.61] });
      s.cyl("#f6f2e6", [TX, 3.0, TZ + 0.6], [TX, 3.0, TZ + 0.64], 0.3, 0.3, { seg: 16 }); s.ring(GOLD, TX, 3.0, TZ + 0.64, 0.31, 0.03); s.box("#2a2a3a", TX, 3.06, TZ + 0.66, 0.025, 0.16, 0.02); s.box("#2a2a3a", TX + 0.06, 3.0, TZ + 0.66, 0.13, 0.025, 0.02);
      onion(s, TX, 3.8, TZ, 0.6, "#3a4a6a", { tip: GOLD });
      s.box(LIT[1], TX, 2.2, TZ + 0.61, 0.16, 0.3, 0.02, { glow: true });
      // the bridge: piles in the water, a deck of planks, a rail, lanterns on posts, out from our shore to the gate
      const B0 = [9.0, -6.5], B1 = [TX, TZ + 0.7], len = Math.hypot(B1[0] - B0[0], B1[1] - B0[1]), ang = Math.atan2(B1[1] - B0[1], B1[0] - B0[0]);
      for (let k = 0; k <= 12; k++) { const u = k / 12, x = B0[0] + (B1[0] - B0[0]) * u, z = B0[1] + (B1[1] - B0[1]) * u; for (const d of [-0.42, 0.42]) s.cyl(DARKWOOD, [x - Math.sin(ang) * d, -0.2, z + Math.cos(ang) * d], [x - Math.sin(ang) * d, 0.5, z + Math.cos(ang) * d], 0.06, 0.06, { seg: 6 }); if (k % 3 === 0) { const lx = x - Math.sin(ang) * 0.48, lz = z + Math.cos(ang) * 0.48; s.cyl(IRON, [lx, 0.5, lz], [lx, 1.3, lz], 0.02, 0.02, { seg: 4 }); s.box(LIT[k % 3], lx, 1.38, lz, 0.12, 0.16, 0.12, { glow: true }); } }
      s.box("#8a6a48", (B0[0] + B1[0]) / 2, 0.52, (B0[1] + B1[1]) / 2, len, 0.08, 1.0, { r: [0, -ang, 0] });
      for (const d of [-0.46, 0.46]) s.box("#a08060", (B0[0] + B1[0]) / 2 - Math.sin(ang) * d, 0.86, (B0[1] + B1[1]) / 2 + Math.cos(ang) * d, len, 0.04, 0.04, { r: [0, -ang, 0] });
      s.lathe("#7a4a3a", [[0.001, -0.16], [0.34, -0.1], [0.4, 0.06], [0.36, 0.1], [0.001, 0.0]], { p: [20.6, 0.08, -7.4], s: [2.2, 1, 0.8], seg: 14 });
      for (let k = 0; k < 26; k++) pl.box(["#6a6050", "#8a8070"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.01, 0.1, { r: [0, q() * 3, 0] });
    },
    // the boathouses' landing stages: tarred posts, planks, oars laid along the upper ones
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, C } = B, n = Math.max(2, Math.round((b - a) / 1.1)), st = (b - a - 0.2) / n;
      for (let i = 0; i <= n; i++) { const x = a + 0.1 + st * i; for (const z of [zb + 0.1, zf - 0.1]) s.cyl(C[0], [x, y0, z], [x, y - 0.1, z], 0.07, 0.07, { seg: 8 }); }
      s.box(C[1], (a + b) / 2, y - 0.12, (zf + zb) / 2, b - a, 0.1, zd);
      for (let x = a; x < b - 0.01; x += 0.24) s.box(q() < 0.5 ? C[2] : mix(C[2], "#3a2a22", 0.2), x + 0.12, y - 0.035, (zf + zb) / 2, 0.22, 0.07, zd + 0.06);
      if (l.h === 2) for (const d of [0.3, 0.5]) s.box("#a08060", (a + b) / 2, y + 0.04, zb + d, (b - a) * 0.7, 0.03, 0.06);
    },
  },
};

export const GROUND_D4 = {
  // the square's paving: big pale slabs, the snow will lie on them
  linz: (x, N, q) => {
    x.fillStyle = "#5a5650"; x.fillRect(0, 0, N, N);
    const n = 5, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = mix("#aca498", "#8a847a", q()); x.fillRect(i * w + 3, j * w + 3, w - 6, w - 6); }
    x.strokeStyle = "rgba(60,56,50,.4)"; x.lineWidth = 3; x.beginPath(); x.arc(N / 2, N / 2, N * 0.3, 0, TAU); x.stroke();
  },
  // the hilltop: dark grit, glinting
  grotto: (x, N, q) => {
    x.fillStyle = "#3e3a46"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1600; i++) { x.fillStyle = mix("#6a6474", "#4a4454", q()); x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 6, 2 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = ["#8affea", "#c88aff", "#ffd24a"][i % 3]; x.globalAlpha = 0.4; x.beginPath(); x.arc(q() * N, q() * N, 1.5, 0, TAU); x.fill(); x.globalAlpha = 1; }
  },
  // the church's floor: red and white marble squares, set on the diagonal
  florian: (x, N, q) => {
    x.fillStyle = "#8a7a6a"; x.fillRect(0, 0, N, N);
    const n = 8, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? mix("#c8bca8", "#a89c88", q() * 0.5) : mix("#9a4a42", "#7a3a34", q() * 0.5); x.fillRect(i * w + 1, j * w + 1, w - 2, w - 2); }
  },
  // cobbles by the lake
  gmunden: (x, N, q) => {
    x.fillStyle = "#4a4a50"; x.fillRect(0, 0, N, N);
    const R = 13, h = N / R;
    for (let r = 0; r < R; r++) { let px = -((r % 2) * 20); while (px < N) { const w = 32 + q() * 20; x.fillStyle = mix("#9a968c", "#6a6870", q()); x.beginPath(); x.roundRect(px + 2, r * h + 2, w - 4, h - 4, 8); x.fill(); px += w; } }
  },
  // the lakeshore path: sand and pebbles
  lakecastle: (x, N, q) => {
    x.fillStyle = "#6a6050"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 2200; i++) { x.fillStyle = mix("#a89a80", "#6a6050", q()); x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 4, 1.5 + q() * 3, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 10; i++) { x.fillStyle = "rgba(150,170,210,.14)"; x.beginPath(); x.ellipse(q() * N, q() * N, 18 + q() * 30, 6 + q() * 8, 0, 0, TAU); x.fill(); }
  },
};
