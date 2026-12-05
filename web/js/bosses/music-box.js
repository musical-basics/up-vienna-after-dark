// THE MUSIC BOX, at the end of Claude's Für Elise: a giant wind-up box in a forest clearing.
// It plays the piece four bars at a time, in any order, one hand at a time: after four or five
// passages it turns to the other hand. On its lid a dancer turns and throws notes along the
// ground; step off their line. A passage played to its end winds your mana back up by what it
// cost. Pure, like core.js; boss.js calls in here (start, enter, rage, fight) and game.js asks
// it for its words and sounds (WORDS, heard). Numbers: config.boss.musicbox. The Cuckoo Clock at the end of
// the forest (bosses/cuckoo.js) plays the same way, on its own numbers (config.boss.cuckoo), and adds its own.
import { say, alive, clamp, givePhrase, hurtPrey, letGo, onScreen } from "../core.js";

const M = (g, e) => g.cfg.boss[e.kind] || g.cfg.boss.musicbox;      // whose numbers: the box's, or the clock's
const other = (h) => (h === "r" ? "l" : "r");

// what it starts with: both hands' passages (the level's wave names the right hand's only, as
// levels.js checks a wave's music against its hand), no notes in the air, the lid shut
export function start(g, e) {
  const all = [...(e.pool || []), ...Object.keys(g.sets?.r || {}), ...Object.keys(g.sets?.l || {})];
  e.pool = [...new Set(all)];
  return { tunes: [], throwIn: 2.4, wind: -1, windup: 1, lanes: [], played: 0, every: M(g, e).every[0], turns: 0, cur: null, rest: 0, lid: 0, spin: 0, kick: -1, kickCd: 0 };
}

// it rolls in on its castors from the far side of the clearing, stops, and its lid opens
export function enter(g, e, h) {
  const B = e.boss, C = g.cfg.boss, k = clamp(B.t / (C.enter * 0.45), 0, 1);
  e.x = B.from + (B.to - B.from) * (1 - (1 - k) * (1 - k) * (1 - k));
  e.vx = k < 1 ? (B.to - B.from) / (C.enter * 0.45) : 0;
  e.z = 0.5; e.y = 0;
  if (k >= 1 && !B.landed) { B.landed = true; say(g, "boss-land", { enemy: e.id, kind: e.kind, x: e.x, z: e.z }); }
  B.lid = clamp((B.t - C.enter * 0.5) / (C.enter * 0.35), 0, 1);
}

// the second half: the dancer spins, the notes in the air burst, and it plays faster after
export function rage(g, e, h) {
  const B = e.boss;
  // the passage it broke off: what was played of it comes back, as a whole one would
  if (B.into) { g.wizard.mana = Math.min(g.wizard.maxMana, g.wizard.mana + B.into * g.cfg.fireball.mana * (g.L.mana ?? 1)); B.into = 0; }
  if (B.tunes.length) { for (const s of B.tunes) say(g, "mb-burst", { enemy: e.id, kind: e.kind, x: s.x, z: s.z }); B.tunes = []; }
  B.cur = null; B.wind = -1; B.lanes = []; B.throwIn = 1.4; B.kick = -1;
  B.spin += h * 9;
  e.vx = 0;
}

export function fight(g, e, h, F) {
  const B = e.boss, C = M(g, e), w = g.wizard, mv = g.diff ? g.diff.moveSpeed : 1, ar = g.diff ? g.diff.attackRate : 1;
  B.lid = 1;
  B.into = g.attack && g.attack.phrase === e.phrase ? g.attack.i : 0;     // notes of this passage played so far
  // a new passage on it: the last one was played to its end (or the hand has just turned)
  if (B.cur !== e.phrase) {
    const done = B.cur && e.phrase ? B.cur : null;
    B.cur = e.phrase;
    if (done) passage(g, e, done);
  }
  // it keeps its distance, rolling slowly, in the middle of the clearing
  const side = e.x >= w.x ? 1 : -1, want = w.x + side * F.keep, dx = clamp(want - e.x, -F.speed * mv * h, F.speed * mv * h);
  e.x += dx; e.vx = dx / h; e.face = -side;
  e.z += clamp(0.5 - e.z, -0.2 * h, 0.2 * h);
  // too near: the lid snaps
  if (B.kick >= 0) {
    B.kick -= h * ar;
    if (B.kick < 0) { B.kick = -1; B.kickCd = C.snap.every; let any = false; for (const o of [w, ...g.allies.filter((a) => a.hp > 0)]) if (Math.abs(o.x - e.x) <= C.snap.near && Math.abs(o.z - e.z) <= C.snap.depth) { any = any || !o.ally; hurtPrey(g, e, o, C.snap.hit * (e.hit / e.K.hit)); } say(g, "mb-snap", { enemy: e.id, kind: e.kind, hit: any }); }
  } else if ((B.kickCd -= h * ar) <= 0 && Math.abs(w.x - e.x) <= C.snap.near && Math.abs(w.z - e.z) <= C.snap.depth) { B.kick = C.snap.windup; say(g, "windup", { enemy: e.id, kind: e.kind }); }
  fly(g, e, h, F);
  // the box rewinds after it turns hands: nothing is thrown then
  if (B.rest > 0) { B.rest -= h; return; }
  if (B.wind >= 0) {
    B.wind -= h * ar;
    if (B.wind < 0) { B.wind = -1; for (const z of B.lanes) toss(g, e, z, F); B.lanes = []; B.throwIn = F.every * (0.85 + 0.3 * g.rng()); }
  } else if ((B.throwIn -= h * ar) <= 0 && onScreen(g, e) && B.tunes.length + F.notes <= F.most) {
    B.wind = B.windup = F.windup;
    const z0 = clamp(w.z, g.edge[0], g.edge[1]);
    B.lanes = [z0];
    // more than one: the others beside it, on the side where there is room
    for (let i = 1; i < F.notes; i++) { const d = (i % 2 ? 1 : -1) * F.spread * Math.ceil(i / 2), z = z0 + (z0 + d > g.edge[1] || z0 + d < g.edge[0] ? -d : d); B.lanes.push(clamp(z, g.edge[0], g.edge[1])); }
    say(g, "mb-wind", { enemy: e.id, kind: e.kind, lanes: [...B.lanes], secs: F.windup });
  }
}

// a passage played to its end: the mana it cost comes back, and after four or five the box turns hands
function passage(g, e, id) {
  const B = e.boss, C = M(g, e), w = g.wizard, P = g.phrases[id] || g.sets?.r?.[id] || g.sets?.l?.[id], n = P ? P.notes.length : 0;
  w.mana = Math.min(w.maxMana, w.mana + n * g.cfg.fireball.mana * (g.L.mana ?? 1));
  B.played++;
  say(g, "mb-passage", { enemy: e.id, kind: e.kind, n: B.played, of: B.every, mana: n });
  if (B.played < B.every) return;
  B.played = 0;
  B.turns++;
  B.every = C.every[B.turns % C.every.length];
  turn(g, e, other(g.hand));
  B.rest = C.rest;
  B.wind = -1; B.lanes = [];
}

// the other hand, as setHandTo does it, but as often as the box likes (a level may switch only once)
export function turn(g, e, hand) {
  const set = g.sets?.[hand];
  if (!set || g.hand === hand) return false;
  g.hand = hand;
  g.H = g.cfg.hands[hand];
  g.phrases = { ...set, ...(g.extras?.[hand] || {}) };
  g.own = Object.keys(set);
  g.attack = null;
  g.queue.length = 0;
  letGo(g);
  for (const a of g.allies) a.phrase = null;
  e.phrase = null; e.last = null;
  givePhrase(g, e);
  e.boss.cur = e.phrase;
  g.handSwitches = (g.handSwitches || 0) + 1;
  say(g, "hand-switch", { hand, clef: g.H.clef, boss: true });
  return true;
}

// a note off the dancer's hand, along one line of the ground
function toss(g, e, z, F) {
  const B = e.boss, side = e.x >= g.wizard.x ? 1 : -1;
  const s = { id: g.nextId++, x: e.x - side * 90, z, dir: -side, went: 0, t: 0, hit: F.note.hit * (e.hit / e.K.hit), glyph: B.turns + B.tunes.length };
  B.tunes.push(s);
  say(g, "mb-throw", { enemy: e.id, kind: e.kind, tune: s.id, z });
}
function fly(g, e, h, F) {
  const B = e.boss, w = g.wizard, K = F.note;
  for (let i = B.tunes.length - 1; i >= 0; i--) {
    const s = B.tunes[i], was = s.x;
    s.x += s.dir * K.speed * h; s.went += K.speed * h; s.t += h;
    if (g.phase === "fight") {
      const hit = [...g.allies.filter((a) => a.hp > 0), w].filter((o) => (was - o.x) * (s.x - o.x) <= 0 && Math.abs(s.z - o.z) <= K.depth + (o.ally ? 0.06 : 0)).sort((a, b) => (a.x - was) * s.dir - (b.x - was) * s.dir)[0];
      if (hit) { B.tunes.splice(i, 1); hurtPrey(g, e, hit, s.hit); say(g, "mb-hit", { enemy: e.id, kind: e.kind, x: s.x, z: s.z, ally: hit.ally ? hit.id : 0 }); continue; }
      if ((was - w.x) * (s.x - w.x) <= 0) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "spell" }); }
    }
    if (s.went > K.life || g.phase === "won" || g.phase === "lost") { B.tunes.splice(i, 1); say(g, "mb-burst", { enemy: e.id, kind: e.kind, x: s.x, z: s.z }); }
  }
}
export const tunesOf = (e) => (e && alive(e) && e.boss ? e.boss.tunes : []);

/* ------------------------------------------------------------- words and sounds -- */
export const WORDS = {
  enter: "Somebody has wound it up",
  tip: "Four bars at a time, out of order. <span>Step off the line</span> a note is thrown along",
  rage: ["The dancer will not stop", "Two notes at a time"],
  end: "It plays itself to sleep",
};
// Für Elise's first bar on the box's comb: E D♯ E D♯ E B D C A
const COMB = [3.81, 3.6, 3.81, 3.6, 3.81, 2.85, 3.39, 3.02, 2.54];
// game.js asks here first: true when the event was the box's and has been heard
export function heard(ev, { sfx, banner, toast, pan = 0, name = "The Music Box", G, letEverythingGo }) {
  if (ev.kind !== "musicbox" && (ev.kind || !/^mb-/.test(ev.type))) return false;       // the clock's are the clock's
  switch (ev.type) {
    case "boss-enter": COMB.forEach((k, i) => sfx.bell(0.3, k, 0.4 + i * 0.2)); letEverythingGo(); banner(WORDS.enter, name, 3.8, "bossin"); return true;
    case "boss-land": sfx.thump(1.1); sfx.tick(); return true;
    case "boss-fight": sfx.twinkle(0); toast(WORDS.tip, "soft", 6); return true;
    case "boss-rage": sfx.rage(); banner(WORDS.rage[0], WORDS.rage[1], 2.4, "bossin"); return true;
    case "windup": sfx.tick(); return true;
    case "kill": sfx.unwind(); banner(WORDS.end, name, 3, "bossin"); G.hold = performance.now() + 3000; G.stage.shake = 1.2; if (ev.by === "fire") G.kills++; return true;
    case "mb-wind": sfx.tick(); sfx.ding(pan); return true;
    case "mb-throw": sfx.bell(pan, 3.0 + Math.random() * 0.9); return true;
    case "mb-hit": sfx.spell(0); return true;
    case "mb-burst": sfx.pop(pan * 0.5); return true;
    case "mb-snap": sfx.thump(0.8); return true;
    case "mb-passage": sfx.sparkle(); if (ev.mana && !G.toldBoxMana) { G.toldBoxMana = true; toast("A whole passage: <span>its mana back</span>", "soft", 2.4); } return true;
    default: return false;
  }
}
