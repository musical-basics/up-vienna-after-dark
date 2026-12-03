// LAMPLIT TOYS, deeper in the forest of Claude's Für Elise (stage 2): Fern Hollow, the Mill
// Race and its water wheel, the Bramble Hedge, Owl's Watch. Claude's own drawing, at night,
// with lanterns on posts; toys-woods3.js has the rest of the way to the music box.
import { T } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";
import { puff, chip, LAMP, BARK, WOOD, DARKWOOD, IRON, DEEP, STONE, MOSS, GOLD_, lanternPost, oak, fir, rock, tuft, flower, water, fireflies, fern, toadstool, made, onTiles } from "./toys-woods-kit.js";
import { PLACES_W3, GROUND_W3 } from "./toys-woods3.js";

// a hedge: a long wall of green puffs, brambles arching out of it, berries and flowers in it
function hedge(s, q, x0, x1, z, h) {
  for (let x = x0; x < x1; x += 0.34 + q() * 0.2) {
    const r = h * (0.32 + q() * 0.14);
    s.add(puff, ["#24502f", "#2c5c34", "#1f4529", "#33663a"][Math.floor(q() * 4)], { p: [x, h * (0.45 + q() * 0.3), z + (q() - 0.5) * 0.4], s: [r, r * 0.9, r * 0.8], r: [q(), q() * 3, 0] });
    if (q() < 0.5) s.add(puff, "#1d4026", { p: [x, h * 0.2, z + 0.1], s: [r * 0.9, r * 0.6, r * 0.7] });
  }
  for (let x = x0 + 0.3; x < x1; x += 0.9 + q() * 0.6) {
    const up = h * (0.9 + q() * 0.4), far = 0.5 + q() * 0.5;
    s.tube("#6a2c3a", [[x, h * 0.6, z + 0.25], [x + far * 0.4, up, z + 0.45], [x + far, h * 0.5, z + 0.55]], 0.025, { seg: 10 });
    for (let k = 0; k < 5; k++) { const t = 0.2 + k * 0.15; s.cone("#c8a0a8", [x + far * t, h * 0.6 + (up - h * 0.6) * Math.sin(t * PI), z + 0.3 + t * 0.25], [x + far * t + 0.04, h * 0.6 + (up - h * 0.6) * Math.sin(t * PI) + 0.07, z + 0.32 + t * 0.25], 0.015, { seg: 4 }); }
  }
  for (let k = 0; k < (x1 - x0) * 5; k++) {
    const x = x0 + q() * (x1 - x0), y = h * (0.3 + q() * 0.7), zz = z + 0.35 + q() * 0.2, w = q();
    if (w < 0.45) for (let j = 0; j < 4; j++) s.ball(j ? "#2a1238" : "#4a2050", x + (j % 2) * 0.04, y + (j > 1 ? 0.04 : 0), zz, 0.032);
    else if (w < 0.75) s.ball("#fff2f6", x, y, zz, 0.035);
    else s.ball("#d83a2a", x, y, zz, [0.03, 0.04, 0.03]);
  }
}
// a cabbage, its leaves curling out
function cabbage(s, q, x, z, r) {
  s.ball("#a8c860", x, r * 0.8, z, [r, r * 0.85, r]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + q(); s.ball(i % 2 ? "#7aa040" : "#8eb050", x + Math.cos(a) * r * 0.7, r * 0.6, z + Math.sin(a) * r * 0.7, [r * 0.7, r * 0.35, r * 0.6], { r: [Math.sin(a) * 0.6, a, Math.cos(a) * 0.6] }); }
}
// a stone house's wall, its stones drawn on it
function stones(s, q, x, y, z, w, h) {
  s.box("#5e6074", x, y + h / 2, z, w, h, 0.5);
  for (let yy = y + 0.12; yy < y + h - 0.08; yy += 0.22) for (let xx = x - w / 2 + 0.12 + q() * 0.12; xx < x + w / 2 - 0.1; xx += 0.3 + q() * 0.14) s.add(chip, STONE[Math.floor(q() * 3)], { p: [xx, yy, z + 0.24], s: [0.15, 0.1, 0.05], r: [0, 0, (q() - 0.5) * 0.3] });
}

/* ------------------------------------------------------------------- the four places */
export const PLACES_W2 = {
  /* --------------------------------------------- Fern Hollow: the path goes down among great ferns */
  fernhollow: {
    fog: "#132a34", ground: "#7a9478", sky: [[0, "#040a1a"], [0.45, "#0b1c38"], [0.8, "#1c3454"], [1, "#35506e"]], halo: "#ffe2a0", ledge: ["#4a4034", "#5a4e3e", "#4f8a48"], near: "#1f3a2a", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1b3426", L / 2, 0.01, -15, L, 0.04, 22);
      // the hollow's far side climbs away, dark with firs
      for (const [x, z, rx, ry, c] of [[5, -14, 9, 2.6, "#1e3a2a"], [18, -15, 11, 3.0, "#1b3526"], [27, -14, 7, 2.2, "#1e3a2a"], [11, -20, 13, 4.4, "#152c20"], [24, -21, 12, 4.8, "#132a1e"]]) s.ball(c, x, -0.3, z, [rx, ry, 4]);
      for (let x = -0.3; x < L; x += 0.8 + q() * 0.8) { const z = -12 - q() * 4, h = 3.4 + q() * 2.4; if (q() < 0.6) fir(s, q, x, z, h, DEEP[Math.floor(q() * 3)]); else oak(s, q, x, z, h * 0.85, DEEP); }
      // the bank behind the path: earth, roots hanging out of it, moss along its top
      for (let x = 0; x < L; x += 0.5 + q() * 0.3) s.add(chip, ["#3a3024", "#43372a", "#33291f"][Math.floor(q() * 3)], { p: [x, 0.5 + q() * 0.3, -8.4 - q() * 0.6], s: [0.7, 0.9 + q() * 0.4, 0.6], r: [0, q() * 3, 0] });
      s.box("#3a3024", L / 2, 0.6, -9.4, L, 1.2, 1.6); s.box(MOSS, L / 2, 1.24, -9.2, L, 0.1, 1.6);
      for (let x = 0.2; x < L; x += 0.6 + q() * 0.5) s.tube(BARK, [[x, 1.2, -8.3], [x + (q() - 0.5) * 0.3, 0.8, -8.0], [x + (q() - 0.5) * 0.4, 0.4 + q() * 0.2, -7.9]], 0.03 + q() * 0.02, { seg: 8 });
      // great ferns: against the bank, and by the path where nothing stands
      for (let x = 0.4; x < L; x += 0.9 + q() * 0.8) fern(s, q, x, -7.4 - q() * 0.8, 1.2 + q() * 0.7);
      for (let x = 0.6; x < L; x += 1.6 + q() * 1.2) { if (under(x, 0)) continue; fern(s, q, x, -4.6 - q() * 0.6, 0.8 + q() * 0.5); }
      for (let x = 0.3; x < L; x += 1.4 + q()) fern(s, q, x, -10.4 - q() * 0.6, 1.4 + q() * 0.6, ["#2f6a3c", "#3a7a44", "#2a5e36"]);
      // a fallen trunk across the hollow, on two stumps, grown over
      const FX = 15.6, FZ = -6.4;
      s.cyl("#5a3c2a", [FX - 3.2, 1.25, FZ - 0.4], [FX + 3.0, 1.0, FZ + 0.2], 0.32, 0.28, { seg: 14 });
      for (let i = 0; i < 8; i++) s.ring("#3e2a1e", FX - 2.8 + i * 0.75, 1.22 - i * 0.03, FZ - 0.36 + i * 0.07, 0.32, 0.025, { r: [0, PI / 2 - 0.1, 0.04] });
      for (const [x, z] of [[FX - 2.4, FZ - 0.4], [FX + 2.2, FZ + 0.1]]) { s.cyl("#4a3226", [x, 0, z], [x, 0.95, z], 0.36, 0.3, { seg: 10 }); s.cyl("#c8a47a", [x, 0.95, z], [x, 0.97, z], 0.29, 0.29, { seg: 10 }); }
      for (let i = 0; i < 10; i++) s.add(puff, MOSS, { p: [FX - 3 + i * 0.62, 1.46 - i * 0.025, FZ - 0.36 + i * 0.06], s: [0.24, 0.08, 0.22] });
      s.cyl(IRON, [FX + 0.4, 1.3, FZ], [FX + 0.4, 0.9, FZ + 0.1], 0.008, 0.008, { seg: 4 }); s.ball(LAMP, FX + 0.4, 0.82, FZ + 0.1, [0.08, 0.11, 0.08], { glow: true });
      // toadstools in rings, with their own small light
      for (const [cx, cz, n] of [[4.2, -6.2, 6], [10.6, -7.0, 5], [21.4, -6.4, 7]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; toadstool(s, cx + Math.cos(a) * 0.5, cz + Math.sin(a) * 0.3, 0.14 + q() * 0.12, i % 3 ? "#c84a5a" : "#d8823a"); }
      // stones and moss by the path
      for (let k = 0; k < 28; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.12 + q() * 0.08, ["#5c6a5a", "#6a7868", "#4f5c4e"]); else tuft(s, q, x, -3.7 - q() * 0.4, "#4a8a48"); }
      for (let k = 0; k < 70; k++) pl.box(["#5a7a46", "#8a6a3e", "#3e6a3a"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.12, 0.01, 0.04, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // a mossy bank of the hollow, roots across its face
        s.box("#43372a", (a + b) / 2, (y - 0.08) / 2, mid, b - a, y - 0.08, zd - 0.1);
        for (let x = a + 0.15; x < b; x += 0.3 + q() * 0.2) s.tube(BARK, [[x, y - 0.06, zf - 0.04], [x + (q() - 0.5) * 0.2, y * 0.5, zf + 0.02], [x + (q() - 0.5) * 0.3, 0.04, zf + 0.06]], 0.028, { seg: 8 });
        slab(a - 0.04, b + 0.04, y, MOSS, 0.12);
        for (let x = a + 0.3; x < b - 0.2; x += 0.7) fern(s, q, x, zb + 0.15, 0.45, ["#4f9a56", "#5aa860"]);
      } else {
        // a root bridge: an old root grown into a bow, the moss worn off where they walk
        s.cyl("#5a3c2a", [a - 0.1, y - 0.12, mid], [b + 0.1, y - 0.12, mid], 0.22, 0.2, { seg: 12 });
        for (const x of [a + 0.25, b - 0.25]) s.tube("#4a3226", [[x, y - 0.12, mid], [x + (x < (a + b) / 2 ? -0.2 : 0.2), y0 + (y - y0) * 0.4, mid + 0.1], [x + (x < (a + b) / 2 ? -0.4 : 0.4), y0 + 0.02, mid]], 0.11, { seg: 10 });
        slab(a, b, y + 0.04, "#6a5038", 0.06);
        for (let x = a + 0.2; x < b; x += 0.5) if (q() < 0.6) s.add(puff, MOSS, { p: [x, y + 0.05, zf - 0.1], s: [0.12, 0.05, 0.1] });
      }
    },
    live(group) {
      // fireflies, and spores of light rising slowly out of the ferns
      const flies = fireflies(group, 30, -4.2, -9, 0.3, 2.0, "#e4ff9a"), spores = fireflies(group, 22, -6.5, -9, 0.2, 3.2, "#9affd8");
      return (f, cx, LEN) => { flies(f, cx, LEN); spores({ t: f.t * 0.6 + 40 }, cx, LEN); };
    },
  },

  /* --------------------------------------------- the Mill Race: a mill, its race, its wheel turning */
  millrace: {
    fog: "#142a44", ground: "#8a9098", sky: [[0, "#040a20"], [0.45, "#0d1d44"], [0.8, "#223a66"], [1, "#43597e"]], halo: "#ffdca0", ledge: ["#5c6074", "#6c7086", "#5a8a4c"], near: "#1f3430", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1c3428", L / 2, 0.0, -19, L, 0.04, 14);
      // the race along the path: a channel of stone with the water running in it
      water(s, q, -5.7, -7.3, L, ["#1e4a72", "#2f6a98", "#6aa8d8"]);
      for (let x = 0; x < L; x += 0.42) { s.add(chip, STONE[Math.floor(q() * 3)], { p: [x, 0.08, -5.62], s: [0.22, 0.14, 0.12], r: [0, q(), 0] }); s.add(chip, STONE[Math.floor(q() * 3)], { p: [x + 0.2, 0.1, -7.4], s: [0.22, 0.16, 0.12], r: [0, q(), 0] }); }
      // the mill: a stone ground floor, timbered above, a steep roof, lit windows, a chimney
      const MX = 8.2, MZ = -9.6, MW = 5.2;
      stones(s, q, MX, 0, MZ, MW, 1.7);
      s.box("#e8dcc0", MX, 2.55, MZ - 0.05, MW - 0.2, 1.7, 0.4);
      for (let x = MX - MW / 2 + 0.2; x <= MX + MW / 2 - 0.1; x += 0.82) s.box("#4a3024", x, 2.55, MZ + 0.17, 0.12, 1.7, 0.06);
      for (const y of [1.75, 3.35]) s.box("#4a3024", MX, y, MZ + 0.17, MW - 0.1, 0.12, 0.06);
      for (const d of [-1, 1]) s.box("#5a3a4a", MX + d * 1.35, 4.25, MZ, 2.9, 0.12, 2.6, { r: [0, 0, d * -0.72] });
      s.box("#4a3038", MX, 5.25, MZ, 0.3, 0.2, 2.6);
      for (let i = 0; i < 12; i++) for (const d of [-1, 1]) s.box(i % 2 ? "#6a4252" : "#5a3a4a", MX + d * (0.3 + i * 0.2), 5.05 - i * 0.18, MZ + 1.32, 0.22, 0.04, 0.06);
      s.box("#5e6074", MX + 1.6, 5.0, MZ, 0.5, 1.4, 0.5); s.box("#3e3f50", MX + 1.6, 5.74, MZ, 0.62, 0.1, 0.62);
      for (const [x, y] of [[MX - 1.4, 2.6], [MX, 2.6], [MX + 1.4, 2.6], [MX - 0.9, 0.95]]) { s.box("#ffcf74", x, y, MZ + 0.22, 0.46, 0.56, 0.04, { glow: true }); s.box("#3a2418", x, y, MZ + 0.25, 0.04, 0.56, 0.03); s.box("#3a2418", x, y, MZ + 0.25, 0.46, 0.04, 0.03); }
      s.box("#3a2418", MX + 0.8, 0.6, MZ + 0.27, 0.7, 1.2, 0.04); s.ball(GOLD_, MX + 1.05, 0.6, MZ + 0.3, 0.03);
      // the wheel's housing and the race above it, on trestles, from the left all the way to the wheel
      const WX = 13.6, WZ = -8.2, WR = 1.9, top = WR * 2 + 0.25;
      stones(s, q, WX + 0.6, 0, WZ - 1.3, 0.8, 1.2);
      s.box("#6a4630", (WX - 0.7) / 2, top + 0.05, WZ, WX - 0.7, 0.14, 0.7);
      for (const d of [-1, 1]) s.box("#5a3a26", (WX - 0.7) / 2, top + 0.22, WZ + d * 0.32, WX - 0.7, 0.3, 0.06);
      s.box("#4a8ac8", (WX - 0.7) / 2, top + 0.2, WZ, WX - 0.7, 0.04, 0.56);
      for (let x = 0.6; x < WX - 0.8; x += 2.2) for (const d of [-1, 1]) s.cyl(DARKWOOD, [x, 0, WZ + d * 0.32], [x, top, WZ + d * 0.32], 0.06, 0.05, { seg: 6 });
      for (let i = 0; i < 6; i++) s.box("#cfe6ff", WX - 0.55 + i * 0.05, top - 0.2 - i * 0.28, WZ + (q() - 0.5) * 0.3, 0.05, 0.36, 0.42, { glow: true });
      s.cyl("#5e6074", [WX, WR + 0.1, WZ - 0.9], [WX, WR + 0.1, WZ - 1.4], 0.18, 0.18, { seg: 12 });
      // the mill pond beyond, sacks of flour, a millstone leaning on the wall
      water(s, q, -10.4, -13.2, L, ["#16324e", "#244a6e", "#4a7aa8"]);
      for (const [x, z, r] of [[MX - 3.4, -7.6, 1], [MX - 3.0, -7.9, 0.9], [MX - 3.2, -7.4, 0.85]]) { s.ball("#e8dcc0", x, 0.28 * r, z, [0.26 * r, 0.3 * r, 0.22 * r]); s.cyl("#c8b898", [x, 0.52 * r, z], [x, 0.6 * r, z], 0.06, 0.04, { seg: 6 }); }
      s.cyl("#8a8ca0", [MX - 2.2, 0.5, -8.0], [MX - 2.2, 0.5, -7.76], 0.5, 0.5, { seg: 20, r: [0.2, 0, 0] }); s.cyl("#5e6074", [MX - 2.2, 0.5, -7.75], [MX - 2.2, 0.5, -7.72], 0.12, 0.12, { seg: 10 });
      for (let x = -0.3; x < L; x += 1.0 + q()) { const z = -14 - q() * 3; if (q() < 0.6) fir(s, q, x, z, 3.8 + q() * 2.2, DEEP[Math.floor(q() * 3)]); else oak(s, q, x, z, 3.2 + q(), DEEP); }
      for (const [x, z, h] of [[2.4, -9.6, 3.0], [19.6, -9.0, 3.4], [23.4, -10.2, 2.8]]) oak(s, q, x, z, h);
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) rock(s, q, x, 0.04, -3.7 - q() * 0.4, 0.1 + q() * 0.08); else tuft(s, q, x, -3.7 - q() * 0.4, "#4a7a40"); }
      for (let k = 0; k < 50; k++) pl.box(["#a8a090", "#e8dcc0", "#7a7468"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.08, 0.01, 0.05, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // the sluice wall: dressed stone, an iron gate let into it
        s.box("#5e6074", (a + b) / 2, (y - 0.08) / 2, mid, b - a, y - 0.08, zd - 0.1);
        for (let yy = 0.12; yy < y - 0.12; yy += 0.22) for (let x = a + 0.1 + (yy * 7 % 0.3); x < b - 0.1; x += 0.42) s.box(STONE[Math.floor(q() * 3)], x, yy, zf - 0.08, 0.38, 0.18, 0.06);
        const gx = (a + b) / 2; s.box(IRON, gx, y * 0.45, zf - 0.03, 0.7, y * 0.7, 0.04); for (let i = 0; i < 4; i++) s.box("#4a4a60", gx - 0.27 + i * 0.18, y * 0.45, zf - 0.01, 0.04, y * 0.66, 0.03);
        slab(a - 0.04, b + 0.04, y, "#7a7e94", 0.12);
      } else {
        // the gantry over the race: posts, planks and a rail
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 3) for (const z of [zb + 0.1, zf - 0.1]) s.cyl(DARKWOOD, [x, y0, z], [x, y, z], 0.05, 0.045, { seg: 6 });
        for (let x = a; x < b; x += 0.24) s.box(q() < 0.5 ? WOOD : "#6a4630", x + 0.12, y - 0.03, mid, 0.22, 0.06, zd);
        for (const x of [a + 0.05, b - 0.05, (a + b) / 2]) s.cyl(DARKWOOD, [x, y, zb + 0.06], [x, y + 0.5, zb + 0.06], 0.03, 0.03, { seg: 5 });
        s.box(WOOD, (a + b) / 2, y + 0.48, zb + 0.06, b - a, 0.06, 0.06);
        slab(a, b, y + 0.01, "#8a6440", 0.04);
      }
    },
    live(group) {
      // the water wheel turns; fireflies over the pond
      const WX = 13.6, WZ = -8.2, WR = 1.9, wheels = [];
      const place = onTiles(group, WX, () => {
        const w = made((s) => {
          for (const d of [-0.42, 0.42]) { s.add(new T.TorusGeometry(WR, 0.07, 8, 36), "#6a4630", { p: [0, 0, d] }); s.add(new T.TorusGeometry(WR * 0.55, 0.05, 8, 28), "#5a3a26", { p: [0, 0, d] }); }
          for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.box("#5a3a26", Math.cos(a) * WR * 0.5, Math.sin(a) * WR * 0.5, 0, WR, 0.08, 0.08, { r: [0, 0, a] }); }
          for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.box(i % 2 ? "#7a5234" : "#6a4630", Math.cos(a) * (WR - 0.12), Math.sin(a) * (WR - 0.12), 0, 0.42, 0.06, 0.9, { r: [0, 0, a + 0.3] }); }
          s.cyl("#3e3f50", [0, 0, -0.6], [0, 0, 0.6], 0.18, 0.18, { seg: 12 });
        });
        const holder = new T.Group(); holder.add(w); holder.position.set(0, WR + 0.1, WZ); wheels.push(w); return holder;
      });
      const flies = fireflies(group, 28, -10.6, -13, 0.2, 1.6, "#d8f4ff");
      return (f, cx, LEN) => { place(cx, LEN); for (const w of wheels) w.rotation.z = -f.t * 0.7; flies(f, cx, LEN); };
    },
  },

  /* --------------------------------------------- the Bramble Hedge: thorns, berries, a kitchen garden */
  bramble: {
    fog: "#1a2438", ground: "#8c8a78", sky: [[0, "#060818"], [0.45, "#131a3c"], [0.8, "#2a2f58"], [1, "#4e4a72"]], halo: "#ffd8a0", ledge: ["#4a3a2c", "#5a4836", "#3f7a3e"], near: "#2a2a1e", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#22301e", L / 2, 0.0, -16, L, 0.04, 20);
      // the great hedge behind the path, broken only by a stile
      const SX = 17.2;
      hedge(s, q, -0.2, SX - 0.9, -6.4, 2.0); hedge(s, q, SX + 0.9, L + 0.2, -6.4, 2.0);
      for (const d of [-1, 1]) s.cyl(DARKWOOD, [SX + d * 0.7, 0, -6.2], [SX + d * 0.7, 1.3, -6.2], 0.07, 0.06, { seg: 6 });
      for (const y of [0.45, 0.9, 1.25]) s.box(WOOD, SX, y, -6.2, 1.6, 0.08, 0.08, { r: [0, 0, (q() - 0.5) * 0.06] });
      for (const [y, z] of [[0.35, -5.7], [0.7, -6.0]]) s.box("#6a4630", SX, y, z, 0.9, 0.07, 0.3);
      // behind it, a kitchen garden in rows, a wattle fence, the scarecrow keeping it
      for (let r = 0; r < 4; r++) for (let x = 1.2; x < 14; x += 0.62) cabbage(s, q, x + (r % 2) * 0.3, -8.4 - r * 0.7, 0.17 + q() * 0.05);
      for (let r = 0; r < 4; r++) s.box("#3a2e22", 7.6, 0.03, -8.4 - r * 0.7, 13, 0.05, 0.36);
      for (let x = 0.6; x < 14.4; x += 0.5) s.cyl(DARKWOOD, [x, 0, -11.4], [x, 0.7, -11.4], 0.03, 0.025, { seg: 5 });
      for (const y of [0.25, 0.45, 0.62]) s.box("#6a5038", 7.5, y, -11.4, 13.8, 0.05, 0.05);
      const KX = 9.4, KZ = -9.6;
      s.cyl(DARKWOOD, [KX, 0, KZ], [KX, 2.1, KZ], 0.05, 0.045, { seg: 6 }); s.cyl(DARKWOOD, [KX - 0.8, 1.6, KZ], [KX + 0.8, 1.6, KZ], 0.04, 0.04, { seg: 6 });
      s.lathe("#7a5a8a", [[0.001, 0.8], [0.32, 0.9], [0.4, 1.4], [0.3, 1.66], [0.001, 1.7]], { p: [KX, 0, KZ], seg: 10 });
      s.ball("#d8b878", KX, 1.92, KZ, [0.2, 0.22, 0.2]); s.lathe("#3a2a3a", [[0.001, 2.08], [0.34, 2.06], [0.32, 2.1], [0.14, 2.12], [0.12, 2.4], [0.001, 2.42]], { p: [KX, 0, KZ], seg: 12 });
      for (const d of [-1, 1]) s.cone("#f0c84e", [KX + d * 0.8, 1.6, KZ], [KX + d * 1.0, 1.5, KZ], 0.08, { seg: 6 });
      s.ball("#2a1a14", KX + 0.12, 1.96, KZ + 0.12, 0.025); s.ball("#2a1a14", KX + 0.12, 1.96, KZ - 0.06, 0.025);
      // more hedges and the wood further back
      hedge(s, q, -0.2, L + 0.2, -12.6, 2.4);
      for (let x = -0.3; x < L; x += 0.9 + q() * 0.9) { const z = -15 - q() * 3; if (q() < 0.5) fir(s, q, x, z, 3.6 + q() * 2.2, DEEP[Math.floor(q() * 3)]); else oak(s, q, x, z, 3.0 + q() * 1.2, DEEP); }
      for (const [x, z, h] of [[16.0, -9.4, 3.2], [22.6, -9.0, 3.6]]) oak(s, q, x, z, h);
      // brambles creeping out to the path, a fallen basket of berries
      for (let x = 0.4; x < L; x += 2.2 + q() * 1.4) { if (under(x, 0)) continue; s.tube("#6a2c3a", [[x, 0.02, -4.2], [x + 0.3, 0.4, -4.0], [x + 0.7, 0.06, -3.9]], 0.02, { seg: 8 }); for (let j = 0; j < 3; j++) s.ball("#2a1238", x + 0.25 + j * 0.12, 0.3 + (j % 2) * 0.06, -4.0, 0.035); }
      s.lathe("#a8743a", [[0.001, 0], [0.2, 0.02], [0.24, 0.2], [0.001, 0.2]], { p: [5.2, 0, -4.4], r: [0, 0, 1.3], seg: 12 }); for (let j = 0; j < 8; j++) s.ball(j % 3 ? "#2a1238" : "#d83a2a", 5.5 + (j % 4) * 0.08, 0.04, -4.4 + Math.floor(j / 4) * 0.08, 0.04);
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.6) tuft(s, q, x, -3.7 - q() * 0.4, "#5a7a3a"); else flower(s, q, x, -3.7 - q() * 0.4); }
      for (let k = 0; k < 60; k++) pl.box(["#6a5a3e", "#4a6a34", "#7a3a4a"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.06, 0.01, 0.05, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // a hedge bank: earth with the thorns grown over it, berries in them
        s.box("#4a3a2c", (a + b) / 2, (y - 0.1) / 2, mid, b - a, y - 0.1, zd - 0.16);
        for (let x = a + 0.1; x < b; x += 0.26) { s.add(puff, ["#2c5c34", "#24502f"][Math.floor(q() * 2)], { p: [x, y * 0.5, zf - 0.12], s: [0.18, y * 0.5, 0.12] }); if (q() < 0.5) s.ball("#2a1238", x + 0.06, y * (0.3 + q() * 0.5), zf - 0.02, 0.035); }
        slab(a - 0.04, b + 0.04, y, "#3f7a3e", 0.12);
        for (let x = a + 0.1; x < b; x += 0.32) s.cone("#c8a0a8", [x, y + 0.02, zf], [x + 0.02, y + 0.12, zf + 0.02], 0.016, { seg: 4 });
      } else {
        // the lookout over the stile: a small deck on four posts
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 2) for (const z of [zb + 0.1, zf - 0.1]) s.cyl(DARKWOOD, [x, y0, z], [x, y, z], 0.05, 0.045, { seg: 6 });
        for (let x = a; x < b; x += 0.22) s.box(q() < 0.5 ? WOOD : "#6a4630", x + 0.11, y - 0.04, mid, 0.2, 0.07, zd);
        for (const x of [a + 0.05, b - 0.05]) s.cyl(DARKWOOD, [x, y, zb + 0.08], [x, y + 0.55, zb + 0.08], 0.03, 0.03, { seg: 5 });
        s.box(WOOD, (a + b) / 2, y + 0.52, zb + 0.08, b - a, 0.06, 0.06);
        slab(a, b, y + 0.01, "#8a6440", 0.04);
      }
    },
    live(group) {
      // moths at the lanterns, fireflies in the hedge
      const flies = fireflies(group, 34, -4.6, -7, 0.4, 2.2, "#fff0a8"), moths = fireflies(group, 18, -3.4, -3.8, 1.2, 2.2, "#ffe8d0");
      return (f, cx, LEN) => { flies(f, cx, LEN); moths({ t: f.t * 2.2 }, cx, LEN); };
    },
  },

  /* --------------------------------------------- Owl's Watch: the great oak, its owl, its lookout */
  owlswatch: {
    fog: "#121e3a", ground: "#7a8090", sky: [[0, "#03061a"], [0.45, "#0a1438"], [0.8, "#1c2a5c"], [1, "#3a4a7a"]], halo: "#ffe6b0", ledge: ["#4a3426", "#5a4232", "#4f8a48"], near: "#1c2a30", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#18281e", L / 2, 0.0, -16, L, 0.04, 20);
      for (let x = -0.3; x < L; x += 0.8 + q() * 0.8) { const z = -13 - q() * 4; fir(s, q, x, z, 3.8 + q() * 2.6, DEEP[Math.floor(q() * 3)]); }
      // dead trees against the sky, bare branches
      for (const [x, z, h] of [[3.4, -11, 4.4], [21.8, -11.6, 4.8], [25.6, -10.4, 3.6]]) { s.cyl("#3a3034", [x, 0, z], [x + 0.2, h, z], 0.16, 0.05, { seg: 7 }); for (let i = 0; i < 5; i++) { const y = h * (0.4 + i * 0.12), d = i % 2 ? 1 : -1; s.tube("#3a3034", [[x + 0.1, y, z], [x + d * 0.6, y + 0.4, z], [x + d * 1.0, y + 0.5 + q() * 0.4, z + 0.1]], 0.035, { seg: 8 }); } }
      // the great oak: a trunk as wide as a cart, roots like walls, a hollow up in it, its crown
      const OX = 12.4, OZ = -8.6;
      s.cyl("#4a3428", [OX, 0, OZ], [OX + 0.2, 4.4, OZ], 1.0, 0.7, { seg: 14 });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3; s.tube("#4a3428", [[OX + Math.cos(a) * 0.6, 0.9, OZ + Math.sin(a) * 0.5], [OX + Math.cos(a) * 1.4, 0.3, OZ + Math.sin(a) * 1.0], [OX + Math.cos(a) * 2.2, 0.02, OZ + Math.sin(a) * 1.4]], 0.2, { seg: 10 }); }
      for (let y = 0.4; y < 4.2; y += 0.34) s.ring("#3a281e", OX + 0.1, y, OZ, 0.95 - y * 0.06, 0.03, { r: [PI / 2, 0, (q() - 0.5) * 0.2] });
      s.ball("#120c14", OX + 0.25, 3.1, OZ + 0.66, [0.42, 0.5, 0.2]); s.ring("#5a4232", OX + 0.25, 3.1, OZ + 0.7, 0.44, 0.06, { s: [1, 1.18, 1] });
      for (const [dx, dy, ex, ey] of [[-0.4, 4.0, -2.8, 5.0], [0.6, 4.2, 3.0, 5.2], [0.1, 4.4, -0.6, 6.0], [0.3, 3.8, 2.2, 4.1]]) s.tube("#4a3428", [[OX + dx, dy, OZ], [OX + (dx + ex) / 2, (dy + ey) / 2 + 0.2, OZ + 0.2], [OX + ex, ey, OZ - 0.2]], 0.24, { seg: 10 });
      for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = 2.0 + q() * 1.3; s.add(puff, ["#1f4a30", "#24553a", "#1a3f2a", "#2a5c40"][i % 4], { p: [OX + Math.cos(a) * r, 5.4 + Math.sin(a * 2) * 0.6 + q() * 0.6, OZ - 0.6 + Math.sin(a) * 0.8], s: [1.0 + q() * 0.4, 0.8, 0.9] }); }
      // the watch: a lookout in its branches, a ladder of rope, a lantern
      const PX = OX + 2.0, PY = 3.6;
      s.box(WOOD, PX, PY, OZ + 0.4, 1.8, 0.1, 1.4); for (const [x, z] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) s.cyl(DARKWOOD, [PX + x, PY, OZ + 0.4 + z], [PX + x, PY + 0.9, OZ + 0.4 + z], 0.04, 0.04, { seg: 5 });
      for (const d of [-1, 1]) s.box("#5a3a4a", PX + d * 0.5, PY + 1.12, OZ + 0.4, 1.2, 0.06, 1.6, { r: [0, 0, d * -0.5] });
      s.box(WOOD, PX, PY + 0.55, OZ + 1.08, 1.8, 0.06, 0.05);
      for (const d of [-0.18, 0.18]) s.cyl("#c8b89a", [PX + d, PY, OZ + 1.1], [PX + d, 0, OZ + 1.3], 0.015, 0.015, { seg: 4 });
      for (let k = 1; k < 9; k++) s.box("#8a6a42", PX, PY * (1 - k / 9), OZ + 1.1 + 0.2 * (k / 9), 0.42, 0.04, 0.05);
      s.cyl(IRON, [PX + 0.7, PY + 0.9, OZ + 1.0], [PX + 0.7, PY + 0.7, OZ + 1.0], 0.008, 0.008, { seg: 4 }); s.ball(LAMP, PX + 0.7, PY + 0.6, OZ + 1.0, [0.09, 0.12, 0.09], { glow: true });
      // stones and tall grass in the clearing, a pair of owl-shaped stones by the path
      for (let k = 0; k < 40; k++) { const x = q() * L, z = -5 - q() * 5; if (Math.abs(x - OX) < 2.4 && z < -6.8) continue; if (q() < 0.3) rock(s, q, x, 0.05, z, 0.16 + q() * 0.2, ["#5a5e74", "#6a6e84"]); else tuft(s, q, x, z, "#3f6a40"); }
      for (const x of [5.6, 19.8]) { s.lathe("#7a7e94", [[0.001, 0], [0.3, 0], [0.34, 0.4], [0.24, 0.66], [0.001, 0.7]], { p: [x, 0, -4.4], seg: 12 }); for (const d of [-1, 1]) { s.ball("#e8d890", x + 0.28, 0.48, -4.4 + d * 0.1, 0.06, { glow: true }); s.cone("#7a7e94", [x, 0.66, -4.4 + d * 0.12], [x, 0.82, -4.4 + d * 0.16], 0.05, { seg: 4 }); } }
      for (let k = 0; k < 24; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.4) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.1 + q() * 0.08); else tuft(s, q, x, -3.7 - q() * 0.4, "#46804a"); }
      for (let k = 0; k < 50; k++) pl.box(["#6a6a5a", "#4a5a46", "#8a7a5a"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.1, 0.01, 0.03, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // the oak's roots, risen out of the ground in a bank
        s.box("#43372a", (a + b) / 2, (y - 0.1) / 2, mid, b - a - 0.06, y - 0.1, zd - 0.2);
        for (let x = a + 0.1; x < b; x += 0.36 + q() * 0.2) s.tube("#4a3428", [[x, y - 0.04, zb + 0.1], [x + 0.1, y * 0.6, zf - 0.04], [x - 0.08, 0.02, zf + 0.1]], 0.07, { seg: 8 });
        slab(a - 0.04, b + 0.04, y, "#4f8a48", 0.12);
      } else {
        // a platform in the branches, held on two of them
        for (const x of [a + 0.2, b - 0.2]) s.tube("#4a3428", [[x, y0, mid], [x + (x < (a + b) / 2 ? 0.2 : -0.2), (y0 + y) / 2, mid], [x, y - 0.06, mid]], 0.09, { seg: 8 });
        for (let x = a; x < b; x += 0.22) s.box(q() < 0.5 ? WOOD : "#6a4630", x + 0.11, y - 0.04, mid, 0.2, 0.07, zd);
        slab(a, b, y + 0.01, "#8a6440", 0.04);
        for (let x = a + 0.3; x < b; x += 0.8) s.add(puff, "#24553a", { p: [x, y + 0.5, zb], s: [0.4, 0.3, 0.3] });
      }
    },
    live(group) {
      // the owl in the hollow: it turns its head to look, and blinks
      const OX = 12.4, OZ = -8.6, heads = [], eyes = [];
      const place = onTiles(group, OX + 0.25, () => {
        const o = new T.Group();
        o.add(made((s) => { s.ball("#8a6a4a", 0, 2.92, OZ + 0.7, [0.26, 0.3, 0.22]); s.ball("#c8a878", 0.02, 2.88, OZ + 0.84, [0.16, 0.2, 0.1]); for (const d of [-1, 1]) s.ball("#6a4a34", d * 0.22, 2.9, OZ + 0.68, [0.08, 0.22, 0.16]); }, "#c8c8e0"));
        const head = made((s) => { s.ball("#8a6a4a", 0, 0, 0, [0.24, 0.2, 0.2]); for (const d of [-1, 1]) { s.ball("#e8d8b8", d * 0.1, 0.0, 0.13, [0.09, 0.09, 0.05]); s.cone("#6a4a34", [d * 0.14, 0.14, 0], [d * 0.2, 0.3, 0], 0.05, { seg: 4 }); } s.cone("#d8a040", [0, -0.02, 0.17], [0, -0.1, 0.2], 0.03, { seg: 4 }); }, "#c8c8e0");
        const eye = made((s) => { for (const d of [-1, 1]) { s.ball("#ffd84a", d * 0.1, 0.0, 0.16, [0.05, 0.05, 0.03], { glow: true }); s.ball("#140c08", d * 0.1, 0.0, 0.185, [0.022, 0.03, 0.01]); } });
        head.add(eye); head.position.set(0, 3.28, OZ + 0.72); o.add(head); heads.push(head); eyes.push(eye);
        return o;
      });
      const flies = fireflies(group, 28, -4.6, -10, 0.3, 2.6, "#e8ffb0");
      return (f, cx, LEN) => {
        place(cx, LEN);
        const look = Math.sin(f.t * 0.5) > 0.6 ? 0.9 : Math.sin(f.t * 0.5) < -0.7 ? -0.9 : 0;
        for (const h of heads) h.rotation.y += (look - h.rotation.y) * Math.min(1, f.dt * 3);
        const blink = (f.t % 4.3) < 0.14;
        for (const e of eyes) e.scale.y = blink ? 0.1 : 1;
        flies(f, cx, LEN);
      };
    },
  },
  ...PLACES_W3,
};

export const GROUND_W2 = {
  // moss and earth, fern fronds fallen on the path
  fernhollow: (x, N, q) => {
    x.fillStyle = "#4a5a3e"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1400; i++) { x.fillStyle = ["rgba(60,80,50,.5)", "rgba(110,130,80,.4)", "rgba(80,64,44,.45)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 9, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    x.fillStyle = "rgba(104,86,60,.6)"; x.fillRect(0, N * 0.32, N, N * 0.36);
    for (let i = 0; i < 90; i++) { x.save(); x.translate(q() * N, q() * N); x.rotate(q() * TAU); x.strokeStyle = "rgba(90,150,80,.7)"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(28, 0); x.stroke(); for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(4 + k * 4, 0); x.lineTo(6 + k * 4, -7 + k * 0.8); x.moveTo(4 + k * 4, 0); x.lineTo(6 + k * 4, 7 - k * 0.8); x.stroke(); } x.restore(); }
  },
  // flagstones by the mill, wet, flour spilled on them
  millrace: (x, N, q) => {
    x.fillStyle = "#4e5260"; x.fillRect(0, 0, N, N);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { x.fillStyle = mix("#6a6e80", q() < 0.5 ? "#5a5e70" : "#7a7e90", q()); x.beginPath(); x.roundRect(c * (N / 6) + (r % 2) * 20 + 3, r * (N / 8) + 3, N / 6 - 6, N / 8 - 6, 8); x.fill(); }
    for (let i = 0; i < 120; i++) { x.fillStyle = "rgba(232,220,192,.35)"; x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 10, 2 + q() * 5, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 60; i++) { x.fillStyle = "rgba(120,170,220,.25)"; x.beginPath(); x.ellipse(q() * N, q() * N, 6 + q() * 16, 3 + q() * 6, 0, 0, TAU); x.fill(); }
  },
  // a farm track, berries trodden into it
  bramble: (x, N, q) => {
    x.fillStyle = "#5a5038"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1400; i++) { x.fillStyle = ["rgba(80,70,48,.5)", "rgba(130,118,84,.4)", "rgba(70,90,50,.4)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 8, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (const y of [0.38, 0.62]) { x.fillStyle = "rgba(60,48,32,.6)"; x.fillRect(0, N * y - 10, N, 20); }
    for (let i = 0; i < 70; i++) { x.fillStyle = q() < 0.7 ? "rgba(60,20,70,.7)" : "rgba(200,50,40,.7)"; x.beginPath(); x.arc(q() * N, q() * N, 2 + q() * 2, 0, TAU); x.fill(); }
  },
  // dark earth under the oak, leaves and acorns
  owlswatch: (x, N, q) => {
    x.fillStyle = "#3e3a34"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1300; i++) { x.fillStyle = ["rgba(70,60,48,.5)", "rgba(110,96,70,.4)", "rgba(50,60,44,.45)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 8, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 300; i++) { x.fillStyle = ["rgba(150,110,60,.6)", "rgba(120,130,70,.55)", "rgba(170,90,50,.55)"][i % 3]; x.save(); x.translate(q() * N, q() * N); x.rotate(q() * 3); x.beginPath(); x.ellipse(0, 0, 7, 3, 0, 0, TAU); x.fill(); x.restore(); }
    for (let i = 0; i < 40; i++) { const ax = q() * N, ay = q() * N; x.fillStyle = "rgba(140,100,50,.8)"; x.beginPath(); x.ellipse(ax, ay, 3, 4, 0, 0, TAU); x.fill(); x.fillStyle = "rgba(80,60,30,.8)"; x.fillRect(ax - 3, ay - 5, 6, 2.5); }
  },
  ...GROUND_W3,
};
