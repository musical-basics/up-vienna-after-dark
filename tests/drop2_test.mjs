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
import { chestSchedule, createTreasureChallenge, stepTreasure, treasureNoteOn, treasureTap, treasureRateAt } from "../web/js/treasure.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const levelsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/levels.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
CONFIG.levels = compileLevels(CONFIG, levelsData, partials, settings);

function stepSecs(g, secs) {
  const frames = Math.round(secs * 60);
  for (let i = 0; i < frames; i++) core.step(g, 1 / 60);
}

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

test("105 levels load, recruit on every 5th up to 105, bosses on 10/20/30/40/50/60/70/80/90/100, handSwitchAt on 21 levels", () => {
  assert.equal(CONFIG.levels.length, 105);
  assert.equal(CONFIG.gold.par.length, 105);
  assert.deepEqual(CONFIG.levels.filter((l) => l.recruit).map((l) => l.n), [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105]);
  assert.deepEqual(CONFIG.levels.filter((l) => l.boss).map((l) => l.n), [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
  const sw = CONFIG.levels.filter((l) => l.handSwitchAt > 0);
  assert.deepEqual(sw.map((l) => l.n), [33, 37, 41, 45, 49, 53, 55, 59, 63, 67, 71, 74, 78, 82, 86, 89, 92, 95, 98, 102, 105]);
  for (const l of sw) {
    assert.equal(l.switchHand, l.hand === "r" ? "l" : "r"); // to the other hand (55 begins left and goes right)
    assert.ok(Object.keys(l.switchSet).length >= 6);
  }
});

test("Mid-level hand switch triggers at 50% enemies killed and swaps to left-hand bass clef", () => {
  const g = core.createGame({ cfg: CONFIG, level: 33, seed: 5 });
  assert.equal(g.hand, "r");
  assert.equal(g.handSwitched, false);
  stepSecs(g, 2.0); // enter fight

  const half = Math.ceil(g.stats.total * 0.5);
  g.stats.killed = half - 1;
  stepSecs(g, 0.1);
  assert.equal(g.handSwitched, false, "Should not switch before 50% kills");

  g.stats.killed = half;
  stepSecs(g, 0.05);
  const evs = core.drain(g);
  assert.equal(g.handSwitched, true);
  assert.equal(g.hand, "l");
  assert.equal(g.H.clef, "bass");
  assert.ok(evs.some((e) => e.type === "hand-switch" && e.hand === "l"));
  for (const p of Object.values(g.phrases)) {
    for (const n of p.notes) assert.ok(n <= CONFIG.hands.l.high, `Switched phrase note ${n} exceeds L high`);
  }
});

test("Treasure chest schedule (2-5 level gaps), chord/scale reps, and coins paid in scale notes work cleanly", () => {
  for (const seed of [1, 7, 42, 99]) {
    const arr = [...chestSchedule(seed, 50, CONFIG)].sort((a, b) => a - b);
    assert.ok(arr.length >= 8 && arr[0] >= 2 && arr[0] <= 5);
    for (let i = 1; i < arr.length; i++) {
      const gap = arr[i] - arr[i - 1];
      assert.ok(gap >= 2 && gap <= 5, `Chest gap ${gap} out of [2, 5] range`);
    }
  }

  // The multiplier climbs every 15 notes paid: 1x for notes 1-15, 2x for 16-30, 3x for 31-45, 4x for 46-60, 5x after
  assert.deepEqual(
    [0, 14, 15, 29, 30, 44, 45, 59, 60, 200].map((paid) => treasureRateAt(paid, CONFIG)),
    [1, 1, 2, 2, 3, 3, 4, 4, 5, 5],
  );

  // Chord test: a chord pays 3 notes, so C-E-G * 14 reps = 42 notes = 15*1 + 15*2 + 12*3 = 81 coins
  const chChord = createTreasureChallenge(CONFIG, { seed: 1, level: 2, control: "piano", index: 0 });
  assert.equal(chChord.name, "C Major Chord (C-E-G)");
  assert.equal(chChord.phase, "countdown");
  assert.equal(chChord.rate, 1);
  stepTreasure(chChord, 3.0);
  assert.equal(chChord.phase, "active");
  const expectedCoinsByRep = [3, 6, 9, 12, 15, 21, 27, 33, 39, 45, 54, 63, 72, 81];
  for (let rep = 0; rep < 14; rep++) {
    treasureNoteOn(chChord, 60);
    treasureNoteOn(chChord, 64);
    const res = treasureNoteOn(chChord, 67);
    assert.equal(res.repScored, true);
    assert.equal(chChord.coins, expectedCoinsByRep[rep], `rep ${rep + 1} coin total mismatch`);
    stepTreasure(chChord, 0.25);
  }
  assert.equal(chChord.reps, 14);
  assert.equal(chChord.coins, 81);
  assert.equal(chChord.rate, 3);
  // Stepping past duration must lock phase="done" without clobbering escalated coins
  stepTreasure(chChord, chChord.duration + 1);
  assert.equal(chChord.phase, "done");
  assert.equal(chChord.coins, 81);

  // Scale test: every right note pays as it is played; C Major 5-Note Scale * 6 reps = 30 notes = 15*1 + 15*2 = 45 coins
  const chScale5 = createTreasureChallenge(CONFIG, { seed: 1, level: 2, control: "piano", index: 7 });
  assert.equal(chScale5.name, "C Major 5-Note Scale (C-D-E-F-G)");
  stepTreasure(chScale5, 3.0);
  treasureNoteOn(chScale5, 60);
  assert.equal(chScale5.coins, 1, "the first right note pays at once");
  assert.equal(treasureNoteOn(chScale5, 61).matched, false, "a wrong note pays nothing");
  for (const n of [62, 64, 65, 67]) treasureNoteOn(chScale5, n);
  for (let rep = 1; rep < 6; rep++) {
    for (const n of [60, 62, 64, 65, 67]) treasureNoteOn(chScale5, n);
  }
  assert.equal(chScale5.reps, 6);
  assert.equal(chScale5.coins, 45);
  assert.equal(chScale5.rate, 3);

  // Full 7-note scale * 5 reps = 35 notes = 15*1 + 15*2 + 5*3 = 60 coins
  const chScale7 = createTreasureChallenge(CONFIG, { seed: 1, level: 2, control: "piano", index: 8 });
  assert.equal(chScale7.notesPerRep, 7);
  stepTreasure(chScale7, 3.0);
  for (let rep = 0; rep < 5; rep++) {
    for (const n of [60, 62, 64, 65, 67, 69, 71]) treasureNoteOn(chScale7, n);
  }
  assert.equal(chScale7.coins, 60);

  // Non-Piano burst tap mode: a tap pays half a note, so 40 taps = 20 notes = 15*1 + 5*2 = 25 coins
  const chMouse = createTreasureChallenge(CONFIG, { seed: 1, level: 2, control: "mouse" });
  assert.equal(chMouse.kind, "burst");
  stepTreasure(chMouse, 3.0);
  for (let i = 0; i < 40; i++) treasureTap(chMouse);
  assert.equal(chMouse.coins, 25);
  assert.equal(chMouse.rate, 2);

  // Core chest touch + coin award
  const g = core.createGame({ cfg: CONFIG, level: 2, seed: 1, chest: true });
  assert.ok(g.chest && !g.chest.open);
  g.wizard.x = g.chest.x;
  g.wizard.z = g.chest.z;
  stepSecs(g, 0.05);
  const evs = core.drain(g);
  assert.equal(g.chest.open, true);
  assert.ok(evs.some((e) => e.type === "chest"));
  core.awardChestCoins(g, 30);
  assert.equal(g.stats.coins, 30);
});

test("Enemy ranged projectiles hit allied units standing in their path", () => {
  const g = core.createGame({
    cfg: CONFIG,
    level: 10,
    seed: 3,
    allies: [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.2 }],
  });
  stepSecs(g, 2.0); // enter fight
  const ally = g.allies[0];
  const hp0 = ally.hp;
  const wizHp0 = g.wizard.hp;

  // Position ally directly between an incoming enemy bolt and the wizard
  ally.x = g.wizard.x + 120;
  ally.z = g.wizard.z;
  g.spells.push({
    id: 9999,
    from: 1,
    x: g.wizard.x + 180,
    z: g.wizard.z,
    dir: -1,
    went: 0,
    hit: 12,
    K: { speed: 400, depth: 0.14, life: 900, dart: true },
  });

  // Step briefly so bolt crosses ally.x before reaching wizard.x
  for (let i = 0; i < 30; i++) core.step(g, 1 / 60);
  const evs = core.drain(g);
  assert.ok(ally.hp < hp0, `Ally should take ranged damage (${hp0} -> ${ally.hp})`);
  assert.equal(g.wizard.hp, wizHp0, "Consumed ranged projectile must not continue through to hit wizard");
  assert.ok(evs.some((e) => e.type === "allyhurt" && e.ally === ally.id));
});

test("E2E Playwright: the maps of 105 levels, hand switch modal, Treasure Chest, and tilted 2.5D + Mouse aim", async () => {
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

    // 1. Verify the street maps show the levels when unlocked: map 4 holds 46 to 60 (53 and 58 with stops of their own, though the gate and the fair come back), map 3 holds 31
    await page.evaluate(() => {
      __vad.run.reached = 50;
      __vad.run.won = Array.from({ length: 49 }, (_, i) => i + 1);
      __vad.run.mapPage = 3;
      __vad.UI.openMap(50);
    });
    await page.waitForSelector("#map.show", { timeout: 5000 });
    const mapInfo = await page.evaluate(() => ({
      plCount: document.querySelectorAll("#map-sheet .mp-scroll .pl").length,
      comingCount: document.querySelectorAll("#map-sheet .mp-scroll .pl.coming").length,
      lvCount: document.querySelectorAll("#map-sheet .lv").length,
      has46: !!document.querySelector('#map-sheet [data-n="46"]'),
      has50: !!document.querySelector('#map-sheet [data-n="50"]'),
      laneSpan: __vad.G.view.lane(1) - __vad.G.view.lane(0),
    }));
    assert.equal(mapInfo.plCount, 15);
    assert.equal(mapInfo.comingCount, 0); // no level still to come
    assert.equal(mapInfo.lvCount, 0); // 53 is the city gate again and 58 the fair, each a stop of its own
    assert.equal(mapInfo.has46, true);
    assert.equal(mapInfo.has50, true);
    assert.ok(mapInfo.laneSpan >= 165, `Tilted laneDepth expected >=165, got ${mapInfo.laneSpan}`);
    await page.evaluate(() => __vad.UI.openMap(31));
    assert.equal(await page.evaluate(() => !!document.querySelector('#map-sheet [data-n="31"]') && document.querySelectorAll("#map-sheet .mp-scroll .pl").length), 15);

    // 2. Mid-level Left-Hand Switch in Piano mode (level 33)
    await page.evaluate(() => {
      __vad.opt.taught.r = true;
      __vad.opt.taught.l = true;
      __vad.play(33, { chest: false });
    });
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 33);
    await page.evaluate(() => {
      const g = __vad.G.game;
      g.phase = "fight";
      g.stats.killed = Math.ceil(g.stats.total * 0.5);
    });
    await page.waitForSelector("#hand-switch.show", { timeout: 5000 });
    const hsState = await page.evaluate(() => ({
      hand: __vad.G.game.hand,
      frozen: __vad.G.frozen,
      hudHandVisible: !document.getElementById("hud-hand").hidden,
      headText: document.getElementById("hs-head").textContent,
    }));
    assert.equal(hsState.hand, "l");
    assert.equal(hsState.frozen, true);
    assert.equal(hsState.hudHandVisible, true);
    assert.match(hsState.headText, /left hand/i);

    await page.click("#hs-go");
    await page.waitForFunction(() => !document.getElementById("hand-switch").classList.contains("show") && !__vad.G.frozen);

    // 3. Verify Hand Switch modal is skipped in Non-Piano mode
    await page.evaluate(() => {
      __vad.setControl("mouse");
      __vad.play(37, { chest: false });
    });
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 37);
    await page.evaluate(() => {
      const g = __vad.G.game;
      g.phase = "fight";
      g.stats.killed = Math.ceil(g.stats.total * 0.5);
    });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => __vad.G.handSwitchOpen), 0, "Non-Piano mode skips hand-switch modal");

    // 4. Treasure Chest Challenge in Piano mode (forced via play option)
    await page.evaluate(() => {
      __vad.setControl("piano");
      __vad.play(2, { chest: true });
    });
    await page.waitForFunction(() => __vad.G.screen === "play" && !!__vad.G.game?.chest);
    await page.evaluate(() => {
      const g = __vad.G.game;
      g.wizard.x = g.chest.x;
      g.wizard.z = g.chest.z;
    });
    await page.waitForSelector("#treasure.show", { timeout: 5000 });
    await page.waitForFunction(() => __vad.G.treasure?.phase === "active", null, { timeout: 6000 });

    // Play the target challenge notes cleanly to score reps + coins
    await page.evaluate(() => {
      const ch = __vad.G.treasure;
      if (ch.kind === "chord") {
        for (const n of ch.notes) { __vad.press(n, 0.7, "midi"); __vad.lift(n); }
      } else {
        for (const n of ch.notes) { __vad.press(n, 0.7, "midi"); __vad.lift(n); }
      }
    });
    await page.waitForTimeout(80);
    const chestProgress = await page.evaluate(() => ({
      reps: __vad.G.treasure.reps,
      coins: __vad.G.treasure.coins,
      hasSvgKeys: !!document.querySelector("#tr-board svg.tr-keys"),
    }));
    assert.ok(chestProgress.reps >= 1 && chestProgress.coins >= 3);
    assert.equal(chestProgress.hasSvgKeys, true);

    // Wait for challenge timer to finish and credit coins
    await page.waitForFunction(() => __vad.G.treasure?.phase === "done", null, { timeout: 12000 });
    const credited = await page.evaluate(() => __vad.G.game.stats.coins);
    assert.ok(credited >= 3, `Coins should be credited after treasure timer (${credited})`);
    if (await page.isVisible("#tr-go")) await page.click("#tr-go");

    // 5. Tilted ground View zoom + Non-Piano unproject mouse aim test
    await page.evaluate(() => {
      __vad.setControl("mouse");
      __vad.play(1, { chest: false });
    });
    await page.waitForFunction(() => __vad.G.screen === "play");
    await page.evaluate(() => {
      __vad.setZoom(1.3);
      const g = __vad.G.game;
      g.phase = "fight";
      g.wizard.mana = 30;
    });
    await page.mouse.move(1020, 460);
    await page.mouse.click(1020, 460);
    await page.waitForTimeout(60);
    const aimRes = await page.evaluate(() => ({
      fired: __vad.G.game.stats.fired,
      zoom: __vad.opt.zoom,
      mouseActive: __vad.G.mouse.active,
      az: __vad.G.mouse.az,
    }));
    assert.ok(aimRes.fired >= 1 && aimRes.mouseActive && Number.isFinite(aimRes.az));

    assert.deepEqual(errors, [], `Drop 2 E2E errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
