// LAMPLIT TOYS, the forest's kit: what a wood is made of (trees, stones, water, lanterns on
// posts, fireflies), for the places of Claude's Für Elise in toys-woods.js and toys-woods2.js.
import { T, Solid, weld, toon, outline, glowMat } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";

export const puff = new T.IcosahedronGeometry(1, 1), chip = new T.IcosahedronGeometry(1, 0);
export const LAMP = "#ffd27a", BARK = "#4a3024", WOOD = "#7a5234", DARKWOOD = "#4f3322", IRON = "#2a2230";
export const LEAF = ["#2f6e46", "#3a804f", "#27603d", "#4a9158"], DEEP = ["#1d4a34", "#22553a", "#183f2d"];
export const STONE = ["#7c7f94", "#8d90a6", "#6c6f86"], MOSS = "#4f8a48", GOLD_ = "#f2bd3f";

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
export function oak(s, q, x, z, h, cols = LEAF) {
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
export function fir(s, q, x, z, h, col) {
  s.cyl(BARK, [x, 0, z], [x, h * 0.25, z], 0.1, 0.08, { seg: 7 });
  for (let i = 0; i < 3; i++) s.cone(mix(col, "#ffffff", i * 0.04), [x, h * (0.18 + i * 0.22), z], [x, h * (0.6 + i * 0.2), z], (0.7 - i * 0.17) * h * 0.36, { seg: 9 });
}
// a birch, pale in the lamplight
export function birch(s, q, x, z, h) {
  s.cyl("#e8e2d0", [x, 0, z], [x + 0.06, h * 0.8, z], 0.07, 0.05, { seg: 8 });
  for (let y = 0.2; y < h * 0.75; y += 0.22 + q() * 0.2) s.box("#2a2430", x + 0.02, y, z + 0.06, 0.09, 0.025, 0.02, { r: [0, 0, (q() - 0.5) * 0.4] });
  for (let i = 0; i < 6; i++) s.add(puff, ["#8ab84a", "#a4c85a", "#74a040"][i % 3], { p: [x + (q() - 0.5) * 0.7, h * (0.7 + q() * 0.3), z + (q() - 0.5) * 0.3], s: [0.3 + q() * 0.16, 0.36, 0.28] });
}
// a weeping willow: a heavy trunk, a dome, and long strands down to the water
export function willow(s, q, x, z, h, lit = false) {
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
export const rock = (s, q, x, y, z, r, cols = STONE) => s.add(chip, cols[Math.floor(q() * cols.length)], { p: [x, y, z], s: [r * (1 + q() * 0.4), r * (0.6 + q() * 0.3), r * (0.8 + q() * 0.3)], r: [q(), q() * 3, q() * 0.3] });
export const tuft = (s, q, x, z, col = "#3f7a3e") => { for (let k = 0; k < 4; k++) s.cone(col, [x + (k - 1.5) * 0.05, 0, z], [x + (k - 1.5) * 0.09, 0.18 + q() * 0.16, z + (q() - 0.5) * 0.06], 0.03, { seg: 4 }); };
export const flower = (s, q, x, z) => { s.cyl("#3f7a3e", [x, 0, z], [x, 0.16 + q() * 0.1, z], 0.008, 0.008, { seg: 4 }); s.ball(["#f0e0ff", "#ffd8e8", "#fff0a0", "#c8b8ff"][Math.floor(q() * 4)], x, 0.22 + q() * 0.06, z, 0.04); };
// a long sheet of water, a little below the ground, with ripples of moonlight
export function water(s, q, z0, z1, L, cols = ["#24487a", "#3a6aa0", "#6a9ad0"]) {
  s.box(cols[0], L / 2, 0.012, (z0 + z1) / 2, L, 0.03, Math.abs(z1 - z0));
  for (let k = 0; k < 56; k++) s.box(cols[1 + (k % 2)], q() * L, 0.03, z0 - q() * Math.abs(z1 - z0), 0.4 + q() * 1.2, 0.008, 0.05);
  for (let k = 0; k < 10; k++) s.box("#c8dcff", q() * L, 0.034, z0 - 0.3 - q() * (Math.abs(z1 - z0) - 0.6), 0.5 + q() * 0.8, 0.006, 0.03, { glow: true });
}
// the bank between the path and the water: a lip of earth, with grass on it
export function bank(s, q, L, z, under) {
  for (let x = 0.2; x < L; x += 0.5 + q() * 0.4) { if (under(x, -0.6)) continue; s.add(chip, ["#3a4a2c", "#44562f"][Math.floor(q() * 2)], { p: [x, 0.0, z], s: [0.45, 0.14, 0.3], r: [0, q() * 3, 0] }); tuft(s, q, x + 0.1, z + 0.12); }
}

// fireflies: small lights that drift and blink, a few over every stretch of the way
export function fireflies(group, n, z0, z1, y0, y1, col) {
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

const leafG = new T.OctahedronGeometry(1, 0);
/* ------------------------------------------------------------ more of what a wood is made of */
// a fern: fronds arching out from the middle, a pair of leaflets at every step; now and then a fiddlehead
export function fern(s, q, x, z, h, cols = ["#3f8a4a", "#4f9a56", "#357a40"]) {
  const n = 5 + Math.floor(q() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + q() * 0.5, dx = Math.cos(a), dz = Math.sin(a) * 0.6, len = h * (0.8 + q() * 0.4), col = cols[i % cols.length];
    const at = (t) => [x + dx * len * t, h * (0.15 + Math.sin(t * PI * 0.8) * 0.55) * (1 - t * 0.3), z + dz * len * t];
    s.tube("#2f5a30", [at(0), at(0.35), at(0.7), at(1)], 0.012, { seg: 8 });
    for (let k = 1; k < 8; k++) {
      const t = k / 8, [px, py, pz] = at(t), w = (1 - t * 0.7) * h * 0.16;
      for (const d of [-1, 1]) s.add(leafG, col, { p: [px - dz * d * w * 0.9, py - w * 0.15, pz + dx * d * w * 0.9], s: [w, 0.012, w * 0.32], r: [0, -Math.atan2(dz * d, -dx * d) + PI / 2, -0.25] });
    }
  }
  if (q() < 0.5) { const fx = x + (q() - 0.5) * 0.2; s.cyl("#3f7a3a", [fx, 0, z], [fx, h * 0.55, z], 0.014, 0.012, { seg: 5 }); s.add(new T.TorusGeometry(0.06, 0.02, 6, 12, PI * 1.6), "#5aa05a", { p: [fx + 0.05, h * 0.58, z] }); }
}
// a toadstool, with a little light of its own under the cap
export function toadstool(s, x, z, h, col = "#c84a5a") {
  s.cyl("#f0e6d0", [x, 0, z], [x, h, z], h * 0.16, h * 0.12, { seg: 8 });
  s.lathe(col, [[0.001, h], [h * 0.62, h * 0.96], [h * 0.5, h * 1.22], [0.001, h * 1.34]], { p: [x, 0, z], seg: 14 });
  for (let i = 0; i < 4; i++) { const a = i * 1.7; s.ball("#fff4e0", x + Math.cos(a) * h * 0.32, h * 1.2, z + Math.sin(a) * h * 0.32, h * 0.07); }
  s.lathe("#ffe7a8", [[0.001, h * 0.96], [h * 0.5, h * 0.95], [0.001, h * 0.99]], { p: [x, 0, z], seg: 12, glow: true });
}
// a toy made of a Solid, in the toon look, to be moved by a place's own clock
export function made(make, col = "#a4a6c8") {
  const s = new Solid(); make(s);
  const g = new T.Group(), geo = weld(s.l);
  g.add(new T.Mesh(geo, toon({ color: col })), new T.Mesh(geo, outline("#05061a", 0.024)));
  if (s.glow.length) g.add(new T.Mesh(weld(s.glow), glowMat()));
  return g;
}
// the same thing at x0 in every stretch of the way that can be seen
export function onTiles(group, x0, make) {
  const copies = [0, 1, 2].map(() => { const o = make(); group.add(o); return o; });
  return (cx, LEN) => copies.forEach((o, i) => { o.position.x = (Math.floor(cx / LEN) + i - 1) * LEN + x0; });
}
