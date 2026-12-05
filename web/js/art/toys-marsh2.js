// LAMPLIT TOYS, the night marsh of Feux follets, maps 2 to 4 (levels 16 to 50): the deep fen, past the sunken chapel
// to the drowned mill; the drowned country, its villages and meres under the water, to the lantern court; and the
// wisps' heart, along the spiral causeway to where the little lights come from. As on map 1 (toys-marsh.js) each place
// is the marsh kit (toys-marsh-kit.js) laid its own way, with a look and a landmark of its own. toys-world.js lays them.
import { PI, TAU, mix } from "./kit.js";
import { marsh, ledgeOf, wisps, marshGround, polelamp, reeds, cattails, hummock, deadTree, alder, osier, mere, pool, peatBank, turfStack, stake, boardwalk, lightOrb, lilies, chip, puff, rock, tuft, MUD, PEAT, PEAT2, MOSS, MOSS2, SEDGE, REED, CAT, BARK, SILVER, PLANK, POST, LIGHT } from "./toys-marsh-kit.js";

const IRON = "#2a2230", STONE = ["#6a6e7c", "#5a5e6a", "#7a7e8c"], CLAY = "#8a6a4a", CLOTH = ["#c8415a", "#e8dcc4", "#3a7fae", "#d98a2e"];
const lamp = (s, x, z) => polelamp(s, x, z);
const sky = (top, mid, low, glow) => [[0, top], [0.45, mid], [0.8, low], [1, glow]];
const LEDGE = { stone: ["#5a5e6a", "#6a6e7c", MOSS], hummock: [MOSS, MOSS2, "#6a9a4a"], boardwalk: [PLANK, "#8a6a48", "#9a7a54"], peat: [PEAT, PEAT2, MOSS], hut: ["#a8945a", "#988650", "#c8b070"] };
// a place: its colours, the marsh laid its way (look, as marsh() takes it), its ledges, its wisps, and its landmark
const place = (o) => ({
  fog: o.fog, ground: o.ground, sky: sky(...o.sky), halo: o.halo || "#d8ffb0", ledge: LEDGE[o.ledge], near: o.near, city: false, bare: true, lamp,
  build(s, pl, q, ctx) { marsh(s, pl, q, ctx.L, ctx.under, o.look); o.land(s, pl, q, ctx); },
  ledge_: ledgeOf(o.ledge),
  live(group) { const [n, cols, y1] = o.wisps || [7]; return wisps(group, n, -6.3, -10.8, 0.4, y1 || 2.3, cols); },
});
// a pitched roof of two slopes over a box, along x
const roof = (s, x, y, z, w, d, h, col) => { for (const k of [-1, 1]) s.box(col, x, y + h / 2, z + (k * d) / 4, w + 0.2, 0.08, Math.hypot(d / 2, h) + 0.08, { r: [k * Math.atan2(h, d / 2), 0, 0] }); };
// a little light on a stub of candle
const candle = (s, x, y, z, h = 0.3, r = 0.06) => { s.cyl("#f4ecd0", [x, y, z], [x, y + h, z], r, r * 0.9, { seg: 6 }); lightOrb(s, x, y + h + 0.07, z, 0.05, "#ffe6a0"); };
const LIGHTS = ["#c8ffd8", "#a8f0ff", "#fff2b0", "#d0c8ff"];

export const PLACES_M2 = {
  /* ======================================================================= map 2: the deep fen (16 to 30) */
  // 16: a chapel gone half under, leaning; its bell-cote, a window still lit, the stones of its yard in the water
  sunkenchapel: place({
    fog: "#122634", ground: "#7a8a8c", sky: ["#02081a", "#0a1a36", "#18304a", "#36585a"], halo: "#ffe8b0", near: "#16262a", ledge: "stone",
    look: { water: "mere", trees: "dead", reeds: 0.7, hummocks: 3 },
    land(s, pl, q) {
      const CX = 14, CZ = -9.4, lean = 0.12;
      s.box("#7a7e8c", CX, 0.9, CZ, 3.4, 1.9, 1.9, { r: [0, 0, lean] });
      for (let i = 0; i < 4; i++) s.box(mix("#7a7e8c", "#3a3e4c", 0.3), CX - 1.2 + i * 0.8, 0.4 + (i % 2) * 0.6, CZ + 0.96, 0.5, 0.26, 0.04, { r: [0, 0, lean] });
      roof(s, CX + 0.2, 1.9, CZ, 3.6, 2.0, 0.9, "#3a3450");
      s.box("#7a7e8c", CX - 1.5, 2.6, CZ, 0.5, 0.9, 0.5, { r: [0, 0, lean] }); s.cone("#3a3450", [CX - 1.6, 3.05, CZ], [CX - 1.7, 3.6, CZ], 0.42, { seg: 4 });
      s.add(chip, "#c8a040", { p: [CX - 1.52, 2.6, CZ], s: [0.14, 0.16, 0.14] });
      s.box("#ffd27a", CX + 0.5, 1.1, CZ + 0.97, 0.36, 0.6, 0.03, { glow: true, r: [0, 0, lean] }); s.cone("#ffd27a", [CX + 0.52, 1.36, CZ + 0.97], [CX + 0.54, 1.56, CZ + 0.97], 0.18, { seg: 3, glow: true });
      for (let i = 0; i < 7; i++) { const x = 4 + i * 3.1 + q(), z = -7.2 - q() * 1.2, h = 0.4 + q() * 0.3; s.box(STONE[i % 3], x, h / 2 - 0.1, z, 0.34, h, 0.1, { r: [(q() - 0.5) * 0.4, 0, (q() - 0.5) * 0.5] }); }
    },
  }),
  // 17: a black oak dug up by the bog, standing again: a twisted trunk, roots like ribs, a lantern hung in it
  bogoak: place({
    fog: "#16261e", ground: "#80907a", sky: ["#030a14", "#0c1c2a", "#1c3434", "#3a5a48"], near: "#1c2a22", ledge: "peat",
    look: { water: "pools", trees: "alder", reeds: 1 },
    land(s, pl, q) {
      const X = 13.6, Z = -8.6, BLACK = "#24201e";
      s.tube(BLACK, [[X, -0.1, Z], [X + 0.3, 1.4, Z - 0.1], [X - 0.2, 2.8, Z + 0.1], [X + 0.1, 3.6, Z]], 0.38, { seg: 10 });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * PI - 0.1, r = 1.6 + q() * 0.6; s.tube(BLACK, [[X, 0.5, Z], [X + Math.cos(a) * r * 0.5, 0.9, Z + Math.sin(a) * 0.6 - 0.4], [X + Math.cos(a) * r, -0.05, Z + Math.sin(a) * 0.9 - 0.6]], 0.11, { seg: 8 }); }
      for (let i = 0; i < 5; i++) { const y = 2.2 + i * 0.3, d = i % 2 ? 1 : -1; s.tube(BLACK, [[X, y, Z], [X + d * 0.9, y + 0.5, Z + 0.2], [X + d * 1.6, y + 0.4 + q() * 0.5, Z + (q() - 0.5)]], 0.07, { seg: 6 }); }
      s.cyl(IRON, [X + 1.1, 2.6, Z + 0.2], [X + 1.1, 2.2, Z + 0.2], 0.012, 0.012, { seg: 4 }); s.box("#d8ffb0", X + 1.1, 2.05, Z + 0.2, 0.18, 0.26, 0.18, { glow: true });
    },
  }),
  // 18: pools of still water with mist lying on them, stepping stones between, a white rag on a stake to show the way
  mistpools: place({
    fog: "#2a3a44", ground: "#8a989c", sky: ["#04081a", "#121e36", "#2a3a4a", "#5a6a6a"], halo: "#e8f4ff", near: "#243034", ledge: "hummock",
    look: { water: "pools", trees: "dead", reeds: 0.5, hummocks: 3 }, wisps: [8, ["#e8f4ff", "#c8ffd8", "#d0c8ff"]],
    land(s, pl, q) {
      for (let i = 0; i < 9; i++) pool(s, pl, q, 3 + i * 2.6, -7.6 - (i % 3) * 1.1, 0.8 + q() * 0.5, 0.45);
      for (let i = 0; i < 26; i++) s.add(puff, i % 2 ? "#a8b8c4" : "#b8c4d0", { p: [q() * 26, 0.15 + q() * 0.25, -7 - q() * 3.5], s: [0.8 + q() * 0.8, 0.12, 0.4 + q() * 0.3] });
      for (let i = 0; i < 8; i++) rock(s, q, 10 + i * 0.7, 0.04, -7.4 - Math.sin(i) * 0.4, 0.16);
      stake(s, 15.8, -7.2, 1.6); s.box("#f0f0e8", 15.95, 1.35, -7.2, 0.3, 0.4, 0.02, { r: [0, 0, -0.2] });
    },
  }),
  // 19: the cranberry beds flooded for the picking, red berries floating in squares between the dykes, the pickers' rakes
  cranberry: place({
    fog: "#24202c", ground: "#8a8488", sky: ["#06061a", "#161a36", "#2e2a40", "#5a4a50"], halo: "#ffd0d8", near: "#2a2228", ledge: "hummock",
    look: { water: null, trees: "alder", reeds: 0.6, hummocks: 2 },
    land(s, pl, q) {
      for (let k = 0; k < 3; k++) {
        const x0 = 2 + k * 8, z = -8.4;
        mere(s, pl, q, x0, x0 + 6.6, -6.8, -10.4, ["#2a1828", "#3a2030", "#6a4060"]);
        for (let i = 0; i < 70; i++) pl.add(chip, i % 3 ? "#c8283a" : "#e84a5a", { p: [x0 + q() * 6.6, 0.05, z + (q() - 0.5) * 3.2], s: [0.06, 0.05, 0.06] });
        s.box(MOSS, x0 + 7.3, 0.15, z, 0.6, 0.3, 3.8);
      }
      for (const x of [9.4, 17.6]) { s.cyl(PLANK, [x, 0.3, -6.6], [x + 0.9, 1.3, -6.9], 0.03, 0.03, { seg: 4 }); s.box(POST, x + 0.95, 1.3, -6.9, 0.5, 0.12, 0.08); for (let i = 0; i < 6; i++) s.cyl(POST, [x + 0.75 + i * 0.08, 1.24, -6.9], [x + 0.75 + i * 0.08, 1.08, -6.9], 0.012, 0.012, { seg: 3 }); }
      for (const x of [12.2, 12.8]) { s.cyl("#6a4a30", [x, 0, -6.5], [x, 0.6, -6.5], 0.24, 0.22, { seg: 8 }); for (let i = 0; i < 8; i++) s.add(chip, "#c8283a", { p: [x + (q() - 0.5) * 0.3, 0.62, -6.5 + (q() - 0.5) * 0.3], s: [0.06, 0.05, 0.06] }); }
    },
  }),
  // 20: the mere of wax, where the Fen Candle burns: stubs of candles on every stone round the water, wax run down
  // into the mere and set white on it
  waxmere: place({
    fog: "#20182a", ground: "#8a8288", sky: ["#04041a", "#141434", "#2a2440", "#6a4a40"], halo: "#ffe6a0", near: "#261e24", ledge: "stone",
    look: { water: "mere", trees: "dead", reeds: 0.4, hummocks: 3, treeGap: 2.6 }, wisps: [10, ["#ffe6a0", "#fff2b0", "#ffd0a0"], 2.8],
    land(s, pl, q) {
      for (let i = 0; i < 26; i++) pl.add(chip, "#f4ecd0", { p: [q() * 26, 0.04, -7 - q() * 4], s: [0.3 + q() * 0.5, 0.02, 0.15 + q() * 0.2] });
      for (let i = 0; i < 14; i++) { const a = (i / 14) * PI, x = 13.2 + Math.cos(a) * 9.5, z = -7.8 - Math.sin(a) * 2.8; rock(s, q, x, 0.12, z, 0.3); candle(s, x, 0.25, z, 0.25 + q() * 0.5, 0.07 + q() * 0.05); }
      for (let i = 0; i < 4; i++) { const x = 11.4 + i * 1.2; s.cyl("#f4ecd0", [x, 0, -11], [x, 1.2 + i * 0.3, -11], 0.18, 0.16, { seg: 7 }); s.cone("#f4ecd0", [x + 0.1, 0.9 + i * 0.3, -10.84], [x + 0.12, 0.4 + i * 0.3, -10.84], 0.05, { seg: 4 }); lightOrb(s, x, 1.35 + i * 0.3, -11, 0.09, "#ffe6a0"); }
    },
  }),
  // 21: the duck decoy: a pond with wooden ducks riding on it, a curved pipe of netting on hoops, a screen of reeds
  decoys: place({
    fog: "#142a30", ground: "#82908c", sky: ["#020a18", "#0c1c32", "#1c3240", "#3a5a52"], near: "#1a2a28", ledge: "boardwalk",
    look: { water: "mere", trees: "osier", reeds: 0.8 },
    land(s, pl, q) {
      for (let i = 0; i < 9; i++) { const x = 3 + i * 2.6 + q(), z = -7.4 - q() * 3, f = q() < 0.5 ? 1 : -1; s.add(puff, i % 3 ? "#8a6a4a" : "#5a6a4a", { p: [x, 0.1, z], s: [0.32, 0.14, 0.18] }); s.add(chip, "#3a5a3a", { p: [x + f * 0.26, 0.28, z], s: [0.1, 0.1, 0.09] }); s.cone("#d8a040", [x + f * 0.34, 0.27, z], [x + f * 0.46, 0.26, z], 0.03, { seg: 4 }); }
      const PX = 16, PZ = -9.4;
      for (let i = 0; i < 7; i++) { const r = 1.2 - i * 0.14, x = PX + i * 0.7, z = PZ - i * 0.22; s.tube(PLANK, [[x, 0, z - r], [x, r * 1.1, z], [x, 0, z + r]], 0.03, { seg: 8 }); }
      s.tube("#c8c0a0", [[PX, 1.3, PZ], [PX + 2.1, 0.9, PZ - 0.7], [PX + 4.2, 0.4, PZ - 1.4]], 0.02, { seg: 8 });
      for (let x = 10; x < 14.5; x += 0.3) s.cone(REED[Math.floor(q() * 4)], [x, 0, -7.6], [x + (q() - 0.5) * 0.1, 1.3, -7.6], 0.06, { seg: 3 });
    },
  }),
  // 22: the smokehouse: a turf hut with smoke going up from its roof, eels hung on racks before it
  smokehouse: place({
    fog: "#1e2224", ground: "#868480", sky: ["#04060f", "#121828", "#262a34", "#4a4a44"], halo: "#ffd8a0", near: "#222222", ledge: "peat",
    look: { water: "creek", trees: "dead", reeds: 0.7 }, wisps: [6, ["#ffd8a0", "#c8ffd8"]],
    land(s, pl, q) {
      const X = 14, Z = -8.8;
      s.box(PEAT, X, 0.7, Z, 2.6, 1.4, 1.8); roof(s, X, 1.4, Z, 2.8, 2.0, 0.7, "#8a7a4a");
      s.box("#1a1210", X + 0.4, 0.5, Z + 0.91, 0.6, 1.0, 0.02); s.box("#ffb060", X + 0.4, 0.4, Z + 0.92, 0.4, 0.5, 0.01, { glow: true });
      for (let i = 0; i < 12; i++) s.add(puff, i % 2 ? "#8a8a90" : "#a0a0a8", { p: [X - 0.6 + i * 0.05, 2.3 + i * 0.35, Z - 0.2 + Math.sin(i) * 0.2], s: [0.25 + i * 0.05, 0.2 + i * 0.03, 0.25] });
      for (const rx of [9.6, 18.2]) { stake(s, rx, -7.2, 1.4); stake(s, rx + 1.6, -7.2, 1.4); s.cyl(POST, [rx, 1.3, -7.2], [rx + 1.6, 1.3, -7.2], 0.03, 0.03, { seg: 5 }); for (let i = 0; i < 6; i++) s.tube("#4a4a3a", [[rx + 0.2 + i * 0.24, 1.3, -7.2], [rx + 0.24 + i * 0.24, 1.0, -7.18], [rx + 0.2 + i * 0.24, 0.7, -7.2]], 0.03, { seg: 5 }); }
    },
  }),
  // 23: the quaking bog: moss floating on the water, torn here and there; stakes with rags to warn, a cart wheel gone down
  quaking: place({
    fog: "#18282a", ground: "#828e80", sky: ["#030a14", "#0e1c2c", "#1e3234", "#405a48"], near: "#1c2a24", ledge: "hummock",
    look: { water: "pools", trees: "dead", reeds: 0.6, hummocks: 10 },
    land(s, pl, q) {
      for (let i = 0; i < 14; i++) hummock(s, q, 2 + q() * 22, -7 - q() * 3.5, 0.4 + q() * 0.3, q() < 0.5 ? MOSS : MOSS2);
      for (let i = 0; i < 18; i++) pl.add(chip, "#a8d0e8", { p: [3 + q() * 20, 0.04, -7 - q() * 3], s: [0.04, 0.04, 0.04] });
      for (const x of [6.2, 11.4, 16.6, 21.8]) { stake(s, x, -6.9, 1.2); s.box(CLOTH[0], x + 0.12, 1.05, -6.9, 0.22, 0.14, 0.02, { r: [0, 0, -0.3] }); }
      const WX = 13.8, WZ = -9; s.ring(PLANK, WX, 0.35, WZ, 0.55, 0.05, { r: [0.3, 0.2, 0] }); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; s.cyl(PLANK, [WX, 0.35, WZ], [WX + Math.cos(a) * 0.5, 0.35 + Math.sin(a) * 0.48, WZ - Math.sin(a) * 0.15], 0.02, 0.02, { seg: 4 }); }
    },
  }),
  // 24: the fowler's hide: a hut of reeds with a slit to watch from, nets on poles, a row of wooden geese
  fowlershide: place({
    fog: "#162a2a", ground: "#869484", sky: ["#020a16", "#0c1e2e", "#1e3436", "#425c4a"], near: "#1c2c26", ledge: "hut",
    look: { water: "creek", trees: "osier", reeds: 1.2 },
    land(s, pl, q) {
      const X = 13.4, Z = -8.6;
      for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU; s.cone(REED[i % 4], [X + Math.cos(a) * 0.9, 0, Z + Math.sin(a) * 0.7], [X, 1.9, Z], 0.08, { seg: 3 }); }
      s.box("#140e08", X + 0.85, 1.0, Z, 0.04, 0.12, 0.6);
      for (const x of [16.2, 18.4]) { stake(s, x, -7.6, 1.6); }
      for (let i = 0; i < 9; i++) s.cyl("#b8b090", [16.2, 0.4 + i * 0.13, -7.6], [18.4, 0.4 + i * 0.13, -7.6], 0.006, 0.006, { seg: 3 });
      for (let i = 0; i < 9; i++) s.cyl("#b8b090", [16.2 + i * 0.27, 0.4, -7.6], [16.2 + i * 0.27, 1.5, -7.6], 0.006, 0.006, { seg: 3 });
      for (let i = 0; i < 5; i++) { const x = 5 + i * 1.1, z = -7.2; s.add(puff, "#7a6a5a", { p: [x, 0.16, z], s: [0.3, 0.16, 0.16] }); s.cyl("#3a3a3a", [x + 0.2, 0.2, z], [x + 0.32, 0.55, z], 0.04, 0.04, { seg: 5 }); s.add(chip, "#3a3a3a", { p: [x + 0.36, 0.6, z], s: [0.08, 0.07, 0.07] }); }
    },
  }),
  // 25: the old sluice: two stone piers, a gate of boards between them, the winding wheel on its frame, water pouring
  sluice: place({
    fog: "#122630", ground: "#7e8c8e", sky: ["#020818", "#0a1a34", "#1a3044", "#38585a"], near: "#1a282c", ledge: "stone",
    look: { water: "creek", trees: "alder", reeds: 0.8 },
    land(s, pl, q) {
      const X = 13.6, Z = -7.2;
      for (const d of [-1, 1]) s.box(STONE[d > 0 ? 0 : 1], X + d * 1.3, 0.8, Z, 0.7, 1.7, 1.2);
      for (let i = 0; i < 5; i++) s.box(i % 2 ? PLANK : mix(PLANK, "#2a1a10", 0.3), X, 0.3 + i * 0.26, Z, 1.9, 0.24, 0.1);
      s.box(POST, X, 1.9, Z, 3.4, 0.16, 0.3);
      s.ring(IRON, X, 2.5, Z, 0.45, 0.05, { r: [0, 0, 0] }); for (let i = 0; i < 4; i++) { const a = (i / 4) * PI; s.cyl(IRON, [X - Math.cos(a) * 0.45, 2.5 - Math.sin(a) * 0.45, Z], [X + Math.cos(a) * 0.45, 2.5 + Math.sin(a) * 0.45, Z], 0.02, 0.02, { seg: 4 }); } s.cyl(IRON, [X, 2.5, Z], [X, 1.9, Z], 0.04, 0.04, { seg: 5 });
      for (let i = 0; i < 8; i++) s.box("#c8e0ff", X - 0.8 + i * 0.23, 0.1, Z - 0.7, 0.12, 0.2, 0.3, { glow: true });
    },
  }),
  // 26: bittern reeds: the tallest reeds of all, and a bittern standing among them, its bill to the sky
  bittern: place({
    fog: "#182c24", ground: "#8a9a80", sky: ["#030c16", "#0e2230", "#223a38", "#4a6048"], near: "#1e3026", ledge: "hummock",
    look: { water: "creek", trees: "osier", reeds: 2.2, hummocks: 4 },
    land(s, pl, q) {
      for (let x = 0; x < 26; x += 0.3) reeds(s, q, x, -8.6 - q() * 2, 4, 2.4, 0.3);
      const X = 13.6, Z = -7.6, B = "#8a6a40";
      s.cyl("#a89060", [X - 0.06, 0, Z], [X - 0.06, 0.6, Z], 0.025, 0.025, { seg: 4 }); s.cyl("#a89060", [X + 0.06, 0, Z], [X + 0.06, 0.6, Z], 0.025, 0.025, { seg: 4 });
      s.add(puff, B, { p: [X, 0.9, Z], s: [0.26, 0.4, 0.22] }); s.cyl(B, [X, 1.2, Z], [X + 0.04, 1.75, Z], 0.1, 0.07, { seg: 6 });
      for (let i = 0; i < 5; i++) s.box("#4a3420", X + 0.1, 0.7 + i * 0.18, Z, 0.02, 0.06, 0.2);
      s.cone("#d8b040", [X + 0.04, 1.75, Z], [X + 0.08, 2.15, Z], 0.04, { seg: 4 }); s.add(chip, "#ffd840", { p: [X + 0.08, 1.74, Z + 0.06], s: [0.025, 0.025, 0.025] });
    },
  }),
  // 27: the log bridge: one great log over the dyke, posts at each end, a rope to hold
  logbridge: place({
    fog: "#142a2c", ground: "#82908a", sky: ["#020a16", "#0c1c30", "#1c3238", "#3a5a4e"], near: "#1a2a26", ledge: "peat",
    look: { water: "creek", trees: "alder", reeds: 0.9 },
    land(s, pl, q) {
      const X = 13.6, Z = -8.4;
      s.box(MUD, X - 3.4, 0.3, Z, 2.4, 0.6, 3.2); s.box(MUD, X + 3.4, 0.3, Z, 2.4, 0.6, 3.2);
      mere(s, pl, q, X - 2.2, X + 2.2, -6.6, -10.4);
      s.cyl(BARK, [X - 3.2, 0.65, Z], [X + 3.2, 0.62, Z + 0.1], 0.3, 0.26, { seg: 8 }); for (let i = 0; i < 6; i++) s.ring(mix(BARK, "#000000", 0.3), X - 2.6 + i * 1.0, 0.64, Z, 0.29, 0.02, { r: [0, PI / 2, 0] });
      for (const d of [-1, 1]) { stake(s, X + d * 3.2, Z + 0.4, 1.3); stake(s, X + d * 3.2, Z - 0.4, 1.3); }
      s.tube("#c8a878", [[X - 3.2, 1.25, Z + 0.4], [X, 0.95, Z + 0.45], [X + 3.2, 1.25, Z + 0.4]], 0.02, { seg: 10 });
    },
  }),
  // 28: the hag stones: tall stones with holes worn through them, standing in a row; look through one and see
  hagstones: place({
    fog: "#141e2e", ground: "#7a8490", sky: ["#020618", "#0a1636", "#1a2a48", "#3a4a5e"], halo: "#d0c8ff", near: "#181e2a", ledge: "stone",
    look: { water: "pools", trees: "dead", reeds: 0.5, hummocks: 4 }, wisps: [8, ["#d0c8ff", "#c8ffd8"]],
    land(s, pl, q) {
      for (let i = 0; i < 6; i++) {
        const x = 7 + i * 2.6 + q() * 0.4, z = -8.2 - (i % 2) * 0.9, h = 1.6 + q() * 0.9;
        s.box(STONE[i % 3], x, h / 2, z, 0.7, h, 0.36, { r: [0, (q() - 0.5) * 0.4, (q() - 0.5) * 0.12] });
        s.ring("#14121e", x, h * 0.68, z + 0.19, 0.12, 0.05, {}); s.cyl("#0a0810", [x, h * 0.68, z - 0.19], [x, h * 0.68, z + 0.19], 0.1, 0.1, { seg: 8 });
        s.add(puff, MOSS, { p: [x, h, z], s: [0.36, 0.08, 0.2] });
      }
      lightOrb(s, 12.2, 1.4, -8.4, 0.12, "#d0c8ff");
    },
  }),
  // 29: the lantern buoys: floats on chains out on the mere, a lamp on each, rocking
  buoys: place({
    fog: "#102638", ground: "#7a8a92", sky: ["#02081a", "#0a1a38", "#183048", "#36585e"], near: "#182630", ledge: "boardwalk",
    look: { water: "mere", trees: "dead", reeds: 0.5 }, wisps: [8, ["#ffe6a0", "#c8ffd8"]],
    land(s, pl, q) {
      for (let i = 0; i < 7; i++) {
        const x = 3 + i * 3.4 + q(), z = -7.6 - q() * 3, tilt = (q() - 0.5) * 0.3, col = i % 2 ? "#c8415a" : "#e8dcc4";
        s.cone(col, [x, -0.05, z], [x, 0.5, z], 0.32, { seg: 8, r: [0, 0, tilt] }); s.cyl(IRON, [x, 0.5, z], [x + tilt * -0.3, 1.0, z], 0.03, 0.03, { seg: 4 });
        s.box("#ffe6a0", x + tilt * -0.35, 1.12, z, 0.16, 0.2, 0.16, { glow: true }); s.cone(IRON, [x + tilt * -0.35, 1.22, z], [x + tilt * -0.35, 1.36, z], 0.13, { seg: 4 });
        s.tube(IRON, [[x, 0, z], [x + 0.3, -0.05, z + 0.2], [x + 0.8, -0.1, z + 0.4]], 0.015, { seg: 6 });
      }
    },
  }),
  // 30: the drowned mill, where the Wisp Wheel turns: the mill's stone walls, its roof fallen in, its own wheel gone
  // from the empty axle, the race running past
  drownedmill: place({
    fog: "#102430", ground: "#788890", sky: ["#020818", "#0a1834", "#182c44", "#36505a"], halo: "#c8ffd8", near: "#16242a", ledge: "stone",
    look: { water: "creek", trees: "dead", reeds: 0.4, hummocks: 2, treeGap: 2.6 }, wisps: [12, LIGHTS, 2.8],
    land(s, pl, q) {
      const X = 13.4, Z = -10.4;
      s.box(STONE[0], X - 1.6, 1.2, Z, 0.4, 2.4, 2.4); s.box(STONE[1], X + 1.6, 0.8, Z, 0.4, 1.6, 2.4); s.box(STONE[2], X, 1.1, Z - 1.2, 3.6, 2.2, 0.4);
      for (let i = 0; i < 5; i++) s.box(BARK, X - 1.4 + i * 0.7, 2.2 - (i % 2) * 0.5, Z, 0.12, 0.12, 2.6, { r: [0.2 * (i - 2), 0, (q() - 0.5) * 0.4] });
      s.cyl(IRON, [X + 1.8, 1.2, Z], [X + 2.6, 1.2, Z], 0.1, 0.1, { seg: 8 });
      s.box("#ffd27a", X - 1.38, 1.4, Z + 0.5, 0.02, 0.5, 0.3, { glow: true });
      for (let i = 0; i < 6; i++) s.box("#c8e0ff", X + 2.2 + i * 0.4, 0.04, -7.4, 0.3, 0.01, 0.06, { glow: true });
    },
  }),

  /* ================================================================ map 3: the drowned country (31 to 45) */
  // 31: the drowned village: roofs standing out of the water in a row, a chimney, a church spire further off
  drownedvillage: place({
    fog: "#122a3a", ground: "#7a8c96", sky: ["#020a1c", "#0a1c3c", "#1a3450", "#3a5a6a"], halo: "#ffe8b0", near: "#162630", ledge: "boardwalk",
    look: { water: "mere", trees: "dead", reeds: 0.4, lilies: 20 },
    land(s, pl, q) {
      for (let i = 0; i < 5; i++) { const x = 4 + i * 4.2 + q(), z = -8 - (i % 2) * 1.4, w = 1.6 + q() * 0.6; roof(s, x, 0, z, w, 1.4, 0.7 + q() * 0.3, ["#4a3a50", "#5a4038", "#3a4a4a"][i % 3]); if (i % 2) s.box("#5a4a44", x + 0.4, 0.8, z, 0.22, 0.6, 0.22); if (q() < 0.6) s.box("#ffd27a", x - w * 0.3, 0.3, z + 0.5, 0.18, 0.14, 0.02, { glow: true }); }
      s.box(STONE[0], 20, 1.6, -11.6, 0.8, 3.2, 0.8); s.cone("#3a3450", [20, 3.2, -11.6], [20, 4.6, -11.6], 0.6, { seg: 4 }); s.box("#ffd27a", 20, 2.6, -11.19, 0.2, 0.36, 0.02, { glow: true });
    },
  }),
  // 32: the bell in the mere: a bell frame at the water's edge, the bell hung in it, its rope trailing in the water
  bellmere: place({
    fog: "#102434", ground: "#788a92", sky: ["#02081a", "#0a1a36", "#182e46", "#34525c"], halo: "#ffe6a0", near: "#162630", ledge: "stone",
    look: { water: "mere", trees: "osier", reeds: 0.6 },
    land(s, pl, q) {
      const X = 13.4, Z = -7.6;
      for (const d of [-1, 1]) s.cyl(BARK, [X + d * 0.9, 0, Z], [X + d * 0.8, 2.6, Z], 0.1, 0.09, { seg: 6 });
      s.box(BARK, X, 2.6, Z, 2.1, 0.18, 0.2); s.box(BARK, X, 2.78, Z, 2.3, 0.08, 0.3);
      s.lathe("#b08a3a", [[0.001, 1.92], [0.3, 1.94], [0.36, 1.96], [0.33, 2.02], [0.24, 2.12], [0.18, 2.3], [0.12, 2.44], [0.001, 2.47]], { p: [X, 0, Z], seg: 16 });
      s.cyl(IRON, [X, 2.5, Z], [X, 2.2, Z], 0.02, 0.02, { seg: 4 });
      s.tube("#c8a878", [[X + 0.1, 2.0, Z], [X + 0.5, 1.0, Z + 0.2], [X + 1.4, 0.05, Z - 0.6]], 0.015, { seg: 8 });
      for (let i = 1; i < 4; i++) pl.add(chip, "#7aa0c8", { p: [X + 0.5, 0.035, -9.8], s: [0.6 * i, 0.003, 0.24 * i] });
    },
  }),
  // 33: the glowworm grotto: an arch of rock over a backwater, its roof and walls full of little green lights
  glowworm: place({
    fog: "#0c1e24", ground: "#76888a", sky: ["#02060f", "#08141e", "#122a2a", "#24443a"], halo: "#b8ffc8", near: "#121e20", ledge: "stone",
    look: { water: "creek", trees: "alder", reeds: 0.5 }, wisps: [10, ["#b8ffc8", "#d8ffe0"]],
    land(s, pl, q) {
      const X = 13.4, Z = -9.4;
      for (let i = 0; i < 13; i++) { const a = (i / 12) * PI; s.add(puff, STONE[i % 3], { p: [X - Math.cos(a) * 2.6, Math.sin(a) * 2.4, Z], s: [0.9, 0.7, 1.1], r: [i, i * 2, 0] }); }
      s.box("#060a0c", X, 0.8, Z - 0.6, 3.6, 1.8, 0.2);
      for (let i = 0; i < 60; i++) { const a = q() * PI, r = 1.7 + q() * 0.4; s.add(chip, i % 4 ? "#9affb0" : "#d8ffe0", { p: [X - Math.cos(a) * r, Math.sin(a) * r * 0.95, Z + 0.3 + (q() - 0.5) * 0.4], s: [0.025, 0.025, 0.025], glow: true }); }
      for (let i = 0; i < 20; i++) s.add(chip, "#9affb0", { p: [X - 1.6 + q() * 3.2, 0.2 + q() * 1.4, Z - 0.48], s: [0.02, 0.02, 0.02], glow: true });
    },
  }),
  // 34: the peat barge: a long flat barge stacked with turves, the bargeman's pole, a lamp on its stern
  peatbarge: place({
    fog: "#1c2426", ground: "#848480", sky: ["#04080f", "#121a28", "#262c34", "#4a4c46"], halo: "#ffd8a0", near: "#222422", ledge: "peat",
    look: { water: "mere", trees: "dead", reeds: 0.6 },
    land(s, pl, q) {
      const X = 13.4, Z = -8.4;
      s.box("#4a3424", X, 0.15, Z, 6, 0.4, 1.4); s.box("#5a4030", X - 3.1, 0.3, Z, 0.4, 0.5, 1.2, { r: [0, 0, -0.4] }); s.box("#5a4030", X + 3.1, 0.3, Z, 0.4, 0.5, 1.2, { r: [0, 0, 0.4] });
      for (let i = 0; i < 4; i++) turfStack(s, q, X - 2 + i * 1.3, Z, 3 + (i % 2));
      s.cyl(POST, [X + 2.6, 0.3, Z + 0.5], [X + 1.6, 3.0, Z + 0.7], 0.035, 0.035, { seg: 5 });
      s.cyl(IRON, [X + 2.8, 0.35, Z - 0.4], [X + 2.8, 1.4, Z - 0.4], 0.02, 0.02, { seg: 4 }); s.box("#ffd8a0", X + 2.8, 1.5, Z - 0.4, 0.16, 0.2, 0.16, { glow: true });
    },
  }),
  // 35: lychgate mound: a roofed gate in a low stone wall, and behind it the mound with its old markers
  lychgate: place({
    fog: "#141e2a", ground: "#7a8490", sky: ["#020616", "#0a1630", "#1a2a42", "#3a4a58"], halo: "#e8e0ff", near: "#182028", ledge: "stone",
    look: { water: "pools", trees: "dead", reeds: 0.4, hummocks: 3 },
    land(s, pl, q) {
      const X = 13.4, Z = -7.8;
      s.add(puff, MOSS, { p: [X, -0.6, -10.6], s: [5, 1.6, 2] });
      for (let i = 0; i < 9; i++) { const x = X - 3.4 + i * 0.85, h = 0.5 + q() * 0.4; s.box(STONE[i % 3], x, 0.6 + h / 2, -10.2 - q() * 0.8, 0.26, h, 0.08, { r: [(q() - 0.5) * 0.3, 0, (q() - 0.5) * 0.3] }); }
      for (const d of [-1, 1]) s.box(STONE[1], X + d * 3.2, 0.35, Z, 4.2, 0.7, 0.4);
      for (const d of [-1, 1]) for (const e of [-1, 1]) s.cyl(BARK, [X + d * 0.8, 0, Z + e * 0.45], [X + d * 0.8, 1.5, Z + e * 0.45], 0.07, 0.07, { seg: 6 });
      roof(s, X, 1.5, Z, 2.0, 1.4, 0.6, "#3a3a50"); s.box(PLANK, X, 0.4, Z, 1.4, 0.06, 0.5);
    },
  }),
  // 36: frogspawn shallows: clumps of spawn in the shallows, a fallen log with frogs along it
  frogspawn: place({
    fog: "#16302a", ground: "#88987e", sky: ["#030c16", "#0e2230", "#203a36", "#486048"], near: "#1e3026", ledge: "hummock",
    look: { water: "mere", trees: "alder", reeds: 1, lilies: 30 },
    land(s, pl, q) {
      for (let k = 0; k < 10; k++) { const x = 2 + k * 2.4 + q(), z = -7.2 - q() * 3; for (let i = 0; i < 9; i++) s.add(chip, "#d8e8e0", { p: [x + (q() - 0.5) * 0.5, 0.06, z + (q() - 0.5) * 0.3], s: [0.06, 0.05, 0.06] }); }
      s.cyl(BARK, [9, 0.2, -8.4], [17.4, 0.24, -8.8], 0.26, 0.2, { seg: 8 });
      for (let i = 0; i < 5; i++) { const x = 10 + i * 1.5; s.add(puff, "#4fc488", { p: [x, 0.52, -8.5], s: [0.16, 0.11, 0.14] }); for (const d of [-1, 1]) s.add(chip, "#ffe08a", { p: [x + 0.08, 0.62, -8.5 + d * 0.06], s: [0.03, 0.03, 0.03] }); }
    },
  }),
  // 37: the rush weavers: frames with half-woven mats, bundles of rush drying, a stool by an empty fire
  rushweavers: place({
    fog: "#1a2a26", ground: "#8a947e", sky: ["#040c14", "#10202c", "#223434", "#4a5a46"], halo: "#ffe0a0", near: "#20302a", ledge: "hut",
    look: { water: "creek", trees: "osier", reeds: 1.3 },
    land(s, pl, q) {
      for (let k = 0; k < 3; k++) { const x = 9 + k * 3, z = -8; for (const d of [-1, 1]) s.cyl(POST, [x + d * 0.8, 0, z], [x + d * 0.8, 1.8, z], 0.04, 0.04, { seg: 5 }); s.cyl(POST, [x - 0.8, 1.75, z], [x + 0.8, 1.75, z], 0.03, 0.03, { seg: 5 }); for (let i = 0; i < 8 + k * 2; i++) s.box(i % 2 ? "#c8b070" : "#a8945a", x, 1.65 - i * 0.1, z, 1.5, 0.08, 0.04); }
      for (let i = 0; i < 6; i++) { const x = 5 + i * 0.5; s.cyl("#b8a060", [x, 0, -7], [x + 0.1, 1.3, -7], 0.12, 0.1, { seg: 6 }); s.ring("#6a5030", x + 0.05, 0.7, -7, 0.12, 0.02, { r: [PI / 2, 0, 0] }); }
      for (let i = 0; i < 6; i++) rock(s, q, 19 + Math.cos(i) * 0.4, 0.05, -7.4 + Math.sin(i) * 0.25, 0.1); s.add(chip, "#ff8a3a", { p: [19, 0.08, -7.4], s: [0.12, 0.06, 0.12], glow: true });
    },
  }),
  // 38: the salt pans: flat white pans in rows under the moon, a heap of salt, the rakers' rakes and their shed
  saltpans: place({
    fog: "#1a2232", ground: "#9a9ca4", sky: ["#04081a", "#121c38", "#26304a", "#5a6070"], halo: "#f4f4ff", near: "#22283a", ledge: "boardwalk",
    look: { water: null, trees: "dead", reeds: 0.4, hummocks: 2 },
    land(s, pl, q) {
      for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) pl.box(j ? "#e8ecf4" : "#d8dce8", 3 + k * 4.4, 0.02, -7.6 - j * 1.9, 3.8, 0.02, 1.6);
      for (let k = 0; k < 6; k++) pl.box(MUD, 1 + k * 4.4, 0.05, -8.5, 0.3, 0.08, 4);
      s.cone("#f4f4fa", [14, 0, -11], [14, 1.4, -11], 1.1, { seg: 10 });
      for (const x of [9, 9.6]) s.cyl(PLANK, [x, 0, -7.2], [x + 0.2, 1.8, -7.3], 0.025, 0.025, { seg: 4 }), s.box(POST, x + 0.21, 1.82, -7.3, 0.5, 0.06, 0.1);
      s.box(PLANK, 19, 0.7, -10.4, 2.2, 1.4, 1.6); roof(s, 19, 1.4, -10.4, 2.4, 1.8, 0.5, "#5a4a3a");
    },
  }),
  // 39: the moth fen: sheets hung on lines with a lamp before each, moths all over them like leaves
  mothfen: place({
    fog: "#1e2028", ground: "#8a8a8c", sky: ["#04061a", "#141634", "#282a40", "#5a5650"], halo: "#fff0c0", near: "#22222a", ledge: "hummock",
    look: { water: "pools", trees: "alder", reeds: 0.8, hummocks: 5 }, wisps: [8, ["#fff2b0", "#ffe0a0", "#c8ffd8"]],
    land(s, pl, q) {
      for (let k = 0; k < 3; k++) {
        const x = 7 + k * 4.6, z = -8.4 - (k % 2) * 0.8;
        for (const d of [-1, 1]) stake(s, x + d * 0.9, z, 1.9);
        s.box("#f0ece0", x, 1.2, z, 1.7, 1.2, 0.02);
        for (let i = 0; i < 16; i++) s.add(chip, ["#8a7a5a", "#a89068", "#6a5a44"][i % 3], { p: [x + (q() - 0.5) * 1.5, 0.7 + q() * 1.0, z + 0.03], s: [0.06, 0.04, 0.01] });
        s.box("#fff0c0", x, 0.9, z + 0.7, 0.18, 0.22, 0.18, { glow: true }); s.cyl(IRON, [x, 0, z + 0.7], [x, 0.78, z + 0.7], 0.02, 0.02, { seg: 4 });
      }
    },
  }),
  // 40: the lantern court, where the Lantern Queen holds her court: lanterns on poles in a half ring round the water,
  // an arch of willow hung with more
  lanterncourt: place({
    fog: "#1a1630", ground: "#86828e", sky: ["#04041a", "#141236", "#2a2448", "#5a4a5a"], halo: "#ffe0f0", near: "#201c2a", ledge: "stone",
    look: { water: "mere", trees: "osier", reeds: 0.4, hummocks: 2, treeGap: 2.6 }, wisps: [12, ["#ffd8f0", "#c8ffd8", "#fff2b0", "#d0c8ff"], 2.8],
    land(s, pl, q) {
      for (let i = 0; i < 11; i++) { const a = (i / 10) * PI, x = 13.2 + Math.cos(a) * 9.4, z = -7.6 - Math.sin(a) * 3; polelamp(s, x, z, 1.8 + (i % 3) * 0.25); }
      const X = 13.2, Z = -11;
      for (const d of [-1, 1]) s.cyl("#5a4a3a", [X + d * 1.6, 0, Z], [X + d * 1.4, 2.4, Z], 0.14, 0.1, { seg: 6 });
      s.tube("#8a6a34", [[X - 1.4, 2.4, Z], [X, 3.4, Z], [X + 1.4, 2.4, Z]], 0.09, { seg: 12 });
      for (let i = 0; i < 7; i++) { const t = i / 6, x = X - 1.3 + t * 2.6, y = 2.4 + Math.sin(t * PI) * 0.9; s.cyl(IRON, [x, y, Z], [x, y - 0.35, Z], 0.008, 0.008, { seg: 3 }); lightOrb(s, x, y - 0.45, Z, 0.08, ["#ffd8f0", "#fff2b0", "#c8ffd8"][i % 3]); }
    },
  }),
  // 41: the otter holt: a bank of roots with dark holes in it, a slide worn down to the water, fish bones
  otterholt: place({
    fog: "#142a2e", ground: "#82908a", sky: ["#020a16", "#0c1c30", "#1c3238", "#3a5a4e"], near: "#1a2a28", ledge: "peat",
    look: { water: "creek", trees: "alder", reeds: 0.8 },
    land(s, pl, q) {
      const X = 13.4, Z = -8.6;
      s.add(puff, MUD, { p: [X, 0.2, Z], s: [3.4, 1.1, 1.4] });
      for (let i = 0; i < 4; i++) s.add(puff, "#0a0806", { p: [X - 2 + i * 1.3, 0.5, Z + 1.2], s: [0.24, 0.2, 0.06] });
      for (let i = 0; i < 9; i++) s.tube(BARK, [[X - 3 + i * 0.7, 1.2, Z], [X - 2.8 + i * 0.7, 0.8, Z + 1.1], [X - 2.9 + i * 0.7, 0.1, Z + 1.3]], 0.05, { seg: 5 });
      s.box("#5a4a3a", X + 2.6, 0.5, Z + 0.6, 0.6, 0.04, 2.2, { r: [0.5, 0, 0] });
      for (let i = 0; i < 4; i++) { const x = X - 1 + i * 0.4; s.cyl("#e8e0d0", [x, 0.03, -6.8], [x + 0.3, 0.03, -6.8], 0.01, 0.01, { seg: 3 }); for (let k = 0; k < 4; k++) s.cyl("#e8e0d0", [x + 0.06 + k * 0.06, 0.03, -6.8], [x + 0.06 + k * 0.06, 0.03, -6.7], 0.006, 0.006, { seg: 3 }); }
    },
  }),
  // 42: the fen orchard: old apple trees standing in the flood, apples floating, the pickers' ladders left in them
  fenorchard: place({
    fog: "#162a26", ground: "#86947e", sky: ["#030c16", "#0e202e", "#1e3634", "#465c46"], halo: "#ffe8c0", near: "#1c2c24", ledge: "hummock",
    look: { water: "mere", trees: "alder", reeds: 0.5, lilies: 6 },
    land(s, pl, q) {
      for (let i = 0; i < 6; i++) {
        const x = 3.5 + i * 3.8 + q(), z = -8 - (i % 2) * 1.6;
        s.tube(BARK, [[x, -0.1, z], [x + 0.2, 0.9, z], [x - 0.1, 1.6, z]], 0.12, { seg: 6 });
        for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; s.add(puff, ["#2a5a34", "#346a3c", "#24502e"][k % 3], { p: [x + Math.cos(a) * 0.6, 1.9 + q() * 0.4, z + Math.sin(a) * 0.4], s: [0.55, 0.45, 0.45] }); }
        for (let k = 0; k < 8; k++) s.add(chip, k % 2 ? "#d8402a" : "#e8c040", { p: [x + (q() - 0.5) * 1.4, 1.7 + q() * 0.6, z + 0.35], s: [0.07, 0.07, 0.07] });
        if (i % 2) { for (const d of [-0.15, 0.15]) s.cyl(PLANK, [x + 0.6 + d, 0, z + 0.5], [x + 0.3 + d, 1.7, z + 0.1], 0.025, 0.025, { seg: 4 }); for (let k = 0; k < 5; k++) s.cyl(PLANK, [x + 0.42 + k * -0.05, 0.3 + k * 0.3, z + 0.4 - k * 0.07], [x + 0.72 + k * -0.05, 0.3 + k * 0.3, z + 0.4 - k * 0.07], 0.018, 0.018, { seg: 3 }); }
      }
      for (let i = 0; i < 20; i++) pl.add(chip, i % 2 ? "#d8402a" : "#e8c040", { p: [q() * 26, 0.05, -6.8 - q() * 3.5], s: [0.07, 0.06, 0.07] });
    },
  }),
  // 43: kingfisher bank: a clay bank with the birds' holes in it, a branch out over the water, the kingfisher on it
  kingfisher: place({
    fog: "#122a34", ground: "#7e8e92", sky: ["#020a1a", "#0a1c36", "#1a3446", "#3a5a5e"], halo: "#c8e8ff", near: "#18282e", ledge: "peat",
    look: { water: "creek", trees: "alder", reeds: 0.6 },
    land(s, pl, q) {
      s.box(CLAY, 13.4, 0.6, -9.6, 9, 1.4, 1.6); s.box(MOSS, 13.4, 1.34, -9.6, 9.1, 0.1, 1.7);
      for (let i = 0; i < 7; i++) s.add(puff, "#140c08", { p: [9.6 + i * 1.2, 0.5 + (i % 2) * 0.4, -8.79], s: [0.12, 0.1, 0.03] });
      s.tube(BARK, [[11, 1.3, -9.2], [12.6, 1.6, -8.4], [14.4, 1.5, -7.4]], 0.06, { seg: 8 });
      const BX = 13.6, BY = 1.66, BZ = -7.9;
      s.add(puff, "#2a8ad0", { p: [BX, BY, BZ], s: [0.16, 0.1, 0.1] }); s.add(chip, "#e8803a", { p: [BX + 0.02, BY - 0.06, BZ], s: [0.1, 0.06, 0.08] }); s.add(chip, "#3aa0e0", { p: [BX + 0.14, BY + 0.06, BZ], s: [0.08, 0.07, 0.07] }); s.cone(IRON, [BX + 0.2, BY + 0.06, BZ], [BX + 0.4, BY + 0.04, BZ], 0.025, { seg: 4 }); s.box("#1a6aa8", BX - 0.2, BY + 0.02, BZ, 0.16, 0.03, 0.06);
    },
  }),
  // 44: the floating island: a raft of moss and roots drifting on the mere, a little tree on it and a hut
  floatisle: place({
    fog: "#102838", ground: "#7a8c94", sky: ["#02081a", "#0a1a38", "#183048", "#36585e"], near: "#182630", ledge: "hummock",
    look: { water: "mere", trees: "dead", reeds: 0.4 },
    land(s, pl, q) {
      const X = 13.4, Z = -9.2;
      s.add(puff, MOSS, { p: [X, -0.1, Z], s: [3.2, 0.35, 1.4] }); for (let i = 0; i < 10; i++) s.tube(BARK, [[X - 3 + i * 0.66, 0.0, Z + 1.1], [X - 2.9 + i * 0.66, -0.2, Z + 1.4]], 0.04, { seg: 4 });
      alder(s, q, X - 1.2, Z, 2.4); s.box(PLANK, X + 1, 0.5, Z, 1.0, 0.8, 0.9); roof(s, X + 1, 0.9, Z, 1.2, 1.0, 0.5, "#a8945a"); s.box("#ffd27a", X + 1.5, 0.5, Z + 0.46, 0.2, 0.2, 0.02, { glow: true });
      for (let i = 0; i < 6; i++) tuft(s, q, X - 2.6 + i, Z + 0.9, SEDGE[i % 4]);
    },
  }),
  // 45: the starlit mere: stars on the water as thick as in the sky, a little boat drifting among them
  starlit: place({
    fog: "#0c1830", ground: "#76849a", sky: ["#010414", "#06103a", "#122450", "#2a4064"], halo: "#e8f0ff", near: "#121c2c", ledge: "stone",
    look: { water: "mere", trees: "dead", reeds: 0.3, lilies: 4 }, wisps: [8, ["#e8f0ff", "#c8ffd8", "#fff2b0"]],
    land(s, pl, q) {
      for (let i = 0; i < 90; i++) s.add(chip, i % 5 ? "#e8f0ff" : "#fff2b0", { p: [q() * 26, 0.04, -6.6 - q() * 4.8], s: [0.025, 0.004, 0.025], glow: true });
      const X = 14.6, Z = -9.2; s.box("#4a3424", X, 0.1, Z, 1.6, 0.22, 0.6, { r: [0, 0.3, 0] }); s.box("#5a4030", X + 0.8, 0.18, Z - 0.25, 0.2, 0.2, 0.5, { r: [0, 0.3, 0.4] });
      s.cyl(POST, [X - 0.3, 0.2, Z], [X + 0.9, 0.5, Z + 0.6], 0.025, 0.025, { seg: 4 }); lightOrb(s, X - 0.4, 0.5, Z + 0.1, 0.08, "#fff2b0");
    },
  }),

  /* ================================================================== map 4: the wisps' heart (46 to 50) */
  // 46: the spiral causeway: stones laid in a spiral out over the water, winding in to the heart, a light on each
  causeway: place({
    fog: "#0e2228", ground: "#748688", sky: ["#020818", "#081830", "#123040", "#24504a"], halo: "#c8ffd8", near: "#122024", ledge: "stone",
    look: { water: "mere", trees: "dead", reeds: 0.3 }, wisps: [10, LIGHTS, 2.6],
    land(s, pl, q) {
      for (let i = 0; i < 40; i++) { const a = i * 0.42, r = 4.6 - i * 0.1, x = 13.4 + Math.cos(a) * r * 1.6, z = -9.2 + Math.sin(a) * r * 0.45; s.box(STONE[i % 3], x, 0.06, z, 0.5, 0.14, 0.34, { r: [0, -a, 0] }); if (i % 4 === 0) lightOrb(s, x, 0.35, z, 0.07, LIGHTS[i % 4]); }
      lightOrb(s, 13.4, 0.8, -9.2, 0.16, "#d8ffcf");
    },
  }),
  // 47: the ring of lights: a fairy ring of pale toadstools, and over it the little lights going round
  ringlights: place({
    fog: "#102a26", ground: "#78908a", sky: ["#020a16", "#0a1e2c", "#163632", "#2e5a48"], halo: "#c8ffd8", near: "#14221e", ledge: "hummock",
    look: { water: "pools", trees: "alder", reeds: 0.5, hummocks: 4 }, wisps: [14, LIGHTS, 2.8],
    land(s, pl, q) {
      const X = 13.4, Z = -8.8;
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU, x = X + Math.cos(a) * 2.6, z = Z + Math.sin(a) * 1.2; s.cyl("#e8e0d0", [x, 0, z], [x, 0.18, z], 0.03, 0.03, { seg: 5 }); s.add(puff, "#f0e8e0", { p: [x, 0.2, z], s: [0.1, 0.05, 0.1] }); }
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; lightOrb(s, X + Math.cos(a) * 2.2, 1.2 + Math.sin(a * 2) * 0.3, Z + Math.sin(a) * 0.9, 0.08, LIGHTS[i % 4]); }
    },
  }),
  // 48: the wisp nursery: cradles of moss on low stumps, a little light asleep in each
  nursery: place({
    fog: "#122a2a", ground: "#7a9088", sky: ["#020a16", "#0c1e2c", "#1a3634", "#36604e"], halo: "#e8fff0", near: "#162424", ledge: "hut",
    look: { water: "creek", trees: "osier", reeds: 0.6, hummocks: 3 }, wisps: [12, LIGHTS, 2.4],
    land(s, pl, q) {
      for (let i = 0; i < 9; i++) {
        const x = 6 + i * 1.8 + q() * 0.5, z = -7.6 - (i % 3) * 0.9;
        s.cyl(BARK, [x, 0, z], [x, 0.35, z], 0.2, 0.22, { seg: 7 });
        s.lathe(MOSS2, [[0.001, 0.35], [0.28, 0.38], [0.34, 0.5], [0.3, 0.52], [0.2, 0.42], [0.001, 0.42]], { p: [x, 0, z], seg: 12 });
        lightOrb(s, x, 0.52, z, 0.07, LIGHTS[i % 4]);
      }
    },
  }),
  // 49: the last island: the last dry ground before the heart, one dead tree, a lantern on it, a wrecked boat
  lastisland: place({
    fog: "#0e2030", ground: "#748694", sky: ["#020618", "#081636", "#142a46", "#2a4a5c"], halo: "#d0e8ff", near: "#122028", ledge: "peat",
    look: { water: "mere", trees: "dead", reeds: 0.3 }, wisps: [12, LIGHTS, 2.8],
    land(s, pl, q) {
      const X = 13.4, Z = -9.4;
      s.add(puff, MUD, { p: [X, -0.2, Z], s: [2.4, 0.5, 1.2] }); s.add(puff, MOSS, { p: [X, 0.05, Z], s: [2.2, 0.2, 1.1] });
      deadTree(s, q, X - 0.4, Z, 3.6); s.cyl(IRON, [X + 0.6, 2.4, Z], [X + 0.6, 2.0, Z], 0.01, 0.01, { seg: 4 }); s.box("#d8ffb0", X + 0.6, 1.88, Z, 0.16, 0.22, 0.16, { glow: true });
      for (let i = 0; i < 5; i++) s.tube("#4a3424", [[X + 1.4, 0.1, Z + 0.4 - i * 0.2], [X + 2.2, 0.4 + i * 0.05, Z + 0.3 - i * 0.2], [X + 2.8, 0.2, Z + 0.2 - i * 0.2]], 0.04, { seg: 6 });
    },
  }),
  // 50: the heart of the lights, where the Great Wisp is: a still black pool, a ring of standing stones round it, and
  // over it the lights of the whole marsh going round in a slow wheel
  heartlights: place({
    fog: "#0a1e22", ground: "#708488", sky: ["#01060f", "#061424", "#0e2a32", "#1e5048"], halo: "#c8ffd8", near: "#0e1a1c", ledge: "stone",
    look: { water: "mere", trees: "dead", reeds: 0.2, hummocks: 2, treeGap: 2.8 }, wisps: [16, LIGHTS, 3.2],
    land(s, pl, q) {
      for (let i = 0; i < 13; i++) { const a = (i / 13) * PI, x = 13.2 + Math.cos(a) * 9.8, z = -8 - Math.sin(a) * 3, h = 1 + q() * 1.2; s.box(STONE[i % 3], x, h / 2, z, 0.44, h, 0.3, { r: [0, q() * 3, (q() - 0.5) * 0.2] }); lightOrb(s, x, h + 0.3, z, 0.07, LIGHTS[i % 4]); }
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; lightOrb(s, 13.2 + Math.cos(a) * 3.4, 2.6 + Math.sin(a) * 1.6, -11.4, 0.06 + (i % 3) * 0.02, LIGHTS[i % 4]); }
      lightOrb(s, 13.2, 2.6, -11.4, 0.3, "#e8fff0");
    },
  }),
};

// the path across each: wet earth, the place's own colours
const G = (o) => (x, N, q) => marshGround(x, N, q, o);
export const GROUND_M2 = {
  sunkenchapel: G({ base: "#464e52", puddles: 20 }), bogoak: G({ base: "#3e3e34", path: "rgba(70,56,40,.85)" }), mistpools: G({ base: "#4e5658", grass: "rgba(150,160,150,.5)", puddles: 22 }),
  cranberry: G({ base: "#4e4648", grass: "rgba(150,100,100,.45)" }), waxmere: G({ base: "#4a464a", path: "rgba(120,110,96,.8)", puddles: 16 }), decoys: G({ base: "#46524c" }),
  smokehouse: G({ base: "#403c36", path: "rgba(80,66,50,.85)" }), quaking: G({ base: "#48544a", grass: "rgba(140,170,90,.6)", puddles: 24 }), fowlershide: G({ base: "#4c5646", grass: "rgba(150,150,90,.6)" }),
  sluice: G({ base: "#44505a", puddles: 20 }), bittern: G({ base: "#4e5a42", grass: "rgba(160,150,90,.6)" }), logbridge: G({ base: "#46504a" }),
  hagstones: G({ base: "#444a56", path: "rgba(90,86,90,.8)" }), buoys: G({ base: "#425058", puddles: 22 }), drownedmill: G({ base: "#3e4a52", path: "rgba(84,80,74,.8)", puddles: 20 }),
  drownedvillage: G({ base: "#3e4c56", puddles: 24 }), bellmere: G({ base: "#40505a" }), glowworm: G({ base: "#3a4644", grass: "rgba(120,180,140,.5)" }),
  peatbarge: G({ base: "#3e3a32", path: "rgba(72,56,40,.85)" }), lychgate: G({ base: "#444852", path: "rgba(88,84,86,.8)" }), frogspawn: G({ base: "#48583e", grass: "rgba(130,170,90,.6)", puddles: 22 }),
  rushweavers: G({ base: "#4e5640", grass: "rgba(170,160,100,.6)" }), saltpans: G({ base: "#5a5e66", path: "rgba(150,146,140,.7)", puddles: 6 }), mothfen: G({ base: "#4a4a4a" }),
  lanterncourt: G({ base: "#46424e", path: "rgba(104,92,96,.8)", puddles: 16 }), otterholt: G({ base: "#464e44", path: "rgba(96,74,52,.8)" }), fenorchard: G({ base: "#4a5640", puddles: 20 }),
  kingfisher: G({ base: "#4a4c44", path: "rgba(120,92,64,.8)" }), floatisle: G({ base: "#42505a", puddles: 24 }), starlit: G({ base: "#3a4456", puddles: 26 }),
  causeway: G({ base: "#3e4a4c", path: "rgba(96,96,96,.75)" }), ringlights: G({ base: "#40504a", grass: "rgba(120,180,140,.55)" }), nursery: G({ base: "#425048", grass: "rgba(140,190,150,.5)" }),
  lastisland: G({ base: "#3c4650", puddles: 24 }), heartlights: G({ base: "#3a4648", path: "rgba(84,92,90,.8)", grass: "rgba(120,190,150,.55)", puddles: 20 }),
};
