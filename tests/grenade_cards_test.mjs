// Two cards for his grenades (Lionel, 2026-12-05: "We can also have upgrades in the cards for the grenades so you can
// upgrade the grenade damage. Each upgrade is an increase in damage of, let's just say, 20% or an increase in the range
// by 10%"): Stronger grenades (each level 20% of the grenade's own damage more) and Longer throw (each level 10% of how
// far it can be thrown more), linear, no ceiling. Offered only once grenades are his, never both in one deal, about as
// often as the other cards of their kind; in a fight the throw and the blast use the upgraded numbers.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import * as core from "../web/js/core.js";
import { CONFIG } from "../web/js/config.js";
import { powersOf, words, valueAt, grenadeOf, nameOfCard } from "../web/js/powers.js";
import { newRun, revive, offer, pick, afterLevel, grenadesOf, buy } from "../web/js/campaign.js";
import { CARD } from "../web/js/icons.js";
import { loadVienna } from "../tools/level_balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const cfg = CONFIG, C = cfg.cards.list, D = cfg.drops.grenade, NADES = ["blast", "fling"];
const close = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;
const V = loadVienna();      // with its levels, for a fight

/* ------------------------------------------------------------------------------- the cards -- */
test("the two cards: their names, words, numbers and pictures", () => {
  assert.equal(C.blast.name, "Stronger grenades");
  assert.equal(C.fling.name, "Longer throw");
  for (const id of NADES) {
    const K = C[id];
    assert.equal(K.kind, "you", `${id}: one of his own cards`);
    assert.equal(K.grenades, true, `${id}: only with grenades`);
    assert.ok(CARD[id] && CARD[id].startsWith("<svg"), `${id}: a picture of its own`);
    assert.notEqual(CARD[id], CARD.force);
    for (let lv = 1; lv <= 40; lv++) {
      const s = words(cfg, id, lv);
      assert.ok(!/[\u2014\u2013]/.test(s + K.name), `${id} ${lv}: no em dashes ("${s}")`);
      assert.ok(!/NaN|undefined|Infinity|\{|\}/.test(s), `${id} ${lv}: "${s}"`);
      for (const spell of Object.keys(cfg.spells)) assert.equal(words(cfg, id, lv, "hymns", spell), s, `${id}: the same words whatever his spell`);
    }
  }
  assert.deepEqual([1, 2, 3, 4, 5, 10].map((lv) => words(cfg, "blast", lv)), [
    "Grenades hit 20% harder: 14 to 16.8", "Grenades hit 40% harder: 14 to 19.6", "Grenades hit 60% harder: 14 to 22.4",
    "Grenades hit 80% harder: 14 to 25.2", "Grenades hit 100% harder: 14 to 28", "Grenades hit 200% harder: 14 to 42",
  ]);
  assert.deepEqual([1, 2, 3, 4, 5, 10].map((lv) => words(cfg, "fling", lv)), [
    "Grenades fly 10% farther", "Grenades fly 20% farther", "Grenades fly 30% farther", "Grenades fly 40% farther", "Grenades fly 50% farther", "Grenades fly 100% farther",
  ]);
  assert.equal(nameOfCard(cfg, "blast", "hymns"), "Stronger grenades");
});

test("each level is 20% more of the grenade's own damage, and 10% more of its own range: linear, no ceiling; the blast's size stays", () => {
  assert.deepEqual([D.damage, D.range, D.radius], [14, 900, 360], "the grenade's own numbers");
  for (let n = 0; n <= 40; n++) {
    const N = grenadeOf(cfg, { blast: n }), F = grenadeOf(cfg, { fling: n }), B = grenadeOf(cfg, { blast: n, fling: n });
    if (n) { assert.ok(close(valueAt(cfg, "blast", "share", n), 0.2 * n), `blast ${n}`); assert.ok(close(valueAt(cfg, "fling", "share", n), 0.1 * n), `fling ${n}`); }
    assert.ok(close(N.damage, D.damage * (1 + 0.2 * n), 0.05), `Stronger grenades ${n}: ${N.damage} (${D.damage * (1 + 0.2 * n)})`);
    assert.equal(N.range, D.range, "and the range as it was");
    assert.equal(F.range, Math.round(D.range * (1 + 0.1 * n)), `Longer throw ${n}: ${F.range}`);
    assert.equal(F.damage, D.damage, "and the damage as it was");
    assert.deepEqual(B, { damage: N.damage, range: F.range, radius: D.radius }, `both at ${n}: each its own; the blast is as wide`);
    assert.deepEqual(powersOf(cfg, { blast: n, fling: n }).grenade, B, "what the fight is given");
    if (n) {
      const a = grenadeOf(cfg, { blast: n - 1, fling: n - 1 });
      assert.ok(close(B.damage - a.damage, 2.8, 0.11), `level ${n}: 2.8 more damage (${a.damage} then ${B.damage})`);
      assert.ok(close(B.range - a.range, 90, 1), `level ${n}: 90 farther (${a.range} then ${B.range})`);
    }
  }
  assert.deepEqual(powersOf(cfg, {}).grenade, { damage: 14, range: 900, radius: 360 }, "no card: the grenade as it is");
});

/* ------------------------------------------------------------------------------- the offer -- */
const deals = (setup, seeds = 2000, levels = 50) => {
  let all = 0, any = 0, both = 0;
  const per = {};
  for (let seed = 1; seed <= seeds; seed++) {
    const r = newRun(seed);
    setup(r);
    for (let n = 1; n <= levels; n++) {
      const o = offer(cfg, r, n), g = o.filter((id) => C[id].grenades);
      all++; if (g.length) any++; if (g.length > 1) both++;
      for (const id of o) per[id] = (per[id] || 0) + 1;
    }
  }
  return { all, any: any / all, both, at: (id) => (per[id] || 0) / all };
};
test("offered only when grenades are his: one in the bag, one bought in this run, or a grenade card taken", () => {
  const none = deals(() => {}, 400);
  assert.equal(none.any, 0, "never without grenades");
  assert.ok(deals((r) => { r.bag.grenade = 1; }, 100).any > 0.1, "a grenade in his bag");
  assert.ok(deals((r) => { r.bought.grenade = 1; }, 100).any > 0.1, "one bought and thrown since");
  assert.ok(deals((r) => { r.cards.fling = 1; }, 100).any > 0.1, "a grenade card taken already");
  assert.ok(deals((r) => { r.cards.force = 3; r.allies.push({ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 }); }, 100).any === 0, "other cards and soldiers are no grenades");
  // bought in the shop
  const r = newRun(3); r.gold = 500;
  assert.equal(grenadesOf(cfg, r), false);
  assert.ok(buy(cfg, r, "grenade"));
  assert.equal(grenadesOf(cfg, r), true);
  r.bag.grenade = 0;
  assert.equal(grenadesOf(cfg, r), true, "thrown since: still his");
  // one picked up in a level and kept: the run's bag after the level has it, before the cards are dealt
  const f = newRun(8); f.todo = []; f.reached = 4; f.won = [1, 2, 3];
  const g = core.createGame({ cfg: V, level: 4, seed: 8 });
  g.grenades = 1; g.phase = "won";
  afterLevel(V, f, 4, core.score(g));
  assert.equal(f.bag.grenade, 1);
  assert.equal(grenadesOf(cfg, f), true, "a grenade he picked up and kept");
  // an old save with grenades in the bag loads, and its deals may hold them
  const old = revive(JSON.parse(JSON.stringify({ ...newRun(4), bag: { mana: 0, health: 0, grenade: 3, revive: 0 } })), cfg);
  assert.equal(grenadesOf(cfg, old), true);
});

test("without grenades he is dealt exactly what he was dealt before these cards", () => {
  const before = structuredClone(cfg);
  for (const id of NADES) delete before.cards.list[id];
  for (let seed = 1; seed <= 300; seed++) for (const army of [false, true]) {
    const a = newRun(seed), b = newRun(seed);
    if (army) for (const r of [a, b]) r.allies.push({ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 });
    for (let n = 1; n <= 30; n++) assert.deepEqual(offer(cfg, a, n), offer(before, b, n), `seed ${seed}, level ${n}`);
  }
});

test("they never crowd the deal: never both at once, each about as often as his other cards", () => {
  const you = Object.keys(C).filter((id) => C[id].kind === "you" && !C[id].grenades);
  for (const army of [false, true]) {
    const d = deals((r) => { r.bag.grenade = 2; if (army) r.allies.push({ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 }); });
    const avg = you.reduce((a, id) => a + d.at(id), 0) / you.length, tag = army ? "with soldiers" : "alone";
    assert.equal(d.both, 0, `${tag}: never both grenade cards in one deal`);
    for (const id of NADES) assert.ok(d.at(id) > 0.07 && d.at(id) < 0.14 && Math.abs(d.at(id) - avg) < 0.015, `${tag}: ${id} in ${(d.at(id) * 100).toFixed(1)}% of deals, his other cards ${(avg * 100).toFixed(1)}%`);
    assert.ok(d.any < 0.25, `${tag}: one of them in ${(d.any * 100).toFixed(1)}% of deals`);
    console.log(`  ${tag}: a grenade card in ${(d.any * 100).toFixed(1)}% of deals (Stronger grenades ${(d.at("blast") * 100).toFixed(1)}%, Longer throw ${(d.at("fling") * 100).toFixed(1)}%; each other "you" card ${(avg * 100).toFixed(1)}%)`);
  }
  // taken, it goes up a level, and the next deal says the next one
  const r = newRun(11); r.bag.grenade = 1; r.todo = ["cards:4"]; r.offers[4] = ["force", "blast", "health"];
  assert.ok(pick(cfg, r, 4, "blast"));
  assert.equal(r.cards.blast, 1);
  assert.equal(powersOf(cfg, r.cards).grenade.damage, 16.8);
});

/* ------------------------------------------------------------------------------- the fight -- */
// a grenade thrown as far as it goes at a creature standing where it comes down: how far it went, what it took
function lob(cards, control = "piano", target = null) {
  const g = core.createGame({ cfg: V, level: 3, seed: 12, cards, bag: { grenade: 2 }, control });
  for (let i = 0; i < 60; i++) core.step(g, 1 / 60);
  core.drain(g);
  g.phase = "fight";
  const w = g.wizard;
  w.face = 1;
  assert.equal(g.grenades, 2);
  assert.ok(core.instantGrenade(g, target), "thrown");
  const ev = core.drain(g).find((e) => e.type === "lob");
  const foe = g.enemies.find((e) => e.hp > 0 && !e.K.boss && !e.safe);
  foe.hp = foe.maxHp = 5000; foe.x = ev.x; foe.z = ev.z;
  const seen = [];
  for (let i = 0; i < 120 && !seen.some((e) => e.type === "boom"); i++) { foe.x = ev.x; foe.z = ev.z; core.step(g, 1 / 60); seen.push(...core.drain(g)); }
  const hit = seen.find((e) => e.type === "harm" && e.enemy === foe.id && e.by === "grenade");
  return { reach: ev.x - w.x, hit: hit && hit.n, left: g.grenades, boom: seen.find((e) => e.type === "boom") };
}
test("in a fight: a thrown grenade's damage and reach follow the card levels", () => {
  for (const n of [0, 1, 2, 3, 5, 10]) {
    const N = grenadeOf(cfg, { blast: n, fling: n }), r = lob({ blast: n, fling: n });
    assert.equal(r.left, 1, `${n}: one spent`);
    assert.ok(close(r.reach, D.range * (1 + 0.1 * n), 0.51), `levels ${n}: as far as ${r.reach} (${D.range * (1 + 0.1 * n)})`);
    assert.ok(r.boom && r.boom.r === D.radius, `levels ${n}: the blast as wide as ever (${r.boom && r.boom.r})`);
    assert.ok(close(r.hit, N.damage) && close(r.hit, D.damage * (1 + 0.2 * n), 0.05), `levels ${n}: it hit for ${r.hit} (${D.damage * (1 + 0.2 * n)})`);
  }
  // each card on its own: the other number stays
  assert.ok(close(lob({ blast: 3 }).reach, 900, 0.5) && close(lob({ blast: 3 }).hit, 22.4));
  assert.ok(close(lob({ fling: 3 }).reach, 1170, 0.5) && close(lob({ fling: 3 }).hit, 14));
  // the aim he sees while he holds it is where it goes: as far as the card takes it
  const g = core.createGame({ cfg: V, level: 3, seed: 12, cards: { fling: 4 }, bag: { grenade: 1 } });
  g.wizard.face = 1;
  assert.ok(close(core.aimOf(g, D.full).x - g.wizard.x, 1260, 0.5), "held all the way: 40% farther");
  assert.ok(close(core.aimOf(g, D.full / 2).x - g.wizard.x, 630, 0.5), "held half way: half of that");
  // with the mouse: a far target is reached as far as the card lets it; a near one where it is
  const far = lob({ fling: 2 }, "mouse", { x: 99999, z: 0.5 });
  assert.ok(close(far.reach, 1080, 0.5), `the mouse, far: ${far.reach}`);
  const g2 = core.createGame({ cfg: V, level: 3, seed: 12, cards: { fling: 2 }, bag: { grenade: 1 }, control: "mouse" });
  const near = core.aimOf(g2, D.full, { x: g2.wizard.x + 300, z: g2.wizard.z });
  assert.ok(close(near.x - g2.wizard.x, 300, 0.5) && close(near.k, 300 / 1080, 1e-6), "the mouse, near: where he points");
});

/* ------------------------------------------------------------------------------- the page -- */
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
    try { if ((await fetch(url)).ok) return { child, url }; } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };
// Edward after level 4 with two grenades in his bag, Stronger grenades taken once and Longer throw twice, the cards of
// level 4 to choose from
function cardsStore() {
  const r = newRun(31); r.wizard = 1; r.reached = 5; r.won = [1, 2, 3, 4]; r.xp = { level: 5, have: 0 }; r.began = 1; r.at = 2;
  r.bag.grenade = 2; r.cards = { blast: 1, fling: 2 }; r.todo = ["cards:4"]; r.offers = { 4: ["force", "blast", "health"] };
  return { v: 1, chars: { edward: r }, current: "edward", won: r.won.map((n) => "edward:" + n), began: 1, at: 2 };
}
test("E2E: the cards after a level offer them, drawn, worded and picked like the others; the level plays them (desk and phone)", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const phone of [false, true]) {
      const tag = phone ? "phone" : "desk";
      const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: phone, hasTouch: phone });
      await ctx.addInitScript(({ o, st }) => { try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("vad-analytics", "off"); localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)); localStorage.setItem("vienna-after-dark-run-chars", JSON.stringify(st)); } catch { /* */ } }, { o: OPTS, st: cardsStore() });
      const page = await ctx.newPage(), errors = [];
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
      await page.goto(url);
      await page.waitForFunction(() => window.__vad && __vad.ready && __vad.G.screen === "title", null, { timeout: 30000 });
      await page.evaluate(() => __vad.proceed());
      await page.waitForFunction(() => __vad.G.screen === "cards" && document.querySelectorAll("#cd-row .card").length === 3, null, { timeout: 10000 });
      await page.waitForTimeout(1200);      // (dealt in)
      const shown = await page.evaluate(() => [...document.querySelectorAll("#cd-row .card")].map((b) => {
        const r = b.getBoundingClientRect(), ico = b.querySelector(".ico svg")?.getBoundingClientRect();
        return { kind: b.className, name: b.querySelector("b").textContent, says: b.querySelector("p").textContent, level: b.querySelector(".lvl")?.textContent, icon: !!ico && ico.width > 20 && ico.height > 20, inside: r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 };
      }));
      assert.deepEqual(shown.map((c) => c.name), ["Stronger fireballs", "Stronger grenades", "Stout heart"], `${tag}: offered`);
      assert.equal(shown[1].says, "Grenades hit 40% harder: 14 to 19.6", `${tag}: worded (its second level, as he has the first)`);
      assert.equal(shown[1].level, "Level 2", `${tag}: the level it would be`);
      assert.ok(/\byou\b/.test(shown[1].kind) && shown[1].icon, `${tag}: one of his own cards, a picture of its own (${JSON.stringify(shown)})`);
      assert.ok(shown.every((c) => c.inside), `${tag}: all on the screen`);
      await page.waitForTimeout(400);
      await page.evaluate(() => document.querySelector('#cd-row .card[data-i="1"]').click());
      await page.waitForFunction(() => __vad.run.cards.blast === 2, null, { timeout: 5000 });
      assert.deepEqual(await page.evaluate(() => __vad.run.cards), { blast: 2, fling: 2 }, `${tag}: picked`);
      // the next level: his grenades are the cards' grenades, and the aim he sees goes as far
      await page.evaluate(() => __vad.play(5, { chest: false }));
      await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 5, null, { timeout: 15000 });
      const inLevel = await page.evaluate(() => { const g = __vad.G.game, w = g.wizard, A = __vad.core.aimOf(g, __vad.CONFIG.drops.grenade.full); return { P: g.P.grenade, grenades: g.grenades, reach: Math.abs(A.x - w.x), kit: [...document.querySelectorAll("#kit .k")].map((k) => k.title) }; });
      assert.deepEqual(inLevel.P, { damage: 19.6, range: 1080, radius: 360 }, `${tag}: the level's grenades`);
      assert.equal(inLevel.grenades, 2);
      assert.ok(Math.abs(inLevel.reach - 1080) < 0.5, `${tag}: thrown as far (${inLevel.reach})`);
      assert.ok(inLevel.kit.includes("Stronger grenades, level 2") && inLevel.kit.includes("Longer throw, level 2"), `${tag}: in the row of cards (${inLevel.kit})`);
      await page.evaluate(() => __vad.toTitle());
      assert.deepEqual(errors, [], `${tag}: no console errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
