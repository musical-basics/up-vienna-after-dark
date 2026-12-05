// LAMPLIT TOYS, what the seven new bosses send and where their blows will land: the warnings on the ground (B.warn:
// a lane along the street, an oval on it), the things on their way (each by its `look`), the Ferryman's lamps, the
// Snow Mummy's other two balls, the Waiter's tip, the Conductor's count, the Countess's hedges; and a few sparks for
// their own events. The rules are in bosses/; the bosses themselves in toys-bosses*.js.
import { T, Solid, weld, mould, assemble, toon, outline } from "./toys-kit.js";
import { WHITE, BLACK, GOLD } from "./toys-figures.js";
import { TAU, PI, clamp, lerp, smooth } from "./kit.js";
import { SCALE5 } from "./toys-bosses.js";

const solid = (make) => { const s = new Solid(); make(s); return { geo: s.l.length ? weld(s.l) : null, glow: s.glow.length ? weld(s.glow) : null }; };
const LINEN = "#e6dccb";
const leaf = ["#1f5a34", "#2f7a46", "#3f9256", "#58b56a"], ico = new T.IcosahedronGeometry(1, 1);

export function createBossThings({ scene, cfg, dust, burst, flash, wave, wx, wz, dotTex, glowM, LANES, FIG }) {
  const U = 0.01, body = toon(), ink = outline("#04050d", 0.018, 0.02);
  const halo = (col, s, o = 0.6) => { const h = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: col, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); h.scale.setScalar(s); return h; };
  const thing = (made, col, hs, rim) => { const g = new T.Group(); if (made.geo) { const m = new T.Mesh(made.geo, body); m.castShadow = true; g.add(m, new T.Mesh(made.geo, ink)); if (rim) g.add(new T.Mesh(made.geo, outline(rim, 0.05, 0.1))); } if (made.glow) g.add(new T.Mesh(made.glow, glowM)); if (col) { const h = halo(col, hs); g.add(h); g.userData.h = h; } g.visible = false; scene.add(g); return g; };
  const pool = (n, make) => { const l = Array.from({ length: n }, make); let i = 0; return { l, clear() { i = 0; for (const o of l) o.visible = false; }, next() { const o = l[i++]; if (o) o.visible = true; return o; } }; };
  const all = [];
  const P = (n, make) => { const p = pool(n, make); all.push(p); return p; };

  /* ------------------------------------------------------------------------------------ what they send -- */
  const TINT = ["#e8415a", "#3d63d8", "#f2bd3f", "#2fae6a"];
  // an alphabet block, a letter on every side
  const blockOf = (c) => solid((s) => { s.box(c, 0, 0, 0, 0.34, 0.34, 0.34); for (const [x, y, z, rx, ry] of [[0.175, 0, 0, 0, 0], [-0.175, 0, 0, 0, 0], [0, 0, 0.175, 0, PI / 2], [0, 0, -0.175, 0, PI / 2], [0, 0.175, 0, 0, 0]]) { const up = y !== 0; s.box(WHITE, x, y, z, up ? 0.24 : 0.012, up ? 0.012 : 0.24, up ? 0.24 : 0.24, { r: [rx, ry, 0] }); s.box(c, x * 1.04, y * 1.04, z * 1.04, up ? 0.05 : 0.012, up ? 0.012 : 0.16, up ? 0.16 : 0.05, { r: [rx, ry, 0] }); s.box(c, x * 1.04, y * 1.04 + (up ? 0 : 0.0), z * 1.04, up ? 0.12 : 0.012, up ? 0.012 : 0.05, up ? 0.05 : 0.12, { r: [rx, ry, up ? 0 : 0] }); } });
  const blocks = TINT.map((c) => P(4, () => thing(blockOf(c), "#ffcf6a", 1.6, "#ffcf6a")));
  // a primer: a heavy schoolbook, shut
  const primers = P(3, () => thing(solid((s) => { s.box("#a8283a", 0, 0, 0, 0.5, 0.14, 0.38); s.box("#fff6e0", 0.02, 0, 0, 0.47, 0.1, 0.36); s.box("#a8283a", -0.24, 0, 0, 0.04, 0.15, 0.39); s.box(GOLD, 0.0, 0.072, 0, 0.3, 0.01, 0.06); s.box(GOLD, 0.0, 0.072, 0.1, 0.18, 0.01, 0.03); }), "#ff5a4a", 1.5, "#ff6a4a"));
  const snowballs = P(4, () => thing(solid((s) => { s.ball("#ffffff", 0, 0, 0, 0.26); s.ring(LINEN, 0, 0.04, 0, 0.25, 0.03, { r: [PI / 2 + 0.3, 0, 0] }); s.ring("#8fe6dc", 0, -0.08, 0, 0.24, 0.02, { r: [PI / 2 - 0.4, 0.4, 0] }); }), "#bfe8ff", 1.6, "#ffcf6a"));
  const wisps = P(4, () => thing(solid((s) => { s.ball("#c8fff0", 0, 0, 0, 0.15, { glow: true }); s.cone("#8ff0d0", [0, 0.08, 0], [-0.08, 0.42, 0], 0.13, { glow: true }); s.ball("#5affd0", 0, 0, 0, 0.21, { glow: true }); }), "#5affd0", 2.2));
  const cups = P(4, () => thing(solid((s) => { s.cyl(WHITE, [0, -0.1, 0], [0, -0.08, 0], 0.24, 0.24, { seg: 20 }); s.lathe(WHITE, [[0.001, -0.08], [0.1, -0.08], [0.15, 0.0], [0.16, 0.12], [0.13, 0.12], [0.001, 0.1]], { seg: 18 }); s.ring("#3d63d8", 0, 0.06, 0, 0.158, 0.018, { r: [PI / 2, 0, 0] }); s.cyl("#5a3418", [0, 0.1, 0], [0, 0.11, 0], 0.13, 0.13, { seg: 16 }); s.ring(WHITE, 0, 0.02, 0.16, 0.06, 0.02, { r: [0, 0, 0] }); }), "#ffcf6a", 1.5, "#ffcf6a"));
  const trays = P(3, () => thing(solid((s) => { s.cyl("#d8dce8", [0, -0.02, 0], [0, 0.02, 0], 0.42, 0.42, { seg: 26 }); s.ring("#ffffff", 0, 0.02, 0, 0.42, 0.03, { r: [PI / 2, 0, 0] }); s.ball(GOLD, 0, 0.03, 0, 0.05); }), "#ffffff", 1.4, "#ff6a4a"));
  const roses = P(4, () => thing(solid((s) => { for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; s.ball(k % 2 ? "#e8415a" : "#c8203a", Math.cos(a) * 0.07, 0.02 + Math.sin(a * 2) * 0.02, Math.sin(a) * 0.07, 0.08); } s.ball("#ff6f8f", 0, 0.08, 0, 0.07); s.cyl("#2f7a46", [0, -0.05, 0], [-0.04, -0.4, 0], 0.016); s.ball("#3f9256", -0.06, -0.22, 0.05, [0.08, 0.02, 0.05]); }), "#ffcf6a", 1.6, "#ffcf6a"));
  const strokes = P(6, () => thing(solid((s) => { s.add(new T.TorusGeometry(0.4, 0.05, 8, 22, PI * 1.1), "#fff2c8", { r: [0, 0, -PI * 0.55], glow: true }); s.add(new T.TorusGeometry(0.28, 0.03, 8, 18, PI * 0.9), "#ffb04a", { p: [0.04, 0, 0], r: [0, 0, -PI * 0.45], glow: true }); }), "#ffb04a", 1.7));
  const quavers = P(6, () => thing(solid((s) => { s.ball("#3a2a6a", 0, 0, 0, [0.13, 0.1, 0.1], { r: [0, 0, 0.4] }); s.cyl("#3a2a6a", [0.1, 0.02, 0], [0.1, 0.5, 0], 0.022); s.tube("#3a2a6a", [[0.1, 0.5, 0], [0.22, 0.38, 0], [0.24, 0.24, 0]], 0.022, { seg: 8 }); }), "#ffcf6a", 1.7, "#e6c8ff"));
  const ringG = (R, r) => solid((s) => s.add(new T.TorusGeometry(R, r, 8, 30), "#ffffff", { r: [0, PI / 2, 0], glow: true }));
  const drones = P(2, () => { const g = new T.Group(), R = ringG(0.42, 0.05); for (let i = 0; i < 4; i++) { const m = new T.Mesh(R.glow, glowM); m.userData.i = i; g.add(m); } g.add(halo("#ff9a3c", 2.6, 0.7)); g.visible = false; scene.add(g); return g; });
  const blasts = P(3, () => { const g = new T.Group(), R = ringG(0.6, 0.07), r = ringG(0.36, 0.05); for (let i = 0; i < 3; i++) { const m = new T.Mesh(i ? r.glow : R.glow, glowM); m.userData.i = i; g.add(m); } g.add(halo("#ffd86a", 3.4, 0.8)); g.visible = false; scene.add(g); return g; });
  // colour the glow rings (they are white, and take the colour of what they are)
  const ringMats = { drone: new T.MeshBasicMaterial({ color: "#ffb04a", transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }), blast: new T.MeshBasicMaterial({ color: "#ffe08a", transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }) };
  for (const o of drones.l) for (const m of o.children) if (m.isMesh) m.material = ringMats.drone;
  for (const o of blasts.l) for (const m of o.children) if (m.isMesh) m.material = ringMats.blast;

  // the Countess's hedges: a wall of clipped hedge in pieces across the street, low and bowing where there is a way
  const segG = solid((s) => { s.box(leaf[1], 0, 0.5, 0, 0.9, 1, 1); let i = 0; for (let y = 0.1; y < 1.0; y += 0.22) for (const z of [-0.42, -0.14, 0.14, 0.42]) { for (const x of [-0.42, 0.42]) s.add(ico, leaf[i % 4], { p: [x, y, z], s: [0.18, 0.15, 0.18], r: [i, i * 2, 0] }), i++; } for (const z of [-0.3, 0, 0.3]) s.add(ico, leaf[(i++) % 4], { p: [0, 1.0, z], s: [0.3, 0.16, 0.22], r: [i, 0, 0] }); });
  const bowG = solid((s) => { s.box(leaf[2], 0, 0.15, 0, 0.7, 0.3, 1); for (const z of [-0.36, 0, 0.36]) s.add(ico, leaf[3], { p: [0.16, 0.3, z], s: [0.24, 0.12, 0.2], r: [z, 1, 0] }); s.ball("#ff8fa8", 0.3, 0.32, 0.2, 0.06); s.ball("#ffe08a", 0.3, 0.32, -0.2, 0.05); });
  const segs = P(44, () => thing(segG)), bows = P(14, () => thing(bowG)), posts = P(4, () => thing(solid((s) => { s.cyl(GOLD, [0, 0, 0], [0, 1.4, 0], 0.05); s.ball("#ffe08a", 0, 1.45, 0, 0.09, { glow: true }); }), "#ffe08a", 1.4));
  const gapGlow = P(2, () => { const m = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: "#8ff0b8", transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = -PI / 2; m.renderOrder = 1; m.visible = false; scene.add(m); return m; });

  /* -------------------------------------------------------------------------------- warnings on the ground -- */
  const laneM = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, t: { value: 0 }, k: { value: 0 }, c: { value: new T.Color("#ff4a3a") } },
    vertexShader: "varying vec2 p; void main(){ p = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec2 p; uniform float a; uniform float t; uniform float k; uniform vec3 c; void main(){ float e = smoothstep(0.0, 0.12, p.y) * (1.0 - smoothstep(0.88, 1.0, p.y)); float edge = max(smoothstep(0.24, 0.08, p.y), smoothstep(0.76, 0.92, p.y)); float run = step(0.55, fract(p.x * 12.0 - t)); float fill = 1.0 - step(k, p.x); float tip = smoothstep(0.0, 0.04, p.x) * (1.0 - smoothstep(0.96, 1.0, p.x)); gl_FragColor = vec4(c * a * e * tip * (0.14 + edge * 0.62 + run * 0.12 + fill * 0.3), 1.0);\n#include <colorspace_fragment>\n}" });
  const lanes = P(12, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), laneM()); m.rotation.x = -PI / 2; m.position.y = 0.025; m.renderOrder = 1; m.visible = false; scene.add(m); return m; });
  const spots = P(8, () => { const g = new T.Group(), mk = (geo, col, o) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -PI / 2; m.renderOrder = 1; g.add(m); return m; };
    g.userData = { fill: mk(new T.CircleGeometry(1, 44), "#ff3a1e", 0.3), ring: mk(new T.RingGeometry(0.9, 1, 44), "#ffd24a", 1), close: mk(new T.RingGeometry(0.93, 1, 44), "#ffffff", 1) }; g.visible = false; scene.add(g); return g; });
  const COL = { lesson: "#ff5a4a", serve: "#ff9a3c", tray: "#ff4a3a", roll: "#ff4a3a", lamp: "#ffd27a", cello: "#ff9a3c", cue: "#c98bff", snowball: "#bfe8ff", bass: "#ff9a3c", rap: "#ff4a3a", cone: "#ffb04a", lance: "#ff6a3a", wake: "#6ac8ff", ripple: "#6ac8ff" };
  function lane(Z, f) {
    const m = lanes.next(); if (!m) return;
    const k = 1 - clamp(Z.t / (Z.of || 1)), a = Math.min(1, 0.35 + k * 0.65) * (Z.t < 0.3 ? 0.75 + Math.sin(f.t * 40) * 0.25 : 1);
    m.position.set(wx((Z.x0 + Z.x1) / 2), 0.025, wz(Z.z)); m.scale.set((Z.x1 - Z.x0) * U || 0.01, Z.depth * 2 * LANES, 1);
    const u = m.material.uniforms; u.a.value = a; u.t.value = f.t * 3; u.k.value = k; u.c.value.set(COL[Z.kind] || "#ff4a3a");
  }
  function spot(Z, f) {
    const g = spots.next(); if (!g) return;
    const k = 1 - clamp(Z.t / (Z.of || 1)), D = g.userData;
    g.position.set(wx(Z.x), 0.03, wz(Z.z)); g.scale.set(Z.near * U, 1, Z.depth * LANES);
    D.fill.material.opacity = 0.18 + k * 0.22 + (Z.t < 0.3 ? Math.sin(f.t * 40) * 0.1 : 0); D.fill.material.color.set(Z.kind === "snowball" || Z.kind === "ripple" ? "#5ab8ff" : "#ff3a1e");
    D.ring.material.color.set(COL[Z.kind] || "#ffd24a"); D.close.scale.setScalar(Math.max(0.05, 2.2 - k * 1.2));
  }

  /* ------------------------------------------------------------------------------- their own furniture -- */
  // the Ferryman's lamps, hung out over the lines he will pole along
  const lampG = solid((s) => { s.box("#ffe6a0", 0, 0, 0, 0.2, 0.26, 0.2, { glow: true }); s.add(new T.ConeGeometry(0.19, 0.16, 4), "#2c3468", { p: [0, 0.2, 0], r: [0, PI / 4, 0] }); s.box("#2c3468", 0, -0.15, 0, 0.24, 0.035, 0.24); for (const [x, z] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]]) s.cyl("#2c3468", [x, -0.14, z], [x, 0.13, z], 0.016); s.ring("#2c3468", 0, 0.34, 0, 0.06, 0.015); });
  const lamps = P(3, () => { const g = thing(lampG, "#ffd27a", 3.2); const beam = new T.Mesh(new T.ConeGeometry(0.55, 1, 20, 1, true), new T.MeshBasicMaterial({ color: "#ffd27a", transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); g.add(beam); g.userData.beam = beam; return g; });
  // the Snow Mummy's two balls without the hat
  const ballM = mould("boss-snowball", { ball: { at: [0, 1.0, 0], make(s) {
    s.ball("#f4f8ff", 0, 0, 0, [1, 0.95, 0.98]); for (const [dy, tl] of [[0.3, 0.25], [-0.15, -0.3], [0.6, 0.12]]) s.ring(LINEN, 0, dy, 0, Math.sqrt(1 - dy * dy) * 0.98, 0.045, { r: [PI / 2 + tl, 0, tl * 0.4] });
    for (const k of [-1, 1]) { s.ball(BLACK, 0.9, 0.28, 0.27 * k, [0.09, 0.12, 0.12]); s.ball("#8ff0ff", 0.97, 0.29, 0.27 * k, [0.03, 0.05, 0.05], { glow: true }); s.box(BLACK, 0.94, 0.44, 0.27 * k, 0.04, 0.07, 0.24, { r: [0.5 * k, 0, 0] }); }
    for (let i = -3; i <= 3; i++) s.ball(BLACK, 0.93 - Math.abs(i) * 0.02, -0.2 - Math.abs(i) * 0.03, i * 0.08, 0.045);
  } } });
  const balls = P(2, () => { const t = assemble(ballM, { rim: "#bfe8ff", glow: glowM }); t.root.visible = false; scene.add(t.root); t.root.userData.t = t; return t.root; });
  // the Waiter's tip, and the Conductor's count: beads of light
  const beads = P(24, () => { const h = halo("#ffd86a", 0.5, 0.95); h.visible = false; scene.add(h); return h; });
  const big = (k) => SCALE5[k] * FIG;

  function draw(f) {
    for (const p of all) p.clear();
    const g = f.game;
    if (!g) return;
    for (const k of g.spells) {
      if (!k.look) continue;
      const x = wx(k.x), z = wz(k.z), bob = Math.sin(f.t * 5 + k.id) * 0.05, dir = k.dir || 1, met = k.met != null ? clamp(k.met / (cfg.boss.counterFlight || 0.4)) : 1;
      let o = null;
      switch (k.look) {
        case "block": o = blocks[(k.tint | 0) % 4].next(); if (o) { o.position.set(x, 0.62 + bob, z); o.rotation.set(f.t * 2 + k.id, f.t * 3, -dir * f.t * 4); o.scale.setScalar(1.25 * met); } break;
        case "primer": o = primers.next(); if (o) { o.position.set(x, 0.7 + bob, z); o.rotation.set(0.3, dir > 0 ? 0 : PI, -dir * f.t * 7); o.scale.setScalar(1.3); } break;
        case "snowball": o = snowballs.next(); if (o) { o.position.set(x, (k.y || 0) * U + 0.3, z); o.rotation.set(f.t * 6, 0, f.t * 4); o.scale.setScalar(1.3 * met); } break;
        case "wisp": o = wisps.next(); if (o) { o.position.set(x, 0.75 + Math.sin(f.t * 3 + k.id) * 0.12, z); o.rotation.set(0, 0, Math.sin(f.t * 9 + k.id) * 0.2 + dir * 0.4); o.scale.setScalar((1 + Math.sin(f.t * 14 + k.id) * 0.08) * met); } if (f.dt > 0 && Math.random() < 0.5) dust(x - dir * 0.2, 0.75, z, { vx: -dir * 0.5, vy: 0.3, s: 0.3, col: "#8ff0d0", life: 0.6 }); break;
        case "cup": o = cups.next(); if (o) { o.position.set(x, 0.45 + Math.abs(Math.sin(f.t * 8 + k.id)) * 0.06, z); o.rotation.set(0, f.t * 2 * dir, Math.sin(f.t * 12 + k.id) * 0.12); o.scale.setScalar(1.35 * met); } if (f.dt > 0 && Math.random() < 0.3) dust(x, 0.75, z, { vy: 0.8, s: 0.3, col: "#e8e0f0", life: 0.6, drag: 0.4 }); break;
        case "tray": o = trays.next(); if (o) { o.position.set(x, 0.75, z); o.rotation.set(0.35, f.t * 16, 0); o.scale.setScalar(1.3); } if (f.dt > 0) dust(x, 0.75, z, { vx: -dir, s: 0.3, col: "#ffffff", life: 0.25 }); break;
        case "rose": o = roses.next(); if (o) { o.position.set(x, 0.62 + bob, z); o.rotation.set(f.t * 3, 0, -dir * f.t * 6); o.scale.setScalar(1.4 * met); } if (f.dt > 0 && Math.random() < 0.3) dust(x, 0.62, z, { vx: -dir * 0.5, vy: -0.3, g: 1, s: 0.22, col: "#ff6f8f", life: 0.7 }); break;
        case "stroke": o = strokes.next(); if (o) { o.position.set(x, 0.66, z); o.rotation.set(0, dir > 0 ? 0.2 : PI - 0.2, Math.sin(f.t * 20) * 0.2); o.scale.setScalar(1.1 * met); } if (f.dt > 0) dust(x - dir * 0.2, 0.66, z, { vx: -dir * 0.8, s: 0.26, col: "#ffe6b0", life: 0.3 }); break;
        case "quaver": o = quavers.next(); if (o) { o.position.set(x, 0.55 + Math.sin(f.t * 4 + k.id) * 0.1, z); o.rotation.set(0, dir > 0 ? 0 : PI, Math.sin(f.t * 6 + k.id) * 0.3); o.scale.setScalar(1.4 * met); } break;
        case "drone": o = drones.next(); if (o) { o.position.set(x, 0.55, z); for (const m of o.children) if (m.userData.i != null) { const i = m.userData.i; m.position.x = -dir * i * 0.36; m.scale.setScalar(0.7 + i * 0.22 + Math.sin(f.t * 14 - i) * 0.06); } } if (f.dt > 0) dust(x - dir * 0.6, 0.55, z + (Math.random() - 0.5) * 0.5, { vx: -dir, s: 0.36, col: "#ff9a3c", life: 0.4 }); break;
        case "blast": o = blasts.next(); if (o) { o.position.set(x, 0.7, z); for (const m of o.children) if (m.userData.i != null) { const i = m.userData.i; m.position.x = -dir * i * 0.3; m.scale.setScalar((1 - i * 0.15) * (1 + Math.sin(f.t * 30) * 0.08)); } } if (f.dt > 0) for (let i = 0; i < 2; i++) dust(x - dir * 0.4, 0.7 + (Math.random() - 0.5) * 0.8, z + (Math.random() - 0.5) * 0.4, { vx: -dir * 2, s: 0.4, col: i ? "#ffd86a" : "#ffffff", life: 0.35 }); break;
        case "hedge": hedge(k, g, f); break;
      }
      if (o && o.userData.h) o.userData.h.scale.setScalar((k.note != null ? 1.9 : 1.4) * (1 + Math.sin(f.t * 10 + k.id) * 0.1));
    }
    for (const e of g.enemies) {
      const B = e.boss;
      if (e.hp <= 0 || !B || !Array.isArray(B.warn)) continue;
      for (const Z of B.warn) { if (Z.shape === "lane") lane(Z, f); else if (Z.shape === "spot") spot(Z, f); }
      if (e.kind === "ferryman") for (const p of B.lamps || []) {
        if (p.gone) continue;
        const o = lamps.next(); if (!o) break;
        const y = (p.y || 150) * U + Math.sin(f.t * 2 + p.z * 9) * 0.08;
        o.position.set(wx(p.x), y, wz(p.z)); o.scale.setScalar(Math.max(0.05, p.out) * 1.3); o.rotation.z = Math.sin(f.t * 1.7 + p.z * 7) * 0.12;
        const beam = o.userData.beam; beam.scale.set(1, y / 1.3, 1); beam.position.y = -y / 1.3 / 2 - 0.1; beam.material.opacity = 0.1 + Math.sin(f.t * 6) * 0.03;
        if (f.dt > 0 && Math.random() < 0.2) dust(wx(p.x), y, wz(p.z), { vy: -0.3, s: 0.3, col: "#ffd27a", life: 0.6 });
      }
      if (e.kind === "snowmummy" && B.balls) for (const b of B.balls) {
        const r = balls.next(); if (!r) break;
        const t = r.userData.t, sz = [1, 0.8, 0.62][b.size | 0], go = b.rs === "go", away = (b.side || (b.x > g.wizard.x ? 1 : -1)) > 0;
        r.position.set(wx(b.x), (b.y || 0) * U, wz(b.z)); r.scale.setScalar(sz * big("snowmummy") * (0.6 + 0.4 * smooth(B.split || 1)));
        b.spinA = (b.spinA || 0) + (go ? f.dt * 9 : 0); t.J.ball.rotation.z = -b.spinA; r.rotation.y = away ? -PI + 0.5 : -0.5;
        t.edge.uniforms.w.value = b.rs === "wind" ? 0.07 + Math.sin(f.t * 20) * 0.02 : 0.046; t.edge.uniforms.col.value.set(b.rs === "wind" ? "#ff6a4a" : "#bfe8ff");
        if (f.dt > 0 && go) for (let i = 0; i < 2; i++) dust(wx(b.x), 0.1, wz(b.z) + (Math.random() - 0.5) * 0.6, { vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random(), g: 3, s: 0.34, col: "#ffffff", life: 0.5 });
      }
      const a = f.stage.actors.get(e.id), top = a ? (a.y + a.tall * 1.02) * U + 0.3 : 4;
      if (e.kind === "waiter" && B.tipping > 0) {               // how well he has been tipped, and how well he wants to be
        const want = cfg.boss.waiter.phases[B.phase - 1].tip.want, n = 12, lit = Math.round(n * clamp(B.tipped / want));
        for (let i = 0; i < n; i++) { const h = beads.next(); if (!h) break; const an = (i / n) * TAU - PI / 2; h.position.set(wx(e.x) + Math.cos(an) * 0.55, top + Math.sin(an) * 0.4, wz(e.z) + 0.3); h.material.color.set(i < lit ? "#ffd86a" : "#5a4a8a"); h.scale.setScalar(i < lit ? 0.6 + Math.sin(f.t * 10 + i) * 0.08 : 0.38); }
      }
      if (e.kind === "conductor" && B.cue) for (const Z of B.cue.marks) {   // his count, along the line he counts in
        const n = Z.beats || 4;
        for (let i = 0; i < n; i++) { const h = beads.next(); if (!h) break; const u = (i + 0.5) / n; h.position.set(wx(lerp(Z.x0, Z.x1, u * 0.6)), 0.3, wz(Z.z)); const on = i < B.cue.n; h.material.color.set(on ? "#ffe08a" : "#6a5aa8"); h.scale.setScalar(on ? 0.9 + Math.sin(f.t * 12) * 0.1 : 0.5); }
      }
    }
  }
  function hedge(k, g, f) {
    const of = k.of || 1, grow = k.wait > 0 ? 0 : k.grow > 0 ? 1 - k.grow / of : 1, H = smooth(grow), x = wx(k.x), lo = g.edge[0], hi = g.edge[1], step = 0.058, thick = (k.thick || 34) * 2 * U;
    if (k.wait > 0 && f.dt > 0 && Math.random() < 0.4) dust(x, 0.1, wz(lo + Math.random() * (hi - lo)), { vy: 0.8, s: 0.26, col: "#58b56a", life: 0.5 });
    for (let zc = lo + step / 2; zc < hi; zc += step) {
      const inGap = zc > k.gap[0] && zc < k.gap[1];
      const o = inGap ? bows.next() : segs.next(); if (!o) continue;
      o.position.set(x, 0, wz(zc)); o.scale.set(thick, (inGap ? 1.2 : 1.5) * Math.max(0.02, H), step * LANES * 1.02);
      o.rotation.set(inGap ? Math.sin(f.t * 3 + zc * 9) * 0.04 : 0, 0, inGap ? -0.25 * Math.sign(k.dir || 1) * H : Math.sin(f.t * 2 + zc * 5) * 0.02);
    }
    for (const z of k.gap) { const p = posts.next(); if (p) { p.position.set(x, 0, wz(z)); p.scale.setScalar(Math.max(0.02, H)); } }
    const gl = gapGlow.next(); if (gl) { gl.position.set(x, 0.03, wz((k.gap[0] + k.gap[1]) / 2)); gl.scale.set(0.5 + thick, (k.gap[1] - k.gap[0]) * LANES * 0.5, 1); gl.material.opacity = 0.25 + Math.sin(f.t * 6) * 0.1; }
    if (f.dt > 0 && grow < 1 && grow > 0) for (let i = 0; i < 2; i++) dust(x, H * 1.2, wz(lo + Math.random() * (hi - lo)), { vy: 1, s: 0.28, col: "#58b56a", life: 0.5 });
  }

  function event(ev, f) {
    const at = (id) => f.stage.actors.get(id);
    if (ev.type === "boss-splat") { const x = wx(ev.x), z = wz(ev.z); burst(x, 0.3, z, 30, ["#ffffff", "#dce8fb", "#bfe0ff"], 4, { s: 0.4 }); flash(x, 0.3, z, 1.4, "#dff0ff"); wave(ev.x, ev.z, 120, "#bfe8ff", 0.4); }
    if (ev.type === "boss-split") { const x = wx(ev.x), z = wz(ev.z); burst(x, 1.5, z, 80, ["#ffffff", "#dce8fb", "#8ff0ff"], 6, { s: 0.45 }); flash(x, 1.5, z, 3, "#dff0ff"); wave(ev.x, ev.z, 360, "#bfe8ff", 0.8); }
    if (ev.type === "boss-hat") { const n = 14; for (let i = 0; i <= n; i++) { const u = i / n; dust(wx(lerp(ev.from.x, ev.to.x, u)), 1.4 + Math.sin(u * PI) * 1.4, wz(lerp(ev.from.z, ev.to.z, u)) + 0.3, { vy: 0.3, s: 0.34, col: "#ffd86a", life: 0.6 }); } }
    if (ev.type === "boss-roll") { const a = at(ev.enemy); if (a) wave(a.x, a.z, 180, "#bfe8ff", 0.4); }
    if (ev.type === "boss-oar") { const a = at(ev.enemy); if (a) { wave(a.x, a.z, 260, "#9aa8d0", 0.6); burst(wx(a.x), 0.3, wz(a.z), 26, ["#9aa8d0", "#ffffff", "#5c6290"], 3.4, { s: 0.4 }); } }
    if (ev.type === "boss-tip") { const a = at(ev.enemy); if (a) flash(wx(a.x), (a.y + a.tall) * U, wz(a.z), 1.6, "#ffd86a"); }
    if (ev.type === "boss-bow") { const a = at(ev.enemy); if (a) { burst(wx(a.x), (a.y + a.tall * 0.8) * U, wz(a.z) + 0.3, 50, ["#ffd86a", "#fff3c0", "#ffffff"], 4, { s: 0.36 }); flash(wx(a.x), (a.y + a.tall * 0.8) * U, wz(a.z), 2.2, "#ffd86a"); } }
    if (ev.type === "boss-back") burst(wx(ev.x), 0.75, wz(ev.z), 12, ["#ffffff", "#d8dce8"], 2.4);
    if (ev.type === "boss-wind" || ev.type === "boss-hold" || ev.type === "boss-argue") { const a = at(ev.enemy); if (a) { wave(a.x, a.z, 220, "#ffd86a", 0.6); flash(wx(a.x), (a.y + a.tall * 0.6) * U, wz(a.z), 2, "#ffd86a"); } }
    if (ev.type === "boss-wound") { const a = at(ev.enemy); if (a) burst(wx(a.x), (a.y + a.tall * 0.5) * U, wz(a.z) + 0.3, 20, ["#c9962c", "#ffd86a"], 3); }
    if (ev.type === "boss-play") { const a = at(ev.enemy); if (a) burst(wx(a.x), (a.y + a.tall * 0.5) * U, wz(a.z) + 0.4, 16, ["#ffe6b0", "#ffb04a", "#ffffff"], 2.6, { g: -0.5 }); }
    if (ev.type === "boss-count") { const a = at(ev.enemy); if (a) flash(wx(a.x) + (a.face || -1) * 1.2, (a.y + a.tall * 0.7) * U, wz(a.z), 0.6 + (ev.n || 1) * 0.25, "#ffe08a"); }
    if (ev.type === "boss-tutti") { const a = at(ev.enemy); if (a) { wave(a.x, a.z, 460, "#ffd86a", 0.7); flash(wx(a.x), (a.y + a.tall * 0.7) * U, wz(a.z), 3, "#ffd86a"); burst(wx(a.x), (a.y + a.tall * 0.7) * U, wz(a.z) + 0.4, 50, ["#ffd86a", "#ffffff", "#c98bff"], 5, { s: 0.36 }); } }
  }
  function leave() { for (const p of all) p.clear(); }
  return { draw, event, leave };
}
