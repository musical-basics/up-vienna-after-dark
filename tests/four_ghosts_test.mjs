// Lionel, 2026-12-04: "let's also add in Chopin, Liszt, Rachmaninoff, and Bach ghosts but you can only have two ghosts
// active at one time and you set this in the shop". Each new ghost is won from a boss (40, 50, 60, 70) and does a thing
// of his own; two of the ghosts he has won come along into a level, picked on a bench in Kasimir Kreisel's shop; a run
// that is past their levels already is given them when it is read, with each one's screen once.
// Lionel, 2026-12-05: "when you switch out a composer it should just pick the first composer that you have, like the
// composer on the left side ... If you get a new composer like Chopin, it swaps out Beethoven first. Mozart becomes number
// one and Chopin becomes number two ... That way you don't have to actually choose which one comes out." The two places
// are a queue: one won or picked takes the second place, the first goes home, the second moves over to the left.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { QWERTY } from "../web/js/input.js";
import * as core from "../web/js/core.js";
import * as camp from "../web/js/campaign.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (f) => JSON.parse(fs.readFileSync(path.join(WEB, f), "utf8"));
const partials = read("attack/partials.json"), settings = settingsOf(read("data/settings.json"));
const VIENNA = compileLevels(CONFIG, read("data/levels.json"), partials, settings);
const ELISE = compileLevels(CONFIG, read("data/elise-levels.json"), partials, settings);
CONFIG.levels = VIENNA;

const NEW = ["chopin", "liszt", "bach", "rachmaninoff"], ALL = ["beethoven", "mozart", ...NEW];
const LEVEL = { chopin: 40, liszt: 50, bach: 60, rachmaninoff: 70 };
const copy = (o) => JSON.parse(JSON.stringify(o));
const won = (run, n) => camp.afterLevel(CONFIG, run, n, { won: true, xp: { ...run.xp }, allies: [], staff: 0, gold: { total: 10 }, accuracy: 0.9, time: 100 });
const step = (g, secs, f = null) => { for (let i = 0; i < Math.round(secs * 60); i++) { core.step(g, 1 / 60); const ev = core.drain(g); if (f) f(ev); } };

/* ------------------------------------------------------------ won from a boss -- */
test("each new ghost is won from the boss of his level, and only there", () => {
  assert.equal(CONFIG.along, 2, "two come along");
  for (const who of NEW) {
    const K = CONFIG.ghosts[who], L = VIENNA.find((l) => l.n === K.level);
    assert.equal(K.level, LEVEL[who], `${who}: level ${LEVEL[who]}`);
    assert.ok(L && L.boss, `${who}: level ${K.level} is a boss's`);
    assert.ok(K.name && K.short && K.says && K.does && K.tune, `${who}: his words`);
    assert.doesNotMatch(K.says + K.does + K.tune + K.name, /\u2014|\u2013/, `${who}: no dashes in his words`);
  }
  // a campaign won level by level: each comes after his own boss, his screen first, and nobody before
  const run = camp.newRun(3);
  for (let n = 1; n <= 75; n++) {
    const had = Object.keys(run.ghosts);
    won(run, n);
    const got = Object.keys(run.ghosts).filter((w) => !had.includes(w));
    const due = ALL.filter((w) => CONFIG.ghosts[w].level === n);
    assert.deepEqual(got, due, `level ${n}: ${got} won`);
    for (const who of got) assert.equal(run.todo[0], "ghost:" + who, `level ${n}: his screen first`);
    run.todo = [];
  }
  assert.deepEqual(Object.keys(run.ghosts).sort(), [...ALL].sort());
});

test("one just won comes along at once: a free place on the right, or the first goes home and the second moves over", () => {
  const run = camp.newRun(4);
  for (let n = 1; n <= 29; n++) won(run, n);
  assert.deepEqual(camp.along(CONFIG, run), ["beethoven"], "Beethoven, the first");
  won(run, 30);
  assert.deepEqual(camp.along(CONFIG, run), ["beethoven", "mozart"], "Mozart takes the free place, on the right");
  assert.equal(run.went, undefined, "nobody went home for him");
  for (let n = 31; n <= 40; n++) won(run, n);
  assert.ok(run.ghosts.chopin, "Chopin is his");
  assert.deepEqual(camp.along(CONFIG, run), ["mozart", "chopin"], "Chopin: Beethoven goes home, Mozart is number one, Chopin number two");
  assert.deepEqual(run.went, { chopin: "beethoven" }, "his screen can say who went home");
  won(run, 40);
  assert.deepEqual(camp.along(CONFIG, run), ["mozart", "chopin"], "40 won again: nobody new, nothing moves");
  // Lionel's own example: then Rachmaninoff (Liszt and Bach not won here)
  for (let n = 41; n <= 70; n++) if (n !== 50 && n !== 60) won(run, n);
  assert.deepEqual(camp.along(CONFIG, run), ["chopin", "rachmaninoff"], "Rachmaninoff: Mozart goes home, Chopin number one, Rachmaninoff number two");
  assert.equal(run.went.rachmaninoff, "mozart");
  assert.equal(run.todo[0], "ghost:rachmaninoff", "his screen first; nobody is asked anything");
  // a campaign won level by level: always the last two won
  const all = camp.newRun(9);
  const seen = [];
  for (let n = 1; n <= 75; n++) { won(all, n); seen.push(camp.along(CONFIG, all).join("+")); }
  assert.deepEqual([...new Set(seen)].filter(Boolean), ["beethoven", "beethoven+mozart", "mozart+chopin", "chopin+liszt", "liszt+bach", "bach+rachmaninoff"]);
  // his screen's words for each case (campaign-ui.js openGhost; in the page: the browser tests below)
  const ui = fs.readFileSync(path.join(WEB, "js/campaign-ui.js"), "utf8");
  assert.match(ui, /He comes along with you: \$\{S\(out\)\} goes home, \$\{S\(other\)\} moves over to the left, and \$\{K\.short\} takes the right\./);
  assert.match(ui, /He comes along with you, and so does /);
  assert.doesNotMatch(ui, /Who stays home|To take him instead/, "nobody is asked who stays home");
});

/* ------------------------------------------------------------------ their notes -- */
test("their summons: in each hand's range, on the keys the page draws and the letters play, clear of the other hand's keys", () => {
  // the keys drawn on the page, with either set of moving keys (config moves: b, c)
  const SETS = [CONFIG.moves.b, CONFIG.moves.c];
  const reach = Object.fromEntries(["r", "l"].map((h) => [h, [Math.max(...SETS.map((m) => m[h].keys[0])), Math.min(...SETS.map((m) => m[h].keys[1]))]]));
  const letters = new Set(Object.values(QWERTY));
  const firsts = { r: new Map(), l: new Map() };
  for (const L of VIENNA) for (const hand of ["r", "l"]) {
    const set = L.extras[hand];
    if (!set) continue;
    const H = CONFIG.hands[hand];
    const busy = new Set([H.menu, H.health, H.mana, H.grenade, ...SETS.flatMap((m) => Object.values(m[hand].move))]);
    for (const who of ALL) {
      const P = set["ghost:" + who];
      assert.ok(P, `level ${L.n} ${hand}: ${who}'s summon is there`);
      assert.equal(P.hand, hand);
      for (const n of P.notes) {
        assert.ok(n >= H.low && n <= H.high, `${who} ${hand}: ${n} is in the ${H.name.toLowerCase()}`);
        assert.ok(n >= reach[hand][0] && n <= reach[hand][1], `${who} ${hand}: ${n} is on the keys the page draws (${reach[hand]})`);
        assert.ok(letters.has(n - H.letters), `${who} ${hand}: ${n} is on a letter of the computer's keyboard`);
        assert.ok(!busy.has(n), `${who} ${hand}: ${n} is not a moving, menu or bag key`);
      }
      if (L.n === 75) firsts[hand].set(who, P.notes[0]);
    }
  }
  for (const hand of ["r", "l"]) {
    const f = [...firsts[hand].values()];
    assert.equal(new Set(f).size, f.length, `${hand}: no two ghosts begin on one note, so any two can come along: ${JSON.stringify(Object.fromEntries(firsts[hand]))}`);
  }
  // the bench's keys: one each, the same in either hand, none a ware's, a moving key, a menu key or middle C
  const picks = Object.values(camp.PICK_KEYS);
  assert.deepEqual(Object.keys(camp.PICK_KEYS).sort(), [...ALL].sort());
  assert.equal(new Set(picks).size, picks.length);
  for (const hand of ["r", "l"]) {
    const wares = new Set(Object.values(camp.shopKeys(CONFIG, hand)));
    const busy = new Set([camp.PRESS_NOTE, CONFIG.hands.r.menu, CONFIG.hands.l.menu, ...SETS.flatMap((m) => [...Object.values(m.r.move), ...Object.values(m.l.move)])]);
    for (const p of picks) { assert.ok(!wares.has(p), `${hand}: ${p} is no ware's`); assert.ok(!busy.has(p), `${hand}: ${p} moves nothing and is no menu key`); }
  }
});

/* ------------------------------------------------------------------ their powers -- */
// a street at level 30 with three enemies of 1000 on the screen and the rest far away; he is at half his health
function street(who, { n = 3, control = "mouse" } = {}) {
  const g = core.createGame({ cfg: CONFIG, level: 30, seed: 4, control, ghosts: { [who]: true } });
  step(g, 2);
  assert.equal(g.phase, "fight");
  const list = g.enemies.filter((e) => !e.K.boss);
  list.forEach((e, i) => { e.x = i < n ? g.wizard.x + 300 + i * 60 : g.wizard.x + 9000; e.z = 0.5; e.hp = e.maxHp = 1000; e.up = 0; e.y = 0; e.safe = false; });
  g.safe = 1e9; g.wizard.hp = g.wizard.maxHp * 0.5;
  return { g, foes: list.slice(0, n) };
}
const per = (g, who) => { const K = CONFIG.ghosts[who]; return Math.round(K.damage * (1 + K.grow * g.grow) * 10) / 10; };
function watch(g, secs) {
  const seen = { harm: {}, types: {} };
  step(g, secs, (ev) => { for (const e of ev) { seen.types[e.type] = (seen.types[e.type] || 0) + 1; if (e.type === "harm" && e.by === "ghost") seen.harm[e.enemy] = (seen.harm[e.enemy] || 0) + e.n; } });
  return seen;
}
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 0.6, `${what}: ${a} (expected ${b})`);

test("Chopin: the street at half speed for nine seconds, a little health every second, a sting for everybody", () => {
  const { g, foes } = street("chopin"), K = CONFIG.ghosts.chopin, hp0 = g.wizard.hp;
  assert.ok(core.useGhost(g, "chopin"));
  const a = watch(g, 3);
  assert.equal(g.rubato, 1 - K.slow, "the shots in the air fly at half speed");
  for (const e of foes) assert.ok(e.slowT > 0 && e.slow === K.slow, `${e.id} slowed: ${e.slow}`);
  const b = watch(g, K.stay);
  const all = { ...a.types }; for (const [k, v] of Object.entries(b.types)) all[k] = (all[k] || 0) + v;
  assert.equal(all.rubato, 1);
  assert.equal(all.nocturne, 9, "nine seconds, a heal each");
  near(g.wizard.hp - hp0, g.wizard.maxHp * K.heal * 9, "27% of his health back");
  for (const e of foes) near((a.harm[e.id] || 0) + (b.harm[e.id] || 0), 9 * per(g, "chopin"), `${e.id} stung nine times`);
  assert.equal(g.rubato, 1, "and then the street is at its own speed again");
  assert.equal(g.haunts.length, 0, "he is gone");
});

test("Liszt: sixteen little bells, each leaping on to two more", () => {
  const { g, foes } = street("liszt");
  assert.ok(core.useGhost(g, "liszt"));
  const s = watch(g, 8);
  assert.equal(s.types.campanella, 16);
  for (const e of foes) near(s.harm[e.id], 16 * per(g, "liszt"), `${e.id}: every bell rang on him`);
  // a lone one takes every bell once: 16 x 2.4 before the growth, more than Mozart's 30 and Beethoven's 25.6
  const one = street("liszt", { n: 1 });
  core.useGhost(one.g, "liszt");
  const t = watch(one.g, 8);
  near(t.harm[one.foes[0].id], 16 * per(one.g, "liszt"), "a lone enemy");
  assert.ok(16 * 2.4 > 5 * 6 && 16 * 2.4 > 8 * 3.2);
});

test("Bach: organ pipes in front of him stop the shots, hold the creatures back, and each voice hits them", () => {
  const { g, foes } = street("bach"), K = CONFIG.ghosts.bach;
  assert.ok(core.useGhost(g, "bach"));
  let wall = null;
  const xs = [];
  const s = { harm: {}, types: {} };
  step(g, K.stay + 1, (ev) => { for (const e of ev) { s.types[e.type] = (s.types[e.type] || 0) + 1; if (e.type === "organ") wall = e.x; if (e.type === "harm" && e.by === "ghost") s.harm[e.enemy] = (s.harm[e.enemy] || 0) + e.n; } if (wall != null) xs.push(Math.min(...foes.map((e) => e.x))); });
  assert.equal(s.types.organ, 1);
  assert.equal(s.types.voice, K.voices);
  assert.ok(wall > g.wizard.x, "the pipes rise between him and them");
  for (const e of foes) near(s.harm[e.id], K.voices * per(g, "bach"), `${e.id}: every voice hit him`);
  assert.ok(Math.min(...xs) >= wall + K.hold - 25, `nobody came through the pipes: ${Math.round(Math.min(...xs) - wall)} beyond them`);
  // a shot that comes at the pipes is gone
  const b = street("bach");
  core.useGhost(b.g, "bach");
  step(b.g, K.first + 0.1);
  const T = Object.values(CONFIG.enemies).find((k) => k.throw).throw;
  b.g.spells.push({ id: 99999, from: b.foes[0].id, x: b.g.wizard.x + K.ahead + 10, z: 0.5, dir: -1, went: 0, hit: 5, K: T });
  let gone = false;
  step(b.g, 0.2, (ev) => { if (ev.some((e) => e.type === "blocked" && e.spell === 99999)) gone = true; });
  assert.ok(gone, "a shot at the pipes is stopped");
  assert.ok(!b.g.spells.some((sp) => sp.id === 99999));
});

test("Rachmaninoff: three great bells, all on the strongest, the boss if there is one", () => {
  const { g, foes } = street("rachmaninoff");
  foes[1].hp = foes[1].maxHp = 1400;                 // the strongest on the screen
  assert.ok(core.useGhost(g, "rachmaninoff"));
  const s = watch(g, 6);
  assert.equal(s.types.bellstroke, 3);
  near(s.harm[foes[1].id], 3 * per(g, "rachmaninoff"), "all three into the strongest");
  assert.ok(!s.harm[foes[0].id] && !s.harm[foes[2].id], "and nobody else");
  // a boss on the screen takes them all, though another has more health; a boss takes boss.helped of them
  const b = street("rachmaninoff");
  const boss = core.spawnOne(b.g, { kind: "waiter", at: 0 }) || b.g.enemies[b.g.enemies.length - 1];
  assert.ok(boss.K.boss, "the Phantom Waiter is a boss");
  Object.assign(boss, { x: b.g.wizard.x + 420, z: 0.5, safe: false, hp: 500 });
  b.foes[1].hp = b.foes[1].maxHp = 1400;
  core.useGhost(b.g, "rachmaninoff");
  const t = watch(b.g, 6);
  near(t.harm[boss.id], Math.round(3 * Math.round(per(b.g, "rachmaninoff") * CONFIG.boss.helped * 10) / 10 * 10) / 10, "all three into the boss");
  assert.ok(!t.harm[b.foes[1].id], "none into the strongest of the others");
});

test("each is called by his own notes too, in either hand", () => {
  for (const who of NEW) {
    const { g } = street(who, { control: "piano" });
    for (const e of g.enemies) { e.x = g.wizard.x + 9000; e.phrase = null; }
    const P = g.phrases["ghost:" + who];
    let called = false;
    for (const n of P.notes) { core.keyDown(g, n); step(g, 0.05, (ev) => { if (ev.some((e) => e.type === "ghost" && e.who === who)) called = true; }); core.keyUp(g, n); step(g, 0.05, (ev) => { if (ev.some((e) => e.type === "ghost" && e.who === who)) called = true; }); }
    assert.ok(called, `${who} came when his notes were played`);
    assert.ok(g.ghosts[who].used, `${who} rests now`);
  }
});

/* ------------------------------------------------------------- two come along -- */
test("only the two who come along are in a level: their portraits, their notes", () => {
  const run = camp.newRun(5);
  for (let n = 1; n <= 75; n++) won(run, n);
  assert.deepEqual(camp.along(CONFIG, run), ["bach", "rachmaninoff"]);
  assert.equal(camp.takeAlong(CONFIG, run, "chopin"), "swap");
  assert.deepEqual(camp.alongOf(CONFIG, run), { rachmaninoff: true, chopin: true });
  const g = core.createGame({ cfg: CONFIG, level: 76, seed: 3, control: "piano", ghosts: camp.alongOf(CONFIG, run) });
  assert.deepEqual(Object.keys(g.ghosts), ["rachmaninoff", "chopin"], "in their order, not their levels': Rachmaninoff first, on the left");
  step(g, 2);
  for (const e of g.enemies) e.x = g.wizard.x + 9000;
  step(g, 0.1);
  assert.deepEqual(core.ghosts(g).map((o) => o.who), ["rachmaninoff", "chopin"], "the portraits, left to right");
  // Liszt's notes call nobody: he is at home
  const P = g.phrases["ghost:liszt"];
  let came = false;
  for (const n of P.notes) { core.keyDown(g, n); step(g, 0.05, (ev) => { if (ev.some((e) => e.type === "ghost")) came = true; }); core.keyUp(g, n); step(g, 0.05); }
  assert.equal(came, false, "a ghost at home does not come");
  assert.equal(g.haunts.length, 0);
  // the shop: the steps of one at home are his to keep (the shelf shows those of the two along: the bench test below)
  run.gold = 99999;
  assert.equal(camp.refused(CONFIG, run, "bach"), null);
  assert.ok(camp.buy(CONFIG, run, "liszt"));
  assert.equal(core.createGame({ cfg: CONFIG, level: 76, seed: 3, shop: run.shop, ghosts: { liszt: true } }).P.ghosts.liszt.damage, CONFIG.shop.upgrades.liszt.damage[0], "and they are his when he comes along");
});

test("the bench: a pick goes second and the first goes home, no question; the first picked goes second; a free place; a ghost not won", () => {
  const run = camp.newRun(6);
  for (let n = 1; n <= 55; n++) won(run, n);
  run.along = ["beethoven", "mozart"];                      // (as a run kept from before has them)
  const went = copy(run.went);
  assert.equal(camp.takeAlong(CONFIG, run, "chopin"), "swap", "both places taken: nobody is asked");
  assert.deepEqual(camp.along(CONFIG, run), ["mozart", "chopin"], "Beethoven goes home, Mozart moves over, Chopin second");
  assert.equal(camp.takeAlong(CONFIG, run, "mozart"), "moved", "the first, picked");
  assert.deepEqual(camp.along(CONFIG, run), ["chopin", "mozart"], "goes second: the bench can still put them in order");
  assert.equal(camp.takeAlong(CONFIG, run, "mozart"), "same", "the second, picked");
  assert.deepEqual(camp.along(CONFIG, run), ["chopin", "mozart"], "nothing changes");
  assert.equal(camp.takeAlong(CONFIG, run, "bach"), "ghost", "Bach is not won yet");
  assert.deepEqual(camp.along(CONFIG, run), ["chopin", "mozart"]);
  assert.equal(camp.takeAlong(CONFIG, run, "beethoven"), "swap", "one at home comes back the same way");
  assert.deepEqual(camp.along(CONFIG, run), ["mozart", "beethoven"]);
  assert.deepEqual(run.went, went, "a pick on the bench has no screen to say it");
  // a free place (a run from before that sent one home): he takes it, on the right, and nobody goes
  run.along = ["liszt"];
  assert.equal(camp.takeAlong(CONFIG, run, "chopin"), "along");
  assert.deepEqual(camp.along(CONFIG, run), ["liszt", "chopin"]);
  assert.equal(camp.takeAlong(CONFIG, run, "liszt"), "moved");
  assert.deepEqual(camp.along(CONFIG, run), ["chopin", "liszt"]);
  // read again, it is the same, in the same order
  assert.deepEqual(camp.revive(copy(run), CONFIG).along, ["chopin", "liszt"]);
});

/* ------------------------------------------------------------ a run from before -- */
// a run as one was saved before there were four more ghosts, shaped as Lionel's is: past level 75, Beethoven and Mozart
// with steps bought, cards, soldiers, a converted creature, the map turned to its sixth page
const OLD = () => ({
  v: 1, seed: 734213, wizard: 1, reached: 76, won: Array.from({ length: 75 }, (_, i) => i + 1),
  cards: { force: 6, reach: 3, splash: 4, red: 2, blue: 2, health: 3, mana: 2, sword: 3, shield: 2, magnet: 1, bird: 2, chorus: 2, hardy: 3 },
  offers: { 74: ["force", "splash", "hardy"], 75: ["reach", "bird", "chorus"] }, picked: [74, 75], staff: 4,
  allies: [
    { id: "a12", kind: "swordsman", name: "Vroni", power: 1.4, paid: true }, { id: "a15", kind: "archer", name: "Sepp", power: 1.3, hp: 0.62 },
    { id: "a21", kind: "knight", name: "Gretl", power: 1.5 }, { id: "a30", kind: "mage", name: "Toni", power: 1.2, paid: true },
  ],
  converts: [{ kind: "scarecrow", hp: 0.8 }],
  nextAlly: 31, fallen: 9, recruited: { 70: 2, 75: 1 }, gold: 3870, spent: 11240,
  shop: { staff: 4, sword: 3, shield: 2, purse: 2, chant: 1, heal: 2, beethoven: 3, mozart: 2, budget: 2 },
  bag: { mana: 3, health: 4, grenade: 2, revive: 1 }, bought: { staff: 4, sword: 3, shield: 2, purse: 2, chant: 1, heal: 2, beethoven: 3, mozart: 2, budget: 2, archer: 1, mage: 1 },
  ghosts: { beethoven: true, mozart: true }, xp: { level: 61, have: 140 },
  best: { 20: { acc: 0.94, time: 212 }, 30: { acc: 0.91, time: 240 }, 40: { acc: 0.88, time: 260 }, 50: { acc: 0.9, time: 251 }, 60: { acc: 0.86, time: 288 }, 70: { acc: 0.89, time: 301 }, 75: { acc: 0.92, time: 275 } },
  falls: 14, todo: [], began: 1764460800000, at: 1764806400000, mapPage: 6, played: 81234,
});

test("a run from before, past level 75: all four are given him, each screen once, in the order of their levels, and nothing is lost", () => {
  const old = OLD(), r = camp.revive(copy(old), CONFIG);
  assert.deepEqual(Object.keys(r.ghosts).sort(), [...ALL].sort(), "all six are his");
  assert.deepEqual(r.along, ["beethoven", "mozart"], "the two he had come along, as before: ghosts given on load do not push them home");
  assert.deepEqual(r.todo, NEW.map((w) => "ghost:" + w), "each one's screen, Chopin first");
  // nothing of the run is lost or changed but what it is given
  for (const [k, v] of Object.entries(old)) {
    if (k === "ghosts") { for (const w of Object.keys(v)) assert.equal(r.ghosts[w], true); continue; }
    if (k === "todo") continue;
    assert.deepEqual(r[k], v, `${k} is as it was`);
  }
  // his steps for Beethoven and Mozart are still his, and still on sale for them only
  assert.equal(r.shop.beethoven, 3); assert.equal(r.shop.mozart, 2);
  r.gold = 99999;
  assert.equal(camp.refused(CONFIG, r, "chopin"), null, "Chopin's steps are for sale");
  // read again (every page load does): nothing more, nothing twice
  const again = camp.revive(copy(r), CONFIG);
  assert.deepEqual(again, r, "a second reading changes nothing");
  // seen: once a screen is gone, it does not come back on the next load
  r.todo = r.todo.filter((t) => t !== "ghost:chopin");
  assert.deepEqual(camp.revive(copy(r), CONFIG).todo, ["ghost:liszt", "ghost:bach", "ghost:rachmaninoff"]);
  // with things to do after a level already: those wait behind the screens
  const busy = camp.revive({ ...OLD(), todo: ["cards:75"] }, CONFIG);
  assert.deepEqual(busy.todo, [...NEW.map((w) => "ghost:" + w), "cards:75"]);
});

test("a run from before, part way: only the ghosts of levels it has won; the Für Elise forest is left alone", () => {
  const mid = camp.revive({ ...OLD(), won: Array.from({ length: 52 }, (_, i) => i + 1), reached: 53 }, CONFIG);
  assert.deepEqual(Object.keys(mid.ghosts).sort(), ["beethoven", "chopin", "liszt", "mozart"]);
  assert.deepEqual(mid.todo, ["ghost:chopin", "ghost:liszt"]);
  // a level skipped (reached, not won) gives nothing: only what the run says it won
  const skipped = camp.revive({ ...OLD(), won: Array.from({ length: 75 }, (_, i) => i + 1).filter((n) => n !== 60) }, CONFIG);
  assert.ok(!skipped.ghosts.bach, "60 was never won");
  // only Beethoven, before Mozart: Chopin takes the free place
  const one = camp.revive({ ...OLD(), ghosts: { beethoven: true }, won: Array.from({ length: 45 }, (_, i) => i + 1).filter((n) => n !== 30), reached: 46 }, CONFIG);
  assert.deepEqual(one.along, ["beethoven", "chopin"]);
  // a free place and three owed: the first owed takes it, the others wait at home; nobody already along moves
  const free = camp.revive({ ...OLD(), along: ["mozart"] }, CONFIG);
  assert.deepEqual(free.along, ["mozart", "chopin"]);
  // two along in the order the old question left them (Liszt took Beethoven's place, the first): kept as they are,
  // Liszt first, on the left
  const asked = camp.revive({ ...OLD(), ghosts: Object.fromEntries(ALL.map((w) => [w, true])), along: ["liszt", "mozart"] }, CONFIG);
  assert.deepEqual(asked.along, ["liszt", "mozart"]);
  assert.deepEqual(Object.keys(core.createGame({ cfg: CONFIG, level: 76, seed: 3, ghosts: camp.alongOf(CONFIG, asked) }).ghosts), ["liszt", "mozart"]);
  // and the next ghost he wins from now on goes through the queue: Liszt home, Mozart first
  const later = camp.revive({ ...OLD(), ghosts: { beethoven: true, mozart: true, chopin: true, liszt: true }, along: ["liszt", "mozart"], won: Array.from({ length: 59 }, (_, i) => i + 1), reached: 60 }, CONFIG);
  won(later, 60);
  assert.deepEqual(later.along, ["mozart", "bach"]);
  // the forest of Für Elise: its own stops, none of them a ghost's level
  CONFIG.levels = ELISE;
  try {
    const forest = { ...camp.newRun(8), won: Array.from({ length: 11 }, (_, i) => i + 1), reached: 11 };
    const f = camp.revive(copy(forest), CONFIG);
    assert.deepEqual(f.ghosts, {});
    assert.deepEqual(f.todo, []);
  } finally { CONFIG.levels = VIENNA; }
});

/* --------------------------------------------------------------- in the browser -- */
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
const freePort = () => new Promise((resolve, reject) => { const srv = net.createServer(); srv.listen(0, "127.0.0.1", () => { const { port } = srv.address(); srv.close(() => resolve(port)); }); srv.on("error", reject); });
async function startServer(port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/`)).ok) return child; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 100)); }
  child.kill();
  throw new Error("no server");
}
let server, browser, base;
before(async () => { const port = await freePort(); server = await startServer(port); base = `http://127.0.0.1:${port}/`; browser = await chromium.launch({ channel: "chrome", headless: true }); });
after(async () => { await browser?.close(); server?.kill(); });

const STORE = "vienna-after-dark-run-chars";
// a store of two characters: Edward with a run past 75 (all six won, Beethoven and Mozart along) and Holunder with his own
const ALLSIX = (o = {}) => ({ ...OLD(), ghosts: Object.fromEntries(ALL.map((w) => [w, true])), along: ["beethoven", "mozart"], ...o });
const store = (edward, holunder = null) => ({ v: 1, chars: { edward, ...(holunder ? { holunder } : {}) }, current: "edward", won: [], began: edward.began, at: edward.at });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
async function open(st, ctx = { viewport: { width: 1440, height: 900 } }) {
  const context = await browser.newContext(ctx);
  const page = await context.newPage();
  const errors = [], dialogs = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("dialog", (d) => { dialogs.push(d.message()); d.dismiss().catch(() => {}); });
  await page.addInitScript(([s, key]) => { localStorage.setItem("vad-analytics", "off"); if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem(key, s); } }, [JSON.stringify(st), STORE]);
  await page.goto(base);
  await page.waitForFunction(() => window.__vad?.ready, null, { timeout: 60000 });
  return { page, errors, dialogs, context };
}
const shop = (page) => page.evaluate(async () => { __vad.toTitle(); __vad.UI.openShop(() => __vad.toTitle()); await new Promise((r) => setTimeout(r, 800)); });
const bench = (page) => page.evaluate(() => ({
  chips: Object.fromEntries([...document.querySelectorAll("#sh-ghosts .gb")].map((b) => [b.dataset.pick, { cls: b.className.replace(/\s*navon/, ""), tag: b.querySelector("small").textContent, note: b.dataset.note || null, pressed: b.getAttribute("aria-pressed") }])),
  places: [...document.querySelectorAll("#sh-ghosts > .ware, #sh-ghosts > .sh-free")].map((el) => el.dataset.id || "free"),
  mirror: [...document.querySelectorAll("#sh-on .sg")].map((el) => `${el.dataset.ghost || "free"}:${el.classList.contains("l") ? "l" : "r"}`),
  along: __vad.camp.along(__vad.CONFIG, __vad.run),
  saved: JSON.parse(localStorage.getItem("vienna-after-dark-run-chars")).chars,
  asking: !!document.querySelector("#sh-pick, .sh-pick, #shop [role=alertdialog]"),
  says: document.getElementById("sh-says").textContent,
  lit: document.querySelector("#shop .navon")?.dataset.pick || document.querySelector("#shop .navon")?.dataset.id || null,
  screen: __vad.G.screen,
}));
const midi = (page, p) => page.evaluate((p) => { __vad.press(p, 0.7, "midi"); __vad.lift(p); }, p);
// the two along, as the bench, the places under it and the mirror show them, first to last
function shows(b, two, what) {
  assert.deepEqual(b.along, two, what);
  for (const w of ALL) if (b.chips[w].note) assert.equal(b.chips[w].tag, two.includes(w) ? `Along ${two.indexOf(w) + 1}` : "At home", `${what}: ${w}'s tag`);
  assert.deepEqual(b.places, two, `${what}: the places under the bench`);
  assert.deepEqual(b.mirror, [`${two[0]}:l`, `${two[1]}:r`], `${what}: the mirror, first at his left`);
  assert.equal(b.asking, false, `${what}: nobody asks who stays home`);
}

test("the shop's bench: a pick comes second and the first goes home, by a tap or his key, no question; saved for this character only", async () => {
  const holunder = { ...ALLSIX({ wizard: 2, along: ["liszt", "bach"] }) };
  const { page, errors, dialogs, context } = await open(store(ALLSIX(), holunder));
  try {
    await shop(page);
    let b = await bench(page);
    assert.deepEqual(Object.keys(b.chips), ALL, "all six on the bench, in the order of their levels");
    for (const w of ALL) {
      const on = w === "beethoven" || w === "mozart";
      assert.match(b.chips[w].cls, on ? /\bon\b/ : /\bhome\b/, `${w}: ${b.chips[w].cls}`);
      assert.equal(b.chips[w].note, String(camp.PICK_KEYS[w]), `${w} wears his key`);
    }
    shows(b, ["beethoven", "mozart"], "to begin");
    // a tap on one at home with both places taken: Beethoven goes home, Mozart moves over, Chopin second
    await page.click('#sh-ghosts .gb[data-pick="chopin"]');
    await page.waitForTimeout(150);
    b = await bench(page);
    shows(b, ["mozart", "chopin"], "Chopin tapped");
    assert.match(b.chips.beethoven.cls, /\bhome\b/);
    assert.match(b.says, /Beethoven goes home/, `Kasimir says what happened: ${b.says}`);
    assert.match(b.says, /Mozart moves over to the left/);
    assert.equal(b.lit, "chopin", "the highlight stays on him");
    assert.deepEqual(b.saved.edward.along, ["mozart", "chopin"], "saved");
    assert.deepEqual(b.saved.holunder.along, ["liszt", "bach"], "Holunder's own two are his");
    // by the piano: Liszt's key, the same
    await midi(page, camp.PICK_KEYS.liszt);
    await page.waitForTimeout(150);
    b = await bench(page);
    shows(b, ["chopin", "liszt"], "Liszt's key");
    assert.equal(b.screen, "shop");
    // the first, tapped, goes second; the second, tapped, stays
    await page.click('#sh-ghosts .gb[data-pick="chopin"]');
    await page.waitForTimeout(150);
    b = await bench(page);
    shows(b, ["liszt", "chopin"], "Chopin, the first, tapped");
    assert.match(b.says, /Liszt moves over to the left/);
    await midi(page, camp.PICK_KEYS.chopin);
    await page.waitForTimeout(150);
    b = await bench(page);
    shows(b, ["liszt", "chopin"], "Chopin, the second, by his key: nothing changes");
    assert.match(b.says, /coming along already/);
    // the keyboard: the highlight on a ghost at home, Enter
    await page.evaluate(() => __vad.nav.refresh(document.querySelector('#sh-ghosts .gb[data-pick="rachmaninoff"]')));
    await page.keyboard.press("Enter");
    await page.waitForTimeout(150);
    b = await bench(page);
    shows(b, ["chopin", "rachmaninoff"], "Rachmaninoff by Enter");
    assert.deepEqual(b.saved.edward.along, ["chopin", "rachmaninoff"]);
    // into a level: only those two, their portraits and their notes, the first on the left
    await page.evaluate(() => { __vad.opt.taught = { r: true, l: true }; __vad.play(76); });
    await page.waitForFunction(() => __vad.G.game && document.querySelectorAll("#ghosts .gh").length > 0, null, { timeout: 30000 });
    const lvl = await page.evaluate(() => ({ ghosts: Object.keys(__vad.G.game.ghosts), faces: [...document.querySelectorAll("#ghosts .gh")].map((d) => [d.dataset.who, d.getBoundingClientRect().left]) }));
    assert.deepEqual(lvl.ghosts, ["chopin", "rachmaninoff"]);
    assert.deepEqual(lvl.faces.map(([w]) => w), ["chopin", "rachmaninoff"]);
    assert.ok(lvl.faces[0][1] < lvl.faces[1][1], "Chopin's portrait left of Rachmaninoff's");
    assert.deepEqual(dialogs, [], "no browser dialogs");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("a ghost not won yet stands dimmed with his level, and a tap only says why", async () => {
  const r = { ...OLD(), won: Array.from({ length: 52 }, (_, i) => i + 1), reached: 53, ghosts: { beethoven: true, mozart: true, chopin: true, liszt: true }, along: ["chopin", "liszt"], todo: [] };
  const { page, errors, dialogs, context } = await open(store(r));
  try {
    await shop(page);
    let b = await bench(page);
    assert.match(b.chips.bach.cls, /\bnot\b/); assert.equal(b.chips.bach.tag, "Level 60"); assert.equal(b.chips.bach.note, null, "no key until he is won");
    assert.match(b.chips.rachmaninoff.cls, /\bnot\b/); assert.equal(b.chips.rachmaninoff.tag, "Level 70");
    await page.click('#sh-ghosts .gb[data-pick="bach"]');
    await page.waitForTimeout(150);
    b = await bench(page);
    shows(b, ["chopin", "liszt"], "Bach tapped");
    assert.match(b.says, /Win him first/);
    assert.deepEqual(dialogs, []); assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("an upright phone: the bench inside the screen, by touch", async () => {
  const { page, errors, dialogs, context } = await open(store(ALLSIX()), PHONE);
  try {
    await shop(page);
    const inside = () => page.evaluate(() => { const W = innerWidth; return [...document.querySelectorAll("#sh-ghosts .gb, #sh-ghosts > .ware")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.left < -0.5 || r.right > W + 0.5); }).map((el) => el.dataset.pick || el.dataset.id || el.className); });
    assert.deepEqual(await inside(), []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
    // no chip's words cut off
    const cut = await page.evaluate(() => [...document.querySelectorAll("#sh-ghosts .gb b, #sh-ghosts .gb small")].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent));
    assert.deepEqual(cut, [], "every name and tag fits");
    await page.tap('#sh-ghosts .gb[data-pick="bach"]');
    await page.waitForTimeout(200);
    shows(await bench(page), ["mozart", "bach"], "Bach tapped");
    assert.deepEqual(await inside(), []);
    assert.deepEqual(dialogs, []); assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("a ghost won with both places taken: his screen says who went home and who moved over, and the level shows them so", async () => {
  // a run at level 40 with Beethoven and Mozart along, as a campaign has them there
  const r = { ...OLD(), won: Array.from({ length: 39 }, (_, i) => i + 1), reached: 40, best: {}, along: ["beethoven", "mozart"], todo: [] };
  const { page, errors, dialogs, context } = await open(store(r));
  try {
    await page.evaluate(() => { const r = __vad.run; __vad.camp.afterLevel(__vad.CONFIG, r, 40, { won: true, xp: { ...r.xp }, allies: r.allies, staff: r.staff, gold: { total: 10 }, accuracy: 0.9, time: 100 }); __vad.run = r; __vad.proceed(); });
    await page.waitForFunction(() => __vad.G.screen === "ghost", null, { timeout: 10000 });
    const s = await page.evaluate(() => ({ head: document.getElementById("gw-head").textContent, lead: document.getElementById("gw-lead").textContent, saved: JSON.parse(localStorage.getItem("vienna-after-dark-run-chars")).chars.edward }));
    assert.equal(s.head, CONFIG.ghosts.chopin.name);
    assert.match(s.lead, /He comes along with you: Beethoven goes home, Mozart moves over to the left, and Chopin takes the right\. To bring Beethoven back, pick him in Kasimir Kreisel's shop\./);
    assert.doesNotMatch(s.lead, /—|–/, "no dashes");
    assert.deepEqual(s.saved.along, ["mozart", "chopin"], "saved as it happened");
    // read again before the screen is passed (a reload): the same words
    await page.reload();
    await page.waitForFunction(() => window.__vad?.ready, null, { timeout: 60000 });
    await page.evaluate(() => __vad.go());
    await page.waitForFunction(() => __vad.G.screen === "ghost", null, { timeout: 10000 });
    assert.match(await page.evaluate(() => document.getElementById("gw-lead").textContent), /Beethoven goes home, Mozart moves over to the left, and Chopin takes the right\./);
    await page.waitForTimeout(600);
    await page.click("#gw-go");
    await page.waitForFunction(() => __vad.G.screen !== "ghost", null, { timeout: 10000 });
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("vienna-after-dark-run-chars")).chars.edward);
    assert.equal(saved.went, undefined, "said once, then forgotten");
    assert.deepEqual(saved.along, ["mozart", "chopin"]);
    // the next level: Mozart's portrait on the left, Chopin's on the right
    await page.evaluate(() => { __vad.opt.taught = { r: true, l: true }; __vad.play(41); });
    await page.waitForFunction(() => __vad.G.game && document.querySelectorAll("#ghosts .gh").length > 0, null, { timeout: 30000 });
    const faces = await page.evaluate(() => [...document.querySelectorAll("#ghosts .gh")].map((d) => [d.dataset.who, d.getBoundingClientRect().left]));
    assert.deepEqual(faces.map(([w]) => w), ["mozart", "chopin"]);
    assert.ok(faces[0][1] < faces[1][1]);
    assert.deepEqual(dialogs, []); assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("his run from before, in the page: each new ghost's screen once, in turn, and not again on the next load", async () => {
  const { page, errors, dialogs, context } = await open(store(OLD()));
  try {
    const seen = [];
    await page.evaluate(() => __vad.go());
    for (let i = 0; i < 4; i++) {
      await page.waitForFunction(() => __vad.G.screen === "ghost", null, { timeout: 10000 });
      const s = await page.evaluate(() => ({ head: document.getElementById("gw-head").textContent, lead: document.getElementById("gw-lead").textContent }));
      seen.push(s.head);
      assert.match(s.lead, /Two ghosts come along at a time, and yours are Beethoven and Mozart, so he waits at home for now\. Pick him in Kasimir Kreisel's shop and he comes along: Beethoven goes home, and Mozart moves over to the left\./);
      await page.waitForTimeout(600);
      await page.click("#gw-go");
      await page.waitForFunction((h) => __vad.G.screen !== "ghost" || document.getElementById("gw-head").textContent !== h, s.head, { timeout: 10000 });
    }
    assert.deepEqual(seen, NEW.map((w) => CONFIG.ghosts[w].name));
    await page.waitForTimeout(300);
    assert.notEqual(await page.evaluate(() => __vad.G.screen), "ghost");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("vienna-after-dark-run-chars")).chars.edward);
    assert.deepEqual(Object.keys(saved.ghosts).sort(), [...ALL].sort());
    assert.deepEqual(saved.todo.filter((t) => t.startsWith("ghost:")), []);
    assert.deepEqual(saved.along, ["beethoven", "mozart"]);
    assert.deepEqual(saved.won, OLD().won); assert.equal(saved.gold, OLD().gold); assert.deepEqual(saved.shop, OLD().shop); assert.deepEqual(saved.allies.map((a) => a.id), OLD().allies.map((a) => a.id));
    await page.reload();
    await page.waitForFunction(() => window.__vad?.ready, null, { timeout: 60000 });
    assert.deepEqual(await page.evaluate(() => __vad.run.todo.filter((t) => t.startsWith("ghost:"))), [], "not again");
    assert.deepEqual(dialogs, []); assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
