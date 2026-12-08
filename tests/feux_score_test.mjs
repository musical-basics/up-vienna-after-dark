// Feux follets, Claude's cut: every note the game asks for is the score's, note for note, and the level data is what
// tools/feux_phrases.py writes from Lionel's MusicXML (run again, it writes the same file, byte for byte). This reads the
// MusicXML on its own (it shares nothing with the tool), and checks each phrase of web/data/feux-levels.json against
// it: the bar, the onset, the pitches, the notes one after another with no rest inside, the hand on its own staff and
// within its reach, and that the phrase's own notation keeps the score's notes and bar lines.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const FILE = path.join(WEB, "data/feux-levels.json");
const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
// the score sits in the master folder, two up from this checkout (a worktree is one further down)
const SCORE = process.env.FEUX_SCORE || [path.resolve(ROOT, "../..", data.score.file), path.resolve(ROOT, "../../..", data.score.file)].find((f) => fs.existsSync(f)) || path.resolve(ROOT, "../..", data.score.file);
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
        // (a note tied over from the one before is still sounding: it does not begin again)
        const held = /<tie type="stop"/.test(body) && !/<tie type="start"/.test(body);
        if (chord && last[staff]) { if (!held) last[staff].midi.push(midi); continue; }
        const ev = { staff, at: pos, grace, rest, held, midi: rest || held ? [] : [midi], beam, clef: clef[staff] || clef[1] };
        bar.events.push(ev);
        last[staff] = ev;
        if (!grace) pos += +(tag(body, "duration") || 0);
      }
    }
    bars.push(bar);
  }
  return bars;
}


const levels = compileLevels(CONFIG, data, partials, settings);
const sorted = (a) => [...a].sort((x, y) => x - y);
// a staff's line through the piece: one stop at every onset (a grace note its own, before the note it leans on), with
// every pitch that starts there in any voice; a rest where nothing starts
function lineOf(bars, staff) {
  const out = [];
  for (const b of bars) {
    const at = new Map();
    for (const e of b.events) {
      if (e.staff !== staff || (e.held && !e.midi.length)) continue;
      const k = `${e.at}|${e.grace ? 0 : 1}`;
      if (!at.has(k)) at.set(k, { m: b.number, at: e.at, grace: e.grace, midi: [], clef: e.clef, beam: e.beam });
      const o = at.get(k);
      for (const m of e.midi) if (!o.midi.includes(m)) o.midi.push(m);
      if (!e.rest && o.beam == null) o.beam = e.beam;
    }
    out.push(...[...at.values()].sort((a, b) => a.at - b.at || (a.grace ? -1 : 1)).map((o) => ({ ...o, rest: !o.midi.length })));
  }
  return out;
}

test("Feux follets: the level data was written from Lionel's score, and the score is still that file", { skip: !haveScore && `score not found at ${SCORE}` }, () => {
  const sha = crypto.createHash("sha256").update(fs.readFileSync(SCORE)).digest("hex");
  assert.equal(sha, data.score.sha256, "the score changed since tools/feux_phrases.py last ran: run it again");
  assert.equal(data.score.sha256, "08e70f4360cc4712ac2a200070c9dc9cbccfd5a136ec1c5618f697e33d9959d0");
});

test("Feux follets: tools/feux_phrases.py, run again from the score, writes exactly the levels file there is (nobody edited it by hand)", { skip: !haveScore && `score not found at ${SCORE}` }, () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "feux-")), "feux-levels.json");
  const r = spawnSync("python3", [path.join(ROOT, "tools/feux_phrases.py"), "--score", SCORE, "--out", out], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.readFileSync(out).equals(fs.readFileSync(FILE)), "the tool's output and web/data/feux-levels.json are the same, byte for byte");
});

test("Feux follets: every note of every phrase is the score's, at its place, one after another with no rest inside", { skip: !haveScore && `score not found at ${SCORE}` }, () => {
  const bars = barsOf(scoreXml(SCORE)), line = { 1: lineOf(bars, 1), 2: lineOf(bars, 2) };
  let checked = 0;
  for (const L of data.levels) {
    const C = levels.find((c) => c.n === L.n);
    for (const [id, p] of Object.entries(L.phrases)) {
      const staff = p.hand === "l" ? 2 : 1, src = p.src, ev = line[staff];
      assert.ok(src.length >= 1, `${L.n} ${id}: has notes`);
      const k = ev.findIndex((e) => !e.rest && e.m === src[0].m && e.at === src[0].at && e.grace === src[0].grace);
      assert.ok(k >= 0, `${L.n} ${id}: its first note (bar ${src[0].m}, at ${src[0].at}) is in the score's ${p.hand === "l" ? "lower" : "upper"} staff`);
      src.forEach((s, j) => {
        const e = ev[k + j];
        assert.ok(e && !e.rest, `${L.n} ${id}: note ${j + 1} is not a rest in the score (a phrase never runs across a rest)`);
        assert.deepEqual([e.m, e.at, e.grace], [s.m, s.at, s.grace], `${L.n} ${id}: note ${j + 1} is where the score has it, the next after the one before`);
        assert.deepEqual(sorted(e.midi), sorted(s.midi), `${L.n} ${id}: note ${j + 1} is the score's pitch (bar ${s.m})`);
        // one hand at a time: the right hand at G3 and above, the left at G4 and below
        for (const m of s.midi) assert.ok(p.hand === "r" ? m >= 55 : m <= 67, `${L.n} ${id}: ${m} is within the ${p.hand === "r" ? "right" : "left"} hand's reach`);
      });
      // what the player is asked to play is exactly those pitches, in that order
      const P = C.set[id] || Object.values(C.sets || {}).map((s) => s[id]).find(Boolean) || C.extra?.[id];
      assert.ok(P, `${L.n} ${id}: the compiled level has the phrase`);
      let n = 0;
      for (const s of src) { assert.deepEqual(sorted(P.notes.slice(n, n + s.midi.length)), sorted(s.midi), `${L.n} ${id}: the game's notes are the score's`); n += s.midi.length; }
      assert.equal(n, P.notes.length, `${L.n} ${id}: no notes beyond the score's`);
      // its own notation: the same notes, bar lines where the score has them
      const own = barsOf(p.xml).flatMap((b, bi) => b.events.filter((e) => !e.rest).map((e) => ({ ...e, bar: bi })));
      const ownAt = [];
      for (const e of own) { const last = ownAt.at(-1); if (last && last.bar === e.bar && last.at === e.at && last.grace === e.grace) last.midi.push(...e.midi); else ownAt.push({ ...e, midi: [...e.midi] }); }
      assert.equal(ownAt.length, src.length, `${L.n} ${id}: the card shows every note once`);
      ownAt.forEach((e, j) => {
        assert.deepEqual(sorted(e.midi), sorted(src[j].midi), `${L.n} ${id}: the card's note ${j + 1} is the score's`);
        if (j > 0) assert.equal(e.bar !== ownAt[j - 1].bar, src[j].m !== src[j - 1].m, `${L.n} ${id}: the card has a bar line before note ${j + 1} exactly where the score does`);
      });
      checked++;
    }
  }
  assert.ok(checked >= 100, `checked ${checked} phrases`);
});

test("Feux follets: zero duplicate unison chords, zero mixed-duration chords, and key-signature-true accidentals across all phrases", () => {
  const KS = { "-2": { B: -1, E: -1 }, 0: {}, 3: { F: 1, C: 1, G: 1 } };
  for (const L of data.levels) {
    for (const [id, p] of Object.entries(L.phrases)) {
      for (const s of p.src) {
        assert.equal(new Set(s.midi).size, s.midi.length, `${L.n} ${id}: no duplicate unison MIDI in bar ${s.m}`);
      }
      let fifths = 0;
      for (const mm of p.xml.matchAll(/<measure\b[^>]*>([\s\S]*?)<\/measure>/g)) {
        const kf = /<fifths>(-?\d+)<\/fifths>/.exec(mm[1]);
        if (kf) fifths = +kf[1];
        const ks = KS[fifths] || {};
        const state = {};
        let lastDt = null;
        for (const nm of mm[1].matchAll(/<note\b[^>]*>([\s\S]*?)<\/note>/g)) {
          const body = nm[1];
          if (/<rest\b/.test(body)) continue;
          const isChord = /<chord\s*\/>/.test(body);
          const dt = `${tag(body, "duration")}|${tag(body, "type")}`;
          if (isChord) assert.equal(dt, lastDt, `${L.n} ${id}: chord notes share one duration/type`);
          else lastDt = dt;
          const step = tag(body, "step"), oct = tag(body, "octave"), alter = +(tag(body, "alter") || 0);
          const acc = tag(body, "accidental");
          const key = `${step}${oct}`;
          const active = key in state ? state[key] : (ks[step] || 0);
          if (active !== alter) assert.ok(acc, `${L.n} ${id}: missing accidental on ${step}${oct} (alter=${alter}, fifths=${fifths})`);
          else assert.equal(acc, null, `${L.n} ${id}: redundant accidental ${acc} on ${step}${oct} (fifths=${fifths})`);
          if (acc) state[key] = alter;
        }
      }
    }
  }
});
