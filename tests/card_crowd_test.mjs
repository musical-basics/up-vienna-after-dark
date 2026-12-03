// The music over a crowd (briefs #3782 and #3788): every creature that can be fought has its card,
// no card covers another, none shakes or jumps, and a card goes with its creature as it walks and as
// the camera pans. Level 41 changes hands half way (its right hand's music was never engraved before
// #3782); level 40 does not. And the cards are layered like the street (#2347): of two cards one over
// the other, the nearer creature's is the lower, in Vienna and in Für Elise's forest, on a desk and on
// a phone. Level 45 crowds the street so full that two cards the wrong way round (a creature came
// forward) often have no room to slide apart: then one of the two (or both) fades and comes back where
// it is the right way round, so its creature is without its card for a moment, never more than half a
// second. And in a crowd the cards sit near their creatures, so the dotted lines to them stay short.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");

const freePort = () => new Promise((resolve, reject) => {
  const s = net.createServer();
  s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); });
  s.on("error", reject);
});
async function startServer() {
  const port = await freePort();
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(url)).ok) return { child, url }; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("static server did not start");
}

let server, browser;
const runs = {};

// Plays a level at 1440x900 (or on a phone, 390x844): he walks in for 3 s and then stands while the
// street crowds round him (kept alive), and every frame the cards are written down. With `elise`, a
// Für Elise level, and the next two waves called in at once so that the forest crowds too (with
// creatures up at the back).
async function crowd(level, secs, elise = false, phone = false) {
  const context = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.addInitScript(() => localStorage.setItem("vad-analytics", "off"));
  if (elise) {
    await page.goto(`${server.url}index.html?campaign=elise`);
    await page.waitForFunction(() => window.__vad && document.getElementById("loading").classList.contains("gone"), null, { timeout: 60000 });
    await page.evaluate((n) => { __vad.opt.taught = { r: true, l: true }; __vad.play(n, { chest: false }); }, level);
  } else await page.goto(`${server.url}?level=${level}&seed=7&chest=0`);
  await page.waitForFunction(() => window.__vad?.ready && __vad.G.screen === "play" && __vad.G.game, null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    const { G, core } = __vad;
    G.game.phase = "fight";
    window.__keep = setInterval(() => { const g = G.game; if (!g) return; g.wizard.hp = g.wizard.maxHp; if (g.phase === "lost") g.phase = "fight"; }, 50);
    window.__rec = [];
    const seen = new Map();
    const step = G.cards.step;
    G.cards.step = (...a) => {
      step(...a);
      const g = a[0], f = a[2];
      if (g !== G.game) return;
      const fight = g.enemies.filter((e) => core.alive(e) && e.phrase && core.onScreen(g, e) && !core.spoken(g, e));
      for (const e of fight) seen.set(e.id, (seen.get(e.id) || 0) + a[5]);
      for (const id of [...seen.keys()]) if (!fight.some((e) => e.id === id)) seen.delete(id);
      const list = G.cards.list;
      __rec.push({
        t: g.t, dt: a[5], w: f.view.w,
        fight: fight.map((e) => ({ id: e.id, on: seen.get(e.id) })),
        cards: list.map((c, i) => ({ id: c.id, i, x: c.x, y: c.y, w: c.w, h: c.h, done: c.done, born: c.born, gone: !!c.gone, spoken: !!c.spoken, role: c.role || null, lit: c.lit || 0, aside: !!c.aside, depth: c.depth, homeX: c.home ? c.home.x : c.hx, hx: c.hx, hy: c.hy })),
      });
    };
  });
  await page.keyboard.down("ArrowRight"); await page.waitForTimeout(3000); await page.keyboard.up("ArrowRight");
  if (elise) await page.evaluate(() => { const { G, core } = __vad, g = G.game; for (const i of [1, 2]) g.L.waves[i]?.foes.forEach((f, k) => core.spawnOne(g, f, k + 3 * i, 150 + 120 * i)); });
  await page.waitForTimeout(secs * 1000);
  const rec = await page.evaluate(() => { clearInterval(__keep); return __rec; });
  await context.close();
  return { rec, errors };
}

const shown = (c) => !c.gone && !c.spoken && c.done < 0.5 && c.born > 0.12;
const meet = (a, b) => a.x - a.w / 2 < b.x + b.w / 2 - 0.5 && a.x + a.w / 2 > b.x - b.w / 2 + 0.5 && a.y - a.h < b.y - 0.5 && a.y > b.y - b.h + 0.5;

before(async () => {
  server = await startServer();
  browser = await chromium.launch({ channel: "chrome", headless: true });
  runs[41] = await crowd(41, 20);
  runs[40] = await crowd(40, 10);
  runs.elise = await crowd(1, 20, true);
  runs[45] = await crowd(45, 20);
  for (const [key, level, elise] of [["41 phone", 41, false], ["45 phone", 45, false], ["elise phone", 1, true]]) runs[key] = await crowd(level, 20, elise, true);
});
after(async () => { await browser?.close(); server?.child.kill(); });

test("crowd: every fightable creature on the screen has its card, in level 41 (hands change) and level 40", () => {
  for (const level of [41, 40]) {
    const { rec, errors } = runs[level];
    let most = 0;
    const missing = [], away = new Map();
    for (const fr of rec) {
      const have = new Set(fr.cards.filter((c) => shown(c) && c.x + c.w / 2 > 0 && c.x - c.w / 2 < fr.w).map((c) => c.id));
      most = Math.max(most, fr.fight.length);
      for (const e of fr.fight) {
        if (have.has(e.id)) { away.delete(e.id); continue; }
        // (a creature that has only just come on is given a moment for its card to come; and one whose
        // card goes aside, to be the right way round with another, a moment for it to come back)
        const a = away.get(e.id) || { t: fr.t, aside: false };
        if (fr.cards.some((c) => c.id === e.id && c.aside)) a.aside = true;
        away.set(e.id, a);
        if (e.on > 0.5 && !(a.aside && fr.t - a.t <= 0.5)) missing.push({ t: +fr.t.toFixed(2), id: e.id });
      }
      for (const id of [...away.keys()]) if (!fr.fight.some((e) => e.id === id)) away.delete(id);
    }
    assert.ok(most >= 6, `level ${level}: expected a crowd (6 or more creatures on the screen at once), got ${most}`);
    assert.equal(missing.length, 0, `level ${level}: ${missing.length} times a creature on the screen had no card, first ${JSON.stringify(missing.slice(0, 5))}`);
    assert.deepEqual(errors, [], `level ${level}: browser errors`);
  }
});

test("overlap: in a crowd no card ever covers another, and a nearer creature's card is painted in front", () => {
  for (const level of [41, 40]) {
    let frames = 0, order = 0;
    const first = [];
    for (const fr of runs[level].rec) {
      const cs = fr.cards.filter(shown);
      let met = false;
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
        if (meet(cs[i], cs[j])) { met = true; if (first.length < 3) first.push({ t: +fr.t.toFixed(2), a: cs[i].id, b: cs[j].id }); }
        // painted in list order: the farther one first, unless one of them is being played (on top)
        if (cs[i].lit <= 0.05 && cs[j].lit <= 0.05 && cs[i].depth > cs[j].depth + 1e-6) order++;
      }
      if (met) frames++;
    }
    assert.equal(frames, 0, `level ${level}: cards covered one another in ${frames} frames, first ${JSON.stringify(first)}`);
    assert.equal(order, 0, `level ${level}: a farther creature's card was painted over a nearer one's ${order} times`);
  }
});

test("jitter: over a crowded 20 s no card swings to and fro or jumps", () => {
  const { rec } = runs[41];
  const swings = new Map(), runOf = new Map(), prev = new Map();
  let fastest = 0, frames = 0;
  for (const fr of rec) {
    frames++;
    const cs = fr.cards.filter(shown);
    const now = new Map();
    for (const c of cs) {
      const ox = c.x - c.homeX, oy = c.y;             // where it is, from its own creature
      now.set(c.id, [ox, oy]);
      const p = prev.get(c.id);
      if (!p || !(fr.dt > 0)) continue;
      fastest = Math.max(fastest, Math.hypot(ox - p[0], oy - p[1]) / fr.dt);
      // a swing back counts once it has gone 3 px the other way
      const r = runOf.get(c.id) || { dir: 0, hi: ox, lo: ox };
      if (r.dir >= 0) { r.hi = Math.max(r.hi, ox); if (ox < r.hi - 3) { if (r.dir > 0) swings.set(c.id, (swings.get(c.id) || 0) + 1); r.dir = -1; r.lo = ox; } }
      if (r.dir <= 0) { r.lo = Math.min(r.lo, ox); if (ox > r.lo + 3) { if (r.dir < 0) swings.set(c.id, (swings.get(c.id) || 0) + 1); r.dir = 1; r.hi = ox; } }
      runOf.set(c.id, r);
    }
    for (const id of [...runOf.keys()]) if (!now.has(id)) runOf.delete(id);
    prev.clear(); for (const [k, v] of now) prev.set(k, v);
  }
  const most = Math.max(0, ...swings.values());
  assert.ok(frames > 600, `expected a 20 s run, got ${frames} frames`);
  assert.ok(fastest < 1200, `a card moved ${Math.round(fastest)} px a second from its creature in one frame: a jump`);
  assert.ok(most <= 30, `a card swung to and fro ${most} times in 20 s (at most 30: a re-sort now and then, not a shake)`);
});

test("lag: a card stays over its creature as it walks and as the camera pans, alone or in a crowd", async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(server.url);
  await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
  const out = await page.evaluate(async () => {
    const { engrave } = await import("./js/notation.js");
    const { createCards } = await import("./js/cards.js");
    const { CONFIG } = await import("./js/config.js");
    __vad.useCampaign("elise");             // Für Elise level 2: the left hand's beamed figures
    const set = CONFIG.levels[1].set, ids = Object.keys(set);
    const engraved = new Map();
    for (const id of ids) engraved.set(set[id].sheet, await engrave(set[id]));
    const dt = 1 / 60, kinds = ["mouse", "hedgehog", "frog", "scarecrow", "bat", "mouse"];
    // creatures (x on the street, depth) move along by `move`; the camera along by `pan`. Returns how far
    // each card's place from its creature on the screen changes once it is under way (after `settle` s).
    function run(list, move, pan, secs, settle) {
      const cards = createCards(CONFIG);
      let cam = 0;
      const g = { wizard: { x: 200, z: 0.5 }, cam: 0, view: 1440, cfg: CONFIG, P: { damage: 5, range: 0.45 }, phrases: set, allies: [], spells: [], bolts: [], queue: [], attack: null };
      g.enemies = list.map(([x, z], i) => ({ id: i + 1, kind: kinds[i % kinds.length], hp: 10, maxHp: 10, x, z, y: 0, phrase: ids[i % ids.length], golden: false, K: CONFIG.enemies[kinds[i % kinds.length]] }));
      const actors = new Map(g.enemies.map((e) => [e.id, { id: e.id, kind: e.kind, x: e.x, z: e.z, y: 0, tall: 82, dead: -1, seen: true, K: { wide: 68 } }]));
      const f = { view: { w: 1440, card: 1, base: 720 }, cardTop: 72, block: [], project: (x, z, y) => ({ x: x - cam, y: 500 + (z - 0.5) * 160 - y }) };
      const at = new Map();
      let worst = 0;
      for (let fr = 0; fr < secs * 60; fr++) {
        const t = fr * dt, going = t >= settle;
        for (const e of g.enemies) { if (going) e.x += move * dt; actors.get(e.id).x = e.x; }
        if (going) cam += pan * dt;
        g.cam = cam;
        cards.step(g, { wiz: { tall: 112 }, actors }, f, engraved, true, dt);
        for (const e of g.enemies) {
          const c = cards.get(e.id), off = [c.x - (e.x - cam), c.y];
          if (t < settle) { at.set(e.id, off); continue; }
          const a = at.get(e.id);
          worst = Math.max(worst, Math.abs(off[0] - a[0]), Math.abs(off[1] - a[1]));
        }
      }
      return +worst.toFixed(1);
    }
    const crowd = [[620, 0.2], [700, 0.8], [760, 0.5], [840, 0.35], [900, 0.65], [980, 0.1]];
    return {
      walk: run([[1150, 0.5]], -60, 0, 6, 2),            // one creature walking in at 60 a second
      pan: run([[1000, 0.5]], 0, 235, 4, 2),              // he walks and the camera follows at 235 a second
      crowdWalk: run(crowd, -45, 0, 5, 3),                // a crowd walking in together
      crowdPan: run(crowd, 0, 235, 2.0, 1.5),             // the camera passing over a crowd, for as long as its cards stay clear of the screen's edge
    };
  });
  await context.close();
  assert.ok(out.walk <= 6, `the card of a walking creature lags it by ${out.walk} px (at most 6)`);
  assert.ok(out.pan <= 2, `a card lags its creature in a camera pan by ${out.pan} px (at most 2)`);
  assert.ok(out.crowdWalk <= 6, `in a crowd walking together a card strays ${out.crowdWalk} px from its creature (at most 6)`);
  assert.ok(out.crowdPan <= 2, `in a camera pan over a crowd a card strays ${out.crowdPan} px from its creature (at most 2)`);
});

test("depth: of two cards one over the other the nearer creature's is the lower, in Vienna 41 and 45 and Für Elise 1, on a desk and on a phone", () => {
  for (const key of [41, 45, "elise", "41 phone", "45 phone", "elise phone"]) {
    const { rec, errors } = runs[key];
    const unclear = new Map();               // near>far: the last time the street did not clearly have them so
    const came = new Map();                  // when each card was first shown
    let stacked = 0, deepest = 0;
    const bad = [];
    for (const fr of rec) {
      const all = fr.cards.filter((c) => !c.gone);
      for (const a of all) for (const b of all) if (a !== b && !(a.depth - b.depth > 0.05)) unclear.set(a.id + ">" + b.id, fr.t);
      const cs = fr.cards.filter(shown);
      for (const c of cs) if (!came.has(c.id)) came.set(c.id, fr.t);
      for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
        const a = cs[i], b = cs[j];
        if (Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2) <= 0 || Math.abs(a.depth - b.depth) <= 0.05) continue;
        const near = a.depth > b.depth ? a : b, far = near === a ? b : a;
        stacked++; deepest = Math.max(deepest, near.depth - far.depth);
        // the wrong way round only while they re-sort: when one of the two has come forward past the other
        // in the last 3 s, or one card has just come (where there was room, in a full street) and is on
        // its way to its place
        const resort = fr.t - (unclear.get(near.id + ">" + far.id) ?? -Infinity) <= 3, fresh = fr.t - Math.max(came.get(near.id), came.get(far.id)) <= 3;
        if (near.y <= far.y && !resort && !fresh) bad.push({ t: +fr.t.toFixed(2), near: near.id, far: far.id, depths: [+near.depth.toFixed(2), +far.depth.toFixed(2)] });
      }
    }
    assert.ok(stacked >= 100, `${key}: expected cards one over the other in the crowd (${stacked} pair-frames, depths at most ${deepest.toFixed(2)} apart)`);
    assert.equal(bad.length, 0, `${key}: a card from further back was under a nearer creature's ${bad.length} times, first ${JSON.stringify(bad.slice(0, 4))}`);
    assert.deepEqual(errors, [], `${key}: browser errors`);
  }
});

// how long a card's dotted line is: from the bottom of the card (as near over the head as the card's
// width allows) to the creature's head, as the stage draws it
const leader = (c) => { const x = c.x + Math.max(-c.w / 2 + 20, Math.min(c.w / 2 - 20, c.hx - c.x)); return Math.hypot(c.hx - x, c.hy - (c.y - 3)); };

test("near: in a crowd the cards sit near their creatures, in Vienna 41 and 45 on a desk", (t) => {
  // (once he has walked in: the longest tenth of the dotted lines, the two crowds averaged. With the
  // cards as they were before, a tenth were longer than 547 to 662 px in four runs (41 alone 570 to 715
  // in eleven); with a layout worked out for them all, 307 to 522 in twenty-two. A crowd that jams now
  // and then keeps some lines long for a while either way, so the limit is one the layout holds in
  // every run, and the cards as they were were over it in three runs of four. On a phone the narrow
  // street leaves the cards little choice, and Für Elise 1's longest lines are a card that came when
  // there was no room near its creature: alike before and after, so neither is held to it)
  const tenths = [];
  for (const key of [41, 45]) {
    const L = [];
    let at = 0;
    for (const fr of runs[key].rec) {
      at += fr.dt || 0;
      if (at < 3) continue;
      for (const c of fr.cards) if (shown(c) && !c.role) L.push(leader(c));
    }
    assert.ok(L.length > 1000, `${key}: expected a crowd of cards, got ${L.length} card-frames`);
    L.sort((a, b) => a - b);
    tenths.push(L[Math.floor(L.length * 0.9)]);
  }
  const tenth = (tenths[0] + tenths[1]) / 2, said = `a tenth of the dotted lines are longer than ${tenth.toFixed(0)} px, the two crowds averaged (41: ${tenths[0].toFixed(0)}, 45: ${tenths[1].toFixed(0)}`;
  t.diagnostic(said + ")");
  assert.ok(tenth <= 600, `${said}; at most 600)`);
});
