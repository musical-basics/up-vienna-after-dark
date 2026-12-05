// ART 3, LAMPLIT TOYS: a toy town in three dimensions, lit by its own lamps, the
// moon and whatever is on fire. Everybody is turned wood and painted tin, and
// whoever is beaten comes apart into the pieces he was made of.
import { T, mould, assemble, toon, glowMat, outline, sprite, V } from "./toys-kit.js";
import { PLANS as OLD } from "./toys-figures.js";
import { PLANS2 } from "./toys-figures2.js";
import { PLANS3, PRIEST } from "./toys-figures3.js";
import { PLANS4 } from "./toys-figures4.js";
import { GHOSTLY } from "./toys-cast2.js";
import { createShop } from "./toys-shop.js";
import { CAST, SCALE } from "./toys-cast.js";
import { createMagic } from "./toys-magic.js";
import { PLANS5, CAST5, SCALE5, GHOSTLY5, TURN5 } from "./toys-bosses.js";
import { createBossThings } from "./toys-bosses-things.js";
import { createGallery } from "./toys-gallery.js";
import { WIZARDS, poseWizard as poseToy } from "./toys-wizards.js";
import { PLACES } from "./toys-places.js";
import { createWeather } from "./toys-weather.js";
import { createGhosts } from "./toys-ghosts.js";
import { PLANS_G4 } from "./toys-ghosts4.js";
import { PLANS_MB, CAST_MB, SCALE_MB, createMusicBox } from "./toys-music-box.js";
import { PLANS_CK, CAST_CK, SCALE_CK, createCuckoo } from "./toys-cuckoo.js";
import { PLANS_W, CAST_W, SCALE_W, GHOSTLY_W, createMarshBosses } from "./toys-marsh-figures.js";
import { PLANS7, CAST7, SCALE7, GHOSTLY7, TURN7, createDanubeThings } from "./toys-bosses-danube.js";
import { chunk, groundTexture, skyTexture, LEN, LANES, LEDGE_Z } from "./toys-world.js";
import { KIND, WIZ, TAU, PI, clamp, lerp, smooth, flick, rgba, mix, hash, outBack, softSprite, glowSprite, propsOf, lampsBetween, resolvePlace, TEAM, teamTint } from "./kit.js";
import { diag, DIAG } from "../diag.js";

const PLANS = { ...OLD, ...PLANS2, ...PLANS3, ...PLANS4, ...PLANS_G4, ...PLANS_MB, ...PLANS_CK, ...PLANS5, ...PLANS_W, ...PLANS7 };
Object.assign(CAST, CAST_MB); Object.assign(SCALE, SCALE_MB);       // the Music Box, of Claude's Für Elise
Object.assign(CAST, CAST_CK); Object.assign(SCALE, SCALE_CK);       // and its Cuckoo Clock
Object.assign(CAST, CAST5); Object.assign(SCALE, SCALE5); Object.assign(GHOSTLY, GHOSTLY5);       // the seven new bosses (toys-bosses*.js)
Object.assign(CAST, CAST_W); Object.assign(SCALE, SCALE_W); Object.assign(GHOSTLY, GHOSTLY_W);     // the night marsh's wisps, of Feux follets
Object.assign(CAST, CAST7); Object.assign(SCALE, SCALE7); Object.assign(GHOSTLY, GHOSTLY7);       // down the Danube: the Toll Knight, the Lake Serpent
const D = 22, EYE = 7.6, U = 0.01, FIG = WIZ.fig;   // how far away the eye is, how high (tilted 2.5D)
export async function create({ cfg, gl, wizard = 1, onContextRestored = null }) {
  let D_ = wizard === 8 ? PRIEST : WIZARDS[wizard] || WIZARDS[1];      // (8: the priest, who is not one of the seven)
  const R = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: "high-performance" });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  R.outputColorSpace = T.SRGBColorSpace;
  const loggedErrs = new Set();
  const guard = (tag, fn) => {
    try { fn(); }
    catch (err) {
      if (!loggedErrs.has(tag)) { loggedErrs.add(tag); diag("error", `toys:${tag}`, err, err?.stack); }
    }
  };
  let contextLost = false;
  const onLost = (e) => { e.preventDefault(); contextLost = true; diag("warn", "webglcontextlost"); };
  const onRestored = () => { contextLost = false; diag("info", "webglcontextrestored"); onContextRestored?.(); };
  gl.addEventListener("webglcontextlost", onLost);
  gl.addEventListener("webglcontextrestored", onRestored);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1.6, 4, 120);
  const hemi = new T.HemisphereLight("#7686f0", "#2a1f3c", 1.05); scene.add(hemi);
  const moonL = new T.DirectionalLight("#c9d6ff", 1.75); moonL.castShadow = true; moonL.shadow.mapSize.set(2048, 1024);
  Object.assign(moonL.shadow.camera, { left: -12.5, right: 12.5, top: 7, bottom: -7, near: 1, far: 40 }); moonL.shadow.bias = -0.0012; moonL.shadow.normalBias = 0.03;
  scene.add(moonL, moonL.target);
  const lampL = Array.from({ length: 4 }, () => { const l = new T.PointLight("#ffbe6a", 16, 8.5, 1.8); scene.add(l); return l; });
  const fireL = Array.from({ length: 2 }, () => { const l = new T.PointLight("#ff8a3a", 0, 8, 1.6); scene.add(l); return l; });
  const staffL = new T.PointLight("#ffdf8a", 3, 4.5, 1.6); scene.add(staffL);
  const glowM = glowMat(), dotTex = sprite();
  const mat = { town: toon({ color: "#8e90b8" }), townInk: outline("#05061a", 0.028) };
  let view = null, place = "street", made = null, pxS = 1;

  /* ------------------------------------------------------------------ places -- */
  const places = new Map();
  function build(p) {
    if (places.has(p)) return places.get(p);
    const g = new T.Group(), c = chunk(p), tiles = [];
    for (let i = 0; i < 3; i++) {
      const t = new T.Group(), m = new T.Mesh(c.solid, mat.town), k = new T.Mesh(c.solid, mat.townInk);
      m.receiveShadow = true; t.add(m, k); if (c.plain) t.add(new T.Mesh(c.plain, mat.town)); if (c.glow) t.add(new T.Mesh(c.glow, glowM));
      g.add(t); tiles.push(t);
    }
    const tex = groundTexture(p); tex.repeat.set(30, 5);
    const gm = new T.MeshToonMaterial({ map: tex, color: PLACES[p] ? PLACES[p].ground : p === "vineyard" ? "#8f98a0" : p === "alley" ? "#5c5e88" : "#74769e" });
    const ground = new T.Mesh(new T.PlaneGeometry(120, 20), gm); ground.rotation.x = -PI / 2; ground.position.z = 2.6; ground.receiveShadow = true; g.add(ground);
    if (p === "vineyard") { const back = new T.Mesh(new T.PlaneGeometry(160, 40), new T.MeshToonMaterial({ color: "#274a40" })); back.rotation.x = -PI / 2; back.position.set(0, -0.02, -22); g.add(back); ground.userData.back = back; }
    else { const back = new T.Mesh(new T.PlaneGeometry(160, 40), new T.MeshToonMaterial({ color: "#1c1f44" })); back.rotation.x = -PI / 2; back.position.set(0, -0.03, -24); g.add(back); ground.userData.back = back; }
    const sky = skyTexture(p);
    scene.add(g);
    // (#3973: what a tile of the street takes up, to leave out one the camera cannot see: its box, not the round
    // three.js would test, which is far bigger than a long low street and takes in a tile wholly off the screen)
    const tileBox = new T.Box3();
    for (const m of tiles[0].children) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); tileBox.union(m.geometry.boundingBox); }
    const o = { g, tiles, tileBox, ground, tex, sky, groundC: gm.color.clone(), fog: { street: "#1d1c50", gate: "#2a2260", vineyard: "#25306c", alley: "#15153a" }[p] || (PLACES[p] && PLACES[p].fog) || "#1d1c50", live: PLACES[p] && PLACES[p].live ? PLACES[p].live(g) : null, inside: !!(PLACES[p] && PLACES[p].inside) };
    places.set(p, o);
    return o;
  }
  // a place he has left is freed, all but the one he was in last (a quick replay keeps it), so what the places take
  // stays about one place's however many places a sitting goes through (every level from 91 on is a place of its
  // own, and one place's street is tens of MB): its geometry, its own materials and its ground and sky; not what
  // every place shares
  const shared = new Set([mat.town, mat.townInk, glowM]);
  function free(p) {
    const o = places.get(p);
    if (!o) return;
    places.delete(p); scene.remove(o.g);
    const geos = new Set(), mats = new Set();
    o.g.traverse((m) => { if (m.geometry) geos.add(m.geometry); for (const x of [].concat(m.material || [])) if (!shared.has(x)) mats.add(x); if (m.isInstancedMesh) m.dispose(); });      // (an instanced mesh, a hall's weather at its windows: its own buffers, freed only by its dispose)
    for (const g of geos) g.dispose();
    for (const x of mats) { for (const v of Object.values(x)) if (v && v.isTexture && v !== dotTex) v.dispose(); x.dispose(); }
    o.tex.dispose(); o.sky.dispose();
  }
  let sky = null, now = null, before = null;                 // the level's weather; the place he is in, the one before
  function use(p) {
    const req = p;
    p = resolvePlace(p);
    place = p;
    if (p !== now) { before = now; now = p; }
    const cached = places.has(p);
    const o = build(p);
    for (const k of [...places.keys()]) if (k !== p && k !== before) free(k);
    for (const [k, q] of places) q.g.visible = k === p;
    scene.background = o.sky;
    scene.fog = new T.Fog(o.fog, 24, 62);
    made = o;
    weather.enter(p, sky, PLACES[p] && PLACES[p].air, o.inside, o);
    diag("info", "toys.use", { requestedPlace: req, resolvedPlace: p, cached, worldChildren: o.g.children.length, placesCount: Object.keys(PLACES).length });
  }
  // the moon: a painted ball
  const moon = new T.Group();
  { const b = new T.Mesh(new T.SphereGeometry(1, 32, 24), new T.MeshBasicMaterial({ color: "#f6e6b2", fog: false })); const dark = new T.MeshBasicMaterial({ color: "#8a6f3c", fog: false }); moon.add(b);
    for (const k of [-1, 1]) { const e = new T.Mesh(new T.SphereGeometry(0.11, 12, 10), dark); e.position.set(k * 0.32, 0.12, 0.95); e.scale.set(0.9, 1.3, 0.4); moon.add(e); const w = new T.Mesh(new T.BoxGeometry(0.3, 0.05, 0.04), dark); w.position.set(k * 0.34, 0.42, 0.9); w.rotation.z = -k * 0.35; moon.add(w); }
    const m = new T.Mesh(new T.SphereGeometry(0.15, 12, 10), dark); m.position.set(0, -0.32, 0.94); m.scale.set(0.8, 1, 0.3); moon.add(m);
    const ch = new T.MeshBasicMaterial({ color: "#eebf86", fog: false }); for (const k of [-1, 1]) { const c = new T.Mesh(new T.SphereGeometry(0.15, 10, 8), ch); c.position.set(k * 0.56, -0.12, 0.8); c.scale.set(1, 0.7, 0.3); moon.add(c); }
    const gm = new T.SpriteMaterial({ map: dotTex, color: "#ffe9b0", transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, fog: false }); const s = new T.Sprite(gm); s.scale.set(7.5, 7.5, 1); s.position.z = -0.6; moon.add(s); moon.scale.setScalar(1.75); scene.add(moon); }
  // the glow round each lamp, and the flames of the gate
  const halos = Array.from({ length: 22 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: "#ffc873", transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); scene.add(s); return s; });
  // how far the staff reaches: a chalk-blue ring of light on the stones
  const ring = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: "varying vec2 p; void main(){ p = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 p; uniform float t; void main(){ float r = length(p); float a = atan(p.y, p.x); float line = smoothstep(0.975, 0.983, r) * (1.0 - smoothstep(0.991, 0.999, r)); float dash = step(0.42, fract(a * 22.0 / 6.2832 * 3.0 + t * 0.12)); float fill = smoothstep(0.3, 0.98, r) * (1.0 - step(0.985, r)) * 0.028; gl_FragColor = vec4(vec3(0.55, 0.85, 1.0) * (line * dash * 0.6 + fill), 1.0);\n#include <colorspace_fragment>\n}" }));
  ring.rotation.x = -PI / 2; ring.position.y = 0.015; ring.renderOrder = 1; scene.add(ring);

  /* -------------------------------------------------------------------- dust -- */
  const MAX = 900, P = { n: 0, pos: new Float32Array(MAX * 3), col: new Float32Array(MAX * 3), size: new Float32Array(MAX), a: [] };
  const pg = new T.BufferGeometry(); pg.setAttribute("position", new T.BufferAttribute(P.pos, 3).setUsage(T.DynamicDrawUsage)); pg.setAttribute("col", new T.BufferAttribute(P.col, 3).setUsage(T.DynamicDrawUsage)); pg.setAttribute("size", new T.BufferAttribute(P.size, 1).setUsage(T.DynamicDrawUsage));
  const pm = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { map: { value: dotTex }, k: { value: 1 } }, vertexShader: "attribute vec3 col; attribute float size; uniform float k; varying vec3 c; void main(){ c = col; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * k / -mv.z; gl_Position = projectionMatrix * mv; }", fragmentShader: "uniform sampler2D map; varying vec3 c; void main(){ float a = texture2D(map, gl_PointCoord).a; gl_FragColor = vec4(c * a, 1.0);\n#include <colorspace_fragment>\n}" });
  const points = new T.Points(pg, pm); points.frustumCulled = false; scene.add(points);
  const colOf = new Map(), tint = (h) => { let c = colOf.get(h); if (!c) colOf.set(h, (c = new T.Color(h))); return c; };
  function dust(x, y, z, o) { if (P.a.length >= MAX) P.a.shift(); P.a.push({ x, y, z, vx: 0, vy: 0, vz: 0, g: 0, t: 0, life: 0.6, s: 0.3, col: "#ffb040", drag: 1.5, ...o }); }
  function stepDust(dt) {
    for (let i = P.a.length - 1; i >= 0; i--) { const o = P.a[i]; o.t += dt; if (o.t >= o.life) { P.a.splice(i, 1); continue; } o.vy -= o.g * dt; const d = 1 - dt * o.drag; o.vx *= d; o.vz *= d; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < 0.03) { o.y = 0.03; o.vy *= -0.4; } }
    P.a.forEach((o, i) => { const k = 1 - o.t / o.life, c = tint(o.col); P.pos[i * 3] = o.x; P.pos[i * 3 + 1] = o.y; P.pos[i * 3 + 2] = o.z; P.col[i * 3] = c.r * k; P.col[i * 3 + 1] = c.g * k; P.col[i * 3 + 2] = c.b * k; P.size[i] = o.s * (0.4 + 0.6 * k); });
    pg.setDrawRange(0, P.a.length); for (const k of ["position", "col", "size"]) pg.attributes[k].needsUpdate = true;
  }

  /* -------------------------------------------------------------------- toys -- */
  const toys = new Map(), pieces = [];
  const RIM = { ...Object.fromEntries(Object.entries(KIND).map(([k, v]) => [k, v.col])), wizard: "#9fd0ff", cat: "#dfe6f4", bird: "#aef0ff", cloud: "#b8c4ff" };
  // team: one the priest converted, painted in his side's green (kit.js TEAM): its own toy, made when it turns
  function toyOf(id, kind, team = false) {
    let t = toys.get(id);
    if (t && (t.kind !== kind || t.team !== team)) { drop(id); t = null; }
    if (!t) { t = assemble(kind === "wizard" ? mould("wizard-" + D_.n, D_.plan) : team ? teamMould(kind) : mould(kind, PLANS[kind]), { rim: team ? TEAM.rim : RIM[kind], glow: glowM }); t.kind = kind; t.team = team; t.gold = new T.Color("#ffd24a"); t.halo = new T.Color("#fff2b0"); t.alpha = 1; if (GHOSTLY[kind]) { t.body.transparent = true; t.body.opacity = GHOSTLY[kind]; } scene.add(t.root); toys.set(id, t); }
    return t;
  }
  // what a toy is painted in (for the tests): whose side, its outline, and the colour most of it is
  function toyLook(id) {
    const t = toys.get(id);
    if (!t) return null;
    const n = new Map();
    t.root.traverse((o) => { const c = o.isMesh && o.material === t.body && o.geometry.attributes.color; if (c) for (let i = 0; i < c.count; i++) { const h = cTmp.fromArray(c.array, i * 3).getHexString(); n.set(h, (n.get(h) || 0) + 1); } });
    return { team: !!t.team, kind: t.kind, rim: "#" + t.edge.uniforms.col.value.getHexString(), most: "#" + [...n].sort((a, b) => b[1] - a[1])[0][0] };
  }
  const teamMoulds = new Map(), cTmp = new T.Color(), sTmp = { r: 0, g: 0, b: 0 };
  function teamMould(kind) {
    let m = teamMoulds.get(kind);
    if (m) return m;
    m = {};
    for (const [name, j] of Object.entries(mould(kind, PLANS[kind]))) {
      let geo = j.geo;
      if (geo) {
        const from = geo.attributes.color.array, to = new Float32Array(from.length);
        for (let i = 0; i < from.length; i += 3) { cTmp.fromArray(from, i).getRGB(sTmp, T.SRGBColorSpace); const [r, g, b] = teamTint(sTmp.r, sTmp.g, sTmp.b); cTmp.setRGB(r, g, b, T.SRGBColorSpace).toArray(to, i); }
        geo = new T.BufferGeometry();
        for (const k of ["position", "normal", "sn"]) geo.setAttribute(k, j.geo.attributes[k]);
        geo.setAttribute("color", new T.BufferAttribute(to, 3));
        geo.boundingSphere = j.geo.boundingSphere;
      }
      m[name] = { ...j, geo };
    }
    teamMoulds.set(kind, m);
    return m;
  }
  function drop(id) { const t = toys.get(id); if (!t) return; scene.remove(t.root); t.dispose(); toys.delete(id); }
  const wx = (x) => x * U, wz = (z) => (z - 0.5) * LANES;
  // the first height stands a little forward, the second a little back, so nobody hides under a balcony
  const H1 = cfg.ledges.heights[1], H2 = cfg.ledges.heights[2];
  const zo = (a) => (a.y > 0 && a.z < 0.05 ? (a.y <= H1 ? (a.y / H1) * 0.2 : lerp(0.2, -0.42, clamp((a.y - H1) / (H2 - H1)))) : 0);

  function poseEnemy(a, f) {
    const t = toyOf(a.id, a.kind, !!a.convert), J = t.J, w = a.wind, s = a.strike, tt = f.t, K = SCALE[a.kind] || 1;
    const born = outBack(a.age / 0.35), flip = a.hurt;
    t.root.position.set(wx(a.x) + (flip > 0 ? Math.sin(tt * 60) * 0.04 * flip : 0), 0, wz(a.z) + zo(a));
    t.root.scale.setScalar(K * FIG * Math.max(0.01, born));
    t.body.color.setScalar(1 - a.calm * 0.55);              // waiting its turn: quieter
    if (a.slow > 0.02) { t.body.color.r *= 1 - a.slow * 0.5; t.body.color.g *= 1 - a.slow * 0.14; t.body.color.b *= 1 + a.slow * 0.3; }
    const turn = TURN5[a.kind] ?? TURN7[a.kind] ?? (a.kind === "bellringer" || a.kind === "king" ? 0.62 : a.kind === "baron" ? 0.36 : /horse|knight/.test(a.kind) ? 0.5 : 0.8), yaw = a.face > 0 ? -turn : -PI + turn;
    t.yaw = t.yaw == null ? yaw : t.yaw + (yaw - t.yaw) * Math.min(1, f.dt * 10);
    t.root.rotation.set(0, t.yaw, 0);
    if (J.key) J.key.rotation.x = -a.walk * 1.4 - tt * 1.5;
    t.body.emissive.setRGB(1, 0.86, 0.6).multiplyScalar(a.K.grand ? flip * 0.1 : flip > 0.45 ? 0.9 : flip * 0.6 + a.lit * 0.035 * (1 + Math.sin(tt * 7)));
    t.edge.uniforms.w.value = 0.046 + a.lit * 0.034 - a.calm * 0.014 + (a.golden ? 0.024 + Math.sin(tt * 5) * 0.008 : 0); t.edge.uniforms.col.value.copy(a.golden ? t.gold : t.rim).lerp(t.gold, a.lit);
    if (a.faith > 0.01 && !a.convert) { t.body.emissive.add(FAITH.clone().multiplyScalar(a.faith * (0.22 + Math.sin(tt * 6) * 0.05))); t.edge.uniforms.col.value.lerp(t.halo, a.faith * 0.8); }      // the priest's notes: turning
    if (a.convert) {                                         // turned: in his side's green, with its outline; it glows with faith as it turns, and the glow fades
      const k = a.turned || 0; if (!a.golden) t.edge.uniforms.col.value.copy(t.rim).lerp(t.halo, k * 0.85); t.edge.uniforms.w.value = 0.05 + k * 0.05; t.body.color.setScalar(1); t.body.emissive.add(FAITH.clone().multiplyScalar(k * 0.6));
      if (f.dt > 0 && Math.random() < 0.04 + k * 0.6) dust(wx(a.x) + (Math.random() - 0.5) * 0.6, a.y * U + Math.random() * a.tall * U, wz(a.z) + 0.2, { vy: 0.6 + Math.random() * 0.6, s: 0.18 + k * 0.16, col: k > 0.3 ? (Math.random() < 0.5 ? "#fff3c0" : "#ffe08a") : Math.random() < 0.5 ? "#8ff0b8" : "#d6ffe4", life: 0.7 });
    }
    if (a.golden) { t.body.emissive.add(GLOW.clone().multiplyScalar(0.2 + Math.sin(tt * 5) * 0.06)); if (f.dt > 0 && Math.random() < 0.4) dust(wx(a.x) + (Math.random() - 0.5) * 0.7, a.y * U + Math.random() * a.tall * U, wz(a.z) + 0.2, { vy: 0.5 + Math.random() * 0.5, s: 0.2, col: "#ffd86a", life: 0.7 }); }
    const q = a.walk, h0 = a.y * U;
    if (f.dt > 0 && a.burn && Math.random() < 0.6) dust(wx(a.x) + (Math.random() - 0.5) * 0.5, h0 + Math.random() * a.tall * U * 0.8, wz(a.z) + 0.2, { vy: 1.3, s: 0.3, col: Math.random() < 0.5 ? "#ff5a1e" : "#ffb03a", life: 0.45 });
    if (f.dt > 0 && a.slow > 0.4 && Math.random() < 0.25) dust(wx(a.x) + (Math.random() - 0.5) * 0.6, h0 + Math.random() * a.tall * U, wz(a.z) + 0.2, { vy: -0.4, s: 0.2, col: "#bfe9ff", life: 0.6, drag: 0.4 });
    if (f.dt > 0 && a.marks && Math.random() < 0.12 * a.marks) dust(wx(a.x) + (Math.random() - 0.5) * 0.6, h0 + 0.2 + Math.random() * a.tall * U * 0.8, wz(a.z) + 0.2, { vy: 0.7, s: 0.28, col: "#c06aff", life: 0.5 });
    if (CAST[a.kind]) CAST[a.kind](a, t, J, f, M);
    else if (a.kind === "mouse") {
      const r = q * 1.1; t.root.position.y = Math.abs(Math.sin(r)) * 0.09; J.legL.rotation.z = Math.sin(r) * 0.9; J.legR.rotation.z = -Math.sin(r) * 0.9; J.body.rotation.z = -w * 0.1; J.head.rotation.set(Math.sin(r) * 0.06, 0, Math.sin(r * 2) * 0.05 + w * 0.2 - s * 0.3); J.arm.position.x = 0.12 - w * 0.14 + s * 0.26; J.arm.rotation.z = w * 0.35;
      t.root.rotation.z = Math.sin(r) * 0.06;
    } else if (a.kind === "hedgehog") {
      const roll = a.roll > 0.45; J.ball.visible = roll; for (const k of ["legL", "legR", "body", "key"]) J[k].visible = !roll;
      if (roll) { J.ball.rotation.z = a.rollA * (a.face > 0 ? -1 : 1) * 1.0 * (a.face > 0 ? 1 : -1); J.ball.rotation.z = -Math.abs(a.rollA) ; t.root.position.y = Math.abs(Math.sin(a.rollA * 0.8)) * 0.08; if (f.dt > 0 && Math.random() < 0.5) dust(wx(a.x) - a.face * 0.3, 0.1, wz(a.z), { vx: -a.face * 0.8, vy: 0.5 + Math.random(), g: 2, s: 0.25, col: "#8a7a9a", life: 0.4 }); }
      else { J.legL.rotation.z = Math.sin(q) * 0.8; J.legR.rotation.z = -Math.sin(q) * 0.8; t.root.position.y = Math.abs(Math.sin(q)) * 0.05; J.body.rotation.z = Math.sin(q) * 0.05 + w * 0.14 - s * 0.16; J.body.position.x = -w * 0.08 + s * 0.16; }
    } else if (a.kind === "scarecrow") {
      const r = q * 1.3; t.root.position.y = Math.abs(Math.sin(r)) * 0.16; t.root.rotation.z = (Math.sin(r) * 0.09 - w * 0.0) ; J.coat.rotation.z = w * 0.1 - s * 0.14; J.armF.rotation.x = Math.sin(r) * 0.2 - 0.1; J.armB.rotation.x = -Math.sin(r) * 0.2 + 0.1; J.armF.rotation.y = -0.1 + w * 0.5 + s * 1.25; J.armB.rotation.y = 0.1 - w * 0.2; J.head.rotation.set(Math.sin(r + 0.5) * 0.12, Math.sin(tt * 1.2 + a.seed) * 0.12, w * 0.15 - s * 0.2);
    } else if (a.kind === "jack") {
      // it hops in its box; winding up, it goes down into it, a light growing in its hands, and springs out to throw
      const r = q * 1.1, k = a.cast, down = a.casting ? smooth(Math.min(1, k * 2.4)) * (1 - smooth((k - 0.9) / 0.1)) : 0, up = s * 0.5;
      t.root.position.y = Math.abs(Math.sin(r)) * 0.2 * (a.casting ? 0 : 1); t.root.rotation.z = Math.sin(r) * 0.07 - w * 0.06;
      const len = 1 - down * 0.62 + up * 0.5 + Math.sin(tt * 3 + a.seed) * 0.04 + w * 0.2, lean = Math.sin(tt * 2.2 + a.seed) * 0.12 + (s - w * 0.4) * 0.5;
      J.spring.scale.set(1, len, 1); J.spring.rotation.z = -lean * 0.6;
      const hx = Math.sin(lean * 0.6) * 0.72 * len, hy = 0.74 + Math.cos(lean * 0.6) * 0.72 * len;
      J.head.position.set(hx, hy, 0); J.head.rotation.set(Math.sin(tt * 4 + a.seed) * 0.1, Math.sin(tt * 1.3 + a.seed) * 0.2, -lean * 0.4 - down * 0.2);
      for (const [j, d] of [[J.armF, 1], [J.armB, -1]]) { j.position.set(hx * 0.9 + 0.02, hy - 0.16, 0.2 * d); j.rotation.set(0, d * (a.casting ? -0.7 : 0), (a.casting ? 0.9 - k * 0.3 : Math.sin(tt * 3 + d) * 0.2) - s * 0.9); }
      J.lid.rotation.z = 0.5 + Math.sin(tt * 3 + a.seed) * 0.06 - down * 0.5;
      J.key.rotation.z = -tt * 2 - q * 2 - k * 12;
      J.orb.visible = a.casting; if (a.casting) { J.orb.position.set(hx + 0.42, hy + 0.1, 0); J.orb.scale.setScalar(0.3 + k * 1.5); if (f.dt > 0 && Math.random() < 0.6) { J.orb.getWorldPosition(tmp); const an = Math.random() * TAU; dust(tmp.x + Math.cos(an) * 0.5, tmp.y + Math.sin(an) * 0.5, tmp.z, { vx: -Math.cos(an) * 1.4, vy: -Math.sin(an) * 1.4, s: 0.22, col: "#c69bff", life: 0.3 }); } }
    } else {
      J.legL.rotation.z = Math.sin(q) * 0.5; J.legR.rotation.z = -Math.sin(q) * 0.5; t.root.position.y = Math.abs(Math.sin(q)) * 0.035; J.body.rotation.x = Math.sin(q) * 0.06; J.armF.rotation.z = -0.06 + Math.sin(tt * 2 + a.seed) * 0.07 + w * 0.9 - s * 0.6; J.armB.rotation.z = 0.04 + Math.sin(tt * 2.2 + a.seed) * 0.07 + w * 0.7 - s * 0.5; J.armF.rotation.y = 0.14; J.armB.rotation.y = -0.14; J.head.rotation.set(Math.sin(q + 0.6) * 0.1, Math.sin(tt * 0.9 + a.seed) * 0.12, w * 0.15 - s * 0.2); t.root.rotation.z = w * 0.06 - s * 0.1;
    }
    if (GHOSTLY[a.kind]) { t.body.opacity = GHOSTLY[a.kind] * t.alpha; t.ink.visible = t.alpha > 0.9; t.edge.visible = t.alpha > 0.5; }
    t.root.position.y = t.root.position.y * FIG + h0;
  }
  function poseWizard(w, f) {
    const t = toyOf("wizard", "wizard"), J = t.J, tt = f.t, st = Math.hypot(w.vx, w.vz * 230) > 8, q = w.walk * 0.95, c = w.cast, fall = smooth(w.fall);
    w.deep = (w.deep || 0) + (clamp(w.vz * 1.4, -1, 1) - (w.deep || 0)) * Math.min(1, f.dt * 9);     // he turns to where he walks, up and down, too
    t.root.position.set(wx(w.x), (st ? Math.abs(Math.sin(q)) * 0.09 : 0) + Math.abs(Math.sin(tt * 7)) * 0.2 * w.joy + fall * 0.24, wz(w.z));
    t.root.scale.setScalar(1.06 * FIG * D_.scale);
    t.root.rotation.set(0, lerp(-0.5, -PI + 0.5, (1 - w.turn) / 2) - w.deep * 0.6 * (w.turn < 0 ? -1 : 1), 0);
    t.root.rotation.z = fall * 1.45 + w.hurt * 0.16; t.root.rotation.x = st ? Math.sin(q) * 0.07 : 0;
    poseToy(t, D_, w, tt);
    t.body.emissive.setRGB(1, 0.3, 0.3).multiplyScalar(w.hurt > 0.4 ? 0.55 : 0); t.edge.uniforms.col.value.set(w.hurt > 0.4 ? "#ff6b81" : "#9fd0ff");
    J.star.getWorldPosition(starAt);
    staffL.position.copy(starAt); staffL.position.z += 0.4; staffL.intensity = fall > 0.5 ? 0 : 2.2 + c * 5 + w.lights * 0.8 + w.up * 6;
    if (f.dt > 0 && Math.random() < 0.35 + w.lights * 0.1) dust(starAt.x + 0.05 * Math.sign(w.turn), starAt.y, starAt.z - 0.4, { vx: w.vx * U * 0.8 + (Math.random() - 0.5) * 0.7, vy: (Math.random() - 0.3) * 0.8, vz: -0.3, s: 0.2, col: "#ffd86a", life: 0.5 });
    if (D_ === PRIEST && fall > 0.7 && f.dt > 0) for (let i = 0; i < 3; i++) { const an = tt * 4 + (i / 3) * TAU; dust(wx(w.x) - 0.75 + Math.cos(an) * 0.5, 0.75 + Math.sin(an) * 0.12, wz(w.z) + Math.sin(an) * 0.3 + 0.3, { s: 0.3, col: i ? "#ffd86a" : "#fff6cf", life: 0.16 }); }
    if (f.dt > 0 && w.up > 0.2) for (let i = 0; i < 3; i++) { const an = Math.random() * TAU; dust(wx(w.x) + Math.cos(an) * 0.7, 0.1, wz(w.z) + Math.sin(an) * 0.5, { vy: 2.4 + Math.random(), s: 0.26, col: i ? "#ffd86a" : "#c98bff", life: 0.7, drag: 0.6 }); }
  }
  const tints = new Map(), M = { dust, wx, wz, tmp: new T.Vector3(), col: (h) => { let c = tints.get(h); if (!c) tints.set(h, (c = new T.Color(h))); return c.clone(); } };
  const starAt = new T.Vector3(), GLOW = new T.Color("#ffb52e"), FAITH = new T.Color("#ffe9a0");
  const gather = Array.from({ length: 8 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: D_ === PRIEST ? "#fff3c0" : "#ffb347", transparent: true, blending: T.AdditiveBlending, depthWrite: false })); s.visible = false; scene.add(s); return s; });
  const starGlow = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: "#ffe08a", transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })); scene.add(starGlow);

  // fireballs: a burning glass marble
  const marbleG = new T.IcosahedronGeometry(0.17, 2), marbleM = new T.MeshBasicMaterial({ color: "#fff0c0" }), shellM = outline("#ff7a1e", 0.085), shell2 = outline("#c5301a", 0.15);
  marbleG.setAttribute("sn", marbleG.attributes.normal.clone());
  const shardG = new T.OctahedronGeometry(0.15, 0); shardG.scale(2.1, 0.8, 0.8); shardG.setAttribute("sn", shardG.attributes.normal.clone());
  const LOOK = { fire: ["#fff0c0", "#ff7a1e", "#c5301a", "#ff8a30"], ember: ["#ffe9a0", "#ffa01e", "#a8401a", "#ffa040"], frost: ["#f2fcff", "#7fd0ff", "#2f6fd0", "#8fd8ff"], lightning: ["#ffffff", "#ffe86a", "#c9a01e", "#fff2a0"], bird: ["#ffffff", "#8fe0f0", "#2f7fa8", "#aef0ff"], dart: ["#ffffff", "#8ff0b8", "#1f7a4a", "#8ff0b8"], mage: ["#ffffff", "#8ff0ff", "#2f7fa8", "#8ff0ff"], mozart: ["#ffffff", "#ffe86a", "#ff68b8", "#ffe86a"], liszt: ["#ffffff", "#fff2c0", "#b48aff", "#ffe9a0"], red: ["#ffe0d0", "#ff3a1e", "#8a0f0f", "#ff4a2a"], blue: ["#e6f4ff", "#3aa0ff", "#1a3fa0", "#4aa8ff"], purple: ["#f6e6ff", "#b05cff", "#4a1a8a", "#b86aff"], hymn: ["#ffffff", "#ffe9a8", "#c99a2e", "#fff3c0"], balm: ["#ffffff", "#9cf7c0", "#2a9a5a", "#b8ffd8"] };
  const MATS = Object.fromEntries(Object.entries(LOOK).map(([k, [a, b, d]]) => [k, [new T.MeshBasicMaterial({ color: a }), outline(b, 0.085), outline(d, 0.15)]]));
  const marbles = Array.from({ length: 12 }, () => { const g = new T.Group(); g.add(new T.Mesh(marbleG, marbleM), new T.Mesh(marbleG, shellM), new T.Mesh(marbleG, shell2)); const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: "#ff8a30", transparent: true, blending: T.AdditiveBlending, depthWrite: false })); s.scale.set(1.9, 1.9, 1); g.add(s); g.userData.s = s; g.visible = false; scene.add(g); return g; });
  // THE PRIEST'S NOTES are sung, not thrown: a note of gold light in rings of its own sound, leaving light that floats up
  // (no flame, no smoke, no burst of fire where it lands). The same note, in the green of healing, mends his side in a
  // boss fight (balm). A colour card of his tints the light round it, never the note.
  function noteTex(fill, ink) {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d"); x.translate(64, 64); x.lineJoin = x.lineCap = "round";
    const shape = () => { x.beginPath(); x.ellipse(-13, 33, 22, 15.5, -0.45, 0, TAU); x.moveTo(3, 30); x.lineTo(3, -48); x.lineTo(11, -48); x.bezierCurveTo(16, -28, 42, -26, 34, 6); x.bezierCurveTo(31, -12, 20, -18, 11, -20); x.lineTo(11, 30); x.closePath(); };
    x.fillStyle = x.strokeStyle = ink; x.lineWidth = 7; shape(); x.stroke(); x.fill();
    x.fillStyle = fill; shape(); x.fill();
    x.fillStyle = "rgba(255,255,255,.85)"; x.beginPath(); x.ellipse(-20, 27, 8, 4.5, -0.45, 0, TAU); x.fill();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  const NOTE = { hymn: noteTex("#fff2b8", "#b07a1e"), balm: noteTex("#f0fff6", "#2a9a5a") }, HALO = { hymn: "#ffe7a0", balm: "#9cf7c0", red: "#ffc8b8", blue: "#c4e2ff", purple: "#e8d0ff" };
  const songRing = new T.RingGeometry(0.86, 1, 40);
  const songs = Array.from({ length: 12 }, () => {
    const g = new T.Group(), add = { transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false };      // (bright however far the eye is: a phone's is farther)
    const glow = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: HALO.hymn, ...add })), note = new T.Sprite(new T.SpriteMaterial({ map: NOTE.hymn, transparent: true, depthWrite: false, fog: false }));
    const rings = [0, 1].map(() => new T.Mesh(songRing, new T.MeshBasicMaterial({ color: HALO.hymn, side: T.DoubleSide, ...add })));
    g.add(glow, ...rings, note); g.userData = { glow, note, rings, look: "hymn" }; g.visible = false; scene.add(g); return g;
  });
  function sing(f, B, x, y, z, o, light) {
    const look = B.spell === "balm" ? "balm" : "hymn", tint = HALO[look === "hymn" && B.fire ? B.fire : look] || HALO.hymn, bob = Math.sin(f.t * 9 + B.id * 1.7);
    if (o) {
      const u = o.userData;
      o.visible = true; o.position.set(x, y + bob * 0.05, z);
      if (u.look !== look) { u.look = look; u.note.material.map = NOTE[look]; u.note.material.needsUpdate = true; }
      u.note.material.rotation = bob * 0.22; u.note.scale.setScalar(0.62 + Math.sin(f.t * 14 + B.id) * 0.03);
      u.glow.material.color.set(tint); u.glow.scale.setScalar(1.4 + Math.sin(f.t * 11 + B.id) * 0.12);
      u.rings.forEach((r, k) => { const p = (f.t * 2.2 + k * 0.5 + B.id * 0.13) % 1; r.quaternion.copy(cam.quaternion); r.scale.setScalar(0.14 + p * 0.46); r.material.opacity = 0.8 * (1 - p); r.material.color.set(tint); });
    }
    if (light) { light.color.set(look === "balm" ? "#c8ffe0" : "#fff3c0"); light.position.set(x, y + 0.1, z + 0.7); light.intensity = 4.5 * clamp((B.p || 0) * 3); }
    if (f.dt > 0 && Math.random() < 0.6) dust(x + (Math.random() - 0.5) * 0.2, y + (Math.random() - 0.5) * 0.2, z, { vx: (Math.random() - 0.5) * 0.3, vy: 0.3 + Math.random() * 0.4, s: 0.1 + Math.random() * 0.1, col: Math.random() < 0.3 ? "#ffffff" : look === "balm" ? "#b8ffd8" : "#ffe08a", life: 0.5 + Math.random() * 0.4, drag: 0.8 });
  }
  // rings of light where one lands
  const rings = Array.from({ length: 8 }, () => { const m = new T.Mesh(new T.RingGeometry(0.82, 1, 40), new T.MeshBasicMaterial({ color: "#ffd27a", transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.visible = false; m.userData.t = 9; scene.add(m); return m; });
  let ringN = 0;

  /* ------------------------------------------------------------------ camera -- */
  const tmp = new T.Vector3();
  // the eye looks straight ahead from above, with the picture shifted down (as a
  // view camera does): walls stay upright, and the wizard's lane lands where the
  // other two looks have it
  let camErrLogged = false;
  function aimCamera(f) {
    if (!view || !(view.S > 0) || !(view.W > 0) || !(view.H > 0)) return;
    const px = view.S * 100 * D, yh = view.lane(0.5) * view.S - (px * EYE) / D, n = cam.near;
    const camX = Number.isFinite(f.cam) ? f.cam : 0;
    const vw = Number.isFinite(view.w) ? view.w : 1440;
    cam.position.set((camX + vw / 2) * U - (f.sx || 0) * U * 0.7, EYE + (f.sy || 0) * U * 0.7, D);
    cam.rotation.set(0, 0, 0);
    cam.projectionMatrix.makePerspective((-n * view.W) / 2 / px, (n * view.W) / 2 / px, (n * yh) / px, (-n * (view.H - yh)) / px, n, cam.far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    if (!camErrLogged && (!cam.position.toArray().every(Number.isFinite) || !cam.projectionMatrix.elements.every(Number.isFinite))) {
      camErrLogged = true;
      diag("error", "aimCamera non-finite matrix", { pos: cam.position.toArray(), proj: cam.projectionMatrix.elements, view, camX });
    }
    horizon = yh / view.S;
  }
  let horizon = 240;
  function project(x, z, h, f) {
    tmp.set(wx(x), h * U, wz(z)).project(cam);
    return { x: ((tmp.x + 1) / 2) * view.w, y: ((1 - tmp.y) / 2) * view.h, k: 1 + (z - 0.5) * 0.22 };
  }
  const uA = new T.Vector3(), uB = new T.Vector3();
  function unproject(lx, ly, f, h = 0) {
    aimCamera(f);
    const nx = (lx / view.w) * 2 - 1, ny = 1 - (ly / view.h) * 2;
    uA.set(nx, ny, -1).unproject(cam);
    uB.set(nx, ny, 1).unproject(cam);
    const dy = uB.y - uA.y;
    let zNorm = -0.35;
    if (dy < -1e-5) {
      const t = (h * U - uA.y) / dy;
      const gx = uA.x + (uB.x - uA.x) * t, gz = uA.z + (uB.z - uA.z) * t;
      zNorm = 0.5 + gz / LANES;
      if (t > 0 && zNorm >= -0.35 && zNorm <= 1.05) {
        return { x: clamp(gx / U, f.cam - 120, f.cam + view.w + 120), z: zNorm, h };
      }
    }
    const dz = uB.z - uA.z;
    const zPlane = dy >= -1e-5 || zNorm < -0.35 ? -0.35 : 1.05;
    const wzPlane = (zPlane - 0.5) * LANES;
    const tw = Math.abs(dz) > 1e-5 ? (wzPlane - uA.z) / dz : 0.5;
    const px = uA.x + (uB.x - uA.x) * tw, py = uA.y + (uB.y - uA.y) * tw;
    return { x: clamp(px / U, f.cam - 120, f.cam + view.w + 120), z: zPlane, h: Math.max(0, py / U) };
  }

  function resize(v) {
    if (!v || !(v.W > 0) || !(v.H > 0) || !(v.S > 0)) return;
    view = v;
    R.setPixelRatio(v.dpr);
    R.setSize(v.W, v.H, false);
    pm.uniforms.k.value = v.S * 100 * D * v.dpr;
    weather.resize(v.S * 100 * D * v.dpr);
  }
  let diagFrames = 0;
  const seen3 = new T.Frustum(), seenM = new T.Matrix4(), seenB = new T.Box3();
  function draw(c, f) {
    if (!f || !f.view || !(f.view.W > 0) || !(f.view.H > 0) || !(f.view.S > 0)) return;
    view = f.view;
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.restore();
    const wantPlace = resolvePlace(f.place);
    if (place !== wantPlace || !made || sky !== (f.weather || null)) { place = wantPlace; sky = f.weather || null; use(place); }
    aimCamera(f);
    const cx = cam.position.x, t = f.t, L = LEN;
    seen3.setFromProjectionMatrix(seenM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    made.tiles.forEach((tile, i) => { tile.position.x = (Math.floor(cx / L) + i - 1) * L; tile.visible = seen3.intersectsBox(seenB.copy(made.tileBox).translate(tile.position).applyMatrix4(made.g.matrixWorld)); });
    made.ground.position.x = Math.round(cx / 4) * 4; made.tex.offset.x = 0; if (made.ground.userData.back) made.ground.userData.back.position.x = cx;
    if (made.live) guard("live:" + place, () => made.live(f, cx, LEN));
    moon.visible = !made.inside;
    moonL.position.set(cx - 5, 11, 9); moonL.target.position.set(cx + 1, 0, -0.5); moonL.target.updateMatrixWorld();
    moon.position.set(cx + (place === "vineyard" ? 6.4 : 6.2), EYE + (place === "vineyard" ? 3.3 : 2.5), -44); moon.rotation.y = -0.12 + Math.sin(t * 0.3) * 0.16; moon.rotation.z = Math.sin(t * 0.5) * 0.05;
    const lh = place === "vineyard" ? 1.55 : 2.2, near = lampsBetween(place, cx / U - 1600, cx / U + 1600).filter((l) => weather.lit(l.x, f.game)).sort((a, b) => Math.abs(a.x * U - cx) - Math.abs(b.x * U - cx));
    const lant = weather.dark ? [] : lanternsOf(place, cx);
    halos.forEach((s, i) => {
      const l = near[i], q = l ? null : lant[i - near.length];
      s.visible = !!(l || q);
      if (l) { s.position.set(l.x * U, lh, -3.4); s.scale.setScalar(2.4 * (0.9 + flick(t, l.i) * 0.1)); }
      else if (q) { s.position.set(q.x, q.y + 0.42, LEDGE_Z - 0.1); s.scale.setScalar(1.25 * (0.88 + flick(t, q.seed) * 0.12)); }
    });
    lampL.forEach((l, i) => { const n = near[i]; if (!n) { l.intensity = 0; return; } l.position.set(n.x * U, lh - 0.1, -2.9); l.intensity = (place === "vineyard" ? 12 : 18) * (0.94 + flick(t, i * 5) * 0.06); });
    // everybody
    const seen = new Set(["wizard"]);
    for (const a of f.stage.actors.values()) { if (a.dead >= 0 && !(a.K.grand && toys.has(a.id) && (a.dead < 3.1 || !breakUp(a)))) continue; if (a.x < f.cam - 260 || a.x > f.cam + view.w + 320) { continue; } seen.add(a.id); guard("actor:" + a.kind, () => { poseEnemy(a, f); toys.get(a.id).root.visible = true; }); }
    for (const id of [...toys.keys()]) if (!seen.has(id)) drop(id);
    guard("wizard", () => {
      poseWizard(f.wiz, f);
      ring.visible = !f.title; ring.position.x = wx(f.wiz.x); ring.position.z = wz(f.wiz.z); ring.scale.set(f.range * U * 2, 6.8, 1); ring.material.uniforms.t.value = t;
      const w = f.wiz; starGlow.position.copy(starAt); starGlow.scale.setScalar(w.fall > 0.5 ? 0.01 : 0.8 + w.cast * 0.9 + w.lights * 0.1);
      gather.forEach((s, i) => { s.visible = i < w.lights; if (!s.visible) return; const a = t * 3 + (i / w.lights) * TAU; s.position.set(starAt.x + Math.cos(a) * 0.26, starAt.y + Math.sin(a) * 0.23, starAt.z + Math.sin(a) * 0.23 + 0.1); s.scale.setScalar(0.42); });
    });
    guard("bolts", () => bolts(f));
    guard("loot", () => loot(f));
    guard("magic", () => magic.draw(f));
    guard("musicbox", () => musicBox.draw(f));
    guard("cuckoo", () => cuckooThings.draw(f));
    guard("marsh", () => marshThings.draw(f));
    guard("bossThings", () => things.draw(f));
    guard("danubeThings", () => danubeThings.draw(f));
    guard("ghosts", () => ghosts.draw(f));
    guard("weather", () => weather.draw(f, cx));
    guard("pieces", () => {
      stepPieces(f.dt);
      rings.forEach((m) => { m.userData.t += f.dt; const k = m.userData.t / 0.32; m.visible = k < 1; if (m.visible) { m.scale.setScalar(0.2 + outQ(k) * m.userData.s); m.material.opacity = 1 - k; m.quaternion.copy(cam.quaternion); } });
      stepDust(f.dt);
    });
    if (place === "vineyard" && f.dt > 0 && Math.random() < 0.12) dust(cx + (Math.random() - 0.5) * 14, 0.4 + Math.random() * 1.6, -3 + Math.random() * 4, { vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.4) * 0.2, s: 0.16, col: "#c8f078", life: 2.2, drag: 0.1 });
    if (!contextLost && !R.getContext()?.isContextLost?.()) {
      R.render(scene, cam);
      if (DIAG && diagFrames < 5) {                         // gl.getError() waits on the card: only when asked for
        diagFrames++;
        const glCtx = R.getContext();
        diag("info", `render frame #${diagFrames}`, {
          place,
          worldChildren: made?.g?.children?.length || 0,
          toysCount: toys.size,
          glSize: [gl.width, gl.height],
          camPos: cam.position.toArray().map((n) => +n.toFixed(2)),
          glErr: glCtx?.getError?.() ?? null,
        });
      }
    }
    guard("overlay", () => overlay(c, f));
  }
  const outQ = (k) => 1 - (1 - k) * (1 - k);
  function lanternsOf(p, cx) { const P = LEN, out = []; for (const o of propsOf(p)) if (o.type === "lantern") for (let k = Math.floor((cx - 9) / P); k <= Math.floor((cx + 9) / P); k++) { const x = o.x * U + k * P; if (Math.abs(x - cx) < 9) out.push({ x, y: o.y * U, seed: o.seed }); } return out; }
  function bolts(f) {
    let i = 0, n = 0;
    for (const m of marbles) m.visible = false;
    for (const o of songs) o.visible = false;
    for (const l of fireL) l.intensity = 0;
    for (const B of f.stage.bolts.values()) {
      const x = wx(B.at.x), y = B.at.h * U, z = wz(B.at.z) + (1 - (B.p || 0)) * 0.3, m = marbles[i];
      if (B.spell === "hymn" || B.spell === "balm") { sing(f, B, x, y, z, songs[n++], fireL[i++]); continue; }      // the priest's
      const look = B.by === "bird" || B.by === "dart" || B.by === "mage" || B.by === "mozart" || B.by === "liszt" ? B.by : B.fire || B.spell || "fire", ice = B.by === "dart" || (B.spell === "frost" && B.by !== "bird" && B.by !== "mozart"), L = LOOK[look] || LOOK.fire;
      if (m) { m.visible = true; m.position.set(x, y, z); if (ice) m.rotation.set(f.t * 5, 0, Math.atan2((B.h1 - B.h0) * U, wx(B.x1) - wx(B.x0))); else m.rotation.set(f.t * 9, f.t * 7, 0); const s = (B.by === "bird" || B.by === "liszt" ? 0.5 : B.by === "dart" ? 0.62 : B.spell === "lightning" ? 0.6 : 0.82) + Math.sin(f.t * 30 + B.id) * 0.1; m.scale.setScalar(s); if (m.userData.look !== look + ice) { m.userData.look = look + ice; const M3 = MATS[look] || MATS.fire; m.children.slice(0, 3).forEach((o, k) => { o.material = M3[k]; o.geometry = ice ? shardG : marbleG; }); m.userData.s.material.color.set(L[3]); } }
      const little = B.by === "dart" ? 0 : B.by === "bird" || B.by === "liszt" ? 1 : 3;
      if (m) m.userData.s.visible = little > 0;
      if (fireL[i]) fireL[i].color.set(L[3]);
      if (fireL[i]) { fireL[i].position.set(x, y + 0.1, z + 0.7); fireL[i].intensity = (little ? 7 : 0) * clamp((B.p || 0) * 3); }
      if (f.dt > 0) for (let k = 0; k < little; k++) dust(x + (Math.random() - 0.5) * 0.14, y + (Math.random() - 0.5) * 0.14, z, { vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.2) * 0.9, s: 0.34 + Math.random() * 0.3, col: Math.random() < 0.5 ? L[1] : L[0] === "#fff0c0" ? "#ffc24a" : L[3], life: (ice ? 0.4 : 0.26) + Math.random() * 0.22 });
      i++;
    }
  }
  /* ---------------------------------------------------------- coins and spells -- */
  // 7 visual loot tiers ordered by gold value: coin, stack_sm, stack_lg, bag, gem, diamond, mini_chest
  const makeCoinPart = (q, y, ox = 0, oz = 0, tilt = 0) => {
    q.cyl("#e8a92c", [ox, y - 0.025, oz], [ox, y + 0.025, oz], 0.14, 0.14, { seg: 18 });
    q.ring("#ffd86a", ox, y + 0.026, oz, 0.115, 0.018, { r: [PI / 2 + tilt, 0, 0] });
  };
  const lootGeo = {
    coin: mould("loot-coin", { c: { make(q) { q.cyl("#e8a92c", [0, 0, -0.03], [0, 0, 0.03], 0.15, 0.15, { seg: 22 }); for (const d of [-1, 1]) { q.ring("#ffd86a", 0, 0, 0.03 * d, 0.125, 0.022); q.ball("#b9791a", -0.02, -0.04, 0.034 * d, [0.045, 0.036, 0.012]); q.box("#b9791a", 0.02, 0.02, 0.034 * d, 0.016, 0.12, 0.014); } } } }).c.geo,
    stack_sm: mould("loot-stack-sm", { c: { make(q) { makeCoinPart(q, -0.06, 0, 0); makeCoinPart(q, 0, 0.02, -0.01); makeCoinPart(q, 0.06, -0.01, 0.01); } } }).c.geo,
    stack_lg: mould("loot-stack-lg", { c: { make(q) { for (let i = 0; i < 6; i++) makeCoinPart(q, -0.1 + i * 0.055, (i % 2 ? 0.02 : -0.015), (i % 3 ? 0.01 : -0.015)); makeCoinPart(q, 0.24, 0.04, 0.04, 0.25); } } }).c.geo,
    bag: mould("loot-bag", { c: { make(q) { q.lathe("#c89248", [[0.001, -0.14], [0.16, -0.13], [0.21, -0.02], [0.15, 0.11], [0.08, 0.16], [0.15, 0.24], [0.001, 0.23]], { seg: 18 }); q.ring("#f2bd3f", 0, 0.15, 0, 0.09, 0.024, { r: [PI / 2, 0, 0] }); q.cyl("#ffd86a", [0, 0, 0.19], [0, 0, 0.23], 0.075, 0.075, { seg: 14 }); } } }).c.geo,
    gem: mould("loot-gem", { c: { make(q) { q.cone("#3be888", [0, 0, 0], [0, 0.22, 0], 0.16, { seg: 6 }); q.cone("#1c9a58", [0, 0, 0], [0, -0.18, 0], 0.16, { seg: 6 }); q.ring("#f2bd3f", 0, 0, 0, 0.165, 0.022, { r: [PI / 2, 0, 0] }); } } }).c.geo,
    diamond: mould("loot-diamond", { c: { make(q) { q.cone("#c8fcff", [0, 0.05, 0], [0, 0.26, 0], 0.17, { seg: 8 }); q.cone("#6ee8ff", [0, 0.05, 0], [0, -0.22, 0], 0.17, { seg: 8 }); q.cyl("#ffffff", [0, 0.03, 0], [0, 0.08, 0], 0.18, 0.18, { seg: 8 }); } } }).c.geo,
    mini_chest: mould("loot-mini-chest", { c: { make(q) { q.box("#6e3a20", 0, -0.04, 0, 0.34, 0.18, 0.24); q.box("#f2bd3f", 0, -0.04, 0, 0.36, 0.04, 0.26); q.box("#ffd86a", 0, 0.06, 0, 0.3, 0.06, 0.2); q.box("#8a4b2a", 0, 0.13, -0.03, 0.34, 0.11, 0.24, { r: [-0.22, 0, 0] }); q.box("#f2bd3f", 0, 0.14, 0.09, 0.08, 0.08, 0.05); } } }).c.geo,
  };
  const lootTint = { coin: "#ffcf5e", stack_sm: "#ffcf5e", stack_lg: "#ffe07a", bag: "#ffbe5a", gem: "#46e08a", diamond: "#8ff6ff", mini_chest: "#ffe07a" };
  const coinM = toon({ emissive: "#5a3600" }), coinInk = outline("#2a1404", 0.016, 0.02), coins = [];
  const coinOf = (i, kind = "coin") => {
    const k = lootGeo[kind] ? kind : "coin";
    while (coins.length <= i) {
      const g = new T.Group(), m = new T.Mesh(lootGeo.coin, coinM), ink = new T.Mesh(lootGeo.coin, coinInk);
      m.castShadow = true;
      const h = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: "#ffcf5e", transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
      h.scale.set(0.85, 0.85, 1);
      g.add(m, ink, h);
      g.userData = { m, ink, h, kind: "coin" };
      g.visible = false; scene.add(g); coins.push(g);
    }
    const o = coins[i];
    if (o.userData.kind !== k) {
      o.userData.kind = k;
      o.userData.m.geometry = lootGeo[k];
      o.userData.ink.geometry = lootGeo[k];
      o.userData.h.material.color.set(lootTint[k] || "#ffcf5e");
    }
    return o;
  };
  // a spell: a violet marble with a ring round it; before it, the line it will fly along
  const spells = Array.from({ length: 6 }, () => { const g = new T.Group(), m = new T.Mesh(marbleG, new T.MeshBasicMaterial({ color: "#f3e2ff" })); g.add(m, new T.Mesh(marbleG, outline("#a05cff", 0.1)), new T.Mesh(marbleG, outline("#3a1466", 0.16))); const r = new T.Mesh(new T.TorusGeometry(0.36, 0.03, 8, 26), new T.MeshBasicMaterial({ color: "#d9b3ff" })); g.add(r); g.userData.r = r; const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: "#a05cff", transparent: true, blending: T.AdditiveBlending, depthWrite: false })); s.scale.set(2, 2, 1); g.add(s); g.visible = false; scene.add(g); return g; });
  const lines = Array.from({ length: 10 }, () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { a: { value: 0 }, t: { value: 0 }, d: { value: 1 }, c: { value: new T.Color("#b859ff") } }, vertexShader: "varying vec2 p; void main(){ p = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 p; uniform float a; uniform float t; uniform float d; uniform vec3 c; void main(){ float e = smoothstep(0.0, 0.14, p.y) * (1.0 - smoothstep(0.86, 1.0, p.y)); float edge = max(smoothstep(0.24, 0.1, p.y), smoothstep(0.76, 0.9, p.y)); float run = step(0.5, fract(p.x * 14.0 + t * d)); gl_FragColor = vec4(c * a * e * (0.16 + edge * 0.55 + run * 0.16), 1.0);\n#include <colorspace_fragment>\n}" })); m.rotation.x = -PI / 2; m.position.y = 0.02; m.visible = false; m.renderOrder = 1; scene.add(m); return m; });
  function loot(f) {
    const g = f.game;
    let n = 0;
    if (g) for (const k of g.coins) {
      const o = coinOf(n++, k.kind), j = k.jump >= 0 ? clamp(k.jump / cfg.coins.jump) : -1;
      o.visible = true;
      let x = wx(k.x), y = k.y * U + 0.18, z = wz(k.z) + (k.floor > 0 ? zo({ y: k.floor, z: k.z }) : 0);
      if (j >= 0) { const e = j * j; x = lerp(x, wx(f.wiz.x), e); z = lerp(z, wz(f.wiz.z) + 0.2, e); y = lerp(y, 0.9, e) + Math.sin(j * PI) * 0.7; }
      o.position.set(x, y + (k.still && j < 0 ? 0.05 + Math.sin(f.t * 3 + k.id) * 0.04 : 0), z);
      o.rotation.y = f.t * (j >= 0 ? 16 : 2.6) + k.id;
      const tierScale = k.kind === "mini_chest" ? 1.24 : k.kind === "diamond" || k.kind === "gem" ? 1.16 : k.kind === "bag" || k.kind === "stack_lg" ? 1.1 : 1;
      o.scale.setScalar((j >= 0 ? 1 - j * 0.35 : k.golden ? 1.14 : 1) * tierScale);
      if (k.golden && f.dt > 0 && Math.random() < 0.05) dust(x, y, z, { vy: 0.5, s: 0.16, col: "#fff0b0", life: 0.5 });
    }
    for (let i = n; i < coins.length; i++) coins[i].visible = false;
    let m = 0, l = 0;
    for (const q of spells) q.visible = false;
    for (const q of lines) q.visible = false;
    if (!g) return;
    const line = (x0, x1, z, depth, a, dir, col = "#b859ff", z1 = z) => { const q = lines[l++]; if (!q) return; q.visible = true; q.position.x = wx((x0 + x1) / 2); q.position.z = wz((z + z1) / 2); const dx = (x1 - x0) * U, dz = (z1 - z) * LANES; q.rotation.z = z1 === z ? 0 : -Math.atan(dz / (dx || 1e-3)); q.scale.set(Math.hypot(dx, dz), depth * 2 * LANES, 1); q.material.uniforms.a.value = a; q.material.uniforms.t.value = f.t * 2.4; q.material.uniforms.d.value = dir; q.material.uniforms.c.value.set(col); };
    for (const k of g.spells) {
      const x = wx(k.x), z = wz(k.z);
      if (k.fly) continue;                                   // a lob, a tray, a hedge: toys-bosses-things.js
      if (k.K.stroke) { const far = 260, t = far / k.K.speed; line(k.x, k.x + k.dir * far, k.z, k.K.depth * 0.8, 0.8, -k.dir, "#ffb04a", k.z + k.vz * t); }
      else if (k.met == null && !k.loop) line(k.x, k.x + k.dir * Math.max(60, Math.min(520, k.K.life - k.went)), k.sway ? k.z0 : k.z, k.K.depth + (k.sway || 0) * 0.6, 0.75, -k.dir, k.crow ? "#8f9bff" : k.straw ? "#ffd24a" : k.bell ? "#ff9a2e" : k.K.dart ? "#5a9aff" : "#b859ff");
      if (k.bell || k.K.dart || k.straw || k.K.stroke || k.look) continue;
      const o = spells[m++];
      if (!o) continue;
      o.visible = true; o.position.set(x, 0.62 + Math.sin(f.t * 5 + k.id) * 0.06, z); o.userData.r.rotation.set(f.t * 3, f.t * 4, 0); o.scale.setScalar(1 + Math.sin(f.t * 14) * 0.06);
      if (f.dt > 0) for (let i = 0; i < 2; i++) dust(x + (Math.random() - 0.5) * 0.2, 0.62 + (Math.random() - 0.5) * 0.3, z, { vx: -k.dir * 0.6, vy: (Math.random() - 0.3) * 0.5, s: 0.34, col: Math.random() < 0.5 ? "#8a3cff" : "#d9a6ff", life: 0.5 });
    }
    for (const e of g.enemies) {
      if (e.hp <= 0) continue;
      const C = e.K.charge, B = e.boss;
      if (C && (e.cast >= 0 || e.mode === "charge")) line(e.x, e.mode === "charge" ? e.stop : e.x + e.run * (C.from + C.past) * Math.min(1, (1 - e.cast / C.windup) * 1.4), e.z, C.depth, e.mode === "charge" ? 0.8 : 0.35 + (1 - e.cast / C.windup) * 0.65, -e.run, "#ff4a3a");
      if (B && B.pull >= 0) { const P = e.kind === "king" ? cfg.boss.king.phases[B.phase - 1].whirl : cfg.boss.phases[0].bell, k = 1 - B.pull / B.windup, d = e.x > g.wizard.x ? -1 : 1; for (const z of B.lines) line(e.x + d * 60, e.x + d * 60 + d * P.life * Math.min(1, k * 1.3), z, P.depth, 0.25 + k * 0.75, -d, e.kind === "king" ? "#ffd24a" : "#ff9a2e"); }
      if (e.K.fly && (e.wind >= 0 || e.mode === "dive")) { const w = e.mode === "dive" ? { x: e.dx1, z: e.dz1 } : g.wizard; line(w.x - 46, w.x + 46, w.z, e.K.fly.depth * 0.8, e.mode === "dive" ? 0.9 : 0.5, 1, "#ff6a5a"); }
    }
    for (const e of g.enemies) if (e.hp > 0 && e.cast >= 0 && e.K.throw) { const T0 = e.K.throw, k = 1 - e.cast / T0.windup, dir = e.x > g.wizard.x ? -1 : 1; if (T0.stroke) { const u = Math.min(1, k * 1.3) * 1.3; line(e.x, e.x + (e.aimX - e.x) * u, e.z, T0.depth * 0.8, 0.25 + k * 0.75, -dir, "#ffb04a", e.z + (e.aimZ - e.z) * u); continue; } line(e.x, e.x + dir * T0.from * Math.min(1, k * 1.3), e.z, T0.depth, 0.25 + k * 0.75, -dir, T0.dart ? "#5a9aff" : undefined); }
  }
  function burst(x, y, z, n, cols, sp, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, b = Math.random() * PI - PI / 3, v = sp * (0.3 + Math.random() * 0.8); dust(x, y, z, { vx: Math.cos(a) * Math.cos(b) * v, vy: Math.sin(b) * v + sp * 0.3, vz: Math.sin(a) * Math.cos(b) * v * 0.6, g: 5, s: 0.2 + Math.random() * 0.26, col: cols[i % cols.length], life: 0.4 + Math.random() * 0.45, ...o }); } }
  function flash(x, y, z, s, col) { const m = rings[ringN++ % rings.length]; m.position.set(x, y, z + 0.3); m.userData.t = 0; m.userData.s = s; m.material.color.set(col); }
  // a beaten toy: its pieces fly, bounce and roll away
  function breakUp(a) {
    const t = toys.get(a.id);
    if (!t) return true;
    t.root.updateMatrixWorld(true);
    t.body.emissive.setScalar(0.15);
    for (const [name, j] of Object.entries(t.J)) {
      if (!j.visible || (!j.children.length)) continue;
      scene.attach(j);
      const p = j.position;
      pieces.push({ j, t: 0, life: 1.5 + Math.random() * 0.5, vx: a.deadDir * (1.1 + Math.random() * 1.6) + (Math.random() - 0.5) * 2, vy: 2.2 + Math.random() * 2.4 + (p.y > 1 ? 0.6 : 0), vz: (Math.random() - 0.5) * 2 + (a.up ? 1.6 : 0), rx: (Math.random() - 0.5) * 12, rz: (Math.random() - 0.5) * 14, s: j.scale.x, mats: t });
    }
    scene.remove(t.root);
    toys.delete(a.id);
    while (pieces.length > 70) { const o = pieces.shift(); scene.remove(o.j); }
    if (a.K.grand) magic.finale(wx(a.x), wz(a.z));
    return true;
  }
  function stepPieces(dt) {
    for (let i = pieces.length - 1; i >= 0; i--) {
      const o = pieces[i], p = o.j.position;
      o.t += dt;
      if (o.t >= o.life) { scene.remove(o.j); pieces.splice(i, 1); if (!pieces.some((q) => q.mats === o.mats)) o.mats.dispose(); continue; }
      o.vy -= 11 * dt; p.x += o.vx * dt; p.y += o.vy * dt; p.z += o.vz * dt;
      o.j.rotation.x += o.rx * dt; o.j.rotation.z += o.rz * dt;
      if (p.y < 0.11) { p.y = 0.11; o.vy = Math.abs(o.vy) > 0.8 ? -o.vy * 0.42 : 0; o.vx *= 0.7; o.vz *= 0.7; o.rx *= 0.6; o.rz *= 0.6; }
      const k = clamp((o.life - o.t) / 0.35); o.j.scale.setScalar(Math.max(0.001, o.s * k));
    }
  }

  /* ---------------------------------------------------- what lies on the glass -- */
  function overlay(c, f) {
    const g = c.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, "rgba(4,4,20,.6)"); g.addColorStop(1, "rgba(4,4,20,0)"); c.fillStyle = g; c.fillRect(0, 0, view.w, 150);
    const b = c.createLinearGradient(0, view.base - 90, 0, view.base); b.addColorStop(0, "rgba(4,4,20,0)"); b.addColorStop(1, "rgba(4,4,20,.5)"); c.fillStyle = b; c.fillRect(0, view.base - 90, view.w, view.h - view.base + 90);
    const v = c.createRadialGradient(view.w / 2, view.h * 0.5, view.h * 0.55, view.w / 2, view.h * 0.5, view.w * 0.72); v.addColorStop(0, "rgba(4,3,18,0)"); v.addColorStop(1, "rgba(4,3,18,.5)"); c.fillStyle = v; c.fillRect(0, 0, view.w, view.h);
    if (f.wiz.slash < 0.24) { const w = f.wiz, p = project(w.x + w.face * 24, w.z, 56, f), k = w.slash / 0.24; c.save(); c.translate(p.x, p.y); c.scale(w.face * 0.7, 0.7); c.globalCompositeOperation = "lighter"; c.globalAlpha = 1 - k; c.strokeStyle = "#e8f4ff"; c.lineCap = "round"; for (let i = 0; i < 3; i++) { c.lineWidth = 10 - i * 3; c.beginPath(); c.arc(0, 0, 72 - i * 10, -1.5 + k * 1.2, -0.7 + k * 2.2); c.stroke(); } c.restore(); }
    for (const a of f.stage.actors.values()) if (a.wind > 0.15 && a.dead < 0) { const h = project(a.x, a.z, a.y + a.tall * 0.86, f); c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.6 * a.wind; c.drawImage(RED, h.x - 34, h.y - 34, 68, 68); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    magic.overlay(c, f);
    if (f.stage.hurtFlash > 0) { const r = c.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.35, view.w / 2, view.h / 2, view.w * 0.62); r.addColorStop(0, "rgba(255,50,60,0)"); r.addColorStop(1, `rgba(255,50,60,${0.36 * f.stage.hurtFlash})`); c.fillStyle = r; c.fillRect(0, 0, view.w, view.h); }
  }
  const magic = createMagic({ scene, cfg, dust, burst: (...a) => burst(...a), flash: (...a) => flash(...a), wx, wz, dotTex, glowM, marbleG, project, view: () => view, RIM, PLANS, LANES, cam, fireL, GOLDG: () => GOLD });
  const things = createBossThings({ scene, cfg, dust, burst: (...a) => burst(...a), flash: (...a) => flash(...a), wave: (...a) => magic.wave(...a), wx, wz, dotTex, glowM, LANES, FIG });
  const ghosts = createGhosts({ scene, cam, mould, assemble, PLANS, glowM, dust, dotTex, view: () => view, EYE, D, FIG, wx, wz, U, LANES, burst: (...a) => burst(...a), flash: (...a) => flash(...a) });
  const musicBox = createMusicBox({ scene, dust, wx, wz, LANES });
  const cuckooThings = createCuckoo({ scene, dust, wx, wz, LANES });
  const marshThings = createMarshBosses({ scene, dust, wx, wz, LANES });
  const danubeThings = createDanubeThings({ scene, dust, burst: (...a) => burst(...a), flash: (...a) => flash(...a), wave: (...a) => magic.wave(...a), wx, wz, dotTex, glowM, LANES });
  const weather = createWeather({ scene, hemi, moonL, mat, glowM, dust, dotTex, staffL, LEN, LEDGE_Z });
  const shop = createShop({ R, glowM, dotTex, view: () => view });
  const gallery = createGallery({ R, glowM, dotTex, view: () => view });
  const RED = glowSprite("255,70,60"), GOLD = glowSprite("255,200,90");

  function event(ev, f, a) {
    if (!f || !view) return;
    magic.event(ev, f);
    ghosts.event(ev, f);
    things.event(ev, f);
    danubeThings.event(ev, f);
    if (ev.type === "allydown") { const al = f.stage.actors.get(ev.ally); if (al) breakUp(al); }
    if (ev.type === "converted") { const al = f.stage.actors.get(ev.ally); if (al) { const x = wx(al.x), y = (al.y + al.tall * 0.5) * U, z = wz(al.z) + 0.2; flash(x, y, z, 2.4, "#fff3c0"); flash(x, y, z, 1.5, TEAM.rim); burst(x, y, z, 44, ["#ffffff", "#fff3c0", TEAM.rim, "#8ff0b8"], 4.2, { g: -1.4, s: 0.34 }); } }      // gold as it turns, green as it joins
    if (ev.type === "unconvertible" && a) burst(wx(a.x), (a.y + a.tall * 0.6) * U, wz(a.z) + 0.3, 14, ["#c8c8d8", "#8a8aa0"], 1.6, { g: 1 });
    if (ev.type === "call") { const al = f.stage.actors.get(ev.ally); if (al) { const x = wx(al.x), y = (al.y + al.tall * 0.5) * U, z = wz(al.z) + 0.2; flash(x, y, z, 1.3, "#8ff0b8"); burst(x, y, z, 16, ["#ffffff", "#8ff0b8", TEAM.rim], 2.6, { g: -1 }); } }
    if (ev.type === "hit" && a && ev.spell === "hymn") { const x = wx(a.x), y = (a.y + a.tall * 0.55) * U, z = wz(a.z) + 0.3; flash(x, y, z, 0.8, HALO[ev.fire] || HALO.hymn); burst(x, y, z, 10, ["#ffffff", "#fff3c0", "#ffe9a8"], 1.6, { g: -1.2, s: 0.24, life: 0.8 }); }      // a note lands: light, no fire
    if (ev.type === "hit" && a && ev.spell !== "hymn") { const x = wx(a.x) - a.face * -0.1, y = (a.y + a.tall * 0.55) * U, z = wz(a.z) + 0.3; const L = LOOK[ev.by === "bird" || ev.by === "dart" || ev.by === "mage" ? ev.by : ev.fire || ev.spell] || LOOK.fire; burst(x, y, z, ev.by === "fire" ? 15 : 6, [L[0], L[1], L[3]], ev.spell === "frost" ? 2.8 : 3.4); flash(x, y, z, ev.by === "fire" ? 0.95 : 0.5, L[3]); fireL[0].position.set(x, y, z + 0.6); }
    if (ev.type === "kill" && a) { const x = wx(a.x), y = (a.y + a.tall * 0.5) * U, z = wz(a.z), big = a.tall > 100; if (a.K.grand) { flash(x, y, z, 4, "#ffd86a"); flash(x, y, z, 2.6, "#ffffff"); burst(x, y, z, 70, ["#ffd86a", "#f4ead0", "#ffffff"], 6, { s: 0.4 }); return; } breakUp(a); burst(x, y, z, big ? 54 : 38, [KIND[a.kind].col, "#ffffff", "#ffd27a"], big ? 5 : 4, { s: 0.36 }); flash(x, y, z, big ? 2 : 1.5, KIND[a.kind].col); flash(x, y, z, big ? 1.2 : 0.9, "#ffffff"); }
    if (ev.type === "slash" && a) burst(wx(a.x), (a.y + a.tall * 0.5) * U, wz(a.z) + 0.2, 7, ["#dff3ff", "#9fd0ff"], 2.2);
    if (ev.type === "hurt") burst(wx(f.wiz.x + f.wiz.face * 30), 0.55, wz(f.wiz.z) + 0.3, 10, ["#36d0e0", "#bff6ff"], 2.6);
    if (ev.type === "coin") burst(wx(f.wiz.x), 0.9, wz(f.wiz.z) + 0.3, 6, ["#ffd86a", "#fff0b0"], 1.5, { g: 1 });
    if (ev.type === "kill" && ev.golden && a) { const x = wx(a.x), y = (a.y + a.tall * 0.5) * U, z = wz(a.z); burst(x, y, z, 50, ["#ffd86a", "#fff3c0", "#ffb52e"], 5.5, { s: 0.4 }); flash(x, y, z, 2.6, "#ffd86a"); }
    if (ev.type === "spellhit" || ev.type === "spellgone") { const x = wx(ev.x), z = wz(ev.z); burst(x, 0.62, z, ev.type === "spellhit" ? 26 : 10, ["#c69bff", "#8a3cff", "#ffffff"], ev.type === "spellhit" ? 3.6 : 1.6); if (ev.type === "spellhit") flash(x, 0.62, z, 1.4, "#c69bff"); }
    if (ev.type === "throw" && a) flash(wx(a.x) + a.face * 0.4, 1, wz(a.z), 0.9, "#c69bff");
    if (ev.type === "levelup") { const x = wx(f.wiz.x), z = wz(f.wiz.z); flash(x, 0.8, z, 2.2, "#ffd86a"); flash(x, 0.8, z, 1.4, "#c98bff"); burst(x, 1, z, 40, ["#ffd86a", "#c98bff", "#ffffff"], 4, { s: 0.36 }); }
    if (ev.type === "complete" && ev.clean && ev.n > 2) burst(starAt.x, starAt.y, starAt.z, 10, ["#9fe8ff", "#ffe08a"], 1.6, { g: -1 });
    if (ev.type === "lost-attack" && ev.at > 0) burst(starAt.x, starAt.y, starAt.z, 6 + ev.at * 2, ["#6a6a9a", "#9a8ab0"], 1.4, { g: -1.2, s: 0.4 });
    if (ev.type === "fizzle") burst(starAt.x, starAt.y, starAt.z, 8, ["#8a8ac0", "#c8c8ff"], 1, { g: -0.5 });
    if (ev.type === "cleared") for (let i = 0; i < 60; i++) dust(cam.position.x + (Math.random() - 0.5) * 13, 4 + Math.random() * 2, -2 + Math.random() * 3, { vx: (Math.random() - 0.5), vy: -0.4, g: 1.2, s: 0.26, col: ["#ffd86a", "#ff8fb1", "#7be3ff", "#a4dd55"][i % 4], life: 1.8 + Math.random(), drag: 0.6 });
  }

  /* ------------------------------------------------------------------- cards -- */
  // wooden frames with brass corners; the paper inside is lit from behind
  const ink = { note: "#1a1220", line: "#5c4a52", letter: "#6a3a1c", done: "#d63a12", doneGlow: "rgba(255,160,50,.6)", next: "#1a4fa0", nextGlow: "rgba(120,180,255,.42)", flash: "#ff7a20" };
  function thread(c, k) {
    if (k.gone || k.done > 0.8) return;
    if (k.role && k.tip) { const ax = k.x + clamp(k.tip.x - k.x, -k.w / 2 + 20, k.w / 2 - 20); c.strokeStyle = "#04050d"; c.lineWidth = 5; c.beginPath(); c.moveTo(ax, k.y - 3); c.lineTo(k.tip.x, k.tip.y); c.stroke(); c.strokeStyle = "#ffb84d"; c.lineWidth = 2.4; c.stroke(); return; }
    if (k.role) { const ax = k.x + clamp(k.hx - k.x, -k.w / 2 + 20, k.w / 2 - 20); c.strokeStyle = "#04050d"; c.lineWidth = 5; c.beginPath(); c.moveTo(ax, k.y - 3); c.lineTo(k.hx, k.hy); c.stroke(); c.strokeStyle = k.role === "ally" ? "#46e08a" : "#ffb84d"; c.lineWidth = 2.4; c.stroke(); return; }
    if (k.tip) { const bx = k.x + clamp(k.tip.x - k.x, -k.w / 2 + 20, k.w / 2 - 20); for (const d of [-5, 5]) { c.strokeStyle = "#04050d"; c.lineWidth = 4.4; c.beginPath(); c.moveTo(bx + d, k.y - 3); c.lineTo(k.tip.x + d * 0.3, k.tip.y); c.stroke(); c.strokeStyle = "#ff8fc0"; c.lineWidth = 2.2; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]); } return; }
    const ax = k.x + clamp(k.hx - k.x, -k.w / 2 + 20, k.w / 2 - 20);
    for (const d of [-5, 5]) { c.strokeStyle = "#04050d"; c.lineWidth = 4.4; c.beginPath(); c.moveTo(ax + d, k.y - 3); c.lineTo(k.hx + d * 0.3, k.hy); c.stroke(); c.strokeStyle = "#d9a441"; c.lineWidth = 2.2; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]); }
  }
  // (zoomed out, everything on a card is k.k times as big)
  function plate(c, k) { const z = k.k || 1; c.save(); c.scale(z, z); plate_(c, z === 1 ? k : { ...k, w: k.w / z, h: k.h / z, strip: k.strip / z }); c.restore(); }
  function plate_(c, k) {
    const K = KIND[k.kind], x = -k.w / 2, y = -k.h;
    if (k.golden) { const a = c.globalAlpha; c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.5 * a; c.drawImage(GOLD, x - 40, y - 36, k.w + 80, k.h + 72); c.globalAlpha = a; c.globalCompositeOperation = "source-over"; }
    if (k.lit > 0.02) { const a = c.globalAlpha; c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.8 * k.lit * a; c.drawImage(GOLD, x - 50, y - 44, k.w + 100, k.h + 88); c.globalAlpha = a; c.globalCompositeOperation = "source-over"; }
    c.save(); c.shadowColor = "rgba(0,0,8,.8)"; c.shadowBlur = 16; c.shadowOffsetY = 7; c.fillStyle = "#04050d"; c.beginPath(); c.roundRect(x - 2, y - 2, k.w + 4, k.h + 4, 11); c.fill(); c.restore();
    const g = c.createLinearGradient(0, y, 0, 0); const base = k.role === "ally" ? (k.active ? "#7dffb4" : "#1f9a58") : k.role === "bell" ? (k.met ? "#fff0b0" : "#d98a1e") : k.wrong > 0 ? "#d8303a" : k.active ? "#f2b632" : k.golden ? "#e8a92c" : mix(K.col, "#5a2f1c", 0.35); g.addColorStop(0, mix(base, "#ffffff", 0.28)); g.addColorStop(0.5, base); g.addColorStop(1, mix(base, "#1a0c10", 0.42)); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, k.w, k.h, 9); c.fill();
    const e = k.target ? 7 : 5.5; c.fillStyle = "#2a1410"; c.beginPath(); c.roundRect(x + e, y + e, k.w - e * 2, k.h - e * 2, 5); c.fill();
    const p = c.createLinearGradient(0, y, 0, y + k.h); p.addColorStop(0, k.wrong > 0.05 ? mix("#fffaf0", "#ff9d9d", clamp(k.wrong)) : k.active ? "#ffffff" : k.far ? "#ece2cf" : "#fffaf0"); p.addColorStop(1, k.active ? "#fff0cc" : k.far ? "#dccdb0" : "#f7ead0"); c.fillStyle = p; c.beginPath(); c.roundRect(x + e + 1, y + e + 1, k.w - e * 2 - 2, k.h - k.strip - e - 1, 4); c.fill();
    for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const bx = sx * (k.w / 2 - 6), by = sy > 0 ? -6 : y + 6; c.fillStyle = "#04050d"; c.beginPath(); c.arc(bx, by, 5.4, 0, TAU); c.fill(); c.fillStyle = "#e3b04a"; c.beginPath(); c.arc(bx, by, 4, 0, TAU); c.fill(); c.fillStyle = "#fff2c0"; c.beginPath(); c.arc(bx - 1.2, by - 1.4, 1.4, 0, TAU); c.fill(); }
  }
  function chip(c, k, f) { c.font = `700 15px Cinzel, serif`; c.textAlign = "center"; c.textBaseline = "middle"; const y = k.hy - 24 + Math.sin(f.t * 6) * 2; c.fillStyle = "#35121f"; c.strokeStyle = "#f2b632"; c.lineWidth = 3; c.beginPath(); c.roundRect(k.hx - 58, y - 15, 116, 30, 12); c.fill(); c.stroke(); c.fillStyle = "#ffe1a0"; c.fillText("on its way", k.hx, y + 1); }
  function strip(c, k) { const z = k.k || 1; c.save(); c.scale(z, z); strip_(c, z === 1 ? k : { ...k, w: k.w / z, h: k.h / z, strip: k.strip / z }); c.restore(); }
  function strip_(c, k) {
    if (k.role === "bell") return;
    if (k.role === "ally") {
      const y = -k.strip / 2 - 1, x0 = -k.w / 2 + 14, w = k.w - 46, r = 7;
      c.fillStyle = "#ff6b81"; c.beginPath(); c.moveTo(x0 + 7, y + 7); c.bezierCurveTo(x0 - 5, y - 2, x0, y - 9, x0 + 7, y - 3); c.bezierCurveTo(x0 + 14, y - 9, x0 + 19, y - 2, x0 + 7, y + 7); c.fill();
      c.fillStyle = "#06140c"; c.beginPath(); c.roundRect(x0 + 20, y - r, w, r * 2, r); c.fill(); c.fillStyle = "#46e08a"; c.beginPath(); c.roundRect(x0 + 22, y - r + 2, Math.max(r * 1.2, (w - 4) * clamp(k.hp / k.maxHp)), r * 2 - 4, r - 2); c.fill();
      return;
    }
    if (k.boss) { c.font = `700 17px Cinzel, serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ffe9c0"; c.fillText(cfg.enemies[k.kind].name, 0, -k.strip / 2); return; }
    const K = KIND[k.kind], unit = k.unit || 5, n = Math.ceil(k.maxHp / unit - 0.001), y = -k.strip / 2 - 1, x0 = -k.w / 2 + 15;
    c.font = `700 17px Cinzel, serif`; c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#ffe9c0"; c.fillText(Math.ceil(k.hpTo - 0.001), x0, y + 1);
    const tw = k.maxHp > 9 ? 28 : 18, room = k.w - 34 - tw, step = Math.min(19, room / n), r = Math.min(6.6, step * 0.42);
    for (let i = 0; i < n; i++) { const px = x0 + tw + step * (i + 0.5), fill = clamp(k.hp / unit - i); c.fillStyle = "#0a0508"; c.beginPath(); c.arc(px, y, r + 1.4, 0, TAU); c.fill(); c.fillStyle = "#4a3028"; c.beginPath(); c.arc(px, y, r, 0, TAU); c.fill(); if (fill > 0.03) { c.save(); c.beginPath(); c.rect(px - r, y - r, r * 2 * fill, r * 2); c.clip(); const g = c.createRadialGradient(px - r * 0.3, y - r * 0.4, 0, px, y, r); g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, K.col); g.addColorStop(1, K.deep); c.fillStyle = g; c.beginPath(); c.arc(px, y, r, 0, TAU); c.fill(); c.restore(); } }
    if (k.queued && k.w > tw + step * n + 150) { c.fillStyle = "#ffd27a"; c.textAlign = "right"; c.font = `600 14px Cinzel, serif`; c.fillText("on its way", k.w / 2 - 15, y + 1); }
  }
  function floatText(c, o, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    if (o.kind === "taunt") {
      c.font = "700 17px Barlow, sans-serif";
      const w = Math.max(54, c.measureText(o.text).width + 22), h = 28;
      c.fillStyle = "#14060c"; c.beginPath(); c.roundRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 12); c.fill();
      c.fillStyle = "#fff6e0"; c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 10); c.fill();
      c.beginPath(); c.moveTo(-6, h / 2 - 1); c.lineTo(0, h / 2 + 8); c.lineTo(6, h / 2 - 1); c.closePath(); c.fill();
      c.fillStyle = "#2b1218"; c.fillText(o.text, 0, 1);
      c.restore();
      return;
    }
    const big = { hit: 38, ko: 34, hurt: 32, exp: 25, level: 40, dodge: 26, help: 25, heal: 36, take: 30, gone: 30 }[o.kind] || 20; c.font = `700 ${big}px Cinzel, serif`; c.lineWidth = 7; c.strokeStyle = "#04050d"; c.fillStyle = o.col || { hit: "#ffd24a", hurt: "#ff6b6b", sword: "#e8f4ff", clean: "#9fe8ff", exp: "#d9b8ff", level: "#ffe08a", dodge: "#bff6ff", help: "#dfe6f4", heal: "#6cf0a4", take: "#ffe08a", gone: "#c9d2e4" }[o.kind] || "#fff"; const tx = o.kind === "clean" ? "+ mana" : o.text; c.strokeText(tx, 0, 0); c.fillText(tx, 0, 0); c.restore();
  }
  function mote(c, x, y, k) { c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.95; c.drawImage(GOLD, x - 24, y - 24, 48, 48); c.drawImage(GOLD, x - 10, y - 10, 20, 20); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }

  return {
    n: 3, name: "Lamplit Toys", usesGL: true, loot: true, setWizard(k) { const D = k === 8 ? PRIEST : WIZARDS[k] || WIZARDS[1]; if (D !== D_) { D_ = D; drop("wizard"); } for (const s of gather) s.material.color.set(D === PRIEST ? "#fff3c0" : "#ffb347"); }, toyLook, boltLooks: () => ({ marbles: marbles.filter((m) => m.visible).length, notes: songs.filter((o) => o.visible).length }), shop: (c, f) => shop.draw(c, f), shopMood: (k) => shop.mood(k), snap: (cv, o) => shop.snap(cv, o), ink, letterFont: '700 SIZEpx Cinzel, serif', project, unproject, draw, event, thread, plate, strip, chip, floatText, mote, resize,
    enter(p, w = null) { place = resolvePlace(p); sky = w; use(place); ghosts.clear(); P.a.length = 0; for (const o of pieces) scene.remove(o.j); pieces.length = 0; for (const id of [...toys.keys()]) drop(id); magic.leave(); things.leave(); danubeThings.leave(); }, leave() {}, gallery: (c, f) => gallery.draw(c, f), galleryHit: (x, y) => gallery.hit(x, y),
    built: () => [...places.keys()], memory: () => ({ ...R.info.memory }),        // the places built and kept, what the GPU holds (tests)
    dispose() { gl.removeEventListener("webglcontextlost", onLost); gl.removeEventListener("webglcontextrestored", onRestored); R.dispose(); },
  };
}
