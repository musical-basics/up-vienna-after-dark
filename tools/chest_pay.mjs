// What a treasure chest pays: BEFORE (main at 76695d7, one chord or scale played over and over for 5 to 8 seconds,
// paid by the note) and NOW (a run up the ladder, web/js/treasure.js and config.js chests), for a fair and a slow
// player, on the piano and with the mouse, next to what a level pays outside its chest.
//
//   node tools/chest_pay.mjs            (--runs 20000 for more runs a player; the default is 6000)
//
// NOW is measured by playing the real chest code (createTreasureRun, stepTreasure, treasureNoteOn) with simulated
// players (PLAYERS, below): each reads a new card, then plays its notes, and now and then strikes a key next to the
// right one; a black key more often than a white one. A wrong key ends the run, as it does in the game. BEFORE is
// the old chest's pay worked out from its rules (beforeChest): the same speeds, no wrong notes (they cost nothing then).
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
// one run up the ladder, by a simulated player, through the real chest code
export function playRun(cfg, P, { control = "piano", hand = "r", keys = null, rng = Math.random } = {}) {
  const ch = createTreasureRun(cfg, { control, hand, keys }), mouse = control === "mouse";
  stepTreasure(ch, ch.countdown + 1e-6);
  let secs = 0;
  const wait = (dt) => { stepTreasure(ch, dt); secs += dt; return ch.phase === "active"; };
  const gap = () => (1 / P.notes) * (0.8 + 0.4 * rng());
  const misses = (n) => rng() < (isWhite(n) ? P.miss.white : P.miss.black);
  const near = (n, avoid) => { const c = [n - 1, n + 1, n - 2, n + 2].filter((m) => !avoid.includes(pcOf(m))); return c[Math.floor(rng() * c.length)]; };
  // a key struck wrong: the run is over, unless it was harmless (the note just played, struck again); then the right one
  const strike = (n, avoid) => { if (!misses(n)) { treasureNoteOn(ch, n); return true; } if (treasureNoteOn(ch, near(n, avoid)).result === "wrong") return false; treasureNoteOn(ch, n); return true; };
  while (ch.phase === "active") {
    const T = ch.task, at = T.index;
    if (!wait(P.read * (0.7 + 0.6 * rng()))) break;
    if (T.kind === "chord") {
      const want = T.notes.map(pcOf);
      while (ch.phase === "active" && ch.task.index === at) {
        const order = [...T.notes].sort(() => rng() - 0.5), spread = mouse ? 0 : P.spread[0] + (P.spread[1] - P.spread[0]) * rng();
        let ok = true;
        for (let k = 0; k < order.length && ok; k++) {
          if (k && !wait(mouse ? gap() : spread / (order.length - 1))) { ok = false; break; }
          ok = strike(order[k], want);
        }
        if (!ok || ch.phase !== "active" || ch.task.index !== at) break;
        if (!wait(0.5)) break;                         // not together: he hears it, and strikes it again
      }
    } else {
      for (let k = 0; k < T.notes.length && ch.phase === "active" && ch.task.index === at; k++) {
        if (k && !wait(gap())) break;
        if (!strike(T.notes[k], [pcOf(T.notes[k])])) break;
      }
    }
  }
  return { step: ch.step, coins: ch.coins, why: ch.why, secs };
}

// many runs: the average step and coins, how many reach 3x, 5x, 10x, how they end, how long they take
export function measure(cfg, P, { control = "piano", runs = 6000, seed = 7, hands = ["r", "l"] } = {}) {
  const rng = rngOf(seed);
  const out = { runs: 0, step: 0, coins: 0, secs: 0, at: { 3: 0, 5: 0, 10: 0 }, why: { wrong: 0, time: 0, all: 0 }, first: 0 };
  for (let i = 0; i < runs; i++) {
    const r = playRun(cfg, P, { control, hand: hands[i % hands.length], rng });
    out.runs++; out.step += r.step; out.coins += r.coins; out.secs += r.secs; out.why[r.why]++;
    for (const k of [3, 5, 10]) if (r.step >= k) out.at[k]++;
    if (r.step === 0) out.first++;
  }
  const n = out.runs;
  return { step: out.step / n, coins: out.coins / n, secs: out.secs / n, at: { 3: out.at[3] / n, 5: out.at[5] / n, 10: out.at[10] / n }, why: { wrong: out.why.wrong / n, time: out.why.time / n, all: out.why.all / n }, nothing: out.first / n };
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
  console.log("TREASURE CHESTS: before (one chord or scale over and over, paid by the note) and now (a run up the ladder)\n");
  console.log(`Now: ${C.ladder.length} tasks, ${C.base} coins a step; a chord has ${C.time.chord}s, an 8-note scale ${C.time.scale}s, an arpeggio ${(C.time.chord + (C.time.scale - C.time.chord) * 3 / 7).toFixed(1)}s.`);
  console.log(`Players (${runs} runs each, half right hand, half left): ${Object.entries(PLAYERS).map(([k, P]) => `${k}: reads a card in ${P.read}s, ${P.notes} notes a second, strikes ${pct(P.miss.white)} of white keys and ${pct(P.miss.black)} of black keys wrong`).join("; ")}.`);
  console.log(`Mouse: ${Object.entries(CLICKERS).map(([k, P]) => `${k}: ${P.read}s to read, ${P.notes} clicks a second, the same misses`).join("; ")}.\n`);
  const rows = [];
  for (const [who, control, P] of [["fair", "piano", PLAYERS.fair], ["slow", "piano", PLAYERS.slow], ["fair", "mouse", CLICKERS.fair], ["slow", "mouse", CLICKERS.slow]]) {
    const m = measure(CONFIG, P, { control, runs }), before = beforeAverage(who, control);
    rows.push({ who, control, m, before });
    console.log(`${who.padEnd(4)} ${control.padEnd(5)}  reaches ${m.step.toFixed(1)}x on average (3x or more: ${pct(m.at[3])}, 5x: ${pct(m.at[5])}, 10x: ${pct(m.at[10])}; nothing: ${pct(m.nothing)}); ends by a wrong note ${pct(m.why.wrong)}, time ${pct(m.why.time)}, the ladder's end ${pct(m.why.all)}; takes ${m.secs.toFixed(0)}s`);
    console.log(`            a chest pays ${r0(m.coins)} coins now, ${r0(before)} before (${(m.coins / before).toFixed(1)} times as much)`);
  }
  console.log("");
  for (const [name, file] of [["Vienna", "levels.json"], ["Für Elise", "elise-levels.json"]]) {
    const levels = await loadLevels(file), per = chestsPerLevel(CONFIG, levels.length);
    const avg = (xs) => xs.reduce((s, L) => s + levelCoins(CONFIG, L), 0) / xs.length + SCORE;
    const all = avg(levels), early = avg(levels.slice(0, 15)), late = avg(levels.slice(-15));
    console.log(`${name} (${levels.length} levels, a chest every ${(1 / per).toFixed(1)} levels): a level pays ${r0(all)} coins outside its chest on average (levels 1 to 15: ${r0(early)}, the last 15: ${r0(late)}; creatures' coins and ${SCORE} from the score)`);
    for (const { who, control, m, before } of rows) {
      const was = before * per, now = m.coins * per;
      console.log(`  ${who} ${control.padEnd(5)}: chests add ${r0(now)} coins a level (before ${r0(was)}): ${pct((now - was) / (all + was))} more coins a level than before (levels 1 to 15: ${pct((now - was) / (early + was))}, the last 15: ${pct((now - was) / (late + was))})`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await main();
