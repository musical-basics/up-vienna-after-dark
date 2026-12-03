import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { rngOf } from "../web/js/core.js";
import { createTreasureChallenge, stepTreasure, treasureNoteOn, treasureTap, treasureRateAt, treasureKeyboardSvg, treasurePool } from "../web/js/treasure.js";
import { fairAverage, fairChest, FAIR } from "../tools/chest_pay.mjs";

// Lionel, #2170: "Keep the even damage; bring the chest down to the piano's pay."
// Lionel, #3796: left-hand levels get left-hand chests; chords and scales pay alike for the
// same time; a slower climb from 1x to 2x to 3x.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
const levelsOf = (file) => compileLevels(CONFIG, JSON.parse(fs.readFileSync(path.join(WEB, "data", file), "utf8")), partials, settings);
const C = CONFIG.chests, D = C.durations;
const avg = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
const near = (a, b) => Math.abs(a - b) / Math.max(a, b);
// the chest a level opens, as game.js asks for it: the hand playing, and for the left hand the level's keys
const chestOf = (L, seed, control = "piano") => {
  const keys = L.hand === "l" ? Object.values(L.sets[L.hand]).flatMap((p) => p.notes) : null;
  return createTreasureChallenge(CONFIG, { seed, level: L.n, control, hand: L.hand, keys });
};

test("The new ramp: 1x for the first 15 notes paid, 2x for the next 15, then 3x, 4x, and 5x at most", () => {
  const steps = [];
  for (let paid = 0; paid < 80; paid++) { const r = treasureRateAt(paid, CONFIG); if (r !== steps.at(-1)?.rate) steps.push({ from: paid + 1, rate: r }); }
  assert.deepEqual(steps, [{ from: 1, rate: 1 }, { from: 16, rate: 2 }, { from: 31, rate: 3 }, { from: 46, rate: 4 }, { from: 61, rate: 5 }]);
  // in reps: a chord is 3 notes, so 2x from the 6th chord (was the 4th) and 3x from the 11th (was the 7th)
  const chord = createTreasureChallenge(CONFIG, { index: 0 });
  stepTreasure(chord, 3.01);
  const rateAtChord = [];
  for (let i = 0; i < 12; i++) { rateAtChord.push(chord.rate); for (const n of chord.notes) treasureNoteOn(chord, n); stepTreasure(chord, 0.3); }
  assert.deepEqual(rateAtChord, [1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3]);
  // a 5-note scale: 2x from the 4th scale, 3x from the 7th
  const scale = createTreasureChallenge(CONFIG, { index: 7 });
  stepTreasure(scale, 3.01);
  const rateAtScale = [];
  for (let i = 0; i < 8; i++) { rateAtScale.push(scale.rate); for (const n of scale.notes) treasureNoteOn(scale, n); }
  assert.deepEqual(rateAtScale, [1, 1, 1, 2, 2, 2, 3, 3]);
  // the mouse: a tap is half a note, so 2x from the 31st tap
  const mouse = createTreasureChallenge(CONFIG, { control: "mouse" });
  stepTreasure(mouse, 3.01);
  for (let i = 0; i < 30; i++) treasureTap(mouse);
  assert.equal(mouse.rate, 2);
  assert.equal(mouse.coins, 15);
  // the chest pays the same in the end however the notes come: a 4-note chord pays as a triad
  const four = { ...CONFIG, chests: { ...C, challenges: [{ id: "x", kind: "chord", name: "x", notes: [60, 64, 67, 70], lesson: "" }] } };
  const ch4 = createTreasureChallenge(four, { index: 0 });
  stepTreasure(ch4, 3.01);
  for (const n of ch4.notes) treasureNoteOn(ch4, n);
  assert.equal(ch4.coins, 3, "a chord pays 3 notes, however many keys it has");
});

test("A fair player's chord chest and scale chest pay within 15 percent of each other (each hand, all lengths, fair speeds)", () => {
  for (const hand of ["r", "l"]) {
    const pool = C.challenges.filter((c) => (c.hand || "r") === hand);
    const chords = avg(pool.filter((c) => c.kind === "chord").map((c) => fairAverage(CONFIG, c, D).after));
    const scales = avg(pool.filter((c) => c.kind === "scale").map((c) => fairAverage(CONFIG, c, D).after));
    assert.ok(near(chords, scales) <= 0.15, `${hand}: chords pay ${chords.toFixed(1)}, scales ${scales.toFixed(1)}`);
    for (const c of pool.filter((x) => x.kind === "scale")) {
      const s = fairAverage(CONFIG, c, D).after;
      assert.ok(near(chords, s) <= 0.15, `${hand}: ${c.name} pays ${s.toFixed(1)} against the chords' ${chords.toFixed(1)}`);
    }
    // before, the chords paid far more
    const chordsBefore = avg(pool.filter((c) => c.kind === "chord").map((c) => fairAverage(CONFIG, c, D).before));
    const scalesBefore = avg(pool.filter((c) => c.kind === "scale").map((c) => fairAverage(CONFIG, c, D).before));
    assert.ok(chordsBefore / scalesBefore > 1.4, `${hand}: before, chords ${chordsBefore.toFixed(1)} and scales ${scalesBefore.toFixed(1)}`);
  }
});

test("Mouse mode's chest pays about what a fair piano player earns from a chest of the same length", () => {
  const md = C.mouseDuration;
  const mouse = fairAverage(CONFIG, null, [md]);
  const piano = avg(C.challenges.map((c) => fairAverage(CONFIG, c, [md]).after));
  const pianoBefore = avg(C.challenges.map((c) => fairAverage(CONFIG, c, [md]).before));
  assert.ok(near(mouse.after, piano) <= 0.15, `mouse ${mouse.after.toFixed(1)} against piano ${piano.toFixed(1)} for ${md}s`);
  assert.ok(mouse.before > 4 * pianoBefore, `before, the mouse paid ${mouse.before.toFixed(0)} against ${pianoBefore.toFixed(0)}`);
  // and every fair tapping speed stays in the piano's range
  for (const s of FAIR.burst) {
    const r = fairChest(CONFIG, null, md, s).after;
    assert.ok(r >= piano * 0.7 && r <= piano * 1.35, `${s} taps a second pays ${r} against the piano's ${piano.toFixed(1)}`);
  }
});

test("Left-hand levels get only left-hand chests, in the bass, and right-hand levels only right-hand ones", () => {
  const H = CONFIG.hands.l;
  let lefts = 0;
  for (const file of ["levels.json"]) {   // Für Elise's levels (elise-levels.json) are built from phrases, not this format
    for (const L of levelsOf(file)) {
      for (const seed of [1, 2, 3, 7, 42, 99, 1234]) {
        const ch = chestOf(L, seed);
        assert.equal(ch.hand, L.hand, `${file} L${L.n}: the chest is for the hand that plays`);
        assert.equal(ch.challenge.hand || "r", L.hand, `${file} L${L.n} seed ${seed}: ${ch.name}`);
        if (L.hand !== "l") { assert.ok(ch.notes.every((n) => n >= CONFIG.hands.r.low), `${file} L${L.n}: ${ch.name} is in the right hand's reach`); continue; }
        lefts++;
        assert.ok(ch.notes.every((n) => n <= H.high && n < 60), `${file} L${L.n}: ${ch.name} must be below middle C, in the left hand's reach`);
        assert.match(ch.name, /^Left Hand /);
        assert.match(ch.lesson, /^Left hand/);
        const svg = treasureKeyboardSvg(ch);
        assert.match(svg, /LEFT HAND/);
        assert.match(svg, /middle C/);
      }
    }
  }
  assert.ok(lefts >= 9 * 7, "the Vienna and Fur Elise left-hand levels were all checked");
  // level 8, the first in the bass clef, uses C3 to G3 only: its chest keeps to them
  const L8 = levelsOf("levels.json").find((l) => l.n === 8);
  const keys = Object.values(L8.sets.l).flatMap((p) => p.notes);
  const pool = treasurePool(CONFIG, "l", keys);
  assert.deepEqual(pool.map((c) => c.id).sort(), ["lh-cmaj-5", "lh-cmaj-5-down", "lh-cmaj-chord"]);
  // the left pool has chords and scales, up and down
  const left = treasurePool(CONFIG, "l");
  assert.ok(left.filter((c) => c.kind === "chord").length >= 4 && left.filter((c) => c.kind === "scale").length >= 4);
  assert.ok(left.some((c) => c.kind === "scale" && c.notes[0] > c.notes.at(-1)), "a scale going down");
  // a right-hand chest is what it was before: fa4de4b's pick and length for the same seed and level
  const OLD_POOL = ["cmaj-chord", "gmaj-chord", "cmaj-inv1", "dmin-chord", "fmaj-chord", "amin-chord", "gmaj-inv1", "cmaj-5", "cmaj-7", "gmaj-5", "dmin-5"];
  for (const seed of [1, 5, 42]) for (const level of [2, 3, 11, 30, 50]) {
    const rng = rngOf((seed + 1) * 4099 + level * 7919), id = OLD_POOL[Math.floor(rng() * OLD_POOL.length)], dur = D[Math.floor(rng() * D.length)];
    const right = createTreasureChallenge(CONFIG, { seed, level });
    assert.equal(right.hand, "r");
    assert.equal(right.challenge.id, id, `seed ${seed} level ${level}`);
    assert.equal(right.duration, dur);
    assert.match(treasureKeyboardSvg(right), /RIGHT HAND/);
  }
  // the mouse taps whatever the hand
  const L12 = levelsOf("levels.json").find((l) => l.n === 12);
  assert.equal(chestOf(L12, 1, "mouse").kind, "burst");
});
