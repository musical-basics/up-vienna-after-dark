// LAMPLIT TOYS, map 3, the Ring, levels 31 to 38: the Votive Church, the University's
// arcades, City Hall's square, the Burgtheater, the Parliament's steps, Heroes' Square,
// Maria Theresa's square between the museums, the Dinosaur Hall. Each level stands on
// the ledges of the place it was played in before (config.js STANDS_ON), so it plays as
// it did; what is round them is its own. Merged into toys-places.js.
import { T, Solid, weld } from "./toys-kit.js";
import { mix, PI, TAU, hash } from "./kit.js";
import { GOLD, LIT, OFF, crown, orb, rock, sided, facesOf, parkTree, clipped, figure, balustrade, put, toyGroup, keepTint, nearTile, gravel } from "./toys-places8.js";
import { tiles3, burstsBehind, rainOnGlass } from "./toys-places9.js";

// snow outside a hall (dry: toys-weather.js keptOutside): flakes drifting down past its panes, beyond the glass and
// never in the room, on a night of snow only. panes: [x, y0, y1, w] of each window in a tile, z: just before the glass
export function snowBeyond(group, panes, z, per = 7) {
  const d = new Solid(); orb(d, "#ffffff", 0, 0, 0, 0.032, { glow: true });
  const n = panes.length * per, m = new T.InstancedMesh(weld(d.glow), new T.MeshBasicMaterial({ color: "#eef4ff", toneMapped: false, transparent: true, opacity: 0.85, depthWrite: false }), n * 3);
  m.frustumCulled = false; group.add(m);
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3();
  return (f, cx, LEN) => {
    if (!(m.visible = f.weather === "snow")) return;
    const x0 = tiles3(cx, LEN);
    panes.forEach(([px, y0, y1, w = 0.7], i) => {
      for (let j = 0; j < per; j++) {
        const id = i * per + j, H = y1 - y0 - 0.1, v = 0.16 + hash(id + 5) * 0.22, y = y1 - 0.05 - ((f.t * v + hash(id + 9) * H) % H);
        const x = px + (hash(id * 7 + 1) - 0.5) * w * 0.86 + Math.sin(f.t * (0.7 + hash(id + 3)) + id) * 0.05, k = 0.6 + hash(id + 13) * 0.9;
        for (let c = 0; c < 3; c++) { M.compose(P.set(x0 + c * LEN + x, y, z), Q, S.set(k, k, k)); m.setMatrixAt(id * 3 + c, M); }
      }
    });
    m.instanceMatrix.needsUpdate = true;
  };
}
// two things that move in one place, drawn one after the other
export const both = (...fs) => { const l = fs.filter(Boolean); return (f, cx, LEN) => { for (const g of l) g(f, cx, LEN); }; };
export { burstsBehind, rainOnGlass };

const BRONZE = "#4a6e60", BRONZE2 = "#62887a", MARBLE = "#efe9df", BONE = "#ece2c8", RED = "#9a2234";

// a window, a door or a niche, flat against a wall and facing the street: upright sides h high and a round head on
// them, or a pointed one (pointed: true), w wide
const ARCHES = new Map();
const arch = (s, col, x, y, z, w, h, o = {}) => {
  const key = `${w}|${h}|${o.pointed ? 1 : 0}`;
  let geo = ARCHES.get(key);
  if (!geo) {
    const r = w / 2, sh = new T.Shape();
    sh.moveTo(-r, 0); sh.lineTo(r, 0); sh.lineTo(r, h);
    if (o.pointed) { sh.quadraticCurveTo(r, h + r, 0, h + r * 1.6); sh.quadraticCurveTo(-r, h + r, -r, h); } else sh.absarc(0, h, r, 0, PI, false);
    sh.closePath(); ARCHES.set(key, (geo = new T.ShapeGeometry(sh, 6)));
  }
  return s.add(geo, col, { p: [x, y, z], r: o.r, glow: o.glow });
};
// a gable, or a roof seen end on: a triangle w wide and h high, d deep
const GABLES = new Map();
const gable = (s, col, x, y, z, w, h, d, o = {}) => {
  const key = `${w}|${h}|${d}`;
  let geo = GABLES.get(key);
  if (!geo) { const sh = new T.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath(); geo = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2); GABLES.set(key, geo); }
  return s.add(geo, col, { p: [x, y, z], r: o.r, glow: o.glow });
};
// a column with its base and capital
const column = (s, x, y0, y1, z, r, col = MARBLE, cap = col) => {
  s.cyl(col, [x, y0 + 0.1, z], [x, y1 - 0.1, z], r, r * 0.88, { seg: 8 });
  s.box(cap, x, y0 + 0.05, z, r * 2.6, 0.1, r * 2.6); s.box(cap, x, y1 - 0.05, z, r * 2.8, 0.1, r * 2.8);
};
// as put (toys-places8.js), but turned any way
function putR(s, make, x, y, z, k = 1, r = [0, 0, 0]) {
  const g = new Solid(); make(g);
  const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(k, k, k));
  for (const o of g.l) s.l.push({ ...o, m: m.clone().multiply(o.m) });
  for (const o of g.glow) s.glow.push({ ...o, m: m.clone().multiply(o.m) });
}
// a pigeon asleep, its head in its feathers
const pigeon = (s, x, y, z, k = 1) => {
  crown(s, "#9a9cb0", x, y + 0.07 * k, z, [0.1 * k, 0.07 * k, 0.07 * k]);
  crown(s, "#b8bacc", x + 0.07 * k, y + 0.12 * k, z + 0.01, [0.05 * k, 0.045 * k, 0.045 * k]);
  s.box("#74768c", x - 0.12 * k, y + 0.06 * k, z, 0.08 * k, 0.02 * k, 0.05 * k, { r: [0, 0, 0.3] });
};
// a marble bust on its pedestal: a professor, a playwright; some with beards
const bust = (s, q, x, y, z, k = 1, col = MARBLE) => {
  s.box(mix(col, "#2a2a44", 0.12), x, y + 0.42 * k, z, 0.26 * k, 0.84 * k, 0.26 * k); s.box(col, x, y + 0.86 * k, z, 0.32 * k, 0.05 * k, 0.32 * k);
  s.lathe(col, [[0.001, 0], [0.17, 0], [0.16, 0.08], [0.09, 0.17], [0.05, 0.22], [0.001, 0.22]].map(([a, b]) => [a * k, b * k]), { p: [x, y + 0.88 * k, z], seg: 8 });
  orb(s, col, x, y + 1.2 * k, z, [0.085 * k, 0.105 * k, 0.09 * k]);
  if (q() < 0.55) crown(s, col, x, y + 1.11 * k, z + 0.05 * k, [0.07 * k, 0.065 * k, 0.05 * k]);
};
// a horse, in bronze: facing along x, its hooves about the origin. rear: how far its forehand is up (radians), on its
// hind legs and its tail; rider: "baton" or "flag" for a horseman on it
function horse(g, col, { rear = 0, rider = null } = {}) {
  const hi = mix(col, "#ffffff", 0.16), leg = (u, a, b, r = 0.045) => u.cyl(col, a, b, r, r * 0.8, { seg: 5 });
  for (const z of [-0.1, 0.1]) { leg(g, [-0.32, 0.66, z], [-0.38 - rear * 0.12, 0.34, z]); leg(g, [-0.38 - rear * 0.12, 0.34, z], [-0.3 - rear * 0.2, 0.02, z], 0.038); }
  if (rear > 0.3) g.tube(col, [[-0.44, 0.7, 0], [-0.6, 0.42, 0], [-0.64, 0.04, 0]], 0.05, { seg: 6 });
  else g.tube(col, [[-0.44, 0.74, 0], [-0.54, 0.6, 0], [-0.52, 0.34, 0]], 0.04, { seg: 6 });
  putR(g, (u) => {
    u.add(new T.CapsuleGeometry(0.18, 0.4, 3, 8), col, { p: [0.28, 0.06, 0], r: [0, 0, PI / 2] });
    crown(u, col, 0.5, 0.08, 0, [0.2, 0.2, 0.17]);
    u.cyl(col, [0.54, 0.14, 0], [0.72, 0.5, 0], 0.1, 0.07, { seg: 6 });
    for (let i = 0; i < 4; i++) u.box(hi, 0.55 + i * 0.05, 0.24 + i * 0.09, 0, 0.06, 0.08, 0.05, { r: [0, 0, 0.5] });
    u.add(new T.CapsuleGeometry(0.06, 0.16, 3, 6), col, { p: [0.82, 0.46, 0], r: [0, 0, 1.0] });
    for (const z of [-0.035, 0.035]) u.cone(col, [0.72, 0.56, z], [0.7, 0.64, z], 0.022, { seg: 4 });
    for (const z of [-0.1, 0.1]) {
      if (rear > 0.3) { leg(u, [0.54, -0.04, z], [0.72, -0.24, z * 1.3]); leg(u, [0.72, -0.24, z * 1.3], [0.66, -0.44, z], 0.036); }
      else { leg(u, [0.56, -0.04, z], [0.58, -0.36, z]); leg(u, [0.58, -0.36, z], [0.6, -0.66, z], 0.038); }
    }
    if (rider) putR(u, (v) => horseman(v, col, rider), 0.26, 0.2, 0, 1, [0, 0, -rear * 0.85]);
  }, -0.32, 0.68, 0, 1, [0, 0, rear]);
}
function horseman(v, col, what) {
  const hi = mix(col, "#ffffff", 0.16);
  for (const z of [-0.15, 0.15]) v.cyl(col, [0, 0.02, z * 0.7], [0.08, -0.26, z], 0.04, 0.035, { seg: 5 });
  v.add(new T.CapsuleGeometry(0.09, 0.16, 3, 6), col, { p: [0, 0.2, 0] });
  v.box(hi, -0.07, 0.16, 0, 0.06, 0.3, 0.24, { r: [0, 0, 0.25] });
  orb(v, col, 0.01, 0.43, 0, 0.07);
  v.box(col, 0, 0.5, 0, 0.1, 0.04, 0.28);
  v.cyl(col, [0.03, 0.3, 0.1], [0.2, 0.52, 0.13], 0.028, 0.024, { seg: 5 });
  if (what === "flag") { v.cyl(col, [0.2, 0.2, 0.13], [0.23, 1.05, 0.13], 0.014, 0.014, { seg: 4 }); v.box(hi, 0.38, 0.9, 0.13, 0.3, 0.22, 0.012, { r: [0, 0.3, 0.12] }); }
  else v.cyl(GOLD, [0.2, 0.52, 0.13], [0.3, 0.68, 0.13], 0.016, 0.016, { seg: 4 });
}
// flagstones in rows, for the squares
function flags(x, N, q, bg, cols, R = 8, C = 6) {
  x.fillStyle = bg; x.fillRect(0, 0, N, N);
  const h = N / R;
  for (let r = 0; r < R; r++) { let px = -((r % 2) * N) / C / 2; while (px < N) { const w = (N / C) * (0.75 + q() * 0.5); x.fillStyle = cols[Math.floor(q() * cols.length)]; x.fillRect(px + 2, r * h + 2, w - 4, h - 4); x.fillStyle = "rgba(255,255,255,.08)"; x.fillRect(px + 6, r * h + 5, w - 14, 4); x.fillStyle = "rgba(10,10,30,.18)"; x.fillRect(px + 5, r * h + h - 9, w - 10, 4); px += w; } }
}

/* -------------------------------------------------------------------- the Votive Church */
// a white church of two spires made of stone lace, pigeons asleep in its niches
function votiveChurch(g, q) {
  const S1 = "#d4d2de", S2 = "#bebccc", S3 = "#eeecf4", DK = "#1e2038", ROOF = "#3e4a6e";
  // the nave behind, its roof, the slender turret over the crossing
  g.box(S2, 0, 1.35, -2.4, 2.6, 2.7, 4.0);
  gable(g, ROOF, 0, 2.7, -2.4, 2.8, 1.2, 4.0);
  g.cone(S2, [0, 3.2, -3.4], [0, 4.5, -3.4], 0.15, { seg: 6 }); orb(g, GOLD, 0, 4.54, -3.4, 0.05);
  // the front between the towers: the great door under its gable, the rose window, niches in the gable
  g.box(S1, 0, 1.45, 0, 2.5, 2.9, 1.4);
  gable(g, S1, 0, 2.9, 0.35, 2.5, 1.1, 0.7);
  for (const d of [-1, 1]) g.cone(S3, [d * 1.16, 2.85, 0.66], [d * 1.16, 3.35, 0.66], 0.06, { seg: 4 });
  g.cone(S3, [0, 3.95, 0.6], [0, 4.25, 0.6], 0.06, { seg: 4 });
  arch(g, S3, 0, 0.0, 0.71, 1.0, 0.68, { pointed: true });
  arch(g, DK, 0, 0.04, 0.72, 0.82, 0.62, { pointed: true });
  arch(g, "#5a2a2e", 0, 0.04, 0.73, 0.62, 0.54, { pointed: true });
  arch(g, "#d8a440", 0, 0.6, 0.74, 0.4, 0.08, { pointed: true, glow: true });
  g.box(GOLD, 0, 0.32, 0.74, 0.02, 0.56, 0.01);
  gable(g, S3, 0, 1.22, 0.8, 1.2, 0.55, 0.08); orb(g, GOLD, 0, 1.8, 0.84, 0.045);
  g.cyl("#ffcf7a", [0, 2.28, 0.69], [0, 2.28, 0.73], 0.44, 0.44, { seg: 16, glow: true });
  g.add(new T.TorusGeometry(0.46, 0.055, 4, 16), S3, { p: [0, 2.28, 0.74] });
  g.add(new T.TorusGeometry(0.16, 0.035, 4, 12), S3, { p: [0, 2.28, 0.75] });
  for (let k = 0; k < 6; k++) g.box(S3, 0, 2.28, 0.745, 0.88, 0.032, 0.03, { r: [0, 0, (k * PI) / 6] });
  for (const nx of [-0.42, 0, 0.42]) { const ny = 3.02 + (nx ? 0 : 0.18); arch(g, DK, nx, ny, 0.71, 0.17, 0.18, { pointed: true }); if (nx <= 0) pigeon(g, nx, ny + 0.01, 0.74, 0.58); }
  // the towers: buttresses up their corners, windows, niches with pigeons asleep in them, an eight sided belfry,
  // pinnacles, and the spires of stone lace
  for (const d of [-1, 1]) {
    const tx = d * 1.85;
    g.box(S2, tx, 1.6, 0, 1.3, 3.2, 1.3);
    for (const e of [-0.6, 0.6]) { g.box(S1, tx + e, 1.1, 0.66, 0.2, 2.2, 0.2); g.box(S1, tx + e, 2.45, 0.6, 0.15, 0.5, 0.14); g.cone(S3, [tx + e, 2.7, 0.6], [tx + e, 3.08, 0.6], 0.07, { seg: 4 }); }
    arch(g, DK, tx, 0.04, 0.66, 0.44, 0.42, { pointed: true });
    arch(g, "#5a2a2e", tx, 0.04, 0.67, 0.32, 0.36, { pointed: true });
    const lit = q() < 0.7; arch(g, lit ? "#ffcf7a" : OFF, tx, 1.2, 0.66, 0.28, 0.46, { pointed: true, glow: lit });
    for (const [nx, ny] of [[-0.25, 2.08], [0.25, 2.08], [0, 2.6]]) { arch(g, DK, tx + nx, ny, 0.66, 0.2, 0.2, { pointed: true }); if (q() < 0.75) pigeon(g, tx + nx, ny + 0.01, 0.7, 0.64); }
    g.box(S3, tx, 3.25, 0, 1.45, 0.1, 1.45);
    sided(g, S2, tx, 3.3, 3.85, 0, 0.6, 0.6, 8);
    for (const f of facesOf(8, 0.6)) if (Math.cos(f.t) > 0.1) arch(g, DK, tx + f.x * 1.02, 3.38, f.z * 1.02, 0.16, 0.24, { pointed: true, r: [0, f.t, 0] });
    for (const [ex, ez] of [[-0.62, 0.62], [0.62, 0.62], [-0.62, -0.62], [0.62, -0.62]]) g.cone(S1, [tx + ex, 3.3, ez], [tx + ex, 4.0, ez], 0.08, { seg: 4 });
    g.add(new T.TorusGeometry(0.62, 0.04, 3, 8), S3, { p: [tx, 3.87, 0], r: [PI / 2, 0, 0] });
    lace(g, tx, 3.87, 0, 0.56, 1.45);
  }
}
// a spire of stone lace: a dark core, pale ribs with little leaves along them, rings, round holes, a gold flower on top
function lace(g, x, y, z, r, h) {
  const P = "#eeecf4";
  g.add(new T.CylinderGeometry(0.001, r * 0.86, h, 8, 1), "#5a5e82", { p: [x, y + h / 2, z] });
  const top = [x, y + h, z];
  for (let k = 0; k < 8; k++) {
    const t = (k / 8) * TAU, bx = x + Math.sin(t) * r, bz = z + Math.cos(t) * r;
    g.cyl(P, [bx, y, bz], top, 0.028, 0.014, { seg: 4 });
    if (Math.cos(t) > -0.2) for (const u of [0.22, 0.46, 0.7]) { const px = bx + (x - bx) * u, py = y + h * u, pz = bz + (z - bz) * u; g.cone(P, [px, py, pz], [px + Math.sin(t) * 0.07, py + 0.09, pz + Math.cos(t) * 0.07], 0.022, { seg: 3 }); }
  }
  for (const u of [0.24, 0.5, 0.74]) g.add(new T.TorusGeometry(r * (1 - u), 0.02, 3, 8), P, { p: [x, y + h * u, z], r: [PI / 2, 0, 0] });
  for (let k = 0; k < 8; k++) {
    const t = ((k + 0.5) / 8) * TAU; if (Math.cos(t) < 0.2) continue;
    for (const u of [0.1, 0.36, 0.6]) { const rr = r * (1 - u - 0.06) * 0.93; g.add(new T.TorusGeometry(0.055 * (1 - u * 0.6), 0.014, 3, 6), "#f2f0f8", { p: [x + Math.sin(t) * rr, y + h * (u + 0.06), z + Math.cos(t) * rr], r: [0, t, 0] }); }
  }
  orb(g, GOLD, x, y + h + 0.04, z, 0.05); g.box(GOLD, x, y + h + 0.15, z, 0.025, 0.18, 0.025); g.box(GOLD, x, y + h + 0.18, z, 0.1, 0.025, 0.025);
}

/* ------------------------------------------------------------------------- City Hall */
// the town hall: a long gothic front with its arcade, turrets, and the tall tower with the iron knight on its top
const KNIGHT = { x: 0.18, y: 5.1, z: 0.6, k: 0.9 }, RATHAUS = { x: 13.2, z: -13.6, k: 0.9 };   // where the knight stands (in the hall's own units), and the hall
function rathaus(g, q) {
  const SA = "#d0c2a2", SA2 = "#bcae8e", SA3 = "#e8dcc0", ROOF = "#343a54", DK = "#22203a", COP = "#3f8a74";
  // the long front, its arcade below, two rows of pointed windows, the steep roof
  g.box(SA, 0, 1.15, 0, 13.2, 2.3, 2.2);
  gable(g, ROOF, 0, 2.3, 0, 2.4, 0.9, 13.0, { r: [0, PI / 2, 0] });
  for (let x = -6.2; x <= 6.21; x += 0.62) {
    arch(g, DK, x, 0.04, 1.11, 0.42, 0.36, { pointed: true });
    if (Math.abs(x) < 1.8) continue;
    const l1 = q() < 0.55; arch(g, l1 ? LIT[Math.floor(q() * 3)] : OFF, x, 1.0, 1.11, 0.24, 0.36, { pointed: true, glow: l1 });
    const l2 = q() < 0.4; arch(g, l2 ? LIT[1] : OFF, x, 1.66, 1.11, 0.2, 0.28, { pointed: true, glow: l2 });
  }
  g.box(SA3, 0, 0.84, 1.12, 13.2, 0.08, 0.08); g.box(SA3, 0, 2.3, 1.12, 13.3, 0.12, 0.14);
  for (let x = -6.3; x <= 6.31; x += 0.62) g.cone(SA3, [x, 2.35, 1.1], [x, 2.62, 1.1], 0.05, { seg: 4 });
  // the corner turrets, with pointed roofs
  for (const x of [-6.4, -3.3, 3.3, 6.4]) { sided(g, SA2, x, 2.3, 2.9, 1.0, 0.3, 0.3, 8); g.cone(ROOF, [x, 2.9, 1.0], [x, 3.6, 1.0], 0.34, { seg: 8 }); orb(g, GOLD, x, 3.64, 1.0, 0.05); }
  // the middle stepped forward: a balcony, tall windows lit behind it, the great doorway
  g.box(SA2, 0, 1.15, 1.3, 3.4, 2.3, 0.8);
  gable(g, SA2, 0, 2.3, 1.3, 3.4, 0.6, 0.8);
  for (const d of [-0.95, 0, 0.95]) arch(g, LIT[0], d, 1.3, 1.71, 0.42, 0.5, { pointed: true, glow: true });
  g.box(SA3, 0, 1.14, 1.85, 3.2, 0.08, 0.36); for (let x = -1.5; x <= 1.5; x += 0.15) g.cyl(SA3, [x, 1.16, 2.0], [x, 1.38, 2.0], 0.02, 0.02, { seg: 4 }); g.box(SA3, 0, 1.4, 2.0, 3.2, 0.05, 0.06);
  arch(g, SA3, 0, 0.0, 1.71, 1.0, 0.5, { pointed: true }); arch(g, DK, 0, 0.0, 1.72, 0.82, 0.44, { pointed: true });
  // the tower: a square shaft with its windows lit, pinnacles at its corners, an eight sided stage, an open lantern
  const TZ = 0.6;
  g.box(SA, 0, 2.05, TZ, 1.3, 4.1, 1.3);
  for (const y of [2.75, 3.4]) for (const d of [-0.28, 0.28]) arch(g, LIT[2], d, y, TZ + 0.66, 0.2, 0.3, { pointed: true, glow: true });
  g.box(SA3, 0, 3.15, TZ + 0.66, 1.3, 0.06, 0.04);
  g.box(SA3, 0, 4.12, TZ, 1.46, 0.1, 1.46);
  for (const [ex, ez] of [[-0.64, 0.64], [0.64, 0.64], [-0.64, -0.64], [0.64, -0.64]]) g.cone(SA3, [ex, 4.1, TZ + ez], [ex, 4.75, TZ + ez], 0.08, { seg: 4 });
  sided(g, SA2, 0, 4.15, 4.6, TZ, 0.52, 0.48, 8);
  for (const f of facesOf(8, 0.5)) if (Math.cos(f.t) > 0.1) arch(g, LIT[1], f.x * 1.02, 4.22, TZ + f.z * 1.02, 0.14, 0.2, { pointed: true, r: [0, f.t, 0], glow: true });
  for (const f of facesOf(8, 0.3)) g.cyl(SA3, [f.x, 4.6, TZ + f.z], [f.x, 4.9, TZ + f.z], 0.025, 0.025, { seg: 4 });
  g.cone(COP, [0, 4.9, TZ], [0, 5.1, TZ], 0.36, { seg: 8 });
  // the iron knight: armour, a shield, his lance (the pennant on it moves: live)
  put(g, (u) => {
    const IR = "#5a5e74", IR2 = "#767a92";
    for (const d of [-0.06, 0.06]) u.cyl(IR, [d, 0, 0], [d * 0.9, 0.32, 0], 0.035, 0.03, { seg: 5 });
    u.cone(IR2, [0, 0.42, 0], [0, 0.26, 0], 0.14, { seg: 6 });
    u.box(IR2, 0, 0.5, 0, 0.2, 0.24, 0.12);
    orb(u, IR, 0, 0.68, 0, 0.07); u.box(GOLD, 0, 0.77, 0, 0.02, 0.06, 0.12);
    u.cyl(IR, [-0.16, 0.42, 0.06], [-0.16, 0.42, 0.1], 0.1, 0.1, { seg: 8 }); orb(u, GOLD, -0.16, 0.42, 0.11, 0.025);
    u.cyl(IR, [0.12, 0.56, 0.02], [0.16, 0.46, 0.06], 0.025, 0.025, { seg: 4 });
    u.cyl(IR, [0.16, 0.05, 0.06], [0.16, 1.0, 0.06], 0.014, 0.014, { seg: 4 }); u.cone(GOLD, [0.16, 1.0, 0.06], [0.16, 1.08, 0.06], 0.025, { seg: 4 });
  }, KNIGHT.x - 0.16 * KNIGHT.k, KNIGHT.y, KNIGHT.z, KNIGHT.k);
}

/* ------------------------------------------------------------------------ the Parliament */
// the parliament: a temple front on its podium, the wings either side with their bronze chariots
function parliamentFront(g, q) {
  const W = "#e8e2d4", W2 = "#d2ccbe";
  g.box(W2, 0, 0.7, 0, 14, 1.4, 3.2);
  for (let y = 0.25; y < 1.4; y += 0.28) g.box(W, 0, y, 1.61, 14, 0.03, 0.02);
  g.box(W, 0, 2.5, -0.6, 6.4, 2.2, 2.0);
  arch(g, LIT[0], 0, 1.42, 0.41, 0.7, 0.9, { glow: true });
  for (const d of [-1.4, 1.4]) arch(g, LIT[1], d, 1.6, 0.41, 0.4, 0.6, { glow: true });
  for (let i = 0; i < 8; i++) column(g, -2.45 + i * 0.7, 1.4, 3.6, 1.2, 0.16, W, W2);
  g.box(W2, 0, 3.72, 0.7, 6.0, 0.24, 1.3); g.box(W, 0, 3.92, 0.7, 6.1, 0.16, 1.34);
  gable(g, W2, 0, 4.0, 0.8, 6.2, 0.8, 1.1); gable(g, "#5a5c74", 0, 4.08, 1.36, 5.2, 0.6, 0.02);
  for (let i = 0; i < 9; i++) { const x = -2.0 + i * 0.5, h = 0.12 + 0.42 * (1 - Math.abs(x) / 2.6); g.add(new T.CapsuleGeometry(0.06, h * 0.6, 2, 6), W, { p: [x, 4.1 + h * 0.45, 1.38], s: [1, 1, 0.5] }); }
  for (const d of [-1, 1]) {
    g.box(W, d * 5.0, 2.5, -0.2, 4.0, 2.2, 2.6);
    g.box(W2, d * 5.0, 3.7, -0.2, 4.1, 0.2, 2.7);
    for (let x = 3.3; x < 6.8; x += 0.55) for (const y of [1.9, 2.9]) { const lit = q() < 0.45; g.box(lit ? LIT[Math.floor(q() * 3)] : OFF, d * x, y, 1.12, 0.26, 0.5, 0.04, { glow: lit }); }
    for (let x = 3.3; x < 6.8; x += 0.55) column(g, d * x + 0.27, 1.4, 3.6, 1.12, 0.06, W, W2);
    // a bronze chariot on the corner, four horses abreast
    put(g, (u) => {
      for (let i = 0; i < 4; i++) putR(u, (v) => horse(v, BRONZE), 0.25, 0, -0.33 + i * 0.22, 0.55);
      u.box(BRONZE2, -0.28, 0.26, 0, 0.3, 0.3, 0.5); u.cyl(BRONZE, [-0.3, 0.16, -0.28], [-0.3, 0.16, -0.24], 0.16, 0.16, { seg: 8 });
      figure(u, -0.3, 0.12, 0, 0.42, BRONZE2, 1);
    }, d * 6.3, 3.8, 0.4, 0.95, d > 0 ? 0 : PI);
  }
}
// Pallas Athene in her gold helmet, a spear and a shield, a little winged Victory on her hand
function athena(g) {
  g.lathe(MARBLE, [[0.001, 0], [0.3, 0], [0.27, 0.45], [0.21, 0.9], [0.25, 1.08], [0.13, 1.3], [0.001, 1.32]], { p: [0, 0, 0], seg: 10 });
  orb(g, MARBLE, 0, 1.43, 0, 0.12);
  g.lathe(GOLD, [[0.135, 0], [0.13, 0.07], [0.07, 0.15], [0.001, 0.17]], { p: [0, 1.44, 0], seg: 10 });
  g.box(GOLD, 0, 1.66, -0.02, 0.04, 0.12, 0.3);
  g.cyl(GOLD, [-0.33, 0, -0.04], [-0.35, 2.15, -0.04], 0.02, 0.02, { seg: 4 }); g.cone(GOLD, [-0.35, 2.15, -0.04], [-0.35, 2.32, -0.04], 0.04, { seg: 4 });
  g.cyl(MARBLE, [-0.2, 1.15, 0], [-0.33, 1.35, -0.02], 0.045, 0.04, { seg: 5 });
  g.cyl(GOLD, [-0.36, 0.5, 0.04], [-0.36, 0.5, 0.1], 0.26, 0.26, { seg: 12 }); orb(g, "#d8a030", -0.36, 0.5, 0.11, 0.06);
  g.cyl(MARBLE, [0.2, 1.15, 0], [0.42, 1.06, 0.2], 0.045, 0.04, { seg: 5 });
  orb(g, GOLD, 0.44, 1.14, 0.22, [0.05, 0.08, 0.05]); orb(g, GOLD, 0.44, 1.25, 0.22, 0.035);
  for (const d of [-1, 1]) g.box(GOLD, 0.44 + d * 0.08, 1.2, 0.2, 0.12, 0.05, 0.02, { r: [0, 0, d * 0.6] });
}

/* ------------------------------------------------------------------ Heroes' Square */
// one bay of the Neue Burg's great curve: a rusticated storey, columns before a dark loggia, the cornice, a statue
function burgBay(g, q, k) {
  const ST = "#d8d0c0", ST2 = "#c4bcac", DK = "#2a2840";
  g.box(ST2, 0, 0.8, 0, 1.14, 1.6, 0.8);
  for (let y = 0.25; y < 1.6; y += 0.3) g.box(ST, 0, y, 0.41, 1.14, 0.03, 0.02);
  const l = q() < 0.6; arch(g, l ? LIT[Math.floor(q() * 3)] : OFF, 0, 0.3, 0.42, 0.42, 0.62, { glow: l });
  g.box(DK, 0, 2.6, -0.1, 1.14, 2.0, 0.5);
  for (const y of [1.9, 2.75]) { const lit = q() < 0.5; g.box(lit ? LIT[Math.floor(q() * 3)] : OFF, 0, y, 0.16, 0.3, 0.5, 0.03, { glow: lit }); }
  for (const d of [-0.32, 0.32]) column(g, d, 1.6, 3.6, 0.28, 0.075, ST, ST2);
  g.box(ST, 0, 3.75, 0.05, 1.16, 0.3, 0.7); g.box(ST2, 0, 4.0, 0, 1.16, 0.2, 0.6);
  if (k % 2 === 0) figure(g, 0, 4.1, 0.1, 0.36, "#e6e0d4", k % 4 ? 1 : -1);
  if (k === 0) { g.box(ST, 0, 1.66, 0.62, 1.6, 0.1, 0.5); balustrade(g, -0.8, 0.8, 1.7, 0.84, ST, 0.24, 0.12); }
}

/* --------------------------------------------------------- Maria Theresa's square */
// one of the two museums that face each other across the garden: its great dome, the little ones at its ends
function museum(g, q) {
  const SA = "#d6c8a8", SA2 = "#c2b494", SA3 = "#e8dcc0", COP = "#3f8a74";
  g.box(SA2, 0, 0.6, 0, 8.6, 1.2, 3.0);
  for (let y = 0.2; y < 1.2; y += 0.2) g.box(SA, 0, y, 1.51, 8.6, 0.03, 0.02);
  g.box(SA, 0, 2.1, 0, 8.4, 1.8, 2.8);
  g.box(SA3, 0, 3.05, 0.05, 8.6, 0.16, 2.9);
  for (let x = -3.9; x <= 3.91; x += 0.6) {
    if (Math.abs(x) < 1.4) continue;
    const l1 = q() < 0.3; arch(g, l1 ? LIT[1] : OFF, x, 0.25, 1.52, 0.26, 0.4, { glow: l1 });
    const l2 = q() < 0.4; arch(g, l2 ? LIT[0] : OFF, x, 1.5, 1.42, 0.3, 0.75, { glow: l2 });
  }
  // the middle stepped forward: columns, the doorway lit, a drum and the great dome, a figure on its lantern
  g.box(SA, 0, 1.8, 0.4, 2.6, 3.6, 2.8);
  for (const x of [-0.9, -0.3, 0.3, 0.9]) column(g, x, 1.2, 3.2, 1.9, 0.1, SA3, SA);
  arch(g, LIT[0], 0, 0.1, 1.81, 0.6, 0.6, { glow: true });
  g.box(SA3, 0, 3.7, 0.4, 2.8, 0.2, 3.0);
  sided(g, SA2, 0, 3.8, 4.55, 0, 1.0, 1.0, 8);
  for (const f of facesOf(8, 1.0)) if (Math.cos(f.t) > 0) { const lit = q() < 0.6; arch(g, lit ? LIT[2] : OFF, f.x * 1.01, 3.95, f.z * 1.01, 0.24, 0.26, { r: [0, f.t, 0], glow: lit }); }
  g.lathe(COP, [[1.06, 0], [1.0, 0.4], [0.74, 0.8], [0.36, 1.06], [0.001, 1.12]], { p: [0, 4.55, 0], seg: 16 });
  for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU; if (Math.cos(t) < -0.2) continue; g.tube("#5aa88e", [[Math.sin(t) * 1.04, 4.56, Math.cos(t) * 1.04], [Math.sin(t) * 0.8, 5.25, Math.cos(t) * 0.8], [Math.sin(t) * 0.1, 5.66, Math.cos(t) * 0.1]], 0.02, { seg: 6 }); }
  sided(g, SA3, 0, 5.62, 5.86, 0, 0.18, 0.16, 8); orb(g, GOLD, 0, 5.94, 0, 0.08);
  for (const e of [-1, 1]) { sided(g, SA2, e * 3.7, 3.1, 3.5, 0.4, 0.42, 0.42, 8); g.lathe(COP, [[0.45, 0], [0.38, 0.22], [0.001, 0.4]], { p: [e * 3.7, 3.5, 0.4], seg: 10 }); orb(g, GOLD, e * 3.7, 3.94, 0.4, 0.04); }
  for (let x = -3.1; x <= 3.11; x += 0.62) if (Math.abs(x) > 1.4 && Math.abs(x) < 3.2) figure(g, x, 3.12, 1.2, 0.26, "#e8e2d4", x > 0 ? 1 : -1);
}
// the empress on her throne, over her counsellors and generals
function empressMonument(g, q) {
  const GR = "#8e8c9e", GR2 = "#a8a6b8", ST = "#ddd6c8", B3 = "#7aa292";
  sided(g, GR, 0, 0, 0.24, 0, 2.3, 2.3, 8);
  sided(g, GR2, 0, 0.24, 0.95, 0, 1.75, 1.65, 8);
  sided(g, ST, 0, 0.95, 1.05, 0, 1.8, 1.8, 8);
  for (let k = 0; k < 4; k++) { const t = PI / 4 + (k * PI) / 2; if (Math.cos(t) < 0) continue; put(g, (u) => horse(u, BRONZE, { rider: "baton" }), Math.sin(t) * 2.02, 0.24, Math.cos(t) * 2.02, 0.55, t - PI / 2); }
  sided(g, ST, 0, 1.05, 2.1, 0, 1.05, 0.95, 8);
  for (let k = 0; k < 4; k++) { const t = (k * PI) / 2; if (Math.cos(t) < -0.1) continue; figure(g, Math.sin(t) * 1.38, 1.05, Math.cos(t) * 1.38, 0.55, BRONZE2, k % 2 ? 1 : -1); }
  g.box(BRONZE, 0, 1.6, 1.02, 0.6, 0.36, 0.02); g.box(GOLD, 0, 1.6, 1.03, 0.4, 0.05, 0.01);
  sided(g, ST, 0, 2.1, 2.24, 0, 1.15, 1.15, 8);
  sided(g, GR2, 0, 2.24, 2.5, 0, 0.72, 0.66, 8);
  // the empress on her throne, a crown of gold, the sceptre in one hand, the other held out over her people
  put(g, (u) => {
    u.box(BRONZE, 0, 0.6, -0.3, 0.72, 1.2, 0.12);
    u.cyl(GOLD, [0, 1.22, -0.3], [0, 1.32, -0.3], 0.08, 0.08, { seg: 8 });
    for (const d of [-0.32, 0.32]) u.box(BRONZE2, d, 0.36, -0.02, 0.08, 0.3, 0.5);
    u.lathe(B3, [[0.001, 0], [0.48, 0], [0.42, 0.2], [0.3, 0.42], [0.001, 0.44]], { p: [0, 0, 0.05], seg: 10 });
    u.add(new T.CapsuleGeometry(0.15, 0.22, 3, 8), B3, { p: [0, 0.62, -0.04] });
    orb(u, B3, 0, 0.93, -0.02, 0.11);
    u.cyl(GOLD, [0, 1.01, -0.02], [0, 1.09, -0.02], 0.08, 0.095, { seg: 8 }); for (let i = 0; i < 5; i++) u.cone(GOLD, [-0.06 + i * 0.03, 1.08, 0.06], [-0.06 + i * 0.03, 1.14, 0.06], 0.012, { seg: 3 });
    u.cyl(B3, [0.14, 0.7, 0], [0.38, 0.62, 0.22], 0.035, 0.03, { seg: 5 });
    u.cyl(GOLD, [-0.2, 0.3, 0.12], [-0.22, 1.05, 0.1], 0.022, 0.022, { seg: 4 }); orb(u, GOLD, -0.22, 1.08, 0.1, 0.045);
    u.cyl(B3, [-0.14, 0.7, 0], [-0.2, 0.62, 0.12], 0.035, 0.03, { seg: 5 });
  }, 0, 2.5, 0, 1.45);
}

/* ------------------------------------------------------------------ the Dinosaur Hall */
// a long-necked dinosaur's bones on their iron stands: the spine from the tail to the head, ribs, legs, the skull
function diplodocus(s, X, Z) {
  const pts = [[-7.2, 0.9], [-6.0, 1.25], [-4.8, 1.7], [-3.6, 2.15], [-2.4, 2.55], [-1.2, 2.8], [0, 2.95], [1.1, 2.85], [1.9, 3.2], [2.5, 3.75], [2.9, 4.3], [3.25, 4.55]].map(([x, y]) => new T.Vector3(X + x, y, Z));
  const spine = new T.CatmullRomCurve3(pts), n = 76;
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = spine.getPointAt(u), body = u > 0.4 && u < 0.72, k = u < 0.4 ? 0.05 + u * 0.18 : body ? 0.13 : 0.12 - (u - 0.72) * 0.18;
    crown(s, BONE, p.x, p.y, p.z, [k * 0.8, k * 0.75, k * 0.85]);
    if (u > 0.2 && u < 0.8) s.box(mix(BONE, "#a89a80", 0.2), p.x, p.y + k * 1.1, p.z, 0.04, k * 1.4, 0.05);
  }
  // the ribs hang from the back, both sides
  for (let x = -1.0; x <= 1.0; x += 0.2) { const y = spine.getPointAt(0.42 + ((x + 1.0) / 2.0) * 0.26).y - 0.06; for (const d of [-1, 1]) s.tube(BONE, [[X + x, y, Z + d * 0.06], [X + x + 0.06, y - 0.45, Z + d * 0.42], [X + x + 0.12, y - 1.0, Z + d * 0.3]], 0.022, { seg: 6 }); }
  // the legs: thigh, shin, a foot of toes; the hips and the shoulder blades
  for (const [lx, top] of [[-1.15, 2.7], [1.0, 2.65]]) for (const d of [-1, 1]) {
    const z = Z + d * 0.3, kx = lx + (lx < 0 ? 0.18 : -0.1);
    s.cyl(BONE, [X + lx, top - 0.2, z], [X + kx, 1.35, z], 0.09, 0.07, { seg: 6 }); crown(s, BONE, X + kx, 1.35, z, 0.09);
    s.cyl(BONE, [X + kx, 1.35, z], [X + lx, 0.42, z], 0.07, 0.06, { seg: 6 });
    for (const t of [-0.12, 0, 0.12]) s.box(BONE, X + lx + 0.1, 0.36, z + t * 0.6, 0.22, 0.05, 0.05, { r: [0, t, 0] });
  }
  crown(s, BONE, X - 1.15, 2.72, Z, [0.36, 0.22, 0.4]);
  for (const d of [-1, 1]) s.box(BONE, X + 1.0, 2.4, Z + d * 0.36, 0.22, 0.6, 0.04, { r: [0, 0, 0.3] });
  // the skull, its long jaw
  const h = spine.getPointAt(1);
  s.box(BONE, h.x + 0.16, h.y + 0.01, Z, 0.32, 0.12, 0.13, { r: [0, 0, -0.25] }); s.box(BONE, h.x + 0.16, h.y - 0.08, Z, 0.28, 0.04, 0.1, { r: [0, 0, -0.35] });
  orb(s, "#2a2430", h.x + 0.08, h.y + 0.05, Z + 0.07, 0.025);
  // the iron stands that hold it up, and its low plinth with a brass edge
  for (const x of [-4.2, -1.2, 1.0, 2.3]) { const p = spine.getPointAt(Math.min(1, Math.max(0, (x + 7.2) / 10.6))); s.cyl("#2c2a34", [X + x, 0.3, Z], [X + x, p.y - 0.08, Z], 0.025, 0.025, { seg: 4 }); }
  s.box("#5a4636", X - 1.6, 0.15, Z, 10.4, 0.3, 1.6); s.box(GOLD, X - 1.6, 0.31, Z + 0.8, 10.4, 0.03, 0.03);
  s.box("#2a2430", X - 1.6, 0.18, Z + 0.81, 0.8, 0.14, 0.01); s.box("#e8d8a8", X - 1.6, 0.18, Z + 0.82, 0.66, 0.08, 0.01);
}

export const PLACES10 = {
  /* -------------------------------------------------------------- 31: the Votive Church */
  // a white church of two lace spires over a square, pigeons asleep in its niches, the park's plane trees about it
  votive: {
    fog: "#2a3462", ground: "#8a8a96", sky: [[0, "#060a26"], [0.45, "#141e50"], [0.8, "#2c3a76"], [1, "#5a6496"]], halo: "#ffe2a8", ledge: ["#8e8c9e", "#a4a2b4", "#d4d2dc"], near: "#2a3050",
    build(s, pl, q, { L }) {
      const X = 13.2;
      // the park round the square: plane trees either side of the church, a lawn before it behind a low railing
      for (let x = 0.5; x < L; x += 1.8 + q() * 0.8) if (Math.abs(x - X) > 4.4) parkTree(s, q, x, -9.4 - q() * 2.2, 3.6 + q() * 1.4, ["#22443a", "#284c40"][Math.floor(q() * 2)]);
      put(s, (g) => votiveChurch(g, q), X, 0, -11.6, 1.0);
      s.box("#2c4a3a", X, 0.02, -8.6, 7.6, 0.03, 2.4);
      for (let x = X - 3.7; x <= X + 3.7; x += 0.3) s.cyl("#2c3048", [x, 0, -7.3], [x, 0.4, -7.3], 0.012, 0.012, { seg: 4 });
      s.box("#2c3048", X, 0.4, -7.3, 7.4, 0.03, 0.03);
      for (const x of [X - 2.6, X - 2.32, X + 1.9]) pigeon(s, x, 0.41, -7.3, 0.9);
      for (let k = 0; k < 22; k++) pl.box("#7a7a88", q() * L, 0.006, -2.4 + q() * 5, 0.3, 0.006, 0.3);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, block, C } = B;
      // gothic parapets: grey stone, a row of pointed niches along the front with a pigeon asleep in some, pinnacles
      block(a, b, y0, y - 0.04);
      for (let x = a + 0.35; x < b - 0.25; x += 0.6) { arch(s, "#2a2c44", x, y0 + 0.16, zf - 0.02, 0.24, (y - y0) * 0.36, { pointed: true }); if (q() < 0.3) pigeon(s, x, y0 + 0.17, zf + 0.0, 0.7); }
      slab(a - 0.04, b + 0.04, y, C[2], 0.1);
      for (const x of [a + 0.1, b - 0.1]) s.cone(C[1], [x, y, zf - 0.1], [x, y + 0.38, zf - 0.1], 0.07, { seg: 4 });
    },
  },

  /* ------------------------------------------------------- 32: the University Arcades */
  // the great courtyard: two storeys of arches all the way round, a marble professor in every bay, the nymph of the
  // spring on her fountain in the middle of the lawn
  university: {
    fog: "#2a2c50", ground: "#9a948a", sky: [[0, "#070a24"], [0.45, "#161c4c"], [0.8, "#30366e"], [1, "#5a5a88"]], halo: "#ffdca0", ledge: ["#b8ae9a", "#ccc2ae", "#e8e0d0"], near: "#2a3040",
    build(s, pl, q, { L }) {
      const ST = "#d8cfbc", ST2 = "#c4baa6", DK = "#2a2636", Z = -8.4, B = 1.32, X = 14.0;
      // the arcades: a wall of stone, the dark walks behind round arches, piers between them, a cornice and the roof
      s.box(ST2, L / 2, 2.7, Z - 0.25, L, 5.4, 0.3);
      s.box(ST, L / 2, 2.62, Z + 0.04, L, 0.22, 0.4);
      s.box(ST, L / 2, 4.86, Z + 0.06, L, 0.28, 0.46); s.box("#3a3c58", L / 2, 5.2, Z - 0.5, L, 0.4, 1.0);
      for (let i = 0; i < 20; i++) {
        const x = i * B, m = x + B / 2;
        s.box(ST, x, 1.26, Z + 0.06, 0.3, 2.52, 0.4); s.box(ST, x, 3.74, Z + 0.06, 0.24, 2.0, 0.34);
        arch(s, DK, m, 0, Z - 0.09, 1.0, 1.55); s.add(new T.TorusGeometry(0.52, 0.07, 4, 10, PI), ST, { p: [m, 1.55, Z + 0.04] });
        arch(s, DK, m, 2.74, Z - 0.09, 0.84, 1.15); s.add(new T.TorusGeometry(0.44, 0.06, 4, 10, PI), ST, { p: [m, 3.89, Z + 0.04] });
        s.box(ST, m, 3.0, Z + 0.06, 0.9, 0.06, 0.12); for (const d of [-0.3, -0.1, 0.1, 0.3]) s.cyl(ST, [m + d, 2.74, Z + 0.06], [m + d, 2.98, Z + 0.06], 0.022, 0.03, { seg: 5 });
        if (q() < 0.3) arch(s, LIT[Math.floor(q() * 3)], m, 0, Z - 0.08, 0.36, 0.7, { glow: true });
        if (q() < 0.4) s.box(LIT[Math.floor(q() * 3)], m, 3.5, Z - 0.08, 0.28, 0.5, 0.02, { glow: true });
        // a professor in marble on his pedestal, in every bay but where the fountain stands before it
        if (Math.abs(m - X) > 1.0) bust(s, q, m, 0, Z + 0.36, 1.0);
      }
      // the lawn of the courtyard, and on it the fountain of the spring: a round basin, a pedestal, the nymph in bronze
      s.box("#2c5038", L / 2, 0.015, -7.2, L, 0.02, 1.8);
      const FZ = -6.6;
      s.lathe(ST2, [[0.001, 0], [1.15, 0], [1.2, 0.36], [1.05, 0.38], [0.001, 0.3]], { p: [X, 0, FZ], seg: 16 });
      s.cyl("#3a5a9a", [X, 0.3, FZ], [X, 0.33, FZ], 1.05, 1.05, { seg: 16 });
      for (let k = 0; k < 6; k++) s.box(["#8fb8f0", "#bfe3ff"][k % 2], X - 0.8 + q() * 1.6, 0.34, FZ - 0.5 + q() * 1.0, 0.3, 0.01, 0.04, { glow: true });
      sided(s, ST, X, 0.3, 1.3, FZ, 0.34, 0.28, 8); s.box(ST, X, 1.36, FZ, 0.8, 0.12, 0.8);
      for (const d of [-1, 1]) { orb(s, "#c8c0b0", X + d * 0.3, 1.0, FZ + 0.22, 0.07); s.cone("#bfe3ff", [X + d * 0.34, 0.95, FZ + 0.28], [X + d * 0.5, 0.33, FZ + 0.5], 0.03, { seg: 4, glow: true }); }
      figure(s, X, 1.42, FZ, 1.05, "#f4f0e8", 1);
      s.add(new T.TorusGeometry(0.12, 0.022, 3, 8, PI), GOLD, { p: [X + 0.33, 3.08, FZ + 0.08] }); for (const d of [-0.05, 0, 0.05]) s.box(GOLD, X + 0.33 + d, 3.02, FZ + 0.08, 0.01, 0.14, 0.01);
      // rain in puddles on the flags
      for (let k = 0; k < 10; k++) pl.ball("#4a5a88", q() * L, 0.005, -2.4 + q() * 4.6, [0.4 + q() * 0.4, 0.006, 0.2 + q() * 0.12]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, block, C } = B;
      // the courtyard's terraces: below, stone with small round blind arches; above, an open loggia of piers and arches
      if (l.h === 1) {
        block(a, b, y0, y - 0.04);
        for (let x = a + 0.3; x < b - 0.2; x += 0.5) arch(s, "#4a4458", x, y0 + 0.14, zf - 0.02, 0.24, (y - y0) * 0.4);
      } else {
        s.box(mix(C[0], "#1a1a2e", 0.45), (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.1);
        const n = Math.max(2, Math.round((b - a) / 0.7)), w = (b - a) / n;
        for (let i = 0; i <= n; i++) s.box(C[1], a + i * w, (y0 + y) / 2 - 0.08, zf - 0.12, 0.14, y - y0 - 0.16, 0.18);
        for (let i = 0; i < n; i++) s.add(new T.TorusGeometry(w / 2 - 0.07, 0.04, 3, 8, PI), C[1], { p: [a + (i + 0.5) * w, y - 0.16 - (w / 2 - 0.07), zf - 0.1] });
        s.box(C[1], (a + b) / 2, y - 0.08, zf - 0.1, b - a, 0.14, 0.2);
      }
      slab(a - 0.04, b + 0.04, y, C[2], 0.1);
    },
  },

  /* ----------------------------------------------------------------- 33: City Hall Square */
  // the town hall across its square in a power cut: the long gothic front, the turrets, the tall tower and on its top the
  // iron knight with his lance, the trees of the park either side
  cityhall: {
    fog: "#24203e", ground: "#7a7682", sky: [[0, "#06061e"], [0.45, "#121446"], [0.8, "#262a64"], [1, "#4a4a7e"]], halo: "#ffd890", ledge: ["#a89a80", "#bcae94", "#e0d6c0"], city: false, near: "#2a2c48",
    build(s, pl, q, { L }) {
      const X = RATHAUS.x;
      for (let x = 0.4; x < L; x += 1.6 + q() * 0.8) if (Math.abs(x - X) > 6.6) parkTree(s, q, x, -9.6 - q() * 3.0, 3.8 + q() * 1.6, ["#203e38", "#244438"][Math.floor(q() * 2)]);
      put(s, (g) => rathaus(g, q), X, 0, RATHAUS.z, RATHAUS.k);
      // the square before it, two lamps on tall posts by the steps, and benches
      for (const d of [-1, 1]) { s.cyl("#2c3048", [X + d * 2.6, 0, -10.6], [X + d * 2.6, 2.4, -10.6], 0.05, 0.04, { seg: 6 }); for (const e of [-0.22, 0.22]) orb(s, "#fff2c8", X + d * 2.6 + e, 2.5, -10.6, 0.11, { glow: true }); s.box("#2c3048", X + d * 2.6, 2.42, -10.6, 0.5, 0.04, 0.04); }
      for (const x of [X - 5.2, X + 5.2]) { s.box("#4a3a30", x, 0.36, -9.0, 1.0, 0.06, 0.32); s.box("#4a3a30", x, 0.6, -9.16, 1.0, 0.28, 0.05); for (const d of [-0.4, 0.4]) s.box("#2c3048", x + d, 0.18, -9.0, 0.06, 0.36, 0.3); }
      for (let k = 0; k < 22; k++) pl.box("#5e5a68", q() * L, 0.006, -2.4 + q() * 5, 0.24, 0.006, 0.24);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, block, C } = B;
      // the town hall's arcades: sandstone, pointed arches along the front, some lit, pinnacles at the ends
      block(a, b, y0, y - 0.04);
      for (let x = a + 0.35; x < b - 0.25; x += 0.55) { const lit = q() < 0.25; arch(s, lit ? LIT[1] : "#2a2638", x, y0 + 0.1, zf - 0.02, 0.3, (y - y0) * 0.42, { pointed: true, glow: lit }); }
      slab(a - 0.04, b + 0.04, y, C[2], 0.1);
      for (let x = a + 0.1; x < b; x += Math.max(0.6, (b - a - 0.2) / 6)) s.cone(C[1], [x, y, zf - 0.08], [x, y + 0.3, zf - 0.08], 0.06, { seg: 4 });
    },
    live(group) {
      // the pennant on the iron knight's lance, in the wind high over the square
      const m = new Solid(); m.box("#c8323f", 0.17, -0.06, 0, 0.34, 0.12, 0.01); m.box("#f4ead8", 0.17, -0.06, 0.006, 0.34, 0.04, 0.008);
      const g = toyGroup(m, "#9a9cc4"), K = KNIGHT, H = RATHAUS, x = H.x + K.x * H.k, k = K.k * H.k * 1.6;
      g.position.set(x, (K.y + 0.98 * K.k) * H.k, H.z + (K.z + 0.06 * K.k) * H.k); g.scale.setScalar(k); group.add(g);
      return (f, cx, LEN) => { keepTint(g, f); g.position.x = nearTile(cx, LEN, x); g.rotation.y = Math.sin(f.t * 1.7) * 0.5 - 0.2; g.scale.y = k * (1 + Math.sin(f.t * 6.3) * 0.12); };
    },
  },

  /* ----------------------------------------------------------------- 34: the Burgtheater */
  // inside the court theatre's wing: the grand staircase up to its gallery, red carpet, marble and gold, and over it the
  // painted vault; tall windows either side on the snow
  burgtheater: {
    fog: "#2c2030", ground: "#a08a7a", sky: [[0, "#160c16"], [0.5, "#261624"], [1, "#382234"]], halo: "#ffe0a8", inside: true, dry: true, hung: true, ledge: ["#e4d6bc", "#f0e4cc", "#d8a840"],
    build(s, pl, q, { L }) {
      const WALL = "#e6d6b6", MAR = "#b4786a", MAR2 = "#c88a7a", CR = "#f4ead6", Z = -7.6, X = 11.0, CARPET = "#a02434";
      s.box(WALL, L / 2, 8.0, Z, L, 16.0, 0.3);
      // high up (seen on a phone held upright): a frieze of painted panels in gilt frames, the cove of the ceiling
      s.box(CR, L / 2, 6.62, Z + 0.22, L, 0.16, 0.3);
      for (let i = 0; i < 12; i++) { const m = i * 2.2 + 1.1; s.box(GOLD, m, 7.5, Z + 0.17, 1.7, 1.3, 0.03); s.box(["#2e5a6a", "#7a2a3a", "#3a4a7a", "#5a6a2a"][i % 4], m, 7.5, Z + 0.19, 1.5, 1.1, 0.02); s.add(new T.CircleGeometry(0.26, 12), GOLD, { p: [m, 7.55, Z + 0.21] }); for (const d of [-0.5, 0.5]) s.add(new T.CapsuleGeometry(0.08, 0.3, 2, 6), ["#f0e6d0", "#d8a838"][i % 2], { p: [m + d, 7.4, Z + 0.21], s: [1, 1, 0.2] }); }
      s.box(CR, L / 2, 8.5, Z + 0.3, L, 0.4, 0.5); s.box(GOLD, L / 2, 8.28, Z + 0.56, L, 0.05, 0.05);
      s.box(MAR, L / 2, 0.55, Z + 0.17, L, 1.1, 0.06); s.box(GOLD, L / 2, 1.12, Z + 0.2, L, 0.05, 0.05);
      for (const [a, b] of [[0, X - 2.9], [X + 2.9, L]]) { s.box(CR, (a + b) / 2, 6.1, Z + 0.25, b - a, 0.3, 0.36); s.box(GOLD, (a + b) / 2, 5.92, Z + 0.42, b - a, 0.05, 0.05); }
      for (let i = 0; i < 12; i++) {
        const x = i * 2.2, m = x + 1.1;
        if (x < X - 2.9 || x > X + 2.9) { s.box(MAR2, x, 3.3, Z + 0.22, 0.42, 4.4, 0.14); s.box(GOLD, x, 5.55, Z + 0.26, 0.54, 0.16, 0.18); s.box(CR, x, 0.62, Z + 0.26, 0.56, 1.24, 0.2); }
        if (m > X - 4.0 && m < X + 4.0) continue;
        // a tall window on the snowy night, its glass dark, snow heaped on the sill outside
        s.box("#1a2450", m, 2.9, Z + 0.17, 0.96, 2.8, 0.04); s.add(new T.CircleGeometry(0.48, 14, 0, PI), "#1a2450", { p: [m, 4.3, Z + 0.19] });
        s.add(new T.TorusGeometry(0.52, 0.06, 4, 14, PI), CR, { p: [m, 4.3, Z + 0.21] }); for (const d of [-0.52, 0.52]) s.box(CR, m + d, 2.9, Z + 0.21, 0.1, 2.8, 0.08);
        s.box("#e8eef8", m, 1.58, Z + 0.195, 0.96, 0.12, 0.01); s.box("#e8eef8", m - 0.3, 1.66, Z + 0.195, 0.3, 0.08, 0.01, { r: [0, 0, 0.2] });
        s.box(CR, m, 2.9, Z + 0.215, 0.04, 2.8, 0.03); for (const y of [2.2, 3.0, 3.8]) s.box(CR, m, y, Z + 0.215, 0.96, 0.035, 0.03);
        s.box(CR, m, 1.48, Z + 0.28, 1.2, 0.08, 0.22);
      }
      // the grand staircase: a first flight up to the landing, red carpet down its middle, balusters either side
      const N = 8;
      for (let i = 0; i < N; i++) { const top = (i + 1) * 0.19, z = -5.75 - i * 0.16; s.box(CR, X, top / 2, z, 2.6, top, 0.16); s.box(CARPET, X, top + 0.008, z, 1.3, 0.016, 0.16); s.box(CARPET, X, top - 0.095, z + 0.082, 1.3, 0.19, 0.01); }
      for (const d of [-1, 1]) {
        s.cyl(CR, [X + d * 1.3, 0.5, -5.6], [X + d * 1.3, 1.95, -6.9], 0.04, 0.04, { seg: 6 });
        for (let i = 0; i < N; i += 1) s.cyl(CR, [X + d * 1.3, (i + 1) * 0.19, -5.75 - i * 0.16], [X + d * 1.3, (i + 1) * 0.19 + 0.36, -5.75 - i * 0.16], 0.024, 0.034, { seg: 5 });
        // a torch on a bronze stand at its foot
        s.cyl("#5a4a30", [X + d * 1.6, 0, -5.55], [X + d * 1.6, 1.5, -5.55], 0.04, 0.05, { seg: 6 }); for (const e of [-0.14, 0, 0.14]) orb(s, "#fff2c8", X + d * 1.6 + e, 1.62 + (e ? 0 : 0.1), -5.55, 0.09, { glow: true });
      }
      s.box(CR, X, 0.76, -7.12, 7.6, 1.52, 0.6);
      // then a flight either way along the wall up to the gallery, which runs over the landing to the other
      for (const d of [-1, 1]) {
        for (let i = 0; i < N; i++) { const top = 1.52 + (i + 1) * 0.19, x = X + d * (1.6 + i * 0.26); s.box(CR, x, top / 2, -7.15, 0.26, top, 0.5); s.box(CARPET, x, top + 0.008, -7.1, 0.26, 0.016, 0.32); s.box(CARPET, x - d * 0.13, top - 0.095, -6.93, 0.01, 0.19, 0.32); }
        s.cyl(CR, [X + d * 1.5, 1.92, -6.88], [X + d * 3.5, 3.44, -6.88], 0.035, 0.035, { seg: 6 });
        for (let i = 0; i < N; i++) s.cyl(CR, [X + d * (1.6 + i * 0.26), 1.52 + (i + 1) * 0.19, -6.88], [X + d * (1.6 + i * 0.26), 1.88 + (i + 1) * 0.19, -6.88], 0.02, 0.028, { seg: 5 });
        s.box(CR, X + d * 3.95, 1.52, -7.12, 0.9, 3.04, 0.6);
        bust(s, q, X + d * 4.2, 3.04, -7.2, 0.8);
      }
      s.box(CR, X, 2.98, -7.15, 7.0, 0.12, 0.5); s.box(GOLD, X, 2.92, -6.89, 7.0, 0.04, 0.03);
      balustrade(s, X - 3.5, X + 3.5, 3.04, -6.95, CR, 0.3, 0.16);
      // the painted vault over the stairs: a half round of gold, and in it a play being played, figures in their robes
      // under a red curtain, a little sun, gold squares all round
      const VY = 3.2, VR = 2.55, PZ = Z + 0.17;
      s.add(new T.CircleGeometry(VR, 28, 0, PI), "#c89a3a", { p: [X, VY, PZ] });
      s.add(new T.CircleGeometry(VR - 0.3, 28, 0, PI), "#24405a", { p: [X, VY, PZ + 0.005] });
      s.add(new T.CircleGeometry(VR - 0.3, 28, 0, PI * 0.42), "#2e5a6a", { p: [X, VY, PZ + 0.008], r: [0, 0, PI * 0.29] });
      s.box("#6a4028", X, VY + 0.22, PZ + 0.01, 4.4, 0.36, 0.01);
      for (const d of [-1, 1]) s.add(new T.CircleGeometry(1.1, 10, 0, PI / 2), "#9a1c2c", { p: [X + d * 2.3, VY + 2.2, PZ + 0.012], r: [0, 0, d > 0 ? PI / 2 : 0] });
      s.box("#9a1c2c", X, VY + 2.24, PZ + 0.011, 4.2, 0.18, 0.01);
      for (const [dx, c, h] of [[-1.5, "#c8323f", 0.9], [-0.75, "#f0e6d0", 1.05], [0, "#d8a838", 1.15], [0.75, "#3a62a8", 1.0], [1.5, "#3e8a5a", 0.85]]) {
        s.add(new T.CapsuleGeometry(0.15, h * 0.5, 2, 6), c, { p: [X + dx, VY + 0.4 + h * 0.4, PZ + 0.02], s: [1, 1, 0.2] });
        s.add(new T.CircleGeometry(0.1, 10), "#f0c8a8", { p: [X + dx, VY + 0.4 + h * 0.85, PZ + 0.025] });
        for (let j = 0; j < 3; j++) s.add(new T.CircleGeometry(0.03, 6), GOLD, { p: [X + dx + (j - 1) * 0.06, VY + 0.4 + h * 0.3 + j * 0.12, PZ + 0.03] });
      }
      s.add(new T.CircleGeometry(0.28, 14), "#ffd86a", { p: [X, VY + 1.85, PZ + 0.015], glow: true });
      for (let i = 0; i < 26; i++) { const t = (i / 25) * PI; s.box(i % 3 ? GOLD : "#2a2030", X + Math.cos(t) * (VR - 0.15), VY + Math.sin(t) * (VR - 0.15), PZ + 0.012, 0.14, 0.14, 0.01, { r: [0, 0, t] }); }
      s.add(new T.TorusGeometry(VR + 0.02, 0.1, 4, 28, PI), GOLD, { p: [X, VY, PZ + 0.04] });
      s.box(CR, X, VY - 0.06, PZ + 0.06, 2 * VR + 0.4, 0.14, 0.16);
      // gilt frames of actors' portraits on the wainscot, a petal or a programme on the floor
      for (let k = 0; k < 14; k++) pl.box(["#f4ead8", "#c8323f"][k % 2], q() * L, 0.012, -2.4 + q() * 5, 0.14, 0.01, 0.2, { r: [0, q() * 3, 0] });
    },
    // the snow outside, past the tall windows (each bay's window but where the stairs are, the glass from 1.5 up)
    live(group) { const panes = []; for (let i = 0; i < 12; i++) { const m = i * 2.2 + 1.1; if (m > 11.0 - 4.0 && m < 11.0 + 4.0) continue; panes.push([m, 1.66, 4.66, 0.9]); } return snowBeyond(group, panes, -7.402, 9); },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the boxes and galleries: cream fronts, panels of red marble framed in gold, red velvet on top
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.04, b - a, y - y0, zd - 0.08);
      const n = Math.max(1, Math.round((b - a) / 0.8)), w = (b - a) / n;
      for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * w; s.box(C[2], x, (y0 + y) / 2, zf - 0.01, w - 0.18, (y - y0) * 0.56, 0.02); s.box("#b4786a", x, (y0 + y) / 2, zf + 0.0, w - 0.26, (y - y0) * 0.48, 0.02); }
      s.box(C[2], (a + b) / 2, y - 0.1, zf + 0.01, b - a + 0.04, 0.05, 0.04);
      slab(a - 0.05, b + 0.05, y, "#8a1a2a", 0.06);
      if (l.h === 2) { for (let x = a + 0.08; x < b; x += 0.18) s.cyl(C[1], [x, y, zb + 0.08], [x, y + 0.34, zb + 0.08], 0.022, 0.03, { seg: 5 }); s.box(C[1], (a + b) / 2, y + 0.36, zb + 0.08, b - a, 0.05, 0.08); }
    },
  },

  /* ------------------------------------------------------------- 35: the Parliament Steps */
  // the parliament like a temple on its podium, two ramps sweeping up to it with bronze horse tamers at their feet, and
  // before it the fountain of Pallas Athene in her gold helmet, the rivers of the land lying round her basin
  parliament: {
    fog: "#2a3460", ground: "#a4a2a6", sky: [[0, "#070b26"], [0.45, "#172150"], [0.8, "#333e78"], [1, "#606a98"]], halo: "#ffe4ac", ledge: ["#c8c2b4", "#dad4c6", "#efeae0"], city: false, near: "#2a3048",
    build(s, pl, q, { L }) {
      const X = 13.2, W = "#e6e0d2", W2 = "#d2ccbe";
      put(s, (g) => parliamentFront(g, q), X, 0, -18.0, 0.92);
      for (let x = 0.4; x < L; x += 1.8 + q()) if (Math.abs(x - X) > 7.4) parkTree(s, q, x, -11.5 - q() * 3, 3.6 + q() * 1.4, "#22403a");
      // the two ramps sweeping up to the portico, balustrades along them; a horse tamer at the foot of each
      for (const d of [-1, 1]) {
        const x = X + d * 5.3, z0 = -9.8, z1 = -15.6, h = 1.29, n = 10, dz = (z0 - z1) / n;
        for (let i = 0; i < n; i++) s.box(W2, x, (h * (i + 1)) / n / 2, z0 - (i + 0.5) * dz, 1.5, (h * (i + 1)) / n, dz);
        s.box(W, x, h / 2 + 0.06, (z0 + z1) / 2, 1.5, 0.08, Math.hypot(z0 - z1, h), { r: [Math.atan2(h, z0 - z1), 0, 0] });
        for (const e of [-0.72, 0.72]) { s.cyl(W, [x + e, 0.42, z0], [x + e, h + 0.42, z1], 0.035, 0.035, { seg: 5 }); for (let i = 0; i <= n; i += 1) s.cyl(W, [x + e, (h * i) / n, z0 - i * dz], [x + e, (h * i) / n + 0.4, z0 - i * dz], 0.02, 0.028, { seg: 4 }); }
        s.box(W2, x, 0.55, -8.9, 1.2, 1.1, 1.0); s.box(W, x, 1.12, -8.9, 1.3, 0.08, 1.1);
        put(s, (g) => {
          horse(g, BRONZE, { rear: 0.75 });
          // the tamer: braced against the horse, one arm up to its bridle
          for (const e of [-0.1, 0.1]) g.cyl(BRONZE, [0.5, 0, 0.25 + e], [0.42, 0.5, 0.25 + e * 0.6], 0.05, 0.045, { seg: 5 });
          g.add(new T.CapsuleGeometry(0.1, 0.3, 3, 6), BRONZE2, { p: [0.38, 0.75, 0.25], r: [0, 0, 0.35] });
          orb(g, BRONZE2, 0.3, 1.05, 0.25, 0.08);
          g.cyl(BRONZE2, [0.32, 0.9, 0.25], [0.04, 1.45, 0.1], 0.035, 0.03, { seg: 5 });
          g.cyl(BRONZE2, [0.42, 0.85, 0.3], [0.62, 0.6, 0.34], 0.035, 0.03, { seg: 5 });
        }, x - d * 0.1, 1.16, -8.9, 1.05, d > 0 ? 0 : PI);
      }
      // the fountain: a broad basin, the rivers lying round its middle with their urns, a pillar, and Athene on top
      const FZ = -10.9;
      s.lathe(W2, [[0.001, 0], [2.3, 0], [2.36, 0.42], [2.18, 0.46], [0.001, 0.36]], { p: [X, 0, FZ], seg: 20 });
      s.cyl("#3a5a9a", [X, 0.36, FZ], [X, 0.4, FZ], 2.18, 2.18, { seg: 20 });
      sided(s, W2, X, 0.4, 1.3, FZ, 1.05, 0.9, 8);
      for (const [dx, dz, t] of [[-1.15, 0.75, 0.55], [1.15, 0.75, -0.55], [-0.35, 1.15, 0.15], [0.35, 1.15, -0.15]]) {
        s.add(new T.CapsuleGeometry(0.13, 0.5, 3, 6), MARBLE, { p: [X + dx, 0.58, FZ + dz], r: [0, t, PI / 2 + 0.25 * Math.sign(dx)] });
        orb(s, MARBLE, X + dx - Math.sign(dx) * 0.34, 0.86, FZ + dz, 0.09);
        s.lathe(W, [[0.001, 0], [0.09, 0], [0.11, 0.14], [0.05, 0.2], [0.001, 0.2]], { p: [X + dx + Math.sign(dx) * 0.3, 0.42, FZ + dz + 0.1], seg: 8 });
        s.cone("#bfe3ff", [X + dx + Math.sign(dx) * 0.34, 0.5, FZ + dz + 0.16], [X + dx + Math.sign(dx) * 0.48, 0.38, FZ + dz + 0.34], 0.03, { seg: 4, glow: true });
      }
      sided(s, W, X, 1.3, 2.9, FZ, 0.42, 0.36, 8); s.box(W2, X, 2.96, FZ, 0.95, 0.14, 0.95);
      put(s, (g) => athena(g), X, 3.03, FZ, 1.0);
      for (let k = 0; k < 6; k++) s.box(["#8fb8f0", "#bfe3ff"][k % 2], X - 1.6 + q() * 3.2, 0.41, FZ - 1.4 + q() * 2.8, 0.4, 0.01, 0.05, { glow: true });
      for (let k = 0; k < 22; k++) pl.box("#8a8890", q() * L, 0.006, -2.4 + q() * 5, 0.3, 0.006, 0.3);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // marble terraces with a key pattern along the front, balusters at the back of the upper one
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.05, b - a, y - y0, zd - 0.1);
      const ky = y - 0.2;
      for (let x = a + 0.1; x < b - 0.2; x += 0.2) { s.box("#b49a5a", x + 0.06, ky, zf - 0.02, 0.14, 0.025, 0.02); s.box("#b49a5a", x + 0.12, ky - 0.05, zf - 0.02, 0.025, 0.1, 0.02); s.box("#b49a5a", x + 0.05, ky - 0.1, zf - 0.02, 0.14, 0.025, 0.02); }
      s.box(C[1], (a + b) / 2, y0 + 0.05, zf - 0.04, b - a, 0.1, 0.1);
      slab(a - 0.05, b + 0.05, y, C[2], 0.1);
      if (l.h === 2) balustrade(s, a, b, y, zb + 0.12, C[1], 0.3, 0.16);
    },
  },

  /* --------------------------------------------------------------------- 36: Heroes' Square */
  // a square so wide the wind gets lost in it: two princes in bronze on rearing horses, high on their plinths, facing
  // each other, and far across it the great curve of the Neue Burg, the fireworks over all
  heroes: {
    fog: "#1e2450", ground: "#a8a4a0", sky: [[0, "#05081e"], [0.45, "#121a4a"], [0.8, "#2a3474"], [1, "#545a92"]], halo: "#ffe0a0", ledge: ["#b4ae9e", "#c8c2b2", "#e6e0d2"], bare: true, city: false, near: "#2a2e48",
    build(s, pl, q, { L }) {
      const X = 13.2, ZB = -19.5, R = 16;
      for (let k = -6; k <= 6; k++) { const t = k * 0.07; put(s, (g) => burgBay(g, q, k), X + R * Math.sin(t), 0, ZB + R * (1 - Math.cos(t)), 1, -t); }
      // the gardens' trees beyond the square, either side of the palace
      for (let x = 0.3; x < L; x += 1.5 + q() * 0.7) if (Math.abs(x - X) > 7.8) parkTree(s, q, x, -15.5 - q() * 4, 3.6 + q() * 1.2, ["#1c3a36", "#203e3a"][Math.floor(q() * 2)]);
      // the riders on their plinths
      for (const d of [-1, 1]) {
        const x = X + d * 4.7, z = -10.4;
        s.box("#8a8698", x, 0.15, z, 2.2, 0.3, 3.0);
        s.box("#c8c2b4", x, 1.2, z, 1.6, 1.8, 2.4); s.box("#d8d2c4", x, 2.18, z, 1.8, 0.16, 2.6); s.box("#d8d2c4", x, 0.36, z, 1.76, 0.12, 2.56);
        s.box(BRONZE, x, 1.2, z + 1.21, 0.9, 0.56, 0.02); s.box(GOLD, x, 1.2, z + 1.22, 0.7, 0.06, 0.01);
        put(s, (g) => horse(g, BRONZE, { rear: d < 0 ? 0.55 : 0.85, rider: d < 0 ? "baton" : "flag" }), x - d * 0.1, 2.26, z, 1.55, d < 0 ? 0 : PI);
      }
      // the square's tall lamps, five globes each, far apart
      for (const x of [X - 11.6, X + 11.6]) { s.cyl("#2c3048", [x, 0, -12], [x, 3.2, -12], 0.07, 0.05, { seg: 6 }); for (let i = 0; i < 5; i++) { const t = (i / 5) * TAU; orb(s, "#fff2c8", x + Math.sin(t) * 0.3, 3.3, -12 + Math.cos(t) * 0.3, 0.11, { glow: true }); } orb(s, "#fff2c8", x, 3.55, -12, 0.12, { glow: true }); }
      // leaves blown in from the gardens
      for (let k = 0; k < 26; k++) pl.box(["#8a6a3a", "#6a5a3a", "#9a7a4a"][k % 3], q() * L, 0.008, -2.4 + q() * 5, 0.08, 0.006, 0.05, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, block, C } = B;
      // granite plinths along the square, a bronze wreath on each
      block(a, b, y0, y - 0.04);
      for (let x = a + 0.6; x < b - 0.4; x += 1.3) { s.add(new T.TorusGeometry(0.11, 0.03, 4, 10), BRONZE2, { p: [x, (y0 + y) / 2, zf + 0.01] }); s.box(BRONZE2, x - 0.05, (y0 + y) / 2 - 0.15, zf + 0.01, 0.03, 0.12, 0.02, { r: [0, 0, 0.4] }); s.box(BRONZE2, x + 0.05, (y0 + y) / 2 - 0.15, zf + 0.01, 0.03, 0.12, 0.02, { r: [0, 0, -0.4] }); }
      slab(a - 0.05, b + 0.05, y, C[2], 0.12);
    },
  },

  /* ------------------------------------------------------------- 37: Maria Theresa Square */
  // the empress on her throne high over her generals, in a garden of clipped yews between the two museums with their
  // domes, the same twice; in a power cut
  mariatheresa: {
    fog: "#201e40", ground: "#9a948a", sky: [[0, "#05061c"], [0.45, "#121446"], [0.8, "#282c66"], [1, "#4c4c80"]], halo: "#ffd890", ledge: ["#2c5038", "#3a6446", "#d8d2c4"], city: false, near: "#22302c",
    build(s, pl, q, { L }) {
      const X = 13.2;
      for (const d of [-1, 1]) put(s, (g) => museum(g, q), X + d * 7.5, 0, -17.8, 0.92);
      // the garden between them: lawns in low box hedges, the yews clipped into cones
      for (const [x0, x1] of [[X - 6.0, X - 1.6], [X + 1.6, X + 6.0]]) { s.box("#2a4a36", (x0 + x1) / 2, 0.02, -13.6, x1 - x0, 0.03, 2.0); clipped(s, q, x0, x1, -12.6, 0.42, 0.4, ["#1e3e2e", "#2a5038", "#336040"]); clipped(s, q, x0, x1, -14.6, 0.42, 0.4, ["#1e3e2e", "#2a5038", "#336040"]); }
      for (let x = X - 6; x <= X + 6.01; x += 1.5) if (Math.abs(x - X) > 1.2) { s.cone("#1a3a2c", [x, 0, -12.0], [x, 1.6, -12.0], 0.34, { seg: 8 }); s.cone("#1a3a2c", [x, 0, -15.2], [x, 1.5, -15.2], 0.32, { seg: 8 }); }
      put(s, (g) => empressMonument(g, q), X, 0, -9.8, 1.1);
      for (let k = 0; k < 24; k++) pl.box(["#7e786c", "#a49e92"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.1, 0.006, 0.07);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the garden's terraces: clipped box hedges with a stone walk on top, a little yew cone at each end
      clipped(s, q, a, b, (zb + zf) / 2 - 0.05, y - 0.06, zd - 0.12, [C[0], C[1], "#4a7a56"]);
      if (y0 > 0) s.box(C[0], (a + b) / 2, y0 / 2, (zb + zf) / 2 - 0.1, b - a - 0.2, y0, zd - 0.3);
      slab(a - 0.04, b + 0.04, y, C[2], 0.08);
      for (const x of [a + 0.16, b - 0.16]) s.cone("#1e4430", [x, y, zf - 0.2], [x, y + 0.5, zf - 0.2], 0.12, { seg: 6 });
    },
  },

  /* -------------------------------------------------------------- 38: the Dinosaur Hall */
  // a hall of the natural history museum: a long-necked dinosaur's bones down the middle, a winged one hung over them,
  // the meteorite in its case, painted worlds long ago between the windows, the rain running down their glass
  dinosaurs: {
    fog: "#2a2430", ground: "#b4a890", sky: [[0, "#120e16"], [0.5, "#201a26"], [1, "#30283a"]], halo: "#ffe4b0", inside: true, dry: true, hung: true, ledge: ["#6a4a36", "#7e5a42", "#d8c8a8"],
    build(s, pl, q, { L }) {
      const WALL = "#d4c4a6", MAR = "#8a3a34", Z = -7.6;
      s.box(WALL, L / 2, 8.0, Z, L, 16.0, 0.3);
      // high up (seen on a phone held upright): round windows on the night, the cornice under the roof
      for (let i = 0; i < 12; i++) { const m = i * 2.2 + 1.1; s.cyl("#1a2450", [m, 7.1, Z + 0.15], [m, 7.1, Z + 0.19], 0.4, 0.4, { seg: 14 }); s.add(new T.TorusGeometry(0.44, 0.06, 4, 14), "#e8dcc0", { p: [m, 7.1, Z + 0.21] }); s.box("#e8dcc0", m, 7.1, Z + 0.21, 0.8, 0.03, 0.02); }
      s.box("#e8dcc0", L / 2, 8.2, Z + 0.26, L, 0.36, 0.4); s.box(MAR, L / 2, 8.0, Z + 0.46, L, 0.05, 0.05);
      s.box(MAR, L / 2, 0.6, Z + 0.17, L, 1.2, 0.06); s.box(GOLD, L / 2, 1.22, Z + 0.2, L, 0.04, 0.04);
      s.box("#e8dcc0", L / 2, 5.9, Z + 0.24, L, 0.3, 0.34); s.box(GOLD, L / 2, 5.72, Z + 0.4, L, 0.04, 0.04);
      for (let i = 0; i < 12; i++) {
        const x = i * 2.2, m = x + 1.1;
        s.box(MAR, x, 3.0, Z + 0.22, 0.44, 4.8, 0.14); s.box(GOLD, x, 5.45, Z + 0.26, 0.56, 0.18, 0.18); s.box("#e8dcc0", x, 0.7, Z + 0.26, 0.56, 1.4, 0.2);
        if (i % 2 === 0) {
          // a tall window on the rain
          s.box("#1a2450", m, 3.2, Z + 0.17, 1.0, 2.6, 0.04); s.add(new T.CircleGeometry(0.5, 14, 0, PI), "#1a2450", { p: [m, 4.5, Z + 0.19] });
          s.add(new T.TorusGeometry(0.54, 0.06, 4, 14, PI), "#e8dcc0", { p: [m, 4.5, Z + 0.21] }); for (const d of [-0.54, 0.54]) s.box("#e8dcc0", m + d, 3.2, Z + 0.21, 0.1, 2.6, 0.08);
          s.box("#e8dcc0", m, 3.2, Z + 0.215, 0.04, 2.6, 0.03); for (const y of [2.5, 3.4, 4.2]) s.box("#e8dcc0", m, y, Z + 0.215, 1.0, 0.035, 0.03);
          s.box("#e8dcc0", m, 1.88, Z + 0.28, 1.2, 0.08, 0.22);
        } else {
          // a painted panel of the world long ago: an evening sky, a smoking volcano, ferns, a long neck far off
          s.box(GOLD, m, 3.3, Z + 0.16, 1.5, 2.5, 0.03);
          s.box("#e8a060", m, 3.9, Z + 0.18, 1.34, 1.2, 0.02); s.box("#c86a4a", m, 3.0, Z + 0.18, 1.34, 0.7, 0.02); s.box("#3a5a3a", m, 2.4, Z + 0.18, 1.34, 0.5, 0.02);
          gable(s, "#4a3038", m + 0.25, 2.65, Z + 0.2, 1.0, 1.0, 0.02); s.box("#ff7a3a", m + 0.25, 3.55, Z + 0.21, 0.12, 0.08, 0.01, { glow: true });
          for (let j = 0; j < 3; j++) s.add(new T.CircleGeometry(0.1 + j * 0.05, 8), "#8a7a80", { p: [m + 0.3 + j * 0.08, 3.8 + j * 0.2, Z + 0.215] });
          s.box("#2a3a2a", m - 0.35, 2.9, Z + 0.21, 0.32, 0.12, 0.01); s.box("#2a3a2a", m - 0.15, 3.05, Z + 0.21, 0.04, 0.32, 0.01, { r: [0, 0, -0.5] });
          for (let j = 0; j < 5; j++) s.add(new T.CircleGeometry(0.14, 6), ["#2a5a32", "#346a3c"][j % 2], { p: [m - 0.55 + j * 0.27, 2.32 + (j % 2) * 0.08, Z + 0.215] });
        }
        // a case of fossils along the wall: ammonites curled in it, a trilobite
        if (i !== 5 && i !== 6) {
          s.box("#5a4232", m, 0.55, Z + 0.55, 1.5, 1.1, 0.5); s.box("#2a2a3a", m, 0.75, Z + 0.81, 1.36, 0.5, 0.02);
          s.add(new T.TorusGeometry(0.11, 0.045, 4, 10), "#c8b088", { p: [m - 0.35, 0.75, Z + 0.84] }); s.add(new T.TorusGeometry(0.05, 0.022, 3, 8), "#c8b088", { p: [m - 0.35, 0.75, Z + 0.86] });
          orb(s, "#a89070", m + 0.3, 0.72, Z + 0.84, [0.16, 0.1, 0.02]); for (let j = -2; j <= 2; j++) s.box("#7a6450", m + 0.3 + j * 0.05, 0.72, Z + 0.86, 0.015, 0.16, 0.01);
        }
      }
      // the dinosaur, down the middle of the hall on its plinth
      diplodocus(s, 12.0, -6.4);
      // the meteorite in its case on a pedestal: a lump of iron, one face cut and polished to show its crossing lines
      const MX = 17.0, MZ = -6.0;
      s.box("#4a3628", MX, 0.45, MZ, 0.8, 0.9, 0.8); s.box(GOLD, MX, 0.91, MZ, 0.84, 0.04, 0.84);
      for (const [dx, dz] of [[-0.38, -0.38], [0.38, -0.38], [-0.38, 0.38], [0.38, 0.38]]) s.box(GOLD, MX + dx, 1.25, MZ + dz, 0.03, 0.66, 0.03);
      for (const dy of [0.93, 1.57]) for (const dz of [-0.38, 0.38]) s.box(GOLD, MX, dy, MZ + dz, 0.78, 0.03, 0.03);
      for (const dx of [-0.38, 0.38]) s.box(GOLD, MX + dx, 1.57, MZ, 0.03, 0.03, 0.78);
      rock(s, "#3c3840", MX, 1.16, MZ, [0.26, 0.2, 0.22]);
      s.box("#a8b0c4", MX + 0.02, 1.16, MZ + 0.2, 0.26, 0.2, 0.02); for (const t of [-0.6, 0, 0.6]) s.box("#e0e8f8", MX + 0.02, 1.16, MZ + 0.212, 0.24, 0.012, 0.01, { r: [0, 0, t] });
      s.box("#e8f4ff", MX - 0.2, 1.3, MZ + 0.39, 0.02, 0.36, 0.01, { r: [0, 0, 0.5] }); s.box("#e8f4ff", MX - 0.12, 1.36, MZ + 0.39, 0.01, 0.2, 0.01, { r: [0, 0, 0.5] });
      s.box("#fff0c8", MX, 0.7, MZ + 0.41, 0.36, 0.12, 0.01, { glow: true });
      // a rope on brass posts before the dinosaur
      for (let x = 7.2; x <= 15.2; x += 1.0) { s.cyl(GOLD, [x, 0, -5.45], [x, 0.6, -5.45], 0.03, 0.03, { seg: 5 }); orb(s, GOLD, x, 0.63, -5.45, 0.045); if (x < 15.1) s.tube(RED, [[x, 0.58, -5.45], [x + 0.5, 0.44, -5.45], [x + 1.0, 0.58, -5.45]], 0.02, { seg: 6 }); }
      for (let k = 0; k < 14; k++) pl.box("#c8b898", q() * L, 0.006, -2.4 + q() * 5, 0.3, 0.006, 0.3, { r: [0, PI / 4, 0] });
    },
    // the rain on the tall windows (every other bay, the glass from 1.9 to 5.0), and the winged one swinging a little on
    // its wires over the hall
    live(group) {
      const panes = []; for (let i = 0; i < 12; i += 2) panes.push([i * 2.2 + 1.1, 1.9, 5.0]);
      const rain = rainOnGlass(group, panes, -7.402);
      const m = new Solid();
      m.cyl(BONE, [-0.5, 0, 0], [0.4, 0.04, 0], 0.035, 0.02, { seg: 5 }); crown(m, BONE, 0.0, 0.0, 0, [0.12, 0.08, 0.08]);
      m.box(BONE, 0.55, 0.06, 0, 0.36, 0.06, 0.05, { r: [0, 0, 0.15] }); m.cone(BONE, [0.42, 0.1, 0], [0.38, 0.28, 0], 0.03, { seg: 4 });
      for (const d of [-1, 1]) { m.tube(BONE, [[0, 0, 0], [0.1, 0.12, d * 0.6], [0.2, 0.02, d * 1.2], [0.05, -0.04, d * 1.6]], 0.02, { seg: 8 }); for (let j = 1; j < 4; j++) m.cyl(BONE, [0.1 * j * 0.6, 0.04, d * 0.4 * j], [-0.25, -0.02, d * 0.3 * j], 0.01, 0.01, { seg: 3 }); }
      for (const d of [-1, 1]) m.cyl("#2c2a34", [0, 0, d * 0.5], [0, 3.0, d * 0.5], 0.006, 0.006, { seg: 3 });
      const g = toyGroup(m, "#c8c4d0"); g.position.set(7.6, 4.5, -5.8); g.rotation.y = -0.5; group.add(g);
      return (f, cx, LEN) => { rain(f, cx, LEN); g.position.x = nearTile(cx, LEN, 7.6); g.rotation.z = Math.sin(f.t * 0.5) * 0.06; g.rotation.y = -0.5 + Math.sin(f.t * 0.3) * 0.08; };
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the museum's cases: dark wood, glass fronts with fossils in them, a brass edge, a wood top
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.04, b - a, y - y0, zd - 0.08);
      const n = Math.max(1, Math.round((b - a) / 0.9)), w = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const x = a + (i + 0.5) * w, my = (y0 + y) / 2;
        s.box("#22242e", x, my, zf - 0.01, w - 0.12, (y - y0) * 0.6, 0.02);
        if (i % 2) s.add(new T.TorusGeometry(0.08, 0.03, 3, 8), "#c8b088", { p: [x, my, zf + 0.01] }); else { s.box(BONE, x, my, zf + 0.01, w * 0.5, 0.04, 0.01); for (const d of [-1, 1]) orb(s, BONE, x + d * w * 0.25, my, zf + 0.01, [0.045, 0.06, 0.01]); }
      }
      s.box(GOLD, (a + b) / 2, y - 0.08, zf + 0.0, b - a + 0.04, 0.03, 0.03);
      slab(a - 0.05, b + 0.05, y, C[1], 0.08);
    },
  },
};

export const GROUND10 = {
  votive: (x, N, q) => flags(x, N, q, "#565868", ["#787a8c", "#707286", "#808296", "#6a6c80"], 6, 5),
  university: (x, N, q) => flags(x, N, q, "#5e584e", ["#8e887a", "#867f72", "#968f80", "#7e786a"], 8, 6),
  cityhall: (x, N, q) => { x.fillStyle = "#4a4856"; x.fillRect(0, 0, N, N); const R = 14, h = N / R; for (let r = 0; r < R; r++) for (let i = -1; i < 16; i++) { const px = i * (N / 14) + (r % 2) * (N / 28); x.fillStyle = mix("#6e6a78", "#5a5664", q()); x.beginPath(); x.roundRect(px + 2, r * h + 2, N / 14 - 4, h - 4, 6); x.fill(); } },
  burgtheater: (x, N, q) => { const n = 8, w = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? "#e8dcc4" : "#9a5a4a"; x.fillRect(i * w, j * w, w, w); } x.strokeStyle = "rgba(200,160,70,.6)"; x.lineWidth = 3; for (let i = 0; i <= n; i++) { x.beginPath(); x.moveTo(i * w, 0); x.lineTo(i * w, N); x.stroke(); x.beginPath(); x.moveTo(0, i * w); x.lineTo(N, i * w); x.stroke(); } },
  parliament: (x, N, q) => flags(x, N, q, "#7a7880", ["#a8a6ac", "#a0a0a8", "#b0aeb4", "#9a98a2"], 6, 4),
  heroes: (x, N, q) => { flags(x, N, q, "#7a7670", ["#a8a49c", "#a09c94", "#b2aea6", "#9a968e"], 4, 3); },
  mariatheresa: (x, N, q) => gravel(x, N, q, "#8a847a", ["rgba(210,204,190,.3)", "rgba(60,58,56,.3)", "rgba(160,154,140,.3)"]),
  dinosaurs: (x, N, q) => { x.fillStyle = "#c8bca4"; x.fillRect(0, 0, N, N); for (let i = 0; i < 900; i++) { x.fillStyle = ["rgba(120,100,80,.3)", "rgba(255,250,240,.3)", "rgba(150,60,50,.2)"][i % 3]; x.fillRect(q() * N, q() * N, 3, 3); } x.fillStyle = "#8a4a3a"; x.fillRect(0, N * 0.46, N, 10); x.fillStyle = "#d8a840"; x.fillRect(0, N * 0.46 + 12, N, 3); },
};
