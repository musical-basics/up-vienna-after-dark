import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The run follows the account, in a real Chrome (2026-12-03). Lionel: "When I sign out of one account and then log into
// another, I still see the same stats on my characters for Vienna After Dark."
//
// Two accounts and a guest in ONE browser (one browser context, its localStorage kept from load to load): account B never
// sees A's run, a guest's run moves into a fresh account once, a reload (or another device) gets the account's run from
// the server, a server that is away loses nothing, an account changed while the page is open swaps the run on the title
// and never in the middle of a level, a Clerk that does not load is a guest, and Clerk is asked only on the game's domain.
//
// NOTHING HERE REACHES CLERK OR THE DATABASE. Clerk's script is answered with a stand-in (the signed-in user is what
// localStorage "stub-clerk-user" says; its token is "tok-<user>"), the two save functions (rpc/vad_saves_mine and
// rpc/vad_save) are answered by a server of the test's own with app.vad_save's rule, and every other request off this
// machine is refused. No account is made and nothing is written anywhere.

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const SUPABASE = "https://pvcnemlbbmuzynslfhcx.supabase.co";
const CLERK_JS = "https://cdn.jsdelivr.net/npm/@clerk/clerk-js@5/dist/clerk.browser.js";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg" };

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

// Clerk, as far as account.js uses it: load(), user, session.getToken({ template }), addListener()
const STUB_CLERK = `(() => {
  const who = () => { try { return localStorage.getItem("stub-clerk-user") || null; } catch { return null; } };
  const ls = [];
  const C = {
    user: null, session: null, loaded: false,
    async load() { await new Promise((r) => setTimeout(r, 40)); this._set(who()); this.loaded = true; },
    _set(id) {
      this.user = id ? { id } : null;
      this.session = id ? { getToken: async (o) => (o && o.template === "supabase" ? "tok-" + id : null) } : null;
      for (const f of ls) f({ user: this.user, session: this.session });
    },
    addListener(f) { ls.push(f); if (this.loaded) f({ user: this.user, session: this.session }); return () => {}; },
  };
  window.Clerk = C;
  window.__stubClerk = {
    pk: document.currentScript && document.currentScript.dataset.clerkPublishableKey,
    switchTo(id) { if (id) localStorage.setItem("stub-clerk-user", id); else localStorage.removeItem("stub-clerk-user"); C._set(id); },
  };
})();`;

const RUN = (o = {}) => ({ v: 1, seed: 42, reached: 1, won: [], wizard: 1, gold: 0, staff: 0, shoes: 0, xp: { level: 1, have: 0 }, cards: {}, allies: [], nextAlly: 1, fallen: 0, recruited: {}, spent: 0, shop: {}, bought: {}, bag: { mana: 0, health: 0, revive: 0, grenade: 0 }, ghosts: {}, best: {}, falls: 0, todo: [], offers: {}, picked: [], ...o });
const won = (n) => Array.from({ length: n }, (_, i) => i + 1);

// the run of the character played now in a store (every character is his own, 2026-12-04: saves.js), or an old single run
const nowOf = (s) => (s && s.chars ? s.chars[s.current] || null : s || null);

// the server: one row per account and campaign, app.vad_save's rule (the SQL itself: piano-game tools/vad-saves-db-test.sql)
function fakeServer() {
  const db = new Map(), calls = [];
  const n = (x) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0);
  const takes = (inc, old) => n(inc.began) > n(old.began) || (n(inc.began) === n(old.began) && (inc.won.length > old.won.length || (inc.won.length === old.won.length && n(inc.at) >= n(old.at))));
  return {
    db, calls, mode: "ok",
    run: (k) => nowOf(db.get(k)),
    answer(req) {
      const fn = new URL(req.url()).pathname.replace("/rest/v1/rpc/", ""), h = req.headers();
      const auth = (h.authorization || "").replace("Bearer ", ""), who = /^tok-/.test(auth) ? auth.slice(4) : null;
      let body = null;
      try { body = JSON.parse(req.postData() || "null"); } catch { /* none */ }
      calls.push({ fn, who, body, profile: h["content-profile"], apikey: !!h.apikey });
      if (this.mode === "down") return null;
      const json = (status, data) => ({ status, contentType: "application/json", body: JSON.stringify(data) });
      if (!who) return json(400, { code: "P1930", message: "Sign in first." });
      if (fn === "vad_saves_mine") {
        const out = {};
        for (const [k, v] of db) { const [u, c] = k.split("|"); if (u === who) out[c] = { run: v, updated_at: new Date().toISOString() }; }
        return json(200, out);
      }
      if (fn === "vad_save") {
        const k = `${who}|${body.p_campaign}`, old = db.get(k);
        if (!old || (!body.p_only_new && takes(body.p_run, old))) { db.set(k, body.p_run); return json(200, { kept: true, run: body.p_run }); }
        return json(200, { kept: false, run: old });
      }
      return json(404, { message: "no such function" });
    },
  };
}

let browser;
const launch = async () => (browser ||= await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] }));

// one browser (a context) for a whole story; `as`: the page believes it is at that origin, its files come from here
async function openBrowser(base, srv, { guest = null, user = null, clerk = "stub", as = null, flag = "on" } = {}) {
  const ctx = await (await launch()).newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [], outside = [], clerkAsked = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${String(e.message || e).slice(0, 200)}`));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(`console.error: ${m.text().slice(0, 200)}`); });
  await page.route("**/*", (r) => {
    const req = r.request(), u = req.url();
    if (as && u.startsWith(as)) {
      const rel = new URL(u).pathname.replace(/^\/vienna-after-dark\//, "/");
      const file = path.join(WEB, rel === "/" ? "index.html" : rel);
      if (!new URL(u).pathname.startsWith(new URL(as).pathname) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: "" });
      return r.fulfill({ status: 200, contentType: TYPES[path.extname(file)] || "application/octet-stream", body: fs.readFileSync(file) });
    }
    if (u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:")) return r.continue();
    if (u === CLERK_JS) {
      clerkAsked.push(u);
      return clerk === "stub" ? r.fulfill({ status: 200, contentType: "text/javascript", body: STUB_CLERK }) : r.abort();
    }
    if (u.startsWith(`${SUPABASE}/rest/v1/rpc/vad_`)) { const a = srv.answer(req); return a ? r.fulfill(a) : r.abort(); }
    outside.push(u);
    return r.abort();
  });
  await page.addInitScript(({ guest, user, flag }) => {
    try {
      if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      if (flag) localStorage.setItem("vad-account", flag);
      localStorage.setItem("vad-analytics", "off");
      localStorage.setItem("vienna-after-dark-cc", JSON.stringify({ taught: { r: true, l: true } }));
      if (guest) localStorage.setItem("vienna-after-dark-run", JSON.stringify(guest));
      if (user) localStorage.setItem("stub-clerk-user", user);
    } catch { /* private mode */ }
  }, { guest, user, flag });
  const ready = () => page.waitForFunction(() => document.getElementById("loading")?.classList.contains("gone") && document.getElementById("title")?.classList.contains("show"), null, { timeout: 30000 });
  const b = {
    ctx, page, errors, outside, clerkAsked,
    async go(where = "/") { await page.goto((as || base) + where); await ready(); await page.waitForTimeout(300); },
    async reload() { await page.reload(); await ready(); await page.waitForTimeout(300); },
    // the account Clerk will say is signed in from the next load on
    as: (id) => page.evaluate((id) => { if (id) localStorage.setItem("stub-clerk-user", id); else localStorage.removeItem("stub-clerk-user"); }, id),
    // what the title shows of the run: "Level 2, 140 coins" (nothing for a run not begun)
    who: () => page.evaluate(() => document.getElementById("who").textContent),
    mapCount: () => page.evaluate(() => document.getElementById("map-name").textContent),
    run: () => page.evaluate(() => ({ won: __vad.run.won.length, gold: __vad.run.gold })),
    key: (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), k),
    // the run of the character played now, in this browser's store for an account (or a guest: null)
    mine: (uid) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), uid ? `vienna-after-dark-run-chars@${uid}` : "vienna-after-dark-run-chars").then(nowOf),
    keys: () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("vienna-after-dark-run")).sort()),
    until: (fn, what, ms = 6000) => page.waitForFunction(fn, null, { timeout: ms }).catch(() => assert.fail(`waited for: ${what}`)),
  };
  return b;
}
const waitFor = async (check, what, ms = 6000) => { const t = Date.now(); while (!check()) { if (Date.now() - t > ms) assert.fail(`waited for: ${what}`); await new Promise((r) => setTimeout(r, 50)); } };

test("two accounts and a guest in one browser: each sees only their own run", async () => {
  const { server, base } = await serve();
  const srv = fakeServer();
  try {
    // a guest has played two levels; then A signs in (on the main game's page) and comes back
    const b = await openBrowser(base, srv, { guest: RUN({ won: won(2), reached: 3, gold: 140, xp: { level: 3, have: 0 } }), user: "user_A" });
    await b.go();
    assert.match(await b.who(), /140 coins/, "A has the guest's run: it moved into the account");
    assert.equal(srv.run("user_A|vienna")?.gold, 140, "and the server has it for A");
    assert.equal(srv.calls.find((c) => c.fn === "vad_save")?.body.p_only_new, true, "only where A had none");
    assert.deepEqual(await b.keys(), ["vienna-after-dark-run-backup", "vienna-after-dark-run-chars@user_A"], "the guest's key is empty: it moved, once (its old run's copy stays)");
    assert.ok(srv.calls.every((c) => c.profile === "app" && c.apikey), "schema app, with the public key");

    // signed out: a guest, with nothing of A's
    await b.as(null); await b.reload();
    assert.equal(await b.who(), "", "signed out: not A's run");
    assert.deepEqual(await b.run(), { won: 0, gold: 0 });

    // B signs in: a fresh run, and nothing of the guest's moved again
    await b.as("user_B"); await b.reload();
    assert.equal(await b.who(), "", "B never sees A's run");
    assert.deepEqual(await b.run(), { won: 0, gold: 0 });
    assert.equal(srv.db.has("user_B|vienna"), false);

    // B plays: two levels won, 60 coins; sent to B's row
    await b.page.evaluate((r) => { __vad.run = r; }, RUN({ won: won(1), reached: 2, gold: 60, xp: { level: 2, have: 0 } }));
    await waitFor(() => srv.run("user_B|vienna")?.gold === 60, "B's run on the server");
    assert.equal(srv.run("user_A|vienna").gold, 140, "A's row untouched");

    // A again: A's run, not B's
    await b.as("user_A"); await b.reload();
    assert.match(await b.who(), /140 coins/);
    assert.equal(await b.mapCount(), "2 of 120");

    // another device (this browser's copy gone): the run comes from the server
    await b.page.evaluate(() => localStorage.removeItem("vienna-after-dark-run-chars@user_A"));
    await b.reload();
    assert.match(await b.who(), /140 coins/, "a reload with no copy here restores A's run from the server");
    assert.equal((await b.mine("user_A"))?.gold, 140, "and keeps it here again");

    // B on that same browser after all this: B's own
    await b.as("user_B"); await b.reload();
    assert.match(await b.who(), /60 coins/);
    assert.deepEqual(b.errors, []);
    assert.deepEqual(b.outside, [], "nothing else was asked of the outside");
    await b.ctx.close();
  } finally { server.close(); }
});

test("an account that has a run keeps it; the guest's stays the guest's", async () => {
  const { server, base } = await serve();
  const srv = fakeServer();
  srv.db.set("user_A|vienna", RUN({ won: won(5), reached: 6, gold: 500, at: 10 }));
  try {
    const b = await openBrowser(base, srv, { guest: RUN({ won: won(2), reached: 3, gold: 140 }), user: "user_A" });
    await b.go();
    assert.match(await b.who(), /500 coins/, "A's own run");
    assert.equal(srv.run("user_A|vienna").gold, 500);
    assert.equal(srv.db.get("user_A|vienna-backup").gold, 500, "the account's old run, copied once into a row of its own");
    assert.equal((await b.mine(null))?.gold, 140, "the guest's is still the guest's");
    await b.as(null); await b.reload();
    assert.match(await b.who(), /140 coins/, "and a guest plays it again");
    assert.deepEqual(b.errors, []);
    await b.ctx.close();
  } finally { server.close(); }
});

test("the server away loses nothing; the further run wins when it is back; a won level is never written away", async () => {
  const { server, base } = await serve();
  const srv = fakeServer();
  srv.db.set("user_A|vienna", RUN({ won: won(2), reached: 3, gold: 140, at: 1000 }));
  try {
    const b = await openBrowser(base, srv, { user: "user_A" });
    await b.go();
    assert.match(await b.who(), /140 coins/);

    // the server goes away; the game plays on, and keeps what is won here
    srv.mode = "down";
    await b.reload();
    assert.match(await b.who(), /140 coins/, "from this browser's copy");
    await b.page.evaluate((r) => { __vad.run = r; }, RUN({ won: won(3), reached: 4, gold: 200, at: 2000 }));
    await b.page.waitForTimeout(2200);
    assert.equal(srv.run("user_A|vienna").gold, 140, "not sent: no server");
    assert.equal((await b.mine("user_A"))?.gold, 200, "kept here");

    // back: this browser's is further, so the server gets it
    srv.mode = "ok";
    await b.reload();
    await waitFor(() => srv.run("user_A|vienna")?.gold === 200, "the further run sent when the server is back");
    assert.match(await b.who(), /200 coins/);

    // another device won more meanwhile: that run is the one, here too; this browser's older one does not overwrite it
    const other = structuredClone(srv.db.get("user_A|vienna"));
    other.chars.edward = RUN({ won: won(6), reached: 7, gold: 900, at: 5 }); other.won = [...new Set([...other.won, ...won(6).map((n) => `edward:${n}`)])];
    srv.db.set("user_A|vienna", other);
    await b.reload();
    assert.match(await b.who(), /900 coins/, "the further run from the server");
    await b.page.evaluate((r) => { __vad.run = r; }, RUN({ won: won(3), reached: 4, gold: 250 }));      // a stale tab saves
    await b.page.waitForTimeout(2200);
    assert.equal(srv.run("user_A|vienna").gold, 900, "six won levels are not written away by three");
    assert.equal((await b.mine("user_A"))?.gold, 900, "and this browser takes the further run");
    assert.match(await b.who(), /900 coins/, "and plays it");
    assert.deepEqual(b.errors, []);
    await b.ctx.close();
  } finally { server.close(); }
});

test("an account changed while the page is open: the run swaps on the title, never in the middle of a level", async () => {
  const { server, base } = await serve();
  const srv = fakeServer();
  srv.db.set("user_A|vienna", RUN({ won: won(2), reached: 3, gold: 140, at: 10 }));
  srv.db.set("user_B|vienna", RUN({ won: won(1), reached: 2, gold: 60, at: 10 }));
  try {
    const b = await openBrowser(base, srv, { user: "user_A" });
    await b.go();
    assert.match(await b.who(), /140 coins/);

    // signed out and into B in another tab: Clerk says so here
    await b.page.evaluate(() => __stubClerk.switchTo("user_B"));
    await b.until(() => /60 coins/.test(document.getElementById("who").textContent), "the title shows B's run");
    assert.deepEqual(await b.run(), { won: 1, gold: 60 });

    // in the middle of B's level, A comes back: the level finishes on B's run, and goes to B
    await b.page.evaluate(() => __vad.play(2));
    assert.equal(await b.page.evaluate(() => __vad.G.screen), "play");
    await b.page.evaluate(() => __stubClerk.switchTo("user_A"));
    await b.page.waitForTimeout(500);
    assert.deepEqual(await b.run(), { won: 1, gold: 60 }, "still B's run in the level");
    await b.page.evaluate(() => { __vad.run.gold = 61; __vad.toTitle(); });       // what the level gave, kept as the title opens
    await b.until(() => /140 coins/.test(document.getElementById("who").textContent), "the title shows A's run");
    assert.equal((await b.mine("user_B"))?.gold, 61, "B's level kept for B on this browser");
    await b.page.waitForTimeout(2000);
    assert.equal(srv.run("user_A|vienna").gold, 140, "nothing of B's went to A");
    assert.equal(srv.run("user_B|vienna").gold, 60, "and nothing was sent for B while A is signed in");
    assert.ok(srv.calls.filter((c) => c.fn === "vad_save").every((c) => c.who !== "user_A" || JSON.stringify(c.body.p_run).indexOf('"gold":61') < 0), "never with A's token");

    // signed out: a guest at once, with nothing of either
    await b.page.evaluate(() => __stubClerk.switchTo(null));
    await b.until(() => document.getElementById("who").textContent === "", "a guest's title");
    assert.deepEqual(await b.run(), { won: 0, gold: 0 });
    assert.deepEqual(b.errors, []);
    await b.ctx.close();
  } finally { server.close(); }
});

test("a Clerk that does not load is a guest, and the game plays", async () => {
  const { server, base } = await serve();
  const srv = fakeServer();
  try {
    const b = await openBrowser(base, srv, { guest: RUN({ won: won(2), reached: 3, gold: 140 }), user: "user_A", clerk: "down" });
    await b.go();
    assert.equal(b.clerkAsked.length, 1, "Clerk was asked");
    assert.match(await b.who(), /140 coins/, "the guest's run");
    assert.equal(srv.calls.length, 0, "nothing sent");
    await b.page.evaluate(() => __vad.play(3));
    assert.equal(await b.page.evaluate(() => __vad.G.screen), "play");
    assert.deepEqual(b.errors, []);
    await b.ctx.close();
  } finally { server.close(); }
});

test("Clerk is asked on the game's domain (the live key), and not on this project's own address", async () => {
  const { server, base } = await serve();
  const srv = fakeServer();
  srv.db.set("user_A|vienna", RUN({ won: won(4), reached: 5, gold: 420, at: 10 }));
  try {
    const live = await openBrowser(base, srv, { user: "user_A", as: "https://app.ultimatepianist.com/vienna-after-dark/", flag: null });
    await live.go("");
    assert.equal(live.clerkAsked.length, 1);
    assert.match(await live.page.evaluate(() => __stubClerk.pk), /^pk_live_/, "the live Clerk instance");
    assert.match(await live.who(), /420 coins/, "the account's run from the server");
    assert.deepEqual(live.errors, []);
    await live.ctx.close();

    const own = await openBrowser(base, srv, { guest: RUN({ won: won(1), reached: 2, gold: 20 }), user: "user_A", as: "https://up-vienna-after-dark.vercel.app/", flag: null });
    await own.go("");
    assert.equal(own.clerkAsked.length, 0, "no Clerk on the project's own address");
    assert.match(await own.who(), /20 coins/, "a guest's run");
    assert.deepEqual(own.errors, []);
    await own.ctx.close();
  } finally { server.close(); }
});

test.after(async () => { await browser?.close(); });
