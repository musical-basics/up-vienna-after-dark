// Which piano the sampled voice plays.
//
// Every set uses the SAME capture convention (audio.js SAMPLE_NAMES ×
// LAYER_FILES: 30 pitches A0..C8 every third semitone, five velocity layers),
// so a piano is nothing but a base URL — Audio_.sampleBase. tools/piano_render/
// makes one from a plugin; see its README.
//
// A licensed set is NOT in this repo and never will be: it is served from R2 at
// an immutable versioned path, which is what `remote` is. Locally, with no
// PIANO_BASE configured, the same id falls back to web/samples-licensed/<id>/,
// which is where a fresh capture lands — so the Audio Lab and serve.py work
// before anything is uploaded.
//
// THE PIANO IS CHOSEN AT LOAD. Swapping one costs ~400-600 MiB of decode, so
// the setting says "reload for it to take effect", exactly as the compact-storage
// and velocity-layer switches do.
export const PIANO_KEY = "up-piano";
export const TONE_KEY = "up-piano-tone";

// A PIANO'S TONE CURVE. Two recordings of two different instruments, through
// two different microphone placements, do not arrive at the same tonal balance
// — and the voice's shaping was one-size-fits-all, tuned by ear on Salamander.
// Measured, CFX Lite is 7-15 dB brighter than Salamander at every velocity and
// widest at pianissimo, because CFX Lite ships exactly one mic image and it is
// a CLOSE one: hammer and string, without the soundboard bloom a room gives.
//
//   lpBase/lpSpan/lpCurve  the velocity -> brightness lowpass in sampleVoice,
//                          Hz = lpBase + vel^lpCurve * lpSpan. Lowering lpBase
//                          darkens SOFT notes most, which is where a close mic
//                          is thinnest.
//   bassDb @ bassHz        a low shelf on the piano buses: body.
//   trebleDb @ 6500        added to the +2.5 dB shelf the chain already has.
//   gainDb                 the piano's own level going INTO the master limiter.
//                          Headroom: a tone that adds energy the ear does not
//                          hear as loudness — a low shelf especially — spends
//                          limiter headroom for nothing, and the limiter then
//                          ducks the midrange where presence lives. Trimming
//                          here buys that headroom back.
//
// The defaults are exactly what the game did before any of this existed, so a
// piano with no tone of its own is untouched.
export const TONE_DEFAULT = {
  lpBase: 2500, lpSpan: 15500, lpCurve: 1.2,
  bassDb: 0, bassHz: 250, trebleDb: 0, gainDb: 0,
};
export const DEFAULT_PIANO = "salamander";

export const PIANOS = {
  salamander: {
    id: "salamander",
    label: "Salamander",
    sub: "The piano the game has always shipped. Free under CC-BY.",
    base: "samples/",           // in this repo, deployed with the app
  },
  cfxlite: {
    id: "cfxlite",
    // FITTED, not guessed: a velocity sweep of four notes rendered through the
    // real voice against Salamander's own tonal shape (temp/pw/fit-tone.js).
    // A +7 dB shelf at 400 Hz takes the mismatch from 3.22 to 1.79 dB rms and
    // the residue from a tilt to scatter — bass err -0.89 -> +0.25, treble err
    // +2.41 -> +0.21. The lowpass was searched too and barely moved it: it
    // already sits above the 2-6 kHz region that carries the difference, which
    // is why this reads as "lacks bass" rather than "too much treble".
    // Measured safe against the output limiter: an ff chord at 150% peaks
    // -0.78 dBFS with nothing clipped.
    tone: { bassDb: 7, bassHz: 400 },
    label: "Yamaha CFX · Garritan CFX Lite",
    sub: "Recorded at Abbey Road. Licensed from MakeMusic.",
    vendor: "MakeMusic",
    remote: "cfxlite/v2/",      // under window.PIANO_BASE, immutable per version
  },
};

// A licensed set is NOT in the deploy: with no PIANO_BASE configured its files
// only exist in web/samples-licensed/, which .vercelignore excludes. Offering it
// on production would be 150 fetches of 404 and a silent fall back to the
// oscillator — a piano that is simply broken. So a remote piano counts as
// available only where something can actually serve it: a configured PIANO_BASE,
// or a dev server that has the capture folder on disk.
const localDev = () => {
  try {
    return /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === "file:";
  } catch { return false; }
};

export function pianoAvailable(id) {
  const p = PIANOS[id];
  if (!p) return false;
  if (p.base) return true;
  return !!(typeof window !== "undefined" && window.PIANO_BASE) || localDev();
}

export function pianoList() {
  return Object.values(PIANOS).filter((p) => pianoAvailable(p.id));
}

export function pianoPick() {
  try {
    const v = localStorage.getItem(PIANO_KEY);
    // a pick made on a dev machine, or before a piano was retired, must not
    // follow the player to a deploy that cannot serve it
    if (v && PIANOS[v] && pianoAvailable(v)) return v;
  } catch { /* private mode */ }
  return DEFAULT_PIANO;
}

// Where a piano's 150 files live. A set that ships with the app answers a plain
// relative path; a licensed one answers PIANO_BASE, or the local capture folder
// when none is configured.
export function pianoBase(id = pianoPick()) {
  const p = PIANOS[id] || PIANOS[DEFAULT_PIANO];
  if (p.base) return p.base;
  const root = (typeof window !== "undefined" && window.PIANO_BASE) || "";
  return root ? root + p.remote : `samples-licensed/${p.id}/`;
}

// The tone a piano plays with: its own, or a per-browser override the Audio
// Lab's Tone panel writes while it is being dialled in by ear.
export function pianoTone(id = pianoPick()) {
  const own = (PIANOS[id] || {}).tone || {};
  let saved = {};
  try {
    const all = JSON.parse(localStorage.getItem(TONE_KEY) || "{}");
    if (all && typeof all[id] === "object") saved = all[id];
  } catch { /* private mode, or junk in the key */ }
  return { ...TONE_DEFAULT, ...own, ...saved };
}

export function saveTone(id, tone) {
  try {
    const all = JSON.parse(localStorage.getItem(TONE_KEY) || "{}");
    if (tone) all[id] = tone; else delete all[id];
    localStorage.setItem(TONE_KEY, JSON.stringify(all));
  } catch { /* nothing to do */ }
}

export function pianoLabel(id = pianoPick()) {
  return (PIANOS[id] || PIANOS[DEFAULT_PIANO]).label;
}
