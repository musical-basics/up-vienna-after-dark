// Levels 51 to 60 (docs/vienna-after-dark/levels100.json in the monorepo, the approved plan): each is the plan's place,
// hand and phrases; a fair player wins every one of them (but two known runs, since 2026-12-05) and finds them harder
// than 41 to 50; level 60 is the Fog Ferryman as a level's own boss, stronger than at his boss stop, and the stop is as
// it was; 51 opens after 50, saves keep the new levels, and Für Elise is untouched. In the browser each of them loads
// and plays its phrases without an error on a computer and on a phone, and the Ferryman comes in at the end of 60 and
// is beaten. Every level's name (1 to 120 now, tests/levels_61_75_test.mjs, levels_76_90_test.mjs,
// levels_91_105_test.mjs and levels_106_120_test.mjs have the rest) fits the play screen's title bar on a phone.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import * as core from "../web/js/core.js";
import { newRun, revive, afterLevel } from "../web/js/campaign.js";
import { better } from "../web/js/saves.js";
import { MAPS, mapOf, stopsOf } from "../web/js/street-maps.js";
import { loadVienna, playLevel, levelReport, kitFor } from "../tools/level_balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
const data = read("data/levels.json"), partials = read("attack/partials.json");
const CFG = loadVienna();
const PARTIALS = new Set(partials.partials.map((p) => p.id));
const levelOf = (n) => CFG.levels.find((l) => l.n === n) || CFG.stops.find((l) => l.n === n);
const rawOf = (n) => data.levels.find((l) => l.n === n);
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };
const NEW = [51, 52, 53, 54, 55, 56, 57, 58, 59, 60];

// the plan, as approved: place, hand, boss, and the phrases (partials) each level is made of
const PLAN = {
  51: ["fair", "r", null, ["arp-A", "arp-Em", "arp-Bb", "arp-Dm", "arp-Am"]],
  52: ["workshop", "l", null, ["alberti-Eb", "alberti-E", "scale-Db-lh", "scale-Db-lh-down", "scale-Gb-lh"]],
  53: ["gate", "r", null, ["tune-turkish-march", "triad-Eb-inv2", "scale-B", "scale-B-down", "scale-Db-both"]],
  54: ["alley", "r", null, ["aug-C", "dom7-C", "dim-B", "dom7-G-broken", "dom7-D"]],
  55: ["cemetery", "l", null, ["scale-Bm-harm-lh", "scale-Fm-harm-lh", "triad-Bm-lh", "scale-C-contrary", "parallel-thirds"]],
  56: ["kaffeehaus", "r", null, ["mordent-C", "turn-C", "scale-Bb-16", "arp-E", "tune-william-tell"]],
  57: ["vineyard", "r", null, ["scale-D-16", "scale-Bb-16", "scale-F-16", "tune-moonlight", "arp-Eb"]],
  58: ["fair", "l", null, ["arp-Eb-lh", "arp-E-lh", "scale-G-contrary", "broken-octaves", "scale-Gb-both"]],
  59: ["street", "r", null, ["scale-F-contrary", "scale-D-contrary", "scale-A-contrary", "scale-E-contrary", "scale-Bb-contrary"]],
  60: ["river", "r", "ferryman", ["tune-moonlight", "tune-prelude-c-both", "broken-Eb", "scale-Bm-harm", "scale-Fm-nat"]],
};
const bossOf = (L) => L.waves[L.waves.length - 1].foes.find((f) => CFG.enemies[f.kind].boss)?.kind || null;
const foesOf = (L) => L.waves.reduce((s, w) => s + w.foes.length, 0);

/* ------------------------------------------------------------------------------------------ as made -- */
test("levels 51 to 60 are the plan's: place, hand, boss, phrases; each sound as music in its hand, with its place's music", () => {
  assert.ok(CFG.levels.length >= 60);
  assert.deepEqual(CFG.levels.map((l) => l.n).slice(0, 60), Array.from({ length: 60 }, (_, i) => i + 1));
  const names = new Set(CFG.levels.filter((l) => l.n < 51).map((l) => l.name));
  const tracks = new Set(CFG.levels.filter((l) => l.n < 51).map((l) => l.music));
  for (const n of NEW) {
    const L = levelOf(n), raw = rawOf(n), [place, hand, boss, uses] = PLAN[n];
    assert.equal(L.setting, place, `${n}: its place`);
    assert.equal(L.hand, hand, `${n}: its hand`);
    assert.equal(bossOf(L), boss, `${n}: its boss`);
    assert.ok(!names.has(L.name), `${n}: a name of its own (${L.name})`); names.add(L.name);
    assert.ok(L.weather && /^(rain|fog|snow|dark|fireworks)$/.test(L.weather), `${n}: weather (${L.weather})`);
    assert.ok(tracks.has(L.music) && fs.existsSync(path.join(WEB, L.music)), `${n}: its place's own music, already there (${L.music})`);
    for (const s of [L.name, raw.idea || "", ...(raw.names || [])]) assert.ok(!s.includes("\u2014"), `${n}: no em dashes`);
    // every phrase is cut from one of the plan's, and every one of the plan's is played
    const from = new Set(Object.values(raw.phrases).map((p) => (typeof p === "string" ? p : p.from)));
    assert.deepEqual([...from].sort(), [...uses].sort(), `${n}: the plan's phrases`);
    for (const id of uses) assert.ok(PARTIALS.has(id), `${n}: ${id} is a phrase there is`);
    // in the hand that plays it, and the hand it changes to
    const H = CFG.hands, inHand = (h, m) => (h === "r" ? m >= H.r.low : m <= H.l.high);
    for (const [id, P] of Object.entries(L.set)) for (const m of P.notes) assert.ok(inHand(hand, m), `${n}: ${id} note ${m} is out of the ${hand} hand`);
    if (L.handSwitchAt) for (const [id, P] of Object.entries(L.switchSet)) for (const m of P.notes) assert.ok(inHand(L.switchHand, m), `${n}: ${id} (after the switch) note ${m}`);
    // every creature carries phrases of its level, and the waves are bigger than 41 to 50's
    for (const w of L.waves) for (const f of w.foes) {
      assert.ok(CFG.enemies[f.kind], `${n}: ${f.kind}`);
      for (const id of f.notes || []) assert.ok(L.set[id], `${n}: ${f.kind} carries ${id}, a phrase of the level`);
    }
  }
  const avg = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b && !l.boss); return ls.reduce((s, l) => s + foesOf(l), 0) / ls.length; };
  assert.ok(avg(51, 59) > avg(41, 49), `more creatures a level (${avg(51, 59).toFixed(1)} against ${avg(41, 49).toFixed(1)})`);
  const pace = (a, b) => { const ls = CFG.levels.filter((l) => l.n >= a && l.n <= b); return ls.reduce((s, l) => s + (rawOf(l.n).pace || 1), 0) / ls.length; };
  assert.ok(pace(51, 60) > pace(41, 50), `and they come faster (${pace(51, 60).toFixed(2)} against ${pace(41, 50).toFixed(2)})`);
  // the hand changes half way through on 53, 55 and 59, as on 33, 37, 41, 45 and 49
  assert.deepEqual(CFG.levels.filter((l) => l.handSwitchAt > 0 && l.n <= 60).map((l) => l.n), [33, 37, 41, 45, 49, 53, 55, 59]);
  // a soldier recruited every fifth level, as the game does it (the plan's every third is Lionel's to choose)
  assert.deepEqual(CFG.levels.filter((l) => l.recruit && l.n > 50 && l.n <= 60).map((l) => l.n), [55, 60]);
  assert.ok(CFG.gold.par.length >= 60);
});

/* ------------------------------------------------------------------------------------ the Ferryman -- */
// a boss wave alone, until he is in
function bossIn(n) {
  const L = levelOf(n), cfg = { ...CFG, levels: [{ ...L, waves: [L.waves[L.waves.length - 1]] }], stops: [] }, K = kitFor(CFG, L.stop ? L.strength : n);
  const g = core.createGame({ cfg, level: n, seed: 3, cards: K.cards, xp: K.xp });
  for (let i = 0; i < 400 && !g.enemies.some((e) => e.kind === "ferryman"); i++) core.step(g, 0.05);
  return { g, e: g.enemies.find((e) => e.kind === "ferryman") };
}
test("level 60's boss is the Fog Ferryman, stronger than at his stop; the stop (902) is as it was", () => {
  const L = levelOf(60), last = L.waves[L.waves.length - 1];
  assert.ok(L.boss, "a boss level");
  assert.equal(last.foes.length, 1);
  assert.equal(last.foes[0].kind, "ferryman");
  assert.equal(last.name, "The Fog Ferryman");
  for (const id of last.foes[0].notes) assert.ok(L.set[id], `he carries ${id}, the level's own`);
  // at his stop: the stop's numbers, the stop's phases
  assert.equal(CFG.enemies.ferryman.hp, 400); assert.equal(CFG.enemies.ferryman.exp, 300);
  const stop = bossIn(902), lvl = bossIn(60);
  assert.equal(stop.e.maxHp, 400, "at the stop he is as he was");
  assert.ok(lvl.e.maxHp >= 4 * stop.e.maxHp, `on level 60 he lasts far longer (${lvl.e.maxHp} against ${stop.e.maxHp})`);
  assert.ok(lvl.e.hit > stop.e.hit, `and hits harder (${lvl.e.hit} against ${stop.e.hit})`);
  const P60 = CFG.boss.ferryman.levels[60].phases, P902 = CFG.boss.ferryman.phases;
  assert.equal(P60.length, P902.length);
  for (let i = 0; i < P60.length; i++) {
    assert.ok(P60[i].lamp.windup < P902[i].lamp.windup && P60[i].lamp.speed > P902[i].lamp.speed, `phase ${i + 1}: his lamp comes sooner and faster`);
    assert.ok(P60[i].wisps.n >= P902[i].wisps.n && P60[i].lamp.lines >= P902[i].lamp.lines, `phase ${i + 1}: as many wisps and lines`);
  }
  assert.ok(!CFG.boss.ferryman.levels[902], "no level numbers for the stop");
});

test("a fair player beats the Ferryman on 60: he warns before he strikes, he hurts a player who stands still, and he takes longer than at his stop", () => {
  const only = (w) => [w[w.length - 1]];
  const fair = playLevel(CFG, 60, { only, beat: 0.42 }), still = playLevel(CFG, 60, { only, beat: 999, dodge: false, most: 70 });
  assert.equal(fair.bossSeen, "ferryman");
  assert.ok(fair.won, `a fair player wins (${fair.lost ? "lost" : "still going"} after ${fair.t.toFixed(0)} s)`);
  assert.ok(fair.left >= 0.3, `with health to spare (${Math.round(fair.left * 100)}%)`);
  assert.ok(fair.pulls >= 3 && fair.bossHits > 0, `he winds up (${fair.pulls}) and played phrases hurt him (${fair.bossHits})`);
  assert.ok(still.hurt >= 3, `standing still and silent, he is hurt (${still.hurt} times)`);
  const atStop = playLevel(CFG, 902, { only, beat: 0.42 });
  assert.ok(atStop.won && fair.t > atStop.t * 1.2, `a longer fight than at the stop (${fair.t.toFixed(0)} s against ${atStop.t.toFixed(0)} s)`);
});

/* -------------------------------------------------------------------------------------- the balance -- */
// the fair player of tools/level_balance.mjs, through every wave and the boss
test("balance: a fair player wins each of 51 to 60 but two known runs, and they are harder than 41 to 50", () => {
  const seeds = 4, of = (a, b, beat) => { const out = []; for (let n = a; n <= b; n++) out.push(levelReport(CFG, n, { seeds, beat })); return out; };
  const sum = (rs) => ({ wins: rs.reduce((s, r) => s + r.wins, 0), left: rs.reduce((s, r) => s + r.left, 0) / rs.length, hurt: rs.reduce((s, r) => s + r.hurt, 0) / rs.length });
  // a key every 0.42 s (as in tests/new_bosses_test.mjs): every level won, on every seed, with health to spare. Since
  // enemies hit 20% harder and a bolt costs 1.2 mana (Lionel, 2026-12-05) he runs dry on the longest levels and loses
  // known runs: 55 (The cemetery in snow) twice of 4, 58 (Snow on the fair) once (37 of 40; he won all 40 before).
  // No other level may lose a run, none of them more than that, and the rest keep 40% of his health
  const KNOWN = { 55: 2, 58: 1 };
  const fair = of(51, 60, 0.42);
  for (const R of fair) {
    assert.ok(R.wins >= seeds - (KNOWN[R.n] || 0), `level ${R.n} (${R.name}): won ${R.wins} of ${seeds}`);
    if (!KNOWN[R.n]) assert.ok(R.left >= 0.4, `level ${R.n}: health left ${Math.round(R.left * 100)}%`);
  }
  // 68% of his health left on these ten (89% before), and no less than 60% of it
  assert.ok(sum(fair).left >= 0.6, `51 to 60 at 0.42 s a key: ${Math.round(sum(fair).left * 100)}% left on average`);
  // a slower player, a key every 0.6 s: still wins most, but with less health left and hurt more than on 41 to 50.
  // Since every character has 30% less health (Lionel, 2026-12-04) he loses some, and since the harder hits and the
  // dearer bolts (2026-12-05) more: on these four seeds 31 of 40 (37 before; three times on 55 and 58, twice on 54,
  // once on 56). Since every boss stays inside the arena he can see (2026-12-09, approved as is on #2397) the Fog
  // Ferryman at 60 stays in reach and takes one run of the four from him: 30 of 40. He still wins every level at least once
  const slow = of(51, 60, 0.6), a = sum(of(41, 50, 0.6)), b = sum(slow);
  for (const R of slow) assert.ok(R.wins >= 1, `level ${R.n} (${R.name}) at 0.6 s a key: won ${R.wins} of ${seeds}`);
  assert.ok(b.wins >= 30, `51 to 60 stay winnable (${b.wins} of ${10 * seeds})`);
  assert.ok(b.left < a.left, `less health left on 51 to 60 (${Math.round(b.left * 100)}% against ${Math.round(a.left * 100)}%)`);
  assert.ok(b.hurt > a.hurt, `hurt more often (${b.hurt.toFixed(1)} against ${a.hurt.toFixed(1)})`);
  assert.ok(b.left > 0.2, `but not by a cliff (${Math.round(b.left * 100)}%)`);
});

/* ------------------------------------------------------------------------------------- progression -- */
const won = (cfg, run, n) => afterLevel(cfg, run, n, { won: true, xp: { ...run.xp }, allies: [], staff: 0, gold: { total: 10 }, accuracy: 0.9, time: 100 });
test("51 opens after 50, a run kept from before 51 was made finds it open, 60 opens 61, and saves keep them", () => {
  const r = newRun(7);
  r.won = Array.from({ length: 49 }, (_, i) => i + 1); r.reached = 50;
  won(CFG, r, 50);
  assert.equal(r.reached, 51, "winning 50 opens 51");
  for (let n = 51; n <= 59; n++) { won(CFG, r, n); assert.equal(r.reached, n + 1, `winning ${n} opens ${n + 1}`); }
  won(CFG, r, 60);
  assert.equal(r.reached, 61, "winning 60 opens 61 (levels 61 to 75)");
  assert.equal(r.won.length, 60);
  // a run stored when 50 was the last level: 50 won, 50 reached. It comes back with 51 open
  const old = { ...newRun(9), won: Array.from({ length: 50 }, (_, i) => i + 1), reached: 50 };
  assert.equal(revive(JSON.parse(JSON.stringify(old)), CFG).reached, 51);
  // and one part way along stays where it was
  const mid = { ...newRun(9), won: [1, 2, 3], reached: 4 };
  assert.equal(revive(JSON.parse(JSON.stringify(mid)), CFG).reached, 4);
  // stored and read back, here or on the account: 55 won is further than 50 won
  const back = revive(JSON.parse(JSON.stringify(r)), CFG);
  assert.equal(back.reached, 61); assert.deepEqual(back.won, r.won);
  const at50 = { ...old, began: 1, at: 5 }, at55 = { ...old, began: 1, at: 2, won: Array.from({ length: 55 }, (_, i) => i + 1), reached: 56 };
  assert.equal(better(at50, at55), at55);
  // the street map: 51 to 60 are on map 4 with places of their own, nothing still to come
  for (const n of NEW) assert.equal(mapOf(n), 3);
  const stops = stopsOf(3, CFG.levels);
  assert.deepEqual(stops.filter((s) => !s.L).map((s) => s.n), [], "no level still to come on map 4");
  for (const n of NEW) assert.ok(stops.some((s) => s.n === n || s.again.some((l) => l.n === n)), `map 4 shows ${n}`);
  for (const L of CFG.levels.filter((l) => l.n > 50 && l.n <= 60)) assert.ok(MAPS[3].at[L.setting], `map 4 draws ${L.setting}`);
});

test("Für Elise keeps to itself: its twenty levels, its own run", () => {
  const elise = read("data/elise-levels.json"), ls = elise.levels || elise;
  assert.equal(ls.length, 20);
  const cfg = { ...CFG, levels: ls.map((l) => ({ ...l, n: l.n })) };
  const r = { ...newRun(3), won: Array.from({ length: 19 }, (_, i) => i + 1), reached: 20 };
  assert.equal(revive(JSON.parse(JSON.stringify(r)), cfg, "elise").reached, 20);
  r.won.push(20);
  assert.equal(revive(JSON.parse(JSON.stringify(r)), cfg, "elise").reached, 20, "nothing past the Cuckoo Clock");
});

/* ------------------------------------------------------------------------------------- in the browser -- */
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
    try { const res = await fetch(url); if (res.ok) return { child, url }; } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}
// a player who has won 1 to 59, brought there as the bot is: a card for each level and the experience
async function boot(browser, url, size) {
  const phone = size.width < 600;
  const ctx = await browser.newContext({ viewport: size, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem("vad-analytics", "off"); } catch { /* no storage */ } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(url);
  await page.evaluate((o) => { localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)); localStorage.removeItem("vienna-after-dark-run"); }, OPTS);
  await page.goto(url);
  await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
  const K = kitFor(CFG, 60);
  await page.evaluate((K) => { const r = __vad.run; r.reached = 60; r.won = Array.from({ length: 59 }, (_, i) => i + 1); r.todo = []; r.mapPage = 3; r.cards = K.cards; r.xp = K.xp; __vad.run = r; }, K);
  return { ctx, page, errors };
}
// a player in the page: the next note the game wants (a whole chord at once), on through the hand change; he walks on
// when nothing is in reach, and his health is kept up (this is about the page, not the balance)
const drive = () => {
  const V = window.__vad, S = (window.__drive = { phase: null, killed: 0, total: 0, hands: [], kinds: [], played: 0, phrases: new Set() });
  S.timer = setInterval(() => {
    const G = V.G, g = G.game;
    if (!g) return;
    S.phase = g.phase; S.killed = g.stats.killed; S.total = g.stats.total;
    if (S.hands.at(-1) !== g.hand) S.hands.push(g.hand);
    if (g.phase === "won" || g.phase === "lost") return;
    g.wizard.hp = g.wizard.maxHp;
    for (const e of g.enemies) if (e.hp > 0 && !S.kinds.includes(e.kind)) S.kinds.push(e.kind);
    if (G.handSwitchOpen) { if (performance.now() - G.handSwitchOpen > 450) { V.press(60, 0.7, "midi"); V.lift(60); } return; }
    const near = g.enemies.some((e) => e.hp > 0 && e.phrase && V.core.onScreen(g, e) && V.core.inRange(g, e)), boss = g.enemies.find((e) => e.K.boss && e.hp > 0);
    const far = boss && Math.abs(boss.x - g.wizard.x) > V.core.rangeOf(g) * 0.82, way = boss && boss.x < g.wizard.x ? "left" : "right";
    V.core.move(g, way === "left" ? "right" : "left", false, "test");
    V.core.move(g, way, g.phase === "between" || (g.phase === "fight" && (boss ? far : !near)), "test");
    if (g.attack) { S.phrases.add(g.attack.phrase); const P = g.phrases[g.attack.phrase]; for (const k of V.core.wants(P, g.attack)) { V.press(P.notes[k], 0.7, "midi"); V.lift(P.notes[k]); S.played++; } return; }
    const n = V.want;
    if (n != null) { V.press(n, 0.7, "midi"); V.lift(n); S.played++; }
  }, 70);
};
const done = (page) => page.evaluate(() => { clearInterval(window.__drive.timer); const S = window.__drive; return { ...S, phrases: [...S.phrases] }; });

test("E2E: each of 51 to 60 loads and plays its phrases with no errors at 1440x900 and 390x844", { timeout: 900000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size);
      for (const n of NEW) {
        await page.evaluate((n) => { __vad.G.speed = 3; __vad.play(n, { chest: false }); }, n);
        await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, n, { timeout: 15000 });
        const L = await page.evaluate((n) => { const L = __vad.CONFIG.levels.find((l) => l.n === n); return { hand: L.hand, place: __vad.G.place, set: Object.keys(L.set), sw: L.handSwitchAt || 0 }; }, n);
        assert.equal(L.place, PLAN[n][0], `${tag} level ${n}: in its place`);
        // its name whole in the title bar, never cut short with an ellipsis
        const title = await page.evaluate(() => { const el = document.querySelector("#hud .lvl"); return { w: el.scrollWidth, room: el.clientWidth, text: document.getElementById("hud-level").textContent }; });
        assert.ok(title.w <= title.room + 1, `${tag} level ${n}: the name fits the title bar (${title.text}: ${title.w} of ${title.room})`);
        await page.evaluate(drive);
        // a while of play: creatures fall to played phrases, two of its own at least (on a hand-changing level, on the
        // computer, on past the change)
        const past = L.sw && size.width > 600;
        await page.waitForFunction(([past]) => { const S = window.__drive; return /won|lost/.test(S.phase || "") || (S.killed >= 4 && [...S.phrases].filter((id) => !/^(ghost|bell):/.test(id)).length >= 2 && (!past || S.hands.length >= 2)); }, [past], { timeout: 180000 });
        const S = await done(page);
        assert.notEqual(S.phase, "lost", `${tag} level ${n}`);
        assert.ok(S.killed >= 4, `${tag} level ${n}: creatures fall to played phrases (${S.killed})`);
        const own = S.phrases.filter((id) => !/^(ghost|bell):/.test(id));
        assert.ok(own.length >= 2 && own.every((id) => L.set.includes(id) || L.sw), `${tag} level ${n}: its own phrases (${own.join(", ")})`);
        assert.equal(S.hands[0], L.hand, `${tag} level ${n}: begins in its hand`);
        if (past) assert.deepEqual(S.hands, [L.hand, L.hand === "r" ? "l" : "r"], `${tag} level ${n}: changes hands half way`);
        assert.deepEqual(errors, [], `${tag} level ${n}: no errors`);
        await page.evaluate(() => { __vad.G.speed = 1; __vad.toTitle(); });
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: every level's name, 1 to 120, fits the play screen's title bar on a phone (390x844 and 375x667), hand label and all", { timeout: 900000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size), cut = [];
      for (const L of CFG.levels) {
        await page.evaluate((n) => __vad.play(n, { chest: false }), L.n);
        await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, L.n, { timeout: 15000 });
        const t = await page.evaluate(() => { const el = document.querySelector("#hud .lvl"); return { w: el.scrollWidth, room: el.clientWidth, text: document.getElementById("hud-level").textContent }; });
        if (t.w > t.room) cut.push(`${L.n} ${L.name} (${t.w} of ${t.room})`);
        await page.evaluate(() => __vad.toTitle());
      }
      assert.deepEqual(cut, [], `${tag}: names cut short with an ellipsis`);
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: the Fog Ferryman comes in at the end of level 60 and is beaten, and 60 is marked won", { timeout: 600000 }, async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size);
      // straight to the last wave (this page plays nothing else)
      await page.evaluate(() => { const L = __vad.CONFIG.levels.find((l) => l.n === 60); L.waves = [L.waves[L.waves.length - 1]]; __vad.G.speed = 3; __vad.play(60, { chest: false }); });
      await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 60, null, { timeout: 15000 });
      await page.evaluate(drive);
      await page.waitForFunction(() => { const b = __vad.G.game?.enemies.find((e) => e.kind === "ferryman"); return b && b.boss?.state === "fight"; }, null, { timeout: 30000 });
      const him = await page.evaluate(() => { const b = __vad.G.game.enemies.find((e) => e.kind === "ferryman"); return { hp: b.maxHp, name: b.K.name }; });
      assert.ok(him.hp > 400, `${tag}: the level's Ferryman, not the stop's (${him.hp})`);
      await page.waitForFunction(() => /won|lost/.test(window.__drive.phase || ""), null, { timeout: 400000 });
      const S = await done(page);
      assert.equal(S.phase, "won", `${tag}: beaten`);
      assert.ok(S.kinds.includes("ferryman"), `${tag}: he was there`);
      await page.waitForFunction(() => __vad.run.won.includes(60), null, { timeout: 15000 });
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await page.evaluate(() => { __vad.G.speed = 1; });
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
