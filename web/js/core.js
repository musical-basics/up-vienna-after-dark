// VIENNA AFTER DARK: the rules. No page in here, no clock and no chance of its
// own: seconds and key-downs go in, the state and a list of events come out,
// and the same seed with the same keys is the same evening.
//
//   const g = createGame({ cfg, phrases, level: 1, seed: 7, fire: "charge" });
//   step(g, 1 / 60);            time passes
//   keyDown(g, 60); keyUp(g, 60);   a piano key: a note, a moving key, or silence
//   move(g, "left", true);      an arrow key
//   drain(g)                    what happened since last time
//
// The numbers are all in config.js; the rules are numbered as in the brief.
// Helpers (allies, pets, drops) are in party.js, the bosses in boss.js, the ghosts in ghosts.js.
import { firsts, wants } from "./phrases.js";
import { powersOf } from "./powers.js";
import { makeAllies, moveAllies, greenNotes, healAlly, hurtAlly, patients, isHeal, isCall, isFriend, friends, landings, around, maybeDrop, moveDrops, callNotes, callAlly, makeConvert, carryConverts, shareOf, followers, wander } from "./party.js";
import { enterBoss, moveBoss, bellFor, counter, pop, endBoss, flyOwn } from "./boss.js";
import { makeGhosts, ghostsOpen, isGhost, whoOf, callGhost, haunt, spared, useGhost, bellOn } from "./ghosts.js";
export { firsts, wants };
export { ghostState as ghosts, useGhost } from "./ghosts.js";
export function rngOf(seed) {
  let a = (seed | 0) || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/* ------------------------------------------------------------------ ledges -- */
// the ledges of a place between two points of the street, where they really are
export function ledgesBetween(cfg, place, a, b) {
  const L = cfg.ledges, out = [];
  for (let k = Math.floor((a - L.period) / L.period); k * L.period <= b; k++) for (const [i, l] of (L.places[place] || []).entries()) {
    const x0 = l.x0 + k * L.period, x1 = l.x1 + k * L.period;
    if (x1 >= a && x0 <= b) out.push({ x0, x1, h: l.h, down: l.down, i, k, y: L.heights[l.h] });
  }
  return out;
}
const ledgeAt = (g, x, h) => ledgesBetween(g.cfg, g.L.place, x, x).find((l) => l.h === h) || null;
// the ledge of a height nearest to a point, and the place on it
function ledgeNear(g, x, h) {
  const m = g.cfg.ledges.margin;
  let best = null, at = Infinity;
  for (const l of ledgesBetween(g.cfg, g.L.place, x - 1400, x + 1400)) {
    if (l.h !== h) continue;
    const px = clamp(x, l.x0 + m, l.x1 - m), d = Math.abs(px - x) + (px < x ? 60 : 0);
    if (d < at) { at = d; best = { l, x: px }; }
  }
  return best;
}

/* ------------------------------------------------------------------ a game -- */
// xp: what the wizard brings with him, { level, have }; shoes: 0 to 5; cards: { id:
// level }; staff: 0 to 3; allies: [{ id, kind, name, power, hp }] (hp: the share of his health he has, none: full);
// wizard: 1 to 7; shop: what was bought for good; bag: { mana, health, grenade, revive }; ghosts:
// { beethoven: true } those he has won; view: how much of the street is in view. Wizard 8 is the priest: his notes
// turn creatures to his side (bless, convert) and, against a boss, heal his side (mend). converts: those he turned
// in the levels before, [{ kind, hp, golden }] (hp: the share of its health it has), who walk with him into this one
export function createGame({ cfg, level = 1, phrases = null, seed = 1, fire = cfg.fire, shoes = 0, xp = null, cards = {}, staff = 0, allies = [], converts = [], wizard = 1, shop = {}, bag = {}, ghosts = {}, view = cfg.screen.width, difficulty = "normal", control = "piano", chest = false } = {}) {
  const L = cfg.levels.find((l) => l.n === level) || (cfg.stops || []).find((l) => l.n === level);     // or a boss stop (boss-stops.js)
  if (!L) throw new Error(`no level ${level}`);
  const W = cfg.wizard, startX = cfg.screen.width * cfg.screen.wizardAt, lv = Math.max(1, (xp && xp.level) | 0), E = cfg.exp;
  const P = powersOf(cfg, cards, staff, clamp(shoes | 0, 0, cfg.shoes.most), wizard, shop), quick = P.quick;
  const maxHp = healthAt(cfg, P.life, lv) + P.hp, maxMana = cfg.mana.max + (lv - 1) * E.mana + P.mana;
  const grow = Math.max(0, (L.strength ?? L.n) - 1), late = Math.max(0, grow + 1 - cfg.grow.from), R = cfg.grow;
  const diffKey = cfg.difficulty?.[difficulty] ? difficulty : "normal";
  const diff = diffOf(cfg, diffKey);
  const ctrlKey = cfg.controls?.[control] ? control : "piano";
  const g = {
    cfg, L, level, seed, fire, P, grow, difficulty: diffKey, diff, control: ctrlKey, aimTarget: null, tauntCd: 1.4,
    handSwitched: false, handSwitches: 0, chest: chest ? { x: startX + 340, z: 0.5, open: false, done: false } : null, more: { hp: 1 + R.hp * grow + R.late.hp * late, hit: 1 + R.hit * grow + R.late.hit * late, spell: 1 + R.late.hit * late, deep: deepOf(cfg, L) }, late: { hp: (1 + R.hit * grow + R.late.hit * late) / (1 + R.hit * (grow - late)), hit: (1 + R.hp * grow + R.late.hp * late) / (1 + R.hp * (grow - late)) }, hand: L.hand || "r", H: cfg.hands[L.hand || "r"], place: L.place,
    sets: L.sets || { [L.hand || "r"]: L.set || phrases },
    extras: L.extras || { [L.hand || "r"]: L.extra || {} },
    phrases: { ...(L.set || phrases), ...(L.extra || {}) }, own: Object.keys(L.set || phrases),
    rng: rngOf(seed), luck: rngOf(seed * 31 + 5), t: 0, acc: 0, nextId: 1,
    phase: "intro", phaseT: 0, wave: 0, waveX: startX,
    cam: (cfg.screen.width - view) * cfg.screen.wizardAt, edge: cfg.street.edge[L.place] || cfg.street.edge.any,
    wizard: { x: startX, z: 0.5, hp: maxHp, maxHp, mana: maxMana, maxMana, face: 1, vx: 0, vz: 0, auto: 0, swordCd: 0.4, fireCd: 0, aim: 0, speed: W.speed * quick, depthSpeed: W.depthSpeed * quick, level: lv, xp: Math.max(0, (xp && xp.have) || 0) },
    walk: { left: new Set(), right: new Set(), up: new Set(), down: new Set(), lastX: 0, lastZ: 0 },
    enemies: [], bolts: [], queue: [], attack: null, dirty: new Set(), coins: [], spells: [],
    allies: [], leaving: [], told: {}, drops: [], falls: [], grenades: Math.min(cfg.drops.grenade.most, bag.grenade | 0), bag: { mana: bag.mana | 0, health: bag.health | 0, revive: bag.revive | 0 }, view, safe: 0, buffs: { splash: 0 }, shots: 0, hold: -1, healT: 0,
    friends: { star: 5, cloud: { x: startX + 300, z: 0.4, vx: 0, cd: 3, foe: 0, hit: new Set() }, bird: { x: startX + 30, z: 0.42, vx: 0, face: 1, cd: 1.2 }, cat: { x: startX + 40, z: 0.7, vx: 0, face: 1, cd: 0.5, pounce: 0 } },
    stats: { right: 0, wrong: 0, killed: 0, total: L.waves.reduce((a, w) => a + w.foes.length, 0), phrases: 0, clean: 0, fired: 0, taken: 0, hpDown: 0, time: 0, coins: 0, dropped: 0, lostCoins: 0, exp: 0, golden: 0, dodged: 0, healed: 0, allyDown: 0, drops: 0, countered: 0, helped: 0, strays: 0, strayHits: 0, empties: 0, dry: 0, thrown: 0, lobHits: 0, revived: 0, ghosts: 0, converted: 0, convertsDown: 0, faith: 0, mended: 0, by: {} },
    out: [],
    pace: 0, paceT: 0, paceN: 0, haste: 0, noteT: -9, weather: L.weather || null, lit: new Set(), haunts: [], rubato: 1,
  };
  g.ghosts = makeGhosts(g, ghosts);
  g.allies = makeAllies(g, allies);
  carryConverts(g, converts);
  spawnWave(g, 0);
  return g;
}
export const needFor = (cfg, level) => cfg.exp.first + cfg.exp.more * (level - 1);      // experience from this level to the next
// a character's health at a character level, before his cards: his base (config wizard.hp times his own hp, P.life)
// and, for every level past the first, exp.hp of that base more, never compounding (Lionel, 2026-12-04). Whole
// numbers: Edward 70 at level 1, 73 at 2, 319 at 90
export const healthAt = (cfg, life, level) => Math.round(cfg.wizard.hp * life * (1 + cfg.exp.hp * (Math.max(1, level | 0) - 1)));

export function drain(g) { const o = g.out; g.out = []; return o; }
export const say = (g, type, data) => g.out.push({ type, t: g.t, ...data });

// the next wave stands ahead while he walks on, and starts to move when he is there
function spawnWave(g, i, ahead = 0) {
  const wave = g.L.waves[i], G = g.cfg.golden;
  if (wave.hand && wave.hand !== g.hand) setHandTo(g, wave.hand);
  let golden = g.L.n === 1 && i === 0;                       // never in the very first wave; and one is enough
  g.wave = i;
  wave.foes.forEach((f, k) => {
    const lucky = g.luck() < G.chance && !golden && !f.plain;
    if (lucky) golden = true;
    spawnOne(g, f, k, ahead, lucky);
  });
}
// THE FIRST LESSON (lesson.js): the street is empty, what stands in it never moves and never strikes, and no wave
// begins until it is over. The level's own first wave then stands ahead of wherever he is
export function beginLesson(g) { g.enemies = []; g.lesson = { lo: -Infinity, hi: Infinity }; }
export function lessonFoe(g, f, ahead) {
  const e = spawnOne(g, { ...f, at: ahead, plain: true }, g.nextId);
  g.stats.total++;
  g.lesson.hi = Math.min(g.lesson.hi, e.x - g.cfg.wizard.body * 2.2);      // he neither walks through it nor leaves it behind
  g.lesson.lo = Math.max(g.lesson.lo, e.x - rangeOf(g) * 0.94);
  return e;
}
export function endLesson(g) {
  if (!g.lesson) return;
  g.lesson = null;
  g.enemies = []; g.attack = null; g.queue.length = 0;
  spawnWave(g, 0);
  g.waveX = g.wizard.x;
  go(g, "intro");
}
// a difficulty as the rules use it: its damage is what every enemy blow is multiplied by, so the enemies' own factor
// (config hits: Lionel, 2026-12-05, every hit 20% harder) goes in here, once, for Normal and Hard alike
export function diffOf(cfg, key) {
  const D = cfg.difficulty?.[key] || { label: "Normal", attackRate: 1, damage: 1, moveSpeed: 1, hp: 1 };
  return { ...D, damage: D.damage * (cfg.hits ?? 1) };
}
export function setDifficulty(g, key) {
  const nextKey = g.cfg.difficulty?.[key] ? key : "normal";
  const next = g.cfg.difficulty?.[nextKey] && diffOf(g.cfg, nextKey);
  if (!next || nextKey === g.difficulty) return;
  const ratio = next.damage / (g.diff?.damage || 1);
  g.difficulty = nextKey;
  g.diff = next;
  for (const e of g.enemies) e.hit = Math.round(e.hit * ratio * 10) / 10;
  for (const s of g.spells) s.hit = Math.round(s.hit * ratio * 10) / 10;
}

// from level 51 on, every creature has more health again (config grow.deep: no card has a last level, so a deck goes
// on growing past 50); a boss stop is as strong as its strength (16), so it is as it was
export const deepOf = (cfg, L) => { const D = cfg.grow.deep; return D && (L.strength ?? L.n) >= D.from ? 1 + D.hp : 1; };
export function spawnOne(g, f, k = 0, ahead = 0, lucky = false) {
    const G = g.cfg.golden, D = g.diff || { hp: 1, damage: 1 };
    let K = g.cfg.enemies[f.kind];
    if (!K) throw new Error(`no enemy called ${f.kind}`);
    // a boss who is this level's own (bosses/numbers.js, levels): its health and its worth at this level
    const own = K.boss && g.cfg.boss[f.kind]?.levels?.[g.L.n];
    if (own) K = { ...K, hp: own.hp ?? K.hp, exp: own.exp ?? K.exp, coins: own.coins ?? K.coins };
    // lanes: spread out, never twice the same in a row
    const z = clamp([0.5, 0.16, 0.82, 0.34, 0.66, 0.08, 0.92][k % 7], g.edge[0], g.edge[1]);
    const hp = (K.boss ? Math.round(K.hp * g.more.deep) : Math.max(1, Math.round(K.hp * g.more.hp * g.more.deep)) * (lucky ? G.hp : 1)) * (D.hp || 1), hit = Math.round(K.hit * g.more.hit * (lucky ? G.hit : 1) * D.damage * 10) / 10;
    let x = g.wizard.x + ahead + f.at, on = null;
    if (f.up) { on = ledgeNear(g, x, f.up); if (on) { x = on.x; while (g.enemies.some((o) => o.up === f.up && Math.abs(o.x - x) < g.cfg.crowd.apart * 0.9) && x < on.l.x1 - g.cfg.ledges.margin) x += g.cfg.crowd.apart * 0.5; } }
    const e = {
      id: g.nextId++, kind: f.kind, K, golden: lucky, hp, maxHp: hp, hit, x, z: on ? g.cfg.ledges.z : z, lane: z, face: -1,
      up: on ? f.up : 0, y: on ? on.l.y : 0, ledge: on ? on.l : null, drop: null,
      slot: g.cfg.street.slots[k % g.cfg.street.slots.length],
      pool: f.notes, phrase: null, mode: "walk", cd: 0, wind: -1, throwCd: 1.2, cast: -1, hurt: 0, vx: 0, born: g.t, hold: 0, order: k,
      safe: false, prey: 0, burnT: 0, burn: 0, burnAcc: 0, slowT: 0, slow: 0, marks: 0, markT: 0, adds: !!f.adds, t: 0, boss: null, again: 0, heap: 0, blink: K.blink ? K.blink.every * (0.6 + 0.4 * ((k * 0.37) % 1)) : 0, hopCd: 0.3 + (k % 4) * 0.22, hopN: k,
    };
    if (K.fly) e.y = K.fly.height;
    if (K.float && !on) e.y = K.float.height;
    g.enemies.push(e);
    return e;
}

/* --------------------------------------------------------- who is where -- */
export const rangeOf = (g) => (g.P ? g.P.range : g.cfg.wizard.range) * g.cfg.screen.width;
export const widthOf = (g) => g.view || g.cfg.screen.width;
export const setView = (g, w) => { if (g.view === w) return; g.cam += (g.view - w) * g.cfg.screen.wizardAt; g.view = w; };
export const bossFighting = (e) => !!(e && e.K && e.K.boss && e.boss && e.boss.state === "fight" && !(e.boss.gone >= 0));
export const onScreen = (g, e) => e.x >= g.cam + g.cfg.screen.cardMargin && e.x <= g.cam + widthOf(g) - g.cfg.screen.cardMargin;
export const inRange = (g, e, more = 0) => dist(g, e) <= rangeOf(g) + more;
export const dist = (g, e) => Math.abs(e.x - g.wizard.x);
// Consistent per-note fireball damage: keeps full-HP creatures alive through the final note at 1x power,
// while wounded enemies die naturally in 1-2 notes with no artificial HP floor.
export function noteDamageFor(g, e, P) {
  const base = g.cfg.fireball.damage;
  const N = Math.max(1, P?.notes?.length || 1);
  if (!e || e.K.boss) return g.P.damage;
  if (g.L.whole) return Math.max(0.25, Math.ceil((e.maxHp / N) * 100) / 100);     // Für Elise's long phrases: the last note finishes it, whoever plays
  const raw = Math.min(g.P.damage, (e.maxHp / (N * base)) * g.P.damage);
  return Math.max(0.25, Math.ceil(raw * 100) / 100);
}
// what is already on its way to an enemy: fireballs in the air and phrases waiting to be fired
export function pendingOn(g, e) {
  let sum = 0;
  for (const b of g.bolts) if (b.target === e.id && b.by !== "balm") sum += b.dmg;
  for (const q of g.queue) if (q.target === e.id) sum += q.left * (q.dmg ?? g.P.damage) + (q.finish || 0);
  return sum;
}
// the last note of a phrase that a creature carried all the way: if less than one fireball of it
// would be left standing, that note finishes it, so a sliver never needs the phrase played again
function finisher(g, e, P, dmg, hits) {
  if (!e || e.K.boss || hits < P.notes.length) return 0;
  const left = e.hp - (e.owed || 0) - (e.faith || 0) - pendingOn(g, e) - dmg;
  return left > 0 && left <= g.P.damage ? Math.ceil(left * 100) / 100 : 0;
}
export const spoken = (g, e) => pendingOn(g, e) + (e.faith || 0) >= e.hp;      // its end is already in the air (or, the priest's, its turning)
export const alive = (e) => e.hp > 0;
// down in the street, where a sword can reach it
export const inStreet = (e) => !e.up && !e.drop && !(e.K.fly && e.K.fly.high) && !e.safe;
export const carriers = (g, id) => g.enemies.filter((e) => alive(e) && e.phrase === id && onScreen(g, e));
function nearest(g, id, more = 0) {
  let best = null, at = Infinity;
  for (const e of carriers(g, id)) {
    if (spoken(g, e) || !inRange(g, e, more)) continue;
    const d = Math.hypot(dist(g, e), e.y);                   // one up on a ledge is farther than one below it
    if (d < at - 1e-9) { at = d; best = e; }
  }
  return best;
}
// the phrases that can be begun now, by their first note: those over somebody in range
export function openPhrases(g) {
  const map = new Map();
  for (const e of g.enemies) {
    if (!alive(e) || !e.phrase || !onScreen(g, e) || spoken(g, e) || !inRange(g, e)) continue;
    for (const n of firsts(g.phrases[e.phrase])) if (!map.has(n)) map.set(n, e.phrase);
  }
  for (const a of g.allies) if (a.hp > 0 && a.phrase) for (const n of firsts(g.phrases[a.phrase])) if (!map.has(n)) map.set(n, a.phrase);
  for (const id of ghostsOpen(g)) for (const n of firsts(g.phrases[id])) if (!map.has(n)) map.set(n, id);
  return map;
}

/* ------------------------------------------------- the spawner's promise -- */
// rule 3: two different phrases on the screen never begin on the same note. A
// phrase is given when an enemy comes into view, against everything that lives
// with one, so nothing walking in or out can break it.
// Green notes and bells keep the same promise, and make room for an enemy's.
const sameNotes = (a, b) => !!(a && b && a.notes.length === b.notes.length && a.notes.every((n, i) => n === b.notes[i]));
const meet = (p, q) => !!(p && q && firsts(p).some((n) => firsts(q).includes(n)));
// green notes (a passage now) and an enemy's music would rather not meet at all: halfway through the passage a note
// the enemy's begins with is the passage's (the next note of what is being played is always its own)
const crosses = (green, q) => !!(green && q && green.notes.some((n) => firsts(q).includes(n)));
export function fitsWith(g, id, o = {}) {
  const p = g.phrases[id];
  if (!p) return false;
  for (const e of g.enemies) {
    if (!alive(e) || !e.phrase || e.phrase === id || e === o.but) continue;
    const q = g.phrases[e.phrase];
    if (meet(p, q) && !sameNotes(p, q)) return false;
  }
  if (!o.enemiesOnly) {
    if (g.attack && g.attack.ghost && meet(p, g.phrases[g.attack.phrase])) return false;
    for (const s of g.spells) if (s.note != null && !s.met && p.notes.includes(s.note)) return false;
    const busy = g.attack && isFriend(g.attack.phrase) ? g.attack.phrase : null;
    for (const a of g.allies) if (a.hp > 0 && a.phrase && (o.all || a.phrase === busy) && crosses(g.phrases[a.phrase], p)) return false;
  }
  return true;
}
// a note for an ally who is hurt, or for a bell: one that nothing on the screen begins
// with, and that is in no music which is just being played
// (green notes are a passage: what has to be free is the note it begins with. Its later notes may be any: halfway
// through it they are its own, and before it is begun they begin nothing, note() and openPhrases)
export function gainNotes(g, head, who) {
  if (head === "heal:") return greenFor(g, who);
  const used = new Set(), mine = head === "heal:" || head === "call:";
  for (const e of g.enemies) if (alive(e) && e.phrase) { const p = g.phrases[e.phrase]; for (const n of mine && !e.K.boss ? firsts(p) : p.notes) used.add(n); }
  for (const s of g.spells) if (s.note != null) used.add(s.note);
  if (g.attack) for (const n of g.phrases[g.attack.phrase].notes) used.add(n);
  for (const a of g.allies) if (a !== who && a.hp > 0 && a.phrase) for (const n of g.phrases[a.phrase].notes) used.add(n);
  // and, best, one that nobody who is still to come begins with
  const later = new Set(g.enemies.filter((e) => alive(e) && !e.phrase).flatMap((e) => e.pool.flatMap((id) => (g.phrases[id] ? firsts(g.phrases[id]) : []))));      // (a pool may name the other hand's too: the Music Box's)
  const list = Object.keys(g.phrases).filter((id) => id.startsWith(head) && !g.phrases[id].notes.some((n) => used.has(n)));
  const best = list.filter((id) => !g.phrases[id].notes.some((n) => later.has(n)));
  if (mine) return (best.length ? best : list)[0] || null;
  return list.length ? list.slice(0, 5)[Math.floor(g.rng() * Math.min(5, list.length))] : null;
}
// a green passage for a soldier: its first note begins nothing else (an enemy's music, a bell, another card), is in no
// boss's music and in none being played; rather one nobody still to come begins with. They come in turn, not always the same
function greenFor(g, who) {
  const taken = new Set();
  for (const e of g.enemies) if (alive(e) && e.phrase) { const p = g.phrases[e.phrase]; for (const n of e.K.boss ? p.notes : firsts(p)) taken.add(n); }
  for (const s of g.spells) if (s.note != null) taken.add(s.note);
  if (g.attack) for (const n of g.phrases[g.attack.phrase].notes) taken.add(n);
  for (const a of g.allies) if (a !== who && a.hp > 0 && a.phrase) for (const n of firsts(g.phrases[a.phrase])) taken.add(n);
  const later = new Set(g.enemies.filter((e) => alive(e) && !e.phrase).flatMap((e) => e.pool.flatMap((id) => (g.phrases[id] ? firsts(g.phrases[id]) : []))));
  const all = Object.keys(g.phrases).filter((id) => id.startsWith("heal:")), list = all.filter((id) => !firsts(g.phrases[id]).some((n) => taken.has(n)));
  const best = list.filter((id) => !firsts(g.phrases[id]).some((n) => later.has(n))), from = best.length ? best : list, turn = g.greenTurn || 0;
  if (!from.length) return null;
  const after = (id) => (all.indexOf(id) - turn + all.length) % all.length, id = from.reduce((a, b) => (after(b) < after(a) ? b : a));
  g.greenTurn = all.indexOf(id) + 1;
  return id;
}
export function givePhrase(g, e) {
  const pool = e.pool.filter((id) => g.phrases[id]);
  let own = pool.filter((id) => fitsWith(g, id, { but: e }) && id !== e.last);
  if (!own.length && e.last) own = pool.filter((id) => fitsWith(g, id, { but: e }));
  own = spared(g, own);                                      // rather not the note a ghost waits for
  let id = own.length ? own[Math.floor(g.rng() * own.length)] : null;
  // nothing of its own fits just now: it carries what is there already on the note
  // it would have begun on, so it never takes a note another one is waiting for
  if (!id && pool.length) id = g.enemies.find((o) => alive(o) && o.phrase && meet(g.phrases[o.phrase], g.phrases[pool[0]]))?.phrase || null;
  if (!id) {
    // nobody is there to share with: anything from this level that fits, the
    // shortest difference first, and in the end what somebody else is carrying
    const want = pool.length ? g.phrases[pool[0]].notes.length : 1;
    const level = [...new Set(g.L.waves.flatMap((w) => w.foes.flatMap((f) => f.notes)))].filter((k) => g.phrases[k] && fitsWith(g, k, { but: e }));
    level.sort((a, b) => Math.abs(g.phrases[a].notes.length - want) - Math.abs(g.phrases[b].notes.length - want));
    id = level[0] || g.own.find((k) => fitsWith(g, k, { but: e })) || null;
    if (!id) id = g.enemies.find((o) => alive(o) && o.phrase)?.phrase || g.own[0];
  }
  // the same notes written as two phrases are one phrase on the screen
  const twin = g.enemies.find((o) => alive(o) && o.phrase && o.phrase !== id && sameNotes(g.phrases[o.phrase], g.phrases[id]));
  e.phrase = twin ? twin.phrase : id;
  e.last = e.phrase;
  // green notes make room
  const busy = g.attack && isFriend(g.attack.phrase) ? g.attack.phrase : null;
  for (const a of g.allies) if (a.phrase && a.phrase !== busy && meet(g.phrases[a.phrase], g.phrases[e.phrase])) a.phrase = null;
  say(g, "card", { enemy: e.id, phrase: e.phrase });
}

/* --------------------------------------------------------------- the keys -- */
// four keys move him; on their side of the notes nothing sounds and nothing counts
const DIRS = ["left", "right", "up", "down"], KEYS = ["grenade", "menu", "health", "mana"];
export function zoneOf(g, midi) {
  for (const d of DIRS) if (g.H.move[d] === midi) return d;
  for (const k of KEYS) if (g.H[k] === midi) return k;
  return midi < g.H.low || midi > g.H.high ? "silent" : "note";
}
const isDir = (z) => DIRS.includes(z);
export function keyDown(g, midi) {
  const z = zoneOf(g, midi);
  if (z === "silent" || z === "menu") return z;
  if (z === "grenade") return holdGrenade(g) ? "grenade" : "silent";
  if (z === "health" || z === "mana") return drink(g, z) ? z : "silent";
  if (z !== "note") return move(g, z, true, "key");
  return note(g, midi);
}
export function keyUp(g, midi) {
  const z = zoneOf(g, midi);
  if (isDir(z)) move(g, z, false, "key");
  if (z === "grenade") throwGrenade(g);
}
export function move(g, dir, down, by = "arrow") {
  const set = g.walk[dir];
  if (!set) return "silent";
  if (down) { set.add(by); if (dir === "left" || dir === "right") g.walk.lastX = dir === "left" ? -1 : 1; else g.walk.lastZ = dir === "up" ? -1 : 1; } else set.delete(by);
  return "walk";
}
export function letGo(g) { for (const d of DIRS) g.walk[d].clear(); g.hold = -1; }
function manual(g) {
  const W = g.walk, l = W.left.size > 0, r = W.right.size > 0, u = W.up.size > 0, d = W.down.size > 0;
  return { x: l && r ? W.lastX : l ? -1 : r ? 1 : 0, z: u && d ? W.lastZ : u ? -1 : d ? 1 : 0, any: l || r || u || d };
}

function note(g, midi) {
  if (g.phase === "won" || g.phase === "lost") { say(g, "free", { midi }); return "free"; }
  g.noteT = g.t;
  const open = openPhrases(g), here = open.get(midi), green = isFriend(here) || !!(g.attack && g.attack.heal);
  if ((g.phase === "intro" || g.phase === "between") && here && !green && !isGhost(here) && !g.lesson) startFight(g);       // the first right note opens the fight
  if (g.phase !== "fight" && !g.lesson && !(green && /intro|between/.test(g.phase))) return empty(g, midi);
  const A = g.attack;
  if (A) {
    const P = g.phrases[A.phrase];
    const hasCarrier = A.heal || A.ghost || carriers(g, A.phrase).some((e) => !spoken(g, e) && inRange(g, e, g.cfg.slack));
    if (!hasCarrier && open.get(midi) && open.get(midi) !== A.phrase) {
      g.attack = null;
      return begin(g, open.get(midi), midi);
    }
    if (A.heal || A.ghost || A.orphan || reach(g, A)) {
      if (wants(P, A).some((i) => P.notes[i] === midi)) return rightNote(g, A, midi);
    } else { g.attack = null; say(g, "lost-attack", { phrase: A.phrase, at: A.i, gone: true }); return note(g, midi); }      // it walked out of reach: no harm done
    const bell = bellFor(g, midi);                           // a bell is met without losing the place in the music
    if (bell) { counter(g, bell); return "right"; }
    if (A.got.some((i) => P.notes[i] === midi)) { stray(g, midi, true); return "spare"; }       // a note of the chord, struck twice: no harm, but it fires
    const other = open.get(midi);
    if (other && !A.heal && !A.ghost && isFriend(other) && g.phrases[other].notes.length === 1) {       // nor is it lost to a convert's card (one note; green notes are a passage now, and begin one as any music does)
      g.stats.right++; g.stats.phrases++;
      say(g, "right", { midi, phrase: other, at: 0, of: 1, last: true, heal: true, call: isCall(other) });
      if (isCall(other)) callAlly(g, other); else healAlly(g, other);
      return "right";
    }
    if (other && other !== A.phrase) {                       // rule 4: it begins another phrase
      const was = A.i;
      lose(g, A);
      say(g, "switch", { from: A.phrase, to: other, at: was, midi });
      return begin(g, other, midi);
    }
    if (A.orphan) {                                          // nobody carries it any more: no harm done
      g.attack = null;
      if (firsts(P).includes(midi) && nearest(g, A.phrase)) return begin(g, A.phrase, midi);
      return stray(g, midi, true);
    }
    g.stats.wrong++;
    g.dirty.add(A.phrase);
    A.idle = 0;
    const at = wants(P, A)[0] ?? A.i;
    say(g, "wrong", { midi, want: P.notes[at], phrase: A.phrase, at, stayed: true });
    return "wrong";
  }
  const bell = bellFor(g, midi);
  if (bell) { counter(g, bell); return "right"; }
  if (here) return begin(g, here, midi);
  // over nobody's head. With nobody in range it flies the way he faces; with somebody in
  // range, anywhere, and that is a wrong note, unless it was theirs a moment ago
  if (!g.enemies.some((e) => alive(e) && inRange(g, e) && onScreen(g, e))) return empty(g, midi);
  if (g.enemies.some((e) => alive(e) && e.phrase && onScreen(g, e) && inRange(g, e) && spoken(g, e) && firsts(g.phrases[e.phrase]).includes(midi))) return stray(g, midi, true);
  let any = false;
  for (const id of open.values()) if (!isFriend(id) && !isGhost(id)) any = true;
  if (!any) return stray(g, midi, true);
  g.stats.wrong++;
  let near = null;
  for (const n of open.keys()) if ((n - midi) % 12 === 0) near = n;      // the right letter, another octave
  say(g, "wrong", { midi, want: null, phrase: null, at: 0, octave: near });
  stray(g, midi, true);
  return "wrong";
}
// is anybody who carries this music still within reach? what has begun may be finished a little beyond the range
const reach = (g, A) => carriers(g, A.phrase).some((e) => inRange(g, e, g.cfg.slack));
// a fireball at nobody: where it comes down
function shot(g, x, z) {
  const w = g.wizard, C = g.cfg.fireball;
  if (!pay(g, C.mana)) return null;
  g.stats.fired++;
  const far = Math.abs(x - w.x), b = { id: g.nextId++, target: 0, phrase: null, x0: w.x, z0: w.z, x1: x, z1: z, t: 0, dur: (C.flightBase + far * C.flightPerUnit) / g.P.attack, left: 0, by: "stray", dmg: g.P.damage, spell: g.P.spell, fire: g.P.fires.length ? g.P.fires[g.shots++ % g.P.fires.length] : null };
  g.bolts.push(b);
  return b;
}
const some = (g, r) => { const S = g.cfg.stray; return rangeOf(g) * (S.from + (S.to - S.from) * r); };
// nobody in range: the way he faces, some way off
function empty(g, midi) {
  const w = g.wizard, b = shot(g, w.x + w.face * some(g, g.rng()), clamp(w.z + (g.rng() - 0.5) * 0.12, g.edge[0], g.edge[1]));
  g.stats.empties++;
  say(g, "empty", { midi, bolt: b ? b.id : 0 });
  return "empty";
}
// somebody in range, but not with this note: anywhere
function stray(g, midi, quiet) {
  const w = g.wizard, side = g.rng() < 0.5 ? -1 : 1, x = w.x + side * some(g, g.rng()), z = g.edge[0] + (g.edge[1] - g.edge[0]) * g.rng(), b = shot(g, x, z);
  g.stats.strays++;
  w.aim = 0.4; w.aimAt = side;
  say(g, "stray", { midi, bolt: b ? b.id : 0, quiet: !!quiet });
  return "stray";
}
function begin(g, id, midi, count = true) {
  const heal = isFriend(id), ghost = isGhost(id), e = heal ? patients(g, id)[0] : ghost ? null : nearest(g, id);
  g.attack = { phrase: id, i: 0, chord: 0, got: [], sent: 0, hits: {}, target: e ? e.id : 0, idle: 0, orphan: !e && !ghost, heal, call: isCall(id), ghost };
  say(g, "begin", { phrase: id, enemy: heal || !e ? 0 : e.id, ally: heal && e ? e.id : 0 });
  return rightNote(g, g.attack, midi, count);
}
function rightNote(g, A, midi, count = true) {
  const P = g.phrases[A.phrase], at = wants(P, A).find((i) => P.notes[i] === midi);
  if (count) g.stats.right++;
  A.i++;
  A.got.push(at);
  if (A.got.length >= P.chords[A.chord].length) { A.chord++; A.got = []; quicken(g); }
  A.idle = 0;
  const last = A.i >= P.notes.length;
  say(g, "right", { midi, phrase: A.phrase, at, of: P.notes.length, last, heal: !!A.heal, ghost: !!A.ghost });
  if (g.fire === "each" && !A.heal && !A.ghost) {                                   // rule 2: every right note sends its fireball at once
    const e = targetOf(g, A);
    let dmg = e ? noteDamageFor(g, e, P) : g.P.damage;
    if (e && last) dmg += finisher(g, e, P, dmg, (A.hits[e.id] || 0) + 1);
    const b = e ? launch(g, e, A.phrase, 0, dmg) : null;
    if (b) A.hits[e.id] = (A.hits[e.id] || 0) + 1;
    if (!e) empty(g, midi);                                          // whoever carried it is gone: it flies all the same
    A.sent++;
  }
  if (last) complete(g, A, P);
  return "right";
}
// in "each" the fireballs of one phrase stay on the enemy it began with, while it stands
function targetOf(g, A) {
  const e = g.enemies.find((o) => o.id === A.target && alive(o));
  if (e && !spoken(g, e)) return e;
  const n = nearest(g, A.phrase, g.cfg.slack);
  if (n) { A.target = n.id; return n; }
  return e || null;
}
function complete(g, A, P) {
  g.stats.phrases++;
  const clean = !g.dirty.has(A.phrase);
  g.dirty.delete(A.phrase);
  g.attack = null;
  if (A.ghost) {
    if (clean) g.stats.clean++;
    say(g, "complete", { phrase: A.phrase, clean, target: 0, n: P.notes.length, ghost: true });
    return callGhost(g, whoOf(A.phrase));
  }
  if (A.heal) {
    if (A.call) callAlly(g, A.phrase); else healAlly(g, A.phrase);
    if (clean) { g.stats.clean++; g.wizard.mana = Math.min(g.wizard.maxMana, g.wizard.mana + g.cfg.mana.clean); }
    say(g, "complete", { phrase: A.phrase, clean, target: A.target, n: P.notes.length, heal: true });
    return;
  }
  const left = P.notes.length - A.sent;                      // the lights gathered on the staff
  let target = null;
  if (left > 0) {
    const first = find(g, A.target);
    target = nearest(g, A.phrase, g.cfg.slack) || (first && !spoken(g, first) ? first : null);
    const dmg = target ? noteDamageFor(g, target, P) : g.P.damage;
    const finish = target ? finisher(g, target, P, left * dmg, left) : 0;
    if (target) g.queue.push({ id: g.nextId++, target: target.id, phrase: A.phrase, left, dmg, finish }); else say(g, "fizzle", { n: left });
  }
  if (clean) {
    g.stats.clean++;
    g.wizard.mana = Math.min(g.wizard.maxMana, g.wizard.mana + g.cfg.mana.clean);
  }
  say(g, "complete", { phrase: A.phrase, clean, target: target ? target.id : A.target, n: P.notes.length });
  // a boss's music is another one after every hit
  const B = find(g, target ? target.id : A.target);
  if (B && B.boss && B.boss.state === "fight" && B.phrase === A.phrase) givePhrase(g, B);
}
function lose(g, A) { g.attack = null; say(g, "lost-attack", { phrase: A.phrase, at: A.i }); }
// how quickly he reads: seconds for a right note (or chord) while somebody is in reach
function quicken(g) {
  const Q = g.cfg.pace;
  if (g.phase !== "fight") { g.paceT = 0; return; }
  const t = Math.min(5, Math.round(g.paceT * 10) / 10);      // to a tenth: a frame more or less is no difference
  g.paceT = 0;
  g.paceN++;
  g.pace = g.paceN === 1 ? Q.slow : g.pace + (t - g.pace) * Q.learn;
}
// what that is worth, 0 to 1
export const briskness = (g) => (g.paceN < g.cfg.pace.after ? 0 : clamp((g.cfg.pace.slow - g.pace) / (g.cfg.pace.slow - g.cfg.pace.quick), 0, 1) * (g.L.rush ?? 1));
/* -------------------------------------------------------------- time passes -- */
export function step(g, dt) {
  if (!(dt > 0)) return;
  g.acc += Math.min(dt, 0.25);
  const h = g.cfg.tick;
  while (g.acc >= h - 1e-12) { g.acc -= h; tick(g, h); if (g.phase === "won" || g.phase === "lost") { g.acc = 0; break; } }
}

function tick(g, h) {
  const C = g.cfg, w = g.wizard;
  g.t += h;
  g.phaseT += h;
  if (g.phase === "won" || g.phase === "lost") return;
  if (g.phase === "fight") g.stats.time += h;
  g.safe = Math.max(0, g.safe - h);
  g.tauntCd = Math.max(0, (g.tauntCd || 0) - h);
  if (g.hold >= 0) g.hold += h;
  if (g.L.handSwitchAt > 0 && !g.handSwitched && g.L.switchSet && g.stats.killed >= Math.ceil(g.stats.total * g.L.handSwitchAt)) {
    switchHand(g);
  }
  if (g.chest && !g.chest.open && /intro|fight|between/.test(g.phase) && Math.hypot(g.chest.x - w.x, (g.chest.z - w.z) * C.street.depth) <= 82) {
    g.chest.open = true;
    letGo(g);
    say(g, "chest", { x: g.chest.x, z: g.chest.z });
  }
  w.mana = Math.min(w.maxMana, w.mana + (C.mana.trickle + g.P.trickle) * h);
  if (g.attack) {
    g.attack.idle += h;
    g.attack.orphan = g.attack.ghost ? false : g.attack.heal ? !patients(g, g.attack.phrase).length : !carriers(g, g.attack.phrase).some((e) => !spoken(g, e));   // everybody who carried it is gone, or as good as
    if ((g.attack.orphan && g.attack.idle > 2) || (g.attack.ghost && g.attack.idle > 5)) g.attack = null;
    else if (!g.attack.heal && !g.attack.ghost && !g.attack.orphan) { g.attack.away = reach(g, g.attack) ? 0 : (g.attack.away || 0) + h; if (g.attack.away > 0.8) { const A = g.attack; g.attack = null; say(g, "lost-attack", { phrase: A.phrase, at: A.i, gone: true }); } }
  }
  moveWizard(g, h);
  moveCamera(g, h);
  if (g.weather === "dark") lamps(g);
  if (g.phase === "fight" && (g.attack || g.enemies.some((e) => alive(e) && e.phrase && onScreen(g, e) && inRange(g, e)))) g.paceT += h;
  g.haste = g.cfg.pace.haste * Math.round(briskness(g) * 10) / 10;
  if (g.phase === "fight") { for (const e of g.enemies) { fires(g, e, h); moveEnemy(g, e, h * (e.slowT > 0 ? 1 - e.slow : 1)); } spread(g); }
  moveAllies(g, h);
  flySpells(g, h * (g.rubato ?? 1));      // (Chopin's nocturne slows the shots in the air too)
  moveCoins(g, h);
  moveDrops(g, h);
  for (const e of g.enemies) if (e.phrase && !g.phrases[e.phrase]) { e.phrase = null; e.last = null; }      // the other hand's music, after the Music Box turned hands: a new one
  if (g.phase !== "outro" && g.phase !== "gather") for (const e of g.enemies) if (alive(e) && !e.phrase && !e.K.boss && !e.safe && onScreen(g, e) && (!e.up || hisTurn(g, e))) givePhrase(g, e);
  greenNotes(g, h);
  callNotes(g, h);
  followers(g, h);
  haunt(g, h);
  friends(g, h);
  landings(g, h);
  if (g.phase === "fight") {
    swing(g, h);
    shoot(g, h);
  } else if (g.lesson) shoot(g, h);
  fly(g, h);
  settle(g);
  phases(g);
}

function moveWizard(g, h) {
  const C = g.cfg, w = g.wizard, W = C.wizard, S = C.street;
  const m = manual(g), dir = m.x, v = w.speed * (m.x && m.z ? Math.SQRT1_2 : 1);      // he moves with the keys, and no other way
  let nx = w.x + dir * v * h;
  if (dir && g.phase === "fight") for (const e of g.enemies) {   // he does not walk through them, but round them he may
    if (!alive(e) || e.up || e.drop || e.K.fly || Math.abs(e.z - w.z) > S.body || Math.sign(e.x - w.x) !== dir) continue;
    const stop = e.x - dir * (W.body + (e.K.body || 0) * 0.5);
    nx = dir > 0 ? Math.min(nx, Math.max(w.x, stop)) : Math.max(nx, Math.min(w.x, stop));
  }
  if (g.lesson) nx = dir > 0 ? Math.min(nx, Math.max(w.x, g.lesson.hi)) : dir < 0 ? Math.max(nx, Math.min(w.x, g.lesson.lo)) : nx;
  const nz = clamp(w.z + m.z * w.depthSpeed * (m.x && m.z ? Math.SQRT1_2 : 1) * h, g.edge[0], g.edge[1]);
  w.vx = (nx - w.x) / h;
  w.vz = (nz - w.z) / h;
  w.x = nx;
  w.z = nz;
  w.aim = Math.max(0, w.aim - h);
  if (dir) w.face = dir;                                         // he faces the way he last walked
  if (w.aim <= 0) w.aimAt = 0;
}
function moveCamera(g, h) {
  const S = g.cfg.screen, want = g.wizard.x - widthOf(g) * S.wizardAt;
  g.cam += (want - g.cam) * (1 - Math.exp(-S.follow * h));
  if (Math.abs(want - g.cam) < 0.01) g.cam = want;
}
// a power cut: the lamps he walks past are lit, and stay lit
export function lampsNear(cfg, place, a, b) { const P = cfg.ledges.period, out = []; for (let k = Math.floor(a / P) - 1; k * P <= b; k++) for (const x of cfg.lamps[place] || []) { const X = x + k * P; if (X >= a && X <= b) out.push(X); } return out; }
function lamps(g) {
  const D = g.cfg.weather.dark, w = g.wizard;
  for (const x of lampsNear(g.cfg, g.place, w.x - D.near, w.x + D.near)) if (!g.lit.has(x)) { g.lit.add(x); w.mana = Math.min(w.maxMana, w.mana + D.mana); say(g, "lamp", { x, n: g.lit.size }); }
}
const paceOf = (g) => (g.L.pace || 1) * (1 + g.haste);
export const find = (g, id) => g.enemies.find((e) => e.id === id && alive(e)) || null;

// rule 10 of manners: only so many carry notes at once. The next ones wait on their
// ledge, or at the edge of the screen.
function hisTurn(g, e) {
  if (e.phrase) return true;
  let n = 0;
  for (const o of g.enemies) if (o !== e && alive(o) && (o.phrase || (!o.up && o.x <= g.cam + widthOf(g)))) n++;
  return n < g.cfg.crowd.onScreen;
}
// coming down, by steps, ladder, plank or a hop
function comeDown(g, e, way, dir, run) {
  const L = g.cfg.ledges, W = L.ways[way];
  const x1 = e.x + dir * (run ?? W.run);
  const below = e.up === 2 && way !== "glide" ? ledgeAt(g, x1, 1) : null;
  e.drop = { way, t: 0, time: W.time * (way === "hop" || way === "glide" ? 1 : Math.max(0.6, 40 / e.K.speed)) * (e.up === 2 && !below && way !== "hop" && way !== "glide" ? 1.6 : 1), x0: e.x, y0: e.y, x1, y1: below ? below.y : e.K.float ? e.K.float.height : 0, to: below ? 1 : 0, below };
  e.face = dir;
  say(g, "down", { enemy: e.id, way });
}
function maybeTaunt(g, e) {
  const T = g.cfg.taunts;
  if (!T || !T.lines?.length || e.taunted || e.K.boss || g.tauntCd > 0 || !onScreen(g, e)) return;
  if (g.luck() >= T.chance) return;
  e.taunted = true;
  g.tauntCd = T.cooldown;
  const text = T.lines[Math.floor(g.rng() * T.lines.length)];
  say(g, "taunt", { enemy: e.id, kind: e.kind, text, x: e.x, z: e.z, y: e.y });
}

function upThere(g, e, h) {
  const L = g.cfg.ledges, w = g.wizard, K = e.K, d = e.x - w.x, side = d >= 0 ? 1 : -1, gap = Math.abs(d), mv = g.diff ? g.diff.moveSpeed : 1;
  if (e.drop) {
    const D = e.drop;
    D.t += h * mv;
    const k = Math.min(1, D.t / D.time);
    e.x = D.x0 + (D.x1 - D.x0) * k;
    e.y = D.y0 + (D.y1 - D.y0) * (D.way === "hop" ? k * k : k) + (D.way === "hop" ? Math.sin(k * Math.PI) * 26 : 0);
    e.vx = ((D.x1 - D.x0) / D.time) * mv;
    if (D.way === "hop") e.vx *= 0.2;
    e.mode = "down";
    if (k >= 1) { e.up = D.to; e.y = D.y1; e.ledge = D.below; e.drop = null; e.mode = "walk"; e.cd = Math.max(e.cd, 0.35); }
    return;
  }
  e.face = -side;
  if (!hisTurn(g, e)) { e.mode = "wait"; e.vx = 0; e.hold += h; return; }
  e.mode = "walk";
  e.wind = -1;
  if (K.float && gap <= K.float.glide) { comeDown(g, e, "glide", -side, Math.min(L.ways.glide.run, Math.max(0, gap - K.reach))); return; }
  if (gap <= L.dropAt) { comeDown(g, e, "hop", -side, Math.min(L.ways.hop.run, Math.max(0, gap - K.reach))); return; }
  const v = K.speed * paceOf(g) * L.pace * mv, dir = -side, nx = e.x + dir * v * h;
  e.vx = dir * v;
  if (dir < 0 && nx <= e.ledge.x0 + 4) return comeDown(g, e, K.float ? "glide" : e.ledge.down, -1);
  if (dir > 0 && nx >= e.ledge.x1 - 4) return comeDown(g, e, K.float ? "glide" : "hop", 1);
  e.x = nx;
}
// whom it is after: the wizard, or whichever of his allies is nearer
export function preyOf(g, e) {
  let best = g.wizard, at = Math.abs(g.wizard.x - e.x) - (e.prey ? 0 : 30);
  for (const a of g.allies) if (a.hp > 0 && (e.prey === a.id || g.enemies.reduce((n, o) => n + (o !== e && o.hp > 0 && o.prey === a.id ? 1 : 0), 0) < g.cfg.allies.gang)) { const d = Math.abs(a.x - e.x) + Math.abs(a.z - e.z) * 90 - (e.prey === a.id ? 30 : 0); if (d < at) { at = d; best = a; } }
  e.prey = best.ally ? best.id : 0;
  return best;
}
// burning, slowed, marked: what the colours of fire do
function fires(g, e, h) {
  if (!alive(e)) return;
  e.slowT = Math.max(0, e.slowT - h);
  if (e.markT > 0 && (e.markT -= h) <= 0) e.marks = 0;
  if (e.burnT > 0) {
    e.burnT -= h;
    e.burnAcc += h;
    if (e.burnAcc >= 1) { e.burnAcc -= 1; if (!e.safe) { if (g.P.priest && !e.K.boss) bless(g, e, e.burn); else harm(g, e, e.burn, "burn"); } }      // (the priest's red goes on turning)
  }
}
// a blow lands on the wizard or on an ally
export function hurtPrey(g, e, T, n) {
  if (T.ally) hurtAlly(g, T, n, { enemy: e.id, kind: e.kind }); else hurtWizard(g, n, { enemy: e.id, kind: e.kind });
}
function moveEnemy(g, e, h) {
  const K = e.K, C = g.cfg;
  e.hurt = Math.max(0, e.hurt - h);
  e.vx = 0;
  if (!alive(e)) return;
  e.t += h;
  if (K.boss) return moveBoss(g, e, h);
  if (e.follower) return wander(g, e, h);                      // the priest's boss fight: one come to be turned
  if (e.heap > 0) {                                          // three snowballs, rolling themselves together
    e.heap -= h;
    e.mode = "heap";
    if (e.heap <= 0) { e.heap = 0; e.safe = false; e.mode = "walk"; e.cd = 0.8; say(g, "again", { enemy: e.id }); }
    return;
  }
  if (K.still && g.t - g.noteT < K.still) { e.mode = "still"; return; }      // not while he plays
  if (e.up || e.drop) return upThere(g, e, h);
  const p = preyOf(g, e), w = K.throw && !(p.ally && Math.abs(p.x - e.x) < K.reach + 40) ? g.wizard : p;
  if (K.fly) return flying(g, e, h, w);
  if (K.charge && charging(g, e, h)) return;
  if (K.blink && blinking(g, e, h, w)) return;
  if (K.float) e.y = K.float.height + Math.sin(e.t * 2.4 + e.id) * K.float.bob;
  const d = e.x - w.x, side = d >= 0 ? 1 : -1, gap = Math.abs(d), S = C.street;
  const mv = g.diff ? g.diff.moveSpeed : 1, ar = g.diff ? g.diff.attackRate : 1;
  e.face = -side;
  // it lines up with his depth: from some way off, each a little to one side
  if (e.z < g.edge[0]) e.z += (g.edge[0] + 0.02 - e.z) * (1 - Math.exp(-C.ledges.settle * mv * h));      // just down from a ledge
  else if (e.cast < 0 && !K.hop && !(e.mode === "scuttle" && gap > 150)) {
    const goal = gap < S.alignFrom && !(K.throw && K.throw.stroke) ? clamp(w.z + (K.throw ? 0 : e.slot), g.edge[0], g.edge[1]) : e.lane;
    e.z += clamp(goal - e.z, -K.depth * mv * h, K.depth * mv * h);
  }
  const deep = Math.abs(e.z - w.z);
  if (K.throw && throwing(g, e, h, gap, deep, side)) return;
  const edge = g.cam + widthOf(g) + C.crowd.waitAt;
  if (e.x > edge - 2 && !e.phrase && !(w.ally && gap < 320)) {       // (a soldier at it is no reason to wait)
    if (!hisTurn(g, e)) { e.hold += h; if (e.x <= edge + 2 + e.order * C.crowd.waitGap) return; }
  }
  if (K.hop && hopping(g, e, h, w, gap, deep, side)) return;
  if (e.mode === "bounce") {
    e.vx = side * K.bounceSpeed * mv;                             // away from him
    e.x += e.vx * h;
    e.bounceLeft -= Math.abs(e.vx) * h;
    if (e.bounceLeft <= 0) { e.mode = "walk"; e.cd = Math.max(e.cd, K.every * K.rest); }
    return;
  }
  if (gap > K.reach + 0.5 && e.wind < 0) {
    const pace = paceOf(g);
    let v = K.speed * pace * mv;
    if (K.scuttle) {                                           // a run, a rest, and never straight on
      const T = K.scuttle, k = (e.t * mv + e.id * 0.37) % (T.go + T.rest), go = k < T.go;
      if (go && e.mode !== "scuttle") { e.sway = (e.sway || 1) * -1; say(g, "scuttle", { enemy: e.id }); }
      e.mode = go ? "scuttle" : "walk";
      v = go ? T.speed * pace * mv : 0;
      if (go && gap > 150) e.z = clamp(e.z + e.sway * T.sway * mv * h / T.go, g.edge[0], g.edge[1]);
    }
    if (K.march) {                                             // left, right, left, right, all together
      const M = K.march, beat = Math.floor((g.t * mv) / M.beat), k = (g.t * mv) / M.beat - beat;
      e.mode = "march";
      v = k < M.step ? (K.speed * pace * mv) / M.step : 0;
      e.beat = beat;
    }
    if (K.rollFrom && gap < K.rollFrom && e.cd <= 0) { if (e.mode !== "roll") say(g, "roll", { enemy: e.id }); e.mode = "roll"; v = K.rollSpeed * pace * mv; } else if (K.rollFrom) e.mode = "walk";
    e.cd = Math.max(0, e.cd - h * ar);
    const go = Math.min(v * h, gap - K.reach);
    e.x -= side * go; e.vx = -side * v;
    return;
  }
  // arm's length: it stops to hit, when it is near in depth as well
  if (e.wind < 0) {
    if (deep > S.hitDepth) { e.cd = Math.max(0, e.cd - h * ar); return; }
    e.cd -= h * ar;
    if (e.cd <= 0) { e.wind = K.windup; say(g, "windup", { enemy: e.id, kind: e.kind }); maybeTaunt(g, e); }
  } else {
    e.wind -= h * ar;
    if (e.wind <= 0) {
      e.wind = -1;
      e.cd = K.every - K.windup;
      if (gap > K.reach + C.crowd.grace || deep > S.hitDepth + 0.04) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "step" }); return; }
      hurtPrey(g, e, w, e.hit);
      if (K.bounce) { e.mode = "bounce"; e.bounceLeft = K.bounce; e.cd = K.every; }
    }
  }
}
// a frog: it jumps, and never along one line for long
function hopping(g, e, h, w, gap, deep, side) {
  const H = e.K.hop, mv = g.diff ? g.diff.moveSpeed : 1, ar = g.diff ? g.diff.attackRate : 1;
  if (e.mode === "hop") {
    e.hopT += h * mv;
    const k = Math.min(1, e.hopT / H.time);
    e.x = e.hx0 + (e.hx1 - e.hx0) * k; e.z = e.hz0 + (e.hz1 - e.hz0) * k; e.y = Math.sin(k * Math.PI) * H.high; e.vx = ((e.hx1 - e.hx0) / H.time) * mv;
    if (k >= 1) { e.y = 0; e.mode = "walk"; e.hopCd = H.rest / paceOf(g); say(g, "land", { enemy: e.id }); }
    return true;
  }
  const near = gap <= e.K.reach + 0.5;
  if (e.wind >= 0 || (near && deep <= g.cfg.street.hitDepth)) return false;      // it is there: it sticks out its tongue
  e.hopCd -= h * mv;
  e.cd = Math.max(0, e.cd - h * ar);
  if (e.hopCd > 0) return true;
  e.hopN++;
  const go = Math.max(0, Math.min(H.far, gap - e.K.reach)), to = gap < 260 ? w.z : e.lane + (e.hopN % 2 ? 1 : -1) * H.side * 0.5;
  e.mode = "hop"; e.hopT = 0; e.hx0 = e.x; e.hz0 = e.z; e.hx1 = e.x - side * go;
  e.hz1 = clamp(e.z + clamp(to - e.z, -H.side, H.side), g.edge[0], g.edge[1]);
  say(g, "hop", { enemy: e.id });
  return true;
}
// an opera ghost: every so often it is not there, and then it is, somewhere else. True while it is gone
function blinking(g, e, h, w) {
  const B = e.K.blink, mv = g.diff ? g.diff.moveSpeed : 1;
  if (e.mode === "gone") {
    e.goneT += h * mv;
    e.y = e.K.float.height;
    if (e.goneT < B.time) return true;
    const side = e.x >= w.x ? 1 : -1, gap = Math.abs(e.x - w.x), up = (e.hopN++ % 2 ? 1 : -1) * B.side;
    e.x -= side * Math.max(0, Math.min(B.far, gap - e.K.reach * 1.5));
    e.z = clamp(e.z + up < g.edge[0] || e.z + up > g.edge[1] ? e.z - up : e.z + up, g.edge[0], g.edge[1]);
    e.lane = e.z;
    e.mode = "walk"; e.blink = B.every;
    say(g, "back", { enemy: e.id });
    return true;
  }
  e.blink -= h * mv;
  if (e.blink <= 0 && e.wind < 0 && e.phrase && Math.abs(e.x - w.x) > e.K.reach * 1.6) { e.mode = "gone"; e.goneT = 0; e.vx = 0; say(g, "gone", { enemy: e.id }); return true; }
  return false;
}
// those that fly: they hover beside him, then come down on the spot where he stood
function flying(g, e, h, w) {
  const F = e.K.fly, K = e.K, side = e.x >= w.x ? 1 : -1, gap = Math.abs(e.x - w.x), mv = g.diff ? g.diff.moveSpeed : 1, ar = g.diff ? g.diff.attackRate : 1;
  e.face = -side;
  const bob = () => F.height + Math.sin(e.t * 3 + e.id) * F.bob;
  if (e.mode === "dive") {
    e.diveT += h * mv;
    const k = Math.min(1, e.diveT / F.dive);
    e.x = e.dx0 + (e.dx1 - e.dx0) * k; e.z = e.dz0 + (e.dz1 - e.dz0) * k; e.y = e.dy0 + (14 - e.dy0) * k * k;
    e.vx = ((e.dx1 - e.dx0) / F.dive) * mv;
    if (k >= 1) {
      const near = [g.wizard, ...g.allies.filter((a) => a.hp > 0)].filter((o) => Math.abs(o.x - e.x) <= F.near && Math.abs(o.z - e.z) <= F.depth).sort((a, b) => Math.abs(a.x - e.x) - Math.abs(b.x - e.x))[0];
      if (near) hurtPrey(g, e, near, e.hit); else { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "step" }); }
      e.mode = "rise"; e.diveT = 0; e.cd = K.every; e.dx1 = e.x + side * K.reach; e.dx0 = e.x;
    }
    return;
  }
  if (e.mode === "rise") {
    e.diveT += h * mv;
    const k = Math.min(1, e.diveT / F.rise);
    e.x = e.dx0 + (e.dx1 - e.dx0) * k; e.y = 14 + (bob() - 14) * k; e.vx = ((e.dx1 - e.dx0) / F.rise) * mv;
    if (k >= 1) e.mode = "walk";
    return;
  }
  e.y = bob();
  const edge = g.cam + widthOf(g) + g.cfg.crowd.waitAt;
  if (e.x > edge - 2 && !e.phrase && !(w.ally && gap < 320) && !hisTurn(g, e)) { e.hold += h; if (e.x <= edge + 2 + e.order * g.cfg.crowd.waitGap) return; }
  if (e.wind >= 0) {
    e.wind -= h * ar;
    if (e.wind <= 0) { e.wind = -1; e.mode = "dive"; e.diveT = 0; e.dx0 = e.x; e.dy0 = e.y; e.dz0 = e.z; e.dx1 = w.x + side * 16; e.dz1 = w.z; say(g, "dive", { enemy: e.id }); }
    return;
  }
  e.cd = Math.max(0, e.cd - h * ar);
  const goal = gap < g.cfg.street.alignFrom ? clamp(w.z + e.slot * 2 + Math.sin(e.t * 1.3 + e.id) * 0.1, g.edge[0], g.edge[1]) : e.lane;
  e.z += clamp(goal - e.z, -K.depth * mv * h, K.depth * mv * h);
  const room = K.reach + (e.order % 3) * 46;                 // each at a distance of its own
  if (gap > room) { const v = K.speed * (g.L.pace || 1) * (1 + g.haste * g.cfg.pace.fly) * mv * (K.fly.high ? 1 : 0.75 + 0.5 * Math.sin(e.t * 2.1 + e.id) ** 2); e.x -= side * Math.min(v * h, gap - room); e.vx = -side * v; return; }
  if (e.cd <= 0 && (e.phrase || g.control === "mouse")) { e.wind = K.windup; say(g, "windup", { enemy: e.id, kind: e.kind }); maybeTaunt(g, e); }
}
// a rocking horse: it rears, its line lights up, and it runs along it, whoever stands there
function charging(g, e, h) {
  const T = e.K.charge, w = g.wizard, gap = Math.abs(e.x - w.x), mv = g.diff ? g.diff.moveSpeed : 1, ar = g.diff ? g.diff.attackRate : 1;
  e.throwCd = Math.max(0, e.throwCd - h * ar);
  if (e.mode === "charge") {
    const was = e.x;
    e.x += e.run * T.speed * mv * h;
    e.vx = e.run * T.speed * mv;
    e.face = e.run;
    for (const o of [w, ...g.allies.filter((a) => a.hp > 0)]) {
      const key = o.ally ? o.id : "w";
      if ((was - o.x) * (e.x - o.x) > 0 || e.ran.has(key)) continue;
      e.ran.add(key);
      if (Math.abs(o.z - e.z) <= T.depth) hurtPrey(g, e, o, Math.round(T.hit * (e.hit / e.K.hit))); else if (!o.ally) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "charge" }); }
    }
    if ((e.x - e.stop) * e.run >= 0) { e.mode = "turn"; e.cd = T.turn; e.throwCd = T.every; }
    return true;
  }
  if (e.mode === "turn") { e.cd -= h * ar; e.face = e.x >= w.x ? -1 : 1; if (e.cd <= 0) { e.mode = "walk"; e.cd = 0.4; } return true; }
  if (e.cast >= 0) {
    e.cast -= h * ar;
    e.face = e.run;
    if (e.cast < 0) { e.cast = -1; e.mode = "charge"; e.ran = new Set(); e.stop = w.x + e.run * T.past; say(g, "charge", { enemy: e.id }); }
    return true;
  }
  if (gap <= T.from && gap > 90 && e.throwCd <= 0 && (e.phrase || g.control === "mouse") && onScreen(g, e) && e.wind < 0) { e.cast = T.windup; e.run = e.x >= w.x ? -1 : 1; say(g, "rear", { enemy: e.id }); maybeTaunt(g, e); return true; }
  return false;
}
function hurtWizard(g, full, data) {
  if (g.safe > 0) return;
  const w = g.wizard, taken = full * (1 - g.P.shield);
  w.hp = Math.max(0, w.hp - taken);
  g.stats.taken += taken;
  say(g, "hurt", { ...data, taken, shielded: full - taken, hp: w.hp });
}
// a thrower: it stops some way off, lines up with him, winds up in plain sight,
// and sends a slow spell along the line it stands on. True while it is busy.
function throwing(g, e, h, gap, deep, side) {
  const T = e.K.throw, ar = g.diff ? g.diff.attackRate : 1, dm = g.diff ? g.diff.damage : 1;
  e.throwCd = Math.max(0, e.throwCd - h * ar);
  if (e.cast >= 0) {
    e.cast -= h * ar;
    if (e.cast > 0) return true;
    e.cast = -1;
    e.throwCd = T.every;
    const s = { id: g.nextId++, from: e.id, x: e.x - side * 26, z: e.z, dir: -side, went: 0, hit: T.hit * g.more.spell * (e.golden ? g.cfg.golden.hit : 1) * dm, K: T };
    if (T.stroke) s.vz = (e.aimZ - e.z) / Math.max(0.2, Math.abs(e.aimX - s.x) / T.speed);      // a bow is drawn across
    g.spells.push(s);
    say(g, "throw", { enemy: e.id, spell: s.id });
    return true;
  }
  if (gap > e.K.reach * 1.6 && gap <= T.from && (T.stroke || deep <= 0.05) && e.throwCd <= 0 && (e.phrase || g.control === "mouse") && onScreen(g, e)) {
    e.cast = T.windup;
    e.aimX = g.wizard.x; e.aimZ = g.wizard.z;
    say(g, "casting", { enemy: e.id });
    maybeTaunt(g, e);
    return true;
  }
  return gap <= T.keep && gap > e.K.reach * 1.6;             // near enough: it stays where it is
}
export function awardChestCoins(g, coins) {
  if (g.chest) g.chest.done = true;
  g.safe = Math.max(g.safe, 1.0);
  if (coins > 0) {
    g.stats.coins += coins;
    say(g, "coin", { coin: 0, n: g.stats.coins, chest: coins });
  }
}

export function setHandTo(g, nextHand) {
  const nextSet = g.sets?.[nextHand] || (nextHand === g.L.switchHand ? g.L.switchSet : null);
  if (!nextSet || !g.cfg.hands[nextHand] || g.hand === nextHand) return false;
  if ((g.handSwitches || 0) >= 1) return false;
  const nextExtra = g.extras?.[nextHand] || (nextHand === g.L.switchHand ? g.L.switchExtra : g.L.extra) || {};
  g.hand = nextHand;
  g.handSwitches = (g.handSwitches || 0) + 1;
  g.handSwitched = true;
  g.H = g.cfg.hands[nextHand];
  g.phrases = { ...nextSet, ...nextExtra };
  g.own = Object.keys(nextSet);
  g.attack = null;
  g.queue.length = 0;
  letGo(g);
  for (const a of g.allies) a.phrase = null;
  const hadPhrase = new Set();
  for (const e of g.enemies) if (alive(e) && e.phrase) { hadPhrase.add(e.id); e.phrase = null; e.last = null; }
  for (const e of g.enemies) if (hadPhrase.has(e.id)) givePhrase(g, e);
  say(g, "hand-switch", { hand: g.hand, clef: g.H.clef });
  return true;
}

export function switchHand(g) {
  if (g.handSwitched || !g.L.switchSet) return false;
  g.handSwitched = true;
  return setHandTo(g, g.L.switchHand || "l");
}

export function hitSpellTarget(g, s, o) {
  say(g, "spellhit", { spell: s.id, x: s.x, z: s.z, bell: !!s.bell, ally: o.ally ? o.id : 0 });
  if (o.ally) hurtAlly(g, o, s.hit, { enemy: s.from, kind: "spell" });
  else hurtWizard(g, s.hit, { enemy: s.from, kind: "spell" });
}

function flySpells(g, h) {
  const w = g.wizard;
  for (let i = g.spells.length - 1; i >= 0; i--) {
    const s = g.spells[i], was = s.x;
    if (s.met != null && (s.met -= h) <= 0) { pop(g, s, "met"); continue; }
    if (s.loop) { circle(g, s, h); continue; }
    if (s.fly) { flyOwn(g, s, h); continue; }                  // the new bosses' own (bosses/spells.js)
    s.x += s.dir * s.K.speed * h;
    s.went += s.K.speed * h;
    if (s.vz) s.z += s.vz * h;
    if (s.sway) s.z = clamp(s.z0 + Math.sin(s.went / 92 + s.swing) * s.sway, g.edge[0], g.edge[1]);
    if (s.met == null && g.phase === "fight") {
      const candidates = [...g.allies.filter((a) => a.hp > 0), w]
        .filter((o) => (was - o.x) * (s.x - o.x) <= 0 && Math.abs(s.z - o.z) <= s.K.depth + (o.ally ? 0.06 : 0))
        .sort((a, b) => (a.x - was) * s.dir - (b.x - was) * s.dir);
      if (candidates.length) {
        g.spells.splice(i, 1);
        hitSpellTarget(g, s, candidates[0]);
        continue;
      }
      if ((was - w.x) * (s.x - w.x) <= 0) {
        g.stats.dodged++;
        say(g, "dodged", { enemy: s.from, by: "spell" });
      }
    }
    if (s.went > s.K.life || s.z < -0.2 || s.z > 1.2 || g.phase === "won" || g.phase === "lost") { g.spells.splice(i, 1); say(g, "spellgone", { spell: s.id, x: s.x, z: s.z, bell: !!s.bell }); }
  }
}

// a brass ring: round and round the spot it was thrown at, closer and closer
function circle(g, s, h) {
  const L = s.K, w = g.wizard;
  s.a += s.spin * h;
  s.r -= L.close * h;
  s.t += h;
  s.x = s.cx + Math.cos(s.a) * s.r;
  s.z = s.cz + (Math.sin(s.a) * s.r * 0.55) / g.cfg.street.depth;
  if (s.met == null && g.phase === "fight") {
    const hit = [...g.allies.filter((a) => a.hp > 0), w].find((o) => Math.abs(s.x - o.x) <= L.near && Math.abs(s.z - o.z) <= L.depth + (o.ally ? 0.04 : 0));
    if (hit) { g.spells.splice(g.spells.indexOf(s), 1); hitSpellTarget(g, s, hit); return; }
  }
  if (s.r <= 16 || g.phase === "won" || g.phase === "lost") { if (s.met == null) { g.stats.dodged++; say(g, "dodged", { enemy: s.from, by: "spell" }); } g.spells.splice(g.spells.indexOf(s), 1); say(g, "spellgone", { spell: s.id, x: s.x, z: s.z, bell: true }); }
}

/* -------------------------------------------------------------- coins -- */
export function lootScale(cfg, level = 1) {
  return 1 + Math.max(0, (level | 0) - 1) * (cfg.coins.scalePerLevel || 0);
}
export function decomposeLoot(cfg, total, { boss = false } = {}) {
  const tiers = [...(cfg.coins.tiers || [{ id: "coin", value: 1 }])].sort((a, b) => b.value - a.value);
  const out = [];
  let rem = Math.max(1, Math.round(total));
  let chests = 0;
  const maxChests = boss ? 4 : 2;
  while (rem > 0) {
    let pick = null;
    for (const t of tiers) {
      if (t.value > rem) continue;
      if (t.id === "mini_chest" && chests >= maxChests) continue;
      pick = t;
      break;
    }
    if (!pick) pick = tiers[tiers.length - 1];
    if (pick.id === "mini_chest") chests++;
    out.push({ kind: pick.id, value: Math.min(rem, pick.value) });
    rem -= Math.min(rem, pick.value);
  }
  return out;
}
function dropCoins(g, e) {
  const C = g.cfg.coins, [a, b] = e.K.coins;
  const base = a + Math.floor(g.luck() * (b - a + 1));
  const total = Math.max(1, Math.round(base * lootScale(g.cfg, g.L.stop ? g.L.strength : g.level) * (e.golden ? g.cfg.golden.coins : 1)));
  const drops = decomposeLoot(g.cfg, total, { boss: !!e.K.boss });
  const n = drops.length;
  for (let i = 0; i < n; i++) {
    const d = drops[i];
    const z = clamp(e.up || e.z < g.edge[0] ? g.edge[0] + 0.04 + g.luck() * 0.12 : e.z + (g.luck() - 0.5) * 0.16, g.edge[0], g.edge[1]);
    g.coins.push({ id: g.nextId++, x: e.x, z: e.z, y: e.y + 20, z1: z, floor: e.up || e.drop || e.ledge ? e.y : 0, vx: (g.luck() - 0.5) * 2 * C.scatter + (n > 1 ? (i - (n - 1) / 2) * 24 : 0), vy: C.pop * (0.75 + g.luck() * 0.4), t: 0, still: false, jump: -1, golden: e.golden, kind: d.kind, value: d.value });
  }
  g.stats.dropped += total;
  say(g, "drop", { enemy: e.id, n: total, count: n, x: e.x, z: e.z, y: e.y });
}
function moveCoins(g, h) {
  const C = g.cfg.coins, w = g.wizard, D = g.cfg.street.depth;
  for (let i = g.coins.length - 1; i >= 0; i--) {
    const c = g.coins[i];
    c.t += h;
    if (c.jump >= 0) {
      c.jump += h;
      if (c.jump >= C.jump) { const val = c.value || 1; g.coins.splice(i, 1); g.stats.coins += val; w.mana = Math.min(w.maxMana, w.mana + g.P.sip); say(g, "coin", { coin: c.id, n: g.stats.coins, value: val, kind: c.kind || "coin" }); }
      continue;
    }
    if (!c.still) {
      c.vy -= C.gravity * h;
      c.x += c.vx * h;
      c.y += c.vy * h;
      c.z += clamp(c.z1 - c.z, -C.roll * h, C.roll * h);
      if (c.floor > 0 && c.z > g.cfg.ledges.z + 0.1) c.floor = 0;          // over the edge of its ledge, and down
      if (c.y <= c.floor) { c.y = c.floor; c.vx *= 0.6; c.vy = c.vy < -70 ? -c.vy * 0.42 : 0; if (c.floor === 0 && c.vy === 0 && Math.abs(c.vx) < 14 && Math.abs(c.z1 - c.z) < 1e-6) { c.still = true; c.vx = 0; } else if (c.vy === 0) c.vx *= Math.exp(-6 * h); }
    }
    if (c.t >= C.wait && c.floor === 0 && c.y < 60 && g.phase !== "won" && g.phase !== "lost" && Math.hypot(c.x - w.x, (c.z - w.z) * D) <= g.P.near) { c.jump = 0; c.fromX = c.x; c.fromZ = c.z; c.fromY = c.y; say(g, "jump", { coin: c.id }); }
  }
}
function gainExp(g, e) {
  const E = g.cfg.exp, w = g.wizard, n = Math.max(1, Math.round(e.K.exp * (1 - E.spread + 2 * E.spread * g.luck()) * (e.golden ? g.cfg.golden.exp : 1) * g.P.exp));
  w.xp += n;
  g.stats.exp += n;
  say(g, "exp", { enemy: e.id, n, x: e.x, z: e.z, y: e.y });
  while (w.xp >= needFor(g.cfg, w.level)) {
    w.xp -= needFor(g.cfg, w.level);
    w.level++;
    w.maxHp += healthAt(g.cfg, g.P.life, w.level) - healthAt(g.cfg, g.P.life, w.level - 1);      // what this level adds, a share of his base
    w.maxMana += E.mana;
    w.hp = w.maxHp;
    w.mana = w.maxMana;
    say(g, "levelup", { level: w.level, hp: w.hp, mana: w.mana });
  }
}

// enemies in a file keep a little apart, so their notes can be read
function spread(g) {
  const A = g.cfg.crowd.apart, list = g.enemies.filter((e) => alive(e) && !e.up && !e.drop && !e.K.fly && !e.K.boss && e.mode !== "charge").sort((a, b) => a.x - b.x || a.id - b.id);
  for (let i = 1; i < list.length; i++) {
    const a = list[i - 1], b = list[i], d = b.x - a.x;
    if (d >= A || a.cast >= 0 || b.cast >= 0) continue;
    // whoever is farther from the wizard waits
    const back = Math.abs(b.x - g.wizard.x) >= Math.abs(a.x - g.wizard.x) ? b : a, sg = back.x >= g.wizard.x ? 1 : -1;
    if (back.mode === "bounce" || Math.sign(a.x - g.wizard.x) !== Math.sign(b.x - g.wizard.x)) continue;
    back.x += sg * Math.min((A - d) * 0.12, 1.2);
  }
}

/* -------------------------------------------------------- sword, fireballs -- */
function swing(g, h) {
  const w = g.wizard, S = g.cfg.sword, P = g.P.sword;
  w.swordCd = Math.max(0, w.swordCd - h);
  if (w.swordCd > 0) return;
  let best = null, at = Infinity;
  for (const e of g.enemies) if (alive(e) && inStreet(e) && !e.follower && Math.abs(e.z - w.z) <= g.cfg.street.hitDepth && dist(g, e) <= S.reach + (e.K.body || 0) * 0.5 && dist(g, e) < at) { at = dist(g, e); best = e; }
  if (!best) return;
  w.swordCd = P.every;
  w.face = best.x >= w.x ? 1 : -1;
  say(g, "slash", { enemy: best.id });
  harm(g, best, P.damage, "sword");
}
// a note's mana (config fireball.mana, rule 8), paid, or "dry" and nothing. Every bolt pays here: at somebody, at
// nobody, aimed, a priest's note on a boss. A whisker under the cost is enough: 1.2 at a time taken from a whole number
// leaves a rounding error, which would cost him the last bolt of a full bar (36 mana is 30 bolts, never 29), and
// what is left never goes below nothing
function pay(g, cost) {
  const w = g.wizard;
  if (w.mana < cost - 1e-9) { g.stats.dry++; say(g, "dry", {}); return false; }
  w.mana = Math.max(0, w.mana - cost);
  return true;
}
// one fireball at somebody, now; without mana there is none
// (a level may say what share of it a note costs, L.mana: Für Elise's long phrases cost what Vienna's short ones do)
function launch(g, e, phrase, left, dmg = g.P.damage) {
  const w = g.wizard, C = g.cfg, cost = C.fireball.mana * (g.L.mana ?? 1);
  if (g.P.priest && e.K.boss) { unturned(g, e); return mend(g, e); }      // a boss cannot be turned: the priest's note heals his side
  if (!pay(g, cost)) return null;
  w.aim = 0.4;
  w.aimAt = e.x >= w.x ? 1 : -1;
  g.stats.fired++;
  const dur = (C.fireball.flightBase + dist(g, e) * C.fireball.flightPerUnit) / g.P.attack;
  const b = { id: g.nextId++, target: e.id, phrase, x0: w.x, z0: w.z, t: 0, dur, left, by: "fire", dmg, spell: g.P.spell, fire: g.P.fires.length ? g.P.fires[g.shots++ % g.P.fires.length] : null };
  g.bolts.push(b);
  say(g, "fire", { bolt: b.id, enemy: e.id, left, fire: b.fire, spell: b.spell });
  return b;
}
// charge: the lights gathered leave one after the other
function shoot(g, h) {
  const w = g.wizard, C = g.cfg;
  w.fireCd = Math.max(0, w.fireCd - h);
  for (let i = g.queue.length - 1; i >= 0; i--) {
    const q = g.queue[i];
    if (find(g, q.target)) continue;
    const n = nearest(g, q.phrase, C.slack);                 // its enemy is gone: the next one carrying the same
    if (n) { q.target = n.id; q.finish = 0; } else { say(g, "fizzle", { n: q.left }); g.queue.splice(i, 1); }
  }
  if (w.fireCd > 0 || !g.queue.length) return;
  const q = g.queue[0], e = find(g, q.target);
  if (!launch(g, e, q.phrase, q.left - 1, (q.dmg ?? g.P.damage) + (q.left === 1 ? q.finish || 0 : 0))) { g.queue.shift(); return; }
  w.fireCd = C.fireball.gap / g.P.attack;
  if (--q.left <= 0) g.queue.shift();
}
function fly(g, h) {
  const D = g.cfg.street.depth;
  for (let i = g.bolts.length - 1; i >= 0; i--) {
    const b = g.bolts[i];
    b.t += h;
    if (b.by === "aim") {
      const p = clamp(b.t / b.dur, 0, 1), bx = b.x0 + (b.x1 - b.x0) * p, bz = b.z0 + (b.z1 - b.z0) * p, bh = (b.h0 ?? 56) + ((b.h1 ?? 56) - (b.h0 ?? 56)) * p;
      const bell = g.phase === "fight" ? g.spells.find((s) => s.note != null && !s.met && Math.hypot(s.x - bx, (s.z - bz) * D) <= 58) : null;
      if (bell) { g.bolts.splice(i, 1); counter(g, bell); continue; }
      let hit = null, at = Infinity;
      if (g.phase === "fight") for (const e of g.enemies) {
        if (!alive(e) || e.safe) continue;
        const tall = e.K.boss ? 340 : e.K.fly ? 72 : 124;
        const cy = e.y + tall * 0.5, halfH = Math.max(48, tall * 0.55);
        const dy = Math.max(0, Math.abs(bh - cy) - halfH * 0.45);
        const dz = e.K.fly ? Math.max(0, Math.abs(Math.max(0, e.z) - bz) * D - 70) : (Math.max(0, e.z) - bz) * D;
        const d = Math.hypot(e.x - bx, dz, dy);
        if (d <= 54 + (e.K.body || 28) && d < at) { at = d; hit = e; }
      }
      if (hit) { g.bolts.splice(i, 1); land(g, b, hit); continue; }
      if (b.t >= b.dur) { g.bolts.splice(i, 1); say(g, "puff", { bolt: b.id, x: b.x1, z: b.z1, spell: b.spell, fire: b.fire }); }
      continue;
    }
    if (b.by === "balm") { if (b.t >= b.dur) { g.bolts.splice(i, 1); mended(g, b); } continue; }
    const e = find(g, b.target);
    if (!e && b.t < b.dur) { if (!b.lost) b.lost = true; }
    if (b.t < b.dur) continue;
    g.bolts.splice(i, 1);
    if (b.by === "stray") { drop(g, b); continue; }
    if (e) land(g, b, e); else say(g, "miss", { bolt: b.id, enemy: b.target });
  }
}
export function fireAimed(g, tx = null, tz = null, th = null) {
  if (g.phase === "won" || g.phase === "lost") return null;
  g.noteT = g.t;
  if (g.phase === "intro" || (g.phase === "between" && g.enemies.some(alive))) startFight(g);
  const w = g.wizard, C = g.cfg.fireball, D = g.cfg.street.depth;
  if (!pay(g, C.mana)) return null;
  g.stats.fired++;
  const R = rangeOf(g) * 1.25, h0 = 92;
  let dx = tx != null ? tx - w.x : w.face * R;
  let dz = tz != null ? (tz - w.z) * D : 0;
  let dh = th != null ? th - h0 : 0;
  let len = Math.hypot(dx, dz, dh);
  if (len < 4) { dx = w.face * R; dz = 0; dh = 0; len = R; }
  const x1 = w.x + (dx / len) * R;
  const z1 = clamp(w.z + ((dz / len) * R) / D, -0.35, 1.1);
  const h1 = Math.max(6, h0 + (dh / len) * R);
  w.aim = 0.4;
  w.aimAt = dx >= 0 ? 1 : -1;
  w.face = w.aimAt;
  const dur = (C.flightBase + R * C.flightPerUnit) / g.P.attack;
  const b = { id: g.nextId++, target: 0, phrase: null, x0: w.x, z0: w.z, h0, x1, z1, h1, t: 0, dur, left: 0, by: "aim", dmg: g.P.damage, spell: g.P.spell, fire: g.P.fires.length ? g.P.fires[g.shots++ % g.P.fires.length] : null };
  g.bolts.push(b);
  say(g, "fire", { bolt: b.id, enemy: 0, left: 0, fire: b.fire, spell: b.spell, aim: true });
  return b;
}
// a fireball at nobody comes down: on somebody, perhaps
function drop(g, b) {
  const S = g.cfg.stray;
  let best = null, at = Infinity;
  if (g.phase === "fight") for (const e of g.enemies) { if (!alive(e) || !inStreet(e)) continue; const d = Math.abs(e.x - b.x1); if (d <= S.near + (e.K.body || 0) && Math.abs(e.z - b.z1) <= S.depth && d < at) { at = d; best = e; } }
  if (best) { g.stats.strayHits++; land(g, b, best); } else say(g, "puff", { bolt: b.id, x: b.x1, z: b.z1, spell: b.spell, fire: b.fire });
}
// the grenade: its key is held, and let go: the longer, the farther, the way he faces, along his own depth (or toward aimTarget in mouse mode)
export function holdGrenade(g, target = null) {
  if (g.hold >= 0) return true;
  if (g.grenades <= 0 || /won|lost|outro/.test(g.phase)) { say(g, "nogrenade", { left: g.grenades }); return false; }
  g.hold = 0;
  if (target) g.aimTarget = target;
  return true;
}
// what his grenades do, with his cards (Stronger grenades, Longer throw: powers.js grenadeOf): damage, range, radius
export const grenadeNow = (g) => (g.P && g.P.grenade) || g.cfg.drops.grenade;
// where it would come down, let go now; k: how far of all the way (0 to 1)
export function aimOf(g, held = g.hold, target = g.aimTarget) {
  const D = g.cfg.drops.grenade, N = grenadeNow(g), w = g.wizard, k = held < D.tap ? 0 : Math.min(1, held / D.full);
  if (g.control === "mouse" && target) {
    const dx = target.x - w.x, dz = (target.z - w.z) * g.cfg.street.depth, dist = Math.hypot(dx, dz) || 1, reach = Math.min(dist, N.range);
    return { x0: w.x, z0: w.z, x: w.x + (dx / dist) * reach, z: clamp(w.z + ((dz / dist) * reach) / g.cfg.street.depth, g.edge[0], g.edge[1]), k: clamp(reach / N.range, 0, 1), r: N.radius };
  }
  return { x0: w.x, z0: w.z, x: w.x + w.face * k * N.range, z: w.z, k, r: N.radius };
}
export function throwGrenade(g, target = null) {
  const D = g.cfg.drops.grenade, N = grenadeNow(g), w = g.wizard, held = g.hold;
  g.hold = -1;
  if (target) g.aimTarget = target;
  if (held < 0 || g.grenades <= 0 || g.phase !== "fight") return false;      // nothing to let go of, or nobody to throw it at
  const A = aimOf(g, held, g.aimTarget);
  g.grenades--;
  g.stats.thrown++;
  g.falls.push({ id: g.nextId++, what: "grenade", target: 0, x: A.x, z: A.z, x0: A.x0, z0: A.z0, t: 0, dur: D.flight + D.more * A.k, n: N.damage, r: N.radius });
  w.aim = 0.4; w.aimAt = A.x >= w.x ? 1 : -1;
  say(g, "lob", { x: A.x, z: A.z, left: g.grenades });
  return true;
}
export function instantGrenade(g, target = null) {
  if (!holdGrenade(g, target)) return false;
  g.hold = g.cfg.drops.grenade.full;
  return throwGrenade(g, target);
}
// a potion, in the fight; none is wasted on what is full
export function drink(g, what) {
  const I = g.cfg.shop.items, w = g.wizard;
  if (/won|lost/.test(g.phase)) return false;
  if (!(g.bag[what] > 0)) { say(g, "nopotion", { what }); return false; }
  if (what === "health" ? w.hp >= w.maxHp - 0.01 : w.mana >= w.maxMana - 0.01) { say(g, "full", { what }); return false; }
  g.bag[what]--;
  if (what === "health") w.hp = Math.min(w.maxHp, w.hp + w.maxHp * I.health.share); else w.mana = w.maxMana;
  say(g, "drink", { what, left: g.bag[what] });
  return true;
}
// a fireball lands: what it does, and what its colour and its splash do
function land(g, b, e) {
  const P = g.P, x = e.x, z = Math.max(0, e.z);
  if (e.safe) { say(g, "miss", { bolt: b.id, enemy: e.id }); return; }
  if (b.by === "bird" || b.by === "dart") { say(g, "hit", { bolt: b.id, enemy: e.id, n: b.dmg, by: b.by }); harm(g, e, b.dmg, b.by === "dart" ? (b.convert ? "convert" : "ally") : "bird"); return; }
  if (b.by === "liszt") return bellOn(g, b, e);
  if (b.by === "mozart") { say(g, "hit", { bolt: b.id, enemy: e.id, n: b.dmg, by: "mozart" }); harm(g, e, b.dmg, "ghost"); say(g, "star", { x, z, r: 90 }); return; }
  if (b.by === "mage") { say(g, "hit", { bolt: b.id, enemy: e.id, n: b.dmg, by: "mage" }); around(g, x, z, b.star.radius, (o) => { if (!o.K.boss && o.slowT <= b.star.time) { o.slow = Math.max(o.slowT > 0 ? o.slow : 0, b.star.slow); o.slowT = b.star.time; } harm(g, o, b.dmg, "mage"); }); say(g, "starburst", { x, z, y: e.y, r: b.star.radius }); return; }
  let n = Math.round((b.dmg + e.marks * (P.purple ? P.purple.per : 0)) * 100) / 100;
  if (P.priest) return hymn(g, b, e, n);
  say(g, "hit", { bolt: b.id, enemy: e.id, n, by: "fire", fire: b.fire, spell: b.spell });
  // the wizard's own: an ember burns on, frost slows, lightning jumps on
  if (P.spell === "ember") { e.burn = Math.max(e.burnT > 0 ? e.burn : 0, P.S.burn); e.burnT = Math.max(e.burnT, P.S.time); }
  if (P.spell === "frost" && e.slowT <= P.S.time) { e.slow = Math.max(e.slowT > 0 ? e.slow : 0, P.S.slow * (e.K.boss ? 0.4 : 1)); e.slowT = P.S.time; }
  if (P.spell === "lightning") {
    let to = null, near = P.S.near;
    around(g, x, z, P.S.near, (o) => { const d = Math.hypot(o.x - x, (Math.max(0, o.z) - z) * g.cfg.street.depth); if (d < near && onScreen(g, o)) { near = d; to = o; } }, e.id);
    if (to) { const m = Math.max(1, Math.round(n * P.S.jump)); say(g, "leap", { enemy: e.id, to: to.id, n: m }); harm(g, to, m, "leap"); }
  }
  if (b.fire === "red") { e.burn = Math.max(e.burnT > 0 ? e.burn : 0, P.red.burn); e.burnT = P.red.time; }
  if (b.fire === "blue") { e.slow = P.blue.slow * (e.K.boss ? 0.4 : 1); e.slowT = P.blue.time; }
  if (b.fire === "purple") { e.marks = Math.min(P.purple.most, e.marks + 1); e.markT = P.purple.time; }
  harm(g, e, n, "fire");
  const D = g.cfg.drops.splash, S = [P.splash, g.buffs.splash > 0 ? D : null].filter(Boolean).sort((a, c) => c.share - a.share)[0];
  if (S) { say(g, "splash", { x, z, r: S.radius, enemy: e.id }); around(g, x, z, S.radius, (o) => harm(g, o, Math.round(n * S.share * 10) / 10, "splash"), e.id); }
}
/* ------------------------------------------------------------------ the priest -- */
// his note lands: no harm done, but so much more of the creature is his. Its colours work as they do for a
// fireball, turning instead of burning; a boss cannot be turned at all
function hymn(g, b, e, n) {
  const P = g.P;
  if (e.K.boss) { unturned(g, e); if (b.by !== "fire") mend(g, e, true); return; }
  say(g, "hit", { bolt: b.id, enemy: e.id, n, by: "fire", fire: b.fire, spell: "hymn" });
  if (b.fire === "red") { e.burn = Math.max(e.burnT > 0 ? e.burn : 0, P.red.burn); e.burnT = P.red.time; }
  if (b.fire === "blue") { e.slow = P.blue.slow; e.slowT = P.blue.time; }
  if (b.fire === "purple") { e.marks = Math.min(P.purple.most, e.marks + 1); e.markT = P.purple.time; }
  if (!e.up && !e.drop && !e.K.fly && e.mode !== "charge") { e.x += Math.sign(e.x - g.wizard.x) * g.cfg.crowd.knock; if (e.wind > 0) e.wind = Math.min(e.K.windup, e.wind + g.cfg.crowd.stagger); if (e.cast > 0 && e.K.throw) e.cast = Math.min(e.K.throw.windup, e.cast + g.cfg.crowd.stagger); }
  const x = e.x, z = Math.max(0, e.z), D = g.cfg.drops.splash, S = [P.splash, g.buffs.splash > 0 ? D : null].filter(Boolean).sort((a, c) => c.share - a.share)[0];
  if (S) { say(g, "splash", { x, z, r: S.radius, enemy: e.id, spell: "hymn" }); around(g, x, z, S.radius, (o) => bless(g, o, Math.round(n * S.share * 10) / 10), e.id); }
  bless(g, e, n);
}
// faith: when it is as much as the creature's health, it is his
function bless(g, e, n) {
  if (!alive(e) || e.safe || e.K.boss || !(n > 0)) return;
  e.faith = Math.round(((e.faith || 0) + n) * 100) / 100;
  g.stats.faith += n;
  if (e.faith >= e.hp - 1e-6) return convert(g, e);
  say(g, "faith", { enemy: e.id, n, faith: e.faith, hp: e.hp });
}
// it changes sides: for him what beating it would be (coins, experience, what it leaves), and it fights for him from
// now on, level after level, until it falls; more than he may have go home. It keeps the share of its health it had
// (Lionel: "Let's say it was at 50% health when it was converted. It should stay at 50% health")
function convert(g, e) {
  const P = g.cfg.priest, part = e.maxHp > 0 ? clamp(e.hp / e.maxHp, 0, 1) : 1;
  e.hp = 0; e.turned = true; e.phrase = null; e.owed = 0; e.wind = -1;
  if (g.attack && g.attack.target === e.id) g.attack.target = 0;
  if (!e.adds) g.stats.killed++;
  g.stats.converted++;
  const home = g.allies.filter((a) => a.convert && a.hp > 0).length >= P.most;
  if (home) g.leaving.push({ id: e.id, kind: e.kind, x: e.x, z: e.z, y: e.y || 0, face: -1, vx: 0, t: 0 }); else makeConvert(g, e, part);
  say(g, "converted", { enemy: e.id, ally: e.id, kind: e.kind, name: e.K.name, x: e.x, z: e.z, y: e.y || 0, home, golden: e.golden, n: g.stats.converted });
  if (e.golden) g.stats.golden++;
  dropCoins(g, e);
  gainExp(g, e);
  maybeDrop(g, e);
}
// the first time a note of his meets a boss, he is told
function unturned(g, e) {
  if (g.told.boss) return;
  g.told.boss = true;
  say(g, "unconvertible", { enemy: e.id, kind: e.kind, x: e.x, z: e.z, y: e.y || 0 });
}
// a note on a boss's music heals his side instead: the worst hurt of his soldiers (a light flies to him), or him. Nobody
// hurt, and it costs nothing. (paid: the mana went already, an aimed note.) Never a convert: nothing heals a convert
function mend(g, from, paid = false) {
  const B = g.cfg.priest.boss, w = g.wizard, C = g.cfg.fireball;
  const n = Math.round(Math.max(1, g.P.heal * B.heal + (g.P.damage - C.damage * g.P.body.damage)) * g.more.hit * 10) / 10;
  const who = g.allies.filter((a) => a.hp > 0 && !a.convert && a.hp < a.maxHp - 0.01).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || (w.hp < w.maxHp - 0.01 ? w : null);
  if (!who) { if (paid) say(g, "mend", { n: 0, none: true }); return null; }
  if (!paid) {
    if (!pay(g, C.mana * (g.L.mana ?? 1))) return null;
    g.stats.fired++;
  }
  w.aim = 0.4;
  if (who === w || paid) { const b = { id: g.nextId++, target: who === w ? 0 : who.id, by: "balm", dmg: n, x0: w.x, z0: w.z, t: 0, dur: 0, left: 0, phrase: null, spell: "balm", fire: null }; mended(g, b); return b; }
  w.aimAt = who.x >= w.x ? 1 : -1;
  const b = { id: g.nextId++, target: who.id, by: "balm", dmg: n, x0: w.x, z0: w.z, t: 0, dur: (C.flightBase + Math.abs(who.x - w.x) * C.flightPerUnit) / g.P.attack, left: 0, phrase: null, spell: "balm", fire: null };
  g.bolts.push(b);
  say(g, "fire", { bolt: b.id, enemy: 0, ally: who.id, left: 0, fire: null, spell: "balm" });
  return b;
}
function mended(g, b) {
  const w = g.wizard, a = b.target ? g.allies.find((o) => o.id === b.target && o.hp > 0 && !o.convert) : null;
  if (!b.target) { const n = Math.min(w.maxHp - w.hp, b.dmg); w.hp += n; g.stats.mended += n; say(g, "mend", { n, wizard: true, hp: w.hp }); return; }
  if (!a) return;
  const n = Math.min(a.maxHp - a.hp, b.dmg);
  a.hp += n;
  g.stats.healed += n; g.stats.mended += n;
  say(g, "heal", { ally: a.id, n, hp: a.hp, mend: true });
}

// he is in the middle of this creature's music, and still playing: other blows leave it alive for his notes
const playingOn = (g, e) => !!g.attack && g.attack.target === e.id && !e.K.boss && g.control !== "mouse" && g.phrases[g.attack.phrase]?.notes.length > 1 && g.attack.idle < (g.cfg.owedAfter ?? 3);
// once he is done with it (finished, gone elsewhere, or quiet), what was held back lands, after his own fireballs
function settle(g) {
  for (const e of g.enemies) {
    if (!(e.owed > 0) || !alive(e) || playingOn(g, e) || g.bolts.some((b) => b.target === e.id && b.by === "fire") || g.queue.some((q) => q.target === e.id)) continue;
    const n = e.owed;
    e.owed = 0;
    harm(g, e, n, e.owedBy || "ally");
  }
}
export function harm(g, e, n, by) {
  if (e.safe || e.hp <= 0) return;
  if (by !== "fire" && playingOn(g, e)) {                    // his notes finish it; what the others would have done is owed, not lost
    const keep = Math.min(n, Math.max(0, e.hp - 0.5));
    if (n > keep) { e.owed = (e.owed || 0) + (n - keep); e.owedBy = by; }
    n = keep;
    if (n <= 0) return;
  }
  if (e.K.boss && by !== "fire") n = Math.round(n * (g.P.priest ? g.cfg.priest.boss.helped : g.cfg.boss.helped) * 10) / 10;      // (the priest's side is all he has against a boss)
  if (e.boss && e.boss.take > 1) n = Math.round(n * e.boss.take * 10) / 10;      // a new boss, open for a moment (bosses/)
  const done = Math.min(e.hp, n);
  if (by !== "fire" && by !== "sword") { g.stats.helped += done; g.stats.by[by] = (g.stats.by[by] || 0) + done; }
  e.hp -= n;
  if (e.hp > 0 && e.hp < 0.05) e.hp = 0;
  e.hurt = 0.25;
  g.stats.hpDown += done;
  if (e.hp > 0 && e.faith > 0 && e.faith >= e.hp - 1e-6 && !e.K.boss) return convert(g, e);      // worn down to what he has turned of it
  if (by === "fire" && !e.up && !e.drop && !e.K.boss && !e.K.fly && e.mode !== "charge") { e.x += Math.sign(e.x - g.wizard.x) * g.cfg.crowd.knock; if (e.wind > 0) e.wind = Math.min(e.K.windup, e.wind + g.cfg.crowd.stagger); if (e.cast > 0 && e.K.throw) e.cast = Math.min(e.K.throw.windup, e.cast + g.cfg.crowd.stagger); }
  if (e.hp > 0) { say(g, "harm", { enemy: e.id, n, hp: e.hp, by }); return; }
  if (e.K.again && !e.again) {                               // not yet: it falls into three, and rolls together again
    e.again = 1; e.hp = Math.max(1, Math.round(e.maxHp * e.K.again.share)); e.safe = true; e.heap = e.K.again.time; e.phrase = null; e.wind = -1; e.burnT = 0; e.mode = "heap";
    if (g.attack && g.attack.target === e.id) g.attack.target = 0;
    say(g, "heap", { enemy: e.id, x: e.x, z: e.z, y: e.y, by });
    return;
  }
  e.hp = 0;
  if (!e.adds) g.stats.killed++;
  if (e.K.boss) { endBoss(g, e); for (const s of [...g.spells]) pop(g, s, "gone"); for (const o of g.enemies) if (o !== e && alive(o)) { o.hp = 0; o.phrase = null; if (!o.adds) g.stats.killed++; say(g, "kill", { enemy: o.id, kind: o.kind, x: o.x, z: o.z, y: o.y, by: "boss", golden: false }); } }
  const yelp = !e.K.boss && !e.adds && g.luck() < (g.cfg.taunts?.deathSfxChance ?? 0.42);
  say(g, "kill", { enemy: e.id, kind: e.kind, x: e.x, z: e.z, y: e.y, by, golden: e.golden, yelp });
  if (e.golden) g.stats.golden++;
  dropCoins(g, e);
  gainExp(g, e);
  maybeDrop(g, e);
}

/* ----------------------------------------------------------- waves and ends -- */
const busy = (g) => g.bolts.some((b) => b.by !== "stray" && b.by !== "aim") || g.haunts.length > 0;
const checkpointReached = (wave, x) => wave && (wave.at == null || x >= wave.at);
function phases(g) {
  const C = g.cfg;
  g.enemies = g.enemies.filter((e) => !e.turned && (alive(e) || g.bolts.some((b) => b.target === e.id)));
  if (g.lesson) { if (!g.enemies.length) { g.lesson.lo = -Infinity; g.lesson.hi = Infinity; } return; }
  if (g.wizard.hp <= 0 && g.bag.revive > 0) {
    const R = C.shop.items.revive;
    g.bag.revive--; g.stats.revived++; g.safe = R.safe; g.wizard.hp = g.wizard.maxHp * R.share;
    say(g, "revive", {});
  }
  if (g.wizard.hp <= 0) { go(g, "lost"); say(g, "lost", {}); return; }
  const left = g.enemies.some(alive), next = g.L.waves[g.wave + 1];
  if (g.phase === "fight" && left) {
    if (next && next.at != null) {
      if (g.wizard.x >= next.at && !(next.hand && next.hand !== g.hand) && !next.foes.some((f) => C.enemies[f.kind].boss) && !g.enemies.some((e) => e.K.boss)) {
        spawnWave(g, g.wave + 1, 0);
        g.waveX = g.wizard.x;
        say(g, "wave", { wave: g.wave, of: g.L.waves.length, name: next.name, boss: false, rush: true });
      }
    } else {
      rush(g);
    }
  }
  if (g.phase === "intro" && g.phaseT >= C.intro) startFight(g);
  else if (g.phase === "fight" && !left) {
    g.queue.length = 0;
    g.attack = null;
    g.buffs.splash = Math.max(g.buffs.splash, 0);
    if (!next) {
      say(g, "cleared", { wave: g.wave, last: true });
      go(g, "gather");
      say(g, "gather", { n: g.coins.length, secs: C.gather });
    } else if (checkpointReached(next, g.wizard.x)) {
      say(g, "cleared", { wave: g.wave, last: false });
      spawnWave(g, g.wave + 1, next.at != null ? 0 : C.ahead);
      go(g, "between");
    } else {
      say(g, "cleared", { wave: g.wave, last: false, walkTo: next.at });
      go(g, "between");
    }
  } else if (g.phase === "between") {
    if (left) {
      if (g.phaseT >= C.between) startFight(g);
    } else if (next && checkpointReached(next, g.wizard.x)) {
      spawnWave(g, g.wave + 1, 0);
      startFight(g);
    }
  } else if (g.phase === "gather" && !busy(g) && g.phaseT >= (g.L.boss ? C.boss.end : 0) && (!g.coins.length || g.phaseT >= C.gather + (g.L.boss ? C.boss.end : 0))) {   // seconds to gather what is left
    g.stats.lostCoins = g.coins.length;
    if (g.coins.length) say(g, "coinslost", { n: g.coins.length });
    g.coins.length = 0;
    go(g, "outro");
  } else if (g.phase === "outro" && g.phaseT >= C.outro && !busy(g)) { go(g, "won"); say(g, "won", {}); }
}
// a quick reader gets the next wave before the last of this one is gone (never the boss)
function rush(g) {
  const next = g.L.waves[g.wave + 1], n = Math.round(briskness(g) * g.cfg.pace.most);
  if (!next || !n || next.at != null || (next.hand && next.hand !== g.hand) || next.foes.some((f) => g.cfg.enemies[f.kind].boss) || g.enemies.some((e) => e.K.boss)) return;
  if (g.enemies.filter((e) => alive(e) && !e.adds).length > n) return;
  spawnWave(g, g.wave + 1, g.cfg.ahead);
  g.waveX = g.wizard.x;
  say(g, "wave", { wave: g.wave, of: g.L.waves.length, name: next.name, boss: false, rush: true });
}
function startFight(g) {
  g.waveX = g.wizard.x;
  go(g, "fight");
  const boss = g.enemies.find((e) => e.K.boss);
  say(g, "wave", { wave: g.wave, of: g.L.waves.length, name: g.L.waves[g.wave].name, boss: !!boss });
  if (boss && !boss.boss) enterBoss(g, boss);
}
function go(g, phase) { g.phase = phase; g.phaseT = 0; }

/* ---------------------------------------------------------------- the score -- */
export function accuracyOf(g) { const n = g.stats.right + g.stats.wrong; return n ? g.stats.right / n : 0; }
export function score(g) {
  const s = g.stats, G = g.cfg.gold, acc = accuracyOf(g), hp = g.wizard.hp / g.wizard.maxHp, won = g.phase === "won";
  const gold = { coins: s.coins, accuracy: Math.round(G.accuracy * acc), health: Math.round(G.health * hp) };
  gold.total = won ? gold.coins + gold.accuracy + gold.health : 0;
  return { level: g.level, won, killed: s.killed, total: s.total, accuracy: acc, right: s.right, wrong: s.wrong, health: hp, hp: g.wizard.hp, time: s.time, clean: s.clean, phrases: s.phrases, exp: s.exp, dropped: s.dropped, lostCoins: s.lostCoins, xp: { level: g.wizard.level, have: g.wizard.xp }, gold, staff: g.P.staff, allies: g.allies.filter((a) => a.hp > 0 && !a.convert).map((a) => ({ id: a.id, hp: a.hp, maxHp: a.maxHp })), converts: g.allies.filter((a) => a.hp > 0 && a.convert).map((a) => ({ kind: a.kind, hp: shareOf(a), ...(a.golden ? { golden: true } : {}) })), converted: s.converted, wizard: g.P.wizard, bag: { ...g.bag, grenade: g.grenades }, allyDown: s.allyDown, healed: s.healed, dodged: s.dodged, countered: s.countered };
}
