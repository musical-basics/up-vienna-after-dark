// The cast. Everybody is one of the live game's own turned-wood toys (the plans in ../js/art), moulded here with fewer
// facets, lit by the night's lamps instead of drawn with ink, and turned to any heading. They are posed every frame, and
// whoever is beaten comes apart into the pieces he was made of.
import { T, night } from "./engine.js";
import { clamp, smooth, turn, outBack, TAU, PI } from "./util.js";
import { Solid } from "../../js/art/toys-kit.js";
import { PLANS } from "../../js/art/toys-figures.js";
import { PLANS2 } from "../../js/art/toys-figures2.js";
import { PLANS3 } from "../../js/art/toys-figures3.js";
import { PLANS4 } from "../../js/art/toys-figures4.js";
import { PLANS6, CAST6 } from "../../js/art/toys-bosses2.js";
import { CAST } from "../../js/art/toys-cast.js";
import { WIZARDS, poseWizard } from "../../js/art/toys-wizards.js";

const ballG = new T.SphereGeometry(1, 16, 12);
// the same solids, with as many facets as can be seen from up here
class Lean extends Solid {
  add(g, col, o) { const p = g.parameters, k = g.type; if (k === "SphereGeometry" && p.widthSegments > 16 && p.radius === 1 && p.thetaLength === PI) g = ballG; else if (k === "TorusGeometry" && p.tubularSegments > 16) g = new T.TorusGeometry(p.radius, p.tube, 6, 16, p.arc); else if (k === "LatheGeometry") g = new T.LatheGeometry(p.points, 18); else if (k === "CapsuleGeometry") g = new T.CapsuleGeometry(p.radius, p.height ?? p.length, 3, 10); else if (k === "CylinderGeometry" && p.radialSegments > 12) g = new T.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, 12, 1, p.openEnded, p.thetaStart, p.thetaLength); else if (k === "TubeGeometry" && p.tubularSegments > 14) g = new T.TubeGeometry(p.path, Math.max(8, Math.round(p.tubularSegments * 0.6)), p.radius, 6); return super.add(g, col, o); }
}
function weld(list) {
  let n = 0; const C = new T.Color(), parts = list.map(({ g, col, m }) => { const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m); n += q.attributes.position.count; return { q, col, flip: m.determinant() < 0 }; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), K = new Float32Array(n * 3); let o = 0;
  for (const { q, col, flip } of parts) { const p = q.attributes.position.array, v = q.attributes.normal.array, c = q.attributes.position.count; P.set(p, o * 3); N.set(v, o * 3); if (flip) for (let i = o * 3; i < (o + c) * 3; i += 9) for (let k = 0; k < 3; k++) { let t = P[i + k]; P[i + k] = P[i + 6 + k]; P[i + 6 + k] = t; t = N[i + k]; N[i + k] = N[i + 6 + k]; N[i + 6 + k] = t; } C.set(col); for (let i = o; i < o + c; i++) { K[i * 3] = C.r; K[i * 3 + 1] = C.g; K[i * 3 + 2] = C.b; } o += c; q.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setAttribute("normal", new T.BufferAttribute(N, 3)); g.setAttribute("color", new T.BufferAttribute(K, 3)); g.computeBoundingSphere(); return g;
}
const moulds = new Map();
function mould(key, plan) {
  let m = moulds.get(key); if (m) return m; m = {};
  for (const [name, j] of Object.entries(plan)) { const s = new Lean(); j.make(s); m[name] = { at: j.at || [0, 0, 0], parent: j.parent, geo: s.l.length ? weld(s.l) : null, glow: s.glow.length ? weld(s.glow) : null }; }
  moulds.set(key, m); return m;
}

// who is who: the plan, how big, how it is posed, what colour its edge catches, how tall it stands (for its card)
export const WHO = {
  wizard: { plan: WIZARDS[1].plan, k: 0.94, rim: "#7fb0ff", rk: 0.55, tall: 2.15, head: 1.06 },
  beethoven: { plan: PLANS4.beethoven, k: 0.92, rim: "#8fb8ff", rk: 1.5, tall: 2.2, ghost: "#2f5cff", head: 1.06 },
  mozart: { plan: PLANS4.mozart, k: 0.92, rim: "#ffc46a", rk: 1.5, tall: 2.1, ghost: "#ff8a2a", head: 1.06 },
  mouse: { plan: PLANS.mouse, k: 1.2, rim: "#ff9ac4", rk: 0.8, tall: 1.25, name: "Clockwork mouse" },
  hedgehog: { plan: PLANS.hedgehog, k: 1.22, rim: "#ffb060", rk: 0.8, tall: 1.3, name: "Hedgehog" },
  archer: { plan: PLANS3.wildarcher || PLANS3.archer, k: 1.02, rim: "#ff7a8a", rk: 0.8, tall: 1.75, name: "Flute player" },
  mummy: { plan: PLANS.bigmummy, k: 1.28, rim: "#8ff0e0", rk: 0.8, dim: 0.7, tall: 2.9, name: "The great mummy" },
  skeleton: { plan: PLANS4.skeleton, k: 1.08, rim: "#d8b0ff", rk: 0.8, dim: 0.68, tall: 2.1, name: "Bone fiddler" },
  bat: { plan: PLANS2.bat, k: 1.12, rim: "#ffd08a", rk: 0.9, tall: 1.95, fly: 1.15, name: "Belfry bat" },
  ghost: { plan: PLANS4.operaghost, k: 1.06, rim: "#c8a8ff", rk: 1.4, tall: 2.2, ghost: "#7a3aff", name: "Opera ghost" },
  conductor: { plan: PLANS6.conductor, k: 1.42, rim: "#c09aff", rk: 1.7, tall: 4.1, name: "The Silent Conductor" },
};

export function toyMaterial(W) {
  const u = { rimK: { value: W.rk }, uRimT: { value: new T.Color(W.rim) }, uFlash: { value: new T.Vector3() }, uTint: { value: new T.Vector3(1, 1, 1) }, uGlowT: { value: new T.Color(W.ghost || "#000") }, uFade: { value: 1 } }, ghost = !!W.ghost;
  const m = night(new T.MeshLambertMaterial({ vertexColors: true, transparent: ghost }), "toy", {
    uniforms: u, hole: false, key: ghost ? "ghost" : "toy", pars: "uniform float rimK, uFade; uniform vec3 uRimT, uFlash, uTint, uGlowT;",
    toy: `reflectedLight.directDiffuse += (uRimT - uRimC) * rimK * fr * 0.8 + uFlash; ${ghost ? "reflectedLight.indirectDiffuse *= 0.5; reflectedLight.directDiffuse *= 0.6; reflectedLight.directDiffuse += uGlowT * (0.10 + fr * 0.95) * (0.82 + 0.18 * sin(uTime * 3.0 + vWp.y * 5.0));" : ""}`,
    done(s) { s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\ndiffuseColor.rgb *= uTint;${ghost ? " { float grey_ = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); diffuseColor.rgb = mix(diffuseColor.rgb, grey_ * (uGlowT * 1.3 + 0.30), 0.42); }" : ""}`).replace("#include <opaque_fragment>", `#include <opaque_fragment>\n${ghost ? "{ float fr2 = pow(1.0 - max(0.0, dot(normalize(normal), normalize(vViewPosition))), 1.6); gl_FragColor.a = uFade * mix(0.86, 1.0, fr2) * smoothstep(0.0, 0.75, vWp.y); }" : "if (uFade < 0.99) { float g_ = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (g_ > uFade) discard; }"}`); },
  });
  return { m, u };
}
const glowM = new T.ShaderMaterial({ vertexColors: true, vertexShader: "varying vec3 c; void main(){ c = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec3 c; void main(){ gl_FragColor = vec4(c * c * 3.4 + c * 0.6, 1.0); }" });

export function createFigures(engine, fx) {
  const lean = new T.Quaternion(), qy = new T.Quaternion(), UPV = new T.Vector3(0, 1, 0), RIGHT = new T.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);      // (everybody leans a little away from the eye: hats and heads hide less)
  const { scene, R } = engine, pieces = [], toys = new Map(), tmp = new T.Vector3();
  function make(kind) {
    const W = WHO[kind], m = mould(kind, W.plan), { m: body, u } = toyMaterial(W), holder = new T.Group(), root = new T.Group(), J = {};
    for (const [name, j] of Object.entries(m)) { const g = new T.Group(); g.position.set(...j.at); if (j.geo) { const a = new T.Mesh(j.geo, body); a.castShadow = true; a.receiveShadow = !W.ghost; g.add(a); } if (j.glow) g.add(new T.Mesh(j.glow, glowM)); J[name] = g; }
    for (const [name, j] of Object.entries(m)) { (j.parent ? J[j.parent] : root).add(J[name]); J[name].userData.rest = J[name].position.clone(); }
    if (W.head && J.head) J.head.scale.setScalar(W.head);
    holder.add(root); holder.scale.setScalar(W.k); scene.add(holder);
    const t = { kind, W, holder, root, J, body, u, yaw: 0, alpha: 1, edge: { uniforms: { w: { value: 0 }, col: { value: new T.Color() } } }, mem: {} };
    // the live game's poses write to a toon material's glow: give them one to write to
    t.body2 = { emissive: new T.Color(0, 0, 0), color: new T.Color(1, 1, 1) }; return t;
  }
  function drop(t) { scene.remove(t.holder); t.body.dispose(); }

  // what the borrowed poses want to know of the world: here x and z are metres, and their dust is our sparks
  const M = { tmp: new T.Vector3(), wx: (x) => x, wz: (z) => z, col: (h) => new T.Color(h), dust(x, y, z, o) { fx.spark(x, y, z, { vx: (o.vx || 0) * 0.5, vy: o.vy || 0, vz: 0, g: o.g || 0, life: o.life || 0.5, s: (o.s || 0.2) * 0.55, col: o.col, drag: o.drag ?? 1.5 }); } };
  const A = { boss: null, K: {}, face: 1 };
  function actor(a, t, dt) {                                // our creature, told in the words the poses know
    const mv = Math.hypot(a.vx || 0, a.vz || 0);
    Object.assign(A, t.mem, { x: a.x, z: a.z, y: 0, vx: mv * 100, walk: a.walk || 0, wind: a.wind || 0, strike: a.strike || 0, hurt: a.hurt || 0, seed: a.seed || 0, hp: a.hp, maxHp: a.maxHp, age: a.age, tall: 100, dead: -1, casting: !!a.casting, cast: a.casting || 0, mode: a.mode || "walk", roll: a.rolling ? 1 : 0, rollA: a.rollA || 0, dive: a.dive || 0, pull: a.wind || 0, rage: a.rage || 0, boss: a.boss || null, lit: 0, calm: 0, heal: 0 });
    return A;
  }
  const keep = (t) => { t.mem = { tutti: A.tutti, hadCue: A.hadCue, holdK: A.holdK, faint: A.faint, shy: A.shy }; };
  const legs = (J, q, k) => { J.legL.rotation.z = Math.sin(q) * k; J.legR.rotation.z = -Math.sin(q) * k; };

  function pose(a, t, f) {
    const J = t.J, tt = f.t, kind = t.kind, w = a.wind || 0, s = a.strike || 0, q = a.walk || 0, mv = Math.hypot(a.vx || 0, a.vz || 0), joy = Math.min(1, a.joy || 0);
    const born = a.age == null ? 1 : outBack(clamp(a.age / 0.42));
    t.yaw += turn(t.yaw, a.yaw || 0) * Math.min(1, f.dt * (kind === "wizard" ? 14 : 8));
    t.holder.position.set(a.x + (a.hurt > 0 ? Math.sin(tt * 70) * 0.05 * a.hurt : 0), 0, a.z); lean.setFromAxisAngle(RIGHT, -(t.W.lean ?? 0.3)); t.holder.quaternion.copy(lean).multiply(qy.setFromAxisAngle(UPV, -t.yaw));
    const sq = a.squash || 0; t.holder.scale.set(t.W.k * Math.max(0.01, born) * (1 + sq * 0.22), t.W.k * Math.max(0.01, born) * (1 - sq * 0.28), t.W.k * Math.max(0.01, born) * (1 + sq * 0.22));
    t.root.position.set(0, 0, 0); t.root.rotation.set(0, 0, 0);
    if (kind === "wizard") {
      poseWizard(t, WIZARDS[1], { vx: mv * 42, vz: 0, walk: q, cast: a.cast || 0, hurt: a.hurt || 0, joy, lights: 0, gather: 0, block: a.block || 0, slash: 9 }, tt);
      J.shield.visible = false; t.root.position.y = (mv > 0.3 ? Math.abs(Math.sin(q * 0.95)) * 0.09 : 0) + Math.abs(Math.sin(tt * 7)) * 0.25 * joy; t.root.rotation.x = mv > 0.3 ? Math.sin(q * 0.95) * 0.06 : 0; t.root.rotation.z = -clamp(mv * 0.02, 0, 0.1) + smooth(a.fall || 0) * 1.45;
    } else if (kind === "beethoven" || kind === "mozart") {
      const b = kind === "beethoven", up = a.cast || 0; t.root.position.y = 0.22 + Math.sin(tt * (b ? 1.7 : 2.6) + (b ? 0 : 1.4)) * 0.09 + (a.leap || 0); t.root.rotation.z = -clamp(mv * 0.05, 0, 0.22); t.root.rotation.x = Math.sin(tt * 1.3) * 0.04;
      J.tail.rotation.z = -clamp(mv * 0.12, 0, 0.5) + Math.sin(tt * 2.6) * 0.14; J.tail.scale.y = 1 + Math.sin(tt * 3.3) * 0.06; J.head.rotation.set(Math.sin(tt * 1.2) * 0.06, Math.sin(tt * 0.8) * 0.16, -up * 0.2 + 0.04);
      if (b) { J.armF.rotation.z = 0.15 + Math.sin(tt * 2) * 0.08 + up * 1.1; J.armB.rotation.z = 0.15 + Math.sin(tt * 2 + 1) * 0.08 + up * 1.1; J.piano.position.y = J.piano.userData.rest.y + Math.sin(tt * 2) * 0.02 - up * 0.1; } else { J.armF.rotation.z = Math.sin(tt * 4) * 0.2 + up * 1.2; J.armB.rotation.z = -Math.sin(tt * 4) * 0.18 + up * 0.8; }
      t.holder.scale.multiplyScalar(a.grow || 1); t.u.uFade.value = a.fade ?? 1;
    } else if (kind === "mouse") {
      const r = q * 1.25; t.root.position.y = Math.abs(Math.sin(r)) * 0.1; legs(J, r, 0.9); J.body.rotation.z = -w * 0.14; J.head.rotation.set(Math.sin(r) * 0.06, 0, Math.sin(r * 2) * 0.05 + w * 0.3 - s * 0.4); J.arm.position.x = 0.12 - w * 0.2 + s * 0.4; J.arm.rotation.z = w * 0.45; t.root.rotation.z = Math.sin(r) * 0.05 + w * 0.14 - s * 0.2; J.key.rotation.x = -q * 1.4 - tt * 1.5;
    } else if (kind === "hedgehog") {
      const roll = !!a.rolling; J.ball.visible = roll; for (const k of ["legL", "legR", "body", "key"]) J[k].visible = !roll;
      if (roll) { J.ball.rotation.z = -(a.rollA || 0); t.root.position.y = Math.abs(Math.sin((a.rollA || 0) * 0.6)) * 0.08; } else { legs(J, q, 0.8); t.root.position.y = Math.abs(Math.sin(q)) * 0.05; J.body.rotation.z = Math.sin(q) * 0.05 + w * 0.22; J.body.position.x = -w * 0.12; J.body.rotation.x = w > 0 ? Math.sin(tt * 42) * 0.05 * w : a.dizzy > 0 ? Math.sin(tt * 5) * 0.2 : 0; J.key.rotation.x = -tt * (1.5 + w * 12); }
    } else if (kind === "mummy") {
      legs(J, q, 0.5); t.root.position.y = Math.abs(Math.sin(q)) * 0.04; J.body.rotation.x = Math.sin(q) * 0.07; const up = smooth(w) * 2.1 - s * 2.6; J.armF.rotation.set(0, 0.14, -0.06 + Math.sin(tt * 2 + a.seed) * 0.07 + up); J.armB.rotation.set(0, -0.14, 0.04 + Math.sin(tt * 2.2 + a.seed) * 0.07 + up); J.head.rotation.set(Math.sin(q + 0.6) * 0.1, Math.sin(tt * 0.9 + a.seed) * 0.12, w * 0.24 - s * 0.35); t.root.rotation.z = w * 0.14 - s * 0.24; if (w > 0) t.root.position.y += smooth(w) * 0.12; J.key.rotation.x = -tt * 1.5;
    } else if (CAST[kind === "ghost" ? "operaghost" : kind] || kind === "conductor") {
      const c = kind === "conductor" ? CAST6.conductor : CAST[kind === "ghost" ? "operaghost" : kind], K = actor(a, t, f.dt), holdBody = t.body; t.body = t.body2; c(K, t, J, f, M); t.body = holdBody; keep(t);
      if (kind === "archer" && J.key) J.key.rotation.x = -tt * 1.5; if (t.W.fly) t.root.position.y += (t.W.fly - (a.dive || 0) * 0.75 + Math.sin(tt * 2.4 + a.seed) * 0.12) / t.W.k;
      if (kind === "ghost") t.u.uFade.value = a.fade ?? 1; if (kind === "conductor") t.root.position.y += 0.05 + Math.sin(tt * 1.6) * 0.05;
    }
    const fl = (a.flash || 0) * (kind === "conductor" ? 0.4 : 0.8), u = t.u; u.uFlash.value.set(0.9 * fl, 0.75 * fl, 0.6 * fl); if (a.wind > 0 && kind !== "wizard" && !t.W.ally) { const p = a.wind * (0.10 + 0.10 * Math.sin(tt * 18)); u.uFlash.value.x += p * 1.6; u.uFlash.value.y += p * 0.45; } if (a.stun > 0) u.uTint.value.set(0.62, 0.74, 1.15); else if (a.burn > 0) u.uTint.value.set(1.25, 0.78, 0.62); else u.uTint.value.set(1, 1, 1); if (t.W.dim) u.uTint.value.multiplyScalar(t.W.dim);
    if (a.hurt > 0 && kind === "wizard") u.uFlash.value.x += a.hurt * 0.5;
  }

  /* ----------------------------------------------------------------------------------- coming apart ---- */
  function shatter(id, dir, force = 1) {
    const t = toys.get(id); if (!t) return; t.holder.updateMatrixWorld(true); t.u.uFlash.value.set(0.16, 0.13, 0.1); t.u.uFade.value = 1; const list = [];
    for (const j of Object.values(t.J)) { if (!j.visible || !j.children.some((c) => c.isMesh)) continue; list.push(j); }
    for (const j of list) { for (const c of [...j.children]) if (c.isGroup && list.includes(c)) scene.attach(c); scene.attach(j); const p = j.position, a = Math.random() * TAU, v = (1.2 + Math.random() * 2.4) * force; pieces.push({ j, t: 0, life: 2.2 + Math.random() * 1.1, vx: dir.x * (2.2 + Math.random() * 2.4) * force + Math.cos(a) * v, vy: 2.6 + Math.random() * 3.4, vz: dir.z * (2.2 + Math.random() * 2.4) * force + Math.sin(a) * v, rx: (Math.random() - 0.5) * 16, rz: (Math.random() - 0.5) * 16, s: j.scale.x, m: t }); }
    t.left = list.length; scene.remove(t.holder); toys.delete(id); while (pieces.length > 110) bin(0);
  }
  function bin(i) { const o = pieces[i]; scene.remove(o.j); pieces.splice(i, 1); if (--o.m.left === 0) o.m.body.dispose(); }
  function stepPieces(dt) {
    for (let i = pieces.length - 1; i >= 0; i--) { const o = pieces[i], p = o.j.position; o.t += dt; if (o.t >= o.life) { bin(i); continue; } o.vy -= 13 * dt; p.x += o.vx * dt; p.y += o.vy * dt; p.z += o.vz * dt; o.j.rotation.x += o.rx * dt; o.j.rotation.z += o.rz * dt; if (p.y < 0.13) { p.y = 0.13; if (Math.abs(o.vy) > 1.6 && o.t < 1.2) fx.puff(p.x, 0.05, p.z, 1, 0.25); o.vy = Math.abs(o.vy) > 0.9 ? -o.vy * 0.4 : 0; o.vx *= 0.66; o.vz *= 0.66; o.rx *= 0.55; o.rz *= 0.55; } const k = clamp((o.life - o.t) / 0.4); o.j.scale.setScalar(Math.max(0.001, o.s * k)); }
  }

  // a face for the party's frames: the toy alone, close, lit from the left, painted once into a small picture
  function portrait(kind, size = 176) {
    const W = WHO[kind], t = make(kind), s = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 30); scene.remove(t.holder); s.add(t.holder);
    const body = new T.MeshLambertMaterial({ vertexColors: true }); t.root.traverse((o) => { if (o.isMesh && o.material !== glowM) o.material = body; }); pose({ x: 0, z: 0, yaw: 0, hp: 1, maxHp: 1, seed: 1 }, t, { t: 1.2, dt: 1 }); t.holder.rotation.y = 0.0; t.holder.scale.setScalar(1); t.root.position.y = 0; s.add(new T.HemisphereLight("#8fa8ff", "#5a2a20", 1.4)); const l = new T.DirectionalLight("#ffd9a0", 3.2); l.position.set(2, 2.4, 3); s.add(l); const l2 = new T.DirectionalLight(W.rim, 2.4); l2.position.set(-1.5, 2, -3); s.add(l2);
    const hy = kind === "wizard" ? 1.42 : 1.52; cam.position.set(3.9, hy + 0.5, 2.3); cam.lookAt(0.02, hy, 0); if (t.J.staff) t.J.staff.visible = false; if (t.J.armB && kind === "wizard") t.J.armB.visible = t.J.armF.visible = false; if (t.J.piano) t.J.piano.visible = false;
    const rt = new T.WebGLRenderTarget(size * 2, size * 2, { samples: 4 }), was = R.getClearColor(new T.Color()).clone(), wa = R.getClearAlpha(); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(s, cam); const buf = new Uint8Array(size * size * 16); R.readRenderTargetPixels(rt, 0, 0, size * 2, size * 2, buf); R.setRenderTarget(null); R.setClearColor(was, wa); rt.dispose(); body.dispose(); t.body.dispose();
    const c = document.createElement("canvas"); c.width = c.height = size * 2; const x = c.getContext("2d"), im = x.createImageData(size * 2, size * 2); for (let y = 0; y < size * 2; y++) for (let i = 0; i < size * 2; i++) { const a = (y * size * 2 + i) * 4, b = ((size * 2 - 1 - y) * size * 2 + i) * 4, al = buf[a + 3] / 255; for (let k = 0; k < 3; k++) im.data[b + k] = 255 * Math.pow(al > 0.01 ? Math.min(1, buf[a + k] / 255 / al) : 0, 1 / 2.2); im.data[b + 3] = buf[a + 3]; } x.putImageData(im, 0, 0); return c;
  }

  return {
    toys, pieces, make, drop, pose, shatter, stepPieces, portrait, warm(kinds) { for (const k of kinds) mould(k, WHO[k].plan); },
    // everybody who is there this frame; whoever is gone without a blow is simply put away
    sync(list, f) { const seen = new Set(); for (const a of list) { seen.add(a.id); let t = toys.get(a.id); if (!t) { t = make(a.kind); t.yaw = a.yaw || 0; toys.set(a.id, t); } pose(a, t, f); t.holder.visible = !a.gone; } for (const [id, t] of toys) if (!seen.has(id)) { drop(t); toys.delete(id); } stepPieces(f.dt); },
    star(out = tmp) { const t = toys.get("hero"); if (!t) return null; return t.J.star.getWorldPosition(out); },
    clear() { for (const t of toys.values()) drop(t); toys.clear(); while (pieces.length) bin(0); },
  };
}
