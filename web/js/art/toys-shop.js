// LAMPLIT TOYS, the toy shop: shelves to the ceiling, a counter, a lamp, and Kasimir
// Kreisel, who spins when somebody buys something.
import { T, Solid, weld, mould, assemble, toon, outline } from "./toys-kit.js";
import { KEEPER } from "./toys-figures3.js";
import { maker, smooth, clamp, PI, TAU } from "./kit.js";
import { bell } from "./toys-figures2.js";

const GOLD = "#f2bd3f", TOYS = ["#ff8fb1", "#ffa245", "#6fb0ff", "#a4dd55", "#ffd24a", "#c98bff", "#ff6f61", "#7be3ff"];
export function createShop({ R, glowM, dotTex, view }) {
  let made = null, mood = { buy: 9, no: 9 };
  function make() {
    const s = new T.Scene(), cam = new T.PerspectiveCamera(26, 1.6, 1, 60), q = maker(17);
    s.background = new T.Color("#1c1020"); s.fog = new T.Fog("#1c1020", 14, 30);
    s.add(new T.HemisphereLight("#b4a8f0", "#3a2848", 1.0));
    const m = new T.DirectionalLight("#ffe2b8", 1.3); m.position.set(-4, 8, 8); m.castShadow = true; m.shadow.mapSize.set(1024, 1024); Object.assign(m.shadow.camera, { left: -7, right: 7, top: 6, bottom: -3 }); m.shadow.bias = -0.0012; m.shadow.normalBias = 0.03; s.add(m, m.target);
    const lamp = new T.PointLight("#ffc890", 15, 11, 1.5); lamp.position.set(-2.6, 4.0, 1.6); s.add(lamp); const lamp2 = new T.PointLight("#ffc890", 9, 10, 1.5); lamp2.position.set(3.4, 4.2, 1.2); s.add(lamp2);
    const b = new Solid();
    for (let x = -11; x < 11; x += 0.7) b.box(["#4a2c3c", "#43283a", "#502f40"][Math.floor(q() * 3)], x, 3.2, -2.6, 0.68, 6.6, 0.2);
    for (let x = -11; x < 11; x += 0.9) b.box(["#7a5238", "#6e4a34", "#83593e"][Math.floor(q() * 3)], x, -0.06, 1, 0.88, 0.1, 9);
    for (let k = 0; k < 4; k++) { const y = 1.0 + k * 1.15; b.box("#7a4f34", 0, y, -2.1, 21, 0.1, 0.7);
      for (let x = -9.6; x < 9.6; x += 0.52 + q() * 0.2) { const c = TOYS[Math.floor(q() * 8)], d = TOYS[Math.floor(q() * 8)], z = -2.0, n = Math.floor(q() * 7);
        if (n === 0) { b.ball(c, x, y + 0.23, z, 0.18); b.ball(d, x, y + 0.48, z, 0.12); b.ball("#14101c", x + 0.04, y + 0.5, z + 0.11, 0.02); } else if (n === 1) { b.box(c, x, y + 0.2, z, 0.32, 0.3, 0.32); b.box("#fff6e0", x, y + 0.2, z + 0.15, 0.2, 0.2, 0.04); } else if (n === 2) { b.cyl(c, [x, y + 0.05, z], [x, y + 0.4, z], 0.14, 0.1); b.ball("#ffd9b8", x, y + 0.5, z, 0.1); b.cone(d, [x, y + 0.55, z], [x, y + 0.78, z], 0.1); } else if (n === 3) { b.lathe(c, [[0.001, 0], [0.04, 0.06], [0.2, 0.2], [0.22, 0.26], [0.1, 0.34], [0.03, 0.46], [0.001, 0.46]], { p: [x, y + 0.05, z], seg: 16 }); b.ring(d, x, y + 0.29, z, 0.21, 0.02, { r: [PI / 2, 0, 0] }); } else if (n === 4) { b.ring(c, x, y + 0.26, z, 0.17, 0.055); } else if (n === 5) { bell(b, x, y + 0.34, z, 0.16); } else { b.pill(c, [x - 0.12, y + 0.24, z], [x + 0.12, y + 0.24, z], 0.11); b.ball(c, x + 0.22, y + 0.36, z, 0.1); for (const w of [-0.1, 0.1]) b.cyl(d, [x + w, y + 0.1, z - 0.02], [x + w, y + 0.1, z + 0.12], 0.07); } } }
    for (const x of [-7.4, -2.2, 2.6, 7.6]) b.box("#5a3826", x, 2.7, -1.9, 0.18, 5.6, 0.5);
    // the counter, its till, a jar of marbles, a music box
    b.box("#8a4f34", 0.6, 0.55, 1.3, 7.2, 1.1, 0.9); b.box("#b5764a", 0.6, 1.14, 1.3, 7.6, 0.12, 1.1); for (let x = -2.6; x < 4; x += 0.9) { b.box("#6e3d28", x, 0.55, 1.76, 0.7, 0.8, 0.06); b.ball(GOLD, x + 0.22, 0.6, 1.8, 0.04); }
    b.box("#c9a45a", 3.1, 1.5, 1.2, 0.8, 0.6, 0.6); b.box("#f2d58a", 3.1, 1.86, 1.1, 0.6, 0.24, 0.3); for (let i = 0; i < 9; i++) b.cyl("#fff6e0", [2.86 + (i % 3) * 0.2, 1.44 + Math.floor(i / 3) * 0.14, 1.5], [2.86 + (i % 3) * 0.2, 1.44 + Math.floor(i / 3) * 0.14, 1.56], 0.05); b.box("#14101c", 3.1, 1.88, 1.26, 0.42, 0.14, 0.02);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.17 * Math.sqrt((i % 9) / 9); b.ball(TOYS[i % 8], -1.9 + Math.cos(a) * r, 1.28 + Math.floor(i / 7) * 0.1, 1.4 + Math.sin(a) * r, 0.065); } b.ring("#e6f6ff", -1.9, 1.6, 1.4, 0.24, 0.02, { r: [PI / 2, 0, 0] }); b.ring("#e6f6ff", -1.9, 1.22, 1.4, 0.24, 0.02, { r: [PI / 2, 0, 0] });
    for (const [x, z] of [[-2.6, 1.2], [3.4, 0.8]]) { b.cyl("#2a1830", [x, 4.3, z], [x, 7, z], 0.02); b.lathe("#2f7272", [[0.5, 4.0], [0.4, 4.2], [0.1, 4.36], [0.001, 4.4]], { p: [x, 0, z], seg: 22 }); b.ball("#fff0b8", x, 4.02, z, [0.2, 0.17, 0.2], { glow: true }); }
    const geo = weld(b.l), mesh = new T.Mesh(geo, toon({ color: "#b8aac8" })); mesh.receiveShadow = true; mesh.castShadow = true; s.add(mesh, new T.Mesh(geo, outline("#12060e", 0.02))); s.add(new T.Mesh(weld(b.glow), glowM));
    for (const [x, z] of [[-2.6, 1.2], [3.4, 0.8]]) { const h = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: "#ffc873", transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, fog: false })); h.position.set(x, 4.0, z + 0.2); h.scale.setScalar(2.6); s.add(h); }
    const t = assemble(mould("keeper", KEEPER), { rim: "#ffd86a", rimW: 0.034, inkW: 0.018, glow: glowM }); t.root.position.set(0, 1.2, 1.25); t.root.scale.setScalar(0.92); s.add(t.root);
    const g = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: "#ffd86a", transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); g.position.set(0, 2.4, 1.6); g.scale.setScalar(4); s.add(g);
    made = { s, cam, t, g };
  }
  return {
    mood(k) { mood[k] = 0; },
    draw(c, f) {
      if (!made) make();
      const v = view(), { cam, t, g } = made, J = t.J, tt = f.t;
      cam.aspect = v.W / v.H; cam.position.set(0, 2.9, 11.8); cam.lookAt(0, 2.5, 0); cam.setViewOffset(v.W, v.H, v.W * (v.W > 900 ? 0.29 : 0), v.H * 0.02, v.W, v.H); cam.updateProjectionMatrix();
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.restore();
      mood.buy += f.dt; mood.no += f.dt;
      const spin = smooth(clamp(1 - mood.buy / 1.1)), no = mood.no < 0.9 ? Math.sin(mood.no * 22) * (1 - mood.no / 0.9) : 0;
      J.top.rotation.y = tt * 0.8 + (mood.buy < 1.1 ? mood.buy * 16 : 0); t.root.rotation.set(Math.sin(tt * 1.3) * 0.02, -1.05 + (mood.buy < 1.1 ? smooth(mood.buy / 1.1) * TAU : 0), Math.sin(tt * 1.7) * 0.035 + no * 0.04); t.root.position.y = 1.2 + spin * 0.16;
      J.head.rotation.set(0, Math.sin(tt * 0.7) * 0.16 + no * 0.5, 0.06); J.train.rotation.y = tt * 1.1 + (mood.buy < 1.1 ? mood.buy * 8 : 0); J.armF.rotation.z = Math.sin(tt * 1.6) * 0.08 + spin * 1.3; J.armB.rotation.z = Math.sin(tt * 1.4 + 1) * 0.08 + spin * 1.3; J.body.rotation.y = Math.sin(tt * 0.9) * 0.06;
      g.material.opacity = 0.7 * spin;
      R.render(made.s, cam);
      const w = c.createLinearGradient(v.w * 0.3, 0, v.w * 0.52, 0); w.addColorStop(0, "rgba(20,8,16,0)"); w.addColorStop(1, "rgba(20,8,16,.72)"); c.fillStyle = w; c.fillRect(0, 0, v.w, v.h);
    },
  };
}
