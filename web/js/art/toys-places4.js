// LAMPLIT TOYS, places 24 to 30: Belvedere Gardens, Grand Organ Loft,
// The Tram Depot, The Marionette Theatre, Observatory Dome, Frozen Canal,
// and Scarecrow Citadel. Merged into toys-places.js.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { mix, PI, TAU } from "./kit.js";
import { burstsBehind, burstOf, tiles3 } from "./toys-places9.js";

const GOLD = "#f2bd3f", LIT = ["#ffd27a", "#ffbf5e", "#ffe0a0"], OFF = "#12142e", SNOW = ["#e9f1ff", "#d6e4fb", "#f6faff"];
const icicles = (s, q, a, b, y, z) => {
  for (let x = a; x < b; x += 0.24 + q() * 0.22) s.cone("#cfe4ff", [x, y, z], [x, y - 0.12 - q() * 0.24, z], 0.036, { seg: 5 });
};
const stoneWall = (s, q, x0, x1, y0, y1, z, d, a, b) => {
  s.box(a, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, d);
  for (let y = y0 + 0.14; y < y1 - 0.1; y += 0.28)
    for (let x = x0 + 0.22 + ((Math.round(y * 7)) % 2) * 0.14; x < x1 - 0.18; x += 0.44)
      if (q() < 0.72) s.box(q() < 0.5 ? b : mix(a, "#10122e", 0.24), x, y, z + d / 2, 0.36, 0.2, 0.04);
};

export const PLACES4 = {
  /* --------------------------------------------------- 24: Belvedere Gardens */
  belvedere: {
    fog: "#1d2b5c", ground: "#8f948e", sky: [[0, "#060e2c"], [0.45, "#15255e"], [0.8, "#344e92"], [1, "#6c7eb8"]], halo: "#ffe4a8", bare: true, city: false, ledge: ["#b8b4ac", "#d0ccc2", "#eee8dc"], near: "#224640",
    build(s, pl, q, { L, under }) {
      // distant Belvedere baroque palace with verdigris copper mansard roofs
      s.box("#ece4cf", L / 2, 2.0, -18.5, L, 4.0, 2.2);
      s.box("#508e84", L / 2, 4.3, -18.5, L, 0.9, 2.4);
      for (let x = 0.8; x < L; x += 1.4) s.box("#ffd98a", x, 2.0, -17.35, 0.48, 1.4, 0.06, { glow: true });
      for (const dx of [L * 0.2, L * 0.5, L * 0.8]) {
        s.box("#f2ead6", dx, 4.6, -18.5, 4.4, 1.6, 2.4);
        s.ball("#508e84", dx, 5.7, -18.5, [2.2, 1.4, 1.5]);
        s.cyl(GOLD, [dx, 6.8, -18.5], [dx, 7.6, -18.5], 0.1, 0.03);
      }
      // manicured baroque yew cones, sandstone plinths & sphinx-crowned pedestals
      for (let x = 1.6; x < L; x += 4.4) {
        if (!under(x, -0.3)) {
          s.box("#d8d2c4", x, 0.45, -4.3, 0.72, 0.9, 0.52);
          s.pill("#e6e0d2", [x - 0.16, 1.05, -4.3], [x + 0.18, 1.05, -4.3], 0.14);
          s.ball("#e6e0d2", x + 0.24, 1.24, -4.3, 0.13);
        }
        for (const k of [0, 1, 2]) s.cone(["#265c42", "#2f6e4e", "#387c58"][k], [x + 2.2, 0.1 + k * 0.45, -5.6], [x + 2.2, 1.4 + k * 0.45, -5.6], 0.52 - k * 0.1, { seg: 10 });
      }
      // tiered baroque garden fountain
      const FX = 13.2;
      s.lathe("#c9c4b6", [[0.001, 0], [1.4, 0], [1.46, 0.34], [1.2, 0.36], [0.001, 0.24]], { p: [FX, 0, -5.6], seg: 28 });
      s.cyl("#7ac0e8", [FX, 0.26, -5.6], [FX, 0.3, -5.6], 1.22, 1.22, { seg: 28 });
      s.lathe("#ddd8ca", [[0.18, 0.24], [0.12, 0.9], [0.6, 1.0], [0.1, 1.1], [0.001, 1.5]], { p: [FX, 0, -5.6], seg: 20 });
      for (let k = 0; k < 28; k++) pl.ball("#c8c2b2", q() * L, 0.006, -2.4 + q() * 5.0, [0.12, 0.014, 0.1]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      for (let x = a + 0.14; x <= b; x += (b - a - 0.28) / 4) s.cyl(C[2], [x, y0, zf - 0.12], [x, y, zf - 0.12], 0.065);
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.16);
      for (let x = a + 0.5; x < b - 0.2; x += 1.0) s.box(C[1], x, (y0 + y) / 2, zf - 0.06, 0.5, (y - y0) * 0.68, 0.06);
      slab(a - 0.05, b + 0.05, y, C[2], 0.11);
    },
    live(group) {
      const m = new Solid();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        m.ball("#bfe8ff", Math.cos(a) * 0.65, 1.25, Math.sin(a) * 0.65, 0.09, { glow: true });
      }
      const g = new T.Group();
      g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      g.position.set(13.2, 0, -5.6);
      group.add(g);
      return (f, cx, LEN) => {
        g.position.x = Math.floor((cx - 4) / LEN + 0.5) * LEN + 13.2;
        g.position.y = Math.abs(Math.sin(f.t * 2.4)) * 0.22;
      };
    },
  },

  /* --------------------------------------------------- 25: The Grand Organ Loft */
  // a room: the fireworks of 25 open beyond its rose windows, not in the loft (dry: toys-weather.js keptOutside)
  organloft: {
    fog: "#241438", ground: "#7e6878", sky: [[0, "#120822"], [0.5, "#201038"], [1, "#341a4c"]], halo: "#ffd288", inside: true, dry: true, hung: true, ledge: ["#543442", "#684252", "#d8a852"],
    build(s, pl, q, { L, under }) {
      // carved dark cathedral walls & soaring pipe-organ bays
      s.box("#2e1a2e", L / 2, 3.8, -6.5, L, 7.6, 0.35);
      for (let x = 2.2; x < L; x += 6.6) {
        // carved gothic oak organ case
        s.box("#4e2c32", x, 2.7, -6.0, 4.4, 5.2, 0.55);
        s.box(GOLD, x, 0.9, -5.66, 4.5, 0.14, 0.14);
        // gleaming ranks of gold & pewter organ pipes
        for (let p = -8; p <= 8; p++) {
          const px = x + p * 0.22, h = 4.2 - Math.abs(p) * 0.22;
          s.cyl(p % 3 ? "#d8c8a8" : GOLD, [px, 1.0, -5.68], [px, 1.0 + h, -5.68], 0.085, 0.085, { seg: 10 });
          s.cone("#b89a56", [px, 1.0 + h, -5.68], [px, 1.2 + h, -5.68], 0.085, { seg: 8 });
        }
        // glowing stained-glass cathedral rose window beside each organ tower
        const rx = x + 3.3;
        if (rx < L - 0.5) {
          s.cyl("#ff9e6a", [rx, 4.6, -6.28], [rx, 4.6, -6.2], 1.15, 1.15, { seg: 20, glow: true });
          s.ring("#241428", rx, 4.6, -6.16, 1.16, 0.09);
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * PI;
            s.box("#241428", rx, 4.6, -6.15, 2.2, 0.06, 0.05, { r: [0, 0, a] });
          }
          // choir music lectern & brass candelabra
          if (!under(rx, -0.3)) {
            s.cyl(GOLD, [rx, 0, -4.3], [rx, 1.1, -4.3], 0.045);
            s.box("#543442", rx, 1.12, -4.3, 0.55, 0.36, 0.04, { r: [-0.35, 0, 0] });
            s.box("#fff6e0", rx, 1.15, -4.27, 0.44, 0.28, 0.02, { r: [-0.35, 0, 0] });
          }
        }
      }
      for (let k = 0; k < 24; k++) pl.box(["#fff6e0", "#d8a852"][k % 2], q() * L, 0.015, -2.4 + q() * 5.0, 0.14, 0.01, 0.18, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.04, b - a, y - y0, zd - 0.08);
      for (let x = a + 0.4; x < b - 0.2; x += 0.72) {
        s.box(C[1], x, (y0 + y) / 2, zf - 0.02, 0.48, (y - y0) * 0.72, 0.05);
        s.cyl(GOLD, [x, y0 + 0.1, zf + 0.04], [x, y - 0.16, zf + 0.04], 0.03);
      }
      slab(a - 0.05, b + 0.05, y, C[2], 0.11);
    },
    live(group) {
      const m = new Solid();
      for (const x of [5.5, 18.7]) m.ball("#ffd27a", x, 4.6, -5.8, 0.32, { glow: true });
      const g = new T.Group();
      g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      group.add(g);
      // the fireworks outside, seen through the rose windows (build: every 6.6 from 5.5, round 4.6 high): each burst
      // lights the glass in its own colour for a moment, its sparks behind the tracery
      const ROSES = [5.5, 12.1, 18.7, 25.3], fire = burstsBehind(group, ROSES.map((x) => [x, 3.55, 5.65]), -6.185);
      const glass = new T.InstancedMesh(new T.CircleGeometry(1.13, 24), new T.MeshBasicMaterial({ toneMapped: false }), ROSES.length * 3), base = new T.Color("#ff9e6a"), C = new T.Color(), M = new T.Matrix4();
      glass.frustumCulled = false; group.add(glass);
      return (f, cx, LEN) => {
        g.position.x = Math.floor(cx / LEN) * LEN;
        const sc = 0.92 + Math.sin(f.t * 2.1) * 0.12;
        g.scale.set(1, sc, 1);
        fire(f, cx, LEN);
        if (!(glass.visible = f.weather === "fireworks")) return;
        const x0 = tiles3(cx, LEN);
        ROSES.forEach((x, i) => { const b = burstOf(i, f.t); C.copy(base).lerp(b.col, b.on ? (1 - b.k) * 0.8 : 0); for (let c = 0; c < 3; c++) { glass.setMatrixAt(i * 3 + c, M.makeTranslation(x0 + c * LEN + x, 4.6, -6.195)); glass.setColorAt(i * 3 + c, C); } });
        glass.instanceMatrix.needsUpdate = true; glass.instanceColor.needsUpdate = true;
      };
    },
  },

  /* --------------------------------------------------- 26: The Tram Depot */
  tramdepot: {
    fog: "#221e38", ground: "#6c6a7a", sky: [[0, "#100e20"], [0.5, "#1c1a32"], [1, "#2a2644"]], halo: "#ffb868", inside: true, hung: true, ledge: ["#6a4044", "#7e4e52", "#b89072"],
    build(s, pl, q, { L, under }) {
      // brick factory arches & riveted steel trusses
      s.box("#4a2c32", L / 2, 3.6, -6.5, L, 7.2, 0.35);
      for (let x = 1.1; x < L; x += 4.4) {
        s.box("#5e363c", x, 3.4, -6.1, 0.85, 6.8, 0.5);
        if (x + 4.4 < L) {
          s.box("#ffcf7a", x + 2.2, 4.5, -6.28, 2.2, 1.5, 0.05, { glow: true });
          s.box("#242238", x + 2.2, 4.5, -6.22, 0.06, 1.5, 0.04);
          s.box("#242238", x + 2.2, 4.5, -6.22, 2.2, 0.06, 0.04);
        }
      }
      // vintage crimson-and-cream Vienna streetcars (Strassenbahn) parked inside bays
      for (const tx of [5.4, 18.6]) {
        s.box("#9e2a3c", tx, 0.95, -5.1, 4.4, 1.3, 1.3);
        s.box("#f4ead2", tx, 2.0, -5.1, 4.4, 0.95, 1.28);
        s.box("#787488", tx, 2.6, -5.1, 4.5, 0.28, 1.34);
        for (let wx = -1.6; wx <= 1.6; wx += 0.8) s.box("#ffcf7a", tx + wx, 2.02, -4.43, 0.5, 0.62, 0.04, { glow: true });
        // brass headlamp & steel pantograph on top
        s.ball("#fff0b8", tx - 2.2, 0.9, -4.7, 0.16, { glow: true });
        s.cyl("#24263a", [tx, 2.74, -5.1], [tx - 0.5, 3.55, -5.1], 0.03);
        s.cyl("#24263a", [tx, 2.74, -5.1], [tx + 0.5, 3.55, -5.1], 0.03);
        s.box("#24263a", tx, 3.55, -5.1, 1.1, 0.05, 0.45);
      }
      // overhead copper catenary wire & railway signals
      s.box("#c88a4a", L / 2, 3.6, -5.1, L, 0.04, 0.04);
      for (const sx of [11.8, 25.0]) {
        if (under(sx, -0.3)) continue;
        s.cyl("#34364a", [sx, 0, -4.3], [sx, 2.3, -4.3], 0.06);
        s.ball("#54e68a", sx, 2.35, -4.22, 0.12, { glow: true });
      }
      for (let k = 0; k < 24; k++) pl.box("#545264", q() * L, 0.008, -2.4 + q() * 5.0, 0.18, 0.01, 0.08, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      if (l.h === 1) {
        stoneWall(s, q, a, b, 0, y - 0.06, (zb + zf) / 2 - 0.04, zd - 0.08, C[0], C[1]);
        for (let x = a + 0.6; x < b; x += 1.2) s.box("#f4ead2", x, y * 0.48, zf - 0.02, 0.64, 0.46, 0.05);
        slab(a - 0.05, b + 0.05, y, C[2], 0.11);
      } else {
        for (let x = a + 0.15; x <= b; x += (b - a - 0.3) / 3) s.box("#34364a", x, (y0 + y) / 2, zf - 0.1, 0.12, y - y0, 0.12);
        s.box("#4a4c62", (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.12);
        slab(a - 0.05, b + 0.05, y, C[2], 0.1);
      }
    },
    live(group) {
      const m = new Solid();
      m.ball("#ffd27a", 5.4, 3.6, -5.1, 0.14, { glow: true });
      m.ball("#ffd27a", 18.6, 3.6, -5.1, 0.14, { glow: true });
      const g = new T.Group();
      g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      group.add(g);
      return (f, cx, LEN) => {
        g.position.x = Math.floor(cx / LEN) * LEN;
        g.visible = Math.sin(f.t * 14) > -0.2;
      };
    },
  },

  /* --------------------------------------------------- 27: The Marionette Theatre */
  theatre: {
    fog: "#2a1230", ground: "#86606c", sky: [[0, "#14061a"], [0.5, "#220a2c"], [1, "#36123e"]], halo: "#ffd090", inside: true, hung: true, ledge: ["#6e2842", "#883454", "#e4b456"],
    build(s, pl, q, { L }) {
      // crimson velvet proscenium arches & painted miniature storybook backdrops
      s.box("#240c28", L / 2, 3.6, -6.5, L, 7.2, 0.3);
      for (const SX of [6.6, 19.8]) {
        s.box("#1c2654", SX, 2.8, -6.2, 7.4, 4.6, 0.1);
        // painted moonlit castle silhouette & crescent moon on backdrop
        s.box("#2e3c78", SX - 1.4, 1.8, -6.1, 2.2, 2.4, 0.06);
        s.cone("#8c384a", [SX - 1.4, 3.0, -6.08], [SX - 1.4, 4.4, -6.08], 0.85, { seg: 8 });
        s.ball("#fff0b0", SX + 1.8, 3.9, -6.08, 0.56, { glow: true });
        // velvet curtains flanking proscenium
        for (const d of [-1, 1]) {
          for (let k = 0; k < 4; k++) s.cyl("#9c223e", [SX + d * (3.2 + k * 0.24), 0.2, -5.6], [SX + d * (3.2 + k * 0.24), 5.2, -5.6], 0.22, 0.22, { seg: 8 });
        }
        s.box(GOLD, SX, 5.25, -5.5, 8.8, 0.28, 0.26);
        // glowing shell footlights along stage apron
        for (let fx = SX - 3.0; fx <= SX + 3.0; fx += 0.85) s.ball("#fff0b8", fx, 0.22, -4.3, 0.09, { glow: true });
      }
      for (let k = 0; k < 24; k++) pl.box(["#e4b456", "#ff9ab0", "#f4ead2"][k % 3], q() * L, 0.015, -2.4 + q() * 5.0, 0.12, 0.01, 0.12, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, (zb + zf) / 2 - 0.04, b - a, y - y0, zd - 0.08);
      for (let x = a + 0.5; x < b - 0.3; x += 0.9) s.box(C[1], x, (y0 + y) / 2, zf - 0.02, 0.58, (y - y0) * 0.72, 0.06);
      slab(a - 0.05, b + 0.05, y, C[2], 0.1);
    },
    live(group) {
      // two dangling wooden marionettes on crosses
      const m = new Solid();
      for (const mx of [6.6, 19.8]) {
        m.box("#c89852", mx, 4.4, -4.8, 0.7, 0.06, 0.3);
        m.cyl("#f4e6d2", [mx - 0.22, 4.4, -4.8], [mx - 0.22, 2.7, -4.8], 0.012);
        m.cyl("#f4e6d2", [mx + 0.22, 4.4, -4.8], [mx + 0.22, 2.7, -4.8], 0.012);
        m.box("#c8415a", mx, 2.5, -4.8, 0.38, 0.52, 0.24);
        m.ball("#ffd9b8", mx, 2.95, -4.8, 0.18);
        m.cone("#3a6fc8", [mx, 3.05, -4.8], [mx, 3.5, -4.8], 0.2, { seg: 8 });
      }
      const mats = [toon({ color: "#f0d4d8" }), outline("#18061c", 0.026)];
      const g = new T.Group(), geo = weld(m.l);
      g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1]));
      group.add(g);
      return (f, cx, LEN) => {
        g.position.x = Math.floor(cx / LEN) * LEN;
        g.position.y = Math.sin(f.t * 2.2) * 0.16;
        g.rotation.z = Math.sin(f.t * 1.4) * 0.02;
      };
    },
  },

  /* --------------------------------------------------- 28: The Observatory Dome */
  observatory: {
    fog: "#16204e", ground: "#7a86a8", sky: [[0, "#03071c"], [0.4, "#0b1644"], [0.75, "#1c2e72"], [1, "#44549c"]], halo: "#b8dcff", high: true, bare: true, city: false, ledge: ["#3a4474", "#4c588e", "#a8b8dc"],
    build(s, pl, q, { L, under }) {
      // curved observatory stone gallery & brass telescope dome
      for (let x = 1.2; x < L; x += 4.4) {
        s.cyl("#4c588e", [x, 0, -5.6], [x, 3.2, -5.6], 0.18, 0.16, { seg: 12 });
        s.ring(GOLD, x, 3.3, -5.6, 0.22, 0.04, { r: [PI / 2, 0, 0] });
        if (!under(x + 2.2, -0.3) && x + 2.2 < L) {
          // glowing brass zodiac pedestal globe
          s.box("#3a4474", x + 2.2, 0.45, -4.4, 0.56, 0.9, 0.56);
          s.ball("#5488c8", x + 2.2, 1.25, -4.4, 0.34);
          s.ring(GOLD, x + 2.2, 1.25, -4.4, 0.44, 0.035, { r: [0.4, 0.2, 0.3] });
        }
      }
      // giant open observatory copper dome & brass refractor telescope
      const OX = 13.2, OZ = -10.8;
      s.cyl("#34406e", [OX, 0, OZ], [OX, 3.6, OZ], 4.2, 4.2, { seg: 28 });
      s.ball("#4a8a88", OX, 3.6, OZ, [4.2, 3.6, 3.8]);
      s.box("#070d28", OX, 5.2, OZ + 2.2, 1.4, 3.6, 2.2);
      s.cyl(GOLD, [OX - 0.5, 4.2, OZ + 1.4], [OX + 2.6, 7.6, OZ + 2.6], 0.38, 0.26, { seg: 16 });
      s.ball("#bfe8ff", OX + 2.65, 7.65, OZ + 2.65, 0.24, { glow: true });
      for (let k = 0; k < 28; k++) pl.ball("#a8b8dc", q() * L, 0.008, -2.4 + q() * 5.0, [0.1, 0.012, 0.1]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      s.box(C[0], (a + b) / 2, (y0 + y) / 2, zb + 0.1, b - a, y - y0, 0.16);
      for (let x = a + 0.2; x <= b; x += (b - a - 0.4) / 3) s.cyl(C[1], [x, y0, zf - 0.1], [x, y, zf - 0.1], 0.06);
      for (let x = a + 0.5; x < b; x += 1.0) s.ball(GOLD, x, (y0 + y) / 2 + 0.05, zb + 0.22, 0.08, { glow: true });
      slab(a - 0.05, b + 0.05, y, C[2], 0.1);
    },
    live(group) {
      // giant rotating golden planetary orrery
      const o = new Solid();
      o.ball("#ffe08a", 0, 0, 0, 0.44, { glow: true });
      o.ring(GOLD, 0, 0, 0, 1.3, 0.035, { r: [PI / 2 - 0.2, 0, 0] });
      o.ring("#8fa8dc", 0, 0, 0, 2.1, 0.035, { r: [PI / 2 + 0.15, 0, 0] });
      o.ball("#54b8e8", 1.3, 0.2, 0, 0.2);
      o.ball("#ff8a6a", -2.1, -0.2, 0, 0.24);
      const mats = [toon({ color: "#d8c088" }), outline("#060a20", 0.025), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })];
      const g = new T.Group(), geo = weld(o.l);
      g.add(new T.Mesh(geo, mats[0]), new T.Mesh(geo, mats[1]), new T.Mesh(weld(o.glow), mats[2]));
      g.position.set(13.2, 3.2, -5.8);
      group.add(g);
      return (f, cx, LEN) => {
        g.position.x = Math.floor((cx - 4) / LEN + 0.5) * LEN + 13.2;
        g.rotation.y = f.t * 0.55;
      };
    },
  },

  /* --------------------------------------------------- 29: The Frozen Canal */
  canal: {
    fog: "#243a68", ground: "#b0cce8", sky: [[0, "#061030"], [0.45, "#142a60"], [0.8, "#345698"], [1, "#7292ca"]], halo: "#d8f0ff", air: "snow", bare: true, city: false, ledge: ["#5e6e94", "#7282a8", "#dceaff"],
    build(s, pl, q, { house, L, under }) {
      // frozen canal sheet & frosted stone embankment
      s.box("#7aa8d8", L / 2, -0.7, -11.5, L, 0.1, 15);
      for (let k = 0; k < 44; k++) s.box(["#cfe8ff", "#ffffff", "#9ac4ec"][k % 3], q() * L, -0.63, -5.0 - q() * 12, 0.9 + q() * 1.6, 0.01, 0.06);
      s.box("#8292b8", L / 2, 0.26, -4.45, L, 0.52, 0.6);
      icicles(s, q, 0.2, L - 0.2, 0.04, -4.15);
      // snow-dusted footbridges arching over the canal
      for (const bx of [8.2, 21.4]) {
        s.add(new T.TorusGeometry(2.6, 0.16, 8, 20, PI), "#68789e", { p: [bx, 0.2, -6.4] });
        s.add(new T.TorusGeometry(2.74, 0.08, 6, 20, PI), SNOW[0], { p: [bx, 0.2, -6.4] });
      }
      // far bank frosted Vienna townhouses
      for (let x = 0; x < L - 0.5; x += 2.6) {
        house(s, q, x + 1.3, -17.5, 2.4, 1.8 + q() * 1.3, 1.5, mix("#5a6c9c", "#7a6a8e", q()), { lit: 0.55, roof: SNOW[0], plain: true });
      }
      for (let k = 0; k < 24; k++) pl.ball("#e2efff", q() * L, 0.01, -2.4 + q() * 5.0, [0.24 + q() * 0.26, 0.02, 0.14]);
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      stoneWall(s, q, a, b, y0, y - 0.06, (zb + zf) / 2 - 0.04, zd - 0.08, C[0], C[1]);
      slab(a - 0.05, b + 0.05, y, C[2], 0.12);
      icicles(s, q, a, b, y - 0.08, zf + 0.05);
    },
    live(group) {
      const m = new Solid();
      for (let i = 0; i < 6; i++) m.ball("#d8f4ff", i * 4.4 + 1.2, 0.35, -7.2 - (i % 2) * 1.4, 0.12, { glow: true });
      const g = new T.Group();
      g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      group.add(g);
      return (f, cx, LEN) => {
        g.position.x = Math.floor(cx / LEN) * LEN + Math.sin(f.t * 0.7) * 0.4;
        g.position.y = Math.sin(f.t * 1.5) * 0.1;
      };
    },
  },

  /* --------------------------------------------------- 30: Scarecrow Citadel (Boss: Scarecrow King) */
  citadel: {
    fog: "#26163a", ground: "#76647c", sky: [[0, "#0b051c"], [0.45, "#221040"], [0.8, "#562052"], [1, "#98444a"]], halo: "#ffae54", bare: true, city: false, ledge: ["#4c3c5a", "#5e4c70", "#d89838"],
    build(s, pl, q, { L, under }) {
      // jagged gothic slate battlements & pointed spires
      s.box("#2c2238", L / 2, 2.2, -6.6, L, 4.4, 1.1);
      for (let x = 0.7; x < L; x += 2.2) {
        s.box("#3e304e", x, 4.7, -6.2, 1.1, 0.85, 0.9);
      }
      for (let x = 2.2; x < L; x += 6.6) {
        s.box("#382b48", x, 3.6, -6.3, 1.8, 7.2, 1.3);
        s.cone("#1c1428", [x, 7.2, -6.3], [x, 10.6, -6.3], 1.1, { seg: 6 });
        s.box("#ffaa3a", x, 4.4, -5.6, 0.42, 0.96, 0.06, { glow: true });
        // crimson & gold royal scarecrow banners
        s.box("#9e2036", x + 3.3, 3.4, -5.9, 0.96, 2.4, 0.06);
        s.star(GOLD, x + 3.3, 3.6, -5.84, 0.28, 0.04);
      }
      // spiked iron portcullis archway at center
      const GX = 13.2;
      s.box("#140d1e", GX, 1.9, -5.95, 2.8, 3.8, 0.2);
      for (let ix = -1.0; ix <= 1.0; ix += 0.5) s.cyl("#585468", [GX + ix, 0.4, -5.8], [GX + ix, 3.6, -5.8], 0.045);
      // glowing iron fire braziers
      for (const bx of [1.4, 9.6, 16.8, 25.0]) {
        if (under(bx, -0.3)) continue;
        s.cyl("#2c2434", [bx, 0, -4.3], [bx, 0.75, -4.3], 0.22, 0.34, { seg: 10 });
        s.cone("#ff9832", [bx, 0.78, -4.3], [bx, 1.38, -4.3], 0.24, { seg: 8, glow: true });
      }
      for (let k = 0; k < 28; k++) pl.box(["#d89838", "#645474"][k % 2], q() * L, 0.012, -2.4 + q() * 5.0, 0.16, 0.012, 0.08, { r: [0, q() * 3, 0] });
    },
    ledge_(s, q, l, k, B) {
      const { a, b, y, y0, zf, zb, zd, slab, C } = B;
      stoneWall(s, q, a, b, y0, y - 0.08, (zb + zf) / 2 - 0.04, zd - 0.08, C[0], C[1]);
      for (let x = a + 0.4; x < b - 0.2; x += 0.95) s.cone("#ff9832", [x, y, zf + 0.02], [x, y + 0.34, zf + 0.02], 0.09, { seg: 6, glow: true });
      slab(a - 0.05, b + 0.05, y, C[2], 0.12);
    },
    live(group) {
      const m = new Solid();
      for (const x of [1.4, 9.6, 16.8, 25.0]) m.ball("#ffae44", x, 1.45, -4.3, 0.18, { glow: true });
      const g = new T.Group();
      g.add(new T.Mesh(weld(m.glow), new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
      group.add(g);
      return (f, cx, LEN) => {
        g.position.x = Math.floor(cx / LEN) * LEN;
        const s = 0.9 + Math.sin(f.t * 7.5) * 0.16;
        g.scale.set(1, s, 1);
      };
    },
  },
};

export const GROUND4 = {
  belvedere: (x, N, q) => {
    x.fillStyle = "#98968a"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 1200; i++) {
      x.fillStyle = ["rgba(235,228,210,.28)", "rgba(80,76,66,.28)", "rgba(170,164,148,.3)"][i % 3];
      x.fillRect(q() * N, q() * N, 3 + q() * 4, 2 + q() * 3);
    }
  },
  organloft: (x, N, q) => {
    const n = 8, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = (i + j) % 2 ? "#e4d8c4" : "#322238";
      x.fillRect(i * w, j * w, w, w);
      x.strokeStyle = "rgba(216,168,82,.24)"; x.lineWidth = 2; x.strokeRect(i * w, j * w, w, w);
    }
  },
  tramdepot: (x, N, q) => {
    x.fillStyle = "#484654"; x.fillRect(0, 0, N, N);
    const R = 10, h = N / R;
    for (let r = 0; r < R; r++) for (let c = 0; c < 10; c++) {
      x.fillStyle = mix("#646274", "#444252", q());
      x.fillRect(c * (N / 10) + 2, r * h + 2, N / 10 - 4, h - 4);
    }
    // gleaming twin steel tram tracks
    for (const ry of [N * 0.34, N * 0.56]) {
      x.fillStyle = "#b8c0d4"; x.fillRect(0, ry - 3, N, 6);
      x.fillStyle = "#242230"; x.fillRect(0, ry + 3, N, 3);
    }
  },
  theatre: (x, N, q) => {
    x.fillStyle = "#623c42"; x.fillRect(0, 0, N, N);
    const R = 8, h = N / R;
    for (let r = 0; r < R; r++) {
      x.fillStyle = ["#784a4c", "#6b4144", "#825254"][r % 3];
      x.fillRect(0, r * h + 2, N, h - 4);
    }
  },
  observatory: (x, N, q) => {
    x.fillStyle = "#26305a"; x.fillRect(0, 0, N, N);
    const n = 8, w = N / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = (i + j) % 2 ? "#3e4c82" : "#2e3968";
      x.fillRect(i * w + 2, j * w + 2, w - 4, w - 4);
      if ((i + j) % 2) { x.strokeStyle = "rgba(242,189,63,.22)"; x.lineWidth = 2; x.strokeRect(i * w + 6, j * w + 6, w - 12, w - 12); }
    }
  },
  canal: (x, N, q) => {
    x.fillStyle = "#9ec0e0"; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 420; i++) {
      x.fillStyle = ["rgba(255,255,255,.35)", "rgba(140,180,225,.35)"][i % 2];
      x.beginPath(); x.ellipse(q() * N, q() * N, 10 + q() * 24, 3 + q() * 8, 0, 0, TAU); x.fill();
    }
  },
  citadel: (x, N, q) => {
    x.fillStyle = "#3a2e44"; x.fillRect(0, 0, N, N);
    const R = 8, h = N / R;
    for (let r = 0; r < R; r++) {
      let px = -((r % 2) * 32);
      while (px < N) {
        const w = 68 + q() * 30;
        x.fillStyle = mix("#5c4a6a", "#3a2e46", q());
        x.fillRect(px + 2, r * h + 2, w - 4, h - 4);
        px += w;
      }
    }
  },
};
