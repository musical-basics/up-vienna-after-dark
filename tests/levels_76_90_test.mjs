// Levels 76 to 90 (docs/vienna-after-dark/levels100.json in the monorepo, the approved plan): each is the plan's hand
// and phrases, with the music it was made with; a soldier is recruited every fifth level as the game does it (80, 85,
// 90); level 80 is the Countess of the Maze and level 90 the Skeleton Quartet, each as a level's own boss, stronger than
// at their boss stops, and the stops are as they were; a fair player wins every one of them, a slower one most, and finds
// them harder than 61 to 75; 76 opens after 75 and all fifteen are on map 6, a map of their own, each with a stop of its
// own. In the browser each of them loads and plays its phrases without an error on a computer and on a phone, and the
// Countess and the Quartet come in at the end of 80 and 90 and are beaten. (Every level's name, 1 to 90, fitting the
// phone's title bar is tests/levels_51_60_test.mjs.)
// Re-placed (the 500-level plan, Lionel: "every level should be a new part of the map"): each of 76 to 90 is a place of
// its own in the Prater and Schonbrunn (toys-places8.js, toys-places9.js), no other level's, standing on the ledges and
// by the lamps of the place it was played in before, so it plays exactly as it did, with the same background track.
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
import { STANDS_ON } from "../web/js/config.js";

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
const NEW = Array.from({ length: 15 }, (_, i) => 76 + i);
const upTo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// the plan, as approved: place, hand, boss, and the phrases (partials) each level is made of; and the place it was played
// in before it was given one of its own (whose ledges, lamps and music it keeps)
const PLAN = {
  76: ["lusthaus", "r", null, ["tune-turca-both", "scale-C-tenths", "arp-G-2oct", "tune-k545-opening", "tune-clementi-both"], "gate", "The Lusthaus"],
  77: ["chestnuts", "r", null, ["tune-entertainer", "scale-C-tenths", "tune-turca-both", "tune-k545-opening", "arp-G-2oct"], "market", "The Chestnut Avenue"],
  78: ["liliput", "l", null, ["tune-clementi-both", "hanon-1", "arp-C-2oct-lh", "tune-turca-both", "scale-C-tenths"], "workshop", "The Liliput Railway"],
  79: ["ghosttrain", "r", null, ["syncopated-sixteenths", "tune-toccata", "hanon-2", "tune-turca-both", "scale-C-tenths"], "clocktower", "The Prater Ghost Train"],
  80: ["augarten", "r", "countess", ["tune-k545-scales", "scale-C-tenths", "tune-k545-run", "tune-passacaglia", "tune-toccata"], "maze", "The Augarten Hedges"],
  81: ["hietzing", "r", null, ["dom7-arp-G-2oct", "tune-passacaglia", "hanon-2", "tune-k545-scales", "syncopated-sixteenths"], "alley", "The Hietzing Pavilion"],
  82: ["zoo", "l", null, ["tune-turca-both", "ii-V-I-C", "tune-k545-run", "arp-C-2oct-lh", "tune-k545-scales"], "gate", "The Imperial Zoo"],
  83: ["obelisk", "r", null, ["tune-pathetique-rondo", "tune-passacaglia", "tune-toccata", "tune-k545-broken", "dom7-arp-G-2oct"], "cemetery", "The Obelisk Fountain"],
  84: ["ruin", "r", null, ["syncopated-sixteenths", "trill-termination", "tune-k545-broken", "ii-V-I-C", "tune-pathetique-rondo"], "clocktower", "The Make-believe Ruin"],
  85: ["neptune", "r", null, ["tune-hungarian-5", "tune-turca-octaves", "trill-termination", "tune-pathetique-rondo", "tune-k545-broken"], "market", "The Neptune Fountain"],
  86: ["coaches", "l", null, ["ii-V-I-C", "tune-hungarian-5", "tune-k545-run", "hanon-2", "tune-pathetique-rondo"], "alley", "The Golden Coaches"],
  87: ["orangery", "r", null, ["tune-turca-octaves", "scale-Am-harm-2oct", "tune-invention-1", "dim7-arp-B", "tune-hungarian-5"], "gate", "The Orangery"],
  88: ["courttheatre", "r", null, ["tune-k310", "tune-invention-1", "scale-Am-harm-2oct", "dim7-arp-B", "tune-turca-octaves"], "opera", "The Court Theatre"],
  89: ["mirrorroom", "l", null, ["tune-hungarian-5", "tune-k310", "tune-invention-1", "tune-k545-broken", "ii-V-I-C"], "market", "The Mirror Room"],
  90: ["composers", "r", "quartet", ["tune-invention-13", "scale-Am-harm-2oct", "tune-pathetique-rondo", "chromatic-octaves", "tune-badinerie"], "cemetery", "The Composers' Graves"],
};
const bossOf = (L) => L.waves[L.waves.length - 1].foes.find((f) => CFG.enemies[f.kind].boss)?.kind || null;
const foesOf = (L) => L.waves.reduce((s, w) => s + w.foes.length, 0);

/* ------------------------------------------------------------------------------------------ as made -- */
test("levels 76 to 90 are the plan's: place, hand, boss, phrases; each sound as music in its hand, with its place's music", () => {
  assert.equal(CFG.levels.length, 120, "and 91 to 120 after them (tests/levels_91_105_test.mjs, levels_106_120_test.mjs)");
  assert.deepEqual(CFG.levels.map((l) => l.n), upTo(1, 120));
  const names = new Set(CFG.levels.filter((l) => l.n < 76).map((l) => l.name));
  const tracks = new Set(CFG.levels.filter((l) => l.n < 76).map((l) => l.music));
  for (const n of NEW) {
    const L = levelOf(n), raw = rawOf(n), [place, hand, boss, uses, was, name] = PLAN[n];
    assert.equal(L.setting, place, `${n}: its place`);
    assert.equal(L.name, name, `${n}: its name`);
    assert.equal(L.hand, hand, `${n}: its hand`);
    assert.equal(bossOf(L), boss, `${n}: its boss`);
    assert.ok(!names.has(L.name), `${n}: a name of its own (${L.name})`); names.add(L.name);
    assert.ok(L.weather && /^(rain|fog|snow|dark|fireworks)$/.test(L.weather), `${n}: weather (${L.weather})`);
    // no new music: the track it played before it had a place of its own, the one the earlier levels of that place play
    assert.ok(tracks.has(L.music) && fs.existsSync(path.join(WEB, L.music)), `${n}: music already there (${L.music})`);
    assert.equal(L.music, CFG.levels.find((l) => l.setting === was).music, `${n}: the same track as before, ${was}'s`);
    for (const s of [L.name, raw.idea || "", ...(raw.names || []), ...L.waves.map((w) => w.name)]) assert.ok(!s.includes("\u2014"), `${n}: no em dashes`);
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
  // more creatures a level than 61 to 75, and they come faster
  const avg = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b && !l.boss); return ls.reduce((s, l) => s + foesOf(l), 0) / ls.length; };
  assert.ok(avg(76, 90) > avg(61, 75), `more creatures a level (${avg(76, 90).toFixed(1)} against ${avg(61, 75).toFixed(1)})`);
  const pace = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b); return ls.reduce((s, l) => s + (rawOf(l.n).pace || 1), 0) / ls.length; };
  assert.ok(pace(76, 90) > pace(61, 75), `and they come faster (${pace(76, 90).toFixed(2)} against ${pace(61, 75).toFixed(2)})`);
  // the hand changes half way through on 78, 82, 86 and 89, every fourth level or so and never on a boss level, as on
  // 41 to 75: left hand first, then the right
  assert.deepEqual(CFG.levels.filter((l) => l.handSwitchAt > 0 && l.n > 75 && l.n <= 90).map((l) => l.n), [78, 82, 86, 89]);
  for (const n of [78, 82, 86, 89]) {
    const L = levelOf(n);
    assert.equal(L.handSwitchAt, 0.5, `${n}: half way`);
    assert.equal(L.switchHand, L.hand === "r" ? "l" : "r", `${n}: to the other hand`);
    assert.ok(Object.keys(L.switchSet).length >= 6, `${n}: phrases for the other hand`);
  }
  // a gold bar for every level, and the boss levels' evenings the longest of the map
  assert.equal(CFG.gold.par.length, 120);
  assert.ok(CFG.gold.par[79] > Math.max(...CFG.gold.par.slice(75, 79)), "80's evening is longer than 76 to 79");
  assert.ok(CFG.gold.par[89] > Math.max(...CFG.gold.par.slice(75, 89)), "90's evening is the longest of the map");
  // the deep growth goes on: every creature has a fifth more health again, the bosses too
  assert.equal(CFG.grow.deep.from, 51); assert.equal(CFG.grow.deep.hp, 0.2);
  for (const n of NEW) assert.equal(core.deepOf(CFG, levelOf(n)), 1.2, `${n}: as deep as 51 to 75`);
});

test("each of 76 to 90 is a place of its own, no other level's, built in the toy town, and plays as it did", async () => {
  const all = CFG.levels.concat(CFG.stops);
  const { PLACES } = await import("../web/js/art/toys-places.js");
  const { PLACE } = await import("../web/js/icons.js");
  const { chunk } = await import("../web/js/art/toys-world.js");
  const bytes = (g) => (g ? Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0) : 0);
  const seen = new Set();
  for (const n of NEW) {
    const L = levelOf(n), [place, , , , was] = PLAN[n];
    // its own: no other level of the campaign (or boss stop) is set there, and no two of these share one
    assert.deepEqual(all.filter((l) => l.setting === place).map((l) => l.n), [n], `${n}: ${place} is its place alone`);
    assert.ok(!seen.has(place), `${n}: ${place} not used twice`); seen.add(place);
    assert.equal(L.place, place, `${n}: played in its own place, not the street`);
    // made: drawn in the toy town, a picture on the map, named, with music
    assert.ok(PLACES[place] && PLACES[place].build && PLACES[place].ledge_, `${n}: ${place} is built`);
    assert.ok(PLACE[place], `${n}: ${place} has its picture on the map`);
    assert.equal(SETTINGS[place].name, L.name, `${n}: the place's name is the level's`);
    // it plays as it did: the ledges the creatures walk, the lamps of a power cut, the width of the street, the music
    assert.equal(STANDS_ON[place], was, `${n}: stands where ${was} did`);
    assert.deepEqual(CFG.ledges.places[place], CFG.ledges.places[was], `${n}: ${was}'s ledges`);
    assert.deepEqual(CFG.lamps[place], CFG.lamps[was], `${n}: ${was}'s lamps`);
    assert.deepEqual(CFG.street.edge[place] || CFG.street.edge.any, CFG.street.edge[was] || CFG.street.edge.any, `${n}: as narrow as ${was}`);
    assert.equal(SETTINGS[place].music, SETTINGS[was].music, `${n}: ${was}'s music`);
    // and modest: what the town is made of for it (chunk, as the game builds it) under 25 MB, the median place's size
    const c = chunk(place), mb = (bytes(c.solid) + bytes(c.plain) + bytes(c.glow)) / 1048576;
    assert.ok(mb < 25, `${n}: ${place} is ${mb.toFixed(1)} MB of geometry`);
  }
});

test("the halls of 76 to 90 keep their weather outside: nothing falls or bursts in the room, it is seen through the windows, and the weather is the level's as before", async () => {
  const { PLACES } = await import("../web/js/art/toys-places.js");
  const { keptOutside } = await import("../web/js/art/toys-weather.js");
  const halls = NEW.filter((n) => PLACES[PLAN[n][0]].inside);
  assert.deepEqual(halls, [86, 88, 89], "the rooms: the coach hall, the theatre, the mirror room");
  // the level's weather is what it was (the fireworks of 86, the power cut of 88 with its lamps and their mana, the rain
  // of 89); only where it is drawn changes
  assert.deepEqual(halls.map((n) => levelOf(n).weather), ["fireworks", "dark", "rain"]);
  for (const n of halls) {
    const id = PLAN[n][0], w = levelOf(n).weather;
    assert.ok(keptOutside(id, true), `${n}: ${id} keeps its weather outside`);
    if (w !== "dark") assert.equal(typeof PLACES[id].live, "function", `${n}: its ${w} is drawn at its windows`);
  }
  // and only these of map 6: a hall of another map keeps its weather as it was (but the rooms of 25, 91 and 96, which keep
  // their fireworks outside now too, tests/levels_31_45_test.mjs), and an open place has nothing to keep out
  for (const id of ["ridinghall", "opera", "theatre", "orangery", "lusthaus"]) assert.equal(keptOutside(id, !!PLACES[id].inside), false, id);
});

test("a soldier recruited every fifth level as the game does it (80, 85, 90), not the plan's own list, each with phrases short enough", () => {
  assert.deepEqual(CFG.levels.filter((l) => l.recruit && l.n > 75 && l.n <= 90).map((l) => l.n), [80, 85, 90]);
  for (const [n, of] of [[80, 79], [85, 85], [90, 89]]) {
    const L = levelOf(n), F = levelOf(L.recruit.phrasesOf);
    assert.equal(L.recruit.phrasesOf, of, `${n}: the phrases of ${n === of ? "the level itself" : "the level before the boss"}`);
    assert.ok(L.recruit.who.every((k) => CFG.allies.kinds[k]), `${n}: soldiers there are (${L.recruit.who})`);
    const r = createConversion({ cfg: CFG, phrases: F.set, hand: F.hand, seed: 3, kinds: L.recruit.who });
    assert.ok(r.ids.length >= 2, `${n}: at least two phrases of four notes or fewer for the round (${r.ids})`);
  }
});

/* ------------------------------------------------------------------------------- the Countess, the Quartet -- */
// a boss wave alone, until the boss is in
function bossIn(n, kind) {
  const L = levelOf(n), cfg = { ...CFG, levels: [{ ...L, waves: [L.waves[L.waves.length - 1]] }], stops: [] }, K = kitFor(CFG, L.stop ? L.strength : n);
  const g = core.createGame({ cfg, level: n, seed: 3, cards: K.cards, xp: K.xp });
  for (let i = 0; i < 400 && !g.enemies.some((e) => e.kind === kind); i++) core.step(g, 0.05);
  return { g, e: g.enemies.find((e) => e.kind === kind) };
}
function asBoss(n, kind, name) {
  const L = levelOf(n), last = L.waves[L.waves.length - 1];
  assert.ok(L.boss, `${n}: a boss level`);
  assert.equal(last.foes.length, 1);
  assert.equal(last.foes[0].kind, kind);
  assert.equal(last.name, name);
  assert.equal(rawOf(n).boss, name);
  assert.equal(CFG.enemies[kind].name, name);
  for (const id of last.foes[0].notes) assert.ok(L.set[id], `${n}: the boss carries ${id}, the level's own`);
}
test("level 80's boss is the Countess of the Maze, stronger than at her stop and than the Waiter of 70; the stop (904) is as it was", () => {
  asBoss(80, "countess", "The Countess of the Maze");
  // at her stop: the stop's numbers and phases, as they were before level 80 was made
  const S = CFG.stops.find((l) => l.n === 904);
  assert.equal(S.setting, "maze"); assert.equal(S.hand, "r"); assert.equal(bossOf(S), "countess");
  assert.equal(CFG.enemies.countess.hp, 420); assert.equal(CFG.enemies.countess.exp, 300); assert.deepEqual(CFG.enemies.countess.coins, [22, 22]);
  const P904 = CFG.boss.countess.phases;
  assert.deepEqual(P904.map((P) => [P.act.join(), P.hedge.windup, P.hedge.speed, P.hedge.wide, P.hedge.n, P.roses.windup, P.roses.n, P.roses.rose.speed]),
    [["hedge,roses,hedge,rest", 1.1, 250, 0.26, 1, 0.9, 2, 205], ["hedge,roses,hedge,roses,rest", 1.0, 270, 0.24, 2, 0.8, 3, 230]]);
  const stop = bossIn(904, "countess"), lvl = bossIn(80, "countess");
  assert.equal(stop.e.maxHp, 420, "at the stop she is as she was");
  assert.ok(lvl.e.maxHp >= 5 * stop.e.maxHp, `on level 80 she lasts far longer (${lvl.e.maxHp} against ${stop.e.maxHp})`);
  assert.ok(CFG.boss.countess.levels[80].hp > CFG.boss.waiter.levels[70].hp, "and longer than the Waiter of 70");
  assert.ok(lvl.e.hit > stop.e.hit, `and hits harder (${lvl.e.hit} against ${stop.e.hit})`);
  const P80 = CFG.boss.countess.levels[80].phases;
  assert.equal(P80.length, P904.length);
  for (let i = 0; i < P80.length; i++) {
    const A = P80[i], B = P904[i];
    assert.ok(A.hedge.windup < B.hedge.windup && A.hedge.speed > B.hedge.speed, `phase ${i + 1}: her walls grow sooner and come on quicker`);
    assert.ok(A.hedge.wide < B.hedge.wide, `phase ${i + 1}: a narrower way through`);
    assert.ok(A.roses.windup < B.roses.windup && A.roses.rose.speed > B.roses.rose.speed, `phase ${i + 1}: her roses sooner and quicker`);
    assert.ok(A.hedge.n >= B.hedge.n && A.roses.n >= B.roses.n, `phase ${i + 1}: as many walls and roses`);
    assert.ok(A.act.filter((x) => x !== "rest").length >= B.act.filter((x) => x !== "rest").length, `phase ${i + 1}: as much to dodge between rests`);
  }
  assert.ok(!CFG.boss.countess.levels[904], "no level numbers for the stop");
});

test("level 90's boss is the Skeleton Quartet, stronger than at their stop and than the Countess of 80; the stop (903) is as it was", () => {
  asBoss(90, "quartet", "The Skeleton Quartet");
  const S = CFG.stops.find((l) => l.n === 903);
  assert.equal(S.setting, "cemetery"); assert.equal(S.hand, "r"); assert.equal(bossOf(S), "quartet");
  assert.equal(CFG.enemies.quartet.hp, 440); assert.equal(CFG.enemies.quartet.exp, 300); assert.deepEqual(CFG.enemies.quartet.coins, [22, 22]);
  const P903 = CFG.boss.quartet.phases;
  assert.deepEqual(P903.map((P) => [P.act.join(), P.argue, P.violin.windup, P.violin.n, P.violin.stroke.speed, P.viola.windup, P.viola.n, P.viola.note.speed, P.cello.windup, P.cello.wave.speed, P.bass.windup, P.bass.n]),
    [["violin,cello,argue,viola,bass,argue", 2.6, 0.85, 2, 290, 0.85, 2, 190, 1.1, 620, 1.0, 2], ["violin+cello,argue,viola+bass,argue", 1.9, 0.8, 2, 310, 0.8, 2, 210, 1.1, 640, 1.0, 2]]);
  const stop = bossIn(903, "quartet"), lvl = bossIn(90, "quartet");
  assert.equal(stop.e.maxHp, 440, "at the stop they are as they were");
  assert.ok(lvl.e.maxHp >= 5 * stop.e.maxHp, `on level 90 they last far longer (${lvl.e.maxHp} against ${stop.e.maxHp})`);
  assert.ok(CFG.boss.quartet.levels[90].hp > CFG.boss.countess.levels[80].hp, "and longer than the Countess of 80");
  assert.ok(lvl.e.hit > stop.e.hit, `and hit harder (${lvl.e.hit} against ${stop.e.hit})`);
  const P90 = CFG.boss.quartet.levels[90].phases;
  assert.equal(P90.length, P903.length);
  for (let i = 0; i < P90.length; i++) {
    const A = P90[i], B = P903[i];
    for (const part of ["violin", "viola", "cello", "bass"]) assert.ok(A[part].windup < B[part].windup, `phase ${i + 1}: the ${part} winds up sooner`);
    assert.ok(A.violin.stroke.speed > B.violin.stroke.speed && A.viola.note.speed > B.viola.note.speed && A.cello.wave.speed > B.cello.wave.speed, `phase ${i + 1}: played quicker`);
    assert.ok(A.violin.n >= B.violin.n && A.viola.n >= B.viola.n && A.bass.n >= B.bass.n, `phase ${i + 1}: as many strokes, notes and thumps`);
    assert.ok(A.argue < B.argue, `phase ${i + 1}: shorter quarrels, less time open (${A.argue} against ${B.argue})`);
    assert.ok(A.act.filter((x) => x !== "argue").length >= B.act.filter((x) => x !== "argue").length - 1, `phase ${i + 1}: as much music between quarrels`);
  }
  assert.ok(P90[1].act.includes("cello+bass"), "a third piece in their second phase, the cello and the bass at once");
  assert.ok(!CFG.boss.quartet.levels[903], "no level numbers for the stop");
});

test("a fair player beats the Countess on 80 and the Quartet on 90: they wind up before they strike, hurt a player who stands still, and take longer than at their stops", () => {
  const only = (w) => [w[w.length - 1]];
  for (const [n, kind, stopN] of [[80, "countess", 904], [90, "quartet", 903]]) {
    const fair = playLevel(CFG, n, { only, beat: 0.42 }), still = playLevel(CFG, n, { only, beat: 999, dodge: false, most: 70 });
    assert.equal(fair.bossSeen, kind);
    assert.ok(fair.won, `${n}: a fair player wins (${fair.lost ? "lost" : "still going"} after ${fair.t.toFixed(0)} s)`);
    assert.ok(fair.left >= 0.3, `${n}: with health to spare (${Math.round(fair.left * 100)}%)`);
    assert.ok(fair.pulls >= 3 && fair.bossHits > 0, `${n}: the boss winds up (${fair.pulls}) and played phrases hurt the boss (${fair.bossHits})`);
    assert.ok(still.hurt >= 3, `${n}: standing still and silent, he is hurt (${still.hurt} times)`);
    const atStop = playLevel(CFG, stopN, { only, beat: 0.42 });
    assert.ok(atStop.won && fair.t > atStop.t * 1.2, `${n}: a longer fight than at the stop (${fair.t.toFixed(0)} s against ${atStop.t.toFixed(0)} s)`);
  }
});

/* -------------------------------------------------------------------------------------- the balance -- */
// the fair player of tools/level_balance.mjs, through every wave and the boss
test("balance: a fair player wins each of 76 to 90 and a slower one most, and they are harder than 61 to 75", () => {
  const seeds = 4, of = (a, b, beat) => { const out = []; for (let n = a; n <= b; n++) out.push(levelReport(CFG, n, { seeds, beat })); return out; };
  const sum = (rs) => ({ wins: rs.reduce((s, r) => s + r.wins, 0), left: rs.reduce((s, r) => s + r.left, 0) / rs.length, hurt: rs.reduce((s, r) => s + r.hurt, 0) / rs.length });
  // a key every 0.42 s (as in tests/new_bosses_test.mjs): every level won, on every seed, with health to spare. Since
  // enemies hit 20% harder and a bolt costs 1.2 mana (Lionel, 2026-12-05) still every one, with 83% of his health left
  // on average (86% before), and no less than 75% of it
  const fair = of(76, 90, 0.42);
  for (const R of fair) {
    assert.equal(R.wins, seeds, `level ${R.n} (${R.name}): won ${R.wins} of ${seeds}`);
    assert.ok(R.left >= 0.4, `level ${R.n}: health left ${Math.round(R.left * 100)}%`);
  }
  assert.ok(sum(fair).left >= 0.75, `76 to 90 at 0.42 s a key: ${Math.round(sum(fair).left * 100)}% left on average`);
  // the slow test player, a key every 0.6 s: with less health left and hurt more than on 61 to 75. Since every
  // character has 30% less health (Lionel, 2026-12-04) he no longer wins every one every time, and since the harder
  // hits and the dearer bolts (2026-12-05) he loses more: on these four seeds 50 of 60 (57 before), twice on 88 and
  // 90, once on 76, 78, 81, 83, 86 and 89. He still wins every level at least 2 times of 4, and 50 of the 60. (No level
  // on its own is held to 20% of his health left any more: 77, 83, 87, 88 and 90 leave him 5% to 19%, the band 27%)
  const slow = of(76, 90, 0.6);
  for (const R of slow) assert.ok(R.wins >= seeds - 2, `level ${R.n} (${R.name}) at 0.6 s a key: won ${R.wins} of ${seeds}`);
  assert.ok(slow.reduce((s, R) => s + R.wins, 0) >= 50, `76 to 90 at 0.6 s a key: won ${slow.reduce((s, R) => s + R.wins, 0)} of ${15 * seeds}`);
  const a = sum(of(61, 75, 0.6)), b = sum(slow);
  assert.ok(b.left < a.left, `less health left on 76 to 90 (${Math.round(b.left * 100)}% against ${Math.round(a.left * 100)}%)`);
  assert.ok(b.hurt > a.hurt, `hurt more often (${b.hurt.toFixed(1)} against ${a.hurt.toFixed(1)})`);
  assert.ok(b.left > 0.2, `but not by a cliff (${Math.round(b.left * 100)}%)`);
});

/* ------------------------------------------------------------------------------------- progression -- */
const won = (cfg, run, n) => afterLevel(cfg, run, n, { won: true, xp: { ...run.xp }, allies: [], staff: 0, gold: { total: 10 }, accuracy: 0.9, time: 100 });
test("76 opens after 75, a run kept from before 76 was made finds it open, 90 opens 91, and saves keep them", () => {
  const r = newRun(7);
  r.won = upTo(1, 74); r.reached = 75;
  won(CFG, r, 75);
  assert.equal(r.reached, 76, "winning 75 opens 76");
  for (let n = 76; n <= 89; n++) { won(CFG, r, n); assert.equal(r.reached, n + 1, `winning ${n} opens ${n + 1}`); }
  won(CFG, r, 90);
  assert.equal(r.reached, 91, "winning 90 opens 91 (levels 91 to 105)");
  assert.equal(r.won.length, 90);
  // a run stored when 75 was the last level: 75 won, 75 reached. It comes back with 76 open
  const old = { ...newRun(9), won: upTo(1, 75), reached: 75 };
  assert.equal(revive(JSON.parse(JSON.stringify(old)), CFG).reached, 76);
  // and one part way along stays where it was
  const mid = { ...newRun(9), won: upTo(1, 79), reached: 80 };
  assert.equal(revive(JSON.parse(JSON.stringify(mid)), CFG).reached, 80);
  // stored and read back, here or on the account: 80 won is further than 75 won
  const back = revive(JSON.parse(JSON.stringify(r)), CFG);
  assert.equal(back.reached, 91); assert.deepEqual(back.won, r.won);
  const at75 = { ...old, began: 1, at: 5 }, at80 = { ...old, began: 1, at: 2, won: upTo(1, 80), reached: 81 };
  assert.equal(better(at75, at80), at80);
});

/* ----------------------------------------------------------------------------------------- map 6 -- */
test("map 6 is one road over the whole map, the Prater and Schonbrunn: a stop of its own and a place of its own for every level of 76 to 90, spread evenly", () => {
  assert.ok(MAPS.length >= 6, "map 7 after it (tests/levels_91_105_test.mjs)");
  assert.equal(MAPS[5].name, "The small hours");
  assert.equal(MAPS[5].short, "The Prater and Schönbrunn");
  for (const n of NEW) assert.equal(mapOf(n), 5, `level ${n} is on map 6`);
  assert.equal(mapOf(75), 4, "75 is still map 5's last");
  const stops = stopsOf(5, CFG.levels), mains = stops.filter((st) => st.L);
  assert.equal(stops.length, mains.length, "no level still to come on map 6");
  assert.deepEqual(mains.map((st) => st.n), NEW, "fifteen stops, in the order of the road");
  assert.ok(mains.every((st) => !st.again.length), "no level is a lamp on another's rim");
  // every place is drawn for these levels, fifteen places for fifteen levels, none of another map's; no place comes back
  assert.deepEqual(Object.keys(MAPS[5].at).sort(), NEW.map((n) => PLAN[n][0]).sort());
  assert.equal(new Set(mains.map((st) => st.id)).size, 15, "fifteen places");
  assert.ok(!MAPS[5].back, "no level comes back to a place on map 6");
  for (let p = 0; p < 5; p++) for (const id of Object.keys(MAPS[5].at)) assert.ok(!MAPS[p].at[id], `${id} is map 6's own, not on map ${p + 1}`);
  // one road to and fro: along the top left to right (76 to 80), back along the middle (81 to 85), along the bottom (86
  // to 90)
  const row = (a, b) => mains.filter((st) => st.n >= a && st.n <= b);
  const rising = (sts) => sts.every((st, i) => !i || st.x > sts[i - 1].x), falling = (sts) => sts.every((st, i) => !i || st.x < sts[i - 1].x);
  assert.ok(row(76, 80).every((st) => st.y < 200) && rising(row(76, 80)), "76 to 80 along the top");
  assert.ok(row(81, 85).every((st) => st.y > 250 && st.y < 420) && falling(row(81, 85)), "81 to 85 back along the middle");
  assert.ok(row(86, 90).every((st) => st.y > 470) && rising(row(86, 90)), "86 to 90 along the bottom");
  // spread over the whole map: every fifth of its width holds three stops, none crammed in a corner
  const fifths = [0, 1, 2, 3, 4].map((k) => mains.filter((st) => st.x >= k * 288 && st.x < (k + 1) * 288).length);
  assert.deepEqual(fifths, [3, 3, 3, 3, 3]);
  // every stop wears its place's name and picture, those he comes back to too
  const svg0 = drawMap(5, { r: { reached: 90, won: upTo(1, 89) }, sel: 90, levels: CFG.levels, settings: SETTINGS });
  const label = (n) => svg0.match(new RegExp(`<g class="pl [^"]*" data-n="${n}"[^>]*>(?:(?!<g class="pl ).)*?<text class="nm"[^>]*>([^<]*)</text>`))?.[1];
  const nameOf = (id) => SETTINGS[id].name.replace(/^The /, "").replace(/^./, (c) => c.toUpperCase());
  for (const st of mains) assert.equal(label(st.n), nameOf(st.id), `${st.n}: its place's name`);
  for (const st of mains) assert.equal(svg0.split(`>${nameOf(st.id)}<`).length - 1, 1, `${st.id}: its name once`);
  assert.ok(!svg0.includes("\u2014"), "no em dashes on the map");
  // picking a level picks its stop alone, lit, with the hat over it
  for (const sel of NEW) {
    const others = NEW.filter((n) => n !== sel);
    const svg = drawMap(5, { r: { reached: 90, won: upTo(1, 89) }, sel, levels: CFG.levels, settings: SETTINGS });
    const at = (n) => svg.match(new RegExp(`<g class="pl [^"]*" data-n="${n}"[^>]*transform="translate\\(([-\\d.]+) ([-\\d.]+)\\)"`));
    assert.match(at(sel)[0], /\bsel\b/, `${sel} picked`);
    for (const o of others) assert.doesNotMatch(at(o)[0], /\bsel\b/, `picking ${sel} does not pick ${o}`);
    assert.equal([...svg.matchAll(/stroke="#ffe9b0" stroke-width="6"/g)].length, 1, `one stop drawn large and lit when ${sel} is picked, the one he stands on`);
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
// a player who has won 1 to 89 but 80, brought there as the bot is: a card for each level and the experience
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
  const K = kitFor(CFG, 90);
  await page.evaluate((K) => { const r = __vad.run; r.reached = 90; r.won = Array.from({ length: 89 }, (_, i) => i + 1).filter((n) => n !== 80); r.todo = []; r.mapPage = 5; r.cards = K.cards; r.xp = K.xp; __vad.run = r; }, K);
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

test("E2E: each of 76 to 90 loads and plays its phrases with no errors at 1440x900 and 390x844", { timeout: 1200000 }, async () => {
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

test("E2E: going from place to place through 76 to 90 keeps no more than two places built, the halls' windows too, and what the GPU holds stops growing", { timeout: 600000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const { ctx, page, errors } = await boot(browser, url, { width: 1440, height: 900 });
    const seen = [];
    // the fifteen one after another, then the first five again (the halls, with their weather at the windows, among them)
    for (const n of [...NEW, ...NEW.slice(0, 5)]) {
      await page.evaluate((n) => __vad.play(n, { chest: false }), n);
      await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, n, { timeout: 15000 });
      await page.waitForTimeout(150);
      const m = await page.evaluate(() => ({ built: __vad.G.art.built(), gpu: __vad.G.art.memory() }));
      assert.ok(m.built.length <= 2, `level ${n}: ${m.built.length} places built (${m.built})`);
      assert.ok(m.built.includes(PLAN[n][0]), `level ${n}: its own place among them`);
      seen.push(m.gpu.geometries);
    }
    const early = Math.max(...seen.slice(0, 8)), late = Math.max(...seen.slice(8));
    assert.ok(late <= early * 1.25, `geometries held: ${seen.join(", ")}`);
    // the one before is kept for a quick replay: the mirror room after the court theatre, and back
    for (const n of [88, 89, 88]) { await page.evaluate((n) => __vad.play(n, { chest: false }), n); await page.waitForFunction((n) => __vad.G.game?.level === n, n, { timeout: 15000 }); }
    assert.deepEqual((await page.evaluate(() => __vad.G.art.built())).sort(), ["courttheatre", "mirrorroom"]);
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: the Countess comes in at the end of level 80 and the Quartet at the end of 90, each is beaten, and the level is marked won", { timeout: 900000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      for (const [n, kind, name, atStop] of [[80, "countess", "The Countess of the Maze", 420], [90, "quartet", "The Skeleton Quartet", 440]]) {
        const tag = `${size.width}x${size.height} level ${n}`, { ctx, page, errors } = await boot(browser, url, size);
        // straight to the last wave (this page plays nothing else)
        await page.evaluate((n) => { const L = __vad.CONFIG.levels.find((l) => l.n === n); L.waves = [L.waves[L.waves.length - 1]]; __vad.G.speed = 3; __vad.play(n, { chest: false }); }, n);
        await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, n, { timeout: 15000 });
        await page.evaluate(drive);
        await page.waitForFunction((kind) => { const b = __vad.G.game?.enemies.find((e) => e.kind === kind); return b && b.boss?.state === "fight"; }, kind, { timeout: 30000 });
        const boss = await page.evaluate((kind) => { const b = __vad.G.game.enemies.find((e) => e.kind === kind); return { hp: b.maxHp, name: b.K.name }; }, kind);
        assert.ok(boss.hp > atStop, `${tag}: the level's boss, not the stop's (${boss.hp})`);
        assert.equal(boss.name, name);
        await page.waitForFunction(() => /won|lost/.test(window.__drive.phase || ""), null, { timeout: 400000 });
        const S = await done(page);
        assert.equal(S.phase, "won", `${tag}: beaten`);
        assert.ok(S.kinds.includes(kind), `${tag}: the boss was there`);
        await page.waitForFunction((n) => __vad.run.won.includes(n), n, { timeout: 15000 });
        assert.deepEqual(errors, [], `${tag}: no errors`);
        await page.evaluate(() => { __vad.G.speed = 1; });
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
