import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Every character is his own, like an alt (2026-12-04), in a real Chrome. Lionel: "you're not supposed to be able to
// change your level 60 wizard into a level 60 priest just like that. Instead you have to start a new character ... they
// start at level 1 and they don't have any of the shared items. It's like World of Warcraft, where you start an alt".
//
// The old single save moves to its character (a copy kept), the shelf of wizards shows how far each one is, a new one is
// asked about once in the page (never confirm()), starts at level 1 with nothing, switching back gives the first one back
// exactly, from the title and from the map, and an account keeps every character on the server. The rules themselves:
// tests/saves_test.mjs. Nothing here reaches Clerk or the database: both are stood in for, as in account_saves_test.mjs.

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const SUPABASE = "https://pvcnemlbbmuzynslfhcx.supabase.co";
const CLERK_JS = "https://cdn.jsdelivr.net/npm/@clerk/clerk-js@5/dist/clerk.browser.js";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg" };
const ASK = "Brother Anselm starts at level 1 with nothing carried over. Your other characters keep theirs.";

function serve() {
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const file = path.join(WEB, u === "/" ? "index.html" : u);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-cache" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, base: `http://localhost:${server.address().port}` })));
}

// Clerk as account.js uses it; the user is localStorage "stub-clerk-user", the token "tok-<user>"
const STUB_CLERK = `(() => {
  const who = () => { try { return localStorage.getItem("stub-clerk-user") || null; } catch { return null; } };
  const C = { user: null, session: null, loaded: false, ls: [],
    async load() { await new Promise((r) => setTimeout(r, 30)); const id = who(); this.user = id ? { id } : null; this.session = id ? { getToken: async () => "tok-" + id } : null; this.loaded = true; },
    addListener(f) { this.ls.push(f); if (this.loaded) f({ user: this.user, session: this.session }); return () => {}; } };
  window.Clerk = C;
})();`;

// the server: app.vad_save's rule (piano-game tools/migrations/2026-12-03-vienna-after-dark-saves.sql), one row per account and campaign
function fakeServer() {
  const db = new Map(), n = (x) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0);
  const takes = (inc, old) => n(inc.began) > n(old.began) || (n(inc.began) === n(old.began) && (inc.won.length > old.won.length || (inc.won.length === old.won.length && n(inc.at) >= n(old.at))));
  return {
    db,
    answer(req) {
      const fn = new URL(req.url()).pathname.replace("/rest/v1/rpc/", ""), auth = (req.headers().authorization || "").replace("Bearer ", ""), who = /^tok-/.test(auth) ? auth.slice(4) : null;
      const body = JSON.parse(req.postData() || "null"), json = (status, data) => ({ status, contentType: "application/json", body: JSON.stringify(data) });
      if (!who) return json(400, { code: "P1930" });
      if (fn === "vad_saves_mine") { const out = {}; for (const [k, v] of db) { const [u, c] = k.split("|"); if (u === who) out[c] = { run: v }; } return json(200, out); }
      if (body.p_run?.v !== 1 || !Array.isArray(body.p_run.won)) return json(400, { code: "P1932" });
      const k = `${who}|${body.p_campaign}`, old = db.get(k);
      if (!old || (!body.p_only_new && takes(body.p_run, old))) { db.set(k, body.p_run); return json(200, { kept: true, run: body.p_run }); }
      return json(200, { kept: false, run: old });
    },
  };
}

const won = (k) => Array.from({ length: k }, (_, i) => i + 1);
// Lionel's case: a level 60 run that says the priest (he switched his wizard to him the day the priest came)
const SIXTY = (o = {}) => ({
  v: 1, seed: 42, wizard: 8, reached: 61, won: won(60), gold: 2400, spent: 900, staff: 2, xp: { level: 60, have: 10 },
  cards: { red: 2, splash: 1 }, offers: {}, picked: [], allies: [{ id: "a1", kind: "swordsman", name: "Vroni", power: 1.3 }, { id: "a2", kind: "archer", name: "Wastl", power: 1.3 }], nextAlly: 3,
  fallen: 0, recruited: {}, shop: { boots: 2 }, bought: { boots: 2 }, bag: { mana: 3, health: 2, grenade: 1, revive: 1 }, ghosts: { mozart: true }, best: {}, falls: 4, todo: [], at: 1000, ...o,
});

let browser;
const launch = async () => (browser ||= await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] }));

async function open(base, srv, { seed = null, user = null, phone = false } = {}) {
  const ctx = await (await launch()).newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [], dialogs = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${String(e.message || e).slice(0, 200)}`));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(`console.error: ${m.text().slice(0, 200)}`); });
  page.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss().catch(() => {}); });
  await page.route("**/*", (r) => {
    const u = r.request().url();
    if (u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:")) return r.continue();
    if (u === CLERK_JS) return r.fulfill({ status: 200, contentType: "text/javascript", body: STUB_CLERK });
    if (srv && u.startsWith(`${SUPABASE}/rest/v1/rpc/vad_`)) return r.fulfill(srv.answer(r.request()));
    return r.abort();
  });
  await page.addInitScript(({ seed, user }) => {
    // confirm(), alert() and prompt() are never the way here: any call is counted
    window.__asked = 0; window.confirm = () => { window.__asked++; return true; }; window.alert = () => { window.__asked++; }; window.prompt = () => { window.__asked++; return null; };
    if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
    localStorage.setItem("vad-analytics", "off");
    localStorage.setItem("vad-account", user ? "on" : "off");
    localStorage.setItem("vienna-after-dark-cc", JSON.stringify({ taught: { r: true, l: true } }));
    if (seed) localStorage.setItem("vienna-after-dark-run", JSON.stringify(seed));
    if (user) localStorage.setItem("stub-clerk-user", user);
  }, { seed, user });
  const ready = () => page.waitForFunction(() => document.getElementById("loading")?.classList.contains("gone") && document.getElementById("title")?.classList.contains("show"), null, { timeout: 30000 });
  const b = {
    ctx, page, errors, dialogs,
    async go() { await page.goto(base + "/"); await ready(); await page.waitForTimeout(300); },
    async reload() { await page.reload(); await ready(); await page.waitForTimeout(300); },
    text: (id) => page.evaluate((id) => document.getElementById(id)?.textContent ?? null, id),
    screen: () => page.evaluate(() => __vad.G.screen),
    run: () => page.evaluate(() => { const r = JSON.parse(JSON.stringify(__vad.run)); delete r.at; return r; }),
    store: () => page.evaluate(() => JSON.parse(localStorage.getItem("vienna-after-dark-run-chars") || "null")),
    key: (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), k),
    asking: () => page.evaluate(() => !document.getElementById("wz-ask").hidden),
    asked: () => page.evaluate(() => window.__asked),
    // the shelf of wizards on wizard n
    async shelf(n) { await page.evaluate((n) => __vad.UI.setWizard(n), n); await page.waitForTimeout(60); },
    async press(key) { await page.keyboard.press(key); await page.waitForTimeout(120); },
  };
  return b;
}
const noAt = (r) => { const o = JSON.parse(JSON.stringify(r)); delete o.at; return o; };

test("the old save is Edward's; the shelf shows how far each one is; a new one is asked about in the page and starts at level 1 with nothing; switching back gives Edward back exactly", async () => {
  const { server, base } = await serve();
  try {
    const old = SIXTY();
    const b = await open(base, null, { seed: old });
    await b.go();
    // the save moved: Edward's (it said the priest, who came the same day), a copy kept, the old key gone
    assert.equal(await b.text("wiz-name"), "Edward");
    assert.match(await b.text("who"), /^Level 60, 2400 coins, 2 allies/);
    assert.deepEqual(await b.key("vienna-after-dark-run-backup"), old, "the copy, as it was");
    assert.equal(await b.key("vienna-after-dark-run"), null);
    assert.deepEqual(Object.keys((await b.store()).chars), ["edward"]);
    const edward = await b.run();
    assert.equal(edward.wizard, 1);

    // the shelf: Edward level 60, the priest new
    await b.page.click("#btn-wizard");
    assert.equal(await b.screen(), "wizards");
    assert.equal(await b.text("wz-save"), "Level 60 reached · 60 levels won");
    await b.shelf(8);
    assert.equal(await b.text("wz-name"), "Brother Anselm");
    assert.equal(await b.text("wz-save"), "New: starts at level 1");
    for (const n of [2, 3, 4, 5, 6, 7]) { await b.shelf(n); assert.equal(await b.text("wz-save"), "New: starts at level 1", `wizard ${n}`); }

    // the priest chosen: asked first, in the page; the piano's highlight is on Start; Escape (the menu key) closes it
    await b.shelf(8);
    await b.page.click("#wz-ok");
    assert.equal(await b.asking(), true);
    assert.equal(await b.text("wz-ask-t"), ASK);
    assert.equal(await b.page.evaluate(() => __vad.nav.at?.id), "wz-yes");
    assert.equal((await b.run()).wizard, 1, "nothing changed yet");
    await b.press("ArrowLeft");                                      // the wheel behind it does not turn
    assert.equal(await b.text("wz-name"), "Brother Anselm");
    await b.press("Escape");
    assert.equal(await b.asking(), false);
    assert.equal(await b.screen(), "wizards", "back to the shelf, not away");
    assert.equal((await b.run()).wizard, 1);

    // again, and Enter (middle C) starts him
    await b.page.click("#wz-ok");
    assert.equal(await b.asking(), true);
    await b.press("Enter");
    assert.equal(await b.screen(), "title");
    assert.equal(await b.text("wiz-name"), "Brother Anselm");
    assert.equal(await b.text("who"), "", "nothing begun");
    const p = await b.run();
    assert.equal(p.wizard, 8);
    assert.deepEqual([p.xp.level, p.gold, p.reached, p.won.length, p.staff], [1, 0, 1, 0, 0], "level 1, no coins, the first level");
    assert.deepEqual([p.allies, p.shop, p.bought, p.ghosts, p.cards], [[], {}, {}, {}, {}], "no army, no upgrades, no ghosts, no cards");
    assert.ok(Object.values(p.bag).every((k) => k === 0), "an empty bag");
    const st = await b.store();
    assert.equal(st.current, "priest");
    assert.deepEqual(noAt(st.chars.edward), edward, "Edward is kept as he was");

    // the priest plays a little; back to Edward: no question (he has been played), and exactly him
    await b.page.evaluate(() => { const r = __vad.run; r.won.push(1); r.reached = 2; r.gold = 35; r.xp = { level: 2, have: 3 }; __vad.run = r; });
    await b.page.click("#btn-wizard");
    await b.shelf(1);
    await b.page.click("#wz-ok");
    assert.equal(await b.asking(), false);
    assert.equal(await b.screen(), "title");
    assert.equal(await b.text("wiz-name"), "Edward");
    assert.match(await b.text("who"), /^Level 60, 2400 coins, 2 allies/);
    assert.deepEqual(await b.run(), edward, "switching back restores him");
    await b.page.click("#btn-wizard");
    await b.shelf(8);
    assert.equal(await b.text("wz-save"), "Level 2 reached · 1 level won", "and the priest keeps his");

    // a reload: still Edward, both kept
    await b.reload();
    assert.equal(await b.text("wiz-name"), "Edward");
    assert.deepEqual(Object.keys((await b.store()).chars).sort(), ["edward", "priest"]);
    assert.equal(await b.asked(), 0, "never confirm(), alert() or prompt()");
    assert.deepEqual(b.dialogs, []);
    assert.deepEqual(b.errors, []);
    await b.ctx.close();
  } finally { server.close(); }
});

test("from the map too; New campaign then a new character; the question fits a phone", async () => {
  const { server, base } = await serve();
  try {
    const b = await open(base, null, { seed: SIXTY({ wizard: 2 }), phone: true });
    await b.go();
    assert.equal(await b.text("wiz-name"), "Madame Holunder", "an old save that says a wizard is his");
    // the map's Wizard button: the priest, asked, started; the map is his (level 1), not hers
    await b.page.evaluate(() => __vad.UI.openMap(__vad.run.reached));
    await b.page.evaluate(() => document.getElementById("mp-wiz").click());
    assert.equal(await b.screen(), "wizards");
    await b.shelf(8);
    await b.page.evaluate(() => document.getElementById("wz-ok").click());
    assert.equal(await b.asking(), true);
    const box = await b.page.evaluate(() => { const r = (id) => document.getElementById(id).getBoundingClientRect(); return [r("wz-ask"), r("wz-yes"), r("wz-no")].map((x) => [x.left, x.top, x.right, x.bottom]); });
    for (const [l, t, r, bt] of box) assert.ok(l >= 0 && t >= 0 && r <= 390 && bt <= 844 && r > l && bt > t, `on the screen: ${[l, t, r, bt]}`);
    await b.page.tap("#wz-yes");
    await b.page.waitForTimeout(150);
    assert.equal(await b.screen(), "map");
    assert.equal(await b.page.evaluate(() => __vad.UI.mapSel), 1);
    assert.match(await b.text("mp-line"), /^Brother Anselm, level 1/);

    // New campaign for Holunder, then the priest from its shelf: he plays his first level; she keeps her level and purse
    await b.page.evaluate(() => { __vad.UI.openWizards(() => __vad.toTitle()); __vad.UI.setWizard(2); __vad.UI.okWizard(); });
    assert.equal(await b.text("wiz-name"), "Madame Holunder");
    await b.page.evaluate(() => { const n = document.getElementById("btn-new"); n.click(); n.click(); });
    assert.equal(await b.screen(), "wizards");
    assert.equal(await b.text("wz-ok-t"), "Begin");
    await b.shelf(8);
    await b.page.evaluate(() => document.getElementById("wz-ok").click());
    assert.equal(await b.asking(), true, "begun but nothing played yet: still new, still asked");
    await b.page.tap("#wz-yes");
    await b.page.waitForFunction(() => /^(play|teach)$/.test(__vad.G.screen), null, { timeout: 15000 });
    assert.equal(await b.page.evaluate(() => __vad.run.wizard), 8);
    const st = await b.store();
    assert.deepEqual([st.chars.holunder.xp.level, st.chars.holunder.gold, st.chars.holunder.reached, st.chars.holunder.won.length], [60, 2400, 1, 0], "her campaign begun again, her level and purse kept");
    assert.equal(await b.asked(), 0);
    assert.deepEqual(b.errors, []);
    await b.ctx.close();
  } finally { server.close(); }
});

test("an account holds every character: the old run copied once, two characters there and back on another device", async () => {
  const { server, base } = await serve();
  const srv = fakeServer();
  const old = SIXTY({ wizard: 1 });
  srv.db.set("user_A|vienna", structuredClone(old));
  try {
    const a = await open(base, srv, { user: "user_A" });
    await a.go();
    assert.equal(await a.text("wiz-name"), "Edward");
    assert.match(await a.text("who"), /^Level 60, 2400 coins/);
    await a.page.waitForFunction(() => !__vad.saves.dirty.size, null, { timeout: 6000 });
    assert.deepEqual(srv.db.get("user_A|vienna-backup"), old, "the account's old run, copied as it was");
    assert.ok(srv.db.get("user_A|vienna").chars?.edward, "the row is a store now");

    // the priest begun on this device, and played a little
    await a.page.click("#btn-wizard");
    await a.shelf(8);
    await a.page.click("#wz-ok");
    assert.equal(await a.text("wz-ask-t"), ASK);
    await a.page.click("#wz-yes");
    await a.page.evaluate(() => { const r = __vad.run; r.won.push(1); r.reached = 2; r.gold = 30; r.xp = { level: 2, have: 0 }; __vad.run = r; });
    const t = Date.now();
    while (!srv.db.get("user_A|vienna").chars.priest?.gold && Date.now() - t < 6000) await new Promise((r) => setTimeout(r, 50));
    const row = srv.db.get("user_A|vienna");
    assert.deepEqual(Object.keys(row.chars).sort(), ["edward", "priest"]);
    assert.equal(row.current, "priest");
    assert.equal(row.chars.edward.xp.level, 60);
    await a.ctx.close();

    // another device, nothing of it on this browser: the priest played last, Edward on the shelf at 60, and back to him
    const b = await open(base, srv, { user: "user_A", phone: true });
    await b.go();
    assert.equal(await b.text("wiz-name"), "Brother Anselm");
    assert.match(await b.text("who"), /^Level 2, 30 coins/);
    await b.page.evaluate(() => document.getElementById("btn-wizard").click());
    await b.shelf(1);
    assert.equal(await b.text("wz-save"), "Level 60 reached · 60 levels won");
    await b.page.evaluate(() => document.getElementById("wz-ok").click());
    assert.equal(await b.asking(), false);
    assert.match(await b.text("who"), /^Level 60, 2400 coins/);
    const backups = [...srv.db.keys()].filter((k) => k.endsWith("-backup"));
    assert.deepEqual(backups, ["user_A|vienna-backup"], "copied once");
    assert.deepEqual(b.errors, []);
    await b.ctx.close();
  } finally { server.close(); }
});

test("the shop's mirror shows the character played now, and his own purse, after a switch", async () => {
  const { server, base } = await serve();
  try {
    const b = await open(base, null, { seed: SIXTY({ wizard: 1 }) });
    await b.go();
    await b.page.evaluate(() => __vad.UI.openShop(() => __vad.toTitle()));
    await b.page.waitForTimeout(300);
    assert.equal(await b.text("sh-name"), "Edward, as he is now");
    assert.equal(await b.page.evaluate(() => document.getElementById("sh-mirror").dataset.wizard), "1");
    assert.match(await b.text("sh-coins"), /2400/);
    await b.page.evaluate(() => __vad.toTitle());
    await b.page.click("#btn-wizard");
    await b.shelf(8);
    await b.page.click("#wz-ok");
    await b.page.click("#wz-yes");
    await b.page.evaluate(() => __vad.UI.openShop(() => __vad.toTitle()));
    await b.page.waitForTimeout(300);
    assert.equal(await b.text("sh-name"), "Brother Anselm, as he is now");
    assert.equal(await b.page.evaluate(() => document.getElementById("sh-mirror").dataset.wizard), "8");
    assert.doesNotMatch(await b.text("sh-coins"), /2400/, "his own purse, not Edward's");
    assert.deepEqual(b.errors, []);
    await b.ctx.close();
  } finally { server.close(); }
});

test("no confirm() anywhere in the game", () => {
  const files = fs.readdirSync(path.join(WEB, "js"), { recursive: true }).filter((f) => f.endsWith(".js"));
  for (const f of files) assert.doesNotMatch(fs.readFileSync(path.join(WEB, "js", f), "utf8"), /(^|[^\w.$])(confirm|alert|prompt)\s*\(|window\.(confirm|alert|prompt)/, f);
});

test.after(async () => { await browser?.close(); });
