// LAMPLIT TOYS: the Music Box of Claude's Für Elise. A giant wind-up box on gold feet,
// painted cream and rose; through the glass in its front the pinned drum turns against the
// comb; its lid opens on a mirror, and on top a dancer turns. She throws the notes you step
// away from (bosses/music-box.js); here they are drawn, with the lines they will roll along.
// Looking along +x, standing on y = 0, one unit = 100 of the game's.
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { GOLD, WHITE, BLACK } from "./toys-figures.js";
import { TAU, PI, clamp, smooth } from "./kit.js";

const CREAM = "#f6e8d4", ROSE = "#e07aa0", DEEP = "#9a3a6c", BRASS = "#d9a441", GLASS = "#2a2440", SKY = "#cfe4ff";
const W = 2.1, H = 1.55, D = 2.8, Y0 = 0.22;      // the box: deep (x), high, wide (z); it stands on its feet this high

// a gold edge along a box's corner
const edge = (s, a, b, r = 0.035) => s.cyl(GOLD, a, b, r, r, { seg: 8 });
export const PLANS_MB = {
  musicbox: {
    body: { at: [0, 0, 0], make(s) {
      for (const x of [-1, 1]) for (const z of [-1, 1]) { s.ball(GOLD, x * (W / 2 - 0.14), 0.13, z * (D / 2 - 0.16), 0.14); s.cyl(GOLD, [x * (W / 2 - 0.14), 0.13, z * (D / 2 - 0.16)], [x * (W / 2 - 0.14), Y0 + 0.02, z * (D / 2 - 0.16)], 0.06); }
      // the plinth, the box, its rim
      s.box(DEEP, 0, Y0 + 0.07, 0, W + 0.16, 0.14, D + 0.16);
      s.box(CREAM, 0, Y0 + 0.14 + H / 2, 0, W, H, D);
      s.box(DEEP, 0, Y0 + 0.14 + H - 0.04, 0, W + 0.1, 0.1, D + 0.1);
      const top = Y0 + 0.14 + H, bot = Y0 + 0.14;
      for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, D / 2]) edge(s, [x, bot, z], [x, top, z]);
      for (const y of [bot, top - 0.1]) { for (const x of [-W / 2 - 0.02, W / 2 + 0.02]) edge(s, [x, y, -D / 2], [x, y, D / 2], 0.03); for (const z of [-D / 2 - 0.02, D / 2 + 0.02]) edge(s, [-W / 2, y, z], [W / 2, y, z], 0.03); }
      // rose panels on the sides, a gold star on each, little hearts in the corners
      for (const k of [-1, 1]) {
        s.box(ROSE, 0, bot + H / 2, k * (D / 2 + 0.005), W - 0.36, H - 0.4, 0.02);
        s.box(CREAM, 0, bot + H / 2, k * (D / 2 + 0.012), W - 0.56, H - 0.6, 0.02);
        s.star(GOLD, 0, bot + H / 2, k * (D / 2 + 0.02) - (k < 0 ? 0.05 : 0), 0.3, 0.05);
        for (const [x, y] of [[-0.72, 0.3], [0.72, 0.3], [-0.72, H - 0.3], [0.72, H - 0.3]]) s.ball(ROSE, x, bot + y, k * (D / 2 + 0.02), [0.07, 0.07, 0.03]);
      }
      // the front: a dark window, the comb before it, and a little brass plate
      s.box(GOLD, W / 2 + 0.01, bot + H * 0.56, 0, 0.04, H * 0.62, D * 0.72);
      s.box(GLASS, W / 2 + 0.03, bot + H * 0.56, 0, 0.02, H * 0.54, D * 0.64);
      for (let i = 0; i < 18; i++) s.box(BRASS, W / 2 + 0.08, bot + 0.64 + (i % 4) * 0.008, -D * 0.29 + i * (D * 0.58 / 17), 0.06, 0.22, 0.05);
      s.box(BRASS, W / 2 + 0.08, bot + 0.5, 0, 0.12, 0.08, D * 0.62);
      s.box(GOLD, W / 2 + 0.03, bot + 0.16, 0, 0.03, 0.14, 0.6); s.box(DEEP, W / 2 + 0.045, bot + 0.16, 0, 0.01, 0.07, 0.46);
      // on top, round the dancer's stage: a ring of pearls
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; s.ball(WHITE, Math.cos(a) * 0.62, top + 0.03, Math.sin(a) * 0.62, 0.055); }
      s.lathe(ROSE, [[0.001, top], [0.5, top], [0.52, top + 0.05], [0.001, top + 0.06]], { seg: 24 });
    } },
    // the drum: brass, with its pins, turning in front of the glass against the comb
    drum: { at: [W / 2 + 0.2, Y0 + 0.14 + 0.97, 0], parent: "body", make(s) {
      s.cyl(BRASS, [0, 0, -D * 0.3], [0, 0, D * 0.3], 0.2, 0.2, { seg: 18 });
      for (let i = 0; i < 46; i++) { const a = (i * 2.39) % TAU, z = -D * 0.28 + ((i * 0.618) % 1) * D * 0.56; s.ball("#fff0b0", Math.cos(a) * 0.21, Math.sin(a) * 0.21, z, 0.025); }
      for (const z of [-D * 0.3, D * 0.3]) s.cyl(GOLD, [0, 0, z], [0, 0, z * 1.04], 0.24, 0.24, { seg: 18 });
    } },
    // the lid, hinged at the back: rose and gold outside, a mirror inside
    lid: { at: [-W / 2 - 0.04, Y0 + 0.14 + H + 0.02, 0], parent: "body", make(s) {
      s.box(DEEP, W / 2 + 0.04, 0.06, 0, W + 0.12, 0.12, D + 0.12);
      s.box(ROSE, W / 2 + 0.04, 0.14, 0, W - 0.1, 0.06, D - 0.1);
      s.box(SKY, W / 2 + 0.04, -0.005, 0, W - 0.3, 0.02, D - 0.3, { glow: true });
      for (let i = 0; i < 4; i++) s.ring(GOLD, W / 2 + 0.04, 0.18, 0, 0.3 + i * 0.22, 0.025, { r: [PI / 2, 0, 0] });
      s.star(GOLD, W / 2 + 0.04, 0.19, 0, 0.22, 0.05, { r: [-PI / 2, 0, 0] });
      for (const z of [-D / 2 + 0.3, D / 2 - 0.3]) s.cyl(GOLD, [0, 0.02, z], [0.16, 0.02, z], 0.05, 0.05, { seg: 10 });
    } },
    // the key in its back: three loops of gold, as big as a cartwheel
    key: { at: [-W / 2 - 0.02, Y0 + 0.14 + H * 0.55, 0], parent: "body", make(s) {
      s.cyl(GOLD, [0, 0, 0], [-0.42, 0, 0], 0.07, 0.07, { seg: 10 });
      s.ball(GOLD, -0.42, 0, 0, 0.11);
      for (const a of [0, 2.094, 4.189]) { const y = Math.cos(a) * 0.36, z = Math.sin(a) * 0.36; s.ring(GOLD, -0.46, y, z, 0.24, 0.06, { r: [0, PI / 2, a] }); s.ball(ROSE, -0.46, y * 1.0, z * 1.0, 0.08); }
    } },
    // the dancer on her stage: a pink tutu, arms over her head, on one toe
    dancer: { at: [0, Y0 + 0.14 + H + 0.08, 0], parent: "body", make(s) {
      s.cyl(GOLD, [0, 0, 0], [0, 0.18, 0], 0.05, 0.05, { seg: 8 });
      s.lathe(ROSE, [[0.001, 0.16], [0.34, 0.16], [0.36, 0.2], [0.001, 0.22]], { seg: 22 });
      s.cyl("#ffe0e8", [0, 0.22, 0], [0, 0.78, 0], 0.035, 0.05, { seg: 8 });
      s.cyl("#ffe0e8", [0, 0.6, 0], [0.26, 0.46, 0.08], 0.032, 0.04, { seg: 8 });
      s.cyl("#ffe0e8", [0.26, 0.46, 0.08], [0.06, 0.32, 0.08], 0.03, 0.03, { seg: 8 });
      for (let i = 0; i < 3; i++) s.lathe(i % 2 ? "#ffd2e4" : "#fff2f8", [[0.06, 0.84 + i * 0.03], [0.5 - i * 0.08, 0.74 + i * 0.05], [0.46 - i * 0.08, 0.8 + i * 0.05], [0.06, 0.92 + i * 0.02]], { seg: 26 });
      s.lathe("#ff9ac0", [[0.001, 0.86], [0.13, 0.88], [0.15, 1.02], [0.11, 1.2], [0.001, 1.22]], { seg: 18 });
      s.cyl("#ffe7d6", [0, 1.2, 0], [0, 1.3, 0], 0.045, 0.045, { seg: 8 });
      s.ball("#ffe7d6", 0, 1.42, 0, [0.13, 0.15, 0.13]);
      s.ball("#5a3020", -0.03, 1.5, 0, [0.12, 0.1, 0.12]); s.ball("#5a3020", -0.08, 1.6, 0, 0.07);
      s.ball(BLACK, 0.12, 1.44, 0.05, 0.018); s.ball(BLACK, 0.12, 1.44, -0.05, 0.018); s.ball("#ff8aa8", 0.12, 1.39, 0, [0.02, 0.012, 0.035]);
      s.ring(GOLD, -0.02, 1.57, 0, 0.1, 0.018, { r: [PI / 2, 0.3, 0] });
    } },
    arms: { at: [0, 1.17, 0], parent: "dancer", make(s) {
      for (const k of [-1, 1]) s.tube("#ffe7d6", [[0, 0, 0.1 * k], [0.04, 0.2, 0.22 * k], [0.06, 0.42, 0.16 * k], [0.04, 0.52, 0.03 * k]], 0.03, { seg: 10 });
      s.ball("#fff4b0", 0.05, 0.55, 0, 0.06, { glow: true });
    } },
  },
};
export const SCALE_MB = { musicbox: 1.3 };

const bossOf = (f, a) => f.game?.enemies?.find((e) => e.id === a.id) || null;
export const CAST_MB = {
  // it rocks a little as it plays, the drum and the key turn; the lid opens on its dancer, who
  // turns on her toe, faster when she winds up, and throws with both arms
  musicbox(a, t, J, f, M) {
    const e = bossOf(f, a), B = e?.boss, tt = f.t, lid = B ? B.lid ?? 1 : 1, wind = B && B.wind >= 0 ? 1 - B.wind / (B.windup || 1) : 0, rage = B?.state === "rage";
    t.root.rotation.y = a.face > 0 ? -1.2 : -PI + 1.2;
    t.root.rotation.z = Math.sin(tt * 2.1) * 0.012 + (a.vx ? Math.sin(tt * 9) * 0.01 : 0);
    t.root.position.y = Math.abs(Math.sin(tt * 4.2)) * 0.012;
    J.drum.rotation.z = -tt * 0.9;
    J.key.rotation.x = tt * 0.7;
    J.lid.rotation.z = smooth(lid) * 1.95 + (B?.kick >= 0 ? Math.sin(tt * 30) * 0.05 : 0) - (B?.kick >= 0 ? 0.6 * (1 - B.kick / 0.7) : 0);
    const up = smooth(clamp((lid - 0.4) / 0.6, 0, 1));
    J.dancer.visible = up > 0.02;
    J.dancer.scale.setScalar(Math.max(0.02, up));
    J.dancer.rotation.y = (J.dancer.userData.a = (J.dancer.userData.a || 0) + f.dt * (1.4 + wind * 9 + (rage ? 14 : 0)));
    J.dancer.position.y = J.dancer.userData.rest.y + Math.sin(tt * 2.4) * 0.03;
    J.arms.rotation.z = -wind * 0.5;
    J.arms.rotation.x = Math.sin(tt * 2) * 0.1;
    if (f.dt > 0 && up > 0.5 && Math.random() < 0.25 + wind * 0.5) { J.arms.getWorldPosition(M.tmp); M.dust(M.tmp.x, M.tmp.y + 0.35, M.tmp.z, { vx: (Math.random() - 0.5) * 0.6, vy: 0.4 + Math.random() * 0.5, s: 0.2, col: Math.random() < 0.5 ? "#ffd2ea" : "#fff2a8", life: 0.8, drag: 0.6 }); }
  },
};

// the notes in the air, and the lines they will roll along
export function createMusicBox({ scene, dust, wx, wz, LANES }) {
  const solid = (make) => { const s = new Solid(); make(s); return { geo: weld(s.l), glow: s.glow.length ? weld(s.glow) : null }; };
  const body = toon(), ink = outline("#2a0a20", 0.03, 0.02), rim = outline("#ff8ac4", 0.06, 0.1), lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const shapes = [
    solid((s) => { s.ball("#fff2fa", 0, 0, 0, [0.2, 0.15, 0.13], { r: [0, 0, 0.45], glow: true }); s.box("#fff2fa", 0.17, 0.42, 0, 0.05, 0.8, 0.05); s.tube("#ffd2ea", [[0.17, 0.8, 0], [0.32, 0.6, 0], [0.34, 0.38, 0]], 0.04, { seg: 10 }); }),
    solid((s) => { for (const x of [0, 0.42]) { s.ball("#fff2fa", x, x * 0.25, 0, [0.18, 0.14, 0.12], { r: [0, 0, 0.45], glow: true }); s.box("#fff2fa", x + 0.15, 0.4 + x * 0.25, 0, 0.05, 0.76, 0.05); } s.box("#ffd2ea", 0.36, 0.8, 0, 0.5, 0.09, 0.07, { r: [0, 0, 0.24] }); }),
  ];
  const notes = Array.from({ length: 8 }, (_, i) => {
    const m = shapes[i % 2], g = new T.Group(), b = new T.Mesh(m.geo, body);
    g.add(b, new T.Mesh(m.geo, ink), new T.Mesh(m.geo, rim)); if (m.glow) g.add(new T.Mesh(m.glow, lit));
    g.visible = false; scene.add(g); return g;
  });
  // a line on the ground: bright in the middle, soft at the edges
  const c = document.createElement("canvas"); c.width = 8; c.height = 64;
  { const x = c.getContext("2d"), gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.35, "rgba(255,255,255,.55)"); gr.addColorStop(0.5, "rgba(255,255,255,1)"); gr.addColorStop(0.65, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 8, 64); }
  const tex = new T.CanvasTexture(c), plane = new T.PlaneGeometry(1, 1);
  plane.rotateX(-PI / 2);
  const strips = Array.from({ length: 8 }, () => { const m = new T.Mesh(plane, new T.MeshBasicMaterial({ map: tex, color: "#ff6ab4", transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; m.renderOrder = 2; scene.add(m); return m; });
  let ns = 0;
  const strip = (x0, x1, z, depth, a) => { const m = strips[ns++]; if (!m) return; m.visible = true; m.position.set(wx((x0 + x1) / 2), 0.035, wz(z)); m.scale.set(Math.abs(x1 - x0) * 0.01, 1, depth * 2 * LANES); m.material.opacity = a; };
  function draw(f) {
    for (const o of notes) o.visible = false;
    for (const o of strips) o.visible = false;
    ns = 0;
    const g = f.game;
    if (!g) return;
    const e = g.enemies.find((o) => o.kind === "musicbox" && o.hp > 0 && o.boss);
    if (!e || (e.boss.state !== "fight" && e.boss.state !== "rage")) return;
    const B = e.boss, F = g.cfg.boss.musicbox.phases[B.phase - 1], d = e.x > g.wizard.x ? -1 : 1;
    if (B.wind >= 0) { const k = 1 - B.wind / (B.windup || 1); for (const z of B.lanes) strip(e.x + d * 90, e.x + d * (90 + F.note.life * Math.min(1, k * 1.4)), z, F.note.depth, 0.2 + k * 0.7); }
    B.tunes.forEach((s, i) => {
      const o = notes[i]; if (!o) return;
      const hop = Math.abs(Math.sin(s.t * 7 + s.id)) * 0.32, x = wx(s.x), z = wz(s.z);
      o.visible = true; o.position.set(x, 0.18 + hop, z); o.rotation.set(0, -0.4, Math.sin(s.t * 7 + s.id) * 0.25 * s.dir);
      o.scale.setScalar(1.25);
      strip(s.x, s.x + s.dir * Math.max(60, Math.min(520, F.note.life - s.went)), s.z, F.note.depth, 0.35);
      if (f.dt > 0 && Math.random() < 0.6) dust(x - s.dir * 0.25, 0.3 + hop, z, { vx: -s.dir * 0.8, vy: 0.3, s: 0.22, col: Math.random() < 0.5 ? "#ff9ad0" : "#fff2a8", life: 0.5 });
    });
  }
  return { draw };
}
