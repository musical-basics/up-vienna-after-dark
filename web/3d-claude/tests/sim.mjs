// Plays the rules without a page, many evenings in a moment: a player who reads a note every `gap` seconds, misses some,
// walks out of warnings after a moment's thought, and uses the ghosts and spells now and then.
//   node tests/sim.mjs <set> <hand> <gap> <wrong> <runs>
import fs from "node:fs";
import { Game, DT, SKILLS } from "../js/rules.js";
import { maker, TAU } from "../js/util.js";
import { PASSAGES, free, cellOf, AREAS } from "../js/map.js";
import { PACE } from "../js/sets.js";

export function play({ set = "first", hand = "r", gap = 0.9, wrong = 0.1, seed = 1, skills = 0.5, dodge = 0.75, react = 0.55, area = 0, max = 1500 }) {
  const cards = JSON.parse(fs.readFileSync(new URL(`../data/cards-${set}-${hand}.json`, import.meta.url))), P = PACE[set] || {}, g = new Game({ cards, seed, area, pace: P.pace, hard: P.hard }), rnd = maker(seed * 77 + 5); let next = 1, log = [], flee = null, think = 0; const areaT = []; let falls = 0, minHp = 100;
  while (g.state !== "won" && g.t < max) {
    for (const e of g.drain()) { if (e.type === "area") areaT.push([e.i, Math.round(g.t)]); if (e.type === "lost") falls++; if (e.type === "wave") log.push(`${Math.round(g.t)} ${e.say} hp${Math.round(g.hero.hp)}`); }
    if (g.state === "lost") { if (falls >= 12) break; g.retry(); }
    const h = g.hero; minHp = Math.min(minHp, h.hp);
    // walking: out of a warning if he has seen it long enough, through an open gate, toward creatures he cannot see yet
    const danger = g.zones.filter((z) => z.t > react && g.inside(z, h, 0.5)); const shot = null; void shot;
    if (danger.length && !flee && rnd() < dodge) { let best = null, bs = -1e9; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, x = h.x + Math.cos(a) * 2.8, z = h.z + Math.sin(a) * 2.8; if (!free(cellOf(x, z), g.gates)) continue; const s = -g.zones.filter((q) => g.inside(q, { x, z }, 0.5)).length * 10 - g.foes.filter((f) => Math.hypot(f.x - x, f.z - z) < 1.6).length; if (s > bs) { bs = s; best = { x, z }; } } if (best) { g.setGoal(best.x, best.z); flee = g.t + 0.7; } } else if (danger.length && !flee) flee = g.t + 1.1;
    if (flee && g.t > flee) flee = null;
    if (g.room.state === "walk") g.setMove(0, -1); else if (g.room.i === 3 && g.room.wave < 0) { if (!g.goal) { g.setMove(0, 0); g.setGoal(-33.5, -54); } } else if (g.room.state === "clear" && g.room.i < 3) { const a = AREAS[g.room.i + 1].start, q = PASSAGES[g.room.i]; void q; if (!g.goal) { g.setMove(0, 0); g.setGoal(a.x + (g.room.i === 1 ? -3 : 0), a.z + (g.room.i === 1 ? 0 : -3)); } } else { g.setMove(0, 0); if (!flee && g.foes.length && !g.foes.some((f) => f.open) && !g.goal) { const f = g.foes[0]; g.setGoal(h.x + (f.x - h.x) * 0.5, h.z + (f.z - h.z) * 0.5); } }
    if (g.t >= next && g.foes.some((f) => f.open)) {
      next = g.t + gap * (0.8 + rnd() * 0.4); const T = g.target || g.foes.filter((f) => f.open && !f.spent).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z))[0];
      if (T && !T.spent && T.card) { const w = g.wants(T.card)[0], p = T.card.p.notes[w]; g.note(rnd() < wrong ? p + (rnd() < 0.5 ? 1 : -1) : p); }
      if (++think % 6 === 0 && rnd() < skills) { const r = SKILLS.filter((s) => g.ready(s) && (s.id !== "mozart" || h.hp < 70) && (s.id !== "dome" || h.hp < 45)); if (r.length && g.foes.length > 1) g.cast(r[Math.floor(rnd() * r.length)].id); }
    }
    g.step(DT);
  }
  return { state: g.state, t: Math.round(g.t), falls, minHp: Math.round(minHp), hp: Math.round(g.hero.hp), right: g.stat.right, wrong: g.stat.wrong, kills: g.stat.kills, coins: g.stat.coins, areaT, log };
}
if (process.argv[1]?.endsWith("sim.mjs")) { const [set = "first", hand = "r", gap = 0.9, wrong = 0.1, runs = 5, verbose] = process.argv.slice(2); const all = []; for (let s = 1; s <= +runs; s++) { const r = play({ set, hand, gap: +gap, wrong: +wrong, seed: s }); const { log, ...o } = r; all.push(r); if (+runs < 6) console.log(JSON.stringify(o)); if (verbose) console.log(log.join("\n")); } const m = (k) => all.map(k).sort((a, b) => a - b), q = (l, f) => l[Math.floor((l.length - 1) * f)]; if (all.length > 5) console.log(`${set} ${hand} gap ${gap} wrong ${wrong}: won ${all.filter((r) => r.state === "won").length}/${all.length}, seconds ${q(m((r) => r.t), 0.5)}, lowest health ${q(m((r) => r.minHp), 0.1)}/${q(m((r) => r.minHp), 0.5)}/${q(m((r) => r.minHp), 0.9)}, falls ${all.reduce((s, r) => s + r.falls, 0)}, notes ${q(m((r) => r.right), 0.5)}, boss ${q(m((r) => r.t - r.areaT[r.areaT.length - 1][1]), 0.5)}s`); }
