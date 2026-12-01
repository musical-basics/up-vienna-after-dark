// PIANO ATTACK (2026-10-01): the rules, DOM-free.
//
// Lionel: "imagine if there is a fighter jet on the left side of the sheet
// music and it's flying towards the right ... instead of the player having to
// wait for the C note to come to the playline to play, the player can just
// spam C 8 times which then hits the first 8 C quarter notes in succession.
// located under each C quarter note is a little enemy monster or soldier
// that's actively trying to shoot the plane." A fighter flies along an
// engraved strip of music at the tempo; every note has a soldier under it;
// every key the player presses is a bullet at the nearest living soldier of
// that pitch. A soldier still standing when its note reaches the plane shoots
// it. The plane's power (how hard a bullet hits, how far it reaches, how many
// it carries, how many hits it survives) is bought and KEPT, which is the
// point of the mode: the plane gets stronger whether or not the hands do.
//
// The three rules he settled the same day, in his words:
// - "the piano plane has a kill range (like maybe at a 45 degree angle right
//   under it) that is the sweet spot. beyond that, the bullets or missles hit
//   less hard, which means the player needs to potentially play it twice":
//   damageAt(). A note may be played EARLY, and an early bullet is a weak one.
// - "the 'target enemy' is what determines the correct notes one can play ...
//   we don't penalize people for hitting a F# early": a key is right when a
//   soldier of that pitch is in reach, in any order. targetOf().
// - "your gun doesn't freeze when you hit the wrong note, but you waste a
//   bullet. you start off with 10 bullets and every measure that passes you
//   get a set num of bullets (matching the number of enemies in the measure)":
//   AMMO is the only cost of a wrong or an early note. supplyOf(), advance().
//
// And once the sheet lay flat on the ground: "we can have 2 rows - the plane
// can hit the rows on the top, but the row on the bottom is basically the
// upcoming measures ... with this we can have a range upgrade that hits the
// second row too (but with less damage & higher chance of miss)". The rules
// know a row only as a distance: `near` is where the plane's own row ends, and
// a bullet at a soldier past it is a LONG SHOT (rowDamage, rowMiss). The
// screen says where that is, and how far into the second row the Reach part
// lets the plane fire.
//
// And once the rows were in, the game's own rules (2026-10-01, the same
// evening): a soldier's shot may leave the plane DEBUFFED for a while (blind:
// bullets miss; corrupted: they hit less hard; confused: a key may fire at
// the key beside it); some notes are not soldiers but CRATES (ammo, a grenade
// launcher, a buff), which is where the bullets come from now, "so you feel
// like you earned every bullet"; a note of a dotted quarter or longer is an
// ARMORED soldier whose hp is its length and who fires only when his note has
// been held its full length, so a key HELD on him is a spray that takes a
// point of him every tick and has him down as the note ends, for the price
// of three bullets; a
// BOSS mission has no soldiers, only a vehicle at the right of the screen
// whose hp every right note takes a piece of; and a stretch already cleared
// is flown at twice the speed (fastForward). LIVES and GEMS are the game's
// (livesNow); the lab plays without them.
//
// And the day after (2026-10-02, after his first fifty missions): PIANOS, a
// second kind of upgrade beside the parts (PIANOS: a plane with more hull and
// a base speed that pays the same percent more coins, one that flies to the
// next notes faster, one with a bigger tank, one with all of it); FUEL, a tank
// that every bar flown empties a little and coins refill ("this allows for a
// gold burn otherwise its easy to get too much gold"), with a canister crate
// that tops it up; a GRENADE LAUNCHER WEAPON crate that makes every shot a
// grenade for ten seconds, beside the grenades item; the ENEMY'S ATTACK ZONE,
// a little way in front of the plane, where a soldier already fires
// (foeZone); bars of ANY TIME SIGNATURE, so a tune in three keeps its three
// (plan.starts); and SKILLS: every partial feeds a few skills, and a partial
// cleared at 50, 75, 100, 125 and 150 percent of its own tempo pays each of
// them once (partialsOf, RUNGS, SKILLS).
//
// Everything here is a pure function of a mission, a set of rules and the
// presses, so the lab (web/piano-attack-lab.html), a bot and the tests
// (tools/attack_test.mjs) run the same game. Distances and times are in BEATS
// (quarter notes); the lab turns the clock into beats with the tempo.
//
// Words: a MISSION is one flight (never a "level": that word is the 1-60
// piece scale), a SQUAD is the soldiers of one figure (notes with no rest
// between them, in one hand, in one bar), ARMOR is the full-strength bullets
// a soldier takes, and a plane part's grade is its MARK (Mk I to Mk V).
import { normalize } from "./score/model.js";

/* ---------------------------------------------------------------- missions -- */
// A bar is written per hand as tokens: a pitch (or pitches joined by + for a
// chord) and a value, w h q e s t (t is a thirty-second), a dot for a dotted
// value; r is a rest.
//   "C4e D4e E4e re rh"     three eighths, an eighth rest, a half rest
//   "C4+E4+G4h rh"          a triad held for a half
// `a` on a bar is the armor of every soldier in it.
const DUR = { w: ["whole", 4], h: ["half", 2], q: ["quarter", 1], e: ["eighth", 0.5], s: ["16th", 0.25], t: ["32nd", 0.125] };
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function pitchOf(name) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`bad pitch ${name}`);
  const alt = m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0;
  return { step: m[1], alt, oct: +m[3], midi: (+m[3] + 1) * 12 + SEMI[m[1]] + alt };
}
export function parseHand(text) {
  const out = [];
  for (const tok of String(text || "").trim().split(/\s+/).filter(Boolean)) {
    const m = /^(r|[A-G][#b]?\d(?:\+[A-G][#b]?\d)*)([whqest])(\.?)$/.exec(tok);
    if (!m) throw new Error(`bad token ${tok}`);
    const [type, base] = DUR[m[2]];
    const ev = { beats: base * (m[3] ? 1.5 : 1), dur: [type, m[3] ? 1 : 0] };
    if (m[1] === "r") ev.rest = true;
    else ev.notes = m[1].split("+").map(pitchOf).sort((a, b) => a.midi - b.midi);
    out.push(ev);
  }
  return out;
}

const NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const nameOfMidi = (p) => NAMES[((p % 12) + 12) % 12].replace("#", "♯").replace(/(?<=[A-G])b/, "♭");

const B = (r, l = "", o = {}) => ({ r, l, ...o });
const rep = (n, ...bars) => Array.from({ length: n }, () => bars).flat();

// THE TIME SIGNATURE of a bar. Lionel, 10-02: "when the partial is from a piece that has a different time signature
// it should default to that time signature (like happy birthday should be in 3/4)". A bar may carry `time` ("3/4",
// or [3, 4]); a mission may carry one for all its bars; four-four otherwise. A bar's length is its signature's in
// quarter-note beats (six-eight is three), and the clock counts beats, so a mission of mixed bars is still one
// line of beats: `plan.starts` says where each bar begins.
export function timeOf(time) {
  if (!time) return [4, 4];
  const [n, d] = Array.isArray(time) ? time : String(time).split("/").map(Number);
  if (!(n > 0 && d > 0)) throw new Error(`bad time signature ${JSON.stringify(time)}`);
  return [n, d];
}
export const beatsOfTime = (time) => { const [n, d] = timeOf(time); return (n * 4) / d; };
export const barBeats = (mission, b) => beatsOfTime(b.time || mission.time);
// the bar the clock is in at beat t (the first bar before the first bar line, the last after the last)
export function barAt(plan, t) {
  const s = plan.starts;
  if (!s || !s.length) return Math.floor(t / plan.bpb);
  if (t < 0) return Math.floor(t / (s.length > 1 ? s[1] : plan.bpb));     // the lead-in counts bars of the first bar's length, as it always did
  let lo = 0, hi = s.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (s[mid] <= t + 1e-9) lo = mid; else hi = mid - 1; }
  return lo;
}
export const barStart = (plan, b) => (plan.starts ? (b <= 0 ? 0 : b >= plan.starts.length ? plan.length : plan.starts[b]) : b * plan.bpb);

export const MISSIONS = [
  { id: "contact", name: "First Contact", teaches: "one note", bpm: 96, hands: "r",
    blurb: "Middle C and nothing else. Twelve of them in the first three bars: fire early and see how little an early bullet does.",
    bars: [...rep(3, B("C4q C4q C4q C4q")), B("C4q rq C4q rq"), B("C4q C4q rh"), B("C4h C4h"), ...rep(2, B("C4q C4q C4q C4q")), B("C4q rq rh")] },
  { id: "two-keys", name: "Two Keys", teaches: "two notes", bpm: 96, hands: "r",
    blurb: "C and D. A bullet goes to the nearest soldier of the key you pressed, so the order is yours.",
    bars: [B("C4q D4q C4q D4q"), B("C4q C4q D4q D4q"), B("D4q C4q D4q C4q"), B("C4q D4q rh"), B("D4q D4q C4q C4q"), B("C4q D4q C4q D4q"), B("D4h C4h"), B("C4q rq rh")] },
  { id: "three-row", name: "Three in a Row", teaches: "three notes by step", bpm: 100, hands: "r",
    blurb: "C, D and E in quarters, up and down.",
    bars: [B("C4q D4q E4q rq"), B("E4q D4q C4q rq"), B("C4q D4q E4q D4q"), B("C4q E4q D4q rq"), B("E4q E4q D4q D4q"), B("C4q D4q E4q rq"), B("E4q D4q C4q D4q"), B("C4h rh")] },
  { id: "quick-steps", name: "Quick Steps", teaches: "a run of three", bpm: 92, hands: "r",
    blurb: "C D E as eighths, then the rest of the bar to breathe. Each run is one squad.",
    bars: [B("C4e D4e E4e re rh"), B("C4e D4e E4e re rh"), B("E4e D4e C4e re rh"), B("C4e D4e E4e re C4e D4e E4e re"), B("E4e D4e C4e re E4e D4e C4e re"),
           B("C4e D4e E4e re rh"), B("C4e D4e E4e re E4e D4e C4e re"), B("C4q rq rh")] },
  { id: "five-fingers", name: "Five Fingers", teaches: "the five-finger run", bpm: 92, hands: "r",
    blurb: "C to G and back: one hand, one position, no fingering asked.",
    bars: [B("C4e D4e E4e F4e G4q rq"), B("G4e F4e E4e D4e C4q rq"), B("C4e D4e E4e F4e G4e F4e E4e D4e"), B("C4q rq rh"), B("C4e E4e G4e E4e C4q rq"),
           B("C4e D4e E4e F4e G4q rq"), B("G4e F4e E4e D4e C4e D4e E4e F4e"), B("G4h C4h")] },
  { id: "left-hand", name: "The Other Hand", teaches: "the left hand alone", bpm: 88, hands: "l",
    blurb: "The same shapes an octave down, in the bass clef. The soldiers stand nearer because the notes are lower.",
    bars: [B("", "C3q D3q E3q rq"), B("", "E3q D3q C3q rq"), B("", "C3e D3e E3e re rh"), B("", "C3e D3e E3e F3e G3q rq"), B("", "G3e F3e E3e D3e C3q rq"),
           B("", "C3q G3q C3q G3q"), B("", "C3e D3e E3e F3e G3e F3e E3e D3e"), B("", "C3h rh")] },
  { id: "trading-fire", name: "Trading Fire", teaches: "hands taking turns", bpm: 88, hands: "rl",
    blurb: "The right hand has a figure, then the left has one. Never both at once.",
    bars: [B("C4e D4e E4e re rh", "rh E3e F3e G3e re"), B("E4e D4e C4e re rh", "rh G3e F3e E3e re"), B("C4q D4q rh", "rh C3q D3q"),
           B("C4e D4e E4e F4e G4q rq", "rw"), B("rw", "G3e F3e E3e D3e C3q rq"), B("C4e D4e E4e re rh", "rh E3e F3e G3e re"),
           B("G4e F4e E4e re rh", "rh C3e D3e E3e re"), B("C4h rh", "rh C3h")] },
  { id: "both-guns", name: "Both Guns", teaches: "hands together", bpm: 80, hands: "rl",
    blurb: "Long notes in the left hand under the right hand's steps, then both hands moving together.",
    bars: [B("C4q D4q E4q F4q", "C3w"), B("G4q F4q E4q D4q", "G3w"), B("C4q D4q E4q F4q", "C3h G3h"), B("G4h C4h", "C3h C3h"),
           B("C4q D4q E4q rq", "C3q D3q E3q rq"), B("E4q D4q C4q rq", "E3q D3q C3q rq"), B("C4q E4q G4q E4q", "C3h G3h"), B("C4h rh", "C3h rh")] },
  { id: "armor", name: "Armor", teaches: "playing a figure twice", bpm: 84, hands: "r",
    blurb: "Shields: every soldier here takes two full bullets. Play the figure, then play it again before it arrives.",
    bars: [B("C4e D4e E4e re rh"), B("C4e D4e E4e re rh", "", { a: 2 }), B("E4e D4e C4e re rh", "", { a: 2 }), B("C4q rq C4q rq", "", { a: 2 }),
           B("C4e D4e E4e F4e G4q rq", "", { a: 2 }), B("G4e F4e E4e D4e C4q rq", "", { a: 2 }), B("C4e E4e G4e re rh", "", { a: 3 }), B("C4h rh")] },
  { id: "chords", name: "Chords", teaches: "notes together", bpm: 76, hands: "rl",
    blurb: "Two soldiers on one beat, then three, then four. A chord is one bullet for each of its notes.",
    bars: [B("C4+E4q rq C4+E4q rq"), B("D4+F4q rq E4+G4q rq"), B("C4+E4+G4h C4+E4+G4h"), B("C4+E4+G4q rq F4+A4+C5q rq"), B("G4+B4+D5+F5h C4+E4+G4h"),
           B("C4+E4+G4q rq rh", "rh C3+G3q rq"), B("F4+A4+C5h G4+B4+D5h", "F3h G3h"), B("C4+E4+G4h rh", "C3+G3h rh")] },
  { id: "scales", name: "Scales", teaches: "a scale in eighths", bpm: 84, hands: "rl",
    blurb: "C major up and down, then G major with its F sharp, then the left hand.",
    bars: [B("C4e D4e E4e F4e G4e A4e B4e C5e"), B("C5e B4e A4e G4e F4e E4e D4e C4e"), B("G4e A4e B4e C5e D5e E5e F#5e G5e"), B("G5e F#5e E5e D5e C5e B4e A4e G4e"),
           B("rw", "C3e D3e E3e F3e G3e A3e B3e C4e"), B("rw", "C4e B3e A3e G3e F3e E3e D3e C3e"), B("C4e D4e E4e F4e G4e A4e B4e C5e", "C3w"), B("C5h rh", "C3h rh")] },
  { id: "scale-storm", name: "Scale Storm", teaches: "three scales, shared notes", bpm: 56, hands: "r",
    blurb: "Lionel's own case: C major in bar 1, D major in bar 2, E major in bar 3, all sixteenths. An early F sharp hurts only the F sharp soldier of the next bar.",
    bars: [B("C4s D4s E4s F4s G4s A4s B4s C5s B4s A4s G4s F4s E4s D4s C4s rs"), B("D4s E4s F#4s G4s A4s B4s C#5s D5s C#5s B4s A4s G4s F#4s E4s D4s rs"),
           B("E4s F#4s G#4s A4s B4s C#5s D#5s E5s D#5s C#5s B4s A4s G#4s F#4s E4s rs"), B("rw"),
           B("C4s D4s E4s F4s G4s A4s B4s C5s B4s A4s G4s F4s E4s D4s C4s rs"), B("D4s E4s F#4s G4s A4s B4s C#5s D5s C#5s B4s A4s G4s F#4s E4s D4s rs"),
           B("E4s F#4s G#4s A4s B4s C#5s D#5s E5s D#5s C#5s B4s A4s G#4s F#4s E4s rs"), B("E4h rh")] },
  { id: "arpeggios", name: "Arpeggios", teaches: "broken chords in both hands", bpm: 80, hands: "rl",
    blurb: "A chord one note at a time, across the octave, the left hand answering.",
    bars: [B("C4e E4e G4e C5e G4e E4e C4q"), B("rw", "C3e G3e C4e G3e C3h"), B("F4e A4e C5e F5e C5e A4e F4q"), B("rw", "F3e C4e F4e C4e F3h"),
           B("G4e B4e D5e G5e D5e B4e G4q", "G3w"), B("C4e E4e G4e C5e G4e E4e C4q", "C3h G3h"), B("C4e E4e G4e C5e E5e C5e G4e E4e", "C3e G3e C4e G3e C3e G3e C4e G3e"), B("C4+E4+G4h rh", "C3h rh")] },
  { id: "flurry", name: "Flurry", teaches: "a run of thirty-seconds", bpm: 48, hands: "r",
    blurb: "Eight notes to the beat, then a breath. The fastest thing the plane meets.",
    bars: [B("C4t D4t E4t F4t G4t F4t E4t D4t C4q rh"), B("G4t F4t E4t D4t C4t D4t E4t F4t G4q rh"), B("C4t D4t E4t F4t G4t F4t E4t D4t C4t D4t E4t F4t G4t F4t E4t D4t C4h"),
           B("rw"), B("C4t E4t G4t E4t C4t E4t G4t E4t C4q rh"), B("C4h rh")] },
];
export const missionOf = (id) => MISSIONS.find((m) => m.id === id) || MISSIONS[0];

// A mission laid out in beats: the soldiers (one per note, in time order), the
// printed events the engraving is asked for, and what each bar resupplies.
// a soldier's hp from his note's length: a dotted quarter 2, a half 3, a dotted half 4, a whole 5 (Lionel:
// "anything that's a dotted quarter note or above should be an armored soldier ... a half note which unit has 3
// hp. a whole note might have like 5 hp"); a quarter or shorter is 1
export const armorOf = (beats) => (beats >= 1.5 - 1e-9 ? Math.floor(beats + 1e-9) + 1 : 1);
// a small hash of a string, for a mission's own seed
export function hashOf(text) { let h = 2166136261; for (const c of String(text)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
// the crates a hand-written mission's `pickups` share draws from, and their odds (a built mission names its own):
// ammo, the grenades item, the grenade launcher weapon, the autopilot, a repair, a fuel canister
export const CRATES = [["ammo", 0.5], ["launcher", 0.14], ["weapon", 0.08], ["auto", 0.1], ["repair", 0.1], ["fuel", 0.08]];
export const CRATE_KINDS = CRATES.map(([k]) => k);

// the most of a mission's damage a boss's hp may be: the notes are worth at least twice the boss
export const BOSS_SHARE = 0.5;
export function planOf(mission) {
  const bpb = 4, foes = [], events = [], starts = [], lens = [];
  let start = 0;
  mission.bars.forEach((b, bi) => {
    const len = barBeats(mission, b);
    starts.push(start); lens.push(len);
    for (const [hand, staff] of [["r", 1], ["l", 2]]) {
      let at = 0, squad = 0, open = false;
      parseHand(b[hand]).forEach((tk, ei) => {
        const id = `pa-${bi}-${staff}-${ei}`;
        events.push({ id, bar: bi, staff, t: start + at, beats: tk.beats, rest: !!tk.rest });
        if (tk.rest) open = false;
        else {
          if (!open) { squad++; open = true; }
          // a chord's members carry the writer's suffix, lowest first
          tk.notes.forEach((n, k) => foes.push({ id: k ? `${id}_${k}` : id, t: start + at, p: n.midi, staff, bar: bi, hold: tk.beats, kind: "foe",
            name: n.step + (n.alt > 0 ? "♯" : n.alt < 0 ? "♭" : "") + n.oct,      // as the page spells it: G♯, where the key alone would say A♭
            squad: `${bi}-${staff}-${squad}`, armor: Math.max(b.a || mission.armor || 1, mission.lengthArmor === false ? 1 : armorOf(tk.beats)) }));
        }
        at += tk.beats;
      });
      if (at > len + 1e-9) throw new Error(`${mission.id} bar ${bi + 1} ${hand}: ${at} beats in a bar of ${len}`);
    }
    start += len;
  });
  foes.sort((x, y) => x.t - y.t || x.p - y.p);
  foes.forEach((f, i) => { f.i = i; });
  // an armored soldier fires when his note has run its length, not at its onset: a key held from the onset for
  // the note's length is the spray that has him down just as it ends (sprayTick)
  for (const f of foes) f.due = f.t + (f.armor > 1 ? f.hold : 0);
  // CRATES: some of the single notes are not soldiers but a crate of something. A built mission names them
  // (`crates`: note id -> kind, placed by piano-fingering's pipeline/missions.py where the bullets run short); a hand-written
  // one may give a share of the single notes instead, drawn the same way every flight from the mission's own
  // seed: never the first note, never two within two beats, never a note of a chord or a shielded one.
  if (mission.crates) {
    for (const f of foes) { const kind = mission.crates[f.id]; if (kind && CRATE_KINDS.includes(kind)) { f.kind = kind; f.armor = 1; f.due = f.t; } }
  }
  const share = mission.crates ? 0 : (mission.pickups ?? 0);
  if (share > 0) {
    const rng = rngOf(hashOf(mission.id)), chordy = new Set();
    for (let i = 1; i < foes.length; i++) if (Math.abs(foes[i].t - foes[i - 1].t) < 1e-9) { chordy.add(foes[i].id); chordy.add(foes[i - 1].id); }
    let last = -9;
    for (const f of foes) {
      if (f.i === 0 || chordy.has(f.id) || f.armor > 1 || f.t - last < 2) continue;
      if (rng() < share) {
        let x = rng(), kind = CRATES[0][0];
        for (const [k, w] of CRATES) { if (x < w) { kind = k; break; } x -= w; }
        f.kind = kind; f.armor = 1; f.due = f.t; last = f.t;
      }
    }
  }
  const heads = mission.bars.map(() => 0), armor = mission.bars.map(() => 0);
  for (const f of foes) if (f.kind === "foe") { heads[f.bar]++; armor[f.bar] += f.armor; }
  // `bpb` is a four-four bar, the lead-in's unit and "a bar" where no bar in particular is meant; `starts` and
  // `lens` are each bar's own place and length, and `length` the whole line
  const plan = { id: mission.id, bpb, bars: mission.bars.length, length: start, starts, lens, foes, events, heads, armor,
           lo: Math.min(...foes.map((f) => f.p)), hi: Math.max(...foes.map((f) => f.p)),
           dyn: Array.isArray(mission.dyn) ? mission.dyn.slice() : [] };          // the bars the player's own weak spots were written into (attack-dynamic.js)
  // A BOSS: no soldiers stand on the notes; the vehicle's hp is a share of all the damage the notes can take at
  // full strength. HALF (BOSS_SHARE): Lionel, "we need at least 2x the boss's health in terms of measures so that
  // the player has enough material to work with to kill the boss". (It was 0.85, and all of it for a bonus boss:
  // his own run at the boss of 25 left it at 1 of 145 and it got away.)
  if (mission.boss) plan.boss = { name: mission.boss.name || "Boss", sprite: mission.boss.sprite || 1, hp: Math.max(1, Math.round(armor.reduce((a, b) => a + b, 0) * Math.min(BOSS_SHARE, mission.boss.hp ?? BOSS_SHARE))) };
  // a BONUS boss: where a win skips to, and the coins of the missions skipped (the server pays them; `gold` was the
  // field's first name). The first cut never carried this onto the plan, so no bonus boss ever paid its bonus.
  if (mission.bonus) plan.bonus = { to: mission.bonus.to | 0, coins: (mission.bonus.coins ?? mission.bonus.gold) | 0 };
  return plan;
}

// the score model the host engraves (score model -> MusicXML -> the pinned
// Verovio, the Wrong Note Hunt's road): the same ids the soldiers carry
// `staves: 1` engraves a mission of one hand on one staff, treble for the right
// hand and bass for the left (a mission that never uses the other hand need
// not show eight bars of rests beside it). The ids stay the plan's: a left
// hand's notes are staff 2 there, whatever staff they are printed on.
export function scoreOf(mission, { staves = 2 } = {}) {
  const sc = { v: 1, meta: { title: " ", composer: "", subtitle: "" }, measures: [], layers: {}, nextId: 1 };
  const one = staves === 1 ? (mission.hands === "l" ? "l" : "r") : null;
  if (one) sc.staffCount = 1;
  let lastTime = null;
  mission.bars.forEach((b, bi) => {
    const m = { n: String(bi + 1), voices: one ? { 1: [] } : { 1: [], 5: [] } };
    // the time signature is printed at the start and wherever a bar's differs from the bar before it
    const time = timeOf(b.time || mission.time), sig = time.join("/");
    if (bi === 0) m.attrs = { time, key: mission.key || 0, clefs: one ? [one === "l" ? "F" : "G"] : ["G", "F"] };
    else if (sig !== lastTime) m.attrs = { time };
    lastTime = sig;
    for (const [hand, staff] of (one ? [[one, one === "l" ? 2 : 1]] : [["r", 1], ["l", 2]])) {
      parseHand(b[hand]).forEach((tk, ei) => {
        const id = `pa-${bi}-${staff}-${ei}`;
        m.voices[one || staff === 1 ? 1 : 5].push(tk.rest ? { id, dur: tk.dur, rest: true }
          : { id, dur: tk.dur, notes: tk.notes.map((n) => ({ step: n.step, alt: n.alt, oct: n.oct })) });
      });
    }
    sc.measures.push(m);
  });
  sc.measures[sc.measures.length - 1].marks = { barline: "final" };
  return normalize(sc);
}

/* ------------------------------------------------------------------- rules -- */
// Every number here is a knob in the lab. The plane's own five (gun, sweet,
// reach, ammo, hull) come from the hangar; the rest are the game's.
export const RULES = {
  gun: 1,              // damage of a bullet at full strength, in armor
  sweet: 2,            // beats ahead of the plane that take a bullet at full strength
  reach: 8,            // beats a bullet can travel: past this a key finds nothing
  ammo: 10,            // bullets at take-off
  hull: 10,            // hits the plane survives
  falloff: 4,          // beats past the sweet spot at which a bullet is worth half
  curve: "harmonic",   // harmonic | bars | linear
  floor: 0.1,          // the least a bullet in reach ever does
  cap: 99,             // bullets the plane can carry
  resupply: "enter",   // enter: a bar's bullets arrive as the plane enters it | passed | sight | notes (none: the crates are the supply)
  supplyBy: "armor",   // armor: a bullet for every hit the bar needs | heads: one a soldier
  grace: 0.15,         // seconds after its beat a soldier still has not fired
  foeDamage: 1,        // hull a soldier's shot takes
  octave: "exact",     // exact: the written key | any: that letter in any octave
  drop: 0.05, pity: 24,          // a kill's chance of a pickup; the kills after which one is certain
  bulletCoin: 0.5,     // coins for a bullet brought home: Lionel, "unused bullets become coins ... maybe not 1:1"
  near: Infinity,      // beats ahead that are the plane's own row; a soldier past it is a long shot. The screen sets it: with no second row there is none
  rowShare: 0,         // how far into the second row the plane fires, 0 to 1: the Reach part's other reading, which the screen turns into beats
  rowDamage: 0.5,      // what a long shot keeps of its strength: "less damage"
  rowMiss: 0.3,        // a long shot's chance of missing outright: "higher chance of miss"
  // a soldier's shot may leave the plane debuffed ("like 5-10% of it happening"), for `debuffBeats`; `in` is a
  // target inside the hit zone, `out` one past it
  debuffChance: 0.08, debuffBeats: 8,
  blind: { in: 0.25, out: 0.5 },     // "temporary blindness: 50% miss chance for targets outside hit box, 25% inside"
  corrupt: { in: 0.25, out: 0.5 },   // "bullet corruption: bullets hit less hard (50% less damage outside, 25% inside)"
  confuse: { in: 0.12, out: 0.25 },  // "temporary confusion: 25% shots fired go to a note 1 semitone above or below (12% inside)"
  sprayCost: 3,        // bullets a spray on a held note costs in all, however long it is held: "only costs you 3 bullets"
  sprayMinSec: 0.25,   // a spray takes a point of the soldier at least this often ("every .25 seconds or however long the note length is")
  // (the tick is the note's length over its hp, so a key held from the onset for the written length has him down as it ends)
  ffAhead: 1,          // bars flown at the tempo before the next living soldier, once a stretch is cleared early
  ffRate: 2,           // "not instant teleport - maybe like 2x the normal speed"
  // THE SPEED STREAK (Lionel, 10-02): "if a player is constantly killing all the notes outside of their hitzone, then
  // the gameplay starts speeding up in 20% intervals (and something on the screen will show '20% faster - kills are
  // worth 20% more gold!'). up to 100% increased speed (2x speed). the speed resets to 100% the minute the player is
  // hit by any projectile". A step is `rushKills` soldiers in a row shot down before they reached the hit zone, over
  // at least `rushBeats` of the music (two bars: six of a run of sixteenths are one beat's work, and would have had
  // the plane at double speed inside three bars); `rushKills: 0` is no streak at all.
  rushKills: 6, rushBeats: 8, rushStep: 0.2, rushMax: 5,
  ammoBonus: 10,       // an ammo crate: Lionel, "make the ammo stack worth 10 bullets not 25 as 25 is too much"
  repair: 3, autoBeats: 8,
  // A GRENADE takes the soldier it is thrown at and his neighbours. Lionel, 10-02: "grenades are too powerful. they
  // should start with a lower range and only increase in power through upgrades." It took the whole figure (a bar of
  // sixteenths for one bullet), six times a crate. Now a new plane's grenade takes ONE soldier either side, three to
  // a crate, and the hangar's Grenades part is what makes it more (blastOf, HANGAR).
  launcherShots: 3,    // grenades to a crate
  blast: 1,            // soldiers a grenade takes either side of the one it is thrown at, in his own hand (a chord's file is one)
  // THE GRENADE LAUNCHER WEAPON (Lionel, 10-02: "a 'grenade launcher' weapon that appears and makes all your attacks
  // for the next 10 seconds be grenades (separate from the grenades item)"): a crate of its own; while it lasts
  // every shot is a grenade and the grenades item is not spent
  weaponSecs: 10,
  // THE ENEMY'S ATTACK ZONE (Lionel, 10-02: "a red zone underneath the plane and a little bit in front of it, this is
  // the enemy's attack zone (we need to increase slightly the enemy's attack zone, so part of this enemy attack zone
  // should coincide with the plane's own hit zone)"): a soldier fires when his beat is this far AHEAD of the plane
  // still, not only once it has reached it. The grace is counted from there, so at 66 to the minute a soldier fires
  // about a twelfth of a beat before his beat, and at 88 about a thirtieth: play him a little early.
  foeZone: 0.25,
  // THE PIANO'S OWN (PIANOS, loadoutRules): its base speed (the clock runs that much faster and every kill pays that
  // much more: "+5% speed means 5% more coins"), and its tank
  speed: 1,
  fuelCap: 100,        // litres the tank holds
  fuelPerBeat: 0.25,   // a litre a four-four bar flown, whatever the speed
  fuelCanister: 15,    // what a canister crate puts in the tank
};
// FUEL, the gold burn (Lionel, 10-02: "fuel bar starts going down and requires refueling (which can be purchased via
// gold). this allows for a gold burn otherwise its easy to get too much gold"). The tank is the player's, kept on
// the server between flights (app.attack_profiles.fuel); a flight needs its whole length's worth to take off, burns
// it bar by bar, and a canister crate on the way puts some back. A refill costs `price` coins a litre, and the tank
// trickles back a litre every `trickleMin` minutes so that nobody is ever stuck on the ground.
export const FUEL = { price: 2, trickleMin: 5 };
export const fuelNeed = (plan, R = RULES) => Math.ceil(plan.length * (R.fuelPerBeat ?? RULES.fuelPerBeat) - 1e-9);

// How hard a bullet lands on a soldier `d` beats ahead of the plane.
//   harmonic  full inside the sweet spot, then 1 / (1 + beats past it / falloff)
//   bars      Lionel's first example read literally: this bar 100%, the next 50%, the one after 33%
//   linear    full inside the sweet spot, down to the floor at the end of reach
export function damageAt(d, R, barsAhead = 0) {
  if (d > R.reach + 1e-9) return 0;
  if (R.curve === "bars") return 1 / (1 + Math.max(0, barsAhead));
  if (d <= R.sweet) return 1;
  if (R.curve === "linear") return Math.max(R.floor, 1 - (1 - R.floor) * (d - R.sweet) / Math.max(1e-6, R.reach - R.sweet));
  return Math.max(R.floor, 1 / (1 + (d - R.sweet) / R.falloff));
}

export const ALIVE = 0, DEAD = 1, FIRED = 2;
export const PICKUPS = [["ammo", 0.42], ["launcher", 0.18], ["weapon", 0.08], ["auto", 0.12], ["repair", 0.12], ["fuel", 0.08]];

// a small seeded generator, so a flight can be replayed shot for shot
export function rngOf(seed = 1) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function supplyOf(plan, bar, R) { return R.resupply === "notes" || bar < 0 || bar >= plan.bars ? 0 : (R.supplyBy === "heads" ? plan.heads[bar] : plan.armor[bar]); }

// `fuel`: what is in the tank at take-off (the lab and the tests fly on an endless one); `bpm` is the tempo the
// flight is flown at, and `base` the mission's own, so that a flight at the options' 125% is known for one
export function createRun(plan, rules = {}, { seed = 1, bpm = 100, lead = 4, fuel = Infinity, base = null } = {}) {
  const R = { ...RULES, ...rules };
  return { plan, R, bpm, bpm0: base || bpm, t: -lead, ammo: Math.min(R.cap, R.ammo), hull: R.hull, over: null, head: 0, bar: -1, supplied: -1,
    foes: plan.foes.map((f) => ({ ...f, hp: f.armor, state: ALIVE, hits: 0 })),
    fx: { launcher: 0, auto: -1e9, weapon: -1e9 }, sinceDrop: 0, rng: rngOf(seed), loot: 0, out: [],
    rush: { level: 0, streak: 0, from: null, best: 0 }, rushLoot: 0,      // the speed streak: its step, the kills toward the next, the beat it began at; and what it has paid
    fuel: Number.isFinite(fuel) ? Math.min(fuel, R.fuelCap ?? Infinity) : Infinity, fuel0: Number.isFinite(fuel) ? Math.min(fuel, R.fuelCap ?? Infinity) : Infinity,     // the tank now, and at take-off (endless in the lab)
    debuff: null,                      // { kind: blind | corrupt | confuse, until }
    sprays: new Map(),                 // pitch -> { foe, next, paid }: a key held on an armored soldier
    boss: plan.boss ? { hp: plan.boss.hp, max: plan.boss.hp } : null,          // auto: the beat an autopilot ends on (none yet: a run starts before beat 0, and -1 read as one still running)
    stats: { shots: 0, hits: 0, kills: 0, strays: 0, misses: 0, dry: 0, leaks: 0, spent: 0, early: 0, auto: 0, pickups: 0, sprayed: 0, debuffs: 0, confused: 0, crates: 0, fuelBurnt: 0, fuelIn: 0 } };
}
const emit = (run, e) => { run.out.push(e); return e; };
// what the renderer and the sound still have to show: taken once
export function drain(run) { const o = run.out; run.out = []; return o; }

const same = (R, a, b) => (R.octave === "any" ? (((a - b) % 12) + 12) % 12 === 0 : a === b);

// the nearest living soldier of this key that a bullet can still reach
export function targetOf(run, p) {
  for (let i = run.head; i < run.foes.length; i++) {
    const f = run.foes[i];
    if (f.t - run.t > run.R.reach + 1e-9) break;
    if (f.state === ALIVE && same(run.R, f.p, p)) return f;
  }
  return null;
}
// THE SAME NOTE IN BOTH HANDS (Lionel, 10-05: "when its contrary motion scale and both hands starting on the same
// note, playing that first note once should trigger the note on both hands"). A piano has one key for that note, so
// the key is both hands' note: whoever else stands on that very pitch at the same onset goes with the one it hits
// (a soldier for the same bullet, a crate opened for nothing). The foes are in beat order, so they stand beside him.
export function twinsOf(run, f) {
  const out = [];
  for (const d of [-1, 1]) {
    for (let i = f.i + d; i >= 0 && i < run.foes.length && Math.abs(run.foes[i].t - f.t) < 1e-9; i += d) {
      const o = run.foes[i];
      if (o.state === ALIVE && o.p === f.p) out.push(o);
    }
  }
  return out;
}
// the keys that would hit something right now, and how hard: what the lab lights
export function liveKeys(run) {
  const out = new Map();
  for (let i = run.head; i < run.foes.length; i++) {
    const f = run.foes[i];
    if (f.t - run.t > run.R.reach + 1e-9) break;
    if (f.state === ALIVE && !out.has(f.p)) out.set(f.p, damageOn(run, f));
  }
  return out;
}
export const isLong = (run, f) => f.t - run.t > run.R.near + 1e-9;
export const inSweet = (run, f) => f.t - run.t <= run.R.sweet + 1e-9;
export const debuffOn = (run, kind) => !!run.debuff && run.debuff.kind === kind && run.t < run.debuff.until;
// the in / out figure of a debuff for this target: inside the hit zone or past it
const debuffFig = (run, kind, f) => (debuffOn(run, kind) ? run.R[kind][inSweet(run, f) ? "in" : "out"] : 0);
export function damageOn(run, f) {
  const d = Math.max(0, f.t - run.t);
  return run.R.gun * damageAt(d, run.R, f.bar - Math.max(0, barAt(run.plan, run.t))) * (isLong(run, f) ? run.R.rowDamage : 1) * (1 - debuffFig(run, "corrupt", f));
}

function strike(run, f, dmg, how) {
  // a crate is opened by the first bullet that reaches it, whatever it was worth
  if (f.kind !== "foe") {
    f.hp = 0; f.hits++; f.state = DEAD; f.diedAt = run.t;
    run.stats.hits++; run.stats.crates++;
    emit(run, { type: "hit", foe: f.i, p: f.p, dmg, kill: true, how, d: Math.max(0, f.t - run.t), crate: f.kind });
    take(run, f.kind, f.i);
    return true;
  }
  f.hp -= dmg; f.hits++;
  const kill = f.hp <= 1e-6;
  run.stats.hits++;
  if (run.boss) { run.boss.hp = Math.max(0, run.boss.hp - Math.min(dmg, f.hp + dmg)); }     // a boss takes what its note took, never more than the note had left
  if (kill) {
    f.state = DEAD; f.hp = 0; f.diedAt = run.t;
    // what he is worth: a coin a point of armor, the piano's own percent more, and a fifth more for every step of
    // speed the plane is flying at (`rushLoot`: the streak's part of it, said on the debrief)
    const worth = f.armor * speedOf(run), base = f.armor * (run.R.speed || 1);
    run.stats.kills++; run.loot += worth; run.rushLoot += worth - base; run.sinceDrop++;
    // how fast the flight was going when he fell, against the mission's own tempo: what a partial was cleared at
    // (partialsOf). The autopilot's kills are nobody's.
    f.rateAt = how === "auto" ? 0 : (run.bpm / (run.bpm0 || run.bpm)) * speedOf(run);
    rushKill(run, f, how);
  }
  emit(run, { type: "hit", foe: f.i, p: f.p, dmg, kill, how, d: Math.max(0, f.t - run.t), boss: run.boss ? run.boss.hp : undefined });
  if (kill && how !== "auto") drop(run, f);
  if (run.boss && run.boss.hp <= 0 && !run.over) { run.over = "clear"; run.stats.bossDown = true; emit(run, { type: "bossdown" }); emit(run, { type: "clear" }); }
  return kill;
}
// THE SPEED STREAK, a kill at a time. A soldier shot down while his beat is still further off than the hit zone is
// long was killed OUTSIDE it; `rushKills` of those in a row, over `rushBeats` of the music, is a step: the flight
// runs a fifth faster and every kill is worth a fifth more (rushRate). One killed inside the hit zone ends the row
// (the plane is no longer ahead of them all) and keeps the speed. The autopilot's kills are on the beat and not the
// player's. What ends the SPEED is a soldier's shot landing (advance).
export const rushRate = (run) => 1 + run.R.rushStep * (run.rush ? run.rush.level : 0);
// the speed the flight runs at, the piano's own base speed under the streak: what the clock and the coins follow
export const speedOf = (run) => rushRate(run) * (run.R.speed || 1);
function rushKill(run, f, how) {
  const R = run.R, r = run.rush;
  if (!(R.rushKills > 0)) return;
  if (how === "auto" || !(f.t - run.t > R.sweet + 1e-9)) { r.streak = 0; r.from = null; return; }
  if (r.from == null) r.from = f.t;
  r.streak++;
  if (r.streak >= R.rushKills && f.t - r.from >= R.rushBeats - 1e-9 && r.level < R.rushMax) {
    r.level++; r.best = Math.max(r.best, r.level); r.streak = 0; r.from = f.t;
    emit(run, { type: "rush", level: r.level, pct: Math.round(100 * R.rushStep * r.level) });
  }
}
function drop(run, f) {
  const R = run.R;
  if (!(R.drop > 0)) return;
  if (run.rng() >= R.drop && run.sinceDrop < R.pity) return;
  run.sinceDrop = 0;
  let x = run.rng(), kind = PICKUPS[0][0];
  for (const [k, w] of PICKUPS) { if (x < w) { kind = k; break; } x -= w; }
  if (kind === "repair" && run.hull >= R.hull) kind = "ammo";
  take(run, kind, f.i);
}
// a pickup, taken: the lab's buttons and the missions' own crates come through here too
export function take(run, kind, from = -1) {
  const R = run.R;
  if (kind === "ammo") run.ammo = Math.min(R.cap, run.ammo + R.ammoBonus);
  else if (kind === "repair") run.hull = Math.min(R.hull, run.hull + R.repair);
  else if (kind === "launcher") run.fx.launcher = R.launcherShots;
  else if (kind === "auto") run.fx.auto = Math.max(run.t, run.fx.auto) + R.autoBeats;
  // the grenade launcher weapon: ten seconds of the flight's own clock, in beats at this tempo; a second crate
  // while one lasts adds its ten to the end
  else if (kind === "weapon") run.fx.weapon = Math.max(run.t, run.fx.weapon) + (R.weaponSecs * run.bpm) / 60;
  else if (kind === "fuel") { const got = Math.min(R.fuelCanister, Math.max(0, (R.fuelCap ?? Infinity) - run.fuel)); run.fuel += got; run.stats.fuelIn += got; }
  run.stats.pickups++;
  emit(run, { type: "pickup", kind, from });
}
// is every shot a grenade right now: the weapon crate's ten seconds, or a grenade of the item left
export const grenading = (run) => run.t < run.fx.weapon || run.fx.launcher > 0;

// A key goes down: one bullet, at the nearest soldier of that pitch. No
// soldier of that pitch in reach is a bullet in the dirt, and nothing else.
// A soldier past the plane's own row is a long shot: it may miss (the bullet
// is spent and he is untouched), and it does less when it lands. A debuffed
// plane: confused, the key may be the one beside it; blind, the bullet may
// miss; corrupted, it hits less hard (damageOn).
export function press(run, p0) {
  if (run.over) return null;
  // A CRATE'S NOTE COSTS NOTHING TO PLAY: the key that would open one fires no bullet, and opens it even from a
  // plane that has none. (Opening used to cost a bullet. With crates of ten that was a trap: a plane that ran dry
  // could not open the crate that would have refilled it, and stayed dry until it was shot down.)
  const crate = targetOf(run, p0);
  if (crate && crate.kind !== "foe") {
    const e = emit(run, { type: "shot", p: p0, foe: crate.i, dmg: 0, blast: false, free: true }), twins = twinsOf(run, crate);
    strike(run, crate, 0, "shot");
    for (const o of twins) if (o.kind !== "foe") strike(run, o, 0, "shot");
    // the same note in the other hand is a soldier: the key is his bullet as well (below, where he is now the target)
    if (run.over || !twins.some((o) => o.kind === "foe")) return e;
  }
  if (run.ammo <= 0) { run.stats.dry++; return emit(run, { type: "dry", p: p0 }); }
  run.ammo--; run.stats.shots++;
  let p = p0;
  if (debuffOn(run, "confuse")) {
    const meant = targetOf(run, p0), fig = run.R.confuse[meant && inSweet(run, meant) ? "in" : "out"];
    if (run.rng() < fig) { p = p0 + (run.rng() < 0.5 ? 1 : -1); run.stats.confused++; emit(run, { type: "confused", p: p0, to: p }); }
  }
  const f = targetOf(run, p);
  if (!f) { run.stats.strays++; return emit(run, { type: "stray", p }); }
  if (isLong(run, f) && run.R.rowMiss > 0 && run.rng() < run.R.rowMiss) { run.stats.misses++; return emit(run, { type: "miss", p, foe: f.i }); }
  if (debuffOn(run, "blind") && run.rng() < debuffFig(run, "blind", f)) { run.stats.misses++; return emit(run, { type: "miss", p, foe: f.i, blind: true }); }
  const dmg = damageOn(run, f);
  if (f.t - run.t > run.R.sweet + 1e-9) run.stats.early++;
  // the same note in the other hand takes the same bullet (twinsOf), and a grenade lands in both hands
  const twins = twinsOf(run, f), struck = [f, ...twins];
  const grenade = grenading(run), weapon = run.t < run.fx.weapon, squad = grenade ? [...new Set(struck.flatMap((o) => blastOf(run, o)))].filter((o) => !struck.includes(o)) : [];
  const e = emit(run, { type: "shot", p, foe: f.i, dmg, blast: grenade });
  for (const o of struck) strike(run, o, dmg, grenade ? "blast" : "shot");
  if (grenade) {
    // the grenade: the soldier it was thrown at and the neighbours its blast reaches. The weapon's ten seconds
    // spend none of the item's grenades.
    for (const o of squad) strike(run, o, dmg, "blast");
    if (!weapon) run.fx.launcher--;
  }
  // a key held on an armored soldier who is still standing is a SPRAY: a point of him every tick while it is
  // held, a bullet a tick until it has cost sprayCost, then free (hold, release, advance). His twin in the other
  // hand is sprayed by the same key (`also`).
  const held = struck.filter((o) => o.state === ALIVE && o.kind === "foe" && o.armor > 1);
  if (held.length && !run.over) run.sprays.set(p0, { foe: held[0].i, also: held.slice(1).map((o) => o.i), next: run.t + sprayTick(run, held[0]), paid: 1 });
  return e;
}
// WHO A GRENADE TAKES besides the soldier it is thrown at: those standing in the `blast` places nearest him on
// either side, in his own hand. A place is an onset (a chord's file stands in one place and goes together), counted
// where the soldiers STAND, alive or not: a blast does not reach further because the man beside him is already
// down. Never more than a bar away, and never past the plane's own reach.
export function blastOf(run, f) {
  const n = Math.max(0, Math.round(run.R.blast || 0)), mates = run.foes.filter((o) => o.staff === f.staff && Math.abs(o.t - f.t) <= run.plan.bpb + 1e-9);
  const before = [...new Set(mates.filter((o) => o.t < f.t - 1e-9).map((o) => o.t))].sort((a, b) => b - a).slice(0, n);
  const after = [...new Set(mates.filter((o) => o.t > f.t + 1e-9).map((o) => o.t))].sort((a, b) => a - b).slice(0, n);
  const places = new Set([...before, ...after]);
  return mates.filter((o) => o !== f && o.state === ALIVE && o.t - run.t <= run.R.reach + 1e-9 && (Math.abs(o.t - f.t) < 1e-9 || places.has(o.t)));
}
// how often a spray takes a point: the note's length spread over its hp, never faster than sprayMinSec
export const sprayTick = (run, f) => Math.max((run.R.sprayMinSec * run.bpm) / 60, f.hold / f.armor);
// the key comes up: its spray ends
export function release(run, p) { run.sprays.delete(p); }
// the sprays in the air at beat t: a tick strikes (a blind plane may miss it), costs a bullet until paid up, and
// ends with the key, the soldier, or his reach
function sprayTicks(run, t) {
  for (const [p, sp] of run.sprays) {
    // who the key is held on: him, and his twin in the other hand (`also`), who goes on being sprayed once he is down
    const standing = () => [sp.foe, ...(sp.also || [])].map((i) => run.foes[i]).filter((o) => o.state === ALIVE);
    let on = standing();
    if (!on.length || on[0].t - t > run.R.reach + 1e-9) { run.sprays.delete(p); continue; }
    while (t >= sp.next - 1e-9 && on.length) {
      const f = on[0];
      if (sp.paid < run.R.sprayCost) { if (run.ammo <= 0) { run.sprays.delete(p); run.stats.dry++; emit(run, { type: "dry", p }); break; } run.ammo--; sp.paid++; }
      run.stats.sprayed++;
      if (debuffOn(run, "blind") && run.rng() < debuffFig(run, "blind", f)) { run.stats.misses++; emit(run, { type: "miss", p, foe: f.i, blind: true, spray: true }); }
      else for (const o of on) strike(run, o, damageOn(run, o), "spray");
      sp.next += sprayTick(run, f);
      on = standing();
    }
    if (!on.length) run.sprays.delete(p);
    else { sp.foe = on[0].i; sp.also = on.slice(1).map((o) => o.i); }
  }
}

// The clock moves to beat `t`: bars resupply, soldiers that were left standing
// fire, the autopilot plays, the mission ends.
export function advance(run, t) {
  if (run.over) return run;
  const { plan, R } = run, grace = R.grace * run.bpm / 60, zone = R.foeZone || 0;
  // the tank: a litre a four-four bar of the music flown, from the first bar line, whatever the speed
  if (t > Math.max(0, run.t) && Number.isFinite(run.fuel)) {
    const burn = Math.min(run.fuel, (t - Math.max(0, run.t)) * (R.fuelPerBeat || 0));
    run.fuel -= burn; run.stats.fuelBurnt += burn;
    if (run.fuel <= 1e-9 && burn > 0) { run.fuel = 0; run.t = t; run.over = "fuel"; emit(run, { type: "fuel", out: true }); return run; }   // the engine cuts: the flight is over where it is
  }
  run.t = t;
  // resupply: one grant a bar, at the moment the rule names
  const due = R.resupply === "passed" ? barAt(plan, t) - 1 : R.resupply === "sight" ? barAt(plan, t + R.reach) : barAt(plan, t);
  while (run.supplied < Math.min(due, plan.bars - 1)) {
    run.supplied++;
    const n = supplyOf(plan, run.supplied, R);
    if (n > 0) { run.ammo = Math.min(R.cap, run.ammo + n); emit(run, { type: "supply", bar: run.supplied, n }); }
  }
  const bar = barAt(plan, t);
  if (bar !== run.bar && t >= 0) { run.bar = bar; emit(run, { type: "bar", bar }); }
  if (run.debuff && t >= run.debuff.until) { emit(run, { type: "debuff", kind: run.debuff.kind, off: true }); run.debuff = null; }
  sprayTicks(run, t);
  if (run.over) return run;
  for (let i = run.head; i < run.foes.length; i++) {
    const f = run.foes[i];
    if (f.t - zone > t) break;                                                   // the enemy's zone reaches `zone` beats ahead of the plane
    if (f.state !== ALIVE) continue;
    if (run.fx.auto > f.t && f.t <= t) { run.stats.auto++; strike(run, f, f.hp, "auto"); continue; }    // the autopilot plays it on its beat
    if (t >= f.due - zone + grace) {
      if (f.kind !== "foe") { f.state = FIRED; emit(run, { type: "lost", foe: f.i, crate: f.kind }); continue; }   // a crate not opened in time is only lost
      f.state = FIRED; run.stats.leaks++;
      run.hull = Math.max(0, run.hull - R.foeDamage);
      emit(run, { type: "fire", foe: f.i, p: f.p, boss: !!run.boss });
      // hit: whatever speed the plane had worked up to is gone, and the row of early kills with it
      if (run.rush.level > 0) emit(run, { type: "rush", level: 0, pct: 0, lost: run.rush.level });
      run.rush.level = 0; run.rush.streak = 0; run.rush.from = null;
      if (run.hull <= 0) { run.over = "down"; emit(run, { type: "down" }); return run; }
      // his shot may leave the plane debuffed for a while
      if (R.debuffChance > 0 && run.rng() < R.debuffChance) {
        const kind = ["blind", "corrupt", "confuse"][Math.floor(run.rng() * 3) % 3];
        run.debuff = { kind, until: t + R.debuffBeats }; run.stats.debuffs++;
        emit(run, { type: "debuff", kind, until: run.debuff.until });
      }
    }
  }
  while (run.head < run.foes.length && run.foes[run.head].state !== ALIVE) run.head++;
  if (t >= plan.length + 1) {
    if (run.boss && run.boss.hp > 0) { run.over = "escaped"; emit(run, { type: "escaped", hp: run.boss.hp }); }
    else { run.over = "clear"; emit(run, { type: "clear" }); }
  }
  return run;
}
// FAST FORWARD. A stretch already cleared is no fun to wait through (Lionel: "when you clear out like the next 2
// measures early ... the scroller should quickly scroll to the next measure with enemies ... maybe like 2x the
// normal speed"). The clock runs at ffRate only over a stretch the player CLEARED EARLY: a soldier (or a crate)
// whose beat is still ahead is already down, and nothing alive stands in this bar or the next ffAhead bars. A
// rest, a lead-in or a bar that never had a soldier is flown at the tempo: the pulse is the lesson, and the first
// rule (anything two beats off) had the plane racing through every rest and braking as each soldier came near.
// Once every soldier is down the rest of the mission is flown at ffRate, there being nothing left to do.
export function fastForward(run, t = run.t) {
  if (run.over) return 1;
  const { foes, plan } = run;
  let next = run.head;                                                         // the first soldier still alive (head moves only at advance)
  while (next < foes.length && foes[next].state !== ALIVE) next++;
  if (next >= foes.length) return t < plan.length ? run.R.ffRate : 1;        // every one down: home at speed
  // the soldiers are in beat order, so the one just before the next alive is the last of the cleared stretch: the
  // stretch was cleared early if he went down before his beat (a soldier who got his shot off has no diedAt)
  const last = next > 0 ? foes[next - 1] : null, early = !!last && last.diedAt != null && last.diedAt < last.t - 1e-9;
  const bar = barAt(plan, t + 1e-9), far = barStart(plan, bar + 1 + run.R.ffAhead);    // the first beat past the window
  return early && foes[next].t >= far - 1e-9 ? run.R.ffRate : 1;
}

// What a flight was worth. The kills' coins are kept whether or not the plane
// came home, which is the loop: a mission that shot you down still paid for
// the part that gets you through it next time. A plane that does come home is
// also paid for the bullets still in it (`bulletCoin` each, rounded down): a
// wrong note and an early one now cost coins as well as safety, and a bigger
// magazine pays for itself. A plane that was shot down brings no bullets back.
export function debrief(run) {
  const soldiers = run.foes.filter((f) => f.kind === "foe"), n = soldiers.length, s = run.stats, cleared = run.over === "clear";
  // the bullets a soldier costs at full strength: what the whole mission needs, and what the kills made were worth
  const cost = (f) => Math.ceil(f.armor / run.R.gun - 1e-9);
  const needed = soldiers.reduce((a, f) => a + cost(f), 0), worth = soldiers.reduce((a, f) => a + (f.state === DEAD ? cost(f) : 0), 0);
  const stars = !cleared ? 0 : s.leaks === 0 && s.shots <= Math.ceil(needed * 1.1) ? 3 : s.kills / Math.max(1, n) >= 0.9 ? 2 : 1;
  const bonus = cleared && run.plan.bonus ? run.plan.bonus.coins | 0 : 0;
  // (`rush`: what of the kills' coins the speed streak added; it is in `kills`, and said beside it)
  const pay = { kills: Math.round(run.loot), rush: Math.round(run.rushLoot), clear: cleared ? 10 + 10 * stars : 0, bullets: cleared ? Math.floor(run.ammo * run.R.bulletCoin + 1e-9) : 0, bonus };
  // the tank: what the flight burnt, what the canisters put back, and what is left (an endless tank says nothing)
  const fuel = Number.isFinite(run.fuel) ? { burnt: Math.round(s.fuelBurnt), in: Math.round(s.fuelIn), left: Math.floor(run.fuel + 1e-9), out: run.over === "fuel" } : null;
  return { cleared, stars, kills: s.kills, of: n, leaks: s.leaks, shots: s.shots, needed, strays: s.strays, misses: s.misses, early: s.early, crates: s.crates, debuffs: s.debuffs, sprayed: s.sprayed,
    boss: run.boss ? { hp: run.boss.hp, max: run.boss.max, down: run.boss.hp <= 0 } : null, escaped: run.over === "escaped", fuel,
    thrift: s.shots ? Math.min(1, worth / s.shots) : 1, left: run.ammo, pay, coins: pay.kills + pay.clear + pay.bullets + pay.bonus, rush: run.rush.best };
}

/* ------------------------------------------------------------------ skills -- */
// SKILLS (Lionel, 10-02): "every partial has tags that are related to certain skills (and adds a set number of
// points to that skill). and every skill has levels like beginner, student, intermediate, etc (lets start with 10
// levels for now) ... when you master a partial that has that tag for the skill, that skill rises by the
// corresponding score ... the thresholds are at 50%, 75%, 100%, 125% and 150% of the partial base tempo ... a C
// major scale played at 50% tempo scores like 5 points for its corresponding skills. then played at 75% scores
// another 6 points. then at 100% scores another 8 points. then at 150% scores another 15 points. this ensures that
// a student can get rewarded 5 times for continually improving on a certain partial. skill never goes down."
//
// A partial's skills are written in piano-fingering (pipeline/partials.py skills_of: the kind, the hands, the
// concept) and published with it (`skills`). A partial is CLEARED in a flight when every soldier of every bar built
// from it went down and none got a shot off; the tempo it was cleared at is the slowest the plane was flying when
// one of them fell (the options' tempo, the piano's speed and the streak all count), against the partial's own
// base tempo (`bpm`, or the tempo of the mission that introduces it). Each RUNG reached for the first time pays
// RUNG_POINTS times the partial's worth (harder partials are worth more: a level 1 partial once, a level 51 twice,
// a level 101 three times) into every one of its skills, once and for ever (the server keeps the rungs,
// app.attack_partial_stats.rungs). A skill's LEVEL is read off its points against the thresholds, each level its
// own bar: 300 to leave Beginner, 500 more to leave Student, and so on.
export const SKILLS = [
  { id: "rh", name: "Right hand", icon: "🫱", what: "anything the right hand plays" },
  { id: "lh", name: "Left hand", icon: "🫲", what: "anything the left hand plays" },
  { id: "together", name: "Hands together", icon: "🤝", what: "both hands at once" },
  { id: "reading", name: "Note reading", icon: "👁", what: "single notes, steps and skips: finding the key for the note" },
  { id: "scales", name: "Scales", icon: "🪜", what: "scales and five-finger patterns, every key" },
  { id: "chords", name: "Chords", icon: "🎹", what: "triads, inversions and bigger chords, played together" },
  { id: "arpeggios", name: "Arpeggios", icon: "🌊", what: "broken chords and arpeggios across the octave" },
  { id: "intervals", name: "Intervals", icon: "📏", what: "two notes, apart or together, by their distance" },
  { id: "accidentals", name: "Sharps and flats", icon: "♯", what: "black keys, accidentals and the keys that need them" },
  { id: "rhythm", name: "Rhythm", icon: "🥁", what: "dotted notes, syncopation, triplets and rests" },
  { id: "repeated", name: "Repeated notes", icon: "🔁", what: "the same key again and again, fast" },
  { id: "ornaments", name: "Trills and ornaments", icon: "🎀", what: "trills, turns, mordents and grace notes" },
  { id: "basslines", name: "Bass lines", icon: "🎻", what: "Alberti, waltz and walking basses" },
  { id: "harmony1", name: "Essential harmony", icon: "🏛", what: "I, IV and V: triads and cadences" },
  { id: "harmony7", name: "Sevenths", icon: "7️⃣", what: "dominant and other seventh chords" },
  { id: "harmony-classical", name: "Classical harmony", icon: "🎼", what: "the harmony of Haydn, Mozart and Beethoven" },
  { id: "harmony-romantic", name: "Romantic and impressionist harmony", icon: "🌙", what: "Chopin to Debussy: chromatic and coloured chords" },
  { id: "tunes", name: "Tunes", icon: "🎵", what: "the openings of pieces everybody knows" },
];
export const skillOf = (id) => SKILLS.find((s) => s.id === id) || null;
// the ten levels: a name, and the points that LEAVE it
export const SKILL_LEVELS = [["Beginner", 300], ["Student", 500], ["Intermediate", 1000], ["Advanced", 1500], ["Proficient", 2200], ["Skilled", 3000], ["Accomplished", 4000], ["Expert", 5000], ["Master", 6500], ["Virtuoso", 8000]];
// where `points` puts a skill: its level (0-based), the level's name, the points into it and the level's own bar
export function skillLevel(points) {
  let left = Math.max(0, points | 0);
  for (let i = 0; i < SKILL_LEVELS.length; i++) {
    const [name, need] = SKILL_LEVELS[i];
    if (left < need || i === SKILL_LEVELS.length - 1) return { level: i, name, into: Math.min(left, need), need, top: i === SKILL_LEVELS.length - 1 && left >= need, total: Math.max(0, points | 0) };
    left -= need;
  }
  return { level: 0, name: SKILL_LEVELS[0][0], into: 0, need: SKILL_LEVELS[0][1], top: false, total: 0 };
}
export const RUNGS = [0.5, 0.75, 1, 1.25, 1.5];           // of the partial's own tempo
export const RUNG_POINTS = [5, 6, 8, 11, 15];              // what each rung pays, times the partial's worth
export const worthOf = (level) => 1 + Math.max(0, (level | 0) - 1) / 50;
// the base tempo of a partial of this level: the generator's own ramp (piano-fingering pipeline/missions.py tempo_of)
export const baseTempoOf = (level) => (level <= 5 ? 66 : level <= 15 ? 72 : level <= 30 ? 76 : level <= 50 ? 80 : level <= 70 ? 84 : level <= 100 ? 88 : level <= 120 ? 92 : level <= 140 ? 96 : 100);
export const partialTempo = (p) => (p && p.bpm > 0 ? p.bpm : baseTempoOf(p ? p.level | 0 : 1));
// the rung a tempo reaches: 0 to 4, or -1 for slower than half
export const rungOf = (pct) => { let r = -1; for (let i = 0; i < RUNGS.length; i++) if (pct >= RUNGS[i] - 1e-9) r = i; return r; };
// what the new rungs of a partial pay: [[rung, points]] for every rung up to `rung` not yet in the `had` bitmask
export function rungPay(level, rung, had = 0) {
  const out = [];
  for (let r = 0; r <= rung && r < RUNGS.length; r++) if (!(had & (1 << r))) out.push([r, Math.round(RUNG_POINTS[r] * worthOf(level))]);
  return out;
}
// WHAT A FLIGHT SAYS OF EVERY PARTIAL IT WAS BUILT FROM. `mission.from` names the partial of each bar (an index into
// `mission.partials`, -1 a bar of rest); a run of bars from one partial is one play of it. For each partial: the
// soldiers faced, those shot down, those who got a shot off, and the best tempo it was cleared at (every soldier
// of the play down, none fired; the slowest rate among their kills) as a share of its base tempo, and the rung
// that reaches. `partialOf(id)` gives the catalogue's row (its level and tempo); without one the mission's tempo
// is the base.
export function partialsOf(run, mission, partialOf = () => null) {
  const from = mission.from || [], ids = mission.partials || [], out = new Map();
  if (!from.length || !ids.length) return [];
  const byBar = new Map();
  for (const f of run.foes) { if (f.kind !== "foe") continue; const l = byBar.get(f.bar) || []; l.push(f); byBar.set(f.bar, l); }
  let b = 0;
  while (b < from.length) {
    const k = from[b];
    let e = b + 1;
    while (e < from.length && from[e] === k) e++;
    if (k >= 0 && ids[k]) {
      const id = ids[k], p = partialOf(id), base = p ? partialTempo(p) : mission.bpm;
      const soldiers = []; for (let i = b; i < e; i++) soldiers.push(...(byBar.get(i) || []));
      const row = out.get(id) || { id, level: p ? p.level | 0 : 0, skills: p && p.skills ? p.skills : [], faced: 0, down: 0, leaked: 0, plays: 0, clean: 0, tempo: 0, rung: -1 };
      const down = soldiers.filter((f) => f.state === DEAD), leaked = soldiers.filter((f) => f.state === FIRED);
      row.faced += soldiers.length; row.down += down.length; row.leaked += leaked.length; row.plays++;
      // a clean play: everybody down by the player's own hand (the autopilot's kills do not count for the tempo)
      if (soldiers.length && down.length === soldiers.length && !leaked.length && down.every((f) => f.rateAt > 0)) {
        const rate = Math.min(...down.map((f) => f.rateAt)) * (mission.bpm / base);
        row.clean++;
        if (rate > row.tempo) { row.tempo = Math.round(rate * 100) / 100; row.rung = rungOf(rate); }
      }
      out.set(id, row);
    }
    b = e;
  }
  return [...out.values()];
}
// a flight's outcome for the server: [{ id, faced, down, rung }] (what attack_finish takes as p_partials)
export const partialsReport = (rows) => rows.map((r) => ({ id: r.id, faced: r.faced, down: r.down, rung: r.rung }));

/* ------------------------------------------------------------------- lives -- */
// The game's lives (Lionel: "every player gets 5 lives per day and every 12 hours they get an extra life. every
// 5 levels one of the equipment upgrades is a heart (so the player gets an extra life) ... each gem can buy 5
// extra lives. gems cost 5 US dollars for 50 gems, 10 dollars for 150 gems and 20 dollars for 400 gems"). The
// server keeps the row (app.attack_profiles); this is the same arithmetic for the screen, in ms.
//   cap   = LIVES.base + hearts
//   a new day (UTC) fills the lives to the cap; every 12 h since the last tick adds one, to the cap
export const LIVES = { base: 5, regenMs: 12 * 3600 * 1000, gemLives: 5 };
export const GEM_PACKS = [{ id: "g50", gems: 50, usd: 5 }, { id: "g150", gems: 150, usd: 10 }, { id: "g400", gems: 400, usd: 20 }];
export const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
export function livesNow(st, now = Date.now()) {
  const cap = LIVES.base + (st.hearts | 0);
  let lives = Math.min(cap, st.lives | 0), at = st.at || now, day = st.day || dayOf(now);
  if (dayOf(now) !== day) { lives = Math.max(lives, cap); day = dayOf(now); at = now; }
  if (lives < cap) {
    const ticks = Math.floor((now - at) / LIVES.regenMs);
    if (ticks > 0) { lives = Math.min(cap, lives + ticks); at += ticks * LIVES.regenMs; }
  }
  if (lives >= cap) at = now;
  return { lives, cap, at, day, nextAt: lives < cap ? at + LIVES.regenMs : null };
}

/* ------------------------------------------------------------------ hangar -- */
// The kept upgrades. Five parts, five marks each; a mark is bought once and
// never lost. A plane with every part at Mk V flies the first mission with a
// bullet twice as strong as a shield, which is the fantasy.
export const HANGAR = [
  { id: "gun", rule: "gun", name: "Gun", what: "how hard a bullet hits", unit: "×", steps: [1, 1.5, 2, 2.5, 3] },
  { id: "sight", rule: "sweet", name: "Sight", what: "beats ahead at full strength", unit: " beats", steps: [2, 2.5, 3, 4, 5] },
  // Reach has two readings. In beats, where a beat is one width (the side view). On the sheet with two rows the plane
  // fires at its own row whatever its mark, and a mark opens a quarter more of the SECOND row to it.
  { id: "reach", rule: "reach", name: "Reach", what: "beats a bullet travels", unit: " beats", steps: [8, 10, 12, 14, 16],
    rows: { rule: "rowShare", what: "of the second row in range", steps: [0, 0.25, 0.5, 0.75, 1] } },
  { id: "mag", rule: "ammo", name: "Magazine", what: "bullets at take-off", unit: "", steps: [10, 14, 18, 24, 30] },
  { id: "hull", rule: "hull", name: "Hull", what: "hits the plane survives", unit: "", steps: [10, 13, 16, 20, 24] },
  // GRENADES (10-02): what a grenade is worth is bought here and nowhere else. A mark is a longer blast, and from
  // Mk III more grenades to a crate (`also`: a second rule the same mark sets).
  { id: "grenade", rule: "blast", name: "Grenades", what: "soldiers a grenade takes either side", unit: "", steps: [1, 2, 3, 4, 6],
    also: { rule: "launcherShots", what: "to a crate", steps: [3, 3, 4, 5, 6] } },
];
export const PRICES = [0, 60, 150, 320, 600];
export const MARKS = ["I", "II", "III", "IV", "V"];
// THE PIANOS (Lionel, 10-02: "the new piano upgrades, they can automatically have more base health but also more
// base speed which means you automatically earn more (so +5% speed means 5% more coins). another one of the pianos
// automatically flies to new notes faster (like right now is 200%, this other piano goes 300%) ... another one of
// the piano planes can have higher fuel capacity"). A piano is bought once and kept, and the player flies one of
// theirs. What it brings is laid over the parts: its hull is ADDED to the Hull part's, its speed is the clock's and
// the coins' base, its fast-forward rate is what a cleared stretch is flown at, its tank is the fuel cap. The
// clavichord is the plane everyone starts with: its airframe grows with the parts (frameOf), the others have their
// own (round piano-attack-r5).
export const PIANOS = [
  { id: "stock", name: "Clavichord", price: 0, hull: 0, speed: 1, ffRate: 2, fuel: 100, what: "the plane you start with; it becomes a fortepiano with five marks fitted and a concert grand with twelve" },
  { id: "iron", name: "Iron Upright", price: 500, hull: 4, speed: 1.05, ffRate: 2, fuel: 100, what: "armour plate and a second propeller: 4 more hull, and 5% faster, so every kill pays 5% more" },
  { id: "racer", name: "Harpsichord Racer", price: 700, hull: 0, speed: 1, ffRate: 3, fuel: 100, what: "flies to the next notes at three times the tempo once a stretch is cleared, not twice" },
  { id: "tanker", name: "Pianola Tanker", price: 600, hull: 2, speed: 1, ffRate: 2, fuel: 200, what: "a tank of 200 litres, twice the clavichord's, and 2 more hull" },
  { id: "imperial", name: "Imperial Grand", price: 2000, hull: 6, speed: 1.1, ffRate: 3, fuel: 160, what: "all of it: 6 more hull, 10% faster and 10% more a kill, three times the tempo to the next notes, a tank of 160" },
];
export const pianoOf = (id) => PIANOS.find((p) => p.id === id) || PIANOS[0];
export function loadoutRules(marks = {}, piano = "stock") {
  const out = {}, pn = pianoOf(piano);
  for (const h of HANGAR) {
    const i = Math.max(0, Math.min(h.steps.length - 1, marks[h.id] | 0));
    out[h.rule] = h.steps[i];
    if (h.rows) out[h.rows.rule] = h.rows.steps[i];
    if (h.also) out[h.also.rule] = h.also.steps[i];
  }
  out.hull += pn.hull; out.speed = pn.speed; out.ffRate = pn.ffRate; out.fuelCap = pn.fuel;
  return out;
}
// which airframe the plane wears: the clavichord's art has three, by the marks bought; any other piano its own
export const frameOf = (marks = {}) => { const n = HANGAR.reduce((a, h) => a + (marks[h.id] | 0), 0); return n >= 12 ? 2 : n >= 5 ? 1 : 0; };
export const airframeOf = (marks = {}, piano = "stock") => (pianoOf(piano).id === "stock" ? `hero-${frameOf(marks) + 1}` : `hero-${pianoOf(piano).id}`);

/* --------------------------------------------------------------------- bot -- */
// A bot that flies, for the lab's demo and the tests. Called once a tick; it
// answers the keys it presses now.
//   ace     plays a soldier once it is inside the sweet spot, a shielded figure in passes; never a long shot
//   eager   plays anything in reach as soon as it is in reach (and runs dry), the second row included
//   sloppy  an ace that hits a neighbouring key one press in eight and is late
export function botKeys(run, style, st, rng = Math.random) {
  const out = [], gap = (0.1 * run.bpm * speedOf(run)) / 60;      // a tenth of a second a key, which is more of the music when the flight is faster
  // never past the reach: where a screen shows less than the sweet spot is long, a key at the sweet spot's far end finds nobody
  const window = Math.min(run.R.reach, style === "eager" ? run.R.reach : Math.min(run.R.near, style === "sloppy" ? Math.min(run.R.sweet, 0.75) : run.R.sweet));
  for (const staff of [1, 2]) {
    if (run.t < (st[staff] ?? -1e9)) continue;
    let best = null;
    for (let i = run.head; i < run.foes.length; i++) {
      const f = run.foes[i];
      if (f.t - run.t > window + 1e-9) break;
      if (f.state !== ALIVE || f.staff !== staff) continue;
      // fewest hits first, then the nearest: C D E, C D E and never C C D D E E
      if (!best || f.hits < best.hits) best = f;
    }
    if (!best) continue;
    const chord = run.foes.filter((f) => f.state === ALIVE && f.staff === staff && Math.abs(f.t - best.t) < 1e-9 && f.hits === best.hits);
    for (const f of chord) out.push(style === "sloppy" && rng() < 0.125 ? f.p + (rng() < 0.5 ? 1 : -1) * (rng() < 0.5 ? 1 : 2) : f.p);
    st[staff] = run.t + gap;
  }
  // the same note in both hands is one key, pressed once (twinsOf)
  return [...new Set(out)];
}
// a whole flight by a bot, for the tests and the lab's forecast. On a screen the reach is not the plane's alone
// (nobody shoots what he cannot see, and a row ends where it ends): `reachAt(t)` is the reach in force at beat t,
// and `nearAt(t)` the beats of it that are the plane's own row, past which a bullet is a long shot.
// `ff` flies cleared stretches at the fast-forward rate, and `run.secs` is the clock on the wall at the end.
export function fly(mission, rules, style = "ace", { seed = 7, dt = 1 / 32, reachAt = null, nearAt = null, ff = false, fuel = Infinity } = {}) {
  const plan = planOf(mission), run = createRun(plan, rules, { seed, bpm: mission.bpm, fuel }), st = {}, rng = rngOf(seed + 1);
  let secs = 0, held = new Set();
  for (let t = run.t; !run.over && t < plan.length + 8;) {
    if (reachAt) run.R.reach = Math.max(0.25, reachAt(t));
    if (nearAt) run.R.near = Math.max(0.25, nearAt(t));
    advance(run, t);
    // the bots tap; an ace holds a key on an armored soldier (the spray) and lets it go when he is down
    for (const p of held) if (!run.sprays.has(p)) held.delete(p);
    for (const p of botKeys(run, style, st, rng)) { if (held.has(p)) continue; press(run, p); if (run.sprays.has(p) && style !== "eager") held.add(p); }
    drain(run);
    const rate = Math.max(ff ? fastForward(run, t) : 1, speedOf(run));     // the speed streak (and the piano's own speed) is the rules' own; the fast-forward is the screen's
    t += dt * rate; secs += (dt * 60) / run.bpm;
  }
  run.secs = secs;
  return run;
}
