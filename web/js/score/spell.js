// Pitch spelling. The one module the editor and the chord-spelling round
// share: a MIDI number has twelve names per octave and a key, and stacked
// thirds have letters that are forced, so the pitch class is never enough.
// theory/grammar.js knows pitch classes; this knows letters.

export const STEPS = ["C", "D", "E", "F", "G", "A", "B"];
export const STEP_SEMIS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_ORDER = ["F", "C", "G", "D", "A", "E", "B"];
const FLAT_ORDER = ["B", "E", "A", "D", "G", "C", "F"];

export const midiOf = ({ step, alt = 0, oct, unpitched }) => unpitched ?? ((oct + 1) * 12 + STEP_SEMIS[step] + alt);
export const pcOf = (p) => ((midiOf(p) % 12) + 12) % 12;

const ACC_TEXT = { "-2": "𝄫", "-1": "♭", 0: "", 1: "♯", 2: "𝄪" };
export const nameOf = (p, { octave = true } = {}) => p.step + ACC_TEXT[p.alt || 0] + (octave ? p.oct : "");
export const ACC_ASCII = { "-2": "bb", "-1": "b", 0: "", 1: "#", 2: "x" };
export const asciiName = (p) => p.step + ACC_ASCII[p.alt || 0] + (p.oct ?? "");

// step -> alt for a key signature (fifths -7..7)
export function keyAccidentals(fifths) {
  const out = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  if (fifths > 0) for (let i = 0; i < fifths; i++) out[SHARP_ORDER[i]] = 1;
  if (fifths < 0) for (let i = 0; i < -fifths; i++) out[FLAT_ORDER[i]] = -1;
  return out;
}

// every spelling of a MIDI number with |alt| <= maxAlt
export function spellings(midi, maxAlt = 2) {
  const out = [];
  for (const step of STEPS) {
    for (let alt = -maxAlt; alt <= maxAlt; alt++) {
      const base = STEP_SEMIS[step] + alt;
      // octave such that (oct+1)*12 + base == midi
      const rem = midi - base;
      if (rem % 12 !== 0) continue;
      out.push({ step, alt, oct: rem / 12 - 1 });
    }
  }
  return out;
}

// Spell a MIDI number for step input, in this order:
//   1. a pending accidental the player typed (+ / - / 0) before the note
//   2. the letter already carrying that alteration in this measure
//   3. the key signature's own spelling
//   4. the key's direction: sharps in sharp keys, flats in flat keys (C major
//      and A minor spell upward motion sharp, like every notation editor)
// measureAcc: { "C4": 1, "B3": -1 } alterations in force earlier in the bar.
export function spellMidi(midi, { fifths = 0, measureAcc = {}, pending = null } = {}) {
  const cands = spellings(midi, 2);
  const keyAcc = keyAccidentals(fifths);
  const natural = cands.filter((c) => Math.abs(c.alt) <= 1);
  if (pending !== null && pending !== undefined) {
    const want = pending === "sharp" ? 1 : pending === "flat" ? -1 : 0;
    const exact = cands.filter((c) => c.alt === want);
    if (exact.length) return exact[0];
    if (want !== 0) {
      const dbl = cands.filter((c) => c.alt === 2 * want);
      if (dbl.length) return dbl[0];
    }
  }
  for (const c of natural) {
    if (measureAcc[c.step + c.oct] === c.alt && c.alt !== keyAcc[c.step]) return c;
  }
  for (const c of natural) if (c.alt === keyAcc[c.step]) return c;
  const dir = fifths < 0 ? -1 : 1;
  const chromatic = natural.filter((c) => c.alt === dir);
  if (chromatic.length) return chromatic[0];
  return natural.find((c) => c.alt === 0) || natural[0] || cands[0];
}

// Enharmonic respelling of a spelled pitch toward a direction:
//   "sharp": the name with a sharp (E♭ → D♯, F → E♯ only when forced)
//   "flat":  the name with a flat  (D♯ → E♭)
//   "natural": the plain letter if one exists (F♭ → E, B♯ → C), else unchanged
export function respell(p, dir) {
  const midi = midiOf(p);
  const cands = spellings(midi, 2);
  if (dir === "natural") return cands.find((c) => c.alt === 0) || p;
  const want = dir === "sharp" ? 1 : -1;
  return cands.find((c) => c.alt === want) || cands.find((c) => c.alt === 2 * want) || p;
}

// Finale's rule for the digit keys: a diatonic interval in the key.
// n is the interval number (2..8, or more), below flips it. In C major a
// fifth above B is F (diminished), exactly as Finale adds it.
export function addInterval(p, n, { fifths = 0, below = false } = {}) {
  const keyAcc = keyAccidentals(fifths);
  const steps = (n - 1) * (below ? -1 : 1);
  const idx = STEPS.indexOf(p.step) + steps;
  const step = STEPS[((idx % 7) + 7) % 7];
  const oct = p.oct + Math.floor(idx / 7);
  return { step, alt: keyAcc[step], oct };
}

// A chord spelled by stacked thirds: letters are forced by the formula, the
// alteration by the semitones. `quality` keys CHORDS; inversion 0 = root.
// Returns pitches from the bass up, in ascending octaves from `oct`.
export const CHORDS = {
  //            [letter steps above the root, semitones]
  maj:    [[0, 0], [2, 4], [4, 7]],
  min:    [[0, 0], [2, 3], [4, 7]],
  dim:    [[0, 0], [2, 3], [4, 6]],
  aug:    [[0, 0], [2, 4], [4, 8]],
  sus2:   [[0, 0], [1, 2], [4, 7]],
  sus4:   [[0, 0], [3, 5], [4, 7]],
  maj7:   [[0, 0], [2, 4], [4, 7], [6, 11]],
  dom7:   [[0, 0], [2, 4], [4, 7], [6, 10]],
  min7:   [[0, 0], [2, 3], [4, 7], [6, 10]],
  minmaj7:[[0, 0], [2, 3], [4, 7], [6, 11]],
  hdim7:  [[0, 0], [2, 3], [4, 6], [6, 10]],
  dim7:   [[0, 0], [2, 3], [4, 6], [6, 9]],
  aug7:   [[0, 0], [2, 4], [4, 8], [6, 10]],
  dom9:   [[0, 0], [2, 4], [4, 7], [6, 10], [8, 14]],
  maj9:   [[0, 0], [2, 4], [4, 7], [6, 11], [8, 14]],
  min9:   [[0, 0], [2, 3], [4, 7], [6, 10], [8, 14]],
};
export const CHORD_NAMES = {
  maj: "major", min: "minor", dim: "diminished", aug: "augmented", sus2: "suspended second",
  sus4: "suspended fourth", maj7: "major seventh", dom7: "dominant seventh", min7: "minor seventh",
  minmaj7: "minor-major seventh", hdim7: "half-diminished seventh", dim7: "diminished seventh",
  aug7: "augmented seventh", dom9: "dominant ninth", maj9: "major ninth", min9: "minor ninth",
};
export const INVERSION_NAMES = ["root position", "first inversion", "second inversion", "third inversion", "fourth inversion"];

export function spellChord(root, quality, inversion = 0, oct = 4) {
  const formula = CHORDS[quality];
  if (!formula) throw new Error(`unknown chord quality ${quality}`);
  const rootIdx = STEPS.indexOf(root.step);
  const rootMidi = midiOf({ step: root.step, alt: root.alt || 0, oct: 0 });
  const tones = formula.map(([ls, semis]) => {
    const idx = rootIdx + ls;
    const step = STEPS[idx % 7];
    const octUp = Math.floor(idx / 7);
    const target = rootMidi + semis;                       // relative to root's octave 0
    const natural = midiOf({ step, alt: 0, oct: octUp });
    return { step, alt: target - natural, octRel: octUp };
  });
  const inv = ((inversion % tones.length) + tones.length) % tones.length;
  const order = tones.slice(inv).concat(tones.slice(0, inv));
  // lay them out ascending from `oct`
  const out = [];
  let last = -Infinity;
  for (const t of order) {
    let o = oct;
    let p = { step: t.step, alt: t.alt, oct: o };
    while (midiOf(p) <= last) p = { ...p, oct: ++o };
    out.push(p);
    last = midiOf(p);
  }
  return out;
}

// "Em7" → { root: {step:"E", alt:0}, quality: "min7" }; "Abmaj7", "F#dim", "Bbm7b5", "Csus4", "G7"
export function parseChordSymbol(sym) {
  const m = /^([A-G])(bb|#|b|x)?(.*)$/.exec(sym.trim());
  if (!m) return null;
  const alt = { "#": 1, b: -1, x: 2, bb: -2, undefined: 0 }[m[2]];
  const q = m[3].replace(/\s+/g, "");
  const table = {
    "": "maj", M: "maj", maj: "maj", m: "min", min: "min", "-": "min", dim: "dim", "°": "dim", o: "dim",
    aug: "aug", "+": "aug", sus2: "sus2", sus4: "sus4", sus: "sus4",
    maj7: "maj7", M7: "maj7", "Δ7": "maj7", "Δ": "maj7", 7: "dom7", m7: "min7", min7: "min7", "-7": "min7",
    "mM7": "minmaj7", "m(maj7)": "minmaj7", "mmaj7": "minmaj7",
    m7b5: "hdim7", "ø7": "hdim7", "ø": "hdim7", dim7: "dim7", "°7": "dim7", o7: "dim7",
    "+7": "aug7", aug7: "aug7", 9: "dom9", maj9: "maj9", M9: "maj9", m9: "min9",
  };
  const quality = table[q];
  if (!quality) return null;
  return { root: { step: m[1], alt }, quality };
}

// Prompt text for the round: "E minor seventh, first inversion"
export function describeChord(root, quality, inversion) {
  return `${nameOf({ ...root, oct: "" }, { octave: false })} ${CHORD_NAMES[quality]}, ${INVERSION_NAMES[inversion] || `inversion ${inversion}`}`;
}
