// Every recruitment in every campaign has phrases to sing. Für Elise's 5 and 10 took theirs from level 4, whose runs are
// all six or seven notes long: no phrase was short enough, recruitment threw, and the game stood still on the cards
// after The Mill Race (Lionel, #4009, Dec 5 2026). Now each names a level with three or more short enough, and if one
// ever does not, the nearest level before it that has them is used; with none at all, the recruitment is passed over.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, settingsOf } from "../web/js/levels.js";
import { recruitSource, shortEnough, createConversion } from "../web/js/convert.js";

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "web");
const read = (f) => JSON.parse(fs.readFileSync(path.join(WEB, f), "utf8"));
const partials = read("attack/partials.json"), settings = settingsOf(read("data/settings.json"));
const short = (F) => Object.values(F.set).filter((P) => shortEnough(CONFIG, P)).length;

for (const [name, file] of [["Vienna", "data/levels.json"], ["Für Elise", "data/elise-levels.json"], ["Feux follets", "data/feux-levels.json"]]) {
  test(`${name}: every recruitment names a level with three or more phrases short enough, and begins`, () => {
    const levels = compileLevels(CONFIG, read(file), partials, settings), recruits = levels.filter((l) => l.recruit);
    assert.ok(recruits.length >= 2, `${name} has recruitments`);
    for (const L of recruits) {
      const named = levels.find((l) => l.n === L.recruit.phrasesOf);
      assert.ok(named, `${name} ${L.n}: names level ${L.recruit.phrasesOf}`);
      assert.ok(short(named) >= 3, `${name} ${L.n}: level ${named.n} has ${short(named)} phrases of ${CONFIG.recruit.most} single notes or fewer`);
      const F = recruitSource(CONFIG, levels, L.n);
      assert.equal(F.n, named.n, `${name} ${L.n}: sings level ${named.n}'s`);
      assert.doesNotThrow(() => createConversion({ cfg: CONFIG, phrases: F.set, hand: F.hand, seed: 3, kinds: L.recruit.who }));
    }
  });
}

test("a recruitment whose named level has no phrase short enough sings the nearest level's before it that has", () => {
  const levels = compileLevels(CONFIG, read("data/elise-levels.json"), partials, settings);
  const broken = levels.map((l) => (l.n === 5 ? { ...l, recruit: { ...l.recruit, phrasesOf: 4 } } : l));
  assert.equal(short(broken.find((l) => l.n === 4)), 0, "level 4's runs are all too long");
  const F = recruitSource(CONFIG, broken, 5);
  assert.ok(F.n < 5 && short(F) >= 3, `level ${F.n} instead`);
  assert.doesNotThrow(() => createConversion({ cfg: CONFIG, phrases: F.set, hand: F.hand, seed: 3 }));
});
