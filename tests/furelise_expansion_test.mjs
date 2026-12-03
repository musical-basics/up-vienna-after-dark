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

test("Fur Elise L1-L10 spread waves into 2-3 foes gated strictly by increasing map checkpoints", () => {
  const { cfg } = loadFurElise();

  // 1. Structural pacing check across all 10 trail levels
  for (const L of cfg.levels.slice(0, 10)) {
    assert.ok(L.waves.length >= 5, `L${L.n} expected >= 5 spaced encounters, got ${L.waves.length}`);
    let prevAt = -1;
    let handSwitches = 0;
    let prevHand = null;
    for (let wi = 0; wi < L.waves.length; wi++) {
      const w = L.waves[wi];
      assert.ok(w.foes.length >= 2 && w.foes.length <= 3, `L${L.n} wave ${wi} has ${w.foes.length} foes (expected 2..3)`);
      assert.equal(typeof w.at, "number", `L${L.n} wave ${wi} missing map checkpoint 'at'`);
      if (wi === 0) assert.equal(w.at, 0, `L${L.n} wave 0 must trigger at 0`);
      else assert.ok(w.at - prevAt >= 600, `L${L.n} wave ${wi} checkpoint gap ${w.at - prevAt} < 600px`);
      prevAt = w.at;
      if (prevHand && w.hand !== prevHand) handSwitches++;
      prevHand = w.hand;
    }
    assert.ok(handSwitches <= 1, `L${L.n} has ${handSwitches} hand switches (expected <= 1)`);
    assert.ok(L.length >= prevAt + 1000, `L${L.n} trail length ${L.length} must exceed final checkpoint ${prevAt}`);
  }

  // 2. Runtime core.js check on Level 1: later waves MUST NOT spawn until wizard walks to checkpoint
  const g1 = core.createGame({ cfg, level: 1, seed: 7 });
  assert.ok(g1.enemies.length <= 3, `L1 starts with <= 3 foes, got ${g1.enemies.length}`);
  for (let i = 0; i < 60; i++) core.step(g1, 0.05);
  // Simulate fast note reading (high paceN / briskness) with 1 foe alive: rush() must NOT pull Wave 1 early!
  g1.paceN = 20; g1.pace = cfg.pace.quick;
  for (const e of g1.enemies.slice(1)) core.harm(g1, e, 999, "fire");
  for (let i = 0; i < 40; i++) core.step(g1, 0.05);
  assert.equal(g1.wave, 0, "Fast reading before checkpoint must NOT spawn Wave 1 early");

  // Clear remaining Wave 0 foe while stationary: Wave 1 MUST stay unspawned until wizard reaches wave[1].at
  for (const e of g1.enemies) core.harm(g1, e, 999, "fire");
  for (let i = 0; i < 100; i++) { core.step(g1, 0.05); core.drain(g1); }
  assert.equal(g1.wave, 0, "Cleared Wave 0 without walking must wait for map checkpoint");
  assert.equal(g1.enemies.length, 0, "No Wave 1 enemies may spawn before wizard reaches Wave 1 checkpoint");
  assert.equal(g1.phase, "between");

  // Walk partway (still < wave[1].at): Wave 1 remains unspawned
  const target1 = g1.L.waves[1].at;
  core.move(g1, "right", true);
  while (g1.wizard.x < target1 - 120) core.step(g1, 0.05);
  assert.equal(g1.wave, 0, "Wave 1 must still hold just before checkpoint");
  assert.equal(g1.enemies.length, 0);

  // Cross wave[1].at checkpoint: Wave 1 immediately spawns (<= 3 foes) and Wave 2 waits for its checkpoint
  while (g1.wizard.x < target1 + 10) core.step(g1, 0.05);
  core.move(g1, "right", false);
  assert.equal(g1.wave, 1, "Reaching Wave 1 checkpoint must spawn Wave 1");
  assert.equal(g1.phase, "fight");
  assert.ok(g1.enemies.length >= 2 && g1.enemies.length <= 3, `Wave 1 spawned ${g1.enemies.length} foes`);
});

test("Multi-hand wave switches (L3) and Maestro 4-measure shuffled Boss deck (L11) work cleanly in core.js", () => {
  const { cfg } = loadFurElise();

  // 1. Level 3 groups waves by hand (4 RH checkpoints then 4 LH checkpoints): at most ONE hand switch per round
  const g3 = core.createGame({ cfg, level: 3, seed: 7 });
  assert.equal(g3.hand, "r");
  for (let i = 0; i < 60; i++) core.step(g3, 0.05);
  // Advance through all RH waves by clearing & walking to each checkpoint -> stays Right Hand
  const firstLhIdx = g3.L.waves.findIndex((w) => w.hand === "l");
  assert.ok(firstLhIdx >= 2, "Level 3 should run multiple RH waves before switching to LH");
  for (let w = 0; w < firstLhIdx; w++) {
    for (const e of g3.enemies) core.harm(g3, e, 999, "fire");
    core.step(g3, 0.05);
    core.drain(g3);
    assert.equal(g3.hand, "r", `Must stay Right Hand through RH wave ${w}`);
    core.move(g3, "right", true);
    const nextAt = g3.L.waves[w + 1].at;
    for (let i = 0; i < 200 && g3.wizard.x < nextAt + 10; i++) {
      core.step(g3, 0.05);
      const evs = core.drain(g3);
      if (w + 1 === firstLhIdx && evs.some((ev) => ev.type === "hand-switch" && ev.hand === "l")) {
        g3._sawSwitch = true;
      }
    }
    core.move(g3, "right", false);
  }
  assert.equal(g3._sawSwitch, true, "expected single clean hand-switch event to left hand on first LH wave checkpoint");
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

    // Also verify Treasure Chest multiplier badge (#tr-rate) escalates live from 1x -> 2x -> 3x gold/note
    await page.evaluate(() => {
      __vad.play(2, { chest: true });
    });
    await page.waitForFunction(() => __vad.G.game?.level === 2 && !!__vad.G.game.chest);
    const rateStages = await page.evaluate(() => {
      const g = __vad.G.game;
      g.wizard.x = g.chest.x;
      g.wizard.z = g.chest.z;
      __vad.core.step(g, 0.05);
      // Drive frame handler or openChest via simulated step + check treasure DOM once opened
      return !!g.chest.open;
    });
    assert.equal(rateStages, true);
    await page.waitForFunction(() => !!__vad.G.treasure, null, { timeout: 5000 });
    const badgeLabels = await page.evaluate(() => {
      const ch = __vad.G.treasure;
      ch.phase = "active";
      const labels = [document.getElementById("tr-rate")?.textContent];
      const pressAll = () => {
        if (ch.kind === "chord") for (const m of ch.notes) { __vad.press(m); __vad.lift(m); }
        else if (ch.kind === "scale") for (const m of ch.notes) { __vad.press(m); __vad.lift(m); }
        else document.getElementById("tr-tap")?.click();
      };
      const upTo = (rate) => { const at = []; for (let r = 0; r < 30 && ch.rate < rate; r++) pressAll(); at.push(ch.reps); return at[0]; };
      const twoAt = upTo(2); // 15 notes paid -> enters 2x tier
      labels.push(document.getElementById("tr-rate")?.textContent);
      const threeAt = upTo(3); // 30 notes paid -> enters 3x tier
      labels.push(document.getElementById("tr-rate")?.textContent);
      const tag = document.querySelector("#treasure .tr-tag").textContent, board = document.getElementById("tr-board").innerHTML;
      return { labels, coins: ch.coins, reps: ch.reps, twoAt, threeAt, per: ch.notesPerRep, hand: ch.hand, chHand: ch.challenge.hand, tag, leftBoard: board.includes("LEFT HAND") };
    });
    assert.deepEqual(badgeLabels.labels, ["1x gold/note", "2x gold/note", "3x gold/note"]);
    assert.equal(badgeLabels.twoAt, Math.ceil(15 / badgeLabels.per), "2x after 15 notes paid");
    assert.equal(badgeLabels.threeAt, Math.ceil(30 / badgeLabels.per), "3x after 30 notes paid");
    assert.ok(badgeLabels.coins > 0);
    // Fur Elise level 2 is a left-hand level: its chest is a left-hand challenge, and says so
    assert.equal(badgeLabels.hand, "l");
    assert.equal(badgeLabels.chHand, "l");
    assert.match(badgeLabels.tag, /Left hand/);
    assert.equal(badgeLabels.leftBoard, true);

    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Runtime E2E: full mixed-hand Fur Elise rounds (L3 and L10) switch hands strictly ONCE with zero mixed-hand enemies", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });

    await page.goto(url);
    await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });

    for (const lvl of [3, 10]) {
      await page.evaluate((n) => {
        __vad.setCampaign("furelise");
        __vad.opt.taught.r = true;
        __vad.opt.taught.l = true;
        __vad.setControl("piano");
        __vad.setFire("each");
        __vad.play(n, { chest: false });
      }, lvl);
      await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, lvl);

      // Run a deterministic full-round simulation inside the real browser runtime driving real keyDown + walk checkpoints
      const report = await page.evaluate(async () => {
        const g = __vad.G.game;
        g.wizard.mana = 9999;
        g.wizard.hp = 9999;
        g.wizard.maxHp = 9999;
        g.wizard.maxMana = 9999;
        let handChanges = 0;
        let handSwitchPopups = 0;
        let mixedHandFrames = 0;
        let prevHand = g.hand;
        let wasOpen = false;

        const obs = new MutationObserver(() => {
          const isOpen = document.body.dataset.screen === "hand-switch";
          if (isOpen && !wasOpen) handSwitchPopups++;
          wasOpen = isOpen;
        });
        obs.observe(document.body, { attributes: true, attributeFilter: ["data-screen"] });

        for (let tick = 0; tick < 2500; tick++) {
          if (g.phase === "won" || g.phase === "gather" || g.phase === "outro") break;
          g.wizard.hp = g.wizard.maxHp;
          g.wizard.mana = g.wizard.maxMana;

          if (__vad.G.handSwitchOpen) {
            if (!wasOpen) { handSwitchPopups++; wasOpen = true; }
            document.getElementById("hs-go")?.click();
            wasOpen = false;
          }
          if (g.hand !== prevHand) {
            handChanges++;
            prevHand = g.hand;
          }
          const livingHands = new Set(
            g.enemies.filter((e) => e.hp > 0 && e.phrase && g.phrases[e.phrase]).map((e) => g.phrases[e.phrase].hand),
          );
          if (livingHands.size > 1) mixedHandFrames++;

          // Walk forward whenever in between-wave checkpoint wait or an enemy is out of range
          const nextW = g.L.waves[g.wave + 1];
          const needWalk = (g.phase === "between" && !g.enemies.some((e) => e.hp > 0) && nextW?.at != null && g.wizard.x < nextW.at + 10)
            || g.enemies.some((e) => e.hp > 0 && !__vad.core.inRange(g, e));
          __vad.core.move(g, "right", needWalk);

          // Play the next required note if an enemy is in range
          const want = __vad.want;
          if (want != null) {
            __vad.press(want);
            __vad.lift(want);
          }
          __vad.core.step(g, 0.08);
          await new Promise((r) => setTimeout(r, 0));
        }
        obs.disconnect();
        return {
          phase: g.phase,
          killed: g.stats.killed,
          total: g.stats.total,
          handChanges,
          handSwitchEvents: g.handSwitches,
          handSwitchPopups,
          mixedHandFrames,
          handSwitchesField: g.handSwitches,
        };
      });

      assert.ok(/gather|outro|won/.test(report.phase), `L${lvl} should finish all waves, got phase=${report.phase} (${report.killed}/${report.total})`);
      assert.equal(report.killed, report.total, `L${lvl} must defeat every enemy`);
      assert.equal(report.handChanges, 1, `L${lvl} must change hand strictly ONCE at runtime, got ${report.handChanges}`);
      assert.equal(report.handSwitchEvents, 1, `L${lvl} must emit strictly ONE hand-switch event, got ${report.handSwitchEvents}`);
      assert.equal(report.handSwitchPopups, 1, `L${lvl} must show strictly ONE hand-switch popup, got ${report.handSwitchPopups}`);
      assert.equal(report.mixedHandFrames, 0, `L${lvl} must never have RH & LH enemies alive simultaneously`);
      assert.equal(report.handSwitchesField, 1);
    }

    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
