// Vienna's street maps, one for every fifteen levels (Lionel, #2328): each map draws its own levels, no two stops
// overlap, the tabs and the keys work, and finishing the last level of a map turns the page to the next one.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { MAPS, PER, mapOf, rangeOf, stopsOf, drawMap } from "../web/js/street-maps.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const levelsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/levels.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
const LEVELS = compileLevels(CONFIG, levelsData, partials, settings);
const LAST = Math.max(...LEVELS.map((l) => l.n));
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };
// the drawn size of a stop: its dark ring (a place, as large as it gets when he stands on it), a level still to come, a lamp
const RING = { main: 61, coming: 35, lamp: 23 };

test("each map holds its own fifteen levels: every level on exactly one map, once, each place where its map draws it", () => {
  assert.equal(MAPS.length, 4);
  const seen = new Map();
  for (let p = 0; p < MAPS.length; p++) {
    const [a, b] = rangeOf(p), stops = stopsOf(p, LEVELS);
    assert.equal(b - a + 1, PER);
    const here = [];
    for (const st of stops) { here.push(st.n); for (const l of st.again) here.push(l.n); }
    for (const n of here) {
      assert.ok(n >= a && n <= b, `map ${p + 1} shows level ${n}, outside ${a} to ${b}`);
      assert.ok(!seen.has(n), `level ${n} is on map ${seen.get(n) + 1} and map ${p + 1}`);
      seen.set(n, p);
    }
    const made = LEVELS.filter((l) => l.n >= a && l.n <= b);
    for (const L of made) {
      assert.equal(mapOf(L.n), p, `level ${L.n} belongs to map ${p + 1}`);
      assert.ok(MAPS[p].at[L.setting], `map ${p + 1} has no place drawn for ${L.setting} (level ${L.n})`);
      assert.ok(here.includes(L.n), `map ${p + 1} does not draw level ${L.n}`);
    }
  }
  for (const L of LEVELS) assert.ok(seen.has(L.n), `level ${L.n} is on no map`);
  // map 4 holds 46 to 50 today; 51 to 60 wait as dim stops, coming
  const coming = stopsOf(3, LEVELS).filter((st) => !st.L).map((st) => st.n);
  const expectComing = Array.from({ length: 60 - LAST }, (_, i) => LAST + 1 + i);
  assert.deepEqual(coming, expectComing);
  assert.equal(mapOf(60), 3);
  assert.equal(mapOf(1), 0); assert.equal(mapOf(15), 0); assert.equal(mapOf(16), 1); assert.equal(mapOf(30), 1); assert.equal(mapOf(31), 2); assert.equal(mapOf(46), 3);
});

test("no two stops on a map overlap, as large as they are drawn", () => {
  for (let p = 0; p < MAPS.length; p++) {
    const stops = stopsOf(p, LEVELS), rOf = (st) => (st.L ? RING.main : RING.coming);
    for (let i = 0; i < stops.length; i++) {
      const A = stops[i];
      assert.ok(A.x - rOf(A) >= 0 && A.x + rOf(A) <= 1440 && A.y - rOf(A) >= 0 && A.y + rOf(A) <= 640, `map ${p + 1}: stop ${A.n} leaves the sheet`);
      for (let j = i + 1; j < stops.length; j++) {
        const B = stops[j], d = Math.hypot(A.x - B.x, A.y - B.y);
        assert.ok(d >= rOf(A) + rOf(B) + 20, `map ${p + 1}: stops ${A.n} and ${B.n} are ${d.toFixed(0)} apart`);
      }
    }
  }
});

test("a place played again on the same map is a small lamp on its rim, never a second stop on top of it", () => {
  // levels 1 to 15 as they are, but 3 and 9 back at the vineyard (level 1)
  const levels = LEVELS.map((l) => (l.n === 3 || l.n === 9 ? { ...l, setting: "vineyard", place: "vineyard" } : l));
  const stops = stopsOf(0, levels), vine = stops.find((st) => st.id === "vineyard");
  assert.equal(stops.filter((st) => st.id === "vineyard").length, 1);
  assert.deepEqual(vine.again.map((l) => l.n), [3, 9]);
  const svg = drawMap(0, { r: { reached: 15, won: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] }, sel: 9, levels, settings });
  const lamps = [...svg.matchAll(/<g class="lv ([^"]*)" data-n="(\d*)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"/g)].map((m) => ({ cls: m[1], n: +m[2], x: +m[3], y: +m[4] }));
  assert.deepEqual(lamps.map((l) => l.n), [3, 9]);
  assert.ok(lamps.find((l) => l.n === 9).cls.includes("sel"));
  const mains = [...svg.matchAll(/<g class="pl [^"]*" data-n="(\d*)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"/g)].map((m) => ({ n: +m[1], x: +m[2], y: +m[3] }));
  assert.equal(mains.length, 13, "thirteen places, fifteen levels");
  for (const l of lamps) {
    const d = Math.hypot(l.x - vine.x, l.y - vine.y);
    assert.ok(d > 47 && d < 75, `lamp ${l.n} sits on the vineyard's rim (${d.toFixed(0)} from its centre)`);
    for (const m of mains) if (m.n !== 1) assert.ok(Math.hypot(l.x - m.x, l.y - m.y) >= RING.lamp + RING.main, `lamp ${l.n} overlaps stop ${m.n}`);
  }
  assert.ok(Math.hypot(lamps[0].x - lamps[1].x, lamps[0].y - lamps[1].y) >= RING.lamp * 2, "the two lamps lie side by side");
});

test("each map's original drawing differs from the others (four drawings, not one)", () => {
  const r = { reached: 50, won: [] };
  const draws = [0, 1, 2, 3].map((p) => drawMap(p, { r, sel: rangeOf(p)[0], levels: LEVELS, settings }));
  assert.equal(new Set(draws).size, 4);
  for (const s of draws) assert.ok(!s.includes("—"), "no em dashes in a map");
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
async function boot(browser, url, size = { width: 1440, height: 900 }, query = "") {
  const phone = size.width < 600;
  const ctx = await browser.newContext({ viewport: size, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(url);
  await page.evaluate((o) => { localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)); localStorage.removeItem("vienna-after-dark-run"); }, OPTS);
  await page.goto(url + query);
  await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
  return { ctx, page, errors };
}
// where he is in the run: levels reached and won, the map he has already seen
const setRun = (page, reached, mapPage) => page.evaluate(([n, m]) => {
  const r = __vad.run;
  r.reached = n; r.won = Array.from({ length: n - 1 }, (_, i) => i + 1); r.todo = [];
  if (m == null) delete r.mapPage; else r.mapPage = m;
}, [reached, mapPage]);
// what the map shows: its levels, its tabs, the drawn stops and their names, in screen pixels
const mapNow = (page) => page.evaluate(() => {
  const sheet = document.querySelector("#map-sheet"), svg = sheet.querySelector(".mp-scroll svg");
  const circ = (c) => { const b = c.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 }; };
  const k = svg.getBoundingClientRect().width / 1440;
  const stops = [...svg.querySelectorAll(":scope > .pl, :scope > .lv")].map((g) => {
    const lamp = g.classList.contains("lv"), coming = g.classList.contains("coming"), cs = g.querySelectorAll(":scope > circle");
    const ring = lamp || coming ? cs[0] : cs[1];
    const nm = g.querySelector(".nm"), nb = nm && nm.getBoundingClientRect();
    return { n: +g.dataset.n || +g.querySelector(".no")?.textContent, lamp, coming, open: g.classList.contains("open"), sel: g.classList.contains("sel"), ...circ(ring), label: nb ? { l: nb.left, r: nb.right, t: nb.top, b: nb.bottom, text: nm.textContent } : null };
  });
  return {
    k, stops,
    page: +sheet.querySelector(".mp-scroll").dataset.page,
    name: sheet.querySelector(".mp-mapname")?.textContent,
    tabs: [...sheet.querySelectorAll(".mp-tab")].map((b) => ({ text: b.textContent, on: b.classList.contains("on"), locked: b.classList.contains("locked"), disabled: b.disabled, lock: !!b.querySelector("svg.lk") })),
    sel: __vad.UI.mapSel,
    navOn: document.querySelector(".navon")?.dataset?.n ?? document.querySelector(".navon")?.textContent ?? null,
  };
});
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test("E2E: each map draws its levels, no drawn stop overlaps another, names stay clear, at 1440x900 and 390x844", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const { ctx, page, errors } = await boot(browser, url, size);
      await setRun(page, LAST, 3);
      for (const [p, sel] of [[0, 8], [1, 20], [2, 38], [3, LAST]]) {
        await page.evaluate((n) => __vad.UI.openMap(n), sel);
        await page.waitForSelector(`#map.show #map-sheet .mp-scroll[data-page="${p}"] svg`, { timeout: 5000 });
        const M = await mapNow(page), [a, b] = rangeOf(p), tag = `${size.width}x${size.height} map ${p + 1}`;
        assert.equal(M.page, p, tag);
        assert.match(M.name, new RegExp(MAPS[p].name), tag);
        const made = range(a, Math.min(b, LAST)), drawn = M.stops.filter((s) => !s.coming).map((s) => s.n).sort((x, y) => x - y);
        assert.deepEqual(drawn, made, `${tag}: draws levels ${a} to ${Math.min(b, LAST)}`);
        assert.deepEqual(M.stops.filter((s) => s.coming).map((s) => s.n), b > LAST ? range(LAST + 1, b) : [], `${tag}: levels to come`);
        assert.ok(M.stops.filter((s) => !s.coming).every((s) => s.open), `${tag}: every level reached is open`);
        assert.equal(M.stops.filter((s) => s.sel).length, 1, `${tag}: one level picked`);
        assert.equal(M.stops.find((s) => s.sel).n, sel, tag);
        // the drawn stop circles: none overlaps another (a lamp sits on its own stop's rim, by design)
        for (let i = 0; i < M.stops.length; i++) for (let j = i + 1; j < M.stops.length; j++) {
          const A = M.stops[i], B = M.stops[j], d = Math.hypot(A.x - B.x, A.y - B.y);
          assert.ok(d >= A.r + B.r, `${tag}: stops ${A.n} and ${B.n} overlap (${d.toFixed(1)} < ${(A.r + B.r).toFixed(1)})`);
        }
        // a place's name crosses no other stop and no other name
        const hit = (L, c) => { const nx = Math.max(L.l, Math.min(c.x, L.r)), ny = Math.max(L.t, Math.min(c.y, L.b)); return Math.hypot(nx - c.x, ny - c.y) < c.r; };
        const labelled = M.stops.filter((s) => s.label);
        for (const A of labelled) {
          for (const B of M.stops) if (B !== A) assert.ok(!hit(A.label, B), `${tag}: the name "${A.label.text}" runs into stop ${B.n}`);
          for (const B of labelled) if (B !== A && B.n > A.n) assert.ok(A.label.r <= B.label.l || B.label.r <= A.label.l || A.label.b <= B.label.t || B.label.b <= A.label.t, `${tag}: the names "${A.label.text}" and "${B.label.text}" overlap`);
        }
        assert.equal(M.tabs.length, 4, tag);
      }
      assert.deepEqual(errors, [], `${size.width}x${size.height}: no errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: the tabs go to any map reached, locked maps show locked, computer keys and piano keys move and pick", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const { ctx, page, errors } = await boot(browser, url);
    // every map reached: all four tabs open
    await setRun(page, LAST, 3);
    await page.evaluate(() => __vad.UI.openMap(38));
    await page.waitForSelector('#map.show .mp-scroll[data-page="2"]');
    let M = await mapNow(page);
    assert.deepEqual(M.tabs.map((t) => t.text), ["1 to 15", "16 to 30", "31 to 45", "46 to 60"]);
    assert.deepEqual(M.tabs.map((t) => t.on), [false, false, true, false]);
    assert.ok(M.tabs.every((t) => !t.locked && !t.disabled));
    // the mouse: a tab goes to its map, on the last level he reached there
    await page.click('#map-sheet .mp-tab[data-page="0"]');
    await page.waitForSelector('.mp-scroll[data-page="0"]');
    M = await mapNow(page);
    assert.equal(M.sel, 15);
    assert.deepEqual(M.stops.map((s) => s.n).sort((a, b) => a - b), range(1, 15));
    assert.deepEqual(M.tabs.map((t) => t.on), [true, false, false, false]);
    await page.click('#map-sheet .mp-tab[data-page="3"]');
    await page.waitForSelector('.mp-scroll[data-page="3"]');
    assert.equal((await mapNow(page)).sel, LAST);
    // a stop clicked: picked; clicked again: played
    await page.click('#map-sheet .pl[data-n="47"]');
    assert.equal((await mapNow(page)).sel, 47);
    await page.click('#map-sheet .pl[data-n="47"]');
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 47, null, { timeout: 10000 });

    // computer keys: up from the stops to the tabs, along the tabs, Enter turns to that map; arrows move between stops
    await page.evaluate(() => __vad.UI.openMap(8));
    await page.waitForSelector('#map.show .mp-scroll[data-page="0"]');
    await page.waitForTimeout(800);
    assert.equal((await mapNow(page)).navOn, "8");
    for (let i = 0; i < 6 && !(await page.evaluate(() => !!document.querySelector(".mp-tab.navon"))); i++) { await page.keyboard.press("ArrowUp"); await page.waitForTimeout(60); }
    assert.ok(await page.evaluate(() => !!document.querySelector(".mp-tab.navon")), "the arrows reach the tabs");
    for (let i = 0; i < 6; i++) {
      const at = await page.evaluate(() => +document.querySelector(".mp-tab.navon")?.dataset.page);
      if (at === 1) break;
      await page.keyboard.press(at > 1 ? "ArrowLeft" : "ArrowRight");
      await page.waitForTimeout(60);
    }
    assert.equal(await page.evaluate(() => document.querySelector(".mp-tab.navon")?.dataset.page), "1");
    await page.keyboard.press("Enter");
    await page.waitForSelector('.mp-scroll[data-page="1"]');
    M = await mapNow(page);
    assert.equal(M.sel, 30);
    assert.equal(await page.evaluate(() => document.querySelector(".mp-tab.navon")?.dataset.page), "1", "the highlight stays on the tab");
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(80);
    const picked = (await mapNow(page)).sel;
    assert.ok(picked >= 16 && picked <= 30, `down from the tabs picks a stop on this map (${picked})`);
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(80);
    const next = (await mapNow(page)).sel;
    assert.ok(next >= 16 && next <= 30 && next !== picked, `right moves to another stop (${picked} -> ${next})`);
    // piano keys: the moving keys walk the stops, middle C plays the one picked
    const mv = await page.evaluate(() => __vad.CONFIG.hands.r.move);
    await page.waitForTimeout(250);
    const before = (await mapNow(page)).sel;
    await page.evaluate((k) => { __vad.press(k); __vad.lift(k); }, mv.left);
    await page.waitForTimeout(80);
    const after = (await mapNow(page)).sel;
    assert.ok(after >= 16 && after <= 30 && after !== before, `the piano's left key moves to another stop (${before} -> ${after})`);
    await page.waitForTimeout(750);
    await page.evaluate(() => { __vad.press(60); __vad.lift(60); });
    await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, after, { timeout: 10000 });

    // only so far: maps not reached yet are locked, and their tabs do nothing
    await setRun(page, 20, 1);
    await page.evaluate(() => __vad.UI.openMap(20));
    await page.waitForSelector('#map.show .mp-scroll[data-page="1"]');
    M = await mapNow(page);
    assert.deepEqual(M.tabs.map((t) => t.locked), [false, false, true, true]);
    assert.deepEqual(M.tabs.map((t) => t.disabled), [false, false, true, true]);
    assert.deepEqual(M.tabs.map((t) => t.lock), [false, false, true, true]);
    assert.deepEqual(M.stops.filter((s) => s.open).map((s) => s.n).sort((a, b) => a - b), range(16, 20));
    await page.click('#map-sheet .mp-tab[data-page="2"]', { force: true });
    assert.equal((await mapNow(page)).page, 1, "a locked map stays shut");
    assert.ok(await page.evaluate(() => !__vad.nav.items().some((el) => el.classList.contains("locked"))), "the highlight never lands on a locked tab");
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: finishing level 15 (30, 45) turns the page to the next map, once; Look at Map and F3 open the map that holds the level", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const { ctx, page, errors } = await boot(browser, url);
    // level 15 won, nothing left to do after it: the map opens on map 2, turning the page like a new chapter
    await setRun(page, 16, 0);
    await page.evaluate(() => __vad.proceed());
    await page.waitForSelector('#map.show .mp-scroll[data-page="1"]', { timeout: 5000 });
    let turn = await page.evaluate(() => ({ leaf: !!document.querySelector("#map-sheet .mp-leaf"), leafPage: document.querySelector("#map-sheet .mp-leaf svg")?.classList.contains("m1"), chapter: document.querySelector("#map-sheet .mp-chapter")?.textContent, mapPage: __vad.run.mapPage, saved: JSON.parse(localStorage.getItem("vienna-after-dark-run") || "{}").mapPage }));
    assert.ok(turn.leaf, "the old map lifts away");
    assert.ok(turn.leafPage, "the leaf turning away is map 1");
    assert.match(turn.chapter, /Map 2/);
    assert.match(turn.chapter, /levels 16 to 30/);
    assert.match(turn.chapter, /Imperial Vienna/);
    assert.equal(turn.mapPage, 1);
    assert.equal(turn.saved, 1, "the page turned is saved with the run");
    let M = await mapNow(page);
    assert.equal(M.sel, 16);
    assert.deepEqual(M.tabs.map((t) => t.on), [false, true, false, false]);
    assert.deepEqual(M.tabs.map((t) => t.locked), [false, false, true, true]);
    await page.waitForTimeout(4400);
    assert.ok(await page.evaluate(() => !document.querySelector("#map-sheet .mp-leaf, #map-sheet .mp-chapter")), "the turn is over");
    // seen once: back to the map, no second turn
    await page.click('#map-sheet .mp-tab[data-page="0"]');
    await page.click('#map-sheet .mp-tab[data-page="1"]');
    await page.evaluate(() => __vad.UI.openMap(16));
    assert.ok(await page.evaluate(() => !document.querySelector("#map-sheet .mp-leaf, #map-sheet .mp-chapter")), "a map seen does not turn again");

    // level 30 won, straight from the cards: the page turns to map 3 before he plays on
    await setRun(page, 31, 1);
    await page.evaluate(() => { __vad.UI.deal = { done: true, pickedAt: 0, level: 30 }; __vad.UI.postCard("next", { force: true }); });
    await page.waitForSelector('#map.show .mp-scroll[data-page="2"]', { timeout: 5000 });
    turn = await page.evaluate(() => ({ chapter: document.querySelector("#map-sheet .mp-chapter")?.textContent, mapPage: __vad.run.mapPage }));
    assert.match(turn.chapter, /Map 3/);
    assert.equal(turn.mapPage, 2);
    // and the cards of a level inside a map play on, with no map between
    await setRun(page, 33, 2);
    await page.evaluate(() => { __vad.UI.deal = { done: true, pickedAt: 0, level: 32 }; __vad.UI.postCard("next", { force: true }); });
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 33, null, { timeout: 10000 });

    // level 45 won: map 4
    await setRun(page, 46, 2);
    await page.evaluate(() => __vad.proceed());
    await page.waitForSelector('#map.show .mp-scroll[data-page="3"]', { timeout: 5000 });
    assert.match(await page.evaluate(() => document.querySelector("#map-sheet .mp-chapter")?.textContent), /Map 4/);

    // a run from before the maps were split, on level 38: its map is already seen, nothing turns
    await setRun(page, 38, null);
    await page.evaluate(() => __vad.UI.openMap(38));
    await page.waitForSelector('#map.show .mp-scroll[data-page="2"]');
    assert.ok(await page.evaluate(() => !document.querySelector("#map-sheet .mp-chapter")));

    // the results: Look at Map and F3 open the map holding the level just played
    const lose = async (n) => {
      await page.evaluate((lv) => __vad.play(lv), n);
      await page.waitForFunction((lv) => __vad.G.screen === "play" && __vad.G.game?.level === lv, n, { timeout: 10000 });
      await page.evaluate(() => { const g = __vad.G.game; g.wizard.hp = 0; g.phase = "lost"; g.phaseT = 0; g.out.push({ type: "lose" }); });
      await page.waitForSelector("#result.show", { timeout: 10000 });
      await page.waitForTimeout(420);
    };
    await setRun(page, LAST, 3);
    await lose(20);
    await page.click("#res-map");
    await page.waitForSelector('#map.show .mp-scroll[data-page="1"]', { timeout: 5000 });
    assert.equal((await mapNow(page)).sel, 20);
    await lose(38);
    await page.keyboard.press("KeyV");                                   // the computer's F3
    await page.waitForSelector('#map.show .mp-scroll[data-page="2"]', { timeout: 5000 });
    M = await mapNow(page);
    assert.equal(M.sel, 38);
    assert.deepEqual(M.tabs.map((t) => t.on), [false, false, true, false]);
    await lose(47);
    await page.evaluate(() => { __vad.press(53); __vad.lift(53); });   // the piano's F3
    await page.waitForSelector('#map.show .mp-scroll[data-page="3"]', { timeout: 5000 });
    assert.equal((await mapNow(page)).sel, 47);
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: the Für Elise map is the forest's own (elise-map.js): no tabs, ten stops and the clearing", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const { ctx, page, errors } = await boot(browser, url);
    await page.evaluate(() => { __vad.useCampaign("elise"); });
    await page.waitForFunction(() => __vad.campaign === "elise", null, { timeout: 10000 });
    await page.evaluate(() => { __vad.run = { ...__vad.run, reached: 3, won: [1, 2] }; __vad.UI.openMap(3); });
    await page.waitForSelector('#map.show #map-sheet[data-map="forest"] .fm-stop', { timeout: 5000 });
    const F = await page.evaluate(() => ({ streets: document.getElementById("map").classList.contains("streets"), tabs: !!document.querySelector("#map-sheet .mp-tabs"), pl: document.querySelectorAll("#map-sheet .fm-stop").length }));
    assert.equal(F.streets, false);
    assert.equal(F.tabs, false);
    assert.equal(F.pl, 11);
    // and back to Vienna: its maps again
    await page.evaluate(() => __vad.useCampaign("vienna"));
    await page.waitForFunction(() => __vad.campaign === "vienna", null, { timeout: 10000 });
    await page.evaluate(() => __vad.UI.openMap(1));
    await page.waitForSelector("#map.show.streets .mp-tabs", { timeout: 5000 });
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
