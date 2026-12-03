import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The domain's 30-minute play clock in Vienna After Dark (2026-12-03, Lionel's open door).
//
// Under app.ultimatepianist.com/vienna-after-dark/ the game loads the main game's clock and wall (/js/playclock.js and
// /js/playwall.js, piano-game's files). Its own rules, from Lionel's plan:
//   - the clock counts only while a level is being played (not paused, not the result, not a menu, the map, the shop);
//     everything but play is "hold" to the clock, which is what keeps the wall from coming up by itself over the cards,
//     the map or the shop after the last result (its "end" door), when the game's menus are not the wall's to close;
//   - a level in hand always finishes, and its result is read: nothing comes over it;
//   - the wall shows at the next door that starts a level (play, restart, play again, try again);
//   - menus, the shop, the map and the settings stay open;
//   - there is no price anywhere;
//   - on the game's own address, or when the main game's files are not there, nothing is counted and nothing is asked.
//
// The browser is a real Chrome. This test serves Vienna under /vienna-after-dark/ and piano-game's web/ at the root
// (that is where the clock lives on the real domain), from the checkout beside this repository (PIANO_GAME=<folder>
// to say where). Nothing off this machine is reached and nothing is written anywhere: every other request is refused.

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const VIENNA = path.join(ROOT, "web");
const MAIN = process.env.PIANO_GAME ? path.resolve(process.env.PIANO_GAME, "web") : path.resolve(ROOT, "../../piano-game/web");
const HAVE_MAIN = fs.existsSync(path.join(MAIN, "js/playwall.js")) && fs.existsSync(path.join(MAIN, "js/playclock.js"));

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg" };

// `domain`: the game under /vienna-after-dark/ with the main game's files at the root (the real address).
// else: the game at the root of a server of its own (its own Vercel address), where the clock is not.
function serve({ domain }) {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file;
    if (domain) {
      const m = /^\/vienna-after-dark\/(.*)$/.exec(u);
      file = m ? path.join(VIENNA, m[1] || "index.html") : path.join(MAIN, u === "/" ? "index.html" : u);
      if (!m && !/^\/js\/play(wall|clock)\.js$/.test(u)) { res.writeHead(404); return res.end(); }   // only the clock's two files of the main game
    } else file = path.join(VIENNA, u === "/" ? "index.html" : u);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, base: `http://localhost:${server.address().port}` })));
}

const KEY = "playclock-v1";
const MIN = 60e3;
// a run in the middle of the campaign (level 2 is the next), and the two hands already taught, so a level starts at once
const RUN = { v: 1, seed: 42, reached: 2, won: [1], wizard: 1, gold: 100, staff: 0, shoes: 0, xp: { level: 2, have: 0 }, cards: {}, allies: [], nextAlly: 1, fallen: 0, recruited: {}, spent: 0, shop: {}, bought: {}, bag: { mana: 0, health: 0, revive: 0, grenade: 0 }, ghosts: {}, best: {}, falls: 0, todo: [], offers: {}, picked: [] };

async function open(browser, base, where, { g = 0, wall = "on" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${String(e.message || e).slice(0, 200)}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text().slice(0, 200)}`); });
  const asked = [];
  await page.route("**/*", (r) => {
    const u = r.request().url();
    asked.push(u);
    if (u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:")) return r.continue();
    return r.abort();
  });
  await page.addInitScript(({ KEY, g, wall, RUN }) => {
    try {
      if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      localStorage.setItem("up-clock-wall", wall);
      localStorage.setItem(KEY, JSON.stringify({ v: 1, g, gt: 0, last: 0, asked: 1, open: 0, a: {} }));
      localStorage.setItem("vienna-after-dark-run", JSON.stringify(RUN));
      localStorage.setItem("vienna-after-dark-cc", JSON.stringify({ taught: { r: true, l: true } }));
    } catch { /* private mode */ }
  }, { KEY, g, wall, RUN });
  await page.goto(base + where);
  await page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading")?.classList.contains("gone"), null, { timeout: 30000 });
  await page.waitForTimeout(600);
  const d = {
    ctx, page, errors, asked,
    g: () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).g, KEY),
    set: (ms) => page.evaluate(([k, ms]) => { const s = JSON.parse(localStorage.getItem(k)); s.g = ms; localStorage.setItem(k, JSON.stringify(s)); }, [KEY, ms]),
    screen: () => page.evaluate(() => __vad.G.screen),
    wall: () => page.evaluate(() => {
      const w = document.getElementById("up-playwall");
      return w ? { title: w.querySelector("h1").textContent, text: w.textContent, buttons: [...w.querySelectorAll("a,button")].map((x) => x.textContent), hrefs: [...w.querySelectorAll("a")].map((x) => x.getAttribute("href")) } : null;
    }),
    line: () => page.evaluate(() => { const el = document.getElementById("up-playline"); return el && el.style.display !== "none" ? el.textContent : ""; }),
    // a player at the keyboard: the mouse moves, a second at a time
    wiggle: async (n = 4) => { for (let i = 0; i < n; i++) { await page.mouse.move(600 + i, 500); await page.waitForTimeout(1000); } },
    play: (n) => page.evaluate((n) => __vad.play(n), n),
    // the level is won / lost the way the game's own tests do it
    end: (phase) => page.evaluate((phase) => { const g = __vad.G.game; if (phase === "lost") g.wizard.hp = 0; g.phase = phase; g.phaseT = 0; g.out.push({ type: phase === "won" ? "win" : "lose" }); }, phase),
  };
  return d;
}

const DOMAIN = "/vienna-after-dark/";
let browser;
const withBrowser = async (fn) => {
  browser ||= await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  return fn(browser);
};

test("the clock counts a level being played, and nothing else", { skip: !HAVE_MAIN && "piano-game's clock is not beside this checkout" }, async () => {
  const { server, base } = await serve({ domain: true });
  try {
    await withBrowser(async (b) => {
      const d = await open(b, base, DOMAIN);
      assert.equal(await d.screen(), "title");
      await d.wiggle(3);
      assert.equal(await d.g(), 0, "the title counts nothing");
      assert.equal(await d.line(), "");

      await d.play(2);
      assert.equal(await d.screen(), "play");
      await d.wiggle(5);
      const played = await d.g();
      assert.ok(played >= 2000 && played <= 8000, `a level being played counts on the shared clock (${(played / 1000).toFixed(1)} s)`);
      assert.equal(await d.line(), "", "no line this early");

      // paused: in hand, not counted
      await d.page.evaluate(() => __vad.pause());
      assert.equal(await d.screen(), "pause");
      const before = await d.g();
      await d.wiggle(3);
      assert.ok(await d.g() - before < 1000, "paused counts nothing");
      await d.page.evaluate(() => __vad.resume());
      assert.equal(await d.screen(), "play");
      const resumed = await d.g();
      await d.wiggle(3);
      assert.ok(await d.g() - resumed >= 1500, "and playing again counts again");

      // the result on screen is not counted either
      await d.end("lost");
      await d.page.waitForSelector("#result.show", { timeout: 10000 });
      const atResult = await d.g();
      await d.wiggle(3);
      assert.ok(await d.g() - atResult < 1000, "the result counts nothing");

      // a menu, the map and the shop: nothing
      await d.page.evaluate(() => __vad.UI.openMap(2));
      assert.equal(await d.screen(), "map");
      const atMap = await d.g();
      await d.wiggle(3);
      assert.ok(await d.g() - atMap < 1000, "the map counts nothing");
      assert.deepEqual(d.errors, []);
      await d.ctx.close();
    });
  } finally { server.close(); }
});

test("a MIDI note is the page hearing its player (it is no DOM event)", { skip: !HAVE_MAIN && "piano-game's clock is not beside this checkout" }, async () => {
  const { server, base } = await serve({ domain: true });
  try {
    await withBrowser(async (b) => {
      const d = await open(b, base, DOMAIN);
      await d.play(2);
      const heard = await d.page.evaluate(async () => {
        const { playclock } = await import("/js/playclock.js");       // the page's one clock (the module is made once)
        const clock = playclock();
        const orig = clock.touch;
        let n = 0;
        clock.touch = () => { n++; return orig(); };
        __vad.press(60, 0.7, "midi");
        __vad.press(62, 0.7, "midi");
        clock.touch = orig;
        return n;
      });
      assert.equal(heard, 2, "each note touches the clock");
      assert.deepEqual(d.errors, []);
      await d.ctx.close();
    });
  } finally { server.close(); }
});

test("a level started at 29:59 finishes, its result is read, the menus stay open, and the wall comes at the next level", { skip: !HAVE_MAIN && "piano-game's clock is not beside this checkout" }, async () => {
  const { server, base } = await serve({ domain: true });
  try {
    await withBrowser(async (b) => {
      const d = await open(b, base, DOMAIN, { g: 30 * MIN - 1500 });
      assert.equal(await d.wall(), null, "the page itself opens");
      await d.play(2);
      assert.equal(await d.screen(), "play", "29:59: the level starts");
      assert.equal(await d.wall(), null);
      await d.wiggle(4);
      assert.ok(await d.g() >= 30 * MIN, "the thirty minutes pass in the middle of it");
      assert.equal(await d.wall(), null, "time up in the middle: no wall over the level");
      assert.equal(await d.screen(), "play");
      assert.equal(await d.line(), "30 minutes played. You can finish this one.");

      // paused, and its settings: still no wall
      await d.page.evaluate(() => __vad.pause());
      await d.page.waitForTimeout(1500);
      assert.equal(await d.wall(), null, "paused: no wall");
      await d.page.evaluate(() => __vad.resume());

      // the level is won: its result is read, with no wall over it
      await d.end("won");
      await d.page.waitForSelector("#result.show", { timeout: 10000 });
      await d.page.waitForTimeout(2500);
      assert.equal(await d.wall(), null, "the result is read with no wall over it");

      // on from the result: the rewards, the map, the shop, the settings are all open
      await d.page.click("#res-next");
      await d.page.waitForFunction(() => /^(cards|recruit|ghost|shop|map)$/.test(__vad.G.screen));
      await d.page.waitForTimeout(2500);
      assert.equal(await d.wall(), null, `after the result (${await d.screen()}): no wall`);
      await d.page.evaluate(() => __vad.UI.openMap(3));
      await d.page.waitForTimeout(2500);
      assert.equal(await d.screen(), "map");
      assert.equal(await d.wall(), null, "the map is open");
      await d.page.evaluate(() => __vad.UI.openShop(() => __vad.UI.openMap(3)));
      await d.page.waitForTimeout(2500);
      assert.equal(await d.screen(), "shop");
      assert.equal(await d.wall(), null, "the shop is open");
      await d.page.evaluate(() => __vad.UI.openMap(3));
      assert.ok((await d.g()) >= 30 * MIN);

      // the next door that starts a level: the wall, and nothing started behind it
      const at = await d.g();
      await d.play(3);
      const w = await d.wall();
      assert.deepEqual([w?.title, w?.buttons], ["30 minutes played", ["CREATE FREE ACCOUNT", "I already have an account", "← Back to the menu"]]);
      assert.deepEqual(w.hrefs, ["/?account=new&back=%2Fvienna-after-dark%2F", "/?account=in&back=%2Fvienna-after-dark%2F", "/"], "its buttons go to the game's account panel and come back here");
      assert.ok(!/\$|price|£|€|per week|per month|lifetime|all.?access/i.test(w.text), `no price anywhere on it: ${w.text}`);
      assert.equal(await d.screen(), "map", "no level was started behind it");
      assert.equal(await d.page.evaluate(() => __vad.G.game), null);
      await d.wiggle(2);
      assert.ok(await d.g() - at < 1000, "and nothing counts behind it");
      assert.deepEqual(d.errors, []);
      await d.ctx.close();
    });
  } finally { server.close(); }
});

test("time up: restart, play again and try again are doors too; the title and the settings are not", { skip: !HAVE_MAIN && "piano-game's clock is not beside this checkout" }, async () => {
  const { server, base } = await serve({ domain: true });
  try {
    await withBrowser(async (b) => {
      // Restart, from the pause of a level that went over the time
      let d = await open(b, base, DOMAIN, { g: 30 * MIN - 1200 });
      await d.play(2);
      await d.wiggle(3);
      const game = await d.page.evaluate(() => { window.__same = __vad.G.game; return __vad.G.game.level; });
      await d.page.evaluate(() => __vad.pause());
      await d.page.click("#btn-restart");
      assert.equal((await d.wall())?.title, "30 minutes played", "restart meets the wall");
      assert.equal(await d.page.evaluate(() => __vad.G.game === window.__same), true, `the level (${game}) was not started again`);
      assert.equal(await d.screen(), "pause", "and the pause is still there under it");
      await d.ctx.close();

      // Try again, from a lost level
      d = await open(b, base, DOMAIN, { g: 30 * MIN - 1200 });
      await d.play(2);
      await d.wiggle(3);
      await d.end("lost");
      await d.page.waitForSelector("#result.show", { timeout: 10000 });
      await d.page.waitForTimeout(2200);
      assert.equal(await d.wall(), null, "a lost level over the time: its result is read, no wall");
      await d.page.evaluate(() => { window.__same = __vad.G.game; });
      await d.page.click("#res-next");
      assert.equal((await d.wall())?.title, "30 minutes played", "try again meets the wall");
      assert.equal(await d.page.evaluate(() => __vad.G.game === window.__same), true, "and the level was not started again");
      assert.equal(await d.screen(), "result");
      await d.ctx.close();

      // Play again, from a won level that still has its result
      d = await open(b, base, DOMAIN, { g: 30 * MIN - 1200 });
      await d.play(2);
      await d.wiggle(3);
      await d.page.evaluate(() => { __vad.G.loose = true; });          // the result's "again" is for a level won outside the campaign
      await d.end("won");
      await d.page.waitForSelector("#result.show", { timeout: 10000 });
      await d.page.waitForTimeout(2200);
      assert.equal(await d.wall(), null);
      await d.page.evaluate(() => { window.__same = __vad.G.game; document.getElementById("res-again").hidden = false; });
      await d.page.click("#res-again");
      assert.equal((await d.wall())?.title, "30 minutes played", "play again meets the wall");
      assert.equal(await d.page.evaluate(() => __vad.G.game === window.__same), true, "and the level was not started again");
      await d.ctx.close();

      // the title's Play and the pause's settings stay open
      d = await open(b, base, DOMAIN, { g: 40 * MIN });
      assert.equal(await d.wall(), null, "time long gone: the page itself opens");
      await d.page.evaluate(() => __vad.UI.openShop(() => __vad.UI.openMap(2)));
      await d.page.waitForTimeout(1500);
      assert.equal(await d.screen(), "shop");
      assert.equal(await d.wall(), null, "the shop is open");
      await d.page.evaluate(() => __vad.UI.openMap(2));
      assert.equal(await d.screen(), "map");
      assert.equal(await d.wall(), null, "the map is open");
      await d.play(2);
      assert.equal((await d.wall())?.title, "30 minutes played", "a level from the map meets the wall");
      assert.equal(await d.screen(), "map");
      assert.deepEqual(d.errors, []);
      await d.ctx.close();
    });
  } finally { server.close(); }
});

test("with the wall switched off (the default on localhost, up-clock-wall = off anywhere) a level starts at any time", { skip: !HAVE_MAIN && "piano-game's clock is not beside this checkout" }, async () => {
  const { server, base } = await serve({ domain: true });
  try {
    await withBrowser(async (b) => {
      const d = await open(b, base, DOMAIN, { g: 40 * MIN, wall: "off" });
      await d.play(2);
      assert.equal(await d.screen(), "play", "with the wall off a level starts at any time");
      assert.equal(await d.wall(), null);
      await d.ctx.close();
    });
  } finally { server.close(); }
});

test("on the game's own address nothing is counted and nothing is asked; the game plays on", async () => {
  const { server, base } = await serve({ domain: false });
  try {
    await withBrowser(async (b) => {
      const d = await open(b, base, "/", { g: 40 * MIN });
      await d.play(2);
      assert.equal(await d.screen(), "play", "the level starts with no clock");
      await d.wiggle(3);
      assert.equal(await d.g(), 40 * MIN, "nothing is counted");
      assert.equal(await d.wall(), null);
      assert.ok(!d.asked.some((u) => /playwall|playclock/.test(u)), "the main game's files are not even asked for");
      assert.deepEqual(d.errors, []);
      await d.ctx.close();
    });
  } finally { server.close(); }
});

test("the main game's files are not there (its own server is down, or older): the game plays on, no wall, no error", { skip: !HAVE_MAIN && "piano-game's clock is not beside this checkout" }, async () => {
  const { server, base } = await serve({ domain: true });
  try {
    await withBrowser(async (b) => {
      const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e.message || e).slice(0, 200)));
      await page.route("**/js/play*.js", (r) => (/vienna-after-dark/.test(r.request().url()) ? r.continue() : r.fulfill({ status: 404, body: "" })));
      await page.addInitScript(({ KEY, RUN }) => {
        try {
          localStorage.setItem("up-clock-wall", "on");
          localStorage.setItem(KEY, JSON.stringify({ v: 1, g: 40 * 60e3, gt: 0, last: 0, asked: 1, open: 0, a: {} }));
          localStorage.setItem("vienna-after-dark-run", JSON.stringify(RUN));
          localStorage.setItem("vienna-after-dark-cc", JSON.stringify({ taught: { r: true, l: true } }));
        } catch { /* private mode */ }
      }, { KEY, RUN });
      await page.goto(base + DOMAIN);
      await page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading")?.classList.contains("gone"), null, { timeout: 30000 });
      await page.evaluate(() => __vad.play(2));
      await page.waitForTimeout(1500);
      assert.equal(await page.evaluate(() => __vad.G.screen), "play");
      assert.equal(await page.evaluate(() => !!document.getElementById("up-playwall")), false);
      assert.deepEqual(errors, []);
      await ctx.close();
    });
  } finally { server.close(); }
});

test.after(async () => { await browser?.close(); });

test("the page asks the clock at every door that starts a level, and nowhere else", () => {
  const src = fs.readFileSync(path.join(VIENNA, "js/game.js"), "utf8");
  // play(), restart, play again, try again: each asks before it begins a level
  assert.match(src, /function play\(level, opts = \{\}\) \{\n  if \(!mayPlay\("level"\)\) return;/);
  const begins = src.split("\n").filter((l) => /\bbeginLevel\(/.test(l) && !/^function beginLevel/.test(l));
  assert.equal(begins.length, 4, "beginLevel is called from play() and from three buttons");
  for (const l of begins) assert.ok(/mayPlay\("level"\)/.test(l) || /^  beginLevel\(level, opts\);$/.test(l), `a door asks first: ${l.trim()}`);
  assert.match(src, /startPlayClock\(\{ game: "vienna-after-dark", probe:/);
  // the address check of the clock names this game
  const clock = fs.readFileSync(path.join(VIENNA, "js/play-clock.js"), "utf8");
  assert.match(clock, /\|vienna-after-dark\)\\\//);
});
