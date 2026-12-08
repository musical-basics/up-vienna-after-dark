// Spells, hits and steps, made here in code and kept well under the piano
// (SFX is the one number that says how far). Nothing here has a pitch that could
// be taken for a note: noise, thumps and glides.
import { unplugWhenDone } from "./unplug.js";

const SFX = 0.34;
const TAUNT_COOLDOWN_S = 2.8;

export const REVIEW_CLIPS = Object.freeze({
  ribbit: "sfx/review/frog-croak-b.mp3",
  hop: "sfx/review/frog-hop-a.mp3",
  yelp: "sfx/review/enemy-death-yelp-c.mp3",
  "taunt-flat": "sfx/review/taunt-flat-c.mp3",
  "taunt-out-of-tune": "sfx/review/taunt-out-of-tune-a.mp3",
  "taunt-too-slow": "sfx/review/taunt-too-slow-b.mp3",
  "taunt-my-turn": "sfx/review/taunt-my-turn-a.mp3",
  "taunt-watch-the-beat": "sfx/review/taunt-watch-the-beat-b.mp3",
  "taunt-encore-wizard": "sfx/review/taunt-encore-wizard-c.mp3",
});

export const TAUNT_CLIP = Object.freeze({
  "Flat!": "taunt-flat",
  "Out of tune!": "taunt-out-of-tune",
  "Too slow!": "taunt-too-slow",
  "My turn!": "taunt-my-turn",
  "Watch the beat!": "taunt-watch-the-beat",
  "Encore, wizard!": "taunt-encore-wizard",
});

export const CREATURE_PROFILES = Object.freeze({
  critter: { family: "critter", rate: [1.26, 1.38], filter: "bandpass", freq: 1450, Q: 2.6, drive: 18, gain: 0.92, delay: 0, wet: 0 },
  spooky: { family: "spooky", rate: [0.82, 0.90], filter: "bandpass", freq: 720, Q: 2.2, drive: 24, gain: 0.95, delay: 0.085, wet: 0.34 },
  clockwork: { family: "clockwork", rate: [1.06, 1.14], filter: "bandpass", freq: 1750, Q: 4.5, drive: 32, gain: 0.85, delay: 0.022, wet: 0.42 },
  boss: { family: "boss", rate: [0.72, 0.78], filter: "lowpass", freq: 980, Q: 1.8, drive: 38, gain: 1.05, delay: 0.11, wet: 0.38 },
});

export const CREATURE_FAMILIES = Object.freeze({
  mouse: "critter", bluerat: "critter", hedgehog: "critter", crow: "critter",
  bat: "critter", frog: "critter", horse: "critter",
  scarecrow: "spooky", mummy: "spooky", bigmummy: "spooky", snowman: "spooky",
  skeleton: "spooky", operaghost: "spooky",
  soldier: "clockwork", jack: "clockwork", cup: "clockwork",
  bellringer: "boss", baron: "boss", king: "boss",
  governess: "boss", snowmummy: "boss", ferryman: "boss", waiter: "boss", countess: "boss", quartet: "boss", conductor: "boss",
  tollknight: "boss", serpent: "boss",     // down the Danube
  musicbox: "boss", cuckoo: "boss",       // Claude's Für Elise
  wisp: "spooky", lantern: "boss", candle: "boss", wheel: "boss", queen: "boss", greatwisp: "boss",        // Feux follets' night marsh
});

export function voiceProfileFor(kind = "") {
  return CREATURE_PROFILES[CREATURE_FAMILIES[kind] || "spooky"];
}

export function createSfx(audio) {
  let out = null, noise = null, vol = 0.7, stepped = 0, preloaded = false, lastTauntAt = -9;
  const buffers = new Map(), loading = new Map(), curves = new Map();
  const ctx = () => audio.ctx;
  function curveFor(drive) {
    if (curves.has(drive)) return curves.get(drive);
    const n = 256, c = new Float32Array(n), deg = Math.PI / 180;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      c[i] = ((3 + drive) * x * 20 * deg) / (Math.PI + drive * Math.abs(x));
    }
    curves.set(drive, c);
    return c;
  }
  function loadClip(key) {
    const rel = REVIEW_CLIPS[key];
    if (!rel || !ctx() || typeof fetch !== "function") return null;
    if (buffers.has(key) || loading.has(key)) return loading.get(key) || null;
    const job = fetch(new URL(`../${rel}`, import.meta.url))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((ab) => ctx().decodeAudioData(ab))
      .then((buf) => { buffers.set(key, buf); return buf; })
      .catch(() => null)
      .finally(() => loading.delete(key));
    loading.set(key, job);
    return job;
  }
  function preloadClips() {
    if (preloaded || !ctx() || typeof fetch !== "function") return;
    preloaded = true;
    for (const k of Object.keys(REVIEW_CLIPS)) loadClip(k);
  }
  function playClip(key, { pan = 0, rate = 1, gain = 1, profile = null } = {}) {
    if (!ready()) return false;
    const buf = buffers.get(key);
    if (!buf) { loadClip(key); return false; }
    const c = ctx(), t = c.currentTime, src = c.createBufferSource(), p = c.createStereoPanner();
    src.buffer = buf;
    src.playbackRate.value = rate;
    p.pan.value = Math.max(-1, Math.min(1, pan));
    if (profile) {
      const flt = c.createBiquadFilter(), shaper = c.createWaveShaper(), post = c.createGain();
      flt.type = profile.filter;
      flt.frequency.value = profile.freq;
      flt.Q.value = profile.Q;
      shaper.curve = curveFor(profile.drive);
      shaper.oversample = "2x";
      post.gain.value = (profile.gain ?? 1) * gain;
      src.connect(flt); flt.connect(shaper); shaper.connect(post); post.connect(p);
      if (profile.delay > 0 && profile.wet > 0) {
        const dly = c.createDelay(0.5), wet = c.createGain();
        dly.delayTime.value = profile.delay;
        wet.gain.value = profile.wet;
        post.connect(dly); dly.connect(wet); wet.connect(p);
      }
    } else {
      const g = c.createGain();
      g.gain.value = gain;
      src.connect(g); g.connect(p);
    }
    p.connect(out);
    src.start(t);
    unplugWhenDone([src], p);
    return true;
  }
  function ready() {
    if (!ctx() || ctx().state !== "running") return false;
    if (!out) {
      out = ctx().createGain();
      out.gain.value = SFX * vol;
      out.connect(audio.bus?.sfx || ctx().destination);
      const n = Math.floor(ctx().sampleRate * 1.2);
      noise = ctx().createBuffer(1, n, ctx().sampleRate);
      const d = noise.getChannelData(0);
      let s = 7;
      for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; d[i] = s / 2147483648; }
    }
    preloadClips();
    return true;
  }
  function env(g, t, peak, a, d) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  // a breath of noise through a moving filter
  function air({ at = 0, f0 = 800, f1 = 300, q = 1, peak = 0.3, a = 0.01, d = 0.25, type = "bandpass", pan = 0, rate = 1 }) {
    if (!ready()) return;
    const c = ctx(), t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = noise; s.playbackRate.value = rate; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + a + d);
    p.pan.value = Math.max(-1, Math.min(1, pan));
    env(g, t, peak, a, d);
    s.connect(f); f.connect(g); g.connect(p); p.connect(out);
    s.start(t, (at * 37 + stepped * 0.13) % 1); s.stop(t + a + d + 0.05);
    unplugWhenDone([s], p);
  }
  // a thump or a glide
  function tone({ at = 0, f0 = 120, f1 = 60, peak = 0.3, a = 0.004, d = 0.2, type = "sine", pan = 0 }) {
    if (!ready()) return;
    const c = ctx(), t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d);
    p.pan.value = Math.max(-1, Math.min(1, pan));
    env(g, t, peak, a, d);
    o.connect(g); g.connect(p); p.connect(out);
    o.start(t); o.stop(t + a + d + 0.05);
    unplugWhenDone([o], p);
  }
  const S = {
    get volume() { return vol; },
    get gain() { return out ? out.gain.value : SFX * vol; },
    setVolume(v) { vol = v; if (out) out.gain.value = SFX * vol; },
    gather(i = 0) { air({ f0: 2600 + i * 260, f1: 5200 + i * 300, q: 5, peak: 0.42, a: 0.02, d: 0.16 }); },
    fire(i = 0, pan = 0) {
      air({ f0: 420, f1: 1900, q: 0.9, peak: 0.6, a: 0.015, d: 0.3, pan, rate: 0.9 + i * 0.03 });
      tone({ f0: 210, f1: 70, peak: 0.3, d: 0.16, pan });
    },
    hit(pan = 0) {
      tone({ f0: 150, f1: 42, peak: 0.6, d: 0.2, pan });
      air({ f0: 1500, f1: 220, q: 0.7, peak: 0.5, a: 0.003, d: 0.22, pan });
    },
    kill(kind, pan = 0, yelp = false) {
      if (kind === "mouse") { tone({ f0: 900, f1: 2100, peak: 0.16, d: 0.12, type: "triangle", pan }); air({ at: 0.04, f0: 2400, f1: 600, q: 1, peak: 0.3, d: 0.24, pan }); }
      else if (kind === "hedgehog") { for (let i = 0; i < 4; i++) air({ at: i * 0.035, f0: 3200 - i * 500, f1: 900, q: 3, peak: 0.28, a: 0.002, d: 0.07, pan }); tone({ f0: 180, f1: 60, peak: 0.4, d: 0.2, pan }); }
      else if (kind === "scarecrow") { air({ f0: 2600, f1: 500, q: 0.6, peak: 0.5, a: 0.02, d: 0.5, type: "highpass", pan }); tone({ at: 0.18, f0: 120, f1: 50, peak: 0.5, d: 0.18, pan }); }
      else { air({ f0: 700, f1: 160, q: 0.8, peak: 0.7, a: 0.05, d: 0.7, pan }); tone({ f0: 110, f1: 38, peak: 0.6, a: 0.01, d: 0.5, pan }); }
      if (yelp) this.yelp(kind, pan);
    },
    yelp(kind = "", pan = 0) {
      if (playClip("yelp", { pan, rate: 0.95 + Math.random() * 0.1, gain: 1.05 })) return;
      if (!ready()) return;
      const c = ctx(), t = c.currentTime, v = (S.yelps = ((S.yelps || 0) + 1) % 5);
      const small = /mouse|hedgehog|bat|crow|bluerat|cup/.test(kind);
      const f0 = (small ? 760 : 410) * [1, 1.18, 0.88, 1.32, 0.96][v], f1 = f0 * 0.34, d = small ? 0.32 : 0.44;
      const o = c.createOscillator(), flt = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner();
      o.type = v % 2 ? "sawtooth" : "triangle";
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + d);
      flt.type = "bandpass";
      flt.Q.value = 3.2;
      flt.frequency.setValueAtTime(small ? 1250 : 860, t);
      flt.frequency.exponentialRampToValueAtTime(small ? 620 : 420, t + d);
      p.pan.value = Math.max(-1, Math.min(1, pan));
      env(g, t, 0.42, 0.014, d);
      o.connect(flt); flt.connect(g); g.connect(p); p.connect(out);
      o.start(t); o.stop(t + d + 0.05);
      unplugWhenDone([o], p);
    },
    slash() { air({ f0: 5200, f1: 1400, q: 2.2, peak: 0.26, a: 0.012, d: 0.14 }); },
    block() { air({ f0: 900, f1: 500, q: 8, peak: 0.6, a: 0.002, d: 0.12 }); tone({ f0: 170, f1: 80, peak: 0.6, d: 0.14 }); },
    hurt() { tone({ f0: 130, f1: 48, peak: 0.7, d: 0.22, type: "triangle" }); air({ f0: 500, f1: 180, q: 0.8, peak: 0.45, d: 0.16 }); },
    wrong() { tone({ f0: 96, f1: 70, peak: 0.8, d: 0.24, type: "triangle" }); air({ f0: 340, f1: 140, q: 1, peak: 0.4, a: 0.004, d: 0.18 }); },
    fizzle() { air({ f0: 3000, f1: 700, q: 0.8, peak: 0.22, a: 0.01, d: 0.4, type: "highpass" }); },
    step(pan = 0) { stepped++; air({ f0: stepped % 2 ? 260 : 220, f1: 110, q: 1.1, peak: 0.4, a: 0.003, d: 0.07, pan }); },
    roll(pan = 0) { air({ f0: 180, f1: 320, q: 1.4, peak: 0.28, a: 0.06, d: 0.4, pan }); },
    wave() { air({ f0: 200, f1: 900, q: 0.8, peak: 0.42, a: 0.5, d: 0.6 }); tone({ f0: 62, f1: 46, peak: 0.7, a: 0.02, d: 0.9 }); },
    clear() { for (let i = 0; i < 6; i++) air({ at: i * 0.07, f0: 3000 + i * 500, f1: 6000, q: 7, peak: 0.16, a: 0.01, d: 0.25, pan: -0.5 + i * 0.2 }); },
    fall() { tone({ f0: 160, f1: 34, peak: 0.9, a: 0.01, d: 0.9, type: "triangle" }); air({ f0: 900, f1: 120, q: 0.6, peak: 0.5, a: 0.02, d: 0.9 }); },
    tick() { air({ f0: 2400, f1: 1800, q: 4, peak: 0.14, a: 0.002, d: 0.04 }); },
    // a till: the catch, the drawer, the bell. Three bells in turn, close together and
    // none of them high, quieter the quicker they come, so a run never gets shrill
    kaching() {
      if (!ready()) return;
      const now = ctx().currentTime, gap = now - (S.rang || -9);
      S.run = gap < 0.5 ? Math.min(8, (S.run || 0) + 1) : 0;
      if (gap < 0.045) return;
      S.rang = now;
      const k = 0.85 / (1 + S.run * 0.14), m = [1, 1.06, 0.94][(S.turn = ((S.turn || 0) + 1) % 3)];
      air({ f0: 1900, f1: 900, q: 1.6, peak: 0.34 * k, a: 0.002, d: 0.035 });
      tone({ f0: 190, f1: 110, peak: 0.26 * k, a: 0.002, d: 0.06 });
      air({ at: 0.05, f0: 2600, f1: 1500, q: 2.4, peak: 0.2 * k, a: 0.003, d: 0.05 });
      for (const [r, p, d] of [[1, 0.2, 0.42], [1.51, 0.12, 0.3], [2.27, 0.07, 0.2], [2.91, 0.035, 0.13]]) tone({ at: 0.065, f0: 1370 * m * r, f1: 1362 * m * r, peak: p * k, a: 0.002, d });
    },
    // a chest's step: three soft bells rising and a sparkle over them, a half step higher every step (an octave at most)
    climb(step = 1) {
      const k = Math.pow(2, Math.min(12, Math.max(0, step - 1)) / 12);
      [1, 1.26, 1.5].forEach((r, i) => tone({ at: i * 0.06, f0: 880 * k * r, f1: 884 * k * r, peak: 0.12, a: 0.003, d: 0.24 }));
      for (let i = 0; i < 4; i++) air({ at: 0.05 + i * 0.05, f0: (3000 + i * 450) * k, f1: (4200 + i * 450) * k, q: 10, peak: 0.15, a: 0.004, d: 0.12, pan: -0.3 + i * 0.2 });
    },
    spellcast(pan = 0) { air({ f0: 300, f1: 1100, q: 3, peak: 0.4, a: 0.6, d: 0.5, pan }); tone({ f0: 74, f1: 120, peak: 0.34, a: 0.7, d: 0.4, type: "triangle", pan }); },
    spell(pan = 0) { air({ f0: 1500, f1: 300, q: 1.2, peak: 0.5, a: 0.01, d: 0.5, pan }); tone({ f0: 180, f1: 60, peak: 0.4, d: 0.25, pan }); for (let i = 0; i < 3; i++) air({ at: 0.04 + i * 0.05, f0: 700 + i * 260, f1: 500, q: 5, peak: 0.22, a: 0.003, d: 0.07, pan }); },
    dodge() { air({ f0: 600, f1: 2400, q: 0.8, peak: 0.26, a: 0.06, d: 0.2 }); },
    levelup() { for (let i = 0; i < 9; i++) air({ at: i * 0.06, f0: 1400 + i * 420, f1: 2200 + i * 420, q: 9, peak: 0.28, a: 0.01, d: 0.3, pan: Math.sin(i) * 0.6 }); tone({ f0: 70, f1: 110, peak: 0.6, a: 0.02, d: 0.7 }); },
    golden() { for (let i = 0; i < 5; i++) air({ at: i * 0.09, f0: 3200 - i * 260, f1: 2600, q: 12, peak: 0.2, a: 0.01, d: 0.35, pan: -0.4 + i * 0.2 }); },
    /* stage 2b */
    frost(pan = 0) { for (let i = 0; i < 4; i++) air({ at: i * 0.035, f0: 5200 + i * 900, f1: 3400, q: 9, peak: 0.3, a: 0.003, d: 0.12, pan }); air({ f0: 900, f1: 2600, q: 0.8, peak: 0.34, a: 0.02, d: 0.22, pan }); },
    frosthit(pan = 0) { for (let i = 0; i < 5; i++) air({ at: i * 0.02, f0: 6200 - i * 700, f1: 2600, q: 7, peak: 0.3, a: 0.002, d: 0.08, pan }); tone({ f0: 190, f1: 70, peak: 0.36, d: 0.14, pan }); },
    spark(pan = 0) { for (let i = 0; i < 3; i++) air({ at: i * 0.028, f0: 3400, f1: 900, q: 0.6, peak: 0.42, a: 0.001, d: 0.045, pan, type: "highpass" }); tone({ f0: 320, f1: 60, peak: 0.26, a: 0.002, d: 0.1, type: "sawtooth", pan }); },
    sparkhit(pan = 0) { air({ f0: 5200, f1: 700, q: 0.5, peak: 0.5, a: 0.001, d: 0.14, pan, type: "highpass" }); tone({ f0: 140, f1: 44, peak: 0.5, d: 0.16, pan }); },
    zap(pan = 0) { air({ f0: 6500, f1: 500, q: 0.4, peak: 0.6, a: 0.001, d: 0.22, pan, type: "highpass" }); tone({ f0: 96, f1: 34, peak: 0.6, a: 0.004, d: 0.5, pan }); },
    splash(pan = 0) { air({ f0: 700, f1: 160, q: 0.6, peak: 0.5, a: 0.004, d: 0.3, pan }); for (let i = 0; i < 4; i++) air({ at: 0.04 + i * 0.04, f0: 1400 + i * 300, f1: 700, q: 4, peak: 0.2, a: 0.002, d: 0.06, pan }); },
    bird(pan = 0) { air({ f0: 4200, f1: 7200, q: 8, peak: 0.16, a: 0.005, d: 0.12, pan }); },
    star(pan = 0) { air({ f0: 6800, f1: 1200, q: 2.4, peak: 0.3, a: 0.002, d: 0.22, pan }); tone({ f0: 170, f1: 60, peak: 0.3, d: 0.14, pan }); },
    pounce(pan = 0) { air({ f0: 2600, f1: 900, q: 2, peak: 0.3, a: 0.002, d: 0.08, pan }); },
    lob() { air({ f0: 300, f1: 900, q: 0.8, peak: 0.3, a: 0.1, d: 0.4 }); },
    boom() { tone({ f0: 110, f1: 26, peak: 1, a: 0.004, d: 0.7 }); air({ f0: 1800, f1: 90, q: 0.4, peak: 0.9, a: 0.002, d: 0.8, type: "lowpass" }); },
    heal() { for (let i = 0; i < 6; i++) air({ at: i * 0.05, f0: 1600 + i * 380, f1: 2400 + i * 380, q: 11, peak: 0.26, a: 0.01, d: 0.22, pan: -0.3 + i * 0.1 }); },
    clank(pan = 0) { air({ f0: 3400, f1: 2200, q: 9, peak: 0.24, a: 0.001, d: 0.07, pan }); tone({ f0: 210, f1: 120, peak: 0.16, d: 0.06, pan }); },
    allydown(pan = 0) { for (let i = 0; i < 5; i++) air({ at: i * 0.07, f0: 2600 - i * 300, f1: 900, q: 6, peak: 0.36, a: 0.002, d: 0.1, pan }); tone({ at: 0.1, f0: 150, f1: 40, peak: 0.6, a: 0.01, d: 0.6, pan }); },
    take() { for (let i = 0; i < 5; i++) air({ at: i * 0.045, f0: 1200 + i * 700, f1: 1800 + i * 700, q: 8, peak: 0.3, a: 0.004, d: 0.16 }); },
    deal() { for (let i = 0; i < 3; i++) air({ at: i * 0.13, f0: 3600, f1: 900, q: 0.8, peak: 0.34, a: 0.004, d: 0.1, pan: -0.4 + i * 0.4 }); },
    recruit() { for (let i = 0; i < 4; i++) { air({ at: i * 0.16, f0: 420, f1: 200, q: 1.4, peak: 0.5, a: 0.002, d: 0.08 }); air({ at: i * 0.16 + 0.07, f0: 420, f1: 200, q: 1.4, peak: 0.3, a: 0.002, d: 0.06 }); } },
    rear(pan = 0) { for (let i = 0; i < 6; i++) air({ at: i * 0.09, f0: 1500 + (i % 2) * 500 - i * 60, f1: 700, q: 3, peak: 0.3, a: 0.02, d: 0.09, pan }); },
    gallop(pan = 0) { for (let i = 0; i < 6; i++) tone({ at: i * 0.13, f0: 170 - (i % 2) * 40, f1: 60, peak: 0.5, a: 0.002, d: 0.08, pan }); },
    caw(pan = 0) { for (const at of [0, 0.2]) air({ at, f0: 1500, f1: 700, q: 4, peak: 0.6, a: 0.02, d: 0.14, pan }); },
    flap(pan = 0) { air({ f0: 500, f1: 220, q: 0.8, peak: 0.3, a: 0.02, d: 0.12, pan }); },
    scuttle(pan = 0) { for (let i = 0; i < 5; i++) air({ at: i * 0.05, f0: 4200 + (i % 2) * 900, f1: 3600, q: 12, peak: 0.16, a: 0.001, d: 0.025, pan }); },
    // the Bellringer: bells with nothing but crooked overtones
    bell(pan = 0, k = 1, at = 0) { for (const [r, p, d] of [[1, 0.5, 1.5], [1.41, 0.3, 1.1], [2.17, 0.24, 0.8], [2.93, 0.16, 0.6], [4.19, 0.1, 0.35], [5.43, 0.06, 0.2]]) tone({ at, f0: 173 * r * k, f1: 171 * r * k, peak: p * 0.55, a: 0.003, d, pan }); air({ at, f0: 2600 * k, f1: 900, q: 1.2, peak: 0.3, a: 0.001, d: 0.06, pan }); },
    ding(pan = 0) { for (const [r, p, d] of [[1, 0.26, 0.5], [1.53, 0.16, 0.36], [2.31, 0.1, 0.24]]) tone({ f0: 1130 * r, f1: 1120 * r, peak: p, a: 0.002, d, pan }); },
    toll() { for (let i = 0; i < 3; i++) this.bell((i - 1) * 0.4, [0.62, 0.74, 0.55][i], i * 0.62); },
    land() { tone({ f0: 90, f1: 22, peak: 1, a: 0.003, d: 0.9 }); air({ f0: 700, f1: 70, q: 0.5, peak: 0.9, a: 0.002, d: 0.7, type: "lowpass" }); this.bell(0, 0.5); },
    rage() { air({ f0: 180, f1: 700, q: 1.2, peak: 0.8, a: 0.3, d: 1.2 }); tone({ f0: 58, f1: 92, peak: 0.8, a: 0.3, d: 1.3, type: "triangle" }); for (let i = 0; i < 5; i++) this.bell(Math.sin(i * 2) * 0.6, 0.6 + (i % 3) * 0.2, 0.15 + i * 0.22); },
    unwind() { for (let i = 0; i < 14; i++) air({ at: i * 0.18, f0: 500 + i * 60, f1: 260, q: 1.6, peak: 0.34, a: 0.04, d: 0.14, pan: Math.sin(i * 1.3) * 0.5 }); for (let i = 0; i < 9; i++) this.bell(Math.sin(i * 2.4) * 0.7, 0.8 + (i % 4) * 0.35, 2.6 + i * 0.16); },
    /* stage 2c */
    puff(pan = 0) { air({ f0: 420, f1: 120, q: 0.7, peak: 0.3, a: 0.004, d: 0.18, pan }); },
    dart(pan = 0) { air({ f0: 2400, f1: 5200, q: 3, peak: 0.3, a: 0.004, d: 0.07, pan }); air({ at: 0.03, f0: 1200, f1: 500, q: 1.2, peak: 0.2, a: 0.004, d: 0.1, pan }); },
    blow(pan = 0) { air({ f0: 700, f1: 1500, q: 5, peak: 0.22, a: 0.4, d: 0.3, pan }); },
    drink() { for (let i = 0; i < 4; i++) tone({ at: i * 0.11, f0: 210 + i * 30, f1: 330 + i * 40, peak: 0.34, a: 0.02, d: 0.07 }); },
    revive() { for (let i = 0; i < 14; i++) air({ at: i * 0.06, f0: 1800 + (i % 2) * 700, f1: 1500, q: 9, peak: 0.24, a: 0.002, d: 0.04 }); tone({ at: 0.5, f0: 70, f1: 140, peak: 0.6, a: 0.1, d: 0.7 }); },
    buy() { for (let i = 0; i < 3; i++) air({ at: i * 0.07, f0: 1900 + i * 500, f1: 900, q: 1.6, peak: 0.3, a: 0.002, d: 0.05 }); for (const [r, p, d] of [[1, 0.2, 0.5], [1.51, 0.12, 0.36], [2.27, 0.07, 0.24]]) tone({ at: 0.24, f0: 1180 * r, f1: 1170 * r, peak: p, a: 0.002, d }); },
    refuse() { for (const at of [0, 0.14]) tone({ at, f0: 150, f1: 110, peak: 0.5, a: 0.006, d: 0.1, type: "triangle" }); },
    empty() { air({ f0: 1300, f1: 600, q: 2, peak: 0.2, a: 0.003, d: 0.09 }); },
    // the priest's chant: three syllables sung by nobody in particular, low, through the two
    // resonances of a mouth that opens and shuts
    chant(k = 0, pan = 0) {
      if (!ready()) return;
      const c = ctx(), t = c.currentTime, base = [98, 110, 87][k % 3];
      [["m", 300, 900, 0.0, 0.12], ["o", 480, 820, 0.12, 0.2], ["i", 310, 2100, 0.34, 0.16]].forEach(([, f1, f2, at, d], i) => {
        const o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner(), a = c.createBiquadFilter(), b = c.createBiquadFilter(), m = c.createGain();
        o.type = "sawtooth"; const f = base * [1, 1.26, 0.94][i]; o.frequency.setValueAtTime(f, t + at); o.frequency.linearRampToValueAtTime(f * 1.04, t + at + d);
        a.type = b.type = "bandpass"; a.frequency.value = f1; a.Q.value = 7; b.frequency.value = f2; b.Q.value = 9; m.gain.value = 0.5;
        p.pan.value = pan; env(g, t + at, 0.62, 0.04, d);
        o.connect(a); o.connect(b); a.connect(g); b.connect(m); m.connect(g); g.connect(p); p.connect(out);
        o.start(t + at); o.stop(t + at + d + 0.1); unplugWhenDone([o], p);
      });
    },
    converted() { for (let i = 0; i < 8; i++) air({ at: i * 0.05, f0: 1200 + i * 420, f1: 1900 + i * 420, q: 10, peak: 0.28, a: 0.008, d: 0.2, pan: Math.sin(i) * 0.5 }); for (let i = 0; i < 2; i++) air({ at: 0.2 + i * 0.13, f0: 700, f1: 1500, q: 2, peak: 0.4, a: 0.03, d: 0.12 }); },
    knockout() { tone({ f0: 200, f1: 40, peak: 1, a: 0.004, d: 0.5 }); air({ f0: 900, f1: 120, q: 0.6, peak: 0.6, a: 0.004, d: 0.4 }); for (let i = 0; i < 7; i++) air({ at: 0.5 + i * 0.16, f0: 3600 + (i % 2) * 900, f1: 3000, q: 14, peak: 0.14, a: 0.01, d: 0.12, pan: Math.sin(i * 1.4) * 0.7 }); tone({ at: 0.42, f0: 520, f1: 120, peak: 0.22, a: 0.02, d: 0.5, type: "triangle" }); },
    /* stage 2d */
    poof(pan = 0) { air({ f0: 1600, f1: 300, q: 0.5, peak: 0.5, a: 0.004, d: 0.3, pan }); for (let i = 0; i < 3; i++) tone({ at: 0.06 + i * 0.09, f0: 130 - i * 20, f1: 60, peak: 0.4, a: 0.003, d: 0.1, pan }); },
    rollup(pan = 0) { for (let i = 0; i < 3; i++) { air({ at: i * 0.14, f0: 260 + i * 90, f1: 420 + i * 90, q: 1.6, peak: 0.34, a: 0.03, d: 0.1, pan }); tone({ at: 0.1 + i * 0.14, f0: 110 + i * 20, f1: 80, peak: 0.4, a: 0.003, d: 0.08, pan }); } },
    ribbit(pan = 0) {
      if (playClip("ribbit", { pan, rate: 0.94 + Math.random() * 0.12, gain: 1.05 })) return;
      for (const at of [0, 0.1]) { tone({ at, f0: 130, f1: 190, peak: 0.34, a: 0.01, d: 0.07, type: "sawtooth", pan }); air({ at, f0: 700, f1: 1100, q: 5, peak: 0.24, a: 0.01, d: 0.07, pan }); }
    },
    hop(pan = 0) {
      if (playClip("hop", { pan, rate: 0.94 + Math.random() * 0.12, gain: 0.9 })) return;
      air({ f0: 300, f1: 800, q: 1.2, peak: 0.16, a: 0.02, d: 0.12, pan });
    },
    taunt(text, kind = "", pan = 0) {
      const key = TAUNT_CLIP[text];
      if (!key || !ready()) return false;
      const now = ctx().currentTime;
      if (now - lastTauntAt < TAUNT_COOLDOWN_S) return false;
      const prof = voiceProfileFor(kind);
      const [lo, hi] = prof.rate;
      const ok = playClip(key, { pan, rate: lo + Math.random() * (hi - lo), gain: 1.15, profile: prof });
      if (ok) lastTauntAt = now;
      return ok;
    },
    bow(pan = 0) { air({ f0: 1200, f1: 2600, q: 6, peak: 0.36, a: 0.25, d: 0.35, pan, rate: 0.7 }); air({ f0: 640, f1: 900, q: 9, peak: 0.3, a: 0.3, d: 0.35, pan, rate: 0.5 }); },
    stroke(pan = 0) { air({ f0: 3600, f1: 900, q: 1.6, peak: 0.44, a: 0.008, d: 0.24, pan }); },
    bones(pan = 0) { for (let i = 0; i < 7; i++) air({ at: i * 0.045, f0: 2200 - i * 160, f1: 1500, q: 12, peak: 0.4, a: 0.001, d: 0.05, pan }); },
    rustle(pan = 0) { for (let i = 0; i < 4; i++) air({ at: i * 0.06, f0: 3200, f1: 1800, q: 0.7, peak: 0.2, a: 0.02, d: 0.1, pan, type: "highpass" }); },
    woo(pan = 0) { air({ f0: 500, f1: 1100, q: 7, peak: 0.3, a: 0.2, d: 0.4, pan }); },
    lamp(pan = 0) { air({ f0: 900, f1: 3800, q: 1.2, peak: 0.4, a: 0.05, d: 0.3, pan }); air({ at: 0.02, f0: 2600, f1: 1800, q: 10, peak: 0.24, a: 0.002, d: 0.08, pan }); },
    ghost() { air({ f0: 300, f1: 1400, q: 3, peak: 0.5, a: 0.5, d: 0.7 }); air({ f0: 240, f1: 900, q: 4, peak: 0.4, a: 0.6, d: 0.7, pan: -0.5 }); tone({ f0: 46, f1: 78, peak: 0.6, a: 0.5, d: 0.6 }); },
    // the fist of a very large ghost on a very large door
    knock(n = 1, of = 4) { const k = n === of ? 1.25 : 1; tone({ f0: 92, f1: 24, peak: 1, a: 0.002, d: 0.6 * k }); tone({ f0: 180, f1: 60, peak: 0.6, a: 0.002, d: 0.14, type: "triangle" }); air({ f0: 1300, f1: 120, q: 0.5, peak: 0.9 * k, a: 0.002, d: 0.4 * k, type: "lowpass" }); },
    ghostheal() { for (let i = 0; i < 12; i++) air({ at: i * 0.045, f0: 1300 + i * 360, f1: 2000 + i * 360, q: 11, peak: 0.28, a: 0.008, d: 0.24, pan: Math.sin(i) * 0.6 }); tone({ at: 0.1, f0: 70, f1: 120, peak: 0.5, a: 0.1, d: 0.7 }); },
    // Chopin's nocturne: a soft broken chord in E flat, high and slow
    nocturne() { [622, 784, 932, 1245, 932].forEach((f, i) => { tone({ at: i * 0.16, f0: f, f1: f * 0.998, peak: 0.16, a: 0.02, d: 0.9, pan: -0.4 + i * 0.2 }); }); air({ f0: 2400, f1: 3200, q: 9, peak: 0.1, a: 0.3, d: 0.8 }); },
    // Bach's pipes: the D minor chord with its octaves (n 0), or one voice of his fugue entering (A, D, F, A)
    pipes(n = 0) {
      const one = (f, at, peak, d) => { for (const [r, p] of [[1, 1], [2, 0.5], [3, 0.22], [4, 0.14]]) tone({ at, f0: f * r, f1: f * r, peak: peak * p, a: 0.05, d }); air({ at, f0: f * 6, f1: f * 6, q: 6, peak: peak * 0.25, a: 0.03, d: 0.2 }); };
      if (!n) { for (const [f, at] of [[73.4, 0], [146.8, 0.04], [174.6, 0.08], [220, 0.12], [293.7, 0.16]]) one(f, at, 0.2, 1.6); return; }
      one([220, 146.8, 174.6, 110][(n - 1) % 4], 0, 0.26, 0.9);
    },
    // Rachmaninoff's three great bells, deep: A flat, G, C
    greatbell(i = 0) { this.bell([-0.3, 0.3, 0][i % 3], [0.6, 0.567, 0.378][i % 3], 0); this.thump(i === 2 ? 1.3 : 0.9); },
    // the carousel: an organ that wants oil, all breath and valves
    organ() { for (let i = 0; i < 10; i++) { air({ at: i * 0.21, f0: 380 + (i % 3) * 170, f1: 420 + (i % 3) * 190, q: 8, peak: 0.4, a: 0.04, d: 0.14, pan: Math.sin(i) * 0.5 }); if (i % 2 === 0) tone({ at: i * 0.21, f0: 80, f1: 60, peak: 0.5, a: 0.005, d: 0.12 }); } },
    whip(pan = 0) { air({ f0: 900, f1: 5200, q: 1.4, peak: 0.5, a: 0.12, d: 0.08, pan }); air({ at: 0.18, f0: 5000, f1: 1200, q: 0.7, peak: 0.6, a: 0.001, d: 0.07, pan, type: "highpass" }); },
    brass(pan = 0) { for (const [r, p, d] of [[1, 0.2, 0.6], [1.47, 0.14, 0.4], [2.63, 0.08, 0.3]]) tone({ f0: 640 * r, f1: 690 * r, peak: p, a: 0.01, d, pan }); air({ f0: 1800, f1: 3400, q: 6, peak: 0.2, a: 0.04, d: 0.2, pan }); },
    rattle() { for (let i = 0; i < 6; i++) air({ at: i * 0.06, f0: 900 + (i % 2) * 400, f1: 600, q: 4, peak: 0.36, a: 0.003, d: 0.05 }); tone({ f0: 70, f1: 120, peak: 0.6, a: 0.2, d: 0.5 }); },
    straw(pan = 0) { air({ f0: 2400, f1: 900, q: 0.5, peak: 0.44, a: 0.05, d: 0.5, pan, type: "highpass" }); },
    thump(k = 1) { tone({ f0: 100, f1: 28, peak: 0.9 * k, a: 0.003, d: 0.4 * k }); air({ f0: 700, f1: 100, q: 0.5, peak: 0.6 * k, a: 0.003, d: 0.3, type: "lowpass" }); },
    pop(pan = 0) { tone({ f0: 260, f1: 620, peak: 0.6, a: 0.002, d: 0.06, pan }); air({ f0: 1800, f1: 500, q: 1, peak: 0.5, a: 0.001, d: 0.08, pan }); },
    twinkle(pan = 0) { for (let i = 0; i < 5; i++) air({ at: i * 0.04, f0: 3600 + i * 500, f1: 4200 + i * 500, q: 10, peak: 0.2, a: 0.004, d: 0.12, pan }); },
    cracker(pan = 0) { tone({ f0: 120, f1: 40, peak: 0.3, a: 0.003, d: 0.4, pan }); for (let i = 0; i < 6; i++) air({ at: 0.05 + i * 0.05, f0: 4200, f1: 2200, q: 1, peak: 0.1, a: 0.001, d: 0.05, pan, type: "highpass" }); },
    sparkle() { for (let i = 0; i < 7; i++) air({ at: 0.3 + i * 0.05, f0: 3000 + i * 420, f1: 3600 + i * 420, q: 11, peak: 0.2, a: 0.004, d: 0.14, pan: Math.sin(i * 1.7) * 0.4 }); },
    coin(i = 0) { air({ f0: 5200 + i * 200, f1: 6400, q: 14, peak: 0.3, a: 0.002, d: 0.12 }); },
  };
  return S;
}
