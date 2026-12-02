import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { firsts } from "../web/js/phrases.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const MXL_PATH = path.resolve(ROOT, "../scores/to-sort-2026-12-02/fur-elise-beethoven.mxl");

function loadMxlStaves() {
  assert.ok(fs.existsSync(MXL_PATH), `Missing authoritative MusicXML at ${MXL_PATH}`);
  const py = `
import json, sys
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, "tools"))})
from build_furelise_from_mxl import parse_mxl
print(json.dumps(parse_mxl(Path(${JSON.stringify(MXL_PATH)}))))
`;
  return JSON.parse(execFileSync("python3", ["-c", py], { encoding: "utf8" }));
}

function findContiguousMatch(stream, tokSeq) {
  for (let i = 0; i <= stream.length - tokSeq.length; i++) {
    let ok = true;
    for (let k = 0; k < tokSeq.length; k++) {
      if (stream[i + k].tok !== tokSeq[k]) {
        ok = false;
        break;
      }
    }
    if (ok) return stream.slice(i, i + tokSeq.length);
  }
  return null;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function startServer(port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], {
    cwd: WEB,
    stdio: "ignore",
  });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return { child, url };
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}

test("Every Fur Elise phrase across L1-L11 matches Lionel's fur-elise-beethoven.mxl verbatim with 2-3x repetition per level", () => {
  const staves = loadMxlStaves();
  const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
  const levelsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/furelise-levels.json"), "utf8"));
  const settingsData = JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8"));
  const compiled = compileLevels(CONFIG, levelsData, partials, settingsOf(settingsData));

  assert.equal(compiled.length, 11);

  for (const L of compiled) {
    const allBuiltPhrases = new Map();
    for (const h of Object.keys(L.sets || {})) {
      for (const [id, ph] of Object.entries(L.sets[h])) allBuiltPhrases.set(id, ph);
    }
    assert.ok(allBuiltPhrases.size >= 6, `L${L.n}: expected at least 6 phrases`);

    // 1. Every phrase is an exact contiguous slice of Staff 1 (r) or Staff 2 (l)
    for (const [id, ph] of allBuiltPhrases) {
      const staffKey = ph.hand === "r" ? "1" : "2";
      const tokens = ph.text.trim().split(/\s+/);
      const match = findContiguousMatch(staves[staffKey], tokens);
      assert.ok(
        match,
        `L${L.n} ${id} (${ph.hand}: "${ph.text}") does not match any contiguous sequence in fur-elise-beethoven.mxl staff ${staffKey}`
      );
      const totalBeats = ph.beats.reduce((a, b) => a + b, 0);
      assert.ok(
        Math.abs(totalBeats * 2 - Math.round(totalBeats * 2)) < 1e-6,
        `L${L.n} ${id} total beats ${totalBeats} is not an integer multiple of 0.5`
      );
      if (L.boss) {
        const mSpan = match[match.length - 1].m - match[0].m + 1;
        assert.equal(mSpan, 4, `Boss passage ${id} must span 4 consecutive measures (got m.${match[0].m}-m.${match[match.length - 1].m})`);
        assert.ok(ph.notes.length >= 10, `Boss passage ${id} must contain >=10 notes`);
      }
    }

    // 2. For Levels 1-10: verify every distinct phrase shows up 2-3+ times across creatures & waves never collide on firsts
    if (!L.boss) {
      const counts = new Map([...allBuiltPhrases.keys()].map((id) => [id, 0]));
      for (const w of L.waves) {
        const firstNoteOwner = new Map();
        for (const f of w.foes) {
          assert.equal(f.notes.length, 1, `L${L.n} wave "${w.name}" foe must deterministically assign 1 phrase`);
          const pid = f.notes[0];
          counts.set(pid, (counts.get(pid) || 0) + 1);
          const ph = allBuiltPhrases.get(pid);
          assert.ok(ph, `Missing phrase ${pid} in L${L.n}`);
          for (const m of firsts(ph)) {
            if (firstNoteOwner.has(m)) {
              assert.equal(
                firstNoteOwner.get(m),
                pid,
                `L${L.n} wave "${w.name}" collision on first MIDI ${m} between ${firstNoteOwner.get(m)} and ${pid}`
              );
            }
            firstNoteOwner.set(m, pid);
          }
        }
      }
      for (const [id, count] of counts) {
        assert.ok(
          count >= 2,
          `L${L.n} phrase "${id}" appears only ${count} time(s); Lionel requested >= 2-3 creatures per phrase`
        );
      }
    }
  }
});

test("Every Fur Elise phrase across L1-L11 engraves cleanly via Verovio in Chrome", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });

    await page.goto(url);
    await page.waitForFunction(() => window.__vad && window.__vad.ready, null, { timeout: 30000 });

    const engravedStats = await page.evaluate(async () => {
      __vad.setCampaign("furelise");
      const { engrave } = await import("./js/notation.js");
      let total = 0;
      const problems = [];
      for (const L of __vad.CONFIG.levels) {
        for (const h of Object.keys(L.sets || {})) {
          for (const [id, p] of Object.entries(L.sets[h])) {
            total++;
            try {
              const g = await engrave(p);
              if (!g || !g.ops || !g.ops.length || g.notes.length !== p.notes.length) {
                problems.push(`L${L.n} ${id}: engraved notes=${g?.notes?.length} expected=${p.notes.length}`);
              }
            } catch (err) {
              problems.push(`L${L.n} ${id}: ${err.message}`);
            }
          }
        }
      }
      return { total, problems };
    });

    assert.ok(engravedStats.total >= 80, `expected >=80 Fur Elise phrases engraved, got ${engravedStats.total}`);
    assert.deepEqual(engravedStats.problems, [], `Verovio engraving issues: ${engravedStats.problems.join("; ")}`);
    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
