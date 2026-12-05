// LAMPLIT TOYS, the night marsh's kit: what a marsh is made of, for the places of Feux follets (toys-marsh*.js). Black
// water with the moon in it, reeds and cattails, mossy hummocks, bog oaks dead and silver, peat banks, boardwalks on
// stilts, lanterns on poles; and over all of it the wisps, little lights that drift and wink. Every place is this kit
// laid its own way (marsh(), with the place's look) and one landmark of its own. Kept light: what is round is made of
// few faces (an icosahedron, a cylinder of six sides), so a place's street stays well under 25 MB.
import { T } from "./toys-kit.js";
import { PI, TAU, mix } from "./kit.js";
import { chip, puff, lanternPost, rock, tuft } from "./toys-woods-kit.js";

export { chip, puff, lanternPost, rock, tuft };
export const MUD = "#3a3024", PEAT = "#4a3424", PEAT2 = "#5a4030", MOSS = "#4f7a44", MOSS2 = "#5f8a4a", SEDGE = ["#5a7a3a", "#6a8640", "#7a8a48", "#4a6a34"];
export const REED = ["#8a8a52", "#9a9258", "#6f7a42", "#a8a066"], CAT = "#5a3a22", BARK = "#4a3a30", SILVER = "#8a8a94", PLANK = "#7a5a3a", POST = "#4f3a28";
export const WATER = ["#16283a", "#20405a", "#4a7090"], LIGHT = "#d8ffcf", WISP = ["#c8ffd8", "#a8f0ff", "#fff2b0", "#d0c8ff"];

/* --------------------------------------------------------------- what grows */
// a clump of reeds: thin blades, some bent, now and then a cattail's brown head on a stalk
export function reeds(s, q, x, z, n = 9, h = 1.1, heads = 0.3) {
  for (let i = 0; i < n; i++) {
    const dx = (q() - 0.5) * 0.5, dz = (q() - 0.5) * 0.3, hh = h * (0.6 + q() * 0.6), lean = (q() - 0.5) * 0.35;
    s.cone(REED[Math.floor(q() * REED.length)], [x + dx, 0, z + dz], [x + dx + lean, hh, z + dz + lean * 0.3], 0.028, { seg: 3 });
    if (q() < heads) { const tx = x + dx + lean * 0.85, ty = hh * 0.82; s.cyl(CAT, [tx, ty, z + dz], [tx + lean * 0.1, ty + 0.2, z + dz], 0.038, 0.034, { seg: 5 }); }
  }
}
// a cattail stand by the water: taller, more heads
export const cattails = (s, q, x, z, n = 7) => reeds(s, q, x, z, n, 1.5, 0.75);
// a soft hump of moss with grass on it
export function hummock(s, q, x, z, r = 0.5, col = MOSS) {
  s.add(puff, col, { p: [x, -r * 0.35, z], s: [r * 1.3, r * 0.8, r], r: [0, q() * 3, 0] });
  for (let k = 0; k < 3; k++) tuft(s, q, x + (q() - 0.5) * r, z + (q() - 0.5) * r * 0.5, SEDGE[k % 4]);
}
// a dead tree of the bog: silver, crooked, a few bare arms
export function deadTree(s, q, x, z, h = 3, col = SILVER) {
  const lean = (q() - 0.5) * 0.4, top = [x + lean, h, z];
  s.tube(col, [[x, 0, z], [x + lean * 0.3, h * 0.45, z + 0.05], top], 0.12, { seg: 6 });
  for (let i = 0; i < 4; i++) {
    const y = h * (0.4 + i * 0.15), d = i % 2 ? 1 : -1, len = h * (0.22 + q() * 0.16), a = [x + lean * (y / h), y, z];
    s.tube(col, [a, [a[0] + d * len * 0.6, y + len * 0.3, z + (q() - 0.5) * 0.3], [a[0] + d * len, y + len * 0.75, z + (q() - 0.5) * 0.4]], 0.045, { seg: 4 });
  }
}
// an alder by the water: a dark crown of a few puffs on a thin trunk
export function alder(s, q, x, z, h = 2.6, cols = ["#264a34", "#2e5a3c", "#1f4030"]) {
  s.cyl(BARK, [x, 0, z], [x + (q() - 0.5) * 0.15, h * 0.6, z], 0.09, 0.06, { seg: 6 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + q(); s.add(puff, cols[i % cols.length], { p: [x + Math.cos(a) * h * 0.14, h * (0.66 + q() * 0.2), z + Math.sin(a) * h * 0.08], s: [h * 0.17, h * 0.15, h * 0.14] }); }
}
// a pollarded willow: a fat stump with a head of thin whips
export function osier(s, q, x, z, h = 1.6) {
  s.cyl("#5a4a3a", [x, 0, z], [x, h, z], 0.2, 0.26, { seg: 7 });
  s.add(chip, "#5a4a3a", { p: [x, h, z], s: [0.32, 0.18, 0.3] });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = 0.25 + q() * 0.4; s.cone(["#a8743a", "#c8904a", "#8a6a34"][i % 3], [x + Math.cos(a) * 0.15, h, z + Math.sin(a) * 0.1], [x + Math.cos(a) * r, h + 0.9 + q() * 0.6, z + Math.sin(a) * r * 0.5], 0.025, { seg: 3 }); }
}
// lily pads, flat on the water, and now and then a flower
export function lilies(pl, q, x0, x1, z0, z1, n = 12) {
  for (let k = 0; k < n; k++) { const x = x0 + q() * (x1 - x0), z = z0 + q() * (z1 - z0); pl.cyl(["#2f6a3c", "#3a7a44"][k % 2], [x, 0.03, z], [x, 0.045, z], 0.16 + q() * 0.1, 0.16, { seg: 8 }); if (q() < 0.25) pl.add(chip, ["#f4e8ff", "#ffd8e8"][k % 2], { p: [x + 0.05, 0.08, z], s: [0.07, 0.05, 0.07] }); }
}

/* -------------------------------------------------------------- water, earth */
// a sheet of still black water, a little below the ground, ripples and the moon's light on it
export function mere(s, pl, q, x0, x1, z0, z1, cols = WATER) {
  const w = x1 - x0, d = Math.abs(z1 - z0), zc = (z0 + z1) / 2;
  pl.box(cols[0], (x0 + x1) / 2, 0.012, zc, w, 0.03, d);
  for (let k = 0; k < Math.round(w * d * 0.35) + 6; k++) pl.box(cols[1], x0 + q() * w, 0.03, zc + (q() - 0.5) * d * 0.9, 0.4 + q() * 1.1, 0.008, 0.04);
  for (let k = 0; k < Math.round(w * 0.3) + 3; k++) s.box("#c8e0ff", x0 + q() * w, 0.034, zc + (q() - 0.5) * d * 0.7, 0.4 + q() * 0.7, 0.006, 0.03, { glow: true });
}
// a pool: an oval of water, its rim of mud and reeds
export function pool(s, pl, q, x, z, rx, rz) {
  pl.add(new T.CylinderGeometry(1, 1, 0.03, 18), WATER[0], { p: [x, 0.013, z], s: [rx, 1, rz] });
  pl.add(new T.CylinderGeometry(1, 1, 0.02, 18), MUD, { p: [x, 0.004, z], s: [rx + 0.18, 1, rz + 0.12] });
  s.box("#c8e0ff", x + rx * 0.2, 0.034, z - rz * 0.2, rx * 0.5, 0.006, 0.03, { glow: true });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + q(); reeds(s, q, x + Math.cos(a) * rx, z + Math.sin(a) * rz, 4, 0.9); }
}
// a bank of peat: a dark block cut square, its top grown over, the cuts of the spade in its face
export function peatBank(s, q, x0, x1, z, h = 0.6, d = 0.9) {
  s.box(PEAT, (x0 + x1) / 2, h / 2, z, x1 - x0, h, d);
  s.box(MOSS, (x0 + x1) / 2, h + 0.03, z, x1 - x0 + 0.06, 0.06, d + 0.06);
  for (let x = x0 + 0.12; x < x1 - 0.1; x += 0.24) s.box(PEAT2, x, h * 0.5, z + d / 2 + 0.005, 0.2, h * 0.7, 0.01);
}
// a stack of cut turves drying, criss-cross
export function turfStack(s, q, x, z, n = 4) {
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const along = i % 2 === 0; s.box(k % 2 ? PEAT2 : PEAT, x + (along ? 0 : (k - 1) * 0.16), 0.07 + i * 0.13, z + (along ? (k - 1) * 0.16 : 0), along ? 0.5 : 0.14, 0.12, along ? 0.14 : 0.5); }
}
// a stake, a post standing in the water
export const stake = (s, x, z, h = 1, col = POST) => s.cyl(col, [x, -0.1, z], [x, h, z], 0.06, 0.05, { seg: 6 });
// a boardwalk of planks on stakes, along x from x0 to x1, at depth z
export function boardwalk(s, q, x0, x1, z, w = 0.8, y = 0.22) {
  for (let x = x0; x < x1; x += 0.24) s.box(q() < 0.5 ? PLANK : mix(PLANK, "#2a1a10", 0.25), x + 0.11, y, z + (q() - 0.5) * 0.03, 0.22, 0.05, w, { r: [0, (q() - 0.5) * 0.05, 0] });
  for (let x = x0 + 0.1; x < x1; x += 1.2) for (const d of [-1, 1]) stake(s, x, z + d * w * 0.45, y + 0.06);
}

/* -------------------------------------------------------------- light, lamps */
// a lantern on a crooked pole, leaning out over the water (the marsh's own lamp)
export function polelamp(s, x, z, h = 2.1) {
  s.cyl(POST, [x, 0, z], [x - 0.04, h, z], 0.06, 0.05, { seg: 6 });
  s.cyl(POST, [x - 0.04, h - 0.05, z], [x + 0.36, h + 0.12, z], 0.035, 0.03, { seg: 5 });
  s.cyl("#2a2230", [x + 0.36, h + 0.1, z], [x + 0.36, h - 0.06, z], 0.01, 0.01, { seg: 4 });
  s.cone("#2a2230", [x + 0.36, h - 0.16, z], [x + 0.36, h - 0.04, z], 0.12, { seg: 4 });
  s.box("#d8ffb0", x + 0.36, h - 0.3, z, 0.14, 0.22, 0.14, { glow: true });
  s.box("#2a2230", x + 0.36, h - 0.43, z, 0.17, 0.03, 0.17);
}
// a still wisp for a landmark: a glowing drop with a brighter heart
export function lightOrb(s, x, y, z, r = 0.12, col = LIGHT) {
  s.add(chip, col, { p: [x, y, z], s: [r, r * 1.3, r], glow: true });
  s.add(chip, "#ffffff", { p: [x, y - r * 0.2, z], s: [r * 0.5, r * 0.6, r * 0.5], glow: true });
}

/* -------------------------------------------------------------- the marsh, laid */
// the same far country behind every place, as the place likes it: the dark land, a far line of bog oaks and alders,
// low hills, and the marsh's own near things (water, reeds, hummocks, trees) where the place says
//   look.water   "mere" (a sheet of water behind the ledges), "pools", "creek" (water all along), or none
//   look.trees   "dead", "alder", "osier", "mixed"; look.reeds: how thick; look.far: the far land's colour
export function marsh(s, pl, q, L, under, look = {}) {
  const far = look.far || "#16261e";
  s.box(far, L / 2, 0.0, -17, L, 0.04, 20);
  for (const [x, z, rx, ry] of [[3, -22, 10, 1.6], [15, -24, 12, 2.2], [25, -21, 9, 1.4]]) s.add(puff, mix(far, "#000000", 0.2), { p: [x, -0.4, z], s: [rx, ry, 4] });
  // the far line of trees: dead and living, low against the sky
  for (let x = -0.5; x < L; x += 0.9 + q() * 1.2) { const z = -13 - q() * 4, h = 1.8 + q() * 1.6; if (q() < 0.45) deadTree(s, q, x, z, h, mix(SILVER, "#14141e", 0.45)); else alder(s, q, x, z, h, ["#18302a", "#1c3a2e", "#142820"]); }
  // the water
  if (look.water === "mere") mere(s, pl, q, 0, L, -6.2, -11.5);
  else if (look.water === "creek") mere(s, pl, q, 0, L, -5.9, -8.2);
  else if (look.water === "pools") for (let x = 1.5 + q() * 2; x < L - 1; x += 4 + q() * 3) pool(s, pl, q, x, -7.4 - q() * 2, 0.9 + q() * 0.7, 0.5 + q() * 0.3);
  if (look.water) lilies(pl, q, 0, L, -6.4, look.water === "mere" ? -10.5 : -8, look.lilies ?? 14);
  // the near trees
  const kinds = { dead: [deadTree], alder: [alder], osier: [osier], mixed: [deadTree, alder, osier] }[look.trees || "mixed"];
  for (let x = 0.8 + q(); x < L; x += (look.treeGap || 3.4) + q() * 2) { const z = look.water === "mere" ? -12 - q() * 1.2 : -8.4 - q() * 2.6, f = kinds[Math.floor(q() * kinds.length)]; f(s, q, x, z, 2.2 + q() * 1.4); }
  // reeds along the water and in clumps, hummocks in the grass
  const n = look.reeds ?? 1;
  for (let x = 0.2; x < L; x += (0.9 + q() * 0.9) / n) { const z = -5.9 - q() * 0.6; if (under(x, -0.8) && q() < 0.7) continue; (q() < 0.3 ? cattails : reeds)(s, q, x, z); }
  for (let k = 0; k < 7 * n; k++) { const x = q() * L, z = -9 - q() * 3.5; reeds(s, q, x, z, 6); }
  if (look.hummocks !== 0) for (let k = 0; k < (look.hummocks || 6); k++) { const x = q() * L; if (under(x, -0.6)) continue; hummock(s, q, x, -5.2 - q() * 0.5, 0.3 + q() * 0.3, q() < 0.5 ? MOSS : MOSS2); }
  // by the path, between the lamps: tufts of sedge, a stone or two
  for (let k = 0; k < 40; k++) { const x = q() * L; if (under(x, -0.4)) continue; if (q() < 0.8) tuft(s, q, x, -3.7 - q() * 0.5, SEDGE[k % 4]); else rock(s, q, x, 0.05, -3.9, 0.12); }
  // the path itself: puddles with the moon in them
  for (let k = 0; k < 14; k++) pl.box("#2a3a52", q() * L, 0.006, -2.4 + q() * 4.6, 0.4 + q() * 0.6, 0.006, 0.16 + q() * 0.14);
}

/* ------------------------------------------------------------------ the ledges */
// what the creatures stand on up there, a place's own way: boardwalk (planks on stilts), peat (a cut bank with moss on
// top), hummock (a bank of moss), stone (a wall of mossy stones), hut (a platform on stilts, a thatched roof over the
// second height)
export function ledgeOf(style) {
  return (s, q, l, k, B) => {
    const { a, b, y, y0, zf, zb, zd, mid, slab } = B;
    if (style === "boardwalk" || (style === "hut" && l.h === 1)) {
      for (let x = a + 0.1; x <= b; x += Math.max(0.6, (b - a - 0.2) / Math.max(2, Math.round((b - a) / 1.2)))) for (const z of [zb + 0.08, zf - 0.08]) stake(s, x, z, y);
      for (let x = a; x < b; x += 0.22) s.box(q() < 0.5 ? PLANK : mix(PLANK, "#2a1a10", 0.25), x + 0.11, y - 0.03, mid, 0.2, 0.06, zd + 0.06);
      if (l.h === 2) for (let x = a + 0.06; x < b; x += 0.4) s.cyl(POST, [x, y, zf - 0.04], [x, y + 0.38, zf - 0.04], 0.02, 0.02, { seg: 4 });
      if (l.h === 2) s.box(PLANK, (a + b) / 2, y + 0.38, zf - 0.04, b - a, 0.04, 0.05);
      for (let x = a + 0.2; x < b; x += 0.5) if (q() < 0.4) reeds(s, q, x, zf + 0.15, 3, 0.6);
    } else if (style === "hut") {
      // a thatched roof on posts: the second height is its ridge
      for (const x of [a + 0.1, b - 0.1]) for (const z of [zb + 0.1, zf - 0.1]) s.cyl(POST, [x, y0, z], [x, y - 0.1, z], 0.05, 0.05, { seg: 6 });
      for (const d of [-1, 1]) s.box(d < 0 ? "#a8945a" : "#988650", (a + b) / 2, y - 0.08, mid + d * zd * 0.22, b - a + 0.3, 0.1, zd * 0.6, { r: [d * 0.32, 0, 0] });
      for (let x = a - 0.1; x < b + 0.1; x += 0.08) s.cone("#c8b070", [x, y - 0.22, zf + 0.12], [x + (q() - 0.5) * 0.04, y - 0.34 - q() * 0.06, zf + 0.16], 0.03, { seg: 3 });
      slab(a, b, y + 0.02, "#b8a060", 0.06);
    } else if (style === "peat") {
      s.box(PEAT, (a + b) / 2, (y0 + y - 0.06) / 2, (zb + zf) / 2 - 0.04, b - a, y - 0.06 - y0, zd - 0.08);
      for (let yy = y0 + 0.08; yy < y - 0.12; yy += 0.16) for (let x = a + 0.1 + (Math.round(yy * 10) % 2) * 0.12; x < b - 0.1; x += 0.26) s.box(q() < 0.5 ? PEAT2 : mix(PEAT, "#000000", 0.2), x, yy, zf - 0.03, 0.22, 0.12, 0.03);
      slab(a - 0.04, b + 0.04, y, MOSS, 0.08);
      for (let x = a + 0.1; x < b; x += 0.24) if (q() < 0.5) tuft(s, q, x, zf - 0.08, SEDGE[Math.floor(q() * 4)]);
    } else if (style === "hummock") {
      s.box(MOSS, (a + b) / 2, (y0 + y - 0.1) / 2, (zb + zf) / 2 - 0.06, b - a, y - 0.1 - y0, zd - 0.12);
      for (let x = a + 0.15; x < b - 0.1; x += 0.34) s.add(puff, q() < 0.5 ? MOSS : MOSS2, { p: [x, y - 0.12, zf - 0.12], s: [0.24, 0.16, 0.2] });
      slab(a, b, y, MOSS2, 0.08);
      for (let x = a + 0.1; x < b; x += 0.3) if (q() < 0.6) tuft(s, q, x, zf - 0.06, SEDGE[Math.floor(q() * 4)]);
    } else {
      // stone: a wall of mossy stones, its top grown over
      s.box("#5a5e6a", (a + b) / 2, (y0 + y - 0.08) / 2, (zb + zf) / 2 - 0.04, b - a, y - 0.08 - y0, zd - 0.1);
      for (let yy = y0 + 0.12; yy < y - 0.1; yy += 0.2) for (let x = a + 0.12 + q() * 0.14; x < b - 0.1; x += 0.28 + q() * 0.18) s.add(chip, ["#6a6e7c", "#7a7e8c", "#5e6270"][Math.floor(q() * 3)], { p: [x, yy, zf - 0.08], s: [0.15, 0.09, 0.05], r: [0, 0, (q() - 0.5) * 0.4] });
      slab(a - 0.04, b + 0.04, y, MOSS, 0.1);
    }
  };
}

/* ------------------------------------------------------------------ the wisps */
// little lights over the marsh: each drifts in a slow loop, sinks and rises, winks out and in, with a soft glow
// round it. The same few in every stretch of the street that is seen
export function wisps(group, n, z0, z1, y0, y1, cols = WISP) {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c), geo = new T.SphereGeometry(0.07, 8, 6), out = [];
  for (let i = 0; i < n; i++) {
    const col = cols[i % cols.length], o = new T.Group();
    const core = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, toneMapped: false, transparent: true }));
    const halo = new T.Sprite(new T.SpriteMaterial({ map: tex, color: col, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    halo.scale.set(0.9, 0.9, 1);
    o.add(core, halo);
    o.userData = { x: ((i * 0.618) % 1) * 26.4, z: z0 + (z1 - z0) * ((i * 0.381) % 1), y: y0 + (y1 - y0) * ((i * 0.733) % 1), k: i * 2.3, core, halo };
    group.add(o); out.push(o);
  }
  return (fr, cx, LEN) => {
    for (const o of out) {
      const u = o.userData, t = fr.t * 0.4 + u.k, wink = Math.max(0, Math.sin(t * 1.3)) ** 0.5;
      o.position.set(Math.round((cx - u.x) / LEN) * LEN + u.x + Math.sin(t * 0.6) * 0.9, u.y + Math.sin(t * 1.1) * 0.3, u.z + Math.cos(t * 0.45) * 0.5);
      u.core.material.opacity = 0.25 + 0.75 * wink;
      u.halo.material.opacity = 0.15 + 0.6 * wink;
    }
  };
}

/* ------------------------------------------------------------------ the ground */
// the path across the marsh: wet earth, sedge on either side, puddles; tinted to a place's own (paint)
export function marshGround(x, N, q, o = {}) {
  x.fillStyle = o.base || "#4a5440"; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 1300; i++) { x.fillStyle = (o.specks || ["rgba(40,52,34,.5)", "rgba(110,120,80,.35)", "rgba(66,72,48,.45)"])[i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 2 + q() * 10, 1 + q() * 4, q() * 3, 0, TAU); x.fill(); }
  x.fillStyle = o.path || "rgba(92,74,52,.78)"; x.fillRect(0, N * 0.32, N, N * 0.38);
  for (let i = 0; i < 420; i++) { x.fillStyle = ["rgba(70,54,38,.5)", "rgba(120,98,70,.4)", "rgba(50,40,30,.55)"][i % 3]; x.beginPath(); x.ellipse(q() * N, N * 0.32 + q() * N * 0.38, 2 + q() * 7, 1 + q() * 3, 0, 0, TAU); x.fill(); }
  for (let i = 0; i < (o.puddles ?? 14); i++) { x.fillStyle = "rgba(40,60,90,.55)"; x.beginPath(); x.ellipse(q() * N, N * 0.34 + q() * N * 0.34, 8 + q() * 16, 3 + q() * 5, 0, 0, TAU); x.fill(); x.fillStyle = "rgba(180,200,230,.25)"; x.beginPath(); x.ellipse(q() * N, N * 0.4 + q() * N * 0.2, 3 + q() * 5, 1, 0, 0, TAU); x.fill(); }
  for (let i = 0; i < 360; i++) { x.strokeStyle = q() < 0.5 ? (o.grass || "rgba(120,150,80,.6)") : "rgba(80,110,60,.7)"; x.lineWidth = 2; const gx = q() * N, gy = q() < 0.5 ? q() * N * 0.33 : N * 0.69 + q() * N * 0.31; x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + q() * 6 - 3, gy - 6 - q() * 7); x.stroke(); }
}
