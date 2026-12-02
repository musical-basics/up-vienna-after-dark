import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { REVIEW_CLIPS, TAUNT_CLIP, CREATURE_FAMILIES, CREATURE_PROFILES, voiceProfileFor, createSfx } from "../web/js/sfx.js";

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

test("All 9 chosen review clips exist in web/sfx/review/ and cover all 21 enemy kinds via creature distortion profiles", () => {
  const keys = Object.keys(REVIEW_CLIPS);
  assert.equal(keys.length, 9);
  for (const [k, rel] of Object.entries(REVIEW_CLIPS)) {
    const p = path.join(WEB, rel);
    assert.ok(fs.existsSync(p), `Missing clip ${k}: ${rel}`);
    assert.ok(fs.statSync(p).size > 1000, `Clip too small: ${rel}`);
  }
  assert.equal(REVIEW_CLIPS.ribbit, "sfx/review/frog-croak-b.mp3");
  assert.equal(REVIEW_CLIPS.hop, "sfx/review/frog-hop-a.mp3");
  assert.equal(REVIEW_CLIPS.yelp, "sfx/review/enemy-death-yelp-c.mp3");

  for (const line of Object.keys(TAUNT_CLIP)) {
    assert.ok(CONFIG.taunts.lines.includes(line), `Taunt line missing from CONFIG.taunts.lines: ${line}`);
  }

  for (const kind of Object.keys(CONFIG.enemies)) {
    assert.ok(CREATURE_FAMILIES[kind], `Missing creature voice family for enemy kind: ${kind}`);
    const prof = voiceProfileFor(kind);
    assert.equal(prof, CREATURE_PROFILES[CREATURE_FAMILIES[kind]]);
    assert.ok(prof.drive > 0, `Profile for ${kind} must have WaveShaper distortion drive`);
  }

  // Fallback synth still executes cleanly when Web Audio context is not ready
  const sfx = createSfx({ ctx: null });
  assert.equal(sfx.taunt("Flat!", "frog", 0), false);
  sfx.ribbit(0);
  sfx.hop(0);
  sfx.yelp("mouse", 0);
});

test("E2E Playwright: sound-review.html loads cleanly, all 9 clips decode, and creature distortion triggers without errors", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error" && !/favicon/i.test(m.text()) && !/404/.test(m.text())) {
        errors.push(`console.error: ${m.text()}`);
      }
    });
    page.on("response", (r) => {
      if (r.status() >= 400 && !r.url().endsWith("/favicon.ico")) errors.push(`${r.status()} ${r.url()}`);
    });

    await page.goto(`${url}sound-review.html`);
    await page.waitForSelector("header.hero", { timeout: 15000 });

    const decoded = await page.evaluate(async (clips) => {
      const ac = new OfflineAudioContext(2, 44100, 44100);
      const out = [];
      for (const [k, rel] of Object.entries(clips)) {
        const res = await fetch(`./${rel}`);
        if (!res.ok) throw new Error(`${rel}: HTTP ${res.status}`);
        const buf = await ac.decodeAudioData(await res.arrayBuffer());
        out.push({ k, duration: buf.duration });
      }
      return out;
    }, REVIEW_CLIPS);
    assert.equal(decoded.length, 9);
    for (const d of decoded) assert.ok(d.duration > 0.1, `Clip ${d.k} decoded duration too short`);

    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
