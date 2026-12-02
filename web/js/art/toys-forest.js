// LAMPLIT TOYS, Für Elise Expansion: 11 Grasslands & Enchanted Forest places
// (meadow, birchgrove, mossbridge, wildflower, hollowoak, pineravine,
//  fireflybrook, ruinglade, moonravine, thornwood, maestroglade).
// Merged into toys-places.js.
import { T, Solid, weld } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";

const GOLD = "#f2bd3f", FIREFLY = "#ffe87a", MOSS = "#4c8a48", BARK = "#5e3e2a", BIRCH = "#ede6d6";

const trunk = (s, x, y0, z, h, r, col = BARK) => {
  s.cyl(col, [x, y0, z], [x, y0 + h, z], r * 1.15, r * 0.8, { seg: 10 });
  s.cyl(col, [x - r * 0.6, y0, z + r * 0.4], [x, y0 + 0.35, z], r * 0.5, r * 0.25, { seg: 6 });
  s.cyl(col, [x + r * 0.6, y0, z - r * 0.3], [x, y0 + 0.35, z], r * 0.5, r * 0.25, { seg: 6 });
};
const leafy = (s, q, x, y, z, r, cols) => {
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + q();
    s.ball(cols[i % cols.length], x + Math.cos(a) * r * 0.36, y + (i % 2) * r * 0.28, z + Math.sin(a) * r * 0.32, [r * 0.78, r * 0.68, r * 0.72]);
  }
  s.ball(cols[0], x, y + r * 0.44, z, [r * 0.68, r * 0.62, r * 0.66]);
};
const birch = (s, q, x, z, h, leafCols) => {
  s.cyl(BIRCH, [x, 0, z], [x, h, z], 0.14, 0.1, { seg: 10 });
  for (let y = 0.35; y < h * 0.85; y += 0.48 + q() * 0.22) {
    s.box("#2a2632", x + (q() - 0.5) * 0.06, y, z + 0.11, 0.13, 0.055, 0.04);
  }
  leafy(s, q, x, h + 0.35, z, 0.82 + q() * 0.24, leafCols);
};
const flower = (pl, x, y, z, stemCol, petalCol, k = 1) => {
  pl.cyl(stemCol, [x, y, z], [x, y + 0.22 * k, z], 0.016, 0.012, { seg: 5 });
  pl.ball(petalCol, x, y + 0.24 * k, z, [0.065 * k, 0.045 * k, 0.065 * k]);
};
const fern = (pl, q, x, z, col = "#3b7a44") => {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + q() * 0.4;
    pl.cone(col, [x, 0.04, z], [x + Math.cos(a) * 0.36, 0.22 + q() * 0.14, z + Math.sin(a) * 0.36], 0.07, { seg: 4 });
  }
};
const toadstool = (s, x, y, z, r = 0.12, capCol = "#d84840") => {
  s.cyl("#f2e8d4", [x, y, z], [x, y + r * 1.1, z], r * 0.36, r * 0.28, { seg: 8 });
  s.cone(capCol, [x, y + r * 0.95, z], [x, y + r * 1.65, z], r, { seg: 12 });
  s.ball("#fff8e8", x + r * 0.42, y + r * 1.25, z + r * 0.42, r * 0.18);
};
const rock = (s, q, x, y, z, rx, ry, rz, col = "#6c7684") => {
  s.add(new T.DodecahedronGeometry(1, 0), col, { p: [x, y, z], s: [rx, ry, rz], r: [q() * 0.4, q() * 3, q() * 0.4] });
};
const forestLedge = (s, q, l, B, opts = {}) => {
  const { a, b, y, y0, zf, zb, zd, slab, C } = B;
  const colPost = opts.post || "#5a3c26";
  const step = Math.max(2, Math.round((b - a) / 1.5));
  for (let x = a + 0.16; x <= b - 0.12; x += (b - a - 0.32) / step) {
    for (const z of [zb + 0.12, zf - 0.1]) s.cyl(colPost, [x, y0, z], [x, y - 0.06, z], 0.085, 0.075, { seg: 8 });
    if (opts.moss) s.ball(MOSS, x, y0 + 0.1, zf - 0.06, [0.14, 0.09, 0.12]);
  }
  s.box(C[0], (a + b) / 2, y - 0.12, (zb + zf) / 2, b - a, 0.14, zd + 0.06);
  if (l.h === 1) {
    s.box(mix(C[0], "#141820", 0.25), (a + b) / 2, y0 + (y - y0) * 0.46, zb + 0.08, b - a - 0.2, (y - y0) * 0.8, 0.14);
    for (let x = a + 0.4; x < b - 0.3; x += 0.72) {
      if (opts.vines) s.tube(MOSS, [[x, y - 0.1, zf + 0.04], [x + 0.06, y - 0.45, zf + 0.08], [x - 0.04, y0 + 0.2, zf + 0.06]], 0.025, { seg: 6 });
      if (opts.stones) s.box(C[1], x, y0 + (y - y0) * 0.45, zb + 0.18, 0.46, (y - y0) * 0.62, 0.06);
    }
  }
  slab(a - 0.06, b + 0.06, y, C[2], 0.11);
  if (opts.grassEdge) {
    for (let x = a + 0.15; x < b - 0.1; x += 0.32) s.ball(opts.grassEdge, x, y + 0.02, zf + 0.02, [0.12, 0.07, 0.1]);
  }
};
const firefliesLive = (group, col, count = 18, yMin = 0.7, yMax = 2.6) => {
  const m = new Solid();
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const x = (i / count) * 24 + 1.2, y = yMin + ((i * 37) % 100) / 100 * (yMax - yMin), z = -3.8 + ((i * 53) % 100) / 100 * 3.0;
    seeds.push([x, y, z, 0.8 + (i % 5) * 0.3]);
    m.ball(col, 0, 0, 0, 0.06, { glow: true });
  }
  const orbs = seeds.map(([x, y, z, sp]) => {
    const s = new Solid();
    s.ball(col, 0, 0, 0, 0.065, { glow: true });
    const g = new T.Mesh(weld(s.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    g.position.set(x, y, z);
    g.userData = { x, y, z, sp };
    group.add(g);
    return g;
  });
  return (f, cx, LEN) => {
    for (const g of orbs) {
      const u = g.userData;
      g.position.x = Math.round((cx - u.x) / LEN) * LEN + u.x + Math.sin(f.t * u.sp + u.x) * 0.25;
      g.position.y = u.y + Math.sin(f.t * u.sp * 1.3 + u.z) * 0.22;
      g.scale.setScalar(0.75 + 0.45 * Math.sin(f.t * 3.2 + u.x));
    }
  };
};

export const PLACES_FOREST = {
  /* --------------------------------------------------- F1: Sunlit-Dusk Meadow */
  meadow: {
    fog: "#1b333a", ground: "#6f8a58", sky: [[0, "#091834"], [0.42, "#1c3e5e"], [0.78, "#3e6f6a"], [1, "#7aa074"]], halo: "#ffe596", bare: true, city: false, near: "#2f6b3e",
    ledge: ["#6b482e", "#845a3a", "#58964e"],
    build(s, pl, q, { L, under }) {
      for (const [hx, hz, rx, ry, col] of [[5, -21, 14, 4.4, "#245448"], [18, -23, 16, 5.2, "#1f4742"], [12, -14, 11, 2.5, "#2d644a"], [24, -15, 11, 2.9, "#316b4d"]]) {
        s.ball(col, hx, -0.4, hz, [rx, ry, 5]);
      }
      for (let x = 0.6; x < L; x += 2.2) {
        if (!under(x, -0.2)) {
          s.cyl("#7a5434", [x, 0, -4.1], [x, 0.72, -4.1], 0.055);
          s.box("#8e643f", x + 1.1, 0.56, -4.1, 2.2, 0.07, 0.05);
          s.box("#8e643f", x + 1.1, 0.32, -4.1, 2.2, 0.07, 0.05);
        }
        if (q() < 0.7) {
          trunk(s, x + 0.8, 0, -5.6 - q() * 2.2, 1.8 + q() * 1.2, 0.14);
          leafy(s, q, x + 0.8, 2.1 + q() * 1.1, -5.6 - q() * 2.2, 0.95 + q() * 0.4, ["#4a8f48", "#5ea852", "#3a7840"]);
        }
      }
      for (let k = 0; k < 56; k++) {
        const fx = q() * L, fz = -3.4 + q() * 6.0;
        flower(pl, fx, 0.01, fz, "#3e7838", ["#ffd44a", "#fff6e0", "#ff9ac0"][k % 3], 0.9 + q() * 0.5);
      }
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { grassEdge: "#58964e", moss: true }); },
    live(group) { return firefliesLive(group, FIREFLY, 12, 0.6, 2.0); },
  },

  /* --------------------------------------------------- F2: Whispering Birch Grove */
  birchgrove: {
    fog: "#1d2f44", ground: "#78865e", sky: [[0, "#0a1632"], [0.45, "#1a355c"], [0.8, "#3b5d76"], [1, "#7c8c78"]], halo: "#ffe090", bare: true, city: false, near: "#4c723e",
    ledge: ["#c8c0b0", "#dfd8c8", "#a88446"],
    build(s, pl, q, { L, under }) {
      for (let x = 0.8; x < L; x += 1.65) {
        if (!under(x, -0.3) && q() < 0.85) {
          birch(s, q, x, -4.4 - q() * 4.2, 2.6 + q() * 2.0, ["#e4a83a", "#f0c84e", "#6da64a", "#d88a32"]);
        }
        if (q() < 0.35) toadstool(s, x + 0.4, 0, -3.7 - q() * 0.4, 0.1 + q() * 0.06, "#d95040");
      }
      for (const lx of [5.8, 16.4, 23.8]) {
        s.cyl("#5e402c", [lx - 0.9, 0.16, -4.0], [lx + 0.9, 0.16, -4.0], 0.18, 0.16, { seg: 10 });
        s.ball(MOSS, lx, 0.3, -4.0, [0.42, 0.1, 0.18]);
      }
      for (let k = 0; k < 44; k++) {
        pl.box(["#e8b444", "#d97f32", "#f2cf62"][k % 3], q() * L, 0.015, -2.5 + q() * 5.2, 0.14, 0.012, 0.09, { r: [0, q() * 3, 0] });
      }
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { post: BIRCH, moss: true, stones: true }); },
  },

  /* --------------------------------------------------- F3: The Mossy Stream Bridge */
  mossbridge: {
    fog: "#172d48", ground: "#687a72", sky: [[0, "#071430"], [0.45, "#15325c"], [0.8, "#2e597c"], [1, "#5c8896"]], halo: "#bfe8ff", bare: true, city: false, near: "#2e6258",
    ledge: ["#5f6a74", "#727e88", "#4d8a5c"],
    build(s, pl, q, { L, under }) {
      // meandering woodland stream behind the path
      s.box("#2e6fa0", L / 2, 0.02, -4.9, L, 0.04, 2.2);
      s.box("#68a8d8", L / 2, 0.045, -4.9, L, 0.02, 0.6);
      // arched stone & timber footbridges spanning the brook
      for (const bx of [5.2, 13.8, 21.8]) {
        for (const d of [-1.4, 1.4]) s.box("#66707c", bx + d, 0.55, -4.8, 0.65, 1.1, 1.6);
        s.box("#7b5436", bx, 1.05, -4.8, 3.2, 0.16, 1.45);
        for (let i = -2; i <= 2; i++) s.cyl("#6b462c", [bx + i * 0.65, 1.05, -4.15], [bx + i * 0.65, 1.62, -4.15], 0.045);
        s.box("#8a5e3c", bx, 1.62, -4.15, 2.9, 0.08, 0.08);
      }
      for (let x = 1.2; x < L; x += 2.1) {
        rock(s, q, x, 0.16, -3.75, 0.34, 0.22, 0.28, "#5d6772");
        if (q() < 0.6) fern(pl, q, x + 0.5, -3.65, "#3d8252");
        if (!under(x, -0.3)) {
          trunk(s, x + 0.7, 0, -6.5 - q() * 2, 2.5 + q() * 1.4, 0.18);
          leafy(s, q, x + 0.7, 2.9 + q() * 1.2, -6.5 - q() * 2, 1.1, ["#2f6c4a", "#3f8254", "#24543c"]);
        }
      }
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { post: "#5f6a74", stones: true, moss: true, vines: true }); },
    live(group) { return firefliesLive(group, "#9ee6ff", 14, 0.4, 1.6); },
  },

  /* --------------------------------------------------- F4: Wildflower Glade */
  wildflower: {
    fog: "#24244e", ground: "#68825a", sky: [[0, "#0a0e32"], [0.45, "#1f2a64"], [0.8, "#4b4682"], [1, "#8c6490"]], halo: "#ffd0a0", bare: true, city: false, near: "#3c6e46",
    ledge: ["#6c4a38", "#845a46", "#64a058"],
    build(s, pl, q, { L, under }) {
      const petals = ["#ff7ea8", "#ffd44a", "#a27aff", "#ff9c48", "#fff0d0"];
      for (let x = 0.8; x < L; x += 4.6) {
        if (!under(x, -0.2)) {
          for (const d of [-0.55, 0.55]) s.cyl("#6b462e", [x + d, 0, -4.1], [x + d, 1.75, -4.1], 0.05);
          s.add(new T.TorusGeometry(0.55, 0.06, 6, 16, PI), "#6b462e", { p: [x, 1.75, -4.1] });
          for (let i = 0; i < 6; i++) s.ball(petals[(Math.round(x) + i) % petals.length], x - 0.5 + i * 0.2, 1.85 + Math.sin(i * 0.6) * 0.4, -4.05, 0.1);
        }
        leafy(s, q, x + 2.2, 2.2, -6.2 - q() * 2.5, 1.0, ["#3f824e", "#56a05a", "#2e6844"]);
        trunk(s, x + 2.2, 0, -6.2 - q() * 2.5, 2.0, 0.15);
      }
      for (let k = 0; k < 90; k++) {
        flower(pl, q() * L, 0.01, -3.5 + q() * 6.4, "#3b763c", petals[k % petals.length], 0.8 + q() * 0.6);
      }
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { grassEdge: "#64a058", vines: true }); },
    live(group) { return firefliesLive(group, "#ffb8e0", 16, 0.5, 2.2); },
  },

  /* --------------------------------------------------- F5: The Hollow Oak */
  hollowoak: {
    fog: "#1d1a38", ground: "#6c6454", sky: [[0, "#080822"], [0.45, "#191c46"], [0.8, "#342c5c"], [1, "#5c4a72"]], halo: "#ffca78", bare: true, city: false, near: "#2f4e3c",
    ledge: ["#4a3224", "#5e402e", "#547c46"],
    build(s, pl, q, { L, under }) {
      // ancient giant oak trunks with glowing fairy doors and roots
      for (const ox of [3.4, 11.4, 19.6, 25.0]) {
        s.cyl("#442c1e", [ox, 0, -5.8], [ox, 5.4, -5.8], 1.15, 0.82, { seg: 14 });
        for (let r = -2; r <= 2; r++) s.cyl("#442c1e", [ox + r * 0.55, 0, -4.6], [ox + r * 0.25, 0.9, -5.5], 0.22, 0.14, { seg: 8 });
        s.box("#24140e", ox, 0.72, -4.85, 0.66, 1.24, 0.14);
        s.box("#ffcf74", ox, 0.76, -4.77, 0.44, 0.96, 0.04, { glow: true });
        s.add(new T.CircleGeometry(0.22, 14, 0, PI), "#ffcf74", { p: [ox, 1.24, -4.76], glow: true });
        leafy(s, q, ox, 5.4, -5.8, 2.1, ["#2b583c", "#3b6e46", "#204432"]);
      }
      for (let x = 0.8; x < L; x += 2.4) {
        if (!under(x, -0.2) && q() < 0.75) toadstool(s, x, 0, -3.9, 0.16 + q() * 0.08, q() < 0.5 ? "#d84840" : "#e89838");
        fern(pl, q, x + 0.9, -3.5, "#366840");
      }
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { post: "#442c1e", moss: true, vines: true }); },
    live(group) { return firefliesLive(group, FIREFLY, 18, 0.8, 3.0); },
  },

  /* --------------------------------------------------- F6: Dark Pine Ravine */
  pineravine: {
    fog: "#131c38", ground: "#5c6674", sky: [[0, "#04081c"], [0.45, "#0d1c42"], [0.8, "#1f3264"], [1, "#445284"]], halo: "#b8d4ff", bare: true, city: false, near: "#24444a",
    ledge: ["#444e60", "#566276", "#78869a"],
    build(s, pl, q, { L, tree, under }) {
      for (let x = 0.6; x < L; x += 2.8) {
        s.box("#3d465a", x + 1.4, 2.2 + q() * 1.4, -7.8, 2.9, 4.8 + q() * 2.4, 2.2);
        rock(s, q, x + 0.5, 0.45, -4.5, 0.7, 0.55, 0.5, "#4c566c");
        if (!under(x, -0.3)) tree(s, q, x + 1.2, -5.2 - q(), 4.2 + q() * 1.8, ["#1e4648", "#265258", "#1a3c42"][Math.floor(q() * 3)]);
      }
      for (let k = 0; k < 28; k++) rock(pl, q, q() * L, 0.04, -2.4 + q() * 4.8, 0.14, 0.08, 0.12, "#545e72");
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { post: "#444e60", stones: true }); },
  },

  /* --------------------------------------------------- F7: Firefly Brook */
  fireflybrook: {
    fog: "#12263c", ground: "#58766a", sky: [[0, "#050d26"], [0.45, "#0e2248"], [0.8, "#1e4664"], [1, "#44787a"]], halo: "#ffe87a", bare: true, city: false, near: "#265a4c",
    ledge: ["#4c665a", "#5f7e6e", "#76b084"],
    build(s, pl, q, { L, under }) {
      s.box("#287898", L / 2, 0.03, -4.8, L, 0.05, 2.0);
      for (let x = 0.8; x < L; x += 1.4) {
        rock(s, q, x, 0.1, -4.6 + (q() - 0.5) * 0.6, 0.34, 0.12, 0.28, "#7e8a92");
        if (!under(x, -0.3) && q() < 0.55) {
          trunk(s, x + 0.4, 0, -6.2, 2.8, 0.18, "#4c382c");
          for (let v = -3; v <= 3; v++) {
            s.tube("#4a8a56", [[x + 0.4 + v * 0.24, 3.0, -5.9], [x + 0.4 + v * 0.28, 1.9, -5.5], [x + 0.4 + v * 0.24, 0.85, -5.3]], 0.035, { seg: 8 });
          }
        }
      }
      for (let k = 0; k < 32; k++) {
        const rx = q() * L;
        s.cyl("#3a6e44", [rx, 0, -3.7], [rx, 0.65 + q() * 0.4, -3.7], 0.025, 0.015, { seg: 5 });
        if (k % 3 === 0) s.ball("#5c3a24", rx, 0.72, -3.7, [0.04, 0.1, 0.04]);
      }
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { vines: true, moss: true, grassEdge: "#56965e" }); },
    live(group) { return firefliesLive(group, FIREFLY, 26, 0.5, 2.9); },
  },

  /* --------------------------------------------------- F8: Crumbling Forest Ruins */
  ruinglade: {
    fog: "#1f2448", ground: "#74787e", sky: [[0, "#080b26"], [0.45, "#19204e"], [0.8, "#383c72"], [1, "#6a6490"]], halo: "#e6dcff", bare: true, city: false, near: "#385648",
    ledge: ["#868a98", "#9ea2b0", "#c8ccd8"],
    build(s, pl, q, { L, under }) {
      for (let x = 2.0; x < L; x += 4.4) {
        const h = 2.4 + (Math.round(x) % 3) * 0.9;
        s.box("#9aa0ae", x, 0.2, -5.1, 0.76, 0.4, 0.76);
        s.cyl("#b8beca", [x, 0.4, -5.1], [x, 0.4 + h, -5.1], 0.24, 0.21, { seg: 12 });
        if (h > 3.2) s.box("#9aa0ae", x + 2.2, 0.4 + h, -5.1, 4.6, 0.34, 0.56);
        s.tube(MOSS, [[x - 0.14, 0.5, -4.9], [x + 0.16, 1.5, -4.9], [x - 0.08, Math.min(2.6, h), -4.9]], 0.03, { seg: 8 });
        if (!under(x + 2, -0.3)) {
          trunk(s, x + 2.1, 0, -7.2, 2.4, 0.18);
          leafy(s, q, x + 2.1, 2.9, -7.2, 1.15, ["#3c6a50", "#4f8460", "#2d5244"]);
        }
      }
      for (let k = 0; k < 28; k++) s.box("#9aa0ae", q() * L, 0.06, -3.5 + q() * 6.0, 0.22 + q() * 0.2, 0.1, 0.18 + q() * 0.16, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { post: "#868a98", stones: true, vines: true, moss: true }); },
  },

  /* --------------------------------------------------- F9: Moonlight Clearing */
  moonravine: {
    fog: "#16244e", ground: "#687a92", sky: [[0, "#040822"], [0.45, "#0d1a4c"], [0.8, "#223b7c"], [1, "#5472aa"]], halo: "#dbeaff", bare: true, city: false, near: "#2c4c6a",
    ledge: ["#526288", "#687aa4", "#9eb8dc"],
    build(s, pl, q, { L, tree, under }) {
      for (let x = 1.0; x < L; x += 2.2) {
        if (!under(x, -0.3)) tree(s, q, x, -5.8 - q() * 2.5, 3.8 + q() * 2.0, ["#224264", "#2e547a", "#3a668e"][Math.floor(q() * 3)]);
      }
      // crescent moon monoliths in the clearing
      for (const mx of [7.6, 19.2]) {
        s.box("#7b8cb0", mx, 1.3, -5.0, 0.72, 2.6, 0.42);
        s.ring("#cfe4ff", mx, 2.95, -5.0, 0.42, 0.08);
        s.ball("#e6f2ff", mx, 2.95, -5.0, 0.14, { glow: true });
      }
      for (let k = 0; k < 44; k++) flower(pl, q() * L, 0.01, -3.2 + q() * 5.8, "#2f5c6a", "#8ec8ff", 0.9);
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { post: "#526288", stones: true }); },
    live(group) { return firefliesLive(group, "#cfe8ff", 18, 0.7, 2.8); },
  },

  /* --------------------------------------------------- F10: The Thornwood Edge */
  thornwood: {
    fog: "#241336", ground: "#5c4e66", sky: [[0, "#090418"], [0.45, "#1b0d38"], [0.8, "#3e1d5c"], [1, "#70346e"]], halo: "#ff9e74", bare: true, city: false, near: "#3c2848",
    ledge: ["#4c3454", "#64446e", "#8e5874"],
    build(s, pl, q, { L, under }) {
      for (let x = 1.0; x < L; x += 2.2) {
        if (!under(x, -0.3)) {
          s.tube("#38243c", [[x, 0, -5.2], [x - 0.3, 1.5, -5.0], [x + 0.4, 3.1, -5.2], [x - 0.1, 4.4, -5.0]], 0.13, { seg: 10 });
          s.tube("#4a2e4c", [[x + 0.5, 0, -4.8], [x + 0.9, 1.4, -4.6], [x + 0.2, 2.7, -4.8]], 0.09, { seg: 8 });
          for (let b = 0; b < 3; b++) s.ball("#ff6a5a", x - 0.2 + b * 0.35, 1.2 + b * 0.65, -4.75, 0.08, { glow: true });
        }
      }
      for (let k = 0; k < 28; k++) {
        const tx = q() * L, tz = -2.5 + q() * 5.2;
        pl.cone("#4a2e4c", [tx, 0, tz], [tx, 0.28, tz], 0.06, { seg: 5 });
      }
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { post: "#38243c", vines: true }); },
    live(group) { return firefliesLive(group, "#ff9e6a", 16, 0.6, 2.6); },
  },

  /* --------------------------------------------------- F11 (Boss): The Maestro's Glade */
  maestroglade: {
    fog: "#1a1740", ground: "#6c766e", sky: [[0, "#05061c"], [0.45, "#121646"], [0.8, "#293272"], [1, "#5c5a8a"]], halo: "#ffe49a", bare: true, city: false, near: "#2c5446",
    ledge: ["#646b7e", "#7c8498", "#f2bd3f"],
    build(s, pl, q, { L, under }) {
      // grand woodland stone amphitheater and glowing golden musical obelisks
      for (let x = 1.6; x < L; x += 4.2) {
        s.box("#5e6478", x, 1.8, -6.2, 0.66, 3.6, 0.66);
        s.box(GOLD, x, 3.68, -6.2, 0.84, 0.16, 0.84);
        s.cyl(GOLD, [x - 0.14, 3.76, -6.2], [x - 0.14, 4.45, -6.2], 0.04);
        s.cyl(GOLD, [x + 0.14, 3.76, -6.2], [x + 0.14, 4.45, -6.2], 0.04);
        s.ball("#ffe88a", x, 4.3, -6.2, 0.16, { glow: true });
        if (!under(x + 2.1, -0.3)) {
          trunk(s, x + 2.1, 0, -7.8, 3.2, 0.22);
          leafy(s, q, x + 2.1, 3.8, -7.8, 1.4, ["#265c42", "#357852", "#468e5c"]);
        }
      }
      // crescent dais & stone piano keys border along back of clearing
      for (let k = 0; k < 24; k++) {
        const kx = 1.0 + k * 1.05;
        s.box(k % 2 ? "#ece6d6" : "#24223a", kx, 0.06, -3.7, 0.94, 0.12, 0.42);
      }
      for (let k = 0; k < 40; k++) flower(pl, q() * L, 0.01, -3.3 + q() * 6.0, "#3a7846", k % 2 ? "#ffd86a" : "#ffffff", 1.0);
    },
    ledge_(s, q, l, k, B) { forestLedge(s, q, l, B, { post: "#5e6478", stones: true, moss: true }); },
    live(group) { return firefliesLive(group, "#ffe88a", 24, 0.8, 3.2); },
  },
};

const grassGround = (x, N, q, bg, blades, flowers) => {
  x.fillStyle = bg; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 1200; i++) {
    x.fillStyle = i % 2 ? "rgba(255,255,255,.06)" : "rgba(10,20,14,.16)";
    x.beginPath(); x.ellipse(q() * N, q() * N, 3 + q() * 14, 2 + q() * 6, q() * 3, 0, TAU); x.fill();
  }
  for (let i = 0; i < 420; i++) {
    x.strokeStyle = blades[i % blades.length];
    x.lineWidth = 2;
    const gx = q() * N, gy = q() * N;
    x.beginPath(); x.moveTo(gx, gy); x.lineTo(gx + q() * 8 - 4, gy - 6 - q() * 7); x.stroke();
  }
  if (flowers) {
    for (let i = 0; i < 48; i++) {
      x.fillStyle = flowers[i % flowers.length];
      x.beginPath(); x.arc(q() * N, q() * N, 2 + q() * 2.5, 0, TAU); x.fill();
    }
  }
};

export const GROUND_FOREST = {
  meadow: (x, N, q) => grassGround(x, N, q, "#466842", ["rgba(96,158,76,.65)", "rgba(68,124,62,.7)"], ["#ffd44a", "#fff6e0"]),
  birchgrove: (x, N, q) => grassGround(x, N, q, "#586642", ["rgba(116,144,74,.6)", "rgba(86,112,62,.65)"], ["#e8b444", "#d97f32"]),
  mossbridge: (x, N, q) => grassGround(x, N, q, "#4a6258", ["rgba(78,132,96,.6)", "rgba(62,96,88,.65)"], ["#9ee6ff"]),
  wildflower: (x, N, q) => grassGround(x, N, q, "#4a6646", ["rgba(94,154,82,.65)", "rgba(72,124,66,.65)"], ["#ff7ea8", "#ffd44a", "#a27aff"]),
  hollowoak: (x, N, q) => grassGround(x, N, q, "#4d4638", ["rgba(92,114,64,.55)", "rgba(72,62,48,.65)"], ["#ffcf74"]),
  pineravine: (x, N, q) => grassGround(x, N, q, "#404a58", ["rgba(68,94,98,.55)", "rgba(52,64,82,.65)"], null),
  fireflybrook: (x, N, q) => grassGround(x, N, q, "#3a5c54", ["rgba(84,142,102,.65)", "rgba(54,108,86,.65)"], ["#ffe87a"]),
  ruinglade: (x, N, q) => grassGround(x, N, q, "#565c64", ["rgba(96,128,96,.5)", "rgba(130,136,148,.45)"], null),
  moonravine: (x, N, q) => grassGround(x, N, q, "#445470", ["rgba(108,144,186,.55)", "rgba(74,102,138,.6)"], ["#8ec8ff"]),
  thornwood: (x, N, q) => grassGround(x, N, q, "#42344c", ["rgba(102,68,108,.6)", "rgba(78,48,76,.65)"], ["#ff6a5a"]),
  maestroglade: (x, N, q) => grassGround(x, N, q, "#4a5a52", ["rgba(98,148,102,.6)", "rgba(74,116,88,.65)"], ["#ffd86a", "#fff6e0"]),
};
