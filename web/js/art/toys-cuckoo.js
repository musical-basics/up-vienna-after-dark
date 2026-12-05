// LAMPLIT TOYS: the Cuckoo Clock at the end of Claude's Für Elise (level 20). A forest clock as tall
// as a cottage, carved in walnut: a steep roof hung with carved fir twigs and a pine cone on its
// ridge, a cream dial with two lit windows over it for eyes, the little door the cuckoo darts out
// of, a leaf for a pendulum, two pine-cone weights on their chains, and two carved feet it walks
// on. The birds it sends along the ground and the cones it drops (bosses/cuckoo.js) are drawn here;
// the rings where a cone will fall are drawn with every other boss's warnings (toys-bosses-things.js).
// Looking along +x, standing on y = 0, one unit = 100 of the game's.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { GOLD, WHITE, BLACK } from "./toys-figures.js";
import { TAU, PI, clamp, smooth } from "./kit.js";

const WALNUT = "#5a3418", DARK = "#3a2010", CARVE = "#7a4a24", CREAM = "#f4e6c8", FIR = "#2f6a40", FIR2 = "#3f8250", RED = "#c8403a";
const W = 1.0, D = 1.7, H = 2.0, Y0 = 0.62;      // the case: deep (x), wide (z), high; it stands on its feet this high

// a carved fir twig: a stem and its needles, pointing along (dx, dy)
function twig(s, x, y, z, dx, dy, len, col = FIR) {
  s.cyl(CARVE, [x, y, z], [x + dx * len, y + dy * len, z], 0.02, 0.012, { seg: 5 });
  for (let i = 1; i < 6; i++) { const t = i / 6, px = x + dx * len * t, py = y + dy * len * t; for (const d of [-1, 1]) s.cone(col, [px, py, z], [px + dx * 0.08 - dy * d * 0.08, py + dy * 0.08 + dx * d * 0.08, z + d * 0.02], 0.025, { seg: 4 }); }
}
// a pine cone, hanging (its point down) from y
function hangCone(s, x, y, z, h) {
  s.lathe(CARVE, [[0.001, 0], [h * 0.3, -h * 0.2], [h * 0.34, -h * 0.5], [h * 0.2, -h * 0.85], [0.001, -h]], { p: [x, y, z], seg: 12 });
  for (let i = 0; i < 4; i++) s.ring(DARK, x, y - h * (0.2 + i * 0.18), z, h * (0.32 - Math.abs(i - 1) * 0.06), h * 0.03, { r: [PI / 2, 0, 0] });
}

export const PLANS_CK = {
  cuckoo: {
    body: { at: [0, 0, 0], make(s) {
      // the case: a box of walnut, a frame of carving round its front, a plinth under it
      s.box(DARK, 0, Y0 + 0.05, 0, W + 0.14, 0.1, D + 0.14);
      s.box(WALNUT, 0, Y0 + 0.1 + H / 2, 0, W, H, D);
      for (const z of [-D / 2 - 0.03, D / 2 + 0.03]) s.box(CARVE, W / 2 - 0.05, Y0 + 0.1 + H / 2, z, 0.12, H, 0.06);
      for (const y of [Y0 + 0.12, Y0 + 0.08 + H]) s.box(CARVE, W / 2 - 0.05, y, 0, 0.12, 0.08, D + 0.1);
      // the dial: cream, its hours marked, gold round its rim
      const fy = Y0 + 0.1 + H * 0.4, fx = W / 2 + 0.02;
      s.cyl(CREAM, [fx, fy, 0], [fx + 0.04, fy, 0], 0.56, 0.56, { seg: 30 });
      s.ring(GOLD, fx + 0.045, fy, 0, 0.56, 0.035, { r: [0, PI / 2, 0] });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.box(DARK, fx + 0.05, fy + Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.02, i % 3 ? 0.05 : 0.11, 0.03, { r: [a, 0, 0] }); }
      s.ball(GOLD, fx + 0.07, fy, 0, 0.05);
      // its eyes: two round windows over the dial, lit from within
      for (const z of [-0.45, 0.45]) { s.cyl(CARVE, [fx - 0.02, fy + 0.86, z], [fx + 0.03, fy + 0.86, z], 0.17, 0.17, { seg: 18 }); s.cyl("#ffe6a0", [fx + 0.02, fy + 0.86, z], [fx + 0.05, fy + 0.86, z], 0.12, 0.12, { seg: 18, glow: true }); s.cyl(BLACK, [fx + 0.05, fy + 0.84, z * 0.92], [fx + 0.06, fy + 0.84, z * 0.92], 0.05, 0.05, { seg: 12 }); }
      // the frame of the little door, between the eyes
      s.box(CARVE, fx - 0.01, fy + 0.86, 0, 0.06, 0.42, 0.36);
      s.box("#1a0c06", fx + 0.0, fy + 0.86, 0, 0.04, 0.32, 0.26);
      // carved leaves and twigs down the case's sides, and a garland of them under the dial
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) twig(s, W / 2 + 0.06, Y0 + 0.4 + i * 0.42, k * (D / 2 - 0.02), 0, 1, 0.34, i % 2 ? FIR : FIR2);
      for (let i = 0; i < 7; i++) s.ball(i % 2 ? FIR : FIR2, W / 2 + 0.06, Y0 + 0.28 + Math.sin((i / 6) * PI) * -0.08, -0.6 + i * 0.2, [0.06, 0.08, 0.11]);
      // the roof: steep, shingled, carved twigs along its eaves, a pine cone on the ridge, a red bird carved under it
      const top = Y0 + 0.1 + H;
      for (const d of [-1, 1]) {
        s.box(DARK, 0, top + 0.47, d * (D / 4 + 0.06), W + 0.4, 0.08, 1.45, { r: [d * 0.79, 0, 0] });
        for (let i = 0; i < 4; i++) s.box(i % 2 ? WALNUT : CARVE, W / 2 + 0.2, top + 0.2 + i * 0.17, d * (D / 2 - i * 0.17), 0.04, 0.04, 0.26, { r: [d * 0.79, 0, 0] });
        for (let i = 0; i < 6; i++) twig(s, W / 2 + 0.22, top + 0.08 + i * 0.13, d * (D / 2 + 0.2 - i * 0.16), 0, -1, 0.26, i % 2 ? FIR : FIR2);
      }
      const gable = new T.Shape(); gable.moveTo(-D / 2 - 0.02, 0); gable.lineTo(D / 2 + 0.02, 0); gable.lineTo(0, 0.86); gable.closePath();
      s.add(new T.ExtrudeGeometry(gable, { depth: W - 0.02, bevelEnabled: false }), WALNUT, { p: [-W / 2 + 0.01, top - 0.02, 0], r: [0, PI / 2, 0] });
      s.lathe(CARVE, [[0.001, 0], [0.12, 0.08], [0.14, 0.2], [0.08, 0.34], [0.001, 0.4]], { p: [0, top + 0.9, 0], seg: 12 });
      for (let i = 0; i < 3; i++) s.ring(DARK, 0, top + 0.98 + i * 0.09, 0, 0.12 - i * 0.025, 0.012, { r: [PI / 2, 0, 0] });
      s.ball(RED, W / 2 + 0.04, top + 0.3, 0, [0.07, 0.09, 0.14]); s.ball(RED, W / 2 + 0.06, top + 0.42, 0.08, 0.06); s.cone(GOLD, [W / 2 + 0.06, top + 0.42, 0.13], [W / 2 + 0.06, top + 0.42, 0.2], 0.02, { seg: 5 });
    } },
    // two carved feet on short legs: it walks on them
    legL: { at: [0, Y0, -0.42], parent: "body", make(s) {
      s.cyl(CARVE, [0, 0, 0], [0, -Y0 + 0.14, 0], 0.11, 0.09, { seg: 9 });
      s.ball(WALNUT, 0.12, -Y0 + 0.08, 0, [0.28, 0.09, 0.16]);
      for (const z of [-0.08, 0, 0.08]) s.ball(DARK, 0.36, -Y0 + 0.06, z, 0.05);
    } },
    legR: { at: [0, Y0, 0.42], parent: "body", make(s) {
      s.cyl(CARVE, [0, 0, 0], [0, -Y0 + 0.14, 0], 0.11, 0.09, { seg: 9 });
      s.ball(WALNUT, 0.12, -Y0 + 0.08, 0, [0.28, 0.09, 0.16]);
      for (const z of [-0.08, 0, 0.08]) s.ball(DARK, 0.36, -Y0 + 0.06, z, 0.05);
    } },
    // the clock's hands, turning on the dial
    hands: { at: [W / 2 + 0.1, Y0 + 0.1 + H * 0.4, 0], parent: "body", make(s) {
      s.box(DARK, 0, 0.16, 0, 0.02, 0.34, 0.05); s.box(DARK, 0, 0.0, 0.11, 0.02, 0.04, 0.24);
      s.ball(GOLD, 0.01, 0, 0, 0.04);
    } },
    // the little door over the dial, hinged at one side
    door: { at: [W / 2 + 0.03, Y0 + 0.1 + H * 0.4 + 0.86, -0.13], parent: "body", make(s) {
      s.box(CARVE, 0, 0, 0.13, 0.03, 0.3, 0.26); s.ball(GOLD, 0.02, 0, 0.22, 0.02);
    } },
    // the cuckoo, on its spring behind the door
    bird: { at: [W / 2 - 0.2, Y0 + 0.1 + H * 0.4 + 0.86, 0], parent: "body", make(s) {
      s.ball("#6a4a3a", 0, 0, 0, [0.16, 0.1, 0.09]);
      s.ball("#8a6a5a", 0.12, 0.06, 0, 0.07);
      s.cone("#e0a040", [0.18, 0.06, 0], [0.27, 0.05, 0], 0.025, { seg: 6 });
      for (const z of [-0.04, 0.04]) s.ball(BLACK, 0.17, 0.08, z, 0.013);
      s.box("#4a3020", -0.16, 0.03, 0, 0.12, 0.02, 0.06, { r: [0, 0, 0.3] });
      for (const z of [-0.08, 0.08]) s.box("#5a3a2a", -0.02, 0.02, z, 0.18, 0.02, 0.04, { r: [0, 0, -0.2] });
    } },
    // the pendulum: a rod and a carved leaf, under the case between the feet
    pendulum: { at: [W / 2 - 0.2, Y0 + 0.05, 0], parent: "body", make(s) {
      s.cyl(GOLD, [0, 0, 0], [0, -0.44, 0], 0.015, 0.015, { seg: 6 });
      s.ball(FIR2, 0, -0.52, 0, [0.03, 0.14, 0.11]);
      s.box(CARVE, 0, -0.52, 0, 0.035, 0.2, 0.01);
    } },
    // the weights: two chains and two pine cones, a little in front of the feet
    weights: { at: [W / 2 - 0.1, Y0 + 0.05, 0], parent: "body", make(s) {
      for (const z of [-0.24, 0.24]) { s.cyl("#c8a050", [0, 0, z], [0, -0.22, z], 0.01, 0.01, { seg: 4 }); hangCone(s, 0, -0.22, z, 0.26); }
    } },
  },
};
export const SCALE_CK = { cuckoo: 1.3 };

const bossOf = (f, a) => f.game?.enemies?.find((e) => e.id === a.id) || null;
export const CAST_CK = {
  // it rocks from foot to foot as it walks; the hands go round, the pendulum swings, the weights bob;
  // the door opens as the cuckoo winds up, and the bird darts out on its spring when it sends one
  cuckoo(a, t, J, f, M) {
    const e = bossOf(f, a), B = e?.boss, tt = f.t, open = B ? B.lid ?? 1 : 1, wind = B && B.wind >= 0 ? 1 - B.wind / (B.windup || 1) : 0, rage = B?.state === "rage", snap = B?.kick >= 0 ? 1 - B.kick / 0.65 : 0;
    t.root.rotation.y = a.face > 0 ? -1.2 : -PI + 1.2;
    const q = a.walk || 0, walking = Math.abs(a.vx || 0) > 2;
    t.root.rotation.x = walking ? Math.sin(q * 0.6) * 0.05 : Math.sin(tt * 1.3) * 0.012;
    t.root.position.y = walking ? Math.abs(Math.sin(q * 0.6)) * 0.06 : 0;
    J.legL.rotation.z = walking ? Math.sin(q * 0.6) * 0.45 : 0;
    J.legR.rotation.z = walking ? -Math.sin(q * 0.6) * 0.45 : 0;
    J.hands.rotation.x = -tt * (rage ? 6 : 0.4);
    J.pendulum.rotation.x = Math.sin(tt * 2.8) * 0.32 + (snap > 0 ? Math.sin(snap * PI) * 0.9 : 0);
    J.weights.position.y = J.weights.userData.rest.y + Math.sin(tt * 0.9) * 0.03;
    const out = Math.max(wind > 0.55 ? (wind - 0.55) / 0.45 : 0, (J.bird.userData.pop = Math.max(0, (J.bird.userData.pop || 0) - f.dt * 2.2)), rage ? 1 : 0);
    if (B && B.tunes && B.tunes.length > (J.bird.userData.n || 0)) J.bird.userData.pop = 1;
    J.bird.userData.n = B?.tunes?.length || 0;
    const hello = B?.state === "enter" ? Math.sin(clamp(open, 0, 1) * PI) : 0;          // it looks out once as it comes in
    J.door.rotation.y = smooth(clamp(Math.max(hello, wind * 1.6, out), 0, 1)) * 1.7;
    J.bird.position.x = J.bird.userData.rest.x + smooth(clamp(Math.max(out, hello), 0, 1)) * 0.42;
    J.bird.rotation.z = Math.sin(tt * 18) * 0.15 * out;
    if (f.dt > 0 && out > 0.6 && Math.random() < 0.4) { J.bird.getWorldPosition(M.tmp); M.dust(M.tmp.x, M.tmp.y, M.tmp.z, { vx: (Math.random() - 0.5) * 0.4, vy: 0.3, s: 0.16, col: Math.random() < 0.5 ? "#ffe0a0" : "#a8e0a0", life: 0.6, drag: 0.6 }); }
  },
};

// the birds on their way, the lines they fly along, and the cones coming down
export function createCuckoo({ scene, dust, wx, wz, LANES }) {
  const solid = (make) => { const s = new Solid(); make(s); return { geo: weld(s.l), glow: s.glow.length ? weld(s.glow) : null }; };
  const body = toon(), ink = outline("#1a0a04", 0.03, 0.02), rim = outline("#ffcf80", 0.06, 0.1), lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const pack = (m) => { const g = new T.Group(); g.add(new T.Mesh(m.geo, body), new T.Mesh(m.geo, ink), new T.Mesh(m.geo, rim)); if (m.glow) g.add(new T.Mesh(m.glow, lit)); g.visible = false; scene.add(g); return g; };
  // a carved bird, its wings out (they flap: the wings are their own piece)
  const birdG = solid((s) => { s.ball("#7a5a44", 0, 0, 0, [0.22, 0.13, 0.12]); s.ball("#9a7a5a", 0.17, 0.07, 0, 0.09); s.cone("#ffc860", [0.24, 0.07, 0], [0.36, 0.06, 0], 0.035, { seg: 6 }); for (const z of [-0.05, 0.05]) s.ball("#ffe6a0", 0.23, 0.1, z, 0.02, { glow: true }); s.box("#5a3a2a", -0.22, 0.04, 0, 0.16, 0.02, 0.08, { r: [0, 0, 0.3] }); });
  const wingG = solid((s) => { for (const k of [-1, 1]) s.box("#6a4a34", 0, 0, k * 0.17, 0.2, 0.02, 0.24, { r: [k * 0.2, 0, 0] }); });
  const birds = Array.from({ length: 8 }, () => { const g = pack(birdG), w = pack(wingG); w.visible = true; g.add(w); g.userData.w = w; return g; });
  const coneG = solid((s) => { s.lathe("#8a5428", [[0.001, 0], [0.13, 0.08], [0.15, 0.2], [0.09, 0.36], [0.001, 0.42]], { seg: 12 }); for (let i = 0; i < 4; i++) s.ring("#5a3418", 0, 0.08 + i * 0.08, 0, 0.13 - Math.abs(i - 1) * 0.025, 0.014, { r: [PI / 2, 0, 0] }); s.cyl("#c8a050", [0, 0.42, 0], [0, 0.9, 0], 0.012, 0.012, { seg: 4 }); });
  const cones = Array.from({ length: 8 }, () => pack(coneG));
  // a line on the ground: bright in the middle, soft at the edges
  const c = document.createElement("canvas"); c.width = 8; c.height = 64;
  { const x = c.getContext("2d"), gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.35, "rgba(255,255,255,.55)"); gr.addColorStop(0.5, "rgba(255,255,255,1)"); gr.addColorStop(0.65, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 8, 64); }
  const tex = new T.CanvasTexture(c), plane = new T.PlaneGeometry(1, 1);
  plane.rotateX(-PI / 2);
  const strips = Array.from({ length: 8 }, () => { const m = new T.Mesh(plane, new T.MeshBasicMaterial({ map: tex, color: "#ffb04a", transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; m.renderOrder = 2; scene.add(m); return m; });
  let ns = 0;
  const strip = (x0, x1, z, depth, a) => { const m = strips[ns++]; if (!m) return; m.visible = true; m.position.set(wx((x0 + x1) / 2), 0.035, wz(z)); m.scale.set(Math.abs(x1 - x0) * 0.01, 1, depth * 2 * LANES); m.material.opacity = a; };
  function draw(f) {
    for (const o of birds) o.visible = false;
    for (const o of cones) o.visible = false;
    for (const o of strips) o.visible = false;
    ns = 0;
    const g = f.game;
    if (!g) return;
    const e = g.enemies.find((o) => o.kind === "cuckoo" && o.hp > 0 && o.boss);
    if (!e || (e.boss.state !== "fight" && e.boss.state !== "rage")) return;
    const B = e.boss, F = g.cfg.boss.cuckoo.phases[B.phase - 1], d = e.x > g.wizard.x ? -1 : 1;
    if (B.wind >= 0) { const k = 1 - B.wind / (B.windup || 1); for (const z of B.lanes) strip(e.x + d * 90, e.x + d * (90 + F.note.life * Math.min(1, k * 1.4)), z, F.note.depth, 0.2 + k * 0.7); }
    B.tunes.forEach((s, i) => {
      const o = birds[i]; if (!o) return;
      const x = wx(s.x), z = wz(s.z), bob = Math.sin(s.t * 9 + s.id) * 0.08;
      o.visible = true; o.position.set(x, 0.42 + bob, z); o.rotation.set(0, s.dir > 0 ? 0 : PI, Math.sin(s.t * 9 + s.id) * 0.1);
      o.scale.setScalar(1.35); o.userData.w.rotation.x = Math.sin(s.t * 30 + s.id) * 0.7;
      strip(s.x, s.x + s.dir * Math.max(60, Math.min(520, F.note.life - s.went)), s.z, F.note.depth, 0.35);
      if (f.dt > 0 && Math.random() < 0.4) dust(x - s.dir * 0.3, 0.45 + bob, z, { vx: -s.dir * 0.6, vy: 0.2, s: 0.18, col: Math.random() < 0.5 ? "#ffd8a0" : "#a8e0a0", life: 0.45 });
    });
    // a cone on its way down to its ring, and the ones just landed, rolling to a stop
    let nc = 0;
    for (const Z of B.warn || []) {
      if (Z.kind !== "cone") continue;
      const o = cones[nc++]; if (!o) break;
      const k = clamp(1 - Z.t / (Z.of || 1), 0, 1), fall = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
      o.visible = true; o.position.set(wx(Z.x), 0.05 + smooth(fall) * 6.5, wz(Z.z)); o.rotation.set(0, f.t * 2, Math.sin(f.t * 8) * 0.1); o.scale.setScalar(1.6);
    }
    for (const L of B.drops || []) {
      const o = cones[nc++]; if (!o) break;
      o.visible = true; o.position.set(wx(L.x) + L.t * 0.3, 0.12 + Math.abs(Math.sin(L.t * 9)) * 0.25 * (1 - L.t), wz(L.z)); o.rotation.set(0, 0, PI / 2 + L.t * 3); o.scale.setScalar(1.6 * (1 - Math.max(0, L.t - 0.8) / 0.4));
    }
  }
  return { draw };
}
