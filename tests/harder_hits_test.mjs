// Enemies hit 20% harder, and a bolt costs 20% more mana (Lionel, 2026-12-05: "let's make enemies deal 20% more damage
// per hit and then let's make the fireball spells cost 20% more mana. Base, and this is, of course, base level for the
// mana cost of the fireball").
//
//   - config hits: 1.2, one factor for every blow of every creature and boss, on him and on his side, in both campaigns
//     and at both difficulties. It goes in with the difficulty's damage (core.js diffOf), which every enemy blow
//     passes through, so Hard is still twice Normal;
//   - config fireball.mana: 1.2 (it was 1), what every wizard's bolt costs (the fireball, lightning, frost, ember and
//     the priest's hymn). A level's own share of it (Für Elise's L.mana) is a share of the new base. No card or shop
//     step changes what a bolt costs: the cards and the potion give mana (amounts), and they are as they were.
// What is checked: a known creature's blow is 1.2 times its number; the very same fight with the factor and without
// it has the same blows, each 1.2 times as hard (melee, thrown, charging, flying, every boss, and on a soldier); a
// bolt costs 1.2 at a level with no share of its own, and the level's share of 1.2 where it has one; a full bar fires
// as many bolts as 1.2 goes into it, the last one too, and not one more; and what it does to the test players on 1 to
// 50, which no other balance test plays (51 to 90: tests/levels_51_60_test.mjs, levels_61_75, levels_76_90).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import * as core from "../web/js/core.js";
import { loadVienna, levelReport } from "../tools/level_balance.mjs";

const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");
const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));
const CFG = loadVienna(), BEFORE = { ...CFG, hits: 1 };
const ELISE = { ...CONFIG, levels: compileLevels(CONFIG, read("data/elise-levels.json"), read("attack/partials.json"), settingsOf(read("data/settings.json"))) };

test("config: every enemy blow 1.2 times its number, every bolt 1.2 mana; Hard is still twice Normal", () => {
  assert.equal(CONFIG.hits, 1.2);
  assert.equal(CONFIG.fireball.mana, 1.2);
  assert.equal(CONFIG.difficulty.normal.damage, 1, "the difficulties keep their own numbers");
  assert.equal(CONFIG.difficulty.hard.damage, 2);
  assert.equal(core.diffOf(CONFIG, "normal").damage, 1.2);
  assert.equal(core.diffOf(CONFIG, "hard").damage, 2.4);
});

test("a field mouse at level 1 hits 4.8 (its 4, 20% harder), 9.6 on Hard, and a change of difficulty in the fight keeps it", () => {
  const g = core.createGame({ cfg: CFG, level: 1, seed: 1 });
  const mice = g.enemies.filter((e) => e.kind === "mouse");
  assert.ok(mice.length, "level 1 has mice");
  assert.equal(CFG.enemies.mouse.hit, 4);
  for (const e of mice) assert.equal(e.hit, 4.8);
  const h = core.createGame({ cfg: CFG, level: 1, seed: 1, difficulty: "hard" });
  for (const e of h.enemies.filter((o) => o.kind === "mouse")) assert.equal(e.hit, 9.6);
  core.setDifficulty(g, "hard");
  for (const e of mice) assert.equal(e.hit, 9.6, "Normal to Hard: twice");
  core.setDifficulty(g, "normal");
  for (const e of mice) assert.equal(e.hit, 4.8, "and back");
});

// the very same fight, by the very same rules, with the factor and without it (hits: 1, as before). Nobody plays and
// nobody falls (his health, and his soldier's, are kept up), so the two go the same way, and every blow can be laid
// beside its twin
function blows(cfg, level, { boss = null, soldier = false, secs = 40 } = {}) {
  const g = core.createGame({ cfg, level, seed: 5, allies: soldier ? [{ id: "a1", kind: "swordsman", name: "Bruno", power: 1 }] : [] });
  g.wizard.hp = g.wizard.maxHp = 1e6;
  for (const a of g.allies) a.hp = a.maxHp = 1e6;
  if (boss) { const notes = g.L.waves[0].foes[0].notes; g.enemies.length = 0; core.spawnOne(g, { kind: boss, at: 500, notes }, 0); }
  const out = [];
  for (let t = 0; t < secs; t += 1 / 60) {
    core.step(g, 1 / 60);
    for (const ev of core.drain(g)) {
      if (ev.type === "hurt") out.push({ who: "him", kind: ev.kind, n: Math.round((ev.taken + ev.shielded) * 1e6) / 1e6 });      // the whole blow, before his shield
      if (ev.type === "allyhurt") out.push({ who: "soldier", kind: ev.kind, n: ev.n });
    }
  }
  return out;
}
function sameButHarder(tag, a, b) {
  assert.ok(b.length > 0, `${tag}: there are blows`);
  assert.equal(a.length, b.length, `${tag}: the same blows (${a.length} against ${b.length})`);
  for (let i = 0; i < a.length; i++) {
    assert.equal(a[i].kind, b[i].kind, `${tag}: blow ${i} is the same one`);
    // a creature's blow is kept to a tenth (a mouse at level 10: 4.72 was 4.7, 5.664 is 5.7), a charge's to a whole
    // number: 1.2 times, within that rounding on either side
    const off = Math.abs(a[i].n - 1.2 * b[i].n), within = Number.isInteger(a[i].n) && Number.isInteger(b[i].n) ? 0.5 + 0.6 : 0.05 + 0.06;
    assert.ok(off <= within + 1e-9, `${tag}: ${a[i].kind}'s blow ${i} on ${a[i].who}: ${a[i].n} against ${b[i].n}`);
  }
  const sum = (x) => x.reduce((s, o) => s + o.n, 0);
  assert.ok(Math.abs(sum(a) / sum(b) - 1.2) <= 0.01, `${tag}: all of it, ${sum(a).toFixed(1)} against ${sum(b).toFixed(1)}`);
  return new Set(a.map((o) => o.kind));
}

test("every blow on him is 1.2 times what it was: a bite, a thrown spell, a charge, a dive and a hop", () => {
  const kinds = new Set();
  // 10: bats, rats that throw; 16: crows; 24: frogs, skeletons' bows; 30: scarecrows; 58: rocking horses, jacks in the box
  for (const n of [10, 16, 24, 30, 58]) for (const k of sameButHarder(`level ${n}`, blows(CFG, n), blows(BEFORE, n))) kinds.add(k);
  for (const k of ["mouse", "spell", "horse", "bat", "crow", "frog"]) assert.ok(kinds.has(k), `${k} among the blows (${[...kinds].join(", ")})`);
});

test("every boss's attacks are 1.2 times what they were", () => {
  const bosses = ["bellringer", "baron", "king", "musicbox", "governess", "snowmummy", "ferryman", "waiter", "countess", "quartet", "conductor"];
  for (const k of bosses) assert.ok(CFG.enemies[k]?.boss, `${k} is a boss`);
  for (const boss of bosses) sameButHarder(boss, blows(CFG, 30, { boss }), blows(BEFORE, 30, { boss }));
});

test("his side is hit 20% harder too: a soldier", () => {
  const a = blows(CFG, 10, { soldier: true }), b = blows(BEFORE, 10, { soldier: true });
  assert.ok(a.some((o) => o.who === "soldier"), "the soldier is hit");
  sameButHarder("a soldier at level 10", a, b);
});

test("a bolt costs 1.2 mana, the level's share of 1.2 where a level has one (Für Elise); a full bar fires all it pays for, and no more", () => {
  const g = core.createGame({ cfg: CFG, level: 1, seed: 1 });
  assert.equal(g.L.mana, undefined, "a Vienna level has no share of its own");
  const m0 = g.wizard.mana;
  assert.ok(core.fireAimed(g), "a bolt");
  assert.ok(Math.abs(m0 - g.wizard.mana - 1.2) < 1e-9, `costs 1.2 (${m0} to ${g.wizard.mana})`);
  // Für Elise's longer phrases: a level says what share of the base a note costs. 0.56 of 1.2 now, not of 1. A note at
  // the first creature he can reach, the way his notes go
  const L = ELISE.levels.find((l) => l.mana != null);
  assert.ok(L && L.mana < 1, "a Für Elise level with a share of its own");
  const e = core.createGame({ cfg: ELISE, level: L.n, seed: 1 });
  let foe = null;
  for (let t = 0; t < 60 && !foe; t += 1 / 60) {
    core.step(e, 1 / 60);
    foe = e.phase === "fight" && e.enemies.find((o) => o.hp > 0 && o.phrase && core.onScreen(e, o) && core.inRange(e, o));
    if (!foe) core.move(e, "right", e.phase === "fight", "test");
  }
  assert.ok(foe, "a creature in reach");
  core.move(e, "right", false, "test");
  const before = e.wizard.mana, bolts = e.bolts.length;
  assert.equal(core.keyDown(e, core.firsts(e.phrases[foe.phrase])[0]), "right");
  assert.equal(e.bolts.length, bolts + 1, "one note, one bolt");
  const paid = before - e.wizard.mana;
  assert.ok(Math.abs(paid - 1.2 * L.mana) < 1e-9, `level ${L.n}: a note costs ${L.mana} of 1.2, ${paid.toFixed(3)}`);
  // a full bar of 30 is 25 bolts; 36 is 30 (taking 1.2 thirty times from 36 leaves a rounding error under 1.2: the
  // last bolt is his all the same), and the next is "dry"
  for (const max of [30, 36, 42, 60]) {
    const w = core.createGame({ cfg: CFG, level: 1, seed: 1 });
    w.cfg = { ...w.cfg, mana: { ...w.cfg.mana, trickle: 0 } };
    w.wizard.mana = w.wizard.maxMana = max;
    let n = 0;
    while (core.fireAimed(w) && n < 1000) n++;
    assert.equal(n, Math.round(max / 1.2), `${max} mana: ${n} bolts`);
    assert.ok(w.wizard.mana >= 0 && w.wizard.mana < 1.2, `and what is left is less than a bolt, never below nothing (${w.wizard.mana})`);
    assert.ok(w.stats.dry >= 1, "the one more is dry");
  }
});

// the test players of tools/level_balance.mjs on 1 to 50, as measured with both changes in (before them: every run of
// the 200 won by both). The fair one (a key every 0.42 s) runs dry on 24 (Belvedere Gardens) and loses one run of 4
// there; the slow one (0.6 s) loses 24 every time, and once each on 27, 28, 38 and 49 (192 of 200). Health left on
// average, fair: 99.6% on 1 to 15, 93.4% on 16 to 30, 87.7% on 31 to 45 (100, 98, 94 before); slow: 97.2%, 68.4%,
// 65.7% (98, 85, 73 before). A level that loses more than that, or a band that falls well below it, is a change
test("balance on 1 to 50: the fair player wins every run but one on 24, the slow one all but 24 and four others", () => {
  const seeds = 4, of = (a, b, beat) => { const out = []; for (let n = a; n <= b; n++) out.push(levelReport(CFG, n, { seeds, beat })); return out; };
  const left = (rs, a, b) => { const x = rs.filter((R) => R.n >= a && R.n <= b); return x.reduce((s, R) => s + R.left, 0) / x.length; };
  const fair = of(1, 50, 0.42), FAIR = { 24: 1 };
  for (const R of fair) {
    assert.ok(R.wins >= seeds - (FAIR[R.n] || 0), `level ${R.n} (${R.name}) at 0.42 s a key: won ${R.wins} of ${seeds}`);
    assert.ok(R.left >= 0.4, `level ${R.n} at 0.42 s a key: health left ${Math.round(R.left * 100)}%`);
  }
  for (const [a, b, least] of [[1, 15, 0.95], [16, 30, 0.88], [31, 45, 0.83]]) assert.ok(left(fair, a, b) >= least, `${a} to ${b} at 0.42 s a key: ${Math.round(left(fair, a, b) * 100)}% left`);
  const slow = of(1, 50, 0.6), SLOW = { 24: 4 };
  for (const R of slow) assert.ok(R.wins >= seeds - (SLOW[R.n] ?? 1), `level ${R.n} (${R.name}) at 0.6 s a key: won ${R.wins} of ${seeds}`);
  const won = slow.reduce((s, R) => s + R.wins, 0);
  assert.ok(won >= 192, `1 to 50 at 0.6 s a key: won ${won} of ${50 * seeds}`);
  for (const [a, b, least] of [[1, 15, 0.92], [16, 30, 0.63], [31, 45, 0.6]]) assert.ok(left(slow, a, b) >= least, `${a} to ${b} at 0.6 s a key: ${Math.round(left(slow, a, b) * 100)}% left`);
});
