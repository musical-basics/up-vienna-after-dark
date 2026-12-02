// LAMPLIT TOYS, places 16 to 23: Imperial Library, Schonbrunn Gloriette,
// The Catacombs, Midnight Naschmarkt, Carousel Plaza, Danube Pier, Riding Hall,
// and Glass Palm House. Merged into toys-places.js.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";

const GOLD = "#f2bd3f", LIT = ["#ffd27a", "#ffbf5e", "#ffe0a0"], OFF = "#12142e";
const candle = (s, x, y, z, col = "#ff8a5a", k = 1) => {
  s.cyl(col, [x, y, z], [x, y + 0.16 * k, z], 0.045 * k, 0.04 * k, { seg: 8, glow: true });
  s.cone("#fff2c0", [x, y + 0.16 * k, z], [x, y + 0.27 * k, z], 0.028 * k, { seg: 6, glow: true });
};
const stoneWall = (s, q, x0, x1, y0, y1, z, d, a, b) => {
  s.box(a, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, d);
  for (let y = y0 + 0.14; y < y1 - 0.1; y += 0.28)
    for (let x = x0 + 0.22 + ((Math.round(y * 7)) % 2) * 0.14; x < x1 - 0.18; x += 0.44)
      if (q() < 0.72) s.box(q() < 0.5 ? b : mix(a, "#10122e", 0.24), x, y, z + d / 2, 0.36, 0.2, 0.04);
};
const stripes = (s, cols, a, b, y, z, d, drop = 0.18) => {
  const n = Math.max(4, Math.round((b - a) / 0.28)), w = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * w;
    s.box(cols[i % cols.length], x, y, z, w, 0.05, d, { r: [0.16, 0, 0] });
    s.box(cols[i % cols.length], x, y - drop * 0.5 - d * 0.08, z + d / 2, w, drop, 0.04);
  }
};
const statue = (s, x, y, z, k = 1, col = "#dcd6c8") => {
  s.box("#9e988c", x, y + 0.3 * k, z, 0.54 * k, 0.6 * k, 0.48 * k);
  s.box("#b8b2a6", x, y + 0.62 * k, z, 0.64 * k, 0.08 * k, 0.58 * k);
  s.lathe(col, [[0.001, 0], [0.22, 0], [0.16, 0.3], [0.12, 0.55], [0.18, 0.7], [0.07, 0.82], [0.001, 0.84]].map(([a, b]) => [a * k, b * k]), { p: [x, y + 0.66 * k, z], seg: 14 });
  s.ball(col, x, y + 1.6 * k, z, 0.13 * k);
};

export const PLACES3 = {
  /* --------------------------------------------------- 16: The Imperial Library */
  library: {
    fog: "#241720", ground: "#9a7c62", sky: [[0, "#160c14"], [0.5, "#261520"], [1, "#361e2b"]], halo: "#ffd890", inside: true, hung: true, ledge: ["#5e3828", "#744834", "#d8b262"],
    build(s, pl, q, { L, under }) {
      const bookCols = ["#8c2e3e", "#2b6052", "#344e88", "#b47c2a", "#6e3f78", "#a84a2a", "#d8c49a"];
      // towering arched mahogany walls & gallery cornice
      s.box("#3d2224", L / 2, 3.5, -6.5, L, 7.0, 0.3);
      s.box("#d8b262", L / 2, 2.75, -6.32, L, 0.14, 0.22);
      s.box("#d8b262", L / 2, 5.5, -6.28, L, 0.2, 0.26);
      // tall marble Corinthian columns and arched alcoves filled with gilded books
      for (let x = 1.1; x < L; x += 4.4) {
        s.cyl("#efe4ce", [x, 0, -5.9], [x, 5.4, -5.9], 0.26, 0.22, { seg: 14 });
        s.cyl(GOLD, [x, 0, -5.9], [x, 0.32, -5.9], 0.34, 0.3, { seg: 14 });
        s.cyl(GOLD, [x, 5.2, -5.9], [x, 5.48, -5.9], 0.32, 0.36, { seg: 14 });
        const bx = x + 2.2;
        if (bx < L - 0.5) {
          s.box("#241216", bx, 2.7, -6.28, 3.3, 5.0, 0.16);
          for (let sh = 0; sh < 7; sh++) {
            const sy = 0.55 + sh * 0.68;
            s.box("#6e422e", bx, sy, -6.12, 3.2, 0.06, 0.28);
            for (let bx2 = bx - 1.45; bx2 < bx + 1.42; bx2 += 0.18) {
              const bh = 0.36 + q() * 0.22;
              s.box(bookCols[Math.floor(q() * bookCols.length)], bx2, sy + 0.03 + bh / 2, -6.1, 0.14, bh, 0.18);
            }
          }
          // upper reading gallery rose glow
          s.cyl("#ffcf7a", [bx, 5.95, -6.22], [bx, 5.95, -6.16], 0.55, 0.55, { seg: 20, glow: true });
          s.ring(GOLD, bx, 5.95, -6.14, 0.56, 0.05);
          // leaning wooden library ladder
          if (q() < 0.75) {
            const lx = bx + (q() - 0.5) * 1.4;
            for (const d of [-0.14, 0.14]) s.cyl("#9c683e", [lx + d, 0, -5.6], [lx + d, 4.4, -5.95], 0.028);
            for (let r = 0; r < 10; r++) s.cyl("#845430", [lx - 0.14, 0.4 + r * 0.4, -5.64 - r * 0.035], [lx + 0.14, 0.4 + r * 0.4, -5.64 - r * 0.035], 0.02);
          }
        }
      }
      // reading desks with emerald banker lamps & brass globes in clearings
      for (const tx of [1.1, 9.2, 17.6, 25.4]) {
        if (under(tx, -0.4)) continue;
        s.box("#5e3828", tx, 0.42, -4.15, 1.3, 0.08, 0.66);
        for (const dx of [-0.54, 0.54]) for (const dz of [-0.24, 0.24]) s.box("#4a281c", tx + dx, 0.21, -4.15 + dz, 0.08, 0.42, 0.08);
        s.box("#f6ead0", tx - 0.24, 0.48, -4.12, 0.36, 0.04, 0.26, { r: [0, 0.2, 0] });
        s.cyl(GOLD, [tx + 0.3, 0.46, -4.18], [tx + 0.3, 0.74, -4.18], 0.024);
        s.ball("#2c8a5a", tx + 0.3, 0.78, -4.18, [0.15, 0.09, 0.12]);
        s.ball("#fff0b8", tx + 0.3, 0.72, -4.18, 0.07, { glow: true });
      }
      // grand brass globes on pedestals
      for (const gx of [12.4, 21.8]) {
        s.box("#5e3828", gx, 0.45, -4.8, 0.6, 0.9, 0.6);
        s.ring(GOLD, gx, 1.35, -4.8, 0.44, 0.04, { r: [0, 0.3, 0.4] });
        s.ball("#4a78a8", gx, 1.35, -4.8, 0.36);
      }
      for (let k = 0; k < 28; k++) pl.box(["#f4ead2", "#e8d6b0", "#b84a48"][k % 3], q() * L, 0.015, -2.4 + q() * 5.0, 0.16, 0.014, 0.22, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      if (l.h === 1) {
        s.box(C[0], (a + b) / 2, y / 2, (zb + zf) / 2 - 0.04, b - a, y - 0.06, zd - 0.08);
        for (let x = a + 0.2; x < b - 0.15; x += 0.22) {
          s.box(["#8c2e3e", "#2b6052", "#b47c2a", "#344e88"][Math.floor(q() * 4)], x, y * 0.46, zf - 0.02, 0.16, y * 0.66, 0.06);
        }
        slab(a - 0.04, b + 0.04, y, C[2], 0.11);
      } else {
        for (let x = a + 0.12; x <= b; x += (b - a - 0.24) / 3) s.cyl(C[2], [x, y0, zf - 0.12], [x, y, zf - 0.12], 0.055);
        s.box(C[1], (a + b) / 2, (y0 + y) / 2, zb + 0.12, b - a, y - y0, 0.16);
        for (let x = a + 0.45; x < b - 0.25; x += 0.9) s.ball("#ffcf7a", x, (y0 + y) / 2 + 0.08, zb + 0.24, 0.08, { glow: true });
        slab(a - 0.05, b + 0.05, y, C[2], 0.1);
      }
    },
    live(group) {
      const c = new Solid();
      c.cyl(GOLD, [0, 0, 0], [0, 3.6, 0], 0.03);
      c.ring(GOLD, 0, -0.1, 0, 1.0, 0.05, { r: [PI / 2, 0, 0] });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU, x = Math.cos(a) * 1.0, z = Math.sin(a) * 1.0;
        c.cyl("#fff6e0", [x, -0.1, z], [x, 0.1, z], 0.035);
        c.cone("#ffe9a0", [x, 0.1, z], [x, 0.26, z], 0.05, { seg: 6, glow: true });
      }
      const mats = [toon({ color: "#e6c88a" }), outline("#1a0c10", 0.025), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })];
      const geo = weld(c.l), gl = weld(c.glow), gs = [];
      for (const x of [6.5, 19.5]) {
        const g = new T.Group();
        g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1]), new T.Mesh(gl, mats[2]));
        g.position.set(x, 5.2, -3.9); g.userData.x = x; group.add(g); gs.push(g);
      }
      return (f, cx, LEN) => {
        for (const g of gs) {
          g.position.x = Math.round((cx - g.userData.x) / LEN) * LEN + g.userData.x;
          g.rotation.y = f.t * 0.12 + g.userData.x;
        }
      };
    },
  },

  /* --------------------------------------------------- 17: Schonbrunn Gloriette */
  gloriette: {
    fog: "#24366e", ground: "#a4acbc", sky: [[0, "#07102c"], [0.45, "#182e66"], [0.8, "#3e5fa2"], [1, "#8298ca"]], halo: "#ffe4a8", ledge: ["#bdb4a0", "#d4cbb8", "#efe7d6"], bare: true, city: false, near: "#2f4e48",
    build(s, pl, q, { L, under }) {
      // grand limestone terrace balustrade & neoclassical colonnade
      s.box("#d8cfb8", L / 2, 0.32, -6.6, L, 0.64, 1.4);
      s.box("#ece4d2", L / 2, 4.9, -6.5, L, 0.55, 1.3);
      s.box("#d8cfb8", L / 2, 5.45, -6.5, L, 0.35, 1.1);
      for (let x = 0.7; x < L; x += 2.2) {
        s.cyl("#ebe2ce", [x, 0.64, -6.2], [x, 4.65, -6.2], 0.24, 0.2, { seg: 14 });
        s.cyl(GOLD, [x, 4.5, -6.2], [x, 4.68, -6.2], 0.29, 0.34, { seg: 12 });
        if (x + 2.2 < L) {
          s.add(new T.TorusGeometry(0.96, 0.18, 8, 18, PI), "#dfd5c0", { p: [x + 1.1, 3.6, -6.2] });
          s.box("#ffcf7a", x + 1.1, 2.3, -6.55, 1.3, 2.4, 0.04, { glow: true });
        }
        // roof balustrade finials
        s.box("#c8bfa8", x, 5.85, -6.1, 0.32, 0.45, 0.32);
        s.ball(GOLD, x, 6.18, -6.1, 0.14);
      }
      // central imperial attic & eagle crest
      const CX = 13.2;
      s.box("#e6dcc6", CX, 6.2, -6.35, 4.6, 1.4, 1.2);
      s.star(GOLD, CX, 6.3, -5.7, 0.48, 0.12);
      // reflecting pool behind the balustrade
      s.box("#223a70", L / 2, -0.3, -12.5, L, 0.1, 10.5);
      for (let k = 0; k < 44; k++) s.box(["#6e8ec4", "#98b4e6", "#ffe4a8"][k % 3], q() * L, -0.23, -8.2 - q() * 8.5, 0.8 + q() * 1.4, 0.01, 0.06);
      // distant hills & cypresses
      for (let x = 1.4; x < L; x += 4.4) {
        if (!under(x, -0.4)) statue(s, x, 0, -4.4, 1.05, "#ece4d2");
        s.cone("#1d4a3c", [x + 1.1, 0.6, -7.8], [x + 1.1, 4.0, -7.8], 0.55, { seg: 10 });
      }
      for (let k = 0; k < 24; k++) pl.ball("#c8d0dc", q() * L, 0.008, -2.4 + q() * 5.0, [0.22 + q() * 0.3, 0.015, 0.18]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      if (l.h === 1) {
        stoneWall(s, q, a, b, 0, y - 0.08, (zb + zf) / 2 - 0.04, zd - 0.1, C[0], C[1]);
        for (let x = a + 0.6; x < b - 0.4; x += 1.2) {
          s.add(new T.TorusGeometry(0.28, 0.05, 6, 14, PI), C[2], { p: [x, 0.42, zf - 0.02] });
          s.box("#1a2244", x, 0.24, zf - 0.04, 0.52, 0.36, 0.03);
        }
        slab(a - 0.05, b + 0.05, y, C[2], 0.12);
      } else {
        for (let x = a + 0.15; x <= b; x += (b - a - 0.3) / 4) s.cyl(C[2], [x, y0, zf - 0.14], [x, y, zf - 0.14], 0.075, 0.065, { seg: 10 });
        s.box(C[1], (a + b) / 2, (y0 + y) / 2, zb + 0.12, b - a, y - y0, 0.18);
        slab(a - 0.05, b + 0.05, y, C[2], 0.12);
      }
    },
    live(group) {
      const m = new Solid();
      for (let i = 0; i < 6; i++) m.ball("#fff0b8", i * 4.2, 0.06, -9.2 - (i % 3) * 1.4, [0.55, 0.02, 0.12], { glow: true });
      const g = new T.Group();
      g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      group.add(g);
      return (f, cx) => { g.position.x = Math.round(cx / 8) * 8 + Math.sin(f.t * 0.8) * 0.35; };
    },
  },

  /* --------------------------------------------------- 18: The Catacombs */
  catacombs: {
    fog: "#181428", ground: "#605e70", sky: [[0, "#090714"], [0.5, "#141024"], [1, "#201832"]], halo: "#ff9858", inside: true, hung: true, ledge: ["#4c4a60", "#605e76", "#8c8aa2"],
    build(s, pl, q, { L, under }) {
      // vaulted stone ribs & dark burial arches
      s.box("#282438", L / 2, 3.6, -6.5, L, 7.2, 0.35);
      for (let x = 0.6; x < L; x += 3.3) {
        s.box("#4e4c64", x, 3.2, -6.0, 0.68, 6.4, 0.65);
        if (x + 3.3 < L) {
          s.add(new T.TorusGeometry(1.5, 0.22, 8, 18, PI), "#5a5872", { p: [x + 1.65, 3.5, -5.9] });
          s.box("#120f1e", x + 1.65, 1.55, -6.2, 2.3, 2.8, 0.12);
          // iron crypt gate bars
          for (let gx = -0.8; gx <= 0.8; gx += 0.4) s.cyl("#242030", [x + 1.65 + gx, 0.2, -6.05], [x + 1.65 + gx, 2.8, -6.05], 0.024);
          // stacked toy skulls & bones in niche
          for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
            const sx = x + 0.85 + col * 0.4, sy = 0.55 + row * 0.34;
            s.ball("#dfd5be", sx, sy, -6.1, 0.11);
            s.box("#201828", sx - 0.04, sy + 0.01, -5.99, 0.03, 0.03, 0.02);
            s.box("#201828", sx + 0.04, sy + 0.01, -5.99, 0.03, 0.03, 0.02);
          }
        }
        // iron torch sconce
        s.cyl("#2a2434", [x, 1.8, -5.65], [x, 2.3, -5.48], 0.035);
        s.cone("#ff8a3a", [x, 2.3, -5.48], [x, 2.68, -5.48], 0.11, { seg: 8, glow: true });
      }
      // stone sarcophagi and altar candles
      for (const sx of [2.1, 10.2, 18.8, 25.0]) {
        if (under(sx, -0.3)) continue;
        s.box("#68667e", sx, 0.36, -4.25, 1.4, 0.62, 0.66);
        s.box("#7c7a94", sx, 0.72, -4.25, 1.5, 0.12, 0.74);
        candle(s, sx - 0.45, 0.78, -4.12, "#ffb468", 1.1);
        candle(s, sx + 0.45, 0.78, -4.12, "#ffb468", 1.1);
      }
      for (let k = 0; k < 30; k++) pl.ball("#6f6d82", q() * L, 0.01, -2.3 + q() * 5.0, [0.16 + q() * 0.2, 0.02, 0.14]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      stoneWall(s, q, a, b, y0, y - 0.06, (zb + zf) / 2 - 0.04, zd - 0.08, C[0], C[1]);
      for (let x = a + 0.7; x < b - 0.5; x += 1.4) {
        s.box("#181428", x, (y0 + y) / 2 - 0.06, zf - 0.02, 0.44, 0.54, 0.04);
        candle(s, x, y0 + 0.06, zf + 0.02, "#ff8a5a", 0.9);
      }
      slab(a - 0.05, b + 0.05, y, C[2], 0.12);
    },
    live(group) {
      const w = new Solid();
      for (const [x, y] of [[4.5, 2.0], [13.5, 2.5], [22.5, 1.8]]) w.ball("#8ff0d4", x, y, -4.6, 0.12, { glow: true });
      const g = new T.Group();
      g.add(new T.Mesh(weld(w.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      group.add(g);
      return (f, cx, LEN) => {
        g.position.x = Math.floor(cx / LEN) * LEN;
        g.position.y = Math.sin(f.t * 1.9) * 0.24;
      };
    },
  },

  /* --------------------------------------------------- 19: The Midnight Naschmarkt */
  naschmarkt: {
    fog: "#2a1b46", ground: "#7e6b82", sky: [[0, "#070620"], [0.45, "#191246"], [0.8, "#462464"], [1, "#7c4270"]], halo: "#ffbe70", ledge: ["#6b4a34", "#845c42", "#e2cca8"],
    build(s, pl, q, { house, L, under }) {
      const cols = ["#6e4c70", "#465e84", "#8a5a44", "#3b6e66", "#7a526c"];
      for (let x = 0, i = 0; x < L - 0.5; i++) {
        const w = Math.min(L - x, 2.8 + q() * 1.2);
        house(s, q, x + w / 2, -6.8, w - 0.06, 2.8 + q() * 1.1, 1.9, cols[i % 5], { lit: 0.48 });
        x += w;
      }
      // Secessionist emerald-and-gold iron market pavilion arches
      for (let x = 2.2; x < L; x += 6.6) {
        s.cyl("#2c6a5c", [x, 0, -5.2], [x, 3.8, -5.2], 0.08);
        s.add(new T.TorusGeometry(1.7, 0.07, 6, 18, PI), "#2c6a5c", { p: [x + 1.65, 3.8, -5.2] });
        s.ball(GOLD, x, 3.9, -5.2, 0.14);
      }
      // vibrant spice stalls with striped awnings & glowing lanterns
      const palettes = [["#c8415a", "#f4ead2"], ["#2f8a74", "#f4ead2"], ["#d98a2e", "#f4ead2"], ["#6e4ac0", "#f4ead2"]];
      for (let k = 0; k < 4; k++) {
        const sx = [1.4, 9.2, 17.2, 25.0][k];
        if (under(sx, -0.3)) continue;
        for (const d of [-0.75, 0.75]) s.cyl("#7a5030", [sx + d, 0, -4.0], [sx + d, 1.55, -4.0], 0.045);
        stripes(s, palettes[k], sx - 0.95, sx + 0.95, 1.62, -4.35, 1.05, 0.18);
        s.box("#6b4630", sx, 0.3, -4.1, 1.5, 0.6, 0.54);
        // colorful spice cones (turmeric, paprika, saffron, sumac)
        for (let m = 0; m < 4; m++) {
          const sp = ["#e6b832", "#d64228", "#f07c2c", "#962e58"][(k + m) % 4];
          s.cone(sp, [sx - 0.54 + m * 0.36, 0.62, -4.02], [sx - 0.54 + m * 0.36, 0.94, -4.02], 0.14, { seg: 10 });
        }
        s.ball("#ffcf7a", sx - 0.55, 1.32, -3.76, 0.11, { glow: true });
        s.ball("#ff8a5a", sx + 0.55, 1.32, -3.76, 0.11, { glow: true });
      }
      for (let k = 0; k < 28; k++) pl.box(["#e6b832", "#d64228", "#9ad05a"][k % 3], q() * L, 0.015, -2.4 + q() * 5.0, 0.12, 0.012, 0.09, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B, cols = [["#c8415a", "#f4ead2"], ["#2f8a74", "#f4ead2"], ["#d98a2e", "#f4ead2"]][k % 3];
      for (let x = a + 0.12; x <= b; x += (b - a - 0.24) / Math.max(2, Math.round((b - a) / 1.5))) {
        s.cyl(C[0], [x, y0, zf - 0.08], [x, y, zf - 0.08], 0.05);
      }
      if (l.h === 1) {
        s.box(C[1], (a + b) / 2, 0.28, (zf + zb) / 2, b - a - 0.16, 0.56, zd - 0.16);
        stripes(s, cols, a - 0.06, b + 0.06, y - 0.04, (zf + zb) / 2, zd + 0.12, 0.16);
      } else {
        s.box("#2c6a5c", (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.1);
        for (let x = a + 0.4; x < b; x += 0.8) s.ball("#ffcf7a", x, y - 0.2, zf + 0.04, 0.07, { glow: true });
      }
      slab(a - 0.08, b + 0.08, y + 0.02, C[2], 0.06);
    },
    live(group) {
      const m = new Solid();
      for (let i = 0; i < 8; i++) m.ball(i % 2 ? "#ffcf7a" : "#ff8a6a", i * 3.3 + 1.5, 3.1 + Math.sin(i) * 0.2, -3.5, 0.14, { glow: true });
      const g = new T.Group();
      g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      group.add(g);
      return (f, cx, LEN) => { g.position.x = Math.floor(cx / LEN) * LEN; g.position.y = Math.sin(f.t * 1.4) * 0.08; };
    },
  },

  /* --------------------------------------------------- 20: The Carousel Plaza (Boss: Carousel Baron) */
  carousel: {
    fog: "#2c164a", ground: "#8e6f98", sky: [[0, "#0a0424"], [0.45, "#220e4e"], [0.8, "#5c206a"], [1, "#9a467a"]], halo: "#ffc4d8", ledge: ["#7e3456", "#98446a", "#f2bd3f"],
    build(s, pl, q, { L, under }) {
      // illuminated grand carnival colonnade & kiosk pavilions
      for (let x = 0.8; x < L; x += 4.4) {
        s.cyl("#f4e6d2", [x, 0, -5.8], [x, 4.2, -5.8], 0.18, 0.15, { seg: 12 });
        s.ball(GOLD, x, 4.35, -5.8, 0.2);
        if (x + 4.4 < L) {
          s.add(new T.TorusGeometry(2.0, 0.12, 6, 18, PI), "#c8415a", { p: [x + 2.2, 4.1, -5.8] });
          for (let b = 0; b < 7; b++) {
            const ang = (b / 6) * PI;
            s.ball(b % 2 ? "#ffd27a" : "#ff9ab0", x + 2.2 + Math.cos(ang) * 2.0, 4.1 + Math.sin(ang) * 2.0, -5.68, 0.08, { glow: true });
          }
        }
      }
      // static carousel pavilion base & ornate canopy in the plaza center
      const CX = 13.2, CZ = -10.5;
      s.cyl("#7e3456", [CX, 0, CZ], [CX, 0.5, CZ], 3.8, 3.8, { seg: 28 });
      s.ring(GOLD, CX, 0.5, CZ, 3.8, 0.08, { r: [PI / 2, 0, 0] });
      s.cyl("#f4e6d2", [CX, 0.5, CZ], [CX, 4.6, CZ], 0.7, 0.6, { seg: 18 });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        s.add(new T.ConeGeometry(4.2, 2.0, 14, 1, true, a, TAU / 14), i % 2 ? "#c8415a" : "#f4e6d2", { p: [CX, 5.7, CZ] });
        s.ball(i % 2 ? "#ffd27a" : "#7be3ff", CX + Math.cos(a) * 4.1, 4.7, CZ + Math.sin(a) * 4.1, 0.12, { glow: true });
      }
      s.cyl(GOLD, [CX, 4.5, CZ], [CX, 4.9, CZ], 4.25, 4.25, { seg: 28 });
      s.ball(GOLD, CX, 6.9, CZ, 0.28);
      // ticket booths & popcorn carts
      for (const bx of [2.4, 23.6]) {
        if (under(bx, -0.3)) continue;
        s.box("#98446a", bx, 0.9, -4.4, 1.3, 1.8, 0.9);
        s.box("#ffcf7a", bx, 1.1, -3.92, 0.74, 0.56, 0.05, { glow: true });
        stripes(s, ["#ffd24a", "#c8415a"], bx - 0.8, bx + 0.8, 1.88, -4.3, 1.1, 0.18);
      }
      for (let k = 0; k < 48; k++) pl.box(["#ff8fb1", "#ffd24a", "#7be3ff", "#a4dd55"][k % 4], q() * L, 0.015, -2.5 + q() * 5.2, 0.09, 0.012, 0.06, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      for (let x = a; x < b - 0.06; x += 0.34) s.box(Math.round((x - a) / 0.34) % 2 ? C[0] : "#f4e6d2", x + 0.17, (y0 + y) / 2, zf - 0.06, 0.34, y - y0, 0.08);
      s.box(mix(C[0], "#14081c", 0.5), (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.05, b - a, y - y0, zd - 0.1);
      for (let x = a + 0.25; x < b; x += 0.45) s.ball("#ffd27a", x, y - 0.12, zf + 0.03, 0.055, { glow: true });
      slab(a - 0.05, b + 0.05, y, C[2], 0.12);
    },
    live(group) {
      const m = new Solid();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU, x = Math.cos(a) * 2.8, z = Math.sin(a) * 2.8, hy = 1.6 + (i % 2) * 0.4;
        m.cyl(GOLD, [x, 0.5, z], [x, 4.5, z], 0.045);
        const hc = ["#f4ead2", "#ff8fb1", "#7be3ff", "#ffd24a"][i % 4];
        m.pill(hc, [x - 0.3, hy, z], [x + 0.3, hy, z], 0.18);
        m.ball(hc, x + 0.45, hy + 0.35, z, 0.14);
        m.ball("#c8323f", x, hy + 0.18, z, [0.14, 0.07, 0.14]);
      }
      const mats = [toon({ color: "#f0dce8" }), outline("#12061c", 0.028)];
      const g = new T.Group(), geo = weld(m.l);
      g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1]));
      g.position.set(13.2, 0, -10.5);
      group.add(g);
      return (f, cx, LEN) => {
        g.position.x = Math.floor((cx - 4) / LEN + 0.5) * LEN + 13.2;
        g.rotation.y = f.t * 0.45;
      };
    },
  },

  /* --------------------------------------------------- 21: The Danube Pier */
  harbor: {
    fog: "#1d2d56", ground: "#6f6058", sky: [[0, "#060e28"], [0.45, "#112456"], [0.8, "#294c82"], [1, "#5c7ca8"]], halo: "#ffdca0", ledge: ["#5e4434", "#745440", "#a8825e"], bare: true, city: false, near: "#24365a",
    build(s, pl, q, { house, L, under }) {
      // Danube dark waters behind pier
      s.box("#1a325c", L / 2, -0.8, -13, L, 0.1, 18);
      for (let k = 0; k < 56; k++) s.box(["#4a6ea4", "#7498cc", "#ffe0a0"][k % 3], q() * L, -0.73, -5.2 - q() * 14, 0.7 + q() * 1.6, 0.01, 0.06);
      // heavy timber pier edge & iron mooring bollards with coiled ropes
      s.box("#4a3428", L / 2, 0.16, -4.5, L, 0.32, 0.7);
      for (let x = 1.0; x < L; x += 4.2) {
        if (under(x, -0.3)) continue;
        s.cyl("#2c3448", [x, 0.3, -4.3], [x, 0.76, -4.3], 0.13, 0.11, { seg: 12 });
        s.ball("#3a4258", x, 0.8, -4.3, 0.14);
        s.ring("#b89c70", x, 0.42, -4.3, 0.2, 0.04, { r: [PI / 2, 0, 0] });
      }
      // tall wooden cargo crane & crates
      const KX = 18.6;
      s.box("#5e4230", KX, 1.8, -5.2, 0.5, 3.6, 0.5);
      s.cyl("#745440", [KX, 3.2, -5.2], [KX - 2.6, 5.2, -5.6], 0.1);
      s.cyl("#242a3a", [KX - 2.6, 5.2, -5.6], [KX - 2.6, 2.5, -5.6], 0.02);
      s.box("#a4784a", KX - 2.6, 2.2, -5.6, 0.7, 0.7, 0.7);
      // far bank Vienna warehouses & steeple
      for (let x = 0; x < L - 0.5; x += 2.6) house(s, q, x + 1.3, -19.5, 2.4, 1.4 + q() * 1.4, 1.4, mix("#4a5882", "#6a5c78", q()), { lit: 0.48, roof: "#2c345c", plain: true });
      for (let k = 0; k < 24; k++) pl.box("#5e4434", q() * L, 0.008, -2.3 + q() * 5.0, 0.18, 0.01, 0.12, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      for (let x = a + 0.14; x <= b; x += (b - a - 0.28) / Math.max(2, Math.round((b - a) / 1.5))) {
        for (const z of [zb + 0.12, zf - 0.12]) s.cyl(C[0], [x, y0, z], [x, y, z], 0.075);
      }
      s.box(C[1], (a + b) / 2, y - 0.06, (zf + zb) / 2, b - a, 0.12, zd + 0.06);
      slab(a - 0.04, b + 0.04, y, C[2], 0.09);
      if (l.h === 1) s.box("#8a6440", (a + b) / 2 - 0.4, 0.28, (zf + zb) / 2, 0.55, 0.55, 0.55);
    },
    live(group) {
      // Danube steamboat gliding past
      const b = new Solid();
      b.box("#3b2628", 0, 0.2, 0, 4.4, 0.7, 1.1);
      b.box("#f4ead8", 0, 0.8, 0, 2.8, 0.65, 0.9);
      for (const px of [-0.9, -0.3, 0.3, 0.9]) b.box("#ffcf7a", px, 0.85, 0.47, 0.32, 0.3, 0.04, { glow: true });
      b.cyl("#2a2638", [0.4, 1.1, 0], [0.4, 2.1, 0], 0.16, 0.14);
      b.cyl("#c8415a", [0.4, 1.75, 0], [0.4, 1.95, 0], 0.17, 0.16);
      b.ball("#ffe0a0", -2.1, 0.7, 0, 0.16, { glow: true });
      const g = new T.Group(), geo = weld(b.l);
      g.add(new T.Mesh(geo, toon({ color: "#b8c0da" })), new T.Mesh(geo, outline("#0a102a", 0.028)), new T.Mesh(weld(b.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      g.position.set(0, -0.6, -9.2);
      group.add(g);
      return (f, cx) => {
        const W = 44, x = ((f.t * 0.45 + 6) % W) - W / 2;
        g.position.x = Math.round((cx - x) / W) * W + x;
        g.position.y = -0.62 + Math.sin(f.t * 1.1) * 0.06;
      };
    },
  },

  /* --------------------------------------------------- 22: The Riding Hall */
  ridinghall: {
    fog: "#2d2438", ground: "#b69c7c", sky: [[0, "#1c1526"], [0.5, "#2a2034"], [1, "#3c2e44"]], halo: "#ffe8b4", inside: true, hung: true, ledge: ["#a89e94", "#c8beb2", "#f2e8d6"],
    build(s, pl, q, { L }) {
      // grand baroque ivory-and-gold two-story arena arcades
      s.box("#e4dcca", L / 2, 3.6, -6.5, L, 7.2, 0.3);
      s.box(GOLD, L / 2, 3.15, -6.28, L, 0.16, 0.2);
      s.box(GOLD, L / 2, 5.7, -6.28, L, 0.2, 0.24);
      for (let x = 1.1; x < L; x += 4.4) {
        s.cyl("#f6efe0", [x, 0, -5.95], [x, 5.6, -5.95], 0.28, 0.24, { seg: 14 });
        s.cyl(GOLD, [x, 5.4, -5.95], [x, 5.7, -5.95], 0.34, 0.38, { seg: 12 });
        if (x + 4.4 < L) {
          const mx = x + 2.2;
          // lower & upper royal loge arches with crimson drapes
          s.box("#8a1e34", mx, 1.4, -6.28, 3.2, 2.5, 0.1);
          s.add(new T.TorusGeometry(1.4, 0.18, 8, 18, PI), "#f4ecdc", { p: [mx, 2.0, -6.08] });
          s.box("#ffcf7a", mx, 4.45, -6.28, 2.2, 1.6, 0.06, { glow: true });
          s.box(GOLD, mx, 3.35, -5.95, 3.3, 0.32, 0.16);
        }
      }
      // low red-velvet equestrian arena barrier along the back edge
      s.box("#94243a", L / 2, 0.42, -3.95, L, 0.64, 0.18);
      s.box(GOLD, L / 2, 0.78, -3.95, L, 0.1, 0.24);
      for (let k = 0; k < 28; k++) pl.ball("#c6aa88", q() * L, 0.008, -2.4 + q() * 5.0, [0.22 + q() * 0.24, 0.015, 0.12]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      for (let x = a + 0.15; x <= b; x += (b - a - 0.3) / 3) s.cyl(C[2], [x, y0, zf - 0.1], [x, y, zf - 0.1], 0.08);
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, zb + 0.12, b - a, y - y0, 0.16);
      s.box("#94243a", (a + b) / 2, y - 0.14, zf + 0.02, b - a, 0.2, 0.08);
      slab(a - 0.05, b + 0.05, y, C[2], 0.11);
    },
    live(group) {
      const c = new Solid();
      c.cyl(GOLD, [0, 0, 0], [0, 3.2, 0], 0.03);
      c.ring(GOLD, 0, 0, 0, 1.2, 0.05, { r: [PI / 2, 0, 0] });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        c.cone("#ffe9a0", [Math.cos(a) * 1.2, 0.1, Math.sin(a) * 1.2], [Math.cos(a) * 1.2, 0.3, Math.sin(a) * 1.2], 0.05, { seg: 6, glow: true });
      }
      const mats = [toon({ color: "#eee2c8" }), outline("#1a101c", 0.025), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })];
      const geo = weld(c.l), gl = weld(c.glow), gs = [];
      for (const x of [7.0, 20.0]) {
        const g = new T.Group();
        g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1]), new T.Mesh(gl, mats[2]));
        g.position.set(x, 5.4, -4.0); g.userData.x = x; group.add(g); gs.push(g);
      }
      return (f, cx, LEN) => {
        for (const g of gs) {
          g.position.x = Math.round((cx - g.userData.x) / LEN) * LEN + g.userData.x;
          g.rotation.z = Math.sin(f.t * 0.9 + g.userData.x) * 0.04;
        }
      };
    },
  },

  /* --------------------------------------------------- 23: The Glass Palm House */
  palmhouse: {
    fog: "#183e48", ground: "#6d887b", sky: [[0, "#06182a"], [0.45, "#0e3046"], [0.8, "#1e5468"], [1, "#488488"]], halo: "#b8f6dc", bare: true, city: false, ledge: ["#2d5e5c", "#3a7874", "#98d4c4"],
    build(s, pl, q, { L, under }) {
      // sweeping cast-iron glasshouse ribs & glowing sky panes
      for (let x = 0.8; x < L; x += 3.2) {
        s.cyl("#244c4c", [x, 0, -6.2], [x, 4.4, -6.2], 0.1);
        s.add(new T.TorusGeometry(3.2, 0.08, 6, 20, PI), "#2c5a5a", { p: [x, 4.4, -6.2], r: [0, PI / 2, 0] });
        s.box("#8ad8d0", x + 1.6, 2.8, -6.35, 2.9, 5.2, 0.04);
      }
      s.box("#244c4c", L / 2, 4.4, -6.2, L, 0.14, 0.18);
      s.box("#244c4c", L / 2, 2.2, -6.2, L, 0.1, 0.14);
      // towering conservatory palm trees & terracotta pots
      for (const px of [1.8, 6.2, 11.4, 15.8, 21.2, 25.0]) {
        if (under(px, -0.3)) continue;
        s.cyl("#b05a46", [px, 0, -4.6], [px, 0.5, -4.6], 0.24, 0.3, { seg: 12 });
        const h = 2.6 + q() * 1.4;
        s.cyl("#5c4434", [px, 0.45, -4.6], [px + (q() - 0.5) * 0.2, h, -4.6], 0.14, 0.08, { seg: 8 });
        for (let f = 0; f < 7; f++) {
          const a = (f / 7) * TAU;
          s.cone("#388856", [px, h, -4.6], [px + Math.cos(a) * 1.35, h - 0.35, -4.6 + Math.sin(a) * 0.9], 0.36, { seg: 6 });
        }
        // glowing orchid blooms
        s.ball(["#ff8fc0", "#ffd27a", "#b88cff"][Math.floor(q() * 3)], px + 0.22, 0.68, -4.4, 0.1, { glow: true });
      }
      for (let k = 0; k < 34; k++) pl.ball(["#4c845c", "#34644c", "#74a878"][k % 3], q() * L, 0.01, -2.4 + q() * 5.0, [0.14 + q() * 0.18, 0.02, 0.1]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      for (let x = a + 0.12; x <= b; x += (b - a - 0.24) / 3) s.cyl(C[0], [x, y0, zf - 0.1], [x, y, zf - 0.1], 0.06);
      s.box(C[1], (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.1);
      for (let x = a + 0.35; x < b; x += 0.65) s.ball("#3f8a58", x, y0 + 0.16, zf - 0.04, [0.22, 0.14, 0.14]);
      slab(a - 0.05, b + 0.05, y, C[2], 0.1);
    },
    live(group) {
      const m = new Solid();
      for (let i = 0; i < 12; i++) m.ball(i % 2 ? "#98f4d4" : "#ffe69a", i * 2.2 + 1.0, 1.4 + (i % 4) * 0.7, -4.2 - (i % 3) * 0.5, 0.075, { glow: true });
      const g = new T.Group();
      g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      group.add(g);
      return (f, cx, LEN) => { g.position.x = Math.floor(cx / LEN) * LEN; g.position.y = Math.sin(f.t * 1.6) * 0.22; };
    },
  },
};

export const GROUND3 = {
  library: (x, N, q) => {
    x.fillStyle = "#5a3c2e"; x.fillRect(0, 0, N, N);
    const n = 8, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = (i + j) % 2 ? "#7a523e" : "#644232";
      x.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
      x.strokeStyle = "rgba(216,178,98,.25)"; x.lineWidth = 2; x.strokeRect(i * w + 5, j * w + 5, w - 10, w - 10);
    }
  },
  gloriette: (x, N, q) => {
    x.fillStyle = "#7a8298"; x.fillRect(0, 0, N, N);
    const n = 8, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = mix("#b8b2a6", "#8c90a8", ((i + j) % 2 ? 0.35 : 0.08) + q() * 0.14);
      x.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
    }
  },
  catacombs: (x, N, q) => {
    x.fillStyle = "#343242"; x.fillRect(0, 0, N, N);
    const R = 8, h = N / R;
    for (let r = 0; r < R; r++) {
      let px = -((r % 2) * 32);
      while (px < N) {
        const w = 64 + q() * 34;
        x.fillStyle = mix("#58566a", "#3f3d4e", q());
        x.fillRect(px + 2, r * h + 2, w - 4, h - 4);
        px += w;
      }
    }
  },
  naschmarkt: (x, N, q) => {
    x.fillStyle = "#483a56"; x.fillRect(0, 0, N, N);
    const R = 10, h = N / R;
    for (let r = 0; r < R; r++) {
      let px = -((r % 2) * 24);
      while (px < N) {
        const w = 44 + q() * 20;
        x.fillStyle = ["#7a5e6e", "#6e647c", "#8c685e", "#646e7a"][Math.floor(q() * 4)];
        x.beginPath(); x.roundRect(px + 2, r * h + 2, w - 4, h - 4, 8); x.fill();
        px += w;
      }
    }
  },
  carousel: (x, N, q) => {
    x.fillStyle = "#48305a"; x.fillRect(0, 0, N, N);
    const n = 8, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = (i + j) % 2 ? "#7a4c78" : "#62487a";
      x.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
      if (q() < 0.25) { x.fillStyle = "rgba(255,210,106,.24)"; x.fillRect(i * w + 10, j * w + 10, 8, 8); }
    }
  },
  harbor: (x, N, q) => {
    x.fillStyle = "#4c382c"; x.fillRect(0, 0, N, N);
    const R = 8, h = N / R;
    for (let r = 0; r < R; r++) {
      x.fillStyle = ["#6a4c3a", "#5c4132", "#745440"][r % 3];
      x.fillRect(0, r * h + 2, N, h - 4);
      for (let b = 24; b < N; b += 128) { x.fillStyle = "#222634"; x.beginPath(); x.arc(b, r * h + h / 2, 3, 0, TAU); x.fill(); }
    }
  },
  ridinghall: (x, N, q) => {
    x.fillStyle = "#b89f7e"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = i % 2 ? "rgba(255,244,220,.2)" : "rgba(120,90,60,.2)";
      x.fillRect(q() * N, q() * N, 12 + q() * 20, 3);
    }
  },
  palmhouse: (x, N, q) => {
    x.fillStyle = "#3a5650"; x.fillRect(0, 0, N, N);
    const n = 10, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = (i + j) % 2 ? "#547c70" : "#446860";
      x.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
    }
  },
};
