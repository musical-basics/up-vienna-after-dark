// LAMPLIT TOYS, the weather: fog, rain, snow, fireworks, and the dark of a power cut.
// Everything falling is moved by the graphics card, so it costs the same however much there is.
import { T, Solid, weld, toon } from "./toys-kit.js";
import { CONFIG } from "../config.js";
import { TAU, PI, clamp, maker, hash } from "./kit.js";
import { PLACES } from "./toys-places.js";

// a room that keeps its weather outside (a place's dry: true, the halls of map 6): nothing falls or bursts in it, the
// rain and the fireworks are seen through its windows (the place draws them there). Only the look: the level's weather
// is the same, and so is all it does (a power cut's lamps and their mana, core.js)
export const keptOutside = (p, inside) => !!(inside && PLACES[p] && PLACES[p].dry);

export function createWeather({ scene, hemi, moonL, mat, glowM, dust, dotTex, staffL, LEN, LEDGE_Z }) {
  const seeds = (n, per, make) => { const q = maker(31), out = new Float32Array(n * per); for (let i = 0; i < n; i++) make(out, i * per, q); return out; };
  const U = () => ({ t: { value: 0 }, cx: { value: 0 }, a: { value: 1 }, k: { value: 1 } });

  /* rain: short lines, slanting a little */
  const R = 520, rg = new T.BufferGeometry();
  { const p = new Float32Array(R * 6), s = new Float32Array(R * 8), q = maker(5); for (let i = 0; i < R; i++) { const a = [q(), q(), q(), 0.8 + q() * 0.5]; for (const e of [0, 1]) { p[i * 6 + e * 3 + 1] = e; for (let k = 0; k < 4; k++) s[i * 8 + e * 4 + k] = a[k]; } } rg.setAttribute("position", new T.BufferAttribute(p, 3)); rg.setAttribute("seed", new T.BufferAttribute(s, 4)); }
  const rain = new T.LineSegments(rg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U(), vertexShader: "attribute vec4 seed; uniform float t; uniform float cx; varying float v; void main(){ float y = mod(seed.y * 9.0 - t * 11.0 * seed.w, 9.0); float z = -7.0 + seed.z * 10.5; float x = cx + (fract(seed.x - cx / 18.0) - 0.5) * 18.0 - (9.0 - y) * 0.1; v = 1.0 - position.y * 0.8; vec4 mv = modelViewMatrix * vec4(x - position.y * 0.05, y + position.y * 0.5, z, 1.0); gl_Position = projectionMatrix * mv; }", fragmentShader: "varying float v; uniform float a; void main(){ gl_FragColor = vec4(0.72, 0.82, 1.0, v * a * 0.5); }" }));
  rain.frustumCulled = false; rain.visible = false; scene.add(rain);

  /* snow, or paper: points that sway as they fall */
  const S = 460, sg = new T.BufferGeometry();
  sg.setAttribute("position", new T.BufferAttribute(new Float32Array(S * 3), 3)); sg.setAttribute("seed", new T.BufferAttribute(seeds(S, 4, (o, i, q) => { for (let k = 0; k < 4; k++) o[i + k] = q(); }), 4));
  const snow = new T.Points(sg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U(), square: { value: 0 } }, vertexShader: "attribute vec4 seed; uniform float t; uniform float cx; uniform float k; varying float spin; void main(){ float y = mod(seed.y * 8.0 - t * (0.5 + seed.w * 0.5), 8.0); float z = -7.0 + seed.z * 10.5; float x = cx + (fract(seed.x - cx / 18.0) - 0.5) * 18.0 + sin(t * (0.6 + seed.w) + seed.x * 40.0) * 0.35; spin = t * (1.0 + seed.w * 2.0) + seed.x * 9.0; vec4 mv = modelViewMatrix * vec4(x, y, z, 1.0); gl_PointSize = (0.07 + seed.w * 0.07) * k / -mv.z; gl_Position = projectionMatrix * mv; }", fragmentShader: "uniform float a; uniform float square; varying float spin; void main(){ vec2 p = gl_PointCoord * 2.0 - 1.0; float d = length(p); float c = cos(spin), s = sin(spin); vec2 q = vec2(c * p.x - s * p.y, s * p.x + c * p.y); float m = mix(1.0 - smoothstep(0.3, 1.0, d), step(max(abs(q.x), abs(q.y) * 1.5), 0.62), square); gl_FragColor = vec4(1.0, 1.0, 1.0, m * a); }" }));
  snow.frustumCulled = false; snow.visible = false; scene.add(snow);

  /* snow lying: patches on the ground, caps on the ledges */
  const patch = (() => { const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), q = maker(77); x.fillStyle = "rgba(214,226,250,.72)"; x.fillRect(0, 0, N, N); for (let i = 0; i < 420; i++) { x.fillStyle = ["rgba(255,255,255,.4)", "rgba(190,206,242,.3)", "rgba(236,243,255,.45)"][i % 3]; x.beginPath(); x.ellipse(q() * N, q() * N, 8 + q() * 26, 4 + q() * 9, 0, 0, TAU); x.fill(); } x.globalCompositeOperation = "destination-out"; for (let i = 0; i < 60; i++) { const px = q() * N, py = q() * N, r = 10 + q() * 26, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, "rgba(0,0,0,.6)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.repeat.set(30, 5); t.anisotropy = 8; return t; })();
  const lie = new T.Mesh(new T.PlaneGeometry(120, 20), new T.MeshToonMaterial({ map: patch, transparent: true, color: "#c8d4f2", depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  lie.rotation.x = -PI / 2; lie.position.set(0, 0.006, 2.6); lie.receiveShadow = true; lie.visible = false; scene.add(lie);
  const capM = toon({ color: "#b4c0e4" }), capsOf = new Map();
  function caps(place) {
    if (capsOf.has(place)) return capsOf.get(place);
    const s = new Solid(), q = maker(9), L = CONFIG.ledges;
    for (const l of L.places[place] || []) { const a = l.x0 / 100, b = l.x1 / 100, y = L.heights[l.h] / 100, zf = l.h === 2 ? LEDGE_Z - 0.06 : LEDGE_Z + 0.64, zb = l.h === 2 ? LEDGE_Z - 0.82 : LEDGE_Z - 0.6; s.box("#f2f7ff", (a + b) / 2, y + 0.02, (zf + zb) / 2, b - a + 0.1, 0.05, zf - zb + 0.12); for (let x = a + 0.2; x < b; x += 0.34 + q() * 0.4) { s.ball("#ffffff", x, y + 0.02, zf + 0.04, [0.16 + q() * 0.14, 0.06, 0.07]); if (q() < 0.4) s.cone("#dfeaff", [x, y, zf + 0.06], [x, y - 0.12 - q() * 0.14, zf + 0.06], 0.03, { seg: 5 }); } }
    for (let i = 0; i < 26; i++) s.ball("#f2f7ff", q() * LEN, 0.02, -3.5 - q() * 0.5, [0.3 + q() * 0.5, 0.1 + q() * 0.1, 0.24]);
    const geo = weld(s.l), g = new T.Group(); for (let i = 0; i < 3; i++) g.add(new T.Mesh(geo, capM)); g.visible = false; scene.add(g);
    capsOf.set(place, g);
    return g;
  }

  /* fog: big soft sheets that drift, near and far */
  const sheets = Array.from({ length: 14 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: "#b8c8ec", transparent: true, opacity: 0.1, depthWrite: false, fog: false })); s.userData = { z: -6.5 + (i % 7) * 1.45, y: 0.35 + hash(i) * 1.1, w: 6 + hash(i + 40) * 5, v: 0.12 + hash(i + 9) * 0.3, x: hash(i + 77) * 22, p: hash(i + 5) * 6 }; s.visible = false; s.renderOrder = 2; scene.add(s); return s; });

  const base = { hemi: hemi.intensity, hemiC: hemi.color.clone(), moon: moonL.intensity, town: mat.town.color.clone() };
  const dim = new T.Color("#5a5e88"), flashC = new T.Color();
  let kind = null, air = null, place = "street", inside = false, dry = false, made = null, boom = 0.8, flash = 0, bolt = 5, strike = 0, k = 1;
  const API = {
    // level: the level's weather; own: the place's (the river is never without its fog)
    enter(p, level, own, isInside, m) {
      kind = level || null; air = own || null; place = p; inside = isInside; made = m; dry = keptOutside(p, isInside);
      const has = (w) => kind === w || air === w;
      rain.visible = has("rain") && !dry; snow.visible = has("snow") && !dry; snow.material.uniforms.square.value = inside ? 1 : 0; snow.material.uniforms.a.value = inside ? 0.95 : 0.85;
      lie.visible = kind === "snow" && place !== "snow" && !dry; lie.material.opacity = inside ? 0.4 : 1;
      for (const g of capsOf.values()) g.visible = false;
      if (kind === "snow" && place !== "snow" && !inside) caps(place).visible = true;
      for (const s of sheets) s.visible = has("fog");
      const dark = kind === "dark";
      hemi.intensity = base.hemi * (dark ? 0.5 : kind === "rain" ? 0.86 : 1); hemi.color.copy(base.hemiC);
      moonL.intensity = base.moon * (dark ? 0.42 : has("fog") ? 0.8 : kind === "rain" ? 0.7 : 1);
      mat.town.color.copy(dark ? dim : base.town);
      glowM.color.setScalar(dark ? 0.22 : 1);
      scene.backgroundIntensity = dark ? 0.5 : kind === "rain" ? 0.72 : 1;
      scene.fog.near = has("fog") ? (kind === "fog" ? 19 : 21) : kind === "rain" ? 22 : 24; scene.fog.far = has("fog") ? (kind === "fog" ? 38 : 46) : kind === "rain" ? 52 : 62;
      if (made) made.ground.material.color.copy(made.groundC).multiplyScalar(dark ? 0.5 : kind === "rain" ? 0.74 : 1);
      flash = 0; strike = 0;
    },
    get kind() { return kind; },
    get dark() { return kind === "dark"; },
    resize(v) { k = v; snow.material.uniforms.k.value = v; },
    draw(f, cx) {
      const t = f.t;
      if (rain.visible) { rain.material.uniforms.t.value = t; rain.material.uniforms.cx.value = cx; if (f.dt > 0) for (let i = 0; i < 2; i++) dust(cx + (Math.random() - 0.5) * 14, 0.03, -2.6 + Math.random() * 5.4, { vy: 0.8, g: 5, s: 0.12, col: "#9fb8e8", life: 0.22 }); }
      if (snow.visible) { snow.material.uniforms.t.value = t; snow.material.uniforms.cx.value = cx; }
      if (lie.visible) lie.position.x = Math.round(cx / 4) * 4;
      const g = capsOf.get(place); if (g && g.visible) g.children.forEach((m, i) => { m.position.x = (Math.floor(cx / LEN) + i - 1) * LEN; });
      for (const s of sheets) if (s.visible) { const u = s.userData, W = 24; s.position.set(cx + ((((u.x + t * u.v - cx * 0.4) % W) + W) % W) - W / 2, u.y + Math.sin(t * 0.3 + u.p) * 0.14, u.z); s.scale.set(u.w, 1.9 + (u.p % 2) * 0.5, 1); s.material.opacity = (kind === "fog" ? 0.26 : 0.19) * (0.8 + 0.2 * Math.sin(t * 0.5 + u.p)); }
      // a storm's lightning, far off
      if (kind === "rain" && place === "vineyard" && f.dt > 0) { bolt -= f.dt; if (bolt <= 0) { bolt = 4 + Math.random() * 7; strike = 1; } }
      strike = Math.max(0, strike - f.dt * 3.4);
      if (kind === "fireworks" && f.dt > 0) {
        boom -= f.dt;
        if (boom <= 0) {
          boom = inside ? 0.55 + Math.random() * 0.5 : 0.7 + Math.random() * 1.1;
          const C = [["#ff6f81", "#ffd0d8"], ["#ffd24a", "#fff2c0"], ["#7be3ff", "#e0f8ff"], ["#a4dd55", "#e8ffc8"], ["#c98bff", "#f0dcff"], ["#ff9a3c", "#ffe0b0"]][Math.floor(Math.random() * 6)];
          flashC.set(C[0]); flash = inside ? 0.5 : 1;
          if (inside) { if (!dry) { const x = cx + (Math.random() - 0.5) * 12; for (let i = 0; i < 34; i++) dust(x + (Math.random() - 0.5) * 0.2, 0.5, -3.6, { vx: (Math.random() - 0.5) * 1.6, vy: 3.2 + Math.random() * 2.6, g: 5, s: 0.26, col: i % 3 ? C[0] : C[1], life: 0.8 + Math.random() * 0.6, drag: 0.4 }); } }
          else { const x = cx + (Math.random() - 0.5) * 15, y = 6.4 + Math.random() * 2.2, z = -13 - Math.random() * 4; for (let i = 0; i < 64; i++) { const a = Math.random() * TAU, b = Math.acos(2 * Math.random() - 1), v = 2.5 + Math.random() * 0.8; dust(x, y, z, { vx: Math.sin(b) * Math.cos(a) * v, vy: Math.cos(b) * v, vz: Math.sin(b) * Math.sin(a) * v * 0.4, g: 0.8, s: 0.5, col: i % 4 ? C[0] : C[1], life: 1.1 + Math.random() * 0.7, drag: 0.9 }); } }
        }
      }
      flash = Math.max(0, flash - f.dt * 1.5);
      const dark = kind === "dark", H = base.hemi * (dark ? 0.5 : kind === "rain" ? 0.86 : 1);
      hemi.intensity = H + flash * 0.75 + strike * 1.4; hemi.color.copy(base.hemiC).lerp(flashC, flash * 0.6);
      if (place === "vineyard" && kind === "rain") scene.backgroundIntensity = 0.72 + strike * 1.4;
      // breath in the cold
      if (f.dt > 0 && (place === "snow" || (kind === "snow" && !inside)) && Math.random() < 0.05) { const w = f.wiz; dust(w.x * 0.01 + w.turn * 0.18, 0.78, (w.z - 0.5) * 5 + 0.2, { vx: w.turn * 0.5, vy: 0.2, s: 0.3, col: "#8ea2c8", life: 0.9, drag: 0.8 }); for (const a of f.stage.actors.values()) if (a.dead < 0 && a.seen && Math.random() < 0.3) dust(a.x * 0.01 + a.face * 0.2, (a.y + a.tall * 0.78) * 0.01, (a.z - 0.5) * 5 + 0.2, { vx: a.face * 0.4, vy: 0.2, s: 0.24, col: "#7a8cb4", life: 0.8, drag: 0.8 }); }
      if (dark) staffL.intensity += 2.5;
    },
    // a lamp that stands at x (the game's units): does it burn?
    lit(x, g) { return kind !== "dark" || (g ? g.lit.has(x) : Math.round(x / 10) % 3 === 0); },
  };
  return API;
}
