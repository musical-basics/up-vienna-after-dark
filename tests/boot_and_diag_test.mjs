import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";

// 1. A start that fails is never a silent blank screen: a plain message, a Reload button, and the
//    error in the console, also when it fails after the "Lighting the lamps" box was already hidden.
// 2. The [VAD-DIAG] logging is quiet by default and speaks with ?diag=1 or localStorage vad-diag=1.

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

const LIT = '$("loading").classList.add("gone");';

async function failure(page) {
  await page.waitForFunction(() => document.getElementById("loading")?.classList.contains("failed"), null, { timeout: 20000 });
  return page.evaluate(() => {
    const box = document.getElementById("loading"), cs = getComputedStyle(box), b = box.getBoundingClientRect();
    const btn = box.querySelector("button"), bb = btn && btn.getBoundingClientRect();
    return {
      gone: box.classList.contains("gone"), opacity: +cs.opacity, display: cs.display, visibility: cs.visibility,
      covers: b.width >= innerWidth - 1 && b.height >= innerHeight - 1, text: box.textContent,
      button: btn ? { text: btn.textContent, w: bb.width, h: bb.height, inView: bb.top >= 0 && bb.bottom <= innerHeight } : null,
    };
  });
}
function assertShown(f, why) {
  assert.equal(f.gone, false, `${why}: the box must not stay hidden`);
  assert.equal(f.opacity, 1, `${why}: fully visible`);
  assert.notEqual(f.display, "none");
  assert.equal(f.visibility, "visible");
  assert.ok(f.covers, `${why}: it covers the screen`);
  assert.match(f.text, /could not start/i, `${why}: a plain message`);
  assert.ok(f.button && /Reload/.test(f.button.text) && f.button.w > 40 && f.button.inView, `${why}: a Reload button on the screen`);
}

test("A startup failure is shown on screen with a Reload button, even after the loading box was hidden", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    // a. it crashes just after the lamps are lit (the box already hidden): the case that went blank
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      const consoleErrors = [];
      page.on("console", (m) => { if (m.type() === "error") consoleErrors.push(m.text()); });
      let injected = false;
      await page.route("**/js/game.js*", async (route) => {
        const res = await route.fetch();
        let body = await res.text();
        if (!injected && body.includes(LIT)) { body = body.replace(LIT, `${LIT} throw new Error("crash test after the lamps");`); injected = true; }
        await route.fulfill({ response: res, body });
      });
      await page.goto(url);
      const f = await failure(page);
      assert.ok(injected, "the crash was put in");
      assertShown(f, "crash after the lamps");
      assert.match(f.text, /crash test after the lamps/, "the error itself is named, small");
      assert.ok(consoleErrors.some((t) => t.includes("crash test after the lamps")), `the console has the error: ${consoleErrors.join(" | ")}`);
      // Reload loads the page again (this time without the crash)
      await Promise.all([page.waitForEvent("load"), page.click("#loading button")]);
      await page.waitForFunction(() => document.getElementById("loading").classList.contains("gone") && document.body.dataset.screen === "title", null, { timeout: 30000 });
      await context.close();
    }
    // b. the game's code does not download at all
    {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      await page.route("**/js/game.js*", (route) => route.fulfill({ status: 404, body: "not here" }));
      await page.goto(url);
      const f = await failure(page);
      assertShown(f, "game.js missing");
      assert.match(f.text, /did not download/);
      await context.close();
    }
    // c. its data does not load
    {
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      await page.route("**/data/levels.json*", (route) => route.fulfill({ status: 500, body: "<html>oops</html>" }));
      await page.goto(url);
      assertShown(await failure(page), "levels.json broken");
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("[VAD-DIAG] logging is off by default, on with ?diag=1 or localStorage vad-diag=1", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  async function logsOf(address, setup = null) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const lines = [];
    page.on("console", (m) => { if (m.text().includes("[VAD-DIAG]")) lines.push(`${m.type()}: ${m.text()}`); });
    await page.goto(url);
    await page.evaluate(() => localStorage.setItem("vienna-after-dark-cc", JSON.stringify({ campaign: "vienna", control: "piano", taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 })));
    if (setup) await page.evaluate(setup);
    await page.goto(address);
    await page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading").classList.contains("gone") && document.body.dataset.screen === "play", null, { timeout: 30000 });
    await page.waitForTimeout(1200);
    await context.close();
    return lines;
  }
  try {
    const quiet = await logsOf(`${url}?level=1`);
    assert.deepEqual(quiet, [], `no [VAD-DIAG] lines by default: ${quiet.slice(0, 5).join(" | ")}`);
    const asked = await logsOf(`${url}?diag=1&level=1`);
    assert.ok(asked.some((l) => l.includes("[VAD-DIAG] boot")), `?diag=1 logs the boot: ${asked.slice(0, 3).join(" | ")}`);
    assert.ok(asked.some((l) => l.includes("[VAD-DIAG] beginLevel")), "and the level it begins");
    assert.ok(asked.some((l) => l.includes("[VAD-DIAG] render frame")), "and the first frames drawn");
    const kept = await logsOf(`${url}?level=1`, () => localStorage.setItem("vad-diag", "1"));
    assert.ok(kept.some((l) => l.includes("[VAD-DIAG] boot")), "localStorage vad-diag=1 logs too");
  } finally {
    await browser.close();
    server.kill();
  }
});
