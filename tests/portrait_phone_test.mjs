import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";

// A phone held upright (390x844, 375x667): the plates at the top do not cover the level's name,
// the street is not a strip along the bottom, and the treasure chest and the result screen (with
// its practice tip) fit on the screen. Desktop and landscape keep exactly the layout they had.

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function startServer(port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return { child, url };
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}

const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };

async function openLevel(browser, url, w, h, level, extra = "") {
  const phone = w < 600;
  const context = await browser.newContext({ viewport: { width: w, height: h }, isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1 });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  await page.goto(url);
  await page.evaluate((o) => localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)), OPTS);
  await page.goto(`${url}?level=${level}${extra}`);
  await page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading").classList.contains("gone") && window.__vad.G.game && document.body.dataset.screen === "play", null, { timeout: 30000 });
  await page.waitForTimeout(600);
  return { context, page, errors };
}

const hudBoxes = (page) => page.evaluate(() => {
  const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom) }; };
  const lvl = document.getElementById("hud-level");
  const V = window.__vad.G.view, g = window.__vad.G.game;
  return {
    where: r("#hud .where"), vitals: r("#hud .vitals"), tally: r("#hud .tally"),
    nameFits: lvl.scrollWidth <= lvl.clientWidth + 1 && lvl.textContent.length > 0, name: lvl.textContent,
    cols: getComputedStyle(document.getElementById("hud")).gridTemplateColumns.split(" ").length,
    S: V.S, w: V.w, W: V.W, H: V.H, top: V.top, cardTop: V.cardTop,
    ahead: V.w * (1 - window.__vad.CONFIG.screen.wizardAt), range: window.__vad.core.rangeOf(g),
  };
});
const meets = (a, b) => a.l < b.r - 0.5 && a.r > b.l + 0.5 && a.t < b.b - 0.5 && a.b > b.t + 0.5;

test("Upright phones: the HUD leaves the level name clear, the street fills more of the height, and everything in range is in view", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const [w, h] of [[390, 844], [375, 667]]) {
      for (const level of [1, 11]) {
        const { context, page, errors } = await openLevel(browser, url, w, h, level, "&chest=0");
        const H = await hudBoxes(page);
        const at = `${w}x${h} L${level}`;
        assert.ok(!meets(H.where, H.vitals) && !meets(H.where, H.tally), `${at}: the level name plate must not be covered by health or the tally (${JSON.stringify(H)})`);
        assert.ok(!meets(H.vitals, H.tally), `${at}: health and the tally must not cover each other`);
        assert.ok(H.nameFits, `${at}: the level name "${H.name}" must be shown whole`);
        assert.ok(H.where.r <= w && H.vitals.l >= 0 && H.tally.r <= w, `${at}: the plates stay on the screen`);
        assert.ok(H.S >= 0.4, `${at}: the street must be drawn at a sensible size on a phone (S=${H.S.toFixed(3)}, was about 0.27)`);
        assert.ok(H.ahead >= H.range, `${at}: everything within the wizard's reach must still be in view (${H.ahead} ahead, range ${H.range})`);
        assert.ok(H.top >= Math.max(H.vitals.b, H.tally.b), `${at}: cards must stay below the plates (top ${H.top})`);
        assert.deepEqual(errors, [], `${at}: ${errors.join(" | ")}`);
        await context.close();
      }
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Upright phones: level 11's treasure chest and the result screen's practice tip fit on the screen", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const [w, h] of [[390, 844], [375, 667]]) {
      // the treasure chest of level 11
      {
        const { context, page } = await openLevel(browser, url, w, h, 11, "&chest=1");
        await page.evaluate(() => { const g = window.__vad.G.game; g.wizard.x = g.chest.x - 10; g.wizard.z = g.chest.z; });
        await page.waitForFunction(() => document.querySelector("#treasure.show"), null, { timeout: 10000 });
        const fits = () => page.evaluate(() => { const b = document.querySelector("#treasure .panel").getBoundingClientRect(); return { t: b.top, b: b.bottom, l: b.left, r: b.right }; });
        const check = (box, when) => assert.ok(box.t >= 0 && box.b <= h && box.l >= 0 && box.r <= w, `${w}x${h}: the treasure chest panel must fit on the screen ${when} (${JSON.stringify(box)})`);
        await page.waitForTimeout(300);
        check(await fits(), "as it opens");
        // and at its tallest: the count is over and "Go on" is there
        await page.waitForFunction(() => !document.getElementById("tr-go").hidden, null, { timeout: 40000 });
        await page.waitForTimeout(200);
        check(await fits(), "when it is done");
        await context.close();
      }
      // the result screen and its practice tip
      {
        const { context, page } = await openLevel(browser, url, w, h, 11, "&chest=0");
        await page.evaluate(() => { const g = window.__vad.G.game; g.bag.revive = 0; g.wizard.hp = 0; });
        await page.waitForFunction(() => document.body.dataset.screen === "result", null, { timeout: 15000 });
        await page.waitForTimeout(500);
        const r = await page.evaluate(() => {
          const p = document.querySelector("#result .panel"), tip = document.getElementById("res-tip");
          p.scrollTop = 0;
          const pb = p.getBoundingClientRect();
          tip.scrollIntoView({ block: "nearest" });
          const tb = tip.getBoundingClientRect();
          return { panel: { t: pb.top, b: pb.bottom }, tip: { t: tb.top, b: tb.bottom, shown: !tip.hidden }, head: document.getElementById("res-head").getBoundingClientRect().top };
        });
        assert.ok(r.tip.shown, "a practice tip is shown");
        assert.ok(r.panel.t >= 0 && r.panel.b <= h, `${w}x${h}: the result panel must not run off the screen (${JSON.stringify(r.panel)})`);
        assert.ok(r.head >= 0, `${w}x${h}: the result heading can be seen`);
        assert.ok(r.tip.t >= 0 && r.tip.b <= h, `${w}x${h}: the practice tip box must be wholly on the screen (${JSON.stringify(r.tip)})`);
        await context.close();
      }
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Desktop and landscape keep exactly the layout they had", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    // 1440x900: the numbers the desktop layout had before the upright-phone change
    {
      const { context, page } = await openLevel(browser, url, 1440, 900, 1, "&chest=0");
      const H = await hudBoxes(page);
      assert.equal(H.cols, 3, "three columns of plates");
      assert.equal(H.S, 1);
      assert.equal(H.w, 1440);
      assert.equal(H.cardTop, 88);
      assert.deepEqual([H.vitals.l, H.vitals.t, H.vitals.r, H.vitals.b], [20, 14, 360, 117]);
      assert.deepEqual([H.where.t, H.where.b], [14, 73]);
      assert.equal(Math.round((H.where.l + H.where.r) / 2), 720);
      assert.deepEqual([H.tally.t, H.tally.r], [14, 1420]);
      const css = await page.evaluate(() => ({ toast: getComputedStyle(document.getElementById("toast")).top, boss: getComputedStyle(document.getElementById("boss")).top, hudB: document.documentElement.style.getPropertyValue("--hud-b") }));
      assert.deepEqual(css, { toast: "100px", boss: "92px", hudB: "" });
      await context.close();
    }
    // a phone on its side, and a narrow landscape window: the same as ever
    for (const [w, h] of [[844, 390], [1024, 640]]) {
      const { context, page } = await openLevel(browser, url, w, h, 1, "&chest=0");
      const H = await hudBoxes(page);
      assert.equal(H.cols, 3, `${w}x${h}: three columns of plates`);
      assert.ok(Math.abs(H.S - Math.min(w / 1440, h / 700)) < 1e-9, `${w}x${h}: the whole street width is in view as before (S=${H.S})`);
      assert.ok(Math.abs(H.cardTop - 88 / H.S) < 1e-9, `${w}x${h}: cards keep their top`);
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
