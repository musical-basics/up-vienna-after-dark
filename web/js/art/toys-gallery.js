// LAMPLIT TOYS, the shelf of wizards: the seven of them and the priest in the street, each
// under a lamp of its own; the chosen one's is lit, and it turns.
import { T, Solid, weld, mould, assemble, toon, outline } from "./toys-kit.js";
import { poseWizard, REST } from "./toys-wizards.js";
import { SHELF as WIZARDS } from "./toys-figures3.js";
import { groundTexture } from "./toys-world.js";
import { clamp, smooth, PI } from "./kit.js";

const N = WIZARDS.length - 1, GAP = 2.05, X = (n) => (n - (N + 1) / 2) * GAP;
export function createGallery({ R, glowM, dotTex, view }) {
  let made = null, now = 1, turn = 0, warm = Array.from({ length: N + 1 }, (_, n) => (n === 1 ? 1 : 0));
  function make() {
    const s = new T.Scene(), cam = new T.PerspectiveCamera(26, 1.6, 1, 80);
    s.background = new T.Color("#101136"); s.fog = new T.Fog("#101136", 17, 34);
    const hemi = new T.HemisphereLight("#8f9aff", "#2a1f3c", 1.15); s.add(hemi);
    const m = new T.DirectionalLight("#c9d6ff", 0.75); m.position.set(-4, 8, 8); m.castShadow = true; m.shadow.mapSize.set(2048, 1024); Object.assign(m.shadow.camera, { left: -9, right: 9, top: 5, bottom: -3 }); m.shadow.bias = -0.0012; m.shadow.normalBias = 0.03; s.add(m, m.target);
    const lamp = new T.PointLight("#ffc070", 20, 7, 1.5), face = new T.SpotLight("#fff0d0", 16, 14, 0.36, 0.7, 1.4); s.add(lamp, face, face.target);
    const g = groundTexture("street"); g.repeat.set(14, 5); const floor = new T.Mesh(new T.PlaneGeometry(60, 20), new T.MeshToonMaterial({ map: g, color: "#7a7ca8" })); floor.rotation.x = -PI / 2; floor.receiveShadow = true; s.add(floor);
    const b = new Solid(); for (let x = -18; x < 18; x += 1.7) { const h = 3.4 + ((x * 7.3) % 1.6 + 1.6) % 1.6; b.box(["#2b2f66", "#33306c", "#2a3a66"][Math.abs(Math.round(x * 3)) % 3], x, h / 2, -4.4, 1.64, h, 0.8); b.add(new T.ConeGeometry(1.2, 0.8, 4), "#241f50", { p: [x, h + 0.4, -4.4], r: [0, PI / 4, 0] }); for (let y = 1.1; y < h - 0.5; y += 1.1) b.box((x * 3.1 + y * 1.7) % 2 < 0.5 ? "#ffcb72" : "#12142e", x, y, -3.96, 0.5, 0.64, 0.05, { glow: (x * 3.1 + y * 1.7) % 2 < 0.5 }); }
    const add = (o, col) => { const geo = weld(o.l), a = new T.Mesh(geo, toon({ color: col })); a.receiveShadow = true; s.add(a, new T.Mesh(geo, outline("#05061a", 0.02))); if (o.glow.length) s.add(new T.Mesh(weld(o.glow), glowM)); };
    add(b, "#7478b4");
    const p = new Solid(); for (let n = 1; n <= N; n++) { const x = X(n) - 0.62, z = -1.1; p.cyl("#2c3468", [x, 0, z], [x, 2.75, z], 0.055, 0.04); p.lathe("#2c3468", [[0.001, 0], [0.2, 0], [0.15, 0.14], [0.07, 0.36], [0.001, 0.36]], { p: [x, 0, z] }); p.box("#2c3468", x, 2.75, z, 0.42, 0.05, 0.42); p.add(new T.ConeGeometry(0.34, 0.26, 4), "#2c3468", { p: [x, 3.34, z], r: [0, PI / 4, 0] }); p.lathe("#5a4a7a", [[0.001, 0.1], [0.82, 0.1], [0.86, 0.06], [0.86, 0], [0.001, 0]], { p: [X(n), 0, 0], seg: 34 }); p.ring("#d9a441", X(n), 0.09, 0, 0.83, 0.03, { r: [PI / 2, 0, 0] }); }
    add(p, "#ffffff");
    const panes = [], halos = [], pools = [], toys = [];
    for (let n = 1; n <= N; n++) {
      const x = X(n) - 0.62, z = -1.1, pane = new T.Mesh(new T.CylinderGeometry(0.25, 0.16, 0.44, 4, 1), new T.MeshBasicMaterial({ color: "#3a3f6a" })); pane.rotation.y = PI / 4; pane.position.set(x, 3.0, z); s.add(pane); panes.push(pane);
      const h = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: "#ffc873", transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false })); h.position.set(x, 3.0, z + 0.2); h.scale.setScalar(3.2); s.add(h); halos.push(h);
      const q = new T.Mesh(new T.CircleGeometry(1.5, 40), new T.MeshBasicMaterial({ map: dotTex, color: "#ffb85a", transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); q.rotation.x = -PI / 2; q.position.set(X(n), 0.11, 0.1); q.scale.setScalar(1.5); s.add(q); pools.push(q);
      const D = WIZARDS[n], t = assemble(mould("wizard-" + D.n, D.plan), { rim: "#9fd0ff", rimW: 0.036, inkW: 0.018, glow: glowM }); t.J.shield.visible = t.J.sword.visible = false; s.add(t.root); t.root.position.set(X(n), 0.1, 0); toys.push(t);
    }
    made = { s, cam, lamp, face, panes, halos, pools, toys };
  }
  function frame(v) { // everybody in the upper part of the screen, whatever its shape
    const { cam } = made, aspect = v.W / v.H, tan = Math.tan((cam.fov * PI) / 360), need = (GAP * (N - 1) + 3.4) / 2 / (tan * aspect), d = Math.max(need, 9.4);
    cam.aspect = aspect; cam.position.set(0, 2.2, d); cam.lookAt(0, 2.2 - d * tan * 0.1, 0); cam.setViewOffset(v.W, v.H, 0, v.H * 0.1, v.W, v.H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  const tmp = new T.Vector3();
  return {
    draw(c, f) {
      if (!made) make();
      const v = view(); frame(v);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.restore();
      if (f.sel !== now) { now = f.sel; turn = 0; }
      turn += f.dt;
      for (let n = 1; n <= N; n++) {
        warm[n] += ((n === now ? 1 : 0) - warm[n]) * Math.min(1, f.dt * 7);
        const k = smooth(warm[n]), t = made.toys[n - 1], D = WIZARDS[n];
        made.panes[n - 1].material.color.set("#34386a").lerp(new T.Color("#fff0b8"), k); made.halos[n - 1].material.opacity = 0.85 * k; made.pools[n - 1].material.opacity = 0.7 * k;
        t.root.position.y = 0.1 + Math.sin(Math.min(1, turn * 2.4) * PI) * 0.12 * k; t.root.scale.setScalar((0.98 + 0.16 * k) * D.scale);
        t.root.rotation.y = -0.68 + k * (turn < 0.5 ? 0 : Math.sin((turn - 0.5) * 0.9) * 1.5);
        t.body.color.setScalar(0.66 + 0.34 * k);
        poseWizard(t, D, { ...REST, walk: 0.4, cast: n === now ? Math.max(0, Math.sin(turn * 2.2) ** 12) : 0, lights: n === now ? 3 : 0 }, f.t + n, { look: 0.12 });
        t.edge.uniforms.col.value.set(n === now ? "#ffd86a" : "#5a6ab8"); t.edge.uniforms.w.value = 0.03 + 0.014 * k;
      }
      made.lamp.position.set(X(now) - 0.5, 2.9, 0.2); made.face.position.set(X(now) - 0.6, 5.2, 5.4); made.face.target.position.set(X(now), 0.9, 0);
      R.render(made.s, made.cam);
      const g = c.createLinearGradient(0, v.h * 0.45, 0, v.h); g.addColorStop(0, "rgba(6,6,26,0)"); g.addColorStop(0.42, "rgba(6,6,26,.72)"); g.addColorStop(1, "rgba(6,6,26,.96)"); c.fillStyle = g; c.fillRect(0, v.h * 0.45, v.w, v.h * 0.55);
      const q = c.createLinearGradient(0, 0, 0, 170); q.addColorStop(0, "rgba(6,6,26,.75)"); q.addColorStop(1, "rgba(6,6,26,0)"); c.fillStyle = q; c.fillRect(0, 0, v.w, 170);
    },
    // which of them is at this point of the screen (0 to 1 each way)
    hit(x, y) {
      if (!made) return 0;
      let best = 0, at = 1e9;
      for (let n = 1; n <= N; n++) { tmp.set(X(n), 1.2, 0).project(made.cam); const px = (tmp.x + 1) / 2, py = (1 - tmp.y) / 2, d = Math.abs(px - x); if (d < at && d < 0.066 && Math.abs(py - y) < 0.24) { at = d; best = n; } }
      return best;
    },
  };
}
