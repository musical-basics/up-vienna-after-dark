// Für Elise, Claude's cut: every note the game asks for is the score's, note for note.
// This reads Lionel's MusicXML on its own (it shares nothing with tools/elise_phrases.py),
// plays the repeats out, and checks each phrase of web/data/elise-levels.json against it:
// the bar, the pass through the repeats, the onset, the pitches, no rest inside, and that
// the phrase's own notation keeps the score's bar lines, clefs and inner beams.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const data = JSON.parse(fs.readFileSync(path.join(WEB, "data/elise-levels.json"), "utf8"));
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
// the score sits in the master folder, two up from this checkout
const SCORE = process.env.ELISE_SCORE || path.resolve(ROOT, "../..", data.score.file);
const haveScore = fs.existsSync(SCORE);

// ---- a small .mxl reader: the zip's entries, inflated ----
function unzip(buf) {
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  const count = buf.readUInt16LE(end + 10), out = {};
  let at = buf.readUInt32LE(end + 16);
  for (let i = 0; i < count; i++) {
    const method = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20), nameLen = buf.readUInt16LE(at + 28), extra = buf.readUInt16LE(at + 30), note = buf.readUInt16LE(at + 32), local = buf.readUInt32LE(at + 42);
    const name = buf.toString("utf8", at + 46, at + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28), raw = buf.subarray(start, start + size);
    out[name] = method === 8 ? zlib.inflateRawSync(raw) : raw;
    at += 46 + nameLen + extra + note;
  }
  return out;
}
function scoreXml(file) {
  const files = unzip(fs.readFileSync(file));
  const root = /full-path="([^"]+)"/.exec(files["META-INF/container.xml"]?.toString("utf8") || "")?.[1] || Object.keys(files).find((n) => !n.startsWith("META-INF") && n.endsWith(".xml"));
  return files[root].toString("utf8");
}

// ---- MusicXML to bars of events, per staff ----
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const tag = (s, t) => { const m = new RegExp(`<${t}\\b[^>]*>([\\s\\S]*?)</${t}>`).exec(s); return m ? m[1] : null; };
function barsOf(xml) {
  const part = /<part\b[^>]*>([\s\S]*?)<\/part>/.exec(xml)[1], bars = [], clef = { 1: null, 2: null };
  for (const mm of part.matchAll(/<measure\b([^>]*)>([\s\S]*?)<\/measure>/g)) {
    const bar = { number: /number="([^"]*)"/.exec(mm[1])[1], events: [], forward: false, backward: false, ending: null, endingEnds: false };
    let pos = 0, last = { 1: null, 2: null };
    for (const el of mm[2].matchAll(/<(note|backup|forward|barline|attributes)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/g)) {
      const [, kind, attrs, body = ""] = el;
      if (kind === "attributes") {
        for (const c of body.matchAll(/<clef\b([^>]*)>([\s\S]*?)<\/clef>/g)) clef[/number="(\d)"/.exec(c[1])?.[1] || 1] = `${tag(c[2], "sign")}${tag(c[2], "line")}`;
      } else if (kind === "backup") pos -= +tag(body, "duration");
      else if (kind === "forward") pos += +tag(body, "duration");
      else if (kind === "barline") {
        if (/<repeat direction="forward"/.test(body)) bar.forward = true;
        if (/<repeat direction="backward"/.test(body)) bar.backward = true;
        const e = /<ending\b[^>]*number="([^"]*)"[^>]*type="([^"]*)"/.exec(body);
        if (e && e[2] === "start") bar.ending = e[1].split(/[ ,]+/).map(Number);
        if (e && (e[2] === "stop" || e[2] === "discontinue")) bar.endingEnds = true;
      } else {
        const staff = +(tag(body, "staff") || 1), grace = /<grace\b/.test(body), chord = /<chord\s*\/>/.test(body), rest = /<rest\b/.test(body);
        const p = tag(body, "pitch"), midi = p == null ? null : 12 * (+tag(p, "octave") + 1) + STEP[tag(p, "step")] + +(tag(p, "alter") || 0);
        const beam = /<beam number="1">([^<]*)<\/beam>/.exec(body)?.[1] || null;
        if (chord && last[staff]) { last[staff].midi.push(midi); continue; }
        const ev = { staff, at: pos, grace, rest, midi: rest ? [] : [midi], beam, clef: clef[staff] || clef[1] };
        bar.events.push(ev);
        last[staff] = ev;
        if (!grace) pos += +(tag(body, "duration") || 0);
      }
    }
    bars.push(bar);
  }
  return bars;
}

// the repeats played out: which bar, and which time through its repeat (1 or 2)
function playOut(bars) {
  const out = [], taken = new Set();
  let i = 0, start = 0, pass = 1, prev = -1;
  const endOf = (i) => { for (let j = i; j < bars.length; j++) if (bars[j].endingEnds) return j; return i; };
  const inEnding = new Set();
  for (let k = 0; k < bars.length; k++) if (bars[k].ending) for (let j = k; j <= endOf(k); j++) inEnding.add(j);
  while (i < bars.length) {
    const b = bars[i];
    if (b.forward && i !== start) { start = i; pass = 1; }
    if (b.ending && !b.ending.includes(pass)) { i = endOf(i) + 1; continue; }
    if (prev === i - 1 && inEnding.has(prev) && !inEnding.has(i)) pass = 1;   // walked on out of the last ending
    prev = i;
    out.push({ i, number: b.number, pass });
    if (b.backward && !taken.has(i)) { taken.add(i); pass = 2; i = start; continue; }
    i++;
  }
  return out;
}

const levels = compileLevels(CONFIG, data, partials, settings);
const sorted = (a) => [...a].sort((x, y) => x - y);

test("Für Elise: the level data was written from Lionel's score, and the score is still that file", { skip: !haveScore && `score not found at ${SCORE}` }, () => {
  const sha = crypto.createHash("sha256").update(fs.readFileSync(SCORE)).digest("hex");
  assert.equal(sha, data.score.sha256, "the score changed since tools/elise_phrases.py last ran: run it again");
});

test("Für Elise: the repeats play out in Beethoven's order", { skip: !haveScore && `score not found at ${SCORE}` }, () => {
  const order = playOut(barsOf(scoreXml(SCORE))).map((b) => `${b.number}/${b.pass}`);
  const run = (a, b, pass) => Array.from({ length: b - a + 1 }, (_, k) => `${a + k}/${pass}`);
  const want = [...run(0, 8, 1), ...run(0, 7, 2), "9/2", ...run(10, 23, 1), ...run(10, 22, 2), "24/2", "25/1"];
  assert.deepEqual(order.slice(0, want.length), want);
});

test("Für Elise: every note of every phrase is the score's, at its place, with no rest inside", { skip: !haveScore && `score not found at ${SCORE}` }, () => {
  const bars = barsOf(scoreXml(SCORE)), order = playOut(bars);
  // one line of events per staff through the whole piece, rests included
  const line = { 1: [], 2: [] };
  for (const o of order) for (const e of bars[o.i].events) line[e.staff].push({ ...e, m: o.number, pass: o.pass });
  let checked = 0;
  for (const L of data.levels) {
    const C = levels.find((c) => c.n === L.n);
    for (const [id, p] of Object.entries(L.phrases)) {
      const staff = p.hand === "l" ? 2 : 1, src = p.src, ev = line[staff];
      assert.ok(src.length >= 1, `${L.n} ${id}: has notes`);
      const k = ev.findIndex((e) => !e.rest && e.m === src[0].m && e.pass === src[0].pass && e.at === src[0].at && e.grace === src[0].grace);
      assert.ok(k >= 0, `${L.n} ${id}: its first note (bar ${src[0].m}, pass ${src[0].pass}, at ${src[0].at}) is in the score's ${p.hand === "l" ? "bass" : "treble"} staff`);
      src.forEach((s, j) => {
        const e = ev[k + j];
        assert.ok(e && !e.rest, `${L.n} ${id}: note ${j + 1} is not a rest in the score (a phrase never runs across a rest)`);
        assert.deepEqual([e.m, e.pass, e.at, e.grace], [s.m, s.pass, s.at, s.grace], `${L.n} ${id}: note ${j + 1} is where the score has it`);
        assert.deepEqual(sorted(e.midi), sorted(s.midi), `${L.n} ${id}: note ${j + 1} is the score's pitch (bar ${s.m})`);
      });
      // what the player is asked to play is exactly those pitches, in that order
      const P = C.set[id] || Object.values(C.sets || {}).map((s) => s[id]).find(Boolean) || C.extra?.[id];
      assert.ok(P, `${L.n} ${id}: the compiled level has the phrase`);
      let n = 0;
      for (const s of src) { assert.deepEqual(sorted(P.notes.slice(n, n + s.midi.length)), sorted(s.midi), `${L.n} ${id}: the game's notes are the score's`); n += s.midi.length; }
      assert.equal(n, P.notes.length, `${L.n} ${id}: no notes beyond the score's`);
      // its own notation: the same notes, bar lines where the score has them, the score's clefs, its inner beams
      const own = barsOf(p.xml).flatMap((b, bi) => b.events.filter((e) => !e.rest).map((e) => ({ ...e, bar: bi })));
      assert.equal(own.length, src.length, `${L.n} ${id}: the card shows every note once`);
      own.forEach((e, j) => {
        const sc = ev[k + j];
        assert.deepEqual(sorted(e.midi), sorted(sc.midi), `${L.n} ${id}: the card's note ${j + 1} is the score's`);
        assert.equal(e.clef, sc.clef, `${L.n} ${id}: the card's note ${j + 1} is in the score's clef`);
        if (j > 0) assert.equal(e.bar !== own[j - 1].bar, src[j].m !== src[j - 1].m || src[j].pass !== src[j - 1].pass, `${L.n} ${id}: the card has a bar line before note ${j + 1} exactly where the score does`);
        if (j > 0 && j < own.length - 1) assert.equal(e.beam, sc.beam, `${L.n} ${id}: the card's note ${j + 1} is beamed as in the score`);
      });
      checked++;
    }
  }
  assert.ok(checked >= 20, `checked ${checked} phrases`);
});

test("Für Elise levels 1 to 3 are shaped as planned", () => {
  const byN = (n) => levels.find((l) => l.n === n);
  assert.deepEqual(data.levels.map((l) => l.n), [1, 2, 3], "stage 1: levels 1 to 3, the rest wait for the go");
  assert.deepEqual(data.levels.map((l) => [l.name, l.setting]), [["Meadow Gate", "meadowgate"], ["Brookside", "brook"], ["Willow Ford", "willowford"]]);
  for (const L of data.levels) {
    const foes = L.waves.flatMap((w) => w.foes), C = byN(L.n);
    assert.ok(foes.length >= 18 && foes.length <= 24, `level ${L.n}: 18 to 24 creatures (${foes.length})`);
    for (const w of L.waves) assert.ok(w.foes.length >= 2 && w.foes.length <= 4, `level ${L.n} "${w.name}": a small group`);
    const per = {};
    for (const f of foes) { assert.equal(f.notes.length, 1); per[f.notes[0]] = (per[f.notes[0]] || 0) + 1; }
    for (const [id, k] of Object.entries(per)) assert.ok(k >= 2 && k <= 3, `level ${L.n}: ${id} is on ${k} creatures (2 to 3)`);
    assert.equal(C.place, L.setting, `level ${L.n} plays in its own forest place`);
    const hands = L.waves.map((w) => w.hand || L.hand);
    const switches = hands.filter((h, i) => i > 0 && h !== hands[i - 1]).length;
    assert.ok(switches <= 1, `level ${L.n}: at most one switch of hands`);
  }
  const [l1, l2, l3] = data.levels;
  const lengths = (L) => Object.values(L.phrases).map((p) => p.src.length);
  assert.equal(l1.hand, "r"); assert.equal(l1.letters, true, "level 1 shows the letters");
  assert.ok(lengths(l1).every((n) => n >= 3 && n <= 6), "level 1: short phrases, 3 to 6 notes");
  assert.ok(Object.values(l1.phrases).every((p) => p.hand === "r"));
  assert.equal(l2.hand, "l");
  assert.ok(Object.values(l2.phrases).every((p) => p.hand === "l"), "level 2: the left hand");
  assert.ok(lengths(l2).every((n) => n >= 3 && n <= 6), "level 2: short phrases");
  const h3 = l3.waves.map((w) => w.hand);
  assert.deepEqual([...new Set(h3)], ["r", "l"], "level 3: the right hand, then the left");
  assert.equal(h3.filter((h, i) => i > 0 && h !== h3[i - 1]).length, 1, "level 3: exactly one switch");
});
