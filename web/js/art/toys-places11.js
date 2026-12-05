// LAMPLIT TOYS, map 3, the Ring, levels 39 to 45: the Butterfly House, the Doll Hospital,
// the treble clef of flowers before Mozart, the Golden Cabbage, the station pavilions,
// St. Charles's dome and the tall fountain. As in toys-places10.js, each stands on the
// ledges of the place its level was played in before. Merged into toys-places.js.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { mix, PI, TAU, hash, LAMPX } from "./kit.js";
import { GOLD, crown, orb, rock, sided, facesOf, pane, lampLite, parkTree, balustrade, put, toyGroup, keepTint, track, gravel } from "./toys-places8.js";
import { snowBeyond, both } from "./toys-places10.js";

const MARBLE = "#f2efe6", IRON = "#2e4a42", COPPER = "#4f9a82";
// the one of a moving thing at x (a tile's units) nearest the camera
const nearest = (cx, LEN, x) => Math.round((cx - x) / LEN) * LEN + x;
// a laurel leaf, a diamond: eight faces (a ball has hundreds)
const LEAF = new T.OctahedronGeometry(1, 0);
const leaf = (s, col, x, y, z, k, o = {}) => s.add(LEAF, col, { p: [x, y, z], s: [k, k * 0.45, k * 0.12], ...o });
// a butterfly's wing, closed upright over its body: the forewing and the hindwing in one
const WING = (() => {
  const w = new T.Shape(), P = [[0.03, 0], [0.16, 0.18], [0.12, 0.25], [0.02, 0.22], [-0.04, 0.15], [-0.13, 0.13], [-0.14, 0.05], [-0.04, 0]];
  P.forEach(([x, y], i) => w[i ? "lineTo" : "moveTo"](x, y)); w.closePath();
  return new T.ExtrudeGeometry(w, { depth: 0.014, bevelEnabled: false });
})();

/* ------------------------------------------------------------------ 39: the butterfly house, the helpers */
// an iron lamp of the glasshouse: a curling post, a warm glass globe, a little cap the butterflies sleep on
function glassLamp(s, x, z) {
  s.lathe(IRON, [[0.001, 0], [0.18, 0], [0.12, 0.1], [0.06, 0.3], [0.001, 0.3]], { p: [x, 0, z], seg: 8 });
  s.cyl(IRON, [x, 0.3, z], [x, 1.94, z], 0.045, 0.035, { seg: 8 });
  for (const d of [-1, 1]) s.tube("#4a7062", [[x, 1.1, z], [x + d * 0.24, 1.36, z], [x + d * 0.2, 1.6, z], [x + d * 0.06, 1.58, z]], 0.02, { seg: 8 });
  s.cyl(IRON, [x, 1.9, z], [x, 1.98, z], 0.1, 0.08, { seg: 8 });
  orb(s, "#fff0c8", x, 2.14, z, 0.2, { glow: true });
  s.add(new T.ConeGeometry(0.17, 0.14, 8), IRON, { p: [x, 2.38, z] });
  orb(s, GOLD, x, 2.47, z, 0.035);
}
// a banana plant, a palm, a fern: under glass, warm and green
function banana(s, q, x, z, h) {
  s.cyl("#6a7a3a", [x, 0, z], [x, h * 0.55, z], 0.1, 0.07, { seg: 6 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + q(); s.box(["#3a8a4a", "#2f7a42", "#4a9a52"][i % 3], x + Math.cos(a) * 0.45, h * 0.6 + (i % 2) * 0.12, z + Math.sin(a) * 0.3, 0.95, 0.03, 0.28, { r: [0, -a, -0.38] }); }
}
function palmTree(s, q, x, z, h) {
  for (let k = 0; k < 6; k++) s.cyl(k % 2 ? "#7a5a3a" : "#8a6a44", [x + k * 0.02, (k * h * 0.7) / 6, z], [x + (k + 1) * 0.02, ((k + 1) * h * 0.7) / 6, z], 0.12 - k * 0.008, 0.11 - k * 0.008, { seg: 7 });
  const tx = x + 0.12, ty = h * 0.7;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3; s.box(i % 2 ? "#2f7a42" : "#3a8a4a", tx + Math.cos(a) * 0.62, ty + 0.06, z + Math.sin(a) * 0.4, 1.3, 0.03, 0.2, { r: [0, -a, -0.32] }); }
  for (let i = 0; i < 3; i++) orb(s, "#6a4a2a", tx + (i - 1) * 0.1, ty - 0.08, z + 0.12, 0.07);
}
const fern = (s, q, x, z, k = 1) => { for (let i = 0; i < 5; i++) crown(s, ["#2a6a3a", "#357a44", "#2f7040"][i % 3], x + (i - 2) * 0.18 * k, 0.24 * k + (i % 2) * 0.12 * k, z + (q() - 0.5) * 0.2, [0.26 * k, 0.2 * k, 0.2 * k]); };
// a butterfly asleep on a leaf, its wings shut: two flat colours, a dark body
const sleeper = (s, x, y, z, col, r = 0) => { s.box(col, x, y + 0.08, z, 0.2, 0.15, 0.012, { r: [0, r, 0.2] }); s.box(mix(col, "#000000", 0.35), x + 0.02, y + 0.05, z + 0.008, 0.08, 0.06, 0.006, { r: [0, r, 0.2] }); s.box("#2a1a22", x, y, z + 0.01, 0.18, 0.025, 0.025, { r: [0, r, 0] }); };
// the sleepy butterflies on the lamps: now and then one opens its wings and shuts them again
function roosting(group) {
  const COLS = ["#3a8aff", "#ff8a2a", "#ffd24a", "#f0e8ff", "#ff6fae", "#5ad8c8"];
  const mat = toon({ color: "#e0d8e8" }), ink = outline("#140a1a", 0.016);
  const wings = COLS.map((c) => { const m = new Solid(); m.add(WING, c, { p: [0, 0, -0.007] }); m.add(WING, mix(c, "#1a1020", 0.45), { p: [0.03, 0.07, -0.009], s: [0.45, 0.45, 1.3] }); return weld(m.l); });
  const b = new Solid(); orb(b, "#2a1a22", 0, 0.01, 0, [0.1, 0.024, 0.024]); orb(b, "#2a1a22", 0.11, 0.02, 0, 0.03);
  for (const d of [-1, 1]) b.cyl("#2a1a22", [0.12, 0.04, 0], [0.19, 0.12, d * 0.03], 0.005, 0.005, { seg: 3 });
  const body = weld(b.l), mk = (geo) => { const g = new T.Group(); g.add(new T.Mesh(geo, mat), new T.Mesh(geo, ink)); return g; };
  const flies = [];
  (LAMPX.butterflies || []).forEach((lx, i) => {
    const X = lx / 100;
    for (const [dx, dy, dz, ry, j] of [[0.02, 2.44, 0.02, 0.35, 0], [-0.22, 1.62, 0.06, -0.5, 1]]) {
      const c = (i * 2 + j) % COLS.length, w0 = mk(wings[c]), w1 = mk(wings[c]), g = new T.Group();
      g.add(mk(body), w0, w1); g.position.set(X + dx, dy, -3.55 + dz); g.rotation.y = ry; g.scale.setScalar(1.6);
      g.userData = { X: X + dx, w0, w1, ph: hash(i * 7 + j * 3) * 6, sp: 0.5 + hash(i + j * 11) * 0.5 };
      group.add(g); flies.push(g);
    }
  });
  return (f, cx, LEN) => {
    for (const g of flies) { const u = g.userData, a = 0.1 + 1.15 * Math.pow(Math.max(0, Math.sin(f.t * u.sp + u.ph)), 4); g.position.x = nearest(cx, LEN, u.X); u.w0.rotation.x = a; u.w1.rotation.x = -a; }
  };
}

/* --------------------------------------------------------------------- 40: the doll hospital, the helpers */
const SKIN = "#f6dcc8", HAIR = ["#6a3a1e", "#e8c060", "#2a1a14", "#b8582a", "#8a5a2a"], COVER = ["#f2a0b4", "#9ac0f0", "#f4d86a", "#b0e0b0", "#d8b0f0"];
// a little white iron bed, a coloured coverlet, a mended doll asleep with her head on the pillow
function dollBed(s, q, x, y, z) {
  const W = 0.72, D = 0.34, C = COVER[Math.floor(q() * 5)];
  for (const [dx, h] of [[-W / 2, 0.36], [W / 2, 0.24]]) { for (const dz of [-D / 2 + 0.02, D / 2 - 0.02]) s.box("#f4f2f0", x + dx, y + h / 2, z + dz, 0.03, h, 0.03); s.box("#f4f2f0", x + dx, y + h, z, 0.035, 0.035, D); s.box("#f4f2f0", x + dx, y + h * 0.6, z, 0.02, 0.02, D - 0.04); }
  s.box("#ffffff", x, y + 0.12, z, W - 0.04, 0.07, D - 0.04);
  s.box(C, x + 0.07, y + 0.17, z + 0.01, W - 0.16, 0.06, D - 0.02); s.box(mix(C, "#ffffff", 0.5), x + 0.07, y + 0.2, z + 0.01, 0.05, 0.02, D);
  s.box("#ffffff", x - W / 2 + 0.11, y + 0.19, z, 0.14, 0.06, D - 0.1);
  orb(s, SKIN, x - W / 2 + 0.15, y + 0.28, z + 0.02, 0.09);
  crown(s, HAIR[Math.floor(q() * 5)], x - W / 2 + 0.12, y + 0.32, z + 0.0, [0.095, 0.07, 0.095]);
  if (q() < 0.4) s.box("#ffffff", x - W / 2 + 0.15, y + 0.31, z + 0.02, 0.19, 0.03, 0.19);       // a bandage
}
// a doll sitting on a shelf, waiting her turn: a dress, her legs over the edge, a sling or a patch on some
function sitter(s, q, x, y, z) {
  const k = 0.85 + q() * 0.35, dress = ["#c8415a", "#3a6fc8", "#f2a0b4", "#6aa86a", "#e0a83a", "#8a4ac0"][Math.floor(q() * 6)];
  s.cyl(dress, [x, y, z], [x, y + 0.22 * k, z], 0.11 * k, 0.05 * k, { seg: 8 });
  orb(s, SKIN, x, y + 0.3 * k, z, 0.075 * k);
  crown(s, HAIR[Math.floor(q() * 5)], x, y + 0.34 * k, z - 0.012, [0.08 * k, 0.055 * k, 0.075 * k]);
  for (const d of [-1, 1]) { s.box(SKIN, x + d * 0.075 * k, y + 0.14 * k, z + 0.02, 0.03 * k, 0.13 * k, 0.03 * k, { r: [0, 0, d * 0.3] }); s.box(SKIN, x + d * 0.035 * k, y - 0.04, z + 0.1, 0.035, 0.1, 0.035); }
  const w = q();
  if (w < 0.25) s.box("#ffffff", x + 0.06 * k, y + 0.13 * k, z + 0.06, 0.06, 0.16 * k, 0.03, { r: [0, 0, 0.6] });        // a sling
  else if (w < 0.45) s.box("#ffffff", x, y + 0.33 * k, z + 0.04, 0.16 * k, 0.025, 0.12 * k);                         // a bandage
}

/* ------------------------------------------------------------------ 43: the station pavilions, the helpers */
// a gold sunflower on the white marble: a round middle, petals round it
const sunflower = (s, x, y, z, r) => { s.cyl(GOLD, [x, y, z], [x, y, z + 0.02], r * 0.4, r * 0.4, { seg: 10 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; s.box("#ffd860", x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, z + 0.01, r * 0.5, r * 0.18, 0.015, { r: [0, 0, a] }); } };
// a little station house of white marble in a frame of green iron, a curved copper roof, gold on it everywhere
function pavilion(g, q) {
  const GR = "#2f6a4a", W = 2.8, D = 2.2, H = 2.7, F = D / 2;
  g.box("#8a8e9a", 0, 0.1, 0, W + 0.3, 0.2, D + 0.3);
  g.box(MARBLE, 0, 0.2 + H / 2, 0, W, H, D);
  for (const dx of [-W / 2, -0.66, 0.66, W / 2]) { g.box(GR, dx, 0.2 + H / 2, F + 0.03, 0.14, H, 0.08); for (let y = 0.5; y < H; y += 0.5) orb(g, GOLD, dx, y, F + 0.08, 0.03); }
  g.box(GR, 0, 0.26 + H, F + 0.05, W + 0.12, 0.16, 0.12); g.box(GR, 0, 0.36, F + 0.03, W, 0.1, 0.06);
  for (const dx of [-1.04, 1.04]) { sunflower(g, dx, 2.0, F + 0.02, 0.26); for (const y of [0.9, 1.4]) g.box(GOLD, dx, y, F + 0.02, 0.5, 0.035, 0.02); g.box("#e4e0d4", dx, 2.0, F + 0.005, 0.62, 0.62, 0.01); }
  // the doorway: lit inside, a fan of gold over it
  g.box(GR, 0, 1.06, F + 0.02, 1.2, 1.76, 0.04); g.box("#ffd890", 0, 1.0, F + 0.055, 0.92, 1.5, 0.02, { glow: true });
  for (const dx of [-0.23, 0.23]) g.box(GR, dx, 1.0, F + 0.075, 0.04, 1.5, 0.02); g.box(GR, 0, 1.4, F + 0.075, 0.92, 0.04, 0.02);
  g.add(new T.CircleGeometry(0.6, 16, 0, PI), GOLD, { p: [0, 1.94, F + 0.04] });
  for (let i = 1; i < 8; i++) g.box(GR, Math.cos((i / 8) * PI) * 0.3, 1.94 + Math.sin((i / 8) * PI) * 0.3, F + 0.05, 0.6, 0.03, 0.01, { r: [0, 0, (i / 8) * PI] });
  // the roof: a shallow vault of green copper, its gable edged in gold, a gold crest; snow lying on it
  const R = 3.0, th = Math.asin((W / 2 + 0.15) / R), yc = 0.36 + H - R * Math.cos(th);
  g.add(new T.CylinderGeometry(R, R, D + 0.4, 18, 1, true, PI - th, 2 * th), "#4f8a7a", { p: [0, yc, 0], r: [PI / 2, 0, 0] });
  g.add(new T.CylinderGeometry(R + 0.05, R + 0.05, D + 0.3, 14, 1, true, PI - th * 0.82, 1.64 * th), "#eef4ff", { p: [0, yc, -0.02], r: [PI / 2, 0, 0] });
  const gab = new T.Shape(), hw = W / 2 + 0.1; gab.moveTo(-hw, 0); for (let i = 0; i <= 12; i++) { const x = -hw + (2 * hw * i) / 12; gab.lineTo(x, Math.sqrt(R * R - x * x) - R * Math.cos(Math.asin(hw / R))); } gab.closePath();
  g.add(new T.ExtrudeGeometry(gab, { depth: 0.1, bevelEnabled: false }), GR, { p: [0, 0.34 + H, F + 0.08] });
  g.add(new T.TorusGeometry(R + 0.02, 0.04, 4, 20, 2 * th), GOLD, { p: [0, yc, F + 0.2], r: [0, 0, PI / 2 - th] });
  for (const dx of [-0.36, 0, 0.36]) leaf(g, GOLD, dx, 0.6 + H + (dx ? 0.02 : 0.14), F + 0.2, dx ? 0.12 : 0.18, { r: [0, 0, PI / 2] });
  orb(g, GOLD, 0, 0.88 + H, F + 0.16, 0.06);
}

export const PLACES11 = {
  /* ------------------------------------------------------------- 39: the butterfly house */
  // the glasshouse in the palace garden: palms and bananas in the warm, the iron lamps the butterflies sleep on, and
  // outside the glass the garden in the snow, the flakes going by; snow on the roof's glass
  butterflies: {
    fog: "#1a3a34", ground: "#a8805e", sky: [[0, "#081420"], [0.5, "#102636"], [1, "#1c3a48"]], halo: "#ffe6b0", inside: true, dry: true, ledge: ["#7a5a46", "#8e6a52", "#c8bea0"],
    lamp: glassLamp,
    build(s, pl, q, { L }) {
      const Z = -7.6;
      // outside, beyond the glass: the garden under snow, its trees, a path lamp or two
      s.box("#c4cee6", L / 2, 0.005, -12.2, L, 0.02, 9);
      for (let x = 0.5; x < L; x += 2.0 + q() * 1.4) parkTree(s, q, x, -10.6 - q() * 4, 3.0 + q() * 1.6, ["#1e3a40", "#22424a"][Math.floor(q() * 2)], true);
      for (let x = 1.2; x < L; x += 3.8 + q()) crown(s, "#e4ecfa", x, 0.08, -8.7 - q() * 1.5, [0.8, 0.3, 0.5]);
      for (const x of [5.6, 18.8]) lampLite(s, x, -12.8, 1.4);
      // the glass wall: a low wall of brick, an iron post at every pane, two bars across, a beam along the top
      s.box("#7a5a4a", L / 2, 0.22, Z, L, 0.44, 0.3); s.box("#9a7a62", L / 2, 0.46, Z + 0.02, L, 0.06, 0.36);
      for (let x = 0; x < L - 0.05; x += 1.1) s.box(IRON, x, 2.25, Z, 0.08, 3.6, 0.12);
      for (const y of [1.6, 2.8]) s.box(IRON, L / 2, y, Z, L, 0.05, 0.08);
      s.box(IRON, L / 2, 4.06, Z, L, 0.16, 0.22);
      for (let x = 0.55; x < L; x += 1.1) { s.add(new T.TorusGeometry(0.22, 0.025, 4, 10, PI), "#4a7062", { p: [x, 4.0, Z + 0.03], r: [0, 0, PI] }); if (q() < 0.45) s.box("#dfe9f8", x + 0.2, 2.0 + q() * 1.4, Z + 0.05, 0.025, 0.42, 0.01, { r: [0, 0, 0.6] }); }
      // over the low roof the glass goes on up, the house's high middle, to its own vault
      for (let x = 0; x < L - 0.05; x += 1.1) s.box(IRON, x, 6.4, Z - 0.02, 0.07, 4.6, 0.1);
      for (const y of [5.4, 6.6, 7.8]) s.box(IRON, L / 2, y, Z - 0.02, L, 0.05, 0.08);
      s.box(IRON, L / 2, 8.7, Z - 0.02, L, 0.14, 0.2);
      for (let x = 0.55; x < L; x += 1.1) s.add(new T.TorusGeometry(0.22, 0.025, 4, 10, PI), "#4a7062", { p: [x, 8.64, Z + 0.01], r: [0, 0, PI] });
      const V = [[8.7, Z], [9.6, Z + 0.7], [10.2, Z + 1.9], [10.5, Z + 3.4]];
      for (let x = 0; x < L - 0.05; x += 2.2) s.tube(IRON, V.map(([y, z]) => [x, y, z]), 0.05, { seg: 10 });
      for (let i = 1; i < V.length; i++) { const [y0, z0] = V[i - 1], [y1, z1] = V[i], len = Math.hypot(y1 - y0, z1 - z0), ph = Math.atan2(-(y1 - y0), z1 - z0); s.box("#263e54", L / 2, (y0 + y1) / 2, (z0 + z1) / 2, L, 0.03, len, { r: [ph, 0, 0] }); s.box("#9aa8c4", L / 2, y0 + (y1 - y0) * 0.12 - Math.cos(ph) * 0.025, z0 + (z1 - z0) * 0.12 - Math.sin(ph) * 0.025, L, 0.012, len * 0.2, { r: [ph, 0, 0] }); }
      // the roof's glass curving over: iron ribs, dark panes, the snow lying on them pale through the glass
      const P = [[4.06, Z], [4.8, Z + 0.55], [5.4, Z + 1.5], [5.8, Z + 2.8]];
      for (let x = 0; x < L - 0.05; x += 2.2) s.tube(IRON, P.map(([y, z]) => [x, y, z]), 0.05, { seg: 10 });
      for (let i = 1; i < P.length; i++) {
        const [y0, z0] = P[i - 1], [y1, z1] = P[i], len = Math.hypot(y1 - y0, z1 - z0), ph = Math.atan2(-(y1 - y0), z1 - z0), n = [Math.cos(ph), Math.sin(ph)];
        s.box("#263e54", L / 2, (y0 + y1) / 2, (z0 + z1) / 2, L, 0.03, len, { r: [ph, 0, 0] });
        s.box(IRON, L / 2, y0, z0, L, 0.06, 0.08, { r: [ph, 0, 0] });
        // the snow slid down each pane and lying on the bar below it, pale through the glass
        const u = 0.12, sy = y0 + (y1 - y0) * u - n[0] * 0.025, sz = z0 + (z1 - z0) * u - n[1] * 0.025;
        s.box("#9aa8c4", L / 2, sy, sz, L, 0.012, len * 0.2, { r: [ph, 0, 0] });
        for (let x = 0.2; x < L; x += 0.4 + q() * 0.5) crown(s, ["#9aa8c4", "#aab6d0", "#8a98b6"][Math.floor(q() * 3)], x, sy + (y1 - y0) * 0.06, sz + (z1 - z0) * 0.06, [0.14 + q() * 0.2, 0.012, len * (0.06 + q() * 0.1)], { r: [ph, 0, 0] });
      }
      // under the glass: bananas, palms, ferns, flowers in the green, butterflies asleep on the leaves
      for (let x = 0.8; x < L; x += 2.2) {
        const k = Math.round(x / 2.2) % 3;
        if (k === 0) palmTree(s, q, x, -6.9, 4.2 + q() * 0.6); else if (k === 1) banana(s, q, x, -6.6, 2.8 + q() * 0.5); else fern(s, q, x, -6.4, 1.3);
        fern(s, q, x + 1.1, -7.1, 0.9);
        for (let j = 0; j < 3; j++) orb(s, ["#ff5a6a", "#ff9a3a", "#ff7ab8"][j], x + 0.6 + j * 0.2, 0.5 + q() * 0.6, -6.2 + q() * 0.3, 0.07);
        if (q() < 0.6) sleeper(s, x + 0.4, 1.6 + q() * 0.8, -6.2, ["#3a8aff", "#ff8a2a", "#ffd24a", "#ff6fae"][Math.floor(q() * 4)], q() - 0.5);
      }
      // a round pond by the first lamp, lilies on it; a bench of white iron by the other
      const PX = 8.6, PZ = -5.4;
      s.cyl("#9a8a78", [PX, 0, PZ], [PX, 0.24, PZ], 0.95, 1.0, { seg: 16 }); s.cyl("#2a6a6a", [PX, 0.24, PZ], [PX, 0.26, PZ], 0.82, 0.82, { seg: 16 });
      for (let i = 0; i < 5; i++) s.cyl("#3a8a4a", [PX - 0.5 + i * 0.25, 0.26, PZ - 0.3 + (i % 2) * 0.4], [PX - 0.5 + i * 0.25, 0.28, PZ - 0.3 + (i % 2) * 0.4], 0.14, 0.14, { seg: 8 });
      orb(s, "#ffb0d0", PX + 0.25, 0.32, PZ + 0.1, 0.06); orb(s, "#ffffff", PX - 0.25, 0.32, PZ - 0.2, 0.06);
      const BX = 16.6;
      s.box("#ece8e0", BX, 0.42, -5.3, 1.2, 0.05, 0.36); s.box("#ece8e0", BX, 0.7, -5.48, 1.2, 0.36, 0.04); for (const d of [-0.52, 0.52]) s.box(IRON, BX + d, 0.21, -5.3, 0.05, 0.42, 0.34);
      for (let k = 0; k < 26; k++) pl.box(["#3a7a42", "#5a8a3a", "#8a5a3a"][k % 3], q() * L, 0.006, -2.4 + q() * 5, 0.12, 0.006, 0.06, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      if (l.h === 1) {
        // a raised bed in a low wall of brick, ferns spilling over its front
        s.box(C[0], (a + b) / 2, y / 2 - 0.02, (zb + zf) / 2, b - a, y - 0.04, zd);
        for (let yy = 0.16; yy < y - 0.1; yy += 0.2) s.box(C[1], (a + b) / 2, yy, zf + 0.005, b - a, 0.03, 0.02);
        for (let x = a + 0.15; x < b; x += 0.34 + q() * 0.3) crown(s, ["#2f7a42", "#3a8a4a", "#2a6a3a"][Math.floor(q() * 3)], x, y - 0.14 - q() * 0.16, zf + 0.04, [0.17, 0.2, 0.07]);
        slab(a - 0.04, b + 0.04, y, C[2], 0.08);
      } else {
        // the iron gallery under the glass: green posts, a deck of planks, a rail curling along its back
        for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / Math.max(2, Math.round((b - a) / 1.1))) for (const z of [zb + 0.08, zf - 0.08]) s.cyl(IRON, [x, y0, z], [x, y, z], 0.035, 0.035, { seg: 6 });
        s.box(C[1], (a + b) / 2, y - 0.06, (zf + zb) / 2, b - a, 0.1, zd);
        for (let x = a + 0.1; x < b; x += 0.3) s.cyl(IRON, [x, y, zb + 0.06], [x, y + 0.38, zb + 0.06], 0.015, 0.015, { seg: 4 });
        s.box(IRON, (a + b) / 2, y + 0.4, zb + 0.06, b - a, 0.04, 0.05);
        slab(a - 0.04, b + 0.04, y, C[2], 0.06);
      }
    },
    // the snow outside, going by the glass (its panes: build, every 1.1, from the brick to the beam and on up to the
    // high vault), and the butterflies on the lamps
    live(group) { const panes = []; for (let x = 0.55; x < 26.4; x += 1.1) panes.push([x, 0.5, 3.98, 1.0], [x, 4.2, 8.6, 1.0]); return both(snowBeyond(group, panes, -7.8, 6), roosting(group)); },
  },

  /* ----------------------------------------------------------------- 40: the doll hospital */
  // a shop of little beds: dolls mended and asleep in a ward along the wall, more waiting on the shelves above, a
  // counter with the nurse's bell, and in a bigger cot a teddy with his head bandaged. The Governess comes here
  dollhospital: {
    fog: "#2a1c2a", ground: "#b08a6a", sky: [[0, "#160c16"], [0.5, "#221422"], [1, "#2e1c2e"]], halo: "#ffd8a0", inside: true, dry: true, hung: true, ledge: ["#ece4d8", "#f6f0e8", "#b8485a"],
    build(s, pl, q, { L }) {
      const Z = -6.6, W = "#f4efe6";
      // the walls: rose paper in stripes over a white wainscot, a rail along the top
      s.box("#d4a0aa", L / 2, 3.5, Z, L, 7.0, 0.3);
      for (let x = 0.2; x < L; x += 0.4) s.box("#e4b8bc", x, 4.0, Z + 0.16, 0.16, 5.4, 0.02);
      s.box(W, L / 2, 0.65, Z + 0.17, L, 1.3, 0.06); s.box("#c8bcb0", L / 2, 1.32, Z + 0.2, L, 0.06, 0.1); s.box(W, L / 2, 6.6, Z + 0.2, L, 0.24, 0.2);
      for (let x = 0.6; x < L; x += 1.2) s.box("#e8e0d4", x, 0.65, Z + 0.21, 0.9, 0.9, 0.02);
      // the ward: a long white shelf, little beds on it, a mended doll asleep in each
      s.box(W, L / 2, 2.48, Z + 0.45, L, 0.08, 0.7); s.box("#d8d0c4", L / 2, 2.4, Z + 0.78, L, 0.1, 0.04);
      for (let x = 1.1; x < L; x += 2.2) s.box("#d8d0c4", x, 2.22, Z + 0.3, 0.08, 0.4, 0.4, { r: [0.6, 0, 0] });
      for (let x = 0.5; x < L - 0.3; x += 0.94) dollBed(s, q, x, 2.52, Z + 0.45);
      // the shelves of the waiting: dolls sitting in a row, now and then a jar of glass eyes or a box of buttons
      for (const y of [3.5, 4.4]) {
        s.box(W, L / 2, y, Z + 0.32, L, 0.07, 0.48); s.box("#d8d0c4", L / 2, y - 0.06, Z + 0.55, L, 0.06, 0.03);
        for (let x = 0.35; x < L - 0.2; x += 0.5 + q() * 0.2) {
          const w = q();
          if (w < 0.72) sitter(s, q, x, y + 0.04, Z + 0.34);
          else if (w < 0.86) { s.cyl("#c8e0f0", [x, y + 0.04, Z + 0.32], [x, y + 0.3, Z + 0.32], 0.09, 0.09, { seg: 10 }); for (let i = 0; i < 4; i++) s.box(["#3a6fc8", "#6a4a2a", "#3a8a5a"][i % 3], x - 0.04 + (i % 2) * 0.08, y + 0.1 + Math.floor(i / 2) * 0.08, Z + 0.41, 0.035, 0.035, 0.02); s.cyl("#c8415a", [x, y + 0.3, Z + 0.32], [x, y + 0.34, Z + 0.32], 0.1, 0.1, { seg: 10 }); }
          else { s.box(["#f2a0b4", "#9ac0f0", "#f4d86a"][Math.floor(q() * 3)], x, y + 0.12, Z + 0.32, 0.3, 0.16, 0.24); for (let i = 0; i < 3; i++) s.box("#ffffff", x - 0.08 + i * 0.08, y + 0.21, Z + 0.32, 0.04, 0.02, 0.04); }
        }
      }
      // two round windows high up, the night in them (the street's lamps are out)
      for (const x of [6.6, 19.8]) { s.cyl(W, [x, 5.4, Z + 0.15], [x, 5.4, Z + 0.22], 0.5, 0.5, { seg: 16 }); s.cyl("#1a2450", [x, 5.4, Z + 0.22], [x, 5.4, Z + 0.24], 0.4, 0.4, { seg: 16 }); s.box(W, x, 5.4, Z + 0.25, 0.04, 0.8, 0.02); s.box(W, x, 5.4, Z + 0.25, 0.8, 0.04, 0.02); orb(s, "#fff2c0", x + 0.16, 5.56, Z + 0.25, 0.06, { glow: true }); }
      // the counter: dark wood, the nurse's bell of brass on it, the book of patients open, spectacles
      const CX = 9.8, CZ = -5.5;
      s.box("#8a5a3a", CX, 0.5, CZ, 2.2, 1.0, 0.7); s.box("#a8764a", CX, 1.04, CZ + 0.02, 2.36, 0.08, 0.8);
      for (const d of [-0.72, 0, 0.72]) { s.box("#7a4a2e", CX + d, 0.5, CZ + 0.36, 0.6, 0.7, 0.02); s.box(GOLD, CX + d, 0.62, CZ + 0.38, 0.1, 0.03, 0.02); }
      const BX = CX + 0.55, BZ = CZ + 0.12;
      s.cyl("#2a1a1a", [BX, 1.08, BZ], [BX, 1.13, BZ], 0.23, 0.23, { seg: 14 });
      s.lathe(GOLD, [[0.001, 0], [0.21, 0], [0.2, 0.06], [0.15, 0.16], [0.08, 0.21], [0.001, 0.22]], { p: [BX, 1.13, BZ], seg: 16 });
      s.cyl(GOLD, [BX, 1.34, BZ], [BX, 1.42, BZ], 0.025, 0.025, { seg: 6 }); orb(s, GOLD, BX, 1.44, BZ, 0.045);
      s.box("#f4ecd8", CX - 0.5, 1.1, CZ + 0.05, 0.36, 0.03, 0.26, { r: [0, 0.1, 0.06] }); s.box("#f4ecd8", CX - 0.16, 1.1, CZ + 0.05, 0.36, 0.03, 0.26, { r: [0, 0.1, -0.06] }); s.box("#8a1a2a", CX - 0.33, 1.08, CZ + 0.05, 0.74, 0.02, 0.28, { r: [0, 0.1, 0] });
      for (const d of [-0.06, 0.06]) s.add(new T.TorusGeometry(0.045, 0.008, 4, 10), "#c8b070", { p: [CX + 0.05 + d, 1.1, CZ + 0.24], r: [PI / 2, 0, 0] });
      s.cyl("#c8e0f0", [CX - 0.85, 1.08, CZ - 0.1], [CX - 0.85, 1.36, CZ - 0.1], 0.1, 0.1, { seg: 10 }); for (let i = 0; i < 5; i++) orb(s, i % 2 ? "#3a6fc8" : "#6a4a2a", CX - 0.88 + (i % 3) * 0.04, 1.14 + Math.floor(i / 3) * 0.08, CZ - 0.01, 0.03);
      // over the counter, the doctor's chart of a doll, as a doctor's chart of a person would be
      const CY = 1.82, HX0 = CX - 0.75;
      s.box("#8a5a3a", HX0, CY, Z + 0.25, 0.62, 0.78, 0.04); s.box("#f4ecd8", HX0, CY, Z + 0.28, 0.5, 0.66, 0.02);
      for (const [dx, dy, w, h] of [[0, 0.19, 0.11, 0.11], [0, 0.02, 0.14, 0.2], [-0.1, 0.03, 0.04, 0.18], [0.1, 0.03, 0.04, 0.18], [-0.04, -0.2, 0.04, 0.2], [0.04, -0.2, 0.04, 0.2]]) s.box("#c8415a", HX0 + dx, CY + dy, Z + 0.3, w, h, 0.01);
      // the big cot by the other lamp, a teddy in it with his head bandaged and a thermometer in his mouth
      const TX = 17.4, TZ = -5.6;
      for (const [dx, h] of [[-0.75, 1.0], [0.75, 0.7]]) { for (const dz of [-0.4, 0.4]) s.box("#f4f2f0", TX + dx, h / 2, TZ + dz, 0.05, h, 0.05); s.box("#f4f2f0", TX + dx, h, TZ, 0.06, 0.06, 0.86); for (let yy = 0.5; yy < h; yy += 0.2) s.box("#f4f2f0", TX + dx, yy, TZ, 0.03, 0.03, 0.8); }
      s.box("#ffffff", TX, 0.5, TZ, 1.46, 0.14, 0.78); s.box("#9ac0f0", TX + 0.2, 0.62, TZ + 0.02, 1.06, 0.12, 0.82); s.box("#ffffff", TX + 0.2, 0.69, TZ + 0.02, 0.14, 0.04, 0.84);
      s.box("#ffffff", TX - 0.5, 0.66, TZ, 0.36, 0.14, 0.6);
      const HX = TX - 0.44, HY = 0.92;
      orb(s, "#a86a3a", HX, HY, TZ + 0.05, 0.24); for (const d of [-1, 1]) orb(s, "#a86a3a", HX + d * 0.17, HY + 0.18, TZ + 0.02, 0.08);
      orb(s, "#d8a878", HX + 0.04, HY - 0.06, TZ + 0.24, [0.1, 0.08, 0.06]); orb(s, "#2a1a14", HX + 0.06, HY - 0.02, TZ + 0.3, 0.03);
      for (const d of [-0.08, 0.1]) orb(s, "#1a1014", HX + d, HY + 0.06, TZ + 0.24, 0.025);
      s.cyl("#ffffff", [HX, HY + 0.1, TZ + 0.04], [HX, HY + 0.2, TZ + 0.04], 0.24, 0.23, { seg: 12 });
      s.cyl("#e8f0ff", [HX + 0.08, HY - 0.1, TZ + 0.3], [HX + 0.3, HY - 0.04, TZ + 0.36], 0.012, 0.012, { seg: 4 }); orb(s, "#c8415a", HX + 0.08, HY - 0.1, TZ + 0.3, 0.018);
      orb(s, "#a86a3a", HX + 0.3, 0.74, TZ + 0.28, [0.09, 0.07, 0.07]); s.box("#ffffff", HX + 0.3, 0.76, TZ + 0.3, 0.12, 0.1, 0.1);
      // a little nurse's cap on the hook, and a basket of mending under it
      s.box("#ffffff", 15.4, 1.9, Z + 0.3, 0.3, 0.14, 0.04); s.box("#c8415a", 15.4, 1.9, Z + 0.33, 0.07, 0.07, 0.01);
      for (let k = 0; k < 30; k++) pl.box(["#c8415a", "#ffffff", "#3a6fc8", "#f4d86a"][k % 4], q() * L, 0.012, -2.6 + q() * 5.6, 0.04, 0.008, 0.04, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      if (l.h === 1) {
        // a long white cabinet of little drawers, brass pulls, a rose top
        s.box(C[0], (a + b) / 2, y / 2 - 0.03, (zb + zf) / 2, b - a, y - 0.06, zd);
        for (let x = a + 0.22; x < b - 0.1; x += 0.42) for (const yy of [0.26, 0.62]) { s.box(C[1], x, yy, zf + 0.01, 0.36, 0.3, 0.02); s.box(GOLD, x, yy, zf + 0.025, 0.09, 0.03, 0.02); }
        s.box("#d8d0c4", (a + b) / 2, 0.04, (zb + zf) / 2, b - a + 0.04, 0.08, zd + 0.04);
        slab(a - 0.04, b + 0.04, y, C[2], 0.06);
      } else {
        // a shelf on white posts, rolls of bandage and boxes of buttons under it
        s.box(C[0], (a + b) / 2, (y0 + y) / 2, zb + 0.05, b - a, y - y0, 0.06);
        for (const x of [a + 0.06, (a + b) / 2, b - 0.06]) s.box(C[1], x, (y0 + y) / 2, (zb + zf) / 2, 0.08, y - y0, zd);
        for (let x = a + 0.3; x < b - 0.2; x += 0.42) { if (q() < 0.5) s.cyl("#ffffff", [x, y0 + 0.02, zb + 0.3], [x, y0 + 0.22, zb + 0.3], 0.09, 0.09, { seg: 10 }); else s.box(["#c8415a", "#9ac0f0", "#f4d86a"][Math.floor(q() * 3)], x, y0 + 0.1, zb + 0.3, 0.26, 0.18, 0.22); }
        slab(a - 0.04, b + 0.04, y, C[2], 0.06);
      }
    },
  },

  /* ------------------------------------------------------------- 41: the treble clef bed */
  // in the palace garden, a bank of lawn with a treble clef planted on it in red flowers, and behind it Mozart in white
  // marble on his pedestal, a hand held out; the tall trees round, the rain on it all
  trebleclef: {
    fog: "#1a2844", ground: "#6a7068", sky: [[0, "#050a1e"], [0.45, "#101c40"], [0.8, "#243862"], [1, "#4a5a80"]], halo: "#ffe0a8", ledge: ["#5a6458", "#6c7868", "#d8d4c6"], bare: true, city: false,
    build(s, pl, q, { L }) {
      const CX = 10.1, M = "#ffffff", M2 = "#e6e2d8";
      // the garden's tall trees behind
      for (let x = 0.3; x < L; x += 1.8 + q() * 1.2) { if (Math.abs(x - CX) < 1.6) continue; parkTree(s, q, x, -12.6 - q() * 4, 4.4 + q() * 2.2, ["#1c3c34", "#22463c", "#183430"][Math.floor(q() * 3)]); }
      // the lawn: a bank of grass rising to the statue's terrace, a low hedge along its sides, white flowers at its foot
      const TH = 0.46, D = 3.3, Z0 = -6.0, top = D * Math.sin(TH), back = Z0 - D * Math.cos(TH);
      s.box("#2f6a3e", CX, top / 2 - 0.02, (Z0 + back) / 2, 5.4, 0.05, D, { r: [TH, 0, 0] });
      s.box("#2a5a38", CX, top / 2, back - 1.0, 6.4, top, 2.0);
      for (const d of [-1, 1]) s.box("#1f4a30", CX + d * 2.75, top / 2, (Z0 + back) / 2, 0.24, top + 0.2, D * Math.cos(TH) + 0.2);
      for (let x = CX - 2.5; x < CX + 2.6; x += 0.2) orb(s, "#f4f2ea", x, 0.06, Z0 - 0.1, 0.05);
      // the clef: red flowers in a line down its stem, round its loop and its curl, a bud at its tail
      const C = [[-0.1, 0.03], [-0.05, -0.02], [0.03, -0.03], [0.07, 0.03], [0.06, 0.25], [0.03, 0.55], [0.0, 0.8], [0.04, 0.95], [0.12, 0.99], [0.14, 0.9], [0.06, 0.78], [-0.08, 0.64], [-0.18, 0.5], [-0.2, 0.36], [-0.12, 0.24], [0.02, 0.2], [0.16, 0.26], [0.2, 0.36], [0.14, 0.46], [0.02, 0.48], [-0.06, 0.4], [-0.02, 0.33], [0.04, 0.34]];
      const S = 3.0, curve = new T.CatmullRomCurve3(C.map(([u, v]) => new T.Vector3(u, v, 0))), n = 150, nY = Math.cos(TH), nZ = Math.sin(TH);
      const at = (u, v, h = 0.04) => { const d = 0.22 + v * S; return [CX + u * S, d * Math.sin(TH) + nY * h, Z0 - d * Math.cos(TH) + nZ * h]; };
      for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n), [x, y, z] = at(p.x, p.y); crown(s, ["#d8283a", "#c41a30", "#e84050"][i % 3], x, y, z, [0.1, 0.07, 0.1], { r: [TH, 0, 0] }); }
      { const [x, y, z] = at(-0.11, 0.05, 0.06); crown(s, "#e02838", x, y, z, [0.18, 0.12, 0.18]); }
      // the terrace and Mozart on his pedestal: two steps, the block with a lyre on its front, putti at its feet
      put(s, (g) => {
        g.box(M2, 0, 0.08, 0, 2.0, 0.16, 1.6); g.box(M2, 0, 0.24, 0, 1.7, 0.16, 1.34);
        g.box(M, 0, 0.82, 0, 1.24, 1.0, 1.0); g.box(M2, 0, 0.82, 0.51, 0.9, 0.7, 0.02);
        g.add(new T.TorusGeometry(0.16, 0.03, 4, 12, PI), GOLD, { p: [0, 0.82, 0.53], r: [0, 0, PI] }); for (const d of [-0.16, 0.16]) g.box(GOLD, d, 0.92, 0.53, 0.04, 0.24, 0.02); g.box(GOLD, 0, 1.03, 0.53, 0.36, 0.03, 0.02); for (const d of [-0.05, 0, 0.05]) g.box(GOLD, d, 0.88, 0.53, 0.01, 0.24, 0.01);
        g.box(M, 0, 1.38, 0, 1.44, 0.12, 1.2); g.box(M2, 0, 1.5, 0, 1.0, 0.14, 0.86);
        for (const d of [-1, 1]) { orb(g, M, d * 0.78, 0.48, 0.55, [0.12, 0.15, 0.11]); orb(g, M, d * 0.78, 0.7, 0.56, 0.09); crown(g, M2, d * 0.78, 0.75, 0.54, [0.09, 0.05, 0.09]); g.box(M, d * 0.78 - d * 0.1, 0.62, 0.62, 0.04, 0.14, 0.04, { r: [0, 0, d * 0.8] }); }
        // Mozart: buckled shoes, stockings, the long coat, a lace jabot, the wig and its bow, his right hand held out
        const Y = 1.57;
        for (const [d, f] of [[-0.11, 0.08], [0.11, -0.02]]) { g.cyl(M, [d, Y, f], [d * 0.85, Y + 0.7, 0], 0.065, 0.08, { seg: 8 }); g.box(M2, d, Y + 0.04, f + 0.06, 0.1, 0.06, 0.18); }
        g.lathe(M, [[0.001, 0], [0.32, 0], [0.27, 0.34], [0.21, 0.6], [0.001, 0.62]], { p: [0, Y + 0.48, 0], seg: 12 });
        g.lathe(M, [[0.001, 0], [0.21, 0], [0.23, 0.26], [0.2, 0.5], [0.09, 0.6], [0.001, 0.62]], { p: [0, Y + 1.04, 0], seg: 12 });
        crown(g, "#f8f6f0", 0, Y + 1.48, 0.17, [0.08, 0.1, 0.05]);
        orb(g, M, 0, Y + 1.76, 0.02, [0.13, 0.15, 0.13]);
        crown(g, M2, 0, Y + 1.82, -0.03, [0.15, 0.12, 0.14]); for (const d of [-1, 1]) orb(g, M2, d * 0.13, Y + 1.72, -0.02, [0.04, 0.06, 0.05]); orb(g, M2, 0, Y + 1.7, -0.15, 0.05);
        g.cyl(M, [0.2, Y + 1.5, 0], [0.4, Y + 1.38, 0.24], 0.06, 0.05, { seg: 6 }); g.cyl(M, [0.4, Y + 1.38, 0.24], [0.5, Y + 1.5, 0.4], 0.05, 0.045, { seg: 6 }); orb(g, M, 0.52, Y + 1.53, 0.42, 0.045);
        g.cyl(M, [-0.2, Y + 1.5, 0], [-0.3, Y + 1.1, 0.06], 0.06, 0.05, { seg: 6 }); g.cyl(M2, [-0.34, Y + 1.0, 0.0], [-0.34, Y + 1.0, 0.2], 0.08, 0.08, { seg: 8 });
      }, CX, top, back - 0.75, 0.95);
      // benches of green slats, a lamp by the path, the rain gathering on the gravel
      for (const x of [16.2, 24.8]) { s.box("#3f6a4a", x, 0.38, -5.6, 1.1, 0.06, 0.34); s.box("#3f6a4a", x, 0.62, -5.76, 1.1, 0.28, 0.05); for (const d of [-0.45, 0.45]) s.box("#2c3048", x + d, 0.19, -5.6, 0.06, 0.38, 0.3); }
      for (let x = 0.6; x < L; x += 0.6) if (Math.abs(x - CX) > 2.9) s.add(new T.TorusGeometry(0.28, 0.02, 4, 8, PI), "#2c3048", { p: [x, 0, -6.2] });
      for (let k = 0; k < 12; k++) pl.box("#3c4a86", 0.5 + q() * (L - 1), 0.006, -2.4 + q() * 4.8, 0.6 + q() * 0.6, 0.006, 0.22 + q() * 0.14);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the garden's terraces: a clipped hedge for a wall, stone along the top, a ball of box at either end
      s.box(C[0], (a + b) / 2, (y0 + y) / 2 - 0.04, (zb + zf) / 2 - 0.06, b - a, y - y0 - 0.08, zd - 0.12);
      for (let x = a + 0.15; x < b; x += 0.3 + q() * 0.3) crown(s, ["#2a5a38", "#346a42", "#2f6a3e"][Math.floor(q() * 3)], x, y0 + 0.2 + q() * (y - y0 - 0.4), zf - 0.04, [0.14, 0.16, 0.05]);
      slab(a - 0.04, b + 0.04, y, C[2], 0.1);
      if (l.h === 1) for (const x of [a + 0.25, b - 0.25]) crown(s, "#2f6a3e", x, y + 0.2, zb + 0.24, 0.18);
    },
  },

  /* ---------------------------------------------------------------- 42: the golden cabbage */
  // the Secession, the artists' own hall: a white block, four squat pylons, between them a dome of gilded laurel
  // leaves, owls on its walls, two turtles carrying the laurels' tubs at its door; the fog round it all
  cabbage: {
    fog: "#2a3050", ground: "#a4a2a0", sky: [[0, "#0a0e26"], [0.45, "#1a2050"], [0.8, "#3a4078"], [1, "#6a6a94"]], halo: "#ffe4a0", ledge: ["#ecebe4", "#f6f5ee", "#2a2a30"], bare: true,
    build(s, pl, q, { L, house }) {
      const X = 9.2, Z = -8.6, W = "#f2f0e8", W2 = "#dedad0";
      // the street behind: tall houses in the fog, a few windows lit
      for (let x = 0.2; x < L; x += 2.6 + q() * 0.8) if (Math.abs(x + 1.2 - X) > 4.2) house(s, q, x + 1.2, -13.4 - q(), 2.4, 3.6 + q() * 1.2, 1.6, mix(["#7a6a8a", "#6a7a8a", "#8a7a6a"][Math.floor(q() * 3)], "#10122e", 0.45), { lit: 0.3, plain: true, roof: "#2a2448" });
      put(s, (g) => {
        // the side halls: plain white, a band of gold squares under the eaves, small dark windows
        for (const d of [-1, 1]) {
          g.box(W, d * 3.2, 1.6, -0.5, 3.2, 3.2, 2.6); g.box(W2, d * 3.2, 3.26, -0.5, 3.3, 0.12, 2.7);
          for (let i = 0; i < 9; i++) g.box(i % 2 ? GOLD : "#2a2a30", d * 3.2 - 1.4 + i * 0.35, 2.9, 0.82, 0.16, 0.16, 0.02);
          for (const dx of [-0.8, 0.8]) { g.box("#2a2a40", d * 3.2 + dx, 1.7, 0.81, 0.36, 0.7, 0.02); g.box(W2, d * 3.2 + dx, 1.33, 0.83, 0.5, 0.06, 0.06); }
          // an owl on the corner, keeping watch
          const ox = d * 4.4;
          orb(g, W2, ox, 2.2, 0.86, [0.2, 0.26, 0.1]); for (const e of [-0.08, 0.08]) { orb(g, GOLD, ox + e, 2.32, 0.94, 0.05); g.add(new T.ConeGeometry(0.05, 0.12, 4), W2, { p: [ox + e * 1.6, 2.5, 0.88] }); }
        }
        // the entrance block, a little forward, the four pylons at its corners, laurel trees climbing their fronts
        g.box(W, 0, 2.0, 0.2, 3.2, 4.0, 2.6); g.box(W2, 0, 4.06, 0.2, 3.3, 0.12, 2.7);
        for (const dx of [-1.45, 1.45]) for (const dz of [1.3, -0.9]) { g.box(W, dx, 2.7, dz + 0.2, 0.64, 5.4, 0.64); g.box(W2, dx, 5.46, dz + 0.2, 0.76, 0.12, 0.76); g.box(W, dx, 5.6, dz + 0.2, 0.56, 0.18, 0.56); }
        for (const dx of [-1.45, 1.45]) { g.box("#6a5a3a", dx, 3.6, 1.83, 0.04, 2.6, 0.02); for (let y = 2.6; y < 5.1; y += 0.14) leaf(g, Math.round(y * 7) % 3 ? GOLD : "#ffd860", dx + (Math.round(y * 7) % 2 ? 0.1 : -0.1), y, 1.84, 0.12, { r: [0, 0, Math.round(y * 7) % 2 ? 0.5 : -0.5] }); }
        // the door: steps, lit within, a band of gold letters over it, three gold masks over that
        for (let i = 0; i < 3; i++) g.box(W2, 0, 0.06 + i * 0.12, 1.75 + (2 - i) * 0.18, 1.8 - i * 0.12, 0.12, 0.4);
        g.box("#2a2028", 0, 1.2, 1.51, 1.2, 2.3, 0.04); g.box("#ffcf86", 0, 1.12, 1.53, 0.9, 2.0, 0.02, { glow: true }); g.box("#3a3040", 0, 1.12, 1.55, 0.04, 2.0, 0.02);
        g.box(GOLD, 0, 2.7, 1.52, 2.2, 0.26, 0.02); for (let i = 0; i < 14; i++) g.box("#2a2a30", -0.9 + i * 0.14, 2.7, 1.54, 0.08, 0.14, 0.01);
        for (const dx of [-0.6, 0, 0.6]) { orb(g, GOLD, dx, 3.3, 1.52, [0.16, 0.18, 0.06]); for (const e of [-0.05, 0.05]) orb(g, "#2a2a30", dx + e, 3.34, 1.57, 0.025); for (let i = 0; i < 5; i++) g.box(GOLD, dx + (i - 2) * 0.07, 3.48, 1.52, 0.03, 0.14, 0.02, { r: [0, 0, (i - 2) * 0.4] }); }
        // the dome: a dark ball inside, and on it a thousand-odd laurel leaves in gold and the berries among them
        const DY = 4.9, DZ = 0.2, R = 1.7;
        orb(g, "#c08a2c", 0, DY, DZ, R * 0.86);
        const N = 760, ga = PI * (3 - Math.sqrt(5));
        for (let i = 0; i < N; i++) {
          const yy = 1 - (2 * (i + 0.5)) / N; if (yy < -0.45) continue;
          const lat = Math.asin(yy), lon = i * ga, c = Math.cos(lat), x = Math.sin(lon) * c, z = Math.cos(lon) * c;
          leaf(g, ["#f2bd3f", "#ffcf4a", "#ffe07a", "#e8ac30"][i % 4], x * R, DY + yy * R, DZ + z * R, 0.24 + hash(i) * 0.08, { r: [-lat, lon, hash(i + 7) * PI, "YXZ"], glow: i % 2 === 0 && z > -0.2 });
          if (i % 9 === 0) rock(g, "#ffe08a", x * (R + 0.05), DY + yy * (R + 0.05), DZ + z * (R + 0.05), 0.045);
        }
        // the turtles at the door, carrying the tubs of the laurels on their backs
        for (const d of [-1, 1]) {
          const tx = d * 1.25, tz = 2.3;
          rock(g, "#3a5a4a", tx, 0.16, tz, [0.42, 0.2, 0.34]); orb(g, "#4a6a5a", tx + d * 0.36, 0.14, tz + 0.18, 0.09); for (const e of [-0.22, 0.22]) for (const f of [-0.18, 0.18]) orb(g, "#4a6a5a", tx + e, 0.06, tz + f, 0.06);
          g.lathe("#4a5a52", [[0.001, 0], [0.16, 0], [0.24, 0.16], [0.3, 0.36], [0.26, 0.42], [0.001, 0.42]], { p: [tx, 0.3, tz], seg: 10 });
          crown(g, "#2a4a34", tx, 1.0, tz, [0.32, 0.3, 0.3]); crown(g, "#345a3e", tx + 0.1, 1.2, tz + 0.05, [0.22, 0.22, 0.2]);
        }
      }, X, 0, Z, 0.72);
      // plane trees and a lamp or two along the street, a bench
      for (const x of [2.6, 16.4, 22.6]) parkTree(s, q, x, -8.6 - q(), 4.0 + q() * 0.6, "#2a4a42");
      for (const x of [4.6, 14.0, 19.8]) lampLite(s, x, -7.4, 1.8);
      for (let k = 0; k < 20; k++) pl.box("#8a8a8e", q() * L, 0.006, -2.4 + q() * 5, 0.2, 0.006, 0.08, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // white blocks in the artists' way: plain, a line of little squares in gold and black along the front
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2, b - a, y - y0 - 0.02, zd);
      for (let x = a + 0.12; x < b - 0.06; x += 0.18) s.box(Math.round((x - a) / 0.18) % 3 ? GOLD : "#2a2a30", x, y - 0.18, zf + 0.01, 0.1, 0.1, 0.02);
      s.box("#2a2a30", (a + b) / 2, y0 + 0.08, zf + 0.01, b - a, 0.04, 0.02);
      slab(a - 0.04, b + 0.04, y, C[1], 0.08);
      s.box(C[2], (a + b) / 2, y - 0.02, zf + 0.03, b - a + 0.08, 0.03, 0.03);
    },
    // the dome's leaves glint in the fog, now one and now another
    live(group) {
      const m = new Solid();
      orb(m, "#fff6d0", 0, 0, 0, 0.05, { glow: true }); for (let i = 0; i < 4; i++) m.box("#fff6d0", 0, 0, 0, 0.36, 0.02, 0.02, { r: [0, 0, (i * PI) / 4], glow: true });
      const geo = weld(m.glow), mat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), gs = [];
      for (let i = 0; i < 7; i++) { const g = new T.Mesh(geo, mat); g.userData.i = i; group.add(g); gs.push(g); }
      return (f, cx, LEN) => { gs.forEach((g, i) => { const u = (f.t * 0.6 + hash(i + 3) * 7) % 3, k = u < 0.4 ? Math.sin((u / 0.4) * PI) : 0; g.visible = k > 0.01; g.scale.setScalar(k * 0.8 + 0.01); g.position.set(nearest(cx, LEN, 9.2) + (hash(i * 5) - 0.5) * 1.8, 4.9 * 0.72 + (hash(i * 9) - 0.3) * 1.1, -8.6 + 1.5); }); };
    },
  },

  /* -------------------------------------------------------------- 43: the station pavilions */
  // two little station houses of the city railway, white marble in green iron, gold sunflowers on them, their roofs
  // curved; behind them, over a parapet, the trains go by below the square; snow on everything
  pavilions: {
    fog: "#2c3a6c", ground: "#b8bed4", sky: [[0, "#080e2e"], [0.45, "#18265c"], [0.8, "#3a4e92"], [1, "#7486ba"]], halo: "#ffe2a0", ledge: ["#8a8e9a", "#a0a4b0", "#e8e6de"], bare: true,
    build(s, pl, q, { L, house }) {
      // the square's far side: houses with lit windows, trees in snow
      for (let x = 0.3; x < L; x += 2.8 + q()) house(s, q, x + 1.3, -15.2 - q(), 2.6, 3.8 + q() * 1.4, 1.6, mix(["#6a5a7a", "#5a6a8a", "#7a6a5a"][Math.floor(q() * 3)], "#10122e", 0.4), { lit: 0.35, plain: true, roof: "#3a3a60" });
      for (let x = 1.0; x < L; x += 2.6 + q() * 1.2) parkTree(s, q, x, -12.8 - q() * 1.2, 3.0 + q() * 1.2, "#2a4a50", true);
      // the railway's cutting: a parapet of stone with a green rail, the lines beyond it
      s.box("#7a7e8c", L / 2, 0.5, -10.4, L, 1.0, 0.4); s.box("#9a9eaa", L / 2, 1.04, -10.4, L, 0.08, 0.5); s.box("#eef4ff", L / 2, 1.1, -10.4, L, 0.05, 0.46);
      for (let x = 0.2; x < L; x += 0.4) s.cyl("#2f6a4a", [x, 1.08, -10.36], [x, 1.5, -10.36], 0.018, 0.018, { seg: 4 }); s.box("#2f6a4a", L / 2, 1.52, -10.36, L, 0.04, 0.04);
      for (let x = 1.6; x < L; x += 3.2) orb(s, GOLD, x, 1.55, -10.36, 0.04);
      track(s, 0, L, 0.02, -11.5, "#9aa0c0");
      // the two pavilions, facing the square
      for (const X of [9.3, 17.1]) put(s, (g) => pavilion(g, q), X, 0, -7.2, 1.0);
      // a lamp of the square between them, iron and gold
      for (const x of [13.2]) { s.cyl("#2f6a4a", [x, 0, -7.0], [x, 2.6, -7.0], 0.06, 0.05, { seg: 8 }); for (const d of [-1, 1]) { s.tube("#2f6a4a", [[x, 2.4, -7.0], [x + d * 0.3, 2.62, -7.0], [x + d * 0.42, 2.5, -7.0]], 0.025, { seg: 8 }); orb(s, "#fff0b8", x + d * 0.42, 2.36, -7.0, 0.12, { glow: true }); } orb(s, GOLD, x, 2.7, -7.0, 0.06); }
      for (let k = 0; k < 22; k++) pl.box("#9aa6c8", q() * L, 0.007, -2.4 + q() * 5, 0.09, 0.006, 0.16, { r: [0, q() * 0.6, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // granite platforms with a green iron rail along the back, gold dots on its posts
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2, b - a, y - y0 - 0.02, zd);
      for (let x = a + 0.3; x < b - 0.2; x += 0.6) s.box(C[1], x, (y0 + y) / 2, zf + 0.01, 0.5, (y - y0) * 0.6, 0.02);
      slab(a - 0.04, b + 0.04, y, C[2], 0.08);
      for (let x = a + 0.1; x < b; x += 0.5) { s.cyl("#2f6a4a", [x, y, zb + 0.06], [x, y + 0.42, zb + 0.06], 0.022, 0.022, { seg: 5 }); orb(s, GOLD, x, y + 0.44, zb + 0.06, 0.03); }
      s.box("#2f6a4a", (a + b) / 2, y + 0.4, zb + 0.06, b - a, 0.04, 0.05); s.box("#2f6a4a", (a + b) / 2, y + 0.2, zb + 0.06, b - a, 0.03, 0.04);
    },
    // a train of the city railway going by beyond the parapet, its windows lit
    live(group) {
      const m = new Solid(), GR = "#2f6a4a", CR = "#e8dcc0";
      for (let c = 0; c < 3; c++) {
        const x = c * 2.3;
        m.box(GR, x, 0.6, 0, 2.2, 0.8, 0.9); m.box(CR, x, 1.25, 0, 2.2, 0.5, 0.9); m.box("#3a3a48", x, 1.58, 0, 2.1, 0.14, 0.8);
        for (let i = 0; i < 4; i++) m.box("#ffd890", x - 0.75 + i * 0.5, 1.26, 0.46, 0.32, 0.28, 0.02, { glow: true });
        for (const d of [-0.7, 0.7]) m.cyl("#2a2a38", [x + d, 0.2, -0.46], [x + d, 0.2, 0.46], 0.16, 0.16, { seg: 8 });
      }
      m.box("#fff0b8", -1.12, 0.9, 0, 0.04, 0.16, 0.2, { glow: true });
      const g = toyGroup(m, "#9a9cc4");
      g.position.set(0, 0.3, -11.5); group.add(g);
      return (f, cx, LEN) => { keepTint(g, f); const W = 44, x = ((f.t * 1.4) % W) - W / 2; g.position.x = Math.round((cx - x) / W) * W + x; };
    },
  },

  /* --------------------------------------------------------------- 44: St. Charles's dome */
  // the great church across its pond: an oval dome of green copper on its drum, a temple front, and either side a
  // column carved with a band that winds to the top; the pond before it holding its lights
  stcharles: {
    fog: "#1c2450", ground: "#8e8c96", sky: [[0, "#050820"], [0.45, "#10184a"], [0.8, "#283a76"], [1, "#4e5a90"]], halo: "#ffe2a8", ledge: ["#a8a29a", "#bcb6ac", "#e0dcd2"], bare: true,
    build(s, pl, q, { L }) {
      const X = 8.9, B = "#e8e0cc", B2 = "#d4cab4";
      put(s, (g) => {
        g.box("#a8a29a", 0, 0.15, 1.6, 19, 0.3, 4.4);
        // the body and the side wings, the towers at the ends with an arch through each
        g.box(B, 0, 2.7, -0.8, 8.6, 5.4, 3.6); g.box(B2, 0, 5.46, -0.8, 8.8, 0.16, 3.8);
        for (const d of [-1, 1]) {
          g.box(B, d * 5.6, 1.9, -0.4, 3.4, 3.8, 2.4); g.box(B2, d * 5.6, 3.86, -0.4, 3.5, 0.14, 2.5);
          const tx = d * 7.9;
          g.box(B, tx, 3.0, 0.0, 2.4, 6.0, 2.6); g.box(B2, tx, 6.06, 0.0, 2.6, 0.16, 2.8);
          g.box("#1a1c34", tx, 1.2, 1.31, 1.1, 2.0, 0.04); g.add(new T.CircleGeometry(0.55, 12, 0, PI), "#1a1c34", { p: [tx, 2.2, 1.31] });
          for (const dx of [-0.6, 0.6]) pane(g, tx + dx, 4.4, 1.32, 0.34, 0.7, true);
          g.add(new T.CylinderGeometry(0.2, 1.3, 1.2, 4, 1), COPPER, { p: [tx, 6.74, 0], r: [0, PI / 4, 0] }); orb(g, GOLD, tx, 7.42, 0, 0.12);
        }
        // the temple front: six columns, the beam over them, the pediment
        for (const cx of [-3.0, -1.8, -0.6, 0.6, 1.8, 3.0]) { g.cyl(B, [cx, 0.3, 2.5], [cx, 4.1, 2.5], 0.24, 0.2, { seg: 10 }); g.box(B2, cx, 4.12, 2.5, 0.56, 0.12, 0.56); g.box(B2, cx, 0.38, 2.5, 0.56, 0.16, 0.56); }
        g.box(B, 0, 4.4, 1.6, 7.4, 0.44, 2.2);
        const ped = new T.Shape(); ped.moveTo(-3.8, 0); ped.lineTo(3.8, 0); ped.lineTo(0, 1.4); ped.closePath();
        g.add(new T.ExtrudeGeometry(ped, { depth: 2.0, bevelEnabled: false }), B2, { p: [0, 4.62, 0.6] });
        for (let i = 0; i < 5; i++) orb(g, B, -1.2 + i * 0.6, 5.0 + (i % 2 ? 0.1 : 0) - Math.abs(i - 2) * 0.12, 2.62, [0.14, 0.2, 0.06]);
        for (let i = 0; i < 3; i++) g.box("#ffd27a", -1.2 + i * 1.2, 2.0, 1.03, 0.5, 1.4, 0.02, { glow: true });
        // the drum, its windows lit; the dome, green and oval, ribbed; the lantern and its gold ball
        sided(g, B, 0, 5.5, 7.2, -1.4, 3.0, 3.0, 16);
        for (const f of facesOf(16, 3.0)) { if (Math.cos(f.t) < 0.1) continue; pane(g, f.x * 1.01, 6.3, -1.4 + f.z * 1.01, 0.42, 0.9, q() < 0.8, { r: [0, f.t, 0] }); }
        g.box(B2, 0, 7.26, -1.4, 0.1, 0.1, 0.1);
        const P = [[3.15, 0], [3.07, 1.0], [2.7, 2.1], [2.0, 3.1], [1.05, 3.7], [0.001, 3.85]];
        g.lathe(COPPER, P, { p: [0, 7.2, -1.4], seg: 18 });
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + PI / 8; g.tube("#6ab89a", P.map(([r, y]) => [Math.sin(a) * (r + 0.03), 7.2 + y, -1.4 + Math.cos(a) * (r + 0.03)]), 0.05, { seg: 10 }); }
        for (const f of facesOf(8, 2.8)) if (Math.cos(f.t) > 0) orb(g, "#ffd27a", f.x * 1.02, 8.5, -1.4 + f.z * 1.02, [0.18, 0.13, 0.05], { glow: true });
        sided(g, B, 0, 10.9, 11.6, -1.4, 0.55, 0.55, 8); for (const f of facesOf(8, 0.55)) if (Math.cos(f.t) > 0) pane(g, f.x * 1.02, 11.25, -1.4 + f.z * 1.02, 0.2, 0.42, true, { r: [0, f.t, 0] });
        g.lathe(COPPER, [[0.62, 0], [0.4, 0.3], [0.001, 0.5]], { p: [0, 11.6, -1.4], seg: 10 }); orb(g, GOLD, 0, 12.2, -1.4, 0.14);
        // the two columns, a band carved round and round them, a little lantern and a gold crown on each
        for (const d of [-1, 1]) {
          const cx = d * 5.2, cz = 2.0;
          g.box(B2, cx, 0.7, cz, 1.4, 1.1, 1.4); g.box(B, cx, 1.3, cz, 1.2, 0.16, 1.2);
          g.cyl(B, [cx, 1.3, cz], [cx, 8.2, cz], 0.56, 0.52, { seg: 12 });
          const H = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = t * 5 * TAU; H.push([cx + Math.sin(a) * 0.6, 1.5 + t * 6.5, cz + Math.cos(a) * 0.6]); }
          g.tube(B2, H, 0.08, { seg: 120 });
          g.box(B2, cx, 8.32, cz, 1.3, 0.24, 1.3); sided(g, B, cx, 8.44, 9.2, cz, 0.42, 0.42, 8);
          for (const f of facesOf(8, 0.42)) if (Math.cos(f.t) > 0) pane(g, cx + f.x * 1.03, 8.82, cz + f.z * 1.03, 0.16, 0.36, true, { r: [0, f.t, 0] });
          g.lathe(COPPER, [[0.5, 0], [0.3, 0.3], [0.001, 0.5]], { p: [cx, 9.2, cz], seg: 8 });
          g.cyl(GOLD, [cx, 9.66, cz], [cx, 9.86, cz], 0.18, 0.2, { seg: 8 }); for (const t of [0, PI / 2]) g.add(new T.TorusGeometry(0.18, 0.03, 4, 8, PI), GOLD, { p: [cx, 9.86, cz], r: [0, t, 0] }); orb(g, GOLD, cx, 10.06, cz, 0.06);
        }
      }, X, 0, -10.8, 0.36);
      // the pond: a long basin of stone, still dark water, the lights of the church lying on it
      const PZ = -7.5;
      s.box("#9a968e", X, 0.12, PZ, 7.6, 0.24, 2.8); s.box("#141c3a", X, 0.25, PZ, 7.1, 0.02, 2.3);
      for (const [dx, w] of [[-0.43, 0.18], [0, 0.18], [0.43, 0.18], [-1.87, 0.14], [1.87, 0.14], [-2.84, 0.11], [2.84, 0.11]]) for (let i = 0; i < 4; i++) s.box("#ffd27a", X + dx + (i % 2) * 0.04, 0.27, PZ - 0.9 + i * 0.4, w * (1 - i * 0.15), 0.006, 0.12, { glow: true });
      s.add(new T.CircleGeometry(1.1, 16, 0, PI), "#21402e", { p: [X, 0.265, PZ + 0.4], r: [-PI / 2, 0, PI] });
      for (const d of [-1, 1]) s.box("#c8c2b6", X + d * 1.87, 0.27, PZ - 0.1, 0.22, 0.006, 1.9);
      // trees of the square in rows either side, lamps
      for (let x = 0.4; x < L; x += 1.6 + q() * 0.6) if (Math.abs(x - X) > 4.4) parkTree(s, q, x, -8.0 - q() * 2.4, 3.4 + q() * 1.0, "#1f3a40");
      for (const x of [X - 4.0, X + 4.0]) lampLite(s, x, -7.2, 1.7);
      for (let k = 0; k < 18; k++) pl.box("#7a7a86", q() * L, 0.006, -2.4 + q() * 5, 0.24, 0.006, 0.12, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the square's stone terraces: pilasters along the front, a balustrade along the higher ones
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2, b - a, y - y0 - 0.02, zd);
      for (let x = a + 0.3; x < b - 0.2; x += 0.9) s.box(C[1], x, (y0 + y) / 2, zf + 0.02, 0.22, y - y0, 0.04);
      slab(a - 0.05, b + 0.05, y, C[2], 0.1);
      if (l.h === 2) balustrade(s, a, b, y, zb + 0.12, C[1], 0.3, 0.2);
    },
  },

  /* ---------------------------------------------------------------- 45: the tall fountain */
  // a great round basin on a square of palaces, a jet in the middle as tall as the houses, smaller jets arching in to it,
  // all lit from below in colours that change, the spray full of sparks; fireworks over the roofs
  tallfountain: {
    fog: "#241c48", ground: "#8e8a96", sky: [[0, "#06061e"], [0.45, "#141448"], [0.8, "#302a72"], [1, "#5a4a8a"]], halo: "#ffe0b0", ledge: ["#8a8696", "#9e9aaa", "#d8d4e0"], bare: true,
    build(s, pl, q, { L, house }) {
      const X = 17.2, Z = -10.2, R = 4.2;
      // the palaces round the square, their windows lit for the fireworks
      for (let x = 0.2; x < L; x += 3.0 + q() * 0.6) house(s, q, x + 1.5, -16.0 - q() * 0.6, 3.0, 4.4 + q() * 1.2, 2.0, mix(["#c8b48a", "#a89a8a", "#b8a07a"][Math.floor(q() * 3)], "#14122e", 0.5), { lit: 0.6, plain: true, roof: "#2a2440" });
      // the basin: a ring of stone, its water lit from below
      s.lathe("#bcb8c4", [[R - 0.35, 0], [R, 0], [R + 0.06, 0.42], [R - 0.04, 0.54], [R - 0.35, 0.5]], { p: [X, 0, Z], seg: 40 });
      s.cyl("#24306a", [X, 0, Z], [X, 0.36, Z], R - 0.3, R - 0.3, { seg: 40 });
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, r = 1.0 + (i % 3) * 0.9; s.box(["#8fd0ff", "#c8b0ff", "#a8f0e0"][i % 3], X + Math.cos(a) * r, 0.37, Z + Math.sin(a) * r, 0.5, 0.006, 0.05, { r: [0, a, 0], glow: true }); }
      // the islands in the middle, rocks, the little jets on them
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; rock(s, ["#7a7686", "#8a8696"][i % 2], X + Math.cos(a) * 0.7, 0.36, Z + Math.sin(a) * 0.7, [0.42, 0.3, 0.42]); }
      // a ring of smaller jets arching in toward the great one
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, c = Math.cos(a), sn = Math.sin(a); s.tube("#cfe8ff", [[X + c * 3.4, 0.36, Z + sn * 3.4], [X + c * 2.9, 1.5, Z + sn * 2.9], [X + c * 2.2, 1.9, Z + sn * 2.2], [X + c * 1.5, 0.6, Z + sn * 1.5]], 0.035, { seg: 10, glow: true }); }
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; s.cone("#cfe8ff", [X + Math.cos(a) * 0.7, 0.6, Z + Math.sin(a) * 0.7], [X + Math.cos(a) * 0.72, 1.6, Z + Math.sin(a) * 0.72], 0.05, { seg: 5, glow: true }); }
      // lamps round the square, tall, with three globes
      for (const x of [10.4, 24.0]) { s.cyl("#2c3468", [x, 0, -7.4], [x, 2.8, -7.4], 0.07, 0.05, { seg: 8 }); for (const d of [-1, 0, 1]) orb(s, "#fff0b8", x + d * 0.3, 2.9 + (d ? 0 : 0.24), -7.4, 0.13, { glow: true }); s.box("#2c3468", x, 2.76, -7.4, 0.7, 0.05, 0.06); }
      for (let k = 0; k < 24; k++) pl.box(["#6a6a7a", "#7a7a8a"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.24, 0.006, 0.1, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the square's stone terraces, balusters along the fronts of the low ones
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.08, b - a, y - y0, zd - 0.16);
      if (l.h === 1) { for (let x = a + 0.1; x < b - 0.05; x += 0.18) s.cyl(C[1], [x, 0.08, zf - 0.08], [x, y - 0.12, zf - 0.08], 0.04, 0.055, { seg: 6 }); s.box(C[1], (a + b) / 2, 0.04, zf - 0.08, b - a, 0.08, 0.16); }
      else for (let x = a + 0.3; x < b - 0.2; x += 0.8) s.box(C[1], x, (y0 + y) / 2, zf - 0.06, 0.24, y - y0, 0.04);
      slab(a - 0.05, b + 0.05, y, C[2], 0.12);
    },
    // the great jet rising and falling, the lights under it changing colour, sparks going up in the spray and down
    live(group) {
      const X = 17.2, Z = -10.2, NS = 56;
      const j = new Solid(); j.cyl("#ffffff", [0, 0, 0], [0, 1, 0], 0.2, 0.12, { seg: 10 }); j.cone("#ffffff", [0, 0, 0], [0, 0.6, 0], 0.5, { seg: 10 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; orb(j, "#ffffff", Math.cos(a) * 0.22, 1.0, Math.sin(a) * 0.22, [0.18, 0.06, 0.18]); }
      const jm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false }), jet = new T.Mesh(weld(j.glow.length ? j.glow : j.l), jm);
      const l = new Solid(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; l.cyl("#ffffff", [Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3], [Math.cos(a) * 1.3, 0.02, Math.sin(a) * 1.3], 0.35, 0.35, { seg: 10 }); }
      const lm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending }), lights = new T.Mesh(weld(l.l), lm);
      const sp = new Solid(); orb(sp, "#ffffff", 0, 0, 0, 0.05);
      const sparks = new T.InstancedMesh(weld(sp.l), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), NS);
      sparks.frustumCulled = false;
      const g = new T.Group(); g.add(jet, lights, sparks); g.position.set(X, 0.36, Z); group.add(g);
      const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color(), H = 4.4;
      return (f, cx, LEN) => {
        g.position.x = nearest(cx, LEN, X);
        const hue = (f.t * 0.05) % 1, h = H * (0.9 + 0.08 * Math.sin(f.t * 1.3) + 0.03 * Math.sin(f.t * 5.1));
        jet.scale.set(1, h, 1); jm.color.setHSL(hue, 0.5, 0.85); lm.color.setHSL((hue + 0.33) % 1, 0.9, 0.6);
        for (let i = 0; i < NS; i++) {
          const p = (f.t * (0.3 + hash(i) * 0.15) + hash(i + 40)) % 1, a = hash(i + 80) * TAU, up = p < 0.5;
          const r = up ? 0.15 : ((p - 0.5) / 0.5) * (1.4 + hash(i + 9) * 1.4), y = up ? 0.3 + (p / 0.5) * h : h - Math.pow((p - 0.5) / 0.5, 2) * (h - 0.2), k = up ? 0.8 : 1.2 - (p - 0.5);
          M.compose(P.set(Math.cos(a) * r, y, Math.sin(a) * r), Q, S.set(k, k, k)); sparks.setMatrixAt(i, M);
          sparks.setColorAt(i, C.setHSL((hue + hash(i + 5) * 0.3) % 1, 0.8, 0.7));
        }
        sparks.instanceMatrix.needsUpdate = true; if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
      };
    },
  },
};

export const GROUND11 = {
  butterflies: (x, N, q) => { x.fillStyle = "#7a5a44"; x.fillRect(0, 0, N, N); const n = 8, w = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = mix((i + j) % 2 ? "#b4825e" : "#a0704e", "#6a8a4a", q() < 0.12 ? 0.4 : 0); x.fillRect(i * w + 2, j * w + 2, w - 4, w - 4); } for (let i = 0; i < 60; i++) { x.fillStyle = "rgba(60,120,60,.4)"; x.beginPath(); x.ellipse(q() * N, q() * N, 4 + q() * 8, 2 + q() * 4, q() * 3, 0, TAU); x.fill(); } },
  dollhospital: (x, N, q) => { x.fillStyle = "#6a4a34"; x.fillRect(0, 0, N, N); const R = 10, h = N / R; for (let r = 0; r < R; r++) { let px = -q() * 100; while (px < N) { const w = 120 + q() * 100; x.fillStyle = mix("#b48a62", "#9a7250", q()); x.fillRect(px + 1, r * h + 1, w - 2, h - 2); px += w; } } x.fillStyle = "rgba(180,70,90,.5)"; x.fillRect(0, N * 0.36, N, N * 0.28); x.fillStyle = "rgba(240,220,200,.5)"; x.fillRect(0, N * 0.38, N, 4); x.fillRect(0, N * 0.62 - 4, N, 4); },
  trebleclef: (x, N, q) => { gravel(x, N, q, "#5a5e5c", ["rgba(160,160,150,.3)", "rgba(30,34,40,.35)", "rgba(110,114,108,.3)"]); for (let i = 0; i < 18; i++) { x.fillStyle = "rgba(70,90,150,.35)"; x.beginPath(); x.ellipse(q() * N, q() * N, 14 + q() * 30, 5 + q() * 8, 0, 0, TAU); x.fill(); } },
  cabbage: (x, N, q) => { x.fillStyle = "#7a7a7e"; x.fillRect(0, 0, N, N); const n = 4, w = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = mix("#b8b6b0", "#9a9894", q()); x.fillRect(i * w + 3, j * w + 3, w - 6, w - 6); } },
  pavilions: (x, N, q) => gravel(x, N, q, "#c8cee0", ["rgba(255,255,255,.4)", "rgba(150,160,190,.3)", "rgba(220,228,245,.4)"]),
  stcharles: (x, N, q) => { x.fillStyle = "#5e5c66"; x.fillRect(0, 0, N, N); const R = 6, h = N / R; for (let r = 0; r < R; r++) { let px = -((r % 2) * 40); while (px < N) { const w = 90 + q() * 50; x.fillStyle = mix("#8a8892", "#76747e", q()); x.fillRect(px + 3, r * h + 3, w - 6, h - 6); px += w; } } },
  tallfountain: (x, N, q) => { x.fillStyle = "#4e4c5a"; x.fillRect(0, 0, N, N); const R = 14, h = N / R; for (let r = 0; r < R; r++) for (let px = -((r % 2) * 18); px < N; px += 36) { x.fillStyle = mix("#7a7888", "#666474", q()); x.beginPath(); x.roundRect(px + 2, r * h + 2, 32, h - 4, 6); x.fill(); } },
};
