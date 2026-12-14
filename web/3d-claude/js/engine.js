// The renderer, the eye, and the light every surface shares. The moon is three.js's one light (with its shadow); lamps,
// torches and spells are ours: a list of small warm lights every material reads (uLP, uLC), and for the stones a map of
// the lamps' light baked once with the walls' shadows in it (bake.js).
import * as T from "../../vendor/three/three.module.js";
import { clamp, damp, lerp } from "./util.js";
import { BOUNDS } from "./map.js";
export { T };

export const STILL = 12, MOVING = 8, NL = STILL + MOVING;      // lamps near the eye, and lights that come and go
const v4 = () => new T.Vector4(0, -50, 0, 1), v3 = () => new T.Vector3();
export const U = {
  uTime: { value: 0 }, uLP: { value: Array.from({ length: NL }, v4) }, uLC: { value: Array.from({ length: NL }, v3) },
  uBake: { value: null }, uBakeV: { value: null }, uMask: { value: null }, uWB: { value: new T.Vector4(BOUNDS.x0, BOUNDS.z0, 1 / (BOUNDS.x1 - BOUNDS.x0), 1 / (BOUNDS.z1 - BOUNDS.z0)) },
  uHero: { value: new T.Vector3(0, 0, 0) }, uPool: { value: new T.Vector3(0.3, 0.42, 0.75) }, uHole: { value: new T.Vector4(0, 0, 0, 0) },
  uFogC: { value: new T.Color("#0b1533") }, uLampK: { value: 1 }, uMoonC: { value: new T.Vector3(1, 1, 1) }, uMoonD: { value: new T.Vector3(0, 1, 0) }, uRimC: { value: new T.Vector3(0.35, 0.5, 1.0) }, uSnowK: { value: 1 },
  uCut: { value: new T.Vector4(0, 0, 0, 0) }, uCutK: { value: new T.Vector2(99, 0) },      // a block of town between him and the eye, taken away above a height: x0 x1 z0 z1, height, how far gone
};

export const LIGHTS = /* glsl */`
#define NL ${NL}
#define STILL ${STILL}
uniform float uTime; uniform vec4 uLP[NL]; uniform vec3 uLC[NL];
uniform sampler2D uBake, uBakeV, uMask; uniform vec4 uWB; uniform vec3 uHero, uPool, uFogC, uMoonC, uMoonD, uRimC; uniform vec4 uHole, uCut; uniform vec2 uCutK; uniform float uLampK, uSnowK;
vec2 mapUv(vec2 p){ return (p - uWB.xy) * uWB.zw; }
float fall(float d2, float r){ float a = max(0.0, 1.0 - d2 / (r * r)); return a * a / (1.7 + d2 * 0.27); }
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.3 + vn(p * 4.1 + 3.7) * 0.2; }
vec3 pool(vec3 p, float up){ vec2 d = p.xz - uHero.xz; float r = exp(-dot(d, d) / 15.0); return uPool * r * (0.45 + 0.55 * up); }
vec3 mist(vec3 c, vec3 p){ float deep = clamp((-1.2 - p.y) / 9.0, 0.0, 1.0); vec2 d = p.xz - uHero.xz; float far = smoothstep(13.0, 34.0, length(d)); return mix(c, uFogC, clamp(max(deep * 0.9, far * 0.55), 0.0, 1.0)); }
`;

// every lit material is three's Lambert with our lamps, the cold pool round the wizard, a rim and the night's mist in it.
// kind "stone" (walls, houses, things: vertex colours, grain and snow on what faces up), "toy" (creatures), "ground"
const PARS_V = `attribute vec3 mt; varying vec3 vMt;`;
export function night(mat, kind, extra = {}) {
  mat.userData.u = extra.uniforms || {};
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, mat.userData.u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vWp; ${kind === "stone" ? PARS_V : ""} ${extra.parsV || ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${extra.begin || ""}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n vec4 wp_ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wp_ = instanceMatrix * wp_;\n#endif\n vWp = (modelMatrix * wp_).xyz; ${kind === "stone" ? "vMt = mt;" : ""}`);
    let f = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWp; ${kind === "stone" ? "varying vec3 vMt;" : ""}\n${LIGHTS}\n${extra.pars || ""}`);
    const hole = extra.hole === false ? "" : `if (uCutK.y > 0.01 && vWp.y > uCutK.x && vWp.x > uCut.x && vWp.x < uCut.y && vWp.z > uCut.z && vWp.z < uCut.w) { float g_ = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (g_ < uCutK.y * 1.02) discard; } if (uHole.z > 0.0 && vWp.y > 0.5) { float q_ = distance(gl_FragCoord.xy, uHole.xy) / uHole.z; if (q_ < 1.0 && vViewPosition.z < uHole.w) { float g_ = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (g_ > q_ * q_ * 1.15 - 0.12) discard; } }`;
    if (kind === "stone") f = f.replace("#include <color_fragment>", `#include <color_fragment>
      ${hole}
      vec3 wN = normalize(inverseTransformDirection(normalize(vNormal), viewMatrix));
      vec2 q0 = abs(wN.y) > 0.6 ? vWp.xz : abs(wN.x) > abs(wN.z) ? vWp.zy : vWp.xy;
      float gr = fbm(q0 * 2.3), fi = vn(q0 * 17.0);
      diffuseColor.rgb *= 1.0 + vMt.x * ((gr - 0.5) * 1.1 + (fi - 0.5) * 0.45);
      float snow = vMt.y * uSnowK * smoothstep(0.55, 0.9, wN.y) * smoothstep(0.32, 0.5, gr + vMt.y * 0.28);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.86, 1.0) * (0.86 + fi * 0.14), snow);`);
    if (extra.color) f = f.replace("#include <map_fragment>", `#include <map_fragment>\n${kind !== "ground" && hole ? hole : ""}\n${extra.color}`);
    const N = kind === "stone" ? "wN" : "normalize(inverseTransformDirection(normal, viewMatrix))";
    f = f.replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
      { vec3 n = ${N}; vec3 V = normalize(cameraPosition - vWp); vec3 lit = vec3(0.0), sp = vec3(0.0);
      float vis = 1.0; { vec2 v_ = texture2D(uBakeV, mapUv(vWp.xz + n.xz * 0.45)).rg; vis = mix(0.12, 1.0, clamp(v_.r / max(v_.g, 0.02), 0.0, 1.0)); }
      for (int i = 0; i < NL; i++) { vec3 d = uLP[i].xyz - vWp; float d2 = dot(d, d), r = uLP[i].w; if (d2 > r * r) continue;
        vec3 l = d / sqrt(d2 + 1e-4); float a = fall(d2, r); float nl = ${kind === "toy" ? "clamp(dot(n, l) * 0.72 + 0.28, 0.0, 1.0)" : "max(0.0, dot(n, l) * 0.88 + 0.12)"};
        ${kind === "ground" ? "if (i >= STILL) lit += uLC[i] * a * nl;" : "float k_ = i < STILL ? vis : 1.0; lit += uLC[i] * a * nl * k_;"}
        ${kind === "stone" ? "" : `vec3 hv = normalize(l + V); float nh = max(0.0, dot(n, hv)); sp += uLC[i] * a * pow(nh, ${kind === "ground" ? "mix(14.0, 130.0, wet_)" : "34.0"}) * ${kind === "ground" ? "(0.10 + wet_ * 1.9)" : "0.5 * k_"};`} }
      ${kind === "ground" ? "lit += texture2D(uBake, mapUv(vWp.xz)).rgb * uLampK;" : ""}
      { float m_ = max(lit.r, max(lit.g, lit.b)); lit /= 1.0 + max(0.0, m_ - 1.2) * 0.45; }
      lit += pool(vWp, max(0.0, n.y));
      reflectedLight.indirectDiffuse += lit * diffuseColor.rgb;
      ${kind === "ground" ? `{ vec3 hv = normalize(uMoonD + V); float nh = max(0.0, dot(n, hv)); float lm = dot(reflectedLight.directDiffuse, vec3(0.33)) / max(0.02, dot(diffuseColor.rgb, vec3(0.33))); sp += uMoonC * lm * pow(nh, mix(10.0, 70.0, wet_)) * (0.12 + wet_ * 1.1); }` : ""}
      reflectedLight.directDiffuse += sp${kind === "ground" ? " * cav_" : ""};
      ${kind === "toy" ? `{ float fr = pow(1.0 - max(0.0, dot(n, V)), 2.6); reflectedLight.directDiffuse += uRimC * rimK * fr * (0.35 + 0.65 * max(0.0, n.y + 0.35)); ${extra.toy || ""} }` : ""}
      ${kind === "toy" && extra.key !== "ghost" ? "reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.20, 0.19, 0.24) * (0.35 + 0.65 * max(0.0, dot(n, V)));" : ""}
      ${extra.light || ""} }`);
    f = f.replace("#include <fog_fragment>", "gl_FragColor.rgb = mist(gl_FragColor.rgb, vWp);");
    s.fragmentShader = f;
    if (extra.done) extra.done(s);
  };
  mat.customProgramCacheKey = () => kind + (extra.key || "");
  return mat;
}

/* --------------------------------------------------------------------------------------------- the picture -- */
const FS = { vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", depthTest: false, depthWrite: false };
export function createEngine(canvas) {
  const R = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", alpha: false, stencil: false });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.autoClear = true; R.info.autoReset = false;
  const scene = new T.Scene(); scene.background = new T.Color("#050a1a"); scene.fog = new T.Fog("#000", 1, 1000);
  const cam = new T.PerspectiveCamera(27, 1.6, 6, 90);
  const hemi = new T.HemisphereLight("#4f6cd0", "#1c1636", 0.44); scene.add(hemi);
  const moon = new T.DirectionalLight("#9db8ff", 1.12); moon.castShadow = true; moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.035; moon.shadow.radius = 2.4;
  Object.assign(moon.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 4, far: 60 }); scene.add(moon, moon.target);
  const MOON = new T.Vector3(-0.62, 1.0, 0.28).normalize();

  // quality: 0 the best. Each step down is cheaper to draw; the loop asks for one when frames run late
  const LEVELS = [{ dpr: 2, px: 3.4e6, ms: 4, sh: 2048 }, { dpr: 1.5, px: 2.1e6, ms: 4, sh: 2048 }, { dpr: 1.15, px: 1.3e6, ms: 2, sh: 1024 }, { dpr: 0.9, px: 0.75e6, ms: 0, sh: 1024 }, { dpr: 0.7, px: 0.5e6, ms: 0, sh: 512 }];
  let q = 0, W = 1, H = 1, dpr = 1, main = null, mips = [];
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };
  const down = new T.ShaderMaterial({ ...FS, uniforms: { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } }, fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first;
    vec3 s(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(40.0)); if (first > 0.5) { float l = max(c.r, max(c.g, c.b)); float k = clamp(l - 0.62, 0.0, 0.76); k = k * k / 1.52; c *= max(k, l - 1.0) / max(l, 1e-4); } return c; }
    float w(vec3 c){ return first > 0.5 ? 1.0 / (1.0 + max(c.r, max(c.g, c.b))) : 1.0; }
    void main(){ vec3 a = s(vec2(-1, -1)), b = s(vec2(1, -1)), c = s(vec2(-1, 1)), d = s(vec2(1, 1)), e = s(vec2(0)); float wa = w(a), wb = w(b), wc = w(c), wd = w(d), we = w(e) * 2.0; gl_FragColor = vec4((a * wa + b * wb + c * wc + d * wd + e * we) / (wa + wb + wc + wd + we), 1.0); }` });
  const up = new T.ShaderMaterial({ ...FS, blending: T.AdditiveBlending, transparent: true, uniforms: { t: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, fragmentShader: `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float k;
    void main(){ vec3 c = texture2D(t, vUv).rgb * 4.0; c += (texture2D(t, vUv + vec2(px.x, 0)).rgb + texture2D(t, vUv - vec2(px.x, 0)).rgb + texture2D(t, vUv + vec2(0, px.y)).rgb + texture2D(t, vUv - vec2(0, px.y)).rgb) * 2.0; c += texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb; gl_FragColor = vec4(c / 16.0 * k, 1.0); }` });
  const look = { expo: 1.12, bloom: 0.62, vig: 1, hurt: 0, flash: 0, flashC: new T.Color("#fff"), dim: 0, sat: 1.1 };
  const final = new T.ShaderMaterial({ ...FS, uniforms: { t: { value: null }, b: { value: null }, expo: { value: 1 }, bloom: { value: 0.6 }, vig: { value: 1 }, hurt: { value: 0 }, flash: { value: 0 }, flashC: { value: look.flashC }, dim: { value: 0 }, sat: { value: 1.1 }, time: U.uTime, asp: { value: 1.6 } }, fragmentShader: `varying vec2 vUv; uniform sampler2D t, b; uniform float expo, bloom, vig, hurt, flash, dim, sat, time, asp; uniform vec3 flashC;
    vec3 film(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
    void main(){ vec3 c = texture2D(t, vUv).rgb + texture2D(b, vUv).rgb * bloom; vec2 p = (vUv - 0.5) * vec2(min(1.15, asp * 0.72), 1.0); float d = dot(p, p);
      c *= expo * (1.0 - dim); c *= mix(1.0, smoothstep(0.62, 0.05, d), 0.62 * vig); c += flashC * flash;
      { vec3 e = c * 0.82; float m = max(e.r, max(e.g, e.b)); vec3 keep = e * (film(vec3(m)).r / max(m, 1e-4)); c = mix(film(e), keep, 0.55); }      // (half of it keeps its colour however bright it is)
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, sat);
      c = mix(c, c * vec3(0.90, 0.97, 1.12) + vec3(0.004, 0.006, 0.018), 1.0 - smoothstep(0.0, 0.38, l)); c = mix(c, c * vec3(1.05, 1.0, 0.94), smoothstep(0.25, 0.8, l));
      c = mix(c, vec3(0.75, 0.04, 0.07), hurt * smoothstep(0.12, 0.5, d));
      c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); float g = fract(sin(dot(gl_FragCoord.xy + fract(time) * 61.0, vec2(12.9898, 78.233))) * 43758.5453); c += (g - 0.5) * 0.016; gl_FragColor = vec4(c, 1.0); }` });

  function size(w, h) {
    W = Math.max(1, w); H = Math.max(1, h);
    const L = LEVELS[q]; dpr = Math.min(window.devicePixelRatio || 1, L.dpr, Math.sqrt(L.px / (W * H))); dpr = Math.max(0.5, dpr);
    R.setPixelRatio(dpr); R.setSize(W, H, false);
    const pw = Math.floor(W * dpr), ph = Math.floor(H * dpr), o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false };
    main?.dispose(); for (const m of mips) m.dispose(); mips = [];
    main = new T.WebGLRenderTarget(pw, ph, { ...o, depthBuffer: true, samples: L.ms });
    for (let i = 0, a = pw >> 1, b = ph >> 1; i < 6 && a > 8 && b > 8; i++, a >>= 1, b >>= 1) mips.push(new T.WebGLRenderTarget(a, b, o));
    if (moon.shadow.mapSize.x !== L.sh) { moon.shadow.mapSize.set(L.sh, L.sh); moon.shadow.map?.dispose(); moon.shadow.map = null; }
    final.uniforms.asp.value = W / H; view.resize();
  }

  /* ------------------------------------------------------------------------------------------------ the eye -- */
  const YAW = Math.PI / 4, view = {
    x: 0, z: 0, y: 0.6, pitch: 0.89, yaw: YAW, dist: 27, shake: 0, lift: 0, roll: 0,     // where it looks, from how far
    want: { x: 0, z: 0, dist: 27 }, span: 12.6, free: { top: 0, bottom: 0 },           // free: css pixels the panels cover
    resize() { cam.aspect = W / H; const wide = clamp(W / H, 0.46, 2.4); this.fit = wide < 1.15 ? lerp(1.55, 1.08, clamp((wide - 0.46) / 0.69)) : 1; },
    fit: 1, kick: new T.Vector3(),
    place(dt) {
      const d = this.dist * this.fit, cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const s = this.shake * this.shake, t = U.uTime.value * 31, nx = (Math.sin(t * 1.3) + Math.sin(t * 2.7 + 1)) * 0.5 * s, ny = (Math.sin(t * 1.7 + 4) + Math.sin(t * 2.3)) * 0.5 * s;
      cam.position.set(this.x + Math.sin(this.yaw) * cp * d, this.y + sp * d, this.z + Math.cos(this.yaw) * cp * d);
      cam.up.set(0, 1, 0); cam.lookAt(this.x, this.y, this.z); cam.translateX(nx * 0.34); cam.translateY(ny * 0.34); cam.rotateZ(nx * 0.012);
      cam.near = Math.max(1, d - 22); cam.far = d + 46;
      const off = ((this.free.bottom - this.free.top) / 2) ; cam.setViewOffset(W, H, 0, off, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      this.shake = Math.max(0, this.shake - dt * 1.9);
    },
  };
  const pv = new T.Vector3(), ray = new T.Raycaster(), pt = new T.Vector2();
  function toScreen(x, y, z, o = {}) { pv.set(x, y, z).project(cam); o.x = ((pv.x + 1) / 2) * W; o.y = ((1 - pv.y) / 2) * H; o.z = pv.z; return o; }
  function toGround(px, py, y = 0) { pt.set((px / W) * 2 - 1, 1 - (py / H) * 2); ray.setFromCamera(pt, cam); const r = ray.ray, t = (y - r.origin.y) / r.direction.y; return { x: r.origin.x + r.direction.x * t, z: r.origin.z + r.direction.z * t }; }

  function render() {
    R.info.reset();
    const snap = (34 / LEVELS[q].sh) * 2, fx = Math.round(view.x / snap) * snap, fz = Math.round(view.z / snap) * snap;      // (the shadow's own pixels stand still)
    moon.target.position.set(fx - 1.5, 0, fz - 1.5); moon.position.copy(moon.target.position).addScaledVector(MOON, 32); moon.target.updateMatrixWorld(); U.uMoonD.value.copy(MOON);
    R.setRenderTarget(main); R.render(scene, cam);
    let src = main;
    for (let i = 0; i < mips.length; i++) { down.uniforms.t.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; pass(down, mips[i]); src = mips[i]; }
    R.autoClear = false;
    for (let i = mips.length - 1; i > 0; i--) { up.uniforms.t.value = mips[i].texture; up.uniforms.px.value.set(1.2 / mips[i].width, 1.2 / mips[i].height); up.uniforms.k.value = 0.92; pass(up, mips[i - 1]); }
    R.autoClear = true;
    const u = final.uniforms; u.t.value = main.texture; u.b.value = mips[0].texture; for (const k of ["expo", "bloom", "vig", "hurt", "flash", "dim", "sat"]) u[k].value = look[k];
    pass(final, null);
  }
  return { R, scene, cam, hemi, moon, view, look, size, render, toScreen, toGround, pass, FS, get W() { return W; }, get H() { return H; }, get dpr() { return dpr; }, get quality() { return q; }, levels: LEVELS.length, setQuality(n) { n = clamp(n, 0, LEVELS.length - 1); if (n !== q) { q = n; size(W, H); } }, damp };
}
