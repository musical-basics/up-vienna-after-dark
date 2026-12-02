import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";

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

      // Freeze enemy advance briefly if needed? No — normal real-time play: play Note 1 and wait 500ms so fireball hits!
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
