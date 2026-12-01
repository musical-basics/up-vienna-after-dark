// WebAudio piano: Salamander grand samples (pitch-shifted from a sample every
// minor third, five velocity layers crossfaded per strike), synth fallback
// while loading, plus recorded and synthesized game SFX. Piano buses run
// through a gentle presence shelf and a synthesized-IR convolver hall;
// SFX stay dry.

import { clickVoice, subVoice, subVoiceName, clickGain, clickLevelPick,
         CLICK_LEVELS, CLICK_LEVEL_KEY, DEFAULT_CLICK, DEFAULT_SUB_CLICK } from "./clicks.js";
import { joinAudioLease, audioLeaseDebug } from "./tabaudio.js";
import { SAMPLE_RATES } from "./sample-rates.js";
import { SAMPLE_RATES as CFXLITE_RATES, SAMPLE_SET as CFXLITE_SET } from "./sample-rates-cfxlite.js";
import { PIANOS, pianoBase, pianoPick, pianoTone, TONE_DEFAULT } from "./pianos.js";
import { unplugWhenDone } from "./unplug.js";
import { SFX_RECORDINGS, loadSfxRecording } from "./sfx-recordings.js";

// How long an UNRELEASED synth note takes to die. The oscillator voice is
// the fallback the game plays on while the samples decode, and it has no
// natural end of its own, so this is its longest possible ring. A released
// note never reaches it: _fade() stops the partials at the key-up.
const SYNTH_TAIL = 12;
// The two-note knock (chime(), below): how long each note is held before it
// is damped, in ms, and the gap between them.
const CHIME_HOLD_MS = 1100;
const CHIME_GAP_MS = 110;
// The original achievement flourish ends with the lower bell's stop time.
// Reward presentation waits for this complete tail before playing coins.
export const ACHIEVEMENT_SOUND_SECONDS = 0.6;
export const ACHIEVEMENT_PRESENTATION_SECONDS = 3.8;
export const REWARD_GAP_SECONDS = 0.08;

// samples/<name><layer>.mp3 pitched every 3 semitones: A0=21, C1=24 … C8=108
const SAMPLE_MIDIS = [];
const SAMPLE_NAMES = [];
{
  for (let m = 21; m <= 108; m += 3) {
    const pc = m % 12; // 9=A, 0=C, 3=Ds, 6=Fs
    const name = { 9: "A", 0: "C", 3: "Ds", 6: "Fs" }[pc] + (Math.floor(m / 12) - 1);
    SAMPLE_MIDIS.push(m);
    SAMPLE_NAMES.push(name);
  }
}

// Salamander velocity layers shipped (of its 16), soft→loud, and the
// velocity each one is "centered" on for the equal-power crossfade. The
// medium layer loads first so the sampled piano comes up fast; the others
// upgrade the map in place when they arrive, in two stages: v5 + v15 (the
// three-layer piano the game had until 2026-09-11), then v1 + v8 (five). A
// pitch always holds a whole set of 1, 3 or 5 buffers, and sampleVoice reads
// the centers off that count. localStorage["up-piano-layers"] = "3" stops at
// three (the Audio Lab's "Velocity layers" comparison writes it).
const LAYER_FILES = ["v1", "v5", "v8", "v10", "v15"];
const LAYER_CENTERS = { 3: [0.25, 0.6, 0.95], 5: [0.06, 0.25, 0.46, 0.6, 0.95] };
const MED = 3; // index of the first-loaded medium layer (v10)
export const PIANO_LAYERS_KEY = "up-piano-layers";
export const BLEND_KEY = "up-piano-blend";
const blendPick = () => { try { return localStorage.getItem(BLEND_KEY) === "level" ? "level" : "power"; } catch { return "power"; } };
const layersPick = () => { try { return localStorage.getItem(PIANO_LAYERS_KEY) === "3" ? 3 : 5; } catch { return 5; } };
// How many samples fetch + decode at once, and whether this device gets the
// outer velocity layers at all. An iPad or iPhone (Safari reports an iPad as
// a Mac with touch points since iPadOS 13) stays on the medium layer: the
// full set is ~500 MB of decoded PCM, more than a tab is allowed there.
const SAMPLE_CONCURRENCY = 6;
const LIGHT_SAMPLES = typeof navigator !== "undefined" && (
  /iPad|iPhone|iPod|Android/.test(navigator.userAgent)
  || (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1));

// Compact samples (2026-09-11): each piano sample is DECODED at its own rate
// from SAMPLE_RATES (tools/sample_rates.mjs), not at the context's 48 kHz. A
// low note has almost nothing up high even in its strike, and the low notes
// are the longest samples, so a bass note held at 16 or 24 kHz keeps what it
// has in a third or half of the memory: the three layers go from ~460 MiB of
// PCM to ~300, a phone's one layer from ~155 to ~100. The browser resamples at
// playback; every rate was chosen so that stays within -50 dB of the 48 kHz
// buffer a semitone either way. The files on disk are unchanged.
// localStorage["up-sample-rates"] = "off" decodes everything at full rate
// (the Audio Lab's "Sample storage" comparison writes it).
export const COMPACT_KEY = "up-sample-rates";

// Each piano decodes by ITS OWN table (tools/sample_rates.mjs --piano <id>). A
// table is measured on one set's audio, so a piano without one decodes at the
// context's rate, and so does a licensed set whose capture has moved on to a
// version its table was not measured on (SAMPLE_SET names the version).
function rateTable(piano) {
  if (piano === "salamander") return SAMPLE_RATES;
  if (piano === "cfxlite" && PIANOS.cfxlite.remote === CFXLITE_SET) return CFXLITE_RATES;
  return null;
}
const compactPick = () => { try { return localStorage.getItem(COMPACT_KEY) !== "off"; } catch { return true; } };
// decoded size of a buffers Map (midi -> AudioBuffer[]), in MiB
export function sampleMiB(buffers) {
  let bytes = 0;
  for (const layers of buffers?.values() || []) for (const b of layers) bytes += b.length * b.numberOfChannels * 4;
  return Math.round(bytes / 2 ** 20);
}

// spoken-count syllables (samples/voice/): numbers plus the fast fillers —
// "e" (ee), "n" (the clipped "and"), "a" (uh)
const VOICE_SYLLS = ["1", "2", "3", "4", "5", "6", "7", "8", "e", "n", "a"];

// A half-second of 8-bit 8kHz mono silence, looped by _iosPlaybackSession()
// to pull iOS onto the media channel. Built in memory rather than fetched:
// the element has to start inside the gesture that unlocks audio, and a
// network round-trip would land after the gesture is off the stack. Half a
// second rather than a few frames — iOS has been known to drop a loop that
// ends almost as soon as it starts.
function silentWavUrl() {
  const rate = 8000, frames = rate / 2;
  const buf = new ArrayBuffer(44 + frames);
  const v = new DataView(buf);
  const tag = (off, s) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  tag(0, "RIFF"); v.setUint32(4, 36 + frames, true); tag(8, "WAVEfmt ");
  v.setUint32(16, 16, true);      // fmt chunk size
  v.setUint16(20, 1, true);       // PCM
  v.setUint16(22, 1, true);       // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate, true);    // byte rate (1 byte/frame)
  v.setUint16(32, 1, true);       // block align
  v.setUint16(34, 8, true);       // bits per sample
  tag(36, "data"); v.setUint32(40, frames, true);
  new Uint8Array(buf, 44).fill(128); // 8-bit PCM silence is 0x80, not 0
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

// ------------------------------------------------------------ output stage
// The last thing before ctx.destination, and the only place that can stop the
// game clipping. Everything the player is allowed to turn up lands here: per
// voice peak gain is already 1.0 at ff (sampleVoice) and the "Your piano"
// slider goes to 150%, and a chord's strikes are simultaneous so their
// transients sum close to linearly — six ff notes with the slider up arrive
// around +17 dBFS. This stage's whole job is to bring that under 0 dBFS
// without smearing the hammer attack.
//
// The chain that shipped first (threshold -12, ratio 3) left `knee` at its
// 30 dB default, and the knee is measured ABOVE the threshold: the full 3:1
// slope only began at +18 dBFS, so that +17 dBFS chord left the compressor
// around +7.7 dBFS and the device hard-clipped it. That is the crackle, and
// it is a tuning bug, not a missing node.
//
// Two tools, in series:
//   comp — DynamicsCompressorNode, which costs a fixed lookahead pre-delay
//          (~6 ms on the shared Blink/WebKit DSP; the Audio Lab measures the
//          real figure per preset). Handles the sustained level.
//   clip — WaveShaperNode: a memoryless soft saturator that cannot output past
//          `ceil` by construction, which makes hard clipping impossible rather
//          than merely unlikely. Free ONLY at oversample "none" — the lab
//          measured Chrome's up/downsampling filters at 2.7 ms for "2x" and
//          4.0 ms for "4x", which is most of a compressor's lookahead for a
//          curve that is mathematically instantaneous.
//
// One trap while tuning: Blink's DynamicsCompressorKernel applies an AUTOMATIC
// makeup gain of (1/saturate(1))^0.6 — nothing in the Web Audio spec says so
// and there is no parameter for it. Tightening the knee or raising the ratio
// therefore makes QUIET playing louder, not just loud playing quieter: on the
// pp passage the knee fix alone comes out 3.6 dB above the shipped chain with
// no note played any harder. That is why the lab has a transparency passage,
// and why the presets that lean on the saturator instead of the compressor
// leave pp exactly where they found it.
//
// Nothing here touches judging — hits are scored off MIDI timestamps and the
// mic worklet's own backdating, never audio-out — so this is purely the
// key-to-sound feel, already sitting on 10-25 ms of CoreAudio output latency.
//
// Compare and pick in the Audio Lab: web/audio-lab.html (admin -> AUDIO LAB).

// Soft saturator curve: y = x / (1 + |x/ceil|^k)^(1/k). Unity slope at zero,
// so quiet playing passes through untouched, and asymptotic to +/-ceil however
// hard it is driven. `hardness` k sets how late it bends — 4 is a tape-ish
// curve that colours well before the ceiling, 8 is a brickwall with the corner
// rounded off. The table is baked over +/-range because WaveShaperNode CLAMPS
// its input to [-1,1] before indexing the curve: without the 1/range trim in
// front, a +15 dBFS overshoot would just be flattened to the curve's last
// entry, which is a hard clip wearing a soft clipper's name.
function satCurve(range = 1, hardness = 6, ceil = 0.985, n = 8193) {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = ((i / (n - 1)) * 2 - 1) * range;
    c[i] = x / Math.pow(1 + Math.pow(Math.abs(x) / ceil, hardness), 1 / hardness);
  }
  return c;
}

// How much of the synthesized hall (see _hallIR) is mixed back in under the
// piano. The IR is normalized to unit energy, so this IS the wet level in a
// straight line: doubling it is +6 dB of send, and nothing else moves.
//
//   HALL_WET         the game's own room, everywhere.
//   PERFORM_HALL_WET perform mode, played or watched (2026-09-03, Lionel: "a
//                    tiny bit of reverb" on a performance). The SAME hall,
//                    sent a little harder — not a longer tail, which would be
//                    a different room and would smear the judged onsets a
//                    free-form performance is followed by. It is a property of
//                    the RUN, like the silenced stingers and the parked
//                    metronome, so startGame sets it every run and toMenu puts
//                    it back; nothing persists it.
export const HALL_WET = 0.08;
export const PERFORM_HALL_WET = 0.16;

export const OUTPUT_PRESETS = {
  shipped: {
    label: "Shipped (pre-fix)",
    note: "What the game ran until 2026-08-23: threshold -12, ratio 3, and the 30 dB default knee that pushes the real slope out to +18 dBFS. Kept as the reference point — it is the one that clips.",
    comp: { threshold: -12, knee: 30, ratio: 3, attack: 0.003, release: 0.25 },
  },
  knee: {
    label: "Knee fix only",
    note: "One value changed from shipped: knee 30 -> 6, so 3:1 starts where the threshold says it does. Cheapest possible fix; still only 3:1, so the loudest chords stay hot.",
    comp: { threshold: -12, knee: 6, ratio: 3, attack: 0.003, release: 0.25 },
  },
  limiter: {
    label: "Limiter, no clipper",
    note: "A real brickwall: -6 dBFS, 20:1, 2 ms attack. Shows what the compressor alone can do — anything that beats the attack still reaches the DAC.",
    comp: { threshold: -6, knee: 6, ratio: 20, attack: 0.002, release: 0.15 },
  },
  "limiter-clip": {
    label: "Limiter + soft clip",
    note: "The limiter above with the saturator behind it catching its overshoot. Full scale becomes unreachable, and unoversampled the saturator is genuinely free — this measures the same latency as the bare limiter. Was briefly the default; \u201cFast\u201d won the listening test.",
    comp: { threshold: -6, knee: 6, ratio: 20, attack: 0.002, release: 0.15 },
    clip: { range: 4, hardness: 6, ceil: 0.985, oversample: "none" },
  },
  gentle: {
    label: "Gentle + soft clip",
    note: "Musical rather than surgical: 6:1 from -10 with a slow release, leaving the last few dB to the saturator. Least gain-riding, most colour.",
    comp: { threshold: -10, knee: 10, ratio: 6, attack: 0.004, release: 0.22 },
    clip: { range: 4, hardness: 5, ceil: 0.985, oversample: "2x" },
  },
  fast: {
    label: "Fast limiter + clip",
    note: "SHIPPED — chosen by ear in the lab on 2026-08-23. Attack and release as short as the node usefully allows, into a hard-cornered saturator. Nothing escapes it, and on the busy passages (repeated octaves, tremolo) it holds MORE crest than the gentler presets, because catching each strike early beats riding the whole passage down. Costs 3.6 dB of dynamic range: Blink\u2019s hidden makeup gain lifts pp by that much (see the header), which is the one thing to re-check if the game ever sounds flat.",
    comp: { threshold: -8, knee: 3, ratio: 20, attack: 0.0005, release: 0.05 },
    clip: { range: 4, hardness: 8, ceil: 0.985, oversample: "none" },
  },
  "clip-only": {
    label: "Soft clip only (0 ms)",
    note: "No compressor anywhere — the entire output stage is one memoryless curve at oversample \"none\", so it adds literally zero latency and touches no dynamics: loud chords saturate instead of ducking, and pp comes out bit-for-bit where the shipped chain leaves it. The cost is harmonic distortion on the strikes, and aliasing with no oversampling to catch it. Listen before believing the numbers.",
    clip: { range: 6, hardness: 4, ceil: 0.985, oversample: "none" },
  },
  "clip-4x": {
    label: "Limiter + oversampled clip",
    note: "Byte-identical to “Limiter + soft clip” except the saturator runs at 4x, so its distortion products fold back in-band instead of aliasing. Whether that is audible on a piano strike is the only question it answers — the latency column is what it costs.",
    comp: { threshold: -6, knee: 6, ratio: 20, attack: 0.002, release: 0.15 },
    clip: { range: 4, hardness: 6, ceil: 0.985, oversample: "4x" },
  },
  "two-stage": {
    label: "Glue + limiter + clip",
    note: "How a mastering chain does it: a slow 2:1 rides the passage, a fast brickwall catches the strikes, the saturator takes what is left. Most transparent when driven hard — and two compressors means two lookaheads, which the latency column will show.",
    comp: { threshold: -18, knee: 12, ratio: 2, attack: 0.02, release: 0.3 },
    comp2: { threshold: -5, knee: 2, ratio: 20, attack: 0.001, release: 0.1 },
    clip: { range: 4, hardness: 6, ceil: 0.985, oversample: "2x" },
  },
};

export const DEFAULT_OUTPUT = "fast";
export const OUTPUT_KEY = "up-audio-out";

export function outputPick() {
  try {
    const v = localStorage.getItem(OUTPUT_KEY);
    if (v && OUTPUT_PRESETS[v]) return v;
  } catch { /* private mode */ }
  return DEFAULT_OUTPUT;
}

// Build one preset's node chain in any context (live or offline) and hand back
// its ends. Shared so the Audio Lab measures and auditions the exact graph the
// game runs, rather than a copy that can drift from it.
export function buildOutputStage(ctx, name) {
  const p = OUTPUT_PRESETS[name] || OUTPUT_PRESETS[DEFAULT_OUTPUT];
  const head = ctx.createGain();
  head.gain.value = p.pre ?? 1;
  const nodes = [head];
  let node = head;
  const add = (n) => { node.connect(n); node = n; nodes.push(n); };
  for (const cfg of [p.comp, p.comp2]) {
    if (!cfg) continue;
    const c = ctx.createDynamicsCompressor();
    c.threshold.value = cfg.threshold;
    c.knee.value = cfg.knee;
    c.ratio.value = cfg.ratio;
    c.attack.value = cfg.attack;
    c.release.value = cfg.release;
    add(c);
  }
  // make-up sits BEFORE the saturator, never after: a gain node behind the
  // ceiling would hand full scale straight back to the DAC
  if ((p.post ?? 1) !== 1) {
    const g = ctx.createGain();
    g.gain.value = p.post;
    add(g);
  }
  if (p.clip) {
    const range = p.clip.range || 1;
    if (range !== 1) {
      const g = ctx.createGain();
      g.gain.value = 1 / range;
      add(g);
    }
    const ws = ctx.createWaveShaper();
    ws.curve = satCurve(range, p.clip.hardness, p.clip.ceil);
    ws.oversample = p.clip.oversample || "none";
    add(ws);
  }
  return { in: head, out: node, nodes };
}

// ------------------------------------------------------------- click bus
//
// The metronome's own limiter, one per metronome bus. It is a single
// WaveShaper — no compressor — and it sits INSIDE the volume slider, so the
// slider stays a clean level control and the ceiling is the same wherever the
// player sets it.
//
// Why a bare soft clipper. The job is to let a per-voice make-up gain (see
// CLICK_LEVELS in clicks.js) push six unevenly-designed clicks onto one
// loudness without any of them clipping, on a bus where latency is the whole
// point. A DynamicsCompressorNode costs 6.0 ms of lookahead here — measured,
// the same 6.0 ms the Audio Lab measures on the master stage — and on the
// master stage that is free because it delays everything equally, while on
// this bus it would delay ONLY the click, putting the beat marker behind the
// beat it marks. The WaveShaper is memoryless: 0.0 ms, on every browser, with
// no per-engine lookahead to compensate for.
//
// `ceil` is the number that matters and it is deliberately low. -9.9 dBFS
// keeps the loudest click just under the master output stage's -8 dBFS
// threshold, so the metronome never rides the piano down; the same graph with
// the ceiling opened up to full scale measures 5.5 dB of ducking on every
// beat. `range` is the usual 1/range trim in front, because WaveShaperNode
// clamps its input to [-1,1] before indexing the curve and rim arrives 17 dB
// hot (see satCurve's header).
export const CLICK_STAGE = { range: 4, hardness: 8, ceil: 0.32 };

export function buildClickStage(ctx) {
  const trim = ctx.createGain();
  trim.gain.value = 1 / CLICK_STAGE.range;
  const ws = ctx.createWaveShaper();
  ws.curve = satCurve(CLICK_STAGE.range, CLICK_STAGE.hardness, CLICK_STAGE.ceil);
  ws.oversample = "none";
  trim.connect(ws);
  return { in: trim, out: ws, nodes: [trim, ws] };
}

// the master gain's shipped level; the player's master slider scales it
const MASTER_GAIN = 0.9;

// A fixed trim per bus, multiplied into the slider's value (so "100%" is not
// necessarily unity gain). `player` — the notes the human actually triggers —
// sits +2 dB above everything else by decision (2026-09-04, Lionel): the piano
// under your own fingers was quiet against the demo/ghost hand and the effects
// at the same slider position. The DEMO bus is deliberately not lifted: it is
// the reference the player plays against, and moving both would move nothing.
// It is a gain on the bus, before the master and the output stage, so a heavy
// chord reaches the limiter 2 dB hotter — that is the cost of the lift.
const BUS_TRIM = { player: 10 ** (2 / 20) };
const busTrim = (name) => BUS_TRIM[name] ?? 1;

export class Audio_ {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.active = new Map(); // pitch -> voice
    this.pedalDown = false;
    this.sustained = new Set(); // voices released while the pedal was down
    this.buffers = null;     // midi -> AudioBuffer[] (soft→loud) once loaded
    this._chimeTimers = [];  // pending releases of the two-note knock (chime())
    this.loading = false;
    // decode each sample at its SAMPLE_RATES rate (see COMPACT_KEY). Settable
    // before ensure(); the Audio Lab loads one set each way to compare them.
    this.compactSamples = compactPick();
    // Which piano, as a base URL. Every set uses the same 30 pitches and five
    // layer names (pianos.js), so pointing this at another folder is the whole
    // of what swapping pianos costs. The player's pick is read at CONSTRUCTION,
    // because changing it mid-session would mean re-decoding half a gigabyte —
    // the Settings row says to reload, like the storage and layer switches.
    // NB each piano decodes by its own table (rateTable), measured on its own
    // audio; a set with no table is decoded at full rate.
    // How two velocity layers are mixed: "power" is the equal-power crossfade
    // the game has always used, "level" normalises them first so the blend is of
    // timbre rather than of level (see sampleVoice). Per browser while it is
    // being judged; the Audio Lab's "Velocity blend" comparison writes it.
    this.blend = blendPick();
    this.piano = pianoPick();
    this.sampleBase = pianoBase(this.piano);
    this.tone = pianoTone(this.piano);
    // how many velocity layers a desktop builds up to, 5 or 3 (PIANO_LAYERS_KEY)
    this.pianoLayers = layersPick();
    this._decoders = new Map(); // rate -> OfflineAudioContext used only to decode
    this.voiceBufs = null;   // syllable -> AudioBuffer once loaded
    this.voiceLoading = false;
    this.voiceFailed = false;
    // per-bus mix (0..1.5, 1 = the original level — the sliders allow a
    // boost to 150%). Set before ensure() from saved settings; applied live
    // once the graph exists.
    // EVERY bus ensure() builds must be keyed here: setMix() refuses a name
    // it does not know, so a bus missing from this map has a slider that
    // silently does nothing (duelnote / duelmus were missing from 2026-08-26
    // to 2026-09-01 — the Theory Duel music slider never worked, and the
    // score played at 1.0 under a "0.6 default" nobody heard).
    this.mix = { player: 1, demo: 1, metro: 1, metrosub: 1, count: 1, sfx: 1, duelnote: 1, duelmus: 1 };
    // Does the game VOICE the keys the human plays? (2026-09-12, the Game
    // piano switch: a VST at the piano was doubled by the game's own.) It is
    // a FACTOR on the player bus, not a level of its own, so `mix.player`
    // always holds what the Your piano slider says — which is what lets the
    // slider keep its place while the switch is off, and what lets a COPY of
    // this mix (the replay exporter's offline instance) render the piano at
    // that level instead of inheriting a listening preference, exactly as it
    // already declines to inherit masterVol.
    this.pianoSound = true;
    // the MASTER level (0..1) over every bus at once — the pause menu's one
    // knob (2026-09-01). It scales the master gain's shipped 0.9, sits BEFORE
    // the output stage (so a quiet master is quiet, not a differently-limited
    // one), and the exporter leaves it at 1: it is a listening level, not
    // part of the player's chain.
    this.masterVol = 1;
    // 0 while ANOTHER tab of this origin holds the audio lease (tabaudio.js).
    // Web MIDI reaches every tab at once, so five open tabs stacked five
    // pianos on one note; only the tab you are looking at sounds now. It is
    // a third factor on the master gain, kept apart from masterVol so the
    // player's own knob is never overwritten by the lease and back again.
    this.leaseGain = 1;
    // which metronome click voice to use (see clicks.js). Settable before
    // ensure(); the exporter copies it so replays render the player's choice.
    this.click = DEFAULT_CLICK;
    // the subdivision click's own voice, picked independently of the beat's
    // ("same" = follow this.click). Its level is the `metrosub` bus, not a
    // fixed fraction of the beat — subdivisions are a first-class metronome.
    // how hard the click bus is driven into its ceiling (see CLICK_LEVELS).
    // Read from localStorage so the Click Lab can A/B it without a setting.
    this.clickLevel = clickLevelPick();
    this.subClick = DEFAULT_SUB_CLICK;
    this.bus = null;
    // which master output stage to run (see OUTPUT_PRESETS). Settable before
    // ensure(); the Audio Lab writes the player's pick to localStorage and the
    // exporter copies it so a rendered replay gets the same chain.
    this.outputPreset = outputPick();
    this._outNodes = null;
    // wet level of the piano's hall (HALL_WET / PERFORM_HALL_WET). Settable
    // before ensure(); setHall() moves it live. The exporter does NOT copy it:
    // a rendered replay is not a mode, and it should sound like the game's own
    // room whatever run happened to be on screen last.
    this.hallWet = HALL_WET;
    this._wet = null;
    // mic input listens through this: whenever the app plays a percussive,
    // on-grid sound (metronome, subdivision, spoken count) the phone mic
    // WILL hear it, and a loud click landing on a beat raises the detector's
    // onset threshold at the exact moment a note is expected. onSfx(when,dur)
    // — audio-clock seconds — lets mic.js tell the worklet to ignore onsets
    // in that window. Only the on-beat clicks arm it (see _sfxAt callers);
    // rare off-grid SFX aren't worth the suppressed-note risk.
    this.onSfx = null;
  }

  // ping the mic-suppression hook with an audio-clock window
  _sfxAt(when, dur = 0.05) {
    this.onSfx?.(when || (this.ctx ? this.ctx.currentTime : 0), dur);
  }

  // ctx override: the replay video exporter binds a second instance to an
  // OfflineAudioContext (sharing this instance's decoded buffers) so the
  // exact same voice/SFX code renders the exported soundtrack.
  ensure(ctx = null) {
    if (this.ctx) return;
    this.ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    this.master = this.ctx.createGain();
    this.master.gain.value = MASTER_GAIN * this.masterVol * this.leaseGain;
    // Five mixer buses under master, each with its own volume slider in
    // Settings → Sound. `player` is what the human plays (MIDI keyboard or
    // on-screen keys); `demo` is every note the game plays for you (guide
    // track, the non-judged hand, the autoplay bot); `metro` is the
    // metronome and its subdivision clicks — including the count-in click;
    // `count` is the spoken count voice; `sfx` is every game sound effect
    // (combo breaker, miss thud, hold chime, milestones, applause, fanfare)
    // so a player who finds the combo-break womp harsh can turn it down
    // without touching the piano or the metronome.
    // Piano tone chain: player+demo run through a gentle presence shelf
    // (the samples read a touch dark after MP3 + the per-note lowpass) and
    // feed a synthesized-IR convolver hall so the piano sits in a space.
    // Metronome, count and SFX stay bone dry — a smeared click is useless.
    // Per-piano tone (pianos.js): a low shelf for body in front of the presence
    // shelf the chain has always had. Both are flat at the defaults, so a piano
    // without a tone of its own sounds exactly as it did.
    // The piano's own level into the tone shelves and the master limiter. A
    // boost that the ear does not read as loudness still costs headroom, and
    // the limiter pays for it by ducking everything — so this is the knob that
    // buys presence back rather than turning the boost down.
    const trim = this.ctx.createGain();
    trim.gain.value = Math.pow(10, (this.tone.gainDb || 0) / 20);
    this._trim = trim;
    const bass = this.ctx.createBiquadFilter();
    bass.type = "lowshelf";
    bass.frequency.value = this.tone.bassHz;
    bass.gain.value = this.tone.bassDb;
    this._bass = bass;
    const shelf = this.ctx.createBiquadFilter();
    shelf.type = "highshelf";
    shelf.frequency.value = 6500;
    shelf.gain.value = 2.5 + this.tone.trebleDb;
    this._treble = shelf;
    trim.connect(bass);
    bass.connect(shelf);
    shelf.connect(this.master);
    const verb = this.ctx.createConvolver();
    verb.buffer = this._hallIR();
    const wet = this.ctx.createGain();
    wet.gain.value = this.hallWet;
    this._wet = wet;
    shelf.connect(verb);
    verb.connect(wet);
    wet.connect(this.master);
    // duelnote / duelmus are Theory Duel's (web/js/theory/sound.js): the
    // recognised pattern played on this piano, and its five-layer score.
    // Its own buses so the main game's ghost-hand slider cannot silence
    // it; duelnote takes the piano shelf + reverb like player/demo.
    this.bus = {};
    for (const k of ["player", "demo", "metro", "metrosub", "count", "sfx", "duelnote", "duelmus"]) {
      const g = this.ctx.createGain();
      g.gain.value = this._busGain(k);
      g.connect(k === "player" || k === "demo" || k === "duelnote" ? trim : this.master);
      this.bus[k] = g;
    }
    // Click limiter per metronome bus, between the voices and the slider.
    // Both buses get their own: they carry different clicks at different
    // levels, and one shared ceiling would let a loud beat duck its own
    // off-beats.
    this.clickStage = {};
    for (const k of ["metro", "metrosub"]) {
      const st = buildClickStage(this.ctx);
      st.out.connect(this.bus[k]);
      this.clickStage[k] = st;
    }
    this._wireOutput();
    // Only a REAL context votes: the replay exporter binds a second instance
    // to an OfflineAudioContext, and silencing that would render a silent
    // video with nothing on screen to say why.
    if (!ctx) {
      joinAudioLease((on) => this._lease(on));
      // Warm the short recordings alongside the piano; a cold first event
      // still waits for its own clip. Offline callers await only their cues.
      this.preloadSfx().catch(error => console.warn(error.message));
    }
    this.preloadSamples();
  }

  // lazy: only sessions that actually use count mode pay for these, and a
  // failure is remembered — ensure()/voiceCount run per note, so a retry
  // here would refetch all 11 clips on every keypress
  async preloadVoice() {
    if (this.voiceLoading || this.voiceBufs || this.voiceFailed) return;
    this.ensure();
    this.voiceLoading = true;
    try {
      const bufs = new Map();
      await Promise.all(VOICE_SYLLS.map(async (s) => {
        const res = await fetch(`samples/voice/${s}.mp3`);
        if (!res.ok) throw new Error(s);
        bufs.set(s, await this.ctx.decodeAudioData(await res.arrayBuffer()));
      }));
      this.voiceBufs = bufs;
    } catch (e) {
      this.voiceFailed = true;
      console.warn("count voice unavailable:", e.message);
    } finally {
      this.voiceLoading = false;
    }
  }

  async preloadSamples() {
    if (this.loading || this.buffers) return;
    // A graphics-heavy mode can opt into the same one-layer piano as mobile.
    const light = LIGHT_SAMPLES || this.lightSamples === true;
    this.loading = true;
    // how much of the first layer has decoded, 0..1: a run waits for it and
    // shows it (js/loadgate.js, the run gate in main.js)
    this.sampleProgress = 0;
    const t0 = performance.now();
    try {
      const med = await this._fetchLayer(LAYER_FILES[MED], (n, of) => { this.sampleProgress = n / of; });
      if (!med.bufs.size) throw new Error("no sample decoded (" + (med.missing[0] || "?") + ")");
      // Whatever decoded plays: a pitch whose file failed is served by the
      // nearest sample that did arrive (sampleVoice picks among the keys of
      // this Map, never the full SAMPLE_MIDIS list). Before 2026-09-02 one
      // failed decode out of thirty threw the whole layer away and the game
      // stayed on the synth for the rest of the session — the "glitchy SFX
      // piano" an iPad player reported.
      this.buffers = new Map([...med.bufs].map(([m, b]) => [m, [b]]));
      this.levels = new Map([...med.bufs].map(([m, b]) => [m, [this._strikeLevel(b)]]));
      this.sampleStatus = { ok: med.bufs.size, missing: med.missing, layers: 1, light,
                            ms: Math.round(performance.now() - t0) };
      this.sampleStatus.compact = this.compactSamples;
      this.sampleStatus.piano = this.piano;
      this.sampleStatus.mib = sampleMiB(this.buffers);
      console.log("piano samples loaded", this.sampleStatus);
      this.onSamples?.(this.sampleStatus);
      // the other velocity layers arrive in the background; the Map is
      // upgraded in place, so the exporter's shared reference sees them too.
      // A phone or tablet keeps the single layer: the full set of stereo
      // samples decodes to hundreds of MB of PCM, which is what a tab gets
      // killed for on iOS, and the medium layer under the filter is the sound
      // the game had while loading anyway.
      if (light) return;
      this._upgradeLayers();
    } catch (e) {
      this.sampleStatus = { ok: 0, error: e.message, ms: Math.round(performance.now() - t0), light };
      console.warn("sampled piano unavailable, using synth:", e.message);
      this.onSamples?.(this.sampleStatus);
    } finally {
      this.loading = false;
      this.sampleProgress = 1;
    }
  }

  // The outer layers, one stage after the other so the decode spike stays two
  // layers wide and a stage that fails leaves the one before it playing. A
  // pitch is upgraded only where every file of the stage arrived, so it always
  // holds a whole set; a pitch whose v1 or v8 failed stays on three layers
  // while its neighbours have five, which sampleVoice handles by count.
  async _upgradeLayers() {
    const status = (layers, n) => {
      this.sampleStatus.layers = layers;
      this.sampleStatus.upgraded = n;
      this.sampleStatus.mib = sampleMiB(this.buffers);
      console.log(`piano velocity layers: ${layers} on ${n} pitches, ${this.sampleStatus.mib} MiB decoded`);
    };
    try {
      const [v5, v15] = await Promise.all([this._fetchLayer("v5"), this._fetchLayer("v15")]);
      let n = 0;
      for (const [m, set] of this.buffers) {
        if (set.length === 1 && v5.bufs.has(m) && v15.bufs.has(m)) {
          this.buffers.set(m, [v5.bufs.get(m), set[0], v15.bufs.get(m)]);
          this.levels.set(m, [this._strikeLevel(v5.bufs.get(m)), this.levels.get(m)[0], this._strikeLevel(v15.bufs.get(m))]);
          n++;
        }
      }
      status(n ? 3 : 1, n);
      if (!n || this.pianoLayers < 5) return;
      const [v1, v8] = await Promise.all([this._fetchLayer("v1"), this._fetchLayer("v8")]);
      let k = 0;
      for (const [m, set] of this.buffers) {
        if (set.length === 3 && v1.bufs.has(m) && v8.bufs.has(m)) {
          const L = this.levels.get(m);
          this.buffers.set(m, [v1.bufs.get(m), set[0], v8.bufs.get(m), set[1], set[2]]);
          this.levels.set(m, [this._strikeLevel(v1.bufs.get(m)), L[0], this._strikeLevel(v8.bufs.get(m)), L[1], L[2]]);
          k++;
        }
      }
      if (k) status(5, k);
    } catch (e) {
      console.warn("velocity layers unavailable, keeping what loaded:", e.message);
    }
  }

  // One layer: every sample fetched and decoded a few at a time (a burst of
  // thirty parallel decodes is a memory spike a tablet does not survive),
  // each failure retried once, and the result is whatever arrived plus the
  // names that did not — never all-or-nothing.
  async _fetchLayer(layer, onOne = null) {
    const bufs = new Map();
    const missing = [];
    const one = async (i) => {
      const res = await fetch(`${this.sampleBase}${SAMPLE_NAMES[i]}${layer}.mp3`);
      if (!res.ok) throw new Error("HTTP " + res.status);
      bufs.set(SAMPLE_MIDIS[i], await this._decodeSample(SAMPLE_NAMES[i] + layer, await res.arrayBuffer()));
      onOne?.(bufs.size, SAMPLE_MIDIS.length);
    };
    const jobs = SAMPLE_MIDIS.map((_, i) => i);
    const failed = [];
    const worker = async () => {
      let i;
      while ((i = jobs.shift()) != null) {
        try { await one(i); } catch (e) { failed.push([i, e]); }
      }
    };
    await Promise.all(Array.from({ length: SAMPLE_CONCURRENCY }, worker));
    for (const [i, e0] of failed) {
      try { await one(i); }
      catch (e) { missing.push(`${SAMPLE_NAMES[i]}${layer}: ${(e || e0)?.message || e0?.message || "decode failed"}`); }
    }
    return { bufs, missing };
  }

  // The peak of a buffer's first half second — the strike, which is what a
  // velocity layer IS. Measured once per decode (24k samples a file, nothing),
  // and it is what lets sampleVoice blend two layers by TIMBRE rather than
  // letting the louder one win. Sampled every 4th frame: a piano attack is not
  // a single sample spike and 4x is inaudible in the answer.
  _strikeLevel(buf) {
    const n = Math.min(buf.length, Math.round(buf.sampleRate * 0.5));
    let pk = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < n; i += 4) { const a = d[i] < 0 ? -d[i] : d[i]; if (a > pk) pk = a; }
    }
    return pk || 1e-4;
  }

  // decodeAudioData always resamples to its OWN context's rate, so a sample
  // is decoded through an OfflineAudioContext at the rate SAMPLE_RATES gives
  // it (one per rate, reused) and played by the real context, which resamples
  // it on the way out; AudioBuffers are not tied to the context that made
  // them. Never above the context's rate (nothing to save), and any failure
  // (no OfflineAudioContext, a rate the browser refuses) falls back to the
  // context's own decode. decodeAudioData detaches its ArrayBuffer, so the
  // compact attempt gets a copy and the fallback still has the bytes.
  async _decodeSample(name, bytes) {
    const rate = this.compactSamples ? rateTable(this.piano)?.[name] || 0 : 0;
    if (rate && rate < this.ctx.sampleRate && typeof OfflineAudioContext !== "undefined") {
      try {
        let dec = this._decoders.get(rate);
        if (!dec) this._decoders.set(rate, dec = new OfflineAudioContext(2, 1, rate));
        return await dec.decodeAudioData(bytes.slice(0));
      } catch { /* the context's own decode below */ }
    }
    return this.ctx.decodeAudioData(bytes);
  }

  // small-hall impulse response, synthesized: ~10ms predelay, then lowpass-
  // filtered noise decaying over ~1.8s, normalized to unit energy so the wet
  // gain is a predictable mix level. Zero download; each context (live or
  // offline export) builds its own.
  _hallIR() {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * 1.8);
    const pre = Math.floor(rate * 0.01);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0, energy = 0;
      for (let i = pre; i < len; i++) {
        const env = Math.pow(1 - (i - pre) / (len - pre), 2.6);
        lp += ((Math.random() * 2 - 1) - lp) * 0.3;
        d[i] = lp * env;
        energy += d[i] * d[i];
      }
      const s = 1 / Math.sqrt(energy);
      for (let i = pre; i < len; i++) d[i] *= s;
    }
    return buf;
  }

  now() { return this.ctx ? this.ctx.currentTime : 0; }

  resume() {
    this.ensure();
    this._asleep = false;
    if (this.ctx.state === "suspended") this.ctx.resume();
    this._iosPlaybackSession();
  }

  // iOS routes a bare AudioContext to the RINGER channel, so the phone's
  // physical mute switch silences the entire game — piano, metronome,
  // replays, SFX — while the page looks perfectly alive. Two escapes, both
  // wired up because neither covers every iOS version in the wild:
  //
  //  1. navigator.audioSession.type = "playback" (Safari 16.4+) declares the
  //     page a media player, and the mute switch doesn't silence media.
  //  2. a silent looping <audio> element kept playing (older iOS): an active
  //     media element is itself enough to move the page to the media channel.
  //
  // Both have to be armed from a user gesture, which is exactly where
  // resume() is called from. One-shot on success; a rejected play() (a
  // browser that still wants a gesture) clears the flag so the next gesture
  // retries. Desktop browsers no-op through this harmlessly.
  //
  // Mic input is the one caller that must NOT get plain "playback": that
  // type is output-only and shuts recording down, so mic.js flips
  // micSession while it holds the stream (see setMicSession).
  _iosPlaybackSession() {
    if (this._sessionArmed) return;
    this._sessionArmed = true;
    this._applySessionType();
    try {
      const el = this._silentEl || new Audio(silentWavUrl());
      el.loop = true;
      el.playsInline = true;
      el.volume = 0.001; // not 0 — iOS treats a muted element as no playback
      this._silentEl = el;
      el.play().catch(() => { this._sessionArmed = false; });
    } catch { this._sessionArmed = false; }
  }

  // "play-and-record" while the mic holds a stream, "playback" otherwise.
  // Both keep the game off the ringer channel; only the recording variant
  // leaves the input side open, and it costs a little output latency and
  // (on some devices) the louder speaker, so it isn't the default.
  _applySessionType() {
    try {
      if (navigator.audioSession) {
        navigator.audioSession.type = this._micSession ? "play-and-record" : "playback";
      }
    } catch { /* unsupported — the silent element still gets us off the ringer */ }
  }

  // mic.js calls this around getUserMedia so the session type follows the
  // stream's lifetime.
  setMicSession(on) {
    this._micSession = !!on;
    if (this._sessionArmed) this._applySessionType();
  }

  // Background-tab power saving (main.js drives these on visibilitychange).
  // A hidden tab can't render a frame, but its AudioContext keeps a realtime
  // render thread and a CoreAudio output stream alive — several idle
  // Ultimate Pianist tabs = several live audio streams, enough to make other
  // tabs stutter. sleep() parks the context; any note/pedal (resume()) or
  // the tab coming back (wake()) un-parks it. No-ops before ensure().
  // The silent iOS session element rides along: left playing, a hidden tab
  // keeps a media element alive (and on iOS, the lock-screen "now playing"
  // controls with it). Pausing needs no gesture; wake()'s play() is resuming
  // an element the user already started, which iOS allows.
  sleep() {
    this.stopSfx();
    if (!this.ctx || this.ctx.state !== "running") return;
    this._asleep = true;
    this.ctx.suspend();
    this._silentEl?.pause();
  }
  wake() {
    if (!this._asleep) return;
    this._asleep = false;
    if (this.ctx.state === "suspended") this.ctx.resume();
    this._silentEl?.play().catch(() => { this._sessionArmed = false; });
  }

  // volume slider -> bus gain. Safe before ensure(): the value is remembered
  // and applied when the graph is built. Ramped, not stepped, so dragging the
  // slider over a ringing chord doesn't click.
  setMix(name, v) {
    if (!(name in this.mix)) return;
    v = Math.max(0, Math.min(1.5, +v || 0));
    this.mix[name] = v;
    if (name === "sfx" && !v) this.stopSfx();
    this._applyMix(name);
  }

  // what a bus should sit at: its slider level, its fixed trim, and — for the
  // player bus alone — the game-piano switch
  _busGain(name) {
    return (this.mix[name] ?? 1) * busTrim(name)
      * (name === "player" && !this.pianoSound ? 0 : 1);
  }
  _applyMix(name) {
    const g = this.bus?.[name];
    if (!g) return;
    const t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(this._busGain(name), t + 0.03);
  }

  // The game-piano switch (settings-page.js setPianoSound is the one writer).
  // Off silences the keys the human plays — in a run, at the Rotunda's grand
  // and noodling on the menu — while the demo bus, which carries every note
  // the game plays FOR them (the guide track, the ghost hand, an autoplay
  // listen, a replay), goes on sounding.
  setPianoSound(on) {
    this.pianoSound = on !== false;
    this._applyMix("player");
  }

  setMixAll(m) { for (const k in this.mix) if (k in (m || {})) this.setMix(k, m[k]); }

  // how wet the piano's hall is (HALL_WET / PERFORM_HALL_WET). Safe before
  // ensure(): the value is remembered and the node is built with it. Ramped
  // over a third of a second rather than the sliders' 30 ms — this moves
  // between runs, not under a dragging finger, and a reverb send that snaps
  // makes the tail of whatever is still ringing jump.
  setHall(v) {
    v = Math.max(0, Math.min(1, +v)); if (Number.isNaN(v)) v = HALL_WET;
    this.hallWet = v;
    const g = this._wet;
    if (!g) return;
    const t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(v, t + 0.3);
  }

  // what this tab thinks the room of tabs looks like — temp/pw/e2e-tabaudio.js
  leaseDebug() { return audioLeaseDebug(); }

  // the cross-tab lease moved (tabaudio.js): this tab is now the one that
  // sounds, or is not. Ramped over 60 ms rather than switched, so handing the
  // lease over under a ringing chord does not click; not suspend(), because a
  // muted tab must keep its clock — the player may be playing in it a moment
  // from now, and ctx.currentTime is what the run schedules against.
  _lease(on) {
    if (!on) this.stopSfx();
    const g = on ? 1 : 0;
    if (g === this.leaseGain) return;
    this.leaseGain = g;
    const n = this.master;
    if (!n) return;
    const t = this.ctx.currentTime;
    n.gain.cancelScheduledValues(t);
    n.gain.setValueAtTime(n.gain.value, t);
    n.gain.linearRampToValueAtTime(MASTER_GAIN * this.masterVol * g, t + 0.06);
  }

  // master level 0..1 over everything. Safe before ensure(); ramped like the
  // bus sliders so a drag over a ringing chord does not click.
  setMaster(v) {
    v = Math.max(0, Math.min(1, +v)); if (Number.isNaN(v)) v = 1;
    this.masterVol = v;
    if (!v) this.stopSfx();
    const g = this.master;
    if (!g) return;
    const t = this.ctx.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(MASTER_GAIN * v * this.leaseGain, t + 0.03);
  }

  // swap the master output stage live, so the Audio Lab can A/B presets under
  // a ringing chord. Safe before ensure(): the name is remembered and built
  // when the graph appears.
  // persist=false is for auditioning: the Audio Lab swaps presets constantly
  // while you listen, and only the explicit "use this" button should decide
  // what the game boots with.
  setOutput(name, persist = true) {
    if (!OUTPUT_PRESETS[name]) return;
    this.outputPreset = name;
    if (persist) { try { localStorage.setItem(OUTPUT_KEY, name); } catch { /* private mode */ } }
    if (this.ctx) this._wireOutput();
  }

  _wireOutput() {
    try { this.master.disconnect(); } catch { /* never connected yet */ }
    for (const n of this._outNodes || []) { try { n.disconnect(); } catch { /* already gone */ } }
    const st = buildOutputStage(this.ctx, this.outputPreset);
    this.master.connect(st.in);
    st.out.connect(this.ctx.destination);
    this._outNodes = st.nodes;
  }

  _out(bus) { return this.bus?.[bus] || this.master; }

  // The node a click voice must be handed as its `out`. It carries that
  // voice's own make-up gain (per voice, because the voices are 7 dB apart)
  // and feeds the bus's ceiling. On level "off" it is a plain unity gain
  // straight into the bus — exactly what the game did before 2026-08-25.
  //
  // Public because the Click Lab auditions voices directly rather than through
  // metronome(): it has to hear the shipped bus, not a bypass of it.
  //
  // ONE per voice, bus and level, made once and reused. It was a fresh gain per
  // click, and each stayed wired to the ceiling after its click was over: one
  // more node in the render every beat for the rest of the session (unplug.js).
  // The stage is built once in ensure(), so a cached gain never points at a
  // stage that has gone; a level change simply keys a new one.
  clickIn(name, bus = "metro") {
    this.ensure();
    const key = `${bus}|${name}|${this.clickLevel}`;
    const had = this._clickIns?.get(key);
    if (had) return had;
    const g = this.ctx.createGain();
    g.gain.value = clickGain(this.clickLevel, name);
    const stage = this.clickLevel === "off" ? null : this.clickStage?.[bus];
    g.connect(stage ? stage.in : this._out(bus));
    (this._clickIns ||= new Map()).set(key, g);
    return g;
  }

  // Switch the click bus's drive. Nothing needs rewiring — the ceiling is the
  // same graph for every level and only the per-voice make-up changes — so
  // this takes effect on the very next click.
  setClickLevel(name) {
    if (!CLICK_LEVELS[name]) return;
    this.clickLevel = name;
    try { localStorage.setItem(CLICK_LEVEL_KEY, name); } catch { /* private mode */ }
  }

  // ------------------------------------------------------------- piano voice
  // bus: "player" (the human's own notes) or "demo" (guide / ghost hand /
  // autoplay bot). Release only touches the voice's own gain node, which is
  // already wired to its bus, so noteOff/pedal need no bus argument.
  // `gain` is an extra multiplier on the voice (the Composer's Desk plays
  // with a wider dynamic curve than the game's; see compose.js deskGain)
  noteOn(pitch, vel = 0.8, bus = "player", gain = 1) {
    this.ensure();
    // re-strike: the old voice normally dies instantly, but with the pedal
    // down its string is still ringing — let it decay under the new strike
    const prev = this.active.get(pitch);
    if (prev) {
      this.active.delete(pitch);
      if (this.pedalDown) this.sustained.add(prev);
      else this._fade(prev, true);
    }
    if (this.buffers && this.pianoVoice !== "synth") {
      this.sampleVoice(pitch, vel, bus, gain);
      return;
    }
    this.synthVoice(pitch, vel, bus, gain);
  }

  // The page's piano sound: "grand" (the sampled Salamander, default) or
  // "synth" (the oscillator piano that is otherwise only the loading
  // fallback). An aged/out-of-tune grand is not a third voice here — that is
  // the detune() hook the walking pianos already use (cents of spread).
  // Set by the Composer's Desk picker; the game itself never sets it.
  setPianoVoice(name) { this.pianoVoice = name === "synth" ? "synth" : "grand"; }

  // The walking piano's tuning (vienna.js): `this.detune()` answers in cents
  // of spread. Each string is off by its own fixed share of it, some flat and
  // some sharp, so a neglected piano sounds sour rather than transposed. Pure
  // playback: judging never reads audio.
  _detuneRate(pitch) {
    const c = this.detune ? this.detune() : 0;
    if (!c) return 1;
    const h = ((pitch * 7919 + 13) % 29) / 29;                 // 0..1, fixed per key
    return Math.pow(2, c * (0.35 + 0.65 * h) * (h < .5 ? -1 : 1) / 1200);
  }
  sampleVoice(pitch, vel, bus = "player", gain = 1) {
    const t = this.ctx.currentTime;
    // nearest sampled pitch that actually decoded (a missing file's
    // neighbour is shifted a little further; see _fetchLayer)
    let best = null;
    for (const m of this.buffers.keys()) {
      if (best === null || Math.abs(m - pitch) < Math.abs(best - pitch)) best = m;
    }
    const layers = this.buffers.get(best);
    const rate = Math.pow(2, (pitch - best) / 12) * this._detuneRate(pitch);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 0.2;
    const g = this.ctx.createGain();
    const srcs = [];
    const strike = (buf, w) => {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      if (w < 1) {
        const wg = this.ctx.createGain();
        wg.gain.value = w;
        src.connect(wg);
        wg.connect(lp);
      } else {
        src.connect(lp);
      }
      src.start(t);
      srcs.push(src);
    };
    if (layers.length === 1) {
      // medium layer only (still loading): fake dynamics with the filter
      lp.frequency.value = 1200 + Math.pow(vel, 1.2) * 14000;
      g.gain.value = (0.25 + Math.pow(vel, 1.4) * 0.85) * gain;
      strike(layers[0], 1);
    } else {
      // real velocity layers: equal-power crossfade between the two nearest,
      // so hammer timbre comes from the samples; the filter only rounds off
      // the extremes and the gain curve just adds headroom on top
      const T = this.tone || TONE_DEFAULT;
      lp.frequency.value = T.lpBase + Math.pow(vel, T.lpCurve) * T.lpSpan;
      g.gain.value = (0.4 + Math.pow(vel, 1.3) * 0.6) * gain;
      const C = LAYER_CENTERS[layers.length] || LAYER_CENTERS[3];
      if (vel <= C[0]) strike(layers[0], 1);
      else if (vel >= C[C.length - 1]) strike(layers[C.length - 1], 1);
      else {
        let i = 0;
        while (vel > C[i + 1]) i++;
        const x = (vel - C[i]) / (C[i + 1] - C[i]);
        const wa = Math.cos(x * Math.PI / 2), wb = Math.sin(x * Math.PI / 2);
        const lv = this.blend === "level" && this.levels ? this.levels.get(best) : null;
        if (lv && lv.length === layers.length) {
          // LEVEL-MATCHED BLEND. An equal-power crossfade cannot mix two
          // recordings that differ in level: at the midpoint each is at 0.707,
          // so a layer 8 dB louder than its neighbour is 85% of what you hear.
          // You are then listening to the HARDER-STRUCK recording turned down —
          // which keeps its bright partials and has none of the body a note
          // actually played that softly would have. Measured on CFX Lite, whose
          // layers sit 6-11 dB apart, the louder layer is 81-93% of the sound at
          // every velocity between centres; on Salamander, whose middle layers
          // are 2-3.5 dB apart, it is 62-66% and the blend is real. That is the
          // "tinny at low velocity" a close-miked piano makes obvious.
          //
          // So: normalise both layers, crossfade the TIMBRE, and take the LEVEL
          // from the instrument's own recorded dynamics by interpolating the two
          // layers' strike levels in dB. Loudness still comes from the samples;
          // it just stops deciding the timbre.
          const la = Math.log(lv[i]), lb = Math.log(lv[i + 1]);
          const target = Math.exp(la + (lb - la) * x);
          strike(layers[i], (target / lv[i]) * wa);
          strike(layers[i + 1], (target / lv[i + 1]) * wb);
        } else {
          strike(layers[i], wa);
          strike(layers[i + 1], wb);
        }
      }
    }
    lp.connect(g);
    g.connect(this._out(bus));
    // out of the render the moment it is silent, not at the next GC (unplug.js)
    unplugWhenDone(srcs, g);
    this.active.set(pitch, { oscs: srcs, g });
  }

  // Change the tone while it is being dialled in: the shelves move on the live
  // graph, the lowpass applies from the next note. Nothing is stored here — the
  // Audio Lab's Tone panel owns saving.
  setTone(patch) {
    this.tone = { ...(this.tone || TONE_DEFAULT), ...patch };
    if (this._bass) {
      this._bass.frequency.value = this.tone.bassHz;
      this._bass.gain.value = this.tone.bassDb;
    }
    if (this._treble) this._treble.gain.value = 2.5 + this.tone.trebleDb;
    if (this._trim) this._trim.gain.value = Math.pow(10, (this.tone.gainDb || 0) / 20);
    return this.tone;
  }

  synthVoice(pitch, vel, bus = "player", gain = 1) {
    const t = this.ctx.currentTime;
    const freq = 440 * Math.pow(2, (pitch - 69) / 12) * this._detuneRate(pitch);
    const g = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = Math.min(1200 + vel * 7000 + freq * 2, 12000);
    lp.Q.value = 0.4;

    const partials = [
      [1, 1.0, "triangle"],
      [2, 0.35, "sine"],
      [3, 0.14, "sine"],
      [4.005, 0.05, "sine"],
    ];
    const oscs = [];
    for (const [mult, amp, type] of partials) {
      const o = this.ctx.createOscillator();
      o.type = type;
      o.frequency.value = freq * mult;
      const og = this.ctx.createGain();
      og.gain.value = amp;
      o.connect(og);
      og.connect(lp);
      o.start(t);
      oscs.push(o);
    }
    lp.connect(g);
    g.connect(this._out(bus));
    unplugWhenDone(oscs, g);

    const peak = 0.16 * (0.35 + 0.65 * vel) * gain;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(peak * 0.28, t + 0.35);
    g.gain.exponentialRampToValueAtTime(Math.max(peak * 0.06, 0.001), t + 2.8);
    // ...AND THEN IT DIES, the way a real string does. The four partials are
    // only ever stopped by _fade(), i.e. by a noteOff — so before this last
    // leg a note nobody released rang FOR EVER: the ramp above parks the gain
    // at a non-zero floor (6% of peak) and holds it, with the oscillators
    // still running under it. Every fire-and-forget caller hit that — the
    // two-note knock an arriving message plays, and every mini-game blip on
    // the duelnote bus — and each one left one more voice droning under the
    // game. SYNTH_TAIL is past any real held note (the sampled piano's own
    // longest string is 26 s and this voice is only the loading fallback),
    // so nothing audible is cut short; _fade() still overrides it the moment
    // a key is actually released (the later stop() call wins).
    g.gain.exponentialRampToValueAtTime(0.0004, t + SYNTH_TAIL);
    for (const o of oscs) o.stop(t + SYNTH_TAIL + 0.08);

    // hammer click
    const click = this.ctx.createOscillator();
    click.type = "square";
    click.frequency.value = freq * 6;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.02 * vel, t);
    cg.gain.exponentialRampToValueAtTime(0.0005, t + 0.02);
    click.connect(cg); cg.connect(this._out(bus));
    click.start(t); click.stop(t + 0.03);
    unplugWhenDone([click], cg);

    this.active.set(pitch, { oscs, g });
  }

  noteOff(pitch, instant = false) {
    const v = this.active.get(pitch);
    if (!v) return;
    this.active.delete(pitch);
    if (this.pedalDown && !instant) { this.sustained.add(v); return; }
    this._fade(v, instant);
  }

  _fade(v, instant = false) {
    const t = this.ctx.currentTime;
    const fade = instant ? 0.02 : this.buffers ? 0.28 : 0.18;
    v.g.gain.cancelScheduledValues(t);
    v.g.gain.setValueAtTime(Math.max(v.g.gain.value, 0.0005), t);
    v.g.gain.exponentialRampToValueAtTime(0.0004, t + fade);
    for (const o of v.oscs) o.stop(t + fade + 0.08);
  }

  // sustain pedal (binary damper): voices released while it's down keep
  // ringing (samples decay naturally) and get the normal release on pedal-up
  pedal(down) {
    if (down === this.pedalDown) return;
    this.pedalDown = down;
    if (!down) {
      for (const v of this.sustained) this._fade(v);
      this.sustained.clear();
    }
  }

  allNotesOff() {
    this.stopSfx();
    this.pedalDown = false;
    for (const v of this.sustained) this._fade(v, true);
    this.sustained.clear();
    for (const p of [...this.active.keys()]) this.noteOff(p, true);
  }

  // ------------------------------------------------------------------- SFX
  // Explicitly await this before scheduling an offline soundtrack. Missing
  // recordings reject the export instead of silently omitting its effects.
  async preloadSfx(effects = Object.keys(SFX_RECORDINGS)) {
    this._sfxBuffers ||= new Map();
    await Promise.all([...new Set(effects)].filter(id => SFX_RECORDINGS[id]).map(async id => {
      const sample = SFX_RECORDINGS[id];
      this._sfxBuffers.set(sample, await loadSfxRecording(sample));
    }));
  }

  _sfxAllowed() {
    if (typeof this.ctx.startRendering === "function") return true;
    return this.ctx.state === "running" && !this._asleep && !document.hidden
      && this.leaseGain !== 0 && this.masterVol !== 0 && this.mix?.sfx !== 0;
  }

  stopSfx() {
    this._sfxGeneration = (this._sfxGeneration || 0) + 1;
    this._sfxPending?.clear();
    this._cancelRewardQueue();
    const now = this.ctx?.currentTime || 0;
    for (const { source, gain } of this._sfxSources || []) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.004);
      try { source.stop(now + 0.025); } catch { /* already ended */ }
    }
  }

  _recordedSfx(id, volume = 1, isCurrent) {
    this.ensure();
    const sample = SFX_RECORDINGS[id], buffer = this._sfxBuffers?.get(sample);
    const offline = typeof this.ctx.startRendering === "function";
    if (offline && !buffer) throw new Error(`Preload ${id} before rendering audio`);
    if (!this._sfxAllowed()) return false;
    const play = loaded => {
      if (isCurrent && !isCurrent()) return false;
      const source = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      source.buffer = loaded;
      gain.gain.value = volume;
      source.connect(gain); gain.connect(this._out("sfx"));
      const voice = { source, gain };
      (this._sfxSources ||= new Set()).add(voice);
      unplugWhenDone([source], gain);
      source.addEventListener("ended", () => {
        source.disconnect(); this._sfxSources.delete(voice);
      }, { once: true });
      source.start(this.ctx.currentTime);
      if (id === "cashRegister") this._lastTill = this.ctx.currentTime;
      return true;
    };
    if (buffer) return play(buffer);
    // Coalesce repeated cold events while a clip loads; never release a
    // queue of old applause/register sounds after the download finishes.
    this._sfxPending ||= new Map();
    if (this._sfxPending.has(id)) return this._sfxPending.get(id);
    const generation = this._sfxGeneration || 0, requested = performance.now();
    const job = this.preloadSfx([id]).then(() => {
      if (generation !== (this._sfxGeneration || 0) || !this._sfxAllowed()
          || performance.now() - requested > 2000) return false;
      return play(this._sfxBuffers.get(sample));
    }).catch(error => { console.warn(error.message); return false; }).finally(() => {
      if (this._sfxPending.get(id) === job) this._sfxPending.delete(id);
    });
    this._sfxPending.set(id, job);
    return job;
  }

  // Achievement cards and coin credits share one presentation lane. A cold
  // recording keeps its place while loading, so a later card cannot jump it.
  _queueReward(entry) {
    this.ensure();
    const offline = typeof this.ctx.startRendering === "function";
    const call = callback => {
      try { callback?.(); } catch (error) { console.warn(error); }
    };
    entry.start = () => call(entry.onStart);
    entry.cancel = () => call(entry.onCancel);
    if (this._rewardCanceling || !this._sfxAllowed()) {
      entry.start();
      return false;
    }
    if (offline) {
      entry.start();
      return entry.play();
    }
    entry.promise = new Promise(resolve => { entry.resolve = resolve; });
    (this._rewardQueue ||= []).push(entry);
    this._drainRewardQueue();
    return entry.result ?? entry.promise;
  }

  _drainRewardQueue() {
    if (this._rewardActive || !this._rewardQueue?.length) return;
    if (!this._sfxAllowed()) { this._cancelRewardQueue(); return; }
    const entry = this._rewardActive = this._rewardQueue.shift();
    const settle = played => {
      if (this._rewardActive !== entry) return;
      entry.result = !!played;
      entry.resolve(entry.result);
      if (!played) { this._rewardActive = null; this._drainRewardQueue(); return; }
      entry.started = true;
      const until = this.ctx.currentTime + entry.seconds() + REWARD_GAP_SECONDS;
      const finish = () => {
        if (this._rewardActive !== entry) return;
        if (!this._sfxAllowed()) { this._cancelRewardQueue(); return; }
        const left = until - this.ctx.currentTime;
        if (left > 0.005) {
          this._rewardTimer = setTimeout(finish, Math.max(20, left * 1000));
          return;
        }
        this._rewardTimer = null;
        this._rewardActive = null;
        this._drainRewardQueue();
      };
      this._rewardTimer = setTimeout(finish, Math.max(20, (until - this.ctx.currentTime) * 1000));
    };
    entry.start();
    if (this._rewardActive !== entry) return;
    try {
      const played = entry.play();
      if (played?.then) {
        if (entry.loadTimeout) entry.loadTimer = setTimeout(() => {
          if (this._rewardActive !== entry) return;
          // Keep the shared fetch/decode cache, but release this event's
          // place and promise so a stalled coin cannot hold up a card.
          if (this._sfxPending?.get(entry.id) === played) this._sfxPending.delete(entry.id);
          settle(false);
        }, entry.loadTimeout);
        played.then(result => { clearTimeout(entry.loadTimer); settle(result); },
          () => { clearTimeout(entry.loadTimer); settle(false); });
      }
      else settle(played);
    } catch (error) { console.warn(error); settle(false); }
  }

  _cancelRewardQueue() {
    clearTimeout(this._rewardTimer);
    this._rewardTimer = null;
    const canceled = [this._rewardActive, ...(this._rewardQueue || [])].filter(Boolean);
    this._rewardActive = null;
    this._rewardQueue = [];
    // Cancellation handlers can release their UI queue without creating a
    // fresh audible reward while mute/lease loss is still being applied.
    this._rewardCanceling = true;
    for (const entry of canceled) {
      clearTimeout(entry.loadTimer);
      entry.resolve(false);
      entry.cancel();
    }
    this._rewardCanceling = false;
  }

  // bus defaults to "sfx": every game sound effect rides the SFX slider,
  // and the metronome/count callers pass their own bus explicitly.
  _blip(freq, t0, dur, vol, type = "sine", bus = "sfx") {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0006, t0 + dur);
    o.connect(g); g.connect(this._out(bus));
    o.start(t0); o.stop(t0 + dur + 0.05);
    unplugWhenDone([o], g);
    return { source: o, gain: g };
  }

  // The click voice itself lives in clicks.js so the Click Lab and the game
  // play byte-identical sounds. `when` lets a caller schedule ahead; the game
  // fires these live, so it defaults to now.
  metronome(accent = false, when = 0) {
    this.ensure();
    const t = when || this.ctx.currentTime;
    clickVoice(this.click).beat(this.ctx, t, accent, this.clickIn(this.click, "metro"));
    this._sfxAt(t, 0.05);
  }

  // spoken count ("1 n 2 n…"): number syllables land a touch louder than
  // the fillers so the beat stays audible inside a fast 16th-note chatter
  voiceCount(syll, isBeat = false) {
    this.ensure();
    const buf = this.voiceBufs?.get(String(syll));
    if (!buf) { this.preloadVoice(); return; }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = isBeat ? 1.1 : 0.75;
    src.connect(g);
    g.connect(this._out("count"));
    const t = this.ctx.currentTime;
    src.start(t);
    unplugWhenDone([src], g);
    this._sfxAt(t, 0.12);
  }

  // Subdivision click: the same click the beat plays, unaccented — its own
  // voice when the player picked one, otherwise the beat's ("same"). It runs
  // on its own bus, so how far under (or over) the felt beat the off-beats
  // sit is the player's decision, not a level baked into the voice.
  metronomeSub(when = 0) {
    this.ensure();
    const t = when || this.ctx.currentTime;
    const name = subVoiceName(this.subClick, this.click);
    subVoice(this.subClick, this.click).beat(this.ctx, t, false, this.clickIn(name, "metrosub"));
    this._sfxAt(t, 0.045);
  }

  multiplierUp(level) {
    this.ensure();
    const t = this.ctx.currentTime;
    const base = 520 + level * 90;
    [0, 4, 7, 12].forEach((semi, i) => {
      this._blip(base * Math.pow(2, semi / 12), t + i * 0.05, 0.35, 0.12, "triangle");
    });
  }

  comboMilestone() {
    this.ensure();
    const t = this.ctx.currentTime;
    [0, 7, 12, 16, 19, 24].forEach((semi, i) => {
      this._blip(660 * Math.pow(2, semi / 12), t + i * 0.04, 0.4, 0.11, "triangle");
    });
    this._blip(220, t, 0.5, 0.1, "sawtooth");
  }

  comboBreaker() {
    return this._recordedSfx("comboBreaker");
  }

  missThud() {
    this.ensure();
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(55, t + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g); g.connect(this._out("sfx"));
    o.start(t); o.stop(t + 0.25);
    unplugWhenDone([o], g);
  }

  holdComplete() {
    this.ensure();
    const t = this.ctx.currentTime;
    this._blip(1320, t, 0.25, 0.1, "sine");
    this._blip(1980, t + 0.06, 0.3, 0.08, "sine");
  }

  // The two-note knock every arriving card plays: a whisper, a message, a
  // friend request, coins, a challenge, a ringing call (social.js, mail.js,
  // versus.js, voice.js — all through the `chime` dep, which is this).
  //
  // It is the game's OWN piano on the demo bus rather than a blip, so a
  // notification sounds like it belongs here — but it is a sound EFFECT, and
  // an effect has to release itself. Before this it did not: three copies of
  // it played noteOn and no noteOff, so on the sampled piano the knock rang
  // the whole 6.5 s tail of the E6 string, and on the synth fallback — which
  // the FIRST knock after a page load always takes, because ensure() only
  // STARTS the sample load — it never stopped at all. Two notes a fifth
  // apart, droning under the game for the rest of the session.
  //
  // The release is INSTANT so a sustain pedal held down mid-run cannot catch
  // a notification and hold it: a plain noteOff would park these in
  // `sustained` until the pedal came up. By then the note has decayed for a
  // second, so the 20 ms damper reads as a damper, not as a click.
  chime() {
    try { this.ensure(); } catch { return; }          // audio not unlocked yet
    // a second message landing mid-knock re-strikes the same pitches, and the
    // first knock's pending release would cut the second one short
    for (const id of this._chimeTimers) clearTimeout(id);
    this._chimeTimers.length = 0;
    const knock = (pitch, vel, at) => {
      const strike = () => {
        try { this.noteOn(pitch, vel, "demo"); } catch { return; }
        this._chimeTimers.push(setTimeout(() => {
          try { this.noteOff(pitch, true); } catch { /* already gone */ }
        }, CHIME_HOLD_MS));
      };
      if (at) this._chimeTimers.push(setTimeout(strike, at));
      else strike();
    };
    knock(88, 0.30, 0);
    knock(95, 0.25, CHIME_GAP_MS);
  }

  // The original achievement flourish: a short mechanical click, two bell
  // tones and four coin sparkles. Its own voices let mute, sleep and audio
  // lease loss stop the entire flourish, including notes scheduled ahead.
  _achievementVoice() {
    this.ensure();
    if (!this._sfxAllowed()) return false;
    const t = this.ctx.currentTime;
    const track = (voice, extraNodes = []) => {
      (this._sfxSources ||= new Set()).add(voice);
      voice.source.addEventListener("ended", () => {
        voice.source.disconnect();
        for (const node of extraNodes) node.disconnect();
        this._sfxSources.delete(voice);
      }, { once: true });
    };
    const len = Math.round(this.ctx.sampleRate * 0.06);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass"; bp.frequency.value = 2600; bp.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.value = 0.22;
    src.connect(bp); bp.connect(g); g.connect(this._out("sfx"));
    track({ source: src, gain: g }, [bp]);
    src.start(t);
    unplugWhenDone([src], g);
    track(this._blip(1568, t + 0.05, 0.5, 0.22, "sine"));
    track(this._blip(2093, t + 0.05, 0.4, 0.13, "sine"));
    [3520, 2960, 3136, 2637].forEach((f, i) =>
      track(this._blip(f, t + 0.14 + i * 0.045, 0.16, 0.08, "triangle")));
    return true;
  }

  achievement({ onStart, onCancel, holdSeconds = 0 } = {}) {
    return this._queueReward({
      id: "achievement", onStart, onCancel,
      play: () => this._achievementVoice(),
      seconds: () => Math.max(ACHIEVEMENT_SOUND_SECONDS,
        Number.isFinite(holdSeconds) ? holdSeconds : 0),
    });
  }

  // The recorded drawer mechanism and bell follows an achievement's complete
  // presentation. Repeated reports of one credit still coalesce into one cue.
  cashRegister() {
    this.ensure();
    if (typeof this.ctx.startRendering !== "function") {
      const now = performance.now();
      if (now - (this._lastTillRequest ?? -Infinity) < 150) return false;
      const waiting = this._rewardQueue?.find(entry => entry.id === "cashRegister");
      if (waiting) return waiting.promise;
      // Retain cold-load coalescing even if a request takes more than 150 ms.
      if (this._rewardActive?.id === "cashRegister" && !this._rewardActive.started) {
        return this._rewardActive.promise;
      }
      this._lastTillRequest = now;
      const entry = {
        id: "cashRegister", loadTimeout: 2000,
        play: () => this._recordedSfx("cashRegister", 1, () => this._rewardActive === entry),
        seconds: () => this._sfxBuffers.get(SFX_RECORDINGS.cashRegister).duration,
      };
      return this._queueReward(entry);
    }
    const t = this.ctx.currentTime;
    if (t - (this._lastTill ?? -Infinity) < 0.15) return false;
    this._lastTill = t;
    return this._recordedSfx("cashRegister");
  }

  // A recorded glockenspiel note marks the first rebuilt streak.
  backOnTrack() {
    return this._recordedSfx("backOnTrack");
  }

  applause(intensity = 0.7) {
    const level = Number.isFinite(intensity) ? Math.max(0, Math.min(1, intensity)) : 0.7;
    // Keep the chosen recording at its auditioned level for the default
    // crowd, with quieter applause for the small milestones.
    return this._recordedSfx("applause", Math.min(1, level / 0.7));
  }

  fanfare() {
    return this._recordedSfx("fanfare");
  }
}

export const audio = new Audio_();
