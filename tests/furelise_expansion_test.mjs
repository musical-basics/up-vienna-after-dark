import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import * as core from "../web/js/core.js";
import { PLACE } from "../web/js/icons.js";
import { CAMPAIGNS } from "../web/js/campaigns.js";
import { FOREST_ORDER } from "../web/js/campaign-ui.js";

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

function loadFurElise() {
  const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
  const levelsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/furelise-levels.json"), "utf8"));
  const settingsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8"));
  const settings = settingsOf(settingsData);
  const cfg = { ...CONFIG, levels: compileLevels(CONFIG, levelsData, partials, settings) };
  return { cfg, settings };
}

test("All 11 Für Elise forest levels compile with valid hand ranges, 3D settings, icons, and zero em dashes", () => {
  const { cfg } = loadFurElise();
  assert.equal(cfg.levels.length, 11, "expected 10 forest levels + Boss stage 11");
  assert.deepEqual(cfg.levels.map((l) => l.setting), FOREST_ORDER, "forest map order must match level settings");

  for (const l of cfg.levels) {
    assert.ok(CONFIG.ledges.places[l.setting], `missing ledges for ${l.setting}`);
    assert.ok(CONFIG.lamps[l.setting], `missing lamps for ${l.setting}`);
    assert.ok(PLACE[l.setting], `missing map SVG icon for ${l.setting}`);
    assert.ok(fs.existsSync(path.join(WEB, l.music)), `missing music file ${l.music} for level ${l.n}`);
  }

  // Verify authentic opening pitches on L1 RH (E5 D#5 E5 D#5 E5 B4 D5 C5 A4, stopping before rest) and L2 LH (A2 E3 A3)
  assert.deepEqual(cfg.levels[0].set["a-open"].notes, [76, 75, 76, 75, 76, 71, 74, 72, 69]);
  assert.deepEqual(cfg.levels[1].set["lh-am"].notes, [45, 52, 57]);

  // Verify zero em dashes in new/edited files
  const files = [
    "web/js/campaigns.js",
    "web/js/art/toys-forest.js",
    "web/data/furelise-levels.json",
    "web/js/levels.js",
    "web/js/boss.js",
  ];
  for (const rel of files) {
    const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert.ok(!src.includes("\u2014"), `found disallowed em dash in ${rel}`);
  }
});

test("Multi-hand wave switches (L3) and Maestro 4-measure shuffled Boss deck (L11) work cleanly in core.js", () => {
  const { cfg } = loadFurElise();

  // 1. Level 3 groups waves by hand (r, r, l, l): at most ONE hand switch per round
  const g3 = core.createGame({ cfg, level: 3, seed: 7 });
  assert.equal(g3.hand, "r");
  for (let i = 0; i < 200; i++) core.step(g3, 0.05);
  // Clear Wave 0 -> Wave 1 stays Right Hand (no mid-hand flip-flopping)
  for (const e of g3.enemies) core.harm(g3, e, 999, "fire");
  for (let i = 0; i < 80; i++) { core.step(g3, 0.05); core.drain(g3); }
  assert.equal(g3.hand, "r", "Wave 1 must continue Right Hand without switching back and forth");
  // Clear Wave 1 -> advances to Wave 2 with ONE clean hand switch to Left Hand
  for (const e of g3.enemies) core.harm(g3, e, 999, "fire");
  let switched = false;
  for (let i = 0; i < 80; i++) {
    core.step(g3, 0.05);
    const evs = core.drain(g3);
    if (evs.some((ev) => ev.type === "hand-switch" && ev.hand === "l")) switched = true;
    if (g3.hand === "l") break;
  }
  assert.equal(switched, true, "expected single clean hand-switch event to left hand on Wave 2 of Level 3");
  assert.equal(g3.hand, "l");
  assert.ok(g3.phrases["l-am"], "left hand phrases must be active after hand switch");

  // 2. Level 11 Maestro Boss uses shuffled 4-measure blocks and switches hand after 4 passages
  const g11 = core.createGame({ cfg, level: 11, seed: 19 });
  assert.equal(g11.hand, "r");
  for (let i = 0; i < 140; i++) core.step(g11, 0.05); // past intro + boss enter
  const maestro = g11.enemies.find((e) => e.kind === "maestro");
  assert.ok(maestro && maestro.boss && maestro.boss.state === "fight", "Maestro boss must enter fight state");
  assert.equal(maestro.boss.deck.length, 8, "Maestro deck must contain 4 RH + 4 LH passages");

  const rhIds = maestro.boss.deck.slice(0, 4).map((d) => d.id);
  assert.ok(maestro.boss.deck.slice(0, 4).every((d) => d.hand === "r"));
  assert.ok(maestro.boss.deck.slice(4, 8).every((d) => d.hand === "l"));
  // Also confirm a second seed gives a shuffled deck order
  const g11b = core.createGame({ cfg, level: 11, seed: 73 });
  for (let i = 0; i < 140; i++) core.step(g11b, 0.05);
  const maestroB = g11b.enemies.find((e) => e.kind === "maestro");
  assert.notDeepEqual(rhIds, maestroB.boss.deck.slice(0, 4).map((d) => d.id), "Boss passage deck must randomize order across seeds");

  // Play all 8 passages note-by-note using keyDown() while keeping wizard healthy
  let sawSwitchToLeft = false;
  for (let pIdx = 0; pIdx < 8; pIdx++) {
    g11.wizard.hp = g11.wizard.maxHp;
    g11.wizard.mana = g11.wizard.maxMana;
    // Wait out boss-rage pause at half-HP if active
    for (let t = 0; t < 60 && maestro.boss.state !== "fight"; t++) core.step(g11, 0.05);
    assert.ok(maestro.phrase, `expected active 4-measure boss phrase at passage ${pIdx + 1}`);
    const P = g11.phrases[maestro.phrase];
    assert.ok(P.notes.length >= 10, `Boss passage ${maestro.phrase} must be a multi-measure phrase (>=10 notes)`);
    for (const midi of P.notes) {
      while (g11.spells.some((s) => s.note === midi && !s.met)) core.keyDown(g11, midi);
      core.keyDown(g11, midi);
    }
    core.step(g11, 0.05);
    assert.equal(maestro.boss.passageIdx, pIdx + 1, `passage ${pIdx + 1} (${maestro.phrase}) did not complete; attack=${JSON.stringify(g11.attack)}`);
    const evs = core.drain(g11);
    if (pIdx === 3) {
      assert.ok(evs.some((ev) => ev.type === "hand-switch" && ev.hand === "l"), "must switch to Left Hand after 4 passages");
      sawSwitchToLeft = true;
      assert.equal(g11.hand, "l");
    }
  }
  assert.equal(sawSwitchToLeft, true);
  assert.equal(maestro.hp, 0, "completing all 8 boss passages must defeat The Maestro's Shadow");
});

test("End-to-end campaign switcher, Forest Map, Level 1/2/11 play cleanly in headless Chrome with zero errors", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
    page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });

    await page.goto(url);
    await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });

    // 1. Default Vienna campaign stays untouched (50 levels)
    assert.equal(await page.evaluate(() => __vad.CONFIG.levels.length), 50);
    assert.equal(await page.evaluate(() => __vad.campaignId()), "vienna");

    // Seed an unmistakable Vienna run marker, then switch to Für Elise to verify isolation
    await page.evaluate(() => {
      __vad.run.gold = 777;
      __vad.run.reached = 5;
      localStorage.setItem("vienna-after-dark-run", JSON.stringify(__vad.run));
    });

    // Click Für Elise campaign pill on Title
    await page.click('#title-opt-campaign button[data-v="furelise"]');
    await page.waitForFunction(() => __vad.campaignId() === "furelise");
    const furTitle = await page.evaluate(() => ({
      count: __vad.CONFIG.levels.length,
      gold: __vad.run.gold,
      reached: __vad.run.reached,
      titleHead: document.getElementById("title-head").textContent,
      sub: document.getElementById("play-sub").textContent,
    }));
    assert.equal(furTitle.count, 11);
    assert.equal(furTitle.gold, 0, "Für Elise must start with its own fresh campaign purse");
    assert.equal(furTitle.reached, 1);
    assert.match(furTitle.titleHead, /Für Elise/);
    assert.match(furTitle.sub, /Emerald Meadow/);

    // Switch back to Vienna and confirm Vienna run stayed preserved
    await page.click('#title-opt-campaign button[data-v="vienna"]');
    await page.waitForFunction(() => __vad.campaignId() === "vienna");
    assert.equal(await page.evaluate(() => __vad.run.gold), 777);
    assert.equal(await page.evaluate(() => __vad.run.reached), 5);

    // Switch back to Für Elise, unlock all 11 levels for test inspection, open Forest Map
    await page.click('#title-opt-campaign button[data-v="furelise"]');
    await page.waitForFunction(() => __vad.campaignId() === "furelise");
    await page.evaluate(() => {
      __vad.run.reached = 11;
      __vad.opt.taught.r = true;
      __vad.opt.taught.l = true;
      __vad.UI.openMap(11);
    });
    await page.waitForSelector("#map.show");
    const mapPins = await page.evaluate(() => document.querySelectorAll("#map-sheet .pl").length);
    assert.equal(mapPins, 11, "Forest map must display all 11 forest nodes");

    // Enter Stage 11 Maestro Boss Glade and wait until Boss enters
    await page.click("#mp-ok");
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 11);
    await page.evaluate(() => {
      __vad.G.speed = 6;
    });
    await page.waitForFunction(() => __vad.G.game?.enemies.some((e) => e.kind === "maestro" && e.boss?.state === "fight"), null, { timeout: 10000 });
    const bossHud = await page.evaluate(() => document.querySelector("#boss b").textContent);
    assert.match(bossHud, /The Maestro's Shadow .* Passage 1 \/ 8 .* RIGHT HAND/);

    // Also verify Level 1 (meadow) & Level 2 (birchgrove) enter cleanly
    await page.evaluate(() => __vad.play(1));
    await page.waitForFunction(() => __vad.G.game?.level === 1 && __vad.G.game.place === "meadow");
    await page.evaluate(() => __vad.play(2));
    await page.waitForFunction(() => __vad.G.game?.level === 2 && __vad.G.game.place === "birchgrove" && __vad.G.game.hand === "l");
    await page.waitForTimeout(250);

    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
