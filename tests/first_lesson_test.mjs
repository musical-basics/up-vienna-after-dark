import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";

// The first lesson (web/js/lesson.js): somebody new is taught the keys one at a time in level 1, in an empty street,
// with the key he really has named on the card. Nothing moves and nothing strikes before it is over.

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");
const freePort = () => new Promise((ok, no) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => ok(port)); }); s.on("error", no); });
async function serve() {
  const port = await freePort(), child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" }), url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(url)).ok) return { child, url }; } catch { /* again */ } await new Promise((r) => setTimeout(r, 100)); }
  child.kill();
  throw new Error("no server");
}
const KEY = { 60: "KeyA", 61: "KeyW", 62: "KeyS", 63: "KeyE", 64: "KeyD", 65: "KeyF", 66: "KeyT", 67: "KeyG", 68: "KeyY", 69: "KeyH", 70: "KeyU", 71: "KeyJ", 72: "KeyK", 73: "KeyO", 74: "KeyL", 75: "KeyP", 76: "Semicolon", 77: "Quote", 78: "BracketRight", 79: "Backslash" };

async function newcomer(browser, url, { opts = null, phone = false } = {}) {
  const context = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: phone, hasTouch: phone });
  const page = await context.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  if (opts) await page.addInitScript((o) => { if (!localStorage.getItem("vienna-after-dark-cc")) localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)); }, opts);
  await page.goto(url);
  await page.waitForFunction(() => document.body.dataset.screen === "title" && window.__vad, null, { timeout: 30000 });
  await page.waitForTimeout(700);
  const see = () => page.evaluate(() => { const G = __vad.G, g = G.game, L = document.querySelector("#lesson"), r = L.getBoundingClientRect(); return { screen: G.screen, shown: L.classList.contains("show"), words: L.textContent.replace(/\s+/g, " "), caps: [...L.querySelectorAll("p kbd")].map((k) => k.textContent), step: G.lesson?.step || null, lit: [...document.querySelectorAll("#keys .hint")].map((k) => +k.dataset.p), want: G.lesson?.lit() || null, phase: g?.phase, hp: g?.wizard.hp, max: g?.wizard.maxHp, foes: g?.enemies.map((e) => Math.round(e.x)), coins: g?.coins.length, taught: !!__vad.opt.taught.r, left: r.left, right: r.right, vw: innerWidth }; });
  const until = async (fn, secs = 8) => { for (let i = 0; i < secs * 20; i++) { const s = await see(); if (fn(s)) return s; await page.waitForTimeout(50); } return assert.fail(`never: ${fn} ${JSON.stringify(await see())}`); };
  const hold = async (code, ms) => { await page.keyboard.down(code); await page.waitForTimeout(ms); await page.keyboard.up(code); };
  // play what the lesson wants until the step is over
  const playStep = async (step) => { for (let i = 0; i < 60; i++) { const s = await see(); if (s.step !== step) return s; if (s.want?.note != null && KEY[s.want.note]) await page.keyboard.press(KEY[s.want.note], { delay: 30 }); await page.waitForTimeout(120); } return assert.fail("stuck in " + step); };
  return { context, page, errors, see, until, hold, playStep };
}

test("the first lesson", { timeout: 240000 }, async (t) => {
  const { child, url } = await serve();
  const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal", "--enable-gpu", "--autoplay-policy=no-user-gesture-required"] });
  try {
    await t.test("on a computer: arrows, then the letters, one step at a time, and then the level", async () => {
      const P = await newcomer(browser, url);
      await P.page.keyboard.press("Enter");
      let s = await P.until((q) => q.step === "walk");
      assert.equal(s.screen, "play", "no panel stands before the street");
      assert.deepEqual(s.caps, ["→"]);
      assert.equal(s.lit.length, 1, "the key that walks is lit");
      assert.deepEqual(s.foes, [], "nobody is there yet");
      await P.page.waitForTimeout(3500);
      s = await P.see();
      assert.equal(s.step, "walk", "it waits for him");
      assert.equal(s.phase, "intro");
      await P.hold("ArrowRight", 1400);
      s = await P.until((q) => q.step === "sides");
      assert.deepEqual(s.caps, ["↑", "↓"]);
      await P.hold("ArrowUp", 150);
      await P.hold("ArrowDown", 150);
      s = await P.until((q) => q.step === "first" && q.want.note != null);
      assert.deepEqual(s.caps, ["A"], "middle C is the letter A");
      assert.deepEqual(s.lit, [60]);
      const at = s.foes;
      await P.page.waitForTimeout(4000);
      s = await P.see();
      assert.deepEqual(s.foes, at, "it stands still");
      assert.equal(s.hp, s.max, "and hurts nobody");
      await P.page.keyboard.press("KeyF", { delay: 40 });                          // a wrong note
      s = await P.see();
      assert.equal(s.step, "first");
      await P.playStep("first");
      s = await P.until((q) => q.step === "more" && q.foes.length === 2);
      await P.playStep("more");
      s = await P.until((q) => q.step === "coins" || q.step === null);
      await P.hold("ArrowRight", 900);
      s = await P.until((q) => q.step === null, 16);
      assert.ok(!s.shown && s.taught, "it is over, and remembered");
      assert.equal(s.foes.length, 5, "the level's own first wave stands ahead");
      await P.until((q) => q.phase === "fight");
      const stats = await P.page.evaluate(() => __vad.G.game.stats);
      assert.equal(stats.total, 22, "19 of the level and 3 of the lesson");
      assert.deepEqual(P.errors, []);
      await P.context.close();
    });
    await t.test("Skip ends it at once; the next time level 1 has no lesson", async () => {
      const P = await newcomer(browser, url);
      await P.page.keyboard.press("Enter");
      await P.until((q) => q.step === "walk" && q.shown);
      await P.page.waitForTimeout(300);
      await P.page.click("#lesson-skip");
      const s = await P.until((q) => q.step === null);
      assert.ok(s.taught && s.foes.length === 5 && !s.shown);
      await P.page.evaluate(() => __vad.play(1));
      await P.page.waitForTimeout(300);
      assert.equal((await P.see()).step, null);
      assert.deepEqual(P.errors, []);
      await P.context.close();
    });
    await t.test("paused it waits; left half way it begins again the next time", async () => {
      const P = await newcomer(browser, url);
      await P.page.keyboard.press("Enter");
      await P.until((q) => q.step === "walk");
      await P.hold("ArrowRight", 1400);
      await P.until((q) => q.step === "sides");
      await P.page.keyboard.press("Escape");
      await P.until((q) => q.screen === "pause");
      assert.equal(await P.page.evaluate(() => getComputedStyle(document.querySelector("#lesson")).display), "none", "not over the settings");
      await P.page.keyboard.press("Escape");
      assert.equal((await P.until((q) => q.screen === "play")).step, "sides");
      await P.page.evaluate(() => document.querySelector("#btn-restart").click());
      assert.equal((await P.until((q) => q.screen === "play")).step, "walk");
      assert.deepEqual(P.errors, []);
      await P.context.close();
    });
    await t.test("a piano's key is named as soon as one is played", async () => {
      const P = await newcomer(browser, url);
      await P.page.keyboard.press("Enter");
      await P.until((q) => q.step === "walk");
      const right = await P.page.evaluate(() => { const p = __vad.G.game.H.move.right; __vad.press(p, 0.7, "midi"); return p; });
      const s = await P.until((q) => q.step === "walk" && q.caps[0] !== "→", 3).catch(() => P.see());
      await P.until((q) => q.step === "sides");
      await P.page.evaluate((p) => __vad.lift(p), right);
      assert.match((await P.see()).words, /[A-G][♯♭]?2/, "the moving keys by their piano names: " + s.words);
      assert.deepEqual(P.errors, []);
      await P.context.close();
    });
    for (const campaign of ["elise", "feux"]) await t.test(`${campaign}: a card of several notes, the lit key is the next one`, async () => {
      const P = await newcomer(browser, url, { opts: { campaign } });
      await P.page.keyboard.press("Enter");
      await P.until((q) => q.step === "walk");
      await P.hold("ArrowRight", 1400);
      await P.until((q) => q.step === "sides");
      await P.hold("ArrowUp", 120);
      await P.hold("ArrowDown", 120);
      const s = await P.until((q) => q.step === "first" && q.want.note != null);
      assert.match(s.words, /left to right/);
      await P.playStep("first");
      const m = await P.see();
      if (m.step === "more") await P.playStep("more");
      await P.hold("ArrowRight", 900);
      await P.until((q) => q.step === null, 16);
      await P.until((q) => q.phase === "fight");
      assert.deepEqual(P.errors, []);
      await P.context.close();
    });
    await t.test("no lesson with the mouse, nor for whoever knows the keys", async () => {
      for (const opts of [{ control: "mouse" }, { taught: { r: true } }]) {
        const P = await newcomer(browser, url, { opts });
        await P.page.keyboard.press("Enter");
        const s = await P.until((q) => q.screen === "play" && q.foes?.length === 5);
        assert.ok(s.step === null && !s.shown);
        await P.context.close();
      }
    });
    await t.test("held upright, a phone shows all of it and speaks of the lit key", async () => {
      const P = await newcomer(browser, url, { phone: true });
      await P.page.tap("#btn-play");
      const s = await P.until((q) => q.step === "walk" && q.shown);
      assert.match(s.words, /lit key/);
      assert.ok(s.left >= 0 && s.right <= s.vw, `${s.left}..${s.right} of ${s.vw}`);
      assert.deepEqual(P.errors, []);
      await P.context.close();
    });
  } finally { await browser.close(); child.kill(); }
});
