// The words over each card (web/js/phrase-names.js): read from the card's own notes, the partial's name only when the
// card is all of it, and always room for them on the card.
//
//   node --test tests/phrase_names_test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { buildPhrase } from "../web/js/phrases.js";
import { CONFIG } from "../web/js/config.js";
import { allCards } from "../tools/phrase_labels.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const PARTIALS = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8")).partials;
const byId = new Map(PARTIALS.map((p) => [p.id, p]));

// a card cut from a real partial: spec as in levels.json ({ from, start, count, shift, hand })
const card = (from, spec = {}, hand = "r") => buildPhrase("t", { from, ...spec }, byId.get(from), hand);
const words = (from, spec, hand) => card(from, spec, hand).label.text;
// a card written out note by note (heal notes, Für Elise passages)
const written = (text, spec = {}, ctx = {}) => buildPhrase("t", { text, ...spec }, null, spec.hand || "r", ctx);

test("major scales: key, direction (up is not said) and how many notes", () => {
  assert.equal(words("scale-C"), "C major scale, 8 notes");
  assert.equal(words("scale-C-down"), "C major scale, 8 notes, descending");
  assert.equal(words("scale-F-down"), "F major scale, 8 notes, descending");
  assert.equal(words("scale-F"), "F major scale, 8 notes");
  assert.equal(words("five-finger-C"), "C major scale, 5 notes, up and down");
});

test("5 notes versus 8: the count is the card's, not the partial's", () => {
  assert.equal(words("scale-C", { count: 5 }), "C major scale, 5 notes");
  assert.equal(words("scale-C"), "C major scale, 8 notes");
  assert.equal(words("scale-F-down", { start: 3, count: 5 }), "F major scale, 5 notes, descending");
  assert.equal(words("scale-C-down", { count: 4 }), "C major scale, top 4 notes, descending");
});

test("minor scales, natural and harmonic, up and down", () => {
  assert.equal(words("scale-Am-nat"), "A natural minor scale, 8 notes");
  assert.equal(words("scale-Am-harm"), "A harmonic minor scale, 8 notes");
  assert.equal(words("scale-Dm-harm"), "D harmonic minor scale, 8 notes");
  // the lesson's own minor, which five notes from the bottom fit as well (no sixth or seventh to tell them apart)
  assert.equal(words("scale-Am-harm", { count: 5 }), "A harmonic minor scale, 5 notes");
  // written out, no lesson to say which minor: just minor
  assert.equal(written("E5e D5e C5e B4e A4e").label.text, "A minor scale, 5 notes, descending");
  assert.equal(written("A4e B4e C5e D5e E5e F5e G#5e A5e").label.text, "A harmonic minor scale, 8 notes");
  assert.equal(written("A5e G5e F5e E5e D5e C5e B4e A4e").label.text, "A natural minor scale, 8 notes, descending");
});

test("arpeggios and other chord patterns", () => {
  assert.equal(words("arp-C"), "C major arpeggio, up and down");
  assert.equal(words("arp-C", { count: 4 }), "C major arpeggio");
  assert.equal(written("C5e G4e E4e C4e").label.text, "C major arpeggio, descending");
  assert.equal(words("alberti-C", {}, "l"), "Alberti bass in C major");
  assert.equal(written("C4+E4+G4q").label.text, "C major triad");
  assert.equal(written("E4+G4+C5q").label.text, "C major triad, first inversion");
  assert.equal(written("C4e E4e D4e F4e E4e G4e").label.text, "Broken thirds walking up");
  assert.equal(written("C4q G4q").label.text, "Perfect 5th up: C to G");
  assert.equal(written("C4q C4q C4q").label.text, "Repeated notes: C");
});

test("one note: its name (middle C by name)", () => {
  assert.equal(written("G4q").label.text, "The note G");
  assert.equal(written("C4q").label.text, "Middle C");
  assert.equal(written("C3q", { hand: "l" }).label.text, "The note C");
  assert.deepEqual(written("F#4q").label.forms, ["The note F♯", "Note F♯", "F♯"]);
});

test("an octave-shifted cut says what its notes are, an octave up or down", () => {
  const up = card("scale-C", { count: 5, shift: 1 });
  assert.equal(up.notes[0], 72);
  assert.equal(up.label.text, "C major scale, 5 notes");
  // the whole of it an octave away is still all of it: the partial's name holds
  assert.equal(words("tune-ode", { shift: 1 }), "Ode to Joy, the opening");
  // and a C an octave down from C5 is middle C
  assert.equal(written("C5q", { shift: -1 }).label.text, "Middle C");
});

test("a cut whose partial name would be wrong is named from its notes, or honestly", () => {
  // "F major five-finger pattern": its last four notes are F major's notes 2 to 5, going down
  assert.equal(words("five-finger-F", { start: 4, count: 4 }), "F major scale, notes 2 to 5, descending");
  // "C major scale, down": two of its notes are a step
  assert.equal(words("scale-C-down", { start: 6, count: 2 }), "Whole step down: D to C");
  // "Progression in C major": its bass C A F is the bass of C Am F, no F major broken chord
  assert.equal(words("progression-C", { count: 3 }, "l"), "Bass notes: C A F");
  // a tune's part: from it, not it
  assert.equal(words("tune-ode", { count: 4 }), "From Ode to Joy");
  assert.equal(words("tune-ode"), "Ode to Joy, the opening");
  // broken thirds cut where its own notes are not broken thirds
  assert.equal(words("skips-up", { start: 3, count: 3 }), "Part of broken thirds walking up");
});

test("the left hand: its own notes, the clef says which hand", () => {
  assert.equal(words("scale-C-lh"), "C major scale, 8 notes");
  assert.equal(words("scale-C-lh-down", {}, "l"), "C major scale, 8 notes, descending");
  assert.equal(words("scale-C-both", {}, "l"), "C major scale, 8 notes");
  assert.equal(words("scale-Am-harm-lh", {}, "l"), "A harmonic minor scale, 8 notes");
  // a piece for both hands, one hand's part: which hand
  assert.equal(words("tune-k545-opening", {}, "l"), "Mozart's Sonata in C (K. 545), the opening, left hand");
  // the bass under a melody, cut: what the bass plays, not the lesson's name for both hands
  assert.equal(words("melody-over-alberti", { count: 3 }, "l"), "C major broken chord");
});

test("a lesson for both hands: each hand's card says what its own notes are", () => {
  assert.equal(words("hands-together-steps", {}, "l"), "Steps up: C D E");
  assert.equal(words("alternating-hands", {}, "l"), "Steps up: E F G");
  assert.equal(words("melody-over-root", {}, "r"), "C major scale, 4 notes");
  assert.equal(words("melody-over-alberti", {}, "r"), "Steps down: E D C");
  assert.equal(words("melody-over-triad", {}, "l"), "Chords: C E G, G D G");
  assert.equal(words("parallel-thirds", { count: 3 }, "r"), "Steps up: C D E");
  assert.equal(words("final-cadence-C", {}, "l"), "Octaves: G to C");
  // a cadence's left hand is its bass
  assert.equal(words("progression-C", {}, "l"), "Bass notes: C A F G");
  // and no card of one is named for the lesson
  for (const P of PARTIALS.filter((x) => x.hands === "rl" && x.kind !== "tune" && x.concept !== "hanon-1")) {
    for (const h of ["r", "l"]) {
      if (!P[h]) continue;
      const t = card(P.id, {}, h).label.text, name = P.name.split(/[,:]/)[0];
      assert.ok(!t.startsWith(name) || /scale|arpeggio|chord|triad/.test(name), `${P.id} ${h}: "${t}"`);
    }
  }
});

test("a chord is named only when all its notes are there", () => {
  // D F G F D: three notes of G7, no B
  assert.equal(words("dom7-G-broken", { start: 2, count: 5 }), "Notes: D F G F D");
  assert.equal(written("D4e F4e G4e F4e D4e").label.text, "Notes: D F G F D");
  assert.equal(written("G3e B3e D4e F4e").label.text, "G7 broken chord");
  assert.equal(written("G3+B3+D4+F4q").label.text, "G7 chord");
  // C G C: a C chord's root and fifth, no E
  assert.equal(written("C3+G3+C4q", { hand: "l" }).label.text, "Together: C G C");
});

test("a passage of a score: where it is in it", () => {
  const src = (...bars) => bars.map((m) => ({ m: String(m) }));
  assert.equal(written("E5s D#5s E5s", { src: src(1, 2) }, { piece: "Für Elise" }).label.text, "Für Elise, bars 1 to 2");
  assert.equal(written("E5s D#5s", { src: src(0) }, { piece: "Für Elise" }).label.text, "Für Elise, the pickup");
  assert.equal(written("E5s D#5s", { src: src(27, 27) }, { piece: "Für Elise" }).label.text, "Für Elise, bar 27");
  // a ghost's tune, given by name
  assert.equal(written("G4e G4e G4e Eb4h", { label: "Beethoven's Fifth, the opening" }).label.text, "Beethoven's Fifth, the opening");
});

test("every card in both campaigns has words: sentence case, no dashes, shorter forms for narrow cards", () => {
  const cards = allCards();
  assert.ok(cards.length > 500, `expected every distinct card of both campaigns, got ${cards.length}`);
  const bad = [];
  for (const { p, where } of cards) {
    const L = p.label, w = [...where].join(", ");
    if (!L || !L.text || !L.text.trim()) { bad.push(`${w}: no label`); continue; }
    if (L.forms[0] !== L.text) bad.push(`${w}: ${L.text}: the first form is not the label`);
    if (new Set(L.forms).size !== L.forms.length) bad.push(`${w}: ${L.text}: a form twice`);
    for (const f of L.forms) {
      if (/[\u2013\u2014]/.test(f.replace(/Handel\u2013Halvorsen/g, ""))) bad.push(`${w}: ${f}: a dash`);
      if (!/^[A-Z0-9ÉÜ]/.test(f)) bad.push(`${w}: ${f}: not sentence case`);
    }
    if (L.forms[L.forms.length - 1].length > L.text.length) bad.push(`${w}: ${L.text}: the shortest form is longer`);
    if (p.notes.length === 1 && !/^(The note|Note|Middle C|[A-G][♯♭]?\b)/.test(L.text)) bad.push(`${w}: ${L.text}: a one-note card not named for its note`);
  }
  assert.deepEqual(bad, []);
});

// what a label says the notes are: the key and kind of scale or chord, which notes of the scale (from its key note, how
// many; its top; notes 2 to 5), which way, the inversion, the interval, the bars. Every shorter form must say the same
// (in fewer letters: "maj", "down", "2 to 5"), unless it is the card's notes themselves
const QUALITY = { major: "maj", maj: "maj", minor: "min", min: "min", "natural minor": "nat", "nat min": "nat", "harmonic minor": "harm", "harm min": "harm", diminished: "dim", dim: "dim", augmented: "aug", aug: "aug" };
const INTERVALS = [["1", /\bHalf step\b/], ["2", /\bWhole step\b|^Step\b/], ["m3", /\b(Minor|Min) 3rd\b/], ["M3", /\b(Major|Maj) 3rd\b/], ["4", /(^|Perfect )4th\b/], ["tt", /Tritone/], ["5", /(^|Perfect )5th\b/], ["m6", /\b(Minor|Min) 6th\b/], ["M6", /\b(Major|Maj) 6th\b/], ["m7", /\b(Minor|Min) 7th\b/], ["M7", /\b(Major|Maj) 7th\b/], ["8", /\bOctave\b/]];
export function factsOf(s) {
  const f = {};
  let m;
  if ((m = /(?:^|in |, |of the |of an? )([A-G][♯♭]?)(7|\s(?:natural minor|nat min|harmonic minor|harm min|major|maj|minor|min|diminished|dim|augmented|aug)\b)/.exec(s))) f.key = m[1] + (m[2] === "7" ? "7" : QUALITY[m[2].trim()]);
  if (/up and down|up\/down/.test(s)) f.way = "up and down";
  else if (/down and up|down\/up/.test(s)) f.way = "down and up";
  else if (/\b(descending|down)\b/.test(s)) f.way = "down";
  else if (/\bup\b/.test(s)) f.way = "up";
  if (/\b(bars?|pickup)\b/i.test(s)) f.bars = (/pickup/i.test(s) ? "pickup " : "") + (s.match(/\d+/g) || []).join("-");
  else if ((m = /\btop (\d+)/.exec(s))) f.count = "top " + m[1];
  else if ((m = /\b(\d+) to (\d+)\b/.exec(s))) f.count = `${m[1]} to ${m[2]}`;
  else if ((m = /\b(\d+) notes\b/.exec(s))) f.count = m[1];
  else if (/\b2 oct(aves)?\b/.test(s)) f.count = "2 octaves";
  if ((m = /\b(first|1st|second|2nd|third|3rd) inv/.exec(s))) f.inversion = m[1][0] === "f" || m[1][0] === "1" ? 1 : m[1][0] === "s" || m[1][0] === "2" ? 2 : 3;
  for (const [k, re] of INTERVALS) if (re.test(s)) { f.interval = k; break; }
  if ((m = /\b(Upper|Lower) neighbour/.exec(s))) f.neighbour = m[1];
  if (/chromatic|half steps/i.test(s)) f.chromatic = true;
  if (/\b(thirds|3rds)\b/i.test(s)) f.walk = "3rds";
  if (/\b(sixths|6ths)\b/i.test(s)) f.walk = "6ths";
  return f;
}
// a form that is only the card's notes ("E F♯ G A", "C E G, G D G")
const notesOnly = (form, p) => /^[A-G][♯♭]?([ ,]+[A-G][♯♭]?)*$/.test(form) && form.split(/[ ,]+/).every((n) => p.names.includes(n));
const aPiece = (p) => { const P = p.about && p.about.partial; return !!P && (P.kind === "tune" || P.concept === "hanon-1"); };
function factsLost(p, form) {
  if (form === p.label.text || notesOnly(form, p) || aPiece(p) || /^From /.test(p.label.text)) return null;
  const a = factsOf(p.label.text), b = factsOf(form);
  return JSON.stringify(a) === JSON.stringify(b) ? null : `"${form}" says ${JSON.stringify(b)}, not ${JSON.stringify(a)}`;
}

test("every shorter form of every card says the same about its notes (where in the scale, how many, which way)", () => {
  // the facts as read
  assert.deepEqual(factsOf("D major scale, notes 2 to 5, descending"), factsOf("D maj, 2 to 5, down"));
  assert.notDeepEqual(factsOf("D major scale, notes 2 to 5"), factsOf("D major scale"));
  assert.notDeepEqual(factsOf("C major scale, 5 notes, descending"), factsOf("C major scale, descending"));
  assert.notDeepEqual(factsOf("C major scale, 5 notes, descending"), factsOf("C major scale, 5 notes"));
  // the cards of the review: E F# G A and A B C D, on a phone
  assert.deepEqual(card("five-finger-D", { start: 1, count: 4 }).label.forms.slice(-3), ["D maj, notes 2 to 5", "D maj, 2 to 5", "E F♯ G A"]);
  assert.ok(card("scale-G", { start: 1, count: 4 }).label.forms.every((f) => /2 to 5|^A B C D$/.test(f)));
  const bad = [];
  for (const { p, where } of allCards()) for (const form of p.label.forms) { const lost = factsLost(p, form); if (lost) bad.push(`${[...where][0]}: ${lost}`); }
  assert.deepEqual(bad, []);
});

// ------------------------------------------------------------------------------------------------- on the card --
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
    try { const res = await fetch(url); if (res.ok) return { child, url }; } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}

test("on every card, at desk and phone sizes, the words fit inside the frame, over the staff, without widening it", async () => {
  const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
  const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);
  const cards = allCards().map((o) => ({ where: [...o.where].join(", "), p: JSON.parse(JSON.stringify(o.p)) }));
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    await page.addInitScript(() => localStorage.setItem("vad-analytics", "off"));
    await page.goto(url);
    await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });
    // the street's size and CSS pixels per street unit (S) as the game sets them: desk 1440x900, a phone upright
    // (390x844) and on its side (844x390)
    const VIEWS = [["desk", 1, 1440], ["phone", 0.4333, 900], ["landscape", 0.5574, 1514]];
    const out = await page.evaluate(async ({ cards, VIEWS }) => {
      const { engrave } = await import("./js/notation.js");
      const { createCards } = await import("./js/cards.js");
      const { CONFIG } = await import("./js/config.js");
      await document.fonts.load("700 20px 'Barlow Condensed'");
      const bad = [], grew = {}, shown = [];
      for (const [i, { where, p }] of cards.entries()) {
        const eng = await engrave(p);
        for (const [view, S, W] of VIEWS) {
          const one = (label) => {
            const cs = createCards(CONFIG), q = { ...p, label };
            const g = { wizard: { x: 300, z: 0.5 }, cam: 0, view: W, cfg: CONFIG, P: { damage: 5, range: 0.45 }, phrases: { x: q }, enemies: [{ id: 1, kind: "mouse", hp: 20, maxHp: 20, x: 760, z: 0.5, y: 0, phrase: "x", golden: false, K: CONFIG.enemies.mouse }], allies: [], spells: [], bolts: [], queue: [], attack: null };
            const stage = { wiz: { tall: 112 }, actors: new Map([[1, { id: 1, kind: "mouse", x: 760, z: 0.5, y: 0, tall: 90, dead: -1, seen: true, K: { wide: 60 } }]]) };
            const f = { view: { w: W, card: 1, base: 720, S }, cardTop: 80, block: [], project: (x, z, y) => ({ x, y: 520 + (z - 0.5) * 140 - y }) };
            cs.step(g, stage, f, new Map([[q.sheet, eng]]), false, 1 / 60);
            return { c: cs.get(1), cb: cs.contentBounds(1) };
          };
          const a = one(p.label), b = one(null), L = a.cb.label, fr = a.cb.frame, n = a.cb.notation, e = 0.5;
          const say = (why) => bad.push(`${view} ${where}: "${p.label.text}" ${why}`);
          if (!L) { say("drew no words"); continue; }
          if (!p.label.forms.includes(L.text)) say(`showed "${L.text}", not one of its forms`);
          shown.push([i, view, L.text]);
          if (L.l < fr.l - e || L.r > fr.r + e || L.t < fr.t - e) say(`out of the frame ${JSON.stringify({ L, fr })}`);
          if (L.b > n.t + e) say("over the staff's music");
          if (a.c.w > b.c.w + e) say(`made the card wider (${b.c.w.toFixed(1)} to ${a.c.w.toFixed(1)}) with "${L.text}"`);
          if (L.px * S < CONFIG.look.labelLeast - 0.01) say(`smaller than ${CONFIG.look.labelLeast} CSS px`);
          const dh = a.c.h - b.c.h;
          if (dh > L.px * 1.08 + 0.5) say(`made the card ${dh.toFixed(1)} taller, more than its line`);
          grew[view] = Math.max(grew[view] || 0, dh / b.c.h);
        }
      }
      return { bad, grew, shown };
    }, { cards, VIEWS });
    assert.deepEqual(out.bad, []);
    // and what it shows, at each size, says what the whole label says
    const all = allCards(), lost = [];
    for (const [i, view, text] of out.shown) { const why = factsLost(all[i].p, text); if (why) lost.push(`${view} ${[...all[i].where][0]}: ${why}`); }
    assert.deepEqual(lost, []);
    for (const [view, g] of Object.entries(out.grew)) assert.ok(g < 0.17, `${view}: a card grew ${(g * 100).toFixed(1)}% taller`);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.kill();
  }
});

test("the label sizes are set in config", () => {
  assert.ok(CONFIG.look.labelSize >= 12 && CONFIG.look.labelLeast >= 8);
});
