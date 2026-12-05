// Soldiers bought in the shop get dearer with each one, as the potions do (Lionel, 2026-12-05: "The soldiers should
// also go up in price as you buy more of them, just like the potions"). Checked here:
//   - every soldier on the barracks shelf rises by the potions' own step (15% a buy) from its first price;
//   - each kind counts its own: buying swordsmen leaves the archer's price where it was;
//   - a soldier who joins at a recruitment (free) does not raise the price, only a bought one does;
//   - the potions are as they were.
import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../web/js/config.js";
import { newRun, buy, priceOf, thing } from "../web/js/campaign.js";

const UNITS = Object.entries(CONFIG.shop.barracks).filter(([, t]) => t.unit).map(([id]) => id);
const rich = () => { const r = newRun(7); r.gold = 1e9; r.won = Array.from({ length: 30 }, (_, i) => i + 1); return r; };

test("every soldier rises by the potions' step with each one bought", () => {
  const step = CONFIG.shop.items.health.more;
  assert.ok(step > 1, "the potions do rise");
  assert.ok(UNITS.length >= 5, "the barracks sell soldiers");
  for (const id of UNITS) {
    const t = thing(CONFIG, id), r = rich(), seen = [];
    assert.equal(t.more, step, `${id}: rises as the potions do`);
    for (let i = 0; i < 4; i++) { seen.push(priceOf(CONFIG, r, id)); assert.ok(buy(CONFIG, r, id), `${id}: bought ${i + 1}`); }
    assert.deepEqual(seen, [0, 1, 2, 3].map((k) => Math.round(t.price * Math.pow(step, k))), `${id}: ${seen.join(", ")}`);
    assert.ok(seen[3] > seen[0], `${id}: the fourth costs more than the first`);
  }
});

test("each kind counts its own", () => {
  const r = rich();
  for (let i = 0; i < 3; i++) buy(CONFIG, r, "swordsman");
  assert.equal(priceOf(CONFIG, r, "archer"), thing(CONFIG, "archer").price, "the archer is still at his first price");
  assert.equal(priceOf(CONFIG, r, "swordsman"), Math.round(thing(CONFIG, "swordsman").price * Math.pow(1.15, 3)));
});

test("a soldier who joins for free leaves the price where it was", () => {
  const r = rich(), before = priceOf(CONFIG, r, "swordsman");
  r.allies.push({ kind: "swordsman", hp: 10, maxHp: 10, paid: false });      // as a recruitment adds one
  assert.equal(priceOf(CONFIG, r, "swordsman"), before);
});

test("the potions are as they were", () => {
  for (const [id, price, more] of [["mana", 30, 1.15], ["health", 38, 1.15], ["grenade", 34, 1.15]]) {
    const t = thing(CONFIG, id);
    assert.equal(t.price, price, id); assert.equal(t.more, more, id);
  }
});
