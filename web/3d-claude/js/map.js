// The evening's ground plan, and nothing but the plan: rooms, passages, gates, lamps, and what stands in the way.
// Units are metres. The eye looks down from +x +z, so "up" on the screen is -x -z; a room's walls on its -x and -z
// sides stand tall before us, and those on its +x and +z sides are cut low so they never hide anybody.
// Pure data and small functions: the rules, the minimap, the light bake and the builders all read this one file.
import { clamp, hash } from "./util.js";

const R = (x0, z0, x1, z1) => ({ x0, z0, x1, z1 });

export const AREAS = [
  {
    id: "lane", name: "Grinzing Lane", line: "where the new wine is poured", music: "vineyard", ground: 0,
    rects: [R(-6, 2, 6, 31), R(-12, 10, -6, 20), R(6, 15, 9, 23)],
    start: { x: 0, z: 27 }, fog: "#0d1836",
  },
  {
    id: "court", name: "St. Stephen's Court", line: "the fountain under the great roof", music: "kaffeehaus", ground: 1,
    rects: [R(-13, -29, 12, -4), R(-8, -32, 6, -29)],
    start: { x: 0, z: -6 }, fog: "#0b1533",
  },
  {
    id: "grave", name: "St. Marx Cemetery", line: "where Mozart is said to lie", music: "cemetery", ground: 2,
    rects: [R(-42, -31, -19, -5), R(-38, -35, -25, -31), R(-46, -22, -42, -13)],
    start: { x: -21, z: -16 }, fog: "#0c1a34",
  },
  {
    id: "opera", name: "The Opera Square", line: "the house is dark, and somebody is conducting", music: "opera", ground: 3,
    rects: [R(-50, -70, -18, -42)],
    start: { x: -32, z: -44 }, fog: "#120f30",
  },
];
// the ways between, each with the gate that opens when the room before it is cleared
export const PASSAGES = [
  { from: 0, to: 1, rect: R(-2.1, -4, 2.1, 2), gate: { x: 0, z: 1.2, along: "x", w: 4.2 } },
  { from: 1, to: 2, rect: R(-19, -18.1, -13, -13.9), gate: { x: -13.8, z: -16, along: "z", w: 4.2 } },
  { from: 2, to: 3, rect: R(-34.1, -42, -29.9, -35), gate: { x: -32, z: -35.8, along: "x", w: 4.2 } },
];
export const BOUNDS = { x0: -62, z0: -84, x1: 22, z1: 40 };

// what stands about: c round (x z r h), b square (x0 z0 x1 z1 h). `is` names the thing a builder draws there
const C = (is, x, z, r, h, o = {}) => ({ is, x, z, r, h, ...o });
const B = (is, x0, z0, x1, z1, h, o = {}) => ({ is, box: true, x0, z0, x1, z1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2, h, ...o });
export const THINGS = [
  // the lane: barrels, crates of grapes, the wine garden's tables, a hand cart, a press
  C("barrel", -5.2, 26.6, 0.5, 1.1), C("barrel", -5.3, 25.4, 0.5, 1.1), C("barrel", -4.35, 26.1, 0.5, 1.1),
  C("crate", 5.1, 28.6, 0.5, 0.8), C("crate", 4.2, 29.5, 0.5, 0.8), C("crate", 5.1, 29.6, 0.5, 1.5),
  B("table", -10.4, 11.4, -9.2, 13.8, 0.8), B("table", -10.4, 15.6, -9.2, 18.0, 0.8), B("table", -7.9, 13.2, -6.7, 15.6, 0.8),
  B("cart", 6.9, 16.4, 8.5, 19.2, 1.0), C("barrel", 8.1, 21.4, 0.5, 1.1), C("barrel", 7.2, 22.0, 0.5, 1.1),
  C("press", -4.6, 6.0, 0.85, 1.7), C("crate", -5.2, 7.6, 0.5, 0.8), C("barrel", 4.9, 4.3, 0.5, 1.1), C("barrel", 5.1, 5.4, 0.5, 1.1), C("crate", 4.0, 3.6, 0.5, 0.8),
  C("well", 3.6, 11.6, 0.95, 1.0),
  // the court: the fountain, coffee-house tables, a poster column, benches
  C("fountain", -0.5, -16.5, 3.1, 1.2),
  C("thonet", 8.2, -7.6, 0.75, 0.8), C("thonet", 10.0, -10.2, 0.75, 0.8), C("thonet", 7.6, -11.4, 0.75, 0.8),
  C("column", -10.4, -7.4, 0.8, 3.3), B("bench", -11.9, -22.6, -11.1, -20.4, 0.6), B("bench", -11.9, -27.4, -11.1, -25.2, 0.6),
  C("tub", -8.9, -28.1, 0.55, 1.6), C("tub", 6.9, -28.1, 0.55, 1.6), C("tub", 10.9, -5.2, 0.55, 1.6), C("tub", 10.9, -27.9, 0.55, 1.6),
  B("stall", 8.6, -21.6, 11.2, -17.6, 2.4),
  // the cemetery: rows of graves, two trees, the angel at the broken column, a mausoleum
  C("angel", -30.5, -18.0, 1.35, 2.6),
  ...[[-38.6, -8.2], [-35.4, -8.2], [-29.4, -7.8], [-26.2, -8.2], [-23.2, -7.8], [-39.4, -12.0], [-25.6, -12.2], [-39.2, -24.6], [-36.0, -24.8], [-39.6, -28.6], [-36.2, -28.8], [-24.6, -22.4], [-21.4, -22.6], [-24.4, -26.4], [-21.2, -26.6], [-21.6, -29.6], [-44.6, -15.2], [-44.6, -19.4]].map(([x, z], i) => B("grave", x - 0.55, z - 0.32, x + 0.55, z + 0.32, 1.1 + hash(i) * 0.5, { n: i })),
  C("tree", -40.2, -17.6, 0.45, 5), C("tree", -22.0, -10.6, 0.45, 5), C("tree", -27.2, -29.0, 0.45, 5),
  B("crypt", -42.0, -31.0, -38.0, -29.6, 3),
  // the Opera square: a poster column, two cabs waiting, the conductor's barriers
  C("column", -46.6, -46.0, 0.8, 3.3), C("column", -21.2, -62.0, 0.8, 3.3),
  B("cab", -23.4, -47.4, -20.0, -45.6, 2.0), C("tub", -44.0, -67.6, 0.55, 1.6), C("tub", -24.0, -67.6, 0.55, 1.6), C("tub", -39.2, -67.6, 0.55, 1.6), C("tub", -28.8, -67.6, 0.55, 1.6),
];

// lamps: kind post (a gas lamp on its pole), wall (a torch or lantern on a bracket; `n` the way the wall faces), candle
const L = (kind, x, z, o = {}) => ({ kind, x, z, y: kind === "post" ? 3.0 : kind === "wall" ? 2.35 : kind === "candle" ? 0.45 : 2.2, r: kind === "candle" ? 3.2 : kind === "post" ? 10 : 8.5, k: kind === "candle" ? 0.5 : 1, ...o });
export const LAMPS = [
  // lane
  L("wall", -5.5, 22.6, { n: "x" }), L("wall", -5.5, 4.4, { n: "x" }), L("wall", -3.0, 2.5, { n: "z" }), L("wall", 3.0, 2.5, { n: "z" }),
  L("wall", -11.5, 12.6, { n: "x" }), L("wall", -11.5, 17.0, { n: "x" }), L("post", 5.2, 25.4), L("post", 5.2, 13.0), L("post", -5.0, 29.6), L("post", 8.2, 15.8, { k: 0.7, r: 7 }),
  L("wall", -8.6, 10.5, { n: "z", k: 0.8 }),
  // court
  L("post", -5.4, -10.6), L("post", 4.6, -22.4), L("post", -6.0, -22.8), L("post", 5.0, -10.4), L("wall", -12.5, -12.2, { n: "x" }), L("wall", -12.5, -19.8, { n: "x" }),
  L("wall", -11.0, -28.5, { n: "z" }), L("wall", 9.6, -28.5, { n: "z" }), L("post", 11.0, -14.6), L("post", -11.6, -5.4), L("stall", 9.9, -18.2, { y: 2.0, r: 6, k: 0.8 }),
  L("wall", -3.2, -31.5, { n: "z", k: 0.8 }), L("wall", 1.4, -31.5, { n: "z", k: 0.8 }),
  // cemetery
  L("wall", -41.5, -10.2, { n: "x" }), L("wall", -41.5, -25.6, { n: "x" }), L("wall", -34.6, -34.5, { n: "z" }), L("wall", -29.4, -34.5, { n: "z" }), L("post", -20.6, -13.0, { k: 0.9 }), L("post", -20.6, -19.4, { k: 0.9 }), L("post", -33.2, -14.2, { k: 0.8 }), L("post", -27.8, -22.4, { k: 0.8 }), L("wall", -45.5, -17.4, { n: "x" }),
  ...[[-30.0, -16.2], [-31.6, -16.4], [-29.0, -17.2], [-35.4, -7.4], [-26.2, -7.4], [-36.0, -24.0], [-24.4, -25.6], [-21.6, -28.8], [-39.4, -11.2], [-44.0, -18.6]].map(([x, z]) => L("candle", x, z)),
  // the Opera square
  L("post", -46.0, -50.4), L("post", -46.0, -60.0), L("post", -22.0, -51.0), L("post", -22.0, -57.6), L("post", -36.4, -44.0, { k: 0.9 }), L("post", -27.6, -44.0, { k: 0.9 }),
  L("wall", -49.5, -55.0, { n: "x" }), L("wall", -49.5, -65.6, { n: "x" }),
  ...[-43.2, -38.6, -34, -29.4, -24.8].map((x) => L("arcade", x, -69.0, { y: 2.6, r: 8.5, k: 1.15 })),
];

/* -------------------------------------------------------------------------------------------- what is solid -- */
export const floors = [...AREAS.flatMap((a, i) => a.rects.map((r) => ({ ...r, area: i }))), ...PASSAGES.map((p, i) => ({ ...p.rect, area: p.from, pass: i }))];
export const inRect = (r, x, z, pad = 0) => x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;
export const onFloor = (x, z) => floors.some((r) => inRect(r, x, z, 1e-4));
export const areaAt = (x, z) => { for (let i = 0; i < AREAS.length; i++) if (AREAS[i].rects.some((r) => inRect(r, x, z, 0.02))) return i; return -1; };
export const passageAt = (x, z) => PASSAGES.findIndex((p) => inRect(p.rect, x, z, 0.02));

// the walls: the outline of all the floors together, cut into runs. n: the side the floor is NOT on ("-x" "+x" "-z" "+z")
export const EDGES = (() => {
  const xs = [...new Set(floors.flatMap((r) => [r.x0, r.x1]))].sort((a, b) => a - b), zs = [...new Set(floors.flatMap((r) => [r.z0, r.z1]))].sort((a, b) => a - b);
  const cell = (i, j) => i >= 0 && j >= 0 && i < xs.length - 1 && j < zs.length - 1 && onFloor((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2);
  const out = [], run = (key, at, a, b) => { const last = out[out.length - 1]; if (last && last.n === key && last.at === at && Math.abs(last.b - a) < 1e-6) last.b = b; else out.push({ n: key, at, a, b }); };
  for (let i = 0; i < xs.length; i++) { for (let j = 0; j < zs.length - 1; j++) if (cell(i, j) && !cell(i - 1, j)) run("-x", xs[i], zs[j], zs[j + 1]); for (let j = 0; j < zs.length - 1; j++) if (!cell(i, j) && cell(i - 1, j)) run("+x", xs[i], zs[j], zs[j + 1]); }
  for (let j = 0; j < zs.length; j++) { for (let i = 0; i < xs.length - 1; i++) if (cell(i, j) && !cell(i, j - 1)) run("-z", zs[j], xs[i], xs[i + 1]); for (let i = 0; i < xs.length - 1; i++) if (!cell(i, j) && cell(i, j - 1)) run("+z", zs[j], xs[i], xs[i + 1]); }
  return out.map((e) => {
    const x = e.n[1] === "x", mid = (e.a + e.b) / 2, d = e.n[0] === "-" ? 0.1 : -0.1, px = x ? e.at + d : mid, pz = x ? mid : e.at + d;
    return { ...e, tall: e.n[0] === "-", area: areaAt(px, pz), pass: passageAt(px, pz) };
  });
})();

// where a body of radius r may be: pushed out of walls, things and shut gates. gates: which are open
export function settle(p, r, gates) {
  for (let k = 0; k < 3; k++) {
    for (const t of THINGS) {
      if (t.box) {
        const nx = clamp(p.x, t.x0, t.x1), nz = clamp(p.z, t.z0, t.z1), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
        if (d < r) { if (d > 1e-5) { p.x = nx + (dx / d) * r; p.z = nz + (dz / d) * r; } else { const l = p.x - t.x0, q = t.x1 - p.x, u = p.z - t.z0, v = t.z1 - p.z, m = Math.min(l, q, u, v); if (m === l) p.x = t.x0 - r; else if (m === q) p.x = t.x1 + r; else if (m === u) p.z = t.z0 - r; else p.z = t.z1 + r; } }
      } else { const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz) || 1e-5, m = r + t.r; if (d < m) { p.x = t.x + (dx / d) * m; p.z = t.z + (dz / d) * m; } }
    }
    for (const e of EDGES) {
      if (e.n[1] === "x") { if (p.z > e.a - r && p.z < e.b + r) edge(p, "x", "z", e, r); } else if (p.x > e.a - r && p.x < e.b + r) edge(p, "z", "x", e, r);
    }
    PASSAGES.forEach((q, i) => { if (gates[i]) return; const g = q.gate; if (g.along === "x") { if (Math.abs(p.x - g.x) < g.w / 2 + r && Math.abs(p.z - g.z) < r + 0.2) p.z = g.z + (p.z >= g.z ? 1 : -1) * (r + 0.2); } else if (Math.abs(p.z - g.z) < g.w / 2 + r && Math.abs(p.x - g.x) < r + 0.2) p.x = g.x + (p.x >= g.x ? 1 : -1) * (r + 0.2); });
  }
  return p;
}
// one run of wall, as a thin line with round ends: the floor's side keeps him
function edge(p, u, v, e, r) {
  const s = e.n[0] === "-" ? 1 : -1, d = (p[u] - e.at) * s, w = clamp(p[v], e.a, e.b), over = p[v] - w;
  if (d < -1.2 || d > r) return;
  if (over === 0) { if (d < r) p[u] = e.at + s * r; return; }
  const q = Math.hypot(d, over);
  if (q < r && q > 1e-5) { p[u] = e.at + (s * d * r) / q; p[v] = w + (over * r) / q; }
}

/* ------------------------------------------------------------------------------------------ finding the way -- */
export const CELL = 0.5, GW = Math.ceil((BOUNDS.x1 - BOUNDS.x0) / CELL), GH = Math.ceil((BOUNDS.z1 - BOUNDS.z0) / CELL);
export const cellOf = (x, z) => { const i = Math.floor((x - BOUNDS.x0) / CELL), j = Math.floor((z - BOUNDS.z0) / CELL); return i < 0 || j < 0 || i >= GW || j >= GH ? -1 : j * GW + i; };
export const centre = (c) => ({ x: BOUNDS.x0 + ((c % GW) + 0.5) * CELL, z: BOUNDS.z0 + (Math.floor(c / GW) + 0.5) * CELL });
// 1 where somebody can stand (with a little room), 0 where not; gates are asked apart
export const WALK = (() => {
  const g = new Uint8Array(GW * GH), pad = 0.42;
  for (let c = 0; c < g.length; c++) {
    const p = centre(c);
    if (![[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]].every(([a, b]) => onFloor(p.x + a, p.z + b))) continue;
    if (THINGS.some((t) => (t.box ? p.x > t.x0 - pad && p.x < t.x1 + pad && p.z > t.z0 - pad && p.z < t.z1 + pad : Math.hypot(p.x - t.x, p.z - t.z) < t.r + pad))) continue;
    g[c] = 1;
  }
  // a corner one could stand in but never walk to is not a place: keep only what is joined to the start
  const keep = new Uint8Array(g.length), q = [cellOf(AREAS[0].start.x, AREAS[0].start.z)]; keep[q[0]] = 1;
  while (q.length) { const c = q.pop(); for (const n of [c + 1, c - 1, c + GW, c - GW]) if (n >= 0 && n < g.length && g[n] && !keep[n]) { keep[n] = 1; q.push(n); } }
  return keep;
})();
// somebody pushed into such a corner is led out of it: where to, or null when all is well
export function wayOut(x, z, going = false) {
  const c = cellOf(x, z); if (c < 0) return null; const i0 = c % GW, j0 = Math.floor(c / GW); let best = null, b = 1e9;
  for (let k = 0; k <= 7; k++) { for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== k) continue; const n = (j0 + j) * GW + i0 + i; if (n < 0 || n >= WALK.length || !WALK[n]) continue; if (k <= (going ? 0 : 1)) return null; const p = centre(n), d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; best = p; } } if (best) return best; }
  return null;
}
const GATE_OF = (() => { const m = new Int8Array(GW * GH).fill(-1); PASSAGES.forEach((q, i) => { const g = q.gate; for (let c = 0; c < m.length; c++) { const p = centre(c); if (g.along === "x" ? Math.abs(p.x - g.x) <= g.w / 2 + 0.3 && Math.abs(p.z - g.z) < 0.6 : Math.abs(p.z - g.z) <= g.w / 2 + 0.3 && Math.abs(p.x - g.x) < 0.6) m[c] = i; } }); return m; })();
export const free = (c, gates) => c >= 0 && WALK[c] === 1 && (GATE_OF[c] < 0 || gates[GATE_OF[c]]);
const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.42], [1, -1, 1.42], [-1, 1, 1.42], [-1, -1, 1.42]];
// steps to (x, z) from everywhere near it: a field the creatures walk down. far: how many metres it reaches
export function flowTo(x, z, gates, field, far = 34) {
  field.fill(65535);
  let c0 = cellOf(x, z);
  if (!free(c0, gates)) { let best = 1e9; const i0 = c0 % GW, j0 = Math.floor(c0 / GW); for (let j = j0 - 3; j <= j0 + 3; j++) for (let i = i0 - 3; i <= i0 + 3; i++) { const c = j * GW + i; if (!free(c, gates)) continue; const p = centre(c), d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; c0 = c; } } if (best === 1e9) return field; }
  field[c0] = 0;
  let q = [c0], lim = (far / CELL) * 10;
  while (q.length) {
    const nx = [];
    for (const c of q) { const i = c % GW, j = (c / GW) | 0, d = field[c]; if (d > lim) continue;
      for (const [a, b, w] of NB) { const n = (j + b) * GW + i + a, nd = d + w * 10; if (nd >= field[n] || !free(n, gates)) continue; if (a && b && (!free(j * GW + i + a, gates) || !free((j + b) * GW + i, gates))) continue; field[n] = nd; nx.push(n); } }
    q = nx;
  }
  return field;
}
// down the field from where somebody stands: a unit step, or null when there is no way
export function downhill(field, x, z, gates) {
  const c = cellOf(x, z); if (c < 0) return null;
  const i = c % GW, j = (c / GW) | 0; let best = free(c, gates) ? field[c] : 65534, dx = 0, dz = 0;
  for (const [a, b] of NB) { const n = (j + b) * GW + i + a; if (!free(n, gates) || field[n] >= best) continue; if (a && b && free(c, gates) && (!free(j * GW + i + a, gates) || !free((j + b) * GW + i, gates))) continue; best = field[n]; const p = centre(n); dx = p.x - x; dz = p.z - z; }
  const d = Math.hypot(dx, dz); return d > 1e-4 ? { x: dx / d, z: dz / d } : null;
}
// nothing in the way between two points (of a body this wide)
export function clear(x0, z0, x1, z1, gates, r = 0.3) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(d / 0.3)), px = (-(z1 - z0) / (d || 1)) * r, pz = ((x1 - x0) / (d || 1)) * r;
  for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n, z = z0 + ((z1 - z0) * k) / n; for (const s of [-1, 0, 1]) { const qx = x + px * s, qz = z + pz * s; if (!onFloor(qx, qz)) return false; if (s === 0 && THINGS.some((t) => t.h > 0.9 && (t.box ? inRect(t, qx, qz) : Math.hypot(qx - t.x, qz - t.z) < t.r))) return false; } const g = GATE_OF[cellOf(x, z)]; if (g >= 0 && !gates[g]) return false; }
  return true;
}
export const nearestLamp = (x, z) => LAMPS.reduce((m, l) => { const d = Math.hypot(l.x - x, l.z - z); return d < m.d ? { d, l } : m; }, { d: 1e9, l: null });
