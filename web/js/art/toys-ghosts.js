// LAMPLIT TOYS, the ghosts when they are called: Beethoven's, huge behind the street, who knocks; Mozart's, who runs
// across it; Chopin's, who sways at the back while a moonlit hush drifts over the street; Liszt's, who floats over the
// wizard and flings little bells; Bach's, who plays behind a row of organ pipes that rises across the street; and
// Rachmaninoff's, tall at the back, whose great bells fall on the strongest. Looks only: what they do is in ghosts.js.
import { T } from "./toys-kit.js";
import { GHOSTLY } from "./toys-cast2.js";
import { smooth, clamp, TAU, PI } from "./kit.js";

export function createGhosts({ scene, cam, mould, assemble, PLANS, glowM, dust, dotTex, EYE, FIG, wx = (x) => x * 0.01, wz = (z) => (z - 0.5) * 5.4, U = 0.01, burst = () => {}, flash = () => {} }) {
  const toys = {}, live = [];
  const RIM = { beethoven: "#8fb8ff", mozart: "#ff9ad8", chopin: "#b8c8ff", liszt: "#d8b8ff", bach: "#ffd890", rachmaninoff: "#9fe0f0" };
  const GLOW = { beethoven: "#3a58b0", mozart: "#8a2c64", chopin: "#3a4aa0", liszt: "#5a3a9a", bach: "#4a3410", rachmaninoff: "#2a6a7a" };
  const STAY = { beethoven: 6.8, mozart: 4.6, chopin: 9.5, liszt: 4.2, bach: 7.5, rachmaninoff: 4.4 };
  const make = (key, plan, rim, alpha) => { const t = assemble(mould(key, plan), { rim, rimW: 0.075, inkW: 0.02, glow: glowM }); t.body.transparent = true; t.body.depthWrite = true; t.alpha = alpha; t.root.visible = false; t.root.traverse((o) => { o.castShadow = false; }); scene.add(t.root); return t; };
  const toyOf = (who) => { if (!toys[who]) { const t = make("ghost-" + who, PLANS[who], RIM[who], GHOSTLY[who] || 0.84); t.halo = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: RIM[who], transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, fog: false })); scene.add(t.halo); t.halo.visible = false; toys[who] = t; } return toys[who]; };
  const ringM = new T.MeshBasicMaterial({ color: "#bcd6ff", transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), wave = new T.Mesh(new T.RingGeometry(0.86, 1, 64), ringM); wave.rotation.x = -PI / 2; wave.visible = false; wave.userData.t = 9; scene.add(wave);
  // a ring on the ground where something landed (a great bell; an organ voice), apart from Beethoven's
  const rings = Array.from({ length: 3 }, () => { const m = new T.Mesh(new T.RingGeometry(0.8, 1, 48), new T.MeshBasicMaterial({ color: "#ffffff", transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -PI / 2; m.visible = false; m.userData.t = 9; scene.add(m); return m; });
  let ringN = 0;
  const ringAt = (x, z, s, col) => { const m = rings[ringN++ % rings.length]; m.position.set(x, 0.04, z); m.userData = { t: 0, s }; m.material.color.set(col); };
  // Bach's pipes and Rachmaninoff's great bells: made when first needed
  let pipes = null, organ = null, mist = null;
  const bells = [], bellToys = [];
  const pipesToy = () => (pipes ||= make("ghost-bachpipes", PLANS.bachpipes, RIM.bach, 0.8));
  const bellToy = (i) => (bellToys[i] ||= make("ghost-rachbell-" + i, PLANS.rachbell, RIM.rachmaninoff, 0.92));
  const find = (who) => live.find((o) => o.who === who);
  const sparkle = (x, y, z, cols, n = 10, sp = 2) => burst(x, y, z, n, cols, sp, { g: 1.5, s: 0.26 });
  // how each ghost stands and moves while he is there: g his state (t, knock), t his toy, k how much of him shows
  const POSE = {
    beethoven(g, t, J, k, f, cx) {
      const s = 2.35, y = 0.62 + Math.sin(f.t * 1.6) * 0.08 + (1 - k) * 1.2;
      t.root.position.set(cx - 0.9, y, -5.2); t.root.scale.setScalar(s); t.root.rotation.set(0, -0.75, Math.sin(f.t * 1.2) * 0.03);
      const up = clamp((g.t - 0.3) * 3), hit = g.knock;
      J.armF.rotation.z = 0.5 * up - hit * 1.3; J.armB.rotation.z = 0.5 * up - hit * 1.2; J.head.rotation.set(Math.sin(f.t * 3) * 0.05, 0.2, -hit * 0.35 + 0.06); J.body.rotation.z = -hit * 0.14; J.tail.rotation.z = Math.sin(f.t * 2.4) * 0.12; J.piano.position.y = 0.5 - hit * 0.12; J.piano.rotation.z = hit * 0.06;
      t.halo.position.set(cx - 0.9, y + 2.6, -5.8); t.halo.scale.setScalar(11 + hit * 3); t.halo.material.opacity = (0.36 + hit * 0.4) * k;
    },
    mozart(g, t, J, k, f, cx) {
      const u = g.t / g.stay, x = cx - 6.5 + u * 13.5, y = 1.1 + Math.abs(Math.sin(u * PI * 5)) * 0.7;
      t.root.position.set(x, y, -1.6); t.root.scale.setScalar(1.45); t.root.rotation.set(0, -0.6, -0.12 + Math.sin(u * PI * 10) * 0.1);
      J.armF.rotation.z = Math.sin(f.t * 12) * 0.5; J.armB.rotation.z = -Math.sin(f.t * 12) * 0.4; J.head.rotation.set(0, 0.2, Math.sin(f.t * 9) * 0.1); J.tail.rotation.z = -0.5 + Math.sin(f.t * 8) * 0.16; J.tail.scale.set(1, 1.1, 1);
      t.halo.position.set(x, y + 1.3, -1.8); t.halo.scale.setScalar(5); t.halo.material.opacity = 0.5 * k;
      if (f.dt > 0) for (let n = 0; n < 3; n++) dust(x - 0.3 + (Math.random() - 0.5) * 0.4, y + 0.4 + Math.random() * 1.4, -1.5, { vx: -0.8, vy: 0.3, s: 0.3, col: ["#ff9ad8", "#ffffff", "#ffe9a0"][n], life: 0.8 });
    },
    // Chopin sways at the back left, his head on one side, one hand drawing the line of the tune in the air
    chopin(g, t, J, k, f, cx) {
      const y = 0.8 + Math.sin(f.t * 0.9) * 0.12 + (1 - k) * 1.0;
      t.root.position.set(cx - 3.6, y, -4.8); t.root.scale.setScalar(2.1); t.root.rotation.set(0, -0.55, Math.sin(f.t * 0.7) * 0.06);
      J.armF.rotation.set(Math.sin(f.t * 1.3) * 0.2, 0, 0.6 + Math.sin(f.t * 1.1) * 0.35); J.armB.rotation.z = -0.2 + Math.sin(f.t * 0.9) * 0.1; J.head.rotation.set(0.18 + Math.sin(f.t * 0.8) * 0.06, 0.2, 0.05); J.tail.rotation.z = Math.sin(f.t * 1.2) * 0.14;
      t.halo.position.set(cx - 3.6, y + 2.4, -5.4); t.halo.scale.setScalar(10); t.halo.material.opacity = 0.32 * k;
    },
    // Liszt floats over the wizard, a little behind; every bell he flings sweeps his arm
    liszt(g, t, J, k, f, cx) {
      const w = f.wiz, x = (w ? w.x * 0.01 : cx) - 0.9, y = 1.5 + Math.sin(f.t * 2.2) * 0.12 + (1 - k) * 0.8, z = -2, fling = g.knock;
      g.at = { x, y, z };
      t.root.position.set(x, y, z); t.root.scale.setScalar(1.25); t.root.rotation.set(0, -0.45, -0.04 - fling * 0.08);
      const left = (g.hand || 0) % 2 === 0;
      J.armF.rotation.z = (left ? 1.1 : 0.4) - fling * (left ? 1.4 : 0.2); J.armB.rotation.z = (left ? 0.4 : 1.1) - fling * (left ? 0.2 : 1.4); J.head.rotation.set(Math.sin(f.t * 5) * 0.08, 0.25, -fling * 0.12); J.tail.rotation.z = Math.sin(f.t * 3) * 0.18;
      t.halo.position.set(x, y + 1.3, z - 0.2); t.halo.scale.setScalar(5); t.halo.material.opacity = (0.42 + fling * 0.3) * k;
    },
    // Bach plays at the back, over his pipes: both hands come down as each voice enters
    bach(g, t, J, k, f, cx) {
      const y = 0.15 + Math.sin(f.t * 1.1) * 0.06 + (1 - k) * 1.0, hit = g.knock;
      t.root.position.set(cx + 0.4, y, -5.4); t.root.scale.setScalar(2.1); t.root.rotation.set(0, -0.95, 0);
      J.armF.rotation.z = 0.15 - hit * 0.5 + Math.sin(f.t * 7) * 0.05; J.armB.rotation.z = 0.15 - hit * 0.45 + Math.sin(f.t * 7 + 1) * 0.05; J.head.rotation.set(0, 0.15, -hit * 0.18 + 0.05); J.body.rotation.z = -hit * 0.06; J.tail.rotation.z = Math.sin(f.t * 2) * 0.1;
      t.halo.position.set(cx + 0.4, y + 2.4, -6); t.halo.scale.setScalar(10 + hit * 2); t.halo.material.opacity = (0.3 + hit * 0.35) * k;
    },
    // Rachmaninoff stands tall at the back right; his arms come down with each bell
    rachmaninoff(g, t, J, k, f, cx) {
      const y = 0.5 + Math.sin(f.t * 0.8) * 0.06 + (1 - k) * 1.2, hit = g.knock;
      t.root.position.set(cx + 3.4, y, -5.2); t.root.scale.setScalar(2.3); t.root.rotation.set(0, -0.95, 0);
      J.armF.rotation.z = 1.2 - hit * 2.0; J.armB.rotation.z = 1.1 - hit * 1.9; J.head.rotation.set(0, 0.25, -hit * 0.2); J.body.rotation.z = -hit * 0.1; J.tail.rotation.z = Math.sin(f.t * 1.6) * 0.1;
      t.halo.position.set(cx + 3.4, y + 2.9, -5.8); t.halo.scale.setScalar(11 + hit * 4); t.halo.material.opacity = (0.3 + hit * 0.45) * k;
    },
  };
  return {
    clear() { live.length = 0; bells.length = 0; organ = mist = null; for (const t of [...Object.values(toys), ...bellToys, pipes].filter(Boolean)) { t.root.visible = false; if (t.halo) t.halo.visible = false; } wave.visible = false; for (const m of rings) m.visible = false; },
    event(ev, f) {
      if (ev.type === "ghost") live.push({ who: ev.who, t: 0, knock: 0, stay: ev.stay || STAY[ev.who] || 4.6 });
      if (ev.type === "ghostgone") { const g = find(ev.who); if (g) g.stay = Math.min(g.stay, g.t + 0.6); if (ev.who === "bach" && organ) organ.stay = Math.min(organ.stay, organ.t + 0.5); if (ev.who === "chopin" && mist) mist.stay = Math.min(mist.stay, mist.t + 0.6); }
      if (ev.type === "knock") { const g = find("beethoven"); if (g) g.knock = 1; wave.userData.t = 0; const cx = cam.position.x; for (let i = 0; i < 26; i++) dust(cx + (Math.random() - 0.5) * 13, 0.05, -2.6 + Math.random() * 5, { vy: 1.6 + Math.random() * 2, g: 5, s: 0.34, col: i % 2 ? "#bcd6ff" : "#ffffff", life: 0.6 }); }
      if (ev.type === "ghostheal") { const w = f.wiz; for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; dust(w.x * 0.01 + Math.cos(a) * 0.8, 0.2 + (i % 5) * 0.2, (w.z - 0.5) * 5 + Math.sin(a) * 0.6, { vy: 1.6 + Math.random(), s: 0.32, col: ["#ff9ad8", "#ffffff", "#46e08a"][i % 3], life: 0.9, drag: 0.5 }); } }
      // Chopin: the hush begins; every second, a soft glow round the wizard
      if (ev.type === "rubato") mist = { t: 0, stay: ev.stay || 9 };
      if (ev.type === "nocturne") { const w = f.wiz; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; dust(wx(w.x) + Math.cos(a) * 0.6, 0.3 + (i % 4) * 0.25, wz(w.z) + Math.sin(a) * 0.45, { vy: 0.9 + Math.random() * 0.5, s: 0.28, col: ["#c8d4ff", "#ffffff", "#8ff0b8"][i % 3], life: 0.9, drag: 0.5 }); } }
      // Liszt: a bell leaves his hand
      if (ev.type === "campanella") { const g = find("liszt"); if (g) { g.knock = 1; g.hand = (g.hand || 0) + 1; if (g.at) sparkle(g.at.x + 0.5, g.at.y + 0.9, g.at.z + 0.3, ["#fff3c0", "#ffffff", "#d8b8ff"], 6, 1.6); } }
      // Bach: the pipes rise where the wall stands; each voice glows them and rolls a ring away from them
      if (ev.type === "organ") { organ = { x: wx(ev.x), side: ev.side || 1, t: 0, stay: ev.stay || 6.8, voice: 0 }; for (let i = 0; i < 30; i++) dust(organ.x + (Math.random() - 0.5) * 0.4, 0.1, (Math.random() - 0.5) * 5, { vy: 1 + Math.random() * 1.6, g: 3, s: 0.32, col: i % 2 ? "#ffe6b0" : "#fff8e0", life: 0.7 }); }
      if (ev.type === "voice") { const g = find("bach"); if (g) g.knock = 1; if (organ) { organ.voice = 1; ringAt(organ.x + organ.side * 1.4, 0, 1.6, "#ffd890"); for (let i = 0; i < 18; i++) dust(organ.x + organ.side * (0.2 + Math.random() * 2.6), 0.3 + Math.random() * 1.2, (Math.random() - 0.5) * 4.6, { vx: organ.side * 2.4, vy: 0.4, s: 0.34, col: ["#ffe6b0", "#ffffff", "#ffd890"][i % 3], life: 0.5 }); } }
      if (ev.type === "blocked" && organ) { const z = wz(ev.z ?? 0.5); flash(organ.x, 0.7, z, 1.2, "#ffe6b0"); sparkle(organ.x, 0.7, z, ["#ffe6b0", "#ffffff"], 12, 2.4); }
      // Rachmaninoff: a great bell falls on the strongest
      if (ev.type === "bellstroke") { const g = find("rachmaninoff"); if (g) g.knock = 1; bells.push({ x: wx(ev.x), z: wz(ev.z ?? 0.5), y: (ev.y || 0) * U, t: 0, n: ev.n || 1, hit: false, i: bells.length % 3 }); }
    },
    draw(f) {
      const cx = cam.position.x, dt = f.dt;
      wave.userData.t += dt; { const k = wave.userData.t / 0.5; wave.visible = k < 1; if (wave.visible) { wave.position.set(cx, 0.03, 0); wave.scale.set(1 + k * 9, 1 + k * 4, 1); ringM.opacity = (1 - k) * 0.8; } }
      for (const m of rings) { m.userData.t += dt; const k = m.userData.t / 0.6; m.visible = k < 1; if (m.visible) { const s = m.userData.s * (0.4 + k * 2.2); m.scale.set(s, s * 0.8, 1); m.material.opacity = (1 - k) * 0.85; } }
      for (const t of Object.values(toys)) t.root.visible = t.halo.visible = false;
      for (let i = live.length - 1; i >= 0; i--) {
        const g = live[i], t = toyOf(g.who), J = t.J;
        g.t += dt; g.knock = Math.max(0, g.knock - dt * 4);
        if (g.t >= g.stay) { live.splice(i, 1); continue; }
        const k = smooth(clamp(g.t / 0.5)) * (1 - smooth(clamp((g.t - g.stay + 0.6) / 0.6)));
        t.root.visible = t.halo.visible = true;
        t.body.opacity = t.alpha * k; t.ink.visible = false; t.edge.visible = k > 0.3; t.edge.uniforms.w.value = 0.075 * k; t.body.emissive.set(GLOW[g.who] || "#3a58b0").multiplyScalar(0.85 + g.knock * 0.7);
        POSE[g.who]?.(g, t, J, k, f, cx);
      }
      // Chopin's hush: pale motes drifting slowly over the whole street
      if (mist) { mist.t += dt; if (mist.t >= mist.stay) mist = null; else if (dt > 0) { const a = smooth(clamp(mist.t / 0.6)) * (1 - smooth(clamp((mist.t - mist.stay + 0.8) / 0.8))); for (let n = 0; n < 2; n++) if (Math.random() < a * 0.7) dust(cx + (Math.random() - 0.5) * 15, 0.1 + Math.random() * 2.4, (Math.random() - 0.5) * 5, { vx: 0.22, vy: 0.06, s: 0.22 + Math.random() * 0.2, col: ["#6a7ac0", "#9aa8e0", "#4a5aa0"][(Math.random() * 3) | 0], life: 2.2, drag: 0.2 }); } }
      // Bach's pipes: up from the ground, a glow with each voice, down again at the end
      const P = organ ? pipesToy() : pipes;
      if (P) P.root.visible = false;
      if (organ) {
        organ.t += dt; organ.voice = Math.max(0, organ.voice - dt * 3);
        if (organ.t >= organ.stay) organ = null;
        else {
          const up = smooth(clamp(organ.t / 0.45)) * (1 - smooth(clamp((organ.t - organ.stay + 0.5) / 0.5)));
          P.root.visible = true; P.root.position.set(organ.x, 0, 0); P.root.rotation.set(0, organ.side > 0 ? 0 : PI, 0); P.root.scale.set(1, Math.max(0.01, up), 1);
          P.body.opacity = P.alpha * clamp(up * 1.5); P.ink.visible = up > 0.9; P.edge.visible = up > 0.2; P.body.emissive.set("#8a6020").multiplyScalar(0.5 + organ.voice * 1.4);
        }
      }
      // Rachmaninoff's great bells: they drop, strike, ring a moment and are gone
      for (const t of bellToys) if (t) t.root.visible = false;
      for (let i = bells.length - 1; i >= 0; i--) {
        const b = bells[i]; b.t += dt;
        if (b.t >= 1.3) { bells.splice(i, 1); continue; }
        const t = bellToy(b.i), drop = 0.3, fall = clamp(b.t / drop), y = b.y + 0.55 + (1 - fall * fall) * 3.4;
        if (!b.hit && b.t >= drop) { b.hit = true; flash(b.x, b.y + 0.6, b.z, 3, "#ffe08a"); ringAt(b.x, b.z, 2.2, "#ffe08a"); burst(b.x, b.y + 0.4, b.z, 30, ["#ffe08a", "#ffffff", "#9fe0f0", "#b8862a"], 4.4, { g: 4, s: 0.32 }); }
        const ring = b.hit ? Math.sin((b.t - drop) * 26) * 0.12 * (1 - clamp((b.t - drop) / 0.9)) : 0;
        t.root.visible = true; t.root.position.set(b.x, y, b.z + 0.1); t.root.rotation.set(ring, 0, ring * 0.6); t.root.scale.setScalar(b.n === 3 ? 1.6 : 1.3);
        t.body.opacity = t.alpha * (1 - smooth(clamp((b.t - 1.0) / 0.3))); t.ink.visible = b.t < 1; t.edge.visible = true; t.body.emissive.set("#6a4a10").multiplyScalar(b.hit ? 1 + (1 - clamp((b.t - drop) / 0.5)) * 1.5 : 0.6);
      }
    },
  };
}
