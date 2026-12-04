// The shop between levels is "The Wizard's Kit" (Lionel's pick of six designs, Dec 4 2026): everything Kasimir Kreisel
// sells stands where it goes on the wizard. His hands (staff, sword, shield) and the charms about him at the left, the
// ghosts at his shoulders, the mirror (him as he is now) and his bag in the middle, his army at the right with Go on.
// What is checked here:
//   - every thing on the shelf has a key of its own in either hand, and none of them moves the highlight, opens the menu
//     or is middle C (which presses the highlight, as in every menu; it starts on Go on);
//   - a buy in each group (hands, charms, ghosts, bag, army): the coins and the steps go with it, the save keeps it, the
//     price rises as before;
//   - a refused buy stays a refusal and says why, on the thing itself ("82 coins short", "All 3 steps", "In your bag",
//     "Your army is full", "Comes after level 20") and in Kasimir's words;
//   - Beethoven's ghost, not won yet, is dimmed with a lock and "Not won yet", in the list and at his shoulder;
//   - the army's "N of M" comes from the config (recruit.party), never a number of its own, and the mirror draws a few
//     soldiers and how many more;
//   - the mirror shows the wizard he picked, drawn by the game's own art (Edward and Brother Anselm), and her when it is her;
//   - the piano and the keyboard (a ware's badge note buys it, the left hand's badges move with the hand; the arrows or
//     the moving keys move the highlight, and Enter or middle C presses it, Go on to begin with);
//   - a phone (390x844 and 375x667): nothing wider than the screen, the mirror first and the bag after it, every ware
//     reachable above Go on, Go on held at the bottom and easy to hit, a tap buys.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import * as camp from "../web/js/campaign.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");
const WARES = camp.SHELVES.flatMap((k) => Object.keys(CONFIG.shop[k]));

/* --------------------------------------------------------------------- the keys -- */
test("every thing on the shelf has a key of its own in either hand, clear of the moving keys, the menu keys and middle C", () => {
  const taken = new Set([camp.PRESS_NOTE, CONFIG.hands.r.menu, CONFIG.hands.l.menu]);
  for (const v of ["b", "c"]) for (const h of ["r", "l"]) for (const p of Object.values(CONFIG.moves[v][h].move)) taken.add(p);
  for (const h of ["r", "l"]) {
    const K = camp.shopKeys(CONFIG, h), H = CONFIG.hands[h];
    for (const id of WARES) assert.ok(Number.isInteger(K[id]), `${h}: ${id} has a key`);
    const notes = WARES.map((id) => K[id]);
    assert.equal(new Set(notes).size, notes.length, `${h}: no two things share a key`);
    for (const id of WARES) assert.ok(!taken.has(K[id]), `${h}: ${id} (${K[id]}) is not a moving key, a menu key or middle C`);
    assert.deepEqual([K.health, K.mana, K.grenade], [H.health, H.mana, H.grenade], `${h}: the bag is on the keys that use it in a fight`);
  }
  assert.notEqual(camp.shopKeys(CONFIG, "l").swordsman, camp.shopKeys(CONFIG, "r").swordsman, "the soldiers go with the hand");
});

/* --------------------------------------------------------------- in the browser -- */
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

// a run at level 22: 640 coins, the staff one step up, three swordsmen and a flute archer, Mozart won and Beethoven not
const soldiers = (kinds) => kinds.map((kind, i) => ({ id: "a" + (i + 1), kind, name: "Soldier " + (i + 1), power: 1.1, paid: true }));
const RUN = (o = {}) => ({
  v: 1, seed: 5, wizard: 1, reached: 22, won: Array.from({ length: 21 }, (_, i) => i + 1), cards: {}, offers: {}, picked: [], staff: 0,
  allies: soldiers(["swordsman", "swordsman", "swordsman", "archer"]), nextAlly: 5, fallen: 0, recruited: {}, gold: 640, spent: 0,
  shop: { staff: 1 }, bag: { mana: 0, health: 0, grenade: 0, revive: 0 }, bought: { staff: 1 }, ghosts: { mozart: true },
  xp: { level: 9, have: 0 }, best: {}, falls: 0, todo: [], ...o,
});
const PHONES = { "390x844": { width: 390, height: 844 }, "375x667": { width: 375, height: 667 } };
async function open(run, { phone = null, still = false } = {}) {
  const context = await browser.newContext(phone ? { viewport: PHONES[phone], isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: still ? "reduce" : "no-preference" } : { viewport: { width: 1440, height: 900 }, reducedMotion: still ? "reduce" : "no-preference" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(([r]) => { localStorage.setItem("vad-analytics", "off"); if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("vienna-after-dark-run", r); } }, [JSON.stringify(run)]);
  await page.goto(base);
  await page.waitForFunction(() => window.__vad?.ready, null, { timeout: 60000 });
  return { page, errors, context };
}
// into the shop from the title (Go on goes back to the title); with a hand, the keys are laid for that hand first
const shop = (page, hand = null) => page.evaluate(async (hand) => {
  __vad.toTitle();
  if (hand) __vad.UI.openMap(__vad.CONFIG.levels.find((l) => l.hand === hand).n);
  __vad.UI.openShop(() => __vad.toTitle());
  await new Promise((r) => setTimeout(r, 800));
}, hand);
const ware = (page, id) => page.evaluate((id) => { const b = document.querySelector(`#shop .ware[data-id="${id}"]`); return { cls: b.className, text: b.textContent, plate: b.querySelector(".plate").textContent, nx: b.querySelector(".nx")?.textContent.trim(), note: b.dataset.note, badge: b.querySelector(".p-badge")?.textContent, on: b.querySelectorAll(".pp i.on").length }; }, id);
const state = (page, id) => page.evaluate((id) => { const C = __vad.CONFIG, r = __vad.run; return { gold: r.gold, owned: __vad.camp.owned(C, r, id), price: __vad.camp.priceOf(C, r, id), saved: JSON.parse(localStorage.getItem("vienna-after-dark-run")), coins: document.getElementById("sh-coins").textContent, says: document.getElementById("sh-says").textContent }; }, id);
const click = (page, id) => page.evaluate((id) => document.querySelector(`#shop .ware[data-id="${id}"]`).click(), id);

test("a buy in each group: the coins, the steps and the save go with it, the price rises as before, and it flies into the mirror", async () => {
  const { page, errors, context } = await open(RUN());
  try {
    await shop(page);
    const groups = { staff: "#sh-hands", purse: "#sh-charms", mozart: "#sh-ghosts", health: "#sh-bag", swordsman: "#sh-troops" };
    for (const [id, list] of Object.entries(groups)) {
      assert.equal(await page.evaluate(([id, list]) => !!document.querySelector(`${list} .ware[data-id="${id}"]`), [id, list]), true, `${id} is in ${list}`);
      const a = await state(page, id), w = await ware(page, id);
      assert.match(w.plate, new RegExp(`^${a.price}`), `${id}: its plate shows its price, ${a.price}`);
      await click(page, id);
      const flew = await page.evaluate(() => new Promise((r) => setTimeout(() => r(document.querySelectorAll("#shop .sh-fly").length), 120)));
      await page.waitForTimeout(800);
      const b = await state(page, id), v = await ware(page, id), t = camp.thing(CONFIG, id);
      assert.equal(b.gold, a.gold - a.price, `${id}: it cost ${a.price}`);
      assert.equal(b.owned, a.owned + 1, `${id}: one more`);
      assert.equal(b.coins, String(b.gold), `${id}: the purse says so`);
      assert.equal(b.saved.gold, b.gold, `${id}: and so does the save`);
      assert.equal(b.price, Math.round(t.price * Math.pow(t.more, (a.saved.bought[id] | 0) + 1)), `${id}: the next one costs what it always did`);
      if (!t.unit && t.shelf !== "items") assert.equal(v.on, b.owned, `${id}: the steps on its plate`);
      assert.ok(flew > 0, `${id}: coins fly from the purse`);
    }
    assert.match(await page.textContent("#sh-cap"), new RegExp(`^5 of ${CONFIG.recruit.party}$`));
    assert.match(await page.textContent('#sh-on .belt [data-bag="health"]'), /1/, "the potion is in the bag at his feet");
    assert.equal(await page.evaluate(() => __vad.run.shop.mozart), 1);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("held still for those who ask for less motion: the numbers change and nothing flies", async () => {
  const { page, errors, context } = await open(RUN(), { still: true });
  try {
    await shop(page);
    await click(page, "sword");
    const seen = await page.evaluate(() => ({ coins: document.getElementById("sh-coins").textContent, gold: __vad.run.gold, flying: document.querySelectorAll("#shop .sh-fly").length }));
    assert.equal(seen.coins, String(seen.gold), "the purse at once");
    assert.equal(seen.flying, 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("a refused buy says why, on the thing and in Kasimir's words, and nothing changes", async () => {
  const party = CONFIG.recruit.party, staffMost = CONFIG.shop.upgrades.staff.most;
  const cases = [
    { run: RUN({ gold: 50 }), id: "staff", cls: /is-short/, plate: /82 coins short/, says: /coins|purse/i },
    { run: RUN({ shop: { staff: staffMost }, bought: { staff: staffMost } }), id: "staff", cls: /is-done/, plate: new RegExp(`All ${staffMost} steps`), says: /last of them/ },
    { run: RUN({ bag: { mana: 0, health: 0, grenade: 0, revive: 1 } }), id: "revive", cls: /is-done/, plate: /In your bag/, says: /bag is full/ },
    { run: RUN({ allies: soldiers(Array.from({ length: party }, () => "swordsman")), nextAlly: party + 1 }), id: "archer", cls: /is-done/, plate: /Your army is full/, says: /army/, nx: new RegExp(`${party} of ${party} walk with you`) },
    { run: RUN({ reached: 4, won: [1, 2, 3] }), id: "mage", cls: /is-locked/, plate: new RegExp(`After level ${CONFIG.shop.barracks.mage.level}`), says: /carousel/, nx: new RegExp(`Comes after level ${CONFIG.shop.barracks.mage.level}`) },
    { run: RUN(), id: "beethoven", cls: /is-locked/, plate: /Not won yet/, says: /not mine to sell/, nx: new RegExp(`Win Beethoven's ghost first: he comes with level ${CONFIG.ghosts.beethoven.level}`) },
  ];
  const { page, errors, context } = await open(RUN());
  try {
    for (const c of cases) {
      await page.evaluate((r) => { __vad.run = r; }, c.run);
      await shop(page);
      const w = await ware(page, c.id), a = await state(page, c.id);
      assert.match(w.cls, c.cls, `${c.id}: ${w.cls}`);
      assert.match(w.plate, c.plate, `${c.id}: the plate says why: ${w.plate}`);
      if (c.nx) assert.match(w.nx, c.nx, `${c.id}: ${w.nx}`);
      await click(page, c.id);
      await page.waitForTimeout(150);
      const b = await state(page, c.id);
      assert.equal(b.gold, a.gold, `${c.id}: no coins taken`);
      assert.equal(b.owned, a.owned, `${c.id}: nothing more`);
      assert.match(b.says, c.says, `${c.id}: Kasimir says so: ${b.says}`);
      assert.match((await ware(page, c.id)).cls, /\bno\b/, `${c.id}: it shakes its head`);
    }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("Beethoven's ghost, not won yet, stands dimmed at his shoulder; Mozart, won, is lit", async () => {
  const { page, errors, context } = await open(RUN());
  try {
    await shop(page);
    const sg = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#sh-on .sg")].map((s) => [s.dataset.ghost, { cls: s.className, label: s.textContent.trim() }])));
    assert.match(sg.beethoven.cls, /\bnot\b/); assert.equal(sg.beethoven.label, "not won");
    assert.match(sg.mozart.cls, /\bwon\b/); assert.equal(sg.mozart.label, CONFIG.ghosts.mozart.short);
    assert.match((await ware(page, "beethoven")).plate, /Not won yet/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("the army's 'N of M' is the config's, and the mirror draws a few soldiers and how many more", async () => {
  const party = CONFIG.recruit.party;
  const { page, errors, context } = await open(RUN({ allies: soldiers(Array.from({ length: party }, (_, i) => ["swordsman", "archer", "knight", "mage", "cannon"][i % 5])), nextAlly: party + 1 }));
  try {
    await shop(page);
    assert.equal((await page.textContent("#sh-cap")).trim(), `${party} of ${party}`);
    const drawn = await page.evaluate(() => ({ men: document.querySelectorAll("#sh-on .men i").length, more: document.querySelector("#sh-on .more")?.textContent }));
    assert.ok(drawn.men > 0 && drawn.men < party, `${drawn.men} drawn`);
    assert.equal(drawn.more, `+${party - drawn.men}`);
    // the number is read from the config each time: a different limit, a different number
    const other = await page.evaluate(async () => { const C = __vad.CONFIG, was = C.recruit.party; C.recruit.party = was + 7; __vad.UI.openShop(() => __vad.toTitle()); await new Promise((r) => setTimeout(r, 100)); const t = document.getElementById("sh-cap").textContent; C.recruit.party = was; return t; });
    assert.equal(other.trim(), `${party} of ${party + 7}`);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("the mirror shows the wizard he picked, drawn by the game's own art: Edward, then Brother Anselm, then her", async () => {
  const { page, errors, context } = await open(RUN());
  try {
    const look = async (n) => {
      await page.evaluate((n) => { __vad.run.wizard = n; }, n);
      await shop(page);
      await page.waitForSelector(`#sh-mirror.drawn[data-wizard="${n}"]`, { timeout: 15000 });
      return page.evaluate(() => {
        const cv = document.getElementById("sh-fig"), d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data, grid = new Array(64).fill(0);
        let lit = 0;
        for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) { const i = (y * cv.width + x) * 4; if (d[i + 3] > 0) lit++; grid[Math.floor((y / cv.height) * 8) * 8 + Math.floor((x / cv.width) * 8)] += d[i] + d[i + 1] + d[i + 2]; }
        return { lit, grid, name: document.getElementById("sh-name").textContent, hands: document.getElementById("sh-h-hands").textContent };
      });
    };
    const edward = await look(1), anselm = await look(8);
    assert.equal(edward.name, `${CONFIG.wizards[1].name}, as he is now`);
    assert.equal(anselm.name, `${CONFIG.wizards[8].name}, as he is now`);
    assert.ok(edward.lit > 1000 && anselm.lit > 1000, "something is drawn");
    const diff = edward.grid.reduce((s, v, i) => s + Math.abs(v - anselm.grid[i]), 0) / edward.grid.reduce((s, v) => s + v, 1);
    assert.ok(diff > 0.05, `a different wizard in the mirror (${diff.toFixed(3)})`);
    const n = Object.keys(CONFIG.wizards).map(Number).find((k) => CONFIG.wizards[k].she);
    const her = await look(n);
    assert.equal(her.name, `${CONFIG.wizards[n].name}, as she is now`);
    assert.match(her.hands, /In her hands/);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("the piano and the keyboard: a badge's note buys it, the badges go with the hand, the highlight moves and middle C or Enter presses it", async () => {
  const { page, errors, context } = await open(RUN());
  try {
    const midi = (p) => page.evaluate((p) => { __vad.press(p, 0.7, "midi"); __vad.lift(p); }, p);
    for (const hand of ["r", "l"]) {
      await shop(page, hand);
      const K = camp.shopKeys(CONFIG, hand);
      for (const id of ["staff", "swordsman", "health"]) {
        const w = await ware(page, id);
        assert.equal(w.note, String(K[id]), `${hand}: ${id} is on ${K[id]}`);
        assert.ok(w.badge, `${hand}: ${id} wears its key`);
      }
      const a = await state(page, "health");
      await midi(K.health);
      await page.waitForTimeout(150);
      assert.equal((await state(page, "health")).owned, a.owned + 1, `${hand}: the health potion's key bought one`);
    }
    // the keyboard and middle C, as in every menu: the highlight starts on Go on (wearing middle C's badge), the arrows
    // and the moving keys take it to a ware, and Enter or middle C presses it
    const lit = () => page.evaluate(() => { const el = document.querySelector("#shop .navon"), k = document.querySelector("#sh-out .p-badge"); return { id: el?.dataset.id || el?.id, badge: getComputedStyle(k).visibility }; });
    const pressed = async (how) => {
      const { id } = await lit(), a = await state(page, id);
      await how();
      await page.waitForTimeout(150);
      const b = await state(page, id);
      assert.ok(b.owned === a.owned + 1 || /\bno\b/.test((await ware(page, id)).cls), `${id}: bought, or refused and shaking its head`);
      assert.equal(await page.evaluate(() => __vad.G.screen), "shop", "still in the shop");
    };
    await shop(page, "r");
    assert.deepEqual(await lit(), { id: "sh-out", badge: "visible" });
    await page.keyboard.press("ArrowUp");
    const on = await lit();
    assert.ok(on.id && on.id !== "sh-out", "the arrows move the highlight onto a ware");
    assert.equal(on.badge, "hidden", "and middle C's badge leaves Go on");
    await pressed(() => page.keyboard.press("Enter"));
    await midi(await page.evaluate(() => __vad.CONFIG.hands.r.move.up));
    await page.waitForTimeout(250);
    assert.notEqual((await lit()).id, "sh-out");
    await pressed(() => midi(camp.PRESS_NOTE));
    // Go on: from the highlight's first place, middle C goes on
    await shop(page, "r");
    assert.equal((await lit()).id, "sh-out");
    await midi(camp.PRESS_NOTE);
    await page.waitForFunction(() => __vad.G.screen === "title", null, { timeout: 5000 });
    assert.equal(await page.evaluate(() => document.getElementById("shop").classList.contains("show")), false);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

for (const phone of Object.keys(PHONES)) {
  test(`a phone (${phone}): nothing wider than the screen, the mirror first and the bag next, everything reachable above Go on`, async () => {
    const { page, errors, context } = await open(RUN(), { phone });
    try {
      await shop(page);
      const seen = await page.evaluate(() => {
        const W = innerWidth, H = innerHeight, app = document.getElementById("sh-shelves"), r = (el) => el.getBoundingClientRect();
        const out = [...document.querySelectorAll("#shop .ware, #sh-out, #sh-mirror, #sh-purse")].filter((el) => r(el).left < -0.5 || r(el).right > W + 0.5).map((el) => el.dataset.id || el.id);
        const go = r(document.getElementById("sh-out"));
        return { page: document.documentElement.scrollWidth - document.documentElement.clientWidth, app: app.scrollWidth - app.clientWidth, out, W, H,
          order: [r(document.getElementById("sh-mirror")).top, r(document.querySelector('#sh-bag .ware')).top, r(document.querySelector('#sh-hands .ware')).top],
          go: { top: go.top, bottom: go.bottom, height: go.height, width: go.width, fixed: getComputedStyle(document.getElementById("sh-out")).position } };
      });
      assert.equal(seen.page, 0, "the page does not scroll sideways");
      assert.equal(seen.app, 0, "the shop does not scroll sideways");
      assert.deepEqual(seen.out, [], "everything inside the screen's width");
      assert.ok(seen.order[0] < seen.order[1] && seen.order[1] < seen.order[2], `the mirror, then the bag, then the rest: ${seen.order}`);
      assert.equal(seen.go.fixed, "fixed");
      assert.ok(seen.go.bottom <= seen.H && seen.go.height >= 44 && seen.go.width >= seen.W * 0.8, `Go on is held at the bottom and easy to hit: ${JSON.stringify(seen.go)}`);
      // the last ware, scrolled to, stands clear of Go on
      const last = await page.evaluate(async () => { const app = document.getElementById("sh-shelves"); app.scrollTop = app.scrollHeight; await new Promise((r) => setTimeout(r, 100)); const w = [...document.querySelectorAll("#shop .ware")].pop().getBoundingClientRect(), go = document.getElementById("sh-out").getBoundingClientRect(); return { bottom: w.bottom, go: go.top }; });
      assert.ok(last.bottom <= last.go, `the last ware is above Go on: ${JSON.stringify(last)}`);
      // a tap buys
      await page.evaluate(() => { document.getElementById("sh-shelves").scrollTop = 0; });
      const a = await state(page, "mana");
      await page.tap('#shop .ware[data-id="mana"]');
      await page.waitForTimeout(150);
      assert.equal((await state(page, "mana")).owned, a.owned + 1, "a tap bought a mana potion");
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
}
