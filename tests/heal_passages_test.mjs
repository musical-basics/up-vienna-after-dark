// A soldier's green notes are a short passage now, not one note (Lionel, 2026-12-04, #3969): "also the healing passages
// are too easy. It shouldn't just be one note to heal your ally. The healing passages should take from a smaller
// subsection of passages that are shorter than the usual ones from the enemies but still longer than just one note."
//
// What is held here: every level's green notes come from the few in config.js (allies.passages), are never one note,
// are shorter than the level's usual enemy card (the median; the coordinator's review of #3969: "shorter than the USUAL
// ones") and lie within the hand's keys; played through they heal, a part of one does not; and a green passage and an
// enemy's music never take each other's notes. Bells and a convert's card stay one note.
import test from "node:test";
import assert from "node:assert/strict";
import * as core from "../web/js/core.js";
import { isHeal, isCall } from "../web/js/party.js";
import { buildPhrase, isWhite, firsts } from "../web/js/phrases.js";
import { healLength, usualOf } from "../web/js/levels.js";
import { CONFIG } from "../web/js/config.js";
import { VIENNA, ELISE } from "../tools/priest-balance.mjs";

const POOL = CONFIG.allies.passages, A = CONFIG.allies;
const SOLDIERS = () => [{ id: "a1", kind: "swordsman", name: "Anton", power: 1.1 }, { id: "a2", kind: "knight", name: "Poldi", power: 1.1 }, { id: "a3", kind: "archer", name: "Ferdl", power: 1.1 }];
const lab = (cfg, level, o = {}) => { const g = core.createGame({ cfg, level, seed: 3, wizard: 1, fire: "each", allies: SOLDIERS(), ...o }); g.wizard.hp = g.wizard.maxHp = 1e6; return g; };
const run = (g, s) => { for (let t = 0; t < s; t += 0.05) core.step(g, 0.05); };
const press = (g, n) => { const r = core.keyDown(g, n); core.keyUp(g, n); return r; };
const LETTER = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const word = (m) => LETTER[m % 12] + (Math.floor(m / 12) - 1);
const midi = (w) => { const m = /^([A-G])(\d)$/.exec(w); return 12 * (+m[2] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]]; };
// two cards that begin on the same note: which of them a note is for could not be told
const meet = (p, q) => firsts(p).some((n) => firsts(q).includes(n));
const levelsOf = (cfg) => [...cfg.levels, ...(cfg.stops || [])];
// the lengths of the enemy cards a level has in a hand (any hand's, when no wave is in it), each creature's music as
// often as it may carry it
function cardsOf(L, h) {
  const of = (w) => w.foes.flatMap((f) => f.notes.map((id) => (L.sets[w.hand] || L.set)[id].notes.length));
  const mine = L.waves.filter((w) => w.hand === h).flatMap(of);
  return (mine.length ? mine : L.waves.flatMap(of)).sort((a, b) => a - b);
}
// a soldier hurt, the street's creatures sent far off, till his green notes are up
function greenOver(g, a, left = 0.2) {
  for (const e of g.enemies) e.x = g.wizard.x + 9000;
  a.hp = a.maxHp * left;
  for (let t = 0; t < 4 && !isHeal(a.phrase); t += 0.05) core.step(g, 0.05);
  assert.ok(isHeal(a.phrase), `green notes over ${a.name}`);
  return g.phrases[a.phrase];
}

/* --------------------------------------------------------------------------- the passages themselves -- */
test("every level's green notes are a passage from the few: never one note, shorter than its usual enemy card, in the hand's keys; bells and a convert's card stay one note", () => {
  const short = [], tally = {}, mid = {};
  for (const [cfg, tag] of [[VIENNA, "Vienna"], [ELISE, "Elise"]]) for (const L of levelsOf(cfg)) for (const [h, ex] of Object.entries(L.extras)) {
    const where = `${tag} ${L.n} ${h}`, heals = Object.values(ex).filter((p) => p.heal), cards = cardsOf(L, h), usual = cards[Math.floor(cards.length / 2)];
    assert.equal(heals.length, POOL[h].length, `${where}: one of each of the ${POOL[h].length}`);
    const len = heals[0].notes.length;
    assert.equal(usualOf(cards), usual);
    assert.equal(len, healLength(CONFIG, usual), `${where}: as long as the rule says`);
    assert.equal(len, Math.max(2, Math.min(4, usual - 1)), `${where}: one fewer than the usual card (${usual}), 2 to 4`);
    tally[`${tag} ${len}`] = (tally[`${tag} ${len}`] || 0) + 1;
    if (tag === "Vienna" && L.n >= 11 && L.n <= 50) mid[len] = (mid[len] || 0) + 1;
    if (usual <= A.passages.least) short.push(`${tag} ${L.n}${h} (usual ${usual})`);
    for (const p of heals) {
      assert.ok(p.notes.length > 1, `${where} ${p.id}: never one note`);
      assert.equal(p.notes.length, len, `${where}: all of one length`);
      if (usual > A.passages.least) assert.ok(p.notes.length < usual, `${where} ${p.id}: ${p.notes.length} notes, shorter than its usual enemy card (${usual})`);
      else assert.equal(p.notes.length, A.passages.least, `${where}: a usual enemy card of ${usual}: as short as a passage goes`);
      assert.ok(POOL[h].some((s) => s.split(" ").slice(0, len).map(midi).join() === p.notes.join()), `${where} ${p.id}: the beginning of one of the few`);
      assert.equal(p.id, "heal:" + p.notes.join("-"));
      // said in words over the card (phrase-names.js), as every card is: what it is, and at the shortest its letters
      assert.ok(p.label && p.label.text && !/\u2014/.test(p.label.text), `${where} ${p.id}: a label (${JSON.stringify(p.label)})`);
      assert.equal(p.label.forms.at(-1).replace(/[^A-G ]/g, "").trim(), p.names.join(" "), `${where} ${p.id}: its shortest label is its notes`);
      if (len >= 3) assert.ok(/(scale|arpeggio|broken chord|Steps)/.test(p.label.text), `${where} ${p.id}: a scale or a chord in words (${p.label.text})`);
      for (const n of p.notes) {
        assert.ok(h === "r" ? n >= 55 && n <= 77 : n >= 43 && n <= 67, `${where} ${p.id}: ${word(n)} within the ${h === "r" ? "right" : "left"} hand's keys`);
        assert.ok(isWhite(n), `${where} ${p.id}: ${word(n)} a white key`);
        for (const v of ["b", "c"]) assert.equal(core.zoneOf({ H: { ...CONFIG.hands[h], ...CONFIG.moves[v][h] } }, n), "note", `${where} ${p.id}: ${word(n)} is a note, not a moving key (${v})`);
      }
    }
    for (const p of Object.values(ex).filter((p) => p.bell || p.call)) assert.equal(p.notes.length, 1, `${where} ${p.id}: still one note`);
  }
  for (const h of ["r", "l"]) assert.ok(POOL[h].length <= 8 && POOL[h].every((s) => s.split(" ").length === A.passages.most), `${h}: a few passages, ${A.passages.most} notes each`);
  // (a level whose usual enemy card is two notes or one cannot have one shorter that is longer than one note: two)
  console.log(`# lengths: ${JSON.stringify(tally)}; Vienna 11 to 50: ${JSON.stringify(mid)}`);
  console.log(`# two notes where the usual enemy card is two or one: ${short.join(", ")}`);
  assert.ok((tally["Vienna 3"] || 0) + (tally["Vienna 4"] || 0) > (tally["Vienna 2"] || 0), "most of Vienna's level-hands play 3 or 4");
});

/* ------------------------------------------------------------------------------- played through: healed -- */
test("a green passage played through heals a soldier, a part of one heals nothing; a longer one heals a little more", () => {
  for (const [cfg, n] of [[VIENNA, 3], [VIENNA, 12], [VIENNA, 51], [VIENNA, 61], [ELISE, 4]]) {
    const g = lab(cfg, n), a = g.allies[0], P = greenOver(g, a), len = P.notes.length;
    assert.equal(len, healLength(CONFIG, usualOf(cardsOf(g.L, g.hand))), `level ${n}: ${len} notes`);
    const hp0 = a.hp;
    for (let i = 0; i < len - 1; i++) {
      assert.equal(press(g, P.notes[i]), "right", `level ${n}: note ${i + 1} of ${len}`);
      core.step(g, 0.05);
      assert.equal(a.hp, hp0, `level ${n}: ${i + 1} of ${len} notes heal nothing`);
      assert.ok(g.attack && g.attack.phrase === P.id && g.attack.heal, "the passage is being played");
    }
    core.drain(g);
    assert.equal(press(g, P.notes[len - 1]), "right");
    const want = Math.round(g.P.heal * g.late.hp * (1 + A.healMore * (len - 1)));
    assert.equal(a.hp, Math.min(a.maxHp, hp0 + want), `level ${n}: healed ${want} (${A.heal} and ${Math.round(A.healMore * (len - 1) * 100)}% more for ${len} notes)`);
    assert.ok(core.drain(g).some((v) => v.type === "heal" && v.ally === a.id), "and says so");
    assert.equal(a.phrase, null, "his card is gone");
    assert.equal(g.attack, null);
  }
});

test("a passage begun and left: no heal, ever; and when its soldier is whole again it is let go", () => {
  const g = lab(VIENNA, 3), a = g.allies[0], P = greenOver(g, a), hp0 = a.hp;
  press(g, P.notes[0]);
  run(g, 3);
  assert.equal(a.hp, hp0, "half of it heals nothing");
  assert.ok(g.attack && g.attack.phrase === P.id, "it waits where he left it");
  a.hp = a.maxHp;                                            // (Mozart, say)
  core.step(g, 0.05);
  assert.equal(a.phrase, null, "no green notes over a soldier who is whole");
  assert.equal(g.attack, null, "and what was begun of them is let go");
  assert.ok(core.drain(g).some((v) => v.type === "lost-attack" && v.phrase === P.id));
});

/* ------------------------------------------------------------------------------ never in each other's way -- */
// a level with somebody to play at, near him, and a soldier with green notes up
function street(level = 3) {
  const g = lab(VIENNA, level), a = g.allies[0];
  for (let t = 0; t < 30 && !g.enemies.some((e) => core.alive(e) && e.phrase && g.phrases[e.phrase].notes.length >= 3); t += 0.1) run(g, 0.1);
  const e = g.enemies.find((o) => core.alive(o) && o.phrase && g.phrases[o.phrase].notes.length >= 3);
  assert.ok(e, "somebody with a card of three notes or more");
  for (const o of g.enemies) if (o !== e) o.x = g.wizard.x + 9000;
  e.x = g.wizard.x + 260; e.z = g.wizard.z; e.vx = 0;
  a.hp = a.maxHp * 0.2;
  for (let t = 0; t < 4 && !isHeal(a.phrase); t += 0.05) { core.step(g, 0.05); e.x = g.wizard.x + 260; }
  assert.ok(isHeal(a.phrase) && core.onScreen(g, e) && core.inRange(g, e), "green notes up, and somebody in reach");
  return { g, a, e, E: g.phrases[e.phrase], H: g.phrases[a.phrase] };
}
// a green passage that begins on a given note (the test's own, where none of the few does)
function greenOn(g, n, then) {
  const id = Object.keys(g.phrases).find((k) => isHeal(k) && g.phrases[k].notes[0] === n) || "heal:" + n + "-" + then;
  g.phrases[id] ||= { ...buildPhrase(id, { text: `${word(n)}q ${word(then)}q` }, null, g.hand), heal: true };
  return id;
}
// the test's own green passage, of exactly these notes
function passage(g, notes) {
  const id = "heal:test-" + notes.join("-");
  g.phrases[id] = { ...buildPhrase(id, { text: notes.map((n) => word(n) + "q").join(" ") }, null, g.hand), heal: true };
  return id;
}
// a white key in the hand's notes that nothing on the screen begins with and that is in none of these
function freeNote(g, but = []) {
  const taken = new Set([...core.openPhrases(g).keys(), ...but]);
  for (let n = 60; n <= 76; n++) if (isWhite(n) && !taken.has(n)) return n;
  throw new Error("no free note");
}

test("no mix-up: a green passage never begins on an enemy's note, and the note an enemy's music wants next is the enemy's", () => {
  const { g, a, e, E, H } = street();
  assert.ok(!g.enemies.some((o) => core.alive(o) && o.phrase && meet(H, g.phrases[o.phrase])), "the passage begins on no note an enemy's music begins with");
  assert.ok(!g.enemies.some((o) => core.alive(o) && o.phrase && o.K.boss && g.phrases[o.phrase].notes.includes(H.notes[0])), "nor on any note of a boss's music");
  assert.equal(core.openPhrases(g).get(H.notes[0]), a.phrase, "its first note is the passage's");
  // he is playing the enemy's music; its next note is where a green passage begins: it stays the enemy's
  assert.equal(press(g, E.notes[0]), "right");
  assert.equal(g.attack.phrase, e.phrase);
  const next = E.notes[1], hp0 = a.hp;
  a.phrase = greenOn(g, next, E.notes[0] === 76 ? 74 : 76);
  core.drain(g);
  assert.equal(press(g, next), "right");
  assert.equal(g.attack && g.attack.phrase, e.phrase, "the enemy's music goes on");
  assert.equal(g.attack.i, 2, "two notes of it");
  assert.equal(a.hp, hp0, "and nobody is healed by it");
  assert.ok(!core.drain(g).some((v) => v.type === "heal" || (v.type === "begin" && isHeal(v.phrase))), "no green passage was begun");
});

test("no mix-up: halfway through a green passage an enemy's note goes to the enemy (unless it is the passage's own next note), and halfway through an enemy's music green notes begin their own passage (nothing healed till it is played)", () => {
  {
    const { g, a, e, E } = street(), hp0 = a.hp, x = freeNote(g, E.notes);
    a.phrase = passage(g, [x, freeNote(g, [...E.notes, x]), x]);
    assert.equal(press(g, x), "right");
    assert.ok(g.attack.heal, "the passage begun");
    core.drain(g);
    assert.equal(press(g, E.notes[0]), "right");
    assert.equal(g.attack.phrase, e.phrase, "the enemy's note begins the enemy's music");
    assert.equal(a.hp, hp0, "the passage left half played heals nothing");
    const said = core.drain(g);
    assert.ok(said.some((v) => v.type === "switch" && v.from === a.phrase && v.to === e.phrase));
    assert.ok(!said.some((v) => v.type === "heal"));
  }
  {
    // a passage whose later note is where an enemy's music begins (allowed now): halfway through it that note is the
    // passage's, as the next note of any music being played is its own; the enemy's is still there to begin after
    const { g, a, e, E } = street(), hp0 = a.hp, x = freeNote(g, E.notes);
    a.phrase = passage(g, [x, E.notes[0]]);
    assert.equal(core.openPhrases(g).get(E.notes[0]), e.phrase, "before it is begun, that note begins the enemy's music");
    assert.equal(press(g, x), "right");
    core.drain(g);
    assert.equal(press(g, E.notes[0]), "right");
    assert.ok(a.hp > hp0, "halfway through the passage: its own next note, and it heals");
    let said = core.drain(g);
    assert.ok(!said.some((v) => v.type === "begin" || v.type === "fire" || v.type === "switch"), "the enemy's music was not begun, nothing flew at it");
    assert.equal(press(g, E.notes[0]), "right");
    assert.equal(g.attack && g.attack.phrase, e.phrase, "played again, the note begins the enemy's music");
    said = core.drain(g);
    assert.ok(said.some((v) => v.type === "begin" && v.phrase === e.phrase) && !said.some((v) => v.type === "heal"));
  }
  {
    const { g, a, e, E, H } = street(), hp0 = a.hp;
    assert.equal(press(g, E.notes[0]), "right");
    assert.notEqual(H.notes[0], E.notes[1]);
    core.drain(g);
    assert.equal(press(g, H.notes[0]), "right");
    assert.equal(g.attack.phrase, H.id, "a green passage begun, as any music is");
    assert.equal(a.hp, hp0, "one note of it heals nothing (it was one note before, and healed at once)");
    assert.ok(!core.drain(g).some((v) => v.type === "fire" || v.type === "heal"), "and it sent nothing at the enemy");
    for (const n of H.notes.slice(1)) assert.equal(press(g, n), "right");
    assert.ok(a.hp > hp0, "played through, it heals");
    assert.ok(core.alive(e));
  }
});

// a player: what the attack wants next; now and then green notes; now and then, halfway, the other music
function player(g, rnd, S) {
  const A0 = g.attack, open = [...core.openPhrases(g).entries()];
  const enemies = open.filter(([, id]) => !isHeal(id) && !isCall(id) && !id.startsWith("ghost:")), greens = open.filter(([, id]) => isHeal(id));
  let n = null, kind = "";
  const wanted = A0 ? core.wants(g.phrases[A0.phrase], A0).map((i) => g.phrases[A0.phrase].notes[i]) : [];
  if (A0 && A0.i > 0 && rnd() < 0.4) {                       // halfway: the other music
    const other = (A0.heal ? enemies : greens).filter(([, id]) => id !== A0.phrase)[0];
    if (other) { n = other[0]; kind = !A0.heal ? "green over enemy" : wanted.includes(n) ? "enemy's first, green's next" : "enemy over green"; }
  }
  if (n == null && A0) { const P = g.phrases[A0.phrase], w = core.wants(P, A0); if (w.length) { n = P.notes[w[0]]; kind = A0.heal ? "green" : "enemy"; } }
  if (n == null && greens.length && rnd() < 0.4) { n = greens[0][0]; kind = "begin green"; }
  if (n == null && enemies.length) { n = enemies[0][0]; kind = "begin enemy"; }
  if (n == null) return;
  const was = A0 && A0.phrase, wantedBy = open.find(([k]) => k === n)?.[1];
  const r = press(g, n), A = g.attack, said = core.drain(g);
  S.events.push(...said);
  S[kind] = (S[kind] || 0) + 1;
  // what was played went where it belongs: the next note of the music being played is its own, whatever else begins on it
  if (A0 && wanted.includes(n)) {
    if (A0.heal) assert.ok(!said.some((v) => v.type === "begin" || v.type === "fire" || v.type === "switch"), `the green passage's next note stays with it (${kind})`);
    else assert.ok(!said.some((v) => v.type === "heal" || (v.type === "begin" && isHeal(v.phrase))), `the enemy's next note stays with it (${kind})`);
  }
  if (kind === "enemy's first, green's next") assert.ok(!A || A.phrase === was, "a note the passage wants next is the passage's");
  if (kind === "green") assert.ok(!A || A.phrase === was, `green: its next note stays with it (${was} -> ${A && A.phrase})`);
  if (kind === "enemy") { assert.ok(!A || !A.heal, `enemy: its next note is never green notes' (${was} -> ${A && A.phrase})`); assert.ok(!said.some((v) => v.type === "heal")); }      // (one whose carrier is gone may go on to another enemy's music: as before)
  if (kind === "enemy over green") { assert.ok(!A || !A.heal, "an enemy's note halfway through green notes is the enemy's"); assert.ok(!said.some((v) => v.type === "heal"), "and heals nobody"); }
  if (kind === "green over enemy") { assert.ok(A && A.phrase === wantedBy && A.heal, "green notes halfway through an enemy's music begin their passage"); assert.ok(!said.some((v) => v.type === "heal"), "which heals nothing yet"); }
  if (kind === "begin green") assert.ok(A && A.heal && !said.some((v) => v.type === "heal"), "a green passage's first note heals nothing");
  return r;
}

test("no mix-up, played: five levels with soldiers always hurt, a player who also breaks off halfway; every heal is a whole passage, and no green card ever begins where an enemy's does", () => {
  const seen = new Set(), all = {};
  let heals = 0;
  for (const [cfg, n] of [[VIENNA, 4], [VIENNA, 22], [VIENNA, 52], [VIENNA, 61], [ELISE, 5]]) {
    const g = lab(cfg, n), S = { events: [] };
    let seed = 11 + n;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const a of g.allies) { a.maxHp *= 20; a.hp = a.maxHp; }
    for (let t = 0, k = 0; t < 120 && g.phase !== "won"; t += 0.05, k++) {
      core.step(g, 0.05);
      g.wizard.hp = g.wizard.maxHp;
      if (k % 50 === 0) for (const a of g.allies) if (a.hp > 0 && a.hp > a.maxHp * 0.45) a.hp = a.maxHp * 0.3;
      const busy = g.attack && g.attack.phrase;
      for (const a of g.allies) if (a.hp > 0 && isHeal(a.phrase)) {
        seen.add(`${n}:${a.phrase}`);
        if (a.phrase === busy) continue;
        for (const e of g.enemies) if (core.alive(e) && e.phrase) assert.ok(!meet(g.phrases[a.phrase], g.phrases[e.phrase]), `level ${n}, ${t.toFixed(2)} s: ${a.phrase} begins where ${e.phrase} begins, on ${word(g.phrases[e.phrase].notes[0])}`);
      }
      if (k % 3 === 0) player(g, rnd, S);
      S.events.push(...core.drain(g));
    }
    // every heal: a whole passage, each of its notes played, in turn
    let on = null, got = [];
    for (const v of S.events) {
      if (v.type === "begin") { on = v.phrase; got = []; }
      if (v.type === "right" && v.phrase === on) got.push(v.at);
      if (v.type === "heal" && !v.ghost) {
        heals++;
        const P = g.phrases[on];
        assert.ok(isHeal(on) && P.notes.length >= 2, `level ${n}: a heal from a green passage (${on})`);
        assert.deepEqual(got, P.notes.map((_, i) => i), `level ${n}: every note of ${on}, in turn`);
      }
    }
    const did = Object.fromEntries(Object.entries(S).filter(([k]) => k !== "events"));
    console.log(`# level ${n}: ${JSON.stringify(did)}`);
    for (const k of ["green", "enemy", "begin green"]) assert.ok(S[k] > 0, `level ${n}: the player did "${k}" (${JSON.stringify(did)})`);
    for (const [k, v] of Object.entries(did)) all[k] = (all[k] || 0) + v;
  }
  assert.ok(heals >= 20, `heals: ${heals}`);
  for (const k of ["enemy over green", "green over enemy"]) assert.ok(all[k] >= 3, `the player broke off halfway: "${k}" ${all[k] | 0} times`);
  const per = {};
  for (const k of seen) { const lv = k.split(":")[0]; per[lv] = (per[lv] || 0) + 1; }
  console.log(`# passages seen, by level: ${JSON.stringify(per)}`);
  for (const [lv, c] of Object.entries(per)) assert.ok(c >= 2, `level ${lv}: the passages come in turn, not always the same one (${c})`);
  assert.ok(seen.size >= 15, `in all, ${seen.size}`);
});
