import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { STEAM_URL, steamLink, handheld, WORDS } from "../web/js/steam.js";

// A phone or a tablet is led to the Steam wishlist before the game starts (web/js/steam.js), once STEAM_URL is set.
// While it is empty, a phone gets the game exactly as before. The browser tests serve steam.js with a test address
// in its place, so the screen is tested whether the address is set yet or not; nothing goes to Steam or the database.

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium, devices } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const TEST_URL = "https://store.steampowered.com/app/480/";
const TAGGED = "https://store.steampowered.com/app/480/?utm_source=vienna-browser&utm_medium=web&utm_campaign=phone";

const nav = (userAgent, platform, maxTouchPoints) => ({ userAgent, platform, maxTouchPoints });
const pointers = (coarse, fine) => (q) => (q === "(any-pointer: coarse)" ? coarse : q === "(any-pointer: fine)" ? fine : false);
const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
  android: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  androidTab: "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  ipad: "Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 Safari/604.1",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
  windows: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  linux: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

test("STEAM_URL is empty or a Steam store page; the link carries Steam's UTM tags", () => {
  assert.ok(STEAM_URL === "" || steamLink(STEAM_URL) !== "", `STEAM_URL must be "" or https://store.steampowered.com/app/<id>/, not ${STEAM_URL}`);
  assert.equal(steamLink(""), "");
  assert.equal(steamLink(TEST_URL), TAGGED);
  assert.equal(steamLink("https://store.steampowered.com/app/480/Spacewar/"), "https://store.steampowered.com/app/480/Spacewar/?utm_source=vienna-browser&utm_medium=web&utm_campaign=phone");
  for (const wrong of ["store.steampowered.com/app/480/", "http://store.steampowered.com/app/480/", "https://partner.steamgames.com/apps/landing/480", "https://store.steampowered.com/search/?term=vienna"]) {
    assert.equal(steamLink(wrong), "", `${wrong} is not a store page`);
  }
});

test("A phone or tablet is told from a computer; a laptop with a touch screen is a computer", () => {
  const yes = {
    iphone: [nav(UA.iphone, "iPhone", 5), pointers(true, false)],
    android: [nav(UA.android, "Linux armv8l", 5), pointers(true, false)],
    "android tablet with a trackpad cover": [nav(UA.androidTab, "Linux armv8l", 10), pointers(true, true)],
    ipad: [nav(UA.ipad, "iPad", 5), pointers(true, false)],
    "ipad asking for the desktop site": [nav(UA.mac, "MacIntel", 5), pointers(true, false)],
    "ipad with a trackpad, as a Mac": [nav(UA.mac, "MacIntel", 5), pointers(true, true)],
    "android asking for the desktop site": [nav(UA.linux, "Linux armv8l", 5), pointers(true, false)],
  };
  const no = {
    "mac": [nav(UA.mac, "MacIntel", 0), pointers(false, true)],
    "windows desktop": [nav(UA.windows, "Win32", 0), pointers(false, true)],
    "windows laptop with a touch screen": [nav(UA.windows, "Win32", 10), pointers(true, true)],
    "linux laptop with a touch screen": [nav(UA.linux, "Linux x86_64", 10), pointers(true, true)],
  };
  for (const [name, [n, mq]] of Object.entries(yes)) assert.equal(handheld(n, mq), true, `${name} is a phone or tablet`);
  for (const [name, [n, mq]] of Object.entries(no)) assert.equal(handheld(n, mq), false, `${name} is a computer`);
});

test("The words: a digital piano or MIDI keyboard, the 3D game on Steam, and no em dash", () => {
  assert.match(WORDS.made, /computer with a digital piano or MIDI keyboard/);
  assert.match(WORDS.coming, /3D Vienna After Dark is coming to Steam/);
  assert.equal(WORDS.wishlist, "Wishlist on Steam");
  assert.equal(WORDS.anyway, "Play here anyway");
  assert.ok(!/real piano|\u2014/.test(Object.values(WORDS).join(" ")));
});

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

const SOURCE = fs.readFileSync(path.join(WEB, "js/steam.js"), "utf8");
const WINDOWS_TOUCH = `Object.defineProperty(Navigator.prototype, "platform", { get: () => "Win32" }); Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => 10 }); window.ontouchstart = null;`;

// `address`: what STEAM_URL says while the page runs ("" is today's, unset)
async function open(browser, base, device, { address = TEST_URL, init = null } = {}) {
  const ctx = await browser.newContext(device);
  if (init) await ctx.addInitScript(init);
  await ctx.addInitScript(() => { try { localStorage.setItem("vad-analytics", "on"); } catch { /* private mode */ } });
  const events = [], errors = [];
  await ctx.route("**/*", (r) => {
    const u = r.request().url();
    if (/\/js\/steam\.js(\?|$)/.test(u)) {
      const body = SOURCE.replace(/^export const STEAM_URL = ".*";$/m, `export const STEAM_URL = ${JSON.stringify(address)};`);
      return r.fulfill({ status: 200, contentType: "text/javascript", body });
    }
    if (u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:")) return r.continue();
    if (u.includes(".supabase.co/")) {
      if (/\/rest\/v1\/events/.test(u)) { try { events.push(...JSON.parse(r.request().postData())); } catch { /* not ours */ } }
      if (/visitor_ensure/.test(u)) return r.fulfill({ status: 200, contentType: "application/json", body: "true" });
      return r.fulfill({ status: /rpc\//.test(u) ? 204 : 201, body: "" });
    }
    if (u.startsWith("https://store.steampowered.com/")) return r.fulfill({ status: 200, contentType: "text/html", body: "<title>store</title>" });
    return r.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base);
  const title = () => page.waitForFunction(() => document.getElementById("loading").classList.contains("gone") && document.body.dataset.screen === "title" && window.__vad?.ready, null, { timeout: 30000 });
  const steps = async () => {
    await page.evaluate(async () => { const { track } = await import(new URL("js/analytics.js", document.baseURI).href); track._flush(); });
    await page.waitForTimeout(400);
    return events.filter((e) => e.name === "vad_steam").map((e) => e.props.step);
  };
  return { ctx, page, errors, title, steps };
}

test("Phones and tablets see the Steam screen first; Wishlist opens the store page; Play here anyway is the game as before", async () => {
  const port = await freePort();
  const { child: server, url: base } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const name of ["iPhone 13", "Pixel 7", "iPad Pro 11", "iPhone 13 landscape"]) {
      const o = await open(browser, base, devices[name]);
      await o.page.waitForSelector("#steam", { timeout: 15000 });
      const s = await o.page.evaluate(() => {
        const box = (id) => { const b = document.getElementById(id).getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { bottom: b.bottom, right: b.right, hit: !!e?.closest("#" + id) }; };
        return { text: document.getElementById("steam").innerText, href: document.getElementById("steam-wish").href, wish: box("steam-wish"), anyway: box("steam-anyway"), vw: innerWidth, vh: innerHeight, screen: document.body.dataset.screen };
      });
      assert.equal(s.screen, "load", `${name}: the game has not started under the screen`);
      for (const [k, w] of Object.entries(WORDS)) if (k !== "results") assert.ok(s.text.includes(w), `${name}: "${w}" is on the screen`);
      assert.equal(s.href, TAGGED, `${name}: the button's address`);
      for (const b of ["wish", "anyway"]) assert.ok(s[b].hit && s[b].bottom <= s.vh && s[b].right <= s.vw, `${name}: ${b} is on the screen and can be pressed`);

      const [store] = await Promise.all([o.ctx.waitForEvent("page"), o.page.click("#steam-wish")]);
      assert.equal(store.url(), TAGGED, `${name}: Wishlist opens the store page in a new tab`);
      await store.close();
      assert.ok(await o.page.$("#steam"), `${name}: the screen stays after Wishlist, so Play here anyway is still there`);

      await o.page.click("#steam-anyway");
      await o.title();
      assert.equal(await o.page.$("#steam"), null, `${name}: gone after Play here anyway`);
      assert.equal(await o.page.evaluate(() => window.__vad.G.pressed), false, `${name}: the screen's tap is not the title's first, which starts the title music`);
      assert.deepEqual(await o.steps(), ["shown", "wishlist", "anyway"], `${name}: vad_steam says each step`);

      await o.page.reload();
      await o.title();
      assert.equal(await o.page.$("#steam"), null, `${name}: not again in the same tab`);
      assert.deepEqual(o.errors, [], `${name}: no page errors`);
      await o.ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("A computer never sees it, a laptop with a touch screen included; with no address yet a phone gets today's game", async () => {
  const port = await freePort();
  const { child: server, url: base } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const cases = [
      ["desktop 1280", { viewport: { width: 1280, height: 800 } }, {}],
      ["touch-screen laptop", { viewport: { width: 1366, height: 768 }, userAgent: UA.windows }, { init: WINDOWS_TOUCH }],
      ["iPhone 13, no address yet", devices["iPhone 13"], { address: "" }],
      ["iPad Pro 11, no address yet", devices["iPad Pro 11"], { address: "" }],
    ];
    for (const [name, device, how] of cases) {
      const o = await open(browser, base, device, how);
      await o.title();
      assert.equal(await o.page.$("#steam"), null, `${name}: no Steam screen`);
      assert.deepEqual(await o.steps(), [], `${name}: no vad_steam`);
      assert.deepEqual(o.errors, [], `${name}: no page errors`);
      await o.ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
