// Every card draws exactly the notes the game listens for, and they sit in the hand's range:
// the left hand at G4 and below, the right hand at G3 and above (his #3968: a left-hand card
// in a hand-switch level showed the right hand's octave, far above G4).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { parseHand } from "../web/js/attack-core.js";

const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");
const partials = JSON.parse(fs.readFileSync(path.join(WEB, "attack/partials.json"), "utf8"));
const settings = settingsOf(JSON.parse(fs.readFileSync(path.join(WEB, "data/settings.json"), "utf8")));
const levelsOf = (file) => compileLevels(CONFIG, JSON.parse(fs.readFileSync(path.join(WEB, "data", file), "utf8")), partials, settings);
const drawn = (p) => parseHand(p.renderText || p.text).filter((e) => !e.rest).flatMap((e) => e.notes.map((n) => n.midi));

for (const file of ["levels.json", "elise-levels.json", "feux-levels.json"]) {
  test(`${file}: every card draws the notes it is played with, in its hand's range`, () => {
    const bad = [];
    let seen = 0;
    for (const L of levelsOf(file)) {
      const groups = [...Object.entries(L.sets), ...Object.entries(L.extras)];
      for (const [hand, set] of groups) {
        const H = CONFIG.hands[hand];
        for (const p of Object.values(set)) {
          seen++;
          if (p.hand !== hand) bad.push(`level ${L.n} ${p.id}: built for ${p.hand}, played by ${hand}`);
          for (const n of p.notes) if (n < H.low || n > H.high) { bad.push(`level ${L.n} ${p.id}: plays ${n}, outside the ${H.name.toLowerCase()}`); break; }
          if (p.xml) continue;          // drawn from a score's own notation
          const d = drawn(p);
          if (d.join() !== p.notes.join()) bad.push(`level ${L.n} ${p.id} (${hand}): draws ${d.join(" ")} but listens for ${p.notes.join(" ")}`);
        }
      }
    }
    assert.ok(seen > 100, `only ${seen} cards found`);
    assert.deepEqual(bad, []);
  });
}

test("the left hand's cards stop at G4 and the right hand's start at G3", () => {
  assert.equal(CONFIG.hands.l.high, 67);
  assert.equal(CONFIG.hands.r.low, 55);
});
