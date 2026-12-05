// LAMPLIT TOYS, the last of the forest of Claude's Für Elise (stage 2): the Woodcutter's
// Hut, the Misty Stair, the Last Lantern, and the clearing where the music box stands.
// Claude's own drawing, at night; lanterns on posts all the way.
import { T } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";
import { puff, chip, LAMP, BARK, WOOD, DARKWOOD, IRON, DEEP, STONE, MOSS, GOLD_, lanternPost, oak, fir, birch, rock, tuft, flower, fireflies, fern, toadstool, made, onTiles } from "./toys-woods-kit.js";
import { PLACES_W4, GROUND_W4 } from "./toys-woods4.js";      // the forest beyond the clearing, levels 12 to 20

/* -------------------------------------------------------------------- their things */
// a log lying on its side, its cut end pale
function log(s, x, y, z, len, r, along = "z") {
  const a = along === "z" ? [x, y, z - len / 2] : [x - len / 2, y, z], b = along === "z" ? [x, y, z + len / 2] : [x + len / 2, y, z];
  s.cyl(["#6a4630", "#5a3c2a", "#7a5234"][Math.floor((x * 7 + y * 13) % 3)], a, b, r, r, { seg: 10 });
  s.cyl("#d8b888", along === "z" ? [x, y, z + len / 2] : [x + len / 2, y, z], along === "z" ? [x, y, z + len / 2 + 0.01] : [x + len / 2 + 0.01, y, z], r * 0.9, r * 0.9, { seg: 10 });
  s.ring("#a8885a", along === "z" ? x : x + len / 2 + 0.012, y, along === "z" ? z + len / 2 + 0.012 : z, r * 0.5, 0.008, along === "z" ? {} : { r: [0, PI / 2, 0] });
}
// a pile of logs, shortest on top
function woodpile(s, x, z, rows, n, r = 0.16) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - j; i++) log(s, x + (i - (n - j - 1) / 2) * r * 2.05, r + j * r * 1.75, z, 0.9, r);
}
// a stone stair: steps going up from (x0, 0, z0) by `rise` and `run`, a post now and then
function stair(s, q, x0, z0, n, run, rise, dz = 0, w = 1.2, y0 = 0) {
  for (let i = 0; i < n; i++) {
    const x = x0 + i * run, y = y0 + i * rise, z = z0 + i * dz;
    s.box(STONE[i % 3], x, y / 2 + rise / 2, z, run + 0.02, y + rise, w);
    s.box("#9a9cb0", x, y + rise + 0.015, z + 0.02, run + 0.04, 0.03, w + 0.04);
    if (i % 3 === 0) for (const d of [-1, 1]) { s.box("#8a8ca0", x, y + rise + 0.3, z + d * (w / 2 + 0.05), 0.12, 0.6, 0.12); s.ball("#9a9cb0", x, y + rise + 0.66, z + d * (w / 2 + 0.05), 0.08); }
    if (q() < 0.3) s.add(puff, MOSS, { p: [x, y + rise + 0.02, z + (q() - 0.5) * w * 0.8], s: [0.14, 0.04, 0.12] });
  }
}

/* ------------------------------------------------------------------- the four places */
export const PLACES_W3 = {
  /* --------------------------------------------- the Woodcutter's Hut: a cabin, its woodpiles, its toys */
  woodcutter: {
    fog: "#1a2236", ground: "#8a8270", sky: [[0, "#050818"], [0.45, "#10183a"], [0.8, "#262c56"], [1, "#4a4868"]], halo: "#ffd890", ledge: ["#5a3c2a", "#6a4630", "#8a6440"], near: "#2a2418", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1e2a1e", L / 2, 0.0, -16, L, 0.04, 20);
      for (let x = -0.3; x < L; x += 0.8 + q() * 0.8) { const z = -12 - q() * 4; if (q() < 0.65) fir(s, q, x, z, 3.8 + q() * 2.4, DEEP[Math.floor(q() * 3)]); else oak(s, q, x, z, 3.2 + q() * 1.2, DEEP); }
      // the hut: walls of logs, a shingled roof, a lit window, a door with a lantern, a stone chimney
      const HX = 10.4, HZ = -8.8, HW = 4.6, HD = 2.6, HH = 2.0;
      for (let y = 0.14; y < HH; y += 0.26) { s.cyl(["#6a4630", "#5a3c2a"][Math.round(y * 4) % 2], [HX - HW / 2 - 0.2, y, HZ + HD / 2], [HX + HW / 2 + 0.2, y, HZ + HD / 2], 0.14, 0.14, { seg: 8 }); for (const d of [-1, 1]) s.cyl("#d8b888", [HX + d * (HW / 2 + 0.2), y, HZ + HD / 2], [HX + d * (HW / 2 + 0.21), y, HZ + HD / 2], 0.13, 0.13, { seg: 8 }); }
      s.box("#5a3c2a", HX, HH / 2, HZ, HW, HH, HD - 0.1);
      for (const d of [-1, 1]) s.box(d < 0 ? "#4a3040" : "#5a3a4a", HX, HH + 0.6, HZ + d * 0.72, HW + 0.7, 0.12, 1.7, { r: [d * 0.72, 0, 0] });
      for (const d of [-1, 1]) for (let i = 0; i < 6; i++) { const th = d * 0.72, u = -0.7 + i * 0.28; s.box(i % 2 ? "#6a4252" : "#5a3a4a", HX, HH + 0.6 + 0.07 * Math.cos(th) - u * Math.sin(th), HZ + d * 0.72 + 0.07 * Math.sin(th) + u * Math.cos(th), HW + 0.74, 0.03, 0.2, { r: [th, 0, 0] }); }
      const gable = new T.Shape(); gable.moveTo(-HD / 2 - 0.02, 0); gable.lineTo(HD / 2 + 0.02, 0); gable.lineTo(0, 1.12); gable.closePath();
      s.add(new T.ExtrudeGeometry(gable, { depth: HW - 0.1, bevelEnabled: false }), "#5a3c2a", { p: [HX - HW / 2 + 0.05, HH - 0.02, HZ], r: [0, PI / 2, 0] });
      s.box("#ffcf74", HX - 1.1, 1.05, HZ + HD / 2 + 0.16, 0.8, 0.62, 0.04, { glow: true });
      for (const [w, h] of [[0.06, 0.66], [0.84, 0.06]]) s.box("#3a2418", HX - 1.1, 1.05, HZ + HD / 2 + 0.19, w, h, 0.03);
      s.box("#3a2418", HX - 1.1, 0.7, HZ + HD / 2 + 0.22, 0.96, 0.06, 0.16);
      for (let j = 0; j < 3; j++) s.ball(["#d83a4a", "#f0c84e", "#e8e0f0"][j], HX - 1.4 + j * 0.3, 0.8, HZ + HD / 2 + 0.26, 0.06);
      s.box("#3a2418", HX + 0.9, 0.75, HZ + HD / 2 + 0.17, 0.8, 1.5, 0.05); s.ball(GOLD_, HX + 1.18, 0.75, HZ + HD / 2 + 0.21, 0.035);
      s.cyl(IRON, [HX + 1.5, 1.7, HZ + HD / 2 + 0.3], [HX + 1.5, 1.5, HZ + HD / 2 + 0.3], 0.008, 0.008, { seg: 4 }); s.ball(LAMP, HX + 1.5, 1.4, HZ + HD / 2 + 0.3, [0.08, 0.11, 0.08], { glow: true });
      for (let y = 0; y < HH + 1.6; y += 0.24) s.box(STONE[Math.floor(q() * 3)], HX + HW / 2 - 0.5, y + 0.12, HZ - 0.4, 0.6 - (y > HH ? 0.1 : 0), 0.22, 0.6 - (y > HH ? 0.1 : 0));
      // the lean-to with its woodpiles, the chopping block and its axe, the sawhorse
      for (const [x, z, r, n] of [[HX + HW / 2 + 1.4, HZ + 0.4, 4, 6], [3.6, -7.4, 3, 5], [21.6, -7.8, 4, 6]]) woodpile(s, x, z, r, n);
      const BX = 6.4, BZ = -6.6;
      s.cyl("#5a3c2a", [BX, 0, BZ], [BX, 0.5, BZ], 0.34, 0.36, { seg: 12 }); s.cyl("#d8b888", [BX, 0.5, BZ], [BX, 0.51, BZ], 0.33, 0.33, { seg: 12 });
      for (let i = 1; i < 4; i++) s.ring("#a8885a", BX, 0.515, BZ, i * 0.08, 0.006, { r: [PI / 2, 0, 0] });
      s.cyl("#8a6a42", [BX + 0.05, 0.5, BZ], [BX + 0.4, 1.05, BZ + 0.1], 0.025, 0.025, { seg: 6 }); s.box("#a8b0c0", BX + 0.05, 0.56, BZ, 0.26, 0.14, 0.03, { r: [0, 0.1, -0.9] });
      for (const d of [-1, 1]) for (const e of [-1, 1]) s.cyl(DARKWOOD, [17.4 + d * 0.45, 0, -6.6 + e * 0.2], [17.4 + d * 0.3, 0.66, -6.6], 0.04, 0.04, { seg: 5 });
      log(s, 17.4, 0.76, -6.6, 1.6, 0.13, "x");
      // the bench where he carves: a soldier half made, a horse waiting for its rockers, shavings
      const WX = 14.6, WZ = -7.2;
      s.box(WOOD, WX, 0.62, WZ, 1.8, 0.1, 0.6); for (const d of [-1, 1]) for (const e of [-1, 1]) s.cyl(DARKWOOD, [WX + d * 0.8, 0, WZ + e * 0.24], [WX + d * 0.8, 0.6, WZ + e * 0.24], 0.04, 0.04, { seg: 5 });
      s.cyl("#c8a070", [WX - 0.5, 0.67, WZ], [WX - 0.5, 1.12, WZ], 0.09, 0.08, { seg: 8 }); s.ball("#e8c8a0", WX - 0.5, 1.2, WZ, 0.08); s.cyl("#3a5aa0", [WX - 0.5, 0.9, WZ], [WX - 0.5, 1.08, WZ], 0.095, 0.085, { seg: 8 }); s.cyl("#2a2a3a", [WX - 0.5, 1.26, WZ], [WX - 0.5, 1.42, WZ], 0.07, 0.07, { seg: 8 });
      s.box("#c8a070", WX + 0.3, 0.86, WZ, 0.5, 0.18, 0.16); s.box("#c8a070", WX + 0.6, 1.0, WZ, 0.14, 0.3, 0.12, { r: [0, 0, -0.3] }); s.ball("#c8a070", WX + 0.68, 1.16, WZ, [0.12, 0.08, 0.08]);
      for (const d of [-1, 1]) for (const e of [-1, 1]) s.cyl("#c8a070", [WX + 0.3 + d * 0.18, 0.78, WZ + e * 0.06], [WX + 0.3 + d * 0.2, 0.67, WZ + e * 0.06], 0.025, 0.025, { seg: 5 });
      s.add(new T.TorusGeometry(0.32, 0.03, 6, 14, PI * 0.6), "#c8a070", { p: [WX + 0.3, 0.98, WZ + 0.3], r: [0, 0, PI * 1.2] });
      for (let k = 0; k < 30; k++) s.add(new T.TorusGeometry(0.04, 0.012, 4, 8, PI * 1.5), "#e8c890", { p: [WX + (q() - 0.5) * 2, 0.02, WZ + 0.3 + q() * 0.6], r: [PI / 2, 0, q() * 6] });
      // stumps where the trees were
      for (let k = 0; k < 9; k++) { const x = q() * L, z = -5.2 - q() * 1.6; if (Math.abs(x - HX) < 3 || Math.abs(x - BX) < 0.8 || Math.abs(x - WX) < 1.2 || Math.abs(x - 17.4) < 1) continue; const r = 0.2 + q() * 0.14; s.cyl("#4a3226", [x, 0, z], [x, 0.3 + q() * 0.2, z], r, r * 0.92, { seg: 9 }); s.cyl("#c8a878", [x, 0.32, z], [x, 0.33, z], r * 0.85, r * 0.85, { seg: 9 }); }
      for (let k = 0; k < 26; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.4) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.1 + q() * 0.08); else tuft(s, q, x, -3.7 - q() * 0.4, "#4a7a40"); }
      for (let k = 0; k < 80; k++) pl.box(["#c8a070", "#8a6a42", "#e8c890"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.08, 0.01, 0.03, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // logs stacked to the height of a man's shoulder, planks laid over
        const r = 0.13, rows = Math.max(1, Math.floor(y / (r * 1.8)));
        for (let j = 0; j < rows; j++) for (let x = a + r; x < b - r * 0.5; x += r * 2.05) log(s, x, r + j * r * 1.8, mid, zd - 0.1, r);
        slab(a - 0.04, b + 0.04, y, "#8a6440", 0.08);
      } else {
        // a lean-to roof of planks on four posts, over the woodpile
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 2) for (const z of [zb + 0.1, zf - 0.1]) s.cyl(DARKWOOD, [x, y0, z], [x, y, z], 0.05, 0.045, { seg: 6 });
        for (let x = a; x < b; x += 0.24) s.box(q() < 0.5 ? "#5a3a4a" : "#4a3040", x + 0.12, y - 0.03, mid, 0.22, 0.06, zd + 0.1);
        slab(a, b, y + 0.01, "#6a4252", 0.04);
      }
    },
    live(group) {
      // smoke from the chimney, puff after puff; fireflies over the clearing
      const HX = 10.4, HZ = -8.8, puffs = [], mat = new T.MeshBasicMaterial({ color: "#c8c8d8", transparent: true, opacity: 0.25, depthWrite: false }), geo = new T.IcosahedronGeometry(1, 1);
      const place = onTiles(group, HX + 2.3 - 0.5, () => { const g = new T.Group(); for (let i = 0; i < 7; i++) { const m = new T.Mesh(geo, mat.clone()); m.userData.k = i / 7; g.add(m); puffs.push(m); } g.position.set(0, 3.7, HZ - 0.4); return g; });
      const flies = fireflies(group, 26, -4.4, -8, 0.3, 2.2, "#ffe8a0");
      return (f, cx, LEN) => {
        place(cx, LEN);
        for (const m of puffs) { const k = (f.t * 0.12 + m.userData.k) % 1; m.position.set(k * 0.9 + Math.sin(k * 6) * 0.15, k * 2.6, 0); m.scale.setScalar(0.14 + k * 0.5); m.material.opacity = 0.32 * (1 - k); }
        flies(f, cx, LEN);
      };
    },
  },

  /* --------------------------------------------- Misty Stair: old steps climbing into the mist */
  mistystair: {
    fog: "#2a3450", ground: "#8a90a4", sky: [[0, "#080c22"], [0.45, "#1a2248"], [0.8, "#3a4470"], [1, "#6a7094"]], halo: "#e8f0ff", ledge: ["#6a6e84", "#7a7e94", "#9a9cb0"], near: "#2a3040", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#232a3a", L / 2, 0.0, -16, L, 0.04, 20);
      // the hillside, pale birches on it, and the stair climbing it from left to right
      for (const [x, z, rx, ry, c] of [[8, -12, 12, 3.4, "#232c3e"], [20, -13, 12, 4.6, "#202838"], [14, -19, 16, 6.4, "#1c2434"]]) s.ball(c, x, -0.4, z, [rx, ry, 5]);
      stair(s, q, 2.2, -7.0, 16, 0.42, 0.2, -0.32);
      s.box("#7a7e94", 9.4, 3.3, -12.2, 1.6, 0.16, 1.8);
      stair(s, q, 10.4, -12.0, 12, 0.42, 0.2, -0.1, 1.2, 3.4);
      for (let x = 15.4; x < 19.4; x += 0.4) s.box(STONE[Math.floor(q() * 3)], x, 2.9, -13.2, 0.42, 5.8, 1.4);
      // at the top, an arch left standing, half fallen
      const AX = 17.6, AZ = -13.2;
      for (const d of [-1, 1]) for (let y = 5.8; y < 7.6 - (d > 0 ? 0.8 : 0); y += 0.3) s.box(STONE[Math.floor(q() * 3)], AX + d * 0.9, y + 0.15, AZ, 0.4, 0.28, 0.5);
      for (let i = 0; i < 6; i++) { const a = PI - (i / 9) * PI; s.box(STONE[i % 3], AX + Math.cos(a) * 0.9, 7.5 + Math.sin(a) * 0.7, AZ, 0.36, 0.26, 0.5, { r: [0, 0, a - PI / 2] }); }
      for (let i = 0; i < 4; i++) rock(s, q, AX + 0.9 + i * 0.3, 5.86, AZ + (q() - 0.5) * 0.8, 0.14 + q() * 0.08);
      s.cyl(IRON, [AX - 0.9, 7.2, AZ + 0.3], [AX - 0.9, 6.9, AZ + 0.3], 0.008, 0.008, { seg: 4 }); s.ball("#d8ecff", AX - 0.9, 6.8, AZ + 0.3, [0.09, 0.12, 0.09], { glow: true });
      // lanterns on stone posts at the landings, blue-white in the mist
      for (const [x, y, z] of [[1.6, 0, -6.6], [9.4, 3.38, -11.6], [16.0, 5.8, -12.7]]) { s.box("#8a8ca0", x, y + 0.5, z, 0.2, 1.0, 0.2); s.box("#d8ecff", x, y + 1.12, z, 0.16, 0.2, 0.16, { glow: true }); s.cone(IRON, [x, y + 1.22, z], [x, y + 1.36, z], 0.14, { seg: 4 }); }
      // birches: behind the stair, and in front of the hill where the stair is not
      for (let x = 0.2; x < L; x += 0.9 + q() * 0.9) { const z = -13.6 - q() * 2; birch(s, q, x, z, 2.8 + q() * 1.6); }
      for (let x = 19.8; x < L; x += 1.1 + q() * 0.9) birch(s, q, x, -7.6 - q() * 2.4, 2.4 + q() * 1.4);
      for (let x = -0.3; x < L; x += 1.0 + q()) fir(s, q, x, -16 - q() * 3, 4.2 + q() * 2.2, ["#1c2c34", "#20323a", "#18262e"][Math.floor(q() * 3)]);
      // stones by the path, ferns, a fallen urn
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.12 + q() * 0.1); else fern(s, q, x, -4.0 - q() * 0.5, 0.4 + q() * 0.3, ["#3a6a5a", "#4a7a66"]); }
      s.lathe("#9a9cb0", [[0.001, 0], [0.18, 0.02], [0.26, 0.2], [0.16, 0.42], [0.2, 0.48], [0.001, 0.48]], { p: [20.4, 0.24, -5.2], r: [0, 0, 1.5], seg: 12 });
      for (let k = 0; k < 50; k++) pl.box(["#9a9cb0", "#7a7e94", "#5a6a6a"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.1, 0.01, 0.06, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      // a landing of the old stair: dressed stone, a balustrade along its back
      s.box("#6a6e84", (a + b) / 2, (y0 + y - 0.08) / 2, mid, b - a, y - 0.08 - y0, zd - 0.1);
      for (let yy = y0 + 0.12; yy < y - 0.12; yy += 0.24) for (let x = a + 0.1 + ((yy * 9) % 0.3); x < b - 0.1; x += 0.46) s.box(["#7a7e94", "#6a6e84", "#8a8ca0"][Math.floor(q() * 3)], x, yy, zf - 0.08, 0.42, 0.2, 0.06);
      slab(a - 0.04, b + 0.04, y, "#9a9cb0", 0.1);
      for (let x = a + 0.15; x < b; x += 0.3) { s.cyl("#8a8ca0", [x, y, zb + 0.08], [x, y + 0.42, zb + 0.08], 0.05, 0.04, { seg: 7 }); s.ball("#8a8ca0", x, y + 0.24, zb + 0.08, 0.065); }
      s.box("#9a9cb0", (a + b) / 2, y + 0.45, zb + 0.08, b - a, 0.07, 0.14);
    },
    live(group) {
      // banks of mist that drift along the ground and up the stair; pale lights in them
      const banks = [], geo = new T.IcosahedronGeometry(1, 2);
      for (let i = 0; i < 16; i++) { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: "#c8d4f0", transparent: true, opacity: 0.1, depthWrite: false })); m.userData = { x: (i * 0.618 % 1) * 26.4, z: -4.6 - (i * 0.37 % 1) * 9, y: 0.2 + (i % 4) * 0.5, k: i * 1.9, r: 1.6 + (i % 3) * 0.7 }; group.add(m); banks.push(m); }
      const wisps = fireflies(group, 20, -4.2, -12, 0.4, 3.8, "#cfe6ff");
      return (f, cx, LEN) => {
        for (const m of banks) { const u = m.userData, x = u.x + f.t * 0.18; m.position.set(Math.round((cx - x) / LEN) * LEN + x, u.y + Math.sin(f.t * 0.4 + u.k) * 0.15, u.z); m.scale.set(u.r * 1.8, u.r * 0.35, u.r); m.material.opacity = 0.08 + 0.05 * Math.sin(f.t * 0.3 + u.k); }
        wisps({ t: f.t * 0.7 }, cx, LEN);
      };
    },
  },

  /* --------------------------------------------- the Last Lantern: an old wall, a gatehouse, one great lantern */
  lastlantern: {
    fog: "#1c1a3a", ground: "#8a8494", sky: [[0, "#060618"], [0.45, "#161640"], [0.8, "#3a2c5a"], [1, "#7a4a6a"]], halo: "#ffc890", ledge: ["#5a5468", "#6a6478", "#4f7a48"], near: "#262236", city: false,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1f2224", L / 2, 0.0, -16, L, 0.04, 20);
      // beyond the wall, far off, the clearing's glow
      for (const [x, y, r] of [[13, 1.6, 3.4], [6, 1.2, 2.2], [21, 1.3, 2.6]]) s.ball("#c86a8a", x, y, -21, [r * 1.6, r, 0.4], { glow: true });
      for (let x = -0.3; x < L; x += 0.9 + q() * 0.9) fir(s, q, x, -15 - q() * 3, 4.4 + q() * 2.4, ["#141c24", "#18222a", "#121a20"][Math.floor(q() * 3)]);
      // the old wall, all along, its stones and its ivy
      const WZ = -8.4;
      s.box("#4a4458", L / 2, 1.1, WZ, L, 2.2, 0.6);
      for (let y = 0.15; y < 2.1; y += 0.24) for (let x = (y * 5) % 0.4; x < L; x += 0.46 + q() * 0.1) s.box(["#5a5468", "#6a6478", "#4a4458"][Math.floor(q() * 3)], x, y, WZ + 0.3, 0.42, 0.2, 0.05);
      for (let x = 0.2; x < L; x += 0.62) { if (q() < 0.2) continue; s.box("#5a5468", x, 2.34, WZ, 0.4, 0.28, 0.66); }
      for (let x = 0.4; x < L; x += 1.3 + q()) for (let j = 0; j < 7; j++) s.add(puff, ["#2a5a34", "#24502e", "#336a3c"][j % 3], { p: [x + (q() - 0.5) * 0.6, 2.2 - j * 0.28, WZ + 0.36], s: [0.2 + q() * 0.08, 0.16, 0.08] });
      // the gatehouse: a tower with an arch through it, and from its bracket the great lantern hangs (it sways: live)
      const GX = 13.2;
      s.box("#4a4458", GX, 2.4, WZ - 0.1, 2.6, 4.8, 1.4);
      for (let y = 0.15; y < 4.7; y += 0.3) for (let x = -1.2 + ((y * 7) % 0.4); x < 1.2; x += 0.5) s.box(["#5a5468", "#6a6478"][Math.floor(q() * 2)], GX + x, y, WZ + 0.62, 0.46, 0.26, 0.05);
      for (let x = -1.1; x <= 1.15; x += 0.55) s.box("#5a5468", GX + x, 5.0, WZ - 0.1, 0.36, 0.4, 1.5);
      s.box("#ffb070", GX, 0.9, WZ + 0.64, 1.2, 1.8, 0.04, { glow: true }); s.add(new T.CircleGeometry(0.6, 18, 0, PI), "#ffb070", { p: [GX, 1.8, WZ + 0.66], glow: true });
      s.add(new T.TorusGeometry(0.66, 0.08, 6, 18, PI), "#3a3448", { p: [GX, 1.8, WZ + 0.68] }); for (const d of [-1, 1]) s.box("#3a3448", GX + d * 0.66, 0.9, WZ + 0.68, 0.16, 1.8, 0.1);
      s.box(IRON, GX + 1.0, 3.8, WZ + 1.0, 0.06, 0.06, 1.2); s.tube(IRON, [[GX + 1.0, 3.5, WZ + 0.64], [GX + 1.0, 3.6, WZ + 1.1], [GX + 1.0, 3.8, WZ + 1.5]], 0.025, { seg: 8 });
      for (const [x, y] of [[GX - 0.6, 3.6], [GX + 0.6, 3.6]]) s.box("#ffcf74", x, y, WZ + 0.64, 0.22, 0.4, 0.04, { glow: true });
      // the old lanterns on the wall's side, gone dark long ago
      for (let x = 1.6; x < L; x += 3.2) { if (Math.abs(x - GX) < 2) continue; s.cyl(DARKWOOD, [x, 0, -6.6], [x, 1.7, -6.6], 0.05, 0.045, { seg: 6 }); s.box(DARKWOOD, x + 0.15, 1.66, -6.6, 0.36, 0.05, 0.05); s.box("#2a2a3a", x + 0.3, 1.42, -6.6, 0.14, 0.22, 0.14); s.cone(IRON, [x + 0.3, 1.52, -6.6], [x + 0.3, 1.62, -6.6], 0.11, { seg: 4 }); }
      for (const [x, z, h] of [[4.2, -7.2, 3.0], [22.0, -7.4, 3.4]]) oak(s, q, x, z, h, DEEP);
      for (let k = 0; k < 30; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) rock(s, q, x, 0.04, -3.6 - q() * 0.5, 0.12 + q() * 0.08, ["#5a5468", "#6a6478"]); else tuft(s, q, x, -3.7 - q() * 0.4, "#3f6a40"); }
      for (let k = 0; k < 50; k++) pl.box(["#7a7488", "#5a5468", "#4a6a40"][k % 3], q() * L, 0.012, -2.5 + q() * 5.2, 0.1, 0.01, 0.05, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      if (l.h === 1) {
        // a stretch of the old wall come forward, ivy on it
        s.box("#4a4458", (a + b) / 2, (y - 0.08) / 2, mid, b - a, y - 0.08, zd - 0.1);
        for (let yy = 0.12; yy < y - 0.1; yy += 0.22) for (let x = a + 0.1 + ((yy * 7) % 0.3); x < b - 0.1; x += 0.44) s.box(["#5a5468", "#6a6478", "#4a4458"][Math.floor(q() * 3)], x, yy, zf - 0.08, 0.4, 0.18, 0.06);
        for (let x = a + 0.3; x < b; x += 0.9) for (let j = 0; j < 4; j++) s.add(puff, "#2a5a34", { p: [x + (q() - 0.5) * 0.3, y - 0.1 - j * 0.22, zf - 0.02], s: [0.14, 0.12, 0.06] });
        slab(a - 0.04, b + 0.04, y, "#6a6478", 0.12);
      } else {
        // a gatehouse's top: battlements along its back
        s.box("#4a4458", (a + b) / 2, (y0 + y) / 2, mid, b - a, y - y0, zd - 0.12);
        slab(a - 0.04, b + 0.04, y, "#6a6478", 0.1);
        for (let x = a + 0.15; x < b; x += 0.5) s.box("#5a5468", x, y + 0.2, zb + 0.1, 0.32, 0.4, 0.18);
      }
    },
    live(group) {
      // the last lantern swings a little on its chain; moths about it; fireflies
      const GX = 13.2, WZ = -8.4, lamps = [];
      const place = onTiles(group, GX + 1.0, () => {
        const g = new T.Group();
        const l = made((s) => { s.cyl(IRON, [0, 0, 0], [0, -0.5, 0], 0.012, 0.012, { seg: 4 }); s.cone(IRON, [0, -0.7, 0], [0, -0.48, 0], 0.26, { seg: 6 }); s.box("#ffd88a", 0, -1.0, 0, 0.32, 0.5, 0.32, { glow: true }); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) s.box(IRON, dx * 0.16, -1.0, dz * 0.16, 0.03, 0.54, 0.03); s.box(IRON, 0, -1.27, 0, 0.36, 0.05, 0.36); s.ball(IRON, 0, -1.36, 0, 0.05); });
        const glow = new T.PointLight("#ffc070", 6, 5, 1.6); glow.position.set(0, -1.0, 0); l.add(glow);
        g.add(l); g.position.set(0, 3.8, WZ + 1.5); lamps.push(l); return g;
      });
      const moths = fireflies(group, 14, WZ + 1.2, WZ + 1.8, 2.4, 3.4, "#ffe8c0"), flies = fireflies(group, 24, -4.4, -7.6, 0.3, 2.0, "#fff0a0");
      return (f, cx, LEN) => {
        place(cx, LEN);
        for (const l of lamps) { l.rotation.z = Math.sin(f.t * 0.9) * 0.08; l.rotation.x = Math.sin(f.t * 0.7 + 1) * 0.05; }
        moths({ t: f.t * 2.6 }, cx, LEN); flies(f, cx, LEN);
      };
    },
  },

  /* --------------------------------------------- the Music Box Clearing: toys left out in the grass */
  musicbox: {
    fog: "#24183a", ground: "#8a9a88", sky: [[0, "#06061a"], [0.45, "#1a1440"], [0.8, "#3a2a5e"], [1, "#6a4a78"]], halo: "#ffd0e8", ledge: ["#5a6ab0", "#e07aa0", "#f0c84e"], near: "#2a2238", city: false, bare: true,
    lamp: (s, x, z) => lanternPost(s, x, z),
    build(s, pl, q, { L, under }) {
      s.box("#1e2a24", L / 2, 0.0, -16, L, 0.04, 20);
      // the ring of trees round the clearing, lights strung between them in loops
      const trees = [];
      for (let x = 0.4; x < L; x += 2.6 + q() * 0.8) { const z = -9.2 - q() * 1.2, h = 3.4 + q() * 1.4; trees.push([x, z, h]); if (q() < 0.5) oak(s, q, x, z, h, DEEP); else fir(s, q, x, z, h + 1, DEEP[Math.floor(q() * 3)]); }
      for (let i = 0; i + 1 < trees.length; i++) {
        const [x0, z0, h0] = trees[i], [x1, z1, h1] = trees[i + 1], y0 = h0 * 0.62, y1 = h1 * 0.62, pts = [];
        for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * PI) * 0.7, z0 + (z1 - z0) * t + 0.4]); }
        s.tube("#2a2230", pts, 0.012, { seg: 16 });
        pts.slice(1, -1).forEach(([x, y, z], k) => s.ball(["#ffd27a", "#ff9ac8", "#9ad8ff", "#c8ff9a"][(i + k) % 4], x, y - 0.06, z, 0.07, { glow: true }));
      }
      for (let x = -0.3; x < L; x += 1.0 + q()) fir(s, q, x, -14 - q() * 3, 4 + q() * 2.4, DEEP[Math.floor(q() * 3)]);
      // toys as big as cottages, left in the grass: blocks with notes on them, a top, a key, wheels of a clock
      for (const [x, z, w, c, th, y] of [[3.0, -7.0, 1.1, "#5a6ab0", -0.3, 0.55], [4.0, -7.4, 0.9, "#e07aa0", 0.25, 0.45], [3.4, -7.1, 0.8, "#f0c84e", 0.1, 1.5], [21.4, -7.2, 1.2, "#6ab08a", -0.2, 0.6]]) {
        const at = (dx, dy, dz) => [x + dx * Math.cos(th) + dz * Math.sin(th), y + dy, z - dx * Math.sin(th) + dz * Math.cos(th)], d = w / 2;
        s.box(c, x, y, z, w, w, w, { r: [0, th, 0] });
        s.box("#fff4e0", ...at(0, 0, d + 0.01), w * 0.7, w * 0.7, 0.02, { r: [0, th, 0] });
        s.ball("#2a1a2a", ...at(-w * 0.06, -w * 0.12, d + 0.03), [w * 0.1, w * 0.08, 0.02], { r: [0, th, 0] }); s.box("#2a1a2a", ...at(w * 0.04, w * 0.06, d + 0.03), w * 0.025, w * 0.34, 0.02, { r: [0, th, 0] });
      }
      const TX = 8.0, TZ = -7.8;
      s.lathe("#e07aa0", [[0.001, 0.05], [0.5, 0.5], [0.8, 0.8], [0.6, 1.1], [0.001, 1.2]], { p: [TX, 0, TZ], r: [0, 0, 0.5], seg: 20 });
      const up = (h) => [TX - Math.sin(0.5) * h, Math.cos(0.5) * h, TZ];
      for (const [i, h, r] of [[0, 0.6, 0.62], [1, 0.75, 0.77], [2, 0.9, 0.75]]) s.ring(["#fff4e0", "#f0c84e", "#5a6ab0"][i], ...up(h), r, 0.03, { r: [PI / 2, 0.5, 0] });
      s.cyl(GOLD_, up(1.18), up(1.7), 0.06, 0.05, { seg: 8 });
      const KX = 18.2, KZ = -8.4;
      s.cyl(GOLD_, [KX, 0, KZ], [KX, 1.6, KZ], 0.12, 0.12, { seg: 10 }); s.ball(GOLD_, KX, 1.6, KZ, 0.2);
      for (const a of [0, 2.094, 4.189]) s.ring(GOLD_, KX + Math.cos(a) * 0.6, 2.2 + Math.sin(a) * 0.6, KZ, 0.4, 0.09, {});
      for (const [x, z, r, c] of [[11.8, -6.6, 0.7, "#c89a3a"], [12.6, -6.9, 0.45, "#a8b0c0"], [25.0, -7.0, 0.6, "#c89a3a"]]) {
        const y = r * 0.7;
        s.add(new T.TorusGeometry(r, r * 0.16, 8, 28), c, { p: [x, y, z] }); s.cyl(c, [x, y, z - 0.04], [x, y, z + 0.04], r * 0.2, r * 0.2, { seg: 12 });
        for (let i = 0; i < 4; i++) s.box(c, x, y, z, r * 2, r * 0.1, 0.05, { r: [0, 0, (i / 4) * PI] });
        for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; s.box(c, x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2, z, r * 0.2, r * 0.18, r * 0.3, { r: [0, 0, a] }); }
      }
      // a fairy ring of toadstools in the middle of the clearing, a ribbon in the grass
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; toadstool(s, 15.0 + Math.cos(a) * 2.4, -6.4 + Math.sin(a) * 0.8, 0.14 + q() * 0.1, ["#e07aa0", "#c84a5a", "#f0c84e"][i % 3]); }
      s.tube("#ff9ac8", [[5.6, 0.02, -5.2], [6.6, 0.05, -5.8], [7.8, 0.02, -5.0], [9.0, 0.04, -5.6], [9.8, 0.02, -5.1]], 0.03, { seg: 24, s: [1, 0.4, 1] });
      for (let k = 0; k < 40; k++) { const x = q() * L, z = -4.2 - q() * 4; if (q() < 0.6) flower(s, q, x, z); else tuft(s, q, x, z, "#4a8a50"); }
      for (let k = 0; k < 24; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.5) flower(s, q, x, -3.7 - q() * 0.4); else tuft(s, q, x, -3.7 - q() * 0.4, "#4a8a50"); }
      for (let k = 0; k < 60; k++) pl.box(["#ff9ac8", "#f0c84e", "#9ad8ff", "#c8ff9a"][k % 4], q() * L, 0.012, -2.5 + q() * 5.2, 0.05, 0.01, 0.05, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
      // toy blocks, painted, one on another
      const cols = ["#5a6ab0", "#e07aa0", "#f0c84e", "#6ab08a"], n = Math.max(1, Math.round((b - a) / 0.9)), w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const x = a + (i + 0.5) * w, c = cols[(i + k + l.h) % 4];
        s.box(c, x, (y0 + y) / 2 - 0.02, mid, w - 0.04, y - y0 - 0.04, zd - 0.06);
        s.box("#fff4e0", x, (y0 + y) / 2, zf - 0.02, w * 0.6, (y - y0) * 0.6, 0.02);
        s.box(mix(c, "#000000", 0.35), x, (y0 + y) / 2, zf, w * 0.08, (y - y0) * 0.36, 0.02);
      }
      slab(a, b, y, "#fff4e0", 0.04);
    },
    live(group) {
      // notes of light rise out of the grass and fade; fireflies, pink ones
      const notes = [], mat = new T.MeshBasicMaterial({ color: "#ffd0ea", transparent: true, opacity: 0.8, depthWrite: false });
      const head = new T.SphereGeometry(0.09, 10, 8), stem = new T.BoxGeometry(0.02, 0.3, 0.02);
      for (let i = 0; i < 14; i++) { const g = new T.Group(), m = mat.clone(); const h = new T.Mesh(head, m); h.scale.set(1.2, 0.85, 0.6); const st = new T.Mesh(stem, m); st.position.set(0.09, 0.15, 0); g.add(h, st); g.userData = { x: (i * 0.618 % 1) * 26.4, z: -4.4 - (i * 0.43 % 1) * 4, k: (i * 0.29) % 1, m }; group.add(g); notes.push(g); }
      const flies = fireflies(group, 30, -4.4, -9, 0.3, 2.6, "#ffb8e0");
      return (f, cx, LEN) => {
        for (const g of notes) { const u = g.userData, k = (f.t * 0.09 + u.k) % 1; g.position.set(Math.round((cx - u.x) / LEN) * LEN + u.x + Math.sin(k * 9) * 0.2, 0.2 + k * 3.2, u.z); g.rotation.z = Math.sin(f.t + u.k * 9) * 0.3; u.m.opacity = Math.sin(k * PI) * 0.8; }
        flies(f, cx, LEN);
      };
    },
  },
  ...PLACES_W4,
};

export const GROUND_W3 = {
  // a trodden yard by the hut, chips and sawdust on it
  woodcutter: (x, N, q) => {
    x.fillStyle = "#5a4e3a"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1400; i++) { x.fillStyle = ["rgba(80,68,48,.5)", "rgba(130,112,80,.4)", "rgba(60,70,44,.4)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 8, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 400; i++) { x.fillStyle = ["rgba(220,190,140,.7)", "rgba(200,160,110,.6)", "rgba(240,210,160,.6)"][i % 3]; x.save(); x.translate(q() * N, q() * N); x.rotate(q() * 3); x.fillRect(-4, -1.5, 8, 3); x.restore(); }
  },
  // worn stone flags, grey-blue, with moss between
  mistystair: (x, N, q) => {
    x.fillStyle = "#4a5060"; x.fillRect(0, 0, N, N);
    for (let r = 0; r < 9; r++) { let px = -q() * 60; while (px < N) { const w = 60 + q() * 60; x.fillStyle = mix("#7a7e94", q() < 0.5 ? "#6a6e84" : "#8a8ca0", q()); x.beginPath(); x.roundRect(px + 3, r * (N / 9) + 3, w - 6, N / 9 - 6, 6); x.fill(); px += w; } }
    for (let i = 0; i < 200; i++) { x.fillStyle = "rgba(80,130,90,.4)"; x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 8, 1 + q() * 3, q() * 3, 0, TAU); x.fill(); }
  },
  // an old road of cobbles, grass coming through
  lastlantern: (x, N, q) => {
    x.fillStyle = "#3e3a48"; x.fillRect(0, 0, N, N);
    for (let r = 0; r < 14; r++) { let px = -(r % 2) * 18; while (px < N) { const w = 30 + q() * 16; x.fillStyle = mix("#6a6478", q() < 0.5 ? "#5a5468" : "#7a7488", q()); x.beginPath(); x.roundRect(px + 2, r * (N / 14) + 2, w - 4, N / 14 - 4, 9); x.fill(); px += w; } }
    for (let i = 0; i < 260; i++) { x.strokeStyle = "rgba(90,140,80,.6)"; x.lineWidth = 2; const gx = q() * N, gy = q() * N; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + q() * 6 - 3, gy - 5 - q() * 5); x.stroke(); }
  },
  // short grass, and in it the ring the dancer's music has worn
  musicbox: (x, N, q) => {
    x.fillStyle = "#4a6a4e"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1500; i++) { x.fillStyle = ["rgba(60,90,60,.5)", "rgba(110,150,100,.4)", "rgba(80,110,70,.45)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 8, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
    for (const r of [0.2, 0.34]) { x.strokeStyle = "rgba(255,200,230,.22)"; x.lineWidth = 10; x.beginPath(); x.ellipse(N / 2, N / 2, N * r * 1.4, N * r, 0, 0, TAU); x.stroke(); }
    for (let i = 0; i < 90; i++) { x.fillStyle = ["rgba(255,154,200,.6)", "rgba(240,200,80,.6)", "rgba(154,216,255,.6)"][i % 3]; x.beginPath(); x.arc(q() * N, q() * N, 2 + q() * 2, 0, TAU); x.fill(); }
  },
  ...GROUND_W4,
};
