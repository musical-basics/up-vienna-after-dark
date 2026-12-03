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

      // Check Vienna (first 15 levels) and tall written-out bass figures across letters=true and letters=false
      const { buildPhrase } = await import("./js/phrases.js");
      // tall beamed bass figures, written out (the broken chords under a tune): what the cards must fit
      const L2 = { n: 0, set: { "lh-am": buildPhrase("lh-am", { hand: "l", text: "A2s E3s A3s" }), "lh-e7": buildPhrase("lh-e7", { hand: "l", text: "E2s E3s G#3s" }), "lh-c": buildPhrase("lh-c", { hand: "l", text: "C3s G3s C4s" }), "lh-g": buildPhrase("lh-g", { hand: "l", text: "G2s G3s B3s" }) } };
      const overflows = [];
      let checked = 0;
      let tallBassShrunk = null;

      for (const campId of ["vienna"]) {
        const levels = [...CONFIG.levels.slice(0, 15), { ...L2, sets: { l: L2.set } }];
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
                  enemies: [{ id: 1, kind: L.boss ? "bellringer" : "mouse", hp: 20, maxHp: 20, x: 760, z: 0.5, y: 0, phrase: id, golden: false, K: CONFIG.enemies[L.boss ? "bellringer" : "mouse"] }],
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
                if (L.n === 0 && id === "lh-e7" && letters) {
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
