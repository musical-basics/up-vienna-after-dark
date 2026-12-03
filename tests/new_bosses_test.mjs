// The seven new bosses (Lionel, Brief #3808: "build those and just insert them into unnumbered boss levels for now",
// "just put them all in") and the cast review (#3807: no runaway cabbage, no walking hedge).
// Each boss loads, warns before it strikes, hurts a player who stands still and is beaten by a fair one; level 40 is
// the Wind-up Governess (left hand), level 50 the Great Snow Mummy; the other five are crowned boss stops on the first
// street map, shut until level 15 is won, picked with the mouse, the arrows and the piano, and played; winning one
// marks it beaten and never moves the numbered levels on.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, compileLevel, settingsOf } from "../web/js/levels.js";
import * as core from "../web/js/core.js";
import { BOSSES } from "../web/js/bosses/index.js";
import { WORDS } from "../web/js/bosses/words.js";
import { STOPS, OPENS, STRENGTH, compileStops, stopsOpen, afterStop, beaten, isStop, stopMarks } from "../web/js/boss-stops.js";
import { newRun, offer, pick } from "../web/js/campaign.js";
import { KIND } from "../web/js/art/kit.js";
import { PLANS5, CAST5, SCALE5 } from "../web/js/art/toys-bosses.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const data = JSON.parse(fs.readFileSync(path.join(WEB, "data/levels.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
CONFIG.levels = compileLevels(CONFIG, data, partials, settings);
CONFIG.stops = compileStops(CONFIG, data, partials, settings, compileLevel);
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };
const SEVEN = ["governess", "snowmummy", "ferryman", "waiter", "countess", "quartet", "conductor"];
const WHERE = { 40: "governess", 50: "snowmummy", 901: "waiter", 902: "ferryman", 903: "quartet", 904: "countess", 905: "conductor" };
const levelOf = (n) => CONFIG.levels.find((l) => l.n === n) || CONFIG.stops.find((l) => l.n === n);

/* ------------------------------------------------------------------------------- the cast review -- */
test("no runaway cabbage and no walking hedge: not among the foes, not in any level, and every foe a level names exists", () => {
  for (const kind of ["cabbage", "hedge"]) assert.ok(!CONFIG.enemies[kind], `${kind} is still a foe`);
  for (const e of Object.values(CONFIG.enemies)) assert.ok(!/cabbage|walking hedge/i.test(e.name), `${e.name} is still a foe`);
  for (const l of data.levels || data) for (const w of l.waves || []) for (const f of w.foes || []) {
    assert.ok(!/^(cabbage|hedge)$/.test(f.kind), `level ${l.n} still sends a ${f.kind}`);
    assert.ok(CONFIG.enemies[f.kind], `level ${l.n} names a foe there is none of: ${f.kind}`);
  }
  for (const L of [...CONFIG.levels, ...CONFIG.stops]) for (const w of L.waves) for (const f of w.foes) assert.ok(CONFIG.enemies[f.kind], `level ${L.n}: ${f.kind}`);
});

/* ----------------------------------------------------------------------------- the seven, as made -- */
test("each of the seven has its rules, its numbers, its words and its own toy", () => {
  for (const kind of SEVEN) {
    const B = BOSSES[kind], K = CONFIG.enemies[kind];
    assert.ok(B && typeof B.fight === "function" && typeof B.enter === "function", `${kind}: rules`);
    assert.ok(K && K.boss && K.hp > 0, `${kind}: a boss in the foes`);
    assert.ok(CONFIG.boss[kind] && CONFIG.boss[kind].phases.length >= 2, `${kind}: its phases`);
    const W = WORDS[kind];
    assert.ok(W && W.enter && W.tip && W.end && W.rage.length, `${kind}: its entrance, its tip, its turn and its end`);
    assert.ok(PLANS5[kind] && CAST5[kind] && SCALE5[kind] && KIND[kind], `${kind}: drawn`);
    for (const s of [K.name, W.enter, W.tip, W.end, ...W.rage]) assert.ok(!s.includes("\u2014"), `${kind}: no em dashes`);
  }
  // a creature called "Snow mummy" was already there; the boss is the Great one
  assert.equal(CONFIG.enemies.snowman.name, "Snow mummy");
  assert.equal(CONFIG.enemies.snowmummy.name, "The Great Snow Mummy");
});

test("level 40 is the Wind-up Governess, left hand; level 50 the Great Snow Mummy; neither the Baron nor the King comes back", () => {
  const bossOf = (L) => L.waves[L.waves.length - 1].foes.find((f) => CONFIG.enemies[f.kind].boss)?.kind;
  const l40 = levelOf(40), l50 = levelOf(50);
  assert.equal(bossOf(l40), "governess");
  assert.equal(l40.hand, "l");
  assert.equal(bossOf(l50), "snowmummy");
  assert.notEqual(l50.name, (data.levels || data).find((l) => l.n === 25)?.name);
  for (const L of CONFIG.levels.filter((l) => l.n > 30)) assert.ok(!["baron", "king"].includes(bossOf(L) || ""), `level ${L.n}`);
});

test("the five stops: who, where, how strong, and the stop's own boss last", () => {
  assert.equal(OPENS, 15); assert.equal(STRENGTH, 16);
  assert.deepEqual(CONFIG.stops.map((L) => L.n), [901, 902, 903, 904, 905]);
  for (const L of CONFIG.stops) {
    assert.ok(isStop(L.n) && L.stop && L.strength === 16, `${L.n}`);
    assert.equal(L.waves[L.waves.length - 1].foes[0].kind, WHERE[L.n]);
    assert.ok(!CONFIG.levels.some((l) => l.n === L.n), "a stop is never a numbered level");
  }
  assert.deepEqual(STOPS.map((S) => S.setting), ["kaffeehaus", "river", "cemetery", "maze", "opera"]);
});

test("a stop opens once level 15 is won; winning one marks it beaten, once, and never moves the numbered levels on", () => {
  const r = newRun(5);
  r.won = Array.from({ length: 14 }, (_, i) => i + 1); r.reached = 15;
  assert.equal(stopsOpen(r), false);
  const shut = stopMarks(r, 0);
  assert.equal((shut.match(/class="bs shut/g) || []).length, 5);
  assert.ok(!/data-nav="pick"/.test(shut), "a shut stop cannot be picked");
  r.won.push(15); r.reached = 16;
  assert.equal(stopsOpen(r), true);
  assert.equal((stopMarks(r, 902).match(/class="bs open/g) || []).length, 5);
  const before = { won: [...r.won], reached: r.reached };
  const g = fightOf(904, { beat: 0.42 }).g;
  assert.equal(g.phase, "won");
  const s = core.score(g), gold = r.gold;
  afterStop(CONFIG, r, 904, s, offer);
  assert.ok(beaten(r, 904));
  assert.deepEqual(r.won, before.won); assert.equal(r.reached, before.reached);
  assert.ok(r.gold > gold, "paid as a boss pays");
  assert.ok(r.todo.includes("cards:904"), "a card to choose, the first time");
  afterStop(CONFIG, r, 904, s, offer);
  assert.deepEqual(r.bosses, [904], "beaten once");
});

/* --------------------------------------------------------------------- the fights, played by a bot -- */
// what a fair player does: one note every `beat` seconds; a noted thing he meets once it has been in view `react`
// seconds; the boss's phrase otherwise; and he steps out of every warning on the ground before it lands
function kitFor(upTo, seed = 5) {
  const r = newRun(seed);
  for (let n = 1; n < upTo; n++) { const o = offer(CONFIG, r, n); r.todo = ["cards:" + n]; pick(CONFIG, r, n, o[0]); }
  return { cards: r.cards, xp: { level: upTo, have: 0 } };
}
const KITS = new Map();
function danger(g, x, z) {
  let d = 0;
  for (const e of g.enemies) {
    const B = e.boss; if (!B || e.hp <= 0) continue;
    for (const Z of B.warn || []) {
      if (Z.t != null && Z.t > 1.5) continue;
      if (Z.shape === "lane" && x >= Math.min(Z.x0, Z.x1) - 40 && x <= Math.max(Z.x0, Z.x1) + 40 && Math.abs(z - Z.z) <= Z.depth + 0.07) d += 3;
      if (Z.shape === "spot" && ((x - Z.x) / (Z.near + 50)) ** 2 + ((z - Z.z) / (Z.depth + 0.07)) ** 2 <= 1) d += 3;
    }
    if (e.kind === "ferryman" && B.lamps) for (const l of B.lamps) if (Math.abs(z - l.z) < 0.2) d += 2;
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
function fightOf(n, { beat = 0.42, react = 0.55, dodge = true, most = 300, seed = 3 } = {}) {
  const L = levelOf(n), cfg = { ...CONFIG, levels: [{ ...L, waves: [L.waves[L.waves.length - 1]] }], stops: [] }, upTo = Math.min(50, L.stop ? L.strength : n);
  if (!KITS.has(upTo)) KITS.set(upTo, kitFor(upTo));
  const K = KITS.get(upTo), g = core.createGame({ cfg, level: n, seed, cards: K.cards, xp: K.xp }), w = g.wizard, dt = 0.05;
  const held = new Set(), seen = new Map(), out = { pulls: 0, warned: 0, hurt: 0, hits: 0, opened: 0 };
  const press = (dir, on) => { if (on !== held.has(dir)) { core.move(g, dir, on, "bot"); if (on) held.add(dir); else held.delete(dir); } };
  let t = 0, next = 0;
  while (t < most && !/won|lost/.test(g.phase)) {
    const boss = g.enemies.find((e) => e.K.boss);
    if (boss && dodge) {
      const gap = boss.x - w.x, R = core.rangeOf(g);
      let wantX = Math.abs(gap) > R * 0.82 ? Math.sign(gap) : Math.abs(gap) < 300 ? -Math.sign(gap) : 0, bestZ = w.z;
      const here = danger(g, w.x, w.z);
      let best = here + 0.001;
      for (let z = 0.12; z <= 0.88; z += 0.04) { const d = danger(g, w.x, z) + Math.abs(z - w.z) * 0.6; if (d < best - 0.2) { best = d; bestZ = z; } }
      if (here > 0) for (const x of [w.x - 160, w.x + 160]) { const d = danger(g, x, w.z) + 0.3; if (d < best) { best = d; bestZ = w.z; wantX = Math.sign(x - w.x); } }
      press("up", bestZ < w.z - 0.02); press("down", bestZ > w.z + 0.02); press("left", wantX < 0); press("right", wantX > 0);
    }
    if (boss?.boss?.warn?.length || g.spells.some((s) => s.fly === "wall" && (s.wait > 0 || s.grow > 0))) out.warned++;      // a mark on the ground, or a hedge growing where it stands before it comes
    if (boss?.boss?.take > 1) out.opened++;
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
        const e = g.enemies.filter((o) => o.hp > 0 && o.phrase && !o.safe && core.onScreen(g, o) && core.inRange(g, o) && !core.spoken(g, o)).sort((a, b) => (b.K.boss ? 1 : 0) - (a.K.boss ? 1 : 0))[0];
        if (e) for (const m of core.firsts(g.phrases[e.phrase])) { core.keyDown(g, m); core.keyUp(g, m); }
      }
    }
    core.step(g, dt); t += dt;
    for (const ev of core.drain(g)) {
      if (ev.type === "boss-pull") out.pulls++;
      if (ev.type === "hurt") out.hurt++;
      if (ev.type === "hit" && boss && ev.enemy === boss.id) out.hits++;
    }
  }
  return { ...out, g, t, won: g.phase === "won", lost: g.phase === "lost", hp: w.hp, maxHp: w.maxHp };
}

for (const [n, kind] of Object.entries(WHERE)) {
  test(`${kind} (${+n > 900 ? "boss stop " + n : "level " + n}): it warns before it strikes, it hurts a player who stands still, a fair player beats it`, () => {
    const fair = fightOf(+n);
    assert.equal(fair.g.enemies.find((e) => e.K.boss)?.kind ?? kind, kind);
    assert.ok(fair.won, `a fair player wins (${fair.lost ? "lost" : "still going"} after ${fair.t.toFixed(0)} s)`);
    assert.ok(fair.hp >= fair.maxHp * 0.3, `and with health to spare (${fair.hp.toFixed(0)} of ${fair.maxHp})`);
    assert.ok(fair.t > 20, `not over at once (${fair.t.toFixed(0)} s)`);
    assert.ok(fair.pulls >= 3, `it winds up before it strikes (${fair.pulls})`);
    assert.ok(fair.warned > 0, "its blows are marked on the ground first");
    assert.ok(fair.hits > 0, "played phrases hurt it");
    const still = fightOf(+n, { beat: 999, dodge: false, most: 70 });
    assert.ok(still.hurt >= 3, `standing still and silent, he is hurt (${still.hurt} times in ${still.t.toFixed(0)} s)`);
  });
}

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
async function boot(browser, url, size, query = "") {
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
const setRun = (page, wonUpTo) => page.evaluate((k) => { const r = __vad.run; r.won = Array.from({ length: k }, (_, i) => i + 1); r.reached = k + 1; r.todo = []; r.mapPage = 0; r.bosses = []; __vad.run = r; }, wonUpTo);
// the first map as drawn: its places and lamps, the boss stops, their names, in screen pixels
const sheetNow = (page) => page.evaluate(() => {
  const svg = document.querySelector("#map-sheet .mp-scroll svg");
  const circ = (c) => { const b = c.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 }; };
  const box = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, text: el.textContent }; };
  const places = [...svg.querySelectorAll(":scope > .pl, :scope > .lv")].map((g) => { const cs = g.querySelectorAll(":scope > circle"), lamp = g.classList.contains("lv") || g.classList.contains("coming"); return { n: "level " + g.dataset.n, ...circ(lamp ? cs[0] : cs[1]), label: box(g.querySelector(".nm")) }; });
  const stops = [...svg.querySelectorAll(":scope > .bs")].map((g) => ({ n: "stop " + g.dataset.kind, kind: g.dataset.kind, open: g.classList.contains("open"), sel: g.classList.contains("sel"), pick: g.dataset.nav === "pick", ...circ(g.querySelector(".ring")), label: box(g.querySelector(".nm")) }));
  return { places, stops, sel: __vad.UI.mapSel, hand: document.getElementById("mp-hand")?.textContent || "" };
});

test("E2E: the stops on map 1 are drawn clear of the places, shut then open, picked by mouse, arrows and piano, and played; a won stop is marked beaten and the levels stay where they were", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size);
      // shut while level 15 is still to win: drawn, but not to be picked
      await setRun(page, 14);
      await page.evaluate(() => __vad.UI.openMap(901));
      await page.waitForSelector('#map.show #map-sheet .mp-scroll[data-page="0"] svg .bs');
      let M = await sheetNow(page);
      assert.equal(M.stops.length, 5, tag);
      assert.ok(M.stops.every((s) => !s.open && !s.pick), `${tag}: shut`);
      assert.equal(M.sel, 15, `${tag}: a shut stop cannot be opened onto`);
      assert.ok(!(await page.evaluate(() => __vad.nav.items().some((el) => el.classList.contains("bs")))), `${tag}: the arrows pass the shut stops by`);
      // open
      await setRun(page, 15);
      await page.evaluate(() => __vad.UI.openMap(15));
      await page.waitForTimeout(300);
      M = await sheetNow(page);
      assert.ok(M.stops.every((s) => s.open && s.pick), `${tag}: open once level 15 is won`);
      // (with level 15 picked, against the other stops only; each stop picked, against the tabs, the bar and the hat,
      // on every screen: street_maps_test.mjs, "whole and readable when picked")
      const all = [...M.places, ...M.stops];
      for (const A of M.stops) {
        for (const B of all) if (B !== A) assert.ok(Math.hypot(A.x - B.x, A.y - B.y) >= A.r + B.r, `${tag}: ${A.n} overlaps ${B.n}`);
        const hit = (L, c) => { const nx = Math.max(L.l, Math.min(c.x, L.r)), ny = Math.max(L.t, Math.min(c.y, L.b)); return Math.hypot(nx - c.x, ny - c.y) < c.r; };
        for (const B of all) if (B !== A) assert.ok(!hit(A.label, B), `${tag}: the name "${A.label.text}" runs into ${B.n}`);
        for (const B of all) if (B !== A && B.label) assert.ok(A.label.r <= B.label.l || B.label.r <= A.label.l || A.label.b <= B.label.t || B.label.b <= A.label.t, `${tag}: the names "${A.label.text}" and "${B.label.text}" overlap`);
        for (const B of M.places) assert.ok(!hit(B.label, A), `${tag}: the name "${B.label.text}" runs into ${A.n}`);
      }
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }

    const { ctx, page, errors } = await boot(browser, url, { width: 1440, height: 900 });
    await setRun(page, 15);
    // the mouse: once picks, twice plays
    await page.evaluate(() => __vad.UI.openMap(15));
    await page.waitForSelector('#map.show #map-sheet .bs.open[data-n="904"]');
    await page.click('#map-sheet .bs[data-n="904"]');
    let M = await sheetNow(page);
    assert.equal(M.sel, 904);
    assert.match(M.hand, /Boss stop/);
    await page.click('#map-sheet .bs[data-n="904"]');
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 904, null, { timeout: 10000 });
    assert.ok(await page.evaluate(() => !!document.querySelector('#hud-level svg[aria-label="Boss stop"]')), "a crown, not a number");
    // won: marked beaten; the levels he has won and the one he reached stay as they were
    // (he walks on to each wave; each foe falls once it is fighting, the Countess once she has come in)
    await page.evaluate(() => { const V = __vad; window.__win = setInterval(() => { const g = V.G.game; if (!g || g.level !== 904) return; V.core.move(g, "right", g.phase === "between", "test"); if (g.phase === "fight") for (const e of g.enemies) if (e.hp > 0 && !e.safe && (!e.K.boss || e.boss?.state === "fight")) V.core.harm(g, e, 1e5, "fire"); }, 100); });
    await page.waitForFunction(() => (__vad.run.bosses || []).includes(904), null, { timeout: 60000 });
    await page.evaluate(() => clearInterval(window.__win));
    const after = await page.evaluate(() => ({ bosses: __vad.run.bosses, won: __vad.run.won, reached: __vad.run.reached }));
    assert.deepEqual(after.bosses, [904]);
    assert.equal(after.reached, 16, "the next numbered level is still 16");
    assert.deepEqual(after.won, Array.from({ length: 15 }, (_, i) => i + 1));
    // the arrows: from level 15, along the map to a stop, Enter plays it
    await page.evaluate(() => __vad.UI.openMap(15));
    await page.waitForSelector('#map.show #map-sheet .bs[data-n="904"]');
    await page.waitForTimeout(800);
    let at = 15;
    for (const key of ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]) {
      if (isStop(at)) break;
      await page.keyboard.press(key); await page.waitForTimeout(80);
      at = (await sheetNow(page)).sel;
    }
    assert.ok(isStop(at), `the arrows reach a stop (${at})`);
    assert.ok(await page.evaluate(() => !!document.querySelector("#map-sheet .bs.sel")), "drawn picked");
    await page.keyboard.press("Enter");
    await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, at, { timeout: 10000 });
    // the piano: its moving keys walk the stops, middle C plays the one picked
    await page.evaluate(() => __vad.UI.openMap(905));
    await page.waitForSelector('#map.show #map-sheet .bs.sel[data-n="905"]');
    assert.equal((await sheetNow(page)).sel, 905, "a stop can be opened onto");
    const mv = await page.evaluate(() => __vad.CONFIG.hands.r.move);
    await page.waitForTimeout(800);
    let pianoAt = 905;
    for (const k of [mv.left, mv.left, mv.right, mv.right, mv.right]) {
      await page.evaluate((k) => { __vad.press(k); __vad.lift(k); }, k);
      await page.waitForTimeout(90);
      pianoAt = (await sheetNow(page)).sel;
      if (isStop(pianoAt) && pianoAt !== 905) break;
    }
    if (!isStop(pianoAt)) {
      // walked onto a level: back to a stop the same way
      for (let i = 0; i < 6 && !isStop(pianoAt); i++) { await page.evaluate((k) => { __vad.press(k); __vad.lift(k); }, mv.right); await page.waitForTimeout(90); pianoAt = (await sheetNow(page)).sel; }
    }
    assert.ok(isStop(pianoAt), `the piano's keys reach a stop (${pianoAt})`);
    await page.waitForTimeout(750);
    await page.evaluate(() => { __vad.press(60); __vad.lift(60); });
    await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, pianoAt, { timeout: 10000 });
    assert.deepEqual(errors, [], "no errors");
    await ctx.close();

    // each of the seven, drawn and fighting in the real game, with nothing on the console
    const B = await boot(browser, url, { width: 1440, height: 900 }, "?level=40&kit=1&seed=5");
    for (const [n, kind] of Object.entries(WHERE)) {
      const seenFight = await B.page.evaluate(async ([n, kind]) => {
        const V = __vad, L = V.CONFIG.levels.find((l) => l.n === n) || V.CONFIG.stops.find((l) => l.n === n);
        L.waves = [L.waves[L.waves.length - 1]];                       // straight to him (this page plays nothing else)
        V.play(n);
        const t0 = performance.now();
        let warned = false, fight = false;
        while (performance.now() - t0 < 14000) {
          await new Promise((r) => setTimeout(r, 100));
          const g = V.G.game, b = g && g.enemies.find((e) => e.kind === kind);
          if (g) g.wizard.hp = g.wizard.maxHp;
          if (b?.boss?.state === "fight") fight = true;
          if (b?.boss?.warn?.length || g?.spells.some((s) => s.fly === "wall")) warned = true;
          if (fight && warned) break;
        }
        return { fight, warned };
      }, [+n, kind]);
      assert.ok(seenFight.fight, `${kind}: comes in and fights`);
      assert.ok(seenFight.warned, `${kind}: marks where its blows will land`);
    }
    assert.deepEqual(B.errors, [], "no errors while the seven fight");
    await B.ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
