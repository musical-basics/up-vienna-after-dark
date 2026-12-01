// LAMPLIT TOYS, the small things: the bird, the cloud and the tin cat, stars that
// fall, what beaten enemies leave behind, the Bellringer's bells, lightning.
import { T, Solid, weld, mould, assemble, toon, outline, V } from "./toys-kit.js";
import { bell } from "./toys-figures2.js";
import { GOLD, WOOD } from "./toys-figures.js";
import { TAU, PI, clamp, lerp, smooth } from "./kit.js";

const solid = (make) => { const s = new Solid(); make(s); return { geo: weld(s.l), glow: s.glow.length ? weld(s.glow) : null }; };
export function createMagic({ scene, cfg, dust, burst, flash, wx, wz, dotTex, glowM, project, view, RIM, PLANS, LANES, fireL }) {
  const U = 0.01, body = toon(), ink = outline("#04050d", 0.018, 0.02), tmp = new T.Vector3();
  const halo = (col, s, o = 0.6) => { const h = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: col, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); h.scale.setScalar(s); return h; };
  const thing = (made, col, hs) => { const g = new T.Group(), m = new T.Mesh(made.geo, body); m.castShadow = true; g.add(m, new T.Mesh(made.geo, ink)); if (made.glow) g.add(new T.Mesh(made.glow, glowM)); if (col) { const h = halo(col, hs); g.add(h); g.userData.h = h; } g.visible = false; scene.add(g); return g; };
  const pool = (n, make) => { const l = Array.from({ length: n }, make); let i = 0; return { clear() { i = 0; for (const o of l) o.visible = false; }, next() { const o = l[i++]; if (o) o.visible = true; return o; } }; };

  const bellToy = solid((s) => bell(s, 0, 0.3, 0, 0.27));
  const bells = pool(6, () => { const g = thing(bellToy, "#ffb84d", 2.2); g.add(new T.Mesh(bellToy.geo, outline("#ffcf6a", 0.05, 0.1))); return g; });
  const DROP = {
    splash: thing(solid((s) => { s.ball("#ff8a2a", 0, 0.16, 0, 0.2); s.cone("#ffb03a", [0, 0.28, 0], [0.02, 0.58, 0], 0.16); s.ball("#ffe9a0", 0.04, 0.16, 0.14, 0.09, { glow: true }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; s.ball("#ff8a2a", Math.cos(a) * 0.3, 0.06, Math.sin(a) * 0.3, 0.07); } }), "#ff9a3c", 1.5),
    grenade: thing(solid((s) => { s.ball("#2b2f5c", 0, 0.22, 0, 0.22); s.ring(GOLD, 0, 0.22, 0, 0.225, 0.03, { r: [PI / 2, 0, 0] }); s.cyl("#5a6094", [0, 0.4, 0], [0, 0.48, 0], 0.07); s.tube("#e8d8b0", [[0, 0.48, 0], [0.06, 0.58, 0], [0.14, 0.6, 0.02]], 0.022, { seg: 8 }); s.ball("#ffcf4a", 0.16, 0.61, 0.02, 0.055, { glow: true }); s.star("#ff6b4a", 0, 0.22, 0.2, 0.11, 0.04); }), "#ff7a4a", 1.4),
    staff: thing(solid((s) => { s.cyl(WOOD, [-0.3, 0.08, 0], [0.26, 0.42, 0], 0.045); s.ring(GOLD, 0.1, 0.32, 0, 0.055, 0.025, { r: [0.5, PI / 2, 0] }); s.star("#ffe79a", 0.34, 0.47, -0.03, 0.19, 0.06, { glow: true }); s.star(GOLD, 0.34, 0.47, -0.05, 0.24, 0.04); s.box("#fff8ea", -0.06, 0.24, 0.06, 0.3, 0.1, 0.03, { r: [0, 0, 0.55] }); }), "#ffe08a", 2),
  };
  const spare = { splash: [], grenade: [], staff: [] };
  const dropOf = (kind, i) => { const l = spare[kind]; while (l.length <= i) { const g = l.length ? DROP[kind].clone() : DROP[kind]; if (l.length) scene.add(g); l.push(g); } return l[i]; };
  const bombs = pool(2, () => thing(solid((s) => { s.ball("#2b2f5c", 0, 0, 0, 0.2); s.ring(GOLD, 0, 0, 0, 0.205, 0.03, { r: [PI / 2, 0, 0] }); s.ball("#ffcf4a", 0.1, 0.26, 0, 0.07, { glow: true }); }), "#ff9a4a", 1.4));
  const dartToy = solid((s) => { s.cyl("#e8dcc0", [-0.26, 0, 0], [0.2, 0, 0], 0.026); s.cone("#cfd6e4", [0.18, 0, 0], [0.36, 0, 0], 0.06, { seg: 8 }); for (const a of [0, 2.1, 4.2]) s.box("#7fb4ff", -0.26, Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0.14, 0.09, 0.012, { r: [a, 0, 0] }); });
  const darts = pool(8, () => thing(dartToy, "#9fc8ff", 0.9));
  const stars = pool(14, () => thing(solid((s) => { s.star("#fff2a0", 0, 0, -0.04, 0.22, 0.08, { glow: true }); s.star(GOLD, 0, 0, -0.06, 0.27, 0.06); }), "#fff0a0", 1.6));
  const shards = pool(4, () => { const g = new T.Group(); g.add(halo("#ffcf5e", 1.3, 0.95)); g.visible = false; scene.add(g); return g; });
  const waves = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.RingGeometry(0.86, 1, 48), new T.MeshBasicMaterial({ color: "#ffb04a", transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -PI / 2; m.position.y = 0.05; m.visible = false; m.userData.t = 9; scene.add(m); return m; });
  let waveN = 0;
  function wave(x, z, r, col, time = 0.45) { const m = waves[waveN++ % waves.length]; m.position.x = wx(x); m.position.z = wz(z); m.userData = { t: 0, r: r * U, time }; m.material.color.set(col); }

  // friends
  const pets = new Map();
  function pet(id) { let t = pets.get(id); if (!t) { t = assemble(mould(id, PLANS[id]), { rim: RIM[id], rimW: 0.03, inkW: 0.016, glow: glowM }); scene.add(t.root); pets.set(id, t); } t.root.visible = true; return t; }
  function friends(f) {
    for (const t of pets.values()) t.root.visible = false;
    const g = f.game, S = f.stage, t = f.t;
    if (!g || S.wiz.fall > 0.5) return;
    if (g.P.bird) {
      const b = g.friends.bird, o = pet("bird"), h = 128 + Math.sin(t * 2.6) * 9;
      o.root.position.set(wx(b.x), h * U, wz(b.z)); o.root.scale.setScalar(0.98); o.yaw = o.yaw == null ? 0 : o.yaw + ((b.face > 0 ? -0.5 : -PI + 0.5) - o.yaw) * Math.min(1, f.dt * 10); o.root.rotation.set(0, o.yaw, Math.sin(t * 2) * 0.1 - clamp(Math.abs(b.vx) / 900) * 0.4);
      const fl = Math.sin(t * 26) * 0.9; o.J.wingA.rotation.x = -fl; o.J.wingB.rotation.x = fl; o.J.key.rotation.x = -t * 9; o.J.head.rotation.y = Math.sin(t * 1.7) * 0.3;
    }
    if (g.P.cloud) {
      const p = S.cloudAt(), o = pet("cloud"), hit = S.zaps.some((z) => z.t < 0.12);
      o.root.position.set(wx(p.x), p.h * U, wz(p.z)); o.root.scale.setScalar(0.95 + (hit ? 0.12 : 0)); o.root.rotation.set(0.1, Math.sin(t * 0.7) * 0.2, Math.sin(t * 1.2) * 0.06); o.body.emissive.setRGB(0.7, 0.8, 1).multiplyScalar(hit ? 0.9 : 0.06);
      if (f.dt > 0 && Math.random() < 0.12) dust(wx(p.x) + (Math.random() - 0.5) * 0.6, p.h * U - 0.25, wz(p.z), { vy: -2, g: 4, s: 0.1, col: "#9fc4ff", life: 0.6 });
    }
    if (g.P.cat) {
      const c = g.friends.cat, o = pet("cat"), mv = Math.abs(c.vx) > 12, q = c.x * 0.055, k = c.pounce > 0 ? Math.sin((1 - c.pounce / 0.3) * PI) : 0;
      o.root.position.set(wx(c.x) + k * c.face * 0.2, Math.abs(Math.sin(q)) * 0.04 * (mv ? 1 : 0) + k * 0.4, wz(c.z)); o.root.scale.setScalar(0.95);
      o.yaw = o.yaw == null ? 0 : o.yaw + ((c.face > 0 ? -0.6 : -PI + 0.6) - o.yaw) * Math.min(1, f.dt * 12); o.root.rotation.set(0, o.yaw, k * 0.3);
      for (const [n, d] of [["legA", 1], ["legD", 1], ["legB", -1], ["legC", -1]]) o.J[n].rotation.z = mv ? Math.sin(q * 2) * 0.8 * d : k * 0.8;
      o.J.tail.rotation.x = Math.sin(t * 3) * 0.3; o.J.tail.rotation.z = -0.1 + Math.sin(t * 5) * 0.1; o.J.head.rotation.set(0, Math.sin(t * 1.4) * 0.3 * (mv ? 0 : 1), k * 0.3); o.J.key.rotation.x = -t * 6;
    }
  }
  function drops(f) {
    const g = f.game;
    for (const l of Object.values(spare)) for (const o of l) o.visible = false;
    for (const o of Object.values(DROP)) o.visible = false;
    if (!g) return;
    const n = { splash: 0, grenade: 0, staff: 0 };
    for (const d of g.drops) {
      const o = dropOf(d.kind, n[d.kind]++), b = clamp(d.t / 0.4), end = cfg.drops.life - d.t;
      o.visible = end > 4 || Math.sin(f.t * 16) > -0.3;
      o.position.set(wx(d.x), 0.1 + Math.abs(Math.sin(f.t * 2.4 + d.id)) * 0.14 + Math.sin(b * PI) * 0.6, wz(d.z)); o.rotation.y = f.t * 1.8 + d.id; o.scale.setScalar(0.9 * b);
      if (f.dt > 0 && Math.random() < 0.3) dust(wx(d.x) + (Math.random() - 0.5) * 0.4, 0.1, wz(d.z), { vy: 1.2, s: 0.2, col: { splash: "#ff9a3c", grenade: "#ff7a4a", staff: "#ffe08a" }[d.kind], life: 0.7, drag: 0.4 });
    }
  }
  function falling(f) {
    const g = f.game;
    stars.clear(); bombs.clear(); bells.clear(); shards.clear(); darts.clear();
    if (!g) return;
    for (const k of g.spells) if (k.K.dart) { const o = darts.next(); if (!o) break; o.position.set(wx(k.x), 0.6, wz(k.z)); o.rotation.set(0, k.dir > 0 ? 0 : PI, 0); o.scale.setScalar(1.25); if (f.dt > 0) dust(o.position.x, 0.6, o.position.z, { vx: -k.dir * 0.4, s: 0.18, col: "#9fc8ff", life: 0.3 }); }
    for (const s of g.falls) {
      const k = clamp(s.t / s.dur);
      if (s.what === "star") {
        if (s.t < 0) continue;
        const o = stars.next(); if (!o) continue;
        o.position.set(wx(s.x) - (1 - k) * 2.2, 0.3 + (1 - k) * 6, wz(s.z)); o.rotation.z = f.t * 9; o.scale.setScalar(1);
        if (f.dt > 0) for (let i = 0; i < 2; i++) dust(o.position.x, o.position.y, o.position.z, { vx: -1.6, vy: 2.6, s: 0.34, col: i ? "#fff2a0" : "#ffd24a", life: 0.4 });
      } else {
        const o = bombs.next(); if (!o) continue;
        o.position.set(wx(lerp(s.x0, s.x, k)), 0.9 + Math.sin(k * PI) * 2.2 - k * 0.7, wz(lerp(s.z0, s.z, k))); o.rotation.set(f.t * 7, f.t * 9, 0);
        if (f.dt > 0) dust(o.position.x, o.position.y + 0.2, o.position.z, { vy: 0.6, s: 0.3, col: "#ffb03a", life: 0.4 });
      }
    }
    const st = f.stage.staff();
    for (const k of g.spells) {
      if (!k.bell) continue;
      const o = bells.next(); if (!o) continue;
      const sw = Math.sin(f.t * 8 + k.id);
      o.position.set(wx(k.x), 0.62 + Math.sin(f.t * 4 + k.id) * 0.05, wz(k.z)); o.rotation.set(0, 0.4, sw * 0.5); o.scale.setScalar(1.05);
      if (f.dt > 0 && Math.random() < 0.6) dust(o.position.x + k.dir * -0.2, 0.6 + (Math.random() - 0.5) * 0.3, o.position.z, { vx: -k.dir * 0.8, s: 0.26, col: "#ffcf6a", life: 0.5 });
      if (k.met != null) { const u = 1 - clamp(k.met / cfg.boss.counterFlight), q = shards.next(); if (q) { q.position.set(lerp(wx(st.x), wx(k.x), u), lerp(st.h * U, 0.7, u) + Math.sin(u * PI) * 0.3, lerp(wz(st.z), wz(k.z), u) + 0.1); if (f.dt > 0) for (let i = 0; i < 4; i++) dust(q.position.x, q.position.y, q.position.z, { vx: (Math.random() - 0.5), vy: (Math.random() - 0.5), s: 0.36, col: i % 2 ? "#ff8a2a" : "#ffd24a", life: 0.35 }); } }
    }
  }
  // an end like no other: bells rain, and the sky joins in
  let fin = null;
  function finale(x, z) { fin = { x, z, t: 0, next: 0 }; burst(x, 1.4, z, 90, ["#ffd86a", "#f4ead0", "#ffffff", "#ffb03a"], 7, { s: 0.42, life: 1.2 }); flash(x, 1.4, z, 4.5, "#ffd86a"); wave(x * 100, 0.5, 420, "#ffd86a", 0.9); }
  function fireworks(f) {
    if (!fin) return;
    fin.t += f.dt; fin.next -= f.dt;
    if (fin.next <= 0 && fin.t < 3.4) { fin.next = 0.26; const x = fin.x + (Math.random() - 0.6) * 9, y = 3 + Math.random() * 2.4, c = ["#ffd86a", "#ff8fb1", "#7be3ff", "#a4dd55", "#c98bff"][Math.floor(Math.random() * 5)]; for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU, v = 2.6 + Math.random() * 0.8; dust(x, y, -2.4, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 1.6, s: 0.34, col: i % 3 ? c : "#ffffff", life: 1.1 + Math.random() * 0.4, drag: 0.8 }); } flash(x, y, -2.4, 1.6, c); }
    if (fin.t > 5) fin = null;
  }
  function draw(f) {
    friends(f); drops(f); falling(f); fireworks(f);
    for (const m of waves) { const u = m.userData; u.t += f.dt; const k = u.t / u.time; m.visible = k < 1; if (m.visible) { m.scale.setScalar(0.1 + (1 - (1 - k) ** 2) * u.r); m.material.opacity = 0.9 * (1 - k); } }
  }
  function event(ev, f) {
    if (ev.type === "puff") { const x = wx(ev.x), z = wz(ev.z); burst(x, 0.12, z, 9, ["#8a84a8", "#b8b0cc", "#5a5678"], 1.5, { s: 0.36, g: 1.2, life: 0.6 }); flash(x, 0.12, z, 0.5, "#c9b89a"); wave(ev.x, ev.z, 46, "#c9b89a", 0.35); }
    if (ev.type === "revive") { const x = wx(f.wiz.x), z = wz(f.wiz.z); flash(x, 0.9, z, 3, "#ffd86a"); burst(x, 0.9, z, 60, ["#ffd86a", "#ffffff", "#8ff0b8"], 5, { s: 0.4 }); wave(f.wiz.x, f.wiz.z, 260, "#ffd86a", 0.8); }
    if (ev.type === "splash") { wave(ev.x, ev.z, ev.r, "#ff9a3c"); burst(wx(ev.x), 0.5, wz(ev.z), 10, ["#ff9a3c", "#ffd86a"], 3.4, { s: 0.3 }); }
    if (ev.type === "star") { const x = wx(ev.x), z = wz(ev.z); burst(x, 0.5, z, 16, ["#fff2a0", "#ffd24a", "#ffffff"], 3.4); flash(x, 0.5, z, 0.9, "#fff2a0"); wave(ev.x, ev.z, ev.r, "#fff2a0", 0.3); }
    if (ev.type === "boom") { const x = wx(ev.x), z = wz(ev.z); burst(x, 0.6, z, 80, ["#ffd24a", "#ff7a20", "#ff4a1e", "#ffffff", "#5a5a7a"], 6.5, { s: 0.46, life: 0.9 }); flash(x, 0.6, z, 3.2, "#ffb03a"); flash(x, 0.6, z, 2, "#ffffff"); wave(ev.x, ev.z, ev.r, "#ff9a3c", 0.6); fireL[1].position.set(x, 1, z + 0.6); fireL[1].intensity = 30; }
    if (ev.type === "zap") { const x = wx(ev.x), y = (ev.y || 0) * U + 0.5, z = wz(ev.z); burst(x, y, z + 0.2, 14, ["#cfe0ff", "#ffffff", "#8fb4ff"], 3.4); flash(x, y, z, 1, "#cfe0ff"); }
    if (ev.type === "bellmet") { const x = wx(ev.x), z = wz(ev.z); burst(x, 0.7, z, 30, ["#ffd86a", "#fff3c0", "#ff9a3c"], 4.6, { s: 0.34 }); flash(x, 0.7, z, 1.7, "#ffd86a"); wave(ev.x, ev.z, 120, "#ffd86a", 0.35); }
    if (ev.type === "drink") { const x = wx(f.wiz.x), z = wz(f.wiz.z), cols = ev.what === "health" ? ["#ff6f81", "#ffd0d8", "#ffffff"] : ["#5aa8ff", "#cfe6ff", "#ffffff"]; for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU * 2, r = 0.5 + (i % 3) * 0.12; dust(x + Math.cos(a) * r, 0.1 + (i / 34) * 1.3, z + Math.sin(a) * r * 0.6 + 0.2, { vy: 1.1 + Math.random() * 0.8, s: 0.28, col: cols[i % 3], life: 0.7 + Math.random() * 0.4, drag: 0.5 }); } flash(x, 0.8, z, 1.5, cols[0]); wave(f.wiz.x, f.wiz.z, 110, cols[0], 0.5); }
    if (ev.type === "cloudhop") burst(wx(ev.x), 2.2, wz(ev.z), 14, ["#9aa2d6", "#c8d0f0"], 1.6, { s: 0.4, g: 0 });
    if (ev.type === "take") { const x = wx(f.wiz.x), z = wz(f.wiz.z); burst(x, 0.9, z + 0.2, 26, { splash: ["#ff9a3c", "#ffd86a"], grenade: ["#ff7a4a", "#ffd86a"], staff: ["#ffe08a", "#ffffff", "#c98bff"] }[ev.kind], 3.4); flash(x, 0.9, z, 1.4, "#ffe08a"); }
    if (ev.type === "boss-land") { const x = wx(ev.x), z = wz(ev.z); wave(ev.x, ev.z, 380, "#ffcf6a", 0.7); for (let i = 0; i < 50; i++) { const a = Math.random() * TAU; dust(x + Math.cos(a) * 0.6, 0.1, z + Math.sin(a) * 0.5, { vx: Math.cos(a) * 4, vz: Math.sin(a) * 2, vy: 0.6 + Math.random() * 1.6, g: 3, s: 0.5, col: i % 3 ? "#8a7a9a" : "#e8c46a", life: 0.9 }); } }
    if (ev.type === "boss-rage") { const a = f.stage.actors.get(ev.enemy); if (a) { flash(wx(a.x), 1.8, wz(a.z), 3.4, "#ff6a3a"); wave(a.x, a.z, 520, "#ff6a3a", 1); burst(wx(a.x), 1.8, wz(a.z), 60, ["#ff6a3a", "#ffd24a", "#ffffff"], 6, { s: 0.4 }); } }
    if (ev.type === "heal") { const a = f.stage.actors.get(ev.ally); if (a) { flash(wx(a.x), 0.8, wz(a.z), 1.5, "#46e08a"); burst(wx(a.x), 0.8, wz(a.z) + 0.2, 20, ["#46e08a", "#d6ffe4", "#8ff0b8"], 2.4, { g: -1 }); wave(a.x, a.z, 90, "#46e08a", 0.5); } }
    if (ev.type === "allydown") burst(wx(ev.x), 0.5, wz(ev.z), 30, ["#8ff0b8", "#dfe6f4", "#5a6a94"], 3);
    if (ev.type === "allyhit" || ev.type === "pounce") { const a = f.stage.actors.get(ev.enemy); if (a) burst(wx(a.x), (a.y + a.tall * 0.45) * U, wz(a.z) + 0.2, 6, ["#ffffff", "#c9ffe0"], 2.2); }
    if (ev.type === "boss-bats") wave(f.wiz.x + 500, 0.5, 260, "#e0a878", 0.5);
  }
  // lightning, drawn on the glass: a jagged line, thick and then thin
  function jag(c, p, q, seed, t, col, w) {
    const n = Math.max(4, Math.round(Math.hypot(q.x - p.x, q.y - p.y) / 34)), pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n, e = Math.sin(u * PI), r = (k) => { const s = Math.sin((seed * 7.1 + i * 13.7 + k * 5.3 + Math.floor(t * 30) * 3.1) * 12.9898) * 43758.5; return (s - Math.floor(s) - 0.5) * 2; }; pts.push([lerp(p.x, q.x, u) + r(1) * 15 * e, lerp(p.y, q.y, u) + r(2) * 15 * e]); }
    c.lineJoin = "round"; c.lineCap = "round";
    for (const [lw, k, a] of [[w * 3.2, col, 0.28], [w * 1.5, col, 0.8], [w * 0.6, "#ffffff", 1]]) { c.globalAlpha = a; c.strokeStyle = k; c.lineWidth = lw; c.beginPath(); pts.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); c.stroke(); }
    c.globalAlpha = 1;
  }
  function overlay(c, f) {
    c.save(); c.globalCompositeOperation = "lighter";
    for (const z of f.stage.zaps) { const k = 1 - z.t / z.life, p = project(z.x0, z.z0, z.h0, f), q = project(z.x1, z.z1, z.h1, f); jag(c, p, q, z.seed, f.t, z.col, 2 + 4 * k); }
    for (const B of f.stage.bolts.values()) if (B.spell === "lightning" && B.by === "fire" && B.p > 0) {
      const at = (p) => { const x = lerp(B.x0, B.x1, p), z = lerp(B.z0, B.z1, p), h = lerp(B.h0, B.h1, p); return project(x, z, h, f); };
      jag(c, at(Math.max(0, B.p - 0.34)), at(B.p), B.id, f.t, { red: "#ff8a6a", blue: "#8fd0ff", purple: "#d9a6ff" }[B.fire] || "#fff2a0", 4);
    }
    c.restore();
  }
  function leave() { fin = null; for (const t of pets.values()) t.root.visible = false; for (const l of Object.values(spare)) for (const o of l) o.visible = false; for (const m of waves) { m.visible = false; m.userData.t = 9; } stars.clear(); bombs.clear(); bells.clear(); shards.clear(); darts.clear(); }
  return { draw, event, overlay, finale, wave, leave };
}
