// LAMPLIT TOYS, the forest beyond the Music Box (Claude's Für Elise, stage 3, levels 12 to 20): Foxglove
// Bank, the Badger Sett, Hollow Oak, Moonlit Tarn, the Standing Stones, the Charcoal Kiln, the Rope
// Bridge, Frost Hollow, and the glade where the Cuckoo Clock stands. Claude's own drawing, at night;
// lanterns on posts all the way, as in the forest before it.
import { T } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";
import { puff, chip, LAMP, BARK, WOOD, DARKWOOD, IRON, DEEP, STONE, MOSS, GOLD_, lanternPost, oak, fir, birch, rock, tuft, flower, water, fireflies, fern, toadstool, made, onTiles } from "./toys-woods-kit.js";

/* -------------------------------------------------------------------- their things */
// a foxglove: a tall spike of bells, the lowest open first
function foxglove(s, q, x, z, h, col) {
  s.cyl("#3f7a3e", [x, 0, z], [x, h, z], 0.02, 0.012, { seg: 5 });
  for (let i = 0; i < 4; i++) s.add(puff, "#3a7040", { p: [x + (q() - 0.5) * 0.2, 0.06, z + (q() - 0.5) * 0.1], s: [0.16, 0.05, 0.1] });
  for (let i = 0; i < 9; i++) { const y = h * (0.35 + i * 0.07), r = 0.07 - i * 0.005; s.cone(mix(col, "#ffffff", i * 0.05), [x + 0.04, y + 0.06, z + 0.02], [x + 0.08, y - 0.06, z + 0.06], r, { seg: 7 }); }
}
// a burrow in a bank: a dark mouth, its rim of dug earth, sometimes two eyes
function burrow(s, x, y, z, r, eyes) {
  s.add(new T.CircleGeometry(r, 18), "#0c0806", { p: [x, y, z] });
  s.add(new T.TorusGeometry(r, r * 0.22, 6, 18), "#5a4030", { p: [x, y, z + 0.01] });
  if (eyes) for (const d of [-1, 1]) s.ball("#ffe08a", x + d * r * 0.3, y - r * 0.05, z + 0.03, r * 0.09, { glow: true });
}
// a standing stone, a little leaning, lichen on it
function menhir(s, q, x, z, h, w, lean = 0) {
  s.box(STONE[Math.floor(q() * 3)], x, h / 2, z, w, h, w * 0.6, { r: [0, q() * 0.3, lean] });
  for (let i = 0; i < 4; i++) s.add(puff, ["#8aa060", "#a0b070", "#6a8a5a"][i % 3], { p: [x + (q() - 0.5) * w * 0.7, h * (0.2 + q() * 0.6), z + w * 0.3], s: [0.08, 0.06, 0.02] });
}
// a charcoal burner's mound: earth over a stack of wood, smoke at the top, glow at the vents
function mound(s, q, x, z, r) {
  s.ball("#2a2420", x, 0, z, [r, r * 0.62, r * 0.8]);
  for (let i = 0; i < 18; i++) { const a = q() * TAU, u = q() * 0.8; s.add(chip, ["#3a3028", "#4a3c30", "#24201c"][i % 3], { p: [x + Math.cos(a) * r * u, r * 0.6 * Math.sqrt(1 - u * u) - 0.02, z + Math.sin(a) * r * u * 0.8], s: [0.16, 0.06, 0.12], r: [q(), q() * 3, 0] }); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI + 0.3; s.ball("#ff7a2a", x + Math.cos(a) * r * 0.86, r * 0.2, z + Math.sin(a) * r * 0.5 + 0.12, 0.06, { glow: true }); }
}
// a fir weighed down with snow
function snowfir(s, q, x, z, h) {
  s.cyl(BARK, [x, 0, z], [x, h * 0.25, z], 0.1, 0.08, { seg: 7 });
  for (let i = 0; i < 3; i++) { const y0 = h * (0.18 + i * 0.22), y1 = h * (0.6 + i * 0.2), r = (0.7 - i * 0.17) * h * 0.36; s.cone(["#1c3a3a", "#214444", "#183232"][i], [x, y0, z], [x, y1, z], r, { seg: 9 }); s.cone("#eef4ff", [x, y0 + (y1 - y0) * 0.45, z], [x, y1 + 0.02, z], r * 0.62, { seg: 9 }); }
}
// a gear wheel lying in the grass, as big as a cartwheel
function gear(s, x, y, z, r, col, ry = 0) {
  s.add(new T.TorusGeometry(r, r * 0.14, 8, 28), col, { p: [x, y, z], r: [0, ry, 0] });
  for (let i = 0; i < 4; i++) s.box(col, x, y, z, r * 2, r * 0.1, 0.05, { r: [0, ry, (i / 4) * PI] });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; s.box(col, x + Math.cos(a) * r * 1.16 * Math.cos(ry), y + Math.sin(a) * r * 1.16, z - Math.cos(a) * r * 1.16 * Math.sin(ry), r * 0.2, r * 0.18, r * 0.24, { r: [0, ry, a] }); }
}
// a carved birdhouse on a post, a round door and a little roof
function birdhouse(s, x, z, h, col) {
  s.cyl(DARKWOOD, [x, 0, z], [x, h, z], 0.05, 0.045, { seg: 6 });
  s.box(col, x, h + 0.18, z, 0.32, 0.36, 0.28);
  for (const d of [-1, 1]) s.box("#5a3424", x + d * 0.1, h + 0.42, z, 0.26, 0.04, 0.34, { r: [0, 0, -d * 0.7] });
  s.add(new T.CircleGeometry(0.06, 12), "#1a0e08", { p: [x, h + 0.2, z + 0.145] });
  s.ball(LAMP, x, h + 0.2, z + 0.14, 0.035, { glow: true });
}
// a pine cone, standing, or hanging (down) from a chain
function cone(s, x, y, z, h, down = false) {
  const k = down ? -1 : 1;
  s.lathe("#7a4a24", [[0.001, 0], [h * 0.3, h * 0.2 * k], [h * 0.34, h * 0.5 * k], [h * 0.2, h * 0.85 * k], [0.001, h * k]], { p: [x, y, z], seg: 10 });
  for (let i = 0; i < 4; i++) s.ring("#5a3418", x, y + k * h * (0.2 + i * 0.18), z, h * (0.32 - Math.abs(i - 1) * 0.06), h * 0.03, { r: [PI / 2, 0, 0] });
}

/* ------------------------------------------------------------------- the nine places */
export const PLACES_W4 = {
  /* --------------------------------------------- Foxglove Bank: a steep bank of grass, tall foxgloves on it */
  foxglove: {
    fog: "#22203e", ground: "#8a9488", sky: [[0, "#06071c"], [0.45, "#181a46"], [0.8, "#3a3266"], [1, "#6a4e82"]], halo: "#ffd8f0", ledge: ["#4a5a3a", "#5a6a44", "#7a8a5a"], near: "#28304a", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1e2a24", L / 2, 0.0, -16, L, 0.04, 20);
      // the bank climbs away behind the path, grass on it, a hedge along its top
      for (const [x, rx, ry] of [[5, 9, 2.6], [15, 10, 3.0], [24, 8, 2.4]]) s.ball("#2a4030", x, -0.4, -9.5, [rx, ry, 4]);
      for (let x = 0.2; x < L; x += 0.7 + q() * 0.5) s.add(puff, DEEP[Math.floor(q() * 3)], { p: [x, 2.4 + q() * 0.4, -11.4], s: [0.6, 0.5, 0.5] });
      for (let x = -0.3; x < L; x += 1.1 + q()) fir(s, q, x, -15 - q() * 3, 4.2 + q() * 2, DEEP[Math.floor(q() * 3)]);
      // foxgloves all over it, purple and rose and white, some as tall as he is
      for (let k = 0; k < 70; k++) { const x = q() * L, z = -4.6 - q() * 5.5; if (z > -5 && under(x, -0.4)) continue; foxglove(s, q, x, z, 0.8 + q() * 1.1 + (z < -7 ? 0.6 : 0), ["#b04ac8", "#e06aa8", "#f0e0f0", "#9a5ae0"][Math.floor(q() * 4)]); }
      for (const [x, z, h] of [[6.2, -7.2, 3.2], [19.4, -7.6, 3.6]]) oak(s, q, x, z, h, DEEP);
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) flower(s, q, x, -3.7 - q() * 0.4); else tuft(s, q, x, -3.7 - q() * 0.4, "#4a7a40"); }
      for (let k = 0; k < 70; k++) pl.box(["#c87ad8", "#e8a0c8", "#f0e8f0"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.06, 0.01, 0.04, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      // a shoulder of the bank: earth, roots through it, grass on top and a foxglove or two
      s.box("#4a3a2c", (a + b) / 2, (y0 + y - 0.06) / 2, mid, b - a, y - 0.06 - y0, zd - 0.1);
      for (let x = a + 0.2; x < b; x += 0.5) s.tube("#6a4a30", [[x, y - 0.1, zf - 0.04], [x + 0.1, (y + y0) / 2, zf], [x - 0.05, y0 + 0.1, zf - 0.02]], 0.025, { seg: 6 });
      slab(a - 0.04, b + 0.04, y, "#4a7a40", 0.1);
      for (let x = a + 0.1; x < b; x += 0.14) s.cone(q() < 0.5 ? "#5fa05a" : "#3f7f4c", [x, y - 0.03, zf + 0.02], [x + q() * 0.06 - 0.03, y + 0.06 + q() * 0.05, zf + 0.03], 0.03, { seg: 4 });
      for (let x = a + 0.4; x < b - 0.2; x += 1.1) foxglove(s, q, x, zb + 0.15, y + 0.6 + q() * 0.3, ["#b04ac8", "#e06aa8"][Math.floor(q() * 2)]);
    },
    live(group) {
      // the bells nod in the night air; moths come to them, and to the lanterns
      const moths = fireflies(group, 26, -4.6, -9, 0.6, 2.4, "#f0d8ff"), flies = fireflies(group, 18, -4.2, -6, 0.3, 1.6, "#fff0a0");
      return (f, cx, LEN) => { moths({ t: f.t * 1.8 }, cx, LEN); flies(f, cx, LEN); };
    },
  },

  /* --------------------------------------------- the Badger Sett: a hillside full of burrows */
  badgersett: {
    fog: "#1e1c30", ground: "#8a8070", sky: [[0, "#060716"], [0.45, "#141838"], [0.8, "#2c2c50"], [1, "#4e4462"]], halo: "#ffe0a0", ledge: ["#5a4434", "#6a5240", "#4f7a48"], near: "#2a2620", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1f2420", L / 2, 0.0, -16, L, 0.04, 20);
      // the hill, its face dug into, spoil heaps of pale earth before each mouth
      s.ball("#3a3428", L / 2, -0.6, -10.5, [L * 0.62, 3.6, 4]);
      for (let x = 1.4; x < L; x += 2.4 + q() * 1.2) {
        const y = 0.5 + q() * 0.9, z = -7.1 - y * 0.5;
        burrow(s, x, y, z, 0.32 + q() * 0.12, q() < 0.45);
        s.ball("#6a5844", x + 0.1, 0.05, z + 0.9, [0.8, 0.22, 0.4]);
      }
      for (let x = 0.4; x < L; x += 0.9 + q() * 0.8) s.tube("#4a3426", [[x, 3.1, -10], [x + 0.2, 2.2, -8.6], [x - 0.1, 1.3, -7.8]], 0.05, { seg: 8 });
      for (let x = -0.3; x < L; x += 1.0 + q()) { if (q() < 0.5) oak(s, q, x, -12.6 - q() * 2, 3.6 + q() * 1.6, DEEP); else fir(s, q, x, -13 - q() * 3, 4 + q() * 2, DEEP[Math.floor(q() * 3)]); }
      // bluebells under the trees, a fallen birch
      for (let k = 0; k < 40; k++) { const x = q() * L, z = -4.4 - q() * 2; s.cyl("#3f7a3e", [x, 0, z], [x, 0.18, z], 0.008, 0.008, { seg: 4 }); s.ball("#6a7ae0", x + 0.02, 0.17, z, 0.035); }
      s.cyl("#e8e2d0", [8.2, 0.16, -6.2], [11.6, 0.3, -6.6], 0.14, 0.11, { seg: 8 });
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.1 + q() * 0.08, ["#6a5844", "#5a4a3a"]); else fern(s, q, x, -4.0 - q() * 0.4, 0.4 + q() * 0.2); }
      for (let k = 0; k < 60; k++) pl.box(["#7a6448", "#5a4a36", "#8a7a5a"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.1, 0.01, 0.06, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      // a mound of the sett, a burrow in its face; above, a fallen trunk laid across
      if (l.h === 1) {
        s.box("#4a3a2c", (a + b) / 2, (y - 0.06) / 2, mid, b - a, y - 0.06, zd - 0.1);
        for (let x = a + 0.8; x < b - 0.4; x += 1.6) burrow(s, x, 0.32, zf + 0.0, 0.22, q() < 0.5);
        slab(a - 0.04, b + 0.04, y, "#4f7a48", 0.1);
      } else {
        s.cyl("#5a3c2a", [a, y - 0.2, mid], [b, y - 0.2, mid], 0.22, 0.22, { seg: 10 });
        for (const x of [a, b]) s.cyl("#d8b888", [x, y - 0.2, mid], [x + (x === a ? -0.01 : 0.01), y - 0.2, mid], 0.2, 0.2, { seg: 10 });
        for (let x = a + 0.3; x < b; x += 0.7) s.cyl(DARKWOOD, [x, y0, mid], [x, y - 0.3, mid], 0.05, 0.05, { seg: 6 });
        slab(a, b, y, "#6a4630", 0.06);
      }
    },
    live(group) {
      // eyes that open and shut in the burrows; fireflies
      const eyes = [], mat = new T.MeshBasicMaterial({ color: "#ffe08a", toneMapped: false });
      for (let i = 0; i < 6; i++) { const g = new T.Group(); for (const d of [-1, 1]) { const m = new T.Mesh(new T.SphereGeometry(0.035, 6, 5), mat); m.position.x = d * 0.09; g.add(m); } g.userData = { x: 2.6 + i * 4.1, y: 0.9 + (i % 3) * 0.3, k: i * 1.3 }; group.add(g); eyes.push(g); }
      const flies = fireflies(group, 22, -4.4, -7.4, 0.3, 2.0, "#fff0a0");
      return (f, cx, LEN) => {
        for (const g of eyes) { const u = g.userData; g.position.set(Math.round((cx - u.x) / LEN) * LEN + u.x, u.y, -7.0 - u.y * 0.5); g.scale.y = (f.t * 0.6 + u.k) % 3 < 0.15 ? 0.1 : 1; g.visible = Math.sin(f.t * 0.3 + u.k) > -0.3; }
        flies(f, cx, LEN);
      };
    },
  },

  /* --------------------------------------------- Hollow Oak: one old oak, a light inside it */
  hollowoak: {
    fog: "#1a2030", ground: "#867c6c", sky: [[0, "#050816"], [0.45, "#111a36"], [0.8, "#2a2e52"], [1, "#504868"]], halo: "#ffcf80", ledge: ["#4a3426", "#5a4030", "#4f7a48"], near: "#262218", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1e2620", L / 2, 0.0, -16, L, 0.04, 20);
      for (let x = -0.3; x < L; x += 0.9 + q() * 0.9) { const z = -13 - q() * 4; if (q() < 0.6) oak(s, q, x, z, 3.6 + q() * 1.8, DEEP); else fir(s, q, x, z, 4.4 + q() * 2, DEEP[Math.floor(q() * 3)]); }
      // the great oak: a trunk as wide as a house, roots like walls, the hollow lit from inside
      const OX = 13.2, OZ = -9.4;
      s.cyl("#4a3226", [OX, 0, OZ], [OX + 0.2, 5.2, OZ], 2.0, 1.3, { seg: 14 });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3; s.tube("#4a3226", [[OX + Math.cos(a) * 1.6, 0.6, OZ + Math.sin(a) * 1.2], [OX + Math.cos(a) * 2.6, 0.2, OZ + Math.sin(a) * 1.8], [OX + Math.cos(a) * 3.4, 0.02, OZ + Math.sin(a) * 2.2]], 0.26, { seg: 8 }); }
      s.ball("#2a1a10", OX, 1.6, OZ + 1.75, [0.8, 1.2, 0.3]);
      s.ball("#ffb060", OX, 1.5, OZ + 1.6, [0.62, 0.98, 0.2], { glow: true });
      s.cyl(IRON, [OX, 2.3, OZ + 1.7], [OX, 1.9, OZ + 1.7], 0.008, 0.008, { seg: 4 }); s.box(LAMP, OX, 1.7, OZ + 1.75, 0.16, 0.24, 0.16, { glow: true });
      for (const d of [-1, 1]) { s.tube("#4a3226", [[OX, 4.6, OZ], [OX + d * 1.8, 5.8, OZ + 0.4], [OX + d * 3.6, 6.2, OZ + 0.6]], 0.3, { seg: 10 }); for (let i = 0; i < 6; i++) s.add(puff, DEEP[i % 3], { p: [OX + d * (1.8 + q() * 2.6), 6.2 + q() * 1.4, OZ + (q() - 0.5) * 2], s: [1.0, 0.8, 0.9] }); }
      for (let i = 0; i < 5; i++) s.add(puff, DEEP[i % 3], { p: [OX + (q() - 0.5) * 2, 7.0 + q() * 0.8, OZ], s: [1.2, 0.9, 1.1] });
      // acorns as big as apples, leaves on the ground, a ring of toadstools by the roots
      for (let i = 0; i < 12; i++) toadstool(s, OX - 3.6 + i * 0.6, -6.2 - (i % 2) * 0.3, 0.12 + q() * 0.08, ["#c84a5a", "#e0a040"][i % 2]);
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.4) fern(s, q, x, -4.0 - q() * 0.4, 0.4 + q() * 0.3); else tuft(s, q, x, -3.7 - q() * 0.4, "#4a6a3a"); }
      for (let k = 0; k < 90; k++) pl.box(["#a86a30", "#c89040", "#7a5a2a", "#8a8a3a"][k % 4], q() * L, 0.012, -2.5 + q() * 5.2, 0.08, 0.01, 0.05, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // a great root, out of the ground and back in, moss on its back
        s.box("#4a3226", (a + b) / 2, (y - 0.08) / 2, mid, b - a, y - 0.08, zd - 0.16);
        for (let x = a + 0.1; x < b; x += 0.45) s.cyl("#3a281c", [x, 0, zf - 0.06], [x + 0.05, y - 0.1, zf - 0.04], 0.04, 0.03, { seg: 5 });
        slab(a - 0.04, b + 0.04, y, "#4f7a48", 0.1);
      } else {
        // a platform in the branches, a rope rail along its back
        s.box(WOOD, (a + b) / 2, y - 0.04, mid, b - a, 0.08, zd);
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 2) s.cyl(BARK, [x, y0, mid], [x, y, mid], 0.09, 0.07, { seg: 7 });
        for (let x = a + 0.1; x < b; x += 0.4) s.cyl(DARKWOOD, [x, y, zb + 0.06], [x, y + 0.4, zb + 0.06], 0.025, 0.025, { seg: 5 });
        s.tube("#c8a878", [[a, y + 0.38, zb + 0.06], [(a + b) / 2, y + 0.3, zb + 0.06], [b, y + 0.38, zb + 0.06]], 0.02, { seg: 10 });
        slab(a, b, y, "#8a6440", 0.04);
      }
    },
    live(group) {
      // the light in the hollow breathes; leaves come down, turning
      const leaves = [], geo = new T.PlaneGeometry(0.14, 0.09);
      for (let i = 0; i < 18; i++) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: ["#c89040", "#a86a30", "#8a8a3a"][i % 3], side: T.DoubleSide })); m.userData = { x: (i * 0.618 % 1) * 26.4, z: -4.6 - (i * 0.37 % 1) * 5, k: (i * 0.29) % 1 }; group.add(m); leaves.push(m); }
      const flies = fireflies(group, 24, -4.4, -9, 0.4, 3.2, "#ffe0a0");
      return (f, cx, LEN) => {
        for (const m of leaves) { const u = m.userData, k = (f.t * 0.06 + u.k) % 1; m.position.set(Math.round((cx - u.x) / LEN) * LEN + u.x + Math.sin(k * 12) * 0.5, 5 - k * 5, u.z); m.rotation.set(k * 9, k * 7, k * 5); }
        flies(f, cx, LEN);
      };
    },
  },

  /* --------------------------------------------- Moonlit Tarn: still water, a jetty, the moon in it */
  tarn: {
    fog: "#18264a", ground: "#8a9498", sky: [[0, "#040a20"], [0.45, "#0e1e4a"], [0.8, "#24407a"], [1, "#5a76a4"]], halo: "#e0ecff", ledge: ["#5a4a3a", "#6a5844", "#8a7454"], near: "#1e2c40", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#16203a", L / 2, 0.0, -18, L, 0.04, 16);
      water(s, q, -5.2, -13.6, L, ["#1a3466", "#2e5690", "#5a86c4"]);
      // the moon, and its road across the water
      s.ball("#f4f0dc", 15, 7.4, -22, 1.3, { glow: true });
      for (let k = 0; k < 16; k++) s.box("#e8eeff", 15 + (q() - 0.5) * 1.6, 0.04, -13 + k * 0.5, 0.6 + q() * 0.8, 0.006, 0.05, { glow: true });
      // reeds and lily pads at the near edge, a punt tied up, the far shore's firs
      for (let x = 0; x < L; x += 0.18 + q() * 0.3) { if (q() < 0.4) continue; const z = -5.0 - q() * 0.4; s.cyl(["#3a6a40", "#4a7a48"][Math.floor(q() * 2)], [x, 0, z], [x + (q() - 0.5) * 0.1, 0.6 + q() * 0.6, z], 0.012, 0.008, { seg: 4 }); if (q() < 0.3) s.cyl("#5a3a24", [x, 0.6, z], [x, 0.78, z], 0.03, 0.03, { seg: 6 }); }
      for (let k = 0; k < 22; k++) { const x = q() * L, z = -6 - q() * 6; s.cyl("#3a7a48", [x, 0.03, z], [x, 0.04, z], 0.22, 0.22, { seg: 12 }); if (q() < 0.3) s.ball("#f0e8ff", x + 0.05, 0.08, z, [0.07, 0.05, 0.07], { glow: true }); }
      s.box("#5a3a24", 6.2, 0.1, -7.0, 2.2, 0.16, 0.7); s.box("#4a3020", 6.2, 0.2, -7.0, 2.0, 0.06, 0.55);
      for (let x = -0.3; x < L; x += 0.8 + q() * 0.8) fir(s, q, x, -14.4 - q() * 2, 3.6 + q() * 2.2, ["#142434", "#18283a", "#102030"][Math.floor(q() * 3)]);
      // the jetty out over the water, its lantern at the end
      for (let i = 0; i < 9; i++) s.box(WOOD, 20.4, 0.24, -5.4 - i * 0.5, 1.2, 0.06, 0.46);
      for (let i = 0; i < 5; i++) for (const d of [-1, 1]) s.cyl(DARKWOOD, [20.4 + d * 0.55, -0.3, -5.4 - i * 1.0], [20.4 + d * 0.55, 0.5, -5.4 - i * 1.0], 0.06, 0.06, { seg: 6 });
      s.cyl(DARKWOOD, [20.9, 0.2, -9.6], [20.9, 1.6, -9.6], 0.05, 0.05, { seg: 6 }); s.box(LAMP, 21.1, 1.3, -9.6, 0.15, 0.22, 0.15, { glow: true });
      for (let k = 0; k < 24; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.1 + q() * 0.08); else tuft(s, q, x, -3.7 - q() * 0.4, "#3f6a50"); }
      for (let k = 0; k < 50; k++) pl.box(["#7a8090", "#5a6070", "#4a6a5a"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.1, 0.01, 0.06, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      // a landing stage of planks on posts; above it, the boathouse's roof
      for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / Math.max(2, Math.round((b - a) / 1.2))) for (const z of [zb + 0.1, zf - 0.1]) s.cyl(DARKWOOD, [x, y0, z], [x, y, z], 0.06, 0.055, { seg: 6 });
      for (let x = a; x < b; x += 0.24) s.box(q() < 0.5 ? "#6a5844" : "#5a4a3a", x + 0.12, y - 0.04, mid, 0.22, 0.08, zd + 0.1);
      if (l.h === 2) for (let x = a + 0.1; x < b; x += 0.3) s.cone("#3a5a7a", [x, y + 0.02, zb + 0.06], [x, y + 0.34, zb + 0.1], 0.1, { seg: 4 });
      slab(a, b, y + 0.01, "#8a7454", 0.03);
    },
    live(group) {
      // the moon's road shimmers; mist lies on the water; fireflies over the reeds
      const banks = [], geo = new T.IcosahedronGeometry(1, 2);
      for (let i = 0; i < 10; i++) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: "#c8d8ff", transparent: true, opacity: 0.08, depthWrite: false })); m.userData = { x: (i * 0.618 % 1) * 26.4, z: -7 - (i * 0.37 % 1) * 6, k: i * 1.7 }; group.add(m); banks.push(m); }
      const flies = fireflies(group, 26, -4.6, -6.4, 0.3, 1.4, "#d8f0ff");
      return (f, cx, LEN) => {
        for (const m of banks) { const u = m.userData, x = u.x + f.t * 0.12; m.position.set(Math.round((cx - x) / LEN) * LEN + x, 0.25, u.z); m.scale.set(3.2, 0.3, 1.6); m.material.opacity = 0.06 + 0.04 * Math.sin(f.t * 0.4 + u.k); }
        flies(f, cx, LEN);
      };
    },
  },

  /* --------------------------------------------- the Standing Stones: a ring of them on a bare hill */
  stones: {
    fog: "#22284a", ground: "#8c8e98", sky: [[0, "#060818"], [0.45, "#141c42"], [0.8, "#2e3a6a"], [1, "#6a6a8e"]], halo: "#d8e8ff", ledge: ["#6c6f86", "#7c7f94", "#8d90a6"], near: "#262a3a", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#22282c", L / 2, 0.0, -16, L, 0.04, 20);
      s.ball("#2c3434", L / 2, -0.7, -12, [L * 0.66, 2.6, 5]);
      // the ring: tall stones, two with a lintel over them, one fallen; a pale glow in the middle
      const RX = 13.2, RZ = -11.2;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, x = RX + Math.cos(a) * 4.6, z = RZ + Math.sin(a) * 1.6; if (i === 4) { s.box(STONE[1], x, 0.3, z, 2.2, 0.5, 0.7, { r: [0, 0.3, 0] }); continue; } menhir(s, q, x, z, 2.0 + q() * 1.2 + (Math.sin(a) > 0 ? 0.6 : 0), 0.7, (q() - 0.5) * 0.1); }
      for (const x of [RX - 1.1, RX + 1.1]) menhir(s, q, x, RZ + 0.4, 3.6, 0.8, 0);
      s.box(STONE[2], RX, 3.75, RZ + 0.4, 3.2, 0.4, 0.7);
      s.ball("#a0c8ff", RX, 0.6, RZ + 0.2, [1.6, 0.6, 0.6], { glow: true });
      // far stones on the hills, low gorse, a few twisted thorns
      for (let k = 0; k < 7; k++) menhir(s, q, 1 + q() * L, -15 - q() * 3, 1.2 + q(), 0.5);
      for (let x = -0.3; x < L; x += 2.2 + q() * 2) { s.tube(BARK, [[x, 0, -8 - q()], [x + 0.3, 1.0, -8], [x - 0.2, 1.8, -8]], 0.07, { seg: 8 }); for (let i = 0; i < 4; i++) s.add(puff, DEEP[i % 3], { p: [x + (q() - 0.5) * 0.8, 1.8 + q() * 0.4, -8], s: [0.4, 0.26, 0.3] }); }
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.14 + q() * 0.1); else { tuft(s, q, x, -3.7 - q() * 0.4, "#5a6a3a"); s.ball("#f0c84e", x, 0.2, -3.8, 0.03); } }
      for (let k = 0; k < 50; k++) pl.box(["#9a9cb0", "#7a7e94", "#6a7a5a"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.12, 0.01, 0.07, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      // fallen stones laid one on another; on top, a lintel stone with lichen
      const n = Math.max(1, Math.round((b - a) / 0.9)), w = (b - a) / n;
      for (let i = 0; i < n; i++) s.box(STONE[(i + k) % 3], a + (i + 0.5) * w, (y0 + y) / 2 - 0.04, mid, w - 0.04, y - y0 - 0.08, zd - 0.1, { r: [0, 0, (q() - 0.5) * 0.04] });
      for (let x = a + 0.2; x < b; x += 0.5) s.add(puff, ["#8aa060", "#a0b070"][Math.floor(q() * 2)], { p: [x, y - 0.1 - q() * (y - y0) * 0.6, zf - 0.02], s: [0.1, 0.07, 0.02] });
      slab(a - 0.04, b + 0.04, y, "#9a9cb0", 0.12);
    },
    live(group) {
      // the glow in the ring rises and falls; pale motes drift up out of it
      const motes = fireflies(group, 30, -9, -12.4, 0.4, 4.2, "#c8dcff"), flies = fireflies(group, 14, -4.4, -6.4, 0.3, 1.6, "#e8f0ff");
      return (f, cx, LEN) => { motes({ t: f.t * 0.6 }, cx, LEN); flies(f, cx, LEN); };
    },
  },

  /* --------------------------------------------- the Charcoal Kiln: burners' mounds smoking in a clearing */
  kiln: {
    fog: "#2a1e22", ground: "#7a6e64", sky: [[0, "#080610"], [0.45, "#1c1426"], [0.8, "#3c2632"], [1, "#7a4434"]], halo: "#ffa860", ledge: ["#4a3a2c", "#5a4434", "#6a5240"], near: "#2a2018", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1e1a18", L / 2, 0.0, -16, L, 0.04, 20);
      for (let x = -0.3; x < L; x += 0.9 + q() * 0.9) fir(s, q, x, -13 - q() * 4, 4.2 + q() * 2.2, ["#1a2a22", "#1e3026", "#16241c"][Math.floor(q() * 3)]);
      // three mounds, glowing at their vents, smoking (live)
      for (const [x, z, r] of [[5.4, -8.6, 2.0], [13.6, -9.4, 2.6], [21.6, -8.4, 1.8]]) mound(s, q, x, z, r);
      // the burners' hut of bark, a ladder against a mound, a rake, stacked billets
      const HX = 9.4, HZ = -7.4;
      s.cone("#5a4434", [HX, 0, HZ], [HX, 2.2, HZ], 1.1, { seg: 7 });
      s.box("#1a0e08", HX, 0.5, HZ + 0.9, 0.5, 1.0, 0.04); s.box("#ff9a4a", HX, 0.45, HZ + 0.92, 0.3, 0.6, 0.02, { glow: true });
      for (let k = 0; k < 6; k++) s.cyl("#3a2a1c", [17.6 + k * 0.08, 0, -7.0 + k * 0.05], [18.2 + k * 0.08, 1.6, -7.4 + k * 0.05], 0.02, 0.02, { seg: 4 });
      for (const [x, z] of [[2.0, -7.2], [17.0, -7.0], [24.6, -7.4]]) for (let j = 0; j < 3; j++) for (let i = 0; i < 6 - j; i++) s.cyl(["#6a4630", "#5a3c2a"][(i + j) % 2], [x + (i - (5 - j) / 2) * 0.26, 0.13 + j * 0.23, z - 0.4], [x + (i - (5 - j) / 2) * 0.26, 0.13 + j * 0.23, z + 0.4], 0.12, 0.12, { seg: 8 });
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.6) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.08 + q() * 0.08, ["#2a2420", "#3a3028"]); else tuft(s, q, x, -3.7 - q() * 0.4, "#4a5a34"); }
      for (let k = 0; k < 90; k++) pl.box(["#2a2420", "#3a3028", "#5a4a3a", "#ff8a3a"][k % 4 === 3 && q() < 0.7 ? 0 : k % 4], q() * L, 0.012, -2.5 + q() * 5.2, 0.08, 0.01, 0.05, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // billets stacked crosswise, as the burners stack them before they cover them over
        for (let yy = 0.1; yy < y - 0.1; yy += 0.2) for (let x = a + 0.1; x < b - 0.05; x += 0.22) s.cyl(["#6a4630", "#5a3c2a", "#7a5234"][Math.floor(q() * 3)], [x, yy, zb + 0.05], [x, yy, zf - 0.05], 0.09, 0.09, { seg: 7 });
        slab(a - 0.04, b + 0.04, y, "#4a3a2c", 0.08);
      } else {
        // a bark roof on posts, over the billets
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 2) for (const z of [zb + 0.1, zf - 0.1]) s.cyl(DARKWOOD, [x, y0, z], [x, y, z], 0.05, 0.045, { seg: 6 });
        for (let x = a; x < b; x += 0.3) s.box(q() < 0.5 ? "#5a4434" : "#4a3a2c", x + 0.15, y - 0.03, mid, 0.28, 0.06, zd + 0.1);
        slab(a, b, y + 0.01, "#5a4434", 0.04);
      }
    },
    live(group) {
      // smoke out of each mound, and embers up into the dark
      const puffs = [], mat = new T.MeshBasicMaterial({ color: "#a8a0a8", transparent: true, opacity: 0.25, depthWrite: false }), geo = new T.IcosahedronGeometry(1, 1);
      const places = [[5.4, -8.6, 1.3], [13.6, -9.4, 1.6], [21.6, -8.4, 1.2]].map(([x, z, h]) => onTiles(group, x, () => { const g = new T.Group(); for (let i = 0; i < 6; i++) { const m = new T.Mesh(geo, mat.clone()); m.userData.k = i / 6; g.add(m); puffs.push(m); } g.position.set(0, h, z); return g; }));
      const embers = fireflies(group, 30, -7.6, -10, 0.6, 4.0, "#ff8a3a");
      return (f, cx, LEN) => {
        for (const p of places) p(cx, LEN);
        for (const m of puffs) { const k = (f.t * 0.1 + m.userData.k) % 1; m.position.set(k * 1.2 + Math.sin(k * 5) * 0.2, k * 3.4, 0); m.scale.setScalar(0.2 + k * 0.7); m.material.opacity = 0.3 * (1 - k); }
        embers({ t: f.t * 1.4 }, cx, LEN);
      };
    },
  },

  /* --------------------------------------------- the Rope Bridge: a gorge, and the bridge over it */
  ropebridge: {
    fog: "#1c2640", ground: "#8a8a8a", sky: [[0, "#050a1c"], [0.45, "#122046"], [0.8, "#2c3e6e"], [1, "#5e6e94"]], halo: "#ffe0a8", ledge: ["#6a6458", "#7a7464", "#5a8a4c"], near: "#232a36", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1a2028", L / 2, 0.0, -18, L, 0.04, 16);
      // the gorge's near lip, then the drop (dark), then the far cliff with its firs
      s.box("#0a0e1a", L / 2, -0.02, -9.6, L, 0.02, 6);
      for (let x = 0; x < L; x += 0.5) s.add(chip, ["#5a5a5a", "#6a6a6a", "#4a4a50"][Math.floor(q() * 3)], { p: [x, -0.05, -6.6 - q() * 0.3], s: [0.4, 0.3, 0.3], r: [q(), q() * 3, 0] });
      s.box("#3a3a44", L / 2, 1.4, -13.4, L, 3.0, 1.6);
      for (let x = 0; x < L; x += 0.7) s.add(chip, ["#4a4a54", "#5a5a64"][Math.floor(q() * 2)], { p: [x, 2.6 + q() * 0.4, -12.7], s: [0.5, 0.4, 0.3], r: [q(), q() * 3, 0] });
      for (let x = -0.3; x < L; x += 0.8 + q() * 0.8) fir(s, q, x, -13.8 - q() * 2, 3.6 + q() * 2, DEEP[Math.floor(q() * 3)]);
      s.box("#3a6aa0", L / 2, -1.6, -9.8, L, 0.02, 1.0, { glow: true });
      // the bridge: two posts each side, the ropes sagging between, planks hung from them
      const BX = 13.2, z0 = -7.0, z1 = -12.6;
      for (const z of [z0, z1]) for (const d of [-1, 1]) { s.cyl(DARKWOOD, [BX + d * 0.6, z === z0 ? 0 : 2.9, z], [BX + d * 0.6, (z === z0 ? 0 : 2.9) + 1.4, z], 0.08, 0.07, { seg: 7 }); s.ball(LAMP, BX + d * 0.6, (z === z0 ? 0 : 2.9) + 1.5, z, 0.08, { glow: true }); }
      for (const d of [-1, 1]) { const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([BX + d * 0.6, 1.3 + t * 2.9 - Math.sin(t * PI) * 1.1, z0 + (z1 - z0) * t]); } s.tube("#c8a878", pts, 0.025, { seg: 20 }); }
      for (let k = 1; k < 20; k++) { const t = k / 20; s.box(["#7a5234", "#6a4630"][k % 2], BX, 0.5 + t * 2.9 - Math.sin(t * PI) * 1.1, z0 + (z1 - z0) * t, 1.1, 0.04, 0.2); }
      for (let k = 0; k < 24; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.12 + q() * 0.1, ["#5a5a5a", "#6a6a6a"]); else tuft(s, q, x, -3.7 - q() * 0.4, "#4a6a40"); }
      for (let k = 0; k < 50; k++) pl.box(["#7a7a7a", "#5a5a5a", "#6a6a5a"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.12, 0.01, 0.07, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // a shelf of rock at the gorge's edge, grass on it
        s.box("#5a5a5a", (a + b) / 2, (y - 0.08) / 2, mid, b - a, y - 0.08, zd - 0.1);
        for (let x = a + 0.15; x < b; x += 0.4) s.add(chip, ["#6a6a6a", "#4a4a50"][Math.floor(q() * 2)], { p: [x, 0.2 + q() * (y - 0.4), zf - 0.04], s: [0.2, 0.14, 0.08], r: [q(), q(), 0] });
        slab(a - 0.04, b + 0.04, y, "#5a8a4c", 0.1);
      } else {
        // a lookout of planks on a frame of poles, a rope for a rail
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 2) { s.cyl(DARKWOOD, [x, y0, zb + 0.1], [x, y, zb + 0.1], 0.05, 0.05, { seg: 6 }); s.cyl(DARKWOOD, [x, y0, zf - 0.1], [x, y, zf - 0.1], 0.05, 0.05, { seg: 6 }); }
        for (let x = a; x < b; x += 0.24) s.box(q() < 0.5 ? "#7a5234" : "#6a4630", x + 0.12, y - 0.04, mid, 0.22, 0.06, zd + 0.06);
        s.tube("#c8a878", [[a, y + 0.42, zb + 0.06], [(a + b) / 2, y + 0.32, zb + 0.06], [b, y + 0.42, zb + 0.06]], 0.02, { seg: 10 });
        for (const x of [a, b]) s.cyl(DARKWOOD, [x, y, zb + 0.06], [x, y + 0.46, zb + 0.06], 0.03, 0.03, { seg: 5 });
        slab(a, b, y, "#8a6440", 0.04);
      }
    },
    live(group) {
      // the bridge's lanterns swing; mist comes up out of the gorge
      const banks = [], geo = new T.IcosahedronGeometry(1, 2);
      for (let i = 0; i < 12; i++) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: "#b8c8f0", transparent: true, opacity: 0.08, depthWrite: false })); m.userData = { x: (i * 0.618 % 1) * 26.4, k: i * 1.3 }; group.add(m); banks.push(m); }
      const flies = fireflies(group, 18, -4.4, -6.4, 0.3, 1.8, "#fff0a0");
      return (f, cx, LEN) => {
        for (const m of banks) { const u = m.userData, k = (f.t * 0.05 + u.k) % 1, x = u.x + f.t * 0.1; m.position.set(Math.round((cx - x) / LEN) * LEN + x, -1 + k * 2.6, -9.6); m.scale.set(2.4, 0.5, 1.4); m.material.opacity = 0.1 * Math.sin(k * PI); }
        flies(f, cx, LEN);
      };
    },
  },

  /* --------------------------------------------- Frost Hollow: snow on the firs, ice on the pond */
  frosthollow: {
    fog: "#2a3a5a", ground: "#c8d0dc", sky: [[0, "#060c22"], [0.45, "#16264e"], [0.8, "#38507e"], [1, "#7a90b4"]], halo: "#e8f4ff", ledge: ["#8a94a8", "#a8b4c8", "#eef4ff"], near: "#2a3448", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#3a4458", L / 2, 0.0, -16, L, 0.04, 20);
      for (const [x, rx, ry] of [[6, 10, 2.2], [18, 11, 2.8]]) s.ball("#c8d4e4", x, -0.5, -13, [rx, ry, 4]);
      // the frozen pond, pale and cracked, a skater's lantern left on it
      s.cyl("#a8c8e8", [11, 0.01, -8.4], [11, 0.03, -8.4], 3.4, 3.4, { seg: 30 });
      for (let k = 0; k < 8; k++) { const a = q() * TAU; s.box("#e8f4ff", 11 + Math.cos(a) * 1.4, 0.035, -8.4 + Math.sin(a) * 1.0, 1.4 + q(), 0.004, 0.02, { r: [0, a, 0] }); }
      s.box(LAMP, 12.2, 0.2, -7.6, 0.14, 0.22, 0.14, { glow: true });
      for (let x = -0.3; x < L; x += 0.8 + q() * 0.7) { if (Math.abs(x - 11) < 3.6) continue; snowfir(s, q, x, -7.4 - q() * 2.2, 2.6 + q() * 1.6); }
      for (let x = -0.3; x < L; x += 0.9 + q() * 0.8) snowfir(s, q, x, -14 - q() * 3, 4 + q() * 2.2);
      // drifts by the path, a snow mummy someone began and left
      for (let k = 0; k < 16; k++) { const x = q() * L; if (under(x, -0.4)) continue; s.ball("#eef4ff", x, -0.05, -4.0 - q() * 0.6, [0.6 + q() * 0.5, 0.22, 0.3]); }
      s.ball("#f4f8ff", 20.2, 0.36, -6.6, 0.42); s.ball("#f4f8ff", 20.2, 0.92, -6.6, 0.28);
      for (const d of [-1, 1]) s.ball("#1a1a2a", 20.2 + d * 0.09, 1.0, -6.36, 0.03);
      for (let k = 0; k < 80; k++) pl.box(["#ffffff", "#dce6f4", "#b8c8dc"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.1, 0.01, 0.06, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      // rocks under snow, icicles along the front
      s.box("#6a7488", (a + b) / 2, (y0 + y - 0.1) / 2, mid, b - a, y - 0.1 - y0, zd - 0.1);
      for (let x = a + 0.1; x < b; x += 0.16) s.cone("#d8ecff", [x, y - 0.08, zf - 0.02], [x, y - 0.18 - q() * 0.2, zf - 0.02], 0.03, { seg: 5 });
      slab(a - 0.06, b + 0.06, y, "#f4f8ff", 0.14);
    },
    live(group) {
      // snow, slow, all over; the pond's lantern flickers
      const flakes = [], geo = new T.SphereGeometry(0.03, 5, 4), mat = new T.MeshBasicMaterial({ color: "#ffffff", toneMapped: false });
      for (let i = 0; i < 70; i++) { const m = new T.Mesh(geo, mat); m.userData = { x: (i * 0.618 % 1) * 26.4, z: -3 - (i * 0.41 % 1) * 9, k: (i * 0.29) % 1 }; group.add(m); flakes.push(m); }
      return (f, cx, LEN) => {
        for (const m of flakes) { const u = m.userData, k = (f.t * 0.07 + u.k) % 1; m.position.set(Math.round((cx - u.x) / LEN) * LEN + u.x + Math.sin(f.t + u.k * 9) * 0.3, 5 - k * 5, u.z); }
      };
    },
  },

  /* --------------------------------------------- the Cuckoo Clock Glade: a ring of firs, clockwork in the grass */
  cuckoo: {
    fog: "#1e1a36", ground: "#8a9488", sky: [[0, "#06061a"], [0.45, "#18163e"], [0.8, "#382c5c"], [1, "#6e4e6e"]], halo: "#ffd8a0", ledge: ["#6a4630", "#8a5a3a", "#c89a5a"], near: "#2a2230", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1e2a24", L / 2, 0.0, -16, L, 0.04, 20);
      // the firs round the glade; from their boughs hang chains, a carved pine cone at the end of each (they swing: live)
      for (let x = 0.4; x < L; x += 1.8 + q() * 0.8) fir(s, q, x, -9.4 - q() * 1.2, 4.4 + q() * 1.6, DEEP[Math.floor(q() * 3)]);
      for (let x = -0.3; x < L; x += 1.0 + q()) fir(s, q, x, -14 - q() * 3, 4.6 + q() * 2.4, ["#142a20", "#183024", "#10241a"][Math.floor(q() * 3)]);
      // birdhouses on posts, each a little clock-house, a lamp in its door
      for (const [x, z, h, c] of [[3.6, -6.8, 1.4, "#c8603a"], [8.8, -7.2, 1.7, "#3a6aa0"], [17.6, -7.0, 1.5, "#e0b040"], [23.4, -6.8, 1.8, "#8a4a8a"]]) birdhouse(s, x, z, h, c);
      // clockwork left in the grass: wheels, a key, a fallen hand of a clock, cones as big as barrels
      gear(s, 6.0, 0.7, -8.2, 0.7, "#c89a3a", 0.3); gear(s, 6.9, 0.46, -7.7, 0.45, "#a8b0c0", -0.2); gear(s, 20.8, 0.6, -8.4, 0.6, "#c89a3a", 0.5);
      s.box("#2a1a10", 12.6, 0.06, -6.8, 3.2, 0.1, 0.24, { r: [0, 0.2, 0] }); s.cone("#2a1a10", [14.2, 0.06, -7.1], [14.7, 0.06, -7.2], 0.3, { seg: 3 });
      for (const [x, z, h] of [[2.2, -7.4, 0.9], [11.0, -8.0, 1.1], [15.8, -7.6, 0.8], [25.2, -7.8, 1.0]]) cone(s, x, 0, z, h);
      for (let k = 0; k < 40; k++) { const x = q() * L, z = -4.2 - q() * 4; if (q() < 0.5) flower(s, q, x, z); else tuft(s, q, x, z, "#4a8a50"); }
      for (let k = 0; k < 24; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.4) fern(s, q, x, -4.0 - q() * 0.4, 0.4 + q() * 0.2); else tuft(s, q, x, -3.7 - q() * 0.4, "#4a8a50"); }
      for (let k = 0; k < 80; k++) pl.box(["#5a3418", "#7a4a24", "#3a5a30", "#c89a3a"][k % 4], q() * L, 0.012, -2.5 + q() * 5.2, 0.08, 0.01, 0.03, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      // carved wooden blocks, as the clock is carved, a leaf cut into each face; a fretwork rail on the higher ones
      const n = Math.max(1, Math.round((b - a) / 0.9)), w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const x = a + (i + 0.5) * w, c = ["#6a4630", "#8a5a3a", "#5a3c2a"][(i + k) % 3];
        s.box(c, x, (y0 + y) / 2 - 0.02, mid, w - 0.04, y - y0 - 0.04, zd - 0.06);
        s.ball("#3a6a40", x, (y0 + y) / 2, zf - 0.01, [w * 0.22, (y - y0) * 0.26, 0.03]);
        s.box("#c89a5a", x, (y0 + y) / 2, zf - 0.005, 0.02, (y - y0) * 0.4, 0.03);
      }
      if (l.h === 2) for (let x = a + 0.1; x < b; x += 0.2) s.box("#c89a5a", x, y + 0.16, zb + 0.06, 0.06, 0.32, 0.04);
      slab(a, b, y, "#c89a5a", 0.05);
    },
    live(group) {
      // the cones on their chains swing as if the clock were wound; fireflies
      const weights = [];
      const places = [3.0, 9.8, 15.2, 21.8].map((x, i) => onTiles(group, x, () => {
        const g = new T.Group(), w = made((s) => { s.cyl(IRON, [0, 0, 0], [0, -1.6, 0], 0.015, 0.015, { seg: 4 }); cone(s, 0, -1.6, 0, 0.6, true); }, "#7a4a24");
        g.add(w); g.position.set(0, 3.6 + (i % 2) * 0.4, -8.8); w.userData.k = i * 1.3; weights.push(w); return g;
      }));
      const flies = fireflies(group, 26, -4.4, -8.6, 0.3, 2.6, "#ffe0a0");
      return (f, cx, LEN) => {
        for (const p of places) p(cx, LEN);
        for (const w of weights) w.rotation.z = Math.sin(f.t * 1.6 + w.userData.k) * 0.12;
        flies(f, cx, LEN);
      };
    },
  },
};

export const GROUND_W4 = {
  // grass, foxglove petals fallen on the path
  foxglove: (x, N, q) => {
    x.fillStyle = "#4a6248"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1400; i++) { x.fillStyle = ["rgba(60,90,60,.5)", "rgba(110,140,90,.4)", "rgba(80,104,70,.45)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 8, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 160; i++) { x.fillStyle = ["rgba(200,110,220,.6)", "rgba(230,140,190,.6)", "rgba(240,230,240,.5)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 3, 2, q() * 3, 0, TAU); x.fill(); }
  },
  // dug earth, paw prints in it
  badgersett: (x, N, q) => {
    x.fillStyle = "#5a4a38"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1400; i++) { x.fillStyle = ["rgba(90,74,54,.5)", "rgba(130,110,80,.4)", "rgba(70,80,50,.4)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 8, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 40; i++) { const px = q() * N, py = q() * N; x.fillStyle = "rgba(40,30,20,.6)"; x.beginPath(); x.ellipse(px, py, 5, 4, 0, 0, TAU); x.fill(); for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(px - 6 + k * 4, py - 7, 1.6, 0, TAU); x.fill(); } }
  },
  // leaf litter, gold and brown, acorns
  hollowoak: (x, N, q) => {
    x.fillStyle = "#4a3e30"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1200; i++) { x.fillStyle = ["rgba(170,110,50,.55)", "rgba(200,150,60,.5)", "rgba(120,90,40,.5)", "rgba(130,130,60,.45)"][i % 4]; x.save(); x.translate(q() * N, q() * N); x.rotate(q() * 3); x.beginPath(); x.ellipse(0, 0, 6, 3, 0, 0, TAU); x.fill(); x.restore(); }
    for (let i = 0; i < 40; i++) { const ax = q() * N, ay = q() * N; x.fillStyle = "rgba(140,100,50,.85)"; x.beginPath(); x.ellipse(ax, ay, 3, 4, 0, 0, TAU); x.fill(); x.fillStyle = "rgba(80,60,30,.85)"; x.fillRect(ax - 3, ay - 5, 6, 2.5); }
  },
  // a shore path of pebbles, wet
  tarn: (x, N, q) => {
    x.fillStyle = "#4a5260"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1600; i++) { x.fillStyle = mix("#7a8494", q() < 0.5 ? "#5a6474" : "#9aa4b4", q()); x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 5, 2 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 50; i++) { x.fillStyle = "rgba(160,190,240,.2)"; x.beginPath(); x.ellipse(q() * N, q() * N, 8 + q() * 16, 3 + q() * 6, 0, 0, TAU); x.fill(); }
  },
  // short turf over stone, the stone showing through
  stones: (x, N, q) => {
    x.fillStyle = "#4a5448"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1200; i++) { x.fillStyle = ["rgba(80,96,70,.5)", "rgba(110,120,90,.4)", "rgba(60,70,60,.45)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 8, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 60; i++) { x.fillStyle = mix("#8a8ca0", "#6a6e84", q()); x.beginPath(); x.roundRect(q() * N, q() * N, 14 + q() * 30, 8 + q() * 16, 6); x.fill(); }
  },
  // black ground, charcoal dust, a glowing ember here and there
  kiln: (x, N, q) => {
    x.fillStyle = "#2a2622"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1500; i++) { x.fillStyle = ["rgba(20,18,16,.6)", "rgba(70,60,50,.45)", "rgba(50,44,38,.5)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 9, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = "rgba(255,120,40,.7)"; x.beginPath(); x.arc(q() * N, q() * N, 1.5 + q() * 1.5, 0, TAU); x.fill(); }
  },
  // bare rock, cracked, grass in the cracks
  ropebridge: (x, N, q) => {
    x.fillStyle = "#4e4e52"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1300; i++) { x.fillStyle = mix("#6a6a6e", q() < 0.5 ? "#58585c" : "#7a7a7e", q()); x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 10, 2 + q() * 5, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 60; i++) { x.strokeStyle = "rgba(30,30,34,.7)"; x.lineWidth = 2; const sx = q() * N, sy = q() * N; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (q() - 0.5) * 40, sy + (q() - 0.5) * 40); x.stroke(); x.strokeStyle = "rgba(90,140,80,.6)"; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 3, sy - 6); x.stroke(); }
  },
  // trodden snow, blue in the shadows
  frosthollow: (x, N, q) => {
    x.fillStyle = "#c8d4e4"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1200; i++) { x.fillStyle = ["rgba(255,255,255,.6)", "rgba(160,180,210,.35)", "rgba(200,214,236,.5)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 10, 2 + q() * 5, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 50; i++) { x.fillStyle = "rgba(120,140,180,.35)"; x.beginPath(); x.ellipse(q() * N, q() * N, 4, 6, 0.3, 0, TAU); x.fill(); }
  },
  // the glade's grass, fir needles and cone scales on it
  cuckoo: (x, N, q) => {
    x.fillStyle = "#46624a"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1400; i++) { x.fillStyle = ["rgba(60,90,60,.5)", "rgba(110,150,100,.4)", "rgba(80,110,70,.45)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 8, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 260; i++) { x.strokeStyle = "rgba(110,70,40,.6)"; x.lineWidth = 1.5; const sx = q() * N, sy = q() * N, a = q() * TAU; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * 8, sy + Math.sin(a) * 8); x.stroke(); }
    for (const r of [0.22, 0.36]) { x.strokeStyle = "rgba(255,216,160,.16)"; x.lineWidth = 10; x.beginPath(); x.ellipse(N / 2, N / 2, N * r * 1.4, N * r, 0, 0, TAU); x.stroke(); }
  },
};
