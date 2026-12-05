// Levels 61 to 75 (docs/vienna-after-dark/levels100.json in the monorepo, the approved plan): each is the plan's place,
// hand and phrases, with its place's own music; a soldier is recruited every fifth level as the game does it (65, 70,
// 75); level 70 is the Phantom Waiter as a level's own boss, stronger than at his boss stop, and the stop is as it was;
// a fair player wins every one of them (but one known run), a slower one most, and finds them harder than 51 to 60; 61 opens after 60 and
// all fifteen are on map 5, a map of their own, each with a stop of its own. In the browser each of them loads and plays its phrases without an
// error on a computer and on a phone, and the Waiter comes in at the end of 70 and is beaten. (Every level's name, 1 to
// 120, fitting the phone's title bar is tests/levels_51_60_test.mjs; 76 to 90 are tests/levels_76_90_test.mjs, 91 to 105
// tests/levels_91_105_test.mjs, 106 to 120 tests/levels_106_120_test.mjs.)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import * as core from "../web/js/core.js";
import { newRun, revive, afterLevel } from "../web/js/campaign.js";
import { createConversion } from "../web/js/convert.js";
import { better } from "../web/js/saves.js";
import { MAPS, mapOf, stopsOf, drawMap } from "../web/js/street-maps.js";
import { settingsOf } from "../web/js/levels.js";
import { loadVienna, playLevel, levelReport, kitFor } from "../tools/level_balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
const data = read("data/levels.json"), partials = read("attack/partials.json");
const CFG = loadVienna();
const SETTINGS = settingsOf(read("data/settings.json"));
const PARTIALS = new Set(partials.partials.map((p) => p.id));
const levelOf = (n) => CFG.levels.find((l) => l.n === n) || CFG.stops.find((l) => l.n === n);
const rawOf = (n) => data.levels.find((l) => l.n === n);
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };
const NEW = Array.from({ length: 15 }, (_, i) => 61 + i);

// the plan, as approved: place, hand, boss, and the phrases (partials) each level is made of
const PLAN = {
  61: ["vineyard", "r", null, ["scale-E-16", "scale-A-16", "scale-D-16", "scale-Bb-16"]],
  62: ["street", "l", null, ["scale-Eb-contrary", "scale-Ab-contrary", "scale-Db-contrary", "scale-Gb-contrary", "scale-F-contrary"]],
  63: ["fair", "r", null, ["arp-C-2oct", "arp-C-both", "arp-Cm", "arp-Gm", "arp-Eb"]],
  64: ["opera", "r", null, ["chord-full-C", "chord-4-G", "chord-4-C", "octave-scale-C", "scale-Eb-16"]],
  65: ["vineyard", "r", null, ["scale-Ab-16", "scale-Eb-16", "scale-E-16", "scale-A-16"]],
  66: ["rooftops", "l", null, ["octave-scale-C-lh", "final-cadence-C", "chord-full-C", "arp-C-both", "scale-D-contrary"]],
  67: ["fair", "r", null, ["arp-Bm", "tune-arabesque", "arp-C-2oct", "arp-Cm", "arp-Gm"]],
  68: ["vineyard", "r", null, ["scale-Db-16", "scale-Gb-16", "scale-B-16", "scale-Ab-16", "scale-Eb-16"]],
  69: ["workshop", "l", null, ["tune-kuhlau", "alberti-16-C", "scale-C-2oct-lh", "tune-arabesque", "final-cadence-C"]],
  70: ["kaffeehaus", "l", "waiter", ["waltz-bass-G", "progression-C", "cadence-F", "scale-C-2oct-both", "octave-scale-C-lh"]],
  71: ["cemetery", "r", null, ["tune-prelude-e-minor", "scale-G-2oct", "tune-prelude-c-both", "scale-C-2oct-both", "tune-kuhlau"]],
  72: ["market", "r", null, ["tune-entertainer", "hanon-1", "tune-prelude-e-minor", "scale-G-2oct", "arp-Bm"]],
  73: ["workshop", "r", null, ["hanon-1", "tune-kuhlau", "tune-entertainer", "scale-Db-16", "scale-Gb-16"]],
  74: ["river", "l", null, ["tune-prelude-c-both", "tune-clementi-both", "alberti-16-C", "scale-C-2oct-lh", "hanon-1"]],
  75: ["maze", "r", null, ["tune-k545-opening", "scale-C-2oct-both", "arp-G-2oct", "tune-clementi-both", "tune-entertainer"]],
};
const bossOf = (L) => L.waves[L.waves.length - 1].foes.find((f) => CFG.enemies[f.kind].boss)?.kind || null;
const foesOf = (L) => L.waves.reduce((s, w) => s + w.foes.length, 0);

/* ------------------------------------------------------------------------------------------ as made -- */
test("levels 61 to 75 are the plan's: place, hand, boss, phrases; each sound as music in its hand, with its place's music", () => {
  assert.ok(CFG.levels.length >= 75);
  assert.deepEqual(CFG.levels.filter((l) => l.n <= 75).map((l) => l.n), Array.from({ length: 75 }, (_, i) => i + 1));
  const names = new Set(CFG.levels.filter((l) => l.n < 61).map((l) => l.name));
  const tracks = new Set(CFG.levels.filter((l) => l.n < 61).map((l) => l.music));
  for (const n of NEW) {
    const L = levelOf(n), raw = rawOf(n), [place, hand, boss, uses] = PLAN[n];
    assert.equal(L.setting, place, `${n}: its place`);
    assert.equal(L.hand, hand, `${n}: its hand`);
    assert.equal(bossOf(L), boss, `${n}: its boss`);
    assert.ok(!names.has(L.name), `${n}: a name of its own (${L.name})`); names.add(L.name);
    assert.ok(L.weather && /^(rain|fog|snow|dark|fireworks)$/.test(L.weather), `${n}: weather (${L.weather})`);
    // no new music: the place's own track, the one its earlier levels play
    assert.ok(tracks.has(L.music) && fs.existsSync(path.join(WEB, L.music)), `${n}: its place's own music, already there (${L.music})`);
    assert.equal(L.music, CFG.levels.find((l) => l.setting === place).music, `${n}: the same track as the place's first level`);
    for (const s of [L.name, raw.idea || "", ...(raw.names || [])]) assert.ok(!s.includes("\u2014"), `${n}: no em dashes`);
    // every phrase is cut from one of the plan's, and every one of the plan's is played
    const from = new Set(Object.values(raw.phrases).map((p) => (typeof p === "string" ? p : p.from)));
    assert.deepEqual([...from].sort(), [...uses].sort(), `${n}: the plan's phrases`);
    for (const id of uses) assert.ok(PARTIALS.has(id), `${n}: ${id} is a phrase there is`);
    // in the hand that plays it, and the hand it changes to
    const H = CFG.hands, inHand = (h, m) => (h === "r" ? m >= H.r.low : m <= H.l.high);
    for (const [id, P] of Object.entries(L.set)) for (const m of P.notes) assert.ok(inHand(hand, m), `${n}: ${id} note ${m} is out of the ${hand} hand`);
    if (L.handSwitchAt) for (const [id, P] of Object.entries(L.switchSet)) for (const m of P.notes) assert.ok(inHand(L.switchHand, m), `${n}: ${id} (after the switch) note ${m}`);
    // every creature carries phrases of its level
    for (const w of L.waves) for (const f of w.foes) {
      assert.ok(CFG.enemies[f.kind], `${n}: ${f.kind}`);
      for (const id of f.notes || []) assert.ok(L.set[id], `${n}: ${f.kind} carries ${id}, a phrase of the level`);
    }
  }
  // more creatures a level than 51 to 60, and they come faster
  const avg = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b && !l.boss); return ls.reduce((s, l) => s + foesOf(l), 0) / ls.length; };
  assert.ok(avg(61, 75) > avg(51, 59), `more creatures a level (${avg(61, 75).toFixed(1)} against ${avg(51, 59).toFixed(1)})`);
  const pace = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b); return ls.reduce((s, l) => s + (rawOf(l.n).pace || 1), 0) / ls.length; };
  assert.ok(pace(61, 75) > pace(51, 60), `and they come faster (${pace(61, 75).toFixed(2)} against ${pace(51, 60).toFixed(2)})`);
  // the hand changes half way through on 63, 67, 71 and 74, every fourth level or so, as on 41 to 59
  assert.deepEqual(CFG.levels.filter((l) => l.handSwitchAt > 0 && l.n > 60 && l.n <= 75).map((l) => l.n), [63, 67, 71, 74]);
  for (const n of [63, 67, 71, 74]) assert.equal(levelOf(n).switchHand, levelOf(n).hand === "r" ? "l" : "r");
  // a gold bar for every level, and level 70's longer, as a boss level's is
  assert.ok(CFG.gold.par.length >= 75);
  assert.ok(CFG.gold.par[69] > Math.max(...CFG.gold.par.slice(60, 69)), "70's evening is the longest of the map");
});

test("a soldier recruited every fifth level as the game does it (65, 70, 75), not the plan's every third, each with phrases short enough", () => {
  assert.deepEqual(CFG.levels.filter((l) => l.recruit && l.n > 60 && l.n <= 75).map((l) => l.n), [65, 70, 75]);
  for (const n of [65, 70, 75]) {
    const L = levelOf(n), F = levelOf(L.recruit.phrasesOf);
    assert.equal(L.recruit.phrasesOf, n === 70 ? 69 : n, `${n}: the phrases of ${n === 70 ? "the level before the boss" : "the level itself"}`);
    assert.ok(L.recruit.who.every((k) => CFG.allies.kinds[k]), `${n}: soldiers there are (${L.recruit.who})`);
    const r = createConversion({ cfg: CFG, phrases: F.set, hand: F.hand, seed: 3, kinds: L.recruit.who });
    assert.ok(r.ids.length >= 2, `${n}: at least two phrases of four notes or fewer for the round (${r.ids})`);
  }
});

/* -------------------------------------------------------------------------------------- the Waiter -- */
// a boss wave alone, until he is in
function bossIn(n) {
  const L = levelOf(n), cfg = { ...CFG, levels: [{ ...L, waves: [L.waves[L.waves.length - 1]] }], stops: [] }, K = kitFor(CFG, L.stop ? L.strength : n);
  const g = core.createGame({ cfg, level: n, seed: 3, cards: K.cards, xp: K.xp });
  for (let i = 0; i < 400 && !g.enemies.some((e) => e.kind === "waiter"); i++) core.step(g, 0.05);
  return { g, e: g.enemies.find((e) => e.kind === "waiter") };
}
test("level 70's boss is the Phantom Waiter, stronger than at his stop; the stop (901) is as it was", () => {
  const L = levelOf(70), last = L.waves[L.waves.length - 1];
  assert.ok(L.boss, "a boss level");
  assert.equal(last.foes.length, 1);
  assert.equal(last.foes[0].kind, "waiter");
  assert.equal(last.name, "The Phantom Waiter");
  assert.equal(rawOf(70).boss, "The Phantom Waiter");
  for (const id of last.foes[0].notes) assert.ok(L.set[id], `he carries ${id}, the level's own`);
  // at his stop: the stop's numbers and phases, as they were before level 70 was made
  const S = CFG.stops.find((l) => l.n === 901);
  assert.equal(S.setting, "kaffeehaus"); assert.equal(S.hand, "l"); assert.equal(bossOf(S), "waiter");
  assert.equal(CFG.enemies.waiter.hp, 380); assert.equal(CFG.enemies.waiter.exp, 300); assert.deepEqual(CFG.enemies.waiter.coins, [22, 22]);
  const P901 = CFG.boss.waiter.phases;
  assert.deepEqual(P901.map((P) => [P.act.join(), P.cups, P.serve.windup, P.serve.n, P.serve.cup.speed, P.tip.time, P.tip.want, P.tip.trays, P.tip.tray.speed]),
    [["serve,tip,serve,rest", 0, 0.95, 2, 200, 2.8, 55, 1, 470], ["serve,tip,serve,serve,tip,rest", 14, 0.8, 3, 230, 2.4, 65, 2, 520]]);
  const stop = bossIn(901), lvl = bossIn(70);
  assert.equal(stop.e.maxHp, 380, "at the stop he is as he was");
  assert.ok(lvl.e.maxHp >= 5 * stop.e.maxHp, `on level 70 he lasts far longer (${lvl.e.maxHp} against ${stop.e.maxHp})`);
  assert.ok(lvl.e.maxHp > CFG.boss.ferryman.levels[60].hp, "and longer than the Ferryman of 60");
  assert.ok(lvl.e.hit > stop.e.hit, `and hits harder (${lvl.e.hit} against ${stop.e.hit})`);
  const P70 = CFG.boss.waiter.levels[70].phases;
  assert.equal(P70.length, P901.length);
  for (let i = 0; i < P70.length; i++) {
    assert.ok(P70[i].serve.windup < P901[i].serve.windup && P70[i].serve.cup.speed > P901[i].serve.cup.speed, `phase ${i + 1}: his cloche lifts sooner, his cups come faster`);
    assert.ok(P70[i].serve.n >= P901[i].serve.n && P70[i].tip.trays >= P901[i].tip.trays, `phase ${i + 1}: as many cups and trays`);
    assert.ok(P70[i].tip.want > P901[i].tip.want && P70[i].tip.time < P901[i].tip.time, `phase ${i + 1}: a bigger tip, in less time`);
  }
  assert.ok(!CFG.boss.waiter.levels[901], "no level numbers for the stop");
});

test("a fair player beats the Waiter on 70: he warns before he strikes, he hurts a player who stands still, and he takes longer than at his stop", () => {
  const only = (w) => [w[w.length - 1]];
  const fair = playLevel(CFG, 70, { only, beat: 0.42 }), still = playLevel(CFG, 70, { only, beat: 999, dodge: false, most: 70 });
  assert.equal(fair.bossSeen, "waiter");
  assert.ok(fair.won, `a fair player wins (${fair.lost ? "lost" : "still going"} after ${fair.t.toFixed(0)} s)`);
  assert.ok(fair.left >= 0.3, `with health to spare (${Math.round(fair.left * 100)}%)`);
  assert.ok(fair.pulls >= 3 && fair.bossHits > 0, `he winds up (${fair.pulls}) and played phrases hurt him (${fair.bossHits})`);
  assert.ok(still.hurt >= 3, `standing still and silent, he is hurt (${still.hurt} times)`);
  const atStop = playLevel(CFG, 901, { only, beat: 0.42 });
  assert.ok(atStop.won && fair.t > atStop.t * 1.2, `a longer fight than at the stop (${fair.t.toFixed(0)} s against ${atStop.t.toFixed(0)} s)`);
});

/* -------------------------------------------------------------------------------------- the balance -- */
// the fair player of tools/level_balance.mjs, through every wave and the boss
test("balance: a fair player wins each of 61 to 75 but one known run and a slower one most, and they are harder than 51 to 60", () => {
  const seeds = 4, of = (a, b, beat) => { const out = []; for (let n = a; n <= b; n++) out.push(levelReport(CFG, n, { seeds, beat })); return out; };
  const sum = (rs) => ({ wins: rs.reduce((s, r) => s + r.wins, 0), left: rs.reduce((s, r) => s + r.left, 0) / rs.length, hurt: rs.reduce((s, r) => s + r.hurt, 0) / rs.length });
  // a key every 0.42 s (as in tests/new_bosses_test.mjs): every level won, on every seed, with health to spare. Since
  // enemies hit 20% harder and a bolt costs 1.2 mana (Lionel, 2026-12-05) he runs dry on 64 (Gala night at the opera)
  // and loses one run of 4 there (59 of 60; he won all 60 before). No other level may lose a run, 64 no more than that,
  // and the rest keep 40% of his health
  const KNOWN = { 64: 1 };
  const fair = of(61, 75, 0.42);
  for (const R of fair) {
    assert.ok(R.wins >= seeds - (KNOWN[R.n] || 0), `level ${R.n} (${R.name}): won ${R.wins} of ${seeds}`);
    if (!KNOWN[R.n]) assert.ok(R.left >= 0.4, `level ${R.n}: health left ${Math.round(R.left * 100)}%`);
  }
  // 83% of his health left on these fifteen (91% before), and no less than 75% of it
  assert.ok(sum(fair).left >= 0.75, `61 to 75 at 0.42 s a key: ${Math.round(sum(fair).left * 100)}% left on average`);
  // the slow test player, a key every 0.6 s: with less health left and hurt more than on 51 to 60. Since every
  // character has 30% less health (Lionel, 2026-12-04) he no longer wins every one every time, and since the harder
  // hits and the dearer bolts (2026-12-05) he loses more: on these four seeds 46 of 60 (56 before), twice on 65, 67,
  // 68, 69 and 74, once on 64, 66, 71 and 73. He still wins every level at least 2 times of 4, and 46 of the 60
  const slow = of(61, 75, 0.6);
  for (const R of slow) assert.ok(R.wins >= seeds - 2, `level ${R.n} (${R.name}) at 0.6 s a key: won ${R.wins} of ${seeds}`);
  assert.ok(slow.reduce((s, R) => s + R.wins, 0) >= 46, `61 to 75 at 0.6 s a key: won ${slow.reduce((s, R) => s + R.wins, 0)} of ${15 * seeds}`);
  const a = sum(of(51, 60, 0.6)), b = sum(slow);
  assert.ok(b.left < a.left, `less health left on 61 to 75 (${Math.round(b.left * 100)}% against ${Math.round(a.left * 100)}%)`);
  assert.ok(b.hurt > a.hurt, `hurt more often (${b.hurt.toFixed(1)} against ${a.hurt.toFixed(1)})`);
  assert.ok(b.left > 0.2, `but not by a cliff (${Math.round(b.left * 100)}%)`);
});

/* ------------------------------------------------------------------------------------- progression -- */
const won = (cfg, run, n) => afterLevel(cfg, run, n, { won: true, xp: { ...run.xp }, allies: [], staff: 0, gold: { total: 10 }, accuracy: 0.9, time: 100 });
test("61 opens after 60, a run kept from before 61 was made finds it open, 75 opens 76, and saves keep them", () => {
  const r = newRun(7);
  r.won = Array.from({ length: 59 }, (_, i) => i + 1); r.reached = 60;
  won(CFG, r, 60);
  assert.equal(r.reached, 61, "winning 60 opens 61");
  for (let n = 61; n <= 74; n++) { won(CFG, r, n); assert.equal(r.reached, n + 1, `winning ${n} opens ${n + 1}`); }
  won(CFG, r, 75);
  assert.equal(r.reached, 76, "winning 75 opens 76 (levels 76 to 90)");
  assert.equal(r.won.length, 75);
  // a run stored when 60 was the last level: 60 won, 60 reached. It comes back with 61 open
  const old = { ...newRun(9), won: Array.from({ length: 60 }, (_, i) => i + 1), reached: 60 };
  assert.equal(revive(JSON.parse(JSON.stringify(old)), CFG).reached, 61);
  // and one part way along stays where it was
  const mid = { ...newRun(9), won: Array.from({ length: 64 }, (_, i) => i + 1), reached: 65 };
  assert.equal(revive(JSON.parse(JSON.stringify(mid)), CFG).reached, 65);
  // stored and read back, here or on the account: 65 won is further than 60 won
  const back = revive(JSON.parse(JSON.stringify(r)), CFG);
  assert.equal(back.reached, 76); assert.deepEqual(back.won, r.won);
  const at60 = { ...old, began: 1, at: 5 }, at65 = { ...old, began: 1, at: 2, won: Array.from({ length: 65 }, (_, i) => i + 1), reached: 66 };
  assert.equal(better(at60, at65), at65);
});

test("map 5 is one road over the whole map: a stop of its own for every level of 61 to 75, the places he comes back to too, spread evenly", () => {
  assert.ok(MAPS.length >= 5);
  assert.equal(MAPS[4].name, "Midnight in the city");
  for (const n of NEW) assert.equal(mapOf(n), 4, `level ${n} is on map 5`);
  const stops = stopsOf(4, CFG.levels), mains = stops.filter((st) => st.L);
  assert.equal(stops.length, mains.length, "no level still to come on map 5");
  assert.deepEqual(mains.map((st) => st.n), NEW, "fifteen stops, in the order of the road");
  assert.ok(mains.every((st) => !st.again.length), "no level is a lamp on another's rim");
  // every place is drawn for these levels from the start: none of them borrowed from another map's places
  assert.deepEqual(Object.keys(MAPS[4].at).sort(), [...new Set(NEW.map((n) => levelOf(n).setting))].sort());
  // the vineyards (61, 65, 68), the fair (63, 67) and the workshop (69, 73) come back with stops of their own, each
  // with its place's name and picture, apart from the first
  for (const [a, b] of [[61, 65], [61, 68], [65, 68], [63, 67], [69, 73]]) {
    const A = mains.find((st) => st.n === a), B = mains.find((st) => st.n === b);
    assert.equal(A.id, B.id);
    assert.ok(Math.hypot(A.x - B.x, A.y - B.y) > 250, `${b} has its own stop, away from ${a}`);
  }
  // spread over the whole map: every fifth of its width holds three stops, none crammed in a corner
  const fifths = [0, 1, 2, 3, 4].map((k) => mains.filter((st) => st.x >= k * 288 && st.x < (k + 1) * 288).length);
  assert.deepEqual(fifths, [3, 3, 3, 3, 3]);
  // picking a level he comes back to picks that stop alone, with the hat over it: 68, not the vineyards of 61 or 65
  const upTo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  for (const [sel, others] of [[68, [61, 65]], [67, [63]], [73, [69]], [61, [65, 68]]]) {
    const svg = drawMap(4, { r: { reached: 75, won: upTo(1, 74) }, sel, levels: CFG.levels, settings: SETTINGS });
    const at = (n) => svg.match(new RegExp(`<g class="pl [^"]*" data-n="${n}"[^>]*transform="translate\\(([-\\d.]+) ([-\\d.]+)\\)"`));
    assert.match(at(sel)[0], /\bsel\b/, `${sel} picked`);
    for (const o of others) assert.doesNotMatch(at(o)[0], /\bsel\b/, `picking ${sel} does not pick ${o}`);
    assert.equal([...svg.matchAll(/stroke="#ffe9b0" stroke-width="6"/g)].length, 1, `one stop drawn large when ${sel} is picked, the one he stands on`);
    const hat = svg.match(/id="map-hat" transform="translate\(([-\d.]+) ([-\d.]+)\)"/);
    assert.deepEqual([+hat[1], +hat[2] + 62], [+at(sel)[1], +at(sel)[2]], `the hat over ${sel}`);
  }
});

/* ------------------------------------------------------------------------------------- in the browser -- */
function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
    srv.on("error", reject);
  });
}
async function startServer(port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    try { const res = await fetch(url); if (res.ok) return { child, url }; } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}
// a player who has won 1 to 74, brought there as the bot is: a card for each level and the experience
async function boot(browser, url, size) {
  const phone = size.width < 600;
  const ctx = await browser.newContext({ viewport: size, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem("vad-analytics", "off"); } catch { /* no storage */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(url);
  await page.evaluate((o) => { localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)); localStorage.removeItem("vienna-after-dark-run"); }, OPTS);
  await page.goto(url);
  await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
  const K = kitFor(CFG, 75);
  await page.evaluate((K) => { const r = __vad.run; r.reached = 75; r.won = Array.from({ length: 74 }, (_, i) => i + 1).filter((n) => n !== 70); r.todo = []; r.mapPage = 4; r.cards = K.cards; r.xp = K.xp; __vad.run = r; }, K);
  return { ctx, page, errors };
}
// a player in the page: the next note the game wants (a whole chord at once), on through the hand change; he walks on
// when nothing is in reach, and his health is kept up (this is about the page, not the balance)
const drive = () => {
  const V = window.__vad, S = (window.__drive = { phase: null, killed: 0, total: 0, hands: [], kinds: [], played: 0, phrases: new Set() });
  S.timer = setInterval(() => {
    const G = V.G, g = G.game;
    if (!g) return;
    S.phase = g.phase; S.killed = g.stats.killed; S.total = g.stats.total;
    if (S.hands.at(-1) !== g.hand) S.hands.push(g.hand);
    if (g.phase === "won" || g.phase === "lost") return;
    g.wizard.hp = g.wizard.maxHp;
    for (const e of g.enemies) if (e.hp > 0 && !S.kinds.includes(e.kind)) S.kinds.push(e.kind);
    if (G.handSwitchOpen) { if (performance.now() - G.handSwitchOpen > 450) { V.press(60, 0.7, "midi"); V.lift(60); } return; }
    const near = g.enemies.some((e) => e.hp > 0 && e.phrase && V.core.onScreen(g, e) && V.core.inRange(g, e)), boss = g.enemies.find((e) => e.K.boss && e.hp > 0);
    const far = boss && Math.abs(boss.x - g.wizard.x) > V.core.rangeOf(g) * 0.82, way = boss && boss.x < g.wizard.x ? "left" : "right";
    V.core.move(g, way === "left" ? "right" : "left", false, "test");
    V.core.move(g, way, g.phase === "between" || (g.phase === "fight" && (boss ? far : !near)), "test");
    if (g.attack) { S.phrases.add(g.attack.phrase); const P = g.phrases[g.attack.phrase]; for (const k of V.core.wants(P, g.attack)) { V.press(P.notes[k], 0.7, "midi"); V.lift(P.notes[k]); S.played++; } return; }
    const n = V.want;
    if (n != null) { V.press(n, 0.7, "midi"); V.lift(n); S.played++; }
  }, 70);
};
const done = (page) => page.evaluate(() => { clearInterval(window.__drive.timer); const S = window.__drive; return { ...S, phrases: [...S.phrases] }; });

test("E2E: each of 61 to 75 loads and plays its phrases with no errors at 1440x900 and 390x844", { timeout: 1200000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size);
      for (const n of NEW) {
        await page.evaluate((n) => { __vad.G.speed = 3; __vad.play(n, { chest: false }); }, n);
        await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, n, { timeout: 15000 });
        const L = await page.evaluate((n) => { const L = __vad.CONFIG.levels.find((l) => l.n === n); return { hand: L.hand, place: __vad.G.place, set: Object.keys(L.set), sw: L.handSwitchAt || 0, music: L.music }; }, n);
        assert.equal(L.place, PLAN[n][0], `${tag} level ${n}: in its place`);
        // its name whole in the title bar, never cut short with an ellipsis
        const title = await page.evaluate(() => { const el = document.querySelector("#hud .lvl"); return { w: el.scrollWidth, room: el.clientWidth, text: document.getElementById("hud-level").textContent }; });
        assert.ok(title.w <= title.room + 1, `${tag} level ${n}: the name fits the title bar (${title.text}: ${title.w} of ${title.room})`);
        await page.evaluate(drive);
        // a while of play: creatures fall to played phrases, two of its own at least (on a hand-changing level, on the
        // computer, on past the change)
        const past = L.sw && size.width > 600;
        await page.waitForFunction(([past]) => { const S = window.__drive; return /won|lost/.test(S.phase || "") || (S.killed >= 4 && [...S.phrases].filter((id) => !/^(ghost|bell):/.test(id)).length >= 2 && (!past || S.hands.length >= 2)); }, [past], { timeout: 180000 });
        const S = await done(page);
        assert.notEqual(S.phase, "lost", `${tag} level ${n}`);
        assert.ok(S.killed >= 4, `${tag} level ${n}: creatures fall to played phrases (${S.killed})`);
        const own = S.phrases.filter((id) => !/^(ghost|bell):/.test(id));
        assert.ok(own.length >= 2 && own.every((id) => L.set.includes(id) || L.sw), `${tag} level ${n}: its own phrases (${own.join(", ")})`);
        assert.equal(S.hands[0], L.hand, `${tag} level ${n}: begins in its hand`);
        if (past) assert.deepEqual(S.hands, [L.hand, L.hand === "r" ? "l" : "r"], `${tag} level ${n}: changes hands half way`);
        assert.deepEqual(errors, [], `${tag} level ${n}: no errors`);
        await page.evaluate(() => { __vad.G.speed = 1; __vad.toTitle(); });
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: the Phantom Waiter comes in at the end of level 70 and is beaten, and 70 is marked won", { timeout: 600000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size);
      // straight to the last wave (this page plays nothing else)
      await page.evaluate(() => { const L = __vad.CONFIG.levels.find((l) => l.n === 70); L.waves = [L.waves[L.waves.length - 1]]; __vad.G.speed = 3; __vad.play(70, { chest: false }); });
      await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 70, null, { timeout: 15000 });
      await page.evaluate(drive);
      await page.waitForFunction(() => { const b = __vad.G.game?.enemies.find((e) => e.kind === "waiter"); return b && b.boss?.state === "fight"; }, null, { timeout: 30000 });
      const him = await page.evaluate(() => { const b = __vad.G.game.enemies.find((e) => e.kind === "waiter"); return { hp: b.maxHp, name: b.K.name }; });
      assert.ok(him.hp > 380, `${tag}: the level's Waiter, not the stop's (${him.hp})`);
      assert.equal(him.name, "The Phantom Waiter");
      await page.waitForFunction(() => /won|lost/.test(window.__drive.phase || ""), null, { timeout: 400000 });
      const S = await done(page);
      assert.equal(S.phase, "won", `${tag}: beaten`);
      assert.ok(S.kinds.includes("waiter"), `${tag}: he was there`);
      await page.waitForFunction(() => __vad.run.won.includes(70), null, { timeout: 15000 });
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await page.evaluate(() => { __vad.G.speed = 1; });
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
