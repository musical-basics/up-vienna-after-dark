// LAMPLIT TOYS, the places of levels 91 to 95: The Hofburg Ballroom, The Court Silver Hall,
// The Albertina Bastion, The Opera Roof and The Golden Fiddler. Merged into toys-places.js.
import { T, Solid, weld, toon, outline, glowMat, sprite } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";
import { puff, oak, willow } from "./toys-woods-kit.js";
import { burstsBehind } from "./toys-places9.js";

const GOLD = "#f2bd3f", LIT = ["#ffd27a", "#ffbf5e", "#ffe0a0"], OFF = "#12142e";
const SIL = ["#dfe5ee", "#c4ccd8", "#eef2f8"], VER = "#e6bc5c", BRONZE = ["#7a5a32", "#94703e", "#b89050"];
// a small round thing, faceted: far fewer corners than a ball
const bead = (s, col, x, y, z, r, o = {}) => s.add(puff, col, { p: [x, y, z], s: Array.isArray(r) ? r : [r, r, r], ...o });
// a gable roof as one solid, its ridge along x (as on the rooftops)
const prism = (s, col, x, y, z, w, h, d) => {
  const g = new T.BufferGeometry(), a = w / 2, b = d / 2, v = [[-a, 0, b], [a, 0, b], [-a, h, 0], [a, h, 0], [-a, 0, -b], [a, 0, -b]], f = [[0, 1, 3], [0, 3, 2], [4, 2, 3], [4, 3, 5], [0, 2, 4], [1, 5, 3]], P = [];
  for (const t of f) for (const i of t) P.push(...v[i]);
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  s.add(g, col, { p: [x, y, z] });
};
// a triangle standing up, w wide and h high, d deep (a pediment)
const gable = (s, col, x, y, z, w, h, d) => { const sh = new T.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath(); s.add(new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }), col, { p: [x, y, z - d / 2] }); };
// a half disc standing up, facing the street (the top of an arched window)
const arch = (s, col, x, y, z, r, d = 0.04, o = {}) => s.add(new T.CylinderGeometry(r, r, d, 14, 1, false, PI / 2, PI), col, { p: [x, y, z], r: [PI / 2, 0, 0], ...o });
// a toy of the place's own that moves: welded once, in the toon look, a little brighter than the town
function toy(c, tint = "#d8d2dc", ink = "#05061a", w = 0.024, more = {}) {
  const g = new T.Group(), geo = weld(c.l);
  g.add(new T.Mesh(geo, toon({ color: tint, ...more })), new T.Mesh(geo, outline(ink, w)));
  if (c.glow.length) g.add(new T.Mesh(weld(c.glow), glowMat()));
  return g;
}
// where the copy nearest the eye stands
const near = (cx, LEN, x0) => Math.round((cx - x0) / LEN) * LEN + x0;

/* ---------------------------------------------------------------- 91: the ballroom's own things */
// a gilt chair against the wall; on the seat, now and then, a fan or a dance card somebody left
function giltChair(s, q, x, z, seat) {
  for (const [a, b] of [[-0.17, -0.15], [0.17, -0.15], [-0.17, 0.15], [0.17, 0.15]]) s.cyl(GOLD, [x + a, 0, z + b], [x + a * 0.9, 0.44, z + b * 0.9], 0.022, 0.03, { seg: 5 });
  s.box(GOLD, x, 0.43, z, 0.46, 0.05, 0.42); s.box(seat, x, 0.49, z, 0.42, 0.08, 0.38);
  s.box(GOLD, x, 0.84, z - 0.19, 0.44, 0.64, 0.05); s.box(seat, x, 0.82, z - 0.16, 0.32, 0.48, 0.03);
  bead(s, GOLD, x, 1.18, z - 0.19, [0.1, 0.07, 0.04]);
  const k = q();
  if (k < 0.42) {
    const col = ["#f4c8d8", "#c8e0f4", "#fff0c8", "#e0d0f4"][Math.floor(q() * 4)];
    s.add(new T.CylinderGeometry(0.21, 0.21, 0.014, 9, 1, false, -PI / 2 + 0.2, PI - 0.4), col, { p: [x - 0.02, 0.545, z + 0.06], r: [0.18, q() - 0.5, 0] });
    s.box(GOLD, x - 0.02, 0.55, z + 0.06, 0.04, 0.02, 0.06);
  } else if (k < 0.74) {
    s.box("#fffaf0", x + 0.05, 0.537, z + 0.04, 0.14, 0.012, 0.2, { r: [0, 0.5, 0] });
    s.cyl("#d8434e", [x - 0.02, 0.54, z + 0.12], [x - 0.12, 0.47, z + 0.2], 0.008, 0.008, { seg: 4 });
    s.cyl(GOLD, [x + 0.12, 0.545, z - 0.02], [x + 0.2, 0.545, z + 0.08], 0.01, 0.01, { seg: 4 });
  }
}
// a chandelier: three rings of candles, crystal on swags between them and in a basket under them
function chandelier() {
  const c = new Solid(), CR = "#e4f2ff", CR2 = "#c4def4";
  c.cyl(GOLD, [0, 0.9, 0], [0, 6.2, 0], 0.035, 0.035, { seg: 6 });
  c.lathe(GOLD, [[0.001, 0.75], [0.24, 0.82], [0.14, 1.0], [0.07, 1.2], [0.001, 1.24]], { seg: 14 });
  c.lathe(GOLD, [[0.001, -1.45], [0.1, -1.3], [0.16, -0.6], [0.11, 0.1], [0.2, 0.42], [0.08, 0.6], [0.001, 0.78]], { seg: 12 });
  for (const [r, y, n] of [[1.55, -0.5, 16], [1.1, 0.06, 12], [0.62, 0.52, 8]]) {
    c.ring(GOLD, 0, y, 0, r, 0.045, { r: [PI / 2, 0, 0] });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + y, x = Math.cos(a) * r, z = Math.sin(a) * r, b = ((i + 0.5) / n) * TAU + y;
      if (i % 2 === 0) c.cyl(GOLD, [0, y - 0.24, 0], [x, y, z], 0.014, 0.014, { seg: 4 });
      c.cyl("#fff8ea", [x, y + 0.02, z], [x, y + 0.2, z], 0.032, 0.032, { seg: 6 });
      c.cone("#ffe7a0", [x, y + 0.2, z], [x, y + 0.36, z], 0.045, { seg: 6, glow: true });
      c.cone(CR, [x, y - 0.03, z], [x, y - 0.26, z], 0.045, { seg: 4 });
      const a1 = ((i + 1) / n) * TAU + y;
      c.tube(CR2, [[x, y - 0.05, z], [Math.cos(b) * r * 1.03, y - 0.24, Math.sin(b) * r * 1.03], [Math.cos(a1) * r, y - 0.05, Math.sin(a1) * r]], 0.017, { seg: 6 });
    }
  }
  // the basket: strands of crystal from the lowest ring down to one glowing drop
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; c.tube(CR2, [[Math.cos(a) * 1.5, -0.55, Math.sin(a) * 1.5], [Math.cos(a) * 0.95, -1.0, Math.sin(a) * 0.95], [Math.cos(a) * 0.3, -1.4, Math.sin(a) * 0.3], [0, -1.52, 0]], 0.016, { seg: 6 }); }
  bead(c, "#fff2c8", 0, -1.66, 0, [0.12, 0.17, 0.12], { glow: true });
  return c;
}

/* ---------------------------------------------------------------- 92: the silver hall's own things */
// one piece of court silver on a shelf or a table: a plate stood up, a tureen, an ewer, a goblet
function silver(s, q, x, y, z, k = Math.floor(q() * 4), col = q() < 0.2 ? VER : SIL[Math.floor(q() * 3)]) {
  if (k === 0) { s.add(new T.CylinderGeometry(0.16, 0.16, 0.02, 14), col, { p: [x, y + 0.17, z - 0.06], r: [PI / 2 - 0.18, 0, 0] }); s.ring(mix(col, "#ffffff", 0.3), x, y + 0.17, z - 0.045, 0.15, 0.012, { r: [-0.18, 0, 0] }); }
  else if (k === 1) s.lathe(col, [[0.001, 0], [0.08, 0], [0.06, 0.04], [0.15, 0.1], [0.16, 0.18], [0.1, 0.24], [0.04, 0.27], [0.035, 0.31], [0.001, 0.32]], { p: [x, y, z], seg: 12 });
  else if (k === 2) { s.lathe(col, [[0.001, 0], [0.07, 0], [0.05, 0.04], [0.1, 0.16], [0.06, 0.3], [0.04, 0.4], [0.07, 0.46], [0.001, 0.46]], { p: [x, y, z], seg: 10 }); s.add(new T.TorusGeometry(0.07, 0.015, 5, 10, PI), col, { p: [x + 0.08, y + 0.28, z], r: [0, 0, -PI / 2] }); }
  else s.lathe(col, [[0.001, 0], [0.06, 0], [0.06, 0.015], [0.015, 0.03], [0.015, 0.12], [0.07, 0.15], [0.08, 0.26], [0.001, 0.25]], { p: [x, y, z], seg: 10 });
}
// a silver candelabrum on the long table: three candles
function candelabrum(s, x, y, z) {
  s.lathe(SIL[0], [[0.001, 0], [0.14, 0], [0.1, 0.05], [0.04, 0.12], [0.03, 0.5], [0.06, 0.56], [0.001, 0.6]], { p: [x, y, z], seg: 10 });
  for (const d of [-1, 0, 1]) {
    const cx = x + d * 0.2, top = y + (d ? 0.66 : 0.78);
    if (d) s.tube(SIL[0], [[x, y + 0.52, z], [x + d * 0.14, y + 0.54, z], [cx, top - 0.04, z]], 0.018, { seg: 6 });
    s.cyl(SIL[2], [cx, top - 0.04, z], [cx, top, z], 0.05, 0.035, { seg: 8 });
    s.cyl("#fff8ea", [cx, top, z], [cx, top + 0.2, z], 0.025, 0.025, { seg: 6 });
    s.cone("#ffe7a0", [cx, top + 0.2, z], [cx, top + 0.33, z], 0.04, { seg: 6, glow: true });
  }
}

/* ---------------------------------------------------------------- 94: the opera roof's riders */
// a winged horse rearing on its plinth, a rider on its back holding a lyre up; f: the way it looks
function pegasus(s, x, y, z, f) {
  const [B, B2, HI] = BRONZE, X = (u) => x + u * f;
  for (const dz of [-0.14, 0.14]) { s.pill(B, [X(-0.3), y + 0.06, z + dz], [X(-0.26), y + 0.5, z + dz], 0.07); s.pill(B, [X(-0.26), y + 0.5, z + dz], [X(-0.4), y + 0.92, z + dz], 0.09); bead(s, "#4a3820", X(-0.31), y + 0.05, z + dz, [0.1, 0.06, 0.08]); }
  s.ball(B2, X(-0.4), y + 1.02, z, [0.3, 0.3, 0.27]);
  s.ball(B2, X(-0.04), y + 1.28, z, [0.58, 0.29, 0.27], { r: [0, 0, 0.55 * f] });
  s.ball(B2, X(0.3), y + 1.56, z, [0.29, 0.31, 0.26]);
  s.pill(B2, [X(0.34), y + 1.62, z], [X(0.52), y + 2.1, z], 0.16);
  s.ball(B2, X(0.66), y + 2.12, z, [0.26, 0.13, 0.12], { r: [0, 0, -0.55 * f] });
  bead(s, B, X(0.84), y + 2.0, z, [0.09, 0.08, 0.09]);
  for (const dz of [-0.06, 0.06]) s.cone(B2, [X(0.56), y + 2.2, z + dz], [X(0.52), y + 2.42, z + dz], 0.05, { seg: 5 });
  for (let k = 0; k < 5; k++) s.cone(HI, [X(0.48 - k * 0.07), y + 2.14 - k * 0.12, z], [X(0.34 - k * 0.08), y + 2.18 - k * 0.12, z], 0.07, { seg: 4 });
  for (const [dz, k] of [[-0.13, 0], [0.13, 1]]) {
    const kx = 0.66 + k * 0.08, ky = 1.24 + k * 0.2;
    s.pill(B, [X(0.36), y + 1.44, z + dz], [X(kx), y + ky, z + dz], 0.07); s.pill(B, [X(kx), y + ky, z + dz], [X(kx - 0.02), y + ky - 0.3, z + dz], 0.06);
    bead(s, "#4a3820", X(kx - 0.02), y + ky - 0.34, z + dz, [0.07, 0.05, 0.07]);
  }
  s.tube(B, [[X(-0.62), y + 1.14, z], [X(-0.9), y + 0.98, z], [X(-1.04), y + 0.58, z], [X(-0.98), y + 0.34, z]], 0.07, { seg: 10 });
  // the wings: feathers fanned up and back from the shoulders
  for (const dz of [-0.3, 0.3]) for (let k = 0; k < 7; k++) {
    const a = 0.12 + k * 0.17, len = 1.15 - k * 0.08, r0 = [X(0.02), y + 1.55, z + dz], tip = [X(0.02 - Math.sin(a) * len), y + 1.55 + Math.cos(a) * len, z + dz * 1.25];
    s.cone(k % 2 ? HI : B2, r0, tip, 0.13, { seg: 4, s: [1, 1, 0.3] });
  }
  // the rider, robed, a lyre held up to the sky
  s.pill(B2, [X(-0.02), y + 1.62, z], [X(0.04), y + 2.12, z], 0.12);
  s.ball(B2, X(0.05), y + 2.33, z, 0.12);
  bead(s, B, X(0.0), y + 2.4, z, [0.12, 0.08, 0.12]);
  s.cone(B, [X(-0.05), y + 1.9, z], [X(-0.55), y + 1.55, z + 0.05], 0.14, { seg: 5 });
  for (const dz of [-0.16, 0.16]) s.pill(B, [X(0.0), y + 1.6, z + dz], [X(0.14), y + 1.22, z + dz * 1.4], 0.05);
  s.pill(B2, [X(0.06), y + 2.08, z + 0.1], [X(0.2), y + 2.6, z + 0.1], 0.045);
  s.add(new T.TorusGeometry(0.14, 0.025, 6, 12, PI), HI, { p: [X(0.24), y + 2.78, z + 0.1] });
  for (const d of [-0.05, 0, 0.05]) s.cyl(HI, [X(0.24 + d), y + 2.66, z + 0.1], [X(0.24 + d), y + 2.86, z + 0.1], 0.006, 0.006, { seg: 3 });
  s.box(HI, X(0.24), y + 2.66, z + 0.1, 0.3, 0.03, 0.03);
}

export const PLACES5 = {
  /* --------------------------------------------------- 91: The Hofburg Ballroom */
  // a room: the fireworks of 91 open beyond its high windows, not over the dance floor (dry: toys-weather.js keptOutside)
  ballroom: {
    fog: "#2a2448", ground: "#d8b890", sky: [[0, "#18142e"], [0.5, "#262046"], [1, "#382c56"]], halo: "#ffe2a8", inside: true, dry: true, ledge: ["#efe6d6", "#dccfb8", "#c8607a"],
    // a gilt candelabrum on a tall stand, five candles
    lamp(s, x, z) {
      s.lathe(GOLD, [[0.001, 0], [0.26, 0], [0.2, 0.06], [0.08, 0.14], [0.05, 0.5], [0.09, 0.56], [0.04, 0.62], [0.001, 0.62]], { p: [x, 0, z], seg: 12 });
      s.cyl(GOLD, [x, 0.6, z], [x, 1.84, z], 0.045, 0.035, { seg: 8 });
      bead(s, GOLD, x, 1.2, z, 0.08); bead(s, GOLD, x, 1.84, z, 0.1);
      for (const [dx, dy] of [[-0.42, 0], [-0.22, 0.12], [0, 0.22], [0.22, 0.12], [0.42, 0]]) {
        if (dx) s.tube(GOLD, [[x, 1.84, z], [x + dx * 0.6, 1.86 + dy * 0.3, z], [x + dx, 1.94 + dy, z]], 0.022, { seg: 6 });
        s.cyl(GOLD, [x + dx, 1.93 + dy, z], [x + dx, 1.98 + dy, z], 0.05, 0.07, { seg: 8 });
        s.cyl("#fff6e4", [x + dx, 1.98 + dy, z], [x + dx, 2.18 + dy, z], 0.03, 0.03, { seg: 6 });
        s.cone("#ffe39a", [x + dx, 2.18 + dy, z], [x + dx, 2.32 + dy, z], 0.036, { seg: 6, glow: true });
      }
    },
    build(s, pl, q, { L }) {
      const W = "#f4ede0", W2 = "#e6dbc6", ROSE = "#c8607a", Z = -7.0;
      // the walls, white and gold, two storeys: columns and tall mirrors below, the high windows above
      s.box(W2, L / 2, 4.6, Z, L, 9.2, 0.3);
      s.box("#f8f2e6", L / 2, 9.0, Z + 0.7, L, 0.4, 1.6);
      // the ceiling the chandeliers hang from, in gilt-ribbed panels
      s.box("#4a3c5c", L / 2, 9.5, -1.6, L, 0.2, 11.2);
      for (let x = 0; x < L; x += 2.2) s.box(GOLD, x, 9.36, -1.6, 0.1, 0.08, 11.2);
      for (const z of [-3.3, 0.6]) s.box(GOLD, L / 2, 9.36, z, L, 0.08, 0.1);
      for (const x of [8.4, 13.2, 18.0]) s.lathe(GOLD, [[0.001, 9.4], [0.5, 9.4], [0.36, 9.3], [0.12, 9.2], [0.001, 9.18]], { p: [x, 0, -3.3], seg: 16 });
      for (const y of [0.32, 3.95, 7.5]) s.box(GOLD, L / 2, y, Z + 0.22, L, 0.14, 0.16);
      s.box("#f8f2e6", L / 2, 4.2, Z + 0.3, L, 0.34, 0.34); s.box("#f8f2e6", L / 2, 7.75, Z + 0.32, L, 0.3, 0.4);
      for (let i = 0; i < 12; i++) {
        const x = i * 2.2, m = x + 1.1;
        s.box(W, x, 0.2, Z + 0.34, 0.56, 0.4, 0.56);
        s.cyl(W, [x, 0.4, Z + 0.34], [x, 3.72, Z + 0.34], 0.21, 0.18, { seg: 12 });
        s.box(GOLD, x, 3.8, Z + 0.34, 0.54, 0.16, 0.5);
        for (const d of [-1, 1]) bead(s, GOLD, x + d * 0.2, 3.68, Z + 0.56, [0.08, 0.08, 0.05]);
        s.box(W, x, 5.85, Z + 0.24, 0.42, 3.0, 0.18); s.box(GOLD, x, 7.32, Z + 0.3, 0.5, 0.16, 0.26);
        // the mirror, arched, candlelight running down it
        s.box(GOLD, m, 1.95, Z + 0.17, 1.3, 2.9, 0.06); arch(s, GOLD, m, 3.4, Z + 0.17, 0.65, 0.06);
        s.box("#9cc6da", m, 1.95, Z + 0.21, 1.12, 2.74, 0.04); arch(s, "#9cc6da", m, 3.32, Z + 0.21, 0.56, 0.04);
        s.box("#e8f6ff", m - 0.22, 2.3, Z + 0.24, 0.06, 1.0, 0.01, { r: [0, 0, 0.35] });
        bead(s, GOLD, m, 4.12, Z + 0.5, [0.2, 0.14, 0.06]);
        // a high window on the night, under a white arch
        s.box("#1c2452", m, 5.7, Z + 0.17, 1.0, 1.8, 0.04); arch(s, "#1c2452", m, 6.6, Z + 0.17, 0.5, 0.04);
        s.add(new T.TorusGeometry(0.56, 0.07, 6, 14, PI), W, { p: [m, 6.6, Z + 0.22] });
        for (const d of [-1, 1]) s.box(W, m + d * 0.56, 5.7, Z + 0.22, 0.12, 1.8, 0.1);
        s.box(GOLD, m, 5.7, Z + 0.21, 0.03, 1.8, 0.02); s.box(GOLD, m, 6.0, Z + 0.21, 1.0, 0.03, 0.02);
        if (i % 3 === 1) bead(s, "#fff4d0", m + 0.3, 6.2, Z + 0.2, 0.03, { glow: true });
        // two gilt chairs against the wall in every bay
        for (const d of [-0.36, 0.36]) giltChair(s, q, m + d, Z + 0.75, ROSE);
      }
      // fans and dance cards dropped on the floor, a petal or two
      for (let k = 0; k < 6; k++) { const x = q() * L, z = -2.4 + q() * 4.8; if (k % 2) pl.add(new T.CylinderGeometry(0.2, 0.2, 0.012, 9, 1, false, 0, PI), ["#f4c8d8", "#c8e0f4", "#fff0c8"][k % 3], { p: [x, 0.008, z], r: [0, q() * 3, 0] }); else pl.box("#fffaf0", x, 0.008, z, 0.14, 0.01, 0.2, { r: [0, q() * 3, 0] }); }
      for (let k = 0; k < 14; k++) pl.box(["#d86a84", "#f0a0b4"][k % 2], q() * L, 0.006, -2.6 + q() * 5.2, 0.07, 0.008, 0.05, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, slab, C } = B, n = Math.max(1, Math.round((b - a) / 0.9)), w = (b - a) / n, my = (y0 + y) / 2 - 0.04;
      // a white gallery front in gilt panels, a rose carpet on top
      s.box(C[0], (a + b) / 2, my, (zf + zb) / 2, b - a, y - y0 - 0.08, zf - zb - 0.02);
      for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * w; s.box(GOLD, x, my, zf, w - 0.16, (y - y0) * 0.58, 0.03); s.box(C[1], x, my, zf + 0.02, w - 0.26, (y - y0) * 0.58 - 0.1, 0.03); bead(s, GOLD, x, my, zf + 0.05, [0.09, 0.09, 0.03]); }
      s.box(GOLD, (a + b) / 2, y - 0.08, zf + 0.03, b - a + 0.04, 0.07, 0.06);
      slab(a - 0.04, b + 0.04, y, C[2], 0.06);
      // the musicians' gallery: a gilt rail at its back, and their stands
      if (l.h === 2) {
        for (let x = a + 0.1; x < b; x += 0.22) s.cyl(GOLD, [x, y, zb + 0.08], [x, y + 0.36, zb + 0.08], 0.02, 0.028, { seg: 5 });
        s.box(GOLD, (a + b) / 2, y + 0.38, zb + 0.08, b - a, 0.05, 0.07);
        for (let x = a + 0.5; x < b - 0.3; x += 1.1) { s.cyl("#3a2a2a", [x, y, zb + 0.24], [x, y + 0.7, zb + 0.24], 0.015, 0.015, { seg: 4 }); s.box("#3a2a2a", x, y + 0.74, zb + 0.24, 0.3, 0.22, 0.02, { r: [-0.3, 0, 0] }); s.box("#fff6e0", x, y + 0.76, zb + 0.26, 0.24, 0.16, 0.01, { r: [-0.3, 0, 0] }); }
      }
    },
    // the three chandeliers over the dance floor, swaying a very little; and the fireworks outside, in the high windows
    // (build: one in every bay, every 2.2 from 1.1, the glass from 4.8 up) and in the tall mirrors below them, which
    // face the windows on the garden side
    live(group) {
      const c = chandelier(), mats = [toon({ color: "#e6dcd8" }), outline("#1a1028", 0.024), glowMat()], geo = weld(c.l), gl = weld(c.glow), gs = [];
      for (const [x, y, k] of [[8.4, 4.6, 0.8], [13.2, 4.9, 1.0], [18.0, 4.6, 0.8]]) {
        const g = new T.Group(); g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1]), new T.Mesh(gl, mats[2]));
        g.position.set(x, y, -3.3); g.scale.setScalar(k); g.userData.x = x; group.add(g); gs.push(g);
      }
      const bays = (y0, y1) => Array.from({ length: 12 }, (_, i) => [1.1 + i * 2.2, y0, y1]);
      const fire = burstsBehind(group, bays(4.6, 6.1), -6.8), seen = burstsBehind(group, bays(1.95, 3.65), -6.765, 12);
      return (f, cx, LEN) => { for (const g of gs) { g.position.x = near(cx, LEN, g.userData.x); g.rotation.z = Math.sin(f.t * 0.7 + g.userData.x) * 0.03; g.rotation.y = f.t * 0.05 + g.userData.x; } fire(f, cx, LEN); seen(f, cx, LEN); };
    },
  },

  /* --------------------------------------------------- 92: The Court Silver Hall */
  silverhall: {
    fog: "#142a30", ground: "#c4cac8", sky: [[0, "#0a161c"], [0.5, "#12242c"], [1, "#1c323a"]], halo: "#ffe8c4", inside: true, ledge: ["#5a3428", "#704636", "#e2e6ea"],
    // a silver torch-stand, three candles in a tall glass
    lamp(s, x, z) {
      s.lathe(SIL[0], [[0.001, 0], [0.24, 0], [0.18, 0.08], [0.07, 0.16], [0.05, 0.3], [0.001, 0.3]], { p: [x, 0, z], seg: 12 });
      s.cyl(SIL[0], [x, 0.3, z], [x, 1.78, z], 0.04, 0.03, { seg: 8 });
      for (const y of [0.7, 1.3]) bead(s, SIL[2], x, y, z, [0.07, 0.05, 0.07]);
      s.cyl(SIL[1], [x, 1.78, z], [x, 1.88, z], 0.18, 0.1, { seg: 10 });
      s.cyl("#fff2cc", [x, 1.88, z], [x, 2.36, z], 0.1, 0.13, { seg: 10, glow: true });
      s.ring(SIL[2], x, 2.36, z, 0.13, 0.02, { r: [PI / 2, 0, 0] });
    },
    build(s, pl, q, { L }) {
      const Z = -7.6, WALL = "#1f4c4a", D = "#3a2420";
      // green silk on the walls in panels, a brass rail, a dark cornice
      s.box(WALL, L / 2, 4.0, Z, L, 8.0, 0.3);
      for (let x = 0.4; x < L; x += 1.65) s.box("#245a56", x, 5.9, Z + 0.17, 1.4, 2.4, 0.04);
      s.box("#c9a45a", L / 2, 4.62, Z + 0.18, L, 0.07, 0.07); s.box("#173634", L / 2, 7.7, Z + 0.3, L, 0.5, 0.5);
      // glass cases of the court's silver along the wall, shelf on shelf, lit from inside
      for (let i = 0; i < 8; i++) {
        const cx = 1.65 + i * 3.3, w = 2.7, z0 = Z + 0.15, z1 = Z + 0.6, zc = (z0 + z1) / 2, y0 = 0.25, y1 = 4.1;
        s.box(D, cx, 0.12, zc, w + 0.16, 0.25, 0.6);
        s.box("#102428", cx, (y0 + y1) / 2, z0 + 0.03, w, y1 - y0, 0.06);
        s.box(D, cx, y1 + 0.1, zc, w + 0.2, 0.2, 0.62); s.box("#c9a45a", cx, y1 + 0.22, zc + 0.02, w + 0.24, 0.05, 0.64);
        bead(s, "#c9a45a", cx, y1 + 0.42, z1 - 0.1, [0.24, 0.16, 0.05]);
        for (const d of [-1, 1]) s.box(D, cx + d * (w / 2), (y0 + y1) / 2, zc, 0.1, y1 - y0, 0.48);
        for (const y of [1.2, 2.15, 3.1]) s.box("#2e1c18", cx, y, zc, w, 0.05, 0.42);
        s.box("#fff4d8", cx, y1 - 0.08, zc, w - 0.2, 0.04, 0.24, { glow: true });
        for (let k = 1; k < 3; k++) s.box(D, cx - w / 2 + (k * w) / 3, (y0 + y1) / 2, z1, 0.045, y1 - y0, 0.04);
        s.box("#e6f2ff", cx - 0.6, 2.6, z1 + 0.02, 0.04, 0.8, 0.01, { r: [0, 0, 0.5] });
        for (const y of [0.25, 1.22, 2.17, 3.12]) for (let x = cx - w / 2 + 0.28; x < cx + w / 2 - 0.2; x += 0.4 + q() * 0.08) silver(s, q, x, y + 0.02, zc);
      }
      // the banquet table on its dais, as long as the hall, laid in silver for a feast nobody came to
      const TZ = -5.9, TY = 1.2, x0 = 1.4, x1 = 25.0, CX = 13.2;
      s.box(D, (x0 + x1) / 2, 0.15, -6.2, x1 - x0 + 0.6, 0.3, 1.7); s.box("#c9a45a", (x0 + x1) / 2, 0.29, -5.36, x1 - x0 + 0.6, 0.03, 0.03);
      s.box("#f6f2ea", (x0 + x1) / 2, TY, TZ, x1 - x0, 0.06, 1.1);
      s.box("#ebe4d8", (x0 + x1) / 2, TY - 0.26, TZ + 0.55, x1 - x0, 0.52, 0.03); s.box(VER, (x0 + x1) / 2, TY - 0.46, TZ + 0.57, x1 - x0, 0.05, 0.02);
      for (const x of [x0 + 0.1, x1 - 0.1]) s.box(D, x, (TY + 0.3 - 0.52) / 2 + 0.15, TZ, 0.12, TY - 0.82, 0.9);
      s.box(SIL[1], (x0 + x1) / 2, TY + 0.035, TZ, x1 - x0 - 0.2, 0.01, 0.26);
      for (let x = x0 + 0.42; x < x1 - 0.3; x += 0.62) {
        for (const dz of [-0.34, 0.34]) { s.cyl(SIL[0], [x, TY + 0.03, TZ + dz], [x, TY + 0.05, TZ + dz], 0.15, 0.17, { seg: 12 }); if (dz > 0 || Math.abs(x - CX) > 3.4) silver(s, q, x + 0.2, TY + 0.03, TZ + dz * 0.62, 3, SIL[2]); }
        // the chairs behind it, high-backed, every one empty
        s.box(D, x, TY - 0.44, TZ - 0.84, 0.42, 0.08, 0.36); s.box(D, x, TY + 0.2, TZ - 1.0, 0.44, 1.24, 0.06); s.box("#2f6a5a", x, TY + 0.18, TZ - 0.96, 0.32, 0.9, 0.03); bead(s, "#c9a45a", x, TY + 0.86, TZ - 1.0, [0.08, 0.06, 0.04]);
      }
      for (let x = x0 + 1.0; x < x1; x += 2.48) if (Math.abs(x - CX) > 3.6) candelabrum(s, x, TY + 0.03, TZ);
      for (let x = x0 + 2.24; x < x1; x += 2.48) if (Math.abs(x - CX) > 3.6) { s.cyl(SIL[1], [x, TY + 0.03, TZ], [x, TY + 0.06, TZ], 0.24, 0.26, { seg: 14 }); s.lathe(SIL[0], [[0.22, 0], [0.2, 0.12], [0.12, 0.24], [0.001, 0.28]], { p: [x, TY + 0.06, TZ], seg: 14 }); bead(s, VER, x, TY + 0.37, TZ, [0.04, 0.05, 0.04]); }
      // the centrepiece's mirror, gilt-edged, little obelisks and candles on it (the tower itself is in live)
      const Bt = TY + 0.04;
      s.box(VER, CX, Bt, TZ, 6.8, 0.05, 0.7); s.box("#a8c8d8", CX, Bt + 0.03, TZ, 6.6, 0.03, 0.62);
      for (const d of [-2.8, -1.9, 1.9, 2.8]) { s.lathe(SIL[0], [[0.001, 0], [0.09, 0], [0.06, 0.05], [0.03, 0.12], [0.001, 0.12]], { p: [CX + d, Bt + 0.04, TZ], seg: 8 }); s.cone(SIL[2], [CX + d, Bt + 0.16, TZ], [CX + d, Bt + 0.72 - Math.abs(d) * 0.08, TZ], 0.05, { seg: 4 }); bead(s, VER, CX + d, Bt + 0.74 - Math.abs(d) * 0.08, TZ, 0.035); }
      for (const d of [-1.3, 1.3]) candelabrum(s, CX + d, Bt + 0.04, TZ);
      // napkins dropped on the floor
      for (let k = 0; k < 10; k++) pl.box("#e8e0d4", q() * L, 0.006, -2.4 + q() * 4.8, 0.16, 0.008, 0.16, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, slab, C } = B, n = Math.max(1, Math.round((b - a) / 0.8)), w = (b - a - 0.1) / n;
      // a sideboard (the dais as one too): mahogany, drawers with brass handles, a marble top
      s.box(C[0], (a + b) / 2, (y0 + y) / 2 - 0.03, (zf + zb) / 2 - 0.04, b - a - 0.08, y - y0 - 0.06, zf - zb - 0.1);
      for (let i = 0; i < n; i++) { const x = a + 0.05 + (i + 0.5) * w; s.box(C[1], x, y - 0.24, zf - 0.07, w - 0.08, 0.26, 0.04); bead(s, "#d8b060", x, y - 0.24, zf - 0.04, [0.06, 0.03, 0.03]); s.box(C[1], x, (y0 + y - 0.4) / 2, zf - 0.07, w - 0.08, y - y0 - 0.56, 0.04); }
      s.box("#c9a45a", (a + b) / 2, y - 0.1, zf - 0.03, b - a - 0.04, 0.03, 0.03);
      slab(a - 0.06, b + 0.06, y, C[2], 0.07);
      if (l.h === 1) for (let x = a + 0.4; x < b - 0.2; x += 1.6) silver(s, q, x, y, zb + 0.14, 1 + (Math.round(x * 3) % 2));
    },
    // the centrepiece: a silver tower of three storeys of arcades lit from inside, a cupola, and a gilt star
    // on top that turns; brighter than the hall, as silver is by candlelight
    live(group) {
      const c = new Solid(), st = new Solid();
      c.lathe(SIL[1], [[0.001, 0], [0.8, 0], [0.8, 0.1], [0.66, 0.14], [0.66, 0.3], [0.56, 0.36], [0.56, 0.5], [0.001, 0.5]], { seg: 22 });
      // four turrets round its foot
      for (const [dx, dz] of [[-0.66, -0.3], [0.66, -0.3], [-0.6, 0.36], [0.6, 0.36]]) { c.cyl(SIL[2], [dx, 0.3, dz], [dx, 1.2, dz], 0.1, 0.1, { seg: 10 }); c.box("#fff0c8", dx, 0.8, dz + 0.1, 0.05, 0.22, 0.02, { glow: true }); c.cyl(VER, [dx, 1.2, dz], [dx, 1.25, dz], 0.13, 0.13, { seg: 10 }); c.cone(SIL[0], [dx, 1.25, dz], [dx, 1.6, dz], 0.12, { seg: 8 }); bead(c, VER, dx, 1.63, dz, 0.035); }
      const tier = (y0, r, h, n) => {
        c.cyl("#aab4c2", [0, y0, 0], [0, y0 + h, 0], r * 0.68, r * 0.68, { seg: 16 });
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.3; c.cyl(SIL[2], [Math.cos(a) * r, y0, Math.sin(a) * r * 0.9], [Math.cos(a) * r, y0 + h, Math.sin(a) * r * 0.9], 0.035, 0.035, { seg: 6 }); }
        for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU + 0.3; if (Math.sin(a) > 0.1) c.box("#fff0c8", Math.cos(a) * r * 0.69, y0 + h * 0.5, Math.sin(a) * r * 0.62, 0.08, h * 0.55, 0.02, { r: [0, -a + PI / 2, 0], glow: true }); }
        c.cyl(SIL[0], [0, y0 - 0.04, 0], [0, y0, 0], r + 0.06, r + 0.06, { seg: 20 });
        c.cyl(VER, [0, y0 + h, 0], [0, y0 + h + 0.07, 0], r + 0.08, r + 0.08, { seg: 20 });
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU; bead(c, i % 2 ? VER : SIL[2], Math.cos(a) * (r + 0.04), y0 + h + 0.12, Math.sin(a) * (r + 0.04) * 0.9, 0.04); }
      };
      tier(0.54, 0.54, 0.7, 12); tier(1.38, 0.41, 0.56, 10); tier(2.06, 0.28, 0.44, 8);
      c.lathe(SIL[0], [[0.3, 0], [0.28, 0.1], [0.18, 0.26], [0.06, 0.36], [0.001, 0.38]], { p: [0, 2.58, 0], seg: 16 });
      c.cone(SIL[2], [0, 2.92, 0], [0, 3.26, 0], 0.06, { seg: 8 });
      st.star(VER, 0, 0, -0.02, 0.2, 0.04); bead(st, "#fff0c8", 0, 0, 0.03, 0.05, { glow: true });
      const g = toy(c, "#f2f0f6", "#0a1018"), star = toy(st, "#fff0d8"); star.position.y = 3.44; g.add(star);
      g.position.set(13.2, 1.28, -5.9); g.scale.setScalar(1.1); group.add(g);
      return (f, cx, LEN) => { g.position.x = near(cx, LEN, 13.2); star.rotation.y = f.t * 0.8; };
    },
  },

  /* --------------------------------------------------- 93: The Albertina Bastion */
  albertina: {
    fog: "#1c2850", ground: "#a49e98", sky: [[0, "#060a24"], [0.45, "#121c4c"], [0.8, "#283a78"], [1, "#4f6a98"]], halo: "#ffd496", high: true, ledge: ["#77718a", "#89839e", "#bab2c8"],
    // a lamp of the old town: an iron post, two lanterns hung from its arms
    lamp(s, x, z) {
      s.lathe("#262a48", [[0.001, 0], [0.2, 0], [0.15, 0.1], [0.07, 0.3], [0.001, 0.3]], { p: [x, 0, z], seg: 10 });
      s.cyl("#262a48", [x, 0.3, z], [x, 2.25, z], 0.05, 0.04, { seg: 8 });
      for (const d of [-1, 1]) {
        s.tube("#262a48", [[x, 1.95, z], [x + d * 0.2, 2.12, z], [x + d * 0.36, 2.05, z]], 0.022, { seg: 6 });
        s.cone("#262a48", [x + d * 0.36, 2.02, z], [x + d * 0.36, 2.12, z], 0.13, { seg: 4 });
        s.box("#ffe2a0", x + d * 0.36, 1.86, z, 0.16, 0.26, 0.16, { glow: true });
        s.box("#262a48", x + d * 0.36, 1.71, z, 0.2, 0.04, 0.2);
      }
      bead(s, "#262a48", x, 2.3, z, 0.06);
    },
    build(s, pl, q, { L, under }) {
      const STO = "#dcc290", STO2 = "#c8aa78", WH = "#f2ede0", P0 = 6.6, P1 = 19.8, PZ = -7.3, F = PZ + 1.0, CX = 13.2;
      // the roofs of the city below the bastion, where the palace does not hide them
      const roofs = (z, y0, hh, d, fade, xs) => {
        const cols = ["#9a5250", "#5c5e9e", "#8e5a70", "#4a7a92", "#a06a46"];
        for (const [a, b] of xs) for (let x = a, i = 0; x < b; i++) {
          const w = 1.8 + q() * 1.6, c = mix(cols[(i + Math.round(-z)) % 5], "#141c50", fade), y = y0 + q() * 0.6, h = hh + q() * 0.5;
          s.box(mix("#cfc4d8", "#141c50", 0.3 + fade), x + w / 2, y - 1.6, z, w - 0.1, 3.2, d * 0.8);
          prism(s, c, x + w / 2, y, z, w - 0.04, h, d);
          for (let k = 0; k < Math.max(1, Math.round(w / 1.2)); k++) { const lit = q() < 0.55, wx = x + 0.4 + k * 1.1; if (wx > x + w - 0.3) break; s.box(lit ? LIT[k % 3] : OFF, wx, y - 0.6, z + d * 0.4 + 0.01, 0.3, 0.42, 0.04, { glow: lit }); }
          if (q() < 0.6) { const bx = x + w * (0.25 + q() * 0.5); s.box(mix("#a8605a", "#141c50", fade), bx, y + h * 0.8, z - 0.2, 0.3, 0.7, 0.3); }
          x += w;
        }
      };
      roofs(-10.6, -0.5, 1.1, 2.6, 0.1, [[-1, 7.4], [19.2, 27.4]]); roofs(-14.2, 0.6, 1.3, 2.8, 0.32, [[-1, 8.6], [17.8, 27.4]]);
      // far off, the cathedral's spire and a green dome
      s.box("#2a3070", 3.4, 3.2, -21, 1.6, 6.4, 1.6); s.cone("#2a3070", [3.4, 6.4, -21], [3.4, 13.4, -21], 0.86, { seg: 8 }); s.ball(GOLD, 3.4, 13.5, -21, 0.12);
      for (const y of [2.4, 4.0, 5.4]) s.box("#ffca70", 3.4, y, -20.18, 0.16, 0.4, 0.02, { glow: true });
      s.box("#2a3070", 23.6, 2.4, -22, 3.4, 4.8, 2.4); s.ball("#3a6a78", 23.6, 5.0, -22, [1.6, 1.8, 1.4]); s.cyl("#3a6a78", [23.6, 6.6, -22], [23.6, 7.6, -22], 0.3, 0.16, { seg: 8 });
      // the bastion's edge: a stone balustrade between urns, where the palace is not
      for (const [a, b] of [[-0.2, 6.5], [19.9, 26.6]]) {
        s.box("#a8a0b4", (a + b) / 2, 0.14, -5.6, b - a, 0.28, 0.42); s.box("#c4bccc", (a + b) / 2, 0.92, -5.6, b - a, 0.1, 0.38);
        for (let x = a + 0.12; x < b; x += 0.22) s.lathe("#b8b0c4", [[0.001, 0.28], [0.06, 0.3], [0.09, 0.46], [0.05, 0.62], [0.07, 0.78], [0.05, 0.87], [0.001, 0.87]], { p: [x, 0, -5.6], seg: 6 });
        for (let x = a + 1.3; x < b - 0.4; x += 2.2) { s.box("#a8a0b4", x, 0.5, -5.6, 0.36, 1.0, 0.44); s.lathe("#c4bccc", [[0.001, 0], [0.12, 0], [0.08, 0.06], [0.18, 0.2], [0.14, 0.34], [0.06, 0.38], [0.001, 0.44]], { p: [x, 0.98, -5.6], seg: 10 }); }
      }
      // the palace on the old wall: honey stone, white columns, a slate roof with statues against the sky
      s.box(STO, (P0 + P1) / 2, 2.4, PZ, P1 - P0, 4.8, 2.0);
      for (let y = 0.3; y < 2.0; y += 0.3) s.box(STO2, (P0 + P1) / 2, y, F + 0.01, P1 - P0, 0.04, 0.02);
      s.box(WH, (P0 + P1) / 2, 2.12, F + 0.05, P1 - P0 + 0.1, 0.12, 0.12); s.box(WH, (P0 + P1) / 2, 4.42, F + 0.08, P1 - P0 + 0.2, 0.18, 0.2);
      s.box(STO, (P0 + P1) / 2, 4.78, PZ + 0.3, P1 - P0, 0.56, 1.4);
      for (let x = P0 + 0.2; x < P1 - 0.1; x += 0.26) s.box(STO2, x, 4.8, F - 0.39, 0.12, 0.32, 0.03);
      prism(s, "#3e4a76", (P0 + P1) / 2, 5.06, PZ - 0.1, P1 - P0, 1.2, 1.8);
      for (const x of [P0 + 0.5, P0 + 2.6, 10.4, 16.0, P1 - 2.6, P1 - 0.5]) { s.box(WH, x, 5.12, F - 0.3, 0.3, 0.12, 0.3); s.pill(WH, [x, 5.24, F - 0.3], [x, 5.7, F - 0.3], 0.1); bead(s, WH, x, 5.92, F - 0.3, 0.1); s.pill(WH, [x + 0.08, 5.6, F - 0.26], [x + 0.26, 5.9, F - 0.26], 0.035); }
      for (let x = P0 + 0.65; x < P1 - 0.3; x += 1.1) {
        if (x > 10.8 && x < 15.6) continue;
        const lo = q() < 0.4, hi = q() < 0.5;
        s.box(WH, x, 1.2, F + 0.02, 0.6, 1.0, 0.04); s.box(lo ? LIT[0] : OFF, x, 1.2, F + 0.05, 0.46, 0.86, 0.04, { glow: lo }); s.box(WH, x, 1.2, F + 0.08, 0.03, 0.86, 0.02);
        s.box(WH, x, 3.2, F + 0.02, 0.64, 1.24, 0.04); s.box(hi ? LIT[1] : OFF, x, 3.2, F + 0.05, 0.5, 1.1, 0.04, { glow: hi }); s.box(WH, x, 3.2, F + 0.08, 0.03, 1.1, 0.02); s.box(WH, x, 3.4, F + 0.08, 0.5, 0.03, 0.02);
        if (Math.round(x * 10) % 2) arch(s, WH, x, 3.92, F + 0.08, 0.38, 0.1); else gable(s, WH, x, 3.88, F + 0.08, 0.8, 0.26, 0.1);
        s.box(WH, x, 2.55, F + 0.1, 0.74, 0.07, 0.16);
      }
      // the portico: four white columns, a pediment, and in the middle the tall window with the hare in it
      s.box(STO, CX, 2.4, F + 0.2, 4.8, 4.8, 0.4);
      for (const px of [11.3, 12.3, 14.1, 15.1]) { s.box(WH, px, 0.12, F + 0.55, 0.44, 0.24, 0.44); s.cyl(WH, [px, 0.24, F + 0.55], [px, 4.24, F + 0.55], 0.17, 0.15, { seg: 12 }); s.box(WH, px, 4.32, F + 0.55, 0.42, 0.14, 0.42); }
      s.box(WH, CX, 4.55, F + 0.5, 4.7, 0.34, 0.6);
      gable(s, WH, CX, 4.72, F + 0.5, 4.9, 1.0, 0.5); gable(s, STO2, CX, 4.84, F + 0.76, 4.1, 0.76, 0.04); bead(s, GOLD, CX, 5.12, F + 0.8, [0.26, 0.18, 0.04]);
      s.box(WH, CX, 2.2, F + 0.42, 1.74, 2.6, 0.06); arch(s, WH, CX, 3.5, F + 0.42, 0.87, 0.06);
      s.box("#ffcf7e", CX, 2.2, F + 0.45, 1.46, 2.4, 0.03, { glow: true }); arch(s, "#ffcf7e", CX, 3.4, F + 0.45, 0.73, 0.03, { glow: true });
      for (const d of [-1, 1]) { s.box("#a83a4a", CX + d * 0.62, 2.4, F + 0.5, 0.22, 2.1, 0.04); bead(s, "#d8b060", CX + d * 0.62, 1.7, F + 0.54, 0.05); }
      s.box(WH, CX, 0.95, F + 0.6, 1.9, 0.1, 0.36);
      // orange trees in tubs on the terrace, where nothing walks above
      for (const x of [8.7, 16.9]) if (!under(x)) { s.box("#2f5a52", x, 0.3, -5.0, 0.56, 0.6, 0.56); s.box("#c9a45a", x, 0.58, -5.0, 0.6, 0.05, 0.6); s.cyl("#5a3a28", [x, 0.6, -5.0], [x, 1.2, -5.0], 0.04, 0.035, { seg: 6 }); for (let k = 0; k < 6; k++) bead(s, ["#2f6e46", "#3a804f", "#27603d"][k % 3], x + (q() - 0.5) * 0.5, 1.4 + q() * 0.4, -5.0 + (q() - 0.5) * 0.3, 0.26); for (let k = 0; k < 6; k++) bead(s, "#f29a2e", x + (q() - 0.5) * 0.6, 1.3 + q() * 0.5, -4.78, 0.05); }
      for (let k = 0; k < 18; k++) pl.box("#5a6aa0", q() * L, 0.006, -2.6 + q() * 5.2, 0.3 + q() * 0.5, 0.006, 0.12 + q() * 0.14);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, slab, block, C } = B;
      // the ramparts: heavy blocks of the old wall, a cordon, a coping; on the palace terrace a balustrade
      block(a, b, y0, y - 0.06);
      s.box(C[1], (a + b) / 2, y0 + (y - y0) * 0.5, zf - 0.02, b - a, 0.06, 0.06);
      slab(a - 0.06, b + 0.06, y, C[2], 0.1);
      if (l.h === 2) {
        for (let x = a + 0.12; x < b; x += 0.22) s.lathe(C[2], [[0.001, 0], [0.05, 0], [0.07, 0.12], [0.04, 0.24], [0.05, 0.3], [0.001, 0.3]], { p: [x, y, zb + 0.08], seg: 6 });
        s.box(C[2], (a + b) / 2, y + 0.33, zb + 0.08, b - a, 0.06, 0.12);
      }
    },
    // the hare in the window: now and then an ear turns
    live(group) {
      const body = new Solid(), ears = new Solid(), BR = "#b8783e", BR2 = "#9a6232", CRM = "#f0d8b0";
      body.ball(BR, 0, 0.42, 0, [0.42, 0.36, 0.3]);
      body.ball(BR2, -0.22, 0.32, -0.04, [0.26, 0.28, 0.24]);
      body.ball(CRM, 0.1, 0.4, 0.2, [0.22, 0.26, 0.1]);
      body.ball(BR, 0.16, 0.92, 0.08, [0.25, 0.22, 0.22]);
      bead(body, CRM, 0.3, 0.84, 0.24, [0.11, 0.08, 0.06]); bead(body, "#d86a7a", 0.34, 0.9, 0.29, 0.035);
      for (const dz of [-0.12, 0.12]) { bead(body, "#1a1008", 0.24 + (dz > 0 ? 0.04 : 0), 0.98, 0.16 + dz * 0.5, [0.045, 0.05, 0.03]); bead(body, "#ffffff", 0.255 + (dz > 0 ? 0.04 : 0), 1.0, 0.185 + dz * 0.5, 0.012, { glow: true }); }
      for (const d of [-1, 1]) body.cyl("#f4ecdc", [0.32, 0.86, 0.28], [0.32 + 0.22, 0.86 + d * 0.04, 0.32], 0.004, 0.004, { seg: 3 });
      for (const dz of [-0.1, 0.12]) { body.pill(BR, [0.2, 0.36, 0.16 + dz], [0.26, 0.06, 0.2 + dz], 0.06); bead(body, CRM, 0.29, 0.03, 0.22 + dz, [0.08, 0.04, 0.06]); }
      bead(body, BR2, -0.3, 0.05, 0.12, [0.2, 0.06, 0.1]);
      bead(body, "#fbf4e8", -0.44, 0.34, -0.02, 0.1);
      for (const dz of [-0.09, 0.09]) { ears.pill(BR, [0, 0, dz], [-0.05 + dz * 0.6, 0.56, dz * 1.6], 0.06); ears.box("#e0a0a8", -0.02 + dz * 0.3, 0.3, dz * 1.3 + 0.05, 0.05, 0.4, 0.02, { r: [0, 0, 0.05 - dz] }); bead(ears, "#2a1a10", -0.05 + dz * 0.6, 0.6, dz * 1.6, [0.05, 0.04, 0.05]); }
      const g = toy(body, "#e8e0d8"), e = toy(ears, "#e8e0d8"); e.position.set(0.12, 1.1, 0.06); g.add(e);
      g.position.set(13.2, 1.0, -5.95); g.scale.setScalar(1.15); group.add(g);
      return (f, cx, LEN) => { g.position.x = near(cx, LEN, 13.2); const k = f.t % 5.2; e.rotation.x = k < 0.5 ? Math.sin(k * TAU * 2) * 0.22 : 0; e.rotation.z = Math.sin(f.t * 0.6) * 0.05; };
    },
  },

  /* --------------------------------------------------- 94: The Opera Roof */
  operaroof: {
    fog: "#262046", ground: "#8a9698", sky: [[0, "#08081f"], [0.45, "#16163f"], [0.8, "#342a62"], [1, "#6c4e72"]], halo: "#ffd6a0", high: true, ledge: ["#c4b8a2", "#d6ccb8", "#5ea492"],
    // a bronze lamp standard with three globes
    lamp(s, x, z) {
      const [B, B2] = BRONZE;
      s.lathe(B, [[0.001, 0], [0.22, 0], [0.18, 0.1], [0.08, 0.2], [0.06, 0.5], [0.001, 0.5]], { p: [x, 0, z], seg: 10 });
      s.cyl(B, [x, 0.5, z], [x, 2.0, z], 0.05, 0.04, { seg: 8 }); bead(s, B2, x, 1.1, z, [0.08, 0.05, 0.08]);
      for (const d of [-1, 0, 1]) {
        const gx = x + d * 0.3, gy = d ? 1.98 : 2.2;
        if (d) s.tube(B, [[x, 1.86, z], [x + d * 0.18, 1.9, z], [gx, gy - 0.12, z]], 0.02, { seg: 6 });
        s.cyl(B2, [gx, gy - 0.14, z], [gx, gy - 0.08, z], 0.06, 0.04, { seg: 8 });
        bead(s, "#fff0c8", gx, gy, z, 0.13, { glow: true });
      }
    },
    build(s, pl, q, { L, under }) {
      const CU = "#4f9c8c", CU2 = "#6ab8a4", STN = "#d6ccb8", STN2 = "#bfb4a0";
      // a stone parapet at the foot of the copper roof
      s.box(STN2, L / 2, 0.3, -5.6, L, 0.6, 0.5); s.box(STN, L / 2, 0.62, -5.6, L, 0.08, 0.6);
      // the copper roof rising behind, its standing seams, round windows lit in dormers
      s.box(CU, L / 2, 1.7, -7.5, L, 0.14, 4.6, { r: [0.6, 0, 0] });
      for (let x = 0.25; x < L; x += 0.5) s.box(CU2, x, 1.72, -7.5, 0.05, 0.2, 4.6, { r: [0.6, 0, 0] });
      s.box("#3d8070", L / 2, 3.02, -9.42, L, 0.14, 0.34);
      for (let x = 1.1; x < L; x += 2.2) { s.cone(GOLD, [x, 3.08, -9.42], [x, 3.5, -9.42], 0.07, { seg: 6 }); bead(s, GOLD, x, 3.54, -9.42, 0.05); }
      for (let x = 2.2; x < L; x += 4.4) {
        const lit = q() < 0.8;
        s.box(STN, x, 1.95, -7.25, 0.72, 0.62, 0.5); s.add(new T.CylinderGeometry(0.36, 0.36, 0.56, 12, 1, false, -PI / 2, PI), CU, { p: [x, 2.26, -7.25], r: [0, 0, PI / 2] });
        s.add(new T.CircleGeometry(0.2, 14), lit ? LIT[0] : OFF, { p: [x, 1.95, -6.99], glow: lit }); s.ring(STN2, x, 1.95, -6.98, 0.22, 0.04);
      }
      // chimneys on the slope, copper hats
      for (const [x, h] of [[6.8, 3.2], [20.4, 3.0]]) { s.box("#a8806e", x, h / 2 + 0.6, -8.1, 0.56, h, 0.5); s.box(STN, x, h + 0.66, -8.1, 0.66, 0.1, 0.6); s.cone(CU, [x, h + 0.7, -8.1], [x, h + 1.0, -8.1], 0.36, { seg: 4 }); }
      // the stage house far behind: a high gable, and the golden lyre on it; the hall's vault beside it
      s.box("#9e9488", 19.4, 3.6, -13.5, 9.6, 7.2, 3); prism(s, "#3f8474", 19.4, 7.2, -13.5, 9.8, 2.3, 3.2);
      for (let x = 15.6; x < 23.4; x += 1.2) { const lit = q() < 0.4; s.box(lit ? LIT[2] : OFF, x, 5.6, -11.98, 0.36, 0.7, 0.04, { glow: lit }); }
      s.add(new T.TorusGeometry(0.5, 0.08, 6, 16, PI), GOLD, { p: [19.4, 9.9, -12.0] }); for (const d of [-0.2, 0, 0.2]) s.cyl(GOLD, [19.4 + d, 9.5, -12.0], [19.4 + d, 10.2, -12.0], 0.02, 0.02, { seg: 4 }); s.box(GOLD, 19.4, 9.5, -12.0, 1.0, 0.08, 0.08);
      s.box("#a49a8e", 7.6, 2.6, -12.6, 10.4, 5.2, 3.6); s.add(new T.CylinderGeometry(1.9, 1.9, 10.4, 20, 1, false, -PI / 2, PI), "#468a7a", { p: [7.6, 5.2, -12.6], r: [0, 0, PI / 2] });
      for (let x = 3.4; x < 12; x += 1.4) { const lit = q() < 0.5; s.box(lit ? LIT[0] : OFF, x, 3.8, -10.78, 0.4, 0.9, 0.04, { glow: lit }); arch(s, lit ? LIT[0] : OFF, x, 4.25, -10.78, 0.2, 0.04, { glow: lit }); }
      // far off, the cathedral's spire over the city
      s.box("#2a2c66", 2.2, 3.4, -24, 1.8, 6.8, 1.8); s.cone("#2a2c66", [2.2, 6.8, -24], [2.2, 14.0, -24], 0.9, { seg: 8 }); s.box("#ffca70", 2.2, 4.6, -23.08, 0.2, 0.5, 0.02, { glow: true });
      // the flag on its pole
      s.cyl("#3a3a5a", [25.0, 3.0, -9.4], [25.0, 6.2, -9.4], 0.035, 0.03, { seg: 6 }); bead(s, GOLD, 25.0, 6.24, -9.4, 0.06);
      for (const [k, c] of [[0, "#c8303e"], [1, "#f2ece0"], [2, "#c8303e"]]) s.box(c, 25.5, 5.95 - k * 0.2, -9.4, 0.9, 0.2, 0.03, { r: [0, 0.15, 0] });
      // the two winged horses with their riders, on plinths at the roof's edge, looking out over the city
      for (const [x, f] of [[11.5, -1], [14.9, 1]]) { s.box(STN2, x, 0.65, -6.2, 1.1, 1.3, 0.9); s.box(STN, x, 1.34, -6.2, 1.2, 0.1, 1.0); s.box("#5a9a84", x, 0.14, -6.2, 1.2, 0.28, 1.0); s.box(GOLD, x, 0.8, -5.74, 0.5, 0.2, 0.02); pegasus(s, x - f * 0.1, 1.38, -6.2, f); }
      // vents on the walkway where nothing walks above
      for (const x of [9.0, 16.6]) if (!under(x)) { s.cyl("#6a7a80", [x, 0, -4.9], [x, 0.6, -4.9], 0.16, 0.16, { seg: 10 }); s.cone(CU, [x, 0.6, -4.9], [x, 0.86, -4.9], 0.28, { seg: 10 }); }
      for (let k = 0; k < 20; k++) pl.box("#6aa894", q() * L, 0.006, -2.6 + q() * 5.2, 0.2 + q() * 0.4, 0.006, 0.08 + q() * 0.1);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, slab, C } = B;
      // the cornice: pale stone, pilaster strips, round windows lit between them, modillions, a copper top
      s.box(C[0], (a + b) / 2, (y0 + y) / 2 - 0.06, (zf + zb) / 2, b - a - 0.04, y - y0 - 0.12, zf - zb - 0.04);
      for (let x = a + 0.1; x < b; x += 0.9) s.box(C[1], x, (y0 + y) / 2 - 0.06, zf, 0.16, y - y0 - 0.2, 0.04);
      for (let x = a + 0.55; x < b - 0.3; x += 0.9) { const lit = q() < 0.5; s.add(new T.CircleGeometry(0.15, 12), lit ? LIT[1] : OFF, { p: [x, y0 + (y - y0) * 0.45, zf + 0.01], glow: lit }); s.ring(C[1], x, y0 + (y - y0) * 0.45, zf + 0.01, 0.16, 0.03); }
      for (let x = a + 0.12; x < b; x += 0.3) s.box(C[1], x, y - 0.2, zf + 0.04, 0.1, 0.08, 0.1);
      s.box(C[1], (a + b) / 2, y - 0.1, zf + 0.04, b - a + 0.1, 0.1, 0.12);
      slab(a - 0.06, b + 0.06, y, C[2], 0.08);
    },
  },

  /* --------------------------------------------------- 95: The Golden Fiddler */
  fiddler: {
    fog: "#1a2c40", ground: "#b8aa8e", sky: [[0, "#050a20"], [0.45, "#0e1a44"], [0.8, "#1e3466"], [1, "#3f5a84"]], halo: "#fff0c4", near: "#24503c", ledge: ["#c2beb4", "#d6d2c8", "#eeeae0"],
    // a park lamp: a green iron post, a white globe
    lamp(s, x, z) {
      s.lathe("#24463a", [[0.001, 0], [0.2, 0], [0.14, 0.1], [0.06, 0.34], [0.001, 0.34]], { p: [x, 0, z], seg: 10 });
      s.cyl("#24463a", [x, 0.34, z], [x, 1.96, z], 0.045, 0.035, { seg: 8 }); bead(s, "#24463a", x, 1.0, z, [0.07, 0.04, 0.07]);
      s.cyl("#24463a", [x, 1.96, z], [x, 2.04, z], 0.08, 0.12, { seg: 10 });
      bead(s, "#fff4d8", x, 2.24, z, 0.2, { glow: true });
      s.cone("#24463a", [x, 2.4, z], [x, 2.52, z], 0.08, { seg: 8 });
    },
    build(s, pl, q, { L, under }) {
      const M = "#f2efe6", M2 = "#dedad0", AX = 13.2, AZ = -7.0;
      // lawns behind the path, a stone kerb
      s.box("#3a7a52", L / 2, 0.012, -8.0, L + 0.1, 0.02, 8.2);
      s.box("#a8a294", L / 2, 0.05, -3.92, L, 0.1, 0.14);
      // the trees of the park, the arch between them
      for (let x = 0.8; x < L; x += 2.3 + q() * 0.6) {
        const z = -9.2 - q() * 2.4, h = 3.6 + q() * 1.6;
        if (Math.abs(x - AX) < 2.4) { oak(s, q, x, z - 1.2, h + 0.8, ["#2a5e48", "#34704f", "#22543e", "#3f7c56"]); continue; }
        oak(s, q, x, z, h, ["#2a5e48", "#34704f", "#22543e", "#3f7c56"]);
      }
      willow(s, q, 23.8, -7.6, 3.6, true);
      // white statues on plinths along the lawn
      for (const x of [6.0, 20.6]) { s.box(M2, x, 0.6, -7.2, 0.6, 1.2, 0.6); s.box(M, x, 1.24, -7.2, 0.7, 0.08, 0.7); s.pill(M, [x, 1.3, -7.2], [x, 2.1, -7.2], 0.16); bead(s, M, x, 2.38, -7.2, 0.15); s.pill(M, [x + 0.1, 2.0, -7.1], [x + 0.36, 2.4, -7.0], 0.05); s.cone(M2, [x, 1.3, -7.2], [x, 1.9, -7.2], 0.3, { seg: 8 }); }
      // the fountain
      const FX = 18.0, FZ = -6.4;
      s.lathe("#b8b4aa", [[0.001, 0], [1.0, 0], [1.04, 0.3], [0.9, 0.32], [0.001, 0.2]], { p: [FX, 0, FZ], seg: 22 });
      s.cyl("#5a8ab8", [FX, 0.22, FZ], [FX, 0.27, FZ], 0.88, 0.88, { seg: 22 });
      s.lathe("#c8c4ba", [[0.14, 0.25], [0.1, 0.8], [0.5, 0.9], [0.08, 1.0], [0.06, 1.3], [0.001, 1.4]], { p: [FX, 0, FZ], seg: 16 });
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; s.cyl("#bfe4ff", [FX + Math.cos(a) * 0.45, 0.88, FZ + Math.sin(a) * 0.45], [FX + Math.cos(a) * 0.7, 0.3, FZ + Math.sin(a) * 0.7], 0.012, 0.02, { seg: 4, glow: true }); }
      // the pond, where the path opens: water, a stone rim, two toy ducks
      const PX = 26.2, PZ = -5.5;
      s.add(new T.CylinderGeometry(1, 1, 0.06, 28), "#b8b4aa", { p: [PX, 0.02, PZ], s: [1.8, 1, 0.95] });
      s.add(new T.CylinderGeometry(1, 1, 0.06, 28), "#2a5488", { p: [PX, 0.05, PZ], s: [1.66, 1, 0.84] });
      for (let k = 0; k < 6; k++) s.box("#cfe0ff", PX - 1.1 + q() * 2.2, 0.085, PZ - 0.5 + q() * 1.0, 0.3 + q() * 0.4, 0.006, 0.03, { glow: true });
      for (const [dx, dz, f] of [[-0.5, 0.2, 1], [0.6, -0.2, -1]]) { bead(s, "#f4f0e4", PX + dx, 0.16, PZ + dz, [0.16, 0.1, 0.11]); bead(s, "#2f7a5a", PX + dx + f * 0.12, 0.3, PZ + dz, 0.07); s.cone("#f2a82e", [PX + dx + f * 0.17, 0.3, PZ + dz], [PX + dx + f * 0.27, 0.29, PZ + dz], 0.03, { seg: 4 }); }
      for (let k = 0; k < 5; k++) s.add(new T.CylinderGeometry(0.12, 0.12, 0.01, 8), "#3f8a4a", { p: [PX - 1 + q() * 2, 0.09, PZ - 0.4 + q() * 0.8] });
      // benches where nothing walks above
      for (const x of [8.55, 16.9]) if (!under(x, -0.8)) { s.box("#5a3a28", x, 0.42, -4.9, 0.8, 0.06, 0.3); s.box("#5a3a28", x, 0.66, -5.06, 0.8, 0.3, 0.04); for (const d of [-0.34, 0.34]) s.box("#24463a", x + d, 0.22, -4.94, 0.05, 0.44, 0.34); }
      // the marble arch: two piers, a round arch with dancers in relief round it, the wall it frames, steps up to it
      for (let k = 0; k < 3; k++) s.box(k % 2 ? M2 : M, AX, 0.15 + k * 0.3, AZ + 0.8 - k * 0.24, 4.6 - k * 0.3, 0.3, 1.2);
      const SP = 3.95;
      s.box(M2, AX, (0.9 + SP) / 2, AZ - 0.25, 3.4, SP - 0.9, 0.3); arch(s, M2, AX, SP, AZ - 0.25, 1.7, 0.3);
      for (const d of [-1, 1]) { s.box(M, AX + d * 1.95, SP / 2, AZ, 0.7, SP, 0.7); s.box(M2, AX + d * 1.95, SP + 0.02, AZ, 0.82, 0.24, 0.82); s.box(M2, AX + d * 1.95, 0.95, AZ, 0.82, 0.2, 0.82); }
      s.add(new T.TorusGeometry(1.95, 0.34, 10, 28, PI), M, { p: [AX, SP, AZ] });
      s.add(new T.TorusGeometry(1.62, 0.06, 6, 24, PI), M2, { p: [AX, SP, AZ + 0.12] });
      for (let k = 0; k < 9; k++) { const a = 0.18 + (k / 8) * (PI - 0.36), px = AX + Math.cos(a) * 1.95, py = SP + Math.sin(a) * 1.95; s.pill("#fbf8f0", [px, py - 0.14, AZ + 0.32], [px + Math.cos(a) * 0.04, py + 0.1, AZ + 0.32], 0.07); bead(s, "#fbf8f0", px + Math.cos(a) * 0.06, py + 0.22, AZ + 0.32, 0.07); }
      bead(s, GOLD, AX, SP + 2.16, AZ + 0.2, [0.3, 0.2, 0.08]);
      // relief swirls on the wall behind him, couples dancing round them
      for (let k = 0; k < 2; k++) { const d = k ? 1 : -1; s.tube("#f6f2ea", [[AX + d * 1.5, 1.6, AZ - 0.08], [AX + d * 1.1, 2.5, AZ - 0.08], [AX + d * 1.4, 3.4, AZ - 0.08], [AX + d * 0.9, 4.4, AZ - 0.08], [AX + d * 0.2, 5.0, AZ - 0.08]], 0.05, { seg: 20 }); for (const y of [2.2, 3.3, 4.3]) { s.pill("#fbf8f0", [AX + d * 1.2, y - 0.2, AZ - 0.04], [AX + d * 1.2, y + 0.12, AZ - 0.04], 0.08); bead(s, "#fbf8f0", AX + d * 1.2, y + 0.26, AZ - 0.04, 0.07); } }
      // the plinth he stands on
      s.box(M, AX, 1.3, AZ + 0.45, 1.0, 0.8, 0.8); s.box(M2, AX, 1.74, AZ + 0.45, 1.1, 0.1, 0.9); s.box(GOLD, AX, 1.3, AZ + 0.86, 0.5, 0.18, 0.02);
      // flowerbeds before the arch
      for (const d of [-1, 1]) for (let k = 0; k < 7; k++) bead(s, ["#e8607a", "#f2c84a", "#f4f0ff", "#b878e0"][(k + (d > 0 ? 2 : 0)) % 4], AX + d * (2.6 + k * 0.16), 0.14, AZ + 1.3 + (k % 2) * 0.16, 0.1);
      for (let k = 0; k < 20; k++) pl.box("#8a7e66", q() * L, 0.006, -2.6 + q() * 5.2, 0.12 + q() * 0.2, 0.006, 0.08 + q() * 0.1, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, slab, C } = B;
      // white marble terraces: a plinth band, panels, a moulded top; urns of flowers at the ends
      s.box(C[0], (a + b) / 2, (y0 + y) / 2 - 0.04, (zf + zb) / 2, b - a, y - y0 - 0.08, zf - zb - 0.02);
      for (let x = a + 0.5; x < b - 0.3; x += 1.0) s.box(C[1], x, (y0 + y) / 2 - 0.04, zf + 0.0, 0.7, (y - y0) * 0.5, 0.03);
      s.box(C[1], (a + b) / 2, y0 + 0.08, zf + 0.01, b - a, 0.12, 0.04);
      s.box(C[1], (a + b) / 2, y - 0.1, zf + 0.03, b - a + 0.06, 0.08, 0.08);
      slab(a - 0.05, b + 0.05, y, C[2], 0.08);
      for (const x of [a + 0.22, b - 0.22]) { s.lathe(C[2], [[0.001, 0], [0.1, 0], [0.06, 0.06], [0.14, 0.18], [0.1, 0.28], [0.001, 0.3]], { p: [x, y, zb + 0.14], seg: 10 }); for (let j = 0; j < 4; j++) bead(s, ["#e8607a", "#f2c84a", "#3f8a4a", "#b878e0"][j], x + (j - 1.5) * 0.06, y + 0.34 + (j % 2) * 0.05, zb + 0.14, 0.07); }
    },
    // the golden fiddler on his plinth, under the arch; notes rise from his fiddle and fade
    live(group) {
      const c = new Solid(), G = "#f6c84a", G2 = "#dca232", G3 = "#ffe48e";
      for (const [dx, dz] of [[-0.1, -0.04], [0.11, 0.08]]) { bead(c, G2, dx, 0.04, dz + 0.06, [0.08, 0.05, 0.12]); c.pill(G, [dx, 0.08, dz], [dx * 0.8, 0.7, dz * 0.5], 0.075); }
      c.lathe(G, [[0.001, 0.62], [0.24, 0.66], [0.2, 0.9], [0.19, 1.2], [0.24, 1.34], [0.001, 1.38]], { seg: 14 });
      for (const d of [-1, 1]) c.box(G2, d * 0.1, 0.62, -0.17, 0.12, 0.62, 0.04, { r: [0.12, 0, d * 0.08] });
      c.box(G3, 0, 1.18, 0.2, 0.12, 0.3, 0.03); bead(c, G3, 0, 1.3, 0.22, [0.06, 0.04, 0.03]);
      c.ball(G, 0.02, 1.55, 0.02, 0.17); c.ball(G2, 0.0, 1.6, -0.04, [0.18, 0.15, 0.17]); bead(c, G2, 0.0, 1.63, 0.1, [0.13, 0.05, 0.08]);
      for (const d of [-1, 1]) bead(c, G2, d * 0.155, 1.49, 0.04, [0.03, 0.08, 0.04]);
      bead(c, G3, 0.03, 1.53, 0.18, [0.035, 0.04, 0.04]);
      // the fiddle under his chin, the left arm holding its neck, the bow raised in the right
      c.ball(G2, -0.24, 1.34, 0.18, [0.17, 0.08, 0.07], { r: [0, -0.5, -0.35] }); c.box(G2, -0.46, 1.42, 0.3, 0.26, 0.04, 0.04, { r: [0, -0.5, -0.35] });
      c.pill(G, [-0.18, 1.3, 0.0], [-0.34, 1.12, 0.22], 0.06); c.pill(G, [-0.34, 1.12, 0.22], [-0.5, 1.4, 0.34], 0.055);
      c.pill(G, [0.2, 1.3, 0.0], [0.42, 1.16, 0.16], 0.06); c.pill(G, [0.42, 1.16, 0.16], [0.14, 1.38, 0.3], 0.055);
      c.cyl(G3, [0.36, 1.62, 0.32], [-0.36, 1.2, 0.28], 0.012, 0.012, { seg: 4 });
      c.box(G3, -0.05, 1.42, 0.12, 0.02, 0.24, 0.02, { r: [0, 0, 0.6], glow: true });
      const g = toy(c, "#fff6e4", "#2a1a08", 0.02, { emissive: "#7a5210" }); g.position.set(13.2, 1.79, -6.55); g.scale.setScalar(1.3); group.add(g);
      // a floodlight's warm glow on the marble behind him
      const glow = new T.Sprite(new T.SpriteMaterial({ map: sprite(), color: "#ffc860", transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false }));
      glow.scale.set(3.6, 4.4, 1); glow.position.set(13.2, 3.0, -6.85); group.add(glow);
      // the notes
      const head = new T.SphereGeometry(0.06, 8, 6), stem = new T.BoxGeometry(0.016, 0.18, 0.016), notes = [];
      for (let i = 0; i < 5; i++) { const m = new T.MeshBasicMaterial({ color: "#ffe08a", transparent: true, depthWrite: false, toneMapped: false }), n = new T.Group(), h = new T.Mesh(head, m), st = new T.Mesh(stem, m); h.scale.set(1.2, 0.85, 0.6); st.position.set(0.06, 0.09, 0); n.add(h, st); n.userData.k = i / 5; group.add(n); notes.push(n); }
      return (f, cx, LEN) => {
        const x = near(cx, LEN, 13.2); g.position.x = glow.position.x = x;
        for (const n of notes) { const p = (f.t * 0.3 + n.userData.k) % 1; n.position.set(x - 0.75 + Math.sin(p * 6 + n.userData.k * 9) * 0.25 - p * 0.5, 3.75 + p * 1.5, -6.1); n.children[0].material.opacity = Math.sin(p * PI) * 0.9; n.rotation.z = Math.sin(p * 5) * 0.3; }
      };
    },
  },
};

export const GROUND5 = {
  // a parquet of honey boards, every square turned from its neighbours, waxed till it shines
  ballroom: (x, N, q) => {
    const n = 4, w = N / n, k = 6, b = w / k;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      for (let m = 0; m < k; m++) { x.fillStyle = ["#c89a62", "#b88a54", "#d4a86e", "#bf9058"][Math.floor(q() * 4)]; if ((i + j) % 2) x.fillRect(i * w + m * b + 1, j * w + 1, b - 2, w - 2); else x.fillRect(i * w + 1, j * w + m * b + 1, w - 2, b - 2); }
      x.strokeStyle = "rgba(90,52,24,.6)"; x.lineWidth = 3; x.strokeRect(i * w + 1.5, j * w + 1.5, w - 3, w - 3);
    }
    x.fillStyle = "rgba(255,240,210,.16)"; for (let i = 0; i < 14; i++) { x.beginPath(); x.ellipse(q() * N, q() * N, 30 + q() * 50, 6 + q() * 8, -0.5, 0, TAU); x.fill(); }
  },
  // pale marble, veined, with green diamonds let into it
  silverhall: (x, N, q) => {
    x.fillStyle = "#dcdcd6"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 60; i++) { x.strokeStyle = "rgba(140,150,150,.25)"; x.lineWidth = 1 + q() * 2; x.beginPath(); let px = q() * N, py = q() * N; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (q() - 0.5) * 80; py += (q() - 0.5) * 80; x.lineTo(px, py); } x.stroke(); }
    const n = 4, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const cx = i * w + w / 2, cy = j * w + w / 2, r = w * 0.22;
      x.fillStyle = "#3f6a68"; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.closePath(); x.fill();
      x.strokeStyle = "rgba(200,170,100,.5)"; x.lineWidth = 2; x.stroke(); x.strokeStyle = "rgba(90,100,100,.35)"; x.strokeRect(i * w, j * w, w, w);
    }
  },
  // big stone flags on the bastion, wet, the sky lying in puddles
  albertina: (x, N, q) => {
    x.fillStyle = "#8e8a88"; x.fillRect(0, 0, N, N);
    const R = 6, h = N / R;
    for (let r = 0; r < R; r++) { let px = -(r % 2) * 40; while (px < N) { const w = 70 + q() * 50; x.fillStyle = mix("#aaa49c", "#7e7a7c", q()); x.fillRect(px + 2, r * h + 2, w - 4, h - 4); x.fillStyle = "rgba(170,190,230,.12)"; x.fillRect(px + 6, r * h + 6, w - 14, 4); px += w; } }
    for (let i = 0; i < 16; i++) { x.fillStyle = "rgba(120,150,210,.22)"; x.beginPath(); x.ellipse(q() * N, q() * N, 16 + q() * 30, 6 + q() * 10, 0, 0, TAU); x.fill(); }
  },
  // the lead of the roof walk, in strips with raised seams, green where the copper ran
  operaroof: (x, N, q) => {
    x.fillStyle = "#7c8a8c"; x.fillRect(0, 0, N, N);
    const n = 8, w = N / n;
    for (let i = 0; i < n; i++) { x.fillStyle = mix("#8a9898", "#6a7a7e", q()); x.fillRect(i * w + 3, 0, w - 6, N); x.fillStyle = "#4a5a5e"; x.fillRect(i * w - 2, 0, 4, N); x.fillStyle = "rgba(255,255,255,.18)"; x.fillRect(i * w + 2, 0, 2, N); }
    for (let j = 0; j < 6; j++) { x.fillStyle = "rgba(40,50,56,.4)"; x.fillRect(0, (j * N) / 6, N, 2); }
    for (let i = 0; i < 40; i++) { x.fillStyle = "rgba(90,170,150,.22)"; x.beginPath(); x.ellipse(q() * N, q() * N, 10 + q() * 26, 4 + q() * 8, 0, 0, TAU); x.fill(); }
  },
  // the gravel of the park's walks
  fiddler: (x, N, q) => {
    x.fillStyle = "#b4a68a"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 2400; i++) { x.fillStyle = ["rgba(120,108,86,.45)", "rgba(220,210,186,.5)", "rgba(150,138,112,.4)", "rgba(96,90,80,.4)"][i % 4]; x.beginPath(); x.ellipse(q() * N, q() * N, 1.5 + q() * 3.5, 1 + q() * 2.4, q() * 3, 0, TAU); x.fill(); }
  },
};
