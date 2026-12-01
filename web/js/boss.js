// The Bellringer: his entrance, his bells, his two phases and his end. Pure;
// core.js calls in here. Numbers: config.boss.
import { say, alive, clamp, givePhrase, gainNotes, hurtPrey, preyOf, spawnOne, onScreen, widthOf } from "./core.js";

export const bossOf = (g) => g.enemies.find((e) => e.K.boss) || null;
const phaseOf = (g, e) => g.cfg.boss.phases[e.boss.phase - 1];

export function enterBoss(g, e) {
  e.boss = { phase: 1, state: "enter", t: 0, ring: 2.2, pull: -1, lines: [], bats: 8, from: e.x };
  e.safe = true;
  e.x = g.cam + widthOf(g) + 220;
  e.z = 0.5;
  e.boss.from = e.x;
  e.boss.to = g.wizard.x + 640;
  say(g, "boss-enter", { enemy: e.id, secs: g.cfg.boss.enter });
}
export function moveBoss(g, e, h) {
  const B = e.boss, C = g.cfg.boss, w = g.wizard;
  if (!B) return;
  B.t += h;
  e.face = e.x >= w.x ? -1 : 1;
  if (B.state === "enter") {
    // he swings in on his rope, lands with a thump, and rings
    const k = clamp(B.t / (C.enter * 0.5), 0, 1);
    e.x = B.from + (B.to - B.from) * (1 - (1 - k) * (1 - k));
    e.y = Math.sin(Math.min(1, k) * Math.PI * 0.5 + Math.PI * 0.5) * 330;
    if (k >= 1 && !B.landed) { B.landed = true; e.y = 0; say(g, "boss-land", { enemy: e.id, x: e.x, z: e.z }); }
    if (B.t >= C.enter) { B.state = "fight"; B.t = 0; e.safe = false; e.y = 0; givePhrase(g, e); say(g, "boss-fight", { enemy: e.id }); }
    return;
  }
  if (B.state === "rage") {
    if (B.t >= C.rage) { B.state = "fight"; B.t = 0; e.safe = false; B.ring = 0.9; B.bats = 3.5; givePhrase(g, e); }
    return;
  }
  if (B.phase === 1 && e.hp <= e.maxHp * C.half) {
    B.phase = 2; B.state = "rage"; B.t = 0; B.pull = -1; e.safe = true; e.phrase = null; e.wind = -1;
    if (g.attack && g.attack.target === e.id) g.attack = null;
    g.queue = g.queue.filter((q) => q.target !== e.id);
    for (const s of [...g.spells]) if (s.note != null) pop(g, s, "gone");
    say(g, "boss-rage", { enemy: e.id });
    return;
  }
  const F = phaseOf(g, e), T = preyOf(g, e), gap = Math.abs(e.x - w.x), side = e.x >= w.x ? 1 : -1;
  // he lines up slowly, and comes as near as he likes
  if (B.pull < 0) {
    e.z += clamp(clamp(w.z, 0.22, 0.78) - e.z, -e.K.depth * h, e.K.depth * h);
    if (gap > F.keep) { e.x -= side * F.speed * h; e.vx = -side * F.speed; } else if (gap < F.keep - 120) { e.x += side * F.speed * 0.6 * h; e.vx = side * F.speed * 0.6; }
  }
  // the rope
  B.ring -= h;
  if (B.pull >= 0) {
    B.pull -= h;
    if (B.pull < 0) {
      B.pull = -1;
      B.ring = F.ring;
      for (const z of B.lines) ring(g, e, z, F.bell);
      B.lines = [];
    }
    return;
  }
  if (B.ring <= 0 && onScreen(g, e) && g.spells.filter((s) => s.note != null).length + F.bells <= g.cfg.boss.most) {
    B.pull = F.windup;
    B.lines = [clamp(w.z, g.edge[0], g.edge[1])];
    if (F.bells > 1) { const d = g.rng() < 0.5 ? -0.3 : 0.3, z = B.lines[0] + d; B.lines.push(clamp(z < g.edge[0] || z > g.edge[1] ? B.lines[0] - d : z, g.edge[0], g.edge[1])); }
    say(g, "boss-pull", { enemy: e.id, lines: [...B.lines], secs: F.windup });
    return;
  }
  // two bats, now and then
  if (F.bats) {
    B.bats -= h;
    if (B.bats <= 0 && g.enemies.filter((o) => alive(o) && o.kind === "bat").length === 0) { B.bats = F.bats; for (const k of [0, 1]) spawnOne(g, { kind: "bat", at: g.cam + widthOf(g) + 40 + k * 120 - g.wizard.x, notes: e.pool, plain: true, adds: true }, k); say(g, "boss-bats", { enemy: e.id }); }
  }
  // too near: he swings the rope's end
  const reach = Math.abs(e.x - T.x);
  if (e.wind < 0) { e.cd -= h; if (reach <= e.K.reach && Math.abs(e.z - T.z) <= 0.24 && e.cd <= 0) { e.wind = e.K.windup; say(g, "windup", { enemy: e.id, kind: e.kind }); } } else {
    e.wind -= h;
    if (e.wind <= 0) { e.wind = -1; e.cd = e.K.every - e.K.windup; const near = [w, ...g.allies.filter((a) => a.hp > 0)].filter((P) => Math.abs(e.x - P.x) <= e.K.reach + 16 && Math.abs(e.z - P.z) <= 0.28); for (const P of near) hurtPrey(g, e, P, e.hit); if (!near.length) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "step" }); } }
  }
}
// a bell on its way, with a note of its own over it
function ring(g, e, z, K) {
  const side = e.x >= g.wizard.x ? 1 : -1, id = gainNotes(g, "bell:", null);
  const s = { id: g.nextId++, from: e.id, x: e.x - side * 60, z, dir: -side, went: 0, hit: K.hit, K, bell: true, phrase: id, note: id ? g.phrases[id].notes[0] : null };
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
