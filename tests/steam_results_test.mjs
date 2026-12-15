import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { steamLink, WORDS } from "../web/js/steam.js";

// A computer that wins a level sees one quiet line under the results: the new 3D Vienna After Dark is coming to Steam,
// and a small "Wishlist on Steam" button (web/js/steam.js steamLine), once STEAM_URL is set. While it is empty, nobody
// sees anything new. As in tests/steam_phone_test.mjs, the browser tests serve steam.js with a test address in its
// place, so the line is tested whether the address is set yet or not; nothing goes to Steam or the database.

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium, devices } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const TEST_URL = "https://store.steampowered.com/app/480/";
const TAGGED = "https://store.steampowered.com/app/480/?utm_source=vienna-browser&utm_medium=web&utm_campaign=results";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const WINDOWS_TOUCH = `Object.defineProperty(Navigator.prototype, "platform", { get: () => "Win32" }); Object.defineProperty(Navigator.prototype, "maxTouchPoints", { get: () => 10 }); window.ontouchstart = null;`;

test("The results' link says it was pressed on the results; the phone screen's is as it was; the words", () => {
  assert.equal(steamLink(TEST_URL, "results"), TAGGED);
  assert.equal(steamLink(TEST_URL), "https://store.steampowered.com/app/480/?utm_source=vienna-browser&utm_medium=web&utm_campaign=phone");
  assert.equal(steamLink("", "results"), "");
  assert.equal(WORDS.results, "The new 3D Vienna After Dark is coming to Steam.");
  assert.ok(!/real piano|\u2014/.test(WORDS.results));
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

// `address`: what STEAM_URL says while the page runs ("" is today's, unset)
async function open(browser, base, device, { address = TEST_URL, init = null } = {}) {
  const ctx = await browser.newContext(device);
  if (init) await ctx.addInitScript(init);
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem("vad-analytics", "on");
      if (!localStorage.getItem("vienna-after-dark-cc")) localStorage.setItem("vienna-after-dark-cc", JSON.stringify({ taught: { r: true, l: true } }));   // no first lesson
    } catch { /* private mode */ }
  });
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
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
  await page.goto(base);
  if (address && /iPhone|iPad|Android/.test(device.userAgent || "")) await page.click("#steam-anyway", { timeout: 15000 });     // a phone: its own screen first
  await page.waitForFunction(() => document.getElementById("loading").classList.contains("gone") && window.__vad?.ready && __vad.G.screen === "title", null, { timeout: 30000 });
  // a level played to its end: "won" or "lost"
  const finish = async (phase, level = 1) => {
    await page.evaluate((n) => __vad.play(n), level);
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game && !document.getElementById("result").classList.contains("show"));
    await page.waitForTimeout(300);
    await page.evaluate((phase) => { const g = __vad.G.game; if (phase === "lost") g.wizard.hp = 0; g.phase = phase; g.phaseT = 0; g.out.push({ type: phase === "won" ? "win" : "lose" }); }, phase);
    await page.waitForSelector("#result.show", { timeout: 10000 });
    await page.waitForTimeout(800);                  // the results take no key for their first moment (press(): since)
  };
  const line = () => page.evaluate(() => {
    const el = document.getElementById("res-steam"), a = el.querySelector("a"), span = el.querySelector("span");
    const shown = !el.hidden && el.getBoundingClientRect().height > 0;
    return { shown, text: shown ? el.innerText : "", href: a?.href || "", tab: a?.getAttribute("tabindex"), inNav: __vad.nav.items().includes(a), navAt: __vad.nav.at?.id, focus: document.activeElement === document.body, cut: span ? span.scrollWidth > span.clientWidth + 0.5 : false };
  });
  // where the results' own buttons are, with the line and without it
  const still = () => page.evaluate(() => {
    const at = () => ["res-next", "res-title", "res-again", "res-hint"].map((id) => { const b = document.getElementById(id).getBoundingClientRect(); return [id, Math.round(b.left * 2) / 2, Math.round(b.top * 2) / 2, Math.round(b.width * 2) / 2, Math.round(b.height * 2) / 2]; });
    const el = document.getElementById("res-steam"), was = el.hidden;
    const a = at(); el.hidden = !was; const b = at(); el.hidden = was;
    const s = el.getBoundingClientRect(), h = document.getElementById("res-hint").getBoundingClientRect(), p = document.querySelector("#result .panel").getBoundingClientRect();
    return { a, b, apart: was || (s.right <= h.left && s.left >= p.left && s.bottom <= p.bottom) };
  });
  const steps = async () => {
    await page.evaluate(async () => { const { track } = await import(new URL("js/analytics.js", document.baseURI).href); track._flush(); });
    await page.waitForTimeout(400);
    return events.filter((e) => e.name === "vad_steam").map((e) => `${e.props.where}:${e.props.step}`);
  };
  return { ctx, page, errors, finish, line, still, steps };
}

test("A computer's win shows the line; the button opens the store page; the piano and Enter still go on; once a page", async () => {
  const port = await freePort();
  const { child: server, url: base } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const o = await open(browser, base, { viewport: { width: 1440, height: 900 } });
    let pages = 0;
    o.ctx.on("page", () => pages++);

    await o.finish("won");
    const s = await o.line();
    assert.ok(s.shown, "the line is under the results");
    assert.equal(s.text.replace(/\s+/g, " ").trim(), `${WORDS.results} ${WORDS.wishlist}`);
    assert.equal(s.href, TAGGED, "the button's address carries utm_campaign=results");
    assert.ok(!s.cut, "the sentence is whole, not cut short");
    assert.equal(s.tab, "-1", "not on the Tab key");
    assert.equal(s.inNav, false, "the menu's highlight never lands on it");
    assert.equal(s.navAt, "res-next", "the highlight is on the results' own button");
    assert.ok(s.focus, "it takes no focus");
    const w = await o.still();
    assert.deepEqual(w.a, w.b, "the results' buttons and hint stand where they stand without it");
    assert.ok(w.apart, "beside the hint, inside the panel");

    const [store] = await Promise.all([o.ctx.waitForEvent("page"), o.page.click("#res-steam a")]);
    assert.equal(store.url(), TAGGED, "Wishlist opens the store page in a new tab");
    await store.close();
    await o.page.bringToFront();
    assert.equal(await o.page.evaluate(() => document.activeElement === document.body && __vad.G.screen), "result", "the click gives the focus back; the results stay");

    await o.page.keyboard.press("KeyA");                      // middle C from the computer's letters, as from the piano
    await o.page.waitForFunction(() => __vad.G.screen !== "result", null, { timeout: 5000 });

    await o.finish("lost");
    assert.equal((await o.line()).shown, false, "not after a level lost");

    await o.finish("won");
    assert.ok((await o.line()).shown, "after every win");
    const before = pages;
    await o.page.keyboard.press("Enter");
    await o.page.waitForFunction(() => __vad.G.screen !== "result", null, { timeout: 5000 });
    assert.equal(pages, before, "Enter presses the results' button, not the link");

    assert.deepEqual(await o.steps(), ["results:shown", "results:wishlist"], "vad_steam: shown once a page, and the click");
    assert.deepEqual(o.errors, [], "no page errors");
    await o.ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("The line fits at 1280 by 720 and on a laptop with a touch screen; with no address, or on a phone, there is none", async () => {
  const port = await freePort();
  const { child: server, url: base } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const cases = [
      ["desktop 1280x720", { viewport: { width: 1280, height: 720 } }, {}, true],
      ["touch-screen laptop", { viewport: { width: 1366, height: 768 }, userAgent: WINDOWS }, { init: WINDOWS_TOUCH }, true],
      ["desktop 1440x900, no address yet", { viewport: { width: 1440, height: 900 } }, { address: "" }, false],
      ["iPhone 13 landscape", devices["iPhone 13 landscape"], {}, false],
    ];
    for (const [name, device, how, want] of cases) {
      const o = await open(browser, base, device, how);
      await o.finish("won");
      const s = await o.line();
      assert.equal(s.shown, want, `${name}: the line is ${want ? "" : "not "}there`);
      if (want) {
        assert.ok(!s.cut, `${name}: the sentence is whole`);
        const w = await o.still();
        assert.deepEqual(w.a, w.b, `${name}: the results' buttons stand where they stand without it`);
        assert.ok(w.apart, `${name}: beside the hint, inside the panel`);
      }
      const said = (await o.steps()).filter((x) => x.startsWith("results:"));
      assert.deepEqual(said, want ? ["results:shown"] : [], `${name}: vad_steam on the results`);
      assert.deepEqual(o.errors, [], `${name}: no page errors`);
      await o.ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
