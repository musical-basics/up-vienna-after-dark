// Levels 106 to 120, down the Danube (Lionel: "Let's now build levels 106 to 120 and this time it should be based off
// of the 500-level plan that we've created. I think a new zone is needed because I think we're done with the Vienna
// zone."). The 500-level plan's places, hands, bosses and recruits; the music the hardest of the phrase library, cut as
// 91 to 105 cut it, one hand at a time, no two levels the same set and no piece leading three in a row. Every one of
// them is a place of its own: fifteen new places, none of them a place of 1 to 105 or of another of the fifteen, each
// with its lamps, its ledges, its picture on the map and its lamplit toy street, under 25 MB of geometry, and the
// existing track nearest in mood (no new music); the halls of 115 and 118 keep their rain and snow outside. A soldier
// is recruited every fifth level as the game does it (110, 115, 120); 110 is the Toll Knight and 120 the Lake Serpent,
// bosses of their own, the Knight stronger than the Silent Conductor of 100 and the Serpent stronger still; a fair
// player wins every level, losing some health to both bosses; 106 opens after 105 and all fifteen are on map 8, one
// road down the river. In the browser each of them loads and plays its phrases without an error on a computer and on a
// phone, both bosses come in at the end of their levels and are beaten, and going from place to place keeps no more than
// two places built. (Every level's name fitting the phone's title bar is tests/levels_51_60_test.mjs; every map's stops
// whole and readable on a phone and a computer is tests/street_maps_test.mjs.)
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
import { MAPS, mapOf, stopsOf, drawMap } from "../web/js/street-maps.js";
import { settingsOf } from "../web/js/levels.js";
import { PLACE } from "../web/js/icons.js";
import { PLACES, GROUND } from "../web/js/art/toys-places.js";
import { chunk } from "../web/js/art/toys-world.js";
import { resolvePlace, KIND } from "../web/js/art/kit.js";
import { keptOutside } from "../web/js/art/toys-weather.js";
import { BOSSES } from "../web/js/bosses/index.js";
import { WORDS } from "../web/js/bosses/words.js";
import { PLANS7, CAST7, SCALE7 } from "../web/js/art/toys-bosses-danube.js";
import { loadVienna, playLevel, levelReport, kitFor } from "../tools/level_balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
const data = read("data/levels.json"), partials = read("attack/partials.json"), rawSettings = read("data/settings.json");
const CFG = loadVienna();
const SETTINGS = settingsOf(rawSettings);
const LADDER = new Map(partials.partials.map((p) => [p.id, p.level]));
const levelOf = (n) => CFG.levels.find((l) => l.n === n) || CFG.stops.find((l) => l.n === n);
const rawOf = (n) => data.levels.find((l) => l.n === n);
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };
const upTo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const NEW = upTo(106, 120);
const bytes = (g) => (g ? Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0) : 0);

// the 500-level plan's place, hand and boss for each, and the phrases (partials) each level is made of; the first leads
const PLAN = {
  106: ["minstrel", "r", null, ["tune-op10-1", "tune-bumblebee", "tune-turca-run", "tune-op25-6", "octave-tremolo"]],
  107: ["weissenkirchen", "r", null, ["tune-moonlight-3", "tune-op10-8", "tune-canon-variation", "tune-turca-thirds", "tune-op25-4"]],
  108: ["buckets", "l", null, ["tune-wtc-c-minor", "tune-revolutionary", "tune-turca-thirds", "tune-op10-1", "tune-k310"]],
  109: ["cableferry", "r", null, ["tune-op25-6", "chromatic-octaves", "tune-op10-8", "tune-bumblebee", "tune-invention-13"]],
  110: ["aggstein", "r", "tollknight", ["tune-op25-4", "tune-op10-1", "tune-op25-6", "tune-turca-run", "tune-moonlight-3"]],
  111: ["melk", "r", null, ["tune-turca-thirds", "tune-op10-8", "tune-badinerie", "tune-moonlight-3", "scale-C-octaves-both"]],
  112: ["melkterrace", "r", null, ["tune-canon-variation", "tune-op25-6", "octave-tremolo", "tune-op10-1", "tune-wtc-c-minor"]],
  113: ["prow", "r", null, ["tune-bumblebee", "tune-op25-4", "tune-turca-run", "tune-invention-13", "tune-op10-8"]],
  114: ["narrows", "l", null, ["tune-revolutionary", "tune-moonlight-3", "tune-hungarian-5", "tune-turca-run", "tune-op25-4"]],
  115: ["greintheatre", "r", null, ["tune-op10-8", "octave-tremolo", "tune-turca-thirds", "tune-canon-variation", "tune-op25-6"]],
  116: ["linz", "r", null, ["tune-op25-6", "tune-moonlight-3", "chromatic-octaves", "tune-op10-1", "tune-bumblebee"]],
  117: ["grotto", "r", null, ["tune-turca-run", "tune-badinerie", "tune-op25-4", "tune-canon-variation", "octave-tremolo"]],
  118: ["florian", "r", null, ["tune-wtc-c-minor", "tune-invention-13", "tune-op10-1", "tune-turca-thirds", "tune-op10-8"]],
  119: ["gmunden", "r", null, ["tune-op10-1", "tune-bumblebee", "scale-C-octaves-both", "tune-op25-6", "tune-moonlight-3"]],
  120: ["lakecastle", "l", "serpent", ["tune-revolutionary", "tune-turca-thirds", "tune-op10-1", "tune-invention-1", "tune-op25-4"]],
};
const NAMES = {
  106: "The Minstrel's Ruin", 107: "Weissenkirchen Terraces", 108: "Thousand Buckets", 109: "The Cable Ferry", 110: "Aggstein Castle",
  111: "Melk Abbey", 112: "Melk's River Terrace", 113: "The White Prow Castle", 114: "Whirlpool Narrows", 115: "Grein's Tiny Theatre",
  116: "Linz Main Square", 117: "The Dragon Grotto Train", 118: "St. Florian's Organ", 119: "The Green Pottery Town", 120: "The Lake Castle",
};
const bossOf = (L) => L.waves[L.waves.length - 1].foes.find((f) => CFG.enemies[f.kind].boss)?.kind || null;
const foesOf = (L) => L.waves.reduce((s, w) => s + w.foes.length, 0);
const fromOf = (raw) => Object.values(raw.phrases).map((p) => (typeof p === "string" ? p : p.from));

/* ------------------------------------------------------------------------------------------ as made -- */
test("levels 106 to 120 are the 500-level plan's: place, hand, boss; their phrases from the top of the library, each sound in its hand, with an existing track", () => {
  assert.equal(CFG.levels.length, 120);
  assert.deepEqual(CFG.levels.map((l) => l.n), upTo(1, 120));
  const names = new Set(CFG.levels.filter((l) => l.n < 106).map((l) => l.name));
  const tracks = new Set(CFG.levels.filter((l) => l.n < 106).map((l) => l.music));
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
    assert.ok(rawSettings.settings[place].borrowed, `${n}: its track is borrowed until it has its own`);
    for (const s of [L.name, raw.idea || "", ...L.waves.map((w) => w.name), ...raw.names]) assert.ok(!s.includes("\u2014"), `${n}: no em dashes`);
    // every phrase cut from the plan's pieces, every piece played, the first named first; all from the top of the
    // library's ladder (the hardest 22 of it), nothing written new
    assert.deepEqual([...new Set(fromOf(raw))].sort(), [...uses].sort(), `${n}: the plan's phrases`);
    assert.equal(raw.names.length, uses.length, `${n}: a name for each piece`);
    for (const id of uses) assert.ok(LADDER.get(id) >= 129, `${n}: ${id} is from the top of the ladder (${LADDER.get(id)})`);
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
  // no two levels of 91 to 120 play the same set of pieces, and no piece leads three levels in a row
  const sets = upTo(91, 120).map((n) => [...new Set(fromOf(rawOf(n)))].sort().join());
  assert.equal(new Set(sets).size, sets.length, "thirty sets, no two the same");
  const leads = upTo(101, 120).map((n) => rawOf(n).names[0]);
  for (let i = 2; i < leads.length; i++) assert.ok(!(leads[i] === leads[i - 1] && leads[i] === leads[i - 2]), `${leads[i]} leads three in a row (to ${101 + i})`);
  // grown gently from 91 to 105: as many creatures a level or more, coming a little faster, as hard a ladder
  const avg = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b && !l.boss); return ls.reduce((s, l) => s + foesOf(l), 0) / ls.length; };
  assert.ok(avg(106, 120) >= avg(91, 105), `as many creatures a level (${avg(106, 120).toFixed(1)} against ${avg(91, 105).toFixed(1)})`);
  const pace = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b); return ls.reduce((s, l) => s + (rawOf(l.n).pace || 1), 0) / ls.length; };
  assert.ok(pace(106, 120) > pace(91, 105), `and they come faster (${pace(106, 120).toFixed(2)} against ${pace(91, 105).toFixed(2)})`);
  // the hand changes half way through on 108 and 114, the plan's left-hand levels; never on the boss level, 120, which
  // is the left hand's all the way, as 40 and 70 were
  assert.deepEqual(CFG.levels.filter((l) => l.handSwitchAt > 0 && l.n > 105).map((l) => l.n), [108, 114]);
  for (const n of [108, 114]) {
    const L = levelOf(n);
    assert.equal(L.handSwitchAt, 0.5, `${n}: half way`);
    assert.equal(L.hand, "l"); assert.equal(L.switchHand, "r", `${n}: to the right hand`);
    assert.ok(Object.keys(L.switchSet).length >= 6, `${n}: phrases for the other hand`);
  }
  assert.equal(levelOf(120).hand, "l"); assert.ok(!levelOf(120).handSwitchAt, "120: the left hand throughout");
  // a gold bar for every level, and the boss levels' evenings the longest of the map
  assert.equal(CFG.gold.par.length, 120);
  assert.ok(CFG.gold.par[109] > Math.max(...CFG.gold.par.slice(105, 109)), "110's evening is longer than 106 to 109");
  assert.ok(CFG.gold.par[119] > Math.max(...CFG.gold.par.slice(105, 119)), "120's evening is the longest of the map");
  for (const n of NEW) assert.equal(core.deepOf(CFG, levelOf(n)), 1.2, `${n}: as deep as 51 to 105`);
});

/* ------------------------------------------------------------------------------- a place of its own -- */
test("every level from 106 to 120 is a place of its own: no place of 1 to 105, of a boss stop or of another of the fifteen, each under 25 MB", () => {
  const before = new Set([...CFG.levels.filter((l) => l.n < 106), ...CFG.stops].map((l) => l.setting));
  const mine = NEW.map((n) => levelOf(n).setting);
  assert.equal(new Set(mine).size, 15, "fifteen places, one to a level");
  for (const n of NEW) assert.ok(!before.has(levelOf(n).setting), `${n}: ${levelOf(n).setting} is no place of 1 to 105 or of a boss stop`);
  const all = CFG.levels.map((l) => l.setting);
  for (const n of NEW) assert.equal(all.filter((s) => s === levelOf(n).setting).length, 1, `${n}: its place is its alone`);
  const { lamps, ledges } = CFG, sizes = [];
  for (const n of NEW) {
    const id = levelOf(n).setting;
    assert.ok(lamps[id]?.length >= 3, `${id}: lamps`);
    assert.ok(ledges.places[id]?.length >= 4 && ledges.places[id].some((l) => l.h === 2), `${id}: ledges, the second height too`);
    for (const x of lamps[id]) assert.ok(!ledges.places[id].some((l) => l.h === 1 && x > l.x0 - 40 && x < l.x1 + 40), `${id}: the lamp at ${x} stands clear of the ledges`);
    assert.ok(rawSettings.settings[id], `${id}: in settings.json`);
    assert.ok(PLACE[id] && PLACE[id].length > 200 && !PLACE[id].includes("\u2014"), `${id}: a picture for its stop on the map`);
    assert.ok(PLACES[id] && typeof PLACES[id].build === "function" && typeof PLACES[id].ledge_ === "function" && GROUND[id], `${id}: its lamplit toy street and ground`);
    assert.equal(resolvePlace(id), id, `${id}: built as itself, not the street it would fall back to`);
    for (const k of ["fog", "ground", "halo"]) assert.ok(PLACES[id][k], `${id}: ${k}`);
    // what the town is made of for it (chunk, as the game builds it): under 25 MB
    const c = chunk(id), mb = (bytes(c.solid) + bytes(c.plain) + bytes(c.glow)) / 1048576;
    assert.ok(mb > 1 && mb < 25, `${id}: ${mb.toFixed(1)} MB of geometry`);
    sizes.push(mb);
  }
  assert.equal(new Set(mine.map((id) => JSON.stringify([PLACES[id].sky, PLACES[id].fog, PLACES[id].ground]))).size, 15, "fifteen looks, not one");
  assert.equal(new Set(sizes.map((s) => s.toFixed(3))).size, 15, "fifteen streets, each built its own way");
  for (const f of ["danube.js", "art/toys-danube-kit.js", "art/toys-danube2.js", "art/toys-danube3.js", "art/toys-danube4.js", "art/toys-bosses-danube.js", "bosses/tollknight.js", "bosses/serpent.js"]) assert.ok(!fs.readFileSync(path.join(WEB, "js", f), "utf8").includes("\u2014"), `${f}: no em dashes`);
});

test("the halls of 115 and 118 keep their rain and snow outside, falling past their windows; the open places let it fall", () => {
  const halls = NEW.filter((n) => PLACES[PLAN[n][0]].inside);
  assert.deepEqual(halls, [115, 118], "the rooms: Grein's theatre, St. Florian's church");
  assert.deepEqual(halls.map((n) => levelOf(n).weather), ["rain", "snow"]);
  for (const n of halls) {
    const id = PLAN[n][0];
    assert.ok(PLACES[id].dry && keptOutside(id, true), `${n}: ${id} keeps its ${levelOf(n).weather} outside`);
    assert.equal(typeof PLACES[id].live, "function", `${n}: its ${levelOf(n).weather} is drawn beyond its windows`);
  }
  for (const n of NEW.filter((n) => !halls.includes(n))) assert.equal(keptOutside(PLAN[n][0], !!PLACES[PLAN[n][0]].inside), false, `${n}: open to the sky`);
});

test("a soldier recruited every fifth level as the game does it (110, 115, 120), each with phrases short enough", () => {
  assert.deepEqual(CFG.levels.filter((l) => l.recruit && l.n > 105).map((l) => l.n), [110, 115, 120]);
  for (const [n, of] of [[110, 109], [115, 115], [120, 119]]) {
    const L = levelOf(n), F = levelOf(L.recruit.phrasesOf);
    assert.equal(L.recruit.phrasesOf, of, `${n}: the phrases of ${n === of ? "the level itself" : "the level before the boss"}`);
    assert.ok(L.recruit.who.every((k) => CFG.allies.kinds[k]), `${n}: soldiers there are (${L.recruit.who})`);
    const r = createConversion({ cfg: CFG, phrases: F.set, hand: F.hand, seed: 3, kinds: L.recruit.who });
    assert.ok(r.ids.length >= 2, `${n}: at least two phrases of four notes or fewer for the round (${r.ids})`);
  }
});

/* ------------------------------------------------------------------------- the Toll Knight, the Serpent -- */
// a boss wave alone, from the start
function bossGame(n) {
  const L = levelOf(n), cfg = { ...CFG, levels: [{ ...L, waves: [L.waves[L.waves.length - 1]] }], stops: [] }, K = kitFor(CFG, n);
  return core.createGame({ cfg, level: n, seed: 3, cards: K.cards, xp: K.xp });
}
test("110 is the Toll Knight and 120 the Lake Serpent: bosses of their own, each with its rules, numbers, words and toy; the Knight stronger than the Conductor of 100, the Serpent stronger still", () => {
  for (const [n, kind, name] of [[110, "tollknight", "The Toll Knight"], [120, "serpent", "The Lake Serpent"]]) {
    const L = levelOf(n), last = L.waves[L.waves.length - 1];
    assert.ok(L.boss, `${n}: a boss level`);
    assert.equal(last.foes.length, 1); assert.equal(last.foes[0].kind, kind); assert.equal(last.name, name);
    assert.equal(rawOf(n).boss, name); assert.equal(CFG.enemies[kind].name, name);
    for (const id of last.foes[0].notes) assert.ok(L.set[id], `${n}: the boss carries ${id}, the level's own`);
    const B = BOSSES[kind], K = CFG.enemies[kind], W = WORDS[kind];
    assert.ok(B && typeof B.fight === "function" && typeof B.enter === "function" && typeof B.rage === "function", `${kind}: rules`);
    assert.ok(K.boss && CFG.boss[kind].phases.length === 2, `${kind}: two phases`);
    assert.ok(W && W.enter && W.tip && W.end && W.rage.length, `${kind}: its words`);
    for (const s of [K.name, W.enter, W.tip, W.end, ...W.rage]) assert.ok(!s.includes("\u2014"), `${kind}: no em dashes`);
    assert.ok(W.tip.replace(/<[^>]+>/g, "").length <= 92, `${kind}: a tip short enough for its banner`);
    assert.ok(PLANS7[kind] && CAST7[kind] && SCALE7[kind] && KIND[kind] && KIND[kind].grand, `${kind}: drawn`);
    assert.ok(!CFG.stops.some((S) => bossOf(S) === kind), `${kind}: no boss stop of its own`);
  }
  // stronger: more to wear down and harder blows than the Conductor of 100, the Serpent more again
  const hit = (P) => Math.max(...P.flatMap((F) => Object.values(F).filter((v) => v && typeof v === "object").flatMap((v) => [v.hit, ...Object.values(v).filter((u) => u && typeof u === "object").map((u) => u.hit)]).filter(Number.isFinite)));
  const C = CFG.boss.conductor.levels[100], T = CFG.boss.tollknight, S = CFG.boss.serpent;
  assert.ok(CFG.enemies.tollknight.hp > C.hp, `the Knight (${CFG.enemies.tollknight.hp}) outlasts the Conductor (${C.hp})`);
  assert.ok(CFG.enemies.serpent.hp > CFG.enemies.tollknight.hp, "and the Serpent the Knight");
  assert.ok(hit(T.phases) > hit(C.phases) && hit(S.phases) > hit(T.phases), `harder blows (${hit(C.phases)}, ${hit(T.phases)}, ${hit(S.phases)})`);
  const g110 = bossGame(110), g100 = bossGame(100);
  for (let i = 0; i < 400 && !g110.enemies.some((e) => e.kind === "tollknight"); i++) core.step(g110, 0.05);
  for (let i = 0; i < 400 && !g100.enemies.some((e) => e.kind === "conductor"); i++) core.step(g100, 0.05);
  assert.ok(g110.enemies.find((e) => e.kind === "tollknight").maxHp > g100.enemies.find((e) => e.kind === "conductor").maxHp, "on the street as well");
});

// steps a boss wave with a player who plays every coin and fish as soon as it flies (pay), or nothing at all, kept alive
function watch(n, kind, { pay, secs = 60 }) {
  const g = bossGame(n), seen = [];
  let open = 0;
  for (let t = 0; t < secs && !/won|lost/.test(g.phase); t += 0.05) {
    g.wizard.hp = g.wizard.maxHp;
    if (pay) for (const s of g.spells) if (s.note != null && s.met == null && s.went > 60) { core.keyDown(g, s.note); core.keyUp(g, s.note); break; }
    core.step(g, 0.05);
    const b = g.enemies.find((e) => e.kind === kind && e.hp > 0);
    if (b?.boss?.take > 1) open++;
    for (const ev of core.drain(g)) if (/^boss-/.test(ev.type)) seen.push(ev);
  }
  return { seen, open };
}
test("the Toll Knight: three coins for his toll, paid and he counts it, open; short and his lance comes along your line; his bar comes on, raised in one place", () => {
  const paid = watch(110, "tollknight", { pay: true });
  const tolls = paid.seen.filter((e) => e.type === "boss-paid");
  assert.ok(tolls.length >= 1 && tolls.every((e) => e.of === 3 || e.of === 4), `he asks for three coins, four when doubled (${tolls.map((e) => e.of)})`);
  assert.ok(tolls.some((e) => e.paid === e.of) && paid.open > 0, "paid in full, he counts it and is open");
  const short = watch(110, "tollknight", { pay: false });
  const i = short.seen.findIndex((e) => e.type === "boss-paid" && e.paid < e.of);
  assert.ok(i >= 0, "nothing paid, the toll is short");
  assert.equal(short.seen.slice(i + 1).find((e) => e.type === "boss-pull")?.what, "lance", "and his lance comes next");
  assert.ok(short.seen.some((e) => e.type === "boss-pull" && e.what === "bar"), "his toll bar comes down");
  assert.ok(short.seen.some((e) => e.type === "boss-charge"), "he rides");
});
test("the Lake Serpent: its coils come up on marked rings, its wheels send a wake along your line, painted fish carry notes, and it is open while it blows off steam", () => {
  const { seen, open } = watch(120, "serpent", { pay: true, secs: 50 });
  const what = new Set(seen.filter((e) => e.type === "boss-pull").map((e) => e.what));
  for (const w of ["rise", "wake", "fish"]) assert.ok(what.has(w), `it does ${w}`);
  assert.ok(seen.some((e) => e.type === "boss-rise") && seen.some((e) => e.type === "boss-wake"), "coils and wakes");
  assert.ok(seen.some((e) => e.type === "boss-steam") && open > 0, "steam, and open");
});

test("a fair player beats both bosses, losing some health to each; a player who stands still is hurt; the Knight takes longer than the Conductor of 100", () => {
  const only = (w) => [w[w.length - 1]], seeds = [3, 10, 17, 24];
  const fight = (n) => seeds.map((seed) => playLevel(CFG, n, { only, beat: 0.42, seed }));
  const mid = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const c100 = fight(100), k110 = fight(110), s120 = fight(120);
  for (const [n, rs, kind] of [[110, k110, "tollknight"], [120, s120, "serpent"]]) {
    for (const r of rs) {
      assert.equal(r.bossSeen, kind);
      assert.ok(r.won, `${n} seed ${r.seed}: a fair player wins (${r.lost ? "lost" : "still going"} after ${r.t.toFixed(0)} s)`);
      assert.ok(r.left >= 0.5, `${n} seed ${r.seed}: with health to spare (${Math.round(r.left * 100)}%)`);
      assert.ok(r.pulls >= 3 && r.bossHits > 0, `${n}: he warns before he strikes (${r.pulls}) and played phrases hurt him (${r.bossHits})`);
    }
    assert.ok(rs.every((r) => r.hurt >= 1 && r.left < 1), `${n}: the fair player loses some health every time (${rs.map((r) => Math.round(r.left * 100))}%)`);
    const still = playLevel(CFG, n, { only, beat: 999, dodge: false, most: 70 });
    assert.ok(still.hurt >= 3, `${n}: standing still and silent, he is hurt (${still.hurt} times)`);
  }
  assert.ok(mid(k110.map((r) => r.t)) > mid(c100.map((r) => r.t)), `the Knight lasts longer than the Conductor (${mid(k110.map((r) => r.t)).toFixed(0)} s against ${mid(c100.map((r) => r.t)).toFixed(0)} s)`);
  const left = (rs) => rs.reduce((s, r) => s + r.left, 0) / rs.length;
  assert.ok(left(s120) < left(k110) && left(k110) < left(c100), `each costs more than the last (${[c100, k110, s120].map((rs) => Math.round(left(rs) * 100)).join("%, ")}%)`);
});

/* -------------------------------------------------------------------------------------- the balance -- */
// the fair player of tools/level_balance.mjs, through every wave and the boss. Measured 2026-12-05 on these four seeds:
// at 0.42 s a key every level won every time, 87% of his health left on average, the Cable Ferry (109) the hardest at
// 65%; at 0.6 s a key (the slow player) 53 of the 60 won, every level at least twice, 44% left on average (101 to 105
// at 0.6 s: 16 of 20, 39%)
test("balance: a fair player wins each of 106 to 120 with health to spare, and a slower one most", () => {
  const seeds = 4, of = (a, b, beat) => { const out = []; for (let n = a; n <= b; n++) out.push(levelReport(CFG, n, { seeds, beat })); return out; };
  const sum = (rs) => ({ wins: rs.reduce((s, r) => s + r.wins, 0), left: rs.reduce((s, r) => s + r.left, 0) / rs.length });
  const fair = of(106, 120, 0.42);
  for (const R of fair) {
    assert.equal(R.wins, seeds, `level ${R.n} (${R.name}): won ${R.wins} of ${seeds}`);
    assert.ok(R.left >= 0.5, `level ${R.n}: health left ${Math.round(R.left * 100)}%`);
  }
  assert.ok(sum(fair).left >= 0.75, `106 to 120 at 0.42 s a key: ${Math.round(sum(fair).left * 100)}% left on average`);
  const slow = of(106, 120, 0.6);
  for (const R of slow) assert.ok(R.wins >= seeds - 2, `level ${R.n} (${R.name}) at 0.6 s a key: won ${R.wins} of ${seeds}`);
  assert.ok(sum(slow).wins >= 48, `106 to 120 at 0.6 s a key: won ${sum(slow).wins} of ${15 * seeds}`);
  assert.ok(sum(slow).left > 0.3, `not a cliff (${Math.round(sum(slow).left * 100)}%)`);
});

/* ------------------------------------------------------------------------------------- progression -- */
const won = (cfg, run, n) => afterLevel(cfg, run, n, { won: true, xp: { ...run.xp }, allies: [], staff: 0, gold: { total: 10 }, accuracy: 0.9, time: 100 });
test("106 opens after 105, a run kept from before 106 was made finds it open, 120 is the last, and saves keep them", () => {
  const r = newRun(7);
  r.won = upTo(1, 104); r.reached = 105;
  won(CFG, r, 105);
  assert.equal(r.reached, 106, "winning 105 opens 106");
  for (let n = 106; n <= 119; n++) { won(CFG, r, n); assert.equal(r.reached, n + 1, `winning ${n} opens ${n + 1}`); }
  won(CFG, r, 120);
  assert.equal(r.reached, 120, "nothing after 120");
  assert.equal(r.won.length, 120);
  // a run stored when 105 was the last level: 105 won, 105 reached. It comes back with 106 open
  const old = { ...newRun(9), won: upTo(1, 105), reached: 105 };
  assert.equal(revive(JSON.parse(JSON.stringify(old)), CFG).reached, 106);
  const back = revive(JSON.parse(JSON.stringify(r)), CFG);
  assert.equal(back.reached, 120); assert.deepEqual(back.won, r.won);
});

/* ----------------------------------------------------------------------------------------- map 8 -- */
test("map 8 is one road down the river: a stop of its own for every level of 106 to 120, each its own place", () => {
  assert.equal(MAPS.length, 8);
  assert.equal(MAPS[7].name, "Down the Danube");
  assert.equal(MAPS[7].short, "Melk, Linz and the lakes");
  for (const n of NEW) assert.equal(mapOf(n), 7, `level ${n} is on map 8`);
  assert.equal(mapOf(105), 6, "105 is still map 7's last");
  const stops = stopsOf(7, CFG.levels), mains = stops.filter((st) => st.L);
  assert.equal(stops.length, 15, "no level still to come on map 8");
  assert.deepEqual(mains.map((st) => st.n), NEW, "fifteen stops, in the order of the road");
  assert.ok(mains.every((st) => !st.again.length), "no level is a lamp on another's rim");
  assert.deepEqual(Object.keys(MAPS[7].at).sort(), NEW.map((n) => levelOf(n).setting).sort(), "every stop a place of its own");
  assert.ok(!MAPS[7].back, "and none comes back");
  for (let p = 0; p < 7; p++) for (const id of Object.keys(MAPS[7].at)) assert.ok(!MAPS[p].at[id], `${id} is map 8's own, not on map ${p + 1}`);
  // along the top left to right (106 to 110), over the river and back along the middle (111 to 115), along the bottom
  // left to right (116 to 120)
  const row = (a, b) => mains.filter((st) => st.n >= a && st.n <= b);
  const rising = (sts) => sts.every((st, i) => !i || st.x > sts[i - 1].x), falling = (sts) => sts.every((st, i) => !i || st.x < sts[i - 1].x);
  assert.ok(row(106, 110).every((st) => st.y < 200) && rising(row(106, 110)), "106 to 110 along the top");
  assert.ok(row(111, 115).every((st) => st.y > 280 && st.y < 420) && falling(row(111, 115)), "111 to 115 along the middle");
  assert.ok(row(116, 120).every((st) => st.y > 470) && rising(row(116, 120)), "116 to 120 along the bottom");
  for (let i = 0; i < mains.length; i++) for (let j = i + 1; j < mains.length; j++) assert.ok(Math.hypot(mains[i].x - mains[j].x, mains[i].y - mains[j].y) > 140, `${mains[i].n} and ${mains[j].n} apart`);
  // every stop wears its place's name and picture
  const svg0 = drawMap(7, { r: { reached: 120, won: upTo(1, 119) }, sel: 120, levels: CFG.levels, settings: SETTINGS });
  const label = (n) => svg0.match(new RegExp(`<g class="pl [^"]*" data-n="${n}"[^>]*>(?:(?!<g class="pl ).)*?<text class="nm"[^>]*>([^<]*)</text>`))?.[1];
  const nameOf = (id) => SETTINGS[id].name.replace(/^The /, "").replace(/^./, (c) => c.toUpperCase());
  for (const st of mains) assert.equal(label(st.n).replace(/&#39;|&apos;/g, "'"), nameOf(st.id), `${st.n}: its place's name`);
  for (const st of mains) assert.ok(svg0.includes(PLACE[st.id]), `${st.n}: its place's picture`);
  assert.ok(!svg0.includes("\u2014"), "no em dashes on the map");
  // picking a level picks that stop alone, with the hat over it
  for (const sel of [106, 110, 111, 115, 116, 120]) {
    const svg = drawMap(7, { r: { reached: 120, won: upTo(1, 119) }, sel, levels: CFG.levels, settings: SETTINGS });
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
// a player who has won 1 to 119 but the two bosses' levels, brought there as the bot is: a card for each level and the
// experience; or, with `map`, one who has just won 105 and nothing after it
async function boot(browser, url, size, { map = false } = {}) {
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
  const K = kitFor(CFG, 120);
  await page.evaluate(([K, map]) => {
    const r = __vad.run;
    if (map) { r.reached = 106; r.won = Array.from({ length: 105 }, (_, i) => i + 1); r.todo = []; r.mapPage = 6; }
    else { r.reached = 120; r.won = Array.from({ length: 119 }, (_, i) => i + 1).filter((n) => n !== 110); r.todo = []; r.mapPage = 7; r.cards = K.cards; r.xp = K.xp; }
    __vad.run = r;
  }, [K, map]);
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

test("E2E: a save with 105 won opens map 8 with 106 open, picked and readable, at 1440x900 and 390x844", { timeout: 300000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size, { map: true });
      await page.evaluate(() => __vad.UI.openMap(106));
      await page.waitForSelector('#map.show .mp-scroll[data-page="7"] .pl', { timeout: 10000 });
      await page.waitForTimeout(3500);                                   // the page turns from map 7
      const M = await page.evaluate(() => {
        const sheet = document.querySelector("#map-sheet"), sel = sheet.querySelector('.mp-scroll .pl.sel'), nm = sel?.querySelector("text.nm");
        const open = [...sheet.querySelectorAll(".mp-scroll .pl.open")].map((g) => +g.dataset.n);
        const vis = (el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; };
        return { open, sel: sel ? +sel.dataset.n : null, name: nm?.textContent, box: sel ? vis(sel.querySelector("circle:nth-of-type(2)")) : null, label: nm ? vis(nm) : null, view: { w: innerWidth, h: innerHeight },
          tabs: [...sheet.querySelectorAll(".mp-tab")].map((b) => ({ text: b.textContent, on: b.classList.contains("on"), locked: b.classList.contains("locked") })), bar: vis(document.querySelector("#map .mapbar")), title: document.querySelector("#map .mp-what")?.textContent || "" };
      });
      assert.deepEqual(M.open, [106], `${tag}: 106 open, nothing after it`);
      assert.equal(M.sel, 106, `${tag}: 106 picked`);
      assert.equal(M.name, "Minstrel's Ruin", `${tag}: its name`);
      assert.equal(M.tabs.length, 8, `${tag}: eight tabs`);
      assert.deepEqual(M.tabs.map((t) => t.on), [false, false, false, false, false, false, false, true], `${tag}: on map 8`);
      assert.equal(M.tabs[7].text, "106 to 120");
      assert.ok(M.tabs.every((t) => !t.locked), `${tag}: every map reached`);
      // the stop and its name whole on the screen, above the bar
      for (const b of [M.box, M.label]) assert.ok(b.x >= 0 && b.x + b.w <= M.view.w && b.y >= 0 && b.y + b.h <= M.bar.y + 1, `${tag}: the stop and its name are on the screen (${JSON.stringify(b)})`);
      assert.ok(M.label.h >= 10, `${tag}: a name big enough to read (${M.label.h}px)`);
      assert.match(M.title, /Minstrel's Ruin/i, `${tag}: the bar names it`);
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: each of 106 to 120 loads in its own place and plays its phrases with no errors at 1440x900 and 390x844", { timeout: 1500000 }, async () => {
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
    await page.evaluate(() => __vad.play(119, { chest: false }));
    await page.waitForFunction(() => __vad.G.game?.level === 119, null, { timeout: 15000 });
    await page.evaluate(() => __vad.play(120, { chest: false }));
    await page.waitForFunction(() => __vad.G.game?.level === 120, null, { timeout: 15000 });
    assert.deepEqual((await page.evaluate(() => __vad.G.art.built())).sort(), ["gmunden", "lakecastle"]);
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: the Toll Knight comes in at the end of 110 and the Lake Serpent at the end of 120, each is beaten, and the level is marked won", { timeout: 1200000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      for (const [n, kind, name, place] of [[110, "tollknight", "The Toll Knight", "aggstein"], [120, "serpent", "The Lake Serpent", "lakecastle"]]) {
        const tag = `${size.width}x${size.height} level ${n}`, { ctx, page, errors } = await boot(browser, url, size);
        await page.evaluate((n) => { const L = __vad.CONFIG.levels.find((l) => l.n === n); L.waves = [L.waves[L.waves.length - 1]]; __vad.G.speed = 3; __vad.play(n, { chest: false }); }, n);
        await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, n, { timeout: 15000 });
        await page.evaluate(drive);
        await page.waitForFunction((kind) => { const b = __vad.G.game?.enemies.find((e) => e.kind === kind); return b && b.boss?.state === "fight"; }, kind, { timeout: 30000 });
        const boss = await page.evaluate((kind) => { const b = __vad.G.game.enemies.find((e) => e.kind === kind); return { hp: b.maxHp, name: b.K.name, place: __vad.G.place }; }, kind);
        assert.equal(boss.name, name, tag);
        assert.equal(boss.place, place, `${tag}: in its place`);
        await page.waitForFunction(() => /won|lost/.test(window.__drive.phase || ""), null, { timeout: 500000 });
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
