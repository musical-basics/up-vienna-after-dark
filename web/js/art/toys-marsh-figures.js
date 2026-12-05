// LAMPLIT TOYS of the night marsh (Feux follets): the little will-o'-the-wisp, and the great wisps who are the
// marsh's bosses (bosses/wisp.js). Here are how they look and how they move, and what the bosses send: the sparks
// rolling along the ground with the lines they will roll along, and the embers coming down on their rings (the
// rings themselves are drawn with every other boss's warnings, toys-bosses-things.js).
// Looking along +x, standing on y = 0, one unit = 100 of the game's.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { eyes, BLACK, WHITE } from "./toys-figures.js";
import { TAU, PI, clamp, smooth } from "./kit.js";
import { KINDS } from "../bosses/wisp.js";

const MINT = "#8affc0", PALE = "#d8ffe4", CORE = "#f4fff0", DEEPG = "#2a8a6a";
const TIN = "#3a404c", TIN2 = "#565e6e", BRASS = "#c8a050", REED = "#2c3328", MOSS = "#4f7a3a";

// a flame: a teardrop that leans back as it goes up (x forward, y up)
const flame = (s, col, k, o = {}) => s.lathe(col, [[0.001, -0.3 * k], [0.2 * k, -0.24 * k], [0.3 * k, -0.04 * k], [0.29 * k, 0.16 * k], [0.2 * k, 0.38 * k], [0.09 * k, 0.58 * k], [0.001, 0.72 * k]], { seg: 20, ...o });
// a lick of flame curling up from (x, y, z), leaning by `a`
const lick = (s, col, x, y, z, h, r, a, o = {}) => s.cone(col, [x, y, z], [x - Math.sin(a) * h, y + Math.cos(a) * h, z], r, { seg: 10, ...o });

export const PLANS_W = {
  // a little flame with a face, and nobody holding it
  wisp: {
    tail: { at: [0, 0.18, 0], make(s) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.ball(i % 2 ? PALE : MINT, Math.cos(a) * 0.1 - 0.06, -0.06 - i * 0.05, Math.sin(a) * 0.1, 0.05 - i * 0.006, { glow: true }); } } },
    body: { at: [0, 0.56, 0], make(s) {
      flame(s, MINT, 1);
      s.ball(CORE, 0.12, -0.12, 0, [0.16, 0.16, 0.18], { glow: true });                       // its heart, where it is brightest
      eyes(s, 0.25, 0.1, 0, 0.085, { gap: 0.12 });
      s.tube(DEEPG, [[0.27, -0.04, 0.07], [0.3, -0.07, 0], [0.27, -0.04, -0.07]], 0.016, { seg: 8 });   // a small smile
      for (const k of [-1, 1]) s.ball("#ffffff", 0.27, -0.02, 0.17 * k, [0.03, 0.025, 0.04]);
    } },
    tip: { at: [0, 1.04, 0], make(s) { lick(s, MINT, 0, 0, 0, 0.34, 0.11, 0.35); lick(s, PALE, 0.06, -0.06, 0.09, 0.22, 0.06, -0.2); lick(s, PALE, 0.02, -0.08, -0.1, 0.2, 0.05, 0.6); } },
    armF: { at: [0.06, 0.62, 0.26], make(s) { lick(s, MINT, 0, 0, 0, 0.28, 0.07, -1.1); s.ball(PALE, 0.25, 0.1, 0.03, 0.045, { glow: true }); } },
    armB: { at: [0.06, 0.62, -0.26], make(s) { lick(s, MINT, 0, 0, 0, 0.26, 0.065, -1.0); } },
  },
  // THE HOLLOW LANTERN (level 10): an old tin lantern, as tall as a hut, wading the marsh on a heron's legs. Its
  // glass is long gone; inside it burns a wisp as big as a man, and that is its face
  lantern: {
    legL: { at: [-0.05, 1.62, 0.3], make(s) { leg(s, 1); } },
    legR: { at: [-0.05, 1.62, -0.3], make(s) { leg(s, -1); } },
    body: { at: [0, 1.62, 0], make(s) {
      const w = 0.64, h = 1.5;
      // the base: a dish of tin, dented, a rim of brass, moss in its seams
      s.cyl(TIN, [0, -0.02, 0], [0, 0.16, 0], 0.86, 0.8, { seg: 8 });
      s.cyl(BRASS, [0, 0.14, 0], [0, 0.2, 0], 0.84, 0.84, { seg: 8 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; s.ball(MOSS, Math.cos(a) * 0.8, 0.04, Math.sin(a) * 0.8, [0.12, 0.06, 0.1]); }
      // the four posts and the bars between them; no glass left
      for (const x of [-w, w]) for (const z of [-w, w]) s.cyl(TIN2, [x, 0.18, z], [x * 0.9, 0.18 + h, z * 0.9], 0.06, 0.05, { seg: 8 });
      for (const y of [0.24, 0.18 + h - 0.06]) for (const k of [-1, 1]) { s.cyl(TIN, [-w, y, k * w], [w, y, k * w], 0.035, 0.035, { seg: 6 }); s.cyl(TIN, [k * w, y, -w], [k * w, y, w], 0.035, 0.035, { seg: 6 }); }
      for (const u of [-0.22, 0.22]) {                 // thin bars on its back and its sides (its front is the door)
        s.cyl(TIN, [-w * 0.98, 0.2, u], [-w * 0.9, 0.18 + h, u * 0.9], 0.018, 0.018, { seg: 5 });
        for (const k of [-1, 1]) s.cyl(TIN, [u, 0.2, k * w * 0.98], [u * 0.9, 0.18 + h, k * w * 0.9], 0.018, 0.018, { seg: 5 });
      }
      for (const k of [-1, 1]) s.cyl(TIN, [-w, 0.9, k * w], [w, 0.95, k * w], 0.022, 0.022, { seg: 5 });
      // a shard of glass still in one corner, and a brass plate with its number worn off
      s.box("#9fe0c8", -w * 0.6, 0.5, w * 0.97, 0.3, 0.42, 0.012, { r: [0, 0, 0.3] });
      s.box(BRASS, w * 0.98, 0.36, 0.3, 0.02, 0.14, 0.24);
      // the roof: a tin cap in eight dents, a chimney with holes, the ring it was carried by
      const top = 0.18 + h;
      s.cone(TIN2, [0, top - 0.04, 0], [0, top + 0.6, 0], 0.92, { seg: 8 });
      s.cyl(BRASS, [0, top - 0.06, 0], [0, top + 0.02, 0], 0.9, 0.9, { seg: 8 });
      s.cyl(TIN, [0, top + 0.4, 0], [0, top + 0.78, 0], 0.16, 0.14, { seg: 8 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.ball(BLACK, Math.cos(a) * 0.15, top + 0.62, Math.sin(a) * 0.15, 0.035); }
      s.cone(TIN2, [0, top + 0.76, 0], [0, top + 0.96, 0], 0.22, { seg: 8 });
      // reeds and a little moss grown in the dents of its roof
      for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, r = 0.5 + (i % 2) * 0.12; s.cyl(MOSS, [Math.cos(a) * r, top + 0.2, Math.sin(a) * r], [Math.cos(a) * (r + 0.05), top + 0.7 + (i % 3) * 0.12, Math.sin(a) * (r + 0.06)], 0.018, 0.012, { seg: 4 }); }
      s.ball(MOSS, -0.4, top + 0.24, 0.3, [0.22, 0.08, 0.2]); s.ball(MOSS, 0.3, top + 0.2, -0.42, [0.18, 0.07, 0.16]);
    } },
    // the wisp inside: its face, as big as a man
    flame: { at: [0, 0.82, 0], parent: "body", make(s) {
      flame(s, "#b8ffd0", 1.55, { glow: true });                                     // it is a light: it shines, it is not lit
      s.ball(CORE, 0.18, -0.2, 0, [0.3, 0.28, 0.34], { glow: true });
      for (const k of [-1, 1]) { s.ball(BLACK, 0.38, 0.18, 0.17 * k, [0.06, 0.13, 0.1]); s.ball(WHITE, 0.43, 0.24, 0.15 * k, [0.02, 0.035, 0.035]); s.box(DEEPG, 0.42, 0.34, 0.17 * k, 0.03, 0.03, 0.16, { r: [-0.4 * k, 0, 0] }); }
      s.ball(DEEPG, 0.4, -0.1, 0, [0.05, 0.09, 0.12]);                               // a mouth like an O: it is always surprised
    } },
    licks: { at: [0, 1.88, 0], parent: "body", make(s) { lick(s, MINT, 0, -0.5, 0, 0.5, 0.17, 0.3); lick(s, PALE, 0.1, -0.56, 0.18, 0.34, 0.1, -0.3); lick(s, PALE, -0.06, -0.58, -0.2, 0.3, 0.09, 0.6); } },
    // its door: the front pane's frame, on a hinge; it swings open to let the sparks out
    door: { at: [0.62, 0.24, -0.6], parent: "body", make(s) {
      for (const z of [0.02, 1.18]) s.cyl(TIN2, [0, 0, z], [0, 1.36, z], 0.04, 0.04, { seg: 6 });
      for (const y of [0.02, 0.7, 1.34]) s.cyl(TIN2, [0, y, 0.02], [0, y, 1.18], 0.035, 0.035, { seg: 6 });
      s.ball(BRASS, 0.04, 0.7, 1.08, 0.06);
    } },
    // the ring on top it hung from, once
    ring: { at: [0, 2.6, 0], parent: "body", make(s) { s.ring(TIN2, 0, 0.26, 0, 0.26, 0.04, { r: [0, 0, 0] }); s.ball(BRASS, 0, 0, 0, 0.06); } },
  },
};
// a heron's leg, the knee behind: thigh, shin, three long toes and one back
function leg(s, k) {
  s.ball(TIN, 0, 0, 0, 0.1);
  s.cyl(REED, [0, 0, 0], [-0.22, -0.72, 0.04 * k], 0.06, 0.05, { seg: 8 });
  s.ball(REED, -0.22, -0.72, 0.04 * k, 0.075);
  s.cyl(REED, [-0.22, -0.72, 0.04 * k], [0.04, -1.56, 0.06 * k], 0.045, 0.04, { seg: 8 });
  for (const d of [-0.16, 0, 0.16]) s.cyl(REED, [0.04, -1.58, 0.06 * k], [0.36, -1.6, 0.06 * k + d], 0.025, 0.02, { seg: 5 });
  s.cyl(REED, [0.04, -1.58, 0.06 * k], [-0.18, -1.6, 0.06 * k], 0.022, 0.018, { seg: 5 });
}
export const SCALE_W = { wisp: 1.0, lantern: 1.12 };
export const GHOSTLY_W = { wisp: 0.86 };

const rest = (j) => j.userData.rest;
const bossOf = (f, a) => f.game?.enemies?.find((e) => e.id === a.id) || null;
const GREEN = new T.Color("#5aff9a");
export const CAST_W = {
  // it bobs, flickers, leans the way it drifts; it fades when it goes, and lights again nearer
  wisp(a, t, J, f, M) {
    const tt = f.t + a.seed, w = a.wind, s = a.strike;
    a.faint = (a.faint || 0) + ((a.mode === "gone" ? 1 : 0) - (a.faint || 0)) * Math.min(1, f.dt * 10);
    t.alpha = 1 - a.faint * 0.92;
    t.root.position.y = Math.sin(tt * 2.6) * 0.06; t.root.rotation.z = clamp(-a.vx * 0.002 * (a.face || 1), -0.25, 0.25) + Math.sin(tt * 1.8) * 0.05 - w * 0.12 + s * 0.2;
    const sq = 1 + Math.sin(tt * 5.3) * 0.05 + w * 0.12;
    J.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); J.body.rotation.y = Math.sin(tt * 1.1) * 0.2;
    J.tip.rotation.z = Math.sin(tt * 7) * 0.22 + w * 0.3; J.tip.rotation.x = Math.sin(tt * 5.1) * 0.15; J.tip.scale.set(1, 1 + Math.sin(tt * 9.3) * 0.16 + w * 0.3, 1); J.tip.position.y = rest(J.tip).y * sq;
    J.armF.rotation.z = Math.sin(tt * 3) * 0.25 + w * 1.0 - s * 1.5; J.armB.rotation.z = Math.sin(tt * 3.4 + 1) * 0.25 + w * 0.8 - s * 1.1;
    J.tail.rotation.y = tt * 3; J.tail.position.y = rest(J.tail).y + Math.sin(tt * 4) * 0.03;
    if (f.dt > 0 && Math.random() < 0.12 + a.faint * 0.5) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 0.4, a.y * 0.01 + 0.2 + Math.random() * 0.8, M.wz(a.z) + 0.2, { vy: 0.3 + Math.random() * 0.4, vx: -(a.face || 1) * 0.3, s: 0.16, col: Math.random() < 0.5 ? MINT : PALE, life: 0.7, drag: 0.5 });
  },
  // it wades: one long leg and then the other; its flame flickers and its face looks about; winding up, the door
  // swings open and the flame swells; it stamps at whoever comes too near; it flares when it is angry
  lantern(a, t, J, f, M) {
    const e = bossOf(f, a), B = e?.boss, tt = f.t, lit = B ? B.lid ?? 1 : 1, wind = B && B.wind >= 0 ? 1 - B.wind / (B.windup || 1) : 0, rage = a.rage || 0;
    const mv = Math.abs(a.vx) > 3, q = (J.legL.userData.q = (J.legL.userData.q || 0) + f.dt * (mv ? 5 : 0));
    const kick = B && B.kick >= 0 ? 1 - B.kick / 0.7 : 0, out = B && B.gone >= 0 ? 1 : 0;
    a.faint = (a.faint || 0) + (out - (a.faint || 0)) * Math.min(1, f.dt * 8);
    J.legL.rotation.z = mv ? Math.sin(q) * 0.38 : -kick * 0.7; J.legR.rotation.z = mv ? -Math.sin(q) * 0.38 : kick * 0.2;
    t.root.position.y = (mv ? Math.abs(Math.sin(q)) * 0.06 : 0) - smooth(kick) * 0.1 + Math.sin(tt * 1.3) * 0.02;
    J.body.rotation.z = Math.sin(tt * 1.7) * 0.035 - wind * 0.1 + kick * 0.12 + (mv ? Math.sin(q * 2) * 0.03 : 0); J.body.rotation.x = Math.sin(tt * 1.1) * 0.03;
    const glow = (0.2 + 0.8 * smooth(lit)) * (1 - a.faint * 0.85), big = glow * (1 + Math.sin(tt * 11) * 0.04 + Math.sin(tt * 6.3) * 0.04 + wind * 0.3 + rage * 0.15);
    J.flame.scale.set(big, big * (1 + Math.sin(tt * 8.7) * 0.05), big); J.flame.rotation.y = Math.sin(tt * 0.8) * 0.35; J.flame.rotation.z = Math.sin(tt * 2.2) * 0.05;
    J.licks.scale.set(big, big * (1 + Math.sin(tt * 9.1) * 0.2 + wind * 0.4), big); J.licks.rotation.z = Math.sin(tt * 6) * 0.18; J.licks.rotation.x = Math.sin(tt * 4.7) * 0.12;
    J.door.rotation.y = -smooth(wind) * 1.5 - Math.abs(Math.sin(tt * 0.9)) * 0.08;
    J.ring.rotation.x = Math.sin(tt * 2.3) * 0.3 + kick * 0.5; J.ring.rotation.z = Math.sin(tt * 1.7) * 0.15;
    if (rage > 0.02) t.body.emissive.add(GREEN.clone().multiplyScalar(rage * (0.12 + Math.sin(tt * 7) * 0.05)));
    if (f.dt > 0 && Math.random() < (0.25 + wind * 0.6 + rage * 0.3) * glow) { J.licks.getWorldPosition(M.tmp); M.dust(M.tmp.x + (Math.random() - 0.5) * 0.5, M.tmp.y + 0.3, M.tmp.z + (Math.random() - 0.5) * 0.5, { vx: (Math.random() - 0.5) * 0.4, vy: 0.6 + Math.random() * 0.6, s: 0.22, col: Math.random() < 0.5 ? MINT : "#f4ffb0", life: 0.9, drag: 0.5 }); }
  },
};

// the sparks on their way, the lines they will roll along, and the embers coming down onto their rings
export function createMarshBosses({ scene, dust, wx, wz, LANES }) {
  const solid = (make) => { const s = new Solid(); make(s); return { geo: weld(s.l), glow: s.glow.length ? weld(s.glow) : null }; };
  const body = toon(), ink = outline("#06281c", 0.03, 0.02), rim = outline("#8affc0", 0.06, 0.1), lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const pack = (m) => { const g = new T.Group(); g.add(new T.Mesh(m.geo, body), new T.Mesh(m.geo, ink), new T.Mesh(m.geo, rim)); if (m.glow) g.add(new T.Mesh(m.glow, lit)); g.visible = false; scene.add(g); return g; };
  // a spark: a small flame rolling along the ground, two eyes in it
  const sparkG = solid((s) => { flame(s, MINT, 0.5); s.ball(CORE, 0.05, -0.04, 0, [0.09, 0.09, 0.1], { glow: true }); for (const k of [-1, 1]) s.ball(BLACK, 0.13, 0.06, 0.06 * k, [0.025, 0.05, 0.035]); });
  // an ember: a falling coal of green fire
  const emberG = solid((s) => { s.add(new T.IcosahedronGeometry(1, 0), "#c8ff9a", { p: [0, 0, 0], s: [0.16, 0.16, 0.16], glow: true }); lick(s, MINT, 0, 0.06, 0, 0.3, 0.1, 0); });
  const sparks = Array.from({ length: 8 }, () => pack(sparkG)), embers = Array.from({ length: 8 }, () => pack(emberG));
  const c = document.createElement("canvas"); c.width = 8; c.height = 64;
  { const x = c.getContext("2d"), gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.35, "rgba(255,255,255,.55)"); gr.addColorStop(0.5, "rgba(255,255,255,1)"); gr.addColorStop(0.65, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 8, 64); }
  const tex = new T.CanvasTexture(c), plane = new T.PlaneGeometry(1, 1);
  plane.rotateX(-PI / 2);
  const strips = Array.from({ length: 8 }, () => { const m = new T.Mesh(plane, new T.MeshBasicMaterial({ map: tex, color: "#5aff9a", transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; m.renderOrder = 2; scene.add(m); return m; });
  let ns = 0;
  const strip = (x0, x1, z, depth, a) => { const m = strips[ns++]; if (!m) return; m.visible = true; m.position.set(wx((x0 + x1) / 2), 0.035, wz(z)); m.scale.set(Math.abs(x1 - x0) * 0.01, 1, depth * 2 * LANES); m.material.opacity = a; };
  function draw(f) {
    for (const o of sparks) o.visible = false;
    for (const o of embers) o.visible = false;
    for (const o of strips) o.visible = false;
    ns = 0;
    const g = f.game;
    if (!g) return;
    const e = g.enemies.find((o) => KINDS.includes(o.kind) && o.hp > 0 && o.boss);
    if (!e || (e.boss.state !== "fight" && e.boss.state !== "rage")) return;
    const B = e.boss, F = g.cfg.boss[e.kind].phases[B.phase - 1], d = e.x > g.wizard.x ? -1 : 1;
    if (B.wind >= 0) { const k = 1 - B.wind / (B.windup || 1); for (const z of B.lanes) strip(e.x + d * 90, e.x + d * (90 + F.note.life * Math.min(1, k * 1.4)), z, F.note.depth, 0.2 + k * 0.7); }
    B.tunes.forEach((s, i) => {
      const o = sparks[i]; if (!o) return;
      const hop = Math.abs(Math.sin(s.t * 8 + s.id)) * 0.2, x = wx(s.x), z = wz(s.z);
      o.visible = true; o.position.set(x, 0.22 + hop, z); o.rotation.set(0, s.dir > 0 ? 0 : PI, Math.sin(s.t * 8 + s.id) * 0.2);
      o.scale.set(1.5, 1.5 * (1 + Math.sin(s.t * 13 + s.id) * 0.12), 1.5);
      strip(s.x, s.x + s.dir * Math.max(60, Math.min(520, F.note.life - s.went)), s.z, F.note.depth, 0.35);
      if (f.dt > 0 && Math.random() < 0.6) dust(x - s.dir * 0.25, 0.3 + hop, z, { vx: -s.dir * 0.7, vy: 0.4, s: 0.2, col: Math.random() < 0.5 ? MINT : "#f4ffb0", life: 0.5 });
    });
    let nc = 0;
    for (const Z of B.warn || []) {
      if (Z.kind !== "ember") continue;
      const o = embers[nc++]; if (!o) break;
      const k = clamp(1 - Z.t / (Z.of || 1), 0, 1), fall = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
      o.visible = true; o.position.set(wx(Z.x), 0.1 + smooth(fall) * 7, wz(Z.z)); o.rotation.set(0, f.t * 3, PI); o.scale.setScalar(1.6);
      if (f.dt > 0 && fall < 0.95 && Math.random() < 0.5) dust(wx(Z.x), 0.3 + smooth(fall) * 7, wz(Z.z), { vy: 0.8, s: 0.24, col: MINT, life: 0.4 });
    }
    for (const L of B.drops || []) {
      if (L.t > 0.6) continue;
      const o = embers[nc++]; if (!o) break;
      o.visible = true; o.position.set(wx(L.x), 0.1, wz(L.z)); o.rotation.set(0, 0, 0); o.scale.setScalar(1.6 * (1 + L.t * 2) * (1 - L.t / 0.6));
      if (f.dt > 0 && Math.random() < 0.8) dust(wx(L.x) + (Math.random() - 0.5) * 0.8, 0.2, wz(L.z) + (Math.random() - 0.5) * 0.3, { vy: 1 + Math.random(), s: 0.26, col: Math.random() < 0.5 ? MINT : "#f4ffb0", life: 0.5 });
    }
  }
  return { draw };
}
