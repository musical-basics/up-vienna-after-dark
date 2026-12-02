// LAMPLIT TOYS, the two ghosts when they are called: Beethoven's, huge behind the street, who
// knocks; Mozart's, who runs across it. Looks only: what they do is in ghosts.js.
import { T } from "./toys-kit.js";
import { GHOSTLY } from "./toys-cast2.js";
import { smooth, clamp, TAU, PI } from "./kit.js";

export function createGhosts({ scene, cam, mould, assemble, PLANS, glowM, dust, dotTex, EYE, FIG }) {
  const toys = {}, live = [];
  const RIM = { beethoven: "#8fb8ff", mozart: "#ff9ad8" };
  const toyOf = (who) => { if (!toys[who]) { const t = assemble(mould("ghost-" + who, PLANS[who]), { rim: RIM[who], rimW: 0.075, inkW: 0.02, glow: glowM }); t.body.transparent = true; t.body.depthWrite = true; t.root.visible = false; t.root.traverse((o) => { o.castShadow = false; }); t.halo = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: RIM[who], transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, fog: false })); scene.add(t.root, t.halo); t.halo.visible = false; toys[who] = t; } return toys[who]; };
  const ringM = new T.MeshBasicMaterial({ color: "#bcd6ff", transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), wave = new T.Mesh(new T.RingGeometry(0.86, 1, 64), ringM); wave.rotation.x = -PI / 2; wave.visible = false; wave.userData.t = 9; scene.add(wave);
  return {
    clear() { live.length = 0; for (const t of Object.values(toys)) { t.root.visible = t.halo.visible = false; } wave.visible = false; },
    event(ev, f) {
      if (ev.type === "ghost") live.push({ who: ev.who, t: 0, knock: 0, stay: ev.stay || (ev.who === "beethoven" ? 6.8 : 4.6) });
      if (ev.type === "knock") { const g = live.find((o) => o.who === "beethoven"); if (g) g.knock = 1; wave.userData.t = 0; const cx = cam.position.x; for (let i = 0; i < 26; i++) dust(cx + (Math.random() - 0.5) * 13, 0.05, -2.6 + Math.random() * 5, { vy: 1.6 + Math.random() * 2, g: 5, s: 0.34, col: i % 2 ? "#bcd6ff" : "#ffffff", life: 0.6 }); }
      if (ev.type === "ghostheal") { const w = f.wiz; for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; dust(w.x * 0.01 + Math.cos(a) * 0.8, 0.2 + (i % 5) * 0.2, (w.z - 0.5) * 5 + Math.sin(a) * 0.6, { vy: 1.6 + Math.random(), s: 0.32, col: ["#ff9ad8", "#ffffff", "#46e08a"][i % 3], life: 0.9, drag: 0.5 }); } }
    },
    draw(f) {
      const cx = cam.position.x;
      wave.userData.t += f.dt; { const k = wave.userData.t / 0.5; wave.visible = k < 1; if (wave.visible) { wave.position.set(cx, 0.03, 0); wave.scale.set(1 + k * 9, 1 + k * 4, 1); ringM.opacity = (1 - k) * 0.8; } }
      for (const t of Object.values(toys)) t.root.visible = t.halo.visible = false;
      for (let i = live.length - 1; i >= 0; i--) {
        const g = live[i], t = toyOf(g.who), J = t.J;
        g.t += f.dt; g.knock = Math.max(0, g.knock - f.dt * 4);
        if (g.t >= g.stay) { live.splice(i, 1); continue; }
        const k = smooth(clamp(g.t / 0.5)) * (1 - smooth(clamp((g.t - g.stay + 0.6) / 0.6)));
        t.root.visible = t.halo.visible = true;
        t.body.opacity = GHOSTLY[g.who] * k; t.ink.visible = false; t.edge.visible = k > 0.3; t.edge.uniforms.w.value = 0.075 * k; t.body.emissive.set(g.who === "beethoven" ? "#3a58b0" : "#8a2c64").multiplyScalar(0.85 + g.knock * 0.7);
        if (g.who === "beethoven") {
          const s = 2.35, y = 0.62 + Math.sin(f.t * 1.6) * 0.08 + (1 - k) * 1.2;
          t.root.position.set(cx - 0.9, y, -5.2); t.root.scale.setScalar(s); t.root.rotation.set(0, -0.75, Math.sin(f.t * 1.2) * 0.03);
          const up = clamp((g.t - 0.3) * 3), hit = g.knock;
          J.armF.rotation.z = 0.5 * up - hit * 1.3; J.armB.rotation.z = 0.5 * up - hit * 1.2; J.head.rotation.set(Math.sin(f.t * 3) * 0.05, 0.2, -hit * 0.35 + 0.06); J.body.rotation.z = -hit * 0.14; J.tail.rotation.z = Math.sin(f.t * 2.4) * 0.12; J.piano.position.y = 0.5 - hit * 0.12; J.piano.rotation.z = hit * 0.06;
          t.halo.position.set(cx - 0.9, y + 2.6, -5.8); t.halo.scale.setScalar(11 + hit * 3); t.halo.material.opacity = (0.36 + hit * 0.4) * k;
        } else {
          const u = g.t / g.stay, x = cx - 6.5 + u * 13.5, y = 1.1 + Math.abs(Math.sin(u * PI * 5)) * 0.7;
          t.root.position.set(x, y, -1.6); t.root.scale.setScalar(1.45); t.root.rotation.set(0, -0.6, -0.12 + Math.sin(u * PI * 10) * 0.1);
          J.armF.rotation.z = Math.sin(f.t * 12) * 0.5; J.armB.rotation.z = -Math.sin(f.t * 12) * 0.4; J.head.rotation.set(0, 0.2, Math.sin(f.t * 9) * 0.1); J.tail.rotation.z = -0.5 + Math.sin(f.t * 8) * 0.16; J.tail.scale.set(1, 1.1, 1);
          t.halo.position.set(x, y + 1.3, -1.8); t.halo.scale.setScalar(5); t.halo.material.opacity = 0.5 * k;
          if (f.dt > 0) for (let n = 0; n < 3; n++) dust(x - 0.3 + (Math.random() - 0.5) * 0.4, y + 0.4 + Math.random() * 1.4, -1.5, { vx: -0.8, vy: 0.3, s: 0.3, col: ["#ff9ad8", "#ffffff", "#ffe9a0"][n], life: 0.8 });
        }
      }
    },
  };
}
