import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Vienna After Dark's analytics (2026-12-03): the light version of Piano Attack's, on the same wire.
//
// A session row (analytics.sessions) with app "vienna-after-dark", the host and the landing; the shared visitor id in
// localStorage "up-vid"; visitor_ensure; a heartbeat; and the events vad_level_start, vad_level_end and vad_boss_win in
// analytics.events (a level's start and end say which character played it: "character", 2026-12-04). Writes only, and never in the game's way.
//
// NOTHING HERE REACHES THE DATABASE. The page's requests to Supabase are intercepted in the browser and answered
// here, every other request off this machine is refused, and the page's own analytics are off on localhost unless a
// test turns them on (localStorage "vad-analytics" = "on").

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const SUPABASE = "https://pvcnemlbbmuzynslfhcx.supabase.co";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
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

// a run in the middle of the campaign, the two hands already taught
const run = (reached) => ({ v: 1, seed: 42, reached, won: Array.from({ length: reached - 1 }, (_, i) => i + 1), wizard: 1, gold: 100, staff: 0, shoes: 0, xp: { level: 2, have: 0 }, cards: {}, allies: [], nextAlly: 1, fallen: 0, recruited: {}, spent: 0, shop: {}, bought: {}, bag: { mana: 0, health: 0, revive: 0, grenade: 0 }, ghosts: {}, best: {}, falls: 0, todo: [], offers: {}, picked: [] });

let browser;
// `answer`: what the database says to every write: "ok" (the real answers), a status number, "drop" (the connection
// fails) or "hang" (never answers)
// `as`: the game is served under that origin instead of the local one (a made-up public name, or the real one), the
// way tests/release_check_test.mjs does it: the page believes it is there, and the files come from this machine
async function open(base, { on = true, vid = null, reached = 2, answer = "ok", as = null, where = "/" } = {}) {
  browser ||= await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [], sent = [], outside = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${String(e.message || e).slice(0, 200)}`));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(`console.error: ${m.text().slice(0, 200)}`); });
  await page.route("**/*", (r) => {
    const req = r.request(), u = req.url();
    if (as && u.startsWith(as)) {
      const rel = new URL(u).pathname.replace(/^\/vienna-after-dark\//, "/");
      const file = path.join(WEB, rel === "/" ? "index.html" : rel);
      if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) return r.fulfill({ status: 404, body: "" });
      return r.fulfill({ status: 200, contentType: TYPES[path.extname(file)] || "application/octet-stream", body: fs.readFileSync(file) });
    }
    if (u.startsWith(base) || u.startsWith("data:") || u.startsWith("blob:")) return r.continue();
    if (u.startsWith(SUPABASE)) {
      const url = new URL(u);
      let body = null;
      try { body = JSON.parse(req.postData() || "null"); } catch { body = req.postData(); }
      sent.push({ method: req.method(), path: url.pathname.replace("/rest/v1/", ""), query: url.search, headers: req.headers(), body });
      if (answer === "drop") return r.abort();
      if (answer === "hang") return;
      if (typeof answer === "number") return r.fulfill({ status: answer, contentType: "application/json", body: JSON.stringify({ message: "refused", code: "42501" }) });
      if (/visitor_ensure/.test(u)) return r.fulfill({ status: 200, contentType: "application/json", body: "true" });
      return r.fulfill({ status: /rpc\//.test(u) ? 204 : 201, body: "" });
    }
    outside.push(u);
    return r.abort();
  });
  await page.addInitScript(({ on, vid, run }) => {
    try {
      if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      if (on) localStorage.setItem("vad-analytics", "on");
      if (vid) localStorage.setItem("up-vid", vid);
      localStorage.setItem("vienna-after-dark-run", JSON.stringify(run));
      localStorage.setItem("vienna-after-dark-cc", JSON.stringify({ taught: { r: true, l: true } }));
    } catch { /* private mode */ }
  }, { on, vid, run: run(reached) });
  await page.goto((as || base) + where);
  await page.waitForFunction(() => document.getElementById("loading")?.classList.contains("gone") && (location.hostname !== "localhost" || window.__vad?.ready), null, { timeout: 30000 });
  const events = () => sent.filter((s) => s.path === "events").flatMap((s) => s.body);
  return {
    ctx, page, errors, sent, outside, events,
    named: (name) => events().filter((e) => e.name === name),
    flush: () => page.evaluate(async () => { const { track } = await import(new URL("js/analytics.js", document.baseURI).href); track._flush(); }),
    end: (phase) => page.evaluate((phase) => { const g = __vad.G.game; if (phase === "lost") g.wizard.hp = 0; g.phase = phase; g.phaseT = 0; g.out.push({ type: phase === "won" ? "win" : "lose" }); }, phase),
    result: () => page.waitForSelector("#result.show", { timeout: 10000 }),
  };
}
test.after(async () => { await browser?.close(); });

test("a visit sends its visitor, its session row, session_start, and the level events with their shapes", async () => {
  const { server, base } = await serve();
  const vid = "00000000-0000-4000-8000-0000000000a1";           // a made-up visitor of the test
  try {
    const d = await open(base, { vid });
    await d.page.waitForFunction(() => window.__vad.G.screen === "title");
    // a level, lost; the same level again, won; a boss level won
    await d.page.evaluate(() => __vad.play(2));
    await d.page.waitForFunction(() => __vad.G.screen === "play");
    await d.page.waitForTimeout(1200);
    await d.end("lost");
    await d.result();
    await d.page.evaluate(() => __vad.play(2));
    await d.page.waitForFunction(() => __vad.G.screen === "play" && !document.getElementById("result").classList.contains("show"));
    await d.page.waitForTimeout(1200);
    await d.end("won");
    await d.result();
    await d.flush();
    await d.page.waitForTimeout(600);

    // the visitor, the shared one in "up-vid"
    const ensure = d.sent.find((s) => s.path === "rpc/visitor_ensure");
    assert.ok(ensure, "visitor_ensure is called");
    assert.equal(ensure.body.p_id, vid, "the visitor is the one in localStorage up-vid");
    assert.equal(ensure.body.p_device.app, "vienna-after-dark");
    assert.equal(ensure.body.p_landing, "/");
    assert.equal(await d.page.evaluate(() => localStorage.getItem("up-vid")), vid, "the key is read, not rewritten");

    // the session row
    const sessions = d.sent.filter((s) => s.path === "sessions");
    assert.equal(sessions.length, 1, "one session row for the visit");
    const row = sessions[0].body;
    assert.deepEqual(Object.keys(row).sort(), ["device", "id", "landing", "referrer", "visitor_id"]);
    assert.match(row.id, UUID);
    assert.equal(row.visitor_id, vid);
    assert.equal(row.device.app, "vienna-after-dark");
    assert.equal(row.landing, "/");
    assert.ok(d.sent.indexOf(ensure) < d.sent.indexOf(sessions[0]), "the visitor row exists before the session row (a foreign key)");

    // every event is for that session and that visitor, with no profile
    const events = d.events();
    for (const e of events) {
      assert.deepEqual(Object.keys(e).sort(), ["at", "name", "profile_id", "props", "session_id", "visitor_id"]);
      assert.equal(e.session_id, row.id);
      assert.equal(e.visitor_id, vid);
      assert.equal(e.profile_id, null);
      assert.ok(!Number.isNaN(Date.parse(e.at)));
    }
    assert.deepEqual(events.map((e) => e.name), ["session_start", "vad_level_start", "vad_level_end", "vad_level_start", "vad_level_end"]);
    const start = d.named("session_start")[0].props;
    assert.equal(start.app, "vienna-after-dark");
    assert.match(start.host, /^localhost:\d+$/);
    assert.equal(start.new_visitor, true);
    assert.equal(start.landing, null);

    const [s1, s2] = d.named("vad_level_start");
    assert.deepEqual(s1.props, { campaign: "vienna", level: 2, hand: "r", control: "piano", difficulty: "normal", character: "edward" }, "and who played (every character is his own, 2026-12-04)");
    assert.deepEqual(s2.props, s1.props);
    const [lost, won] = d.named("vad_level_end");
    assert.deepEqual(Object.keys(lost.props), ["campaign", "level", "won", "seconds", "wizard_level", "character"]);
    assert.equal(lost.props.character, "edward");
    assert.equal(lost.props.campaign, "vienna");
    assert.equal(lost.props.level, 2);
    assert.equal(lost.props.won, false);
    assert.equal(won.props.won, true);
    for (const e of [lost, won]) {
      assert.ok(Number.isInteger(e.props.seconds) && e.props.seconds >= 0, `seconds is a whole number: ${e.props.seconds}`);
      assert.ok(Number.isInteger(e.props.wizard_level) && e.props.wizard_level >= 1, `wizard_level: ${e.props.wizard_level}`);
    }
    assert.equal(d.named("vad_boss_win").length, 0, "no boss in level 2, and a lost level has none either");

    // writes only, and only to analytics, only these four
    assert.deepEqual([...new Set(d.sent.map((s) => s.method))], ["POST"], "never a read");
    assert.ok(d.sent.every((s) => ["rpc/visitor_ensure", "sessions", "events", "rpc/session_heartbeat"].includes(s.path)), `paths: ${[...new Set(d.sent.map((s) => s.path))]}`);
    assert.ok(d.sent.every((s) => s.headers["content-profile"] === "analytics" && s.headers.prefer === "return=minimal"));
    assert.ok(d.sent.every((s) => s.headers.apikey && s.headers.authorization === `Bearer ${s.headers.apikey}`), "the anon key, as everywhere on the wire");
    assert.deepEqual(d.outside, [], "nothing else leaves the page");
    assert.deepEqual(d.errors, []);
    await d.ctx.close();
  } finally { server.close(); }
});

test("a boss won says vad_boss_win; the first heartbeat carries the session's seconds and clicks", async () => {
  const { server, base } = await serve();
  try {
    const d = await open(base, { reached: 10 });
    await d.page.evaluate(() => __vad.play(10));
    await d.page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game.level === 10);
    await d.page.waitForTimeout(800);
    await d.end("won");
    await d.result();
    await d.flush();
    await d.page.waitForTimeout(600);
    assert.deepEqual(d.named("vad_boss_win").map((e) => e.props), [{ campaign: "vienna", level: 10 }]);
    assert.deepEqual(d.named("vad_level_end").map((e) => [e.props.level, e.props.won]), [[10, true]]);
    assert.deepEqual(d.named("vad_level_start").map((e) => e.props.hand), ["r"]);

    // the first heartbeat is at five seconds
    await d.page.click("body", { position: { x: 5, y: 5 } });
    await d.page.waitForTimeout(5500);
    const beats = d.sent.filter((s) => s.path === "rpc/session_heartbeat");
    assert.ok(beats.length >= 1, "a heartbeat");
    const b = beats[0].body;
    assert.deepEqual(Object.keys(b).sort(), ["p_clicks", "p_duration", "p_id", "p_midi", "p_profile_id", "p_runs_completed", "p_runs_started", "p_screens"]);
    assert.equal(b.p_id, d.sent.find((s) => s.path === "sessions").body.id);
    assert.ok(b.p_duration >= 4 && b.p_duration <= 30, `p_duration ${b.p_duration}`);
    assert.equal(b.p_profile_id, null);
    assert.deepEqual(d.errors, []);
    await d.ctx.close();
  } finally { server.close(); }
});

test("the left-hand and the mouse: the level start says which hand, which control, which difficulty", async () => {
  const { server, base } = await serve();
  try {
    const d = await open(base, { reached: 8 });
    await d.page.evaluate(() => { __vad.setControl("mouse"); __vad.setDifficulty("hard"); });
    await d.page.evaluate(() => __vad.play(8));
    await d.page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game.level === 8);
    await d.flush();
    await d.page.waitForTimeout(500);
    assert.deepEqual(d.named("vad_level_start").map((e) => e.props), [{ campaign: "vienna", level: 8, hand: "l", control: "mouse", difficulty: "hard", character: "edward" }]);
    await d.ctx.close();
  } finally { server.close(); }
});

test("a new visitor gets an up-vid, made once and kept; a returning one is not told new", async () => {
  const { server, base } = await serve();
  try {
    const d = await open(base, { vid: null });
    const vid = await d.page.evaluate(() => localStorage.getItem("up-vid"));
    assert.match(vid, UUID, "made when it is missing");
    assert.equal(d.sent.find((s) => s.path === "rpc/visitor_ensure").body.p_id, vid);
    assert.equal(d.sent.find((s) => s.path === "sessions").body.visitor_id, vid);
    await d.page.reload();
    await d.page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading")?.classList.contains("gone"), null, { timeout: 30000 });
    assert.equal(await d.page.evaluate(() => localStorage.getItem("up-vid")), vid, "the same visitor on the next visit");
    assert.equal(d.sent.filter((s) => s.path === "sessions").length, 2, "and a new session");
    assert.equal(new Set(d.sent.filter((s) => s.path === "sessions").map((s) => s.body.id)).size, 2);
    await d.ctx.close();
  } finally { server.close(); }
});

test("localhost sends nothing unless a test turns it on, and 'off' turns it off anywhere", async () => {
  const { server, base } = await serve();
  try {
    const d = await open(base, { on: false });
    await d.page.evaluate(() => __vad.play(2));
    await d.page.waitForFunction(() => __vad.G.screen === "play");
    await d.page.waitForTimeout(1500);
    await d.end("won");
    await d.result();
    await d.page.waitForTimeout(3500);
    assert.deepEqual(d.sent, [], "a recipe or a test on this machine writes no row");
    assert.equal(await d.page.evaluate(() => localStorage.getItem("up-vid")), null, "and makes no visitor");
    await d.ctx.close();

    const o = await open(base, { on: true });
    await o.page.evaluate(() => localStorage.setItem("vad-analytics", "off"));
    await o.page.reload();
    await o.page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading")?.classList.contains("gone"), null, { timeout: 30000 });
    const before = o.sent.length;
    await o.page.waitForTimeout(800);
    assert.equal(o.sent.length, before, "off is off");
    await o.ctx.close();
  } finally { server.close(); }
});

test("only the real addresses send: a made-up public host (the release check's) sends and makes nothing", async () => {
  const { server, base } = await serve();
  try {
    for (const as of ["http://public.vienna.local", "https://vienna-after-dark.example.com", "https://up-vienna-after-dark-git-x.vercel.app", "https://notultimatepianist.com"]) {
      const d = await open(base, { on: false, as, where: "/?level=1" });
      await d.page.waitForTimeout(1500);
      assert.equal(await d.page.evaluate(() => location.origin), as);
      assert.deepEqual(d.sent, [], `${as}: no request to the database`);
      assert.equal(await d.page.evaluate(() => localStorage.getItem("up-vid")), null, `${as}: no visitor made`);
      await d.ctx.close();
    }
  } finally { server.close(); }
});

test("app.ultimatepianist.com/vienna-after-dark/ sends by default: its host and its landing are in the rows", async () => {
  const { server, base } = await serve();
  try {
    const d = await open(base, { on: false, as: "https://app.ultimatepianist.com", where: "/vienna-after-dark/" });
    await d.page.waitForFunction(() => document.body.dataset.screen === "title");
    await d.page.waitForTimeout(500);
    await d.flush();
    await d.page.waitForTimeout(600);
    assert.equal(await d.page.evaluate(() => location.pathname), "/vienna-after-dark/");
    const vid = await d.page.evaluate(() => localStorage.getItem("up-vid"));
    assert.match(vid, UUID);
    assert.equal(d.sent.find((x) => x.path === "rpc/visitor_ensure").body.p_landing, "/vienna-after-dark/");
    assert.equal(d.sent.find((x) => x.path === "sessions").body.landing, "/vienna-after-dark/");
    const start = d.named("session_start")[0].props;
    assert.deepEqual([start.app, start.host], ["vienna-after-dark", "app.ultimatepianist.com"]);
    assert.deepEqual(d.errors, []);
    await d.ctx.close();
  } finally { server.close(); }
});

test("a database that refuses, fails or never answers does not break or slow the game", async () => {
  const { server, base } = await serve();
  try {
    for (const answer of [401, 500, "drop", "hang"]) {
      const d = await open(base, { answer });
      await d.page.evaluate(() => __vad.play(2));
      await d.page.waitForFunction(() => __vad.G.screen === "play", null, { timeout: 8000 });
      const frames = await d.page.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 1000) r(n); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
      assert.ok(frames > 15, `${answer}: the page still draws (${frames} frames in a second)`);
      await d.end("won");
      await d.result();
      await d.flush();
      await d.page.waitForTimeout(600);
      assert.equal(await d.page.evaluate(() => __vad.G.screen), "result", `${answer}: the result comes`);
      assert.ok(d.sent.length >= 2, `${answer}: the page did try`);
      assert.deepEqual(d.errors, [], `${answer}: no error in the page`);
      await d.ctx.close();
    }
  } finally { server.close(); }
});

test("hiding the page flushes what is queued with keepalive, so a closing tab still reports", async () => {
  const { server, base } = await serve();
  try {
    const d = await open(base);
    await d.page.evaluate(() => {
      window.__keep = [];
      const f = window.fetch;
      window.fetch = (u, init) => { if (String(u).includes("/rest/v1/")) window.__keep.push({ u: String(u), keepalive: !!init?.keepalive }); return f(u, init); };
    });
    await d.page.evaluate(() => __vad.play(2));
    await d.page.waitForFunction(() => __vad.G.screen === "play");
    await d.page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    await d.page.waitForTimeout(500);
    const keep = await d.page.evaluate(() => window.__keep);
    assert.ok(keep.some((k) => /\/events$/.test(k.u) && k.keepalive), "the queued events go out with keepalive");
    assert.ok(keep.some((k) => /session_heartbeat$/.test(k.u) && k.keepalive), "and the last heartbeat");
    assert.ok(d.named("vad_level_start").length === 1);
    await d.ctx.close();
  } finally { server.close(); }
});

test("the module is the light one: no Clerk, no profile, one key", () => {
  const src = fs.readFileSync(path.join(WEB, "js/analytics.js"), "utf8");
  assert.ok(!/clerk|import .*auth|auth\.|identify|ensureProfile|visitor_touch|Accept-Profile|"Content-Profile": "app"/i.test(src), "nothing about accounts or profiles");
  assert.match(src, /localStorage\.getItem\("up-vid"\)/);
  assert.match(src, /localStorage\.setItem\("up-vid", vid\)/);
  assert.deepEqual([...new Set([...src.matchAll(/localStorage\.(?:get|set)Item\("([^"]+)"/g)].map((m) => m[1]))].sort(), ["up-vid", "vad-analytics"], "the only keys it touches");
  assert.match(src, /const APP = "vienna-after-dark";/);
  assert.match(src, /const URL_ = "https:\/\/pvcnemlbbmuzynslfhcx\.supabase\.co";/);
  assert.ok(!/\bmigrat|create table|alter table/i.test(src));
  // the game uses it only through these events (the lesson's: a step, and done or skipped; the phone's Steam screen: steam.js)
  const game = fs.readFileSync(path.join(WEB, "js/game.js"), "utf8");
  assert.deepEqual([...game.matchAll(/track\.event\("([a-z_]+)"/g)].map((m) => m[1]), ["vad_lesson", "vad_lesson", "vad_level_start", "vad_level_end", "vad_boss_win", "vad_steam"]);
  assert.equal((game.match(/track\.start\(\)/g) || []).length, 1);
});
