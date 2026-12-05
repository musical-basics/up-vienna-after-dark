// DOWN THE DANUBE, levels 106 to 120 (map 8): the rest of the Danube Valley, out of the Wachau past Melk and the
// narrows to Linz and on to the lakes. Its places as the rules see them, merged into config.js and art/kit.js as the
// night marsh's are (marsh.js). Every level is a place of its own (Lionel: "Every level should be a new part of the
// map"): each has its ledges (what the creatures stand on up there: a ruin's terrace, a vineyard wall, a landing
// stage, a theatre's boxes, whatever the place has), its lamps, clear of the ledges, and the props on its ledges. How
// each looks is drawn in art/toys-danube2.js (106 to 110), toys-danube3.js (111 to 115) and toys-danube4.js (116 to
// 120), from the game's toy pieces and one landmark of its own.
//
// x runs along one stretch of the street (2640 long): h 1 the first height, h 2 the second; down: how one comes off
// it. A boss level (110, 120) keeps the middle of the stretch clear for the fight.
import { lampsOf } from "./marsh.js";

export const DANUBE = {
  // 106 to 110, the Wachau
  minstrel: { n: 106, name: "The Minstrel's Ruin", things: ["lantern", "crate", "sack", "lantern", "cat"], ledges: [         // the ruin's terraces on its rock
    { x0: 180, x1: 760, h: 1, down: "steps" }, { x0: 300, x1: 660, h: 2, down: "steps" },
    { x0: 1100, x1: 1640, h: 1, down: "steps" },
    { x0: 1900, x1: 2460, h: 1, down: "steps" }, { x0: 2020, x1: 2360, h: 2, down: "ladder" }] },
  weissenkirchen: { n: 107, name: "Weissenkirchen Terraces", things: ["lantern", "barrel", "crate", "lantern", "cat"], ledges: [   // dry-stone vineyard walls
    { x0: 160, x1: 800, h: 1, down: "steps" }, { x0: 280, x1: 700, h: 2, down: "steps" },
    { x0: 1060, x1: 1620, h: 1, down: "steps" }, { x0: 1160, x1: 1500, h: 2, down: "steps" },
    { x0: 1900, x1: 2480, h: 1, down: "steps" }] },
  buckets: { n: 108, name: "The Thousand-Bucket Hill", things: ["barrel", "lantern", "sack", "crate", "cat"], ledges: [       // the hill's walls and the pickers' scaffold
    { x0: 200, x1: 780, h: 1, down: "plank" },
    { x0: 1040, x1: 1640, h: 1, down: "steps" }, { x0: 1140, x1: 1520, h: 2, down: "ladder" },
    { x0: 1880, x1: 2460, h: 1, down: "steps" }, { x0: 2000, x1: 2340, h: 2, down: "ladder" }] },
  cableferry: { n: 109, name: "The Cable Ferry", things: ["crate", "lantern", "barrel", "sack", "cat"], ledges: [            // landing stages, the ferryman's hut
    { x0: 220, x1: 760, h: 1, down: "plank" },
    { x0: 1080, x1: 1620, h: 1, down: "steps" }, { x0: 1180, x1: 1500, h: 2, down: "ladder" },
    { x0: 1880, x1: 2440, h: 1, down: "plank" }, { x0: 1980, x1: 2340, h: 2, down: "ladder" }] },
  aggstein: { n: 110, name: "Aggstein Castle", lamps: [80, 1000, 1640], things: ["lantern", "barrel", "crate", "lantern", "cat"], ledges: [           // the outer bailey's walls, the middle kept for the Toll Knight
    { x0: 180, x1: 740, h: 1, down: "steps" }, { x0: 280, x1: 640, h: 2, down: "ladder" },
    { x0: 1880, x1: 2460, h: 1, down: "steps" }, { x0: 2000, x1: 2360, h: 2, down: "ladder" }] },
  // 111 to 115, Melk and the Strudengau
  melk: { n: 111, name: "Melk Abbey", things: ["lantern", "paper", "crate", "lantern", "cat"], ledges: [                          // the abbey's bastion terraces
    { x0: 200, x1: 780, h: 1, down: "steps" }, { x0: 300, x1: 680, h: 2, down: "steps" },
    { x0: 1060, x1: 1600, h: 1, down: "steps" },
    { x0: 1880, x1: 2440, h: 1, down: "steps" }, { x0: 1980, x1: 2340, h: 2, down: "ladder" }] },
  melkterrace: { n: 112, name: "Melk's River Terrace", things: ["lantern", "chair", "paper", "lantern", "cat"], ledges: [         // the garden's balustraded steps
    { x0: 180, x1: 760, h: 1, down: "steps" },
    { x0: 1040, x1: 1620, h: 1, down: "steps" }, { x0: 1140, x1: 1520, h: 2, down: "steps" },
    { x0: 1900, x1: 2460, h: 1, down: "steps" }, { x0: 2020, x1: 2360, h: 2, down: "ladder" }] },
  prow: { n: 113, name: "The White Prow Castle", things: ["lantern", "crate", "barrel", "lantern", "cat"], ledges: [            // the rock's shelves and the castle's outworks
    { x0: 160, x1: 760, h: 1, down: "steps" }, { x0: 280, x1: 660, h: 2, down: "ladder" },
    { x0: 1100, x1: 1640, h: 1, down: "plank" },
    { x0: 1900, x1: 2480, h: 1, down: "steps" }, { x0: 2020, x1: 2380, h: 2, down: "ladder" }] },
  narrows: { n: 114, name: "The Whirlpool Narrows", things: ["barrel", "lantern", "crate", "sack", "cat"], ledges: [        // the towpath's piers over the rocks
    { x0: 220, x1: 780, h: 1, down: "plank" }, { x0: 340, x1: 680, h: 2, down: "ladder" },
    { x0: 1100, x1: 1640, h: 1, down: "steps" },
    { x0: 1960, x1: 2500, h: 1, down: "plank" }, { x0: 2080, x1: 2400, h: 2, down: "ladder" }] },
  greintheatre: { n: 115, name: "Grein's Tiny Theatre", things: ["chair", "paper", "lantern", "chair", "cat"], ledges: [   // the boxes either side, one tier over the other, the prompter's box before the stage
    { x0: 160, x1: 700, h: 1, down: "steps" }, { x0: 240, x1: 640, h: 2, down: "ladder" },
    { x0: 1180, x1: 1500, h: 1, down: "steps" },
    { x0: 1880, x1: 2440, h: 1, down: "steps" }, { x0: 1960, x1: 2360, h: 2, down: "ladder" }] },
  // 116 to 120, Linz and the lakes
  linz: { n: 116, name: "Linz Main Square", lamps: [80, 900, 1760], things: ["lantern", "crate", "paper", "barrel", "cat"], ledges: [               // arcades round the square, a balcony over them
    { x0: 200, x1: 760, h: 1, down: "steps" },
    { x0: 1060, x1: 1620, h: 1, down: "ladder" }, { x0: 1160, x1: 1520, h: 2, down: "ladder" },
    { x0: 1880, x1: 2440, h: 1, down: "steps" }, { x0: 2000, x1: 2320, h: 2, down: "ladder" }] },
  grotto: { n: 117, name: "The Dragon Grotto Train", things: ["balloon", "lantern", "crate", "balloon", "cat"], ledges: [   // rock shelves of the grotto, the station's platform
    { x0: 160, x1: 740, h: 1, down: "ladder" }, { x0: 280, x1: 620, h: 2, down: "ladder" },
    { x0: 1160, x1: 1700, h: 1, down: "plank" }, { x0: 1260, x1: 1560, h: 2, down: "steps" },
    { x0: 1960, x1: 2480, h: 1, down: "steps" }] },
  florian: { n: 118, name: "St. Florian's Organ", lamps: [80, 780, 1720], things: ["lantern", "paper", "chair", "lantern", "cat"], ledges: [   // the choir stalls, the floor kept clear before the tomb under the organ
    { x0: 180, x1: 700, h: 1, down: "steps" }, { x0: 260, x1: 620, h: 2, down: "steps" },
    { x0: 1160, x1: 1640, h: 1, down: "steps" },
    { x0: 1880, x1: 2420, h: 1, down: "steps" }, { x0: 1960, x1: 2320, h: 2, down: "ladder" }] },
  gmunden: { n: 119, name: "The Green Pottery Town", things: ["lantern", "crate", "barrel", "paper", "cat"], ledges: [         // the potters' arcades and the town hall's balcony
    { x0: 200, x1: 780, h: 1, down: "steps" },
    { x0: 1060, x1: 1600, h: 1, down: "steps" }, { x0: 1160, x1: 1500, h: 2, down: "ladder" },
    { x0: 1860, x1: 2420, h: 1, down: "steps" }, { x0: 1980, x1: 2320, h: 2, down: "ladder" }] },
  lakecastle: { n: 120, name: "The Lake Castle", lamps: [80, 1000, 1640], things: ["lantern", "barrel", "crate", "lantern", "cat"], ledges: [        // the boathouses at either end, the bridge kept clear for the Lake Serpent
    { x0: 200, x1: 760, h: 1, down: "plank" }, { x0: 320, x1: 640, h: 2, down: "ladder" },
    { x0: 1880, x1: 2440, h: 1, down: "plank" }, { x0: 1980, x1: 2340, h: 2, down: "ladder" }] },
};

export const LEDGES_D = Object.fromEntries(Object.entries(DANUBE).map(([id, P]) => [id, P.ledges.map((l) => ({ ...l }))]));
export const LAMPS_D = Object.fromEntries(Object.entries(LEDGES_D).map(([id, L]) => [id, DANUBE[id].lamps || lampsOf(L)]));
export const THINGS_D = Object.fromEntries(Object.entries(DANUBE).map(([id, P]) => [id, P.things]));
// each place's own throw of the dice, so no two are laid alike (art/toys-world.js chunk, art/kit.js propsOf)
export const SEEDS_D = Object.fromEntries(Object.keys(DANUBE).map((id, i) => [id, 2003 + i * 17 + [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 499, 3)]));
