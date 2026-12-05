// No upgrade in the shop has a last step (Lionel, 2026-12-04: "remove the limit from the upgrades in the shop"), as no
// card has a last level (tests/cards_no_cap_test.mjs). The staff, the sword, the shield, the purse magnet, the priest's
// chant, healing, every ghost's steps and the bigger barracks can be bought again and again; the bag and the soldiers
// keep their limits. What is checked here:
//   - every upgrade (read from config.js, not a list of ids) bought 12 times, and then far past that: finite numbers
//     that go on growing; an amount by its step, a share under its ceiling, a ghost's rest over its floor, never there;
//     what it all comes to in a fight (powersOf) finite, the whole shield still at most 85%;
//   - prices: steps 1 to 3 as they always were, then rising by the same amount every step (config.js shop.past);
//   - a ghost added to config.js the way another branch adds four (with the old `most: 3` still on it, and a list of
//     its own to grow) goes on as well, the moment it is there;
//   - the bigger barracks: one more soldier a step until a recruitment brings a whole army, then no more for sale, and
//     no recruitment ever takes the army past its limit; the chant slows recruits, never to a stop, and a recruitment
//     still ends with its soldiers;
//   - an old save with three steps of everything loads as it was, numbers and all, keeps them in a new campaign, and
//     can buy step 4; everything(cfg) is finite and what it was;
//   - a fight with every upgrade at 20 steps and both ghosts called: nothing breaks, a ghost rests over half a minute;
//   - the shop (desk 1440x900, phone 390x844): the step he is on ("Step 5", beside its name, as a card's "Level 6") and
//     what the next makes of it ("+5 → +6"), no pips and no "steps each", the price of the next step, the key badges; a
//     click, a tap and a piano key buy a step past 3.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { stepsAt, ghostOf, powersOf } from "../web/js/powers.js";
import * as camp from "../web/js/campaign.js";
import { createConversion, stepConversion, noteConversion, want, begin } from "../web/js/convert.js";
import * as core from "../web/js/core.js";
import { loadVienna } from "../tools/level_balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");
const fin = (x) => typeof x === "number" && Number.isFinite(x);
// every upgrade there is: the upgrades shelf, and what the barracks sells that is not a soldier
const UPGRADES = (cfg) => [...Object.keys(cfg.shop.upgrades), ...Object.keys(cfg.shop.barracks).filter((id) => !cfg.shop.barracks[id].unit)];
const rich = (cfg) => { const r = camp.newRun(7); r.gold = 1e9; r.ghosts = Object.fromEntries(Object.keys(cfg.ghosts).map((k) => [k, true])); return r; };
// what a step of an upgrade is: its lists' numbers (a ghost: what ghostOf makes of them), or its one amount
const keysOf = (cfg, id) => { const U = cfg.shop.upgrades[id] || cfg.shop.barracks[id], l = Object.keys(U).filter((k) => Array.isArray(U[k])); return l.length ? l : ["gives"]; };
const at = (cfg, id, key, n) => { const U = cfg.shop.upgrades[id] || cfg.shop.barracks[id]; return U.ghost ? ghostOf(cfg, id, n)[key] : stepsAt(cfg, id, n, key); };
// the ceiling (or floor) a list goes toward: its own grow, or the shop's for a ghost
const limitOf = (cfg, id, key) => { const U = cfg.shop.upgrades[id] || cfg.shop.barracks[id]; return (U.grow && U.grow[key]) ?? (U.ghost ? cfg.shop.ghostGrow[key] : undefined); };
// what the next one cost before this change (more times the one before, from the first): steps 1 to 3 keep it
const oldPrice = (t, k) => Math.round(t.price * Math.pow(t.more, k));

/* ---------------------------------------------------------------------------- the numbers -- */
function checkUpgrade(cfg, id, far = [50, 200, 1000]) {
  const r = rich(cfg), t = camp.thing(cfg, id), prices = [];
  for (let n = 1; n <= 12; n++) {
    assert.equal(camp.refused(cfg, r, id), null, `${id}: step ${n} is for sale`);
    prices.push(camp.priceOf(cfg, r, id));
    assert.ok(camp.buy(cfg, r, id), `${id}: step ${n} bought`);
    assert.equal(r.shop[id], n, `${id}: on step ${n}`);
  }
  // prices: today's for 1 to 3, then the same rise every step, a third or so of the third step's price
  const S = cfg.shop, third = t.price * Math.pow(t.more, S.first - 1);
  for (let k = 0; k < S.first; k++) assert.equal(prices[k], oldPrice(t, k), `${id}: step ${k + 1} costs what it did`);
  for (let k = S.first; k < 12; k++) {
    assert.ok(prices[k] > prices[k - 1], `${id}: step ${k + 1} costs more than step ${k} (${prices[k - 1]} then ${prices[k]})`);
    assert.equal(prices[k], Math.round(third * (1 + S.past * (k - S.first + 1))), `${id}: step ${k + 1}`);
  }
  assert.ok(Math.abs(prices[11] - prices[10] - S.past * third) <= 1, `${id}: a straight line past step 3 (${prices.join(" ")})`);
  // its numbers, steps 0 to 12 and far past them
  for (const key of keysOf(cfg, id)) {
    const v = cfg.shop.upgrades[id]?.[key] ?? cfg.shop.barracks[id]?.[key], limit = limitOf(cfg, id, key);
    const row = Array.from({ length: 13 }, (_, n) => at(cfg, id, key, n)), more = far.map((n) => at(cfg, id, key, n)), all = [...row, ...more];
    for (const [i, x] of all.entries()) assert.ok(fin(x), `${id}.${key} is a number at ${i < 13 ? i : far[i - 13]} (${x})`);
    if (Array.isArray(v)) for (let n = 1; n <= v.length; n++) assert.equal(row[n], v[n - 1], `${id}.${key} at ${n}: the list's own`);
    else for (let n = 0; n <= 3; n++) assert.ok(Math.abs(row[n] - n * v) < 1e-9, `${id}: ${n} steps are ${n} x ${v}, as before`);
    const dir = Math.sign(all.at(-1) - row[1]);
    assert.ok(dir !== 0, `${id}.${key} goes somewhere`);
    for (let n = 2; n < all.length; n++) assert.ok(dir > 0 ? all[n] > all[n - 1] : all[n] < all[n - 1], `${id}.${key}: on past step ${n} (${all[n - 1]} then ${all[n]})`);
    if (typeof limit === "number") for (const x of all.slice(1)) assert.ok(dir > 0 ? x < limit : x > limit, `${id}.${key}: never reaches ${limit} (${x})`);
    else if (dir > 0) assert.ok(Math.abs(row[12] - row[11] - (row[3] - row[2])) < 1e-6, `${id}.${key}: an amount goes on by its step (${row[11]} then ${row[12]})`);
  }
  return { r, prices };
}

test("every upgrade bought 12 times and far past it: today's first three steps, then on and on, finite, under every ceiling, over every floor", () => {
  const ids = UPGRADES(CONFIG);
  assert.ok(ids.length >= 9, `the upgrades: ${ids}`);
  for (const id of ids) checkUpgrade(CONFIG, id);
  // the ceilings and floors chosen in config.js, each beyond its list's last number
  assert.equal(CONFIG.shop.upgrades.shield.grow.gives, 0.4);
  assert.equal(CONFIG.shop.upgrades.chant.grow.gives, 0.6);
  assert.equal(CONFIG.shop.ghostGrow.again, 30);
  // a few by hand
  assert.equal(stepsAt(CONFIG, "staff", 20), 20);
  assert.equal(stepsAt(CONFIG, "heal", 12), 72);
  assert.equal(stepsAt(CONFIG, "shield", 4), 0.24, "the first step past the list goes as far as its last");
  assert.ok(stepsAt(CONFIG, "shield", 1e6) < 0.4, "a share never gets there");
  assert.ok(stepsAt(CONFIG, "chant", 1e6) < 0.6, "nor does the chant: recruits never stop");
  assert.deepEqual([ghostOf(CONFIG, "beethoven", 5).damage, ghostOf(CONFIG, "beethoven", 5).again], [6.2, 45]);
  assert.deepEqual([ghostOf(CONFIG, "mozart", 20).damage, Math.round(ghostOf(CONFIG, "mozart", 20).again * 10) / 10], [26, 33.2]);
  assert.ok(ghostOf(CONFIG, "beethoven", 1e6).again > 30, "a ghost always rests over half a minute");
  assert.equal(stepsAt(CONFIG, "staff", -3), 0); assert.equal(stepsAt(CONFIG, "staff", undefined), 0); assert.equal(stepsAt(CONFIG, "nothing", 4), 0);
  // the bag and the soldiers keep their limits
  const r = rich(CONFIG);
  assert.ok(camp.buy(CONFIG, r, "revive")); assert.equal(camp.refused(CONFIG, r, "revive"), "full", "one spare spring at a time");
  for (let i = 0; i < CONFIG.recruit.party; i++) camp.buy(CONFIG, r, "swordsman");
  assert.equal(r.allies.length, CONFIG.recruit.party); assert.equal(camp.refused(CONFIG, r, "archer"), "party", `an army of ${CONFIG.recruit.party} at most`);
});

test("what every upgrade comes to in a fight, at 0 to 40 steps and far past: finite, the shield never takes a whole blow", () => {
  const nums = (o, where, out = []) => { for (const [k, v] of Object.entries(o)) { if (["cards", "body", "S"].includes(k)) continue; if (typeof v === "number") out.push([`${where}.${k}`, v]); else if (v && typeof v === "object") nums(v, `${where}.${k}`, out); } return out; };
  const ids = UPGRADES(CONFIG);
  for (const n of [...Array.from({ length: 41 }, (_, i) => i), 100, 1000, 1e6]) for (const wizard of Object.keys(CONFIG.wizards)) for (const cards of [{}, { shield: 40, force: 40, chorus: 40 }]) {
    const shop = Object.fromEntries(ids.map((id) => [id, n])), P = powersOf(CONFIG, cards, 3, null, +wizard, shop), tag = `${n} steps, wizard ${wizard}, ${Object.keys(cards).length} cards`;
    for (const [k, v] of nums(P, "P")) assert.ok(fin(v), `${tag}: ${k} = ${v}`);
    assert.ok(P.shield <= 0.85, `${tag}: the whole shield takes at most 85% (${P.shield})`);
    for (const who of Object.keys(CONFIG.ghosts)) assert.ok(P.ghosts[who].again > 30 || n === 0, `${tag}: ${who} rests ${P.ghosts[who].again}`);
  }
  // with nothing but the shop's shield, his own and the shop's never reach 80%
  assert.ok(powersOf(CONFIG, {}, 0, null, 1, { shield: 1e6 }).shield < CONFIG.shield + 0.4);
  // three steps of each (an old save's most) is what it always was
  const P = powersOf(CONFIG, {}, 0, null, 1, Object.fromEntries(ids.map((id) => [id, 3])));
  assert.equal(P.damage, Math.round((CONFIG.fireball.damage * CONFIG.wizards[1].damage + 3) * 10) / 10);
  assert.equal(P.sword.damage, CONFIG.sword.damage + 6);
  assert.ok(Math.abs(P.shield - (CONFIG.shield + 0.18)) < 1e-9);
  assert.equal(P.heal, CONFIG.allies.heal + 18);
  assert.deepEqual([P.ghosts.beethoven.damage, P.ghosts.beethoven.again, P.ghosts.mozart.damage, P.ghosts.mozart.again], [5, 60, 9, 60]);
});

/* ------------------------------------------------------------------------- a ghost added later -- */
test("a ghost added to config.js later (as another branch adds four) is uncapped the moment it is there", () => {
  const cfg = structuredClone(CONFIG);
  // shaped as that branch writes them: the old most: 3 still on, damage and again lists; one grows a heal instead
  cfg.ghosts.salieri = { ...cfg.ghosts.beethoven, name: "Salieri's ghost", short: "Salieri", level: 40 };
  cfg.shop.upgrades.salieri = { name: "Salieri's ghost", ghost: "salieri", price: 130, more: 1.55, most: 3, damage: [2.8, 3.2, 3.6], again: [80, 70, 60], says: "Little bells {damage}, back in {again} s" };
  cfg.ghosts.field = { ...cfg.ghosts.mozart, name: "Field's ghost", short: "Field", level: 50, heal: 0.03 };
  cfg.shop.upgrades.field = { name: "Field's ghost", ghost: "field", price: 110, more: 1.55, most: 3, heal: [0.035, 0.04, 0.045], again: [80, 70, 60], says: "Heals {heal} a second, back in {again} s" };
  for (const id of ["salieri", "field"]) {
    const { r } = checkUpgrade(cfg, id);
    assert.equal(r.shop[id], 12);
    const g = ghostOf(cfg, id, 12);
    assert.ok(g.again > 30 && g.again < 60, `${id} rests ${g.again} at step 12`);
    assert.match(camp.saysOf(cfg, r, id), /→.*→/, `${id}: what he has and what the next step makes of it: ${camp.saysOf(cfg, r, id)}`);
    assert.ok(fin(powersOf(cfg, {}, 0, null, 1, r.shop).ghosts[id].again));
  }
  assert.equal(ghostOf(cfg, "salieri", 5).damage, 4.4, "damage on by its last step");
  assert.equal(ghostOf(cfg, "field", 5).heal, 0.055, "and a heal too");
  assert.ok(Number.isFinite(camp.everything(cfg)), "the whole shop's price is still a number");
});

/* ---------------------------------------------------------------------- the barracks, the chant -- */
test("the bigger barracks: one more soldier a step until a recruitment brings a whole army, and never past the army's limit", () => {
  const cfg = loadVienna(), P = cfg.recruit.party, r = rich(CONFIG), RECRUITS = cfg.levels.filter((l) => l.recruit).map((l) => l.n);
  let steps = 0;
  while (!camp.refused(CONFIG, r, "budget") && steps < 200) {
    assert.equal(camp.soldiersOf(CONFIG, r), CONFIG.recruit.soldiers + steps);
    camp.buy(CONFIG, r, "budget"); steps++;
    assert.ok(camp.soldiersOf(CONFIG, r) <= P, `${steps} steps: ${camp.soldiersOf(CONFIG, r)} a recruitment`);
  }
  assert.equal(steps, P - CONFIG.recruit.soldiers, "as many steps as it takes to bring a whole army");
  assert.equal(camp.refused(CONFIG, r, "budget"), "all", "then no more are sold");
  assert.equal(camp.soldiersOf(CONFIG, { shop: { budget: 1e6 } }), P, "a save with more brings a whole army, no more");
  // recruitment after recruitment, with any barracks, and soldiers bought between: never past the limit
  for (const budget of [3, 12, 40, 1e6]) {
    const run = camp.newRun(5);
    run.shop.budget = budget; run.gold = 1e9;
    for (const n of RECRUITS) {
      run.won.push(n);
      const want = camp.places(cfg, run, n);
      assert.ok(want >= 0 && want <= P - run.allies.length && want <= camp.soldiersOf(cfg, run), `barracks ${budget}, level ${n}: ${want} places for ${P - run.allies.length} left`);
      camp.enlist(cfg, run, n, Array.from({ length: want + 3 }, () => "swordsman"));
      camp.buy(cfg, run, "archer");
      assert.ok(run.allies.length <= P, `barracks ${budget}, level ${n}: an army of ${run.allies.length}`);
    }
    assert.equal(run.allies.length, P, `barracks ${budget}: a full army in the end`);
  }
});

test("the priest's chant at any step slows the recruits, never to a stop, and a recruitment still ends with its soldiers", () => {
  const cfg = loadVienna(), L = cfg.levels.find((l) => l.recruit && l.n >= 50), F = cfg.levels.find((l) => l.n === L.recruit.phrasesOf);
  let was = 1;
  for (const chant of [0, 1, 2, 3, 4, 5, 12, 50, 1e6]) {
    const kinds = Array.from({ length: 6 }, (_, i) => L.recruit.who[i % L.recruit.who.length]), r = createConversion({ cfg, phrases: F.set, hand: F.hand, seed: 3, kinds, chant });
    assert.ok(fin(r.slow) && r.slow > 1 - CONFIG.shop.upgrades.chant.grow.gives && r.slow <= was, `chant ${chant}: recruits walk at ${r.slow}`);
    if (chant <= 3) assert.ok(Math.abs(r.slow - (1 - 0.1 * chant)) < 1e-9, `chant ${chant}: as before`);
    was = r.slow;
    // a player who sings every note right
    begin(r);
    for (let t = 0, next = 0; t < cfg.recruit.longest + 5 && r.phase !== "over"; t += 0.05) { if (t >= next) { next = t + 0.3; const m = want(r); if (m != null) noteConversion(r, m); } stepConversion(r, 0.05); }
    assert.equal(r.why, "all", `chant ${chant}: the round ends with his soldiers (${r.why}, ${r.converted.length} of ${kinds.length})`);
    assert.equal(r.converted.length, kinds.length, `chant ${chant}: all six converted`);
  }
});

/* ------------------------------------------------------------------------------------- saves -- */
test("an old save with three steps of everything loads as it was, keeps them in a new campaign, and buys step 4", () => {
  const ids = UPGRADES(CONFIG), three = Object.fromEntries(ids.map((id) => [id, 3]));
  // (every ghost there is won, so that each one's steps are for sale: four_ghosts_test has a run as it was before them)
  const old = { ...camp.newRun(42), won: Array.from({ length: 30 }, (_, i) => i + 1), reached: 31, gold: 5000, shop: { ...three, boots: 2 }, bought: { ...three }, ghosts: Object.fromEntries(Object.keys(CONFIG.ghosts).map((k) => [k, true])) };
  const back = camp.revive(JSON.parse(JSON.stringify(old)), CONFIG);
  assert.deepEqual(back.shop, old.shop, "every step kept (and what the shop no longer sells left alone)");
  assert.deepEqual(back.bought, old.bought);
  assert.equal(back.gold, 5000);
  assert.deepEqual(powersOf(CONFIG, {}, 0, null, 1, back.shop), powersOf(CONFIG, {}, 0, null, 1, three), "what they come to");
  assert.equal(camp.soldiersOf(CONFIG, back), CONFIG.recruit.soldiers + 3);
  // a new campaign keeps what the shop calls for good
  assert.deepEqual(camp.again(back, 9).shop, back.shop);
  // and step 4 is for sale, at a price that follows on from step 3's
  const before = powersOf(CONFIG, {}, 0, null, 1, back.shop);
  for (const id of ids) {
    const t = camp.thing(CONFIG, id), p = camp.priceOf(CONFIG, back, id);
    assert.equal(camp.refused(CONFIG, back, id), null, `${id}: step 4 is for sale`);
    assert.equal(p, Math.round(t.price * Math.pow(t.more, 2) * (1 + CONFIG.shop.past)), `${id}: step 4 costs ${p}`);
    assert.ok(p > oldPrice(t, 2), `${id}: more than step 3`);
    const g = back.gold;
    assert.ok(camp.buy(CONFIG, back, id));
    assert.equal(back.shop[id], 4); assert.equal(back.gold, g - p);
  }
  const after = powersOf(CONFIG, {}, 0, null, 1, back.shop);
  assert.ok(after.damage > before.damage && after.sword.damage > before.sword.damage && after.shield > before.shield && after.near > before.near && after.heal > before.heal);
  assert.ok(after.ghosts.beethoven.damage > before.ghosts.beethoven.damage && after.ghosts.beethoven.again < before.ghosts.beethoven.again);
  assert.equal(camp.soldiersOf(CONFIG, back), CONFIG.recruit.soldiers + 4);
  // the shop's whole price: once each item, every upgrade to step 3, as it was (soldiers apart)
  const was = Object.values(CONFIG.shop.items).reduce((s, t) => s + t.price, 0) + ids.reduce((s, id) => { const t = camp.thing(CONFIG, id); return s + [0, 1, 2].reduce((a, k) => a + oldPrice(t, k), 0); }, 0);
  assert.equal(camp.everything(CONFIG), was);
  assert.equal(camp.everything(CONFIG), 6249);      // 3475, and Chopin's, Liszt's, Bach's and Rachmaninoff's steps (2774)
});

/* --------------------------------------------------------------------------- 20 steps in a fight -- */
test("a fight with every upgrade at 20 steps and both ghosts called: nothing breaks, a ghost rests over half a minute", () => {
  const cfg = loadVienna(), shop = Object.fromEntries(UPGRADES(cfg).map((id) => [id, 20]));
  const g = core.createGame({ cfg, level: 60, seed: 3, shop, ghosts: { beethoven: true, mozart: true }, xp: { level: 60, have: 0 }, allies: [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.3 }] }), dt = 0.05, bad = [];
  const scan = (o, where) => { for (const [k, v] of Object.entries(o)) if (typeof v === "number" && !Number.isFinite(v) && !(v === Infinity && k === "again")) bad.push(`${where}.${k}=${v}`); };
  let t = 0, next = 0, called = 0, back = 0;
  while (t < 75 && !/won|lost/.test(g.phase) && bad.length < 3) {
    if (g.phase === "fight" && t > 2) for (const who of ["beethoven", "mozart"]) if (core.useGhost(g, who)) { called++; const o = core.ghosts(g).find((x) => x.who === who); assert.ok(o.of > 30 && o.of < 35, `${who} rests ${o.of} s after step 20`); }
    if (t >= next) {
      next = t + 0.42;
      if (g.attack) { const P = g.phrases[g.attack.phrase]; for (const k of core.wants(P, g.attack)) { core.keyDown(g, P.notes[k]); core.keyUp(g, P.notes[k]); } }
      else { const e = g.enemies.filter((o) => o.hp > 0 && o.phrase && !o.safe && core.onScreen(g, o) && core.inRange(g, o) && !core.spoken(g, o)).sort((a, b) => core.dist(g, a) - core.dist(g, b))[0]; if (e) for (const m of core.firsts(g.phrases[e.phrase])) { core.keyDown(g, m); core.keyUp(g, m); } }
    }
    core.move(g, "right", !g.enemies.some((e) => e.hp > 0 && core.inRange(g, e)), "test");
    core.step(g, dt); t += dt;
    scan(g.wizard, "wizard"); for (const e of g.enemies) scan(e, "enemy"); for (const a of g.allies) scan(a, "ally");
    for (const ev of core.drain(g)) if (ev.type === "ghostback") back++;
  }
  assert.deepEqual(bad, [], "no NaN, no Infinity");
  assert.ok(called >= 2, `both ghosts were called (${called})`);
  assert.ok(back >= 1 || t < 35, `and came back (${back} in ${Math.round(t)} s)`);
  assert.equal(g.P.damage, Math.round((cfg.fireball.damage * cfg.wizards[1].damage + 20) * 10) / 10);
  assert.ok(g.P.shield <= 0.85);
});

/* --------------------------------------------------------------------------------- the screen -- */
function freePort() {
  return new Promise((resolve, reject) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }); s.on("error", reject); });
}
async function serve() {
  const port = await freePort(), child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" }), url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 80; i++) { try { if ((await fetch(url)).ok) return { child, url }; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 100)); }
  child.kill(); throw new Error("no server");
}
// a run at level 41 with steps past 3: the staff on 5, the shield on 12, the chant on 5, Beethoven on 7, the barracks on 4
const RUN = () => ({
  v: 1, seed: 5, wizard: 1, reached: 41, won: Array.from({ length: 40 }, (_, i) => i + 1), cards: {}, offers: {}, picked: [], staff: 0,
  allies: [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1, paid: true }], nextAlly: 2, fallen: 0, recruited: {}, gold: 4000, spent: 0,
  shop: { staff: 5, sword: 3, shield: 12, purse: 1, chant: 5, heal: 2, beethoven: 7, mozart: 3, budget: 4 },
  bought: { staff: 5, sword: 3, shield: 12, purse: 1, chant: 5, heal: 2, beethoven: 7, mozart: 3, budget: 4 },
  bag: { mana: 0, health: 0, grenade: 0, revive: 0 }, ghosts: { beethoven: true, mozart: true }, xp: { level: 30, have: 0 }, best: {}, falls: 0, todo: [],
});
test("the shop: the step he is on and what the next makes of it, its price and key; desk and phone; a click, a tap and a piano key buy past step 3", async () => {
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const { child, url } = await serve();
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const phone of [false, true]) {
      const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
      await ctx.addInitScript(([r]) => { localStorage.setItem("vad-analytics", "off"); if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("vienna-after-dark-run", r); } }, [JSON.stringify(RUN())]);
      const page = await ctx.newPage(), errors = [], tag = phone ? "phone" : "desk";
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
      await page.goto(url);
      await page.waitForFunction(() => window.__vad?.ready, null, { timeout: 60000 });
      await page.evaluate(async () => { __vad.toTitle(); __vad.UI.openShop(() => __vad.toTitle()); await new Promise((r) => setTimeout(r, 800)); });
      const seen = await page.evaluate(() => {
        const W = innerWidth, box = (el) => el.getBoundingClientRect();
        const wares = Object.fromEntries([...document.querySelectorAll("#shop .ware")].map((b) => {
          const st = b.querySelector(".st"), r = box(b), s = st && box(st), nx = b.querySelector(".nx"), n = nx && box(nx), pl = box(b.querySelector(".plate"));
          const nm = b.querySelector(".nm"), m = box(nm);
          return [b.dataset.id, { nx: nx?.textContent.trim(), stepByName: !st || (Math.abs(s.top + s.height / 2 - (m.top + Math.min(m.height, 26) / 2)) < 14 && s.right <= pl.left), plate: b.querySelector(".plate").textContent, badge: b.querySelector(".p-badge")?.textContent || null, note: b.dataset.note || null, step: st?.textContent || null,
            stepIn: !st || (s.left >= r.left && s.right <= r.right && s.top >= r.top && s.bottom <= r.bottom && s.height < 24), nxIn: !nx || (n.left >= r.left - 0.5 && n.right <= r.right + 0.5), plateIn: pl.right <= r.right + 0.5 && pl.left >= r.left,
            overlap: !!(nx && n.right > pl.left + 0.5 && n.bottom > pl.top && n.top < pl.bottom), onScreen: r.left >= -0.5 && r.right <= W + 0.5 }];
        }));
        return { wares, pips: document.querySelectorAll("#shop .pp").length, heads: [...document.querySelectorAll("#shop .sh-h")].map((h) => h.textContent), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      const w = seen.wares, price = (id) => page.evaluate((id) => __vad.camp.priceOf(__vad.CONFIG, __vad.run, id), id);
      assert.deepEqual([w.staff.step, w.staff.nx], ["Step 5", "Bolts hit +5 → +6"], tag);
      assert.deepEqual([w.shield.step, w.shield.nx], ["Step 12", "Shield takes 35% → 35.4%"], tag);
      assert.deepEqual([w.chant.step, w.chant.nx], ["Step 5", "Recruits slower 45% → 48%"], tag);
      assert.deepEqual([w.beethoven.step, w.beethoven.nx], ["Step 7", "Knocks 7.4 → 8 back in 40 s → 38.6 s"], tag);
      assert.deepEqual([w.mozart.step, w.mozart.nx], ["Step 3", "Golden bolts 9 → 10 back in 60 s → 50 s"], tag);
      assert.deepEqual([w.budget.step, w.budget.nx], ["Step 4", "Each recruitment 6 → 7"], tag);
      assert.deepEqual([w.purse.step, w.purse.nx], ["Step 1", "Coin reach +70 → +140"], tag);
      assert.equal(w.staff.plate.trim().startsWith(String(await price("staff"))), true, `${tag}: the staff's plate shows step 6's price (${w.staff.plate})`);
      assert.equal(await price("staff"), 419, `${tag}: step 6 of the staff`);
      assert.equal(seen.pips, 0, `${tag}: no pips`);
      assert.ok(!seen.heads.some((h) => /steps each|\d+ steps/.test(h)), `${tag}: no "3 steps each" (${seen.heads})`);
      assert.equal(seen.wide, 0, `${tag}: nothing wider than the screen`);
      for (const [id, o] of Object.entries(w)) {
        assert.ok(o.stepIn && o.stepByName && o.nxIn && o.plateIn && !o.overlap && o.onScreen, `${tag}: ${id} inside its box, its step by its name, nothing over its plate (${JSON.stringify(o)})`);
        assert.ok(o.badge && o.note, `${tag}: ${id} wears its key`);
        assert.doesNotMatch(o.nx || "", /NaN|undefined|Infinity/, `${tag}: ${id}`);
      }
      // a click (desk) or a tap (phone) buys step 6 of the staff, a piano key step 13 of the shield
      const p6 = await price("staff");
      if (phone) await page.tap('#shop .ware[data-id="staff"]'); else await page.click('#shop .ware[data-id="staff"]');
      await page.waitForTimeout(200);
      const key = await page.evaluate(() => __vad.camp.shopKeys(__vad.CONFIG, "r").shield);
      await page.evaluate((k) => { __vad.press(k, 0.7, "midi"); __vad.lift(k); }, key);
      await page.waitForTimeout(200);
      const after = await page.evaluate(() => ({ shop: { ...__vad.run.shop }, gold: __vad.run.gold, staff: [...document.querySelectorAll('#shop .ware[data-id="staff"] :is(.st, .nx)')].map((e) => e.textContent.trim()).join(": "), shield: [...document.querySelectorAll('#shop .ware[data-id="shield"] :is(.st, .nx)')].map((e) => e.textContent.trim()).join(": "), saved: ((s) => s && s.chars[s.current].shop)(JSON.parse(localStorage.getItem("vienna-after-dark-run-chars"))) }));
      assert.equal(after.shop.staff, 6, `${tag}: step 6 of the staff`); assert.equal(after.shop.shield, 13, `${tag}: step 13 of the shield, by its key`);
      assert.equal(after.staff, "Step 6: Bolts hit +6 → +7", tag);
      assert.equal(after.shield, "Step 13: Shield takes 35% → 36%", tag);
      assert.equal(after.gold, 4000 - p6 - Math.round(65 * 1.5 * 1.5 * (1 + CONFIG.shop.past * 10)), `${tag}: what they cost`);
      assert.deepEqual([after.saved.staff, after.saved.shield], [6, 13], `${tag}: and the save keeps them`);
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    child.kill();
  }
});
