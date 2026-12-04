// Two cards for his soldiers (Lionel, #3967: "one of the other upgrades should be attack damage for the soldiers or
// health for the soldiers. These are upgrade cards that should also come in"): Drilled soldiers (their blows) and
// Hardy soldiers (their health). Offered only once he has soldiers; soldiers only, never the priest's converts; and,
// since soldiers no longer heal between levels, health picked is health had at once.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import * as core from "../web/js/core.js";
import { powersOf, words, mostOf, valueAt } from "../web/js/powers.js";
import { newRun, revive, offer, pick, keepSide } from "../web/js/campaign.js";
import { CARD } from "../web/js/icons.js";
import { VIENNA } from "../tools/priest-balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const cfg = VIENNA, PRIEST = 8, C = cfg.cards.list;
const ARMY = () => [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 }, { id: "a2", kind: "archer", name: "Ferdl", power: 1.1 }, { id: "a3", kind: "knight", name: "Poldi", power: 1.3 }, { id: "a4", kind: "mage", name: "Pepi", power: 1.1 }, { id: "a5", kind: "cannon", name: "Toni", power: 1.1 }];
const game = (o = {}) => core.createGame({ cfg, level: 25, seed: 3, allies: ARMY(), ...o });
const share = (id, lv) => valueAt(cfg, id, "share", lv);      // (every card's numbers are read so: no card has a last level)

test("the two cards: their words, their numbers, their pictures", () => {
  for (const id of ["drill", "hardy"]) {
    const K = C[id];
    assert.equal(K.kind, "friend", `${id}: one of the friends' cards`);
    assert.equal(K.allies, true, `${id}: only with soldiers`);
    assert.equal(mostOf(cfg, id), 4, `${id}: its list spells out four levels; past them it goes on`);
    assert.deepEqual(K.grow, { share: { step: id === "drill" ? 0.15 : 0.2 } }, `${id}: the same step every level, no ceiling`);
    assert.ok(CARD[id] && CARD[id].startsWith("<svg"), `${id}: a picture of its own`);
    for (let lv = 1; lv <= 4; lv++) assert.ok(!words(cfg, id, lv).includes("—") && !K.name.includes("—"), "no em dashes");
  }
  assert.equal(C.drill.name, "Drilled soldiers");
  assert.deepEqual([1, 2, 3, 4].map((lv) => words(cfg, "drill", lv)), ["Your soldiers hit 15% harder", "Your soldiers hit 30% harder", "Your soldiers hit 45% harder", "Your soldiers hit 60% harder"]);
  assert.equal(C.hardy.name, "Hardy soldiers");
  assert.deepEqual([1, 2, 3, 4].map((lv) => words(cfg, "hardy", lv)), ["Your soldiers have 20% more health", "Your soldiers have 40% more health", "Your soldiers have 60% more health", "Your soldiers have 80% more health"]);
  assert.equal(words(cfg, "drill", 1, "hymns", "hymn"), "Your soldiers hit 15% harder", "the same words for the priest");
  // past their lists, as the wizard's own force and health go on
  assert.deepEqual([5, 6, 10].map((lv) => words(cfg, "drill", lv)), ["Your soldiers hit 75% harder", "Your soldiers hit 90% harder", "Your soldiers hit 150% harder"]);
  assert.deepEqual([5, 6, 10].map((lv) => words(cfg, "hardy", lv)), ["Your soldiers have 100% more health", "Your soldiers have 120% more health", "Your soldiers have 200% more health"]);
});

test("Drilled soldiers: every soldier hits so much harder, level by level", () => {
  const base = game();
  for (let lv = 1; lv <= 12; lv++) {
    const g = game({ cards: { drill: lv } }), k = 1 + share("drill", lv);
    assert.equal(g.P.drill, share("drill", lv));
    assert.ok(Math.abs(g.P.drill - 0.15 * lv) < 1e-9, `level ${lv}: ${Math.round(0.15 * lv * 100)}%`);
    g.allies.forEach((a, i) => assert.ok(Math.abs(a.damage - base.allies[i].damage * k) <= 0.05 * (1 + k) + 1e-9, `level ${lv}, ${a.kind}: ${base.allies[i].damage} -> ${a.damage} (x${k})`));      // (each rounded to a tenth)
    g.allies.forEach((a, i) => assert.equal(a.maxHp, base.allies[i].maxHp, "their health is as it was"));
  }
  // in a fight: what a swordsman's blow does
  const plain = game({ level: 3, allies: [ARMY()[0]] }), drilled = game({ level: 3, allies: [ARMY()[0]], cards: { drill: 4 } });
  assert.ok(Math.abs(drilled.allies[0].damage / plain.allies[0].damage - 1.6) < 0.05, "60% harder at the fourth level");
});

test("Hardy soldiers: every soldier has so much more health, whole or wounded; a pick gives a wounded one the health at once", () => {
  const base = game();
  for (let lv = 1; lv <= 12; lv++) {
    const g = game({ cards: { hardy: lv } }), k = 1 + share("hardy", lv);
    assert.ok(Math.abs(g.P.hardy - 0.2 * lv) < 1e-9, `level ${lv}: ${Math.round(0.2 * lv * 100)}%`);
    g.allies.forEach((a, i) => assert.ok(Math.abs(a.maxHp - base.allies[i].maxHp * k) <= 0.51 + 0.5 * k, `level ${lv}, ${a.kind}: ${base.allies[i].maxHp} -> ${a.maxHp} (x${k})`));
    g.allies.forEach((a, i) => assert.equal(a.damage, base.allies[i].damage, "their blows are as they were"));
  }
  // the pick, on a run whose soldiers are hurt: as much more health now as their whole health grew
  const r = newRun(9); r.allies = ARMY(); r.allies[0].hp = 0.5; r.allies[1].hp = 0.1; r.allies[3].hp = 0.95; r.nextAlly = 6;
  const before = game({ allies: r.allies, cards: {} });
  r.todo = ["cards:24"]; r.offers[24] = ["hardy", "force", "reach"];
  assert.equal(pick(cfg, r, 24, "hardy"), true);
  assert.equal(r.cards.hardy, 1);
  const after = game({ allies: r.allies, cards: r.cards });
  after.allies.forEach((a, i) => {
    const b = before.allies[i], grew = a.maxHp - b.maxHp;
    assert.ok(grew > 0, `${a.kind}: more health`);
    assert.ok(Math.abs(a.hp - (b.hp + grew)) <= 0.6, `${a.kind}: ${b.hp}/${b.maxHp} -> ${a.hp}/${a.maxHp}: ${grew} more now`);
  });
  assert.equal(r.allies[2].hp, undefined, "a whole one stays whole");
  // the next level of it, the same
  const b2 = game({ allies: r.allies, cards: r.cards });
  r.todo = ["cards:25"]; r.offers[25] = ["hardy", "force", "reach"];
  pick(cfg, r, 25, "hardy");
  const a2 = game({ allies: r.allies, cards: r.cards });
  a2.allies.forEach((a, i) => assert.ok(Math.abs(a.hp - (b2.allies[i].hp + a.maxHp - b2.allies[i].maxHp)) <= 0.6, `${a.kind}: the second level too`));
  // soldiers who come later have it too
  const late = game({ allies: [...r.allies, { id: "a9", kind: "swordsman", name: "Gustl", power: 1.1 }], cards: r.cards });
  assert.equal(late.allies.at(-1).hp, late.allies.at(-1).maxHp);
  assert.ok(late.allies.at(-1).maxHp > before.allies[0].maxHp * 1.3, "a new one has the bonus, whole");
});

test("taken twelve times each: his soldiers' health and blows are numbers, and grow every time; kept health saves and loads", () => {
  const r = newRun(21); r.allies = ARMY(); r.allies[0].hp = 0.5; r.allies[1].hp = 0.1; r.allies[3].hp = 0.95; r.nextAlly = 6;
  let last = game({ allies: r.allies, cards: {} });
  for (let k = 1; k <= 24; k++) {
    const id = k % 2 ? "hardy" : "drill", lv = 100 + k;
    r.todo = ["cards:" + lv]; r.offers[lv] = [id, "force", "reach"];
    assert.equal(pick(cfg, r, lv, id), true, `pick ${k}: ${id}`);
    for (const a of r.allies) assert.ok(a.hp === undefined || (Number.isFinite(a.hp) && a.hp > 0 && a.hp < 1), `pick ${k} (${id} ${r.cards[id]}): ${a.name}'s kept health ${a.hp}`);
    // saved and loaded, as the game keeps it
    const back = revive(JSON.parse(JSON.stringify(r)), cfg);
    assert.deepEqual(back.allies.map((a) => a.hp), r.allies.map((a) => a.hp), `pick ${k}: the kept health comes back as it was`);
    assert.deepEqual(back.cards, r.cards);
    const g = game({ allies: back.allies, cards: back.cards });
    g.allies.forEach((a, i) => {
      const b = last.allies[i];
      assert.ok([a.hp, a.maxHp, a.damage].every(Number.isFinite) && a.hp > 0 && a.hp <= a.maxHp, `pick ${k}, ${a.kind}: ${a.hp}/${a.maxHp}, ${a.damage}`);
      if (id === "hardy") { assert.ok(a.maxHp > b.maxHp, `pick ${k}, ${a.kind}: more health (${b.maxHp} -> ${a.maxHp})`); assert.ok(a.hp > b.hp, `pick ${k}, ${a.kind}: had at once (${b.hp} -> ${a.hp})`); }
      else { assert.ok(a.damage > b.damage, `pick ${k}, ${a.kind}: harder blows (${b.damage} -> ${a.damage})`); assert.equal(a.maxHp, b.maxHp); }
    });
    last = g;
  }
  assert.deepEqual(r.cards, { hardy: 12, drill: 12 });
  // a level played with them, its end written into the run and saved: still numbers
  const g = game({ allies: r.allies, cards: r.cards });
  g.allies[0].hp = g.allies[0].maxHp * 0.37;
  g.phase = "won";
  keepSide(cfg, r, core.score(g));
  const back = revive(JSON.parse(JSON.stringify(r)), cfg);
  assert.ok(Math.abs(back.allies[0].hp - 0.37) < 0.002, `kept: ${back.allies[0].hp}`);
  assert.ok(back.allies.every((a) => a.hp === undefined || Number.isFinite(a.hp)));
  const again = game({ allies: back.allies, cards: back.cards });
  assert.ok(Math.abs(again.allies[0].hp / again.allies[0].maxHp - 0.37) < 0.01, "and the next level has it");
  assert.ok(again.allies.every((a) => Number.isFinite(a.hp) && Number.isFinite(a.damage) && a.hp <= a.maxHp));
});

test("the priest's converts are not soldiers: neither card touches them", () => {
  const plain = core.createGame({ cfg, level: 25, seed: 3, wizard: PRIEST, allies: ARMY(), converts: [{ kind: "mouse", hp: 0.5 }, { kind: "jack", hp: 1 }, { kind: "crow", hp: 0.7 }] });
  const both = core.createGame({ cfg, level: 25, seed: 3, wizard: PRIEST, allies: ARMY(), cards: { drill: 4, hardy: 4 }, converts: [{ kind: "mouse", hp: 0.5 }, { kind: "jack", hp: 1 }, { kind: "crow", hp: 0.7 }] });
  const cv = (g) => g.allies.filter((a) => a.convert).map((a) => [a.kind, a.hp, a.maxHp, a.damage]);
  assert.equal(cv(both).length, 3);
  assert.deepEqual(cv(both), cv(plain), "converts' health and blows are as without the cards");
  assert.ok(both.allies.filter((a) => !a.convert).every((a, i) => a.damage > plain.allies[i].damage && a.maxHp > plain.allies[i].maxHp), "his soldiers have both");
  // and a pick of Hardy soldiers leaves the kept converts as they are
  const r = newRun(4); r.wizard = PRIEST; r.allies = ARMY(); r.converts = [{ kind: "mouse", hp: 0.5 }];
  r.todo = ["cards:3"]; r.offers[3] = ["hardy", "force", "reach"];
  pick(cfg, r, 3, "hardy");
  assert.deepEqual(r.converts, [{ kind: "mouse", hp: 0.5 }]);
});

test("offered only to one who has soldiers; offered to him about as often as the other cards of their kind", () => {
  let without = 0, withArmy = 0, all = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const lone = newRun(seed), army = newRun(seed);
    army.allies = ARMY();
    for (let n = 1; n <= 12; n++) {
      const a = offer(cfg, lone, n), b = offer(cfg, army, n);
      if (a.some((id) => id === "drill" || id === "hardy")) without++;
      if (b.some((id) => id === "drill" || id === "hardy")) withArmy++;
      all++;
    }
  }
  assert.equal(without, 0, "never without soldiers");
  assert.ok(withArmy / all > 0.12 && withArmy / all < 0.35, `with soldiers, one of them in ${Math.round((withArmy / all) * 100)}% of the offers`);
});

test("an old save, from before these cards, loads and plays as it did", () => {
  const old = { v: 1, seed: 7, wizard: 1, reached: 12, won: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], cards: { force: 2, balm: 1, chorus: 2 }, offers: { 11: ["force", "balm", "reach"] }, picked: [], staff: 0, allies: ARMY(), nextAlly: 6, fallen: 0, recruited: {}, gold: 10, spent: 0, shop: {}, bag: { mana: 0, health: 0, grenade: 0, revive: 0 }, bought: {}, ghosts: {}, xp: { level: 12, have: 0 }, best: {}, falls: 0, todo: [] };
  const r = revive(JSON.parse(JSON.stringify(old)), cfg);
  assert.deepEqual(r.cards, old.cards, "his cards are his cards");
  assert.deepEqual(r.offers[11], ["force", "balm", "reach"], "an offer already made stays as it was");
  const P = powersOf(cfg, r.cards, 0, null, 1, {});
  assert.equal(P.drill, 0); assert.equal(P.hardy, 0);
  const g = core.createGame({ cfg, level: 12, seed: 3, allies: r.allies, cards: r.cards });
  const plain = core.createGame({ cfg, level: 12, seed: 3, allies: ARMY() });
  assert.deepEqual(g.allies.map((a) => [a.damage, a.maxHp, a.hp]), plain.allies.map((a) => [a.damage, a.maxHp, a.hp]), "his soldiers as before");
});

/* ------------------------------------------------------------------------------------------ the page -- */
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
// Edward after level 4, his soldiers hurt, the cards of level 4 to choose from: both of them, and another
function cardsStore() {
  const r = newRun(31); r.wizard = 1; r.reached = 5; r.won = [1, 2, 3, 4]; r.xp = { level: 5, have: 0 }; r.began = 1; r.at = 2;
  r.allies = [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1, hp: 0.5 }, { id: "a2", kind: "archer", name: "Ferdl", power: 1.1 }];
  r.nextAlly = 3; r.cards = { hardy: 1 }; r.todo = ["cards:4"]; r.offers = { 4: ["drill", "hardy", "force"] };
  return { v: 1, chars: { edward: r }, current: "edward", won: r.won.map((n) => "edward:" + n), began: 1, at: 2 };
}

test("E2E: the cards after a level offer them, drawn, worded and picked like the others (desk and phone)", async () => {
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
      assert.deepEqual(shown.map((c) => c.name), ["Drilled soldiers", "Hardy soldiers", "Stronger fireballs"], `${tag}: offered`);
      assert.deepEqual(shown.slice(0, 2).map((c) => c.says), ["Your soldiers hit 15% harder", "Your soldiers have 40% more health"], `${tag}: worded (the second level of Hardy soldiers, as he has the first)`);
      assert.ok(shown.slice(0, 2).every((c) => /friend/.test(c.kind) && c.icon), `${tag}: friends' cards, a picture each (${JSON.stringify(shown)})`);
      assert.deepEqual(shown.slice(0, 2).map((c) => c.level), ["Level 1", "Level 2"], `${tag}: the level each would be (he has Hardy soldiers once)`);
      assert.ok(shown.every((c) => c.inside), `${tag}: all on the screen`);
      await page.waitForTimeout(400);
      await page.evaluate(() => document.querySelector('#cd-row .card[data-i="1"]').click());
      await page.waitForFunction(() => __vad.run.cards.hardy === 2, null, { timeout: 5000 });
      const r = await page.evaluate(() => ({ cards: __vad.run.cards, hp: __vad.run.allies.map((a) => a.hp) }));
      assert.deepEqual(r.cards, { hardy: 2 }, `${tag}: picked`);
      assert.ok(r.hp[0] > 0.5 && r.hp[1] === undefined, `${tag}: the wounded swordsman has the health at once (${r.hp})`);
      // and in the HUD's row of cards, in a level
      await page.evaluate(() => __vad.play(5, { chest: false }));
      await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 5, null, { timeout: 15000 });
      assert.ok(await page.evaluate(() => !!document.querySelector('#kit .k[title="Hardy soldiers, level 2"] svg')), `${tag}: in the row of cards, at level 2`);
      await page.evaluate(() => __vad.toTitle());
      assert.deepEqual(errors, [], `${tag}: no console errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
