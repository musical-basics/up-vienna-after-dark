// The priest's converts stay with him, and his soldiers keep their wounds (Lionel, 2026-12-04): "The creatures should
// stay converted with you through the levels. However, converted creatures take two times the damage that everyone
// else takes, like your soldiers and the character itself. Also, you cannot heal the converted creatures. Also, when
// the creature is converted, it maintains whatever health it had when it was converted. Let's say it was at 50%
// health when it was converted. It should stay at 50% health, and it does not regenerate that health. What we're
// going to do is make the soldiers also not regenerate their health between rounds. However, you can heal your
// soldiers via the healing spells."
//
// The rules first (fast), then the page on a desk and a phone: the corner list at the start of a level, before and
// after a level change.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import * as core from "../web/js/core.js";
import { healAlly, callAlly, isCall, isHeal } from "../web/js/party.js";
import { newRun, revive, afterLevel, keepSide, buy, enlist } from "../web/js/campaign.js";
import { afterStop } from "../web/js/boss-stops.js";
import { mergeStores } from "../web/js/saves.js";
import { VIENNA } from "../tools/priest-balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const cfg = VIENNA, PRIEST = 8, ROW = 262144;      // app.vad_save's limit on a row (piano-game tools/migrations)

const run = (g, s) => { for (let t = 0; t < s; t += 0.05) core.step(g, 0.05); };
const share = (a) => a.hp / a.maxHp;
const near = (a, b, d = 0.01) => Math.abs(a - b) <= d;
const pool = (g) => g.enemies.find((o) => o.pool)?.pool || [];
// a creature turned where it stands, after so much of its health was taken
function turn(g, kind = "mouse", left = 1, o = {}) {
  const e = core.spawnOne(g, { kind, at: 200 + g.enemies.length * 10, notes: pool(g) }, g.enemies.length, 0, !!o.golden);
  e.z = 0.5;
  if (left < 1) core.harm(g, e, e.maxHp * (1 - left), "sword");
  e.faith = e.hp; core.harm(g, e, 0.0001, "sword");
  return g.allies.find((a) => a.id === e.id && a.convert) || null;
}
const lab = (o = {}) => { const g = core.createGame({ cfg, level: 3, seed: 3, wizard: PRIEST, fire: "each", ...o }); g.wizard.hp = g.wizard.maxHp = 1e6; return g; };
const SOLDIERS = () => [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 }, { id: "a2", kind: "archer", name: "Ferdl", power: 1.1 }, { id: "a3", kind: "knight", name: "Poldi", power: 1.1, paid: true }];
// a level played to its end with his side as the test leaves it: the score, written into the run as the game does
function finish(g, r, level, won = true) {
  g.phase = won ? "won" : "lost";
  if (!won) g.wizard.hp = 0;
  const s = core.score(g);
  if (level > 900) afterStop(cfg, r, level, s, () => []); else afterLevel(cfg, r, level, s);
  return s;
}
const stored = (r) => revive(JSON.parse(JSON.stringify(r)), cfg);      // as it comes back from the save
const next = (r, level, o = {}) => core.createGame({ cfg, level, seed: 5, wizard: r.wizard, allies: r.allies, converts: r.converts, ...o });

function bossFight(level = 10, o = {}) {
  const L = cfg.levels.find((l) => l.n === level), c = { ...cfg, levels: [{ ...L, waves: [L.waves.at(-1)] }] };
  const g = core.createGame({ cfg: c, level, seed: 3, wizard: PRIEST, fire: "each", ...o });
  g.wizard.hp = g.wizard.maxHp = 1e6;
  for (let t = 0; t < 20 && !(g.enemies.find((e) => e.K.boss)?.boss?.state === "fight"); t += 0.1) { if (g.phase === "intro") core.keyDown(g, 0); run(g, 0.1); }
  return g;
}
const playBoss = (g, times = 2) => { const B = g.enemies.find((e) => e.K.boss); for (let k = 0; k < times; k++) { const P = g.phrases[B.phrase]; for (let i = 0; i < P.notes.length; i++) { const A = g.attack && g.attack.phrase === B.phrase ? g.attack : null, n = A ? P.notes[core.wants(P, A)[0]] : P.notes[0]; core.keyDown(g, n); core.keyUp(g, n); run(g, 0.1); } run(g, 0.4); } };

/* ------------------------------------------------------------------------------ health at conversion -- */
test("a convert joins with the share of its health the creature had when it turned, and that is all it ever has", () => {
  const g = lab();
  for (const left of [1, 0.75, 0.5, 0.2]) {
    const a = turn(g, "mouse", left);
    assert.ok(a, `turned at ${left}`);
    assert.ok(near(share(a), left), `turned at ${Math.round(left * 100)}%: it is a convert at ${Math.round(share(a) * 100)}%`);
  }
  const gold = turn(g, "scarecrow", 0.5, { golden: true });
  assert.ok(gold.golden && near(share(gold), 0.5), "a golden one too");
  // turned by his notes alone, nothing taken: full
  const h = lab(), e = core.spawnOne(h, { kind: "hedgehog", at: 200, notes: pool(h) }, 0);
  e.z = 0.5; e.faith = e.hp - 0.01;
  core.harm(h, e, 0.02, "sword");
  const b = h.allies.find((o) => o.id === e.id);
  assert.ok(b && near(share(b), 1, 0.01), "turned whole, it is whole");
  // it does not grow back, in the level or after it
  const was = gold.hp;
  run(g, 6);
  assert.equal(gold.hp, was, "no health comes back over time");
});

/* ------------------------------------------------------------------------------------- double damage -- */
test("from level 51, where every creature has 20% more health (grow.deep): a convert is turned at its share of that health, and nothing is added twice", () => {
  const P = cfg.priest, D = cfg.grow.deep;
  for (const [level, deep] of [[50, 1], [51, 1 + D.hp], [64, 1 + D.hp]]) {
    const g = lab({ level });
    assert.equal(g.more.deep, deep, `level ${level}: ${deep}`);
    for (const left of [1, 0.5, 0.2]) {
      const e = core.spawnOne(g, { kind: "mouse", at: 300, notes: pool(g) }, g.enemies.length, 0, false);
      assert.equal(e.maxHp, Math.max(1, Math.round(cfg.enemies.mouse.hp * g.more.hp * deep)), `level ${level}: the mouse has the deep health`);
      e.z = 0.5;
      if (left < 1) core.harm(g, e, e.maxHp * (1 - left), "sword");
      e.faith = e.hp; core.harm(g, e, 0.0001, "sword");
      const a = g.allies.find((o) => o.id === e.id && o.convert);
      assert.ok(a, `level ${level}: turned at ${left}`);
      assert.ok(near(share(a), left), `level ${level}: turned at ${Math.round(left * 100)}% of its (deep) health, a convert at ${Math.round(share(a) * 100)}%`);
      assert.equal(a.maxHp, Math.round((P.hp.base + cfg.enemies.mouse.hp * P.hp.per) * g.more.hit), `level ${level}: a convert's health is the priest's own rule, with no deep in it`);
    }
  }
  // kept, and carried into the next deep level: the same share, not boosted again
  const r = newRun(5); r.wizard = PRIEST; r.allies = [];
  const g = lab({ level: 61 }), a = turn(g, "mouse", 0.4);
  finish(g, r, 61);
  assert.ok(near(r.converts[0].hp, 0.4, 0.002), `kept at ${r.converts[0].hp}`);
  const n = next(stored(r), 62), c = n.allies.find((o) => o.convert);
  assert.ok(near(share(c), 0.4, 0.002), `in level 62 at ${Math.round(share(c) * 100)}%`);
  assert.equal(c.maxHp, Math.round((P.hp.base + cfg.enemies.mouse.hp * P.hp.per) * n.more.hit));
  assert.ok(a);
});

test("a convert takes twice what a soldier takes from the same blow: an enemy's blow, a spell, a boss's", () => {
  const g = lab({ allies: SOLDIERS() });
  const soldier = g.allies[0], a = turn(g, "mouse");
  for (const o of [soldier, a]) o.hp = o.maxHp = 1000;      // (enough to take them all)
  const e = core.spawnOne(g, { kind: "scarecrow", at: 400, notes: pool(g) }, 1);
  for (const n of [4, 6.3, 10]) {
    const s0 = soldier.hp, c0 = a.hp;
    core.hurtPrey(g, e, soldier, n); core.hurtPrey(g, e, a, n);
    assert.ok(near(s0 - soldier.hp, n, 1e-9), `the soldier takes ${n}`);
    assert.ok(near(c0 - a.hp, 2 * n, 1e-9), `the convert takes ${2 * n} (${c0 - a.hp})`);
  }
  const s0 = soldier.hp, c0 = a.hp, spell = { id: 999, hit: 3.5, from: e.id, x: a.x, z: a.z };
  core.hitSpellTarget(g, spell, soldier); core.hitSpellTarget(g, spell, a);
  assert.ok(near(s0 - soldier.hp, 3.5, 1e-9) && near(c0 - a.hp, 7, 1e-9), "a spell: 3.5 and 7");
  const told = core.drain(g).filter((v) => v.type === "allyhurt" && v.ally === a.id).at(-1);
  assert.equal(told.n, 7, "and what it is shown to take is the doubled blow");
  // a boss's blow lands the same way (core.js hurtPrey: every blow on his side goes through party.js hurtAlly)
  const b = bossFight(10, { allies: [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 }], converts: [{ kind: "mouse", hp: 1 }] });
  const B = b.enemies.find((o) => o.K.boss), bs = b.allies.find((o) => !o.convert), bc = b.allies.find((o) => o.convert), s1 = bs.hp, c1 = bc.hp;
  core.hurtPrey(b, B, bs, B.hit); core.hurtPrey(b, B, bc, B.hit);
  assert.ok(near(s1 - bs.hp, B.hit, 1e-9) && near(c1 - Math.max(0, bc.hp), Math.min(c1, 2 * B.hit), 1e-9), `the boss's ${B.hit}: ${s1 - bs.hp} and ${c1 - bc.hp}`);
});

/* -------------------------------------------------------------------------------------- no healing -- */
test("nothing heals a convert: not its own card, not his notes on a boss, not green notes, Mozart, a potion or a level up", () => {
  // its own card: it attacks, and is not mended
  const g = lab();
  const a = turn(g, "mouse", 0.4);
  let card = null;
  for (let t = 0; t < 30 && !card; t += 0.1) { run(g, 0.1); if (isCall(a.phrase)) card = a.phrase; }
  assert.ok(card, "its card came up");
  const was = a.hp;
  g.attack = null;
  assert.equal(core.keyDown(g, g.phrases[card].notes[0]), "right");
  assert.equal(a.hp, was, "its card mends nothing");
  assert.equal(core.drain(g).find((v) => v.type === "call").n, 0, "and says so");
  assert.equal(callAlly(g, "call:nobody"), null);
  // green notes come over a wounded soldier, never over a convert (the street's creatures sent far off: nobody hurts either)
  const gs = lab({ allies: [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 }], converts: [{ kind: "mouse", hp: 0.2 }] });
  run(gs, 2);
  gs.enemies.forEach((e) => { e.x = gs.wizard.x + 9000; });
  const gSoldier = gs.allies.find((o) => !o.convert), gConvert = gs.allies.find((o) => o.convert);
  gSoldier.hp = gSoldier.maxHp * 0.2;
  let soldierGreen = false;
  for (let t = 0; t < 8; t += 0.05) { core.step(gs, 0.05); if (isHeal(gSoldier.phrase)) soldierGreen = true; assert.ok(!isHeal(gConvert.phrase), "no green note over a convert"); }
  assert.ok(soldierGreen, "(while one came over the soldier)");
  assert.ok(near(share(gConvert), 0.2, 0.002), "and the convert is as it was");
  a.phrase = "heal:" + g.phrases[card].notes[0]; g.phrases[a.phrase] ||= { ...g.phrases[card], id: a.phrase, heal: true };
  const low = a.hp;
  assert.equal(healAlly(g, a.phrase), null, "a heal finds no convert");
  assert.equal(a.hp, low);
  a.phrase = null;
  // a potion and a level up are the wizard's
  g.bag.health = 3; g.wizard.hp = g.wizard.maxHp * 0.5;
  assert.equal(core.drink(g, "health"), true);
  g.wizard.xp = core.needFor(cfg, g.wizard.level) - 1;
  turn(g, "mouse");
  assert.equal(a.hp, low, "a potion and a level up leave it as it is");
  // his notes on a boss heal his side: the soldier, however much worse off the convert is; never the convert
  const b = bossFight(10, { allies: [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 }], converts: [{ kind: "mouse", hp: 0.1 }, { kind: "crow", hp: 0.3 }] });
  const soldier = b.allies.find((o) => !o.convert), cs = b.allies.filter((o) => o.convert);
  assert.equal(cs.length, 2, "two converts came with him");
  soldier.hp = soldier.maxHp * 0.6;
  const before = cs.map((o) => o.hp), s0 = soldier.hp;
  for (const o of cs) o.x = b.wizard.x - 900;      // (out of the boss's way: what is measured is healing, not blows)
  b.safe = 1e9;
  playBoss(b, 3);
  assert.ok(soldier.hp > s0, `the soldier is healed (${s0} -> ${soldier.hp})`);
  cs.forEach((o, i) => assert.ok(o.hp <= before[i], `the convert is not (${before[i]} -> ${o.hp})`));
  soldier.hp = soldier.maxHp;
  playBoss(b, 2);
  cs.forEach((o, i) => assert.ok(o.hp <= before[i], "nor when nobody else is hurt"));
  assert.ok(!core.drain(b).some((v) => v.type === "heal" && cs.some((o) => o.id === v.ally)), "no heal ever names a convert");
  // Mozart heals the soldiers, and passes the converts by
  const m = core.createGame({ cfg, level: 30, seed: 4, wizard: PRIEST, control: "mouse", ghosts: { mozart: true }, allies: [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 }], converts: [{ kind: "mouse", hp: 0.4 }] });
  run(m, 2);
  m.safe = 1e9;
  m.enemies.forEach((e) => { e.x = m.wizard.x + 9000; e.hp = e.maxHp = 1000; });      // (alive, so the fight goes on; far off, so nobody is hurt)
  const ms = m.allies.find((o) => !o.convert), mc = m.allies.find((o) => o.convert);
  ms.hp = ms.maxHp * 0.3;
  const mcWas = mc.hp;
  assert.equal(core.useGhost(m, "mozart"), true);
  run(m, 2);
  assert.ok(ms.hp > ms.maxHp * 0.9, `Mozart heals the soldier (${Math.round(share(ms) * 100)}%)`);
  assert.ok(mc.hp <= mcWas, `and not the convert (${mcWas} -> ${mc.hp})`);
});

/* ------------------------------------------------------------------------------ carried from level to level -- */
test("converts walk with him into the next level and every one after, boss levels and stops included, with the health they had; one that falls is gone", () => {
  const r = newRun(3); r.wizard = PRIEST; r.allies = SOLDIERS();
  const g = lab({ allies: r.allies });
  const mouse = turn(g, "mouse", 0.5), crow = turn(g, "crow", 0.8), gold = turn(g, "scarecrow", 0.25, { golden: true }), doomed = turn(g, "hedgehog");
  core.hurtPrey(g, g.enemies[0] || { id: 0, kind: "x" }, doomed, doomed.maxHp);      // (half its health is a whole one, for a convert)
  assert.equal(doomed.hp, 0, "one falls");
  finish(g, r, 3);
  assert.deepEqual(r.converts.map((c) => c.kind), ["mouse", "crow", "scarecrow"], "those who lived are kept, the fallen one is not");
  assert.ok(r.converts.every((c) => Object.keys(c).every((k) => ["kind", "hp", "golden"].includes(k))), "and kept small");
  let level = 4, want = { mouse: 0.5, crow: 0.8, scarecrow: 0.25 };
  for (const n of [4, 10, 905, 11]) {
    const back = stored(r), h = next(back, n);
    const cs = h.allies.filter((a) => a.convert);
    assert.deepEqual(cs.map((a) => a.kind), Object.keys(want), `level ${n}: they are all there`);
    for (const a of cs) assert.ok(near(share(a), want[a.kind], 0.002), `level ${n}: the ${a.kind} at ${Math.round(share(a) * 100)}%, as it was`);
    assert.ok(cs.find((a) => a.kind === "scarecrow").golden, `level ${n}: the golden one is golden`);
    assert.ok(cs.every((a) => Math.abs(a.x - h.wizard.x) < 400 && a.z >= h.edge[0] && a.z <= h.edge[1]), `level ${n}: in his escort as it begins`);
    assert.ok(new Set(h.allies.map((a) => a.id).concat(h.enemies.map((e) => e.id))).size === h.allies.length + h.enemies.length, `level ${n}: nobody shares an id`);
    // wounded in this one: so they begin the next
    const m = cs.find((a) => a.kind === "mouse"), was = want.mouse;
    core.hurtPrey(h, { id: 0, kind: "x" }, m, m.maxHp * 0.05);      // 5% of its health, doubled
    finish(h, back, n);
    want = Object.fromEntries(back.converts.map((c) => [c.kind, c.hp]));
    assert.ok(near(want.mouse, was - 0.1, 0.003), `level ${n}: the mouse ends it 10% down (${was} -> ${want.mouse})`);
    Object.assign(r, back);
    level = n;
  }
  assert.ok(level === 11 && near(r.converts.find((c) => c.kind === "mouse").hp, 0.1, 0.002), "worn down level by level");
  // a lost level keeps them too, as they are
  const lost = next(stored(r), 12), c = lost.allies.find((a) => a.kind === "crow");
  c.hp = c.maxHp * 0.33;
  const back = stored(r);
  finish(lost, back, 12, false);
  assert.ok(near(back.converts.find((o) => o.kind === "crow").hp, 0.33, 0.002), "lost: the crow keeps what it had");
  // the cap: no more than he may have at once are kept or brought
  const many = newRun(4); many.wizard = PRIEST;
  many.converts = Array.from({ length: cfg.priest.most + 4 }, () => ({ kind: "mouse", hp: 0.5 }));
  assert.equal(stored(many).converts.length, cfg.priest.most, "no more than he may have");
  const full = next(stored(many), 5);
  assert.equal(full.allies.filter((a) => a.convert).length, cfg.priest.most);
  turn(full, "mouse");
  assert.equal(full.allies.filter((a) => a.convert).length, cfg.priest.most, "a new one goes home when he has as many as he may");
  assert.equal(full.leaving.length, 1);
  // never in the army: the shop and recruitment count soldiers only
  const army = newRun(5); army.wizard = PRIEST; army.gold = 1e5; army.converts = many.converts.slice(0, 10);
  army.allies = Array.from({ length: cfg.recruit.party - 1 }, (_, i) => ({ id: "a" + (i + 1), kind: "swordsman", name: "N" + i, power: 1.1 }));
  army.nextAlly = cfg.recruit.party;
  assert.equal(buy(cfg, army, "swordsman"), true, "the last place in the army is still his to fill");
  assert.equal(army.allies.length, cfg.recruit.party);
});

/* ------------------------------------------------------------------------------ the soldiers' wounds -- */
test("soldiers keep their health from level to level, won or lost; new ones come whole; healing in a level still heals them", () => {
  const r = newRun(6); r.wizard = 1; r.allies = SOLDIERS();
  const g = core.createGame({ cfg, level: 3, seed: 3, wizard: 1, allies: r.allies });
  assert.ok(g.allies.every((a) => a.hp === a.maxHp), "a run from before (nothing kept): all whole");
  g.allies[0].hp = g.allies[0].maxHp * 0.4; g.allies[1].hp = g.allies[1].maxHp * 0.85;
  finish(g, r, 3);
  assert.deepEqual(r.allies.map((a) => a.hp), [0.4, 0.85, undefined], "kept: a share of each one's health, none for the whole one");
  const g2 = next(stored(r), 4);
  assert.deepEqual(g2.allies.map((a) => Math.round(share(a) * 100)), [40, 85, 100], "the next level begins as the last one ended");
  // past level 10 a soldier's health grows with the enemies': the share is what is kept
  const late = next(stored(r), 25);
  assert.ok(late.allies[0].maxHp > g2.allies[0].maxHp && near(share(late.allies[0]), 0.4, 0.002), "level 25: more health, the same share");
  // lost: written too
  g2.allies[2].hp = g2.allies[2].maxHp * 0.5;
  const back = stored(r);
  finish(g2, back, 4, false);
  assert.deepEqual(back.allies.map((a) => a.hp), [0.4, 0.85, 0.5], "lost: as they were when he fell");
  // one who fell is gone, as before
  const g3 = next(stored(back), 4); g3.allies[1].hp = 0;
  const b3 = stored(back);
  finish(g3, b3, 4);
  assert.deepEqual(b3.allies.map((a) => a.id), ["a1", "a3"]);
  // a level left half way writes nothing (game.js leavePlay): the run is what began it
  assert.deepEqual(stored(back).allies.map((a) => a.hp), [0.4, 0.85, 0.5]);
  // a new one, bought or recruited, comes whole
  b3.gold = 1000;
  assert.equal(buy(cfg, b3, "swordsman"), true);
  b3.todo.push("recruit:5"); b3.won.push(5);
  enlist(cfg, b3, 5, ["archer"]);
  const g4 = next(stored(b3), 6);
  assert.deepEqual(g4.allies.map((a) => Math.round(share(a) * 100)), [40, 50, 100, 100], "the bought and the recruited come whole");
  // green notes heal a soldier in a level, as before (a short passage, played through)
  const h = core.createGame({ cfg, level: 3, seed: 3, wizard: 1, fire: "each", allies: stored(b3).allies });
  h.wizard.hp = h.wizard.maxHp = 1e6;
  const hurt = h.allies[0], hp0 = hurt.hp;
  let green = null;
  for (let t = 0; t < 20 && !green; t += 0.1) { run(h, 0.1); for (const v of core.drain(h)) if (v.type === "green" && v.ally === hurt.id) green = v.phrase; hurt.hp = Math.min(hurt.hp, hp0); }
  assert.ok(green, "a green note over the wounded soldier");
  h.attack = null;
  const hp1 = hurt.hp;
  for (const n of h.phrases[green].notes) assert.equal(core.keyDown(h, n), "right");
  assert.ok(hurt.hp > hp1, `healed (${hp1} -> ${hurt.hp})`);
  const after = core.score(h).allies.find((a) => a.id === hurt.id);
  const kept = stored(b3); keepSide(cfg, kept, { allies: [after] });
  assert.ok(near(kept.allies[0].hp, after.hp / after.maxHp, 0.002), "and what was healed is kept");
});

/* ------------------------------------------------------------------------------------- old saves -- */
test("an old save (no health kept) loads with everybody whole and no converts; a broken value is whole too", () => {
  const old = { v: 1, seed: 7, wizard: 8, reached: 6, won: [1, 2, 3, 4, 5], cards: {}, offers: {}, picked: [], staff: 0, allies: SOLDIERS(), nextAlly: 4, fallen: 0, recruited: {}, gold: 10, spent: 0, shop: {}, bag: { mana: 0, health: 0, grenade: 0, revive: 0 }, bought: {}, ghosts: {}, xp: { level: 6, have: 0 }, best: {}, falls: 0, todo: [] };
  const r = stored(old);
  assert.equal(r.converts, undefined, "no converts, nothing stored for them");
  const g = next(r, 6);
  assert.ok(g.allies.every((a) => a.hp === a.maxHp && !a.convert), "all whole");
  const odd = stored({ ...old, allies: SOLDIERS().map((a, i) => ({ ...a, hp: ["half", -1, 7][i] })), converts: [{ kind: "nobody", hp: 0.5 }, { kind: "mouse" }, { kind: "bellringer", hp: 0.5 }, null] });
  assert.ok(odd.allies.every((a) => a.hp === undefined), "nonsense is whole");
  assert.deepEqual(odd.converts, [{ kind: "mouse", hp: 1 }], "a creature there is none of, and a boss, are dropped; one without health is whole");
  const g2 = next(odd, 6);
  assert.ok(g2.allies.every((a) => a.hp === a.maxHp));
});

/* -------------------------------------------------------------------------------------- the row -- */
test("the save stays far under the row's limit: eight characters with full armies, every level won, and the priest's ten converts", () => {
  const ids = Object.values(cfg.wizards).map((w) => w.id), levels = cfg.levels.map((l) => l.n), kinds = Object.keys(cfg.allies.kinds);
  const runOf = (wizard) => {
    const r = newRun(123456 + wizard); r.wizard = wizard; r.reached = Math.max(...levels); r.won = [...levels, 901, 902, 903, 904, 905]; r.bosses = [901, 902, 903, 904, 905];
    r.best = Object.fromEntries(r.won.map((n) => [n, { acc: 0.9234567891234567, time: 123.45678901234 }]));
    r.picked = r.won.map((n, i) => [n, Object.keys(cfg.cards.list)[i % Object.keys(cfg.cards.list).length]]);
    r.cards = Object.fromEntries(Object.keys(cfg.cards.list).map((id) => [id, 3]));
    r.recruited = Object.fromEntries(levels.filter((n) => n % 5 === 0).map((n) => [n, 5]));
    r.allies = Array.from({ length: cfg.recruit.party }, (_, i) => ({ id: "a" + (i + 1), kind: kinds[i % kinds.length], name: "Vinzenz", power: 1.1, paid: true, hp: 0.123 }));
    r.gold = 999999; r.spent = 999999; r.xp = { level: 99, have: 12345 }; r.began = Date.now(); r.at = Date.now(); r.falls = 9999;
    if (cfg.wizards[wizard].priest) r.converts = Array.from({ length: cfg.priest.most }, (_, i) => ({ kind: ["scarecrow", "mouse", "crow"][i % 3], hp: 0.123, golden: true }));
    return r;
  };
  const one = (id, n) => ({ v: 1, chars: { [id]: runOf(n) }, current: id, won: [], began: 0, at: 0 });
  const store = Object.entries(cfg.wizards).map(([n, w]) => one(w.id, +n)).reduce((a, b) => mergeStores(a, b));
  assert.deepEqual(Object.keys(store.chars).sort(), [...ids].sort());
  assert.equal(store.chars.priest.converts.length, cfg.priest.most);
  const bytes = Buffer.byteLength(JSON.stringify(store)), priest = Buffer.byteLength(JSON.stringify(store.chars.priest));
  const without = Buffer.byteLength(JSON.stringify({ ...store.chars.priest, converts: undefined, allies: store.chars.priest.allies.map(({ hp, ...a }) => a) }));
  console.log(`  the whole store ${bytes} bytes of ${ROW}; the priest's run ${priest}, of which health and converts ${priest - without}`);
  assert.ok(bytes < ROW / 2, `${bytes} bytes, under half the limit`);
  assert.ok(priest - without < 1200, `health and converts add ${priest - without} bytes to his run`);
});

/* ------------------------------------------------------------------------------------------ the page -- */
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
const OPTS = { campaign: "vienna", control: "piano", difficulty: "normal", fire: "each", zoom: 1, taught: { r: true, l: true }, moves: { r: "b", l: "c" }, fireSet: 2 };
// the priest, level 4 open: three soldiers and three converts, each as hurt as a level left them
export function priestStore() {
  const r = newRun(77); r.wizard = PRIEST; r.reached = 4; r.won = [1, 2, 3]; r.xp = { level: 4, have: 0 }; r.began = 1; r.at = 2;
  r.allies = [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1, hp: 0.6 }, { id: "a2", kind: "archer", name: "Ferdl", power: 1.1, hp: 0.35 }, { id: "a3", kind: "knight", name: "Poldi", power: 1.1 }];
  r.nextAlly = 4;
  r.converts = [{ kind: "mouse", hp: 0.5 }, { kind: "hedgehog", hp: 0.3 }, { kind: "crow", hp: 0.8 }];
  return { v: 1, chars: { priest: r }, current: "priest", won: r.won.map((n) => "priest:" + n), began: 1, at: 2 };
}
// what the corner list says: each soldier's bar, and the converts' line with a bar each
const CORNER = () => {
  const f = document.getElementById("friends"), cv = f.querySelector(".fr.cv");
  return {
    soldiers: [...f.querySelectorAll(".fr:not(.cv)")].map((el) => ({ name: el.querySelector("em")?.textContent, width: parseFloat(el.querySelector("u").style.width), weak: el.classList.contains("weak") })),
    converts: cv && { says: cv.querySelector("em").textContent, bars: [...cv.querySelectorAll(".cvp u")].map((u) => parseFloat(u.style.height)), border: getComputedStyle(cv).borderColor },
    chip: getComputedStyle(f.querySelector(".fr:not(.cv)")).borderColor,
    box: (() => { const b = f.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) }; })(),
  };
};

test("E2E: carried converts and wounded soldiers in the corner list at the start of a level, and again after a level change (desk and phone)", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const phone of [false, true]) {
      const tag = phone ? "phone" : "desk";
      const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: phone, hasTouch: phone });
      await ctx.addInitScript(({ o, st }) => { try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("vad-analytics", "off"); localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)); localStorage.setItem("vienna-after-dark-run-chars", JSON.stringify(st)); } catch { /* */ } }, { o: OPTS, st: priestStore() });
      const page = await ctx.newPage(), errors = [];
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
      await page.goto(url);
      await page.waitForFunction(() => window.__vad && __vad.ready && __vad.G.screen === "title", null, { timeout: 30000 });
      assert.equal(await page.evaluate(() => __vad.run.wizard), PRIEST, `${tag}: the priest's run`);
      const begin = async (n) => {
        await page.evaluate((n) => __vad.play(n, { chest: false }), n);
        await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n && document.querySelector("#friends .fr.cv"), n, { timeout: 15000 });
        return page.evaluate(CORNER);
      };
      const store = () => page.evaluate(() => JSON.parse(localStorage.getItem("vienna-after-dark-run-chars")).chars.priest);
      const two = (v) => (v == null ? null : Math.round(v * 100) / 100);
      // a level left half way changes nothing: hurt in it, and quit
      await begin(4);
      await page.evaluate(() => { const g = __vad.G.game; for (const a of g.allies) a.hp = a.maxHp * 0.05; });
      await page.waitForTimeout(200);
      await page.evaluate(() => __vad.toTitle());
      const quit = await store();
      assert.deepEqual([quit.allies.map((a) => two(a.hp)), quit.converts.map((c) => two(c.hp))], [[0.6, 0.35, null], [0.5, 0.3, 0.8]], `${tag}: quitting writes nothing`);
      const first = await begin(4);
      await page.evaluate(() => { __vad.G.frozen = true; });      // (held still: what is measured is what it began with)
      assert.deepEqual(first.soldiers.map((s) => [s.name, Math.round(s.width)]), [["Anton", 60], ["Ferdl", 35], ["Poldi", 100]], `${tag}: each soldier as the last level left him`);
      assert.equal(first.soldiers[1].weak, true, `${tag}: the badly hurt one is marked`);
      assert.equal(first.converts.says, "3 converted", `${tag}: the converts came along`);
      assert.deepEqual(first.converts.bars.map(Math.round), [50, 30, 80], `${tag}: each with the health it had`);
      assert.equal(first.converts.border, first.chip, `${tag}: in the soldiers' green`);
      assert.ok(first.box.bottom < (phone ? 844 : 900) * 0.6 && first.box.right < (phone ? 390 : 1440), `${tag}: in its corner (${JSON.stringify(first.box)})`);
      // drawn in the street on his side, in his side's green
      await page.waitForFunction(() => { const g = __vad.G.game; return g.allies.filter((a) => a.convert).every((a) => __vad.G.art.toyLook(a.id)); }, null, { timeout: 10000 });
      const drawn = await page.evaluate(() => __vad.G.game.allies.filter((a) => a.convert).map((a) => ({ kind: a.kind, actor: !!__vad.G.stage.actors.get(a.id)?.convert, team: __vad.G.art.toyLook(a.id).team })));
      assert.deepEqual(drawn.map((d) => d.kind), ["mouse", "hedgehog", "crow"]);
      assert.ok(drawn.every((d) => d.actor && d.team), `${tag}: painted for his side (${JSON.stringify(drawn)})`);
      // the level ends: what is left of his side is written, and the next level begins with it
      await page.evaluate(() => { const g = __vad.G.game; __vad.G.frozen = false; g.safe = 1e9; const a1 = g.allies.find((a) => a.id === "a1"), m = g.allies.find((a) => a.kind === "mouse"); a1.hp = a1.maxHp * 0.3; m.hp = m.maxHp * 0.2; g.phase = "won"; g.phaseT = 0; });
      await page.waitForSelector("#result.show", { timeout: 10000 });
      const kept = await store();
      assert.deepEqual(kept.allies.map((a) => two(a.hp)), [0.3, 0.35, null], `${tag}: the soldiers' health is in the save`);
      assert.deepEqual(kept.converts.map((c) => [c.kind, two(c.hp)]), [["mouse", 0.2], ["hedgehog", 0.3], ["crow", 0.8]], `${tag}: and the converts`);
      const second = await begin(5);
      assert.deepEqual(second.soldiers.map((s) => Math.round(s.width)), [30, 35, 100], `${tag}: level 5 begins as 4 ended`);
      assert.deepEqual(second.converts.bars.map(Math.round), [20, 30, 80], `${tag}: the converts too`);
      await page.evaluate(() => __vad.toTitle());
      assert.deepEqual(errors, [], `${tag}: no console errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
