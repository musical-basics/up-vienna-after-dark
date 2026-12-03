// Treasure chest schedule and interactive chord/scale challenge state machine (pure).
import { rngOf } from "./core.js";
import { isWhite, letterOf } from "./phrases.js";

const pcOf = (m) => ((m % 12) + 12) % 12;

// A chest pays in scale notes, as they are played: every right note of a scale pays one,
// a chord chests.chordNotes (3) however many keys it has, a tap chests.tapNotes (half).
// A fair player plays 3 to 4 scale notes a second, a chord about every 0.9 seconds and
// taps 6 to 8 times a second, so the same time pays about the same, whatever the chest
// (tools/chest_pay.mjs). The multiplier climbs with the notes paid so far: 1x for the
// first chests.notesPerRate (15), 2x for the next 15, 3x for the next, up to chests.maxRate (5x).
export function treasureRateAt(paid, cfg) {
  const C = cfg?.chests || cfg || {}, per = C.notesPerRate || 15, most = C.maxRate || 5;
  return Math.min(most, 1 + Math.floor(Math.max(0, paid) / per + 1e-9));
}

// pays `notes` scale notes, each at the multiplier of its place in the chest
function payNotes(ch, notes) {
  const per = ch.notesPerRate, most = ch.maxRate;
  let left = notes;
  while (left > 1e-9) {
    const rate = treasureRateAt(ch.paid, ch), room = rate >= most ? left : rate * per - ch.paid;
    const take = Math.min(left, Math.max(room, 1e-9));
    ch.value += take * rate;
    ch.paid += take;
    left -= take;
  }
  ch.coins = Math.floor(ch.value + 1e-9);
}

function pay(ch, notes) {
  payNotes(ch, notes);
  ch.rate = treasureRateAt(ch.paid, ch);
}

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

// the challenges for one hand; a chest for the left hand keeps to the keys its level
// uses (`keys`) when at least three of them do: the bass clef is new to most players
export function treasurePool(cfg, hand = "r", keys = null) {
  const pool = cfg.chests.challenges.filter((c) => (c.hand || "r") === hand);
  if (!keys || !keys.length) return pool;
  const lo = Math.min(...keys), hi = Math.max(...keys);
  const fit = pool.filter((c) => c.notes.every((n) => n >= lo && n <= hi));
  return fit.length >= 3 ? fit : pool;
}

export function createTreasureChallenge(cfg, { seed = 1, level = 1, control = "piano", hand = "r", keys = null, index = null } = {}) {
  const C = cfg.chests, mouse = control === "mouse";
  hand = hand === "l" ? "l" : "r";
  const rng = rngOf(((seed | 0) + 1) * 4099 + level * 7919);
  const all = treasurePool(cfg, hand), pool = treasurePool(cfg, hand, keys);
  const pick = index != null ? all[((index | 0) % all.length + all.length) % all.length] : pool[Math.floor(rng() * pool.length)];
  const dur = mouse ? C.mouseDuration : C.durations[Math.floor(rng() * C.durations.length)];
  return {
    control,
    hand,
    challenge: pick,
    kind: mouse ? "burst" : pick.kind,
    name: mouse ? "Treasure Burst!" : pick.name,
    lesson: mouse ? "Tap Spacebar or click the chest as fast as you can!" : pick.lesson,
    notes: [...pick.notes],
    // what one rep pays, in scale notes (a scale pays them one by one)
    notesPerRep: mouse ? (C.tapNotes ?? 0.5) : pick.kind === "chord" ? (C.chordNotes ?? 3) : pick.notes.length,
    notesPerRate: C.notesPerRate || 15,
    maxRate: C.maxRate || 5,
    countdownTotal: C.countdown,
    countdown: C.countdown,
    duration: dur,
    timeLeft: dur,
    phase: "countdown", // "countdown" -> "active" -> "done"
    reps: 0,
    rate: 1,
    paid: 0,            // scale notes paid so far: what the multiplier climbs with
    value: 0,           // the gold, to the half coin (a tap pays half a note)
    coins: 0,
    step: 0,            // current note index for scales
    recent: [],         // recent chord note-ons [{ pc, midi, t }]
    elapsed: 0,
    chordWindow: (C.chordWindowMs || 220) / 1000,
    claimed: false,
  };
}

export function stepTreasure(ch, dt) {
  if (!ch || !(dt > 0) || ch.phase === "done") return ch;
  ch.elapsed += dt;
  if (ch.phase === "countdown") {
    ch.countdown = Math.max(0, ch.countdown - dt);
    if (ch.countdown <= 0) {
      ch.phase = "active";
      ch.timeLeft = ch.duration;
    }
    return ch;
  }
  if (ch.phase === "active") {
    ch.timeLeft = Math.max(0, ch.timeLeft - dt);
    if (ch.timeLeft <= 0) {
      ch.phase = "done";
    }
  }
  return ch;
}

// Handles a fresh piano key press during a treasure challenge. Returns { matched, repScored, coins }.
export function treasureNoteOn(ch, midi) {
  if (!ch || ch.phase !== "active" || ch.kind === "burst") return { matched: false, repScored: false, coins: ch.coins };
  const pc = pcOf(midi);
  if (ch.kind === "scale") {
    const wantPc = pcOf(ch.notes[ch.step]);
    if (pc !== wantPc) return { matched: false, repScored: false, coins: ch.coins };
    ch.step++;
    pay(ch, 1);
    let repScored = false;
    if (ch.step >= ch.notes.length) {
      ch.step = 0;
      ch.reps++;
      repScored = true;
    }
    return { matched: true, repScored, coins: ch.coins, rate: ch.rate };
  }
  if (ch.kind === "chord") {
    const wantPcs = ch.notes.map(pcOf);
    if (!wantPcs.includes(pc)) return { matched: false, repScored: false, coins: ch.coins };
    const now = ch.elapsed;
    ch.recent = ch.recent.filter((e) => now - e.t <= ch.chordWindow);
    const prev = ch.recent.find((e) => e.pc === pc);
    if (prev) prev.t = now;
    else ch.recent.push({ pc, midi, t: now });
    const have = new Set(ch.recent.map((e) => e.pc));
    if (wantPcs.every((p) => have.has(p))) {
      ch.recent.length = 0;
      ch.reps++;
      pay(ch, ch.notesPerRep);
      return { matched: true, repScored: true, coins: ch.coins, rate: ch.rate };
    }
    return { matched: true, repScored: false, coins: ch.coins };
  }
  return { matched: false, repScored: false, coins: ch.coins };
}

export function treasureTap(ch) {
  if (!ch || ch.phase !== "active" || ch.kind !== "burst") return { repScored: false, coins: ch.coins };
  ch.reps++;
  pay(ch, ch.notesPerRep);
  return { repScored: true, coins: ch.coins, rate: ch.rate };
}

// Inline SVG miniature piano highlighting target chord/scale notes with active next-note accent;
// it shows the keys of the hand that plays, says which hand, and marks middle C. The keys are
// .tw and .tb, not .wk and .bk: those are the on-screen keyboard's, whose heights would stretch them.
export function treasureKeyboardSvg(ch) {
  if (!ch || ch.kind === "burst") return "";
  const left = ch.hand === "l", [from, to] = left ? [41, 60] : [57, 76];
  const lo = Math.min(from, ...ch.notes) - (isWhite(Math.min(from, ...ch.notes)) ? 0 : 1);
  const hi = Math.max(to, ...ch.notes) + (isWhite(Math.max(to, ...ch.notes)) ? 0 : 1);
  const whites = [];
  for (let p = lo; p <= hi; p++) if (isWhite(p)) whites.push(p);
  const kw = 36, W = whites.length * kw, H = 112, foot = 22;
  const targets = new Set(ch.notes);
  const nextNote = ch.kind === "scale" ? ch.notes[ch.step] : null;
  let s = `<svg viewBox="-2 -2 ${W + 4} ${H + foot + 4}" class="tr-keys ${left ? "left" : "right"}" role="img" aria-label="${left ? "Left" : "Right"} hand keys">`;
  for (let i = 0; i < whites.length; i++) {
    const p = whites[i], hit = targets.has(p), cur = nextNote === p;
    s += `<rect x="${i * kw + 1}" y="0" width="${kw - 2}" height="${H}" rx="4" class="tw ${hit ? "on" : ""} ${cur ? "cur" : ""}"/>`;
    if (hit) s += `<text x="${i * kw + kw / 2}" y="${H - 12}" text-anchor="middle">${letterOf(p)}</text>`;
    if (p === 60) s += `<circle cx="${i * kw + kw / 2}" cy="${H - (hit ? 34 : 14)}" r="4" class="mid"/>`;
  }
  for (let p = lo; p <= hi; p++) {
    if (isWhite(p)) continue;
    const i = whites.indexOf(p - 1);
    const x = (i + 1) * kw - kw * 0.3, ww = kw * 0.6, bh = 66;
    const hit = targets.has(p), cur = nextNote === p;
    s += `<rect x="${x}" y="0" width="${ww}" height="${bh}" rx="3" class="tb ${hit ? "on" : ""} ${cur ? "cur" : ""}"/>`;
  }
  const mid = whites.indexOf(60);
  s += `<text class="hand" x="${left ? 6 : W - 6}" y="${H + 16}" text-anchor="${left ? "start" : "end"}">${left ? "LEFT HAND" : "RIGHT HAND"}</text>`;
  if (mid >= 0) s += `<text class="midc" x="${mid * kw + kw / 2}" y="${H + 16}" text-anchor="${left ? "end" : "middle"}">middle C</text>`;
  return s + "</svg>";
}
