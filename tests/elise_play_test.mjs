// Für Elise, Claude's cut: its twenty levels play to the end by the rules, the Music Box at 10 and the Cuckoo Clock at
// 20 among them, and the forest map works. The rules run first on their own (fast); then a browser plays levels 1 to 10
// through the real page with a simulated player, and walks the forest map's first page by keys and by mouse. (The deep
// wood, 11 to 20, in the browser, the forest's second page and runs kept from before the twenty: tests/elise_20_test.mjs)
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import * as core from "../web/js/core.js";
import { wants } from "../web/js/phrases.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
const cfg = { ...CONFIG, levels: compileLevels(CONFIG, JSON.parse(fs.readFileSync(path.join(WEB, "data/elise-levels.json"), "utf8")), partials, settings) };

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

// a player who knows the music: plays the nearest creature's phrase, note by note. The bolts go to whichever creature
// carrying that phrase the game aims at (in a crowd, not always the nearest): that one is the creature the pass is for.
// A phrase left part way (its creature walked out of reach) is finished first
function playThrough(level, { wizard = 1, fire = "each", seed = 3 } = {}) {
  const g = core.createGame({ cfg, level, seed, fire, wizard });
  g.wizard.hp = g.wizard.maxHp = 1e6;
  // and his mana: this is about what a phrase does, not what it costs. He plays a note every 0.1 s, and since a bolt
  // costs 1.2 (2026-12-05) he ran dry on level 3, where a note costs the whole of it, and a phrase went unfinished
  g.wizard.mana = g.wizard.maxMana = 1e6;
  const log = { t: 0, switches: 0, onePass: [], even: [], levelups: [] };
  let hand = g.hand;
  const tick = (h) => { core.step(g, h); log.t += h; for (const o of g.out.splice(0)) if (o.type === "levelup") log.levelups.push({ hp: g.wizard.hp, max: g.wizard.maxHp, mana: g.wizard.mana, maxMana: g.wizard.maxMana }); };
  while (g.phase !== "won" && g.phase !== "lost" && log.t < 900) {
    const e = g.enemies.filter((e) => e.hp > 0 && e.phrase && core.inRange(g, e) && core.onScreen(g, e) && !core.spoken(g, e)).sort((a, b) => core.dist(g, a) - core.dist(g, b))[0];
    if (g.attack && !g.attack.heal && g.phase === "fight") {
      const A = g.attack, P = g.phrases[A.phrase];
      for (const k of wants(P, A)) core.keyDown(g, P.notes[k]);
      tick(0.1);
    } else if (e && g.phase === "fight") {
      const P = g.phrases[e.phrase], full = new Map(g.enemies.filter((o) => o.hp > 0 && o.phrase === e.phrase).map((o) => [o.id, o.hp === o.maxHp])), dmg = new Map();
      for (const n of P.notes) {
        const before = new Set(g.bolts);
        assert.equal(core.keyDown(g, n), "right");
        for (const b of g.bolts) if (!before.has(b)) { if (!dmg.has(b.target)) dmg.set(b.target, []); dmg.get(b.target).push(b.dmg); }
        tick(0.1);
      }
      for (let i = 0; i < 30; i++) tick(0.05);
      if (dmg.size === 1) {
        const [[id, d]] = dmg, o = g.enemies.find((x) => x.id === id);
        if (full.get(id)) { log.onePass.push(!o || o.hp <= 0); if (d.length === P.notes.length) log.even.push(d); }
      }
    } else tick(0.1);
    if (g.hand !== hand) { log.switches++; hand = g.hand; }
  }
  return { g, log };
}

for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19]) {
  test(`Für Elise level ${level}: a player who knows the music wins it, every creature falls in one pass, each note hits the same`, () => {
    for (const wizard of [1, 6]) {
      const { g, log } = playThrough(level, { wizard });
      assert.equal(g.phase, "won", `wizard ${wizard}: won`);
      assert.equal(g.stats.killed, g.stats.total, `wizard ${wizard}: every creature`);
      assert.ok(log.onePass.length >= (level <= 11 ? 10 : 6) && log.onePass.every(Boolean), `wizard ${wizard}: one pass of its phrase finishes a creature (${log.onePass.filter(Boolean).length}/${log.onePass.length})`);
      for (const d of log.even) assert.ok(d.slice(0, -1).every((x) => x === d[0]) && d.at(-1) >= d[0], `wizard ${wizard}: each note the same, the last one finishing (${d.join(" ")})`);
      assert.ok(log.switches <= 1, "at most one switch of hands");
      if ([3, 11, 18, 19].includes(level)) assert.equal(log.switches, 1, `level ${level}: the right hand, then the left`);
      for (const u of log.levelups) assert.ok(u.hp === u.max && u.mana === u.maxMana, "a level up fills health and mana");
    }
  });
}

// the Music Box (10) or the Cuckoo Clock (20): a player who knows the music and steps off a thrown note's line, and out
// of the ring where a cone will fall, one note every `per` seconds
function fightBox({ level = 10, wizard = 1, per = 0.3, dodge = true, seed = 3 } = {}) {
  const g = core.createGame({ cfg, level, seed, fire: "each", wizard });
  const log = { t: 0, hands: [g.hand], passages: 0, hits: 0, dry: 0, minHp: g.wizard.hp, cones: 0, coneHits: 0 };
  let held = null, heldT = 0;
  const tick = (h) => {
    core.step(g, h); log.t += h;
    if (held != null && (heldT -= h) <= 0) { core.keyUp(g, held); held = null; }
    for (const o of g.out.splice(0)) { if (o.type === "mb-passage") log.passages++; if (o.type === "mb-hit") log.hits++; if (o.type === "dry") log.dry++; if (o.type === "ck-cone") { log.cones++; if (o.hit) log.coneHits++; } }
    log.minHp = Math.min(log.minHp, g.wizard.hp);
    if (g.hand !== log.hands.at(-1)) log.hands.push(g.hand);
    const B = g.enemies.find((e) => e.K.boss && e.hp > 0)?.boss, w = g.wizard;
    if (!dodge || !B || held != null) return;
    const lines = [...B.lanes, ...B.tunes.filter((s) => (s.x - w.x) * s.dir < 0 && Math.abs(s.x - w.x) < 500).map((s) => s.z)];
    const rings = (B.warn || []).filter((Z) => Z.kind === "cone" && Math.abs(Z.x - w.x) < Z.near + 30);
    const bad = (z) => lines.filter((q) => Math.abs(q - z) < 0.2).length + rings.filter((Z) => Math.abs(Z.z - z) < Z.depth + 0.06).length * 2;
    if (!bad(w.z)) return;
    const free = [0.2, 0.5, 0.8].map((z) => ({ z, bad: bad(z) })).sort((a, b) => a.bad - b.bad || Math.abs(a.z - w.z) - Math.abs(b.z - w.z))[0];
    if (Math.abs(free.z - w.z) < 0.05) return;
    held = g.H.move[free.z < w.z ? "up" : "down"]; core.keyDown(g, held); heldT = 0.35;
  };
  while (g.phase !== "won" && g.phase !== "lost" && log.t < 900) {
    const e = g.enemies.find((e) => e.hp > 0 && e.phrase && core.inRange(g, e) && core.onScreen(g, e));
    if (e && g.phase === "fight" && held == null) {
      const P = g.phrases[e.phrase], A = g.attack && g.attack.phrase === e.phrase ? g.attack : null;
      assert.equal(core.keyDown(g, A ? P.notes[wants(P, A)[0]] : P.notes[0]), "right");
      tick(per);
    } else tick(0.1);
  }
  return { g, log };
}

test("Für Elise, the Music Box Clearing (10): a player who knows the music and steps aside wins, the box turns hands, a whole passage gives its mana back", () => {
  for (const wizard of [1, 6]) {
    const { g, log } = fightBox({ wizard });
    assert.equal(g.phase, "won", `wizard ${wizard}: won (${log.t.toFixed(0)}s)`);
    assert.ok(log.t < 200, `wizard ${wizard}: in a fair time (${log.t.toFixed(0)}s)`);
    assert.ok(log.passages >= 4, `wizard ${wizard}: four bars at a time, ${log.passages} passages`);
    assert.ok(log.hands.length >= 2 && log.hands[0] === "r" && log.hands[1] === "l", `wizard ${wizard}: right hand, then left (${log.hands.join("")})`);
    assert.equal(log.dry, 0, `wizard ${wizard}: never out of mana`);
    assert.equal(g.stats.wrong || 0, 0);
    assert.ok(log.hits <= 3, `wizard ${wizard}: stepping aside keeps the notes off (${log.hits} hits)`);
  }
  // and standing still, the notes find you
  const still = fightBox({ wizard: 1, dodge: false });
  assert.ok(still.log.hits >= 3, `standing still, the thrown notes hit (${still.log.hits})`);
});

test("Für Elise, the Cuckoo Clock Glade (20): a player who knows the music, steps off a bird's line and out of a cone's ring wins; it is a harder fight than the Music Box", () => {
  const box = fightBox({ level: 10, wizard: 1 }), boxStill = fightBox({ level: 10, wizard: 1, dodge: false });
  for (const wizard of [1, 6]) {
    const { g, log } = fightBox({ level: 20, wizard });
    assert.deepEqual(g.L.waves.flatMap((w) => w.foes.map((f) => f.kind)), ["cuckoo"], "the cuckoo clock is the boss of 20");
    assert.equal(g.phase, "won", `wizard ${wizard}: won (${log.t.toFixed(0)}s)`);
    assert.ok(log.t < 300, `wizard ${wizard}: in a fair time (${log.t.toFixed(0)}s)`);
    assert.ok(log.passages >= 6, `wizard ${wizard}: four bars at a time, ${log.passages} passages`);
    assert.ok(log.hands.length >= 3 && log.hands[0] === "r" && log.hands[1] === "l", `wizard ${wizard}: right hand, then left, and back (${log.hands.join("")})`);
    assert.equal(log.dry, 0, `wizard ${wizard}: never out of mana`);
    assert.ok(log.cones >= 4, `wizard ${wizard}: cones fall from its weights (${log.cones})`);
    assert.ok(log.coneHits <= 2 && log.hits <= 4, `wizard ${wizard}: stepping aside keeps the birds and the cones off (${log.hits} birds, ${log.coneHits} cones)`);
    if (wizard === 1) assert.ok(log.t > box.log.t * 1.2, `a longer fight than the Music Box (${log.t.toFixed(0)}s against ${box.log.t.toFixed(0)}s)`);
  }
  // standing still, the birds and the cones find you, and sooner than the box's notes do
  const still = fightBox({ level: 20, wizard: 1, dodge: false });
  assert.ok(still.log.coneHits >= 1 && still.log.hits >= 2, `standing still, the cones land on you and the birds fly into you (${still.log.coneHits} cones, ${still.log.hits} birds)`);
  assert.equal(still.g.phase, "lost", "standing still, the clock wins");
  assert.ok(boxStill.g.phase !== "lost" || still.log.t < boxStill.log.t * 0.75, `and sooner than the box does (${still.log.t.toFixed(0)}s against ${boxStill.log.t.toFixed(0)}s)`);
});

test("Für Elise levels 4 to 19: whoever plays, a creature falls on its phrase's last note, not before", () => {
  for (let level = 4; level <= 19; level++) if (level !== 10) for (const wizard of Object.keys(CONFIG.wizards).map(Number)) {
    const g = core.createGame({ cfg, level, seed: 3, fire: "each", wizard });
    assert.ok(g.L.whole, `level ${level} is played whole`);
    for (const w of g.L.waves) for (const f of w.foes) {
      const e = core.spawnOne(g, f), P = Object.values(g.L.sets).map((set) => set[f.notes[0]]).find(Boolean), d = core.noteDamageFor(g, e, P), N = P.notes.length;
      assert.ok(d * N >= e.maxHp && d * (N - 1) < e.maxHp, `level ${level}, wizard ${wizard}: a ${e.kind} of ${e.maxHp} falls on note ${N} of ${N} (${d} a note)`);
    }
  }
});

test("Für Elise: a wrong note keeps you on the note you were on", () => {
  const g = core.createGame({ cfg, level: 1, seed: 3, fire: "each", wizard: 1 });
  let e = null;
  for (let t = 0; t < 120 && !e; t += 0.1) { core.step(g, 0.1); e = g.enemies.find((o) => o.hp > 0 && o.phrase && core.inRange(g, o) && core.onScreen(g, o)); }
  assert.ok(e, "a creature comes within reach");
  const P = g.phrases[e.phrase];
  assert.equal(core.keyDown(g, P.notes[0]), "right");
  assert.equal(core.keyDown(g, P.notes[0] === 61 ? 62 : 61), "wrong");
  assert.equal(g.attack.i, 1, "still on the second note");
  assert.equal(core.keyDown(g, P.notes[1]), "right", "and the second note still plays it on");
});

test("Für Elise in the browser: the forest map, levels 1 to 9 and the Music Box played to the end, no console errors", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
    await page.goto(`${url}index.html?campaign=elise`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__vad && document.getElementById("loading").classList.contains("gone"), null, { timeout: 60000 });

    // the title offers both campaigns, each with its own run
    assert.equal(await page.evaluate(() => __vad.campaign), "elise");
    assert.equal(await page.evaluate(() => __vad.CONFIG.levels.length), 20);
    assert.match(await page.textContent("#map-door"), /Forest map/);
    await page.evaluate(() => { __vad.run = { ...__vad.run, gold: 321 }; });
    await page.click('#title-opt-campaign button[data-v="vienna"]');
    assert.equal(await page.evaluate(() => __vad.campaign), "vienna");
    assert.equal(await page.evaluate(() => __vad.CONFIG.levels.length), 120);
    assert.notEqual(await page.evaluate(() => __vad.run.gold), 321, "Vienna keeps its own coins");
    assert.match(await page.textContent("#map-door"), /Street map/);
    await page.click('#title-opt-campaign button[data-v="elise"]');
    assert.equal(await page.evaluate(() => __vad.run.gold), 321, "and Für Elise its own");

    // the forest map's first page: nine stops and the clearing, three walked to, the hat on the chosen one
    await page.evaluate(() => { __vad.opt.taught = { r: true, l: true }; __vad.run = { ...__vad.run, reached: 3, won: [1, 2] }; __vad.UI.openMap(3); });
    await page.waitForSelector('#map-sheet[data-map="forest"] .fm-stop');
    const map = await page.evaluate(() => ({
      stops: document.querySelectorAll("#map-sheet .fm-stop").length,
      open: [...document.querySelectorAll("#map-sheet .fm-stop.open")].map((g) => +g.dataset.n),
      sections: [...document.querySelectorAll("#map-sheet .fm-stop")].map((g) => g.dataset.section).join(""),
      pick: document.querySelectorAll('#map-sheet [data-nav="pick"]').length,
      hat: document.getElementById("map-hat")?.getAttribute("transform"),
      sel: __vad.UI.mapSel,
    }));
    assert.equal(map.stops, 10);
    assert.deepEqual(map.open, [1, 2, 3]);
    assert.equal(map.pick, 3, "only levels walked to can be picked");
    assert.match(map.sections, /^AAA[ABC]+X$/);
    assert.equal(map.sel, 3);
    assert.match(map.hat, /translate\(450 /, "the hat is on Willow Ford");
    // keys: the arrows move the pick along the path
    await page.keyboard.press("ArrowLeft");
    const left = await page.evaluate(() => __vad.UI.mapSel);
    assert.ok(left === 1 || left === 2, `the left arrow picks a stop to the left (${left})`);
    assert.doesNotMatch(await page.getAttribute("#map-hat", "transform"), /translate\(450 /, "the hat follows");
    // the mouse: one click picks, a second begins
    const other = left === 1 ? 2 : 1;
    await page.click(`#map-sheet .fm-stop[data-n="${other}"]`);
    assert.equal(await page.evaluate(() => __vad.UI.mapSel), other);
    assert.match(await page.textContent("#mp-name"), other === 1 ? /Meadow Gate/ : /Brookside/);
    await page.click(`#map-sheet .fm-stop[data-n="${other}"]`);
    await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, other, { timeout: 15000 });
    await page.evaluate(() => __vad.toTitle());
    // walked all the way along the first page: every stop open, the clearing at the end, the boss
    await page.evaluate(() => { __vad.run = { ...__vad.run, reached: 10, won: [1, 2, 3, 4, 5, 6, 7, 8, 9] }; __vad.UI.openMap(10); });
    await page.waitForSelector('#map-sheet[data-map="forest"] .fm-stop.sel[data-n="10"]');
    const all = await page.evaluate(() => ({ open: [...document.querySelectorAll("#map-sheet .fm-stop.open")].map((g) => +g.dataset.n), pick: document.querySelectorAll('#map-sheet [data-nav="pick"]').length, soon: document.querySelectorAll("#map-sheet .fm-soon").length, boss: [...document.querySelectorAll("#map-sheet .fm-stop.boss")].map((g) => +g.dataset.stop) }));
    assert.deepEqual(all.open, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    assert.equal(all.pick, 10);
    assert.deepEqual(all.boss, [10], "the boss's stop is marked");
    assert.equal(all.soon, 0, "nothing is 'soon' any more");
    assert.match(await page.textContent("#mp-name"), /Music Box Clearing/);
    await page.evaluate(() => __vad.toTitle());

    // each level, played to the end by a player who knows the music
    const places = ["meadowgate", "brook", "willowford", "fernhollow", "millrace", "bramble", "owlswatch", "woodcutter", "mistystair", "musicbox"];
    for (const level of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      await page.evaluate((level) => { __vad.G.speed = 3; __vad.play(level, { chest: false }); }, level);
      await page.waitForFunction((level) => __vad.G.screen === "play" && __vad.G.game?.level === level, level, { timeout: 15000 });
      const place = await page.evaluate(() => __vad.G.place);
      assert.equal(place, places[level - 1], `level ${level} is in its forest place`);
      await page.evaluate(() => {
        const v = window.__vad, S = (window.__drive = { hands: [], phase: null, killed: 0, total: 0, wrong: 0 });
        S.timer = setInterval(() => {
          const G = v.G, g = G.game;
          if (!g) return;
          S.phase = g.phase; S.killed = g.stats.killed; S.total = g.stats.total; S.wrong = g.stats.wrong || 0;
          if (S.hands.at(-1) !== g.hand) S.hands.push(g.hand);
          if (g.phase === "won" || g.phase === "lost") return;
          // his mana, as the rules test above keeps it: this is about the levels playing to the end in the page, not
          // what a note costs (tests/harder_hits_test.mjs and tools/level_balance.mjs say that). Since a bolt costs 1.2
          // (2026-12-05) this player, a note every 0.18 s of the game's time and no cards picked, empties his bar on
          // level 3, where a note costs the whole 1.2, and then his notes fire nothing and the creatures walk up to him.
          // He lived only if a level up filled him again in the middle of it, which hung on the experience the clock's
          // seeds gave him on 1 and 2: he lost level 3 about one run in five (every run that came to it at level 5).
          // His health is still his own: the creatures' blows still have to be lived through
          g.wizard.mana = g.wizard.maxMana;
          if (G.handSwitchOpen) { if (performance.now() - G.handSwitchOpen > 450) { v.press(60, 0.7, "midi"); v.lift(60); } return; }
          // the music box throws notes along the ground: step off their line
          if (S.held != null) { if (performance.now() > S.heldTill) { v.lift(S.held); S.held = null; } return; }
          const w = g.wizard, B = g.enemies.find((e) => e.K.boss && e.hp > 0)?.boss;
          if (B && B.tunes) {
            const lines = [...B.lanes, ...B.tunes.filter((s) => (s.x - w.x) * s.dir < 0 && Math.abs(s.x - w.x) < 500).map((s) => s.z)];
            if (lines.some((z) => Math.abs(z - w.z) < 0.2)) {
              const free = [0.2, 0.5, 0.8].map((z) => ({ z, bad: lines.filter((q) => Math.abs(q - z) < 0.2).length })).sort((a, b) => a.bad - b.bad || Math.abs(a.z - w.z) - Math.abs(b.z - w.z))[0];
              S.held = g.H.move[free.z < w.z ? "up" : "down"]; S.heldTill = performance.now() + 130; v.press(S.held, 0.7, "midi"); return;
            }
          }
          const n = v.want;
          if (n != null) { v.press(n, 0.7, "midi"); v.lift(n); }
        }, 60);
      });
      await page.waitForFunction(() => /won|lost/.test(window.__drive.phase || ""), null, { timeout: 240000 });
      const end = await page.evaluate(() => { clearInterval(window.__drive.timer); return window.__drive; });
      assert.equal(end.phase, "won", `level ${level}: won`);
      assert.equal(end.killed, end.total, `level ${level}: every creature`);
      if (level === 10) assert.ok(end.hands.length >= 2, `the Music Box: hands ${end.hands.join(" then ")}`);
      else assert.equal(end.hands.length, level === 3 ? 2 : 1, `level ${level}: hands ${end.hands.join(" then ")}`);
      await page.waitForTimeout(400);
      await page.evaluate(() => { __vad.G.speed = 1; __vad.toTitle(); });
    }
    assert.deepEqual(errors, [], "no console errors");
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
