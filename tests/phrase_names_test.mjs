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
  // "Progression in C major": its bass C A F is no F major broken chord, and no progression on its own
  const bass = words("progression-C", { count: 3 }, "l");
  assert.match(bass, /^Part of a progression in C major/);
  assert.doesNotMatch(bass, /broken chord|arpeggio/);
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
  // the bass under a melody, cut: the bass, not the melody
  const forms = card("melody-over-alberti", { count: 3 }, "l").label.forms;
  assert.ok(!forms.some((f) => /melody$/.test(f)), forms.join(" / "));
  assert.equal(forms[forms.length - 1], "Part of the bass");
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
      const bad = [], grew = {};
      for (const { where, p } of cards) {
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
          if (L.l < fr.l - e || L.r > fr.r + e || L.t < fr.t - e) say(`out of the frame ${JSON.stringify({ L, fr })}`);
          if (L.b > n.t + e) say("over the staff's music");
          if (a.c.w > b.c.w + e) say(`made the card wider (${b.c.w.toFixed(1)} to ${a.c.w.toFixed(1)}) with "${L.text}"`);
          if (L.px * S < CONFIG.look.labelLeast - 0.01) say(`smaller than ${CONFIG.look.labelLeast} CSS px`);
          const dh = a.c.h - b.c.h;
          if (dh > L.px * 1.08 + 0.5) say(`made the card ${dh.toFixed(1)} taller, more than its line`);
          grew[view] = Math.max(grew[view] || 0, dh / b.c.h);
        }
      }
      return { bad, grew };
    }, { cards, VIEWS });
    assert.deepEqual(out.bad, []);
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
