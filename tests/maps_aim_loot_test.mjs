import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { PLACE } from "../web/js/icons.js";
import * as core from "../web/js/core.js";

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

function stepSecs(g, secs) {
  const frames = Math.round(secs * 60);
  for (let i = 0; i < frames; i++) core.step(g, 1 / 60);
}

test("Levels 1-30 each have 30 strictly unique places wired across config, icons, settings, and levels 31-120", () => {
  assert.equal(CONFIG.levels.length, 120);
  const first30 = CONFIG.levels.filter((l) => l.n <= 30).map((l) => l.place);
  assert.equal(first30.length, 30);
  assert.equal(new Set(first30).size, 30, "Expected 30 distinct unique places across levels 1-30");

  const expectedNew = [
    "library", "gloriette", "catacombs", "naschmarkt", "carousel",
    "harbor", "ridinghall", "palmhouse", "belvedere", "organloft",
    "tramdepot", "theatre", "observatory", "canal", "citadel",
  ];
  assert.deepEqual(first30.slice(15), expectedNew);

  for (const id of first30) {
    assert.ok(CONFIG.lamps[id]?.length >= 1, `Missing CONFIG.lamps for ${id}`);
    assert.ok(CONFIG.ledges.places[id]?.length >= 3, `Missing CONFIG.ledges.places for ${id}`);
    assert.ok(PLACE[id], `Missing PLACE SVG icon for ${id}`);
    assert.ok(settings[id], `Missing settings.json entry for ${id}`);
    assert.ok(fs.existsSync(path.join(WEB, settings[id].music)), `Missing music file for ${id}`);
  }
});

test("Scaled gold & tiered loot drops (coin..mini_chest) scale cleanly from L1 to L50 and hit aerial enemies in 3D", () => {
  // 1. Gold scale curve
  const s1 = core.lootScale(CONFIG, 1);
  const s15 = core.lootScale(CONFIG, 15);
  const s30 = core.lootScale(CONFIG, 30);
  const s50 = core.lootScale(CONFIG, 50);
  assert.ok(s1 < s15 && s15 < s30 && s30 < s50, `Expected monotonic lootScale: ${s1}, ${s15}, ${s30}, ${s50}`);
  assert.ok(s50 >= 4.5, `Expected >= 4.5x scaling by level 50, got ${s50}`);

  // 2. Decomposition covers all 7 tiers cleanly with exact sums
  const d1 = core.decomposeLoot(CONFIG, 1);
  assert.deepEqual(d1, [{ kind: "coin", value: 1 }]);
  const d2 = core.decomposeLoot(CONFIG, 2);
  assert.deepEqual(d2, [{ kind: "stack_sm", value: 2 }]);
  const d3 = core.decomposeLoot(CONFIG, 3);
  assert.deepEqual(d3, [{ kind: "stack_lg", value: 3 }]);
  const d5 = core.decomposeLoot(CONFIG, 5);
  assert.deepEqual(d5, [{ kind: "bag", value: 5 }]);
  const d8 = core.decomposeLoot(CONFIG, 8);
  assert.deepEqual(d8, [{ kind: "gem", value: 8 }]);
  const d15 = core.decomposeLoot(CONFIG, 15);
  assert.deepEqual(d15, [{ kind: "diamond", value: 15 }]);
  const d25 = core.decomposeLoot(CONFIG, 25);
  assert.deepEqual(d25, [{ kind: "mini_chest", value: 25 }]);
  const d106 = core.decomposeLoot(CONFIG, 106, { boss: true });
  assert.equal(d106.reduce((a, b) => a + b.value, 0), 106);
  assert.ok(d106.some((d) => d.kind === "mini_chest"));
  assert.ok(d106.some((d) => d.kind === "diamond" || d.kind === "gem" || d.kind === "bag"));

  // 3. Pickup awards full tiered gold value
  const g50 = core.createGame({ cfg: CONFIG, level: 50, seed: 3, control: "mouse" });
  stepSecs(g50, 2.0);
  const foe50 = g50.enemies.find((e) => !e.K.boss) || g50.enemies[0];
  const preGold = g50.stats.coins;
  core.harm(g50, foe50, foe50.hp + 100, "fire");
  assert.ok(g50.coins.length >= 1, "Expected loot dropped on enemy kill");
  const totalDroppedValue = g50.coins.reduce((a, c) => a + c.value, 0);
  assert.ok(totalDroppedValue >= 5, `Expected higher scaled gold on level 50, got ${totalDroppedValue}`);
  for (const c of g50.coins) { c.x = g50.wizard.x; c.z = g50.wizard.z; c.y = 0; c.floor = 0; c.t = 1; }
  stepSecs(g50, 0.5);
  assert.equal(g50.stats.coins, preGold + totalDroppedValue);

  // 4. 3D aimed fireball climbs vertically and hits airborne crow without hitting ground foes below
  const gAir = core.createGame({ cfg: CONFIG, level: 7, seed: 2, control: "mouse" });
  stepSecs(gAir, 2.0);
  gAir.enemies = gAir.enemies.filter((e) => e.id === -999); // clear wave
  const crow = { id: 901, kind: "crow", K: CONFIG.enemies.crow, pool: Object.keys(gAir.phrases), x: gAir.wizard.x + 300, z: 0.45, y: 125, up: 0, hp: 15, maxHp: 15, hit: 5, slow: 0, slowT: 0, burn: 0, burnT: 0, marks: 0, hurt: 0, wind: -1, cast: -1, cd: 9, throwCd: 9, t: 0, hold: 0, order: 0, slot: 0, lane: 0.45, speed: 0, mode: "walk", safe: false, face: -1 };
  const groundRat = { id: 902, kind: "mouse", K: CONFIG.enemies.mouse, pool: Object.keys(gAir.phrases), x: gAir.wizard.x + 280, z: 0.45, y: 0, up: 0, hp: 10, maxHp: 10, hit: 4, slow: 0, slowT: 0, burn: 0, burnT: 0, marks: 0, hurt: 0, wind: -1, cast: -1, cd: 9, throwCd: 9, t: 0, hold: 0, order: 1, slot: 0, lane: 0.45, speed: 0, mode: "walk", safe: false, face: -1 };
  gAir.enemies.push(crow, groundRat);
  const bolt = core.fireAimed(gAir, crow.x, crow.z, crow.y + 40);
  assert.ok(bolt.h1 > bolt.h0, `Expected upward bolt trajectory: h0=${bolt.h0}, h1=${bolt.h1}`);
  stepSecs(gAir, 0.8);
  assert.ok(crow.hp < 15, `Expected flying crow to take damage from aerial shot, hp=${crow.hp}`);
  assert.equal(groundRat.hp, 10, "Aerial shot should fly above ground enemy without hitting it");
});

test("E2E: All 15 new maps render cleanly, each street map draws its 15 stops, mouse aims top 20%, and HUD has zero overlap", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
    page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });

    await page.goto(`${url}?level=16`);
    await page.waitForFunction(() => window.__vad && window.__vad.ready && __vad.G.screen === "play", null, { timeout: 30000 });

    // 1. Visit EVERY ONE of the 15 brand-new places (levels 16..30) and render frames
    for (let lv = 16; lv <= 30; lv++) {
      if (lv > 16) await page.evaluate((n) => __vad.play(n), lv);
      await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, lv, { timeout: 10000 });
      await page.waitForTimeout(140);
    }

    // 2. The street maps, one per fifteen levels: each draws its fifteen stops, none on top of another
    for (const [sel, first] of [[8, 1], [20, 16], [38, 31], [50, 46], [70, 61], [85, 76], [100, 91], [112, 106]]) {
      await page.evaluate((n) => {
        const r = __vad.run;
        r.reached = 112;
        r.won = Array.from({ length: 111 }, (_, i) => i + 1);
        r.mapPage = 7;
        __vad.UI.openMap(n);
      }, sel);
      await page.waitForSelector("#map.show #map-sheet .mp-scroll .pl", { timeout: 10000 });
      const mapStats = await page.evaluate(() => {
        const pls = [...document.querySelectorAll("#map-sheet .mp-scroll .pl")];
        const centers = pls.map((g) => {
          const m = g.getAttribute("transform").match(/translate\(([^ ]+) ([^)]+)\)/);
          return [+m[1], +m[2]];
        });
        let minDist = Infinity;
        for (let i = 0; i < centers.length; i++) {
          for (let j = i + 1; j < centers.length; j++) {
            const d = Math.hypot(centers[i][0] - centers[j][0], centers[i][1] - centers[j][1]);
            if (d < minDist) minDist = d;
          }
        }
        return { plCount: pls.length, lvCount: document.querySelectorAll("#map-sheet .lv").length, minDist };
      });
      // every level has a stop of its own: on map 4 too, where 53 comes back to the city gate and 58 to the fair, and on
      // map 5, where 65 and 68 come back to the vineyards, 67 to the fair and 73 to the workshop, and on map 6, where every
      // place comes back with a stop of its own, and on map 7, where every level is a place of its own
      const again = 0;
      assert.equal(mapStats.plCount + mapStats.lvCount, 15, `The map holding level ${sel} must draw its 15 stops`);
      assert.equal(mapStats.lvCount, again, `${again} places played again on the map holding level ${sel}`);
      assert.ok(await page.evaluate((n) => !!document.querySelector(`#map-sheet .pl[data-n="${n}"]`), first), `The map holding level ${sel} starts at level ${first}`);
      assert.ok(mapStats.minDist >= 100, `Expected non-overlapping nodes (minDist=${mapStats.minDist})`);
    }

    // 3. Test Keyboard + Mouse mode: top-20% aerial cursor aim + non-overlapping bottom HUD (#ghosts vs #action-bar)
    await page.evaluate(() => {
      const r = __vad.run;
      r.ghosts = { beethoven: true, mozart: true };
      __vad.setControl("mouse");
      __vad.play(21);
    });
    await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.control === "mouse", null, { timeout: 10000 });
    await page.waitForTimeout(1600); // reach fight phase so ghosts are ready and action bar is live

    // Move mouse pointer into the upper 15% of the viewport (y = 110 out of 900)
    await page.mouse.move(920, 110);
    await page.waitForTimeout(100);

    const aimAndHud = await page.evaluate(() => {
      const g = __vad.G.game;
      const m = __vad.G.mouse;
      const proj = __vad.G.fr?.project(m.ax, m.az, m.ah);
      const gh = document.getElementById("ghosts").getBoundingClientRect();
      const ab = document.getElementById("action-bar").getBoundingClientRect();
      const overlap = !(gh.right <= ab.left || ab.right <= gh.left || gh.bottom <= ab.top || ab.bottom <= gh.top);
      return {
        mouseAh: m.ah,
        projY: proj ? proj.y * __vad.G.view.S : null,
        ghostCount: document.querySelectorAll("#ghosts .gh").length,
        ghostBottom: gh.bottom,
        barTop: ab.top,
        overlap,
        tierCheck: !!g,
      };
    });
    assert.ok(aimAndHud.mouseAh > 140, `Expected cursor unproject height ah > 140 in sky, got ${aimAndHud.mouseAh}`);
    assert.ok(aimAndHud.projY != null && aimAndHud.projY < 180, `Expected reticle projected near top 20% (< 180px), got ${aimAndHud.projY}`);
    assert.equal(aimAndHud.ghostCount, 2, "Expected both Beethoven and Mozart ghost cards visible");
    assert.equal(aimAndHud.overlap, false, `Expected zero HUD overlap between #ghosts (bottom=${aimAndHud.ghostBottom}) and #action-bar (top=${aimAndHud.barTop})`);

    // Also render all 7 tiered loot types in 3D canvas without error
    await page.evaluate(() => {
      const g = __vad.G.game;
      const tiers = ["coin", "stack_sm", "stack_lg", "bag", "gem", "diamond", "mini_chest"];
      tiers.forEach((k, i) => {
        g.coins.push({ id: 9000 + i, x: g.wizard.x + 120 + i * 45, z: 0.5, y: 0, z1: 0.5, floor: 0, vx: 0, vy: 0, t: 1, still: true, jump: -1, golden: i >= 4, kind: k, value: 1 });
      });
    });
    await page.waitForTimeout(160);

    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
