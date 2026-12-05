import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { createTreasureRun, stepTreasure, treasureNoteOn, treasureKeyboardSvg, makeTask, chestCoins, REACH } from "../web/js/treasure.js";
import { measure, beforeAverage, PLAYERS, CLICKERS } from "../tools/chest_pay.mjs";

// Lionel, Dec 5 2026: "instead of having the one with one piece of sheet music appear, it should be like you have
// different scales and different chords appear. Every one increases with every successful play. 1. 1x coins
// 2. 2x coins 3. 3x coins. The first one can be C major, the next one can be A minor, the next one can be a C major
// scale, etc."

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
const partials = read("attack/partials.json"), settings = settingsOf(read("data/settings.json"));
const levelsOf = (file) => compileLevels(CONFIG, read(`data/${file}`), partials, settings);
const C = CONFIG.chests;
const pcOf = (m) => ((m % 12) + 12) % 12;
// a run past its 3-2-1
const go = (o = {}) => { const ch = createTreasureRun(CONFIG, o); stepTreasure(ch, ch.countdown + 1e-6); return ch; };
// the task in hand, played right: a chord's notes together, a scale's or an arpeggio's one by one
const playTask = (ch) => { for (const n of [...ch.task.notes]) { treasureNoteOn(ch, n); stepTreasure(ch, 0.05); } };
// a key whose letter the task in hand does not want next
const wrongKey = (ch) => { const want = ch.task.kind === "chord" ? ch.task.notes.map(pcOf) : [pcOf(ch.task.notes[ch.i])]; return [61, 62, 63, 66, 68, 70].find((m) => !want.includes(pcOf(m))); };

test("The ladder starts at the C major chord, the A minor chord, the C major scale, and every chest starts at the top", () => {
  assert.deepEqual(C.ladder.slice(0, 12), [
    "C major chord", "A minor chord", "C major scale", "A minor scale",
    "G major chord", "E minor chord", "G major scale", "E minor scale",
    "F major chord", "D minor chord", "F major scale", "D minor scale",
  ]);
  assert.ok(C.ladder.length >= 40, "and on round the circle of fifths, with arpeggios later");
  assert.ok(C.ladder.indexOf("C major arpeggio") > C.ladder.indexOf("D minor scale"), "the arpeggios come later");
  const ch = go();
  const seen = [];
  for (let i = 0; i < 4; i++) { seen.push({ label: ch.task.label, notes: ch.task.notes, names: ch.task.names }); playTask(ch); }
  assert.deepEqual(seen.map((s) => s.label), ["C major chord", "A minor chord", "C major scale", "A minor scale"]);
  assert.deepEqual(seen[0].notes, [60, 64, 67]);
  assert.deepEqual(seen[1].notes, [57, 60, 64]);
  assert.deepEqual(seen[2].notes, [60, 62, 64, 65, 67, 69, 71, 72], "one octave up");
  assert.deepEqual(seen[3].names, ["A", "B", "C", "D", "E", "F", "G", "A"], "a minor scale is the natural minor");
  // every key spelled as its key spells it, and labelled as the cards label their music
  for (const spec of C.ladder) {
    const T = makeTask(CONFIG, spec);
    assert.match(T.label, /^[A-G][♯♭]? (major|minor) (chord|scale|arpeggio)$/);
    assert.equal(new Set(T.names.slice(0, 7).map((n) => n[0])).size, Math.min(7, T.kind === "scale" ? 7 : T.notes.length - (T.kind === "arpeggio" ? 1 : 0)), `${spec}: every letter once`);
    assert.doesNotMatch(T.label + T.lesson, /\u2014|\u2013/, "no dashes");
  }
  assert.deepEqual(makeTask(CONFIG, "G major scale").names, ["G", "A", "B", "C", "D", "E", "F♯", "G"]);
  assert.deepEqual(makeTask(CONFIG, "F major scale").names, ["F", "G", "A", "B♭", "C", "D", "E", "F"]);
  assert.deepEqual(makeTask(CONFIG, "A♭ major scale").names, ["A♭", "B♭", "C", "D♭", "E♭", "F", "G", "A♭"]);
  // the next chest begins at the top again, whatever the last one reached
  assert.equal(go().task.label, "C major chord");
  assert.equal(go({ hand: "l" }).task.label, "C major chord");
  assert.equal(go({ control: "mouse" }).task.label, "C major chord");
});

test("Every task played right raises the chest one step: 1x, 2x, 3x the base; a wrong note ends the run and pays the step reached", () => {
  const ch = go();
  assert.equal(ch.step, 0); assert.equal(ch.coins, 0);
  const coins = [];
  for (let i = 0; i < 5; i++) {
    const before = ch.task.index;
    const results = ch.task.notes.map((n) => { const r = treasureNoteOn(ch, n).result; stepTreasure(ch, 0.05); return r; });
    assert.equal(results.at(-1), "step", `task ${before + 1}: its last note climbs`);
    assert.ok(results.slice(0, -1).every((r) => r === "right"));
    assert.equal(ch.task.index, before + 1, "and the next task is dealt");
    coins.push(ch.coins);
  }
  assert.deepEqual(coins, [1, 2, 3, 4, 5].map((k) => k * C.base));
  assert.equal(chestCoins(CONFIG, 3), 3 * C.base);
  // the sixth (E minor chord) begun, then a wrong key: the run is over at 5x
  treasureNoteOn(ch, ch.task.notes[0]);
  assert.equal(treasureNoteOn(ch, wrongKey(ch)).result, "wrong");
  assert.equal(ch.phase, "done"); assert.equal(ch.why, "wrong"); assert.equal(ch.step, 5); assert.equal(ch.coins, 5 * C.base);
  assert.equal(treasureNoteOn(ch, 60).result, "idle", "nothing counts after it");
  // a miss in the middle of a scale pays the step before it
  const s = go(); playTask(s); playTask(s);
  for (const n of s.task.notes.slice(0, 4)) treasureNoteOn(s, n);
  assert.equal(treasureNoteOn(s, 61).result, "wrong");
  assert.equal(s.coins, 2 * C.base);
  // nothing if he misses the very first
  const z = go();
  treasureNoteOn(z, 62);
  assert.equal(z.phase, "done"); assert.equal(z.coins, 0);
  // no harm: the note just played struck again, or the last chord's notes a moment after it
  const h = go(); playTask(h);
  assert.equal(treasureNoteOn(h, 67).result, "spare", "G of the C major chord, a moment late");
  stepTreasure(h, 0.5);
  assert.equal(treasureNoteOn(h, 67).result, "wrong", "but not after a moment: G is no note of A minor");
  const k = go(); playTask(k); playTask(k);
  treasureNoteOn(k, 60); treasureNoteOn(k, 62);
  assert.equal(treasureNoteOn(k, 62).result, "spare", "D struck twice in the scale");
  assert.equal(treasureNoteOn(k, 64).result, "right");
});

test("Each task has its own time, a chord 5 s and a one-octave scale 8 s; when it runs out the run ends and pays the step reached", () => {
  assert.equal(makeTask(CONFIG, "C major chord").time, C.time.chord);
  assert.equal(makeTask(CONFIG, "C major scale").time, C.time.scale);
  const arp = makeTask(CONFIG, "C major arpeggio").time;
  assert.ok(arp > C.time.chord && arp < C.time.scale, `an arpeggio's 4 notes, between them (${arp})`);
  assert.deepEqual([C.time.chord, C.time.scale], [5, 8], "from today's chest times, 5 to 8 seconds");
  const ch = createTreasureRun(CONFIG);
  assert.equal(ch.phase, "countdown");
  stepTreasure(ch, C.countdown - 0.01);
  assert.equal(treasureNoteOn(ch, 60).result, "idle", "nothing counts in the 3-2-1");
  stepTreasure(ch, 0.02);
  assert.equal(ch.phase, "active");
  playTask(ch);
  stepTreasure(ch, C.time.chord - 0.5);
  for (const n of ch.task.notes) treasureNoteOn(ch, n);
  assert.equal(ch.task.label, "C major scale");
  assert.equal(ch.timeLeft, C.time.scale, "a new task, a new clock");
  stepTreasure(ch, C.time.scale - 0.01);
  assert.equal(ch.phase, "active");
  stepTreasure(ch, 0.02);
  assert.equal(ch.phase, "done"); assert.equal(ch.why, "time"); assert.equal(ch.coins, 2 * C.base);
  const late = go();
  stepTreasure(late, C.time.chord + 0.01);
  assert.equal(late.why, "time"); assert.equal(late.coins, 0);
});

test("On a piano a chord's notes go together, within the chest's chord window; the mouse clicks them one by one", () => {
  assert.equal(C.chordWindowMs, 220);
  const ch = go();
  treasureNoteOn(ch, 60);
  stepTreasure(ch, 0.3);
  treasureNoteOn(ch, 64); stepTreasure(ch, 0.05); treasureNoteOn(ch, 67);
  assert.equal(ch.step, 0, "C a third of a second before E and G: not together");
  assert.equal(ch.phase, "active", "and no wrong note: he may strike it again");
  stepTreasure(ch, 0.05);
  assert.equal(treasureNoteOn(ch, 48).result, "step", "C again, in another octave, with E and G still down");
  // all three in a fifth of a second, in any order and any octave
  assert.equal(ch.task.label, "A minor chord");
  treasureNoteOn(ch, 64); stepTreasure(ch, 0.1); treasureNoteOn(ch, 45); stepTreasure(ch, 0.1);
  assert.equal(treasureNoteOn(ch, 72).result, "step");
  // a key of no chord note ends it
  const w = go(); treasureNoteOn(w, 60);
  assert.equal(treasureNoteOn(w, 65).result, "wrong");
  // the mouse: a click a second, still the chord
  const m = go({ control: "mouse" });
  for (const n of [67, 60, 64]) { treasureNoteOn(m, n); stepTreasure(m, 1); }
  assert.equal(m.step, 1);
  assert.match(m.task.lesson, /^Click A, C and E$/);
  assert.match(go().task.lesson, /^Press C, E and G together$/);
});

test("Left-hand chests sit in the bass (at or below G4), right-hand ones at or above G3, in the octave the level plays, in every campaign", () => {
  assert.deepEqual([REACH.l.high, REACH.r.low], [CONFIG.hands.l.high, CONFIG.hands.r.low]);
  let lefts = 0, rights = 0;
  for (const [name, file] of [["Vienna", "levels.json"], ["Für Elise", "elise-levels.json"], ["Feux follets", "feux-levels.json"]]) {
    for (const L of levelsOf(file)) {
      for (const hand of Object.keys(L.sets)) {
        const keys = Object.values(L.sets[hand]).flatMap((p) => p.notes);
        for (const spec of C.ladder) {
          const T = makeTask(CONFIG, spec, { hand, keys });
          if (hand === "l") assert.ok(T.notes.every((n) => n <= 67 && n >= REACH.l.low), `${name} ${L.n}: ${spec} for the left hand: ${T.notes}`);
          else assert.ok(T.notes.every((n) => n >= 55 && n <= REACH.r.high), `${name} ${L.n}: ${spec} for the right hand: ${T.notes}`);
        }
        const ch = createTreasureRun(CONFIG, { hand, keys });
        assert.equal(ch.hand, hand);
        if (hand === "l") { lefts++; assert.match(ch.task.lesson, /^Left hand: press/); assert.match(treasureKeyboardSvg(ch), /LEFT HAND/); }
        else { rights++; assert.match(treasureKeyboardSvg(ch), /RIGHT HAND/); }
        assert.match(treasureKeyboardSvg(ch), /middle C/);
      }
    }
  }
  assert.ok(lefts >= 25 && rights >= 100, `${lefts} left-hand and ${rights} right-hand chests checked`);
  // Vienna's level 8, the first in the bass clef, plays C3 to G3: its chest's C major chord is C3 E3 G3, its scale C3 to C4
  const L8 = levelsOf("levels.json").find((l) => l.n === 8), k8 = Object.values(L8.sets.l).flatMap((p) => p.notes);
  assert.deepEqual(makeTask(CONFIG, "C major chord", { hand: "l", keys: k8 }).notes, [48, 52, 55]);
  assert.deepEqual(makeTask(CONFIG, "C major scale", { hand: "l", keys: k8 }).notes, [48, 50, 52, 53, 55, 57, 59, 60]);
  // a left-hand chest takes the right hand's notes too: the letters count, in any octave
  const lh = go({ hand: "l", keys: k8 });
  for (const n of [72, 76, 79]) treasureNoteOn(lh, n);
  assert.equal(lh.step, 1);
});

test("Mouse mode pays what the piano pays for the same step, and a fair player climbs about as far with either", () => {
  for (let k = 0; k <= 8; k++) {
    const coins = ["piano", "mouse"].map((control) => {
      const ch = go({ control });
      for (let i = 0; i < k; i++) playTask(ch);
      stepTreasure(ch, 0.3);
      treasureNoteOn(ch, wrongKey(ch));
      return ch.coins;
    });
    assert.deepEqual(coins, [k * C.base, k * C.base], `step ${k}`);
  }
  const piano = measure(CONFIG, PLAYERS.fair, { runs: 1500 }), mouse = measure(CONFIG, CLICKERS.fair, { control: "mouse", runs: 1500 });
  assert.ok(Math.abs(piano.coins - mouse.coins) / piano.coins <= 0.15, `fair piano ${piano.coins.toFixed(0)}, fair mouse ${mouse.coins.toFixed(0)}`);
});

test("The base is what a fair player's chest paid before; a fair player climbs further than a slow one", () => {
  const before = beforeAverage("fair", "piano");
  assert.ok(Math.abs(C.base - before) / before <= 0.1, `base ${C.base} against the old chest's ${before.toFixed(1)}`);
  assert.ok(Math.abs(beforeAverage("fair", "mouse") - 18) <= 1, "the old mouse chest paid 18 (tools/chest_pay.mjs at 76695d7)");
  const fair = measure(CONFIG, PLAYERS.fair, { runs: 1500 }), slow = measure(CONFIG, PLAYERS.slow, { runs: 1500 });
  assert.ok(fair.step > slow.step + 2, `fair ${fair.step.toFixed(1)}x, slow ${slow.step.toFixed(1)}x`);
  assert.ok(fair.step > 3 && fair.at[3] > 0.6, "a fair player now reaches 3x more often than not");
  assert.ok(fair.why.all < 0.02, "and hardly ever the ladder's end");
});

/* --------------------------------------------------------------------- in the game -- */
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
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };

test("In the game: the chest's run in Vienna and Für Elise, on the piano and with the mouse", async () => {
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const errors = [];
  const open = async (level, { campaign = "vienna", control = "piano" } = {}) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(`${campaign} ${level}: ${e.message}`));
    await page.goto(url);
    await page.evaluate((o) => localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)), { ...OPTS, campaign, control });
    await page.goto(`${url}?level=${level}&chest=1&seed=3&campaign=${campaign}&control=${control}`);
    await page.waitForFunction(() => window.__vad?.ready && window.__vad.G.game && document.body.dataset.screen === "play", null, { timeout: 30000 });
    await page.evaluate(() => { const g = window.__vad.G.game; g.wizard.x = g.chest.x - 10; g.wizard.z = g.chest.z; });
    await page.waitForSelector("#treasure.show", { timeout: 8000 });
    await page.waitForFunction(() => window.__vad.G.treasure?.phase === "active", null, { timeout: 8000 });
    return { context, page };
  };
  const play = (page) => page.evaluate(() => { for (const n of [...window.__vad.G.treasure.task.notes]) { window.__vad.press(n, 0.7, "midi"); window.__vad.lift(n); } });
  const look = (page) => page.evaluate(() => ({
    ...(({ step, coins, phase, why }) => ({ step, coins, phase, why }))(window.__vad.G.treasure || {}),
    label: document.getElementById("tr-label").textContent, rate: document.getElementById("tr-rate").textContent,
    steps: [...document.querySelectorAll("#tr-steps li")].map((li) => `${li.textContent}${li.className.includes("got") ? "+" : li.className.includes("now") ? "?" : ""}`).join(" "),
    staff: !!document.querySelector("#tr-staff canvas"), keys: !!document.querySelector("#tr-board svg.tr-keys"),
    gold: window.__vad.G.game.stats.coins,
  }));
  try {
    // Vienna, level 11, the right hand
    {
      const { context, page } = await open(11);
      await page.waitForFunction(() => document.querySelector("#tr-staff canvas"));
      let s = await look(page);
      assert.equal(s.label, "C major chord");
      assert.equal(s.rate, "0x");
      assert.match(s.steps, /^1x\? 2x 3x/, "1x is what this chord plays for");
      assert.ok(s.staff && s.keys);
      // a hand resting on the moving keys (and the menu's) is no wrong note
      await page.evaluate(() => { const H = window.__vad.G.game.H; for (const p of [H.move.left, H.move.right, H.menu, H.health]) { window.__vad.press(p, 0.7, "midi"); window.__vad.lift(p); } });
      assert.equal((await look(page)).phase, "active");
      await play(page); await page.waitForTimeout(80); await play(page); await page.waitForTimeout(80);
      s = await look(page);
      assert.equal(s.label, "C major scale"); assert.equal(s.rate, "2x"); assert.equal(s.coins, 2 * C.base);
      assert.match(s.steps, /^1x\+ 2x\+ 3x\?/);
      // a wrong note: the chest pays 2x into the level's coins
      await page.evaluate(() => { window.__vad.press(61, 0.7, "midi"); window.__vad.lift(61); });
      await page.waitForFunction(() => window.__vad.G.treasure?.phase === "done");
      s = await look(page);
      assert.equal(s.why, "wrong"); assert.equal(s.gold, 2 * C.base);
      assert.match(await page.textContent("#tr-next"), new RegExp(`2x: \\+${2 * C.base} coins`));
      await page.waitForFunction(() => !window.__vad.G.treasure, null, { timeout: 6000 });
      assert.equal(await page.evaluate(() => window.__vad.G.frozen), false, "the level goes on");
      await context.close();
    }
    // Für Elise, level 2, the left hand: its chest in the bass, in the octave the level plays
    {
      const { context, page } = await open(2, { campaign: "elise" });
      const t = await page.evaluate(() => ({ hand: window.__vad.G.treasure.hand, notes: window.__vad.G.treasure.task.notes, tag: document.querySelector("#treasure .tr-tag").textContent, campaign: window.__vad.campaign }));
      assert.equal(t.campaign, "elise");
      assert.equal(t.hand, "l");
      assert.ok(t.notes.every((n) => n <= 67), `${t.notes}`);
      assert.match(t.tag, /Left hand/);
      await play(page);
      assert.equal((await look(page)).step, 1);
      // time runs out on the A minor chord: the chest pays 1x
      await page.waitForFunction(() => window.__vad.G.treasure?.phase === "done", null, { timeout: 9000 });
      const s = await look(page);
      assert.equal(s.why, "time"); assert.equal(s.gold, C.base);
      await context.close();
    }
    // mouse mode: the chest's keys are clicked, a chord one note at a time, and it pays the same
    {
      const { context, page } = await open(11, { control: "mouse" });
      for (const n of [67, 60, 64]) await page.click(`#tr-board [data-p="${n}"]`);
      assert.equal((await look(page)).step, 1);
      assert.deepEqual(await page.evaluate(() => [window.__vad.G.game.stats.fired, window.__vad.G.game.wizard.mana]), [0, 30], "a click on the chest's keys fires no bolt");
      const am = await page.evaluate(() => window.__vad.G.treasure.task.notes);
      for (const n of am) await page.click(`#tr-board [data-p="${n}"]`);
      let s = await look(page);
      assert.equal(s.step, 2); assert.equal(s.label, "C major scale");
      await page.click(`#tr-board [data-p="61"]`);
      s = await look(page);
      assert.equal(s.why, "wrong"); assert.equal(s.gold, 2 * C.base, "as the piano pays for 2x");
      await page.click("#tr-go");
      assert.equal(await page.evaluate(() => !!window.__vad.G.treasure), false);
      await context.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.kill();
  }
});
