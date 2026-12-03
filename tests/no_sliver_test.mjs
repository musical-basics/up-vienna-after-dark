import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import * as core from "../web/js/core.js";

// A creature must never be stuck alive at a sliver: a phrase played all the way on it
// either kills it or leaves it at least one full fireball, and blows that were held
// back while the player was mid-phrase land once he is done with it.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
const cfgOf = (file) => ({ ...CONFIG, levels: compileLevels(CONFIG, JSON.parse(fs.readFileSync(path.join(WEB, "data", file), "utf8")), partials, settings) });
const VIENNA = cfgOf("levels.json");
const FURELISE = cfgOf("furelise-levels.json");

function sturdy(g) {
  g.wizard.mana = g.wizard.maxMana = 1e6;
  g.wizard.hp = g.wizard.maxHp = 1e6;
}
function foeInRange(g, ok = () => true) {
  for (let i = 0; i < 600; i++) {
    const foe = g.enemies.find((e) => e.hp > 0 && e.phrase && !e.K.boss && !e.safe && core.inRange(g, e) && core.onScreen(g, e) && ok(e));
    if (foe) return foe;
    core.step(g, 0.05);
  }
  return null;
}
// plays the creature's whole phrase; returns the creatures that took every one of its fireballs
function playWhole(g, foe) {
  const P = g.phrases[foe.phrase];
  core.drain(g);
  for (const n of P.notes) assert.equal(core.keyDown(g, n), "right", `note ${n} of ${foe.phrase} must be right`);
  for (let i = 0; i < 60; i++) core.step(g, 0.05);
  const got = new Map();
  for (const ev of core.drain(g)) if (ev.type === "fire" && ev.enemy) got.set(ev.enemy, (got.get(ev.enemy) || 0) + 1);
  return { P, whole: g.enemies.filter((e) => got.get(e.id) === P.notes.length) };
}

test("A whole phrase played on a creature never leaves it alive with less than one fireball (both campaigns, each and charge, strong and weak wizards)", () => {
  const slivers = [];
  let checked = 0;
  for (const [name, cfg] of [["vienna", VIENNA], ["furelise", FURELISE]]) {
    for (const L of cfg.levels) {
      if (L.boss) continue;
      for (const wizard of [1, 6]) for (const fire of ["each", "charge"]) {
        const g = core.createGame({ cfg, level: L.n, seed: 11, fire, wizard });
        sturdy(g);
        const foe = foeInRange(g);
        if (!foe) continue;
        for (const e of g.enemies) if (e.phrase === foe.phrase) e.hp = e.maxHp;
        const { P, whole } = playWhole(g, foe);
        for (const e of whole) {
          checked++;
          if (e.hp > 0 && e.hp <= g.P.damage + 1e-9) slivers.push(`${name} L${L.n} wizard ${wizard} ${fire}: ${e.kind} maxHp ${e.maxHp}, ${P.notes.length} notes, left at ${e.hp.toFixed(2)}`);
        }
      }
    }
  }
  assert.ok(checked > 100, `expected to check many creatures, checked ${checked}`);
  assert.deepEqual(slivers, [], `creatures left at a sliver after their whole phrase:\n${slivers.join("\n")}`);
});

test("Count Nachtfalter (0.9 damage) finishes a Fur Elise mouse on the last note of its phrase, not at 0.5 HP", () => {
  for (const fire of ["each", "charge"]) {
    const g = core.createGame({ cfg: FURELISE, level: 2, seed: 7, fire, wizard: 6 });
    sturdy(g);
    const foe = foeInRange(g, (e) => e.kind === "mouse");
    assert.ok(foe, "a mouse in range");
    const P = g.phrases[foe.phrase];
    const per = core.noteDamageFor(g, foe, P);
    assert.ok(per * P.notes.length < foe.maxHp, "per-note damage alone falls short (the 0.5 HP case)");
    for (let i = 0; i < P.notes.length - 1; i++) {
      core.keyDown(g, P.notes[i]);
      for (let s = 0; s < 12; s++) core.step(g, 0.05);
    }
    if (fire === "each") assert.ok(Math.abs(foe.hp - (foe.maxHp - (P.notes.length - 1) * per)) < 0.02, "notes before the last keep their per-note damage");
    assert.ok(foe.hp > 0, "alive until the last note");
    core.keyDown(g, P.notes.at(-1));
    for (let s = 0; s < 40; s++) core.step(g, 0.05);
    assert.equal(foe.hp, 0, `[${fire}] the last note must finish it`);
  }
});

test("Per-note damage is unchanged in Vienna: notes before the last still deal noteDamageFor, and a tough creature still needs more of its music", () => {
  const g = core.createGame({ cfg: VIENNA, level: 12, seed: 7, fire: "each" });
  sturdy(g);
  const foe = foeInRange(g, (e) => e.maxHp > g.phrases[e.phrase].notes.length * g.P.damage + g.P.damage);
  assert.ok(foe, "a creature tougher than one pass of its phrase plus a fireball");
  for (const e of g.enemies) if (e.phrase === foe.phrase) e.hp = e.maxHp;
  const P = g.phrases[foe.phrase];
  const per = core.noteDamageFor(g, foe, P);
  assert.equal(per, g.P.damage, "a tough creature takes full fireballs");
  const { whole } = playWhole(g, foe);
  assert.equal(whole.length, 1, "one creature took the whole phrase");
  const hit = whole[0];
  assert.ok(Math.abs(hit.hp - (hit.maxHp - P.notes.length * per)) < 0.02, `one pass takes exactly ${P.notes.length} x ${per} (hp ${hit.hp})`);
});

test("Blows held back mid-phrase are owed, not lost: they land when the player goes quiet or leaves the phrase", () => {
  // 1. quiet mid-phrase: the creature is protected while he plays, then the held blow lands
  {
    const g = core.createGame({ cfg: FURELISE, level: 1, seed: 5, fire: "each" });
    sturdy(g);
    const foe = foeInRange(g, (e) => g.phrases[e.phrase].notes.length >= 3);
    assert.ok(foe);
    const P = g.phrases[foe.phrase];
    core.keyDown(g, P.notes[0]);
    for (let s = 0; s < 10; s++) core.step(g, 0.05);
    core.harm(g, foe, 999, "ally");
    assert.ok(foe.hp > 0, "an ally's blow mid-phrase leaves it for his notes");
    assert.ok(g.attack && g.attack.target === foe.id);
    for (let s = 0; s < Math.ceil(((CONFIG.owedAfter ?? 3) + 0.5) / 0.05); s++) core.step(g, 0.05);
    assert.equal(foe.hp, 0, "once he has been quiet a while, the ally's blow lands; no 0.5 HP sliver stays");
  }
  // 2. he finishes the phrase: it dies on its last note as before
  {
    const g = core.createGame({ cfg: FURELISE, level: 1, seed: 5, fire: "each" });
    sturdy(g);
    const foe = foeInRange(g, (e) => g.phrases[e.phrase].notes.length >= 3);
    const P = g.phrases[foe.phrase];
    core.keyDown(g, P.notes[0]);
    core.harm(g, foe, 999, "ally");
    assert.ok(foe.hp > 0);
    for (let i = 1; i < P.notes.length; i++) { core.keyDown(g, P.notes[i]); core.step(g, 0.05); }
    for (let s = 0; s < 40; s++) core.step(g, 0.05);
    assert.equal(foe.hp, 0);
  }
  // 3. the attack is dropped (it walked out of reach): what was held back lands at once
  {
    const g = core.createGame({ cfg: FURELISE, level: 1, seed: 5, fire: "each" });
    sturdy(g);
    const foe = foeInRange(g, (e) => g.phrases[e.phrase].notes.length >= 3);
    const P = g.phrases[foe.phrase];
    core.keyDown(g, P.notes[0]);
    for (let s = 0; s < 10; s++) core.step(g, 0.05);
    core.harm(g, foe, 999, "ally");
    assert.ok(foe.hp > 0);
    g.attack = null;
    core.step(g, 0.05);
    assert.equal(foe.hp, 0, "no creature is left at a sliver once his music on it is over");
  }
});
