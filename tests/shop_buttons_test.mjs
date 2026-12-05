// The shop's own three buttons (Lionel: "The shop needs an exit run and a "Back to Main Menu" button when you're in the
// shop. And also a settings button."): Exit run, Main menu and Settings, at the top of Kasimir Kreisel's shop. Checked
// in every campaign (Vienna's street map, Für Elise's forest map, Feux follets' marsh map), on a desk (1440x900), a phone
// held upright (390x844) and a phone on its side (844x390):
//   - the three are on the screen, whole, nothing covers them and they cover nothing (no shelf, not Go on); on a phone
//     they stay on top with the shelves scrolled to the end, and every shelf can still be seen whole between them and
//     Go on. None carries a note, so no key that buys can press one;
//   - Exit run, from a shop visited after a level's card with its recruitment still to do: the map, the same place the
//     pause menu's Street map goes; the coins and what was bought kept and saved; the recruitment still to do, saved,
//     and it comes first when he begins from the map. In Vienna a ghost's screen still to do comes first the same way;
//   - Main menu: the title, the run saved first (a change not saved yet is in the save), the recruitment still to do,
//     and it comes first from the title's Play;
//   - Settings: the pause menu's own options over the shop, called Settings, from their top; a setting changed sticks
//     and is saved, and Go on returns to the shop with the highlight where it was. Esc in the shop still opens them;
//   - the keyboard (Tab reaches each, Enter presses it, the arrows walk the three) and the piano (every key the shop
//     sells by leaves the three alone; middle C presses the one highlighted);
//   - Space is Go on (Lionel: "in the shop the Go On button should be the space bar"): it leaves the shop exactly as a
//     click on Go on does, whatever has the focus or the highlight (a focused ware is not bought, Exit run not pressed);
//     Enter still presses the highlight; with the settings open over the shop Space leaves the shop alone.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");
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

const SIZES = {
  desk: { viewport: { width: 1440, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  side: { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
};
const TOOLS = { "sh-exit": "Exit run", "sh-title": "Main menu", "sh-settings": "Settings" };
async function open(campaign, size) {
  const context = await browser.newContext(SIZES[size]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(() => { localStorage.setItem("vad-analytics", "off"); });
  await page.goto(base);
  await page.waitForFunction(() => window.__vad?.ready, null, { timeout: 60000 });
  if (campaign !== "vienna") await page.evaluate((id) => __vad.useCampaign(id), campaign);
  assert.equal(await page.evaluate(() => __vad.campaign), campaign);
  return { page, errors, context };
}
// a run that has just won its first level with a recruitment (Vienna's, Für Elise's 5, the marsh's 5), 640 coins; its card is taken
// on the cards screen and the shop visited from there ("Visit Shop"), so the recruitment is still to do. `todo` puts
// something else still to do instead, and the shop is opened from the title
const midFlow = (page, { todo = null, ghosts = {}, won = 0 } = {}) => page.evaluate(async ({ todo, ghosts, won }) => {
  const C = __vad.CONFIG, N = C.levels.find((l) => l.recruit && l.n > 1).n, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const last = Math.max(N, won), r = __vad.camp.newRun(5);
  Object.assign(r, { reached: last + 1, won: Array.from({ length: last }, (_, i) => i + 1), gold: 640, xp: { level: 6, have: 0 }, ghosts, todo: todo || ["cards:" + N, "recruit:" + N] });
  __vad.run = r;
  __vad.toTitle();
  if (todo) { document.getElementById("btn-shop").click(); await wait(800); return N; }
  __vad.UI.openCards(N);
  await wait(420);
  __vad.UI.take(0);
  await wait(420);
  document.getElementById("cd-shop").click();
  await wait(800);                                                             // a menu hears the piano after 700 ms
  return N;
}, { todo, ghosts, won });
const now = (page) => page.evaluate(() => {
  const r = __vad.run, s = __vad.saves.read(__vad.campaign);
  return { screen: __vad.G.screen, gold: r.gold, bag: { ...r.bag }, todo: [...r.todo], saved: { gold: s.gold, bag: { ...s.bag }, todo: [...s.todo] } };
});
const where = (page) => page.evaluate(() => ({ screen: __vad.G.screen, sel: __vad.UI.mapSel, map: document.getElementById("map-sheet").dataset.map || "streets", shown: document.getElementById("map").classList.contains("show") }));
// Tab until the button has the focus (the keyboard alone), then Enter
async function tabTo(page, id) {
  await page.evaluate(() => document.activeElement?.blur?.());
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate((id) => document.activeElement?.id === id, id)) return;
  }
  assert.fail(`Tab never reached #${id}`);
}
const press = (page, p) => page.evaluate((p) => { __vad.press(p, 0.7, "midi"); __vad.lift(p); }, p);
// the way each size presses: the keyboard on a desk, a tap on a phone, the piano (the highlight and middle C) on its side
async function use(page, size, id) {
  if (size === "desk") { await tabTo(page, id); await page.keyboard.press("Enter"); }
  else if (size === "phone") await page.tap(`#${id}`);
  else { await page.evaluate((id) => __vad.nav.set(document.getElementById(id)), id); await press(page, 60); }
}

const MAPS = { vienna: "streets", elise: "forest", feux: "marsh" };
for (const campaign of Object.keys(MAPS)) for (const size of Object.keys(SIZES)) {
  test(`${campaign}, ${size}: Exit run, Main menu and Settings in the shop`, async () => {
    const { page, errors, context } = await open(campaign, size);
    try {
      /* ------------------------------------------------------------- where they are -- */
      const N = await midFlow(page);
      assert.equal(await page.evaluate(() => __vad.G.screen), "shop");
      const look = () => page.evaluate((TOOLS) => {
        const box = (el) => el.getBoundingClientRect(), over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        const others = [...document.querySelectorAll("#shop .ware, #shop .gb, #shop .sh-free, #sh-mirror, #sh-purse, #sh-says, #sh-kas-w, #shop .sh-top h2, #shop .sh-h:not([hidden]), #sh-party, #sh-out")];
        return Object.keys(TOOLS).map((id) => {
          const b = document.getElementById(id), a = box(b), hit = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
          return { id, name: b.textContent.trim(), whole: a.left >= 0 && a.top >= 0 && a.right <= innerWidth && a.bottom <= innerHeight, size: [a.width, a.height], top: !!hit && b.contains(hit), covers: others.filter((o) => over(a, box(o))).map((o) => o.id || o.className), note: b.dataset.note ?? null, nav: __vad.nav.items().includes(b), tab: b.tabIndex };
        });
      }, TOOLS);
      for (const t of await look()) {
        assert.equal(t.name, TOOLS[t.id], `${t.id} says what it does`);
        assert.ok(t.whole, `${t.id} is whole on the screen`);
        assert.ok(t.size[0] >= 36 && t.size[1] >= 34, `${t.id} is big enough to hit: ${t.size}`);
        assert.ok(t.top, `nothing covers ${t.id}`);
        assert.deepEqual(t.covers, [], `${t.id} covers nothing`);
        assert.equal(t.note, null, `${t.id} carries no note: no key that buys can press it`);
        assert.ok(t.nav && t.tab >= 0, `${t.id} is reached by the highlight and by Tab`);
      }
      if (size !== "desk") {
        // a phone: with the shelves scrolled to the end the three stay on top, and every shelf can be seen whole between them and Go on
        await page.evaluate(() => { const s = document.getElementById("sh-shelves"); s.scrollTop = s.scrollHeight; });
        for (const t of await look()) assert.ok(t.top && t.whole, `${t.id} stays on top with the shelves scrolled`);
        const hidden = await page.evaluate(() => {
          const top = document.querySelector("#shop .sh-top").getBoundingClientRect().bottom, go = document.getElementById("sh-out").getBoundingClientRect().top, out = [];
          for (const w of document.querySelectorAll("#shop .ware")) { __vad.nav.set(w); const b = w.getBoundingClientRect(); if (b.top < top - 1 || b.bottom > go + 1) out.push(`${w.dataset.id} ${Math.round(b.top)}..${Math.round(b.bottom)} (${Math.round(top)}..${Math.round(go)})`); }
          return out;
        });
        assert.deepEqual(hidden, [], "every shelf is seen whole when the highlight is on it");
        await page.evaluate(() => { document.getElementById("sh-shelves").scrollTop = 0; __vad.nav.refresh(document.getElementById("sh-out")); });
      }
      // the arrows walk the three
      await page.evaluate(() => __vad.nav.set(document.getElementById("sh-exit")));
      const walked = [];
      for (const k of ["ArrowRight", "ArrowRight", "ArrowLeft"]) { await page.keyboard.press(k); walked.push(await page.evaluate(() => __vad.nav.at?.id)); }
      assert.deepEqual(walked, ["sh-title", "sh-settings", "sh-title"], "the arrows walk the three");
      // every key the shop sells by (either hand's, and the ghosts' bench) buys or refuses, and never presses one of the three
      const keys = await page.evaluate(() => { const C = __vad.CONFIG, c = __vad.camp; return [...new Set([...Object.values(c.shopKeys(C, "r")), ...Object.values(c.shopKeys(C, "l")), ...Object.values(c.PICK_KEYS)])]; });
      for (const p of keys) {
        await press(page, p);
        const st = await page.evaluate(() => ({ screen: __vad.G.screen, pick: !document.getElementById("sh-pick").hidden }));
        if (st.pick) await page.evaluate(() => __vad.UI.closePick());
        assert.equal(st.screen, "shop", `key ${p} leaves the shop alone`);
      }

      /* ------------------------------------------------------------------ Exit run -- */
      // first the pause menu's Street map from the same place, to compare with
      await midFlow(page);
      await page.keyboard.press("Escape");
      await page.waitForSelector("#pause.show");
      await page.click("#btn-street");
      const street = await where(page);
      // then Exit run, after a buy
      await midFlow(page);
      await page.evaluate(() => document.querySelector('#shop .ware[data-id="health"]').click());
      const bought = await now(page);
      assert.equal(bought.gold, 640 - (await page.evaluate(() => __vad.camp.priceOf(__vad.CONFIG, { ...__vad.run, bought: {} }, "health"))), "the potion cost its price");
      assert.equal(bought.bag.health, 1);
      await use(page, size, "sh-exit");
      await page.waitForFunction(() => __vad.G.screen === "map");
      const exit = await where(page), left = await now(page);
      assert.deepEqual(exit, street, "Exit run goes where the pause menu's Street map goes");
      assert.equal(exit.map, MAPS[campaign], "the campaign's own map");
      assert.equal(exit.sel, await page.evaluate(() => __vad.run.reached), "at the level the run has reached");
      assert.equal(left.gold, bought.gold, "the coins stay");
      assert.deepEqual(left.bag, bought.bag, "what was bought stays");
      assert.deepEqual(left.todo, ["recruit:" + N], "the recruitment is still to do");
      assert.deepEqual(left.saved, { gold: left.gold, bag: left.bag, todo: left.todo }, "and all of it is saved");
      // the next time he goes on, from the map, the recruitment comes first; nothing is passed over
      await page.click("#mp-ok");
      await page.waitForFunction(() => __vad.G.screen === "recruit");
      assert.equal(await page.evaluate(() => __vad.UI.rec?.level), N, "its own recruitment");
      await page.evaluate(() => __vad.toTitle());
      if (campaign === "vienna") {
        // a ghost's screen still to do (Beethoven, won at 20), the shop opened from the title: kept, and first from the map
        await midFlow(page, { todo: ["ghost:beethoven"], ghosts: { beethoven: true }, won: 20 });
        await use(page, size, "sh-exit");
        await page.waitForFunction(() => __vad.G.screen === "map");
        assert.deepEqual((await now(page)).saved.todo, ["ghost:beethoven"], "the ghost's screen is still to do, saved");
        await page.click("#mp-ok");
        await page.waitForFunction(() => __vad.G.screen === "ghost");
        await page.evaluate(() => __vad.toTitle());
      }

      /* ----------------------------------------------------------------- Main menu -- */
      await midFlow(page);
      await page.evaluate(() => { __vad.run.gold += 7; });                         // not saved yet
      const before = await now(page);
      assert.notEqual(before.saved.gold, before.gold);
      await use(page, size, "sh-title");
      await page.waitForFunction(() => __vad.G.screen === "title");
      assert.ok(await page.evaluate(() => document.getElementById("title").classList.contains("show")), "the title");
      const home = await now(page);
      assert.equal(home.saved.gold, before.gold, "saved first: the change not saved yet is in the save");
      assert.deepEqual(home.saved.todo, ["recruit:" + N], "the recruitment still to do, saved");
      await page.click("#btn-play");
      await page.waitForFunction(() => __vad.G.screen === "recruit");
      await page.evaluate(() => __vad.toTitle());

      /* ------------------------------------------------------------------ Settings -- */
      await midFlow(page);
      await use(page, size, "sh-settings");
      await page.waitForSelector("#pause.show");
      const sheet = await page.evaluate(() => ({ head: document.getElementById("pause-head").textContent, from: __vad.G.pauseState.from, shop: document.getElementById("shop").classList.contains("show"), top: document.querySelector("#pause .panel").scrollTop, letters: document.getElementById("opt-letters").getBoundingClientRect().height > 0, restart: document.getElementById("btn-restart").hidden }));
      assert.deepEqual(sheet, { head: "Settings", from: "shop", shop: true, top: 0, letters: true, restart: true }, "the pause menu's own options over the shop, from their top");
      assert.equal(await page.evaluate(() => __vad.nav.at?.id), "btn-resume", "the highlight on Go on, as in the pause menu");
      const was = await page.evaluate(() => __vad.opt.letters), want = was === "off" ? "on" : "off";
      await page.click(`#opt-letters button[data-v="${want}"]`);
      await page.locator("#vol-sfx").evaluate((el) => { el.value = "20"; el.dispatchEvent(new Event("input", { bubbles: true })); });
      const kept = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem("vienna-after-dark-cc")); return { letters: __vad.opt.letters, sfx: __vad.opt.sfx, saved: [s.letters, s.sfx] }; });
      assert.deepEqual(await kept(), { letters: want, sfx: 20, saved: [want, 20] }, "the settings changed, and saved");
      // Go on returns to the shop, the highlight on Settings where it was (the piano on its side: middle C presses Go on)
      if (size === "side") { await page.evaluate(() => __vad.nav.set(document.getElementById("btn-resume"))); await page.waitForTimeout(750); await press(page, 60); } else await page.click("#btn-resume");
      await page.waitForFunction(() => __vad.G.screen === "shop");
      assert.deepEqual(await page.evaluate(() => ({ pause: document.getElementById("pause").classList.contains("show"), at: __vad.nav.at?.id })), { pause: false, at: "sh-settings" }, "back in the shop where he was");
      assert.deepEqual(await kept(), { letters: want, sfx: 20, saved: [want, 20] }, "the settings stick");
      // Esc in the shop opens the same settings, still as they were set
      await page.keyboard.press("Escape");
      await page.waitForSelector("#pause.show");
      assert.deepEqual(await page.evaluate(() => ({ head: document.getElementById("pause-head").textContent, sel: document.querySelector("#opt-letters .sel")?.dataset.v, sfx: document.getElementById("vol-sfx").value })), { head: "Settings", sel: want, sfx: "20" });
      await page.click("#btn-resume");
      await page.waitForFunction(() => __vad.G.screen === "shop");
      /* ------------------------------------------------------------- Space is Go on -- */
      // what Go on does from here: the recruitment still to do (the shop was visited from the cards)
      await midFlow(page);
      await page.click("#sh-out");
      await page.waitForFunction(() => __vad.G.screen !== "shop");
      const goOn = await page.evaluate(() => ({ screen: __vad.G.screen, level: __vad.UI.rec?.level ?? null, todo: [...__vad.run.todo] }));
      assert.deepEqual(goOn, { screen: "recruit", level: N, todo: ["recruit:" + N] }, "Go on goes on to the recruitment");
      await page.evaluate(() => __vad.toTitle());
      // Space does the same, with the focus on a ware (not bought) or on Exit run (not pressed), the highlight anywhere
      for (const focus of ['#shop .ware[data-id="health"]', "#sh-exit"]) {
        await midFlow(page);
        await page.focus(focus);
        const gold = await page.evaluate(() => __vad.run.gold);
        await page.keyboard.press("Space");
        await page.waitForFunction(() => __vad.G.screen !== "shop");
        const sp = await page.evaluate(() => ({ screen: __vad.G.screen, level: __vad.UI.rec?.level ?? null, todo: [...__vad.run.todo] }));
        assert.deepEqual(sp, goOn, `Space is Go on (the focus on ${focus})`);
        assert.equal(await page.evaluate(() => __vad.run.gold), gold, `nothing bought (the focus on ${focus})`);
        await page.evaluate(() => __vad.toTitle());
      }
      // Enter still presses the highlight: a ware is bought, and he stays
      await midFlow(page);
      await page.evaluate(() => __vad.nav.set(document.querySelector('#shop .ware[data-id="health"]')));
      const g0 = await page.evaluate(() => __vad.run.gold);
      await page.keyboard.press("Enter");
      assert.deepEqual(await page.evaluate(() => ({ screen: __vad.G.screen, health: __vad.run.bag.health })), { screen: "shop", health: 1 }, "Enter buys the highlighted ware");
      assert.ok((await page.evaluate(() => __vad.run.gold)) < g0);
      // with the settings open over the shop, Space leaves the shop alone
      await use(page, size, "sh-settings");
      await page.waitForSelector("#pause.show");
      await page.waitForTimeout(150);
      await page.keyboard.press("Space");
      await page.waitForTimeout(250);
      const still = await page.evaluate(() => ({ screen: __vad.G.screen, shop: document.getElementById("shop").classList.contains("show"), left: !__vad.UI.shopThen, todo: [...__vad.run.todo] }));
      assert.ok(/^(pause|shop)$/.test(still.screen) && still.shop && !still.left, `Space with the settings open leaves the shop alone: ${JSON.stringify(still)}`);
      assert.deepEqual(still.todo, ["recruit:" + N]);
      if (still.screen === "pause") { await page.click("#btn-resume"); await page.waitForFunction(() => __vad.G.screen === "shop"); }

      // from a level the same menu is still called Paused
      await page.evaluate(() => { __vad.opt.taught.r = __vad.opt.taught.l = true; __vad.play(1); });
      await page.waitForFunction(() => __vad.G.screen === "play");
      await page.evaluate(() => __vad.pause());
      assert.equal(await page.evaluate(() => document.getElementById("pause-head").textContent), "Paused");

      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  });
}
