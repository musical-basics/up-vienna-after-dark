import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevel, compileLevels, settingsOf } from "../web/js/levels.js";
import * as core from "../web/js/core.js";
import * as camp from "../web/js/campaign.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const levelsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/levels.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
CONFIG.levels = compileLevels(CONFIG, levelsData, partials, settings);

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

test("postCardAction maps >C4 to next, F#<=60 to shop, F<=60 to map", () => {
  assert.equal(camp.postCardAction(61), "next");
  assert.equal(camp.postCardAction(64), "next");
  assert.equal(camp.postCardAction(72), "next");
  assert.equal(camp.postCardAction(54), "shop"); // F#3
  assert.equal(camp.postCardAction(42), "shop"); // F#2
  assert.equal(camp.postCardAction(53), "map");  // F3
  assert.equal(camp.postCardAction(41), "map");  // F2
  assert.equal(camp.postCardAction(60), null);   // Middle C is not one of the 3 bindings
  assert.equal(camp.postCardAction(55), null);
});

test("Recruitment cadence is strictly every 5 levels (5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120)", () => {
  assert.equal(CONFIG.recruit.everyLevels, 5);
  const actual = CONFIG.levels.filter((l) => l.recruit).map((l) => l.n);
  assert.deepEqual(actual, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120]);

  const base = levelsData.levels[0];
  const syn33 = compileLevel(CONFIG, { ...base, n: 33, setting: "vineyard", recruit: { phrasesOf: 1, who: ["swordsman"] } }, partials, settings);
  const syn35 = compileLevel(CONFIG, { ...base, n: 35, setting: "vineyard" }, partials, settings);
  assert.equal(syn33.recruit, null, "level 33 must not get recruitment");
  assert.ok(syn35.recruit, "level 35 must get recruitment automatically from everyLevels");
});

test("Balance & unlimited bag item rules match Drop 1 specs", () => {
  assert.equal(CONFIG.allies.kinds.swordsman.hp, 90);
  assert.equal(CONFIG.allies.kinds.knight.hp, 132);
  assert.equal(CONFIG.allies.kinds.archer.hp, 40);
  assert.equal(CONFIG.allies.kinds.mage.hp, 44);
  assert.equal(CONFIG.allies.kinds.cannon.hp, 96);

  assert.equal(CONFIG.drops.grenade.full, 1.0);
  assert.equal(CONFIG.drops.grenade.radius, 360);
  assert.equal(CONFIG.drops.grenade.most, Infinity);
  assert.equal(CONFIG.gather, 7);

  const r = camp.newRun(1);
  r.gold = 99999;
  for (let i = 0; i < 6; i++) {
    assert.equal(camp.buy(CONFIG, r, "health"), true);
    assert.equal(camp.buy(CONFIG, r, "mana"), true);
    assert.equal(camp.buy(CONFIG, r, "grenade"), true);
  }
  assert.equal(r.bag.health, 6);
  assert.equal(r.bag.mana, 6);
  assert.equal(r.bag.grenade, 6);

  assert.equal(camp.buy(CONFIG, r, "revive"), true);
  assert.equal(camp.refused(CONFIG, r, "revive"), "full");
});

function stepSecs(g, secs) {
  const frames = Math.round(secs * 60);
  for (let i = 0; i < frames; i++) core.step(g, 1 / 60);
}

test("Hard Mode doubles enemy speed, damage, and attack rate while keeping 1x HP", () => {
  const norm = core.createGame({ cfg: CONFIG, level: 2, seed: 7, difficulty: "normal" });
  const hard = core.createGame({ cfg: CONFIG, level: 2, seed: 7, difficulty: "hard" });
  stepSecs(norm, 2.0);
  stepSecs(hard, 2.0);

  const ne = norm.enemies.find((e) => !e.up) || norm.enemies[0];
  const he = hard.enemies.find((e) => e.id === ne.id);
  assert.equal(he.hp, ne.hp, "HP must stay 1x in Hard Mode");
  assert.equal(he.hit, ne.hit * 2, "Damage must be 2x in Hard Mode");

  // Put enemy inside arena cleanly so waitAt doesn't throttle it
  ne.x = norm.wizard.x + 420;
  he.x = hard.wizard.x + 420;
  const normStartX = ne.x, hardStartX = he.x;
  stepSecs(norm, 1.0);
  stepSecs(hard, 1.0);
  const normMoved = normStartX - ne.x;
  const hardMoved = hardStartX - he.x;
  assert.ok(normMoved > 10 && hardMoved > normMoved * 1.85 && hardMoved < normMoved * 2.15, `Expected 2x move speed: norm=${normMoved}, hard=${hardMoved}`);

  // Verify 2x attack interval (cooldown/windup)
  const melee = (diff) => {
    const g = core.createGame({ cfg: CONFIG, level: 1, seed: 9, difficulty: diff });
    stepSecs(g, 2.0); // enter fight
    const e = g.enemies[0];
    e.x = g.wizard.x + 20;
    e.z = g.wizard.z;
    e.cd = 1.0;
    const hurts = [];
    for (let i = 0; i < 120; i++) {
      core.step(g, 1 / 60);
      for (const ev of core.drain(g)) if (ev.type === "hurt") hurts.push(g.t);
    }
    return hurts;
  };
  const hNorm = melee("normal");
  const hHard = melee("hard");
  assert.ok(hHard.length >= hNorm.length * 2, `Hard should strike at least 2x as often in 2s window: norm=${hNorm.length}, hard=${hHard.length}`);

  core.setDifficulty(norm, "hard");
  assert.equal(ne.hit, he.hit, "setDifficulty rescales live enemy damage");
});

test("Ghosts: Beethoven hits 8 knocks over 6.8s; Mozart heals, gives mana, and shoots golden bolts", () => {
  assert.equal(CONFIG.ghosts.beethoven.stay, 6.8);
  assert.equal(CONFIG.ghosts.beethoven.knocks, 8);

  const g = core.createGame({ cfg: CONFIG, level: 30, seed: 4, control: "mouse", ghosts: { beethoven: true } });
  stepSecs(g, 2.0); // enter fight
  // (this is about the knocks: a level 1 wizard standing among level 30's creatures for 7 s ended with 6 of his 100;
  // since every character has 30% less health, Lionel, 2026-12-04, he would fall before the eighth, so he stands)
  g.wizard.hp = g.wizard.maxHp = 1e6;
  g.wizard.mana = 5;
  for (const e of g.enemies) { e.x = g.wizard.x + 420; e.hp = 300; e.maxHp = 300; }

  // Trigger Beethoven
  assert.equal(core.useGhost(g), true);
  const events = [];
  for (let i = 0; i < 420; i++) {
    core.step(g, 1 / 60);
    events.push(...core.drain(g));
  }
  const knocks = events.filter((e) => e.type === "knock");
  const gEv = events.find((e) => e.type === "ghost");
  assert.equal(gEv.stay, 6.8);
  assert.equal(knocks.length, 8, "Beethoven must deal 8 knocks");

  // Trigger Mozart in a fresh fight
  const gm = core.createGame({ cfg: CONFIG, level: 30, seed: 4, control: "mouse", ghosts: { mozart: true } });
  stepSecs(gm, 2.0);
  gm.wizard.hp = 20;
  gm.wizard.mana = 5;
  for (const e of gm.enemies) { e.x = gm.wizard.x + 260; e.hp = 100; e.maxHp = 100; }
  const startEnemyHp = gm.enemies.reduce((s, e) => s + e.hp, 0);
  assert.equal(core.useGhost(gm), true);
  const mEvents = [];
  for (let i = 0; i < 300; i++) {
    core.step(gm, 1 / 60);
    mEvents.push(...core.drain(gm));
  }
  const ghHeal = mEvents.find((e) => e.type === "ghostheal");
  assert.ok(ghHeal && ghHeal.n > 0 && ghHeal.mana > 0, "Mozart must heal HP and restore mana");
  const mozartHits = mEvents.filter((e) => e.type === "hit" && e.by === "mozart");
  assert.ok(mozartHits.length >= 3, `Mozart should hit enemies with visible golden bolts (got ${mozartHits.length})`);
  assert.ok(gm.enemies.reduce((s, e) => s + e.hp, 0) < startEnemyHp);
});

test("Non-Piano fireAimed & enemy taunts & funny death yelps work deterministically", () => {
  const g = core.createGame({ cfg: CONFIG, level: 3, seed: 12, control: "mouse", bag: { grenade: 3 } });
  stepSecs(g, 2.0);
  const foe = g.enemies[0];
  foe.x = g.wizard.x + 260;
  foe.z = g.wizard.z;
  foe.hp = 5;

  const bolt = core.fireAimed(g, foe.x, foe.z);
  assert.equal(bolt.by, "aim");
  const evs = [];
  for (let i = 0; i < 60; i++) {
    core.step(g, 1 / 60);
    evs.push(...core.drain(g));
  }
  assert.ok(evs.some((e) => e.type === "kill" && e.enemy === foe.id), "Aimed bolt must kill target");

  // Taunts & yelps across larger group
  const gt = core.createGame({ cfg: CONFIG, level: 8, seed: 99, difficulty: "hard", control: "mouse" });
  stepSecs(gt, 2.0);
  const allEvs = [];
  gt.enemies.forEach((e, idx) => { e.x = gt.wizard.x + 30 + (idx % 3) * 15; e.z = gt.wizard.z; e.cd = 0; e.hp = 5; });
  for (let i = 0; i < 300; i++) {
    core.step(gt, 1 / 60);
    if (i % 15 === 0) core.fireAimed(gt, gt.wizard.x + 40, gt.wizard.z);
    allEvs.push(...core.drain(gt));
  }
  const taunts = allEvs.filter((e) => e.type === "taunt");
  const kills = allEvs.filter((e) => e.type === "kill");
  const yelps = kills.filter((e) => e.yelp);
  assert.ok(taunts.length >= 1, "At least one comic taunt should fire");
  assert.ok(kills.length >= 5 && yelps.length >= 1, `Expected kills (${kills.length}) and some funny death yelps (${yelps.length})`);
});

test("E2E Playwright: Piano flow (#result->#cards->F/F#/>C4), Mouse+WASD+Hard Mode, zero errors", async () => {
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

    // 1. Verify title selectors exist
    assert.ok(await page.isVisible("#title-opt-control"));
    assert.ok(await page.isVisible("#title-opt-difficulty"));

    // 2. Start Level 1 in Piano mode, win level -> #result -> press any piano key -> #cards -> post-card shortcuts
    await page.evaluate(() => {
      __vad.opt.taught.r = true;
      __vad.play(1);
    });
    await page.waitForFunction(() => __vad.G.screen === "play");

    await page.evaluate(() => {
      const g = __vad.G.game;
      g.enemies = [];
      g.coins = [];
      g.wave = g.L.waves.length - 1;
      g.phase = "outro";
      g.phaseT = 99;
    });
    await page.waitForSelector("#result.show", { timeout: 10000 });
    await page.waitForTimeout(420);

    // Any piano key on #result advances to #cards
    await page.evaluate(() => { __vad.press(60, 0.7, "midi"); __vad.lift(60); });
    await page.waitForSelector("#cards.show", { timeout: 5000 });
    await page.waitForTimeout(420);

    // Three nav buttons exist, disabled until card is picked
    const preState = await page.evaluate(() => ({
      nextDisabled: document.getElementById("cd-next").disabled,
      shopDisabled: document.getElementById("cd-shop").disabled,
      mapDisabled: document.getElementById("cd-map").disabled,
    }));
    assert.deepEqual(preState, { nextDisabled: true, shopDisabled: true, mapDisabled: true });

    // Pick card 1 via piano note (D4=62)
    await page.evaluate(() => { __vad.press(62, 0.7, "midi"); __vad.lift(62); });
    await page.waitForTimeout(1100); // Ensure it does NOT auto-close after 950ms!
    assert.equal(await page.evaluate(() => __vad.G.screen), "cards");
    assert.equal(await page.evaluate(() => document.getElementById("cd-next").disabled), false);

    // Press F3 (53) -> Look at Map
    await page.evaluate(() => { __vad.press(53, 0.7, "midi"); __vad.lift(53); });
    await page.waitForSelector("#map.show", { timeout: 5000 });

    // Reopen cards for level 2 test -> pick card -> press F#3 (54) -> Visit Shop (and verify unlimited potions!)
    await page.evaluate(() => {
      __vad.run.gold = 5000;
      __vad.run.todo = ["cards:2"];
      __vad.UI.openCards(2);
    });
    await page.waitForSelector("#cards.show");
    await page.waitForTimeout(420);
    await page.evaluate(() => { __vad.press(65, 0.7, "midi"); __vad.lift(65); });
    await page.waitForTimeout(420);
    await page.evaluate(() => { __vad.press(54, 0.7, "midi"); __vad.lift(54); });
    await page.waitForSelector("#shop.show", { timeout: 5000 });

    // Buy 4 health potions (unlimited!)
    for (let i = 0; i < 4; i++) await page.click('#sh-shelves .ware[data-id="health"]');
    assert.equal(await page.evaluate(() => __vad.run.bag.health), 4);

    // Reopen cards -> pick card -> press above middle C (E4=64) -> Continue to Next Level
    await page.evaluate(() => {
      __vad.run.todo = ["cards:2"];
      __vad.UI.openCards(2);
    });
    await page.waitForSelector("#cards.show");
    await page.waitForTimeout(420);
    await page.evaluate(() => { __vad.press(62, 0.7, "midi"); __vad.lift(62); });
    await page.waitForTimeout(420);
    await page.evaluate(() => { __vad.press(64, 0.7, "midi"); __vad.lift(64); });
    await page.waitForSelector('[data-screen="play"]', { timeout: 5000 });

    // 3. Switch to Keyboard + Mouse Mode and Hard Mode via Pause menu
    await page.keyboard.press("Escape");
    await page.waitForSelector("#pause.show", { timeout: 5000 });
    await page.click('#opt-control button[data-v="mouse"]');
    await page.click('#opt-difficulty button[data-v="hard"]');
    await page.click("#btn-resume");
    await page.waitForSelector('[data-screen="play"]');

    const mouseHardState = await page.evaluate(() => ({
      control: document.body.dataset.control,
      difficulty: document.body.dataset.difficulty,
      hudDiffVisible: !document.getElementById("hud-diff").hidden,
      actionBarVisible: getComputedStyle(document.getElementById("action-bar")).display !== "none",
      cardsEmpty: __vad.G.cards.list.length === 0,
      keysOff: document.body.classList.contains("keys-off"),
    }));
    assert.deepEqual(mouseHardState, {
      control: "mouse",
      difficulty: "hard",
      hudDiffVisible: true,
      actionBarVisible: true,
      cardsEmpty: true,
      keysOff: true,
    });

    // Test WASD movement + Mouse left-click + Spacebar + Q grenade + E ghost
    await page.evaluate(() => {
      const g = __vad.G.game;
      g.phase = "fight";
      g.grenades = 2;
      g.ghosts.beethoven = { used: false };
      g.wizard.mana = 30;
    });
    const xBefore = await page.evaluate(() => __vad.G.game.wizard.x);
    await page.keyboard.down("KeyD");
    await page.waitForTimeout(220);
    await page.keyboard.up("KeyD");
    const xAfter = await page.evaluate(() => __vad.G.game.wizard.x);
    assert.ok(xAfter > xBefore + 10, `WASD KeyD should move wizard right (${xBefore} -> ${xAfter})`);

    // Left-click on canvas & press Space -> fires aimed bolts
    await page.mouse.move(1050, 420);
    await page.mouse.click(1050, 420);
    await page.keyboard.press("Space");
    await page.waitForTimeout(50);
    const firedCount = await page.evaluate(() => __vad.G.game.stats.fired);
    assert.ok(firedCount >= 2, `Click + Space should fire aimed bolts (fired=${firedCount})`);

    // Press Q -> throw grenade, Press E -> trigger ghost
    await page.keyboard.down("KeyQ");
    await page.waitForTimeout(150);
    await page.keyboard.up("KeyQ");
    await page.keyboard.press("KeyE");
    await page.waitForTimeout(50);
    const actStats = await page.evaluate(() => ({
      thrown: __vad.G.game.stats.thrown,
      ghosts: __vad.G.game.stats.ghosts,
    }));
    assert.equal(actStats.thrown, 1);
    assert.equal(actStats.ghosts, 1);

    assert.deepEqual(errors, [], `E2E page errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Gaining a wizard level immediately restores health and mana to full post-level-up maximums", () => {
  const g = core.createGame({ cfg: CONFIG, level: 3, seed: 11, control: "mouse" });
  stepSecs(g, 2.0);
  const startLevel = g.wizard.level;
  const startMaxHp = g.wizard.maxHp;
  const startMaxMana = g.wizard.maxMana;
  const need = CONFIG.exp.first + CONFIG.exp.more * (startLevel - 1);

  // Damage wizard and drain mana just shy of leveling up
  g.wizard.hp = 22;
  g.wizard.mana = 3;
  g.wizard.xp = need - 1;

  const foe = g.enemies[0];
  foe.hp = 5;
  core.harm(g, foe, 10, "fire");
  const evs = core.drain(g);
  const lvlEv = evs.find((e) => e.type === "levelup");

  assert.ok(lvlEv, "Killing enemy past XP threshold must emit levelup event");
  assert.equal(g.wizard.level, startLevel + 1);
  // a level adds a share of his base (config exp.hp; Lionel, 2026-12-04), as a fight begun at the next level has it
  assert.equal(g.wizard.maxHp, startMaxHp + core.healthAt(CONFIG, g.P.life, startLevel + 1) - core.healthAt(CONFIG, g.P.life, startLevel));
  assert.ok(g.wizard.maxHp > startMaxHp, "and more health");
  assert.equal(g.wizard.maxMana, startMaxMana + CONFIG.exp.mana);
  assert.equal(g.wizard.hp, g.wizard.maxHp, "Health must regen to full updated maxHp on level-up");
  assert.equal(g.wizard.mana, g.wizard.maxMana, "Mana must regen to full updated maxMana on level-up");
});
