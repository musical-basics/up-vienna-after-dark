// The bosses: an entrance, two phases and an end each. The Bellringer and his bells; the
// Carousel Baron, whose horse will not stop turning; the Scarecrow King on his pole. Pure;
// core.js calls in here. Numbers: config.boss.
import { say, alive, clamp, givePhrase, gainNotes, hurtPrey, preyOf, spawnOne, onScreen, widthOf } from "./core.js";
import { BOSSES, flyOwn } from "./bosses/index.js";
import { bossArena, clampBoss, keepNear } from "./bosses/kit.js";
export { flyOwn };

export const bossOf = (g) => g.enemies.find((e) => e.K.boss) || null;
// a boss who is a numbered level's own boss as well as a boss stop has that level's phases (bosses/numbers.js, levels)
const phasesOf = (cfg, kind, n) => { const C = cfg.boss[kind]; return C ? (C.levels?.[n]?.phases || C.phases) : cfg.boss.phases; };
const phaseOf = (g, e) => phasesOf(g.cfg, e.kind, g.L.n)[e.boss.phase - 1];
const noted = (g) => g.spells.filter((s) => s.note != null).length;

export function enterBoss(g, e) {
  join();
  e.boss = { kind: e.kind, phase: 1, state: "enter", t: 0, ring: 2.2, pull: -1, windup: 1, lines: [], bats: 8, from: e.x };
  e.safe = true;
  e.x = g.cam + widthOf(g) + 220;
  e.z = 0.5;
  e.boss.from = e.x;
  e.boss.to = Math.min(g.wizard.x + 640, bossArena(g).hi);
  Object.assign(e.boss, START[e.kind] ? START[e.kind](g, e) : {});
  say(g, "boss-enter", { enemy: e.id, kind: e.kind, secs: g.cfg.boss.enter });
}
export function endBoss(g, e) { if (e.boss) { e.boss.state = "end"; e.boss.t = 0; } }
export function moveBoss(g, e, h) {
  join();
  const B = e.boss, C = g.cfg.boss, w = g.wizard;
  if (!B) return;
  B.t += h;
  e.face = e.x >= w.x ? -1 : 1;
  if (B.state === "enter") {
    if (ENTER[e.kind]) { ENTER[e.kind](g, e, h); if (B.t >= C.enter) { B.state = "fight"; B.t = 0; e.safe = false; givePhrase(g, e); say(g, "boss-fight", { enemy: e.id, kind: e.kind }); } return; }
    // he swings in on his rope, lands with a thump, and rings
    const k = clamp(B.t / (C.enter * 0.5), 0, 1);
    e.x = B.from + (B.to - B.from) * (1 - (1 - k) * (1 - k));
    e.y = Math.sin(Math.min(1, k) * Math.PI * 0.5 + Math.PI * 0.5) * 330;
    if (k >= 1 && !B.landed) { B.landed = true; e.y = 0; say(g, "boss-land", { enemy: e.id, kind: e.kind, x: e.x, z: e.z }); }
    if (B.t >= C.enter) { B.state = "fight"; B.t = 0; e.safe = false; e.y = 0; givePhrase(g, e); say(g, "boss-fight", { enemy: e.id, kind: e.kind }); }
    return;
  }
  if (B.state === "rage") {
    if (RAGE[e.kind]) RAGE[e.kind](g, e, h);
    if (B.t >= C.rage) { B.state = "fight"; B.t = 0; e.safe = false; B.ring = 0.9; B.bats = 3.5; givePhrase(g, e); }
    return;
  }
  if (B.phase === 1 && e.hp <= e.maxHp * C.half) {
    B.phase = 2; B.state = "rage"; B.t = 0; B.pull = -1; B.lines = []; B.mark = null; e.safe = true; e.phrase = null; e.wind = -1;
    if (g.attack && g.attack.target === e.id) g.attack = null;
    g.queue = g.queue.filter((q) => q.target !== e.id);
    for (const s of [...g.spells]) if (s.note != null) pop(g, s, "gone");
    say(g, "boss-rage", { enemy: e.id, kind: e.kind });
    return;
  }
  if (FIGHT[e.kind]) {
    FIGHT[e.kind](g, e, h, phaseOf(g, e));
    if (!(B.gone >= 0)) clampBoss(g, e);
    return;
  }
  const F = phaseOf(g, e), T = preyOf(g, e);
  const mv = g.diff ? g.diff.moveSpeed : 1, ar = g.diff ? g.diff.attackRate : 1;
  // he lines up slowly, and holds his place in the open arena ahead of you
  if (B.pull < 0) keepNear(g, e, h, F, 1, { slack: 120, back: 0.6, zSpeed: e.K.depth * mv });
  else clampBoss(g, e);
  // the rope
  B.ring -= h * ar;
  if (B.pull >= 0) {
    B.pull -= h * ar;
    if (B.pull < 0) {
      B.pull = -1;
      B.ring = F.ring;
      for (const z of B.lines) ring(g, e, z, F.bell);
      B.lines = [];
    }
    return;
  }
  if (B.ring <= 0 && onScreen(g, e) && g.spells.filter((s) => s.note != null).length + F.bells <= g.cfg.boss.most) {
    B.pull = B.windup = F.windup;
    B.lines = [clamp(w.z, g.edge[0], g.edge[1])];
    if (F.bells > 1) { const d = g.rng() < 0.5 ? -0.3 : 0.3, z = B.lines[0] + d; B.lines.push(clamp(z < g.edge[0] || z > g.edge[1] ? B.lines[0] - d : z, g.edge[0], g.edge[1])); }
    say(g, "boss-pull", { enemy: e.id, lines: [...B.lines], secs: F.windup });
    return;
  }
  // two bats, now and then
  if (F.bats) {
    B.bats -= h * ar;
    if (B.bats <= 0 && g.enemies.filter((o) => alive(o) && o.kind === "bat").length === 0) { B.bats = F.bats; for (const k of [0, 1]) spawnOne(g, { kind: "bat", at: g.cam + widthOf(g) + 40 + k * 120 - g.wizard.x, notes: e.pool, plain: true, adds: true }, k); say(g, "boss-bats", { enemy: e.id, kind: e.kind }); }
  }
  // too near: he swings the rope's end
  const reach = Math.abs(e.x - T.x);
  if (e.wind < 0) { e.cd -= h * ar; if (reach <= e.K.reach && Math.abs(e.z - T.z) <= 0.24 && e.cd <= 0) { e.wind = e.K.windup; say(g, "windup", { enemy: e.id, kind: e.kind }); } } else {
    e.wind -= h * ar;
    if (e.wind <= 0) { e.wind = -1; e.cd = e.K.every - e.K.windup; const near = [w, ...g.allies.filter((a) => a.hp > 0)].filter((P) => Math.abs(e.x - P.x) <= e.K.reach + 16 && Math.abs(e.z - P.z) <= 0.28); for (const P of near) hurtPrey(g, e, P, e.hit); if (!near.length) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "step" }); } }
  }
}
// a bell on its way, with a note of its own over it
function ring(g, e, z, K) {
  const side = e.x >= g.wizard.x ? 1 : -1, id = gainNotes(g, "bell:", null), dm = g.diff ? g.diff.damage : 1;
  const s = { id: g.nextId++, from: e.id, x: e.x - side * 60, z, dir: -side, went: 0, hit: K.hit * dm, K, bell: true, phrase: id, note: id ? g.phrases[id].notes[0] : null };
  g.spells.push(s);
  say(g, "bell", { enemy: e.id, spell: s.id, note: s.note });
}
export function pop(g, s, how) {
  const i = g.spells.indexOf(s);
  if (i >= 0) g.spells.splice(i, 1);
  say(g, how === "met" ? "bellmet" : "spellgone", { spell: s.id, x: s.x, z: s.z, bell: !!s.bell });
}
// its note was played: a fireball goes to meet it
export const bellFor = (g, midi) => { let best = null; for (const s of g.spells) if (s.note === midi && !s.met && (!best || Math.abs(s.x - g.wizard.x) < Math.abs(best.x - g.wizard.x))) best = s; return best; };
export function counter(g, s) {
  s.met = g.cfg.boss.counterFlight;
  g.stats.countered++;
  g.stats.right++;
  say(g, "counter", { spell: s.id, midi: s.note, x: s.x, z: s.z });
}

/* ------------------------------------------------------ the Carousel Baron -- */
// where he is on his round: the middle is kept some way ahead of you, and follows slowly
function onRound(g, e, F, a = e.boss.a) { const B = e.boss; return { x: B.cx + Math.cos(a) * F.wide * B.grown, z: clamp(0.5 + Math.sin(a) * F.deep * B.grown, g.edge[0], g.edge[1]) }; }
const START = {
  baron: (g) => ({ a: 0, dir: 1, cx: g.wizard.x + 300, grown: 0, turnIn: 5, rearT: -1, hitT: 0, foalIn: 6, ring: 3 }),
  king: (g, e) => ({ act: 0, wait: 1.2, doing: null, mark: null, hopT: 0, up: 0, spot: { x: e.x, z: 0.5 } }),
};
const ENTER = {
  // three turns, each wider than the one before, and no way of stopping
  baron(g, e, h) {
    const B = e.boss, C = g.cfg.boss, F = phaseOf(g, e), k = clamp(B.t / C.enter, 0, 1);
    if (!B.began) { B.began = true; B.cx = g.wizard.x + F.far; }
    B.a = -Math.PI * 0.2 + k * k * Math.PI * 4.2;
    B.grown = clamp(k * 1.15, 0.12, 1);
    const p = onRound(g, e, F), was = e.x;
    e.x = p.x + Math.max(0, 1 - k * 3) * 700; e.z = p.z; e.vx = (e.x - was) / h;
    if (k > 0.25 && !B.landed) { B.landed = true; say(g, "boss-land", { enemy: e.id, kind: e.kind, x: e.x, z: e.z }); }
    if (k >= 1) B.grown = 1;
  },
  // a scarecrow like any other, till he pulls himself out of the ground and grows
  king(g, e, h) {
    const B = e.boss, C = g.cfg.boss;
    e.x = B.to - 120; e.z = 0.5; e.y = 0;
    B.up = clamp((B.t - C.enter * 0.35) / (C.enter * 0.4), 0, 1);
    if (B.up >= 1 && !B.landed) { B.landed = true; say(g, "boss-land", { enemy: e.id, kind: e.kind, x: e.x, z: e.z }); }
  },
};
const RAGE = {
  baron(g, e, h) { const B = e.boss, F = phaseOf(g, e); B.a += B.dir * ((Math.PI * 2) / F.round) * 0.5 * h; const p = onRound(g, e, F), was = e.x; e.x = p.x; e.z = p.z; e.vx = (e.x - was) / h; B.ring = 1.4; B.turnIn = F.turn; B.foalIn = 4; },
  king(g, e, h) { const B = e.boss; e.y = Math.max(0, e.y - 600 * h); B.doing = null; B.act = 0; B.wait = 0.8; },
};
const FIGHT = {
  baron(g, e, h, F) {
    const B = e.boss, w = g.wizard, A = bossArena(g), maxWide = Math.max(0, (A.hi - A.lo) / 2), wide = Math.min(F.wide, maxWide);
    const want = clamp(w.x + F.far, A.lo + wide, A.hi - wide), mv = g.diff ? g.diff.moveSpeed : 1, ar = g.diff ? g.diff.attackRate : 1;
    B.cx += clamp(want - B.cx, -70 * mv * h, 70 * mv * h);
    B.cx = clamp(B.cx, A.lo + wide, A.hi - wide);
    B.hitT = Math.max(0, B.hitT - h * ar);
    // now and then he tears his horse about, and it goes the other way round
    if (B.rearT >= 0) { B.rearT -= h * ar; e.vx = 0; if (B.rearT < 0) { B.rearT = -1; B.dir *= -1; B.turnIn = F.turn * (0.7 + 0.6 * g.rng()); say(g, "boss-about", { enemy: e.id, dir: B.dir }); } } else {
      if (F.turn && (B.turnIn -= h * ar) <= 0) { B.rearT = F.rear; say(g, "boss-rear", { enemy: e.id, secs: F.rear }); }
      B.a += B.dir * ((Math.PI * 2) / F.round) * mv * h;
      const p = onRound(g, e, F), was = e.x;
      e.x = p.x; e.z = p.z; e.vx = (e.x - was) / h;
      e.face = e.vx >= 0 ? 1 : -1;
      // whoever stands where he rides
      if (B.hitT <= 0) for (const o of [w, ...g.allies.filter((a) => a.hp > 0)]) if (Math.abs(o.x - e.x) <= F.near && Math.abs(o.z - e.z) <= F.depth) { B.hitT = F.every; say(g, "boss-ram", { enemy: e.id }); hurtPrey(g, e, o, F.hit * (e.hit / e.K.hit)); }
    }
    // brass rings off his carousel
    B.ring -= h * ar;
    if (B.pull >= 0) {
      B.pull -= h * ar;
      if (B.pull < 0) { B.pull = -1; B.ring = F.ring; const d = g.rng() < 0.5 ? 1 : -1; for (let i = 0; i < F.rings; i++) loop(g, e, F.loop, i, d); }
    } else if (B.ring <= 0 && onScreen(g, e) && noted(g) + F.rings <= g.cfg.boss.most) { B.pull = B.windup = F.windup; say(g, "boss-pull", { enemy: e.id, kind: e.kind, lines: [], secs: F.windup }); }
    if (F.foals && (B.foalIn -= h * ar) <= 0 && !g.enemies.some((o) => alive(o) && o.adds)) { B.foalIn = F.foals; spawnOne(g, { kind: g.cfg.boss.baron.foal, at: g.cam + widthOf(g) + 60 - w.x, notes: e.pool, plain: true, adds: true }, 0); say(g, "boss-bats", { enemy: e.id, kind: e.kind }); }
  },
  king(g, e, h, F) {
    const B = e.boss, w = g.wizard, mv = g.diff ? g.diff.moveSpeed : 1, ar = g.diff ? g.diff.attackRate : 1;
    e.vx = 0;
    if (!B.doing) {
      e.face = e.x >= w.x ? -1 : 1;
      if ((B.wait -= h * ar) > 0) return;
      const act = F.act[B.act++ % F.act.length];
      if (act === "rest") { B.wait = F.rest; return; }
      B.doing = act; B.dt = 0;
      if (act === "crows") { if (noted(g) + F.crows > g.cfg.boss.most) { B.doing = null; B.wait = 0.5; return; } B.pull = B.windup = F.windup; say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "crows", lines: [], secs: F.windup }); }
      else if (act === "straw") { B.pull = B.windup = F.windup; B.lines = [clamp(w.z, g.edge[0], g.edge[1])]; if (F.straw > 1) B.lines.push(clamp(w.z + (w.z > 0.5 ? -0.36 : 0.36), g.edge[0], g.edge[1])); say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "straw", lines: [...B.lines], secs: F.windup }); }
      else if (act === "leap") { B.mark = { x: w.x, z: w.z, near: F.leap.near, depth: F.leap.depth, t: F.leap.mark }; B.windup = F.leap.mark; say(g, "boss-crouch", { enemy: e.id, x: w.x, z: w.z, secs: F.leap.mark }); }
      else { const A = bossArena(g), at = clamp(w.x + F.keep, A.lo, A.hi), far = F.hop.far * (act === "back" ? 2.4 : 1), d = clamp(at - e.x, -far, far); B.doing = "hop"; B.high = F.hop.high * (act === "back" ? 2 : 1); B.hopTime = F.hop.time * (act === "back" ? 1.4 : 1); B.hx0 = e.x; B.hz0 = e.z; B.hx1 = clamp(e.x + d, A.lo, A.hi); B.hz1 = clamp(e.z + clamp(w.z - e.z, -0.2, 0.2) + (B.act % 2 ? 0.12 : -0.12), g.edge[0] + 0.1, g.edge[1] - 0.1); say(g, "boss-hop", { enemy: e.id }); }
      return;
    }
    B.dt += h * (B.doing === "hop" || B.doing === "leap" ? mv : ar);
    if (B.doing === "hop") {
      const k = Math.min(1, B.dt / B.hopTime);
      e.x = B.hx0 + (B.hx1 - B.hx0) * k; e.z = B.hz0 + (B.hz1 - B.hz0) * k; e.y = Math.sin(k * Math.PI) * B.high; e.vx = ((B.hx1 - B.hx0) / B.hopTime) * mv;
      if (k >= 1) { e.y = 0; done(); say(g, "boss-thump", { enemy: e.id, x: e.x, z: e.z }); }
    } else if (B.doing === "leap") {
      const L = F.leap;
      if (B.dt < L.mark) { B.mark.t = L.mark - B.dt; B.hx0 = e.x; B.hz0 = e.z; return; }
      const k = Math.min(1, (B.dt - L.mark) / L.time);
      e.x = B.hx0 + (B.mark.x - B.hx0) * k; e.z = B.hz0 + (B.mark.z - B.hz0) * k; e.y = Math.sin(k * Math.PI) * L.high; e.vx = ((B.mark.x - B.hx0) / L.time) * mv;
      if (k >= 1) {
        e.y = 0; let any = false;
        for (const o of [w, ...g.allies.filter((a) => a.hp > 0)]) if (Math.abs(o.x - e.x) <= L.near && Math.abs(o.z - e.z) <= L.depth) { if (!o.ally) any = true; hurtPrey(g, e, o, L.hit * (e.hit / e.K.hit)); }
        if (!any) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "leap" }); }
        say(g, "boss-thump", { enemy: e.id, x: e.x, z: e.z, big: true });
        B.mark = null; done();
      }
    } else {
      B.pull -= h * ar;
      if (B.pull >= 0) return;
      B.pull = -1;
      const dir = e.x >= w.x ? -1 : 1;
      if (B.doing === "straw") { for (const z of B.lines) { const s = { id: g.nextId++, from: e.id, x: e.x + dir * 70, z, dir, went: 0, hit: F.whirl.hit * (e.hit / e.K.hit), K: F.whirl, straw: true }; g.spells.push(s); say(g, "straw", { enemy: e.id, spell: s.id }); } B.lines = []; }
      else for (let i = 0; i < F.crows; i++) crow(g, e, F, i, i >= F.crows - F.behind ? -dir : dir);
      done();
    }
    function done() { B.doing = null; B.pull = -1; B.wait = F.pause; }
  },
};
// a brass ring with a note of its own over it, round the spot where you stand
function loop(g, e, K, i, d) {
  const w = g.wizard, id = gainNotes(g, "bell:", null), a0 = Math.atan2(((e.z - w.z) * g.cfg.street.depth) / 0.55, e.x - w.x) + i * Math.PI, dm = g.diff ? g.diff.damage : 1;
  const s = { id: g.nextId++, from: e.id, loop: true, cx: w.x, cz: w.z, a: a0, r: K.from, spin: K.spin * d, t: 0, x: w.x + Math.cos(a0) * K.from, z: w.z, dir: -1, went: 0, hit: K.hit * dm, K, bell: true, phrase: id, note: id ? g.phrases[id].notes[0] : null };
  g.spells.push(s);
  say(g, "bell", { enemy: e.id, spell: s.id, note: s.note, kind: e.kind });
}
// a crow on its way, swaying, with a note of its own
function crow(g, e, F, i, dir) {
  const w = g.wizard, K = F.crow, id = gainNotes(g, "bell:", null), z = clamp(w.z + [0, -0.22, 0.22][i % 3], g.edge[0], g.edge[1]), x = dir === (e.x >= w.x ? -1 : 1) ? e.x + dir * (40 - i * 70) : w.x - dir * (widthOf(g) * 0.42);
  const s = { id: g.nextId++, from: e.id, x, z, z0: z, sway: K.sway, swing: i * 2.1, dir, went: 0, hit: K.hit * (e.hit / e.K.hit), K, bell: true, crow: true, phrase: id, note: id ? g.phrases[id].notes[0] : null };
  g.spells.push(s);
  say(g, "bell", { enemy: e.id, spell: s.id, note: s.note, kind: e.kind });
}
// the seven new ones (Lionel, #3808), each in its own file in bosses/; joined on first use, not as this file loads,
// because bosses/ imports core.js, which imports this file, so whichever of them is loaded first, BOSSES is ready
let joined = false;
function join() { if (joined) return; joined = true; for (const [kind, b] of Object.entries(BOSSES)) { START[kind] = b.start; ENTER[kind] = b.enter; RAGE[kind] = b.rage; FIGHT[kind] = b.fight; } }

/* ----------------------------------------- the Music Box, of Claude's Für Elise -- */
// its own file, bosses/music-box.js; here it only takes its place in the four tables
import * as musicBox from "./bosses/music-box.js";
Object.assign(START, { musicbox: musicBox.start }); Object.assign(ENTER, { musicbox: musicBox.enter }); Object.assign(RAGE, { musicbox: musicBox.rage }); Object.assign(FIGHT, { musicbox: musicBox.fight });
// and the Cuckoo Clock, at the end of the forest (level 20): bosses/cuckoo.js, the box's way of playing and its own cones
import * as cuckoo from "./bosses/cuckoo.js";
Object.assign(START, { cuckoo: cuckoo.start }); Object.assign(ENTER, { cuckoo: cuckoo.enter }); Object.assign(RAGE, { cuckoo: cuckoo.rage }); Object.assign(FIGHT, { cuckoo: cuckoo.fight });
// and the great will-o'-the-wisps of the night marsh, the bosses of Feux follets: bosses/wisp.js, the box's way of
// playing, and each its own on top
import * as wisp from "./bosses/wisp.js";
for (const k of wisp.KINDS) Object.assign(START, { [k]: wisp.start }), Object.assign(ENTER, { [k]: wisp.enter }), Object.assign(RAGE, { [k]: wisp.rage }), Object.assign(FIGHT, { [k]: wisp.fight });
