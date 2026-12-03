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

test("Multi-enemy card layout glides smoothly without teleports, rapid oscillation, overlap, or inverted front/back order", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });

    const motionStats = await page.evaluate(async () => {
      const { engrave } = await import("./js/notation.js");
      const { createCards } = await import("./js/cards.js");
      const { CONFIG } = await import("./js/config.js");

      __vad.setCampaign("furelise");
      const L2 = CONFIG.levels[1];
      const pids = ["lh-am", "lh-e7", "lh-c", "lh-g"];
      const engraved = new Map();
      for (const id of pids) {
        const p = L2.set[id];
        engraved.set(p.sheet, await engrave(p));
      }

      const cards = createCards(CONFIG);
      const dt = 1 / 60;
      const g = {
        wizard: { x: 260, z: 0.5 },
        cam: 0,
        view: 1440,
        cfg: CONFIG,
        P: { damage: 5, range: 0.45 },
        phrases: L2.set,
        // 4 creatures crowded near each other: id 1 is a FRONT frog (z=0.90), id 2 is BACK (z=0.14) at nearly equal gap!
        enemies: [
          { id: 1, kind: "frog", hp: 10, maxHp: 10, x: 760, z: 0.90, y: 0, phrase: "lh-am", golden: false, K: CONFIG.enemies.frog },
          { id: 2, kind: "hedgehog", hp: 10, maxHp: 10, x: 752, z: 0.14, y: 0, phrase: "lh-e7", golden: false, K: CONFIG.enemies.hedgehog },
          { id: 3, kind: "cabbage", hp: 15, maxHp: 15, x: 790, z: 0.50, y: 0, phrase: "lh-c", golden: false, K: CONFIG.enemies.cabbage },
          { id: 4, kind: "bat", hp: 10, maxHp: 10, x: 830, z: 0.35, y: 95, phrase: "lh-g", golden: false, K: CONFIG.enemies.bat },
        ],
        allies: [],
        spells: [],
        bolts: [],
        queue: [],
        attack: null,
      };
      const actors = new Map(
        g.enemies.map((e) => [e.id, { id: e.id, kind: e.kind, x: e.x, z: e.z, y: e.y, tall: 82, dead: -1, seen: true, K: { wide: 68 } }])
      );
      const stage = { wiz: { tall: 112 }, actors };
      const f = {
        view: { w: 1440, card: 1, base: 720 },
        cardTop: 72,
        block: [],
        project: (x, z, y) => ({ x, y: 500 + (z - 0.5) * 160 - y }),
      };

      const prevPos = new Map();
      const signFlips = new Map([[1, 0], [2, 0], [3, 0], [4, 0]]);
      const lastDx = new Map();
      let maxStep = 0;
      let overlapFrames = 0;
      let frontBehindBackCount = 0;

      // Simulate 180 frames with frog hops (0..90px), bat bobs, and +/-10px horizontal bobbing jitter
      for (let frame = 0; frame < 180; frame++) {
        const t = frame * dt;
        // Frogs hop and jitter slightly back & forth; all slowly approach wizard
        g.enemies[0].x = 760 - t * 40 + Math.sin(t * 9) * 10;
        actors.get(1).x = g.enemies[0].x;
        actors.get(1).y = Math.max(0, Math.sin(t * 7)) * 88; // big frog hop!

        g.enemies[1].x = 752 - t * 42 + Math.cos(t * 8) * 10;
        actors.get(2).x = g.enemies[1].x;

        g.enemies[2].x = 790 - t * 32 + Math.sin(t * 5) * 8;
        actors.get(3).x = g.enemies[2].x;

        g.enemies[3].x = 830 - t * 38;
        actors.get(4).x = g.enemies[3].x;
        actors.get(4).y = 95 + Math.sin(t * 10) * 18;

        cards.step(g, stage, f, engraved, true, dt);

        const rects = [];
        for (const e of g.enemies) {
          const c = cards.get(e.id);
          rects.push({ id: e.id, l: c.x - c.w / 2, r: c.x + c.w / 2, t: c.y - c.h, b: c.y, x: c.x, y: c.y });
          if (prevPos.has(e.id)) {
            const p = prevPos.get(e.id);
            const dx = c.x - p.x;
            const d = Math.hypot(dx, c.y - p.y);
            if (d > maxStep) maxStep = d;
            if (frame > 30 && Math.abs(dx) > 0.35) {
              const s = Math.sign(dx);
              if (lastDx.has(e.id) && lastDx.get(e.id) !== s) {
                signFlips.set(e.id, signFlips.get(e.id) + 1);
              }
              lastDx.set(e.id, s);
            }
          }
          prevPos.set(e.id, { x: c.x, y: c.y });
        }

        // Check zero overlap between any two cards
        let hasOverlap = false;
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i], b = rects[j];
            if (a.l < b.r - 0.5 && a.r > b.l + 0.5 && a.t < b.b - 0.5 && a.b > b.t + 0.5) hasOverlap = true;
          }
        }
        if (hasOverlap) overlapFrames++;

        // Front frog (#1, z=0.90) should stay ahead/lower (larger y) than back creature (#2, z=0.14)
        const cFront = cards.get(1), cBack = cards.get(2);
        const listIdxFront = cards.list.findIndex((c) => c.id === 1);
        const listIdxBack = cards.list.findIndex((c) => c.id === 2);
        if (cFront.y < cBack.y - 4 || listIdxFront < listIdxBack) frontBehindBackCount++;
      }

      return {
        maxStep,
        overlapFrames,
        frontBehindBackCount,
        maxSignFlips: Math.max(...signFlips.values()),
      };
    });

    assert.ok(motionStats.maxStep <= 10, `Expected velocity-capped smooth step (<=10px/frame), got ${motionStats.maxStep.toFixed(2)}`);
    assert.equal(motionStats.overlapFrames, 0, `Expected 0 frames with card overlap, got ${motionStats.overlapFrames}`);
    assert.equal(motionStats.frontBehindBackCount, 0, `Front frog card must never sit behind/above back creature card (violations=${motionStats.frontBehindBackCount})`);
    assert.ok(motionStats.maxSignFlips <= 3, `Expected hysteresis to eliminate back-and-forth shaking (flips=${motionStats.maxSignFlips})`);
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

test("A card stays with its creature while it walks and while the camera pans; only the re-sort nudge is damped", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });

    const follow = await page.evaluate(async () => {
      const { engrave } = await import("./js/notation.js");
      const { createCards } = await import("./js/cards.js");
      const { CONFIG } = await import("./js/config.js");
      __vad.setCampaign("furelise");
      const L2 = CONFIG.levels[1];
      const engraved = new Map();
      for (const id of ["lh-am", "lh-e7"]) engraved.set(L2.set[id].sheet, await engrave(L2.set[id]));
      const dt = 1 / 60;
      const project = (x, z, y) => ({ x, y: 500 + (z - 0.5) * 160 - y });
      const f = { view: { w: 1440, card: 1, base: 720 }, cardTop: 72, block: [], project };

      // runs creatures along a path; returns how far each card strays from where it sits over its
      // head when they all stand still (rest: the offsets of a still run, measured the same way)
      function run(list, path, frames, rest = null) {
        const cards = createCards(CONFIG);
        const g = { wizard: { x: 200, z: 0.5 }, cam: 0, view: 1440, cfg: CONFIG, P: { damage: 5, range: 0.45 }, phrases: L2.set, enemies: [], allies: [], spells: [], bolts: [], queue: [], attack: null };
        g.enemies = list.map((o) => ({ id: o.id, kind: o.kind, hp: 10, maxHp: 10, x: o.x, z: o.z, y: 0, phrase: o.phrase, golden: false, K: CONFIG.enemies[o.kind] }));
        const actors = new Map(g.enemies.map((e) => [e.id, { id: e.id, kind: e.kind, x: e.x, z: e.z, y: 0, tall: 82, dead: -1, seen: true, K: { wide: 68 } }]));
        const stage = { wiz: { tall: 112 }, actors };
        const offs = new Map();
        let worst = 0;
        for (let frame = 0; frame < frames; frame++) {
          const t = frame * dt;
          for (const [i, e] of g.enemies.entries()) { e.x = path(list[i].x, t); actors.get(e.id).x = e.x; }
          cards.step(g, stage, f, engraved, true, dt);
          if (frame < 45) continue;                                   // first placement settles
          for (const e of g.enemies) {
            const c = cards.get(e.id), off = { x: c.x - e.x, y: c.y };
            offs.set(e.id, off);
            if (rest) worst = Math.max(worst, Math.abs(off.x - rest.get(e.id).x), Math.abs(off.y - rest.get(e.id).y));
          }
        }
        return { worst: +worst.toFixed(1), offs };
      }
      const still = (x0) => x0;
      const one = [{ id: 1, kind: "mouse", x: 1100, z: 0.5, phrase: "lh-am" }];
      const two = [{ id: 1, kind: "mouse", x: 1000, z: 0.3, phrase: "lh-am" }, { id: 2, kind: "hedgehog", x: 1030, z: 0.7, phrase: "lh-e7" }];
      const restOne = run(one, still, 90).offs, restTwo = run(two, still, 90).offs;
      return {
        // one mouse walking in at 60 a second
        walk: run(one, (x0, t) => x0 - 60 * t, 200, restOne).worst,
        // the wizard walks and the camera follows: everybody slides across the screen at 235 a second
        pan: run(one, (x0, t) => x0 + 150 - 235 * t, 150, restOne).worst,
        // two side by side, their cards placed apart: both walk together and keep their places
        pair: run(two, (x0, t) => x0 - 70 * t, 200, restTwo).worst,
      };
    });

    assert.ok(follow.walk <= 14, `card trails its walking creature by ${follow.walk}px (must stay within 14px)`);
    assert.ok(follow.pan <= 14, `card trails its creature during a camera pan by ${follow.pan}px (must stay within 14px)`);
    assert.ok(follow.pair <= 14, `cards of two walking creatures drift ${follow.pair}px from their places (must stay within 14px)`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
