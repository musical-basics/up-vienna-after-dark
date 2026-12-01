// Metronome click voices — the candidate set the Click Lab compares and the
// shipped metronome picks from (settings.metroClick -> audio.metronome()).
//
// Why these shapes: the original click ("classic") is a 90 ms SQUARE tone at
// 1100/1660 Hz — sustained, harmonic and pitched, sitting right in the piano's
// own top octaves, so on busy passages it reads as "another high note" instead
// of a beat. The other voices each break at least one of those properties on
// purpose: inharmonic partials, noise, or a decay fast enough (19–66 ms) that
// the ear files it as a transient rather than a pitch. This is the set Lionel
// picked in the Click Lab, plus classic — which is the default again by
// request (2026-08-22), the metronome everyone knows the game by.
//
// Every voice is (ctx, t0, accent, out) -> void and must schedule from t0
// (never ctx.currentTime): the game calls these a beat ahead of time, and the
// offline replay exporter renders them in an OfflineAudioContext where
// currentTime does not advance at all.

import { unplugWhenDone } from "./unplug.js";

// ---------------------------------------------------------------- primitives

// short noise burst, reused by most voices. `curve` > 1 decays faster.
function noiseBuf(ctx, secs, curve = 2) {
  const len = Math.max(1, Math.ceil(ctx.sampleRate * secs));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, curve);
  }
  return buf;
}

function noise(ctx, t0, out, { dur, curve = 2, type = "bandpass", freq, Q = 1, gain = 0.3 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf(ctx, dur, curve);
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = Q;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(f); f.connect(g); g.connect(out);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
  unplugWhenDone([src], g);
}

// a struck resonance: exponential decay, no attack ramp — the instant onset is
// what makes it read as a hit rather than a tone
function ping(ctx, t0, out, { freq, dur, gain, type = "sine", detune = 0 }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  if (detune) o.detune.value = detune;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
  o.connect(g); g.connect(out);
  o.start(t0); o.stop(t0 + dur + 0.02);
  unplugWhenDone([o], g);
}

// pitch-swept body: the classic "tick" thump, a drop too fast to hear as pitch
function thump(ctx, t0, out, { from, to, dur, gain, type = "sine" }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t0);
  o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
  o.connect(g); g.connect(out);
  o.start(t0); o.stop(t0 + dur + 0.02);
  unplugWhenDone([o], g);
}

// ------------------------------------------------------------------- voices
// Each entry: { name, desc, beat(ctx,t0,accent,out) }.
//
// Subdivisions play a voice's PLAIN beat — the same click, unaccented — not a
// separate sound. Until 2026-08-22 every voice carried its own hand-designed
// `sub()` tick, quieter and shorter so the felt beat would lead. Two things
// were wrong with that: it was ~2-3x under the beat, which is inaudible the
// moment a piano plays over it, and "Same as metronome" then did not sound
// the same at all (classic's tick was a triangle ping — players heard a
// woodblock they never chose). How far under the beat the off-beats sit is
// now the player's decision, on the `metrosub` mixer bus, and the sub voice
// is picked independently of the beat voice.

export const CLICKS = {
  // Rimshot / cross-stick: noise crack over an inharmonic pair (ratio 1:2.31,
  // deliberately not an octave, so it can never sound like a played note).
  rim: {
    name: "Rimshot",
    desc: "Sharp crack + inharmonic 1:2.31 ping. Percussive and impossible to mistake for a note.",
    beat(ctx, t0, accent, out) {
      const f = accent ? 480 : 400;
      ping(ctx, t0, out, { freq: f, dur: 0.03, gain: accent ? 0.26 : 0.18, type: "triangle" });
      ping(ctx, t0, out, { freq: f * 2.31, dur: 0.02, gain: accent ? 0.2 : 0.13, type: "triangle" });
      noise(ctx, t0, out, { dur: 0.02, curve: 4, freq: 3000, Q: 0.8, gain: accent ? 0.34 : 0.22 });
    },
  },

  // Hi-hat: highpassed noise only. The most "drummer counting you in" option
  // and completely orthogonal to piano timbre.
  hat: {
    name: "Hi-hat",
    desc: "Highpassed noise, 25 ms. Pure cymbal: zero pitch, sits above everything.",
    beat(ctx, t0, accent, out) {
      noise(ctx, t0, out, { dur: accent ? 0.05 : 0.025, curve: accent ? 2.2 : 3, type: "highpass", freq: accent ? 7000 : 8000, Q: 0.7, gain: accent ? 0.34 : 0.2 });
    },
  },

  // Cowbell: two detuned squares through a bandpass, the classic 808 recipe.
  // Loud and unmistakable — good for practising over dense playing.
  cowbell: {
    name: "Cowbell",
    desc: "Two clashing squares (587 + 845 Hz). Metallic and loud, the one you cannot lose.",
    beat(ctx, t0, accent, out) {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 2640;
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      const dur = accent ? 0.09 : 0.055;
      g.gain.setValueAtTime(accent ? 0.34 : 0.22, t0);
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
      bp.connect(g); g.connect(out);
      const oscs = [];
      for (const f of [587, 845]) {
        const o = ctx.createOscillator();
        o.type = "square";
        o.frequency.value = f * (accent ? 1.06 : 1);
        o.connect(bp);
        o.start(t0); o.stop(t0 + dur + 0.02);
        oscs.push(o);
      }
      unplugWhenDone(oscs, g);
    },
  },

  // Triangle/bell: bright inharmonic partials with a longer ring. Musical, but
  // the 1:2.76:5.4 ratios never line up with a played chord.
  bell: {
    name: "Bell",
    desc: "Inharmonic bell partials, 200 ms ring. Musical without matching any chord.",
    beat(ctx, t0, accent, out) {
      const f = accent ? 1720 : 1290;
      const dur = accent ? 0.24 : 0.16;
      ping(ctx, t0, out, { freq: f, dur, gain: accent ? 0.17 : 0.11 });
      ping(ctx, t0, out, { freq: f * 2.76, dur: dur * 0.7, gain: accent ? 0.1 : 0.06 });
      ping(ctx, t0, out, { freq: f * 5.4, dur: dur * 0.4, gain: accent ? 0.05 : 0.03 });
    },
  },

  // Stick clave: two sticks hit together. A single resonant burst around 2.5k
  // with a fast noise attack — very dry, very sharp, no low end at all.
  clave: {
    name: "Clave",
    desc: "Dry stick hit ~2.5 kHz, 30 ms. Sharp attack, no low end, good on laptop speakers.",
    beat(ctx, t0, accent, out) {
      ping(ctx, t0, out, { freq: accent ? 2700 : 2200, dur: accent ? 0.04 : 0.028, gain: accent ? 0.3 : 0.2, type: "triangle" });
      noise(ctx, t0, out, { dur: 0.008, curve: 5, freq: 4200, Q: 0.9, gain: accent ? 0.26 : 0.16 });
    },
  },

  // The original pre-2026-08-21 click, and the default again since
  // 2026-08-22. Kept last in the list only because that is where it was
  // re-added. Caveat that made it lose the default in the first place: it is
  // the one voice here that IS a sustained pitched tone, so it is also the
  // one that can hide under a busy right hand — "rim" is the alternative to
  // point players at when they say they lose the beat.
  classic: {
    name: "Classic",
    desc: "The original 90 ms square tone, 1100/1660 Hz. Pitched and sustained, so it can hide in high piano notes.",
    beat(ctx, t0, accent, out) {
      const o = ctx.createOscillator();
      o.type = "square";
      o.frequency.value = accent ? 1660 : 1100;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(accent ? 0.24 : 0.16, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.09);
      o.connect(g); g.connect(out);
      o.start(t0); o.stop(t0 + 0.14);
      unplugWhenDone([o], g);
    },
  },
};

export const CLICK_KEYS = Object.keys(CLICKS);
export const DEFAULT_CLICK = "classic";

// The subdivision click picks its own voice. "same" (the default) means
// literally the beat's own click, unaccented.
export const SUB_SAME = "same";
export const DEFAULT_SUB_CLICK = SUB_SAME;
export const SUB_CLICK_KEYS = [SUB_SAME, ...CLICK_KEYS];

// resolve a saved setting to a voice, tolerating a stale/removed name
export function clickVoice(name) {
  return CLICKS[name] || CLICKS[DEFAULT_CLICK];
}

// resolve the subdivision voice; `beatName` is what "same" follows. Callers
// play it with beat(..., accent=false, ...) — the off-beat is the same click
// as the beat, and only the volume bus separates them.
export function subVoice(name, beatName) {
  return CLICKS[subVoiceName(name, beatName)];
}

// which voice key the subdivision actually plays. Split out of subVoice()
// because the click bus needs the NAME, not the voice: the make-up gain below
// is per voice, and "same" must be paid the beat voice's gain, not unity.
export function subVoiceName(name, beatName) {
  if (name && name !== SUB_SAME && CLICKS[name]) return name;
  return CLICKS[beatName] ? beatName : DEFAULT_CLICK;
}

// ------------------------------------------------------- click bus loudness
//
// The voices above are hand-designed synths that were never level-matched to
// each other. Measured 2026-08-25 (tools/click_calibrate.mjs): the six PLAIN
// beats spanned 7 dB — classic at -31.1 LKFS down to rim at -38.3 — and every
// one of them peaked 12 to 16 dB below full scale, against a piano whose ff
// chords reach +9 dBFS. That is the whole complaint: half the set is simply
// too quiet to hear under a busy right hand, and none of the set uses the
// headroom it has.
//
// The fix is a per-voice make-up gain into one shared soft-clip ceiling
// (CLICK_STAGE in audio.js), which matches every voice to a target loudness
// and hard-limits the transient so the boost can never clip. The gains cannot
// be derived from the loudness figures — the ceiling is nonlinear, so rim
// needs +17.2 dB of GAIN to gain +11.3 dB of LOUDNESS — so each one is
// bisected against a real offline render by the calibrator. Re-run it after
// adding, removing or reshaping any voice; a voice with no entry falls back
// to unity, which is just the old too-quiet behaviour rather than an error.
//
// Two things measured along the way that constrain this, and would silently
// undo it if changed:
//
//   * The ceiling has to stay BELOW the master output stage's threshold.
//     Matching the voices without a ceiling pushes rim's peak to -1.9 dBFS,
//     which is 6 dB into the master limiter (-8 dBFS, 20:1) — measured, that
//     ducks the piano by 5.5 dB on every beat, a pumping regression far worse
//     than the quiet click. At the shipped -9.9 dBFS ceiling the same test
//     measures 0.17 dB. Raise the ceiling and the metronome starts riding the
//     whole mix down.
//   * A COMPRESSOR is the wrong tool here and was measured and dropped. It
//     costs 6.0 ms of lookahead latency on Blink — on a metronome bus, and
//     only on that bus, that puts every click behind the beat it marks — and
//     because it flattens transients while leaving sustained tones alone it
//     re-widened the spread it was supposed to close, to 8.9 dB. The soft
//     clipper is memoryless: zero latency, and it holds the match at 0.0 dB.
export const CLICK_LEVELS = {
  off: {
    label: "Off (unmatched)",
    note: "What the game played until 2026-08-25: each voice at whatever level it was designed at, 7 dB apart, peaking 12-16 dB down. Kept as the reference to A/B against.",
    gains: null,
  },
  gentle: {
    label: "Gentle (-30 LKFS)",
    note: "Matched, but only +1 to +8 dB. Every accent survives intact (rim +1.6 dB). Pick this if the loud default flattens the accented beat too much.",
    gains: { rim: 3.353, hat: 1.708, cowbell: 2.346, bell: 1.377, clave: 2.44, classic: 1.134 },
  },
  loud: {
    label: "Loud (-27 LKFS)",
    note: "SHIPPED. +4.1 dB (classic) to +11.3 dB (rim), all six landing on one loudness. The cost is accent contrast on the driest voices: rim's accent falls from +4 dB to +0.9, clave's from +5.3 to +3.3 — they hit the ceiling on both the accented and the plain beat.",
    gains: { rim: 7.274, hat: 2.745, cowbell: 3.893, bell: 1.964, clave: 4.149, classic: 1.604 },
  },
  louder: {
    label: "Louder (-24 LKFS)",
    note: "+7 to +14 dB. Audible limiting on the percussive voices (rim needs 28 dB of make-up and its accent is gone), and the tonal ones start to colour. For practising against a genuinely loud piano.",
    gains: { rim: 24.917, hat: 5.529, cowbell: 7.661, bell: 2.938, clave: 9.421, classic: 2.314 },
  },
};

export const CLICK_LEVEL_KEYS = Object.keys(CLICK_LEVELS);
export const DEFAULT_CLICK_LEVEL = "loud";
export const CLICK_LEVEL_KEY = "up-click-level";

export function clickLevelPick() {
  try {
    const v = localStorage.getItem(CLICK_LEVEL_KEY);
    if (v && CLICK_LEVELS[v]) return v;
  } catch { /* private mode */ }
  return DEFAULT_CLICK_LEVEL;
}

// the make-up gain a voice is played at under `level`. Unity for "off" and
// for any voice the calibrator has not been re-run for.
export function clickGain(level, name) {
  const g = CLICK_LEVELS[level]?.gains;
  return (g && g[name]) || 1;
}
