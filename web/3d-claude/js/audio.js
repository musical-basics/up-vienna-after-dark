// The sound: a recorded piano for his notes (the live game's samples, only the keys this evening needs), the room's
// music, and the live game's effects. The music steps back while somebody plays.
import { createSfx } from "../../js/sfx.js";
import { clamp } from "./util.js";

const at = (p) => new URL(`../../${p}`, import.meta.url);
const STOPS = []; for (let p = 21; p <= 108; p += 3) STOPS.push(p);
const FILE = (p) => `${{ 9: "A", 0: "C", 3: "Ds", 6: "Fs" }[p % 12]}${Math.floor(p / 12) - 1}`;
export function createAudio(prefs) {
  let ctx = null, bus = {}, sfx = null, pedal = false, duck = 0, dead = false; const store = new Map(), voices = new Map(), box = { ctx: null, bus: null };
  function start() {
    if (ctx) { if (ctx.state === "suspended" && !document.hidden) ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { dead = true; return; } ctx = new AC({ latencyHint: "interactive" });
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 5; lim.attack.value = 0.003; lim.release.value = 0.18; lim.connect(ctx.destination);
    const g = (v, to) => { const n = ctx.createGain(); n.gain.value = v; n.connect(to); return n; };
    bus = { all: g(1.35, lim) }; bus.piano = g(0, bus.all); bus.sfx = g(0, bus.all); bus.music = g(0, bus.all); bus.duck = g(1, bus.music);
    // a small hall for the piano: noise that dies away, darker as it goes
    const n = Math.floor(ctx.sampleRate * 1.9), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.75 - t * 0.6); d[i] = lp * (1 - t) ** 3.2; } } const hall = ctx.createConvolver(); hall.buffer = ir; bus.send = g(0.22, hall); hall.connect(bus.piano);
    box.ctx = ctx; box.bus = { sfx: bus.sfx }; sfx = createSfx(box); volumes();
  }
  function volumes() { if (!ctx) return; const t = ctx.currentTime; bus.piano.gain.setTargetAtTime(prefs.piano * 1.15, t, 0.03); bus.sfx.gain.setTargetAtTime(prefs.sfx * 0.8, t, 0.03); bus.music.gain.setTargetAtTime(prefs.music * 0.5, t, 0.03); }
  /* ---------------------------------------------------------------------------------------------- the piano -- */
  async function load(p) { if (store.has(p)) return store.get(p); const job = (async () => { const r = await fetch(at(`samples/${FILE(p)}v8.mp3`)); if (!r.ok) throw new Error(`sample ${p}`); return ctx.decodeAudioData(await r.arrayBuffer()); })(); store.set(p, job); job.then((b) => store.set(p, b)).catch(() => store.delete(p)); return job; }
  // the middle of tonight's keys first, so the first note he plays has its sound
  function want(lo, hi) { if (!ctx) return Promise.resolve(); const mid = (lo + hi) / 2, l = STOPS.filter((p) => p >= lo - 2 && p <= hi + 2).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid)); return Promise.allSettled(l.map(load)); }
  function down(p, v = 0.7, k = 1) {
    if (!ctx || ctx.state !== "running") return; up(p, true); let best = null, b = 99; for (const [s, buf] of store) if (buf instanceof AudioBuffer && Math.abs(s - p) < b) { b = Math.abs(s - p); best = s; } const near = STOPS.reduce((m, s) => (Math.abs(s - p) < Math.abs(m - p) ? s : m), 60); if (!store.has(near)) load(near).catch(() => {}); if (best == null || b > 9) return;
    const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), pan = ctx.createStereoPanner(); s.buffer = store.get(best); s.playbackRate.value = 2 ** ((p - best) / 12); f.type = "lowpass"; f.frequency.value = 1800 + v * v * 14000; pan.pan.value = clamp((p - 62) / 60, -0.5, 0.5); const peak = (0.16 + 0.84 * v ** 1.6) * k; g.gain.setValueAtTime(peak, t); s.connect(f); f.connect(g); g.connect(pan); pan.connect(bus.piano); pan.connect(bus.send); s.start(t); voices.set(p, { s, g, peak, held: true }); s.onended = () => { if (voices.get(p)?.s === s) voices.delete(p); pan.disconnect(); }; duck = 1;
  }
  function up(p, now) { const v = voices.get(p); if (!v) return; if (pedal && !now) { v.held = false; return; } voices.delete(p); const t = ctx.currentTime, r = now ? 0.03 : 0.16; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, r); v.s.stop(t + r * 7); }
  // a phrase played for him (a ghost's motif, the last chord)
  function tune(list, v = 0.6, k = 0.7) { if (!ctx) return; for (const [p, when, len = 0.4] of list) setTimeout(() => { down(p, v, k); setTimeout(() => up(p), len * 1000); }, when * 1000); }
  /* ----------------------------------------------------------------------------------------------- the music -- */
  let song = null; const made = new Map();
  function music(name, { fade = 1.6, k = 1 } = {}) {
    if (!ctx || (song && song.name === name)) return; const t = ctx.currentTime; if (song) { const o = song; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fade / 3); setTimeout(() => { if (song !== o) o.el.pause(); }, fade * 1200); } song = null; if (!name) return;
    let m = made.get(name); if (!m) { const el = new Audio(at(`music/${name}.mp3`).href); el.loop = true; el.preload = "auto"; const g = ctx.createGain(); g.gain.value = 0; ctx.createMediaElementSource(el).connect(g); g.connect(bus.duck); m = { name, el, g }; made.set(name, m); } song = m; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(k, t + 0.1, fade / 3); m.el.play().catch(() => {});
  }
  function step(dt, hush = 1) { duck = Math.max(0, duck - dt / 1.6); if (bus.duck) bus.duck.gain.setTargetAtTime((1 - 0.55 * Math.min(1, duck * 1.8)) * hush, ctx.currentTime, 0.09); }
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) { song?.el.pause(); ctx.suspend().catch(() => {}); } else { ctx.resume().catch(() => {}); song?.el.play().catch(() => {}); } });
  // an effect by name, quietly nothing when there is no sound yet
  const fx = (name, ...a) => { if (!sfx || ctx.state !== "running" || dead) return; try { sfx[name]?.(...a); } catch { /* a sound is never worth a stop */ } };
  return { start, volumes, want, down, up, tune, music, step, fx, pedal(d) { pedal = d; if (!d) for (const [p, v] of [...voices]) if (!v.held) up(p); }, get running() { return ctx?.state === "running"; }, get loaded() { return [...store.values()].filter((b) => b instanceof AudioBuffer).length; }, get ctx() { return ctx; }, get bus() { return bus; } };
}
