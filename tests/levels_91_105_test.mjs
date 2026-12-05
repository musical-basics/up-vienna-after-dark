// Levels 91 to 105: 91 to 100 are the approved plan's phrases (docs/vienna-after-dark/levels100.json in the monorepo),
// 101 to 105 the hardest of its ladder, one hand at a time; the places and hands are the 500-level plan's. Every one of
// them is a place of its own (Lionel: "Every level should be a new part of the map"): fifteen new places, none of them
// a place of 1 to 90 or of another of the fifteen, each with its lamps, its ledges, its picture on the map and its
// lamplit toy street, and the existing track nearest in mood (no new music). A soldier is recruited every fifth level
// as the game does it (95, 100, 105); level 100 is the Silent Conductor as a level's own boss, stronger than at his
// boss stop and than the Skeleton Quartet of 90, and the stop is as it was; a fair player wins every one of them; 91
// opens after 90 and all fifteen are on map 7, a map of their own, each with a stop of its own. In the browser each of
// them loads and plays its phrases without an error on a computer and on a phone, the Conductor comes in at the end of
// 100 and is beaten, and going from place to place keeps no more than two places built. (Every level's name, 1 to 105,
// fitting the phone's title bar is tests/levels_51_60_test.mjs.)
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
import { PLACE } from "../web/js/icons.js";
import { PLACES, GROUND } from "../web/js/art/toys-places.js";
import { chunk } from "../web/js/art/toys-world.js";
import { resolvePlace } from "../web/js/art/kit.js";
import { loadVienna, playLevel, levelReport, kitFor } from "../tools/level_balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
const data = read("data/levels.json"), partials = read("attack/partials.json"), rawSettings = read("data/settings.json");
const CFG = loadVienna();
const SETTINGS = settingsOf(rawSettings);
const PARTIALS = new Set(partials.partials.map((p) => p.id));
const levelOf = (n) => CFG.levels.find((l) => l.n === n) || CFG.stops.find((l) => l.n === n);
const rawOf = (n) => data.levels.find((l) => l.n === n);
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };
const NEW = Array.from({ length: 15 }, (_, i) => 91 + i);
const upTo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// the plans: place, hand, boss, and the phrases (partials) each level is made of
const PLAN = {
  91: ["ballroom", "r", null, ["tune-wtc-c-minor", "tune-canon-variation", "tune-badinerie", "tune-invention-13", "chromatic-octaves"]],
  92: ["silverhall", "l", null, ["tune-hungarian-5", "tune-wtc-c-minor", "tune-k310", "tune-invention-1"]],
  93: ["albertina", "r", null, ["octave-tremolo", "tune-bumblebee", "tune-turca-thirds", "tune-canon-variation", "tune-wtc-c-minor"]],
  94: ["operaroof", "r", null, ["scale-C-octaves-both", "tune-turca-thirds", "tune-bumblebee", "octave-tremolo", "tune-canon-variation"]],
  95: ["fiddler", "l", null, ["tune-turca-run", "tune-turca-thirds", "tune-moonlight-3", "scale-C-octaves-both", "tune-wtc-c-minor"]],
  96: ["concerthouse", "r", null, ["tune-op10-8", "tune-moonlight-3", "tune-turca-run", "scale-C-octaves-both", "octave-tremolo"]],
  97: ["schubert", "r", null, ["tune-op25-4", "scale-C-octaves-both", "tune-op10-8", "tune-moonlight-3", "tune-turca-run"]],
  98: ["haydn", "l", null, ["tune-wtc-c-minor", "tune-revolutionary", "tune-op10-1", "tune-op25-4", "tune-moonlight-3"]],
  99: ["papageno", "r", null, ["octave-tremolo", "tune-op25-6", "tune-op10-1", "tune-op25-4", "tune-op10-8"]],
  100: ["goldenhall", "r", "conductor", ["tune-op25-6", "tune-op10-1", "tune-op10-8", "tune-turca-thirds", "tune-turca-run"]],
  101: ["steamer", "r", null, ["tune-op10-8", "tune-moonlight-3", "tune-bumblebee", "octave-tremolo", "tune-turca-run"]],
  102: ["greifenstein", "l", null, ["tune-revolutionary", "tune-op25-4", "tune-moonlight-3", "tune-turca-run", "tune-wtc-c-minor"]],
  103: ["krems", "r", null, ["tune-op25-4", "tune-op10-1", "tune-canon-variation", "tune-moonlight-3", "scale-C-octaves-both"]],
  104: ["orchard", "r", null, ["tune-op25-6", "tune-op10-1", "tune-bumblebee", "tune-turca-thirds", "tune-op10-8"]],
  105: ["bluetower", "l", null, ["tune-revolutionary", "tune-op25-4", "tune-moonlight-3", "tune-turca-thirds", "scale-C-octaves-both"]],
};
const NAMES = {
  91: "The Hofburg Ballroom", 92: "The Court Silver Hall", 93: "The Albertina Bastion", 94: "The Opera Roof", 95: "The Golden Fiddler",
  96: "The Concert House", 97: "Schubert's Birth House", 98: "Haydn's House", 99: "The Papageno Gate", 100: "The Golden Hall",
  101: "The Steamer Quay", 102: "Greifenstein Rock", 103: "The Krems Gate", 104: "The Apricot Orchards", 105: "The Blue Tower",
};
const bossOf = (L) => L.waves[L.waves.length - 1].foes.find((f) => CFG.enemies[f.kind].boss)?.kind || null;
const foesOf = (L) => L.waves.reduce((s, w) => s + w.foes.length, 0);

/* ------------------------------------------------------------------------------------------ as made -- */
test("levels 91 to 105 are the plans': place, hand, boss, phrases; each sound as music in its hand, with an existing track", () => {
  assert.equal(CFG.levels.length, 120, "and 106 to 120 after them (tests/levels_106_120_test.mjs)");
  assert.deepEqual(CFG.levels.map((l) => l.n), upTo(1, 120));
  const names = new Set(CFG.levels.filter((l) => l.n < 91).map((l) => l.name));
  const tracks = new Set(CFG.levels.filter((l) => l.n < 91).map((l) => l.music));
  for (const n of NEW) {
    const L = levelOf(n), raw = rawOf(n), [place, hand, boss, uses] = PLAN[n];
    assert.equal(L.setting, place, `${n}: its place`);
    assert.equal(L.place, place, `${n}: played in its own place, not one it falls back to`);
    assert.equal(L.hand, hand, `${n}: its hand`);
    assert.equal(bossOf(L), boss, `${n}: its boss`);
    assert.equal(L.name, NAMES[n], `${n}: the plan's name`);
    assert.equal(L.name, SETTINGS[place].name, `${n}: named for its place`);
    assert.ok(L.name.length <= 26, `${n}: a name short enough for a phone's title bar (${L.name})`);
    assert.ok(!names.has(L.name), `${n}: a name of its own (${L.name})`); names.add(L.name);
    assert.ok(L.weather && /^(rain|fog|snow|dark|fireworks)$/.test(L.weather), `${n}: weather (${L.weather})`);
    // no new music: a track an earlier level already plays, the one its place borrows
    assert.ok(tracks.has(L.music) && fs.existsSync(path.join(WEB, L.music)), `${n}: an existing track (${L.music})`);
    assert.equal(L.music, SETTINGS[place].music, `${n}: its place's track`);
    for (const s of [L.name, raw.idea || "", ...L.waves.map((w) => w.name)]) assert.ok(!s.includes("\u2014"), `${n}: no em dashes`);
    // every phrase is cut from one of the plan's, and every one of the plan's is played
    const from = new Set(Object.values(raw.phrases).map((p) => (typeof p === "string" ? p : p.from)));
    assert.deepEqual([...from].sort(), [...uses].sort(), `${n}: the plan's phrases`);
    for (const id of uses) assert.ok(PARTIALS.has(id), `${n}: ${id} is a phrase there is`);
    // in the hand that plays it, and the hand it changes to
    const H = CFG.hands, inHand = (h, m) => (h === "r" ? m >= H.r.low : m <= H.l.high);
    for (const [id, P] of Object.entries(L.set)) for (const m of P.notes) assert.ok(inHand(hand, m), `${n}: ${id} note ${m} is out of the ${hand} hand`);
    if (L.handSwitchAt) for (const [id, P] of Object.entries(L.switchSet)) for (const m of P.notes) assert.ok(inHand(L.switchHand, m), `${n}: ${id} (after the switch) note ${m}`);
    // every creature carries three phrases of its level (the boss his own music)
    for (const w of L.waves) for (const f of w.foes) {
      assert.ok(CFG.enemies[f.kind], `${n}: ${f.kind}`);
      if (!CFG.enemies[f.kind].boss) assert.equal((f.notes || []).length, 3, `${n}: a ${f.kind} carries three phrases`);
      for (const id of f.notes || []) assert.ok(L.set[id], `${n}: ${f.kind} carries ${id}, a phrase of the level`);
    }
  }
  // as many creatures a level as 76 to 90 or more, and they come a little faster
  const avg = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b && !l.boss); return ls.reduce((s, l) => s + foesOf(l), 0) / ls.length; };
  assert.ok(avg(91, 105) >= avg(76, 90), `as many creatures a level (${avg(91, 105).toFixed(1)} against ${avg(76, 90).toFixed(1)})`);
  const pace = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b); return ls.reduce((s, l) => s + (rawOf(l.n).pace || 1), 0) / ls.length; };
  assert.ok(pace(91, 105) > pace(76, 90), `and they come faster (${pace(91, 105).toFixed(2)} against ${pace(76, 90).toFixed(2)})`);
  // the hand changes half way through on 92, 95, 98, 102 and 105, the plan's left-hand levels, never on the boss level:
  // left hand first, then the right
  assert.deepEqual(CFG.levels.filter((l) => l.handSwitchAt > 0 && l.n > 90 && l.n <= 105).map((l) => l.n), [92, 95, 98, 102, 105]);
  for (const n of [92, 95, 98, 102, 105]) {
    const L = levelOf(n);
    assert.equal(L.handSwitchAt, 0.5, `${n}: half way`);
    assert.equal(L.hand, "l"); assert.equal(L.switchHand, "r", `${n}: to the right hand`);
    assert.ok(Object.keys(L.switchSet).length >= 6, `${n}: phrases for the other hand`);
  }
  // a gold bar for every level, and the boss level's evening the longest of the map
  assert.equal(CFG.gold.par.length, 120);
  assert.ok(CFG.gold.par[99] > Math.max(...CFG.gold.par.slice(90, 99), ...CFG.gold.par.slice(100, 105)), "100's evening is the longest of the map");
  // the deep growth goes on: every creature has a fifth more health again, the bosses too
  for (const n of NEW) assert.equal(core.deepOf(CFG, levelOf(n)), 1.2, `${n}: as deep as 51 to 90`);
});

/* ------------------------------------------------------------------------------- a place of its own -- */
test("every level from 91 to 105 is a place of its own: no place of 1 to 90, of a boss stop or of another of the fifteen", () => {
  const before = new Set([...CFG.levels.filter((l) => l.n < 91), ...CFG.stops].map((l) => l.setting));
  const mine = NEW.map((n) => levelOf(n).setting);
  assert.equal(new Set(mine).size, 15, "fifteen places, one to a level");
  for (const n of NEW) assert.ok(!before.has(levelOf(n).setting), `${n}: ${levelOf(n).setting} is no place of 1 to 90 or of a boss stop`);
  // and from 91 on no two levels share a place at all
  const all = CFG.levels.map((l) => l.setting);
  for (const n of NEW) assert.equal(all.filter((s) => s === levelOf(n).setting).length, 1, `${n}: its place is its alone`);
  // each is a whole place: lamps clear of its ledges, ledges at both heights, its music, its picture on the map, its
  // toy street with a ground of its own, props and a backdrop that are its own
  const { lamps, ledges } = CFG;
  const chunks = [];
  for (const n of NEW) {
    const id = levelOf(n).setting;
    assert.ok(lamps[id]?.length >= 3, `${id}: lamps`);
    assert.ok(ledges.places[id]?.length >= 4 && ledges.places[id].some((l) => l.h === 2), `${id}: ledges, the second height too`);
    for (const x of lamps[id]) assert.ok(!ledges.places[id].some((l) => l.h === 1 && x > l.x0 - 40 && x < l.x1 + 40), `${id}: the lamp at ${x} stands clear of the ledges`);
    assert.ok(rawSettings.settings[id], `${id}: in settings.json`);
    assert.ok(fs.existsSync(path.join(WEB, SETTINGS[id].music)), `${id}: its track`);
    assert.ok(PLACE[id] && PLACE[id].length > 200, `${id}: a picture for its stop on the map`);
    assert.ok(PLACES[id] && typeof PLACES[id].build === "function" && typeof PLACES[id].ledge_ === "function" && GROUND[id], `${id}: its lamplit toy street and ground`);
    assert.equal(resolvePlace(id), id, `${id}: built as itself, not the street it would fall back to`);
    for (const k of ["fog", "ground", "halo"]) assert.ok(PLACES[id][k], `${id}: ${k}`);
    const c = chunk(id), v = (g) => (g ? g.attributes.position.count : 0), size = v(c.solid) + v(c.plain) + v(c.glow);
    assert.ok(size > 50000 && size < 1200000, `${id}: a street of its own, no heavier than the places there are (${size} vertices)`);
    chunks.push(size);
  }
  // sky, fog and ground differ from place to place: fifteen looks, not one
  assert.equal(new Set(mine.map((id) => JSON.stringify([PLACES[id].sky, PLACES[id].fog, PLACES[id].ground]))).size, 15);
  assert.equal(new Set(chunks).size, 15, "fifteen streets, each built its own way");
  for (const f of ["toys-places5.js", "toys-places6.js", "toys-places7.js"]) assert.ok(!fs.readFileSync(path.join(WEB, "js/art", f), "utf8").includes("\u2014"), `${f}: no em dashes`);
});

test("a soldier recruited every fifth level as the game does it (95, 100, 105), each with phrases short enough", () => {
  assert.deepEqual(CFG.levels.filter((l) => l.recruit && l.n > 90 && l.n <= 105).map((l) => l.n), [95, 100, 105]);
  for (const [n, of] of [[95, 95], [100, 99], [105, 105]]) {
    const L = levelOf(n), F = levelOf(L.recruit.phrasesOf);
    assert.equal(L.recruit.phrasesOf, of, `${n}: the phrases of ${n === of ? "the level itself" : "the level before the boss"}`);
    assert.ok(L.recruit.who.every((k) => CFG.allies.kinds[k]), `${n}: soldiers there are (${L.recruit.who})`);
    const r = createConversion({ cfg: CFG, phrases: F.set, hand: F.hand, seed: 3, kinds: L.recruit.who });
    assert.ok(r.ids.length >= 2, `${n}: at least two phrases of four notes or fewer for the round (${r.ids})`);
  }
});

/* ------------------------------------------------------------------------------------ the Conductor -- */
// a boss wave alone, until the boss is in
function bossIn(n, kind) {
  const L = levelOf(n), cfg = { ...CFG, levels: [{ ...L, waves: [L.waves[L.waves.length - 1]] }], stops: [] }, K = kitFor(CFG, L.stop ? L.strength : n);
  const g = core.createGame({ cfg, level: n, seed: 3, cards: K.cards, xp: K.xp });
  for (let i = 0; i < 400 && !g.enemies.some((e) => e.kind === kind); i++) core.step(g, 0.05);
  return { g, e: g.enemies.find((e) => e.kind === kind) };
}
test("level 100's boss is the Silent Conductor, stronger than at his stop and than the Quartet of 90; the stop (905) is as it was", () => {
  const L = levelOf(100), last = L.waves[L.waves.length - 1];
  assert.ok(L.boss, "a boss level");
  assert.equal(last.foes.length, 1);
  assert.equal(last.foes[0].kind, "conductor");
  assert.equal(last.name, "The Silent Conductor");
  assert.equal(rawOf(100).boss, "The Silent Conductor");
  assert.equal(CFG.enemies.conductor.name, "The Silent Conductor");
  for (const id of last.foes[0].notes) assert.ok(L.set[id], `the boss carries ${id}, the level's own`);
  // at his stop: the stop's numbers and phases, as they were before level 100 was made
  const S = CFG.stops.find((l) => l.n === 905);
  assert.equal(S.setting, "opera"); assert.equal(bossOf(S), "conductor");
  assert.equal(CFG.enemies.conductor.hp, 420); assert.equal(CFG.enemies.conductor.exp, 300); assert.deepEqual(CFG.enemies.conductor.coins, [22, 22]);
  const P905 = CFG.boss.conductor.phases;
  assert.deepEqual(P905.map((P) => [P.act.join(), P.bpm, P.cue.count, P.cue.lines, P.cue.blast.speed, P.cue.blast.depth, P.horde.n, P.horde.most, P.hold.time]),
    [["cue,horde,cue,hold,rest", 96, 4, 1, 900, 0.15, 2, 2, 2.6], ["cue,horde,cue,hold", 120, 4, 2, 960, 0.15, 2, 3, 2.2]]);
  const stop = bossIn(905, "conductor"), lvl = bossIn(100, "conductor");
  assert.equal(stop.e.maxHp, 420, "at the stop he is as he was");
  assert.ok(lvl.e.maxHp >= 5 * stop.e.maxHp, `on level 100 he lasts far longer (${lvl.e.maxHp} against ${stop.e.maxHp})`);
  assert.ok(CFG.boss.conductor.levels[100].hp > CFG.boss.quartet.levels[90].hp, "and longer than the Quartet of 90");
  assert.ok(lvl.e.hit > stop.e.hit, `and hits harder (${lvl.e.hit} against ${stop.e.hit})`);
  const P100 = CFG.boss.conductor.levels[100].phases;
  assert.equal(P100.length, P905.length);
  for (let i = 0; i < P100.length; i++) {
    const A = P100[i], B = P905[i];
    assert.ok(A.bpm > B.bpm && A.cue.count <= B.cue.count, `phase ${i + 1}: a quicker beat, no more of it counted in (less time to step off his line)`);
    assert.ok(A.cue.lines >= B.cue.lines && A.cue.blast.speed > B.cue.blast.speed && A.cue.blast.depth >= B.cue.blast.depth, `phase ${i + 1}: as many lines, played quicker`);
    assert.ok(A.horde.n >= B.horde.n && A.horde.most >= B.horde.most, `phase ${i + 1}: as much of the house on`);
    assert.ok(A.hold.time < B.hold.time, `phase ${i + 1}: shorter pauses, less time open (${A.hold.time} against ${B.hold.time})`);
    assert.ok(A.act.filter((x) => x === "cue").length > B.act.filter((x) => x === "cue").length, `phase ${i + 1}: more cues between pauses`);
  }
  assert.ok(!CFG.boss.conductor.levels[905], "no level numbers for the stop");
});

test("a fair player beats the Conductor on 100: he counts in before he strikes, hurts a player who stands still, and takes longer than at his stop", () => {
  const only = (w) => [w[w.length - 1]];
  const fair = playLevel(CFG, 100, { only, beat: 0.42 }), still = playLevel(CFG, 100, { only, beat: 999, dodge: false, most: 70 });
  assert.equal(fair.bossSeen, "conductor");
  assert.ok(fair.won, `a fair player wins (${fair.lost ? "lost" : "still going"} after ${fair.t.toFixed(0)} s)`);
  assert.ok(fair.left >= 0.3, `with health to spare (${Math.round(fair.left * 100)}%)`);
  assert.ok(fair.pulls >= 3 && fair.bossHits > 0, `he counts in (${fair.pulls}) and played phrases hurt him (${fair.bossHits})`);
  assert.ok(still.hurt >= 3, `standing still and silent, he is hurt (${still.hurt} times)`);
  const atStop = playLevel(CFG, 905, { only, beat: 0.42 });
  assert.ok(atStop.won && fair.t > atStop.t * 1.2, `a longer fight than at the stop (${fair.t.toFixed(0)} s against ${atStop.t.toFixed(0)} s)`);
});

/* -------------------------------------------------------------------------------------- the balance -- */
// the fair player of tools/level_balance.mjs, through every wave and the boss, with enemies hitting 20% harder and bolts
// costing 1.2 mana (2026-12-05)
test("balance: a fair player wins each of 91 to 105 with health to spare, and a slower one most", () => {
  const seeds = 4, of = (a, b, beat) => { const out = []; for (let n = a; n <= b; n++) out.push(levelReport(CFG, n, { seeds, beat })); return out; };
  const sum = (rs) => ({ wins: rs.reduce((s, r) => s + r.wins, 0), left: rs.reduce((s, r) => s + r.left, 0) / rs.length, hurt: rs.reduce((s, r) => s + r.hurt, 0) / rs.length });
  // a key every 0.42 s: every level won, on every seed, with health to spare
  const fair = of(91, 105, 0.42);
  for (const R of fair) {
    assert.equal(R.wins, seeds, `level ${R.n} (${R.name}): won ${R.wins} of ${seeds}`);
    assert.ok(R.left >= 0.5, `level ${R.n}: health left ${Math.round(R.left * 100)}%`);
  }
  assert.ok(sum(fair).left >= 0.75, `91 to 105 at 0.42 s a key: ${Math.round(sum(fair).left * 100)}% left on average`);
  // (measured: 85% left on average, no level under 66%; 76 to 90 leave him 83%)
  // the slow test player, a key every 0.6 s: on these four seeds he wins 47 of the 60 (76 to 90: 50), every level at
  // least twice, all four times on 91, 97, 100, 103 and 104, twice on 93, 94 and 105; with 40% of his health left on
  // average (76 to 90: 27%), as a level's few hard runs are lost outright rather than scraped through
  const slow = of(91, 105, 0.6);
  for (const R of slow) assert.ok(R.wins >= seeds - 2, `level ${R.n} (${R.name}) at 0.6 s a key: won ${R.wins} of ${seeds}`);
  assert.ok(sum(slow).wins >= 47, `91 to 105 at 0.6 s a key: won ${sum(slow).wins} of ${15 * seeds}`);
  assert.ok(sum(slow).left > 0.2, `not a cliff (${Math.round(sum(slow).left * 100)}%)`);
});

/* ------------------------------------------------------------------------------------- progression -- */
const won = (cfg, run, n) => afterLevel(cfg, run, n, { won: true, xp: { ...run.xp }, allies: [], staff: 0, gold: { total: 10 }, accuracy: 0.9, time: 100 });
test("91 opens after 90, a run kept from before 91 was made finds it open, 105 opens 106, and saves keep them", () => {
  const r = newRun(7);
  r.won = upTo(1, 89); r.reached = 90;
  won(CFG, r, 90);
  assert.equal(r.reached, 91, "winning 90 opens 91");
  for (let n = 91; n <= 104; n++) { won(CFG, r, n); assert.equal(r.reached, n + 1, `winning ${n} opens ${n + 1}`); }
  won(CFG, r, 105);
  assert.equal(r.reached, 106, "winning 105 opens 106 (levels 106 to 120)");
  assert.equal(r.won.length, 105);
  // a run stored when 90 was the last level: 90 won, 90 reached. It comes back with 91 open
  const old = { ...newRun(9), won: upTo(1, 90), reached: 90 };
  assert.equal(revive(JSON.parse(JSON.stringify(old)), CFG).reached, 91);
  const mid = { ...newRun(9), won: upTo(1, 97), reached: 98 };
  assert.equal(revive(JSON.parse(JSON.stringify(mid)), CFG).reached, 98);
  const back = revive(JSON.parse(JSON.stringify(r)), CFG);
  assert.equal(back.reached, 106); assert.deepEqual(back.won, r.won);
  const at90 = { ...old, began: 1, at: 5 }, at100 = { ...old, began: 1, at: 2, won: upTo(1, 100), reached: 101 };
  assert.equal(better(at90, at100), at100);
});

/* ----------------------------------------------------------------------------------------- map 7 -- */
test("map 7 is one road over the whole map: a stop of its own for every level of 91 to 105, each its own place", () => {
  assert.ok(MAPS.length >= 7, "map 8 after it (tests/levels_106_120_test.mjs)");
  assert.equal(MAPS[6].name, "The last waltz");
  assert.equal(MAPS[6].short, "Round the city, up the river");
  for (const n of NEW) assert.equal(mapOf(n), 6, `level ${n} is on map 7`);
  assert.equal(mapOf(90), 5, "90 is still map 6's last");
  const stops = stopsOf(6, CFG.levels), mains = stops.filter((st) => st.L);
  assert.equal(stops.length, 15, "no level still to come on map 7");
  assert.deepEqual(mains.map((st) => st.n), NEW, "fifteen stops, in the order of the road");
  assert.ok(mains.every((st) => !st.again.length), "no level is a lamp on another's rim");
  assert.deepEqual(Object.keys(MAPS[6].at).sort(), NEW.map((n) => levelOf(n).setting).sort(), "every stop a place of its own");
  assert.ok(!MAPS[6].back, "and none comes back");
  // one road: along the middle right to left (91 to 95), back along the bottom (96 to 100), over the river at the right
  // and up it along the top, right to left (101 to 105)
  const row = (a, b) => mains.filter((st) => st.n >= a && st.n <= b);
  const rising = (sts) => sts.every((st, i) => !i || st.x > sts[i - 1].x), falling = (sts) => sts.every((st, i) => !i || st.x < sts[i - 1].x);
  assert.ok(row(91, 95).every((st) => st.y > 250 && st.y < 420) && falling(row(91, 95)), "91 to 95 along the middle");
  assert.ok(row(96, 100).every((st) => st.y > 470) && rising(row(96, 100)), "96 to 100 along the bottom");
  assert.ok(row(101, 105).every((st) => st.y < 200) && falling(row(101, 105)), "101 to 105 along the top");
  for (let i = 0; i < mains.length; i++) for (let j = i + 1; j < mains.length; j++) assert.ok(Math.hypot(mains[i].x - mains[j].x, mains[i].y - mains[j].y) > 140, `${mains[i].n} and ${mains[j].n} apart`);
  // every stop wears its place's name and picture
  const svg0 = drawMap(6, { r: { reached: 105, won: upTo(1, 104) }, sel: 105, levels: CFG.levels, settings: SETTINGS });
  const label = (n) => svg0.match(new RegExp(`<g class="pl [^"]*" data-n="${n}"[^>]*>(?:(?!<g class="pl ).)*?<text class="nm"[^>]*>([^<]*)</text>`))?.[1];
  const nameOf = (id) => SETTINGS[id].name.replace(/^The /, "").replace(/^./, (c) => c.toUpperCase());
  for (const st of mains) assert.equal(label(st.n).replace(/&#39;|&apos;/g, "'"), nameOf(st.id), `${st.n}: its place's name`);
  for (const st of mains) assert.ok(svg0.includes(PLACE[st.id]), `${st.n}: its place's picture`);
  assert.ok(!svg0.includes("\u2014"), "no em dashes on the map");
  // the boss and the recruits marked; picking a level picks that stop alone, with the hat over it
  for (const sel of [91, 95, 100, 101, 105]) {
    const svg = drawMap(6, { r: { reached: 105, won: upTo(1, 104) }, sel, levels: CFG.levels, settings: SETTINGS });
    const at = (n) => svg.match(new RegExp(`<g class="pl [^"]*" data-n="${n}"[^>]*transform="translate\\(([-\\d.]+) ([-\\d.]+)\\)"`));
    assert.match(at(sel)[0], /\bsel\b/, `${sel} picked`);
    assert.equal([...svg.matchAll(/stroke="#ffe9b0" stroke-width="6"/g)].length, 1, `one stop drawn large when ${sel} is picked`);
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
// a player who has won 1 to 104 but 100, brought there as the bot is: a card for each level and the experience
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
  const K = kitFor(CFG, 105);
  await page.evaluate((K) => { const r = __vad.run; r.reached = 105; r.won = Array.from({ length: 104 }, (_, i) => i + 1).filter((n) => n !== 100); r.todo = []; r.mapPage = 6; r.cards = K.cards; r.xp = K.xp; __vad.run = r; }, K);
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

test("E2E: each of 91 to 105 loads in its own place and plays its phrases with no errors at 1440x900 and 390x844", { timeout: 1500000 }, async () => {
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
        const L = await page.evaluate((n) => { const L = __vad.CONFIG.levels.find((l) => l.n === n); return { hand: L.hand, place: __vad.G.place, set: Object.keys(L.set), sw: L.handSwitchAt || 0, built: __vad.G.art.built() }; }, n);
        assert.equal(L.place, PLAN[n][0], `${tag} level ${n}: in its place`);
        assert.ok(L.built.includes(PLAN[n][0]), `${tag} level ${n}: its own street is built (${L.built})`);
        // its name whole in the title bar, never cut short with an ellipsis
        const title = await page.evaluate(() => { const el = document.querySelector("#hud .lvl"); return { w: el.scrollWidth, room: el.clientWidth, text: document.getElementById("hud-level").textContent }; });
        assert.ok(title.w <= title.room + 1, `${tag} level ${n}: the name fits the title bar (${title.text}: ${title.w} of ${title.room})`);
        await page.evaluate(drive);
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

test("E2E: going from place to place keeps no more than two places built, and what the GPU holds stops growing", { timeout: 600000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const { ctx, page, errors } = await boot(browser, url, { width: 1440, height: 900 });
    const seen = [];
    // fifteen places one after another, then the first five again
    for (const n of [...NEW, ...NEW.slice(0, 5)]) {
      await page.evaluate((n) => __vad.play(n, { chest: false }), n);
      await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, n, { timeout: 15000 });
      await page.waitForTimeout(150);
      const m = await page.evaluate(() => ({ built: __vad.G.art.built(), gpu: __vad.G.art.memory() }));
      assert.ok(m.built.length <= 2, `level ${n}: ${m.built.length} places built (${m.built})`);
      assert.ok(m.built.includes(PLAN[n][0]), `level ${n}: its own place among them`);
      seen.push(m.gpu.geometries);
    }
    // the geometries of the places freed: no more held after twenty places than after the first few (the creatures'
    // own shapes are kept, once each)
    const early = Math.max(...seen.slice(0, 8)), late = Math.max(...seen.slice(8));
    assert.ok(late <= early * 1.25, `geometries held: ${seen.join(", ")}`);
    // the one before is kept for a quick replay: back to it builds nothing new
    await page.evaluate(() => __vad.play(104, { chest: false }));
    await page.waitForFunction(() => __vad.G.game?.level === 104, null, { timeout: 15000 });
    await page.evaluate(() => __vad.play(105, { chest: false }));
    await page.waitForFunction(() => __vad.G.game?.level === 105, null, { timeout: 15000 });
    assert.deepEqual((await page.evaluate(() => __vad.G.art.built())).sort(), ["bluetower", "orchard"]);
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: the Silent Conductor comes in at the end of level 100 and is beaten, and the level is marked won", { timeout: 900000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height} level 100`, { ctx, page, errors } = await boot(browser, url, size);
      // straight to the last wave (this page plays nothing else)
      await page.evaluate(() => { const L = __vad.CONFIG.levels.find((l) => l.n === 100); L.waves = [L.waves[L.waves.length - 1]]; __vad.G.speed = 3; __vad.play(100, { chest: false }); });
      await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 100, null, { timeout: 15000 });
      await page.evaluate(drive);
      await page.waitForFunction(() => { const b = __vad.G.game?.enemies.find((e) => e.kind === "conductor"); return b && b.boss?.state === "fight"; }, null, { timeout: 30000 });
      const boss = await page.evaluate(() => { const b = __vad.G.game.enemies.find((e) => e.kind === "conductor"); return { hp: b.maxHp, name: b.K.name, place: __vad.G.place }; });
      assert.ok(boss.hp > 420, `${tag}: the level's boss, not the stop's (${boss.hp})`);
      assert.equal(boss.name, "The Silent Conductor");
      assert.equal(boss.place, "goldenhall", `${tag}: in the Golden Hall`);
      await page.waitForFunction(() => /won|lost/.test(window.__drive.phase || ""), null, { timeout: 400000 });
      const S = await done(page);
      assert.equal(S.phase, "won", `${tag}: beaten`);
      assert.ok(S.kinds.includes("conductor"), `${tag}: the boss was there`);
      await page.waitForFunction(() => __vad.run.won.includes(100), null, { timeout: 15000 });
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await page.evaluate(() => { __vad.G.speed = 1; });
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
