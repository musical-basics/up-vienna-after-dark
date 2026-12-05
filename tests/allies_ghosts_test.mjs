// Brief #3799 (Lionel): the soldiers walk with the wizard again and fight whoever comes on the screen; Mozart's ghost
// hits harder, and both ghosts have steps in the shop; a countdown on both ghosts until they can be called again.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { powersOf } from "../web/js/powers.js";
import * as core from "../web/js/core.js";
import * as camp from "../web/js/campaign.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const levelsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/levels.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
CONFIG.levels = compileLevels(CONFIG, levelsData, partials, settings);

const party = (...kinds) => kinds.map((kind, i) => ({ id: "a" + (i + 1), kind, name: "S" + (i + 1), power: 1.3 }));
const run = (g, secs, f = null) => { for (let i = 0; i < Math.round(secs * 60); i++) { core.step(g, 1 / 60); const ev = core.drain(g); if (f) f(ev); } };
const onScreen = (g) => g.enemies.filter((e) => core.alive(e) && core.onScreen(g, e));
const farthest = (g) => Math.max(...g.allies.filter((a) => a.hp > 0).map((a) => Math.abs(a.x - g.wizard.x)));
// a fight with nobody on the screen: everybody of the wave far ahead, out of sight
function emptyStreet(allies) {
  const g = core.createGame({ cfg: CONFIG, level: 25, seed: 3, allies, xp: { level: 25, have: 0 } });
  for (const e of g.enemies) e.x += 9000;
  run(g, 3);
  assert.equal(g.phase, "fight");
  assert.equal(onScreen(g).length, 0);
  return g;
}

/* ---------------------------------------------------------------- the soldiers -- */
test("soldiers keep near the wizard while nobody is on the screen: walking on, standing, walking back", () => {
  const g = emptyStreet(party("swordsman", "swordsman", "archer", "knight", "mage", "cannon", "swordsman", "swordsman"));
  const NEAR = 300;                                            // the farthest place of the escort is 200 along, and they keep pace
  const check = (what) => {
    assert.ok(farthest(g) <= NEAR, `${what}: a soldier is ${Math.round(farthest(g))} from the wizard`);
    assert.ok(g.allies.every((a) => a.prey === 0), `${what}: nobody goes for an enemy off the screen`);
  };
  check("at the start");
  core.move(g, "right", true);
  for (let s = 0; s < 6; s++) { run(g, 1); check(`walking on, ${s + 1} s`); }
  core.move(g, "right", false);
  run(g, 2); check("standing");
  // not piled on him: an escort around him, before and behind, apart in depth
  const xs = g.allies.map((a) => Math.round(a.x - g.wizard.x)), zs = new Set(g.allies.map((a) => a.z.toFixed(2)));
  assert.ok(xs.some((x) => x > 40) && xs.some((x) => x < -40), `before and behind him: ${xs}`);
  assert.ok(zs.size >= 5, `at different depths: ${[...zs]}`);
  for (let i = 0; i < g.allies.length; i++) for (let j = i + 1; j < g.allies.length; j++) {
    const a = g.allies[i], b = g.allies[j];
    assert.ok(Math.abs(a.x - b.x) > 20 || Math.abs(a.z - b.z) > 0.05, `${a.name} and ${b.name} stand in one another`);
  }
  core.move(g, "left", true);
  for (let s = 0; s < 3; s++) { run(g, 1); check(`walking back, ${s + 1} s`); }
  core.move(g, "left", false);
});

test("soldiers go for an enemy that comes on the screen, fight it, and come back to his side after", () => {
  const g = emptyStreet(party("swordsman", "swordsman", "archer", "knight"));
  const foe = g.enemies.find((e) => core.inStreet(e) && !e.K.fly && !e.K.boss && !e.K.throw);
  foe.x = g.wizard.x + 700; foe.z = 0.5; foe.hp = foe.maxHp = 40;
  assert.ok(core.onScreen(g, foe), "the enemy is on the screen");
  let blows = 0;
  run(g, 1.5);
  assert.ok(g.allies.every((a) => a.prey === foe.id), "every soldier goes for it");
  run(g, 10, (ev) => { blows += ev.filter((e) => /^ally(hit|dart|charge)$/.test(e.type)).length; });
  assert.ok(blows >= 3, `they fight it (${blows} blows)`);
  foe.hp = 0;                                                  // it is gone; nobody else is on the screen
  run(g, 4);
  assert.ok(farthest(g) <= 300, `back at his side: a soldier is ${Math.round(farthest(g))} from him`);
  assert.ok(g.allies.every((a) => a.prey === 0));
});

test("an enemy beyond the screen draws nobody, one on it does", () => {
  const g = emptyStreet(party("swordsman", "archer"));
  const foe = g.enemies.find((e) => core.inStreet(e) && !e.K.fly && !e.K.boss);
  foe.x = g.cam + core.widthOf(g) + 200; foe.z = 0.5;
  run(g, 2);
  assert.ok(!core.onScreen(g, foe));
  assert.ok(g.allies.every((a) => a.prey === 0) && farthest(g) <= 300, "off ahead: they stay with him");
  foe.x = g.cam + core.widthOf(g) - 200;
  run(g, 0.5);
  assert.ok(g.allies.every((a) => a.prey === foe.id), "on the screen: they go");
});

/* ------------------------------------------------------------------ the ghosts -- */
function haunted(who, shop = {}, foes = 3) {
  const g = core.createGame({ cfg: CONFIG, level: 30, seed: 4, control: "mouse", ghosts: { [who]: true }, shop });
  run(g, 2);
  const list = g.enemies.filter((e) => !e.K.boss);
  list.forEach((e, i) => { e.x = i < foes ? g.wizard.x + 300 + i * 60 : g.wizard.x + 9000; e.z = 0.5; e.hp = e.maxHp = 1000; e.up = 0; e.y = 0; e.safe = false; });
  g.safe = 1e9;                                                // nothing ends the level under the test
  return g;
}
// what the ghosts did, enemy by enemy (the wizard's sword swings by itself, and is not counted)
const ghostly = (g, secs) => { const by = {}; run(g, secs, (ev) => { for (const e of ev) if ((e.type === "harm" && e.by === "ghost") || (e.type === "hit" && e.by === "mozart")) by[e.enemy] = Math.round(((by[e.enemy] || 0) + e.n) * 10) / 10; }); return by; };
const growOf = (g) => 1 + CONFIG.ghosts.mozart.grow * g.grow;

test("Mozart hits harder: 6 a golden bolt, 90 a summon into three enemies (was 4.5 and 67.5); Beethoven 25.6 into each", () => {
  assert.equal(CONFIG.ghosts.mozart.damage, 6);
  assert.equal(CONFIG.ghosts.beethoven.damage, 3.2);
  const g = haunted("mozart");
  let dealt = 0;
  assert.equal(core.useGhost(g, "mozart"), true);
  run(g, 5, (ev) => { for (const e of ev) if (e.type === "hit" && e.by === "mozart") dealt += e.n; });
  const d = Math.round(6 * growOf(g) * 10) / 10;
  assert.equal(Math.round(dealt * 10) / 10, Math.round(15 * d * 10) / 10, "5 bursts of 3 bolts");
  const b = haunted("beethoven");
  core.useGhost(b, "beethoven");
  const per = Math.round(3.2 * growOf(b) * 10) / 10, each = Object.values(ghostly(b, 7));
  assert.equal(each.length, 3);
  for (const n of each) assert.equal(n, Math.round(8 * per * 10) / 10, `8 knocks of ${per} into each`);
});

test("a ghost rests, counting down, and can be called again; the shop's steps make him stronger and back sooner", () => {
  const g = haunted("beethoven");
  assert.equal(core.ghosts(g)[0].ready, true);
  core.useGhost(g, "beethoven");
  let o = core.ghosts(g)[0];
  assert.equal(o.used, true);
  assert.equal(o.of, 90);
  assert.equal(core.useGhost(g, "beethoven"), false, "not while he rests");
  run(g, 30);
  o = core.ghosts(g)[0];
  assert.ok(Math.abs(o.wait - 60) < 0.1, `60 s to go after 30, ${o.wait}`);
  let back = 0;
  run(g, 61, (ev) => { back += ev.filter((e) => e.type === "ghostback" && e.who === "beethoven").length; });
  assert.equal(back, 1);
  o = core.ghosts(g)[0];
  assert.equal(o.used, false);
  assert.equal(o.ready, true);
  assert.equal(core.useGhost(g, "beethoven"), true, "and he comes again");

  // the steps: each changes what he does and what the shelf says
  const U = CONFIG.shop.upgrades;
  for (const who of ["beethoven", "mozart"]) {
    const r = camp.newRun(1);
    r.gold = 10000;
    assert.equal(camp.refused(CONFIG, r, who), "ghost", "not before the ghost is won");
    r.ghosts[who] = true;
    const said = [camp.saysOf(CONFIG, r, who)], prices = [];
    for (let n = 1; n <= 3; n++) {
      prices.push(camp.priceOf(CONFIG, r, who));
      assert.equal(camp.buy(CONFIG, r, who), true);
      said.push(camp.saysOf(CONFIG, r, who));
      const P = powersOf(CONFIG, {}, 0, null, 1, r.shop).ghosts[who];
      assert.equal(P.damage, U[who].damage[n - 1]);
      assert.equal(P.again, U[who].again[n - 1]);
    }
    assert.equal(new Set(said).size, 4, `every step says something new: ${said.join(" | ")}`);
    assert.deepEqual(prices, [90, 140, 216]);
    // no last step (tests/shop_no_cap_test.mjs): the fourth is for sale, and says what it makes of him
    assert.equal(camp.refused(CONFIG, r, who), null, "a step past the third");
    assert.ok(/→/.test(said[3]), "after three steps: what he has, and what the next makes of it");
  }
  assert.equal(camp.saysOf(CONFIG, { ...camp.newRun(1), ghosts: { beethoven: true } }, "beethoven"), "Knocks 3.2 → 3.8, back in 90 → 80 s");

  // in a level: Beethoven after three steps knocks 5, and is back after 60 s
  const s = haunted("beethoven", { beethoven: 3 }, 1);
  core.useGhost(s, "beethoven");
  assert.equal(core.ghosts(s)[0].of, 60);
  assert.deepEqual(Object.values(ghostly(s, 7)), [Math.round(8 * Math.round(5 * growOf(s) * 10) / 10 * 10) / 10]);
});

/* ------------------------------------------------------------- in the browser -- */
const freePort = () => new Promise((resolve, reject) => { const srv = net.createServer(); srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); }); srv.on("error", reject); });
async function startServer(port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/`)).ok) return child; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 100)); }
  child.kill();
  throw new Error("no server");
}

test("the countdown on both ghosts: seconds, then ready, in piano and mouse mode; the shop shows a ghost's steps once he is won", async () => {
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const port = await freePort(), server = await startServer(port), browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const control of ["piano", "mouse"]) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
      await page.goto(`http://127.0.0.1:${port}/?seed=5&level=31&party=swordsman,archer&ghosts=beethoven,mozart&control=${control}`);
      await page.waitForFunction(() => window.__vad && __vad.G.game && __vad.G.game.phase === "fight", null, { timeout: 30000 });
      const read = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#ghosts .gh")].map((d) => [d.dataset.who, { cls: d.className, sec: d.querySelector(".sec").textContent, tag: d.querySelector(".tag").textContent, left: d.querySelector(".left").textContent, shown: getComputedStyle(d.querySelector(".sec")).display !== "none" }])));
      const ready = await read();
      for (const who of ["beethoven", "mozart"]) { assert.match(ready[who].cls, /ready/); assert.equal(ready[who].tag, "ready"); assert.equal(ready[who].shown, false); }
      await page.evaluate(() => { __vad.core.useGhost(__vad.G.game, "beethoven"); __vad.core.useGhost(__vad.G.game, "mozart"); });
      await page.waitForTimeout(300);
      const a = await read();
      await page.evaluate(() => { for (let i = 0; i < 15; i++) __vad.core.step(__vad.G.game, 0.2); });      // three seconds of the game, however busy the machine
      await page.waitForTimeout(300);
      const b = await read();
      for (const who of ["beethoven", "mozart"]) {
        assert.match(a[who].cls, /used/);
        assert.equal(a[who].shown, true, "the seconds are on his face");
        assert.ok(+a[who].sec >= 88 && +a[who].sec <= 90, `${who}: ${a[who].sec}`);
        assert.ok(+b[who].sec <= +a[who].sec - 3, `${who} counts down: ${a[who].sec} then ${b[who].sec}`);
        assert.equal(a[who].tag, "back in");
        assert.equal(a[who].left, a[who].sec + "s");
      }
      if (control === "mouse") {
        const slot = await page.evaluate(() => document.querySelector('#action-bar [data-act="ghost"]').textContent);
        assert.match(slot, /\d+s/, `the action bar's ghost counts down too: ${slot}`);
      }
      await page.evaluate(() => { __vad.G.game.ghosts.beethoven.wait = 0.5; for (let i = 0; i < 5; i++) __vad.core.step(__vad.G.game, 0.2); });
      await page.waitForTimeout(300);
      const c = await read();
      assert.match(c.beethoven.cls, /ready/);
      assert.equal(c.beethoven.tag, "ready");
      assert.equal(c.beethoven.shown, false);
      assert.match(c.mozart.cls, /used/);
      if (control === "mouse") assert.match(await page.evaluate(() => document.querySelector('#action-bar [data-act="ghost"]').textContent), /Beethoven\s*ready/i);
      assert.deepEqual(errors, []);
      await page.close();
    }
    // the shop: the steps of the ghost he has; the one he has not won yet stands dimmed at his shoulder and says why
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.addInitScript(() => localStorage.setItem("vad-analytics", "off"));
    await page.goto(`http://127.0.0.1:${port}/?seed=5&level=25&ghosts=beethoven&coins=500`);
    await page.waitForFunction(() => window.__vad && __vad.G.game, null, { timeout: 30000 });
    const shown = await page.evaluate(async () => { __vad.toTitle(); __vad.UI.openShop(); await new Promise((r) => setTimeout(r, 200)); const w = (id) => document.querySelector(`#sh-shelves [data-id="${id}"]`); return { beethoven: w("beethoven").className, mozart: w("mozart").className, why: w("mozart").textContent }; });
    assert.doesNotMatch(shown.beethoven, /is-locked/);
    assert.match(shown.mozart, /is-locked/);
    assert.match(shown.why, /Not won yet/);
    const text = await page.evaluate(async () => {
      document.querySelector('#sh-shelves [data-id="mozart"]').click(); await new Promise((r) => setTimeout(r, 100));
      document.querySelector('#sh-shelves [data-id="beethoven"]').click(); await new Promise((r) => setTimeout(r, 100));
      return { nx: document.querySelector('#sh-shelves [data-id="beethoven"] .nx').textContent.trim(), steps: { ...__vad.run.shop }, gold: __vad.run.gold };
    });
    assert.deepEqual(text, { nx: "Knocks 3.8 → 4.4 back in 80 s → 70 s", steps: { beethoven: 1 }, gold: 410 });
    await page.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
