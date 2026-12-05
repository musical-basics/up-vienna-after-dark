// Every character has 30% less health (Lionel, 2026-12-04: "Reduce the base health of every character by 30%,
// including reducing their base by 30%. That will affect all their future levels as well because their increase in
// health should be a percentage-based increase for each level gained").
//
// Before: health = round(100 x his own hp) + 4 for every character level past the first, whoever he was, + his cards.
// Now:    health = round(70 x his own hp x (1 + 0.04 x (level - 1))) + his cards (core.js healthAt).
// So a level adds 4% of his own base, never compounding: Edward's 70 gains 2.8 a level, as 4 of his old 100 was 4%,
// and his every level is 70% of what it was. A frail character gains less a level than a sturdy one, which is what
// "percentage-based" asks for: Madame Holunder (0.8) is 70% of the old at level 1 but 58.5% at 90, Brother Anselm
// (1.05) 72.7% at 90. What is checked here:
//   - the numbers in config.js: a base of 70, and a level's gain a share of it;
//   - the eight characters at character levels 1, 10, 50 and 90: 70% of the old base, grown by 4% of that base a
//     level; 70% of the old health exactly (within rounding) at level 1 for all eight, and at every level for the
//     three whose own hp is 1;
//   - a level gained in the middle of a fight adds the same as the next fight would start with, a share of his base;
//   - what is not his base is as it was: the Stout heart card's health, the shop (nothing in it gives health; the
//     health potion still gives half of whatever his health is), and Für Elise has the same health as Vienna.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { powersOf, valueAt } from "../web/js/powers.js";
import * as core from "../web/js/core.js";
import { loadVienna } from "../tools/level_balance.mjs";

const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");
const CFG = loadVienna();
const WIZARDS = Object.keys(CONFIG.wizards).map(Number);
const LEVELS = [1, 10, 50, 90];
// the old formula, as it was before the cut (68c022a core.js): a base of 100 and a flat 4 a level
const OLD = { base: 100, per: 4 };
const oldHealth = (w, lv) => Math.round(OLD.base * CONFIG.wizards[w].hp) + OLD.per * (lv - 1);
// (within rounding: a half, and a hair for the floating point, 0.7 x 85 being 59.49999999999999)
const healthOf = (w, lv, o = {}) => core.createGame({ cfg: CFG, level: 1, seed: 1, wizard: w, xp: { level: lv, have: 0 }, ...o }).wizard.maxHp;

test("config: a base of 70 (30% less than 100), and what a character level adds is a share of the base", () => {
  assert.equal(CONFIG.wizard.hp, 70);
  assert.equal(CONFIG.wizard.hp, OLD.base * 0.7);
  assert.equal(CONFIG.exp.hp, 0.04, "4% of his base a level: for Edward the 4 of 100 it was");
  assert.ok(CONFIG.exp.hp > 0 && CONFIG.exp.hp < 1, "a share, not an amount");
  assert.equal(CONFIG.exp.mana, 1, "mana is not part of this");
  assert.equal(CONFIG.mana.max, core.createGame({ cfg: CFG, level: 1, seed: 1 }).wizard.maxMana, "nor is a level 1 wizard's mana");
});

test("the eight characters at levels 1, 10, 50 and 90: 70% of the old base, grown by 4% of that base a level", () => {
  assert.equal(WIZARDS.length, 8, "the eight playable characters");
  for (const w of WIZARDS) {
    const Z = CONFIG.wizards[w];
    for (const lv of LEVELS) {
      const now = healthOf(w, lv), want = 0.7 * OLD.base * Z.hp * (1 + 0.04 * (lv - 1));
      assert.ok(Math.abs(now - want) <= 0.5 + 1e-9, `${Z.name} at level ${lv}: ${now}, want ${want.toFixed(2)}`);
      assert.equal(now, core.healthAt(CONFIG, Z.hp, lv), `${Z.name} at level ${lv}: core.healthAt says the same`);
      assert.ok(now < oldHealth(w, lv), `${Z.name} at level ${lv}: less than before (${now} against ${oldHealth(w, lv)})`);
    }
    // at level 1 every one of them is 70% of what he had
    assert.ok(Math.abs(healthOf(w, 1) - 0.7 * oldHealth(w, 1)) <= 0.5 + 1e-9, `${Z.name} at level 1: ${healthOf(w, 1)} is 70% of ${oldHealth(w, 1)}`);
    // one whose own hp is 1 (Edward, Count Nachtfalter, Zofia Sternfeld) is 70% of what he had at every level, the old
    // 4 a level being 4% of his 100
    if (Z.hp === 1) for (const lv of LEVELS) assert.ok(Math.abs(healthOf(w, lv) - 0.7 * oldHealth(w, lv)) <= 0.5 + 1e-9, `${Z.name} at level ${lv}: ${healthOf(w, lv)} is 70% of ${oldHealth(w, lv)}`);
  }
  // the numbers, as the report gives them
  assert.deepEqual(LEVELS.map((lv) => healthOf(1, lv)), [70, 95, 207, 319], "Edward");
  assert.deepEqual(LEVELS.map((lv) => healthOf(2, lv)), [56, 76, 166, 255], "Madame Holunder");
  assert.deepEqual(LEVELS.map((lv) => healthOf(8, lv)), [74, 100, 218, 335], "Brother Anselm");
});

test("what a level adds is a share of that character's own base: a frail one gains less than a sturdy one", () => {
  for (const w of WIZARDS) {
    const Z = CONFIG.wizards[w], base = CONFIG.wizard.hp * Z.hp;
    for (const lv of LEVELS) {
      const gain = healthOf(w, lv) - healthOf(w, 1);
      assert.ok(Math.abs(gain - base * CONFIG.exp.hp * (lv - 1)) <= 1, `${Z.name}: ${gain} gained by level ${lv}, ${CONFIG.exp.hp * 100}% of ${base} a level`);
    }
    // and never compounding: the same gain every level (as whole numbers, one apart at most)
    const steps = Array.from({ length: 89 }, (_, i) => healthOf(w, i + 2) - healthOf(w, i + 1));
    assert.ok(Math.max(...steps) - Math.min(...steps) <= 1, `${Z.name}: every level adds about the same (${Math.min(...steps)} to ${Math.max(...steps)})`);
  }
  const at90 = (w) => healthOf(w, 90) - healthOf(w, 1);
  assert.ok(at90(2) < at90(4) && at90(4) < at90(1) && at90(1) < at90(3) && at90(3) < at90(8), "Holunder (0.8) < Knopf (0.85) < Edward (1) < Docht (1.03) < Anselm (1.05)");
});

test("a level gained in the middle of a fight adds a share of his base, as the next fight would start with, and fills him", () => {
  for (const w of WIZARDS) for (const lv of [1, 9, 49, 89]) for (const cards of [{}, { health: 3 }]) {
    const g = core.createGame({ cfg: CFG, level: 3, seed: 11, wizard: w, xp: { level: lv, have: 0 }, cards, control: "mouse" });
    const before = g.wizard.maxHp, tag = `${CONFIG.wizards[w].name} at level ${lv}${cards.health ? " with Stout heart 3" : ""}`;
    g.wizard.hp = before * 0.3;
    g.wizard.xp = core.needFor(CFG, lv) - 1;
    const foe = g.enemies[0]; foe.hp = 5;
    core.harm(g, foe, 10, "fire");
    assert.ok(core.drain(g).some((e) => e.type === "levelup"), `${tag}: a level up`);
    assert.equal(g.wizard.level, lv + 1);
    assert.equal(g.wizard.maxHp, healthOf(w, lv + 1, { cards }), `${tag}: as much as a fight begun at level ${lv + 1}`);
    assert.equal(g.wizard.maxHp - before, core.healthAt(CONFIG, CONFIG.wizards[w].hp, lv + 1) - core.healthAt(CONFIG, CONFIG.wizards[w].hp, lv));
    assert.equal(g.wizard.hp, g.wizard.maxHp, `${tag}: and full`);
  }
});

test("what is not his base is as it was: the Stout heart card, the shop, the health potion", () => {
  // the card: 20, 40, 60, 80, 100 and on by 20, on top of whatever his base is, at any level, for every character
  assert.deepEqual(CONFIG.cards.list.health.hp, [20, 40, 60, 80, 100], "the card's own numbers");
  for (const w of WIZARDS) for (const lv of LEVELS) for (const k of [1, 3, 5, 8]) {
    const P = powersOf(CONFIG, { health: k }, 0, null, w, {});
    assert.equal(P.hp, valueAt(CONFIG, "health", "hp", k));
    assert.equal(P.hp, 20 * k, `Stout heart ${k}: ${20 * k} more health, as before`);
    assert.equal(P.life, CONFIG.wizards[w].hp, "P.life is his own hp alone: no card or shop share in it");
    assert.equal(healthOf(w, lv, { cards: { health: k } }) - healthOf(w, lv), 20 * k, `${CONFIG.wizards[w].name} at level ${lv}, Stout heart ${k}: +${20 * k}`);
  }
  // the shop: nothing on its shelves gives health, so every upgrade bought 20 times (no upgrade has a last step) changes
  // none; its shield is a share of every blow, a bonus of its own, not his base
  const all = Object.fromEntries(Object.keys(CONFIG.shop.upgrades).map((id) => [id, 20]));
  assert.ok(powersOf(CONFIG, {}, 0, null, 1, all).shield > powersOf(CONFIG, {}, 0, null, 1, {}).shield, "(the steps are bought: the shield grows)");
  for (const w of WIZARDS) for (const lv of LEVELS) assert.equal(healthOf(w, lv, { shop: all }), healthOf(w, lv), `${CONFIG.wizards[w].name} at level ${lv}: the shop's upgrades give no health`);
  // the health potion: half of whatever his health is, as before (a share, so it is cut with him)
  assert.equal(CONFIG.shop.items.health.share, 0.5);
  const g = core.createGame({ cfg: CFG, level: 3, seed: 1, xp: { level: 20, have: 0 }, bag: { health: 1 } });
  g.phase = "fight"; g.wizard.hp = 10;
  assert.ok(core.drink(g, "health"));
  assert.equal(g.wizard.hp, 10 + g.wizard.maxHp * 0.5);
});

test("Für Elise: the same health as Vienna, character for character and level for level", () => {
  const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
  const elise = { ...CONFIG, levels: compileLevels(CONFIG, read("data/elise-levels.json"), read("attack/partials.json"), settingsOf(read("data/settings.json"))) };
  const n = elise.levels[0].n;
  for (const w of WIZARDS) for (const lv of LEVELS) {
    const g = core.createGame({ cfg: elise, level: n, seed: 1, wizard: w, xp: { level: lv, have: 0 } });
    assert.equal(g.wizard.maxHp, healthOf(w, lv), `${CONFIG.wizards[w].name} at level ${lv} in the forest`);
  }
});
