import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB_DIR = path.join(ROOT, "web");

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
    cwd: WEB_DIR,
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

  await page.goto(url);
  await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });

  // 0. Title page music volume slider updates persisted setting, live galop volume, and syncs with Pause
  await page.mouse.click(1200, 300); // unlock audio on title
  await page.waitForTimeout(200);
  assert.equal(await page.inputValue("#title-vol-music"), "85");
  await page.locator("#title-vol-music").evaluate((el) => {
    el.value = "35";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  const titleAudio = await page.evaluate(() => ({
    optMusic: __vad.opt.music,
    galopVolume: __vad.galop.volume,
    stored: JSON.parse(localStorage.getItem("vienna-after-dark-cc")).music,
  }));
  assert.equal(titleAudio.optMusic, 35);
  assert.equal(titleAudio.stored, 35);
  assert.ok(titleAudio.galopVolume > 0 && titleAudio.galopVolume < 0.25, `expected lowered galop volume, got ${titleAudio.galopVolume}`);

  // Esc on Title does not conflict or error
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => __vad.G.screen), "title");

  // Unlock Shop on Title screen and open it
  await page.evaluate(() => {
    __vad.run.reached = 2;
    __vad.run.won = [1];
    __vad.UI.openShop(() => __vad.toTitle());
  });
  await page.waitForSelector("#shop.show");

  // 1. Shop -> Esc opens Pause menu (and music slider matches Title adjustment)
  await page.keyboard.press("Escape");
  await page.waitForSelector("#pause.show");
  assert.equal(await page.inputValue("#vol-music"), "35");
  // Adjusting Pause music slider syncs back to Title slider
  await page.locator("#vol-music").evaluate((el) => {
    el.value = "60";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  assert.equal(await page.inputValue("#title-vol-music"), "60");
  assert.equal(await page.evaluate(() => __vad.opt.music), 60);
  const pauseFromShop = await page.evaluate(() => ({
    screen: __vad.G.screen,
    from: __vad.G.pauseState.from,
    confirm: __vad.G.pauseState.confirmExit,
    shopVisible: document.getElementById("shop").classList.contains("show"),
    restartHidden: document.getElementById("btn-restart").hidden,
    confirmVisible: document.getElementById("confirm-exit").classList.contains("show"),
  }));
  assert.deepEqual(pauseFromShop, {
    screen: "pause",
    from: "shop",
    confirm: false,
    shopVisible: true,
    restartHidden: true,
    confirmVisible: false,
  });

  // Adjust a setting inside Pause and verify Go On returns to Shop
  await page.click('#opt-letters button[data-v="on"]');
  assert.equal(await page.evaluate(() => __vad.opt.letters), "on");
  await page.click("#btn-resume");
  await page.waitForFunction(() => __vad.G.screen === "shop");
  assert.equal(await page.evaluate(() => document.getElementById("pause").classList.contains("show")), false);

  // 2. Shop -> Esc (Pause) -> Esc (Exit confirmation) -> Cancel returns to Pause
  await page.keyboard.press("Escape");
  await page.waitForSelector("#pause.show");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#confirm-exit.show");
  const confirmText = await page.textContent("#confirm-exit-lead");
  assert.equal(confirmText.trim(), "Are you sure you want to exit the game?");

  await page.click("#btn-exit-no");
  await page.waitForFunction(() => !document.getElementById("confirm-exit").classList.contains("show"));
  assert.equal(await page.evaluate(() => __vad.G.screen), "pause");
  assert.equal(await page.evaluate(() => __vad.G.pauseState.confirmExit), false);

  // 3. Esc from Exit confirmation also returns to Pause
  await page.keyboard.press("Escape");
  await page.waitForSelector("#confirm-exit.show");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.getElementById("confirm-exit").classList.contains("show"));
  assert.equal(await page.evaluate(() => __vad.G.screen), "pause");

  // 4. Confirm Exit navigates to Ultimate Pianist ("/")
  await page.keyboard.press("Escape");
  await page.waitForSelector("#confirm-exit.show");
  await Promise.all([
    page.waitForNavigation({ waitUntil: "domcontentloaded" }),
    page.click("#btn-exit-yes"),
  ]);
  assert.equal(new URL(page.url()).pathname, "/");
  await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });

  // 5. Gameplay Play -> Esc -> Pause (with restart visible) -> Esc -> Play still works
  await page.evaluate(() => {
    __vad.opt.taught.r = true;
    __vad.play(1);
  });
  await page.waitForFunction(() => __vad.G.screen === "play");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#pause.show");
  assert.equal(await page.evaluate(() => document.getElementById("btn-restart").hidden), false);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => __vad.G.screen === "play");

  assert.deepEqual(errors, [], `Unexpected browser errors: ${errors.join("; ")}`);
  console.log("All shop Esc -> Pause -> Exit confirmation E2E checks passed.");
} finally {
  await browser.close();
  server.kill();
}
