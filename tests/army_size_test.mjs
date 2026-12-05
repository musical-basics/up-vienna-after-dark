// Lionel: "I should be able to have an army that's above 12. Why is there a limit on the army size?"
// The limit was twelve from the first release (config.js recruit.party), the same as the twelve names soldiers were given.
// Now an army can be bigger than twelve: through recruitment and through the shop, kept in a save and loaded again, standing in a
// fight with every one in a place of his own, healed by Mozart all together, shown in the shop as "N of M", and small enough in
// the corner of the screen. The limit itself (CONFIG.recruit.party) is a safety ceiling, and the shop and recruitment keep to it.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { createSaves } from "../web/js/saves.js";
import { CAMPAIGNS } from "../web/js/elise.js";
import * as core from "../web/js/core.js";
import * as camp from "../web/js/campaign.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const levelsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/levels.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
CONFIG.levels = compileLevels(CONFIG, levelsData, partials, settings);

const CAP = CONFIG.recruit.party;
const KINDS = ["swordsman", "archer", "knight", "swordsman", "mage", "cannon"];
const RECRUITS = CONFIG.levels.filter((l) => l.recruit).map((l) => l.n);
const run = (g, secs) => { for (let i = 0; i < Math.round(secs * 60); i++) { core.step(g, 1 / 60); core.drain(g); } };
// a run with a barracks three steps bigger (where its steps used to end; it has no last step now): every recruitment
// brings five
const barracks = () => { const r = camp.newRun(5); r.shop.budget = 3; return r; };
// a run that has won every recruitment level, to the end, nobody falling
function recruited(r = barracks()) {
  const steps = [];
  for (const n of RECRUITS) {
    r.won.push(n);
    const want = camp.places(CONFIG, r, n);
    const came = camp.enlist(CONFIG, r, n, camp.callers(CONFIG, n, want));
    steps.push({ level: n, came: came.length, total: r.allies.length });
  }
  return { r, steps };
}

/* -------------------------------------------------------------------- the limit -- */
test("the limit is more than twelve, and no soldier is left without a name of his own at it", () => {
  assert.ok(CONFIG.recruit.party > 12, `the limit is ${CONFIG.recruit.party}`);
  assert.ok(Number.isFinite(CONFIG.recruit.party), "a ceiling, not no limit at all");
  assert.ok(camp.NAMES.length >= CAP, `${camp.NAMES.length} names for an army of ${CAP}`);
  assert.equal(new Set(camp.NAMES).size, camp.NAMES.length, "no name twice in the list");
  assert.deepEqual(camp.NAMES.slice(0, 3), ["Anton", "Ferdl", "Poldi"], "the first twelve are as they were");
  assert.ok(camp.NAMES.every((n) => n.length <= 7), "short enough for a chip");
});

test("recruitment brings soldiers past twelve, round after round, and stops at the limit", () => {
  const { r, steps } = recruited();
  let before = 0;
  for (const s of steps) {
    assert.equal(s.total, Math.min(CAP, before + 5), `after level ${s.level}`);
    assert.ok(s.total <= CAP);
    before = s.total;
  }
  assert.ok(steps.some((s) => s.total > 12), `an army above twelve: ${steps.map((s) => s.total)}`);
  assert.equal(r.allies.length, Math.min(CAP, 5 * RECRUITS.length));
  // the places of the next recruitment are what is left, never more
  const left = camp.places(CONFIG, r, RECRUITS.at(-1));
  assert.equal(left, Math.max(0, CAP - r.allies.length), "what is missing, no more");
  assert.equal(new Set(r.allies.map((a) => a.id)).size, r.allies.length, "every soldier has an id of his own");
  assert.equal(new Set(r.allies.map((a) => a.name)).size, r.allies.length, "and a name of his own");
});

test("recruitment gives no more than there is room for, when the army is nearly full", () => {
  const r = barracks();
  for (let i = 0; i < CAP - 2; i++) r.allies.push({ id: "x" + i, kind: "swordsman", name: "N" + i, power: 1 });
  r.won = [...RECRUITS];
  assert.equal(camp.places(CONFIG, r, RECRUITS.at(-1)), 2, "two places left, though five come");
  const came = camp.enlist(CONFIG, r, RECRUITS.at(-1), ["swordsman", "archer", "knight", "mage", "cannon"]);
  assert.equal(came.length, 2);
  assert.equal(r.allies.length, CAP);
  assert.equal(camp.places(CONFIG, r, RECRUITS.at(-1)), 0);
});

/* ---------------------------------------------------------------------- the shop -- */
test("the shop sells soldiers past twelve, up to the limit, and refuses with 'party' there", () => {
  const r = camp.newRun(5);
  r.gold = 1e6;
  r.won = [...RECRUITS];
  const kinds = ["swordsman", "archer", "knight", "mage", "cannon"];
  for (let i = 0; i < CAP; i++) {
    const id = kinds[i % kinds.length];
    assert.equal(camp.refused(CONFIG, r, id), null, `soldier ${i + 1} of ${CAP} may be bought`);
    assert.equal(camp.buy(CONFIG, r, id), true);
  }
  assert.equal(r.allies.length, CAP);
  assert.ok(CAP > 12 && r.allies.length > 12);
  for (const id of kinds) assert.equal(camp.refused(CONFIG, r, id), "party");
  assert.equal(camp.buy(CONFIG, r, "swordsman"), false);
  assert.equal(r.allies.length, CAP, "nothing was sold");
  assert.equal(new Set(r.allies.map((a) => a.name)).size, CAP, "every one has his own name");
  r.allies.pop();
  assert.equal(camp.refused(CONFIG, r, "knight"), null, "one fell: there is room for one");
  assert.equal(camp.buy(CONFIG, r, "knight"), true);
  assert.equal(new Set(r.allies.map((a) => a.name)).size, CAP, "the new one is named apart from the rest");
});

/* ---------------------------------------------------------------------- the save -- */
test("a run with a full army is kept, and read again with every soldier, here and on the account", () => {
  const { r } = recruited();
  r.gold = 77; r.won = [...RECRUITS]; r.reached = 50;
  assert.ok(r.allies.length > 12);
  const again = camp.revive(JSON.parse(JSON.stringify(r)), CONFIG);
  assert.deepEqual(again.allies, r.allies, "as stored, as read");
  // the browser's copy, as the game keeps it (saves.js)
  const store = new Map();
  const saves = createSaves({ campaigns: CAMPAIGNS, account: { uid: null, token: async () => null }, storage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) }, fetch: async () => { throw new Error("offline"); }, url: "https://db.test", anon: "anon" });
  saves.write("vienna", r);
  assert.equal(camp.revive(saves.read("vienna"), CONFIG).allies.length, r.allies.length);
  // the account's copy is refused by the server over 262144 bytes (piano-game's vad_save): an army of any size is far below
  const full = { ...r, allies: Array.from({ length: CAP }, (_, i) => ({ id: "a" + (i + 1), kind: "mage", name: camp.NAMES[i % camp.NAMES.length], power: 1.1 })) };
  assert.ok(JSON.stringify(full).length < 262144 / 10, `${JSON.stringify(full).length} bytes`);
});

/* ------------------------------------------------------------------- in a fight -- */
const army = (n) => Array.from({ length: n }, (_, i) => ({ id: "a" + (i + 1), kind: KINDS[i % KINDS.length], name: camp.NAMES[i % camp.NAMES.length], power: 1.3 }));
function emptyStreet(allies) {
  const g = core.createGame({ cfg: CONFIG, level: 25, seed: 3, allies, xp: { level: 25, have: 0 }, ghosts: { mozart: true } });
  for (const e of g.enemies) e.x += 9000;
  run(g, 3);
  assert.equal(g.phase, "fight");
  return g;
}

test("a full army stands round the wizard, each in a place of his own, and keeps with him as he walks", () => {
  const g = emptyStreet(army(CAP));
  assert.equal(g.allies.length, CAP);
  const check = (what) => {
    for (let i = 0; i < g.allies.length; i++) for (let j = i + 1; j < g.allies.length; j++) {
      const a = g.allies[i], b = g.allies[j];
      assert.ok(Math.abs(a.x - b.x) > 20 || Math.abs(a.z - b.z) > 0.05, `${what}: ${a.name} and ${b.name} stand in one another`);
    }
    const far = Math.max(...g.allies.map((a) => Math.abs(a.x - g.wizard.x)));
    assert.ok(far <= 700, `${what}: the farthest is ${Math.round(far)} from him`);
  };
  check("standing");
  core.move(g, "right", true);
  run(g, 4);
  check("walking on");
  core.move(g, "right", false);
  run(g, 3);
  check("standing again");
});

test("the first blows of a big army come within three seconds, not ten (the stagger is twelve deep)", () => {
  const g = core.createGame({ cfg: CONFIG, level: 25, seed: 3, allies: army(CAP), xp: { level: 25, have: 0 } });
  assert.equal(g.allies.length, CAP);
  assert.ok(g.allies.every((a) => a.cd <= 0.6 + 11 * 0.2 + 1e-9), `the latest waits ${Math.max(...g.allies.map((a) => a.cd))} s`);
});

test("Mozart's heal reaches every soldier of a full army", () => {
  const g = emptyStreet(army(CAP));
  for (const a of g.allies) a.hp = 1;
  const heals = [];
  assert.equal(core.useGhost(g, "mozart"), true);
  for (let i = 0; i < 120; i++) { core.step(g, 1 / 60); for (const ev of core.drain(g)) if (ev.type === "heal" && ev.ghost) heals.push(ev.ally); }
  assert.ok(g.allies.every((a) => a.hp === a.maxHp), "everybody is whole");
  assert.equal(new Set(heals).size, CAP, "an event for each of them (their floating numbers)");
});

/* ------------------------------------------------------------------ in the browser -- */
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
const freePort = () => new Promise((resolve, reject) => { const srv = net.createServer(); srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); }); srv.on("error", reject); });
async function startServer(port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/`)).ok) return child; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 100)); }
  child.kill();
  throw new Error("no server");
}
let server, browser, base;
before(async () => { const port = await freePort(); server = await startServer(port); base = `http://127.0.0.1:${port}/`; browser = await chromium.launch({ channel: "chrome", headless: true }); });
after(async () => { await browser?.close(); server?.kill(); });

async function open(url, { phone = false, run: stored = null } = {}) {
  const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(([run]) => { localStorage.setItem("vad-analytics", "off"); if (run && !localStorage.getItem("vienna-after-dark-run")) localStorage.setItem("vienna-after-dark-run", run); }, [stored ? JSON.stringify(stored) : null]);
  await page.goto(url);
  await page.waitForFunction(() => window.__vad?.ready, null, { timeout: 60000 });
  return { page, errors, context };
}
const party = (page) => page.evaluate(() => document.querySelector("#sh-cap").textContent.trim());
const shopOpen = (page) => page.evaluate(async () => { __vad.toTitle(); __vad.UI.openShop(() => __vad.toTitle()); await new Promise((r) => setTimeout(r, 250)); });

test("the shop shows 'N of M' for an army above twelve, sells up to M, and a reload keeps them all", async () => {
  const r = recruited().r;
  r.won = [...RECRUITS]; r.reached = 50; r.gold = 100000;
  r.allies = r.allies.slice(0, 14);
  assert.equal(r.allies.length, 14, "a run with fourteen soldiers");
  const { page, errors, context } = await open(base, { run: r });
  try {
    assert.equal(await page.evaluate(() => __vad.run.allies.length), 14, "read from the save");
    await shopOpen(page);
    assert.equal(await party(page), `14 of ${CAP}`);
    const ware = (id) => page.evaluate((id) => document.querySelector(`#sh-shelves [data-id="${id}"]`).click(), id);
    for (let i = 14; i < CAP; i++) { await ware(i % 2 ? "archer" : "swordsman"); }
    assert.equal(await party(page), `${CAP} of ${CAP}`);
    assert.equal(await page.evaluate(() => __vad.run.allies.length), CAP);
    await ware("swordsman");
    assert.equal(await page.evaluate(() => __vad.run.allies.length), CAP, "one more is refused");
    assert.match(await page.textContent("#sh-says"), /army/, "and the shopkeeper says so, with no number in it");
    assert.equal(await party(page), `${CAP} of ${CAP}`);
    // the soldiers are in the save: a reload reads them all
    const names = await page.evaluate(() => __vad.run.allies.map((a) => a.name));
    await page.reload();
    await page.waitForFunction(() => window.__vad?.ready, null, { timeout: 60000 });
    assert.deepEqual(await page.evaluate(() => __vad.run.allies.map((a) => a.name)), names, "the same soldiers after a reload");
    await shopOpen(page);
    assert.equal(await party(page), `${CAP} of ${CAP}`);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

for (const phone of [false, true]) {
  test(`a level with a full army (${phone ? "phone" : "desk"}): all of them fight, the corner list stays small, nothing fails`, async () => {
    const list = Array.from({ length: CAP }, (_, i) => KINDS[i % KINDS.length]).join(",");
    const { page, errors, context } = await open(`${base}?level=41&seed=7&chest=0&party=${list}`, { phone });
    try {
      await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game, null, { timeout: 30000 });
      await page.evaluate(() => { __vad.G.game.phase = "fight"; window.__acted = false; window.__keep = setInterval(() => { const g = __vad.G.game; if (g) { g.wizard.hp = g.wizard.maxHp; if (g.phase === "lost") g.phase = "fight"; if (g.allies.some((a) => a.prey || a.wind >= 0)) window.__acted = true; } }, 50); });
      await page.waitForTimeout(6000);
      const seen = await page.evaluate(() => {
        clearInterval(window.__keep);
        const g = __vad.G.game, f = document.getElementById("friends"), b = f.getBoundingClientRect();
        return { allies: g.allies.length, alive: g.allies.filter((a) => a.hp > 0).length, bars: f.querySelectorAll(".fr").length, many: f.classList.contains("many"), height: Math.round(b.height), bottom: Math.round(b.bottom), top: Math.round(b.top), screen: innerHeight, fought: window.__acted };
      });
      assert.equal(seen.allies, CAP);
      assert.ok(seen.alive > 12, `${seen.alive} alive after six seconds`);
      assert.equal(seen.bars, CAP, "a bar or a chip for every one");
      assert.equal(seen.many, CAP > CONFIG.allies.chips, "bars, not chips, over the chips' number");
      assert.ok(seen.height <= 120, `the list is ${seen.height}px high`);
      assert.ok(seen.bottom < seen.screen * 0.6, `the list ends at ${seen.bottom} of ${seen.screen}`);
      assert.ok(seen.fought, "they act");
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
}
