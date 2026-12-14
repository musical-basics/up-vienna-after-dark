// Drops him on every spot of every room a body can be on and walks him to the room's start: is there a corner that keeps him?
//   node tests/places.mjs
import { settle, areaAt, AREAS, BOUNDS } from "../js/map.js";
import { Game } from "../js/rules.js";
const cards = { tiers: { t1: ["-"], t2: ["-"], t3: ["-"], boss: ["-"] }, phrases: { "-": { label: "", notes: [60], chords: [[0]] } } }, g = new Game({ cards }), h = g.hero, bad = []; let n = 0; g.room = null; g.gates = [true, true, true];
for (let x = BOUNDS.x0; x < BOUNDS.x1; x += 0.37) for (let z = BOUNDS.z0; z < BOUNDS.z1; z += 0.37) {
  const a = areaAt(x, z), p = { x, z }; if (a < 0) continue; settle(p, h.r, g.gates); if (areaAt(p.x, p.z) !== a) continue; n++; const S = AREAS[a].start; Object.assign(h, { x: p.x, z: p.z, vx: 0, vz: 0, push: { x: 0, z: 0 } }); g.setGoal(S.x, S.z); let i = 0;
  for (; i < 960; i++) { g.stepHero(1 / 30); if (Math.hypot(h.x - S.x, h.z - S.z) < 0.4) break; if (!g.goal) g.setGoal(S.x, S.z); } if (i >= 960) bad.push([x, z, h.x, h.z].map((v) => v.toFixed(2)).join(" "));
}
console.log(`${n} places, ${bad.length} he never left`, bad.slice(0, 12)); process.exit(bad.length ? 1 : 0);
