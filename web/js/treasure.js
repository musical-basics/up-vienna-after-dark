// Treasure chests: where they stand in a run, and the chest's run of chords and scales (pure).
//
// Lionel, Dec 5 2026: "instead of having the one with one piece of sheet music appear, it should be like you
// have different scales and different chords appear. Every one increases with every successful play. 1. 1x coins
// 2. 2x coins 3. 3x coins. The first one can be C major, the next one can be A minor, the next one can be a C major
// scale, etc."
//
// Opening a chest starts a run: one task at a time (a chord, a scale, later an arpeggio), always the same ladder from
// the C major chord on (config.js chests.ladder), so a player learns it. Every task played right banks one step more:
// after the first the chest holds 1x its base, after the second 2x, and so on. The run ends at the first wrong note,
// when a task's own time runs out, or at the ladder's end; the chest pays the step reached (nothing before the first).
// Mouse mode plays the same ladder by clicking the chest's keys, and pays the same for the same step.
import { rngOf } from "./core.js";
import { isWhite } from "./phrases.js";

const pcOf = (m) => ((m % 12) + 12) % 12;
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"], NATURAL = [0, 2, 4, 5, 7, 9, 11];
const STEPS = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };          // a minor scale is the natural minor
const DEGREES = { chord: [0, 2, 4], scale: [0, 1, 2, 3, 4, 5, 6, 7], arpeggio: [0, 2, 4, 7] };
const ACC = { "-2": "𝄫", "-1": "♭", 0: "", 1: "♯", 2: "𝄪" }, ACC_TEXT = { "-1": "b", 0: "", 1: "#" };
// where a hand's tasks may lie: the right hand at or above G3, the left at or below G4, as cards do everywhere; and the
// middle they lie nearest when the level gives no keys of its own
export const REACH = { r: { low: 55, high: 84, mid: 66 }, l: { low: 36, high: 67, mid: 50 } };

// Deterministic schedule of chest levels for a campaign run (gaps of 2 to 5 levels).
export function chestSchedule(seed = 1, maxLevel = 50, cfg = null) {
  const gapMin = cfg?.chests?.gapMin ?? 2;
  const gapMax = cfg?.chests?.gapMax ?? 5;
  const rng = rngOf((seed | 0) * 997 + 131);
  const out = new Set();
  let cur = gapMin + Math.floor(rng() * (gapMax - gapMin + 1));
  while (cur <= maxLevel) {
    out.add(cur);
    cur += gapMin + Math.floor(rng() * (gapMax - gapMin + 1));
  }
  return out;
}

export function isChestLevel(seed, level, maxLevel = 50, cfg = null) {
  return chestSchedule(seed, maxLevel, cfg).has(level);
}

// "B♭ major scale": its key note, major or minor, and what is played
export function parseTask(spec) {
  const m = /^([A-G])([♯♭#b]?) (major|minor) (chord|scale|arpeggio)$/.exec(String(spec).trim());
  if (!m) throw new Error(`chest ladder: cannot read "${spec}"`);
  const letter = LETTERS.indexOf(m[1]), acc = /[♯#]/.test(m[2]) ? 1 : /[♭b]/.test(m[2]) ? -1 : 0;
  return { letter, acc, tonic: m[1] + ACC[acc], pc: pcOf(NATURAL[letter] + acc), mode: m[3], kind: m[4] };
}

// the notes of a task, spelled as its key spells them, from a key note at `root` (a MIDI number)
function notesOf(T, root) {
  const steps = STEPS[T.mode];
  return DEGREES[T.kind].map((d) => {
    const midi = root + steps[d % 7] + 12 * Math.floor(d / 7), letter = (T.letter + d) % 7;
    const acc = ((pcOf(midi) - NATURAL[letter] + 18) % 12) - 6;
    return { midi, name: LETTERS[letter] + ACC[acc], token: LETTERS[letter] + (ACC_TEXT[acc] ?? "") + (Math.floor((midi - acc) / 12) - 1) };
  });
}

// the octave a task is played in: within the hand's reach, its middle nearest the middle of the keys the level gives
// that hand (the octave he has been playing in), else the hand's own middle
export function placeTask(T, hand = "r", keys = null) {
  const R = REACH[hand === "l" ? "l" : "r"];
  const mid = keys && keys.length ? Math.max(R.low + 6, Math.min(R.high - 6, (Math.min(...keys) + Math.max(...keys)) / 2)) : R.mid;
  let best = null;
  for (let root = T.pc; root <= 127; root += 12) {
    const ns = notesOf(T, root), lo = ns[0].midi, hi = ns[ns.length - 1].midi;
    if (lo < R.low || hi > R.high) continue;
    const d = Math.abs((lo + hi) / 2 - mid), tie = Math.abs((lo + hi) / 2 - R.mid);
    if (!best || d < best.d - 1e-9 || (Math.abs(d - best.d) <= 1e-9 && tie < best.tie)) best = { d, tie, ns };
  }
  return best.ns;
}

// how long a task has: a chord the time of today's shortest chest, a one-octave scale (8 notes) that of today's longest,
// a run of n notes its share between them
export function taskTime(cfg, kind, n) {
  const T = (cfg.chests || cfg).time;
  return kind === "chord" ? T.chord : T.chord + ((T.scale - T.chord) * (n - 1)) / 7;
}

const listOf = (names) => (names.length <= 2 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
// one task of the ladder, ready to play: what it is in words (as the cards say it), its notes and their names
export function makeTask(cfg, spec, { hand = "r", keys = null, mouse = false, index = 0 } = {}) {
  const T = parseTask(spec), ns = placeTask(T, hand, keys), names = ns.map((n) => n.name);
  const label = `${T.tonic} ${T.mode} ${T.kind}`;
  const how = T.kind === "chord" ? (mouse ? `Click ${listOf(names)}` : `Press ${listOf(names)} together`)
    : T.kind === "scale" ? `${mouse ? "Click" : "Play"} ${names.join(" ")}, one octave up${T.mode === "minor" ? " (natural minor)" : ""}`
    : `${mouse ? "Click" : "Play"} ${names.join(" ")}, one note at a time, up`;
  return {
    index, spec, label, kind: T.kind, mode: T.mode, hand,
    notes: ns.map((n) => n.midi), names,
    text: T.kind === "chord" ? ns.map((n) => n.token).join("+") + "w" : ns.map((n) => n.token + "q").join(" "),
    lesson: hand === "l" ? `Left hand: ${how[0].toLowerCase()}${how.slice(1)}` : how,
    time: taskTime(cfg, T.kind, ns.length),
  };
}

// what the chest holds after `step` tasks played right: step times the base, nothing before the first
export const chestCoins = (cfg, step) => Math.max(0, step | 0) * (cfg.chests || cfg).base;

export function createTreasureRun(cfg, { control = "piano", hand = "r", keys = null } = {}) {
  const C = cfg.chests, mouse = control === "mouse";
  hand = hand === "l" ? "l" : "r";
  const ch = {
    control, hand, keys: keys && keys.length ? [...keys] : null, mouse,
    ladder: C.ladder.length,
    base: C.base,
    // a chord's notes struck together (within the chest's chord window) on a piano; a mouse clicks them one by one
    together: !mouse,
    chordWindow: (C.chordWindowMs || 220) / 1000,
    grace: (C.graceMs ?? C.chordWindowMs ?? 220) / 1000,
    countdownTotal: C.countdown,
    countdown: C.countdown,
    phase: "countdown", // "countdown" -> "active" -> "done"
    step: 0,            // tasks played right: the multiplier the chest holds
    coins: 0,           // what it holds: step times the base
    task: null,
    timeLeft: 0,
    i: 0,               // the next note of a scale or an arpeggio
    got: [],            // a chord's notes so far [{ pc, t }]
    done: [],           // the keys played right in this task, to show on the chest's keyboard
    last: null,         // the task just played: its last notes and when, struck again a moment later they do no harm
    why: null,          // how the run ended: "wrong", "time" or "all"
    wrong: null,        // the wrong key
    elapsed: 0,
    claimed: false,
  };
  ch.task = makeTask(cfg, C.ladder[0], { hand, keys: ch.keys, mouse, index: 0 });
  ch.timeLeft = ch.task.time;
  ch.cfg = cfg;
  return ch;
}

function finish(ch, why) {
  ch.phase = "done";
  ch.why = why;
  ch.timeLeft = Math.max(0, ch.timeLeft);
  ch.coins = chestCoins(ch.cfg, ch.step);
}

export function stepTreasure(ch, dt) {
  if (!ch || !(dt > 0) || ch.phase === "done") return ch;
  ch.elapsed += dt;
  if (ch.phase === "countdown") {
    ch.countdown = Math.max(0, ch.countdown - dt);
    if (ch.countdown <= 0) {
      ch.phase = "active";
      ch.timeLeft = ch.task.time;
    }
    return ch;
  }
  ch.timeLeft = Math.max(0, ch.timeLeft - dt);
  if (ch.timeLeft <= 0) finish(ch, "time");
  return ch;
}

// the task is played: one step more, and the next task, with its own time
function climb(ch, lastPcs) {
  ch.step++;
  ch.coins = chestCoins(ch.cfg, ch.step);
  ch.last = { pcs: lastPcs, t: ch.elapsed };
  ch.got = []; ch.i = 0; ch.done = [];
  const next = ch.task.index + 1;
  if (next >= ch.ladder) { finish(ch, "all"); return; }
  ch.task = makeTask(ch.cfg, ch.cfg.chests.ladder[next], { hand: ch.hand, keys: ch.keys, mouse: ch.mouse, index: next });
  ch.timeLeft = ch.task.time;
}

// A key pressed during the run. Returns what it was: "right" (a note of the task), "step" (the task is played: the
// chest climbs), "wrong" (the run is over), "spare" (no harm: the note just played struck again, or the last task's
// notes a moment after it), or "idle" (the run is not going).
export function treasureNoteOn(ch, midi) {
  const out = (result) => ({ result, step: ch ? ch.step : 0, coins: ch ? ch.coins : 0 });
  if (!ch || ch.phase !== "active") return out("idle");
  const T = ch.task, pc = pcOf(midi), now = ch.elapsed;
  const spare = () => ch.last && now - ch.last.t <= ch.grace && ch.last.pcs.includes(pc);
  if (T.kind === "chord") {
    const want = T.notes.map(pcOf);
    if (!want.includes(pc)) {
      if (spare()) return out("spare");
      ch.wrong = midi; finish(ch, "wrong"); return out("wrong");
    }
    if (ch.together) ch.got = ch.got.filter((e) => now - e.t <= ch.chordWindow);
    const had = ch.got.find((e) => e.pc === pc);
    if (had) had.t = now; else ch.got.push({ pc, t: now });
    ch.done = T.notes.filter((n) => ch.got.some((e) => e.pc === pcOf(n)));
    if (want.every((p) => ch.got.some((e) => e.pc === p))) { climb(ch, want); return out("step"); }
    return out("right");
  }
  if (pc === pcOf(T.notes[ch.i])) {
    ch.done.push(T.notes[ch.i]);
    ch.i++;
    if (ch.i >= T.notes.length) { climb(ch, [pc]); return out("step"); }
    return out("right");
  }
  if (ch.i > 0 && pc === pcOf(T.notes[ch.i - 1])) return out("spare");
  if (ch.i === 0 && spare()) return out("spare");
  ch.wrong = midi; finish(ch, "wrong");
  return out("wrong");
}

// Inline SVG miniature piano with the task's keys lit, the next one of a scale brighter, those played green; it says
// which hand and marks middle C. Every key carries its MIDI number (data-p): mouse mode plays the chest by clicking
// them. The keys are .tw and .tb, not .wk and .bk: those are the on-screen keyboard's, whose heights would stretch them.
export function treasureKeyboardSvg(ch) {
  if (!ch || !ch.task) return "";
  const T = ch.task, left = ch.hand === "l", [from, to] = left ? [41, 60] : [57, 76];
  const lo0 = Math.min(from, ...T.notes), hi0 = Math.max(to, ...T.notes);
  const lo = lo0 - (isWhite(lo0) ? 0 : 1), hi = hi0 + (isWhite(hi0) ? 0 : 1);
  const whites = [];
  for (let p = lo; p <= hi; p++) if (isWhite(p)) whites.push(p);
  const kw = 36, W = whites.length * kw, H = 112, foot = 22;
  const name = new Map(T.notes.map((n, i) => [n, T.names[i]]));
  const played = new Set(ch.done || []);
  const next = ch.phase === "active" && T.kind !== "chord" ? T.notes[ch.i] : null;
  const cls = (p) => `${name.has(p) ? "on" : ""} ${next === p ? "cur" : ""} ${played.has(p) ? "got" : ""} ${ch.wrong === p && ch.why === "wrong" ? "bad" : ""}`;
  let s = `<svg viewBox="-2 -2 ${W + 4} ${H + foot + 4}" class="tr-keys ${left ? "left" : "right"}${ch.mouse ? " click" : ""}" role="img" aria-label="${left ? "Left" : "Right"} hand keys">`;
  for (let i = 0; i < whites.length; i++) {
    const p = whites[i];
    s += `<rect x="${i * kw + 1}" y="0" width="${kw - 2}" height="${H}" rx="4" class="tw ${cls(p)}" data-p="${p}"/>`;
    if (name.has(p)) s += `<text x="${i * kw + kw / 2}" y="${H - 12}" text-anchor="middle">${name.get(p)}</text>`;
    if (p === 60) s += `<circle cx="${i * kw + kw / 2}" cy="${H - (name.has(p) ? 34 : 14)}" r="4" class="mid"/>`;
  }
  for (let p = lo; p <= hi; p++) {
    if (isWhite(p)) continue;
    const i = whites.indexOf(p - 1);
    const x = (i + 1) * kw - kw * 0.3, ww = kw * 0.6, bh = 66;
    s += `<rect x="${x}" y="0" width="${ww}" height="${bh}" rx="3" class="tb ${cls(p)}" data-p="${p}"/>`;
    if (name.has(p)) s += `<text class="bn" x="${x + ww / 2}" y="${bh - 8}" text-anchor="middle">${name.get(p)}</text>`;
  }
  const mid = whites.indexOf(60);
  s += `<text class="hand" x="${left ? 6 : W - 6}" y="${H + 16}" text-anchor="${left ? "start" : "end"}">${left ? "LEFT HAND" : "RIGHT HAND"}</text>`;
  if (mid >= 0) s += `<text class="midc" x="${mid * kw + kw / 2}" y="${H + 16}" text-anchor="${left ? "end" : "middle"}">middle C</text>`;
  return s + "</svg>";
}
