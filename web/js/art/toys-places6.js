// LAMPLIT TOYS, the places of levels 96 to 100: The Concert House, Schubert's Birth House, Haydn's House,
// The Papageno Gate and The Golden Hall. Merged into toys-places.js.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";
import { burstsBehind } from "./toys-places9.js";

const GOLD = "#f2bd3f", LIT = ["#ffd27a", "#ffbf5e", "#ffe0a0"], OFF = "#12142e";
// the concert house's tall windows, between its pilasters
const WINDOWS = [[1.5, 5.3], [5.9, 9.7], [10.3, 14.1], [14.7, 18.1]];
// a small round thing, far cheaper than a whole ball
const BEAD = new T.SphereGeometry(1, 10, 7);
const bead = (s, col, x, y, z, r, o = {}) => s.add(BEAD, col, { p: [x, y, z], s: Array.isArray(r) ? r : [r, r, r], ...o });
const stoneWall = (s, q, x0, x1, y0, y1, z, d, a, b) => {
  s.box(a, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, d);
  for (let y = y0 + 0.14; y < y1 - 0.1; y += 0.28)
    for (let x = x0 + 0.22 + ((Math.round(y * 7)) % 2) * 0.14; x < x1 - 0.18; x += 0.44)
      if (q() < 0.72) s.box(q() < 0.5 ? b : mix(a, "#10122e", 0.24), x, y, z + d / 2, 0.36, 0.2, 0.04);
};
// a flat of organ pipes standing on y, the tallest in the middle (or at the ends: cup), each with its mouth;
// shine: a lit streak down each, where the lamps catch it
const pipes = (s, x, y, z, n, gap, r, h0, dh, col, mouth, cup = false, shine = null) => {
  for (let i = 0; i < n; i++) {
    const k = Math.abs(i - (n - 1) / 2), h = cup ? h0 + k * dh : h0 - k * dh, px = x + (i - (n - 1) / 2) * gap;
    s.cyl(i % 2 ? col : mix(col, "#ffffff", 0.18), [px, y, z], [px, y + h, z], r, r, { seg: 8 });
    s.cone(col, [px, y, z], [px, y - r * 2.4, z], r, { seg: 8 });
    s.box(mouth, px, y + Math.min(0.5, h * 0.14), z + r * 0.86, r * 1.1, r * 1.5, 0.03);
    if (shine) s.box(shine, px - r * 0.3, y + h * 0.6, z + r * 1.02, r * 0.3, h * 0.64, 0.01, { glow: true });
  }
};
// a golden maiden, h tall, holding up whatever is above her on her head and both hands
const maiden = (s, x, y0, z, h, col, deep) => {
  s.box(deep, x, y0 + h * 0.035, z, h * 0.26, h * 0.07, h * 0.2);
  s.lathe(col, [[0.001, 0], [h * 0.12, 0], [h * 0.105, h * 0.12], [h * 0.08, h * 0.34], [h * 0.07, h * 0.5], [h * 0.09, h * 0.6], [0.001, h * 0.64]], { p: [x, y0 + h * 0.07, z], seg: 10 });
  for (const d of [-1, 1]) s.box(deep, x + d * h * 0.045, y0 + h * 0.36, z + h * 0.07, h * 0.02, h * 0.5, h * 0.02, { r: [0, 0, d * 0.06] });
  bead(s, col, x, y0 + h * 0.74, z, [h * 0.09, h * 0.07, h * 0.065]);
  bead(s, col, x, y0 + h * 0.84, z + h * 0.01, h * 0.055);
  bead(s, deep, x, y0 + h * 0.855, z - h * 0.03, [h * 0.06, h * 0.05, h * 0.05]);
  for (const d of [-1, 1]) s.cyl(col, [x + d * h * 0.085, y0 + h * 0.76, z], [x + d * h * 0.07, y0 + h * 0.94, z], h * 0.02, h * 0.016, { seg: 6 });
  s.cyl(col, [x, y0 + h * 0.9, z], [x, y0 + h, z], h * 0.07, h * 0.11, { seg: 10 });
  s.box(deep, x, y0 + h - h * 0.012, z, h * 0.26, h * 0.024, h * 0.2);
};
// a little bird: body, head, beak, a tail and wings, facing +x
const bird = (s, col, x, y, z, k = 1, belly = "#fff0b0") => {
  bead(s, col, x, y, z, [0.09 * k, 0.07 * k, 0.065 * k]);
  bead(s, belly, x + 0.02 * k, y - 0.02 * k, z + 0.02 * k, [0.06 * k, 0.045 * k, 0.05 * k]);
  bead(s, col, x + 0.08 * k, y + 0.05 * k, z, 0.05 * k);
  s.cone("#f2a93a", [x + 0.12 * k, y + 0.05 * k, z], [x + 0.18 * k, y + 0.04 * k, z], 0.018 * k, { seg: 5 });
  s.box(col, x - 0.11 * k, y + 0.01 * k, z, 0.1 * k, 0.02 * k, 0.05 * k, { r: [0, 0, 0.35] });
  for (const d of [-1, 1]) s.box(mix(col, "#000000", 0.2), x - 0.01 * k, y + 0.04 * k, z + d * 0.06 * k, 0.12 * k, 0.015 * k, 0.07 * k, { r: [d * 0.5, 0, 0.2] });
};
// a lamp on a chain from the ceiling, its glow where the light is (2.2 up)
const pendant = (s, x, z, chain, cup, glass) => {
  s.cyl(chain, [x, 2.55, z], [x, 7.6, z], 0.018, 0.018, { seg: 5 });
  s.cone(cup, [x, 2.42, z], [x, 2.62, z], 0.16, { seg: 10 });
  s.ring(cup, x, 2.42, z, 0.17, 0.025, { r: [PI / 2, 0, 0] });
  bead(s, glass, x, 2.22, z, [0.15, 0.17, 0.15], { glow: true });
  s.cone(cup, [x, 2.06, z], [x, 1.94, z], 0.06, { seg: 8 });
};
// a group that stays with the copy of the place nearest the eye
const follow = (g, x0) => (cx, LEN) => { g.position.x = Math.round((cx - x0) / LEN) * LEN; };

export const PLACES6 = {
  /* --------------------------------------------------- 96: The Concert House */
  // a room: the fireworks of 96 open beyond its tall windows, not over the stalls (dry: toys-weather.js keptOutside)
  concerthouse: {
    fog: "#14283a", ground: "#a8947a", sky: [[0, "#081420"], [0.5, "#0f2232"], [1, "#183044"]], halo: "#ffe2b0", inside: true, dry: true, hung: true, ledge: ["#5e4636", "#7a5a42", "#dccdae"],
    lamp(s, x, z) { pendant(s, x, z, "#c8b888", "#d8c08a", "#fff2d0"); },
    build(s, pl, q, { L, under }) {
      const OX = 21.3, IVORY = "#dccfb2", TEAL = "#3e5c68";
      // the hall: slate blue walls, ivory pilasters, a dark oak wainscot and a gilt rail
      s.box("#2c4450", L / 2, 4.6, -6.75, L, 9.2, 0.3);
      s.box("#4a3628", L / 2, 0.7, -6.55, L, 1.4, 0.12);
      s.box(GOLD, L / 2, 1.42, -6.48, L, 0.07, 0.1);
      for (const px of [1.2, 5.6, 10.0, 14.4, 25.2]) {
        s.box(IVORY, px, 3.0, -6.42, 0.62, 6.0, 0.24);
        s.box(mix(IVORY, "#ffffff", 0.2), px, 5.96, -6.32, 0.8, 0.22, 0.3);
        s.box(mix(IVORY, "#000000", 0.12), px, 0.2, -6.32, 0.78, 0.4, 0.3);
      }
      // tall windows between them on the night outside, ivory bars across the glass
      for (const [a, b] of WINDOWS) {
        const m = (a + b) / 2, w = b - a - 0.5;
        s.box(IVORY, m, 2.75, -6.56, w + 0.14, 2.4, 0.04);
        s.box("#1c2a4a", m, 2.75, -6.52, w, 2.26, 0.04);
        for (const d of [-w / 4, 0, w / 4]) s.box(IVORY, m + d, 2.75, -6.47, 0.05, 2.26, 0.02);
        s.box(IVORY, m, 2.2, -6.47, w, 0.05, 0.02);
        s.box(GOLD, m, 3.6, -6.47, w, 0.05, 0.02);
      }
      // the gallery at the back: an ivory parapet on gilt brackets, red seats and a few listeners behind it
      for (const [a, b] of [[0, 18.0], [24.6, L]]) {
        const m = (a + b) / 2, w = b - a;
        s.box(IVORY, m, 4.5, -6.05, w, 0.5, 0.18);
        s.box(GOLD, m, 4.78, -6.0, w, 0.06, 0.24);
        s.box("#4a3628", m, 4.22, -6.25, w, 0.08, 0.7);
        for (let x = a + 0.4; x < b - 0.2; x += 0.42) {
          s.box("#8e2433", x, 4.88, -6.4, 0.32, 0.28, 0.08);
          if (q() < 0.3) { bead(s, ["#2a2236", "#3a2a2a", "#22283a"][Math.floor(q() * 3)], x, 4.92, -6.32, [0.13, 0.16, 0.1]); bead(s, "#e8c8a0", x, 5.14, -6.3, 0.09); }
        }
        for (let x = a + 1.1; x < b - 0.4; x += 2.2) s.box(GOLD, x, 4.06, -6.1, 0.12, 0.32, 0.22);
      }
      // the coffered cove under the ceiling
      s.box(IVORY, L / 2, 6.3, -6.45, L, 0.24, 0.3);
      for (let x = 0.55; x < L; x += 1.1) for (const y of [7.0, 7.9, 8.8]) { s.box(IVORY, x, y, -6.56, 1.0, 0.8, 0.06); s.box(mix(TEAL, "#000000", 0.15), x, y, -6.52, 0.74, 0.54, 0.04); }
      // the organ, as big as a house, over the stage: an ivory case, silver pipes with gilt mouths, a lyre on top
      const OY = 1.62, TIN = "#d4dce8";
      s.box("#3a2c26", OX, 3.4, -6.5, 6.4, 4.4, 0.2);
      s.box(IVORY, OX, 1.25, -6.2, 6.3, 0.8, 0.5);
      for (let x = OX - 2.8; x <= OX + 2.81; x += 0.7) s.box(mix(IVORY, "#ffffff", 0.25), x, 1.25, -5.94, 0.5, 0.5, 0.03);
      s.box(GOLD, OX, OY - 0.04, -5.92, 6.4, 0.08, 0.2);
      for (const d of [-1, 1]) { s.box(IVORY, OX + d * 3.1, 3.4, -6.2, 0.3, 4.4, 0.4); s.box(IVORY, OX + d * 2.0, 3.25, -6.24, 0.16, 3.2, 0.3); }
      pipes(s, OX, OY, -5.92, 9, 0.24, 0.1, 3.3, 0.15, TIN, GOLD);
      for (const d of [-1, 1]) {
        pipes(s, OX + d * 1.45, OY, -6.02, 5, 0.2, 0.075, 1.7, 0.13, TIN, GOLD, true);
        pipes(s, OX + d * 2.55, OY, -5.9, 3, 0.22, 0.1, 2.75, 0.2, TIN, GOLD);
        s.box(IVORY, OX + d * 2.55, OY + 2.88, -5.9, 0.86, 0.18, 0.3);
        s.cone(GOLD, [OX + d * 2.55, OY + 2.97, -5.9], [OX + d * 2.55, OY + 3.4, -5.9], 0.22, { seg: 8 });
        s.box(IVORY, OX + d * 1.45, OY + 2.35, -6.02, 1.1, 0.14, 0.26);
        s.box(GOLD, OX + d * 1.45, OY + 2.44, -6.0, 0.9, 0.05, 0.22);
      }
      s.box(IVORY, OX, OY + 3.42, -5.94, 2.4, 0.18, 0.3);
      s.box(GOLD, OX, OY + 3.53, -5.92, 2.5, 0.05, 0.32);
      // a gilt lyre on top
      const LY = OY + 3.9;
      s.ring(GOLD, OX, LY - 0.18, -5.9, 0.22, 0.04);
      for (const d of [-1, 1]) s.cyl(GOLD, [OX + d * 0.16, LY - 0.3, -5.9], [OX + d * 0.28, LY + 0.2, -5.9], 0.035, 0.025, { seg: 6 });
      s.box(GOLD, OX, LY + 0.2, -5.9, 0.62, 0.05, 0.05);
      for (let k = -2; k <= 2; k++) s.box("#fff2c0", OX + k * 0.08, LY, -5.89, 0.015, 0.4, 0.015);
      // music stands on the stage's edge, sheets left on them
      for (const x of [OX - 2.0, OX - 0.6, OX + 0.8, OX + 2.1]) { s.cyl("#2a2228", [x, 0.96, -5.4], [x, 1.5, -5.4], 0.02, 0.02, { seg: 5 }); s.box("#2a2228", x, 1.54, -5.4, 0.36, 0.26, 0.02, { r: [-0.3, 0, 0] }); s.box("#fff6e0", x, 1.56, -5.37, 0.3, 0.2, 0.01, { r: [-0.3, 0, 0] }); }
      // programmes dropped on the parquet
      for (let k = 0; k < 18; k++) pl.box(["#fff6e0", "#e8dcc0", "#cfe0e8"][k % 3], q() * L, 0.015, -2.4 + q() * 5.0, 0.14, 0.01, 0.2, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the choir's tiers: dark oak, ivory panels, a gilt line; the upper tier has the choir's red seats along its back
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.04, b - a, y - y0, zd - 0.08);
      for (let x = a + 0.45; x < b - 0.25; x += 0.8) s.box(C[2], x, (y0 + y) / 2 - 0.02, zf - 0.02, 0.6, (y - y0) * 0.6, 0.05);
      s.box(GOLD, (a + b) / 2, y - 0.14, zf + 0.01, b - a, 0.05, 0.04);
      slab(a - 0.05, b + 0.05, y, C[1], 0.1);
      if (l.h === 2) for (let x = a + 0.3; x < b - 0.2; x += 0.5) { s.box("#8e2433", x, y + 0.2, zb + 0.12, 0.34, 0.3, 0.07); s.box("#6a1a26", x, y + 0.08, zb + 0.26, 0.34, 0.06, 0.22); }
    },
    // glints running over the organ's pipes; and the fireworks outside, in the tall windows (two to a window)
    live(group) {
      const fire = burstsBehind(group, WINDOWS.flatMap(([a, b]) => [[a + (b - a) * 0.3, 1.62, 3.88], [a + (b - a) * 0.7, 1.62, 3.88]]), -6.49);
      const geo = new T.OctahedronGeometry(1, 0), mat = new T.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), g = new T.Group(), dots = [];
      for (let i = 0; i < 9; i++) {
        const m = new T.Mesh(geo, mat), px = 21.3 + (i - 4) * 0.24, h = 3.3 - Math.abs(i - 4) * 0.16;
        m.position.set(px, 1.62 + h * (0.45 + ((i * 37) % 10) / 22), -5.8);
        g.add(m); dots.push(m);
      }
      group.add(g);
      const at = follow(g, 21.3);
      return (f, cx, LEN) => {
        at(cx, LEN);
        for (let i = 0; i < dots.length; i++) { const k = Math.max(0, Math.sin(f.t * 1.3 - i * 0.7)); dots[i].scale.setScalar(0.001 + Math.pow(k, 12) * 0.07); }
        fire(f, cx, LEN);
      };
    },
  },

  /* --------------------------------------------------- 97: Schubert's Birth House */
  schubert: {
    fog: "#18243a", ground: "#8c8474", sky: [[0, "#050a1e"], [0.45, "#0e1a3e"], [0.8, "#203464"], [1, "#46588a"]], halo: "#ffd89a", near: "#3e5a3a", ledge: ["#5a3c2a", "#6e4a32", "#9a7650"],
    build(s, pl, q, { L, under }) {
      const WX = 14.3, OCHRE = "#a8844a", WOOD = "#5e3e2a", RAIL = "#6e4a32", SH = "#3e6a4a";
      // the far side of the courtyard: an ochre house on three floors, a tiled roof
      s.box(OCHRE, L / 2, 2.9, -6.75, L, 5.8, 0.5);
      s.box(mix(OCHRE, "#ffffff", 0.12), L / 2, 5.86, -6.45, L, 0.14, 0.4);
      s.box("#7a3a30", L / 2, 6.25, -6.75, L, 0.7, 1.1, { r: [-0.5, 0, 0] });
      s.box("#5a2a26", L / 2, 5.95, -6.2, L, 0.1, 0.14);
      for (const x of [3.4, 11.2, 19.8]) { s.box("#7a3a30", x, 6.8, -6.9, 0.5, 1.0, 0.5); s.box("#5a2a26", x, 7.32, -6.9, 0.64, 0.1, 0.64); }
      // the ground floor: low arches into the house, doors, a cellar hatch
      for (let x = 1.1; x < L; x += 2.2) {
        if (Math.abs(x - WX) < 0.5) continue;
        if ((Math.round(x / 2.2) % 3) === 1) { s.box("#2a1c16", x, 0.8, -6.47, 1.0, 1.6, 0.06); s.add(new T.CircleGeometry(0.5, 14, 0, PI), "#2a1c16", { p: [x, 1.6, -6.46] }); s.add(new T.TorusGeometry(0.56, 0.07, 6, 14, PI), mix(OCHRE, "#ffffff", 0.2), { p: [x, 1.6, -6.44] }); }
        else { const lit = q() < 0.5; s.box(mix(OCHRE, "#ffffff", 0.25), x, 1.4, -6.48, 0.66, 0.82, 0.05); s.box(lit ? LIT[0] : OFF, x, 1.4, -6.45, 0.5, 0.66, 0.04, { glow: lit }); s.box(SH, x - 0.45, 1.4, -6.46, 0.22, 0.78, 0.04); s.box(SH, x + 0.45, 1.4, -6.46, 0.22, 0.78, 0.04); }
      }
      // two floors of wooden galleries round the yard: plank floors on beams, posts to the eaves, a rail of turned balusters
      for (const [gy, top] of [[2.45, 0.62], [4.15, 0.62]]) {
        s.box(WOOD, L / 2, gy, -6.0, L, 0.12, 1.1);
        s.box("#4a3020", L / 2, gy - 0.1, -5.44, L, 0.12, 0.08);
        for (let x = 0.55; x < L; x += 1.1) s.box("#3a2418", x, gy - 0.2, -5.95, 0.1, 0.1, 1.0);
        s.box(RAIL, L / 2, gy + top, -5.46, L, 0.07, 0.1);
        s.box(RAIL, L / 2, gy + 0.1, -5.46, L, 0.05, 0.06);
        for (let x = 0.2; x < L; x += 0.4) if (Math.abs(x - WX) > 0.85 || gy > 3) s.cyl(RAIL, [x, gy + 0.1, -5.46], [x, gy + top, -5.46], 0.026, 0.026, { seg: 5 });
        // windows and doors on the gallery
        for (let x = 1.1; x < L; x += 2.2) {
          if (gy < 3 && Math.abs(x - WX) < 1.2) continue;
          const lit = q() < 0.4, door = q() < 0.3;
          s.box(mix(OCHRE, "#ffffff", 0.25), x, gy + 0.72, -6.48, 0.7, door ? 1.34 : 0.9, 0.05);
          s.box(lit ? LIT[Math.floor(q() * 3)] : door ? "#3a2418" : OFF, x, gy + 0.72, -6.45, 0.54, door ? 1.2 : 0.74, 0.04, { glow: lit });
          if (!door) { s.box(SH, x - 0.46, gy + 0.72, -6.46, 0.24, 0.86, 0.04); s.box(SH, x + 0.46, gy + 0.72, -6.46, 0.24, 0.86, 0.04); }
        }
      }
      for (let x = 0; x <= L; x += 2.2) { s.box(WOOD, x, 2.95, -5.46, 0.14, 5.9, 0.14); s.box(WOOD, x + 0.32, 3.86, -5.46, 0.08, 0.6, 0.08, { r: [0, 0, 0.75] }); s.box(WOOD, x + 0.32, 2.16, -5.46, 0.08, 0.6, 0.08, { r: [0, 0, 0.75] }); }
      // geraniums along the upper rail
      for (let x = 0.7; x < L; x += 2.2) {
        s.box("#7a4a2e", x, 4.86, -5.42, 0.8, 0.16, 0.2);
        for (let k = 0; k < 4; k++) bead(s, ["#d83a48", "#e85a6a", "#c82a3a"][k % 3], x - 0.28 + k * 0.19, 5.0, -5.38, 0.085);
        for (let k = 0; k < 3; k++) bead(s, "#3e7a3e", x - 0.2 + k * 0.2, 4.95, -5.32, [0.08, 0.05, 0.05]);
      }
      // washing on a line along the upper gallery
      for (let x = 2.2; x < L - 1; x += 6.6) {
        s.tube("#d8d0c0", [[x, 5.3, -5.7], [x + 1.1, 5.15, -5.7], [x + 2.2, 5.3, -5.7]], 0.01, { seg: 8 });
        for (let j = 0; j < 4; j++) s.box(["#e8e0cc", "#8aa8c8", "#c8a0a8", "#e8d8a0"][j], x + 0.45 + j * 0.44, 5.0 + Math.abs(j - 1.5) * 0.03, -5.7, 0.3, 0.38, 0.02);
      }
      // the room where the boy was born: a lit door open on the first gallery, a small piano in it, the candles lit
      s.box(mix(OCHRE, "#ffffff", 0.3), WX, 3.32, -6.48, 1.9, 1.84, 0.04);
      s.box("#ffc86a", WX, 3.28, -6.45, 1.6, 1.6, 0.02, { glow: true });
      s.box("#ffe2a0", WX + 0.25, 3.55, -6.435, 0.8, 0.9, 0.01, { glow: true });
      for (const d of [-1, 1]) { s.box("#6e4a32", WX + d * 1.0, 3.28, -6.1, 0.08, 1.6, 0.7, { r: [0, d * 0.9, 0] }); s.box(LIT[2], WX + d * 1.0, 3.5, -6.08, 0.03, 0.8, 0.5, { r: [0, d * 0.9, 0], glow: true }); }
      // the piano, a little square one, against the lit wall: the case, its legs, the keys, a sheet of music
      const PX = WX - 0.15, PY = 2.5;
      s.box("#4a2416", PX, PY + 0.66, -6.2, 1.3, 0.3, 0.42);
      for (const dx of [-0.58, 0.58]) for (const dz of [-0.15, 0.15]) s.cyl("#3a1c10", [PX + dx, PY, -6.2 + dz], [PX + dx, PY + 0.52, -6.2 + dz], 0.03, 0.022, { seg: 5 });
      s.box("#f4ead2", PX - 0.1, PY + 0.7, -5.97, 0.86, 0.06, 0.1);
      for (let k = 0; k < 9; k++) if (k % 7 !== 2) s.box("#1a1012", PX - 0.48 + k * 0.095, PY + 0.74, -5.96, 0.035, 0.035, 0.06);
      s.box("#3a1c10", PX, PY + 0.98, -6.38, 0.5, 0.36, 0.03, { r: [0.25, 0, 0] });
      s.box("#fff6e0", PX, PY + 1.0, -6.36, 0.4, 0.28, 0.02, { r: [0.25, 0, 0] });
      for (const d of [-0.42, 0.42]) { s.cyl("#f4ead2", [PX + d, PY + 0.75, -6.2], [PX + d, PY + 0.95, -6.2], 0.02, 0.02, { seg: 5 }); bead(s, "#fff0b0", PX + d, PY + 1.0, -6.2, [0.03, 0.05, 0.03], { glow: true }); }
      // a stool, and a guitar hung on the wall outside the door
      s.cyl("#4a2416", [PX - 0.1, PY + 0.4, -5.85], [PX - 0.1, PY + 0.44, -5.85], 0.18, 0.18, { seg: 10 });
      const GX = WX + 1.42, GY = 3.35;
      bead(s, "#c8843a", GX, GY - 0.16, -6.42, [0.2, 0.2, 0.05]);
      bead(s, "#c8843a", GX, GY + 0.1, -6.42, [0.15, 0.14, 0.05]);
      s.cyl("#1a1012", [GX, GY - 0.06, -6.36], [GX, GY - 0.06, -6.355], 0.06, 0.06, { seg: 10 });
      s.box("#5a3018", GX, GY + 0.45, -6.38, 0.06, 0.58, 0.03);
      s.box("#3a1c10", GX, GY + 0.8, -6.38, 0.09, 0.16, 0.03);
      s.box("#3a1c10", GX, GY - 0.25, -6.36, 0.14, 0.03, 0.02);
      s.tube("#8a1a2a", [[GX - 0.12, GY - 0.3, -6.4], [GX - 0.05, GY + 0.95, -6.45], [GX, GY + 1.0, -6.45], [GX + 0.05, GY + 0.95, -6.45], [GX + 0.08, GY + 0.72, -6.4]], 0.012, { seg: 10 });
      // barrels and a handcart in the yard
      for (const [bx, bz] of [[8.3, -4.1], [16.75, -4.2], [24.95, -4.15]]) {
        if (under(bx)) continue;
        s.cyl("#6a4228", [bx, 0, bz], [bx, 0.58, bz], 0.2, 0.2, { seg: 12 });
        for (const h of [0.12, 0.46]) s.ring("#2c2a3c", bx, h, bz, 0.205, 0.02, { r: [PI / 2, 0, 0] });
      }
      // puddles
      for (let k = 0; k < 7; k++) bead(pl, "#4a5a7e", 1.2 + k * 3.6 + q(), 0.004, -2.3 + q() * 4.4, [0.4 + q() * 0.3, 0.005, 0.18 + q() * 0.1]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // a gallery like the house's: posts, boards, beam ends, a plank floor
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.14);
      for (let x = a + 0.1; x < b; x += 0.24) s.box(q() < 0.5 ? C[1] : C[0], x, (y0 + y) / 2 - 0.04, zf - 0.04, 0.2, y - y0 - 0.12, 0.04);
      for (let x = a + 0.08; x <= b + 0.01; x += (b - a - 0.16) / Math.max(2, Math.round((b - a) / 1.4))) s.box("#3a2418", x, (y0 + y) / 2, zf - 0.02, 0.14, y - y0, 0.14);
      for (let x = a + 0.55; x < b - 0.2; x += 1.1) s.box("#3a2418", x, y - 0.16, zf + 0.05, 0.12, 0.12, 0.12);
      slab(a - 0.06, b + 0.06, y, C[2], 0.09);
    },
  },

  /* --------------------------------------------------- 98: Haydn's House */
  haydn: {
    fog: "#26221a", ground: "#a88c66", sky: [[0, "#100c06"], [0.5, "#1c160c"], [1, "#282012"]], halo: "#ffd49a", inside: true, hung: true, ledge: ["#7a5430", "#946a40", "#d8c49c"],
    lamp(s, x, z) { pendant(s, x, z, "#8a6a3a", "#b8883a", "#ffe6b0"); },
    build(s, pl, q, { L, under }) {
      const PX = 13.5, SAGE = "#7a8e6a", OAK = "#7a5430", OAKL = "#946a40", CREAM = "#e4d8bc";
      // the room: sage green walls over a honey oak wainscot, a cream cornice and a stencilled border
      s.box(SAGE, L / 2, 4.5, -6.75, L, 9.0, 0.3);
      s.box(OAK, L / 2, 0.8, -6.55, L, 1.6, 0.12);
      for (let x = 0.45; x < L; x += 0.9) s.box(OAKL, x, 0.8, -6.47, 0.66, 1.16, 0.04);
      s.box(CREAM, L / 2, 1.64, -6.45, L, 0.08, 0.16);
      s.box(CREAM, L / 2, 6.1, -6.5, L, 0.26, 0.2);
      for (let x = 0.3; x < L; x += 0.6) s.box("#8a3a34", x, 5.7, -6.58, 0.14, 0.14, 0.02, { r: [0, 0, PI / 4] });
      for (let x = 1.1; x < L; x += 2.2) s.box(CREAM, x, 7.6, -6.2, 0.3, 0.26, 1.0);
      // a moonlit window with red curtains, and under it a step up into the bay where the music is
      s.box(CREAM, PX, 3.5, -6.52, 2.7, 3.3, 0.1);
      s.box("#2c3e78", PX, 3.5, -6.46, 2.36, 2.98, 0.06);
      for (const [dx, dy] of [[-0.6, 0.75], [0.6, 0.75], [-0.6, -0.75], [0.6, -0.75]]) s.box("#3a5294", PX + dx, 3.5 + dy, -6.42, 1.06, 1.36, 0.02);
      s.box(CREAM, PX, 3.5, -6.4, 0.08, 2.98, 0.05); s.box(CREAM, PX, 3.5, -6.4, 2.36, 0.08, 0.05);
      bead(s, "#fff4d0", PX + 0.62, 4.32, -6.41, [0.24, 0.24, 0.02], { glow: true });
      for (const d of [-1, 1]) { for (let k = 0; k < 3; k++) s.cyl(k % 2 ? "#8a2a30" : "#a03238", [PX + d * (1.2 + k * 0.12), 1.8, -6.3 + k * 0.04], [PX + d * (1.16 + k * 0.1), 5.2, -6.3 + k * 0.04], 0.12, 0.1, { seg: 8 }); }
      s.box("#8a2a30", PX, 5.2, -6.25, 3.2, 0.3, 0.2);
      s.box(OAK, PX, 0.5, -6.0, 3.9, 1.0, 1.0);
      for (const d of [-1.3, 0, 1.3]) s.box(OAKL, PX + d, 0.5, -5.49, 1.1, 0.7, 0.02);
      s.box(CREAM, PX, 1.01, -5.98, 3.96, 0.05, 1.04);
      // the square piano: a long case on turned legs, the lid up, the keys at its left end, a candle
      const QX = PX - 0.45, QY = 1.03, QZ = -5.95;
      s.box("#9a5430", QX, QY + 0.66, QZ, 1.8, 0.3, 0.66);
      s.box("#b86a3a", QX, QY + 0.66, QZ + 0.34, 1.7, 0.18, 0.02);
      s.box("#d8a84a", QX, QY + 0.52, QZ + 0.34, 1.8, 0.03, 0.03);
      for (const dx of [-0.82, 0.82]) for (const dz of [-0.26, 0.26]) s.cyl("#4a1e10", [QX + dx, QY, QZ + dz], [QX + dx, QY + 0.52, QZ + dz], 0.035, 0.05, { seg: 6 });
      s.box("#f4ead2", QX - 0.38, QY + 0.8, QZ + 0.22, 0.86, 0.04, 0.2);
      for (let k = 0; k < 9; k++) if (k % 7 !== 2 && k % 7 !== 6) s.box("#1a1012", QX - 0.76 + k * 0.095, QY + 0.83, QZ + 0.18, 0.04, 0.03, 0.1);
      s.box("#9a5430", QX, QY + 0.81 + 0.29 * Math.sin(1.0), QZ - 0.33 + 0.33 * Math.cos(1.0), 1.8, 0.03, 0.66, { r: [-1.0, 0, 0] });
      s.box("#d8a84a", QX, QY + 0.82 + 0.29 * Math.sin(1.0), QZ - 0.32 + 0.33 * Math.cos(1.0), 1.6, 0.01, 0.5, { r: [-1.0, 0, 0] });
      s.box("#fff6e0", QX - 0.3, QY + 1.02, QZ + 0.1, 0.36, 0.26, 0.02, { r: [-0.25, 0, 0] });
      s.cyl("#f4ead2", [QX + 0.5, QY + 0.81, QZ + 0.1], [QX + 0.5, QY + 1.0, QZ + 0.1], 0.02, 0.02, { seg: 5 });
      bead(s, "#fff0b0", QX + 0.5, QY + 1.05, QZ + 0.1, [0.03, 0.05, 0.03], { glow: true });
      // the birdcage on its stand, brass, the parrot in it (live)
      const CX = PX + 1.25, CY = 2.2, CZ = -5.85, BR = "#e8b84a";
      s.cyl("#4a1e10", [CX, QY, CZ], [CX, CY, CZ], 0.03, 0.03, { seg: 6 });
      s.cone("#4a1e10", [CX, QY + 0.25, CZ], [CX, QY, CZ], 0.2, { seg: 8 });
      s.cyl(BR, [CX, CY - 0.05, CZ], [CX, CY, CZ], 0.44, 0.44, { seg: 14 });
      s.ring(BR, CX, CY + 0.42, CZ, 0.43, 0.014, { r: [PI / 2, 0, 0] });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, dx = Math.cos(a) * 0.43, dz = Math.sin(a) * 0.43; s.tube(BR, [[CX + dx, CY, CZ + dz], [CX + dx, CY + 0.55, CZ + dz], [CX + dx * 0.55, CY + 0.86, CZ + dz * 0.55], [CX, CY + 0.98, CZ]], 0.012, { seg: 6 }); }
      s.ring(BR, CX, CY + 1.07, CZ, 0.08, 0.016);
      s.cyl("#7a4a2a", [CX - 0.3, CY + 0.36, CZ], [CX + 0.3, CY + 0.36, CZ], 0.018, 0.018, { seg: 5 });
      // the writing desk by the wall: drawers, a slanted top, papers, the ink and a quill
      const DX = 25.4;
      s.box(OAK, DX, 0.55, -5.75, 1.3, 1.1, 0.6);
      for (const dy of [0.3, 0.7]) { s.box(OAKL, DX, dy, -5.44, 1.1, 0.3, 0.02); bead(s, BR, DX, dy, -5.42, 0.03); }
      s.box(OAKL, DX, 1.2, -5.8, 1.3, 0.06, 0.6, { r: [0.35, 0, 0] });
      s.box("#fff6e0", DX - 0.2, 1.24, -5.76, 0.4, 0.02, 0.3, { r: [0.35, 0, 0.1] });
      s.box("#fff6e0", DX + 0.15, 1.25, -5.8, 0.36, 0.02, 0.28, { r: [0.35, 0, -0.15] });
      s.cyl("#1a1418", [DX + 0.42, 1.12, -6.0], [DX + 0.42, 1.24, -6.0], 0.05, 0.05, { seg: 8 });
      s.cone("#f4f0e8", [DX + 0.42, 1.2, -6.0], [DX + 0.56, 1.62, -6.06], 0.03, { seg: 5 });
      // a globe on a stand
      const GX = 16.85;
      if (!under(GX, -0.2)) { s.cone("#4a1e10", [GX, 0.3, -4.7], [GX, 0, -4.7], 0.24, { seg: 8 }); s.cyl("#4a1e10", [GX, 0.25, -4.7], [GX, 0.95, -4.7], 0.03, 0.03, { seg: 6 }); s.ring(BR, GX, 1.28, -4.7, 0.36, 0.02); bead(s, "#4a8aa8", GX, 1.28, -4.7, 0.32); bead(s, "#c8b070", GX + 0.1, 1.38, -4.48, [0.14, 0.12, 0.06]); bead(s, "#c8b070", GX - 0.14, 1.18, -4.46, [0.1, 0.13, 0.06]); }
      // portraits in oval frames
      // shelves of music and books on the walls
      for (const [a, b] of [[1.8, 6.6], [19.4, 24.0]]) {
        for (const y of [2.6, 3.5, 4.4]) { s.box(OAK, (a + b) / 2, y, -6.4, b - a, 0.07, 0.4); s.box(OAK, (a + b) / 2, y - 0.08, -6.22, b - a, 0.06, 0.04); }
        for (const y of [2.64, 3.54]) for (let x = a + 0.12; x < b - 0.1; ) { const w = 0.1 + q() * 0.07, h = 0.42 + q() * 0.3; if (q() < 0.12) { x += 0.3; continue; } s.box(["#8c2e3e", "#2b6052", "#b47c2a", "#344e88", "#d8c49a", "#6a3a5a", "#e8dcc0"][Math.floor(q() * 7)], x + w / 2, y + Math.min(h, 0.8) / 2, -6.38, w, Math.min(h, 0.8), 0.3); x += w + 0.015; }
        s.cyl("#e8e0d0", [(a + b) / 2, 4.44, -6.36], [(a + b) / 2, 4.62, -6.36], 0.1, 0.13, { seg: 10 }); bead(s, "#e8e0d0", (a + b) / 2, 4.78, -6.36, [0.12, 0.16, 0.12]);
      }
      for (const [x, y, c] of [[9.0, 3.7, "#2e3a3a"], [17.9, 3.6, "#4a3a2a"]]) { bead(s, GOLD, x, y, -6.55, [0.62, 0.8, 0.04]); bead(s, c, x, y, -6.52, [0.5, 0.68, 0.04]); bead(s, "#d8b890", x, y + 0.18, -6.49, [0.18, 0.22, 0.03]); s.box("#1e1a22", x, y - 0.28, -6.49, 0.5, 0.3, 0.02); }
      // a rug down the middle of the floorboards
      s.box("#6a2a2a", L / 2, 0.006, 0.3, L, 0.012, 2.0);
      for (const z of [-0.6, 1.2]) s.box("#d8b060", L / 2, 0.01, z, L, 0.012, 0.08);
      for (let x = 0.6; x < L; x += 1.2) s.box("#3a6a4a", x, 0.011, 0.3, 0.3, 0.012, 0.3, { r: [0, PI / 4, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      if (l.h === 1) {
        // oak cabinets: doors in frames, brass knobs, a marble top
        s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.04, b - a, y - y0, zd - 0.08);
        const n = Math.max(2, Math.round((b - a) / 0.7)), w = (b - a) / n;
        for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * w; s.box(C[1], x, (y0 + y) / 2 - 0.04, zf - 0.02, w - 0.12, (y - y0) * 0.72, 0.05); bead(s, "#d8a84a", x + (i % 2 ? -1 : 1) * (w / 2 - 0.14), (y0 + y) / 2, zf + 0.03, 0.028); }
        slab(a - 0.05, b + 0.05, y, C[2], 0.08);
      } else {
        // the tiled stove: green glazed tiles, a cream cornice
        s.box("#2e4a38", (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.04, b - a, y - y0, zd - 0.08);
        for (let x = a + 0.17; x < b - 0.1; x += 0.3) for (let yy = y0 + 0.14; yy < y - 0.1; yy += 0.24) s.box((Math.round(x * 3.3) + Math.round(yy * 4)) % 2 ? "#4e7a5a" : "#5e8a66", x, yy, zf - 0.02, 0.26, 0.2, 0.04);
        slab(a - 0.06, b + 0.06, y, "#e4d8bc", 0.1);
      }
    },
    // the parrot, bobbing on his perch and turning his head
    live(group) {
      const p = new Solid(), CX = 14.75, CY = 2.56, CZ = -5.85;
      bead(p, "#3aa84a", 0, 0.1, 0, [0.1, 0.14, 0.09]);
      bead(p, "#f2d03a", 0.02, 0.06, 0.05, [0.06, 0.09, 0.05]);
      bead(p, "#d83a2e", 0.02, 0.27, 0, 0.08);
      bead(p, "#ffffff", 0.07, 0.29, 0.04, 0.025);
      bead(p, "#101010", 0.08, 0.29, 0.055, 0.012);
      p.cone("#f4ead2", [0.08, 0.26, 0], [0.15, 0.22, 0], 0.03, { seg: 6 });
      for (const d of [-1, 1]) bead(p, "#2a6ad0", -0.02, 0.12, d * 0.08, [0.08, 0.11, 0.03]);
      p.cone("#d83a2e", [-0.06, 0.0, 0], [-0.14, -0.24, 0], 0.045, { seg: 6 });
      p.cone("#2a6ad0", [-0.04, 0.0, 0.01], [-0.1, -0.2, 0.02], 0.03, { seg: 6 });
      const g = new T.Group(), geo = weld(p.l);
      g.add(new T.Mesh(geo, toon({ color: "#ffffff" })), new T.Mesh(geo, outline("#140c06", 0.012)));
      g.position.set(CX, CY, CZ); g.scale.setScalar(1.35);
      const hold = new T.Group(); hold.add(g); group.add(hold);
      const at = follow(hold, CX);
      return (f, cx, LEN) => {
        at(cx, LEN);
        const k = f.t * 2.6;
        g.position.y = CY + Math.abs(Math.sin(k)) * 0.05;
        g.rotation.z = Math.sin(k) * 0.12;
        g.rotation.y = Math.sin(f.t * 0.7) > 0.6 ? 0.6 : 0;
      };
    },
  },

  /* --------------------------------------------------- 99: The Papageno Gate */
  papageno: {
    fog: "#1c1a3a", ground: "#7a788c", sky: [[0, "#07061a"], [0.45, "#16123c"], [0.8, "#2e2666"], [1, "#56468a"]], halo: "#ffe0a8", near: "#3a3466", ledge: ["#7e7066", "#948476", "#c8baa6"],
    build(s, pl, q, { house, L, under }) {
      const GX = 4.9, STONE = "#a89282", PALE = "#cdbfa8", BRONZE = "#6aae8e", BRL = "#94d0b2";
      // the theatre's side: a long stone front, pilasters, tall windows lit for tonight, a balustrade on the roof
      s.box(STONE, 5.6, 2.6, -6.6, 11.4, 5.2, 0.7);
      s.box(PALE, 5.6, 4.6, -6.2, 11.6, 0.2, 0.2);
      s.box(PALE, 5.6, 5.22, -6.3, 11.6, 0.1, 0.3);
      for (let x = 0.2; x < 11.3; x += 0.3) s.cyl(PALE, [x, 5.26, -6.3], [x, 5.62, -6.3], 0.04, 0.05, { seg: 5 });
      s.box(PALE, 5.6, 5.66, -6.3, 11.6, 0.08, 0.26);
      for (const x of [0.6, 9.2]) { s.box(PALE, x - 0.75, 2.3, -6.2, 0.28, 4.5, 0.12); s.box(PALE, x + 0.75, 2.3, -6.2, 0.28, 4.5, 0.12); }
      for (const x of [0.6, 10.4]) { s.box(PALE, x, 2.6, -6.22, 0.84, 1.9, 0.06); s.box(LIT[1], x, 2.5, -6.18, 0.66, 1.62, 0.04, { glow: true }); s.add(new T.CircleGeometry(0.33, 12, 0, PI), LIT[1], { p: [x, 3.31, -6.17], glow: true }); s.box(PALE, x, 2.5, -6.15, 0.04, 1.62, 0.03); s.box(PALE, x, 2.9, -6.15, 0.66, 0.04, 0.03); }
      // the old gate: two pairs of columns, a round-headed door with its fanlight lit, the cornice, a plinth on top
      const DY = 1.84;
      s.box(STONE, GX, 1.4, -6.0, 3.6, 2.8, 0.5);
      for (const d of [-1, 1]) for (const e of [1.0, 1.42]) { const x = GX + d * e; s.cyl(PALE, [x, 0.18, -5.66], [x, 2.6, -5.66], 0.14, 0.12, { seg: 12 }); s.box(PALE, x, 0.09, -5.66, 0.36, 0.18, 0.36); s.box(PALE, x, 2.65, -5.66, 0.34, 0.12, 0.34); }
      s.box("#1e1626", GX, DY / 2, -5.74, 1.3, DY, 0.06);
      s.add(new T.CircleGeometry(0.65, 18, 0, PI), "#ffcf70", { p: [GX, DY, -5.73], glow: true });
      for (let k = 1; k < 6; k++) { const a = (k / 6) * PI; s.box(PALE, GX + Math.cos(a) * 0.33, DY + Math.sin(a) * 0.33, -5.71, 0.66, 0.035, 0.02, { r: [0, 0, a] }); }
      s.add(new T.TorusGeometry(0.72, 0.09, 6, 18, PI), PALE, { p: [GX, DY, -5.7] });
      for (const d of [-1, 1]) { s.box("#5a3420", GX + d * 0.33, DY / 2, -5.7, 0.6, DY, 0.05); for (const y of [0.5, 1.3]) s.box("#6e4430", GX + d * 0.33, y, -5.67, 0.42, 0.56, 0.03); bead(s, GOLD, GX + d * 0.08, 0.95, -5.65, 0.035); }
      s.box(PALE, GX, 2.9, -5.62, 3.9, 0.34, 0.6);
      s.box(PALE, GX, 3.12, -5.6, 4.1, 0.1, 0.68);
      s.box(STONE, GX, 3.39, -5.72, 2.0, 0.44, 0.5);
      s.box(PALE, GX, 3.63, -5.7, 2.2, 0.08, 0.58);
      // the bird-catcher on top, in bronze gone green: feathered legs and coat, a cage on his back, a cap with a plume,
      // and his pan pipes at his lips, in gold
      const SY = 3.67, SZ = -5.68;
      for (const d of [-1, 1]) { s.cyl(BRONZE, [GX + d * 0.1, SY, SZ], [GX + d * 0.09, SY + 0.48, SZ], 0.06, 0.075, { seg: 8 }); bead(s, BRONZE, GX + d * 0.11, SY + 0.03, SZ + 0.05, [0.08, 0.04, 0.11]); }
      s.cone(BRL, [GX, SY + 0.34, SZ], [GX, SY + 0.78, SZ], 0.27, { seg: 10 });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; s.cone(BRONZE, [GX + Math.cos(a) * 0.2, SY + 0.6, SZ + Math.sin(a) * 0.16], [GX + Math.cos(a) * 0.28, SY + 0.36, SZ + Math.sin(a) * 0.2], 0.06, { seg: 4 }); }
      bead(s, BRONZE, GX, SY + 0.82, SZ, [0.17, 0.22, 0.13]);
      for (let i = 0; i < 6; i++) s.cone(BRL, [GX - 0.12 + (i % 3) * 0.12, SY + 0.86 - Math.floor(i / 3) * 0.14, SZ + 0.12], [GX - 0.12 + (i % 3) * 0.12, SY + 0.74 - Math.floor(i / 3) * 0.14, SZ + 0.14], 0.045, { seg: 4 });
      bead(s, BRONZE, GX, SY + 1.1, SZ + 0.02, 0.11);
      s.cyl(BRONZE, [GX, SY + 1.18, SZ], [GX, SY + 1.24, SZ], 0.13, 0.15, { seg: 10 });
      s.cone(BRL, [GX - 0.05, SY + 1.2, SZ - 0.04], [GX - 0.32, SY + 1.55, SZ - 0.1], 0.05, { seg: 5 });
      s.cone(BRL, [GX + 0.02, SY + 1.22, SZ - 0.04], [GX - 0.16, SY + 1.62, SZ - 0.08], 0.04, { seg: 5 });
      for (const d of [-1, 1]) { s.cyl(BRONZE, [GX + d * 0.17, SY + 0.94, SZ], [GX + d * 0.2, SY + 0.86, SZ + 0.14], 0.045, 0.04, { seg: 6 }); s.cyl(BRONZE, [GX + d * 0.2, SY + 0.86, SZ + 0.14], [GX + d * 0.1, SY + 1.04, SZ + 0.2], 0.04, 0.035, { seg: 6 }); }
      for (let i = 0; i < 7; i++) { const x = GX - 0.13 + i * 0.043, h = 0.1 + i * 0.03; s.cyl(GOLD, [x, SY + 1.07, SZ + 0.2], [x, SY + 1.07 - h, SZ + 0.2], 0.018, 0.018, { seg: 6 }); }
      s.box(GOLD, GX, SY + 1.02, SZ + 0.21, 0.34, 0.03, 0.03);
      s.lathe("#c89a3a", [[0.16, 0], [0.16, 0.24], [0.12, 0.34], [0.001, 0.4]], { p: [GX + 0.04, SY + 0.64, SZ - 0.24], seg: 10 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.cyl("#e8c060", [GX + 0.04 + Math.cos(a) * 0.165, SY + 0.64, SZ - 0.24 + Math.sin(a) * 0.165], [GX + 0.04 + Math.cos(a) * 0.165, SY + 0.88, SZ - 0.24 + Math.sin(a) * 0.165], 0.012, 0.012, { seg: 4 }); }
      bird(s, GOLD, GX + 0.32, SY + 0.98, SZ + 0.02, 0.9, "#ffe7a0");
      bird(s, GOLD, GX - 0.4, SY + 0.04, SZ + 0.3, 0.9, "#ffe7a0");
      // the poster for tonight's symphony in its lit case: a red band, the four notes of the opening, a laurel
      const PO = 8.35, PY = 1.95, PZ = -6.22;
      s.box("#2a2030", PO, PY, PZ, 1.02, 1.46, 0.06);
      s.box("#fff0cc", PO, PY, PZ + 0.035, 0.88, 1.3, 0.02, { glow: true });
      s.box("#d84a5a", PO, PY + 0.46, PZ + 0.05, 0.88, 0.22, 0.02, { glow: true });
      for (let i = 0; i < 4; i++) { const x = PO - 0.3 + i * 0.2, long = i === 3; bead(s, "#2a1a2a", x, PY - (long ? 0.1 : 0.04), PZ + 0.06, [long ? 0.065 : 0.05, 0.04, 0.012], { r: [0, 0, 0.4] }); s.box("#2a1a2a", x + 0.045, PY + 0.13 - (long ? 0.06 : 0), PZ + 0.06, 0.015, 0.32, 0.01); }
      s.box("#2a1a2a", PO - 0.15, PY + 0.29, PZ + 0.06, 0.38, 0.03, 0.01);
      s.box("#c89a3a", PO, PY - 0.42, PZ + 0.06, 0.5, 0.03, 0.01);
      for (const d of [-1, 1]) for (let k = 0; k < 3; k++) bead(s, "#6a9a5a", PO + d * (0.32 + k * 0.03), PY - 0.36 + k * 0.08, PZ + 0.06, [0.03, 0.05, 0.01]);
      s.box("#2a2030", PO, PY + 0.82, PZ + 0.12, 0.5, 0.05, 0.24); bead(s, "#fff0b8", PO, PY + 0.76, PZ + 0.2, [0.12, 0.04, 0.04], { glow: true });
      // the rest of the lane: tall town houses shoulder to shoulder, more behind them
      const cols = ["#7a5a6a", "#5a6a8a", "#8a7058", "#4e6a6a", "#7a5060", "#5e5a8a"];
      let x = 11.4, i = 0;
      for (const w of [2.6, 3.0, 2.4, 3.2, 2.6]) { house(s, q, x + w / 2, -5.4, w - 0.06, 3.4 + q() * 1.2, 1.8, cols[i % 6], { lit: 0.35 }); x += w; i++; }
      if (x < L - 0.2) house(s, q, (x + L) / 2, -5.4, L - x - 0.06, 3.8, 1.8, cols[i % 6], { lit: 0.35 });
      for (x = 0.4; x < L - 1; ) {
        const w = 2.0 + q() * 1.4, h = 5.2 + q() * 1.6, c = mix(cols[Math.floor(q() * 6)], "#0e0c30", 0.55);
        s.box(c, x + w / 2, h / 2, -9.6, w, h, 1.4);
        s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), "#2a2250", { p: [x + w / 2, h + 0.4, -9.6], s: [w * 1.1, 0.8, 1.5], r: [0, PI / 4, 0] });
        for (let y = 1.4; y < h - 0.5; y += 1.0) for (let k = 0; k < Math.round(w / 0.8); k++) { const lit = q() < 0.2; s.box(lit ? LIT[Math.floor(q() * 3)] : OFF, x + 0.4 + k * 0.8, y, -8.88, 0.34, 0.52, 0.03, { glow: lit }); }
        x += w + 0.3;
      }
      // the wet cobbles: puddles with the lamps in them
      for (let k = 0; k < 9; k++) bead(pl, "#3e4a7e", 0.8 + k * 2.9 + q(), 0.004, -2.3 + q() * 4.6, [0.36 + q() * 0.4, 0.005, 0.16 + q() * 0.12]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      if (l.h === 1) {
        stoneWall(s, q, a, b, 0, y - 0.06, (zb + zf) / 2 - 0.04, zd - 0.08, C[0], C[1]);
        slab(a - 0.05, b + 0.05, y, C[2], 0.11);
      } else {
        // the balcony over the gate: a stone floor on corbels, a row of balusters under its edge
        s.box(C[0], (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.16);
        for (let x = a + 0.2; x < b - 0.1; x += 0.3) s.cyl(C[2], [x, y0 + 0.06, zf - 0.12], [x, y - 0.12, zf - 0.12], 0.05, 0.065, { seg: 6 });
        s.box(C[1], (a + b) / 2, y0 + 0.04, zf - 0.12, b - a, 0.08, 0.2);
        slab(a - 0.06, b + 0.06, y, C[2], 0.11);
      }
    },
    // small birds circling the bird-catcher's head
    live(group) {
      const p = new Solid();
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; bird(p, ["#ffd24a", "#7ad0ff", "#ff9a5a", "#b8f07a", "#ffd24a"][i], Math.cos(a) * 0.75, (i % 2) * 0.22, Math.sin(a) * 0.45, 0.85); }
      const geo = weld(p.l), g = new T.Group(), spin = new T.Group();
      spin.add(new T.Mesh(geo, toon({ color: "#ffffff" })), new T.Mesh(geo, outline("#0c0a1e", 0.012)));
      spin.position.set(4.9, 5.2, -5.6); g.add(spin); group.add(g);
      const at = follow(g, 4.9);
      return (f, cx, LEN) => { at(cx, LEN); spin.rotation.y = -f.t * 0.9; spin.position.y = 5.2 + Math.sin(f.t * 1.7) * 0.08; };
    },
  },

  /* --------------------------------------------------- 100: The Golden Hall */
  goldenhall: {
    fog: "#2e1e08", ground: "#c8a070", sky: [[0, "#120a04"], [0.5, "#1e1408"], [1, "#2c1e0c"]], halo: "#ffe6a0", inside: true, hung: true, ledge: ["#7a5420", "#e8961a", "#ffc83a"],
    lamp(s, x, z) {
      s.cyl("#c89a3a", [x, 2.55, z], [x, 7.6, z], 0.018, 0.018, { seg: 5 });
      s.ring(GOLD, x, 2.5, z, 0.26, 0.03, { r: [PI / 2, 0, 0] });
      for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.cyl(GOLD, [x, 2.62, z], [x + Math.cos(a) * 0.26, 2.5, z + Math.sin(a) * 0.26], 0.012, 0.012, { seg: 4 }); bead(s, "#fff0c0", x + Math.cos(a) * 0.26, 2.42, z + Math.sin(a) * 0.26, [0.05, 0.08, 0.05], { glow: true }); }
      bead(s, "#ffeab0", x, 2.22, z, [0.13, 0.15, 0.13], { glow: true });
      s.cone(GOLD, [x, 2.08, z], [x, 1.96, z], 0.06, { seg: 8 });
    },
    build(s, pl, q, { L, under }) {
      const OX = 12.9, G1 = "#ffc22e", G2 = "#e8961a", DEEP = "#3e220a", NIGHT = "#24365a";
      // the hall: gold on gold, deep framed panels, a row of golden maidens holding the gallery
      s.box("#4a2c0e", L / 2, 4.6, -6.85, L, 9.2, 0.3);
      for (let x = 0.55; x < L; x += 1.1) {
        if (Math.abs(x - OX) < 3.4) continue;
        s.box(G2, x, 1.75, -6.66, 0.96, 2.9, 0.04);
        s.box(DEEP, x, 1.75, -6.62, 0.74, 2.64, 0.04);
        s.box("#ffd27a", x, 1.75, -6.59, 0.5, 0.04, 0.02, { glow: true });
      }
      for (let x = 0.9; x < L; x += 2.2) { if (Math.abs(x - OX) < 3.3) continue; maiden(s, x, 0, -6.25, 3.3, G1, G2); }
      for (const [a, b] of [[0, OX - 3.25], [OX + 3.25, L]]) {
        const m = (a + b) / 2, w = b - a;
        s.box(G2, m, 3.4, -6.3, w, 0.22, 0.9);
        s.box(G1, m, 3.56, -5.9, w, 0.1, 0.16);
        for (let x = a + 0.15; x < b; x += 0.28) s.cyl(G1, [x, 3.6, -5.92], [x, 4.0, -5.92], 0.04, 0.055, { seg: 6 });
        s.box(G1, m, 4.04, -5.92, w, 0.08, 0.2);
        s.box("#ffd27a", m, 3.56, -5.815, w, 0.025, 0.01, { glow: true });
        for (let x = a + 0.55; x < b - 0.2; x += 1.1) { bead(s, "#ffe7a0", x, 3.42, -5.84, [0.08, 0.08, 0.04]); s.cyl("#fff6e0", [x, 4.08, -5.92], [x, 4.22, -5.92], 0.025, 0.025, { seg: 5 }); bead(s, "#ffe28a", x, 4.28, -5.92, [0.045, 0.07, 0.045], { glow: true }); }
        // the gallery's own wall, its panels and gilt lamps
        for (let x = a + 0.55; x < b - 0.2; x += 1.1) { s.box(G2, x, 4.9, -6.66, 0.9, 1.4, 0.04); s.box(NIGHT, x, 4.9, -6.62, 0.7, 1.2, 0.04); bead(s, "#ffe7a0", x, 4.9, -6.59, [0.06, 0.06, 0.02]); }
      }
      // the coffered ceiling, painted with the night between gold
      s.box(G1, L / 2, 5.85, -6.5, L, 0.3, 0.4);
      s.box(G2, L / 2, 6.1, -6.55, L, 0.2, 0.3);
      for (let x = 0.55; x < L; x += 1.1) for (const y of [6.8, 7.7, 8.6]) { s.box(G1, x, y, -6.64, 1.04, 0.86, 0.06); s.box(NIGHT, x, y, -6.6, 0.76, 0.6, 0.04); bead(s, "#ffe7a0", x, y, -6.57, [0.07, 0.07, 0.02]); }
      // the organ above the stage: a dark case framed in gold, gold pipes in five flats, a sunburst on top
      const OY = 2.05;
      s.box("#2e1a08", OX, 3.95, -6.55, 6.4, 4.1, 0.3);
      s.box(G1, OX, OY - 0.12, -6.35, 6.6, 0.16, 0.3);
      for (const d of [-1, 1]) { s.box(G1, OX + d * 3.15, 3.95, -6.35, 0.22, 4.1, 0.3); s.box(G1, OX + d * 1.95, 3.8, -6.3, 0.14, 3.4, 0.2); }
      const P1 = "#ffd040", MOUTH = "#2e1a08";
      pipes(s, OX, OY, -6.18, 11, 0.24, 0.1, 3.0, 0.12, P1, MOUTH, false, "#ffe9a8");
      for (const d of [-1, 1]) {
        pipes(s, OX + d * 2.55, OY, -6.22, 5, 0.22, 0.09, 2.2, 0.13, P1, MOUTH, true, "#ffe9a8");
        s.box(G1, OX + d * 2.55, OY + 2.62, -6.22, 1.2, 0.16, 0.3);
        s.cone(G1, [OX + d * 2.55, OY + 2.7, -6.22], [OX + d * 2.55, OY + 3.2, -6.22], 0.3, { seg: 8 });
      }
      s.box(G1, OX, OY + 3.1, -6.2, 3.8, 0.16, 0.3);
      s.box("#ffd27a", OX, OY - 0.12, -6.195, 6.6, 0.03, 0.01, { glow: true });
      for (const d of [-1, 1]) s.box("#ffd27a", OX + d * 3.1, 3.95, -6.195, 0.03, 4.1, 0.01, { glow: true });
      const SY = OY + 3.5;
      s.cyl(GOLD, [OX, SY, -6.15], [OX, SY + 0.05, -6.15], 0.28, 0.28, { seg: 16 });
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; s.box(GOLD, OX + Math.cos(a) * 0.44, SY + 0.03 + Math.sin(a) * 0.44, -6.14, 0.26, 0.05, 0.04, { r: [0, 0, a] }); }
      // a gold rail along the stage's back
      s.box(G1, OX, 1.98, -5.7, 6.4, 0.06, 0.08);
      // nothing on the floor: the conductor needs all of it
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // a balcony on golden maidens: a deep wall behind, the maidens in front, a gold cornice and rosettes
      s.box("#5a3c14", (a + b) / 2, (y0 + y) / 2, zb + 0.08, b - a, y - y0, 0.12);
      const n = Math.max(2, Math.round((b - a) / 0.9)), w = (b - a) / n, h = y - y0 - 0.16;
      for (let i = 0; i <= n; i++) maiden(s, a + i * w, y0, (zb + zf) / 2 + 0.06, h, C[2], C[1]);
      s.box(C[1], (a + b) / 2, y - 0.12, zf - 0.02, b - a + 0.1, 0.12, 0.1);
      for (let x = a + w / 2; x < b; x += w) bead(s, "#ffe7a0", x, y - 0.12, zf + 0.04, [0.06, 0.05, 0.03]);
      slab(a - 0.06, b + 0.06, y, C[2], 0.1);
    },
    // two chandeliers, swaying a very little
    live(group) {
      const c = new Solid();
      c.cyl("#c89a3a", [0, 0, 0], [0, 3, 0], 0.025, 0.025, { seg: 5 });
      bead(c, GOLD, 0, 0, 0, 0.18);
      for (const [r, y, n] of [[1.1, -0.25, 12], [0.7, 0.2, 8], [0.36, 0.55, 6]]) {
        c.ring(GOLD, 0, y, 0, r, 0.04, { r: [PI / 2, 0, 0] });
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r; c.cyl("#fff6e0", [x, y, z], [x, y + 0.14, z], 0.03, 0.03, { seg: 5 }); c.cone("#ffe9a0", [x, y + 0.14, z], [x, y + 0.28, z], 0.045, { seg: 5, glow: true }); c.cone("#f0e4c0", [x, y - 0.04, z], [x, y - 0.2, z], 0.035, { seg: 4 }); }
      }
      const mats = [toon({ color: "#e8dcc8" }), outline("#1a1006", 0.024), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })], geo = weld(c.l), gl = weld(c.glow), gs = [];
      for (const x of [4.4, 21.4]) { const g = new T.Group(); g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1]), new T.Mesh(gl, mats[2])); g.position.set(x, 5.4, -4.9); g.scale.setScalar(0.8); g.userData.x = x; group.add(g); gs.push(g); }
      return (f, cx, LEN) => { for (const g of gs) { g.position.x = Math.round((cx - g.userData.x) / LEN) * LEN + g.userData.x; g.rotation.z = Math.sin(f.t * 0.7 + g.userData.x) * 0.04; g.rotation.y = f.t * 0.05; } };
    },
  },
};

export const GROUND6 = {
  // light oak boards, laid in long staggered rows
  concerthouse: (x, N, q) => {
    x.fillStyle = "#b08c62"; x.fillRect(0, 0, N, N);
    const R = 12, h = N / R;
    for (let r = 0; r < R; r++) {
      let px = -((r % 3) * 40);
      while (px < N) { const w = 90 + q() * 60; x.fillStyle = mix("#c49e70", "#9c7a52", q()); x.fillRect(px + 1, r * h + 1, w - 2, h - 2); x.fillStyle = "rgba(255,240,210,.12)"; x.fillRect(px + 4, r * h + 3, w - 10, 3); px += w; }
    }
  },
  // cobbles of the yard, moss between them
  schubert: (x, N, q) => {
    x.fillStyle = "#5c574c"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 900; i++) { const cx = q() * N, cy = q() * N; x.fillStyle = mix("#9a9280", "#6e685a", q()); x.beginPath(); x.ellipse(cx, cy, 9 + q() * 7, 7 + q() * 5, q() * 3, 0, TAU); x.fill(); x.fillStyle = "rgba(255,250,230,.1)"; x.beginPath(); x.ellipse(cx - 2, cy - 2, 5, 3, 0, 0, TAU); x.fill(); }
    for (let i = 0; i < 260; i++) { x.fillStyle = "rgba(80,110,60,.45)"; x.fillRect(q() * N, q() * N, 3, 2); }
  },
  // honey floorboards, nailed down
  haydn: (x, N, q) => {
    x.fillStyle = "#8a6440"; x.fillRect(0, 0, N, N);
    const R = 8, h = N / R;
    for (let r = 0; r < R; r++) {
      x.fillStyle = mix("#b08454", "#94683e", q()); x.fillRect(0, r * h + 2, N, h - 4);
      x.fillStyle = "rgba(60,36,18,.35)"; for (let k = 0; k < 8; k++) x.fillRect(q() * N, r * h + 6 + q() * (h - 14), 30 + q() * 60, 2);
      x.fillStyle = "#4a3018"; for (let px = (r % 2) * 128 + 6; px < N; px += 256) { x.fillRect(px, r * h + 8, 3, 3); x.fillRect(px, r * h + h - 11, 3, 3); }
    }
  },
  // wet cobbles, shining
  papageno: (x, N, q) => {
    x.fillStyle = "#38364a"; x.fillRect(0, 0, N, N);
    const R = 10, h = N / R;
    for (let r = 0; r < R; r++) {
      let px = -((r % 2) * 22);
      while (px < N) { const w = 36 + q() * 16; x.fillStyle = mix("#6e6c86", "#52506a", q()); x.beginPath(); x.roundRect(px + 2, r * h + 2, w - 4, h - 4, 8); x.fill(); x.fillStyle = "rgba(200,210,255,.18)"; x.fillRect(px + 7, r * h + 6, w - 16, 3); px += w; }
    }
    for (let i = 0; i < 14; i++) { x.fillStyle = "rgba(150,170,230,.25)"; x.beginPath(); x.ellipse(q() * N, q() * N, 24 + q() * 30, 8 + q() * 8, 0, 0, TAU); x.fill(); }
  },
  // a parquet of squares with gold set in it
  goldenhall: (x, N, q) => {
    const n = 8, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      for (let k = 0; k < 4; k++) { x.fillStyle = mix("#b08050", "#8e6438", q()); if ((i + j) % 2) x.fillRect(i * w + k * (w / 4), j * w, w / 4 - 1, w); else x.fillRect(i * w, j * w + k * (w / 4), w, w / 4 - 1); }
      x.strokeStyle = "rgba(240,200,110,.55)"; x.lineWidth = 3; x.strokeRect(i * w + 1.5, j * w + 1.5, w - 3, w - 3);
      x.fillStyle = "rgba(250,214,120,.7)"; x.beginPath(); x.moveTo(i * w, j * w - 7); x.lineTo(i * w + 7, j * w); x.lineTo(i * w, j * w + 7); x.lineTo(i * w - 7, j * w); x.fill();
    }
  },
};
