// LAMPLIT TOYS, the forest beyond the city gate, where Für Elise is played: the meadow
// gate, the brook, the willow ford. Claude's own drawing; toys-world.js lays them as it
// lays Vienna's places, and each one brings its own lanterns on wooden posts.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";

const puff = new T.IcosahedronGeometry(1, 1), chip = new T.IcosahedronGeometry(1, 0);
const LAMP = "#ffd27a", BARK = "#4a3024", WOOD = "#7a5234", DARKWOOD = "#4f3322", IRON = "#2a2230";
const LEAF = ["#2f6e46", "#3a804f", "#27603d", "#4a9158"], DEEP = ["#1d4a34", "#22553a", "#183f2d"];
const STONE = ["#7c7f94", "#8d90a6", "#6c6f86"], MOSS = "#4f8a48";

/* -------------------------------------------------------------- the things a wood is made of */
// a lantern on a crooked wooden post, as the forest folk hang them
export function lanternPost(s, x, z, h = 2.05) {
  s.cyl(DARKWOOD, [x, 0, z], [x - 0.03, h, z], 0.07, 0.055, { seg: 7 });
  s.box(DARKWOOD, x + 0.2, h - 0.04, z, 0.5, 0.07, 0.07, { r: [0, 0, -0.06] });
  s.cyl(IRON, [x + 0.4, h - 0.07, z], [x + 0.4, h - 0.2, z], 0.01, 0.01, { seg: 4 });
  s.cone(IRON, [x + 0.4, h - 0.3, z], [x + 0.4, h - 0.18, z], 0.13, { seg: 4 });
  s.box(LAMP, x + 0.4, h - 0.45, z, 0.15, 0.25, 0.15, { glow: true });
  for (const d of [-1, 1]) s.box(IRON, x + 0.4 + d * 0.08, h - 0.45, z + 0.08, 0.02, 0.27, 0.02);
  s.box(IRON, x + 0.4, h - 0.6, z, 0.19, 0.03, 0.19);
  s.lathe(DARKWOOD, [[0.001, 0], [0.16, 0], [0.1, 0.12], [0.001, 0.14]], { p: [x, 0, z], seg: 8 });
}
// a round toy tree: a trunk, and a crown of soft green puffs
function oak(s, q, x, z, h, cols = LEAF) {
  s.cyl(BARK, [x, 0, z], [x + (q() - 0.5) * 0.2, h * 0.55, z], 0.13 + h * 0.02, 0.09, { seg: 8 });
  for (const d of [-1, 1]) s.cyl(BARK, [x, h * 0.42, z], [x + d * h * 0.16, h * 0.62, z], 0.05, 0.035, { seg: 6 });
  const n = 7 + Math.floor(q() * 4);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + q(), r = h * (0.16 + q() * 0.1), y = h * (0.64 + q() * 0.26);
    s.add(puff, cols[Math.floor(q() * cols.length)], { p: [x + Math.cos(a) * h * 0.2, y, z + Math.sin(a) * h * 0.12], s: [r, r * 0.86, r] });
  }
  s.add(puff, cols[0], { p: [x, h * 0.9, z], s: [h * 0.2, h * 0.17, h * 0.2] });
}
// a fir: three green skirts
function fir(s, q, x, z, h, col) {
  s.cyl(BARK, [x, 0, z], [x, h * 0.25, z], 0.1, 0.08, { seg: 7 });
  for (let i = 0; i < 3; i++) s.cone(mix(col, "#ffffff", i * 0.04), [x, h * (0.18 + i * 0.22), z], [x, h * (0.6 + i * 0.2), z], (0.7 - i * 0.17) * h * 0.36, { seg: 9 });
}
// a birch, pale in the lamplight
function birch(s, q, x, z, h) {
  s.cyl("#e8e2d0", [x, 0, z], [x + 0.06, h * 0.8, z], 0.07, 0.05, { seg: 8 });
  for (let y = 0.2; y < h * 0.75; y += 0.22 + q() * 0.2) s.box("#2a2430", x + 0.02, y, z + 0.06, 0.09, 0.025, 0.02, { r: [0, 0, (q() - 0.5) * 0.4] });
  for (let i = 0; i < 6; i++) s.add(puff, ["#8ab84a", "#a4c85a", "#74a040"][i % 3], { p: [x + (q() - 0.5) * 0.7, h * (0.7 + q() * 0.3), z + (q() - 0.5) * 0.3], s: [0.3 + q() * 0.16, 0.36, 0.28] });
}
// a weeping willow: a heavy trunk, a dome, and long strands down to the water
function willow(s, q, x, z, h, lit = false) {
  s.cyl(BARK, [x, 0, z], [x + 0.1, h * 0.45, z], 0.3, 0.2, { seg: 9 });
  for (const d of [-1, 1]) s.tube(BARK, [[x, h * 0.35, z], [x + d * 0.5, h * 0.55, z], [x + d * 1.0, h * 0.62, z + 0.1]], 0.08, { seg: 10 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.add(puff, ["#4f8f50", "#5c9c58", "#467f48"][i % 3], { p: [x + Math.cos(a) * h * 0.22, h * (0.68 + q() * 0.12), z + Math.sin(a) * h * 0.14], s: [h * 0.18, h * 0.12, h * 0.16] }); }
  s.add(puff, "#5c9c58", { p: [x, h * 0.82, z], s: [h * 0.26, h * 0.14, h * 0.2] });
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU, rx = h * (0.3 + q() * 0.12), x0 = x + Math.cos(a) * rx, z0 = z + Math.sin(a) * rx * 0.5, top = h * (0.62 + q() * 0.1), bot = h * (0.08 + q() * 0.22);
    s.cyl(["#78b060", "#8cc06a", "#6aa058"][i % 3], [x0, top, z0], [x0 + Math.cos(a) * 0.12, bot, z0], 0.045, 0.022, { seg: 5 });
  }
  if (lit) for (const [dx, dy] of [[-0.6, 0.52], [0.7, 0.46]]) { s.cyl(IRON, [x + dx, h * 0.62, z + 0.3], [x + dx, h * dy + 0.14, z + 0.3], 0.008, 0.008, { seg: 4 }); s.ball(LAMP, x + dx, h * dy, z + 0.3, [0.1, 0.13, 0.1], { glow: true }); }
}
const rock = (s, q, x, y, z, r, cols = STONE) => s.add(chip, cols[Math.floor(q() * cols.length)], { p: [x, y, z], s: [r * (1 + q() * 0.4), r * (0.6 + q() * 0.3), r * (0.8 + q() * 0.3)], r: [q(), q() * 3, q() * 0.3] });
const tuft = (s, q, x, z, col = "#3f7a3e") => { for (let k = 0; k < 4; k++) s.cone(col, [x + (k - 1.5) * 0.05, 0, z], [x + (k - 1.5) * 0.09, 0.18 + q() * 0.16, z + (q() - 0.5) * 0.06], 0.03, { seg: 4 }); };
const flower = (s, q, x, z) => { s.cyl("#3f7a3e", [x, 0, z], [x, 0.16 + q() * 0.1, z], 0.008, 0.008, { seg: 4 }); s.ball(["#f0e0ff", "#ffd8e8", "#fff0a0", "#c8b8ff"][Math.floor(q() * 4)], x, 0.22 + q() * 0.06, z, 0.04); };
// a long sheet of water, a little below the ground, with ripples of moonlight
function water(s, q, z0, z1, L, cols = ["#24487a", "#3a6aa0", "#6a9ad0"]) {
  s.box(cols[0], L / 2, 0.012, (z0 + z1) / 2, L, 0.03, Math.abs(z1 - z0));
  for (let k = 0; k < 56; k++) s.box(cols[1 + (k % 2)], q() * L, 0.03, z0 - q() * Math.abs(z1 - z0), 0.4 + q() * 1.2, 0.008, 0.05);
  for (let k = 0; k < 10; k++) s.box("#c8dcff", q() * L, 0.034, z0 - 0.3 - q() * (Math.abs(z1 - z0) - 0.6), 0.5 + q() * 0.8, 0.006, 0.03, { glow: true });
}
// the bank between the path and the water: a lip of earth, with grass on it
function bank(s, q, L, z, under) {
  for (let x = 0.2; x < L; x += 0.5 + q() * 0.4) { if (under(x, -0.6)) continue; s.add(chip, ["#3a4a2c", "#44562f"][Math.floor(q() * 2)], { p: [x, 0.0, z], s: [0.45, 0.14, 0.3], r: [0, q() * 3, 0] }); tuft(s, q, x + 0.1, z + 0.12); }
}

/* ------------------------------------------------------------------- the three places */
export const PLACES_W = {
  /* --------------------------------------------- the meadow gate: where the wood begins */
  meadowgate: {
    fog: "#18304a", ground: "#9aa88a", sky: [[0, "#040a20"], [0.45, "#0f1f48"], [0.8, "#283f6c"], [1, "#4f5f84"]], halo: "#ffd890", ledge: ["#6d6f84", "#7e8196", "#5f8f4c"], near: "#24402c", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#24402c", L / 2, 0.01, -14, L, 0.04, 22);
      // the meadow climbing to the wood: long low hills
      for (const [x, z, rx, ry, c] of [[4, -15, 9, 1.6, "#2c4c34"], [17, -16, 11, 2.0, "#284831"], [27, -15, 8, 1.4, "#2c4c34"], [10, -21, 12, 3.0, "#1d3a2b"], [23, -22, 12, 3.4, "#1b3628"]]) s.ball(c, x, -0.2, z, [rx, ry, 4]);
      // the wood's dark edge behind the meadow
      for (let x = -0.4; x < L; x += 0.7 + q() * 0.7) { const z = -12.5 - q() * 3, h = 3.6 + q() * 2.2; if (q() < 0.5) fir(s, q, x, z, h, DEEP[Math.floor(q() * 3)]); else oak(s, q, x, z, h * 0.9, DEEP); }
      // the gate: two great posts, a shingled roof over a beam, a lantern, and a sign with a note on it
      const GX = 13.2, GZ = -6.4;
      for (const d of [-1, 1]) { s.cyl(DARKWOOD, [GX + d * 1.5, 0, GZ], [GX + d * 1.5, 3.1, GZ], 0.2, 0.17, { seg: 10 }); s.lathe(STONE[0], [[0.001, 0], [0.34, 0], [0.28, 0.3], [0.001, 0.32]], { p: [GX + d * 1.5, 0, GZ], seg: 10 }); s.ball(LAMP, GX + d * 1.5, 3.2, GZ, 0.1, { glow: true }); }
      s.box(WOOD, GX, 2.85, GZ, 3.6, 0.22, 0.32); s.box(DARKWOOD, GX, 2.5, GZ, 3.0, 0.1, 0.16);
      for (const d of [-1, 1]) s.box("#6a3c2c", GX + d * 0.95, 3.18, GZ, 2.1, 0.08, 0.9, { r: [0, 0, d * -0.32] });
      for (let i = 0; i < 9; i++) s.box(i % 2 ? "#7a4632" : "#6a3c2c", GX - 1.75 + i * 0.44, 3.02 - Math.abs(i - 4) * 0.02, GZ + 0.42, 0.4, 0.06, 0.08);
      s.box("#e8dcb8", GX, 2.15, GZ + 0.12, 1.1, 0.5, 0.06); s.box(DARKWOOD, GX, 2.15, GZ + 0.09, 1.22, 0.6, 0.04);
      s.ball("#2a1a14", GX - 0.12, 2.06, GZ + 0.16, [0.09, 0.065, 0.03]); s.box("#2a1a14", GX - 0.04, 2.24, GZ + 0.16, 0.025, 0.36, 0.02); s.box("#2a1a14", GX + 0.06, 2.38, GZ + 0.16, 0.2, 0.05, 0.02, { r: [0, 0, -0.5] });
      // its two leaves stand open, toward the wood
      for (const d of [-1, 1]) { const hx = GX + d * 1.38; for (const y of [0.4, 1.4]) s.box(WOOD, hx - d * 0.2, y, GZ - 0.55, 0.08, 0.1, 1.1, { r: [0, d * 0.4, 0] }); s.box(WOOD, hx - d * 0.26, 0.9, GZ - 0.6, 0.07, 1.2, 0.08, { r: [0, d * 0.4, 0.4 * d] }); }
      s.cyl(IRON, [GX, 2.4, GZ + 0.2], [GX, 1.95, GZ + 0.2], 0.01, 0.01, { seg: 4 });
      // the fence along the meadow, broken where the gate is
      for (let x = 0.3; x < L; x += 1.25) { if (Math.abs(x - GX) < 2.1) continue; s.cyl(WOOD, [x, 0, -5.9], [x, 1.05, -5.9], 0.06, 0.05, { seg: 6 }); if (x + 1.25 < L && Math.abs(x + 1.25 - GX) >= 2.1 && !(x < GX && x + 1.25 > GX)) for (const y of [0.45, 0.85]) s.box(WOOD, x + 0.62, y, -5.9, 1.3, 0.07, 0.05, { r: [0, 0, (q() - 0.5) * 0.08] }); }
      // haystacks, and a cart
      for (const [x, z, k] of [[4.4, -8.6, 1], [6.0, -9.4, 0.8], [20.6, -8.8, 1.1], [24.4, -9.6, 0.85]]) { s.lathe("#c9a24a", [[0.001, 0], [0.9 * k, 0], [0.86 * k, 0.5 * k], [0.62 * k, 1.1 * k], [0.28 * k, 1.5 * k], [0.001, 1.62 * k]], { p: [x, 0, z], seg: 16 }); s.ring("#9a7a34", x, 0.55 * k, z, 0.86 * k, 0.04, { r: [PI / 2, 0, 0] }); s.cyl(DARKWOOD, [x, 1.5 * k, z], [x, 1.85 * k, z], 0.03); }
      // oaks standing alone in the meadow, a birch or two
      for (const [x, z, h] of [[2.0, -10.4, 3.4], [9.0, -9.0, 2.8], [17.6, -10.8, 3.6], [22.6, -7.8, 2.6]]) oak(s, q, x, z, h);
      birch(s, q, 10.6, -7.6, 2.6); birch(s, q, 16.0, -7.4, 2.4);
      // the meadow in flower, by the fence and in front of it
      for (let k = 0; k < 90; k++) { const x = q() * L, z = -6.2 - q() * 5; if (Math.abs(x - GX) < 1.5 && z > -7.2) continue; if (q() < 0.5) flower(s, q, x, z); else tuft(s, q, x, z, "#46804a"); }
      for (let k = 0; k < 24; k++) { const x = q() * L; if (under(x, -0.4)) continue; flower(s, q, x, -3.6 - q() * 0.5); }
      // a stile of stones beside the gate, and a milestone pointing into the wood
      s.box(STONE[1], 4.0, 0.42, -3.9, 0.36, 0.84, 0.24); s.box(STONE[0], 4.0, 0.86, -3.9, 0.42, 0.08, 0.3); s.box("#e8dcb8", 4.0, 0.56, -3.77, 0.2, 0.12, 0.01);
      for (let k = 0; k < 50; k++) pl.box(["#6aa05a", "#c8c060", "#e8e0f0"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.06, 0.01, 0.04, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // a dry stone wall, its top grown over
        s.box("#5d6076", (a + b) / 2, (y - 0.08) / 2, (zb + zf) / 2 - 0.04, b - a, y - 0.08, zd - 0.1);
        for (let yy = 0.12; yy < y - 0.1; yy += 0.2) for (let x = a + 0.12 + q() * 0.14; x < b - 0.1; x += 0.28 + q() * 0.18) s.add(chip, STONE[Math.floor(q() * 3)], { p: [x, yy, zf - 0.08], s: [0.15 + q() * 0.05, 0.09, 0.05], r: [0, 0, (q() - 0.5) * 0.4] });
        slab(a - 0.04, b + 0.04, y, MOSS, 0.1);
        for (let x = a + 0.1; x < b; x += 0.22) if (q() < 0.5) tuft(s, q, x, zf - 0.1, "#5f9a50");
      } else {
        // a haystack's loft: a rack of poles, the hay on top
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 3) for (const z of [zb + 0.1, zf - 0.1]) s.cyl(DARKWOOD, [x, y0, z], [x, y, z], 0.045, 0.04, { seg: 6 });
        s.box("#c9a24a", (a + b) / 2, y - 0.02, mid, b - a + 0.1, 0.18, zd + 0.06);
        for (let x = a; x < b; x += 0.12) s.cone("#d8b45a", [x, y + 0.04, zf], [x + (q() - 0.5) * 0.1, y + 0.16 + q() * 0.1, zf + 0.04], 0.04, { seg: 4 });
        slab(a, b, y + 0.06, "#d8b45a", 0.06);
      }
    },
    live(group) { return fireflies(group, 36, -3.6, -9, 0.3, 2.2, "#f4ff9a"); },
  },

  /* --------------------------------------------- the brook: water beside the path, all the way */
  brook: {
    fog: "#162a48", ground: "#8e9a92", sky: [[0, "#040b22"], [0.45, "#0c1d46"], [0.8, "#213c6a"], [1, "#3f5a82"]], halo: "#ffdca0", ledge: ["#5f6a74", "#707b86", "#5a8a4c"], near: "#1f3a30", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1f3a2c", L / 2, 0.0, -18.5, L, 0.04, 15);
      // the near bank, the brook, the far bank
      bank(s, q, L, -5.5, under);
      water(s, q, -5.8, -9.6, L);
      for (let x = 0; x < L; x += 0.35 + q() * 0.3) { const z = -5.7 - q() * 0.3; if (q() < 0.55) { s.cyl("#5a7a3a", [x, 0, z], [x + (q() - 0.5) * 0.1, 0.6 + q() * 0.4, z], 0.012, 0.01, { seg: 4 }); if (q() < 0.5) s.cyl("#6a4228", [x, 0.42 + q() * 0.2, z], [x, 0.6 + q() * 0.2, z], 0.032, 0.032, { seg: 6 }); } }
      // stones in the water, lily pads, a frog's lantern on one of them
      for (let k = 0; k < 18; k++) rock(s, q, q() * L, 0.04, -6.4 - q() * 3, 0.16 + q() * 0.2, ["#6a6e86", "#5c607a", "#7a7e96"]);
      for (let k = 0; k < 22; k++) { const x = q() * L, z = -6.2 - q() * 3; s.cyl(["#3a7a44", "#2f6a3c"][k % 2], [x, 0.03, z], [x, 0.05, z], 0.18 + q() * 0.1, 0.18, { seg: 12 }); if (q() < 0.25) s.ball(["#ffd8e8", "#fff0c0"][k % 2], x + 0.06, 0.1, z, 0.06, { glow: k % 4 === 0 }); }
      // the far bank: a lip of earth, alders crowding to the water, the hill behind
      s.box("#2c4430", L / 2, 0.06, -10.6, L, 0.32, 2.0);
      for (let x = 0.2; x < L; x += 0.8 + q() * 0.9) { const z = -10.4 - q() * 1.6; if (q() < 0.65) oak(s, q, x, z, 2.6 + q() * 1.6, DEEP); else birch(s, q, x, z, 2.4 + q()); }
      for (let x = -0.2; x < L; x += 1.0 + q()) fir(s, q, x, -14 - q() * 3, 4.2 + q() * 2.4, DEEP[Math.floor(q() * 3)]);
      s.ball("#1a3326", 8, -0.6, -22, [13, 4, 4]); s.ball("#17301f", 22, -0.8, -23, [12, 4.6, 4]);
      // a little bridge of planks over the water, once in a while
      const BX = 17.4;
      for (let i = 0; i < 9; i++) s.box(i % 2 ? WOOD : "#6a4630", BX - 0.8 + i * 0.2, 0.22 + Math.sin((i / 8) * PI) * 0.22, -7.7, 0.18, 0.06, 3.8, { r: [0, 0, 0] });
      for (const d of [-1, 1]) { for (const z of [-5.9, -9.5]) s.cyl(DARKWOOD, [BX + d * 0.85, 0, z], [BX + d * 0.85, 0.75, z], 0.05, 0.045, { seg: 6 }); s.box(DARKWOOD, BX + d * 0.85, 0.72, -7.7, 0.06, 0.06, 3.7); }
      s.ball(LAMP, BX + 0.85, 0.86, -5.9, 0.08, { glow: true });
      // reeds and stones at the path's edge, where there is no ledge
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.12 + q() * 0.08); else tuft(s, q, x, -3.6 - q() * 0.5, "#4a7a40"); }
      for (let k = 0; k < 40; k++) pl.box(["#6a7468", "#8a9488", "#5a6a5a"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.08 + q() * 0.06, 0.01, 0.06, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // mossy boulders, piled along the bank
        for (let x = a + 0.15; x < b - 0.05; x += 0.42 + q() * 0.14) rock(s, q, x, y * 0.42, mid, 0.32 + q() * 0.08, ["#5c6274", "#666c80", "#545a6c"]);
        s.box("#4f5468", (a + b) / 2, (y - 0.1) / 2, mid, b - a - 0.1, y - 0.1, zd - 0.24);
        slab(a, b, y, MOSS, 0.12);
        for (let x = a + 0.1; x < b; x += 0.18) s.cone(q() < 0.5 ? "#5f9a50" : "#4a8442", [x, y - 0.05, zf - 0.02], [x + (q() - 0.5) * 0.06, y + 0.05 + q() * 0.06, zf], 0.035, { seg: 4 });
      } else {
        // a fallen alder, lodged across two boulders
        s.cyl("#5a3c2a", [a - 0.1, y - 0.12, mid], [b + 0.1, y - 0.1, mid], 0.24, 0.2, { seg: 12, r: [0, 0, 0] });
        for (let x = a + 0.3; x < b; x += 0.7) s.ring("#3e2a1e", x, y - 0.11, mid, 0.235, 0.02, { r: [0, PI / 2, 0] });
        for (const x of [a + 0.3, b - 0.3]) rock(s, q, x, y0 + (y - y0) * 0.4, mid, 0.34, ["#5c6274", "#666c80"]);
        slab(a, b, y + 0.04, "#6a4a32", 0.06);
        for (let x = a + 0.2; x < b; x += 0.5) if (q() < 0.6) s.add(puff, "#5a9a4c", { p: [x, y + 0.05, zf - 0.1], s: [0.1, 0.05, 0.08] });
      }
    },
    live(group) {
      // paper lanterns floating down the brook, and fireflies over it
      const boats = [], mats = [toon({ color: "#d8d0c0" }), outline("#0c1428", 0.025)], glow = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
      const b = new Solid(); b.lathe("#e8dcc0", [[0.001, 0], [0.18, 0.0], [0.22, 0.06], [0.001, 0.07]], { seg: 10 }); b.ball("#ffcf7a", 0, 0.16, 0, [0.09, 0.12, 0.09], { glow: true });
      const geo = weld(b.l), gl = weld(b.glow);
      for (let i = 0; i < 5; i++) { const g = new T.Group(); g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1]), new T.Mesh(gl, glow)); g.userData = { z: -6.6 - (i % 3) * 1.0, k: i * 9.3 }; group.add(g); boats.push(g); }
      const flies = fireflies(group, 26, -5.6, -10, 0.2, 1.8, "#d8ffb0");
      return (f, cx, LEN) => {
        for (const g of boats) { const W = 30, x = ((f.t * 0.3 + g.userData.k) % W) - W / 2; g.position.set(cx + x, 0.04 + Math.sin(f.t * 1.3 + g.userData.k) * 0.02, g.userData.z); g.rotation.y = f.t * 0.2 + g.userData.k; }
        flies(f, cx, LEN);
      };
    },
  },

  /* --------------------------------------------- the willow ford: shallow water, stepping stones */
  willowford: {
    fog: "#1a2c44", ground: "#8a947e", sky: [[0, "#060a22"], [0.45, "#12204a"], [0.8, "#2c3c66"], [1, "#56607e"]], halo: "#ffe0a0", ledge: ["#6a6050", "#7a705e", "#5a8a4c"], near: "#22382a", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#22382a", L / 2, 0.0, -20, L, 0.04, 14);
      // the ford: wide shallow water, stones across it, a rope with lanterns over it
      water(s, q, -6.0, -12.4, L, ["#1e3e5e", "#2e5a7e", "#4a7aa0"]);
      bank(s, q, L, -5.7, under);
      const FX = 8.0;
      for (let i = 0; i < 9; i++) { const z = -6.4 - i * 0.7, x = FX + Math.sin(i * 1.3) * 0.4; s.add(chip, ["#8a8ea4", "#7a7e96"][i % 2], { p: [x, 0.06, z], s: [0.34, 0.12, 0.26], r: [0, q() * 3, 0] }); }
      for (const z of [-6.1, -12.2]) s.cyl(DARKWOOD, [FX - 1.2, 0, z], [FX - 1.2, 1.9, z], 0.07, 0.06, { seg: 6 });
      s.tube("#c8b89a", [[FX - 1.2, 1.85, -6.1], [FX - 1.1, 1.55, -9.1], [FX - 1.2, 1.85, -12.2]], 0.015, { seg: 16 });
      for (const [z, y] of [[-7.4, 1.62], [-9.1, 1.56], [-10.8, 1.62]]) { s.cyl(IRON, [FX - 1.15, y, z], [FX - 1.15, y - 0.16, z], 0.008, 0.008, { seg: 4 }); s.ball(LAMP, FX - 1.15, y - 0.26, z, [0.09, 0.12, 0.09], { glow: true }); }
      // the great willows, two with lanterns in their hair
      for (const [x, z, h, lit] of [[3.0, -6.9, 3.6, true], [12.8, -7.4, 4.0, false], [19.4, -6.8, 3.4, true], [25.0, -7.6, 3.8, false]]) willow(s, q, x, z, h, lit);
      for (const [x, z, h] of [[6.4, -13.2, 4.2], [15.6, -13.6, 4.6], [22.6, -13.0, 4.0]]) willow(s, q, x, z, h);
      // the far bank, and the wood
      s.box("#2a4030", L / 2, 0.05, -13.4, L, 0.3, 1.8);
      for (let x = -0.3; x < L; x += 0.9 + q() * 0.9) { const z = -15 - q() * 3; if (q() < 0.6) fir(s, q, x, z, 3.8 + q() * 2.2, DEEP[Math.floor(q() * 3)]); else oak(s, q, x, z, 3.2 + q() * 1.2, DEEP); }
      // a raft tied at the bank, a heron who is not real
      s.box(WOOD, 16.2, 0.08, -6.6, 1.6, 0.1, 0.9); for (let i = 0; i < 5; i++) s.cyl("#6a4630", [15.5 + i * 0.36, 0.1, -6.15], [15.5 + i * 0.36, 0.1, -7.05], 0.08, 0.08, { seg: 7 });
      s.cyl(DARKWOOD, [17.1, 0, -6.2], [17.1, 0.9, -6.2], 0.045); s.tube("#c8b89a", [[17.1, 0.6, -6.2], [16.9, 0.25, -6.4], [16.6, 0.14, -6.5]], 0.012, { seg: 8 });
      const hx = 10.6, hz = -9.6; s.cyl("#3a3a44", [hx, 0, hz], [hx, 0.7, hz], 0.015, 0.015, { seg: 4 }); s.cyl("#3a3a44", [hx + 0.08, 0, hz], [hx + 0.06, 0.7, hz], 0.015, 0.015, { seg: 4 }); s.ball("#b8c0d8", hx + 0.04, 0.86, hz, [0.2, 0.14, 0.12]); s.tube("#b8c0d8", [[hx + 0.16, 0.92, hz], [hx + 0.24, 1.2, hz], [hx + 0.18, 1.34, hz]], 0.035, { seg: 8 }); s.cone("#e0a040", [hx + 0.2, 1.36, hz], [hx + 0.42, 1.32, hz], 0.03, { seg: 5 });
      // roots and stones by the path
      for (let k = 0; k < 26; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.4) rock(s, q, x, 0.04, -3.7 - q() * 0.4, 0.1 + q() * 0.1); else if (q() < 0.6) s.tube(BARK, [[x - 0.3, 0.0, -3.8], [x, 0.1, -3.7], [x + 0.3, 0.0, -3.9]], 0.04, { seg: 8 }); else tuft(s, q, x, -3.7 - q() * 0.4, "#4f8a48"); }
      for (let k = 0; k < 60; k++) pl.box(["#c8b048", "#8ab84a", "#a07838"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.07, 0.01, 0.04, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // a great flat stone in a tangle of willow roots
        s.box("#6a6458", (a + b) / 2, (y - 0.1) / 2, mid, b - a - 0.06, y - 0.1, zd - 0.2);
        for (let x = a + 0.2; x < b; x += 0.36 + q() * 0.2) s.tube(BARK, [[x, y - 0.02, zf - 0.1], [x + 0.06, y * 0.55, zf + 0.04], [x - 0.04, 0.02, zf + 0.12]], 0.05, { seg: 8 });
        slab(a - 0.04, b + 0.04, y, "#8a8270", 0.12);
        for (let x = a + 0.2; x < b; x += 0.4) if (q() < 0.5) s.add(puff, MOSS, { p: [x, y + 0.02, zf - 0.12], s: [0.14, 0.05, 0.1] });
      } else {
        // a platform of planks in a willow's arms, with a rope rail
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 3) s.cyl(BARK, [x, y0, mid], [x + (q() - 0.5) * 0.1, y, mid], 0.07, 0.06, { seg: 7 });
        for (let x = a; x < b; x += 0.22) s.box(q() < 0.5 ? WOOD : "#6a4630", x + 0.11, y - 0.04, mid, 0.2, 0.07, zd);
        for (const x of [a + 0.05, b - 0.05]) s.cyl(DARKWOOD, [x, y, zb + 0.1], [x, y + 0.5, zb + 0.1], 0.03, 0.03, { seg: 5 });
        s.tube("#c8b89a", [[a + 0.05, y + 0.46, zb + 0.1], [(a + b) / 2, y + 0.36, zb + 0.1], [b - 0.05, y + 0.46, zb + 0.1]], 0.014, { seg: 12 });
        slab(a, b, y + 0.01, "#8a6440", 0.04);
      }
    },
    live(group) {
      // the lanterns over the ford sway on their rope; fireflies over the water
      const flies = fireflies(group, 34, -5.8, -12, 0.2, 2.4, "#fff3a0");
      return (f, cx, LEN) => flies(f, cx, LEN);
    },
  },
};

// fireflies: small lights that drift and blink, a few over every stretch of the way
function fireflies(group, n, z0, z1, y0, y1, col) {
  const m = new T.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true }), geo = new T.SphereGeometry(0.035, 6, 5), flies = [];
  for (let i = 0; i < n; i++) { const f = new T.Mesh(geo, m.clone()); const h = (i * 0.618) % 1; f.userData = { x: h * 26.4, z: z0 + (z1 - z0) * ((i * 0.381) % 1), y: y0 + (y1 - y0) * ((i * 0.733) % 1), k: i * 1.7 }; group.add(f); flies.push(f); }
  return (fr, cx, LEN) => {
    for (const f of flies) {
      const u = f.userData, t = fr.t * 0.5 + u.k;
      f.position.set(Math.round((cx - u.x) / LEN) * LEN + u.x + Math.sin(t * 0.7) * 0.6, u.y + Math.sin(t * 1.3) * 0.25, u.z + Math.cos(t * 0.5) * 0.3);
      f.material.opacity = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.1));
    }
  };
}

export const GROUND_W = {
  // a track of earth through the grass
  meadowgate: (x, N, q) => {
    x.fillStyle = "#566a44"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1400; i++) { x.fillStyle = ["rgba(40,62,36,.45)", "rgba(120,150,90,.35)", "rgba(70,90,50,.4)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 10, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    x.fillStyle = "rgba(122,96,64,.75)"; x.fillRect(0, N * 0.3, N, N * 0.4);
    for (let i = 0; i < 500; i++) { x.fillStyle = ["rgba(90,70,48,.5)", "rgba(150,124,88,.45)", "rgba(70,56,40,.5)"][i % 3]; x.beginPath(); x.ellipse(q() * N, N * 0.3 + q() * N * 0.4, 2 + q() * 7, 1 + q() * 3, 0, 0, TAU); x.fill(); }
    for (let i = 0; i < 380; i++) { x.strokeStyle = q() < 0.5 ? "rgba(110,160,90,.65)" : "rgba(70,120,70,.7)"; x.lineWidth = 2; const gx = q() * N, gy = q() < 0.5 ? q() * N * 0.32 : N * 0.68 + q() * N * 0.32; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + q() * 6 - 3, gy - 6 - q() * 6); x.stroke(); }
  },
  // pebbles and wet moss beside the water
  brook: (x, N, q) => {
    x.fillStyle = "#4e5a52"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1700; i++) { const a = q(); x.fillStyle = a < 0.4 ? "rgba(120,128,130,.55)" : a < 0.7 ? "rgba(80,96,84,.5)" : "rgba(150,156,150,.45)"; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 6, 2 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 160; i++) { x.fillStyle = "rgba(80,130,70,.5)"; x.beginPath(); x.ellipse(q() * N, q() * N, 4 + q() * 14, 3 + q() * 6, q() * 3, 0, TAU); x.fill(); }
  },
  // soft earth, fallen willow leaves
  willowford: (x, N, q) => {
    x.fillStyle = "#5a5440"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1300; i++) { x.fillStyle = ["rgba(80,72,52,.5)", "rgba(130,120,88,.4)", "rgba(60,70,48,.45)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 9, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 420; i++) { x.fillStyle = ["rgba(200,180,80,.7)", "rgba(150,190,90,.6)", "rgba(170,130,60,.6)"][i % 3]; x.save(); x.translate(q() * N, q() * N); x.rotate(q() * 3); x.beginPath(); x.ellipse(0, 0, 6, 2, 0, 0, TAU); x.fill(); x.restore(); }
  },
};
