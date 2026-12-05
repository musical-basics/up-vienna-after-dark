// Für Elise, twenty levels (Lionel, Dec 5 2026: "can we add another 9 levels to Furlease and just make the boss levels
// level 10 and level 20? Whatever is level 10 right now, make that level 11"). The Music Box moved from 11 to 10, the
// Last Lantern from 10 to 11, and 12 to 19 and a new boss at 20, the Cuckoo Clock, came after them. Here: the twenty and
// their two bosses, exactly at 10 and 20; every recruitment's phrases; the fair player of tools/level_balance.mjs through
// all twenty; a run kept from before (10 and 11 the other way round) numbered as they are now, once, on this browser and
// on the account, every character's; and in the browser the forest map's two pages and their tabs, at 1440x900 and on a
// phone, an old run's map, every name in the phone's title bar, and 11 to 20 played to the end.
// (1 to 10 in the browser, and the rules of each level and of both bosses: tests/elise_play_test.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { campaignOf } from "../web/js/campaigns.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import * as core from "../web/js/core.js";
import * as camp from "../web/js/campaign.js";
import { recruitSource, shortEnough, createConversion } from "../web/js/convert.js";
import { createSaves, charsOf, keyOf, mergeStores } from "../web/js/saves.js";
import { CAMPAIGNS, STOPS, PAGES, pageOfStop } from "../web/js/elise.js";
import { loadElise, levelReport } from "../tools/level_balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (f) => JSON.parse(fs.readFileSync(path.join(WEB, f), "utf8"));
const LEVELS = compileLevels(CONFIG, read("data/elise-levels.json"), read("attack/partials.json"), settingsOf(read("data/settings.json")));
const cfg = { ...CONFIG, levels: LEVELS };
const byN = (n) => LEVELS.find((l) => l.n === n);
const upTo = (n) => Array.from({ length: n }, (_, i) => i + 1);
const copy = (o) => JSON.parse(JSON.stringify(o));

/* ------------------------------------------------------------------------------------------- the twenty -- */
test("Für Elise has twenty levels, the bosses exactly at 10 (the Music Box) and 20 (the Cuckoo Clock)", () => {
  assert.deepEqual(LEVELS.map((l) => l.n), upTo(20));
  assert.deepEqual(LEVELS.filter((l) => l.boss).map((l) => l.n), [10, 20], "a boss at 10 and at 20, and nowhere else");
  const kinds = (n) => byN(n).waves.flatMap((w) => w.foes.map((f) => f.kind));
  assert.deepEqual(kinds(10), ["musicbox"]);
  assert.deepEqual(kinds(20), ["cuckoo"]);
  assert.equal(byN(10).name, "The Music Box Clearing");
  assert.equal(byN(11).name, "The Last Lantern", "what was 10 is 11");
  for (let n = 1; n <= 20; n++) if (n !== 10 && n !== 20) assert.ok(kinds(n).every((k) => !CONFIG.enemies[k].boss), `level ${n} has no boss`);
  // the forest map has a stop for each, on two pages, a boss at the end of each page
  assert.deepEqual(STOPS.map((s) => s.n), upTo(20));
  assert.deepEqual(PAGES.map((P) => [P.from, P.to]), [[1, 10], [11, 20]]);
  assert.deepEqual(STOPS.filter((s) => s.boss).map((s) => s.n), [10, 20]);
  for (const s of STOPS) assert.equal(pageOfStop(s.n), s.n <= 10 ? 0 : 1);
  for (const s of STOPS) assert.equal(s.name, byN(s.n).name, `stop ${s.n} is named as its level`);
  // every place of the deep wood is drawn (no place falls back to the street) and has its music
  for (const L of LEVELS) {
    assert.ok(CONFIG.ledges.places[L.place] && CONFIG.lamps[L.place], `level ${L.n}: ${L.place} is a place of its own`);
    assert.ok(L.music, `level ${L.n}: has its music`);
  }
});

test("Für Elise's bosses beaten have lines of their own at the head of the page, not Vienna's bells and carousel", () => {
  assert.deepEqual(Object.keys(campaignOf("elise").beaten).map(Number), [10, 20]);
  assert.ok(Object.values(campaignOf("elise").beaten).every((t) => t && !/bells|carousel|fields/.test(t)));
  // and a boss with no line of its own never reads "true is beaten"
  assert.match(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../web/js/game.js"), "utf8"), /typeof L\.boss === "string" \? `\$\{L\.boss\} is beaten` : "The boss is beaten"/);
});

test("Für Elise's Music Box at 10 is the box it was at 11; the Cuckoo Clock at 20 is stronger", () => {
  // the box at 10 is grown as it was when it was 11 (its strength), with the same numbers
  assert.equal(byN(10).strength, 11, "the box keeps the strength it had at 11");
  const at = (n, L = byN(n)) => { const g = core.createGame({ cfg: { ...cfg, levels: LEVELS.map((l) => (l.n === n ? L : l)) }, level: n, seed: 3, wizard: 1 }); return core.spawnOne(g, L.waves[0].foes[0]); };
  const now = at(10), was = at(10, { ...byN(10), strength: undefined, n: 10 }), eleven = core.spawnOne(core.createGame({ cfg: { ...cfg, levels: LEVELS.map((l) => (l.n === 10 ? { ...l, n: 11, strength: undefined } : l.n === 11 ? { ...l, n: 10 } : l)) }, level: 11, seed: 3, wizard: 1 }), byN(10).waves[0].foes[0]);
  assert.equal(now.maxHp, eleven.maxHp, "the same health as at 11");
  assert.equal(now.hit, eleven.hit, "the same hit as at 11");
  assert.ok(now.hit >= was.hit, "(grown as 11, not as 10)");
  const clock = at(20);
  assert.ok(clock.maxHp > now.maxHp * 1.3, `the clock has more to it (${clock.maxHp} against ${now.maxHp})`);
  assert.ok(clock.hit > now.hit, `and hits harder (${clock.hit} against ${now.hit})`);
  assert.ok(CONFIG.boss.cuckoo.phases.every((F, i) => F.every <= CONFIG.boss.musicbox.phases[i].every), "and throws as often or more");
});

test("Für Elise's recruitments: after 5, 11 and 15, each sings a level with three or more phrases short enough; none after a boss", () => {
  const recruits = LEVELS.filter((l) => l.recruit);
  assert.deepEqual(recruits.map((l) => l.n), [5, 11, 15]);
  for (const L of recruits) {
    const named = byN(L.recruit.phrasesOf), short = Object.values(named.set).filter((P) => shortEnough(CONFIG, P));
    assert.ok(named.n < L.n, `${L.n}: names a level before it (${named.n})`);
    assert.ok(short.length >= 3, `${L.n}: level ${named.n} has ${short.length} phrases of ${CONFIG.recruit.most} single notes or fewer`);
    const F = recruitSource(CONFIG, LEVELS, L.n);
    assert.equal(F.n, named.n, `${L.n}: sings level ${named.n}'s`);
    assert.doesNotThrow(() => createConversion({ cfg: CONFIG, phrases: F.set, hand: F.hand, seed: 3, kinds: L.recruit.who }));
    for (const who of L.recruit.who) assert.ok(CONFIG.allies.kinds[who], `${L.n}: ${who} is a soldier`);
  }
  assert.deepEqual(byN(15).recruit.who, ["archer", "knight"], "the deep wood's recruitment brings the stronger two");
});

/* ------------------------------------------------------------------------------------- the fair player -- */
test("balance: a fair player wins each of the twenty, and 12 to 19 are not easy", () => {
  const E = loadElise(), seeds = 4, of = (a, b, beat) => { const out = []; for (let n = a; n <= b; n++) out.push(levelReport(E, n, { seeds, beat })); return out; };
  const fair = of(1, 20, 0.42);
  for (const R of fair) {
    assert.equal(R.wins, seeds, `level ${R.n} (${R.name}): won ${R.wins} of ${seeds}`);
    assert.ok(R.left >= 0.25, `level ${R.n}: health left ${Math.round(R.left * 100)}%`);
  }
  for (const R of fair.filter((R) => R.n >= 12 && R.n <= 19)) assert.ok(R.hurt >= 1 && R.left < 0.95, `level ${R.n} (${R.name}) is no walk: hurt ${R.hurt} times, ${Math.round(R.left * 100)}% left`);
  assert.equal(fair[9].boss, "musicbox"); assert.equal(fair[19].boss, "cuckoo");
  // a slower player, a key every 0.6 s: the deep wood leaves him less health than the forest path
  const sum = (rs) => ({ wins: rs.reduce((s, r) => s + r.wins, 0), left: rs.reduce((s, r) => s + r.left, 0) / rs.length });
  const a = sum(of(1, 10, 0.6)), b = sum(of(11, 20, 0.6));
  assert.ok(b.wins >= 10 * seeds * 0.8, `11 to 20 stay winnable (${b.wins} of ${10 * seeds})`);
  assert.ok(b.left < a.left - 0.15, `less health left on 11 to 20 (${Math.round(b.left * 100)}% against ${Math.round(a.left * 100)}%)`);
});

/* ------------------------------------------------------------------------------- a run kept from before -- */
// a run as the game kept it before the twenty: no `forest`, its 10 the Last Lantern and its 11 the Music Box
const before = (o = {}) => { const r = camp.newRun(5); delete r.forest; return copy({ ...r, ...o }); };
const revived = (r) => camp.revive(copy(r), cfg, "elise");
const winOf = (run, n) => camp.afterLevel(cfg, run, n, { won: true, xp: { ...run.xp }, allies: [], staff: 0, gold: { total: 10 }, accuracy: 0.9, time: 100, bag: run.bag });

test("a Für Elise run from before: one that never reached 10 is as it was", () => {
  const old = before({ won: upTo(8), reached: 9, best: { 3: { acc: 0.8, time: 50 } }, todo: ["cards:8"], offers: { 8: ["fire"] }, picked: [[7, "fire"]], recruited: { 5: 2 } });
  const r = revived(old);
  for (const k of ["won", "reached", "best", "todo", "offers", "picked", "recruited"]) assert.deepEqual(r[k], old[k], k);
  assert.equal(r.forest, camp.FOREST);
});

test("a Für Elise run from before that had reached the Last Lantern (old 10): the box is next, at 10", () => {
  const r = revived(before({ won: upTo(9), reached: 10 }));
  assert.deepEqual(r.won, upTo(9));
  assert.equal(r.reached, 10, "the Music Box is open, and what he plays next");
  assert.equal(byN(r.reached).name, "The Music Box Clearing");
});

test("a Für Elise run from before that won the Last Lantern but not the box: 11 is won, the box at 10 is open and next, 12 waits for it", () => {
  const old = before({
    won: upTo(10), reached: 11, best: { 9: { acc: 0.7, time: 80 }, 10: { acc: 0.9, time: 100 } }, todo: ["cards:10", "recruit:10"],
    offers: { 10: ["fire", "hardy", "bird"] }, picked: [[9, "fire"], [10, "hardy"]], recruited: { 5: 2, 10: 2 }, gold: 140,
  });
  const r = revived(old);
  assert.deepEqual([...r.won].sort((a, b) => a - b), [...upTo(9), 11], "the Last Lantern he won is won, as 11");
  assert.equal(r.won.length, old.won.length, "nothing he won is lost");
  assert.equal(r.reached, 10, "the box is open, and next");
  assert.deepEqual(r.best, { 9: old.best[9], 11: old.best[10] }, "his best on the Last Lantern goes with it");
  assert.deepEqual(r.todo, ["cards:11", "recruit:11"], "its cards and its recruitment, still to do, with it");
  assert.deepEqual(r.offers, { 11: old.offers[10] });
  assert.deepEqual(r.picked, [[9, "fire"], [11, "hardy"]]);
  assert.deepEqual(r.recruited, { 5: 2, 11: 2 });
  assert.equal(r.gold, 140);
  // the cards still to pick are the Last Lantern's, and they can be picked
  assert.ok(camp.pick(cfg, r, 11, "hardy"), "its cards are picked as 11's");
  // he beats the box: 12 is open (the Last Lantern is won already)
  winOf(r, 10);
  assert.ok(r.won.includes(10) && r.won.includes(11));
  assert.equal(r.reached, 12, "the box won, the road goes on at 12");
  assert.equal(revived(r).reached, 12, "and stays so, read again");
});

test("a Für Elise run from before that beat the box (old 11): both won, 12 open", () => {
  const r = revived(before({ won: upTo(11), reached: 11, best: { 10: { acc: 0.9, time: 1 }, 11: { acc: 0.5, time: 2 } }, picked: [[10, "a"], [11, "b"]], todo: ["cards:11"], offers: { 11: ["x"] } }));
  assert.deepEqual([...r.won].sort((a, b) => a - b), upTo(11));
  assert.equal(r.reached, 12);
  assert.deepEqual(r.best, { 10: { acc: 0.5, time: 2 }, 11: { acc: 0.9, time: 1 } }, "each best goes with its level");
  assert.deepEqual(r.picked, [[11, "a"], [10, "b"]]);
  assert.deepEqual(r.todo, ["cards:10"], "the box's cards, still to pick, are 10's now");
  assert.deepEqual(r.offers, { 10: ["x"] });
});

test("a Für Elise run is numbered anew once: read twice, or saved and read again, it never swaps back; a run made now never swaps", () => {
  const old = before({ won: upTo(10), reached: 11, best: { 10: { acc: 0.9, time: 1 } }, recruited: { 10: 2 } });
  const once = revived(old), twice = revived(once), thrice = revived(twice);
  assert.deepEqual(twice, once); assert.deepEqual(thrice, once);
  // a run begun now plays 10 and 11 in the new order: they stay as they are
  const fresh = camp.newRun(4);
  assert.equal(fresh.forest, camp.FOREST);
  fresh.won = upTo(11); fresh.reached = 12; fresh.best = { 10: { acc: 1, time: 1 } };
  const back = revived(fresh);
  assert.deepEqual(back.won, upTo(11)); assert.deepEqual(back.best, { 10: { acc: 1, time: 1 } });
  // a new campaign keeps it so
  assert.equal(camp.again(back, 9).forest, camp.FOREST);
  // Vienna's runs are never touched: its 10 and 11 are its own
  const v = { ...camp.newRun(3), won: upTo(10), reached: 11, best: { 10: { acc: 1, time: 1 } } };
  delete v.forest;
  const vb = camp.revive(copy(v), { ...CONFIG, levels: LEVELS }, "vienna");
  assert.deepEqual(vb.won, upTo(10)); assert.deepEqual(vb.best, { 10: { acc: 1, time: 1 } });
});

// this browser and the account, with a server of the test's own (nothing leaves this process), as tests/saves_test.mjs has it
function world(uid = null, db = new Map()) {
  const store = new Map();
  const w = {
    store, db,
    storage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    account: { uid, token: async () => (w.account.uid ? `tok-${w.account.uid}` : null) },
    async fetch(url, opts) {
      const fn = url.split("/rpc/")[1], who = opts.headers.Authorization.replace("Bearer tok-", ""), body = JSON.parse(opts.body);
      const answer = (data) => ({ ok: true, status: 200, text: async () => JSON.stringify(data) });
      if (fn === "vad_saves_mine") { const out = {}; for (const [k, v] of db) { const [u, c] = k.split("|"); if (u === who) out[c] = { run: v }; } return answer(out); }
      const k = `${who}|${body.p_campaign}`, old = db.get(k), n = (x) => (typeof x === "number" ? x : 0);
      const takes = !old || (!body.p_only_new && (n(body.p_run.began) > n(old.began) || (n(body.p_run.began) === n(old.began) && (body.p_run.won.length > old.won.length || (body.p_run.won.length === old.won.length && n(body.p_run.at) >= n(old.at))))));
      if (takes) db.set(k, body.p_run);
      return answer({ kept: takes, run: takes ? body.p_run : old });
    },
  };
  w.saves = createSaves({ campaigns: CAMPAIGNS, account: w.account, storage: w.storage, fetch: (u, o) => w.fetch(u, o), url: "https://db.test", anon: "anon", wait: 5, retry: 30, ...charsOf(CONFIG.wizards) });
  w.saves.setOwner(uid);
  // what game.js does: readRun is revive(saves.read(campaign, wizard), CONFIG, campaign)
  w.readRun = (n) => camp.revive(w.saves.read("elise", n), cfg, "elise");
  return w;
}
const storeOf = (chars, current) => ({ v: 1, chars, current, won: Object.entries(chars).flatMap(([id, r]) => r.won.map((n) => `${id}:${n}`)), began: 0, at: 5 });

test("every character's Für Elise run from before is numbered anew on this browser, and stays so saved", () => {
  const w = world();
  const edward = before({ wizard: 1, won: upTo(10), reached: 11, best: { 10: { acc: 0.9, time: 1 } }, at: 4 });
  const holunder = before({ wizard: 2, won: upTo(11), reached: 11, best: { 11: { acc: 0.4, time: 9 } }, at: 5 });
  const docht = before({ wizard: 3, won: upTo(4), reached: 5, at: 3 });
  w.store.set(keyOf(CAMPAIGNS.elise.runKey + "-chars", null), JSON.stringify(storeOf({ edward, holunder, docht }, "holunder")));
  const e = w.readRun(1), h = w.readRun(2), d = w.readRun(3);
  assert.deepEqual([e.reached, [...e.won].sort((a, b) => a - b)], [10, [...upTo(9), 11]], "Edward: the box next, the Last Lantern won");
  assert.deepEqual(e.best, { 11: { acc: 0.9, time: 1 } });
  assert.deepEqual([h.reached, [...h.won].sort((a, b) => a - b)], [12, upTo(11)], "Holunder: both won, 12 open");
  assert.deepEqual(h.best, { 10: { acc: 0.4, time: 9 } });
  assert.deepEqual([d.reached, d.won], [5, upTo(4)], "Docht: as he was");
  // the game saves Edward's (numbered anew) and reads every one again: nobody swaps back
  w.saves.write("elise", e);
  assert.deepEqual(w.readRun(1).won, e.won); assert.equal(w.readRun(1).reached, 10);
  assert.deepEqual(w.readRun(2).won, h.won, "the others, still kept the old way, are numbered anew on every read, the same each time");
  // and the old single run, from before the characters, the same once it moves into the store
  const g = world();
  g.store.set(keyOf(CAMPAIGNS.elise.runKey, null), JSON.stringify(before({ wizard: 1, won: upTo(10), reached: 11 })));
  assert.deepEqual([g.readRun(1).reached, [...g.readRun(1).won].sort((a, b) => a - b)], [10, [...upTo(9), 11]]);
});

test("an account's Für Elise run from before is numbered anew when it comes down, and goes back up numbered anew, once", async () => {
  const db = new Map([["user_A|elise", storeOf({ edward: before({ wizard: 1, won: upTo(10), reached: 11, at: 7 }) }, "edward")]]);
  const w = world("user_A", db);
  await w.saves.sync();
  const r = w.readRun(1);
  assert.deepEqual([r.reached, [...r.won].sort((a, b) => a - b)], [10, [...upTo(9), 11]]);
  // he beats the box on this browser: saved here and sent
  winOf(r, 10);
  w.saves.write("elise", r);
  await w.saves.flush();
  const up = db.get("user_A|elise").chars.edward;
  assert.equal(up.forest, camp.FOREST, "the account has it numbered anew");
  assert.deepEqual([...up.won].sort((a, b) => a - b), upTo(11));
  // another browser of his, which had the old copy: the account's is further, and it is read as it is
  const other = world("user_A", db);
  other.store.set(keyOf(CAMPAIGNS.elise.runKey + "-chars", "user_A"), JSON.stringify(storeOf({ edward: before({ wizard: 1, won: upTo(10), reached: 11, at: 7 }) }, "edward")));
  await other.saves.sync();
  const there = other.readRun(1);
  assert.equal(there.reached, 12); assert.deepEqual([...there.won].sort((a, b) => a - b), upTo(11));
  // and the two copies merged, either way round, are one whole run, never half of each
  const merged = mergeStores(storeOf({ edward: before({ wizard: 1, won: upTo(10), reached: 11, at: 7 }) }, "edward"), db.get("user_A|elise"));
  assert.equal(merged.chars.edward.forest, camp.FOREST);
});

/* ------------------------------------------------------------------------------------------ in the browser -- */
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
    try { if ((await fetch(url)).ok) return { child, url }; } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}
async function boot(browser, url, size, seed = null) {
  const phone = size.width < 600;
  const ctx = await browser.newContext({ viewport: size, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem("vad-analytics", "off"); } catch { /* no storage */ } });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
  await page.goto(`${url}index.html?campaign=elise`);
  if (seed) { await page.evaluate((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, seed); await page.goto(`${url}index.html?campaign=elise`); }
  await page.waitForFunction(() => window.__vad && document.getElementById("loading").classList.contains("gone"), null, { timeout: 60000 });
  await page.evaluate(() => { __vad.opt.taught = { r: true, l: true }; });
  return { ctx, page, errors };
}
const mapState = (page) => page.evaluate(() => {
  const sheet = document.getElementById("map-sheet"), r = (el) => el && el.getBoundingClientRect();
  const wood = sheet.querySelector(":scope > .fm-scroll") || sheet.querySelector(":scope > svg"), tabs = sheet.querySelector(".fm-tabs");
  const nm = [...sheet.querySelectorAll(".fm-stop .nm")].map((t) => r(t).height);
  return {
    page: +sheet.dataset.page, sel: __vad.UI.mapSel,
    stops: [...sheet.querySelectorAll(".fm-stop")].map((g) => +g.dataset.stop),
    open: [...sheet.querySelectorAll(".fm-stop.open")].map((g) => +g.dataset.stop),
    won: [...sheet.querySelectorAll(".fm-stop")].filter((g) => g.querySelector('path[d^="M-5 0l3.5"]')).map((g) => +g.dataset.stop),
    boss: [...sheet.querySelectorAll(".fm-stop.boss")].map((g) => +g.dataset.stop),
    bossWord: [...sheet.querySelectorAll(".fm-stop.boss .fm-boss")].length,
    tabs: [...sheet.querySelectorAll(".fm-tabs .mp-tab")].map((b) => ({ text: b.textContent, on: b.classList.contains("on"), locked: b.disabled })),
    name: sheet.querySelector(".mp-mapname")?.textContent,
    tabsBottom: r(tabs).bottom, woodTop: r(wood).top, woodH: r(wood).height, sheetBottom: r(sheet).bottom,
    smallest: Math.min(...nm), scrolls: wood.scrollWidth > wood.clientWidth + 1, inside: [...sheet.querySelectorAll(".fm-stop")].every((g) => { const b = r(g), W = r(wood); return b.left >= W.left - wood.scrollLeft - 2 && b.right <= W.left - wood.scrollLeft + wood.scrollWidth + 2; }),
    hand: document.getElementById("mp-hand").textContent, title: document.getElementById("mp-name").textContent,
  };
});

test("E2E: the forest map's two pages, with tabs, at 1440x900 and on a phone held upright (390x844): ten stops each, the bosses marked, readable", { timeout: 300000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size), phone = size.width < 600;
      // part way along the first page: the second is locked
      await page.evaluate(() => { __vad.run = { ...__vad.run, reached: 4, won: [1, 2, 3] }; __vad.UI.openMap(4); });
      await page.waitForSelector('#map-sheet[data-map="forest"] .fm-stop.sel[data-stop="4"]');
      let M = await mapState(page);
      assert.deepEqual(M.stops, upTo(10), `${tag}: the first page has 1 to 10`);
      assert.deepEqual(M.boss, [10], `${tag}: the Music Box's stop is the boss's`);
      assert.equal(M.bossWord, 1, `${tag}: and says so`);
      assert.deepEqual(M.tabs, [{ text: "1 to 10", on: true, locked: false }, { text: "11 to 20", on: false, locked: true }], `${tag}: the tabs`);
      assert.match(M.name, /Forest map 1\s*The Forest Path/);
      assert.ok(M.woodTop >= M.tabsBottom - 1, `${tag}: the wood is below the tabs, not under them (${M.woodTop} against ${M.tabsBottom})`);
      assert.ok(M.smallest >= 10, `${tag}: the stops' names are big enough to read (${M.smallest.toFixed(1)} px)`);
      assert.ok(M.inside, `${tag}: every stop is on the map, or scrolled to`);
      if (phone) assert.ok(M.scrolls && M.woodH >= 300, `${tag}: on a phone the wood is near, and scrolls (${M.woodH} high)`);
      // the locked tab does nothing
      await page.evaluate(() => document.querySelector('#map-sheet .mp-tab[data-page="1"]').click());
      assert.equal((await mapState(page)).page, 0);
      // the whole way walked: the second page opens by its tab, the Cuckoo Clock at its end
      await page.evaluate(() => { __vad.run = { ...__vad.run, reached: 20, won: Array.from({ length: 19 }, (_, i) => i + 1) }; __vad.UI.openMap(3); });
      await page.waitForSelector('#map-sheet[data-map="forest"] .fm-stop.sel[data-stop="3"]');
      await page.click('#map-sheet .mp-tab[data-page="1"]');
      await page.waitForSelector('#map-sheet[data-page="1"] .fm-stop.sel[data-stop="20"]');
      M = await mapState(page);
      assert.deepEqual(M.stops, Array.from({ length: 10 }, (_, i) => i + 11), `${tag}: the second page has 11 to 20`);
      assert.deepEqual(M.open, M.stops, `${tag}: all open`);
      assert.deepEqual(M.won, upTo(19).filter((n) => n > 10), `${tag}: 11 to 19 won`);
      assert.deepEqual(M.boss, [20], `${tag}: the Cuckoo Clock's stop is the boss's`);
      assert.deepEqual(M.tabs.map((t) => [t.on, t.locked]), [[false, false], [true, false]]);
      assert.match(M.name, /Forest map 2\s*The Deep Wood/);
      assert.match(M.title, /Cuckoo Clock Glade/); assert.match(M.hand, /Level 20, both hands, .*the boss/);
      assert.ok(M.woodTop >= M.tabsBottom - 1 && M.smallest >= 10 && M.inside, `${tag}: page 2 reads as page 1 does`);
      // picking a stop on it, by the mouse; and the keys walk it
      await page.click('#map-sheet .fm-stop[data-stop="15"]');
      assert.equal(await page.evaluate(() => __vad.UI.mapSel), 15);
      assert.match(await page.textContent("#mp-name"), /Moonlit Tarn/);
      await page.keyboard.press("ArrowLeft");
      assert.ok(await page.evaluate(() => __vad.UI.mapSel !== 15 && __vad.UI.mapSel > 10), "the arrows walk the second page");
      // and back to the first by its tab
      await page.click('#map-sheet .mp-tab[data-page="0"]');
      await page.waitForSelector('#map-sheet[data-page="0"] .fm-stop.sel');
      assert.deepEqual((await mapState(page)).stops, upTo(10));
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: an old Für Elise run (old 10 won, the box not) opens with the box open and chosen, the Last Lantern won, 12 shut", { timeout: 120000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const old = before({ wizard: 1, won: upTo(10), reached: 11, best: { 10: { acc: 0.9, time: 100 } }, gold: 77, at: 10 });
    const seed = { [CAMPAIGNS.elise.runKey + "-chars"]: JSON.stringify(storeOf({ edward: old }, "edward")) };
    const { ctx, page, errors } = await boot(browser, url, { width: 1440, height: 900 }, seed);
    const run = await page.evaluate(() => ({ won: __vad.run.won, reached: __vad.run.reached, best: Object.keys(__vad.run.best), gold: __vad.run.gold, forest: __vad.run.forest }));
    assert.deepEqual([...run.won].sort((a, b) => a - b), [...upTo(9), 11]);
    assert.equal(run.reached, 10); assert.deepEqual(run.best, ["11"]); assert.equal(run.gold, 77);
    await page.evaluate(() => __vad.UI.openMap(__vad.run.reached));
    await page.waitForSelector('#map-sheet[data-map="forest"] .fm-stop.sel[data-stop="10"]');
    const M = await mapState(page);
    assert.ok(M.open.includes(10), "the box is open");
    assert.equal(M.sel, 10, "and chosen");
    assert.deepEqual(M.tabs.map((t) => t.locked), [false, false], "the deep wood's tab is open: the Last Lantern is won");
    await page.click('#map-sheet .mp-tab[data-page="1"]');
    await page.waitForSelector('#map-sheet[data-page="1"] .fm-stop.sel[data-stop="11"]');
    const D = await mapState(page);
    assert.deepEqual(D.open, [11], "the Last Lantern is open (won); 12 waits for the box");
    assert.deepEqual(D.won, [11]);
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: every Für Elise level's name fits the play screen's title bar on a phone (390x844 and 375x667)", { timeout: 300000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size), cut = [];
      for (const L of LEVELS) {
        await page.evaluate((n) => __vad.play(n, { chest: false }), L.n);
        await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, L.n, { timeout: 15000 });
        const t = await page.evaluate(() => { const el = document.querySelector("#hud .lvl"); return { w: el.scrollWidth, room: el.clientWidth, text: document.getElementById("hud-level").textContent }; });
        if (t.w > t.room) cut.push(`${L.n} ${L.name} (${t.w} of ${t.room})`);
        await page.evaluate(() => __vad.toTitle());
      }
      assert.deepEqual(cut, [], `${tag}: names cut short with an ellipsis`);
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: Für Elise 11 to 20 played to the end in the page, each in its own place, the Cuckoo Clock beaten", { timeout: 900000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const { ctx, page, errors } = await boot(browser, url, { width: 1440, height: 900 });
    for (let level = 11; level <= 20; level++) {
      await page.evaluate((level) => { __vad.G.speed = 3; __vad.play(level, { chest: false }); }, level);
      await page.waitForFunction((level) => __vad.G.screen === "play" && __vad.G.game?.level === level, level, { timeout: 15000 });
      assert.equal(await page.evaluate(() => __vad.G.place), byN(level).place, `level ${level} is in its forest place`);
      // a player in the page who knows the music; his health kept up (the balance is the fair player's, above). Before
      // a boss he steps off a thrown note's line and out of a cone's ring
      await page.evaluate(() => {
        const v = window.__vad, S = (window.__drive = { hands: [], phase: null, killed: 0, total: 0, cones: 0, boss: null });
        S.timer = setInterval(() => {
          const G = v.G, g = G.game;
          if (!g) return;
          S.phase = g.phase; S.killed = g.stats.killed; S.total = g.stats.total;
          if (S.hands.at(-1) !== g.hand) S.hands.push(g.hand);
          if (g.phase === "won" || g.phase === "lost") return;
          g.wizard.hp = g.wizard.maxHp;
          if (G.handSwitchOpen) { if (performance.now() - G.handSwitchOpen > 450) { v.press(60, 0.7, "midi"); v.lift(60); } return; }
          if (S.held != null) { if (performance.now() > S.heldTill) { v.lift(S.held); S.held = null; } return; }
          const w = g.wizard, E = g.enemies.find((e) => e.K.boss && e.hp > 0), B = E?.boss;
          if (E) S.boss = E.kind;
          if (B && B.tunes) {
            const lines = [...B.lanes, ...B.tunes.filter((s) => (s.x - w.x) * s.dir < 0 && Math.abs(s.x - w.x) < 500).map((s) => s.z)];
            const rings = (B.warn || []).filter((Z) => Z.kind === "cone" && Math.abs(Z.x - w.x) < Z.near + 30);
            const bad = (z) => lines.filter((q) => Math.abs(q - z) < 0.2).length + 2 * rings.filter((Z) => Math.abs(Z.z - z) < Z.depth + 0.06).length;
            if (bad(w.z)) {
              const free = [0.2, 0.5, 0.8].map((z) => ({ z, bad: bad(z) })).sort((a, b) => a.bad - b.bad || Math.abs(a.z - w.z) - Math.abs(b.z - w.z))[0];
              if (Math.abs(free.z - w.z) > 0.05) { S.held = g.H.move[free.z < w.z ? "up" : "down"]; S.heldTill = performance.now() + 130; v.press(S.held, 0.7, "midi"); return; }
            }
          }
          const n = v.want;
          if (n != null) { v.press(n, 0.7, "midi"); v.lift(n); }
        }, 60);
      });
      await page.waitForFunction(() => /won|lost/.test(window.__drive.phase || ""), null, { timeout: 300000 });
      const end = await page.evaluate(() => { clearInterval(window.__drive.timer); return window.__drive; });
      assert.equal(end.phase, "won", `level ${level}: won`);
      assert.equal(end.killed, end.total, `level ${level}: every creature`);
      if (level === 20) { assert.equal(end.boss, "cuckoo", "the Cuckoo Clock came"); assert.ok(end.hands.length >= 2, `the Cuckoo Clock turns hands (${end.hands.join(" then ")})`); }
      else assert.equal(end.hands.length, [11, 18, 19].includes(level) ? 2 : 1, `level ${level}: hands ${end.hands.join(" then ")}`);
      await page.waitForTimeout(400);
      await page.evaluate(() => { __vad.G.speed = 1; __vad.toTitle(); });
    }
    assert.deepEqual(errors, [], "no console errors");
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
