// The priest against Edward, boss level by boss level: a fair player plays each whole level (its waves, then its
// boss) with the cards and the soldiers he would have by then, and the same hands play both wizards.
//
//   node tools/priest-balance.mjs                 every boss level, 8 seeds each
//   node tools/priest-balance.mjs 10 30 --seeds 4 just those
//
// tests/priest_test.mjs plays one of them with the same player (playLevel).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, compileLevel, settingsOf } from "../web/js/levels.js";
import { compileStops } from "../web/js/boss-stops.js";
import * as core from "../web/js/core.js";
import { newRun, offer, pick } from "../web/js/campaign.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (f) => JSON.parse(fs.readFileSync(path.join(WEB, f), "utf8"));
const partials = read("attack/partials.json"), settings = settingsOf(read("data/settings.json")), data = read("data/levels.json");
export const VIENNA = { ...CONFIG, levels: compileLevels(CONFIG, data, partials, settings) };
VIENNA.stops = compileStops(VIENNA, data, partials, settings, compileLevel);
export const ELISE = { ...CONFIG, levels: compileLevels(CONFIG, read("data/elise-levels.json"), partials, settings), stops: [] };
// every boss: the numbered ones, the five stops on the first map, and Für Elise's two, the Music Box and the Cuckoo Clock
export const BOSS_LEVELS = [[VIENNA, 10], [VIENNA, 20], [VIENNA, 30], [VIENNA, 40], [VIENNA, 50], [VIENNA, 901], [VIENNA, 902], [VIENNA, 903], [VIENNA, 904], [VIENNA, 905], [ELISE, 10], [ELISE, 20]];
const levelOf = (cfg, n) => cfg.levels.find((l) => l.n === n) || cfg.stops.find((l) => l.n === n);
export const nameOf = (cfg, n) => { const L = levelOf(cfg, n), b = L.waves.at(-1).foes.find((f) => cfg.enemies[f.kind].boss); return `${cfg === ELISE ? "Elise " : ""}${n > 900 ? "stop " + n : "level " + n} (${cfg.enemies[b.kind].name})`; };

// what he has by then: the first card offered after every level, his experience, and two soldiers from every
// recruitment before it (swordsman and archer, as recruitment sends them)
const strengthOf = (cfg, n) => { const L = levelOf(cfg, n); return Math.min(50, L.stop ? L.strength : n); };
export function kitFor(cfg, n, seed = 5) {
  const upTo = strengthOf(cfg, n), r = newRun(seed);
  for (let k = 1; k < upTo; k++) { const o = offer(VIENNA, r, k); r.todo = ["cards:" + k]; pick(VIENNA, r, k, o[0]); }
  const army = [];
  for (let k = 5; k < upTo; k += 5) for (const kind of ["swordsman", "archer"]) if (army.length < CONFIG.recruit.party) army.push({ id: "a" + (army.length + 1), kind, name: "Soldier " + (army.length + 1), power: CONFIG.recruit.power });
  return { cards: r.cards, xp: { level: upTo, have: 0 }, army };
}

// what is about to land where he would stand: a boss's marks, and whatever flies along a line at him
function danger(g, x, z) {
  let d = 0;
  for (const e of g.enemies) {
    const B = e.boss; if (!B || e.hp <= 0) continue;
    for (const Z of B.warn || []) {
      if (Z.t != null && Z.t > 1.5) continue;
      if (Z.shape === "lane" && x >= Math.min(Z.x0, Z.x1) - 40 && x <= Math.max(Z.x0, Z.x1) + 40 && Math.abs(z - Z.z) <= Z.depth + 0.07) d += 3;
      if (Z.shape === "spot" && ((x - Z.x) / (Z.near + 50)) ** 2 + ((z - Z.z) / (Z.depth + 0.07)) ** 2 <= 1) d += 3;
    }
    if (e.kind === "ferryman" && B.lamps) for (const l of B.lamps) if (Math.abs(z - l.z) < 0.2) d += 2;
    if (B.tunes) for (const q of [...(B.lanes || []), ...(B.tunes || []).filter((s) => (s.x - g.wizard.x) * s.dir < 0 && Math.abs(s.x - g.wizard.x) < 500).map((s) => s.z)]) if (Math.abs(q - z) < 0.2) d += 2;
  }
  for (const s of g.spells) {
    if (s.met != null || !s.K) continue;
    if (s.fly === "wall") { const ahead = (g.wizard.x - s.x) * s.dir, eta = Math.max(0, s.wait || 0) + Math.max(0, s.grow || 0) + Math.max(0, ahead - 40) / s.K.speed; if (ahead > -s.thick && eta < 2.2 && (z < s.gap[0] + 0.04 || z > s.gap[1] - 0.04)) d += 4 + (2.2 - eta) * 2; continue; }
    if (s.fly === "lob") { if (((x - s.x1) / 150) ** 2 + ((z - s.z1) / (s.Z.depth + 0.07)) ** 2 <= 1) d += 3; continue; }
    if ((g.wizard.x - s.x) * (s.dir || 0) <= -20 && s.fly !== "boomerang") continue;
    const t = Math.abs(g.wizard.x - s.x) / Math.max(60, s.K.speed || 200);
    if (t > 1.6 || (s.note != null && t > 0.8)) continue;
    if (Math.abs(z - (s.z + (s.vz || 0) * t)) <= (s.K.depth || 0.12) + 0.06) d += s.note != null ? 1 : 2;
  }
  for (const e of g.enemies) if (e.hp > 0 && e.mode === "charge" && Math.abs(z - e.z) < 0.2 && (g.wizard.x - e.x) * (e.run || 0) > 0) d += 3;      // a horse on its run
  return d;
}

// a fair player: one note every `beat` seconds; a bell's note once it has been in view `react` seconds; what he
// has begun, to its end; a friend's card when there is one; the nearest creature's music otherwise (the priest, in a
// boss fight, turns the boss's followers first and plays the boss's music to heal). He walks on when nobody is in
// reach, steps back from whoever is at his elbow, keeps his distance from a boss, and steps out of what comes at him
// (a casual player: slower, looks up from the keys only every `look` seconds, and plays a wrong note now and then)
export const PLAYERS = { good: { beat: 0.42, react: 0.55, look: 0, slip: 0 }, casual: { beat: 0.75, react: 0.9, look: 0.6, slip: 0.08 } };
export function playLevel(cfg, n, { wizard = 1, seed = 3, beat = 0.42, react = 0.55, look = 0, slip = 0, kit = kitFor(cfg, n), army = kit.army, most = 900, dodge = true, difficulty = "normal" } = {}) {
  const g = core.createGame({ cfg, level: n, seed, fire: "each", cards: kit.cards, xp: kit.xp, wizard, allies: army.map((a) => ({ ...a })), difficulty });
  const w = g.wizard, dt = 0.05, held = new Set(), seen = new Map(), luck = core.rngOf(seed * 13 + 1);
  let lookT = 0, plan = { x: 0, z: w.z };
  const out = { converted: 0, home: 0, mended: 0, calls: 0, hurt: 0, bossAt: null, sideAtBoss: 0, wrong: 0, firstBossNote: null };
  const press = (dir, on) => { if (on !== held.has(dir)) { core.move(g, dir, on, "bot"); if (on) held.add(dir); else held.delete(dir); } };
  const strike = (m) => { core.keyDown(g, m); core.keyUp(g, m); };
  let t = 0, next = 0;
  while (t < most && !/won|lost/.test(g.phase)) {
    const boss = g.enemies.find((e) => e.K.boss && e.hp > 0);
    if (boss && out.bossAt == null && boss.boss && boss.boss.state === "fight") { out.bossAt = t; out.sideAtBoss = g.allies.filter((a) => a.hp > 0).length; }
    let wantX = 0, bestZ = w.z;
    const live = g.enemies.filter((e) => e.hp > 0 && !e.safe && core.onScreen(g, e));
    if (boss) { const gap = boss.x - w.x, R = core.rangeOf(g); wantX = Math.abs(gap) > R * 0.82 ? Math.sign(gap) : Math.abs(gap) < 300 ? -Math.sign(gap) : 0; }
    else if (!live.some((e) => core.inRange(g, e))) wantX = /won|lost|outro/.test(g.phase) ? 0 : 1;
    else if (live.some((e) => !e.K.fly && !e.up && Math.abs(e.x - w.x) < 150 && Math.abs(e.z - w.z) < 0.25)) wantX = -1;
    if (dodge) {
      const here = danger(g, w.x, w.z);
      let best = here + 0.001;
      for (let z = 0.12; z <= 0.88; z += 0.04) { const d = danger(g, w.x, z) + Math.abs(z - w.z) * 0.6; if (d < best - 0.2) { best = d; bestZ = z; } }
      if (here > 0) for (const x of [w.x - 160, w.x + 160]) { const d = danger(g, x, w.z) + 0.3; if (d < best) { best = d; bestZ = w.z; wantX = Math.sign(x - w.x); } }
    }
    if ((lookT -= dt) <= 0) { lookT = look; plan = { x: wantX, z: bestZ }; }
    press("up", plan.z < w.z - 0.02); press("down", plan.z > w.z + 0.02); press("left", plan.x < 0); press("right", plan.x > 0);
    if (t >= next && g.phase !== "gather" && g.phase !== "outro") {
      next = t + beat;
      let played = false;
      if (slip && luck() < slip && g.phase === "fight") { strike(g.H.low + Math.floor(luck() * (g.H.high - g.H.low))); played = true; }
      for (const s of g.spells) {
        if (s.note == null || s.met != null) continue;
        if (!seen.has(s.id)) seen.set(s.id, t);
        if (t - seen.get(s.id) < react) continue;
        strike(s.note); played = true; break;
      }
      if (!played && g.attack) { const P = g.phrases[g.attack.phrase], i = core.wants(P, g.attack); if (i.length) { for (const k of i) strike(P.notes[k]); played = true; } }
      if (!played && g.phase === "fight") { const f = g.allies.find((a) => a.hp > 0 && a.phrase && core.onScreen(g, a)); if (f) { for (const m of core.firsts(g.phrases[f.phrase])) strike(m); played = true; } }
      if (!played) {
        const turnFirst = g.P.priest && boss;
        const e = g.enemies.filter((o) => o.hp > 0 && o.phrase && !o.safe && core.onScreen(g, o) && core.inRange(g, o) && !core.spoken(g, o))
          .sort((a, b) => (turnFirst ? (a.K.boss ? 1 : 0) - (b.K.boss ? 1 : 0) : (b.K.boss ? 1 : 0) - (a.K.boss ? 1 : 0)) || core.dist(g, a) - core.dist(g, b))[0];
        if (e) for (const m of core.firsts(g.phrases[e.phrase])) strike(m);
      }
    }
    core.step(g, dt); t += dt;
    for (const ev of core.drain(g)) {
      if (ev.type === "converted") { out.converted++; if (ev.home) out.home++; }
      if (ev.type === "heal" && ev.mend) out.mended += ev.n;
      if (ev.type === "mend") out.mended += ev.n || 0;
      if (ev.type === "call") out.calls++;
      if (ev.type === "hurt") out.hurt++;
      if (ev.type === "wrong") out.wrong++;
    }
  }
  return { ...out, g, t, won: g.phase === "won", lost: g.phase === "lost", hp: w.hp, maxHp: w.maxHp, bossTime: out.bossAt == null ? 0 : t - out.bossAt };
}

// as a table: for each boss level, how often each wizard wins, in how long, and the priest's side
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
  const seeds = +opt("--seeds", 8), who = opt("--player", "casual"), P = PLAYERS[who], difficulty = opt("--difficulty", "normal"), bare = args.includes("--no-army");
  const only = args.filter((a, i) => /^\d+$/.test(a) && !/^--/.test(args[i - 1] || "")).map(Number);
  const list = only.length ? BOSS_LEVELS.filter(([cfg, n]) => only.includes(n)) : BOSS_LEVELS;
  const pct = (a, b) => Math.round((100 * a) / b) + "%";
  console.log(`seeds ${seeds}; a ${who} player (a note every ${P.beat} s, looks up every ${P.look} s, ${Math.round(P.slip * 100)}% wrong notes); ${difficulty}; cards, experience and ${bare ? "no soldiers" : "soldiers"} as by then`);
  for (const [cfg, n] of list) {
    const kit = kitFor(cfg, n), row = {};
    for (const wizard of [1, 8]) {
      const runs = Array.from({ length: seeds }, (_, i) => playLevel(cfg, n, { wizard, seed: 11 + i * 7, kit, ...P, difficulty, army: bare ? [] : kit.army }));
      const won = runs.filter((r) => r.won), mean = (f, l = won) => (l.length ? l.reduce((a, r) => a + f(r), 0) / l.length : 0);
      row[wizard] = `${pct(won.length, seeds)} won, ${Math.round(mean((r) => r.t))} s (boss ${Math.round(mean((r) => r.bossTime))} s), hp left ${pct(mean((r) => r.hp / r.maxHp), 1)}` + (wizard === 8 ? `, side at boss ${mean((r) => r.sideAtBoss, runs).toFixed(1)}, converted ${mean((r) => r.converted, runs).toFixed(1)}` : "") + (runs.length - won.length ? `, lost ${runs.filter((r) => r.lost).length}, unfinished ${runs.filter((r) => !r.won && !r.lost).length}` : "");
    }
    console.log(`${nameOf(cfg, n)}\n  Edward: ${row[1]}\n  priest: ${row[8]}`);
  }
}
