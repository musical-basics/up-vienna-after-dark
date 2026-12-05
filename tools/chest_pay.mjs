// What a treasure chest pays: BEFORE (main at 76695d7, before #4066: one chord or scale played over and over for 5 to 8
// seconds, paid by the note), RUNS (c473b5c: a run up the ladder that a wrong note ended, each task on its own clock),
// and NOW (web/js/treasure.js and config.js chests: as many tasks of the ladder as he can in the chest's 5 seconds, a
// wrong note costing nothing), for a fair and a slow player, on the piano and with the mouse, next to what a level
// pays outside its chest.
//
//   node tools/chest_pay.mjs            (--runs 20000 for more runs a player; the default is 6000)
//
// NOW is measured by playing the real chest code (createTreasureRun, stepTreasure, treasureNoteOn) with simulated
// players (PLAYERS, below): each reads a new card (the first one in the 3-2-1), then plays its notes, and now and then
// strikes a key next to the right one, a black key more often than a white one; he hears it and strikes the right
// one (a chord, all of it again). BEFORE is the old chest's pay worked out from its rules (beforeChest): the same
// speeds, no wrong notes (they cost nothing then either). RUNS are the numbers this file printed at c473b5c.
// The tests import this file too.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { createTreasureRun, stepTreasure, treasureNoteOn, chestSchedule } from "../web/js/treasure.js";
import { isWhite } from "../web/js/phrases.js";
import { rngOf } from "../web/js/core.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pcOf = (m) => ((m % 12) + 12) % 12;

// The players. read: seconds to read a new card before the first key (a third either way); notes: keys a second in
// a scale or an arpeggio (a fifth either way), or clicks a second with the mouse; spread: how far apart a chord's
// notes land on a piano, in seconds (more than the chest's 220 ms and it is not together: he strikes it again);
// miss: the share of keys struck wrong, white and black. The fair player is the one tools/level_balance.mjs and the
// old chest table used (3 to 4 notes a second); the mouse player clicks the chest's keys, missing as often.
export const PLAYERS = {
  fair: { read: 0.8, notes: 3.5, spread: [0.02, 0.12], miss: { white: 0.02, black: 0.06 } },
  slow: { read: 1.6, notes: 2, spread: [0.05, 0.3], miss: { white: 0.05, black: 0.12 } },
};
export const CLICKERS = {
  fair: { read: 1.0, notes: 2.5, miss: { white: 0.02, black: 0.06 } },
  slow: { read: 1.8, notes: 1.5, miss: { white: 0.05, black: 0.12 } },
};

/* ------------------------------------------------------------------ before -- */
// The old chest, from its rules: the chest lasted 5, 6, 7 or 8 seconds (the mouse's 5) after its 3-2-1; from his
// first key (REACT after GO) he played on at a steady speed; every scale note paid one note, a chord three, a mouse
// tap half; every note paid at the multiplier of its place in the chest: 1x for the first 15 notes, 2x for the next
// 15, up to 5x. The pool: 12 chords and 9 scales (right hand 5, 7, 5, 5 notes; left 5, 5, 5, 7, 5).
export const BEFORE = {
  durations: [5, 6, 7, 8], mouse: 5, perRate: 15, maxRate: 5, chord: 3, tap: 0.5,
  pool: { chords: 12, scales: [5, 7, 5, 5, 5, 5, 5, 7, 5] },
  fair: { react: 0.3, scale: [3, 4], chord: [1 / 1.0, 1 / 0.8], tap: [6, 8] },
  slow: { react: 0.6, scale: [1.6, 2.4], chord: [1 / 1.6, 1 / 1.2], tap: [4, 6] },
};
function beforeValue(notes) {
  let v = 0, paid = 0, left = notes;
  while (left > 1e-9) {
    const rate = Math.min(BEFORE.maxRate, 1 + Math.floor(paid / BEFORE.perRate + 1e-9));
    const room = rate >= BEFORE.maxRate ? left : rate * BEFORE.perRate - paid, take = Math.min(left, room);
    v += take * rate; paid += take; left -= take;
  }
  return Math.floor(v + 1e-9);
}
// one old chest: what `per` notes an action, `speed` actions a second, for `duration` seconds paid
export function beforeChest(duration, speed, per, react) {
  let n = 0;
  for (let t = react; t < duration - 1e-9; t += 1 / speed) n++;
  return beforeValue(n * per);
}
const between = ([a, b], k = 9) => Array.from({ length: k }, (_, i) => a + ((b - a) * i) / (k - 1));
// the old chest's average pay: piano (the pool, the four lengths, the speeds between slow and fast) or mouse
export function beforeAverage(who = "fair", control = "piano") {
  const P = BEFORE[who];
  if (control === "mouse") { const xs = between(P.tap).map((s) => beforeChest(BEFORE.mouse, s, BEFORE.tap, P.react)); return xs.reduce((a, b) => a + b, 0) / xs.length; }
  let sum = 0, k = 0;
  for (const d of BEFORE.durations) {
    for (const s of between(P.chord)) { sum += BEFORE.pool.chords * beforeChest(d, s, BEFORE.chord, P.react); k += BEFORE.pool.chords; }
    for (const s of between(P.scale)) for (const len of BEFORE.pool.scales) { sum += beforeChest(d, s, 1, P.react); k++; void len; }
  }
  return sum / k;
}

/* --------------------------------------------------------------------- now -- */
// what c473b5c paid, as this file measured it then (fair and slow, piano and mouse: the step reached, coins a chest)
export const RUNS = {
  "fair piano": { step: 9.0, coins: 269 }, "slow piano": { step: 3.3, coins: 98 },
  "fair mouse": { step: 8.9, coins: 266 }, "slow mouse": { step: 3.9, coins: 118 },
};
export const REACT = 0.3;   // seconds from GO to his first key: he read the first card in the 3-2-1

// one chest, by a simulated player, through the real chest code: as many tasks as he plays in its 5 seconds
export function playRun(cfg, P, { control = "piano", hand = "r", keys = null, rng = Math.random } = {}) {
  const ch = createTreasureRun(cfg, { control, hand, keys }), mouse = control === "mouse";
  stepTreasure(ch, ch.countdown + 1e-6);
  let secs = 0, first = true;
  const wait = (dt) => { stepTreasure(ch, dt); secs += dt; return ch.phase === "active"; };
  const gap = () => (1 / P.notes) * (0.8 + 0.4 * rng());
  const misses = (n) => rng() < (isWhite(n) ? P.miss.white : P.miss.black);
  const near = (n, avoid) => { const c = [n - 1, n + 1, n - 2, n + 2].filter((m) => !avoid.includes(pcOf(m))); return c[Math.floor(rng() * c.length)]; };
  while (ch.phase === "active") {
    const T = ch.task, at = T.index;
    if (!wait(first ? REACT : P.read * (0.7 + 0.6 * rng()))) break;
    first = false;
    if (T.kind === "chord") {
      const want = T.notes.map(pcOf);
      while (ch.phase === "active" && ch.task.index === at) {
        const order = [...T.notes].sort(() => rng() - 0.5), spread = mouse ? 0 : P.spread[0] + (P.spread[1] - P.spread[0]) * rng();
        for (let k = 0; k < order.length; k++) {
          if (k && !wait(mouse ? gap() : spread / (order.length - 1))) break;
          if (misses(order[k])) treasureNoteOn(ch, near(order[k], want));     // it does not count: the chord is not whole
          else treasureNoteOn(ch, order[k]);
        }
        if (ch.phase !== "active" || ch.task.index !== at) break;
        if (!wait(0.5)) break;                         // not whole, or not together: he hears it, and strikes it again
      }
    } else {
      for (let k = 0; k < T.notes.length && ch.phase === "active" && ch.task.index === at; k++) {
        if (k && !wait(gap())) break;
        while (misses(T.notes[k])) { treasureNoteOn(ch, near(T.notes[k], [pcOf(T.notes[k])])); if (!wait(gap())) break; }
        if (ch.phase !== "active") break;
        treasureNoteOn(ch, T.notes[k]);
      }
    }
  }
  return { step: ch.step, coins: ch.coins, why: ch.why, secs, misses: ch.misses };
}

// many runs: the average step and coins, how many reach 3x, 5x, 10x, how they end, how long they take
export function measure(cfg, P, { control = "piano", runs = 6000, seed = 7, hands = ["r", "l"] } = {}) {
  const rng = rngOf(seed);
  const out = { runs: 0, step: 0, coins: 0, secs: 0, at: { 2: 0, 3: 0, 4: 0 }, why: { time: 0, all: 0 }, first: 0, misses: 0 };
  for (let i = 0; i < runs; i++) {
    const r = playRun(cfg, P, { control, hand: hands[i % hands.length], rng });
    out.runs++; out.step += r.step; out.coins += r.coins; out.secs += r.secs; out.why[r.why]++; out.misses += r.misses;
    for (const k of [2, 3, 4]) if (r.step >= k) out.at[k]++;
    if (r.step === 0) out.first++;
  }
  const n = out.runs;
  return { step: out.step / n, coins: out.coins / n, secs: out.secs / n, at: { 2: out.at[2] / n, 3: out.at[3] / n, 4: out.at[4] / n }, why: { time: out.why.time / n, all: out.why.all / n }, nothing: out.first / n, misses: out.misses / n };
}

/* ------------------------------------------------------------- the levels -- */
// what a level drops outside the chest, on average: every creature's coins, grown with the
// level, and the golden one (at most one a wave) twice; the score adds up to 40 more
export function levelCoins(cfg, L) {
  const G = cfg.golden, scale = 1 + Math.max(0, L.n - 1) * (cfg.coins.scalePerLevel || 0);
  const mean = (K, mult) => { const [a, b] = K.coins; let s = 0; for (let v = a; v <= b; v++) s += Math.max(1, Math.round(v * scale * mult)); return s / (b - a + 1); };
  let total = 0;
  L.waves.forEach((w, i) => {
    const foes = w.foes.map((f) => cfg.enemies[f.kind]);
    const base = foes.reduce((s, K) => s + mean(K, 1), 0);
    const can = w.foes.filter((f) => !f.plain).length;
    const pGold = L.n === 1 && i === 0 ? 0 : 1 - Math.pow(1 - G.chance, can);
    const extra = foes.length ? foes.reduce((s, K) => s + mean(K, G.coins) - mean(K, 1), 0) / foes.length : 0;
    total += base + pGold * extra;
  });
  return total;
}
// chests a level, on average over many runs' schedules
export function chestsPerLevel(cfg, levels) {
  let n = 0;
  for (let seed = 1; seed <= 400; seed++) n += chestSchedule(seed, levels, cfg).size;
  return n / 400 / levels;
}
const SCORE = 30;      // what the score adds to a fair level, of its 40 (accuracy and health)

async function loadLevels(file) {
  const WEB = path.join(ROOT, "web");
  const { compileLevels, settingsOf } = await import(pathToFileURL(path.join(WEB, "js/levels.js")).href);
  const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
  return compileLevels(CONFIG, read(`data/${file}`), read("attack/partials.json"), settingsOf(read("data/settings.json")));
}

async function main() {
  const runs = +(process.argv[process.argv.indexOf("--runs") + 1] || 0) || 6000;
  const C = CONFIG.chests, pct = (x) => `${(x * 100).toFixed(0)}%`, r0 = (x) => Math.round(x);
  console.log("TREASURE CHESTS: before #4066 (one chord or scale over and over), c473b5c (a run a wrong note ended) and now\n");
  console.log(`Now: as many of the ladder's ${C.ladder.length} tasks as he plays in ${C.duration}s (after the 3-2-1), ${C.base} coins a step; a wrong key does not count and costs nothing.`);
  console.log(`Players (${runs} chests each, half right hand, half left): ${Object.entries(PLAYERS).map(([k, P]) => `${k}: reads a card in ${P.read}s (the first in the 3-2-1), ${P.notes} notes a second, strikes ${pct(P.miss.white)} of white keys and ${pct(P.miss.black)} of black keys wrong`).join("; ")}.`);
  console.log(`Mouse: ${Object.entries(CLICKERS).map(([k, P]) => `${k}: ${P.read}s to read, ${P.notes} clicks a second, the same misses`).join("; ")}.\n`);
  const rows = [];
  for (const [who, control, P] of [["fair", "piano", PLAYERS.fair], ["slow", "piano", PLAYERS.slow], ["fair", "mouse", CLICKERS.fair], ["slow", "mouse", CLICKERS.slow]]) {
    const m = measure(CONFIG, P, { control, runs }), before = beforeAverage(who, control), was = RUNS[`${who} ${control}`];
    rows.push({ who, control, m, before, was });
    console.log(`${who.padEnd(4)} ${control.padEnd(5)}  reaches ${m.step.toFixed(1)}x on average (2x or more: ${pct(m.at[2])}, 3x: ${pct(m.at[3])}, 4x: ${pct(m.at[4])}; nothing: ${pct(m.nothing)}); ${m.misses.toFixed(1)} keys a chest that did not count`);
    console.log(`            a chest pays ${r0(m.coins)} coins now; before #4066 ${r0(before)} (${(m.coins / before).toFixed(1)} times as much); at c473b5c ${was.coins} (${was.step}x)`);
  }
  console.log("");
  for (const [name, file] of [["Vienna", "levels.json"], ["Für Elise", "elise-levels.json"], ["Feux follets", "feux-levels.json"]]) {
    if (!fs.existsSync(path.join(ROOT, "web/data", file))) continue;
    const levels = await loadLevels(file), per = chestsPerLevel(CONFIG, levels.length);
    const avg = (xs) => xs.reduce((s, L) => s + levelCoins(CONFIG, L), 0) / xs.length + SCORE;
    const all = avg(levels), early = avg(levels.slice(0, 15)), late = avg(levels.slice(-15));
    console.log(`${name} (${levels.length} levels, a chest every ${(1 / per).toFixed(1)} levels): a level pays ${r0(all)} coins outside its chest on average (levels 1 to 15: ${r0(early)}, the last 15: ${r0(late)}; creatures' coins and ${SCORE} from the score)`);
    for (const { who, control, m, before, was } of rows) {
      const b = before * per, now = m.coins * per, c = was.coins * per, more = (x) => `${pct((now - x) / (all + x))} (1 to 15: ${pct((now - x) / (early + x))})`;
      console.log(`  ${who} ${control.padEnd(5)}: chests add ${r0(now)} coins a level (before #4066 ${r0(b)}, c473b5c ${r0(c)}): against before #4066 ${more(b)} more a level; against c473b5c ${more(c)}`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await main();
