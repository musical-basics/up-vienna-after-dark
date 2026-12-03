// Recruitment's box before the round (Begin) and the box after it go on with any key: a piano key, a computer key or
// an arrow, after a short wait so the note just played does not skip them (Lionel, brief #3798). The pause box keeps
// its two buttons.
import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");

const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer();
  srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
  srv.on("error", reject);
});
async function startServer() {
  const port = await freePort();
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(url)).ok) return { child, url }; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("static server did not start");
}

const state = (page) => page.evaluate(() => {
  const V = window.__vad, Q = V.UI.rec;
  return { screen: V.G.screen, box: document.getElementById("rc-box").classList.contains("show"), phase: Q ? Q.r.phase : null, done: Q ? Q.done : null, paused: Q ? Q.paused : null };
});
async function open(page) {
  await page.evaluate(() => {
    const V = window.__vad, n = V.CONFIG.levels.find((l) => l.recruit).n;
    V.UI.openRecruit(n, V.camp.newRun(5));
  });
  const s = await state(page);
  assert.equal(s.screen, "recruit");
  assert.equal(s.phase, "ready");
  assert.equal(s.box, true, "the Begin box is up");
}
async function endRound(page) {
  await page.evaluate(() => window.__vad.UI.endRecruit());
  await page.waitForFunction(() => window.__vad.UI.rec?.done && document.getElementById("rc-box").classList.contains("show"), null, { timeout: 5000 });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const piano = (page, p) => page.evaluate((p) => { window.__vad.press(p, 0.7, "midi"); window.__vad.lift(p); }, p);
// a key in the same moment the box comes up (its clock set to now), so a slow machine cannot outlast the wait
const pianoAtOnce = (page, p) => page.evaluate((p) => { window.__vad.UI.rec.boxAt = performance.now(); window.__vad.press(p, 0.7, "midi"); window.__vad.lift(p); }, p);
const keyAtOnce = (page, code) => page.evaluate((code) => {
  window.__vad.UI.rec.boxAt = performance.now();
  dispatchEvent(new KeyboardEvent("keydown", { code, key: code.slice(-1).toLowerCase(), bubbles: true }));
  dispatchEvent(new KeyboardEvent("keyup", { code, key: code.slice(-1).toLowerCase(), bubbles: true }));
}, code);

test("recruitment boxes go on with any key, after a short wait", async () => {
  const { child, url } = await startServer();
  const browser = await chromium.launch({ channel: "chrome" });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(url);
    await page.waitForFunction(() => window.__vad?.ready, null, { timeout: 20000 });

    // A: a piano key begins, a computer key ends
    await open(page);
    await pianoAtOnce(page, 64);
    assert.equal((await state(page)).phase, "ready", "a note at once does not skip the Begin box");
    await wait(700);
    await piano(page, 64);
    let s = await state(page);
    assert.equal(s.phase, "run", "a piano key begins the round");
    assert.equal(s.box, false);
    await endRound(page);
    await keyAtOnce(page, "KeyK");
    s = await state(page);
    assert.equal(s.screen, "recruit", "a key at once does not skip the box after the round");
    await wait(1000);
    await page.keyboard.press("KeyK");
    await page.waitForFunction(() => window.__vad.G.screen !== "recruit", null, { timeout: 10000 });

    // B: an arrow begins, a piano key ends; the pause box is not skipped by a note
    await open(page);
    await wait(700);
    await page.keyboard.press("ArrowUp");
    assert.equal((await state(page)).phase, "run", "an arrow begins the round");
    await piano(page, await page.evaluate(() => window.__vad.CONFIG.hands[window.__vad.UI.rec.F.hand].menu));
    s = await state(page);
    assert.equal(s.paused, true, "the menu key pauses");
    await wait(1000);
    await piano(page, 64);
    assert.equal((await state(page)).paused, true, "a note does not leave the pause box");
    await page.evaluate(() => window.__vad.UI.goRecruit());
    await endRound(page);
    await wait(1000);
    await piano(page, 67);
    await page.waitForFunction(() => window.__vad.G.screen !== "recruit", null, { timeout: 10000 });

    // C: a computer letter begins
    await open(page);
    await wait(700);
    await page.keyboard.press("KeyJ");
    assert.equal((await state(page)).phase, "run", "a computer key begins the round");

    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    child.kill();
  }
});
