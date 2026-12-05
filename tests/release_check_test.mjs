import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";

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

test("All 105 levels compile and every referenced audio track and sample exists in web/", () => {
  const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
  const levelsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/levels.json"), "utf8"));
  const settingsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8"));
  const settings = settingsOf(settingsData);
  const compiled = compileLevels(CONFIG, levelsData, partials, settings);

  assert.equal(compiled.length, 105, "expected 105 compiled levels");
  const tracks = new Set(compiled.map((l) => l.music).filter(Boolean));
  assert.equal(tracks.size, 15, "expected 15 distinct place music tracks across 105 levels");
  for (const rel of tracks) {
    assert.ok(fs.existsSync(path.join(WEB, rel)), `missing level music file: ${rel}`);
  }
  assert.ok(fs.existsSync(path.join(WEB, "music/lamplighters-galop.mp3")), "missing title music");

  const sfxSrc = fs.readFileSync(path.join(WEB, "js/sfx-recordings.js"), "utf8");
  for (const m of sfxSrc.matchAll(/(['"`])([a-z-]+\.wav)\1/g)) {
    assert.ok(fs.existsSync(path.join(WEB, "lab-assets/sfx-samples", m[2])), `missing sfx sample: ${m[2]}`);
  }
});

test("Public build blocks ?level=11&kit=1 skip-ahead, shows credits, and plays level 1 with zero errors", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    // 1. Simulate non-localhost public hostname to verify skip-ahead lock
    const pubOrigin = "http://public.vienna.local";
    const ctxPub = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctxPub.route(`${pubOrigin}/**`, async (route) => {
      const reqUrl = new URL(route.request().url());
      const res = await fetch(`${url}${reqUrl.pathname.slice(1)}`);
      const body = Buffer.from(await res.arrayBuffer());
      await route.fulfill({
        status: res.status,
        headers: Object.fromEntries(res.headers.entries()),
        body,
      });
    });
    const pubPage = await ctxPub.newPage();
    const pubErrors = [];
    pubPage.on("pageerror", (e) => pubErrors.push(`pageerror: ${e.message}`));
    pubPage.on("console", (m) => { if (m.type() === "error") pubErrors.push(`console.error: ${m.text()}`); });
    pubPage.on("response", (r) => { if (r.status() >= 400) pubErrors.push(`${r.status()} ${r.url()}`); });

    await pubPage.goto(`${pubOrigin}/?level=11&kit=1&art=1&wizard=3`);
    await pubPage.waitForSelector("#title.show", { timeout: 30000 });
    const pubState = await pubPage.evaluate(() => ({
      screen: document.body.dataset.screen,
      art: document.body.dataset.art,
      playSub: document.getElementById("play-sub").textContent,
      creditText: document.querySelector("#title .credit").textContent,
      hasVadDebug: typeof window.__vad !== "undefined",
      hasTitleVol: !!document.getElementById("title-vol-music"),
    }));
    assert.equal(pubState.screen, "title", "public ?level=11&kit=1 must stay on title");
    assert.equal(pubState.art, "3", "public ?art=1 must stay locked to Lamplit Toys (3)");
    assert.match(pubState.playSub, /^Level 1,/, "public skip-ahead must not advance level");
    assert.match(pubState.creditText, /Salamander Grand Piano.*Verovio/, "credits must be visible");
    assert.equal(pubState.hasVadDebug, false, "window.__vad must not be exposed in public");
    assert.equal(pubState.hasTitleVol, true);
    assert.deepEqual(pubErrors, [], `Public page errors: ${pubErrors.join("; ")}`);
    await ctxPub.close();

    // 2. Local verification of 105 levels compiled & level 1 playing cleanly
    const ctxLoc = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const locPage = await ctxLoc.newPage();
    const locErrors = [];
    locPage.on("pageerror", (e) => locErrors.push(`pageerror: ${e.message}`));
    locPage.on("console", (m) => { if (m.type() === "error") locErrors.push(`console.error: ${m.text()}`); });
    locPage.on("response", (r) => { if (r.status() >= 400) locErrors.push(`${r.status()} ${r.url()}`); });

    await locPage.goto(url);
    await locPage.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
    const levelCount = await locPage.evaluate(() => __vad.CONFIG.levels.length);
    assert.equal(levelCount, 105);

    await locPage.evaluate(() => {
      __vad.opt.taught.r = true;
      __vad.play(1);
    });
    await locPage.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 1);
    await locPage.waitForTimeout(300);
    assert.deepEqual(locErrors, [], `Local page errors: ${locErrors.join("; ")}`);
    await ctxLoc.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
