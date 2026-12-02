import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import * as camp from "../web/js/campaign.js";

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
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    cwd: WEB,
    stdio: "ignore",
  });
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

test("Defeat screen shortcut helper maps F#<=60 to shop, F<=60 to map, >C4 to retry, and ignores unmapped low notes", () => {
  assert.equal(camp.postCardAction(54), "shop");
  assert.equal(camp.postCardAction(42), "shop");
  assert.equal(camp.postCardAction(53), "map");
  assert.equal(camp.postCardAction(41), "map");
  assert.equal(camp.postCardAction(62), "next");
  assert.equal(camp.postCardAction(48), null);
  assert.equal(camp.postCardAction(60), null);
});

test("E2E Playwright: Defeat screen shows Visit Shop & Look at Map buttons and routes F#/F/>C4 & Shop return cleanly", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
    page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });

    await page.goto(`${url}?level=3`);
    await page.waitForFunction(() => window.__vad && window.__vad.ready && __vad.G.screen === "play", null, { timeout: 30000 });

    // Helper to trigger defeat on level 3 cleanly
    async function triggerDefeat() {
      await page.evaluate(() => {
        const r = __vad.run;
        r.reached = Math.max(r.reached, 3);
        r.won = [1, 2];
        const g = __vad.G.game;
        g.wizard.hp = 0;
        g.phase = "lost";
        g.phaseT = 0;
        g.out.push({ type: "lose" });
      });
      await page.waitForSelector("#result.show", { timeout: 10000 });
    }

    // 1. Defeat UI shows Visit Shop, Look at Map, and Try again with Piano badges
    await triggerDefeat();
    const ui = await page.evaluate(() => ({
      head: document.getElementById("res-head").textContent,
      shopHidden: document.getElementById("res-shop").hidden,
      mapHidden: document.getElementById("res-map").hidden,
      nextText: document.getElementById("res-next").textContent,
    }));
    assert.equal(ui.head, "The wizard falls");
    assert.equal(ui.shopHidden, false, "Visit Shop button must be visible on defeat");
    assert.equal(ui.mapHidden, false, "Look at Map button must be visible on defeat");
    assert.match(ui.nextText, /Try again/i);

    // 2. Piano F#3 (54) after debounce opens Shop; clicking Go on opens Street Map
    await page.waitForTimeout(420);
    await page.evaluate(() => __vad.press(54));
    await page.waitForSelector("#shop.show", { timeout: 5000 });
    await page.click("#sh-out");
    await page.waitForSelector("#map.show", { timeout: 5000 });

    // 3. Return to defeat, press F3 (53) -> opens Street Map directly
    await page.evaluate(() => __vad.play(3));
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 3);
    await triggerDefeat();
    await page.waitForTimeout(420);
    await page.evaluate(() => __vad.press(53));
    await page.waitForSelector("#map.show", { timeout: 5000 });

    // 4. Return to defeat, press D4 (62 > C4) -> retries level 3 directly
    await page.evaluate(() => __vad.play(3));
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 3);
    await triggerDefeat();
    await page.waitForTimeout(420);
    await page.evaluate(() => __vad.press(62));
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 3, null, { timeout: 5000 });

    // 5. Verify Win result screen hides Visit Shop & Look at Map and advances on any piano key
    await page.evaluate(() => {
      __vad.G.loose = false;
      const g = __vad.G.game;
      g.phase = "won";
      g.phaseT = 0;
      g.out.push({ type: "win" });
    });
    await page.waitForSelector("#result.show", { timeout: 10000 });
    const winUI = await page.evaluate(() => ({
      shopHidden: document.getElementById("res-shop").hidden,
      mapHidden: document.getElementById("res-map").hidden,
    }));
    assert.equal(winUI.shopHidden, true, "Visit Shop must stay hidden on win");
    assert.equal(winUI.mapHidden, true, "Look at Map must stay hidden on win");
    await page.waitForTimeout(420);
    await page.evaluate(() => __vad.press(60));
    await page.waitForSelector("#cards.show", { timeout: 5000 });

    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
