import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";

// The title's street shows the creatures of the level you are about to play, at their own size.
// A boss is never among them: the Maestro's level (Fur Elise 11) has nobody else, so it brings the
// creatures of the levels before it, never four giant Maestros.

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
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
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

const runAt = (reached) => ({
  v: 1, seed: 42, reached, won: Array.from({ length: reached - 1 }, (_, i) => i + 1), wizard: 2, gold: 450, staff: 0, shoes: 0,
  xp: { level: 5, have: 0 }, cards: {}, allies: [], nextAlly: 1, fallen: 0, recruited: {}, spent: 0, shop: {}, bought: {},
  bag: { mana: 0, health: 0, revive: 0, grenade: 0 }, ghosts: {}, best: {}, falls: 0, todo: [], offers: {}, picked: [],
});

const attract = (page) => page.evaluate(() => {
  const { G, CONFIG } = window.__vad;
  const cast = [...G.stage.actors.values()].filter((a) => a.id >= 1000);
  const levelFoes = (n) => [...new Set((CONFIG.levels.find((l) => l.n === n)?.waves || []).flatMap((w) => w.foes.map((f) => f.kind)))];
  return {
    campaign: document.body.dataset.campaign, level: G.level,
    kinds: cast.map((a) => a.kind), bosses: cast.filter((a) => CONFIG.enemies[a.kind]?.boss || a.K?.grand).map((a) => a.kind),
    tallest: Math.max(...cast.map((a) => a.tall)), level10: levelFoes(10),
  };
});

test("The title never shows a boss: Fur Elise at the Maestro's level shows its forest creatures; Vienna is unchanged", async () => {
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
    await page.evaluate(([fe, vi]) => {
      localStorage.setItem("vienna-after-dark-cc", JSON.stringify({ campaign: "furelise", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 }));
      localStorage.setItem("vienna-after-dark-furelise-run", JSON.stringify(fe));
      localStorage.setItem("vienna-after-dark-run", JSON.stringify(vi));
    }, [runAt(11), runAt(10)]);
    await page.reload();
    await page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading").classList.contains("gone") && document.body.dataset.screen === "title", null, { timeout: 30000 });
    await page.waitForTimeout(400);

    // Fur Elise, about to play level 11 (the Maestro's Shadow)
    const fe = await attract(page);
    assert.equal(fe.campaign, "furelise");
    assert.equal(fe.level, 11);
    assert.deepEqual(fe.bosses, [], `no boss on the title: ${fe.kinds.join(", ")}`);
    assert.ok(fe.kinds.length >= 4, "a street full of creatures");
    for (const k of fe.kinds.filter((k) => k !== "mouse")) assert.ok(fe.level10.includes(k), `${k} comes from the level before the Maestro's (${fe.level10.join(", ")})`);
    assert.ok(fe.tallest < 300, `everybody at a creature's size (tallest ${fe.tallest})`);

    // switch the title to Vienna (about to play level 10, the Bellringer's): no boss either
    await page.click('#title-opt-campaign button[data-v="vienna"]');
    await page.waitForFunction(() => document.body.dataset.campaign === "vienna");
    await page.waitForTimeout(300);
    const vi = await attract(page);
    assert.equal(vi.level, 10);
    assert.deepEqual(vi.bosses, [], `no boss on the Vienna title: ${vi.kinds.join(", ")}`);
    assert.deepEqual([...new Set(vi.kinds)].sort(), ["bat", "bigmummy", "jack", "mouse", "mummy", "scarecrow"], "Vienna's title shows what it always showed for level 10");

    // and back to Fur Elise
    await page.click('#title-opt-campaign button[data-v="furelise"]');
    await page.waitForFunction(() => document.body.dataset.campaign === "furelise");
    await page.waitForTimeout(300);
    assert.deepEqual((await attract(page)).bosses, []);
    assert.deepEqual(errors, [], errors.join(" | "));
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
