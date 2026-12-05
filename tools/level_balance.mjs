// How a fair player fares on Vienna After Dark's numbered levels, whole: every wave and the boss, by the real rules
// (web/js/core.js and boss.js), with a simulated player. For each level and seed: won or not, the share of his health
// left at the end, the lowest it fell to, and the time.
//
//   node tools/level_balance.mjs 41 60            levels 41 to 60, 6 seeds each
//   node tools/level_balance.mjs 51 60 --seeds 10 --beat 0.5
//   node tools/level_balance.mjs 1 20 --elise       Claude's Für Elise, the forest, its two bosses with it
//   node tools/level_balance.mjs 1 15 --feux        Feux follets, the night marsh
//
// The fair player: one key (or one chord) every `beat` seconds; a note flying at him (a bell, a crow, a lamp's wisp)
// he meets once it has been in view `react` seconds; otherwise the creature nearest him, its phrase from the first
// note; he steps out of a marked line or spot before it lands, and out of a thrown spell's line or a rocking horse's;
// with nothing in reach he walks on. He comes to each level as a player who has won every level before it: that
// many experience levels, and the first upgrade card offered after each of them. No allies, ghosts, potions or
// shop upgrades, so the levels are compared on their own. tests/levels_51_60_test.mjs imports this file.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, compileLevel, settingsOf } from "../web/js/levels.js";
import { compileStops } from "../web/js/boss-stops.js";
import * as core from "../web/js/core.js";
import { newRun, offer, pick } from "../web/js/campaign.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");

// the campaign's levels and boss stops, compiled as the page compiles them
export function loadVienna() {
  const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
  const partials = read("attack/partials.json"), data = read("data/levels.json"), settings = settingsOf(read("data/settings.json"));
  const cfg = { ...CONFIG, levels: compileLevels(CONFIG, data, partials, settings) };
  cfg.stops = compileStops(cfg, data, partials, settings, compileLevel);
  return cfg;
}

// a piece campaign, as the page compiles it (?campaign=elise, ?campaign=feux): its own levels, no boss stops
export function loadPiece(file) {
  const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
  return { ...CONFIG, levels: compileLevels(CONFIG, read(file), read("attack/partials.json"), settingsOf(read("data/settings.json"))), stops: [] };
}
// Claude's Für Elise (the forest), and Feux follets (the night marsh)
export const loadElise = () => loadPiece("data/elise-levels.json");
export const loadFeux = () => loadPiece("data/feux-levels.json");

// what he brings: an experience level for every level won, and the first card offered after each
const KITS = new Map();
export function kitFor(cfg, upTo, seed = 5) {
  const key = `${upTo}:${seed}`;
  if (KITS.has(key)) return KITS.get(key);
  const r = newRun(seed);
  for (let n = 1; n < upTo; n++) { const o = offer(cfg, r, n); r.todo = ["cards:" + n]; if (o.length) pick(cfg, r, n, o[0]); }
  const kit = { cards: r.cards, xp: { level: upTo, have: 0 } };
  KITS.set(key, kit);
  return kit;
}

// how dangerous it is to stand at (x, z) in the next moment: a boss's marks, the Ferryman's lamps, spells on their
// way, a rocking horse rearing or charging
function danger(g, x, z) {
  let d = 0;
  for (const e of g.enemies) {
    if (e.hp <= 0) continue;
    const B = e.boss;
    if (B) {
      for (const Z of B.warn || []) {
        if (Z.t != null && Z.t > 1.5) continue;
        if (Z.shape === "lane" && x >= Math.min(Z.x0, Z.x1) - 40 && x <= Math.max(Z.x0, Z.x1) + 40 && Math.abs(z - Z.z) <= Z.depth + 0.07) d += 3;
        if (Z.shape === "spot" && ((x - Z.x) / (Z.near + 50)) ** 2 + ((z - Z.z) / (Z.depth + 0.07)) ** 2 <= 1) d += 3;
      }
      if (e.kind === "ferryman" && B.lamps) for (const l of B.lamps) if (Math.abs(z - l.z) < 0.2) d += 2;
      // the Music Box's notes and the Cuckoo Clock's birds, rolling along a line at him, and the lines about to be thrown along
      if (B.tunes) for (const q of [...(B.lanes || []), ...B.tunes.filter((s) => (s.x - g.wizard.x) * s.dir < 0 && Math.abs(s.x - g.wizard.x) < 500).map((s) => s.z)]) if (Math.abs(q - z) < 0.2) d += 2;
    }
    const T = e.K.charge;
    if (T && (e.cast >= 0 || e.mode === "charge") && (x - e.x) * (e.run || 0) >= -20 && Math.abs(z - e.z) <= T.depth + 0.06) d += 2;
  }
  for (const s of g.spells) {
    if (s.met != null) continue;
    if (s.fly === "wall") { const ahead = (g.wizard.x - s.x) * s.dir, eta = Math.max(0, s.wait || 0) + Math.max(0, s.grow || 0) + Math.max(0, ahead - 40) / s.K.speed; if (ahead > -s.thick && eta < 2.2 && (z < s.gap[0] + 0.04 || z > s.gap[1] - 0.04)) d += 4 + (2.2 - eta) * 2; continue; }
    if (s.fly === "lob") { if (((x - s.x1) / 150) ** 2 + ((z - s.z1) / (s.Z.depth + 0.07)) ** 2 <= 1) d += 3; continue; }
    if ((g.wizard.x - s.x) * (s.dir || 0) <= -20 && s.fly !== "boomerang") continue;
    const t = Math.abs(g.wizard.x - s.x) / Math.max(60, s.K.speed || 200);
    if (t > 1.6 || (s.note != null && t > 0.8)) continue;
    if (Math.abs(z - (s.z + (s.vz || 0) * t)) <= (s.K.depth || 0.12) + 0.06) d += s.note != null ? 1 : 2;
  }
  return d;
}

// one level, whole, by the fair player
export function playLevel(cfg, n, { beat = 0.42, react = 0.55, seed = 3, most = 900, dodge = true, kit = null, only = null } = {}) {
  const L = cfg.levels.find((l) => l.n === n) || cfg.stops.find((l) => l.n === n);
  const use = only ? { ...cfg, levels: [{ ...L, waves: only(L.waves) }], stops: [] } : cfg;
  const K = kit || kitFor(cfg, L.stop ? L.strength : n);
  const g = core.createGame({ cfg: use, level: n, seed, cards: K.cards, xp: K.xp }), w = g.wizard, dt = 0.05;
  const held = new Set(), seen = new Map(), out = { pulls: 0, hurt: 0, bossHits: 0, minHp: w.hp, switches: 0, bossSeen: null };
  const press = (dir, on) => { if (on !== held.has(dir)) { core.move(g, dir, on, "bot"); if (on) held.add(dir); else held.delete(dir); } };
  let t = 0, next = 0, hand = g.hand;
  while (t < most && !/won|lost/.test(g.phase)) {
    const boss = g.enemies.find((e) => e.K.boss && e.hp > 0);
    if (boss && !out.bossSeen) out.bossSeen = boss.kind;
    const R = core.rangeOf(g), live = g.enemies.filter((e) => e.hp > 0);
    let wantX = 0, bestZ = w.z;
    if (boss) { const gap = boss.x - w.x; wantX = Math.abs(gap) > R * 0.82 ? Math.sign(gap) : Math.abs(gap) < 300 ? -Math.sign(gap) : 0; }
    else if (g.phase === "fight" && live.length && !live.some((e) => core.inRange(g, e) && core.onScreen(g, e) && e.phrase)) {
      const ahead = live.filter((e) => e.x > w.x).sort((a, b) => a.x - b.x)[0];
      if (ahead) wantX = 1;
    }
    if (dodge) {
      const here = danger(g, w.x, w.z);
      let best = here + 0.001;
      for (let z = 0.12; z <= 0.88; z += 0.04) { const d = danger(g, w.x, z) + Math.abs(z - w.z) * 0.6; if (d < best - 0.2) { best = d; bestZ = z; } }
      if (here > 0) for (const x of [w.x - 160, w.x + 160]) { const d = danger(g, x, w.z) + 0.3; if (d < best) { best = d; bestZ = w.z; wantX = Math.sign(x - w.x); } }
    }
    press("up", bestZ < w.z - 0.02); press("down", bestZ > w.z + 0.02); press("left", wantX < 0); press("right", wantX > 0);
    if (t >= next) {
      next = t + beat;
      let played = false;
      for (const s of g.spells) {
        if (s.note == null || s.met != null) continue;
        if (!seen.has(s.id)) seen.set(s.id, t);
        if (t - seen.get(s.id) < react) continue;
        core.keyDown(g, s.note); core.keyUp(g, s.note); played = true; break;
      }
      if (!played && g.attack) { const P = g.phrases[g.attack.phrase], i = core.wants(P, g.attack); if (i.length) { for (const k of i) { core.keyDown(g, P.notes[k]); core.keyUp(g, P.notes[k]); } played = true; } }
      if (!played) {
        const e = g.enemies.filter((o) => o.hp > 0 && o.phrase && !o.safe && core.onScreen(g, o) && core.inRange(g, o) && !core.spoken(g, o)).sort((a, b) => core.dist(g, a) - core.dist(g, b))[0];
        if (e) for (const m of core.firsts(g.phrases[e.phrase])) { core.keyDown(g, m); core.keyUp(g, m); }
      }
    }
    core.step(g, dt); t += dt;
    out.minHp = Math.min(out.minHp, w.hp);
    if (g.hand !== hand) { out.switches++; hand = g.hand; }
    for (const ev of core.drain(g)) {
      if (ev.type === "boss-pull") out.pulls++;
      if (ev.type === "hurt") { out.hurt++; const by = g.enemies.find((o) => o.id === ev.enemy)?.kind || ev.by || "?"; (out.by ||= {})[by] = ((out.by[by] || 0) + ev.taken); }
      if (ev.type === "mb-hit" || (ev.type === "wl-ember" && ev.hit)) (out.boss ||= {})[ev.type] = (out.boss[ev.type] || 0) + 1;
      if (ev.type === "hit" && boss && ev.enemy === boss.id) out.bossHits++;
    }
  }
  return { ...out, n, seed, g, t, won: g.phase === "won", lost: g.phase === "lost", hp: w.hp, maxHp: w.maxHp, left: w.hp / w.maxHp, low: out.minHp / w.maxHp, wrong: g.stats.wrong, killed: g.stats.killed, total: g.stats.total };
}

// a level over several seeds: how often he wins, the health left (median), the lowest, the time (median)
export function levelReport(cfg, n, { seeds = 6, ...o } = {}) {
  const runs = Array.from({ length: seeds }, (_, i) => playLevel(cfg, n, { ...o, seed: 3 + i * 7 }));
  const mid = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  return {
    n, name: runs[0].g.L.name, hand: runs[0].g.L.hand, boss: runs[0].bossSeen,
    wins: runs.filter((r) => r.won).length, of: runs.length,
    left: mid(runs.map((r) => (r.won ? r.left : 0))), low: Math.min(...runs.map((r) => r.low)),
    time: mid(runs.map((r) => r.t)), hurt: mid(runs.map((r) => r.hurt)), foes: runs[0].total,
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? +args[i + 1] : d; };
  const nums = args.filter((a, i) => /^\d+$/.test(a) && !/^--/.test(args[i - 1] || ""));
  const [a, b] = [+(nums[0] || 41), +(nums[1] || nums[0] || 60)], cfg = args.includes("--elise") ? loadElise() : args.includes("--feux") ? loadFeux() : loadVienna(), seeds = opt("seeds", 6), beat = opt("beat", 0.42);
  const pc = (x) => `${Math.round(x * 100)}%`.padStart(5);
  console.log(`fair player, a key every ${beat}s, ${seeds} seeds a level\n  n  hand  wins  health left  lowest  time   hurt  foes  name`);
  const sums = {};
  for (let n = a; n <= b; n++) {
    const R = levelReport(cfg, n, { seeds, beat });
    const ten = `${Math.floor((n - 1) / 10) * 10 + 1}-${Math.floor((n - 1) / 10) * 10 + 10}`;
    (sums[ten] ||= []).push(R);
    console.log(`${String(n).padStart(3)}  ${R.hand}     ${R.wins}/${R.of}  ${pc(R.left)}        ${pc(R.low)}  ${String(Math.round(R.time)).padStart(4)}s  ${String(R.hurt).padStart(4)}  ${String(R.foes).padStart(4)}  ${R.name}${R.boss ? ` (${R.boss})` : ""}`);
  }
  for (const [ten, rs] of Object.entries(sums)) {
    const wins = rs.reduce((s, r) => s + r.wins, 0), of = rs.reduce((s, r) => s + r.of, 0), avg = (f) => rs.reduce((s, r) => s + f(r), 0) / rs.length;
    console.log(`levels ${ten}: won ${wins} of ${of} (${pc(wins / of).trim()}), health left ${pc(avg((r) => r.left)).trim()} on average, lowest ${pc(Math.min(...rs.map((r) => r.low))).trim()}, ${Math.round(avg((r) => r.time))}s a level, hurt ${Math.round(avg((r) => r.hurt))} times`);
  }
}
