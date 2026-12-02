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
import { xmlOf } from "../web/js/notation.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");
const MXL_PATH = path.resolve(ROOT, "../scores/to-sort-2026-12-02/fur-elise-beethoven.mxl");

function loadMxlStructured() {
  assert.ok(fs.existsSync(MXL_PATH), `Missing authoritative MusicXML at ${MXL_PATH}`);
  const py = `
import json, sys
from pathlib import Path
sys.path.insert(0, ${JSON.stringify(path.join(ROOT, "tools"))})
from build_furelise_from_mxl import parse_mxl_structured
print(json.dumps(parse_mxl_structured(Path(${JSON.stringify(MXL_PATH)}))))
`;
  return JSON.parse(execFileSync("python3", ["-c", py], { encoding: "utf8" }));
}

function findRestFreeMatch(runsList, tokens, beams) {
  for (const run of runsList) {
    for (let i = 0; i <= run.length - tokens.length; i++) {
      let ok = true;
      for (let k = 0; k < tokens.length; k++) {
        if (run[i + k].tok !== tokens[k] || JSON.stringify(run[i + k].beams) !== JSON.stringify(beams[k])) {
          ok = false;
          break;
        }
      }
      if (ok) return run.slice(i, i + tokens.length);
    }
  }
  return null;
}

function findTimelineMatch(stream, tokens, beams) {
  for (let i = 0; i <= stream.length - tokens.length; i++) {
    let ok = true;
    let bi = 0;
    for (let k = 0; k < tokens.length; k++) {
      if (stream[i + k].tok !== tokens[k]) { ok = false; break; }
      if (!stream[i + k].rest) {
        if (JSON.stringify(stream[i + k].beams) !== JSON.stringify(beams[bi++])) { ok = false; break; }
      }
    }
    if (ok && bi === beams.length) return stream.slice(i, i + tokens.length);
  }
  return null;
}

function extractXmlBeams(xmlText) {
  return [...xmlText.matchAll(/<note\b[\s\S]*?<\/note>/g)]
    .filter((m) => !/<rest\b/.test(m[0]) && !/<chord\b/.test(m[0]))
    .map((m) => [...m[0].matchAll(/<beam number="\d+">([^<]+)<\/beam>/g)].map((b) => b[1]));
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

test("All Fur Elise L1-L10 partials are rest-free with exact MusicXML beaming, 2-3x repetition, and authentic L11 Boss passages", () => {
  const parsed = loadMxlStructured();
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
    assert.ok(allBuiltPhrases.size >= 5, `L${L.n}: expected at least 5 phrases`);

    for (const [id, ph] of allBuiltPhrases) {
      const staffKey = ph.hand === "r" ? "1" : "2";
      assert.ok(Array.isArray(ph.beams), `L${L.n} ${id} must carry explicit MusicXML beams`);
      const tokens = (ph.renderText || ph.text).trim().split(/\s+/);

      if (!L.boss) {
        // L1-L10: must NEVER cross a rest and MUST match exact rest-free run + beams
        assert.ok(!tokens.some((t) => /^r[whqest]/.test(t)), `L${L.n} ${id} must not contain rests`);
        const match = findRestFreeMatch(parsed.runs[staffKey], tokens, ph.beams);
        assert.ok(
          match,
          `L${L.n} ${id} (${ph.hand}: "${ph.text}") either crossed a rest or differed from fur-elise-beethoven.mxl <beam> tags`
        );
      } else {
        const match = findTimelineMatch(parsed.timeline[staffKey], tokens, ph.beams);
        assert.ok(match, `Boss ${id} does not match fur-elise-beethoven.mxl timeline + rests + beams`);
        const mSpan = match[match.length - 1].m - match[0].m + 1;
        assert.equal(mSpan, 4, `Boss ${id} must span 4 consecutive measures (got m.${match[0].m}-m.${match[match.length - 1].m})`);
        assert.ok(ph.notes.length >= 10, `Boss ${id} must contain >=10 notes`);
      }

      // Verify generated MusicXML emitted to Verovio matches exact MusicXML <beam> tags
      const generatedBeams = extractXmlBeams(xmlOf(ph));
      assert.deepEqual(
        generatedBeams,
        ph.beams,
        `L${L.n} ${id}: xmlOf() altered MusicXML beaming (got ${JSON.stringify(generatedBeams)}, expected ${JSON.stringify(ph.beams)})`
      );
    }

    if (!L.boss) {
      let handTransitions = 0;
      for (let wi = 1; wi < L.waves.length; wi++) {
        if (L.waves[wi].hand !== L.waves[wi - 1].hand) handTransitions++;
      }
      assert.ok(
        handTransitions <= 1,
        `L${L.n} must have at most 1 hand transition per round, got ${handTransitions} (${L.waves.map((w) => w.hand).join(",")})`
      );
      const counts = new Map([...allBuiltPhrases.keys()].map((id) => [id, 0]));
      for (const w of L.waves) {
        const firstNoteOwner = new Map();
        for (const f of w.foes) {
          assert.equal(f.notes.length, 1, `L${L.n} wave "${w.name}" foe must deterministically assign 1 phrase`);
          const pid = f.notes[0];
          counts.set(pid, (counts.get(pid) || 0) + 1);
          const ph = allBuiltPhrases.get(pid);
          for (const m of firsts(ph)) {
            if (firstNoteOwner.has(m)) {
              assert.equal(firstNoteOwner.get(m), pid, `L${L.n} wave "${w.name}" collision on first MIDI ${m}`);
            }
            firstNoteOwner.set(m, pid);
          }
        }
      }
      for (const [id, count] of counts) {
        assert.ok(count >= 2, `L${L.n} phrase "${id}" appears only ${count} time(s); expected >= 2`);
      }
    }
  }
});

test("Every Fur Elise phrase engraves cleanly via Verovio in Chrome with exact MusicXML beam groups and standalone flags", async () => {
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
      const { engrave, loadVerovio, xmlOf } = await import("./js/notation.js");
      const tk = await loadVerovio();
      const beamGroupsOf = (p) => {
        tk.loadData(xmlOf(p));
        const doc = new DOMParser().parseFromString(tk.renderToSVG(1), "image/svg+xml");
        return {
          beams: [...doc.querySelectorAll("g.beam")].map((b) => b.querySelectorAll("g.note").length),
          flags: doc.querySelectorAll("g.flag").length,
        };
      };

      let total = 0;
      const problems = [];
      let openSvg = null;
      let amSvg = null;

      for (const L of __vad.CONFIG.levels) {
        for (const h of Object.keys(L.sets || {})) {
          for (const [id, p] of Object.entries(L.sets[h])) {
            total++;
            try {
              const g = await engrave(p);
              if (!g || !g.ops || !g.ops.length || g.notes.length !== p.notes.length) {
                problems.push(`L${L.n} ${id}: engraved notes=${g?.notes?.length} expected=${p.notes.length}`);
              }
              if (L.n === 1 && id === "a-open") openSvg = beamGroupsOf(p);
              if (L.n === 1 && id === "a-am") amSvg = beamGroupsOf(p);
            } catch (err) {
              problems.push(`L${L.n} ${id}: ${err.message}`);
            }
          }
        }
      }
      return { total, problems, openSvg, amSvg };
    });

    assert.ok(engravedStats.total >= 75, `expected >=75 Fur Elise phrases engraved, got ${engravedStats.total}`);
    assert.deepEqual(engravedStats.problems, [], `Verovio engraving issues: ${engravedStats.problems.join("; ")}`);
    // a-open: 2-note pickup beam + 6-note bar beam + standalone flagged eighth note A4e
    assert.deepEqual(engravedStats.openSvg.beams, [2, 6], `a-open must render [2, 6] separate beam groups`);
    assert.equal(engravedStats.openSvg.flags, 1, `a-open final A4e must render 1 standalone flag`);
    // a-am (C4s E4s A4s B4e): 3-note 16th beam + 1 standalone flagged B4e (never 4-note continuous beam)
    assert.deepEqual(engravedStats.amSvg.beams, [3], `a-am must render a single [3]-note 16th beam group`);
    assert.equal(engravedStats.amSvg.flags, 1, `a-am final B4e must render 1 standalone flag`);
    assert.deepEqual(errors, [], `Browser errors: ${errors.join("; ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
