// What a fair player earns from a treasure chest: BEFORE (the rules at fa4de4b) and
// AFTER (web/js/treasure.js and the chests in web/js/config.js as they are now), for every
// challenge in the pool and for mouse mode, next to what a level pays outside its chest.
//
//   node tools/chest_pay.mjs
//
// The AFTER numbers come from playing the real chest code (createTreasureChallenge,
// stepTreasure, treasureNoteOn, treasureTap) with a simulated player. The BEFORE numbers
// use the same reps (the rep rules did not change) with fa4de4b's pay: notes per rep times
// a rate of 1x for reps 1 to 3, 2x for 4 to 6, 3x for 7 to 9, 4x for 10 to 12, 5x after,
// and 3 coins a tap in mouse mode. The tests import this file too.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { createTreasureChallenge, stepTreasure, treasureNoteOn, treasureTap } from "../web/js/treasure.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// a fair player: scale notes a second, chords a second, taps a second (slow, middle, fast)
export const FAIR = {
  scale: [3, 3.5, 4],
  chord: [1 / 1.0, 1 / 0.9, 1 / 0.8],
  burst: [6, 7, 8],
};
export const REACT = 0.3;   // seconds from GO to his first key (he had the 3-2-1 to get ready)

// the speeds between slow and fast, `n` of them, for averages that do not hang on one tempo
export const spread = (kind, n = 9) => {
  const [lo, , hi] = FAIR[kind];
  return Array.from({ length: n }, (_, i) => lo + ((hi - lo) * i) / (n - 1));
};

// fa4de4b's pay
export const beforeRate = (rep) => Math.min(5, 1 + Math.floor(Math.max(0, rep - 1) / 3));
export function beforeCoins(kind, notes, reps) {
  const per = kind === "burst" ? 3 : notes;
  let c = 0;
  for (let r = 1; r <= reps; r++) c += per * beforeRate(r);
  return c;
}

// one chest, played by a player who keeps `speed` actions a second from REACT on
export function playChest(ch, speed) {
  stepTreasure(ch, ch.countdown + 1e-6);
  let prev = 0;
  for (let t = REACT; t < ch.duration - 1e-9; t += 1 / speed) {
    stepTreasure(ch, t - prev);
    prev = t;
    if (ch.phase !== "active") break;
    if (ch.kind === "burst") treasureTap(ch);
    else if (ch.kind === "chord") for (const n of ch.notes) treasureNoteOn(ch, n);
    else treasureNoteOn(ch, ch.notes[ch.step]);
  }
  stepTreasure(ch, ch.duration);
  return { reps: ch.reps, coins: ch.coins };
}

// { before, after, reps } for one challenge (or mouse mode: challenge null), one length, one speed
export function fairChest(cfg, challenge, duration, speed) {
  const C = { ...cfg, chests: { ...cfg.chests, durations: [duration], mouseDuration: duration } };
  const mouse = !challenge;
  const hand = challenge?.hand || "r";
  const index = mouse ? 0 : C.chests.challenges.filter((c) => (c.hand || "r") === hand).indexOf(challenge);
  const ch = createTreasureChallenge(C, { control: mouse ? "mouse" : "piano", hand, index });
  const { reps, coins } = playChest(ch, speed);
  return { reps, after: coins, before: beforeCoins(ch.kind, ch.notes.length, reps) };
}

// the average over the fair speeds (n of them) and the given lengths
export function fairAverage(cfg, challenge, durations, n = 9) {
  const kind = challenge ? challenge.kind : "burst";
  let b = 0, a = 0, k = 0;
  for (const d of durations) for (const s of spread(kind, n)) { const r = fairChest(cfg, challenge, d, s); b += r.before; a += r.after; k++; }
  return { before: b / k, after: a / k };
}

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

function loadLevels() {
  const WEB = path.join(ROOT, "web");
  return import(pathToFileURL(path.join(WEB, "js/levels.js")).href).then(({ compileLevels, settingsOf }) => {
    const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
    const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
    return compileLevels(CONFIG, JSON.parse(fs.readFileSync(path.join(WEB, "data/levels.json"), "utf8")), partials, settings);
  });
}

async function main() {
  const C = CONFIG.chests, D = C.durations, mid = (k) => FAIR[k][1];
  const pad = (s, n) => String(s).padEnd(n), lpad = (s, n) => String(s).padStart(n);
  const cell = (b, a) => lpad(`${Math.round(b)} -> ${Math.round(a)}`, 11);
  console.log("Treasure chest pay for a fair player, BEFORE (fa4de4b) -> AFTER (now), in coins");
  console.log(`Fair player: scales ${FAIR.scale[0]} to ${FAIR.scale[2]} notes a second, a chord every ${(1 / FAIR.chord[0]).toFixed(1)} to ${(1 / FAIR.chord[2]).toFixed(1)} seconds, taps ${FAIR.burst[0]} to ${FAIR.burst[2]} a second; first key ${REACT}s after GO.`);
  console.log(`Columns 5s to 8s: at the middle speed (${mid("scale")} notes/s, a chord every ${(1 / mid("chord")).toFixed(1)}s, ${mid("burst")} taps/s). "avg": over all fair speeds and the four lengths.\n`);
  const head = pad("challenge", 62) + D.map((d) => lpad(`${d}s`, 11)).join("") + lpad("avg", 13);
  for (const hand of ["r", "l"]) {
    console.log(hand === "r" ? "RIGHT HAND (piano)" : "LEFT HAND (piano; new: BEFORE is what fa4de4b's pay would have given)");
    console.log(head);
    for (const c of C.challenges.filter((x) => (x.hand || "r") === hand)) {
      const row = D.map((d) => { const r = fairChest(CONFIG, c, d, mid(c.kind)); return cell(r.before, r.after); }).join("");
      const avg = fairAverage(CONFIG, c, D);
      console.log(pad(`${c.name} [${c.kind}]`, 62) + row + lpad(`${avg.before.toFixed(0)} -> ${avg.after.toFixed(0)}`, 13));
    }
    console.log("");
  }
  // by kind, over all four lengths and all fair speeds
  const kinds = { "chords (all)": (c) => c.kind === "chord", "5-note scales": (c) => c.kind === "scale" && c.notes.length === 5, "7-note scales": (c) => c.kind === "scale" && c.notes.length === 7 };
  console.log("BY KIND, average over the pool, the four lengths and the fair speeds");
  for (const [name, ok] of Object.entries(kinds)) {
    const list = C.challenges.filter(ok), avgs = list.map((c) => fairAverage(CONFIG, c, D));
    const b = avgs.reduce((s, x) => s + x.before, 0) / list.length, a = avgs.reduce((s, x) => s + x.after, 0) / list.length;
    console.log(`  ${pad(name, 16)} ${lpad(b.toFixed(0), 4)} -> ${lpad(a.toFixed(0), 3)}`);
  }
  console.log("");
  // mouse mode: its chest is always mouseDuration seconds
  const md = C.mouseDuration;
  console.log(`MOUSE MODE (Treasure Burst, always ${md}s) next to a piano chest of the same ${md}s`);
  for (const s of FAIR.burst) { const r = fairChest(CONFIG, null, md, s); console.log(`  ${s} taps/s: ${lpad(r.before, 4)} -> ${lpad(r.after, 3)}  (${r.reps} taps)`); }
  const mouse = fairAverage(CONFIG, null, [md]);
  const piano = C.challenges.map((c) => fairAverage(CONFIG, c, [md]));
  const pb = piano.reduce((s, x) => s + x.before, 0) / piano.length, pa = piano.reduce((s, x) => s + x.after, 0) / piano.length;
  console.log(`  mouse, fair speeds:  ${mouse.before.toFixed(0)} -> ${mouse.after.toFixed(0)}`);
  console.log(`  piano ${md}s, pool:      ${pb.toFixed(0)} -> ${pa.toFixed(0)}   (mouse was ${(mouse.before / pb).toFixed(1)}x the piano, now ${(mouse.after / pa).toFixed(2)}x)`);
  const all = C.challenges.map((c) => fairAverage(CONFIG, c, D));
  console.log(`  piano, any chest (5 to 8s): ${(all.reduce((s, x) => s + x.before, 0) / all.length).toFixed(0)} -> ${(all.reduce((s, x) => s + x.after, 0) / all.length).toFixed(0)}`);
  console.log("");
  // the rest of a level
  const levels = await loadLevels();
  console.log("WHAT A LEVEL PAYS OUTSIDE THE CHEST (creatures' coins, on average; the score adds up to 40 for accuracy and health)");
  for (const n of [1, 5, 8, 10, 15, 20, 25, 30, 35, 40, 45, 50]) {
    const L = levels.find((l) => l.n === n);
    if (L) console.log(`  level ${lpad(n, 2)} (${L.hand === "l" ? "left " : "right"} hand): ${lpad(levelCoins(CONFIG, L).toFixed(0), 4)} coins`);
  }
  const avg = levels.reduce((s, L) => s + levelCoins(CONFIG, L), 0) / levels.length;
  console.log(`  average over the 50 levels: ${avg.toFixed(0)} coins (a chest comes every 2 to 5 levels and does not grow with the level)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await main();
