// The phrases over the enemies' heads, cut from Piano Attack's partials with
// Piano Attack's own parser. Pure: no page in it.
import { parseHand } from "./attack-core.js";

const DUR = { whole: "w", half: "h", quarter: "q", eighth: "e", "16th": "s", "32nd": "t" };
const ALT = { "-1": "b", 0: "", 1: "#" };
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];

const wordOf = (ev) => ev.notes.map((n) => `${n.step}${ALT[n.alt]}${n.oct}`).join("+") + DUR[ev.dur[0]] + (ev.dur[1] ? "." : "");

// one phrase: { id, from, hand, name, key, notes: [midi], names: ["C", ...], text: "C4q D4q", sheet }
// chords: which of the notes go together, [[0], [1, 2], ...], from the lowest up
// spec: a partial's id, or { from, start, count, hand, shift }: a part of it in
// notes, in which hand, and moved by how many octaves
export function buildPhrase(id, spec, partial, hand = "r") {
  if (typeof spec === "string") spec = { from: spec };
  if (spec.text) partial = { name: spec.name || id, [spec.hand || hand]: spec.text };      // written out, not cut from a partial
  if (!partial) throw new Error(`phrase ${id}: no partial called ${spec.from}`);
  const h = spec.hand || hand, written = (h === "l" ? partial.l || partial.r : partial.r || partial.l) || "";
  const allEvents = parseHand(written);
  const fullNotes = allEvents.filter((ev) => !ev.rest);
  const start = spec.start || 0, count = spec.count || fullNotes.length;
  const part = fullNotes.slice(start, start + count);
  if (!part.length) throw new Error(`phrase ${id}: an empty part of ${spec.from}`);
  const hasRests = !spec.start && !spec.count && allEvents.length !== fullNotes.length;
  const renderEvents = hasRests ? allEvents : part;
  const renderWord = (ev) => ev.rest ? `r${DUR[ev.dur[0]]}${ev.dur[1] ? "." : ""}` : wordOf(ev);
  const p = {
    id, from: spec.from, hand: h, name: partial.name, key: spec.key | 0,          // accidentals are written before their notes: no key signature
    notes: part.flatMap((ev) => ev.notes.map((n) => n.midi)),
    names: part.flatMap((ev) => ev.notes.map((n) => n.step + (n.alt > 0 ? "♯" : n.alt < 0 ? "♭" : ""))),
    chords: [],
    text: part.map(wordOf).join(" "),
    beats: part.map((ev) => ev.beats),
    beams: Array.isArray(spec.beams) ? spec.beams : null,
  };
  if (hasRests) {
    p.renderText = renderEvents.map(renderWord).join(" ");
    p.renderBeats = renderEvents.map((ev) => ev.beats);
  }
  let at = 0;
  for (const ev of part) { p.chords.push(ev.notes.map((_, k) => at + k)); at += ev.notes.length; }
  const o = spec.shift | 0;
  if (o) {
    const shiftOct = (s) => s.replace(/([A-G][#b]?)(\d)/g, (m, st, oct) => st + (+oct + o));
    p.text = shiftOct(p.text);
    if (p.renderText) p.renderText = shiftOct(p.renderText);
    p.notes = p.notes.map((n) => n + 12 * o);
  }
  p.sheet = `${p.hand}|${p.key}|${p.renderText || p.text}${p.beams ? "|" + JSON.stringify(p.beams) : ""}`;
  // a phrase cut from a score brings the score's own notation (its bars, beams and clefs)
  if (spec.xml && !o) { p.xml = spec.xml; p.src = spec.src || null; p.sheet = `xml|${p.hand}|${p.text}|${hashOf(spec.xml)}`; }
  return p;
}

const hashOf = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + s.length; };

// the notes a phrase may begin with, and those that may come next in an attack
export const firsts = (p) => p.chords[0].map((i) => p.notes[i]);
export const wants = (p, A) => p.chords[A.chord].filter((i) => !A.got.includes(i));

export function buildPhrases(specs, partials, hand = "r") {
  const list = Array.isArray(partials) ? partials : partials.partials;
  const byId = partials.byId || (partials.byId = new Map(list.map((p) => [p.id, p])));
  const out = {};
  for (const [id, spec] of Object.entries(specs)) out[id] = buildPhrase(id, spec, byId.get(typeof spec === "string" ? spec : spec.from), hand);
  return out;
}

export const isWhite = (midi) => [0, 2, 4, 5, 7, 9, 11].includes(((midi % 12) + 12) % 12);
export const letterOf = (midi) => {
  const pc = ((midi % 12) + 12) % 12, i = [0, 2, 4, 5, 7, 9, 11].indexOf(pc);
  return i >= 0 ? LETTERS[i] : { 1: "C♯", 3: "E♭", 6: "F♯", 8: "A♭", 10: "B♭" }[pc];
};
export const nameOf = (midi) => letterOf(midi) + (Math.floor(midi / 12) - 1);
