// The sheet of wizards: every one of them under a lamp, as the game would show him.
//   wizards.html              all of them (the seven, and the priest), side by side
//   wizards.html?one=3        one of them, close up
import { T, mould, assemble, glowMat, toon, outline, weld, Solid, sprite, V } from "./art/toys-kit.js";
import { poseWizard, REST } from "./art/toys-wizards.js";
import { SHELF as WIZARDS } from "./art/toys-figures3.js";
import { groundTexture } from "./art/toys-world.js";
const Q = new URLSearchParams(location.search), one = +Q.get("one") || 0, list = one ? [WIZARDS[one]] : WIZARDS.slice(1), host = document.getElementById("sheet");
document.body.classList.toggle("one", !!one);
document.documentElement.style.setProperty("--cols", list.length);
const W = one ? 1000 : 600, H = one ? 1300 : 960, R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.setPixelRatio(2); R.setSize(W, H); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.outputColorSpace = T.SRGBColorSpace;
const tex = sprite(), gm = glowMat();
function scene(D) {
  const s = new T.Scene(), cam = new T.PerspectiveCamera(one ? 21 : 22, W / H, 1, 60);
  s.background = new T.Color("#14153e"); s.fog = new T.Fog("#14153e", 13, 26);
  s.add(new T.HemisphereLight("#8f9cff", "#33244a", 1.25));
  const m = new T.DirectionalLight("#d3dcff", 1.7); m.position.set(-3, 6, 6); m.castShadow = true; m.shadow.mapSize.set(1024, 1024); Object.assign(m.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2 }); m.shadow.bias = -0.0015; m.shadow.normalBias = 0.03; s.add(m);
  const l = new T.PointLight("#ffbe6a", 16, 9, 1.7); l.position.set(-1.1, 3.1, 0.3); s.add(l);
  const g = groundTexture("street"); g.repeat.set(5, 5); const floor = new T.Mesh(new T.PlaneGeometry(24, 24), new T.MeshToonMaterial({ map: g, color: "#8688b4" })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  // a wall behind, and the lamp
  const b = new Solid(); for (let x = -5; x < 5; x += 1.5) { b.box(["#2b2f66", "#33306c", "#2a3a66"][Math.abs(Math.round(x)) % 3], x, 2.4, -3.6, 1.46, 4.8, 0.6); for (let y = 1.1; y < 4.4; y += 1.15) b.box((x + y * 1.7) % 2 < 0.6 ? "#ffcb72" : "#12142e", x, y, -3.28, 0.5, 0.7, 0.05); }
  const p = new Solid(); p.cyl("#2c3468", [0, 0, -0.9], [0, 2.5, -0.9], 0.07, 0.05); p.lathe("#2c3468", [[0.001, 0], [0.24, 0], [0.18, 0.16], [0.08, 0.42], [0.001, 0.42]], { p: [0, 0, -0.9] }); p.box("#2c3468", 0, 2.5, -0.9, 0.5, 0.05, 0.5); p.add(new T.CylinderGeometry(0.3, 0.19, 0.5, 4, 1), "#fff0b8", { p: [0, 2.77, -0.9], r: [0, Math.PI / 4, 0], glow: true }); p.add(new T.ConeGeometry(0.4, 0.3, 4), "#2c3468", { p: [0, 3.18, -0.9], r: [0, Math.PI / 4, 0] });
  const lamp = new T.Group(); s.add(lamp); for (const o of [b, p]) { const to = o === p ? lamp : s; const geo = weld(o.l); const a = new T.Mesh(geo, toon({ color: o === b ? "#8a8cc0" : "#ffffff" })); a.castShadow = o === p; a.receiveShadow = true; to.add(a, new T.Mesh(geo, outline("#05061a", 0.02))); if (o.glow.length) to.add(new T.Mesh(weld(o.glow), gm)); }
  const halo = new T.Sprite(new T.SpriteMaterial({ map: tex, color: "#ffc873", transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, fog: false })); halo.position.set(0, 2.76, -0.7); halo.scale.setScalar(3.4); s.add(halo);
  const pool = new T.Sprite(new T.SpriteMaterial({ map: tex, color: "#ffc873", transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false })); pool.position.set(0.5, 0.1, 0.2); pool.scale.set(7, 2, 1); s.add(pool);
  const t = assemble(mould("wizard-" + D.n, D.plan), { rim: "#9fd0ff", rimW: 0.04, inkW: 0.02, glow: gm });
  s.add(t.root); t.root.rotation.y = -0.68;
  poseWizard(t, D, { ...REST, walk: 0.4 }, 1.1, { look: 0.12 });
  t.J.shield.removeFromParent(); t.J.sword.removeFromParent();
  t.root.updateMatrixWorld(true);
  const star = new T.Vector3(); t.J.star.getWorldPosition(star);
  const sg = new T.Sprite(new T.SpriteMaterial({ map: tex, color: "#ffe08a", transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })); sg.position.copy(star).add(V(0, 0, 0.15)); sg.scale.setScalar(1.1); s.add(sg);
  // the camera takes in the whole of him, hat and staff; the lamp stands behind his shoulder
  const box = new T.Box3().setFromObject(t.root), c = box.getCenter(new T.Vector3()), h = box.max.y;
  const tan = Math.tan((cam.fov * Math.PI) / 360), wide = box.max.x - box.min.x, tall = one ? Math.max(2.3, h) : 2.7;
  // (on the sheet all stand equally far away, so their sizes compare)
  const dist = one ? Math.max((tall * 1.38) / (2 * tan), (wide * 1.1) / (2 * tan * (W / H)) + box.max.z) : 11.2;
  const mid = (one ? h * 0.5 : 1.2) - tall * 0.13;
  cam.position.set(c.x, mid + 0.75, dist); cam.lookAt(c.x, mid, 0);
  lamp.position.x = halo.position.x = c.x - (one ? 0.9 : 0.78); halo.position.x = lamp.position.x; l.position.x = lamp.position.x + 0.3;
  return [s, cam];
}
await Promise.all(["700 30px Cinzel", "600 24px Barlow"].map((f) => document.fonts.load(f)));
for (const D of list) {
  const [s, cam] = scene(D);
  R.render(s, cam);
  const f = document.createElement("figure"), c = document.createElement("canvas"); c.width = W * 2; c.height = H * 2;
  const x = c.getContext("2d"); x.drawImage(R.domElement, 0, 0);
  const g = x.createLinearGradient(0, H * 1.36, 0, H * 2); g.addColorStop(0, "rgba(11,13,42,0)"); g.addColorStop(0.55, "rgba(11,13,42,.86)"); g.addColorStop(1, "rgba(11,13,42,.98)"); x.fillStyle = g; x.fillRect(0, 0, W * 2, H * 2);
  f.append(c); const cap = document.createElement("figcaption"); cap.innerHTML = `<b><i>${D.n}</i>${D.name}</b><span>${D.line}</span>`; f.append(cap); host.append(f);
}
window.__done = true;
