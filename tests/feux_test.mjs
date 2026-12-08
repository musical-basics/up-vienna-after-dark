// Feux follets on the night marsh, a piece campaign of its own (Lionel, Dec 5 2026: "okay let's go ahead and build 50
// levels for this piece and put it into a new piece campaign into Vienna After Dark."). Here: the three campaigns on
// the title, Vienna and Für Elise as they were; the marsh's levels made from the score (tests/feux_score_test.mjs checks
// every note), one hand at a time and the right hand about three levels in four, gentle at first; the bosses where they
// belong, each a harder fight; every recruitment's phrases; a player who knows the music wins every level, and the fair
// player of tools/level_balance.mjs too; every level a place of its own, modest, freed when left; and the three
// campaigns' saves apart, on this browser and on the account. In the browser: the title's choice, the marsh map's
// pages at 1440x900 and on a phone, every name in the phone's title bar, places freed, and levels played to the end.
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
import * as camp from "../web/js/campaign.js";
import { wants } from "../web/js/phrases.js";
import { recruitSource, shortEnough, createConversion } from "../web/js/convert.js";
import { createSaves, charsOf, keyOf } from "../web/js/saves.js";
import { CAMPAIGNS, campaignOf, isPiece, released } from "../web/js/campaigns.js";
import { CAMPAIGNS as ELISE_NAMES } from "../web/js/elise.js";
import { STOPS, PAGES, SECTIONS, pageOfStop } from "../web/js/feux.js";
import { MARSH, SEEDS_M } from "../web/js/marsh.js";
import { loadFeux, levelReport, playLevel, kitFor } from "../tools/level_balance.mjs";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const read = (f) => JSON.parse(fs.readFileSync(path.join(WEB, f), "utf8"));
const DATA = read("data/feux-levels.json");
const SETTINGS = read("data/settings.json").settings;
const LEVELS = compileLevels(CONFIG, DATA, read("attack/partials.json"), settingsOf(read("data/settings.json")));
const cfg = { ...CONFIG, levels: LEVELS };
const byN = (n) => LEVELS.find((l) => l.n === n);
const dataOf = (n) => DATA.levels.find((l) => l.n === n);
const upTo = (n) => Array.from({ length: n }, (_, i) => i + 1);
const copy = (o) => JSON.parse(JSON.stringify(o));
// all fifty, the five great wisps at the end of every ten, a recruitment at every fifth
const MADE = 50, BOSSES = { 10: "lantern", 20: "candle", 30: "wheel", 40: "queen", 50: "greatwisp" }, RECRUITS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
const BOSS_PART = { 10: "X", 20: "Y", 30: "Z", 40: "V", 50: "W" };
// what is out (campaigns.js open): the tests here play all fifty as they are made; the game shows only these
const OUT = CAMPAIGNS.feux.open || MADE;
const notesOf = (p) => p.src.reduce((n, s) => n + s.midi.length, 0);
const doubles = (p) => p.src.some((s) => s.midi.length > 1);

/* ---------------------------------------------------------------------------------- the three campaigns -- */
test("three campaigns on the title: Vienna and Für Elise as they were, and Feux follets with its own levels, run and words", () => {
  assert.deepEqual(Object.keys(CAMPAIGNS), ["vienna", "elise", "feux"]);
  assert.equal(ELISE_NAMES, CAMPAIGNS, "elise.js names the same campaigns");
  // the two there were: not a word changed (their runs are kept under the same keys, so nobody's save moves)
  const { vienna: V, elise: E, feux: F } = CAMPAIGNS;
  assert.deepEqual([V.name, V.levels, V.run, V.runKey, V.tag, V.map], ["Vienna", "data/levels.json", "vienna-after-dark-run", "vienna-after-dark-run", "The city is asleep. Something is walking in from the fields.", "Street map"]);
  assert.deepEqual([E.name, E.levels, E.run, E.runKey, E.tag, E.map], ["Für Elise", "data/elise-levels.json", "vienna-after-dark-elise-run", "vienna-after-dark-elise-run", "Past the city gate, the forest is humming a tune you know.", "Forest map"]);
  assert.ok(!isPiece("vienna") && isPiece("elise") && isPiece("feux"));
  // the new one: its own file, its own run, its words under the title, its map
  assert.equal(F.name, "Feux follets");
  assert.equal(F.levels, "data/feux-levels.json");
  assert.equal(F.runKey, "vienna-after-dark-feux-run");
  assert.ok(new Set([V.runKey, E.runKey, F.runKey]).size === 3, "three runs, three keys");
  assert.match(F.tag, /marsh/i); assert.ok(F.tag.length <= 90, "a short line");
  assert.equal(F.map, "Marsh map");
  assert.equal(campaignOf("feux"), F); assert.equal(campaignOf("nowhere"), V);
  for (const c of Object.values(CAMPAIGNS)) for (const w of [c.name, c.tag, c.map]) assert.ok(!/\u2014/.test(w), "no em dash");
});

/* -------------------------------------------------------------------------------------------- its levels -- */
test(`Feux follets has its levels 1 to ${MADE} in order, each named as its stop on the marsh map, the bosses where they belong`, () => {
  assert.deepEqual(LEVELS.map((l) => l.n), upTo(MADE));
  assert.deepEqual(LEVELS.filter((l) => l.boss).map((l) => l.n), Object.keys(BOSSES).map(Number), "the bosses, and nowhere else");
  for (const [n, kind] of Object.entries(BOSSES)) {
    const foes = byN(+n).waves.flatMap((w) => w.foes.map((f) => f.kind));
    assert.deepEqual(foes, [kind], `${n}: the ${kind} alone`);
    assert.ok(CONFIG.enemies[kind].boss && CONFIG.boss[kind], `${n}: the ${kind} is a boss, with its numbers`);
  }
  for (const L of LEVELS) if (!L.boss) assert.ok(L.waves.flatMap((w) => w.foes).every((f) => !CONFIG.enemies[f.kind].boss), `level ${L.n} has no boss`);
  // the map: a stop for each, pages of fifteen, fifteen, fifteen and five
  assert.deepEqual(PAGES.map((P) => [P.from, P.to]), [[1, 15], [16, 30], [31, 45], [46, 50]]);
  assert.deepEqual(STOPS.map((s) => s.n), upTo(MADE));
  for (const s of STOPS) {
    const L = byN(s.n);
    assert.equal(s.name, L.name, `stop ${s.n} is named as its level`);
    assert.equal(s.section, dataOf(s.n).section, `stop ${s.n} is coloured as its level's part of the piece`);
    assert.ok(SECTIONS[s.section], `stop ${s.n}: ${s.section} is a part of the piece`);
    assert.equal(!!s.boss, !!L.boss, `stop ${s.n}: a boss's stop, if a boss's level`);
    assert.equal(pageOfStop(s.n), Math.floor((s.n - 1) / 15));
    assert.equal(s.page, pageOfStop(s.n));
    const [x, y] = s.at;
    assert.ok(x >= 90 && x <= 1350 && y >= 100 && y <= 570, `stop ${s.n} sits on its sheet, clear of the edges (${x}, ${y})`);
  }
  // no two stops on a page on top of each other (that no name runs into another stop is seen in the browser, below)
  for (const p of [0, 1, 2, 3]) {
    const on = STOPS.filter((s) => s.page === p);
    for (const a of on) for (const b of on) if (a.n < b.n) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) >= 140, `stops ${a.n} and ${b.n} are apart`);
  }
});

test("Feux follets: one hand at a time, the right hand about three levels in four, both hands kept to their reach", () => {
  const plain = DATA.levels.filter((L) => !BOSSES[L.n]);
  const right = plain.filter((L) => L.hand === "r").length / plain.length;
  assert.ok(right >= 0.65 && right <= 0.85, `the right hand plays ${Math.round(right * 100)}% of the levels`);
  for (const L of DATA.levels) {
    const hands = L.waves.map((w) => w.hand || L.hand);
    assert.ok(hands.filter((h, i) => i > 0 && h !== hands[i - 1]).length <= 1, `level ${L.n}: at most one switch of hands`);
    for (const [id, p] of Object.entries(L.phrases)) {
      for (const s of p.src) for (const m of s.midi) assert.ok(p.hand === "r" ? m >= 55 : m <= 67, `level ${L.n} ${id}: ${m} within the ${p.hand === "r" ? "right" : "left"} hand's reach`);
      assert.ok(p.src.every((s) => s.midi.length <= 2), `level ${L.n} ${id}: never more than two keys at once`);
    }
    if (BOSSES[L.n]) continue;
    for (const w of L.waves) for (const f of w.foes) assert.equal(L.phrases[f.notes[0]].hand, w.hand || L.hand, `level ${L.n}: a creature's phrase is in its group's hand`);
  }
});

test("Feux follets begins gently and grows: short phrases first, single notes long before double notes, longer later", () => {
  const plain = DATA.levels.filter((L) => !BOSSES[L.n]), lens = (L) => Object.values(L.phrases).map(notesOf);
  const [l1, l2] = DATA.levels;
  assert.equal(l1.hand, "r"); assert.equal(l1.letters, true, "level 1 shows the letters");
  assert.ok(lens(l1).every((n) => n >= 3 && n <= 4), "level 1: three or four notes");
  assert.ok(l1.pace < 1 && l2.pace < 1, "the first two are slow");
  assert.equal(l2.hand, "l"); assert.ok(lens(l2).every((n) => n <= 4), "level 2: the left hand, short too");
  // single notes only before the first boss; the first double notes after it
  for (const L of DATA.levels.filter((L) => L.n <= 10)) assert.ok(Object.values(L.phrases).every((p) => !doubles(p)), `level ${L.n}: single notes only`);
  assert.ok(Object.values(dataOf(11).phrases).some(doubles), "level 11 brings the first double notes");
  // longer and quicker as it goes: the second five ask for more than the first, the third for more again
  const perCreature = (L) => { const f = L.waves.flatMap((w) => w.foes); return f.reduce((n, o) => n + notesOf(L.phrases[o.notes[0]]), 0) / f.length; };
  const mean = (a, b) => { const ls = plain.filter((L) => L.n >= a && L.n <= b); return ls.reduce((s, L) => s + perCreature(L), 0) / ls.length; };
  assert.ok(mean(6, 9) > mean(1, 5), `6 to 9 ask for more notes a creature than 1 to 5 (${mean(6, 9).toFixed(1)} against ${mean(1, 5).toFixed(1)})`);
  assert.ok(Math.max(...plain.filter((L) => L.n > 10).map(perCreature)) > Math.max(...plain.filter((L) => L.n < 10).map(perCreature)), "and past the first boss more again");
  for (const L of plain) {
    const foes = L.waves.flatMap((w) => w.foes);
    assert.ok(foes.length >= 12 && foes.length <= 22, `level ${L.n}: 12 to 22 creatures (${foes.length})`);
    for (const w of L.waves) assert.ok(w.foes.length >= 1 && w.foes.length <= 4, `level ${L.n} "${w.name}": a small group`);
    assert.ok(foes.some((f) => f.kind === "wisp") || L.n === 2, `level ${L.n}: the marsh's own will-o'-the-wisps are there`);
  }
});

test("Feux follets' bosses: whole bars a hand at a time, both hands, from the score; each stronger than the last", () => {
  for (const n of Object.keys(BOSSES).map(Number)) {
    const B = dataOf(n), C = byN(n), byHand = { r: [], l: [] };
    assert.equal(B.section, BOSS_PART[n]);
    for (const [id, p] of Object.entries(B.phrases)) { byHand[p.hand].push(id); assert.ok(p.src.length >= 8, `${n} ${id}: a whole bar of the piece (${p.src.length} notes)`); }
    assert.ok(byHand.r.length >= 4 && byHand.l.length >= 2, `${n}: passages in both hands (${byHand.r.length} right, ${byHand.l.length} left)`);
    assert.deepEqual(B.waves[0].foes[0].notes, byHand.r, `${n}: it begins with the right hand's`);
    assert.equal(Object.keys(C.sets.l).length, byHand.l.length, `${n}: the left hand's ready for when it turns`);
  }
  assert.deepEqual(Object.values(BOSSES).map((k) => CONFIG.enemies[k].name), ["The Hollow Lantern", "The Fen Candle", "The Wisp Wheel", "The Lantern Queen", "The Great Wisp"]);
  // each stronger than the last: more to it, harder hits, longer passages or more of them; and each brings more of its own
  const kinds = Object.values(BOSSES), E = CONFIG.enemies, F = (k) => CONFIG.boss[k].phases;
  for (let i = 1; i < kinds.length; i++) {
    const [a, b] = [kinds[i - 1], kinds[i]];
    assert.ok(E[b].hp > E[a].hp && E[b].hit >= E[a].hit, `${b} has more to it than ${a} (${E[b].hp} against ${E[a].hp})`);
    assert.ok(F(b).every((P, j) => P.notes / P.every >= F(a)[j].notes / F(a)[j].every && P.notes >= F(a)[j].notes), `${b} throws as much as ${a} or more`);
    const moves = (k) => ["drops", "blink", "calls"].filter((m) => F(k).some((P) => P[m])).length;
    assert.ok(moves(b) >= moves(a), `${b} has as many of the marsh's moves as ${a}`);
  }
  assert.deepEqual(kinds.map((k) => ["drops", "blink", "calls"].filter((m) => F(k).some((P) => P[m]))), [[], ["drops"], ["drops", "blink"], ["drops", "calls"], ["drops", "blink", "calls"]]);
  const notesOfBoss = (n) => Object.values(dataOf(n).phrases).reduce((t, p) => t + notesOf(p), 0);
  assert.ok(notesOfBoss(50) > notesOfBoss(40) && notesOfBoss(20) > notesOfBoss(10), "the last plays the most of the piece");
});

/* ------------------------------------------------------------------------------------- the recruitments -- */
test("Feux follets' recruitments: at 5, 10 and 15, each sings a level with three or more phrases short enough", () => {
  const recruits = LEVELS.filter((l) => l.recruit);
  assert.deepEqual(recruits.map((l) => l.n), RECRUITS);
  for (const L of recruits) {
    const named = byN(L.recruit.phrasesOf), short = Object.values(named.set).filter((P) => shortEnough(CONFIG, P));
    assert.ok(named.n < L.n || (named.n === L.n && !L.boss), `${L.n}: names level ${named.n}`);
    assert.ok(short.length >= 3, `${L.n}: level ${named.n} has ${short.length} phrases of ${CONFIG.recruit.most} single notes or fewer`);
    const F = recruitSource(CONFIG, LEVELS, L.n);
    assert.equal(F.n, named.n);
    assert.doesNotThrow(() => createConversion({ cfg: CONFIG, phrases: F.set, hand: F.hand, seed: 3, kinds: L.recruit.who }));
    for (const who of L.recruit.who) assert.ok(CONFIG.allies.kinds[who], `${L.n}: ${who} is a soldier`);
  }
});

/* -------------------------------------------------------------------------------- played to the end -- */
// a player who knows the music: plays the nearest creature's phrase, note by note (as tests/elise_play_test.mjs)
function playThrough(level, { wizard = 1, seed = 3 } = {}) {
  const g = core.createGame({ cfg, level, seed, fire: "each", wizard });
  g.wizard.hp = g.wizard.maxHp = 1e6; g.wizard.mana = g.wizard.maxMana = 1e6;
  const log = { t: 0, onePass: [], passes: 0 };
  const tick = (h) => { core.step(g, h); log.t += h; g.out.splice(0); };
  while (g.phase !== "won" && g.phase !== "lost" && log.t < 900) {
    const e = g.enemies.filter((e) => e.hp > 0 && e.phrase && core.inRange(g, e) && core.onScreen(g, e) && !core.spoken(g, e)).sort((a, b) => core.dist(g, a) - core.dist(g, b))[0];
    if (g.attack && !g.attack.heal && g.phase === "fight") { const A = g.attack, P = g.phrases[A.phrase]; for (const k of wants(P, A)) core.keyDown(g, P.notes[k]); tick(0.1); }
    else if (e && g.phase === "fight") {
      const P = g.phrases[e.phrase];
      let target = null, full = false;
      log.passes++;
      for (let i = 0; i < P.notes.length;) {
        if (i > 0 && target && (target.hp <= 0 || core.spoken(g, target))) break;      // finished early (his sword, a bolt still flying): the rest would begin another phrase
        const A = g.attack && g.attack.phrase === e.phrase ? g.attack : null, ks = A ? wants(P, A) : [0];
        const hpBefore = !target ? new Map(g.enemies.map((x) => [x.id, x.hp])) : null;
        for (const k of ks) assert.equal(core.keyDown(g, P.notes[k]), "right");
        if (!target && g.attack?.target) {
          target = g.enemies.find((x) => x.id === g.attack.target) || e;
          full = hpBefore.get(target.id) === target.maxHp;
        }
        i += ks.length; tick(0.1);
      }
      for (let i = 0; i < 30; i++) tick(0.05);
      if (target && full) log.onePass.push(target.hp <= 0);          // one it began on whole: did that one pass finish it?
    } else tick(0.1);
  }
  return { g, log };
}
for (const level of upTo(MADE).filter((n) => !BOSSES[n])) {
  test(`Feux follets level ${level}: a player who knows the music wins it, every creature in one pass of its phrase`, () => {
    for (const wizard of [1, 6]) {
      const { g, log } = playThrough(level, { wizard });
      assert.equal(g.phase, "won", `wizard ${wizard}: won`);
      assert.equal(g.stats.killed, g.stats.total, `wizard ${wizard}: every creature`);
      assert.ok(log.onePass.length >= 3 && log.onePass.filter(Boolean).length >= log.onePass.length * 0.9, `wizard ${wizard}: one pass finishes a creature (${log.onePass.filter(Boolean).length}/${log.onePass.length})`);
      // and no more passes than creatures (the last levels' long passages often finish one and run on into the next)
      assert.ok(log.passes <= g.stats.total, `wizard ${wizard}: ${log.passes} passes for ${g.stats.total} creatures`);
      assert.equal(g.place, byN(level).place);
    }
  });
}

// a boss: a player who knows the music, one note every `per` seconds, who steps off a spark's line; a wizard of the
// level given, or with the cards and the level a run would have by `kit` (tools/level_balance.mjs kitFor)
function fightBoss({ level, wizard = 1, kit = null, per = 0.3, dodge = true, seed = 3 } = {}) {
  const K = kit && kitFor(loadFeux(), kit);
  const g = K ? core.createGame({ cfg, level, seed, fire: "each", cards: K.cards, xp: K.xp }) : core.createGame({ cfg, level, seed, fire: "each", wizard });
  g.wizard.hp = g.wizard.maxHp = 1e6;          // (how much it hurts is the fair player's, below: here, how it plays)
  const log = { t: 0, hands: [g.hand], passages: 0, hits: 0, dry: 0, minHp: g.wizard.hp };
  let held = null, heldT = 0;
  const tick = (h) => {
    core.step(g, h); log.t += h;
    if (held != null && (heldT -= h) <= 0) { core.keyUp(g, held); held = null; }
    for (const o of g.out.splice(0)) { if (o.type === "mb-passage") log.passages++; if (o.type === "mb-hit") log.hits++; if (o.type === "dry") log.dry++; }
    log.minHp = Math.min(log.minHp, g.wizard.hp);
    if (g.hand !== log.hands.at(-1)) log.hands.push(g.hand);
    const B = g.enemies.find((e) => e.K.boss && e.hp > 0)?.boss, w = g.wizard;
    if (!dodge || !B || held != null) return;
    const lines = [...B.lanes, ...B.tunes.filter((s) => (s.x - w.x) * s.dir < 0 && Math.abs(s.x - w.x) < 500).map((s) => s.z)];
    const bad = (z) => lines.filter((q) => Math.abs(q - z) < 0.2).length;
    if (!bad(w.z)) return;
    const free = [0.2, 0.5, 0.8].map((z) => ({ z, bad: bad(z) })).sort((a, b) => a.bad - b.bad || Math.abs(a.z - w.z) - Math.abs(b.z - w.z))[0];
    if (Math.abs(free.z - w.z) < 0.05) return;
    held = g.H.move[free.z < w.z ? "up" : "down"]; core.keyDown(g, held); heldT = 0.35;
  };
  while (g.phase !== "won" && g.phase !== "lost" && log.t < 900) {
    const e = g.enemies.find((e) => e.hp > 0 && e.phrase && core.inRange(g, e) && core.onScreen(g, e) && !core.spoken(g, e));
    if (e && g.phase === "fight" && held == null) {
      const P = g.phrases[e.phrase], A = g.attack && g.attack.phrase === e.phrase ? g.attack : null;
      assert.equal(core.keyDown(g, A ? P.notes[wants(P, A)[0]] : P.notes[0]), "right");
      tick(per);
    } else tick(0.1);
  }
  return { g, log };
}

for (const [n, kind] of Object.entries(BOSSES).map(([n, k]) => [+n, k])) {
  // the first, as it was: a wizard of level 1 or 6. The later ones: with what a run brings there, or eight levels less
  const who = n === 10 ? [{ wizard: 1 }, { wizard: 6 }] : [{ kit: n }, { kit: n - 8 }];
  test(`Feux follets, ${byN(n).name} (${n}): a player who knows the music and steps off the sparks' lines beats ${CONFIG.enemies[kind].name}; it turns hands; standing still, the sparks find you`, () => {
    for (const w of who) {
      const { g, log } = fightBoss({ level: n, ...w }), tag = w.kit ? `a run's wizard at ${w.kit}` : `wizard ${w.wizard}`;
      assert.deepEqual(g.L.waves.flatMap((w) => w.foes.map((f) => f.kind)), [kind]);
      assert.equal(g.phase, "won", `${tag}: won (${log.t.toFixed(0)}s)`);
      assert.ok(log.t < 300, `${tag}: in a fair time (${log.t.toFixed(0)}s)`);
      assert.ok(log.passages >= (n === 10 ? 6 : 4), `${tag}: ${log.passages} passages`);
      assert.ok(log.hands.length >= 2 && log.hands[0] === "r" && log.hands[1] === "l", `${tag}: right hand, then left (${log.hands.join("")})`);
      assert.equal(log.dry, 0, `${tag}: never out of mana`);
    }
    const still = fightBoss({ level: n, ...who[0], dodge: false });
    assert.ok(still.log.hits >= 3, `standing still, the sparks hit (${still.log.hits})`);
  });
}

test("the marsh's later bosses hurt even a player who steps out of everything: some on 20, more on 30, 40 and 50, and he still wins", () => {
  const F = loadFeux(), seeds = 4, of = (n) => levelReport(F, n, { seeds, beat: 0.42 });
  const R = Object.fromEntries([20, 30, 40, 50].map((n) => [n, of(n)]));
  for (const n of [20, 30, 40, 50]) assert.equal(R[n].wins, seeds, `${n}: won on every seed`);
  const left = (n) => { const r = []; for (let i = 0; i < seeds; i++) r.push(playLevel(F, n, { seed: 3 + i * 7 }).left); return r.reduce((a, b) => a + b, 0) / seeds; };
  const L = Object.fromEntries([10, 20, 30, 40, 50].map((n) => [n, left(n)]));
  assert.ok(L[20] < 0.99, `the Fen Candle takes some of his health (${Math.round(L[20] * 100)}% left)`);
  assert.ok(L[30] < L[20] && L[40] < L[30] && L[50] < L[40], `each takes more than the last (${[20, 30, 40, 50].map((n) => Math.round(L[n] * 100) + "%").join(", ")} left)`);
  assert.ok(L[50] >= 0.2, `and the Great Wisp leaves him standing (${Math.round(L[50] * 100)}% left)`);
});

test("balance: the fair player of tools/level_balance.mjs wins every level of the marsh, and a slower one nearly all", () => {
  const F = loadFeux(), seeds = 4, of = (a, b, beat) => { const out = []; for (let n = a; n <= b; n++) out.push(levelReport(F, n, { seeds, beat })); return out; };
  const fair = of(1, MADE, 0.42);
  for (const R of fair) {
    assert.equal(R.wins, seeds, `level ${R.n} (${R.name}): won ${R.wins} of ${seeds}`);
    assert.ok(R.left >= 0.25, `level ${R.n}: health left ${Math.round(R.left * 100)}%`);
  }
  for (const [n, kind] of Object.entries(BOSSES)) assert.equal(fair[n - 1].boss, kind);
  // a slower player, a key every 0.6 s: still wins nearly everything
  const slow = of(1, MADE, 0.6), wins = slow.reduce((s, r) => s + r.wins, 0);
  assert.ok(wins >= MADE * seeds * 0.9, `a slower player wins ${wins} of ${MADE * seeds}`);
});

/* ------------------------------------------------------------------------------------------- the places -- */
test("every level of the marsh is a place of its own, built in the toy town from the marsh kit, under 25 MB, with borrowed music", async () => {
  const { PLACES } = await import("../web/js/art/toys-places.js");
  const { chunk } = await import("../web/js/art/toys-world.js");
  const bytes = (g) => (g ? Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0) : 0);
  const music = new Set(fs.readdirSync(path.join(WEB, "music")));
  const places = LEVELS.map((L) => L.place);
  assert.equal(new Set(places).size, places.length, "no two levels share a place");
  assert.equal(new Set(places.map((p) => SEEDS_M[p])).size, places.length, "no two laid out with the same throw of the dice");
  for (const L of LEVELS) {
    const p = L.place;
    assert.equal(p, dataOf(L.n).setting, `${L.n}: played in its own place, not the street`);
    assert.ok(MARSH[p], `${L.n}: ${p} is a place of the marsh`);
    assert.equal(MARSH[p].name, L.name, `${L.n}: the place is named as the level`);
    assert.ok(PLACES[p] && PLACES[p].build && PLACES[p].ledge_, `${L.n}: ${p} is built`);
    assert.ok(CONFIG.ledges.places[p] && CONFIG.lamps[p], `${L.n}: ${p} has its ledges and lamps`);
    assert.equal(SETTINGS[p].name, L.name, `${L.n}: settings.json names it`);
    assert.ok(SETTINGS[p].borrowed, `${L.n}: its music is another place's (no new music)`);
    assert.ok(music.has(SETTINGS[p].music), `${L.n}: ${SETTINGS[p].music} is a track there is`);
    const c = chunk(p), mb = (bytes(c.solid) + bytes(c.plain) + bytes(c.glow)) / 1048576;
    assert.ok(mb < 25, `${L.n}: ${p} is ${mb.toFixed(1)} MB of geometry`);
    // a lamp is never inside a ledge of the first height
    for (const x of CONFIG.lamps[p]) assert.ok(!CONFIG.ledges.places[p].some((l) => l.h === 1 && x > l.x0 - 20 && x < l.x1 + 20), `${L.n}: the lamp at ${x} stands clear of the ledges`);
  }
});

/* -------------------------------------------------------------------------------------------- the saves -- */
// this browser and the account, with a server of the test's own (nothing leaves this process), as tests/saves_test.mjs has it
function world(uid = null, db = new Map()) {
  const store = new Map();
  const w = {
    store, db,
    storage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    account: { uid, token: async () => (w.account.uid ? `tok-${w.account.uid}` : null) },
    async fetch(url, opts) {
      const fn = url.split("/rpc/")[1], who = opts.headers.Authorization.replace("Bearer tok-", ""), body = JSON.parse(opts.body);
      const answer = (data) => ({ ok: true, status: 200, text: async () => JSON.stringify(data) });
      if (fn === "vad_saves_mine") { const out = {}; for (const [k, v] of db) { const [u, c] = k.split("|"); if (u === who) out[c] = { run: v }; } return answer(out); }
      // the server's own rule for a campaign's name (app.vad_save): letters and digits, as "feux" is
      assert.match(body.p_campaign, /^[a-z0-9_-]{1,32}$/);
      const k = `${who}|${body.p_campaign}`, old = db.get(k), n = (x) => (typeof x === "number" ? x : 0);
      const takes = !old || (!body.p_only_new && (n(body.p_run.began) > n(old.began) || (n(body.p_run.began) === n(old.began) && (body.p_run.won.length > old.won.length || (body.p_run.won.length === old.won.length && n(body.p_run.at) >= n(old.at))))));
      if (takes) db.set(k, body.p_run);
      return answer({ kept: takes, run: takes ? body.p_run : old });
    },
  };
  w.saves = createSaves({ campaigns: CAMPAIGNS, account: w.account, storage: w.storage, fetch: (u, o) => w.fetch(u, o), url: "https://db.test", anon: "anon", wait: 5, retry: 30, ...charsOf(CONFIG.wizards) });
  w.saves.setOwner(uid);
  return w;
}
const runOf = (o) => ({ ...camp.newRun(5), ...o });

test("the three campaigns' runs are kept apart on this browser: a Feux follets run is its own, and Vienna's and Für Elise's are as they were", () => {
  const w = world();
  const v = runOf({ wizard: 1, won: upTo(30), reached: 31, gold: 300 }), e = runOf({ wizard: 1, won: upTo(7), reached: 8, gold: 70 }), f = runOf({ wizard: 1, won: [1, 2], reached: 3, gold: 12 });
  w.saves.write("vienna", v); w.saves.write("elise", e); w.saves.write("feux", f);
  const keys = [...w.store.keys()];
  assert.ok(keys.some((k) => k.startsWith(CAMPAIGNS.feux.runKey)), "the marsh's run under its own key");
  assert.equal(keyOf(CAMPAIGNS.feux.runKey, "user_A"), "vienna-after-dark-feux-run@user_A");
  for (const [cid, r] of [["vienna", v], ["elise", e], ["feux", f]]) {
    const back = w.saves.read(cid, 1);
    assert.deepEqual([back.won, back.reached, back.gold], [r.won, r.reached, r.gold], `${cid} reads back its own`);
  }
  // he plays on in the marsh: the others do not move
  const f2 = camp.revive(w.saves.read("feux", 1), { ...CONFIG, levels: LEVELS }, "feux");
  camp.afterLevel({ ...CONFIG, levels: LEVELS }, f2, 3, { won: true, xp: { ...f2.xp }, allies: [], staff: 0, gold: { total: 9 }, accuracy: 0.9, time: 60, bag: f2.bag });
  w.saves.write("feux", f2);
  assert.deepEqual(w.saves.read("feux", 1).won, [1, 2, 3]);
  assert.deepEqual(w.saves.read("vienna", 1).won, upTo(30));
  assert.deepEqual(w.saves.read("elise", 1).won, upTo(7));
  // a marsh run is never numbered as the forest's runs from before were: its 10 and 11 stay its own
  const r = camp.revive(copy(runOf({ won: upTo(11), reached: 12, best: { 10: { acc: 1, time: 1 } } })), { ...CONFIG, levels: LEVELS }, "feux");
  assert.deepEqual(r.won, upTo(11)); assert.deepEqual(r.best, { 10: { acc: 1, time: 1 } });
  // and, like the forest, never past a boss not beaten: 9 won and 11 somehow too opens the Hollow Lantern, not 12
  const gate = camp.revive(copy(runOf({ won: [...upTo(9), 11], reached: 1 })), { ...CONFIG, levels: LEVELS }, "feux");
  assert.equal(gate.reached, 10);
});

test("31 to 50 are held back by one switch, campaigns.js open: at 30 the game has 1 to 30 and no run gets past 30; raised, all fifty", () => {
  const all = DATA.levels.map((l) => l.n), at = (upTo) => released("feux", DATA, upTo).levels.map((l) => l.n);
  assert.deepEqual(at(30), upTo(30));
  assert.deepEqual(at(50), all); assert.deepEqual(at(Infinity), all);
  assert.deepEqual(released("feux", DATA).levels.map((l) => l.n), upTo(OUT), "the game's own: as far as the switch says");
  assert.equal(released("feux", DATA).levels.length < MADE, CAMPAIGNS.feux.open < MADE);
  assert.equal(DATA.levels.length, MADE, "the file keeps all fifty");
  const E = read("data/elise-levels.json");
  assert.equal(released("elise", E), E, "Für Elise has no switch: all of it, as it was");
  // with the switch at 30: a run is never past 30, whatever it says (a save from a test, an account from elsewhere)
  const L30 = compileLevels(CONFIG, released("feux", DATA, 30), read("attack/partials.json"), settingsOf(read("data/settings.json"))), c30 = { ...CONFIG, levels: L30 };
  assert.deepEqual(L30.map((l) => l.n), upTo(30));
  const far = camp.revive(copy(runOf({ won: upTo(44), reached: 45 })), c30, "feux");
  assert.equal(far.reached, 30, "a run that says 45 is at 30");
  // and winning 30 ends there, as winning 15 did before 16 was made: cards and its recruitment, nothing after it
  const r = camp.revive(copy(runOf({ won: upTo(29), reached: 30 })), c30, "feux");
  camp.afterLevel(c30, r, 30, { won: true, xp: { ...r.xp }, allies: [], staff: 0, gold: { total: 9 }, accuracy: 0.9, time: 60, bag: r.bag });
  assert.equal(r.reached, 30);
  assert.deepEqual(r.won, upTo(30));
  assert.deepEqual(r.todo.filter((t) => /^(cards|recruit):/.test(t)), ["cards:30", "recruit:30"]);
  // each marsh boss beaten has a line of its own at the head of the page (not the street's bells and carousel)
  assert.deepEqual(Object.keys(CAMPAIGNS.feux.beaten).map(Number), Object.keys(BOSSES).map(Number));
  assert.ok(Object.values(CAMPAIGNS.feux.beaten).every((t) => t && !/bells|carousel|fields/.test(t)));
});

test("the three campaigns' runs are kept apart on the account: each goes up and comes down under its own name", async () => {
  const db = new Map(), w = world("user_A", db);
  await w.saves.sync();
  w.saves.write("feux", runOf({ wizard: 1, won: [1, 2, 3, 4], reached: 5, gold: 40, at: 9 }));
  w.saves.write("elise", runOf({ wizard: 1, won: [1], reached: 2, gold: 5, at: 8 }));
  await w.saves.flush();
  assert.ok(db.has("user_A|feux") && db.has("user_A|elise"), "two rows, one a campaign");
  assert.ok(!db.has("user_A|vienna"), "nothing written for the campaign he did not play");
  assert.deepEqual(db.get("user_A|feux").chars.edward.won, [1, 2, 3, 4]);
  // another browser of his: each comes down where it belongs
  const other = world("user_A", db);
  await other.saves.sync();
  assert.deepEqual(other.saves.read("feux", 1).won, [1, 2, 3, 4]);
  assert.deepEqual(other.saves.read("elise", 1).won, [1]);
  assert.equal(other.saves.read("vienna", 1), null, "Vienna's is a run of its own, not begun");
});

/* ------------------------------------------------------------------------------------------ in the browser -- */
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
// the marsh as it is made, all fifty (?open=all, on this machine only); "?campaign=feux" for what is out
async function boot(browser, url, size, q = "?campaign=feux&open=all") {
  const phone = size.width < 600;
  const ctx = await browser.newContext({ viewport: size, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem("vad-analytics", "off"); } catch { /* no storage */ } });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
  await page.goto(`${url}index.html${q}`);
  await page.waitForFunction(() => window.__vad && document.getElementById("loading").classList.contains("gone"), null, { timeout: 60000 });
  await page.evaluate(() => { __vad.opt.taught = { r: true, l: true }; });
  return { ctx, page, errors };
}
async function withBrowser(fn) {
  const port = await freePort(), { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try { await fn(browser, url); } finally { await browser.close(); server.kill(); }
}

test("E2E: the title offers three campaigns; Feux follets is chosen by its button or ?campaign=feux, with its line under the title and its own run", { timeout: 180000 }, async () => {
  await withBrowser(async (browser, url) => {
    const { ctx, page, errors } = await boot(browser, url, { width: 1440, height: 900 }, "");
    const buttons = await page.$$eval("#title-opt-campaign button", (bs) => bs.map((b) => [b.dataset.v, b.textContent]));
    assert.deepEqual(buttons, [["vienna", "Vienna"], ["elise", "Für Elise"], ["feux", "Feux follets"]]);
    // each its own run: something won in Vienna, something else in the marsh
    await page.evaluate(() => { __vad.useCampaign("vienna"); __vad.run = { ...__vad.run, won: [1, 2, 3, 4], reached: 5 }; });
    await page.click('#title-opt-campaign button[data-v="feux"]');
    await page.waitForFunction(() => __vad.campaign === "feux");
    assert.equal(await page.evaluate(() => document.body.dataset.campaign), "feux");
    assert.equal(await page.evaluate(() => document.body.dataset.piece), "feux");
    assert.match(await page.textContent("#title"), /night marsh/, "its line under the title");
    assert.equal(await page.evaluate(() => __vad.CONFIG.levels.length), OUT, "as many as are out");
    assert.deepEqual(await page.evaluate(() => __vad.run.won), [], "a run of its own, not begun");
    await page.evaluate(() => { __vad.run = { ...__vad.run, won: [1], reached: 2 }; });
    await page.click('#title-opt-campaign button[data-v="vienna"]');
    await page.waitForFunction(() => __vad.campaign === "vienna");
    assert.deepEqual(await page.evaluate(() => __vad.run.won), [1, 2, 3, 4], "Vienna's is as it was");
    await page.click('#title-opt-campaign button[data-v="elise"]');
    await page.waitForFunction(() => __vad.campaign === "elise");
    assert.equal(await page.evaluate(() => __vad.CONFIG.levels.length), 20, "Für Elise's twenty");
    assert.equal(await page.evaluate(() => document.body.dataset.piece), "elise");
    assert.deepEqual(errors, []);
    await ctx.close();
    // straight into the marsh by its address, where he was
    const B = await boot(browser, url, { width: 1440, height: 900 }, "?campaign=feux");
    assert.equal(await B.page.evaluate(() => __vad.campaign), "feux");
    assert.equal(await B.page.evaluate(() => __vad.CONFIG.levels[0].name), "The Bog Gate");
    assert.deepEqual(B.errors, []);
    await B.ctx.close();
  });
});

const mapState = (page) => page.evaluate(() => {
  const sheet = document.getElementById("map-sheet"), r = (el) => el && el.getBoundingClientRect();
  const wood = sheet.querySelector(":scope > .fm-scroll") || sheet.querySelector(":scope > svg"), tabs = sheet.querySelector(".fm-tabs");
  const nm = [...sheet.querySelectorAll(".fm-stop .nm")].map((t) => r(t).height);
  // a stop's name over another stop, or over another's name
  const boxes = [...sheet.querySelectorAll(".fm-stop")].map((g) => ({ n: +g.dataset.stop, disc: r(g.querySelector("circle.disc")), nm: r(g.querySelector(".nm")) }));
  const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const crowded = boxes.flatMap((a) => boxes.filter((b) => b.n !== a.n && (hit(a.nm, b.disc) || (a.n < b.n && hit(a.nm, b.nm)))).map((b) => `${a.n} on ${b.n}`));
  const tabRows = new Set([...sheet.querySelectorAll(".fm-tabs .mp-tab")].map((b) => Math.round(r(b).top))).size;
  return {
    map: sheet.dataset.map, page: +sheet.dataset.page, sel: __vad.UI.mapSel,
    stops: [...sheet.querySelectorAll(".fm-stop")].map((g) => +g.dataset.stop),
    open: [...sheet.querySelectorAll(".fm-stop.open")].map((g) => +g.dataset.stop),
    boss: [...sheet.querySelectorAll(".fm-stop.boss")].map((g) => +g.dataset.stop),
    tabs: [...sheet.querySelectorAll(".fm-tabs .mp-tab")].map((b) => ({ text: b.textContent, on: b.classList.contains("on"), locked: b.disabled })), tabRows, crowded,
    name: sheet.querySelector(".mp-mapname")?.textContent,
    tabsBottom: r(tabs).bottom, woodTop: r(wood).top, woodH: r(wood).height,
    smallest: Math.min(...nm), scrolls: wood.scrollWidth > wood.clientWidth + 1, inside: [...sheet.querySelectorAll(".fm-stop")].every((g) => { const b = r(g), W = r(wood); return b.left >= W.left - wood.scrollLeft - 2 && b.right <= W.left - wood.scrollLeft + wood.scrollWidth + 2; }),
    hand: document.getElementById("mp-hand").textContent, title: document.getElementById("mp-name").textContent,
  };
});

test("E2E: the marsh map, at 1440x900 and on a phone held upright (390x844): four pages of 15, 15, 15 and 5 stops, the bosses marked, four tabs in one row, readable", { timeout: 300000 }, async () => {
  await withBrowser(async (browser, url) => {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size), phone = size.width < 600;
      await page.evaluate(() => { __vad.run = { ...__vad.run, reached: 4, won: [1, 2, 3] }; __vad.UI.openMap(4); });
      await page.waitForSelector('#map-sheet[data-map="marsh"] .fm-stop.sel[data-stop="4"]');
      let M = await mapState(page);
      assert.deepEqual(M.stops, upTo(15), `${tag}: the first page has 1 to 15`);
      assert.deepEqual(M.open, [1, 2, 3, 4]);
      assert.deepEqual(M.boss, [10], `${tag}: the Hollow Lantern's stop is the boss's`);
      assert.deepEqual(M.tabs, [{ text: "1 to 15", on: true, locked: false }, { text: "16 to 30", on: false, locked: true }, { text: "31 to 45", on: false, locked: true }, { text: "46 to 50", on: false, locked: true }], `${tag}: the tabs`);
      assert.equal(M.tabRows, 1, `${tag}: the four tabs in one row`);
      assert.match(M.name, /Marsh map 1\s*The Marsh Edge/);
      assert.ok(M.woodTop >= M.tabsBottom - 1, `${tag}: the marsh is below the tabs (${M.woodTop} against ${M.tabsBottom})`);
      assert.ok(M.smallest >= 10, `${tag}: the stops' names are big enough to read (${M.smallest.toFixed(1)} px)`);
      assert.ok(M.inside, `${tag}: every stop is on the map, or scrolled to`);
      assert.deepEqual(M.crowded, [], `${tag}: no stop's name runs into another stop or its name`);
      if (phone) assert.ok(M.scrolls && M.woodH >= 300, `${tag}: on a phone the marsh is near, and scrolls (${M.woodH} high)`);
      // the locked tab does nothing; the whole page walked, the boss chosen
      await page.evaluate(() => document.querySelector('#map-sheet .mp-tab[data-page="1"]').click());
      assert.equal((await mapState(page)).page, 0);
      await page.evaluate(() => { __vad.run = { ...__vad.run, reached: 15, won: Array.from({ length: 14 }, (_, i) => i + 1) }; __vad.UI.openMap(10); });
      await page.waitForSelector('#map-sheet[data-map="marsh"] .fm-stop.sel[data-stop="10"]');
      M = await mapState(page);
      assert.deepEqual(M.open, upTo(15));
      assert.match(M.title, /The Wisp Hollow/); assert.match(M.hand, /Level 10, both hands, .*the boss/);
      // picking by the mouse, walking by the keys
      await page.click('#map-sheet .fm-stop[data-stop="13"]');
      assert.equal(await page.evaluate(() => __vad.UI.mapSel), 13);
      assert.match(await page.textContent("#mp-name"), /The Stilt Mill/);
      await page.keyboard.press("ArrowLeft");
      assert.ok(await page.evaluate(() => __vad.UI.mapSel !== 13), "the arrows walk the marsh");
      // the whole marsh walked: every page opens by its tab
      await page.evaluate(() => { __vad.run = { ...__vad.run, reached: 50, won: Array.from({ length: 49 }, (_, i) => i + 1) }; __vad.UI.openMap(3); });
      await page.waitForSelector('#map-sheet[data-map="marsh"][data-page="0"] .fm-stop.sel[data-stop="3"]');
      for (const [k, from, to, boss, name] of [[1, 16, 30, [20, 30], /Marsh map 2\s*The Deep Fen/], [2, 31, 45, [40], /Marsh map 3\s*The Drowned Country/], [3, 46, 50, [50], /Marsh map 4\s*The Wisps' Heart/]]) {
        await page.click(`#map-sheet .mp-tab[data-page="${k}"]`);
        await page.waitForSelector(`#map-sheet[data-page="${k}"] .fm-stop.sel`);
        M = await mapState(page);
        const want = Array.from({ length: to - from + 1 }, (_, i) => from + i);
        assert.deepEqual(M.stops, want, `${tag}: page ${k + 1} has ${from} to ${to}`);
        assert.deepEqual(M.open, want, `${tag}: page ${k + 1}: all open`);
        assert.deepEqual(M.boss, boss, `${tag}: page ${k + 1}: its bosses`);
        assert.match(M.name, name);
        assert.deepEqual(M.tabs.map((t) => [t.on, t.locked]), [0, 1, 2, 3].map((i) => [i === k, false]), `${tag}: page ${k + 1}: its tab on, none locked`);
        assert.equal(M.tabRows, 1);
        assert.ok(M.woodTop >= M.tabsBottom - 1 && M.smallest >= 10 && M.inside, `${tag}: page ${k + 1} reads as page 1 does`);
        assert.deepEqual(M.crowded, [], `${tag}: page ${k + 1}: no stop's name runs into another stop or its name`);
      }
      assert.match(M.title, /The Spiral Causeway|The Heart of the Lights|The Last Island/);
      await page.click('#map-sheet .fm-stop[data-stop="50"]');
      assert.match(await page.textContent("#mp-name"), /The Heart of the Lights/);
      assert.match(await page.textContent("#mp-hand"), /Level 50, both hands, .*the boss/);
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }
  });
});

test("E2E: as the game is out, the marsh has the levels the switch says; at 30 its map opens pages 1 and 2, 31 to 50 locked, and a run past 30 is brought back", { timeout: 300000 }, async () => {
  const from = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  await withBrowser(async (browser, url) => {
    // by its address, as players have it: as many as campaigns.js open lets out
    const A = await boot(browser, url, { width: 1440, height: 900 }, "?campaign=feux");
    assert.deepEqual(await A.page.evaluate(() => __vad.CONFIG.levels.map((l) => l.n)), upTo(OUT));
    assert.deepEqual(A.errors, []);
    await A.ctx.close();
    // and with the switch at 30 (here by ?open=30, so this holds after 31 to 50 are out too)
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size, "?campaign=feux&open=30");
      assert.equal(await page.evaluate(() => __vad.CONFIG.levels.at(-1).n), 30, `${tag}: the last level is 30`);
      // a run that says it is at 45, everything to 44 won, is at 30 when it is read again
      await page.evaluate(() => { __vad.run = { ...__vad.run, reached: 45, won: Array.from({ length: 44 }, (_, i) => i + 1) }; });
      await page.reload();
      await page.waitForFunction(() => window.__vad && document.getElementById("loading").classList.contains("gone"), null, { timeout: 60000 });
      await page.evaluate(() => { __vad.opt.taught = { r: true, l: true }; });
      assert.equal(await page.evaluate(() => __vad.run.reached), 30, `${tag}: never past 30`);
      await page.evaluate(() => __vad.UI.openMap(__vad.run.reached));
      await page.waitForSelector('#map-sheet[data-map="marsh"][data-page="1"] .fm-stop.sel[data-stop="30"]');
      const M = await mapState(page);
      assert.deepEqual(M.stops, from(16, 30), `${tag}: page 2 is 16 to 30`);
      assert.deepEqual(M.open, from(16, 30));
      assert.deepEqual(M.boss, [20, 30]);
      assert.deepEqual(M.tabs.map((t) => [t.text, t.locked]), [["1 to 15", false], ["16 to 30", false], ["31 to 45", true], ["46 to 50", true]], `${tag}: 31 to 50 locked, as 16 to 50 were when 15 was the last`);
      assert.match(M.title, /The Drowned Mill/); assert.match(M.hand, /Level 30, both hands, .*the boss/);
      // a locked tab does nothing; the arrows go no further than 30
      await page.evaluate(() => document.querySelector('#map-sheet .mp-tab[data-page="2"]').click());
      assert.equal((await mapState(page)).page, 1, `${tag}: still page 2`);
      for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
      assert.ok(await page.evaluate(() => __vad.UI.mapSel <= 30), `${tag}: the arrows stop at 30`);
      // page 1 opens by its tab, all won
      await page.click('#map-sheet .mp-tab[data-page="0"]');
      await page.waitForSelector('#map-sheet[data-page="0"] .fm-stop.sel');
      assert.deepEqual((await mapState(page)).open, upTo(15));
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }
  });
});

test("E2E: every marsh level's name fits the play screen's title bar on a phone (390x844 and 375x667)", { timeout: 300000 }, async () => {
  await withBrowser(async (browser, url) => {
    for (const size of [{ width: 390, height: 844 }, { width: 375, height: 667 }]) {
      const tag = `${size.width}x${size.height}`, { ctx, page, errors } = await boot(browser, url, size), cut = [];
      for (const L of LEVELS) {
        await page.evaluate((n) => __vad.play(n, { chest: false }), L.n);
        await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, L.n, { timeout: 15000 });
        const t = await page.evaluate(() => { const el = document.querySelector("#hud .lvl"); return { w: el.scrollWidth, room: el.clientWidth }; });
        if (t.w > t.room) cut.push(`${L.n} ${L.name} (${t.w} of ${t.room})`);
        await page.evaluate(() => __vad.toTitle());
      }
      assert.deepEqual(cut, [], `${tag}: names cut short`);
      assert.deepEqual(errors, [], `${tag}: no errors`);
      await ctx.close();
    }
  });
});

test("E2E: going from place to place across the marsh keeps no more than two places built, each level in its own", { timeout: 300000 }, async () => {
  await withBrowser(async (browser, url) => {
    const { ctx, page, errors } = await boot(browser, url, { width: 1440, height: 900 });
    // a creature's figure is made once for its kind and kept for the next (art/toys.js mould), and each boss of the marsh
    // is a kind of its own: met first, so what is counted after is the places alone
    for (const n of [10, 20, 23, 30, 40, 50]) {
      await page.evaluate((n) => __vad.play(n, { chest: false }), n);
      await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, n, { timeout: 15000 });
      await page.waitForTimeout(800);
    }
    const seen = [];
    for (const n of [...upTo(MADE), 1, 2, 3]) {
      await page.evaluate((n) => __vad.play(n, { chest: false }), n);
      await page.waitForFunction((n) => __vad.G.screen === "play" && __vad.G.game?.level === n, n, { timeout: 15000 });
      await page.waitForTimeout(150);
      const m = await page.evaluate(() => ({ place: __vad.G.place, built: __vad.G.art.built(), gpu: __vad.G.art.memory() }));
      assert.equal(m.place, byN(n).place, `level ${n} is in its own place`);
      assert.ok(m.built.length <= 2, `level ${n}: ${m.built.length} places built (${m.built})`);
      assert.ok(m.built.includes(byN(n).place), `level ${n}: its own place among them`);
      seen.push(m.gpu.geometries);
    }
    const early = Math.max(...seen.slice(0, 8)), late = Math.max(...seen.slice(8));
    assert.ok(late <= early * 1.25, `geometries held: ${seen.join(", ")}`);
    assert.deepEqual(errors, []);
    await ctx.close();
  });
});

test("E2E: marsh levels played to the end in the page, every boss beaten, its sparks stepped off", { timeout: 1500000 }, async () => {
  await withBrowser(async (browser, url) => {
    const { ctx, page, errors } = await boot(browser, url, { width: 1440, height: 900 });
    for (const level of [1, 2, 10, 16, 20, 30, 33, 40, 47, 49, 50]) {
      // a wizard of the level a run brings there (the cards are a run's own; here only his level, so his mana lasts)
      await page.evaluate((level) => { __vad.run = { ...__vad.run, xp: { level: Math.max(1, level - 2), have: 0 } }; __vad.G.speed = 3; __vad.play(level, { chest: false }); }, level);
      await page.waitForFunction((level) => __vad.G.screen === "play" && __vad.G.game?.level === level, level, { timeout: 15000 });
      await page.evaluate(() => {
        const v = window.__vad, S = (window.__drive = { hands: [], phase: null, killed: 0, total: 0, boss: null });
        S.timer = setInterval(() => {
          const G = v.G, g = G.game;
          if (!g) return;
          S.phase = g.phase; S.killed = g.stats.killed; S.total = g.stats.total;
          if (S.hands.at(-1) !== g.hand) S.hands.push(g.hand);
          if (g.phase === "won" || g.phase === "lost") return;
          g.wizard.hp = g.wizard.maxHp;
          if (G.handSwitchOpen) { if (performance.now() - G.handSwitchOpen > 450) { v.press(60, 0.7, "midi"); v.lift(60); } return; }
          if (S.held != null) { if (performance.now() > S.heldTill) { v.lift(S.held); S.held = null; } return; }
          const w = g.wizard, E = g.enemies.find((e) => e.K.boss && e.hp > 0), B = E?.boss;
          if (E) S.boss = E.kind;
          if (B && B.tunes) {
            const lines = [...B.lanes, ...B.tunes.filter((s) => (s.x - w.x) * s.dir < 0 && Math.abs(s.x - w.x) < 500).map((s) => s.z)];
            const bad = (z) => lines.filter((q) => Math.abs(q - z) < 0.2).length;
            if (bad(w.z)) {
              const free = [0.2, 0.5, 0.8].map((z) => ({ z, bad: bad(z) })).sort((a, b) => a.bad - b.bad || Math.abs(a.z - w.z) - Math.abs(b.z - w.z))[0];
              if (Math.abs(free.z - w.z) > 0.05) { S.held = g.H.move[free.z < w.z ? "up" : "down"]; S.heldTill = performance.now() + 130; v.press(S.held, 0.7, "midi"); return; }
            }
          }
          const n = v.want;
          if (n != null) { v.press(n, 0.7, "midi"); v.lift(n); }
        }, 60);
      });
      await page.waitForFunction(() => /won|lost/.test(window.__drive.phase || ""), null, { timeout: 300000 });
      const end = await page.evaluate(() => { clearInterval(window.__drive.timer); return window.__drive; });
      assert.equal(end.phase, "won", `level ${level}: won`);
      assert.equal(end.killed, end.total, `level ${level}: every creature`);
      if (BOSSES[level]) { assert.equal(end.boss, BOSSES[level], `the ${BOSSES[level]} came`); assert.ok(end.hands.length >= 2, `it turns hands (${end.hands.join(" then ")})`); }
      else assert.equal(end.hands.length, 1, `level ${level}: one hand`);
      await page.waitForTimeout(400);
      await page.evaluate(() => { __vad.G.speed = 1; __vad.toTitle(); });
    }
    assert.deepEqual(errors, [], "no console errors");
    await ctx.close();
  });
});
