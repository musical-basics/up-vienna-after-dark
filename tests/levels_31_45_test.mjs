// Levels 31 to 45 re-placed (the approved 500-level plan, docs/vienna-after-dark/plan500.json in the monorepo; Lionel:
// "every level should be a new part of the map"): each is a place of its own on the Ring (toys-places10.js,
// toys-places11.js), no other level's and no boss stop's, standing on the ledges and by the lamps of the place it was
// played in before (config.js STANDS_ON), as narrow, with the same background track, so it plays exactly as it did:
// everything a level is but its names (phrases, hand, waves, creatures, boss, recruit, weather, pace) is pinned below as
// it was at 0eeff7c. The rooms among them (the Burgtheater, the Dinosaur Hall, the Butterfly House, the Doll Hospital)
// keep their weather outside, and so now do the rooms of 25, 91 and 96. Map 3 keeps its name and its road and is
// redrawn as the Ring. In the browser each of them loads and plays on a computer and on a phone, the Wind-up Governess
// comes in at the end of 40 and is beaten, walking through them keeps no more than two places built, and a save with 30
// won opens map 3 with 31 open. (Every level's name fitting the phone's title bar: tests/levels_51_60_test.mjs.)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import * as T from "../web/vendor/three/three.module.js";
import { newRun, revive, afterLevel } from "../web/js/campaign.js";
import { better } from "../web/js/saves.js";
import { MAPS, mapOf, stopsOf, drawMap } from "../web/js/street-maps.js";
import { settingsOf } from "../web/js/levels.js";
import { loadVienna, kitFor } from "../tools/level_balance.mjs";
import { STANDS_ON } from "../web/js/config.js";
import { resolvePlace } from "../web/js/art/kit.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
const data = read("data/levels.json");
const CFG = loadVienna();
const SETTINGS = settingsOf(read("data/settings.json"));
const levelOf = (n) => CFG.levels.find((l) => l.n === n);
const rawOf = (n) => data.levels.find((l) => l.n === n);
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };
const NEW = Array.from({ length: 15 }, (_, i) => 31 + i);
const upTo = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

// the plan: place, name, and the place it was played in before (whose ledges, lamps and music it keeps); and what it
// was and stays: its weather, its hand, its boss
const PLAN = {
  31: ["votive", "The Votive Church", "gloriette", "fog", "r", null],
  32: ["university", "The University Arcades", "kaffeehaus", "rain", "r", null],
  33: ["cityhall", "City Hall Square", "naschmarkt", "dark", "r", null],
  34: ["burgtheater", "The Burgtheater", "clocktower", "snow", "l", null],
  35: ["parliament", "The Parliament Steps", "catacombs", "fog", "r", null],
  36: ["heroes", "Heroes' Square", "rooftops", "fireworks", "r", null],
  37: ["mariatheresa", "Maria Theresa Square", "harbor", "dark", "r", null],
  38: ["dinosaurs", "The Dinosaur Hall", "palmhouse", "rain", "r", null],
  39: ["butterflies", "The Butterfly House", "canal", "snow", "l", null],
  40: ["dollhospital", "The Doll Hospital", "workshop", "dark", "l", "governess"],
  41: ["trebleclef", "The Treble Clef Bed", "alley", "rain", "r", null],
  42: ["cabbage", "The Golden Cabbage", "tramdepot", "fog", "r", null],
  43: ["pavilions", "The Station Pavilions", "belvedere", "snow", "r", null],
  44: ["stcharles", "St. Charles's Dome", "library", "dark", "l", null],
  45: ["tallfountain", "The Tall Fountain", "theatre", "fireworks", "r", null],
};
// each level as it was before it had a place of its own (0eeff7c), all but its name, its setting and its waves' names
const AS_IT_WAS = { 31: "f5712b9d45ebc1fb", 32: "86e1f4fed4372531", 33: "546a2c920fc19141", 34: "5b1a36e9966ed51d", 35: "a215dfcc515e8fc9", 36: "c4dd250e9e1f63d2", 37: "74212a430c57b8f4", 38: "e31f3ef1b635401f",
  39: "8fb7dab6db6ca749", 40: "101df635d3ccee50", 41: "bc824838406a150c", 42: "df0f84213b809e35", 43: "292589771ec96af8", 44: "bd268ada17a19746", 45: "c6ddc5d50f86939d" };
const essence = (L) => JSON.stringify({ ...L, name: undefined, setting: undefined, waves: L.waves.map((w) => ({ ...w, name: undefined })) });
const print = (L) => crypto.createHash("sha256").update(essence(L)).digest("hex").slice(0, 16);
const bossOf = (L) => L.waves[L.waves.length - 1].foes.find((f) => CFG.enemies[f.kind].boss)?.kind || null;
// where map 3's stops stood before it was redrawn, in the order of the road: the road is the same
const ROAD = [[156, 398], [220, 214], [428, 138], [650, 112], [872, 118], [1092, 160], [1284, 268], [1222, 450], [1012, 524], [790, 548], [566, 542], [368, 506], [478, 330], [720, 322], [962, 332]];

/* ------------------------------------------------------------------------------------------ as made -- */
test("levels 31 to 45 are the plan's places, named for them, and play exactly as they did, to the background track", () => {
  const names = new Set(CFG.levels.filter((l) => l.n < 31 || l.n > 45).map((l) => l.name));
  for (const n of NEW) {
    const L = levelOf(n), raw = rawOf(n), [place, name, was, weather, hand, boss] = PLAN[n];
    assert.equal(L.setting, place, `${n}: its place`);
    assert.equal(L.name, name, `${n}: its name`);
    assert.ok(!names.has(L.name), `${n}: a name of its own (${L.name})`); names.add(L.name);
    for (const s of [L.name, ...L.waves.map((w) => w.name)]) assert.ok(!s.includes("\u2014"), `${n}: no em dashes (${s})`);
    // all it is but its names, as it was: phrases, hand, waves and the creatures in them, boss, recruit, weather, pace
    assert.equal(print(raw), AS_IT_WAS[n], `${n}: everything but its names as it was`);
    assert.equal(L.weather, weather, `${n}: its weather`);
    assert.equal(L.hand, hand, `${n}: its hand`);
    assert.equal(bossOf(L), boss, `${n}: its boss`);
    // the track it played before it had a place of its own: the one its old place plays
    assert.equal(L.music, SETTINGS[was].music, `${n}: ${was}'s track`);
    assert.ok(fs.existsSync(path.join(WEB, L.music)), `${n}: ${L.music} is there`);
  }
  assert.deepEqual(CFG.levels.filter((l) => l.recruit && l.n >= 31 && l.n <= 45).map((l) => l.n), [35, 40, 45], "a soldier recruited at 35, 40 and 45, as before");
  assert.equal(levelOf(40).waves.at(-1).name, "The Wind-up Governess", "the Governess still ends 40");
});

test("each of 31 to 45 is a place of its own, no other level's or boss stop's, built in the toy town, standing where its level stood before, under 25 MB", async () => {
  const all = CFG.levels.concat(CFG.stops);
  const { PLACES } = await import("../web/js/art/toys-places.js");
  const { PLACE } = await import("../web/js/icons.js");
  const { chunk } = await import("../web/js/art/toys-world.js");
  const bytes = (g) => (g ? Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0) : 0);
  const seen = new Set();
  for (const n of NEW) {
    const L = levelOf(n), [place, name, was] = PLAN[n];
    assert.deepEqual(all.filter((l) => l.setting === place).map((l) => l.n), [n], `${n}: ${place} is its place alone`);
    assert.ok(!seen.has(place), `${n}: ${place} not used twice`); seen.add(place);
    assert.equal(L.place, place, `${n}: played in its own place, not the street`);
    assert.equal(resolvePlace(place), place, `${n}: built as itself`);
    assert.ok(PLACES[place] && PLACES[place].build && PLACES[place].ledge_, `${n}: ${place} is built`);
    assert.ok(PLACE[place], `${n}: ${place} has its picture on the map`);
    assert.equal(SETTINGS[place].name, name, `${n}: the place's name is the level's`);
    // it plays as it did: the ledges the creatures walk, the lamps of a power cut, the width of the street, the music
    assert.equal(STANDS_ON[place], was, `${n}: stands where ${was} did`);
    assert.deepEqual(CFG.ledges.places[place], CFG.ledges.places[was], `${n}: ${was}'s ledges`);
    assert.deepEqual(CFG.lamps[place], CFG.lamps[was], `${n}: ${was}'s lamps`);
    assert.deepEqual(CFG.street.edge[place] || CFG.street.edge.any, CFG.street.edge[was] || CFG.street.edge.any, `${n}: as narrow as ${was}`);
    assert.equal(SETTINGS[place].music, SETTINGS[was].music, `${n}: ${was}'s music`);
    // and modest: what the town is made of for it (chunk, as the game builds it) under 25 MB
    const c = chunk(place), mb = (bytes(c.solid) + bytes(c.plain) + bytes(c.glow)) / 1048576;
    assert.ok(mb < 25, `${n}: ${place} is ${mb.toFixed(1)} MB of geometry`);
  }
  // the old places are where they were, for the levels still played in them (1 to 30, 46 on)
  for (const was of Object.values(PLAN).map((p) => p[2])) assert.ok(CFG.levels.some((l) => l.setting === was && (l.n < 31 || l.n > 45)), `${was} is still played`);
});

test("the rooms keep their weather outside: 34, 38, 39 and 40, and now 25, 91 and 96; the weather is the level's as before, and only on its night", async () => {
  const { PLACES } = await import("../web/js/art/toys-places.js");
  const { keptOutside } = await import("../web/js/art/toys-weather.js");
  const rooms = NEW.filter((n) => PLACES[PLAN[n][0]].inside);
  assert.deepEqual(rooms, [34, 38, 39, 40], "the Burgtheater, the Dinosaur Hall, the Butterfly House, the Doll Hospital");
  assert.deepEqual(rooms.map((n) => levelOf(n).weather), ["snow", "rain", "snow", "dark"]);
  // and the rooms of earlier and later maps that had fireworks inside them
  const older = [[25, "organloft"], [91, "ballroom"], [96, "concerthouse"]];
  for (const [n, id] of older) { assert.equal(levelOf(n).setting, id); assert.equal(levelOf(n).weather, "fireworks", `${n}: fireworks, as before`); }
  for (const [n, id] of [...rooms.map((n) => [n, PLAN[n][0]]), ...older]) {
    const w = levelOf(n).weather;
    assert.ok(PLACES[id].inside && keptOutside(id, true), `${n}: ${id} keeps its weather outside`);
    if (w === "dark") continue;                                     // a power cut: nothing falls, its lamps are as they were
    // drawn at the windows: on its own night only (the organ loft is played in the fog on 47, with nothing at its windows)
    assert.equal(typeof PLACES[id].live, "function", `${n}: its ${w} is drawn at its windows`);
    const g = new T.Group(), draw = PLACES[id].live(g), shown = (weather) => { draw({ t: 3.7, dt: 0.016, weather }, 0, 26.4); const m = []; g.traverse((o) => { if (o.isInstancedMesh) m.push(o.visible); }); return m; };
    assert.ok(shown(w).some(Boolean), `${n}: ${w} at ${id}'s windows on its night`);
    for (const other of ["fog", "dark", null]) assert.ok(!shown(other).some(Boolean), `${n}: nothing at ${id}'s windows on a night of ${other}`);
    g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
  }
  assert.equal(levelOf(47).setting, "organloft"); assert.equal(levelOf(47).weather, "fog");
  // the halls of maps 4 and 5 are as they were (their maps are re-placed later), and an open place has nothing to keep out
  for (const [n, id] of [[46, "ridinghall"], [52, "workshop"], [64, "opera"]]) { assert.equal(levelOf(n).setting, id); assert.equal(keptOutside(id, !!PLACES[id].inside), false, `${n}: ${id} as it was`); }
  for (const n of NEW.filter((n) => !rooms.includes(n))) assert.equal(keptOutside(PLAN[n][0], !!PLACES[PLAN[n][0]].inside), false, `${n}: open to the sky`);
});

/* ------------------------------------------------------------------------------------- progression -- */
const won = (cfg, run, n) => afterLevel(cfg, run, n, { won: true, xp: { ...run.xp }, allies: [], staff: 0, gold: { total: 10 }, accuracy: 0.9, time: 100 });
test("saved runs are kept by number: a save with 30 won opens map 3 with 31 open; 45 opens 46", () => {
  // a run stored with 30 won comes back with 31 open, on map 3
  const at30 = { ...newRun(9), won: upTo(1, 30), reached: 31 };
  const back = revive(JSON.parse(JSON.stringify(at30)), CFG);
  assert.equal(back.reached, 31); assert.deepEqual(back.won, upTo(1, 30));
  assert.equal(mapOf(back.reached), 2, "31 is on map 3");
  const svg = drawMap(2, { r: back, sel: 31, levels: CFG.levels, settings: SETTINGS });
  const cls = (n) => svg.match(new RegExp(`<g class="pl ([^"]*)"[^>]*data-n="${n}"`))?.[1];
  assert.match(cls(31), /\bopen\b/, "31 open"); assert.match(cls(31), /\bsel\b/, "and picked");
  for (const n of upTo(32, 45)) assert.ok(!svg.includes(`data-n="${n}"`), `${n} not open yet`);
  // and on through them
  const r = { ...newRun(7), won: upTo(1, 30), reached: 31 };
  for (let n = 31; n <= 44; n++) { won(CFG, r, n); assert.equal(r.reached, n + 1, `winning ${n} opens ${n + 1}`); }
  won(CFG, r, 45);
  assert.equal(r.reached, 46, "winning 45 opens 46, on map 4");
  assert.equal(mapOf(46), 3);
  const at35 = { ...at30, began: 1, at: 2, won: upTo(1, 35), reached: 36 };
  assert.equal(better({ ...at30, began: 1, at: 5 }, at35), at35, "35 won is further than 30 won");
});

/* ----------------------------------------------------------------------------------------- map 3 -- */
test("map 3 keeps its name and its road and is the Ring: a stop and a place of its own for every level of 31 to 45", () => {
  assert.equal(MAPS[2].name, "Storm on the Ring", "the title players know");
  assert.equal(MAPS[2].short, "The Ring");
  for (const n of NEW) assert.equal(mapOf(n), 2, `level ${n} is on map 3`);
  const stops = stopsOf(2, CFG.levels), mains = stops.filter((st) => st.L);
  assert.deepEqual(mains.map((st) => st.n), NEW, "fifteen stops, in the order of the road");
  assert.ok(mains.every((st) => !st.again.length), "no level is a lamp on another's rim");
  assert.ok(!MAPS[2].back, "no level comes back to a place on map 3");
  assert.deepEqual(Object.keys(MAPS[2].at).sort(), NEW.map((n) => PLAN[n][0]).sort(), "every place drawn is one of these levels'");
  assert.deepEqual(mains.map((st) => [st.x, st.y]), ROAD, "the road is where it was");
  for (let p = 0; p < MAPS.length; p++) if (p !== 2) for (const id of Object.keys(MAPS[2].at)) assert.ok(!MAPS[p].at[id], `${id} is map 3's own, not on map ${p + 1}`);
  // every stop wears its place's name and picture
  const svg0 = drawMap(2, { r: { reached: 45, won: upTo(1, 44) }, sel: 45, levels: CFG.levels, settings: SETTINGS });
  const label = (n) => svg0.match(new RegExp(`<g class="pl [^"]*" data-n="${n}"[^>]*>(?:(?!<g class="pl ).)*?<text class="nm"[^>]*>([^<]*)</text>`))?.[1];
  const nameOf = (id) => SETTINGS[id].name.replace(/^The /, "").replace(/^./, (c) => c.toUpperCase());
  for (const st of mains) assert.equal(label(st.n), nameOf(st.id), `${st.n}: its place's name`);
  assert.ok(!svg0.includes("\u2014"), "no em dashes on the map");
  // picking a level picks its stop alone, lit, with the hat over it
  for (const sel of NEW) {
    const svg = drawMap(2, { r: { reached: 45, won: upTo(1, 44) }, sel, levels: CFG.levels, settings: SETTINGS });
    const at = (n) => svg.match(new RegExp(`<g class="pl [^"]*" data-n="${n}"[^>]*transform="translate\\(([-\\d.]+) ([-\\d.]+)\\)"`));
    for (const o of NEW) (o === sel ? assert.match : assert.doesNotMatch)(at(o)[0], /\bsel\b/, `picking ${sel}: ${o}`);
    assert.equal([...svg.matchAll(/stroke="#ffe9b0" stroke-width="6"/g)].length, 1, `one stop lit when ${sel} is picked`);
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
// a player who has won 1 to 44, brought there as the bot is: a card for each level and the experience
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
  const K = kitFor(CFG, 45);
  await page.evaluate((K) => { const r = __vad.run; r.reached = 45; r.won = Array.from({ length: 44 }, (_, i) => i + 1); r.todo = []; r.mapPage = 2; r.cards = K.cards; r.xp = K.xp; __vad.run = r; }, K);
  return { ctx, page, errors };
}
// a player in the page: the next note the game wants (a whole chord at once), on through the hand change; he walks on
// when nothing is in reach, and his health is kept up (this is about the page, not the balance)
const drive = () => {
  const V = window.__vad, S = (window.__drive = { phase: null, killed: 0, hands: [], kinds: [], phrases: new Set() });
  S.timer = setInterval(() => {
    const G = V.G, g = G.game;
    if (!g) return;
    S.phase = g.phase; S.killed = g.stats.killed;
    if (S.hands.at(-1) !== g.hand) S.hands.push(g.hand);
    if (g.phase === "won" || g.phase === "lost") return;
    g.wizard.hp = g.wizard.maxHp;
    for (const e of g.enemies) if (e.hp > 0 && !S.kinds.includes(e.kind)) S.kinds.push(e.kind);
    if (G.handSwitchOpen) { if (performance.now() - G.handSwitchOpen > 450) { V.press(60, 0.7, "midi"); V.lift(60); } return; }
    const near = g.enemies.some((e) => e.hp > 0 && e.phrase && V.core.onScreen(g, e) && V.core.inRange(g, e)), boss = g.enemies.find((e) => e.K.boss && e.hp > 0);
    const far = boss && Math.abs(boss.x - g.wizard.x) > V.core.rangeOf(g) * 0.82, way = boss && boss.x < g.wizard.x ? "left" : "right";
    V.core.move(g, way === "left" ? "right" : "left", false, "test");
    V.core.move(g, way, g.phase === "between" || (g.phase === "fight" && (boss ? far : !near)), "test");
    if (g.attack) { S.phrases.add(g.attack.phrase); const P = g.phrases[g.attack.phrase]; for (const k of V.core.wants(P, g.attack)) { V.press(P.notes[k], 0.7, "midi"); V.lift(P.notes[k]); } return; }
    const n = V.want;
    if (n != null) { V.press(n, 0.7, "midi"); V.lift(n); }
  }, 70);
};
const done = (page) => page.evaluate(() => { clearInterval(window.__drive.timer); const S = window.__drive; return { ...S, phrases: [...S.phrases] }; });

test("E2E: each of 31 to 45 loads in its own place and plays its phrases with no errors at 1440x900 and 390x844", { timeout: 1200000 }, async () => {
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
        const L = await page.evaluate((n) => { const L = __vad.CONFIG.levels.find((l) => l.n === n); return { hand: L.hand, place: __vad.G.place, weather: __vad.G.weather, set: Object.keys(L.set), music: L.music }; }, n);
        assert.equal(L.place, PLAN[n][0], `${tag} level ${n}: in its place`);
        assert.equal(L.weather, PLAN[n][3], `${tag} level ${n}: its weather`);
        assert.equal(L.music, SETTINGS[PLAN[n][2]].music, `${tag} level ${n}: its track`);
        // its name whole in the title bar, never cut short
        const title = await page.evaluate(() => { const el = document.querySelector("#hud .lvl"); return { w: el.scrollWidth, room: el.clientWidth, text: document.getElementById("hud-level").textContent }; });
        assert.ok(title.w <= title.room + 1, `${tag} level ${n}: the name fits the title bar (${title.text}: ${title.w} of ${title.room})`);
        await page.evaluate(drive);
        await page.waitForFunction(() => { const S = window.__drive; return /won|lost/.test(S.phase || "") || (S.killed >= 3 && [...S.phrases].filter((id) => !/^(ghost|bell):/.test(id)).length >= 2); }, null, { timeout: 180000 });
        const S = await done(page);
        assert.notEqual(S.phase, "lost", `${tag} level ${n}`);
        assert.ok(S.killed >= 3, `${tag} level ${n}: creatures fall to played phrases (${S.killed})`);
        assert.equal(S.hands[0], L.hand, `${tag} level ${n}: begins in its hand`);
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

test("E2E: going from place to place through 31 to 45 keeps no more than two places built, the rooms' windows too, and what the GPU holds stops growing", { timeout: 600000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const { ctx, page, errors } = await boot(browser, url, { width: 1440, height: 900 });
    const seen = [];
    // the fifteen one after another, then the first five again (the rooms, with their weather at the windows, among them)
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
    // the one before is kept for a quick replay: the Doll Hospital after the Butterfly House, and back
    for (const n of [39, 40, 39]) { await page.evaluate((n) => __vad.play(n, { chest: false }), n); await page.waitForFunction((n) => __vad.G.game?.level === n, n, { timeout: 15000 }); }
    assert.deepEqual((await page.evaluate(() => __vad.G.art.built())).sort(), ["butterflies", "dollhospital"]);
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: the Wind-up Governess comes in at the end of 40 in the Doll Hospital and is beaten; a save with 30 won opens map 3 with 31 open", { timeout: 900000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`;
      {
        const { ctx, page, errors } = await boot(browser, url, size);
        // straight to the last wave (this page plays nothing else)
        await page.evaluate(() => { const L = __vad.CONFIG.levels.find((l) => l.n === 40); L.waves = [L.waves[L.waves.length - 1]]; __vad.G.speed = 3; __vad.play(40, { chest: false }); });
        await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 40, null, { timeout: 15000 });
        assert.equal(await page.evaluate(() => __vad.G.place), "dollhospital");
        await page.evaluate(drive);
        await page.waitForFunction(() => __vad.G.game?.enemies.some((e) => e.kind === "governess"), null, { timeout: 30000 });
        await page.waitForFunction(() => /won|lost/.test(window.__drive.phase || ""), null, { timeout: 400000 });
        const S = await done(page);
        assert.equal(S.phase, "won", `${tag}: the Governess is beaten`);
        assert.ok(S.kinds.includes("governess"), `${tag}: she was there`);
        await page.waitForFunction(() => __vad.run.won.includes(40), null, { timeout: 15000 });
        assert.deepEqual(errors, [], `${tag} level 40: no errors`);
        await page.evaluate(() => { __vad.G.speed = 1; });
        await ctx.close();
      }
      {
        // a save with 30 won: the map opens on map 3, 31 open and picked, nothing after it
        const { ctx, page, errors } = await boot(browser, url, size);
        await page.evaluate(() => { const r = __vad.run; r.reached = 31; r.won = Array.from({ length: 30 }, (_, i) => i + 1); r.mapPage = 1; __vad.run = r; __vad.UI.openMap(31); });
        await page.waitForSelector('#map.show #map-sheet .mp-scroll[data-page="2"] svg', { timeout: 8000 });
        const M = await page.evaluate(() => ({ open: [...document.querySelectorAll('#map-sheet .mp-scroll[data-page="2"] .pl.open')].map((g) => +g.dataset.n), sel: document.querySelector("#map-sheet .pl.sel")?.dataset.n, title: document.querySelector("#map-sheet")?.textContent || "" }));
        assert.deepEqual(M.open, [31], `${tag}: 31 open, nothing after it`);
        assert.equal(M.sel, "31", `${tag}: 31 picked`);
        assert.match(M.title, /Storm on the Ring/i, `${tag}: map 3's title`);
        assert.deepEqual(errors, [], `${tag} map 3: no errors`);
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
