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

test("E2E Playwright: Für Elise Level 1 in 'Each note' and 'Charge' modes keeps creature alive and sheet music visible until final note", async () => {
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

    for (const fireMode of ["each", "charge"]) {
      await page.evaluate((mode) => {
        __vad.setCampaign("furelise");
        __vad.opt.taught.r = true;
        __vad.opt.taught.l = true;
        __vad.setControl("piano");
        __vad.setFire(mode);
        __vad.play(1);
      }, fireMode);

      await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 1);
      // Wait for first creature to come into firing range with a multi-note phrase visible
      await page.waitForFunction(() => {
        const g = __vad.G.game;
        if (!g) return false;
        return g.enemies.some((e) => e.hp > 0 && e.phrase && __vad.core.inRange(g, e) && __vad.G.cards.list.some((c) => c.id === e.id && !c.spoken));
      }, null, { timeout: 10000 });

      const targetInfo = await page.evaluate(() => {
        const g = __vad.G.game;
        const e = g.enemies.find((o) => o.hp > 0 && o.phrase && __vad.core.inRange(g, o));
        return { id: e.id, phrase: e.phrase, notes: [...g.phrases[e.phrase].notes] };
      });
      assert.ok(targetInfo.notes.length >= 4, `expected multi-note Für Elise phrase in mode=${fireMode}, got ${targetInfo.notes.length}`);

      // Freeze enemy advance briefly if needed? No - normal real-time play: play Note 1 and wait 500ms so fireball hits!
      await page.evaluate((midi) => {
        __vad.press(midi);
        __vad.lift(midi);
      }, targetInfo.notes[0]);
      await page.waitForTimeout(550);

      const afterNote1 = await page.evaluate((id) => {
        const g = __vad.G.game;
        const e = g.enemies.find((o) => o.id === id);
        const card = __vad.G.cards.list.find((c) => c.id === id);
        return {
          alive: !!(e && e.hp > 0),
          hp: e ? e.hp : 0,
          hasCard: !!card,
          spoken: card ? !!card.spoken : null,
          doneFade: card ? card.done : null,
          active: card ? !!card.active : false,
          nextIdx: card?.play?.next || [],
          attackI: g.attack?.i ?? -1,
        };
      }, targetInfo.id);

      assert.equal(afterNote1.alive, true, `[${fireMode}] Note 1 must NOT kill the creature early (hp=${afterNote1.hp})`);
      assert.equal(afterNote1.hasCard, true, `[${fireMode}] Sheet music card must still exist after Note 1`);
      assert.equal(afterNote1.spoken, false, `[${fireMode}] Card must NOT mark spoken=true after Note 1`);
      assert.ok(afterNote1.doneFade < 0.2, `[${fireMode}] Card must stay visible (doneFade=${afterNote1.doneFade})`);
      assert.equal(afterNote1.active, true, `[${fireMode}] Card must stay active after Note 1`);
      assert.equal(afterNote1.attackI, 1, `[${fireMode}] Attack progress must advance to step 1`);
      assert.ok(afterNote1.nextIdx.includes(1), `[${fireMode}] Next highlight must point to Note 2 (index 1)`);

      // Play Notes 2 .. N-1 cleanly
      for (let idx = 1; idx < targetInfo.notes.length - 1; idx++) {
        await page.evaluate((midi) => {
          __vad.press(midi);
          __vad.lift(midi);
        }, targetInfo.notes[idx]);
        await page.waitForTimeout(60);
      }
      await page.waitForTimeout(500);

      const beforeFinal = await page.evaluate((id) => {
        const g = __vad.G.game;
        const e = g.enemies.find((o) => o.id === id);
        const card = __vad.G.cards.list.find((c) => c.id === id);
        return {
          alive: !!(e && e.hp > 0),
          hp: e ? e.hp : 0,
          spoken: card ? !!card.spoken : null,
          doneFade: card ? card.done : null,
          nextIdx: card?.play?.next || [],
        };
      }, targetInfo.id);

      assert.equal(beforeFinal.alive, true, `[${fireMode}] Creature must remain alive before final note (hp=${beforeFinal.hp})`);
      assert.equal(beforeFinal.spoken, false, `[${fireMode}] Sheet music must remain visible before final note`);
      assert.ok(beforeFinal.doneFade < 0.2, `[${fireMode}] Card must not fade out before final note`);
      assert.ok(beforeFinal.nextIdx.includes(targetInfo.notes.length - 1), `[${fireMode}] Next note highlight must reach final note`);

      // Play final note N -> creature must die cleanly from the finishing blast
      const lastMidi = targetInfo.notes[targetInfo.notes.length - 1];
      await page.evaluate((midi) => {
        __vad.press(midi);
        __vad.lift(midi);
      }, lastMidi);

      await page.waitForFunction((id) => {
        const g = __vad.G.game;
        const e = g?.enemies.find((o) => o.id === id);
        return !e || e.hp <= 0;
      }, targetInfo.id, { timeout: 5000 });
    }

    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Unit: wrong note mid-phrase stays on missed note across Each, Charge, and Maestro Boss without wasting mana", () => {
  const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
  const levelsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/furelise-levels.json"), "utf8"));
  const settingsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8"));
  const cfg = { ...CONFIG, levels: compileLevels(CONFIG, levelsData, partials, settingsOf(settingsData)) };

  // 1. Each note & Charge modes on 9-note Fur Elise Level 1 creature
  for (const fire of ["each", "charge"]) {
    const g = core.createGame({ cfg, level: 1, seed: 5, fire });
    for (let i = 0; i < 80; i++) core.step(g, 0.05);
    const foe = g.enemies.find((e) => e.hp > 0 && e.phrase === "a-open" && core.inRange(g, e));
    assert.ok(foe, `Expected a-open enemy in range for mode=${fire}`);
    const P = g.phrases[foe.phrase];
    assert.equal(P.notes.length, 9);

    // Play notes 0..7 cleanly (stopping just before the final note 8)
    for (let idx = 0; idx < P.notes.length - 1; idx++) {
      assert.equal(core.keyDown(g, P.notes[idx]), "right");
      if (fire === "each") for (let s = 0; s < 12; s++) core.step(g, 0.05);
    }
    const manaBeforeMiss = g.wizard.mana;
    const stepBeforeMiss = g.attack.i;
    const hpBeforeMiss = foe.hp;
    assert.equal(stepBeforeMiss, 8);
    if (fire === "each") {
      const expectedStepDmg = core.noteDamageFor(g, foe, P);
      assert.ok(foe.hp > 0 && foe.hp < foe.maxHp, "Each mode must deal steady partial damage before final note");
      assert.ok(Math.abs(foe.hp - (foe.maxHp - 8 * expectedStepDmg)) < 0.05, "Each note must deal identical per-note damage");
    }

    // Press a wrong key (C#4 = 61, not part of any other active phrase's start note)
    assert.equal(core.keyDown(g, 61), "wrong");
    const evs = core.drain(g);
    const wrongEv = evs.find((e) => e.type === "wrong");
    assert.ok(wrongEv && wrongEv.stayed && wrongEv.at === 8);
    assert.ok(g.attack, `[${fire}] g.attack must remain active after mid-phrase miss`);
    assert.equal(g.attack.i, 8, `[${fire}] step must stay right at missed note 8`);
    assert.equal(foe.hp, hpBeforeMiss, `[${fire}] wrong note must leave enemy HP unchanged`);
    assert.equal(g.wizard.mana, manaBeforeMiss, `[${fire}] wrong note mid-phrase must not charge replay/stray mana`);

    // Play the missed final note 8 -> completes immediately and kills creature
    assert.equal(core.keyDown(g, P.notes[8]), "right");
    for (let s = 0; s < 40; s++) core.step(g, 0.05);
    assert.equal(foe.hp, 0, `[${fire}] playing missed note must complete phrase and defeat creature`);
  }

  // 1b. Wounded enemy with 1 HP left carrying a multi-note phrase dies immediately on Note 1 (no 0.5 HP floor!)
  const gLow = core.createGame({ cfg, level: 4, seed: 3, fire: "each" });
  for (let i = 0; i < 80; i++) core.step(gLow, 0.05);
  const lowFoe = gLow.enemies.find((e) => e.hp > 0 && e.phrase && core.inRange(gLow, e) && gLow.phrases[e.phrase].notes.length >= 4);
  assert.ok(lowFoe, "Expected multi-note creature on L4");
  const P4 = gLow.phrases[lowFoe.phrase];
  lowFoe.hp = 1;
  assert.equal(core.keyDown(gLow, P4.notes[0]), "right");
  assert.equal(core.spoken(gLow, lowFoe), true, "Note 1 must already commit fatal damage on 1 HP wounded foe");
  for (let s = 0; s < 20; s++) core.step(gLow, 0.05);
  assert.equal(lowFoe.hp, 0, "1 HP creature carrying multi-note phrase must die on Note 1 without replaying full phrase");

  // 2. Boss Stage 11 mid-4-measure passage wrong note stays on exact note index
  const gBoss = core.createGame({ cfg, level: 11, seed: 19, fire: "each" });
  for (let i = 0; i < 140; i++) core.step(gBoss, 0.05);
  const maestro = gBoss.enemies.find((e) => e.kind === "maestro");
  const bp = gBoss.phrases[maestro.phrase];
  for (let idx = 0; idx < 6; idx++) core.keyDown(gBoss, bp.notes[idx]);
  assert.equal(gBoss.attack.i, 6);
  assert.equal(core.keyDown(gBoss, 61), "wrong");
  assert.ok(gBoss.attack && gBoss.attack.i === 6, "Boss 4-measure passage must stay on missed note 6");
  for (let idx = 6; idx < bp.notes.length; idx++) core.keyDown(gBoss, bp.notes[idx]);
  core.step(gBoss, 0.05);
  assert.equal(maestro.boss.passageIdx, 1, "Boss passage must finish cleanly from missed note 6 without replaying 0..5");
});

test("E2E Playwright: mid-phrase miss in Fur Elise Level 1 keeps completed notes green, keeps missed note highlighted, and finishes on replay", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });

    await page.evaluate(() => {
      __vad.setCampaign("furelise");
      __vad.opt.taught.r = true;
      __vad.setControl("piano");
      __vad.setFire("each");
      __vad.play(1);
    });
    await page.waitForFunction(() => {
      const g = __vad.G.game;
      return g && g.enemies.some((e) => e.hp > 0 && e.phrase === "a-open" && __vad.core.inRange(g, e) && __vad.G.cards.list.some((c) => c.id === e.id));
    }, null, { timeout: 10000 });

    const target = await page.evaluate(() => {
      const g = __vad.G.game;
      const e = g.enemies.find((o) => o.hp > 0 && o.phrase === "a-open");
      return { id: e.id, notes: [...g.phrases[e.phrase].notes] };
    });

    // Play notes 0..6, then hit wrong key C#4 (61) instead of note 7
    for (let i = 0; i < 7; i++) {
      await page.evaluate((m) => { __vad.press(m); __vad.lift(m); }, target.notes[i]);
      await page.waitForTimeout(30);
    }
    await page.evaluate(() => { __vad.press(61); __vad.lift(61); });
    await page.waitForTimeout(80);

    const afterMiss = await page.evaluate((id) => {
      const card = __vad.G.cards.list.find((c) => c.id === id);
      return {
        attackI: __vad.G.game.attack?.i,
        doneCount: card?.play?.done.filter(Boolean).length,
        nextIdx: card?.play?.next || [],
        toast: document.getElementById("toast").textContent,
      };
    }, target.id);

    assert.equal(afterMiss.attackI, 7);
    assert.equal(afterMiss.doneCount, 7, "Notes 0..6 must stay highlighted as done on the card");
    assert.deepEqual(afterMiss.nextIdx, [7], "Card must stay highlighted right on missed note 7");
    assert.match(afterMiss.toast, /Play .* to continue/);

    // Complete remaining notes 7 & 8 -> defeats creature cleanly without replaying 0..6
    for (let i = 7; i < target.notes.length; i++) {
      await page.evaluate((m) => { __vad.press(m); __vad.lift(m); }, target.notes[i]);
      await page.waitForTimeout(40);
    }
    await page.waitForFunction((id) => {
      const e = __vad.G.game.enemies.find((o) => o.id === id);
      return !e || e.hp <= 0;
    }, target.id, { timeout: 5000 });

    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
