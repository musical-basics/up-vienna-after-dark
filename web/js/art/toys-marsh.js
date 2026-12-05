// LAMPLIT TOYS, the night marsh of Feux follets, map 1: the marsh edge (levels 1 to 15). Out of the forest's last trees
// by the bog gate, along the reed beds and the boardwalk over the black water, past the creek, the peat cuttings, the
// heron's pool and the lantern ferry, through the toads' hollow to the rush hut, into the hollow where the first great
// wisp waits; then on by the eel weir, the osier island, the mill on stilts, the hummocks, to the fireflies' fair.
// Each place is the marsh kit (toys-marsh-kit.js) laid its own way, and a landmark of its own. toys-world.js lays them.
import { T } from "./toys-kit.js";
import { PI, TAU, mix } from "./kit.js";
import { fir, oak } from "./toys-woods-kit.js";
import { marsh, ledgeOf, wisps, marshGround, polelamp, reeds, cattails, hummock, deadTree, alder, osier, mere, pool, peatBank, turfStack, stake, boardwalk, lightOrb, lilies, chip, puff, rock, tuft, MUD, PEAT, PEAT2, MOSS, MOSS2, SEDGE, REED, CAT, BARK, SILVER, PLANK, POST, LIGHT } from "./toys-marsh-kit.js";

const GOLD = "#f2bd3f", IRON = "#2a2230", CLOTH = ["#c8415a", "#e8dcc4", "#3a7fae", "#d98a2e"];
const lamp = (s, x, z) => polelamp(s, x, z);
// a sky over the marsh: night above, a green breath of light at the horizon
const sky = (top, mid, low, glow) => [[0, top], [0.45, mid], [0.8, low], [1, glow]];

export const PLACES_M = {
  /* ------------------------------------------------------------- 1: the bog gate */
  // where the forest gives out: a gate in a broken fence, a board on it with a little light painted and a warning
  boggate: {
    fog: "#142a34", ground: "#8a9a84", sky: sky("#030a1a", "#0c1c3a", "#1c3446", "#3a5a52"), halo: "#d8ffb0", ledge: ["#5a5e6a", "#6a6e7c", MOSS], near: "#1c3428", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "pools", trees: "dead", reeds: 0.8 });
      // the forest's last firs behind, the way out of it
      for (let x = -0.3; x < 9; x += 0.8 + q() * 0.6) fir(s, q, x, -10.5 - q() * 2, 3.2 + q() * 1.8, ["#1d4a34", "#22553a", "#183f2d"][Math.floor(q() * 3)]);
      // the gate: two posts and a top bar, its leaf hanging open on one hinge, the fence to either side broken
      const GX = 13.4, GZ = -6.6;
      for (const d of [-1, 1]) { s.cyl(POST, [GX + d * 1.3, 0, GZ], [GX + d * 1.3, 2.3, GZ], 0.14, 0.12, { seg: 7 }); s.add(chip, LIGHT, { p: [GX + d * 1.3, 2.42, GZ], s: [0.1, 0.12, 0.1], glow: true }); }
      s.box(PLANK, GX, 2.1, GZ, 2.9, 0.14, 0.16);
      for (const y of [0.4, 0.9, 1.4]) s.box(PLANK, GX + 0.55, y, GZ + 0.5, 0.08, 0.1, 1.1, { r: [0, -0.55, 0] });
      s.box(PLANK, GX + 0.6, 0.9, GZ + 0.48, 0.08, 1.2, 0.08, { r: [0.5, -0.55, 0] });
      // the board on the gate: a wisp painted on it, and a line under it
      s.box("#e8dcb8", GX, 1.72, GZ + 0.1, 1.0, 0.44, 0.04); s.box(POST, GX, 1.72, GZ + 0.08, 1.1, 0.52, 0.03);
      s.add(chip, "#7ac8a0", { p: [GX - 0.18, 1.74, GZ + 0.14], s: [0.1, 0.14, 0.02] }); s.box("#3a2a1a", GX + 0.18, 1.7, GZ + 0.13, 0.4, 0.04, 0.01); s.box("#3a2a1a", GX + 0.14, 1.62, GZ + 0.13, 0.32, 0.03, 0.01);
      for (let x = 0.6; x < L; x += 1.3) { if (Math.abs(x - GX) < 1.8 || q() < 0.25) continue; const t = (q() - 0.5) * 0.4; s.cyl(POST, [x, 0, -6.4], [x + t * 0.3, 1.0, -6.4], 0.05, 0.045, { seg: 5 }); if (q() < 0.6) s.box(PLANK, x + 0.65, 0.55 + (q() - 0.5) * 0.3, -6.4, 1.25, 0.07, 0.05, { r: [0, 0, (q() - 0.5) * 0.4] }); }
      // a milestone with a lantern on it, pointing onto the marsh
      s.box("#6a6e7c", 20.4, 0.5, -6.0, 0.4, 1.0, 0.3); s.cone("#6a6e7c", [20.4, 1.0, -6.0], [20.4, 1.22, -6.0], 0.28, { seg: 4 }); s.box("#e8dcb8", 20.4, 0.62, -5.84, 0.26, 0.14, 0.01); lightOrb(s, 20.4, 1.45, -6.0, 0.1);
      for (const x of [5.8, 22.6]) rock(s, q, x, 0.08, -6.0, 0.22);
    },
    ledge_: ledgeOf("stone"),
    live(group) { return wisps(group, 6, -6.5, -12, 0.5, 2.0); },
  },

  /* --------------------------------------------------------- 2: the reed bed path */
  // a narrow way through reeds taller than a man: sheaves of cut reed standing in stooks, a flat punt in a channel
  reedbed: {
    fog: "#18302a", ground: "#90a080", sky: sky("#040c1a", "#0e2236", "#223a3e", "#4a6050"), halo: "#e8ffc0", ledge: [MOSS, MOSS2, "#6a9a4a"], near: "#22382a", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "creek", trees: "alder", reeds: 1.6, hummocks: 4 });
      // the tall beds behind: a wall of reeds
      for (let x = 0; x < L; x += 0.35) reeds(s, q, x, -8.8 - q() * 1.8, 5, 2.0, 0.25);
      // stooks of cut reed, leaning together, tied round the middle
      for (const [x, z] of [[4.2, -6.6], [5.0, -6.9], [11.6, -6.7], [19.8, -6.5], [20.6, -6.8]]) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.cone(REED[i % 4], [x + Math.cos(a) * 0.3, 0, z + Math.sin(a) * 0.2], [x, 1.6, z], 0.06, { seg: 3 }); } s.ring("#6a4a2a", x, 0.8, z, 0.17, 0.03, { r: [PI / 2, 0, 0] }); }
      // the punt in its channel, a pole across it
      const PX = 15.2, PZ = -7.0;
      s.box("#5a4030", PX, 0.12, PZ, 2.6, 0.18, 0.7); s.box("#6a4a34", PX, 0.24, PZ - 0.32, 2.6, 0.12, 0.06); s.box("#6a4a34", PX, 0.24, PZ + 0.32, 2.6, 0.12, 0.06);
      s.box("#6a4a34", PX + 1.35, 0.24, PZ, 0.14, 0.12, 0.7, { r: [0, 0, 0.4] }); s.cyl(POST, [PX - 1.6, 0.6, PZ], [PX + 1.4, 0.3, PZ + 0.1], 0.025, 0.025, { seg: 4 });
      for (let i = 0; i < 4; i++) s.box(REED[i], PX - 0.6 + i * 0.3, 0.32, PZ, 0.24, 0.12, 0.5, { r: [0, 0.2 * i, 0] });
      lightOrb(s, PX + 0.3, 1.3, PZ - 0.3, 0.09);
    },
    ledge_: ledgeOf("hummock"),
    live(group) { return wisps(group, 7, -6.2, -10, 0.6, 2.2); },
  },

  /* --------------------------------------------------------------- 3: the boardwalk */
  // planks on stakes over the black water, a rail, and half way a little roofed shelter with a bench in it
  boardwalk: {
    fog: "#122638", ground: "#7e8e90", sky: sky("#020818", "#0a1a3a", "#1a2e4a", "#3a5060"), halo: "#d0f0ff", ledge: [PLANK, "#8a6a48", "#9a7a54"], near: "#1a2a30", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "mere", trees: "dead", reeds: 0.7, hummocks: 3 });
      // the far boardwalk over the mere, winding, its rail
      for (let x = 0; x < L; x += 2.2) { const z = -8.4 + Math.sin(x * 0.4) * 0.6, z2 = -8.4 + Math.sin((x + 2.2) * 0.4) * 0.6; boardwalk(s, q, x, x + 2.2, (z + z2) / 2, 0.7, 0.2); s.cyl(POST, [x, 0.2, (z + z2) / 2 - 0.36], [x, 0.7, (z + z2) / 2 - 0.36], 0.025, 0.025, { seg: 4 }); s.box(PLANK, x + 1.1, 0.68, (z + z2) / 2 - 0.36, 2.2, 0.04, 0.04); }
      // the shelter on it: four posts, a pitched roof of shingles, a bench, a lantern hung under the roof
      const SX = 12.0, SZ = -8.1;
      for (const dx of [-0.8, 0.8]) for (const dz of [-0.35, 0.35]) s.cyl(POST, [SX + dx, 0.2, SZ + dz], [SX + dx, 1.7, SZ + dz], 0.05, 0.05, { seg: 6 });
      for (const d of [-1, 1]) s.box("#5a3a2a", SX, 1.95, SZ + d * 0.32, 2.1, 0.06, 0.8, { r: [d * 0.55, 0, 0] });
      s.box("#4a2e20", SX, 2.2, SZ, 2.2, 0.08, 0.08);
      s.box(PLANK, SX, 0.55, SZ - 0.25, 1.4, 0.06, 0.3); s.box(PLANK, SX, 0.8, SZ - 0.38, 1.4, 0.3, 0.04);
      s.cyl(IRON, [SX, 1.9, SZ], [SX, 1.6, SZ], 0.01, 0.01, { seg: 4 }); s.box("#d8ffb0", SX, 1.5, SZ, 0.14, 0.18, 0.14, { glow: true });
      // post lamps all along the near edge of the water
      for (let x = 3; x < L; x += 6.5) { stake(s, x, -6.2, 1.3); lightOrb(s, x, 1.45, -6.2, 0.08, "#fff2b0"); }
    },
    ledge_: ledgeOf("boardwalk"),
    live(group) { return wisps(group, 8, -6.5, -11, 0.4, 2.0); },
  },

  /* ------------------------------------------------------------ 4: cattail creek */
  // a creek all along, cattails thick on its banks, stepping stones, and a little humped footbridge
  cattail: {
    fog: "#16302e", ground: "#88987c", sky: sky("#030c18", "#0c2032", "#1c3a3c", "#466452"), halo: "#e0ffb8", ledge: [MOSS, MOSS2, "#5a8a44"], near: "#1e3428", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "creek", trees: "alder", reeds: 1.0 });
      for (let x = 0.2; x < L; x += 0.6 + q() * 0.4) cattails(s, q, x, -8.4 - q() * 0.4, 6);
      for (let x = 0.4; x < L; x += 0.9 + q() * 0.5) cattails(s, q, x, -6.0 - q() * 0.2, 4);
      // stepping stones across
      for (let i = 0; i < 6; i++) s.add(chip, ["#7a7e8c", "#6a6e7c"][i % 2], { p: [6.0 + i * 0.12, 0.08, -6.1 - i * 0.38], s: [0.22, 0.1, 0.18] });
      // the footbridge: a hump of planks between two rails
      const BX = 17.4, BZ = -7.05;
      for (let i = 0; i <= 10; i++) { const u = i / 10, y = 0.15 + Math.sin(u * PI) * 0.45; s.box(PLANK, BX, y, BZ - 1.15 + u * 2.3, 1.0, 0.06, 0.22, { r: [Math.cos(u * PI) * -0.55, 0, 0] }); }
      for (const d of [-0.5, 0.5]) s.tube(POST, [[BX + d, 0.6, BZ - 1.15], [BX + d, 1.1, BZ], [BX + d, 0.6, BZ + 1.15]], 0.03, { seg: 8 });
      for (const d of [-0.5, 0.5]) for (const z of [-1.15, 0, 1.15]) s.cyl(POST, [BX + d, 0.1, BZ + z], [BX + d, z ? 0.62 : 1.1, BZ + z], 0.03, 0.03, { seg: 4 });
      lightOrb(s, BX, 1.55, BZ, 0.1);
    },
    ledge_: ledgeOf("hummock"),
    live(group) { return wisps(group, 7, -6.2, -9.5, 0.3, 1.8); },
  },

  /* ---------------------------------------------------------- 5: the peat cuttings */
  // black trenches cut square in the bog, the turves stacked to dry, spades left standing, a barrow
  peat: {
    fog: "#1c2424", ground: "#8a8478", sky: sky("#040814", "#121a2e", "#262a3a", "#4a4a4a"), halo: "#ffe0a8", ledge: [PEAT, PEAT2, MOSS], near: "#2a2420", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "pools", trees: "dead", reeds: 0.6, hummocks: 4, far: "#1a1e18" });
      // the cut banks, one behind the other, water in the trench between
      for (const [x0, x1, z] of [[0.5, 9.5, -7.4], [12.0, 25.5, -7.6], [3.0, 16.0, -9.8], [18.0, 26.0, -10.2]]) { peatBank(s, q, x0, x1, z, 0.55 + q() * 0.2); pl.box("#1a2632", (x0 + x1) / 2, 0.01, z + 0.85, x1 - x0, 0.02, 0.6); }
      // the turves drying in stacks
      for (const [x, z] of [[2.4, -6.4], [3.2, -6.6], [10.6, -6.5], [21.0, -6.4], [22.0, -6.7]]) turfStack(s, q, x, z, 3 + Math.floor(q() * 3));
      // spades standing in the bank, a barrow tipped up
      for (const [x, z] of [[7.0, -6.9], [14.2, -7.1], [23.6, -7.1]]) { s.cyl("#8a6a44", [x, 0.2, z], [x + 0.05, 1.3, z], 0.025, 0.025, { seg: 5 }); s.box("#8a8a94", x, 0.16, z, 0.18, 0.28, 0.03); s.box("#8a6a44", x + 0.05, 1.32, z, 0.16, 0.04, 0.04); }
      const BX = 17.2, BZ = -6.5;
      s.box("#6a4a30", BX, 0.45, BZ, 0.9, 0.3, 0.6, { r: [0, 0, -0.3] }); s.add(new T.TorusGeometry(0.2, 0.04, 5, 12), POST, { p: [BX + 0.5, 0.22, BZ] });
      for (const d of [-0.25, 0.25]) s.cyl("#6a4a30", [BX - 0.3, 0.5, BZ + d], [BX - 1.0, 0.75, BZ + d], 0.025, 0.025, { seg: 4 });
      turfStack(s, q, BX, BZ, 1);
      lightOrb(s, 12.6, 1.2, -7.6, 0.1);
    },
    ledge_: ledgeOf("peat"),
    live(group) { return wisps(group, 6, -6.8, -10.5, 0.4, 1.6, ["#fff2b0", "#c8ffd8", "#ffd8a8"]); },
  },

  /* --------------------------------------------------------------- 6: heron pool */
  // a still pool, and on a stump in it a great heron, grey and blue, on one leg, its bill like a dagger
  heron: {
    fog: "#122a3a", ground: "#80909a", sky: sky("#020a1c", "#0a1c3e", "#1a3452", "#3c5a6a"), halo: "#d8f4ff", ledge: ["#5a5e6a", "#6a6e7c", MOSS2], near: "#18282e", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "mere", trees: "dead", reeds: 0.8, lilies: 22 });
      // the heron: on a stump out in the water, one leg tucked, the neck folded, looking down its bill
      const HX = 13.6, HZ = -8.2, G = "#9aa4b8", B = "#5a6a8a";
      s.cyl(BARK, [HX, -0.1, HZ], [HX, 0.6, HZ], 0.3, 0.26, { seg: 8 }); s.cyl("#6a5a44", [HX, 0.6, HZ], [HX, 0.62, HZ], 0.26, 0.24, { seg: 8 });
      s.cyl("#c8a050", [HX, 0.62, HZ], [HX + 0.02, 1.45, HZ], 0.025, 0.02, { seg: 5 });
      s.cyl("#c8a050", [HX + 0.02, 1.4, HZ], [HX - 0.12, 1.2, HZ + 0.05], 0.02, 0.02, { seg: 5 });
      s.add(puff, G, { p: [HX - 0.05, 1.75, HZ], s: [0.42, 0.3, 0.24], r: [0, 0, 0.25] });
      s.add(puff, B, { p: [HX - 0.25, 1.78, HZ], s: [0.3, 0.2, 0.25], r: [0, 0, 0.4] });
      for (const d of [-1, 1]) s.add(chip, "#7a8aa8", { p: [HX - 0.1, 1.82, HZ + d * 0.18], s: [0.32, 0.12, 0.06], r: [0, 0, 0.3] });
      s.tube("#d8dcea", [[HX + 0.25, 1.85, HZ], [HX + 0.38, 2.15, HZ], [HX + 0.28, 2.45, HZ], [HX + 0.4, 2.62, HZ]], 0.07, { seg: 10 });
      s.add(chip, "#e8ecf4", { p: [HX + 0.44, 2.7, HZ], s: [0.13, 0.11, 0.1] });
      s.cone("#e8b040", [HX + 0.5, 2.68, HZ], [HX + 0.95, 2.56, HZ], 0.04, { seg: 4 });
      s.box("#1a1a2a", HX + 0.36, 2.78, HZ, 0.2, 0.03, 0.12); s.cone("#1a1a2a", [HX + 0.3, 2.78, HZ], [HX + 0.0, 2.84, HZ], 0.02, { seg: 3 });
      s.add(chip, "#fff2b0", { p: [HX + 0.5, 2.74, HZ + 0.06], s: [0.025, 0.025, 0.02], glow: true });
      // its fish ripples, a rush of reeds round the stump
      for (let i = 0; i < 4; i++) pl.add(new T.TorusGeometry(0.4 + i * 0.25, 0.012, 3, 24), "#4a7090", { p: [HX + 0.9, 0.04, HZ + 0.3], r: [PI / 2, 0, 0], s: [1, 0.5, 1] });
      reeds(s, q, HX - 0.6, HZ + 0.3, 7, 0.9); reeds(s, q, HX + 0.5, HZ - 0.4, 6, 0.8);
    },
    ledge_: ledgeOf("stone"),
    live(group) { return wisps(group, 6, -6.5, -11, 0.4, 2.2); },
  },

  /* ---------------------------------------------------------- 7: the lantern ferry */
  // a ferry flat on a rope across the water, a tall pole with a lantern on it at each end, a bell on the landing
  ferry: {
    fog: "#102638", ground: "#7a8a92", sky: sky("#02081a", "#0a1a38", "#18304e", "#3a5068"), halo: "#ffe8b0", ledge: [PLANK, "#8a6a48", "#9a7a54"], near: "#182630", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "mere", trees: "alder", reeds: 0.7, hummocks: 3 });
      // the rope, out over the water from post to post
      s.tube("#c8b090", [[0, 1.4, -9.0], [L / 2, 1.0, -9.2], [L, 1.4, -9.0]], 0.02, { seg: 20 });
      // the ferry: a flat of planks with a rail, a tall pole and its lantern, a capstan
      const FX = 11.0, FZ = -8.8;
      s.box("#5a3e2a", FX, 0.14, FZ, 3.4, 0.2, 1.4); for (let x = FX - 1.6; x < FX + 1.7; x += 0.2) s.box(PLANK, x, 0.25, FZ, 0.18, 0.03, 1.36);
      for (const d of [-0.66, 0.66]) { s.box(PLANK, FX, 0.6, FZ + d, 3.4, 0.05, 0.05); for (let x = FX - 1.6; x <= FX + 1.6; x += 0.8) s.cyl(POST, [x, 0.25, FZ + d], [x, 0.6, FZ + d], 0.025, 0.025, { seg: 4 }); }
      s.cyl(POST, [FX + 1.2, 0.25, FZ], [FX + 1.2, 2.8, FZ], 0.05, 0.04, { seg: 6 }); s.cyl(POST, [FX + 1.2, 2.7, FZ], [FX + 0.8, 2.75, FZ], 0.025, 0.025, { seg: 4 });
      s.cone(IRON, [FX + 0.8, 2.48, FZ], [FX + 0.8, 2.62, FZ], 0.16, { seg: 4 }); s.box("#ffe8a0", FX + 0.8, 2.3, FZ, 0.2, 0.3, 0.2, { glow: true }); s.box(IRON, FX + 0.8, 2.12, FZ, 0.22, 0.03, 0.22);
      s.cyl("#6a4a30", [FX - 1.0, 0.25, FZ], [FX - 1.0, 0.8, FZ], 0.16, 0.16, { seg: 8 }); for (let i = 0; i < 4; i++) s.box(POST, FX - 1.0, 0.75, FZ, 0.8, 0.04, 0.04, { r: [0, (i / 4) * PI, 0] });
      // the landing at the near shore, its bell on a frame
      const LX = 19.6;
      boardwalk(s, q, LX - 1, LX + 1.6, -6.9, 1.1, 0.24);
      for (const d of [-0.4, 0.4]) s.cyl(POST, [LX + d, 0.24, -6.6], [LX + d, 1.6, -6.6], 0.04, 0.04, { seg: 5 });
      s.box(POST, LX, 1.6, -6.6, 1.0, 0.07, 0.07); s.lathe("#c8a050", [[0.001, 1.52], [0.12, 1.48], [0.16, 1.24], [0.2, 1.2], [0.001, 1.2]], { p: [LX, 0, -6.6], seg: 10 });
      s.cyl(POST, [L - 0.4, 0, -9.0], [L - 0.4, 1.6, -9.0], 0.06, 0.06, { seg: 6 }); s.cyl(POST, [0.4, 0, -9.0], [0.4, 1.6, -9.0], 0.06, 0.06, { seg: 6 });
    },
    ledge_: ledgeOf("boardwalk"),
    live(group) { return wisps(group, 7, -7, -11, 0.5, 2.3); },
  },

  /* ---------------------------------------------------------------- 8: toad hollow */
  // a damp hollow: toadstools as big as stools, and in the middle a great stone toad, mossy, its eyes lit
  toadhollow: {
    fog: "#1a2a22", ground: "#84907a", sky: sky("#040c14", "#10202c", "#203430", "#40584a"), halo: "#e8ffb0", ledge: [MOSS, MOSS2, "#6a9a4a"], near: "#1e3024", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "pools", trees: "alder", reeds: 0.8, hummocks: 8 });
      // the stone toad: a broad squat body, a wide mouth, two eyes with a light in each
      const TX = 13.2, TZ = -8.0, ST = "#6a7262";
      s.add(puff, ST, { p: [TX, 0.55, TZ], s: [1.15, 0.7, 0.9] });
      s.add(puff, ST, { p: [TX + 0.75, 1.0, TZ], s: [0.62, 0.5, 0.72] });
      for (const d of [-1, 1]) { s.add(chip, ST, { p: [TX + 0.95, 1.38, TZ + d * 0.34], s: [0.24, 0.22, 0.22] }); s.add(chip, "#e8ff9a", { p: [TX + 1.08, 1.42, TZ + d * 0.34], s: [0.12, 0.12, 0.1], glow: true }); s.add(chip, "#1a1a10", { p: [TX + 1.17, 1.42, TZ + d * 0.34], s: [0.03, 0.08, 0.05] }); }
      s.box("#3a3e34", TX + 1.32, 0.88, TZ, 0.04, 0.05, 0.9);
      for (const d of [-1, 1]) { s.add(puff, ST, { p: [TX + 0.6, 0.22, TZ + d * 0.8], s: [0.4, 0.22, 0.3] }); s.add(puff, ST, { p: [TX - 0.7, 0.28, TZ + d * 0.7], s: [0.5, 0.3, 0.32] }); }
      for (let i = 0; i < 18; i++) s.add(puff, i % 2 ? MOSS : MOSS2, { p: [TX - 0.8 + q() * 1.6, 0.6 + q() * 0.6, TZ + (q() - 0.5) * 1.4], s: [0.18, 0.08, 0.16] });
      // toadstools round it, red and pale, a lit one or two
      for (const [x, z, h, c] of [[10.0, -7.0, 0.5, "#c84a5a"], [10.6, -7.4, 0.35, "#e8d8c0"], [16.2, -7.2, 0.6, "#c84a5a"], [16.8, -6.9, 0.3, "#d88a3a"], [5.0, -7.6, 0.45, "#e8d8c0"], [22.0, -7.4, 0.55, "#c84a5a"]]) {
        s.cyl("#f0e6d0", [x, 0, z], [x, h, z], h * 0.16, h * 0.12, { seg: 6 });
        s.lathe(c, [[0.001, h], [h * 0.62, h * 0.96], [h * 0.5, h * 1.22], [0.001, h * 1.34]], { p: [x, 0, z], seg: 10 });
        s.lathe("#ffe7a8", [[0.001, h * 0.96], [h * 0.5, h * 0.95], [0.001, h * 0.99]], { p: [x, 0, z], seg: 10, glow: true });
      }
    },
    ledge_: ledgeOf("hummock"),
    live(group) { return wisps(group, 7, -6.4, -10, 0.3, 1.7); },
  },

  /* ---------------------------------------------------------------- 9: the rush hut */
  // a hut on stilts thatched with rushes, a ladder up to its door, eels hung to dry on a rack, a lamp in the window
  rushhut: {
    fog: "#162a30", ground: "#88948a", sky: sky("#030a18", "#0e1e34", "#1e3240", "#425454"), halo: "#ffe0a0", ledge: ["#a8945a", "#988650", "#c8b070"], near: "#1e2e2a", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "creek", trees: "osier", reeds: 1.0 });
      // the hut: a box on six stilts, a steep roof of rushes, a door and a lit window, the ladder
      const HX = 12.4, HZ = -8.6, Y = 1.0;
      for (const dx of [-1.0, 0, 1.0]) for (const dz of [-0.6, 0.6]) stake(s, HX + dx, HZ + dz, Y);
      s.box("#6a4a34", HX, Y + 0.05, HZ, 2.4, 0.1, 1.5);
      s.box("#7a5a3e", HX, Y + 0.65, HZ, 2.1, 1.1, 1.2);
      for (const d of [-1, 1]) s.box(d < 0 ? "#a8945a" : "#988650", HX, Y + 1.5, HZ + d * 0.42, 2.5, 0.12, 1.05, { r: [d * 0.72, 0, 0] });
      for (let x = HX - 1.2; x < HX + 1.25; x += 0.07) s.cone("#c8b070", [x, Y + 1.12, HZ + 0.86], [x + (q() - 0.5) * 0.03, Y + 0.98, HZ + 0.92], 0.025, { seg: 3 });
      s.box("#3a2618", HX - 0.45, Y + 0.55, HZ + 0.61, 0.46, 0.8, 0.03); s.box("#ffd890", HX + 0.5, Y + 0.75, HZ + 0.61, 0.36, 0.3, 0.03, { glow: true }); s.box("#5a3a24", HX + 0.5, Y + 0.75, HZ + 0.63, 0.04, 0.3, 0.02);
      for (const d of [-0.18, 0.18]) s.cyl(PLANK, [HX - 0.45 + d, 0, HZ + 1.3], [HX - 0.45 + d, Y + 0.1, HZ + 0.65], 0.025, 0.025, { seg: 4 });
      for (let k = 1; k < 5; k++) s.cyl(PLANK, [HX - 0.63, k * 0.22, HZ + 1.3 - k * 0.13], [HX - 0.27, k * 0.22, HZ + 1.3 - k * 0.13], 0.02, 0.02, { seg: 4 });
      // the eel rack beside it: a pole on two forks, eels hanging
      const RX = 17.8, RZ = -7.0;
      for (const d of [-0.9, 0.9]) s.cyl(POST, [RX + d, 0, RZ], [RX + d, 1.4, RZ], 0.04, 0.04, { seg: 5 });
      s.cyl(POST, [RX - 1, 1.4, RZ], [RX + 1, 1.4, RZ], 0.03, 0.03, { seg: 5 });
      for (let i = 0; i < 7; i++) s.tube("#3a3a30", [[RX - 0.75 + i * 0.25, 1.38, RZ], [RX - 0.72 + i * 0.25, 1.0, RZ + 0.04], [RX - 0.76 + i * 0.25, 0.7, RZ]], 0.03, { seg: 6 });
      // a smoke of the hut's stove from a pipe
      s.cyl(IRON, [HX + 0.8, Y + 1.6, HZ - 0.3], [HX + 0.8, Y + 2.2, HZ - 0.3], 0.06, 0.06, { seg: 6 });
    },
    ledge_: ledgeOf("hut"),
    live(group) { return wisps(group, 6, -6.4, -10, 0.4, 2.2, ["#ffe0a0", "#c8ffd8", "#a8f0ff"]); },
  },

  /* -------------------------------------------------------------- 10: the wisp hollow */
  // a sunken hollow ringed with dead oaks, stones in a ring half sunk, and lights everywhere, still: where the great one waits
  wisphollow: {
    fog: "#0e2230", ground: "#7a8a8a", sky: sky("#02061a", "#0a1636", "#16304a", "#2e6a5a"), halo: "#c8ffd8", ledge: ["#5a5e6a", "#6a6e7c", MOSS], near: "#162428", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "pools", trees: "dead", reeds: 0.5, hummocks: 3, treeGap: 2.4, far: "#101e1c" });
      // the ring of old stones, leaning, sunk to their middles
      for (let i = 0; i < 11; i++) { const a = (i / 11) * PI, x = 13.2 + Math.cos(a) * 9, z = -8.5 - Math.sin(a) * 2.6, h = 0.8 + q() * 0.9; s.box(["#6a6e7c", "#5a5e6a", "#7a7e8c"][i % 3], x, h / 2 - 0.1, z, 0.42, h, 0.3, { r: [(q() - 0.5) * 0.2, q() * 3, (q() - 0.5) * 0.3] }); s.add(puff, MOSS, { p: [x, h - 0.1, z], s: [0.24, 0.08, 0.2] }); }
      // the still lights, hanging in the air over the hollow, a lantern frame long broken
      for (let i = 0; i < 16; i++) lightOrb(s, 2 + q() * (L - 4), 0.6 + q() * 2.4, -7 - q() * 4.5, 0.06 + q() * 0.06, ["#c8ffd8", "#a8f0ff", "#fff2b0"][i % 3]);
      const FX = 13.2, FZ = -10.6;
      for (const d of [-1, 1]) s.cyl(IRON, [FX + d * 0.9, 0, FZ], [FX + d * 0.7, 3.0, FZ], 0.05, 0.04, { seg: 5 });
      s.tube(IRON, [[FX - 0.7, 3.0, FZ], [FX, 3.5, FZ], [FX + 0.7, 3.0, FZ]], 0.04, { seg: 10 });
      s.cyl(IRON, [FX, 3.4, FZ], [FX, 2.9, FZ], 0.012, 0.012, { seg: 4 }); s.box(IRON, FX, 2.7, FZ, 0.5, 0.06, 0.5); s.box(IRON, FX, 2.1, FZ, 0.5, 0.06, 0.5);
      for (const dx of [-0.24, 0.24]) for (const dz of [-0.24, 0.24]) s.cyl(IRON, [FX + dx, 2.1, FZ + dz], [FX + dx, 2.7, FZ + dz], 0.015, 0.015, { seg: 4 });
      lightOrb(s, FX, 2.4, FZ, 0.18, "#d8ffcf");
    },
    ledge_: ledgeOf("stone"),
    live(group) { return wisps(group, 12, -6.2, -11.5, 0.4, 2.8); },
  },

  /* ---------------------------------------------------------------- 11: the eel weir */
  // a weir of stakes and wattle across the water, the eel traps of wicker in its gaps, a sluice gate with a wheel
  eelweir: {
    fog: "#0f2634", ground: "#7a8a90", sky: sky("#02081a", "#0a1a36", "#183048", "#3a5464"), halo: "#d8f0ff", ledge: [PLANK, "#8a6a48", "#9a7a54"], near: "#182830", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "creek", trees: "alder", reeds: 0.9 });
      // the weir: a line of stakes along the water, woven with withies, a gap every few with a trap in it
      for (let x = 0.3; x < L; x += 0.4) { const gap = Math.floor(x / 3) % 3 === 1 && (x % 3) < 1.2; if (gap) continue; stake(s, x, -7.2, 0.9); }
      for (let x = 0; x < L; x += 1.2) for (const y of [0.3, 0.55, 0.8]) s.box("#8a6a34", x + 0.6, y, -7.2, 1.2, 0.05, 0.06, { r: [0, 0, Math.sin(x + y * 9) * 0.04] });
      for (let x = 3.6; x < L; x += 9) { s.cone("#a8843a", [x, 0.35, -7.0], [x, 0.35, -7.9], 0.32, { seg: 7, r: [0, 0, 0] }); s.ring("#8a6a2a", x, 0.35, -7.05, 0.32, 0.03); }
      // the sluice: a frame of beams, the gate up, a wheel to wind it
      const SX = 14.2, SZ = -7.2;
      for (const d of [-0.7, 0.7]) s.box("#5a3e2a", SX + d, 1.1, SZ, 0.2, 2.2, 0.24);
      s.box("#5a3e2a", SX, 2.2, SZ, 1.7, 0.2, 0.26); s.box("#6a4a30", SX, 1.4, SZ, 1.2, 0.8, 0.1);
      s.add(new T.TorusGeometry(0.35, 0.04, 5, 14), IRON, { p: [SX, 2.65, SZ + 0.15] }); for (let i = 0; i < 4; i++) s.box(IRON, SX, 2.65, SZ + 0.15, 0.7, 0.03, 0.03, { r: [0, 0, (i / 4) * PI] });
      pl.box("#c8e0ff", SX, 0.04, SZ + 0.6, 1.2, 0.01, 0.5);
      for (let i = 0; i < 6; i++) s.box("#e8f4ff", SX - 0.5 + i * 0.2, 0.06, SZ + 0.4 + q() * 0.3, 0.12, 0.02, 0.1, { glow: true });
      lightOrb(s, SX + 1.1, 1.8, SZ - 0.2, 0.09);
    },
    ledge_: ledgeOf("boardwalk"),
    live(group) { return wisps(group, 7, -6.2, -9.5, 0.4, 2.0); },
  },

  /* -------------------------------------------------------------- 12: osier island */
  // an island of pollarded willows out in the mere, withies cut and bundled, baskets half made by a little fire
  osier: {
    fog: "#142a30", ground: "#8a9884", sky: sky("#030a18", "#0c1e34", "#1e3440", "#4a5a4a"), halo: "#ffd8a0", ledge: [MOSS, MOSS2, "#6a9a4a"], near: "#1e2e26", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "mere", trees: "osier", reeds: 0.8, treeGap: 2.2 });
      // the island itself, low, a row of osiers on it
      s.add(puff, "#2e4a2e", { p: [13, -0.3, -9.2], s: [8, 0.6, 1.6] });
      for (let x = 6.4; x < 20; x += 1.6) osier(s, q, x, -9.2 + (q() - 0.5) * 0.6, 1.3 + q() * 0.6);
      // bundles of withies standing up, and lying
      for (const [x, z] of [[4.6, -6.6], [5.3, -6.8], [20.4, -6.6]]) { for (let i = 0; i < 9; i++) s.cyl(["#a8743a", "#c8904a", "#8a6a34"][i % 3], [x + (i % 3 - 1) * 0.06, 0, z + (Math.floor(i / 3) - 1) * 0.06], [x + (i % 3 - 1) * 0.12, 1.7, z + (Math.floor(i / 3) - 1) * 0.1], 0.02, 0.012, { seg: 3 }); s.ring("#5a3a24", x, 0.7, z, 0.13, 0.025, { r: [PI / 2, 0, 0] }); }
      // the basket maker's place: a fire in stones, a basket finished, one half made, a stool
      const FX = 12.0, FZ = -6.7;
      for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; rock(s, q, FX + Math.cos(a) * 0.35, 0.05, FZ + Math.sin(a) * 0.22, 0.1); }
      for (let i = 0; i < 4; i++) s.cone(["#ffb040", "#ffd060", "#ff8a30"][i % 3], [FX + (i - 1.5) * 0.08, 0.05, FZ], [FX + (i - 1.5) * 0.05, 0.4 + (i % 2) * 0.15, FZ], 0.08, { seg: 4, glow: true });
      for (const [x, k] of [[13.2, 1], [14.0, 0.5]]) { s.lathe("#b8864a", [[0.001, 0], [0.28, 0], [0.34, 0.4 * k], [0.36, 0.42 * k], [0.001, 0.02]], { p: [x, 0, FZ - 0.2], seg: 10 }); for (let i = 0; i < 4; i++) s.ring("#8a6230", x, 0.08 + i * 0.09 * k, FZ - 0.2, 0.3 + i * 0.012, 0.012, { r: [PI / 2, 0, 0] }); }
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; s.cyl("#a8743a", [14.0 + Math.cos(a) * 0.32, 0.2, FZ - 0.2 + Math.sin(a) * 0.32], [14.0 + Math.cos(a) * 0.4, 0.75, FZ - 0.2 + Math.sin(a) * 0.4], 0.012, 0.012, { seg: 3 }); }
      s.cyl("#6a4a30", [11.0, 0, FZ], [11.0, 0.35, FZ], 0.16, 0.18, { seg: 7 });
    },
    ledge_: ledgeOf("hummock"),
    live(group) { return wisps(group, 7, -6.6, -11, 0.5, 2.2); },
  },

  /* -------------------------------------------------------------- 13: the stilt mill */
  // a little wind pump on stilts: four sails that turn by themselves, a trough that carries the water off the bog
  stiltmill: {
    fog: "#122630", ground: "#82908c", sky: sky("#02081a", "#0a1c36", "#1a3046", "#3a5258"), halo: "#e0f0ff", ledge: [PLANK, "#8a6a48", "#9a7a54"], near: "#1a2a2c", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "creek", trees: "dead", reeds: 0.9 });
      // the mill: a tall body of boards on four stilts, a cap, four sails on a shaft
      const MX = 13.0, MZ = -8.8, Y = 0.9;
      for (const dx of [-0.6, 0.6]) for (const dz of [-0.5, 0.5]) s.cyl(POST, [MX + dx * 1.2, 0, MZ + dz * 1.2], [MX + dx, Y, MZ + dz], 0.06, 0.05, { seg: 6 });
      s.lathe("#7a5a3e", [[0.8, Y], [0.72, Y + 1.0], [0.58, Y + 2.2], [0.001, Y + 2.22]], { p: [MX, 0, MZ], seg: 8 });
      for (let y = Y + 0.2; y < Y + 2.2; y += 0.2) s.ring("#5a3e2a", MX, y, MZ, 0.8 - (y - Y) * 0.1, 0.015, { r: [PI / 2, 0, 0] });
      s.lathe("#5a3a2a", [[0.001, Y + 2.2], [0.7, Y + 2.2], [0.5, Y + 2.6], [0.001, Y + 2.9]], { p: [MX, 0, MZ], seg: 8 });
      s.box("#ffd890", MX, Y + 1.0, MZ + 0.74, 0.24, 0.3, 0.03, { glow: true });
      const HX = MX, HY = Y + 2.4, HZ = MZ + 0.9;
      s.cyl(IRON, [HX, HY, MZ + 0.5], [HX, HY, HZ], 0.06, 0.06, { seg: 6 });
      for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4, c = Math.cos(a), sn = Math.sin(a); s.box("#6a4a34", HX + c * 0.9, HY + sn * 0.9, HZ, 0.07, 1.8, 0.05, { r: [0, 0, a - PI / 2] }); s.box("#e8dcc0", HX + c * 1.0, HY + sn * 1.0, HZ + 0.03, 0.34, 1.2, 0.02, { r: [0, 0, a - PI / 2] }); }
      // the trough on trestles, from the mill's foot out over the bank to the creek
      for (let x = MX + 0.8; x < MX + 6; x += 1.2) { const y = 0.9 - (x - MX) * 0.08; s.box(PLANK, x + 0.6, y, MZ + 1.6, 1.2, 0.12, 0.3, { r: [0, 0, 0.08] }); for (const d of [-0.12, 0.12]) s.cyl(POST, [x + 0.6, 0, MZ + 1.6 + d], [x + 0.6, y - 0.05, MZ + 1.6 + d], 0.03, 0.03, { seg: 4 }); }
      pl.box("#5a8ab0", MX + 3.4, 0.6, MZ + 1.6, 4.6, 0.02, 0.2, { r: [0, 0, 0.08] });
    },
    ledge_: ledgeOf("hut"),
    live(group) { return wisps(group, 7, -6.3, -10, 0.5, 2.6); },
  },

  /* ------------------------------------------------------------- 14: moss hummocks */
  // the bog grown into humps of moss as big as sleeping sheep, white tufts of cotton grass, logs laid from one to the next
  hummocks: {
    fog: "#162c26", ground: "#8a9a80", sky: sky("#030c16", "#0e2230", "#1e3a36", "#48644c"), halo: "#e8ffc8", ledge: [MOSS, MOSS2, "#6a9a4a"], near: "#1e3426", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "pools", trees: "dead", reeds: 0.6, hummocks: 14 });
      // the great hummocks behind, one after another
      for (let x = 0.6; x < L; x += 1.4 + q() * 1.2) { const z = -7.0 - q() * 3.5, r = 0.6 + q() * 0.6; hummock(s, q, x, z, r, q() < 0.5 ? MOSS : MOSS2); if (q() < 0.6) for (let k = 0; k < 4; k++) { const tx = x + (q() - 0.5) * r, tz = z + (q() - 0.5) * r * 0.5; s.cyl("#8a9a60", [tx, 0, tz], [tx, 0.4 + q() * 0.2, tz], 0.008, 0.008, { seg: 3 }); s.add(chip, "#f4f4ec", { p: [tx, 0.5 + q() * 0.2, tz], s: [0.06, 0.08, 0.06] }); } }
      // logs laid between them for a way across
      for (const [x, z, a] of [[6.2, -7.4, 0.3], [8.0, -8.0, -0.2], [17.2, -7.6, 0.25], [19.0, -8.4, -0.35]]) s.cyl("#6a5240", [x - Math.cos(a) * 0.9, 0.12, z - Math.sin(a) * 0.9], [x + Math.cos(a) * 0.9, 0.12, z + Math.sin(a) * 0.9], 0.12, 0.11, { seg: 7 });
      // one hummock taller than the rest, a lantern stuck in its top
      s.add(puff, MOSS2, { p: [13.0, 0.2, -8.2], s: [1.4, 1.1, 1.1] });
      s.cyl(POST, [13.0, 1.0, -8.2], [13.0, 1.9, -8.2], 0.04, 0.04, { seg: 5 }); s.box("#d8ffb0", 13.0, 1.75, -8.0, 0.14, 0.2, 0.14, { glow: true });
    },
    ledge_: ledgeOf("hummock"),
    live(group) { return wisps(group, 8, -6.4, -10.5, 0.3, 1.8); },
  },

  /* ---------------------------------------------------------- 15: the firefly fair */
  // the marsh folk's fair on a dry bank: a striped booth, strings of little lamps, a fiddler's stage, jars of fireflies
  fireflyfair: {
    fog: "#1a2232", ground: "#8a8c90", sky: sky("#040818", "#121a38", "#262a4a", "#4a4a64"), halo: "#ffd890", ledge: [PLANK, "#8a6a48", "#9a7a54"], near: "#20242e", city: false, bare: true, lamp,
    build(s, pl, q, { L, under }) {
      marsh(s, pl, q, L, under, { water: "pools", trees: "alder", reeds: 0.6, hummocks: 4 });
      // strings of lamps from pole to pole
      const poles = [];
      for (let x = 1.0; x < L; x += 3.3) { poles.push(x); s.cyl(POST, [x, 0, -7.8], [x, 2.6, -7.8], 0.045, 0.04, { seg: 5 }); }
      for (let i = 0; i + 1 < poles.length; i++) { const a = poles[i], b = poles[i + 1], p = (u) => [a + (b - a) * u, 2.5 - Math.sin(u * PI) * 0.6, -7.8]; s.tube("#2a2230", [p(0), p(0.25), p(0.5), p(0.75), p(1)], 0.01, { seg: 10 }); for (let k = 1; k < 7; k++) s.add(chip, ["#ffd27a", "#ff9ac8", "#9ad8ff", "#c8ff9a"][(i + k) % 4], { p: p(k / 7), s: [0.07, 0.08, 0.07], glow: true }); }
      // the booth: a striped awning on four poles, a counter, jars of fireflies on it
      const BX = 8.0, BZ = -7.0;
      for (const dx of [-0.9, 0.9]) for (const dz of [-0.4, 0.4]) s.cyl(POST, [BX + dx, 0, BZ + dz], [BX + dx, 1.7, BZ + dz], 0.035, 0.035, { seg: 5 });
      for (let i = 0; i < 8; i++) s.box(i % 2 ? CLOTH[1] : CLOTH[0], BX - 0.875 + i * 0.25, 1.78, BZ, 0.25, 0.05, 1.0, { r: [0.16, 0, 0] });
      s.box("#6a4a30", BX, 0.45, BZ + 0.3, 1.8, 0.9, 0.3);
      for (let i = 0; i < 6; i++) { const x = BX - 0.7 + i * 0.28; s.cyl("#c8e8ff", [x, 0.9, BZ + 0.3], [x, 1.12, BZ + 0.3], 0.07, 0.07, { seg: 6 }); s.add(chip, ["#f4ff9a", "#c8ffd8"][i % 2], { p: [x, 1.0, BZ + 0.3], s: [0.04, 0.04, 0.04], glow: true }); }
      // the stage: a little platform, a fiddler's chair, a music stand, a round of bunting
      const SX = 18.6, SZ = -7.6;
      s.box(PLANK, SX, 0.25, SZ, 2.4, 0.5, 1.4); s.box("#8a6a48", SX, 0.52, SZ, 2.5, 0.05, 1.5);
      s.box("#c8415a", SX + 0.3, 0.8, SZ, 0.4, 0.06, 0.4); for (const d of [-0.15, 0.15]) s.cyl("#3a2a1a", [SX + 0.3 + d, 0.55, SZ - 0.15], [SX + 0.3 + d, 0.8, SZ - 0.15], 0.02, 0.02, { seg: 4 });
      s.cyl(IRON, [SX - 0.5, 0.55, SZ], [SX - 0.5, 1.4, SZ], 0.015, 0.015, { seg: 4 }); s.box("#f4ecd8", SX - 0.5, 1.45, SZ + 0.05, 0.4, 0.28, 0.02, { r: [-0.3, 0, 0] });
      for (let i = 0; i < 9; i++) s.cone(CLOTH[i % 4], [SX - 1.2 + i * 0.3, 1.9, SZ - 0.7], [SX - 1.2 + i * 0.3, 1.65, SZ - 0.7], 0.1, { seg: 3 });
      s.tube("#2a2230", [[SX - 1.3, 1.95, SZ - 0.7], [SX, 1.8, SZ - 0.7], [SX + 1.3, 1.95, SZ - 0.7]], 0.01, { seg: 8 });
    },
    ledge_: ledgeOf("boardwalk"),
    live(group) { return wisps(group, 12, -6.2, -10, 0.3, 2.6, ["#f4ff9a", "#c8ffd8", "#fff2b0", "#ffd8a8"]); },
  },
};

// the path across each: wet earth, the place's own colours
export const GROUND_M = {
  boggate: (x, N, q) => marshGround(x, N, q),
  reedbed: (x, N, q) => marshGround(x, N, q, { base: "#525c42", grass: "rgba(150,150,90,.6)" }),
  boardwalk: (x, N, q) => marshGround(x, N, q, { base: "#465050", path: "rgba(110,84,56,.8)", puddles: 20 }),
  cattail: (x, N, q) => marshGround(x, N, q, { base: "#4a5a42" }),
  peat: (x, N, q) => marshGround(x, N, q, { base: "#3e3a30", path: "rgba(70,52,38,.85)", specks: ["rgba(40,30,22,.5)", "rgba(90,80,60,.35)", "rgba(60,50,40,.45)"], puddles: 18 }),
  heron: (x, N, q) => marshGround(x, N, q, { base: "#465258", puddles: 22 }),
  ferry: (x, N, q) => marshGround(x, N, q, { base: "#444e54", path: "rgba(104,86,62,.8)" }),
  toadhollow: (x, N, q) => marshGround(x, N, q, { base: "#4a5640", grass: "rgba(130,160,80,.6)" }),
  rushhut: (x, N, q) => marshGround(x, N, q, { base: "#4c5448" }),
  wisphollow: (x, N, q) => marshGround(x, N, q, { base: "#3e4a4a", path: "rgba(84,80,70,.8)", grass: "rgba(120,170,140,.55)", puddles: 20 }),
  eelweir: (x, N, q) => marshGround(x, N, q, { base: "#44504e", puddles: 18 }),
  osier: (x, N, q) => marshGround(x, N, q, { base: "#4e5844", grass: "rgba(160,140,90,.55)" }),
  stiltmill: (x, N, q) => marshGround(x, N, q, { base: "#46524c" }),
  hummocks: (x, N, q) => marshGround(x, N, q, { base: "#4a5c40", grass: "rgba(140,170,90,.6)", puddles: 10 }),
  fireflyfair: (x, N, q) => marshGround(x, N, q, { base: "#4c4e50", path: "rgba(112,90,64,.8)", puddles: 8 }),
};
