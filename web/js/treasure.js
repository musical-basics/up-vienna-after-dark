// Treasure chest schedule and interactive chord/scale challenge state machine (pure).
import { rngOf } from "./core.js";
import { isWhite, letterOf } from "./phrases.js";

const pcOf = (m) => ((m % 12) + 12) % 12;

// 1x for reps 1-3, 2x for 4-6, 3x for 7-9, 4x for 10-12, capped at 5x for 13+.
export const treasureRateForRep = (repIndex) => Math.min(5, 1 + Math.floor(Math.max(0, (repIndex | 0) - 1) / 3));

function awardRep(ch) {
  ch.reps++;
  const earnedRate = treasureRateForRep(ch.reps);
  ch.coins += ch.notesPerRep * earnedRate;
  ch.rate = treasureRateForRep(ch.reps + 1);
  return earnedRate;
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

export function createTreasureChallenge(cfg, { seed = 1, level = 1, control = "piano", index = null } = {}) {
  const C = cfg.chests;
  const rng = rngOf(((seed | 0) + 1) * 4099 + level * 7919);
  const pool = C.challenges;
  const pick = index != null ? pool[((index | 0) % pool.length + pool.length) % pool.length] : pool[Math.floor(rng() * pool.length)];
  const dur = control === "mouse" ? C.mouseDuration : C.durations[Math.floor(rng() * C.durations.length)];
  return {
    control,
    challenge: pick,
    kind: control === "mouse" ? "burst" : pick.kind,
    name: control === "mouse" ? "Treasure Burst!" : pick.name,
    lesson: control === "mouse" ? "Tap Spacebar or click the chest as fast as you can!" : pick.lesson,
    notes: [...pick.notes],
    notesPerRep: control === "mouse" ? C.mouseCoinsPerTap : pick.notes.length,
    countdownTotal: C.countdown,
    countdown: C.countdown,
    duration: dur,
    timeLeft: dur,
    phase: "countdown", // "countdown" -> "active" -> "done"
    reps: 0,
    rate: 1,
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
    let repScored = false;
    if (ch.step >= ch.notes.length) {
      ch.step = 0;
      awardRep(ch);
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
      awardRep(ch);
      return { matched: true, repScored: true, coins: ch.coins, rate: ch.rate };
    }
    return { matched: true, repScored: false, coins: ch.coins };
  }
  return { matched: false, repScored: false, coins: ch.coins };
}

export function treasureTap(ch) {
  if (!ch || ch.phase !== "active" || ch.kind !== "burst") return { repScored: false, coins: ch.coins };
  awardRep(ch);
  return { repScored: true, coins: ch.coins, rate: ch.rate };
}

// Inline SVG miniature piano highlighting target chord/scale notes with active next-note accent.
export function treasureKeyboardSvg(ch) {
  if (!ch || ch.kind === "burst") return "";
  const lo = Math.min(57, ...ch.notes) - (isWhite(Math.min(57, ...ch.notes)) ? 0 : 1);
  const hi = Math.max(76, ...ch.notes) + (isWhite(Math.max(76, ...ch.notes)) ? 0 : 1);
  const whites = [];
  for (let p = lo; p <= hi; p++) if (isWhite(p)) whites.push(p);
  const kw = 36, W = whites.length * kw, H = 112;
  const targets = new Set(ch.notes);
  const nextNote = ch.kind === "scale" ? ch.notes[ch.step] : null;
  let s = `<svg viewBox="-2 -2 ${W + 4} ${H + 4}" class="tr-keys">`;
  for (let i = 0; i < whites.length; i++) {
    const p = whites[i], hit = targets.has(p), cur = nextNote === p;
    s += `<rect x="${i * kw + 1}" y="0" width="${kw - 2}" height="${H}" rx="4" class="wk ${hit ? "on" : ""} ${cur ? "cur" : ""}"/>`;
    if (hit) s += `<text x="${i * kw + kw / 2}" y="${H - 12}" text-anchor="middle">${letterOf(p)}</text>`;
  }
  for (let p = lo; p <= hi; p++) {
    if (isWhite(p)) continue;
    const i = whites.indexOf(p - 1);
    const x = (i + 1) * kw - kw * 0.3, ww = kw * 0.6, bh = 66;
    const hit = targets.has(p), cur = nextNote === p;
    s += `<rect x="${x}" y="0" width="${ww}" height="${bh}" rx="3" class="bk ${hit ? "on" : ""} ${cur ? "cur" : ""}"/>`;
  }
  return s + "</svg>";
}
