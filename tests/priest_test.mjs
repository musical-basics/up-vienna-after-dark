// The priest, a class of his own (Lionel: "instead of the notes shooting fireballs with the priest, you basically can
// convert the enemies that come to you to fight for you ... The only thing that they cannot convert is the boss. For
// the boss fights they instead have their healing spell become the main spell"). He is picked like a wizard and kept
// in the save; a right note turns a creature a little more instead of hurting it; turned, it fights for him in its
// own way and has a card of its own; a boss cannot be turned, and in a boss fight his notes heal his side; a fair
// player wins a boss level with him. The rules first (fast), then the page.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import * as core from "../web/js/core.js";
import { powersOf, words } from "../web/js/powers.js";
import { convertKind, isCall } from "../web/js/party.js";
import { newRun, revive, afterLevel } from "../web/js/campaign.js";
import { VIENNA, ELISE, playLevel, kitFor } from "../tools/priest-balance.mjs";
import { KIND, TEAM, teamTint } from "../web/js/art/kit.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const cfg = VIENNA, PRIEST = 8;

// a level as a lab: the street's first wave stands where he can play it, and nothing else moves on its own
function lab(level = 1, { wizard = PRIEST, seed = 3 } = {}) {
  const g = core.createGame({ cfg, level, seed, wizard, fire: "each" });
  g.wizard.hp = g.wizard.maxHp = 1e6;
  return g;
}
const run = (g, s) => { for (let t = 0; t < s; t += 0.05) core.step(g, 0.05); };
const drained = (g) => core.drain(g);
// play one creature's music, note by note, as a player who knows it
function playOn(g, e) {
  const P = g.phrases[e.phrase];
  for (let i = 0; i < P.notes.length; i++) {
    const A = g.attack && g.attack.phrase === e.phrase ? g.attack : null, n = A ? P.notes[core.wants(P, A)[0]] : P.notes[0];
    core.keyDown(g, n); core.keyUp(g, n);
    run(g, 0.12);
  }
  run(g, 0.6);
}
// the nearest creature with music over it, in reach
function ready(g, but = () => true) {
  for (let t = 0; t < 30; t += 0.1) {
    const e = g.enemies.filter((o) => o.hp > 0 && o.phrase && !o.K.boss && core.onScreen(g, o) && core.inRange(g, o) && !core.spoken(g, o) && but(o)).sort((a, b) => core.dist(g, a) - core.dist(g, b))[0];
    if (e) return e;
    core.move(g, "right", true, "t"); run(g, 0.1); core.move(g, "right", false, "t");
  }
  return null;
}

/* -------------------------------------------------------------------------------------- picking him -- */
test("the priest is the eighth to choose: his own spell, no fireballs, his notes turn", () => {
  const Z = cfg.wizards[PRIEST];
  assert.ok(Z && Z.priest, "wizard 8 is the priest");
  assert.equal(Z.spell, "hymn");
  assert.equal(Object.keys(cfg.wizards).length, 8);
  for (const s of [Z.name, cfg.spells.hymn.name, cfg.spells.hymn.says]) assert.ok(s && !s.includes("\u2014"), `no em dashes: ${s}`);
  const P = powersOf(cfg, {}, 0, null, PRIEST, {});
  assert.equal(P.priest, true);
  assert.equal(powersOf(cfg, {}, 0, null, 1, {}).priest, false, "Edward is no priest");
  // his cards say what they do for him
  assert.match(words(cfg, "force", 1, "hymns", "hymn"), /turns/);
  assert.match(words(cfg, "force", 1, "fireballs"), /hits/);
});

/* ----------------------------------------------------------------------------- a note turns, not hurts -- */
test("a right note turns a creature a little instead of hurting it; its music played through, it changes sides", () => {
  const g = lab(3), e = ready(g);      // (level 3: three notes to a creature's music; level 1 has one, and one note turns it)
  assert.ok(e, "somebody to play");
  const hp = e.hp, P = g.phrases[e.phrase];
  assert.ok(P.notes.length > 1);
  const first = P.notes[0];
  core.keyDown(g, first); core.keyUp(g, first);
  run(g, 0.8);
  assert.equal(e.hp, hp, "no harm done by his note");
  assert.ok(e.faith > 0 && e.faith < hp, `it is turning (${e.faith} of ${hp})`);
  assert.ok(!g.bolts.some((b) => b.spell === "fire"), "no fireball");
  const evs = drained(g);
  assert.ok(evs.some((v) => v.type === "fire" && v.spell === "hymn"), "his note flies as a hymn");
  // the rest of the music
  for (let i = 1; i < P.notes.length; i++) { const A = g.attack, n = P.notes[core.wants(P, A)[0]]; core.keyDown(g, n); core.keyUp(g, n); run(g, 0.12); }
  run(g, 0.8);
  const out = drained(g);
  assert.ok(out.some((v) => v.type === "converted" && v.enemy === e.id), "converted");
  assert.ok(!g.enemies.some((o) => o.id === e.id), "no longer among his enemies");
  const a = g.allies.find((o) => o.id === e.id);
  assert.ok(a && a.convert && a.hp > 0, "fighting for him");
  assert.equal(a.kind, e.kind, "the same creature");
  assert.equal(g.stats.converted, 1);
  assert.equal(g.stats.killed, 1, "it counts as beaten for the level");
  assert.ok(g.stats.coins + g.coins.reduce((n, c) => n + (c.value || 1), 0) > 0 || g.stats.dropped > 0, "and pays as beating it would");
  // Edward, the same music: it is hurt
  const h = lab(3, { wizard: 1 }), f = ready(h), was = f.hp;
  core.keyDown(h, h.phrases[f.phrase].notes[0]); run(h, 0.8);
  assert.ok(f.hp < was, "a fireball hurts");
});

test("blows from his side wear a creature down to what he has turned of it, and then it turns", () => {
  const g = lab(3), e = ready(g);
  const n = g.phrases[e.phrase].notes[0];
  core.keyDown(g, n); core.keyUp(g, n); run(g, 0.8);
  g.attack = null;
  assert.ok(e.faith > 0 && !e.turned, "turning, not turned");
  core.harm(g, e, e.hp - e.faith + 0.01, "sword");
  assert.ok(g.allies.some((a) => a.id === e.id && a.convert), "turned, not killed");
});

/* ---------------------------------------------------------------- a convert fights, and has its card -- */
test("each convert fights in its own way: a thrower throws, a charger charges, a flyer dives, the rest strike", () => {
  const E = cfg.enemies;
  assert.ok(convertKind(cfg, E.bluerat).dart && convertKind(cfg, E.jack).dart && convertKind(cfg, E.skeleton).dart, "throwers throw");
  assert.ok(convertKind(cfg, E.horse).charge, "the horse charges");
  assert.ok(convertKind(cfg, E.hedgehog).charge?.roll, "the hedgehog rolls");
  assert.ok(convertKind(cfg, E.crow).fly && convertKind(cfg, E.bat).fly, "who flies, dives");
  for (const k of ["mouse", "scarecrow", "mummy", "cup", "soldier", "frog", "snowman", "operaghost"]) assert.equal(convertKind(cfg, E[k]).way, "strike", k);
});

test("a convert fights for him, and its card makes it do its own attack at once (and heals nothing)", () => {
  const g = lab(1), e = ready(g);
  playOn(g, e);
  const a = g.allies.find((o) => o.id === e.id && o.convert);
  assert.ok(a, "converted");
  drained(g);
  // it goes for whoever comes, and hurts them
  let card = null, hit = 0;
  for (let t = 0; t < 40 && !card; t += 0.1) {
    run(g, 0.1);
    for (const v of drained(g)) if (v.type === "harm" && v.by === "convert") hit++;
    if (isCall(a.phrase)) card = a.phrase;
    if (!g.enemies.some((o) => o.hp > 0)) break;
  }
  assert.ok(card, "its card is up");
  assert.equal(g.phrases[card].notes.length, 1, "one note, like a friend's");
  const others = core.openPhrases(g);
  assert.equal(others.get(g.phrases[card].notes[0]), card, "and nothing else begins on it");
  a.hp = Math.round(a.maxHp * 0.5);
  const was = a.hp;
  g.attack = null;
  assert.equal(core.keyDown(g, g.phrases[card].notes[0]), "right");
  const evs = drained(g);
  const call = evs.find((v) => v.type === "call" && v.ally === a.id);
  assert.ok(call, "called");
  assert.equal(a.hp, was, "not healed: nothing heals a convert (Lionel, 2026-12-04)");
  assert.ok(call.enemy ? (a.run || a.leap || a.dive || g.bolts.some((b) => b.from === a.id)) : true, "and at them at once");
  assert.equal(a.phrase, null, "its card waits a while before it is back");
  run(g, 6);
  for (const v of drained(g)) if (v.type === "harm" && v.by === "convert") hit++;
  assert.ok(hit > 0 || g.stats.by.convert > 0, "it hurt somebody");
});

test("converts are never in the army he keeps, never counted toward its limit; more than he may have go home (they are kept apart: converts_stay_test)", () => {
  const g = lab(3), most = cfg.priest.most;
  assert.ok(most >= 8, "at least eight at once");
  // turn a crowd of them, quickly
  let home = 0;
  for (let i = 0; i < most + 3; i++) {
    const e = core.spawnOne(g, { kind: "mouse", at: 200 + i * 10, notes: g.enemies.find((o) => o.pool)?.pool || [] }, i);
    e.z = 0.5; e.faith = e.hp;
    core.harm(g, e, 0.01, "sword");
  }
  for (const v of drained(g)) if (v.type === "converted" && v.home) home++;
  assert.equal(g.allies.filter((a) => a.convert && a.hp > 0).length, most, `${most} at once`);
  assert.equal(home, 3, "the rest go home");
  assert.equal(g.leaving.length, 3);
  run(g, 8);
  assert.equal(g.leaving.length, 0, "and are gone");
  const s = core.score(g);
  assert.ok(s.allies.every((a) => !String(a.id).match(/^\d+$/)), "the score keeps only his soldiers");
  const r = newRun(3); r.wizard = PRIEST;
  r.allies = [{ id: "a1", kind: "swordsman", name: "Jakob", power: 1.1 }];
  const g2 = core.createGame({ cfg, level: 3, seed: 3, wizard: PRIEST, allies: r.allies });
  g2.wizard.hp = g2.wizard.maxHp = 1e6;
  const e2 = ready(g2); playOn(g2, e2);
  assert.ok(g2.allies.some((a) => a.convert));
  g2.phase = "won";
  afterLevel(cfg, r, 3, core.score(g2));
  assert.deepEqual(r.allies.map((a) => a.id), ["a1"], "the army is as it was");
  assert.equal(r.converts.length, g2.allies.filter((a) => a.convert && a.hp > 0).length, "the converts are kept beside it, not in it");
  // a full army (recruit.party): he still converts, and the army is still full, not over
  const full = newRun(4); full.wizard = PRIEST;
  const kinds = Object.keys(cfg.allies.kinds);
  full.allies = Array.from({ length: cfg.recruit.party }, (_, i) => ({ id: "a" + (i + 1), kind: kinds[i % kinds.length], name: "N" + i, power: 1.1 }));
  const g3 = core.createGame({ cfg, level: 3, seed: 3, wizard: PRIEST, allies: full.allies });
  g3.wizard.hp = g3.wizard.maxHp = 1e6;
  for (let i = 0; i < 4; i++) { const e = core.spawnOne(g3, { kind: "mouse", at: 300 + i * 10, notes: g3.enemies.find((o) => o.pool)?.pool || [] }, i); e.z = 0.5; e.faith = e.hp; core.harm(g3, e, 0.01, "sword"); }
  assert.equal(g3.allies.filter((a) => a.convert).length, 4, "converted with a full army");
  assert.equal(core.score(g3).allies.length, cfg.recruit.party, "only his soldiers in the score");
  g3.phase = "won";
  afterLevel(cfg, full, 3, core.score(g3));
  assert.equal(full.allies.length, cfg.recruit.party, "the army is full, not over");
  assert.equal(full.converts.length, 4, "and the four converts are kept beside it");
});

/* --------------------------------------------------------------------------------- a boss fight -- */
function bossFight(level = 10, control = "piano") {
  const L = cfg.levels.find((l) => l.n === level), c = { ...cfg, levels: [{ ...L, waves: [L.waves.at(-1)] }] };
  const g = core.createGame({ cfg: c, level, seed: 3, wizard: PRIEST, fire: "each", control, allies: [{ id: "a1", kind: "swordsman", name: "Jakob", power: 1.1 }] });
  g.wizard.hp = g.wizard.maxHp = 1e6;
  for (let t = 0; t < 20 && !(g.enemies.find((e) => e.K.boss)?.boss?.state === "fight"); t += 0.1) { if (g.phase === "intro") { core.keyDown(g, 0); } run(g, 0.1); }
  return g;
}
test("a boss cannot be turned: his notes on its music do nothing to it, he is told so once, and they heal his side", () => {
  const g = bossFight(10), B = g.enemies.find((e) => e.K.boss);
  assert.equal(B.boss.state, "fight", "the boss is there");
  const a = g.allies[0];
  a.hp = Math.round(a.maxHp * 0.3);
  const hp = B.hp, was = a.hp;
  drained(g);
  for (let k = 0; k < 2; k++) {
    const P = g.phrases[B.phrase];
    for (let i = 0; i < P.notes.length; i++) { const A = g.attack && g.attack.phrase === B.phrase ? g.attack : null, n = A ? P.notes[core.wants(P, A)[0]] : P.notes[0]; core.keyDown(g, n); core.keyUp(g, n); run(g, 0.1); }
    run(g, 0.4);
  }
  const evs = drained(g);
  assert.ok(!(B.faith > 0), "no faith in a boss");
  assert.ok(B.hp >= hp - (g.stats.by.ally || 0) - (g.stats.by.cat || 0) - 0.01 && !evs.some((v) => v.type === "hit" && v.enemy === B.id && v.by === "fire"), "his notes do it no harm");
  assert.equal(evs.filter((v) => v.type === "unconvertible").length, 1, "told once");
  assert.ok(a.hp > was, `his side is healed (${was} -> ${a.hp})`);
  assert.ok(g.stats.mended > 0);
  assert.ok(evs.some((v) => v.type === "fire" && v.spell === "balm"), "a light flies to whom it heals");
});

test("in a boss fight with too few converts, the street's own wander in to be turned; nobody of his hurts them, and they hurt nobody", () => {
  const g = bossFight(10);
  g.followT = 0;
  run(g, 0.2);
  const f = g.enemies.find((e) => e.follower);
  assert.ok(f, "one has come");
  for (let t = 0; t < 12; t += 0.1) { run(g, 0.1); }
  assert.ok(f.hp === f.maxHp || f.turned, "his side leaves it alone");
  assert.ok(Math.abs(f.x - g.wizard.x) >= cfg.priest.boss.followers.near - 5 || f.turned, "it stops short of him");
});

test("a priest wins a boss level: the waves turned, the boss beaten by his side (level 10, a fair player)", () => {
  const r = playLevel(cfg, 10, { wizard: PRIEST, seed: 11 });
  assert.ok(r.won, `won (${r.lost ? "lost" : "unfinished"} after ${r.t.toFixed(0)} s)`);
  assert.ok(r.converted >= 5, `converted ${r.converted}`);
  assert.ok(r.sideAtBoss >= 5, `his side at the boss: ${r.sideAtBoss}`);
  assert.ok(r.g.stats.by.convert > 0, "converts did the fighting");
});

test("the left hand and the Music Box: converting works in a left-hand level and in Für Elise's boss", () => {
  const L = cfg.levels.find((l) => l.n === 2 && l.hand === "l") || cfg.levels.find((l) => l.hand === "l");
  assert.ok(Object.keys(L.extras.l).some(isCall), "a left hand's convert cards");
  const g = core.createGame({ cfg, level: L.n, seed: 3, wizard: PRIEST });
  g.wizard.hp = g.wizard.maxHp = 1e6;
  const e = ready(g); playOn(g, e);
  assert.ok(g.allies.some((a) => a.convert), `converted in level ${L.n} (left hand)`);
  const box = playLevel(ELISE, 10, { wizard: PRIEST, seed: 11, most: 400 });
  assert.ok(box.won, `the Music Box beaten (${box.t.toFixed(0)} s)`);
});

test("keyboard and mouse: an aimed hymn turns a creature, and on a boss it heals", () => {
  const g = core.createGame({ cfg, level: 1, seed: 3, wizard: PRIEST, control: "mouse" });
  g.wizard.hp = g.wizard.maxHp = 1e6;
  const e = ready(g);
  for (let i = 0; i < 12 && !e.turned; i++) { core.fireAimed(g, e.x, e.z, (e.y || 0) + 40); run(g, 0.35); g.wizard.mana = g.wizard.maxMana; }
  assert.ok(e.turned, "turned by aimed notes");
  assert.ok(g.allies.some((a) => a.id === e.id && a.convert));
  // a boss: what lands on it heals his side
  const b = bossFight(10, "mouse"), B = b.enemies.find((o) => o.K.boss), a = b.allies[0];
  a.hp = Math.round(a.maxHp * 0.3);
  const was = a.hp, hp = B.hp;
  for (let i = 0; i < 6; i++) { core.fireAimed(b, B.x, B.z, (B.y || 0) + 120); run(b, 0.35); b.wizard.mana = b.wizard.maxMana; }
  assert.ok(!(B.faith > 0) && B.hp >= hp - (b.stats.by.ally || 0) - 0.01, "the boss is not turned, nor hurt by him");
  assert.ok(a.hp > was || b.stats.mended > 0, `his side healed (${was} -> ${a.hp})`);
});

test("hard mode: the priest's rules hold (creatures hit twice as hard, and he still turns them)", () => {
  const g = core.createGame({ cfg, level: 3, seed: 3, wizard: PRIEST, difficulty: "hard" });
  g.wizard.hp = g.wizard.maxHp = 1e6;
  const e = ready(g); playOn(g, e);
  assert.ok(g.allies.some((a) => a.convert));
});

/* ---------------------------------------------------------------------- how he and his converts look -- */
// (Lionel, after playing him: "The priest is for some reason still shooting fireballs ... when you convert one of the
// enemies, like the pink rat, they should switch colors so that they look like they're on your side ... I think it's
// green.")
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const hueOf = ([r, g, b]) => { const M = Math.max(r, g, b), m = Math.min(r, g, b), c = M - m; if (!c) return 0; const h = M === r ? ((g - b) / c) % 6 : M === g ? (b - r) / c + 2 : (r - g) / c + 4; return (h * 60 + 360) % 360; };
test("his side's colour is his soldiers' green, and a convert is painted in it: the pink rat goes green, its key stays gold", () => {
  assert.equal(TEAM.rim, KIND.swordsman.col, "the converts' outline is the soldiers'");
  for (const k of ["swordsman", "archer", "knight", "mage", "cannon"]) assert.equal(KIND[k].col, TEAM.rim, `${k} wears it`);
  const soldier = hueOf(hex("#2fae6a"));
  for (const pink of ["#ff8fb1", "#e0668f", "#b4486f", "#ffd6e0", KIND.mouse.col]) {
    const out = teamTint(...hex(pink));
    assert.ok(Math.abs(hueOf(out) - soldier) < 4, `${pink} turns to the soldiers' green (hue ${Math.round(hueOf(out))})`);
    assert.ok(out[1] > out[0] + 0.2, `${pink}: green, plainly`);
  }
  for (const other of [KIND.bluerat.col, KIND.hedgehog.col, KIND.jack.col, KIND.horse.col]) assert.ok(Math.abs(hueOf(teamTint(...hex(other))) - soldier) < 4, `${other} too`);
  assert.deepEqual(teamTint(...hex("#2fae6a")).map((v) => Math.round(v * 255)), [0x2f, 0xae, 0x6a], "the soldiers' own green is left as it is");
  for (const keep of ["#e8c46a", "#ffffff", "#04050d", "#8a94b0", "#ffd9b8"]) assert.deepEqual(teamTint(...hex(keep)), hex(keep), `${keep} (gold, white, black, steel, skin) stays`);
});
test("his notes are hymns whatever colour card he has: a red, blue or purple card never makes them a coloured fireball", () => {
  for (const c of ["red", "blue", "purple"]) {
    const g = core.createGame({ cfg, level: 3, seed: 3, wizard: PRIEST, fire: "each", cards: { [c]: 1 } });
    g.wizard.hp = g.wizard.maxHp = 1e6;
    const e = ready(g), n = g.phrases[e.phrase].notes[0];
    core.keyDown(g, n); core.keyUp(g, n);
    core.step(g, 0.02);
    const sent = core.drain(g).filter((v) => v.type === "fire");
    assert.ok(sent.length && sent.every((v) => v.spell === "hymn"), `${c}: sent as a hymn (${sent.map((v) => v.spell + "/" + v.fire)})`);
    assert.ok(g.bolts.every((b) => b.spell === "hymn"), `${c}: every note in the air is a hymn`);
    run(g, 1);
    const hits = core.drain(g).filter((v) => v.type === "hit");
    assert.ok(hits.length && hits.every((v) => v.spell === "hymn"), `${c}: lands as a hymn`);
    assert.ok(!core.drain(g).some((v) => v.type === "kill"), `${c}: nobody burnt`);
  }
});

/* ------------------------------------------------------------------------------------------ the save -- */
test("the save keeps the class: a stored run with the priest comes back with the priest", () => {
  const r = newRun(9); r.wizard = PRIEST;
  const back = revive(JSON.parse(JSON.stringify(r)), cfg);
  assert.equal(back.wizard, PRIEST);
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

test("E2E: a full army and converts: the corner list is the soldiers' bars and one line for the converts", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const phone of [false, true]) {
      const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: phone, hasTouch: phone });
      await ctx.addInitScript(() => { try { localStorage.setItem("vad-analytics", "off"); } catch { /* */ } });
      const page = await ctx.newPage(), errors = [];
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
      await page.goto(url);
      await page.evaluate((o) => { localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)); localStorage.removeItem("vienna-after-dark-run"); }, OPTS);
      const kinds = Object.keys(cfg.allies.kinds), list = Array.from({ length: cfg.recruit.party }, (_, i) => kinds[i % kinds.length]).join(",");
      await page.goto(`${url}?level=41&seed=7&chest=0&wizard=8&party=${list}`);
      await page.waitForFunction(() => window.__vad && __vad.G.screen === "play" && __vad.G.game, null, { timeout: 30000 });
      const seen = await page.evaluate(async () => {
        const v = __vad, g = v.G.game, core = v.core, pool = g.enemies.find((o) => o.pool)?.pool || [];
        g.phase = "fight";
        for (let i = 0; i < 5; i++) { const e = core.spawnOne(g, { kind: "mouse", at: g.wizard.x + 200 + i * 20, notes: pool }, i); e.z = 0.5; e.faith = e.hp; core.harm(g, e, 0.01, "sword"); }
        const keep = setInterval(() => { g.wizard.hp = g.wizard.maxHp; for (const a of g.allies) a.hp = Math.max(a.hp, 1); }, 50);
        await new Promise((r) => setTimeout(r, 800));
        clearInterval(keep);
        const f = document.getElementById("friends"), b = f.getBoundingClientRect(), cv = f.querySelector(".fr.cv");
        return { priest: g.P.priest, soldiers: g.allies.filter((a) => !a.convert).length, converts: g.allies.filter((a) => a.convert).length, many: f.classList.contains("many"), pips: f.querySelectorAll(".fr.pip").length, cv: cv && cv.textContent, cvTop: cv && Math.round(cv.getBoundingClientRect().top - b.top), height: Math.round(b.height), bottom: Math.round(b.bottom), screen: innerHeight, army: v.run.allies.length };
      });
      const tag = phone ? "phone" : "desk";
      assert.equal(seen.priest, true, `${tag}: the priest`);
      assert.equal(seen.soldiers, cfg.recruit.party, `${tag}: a full army`);
      assert.equal(seen.converts, 5, `${tag}: and five converts besides`);
      assert.equal(seen.many, true, `${tag}: bars for the army`);
      assert.equal(seen.pips, cfg.recruit.party, `${tag}: a bar for every soldier, none for a convert`);
      assert.match(seen.cv || "", /5 converted/, `${tag}: the converts in one line`);
      assert.equal(seen.cvTop, 0, `${tag}: on top of the bars`);
      assert.ok(seen.height <= 150 && seen.bottom < seen.screen * 0.6, `${tag}: the list stays in its corner (${seen.height}px high, ends at ${seen.bottom} of ${seen.screen})`);
      assert.equal(seen.army, cfg.recruit.party, `${tag}: the army he keeps is not over its limit`);
      assert.deepEqual(errors, [], `${tag}: no console errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: the priest on the title's picker (desk and phone), chosen, kept after a reload, and converting in a level", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const tag = `${size.width}x${size.height}`, phone = size.width < 600;
      const ctx = await browser.newContext({ viewport: size, isMobile: phone, hasTouch: phone, deviceScaleFactor: 1 });
      await ctx.addInitScript(() => { try { localStorage.setItem("vad-analytics", "off"); } catch { /* */ } });
      const page = await ctx.newPage(), errors = [];
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
      await page.goto(url);
      await page.evaluate((o) => { localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)); localStorage.removeItem("vienna-after-dark-run"); }, OPTS);
      await page.goto(url);
      await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
      // the picker: one before Edward is the priest
      await page.evaluate(() => __vad.UI.openWizards(__vad.toTitle));
      await page.waitForSelector("#wizards.show, #wizards.on, #wizards:not([hidden])");
      await page.evaluate(() => __vad.UI.lookWizard(-1));
      assert.equal(await page.textContent("#wz-name"), "Brother Anselm", `${tag}: the priest, after the seventh`);
      assert.match(await page.textContent("#wz-stats"), /Conversion/, `${tag}: his notes convert`);
      assert.match(await page.textContent("#wz-spell"), /Hymn/);
      await page.waitForTimeout(300);
      await page.evaluate(() => __vad.UI.okWizard());
      assert.equal(await page.evaluate(() => __vad.run.wizard), 8, `${tag}: chosen`);
      await page.reload();
      await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
      assert.equal(await page.evaluate(() => __vad.run.wizard), 8, `${tag}: kept after a reload`);
      assert.match(await page.textContent("#wiz-name"), /Brother Anselm/, `${tag}: on the title`);
      // a level: he converts, and whoever he converted fights on his side
      await page.evaluate(() => { __vad.G.speed = 2; __vad.play(1, { chest: false }); });
      await page.waitForFunction(() => __vad.G.screen === "play" && __vad.G.game?.level === 1, null, { timeout: 15000 });
      assert.equal(await page.evaluate(() => __vad.G.game.P.priest), true, `${tag}: the priest plays`);
      await page.evaluate(() => {
        const v = window.__vad;
        window.__drive = setInterval(() => { const g = v.G.game; if (!g || /won|lost/.test(g.phase)) return; const n = v.want; if (n != null) { v.press(n, 0.7, "midi"); v.lift(n); } }, 80);
      });
      await page.waitForFunction(() => (__vad.G.game?.stats.converted || 0) >= 2, null, { timeout: 60000 });
      const seen = await page.evaluate(() => { clearInterval(window.__drive); const g = __vad.G.game, a = g.allies.find((o) => o.convert && o.hp > 0); const act = a && __vad.G.stage.actors.get(a.id); return { converted: g.stats.converted, actor: !!act && act.ally && act.convert, friends: document.getElementById("friends").textContent }; });
      assert.ok(seen.actor, `${tag}: the convert is drawn on his side`);
      assert.match(seen.friends, /converted/, `${tag}: the converts in the corner`);
      await page.evaluate(() => { __vad.G.speed = 1; __vad.toTitle(); });
      assert.deepEqual(errors, [], `${tag}: no console errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});

test("E2E: his notes fly as sung notes of light, never as fireballs (a red card too), and a converted pink rat wears his soldiers' green (desk and phone)", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const phone of [false, true]) {
      const tag = phone ? "phone" : "desk";
      const ctx = await browser.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: phone, hasTouch: phone });
      await ctx.addInitScript((o) => { try { localStorage.setItem("vad-analytics", "off"); localStorage.setItem("vienna-after-dark-cc", JSON.stringify(o)); } catch { /* */ } }, OPTS);
      const page = await ctx.newPage(), errors = [];
      page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
      page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });
      await page.goto(`${url}?level=1&seed=7&chest=0&wizard=8&party=swordsman&cards=red:1`);
      await page.waitForFunction(() => window.__vad && __vad.G.screen === "play" && __vad.G.game?.enemies.some((o) => o.pool), null, { timeout: 30000 });
      const flight = await page.evaluate(async (phone) => {
        const v = __vad, g = v.G.game, core = v.core, pool = g.enemies.find((o) => o.pool).pool;
        g.wizard.hp = g.wizard.maxHp = 1e6; g.phase = "fight"; g.enemies.length = 0;
        const mice = (phone ? [250, 310] : [330, 470]).map((d, i) => { const e = core.spawnOne(g, { kind: "mouse", at: g.wizard.x + d, notes: pool }, i); e.z = 0.5; e.hp = e.maxHp = 40; if (!e.phrase) core.givePhrase(g, e); return e; });
        for (const e of mice) { const n = g.phrases[e.phrase].notes[0]; v.press(n, 0.7, "midi"); v.lift(n); }
        let most = { marbles: 0, notes: 0 }, spells = new Set();
        for (let i = 0; i < 30; i++) { await new Promise((r) => requestAnimationFrame(r)); const b = v.G.art.boltLooks(); most = { marbles: Math.max(most.marbles, b.marbles), notes: Math.max(most.notes, b.notes) }; for (const B of v.G.stage.bolts.values()) spells.add(B.spell + "/" + B.fire); }
        return { ...most, spells: [...spells], red: g.P.fires.includes("red") };
      }, phone);
      assert.ok(flight.red, `${tag}: he has the red card`);
      assert.ok(flight.notes >= 1, `${tag}: his notes are drawn as notes (${JSON.stringify(flight)})`);
      assert.equal(flight.marbles, 0, `${tag}: and no fireball marble at all`);
      assert.ok(flight.spells.every((s) => s.startsWith("hymn/")), `${tag}: every one a hymn (${flight.spells})`);
      // a pink rat converted: his soldiers' green and outline; one still wild keeps its pink
      const look = await page.evaluate(async () => {
        const v = __vad, g = v.G.game, core = v.core;
        g.enemies.length = 0; g.bolts.length = 0;
        const rat = core.spawnOne(g, { kind: "mouse", at: g.wizard.x + 120, notes: [] }, 0); rat.z = 0.6; rat.faith = rat.hp; core.harm(g, rat, 0.01, "sword");
        // (the wild one sturdy: the soldier and the convert beside it fight it, and it must still be there to be looked at;
        // a mouse of 5 lasted about the 2.2 s, and the test failed or passed by how quickly the page had loaded)
        const wild = core.spawnOne(g, { kind: "mouse", at: g.wizard.x + 200, notes: [] }, 1); wild.z = 0.3; wild.hp = wild.maxHp = 1e6;
        await new Promise((r) => setTimeout(r, 2200));      // (the gold of its turning has faded)
        const soldier = g.allies.find((a) => !a.convert);
        return { convert: g.allies.some((a) => a.convert && a.id === rat.id), rat: v.G.art.toyLook(rat.id), wild: v.G.art.toyLook(wild.id), soldier: v.G.art.toyLook(soldier.id), friends: document.querySelector("#friends .fr.cv") && getComputedStyle(document.querySelector("#friends .fr.cv")).borderColor, chip: getComputedStyle(document.querySelector("#friends .fr:not(.cv)")).borderColor };
      });
      assert.ok(look.convert, `${tag}: the rat is his`);
      assert.equal(look.rat.team, true, `${tag}: painted for his side`);
      assert.equal(look.rat.rim, look.soldier.rim, `${tag}: the soldiers' outline (${look.rat.rim})`);
      assert.equal(look.rat.rim, TEAM.rim);
      assert.ok(Math.abs(hueOf(hex(look.rat.most)) - hueOf(hex("#2fae6a"))) < 6, `${tag}: mostly the soldiers' green (${look.rat.most})`);
      assert.equal(look.wild.team, false, `${tag}: the wild one is not`);
      assert.equal(look.wild.most, KIND.mouse.col, `${tag}: and keeps its pink`);
      assert.equal(look.friends, look.chip, `${tag}: the converts' line in the corner is green like the soldiers' chips`);
      assert.deepEqual(errors, [], `${tag}: no console errors`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
});
