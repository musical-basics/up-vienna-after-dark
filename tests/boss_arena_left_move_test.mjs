import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import * as core from "../web/js/core.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { bossOf } from "../web/js/boss.js";
import { bossArena } from "../web/js/bosses/kit.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";

const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
const viennaLevels = compileLevels(CONFIG, JSON.parse(fs.readFileSync(path.join(WEB, "data/levels.json"), "utf8")), partials, settings);
const eliseLevels = compileLevels(CONFIG, JSON.parse(fs.readFileSync(path.join(WEB, "data/elise-levels.json"), "utf8")), partials, settings);
const feuxLevels = compileLevels(CONFIG, JSON.parse(fs.readFileSync(path.join(WEB, "data/feux-levels.json"), "utf8")), partials, settings);

const cfgWith = (levels, stops = []) => ({ ...CONFIG, levels, stops });
const run = (g, secs) => { const n = Math.round(secs / CONFIG.tick); for (let i = 0; i < n; i++) core.step(g, CONFIG.tick); };

function reachBoss(g) {
  run(g, CONFIG.intro + 0.2);
  while (g.phase === "fight" || g.phase === "between") {
    const b = bossOf(g);
    if (b) {
      for (let t = 0; t < 6 && b.boss?.state !== "fight"; t += 0.1) run(g, 0.1);
      return b;
    }
    for (const e of g.enemies) e.hp = 0;
    run(g, 0.2);
    if (g.phase === "between") run(g, CONFIG.between + 0.2);
  }
  throw new Error("Never reached boss wave");
}

test("Bug A: player can move left freely in any level after advancing right (no phantom waveX-backRoom or x=140 wall)", () => {
  for (const view of [1440, 900]) {
    const g = core.createGame({ cfg: cfgWith(viennaLevels), level: 10, wizard: 8, seed: 7, view });
    g.wizard.hp = g.wizard.maxHp = 99999;
    run(g, CONFIG.intro + 0.2);
    // Move enemies out of collision lane so we test world/camera bounds cleanly
    for (const e of g.enemies) e.z = g.edge[1];
    g.wizard.z = g.edge[0];

    // Advance well to the right (keep foes in another lane so we test world/camera bounds, not body collision)
    core.move(g, "right", true);
    for (let s = 0; s < 6; s++) { for (const e of g.enemies) e.z = g.edge[1]; run(g, 1); }
    core.move(g, "right", false);
    const farRight = g.wizard.x;
    assert.ok(farRight > 1500, `expected wizard well right into level, got ${farRight}`);

    // Clear wave 1 so wave 2 starts with high waveX
    for (const e of g.enemies) e.hp = 0;
    run(g, CONFIG.between + 0.3);
    assert.equal(g.phase, "fight");
    assert.ok(g.waveX > 1500, `wave 2 started at high waveX=${g.waveX}`);

    // Now move LEFT continuously well past waveX - 460 AND past x=140 into negative coordinates
    core.move(g, "left", true);
    let prev = g.wizard.x;
    for (let s = 0; s < 12; s++) {
      for (const e of g.enemies) e.z = g.edge[1];
      run(g, 1);
      assert.ok(g.wizard.x < prev - 150, `view=${view} sec=${s + 1}: stuck moving left! prev=${prev}, now=${g.wizard.x}`);
      prev = g.wizard.x;
    }
    core.move(g, "left", false);
    assert.ok(g.wizard.x < 0, `view=${view}: should walk freely past x=140 without invisible wall (got ${g.wizard.x})`);
    // Camera follows smoothly to keep wizard on-screen at wizardAt
    run(g, 1.5);
    const expectedCam = g.wizard.x - view * CONFIG.screen.wizardAt;
    assert.ok(Math.abs(g.cam - expectedCam) < 5, `view=${view}: camera tracks left cleanly (cam=${g.cam}, expected=${expectedCam})`);
  }
});

test("Bug B: Priest level 10 boss (Bellringer) never drifts off-screen left, stays playable, and converts keep attacking", () => {
  for (const view of [1440, 900]) {
    const g = core.createGame({
      cfg: cfgWith(viennaLevels),
      level: 10,
      wizard: 8,
      converts: [{ kind: "mouse", hp: 1 }, { kind: "scarecrow", hp: 1 }, { kind: "mummy", hp: 1 }],
      seed: 11,
      view,
    });
    g.wizard.hp = g.wizard.maxHp = 99999;
    const boss = reachBoss(g);
    assert.equal(boss.kind, "bellringer");
    assert.equal(boss.boss.state, "fight");

    const checkBossVisible = (label) => {
      const A = bossArena(g);
      assert.ok(boss.x >= A.lo - 1 && boss.x <= A.hi + 1, `view=${view} ${label}: boss.x=${boss.x.toFixed(1)} outside arena [${A.lo.toFixed(1)}, ${A.hi.toFixed(1)}]`);
      assert.ok(core.onScreen(g, boss), `view=${view} ${label}: boss must be onScreen`);
      assert.ok(boss.phrase, `view=${view} ${label}: boss must have a phrase`);
      const open = core.openPhrases(g);
      const first = core.firsts(g.phrases[boss.phrase])[0];
      assert.ok(open.has(first), `view=${view} ${label}: boss phrase must be open/playable`);
    };

    // 1. Walk around and PAST the boss to its right (the exact trigger that flipped side=-1 and sent Bellringer off-screen left!)
    g.wizard.z = g.edge[0];
    boss.z = g.edge[1];
    core.move(g, "right", true);
    for (let i = 0; i < 60; i++) {
      run(g, 0.1);
      checkBossVisible(`walk-past t=${(i * 0.1).toFixed(1)}`);
    }
    core.move(g, "right", false);

    // Pause briefly: boss must reposition smoothly back into the open arena AHEAD of the wizard (never stuck left!)
    run(g, 3);
    checkBossVisible("after reposition");
    assert.ok(boss.x > g.wizard.x, `view=${view}: boss should reclaim open front arena (boss.x=${boss.x}, wizard.x=${g.wizard.x})`);

    // 2. Kite LEFT continuously for 6 seconds: boss stays cleanly inside arena, never stranded off-screen
    core.move(g, "left", true);
    for (let i = 0; i < 60; i++) {
      run(g, 0.1);
      checkBossVisible(`kite-left t=${(i * 0.1).toFixed(1)}`);
    }
    core.move(g, "left", false);

    // 3. Trigger Phase 2 (rage -> phase 2 fight) and verify again
    boss.hp = boss.maxHp * 0.45;
    run(g, 0.1);
    assert.equal(boss.boss.state, "rage");
    run(g, CONFIG.boss.rage + 0.2);
    assert.equal(boss.boss.state, "fight");
    assert.equal(boss.boss.phase, 2);
    const hpBefore = boss.hp;
    core.move(g, "right", true);
    for (let i = 0; i < 40; i++) {
      run(g, 0.1);
      checkBossVisible(`phase2-right t=${(i * 0.1).toFixed(1)}`);
    }
    core.move(g, "right", false);
    run(g, 4);
    assert.ok(boss.hp < hpBefore, `view=${view}: Priest's converts must continue damaging boss in phase 2 (${hpBefore} -> ${boss.hp})`);
  }
});

test("Bug B (all boss archetypes): walking past or kiting left keeps every boss inside visible arena", () => {
  const cases = [
    { name: "vienna L10 bellringer", levels: viennaLevels, level: 10 },
    { name: "vienna L20 baron", levels: viennaLevels, level: 20 },
    { name: "vienna L30 king", levels: viennaLevels, level: 30 },
    { name: "vienna L40 governess", levels: viennaLevels, level: 40 },
    { name: "vienna L50 snowmummy", levels: viennaLevels, level: 50 },
    { name: "vienna L110 tollknight", levels: viennaLevels, level: 110 },
    { name: "vienna L120 serpent", levels: viennaLevels, level: 120 },
    { name: "elise L10 musicbox", levels: eliseLevels, level: 10 },
    { name: "elise L20 cuckoo", levels: eliseLevels, level: 20 },
    { name: "feux L10 lantern", levels: feuxLevels, level: 10 },
    { name: "feux L30 wheel (blinks)", levels: feuxLevels, level: 30 },
  ];
  for (const c of cases) {
    const g = core.createGame({ cfg: cfgWith(c.levels), level: c.level, wizard: 8, seed: 3, view: 1440 });
    g.wizard.hp = g.wizard.maxHp = 999999;
    const boss = reachBoss(g);
    g.wizard.z = g.edge[0];
    // Walk right past boss, then kite left
    core.move(g, "right", true);
    for (let i = 0; i < 40; i++) {
      run(g, 0.1);
      if (core.bossFighting(boss)) {
        const A = bossArena(g);
        assert.ok(boss.x >= A.lo - 1 && boss.x <= A.hi + 1, `${c.name} walk-right: boss.x=${boss.x} outside [${A.lo}, ${A.hi}]`);
        assert.ok(core.onScreen(g, boss), `${c.name} walk-right: offScreen`);
      }
    }
    core.move(g, "right", false);
    core.move(g, "left", true);
    for (let i = 0; i < 40; i++) {
      run(g, 0.1);
      if (core.bossFighting(boss)) {
        const A = bossArena(g);
        assert.ok(boss.x >= A.lo - 1 && boss.x <= A.hi + 1, `${c.name} kite-left: boss.x=${boss.x} outside [${A.lo}, ${A.hi}]`);
        assert.ok(core.onScreen(g, boss), `${c.name} kite-left: offScreen`);
      }
    }
    core.move(g, "left", false);
  }
});

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
    srv.on("error", reject);
  });
}

async function startServer(port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    try { const res = await fetch(url); if (res.ok) return { child, url }; } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}

test("E2E (Playwright): Priest Level 10 boss stays in arena, notes stay 100% visible in viewport, and player moves left freely", async () => {
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    for (const vp of [{ name: "desktop", width: 1440, height: 900 }, { name: "phone", width: 390, height: 844 }]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });

      await page.goto(`${url}?level=10&wizard=8&kit=1&art=3`);
      await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
      await page.evaluate(() => {
        const { G } = window.__vad;
        G.game.wizard.hp = G.game.wizard.maxHp = 99999;
      });
      await page.waitForFunction(() => window.__vad.G.game?.phase === "fight", null, { timeout: 10000 });

      // Test 1: Walk right well into the level, then move left continuously (must NOT hit phantom wall)
      await page.evaluate(() => {
        const { G, core } = window.__vad;
        const g = G.game;
        g.wizard.z = g.edge[0];
        for (const e of g.enemies) e.z = g.edge[1];
        core.move(g, "right", true, "test");
      });
      await page.waitForTimeout(1600);
      const xRight = await page.evaluate(() => {
        const { G, core } = window.__vad;
        core.move(G.game, "right", false, "test");
        return G.game.wizard.x;
      });
      assert.ok(xRight > 550, `${vp.name}: moved right into level (x=${xRight})`);

      await page.evaluate(() => {
        const { G, core } = window.__vad;
        const g = G.game;
        g.waveX = g.wizard.x; // simulate wave starting at xRight
        g.wizard.z = g.edge[0];
        for (const e of g.enemies) e.z = g.edge[1];
        core.move(g, "left", true, "test");
      });
      await page.waitForTimeout(3200);
      const leftCheck = await page.evaluate(() => {
        const { G, core } = window.__vad;
        core.move(G.game, "left", false, "test");
        return { x: G.game.wizard.x, waveX: G.game.waveX, cam: G.game.cam };
      });
      assert.ok(leftCheck.x < leftCheck.waveX - 500, `${vp.name}: must move freely past old waveX-460 wall (x=${leftCheck.x.toFixed(1)}, waveX=${leftCheck.waveX.toFixed(1)})`);

      // Test 2: Advance to Wave 3 (Level 10 Boss: Bellringer)
      await page.evaluate(() => {
        const { G, core } = window.__vad;
        const g = G.game;
        while (g.wave < g.L.waves.length - 1) {
          for (const e of g.enemies) e.hp = 0;
          core.step(g, 0.2);
          if (g.phase === "between") core.step(g, g.cfg.between + 0.2);
        }
        const boss = g.enemies.find((e) => e.K.boss);
        while (boss && boss.boss && boss.boss.state === "enter") core.step(g, 0.1);
        g.wizard.hp = g.wizard.maxHp = 99999;
        g.wizard.z = g.edge[0];
      });
      await page.waitForTimeout(300);

      // Walk right PAST the boss and then kite left, sampling rendered card bounds & boss position every 200ms
      const samples = [];
      const sampleNow = () => page.evaluate(() => {
        const { G, core } = window.__vad;
        const g = G.game, V = G.view;
        const boss = g.enemies.find((e) => e.K.boss);
        const card = boss ? G.cards.get(boss.id) : null;
        const bounds = boss ? G.cards.contentBounds(boss.id) : null;
        const alpha = card ? Math.min(1, card.born / 0.12) * (1 - card.done) * (card.gone ? Math.max(0, 1 - card.gone / 0.2) : 1) : 0;
        return {
          phase: g.phase,
          bossState: boss?.boss?.state,
          bossPhase: boss?.boss?.phase,
          bossX: boss?.x,
          wizX: g.wizard.x,
          cam: g.cam,
          viewW: core.widthOf(g),
          onScreen: boss ? core.onScreen(g, boss) : false,
          hasPhrase: !!boss?.phrase,
          hasCard: !!card && !card.gone,
          alpha,
          card: bounds?.card || null,
          V: { w: V.w, h: V.h },
        };
      });

      // Phase 1: walk right past boss for 2.5s
      await page.evaluate(() => { window.__vad.core.move(window.__vad.G.game, "right", true, "test"); });
      for (let i = 0; i < 10; i++) { await page.waitForTimeout(250); samples.push({ step: `p1-right-${i}`, ...(await sampleNow()) }); }
      await page.evaluate(() => { window.__vad.core.move(window.__vad.G.game, "right", false, "test"); });

      // Phase 1: kite left for 2.0s
      await page.evaluate(() => { window.__vad.core.move(window.__vad.G.game, "left", true, "test"); });
      for (let i = 0; i < 8; i++) { await page.waitForTimeout(250); samples.push({ step: `p1-left-${i}`, ...(await sampleNow()) }); }
      await page.evaluate(() => { window.__vad.core.move(window.__vad.G.game, "left", false, "test"); });

      // Trigger Phase 2 and walk right + left again (step in 0.1s increments since step() caps dt at 0.25s)
      await page.evaluate(() => {
        const { G, core } = window.__vad;
        const g = G.game, boss = g.enemies.find((e) => e.K.boss);
        boss.hp = boss.maxHp * 0.45;
        core.step(g, 0.1);
        for (let t = 0; t < g.cfg.boss.rage + 0.4; t += 0.1) core.step(g, 0.1);
        core.move(g, "right", true, "test");
      });
      for (let i = 0; i < 8; i++) { await page.waitForTimeout(250); samples.push({ step: `p2-right-${i}`, ...(await sampleNow()) }); }
      await page.evaluate(() => { window.__vad.core.move(window.__vad.G.game, "right", false, "test"); });

      for (const s of samples) {
        assert.equal(s.bossState, "fight", `${vp.name} ${s.step}: boss must be fighting`);
        assert.ok(s.onScreen, `${vp.name} ${s.step}: boss off-screen (bossX=${s.bossX?.toFixed(1)}, cam=${s.cam?.toFixed(1)}, viewW=${s.viewW})`);
        assert.ok(s.bossX >= s.cam + 60 && s.bossX <= s.cam + s.viewW - 60, `${vp.name} ${s.step}: boss outside arena (${s.bossX?.toFixed(1)} not in [${(s.cam + 60).toFixed(1)}, ${(s.cam + s.viewW - 60).toFixed(1)}])`);
        assert.ok(s.hasPhrase, `${vp.name} ${s.step}: boss lost phrase`);
        assert.ok(s.hasCard && s.alpha > 0.5, `${vp.name} ${s.step}: boss card disappeared (hasCard=${s.hasCard}, alpha=${s.alpha.toFixed(2)})`);
        assert.ok(s.card && s.card.l >= 0 && s.card.r <= s.V.w + 1 && s.card.t >= 0 && s.card.b <= s.V.h + 1,
          `${vp.name} ${s.step}: boss card clipped outside viewport (${JSON.stringify(s.card)} vs ${JSON.stringify(s.V)})`);
      }

      assert.deepEqual(errors, [], `${vp.name} had browser errors: ${errors.join("; ")}`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
