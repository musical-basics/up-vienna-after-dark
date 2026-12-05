// LAMPLIT TOYS, map 6, Schonbrunn and the composers, levels 84 to 90: the ruin built
// new to look old, the Neptune fountain, the golden coaches, the orangery, the court
// theatre, the mirror room, and the graves of Beethoven, Schubert and Brahms. As in
// toys-places8.js, each stands on the ledges of the place its level was played in
// before. Merged into toys-places.js.
import { T, Solid, weld } from "./toys-kit.js";
import { mix, PI, TAU, hash } from "./kit.js";
import { GOLD, LIT, OFF, YELLOW, crown, orb, rock, sided, parkTree, clipped, urn, figure, balustrade, nearTile, put, gravel } from "./toys-places8.js";

const WHITE = "#f2ede4", RED = "#9a2234";
// a column with its base and capital
const column = (s, x, y0, y1, z, r, col = WHITE, cap = col) => {
  s.cyl(col, [x, y0 + 0.12, z], [x, y1 - 0.12, z], r, r * 0.88, { seg: 10 });
  s.box(cap, x, y0 + 0.06, z, r * 2.6, 0.12, r * 2.6); s.box(cap, x, y1 - 0.06, z, r * 2.8, 0.12, r * 2.8);
};
// a coach's wheel, spokes and all, standing on edge (axis along z)
const wheel = (s, x, y, z, r, col = RED, hub = GOLD) => {
  s.add(new T.TorusGeometry(r, r * 0.09, 5, 16), col, { p: [x, y, z] });
  for (let i = 0; i < 6; i++) s.box(col, x, y, z, r * 1.9, r * 0.08, r * 0.08, { r: [0, 0, (i / 6) * PI] });
  s.cyl(hub, [x, y, z - 0.06], [x, y, z + 0.06], r * 0.2, r * 0.2, { seg: 8 });
};
// a crystal chandelier of glass drops round a lit middle
const chandelier = (s, x, y, z, k = 1) => {
  s.cyl("#c8b070", [x, y + 0.5 * k, z], [x, y + 3 * k, z], 0.015, 0.015, { seg: 4 });
  s.add(new T.TorusGeometry(0.42 * k, 0.03 * k, 4, 12), GOLD, { p: [x, y, z], r: [PI / 2, 0, 0] });
  orb(s, "#fff2c8", x, y + 0.1 * k, z, 0.16 * k, { glow: true });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.cone("#e8f4ff", [x + Math.cos(a) * 0.42 * k, y - 0.02, z + Math.sin(a) * 0.42 * k], [x + Math.cos(a) * 0.42 * k, y - 0.3 * k, z + Math.sin(a) * 0.42 * k], 0.04 * k, { seg: 4, glow: true }); s.cyl("#fff6d8", [x + Math.cos(a) * 0.34 * k, y, z + Math.sin(a) * 0.34 * k], [x + Math.cos(a) * 0.34 * k, y + 0.14 * k, z + Math.sin(a) * 0.34 * k], 0.025 * k, 0.025 * k, { seg: 4, glow: true }); }
  s.cone("#e8f4ff", [x, y - 0.1, z], [x, y - 0.6 * k, z], 0.12 * k, { seg: 6, glow: true });
};
// a rope on brass posts, before what may not be touched
const rope = (s, x0, x1, z, col = RED) => {
  const n = Math.max(1, Math.round((x1 - x0) / 1.1));
  for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; s.cyl(GOLD, [x, 0, z], [x, 0.62, z], 0.035, 0.035, { seg: 6 }); orb(s, GOLD, x, 0.66, z, 0.05); if (i < n) { const x2 = x0 + ((x1 - x0) * (i + 1)) / n; s.tube(col, [[x, 0.6, z], [(x + x2) / 2, 0.44, z], [x2, 0.6, z]], 0.022, { seg: 6 }); } }
};

// what a hall keeps outside (dry: toys-weather.js keptOutside) it shows through its windows, three tiles of them kept
// beside the camera as the town's tiles are. panes: [x, y0, y1] of each window in a tile, z: just before the glass.
// Only on a night of that weather: a hall played on two nights (the organ loft: fireworks on 25, fog on 47) shows the
// fireworks on the one, nothing at its windows on the other. (Also the halls of map 3 and of 25, 91 and 96.)
export const tiles3 = (cx, LEN) => Math.floor(cx / LEN) * LEN - LEN;
export const FIRE = ["#ff6f81", "#ffd24a", "#7be3ff", "#a4dd55", "#c98bff", "#ff9a3c"].map((c) => new T.Color(c));
// when the burst in pane i opens, and how far it has gone (k: 0 to 1), and its colour: the same for whatever draws it
export const burstOf = (i, t) => { const per = 2.4 + hash(i + 3) * 2.2, at = t / per + hash(i + 11), cyc = Math.floor(at), u = at - cyc, on = u < 0.55; return { cyc, on, k: on ? u / 0.55 : 1, col: FIRE[(i + cyc) % FIRE.length] }; };
export function burstsBehind(group, panes, z, from = 0) {
  // fireworks outside: in one pane and then another a burst opens and fades, never in the room
  const b = new Solid(); orb(b, "#ffffff", 0, 0, 0, 0.07, { glow: true });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; orb(b, "#ffffff", Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0, 0.045, { glow: true }); }
  const n = panes.length, m = new T.InstancedMesh(weld(b.glow), new T.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false, blending: T.AdditiveBlending }), n * 3);
  m.frustumCulled = false; group.add(m);
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), C = new T.Color();
  return (f, cx, LEN) => {
    if (!(m.visible = f.weather === "fireworks")) return;
    const x0 = tiles3(cx, LEN);
    panes.forEach(([px, y0, y1], j) => {
      const i = j + from, { cyc, on, k, col } = burstOf(i, f.t);
      const x = px + (hash(i * 13 + cyc) - 0.5) * 0.3, y = y0 + 0.45 + hash(i * 31 + cyc) * (y1 - y0 - 0.9), sz = on ? 0.4 + k * 0.85 : 0;
      C.copy(col).multiplyScalar((1 - k) * 1.2);
      for (let c = 0; c < 3; c++) { M.compose(P.set(x0 + c * LEN + x, y, z), Q, S.set(sz, sz, sz)); m.setMatrixAt(j * 3 + c, M); m.setColorAt(j * 3 + c, C); }
    });
    m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };
}
export function rainOnGlass(group, panes, z, per = 5) {
  // rain outside: drops running down the panes, on the glass and not in the room
  const d = new Solid(); d.box("#ffffff", 0, 0, 0, 0.014, 0.16, 0.004, { glow: true }); d.box("#ffffff", 0, -0.09, 0, 0.026, 0.026, 0.004, { glow: true });
  const n = panes.length * per, m = new T.InstancedMesh(weld(d.glow), new T.MeshBasicMaterial({ color: "#a8c4f0", toneMapped: false, transparent: true, opacity: 0.75, depthWrite: false }), n * 3);
  m.frustumCulled = false; group.add(m);
  const M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(1, 1, 1);
  return (f, cx, LEN) => {
    if (!(m.visible = f.weather === "rain")) return;
    const x0 = tiles3(cx, LEN);
    panes.forEach(([px, y0, y1], i) => {
      for (let j = 0; j < per; j++) {
        const id = i * per + j, H = y1 - y0 - 0.2, v = 0.45 + hash(id + 5) * 0.8, y = y1 - 0.1 - ((f.t * v + hash(id + 9) * H) % H), x = px + (hash(id * 7 + 1) - 0.5) * 0.62;
        for (let c = 0; c < 3; c++) { M.compose(P.set(x0 + c * LEN + x, y, z), Q, S); m.setMatrixAt(id * 3 + c, M); }
      }
    });
    m.instanceMatrix.needsUpdate = true;
  };
}

export const PLACES9 = {
  /* ------------------------------------------------------- 84: the make-believe ruin */
  // a Roman ruin built new for the palace park to look two thousand years old: a broken arch, columns to nowhere, a pool
  ruin: {
    fog: "#24304e", ground: "#8c8c94", sky: [[0, "#060c22"], [0.45, "#14204a"], [0.8, "#2e3c6a"], [1, "#5a6488"]], halo: "#ffdca0", ledge: ["#7e7468", "#948a7c", "#c8bea8"], bare: true, city: false, near: "#2a3a3a",
    build(s, pl, q, { L, under }) {
      const ST = ["#b4aa98", "#a49a88", "#c4baa6"], IVY = ["#2a5a3a", "#346a42", "#24503a"];
      // the woods of the park behind it
      for (let x = 0.4; x < L; x += 1.9 + q()) parkTree(s, q, x, -13 - q() * 2.5, 4.6 + q() * 1.6, "#24503e");
      // the arch: two piers with half columns, the arch between them, the attic over it broken off on one side
      const X = 11.0, Z = -8.0;
      put(s, (g) => {
        for (const d of [-1, 1]) {
          g.box(ST[0], d * 1.7, 2.0, 0, 1.0, 4.0, 1.2);
          for (const e of [-0.42, 0.42]) column(g, d * 1.7 + e, 0, 3.7, 0.66, 0.14, ST[2], ST[1]);
          g.box(ST[1], d * 1.7, 3.0, 0.7, 0.8, 0.5, 0.06);
          figure(g, d * 1.7, 0.0, 1.0, 0.75, "#d4ccbc");
        }
        g.add(new T.TorusGeometry(1.2, 0.22, 6, 14, PI), ST[2], { p: [0, 2.8, 0.1] });
        g.box(ST[0], 0, 4.3, 0, 4.4, 0.6, 1.3);
        g.box(ST[2], 0, 4.66, 0.02, 4.6, 0.14, 1.4);
        g.box(ST[0], -0.9, 5.1, 0, 2.6, 0.8, 1.2); g.box("#8c8270", -0.9, 5.1, 0.62, 1.8, 0.4, 0.04);
        for (let i = 0; i < 4; i++) g.box(ST[1], 0.6 + i * 0.36, 4.75 + (3 - i) * 0.1, 0, 0.34, 0.12 + (3 - i) * 0.18, 1.0, { r: [0, 0, -0.1 * i] });
        // the colonnades either side, columns standing at every height, a piece of the beam still on two of them
        for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const x = d * (2.9 + i * 1.0), h = [3.3, 2.4, 3.0, 1.2][(i + (d > 0 ? 1 : 0)) % 4]; column(g, x, 0, h, -0.2, 0.15, ST[(i + 1) % 3], ST[1]); }
        g.box(ST[0], -3.4, 3.4, -0.2, 1.4, 0.3, 0.5); g.box(ST[0], 4.4, 3.1, -0.2, 1.3, 0.28, 0.5, { r: [0, 0, 0.06] });
        // ivy over all of it
        for (let k = 0; k < 40; k++) { const x = (q() - 0.5) * 8.4, y = 0.3 + q() * 4.6; if (Math.abs(x) < 1.0 && y < 2.8) continue; crown(g, IVY[k % 3], x, y, 0.66 + q() * 0.1, [0.16 + q() * 0.1, 0.18 + q() * 0.14, 0.08]); }
      }, X, 0, Z);
      // the pool before it, a river god lying on its rim, fallen drums of columns in the grass
      s.box("#7e7668", X, 0.14, Z + 2.2, 7.0, 0.28, 1.8); s.box("#2f4a7a", X, 0.29, Z + 2.2, 6.7, 0.02, 1.5);
      const RG = "#d4ccbc";
      s.add(new T.CapsuleGeometry(0.28, 1.2, 4, 10), RG, { p: [X - 2.2, 0.52, Z + 1.55], r: [0, 0, PI / 2 + 0.25] });
      orb(s, RG, X - 1.45, 0.82, Z + 1.55, 0.2); crown(s, RG, X - 1.38, 0.66, Z + 1.62, [0.16, 0.14, 0.1]);
      s.lathe("#8c8270", [[0.001, 0], [0.16, 0], [0.22, 0.28], [0.12, 0.34], [0.001, 0.32]], { p: [X - 3.0, 0.28, Z + 1.55], seg: 10 });
      for (const [x, z, t] of [[X + 3.2, -5.9, 0.3], [X + 4.1, -6.2, -0.5], [X - 4.6, -6.0, 0.1], [2.0, -6.4, 1.2]]) if (!under(x, -0.6)) s.cyl(ST[q() < 0.5 ? 0 : 2], [x - Math.cos(t) * 0.35, 0.22, z - Math.sin(t) * 0.35], [x + Math.cos(t) * 0.35, 0.22, z + Math.sin(t) * 0.35], 0.22, 0.22, { seg: 10 });
      // a sphinx or two guarding the steps further on
      for (const x of [22.6, 24.6]) { s.box(ST[1], x, 0.3, -6.2, 0.8, 0.6, 0.5); s.add(new T.CapsuleGeometry(0.16, 0.5, 3, 8), RG, { p: [x, 0.78, -6.2], r: [0, 0, PI / 2] }); orb(s, RG, x - 0.38, 0.98, -6.2, 0.14); }
      for (let k = 0; k < 18; k++) pl.box("#5a6a8a", q() * L, 0.006, -2.4 + q() * 5, 0.5 + q() * 0.5, 0.006, 0.2);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // walls broken off at every height, ivy on them
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.05, b - a, y - y0, zd - 0.1);
      for (let yy = y0 + 0.12; yy < y - 0.1; yy += 0.24) for (let x = a + 0.14 + (Math.round(yy * 8) % 2) * 0.16; x < b - 0.12; x += 0.38) if (q() < 0.7) s.box(q() < 0.5 ? C[1] : mix(C[0], "#1a1a2e", 0.25), x, yy, zf - 0.02, 0.32, 0.18, 0.04);
      slab(a - 0.05, b + 0.05, y, C[2], 0.1);
      for (let x = a + 0.1; x < b; x += 0.34) if (q() < 0.5) s.box(C[1], x, y + 0.06 + q() * 0.1, zb + 0.12, 0.3, 0.12 + q() * 0.2, 0.2);
      for (let x = a + 0.2; x < b; x += 0.3 + q() * 0.4) crown(s, ["#2a5a3a", "#346a42"][Math.floor(q() * 2)], x, y0 + q() * (y - y0), zf + 0.02, [0.12, 0.16, 0.05]);
    },
  },

  /* ------------------------------------------------------- 85: the Neptune fountain */
  // the sea god in his shell, sea horses rearing at his feet, a long basin at the foot of the hill, the Gloriette above
  neptune: {
    fog: "#2a3a5e", ground: "#a6a69e", sky: [[0, "#081030"], [0.45, "#18285e"], [0.8, "#3a5090"], [1, "#7084b4"]], halo: "#ffe2a8", ledge: ["#a49e94", "#bab4a8", "#e6e0d2"], bare: true, city: false, near: "#2a4440",
    build(s, pl, q, { L, under }) {
      const ST = "#ddd6c6", ST2 = "#c8c0ae";
      // the hill behind, with its zigzag paths, and the Gloriette along its top, lit
      s.ball("#24503e", L / 2, -1.0, -22, [L * 0.75, 4.4, 5]);
      for (let k = 0; k < 5; k++) s.box("#3a6a50", L / 2 + (k % 2 ? 1 : -1) * 2.2, 0.7 + k * 0.7, -18.4 + k * 0.1, 7.0, 0.1, 0.4, { r: [0, 0, (k % 2 ? 0.12 : -0.12)] });
      put(s, (g) => {
        g.box("#e8e0cc", 0, 0, 0, 7.0, 0.3, 1.0);
        for (let i = 0; i <= 10; i++) g.box("#f0e8d4", -3.4 + i * 0.68, 0.6, 0.3, 0.14, 1.0, 0.14);
        g.box("#e8e0cc", 0, 1.2, 0, 7.2, 0.24, 1.0); g.box("#e8e0cc", 0, 1.6, 0, 2.0, 0.6, 1.0);
        for (let i = 0; i < 10; i++) g.box(LIT[i % 3], -3.06 + i * 0.68, 0.6, 0.42, 0.36, 0.7, 0.04, { glow: true });
      }, L / 2, 3.4, -22.2, 0.8);
      // the basin: a long stone rim, water in it
      const X = 10.4, Z = -8.6;
      s.box(ST2, X, 0.26, Z + 1.6, 9.0, 0.52, 0.3); for (const d of [-1, 1]) s.box(ST2, X + d * 4.4, 0.26, Z, 0.3, 0.52, 3.4);
      s.box("#3a5a9a", X, 0.34, Z, 8.6, 0.04, 3.0);
      for (let k = 0; k < 12; k++) s.box(["#8fb8f0", "#bfe3ff"][k % 2], X - 4 + q() * 8, 0.37, Z - 1.3 + q() * 2.6, 0.5 + q() * 0.6, 0.01, 0.05, { glow: true });
      // the rocks in the middle, and on them the god in his shell
      for (let i = 0; i < 9; i++) rock(s, ["#8a8a96", "#9a9aa6", "#7a7a88"][i % 3], X - 2 + i * 0.5, 0.5 + Math.sin((i / 8) * PI) * 0.7, Z - 0.6 - q() * 0.4, [0.6, 0.5 + q() * 0.3, 0.6]);
      put(s, (g) => {
        // the shell he rides in
        g.lathe(ST2, [[0.001, 0], [0.7, 0.02], [0.9, 0.3], [0.8, 0.5], [0.001, 0.36]], { p: [0, 0, 0], seg: 12 });
        for (let i = 0; i < 7; i++) g.box(ST, Math.cos((i / 6) * PI) * 0.75, 0.45, -Math.sin((i / 6) * PI) * 0.5 - 0.1, 0.12, 0.5, 0.06, { r: [0, (i / 6) * PI - PI / 2, 0] });
        // the god: legs, a broad chest, a beard, a crown, an arm raised with the trident
        for (const d of [-0.16, 0.16]) g.cyl(ST, [d, 0.3, 0.1], [d * 0.8, 1.2, 0], 0.11, 0.13, { seg: 8 });
        g.lathe(ST, [[0.001, 0], [0.26, 0], [0.34, 0.4], [0.3, 0.66], [0.14, 0.74], [0.001, 0.76]], { p: [0, 1.15, 0], seg: 10 });
        orb(g, ST, 0, 2.06, 0, 0.17); crown(g, ST2, 0, 1.92, 0.1, [0.16, 0.18, 0.12]);
        g.cyl(GOLD, [0, 2.22, 0], [0, 2.34, 0], 0.16, 0.14, { seg: 8 });
        for (let i = 0; i < 5; i++) g.cone(GOLD, [-0.12 + i * 0.06, 2.32, 0], [-0.12 + i * 0.06, 2.44, 0], 0.025, { seg: 4 });
        g.cyl(ST, [0.3, 1.8, 0], [0.55, 2.4, 0.05], 0.07, 0.06, { seg: 6 });
        g.cyl(GOLD, [0.6, 0.9, 0.06], [0.52, 3.2, 0.04], 0.03, 0.03, { seg: 5 });
        for (const d of [-0.1, 0, 0.1]) g.cone(GOLD, [0.52 + d, 3.2, 0.04], [0.52 + d * 1.2, 3.48, 0.04], 0.03, { seg: 4 });
        g.cyl(ST, [-0.3, 1.8, 0], [-0.5, 1.4, 0.1], 0.07, 0.06, { seg: 6 });
        // a nymph kneeling at his side
        g.add(new T.CapsuleGeometry(0.16, 0.36, 3, 8), ST, { p: [-0.7, 0.62, 0.2], r: [0, 0, 0.3] }); orb(g, ST, -0.78, 1.02, 0.22, 0.12);
      }, X, 1.15, Z - 0.6, 1.05);
      // two sea horses rearing, fish tails curled behind them, a triton holding each
      for (const d of [-1, 1]) put(s, (g) => {
        g.add(new T.CapsuleGeometry(0.22, 0.5, 3, 8), ST, { p: [0, 0.6, 0], r: [0, 0, 0.9] });
        g.cyl(ST, [0.26, 0.9, 0], [0.42, 1.3, 0], 0.13, 0.1, { seg: 8 });
        g.add(new T.CapsuleGeometry(0.1, 0.24, 3, 8), ST, { p: [0.55, 1.34, 0], r: [0, 0, PI / 2 + 0.4] });
        for (const e of [-0.08, 0.08]) { g.cyl(ST, [0.3, 0.72, e], [0.56, 0.62, e], 0.04, 0.04, { seg: 5 }); g.cyl(ST, [0.56, 0.62, e], [0.62, 0.42, e], 0.035, 0.035, { seg: 5 }); }
        g.tube(ST, [[-0.2, 0.42, 0], [-0.5, 0.24, 0], [-0.7, 0.4, 0], [-0.62, 0.66, 0.05], [-0.44, 0.62, 0.08]], 0.08, { seg: 12 });
        for (let i = 0; i < 4; i++) g.box(ST2, 0.38 - i * 0.03, 1.12 + i * 0.08, -0.12, 0.1, 0.06, 0.04);
        g.add(new T.CapsuleGeometry(0.12, 0.34, 3, 8), ST2, { p: [-0.3, 0.9, 0.3], r: [0, 0, -0.3] }); orb(g, ST2, -0.22, 1.26, 0.3, 0.1);
      }, X + d * 2.3, 0.36, Z + 0.4, 1.2, d > 0 ? 0 : PI);
      // jets of water, lit by the lamps
      for (let i = 0; i < 7; i++) { const x = X - 3.6 + i * 1.2; if (Math.abs(x - X) < 0.5) continue; s.cone("#bfe3ff", [x, 0.34, Z + 1.0], [x, 1.0 + (i % 2) * 0.4, Z + 1.0], 0.05, { seg: 5, glow: true }); }
      // clipped walls of the parterre either side, urns on them
      for (const [x0, x1] of [[0, 5.0], [15.8, L]]) clipped(s, q, x0, x1, -9.6, 2.4, 0.9, ["#1f4a3a", "#2a5a44", "#336a4a"]);
      for (const x of [1.4, 3.6, 17.2, 20.4, 24.0]) urn(s, x, 2.4, -9.6, 1.3, "#e4ded0");
      for (let k = 0; k < 24; k++) pl.box("#8a8a84", q() * L, 0.006, -2.4 + q() * 5, 0.1, 0.006, 0.08);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the basin's terraces: stone, balusters along the front
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.08, b - a, y - y0, zd - 0.16);
      for (let x = a + 0.1; x < b - 0.05; x += 0.16) s.cyl(C[1], [x, y0 + 0.08, zf - 0.08], [x, y - 0.12, zf - 0.08], 0.04, 0.055, { seg: 6 });
      s.box(C[1], (a + b) / 2, y0 + 0.04, zf - 0.08, b - a, 0.08, 0.16);
      slab(a - 0.05, b + 0.05, y, C[2], 0.12);
    },
    live(group) {
      // the water in the basin glints, the jets rise and fall
      const m = new Solid();
      for (let i = 0; i < 7; i++) { if (i === 3) continue; orb(m, "#e8f6ff", -3.6 + i * 1.2, 0, 0, 0.07, { glow: true }); }
      const g = new T.Group(); g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      g.position.set(10.4, 1.2, -7.6); group.add(g);
      return (f, cx, LEN) => { g.position.x = nearTile(cx, LEN, 10.4); g.position.y = 1.1 + Math.sin(f.t * 3) * 0.18; };
    },
  },

  /* ------------------------------------------------------------ 86: the golden coaches */
  // the hall of the emperor's coaches: the great one all gold with a crown on its roof, and a tiny one for a prince
  coaches: {
    fog: "#2a2030", ground: "#a49a90", sky: [[0, "#160e1a"], [0.5, "#24182a"], [1, "#342438"]], halo: "#ffe0a0", inside: true, dry: true, hung: true, ledge: ["#c8bca8", "#ddd2be", "#e8c060"],
    build(s, pl, q, { L, under }) {
      // the hall: a long wall of arches, pilasters, windows on the fireworks outside
      s.box("#4a3a44", L / 2, 3.6, -7.6, L, 7.2, 0.3);
      for (let x = 1.1; x < L; x += 2.2) {
        s.box("#e8dccc", x, 2.8, -7.4, 0.36, 5.6, 0.16); s.box(GOLD, x, 5.5, -7.32, 0.44, 0.14, 0.12);
        const wx = x + 1.1; if (wx > L - 0.5) continue;
        s.box("#2a2a5a", wx, 3.6, -7.44, 1.0, 2.4, 0.04); s.add(new T.CircleGeometry(0.5, 12, 0, PI), "#2a2a5a", { p: [wx, 4.8, -7.43] });
        s.box("#e8dccc", wx, 3.6, -7.4, 0.06, 2.4, 0.05); s.box("#e8dccc", wx, 3.8, -7.4, 1.0, 0.06, 0.05);
        s.add(new T.TorusGeometry(0.54, 0.06, 4, 12, PI), "#e8dccc", { p: [wx, 4.8, -7.4] });
      }
      s.box("#e8dccc", L / 2, 6.0, -7.3, L, 0.4, 0.4); s.box(GOLD, L / 2, 5.78, -7.1, L, 0.06, 0.06);
      // a red carpet along the back, ropes on brass posts before the coaches
      s.box("#7a1a2a", L / 2, 0.01, -6.0, L, 0.02, 1.6);
      // the emperor's coach: a gold body slung between gold springs, painted panels, a crown on the roof, red and gold wheels
      put(s, (g) => {
        g.box(GOLD, 0, 1.35, 0, 1.9, 1.1, 1.1); g.box("#ffd860", 0, 1.95, 0, 2.0, 0.12, 1.2);
        for (const e of [-0.5, 0.5]) { g.box("#c86a5a", e, 1.35, 0.56, 0.62, 0.66, 0.02); g.box("#ffe0a0", e, 1.42, 0.58, 0.4, 0.4, 0.02, { glow: true }); }
        g.lathe(GOLD, [[0.001, 0], [0.5, 0], [0.42, 0.24], [0.2, 0.4], [0.001, 0.44]], { p: [0, 2.0, 0], seg: 8 });
        g.cyl(GOLD, [0, 2.44, 0], [0, 2.62, 0], 0.16, 0.2, { seg: 8 }); for (const t of [0, PI / 2]) g.add(new T.TorusGeometry(0.17, 0.025, 4, 10, PI), GOLD, { p: [0, 2.62, 0], r: [0, t, 0] }); orb(g, GOLD, 0, 2.84, 0, 0.06);
        for (const e of [-0.9, 0.9]) for (const z of [-0.45, 0.45]) orb(g, GOLD, e, 2.02, z, 0.08);
        g.box("#8a1a2a", -1.3, 1.25, 0, 0.5, 0.12, 0.8); g.box("#8a1a2a", -1.15, 1.45, 0, 0.18, 0.3, 0.8);
        g.tube(GOLD, [[-1.0, 0.55, 0.5], [-0.9, 0.9, 0.5], [-0.6, 0.82, 0.5]], 0.04, { seg: 6 }); g.tube(GOLD, [[1.0, 0.55, 0.5], [0.9, 0.9, 0.5], [0.6, 0.82, 0.5]], 0.04, { seg: 6 });
        g.box(GOLD, 0, 0.55, 0.5, 2.2, 0.06, 0.06); g.box(GOLD, 0, 0.55, -0.5, 2.2, 0.06, 0.06);
        for (const [x, r] of [[-1.0, 0.42], [1.0, 0.56]]) for (const z of [-0.62, 0.62]) wheel(g, x, r, z, r);
        g.box(GOLD, 1.75, 0.5, 0, 1.0, 0.05, 0.05);
      }, 2.5, 0, -6.2, 1.0);
      rope(s, 0.6, 4.4, -4.9);
      // the prince's coach, small enough for a pony, and his sedan chair further on
      put(s, (g) => {
        g.box("#1f4a8a", 0, 0.72, 0, 0.8, 0.5, 0.5); g.box(GOLD, 0, 1.0, 0, 0.86, 0.06, 0.56); orb(g, GOLD, 0, 1.08, 0, 0.08);
        g.box("#ffe0a0", 0, 0.76, 0.26, 0.3, 0.24, 0.02, { glow: true });
        for (const [x, r] of [[-0.36, 0.22], [0.36, 0.3]]) for (const z of [-0.32, 0.32]) wheel(g, x, r, z, r, "#c8415a");
        g.box(GOLD, 0.75, 0.3, 0, 0.6, 0.04, 0.04);
      }, 10.1, 0, -5.8, 1.0);
      rope(s, 9.4, 10.9, -5.0);
      put(s, (g) => {
        g.box("#6a1a3a", 0, 0.9, 0, 0.7, 1.2, 0.7); g.lathe(GOLD, [[0.42, 0], [0.3, 0.24], [0.001, 0.32]], { p: [0, 1.5, 0], seg: 4, r: [0, PI / 4, 0] });
        g.box("#ffe0a0", 0, 1.0, 0.36, 0.34, 0.42, 0.02, { glow: true });
        for (const e of [-0.24, 0.24]) g.box("#4a2a1a", 0, 0.8, e, 2.2, 0.06, 0.06);
      }, 16.2, 0, -5.9, 1.0);
      for (let k = 0; k < 16; k++) pl.box("#c8a050", q() * L, 0.006, -2.4 + q() * 5, 0.24, 0.006, 0.24, { r: [0, PI / 4, 0] });
    },
    // the fireworks outside, through the hall's windows (its panes: build, every 2.2 from 2.2)
    live(group) { const panes = []; for (let wx = 2.2; wx <= 26.4 - 0.5; wx += 2.2) panes.push([wx, 2.4, 5.2]); return burstsBehind(group, panes, -7.41); },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // galleries along the hall: white piers, gilt rails, red velvet
      for (let x = a + 0.12; x <= b; x += (b - a - 0.24) / Math.max(2, Math.round((b - a) / 1.2))) s.box(C[0], x, (y0 + y) / 2, zf - 0.12, 0.2, y - y0, 0.2);
      s.box("#5a1a2a", (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.1);
      s.box(C[1], (a + b) / 2, y - 0.1, (zf + zb) / 2, b - a + 0.04, 0.2, zd + 0.04);
      slab(a - 0.05, b + 0.05, y, "#8a1a2a", 0.04);
      s.box(C[2], (a + b) / 2, y - 0.2, zf + 0.04, b - a + 0.06, 0.05, 0.05);
    },
  },

  /* ---------------------------------------------------------------- 87: the orangery */
  // the palace's long glasshouse: lemon and orange trees in tubs, wintering behind tall windows lit against the snow
  orangery: {
    fog: "#2c3a6e", ground: "#bcc2d4", sky: [[0, "#080e2e"], [0.45, "#18265c"], [0.8, "#3a4e92"], [1, "#7486ba"]], halo: "#ffd890", ledge: ["#c8b890", "#dccca4", "#f0e6cc"], bare: true, city: false, near: "#3a4a60",
    build(s, pl, q, { L, under }) {
      // the orangery: a long low front in Schonbrunn yellow, tall arched windows, warm light inside, the trees in it
      const Z = -8.6, H = 3.8;
      s.box("#ffcf86", L / 2, H / 2, Z - 1.1, L, H, 0.1, { glow: true });
      s.box("#d8b450", L / 2, H + 0.4, Z - 0.5, L, 0.8, 1.4);
      s.box("#f0e6c8", L / 2, H + 0.05, Z + 0.24, L, 0.14, 0.2); s.box("#f0e6c8", L / 2, H + 0.84, Z - 0.5, L + 0.1, 0.1, 1.5);
      s.box("#9a8a70", L / 2, 0.12, Z, L, 0.24, 0.5);
      for (let x = 0.0; x <= L; x += 1.32) {
        s.box(YELLOW, x, H / 2, Z, 0.36, H, 0.4); s.box("#f0e6c8", x, H - 0.3, Z + 0.21, 0.42, 0.12, 0.06);
        const wx = x + 0.66; if (wx > L) continue;
        s.add(new T.TorusGeometry(0.48, 0.05, 4, 12, PI), "#f0e6c8", { p: [wx, H - 0.72, Z + 0.1] });
        s.box("#f0e6c8", wx, 1.6, Z + 0.1, 0.04, 3.0, 0.04); for (const y of [0.9, 1.7, 2.5]) s.box("#f0e6c8", wx, y, Z + 0.1, 0.96, 0.03, 0.04);
        // a tub inside, its lemon tree, the fruit lit by the warm room behind
        const tx = wx;
        s.box("#e8e2d4", tx, 0.5, Z - 0.6, 0.5, 0.5, 0.5); for (const d of [-0.24, 0.24]) s.box("#2f5e4e", tx + d, 0.5, Z - 0.34, 0.04, 0.52, 0.04);
        s.cyl("#5a3a2a", [tx, 0.75, Z - 0.6], [tx, 1.5, Z - 0.6], 0.05, 0.04, { seg: 5 });
        crown(s, ["#2a5a3a", "#346a42"][Math.round(x) % 2], tx, 1.95, Z - 0.6, [0.48, 0.5, 0.4]);
        for (let k = 0; k < 5; k++) orb(s, k % 3 ? "#ffd84a" : "#ff9a3a", tx - 0.3 + q() * 0.6, 1.7 + q() * 0.6, Z - 0.28, 0.06);
      }
      // the roof's balustrade with urns, snow along it
      balustrade(s, 0, L, H + 0.9, Z - 0.1, "#f0e6c8", 0.3, 0.3);
      for (let x = 2.0; x < L; x += 4.0) urn(s, x, H + 1.3, Z - 0.1, 1.2, "#f0e6c8");
      s.box("#f4f8ff", L / 2, H + 0.92, Z - 0.6, L, 0.05, 1.2);
      // a gardener's wheelbarrow and a tub waiting to go in, wrapped in sacking
      const BX = 4.4;
      s.box("#8a5a3a", BX, 0.45, -5.8, 0.8, 0.3, 0.5); s.cyl("#5a3a2a", [BX - 0.5, 0.22, -5.8], [BX - 0.5, 0.22, -5.76], 0.2, 0.2, { seg: 10 }); for (const d of [-0.2, 0.2]) s.cyl("#5a3a2a", [BX + 0.3, 0.42, -5.8 + d], [BX + 0.9, 0.5, -5.8 + d], 0.025, 0.025, { seg: 4 });
      s.box("#e8e2d4", 2.6, 0.32, -5.8, 0.6, 0.64, 0.6); crown(s, "#c8b48a", 2.6, 1.1, -5.8, [0.5, 0.55, 0.45]); s.box("#8a6a4a", 2.6, 1.1, -5.56, 0.6, 0.06, 0.04);
      for (let k = 0; k < 22; k++) pl.box("#9aa6c8", q() * L, 0.007, -2.4 + q() * 5, 0.09, 0.006, 0.16, { r: [0, q() * 0.6, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, block, C } = B;
      // the terrace of tubs: stone, a tub at each end with a little bay tree, clipped round
      block(a, b, y0, y - 0.04);
      slab(a - 0.04, b + 0.04, y, C[2], 0.1);
      for (const x of [a + 0.3, b - 0.3]) { s.box("#e8e2d4", x, y + 0.18, zf - 0.3, 0.34, 0.36, 0.34); for (const d of [-0.16, 0.16]) s.box("#2f5e4e", x + d, y + 0.18, zf - 0.12, 0.03, 0.38, 0.03); s.cyl("#5a3a2a", [x, y + 0.36, zf - 0.3], [x, y + 0.7, zf - 0.3], 0.03, 0.03, { seg: 4 }); crown(s, "#2f6a46", x, y + 0.86, zf - 0.3, 0.24); }
    },
  },

  /* ----------------------------------------------------------- 88: the court theatre */
  // the palace's own little theatre: white and gold boxes, red seats, the curtain painted gold and never raised tonight
  courttheatre: {
    fog: "#2a1828", ground: "#8c5a5e", sky: [[0, "#1a0c18"], [0.5, "#2a1424"], [1, "#3a1c30"]], halo: "#ffd89a", inside: true, dry: true, hung: true, ledge: ["#e8e0d4", "#f4ece0", "#e0b850"],
    build(s, pl, q, { L, under }) {
      // the walls: white panels framed in gold, red between them
      s.box("#5a1a2a", L / 2, 3.6, -7.8, L, 7.2, 0.3);
      for (let x = 0.7; x < L; x += 1.4) { s.box("#f0e8dc", x, 3.4, -7.62, 0.9, 4.8, 0.06); s.box(GOLD, x, 3.4, -7.58, 0.7, 4.4, 0.02); s.box("#f0e8dc", x, 3.4, -7.56, 0.62, 4.3, 0.03); s.ring(GOLD, x, 5.0, -7.54, 0.16, 0.025); }
      s.box("#f0e8dc", L / 2, 6.3, -7.5, L, 0.5, 0.4); s.box(GOLD, L / 2, 6.04, -7.28, L, 0.06, 0.06);
      // the stage: a white and gold frame, the gold curtain hanging in folds, a medallion, a crown over it, footlights
      put(s, (g) => {
        for (const d of [-1, 1]) { g.box("#f4ece0", d * 2.3, 2.4, 0, 0.6, 4.8, 0.5); for (let k = 0; k < 4; k++) g.box(GOLD, d * 2.3, 0.8 + k * 1.1, 0.27, 0.36, 0.06, 0.02); g.cyl(GOLD, [d * 2.05, 0.2, 0.3], [d * 2.05, 4.4, 0.3], 0.05, 0.05, { seg: 6 }); }
        g.box("#f4ece0", 0, 4.95, 0, 5.2, 0.7, 0.5); g.box(GOLD, 0, 4.66, 0.27, 4.0, 0.06, 0.02);
        g.add(new T.TorusGeometry(2.0, 0.08, 4, 18, PI), GOLD, { p: [0, 3.0, 0.27] });
        for (let i = 0; i < 18; i++) { const x = -1.9 + i * 0.224; g.cyl(i % 2 ? GOLD : "#d8a838", [x, 0.3, -0.1], [x, 4.6, -0.1], 0.11, 0.11, { seg: 6 }); }
        g.box("#d8a838", 0, 4.2, -0.02, 4.0, 0.5, 0.06);
        for (let i = 0; i < 9; i++) g.box("#c8902a", -1.8 + i * 0.45, 3.95, 0.04, 0.4, 0.14, 0.04, { r: [0, 0, (i % 2 ? 0.15 : -0.15)] });
        g.ring("#fff4c8", 0, 2.4, 0.06, 0.42, 0.06); g.cyl("#8a1a2a", [0, 2.4, 0.03], [0, 2.4, 0.05], 0.36, 0.36, { seg: 12 }); g.star(GOLD, 0, 2.4, 0.05, 0.22, 0.03);
        g.cyl(GOLD, [0, 5.3, 0.1], [0, 5.5, 0.1], 0.28, 0.32, { seg: 10 }); for (const t of [0, PI / 2]) g.add(new T.TorusGeometry(0.28, 0.04, 4, 10, PI), GOLD, { p: [0, 5.5, 0.1], r: [0, t, 0] });
        g.box("#3a1a1a", 0, 0.15, 0.5, 4.4, 0.3, 0.4);
        for (let i = 0; i < 10; i++) g.box("#fff0b8", -1.8 + i * 0.4, 0.33, 0.62, 0.14, 0.06, 0.06, { glow: true });
      }, 9.0, 0, -6.8, 1.0);
      // the stalls: rows of red chairs before the stage, empty
      for (let r = 0; r < 2; r++) for (let x = 7.4; x < 10.8; x += 0.5) { s.box(RED, x, 0.3, -5.2 + r * 0.7, 0.36, 0.08, 0.32); s.box(RED, x, 0.52, -5.38 + r * 0.7, 0.36, 0.4, 0.06); s.box(GOLD, x, 0.74, -5.38 + r * 0.7, 0.38, 0.04, 0.08); }
      for (let k = 0; k < 10; k++) pl.box("#a87068", q() * L, 0.006, -2.4 + q() * 5, 0.5, 0.006, 0.06);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // the boxes, one above the other: white fronts with gold scrolls, red velvet in the dark behind
      s.box("#4a1020", (a + b) / 2, (y0 + y) / 2 + 0.3, zb + 0.08, b - a, y - y0 + 0.6, 0.1);
      for (let x = a + 0.1; x <= b; x += (b - a - 0.2) / Math.max(2, Math.round((b - a) / 1.0))) s.box(C[0], x, (y0 + y) / 2, zf - 0.1, 0.14, y - y0, 0.14);
      s.box(C[1], (a + b) / 2, y - 0.16, zf - 0.04, b - a, 0.32, 0.08);
      for (let x = a + 0.35; x < b - 0.2; x += 0.6) { s.add(new T.TorusGeometry(0.1, 0.02, 4, 8), C[2], { p: [x, y - 0.16, zf + 0.01] }); s.box(C[2], x + 0.3, y - 0.16, zf + 0.01, 0.04, 0.2, 0.02); }
      slab(a - 0.04, b + 0.04, y, RED, 0.05);
      s.box(C[2], (a + b) / 2, y - 0.02, zf + 0.02, b - a + 0.06, 0.04, 0.04);
    },
  },

  /* ------------------------------------------------------------- 89: the mirror room */
  // white and gold, mirrors facing mirrors, where Mozart at six played for the empress: the little keyboard, the stool
  mirrorroom: {
    fog: "#262038", ground: "#b8aa98", sky: [[0, "#141022"], [0.5, "#221a34"], [1, "#30264a"]], halo: "#fff0c0", inside: true, dry: true, hung: true, ledge: ["#ece6dc", "#f6f0e6", "#e0b850"],
    build(s, pl, q, { L, under }) {
      // white walls, gold frames, tall mirrors (a pale glass, a short gleam in a corner), windows on the rain between them
      s.box("#f4efe6", L / 2, 3.6, -7.8, L, 7.2, 0.3);
      for (let x = 0.0; x < L; x += 2.2) {
        const mx = x + 0.55, wx = x + 1.65;
        s.box(GOLD, mx, 3.0, -7.6, 1.0, 4.2, 0.06); s.box("#b8c4dc", mx, 3.0, -7.56, 0.84, 4.0, 0.04); for (const [dx, y, h] of [[-0.18, 4.3, 0.62], [0.0, 4.16, 0.4]]) s.box("#dfe9f8", mx + dx, y, -7.53, 0.05, h, 0.02, { r: [0, 0, 0.65] });
        s.add(new T.CircleGeometry(0.5, 12, 0, PI), GOLD, { p: [mx, 5.1, -7.6] }); s.star(GOLD, mx, 5.4, -7.56, 0.16, 0.03);
        if (wx < L - 0.4) { s.box("#e8e0cc", wx, 3.2, -7.62, 0.9, 3.6, 0.06); s.box("#1a2450", wx, 3.2, -7.58, 0.76, 3.4, 0.04); for (const y of [2.2, 3.2, 4.2]) s.box("#e8e0cc", wx, y, -7.55, 0.76, 0.04, 0.02); s.box("#e8e0cc", wx, 3.2, -7.55, 0.04, 3.4, 0.02); }
        // a candle sconce on each pier
        for (const d of [-0.36, 0.36]) { s.box(GOLD, mx + d * 2.3, 2.6, -7.5, 0.06, 0.3, 0.12); s.cyl("#fff6e0", [mx + d * 2.3, 2.76, -7.42], [mx + d * 2.3, 2.92, -7.42], 0.025, 0.025, { seg: 5, glow: true }); }
      }
      s.box("#f4efe6", L / 2, 6.2, -7.5, L, 0.5, 0.4); s.box(GOLD, L / 2, 5.94, -7.28, L, 0.06, 0.06); s.box(GOLD, L / 2, 0.4, -7.6, L, 0.06, 0.06);
      // the clavier where the boy played: a little harpsichord on gilt legs, its lid up, a candelabrum, the stool
      put(s, (g) => {
        g.box("#f4ece0", 0, 0.86, 0, 1.3, 0.22, 0.7); g.box(GOLD, 0, 0.74, 0, 1.34, 0.04, 0.74);
        for (const [x, z] of [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]]) g.cyl(GOLD, [x, 0, z], [x, 0.74, z], 0.03, 0.04, { seg: 6 });
        g.box("#f6f2ea", 0, 0.98, 0.26, 1.0, 0.03, 0.16); for (let i = 0; i < 9; i++) g.box("#2a2030", -0.42 + i * 0.105, 1.0, 0.24, 0.04, 0.03, 0.1);
        g.box("#e8dcc8", 0, 1.35, -0.25, 1.24, 0.66, 0.03, { r: [-0.55, 0, 0] }); g.box("#9ab8d8", 0, 1.36, -0.23, 0.9, 0.42, 0.01, { r: [-0.55, 0, 0] });
        g.cyl(GOLD, [-0.45, 0.98, 0.0], [-0.45, 1.42, 0.0], 0.02, 0.03, { seg: 5 }); for (const d of [-0.1, 0, 0.1]) g.cyl("#fff6e0", [-0.45 + d, 1.42, 0], [-0.45 + d, 1.56, 0], 0.018, 0.018, { seg: 4, glow: true });
        g.cyl(RED, [0, 0.42, 0.62], [0, 0.48, 0.62], 0.16, 0.16, { seg: 8 }); for (const d of [-0.1, 0.1]) for (const e of [-0.1, 0.1]) g.cyl(GOLD, [d, 0, 0.62 + e], [d, 0.42, 0.62 + e], 0.015, 0.015, { seg: 4 });
        g.box("#f6f2ea", 0, 0.52, 0.62, 0.18, 0.06, 0.1); g.box(OFF, 0.3, 0.52, 0.62, 0.02, 0.02, 0.02);
      }, 8.4, 0, -6.2, 1.0);
      // the empress's chair across the room, red and gold, her fan left on it
      put(s, (g) => { g.box(RED, 0, 0.45, 0, 0.6, 0.12, 0.56); g.box(RED, 0, 0.95, -0.25, 0.6, 0.9, 0.08); g.box(GOLD, 0, 1.42, -0.25, 0.66, 0.06, 0.1); for (const d of [-0.26, 0.26]) for (const e of [-0.24, 0.24]) g.cyl(GOLD, [d, 0, e], [d, 0.45, e], 0.025, 0.025, { seg: 4 }); g.add(new T.CircleGeometry(0.16, 8, 0, PI), "#ffcf86", { p: [0.05, 0.53, 0.05], r: [-PI / 2, 0, 0.4] }); }, 16.0, 0, -6.0, 1.0);
      // a parquet path of light down the room
      for (let k = 0; k < 14; k++) pl.box("#d8c8a8", q() * L, 0.006, -2.4 + q() * 5, 0.3, 0.006, 0.3, { r: [0, PI / 4, 0] });
    },
    // the rain outside, on the windows' glass (its panes: build, every 2.2 from 1.65, the glass from 1.5 to 4.9)
    live(group) { const panes = []; for (let wx = 1.65; wx < 26.4 - 0.4; wx += 2.2) panes.push([wx, 1.5, 4.9]); return rainOnGlass(group, panes, -7.552); },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      // gilt consoles and window seats: white with gold edges, red damask on top
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.05, b - a, y - y0, zd - 0.1);
      for (let x = a + 0.3; x < b - 0.2; x += 0.6) { s.box(C[1], x, (y0 + y) / 2, zf - 0.03, 0.42, (y - y0) * 0.7, 0.04); s.box(C[2], x, (y0 + y) / 2 + (y - y0) * 0.36, zf - 0.01, 0.46, 0.03, 0.03); s.box(C[2], x, (y0 + y) / 2 - (y - y0) * 0.36, zf - 0.01, 0.46, 0.03, 0.03); }
      slab(a - 0.05, b + 0.05, y, RED, 0.06);
      s.box(C[2], (a + b) / 2, y - 0.04, zf + 0.03, b - a + 0.08, 0.05, 0.05);
    },
  },

  /* ---------------------------------------------------------- 90: the composers' graves */
  // in the great cemetery, side by side: Beethoven's obelisk, Schubert's little temple, Brahms deep in thought
  composers: {
    fog: "#2a2a50", ground: "#8c8f9a", sky: [[0, "#08081e"], [0.45, "#191846"], [0.8, "#3a2e62"], [1, "#6a5a7e"]], halo: "#ffb07a", ledge: ["#5e6476", "#727a8e", "#b4bccc"], bare: true, near: "#20253c",
    build(s, pl, q, { L, under, tree }) {
      const GR = "#8a8ea0", GR2 = "#a4a8b8", BR = "#5a8a7a";
      // the cemetery's church far off, its green dome lit from inside, and rows of graves before it
      const CX = 9.6;
      put(s, (g) => {
        g.box("#4a4a68", 0, 2.4, 0, 5.0, 4.8, 4.0); g.box("#5a5a78", 0, 4.9, 0, 5.4, 0.3, 4.4);
        sided(g, "#4a4a68", 0, 5.0, 6.6, 0, 1.9, 1.9, 12);
        g.lathe("#3f8a74", [[1.95, 0], [1.8, 0.9], [1.2, 1.8], [0.4, 2.2], [0.001, 2.26]], { p: [0, 6.6, 0], seg: 12 });
        g.cyl(GOLD, [0, 8.86, 0], [0, 9.5, 0], 0.06, 0.04, { seg: 5 }); g.box(GOLD, 0, 9.3, 0, 0.3, 0.05, 0.05);
        for (let i = -2; i <= 2; i++) g.box(LIT[Math.abs(i) % 3], i * 0.8, 2.4, 2.02, 0.36, 1.6, 0.04, { glow: true });
        for (let i = 0; i < 8; i++) g.box(LIT[i % 3], Math.sin((i / 8) * TAU) * 1.92, 5.8, Math.cos((i / 8) * TAU) * 1.92, 0.26, 0.6, 0.04, { glow: true, r: [0, (i / 8) * TAU, 0] });
      }, CX, 0, -21, 0.6);
      for (let r = 0; r < 4; r++) for (let x = 0.4; x < L; x += 0.9) { const z = -12 - r * 2.2, k = (Math.round(x * 3) + r) % 4; if (k === 0) { s.box(GR, x, 0.4, z, 0.08, 0.8, 0.08); s.box(GR, x, 0.56, z, 0.36, 0.08, 0.08); } else s.box(GR, x, 0.3, z, 0.4, 0.6, 0.1); }
      for (let x = 0.8; x < L; x += 3.1) s.cone("#14302a", [x, 0, -10.2], [x, 3.6 + q(), -10.2], 0.4, { seg: 8 });
      // the three graves of honour in a half circle of hedges, a lantern before each
      s.box("#2a4a3a", CX, 0.7, -9.4, 6.4, 1.4, 0.6);
      for (const d of [-1, 1]) s.box("#2a4a3a", CX + d * 3.3, 0.7, -8.4, 0.6, 1.4, 2.4, { r: [0, d * 0.3, 0] });
      put(s, (g) => {
        // Beethoven: a slim obelisk on its block, a ring with a butterfly on it in gold
        g.box(GR2, -2.0, 0.3, 0, 1.0, 0.6, 0.8); g.box(GR, -2.0, 0.66, 0, 0.8, 0.12, 0.66);
        g.add(new T.CylinderGeometry(0.1, 0.3, 2.6, 4, 1), GR2, { p: [-2.0, 2.02, 0], r: [0, PI / 4, 0] });
        g.ring(GOLD, -2.0, 1.6, 0.24, 0.16, 0.025); g.box(GOLD, -2.0, 1.6, 0.26, 0.12, 0.08, 0.02);
        // Schubert: a little temple front, two columns, a pediment, a gold medallion and a lyre
        g.box(GR2, 0, 0.25, 0, 1.4, 0.5, 0.8);
        for (const d of [-0.5, 0.5]) column(g, d, 0.5, 2.1, 0.2, 0.08, GR2, GR);
        g.box("#3a3c50", 0, 1.3, -0.1, 0.84, 1.6, 0.1);
        g.box(GR, 0, 2.18, 0.1, 1.4, 0.16, 0.6); g.add(new T.CylinderGeometry(0.001, 0.8, 0.5, 3, 1), GR2, { p: [0, 2.5, 0.1], s: [1, 1, 0.4], r: [0, PI / 2, 0] });
        g.cyl(GOLD, [0, 1.62, -0.04], [0, 1.62, -0.02], 0.2, 0.2, { seg: 12 });
        g.tube(GOLD, [[-0.14, 0.9, -0.04], [-0.18, 1.12, -0.04], [-0.08, 1.28, -0.04]], 0.02, { seg: 6 }); g.tube(GOLD, [[0.14, 0.9, -0.04], [0.18, 1.12, -0.04], [0.08, 1.28, -0.04]], 0.02, { seg: 6 });
        for (let i = -1; i <= 1; i++) g.box(GOLD, i * 0.05, 1.08, -0.04, 0.01, 0.34, 0.01);
        // Brahms: a block of stone, and on it the composer, chin on his hand
        g.box(GR, 2.0, 0.5, 0, 1.1, 1.0, 0.8); g.box(GR2, 2.0, 1.04, 0, 1.2, 0.1, 0.9);
        g.add(new T.CapsuleGeometry(0.22, 0.34, 3, 8), GR2, { p: [2.0, 1.48, 0], r: [0.2, 0, 0] });
        orb(g, GR2, 2.0, 1.96, 0.1, 0.17); crown(g, GR2, 2.0, 1.8, 0.2, [0.15, 0.17, 0.1]);
        g.cyl(GR2, [2.2, 1.5, 0.15], [2.08, 1.82, 0.24], 0.05, 0.05, { seg: 5 });
        // wreaths, and candles in red glass
        for (const x of [-2.0, 0, 2.0]) { g.add(new T.TorusGeometry(0.2, 0.06, 5, 12), BR, { p: [x, 0.28, 0.46] }); g.cyl("#c8323f", [x + 0.4, 0, 0.5], [x + 0.4, 0.2, 0.5], 0.06, 0.07, { seg: 6 }); g.cone("#ffcf7a", [x + 0.4, 0.2, 0.5], [x + 0.4, 0.3, 0.5], 0.03, { seg: 4, glow: true }); }
      }, CX, 0, -8.0, 1.05);
      // the Skeleton Quartet's four chairs set out on the path, their stands, waiting
      for (let i = 0; i < 4; i++) { const x = 15.9 + (i - 1.5) * 0.55, z = -5.9 - Math.abs(i - 1.5) * 0.2; s.box("#6b4a2a", x, 0.36, z, 0.3, 0.05, 0.3); s.box("#6b4a2a", x, 0.56, z - 0.14, 0.3, 0.34, 0.04); for (const d of [-0.12, 0.12]) s.cyl("#4a2f1a", [x + d, 0, z], [x + d, 0.36, z], 0.015, 0.015, { seg: 4 }); s.cyl("#2c3048", [x, 0, z + 0.4], [x, 0.8, z + 0.4], 0.012, 0.012, { seg: 4 }); s.box("#f4ecd8", x, 0.86, z + 0.38, 0.24, 0.16, 0.02, { r: [-0.4, 0, 0] }); }
      for (let k = 0; k < 26; k++) pl.box(["#6a6e7e", "#7a7e8e"][k % 2], q() * L, 0.006, -2.4 + q() * 5, 0.07, 0.006, 0.05);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, block, C } = B;
      // old family vaults: granite, an iron door, a cross on some
      block(a, b, y0, y - 0.04);
      if (l.h === 1) for (let x = a + 0.6; x < b - 0.5; x += 1.3) { s.box("#2a2c3a", x, 0.36, zf - 0.02, 0.4, 0.62, 0.04); s.box("#4a4e60", x, 0.36, zf, 0.3, 0.52, 0.03); orb(s, GOLD, x + 0.08, 0.36, zf + 0.03, 0.025); }
      slab(a - 0.05, b + 0.05, y, C[2], 0.1);
      for (let x = a + 0.4; x < b - 0.2; x += 1.1) if (q() < 0.6) { s.box(C[1], x, y + 0.3, zb + 0.18, 0.06, 0.6, 0.06); s.box(C[1], x, y + 0.42, zb + 0.18, 0.3, 0.06, 0.06); }
    },
    live(group) {
      // the candles on the three graves flicker
      const m = new Solid();
      for (const x of [-2.0, 0, 2.0]) orb(m, "#ffb060", (x + 0.4) * 1.05, 0.34 * 1.05, 0.5 * 1.05, 0.08, { glow: true });
      const g = new T.Group(); g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: true, opacity: 0.8 })));
      g.position.set(9.6, 0, -8.0); group.add(g);
      return (f, cx, LEN) => { g.position.x = nearTile(cx, LEN, 9.6); const k = 0.8 + Math.sin(f.t * 13) * 0.12 + Math.sin(f.t * 7.3) * 0.1; g.scale.set(1, k, 1); };
    },
  },
};

export const GROUND9 = {
  ruin: (x, N, q) => { x.fillStyle = "#6a6a70"; x.fillRect(0, 0, N, N); const R = 8, h = N / R; for (let r = 0; r < R; r++) { let px = -((r % 2) * 30); while (px < N) { const w = 60 + q() * 40; x.fillStyle = mix("#8a887e", "#5e5e64", q()); x.fillRect(px + 3, r * h + 3, w - 6, h - 6); if (q() < 0.3) { x.fillStyle = "rgba(60,110,70,.5)"; x.fillRect(px + 3, r * h + h - 12, w * 0.5, 8); } px += w; } } },
  neptune: (x, N, q) => gravel(x, N, q, "#9a9890", ["rgba(230,226,210,.3)", "rgba(80,80,80,.3)", "rgba(170,168,156,.3)"]),
  coaches: (x, N, q) => { const n = 8, w = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? "#e4dccc" : "#8a7a6a"; x.fillRect(i * w, j * w, w, w); } },
  orangery: (x, N, q) => { gravel(x, N, q, "#c4cadc", ["rgba(255,255,255,.4)", "rgba(150,160,190,.3)", "rgba(220,228,245,.4)"]); },
  courttheatre: (x, N, q) => { x.fillStyle = "#6a3034"; x.fillRect(0, 0, N, N); const R = 16, h = N / R; for (let r = 0; r < R; r++) { let px = -((r % 2) * 40); while (px < N) { x.fillStyle = mix("#8a4a40", "#6a3a32", q()); x.fillRect(px + 1, r * h + 1, 78, h - 2); px += 80; } } x.fillStyle = "rgba(160,30,50,.55)"; x.fillRect(0, N * 0.3, N, N * 0.4); },
  mirrorroom: (x, N, q) => { x.fillStyle = "#8a6a4a"; x.fillRect(0, 0, N, N); const n = 8, w = N / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.save(); x.translate(i * w + w / 2, j * w + w / 2); x.rotate(PI / 4); x.fillStyle = (i + j) % 2 ? "#b48a5a" : "#9a744a"; x.fillRect(-w * 0.36, -w * 0.36, w * 0.72, w * 0.72); x.restore(); } },
  composers: (x, N, q) => gravel(x, N, q, "#6a6e7a", ["rgba(180,184,196,.3)", "rgba(40,40,56,.3)", "rgba(130,134,150,.3)"]),
};
