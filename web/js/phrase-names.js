// What the music on a card is, in words, for the line over its staff. Lionel: "above each phrase or partial, above the
// creature's head, like an F major scale, a descending F major scale, or a C major scale: 5 notes versus a C major
// scale, 8 notes. We should label all of them so that way the people know what they're playing."
//
// Read from the notes on the card itself. A card is often only part of a Piano Attack partial, an octave higher, or the
// other hand's notes, and the partial's name says what the whole of it is: so the partial's own name is used only when
// the card is all of that hand's part, and it never decides what the notes are, only which of the readings that fit
// them is meant (C D E F is C major's first four notes, never F major's). A wrong word teaches a student the wrong
// thing, so when no pattern fits, the words say only what is sure: the tune it is from, or that it is part of a lesson.
//
// labelOf(p, o) -> { text, forms }: forms run from the whole label to the shortest, for a card too narrow for the first
// (cards.js takes the first that fits). p: a phrase (phrases.js); o: { partial, whole, other, piece, src, label }.
// Pure: no page in it.

const MAJOR_KEY = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];
const MINOR_KEY = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "G♯", "A", "B♭", "B"];
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], natural: [0, 2, 3, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11] };
const SCALE_WORD = { major: "major", natural: "natural minor", harmonic: "harmonic minor", minor: "minor" };
const SCALE_SHORT = { major: "maj", natural: "nat min", harmonic: "harm min", minor: "min" };
const CHORDS = [["major", [0, 4, 7]], ["minor", [0, 3, 7]], ["diminished", [0, 3, 6]], ["augmented", [0, 4, 8]], ["7", [0, 4, 7, 10]]];
const CHORD_SHORT = { major: "maj", minor: "min", diminished: "dim", augmented: "aug" };
const SYMBOL = { major: "", minor: "m", diminished: "dim", augmented: "+", 7: "7" };
const INTERVAL = ["Unison", "Half step", "Whole step", "Minor 3rd", "Major 3rd", "Perfect 4th", "Tritone", "Perfect 5th", "Minor 6th", "Major 6th", "Minor 7th", "Major 7th", "Octave"];
const INTERVAL_SHORT = ["Unison", "Half step", "Step", "Min 3rd", "Maj 3rd", "4th", "Tritone", "5th", "Min 6th", "Maj 6th", "Min 7th", "Maj 7th", "Octave"];
const LENGTH = { 2: "a half note", 3: "a dotted half note", 4: "a whole note", 1.5: "a dotted quarter note" };

const pcOf = (m) => ((m % 12) + 12) % 12;
const uniq = (a) => [...new Set(a)];
const flat = (s) => String(s).replace(/b/g, "♭").replace(/#/g, "♯");

// what the partial's name says it is: a key ("Db major", "B harmonic minor"), or a chord ("G7"), to choose among the
// readings that fit the notes
export function hintOf(P) {
  if (!P || !P.name) return {};
  const H = { scaleish: P.kind === "scale" || /^five-finger/.test(P.concept || "") };
  // its key signature: the major key and its minor with those sharps or flats (D E F G in C major is C major's)
  if (Number.isFinite(P.key)) { H.sig = pcOf(7 * P.key); H.sigMinor = pcOf(H.sig + 9); }
  const k = /\b([A-G])([b#♭♯]?)\s+(major|minor|natural minor|harmonic minor|melodic minor)\b/.exec(P.name);
  if (k) {
    H.tonic = pcOf("C D EF G A B".indexOf(k[1]) + (/[b♭]/.test(k[2]) ? -1 : k[2] ? 1 : 0));
    H.spell = k[1] + flat(k[2]);
    H.type = k[3] === "major" ? "major" : /harmonic/.test(k[3]) ? "harmonic" : /natural/.test(k[3]) ? "natural" : "minor";
  }
  const s = /\b([A-G])([b#♭♯]?)7\b/.exec(P.name);
  if (s) { H.root = pcOf("C D EF G A B".indexOf(s[1]) + (/[b♭]/.test(s[2]) ? -1 : s[2] ? 1 : 0)); H.quality = "7"; H.rootSpell = s[1] + flat(s[2]); }
  else if (H.tonic != null) { H.root = H.tonic; H.rootSpell = H.spell; const q = /\b(diminished|augmented)\b/.exec(P.name); H.quality = q ? q[1] : H.type === "major" ? "major" : "minor"; }
  return H;
}

// the forms of a label, longest first, each one different
function made(...forms) {
  const out = uniq(forms.filter((f) => typeof f === "string" && f.trim()).map((f) => f.trim()));
  return { text: out[0], forms: out };
}

// the notes, one event (a note, or a chord's notes from the lowest up) at a time
function eventsOf(p) {
  return p.chords.map((k) => k.map((i) => ({ m: p.notes[i], n: p.names[i] })).sort((a, b) => a.m - b.m));
}

/* ------------------------------------------------------------------ scales -- */
// a run by step, up, down, or up and down (or down and up), read as part of a scale: which notes of which scale
function scaleOf(ms, H, three) {
  let s = ms.slice();
  if (s.length >= 5 && s[s.length - 1] === s[s.length - 2]) s.pop();          // (a run's last note struck again)
  if (s.length < 3) return null;
  const d = s.slice(1).map((x, i) => x - s[i]);
  if (d.some((x) => x === 0 || Math.abs(x) > 3)) return null;
  let turns = 0;
  for (let i = 1; i < d.length; i++) if (Math.sign(d[i]) !== Math.sign(d[i - 1])) turns++;
  if (turns > 1) return null;
  const way = turns === 0 ? (d[0] > 0 ? "up" : "down") : d[0] > 0 ? "up and down" : "down and up";
  // the readings that fit: each note in the scale, each step to the next note of it
  const fits = [];
  for (let t = 0; t < 12; t++) for (const [type, steps] of Object.entries(SCALES)) {
    const deg = (m) => { const r = pcOf(m - t), i = steps.indexOf(r); return i < 0 ? null : Math.floor((m - t - r) / 12) * 7 + i; };
    const ds = s.map(deg);
    if (ds.some((x) => x == null) || ds.slice(1).some((x, i) => Math.abs(x - ds[i]) !== 1)) continue;
    const lo = Math.min(...ds), hi = Math.max(...ds);
    fits.push({ t, type, lo, hi, span: hi - lo + 1, bottom: ((lo % 7) + 7) % 7 === 0, top: ((hi % 7) + 7) % 7 === 0, uses: uniq(s.map((m) => steps.indexOf(pcOf(m - t)))) });
  }
  if (!fits.length) return null;
  // a minor scale that never reaches its sixth or seventh note is as natural as it is harmonic: just "minor"
  for (const f of fits) if (f.type !== "major" && !f.uses.includes(5) && !f.uses.includes(6)) f.type = "minor";
  const minorish = (type) => type !== "major";
  const named = (f) => H.tonic === f.t && (H.type === f.type || (minorish(H.type || "") && minorish(f.type)));
  const signed = (f) => (f.type === "major" && f.t === H.sig) || ((f.type === "natural" || f.type === "minor") && f.t === H.sigMinor);
  const score = (f) => (named(f) ? 100 : 0) + (H.tonic == null && signed(f) ? 50 : 0) + (f.bottom ? 10 : f.top ? 5 : 0) + (f.type === "major" ? 2 : f.type === "minor" ? 1 : 0);
  fits.sort((a, b) => score(b) - score(a));
  const f = fits[0];
  if (f.type === "minor" && H.tonic === f.t && (H.type === "harmonic" || H.type === "natural")) f.type = H.type;     // (the lesson's own minor, which the notes also fit)
  // three notes are a scale only in a scale's own lesson, and only from its first or to its last note
  if (s.length === 3 && !(three && H.tonic === f.t && (f.bottom || f.top))) return null;
  if (s.length === 4 && !f.bottom && !f.top && !named(f) && !(H.tonic == null && signed(f))) return null;
  const key = H.tonic === f.t && H.spell ? H.spell : (f.type === "major" ? MAJOR_KEY : MINOR_KEY)[f.t];
  const first = ((f.lo % 7) + 7) % 7 + 1;
  if (!f.bottom && !f.top && first + f.span - 1 > 8) return null;          // (across the key note: no "notes 6 to 3")
  const count = f.bottom && f.span === 15 ? ["2 octaves", "2 oct"] : f.bottom ? [`${f.span} notes`, `${f.span} notes`] : f.top ? [`top ${f.span} notes`, `top ${f.span}`] : [`notes ${first} to ${first + f.span - 1}`, `${first} to ${first + f.span - 1}`];
  return { key, type: f.type, count, way, bottom: f.bottom };
}
const WAY = { up: ["", ""], down: ["descending", "down"], "up and down": ["up and down", "up/down"], "down and up": ["down and up", "down/up"] };
function scaleLabel(S, what = "scale", extra = "") {
  const base = `${S.key} ${SCALE_WORD[S.type]} ${what}${extra}`, short = `${S.key} ${SCALE_SHORT[S.type]} ${what}${extra}`;
  const [dir, dirS] = WAY[S.way], j = (...a) => a.filter(Boolean).join(", ");
  const [n, nS] = S.count, least = `${S.key} ${SCALE_SHORT[S.type]}`;
  // narrower and narrower, and every form still says which notes of the scale they are (from its key note or not,
  // how many) and which way they go: "down" for "descending", "maj" for "major", then no "scale" (then, from label(),
  // the notes themselves). "D major scale" alone would say E F# G A starts on D, "C major scale" not that it is 5 notes
  return { ...made(j(base, n, dir), j(base, n, dirS), j(short, n, dirS), j(least, n, dirS), j(least, nS, dirS)), of: `the ${base}`, weak: true };
}

/* ------------------------------------------------------------------ chords -- */
// the chord whose notes these are, all of them (D F G is no G7: it has no B), or null
function chordOf(pcs, H, bass) {
  const P = uniq(pcs), out = [];
  for (let r = 0; r < 12; r++) for (const [q, iv] of CHORDS) {
    const set = iv.map((x) => (x + r) % 12);
    if (!P.every((x) => set.includes(x)) || !P.includes(r)) continue;
    if (P.length !== iv.length) continue;
    out.push({ r, q });
  }
  if (out.some((c) => c.q !== "7")) for (let i = out.length - 1; i >= 0; i--) if (out[i].q === "7") out.splice(i, 1);
  if (!out.length) return null;
  out.sort((a, b) => (b.r === H.root && b.q === H.quality) - (a.r === H.root && a.q === H.quality) || (b.r === bass) - (a.r === bass));
  const c = out[0];
  c.name = (c.r === H.root && H.rootSpell ? H.rootSpell : (c.q === "minor" ? MINOR_KEY : MAJOR_KEY)[c.r]);
  c.word = c.q === "7" ? `${c.name}7` : `${c.name} ${c.q}`;
  c.short = c.q === "7" ? `${c.name}7` : `${c.name} ${CHORD_SHORT[c.q]}`;
  c.symbol = c.name + SYMBOL[c.q];
  return c;
}
const INVERSION = ["", "first inversion", "second inversion", "third inversion"], INV_SHORT = ["", "1st inv", "2nd inv", "3rd inv"];
const inversionOf = (c, bass) => Math.max(0, CHORDS.find(([q]) => q === c.q)[1].findIndex((x) => (x + c.r) % 12 === bass));

// a chord's notes one at a time: an arpeggio (up an octave or more, a note of the chord at a time), an Alberti bass,
// or a broken chord
function brokenChord(ms, H) {
  if (ms.length < 3) return null;
  const c = chordOf(ms.map(pcOf), H, pcOf(Math.min(...ms)));
  if (!c) return null;
  if (ms.length >= 4 && ms.length % 4 === 0) {
    const g = ms.slice(0, 4);
    if (g[0] < g[2] && g[2] < g[1] && g[1] === g[3] && ms.every((m, i) => m === g[i % 4])) return { ...made(`Alberti bass in ${c.word}`, `Alberti bass, ${c.short}`, `Alberti, ${c.short}`), of: `an Alberti bass in ${c.word}`, chord: true };
  }
  // the chord's notes from the lowest up: an arpeggio goes from each to the next
  const tones = CHORDS.find(([q]) => q === c.q)[1].map((x) => (x + c.r) % 12), ladder = [];
  for (let m = Math.min(...ms); m <= Math.max(...ms); m++) if (tones.includes(pcOf(m))) ladder.push(m);
  const at = ms.map((m) => ladder.indexOf(m)), d = at.slice(1).map((x, i) => x - at[i]);
  const art = /^[AEF]/.test(c.word) ? "an" : "a";
  if (d.some((x) => x === 0)) return { ...made(`${c.word} broken chord`, `${c.short} broken chord`), of: `${art} ${c.word} broken chord`, weak: true, chord: true };
  let turns = 0;
  for (let i = 1; i < d.length; i++) if (Math.sign(d[i]) !== Math.sign(d[i - 1])) turns++;
  const span = Math.max(...ms) - Math.min(...ms);
  const way = d.every((x) => Math.abs(x) === 1) && turns <= 1 ? (turns === 0 ? (d[0] > 0 ? "up" : "down") : d[0] > 0 ? "up and down" : "down and up") : null;
  const [dir, dirS] = way ? WAY[way] : ["", ""], j = (...a) => a.filter(Boolean).join(", ");
  if (way && span >= 12) {
    const oct = span >= 24 ? ["2 octaves", "2 oct"] : ["", ""];
    return { ...made(j(`${c.word} arpeggio`, oct[0], dir), j(`${c.word} arpeggio`, oct[0], dirS), j(`${c.word} arpeggio`, oct[1], dirS), j(`${c.short} arpeggio`, oct[1], dirS), j(`${c.short} arp`, oct[1], dirS)), of: `the ${c.word} arpeggio`, weak: true, chord: true };
  }
  return { ...made(j(`${c.word} broken chord`, dir), j(`${c.word} broken chord`, dirS), j(`${c.short} broken chord`, dirS)), of: `${art} ${c.word} broken chord`, weak: true, chord: true };
}

// chords struck whole: one (or the same one again), or a few different ones
function blockChords(ev, H) {
  const cs = ev.map((e) => chordOf(e.map((x) => pcOf(x.m)), H, pcOf(e[0].m)));
  if (cs.some((c) => !c)) return null;
  if (cs.every((c) => c.r === cs[0].r && c.q === cs[0].q)) {
    const c = cs[0], inv = inversionOf(c, pcOf(ev[0][0].m)), size = ev[0].length;
    const what = c.q === "7" ? "chord" : size === 3 ? "triad" : "chord", n = size > 3 && c.q !== "7" ? `${size} notes` : "";
    const j = (...a) => a.filter(Boolean).join(", ");
    return made(j(`${c.word} ${what}`, n, INVERSION[inv]), j(`${c.word} ${what}`, n, INV_SHORT[inv]), j(`${c.short} ${what}`, n, INV_SHORT[inv]), j(c.short, n, INV_SHORT[inv]));
  }
  if (ev.length > 4) return null;
  const list = cs.map((c) => c.symbol);
  return made(`Chords: ${list.join(", ")}`, list.join(", "), list.join(" "));
}

/* --------------------------------------------------------- notes and steps -- */
const intervalOf = (a, b) => Math.abs(b - a);
function twoNotes(e0, e1) {
  const iv = intervalOf(e0.m, e1.m);
  if (iv === 0 || iv > 12) return null;
  const up = e1.m > e0.m ? "up" : "down";
  return made(`${INTERVAL[iv]} ${up}: ${e0.n} to ${e1.n}`, `${INTERVAL[iv]} ${up}`, `${INTERVAL_SHORT[iv]} ${up}`);
}
// the same notes struck again, one key or a few each in turn: C C C C, or E E E G G G
function repeated(ms, names) {
  const runs = [];
  for (let i = 0; i < ms.length; i++) if (i && ms[i] === ms[i - 1]) runs[runs.length - 1].k++; else runs.push({ m: ms[i], n: names[i], k: 1 });
  if (runs.some((r) => r.k < 2) || runs.length > 3) return null;
  const which = uniq(runs.map((r) => r.n)), list = which.length === 1 ? which[0] : which.slice(0, -1).join(", ") + " and " + which[which.length - 1];
  return made(`Repeated notes: ${list}`, "Repeated notes", "Repeats");
}
// two keys in turn: a neighbour note (C D C), or an interval to and fro (C F C F)
function alternating(ms, names) {
  if (ms.length < 3 || uniq(ms).length !== 2 || ms.some((m, i) => m !== ms[i % 2])) return null;
  const iv = intervalOf(ms[0], ms[1]);
  if (iv > 12) return null;
  if (ms.length === 3 && iv <= 2) { const w = ms[1] > ms[0] ? "Upper" : "Lower"; return made(`${w} neighbour: ${names.join(" ")}`, `${w} neighbour`); }
  if (iv === 12) return made(`Octave leaps: ${names[0]} to ${names[1]}`, `Octave leaps on ${names[0]}`, "Octave leaps");
  const shown = ms.length <= 4 ? names.join(" ") : `${names[0]} and ${names[1]}, back and forth`;
  return made(`${INTERVAL[iv]}: ${shown}`, `${INTERVAL[iv]}, back and forth`, INTERVAL[iv], INTERVAL_SHORT[iv]);
}
// a third, then a step on, again and again: C E, D F, E G
function brokenThirds(ms) {
  if (ms.length < 4 || ms.length % 2) return null;
  const pairs = []; for (let i = 0; i < ms.length; i += 2) pairs.push([ms[i], ms[i + 1]]);
  const dir = Math.sign(pairs[0][1] - pairs[0][0]);
  if (!pairs.every(([a, b]) => Math.sign(b - a) === dir && [3, 4].includes(Math.abs(b - a)))) return null;
  const walk = pairs.slice(1).map((p, i) => p[0] - pairs[i][0]);
  if (!walk.every((w) => Math.abs(w) <= 2 && w !== 0 && Math.sign(w) === Math.sign(walk[0]))) return null;
  const way = walk[0] > 0 ? "up" : "down";
  return { ...made(`Broken thirds walking ${way}`, `Broken 3rds, ${way}`), of: `broken thirds walking ${way}`, ofShort: `broken 3rds, ${way}` };
}
// a run by step that is no scale (three notes of a lesson that is not about scales, say): its notes
function steps(ms, names) {
  if (ms.length < 3 || ms.length > 5) return null;
  const d = ms.slice(1).map((x, i) => x - ms[i]);
  if (!d.every((x) => x !== 0 && Math.abs(x) <= 2 && Math.sign(x) === Math.sign(d[0]))) return null;
  const w = d[0] > 0 ? "up" : "down", chrom = d.every((x) => Math.abs(x) === 1) ? "Chromatic steps" : "Steps";
  return { ...made(`${chrom} ${w}: ${names.join(" ")}`, `${chrom} ${w}`, chrom === "Steps" ? "" : `Half steps ${w}`), weak: chrom === "Steps" };
}

// two notes struck together, again and again: the same two, a scale in octaves, or thirds (sixths) walking by step
function pairs(ev, H, three) {
  const ivs = ev.map((e) => intervalOf(e[0].m, e[1].m)), lows = ev.map((e) => e[0].m);
  if (ev.every((e) => e[0].m === ev[0][0].m && e[1].m === ev[0][1].m)) {
    const iv = ivs[0], a = ev[0][0].n, b = ev[0][1].n;
    if (iv === 12) return made(`Octave on ${a}, together`, `Octave on ${a}`, "Octave");
    if (iv > 12) return null;
    return made(`${INTERVAL[iv]}: ${a} and ${b} together`, `${INTERVAL[iv]}, together`, INTERVAL[iv], INTERVAL_SHORT[iv]);
  }
  if (ivs.every((x) => x === 12)) {
    const S = scaleOf(lows, H, three);
    if (S) return scaleLabel(S, "scale", " in octaves");
    if (ev.length <= 3) { const list = ev.map((e) => e[0].n).join(" to "); return made(`Octaves: ${list}`, "Octaves"); }
    return null;
  }
  const d = lows.slice(1).map((x, i) => x - lows[i]);
  if (!d.every((x) => x !== 0 && Math.abs(x) <= 2 && Math.sign(x) === Math.sign(d[0]))) return null;
  const w = d[0] > 0 ? "up" : "down";
  if (ivs.every((x) => x === 3 || x === 4)) return { ...made(`Thirds walking ${w}`, `3rds walking ${w}`, `3rds ${w}`), of: `thirds walking ${w}`, ofShort: `3rds, ${w}` };
  if (ivs.every((x) => x === 8 || x === 9)) return { ...made(`Sixths walking ${w}`, `6ths walking ${w}`, `6ths ${w}`), of: `sixths walking ${w}`, ofShort: `6ths, ${w}` };
  return null;
}
// a bass note, then the rest of its chord twice: a waltz's bass
function waltz(ev, H) {
  if (ev.length % 3 || !ev.every((e, i) => (i % 3 === 0 ? e.length === 1 : e.length >= 2))) return null;
  for (let i = 0; i < ev.length; i += 3) if (ev[i + 1].some((x, k) => x.m !== ev[i + 2][k]?.m) || ev[i + 1].length !== ev[i + 2].length) return null;
  const c = chordOf(ev.flat().map((x) => pcOf(x.m)), H, pcOf(ev[0][0].m));
  if (!c || c.r !== pcOf(ev[0][0].m)) return null;
  return { ...made(`Waltz bass in ${c.word}`, `Waltz bass, ${c.short}`, `Waltz, ${c.short}`), of: `a waltz bass in ${c.word}`, chord: true };
}

// what the notes are, if they make one of the patterns above
export function patternOf(p, H = {}, three = !!H.scaleish) {
  const ev = eventsOf(p);
  if (!ev.length) return null;
  if (ev.every((e) => e.length === 1)) {
    const ms = ev.map((e) => e[0].m), names = ev.map((e) => e[0].n);
    if (ms.length === 2) return twoNotes(ev[0][0], ev[1][0]) || repeated(ms, names);
    const S = scaleOf(ms, H, three);
    return repeated(ms, names) || alternating(ms, names) || (S && scaleLabel(S)) || brokenChord(ms, H) || brokenThirds(ms) || steps(ms, names);
  }
  if (ev.every((e) => e.length >= 3)) return blockChords(ev, H);
  if (ev.every((e) => e.length === 2)) return pairs(ev, H, three);
  return waltz(ev, H);
}

/* --------------------------------------------------------------- the words -- */
// the partial's own name, without the hand it was written for (the card says that with its clef)
export const cleanName = (s) => String(s || "")
  .replace(/,? \(LH\)/g, "")
  .replace(/,\s*(right|left) hand(?=[:,]|$)/gi, "")
  .replace(/,\s*(both hands|hands together)(?=[:,]|$)/gi, "")
  .replace(/\b(Eb|Bb|Ab|Db|Gb|Cb|Fb)\b/g, (m) => flat(m))
  .replace(/\s+/g, " ").trim();
// a piece's title: its name without the part of it ("Ode to Joy, the opening": Ode to Joy; "Twinkle, Twinkle" stays)
const titleOf = (s) => cleanName(s).split(/, (?=[a-z0-9])/)[0];
const noParen = (s) => s.replace(/\s*\([^)]*\)/g, "").trim();
// and shorter still, for a narrow card: without the composer, when what is left is still a name ("Sonata in C",
// "Arabesque", but not "Fifth"), and then its first words ("When the Saints", never "Prelude in E" of E minor)
const ORDINAL = /^(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)$/i;
function shortTitles(title) {
  const plain = noParen(title), bare = plain.replace(/^\S+'s\s+/, ""), out = [plain];
  if (bare !== plain && !(bare.split(" ").length === 1 && ORDINAL.test(bare))) out.push(bare);
  const last = out[out.length - 1];
  if (last.length > 18) {
    const w = last.split(" ").slice(0, 3);
    while (w.length > 1 && /^(the|to|of|in|a|an|and|go|no\.|[A-G][♯♭]?)$/i.test(w[w.length - 1])) w.pop();
    out.push(w.join(" "));
  }
  return out;
}
// who wrote it, when the title says ("Chopin's Prelude in E minor", "The Entertainer (Joplin)")
function composerOf(title) {
  const who = (/^(\S+)'s\s/.exec(title) || /\(([^)\u2013]+)[)\u2013]/.exec(title) || [])[1];
  return who && /^[A-Z]\S*[a-z]$/.test(who) && !/^(Op|No|WTC)\b/.test(who) ? who : null;
}
// a lesson's name cut short at its first "over", "in", "rising" or the like: "a melody over a held bass note" is
// "a melody", "a progression in C major" "a progression", "broken thirds walking up" "broken thirds"
function trims(s) {
  const out = [], m = /^(.+?)\s(over|in|rising|falling|walking|by|with|on|from|up|down)\s/.exec(s + " ");
  if (m && m[1].split(" ").length >= 2) out.push(m[1]);
  return out;
}
const COMMON = new Set(["A", "An", "The", "Run", "Steps", "Half", "Long", "Dotted", "Repeated", "Thirds", "Sixths", "Upper", "Lower", "Passing", "Hands", "Alternating", "Parallel", "Waltz", "Alberti", "Broken", "Progression", "Cadence", "Octave", "Major", "Minor", "Perfect", "Off-beat", "Skips", "Walking"]);
const SINGULAR = new Set(["Run", "Progression", "Cadence", "Waltz", "Alberti"]);
// as it reads after "Part of": "a progression in C major", "parallel thirds", "Hanon No. 1"
const lower = (s) => { const w = s.split(" ")[0]; return !COMMON.has(w) ? s : (SINGULAR.has(w) ? (w === "Alberti" ? "an " : "a ") : "") + s[0].toLowerCase() + s.slice(1); };
// shorter and shorter: without what comes after a colon, then without the last of its clauses
function shorter(s) {
  const out = [s];
  let t = s;
  if (t.includes(":")) out.push((t = t.split(":")[0].trim()));
  while (t.includes(", ")) out.push((t = t.slice(0, t.lastIndexOf(", "))));
  if (/\(/.test(t)) out.push(noParen(t));
  return out;
}
const handWord = (h) => (h === "l" ? "left hand" : "right hand");
// the pieces: a tune, or Hanon's exercise
const isPiece = (P) => !!P && (P.kind === "tune" || P.concept === "hanon-1");
// lessons named for what they teach (a rhythm, a figure, a cadence): their own name says it best when the card is all of it
const NAMED_CONCEPTS = /^(chromatic|sharp|flat|hands-together|alternating|melody-over|parallel-thirds)/;
const isNamed = (P) => !!P && (["rhythm", "figure", "cadence"].includes(P.kind) || NAMED_CONCEPTS.test(P.concept || ""));

function oneNote(p, P) {
  const e = eventsOf(p)[0][0], n = e.n, middle = e.m === 60;
  const len = P && P.kind === "rhythm" ? LENGTH[p.beats?.[0]] : null;
  if (len) return made(`${middle ? "Middle C" : n}, ${len}`, `${middle ? "Middle C" : n}, ${len.replace(/^a /, "")}`, middle ? "Middle C" : `The note ${n}`, n);
  return middle ? made("Middle C", "C") : made(`The note ${n}`, `Note ${n}`, n);
}
// a passage of a score: where it is in it
function barsOf(piece, src) {
  const bar = (s) => parseInt(String(s.m), 10);
  const a = bar(src[0]), b = bar(src[src.length - 1]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const where = a === b ? (a === 0 ? "the pickup" : `bar ${a}`) : a === 0 ? `pickup to bar ${b}` : `bars ${a} to ${b}`;
  const W = where[0].toUpperCase() + where.slice(1), short = a === 0 ? (a === b ? "Pickup" : `Pickup-bar ${b}`) : a === b ? `Bar ${a}` : `Bars ${a}-${b}`;
  return made(`${piece}, ${where}`, W, short);
}
function pieceLabel(P, o, h) {
  const title = titleOf(P.name), short = shortTitles(title);
  if (o.whole && !o.other) {
    if (P.hands === "rl") return made(`${cleanName(P.name)}, ${handWord(h)}`, `${title}, ${handWord(h)}`, `${short[0]}, ${handWord(h)}`, ...short);
    return made(cleanName(P.name), title, ...short);
  }
  // a part of it: "From" it while there is room for the word; on the narrowest card the title alone, or its composer
  const who = composerOf(title);
  return made(`From ${title}`, ...short.map((s) => `From ${s}`), ...short, who && `From ${who}`);
}
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// and, last, with "3rds" for "thirds" (the short forms may say it as a score does)
const digits = (forms) => [...forms, ...forms.map((f) => f.replace(/\bthirds\b/g, "3rds").replace(/\bsixths\b/g, "6ths"))];
function fallback(p, o, h) {
  const P = o.partial;
  if (!P) return describe(p);
  const name = cleanName(P.name), forms = shorter(name);
  // a melody over something: the right hand plays the melody, the left what is under it
  const over = P.hands === "rl" && /^A melody over (.+)$/i.exec(forms[forms.length - 1]);
  if (o.whole && !o.other) {
    if (P.hands !== "rl") return made(...forms);
    // one hand's part of a lesson for both: its name and the hand ("Alternating hands, left hand"; a name that already
    // speaks of the hands after its colon keeps only what comes before it)
    const said = /\b(left|right|both)\b/.test(name.split(":").slice(1).join(":")), own = said ? forms.slice(1) : forms;
    const bare = own[own.length - 1].replace(/^(A|An|The) /, "");          // ("A full C major chord": "Full C major chord")
    return made(...own.map((f) => `${f}, ${handWord(h)}`), ...own, over ? (h === "l" ? cap(over[1]) : "The melody") : cap(bare));
  }
  // a part of it: of the pattern the whole of it makes ("Part of broken thirds walking up"), else of the lesson it is
  // from, never the lesson's name alone, which would say the card is all of it
  const W = o.full && !isNamed(P) ? label(o.full, { ...o, whole: true, full: null }) : null;
  if (W && W.of && !W.chord) return made(...digits([W.of].map((t) => `Part of ${t}`)), W.ofShort && `Part of ${W.ofShort}`);
  if (W && W.chord) return describe(p);
  const of = forms.map(lower), last = of[of.length - 1];
  const less = over ? (h === "l" ? [over[1], /bass/.test(over[1]) && "the bass"].filter(Boolean) : ["the melody"]) : trims(last);
  return made(...(P.hands === "rl" ? of.map((f) => `Part of ${f}, ${handWord(h)}`) : []), ...digits([...of, ...less].map((f) => `Part of ${f}`)));
}

// what the notes are, said plainly, when no pattern names them: "Notes: D F G F D"; chords as their notes, lowest
// first ("Chords: C E G, G D G", or one alone "Together: C G C")
function describe(p, word = "Notes") {
  const ev = eventsOf(p), one = (e) => e.map((x) => x.n).join(" ");
  if (ev.every((e) => e.length === 1)) { const list = one(ev.flat().map((x) => [x]).flat()); return made(`${word}: ${list}`, list); }
  if (ev.length === 1) return made(`Together: ${one(ev[0])}`, one(ev[0]));
  const list = ev.map(one).join(", ");
  return made(`${ev.every((e) => e.length > 1) ? "Chords" : word}: ${list}`, list);
}
// a lesson for both hands is named for the two together ("Hands together", "A melody over an Alberti bass",
// "Parallel thirds"), which is never what one hand's card plays alone: its card says what its own notes are. A
// cadence's left hand is its bass, whatever chord its notes might also spell (C A F is the bass of C Am F, no F major)
const isCadence = (P) => P.kind === "cadence";
function oneHandOf(p, P, h) {
  const ev = eventsOf(p);
  if (h === "l" && isCadence(P) && ev.every((e) => e.length === 1)) return describe(p, "Bass notes");
  return patternOf(p, hintOf(P)) || describe(p, h === "l" && /melody over|bass/i.test(P.name) ? "Bass notes" : /^A melody over/i.test(P.name) ? "Melody" : "Notes");
}

// the label of a phrase. o.partial: the Piano Attack partial it was cut from (null: written out); o.whole: the card is
// every note of that hand's part of it; o.other: the hand plays the other hand's notes of a one-hand partial; o.piece
// and o.src: the score a written-out passage is from, and where in it; o.label: words given with it
export function labelOf(p, o = {}) {
  const { forms } = label(p, o), plain = describe(p).forms, notes = plain[plain.length - 1];
  // and, should none of them fit the card, the notes themselves: never a shorter form that says less, or wrongly
  return made(...forms, notes.length < forms[forms.length - 1].length && notes);
}
function label(p, o) {
  const P = o.partial || null, h = p.hand;
  if (o.label) return made(...shorter(o.label));
  if (o.piece && o.src && o.src.length) { const b = barsOf(o.piece, o.src); if (b) return b; }
  if (p.notes.length === 1) return oneNote(p, P);
  if (isPiece(P)) return pieceLabel(P, o, h);
  if (P && P.hands === "rl") return oneHandOf(p, P, h);
  if (isNamed(P) && o.whole && !o.other) return fallback(p, o, h);
  // the notes' own pattern; in a lesson named for something else (a progression's bass C A F is no F major broken
  // chord), only the plainest: an interval, a repeated note, a neighbour, a chord struck
  const pat = patternOf(p, hintOf(P));
  return pat && !(pat.weak && isNamed(P)) ? pat : fallback(p, o, h);
}
