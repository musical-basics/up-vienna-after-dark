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

test("All engraved cards fit stems, beams, clefs, and ledger lines 100% inside the cream frame window", async () => {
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

    const audit = await page.evaluate(async () => {
      const { engrave } = await import("./js/notation.js");
      const { createCards } = await import("./js/cards.js");
      const { CONFIG } = await import("./js/config.js");

      // Check both Fur Elise (all 11 levels) and Vienna (first 15 levels) across letters=true and letters=false
      const overflows = [];
      let checked = 0;
      let tallBassShrunk = null;

      for (const campId of ["furelise", "vienna"]) {
        __vad.setCampaign(campId);
        const levels = campId === "furelise" ? CONFIG.levels : CONFIG.levels.slice(0, 15);
        for (const L of levels) {
          for (const h of Object.keys(L.sets || {})) {
            for (const [id, p] of Object.entries(L.sets[h])) {
              const eng = await engrave(p);
              for (const letters of [false, true]) {
                checked++;
                // Run a minimal 1-enemy step through real createCards to verify live geometry + contentBounds
                const cards = createCards(CONFIG);
                const g = {
                  wizard: { x: 300, z: 0.5 },
                  cam: 0,
                  view: 1440,
                  cfg: CONFIG,
                  P: { damage: 5, range: 0.45 },
                  phrases: { [id]: p },
                  enemies: [{ id: 1, kind: L.boss ? "maestro" : "mouse", hp: 20, maxHp: 20, x: 760, z: 0.5, y: 0, phrase: id, golden: false, K: CONFIG.enemies[L.boss ? "maestro" : "mouse"] }],
                  allies: [],
                  spells: [],
                  bolts: [],
                  queue: [],
                  attack: null,
                };
                const stage = {
                  wiz: { tall: 112 },
                  actors: new Map([[1, { id: 1, kind: g.enemies[0].kind, x: 760, z: 0.5, y: 0, tall: 90, dead: -1, seen: true, K: { wide: 60 } }]]),
                };
                const f = {
                  view: { w: 1440, card: 1, base: 720 },
                  cardTop: 80,
                  block: [],
                  project: (x, z, y) => ({ x, y: 520 + (z - 0.5) * 140 - y }),
                };
                cards.step(g, stage, f, new Map([[p.sheet, eng]]), letters, 1 / 60);
                const cb = cards.contentBounds(1);
                const c = cards.get(1);
                if (campId === "furelise" && L.n === 2 && id === "lh-e7" && letters) {
                  tallBassShrunk = { eHigh: eng.high, sp: c.sp, baseSp: CONFIG.look.staffSpace, frame: cb.frame, notation: cb.notation };
                }
                const eps = 0.5;
                if (
                  cb.notation.l < cb.frame.l - eps ||
                  cb.notation.r > cb.frame.r + eps ||
                  cb.notation.t < cb.frame.t - eps ||
                  cb.notation.b > cb.frame.b + eps
                ) {
                  overflows.push({ campId, level: L.n, id, letters, frame: cb.frame, notation: cb.notation });
                }
              }
            }
          }
        }
      }
      return { checked, overflows, tallBassShrunk };
    });

    assert.ok(audit.checked >= 200, `Expected >=200 phrase/letter checks, got ${audit.checked}`);
    assert.ok(audit.tallBassShrunk, "Expected lh-e7 (E2-E3-G#3) measurement");
    assert.ok(audit.tallBassShrunk.eHigh < -1.2, `Expected true bbox to measure beams high above staff (got ${audit.tallBassShrunk.eHigh})`);
    assert.ok(audit.tallBassShrunk.sp < audit.tallBassShrunk.baseSp, `Expected tall beamed lh-am to shrink notation scale (${audit.tallBassShrunk.sp} < ${audit.tallBassShrunk.baseSp})`);
    assert.deepEqual(audit.overflows, [], `Notation escaped inner card frame: ${JSON.stringify(audit.overflows.slice(0, 3))}`);
    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Live Fur Elise Level 2 (bass clef beamed cards) renders cleanly on screen with zero frame overflow or card overlap", async () => {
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
    await page.evaluate(() => {
      __vad.setCampaign("furelise");
      __vad.opt.taught.r = true;
      __vad.opt.taught.l = true;
      __vad.play(2);
    });
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 2 && __vad.G.cards.list.length >= 3, null, { timeout: 10000 });
    await page.waitForTimeout(900);

    const liveCheck = await page.evaluate(() => {
      const list = __vad.G.cards.list.filter((c) => !c.spoken && !c.gone);
      const overflows = [];
      for (const c of list) {
        const b = __vad.G.cards.contentBounds(c.id);
        if (!b) continue;
        if (b.notation.t < b.frame.t - 0.5 || b.notation.b > b.frame.b + 0.5 || b.notation.l < b.frame.l - 0.5 || b.notation.r > b.frame.r + 0.5) {
          overflows.push({ id: c.id, phrase: c.phrase, frame: b.frame, notation: b.notation });
        }
      }
      let overlaps = 0;
      for (let i = 0; i < list.length; i++) {
        const a = __vad.G.cards.contentBounds(list[i].id).card;
        for (let j = i + 1; j < list.length; j++) {
          const b = __vad.G.cards.contentBounds(list[j].id).card;
          if (a.l < b.r - 0.5 && a.r > b.l + 0.5 && a.t < b.b - 0.5 && a.b > b.t + 0.5) overlaps++;
        }
      }
      return { cardCount: list.length, overflows, overlaps };
    });

    assert.ok(liveCheck.cardCount >= 3, `Expected >=3 active bass-clef cards on screen, got ${liveCheck.cardCount}`);
    assert.deepEqual(liveCheck.overflows, [], `Live Level 2 notation overflowed card frame: ${JSON.stringify(liveCheck.overflows)}`);
    assert.equal(liveCheck.overlaps, 0, `Expected 0 overlapping cards on live Level 2`);
    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

// How the cards move in a crowd (no overlap, no shaking or jumps, following while walking and
// panning) is tested in card_crowd_test.mjs.
