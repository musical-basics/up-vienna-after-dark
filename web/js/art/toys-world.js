// LAMPLIT TOYS, the town: a stretch of each place, welded into one piece and laid
// end to end.
import { T, Solid, weld } from "./toys-kit.js";
import { maker, mix, PI, TAU, propsOf, LAMPX, resolvePlace } from "./kit.js";
import { CONFIG } from "../config.js";
import { SEEDS_M } from "../marsh.js";
import { SEEDS_D } from "../danube.js";
import { PLACES, GROUND } from "./toys-places.js";

const GOLD_ = "#f2bd3f", LIT = ["#ffd27a", "#ffbf5e", "#ffe0a0"], OFF = "#12142e";
const LG = CONFIG.ledges, HT = LG.heights.map((h) => h / 100);
export const LEN = LG.period / 100, LANES = 5.4, LEDGE_Z = (LG.z - 0.5) * LANES;

function house(s, q, x, z, w, h, d, col, o = {}) {
  const dark = mix(col, "#080a1c", 0.45), pale = mix(col, "#ffffff", 0.14), roofC = o.roof || mix("#7a3a44", "#1a1636", 0.35);
  s.box(col, x, h / 2, z - d / 2, w, h, d);
  s.box(pale, x, h + 0.03, z - d / 2 + 0.03, w + 0.2, 0.12, d + 0.16); s.box(pale, x, 1.12, z + 0.03, w + 0.06, 0.07, 0.1); s.box(dark, x, 0.12, z + 0.04, w + 0.1, 0.24, 0.16);
  const kind = o.kind ?? Math.floor(q() * 3), rh = 0.7 + q() * 0.5;
  if (kind === 0) s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), roofC, { p: [x, h + 0.08 + rh / 2, z - d / 2], s: [w * 1.16, rh, d * 1.16], r: [0, PI / 4, 0] });
  else if (kind === 1) { const g = new T.BufferGeometry(), a = w / 2 + 0.14, b = d / 2 + 0.12, v = [[-a, 0, b], [a, 0, b], [0, rh, b], [-a, 0, -b], [a, 0, -b], [0, rh, -b]], f = [[0, 1, 2], [4, 3, 5], [0, 2, 5], [0, 5, 3], [2, 1, 4], [2, 4, 5]], P = []; for (const t of f) for (const i of t) P.push(...v[i]); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); s.add(g, roofC, { p: [x, h + 0.08, z - d / 2] }); s.box(dark, x, h + 0.3, z + 0.13, 0.34, 0.42, 0.06); s.box(q() < 0.6 ? LIT[0] : OFF, x, h + 0.3, z + 0.17, 0.2, 0.28, 0.03, { glow: true }); }
  else { s.add(new T.CylinderGeometry(0.62, Math.SQRT1_2, 1, 4, 1), roofC, { p: [x, h + 0.08 + rh * 0.36, z - d / 2], s: [w * 1.12, rh * 0.72, d * 1.1], r: [0, PI / 4, 0] }); }
  if (q() < 0.8) { const cx = x + (q() - 0.5) * w * 0.6; s.box(dark, cx, h + rh * 0.75, z - d * 0.45, 0.24, 0.8, 0.24); s.box(pale, cx, h + rh * 0.75 + 0.42, z - d * 0.45, 0.32, 0.09, 0.32); }
  const n = Math.max(2, Math.round(w / 0.78)), gw = w / n;
  for (let y = 1.62; y < h - 0.4; y += 0.98) for (let i = 0; i < n; i++) {
    const wx = x - w / 2 + gw * (i + 0.5), lit = q() < (o.lit ?? 0.3);
    s.box(pale, wx, y, z + 0.02, 0.44, 0.66, 0.06); s.box(lit ? LIT[Math.floor(q() * 3)] : OFF, wx, y, z + 0.05, 0.34, 0.56, 0.04, { glow: lit });
    s.box(pale, wx, y, z + 0.08, 0.035, 0.56, 0.03); s.box(pale, wx, y + 0.06, z + 0.08, 0.34, 0.035, 0.03); s.box(pale, wx, y - 0.36, z + 0.07, 0.52, 0.06, 0.16);
    if (q() < 0.3) for (const k of [-1, 1]) s.box(mix(col, "#1a3a4a", 0.6), wx + 0.31 * k, y, z + 0.04, 0.15, 0.62, 0.05);
    if (!o.plain && q() < 0.2) for (let k = 0; k < 3; k++) s.ball(["#d84a5e", "#f2bd3f", "#8f5fc8"][k], wx - 0.14 + k * 0.14, y - 0.3, z + 0.15, 0.07);
  }
  // the door and the shop
  const dx = x + (q() < 0.5 ? -1 : 1) * w * 0.26;
  s.box(pale, dx, 0.56, z + 0.02, 0.62, 1.04, 0.07); s.box(mix("#6b3a24", "#101028", 0.25), dx, 0.52, z + 0.06, 0.48, 0.92, 0.05); s.ball("#f2bd3f", dx + 0.16, 0.5, z + 0.1, 0.035);
  const sx = x - (dx - x), sw = w * 0.42;
  if (sw > 0.7 && !o.plain) { const lit = q() < 0.6; s.box(pale, sx, 0.62, z + 0.02, sw + 0.12, 0.72, 0.06); s.box(lit ? LIT[1] : OFF, sx, 0.62, z + 0.05, sw, 0.6, 0.04, { glow: lit }); s.box(pale, sx, 0.62, z + 0.08, 0.04, 0.6, 0.03);
    const aw = ["#c8415a", "#3a8f9a", "#c98a2e"][Math.floor(q() * 3)]; const m = 6; for (let i = 0; i < m; i++) s.box(i % 2 ? "#e9dcc4" : aw, sx - (sw + 0.2) / 2 + ((i + 0.5) / m) * (sw + 0.2), 1.04, z + 0.2, (sw + 0.2) / m, 0.05, 0.46, { r: [0.5, 0, 0] }); }
}
function lampPost(s, x, z, h = 2.0) { s.cyl("#2c3468", [x, 0, z], [x, h, z], 0.05, 0.035, { seg: 8 }); s.lathe("#2c3468", [[0.001, 0], [0.16, 0], [0.12, 0.12], [0.06, 0.3], [0.001, 0.3]], { p: [x, 0, z], seg: 10 }); s.box("#2c3468", x, h, z, 0.34, 0.04, 0.34); s.add(new T.CylinderGeometry(0.21, 0.13, 0.36, 4, 1), "#fff0b8", { p: [x, h + 0.2, z], r: [0, PI / 4, 0], glow: true }); s.add(new T.ConeGeometry(0.28, 0.22, 4), "#2c3468", { p: [x, h + 0.49, z], r: [0, PI / 4, 0] }); s.ball("#2c3468", x, h + 0.62, z, 0.05); }
// a lamp on a chain, where there is a roof
function hung(s, x, z) { s.cyl("#3a2c4a", [x, 2.5, z], [x, 7.5, z], 0.02, 0.02, { seg: 6 }); s.lathe("#3a4078", [[0.36, 2.2], [0.3, 2.3], [0.1, 2.44], [0.001, 2.5]], { p: [x, 0, z], seg: 18 }); s.ball("#fff0b8", x, 2.2, z, [0.16, 0.14, 0.16], { glow: true }); }
const tree = (s, q, x, z, h, col) => { s.cyl("#4a2f2a", [x, 0, z], [x, h * 0.3, z], 0.12, 0.09, { seg: 8 }); for (let i = 0; i < 3; i++) s.cone(mix(col, "#ffffff", i * 0.05), [x, h * (0.2 + i * 0.24), z], [x, h * (0.62 + i * 0.2), z], (0.75 - i * 0.18) * h * 0.26, { seg: 9 }); };

export function chunk(place) {
  place = resolvePlace(place);
  const s = new Solid(), pl = new Solid(), L = LEN, q = maker({
    lusthaus: 353, chestnuts: 359, liliput: 367, ghosttrain: 373, augarten: 379, hietzing: 383, zoo: 389, obelisk: 397, ruin: 401, neptune: 409, coaches: 419, orangery: 421, courttheatre: 431, mirrorroom: 433, composers: 439,
    votive: 443, university: 449, cityhall: 457, burgtheater: 461, parliament: 463, heroes: 467, mariatheresa: 479, dinosaurs: 487, butterflies: 491, dollhospital: 499, trebleclef: 503, cabbage: 509, pavilions: 521, stcharles: 523, tallfountain: 541,
    street: 9, gate: 31, vineyard: 57, alley: 83, market: 23, kaffeehaus: 47, fair: 61, workshop: 73, rooftops: 91, clocktower: 107, snow: 127, river: 139, cemetery: 151, maze: 163, opera: 173,
    library: 179, gloriette: 181, catacombs: 191, naschmarkt: 193, carousel: 197, harbor: 199, ridinghall: 211, palmhouse: 223, belvedere: 227, organloft: 229, tramdepot: 233, theatre: 239, observatory: 241, canal: 251, citadel: 257,
    ballroom: 263, silverhall: 269, albertina: 271, operaroof: 277, fiddler: 281, concerthouse: 283, schubert: 293, haydn: 307, papageno: 311, goldenhall: 313, steamer: 317, greifenstein: 331, krems: 337, orchard: 347, bluetower: 349,
    ...SEEDS_M, ...SEEDS_D,
  }[place] || 191), N = PLACES[place];
  for (const x of LAMPX[place] || []) { if (N && N.lamp) N.lamp(s, x / 100, -3.55); else if (place === "workshop" || place === "clocktower" || (N && N.hung)) hung(s, x / 100, -3.3); else lampPost(s, x / 100, -3.55, place === "vineyard" ? 1.35 : 2.0); }
  ledges(s, place, maker(place === "gate" ? 61 : 19));
  const under = (x, m = 0) => (LG.places[place] || []).some((l) => l.h === 1 && x > l.x0 / 100 - 1.4 - m && x < l.x1 / 100 + 0.3 + m);
  if (N) N.build(s, pl, q, { house, tree, lampPost, L, under });
  else if (place === "street") {
    const cols = ["#6a4a8c", "#3f6496", "#8a6446", "#2f7272", "#8c4a58", "#4f558c", "#6f7a44"];
    s.box("#3a4170", L / 2, 0.06, -4.55, L, 0.12, 1.5); s.box("#525a92", L / 2, 0.07, -3.84, L, 0.15, 0.12);
    let x = 0, i = 0; const ws = [2.6, 3.4, 2.4, 3.8, 2.9, 2.3, 3.6, 2.7, 2.7];
    for (const w of ws) { if (x + w > L + 0.01) break; house(s, q, x + w / 2, -5.2, w - 0.06, 2.3 + q() * 1.2, 2.2, cols[i % 7], { lit: 0.3 }); x += w; i++; }
    if (x < L) house(s, q, (x + L) / 2, -5.2, L - x - 0.06, 3.2, 2.2, cols[i % 7]);
    x = 0; while (x < L - 1) { const w = 2.2 + q() * 1.4; house(s, q, x + w / 2, -9.4, w, 3.0 + q() * 1.5, 1.6, mix(cols[Math.floor(q() * 7)], "#10123a", 0.55), { lit: 0.16, roof: "#2b2450" }); x += w + 0.3; }
    // a church, a clock
    const cx = 8.6, cz = -13; s.box("#3a3570", cx, 3, cz, 2, 6, 2); s.add(new T.ConeGeometry(1.5, 4.6, 4), "#2f2a64", { p: [cx, 8.3, cz], r: [0, PI / 4, 0] }); s.cyl("#f7e3b0", [cx, 5.0, cz + 1.0], [cx, 5.0, cz + 1.08], 0.6, 0.6, { seg: 24, glow: true }); s.box("#2a1c40", cx, 5.16, cz + 1.12, 0.07, 0.42, 0.04); s.box("#2a1c40", cx + 0.14, 5.0, cz + 1.12, 0.34, 0.07, 0.04);
    s.ball("#3d4f86", 19.5, 5.6, -14, [2.4, 2.4, 2.4]); s.box("#343c74", 19.5, 2.6, -14, 4.4, 5.2, 4); s.cyl("#f2bd3f", [19.5, 8, -14], [19.5, 8.9, -14], 0.12, 0.02);
    // the poster column, barrels, a cart of apples
    const CX = 24.0; s.cyl("#8a7a5c", [CX, 0, -3.9], [CX, 1.5, -3.9], 0.36, 0.36, { seg: 18 }); s.cyl("#2f7272", [CX, 1.5, -3.9], [CX, 1.6, -3.9], 0.46, 0.46, { seg: 18 }); s.add(new T.ConeGeometry(0.44, 0.4, 18), "#2f7272", { p: [CX, 1.8, -3.9] }); s.box("#e9dcc4", CX, 0.9, -3.53, 0.34, 0.5, 0.02); s.box("#c8415a", CX, 1.0, -3.51, 0.24, 0.12, 0.02);
    for (const [bx, bz] of [[14.2, -4.0], [14.75, -4.15], [14.45, -3.65]]) { s.cyl("#7a4c2c", [bx, 0.12, bz], [bx, 0.66, bz], 0.2, 0.2, { seg: 14 }); s.ring("#2c3468", bx, 0.26, bz, 0.205, 0.022, { r: [PI / 2, 0, 0] }); s.ring("#2c3468", bx, 0.54, bz, 0.205, 0.022, { r: [PI / 2, 0, 0] }); }
  } else if (place === "alley") {
    // tall houses, shoulder to shoulder, none of them straight
    const cols = ["#4a3f70", "#34507a", "#5c4a4a", "#2c5a60", "#6a3f54", "#45457a", "#4f5a3c"], tall = (x, w, z, h, col, lean) => {
      const g = new Solid(); house(g, q, 0, 0, w, h, 2.4, col, { lit: 0.13, plain: true });
      const m = new T.Matrix4().makeRotationZ(lean).setPosition(x, -0.05, z);
      for (const o of g.l) s.l.push({ ...o, m: m.clone().multiply(o.m) }); for (const o of g.glow) s.glow.push({ ...o, m: m.clone().multiply(o.m) });
      // an upper floor that leans out over the alley, on beams
      if (q() < 0.65) { const y = 1.9 + q() * 0.8; s.box(mix(col, "#14122e", 0.2), x + lean * -y, y + 0.7, z + 0.22, w * 0.86, 1.4, 0.5, { r: [0, 0, lean] }); for (const k of [-0.36, 0, 0.36]) s.box("#3a2430", x + k * w * 0.8 - lean * y, y - 0.12, z + 0.2, 0.1, 0.34, 0.4, { r: [0.5, 0, lean] }); for (const k of [-0.25, 0.25]) { const lit = q() < 0.2; s.box(mix(col, "#ffffff", 0.14), x + k * w * 0.8 - lean * y, y + 0.72, z + 0.48, 0.42, 0.6, 0.05, { r: [0, 0, lean] }); s.box(lit ? LIT[1] : OFF, x + k * w * 0.8 - lean * y, y + 0.72, z + 0.51, 0.32, 0.5, 0.04, { r: [0, 0, lean], glow: lit }); } for (const t of [-0.5, 0.5]) s.box("#3a2430", x + t * w * 0.86 - lean * y, y + 0.7, z + 0.49, 0.08, 1.44, 0.05, { r: [0, 0, lean] }); }
    };
    let x = 0, i = 0;
    while (x < L - 1.2) { const w = Math.min(L - x, 1.7 + q() * 1.1); tall(x + w / 2, w - 0.04, -4.6 - q() * 1.1, 4.2 + q() * 2.2, cols[i % 7], (i % 2 ? 1 : -1) * (0.02 + q() * 0.06)); x += w; i++; }
    if (x < L) tall((x + L) / 2, L - x - 0.04, -5.1, 5.2, cols[i % 7], 0);
    x = 0.8; while (x < L - 1) { const w = 2 + q() * 1.2; house(s, q, x + w / 2, -9.2, w, 6.4 + q() * 2.6, 1.4, mix(cols[Math.floor(q() * 7)], "#0c0e30", 0.62), { lit: 0.08, roof: "#231e44" }); x += w + 0.2; }
    // washing from side to side, barrels, a broken wheel, puddles of moon
    for (let k = 0; k < 5; k++) { const a = 1.5 + k * 5.2 + q() * 1.4, b = a + 2.6 + q() * 1.2, y = 2.9 + q() * 0.9; s.tube("#b9b9d8", [[a, y, -4.3], [(a + b) / 2, y - 0.2, -4.1], [b, y + 0.15, -4.3]], 0.012, { seg: 12 }); for (let j = 0; j < 5; j++) s.box(["#6a6688", "#58708c", "#7a5a70", "#5c5c84", "#587878"][j], a + 0.35 + j * ((b - a - 0.5) / 4), y - 0.36 + Math.abs(j - 2) * 0.03, -4.14, 0.26, 0.4, 0.02, { r: [0, 0, 0.06 * (j % 2 ? 1 : -1)] }); }
    for (const [bx, bz] of [[3.4, -3.85], [3.85, -4.0], [10.4, -3.9], [16.1, -3.9], [25.3, -3.8]]) { s.cyl("#5c3a24", [bx, 0, bz], [bx, 0.56, bz], 0.2, 0.2, { seg: 14 }); for (const h of [0.14, 0.42]) s.ring("#2a2f5c", bx, h, bz, 0.205, 0.022, { r: [PI / 2, 0, 0] }); }
    s.ring("#5c3a24", 24.2, 0.42, -3.9, 0.4, 0.05, { r: [0.15, 0, 0] }); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; s.cyl("#5c3a24", [24.2, 0.42, -3.9], [24.2 + Math.cos(a) * 0.4, 0.42 + Math.sin(a) * 0.4, -3.9], 0.022); }
    for (let k = 0; k < 8; k++) pl.ball("#3c4a86", 1.5 + k * 3.3 + q(), 0.005, -2.4 + q() * 4.4, [0.5 + q() * 0.4, 0.006, 0.24 + q() * 0.14]);
  } else if (place === "gate") {
    s.box("#2c3a3f", L / 2, 0.03, -4.6, L, 0.06, 2.2);
    const wall = (x0, x1) => { s.box("#5a5488", (x0 + x1) / 2, 1.15, -5.5, x1 - x0, 2.3, 0.9); s.box("#6b649c", (x0 + x1) / 2, 2.34, -5.5, x1 - x0, 0.14, 1.06); for (let x = x0 + 0.3; x < x1 - 0.1; x += 0.86) s.box("#655e96", x, 2.62, -5.18, 0.5, 0.46, 0.26); for (let i = 0; i < (x1 - x0) * 5; i++) { const bx = x0 + q() * (x1 - x0), by = 0.2 + Math.floor(q() * 7) * 0.3; s.box(q() < 0.5 ? "#4c4778" : "#686196", bx, by, -5.06, 0.36 + q() * 0.14, 0.2, 0.06); } for (let x = x0 + 1.2; x < x1 - 0.5; x += 2.4) { s.box("#16142e", x, 1.35, -5.04, 0.12, 0.6, 0.05); s.box("#16142e", x, 1.45, -5.03, 0.36, 0.12, 0.05); } };
    const gate = (x, k) => {
      for (const d of [-1, 1]) { const tx = x + d * 1.75 * k; s.cyl("#6a62a0", [tx, 0, -5.2], [tx, 4.1 * k, -5.2], 0.92 * k, 0.84 * k, { seg: 20 }); s.cyl("#7a72b0", [tx, 4.1 * k, -5.2], [tx, 4.5 * k, -5.2], 1.04 * k, 1.04 * k, { seg: 20 }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; s.box("#7a72b0", tx + Math.cos(a) * 0.92 * k, 4.65 * k, -5.2 + Math.sin(a) * 0.92 * k, 0.3, 0.34, 0.3, { r: [0, -a, 0] }); } s.add(new T.ConeGeometry(0.96 * k, 1.7 * k, 18), "#a8434e", { p: [tx, 5.5 * k, -5.2] }); s.ball("#f2bd3f", tx, 6.4 * k, -5.2, 0.1); s.box("#ffd27a", tx, 2.9 * k, -4.34 * 1 - (k - 1) * 0.5, 0.3, 0.56, 0.12, { glow: true }); s.box("#16142e", tx, 1.5 * k, -4.33 - (k - 1) * 0.5, 0.16, 0.5, 0.1); }
      s.box("#5f588f", x, 1.65 * k, -5.35, 2.4 * k, 3.3 * k, 1.1); s.box("#7a72b0", x, 3.34 * k, -5.3, 2.5 * k, 0.16, 1.3);
      const aw = 0.78 * k; s.box("#ffc766", x, 0.85 * k, -4.78, aw * 2, 1.7 * k, 0.05, { glow: true }); s.add(new T.CircleGeometry(aw, 24, 0, PI), "#ffc766", { p: [x, 1.7 * k, -4.755], glow: true }); s.add(new T.TorusGeometry(aw + 0.07, 0.12, 8, 24, PI), "#8a82c0", { p: [x, 1.7 * k, -4.74] }); for (const d of [-1, 1]) s.box("#8a82c0", x + d * (aw + 0.07), 0.85 * k, -4.74, 0.22, 1.7 * k, 0.16);
      for (let i = -3; i <= 3; i++) s.cyl("#241a2c", [x + i * aw * 0.29, 0, -4.66], [x + i * aw * 0.29, (1.7 + Math.sqrt(Math.max(0, 1 - (i * 0.29) ** 2)) * 0.76) * k, -4.66], 0.04, 0.04, { seg: 6 }); for (let i = 1; i < 7; i++) s.box("#241a2c", x, i * 0.33 * k, -4.66, aw * 2, 0.05, 0.05);
      s.box("#c8415a", x, 2.9 * k, -4.72, 0.5, 0.56, 0.05); s.box("#f4ead2", x, 2.9 * k, -4.68, 0.5, 0.16, 0.05);
    };
    gate(2.8, 1); wall(5.2, L); wall(0, 0.4);
    for (let i = 0; i < 12; i++) tree(s, q, 1 + i * 2.2 + q(), -8.4 - q() * 3, 4.2 + q() * 2.4, ["#24584e", "#2a4a66", "#1f4a44"][i % 3]);
    house(s, q, 15.6, -4.9, 1.9, 1.9, 1.2, "#8a6446", { kind: 1, lit: 0.8 });
    for (let i = 0; i < 9; i++) { const x = [6.2, 6.8, 15, 16.6, 25.2, 25.8, 0.6, 5.6, 24.8][i]; s.ball(["#2f6a4c", "#3a7a52"][i % 2], x, 0.18, -4.6 + q() * 0.4, [0.34 + q() * 0.2, 0.26, 0.3]); }
  } else {
    s.box("#2e4a36", L / 2, 0.02, -6.4, L, 0.05, 5);
    // rows of vines on wires, climbing away
    for (let r = 0; r < 4; r++) {
      const z = -4.5 - r * 1.75, y = r * 0.24, free = (x) => (r < 3 && ((x > 2 && x < 7.4) || (x > 15.6 && x < 19.6))) || (r === 0 && under(x));
      for (let x = 0.25; x < L; x += 0.88) {
        if (free(x)) continue;
        s.cyl("#6b4630", [x, y, z], [x, y + 0.82, z], 0.04, 0.034, { seg: 6 });
        for (let k = 0; k < 6; k++) s.add(new T.IcosahedronGeometry(1, 0), ["#3f8a4a", "#357a48", "#59a850", "#2f6f4a"][Math.floor(q() * 4)], { p: [x + (q() - 0.5) * 0.9, y + 0.4 + q() * 0.4, z + (q() - 0.5) * 0.2], s: [0.13 + q() * 0.07, 0.1 + q() * 0.05, 0.1], r: [q() * 3, q() * 3, 0] });
        if (r < 2 && q() < 0.65) for (let k = 0; k < 6; k++) s.ball("#9a62d8", x + (k % 3) * 0.06 - 0.05, y + 0.36 - Math.floor(k / 3) * 0.07, z + 0.18, 0.045);
        if (!free(x + 0.88) && x + 0.88 < L) for (const h of [0.5, 0.74]) s.box("#8a8fb8", x + 0.44, y + h, z, 0.88, 0.014, 0.014);
      }
    }
    for (const [hx, w, c] of [[4.7, 4.2, "#8a6446"], [17.6, 3.0, "#7a4a58"]]) { house(s, q, hx, -5.6, w, 1.75, 2.4, c, { kind: 1, lit: 1, roof: "#8a4038" }); s.cyl("#5c3a2a", [hx + w / 2 - 0.2, 1.7, -5.5], [hx + w / 2 - 0.2, 1.7, -4.7], 0.04); s.ball("#4f9a4c", hx + w / 2 - 0.2, 1.46, -4.7, 0.22); for (const tx of [-0.9, 0.9]) { s.box("#7a4c2c", hx + tx, 0.44, -4.6, 0.8, 0.06, 0.44); for (const lx of [-0.3, 0.3]) s.box("#5c3a2a", hx + tx + lx, 0.22, -4.6, 0.06, 0.44, 0.36); s.cyl("#fff0b8", [hx + tx, 0.47, -4.6], [hx + tx, 0.64, -4.6], 0.035, 0.035, { seg: 8, glow: true }); s.cyl("#8c2a44", [hx + tx + 0.2, 0.47, -4.6], [hx + tx + 0.2, 0.62, -4.6], 0.05, 0.06, { seg: 8 }); } }
    for (const [bx, bz] of [[10.3, -4.1], [18.6, -4.05]]) { s.add(new T.CylinderGeometry(0.34, 0.34, 0.8, 16), "#7a4c2c", { p: [bx, 0.34, bz], r: [PI / 2, 0, 0] }); for (const k of [-0.24, 0.24]) s.ring("#2c3468", bx, 0.34, bz + k, 0.345, 0.028); }
    // hills, with the rows drawn on them
    for (const [hx, hz, rx, ry, c] of [[3, -22, 13, 4.2, "#1f4650"], [17, -24, 15, 5.0, "#1c3f4e"], [10, -16, 10, 2.4, "#245048"], [24, -17, 11, 2.8, "#225048"]]) { s.ball(c, hx, -0.4, hz, [rx, ry, 5]); for (let r = 0; r < 7; r++) for (let k = -26; k <= 26; k++) { const u = (k / 26) * 0.94, v = 0.16 + r * 0.13, x = hx + u * rx * Math.sqrt(1 - v * v * 0.5), yy = ry * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - r * 0.12) - 0.4, zz = hz + 5 * Math.sqrt(Math.max(0, 1 - u * u - Math.pow((yy + 0.4) / ry, 2))); if (yy > 0.3) pl.add(new T.IcosahedronGeometry(1, 0), k % 2 ? "#3f8468" : "#2f6a5e", { p: [x, yy, zz], s: [0.3, 0.13, 0.16] }); } }
  }
  // a little foreground, nearer than anybody walks
  const near = maker(5);
  if (!(N && (N.inside || N.high || N.bare))) for (let x = 1.2; x < L; x += 3.6 + near() * 2) {
    if (place === "vineyard") for (let j = 0; j < 7; j++) pl.cone(["#1f4a38", "#27573f"][j % 2], [x + j * 0.11, 0, 3.5], [x + j * 0.11 + (j - 3) * 0.06, 0.24 + near() * 0.16, 3.5], 0.06, { seg: 4 });
    else { for (const d of [0, 1.1]) { pl.cyl("#23264e", [x + d, 0, 3.5], [x + d, 0.34, 3.5], 0.06); pl.ball((N && N.near) || "#2c3060", x + d, 0.39, 3.5, 0.085); } pl.tube("#23264e", [[x, 0.3, 3.5], [x + 0.55, 0.1, 3.5], [x + 1.1, 0.3, 3.5]], 0.022, { seg: 10 }); }
  }
  // the city behind it all
  const far = maker(77), fz = place === "vineyard" ? -33 : N && N.high ? -24 : -19, fc = place === "vineyard" ? "#4a4c9c" : "#34347c", top = place === "vineyard" ? 3.6 : N && N.high ? 1.6 : 4.2;
  if (!(N && (N.inside || N.city === false))) for (let x = 0; x < L; ) { const w = 1.2 + far() * 1.6, h = top + far() * 1.6; s.box(fc, x + w / 2, h / 2, fz, w, h, 1); const k = far(); if (k < 0.4) s.add(new T.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4, 1), fc, { p: [x + w / 2, h + 0.5, fz], s: [w, 1, 1], r: [0, PI / 4, 0] }); else if (k < 0.52) s.ball(fc, x + w / 2, h, fz, [w * 0.5, w * 0.5, 0.5]); for (let i = 0; i < 5; i++) if (far() < 0.5) s.box("#ffca70", x + 0.2 + far() * (w - 0.4), h - 0.3 - far() * 1.2, fz + 0.52, 0.13, 0.22, 0.02, { glow: true }); x += w; }
  if (place !== "street" && !N) { const cx = L * 0.36; s.box(fc, cx, 3, fz + 0.4, 1.5, 7, 1.2); s.add(new T.ConeGeometry(1.0, 6, 4), fc, { p: [cx, 9.4, fz + 0.4], r: [0, PI / 4, 0] }); s.ball(fc, L * 0.8, 5.2, fz + 0.4, [1.7, 1.9, 1]); s.box(fc, L * 0.8, 2.6, fz + 0.4, 3.2, 5.2, 1); s.cyl(fc, [L * 0.8, 7, fz + 0.4], [L * 0.8, 7.9, fz + 0.4], 0.16, 0.05); }
  return { solid: weld(s.l), plain: pl.l.length ? weld(pl.l) : null, glow: s.glow.length ? weld(s.glow) : null };
}

/* ------------------------------------------------------------------ ledges -- */
function ledges(s, place, q) {
  place = resolvePlace(place);
  const list = LG.places[place] || [];
  let mid, zd, zf, zb;                                   // the first height stands a little forward, the second a little back
  const stand = (h) => { zf = h === 2 ? LEDGE_Z - 0.06 : LEDGE_Z + 0.64; zb = h === 2 ? LEDGE_Z - 0.82 : LEDGE_Z - 0.6; mid = h === 2 ? LEDGE_Z - 0.42 : LEDGE_Z + 0.2; zd = zf - zb; };
  stand(1);
  const C = { alley: ["#48406c", "#585080", "#7a72a8"], vineyard: ["#5b5f86", "#6a7096", "#4a8a52"], gate: ["#5a5488", "#6b649c", "#8a82b8"], street: ["#54508a", "#645e9a", "#8f88c0"] }[place] || PLACES[place].ledge;
  const slab = (a, b, y, col, t = 0.1) => s.box(col, (a + b) / 2, y - t / 2, (zf + zb) / 2, b - a + 0.06, t, zd + 0.1);
  const block = (a, b, y0, y1, z0 = zb, z1 = zf - 0.04) => { s.box(C[0], (a + b) / 2, (y0 + y1) / 2, (z0 + z1) / 2, b - a, y1 - y0, z1 - z0); for (let y = y0 + 0.1; y < y1 - 0.12; y += 0.19) for (let x = a + 0.14 + q() * 0.2; x < b - 0.2; x += 0.3 + q() * 0.26) if (q() < 0.62) s.box(q() < 0.5 ? C[1] : mix(C[0], "#2a2a5a", 0.3), x, y, z1 + 0.01, 0.18 + q() * 0.14, 0.13, 0.05); };
  const steps = (x0, yT, yB, run, n) => { for (let i = 0; i < n; i++) { const y = yT + ((yB - yT) * i) / n - 0.02, u = x0 - (run * (i + 0.5)) / n; s.box(i % 2 ? C[1] : C[0], u, (y + yB) / 2, mid, run / n + 0.01, y - yB, 0.8); s.box(C[2], u, y + 0.015, mid, run / n + 0.02, 0.04, 0.82); } };
  const ladder = (x, yT, yB) => { const z = mid + 0.2, top = yT + 0.2; for (const d of [-0.34, -0.04]) s.cyl("#9a6a42", [x + d - 0.1, yB, z], [x + d, top, z], 0.034); for (let k = 1; k < 7; k++) { const t = k / 7, u = -0.1 * (1 - t), y = yB + (top - yB) * t; s.cyl("#8a5c38", [x - 0.34 + u, y, z], [x - 0.04 + u, y, z], 0.026, 0.026, { seg: 6 }); } };
  const plank = (x, yT, yB, run) => { const len = Math.hypot(run, yT - yB); s.box("#9a6a42", x - run / 2, (yT + yB) / 2, mid, len, 0.07, 0.46, { r: [0, 0, Math.atan2(yT - yB, run)] }); for (let k = 1; k < 6; k++) s.box("#7a5030", x - run * (1 - k / 6), yB + (yT - yB) * (k / 6) + 0.05, mid, 0.05, 0.04, 0.46, { r: [0, 0, Math.atan2(yT - yB, run)] }); };
  const arch = (x, y, r, lit) => { s.box(lit ? "#c98a3e" : "#12112c", x, y * 0.45, zf + 0.0, r * 2, y * 0.9, 0.04, { glow: lit }); s.add(new T.CircleGeometry(r, 16, 0, PI), lit ? "#c98a3e" : "#12112c", { p: [x, y * 0.9, zf + 0.021], glow: lit }); s.add(new T.TorusGeometry(r + 0.04, 0.05, 6, 16, PI), C[2], { p: [x, y * 0.9, zf + 0.02] }); };
  for (const l of list) {
    stand(l.h);
    const a = l.x0 / 100, b = l.x1 / 100, y = HT[l.h], y0 = l.h === 2 ? HT[1] : 0, k = list.indexOf(l);
    if (PLACES[place]) PLACES[place].ledge_(s, q, l, k, { a, b, y, y0, zf, zb, zd, mid, slab, block, C });
    else if (place === "vineyard") {
      block(a, b, y0, y - 0.04); slab(a, b, y, C[2]);
      for (let x = a + 0.1; x < b; x += 0.16) s.cone(q() < 0.5 ? "#5fa05a" : "#3f7f4c", [x, y - 0.03, zf + 0.02], [x + q() * 0.06 - 0.03, y + 0.05 + q() * 0.04, zf + 0.03], 0.035, { seg: 4 });
      if (l.h === 1) for (let x = a + 0.4; x < b - 0.3; x += 0.82) { if (list.some((m) => m.h === 2 && x > m.x0 / 100 - 0.3 && x < m.x1 / 100 + 0.2)) continue; s.cyl("#6b4630", [x, y, zb + 0.06], [x, y + 0.6, zb + 0.06], 0.035, 0.03, { seg: 6 }); for (let j = 0; j < 4; j++) s.add(new T.IcosahedronGeometry(1, 0), ["#357a48", "#3f8a4a", "#2f6f4a"][j % 3], { p: [x + (q() - 0.5) * 0.5, y + 0.3 + q() * 0.3, zb + 0.06], s: [0.14, 0.1, 0.09], r: [q() * 3, q() * 3, 0] }); }
    } else if (place === "gate") {
      block(a, b, y0, y - 0.04); slab(a, b, y, C[2]);
      if (l.h === 1) for (let x = a + 0.7; x < b - 0.5; x += 1.15) arch(x, 0.5, 0.27, q() < 0.4);
      if (l.h === 2) { s.box(C[1], (a + b) / 2, y + 0.13, zb + 0.04, b - a, 0.26, 0.14); for (let x = a + 0.2; x < b - 0.1; x += 0.56) s.box(C[1], x, y + 0.36, zb + 0.04, 0.32, 0.24, 0.16); }
    } else if (place === "alley") {
      if (l.h === 1 && k !== 2) { block(a, b, y0, y - 0.04); slab(a, b, y, C[2]); for (let x = a + 0.8; x < b - 0.6; x += 1.5) { s.box("#1a1430", x, 0.4, zf + 0.0, 0.56, 0.8, 0.04); s.box("#3a2430", x, 0.4, zf + 0.02, 0.46, 0.74, 0.03); s.ball(GOLD_, x + 0.15, 0.38, zf + 0.05, 0.03); } }
      else if (l.h === 1) { for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / 4) for (const z of [zb + 0.1, zf - 0.1]) s.cyl("#4a3040", [x, 0, z], [x, y, z], 0.05); for (let x = a; x < b; x += 0.24) s.box(q() < 0.5 ? "#6b4a3a" : "#5c3f34", x + 0.12, y - 0.04, (zf + zb) / 2, 0.22, 0.08, zd + 0.1); for (let k2 = 0; k2 < 5; k2++) s.box("#5c4638", a + 0.5 + k2 * 0.7, 0.2, zb + 0.4, 0.42, 0.4, 0.4); }
      else { for (let x = a + 0.12; x <= b; x += (b - a - 0.24) / 3) { s.cyl("#4a3040", [x, y0, zb + 0.1], [x, y, zb + 0.1], 0.04); s.cyl("#4a3040", [x, y - 0.5, zb + 0.1], [x, y - 0.06, zf - 0.1], 0.03); } for (let x = a; x < b; x += 0.24) s.box(q() < 0.5 ? "#6b4a3a" : "#5c3f34", x + 0.12, y - 0.04, (zf + zb) / 2, 0.22, 0.08, zd + 0.06); s.box("#7a5844", (a + b) / 2, y + 0.4, zb + 0.06, b - a, 0.05, 0.06); for (let x = a + 0.06; x < b; x += 0.4) s.cyl("#7a5844", [x, y, zb + 0.06], [x, y + 0.4, zb + 0.06], 0.025, 0.025, { seg: 6 }); }
    } else if (l.h === 1 && k === 3) {
      block(a, b, y0, y - 0.1); for (let x = a + 0.7; x < b - 0.5; x += 1.12) arch(x, 0.5, 0.29, q() < 0.6);
      s.box("#8a4038", (a + b) / 2, y - 0.06, (zf + zb) / 2, b - a + 0.12, 0.12, zd + 0.2); for (let x = a; x < b; x += 0.22) s.cyl("#a04e42", [x + 0.1, y - 0.02, zf + 0.16], [x + 0.1, y + 0.02, zb], 0.075, 0.075, { seg: 8 });
      slab(a, b, y + 0.035, "#b86a56", 0.05);
    } else if (l.h === 1) {
      for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / Math.max(2, Math.round((b - a) / 1.5))) for (const z of [zb + 0.1, zf - 0.1]) s.cyl("#6b4630", [x, 0, z], [x, y, z], 0.05);
      s.box("#7a5030", (a + b) / 2, 0.2, mid + 0.1, b - a - 0.2, 0.4, 0.6); s.box("#9a6a42", (a + b) / 2, 0.42, mid + 0.14, b - a - 0.1, 0.06, 0.72); s.box("#1a1638", (a + b) / 2, 0.6, zb + 0.04, b - a - 0.2, 0.6, 0.05);
      for (let x = a + 0.35; x < b - 0.3; x += 0.36) { const cc = ["#c8553e", "#8fae3a", "#e0a83a", "#9a5ac0"][Math.floor(q() * 4)]; for (let j = 0; j < 5; j++) s.ball(cc, x + (j % 3) * 0.09 - 0.09, 0.5 + (j > 2 ? 0.07 : 0), mid + 0.3 + (j % 2) * 0.08, 0.06); }
      const n = Math.round((b - a) / 0.3), w = (b - a + 0.2) / n, cols = [["#c8415a", "#eadcc6"], ["#3a7fae", "#eadcc6"]][k % 2];
      for (let i = 0; i < n; i++) { const x = a - 0.1 + (i + 0.5) * w; s.box(cols[i % 2], x, y - 0.03, (zf + zb) / 2, w, 0.06, zd + 0.1); s.box(cols[i % 2], x, y - 0.14, zf + 0.1, w, 0.2, 0.05); s.add(new T.CylinderGeometry(w / 2, w / 2, 0.05, 10, 1, false, 0, PI), cols[i % 2], { p: [x, y - 0.24, zf + 0.1], r: [PI / 2, PI / 2 * 0, PI] }); }
      slab(a - 0.1, b + 0.1, y + 0.02, "#d8c8b0", 0.04);
    } else {
      s.box("#4a5a94", (a + b) / 2, (y0 + y + 0.95) / 2, zb + 0.06, b - a, y + 0.95 - y0, 0.3); s.box("#3f4c84", (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.1, b - a, y - y0, zd - 0.2); s.box("#6a7ab4", (a + b) / 2, y + 0.98, zb + 0.08, b - a + 0.1, 0.08, 0.4);
      for (let x = a + 0.4; x < b - 0.3; x += 0.78) { const lit = q() < 0.45; s.box(lit ? "#ffcf74" : "#12142e", x, y + 0.34, zb + 0.23, 0.36, 0.62, 0.04, { glow: lit }); s.add(new T.CircleGeometry(0.18, 14, 0, PI), lit ? "#ffcf74" : "#12142e", { p: [x, y + 0.65, zb + 0.25], glow: lit }); s.box("#7a8ac4", x, y + 0.34, zb + 0.26, 0.03, 0.62, 0.02); }
      slab(a, b, y, C[2], 0.12); for (let x = a + 0.3; x < b; x += 1) s.cone("#4a4684", [x, y - 0.5, zb + 0.3], [x, y - 0.1, mid + 0.2], 0.16, { seg: 4 });
      for (let x = a + 0.06; x < b; x += 0.17) s.cyl("#3a3f7a", [x, y, zb + 0.32], [x, y + 0.34, zb + 0.32], 0.016, 0.016, { seg: 5 }); s.box("#4a5090", (a + b) / 2, y + 0.35, zb + 0.32, b - a, 0.045, 0.06);
    }
    const run = LG.ways[l.down].run / 100;
    if (l.down === "steps") steps(a, y, y0, run, l.h === 1 ? 6 : 5); else if (l.down === "ladder") ladder(a, y, y0); else plank(a, y, y0, run);
  }
  for (const p of propsOf(place)) { stand(p.h); thing(s, p, p.x / 100, HT[p.h], zb + 0.24 + (p.h === 1 && list.some((l) => l.h === 2 && p.x > l.x0 - 20 && p.x < l.x1 + 20) ? 0.42 : 0)); }
  stand(2);
  if (place === "street") for (const l of list) if (l.h === 2) { const a = l.x0 / 100 - 1.5, b = l.x0 / 100 - 0.05, y = HT[2] + 0.3; s.tube("#c8c8e0", [[a, y - 0.2, zb + 0.2], [(a + b) / 2, y - 0.22, zb + 0.2], [b, y, zb + 0.2]], 0.012, { seg: 10 }); for (let i = 0; i < 5; i++) s.box(["#8a86a8", "#6a88a8", "#a87a94", "#7a7aa8", "#7a9a98"][i], a + 0.24 + i * 0.25, y - 0.34 + i * 0.03, zb + 0.2, 0.17, 0.26, 0.02, { r: [0, 0, 0.05 * (i % 2 ? 1 : -1)] }); }
}
function thing(s, p, x, y, z) {
  const t = p.type, f = p.flip;
  if (t === "barrel") { s.cyl("#7a4c2c", [x, y, z], [x, y + 0.32, z], 0.13, 0.13, { seg: 12 }); for (const h of [0.08, 0.24]) s.ring("#3a4078", x, y + h, z, 0.135, 0.018, { r: [PI / 2, 0, 0] }); }
  else if (t === "crate") { s.box("#8a6240", x, y + 0.14, z, 0.28, 0.28, 0.28); s.box("#6b4630", x, y + 0.14, z + 0.145, 0.34, 0.04, 0.02, { r: [0, 0, 0.75] }); }
  else if (t === "basket") { s.cyl("#8a6a3a", [x, y, z], [x, y + 0.15, z], 0.1, 0.15, { seg: 12 }); for (let i = 0; i < 8; i++) s.ball(i % 2 ? "#8f5fc8" : "#7a4ab0", x + Math.cos(i * 2.4) * 0.09, y + 0.18 + (i % 3) * 0.03, z + Math.sin(i * 2.4) * 0.09, 0.05); }
  else if (t === "sack") { s.ball("#a0927a", x, y + 0.13, z, [0.15, 0.15, 0.13]); s.cone("#a0927a", [x, y + 0.36, z], [x, y + 0.22, z], 0.07); s.ring("#6b5a44", x, y + 0.26, z, 0.045, 0.014, { r: [PI / 2, 0, 0] }); }
  else if (t === "pot") { s.cyl("#b0584a", [x, y, z], [x, y + 0.16, z], 0.07, 0.1, { seg: 10 }); for (let i = 0; i < 5; i++) s.ball(i % 2 ? "#3f8a4a" : "#357a48", x + Math.cos(i * 1.9) * 0.07, y + 0.22 + (i % 2) * 0.04, z + Math.sin(i * 1.9) * 0.07, 0.07); for (let i = 0; i < 3; i++) s.ball("#e07a9a", x - 0.06 + i * 0.06, y + 0.3, z + 0.05, 0.04); }
  else if (t === "lantern") { s.cyl("#3a4078", [x, y, z], [x, y + 0.36, z], 0.022, 0.022, { seg: 6 }); s.box("#ffe6a8", x, y + 0.42, z, 0.12, 0.14, 0.12, { glow: true }); s.add(new T.ConeGeometry(0.12, 0.12, 4), "#3a4078", { p: [x, y + 0.55, z], r: [0, PI / 4, 0] }); }
  else if (t === "cabbage") { s.ball("#b9d95a", x, y + 0.13, z, 0.13); for (let i = 0; i < 5; i++) s.ball(i % 2 ? "#d9ee86" : "#93b83e", x + Math.cos(i * 1.3) * 0.09, y + 0.12, z + Math.sin(i * 1.3) * 0.09, [0.08, 0.11, 0.07]); }
  else if (t === "paper") { s.box("#f4ecd8", x, y + 0.02, z, 0.34, 0.03, 0.24, { r: [0, p.seed, 0] }); s.lathe("#fffaf0", [[0.001, 0], [0.05, 0], [0.08, 0.1], [0.001, 0.1]], { p: [x + 0.05, y + 0.03, z + 0.02], seg: 10 }); }
  else if (t === "balloon") { s.cyl("#c9c4dc", [x, y, z], [x + 0.04, y + 0.5, z], 0.008, 0.008, { seg: 4 }); s.ball(["#ff6f81", "#ffd24a", "#7be3ff", "#a4dd55"][p.seed % 4], x + 0.04, y + 0.64, z, [0.13, 0.16, 0.13]); }
  else if (t === "gear") { s.add(new T.CylinderGeometry(0.16, 0.16, 0.07, 18), "#a8764a", { p: [x, y + 0.17, z], r: [PI / 2, 0, 0] }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.box("#a8764a", x + Math.cos(a) * 0.18, y + 0.17 + Math.sin(a) * 0.18, z, 0.07, 0.06, 0.07, { r: [0, 0, a] }); } s.ball("#4a2f2c", x, y + 0.17, z + 0.04, 0.05); }
  else if (t === "chimney") { s.box("#8a5450", x, y + 0.18, z, 0.26, 0.36, 0.24); s.box("#b4a0b0", x, y + 0.37, z, 0.32, 0.05, 0.3); s.cyl("#a8563a", [x, y + 0.38, z], [x, y + 0.5, z], 0.06, 0.05, { seg: 8 }); }
  else if (t === "urn") { s.lathe("#a4a8c0", [[0.001, 0], [0.1, 0], [0.06, 0.06], [0.14, 0.2], [0.1, 0.32], [0.13, 0.36], [0.001, 0.36]], { p: [x, y, z], seg: 14 }); for (let i = 0; i < 4; i++) s.ball(["#ff9ab0", "#fff6ff", "#c98bff"][(p.seed + i) % 3], x - 0.06 + i * 0.04, y + 0.39 + (i % 2) * 0.03, z, 0.04); }
  else if (t === "chair") { s.box("#c8415a", x, y + 0.2, z, 0.22, 0.06, 0.2); for (const a of [-0.09, 0.09]) for (const b of [-0.08, 0.08]) s.cyl(GOLD_, [x + a, y, z + b], [x + a, y + 0.2, z + b], 0.016, 0.016, { seg: 5 }); s.box(GOLD_, x, y + 0.36, z - 0.09, 0.22, 0.28, 0.03); }
  else if (t === "cat") { const K = "#221c38"; s.ball(K, x, y + 0.11, z, [0.12, 0.13, 0.1]); s.ball(K, x + 0.05 * f, y + 0.27, z + 0.04, 0.085); for (const d of [-1, 1]) { s.cone(K, [x + 0.05 * f + 0.045 * d, y + 0.31, z + 0.04], [x + 0.05 * f + 0.06 * d, y + 0.41, z + 0.04], 0.035, { seg: 5 }); s.ball("#ffd24a", x + 0.05 * f + 0.03 * d, y + 0.285, z + 0.12, 0.018, { glow: true }); } s.tube(K, [[x - 0.1 * f, y + 0.04, z], [x - 0.24 * f, y + 0.06, z], [x - 0.25 * f, y + 0.24, z], [x - 0.33 * f, y + 0.28, z]], 0.026, { seg: 10 }); }
}

export function groundTexture(place) {
  place = resolvePlace(place);
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d"), q = maker(place === "vineyard" ? 5 : 8);
  if (place === "vineyard") {
    x.fillStyle = "#4c5650"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1500; i++) { const a = q(); x.fillStyle = a < 0.4 ? "rgba(40,52,46,.5)" : a < 0.75 ? "rgba(108,116,92,.35)" : "rgba(30,38,46,.5)"; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 12, 2 + q() * 5, q() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 420; i++) { x.strokeStyle = q() < 0.5 ? "rgba(96,150,84,.6)" : "rgba(64,112,74,.7)"; x.lineWidth = 2; const gx = q() * N, gy = q() * N; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + q() * 8 - 4, gy - 7 - q() * 7); x.stroke(); }
  } else if (GROUND[place]) GROUND[place](x, N, q);
  else {
    x.fillStyle = place === "gate" ? "#3a3a5c" : "#34385e"; x.fillRect(0, 0, N, N);
    const R = 13, h = N / R;
    for (let r = 0; r < R; r++) { let px = -((r % 2) * 22); while (px < N) { const w = 34 + q() * 22, b = q(), col = mix(place === "gate" ? "#6d6a90" : "#62688f", b < 0.5 ? "#3d4268" : "#8488b0", b < 0.5 ? b : (b - 0.5) * 0.9); x.fillStyle = col; x.beginPath(); x.roundRect(px + 2, r * h + 2, w - 4, h - 4, 10); x.fill(); x.fillStyle = "rgba(255,255,255,.12)"; x.beginPath(); x.roundRect(px + 6, r * h + 5, w - 14, 7, 4); x.fill(); x.fillStyle = "rgba(10,10,30,.22)"; x.beginPath(); x.roundRect(px + 5, r * h + h - 12, w - 10, 7, 4); x.fill(); px += w; } }
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function skyTexture(place) {
  place = resolvePlace(place);
  const c = document.createElement("canvas"); c.width = 1024; c.height = 640;
  const x = c.getContext("2d"), q = maker(12), g = x.createLinearGradient(0, 0, 0, 480);
  for (const [o, k] of PLACES[place] ? PLACES[place].sky : place === "vineyard" ? [[0, "#070a2c"], [0.45, "#141a54"], [0.8, "#2e2f7c"], [1, "#5a4a96"]] : place === "gate" ? [[0, "#080828"], [0.45, "#181650"], [0.8, "#3a2a72"], [1, "#6c4684"]] : place === "alley" ? [[0, "#04051a"], [0.45, "#0a0e36"], [0.8, "#191a50"], [1, "#2a2660"]] : [[0, "#050722"], [0.45, "#0f1446"], [0.8, "#262468"], [1, "#4a3a80"]]) g.addColorStop(o, k);
  x.fillStyle = g; x.fillRect(0, 0, 1024, 640);
  if (!(PLACES[place] && PLACES[place].inside)) for (let i = 0; i < 150; i++) { const sx = q() * 1024, sy = Math.pow(q(), 1.3) * 380, r = 0.5 + q() * q() * 1.6; x.fillStyle = `rgba(255,255,255,${0.3 + q() * 0.6})`; x.beginPath(); x.arc(sx, sy, r, 0, TAU); x.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
