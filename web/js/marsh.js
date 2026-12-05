// THE NIGHT MARSH, where Feux follets is played (campaigns.js feux): its places as the rules see them, merged into
// config.js. Every level is a place of its own (Lionel: "Every level should be a new part of the map"): each has its
// ledges (what the creatures stand on up there: a stilted boardwalk, a peat bank, a hut's roof, a hummock, a stack
// of turf, whatever the place has), its lamps on their posts, clear of the ledges, and the props on its ledges
// (art/kit.js). How each looks is drawn in art/toys-marsh*.js, from one marsh kit and a landmark of its own.
//
// A ledge layout is one of the forest's shapes (config.js meadowgate to cuckoo), x along one stretch of the street
// (2640 long): h 1 the first height, h 2 the second; down: how one comes off it. The lamps stand where no ledge of
// the first height is, so a lamp is never inside a wall.

const SHAPES = {
  a: [{ x0: 180, x1: 760, h: 1, down: "steps" }, { x0: 300, x1: 640, h: 2, down: "ladder" }, { x0: 1180, x1: 1700, h: 1, down: "plank" }, { x0: 1940, x1: 2480, h: 1, down: "steps" }],
  b: [{ x0: 160, x1: 720, h: 1, down: "steps" }, { x0: 1080, x1: 1640, h: 1, down: "ladder" }, { x0: 1200, x1: 1520, h: 2, down: "ladder" }, { x0: 1920, x1: 2480, h: 1, down: "steps" }],
  c: [{ x0: 200, x1: 760, h: 1, down: "plank" }, { x0: 1120, x1: 1660, h: 1, down: "steps" }, { x0: 1900, x1: 2460, h: 1, down: "steps" }, { x0: 2020, x1: 2360, h: 2, down: "ladder" }],
  d: [{ x0: 220, x1: 780, h: 1, down: "steps" }, { x0: 340, x1: 680, h: 2, down: "ladder" }, { x0: 1100, x1: 1640, h: 1, down: "steps" }, { x0: 1960, x1: 2500, h: 1, down: "plank" }, { x0: 2080, x1: 2400, h: 2, down: "ladder" }],
  e: [{ x0: 160, x1: 740, h: 1, down: "ladder" }, { x0: 280, x1: 620, h: 2, down: "ladder" }, { x0: 1160, x1: 1700, h: 1, down: "plank" }, { x0: 1260, x1: 1560, h: 2, down: "steps" }, { x0: 1960, x1: 2480, h: 1, down: "steps" }],
  // a boss's: the hollow's edge, room in the middle for the fight
  boss: [{ x0: 200, x1: 700, h: 1, down: "steps" }, { x0: 1900, x1: 2460, h: 1, down: "steps" }, { x0: 2020, x1: 2340, h: 2, down: "ladder" }],
};

// each place: its name (as the level's), which shape its ledges are, and what lies on them (lamps: where its own stand)
export const MARSH = {
  // map 1, the marsh edge (levels 1 to 15)
  boggate: { name: "The Bog Gate", shape: "a", things: ["lantern", "basket", "cat", "sack"] },
  reedbed: { name: "Reed Bed Path", shape: "b", things: ["basket", "lantern", "cat", "pot"] },
  boardwalk: { name: "The Boardwalk", shape: "c", things: ["lantern", "crate", "cat", "basket"] },
  cattail: { name: "Cattail Creek", shape: "d", things: ["pot", "lantern", "cat", "basket"] },
  peat: { name: "The Peat Cuttings", shape: "e", things: ["sack", "barrel", "lantern", "cat"] },
  heron: { name: "Heron Pool", shape: "a", things: ["lantern", "basket", "cat", "pot"] },
  ferry: { name: "The Lantern Ferry", shape: "b", things: ["barrel", "lantern", "crate", "cat"] },
  toadhollow: { name: "Toad Hollow", shape: "d", things: ["pot", "lantern", "cat", "basket"] },
  rushhut: { name: "The Rush Hut", shape: "e", things: ["basket", "lantern", "sack", "cat"] },
  wisphollow: { name: "The Wisp Hollow", shape: "boss", things: ["lantern", "lantern", "cat", "urn"], lamps: [100, 980, 1720] },
  eelweir: { name: "The Eel Weir", shape: "c", things: ["basket", "barrel", "lantern", "cat"] },
  osier: { name: "Osier Island", shape: "a", things: ["basket", "basket", "lantern", "cat"] },
  stiltmill: { name: "The Stilt Mill", shape: "e", things: ["sack", "gear", "lantern", "cat"] },
  hummocks: { name: "Moss Hummocks", shape: "b", things: ["pot", "lantern", "cat", "urn"] },
  fireflyfair: { name: "The Firefly Fair", shape: "d", things: ["balloon", "lantern", "crate", "cat"] },
};

// the lamps of a place: one in each gap between its ledges of the first height
export function lampsOf(ledges, period = 2640) {
  const low = ledges.filter((l) => l.h === 1).sort((a, b) => a.x0 - b.x0), out = [];
  let from = 0;
  for (const l of low) { if (l.x0 - 40 - from >= 80) out.push(Math.round((from + l.x0 - 40) / 2 / 20) * 20); from = l.x1 + 40; }
  const first = out.length ? out[0] : 0, last = Math.min(period - 60, Math.round((from + period) / 2 / 20) * 20);
  if (period - from >= 80 && period + first - last >= 300) out.push(last);      // (not two lamps side by side where one stretch meets the next)
  return out;
}
export const LEDGES_M = Object.fromEntries(Object.entries(MARSH).map(([id, P]) => [id, SHAPES[P.shape].map((l) => ({ ...l }))]));
export const LAMPS_M = Object.fromEntries(Object.entries(LEDGES_M).map(([id, L]) => [id, MARSH[id].lamps || lampsOf(L)]));
export const THINGS_M = Object.fromEntries(Object.entries(MARSH).map(([id, P]) => [id, P.things]));
// each place's own throw of the dice, so no two are laid alike (art/toys-world.js chunk, art/kit.js propsOf)
export const SEEDS_M = Object.fromEntries(Object.keys(MARSH).map((id, i) => [id, 701 + i * 12 + [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7)]));
