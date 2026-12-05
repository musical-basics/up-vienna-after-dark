// No card has a last level (Lionel, 2026-12-04: "we shouldn't have any limits on the number of upgrades that you can
// put to any particular card because otherwise it runs out of cards and then the game gets bugs out").
// What is checked here:
//   - every card's numbers at levels 1 to 40 (powers.js valueAt, the one place a card's lists are read): the list's own
//     within it; past it finite, going the list's way, a share under its ceiling, a time over its floor and above 0,
//     a count of things on the screen no more than its most; a made-up card with plain lists (as the soldier cards
//     another branch adds) goes on with no word of its own in config.js;
//   - what the cards come to in a fight (powersOf), one card at a time and all of them at once, up to level 40: no NaN,
//     no Infinity, the shield never takes a whole blow, a slow never freezes, nothing comes back at once;
//   - the offer: three different cards for 200 levels in a row, with soldiers and without, with grenades and without,
//     one of them a way to hit harder, the soldiers' cards only with soldiers, the grenades' only with grenades and one
//     at most; a pick past a card's old last level raises it; a run kept from
//     when the cards ran out (an empty deal saved) is dealt again;
//   - saves: an old save loads as it was; card levels past the old last ones survive the browser's copy, the server's
//     copy and revive;
//   - a fight with one card taken 30 times, and every card at 30 at once, by the real rules: nothing breaks, the
//     shield still lets something through, no more than 8 stars at once;
//   - from level 51 on every creature has more health again (config grow.deep, since a deck now goes on growing):
//     levels 1 to 50 and the boss stops as they were, the bosses of 60 and 70 their numbers times the same;
//   - the cards screen (desk 1440x900, phone 390x844) shows a card's level as a word and a number ("Level 12"), inside
//     the card; a level-12 card can be taken; the kit shows 12; a deal of none, one or two cards never leaves him stuck.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { valueAt, mostOf, levelOfCard, powersOf, words } from "../web/js/powers.js";
import { newRun, offer, pick, revive } from "../web/js/campaign.js";
import { createSaves, charsOf } from "../web/js/saves.js";
import { CAMPAIGNS } from "../web/js/elise.js";
import * as core from "../web/js/core.js";
import { loadVienna } from "../tools/level_balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");
const L = CONFIG.cards.list, IDS = Object.keys(L);
const lists = (K) => Object.entries(K).filter(([, v]) => Array.isArray(v));
const shareKey = (K, key) => Object.values(K).some((s) => typeof s === "string" && s.includes("{" + key + "%}"));
const fin = (x) => typeof x === "number" && Number.isFinite(x);

/* ------------------------------------------------------------------------------- the numbers -- */
// a card's numbers 1..40: the list's within it, then on in the list's direction, never past its limit
function checkCard(cfg, id) {
  const K = cfg.cards.list[id];
  for (const [key, v] of lists(K)) {
    const hint = K.grow && K.grow[key], len = v.length, dir = Math.sign(v[len - 1] - v[0]) || Math.sign(v[len - 1] - v[len - 2]);
    const at = Array.from({ length: 40 }, (_, i) => valueAt(cfg, id, key, i + 1));
    for (let n = 1; n <= len; n++) assert.equal(at[n - 1], v[n - 1], `${id}.${key} at ${n}: the list's own`);
    for (let n = 1; n <= 40; n++) assert.ok(fin(at[n - 1]), `${id}.${key} at ${n} is a number (${at[n - 1]})`);
    for (let n = len + 1; n <= 40; n++) {
      const a = at[n - 2], b = at[n - 1];
      if (dir > 0) assert.ok(b >= a, `${id}.${key}: never less at ${n} (${a} then ${b})`);
      else if (dir < 0) assert.ok(b <= a && b > 0, `${id}.${key}: never more at ${n}, and above 0 (${a} then ${b})`);
      else assert.equal(b, a, `${id}.${key}: a list that stays, stays`);
    }
    if (hint === "stay") for (let n = len; n <= 40; n++) assert.equal(at[n - 1], v[len - 1], `${id}.${key} stays at ${v[len - 1]}`);
    if (typeof hint === "number") {
      if (dir > 0) for (const x of at) assert.ok(x < hint, `${id}.${key} never reaches its ceiling ${hint} (${x})`);
      if (dir < 0) for (const x of at) assert.ok(x > hint, `${id}.${key} never reaches its floor ${hint} (${x})`);
      assert.ok(Math.abs(at[39] - at[len - 1]) > 0, `${id}.${key}: it does go on past the list`);
    }
    if (hint && hint.most != null) for (const x of at) assert.ok(dir > 0 ? x <= hint.most : x >= hint.most, `${id}.${key}: no more than ${hint.most} (${x})`);
    // (a share with a { step } goes on as an amount, a boost with no ceiling: "your soldiers hit {share%} harder")
    if (shareKey(K, key) && dir > 0 && v[len - 1] < 1 && !(hint && hint.step)) for (const x of at) assert.ok(x < 1, `${id}.${key} is a share: under all of it (${x})`);
    if (hint && hint.step) for (let n = len + 1; n <= 40; n++) assert.ok(Math.abs(at[n - 1] - at[n - 2] - hint.step) < 1e-6, `${id}.${key}: on by ${hint.step} a level at ${n} (${at[n - 2]} then ${at[n - 1]})`);
    if (v.every(Number.isInteger) && !(typeof hint === "number") && dir >= 0) for (const x of at) assert.ok(Number.isInteger(x), `${id}.${key}: a whole number stays whole (${x})`);
  }
  // its words at every level: numbers, no holes
  for (const spell of [null, ...Object.keys(cfg.spells)]) for (let n = 1; n <= 40; n++) {
    const s = words(cfg, id, n, "fireballs", spell);
    assert.ok(!/NaN|undefined|Infinity|\{|\}/.test(s), `${id} at ${n}: "${s}"`);
    assert.ok(!/\d\.\d{3}/.test(s), `${id} at ${n}: two decimals at most ("${s}")`);
  }
}

test("every card's numbers go on past its list: finite, the list's way, under a ceiling or over a floor, never there", () => {
  for (const id of IDS) checkCard(CONFIG, id);
  // the limits named in config.js are the ones chosen, and each is on the far side of its list's last number
  for (const id of IDS) for (const [key, hint] of Object.entries(L[id].grow || {})) {
    assert.ok(Array.isArray(L[id][key]), `${id}.grow.${key} names a list`);
    if (typeof hint === "number") { const v = L[id][key], last = v[v.length - 1], dir = Math.sign(last - v[0]); assert.ok(dir > 0 ? hint > last : hint < last, `${id}.${key}: ${hint} is beyond ${last}`); }
  }
  // a few by hand
  assert.equal(valueAt(CONFIG, "force", "damage", 6), 6);
  assert.equal(valueAt(CONFIG, "force", "damage", 30), 30);
  assert.equal(valueAt(CONFIG, "health", "hp", 7), 140);
  assert.equal(valueAt(CONFIG, "magnet", "near", 30), 2000, "the whole screen stays the whole screen");
  assert.equal(valueAt(CONFIG, "star", "n", 40), 8, "no more than 8 stars at once");
  assert.ok(valueAt(CONFIG, "star", "damage", 30) > 6 + 26 * 0.5, "and each hits harder instead");
  assert.equal(valueAt(CONFIG, "red", "time", 30), 3, "a number that is no list is the same at every level");
  assert.equal(words(CONFIG, "force", 12), "Every bolt hits 12 harder");
  assert.equal(words(CONFIG, "force", 12, "hymns", "hymn"), "Every note turns 12 more, and heals more in a boss fight");
  assert.match(words(CONFIG, "shield", 30), /^The shield takes 4\d% more of every blow$/);
});

test("a new card with plain lists (no word of its own in config.js) goes on as well: amounts by their step, a share toward a ceiling", () => {
  const cfg = structuredClone(CONFIG);
  cfg.cards.list.drill = { name: "Drilled soldiers", kind: "friend", says: "Soldiers hit {damage} harder", damage: [1, 2, 3], allies: true };
  cfg.cards.list.mail = { name: "Mail shirts", kind: "friend", says: "Soldiers have {hp%} more health", hp: [0.1, 0.2, 0.3], allies: true };
  cfg.cards.list.drums = { name: "Drums", kind: "friend", says: "Soldiers strike every {every} seconds", every: [2, 1.8, 1.6], allies: true };
  for (const id of ["drill", "mail", "drums"]) checkCard(cfg, id);
  assert.equal(valueAt(cfg, "drill", "damage", 10), 10);
  assert.ok(valueAt(cfg, "mail", "hp", 40) < 0.65, "a share goes halfway from its last to all of it, never there");
  assert.ok(valueAt(cfg, "drums", "every", 40) > 0.8, "a time that falls goes to half its last, never there");
  const r = newRun(9), seen = new Set();
  r.allies.push({ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 });
  for (let n = 1; n <= 120; n++) { const o = offer(cfg, r, n); assert.equal(new Set(o).size, 3); for (const id of o) seen.add(id); r.todo = ["cards:" + n]; pick(cfg, r, n, o.find((id) => ["drill", "mail", "drums"].includes(id)) || o[0]); }
  for (const id of ["drill", "mail", "drums"]) { assert.ok(seen.has(id), `${id} is offered`); assert.ok(r.cards[id] > 3, `and taken past its list (${r.cards[id]})`); }
});

// every number in what the cards come to
function numbers(o, where, out = []) {
  for (const [k, v] of Object.entries(o)) {
    if (["cards", "body", "S", "ghosts"].includes(k)) continue;
    if (typeof v === "number") out.push([`${where}.${k}`, v]);
    else if (v && typeof v === "object") numbers(v, `${where}.${k}`, out);
  }
  return out;
}
test("what the cards come to in a fight, every card from 1 to 40 and all of them at once: finite, no whole shield, no frozen foe", () => {
  const kits = [];
  for (let n = 1; n <= 40; n++) { for (const id of IDS) kits.push({ [id]: n }); kits.push(Object.fromEntries(IDS.map((id) => [id, n]))); }
  for (const cards of kits) for (const wizard of Object.keys(CONFIG.wizards)) {
    const P = powersOf(CONFIG, cards, 0, null, +wizard, {}), tag = `${JSON.stringify(cards).slice(0, 40)} wizard ${wizard}`;
    for (const [k, v] of numbers(P, "P")) assert.ok(fin(v), `${tag}: ${k} = ${v}`);
    assert.ok(P.shield <= 0.85, `${tag}: the shield takes no more than 85% (${P.shield})`);
    if (P.blue) assert.ok(P.blue.slow < 0.75, `${tag}: a slow never freezes (${P.blue.slow})`);
    if (P.splash) assert.ok(P.splash.share < 0.9 && P.splash.radius < 260, `${tag}: splash ${P.splash.share} ${P.splash.radius}`);
    assert.ok(P.sword.every >= 0.4 && P.healEvery >= 1, `${tag}: sword ${P.sword.every}, heal ${P.healEvery}`);
    for (const f of ["bird", "star", "cloud", "cat"]) if (P[f]) assert.ok(P[f].every > 0.5 && P[f].damage > 0, `${tag}: ${f} every ${P[f].every}`);
    if (P.star) assert.ok(P.star.n <= 8 && Number.isInteger(P.star.n), `${tag}: ${P.star.n} stars`);
    if (P.cloud) assert.ok(P.cloud.n <= 5 && Number.isInteger(P.cloud.n), `${tag}: lightning on ${P.cloud.n}`);
    if (P.purple) assert.ok(P.purple.most <= 6, `${tag}: ${P.purple.most} marks`);
    assert.ok(P.range < CONFIG.wizard.range * 1.6, `${tag}: reach ${P.range}`);
  }
  // with every shop upgrade as well, the shield still stops at 85%
  const P = powersOf(CONFIG, { shield: 40 }, 3, null, 1, { shield: 3, sword: 3, staff: 3 });
  assert.equal(P.shield, 0.85);
});

/* --------------------------------------------------------------------------------- the offer -- */
test("three different cards for 200 levels in a row, with soldiers and without, with grenades and without; every card taken many times", () => {
  for (const soldiers of [0, 3]) for (const nades of [0, 2]) for (const how of ["first", "turns", "least", "same"]) {
    const r = newRun(5);
    for (let i = 0; i < soldiers; i++) r.allies.push({ id: "a" + i, kind: "swordsman", name: "S" + i, power: 1.1 });
    r.bag.grenade = nades;
    let fav = null;
    for (let n = 1; n <= 200; n++) {
      const o = offer(CONFIG, r, n);
      assert.equal(o.length, 3, `level ${n} (${soldiers} soldiers, ${how}): three cards`);
      assert.equal(new Set(o).size, 3, `level ${n}: three different ones`);
      assert.ok(o.some((id) => /fire|friend/.test(L[id].kind) && !L[id].allies), `level ${n}: one is a way to hit harder`);
      if (!soldiers) assert.ok(!o.some((id) => L[id].allies), `level ${n}: no soldiers, no soldiers' card`);
      if (!nades) assert.ok(!o.some((id) => L[id].grenades), `level ${n}: no grenades, no grenades' card`);
      assert.ok(o.filter((id) => L[id].grenades).length <= 1, `level ${n}: one grenade card at most`);
      assert.deepEqual(offer(CONFIG, r, n), o, "the same deal on a reload");
      const lvOf = (id) => levelOfCard(CONFIG, r.cards, id);
      const id = how === "first" ? o[0] : how === "turns" ? o[n % 3] : how === "least" ? [...o].sort((a, b) => lvOf(a) - lvOf(b))[0] : (fav = fav && o.includes(fav) ? fav : o[0]);
      const was = levelOfCard(CONFIG, r.cards, id);
      r.todo = ["cards:" + n];
      assert.ok(pick(CONFIG, r, n, id), `level ${n}: ${id} is taken`);
      assert.equal(r.cards[id], was + 1, `level ${n}: ${id} from ${was} to ${was + 1}`);
    }
    const open = IDS.filter((id) => (!L[id].allies || soldiers) && (!L[id].grenades || nades)), tag = `${how}, ${soldiers} soldiers, ${nades} grenades`;
    assert.equal(Object.values(r.cards).reduce((a, b) => a + b, 0), 200, "a card for every level");
    if (how !== "same") for (const id of open) assert.ok(r.cards[id] >= 2, `${tag}: ${id} taken ${r.cards[id]} times`);
    if (how === "least") for (const id of open) assert.ok(r.cards[id] > mostOf(CONFIG, id) && r.cards[id] >= 8, `${tag}: ${id} taken ${r.cards[id]} times, past its old last level`);
    if (how === "same") assert.ok(Math.max(...Object.values(r.cards)) >= 15, `one card taken whenever it comes, far past any old last level (${Math.max(...Object.values(r.cards))})`);
  }
});

test("a pick past a card's old last level raises it; levels kept past the old ones count", () => {
  const r = newRun(3);
  r.cards = { force: 5, shield: 4, magnet: 3 };
  for (const [n, id, to] of [[10, "force", 6], [11, "force", 7], [12, "shield", 5], [13, "magnet", 4]]) {
    r.offers[n] = [id, "reach", "health"]; r.todo = ["cards:" + n];
    assert.ok(pick(CONFIG, r, n, id));
    assert.equal(r.cards[id], to);
  }
  assert.equal(levelOfCard(CONFIG, { force: 12 }, "force"), 12, "no longer clamped to 5");
  assert.equal(powersOf(CONFIG, { force: 12 }).damage, CONFIG.fireball.damage + 12);
  assert.equal(levelOfCard(CONFIG, { nothing: 4 }, "nothing"), 0);
  assert.equal(levelOfCard(CONFIG, { force: -2 }, "force"), 0);
});

test("a run kept from when the cards ran out (an empty or short deal saved, the card still to choose) is dealt three", () => {
  const r = newRun(5);
  for (const id of IDS) if (!L[id].allies) r.cards[id] = mostOf(CONFIG, id);
  r.offers = { 66: [], 67: ["force"] }; r.todo = ["cards:66"];
  const back = revive(JSON.parse(JSON.stringify(r)), CONFIG);
  const o = offer(CONFIG, back, 66);
  assert.equal(o.length, 3); assert.equal(new Set(o).size, 3);
  assert.ok(pick(CONFIG, back, 66, o[0]));
  assert.equal(back.cards[o[0]], mostOf(CONFIG, o[0]) + 1, "past its old last level");
  assert.equal(offer(CONFIG, back, 67).length, 3, "a short deal too");
});

/* ------------------------------------------------------------------------------------- saves -- */
test("an old save loads as it was: its cards, and what they come to", () => {
  const all = Object.fromEntries(IDS.map((id) => [id, mostOf(CONFIG, id)]));
  for (const cards of [{}, { force: 2, red: 1 }, all]) {
    const r = { ...newRun(42), won: [1, 2, 3], reached: 4, cards: { ...cards }, offers: { 3: ["force", "reach", "health"] }, todo: ["cards:3"] };
    const back = revive(JSON.parse(JSON.stringify(r)), CONFIG);
    assert.deepEqual(back.cards, cards);
    assert.deepEqual(back.offers[3], ["force", "reach", "health"], "a deal of three that was kept stays");
  }
  // every card at its old last level: what the old rule made of it, number by number
  const P = powersOf(CONFIG, all);
  assert.equal(P.damage, 10); assert.equal(P.shield, 0.7); assert.equal(P.range, CONFIG.wizard.range * 1.42);
  assert.deepEqual(P.star, { n: 5, damage: 6, every: 10, radius: 60 });
  assert.deepEqual(P.cloud && [P.cloud.n, P.cloud.damage, P.cloud.every], [2, 7, 5.2]);
  assert.deepEqual(P.sword, { damage: CONFIG.sword.damage + 9, every: 0.75 });
  assert.equal(P.healEvery, 2); assert.equal(P.heal, CONFIG.allies.heal + 18); assert.equal(P.near, 2000); assert.equal(P.sip, 0.8);
  assert.deepEqual(P.purple, { per: 2, most: 5, time: 5 });
  assert.deepEqual(P.blue, { slow: 0.54, time: 2.6 });
  for (const id of IDS) for (const [key, v] of lists(L[id])) for (let n = 1; n <= v.length; n++) assert.equal(valueAt(CONFIG, id, key, n), v[n - 1]);
});

function world(db = new Map()) {
  const store = new Map();
  const w = {
    db, store,
    storage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    account: { uid: "user_A", token: async () => "tok-user_A" },
    async fetch(url, opts) {
      const fn = url.split("/rpc/")[1], body = JSON.parse(opts.body), answer = (data) => ({ ok: true, status: 200, text: async () => JSON.stringify(data) });
      if (fn === "vad_saves_mine") { const out = {}; for (const [k, v] of db) { const [u, c] = k.split("|"); if (u === "user_A") out[c] = { run: v }; } return answer(out); }
      const k = `user_A|${body.p_campaign}`;
      db.set(k, JSON.parse(JSON.stringify(body.p_run)));                // the server keeps JSON (jsonb): no numbers of its own
      return answer({ kept: true, run: db.get(k) });
    },
  };
  w.saves = createSaves({ campaigns: CAMPAIGNS, account: w.account, storage: w.storage, fetch: (u, o) => w.fetch(u, o), url: "https://db.test", anon: "anon", wait: 5, retry: 30, ...charsOf(CONFIG.wizards) });
  return w;
}
test("card levels past the old last ones survive this browser's copy, the server's copy and revive", async () => {
  const cards = { force: 12, shield: 30, star: 41, magnet: 7, balm: 9 };
  const a = world();
  a.saves.setOwner("user_A");
  await a.saves.sync();
  a.saves.write("vienna", { ...newRun(42), won: [1, 2, 3, 4, 5], reached: 6, gold: 50, cards: { ...cards } });
  await new Promise((r) => setTimeout(r, 60));
  const here = revive(a.saves.read("vienna", 1), CONFIG);
  assert.deepEqual(here.cards, cards, "this browser's copy");
  const row = a.db.get("user_A|vienna"), srv = row.chars ? row.chars[row.current] : row;
  assert.deepEqual(srv.cards, cards, "the server's copy");
  // another browser, signed in to the same account: the server's run
  const b = world(a.db);
  b.saves.setOwner("user_A");
  await b.saves.sync();
  const there = revive(b.saves.read("vienna", 1), CONFIG);
  assert.deepEqual(there.cards, cards, "read back on another browser");
  assert.equal(powersOf(CONFIG, there.cards).damage, CONFIG.fireball.damage + 12);
});

/* --------------------------------------------------------------- a card taken 30 times, in a fight -- */
const CFG = loadVienna();
function fight(n, cards, allies = []) {
  const g = core.createGame({ cfg: CFG, level: n, seed: 3, cards, xp: { level: n, have: 0 }, allies: allies.map((a) => ({ ...a })) }), w = g.wizard, dt = 0.05;
  const out = { hurt: 0, through: 0, stars: 0, falls: 0, slowest: 0, bad: [] };
  let t = 0, next = 0;
  const scan = (o, where) => { for (const [k, v] of Object.entries(o)) if (typeof v === "number" && (Number.isNaN(v) || v === -Infinity || (v === Infinity && k !== "again"))) out.bad.push(`${where}.${k}=${v}`); };
  while (t < 90 && !/won|lost/.test(g.phase) && out.bad.length < 3) {
    if (t >= next) {
      next = t + 0.42;
      if (g.attack) { const P = g.phrases[g.attack.phrase]; for (const k of core.wants(P, g.attack)) { core.keyDown(g, P.notes[k]); core.keyUp(g, P.notes[k]); } }
      else {
        const e = g.allies.find((a) => a.hp > 0 && a.phrase && a.hp < a.maxHp * 0.8) || g.enemies.filter((o) => o.hp > 0 && o.phrase && !o.safe && core.onScreen(g, o) && core.inRange(g, o) && !core.spoken(g, o)).sort((a, b) => core.dist(g, a) - core.dist(g, b))[0];
        if (e) for (const m of core.firsts(g.phrases[e.phrase])) { core.keyDown(g, m); core.keyUp(g, m); }
      }
    }
    core.move(g, "right", !g.enemies.some((e) => e.hp > 0 && core.inRange(g, e)), "test");
    const t0 = performance.now(); core.step(g, dt); out.slowest = Math.max(out.slowest, performance.now() - t0); t += dt;
    scan(w, "wizard"); for (const e of g.enemies) scan(e, "enemy"); for (const a of g.allies) scan(a, "ally");
    for (const [k, f] of Object.entries(g.friends)) if (f && typeof f === "object") scan(f, "friend." + k);
    if (!(g.healT >= 0)) out.bad.push("healT " + g.healT);
    out.falls = Math.max(out.falls, g.falls.length);
    for (const ev of core.drain(g)) {
      if (ev.type === "hurt") { out.hurt++; if (ev.taken > 0) out.through++; }
      if (ev.type === "starfall") out.stars = Math.max(out.stars, ev.n);
    }
  }
  return { ...out, t, P: g.P };
}
test("from level 51 on every creature has more health again; 1 to 50 and the boss stops are as they were", () => {
  const D = CONFIG.grow.deep, hpOf = (cfg, n, kind) => { const g = core.createGame({ cfg, level: n, seed: 3 }); return core.spawnOne(g, { kind, at: 0, notes: [] }).maxHp; };
  const none = { ...CFG, grow: { ...CFG.grow, deep: null } };
  assert.ok(D && D.from === 51 && D.hp > 0 && D.hp <= 0.5, `the knob (${JSON.stringify(D)})`);
  for (const n of [1, 20, 50, 901, 902, 903, 904, 905]) {
    const L = CFG.levels.find((l) => l.n === n) || CFG.stops.find((l) => l.n === n);
    assert.equal(core.deepOf(CFG, L), 1, `level ${n}: as it was`);
    assert.equal(hpOf(CFG, n, "skeleton"), hpOf(none, n, "skeleton"), `level ${n}: a skeleton as he was`);
  }
  for (const n of [51, 60, 61, 70, 75, 76, 80, 90, 91, 100, 105, 106, 110, 115, 120]) {
    const L = CFG.levels.find((l) => l.n === n);
    assert.equal(core.deepOf(CFG, L), 1 + D.hp, `level ${n}`);
    assert.equal(hpOf(CFG, n, "skeleton"), Math.round(CONFIG.enemies.skeleton.hp * core.createGame({ cfg: CFG, level: n, seed: 3 }).more.hp * (1 + D.hp)), `level ${n}: a skeleton has ${D.hp * 100}% more`);
  }
  assert.equal(hpOf(CFG, 60, "ferryman"), Math.round(CFG.boss.ferryman.levels[60].hp * (1 + D.hp)), "the Ferryman of 60");
  assert.equal(hpOf(CFG, 70, "waiter"), Math.round(CFG.boss.waiter.levels[70].hp * (1 + D.hp)), "the Waiter of 70");
  assert.equal(hpOf(CFG, 80, "countess"), Math.round(CFG.boss.countess.levels[80].hp * (1 + D.hp)), "the Countess of 80");
  assert.equal(hpOf(CFG, 90, "quartet"), Math.round(CFG.boss.quartet.levels[90].hp * (1 + D.hp)), "the Quartet of 90");
  assert.equal(hpOf(CFG, 110, "tollknight"), Math.round(CONFIG.enemies.tollknight.hp * (1 + D.hp)), "the Toll Knight of 110");
  assert.equal(hpOf(CFG, 120, "serpent"), Math.round(CONFIG.enemies.serpent.hp * (1 + D.hp)), "the Lake Serpent of 120");
  assert.equal(hpOf(CFG, 100, "conductor"), Math.round(CFG.boss.conductor.levels[100].hp * (1 + D.hp)), "the Conductor of 100");
  assert.equal(hpOf(CFG, 905, "conductor"), CONFIG.enemies.conductor.hp, "the Conductor at his stop");
  assert.equal(hpOf(CFG, 902, "ferryman"), CONFIG.enemies.ferryman.hp, "the Ferryman at his stop");
  assert.equal(hpOf(CFG, 50, "snowmummy"), hpOf(none, 50, "snowmummy"), "the Snow Mummy of 50 as he was");
});

test("a card taken 30 times (each card, then every card at once), in a real fight: nothing breaks", () => {
  const army = [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.3 }, { id: "a2", kind: "archer", name: "Ferdl", power: 1.3 }];
  for (const [n, cards] of [...IDS.map((id) => [20, { [id]: 30 }]), [60, Object.fromEntries(IDS.map((id) => [id, 30]))], [60, { shield: 30, health: 30 }]]) {
    const tag = `level ${n}, ${Object.keys(cards).length > 2 ? "every card" : Object.keys(cards).join("+")} at 30`, r = fight(n, cards, army);
    assert.deepEqual(r.bad, [], `${tag}: no NaN, no Infinity`);
    assert.ok(r.through === r.hurt, `${tag}: every blow that lands takes something (${r.through} of ${r.hurt})`);
    assert.ok(r.falls <= 8 * 2 && r.stars <= 8, `${tag}: ${r.stars} stars a volley, ${r.falls} in the air at most`);
    assert.ok(r.slowest < 250, `${tag}: no step takes long (${r.slowest.toFixed(1)} ms)`);
  }
  assert.equal(fight(20, { star: 30 }).stars, 8, "starfall at 30: eight stars, no more");
  const tank = fight(60, { shield: 30, health: 30 });
  assert.ok(tank.hurt > 0 && tank.through === tank.hurt, `the heaviest shield still lets every blow through in part (${tank.hurt} blows)`);
});

/* --------------------------------------------------------------------------------- the screen -- */
function freePort() {
  return new Promise((resolve, reject) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }); s.on("error", reject); });
}
async function serve() {
  const port = await freePort(), child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" }), url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 80; i++) { try { if ((await fetch(url)).ok) return { child, url }; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 100)); }
  child.kill(); throw new Error("no server");
}
test("the cards screen: a level-12 card says Level 12 inside the card, desk and phone; it can be taken; no deal leaves him stuck", async () => {
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const { child, url } = await serve();
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const phone of [false, true]) {
      const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1440, height: 900 } });
      await ctx.addInitScript(() => { try { localStorage.setItem("vad-analytics", "off"); } catch { /* none */ } });
      const page = await ctx.newPage(), errors = [], tag = phone ? "phone" : "desk";
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
      await page.goto(url);
      await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
      await page.evaluate(() => { const r = __vad.run; r.reached = 13; r.won = Array.from({ length: 12 }, (_, i) => i + 1); r.cards = { force: 11, shield: 29, star: 40 }; r.offers = { 12: ["force", "shield", "star"] }; r.todo = ["cards:12"]; __vad.UI.openCards(12); });
      await page.waitForSelector("#cards.show");
      await page.waitForTimeout(700);                       // the cards are dealt
      const seen = await page.evaluate(() => [...document.querySelectorAll("#cd-row .card")].map((c) => {
        const b = c.getBoundingClientRect(), l = c.querySelector(".lvl"), lb = l.getBoundingClientRect(), cs = getComputedStyle(l);
        return { lvl: l.textContent, words: c.querySelector("p").textContent, inside: lb.left >= b.left && lb.right <= b.right && lb.top >= b.top && lb.bottom <= b.bottom, oneLine: lb.height < parseFloat(cs.fontSize) * 2.2, size: parseFloat(cs.fontSize), pips: c.querySelectorAll(".pips i").length, onScreen: b.right <= innerWidth + 1 && b.left >= -1 };
      }));
      assert.deepEqual(seen.map((s) => s.lvl), ["Level 12", "Level 30", "Level 41"], tag);
      assert.equal(seen[0].words, "Every bolt hits 12 harder", tag);
      assert.match(seen[1].words, /^The shield takes 4\d% more of every blow$/, tag);
      assert.equal(seen[2].words, `8 stars fall on them every ${String(Math.round(valueAt(CONFIG, "star", "every", 41) * 100) / 100)} seconds`, tag);
      for (const s of seen) {
        assert.ok(s.inside && s.oneLine && s.onScreen, `${tag}: ${s.lvl} inside its card, on one line, on the screen (${JSON.stringify(s)})`);
        assert.ok(s.size >= (phone ? 12 : 16), `${tag}: ${s.lvl} readable (${s.size}px)`);
        assert.equal(s.pips, 0, `${tag}: no pips "of" a last level`);
      }
      await page.evaluate(() => __vad.UI.take(0));
      const took = await page.evaluate(() => ({ force: __vad.run.cards.force, todo: __vad.run.todo, nav: [...document.querySelectorAll("#cd-nav button")].map((b) => b.disabled), kit: __vad.UI.kitRow(__vad.run.cards) }));
      assert.equal(took.force, 12, `${tag}: taken, force is level 12`);
      assert.deepEqual(took.nav, [false, false, false], `${tag}: the way on is open`);
      assert.match(took.kit, /<b>12<\/b>/, `${tag}: the kit says 12`);
      assert.match(took.kit, /<b>29<\/b>/, `${tag}: and 29 for the shield, not taken`);
      // a deal of none, one or two (it cannot happen now, but the screen must not keep him there)
      for (const n of [0, 1, 2]) {
        const lvl = 20 + n;
        const got = await page.evaluate(([n, lvl]) => {
          const C = __vad.CONFIG.cards, was = C.offer, r = __vad.run;
          C.offer = n; r.offers[lvl] = []; r.todo = ["cards:" + lvl];
          try { __vad.UI.openCards(lvl); } finally { C.offer = was; }
          return { cards: document.querySelectorAll("#cd-row .card").length, nav: [...document.querySelectorAll("#cd-nav button")].map((b) => b.disabled), todo: [...r.todo], ready: __vad.UI.cardsReady() };
        }, [n, lvl]);
        if (n === 0) {
          assert.equal(got.cards, 0, `${tag}: no card`);
          assert.deepEqual(got.nav, [false, false, false], `${tag}: no card, and the way on is open at once`);
          assert.ok(got.ready && !got.todo.includes("cards:" + lvl), `${tag}: the level counts as chosen`);
        } else {
          assert.equal(got.cards, Math.max(1, n), `${tag}: ${n} card(s)`);
          await page.waitForTimeout(450);
          const box = await page.evaluate(() => [...document.querySelectorAll("#cd-row .card")].every((c) => { const b = c.getBoundingClientRect(); return b.width > 100 && b.left >= -1 && b.right <= innerWidth + 1; }));
          assert.ok(box, `${tag}: ${n} card(s) on the screen, not squeezed`);
          await page.evaluate(() => { __vad.UI.take(2); __vad.UI.take(0); });
          const after = await page.evaluate(() => ({ nav: [...document.querySelectorAll("#cd-nav button")].map((b) => b.disabled) }));
          assert.deepEqual(after.nav, [false, false, false], `${tag}: one taken (a third that is not there is no harm), the way on is open`);
        }
      }
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    child.kill();
  }
});
