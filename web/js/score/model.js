// The score model of the Composer's Desk. Pure data + invariants, no DOM.
//
// A score is measures → voices → events. Voices 1-4 sit on staff 1, 5-8 on
// staff 2 (the MusicXML convention piano-fingering's parse_xml reads). An
// event is a rest, a note or a chord with ONE duration; its onset is never
// stored — it is the sum of the durations before it in its voice — so a
// broken measure cannot be represented and <backup> in the export is derived,
// never authored. Pitches are spelled (step / alt / oct); the MIDI number is
// a function of the spelling, never the other way round (see spell.js).
//
//   {
//     v: 1,
//     meta: { title, composer, subtitle? },
//     measures: [{
//       n: "1",                                // printed number, a string
//       attrs?: { time: [4,4], key: 0, clefs: ["G","F"] },   // only when they change
//       tempo?: { bpm: 120, beat: "quarter", text?: "Allegro" },
//       marks?: { rehearsal?: "A", barline?: "final"|"double"|"light",
//                 repeat?: "start"|"end"|"both", times?: 2, ending?: [1] },
//       voices: { "1": [event...], "5": [event...] }
//     }],
//     layers: { counting?, noteNames?, teaching? },   // overlays, not engraving
//     nextId: 12
//   }
//
//   event: { id, dur: [type, dots], tuplet?: [n, in], rest?: true, grace?: true,
//            slash?: true, notes?: [note...], artic?: ["staccato"...],
//            slur?: "start"|"stop", dyn?: "pp", hairpin?: "cresc"|"dim"|"stop",
//            pedal?: "start"|"stop"|"change", text?: ["agitato"], trill?: true }
//   note:  { step: "C", alt: 0, oct: 4, tie?: "start"|"stop"|"both",
//            fing?: 3, sub?: 1, altFing?: 4, staff?: 2 (cross-staff), hand?: "R"|"L" }

import { F, add, sub, mul, cmp, eq, lt, ZERO, lcm, isZero } from "./frac.js";

export const TYPES = {
  breve: F(8), whole: F(4), half: F(2), quarter: F(1), eighth: F(1, 2),
  "16th": F(1, 4), "32nd": F(1, 8), "64th": F(1, 16), "128th": F(1, 32),
  // read and written, never produced by splitting: Moonlight's 3rd movement
  // carries a longa and Mephisto Waltz No. 1 256ths, and an unknown value
  // refused the whole score
  long: F(16), "256th": F(1, 64),
};
export const TYPE_ORDER = ["breve", "whole", "half", "quarter", "eighth", "16th", "32nd", "64th", "128th"];
export const DYNAMICS = ["ppp", "pp", "p", "mp", "mf", "f", "ff", "fff", "sfz", "sf", "fp", "rfz"];
export const ARTICS = ["staccato", "staccatissimo", "tenuto", "accent", "marcato"];

export const staffOfVoice = (v) => (Math.floor((Number(v)-1)/4)+1);
export const firstVoiceOfStaff = (s) => String((s-1)*4+1);

// quarters of one event; graces are free
export function eventQuarters(ev) {
  if (ev.grace) return ZERO;
  const [type, dots] = ev.dur;
  if (type === "measure") return ev._measureQ || F(4); // rest filling the bar
  let q = TYPES[type];
  if (!q) throw new Error(`unknown note value ${type}`);
  // a dot adds half, two dots add three quarters: q * (2 - 1/2^dots)
  const d = dots || 0;
  q = mul(q, F(2 ** (d + 1) - 1, 2 ** d));
  if (ev.tuplet) q = mul(q, F(ev.tuplet[1], ev.tuplet[0]));
  return q;
}

export const measureQuarters = (time) => F(time[0] * 4, time[1]);

export function newScore({ title = "Untitled", composer = "", subtitle = "", time = [4, 4], key = 0,
                           clefs = ["G", "F"], tempo = { bpm: 120, beat: "quarter" } } = {}) {
  const s = { v: 1, meta: { title, composer, subtitle }, measures: [], layers: {}, nextId: 1 };
  s.measures.push({ n: "1", attrs: { time, key, clefs }, tempo, voices: { 1: [], 5: [] } });
  normalize(s);
  return s;
}

export const newId = (score) => "e" + (score.nextId++);

// attributes in force at measure index mi (carried forward)
export function attrsAt(score, mi) {
  const out = { time: [4, 4], key: 0, clefs: ["G", "F"] };
  for (let i = 0; i <= mi && i < score.measures.length; i++) {
    const a = score.measures[i].attrs;
    if (!a) continue;
    if (a.time) out.time = a.time;
    if (a.key !== undefined) out.key = a.key;
    if (a.clefs) out.clefs = a.clefs;
  }
  return out;
}

export function measureLength(score, mi) {
  return score.measures[mi]?.actual || measureQuarters(attrsAt(score, mi).time);
}

// onset (quarters into the measure) of every event of a voice; a grace
// shares the onset of the event it precedes
export function voiceOnsets(voice) {
  const out = [];
  let t = ZERO;
  for (const ev of voice) {
    out.push(t);
    t = add(t, eventQuarters(ev));
  }
  return out;
}

export function voiceLength(voice) {
  return voice.reduce((t, ev) => add(t, eventQuarters(ev)), ZERO);
}

// Greedy split of a span into printable rest values (dotted allowed once).
// Used to pad a voice to the bar and to spell the tail of a note tied over
// the barline.
export function splitValue(q) {
  const out = [];
  let rest = q;
  const candidates = [];
  for (const type of TYPE_ORDER) {
    candidates.push([type, 1]);
    candidates.push([type, 0]);
  }
  candidates.sort((a, b) => cmp(eventQuarters({ dur: b }), eventQuarters({ dur: a })));
  let guard = 0;
  while (!isZero(rest) && guard++ < 64) {
    const pick = candidates.find((c) => cmp(eventQuarters({ dur: c }), rest) <= 0);
    if (!pick) break; // smaller than a 128th: drop the remainder
    out.push(pick);
    rest = sub(rest, eventQuarters({ dur: pick }));
  }
  return out;
}

// Every measure gets voices 1 and 5, every voice is padded with rests to the
// bar, and an empty voice becomes one measure rest. Overfull voices are left
// alone (validate() reports them): the editor never produces one.
export function normalize(score) {
  score.measures.forEach((m, mi) => {
    m.voices = m.voices || {};
    for (let staff=1;staff<=(score.staffCount || 2);staff++) m.voices[firstVoiceOfStaff(staff)] ||= [];
    const len = measureLength(score, mi);
    for (const v of Object.keys(m.voices)) {
      const voice = m.voices[v];
      // Normalization is idempotent: a render/export must never replace IDs.
      for (const ev of voice) if (ev.dur[0] === "measure") ev._measureQ = len;
      if (voice.length && cmp(voiceLength(voice), len) === 0) continue;
      // drop trailing padding rests, then re-pad, so a shortened bar heals;
      // a padding rest that has picked up a mark (a pedal typed on the
      // other staff, a dynamic) is content now and stays
      const bare = (e) => e.rest && e._pad && Object.keys(e).every(k => k.startsWith("_") || ["id","dur","rest"].includes(k));
      while (voice.length && bare(voice[voice.length - 1])) voice.pop();
      const have = voiceLength(voice);
      if (voice.length === 0 || (cmp(have, ZERO) === 0)) {
        voice.push({ id: newId(score), dur: ["measure", 0], rest: true, _pad: true, _measureQ: len });
        continue;
      }
      if (cmp(have, len) < 0) {
        for (const dur of splitValue(sub(len, have))) {
          voice.push({ id: newId(score), dur, rest: true, _pad: true });
        }
      }
    }
  });
  return score;
}

export function validate(score) {
  const problems = [];
  score.measures.forEach((m, mi) => {
    const len = measureLength(score, mi);
    for (const [v, voice] of Object.entries(m.voices || {})) {
      const have = voiceLength(voice);
      if (cmp(have, len) > 0) problems.push(`measure ${m.n} voice ${v} is overfull (${have[0]}/${have[1]} of ${len[0]}/${len[1]} quarters)`);
      for (const ev of voice) {
        if (!ev.rest && !(ev.notes && ev.notes.length)) problems.push(`measure ${m.n} voice ${v}: event ${ev.id} has no notes`);
        if (!ev.rest && ev.dur[0] === "measure") problems.push(`measure ${m.n} voice ${v}: only rests may fill the bar`);
        for (const n of ev.notes || []) {
          if (!/^[A-G]$/.test(n.step) || !(n.alt >= -2 && n.alt <= 2) || !(n.oct >= 0 && n.oct <= 9)) problems.push(`measure ${m.n}: bad pitch ${JSON.stringify(n)}`);
        }
      }
    }
  });
  return problems;
}

export function findEvent(score, id) {
  for (let mi = 0; mi < score.measures.length; mi++) {
    const m = score.measures[mi];
    for (const [v, voice] of Object.entries(m.voices)) {
      const idx = voice.findIndex((e) => e.id === id);
      if (idx >= 0) return { mi, voice: v, idx, ev: voice[idx], measure: m };
    }
  }
  return null;
}

// minimal MusicXML <divisions> per quarter that expresses every duration
export function minDivisions(score) {
  let div = 1;
  for (const [mi,m] of score.measures.entries()) {
    div = lcm(div, measureLength(score,mi)[1]);
    for (const voice of Object.values(m.voices)) {
      for (const ev of voice) {
        if (ev.grace) continue;
        const q = ev.dur[0] === "measure" ? ZERO : eventQuarters(ev);
        div = lcm(div, q[1]);
      }
    }
  }
  return div;
}

// all events of a measure in staff order with their onsets: [{ev, voice, staff, onset}]
export function measureEvents(m) {
  const out = [];
  for (const v of Object.keys(m.voices).sort((a, b) => a - b)) {
    const ons = voiceOnsets(m.voices[v]);
    m.voices[v].forEach((ev, i) => out.push({ ev, voice: v, staff: staffOfVoice(v), onset: ons[i] }));
  }
  return out;
}

export function appendMeasure(score) {
  const n = String(score.measures.length + 1);
  score.measures.push({ n, voices: { 1: [], 5: [] } });
  normalize(score);
  return score.measures.length - 1;
}

// deep copy without the private fields; what is saved and what is diffed
export function serialize(score) {
  return JSON.parse(JSON.stringify(score, (k, v) => (k.startsWith("_") ? undefined : v)));
}

export function clone(score) {
  const s = serialize(score);
  s.measures.forEach((m, mi) => {
    const len = measureLength(s, mi);
    for (const voice of Object.values(m.voices)) {
      for (const ev of voice) if (ev.dur[0] === "measure") ev._measureQ = len;
    }
  });
  normalize(s);
  return s;
}

export { eq, lt };
