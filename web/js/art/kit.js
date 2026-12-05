// What the three art directions share: sums, colours, and who is how tall.
import { CONFIG } from "../config.js";
import { THINGS_M, SEEDS_M } from "../marsh.js";
import { THINGS_D, SEEDS_D } from "../danube.js";
export const PI = Math.PI, TAU = PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const outBack = (x) => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const outCubic = (x) => 1 - (1 - clamp(x)) ** 3;
export const inCubic = (x) => clamp(x) ** 3;
export function maker(seed) { return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; }
export const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const flick = (t, s = 0) => (Math.sin(t * 6.1 + s * 9.7) + Math.sin(t * 9.7 + s * 3.1) + Math.sin(t * 2.3 + s * 17.3)) / 3;

// one colour per kind of enemy, the same in all three pictures
const FIG = CONFIG.look.figure;
export const KIND = {
  mouse: { col: "#ff8fb1", deep: "#b4486f", rgb: "255,143,177", tall: 104, wide: 92 },
  hedgehog: { col: "#ffa245", deep: "#a8541a", rgb: "255,162,69", tall: 100, wide: 108 },
  scarecrow: { col: "#a4dd55", deep: "#4f7f22", rgb: "164,221,85", tall: 226, wide: 130 },
  mummy: { col: "#8fe6dc", deep: "#2f7d7a", rgb: "143,230,220", tall: 190, wide: 104 },
  bigmummy: { col: "#8fe6dc", deep: "#2f7d7a", rgb: "143,230,220", tall: 254, wide: 118 },
  jack: { col: "#c69bff", deep: "#5b2f9a", rgb: "198,155,255", tall: 206, wide: 108 },
  cabbage: { col: "#dbe86a", deep: "#7a8a1f", rgb: "219,232,106", tall: 118, wide: 112 },
  cup: { col: "#e8c49a", deep: "#8a5a2c", rgb: "232,196,154", tall: 112, wide: 104 },
  horse: { col: "#ff6f61", deep: "#a81c2c", rgb: "255,111,97", tall: 196, wide: 200 },
  soldier: { col: "#6fb0ff", deep: "#24408a", rgb: "111,176,255", tall: 206, wide: 96 },
  crow: { col: "#8f9bff", deep: "#3a3f8a", rgb: "143,155,255", tall: 78, wide: 130 },
  bat: { col: "#e0a878", deep: "#7a4a34", rgb: "224,168,120", tall: 82, wide: 130 },
  bellringer: { col: "#ffb84d", deep: "#a8641a", rgb: "255,184,77", tall: 520, wide: 280 },
  bluerat: { col: "#7fb4ff", deep: "#2f5fb4", rgb: "127,180,255", tall: 108, wide: 92 },
  archer: { col: "#46e08a", deep: "#1f7a4a", rgb: "70,224,138", tall: 190, wide: 110 },
  knight: { col: "#46e08a", deep: "#1f7a4a", rgb: "70,224,138", tall: 226, wide: 190 },
  wildswordsman: { col: "#ff8fa8", deep: "#8a1f3c", rgb: "255,143,168", tall: 190, wide: 110 },
  wildarcher: { col: "#ff8fa8", deep: "#8a1f3c", rgb: "255,143,168", tall: 190, wide: 110 },
  wildknight: { col: "#ff8fa8", deep: "#8a1f3c", rgb: "255,143,168", tall: 226, wide: 190 },
  swordsman: { col: "#46e08a", deep: "#1f7a4a", rgb: "70,224,138", tall: 190, wide: 110 },
  snowman: { col: "#bfe0ff", deep: "#3f6aa8", rgb: "191,224,255", tall: 206, wide: 112 },
  frog: { col: "#5fd69a", deep: "#1f6a4a", rgb: "95,214,154", tall: 140, wide: 116 },
  skeleton: { col: "#f2e6c8", deep: "#8a744a", rgb: "242,230,200", tall: 200, wide: 104 },
  hedge: { col: "#58b56a", deep: "#1f5a34", rgb: "88,181,106", tall: 196, wide: 116 },
  operaghost: { col: "#cbb8ff", deep: "#4f3f94", rgb: "203,184,255", tall: 214, wide: 104 },
  baron: { col: "#ff8fc0", deep: "#a83a78", rgb: "255,143,192", tall: 520, wide: 300 },
  king: { col: "#ffcf5a", deep: "#8a5a1a", rgb: "255,207,90", tall: 520, wide: 280 },
  mage: { col: "#46e08a", deep: "#1f7a4a", rgb: "70,224,138", tall: 200, wide: 110 },
  cannon: { col: "#46e08a", deep: "#1f7a4a", rgb: "70,224,138", tall: 150, wide: 160 },
  wildmage: { col: "#ff8fa8", deep: "#8a1f3c", rgb: "255,143,168", tall: 200, wide: 110 },
  wildcannon: { col: "#ff8fa8", deep: "#8a1f3c", rgb: "255,143,168", tall: 150, wide: 160 },
  // the seven new bosses (bosses/, art/toys-bosses.js)
  governess: { col: "#8fb8ff", deep: "#2f4a8a", rgb: "143,184,255", tall: 470, wide: 240 },
  snowmummy: { col: "#bfe8ff", deep: "#3f7aa8", rgb: "191,232,255", tall: 470, wide: 300 },
  ferryman: { col: "#ffd27a", deep: "#6a5a3a", rgb: "255,210,122", tall: 470, wide: 260 },
  waiter: { col: "#e8dcc8", deep: "#5a4a6a", rgb: "232,220,200", tall: 440, wide: 220 },
  countess: { col: "#7fe08a", deep: "#1f6a3a", rgb: "127,224,138", tall: 500, wide: 300 },
  quartet: { col: "#f2e6c8", deep: "#8a744a", rgb: "242,230,200", tall: 420, wide: 360 },
  conductor: { col: "#d0c4ff", deep: "#3a2f7a", rgb: "208,196,255", tall: 480, wide: 240 },
  // down the Danube's two (bosses/tollknight.js, serpent.js; art/toys-bosses-danube.js)
  tollknight: { col: "#d8dcea", deep: "#4a4e6a", rgb: "216,220,234", tall: 500, wide: 320 },
  serpent: { col: "#5ac88a", deep: "#1f5a3a", rgb: "90,200,138", tall: 480, wide: 420 },
};
for (const k of Object.values(KIND)) { k.tall *= FIG; k.wide *= FIG; }
for (const k of ["bellringer", "baron", "king", "governess", "snowmummy", "ferryman", "waiter", "countess", "quartet", "conductor", "tollknight", "serpent"]) KIND[k].grand = true;
export const WIZ = { tall: 252 * FIG, scale: 1.14 * FIG, fig: FIG, staffH: 140 * FIG, staffX: 94 * FIG };

// HIS SIDE'S COLOUR: the green his soldiers wear, their outline, their cards and chips. A creature the priest converts
// is painted in it (Lionel: "they have to switch colors so that they have the same colors as the rest of your team"):
// every coloured part goes to the soldiers' green, as light or dark as it was (pale ones a little less pale, as rich as
// the soldiers' coats), so the toy keeps its shading; white, black,
// grey and steel stay, and so do gold (the wind-up key, as the soldiers' trim) and skin.
export const TEAM = { rim: KIND.swordsman.col, deep: KIND.swordsman.deep, hue: 148 };
// one colour (sRGB, 0 to 1) in his side's paint
export function teamTint(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min, l = (max + min) / 2;
  const s = c / (1 - Math.abs(2 * l - 1));
  if (c < 0.1 || s < 0.25) return [r, g, b];                                          // white, black, grey, steel
  let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  h = (h * 60 + 360) % 360;
  if (h >= 38 && h <= 62 && s >= 0.5 && l >= 0.4 && l <= 0.8) return [r, g, b];      // gold
  if (h >= 12 && h < 40 && l >= 0.78) return [r, g, b];                               // skin
  const S = clamp(s, 0.55, 0.75), L = clamp(l < 0.5 ? l : 0.5 + (l - 0.5) * 0.6, 0.16, 0.8), C = (1 - Math.abs(2 * L - 1)) * S, X = C * (1 - Math.abs(((TEAM.hue / 60) % 2) - 1)), m = L - C / 2;
  return [m, C + m, X + m];                                                           // (120 to 180 degrees: green first, then blue)
}

export function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
export function mix(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), f = (s) => Math.round(lerp((x >> s) & 255, (y >> s) & 255, t));
  return "#" + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1);
}
export function canvas(w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
export function glowSprite(rgb, size = 96) {
  const c = canvas(size, size), x = c.getContext("2d"), r = size / 2, g = x.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.2, `rgba(${rgb},.55)`); g.addColorStop(0.5, `rgba(${rgb},.16)`); g.addColorStop(1, `rgba(${rgb},0)`);
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}
export function softSprite(rgb, size = 128, stops = [[0, 0.9], [0.5, 0.3], [1, 0]]) {
  const c = canvas(size, size), x = c.getContext("2d"), r = size / 2, g = x.createRadialGradient(r, r, 0, r, r, r);
  for (const [o, a] of stops) g.addColorStop(o, `rgba(${rgb},${a})`);
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}
export function poly(c, pts, close = true) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (close) c.closePath(); }
export function oval(c, x, y, rx, ry, a = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); }
export function dot(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
export function rrect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// a list of short-lived things, kept short
export class Bits {
  constructor(max = 400) { this.a = []; this.max = max; }
  add(o) { if (this.a.length >= this.max) this.a.shift(); o.t = 0; this.a.push(o); return o; }
  step(dt, move) { for (let i = this.a.length - 1; i >= 0; i--) { const o = this.a[i]; o.t += dt; if (o.t >= o.life) this.a.splice(i, 1); else move(o, dt); } }
  clear() { this.a.length = 0; }
}

// where a fireball is: x along the street, z its lane, h above the ground
export function boltAt(b, p, A) {
  const arc = b.by === "aim" ? 0 : Math.sin(p * PI) * (20 + (b.id % 3) * 14 + Math.min(34, Math.abs(A.x1 - A.x0) * 0.035));
  return { x: lerp(A.x0, A.x1, p), z: lerp(A.z0, A.z1, p), h: lerp(A.h0, A.h1, p) + arc };
}

// what lives on the ledges: the same things in the same places in all three looks
const THINGS = {
  vineyard: ["barrel", "basket", "lantern", "crate", "cat", "pot"], gate: ["crate", "lantern", "barrel", "sack", "cat", "barrel"], street: ["pot", "lantern", "cat", "crate", "pot", "sack"], alley: ["crate", "sack", "barrel", "pot", "crate"], market: ["crate", "lantern", "basket", "cabbage", "barrel", "cat"], kaffeehaus: ["pot", "lantern", "cat", "paper", "pot", "paper"], fair: ["lantern", "balloon", "crate", "balloon", "sack", "cat"], workshop: ["crate", "gear", "barrel", "gear", "lantern", "sack"], rooftops: ["chimney", "cat", "pot", "chimney", "lantern"], clocktower: ["gear", "crate", "lantern", "gear", "cat"], snow: ["crate", "lantern", "barrel", "pot", "cat", "lantern"], river: ["lantern", "crate", "pot", "cat", "barrel"], cemetery: ["lantern", "pot", "cat", "urn", "urn"], maze: ["pot", "lantern", "urn", "pot", "cat"], opera: ["paper", "lantern", "chair", "paper", "cat"],
  library: ["paper", "lantern", "chair", "paper", "cat"], gloriette: ["urn", "pot", "lantern", "urn", "cat"], catacombs: ["lantern", "urn", "crate", "lantern", "cat"], naschmarkt: ["crate", "basket", "cabbage", "lantern", "sack"], carousel: ["balloon", "lantern", "crate", "balloon", "cat"], harbor: ["barrel", "crate", "sack", "lantern", "cat"], ridinghall: ["lantern", "chair", "pot", "urn", "cat"], palmhouse: ["pot", "lantern", "urn", "pot", "cat"],
  belvedere: ["urn", "pot", "lantern", "chair", "cat"], organloft: ["paper", "chair", "lantern", "paper", "cat"], tramdepot: ["gear", "crate", "lantern", "barrel", "cat"], theatre: ["chair", "paper", "lantern", "crate", "cat"], observatory: ["gear", "lantern", "paper", "urn", "cat"], canal: ["crate", "barrel", "lantern", "pot", "cat"], citadel: ["barrel", "crate", "lantern", "urn", "cat"],
  // map 6, the Prater and Schonbrunn (levels 76 to 90)
  lusthaus: ["urn", "lantern", "pot", "chair", "cat"], chestnuts: ["lantern", "basket", "sack", "cat", "lantern"], liliput: ["crate", "lantern", "balloon", "sack", "cat"], ghosttrain: ["lantern", "balloon", "crate", "cat", "lantern"], augarten: ["urn", "pot", "lantern", "urn", "cat"],
  hietzing: ["lantern", "crate", "sack", "paper", "cat"], zoo: ["basket", "crate", "lantern", "sack", "cat"], obelisk: ["urn", "lantern", "pot", "urn", "cat"], ruin: ["urn", "pot", "lantern", "crate", "cat"], neptune: ["urn", "lantern", "pot", "urn", "cat"],
  coaches: ["lantern", "chair", "paper", "urn", "cat"], orangery: ["pot", "pot", "lantern", "basket", "cat"], courttheatre: ["chair", "paper", "lantern", "chair", "cat"], mirrorroom: ["chair", "urn", "lantern", "paper", "cat"], composers: ["lantern", "urn", "pot", "lantern", "cat"],
  // map 3, the Ring (levels 31 to 45): light things (a pot is eight balls, a cat seven), so the places have room for their own
  votive: ["lantern", "urn", "crate", "lantern", "cat"], university: ["paper", "lantern", "chair", "paper", "cat"], cityhall: ["lantern", "crate", "barrel", "sack", "cat"], burgtheater: ["chair", "paper", "lantern", "chair", "cat"], parliament: ["urn", "lantern", "crate", "lantern", "cat"],
  heroes: ["lantern", "crate", "barrel", "lantern", "cat"], mariatheresa: ["urn", "lantern", "crate", "lantern", "cat"], dinosaurs: ["crate", "paper", "lantern", "chair", "cat"], butterflies: ["lantern", "urn", "crate", "paper", "cat"], dollhospital: ["chair", "crate", "lantern", "paper", "cat"],
  trebleclef: ["lantern", "urn", "crate", "lantern", "cat"], cabbage: ["urn", "lantern", "paper", "crate", "cat"], pavilions: ["lantern", "crate", "sack", "lantern", "cat"], stcharles: ["lantern", "urn", "crate", "lantern", "cat"], tallfountain: ["lantern", "urn", "balloon", "lantern", "cat"],
  meadowgate: ["basket", "lantern", "cat", "sack", "pot"], brook: ["lantern", "basket", "cat", "pot", "lantern"], willowford: ["lantern", "pot", "cat", "basket", "lantern"],
  fernhollow: ["lantern", "basket", "cat", "pot"], millrace: ["sack", "lantern", "barrel", "cat"], bramble: ["basket", "lantern", "cat", "pot"], owlswatch: ["lantern", "cat", "urn", "lantern"],
  woodcutter: ["crate", "lantern", "barrel", "cat"], mistystair: ["lantern", "urn", "cat", "lantern"], lastlantern: ["lantern", "lantern", "cat", "pot"], musicbox: ["balloon", "lantern", "cat", "balloon"],
  foxglove: ["basket", "lantern", "cat", "pot"], badgersett: ["sack", "lantern", "cat", "basket"], hollowoak: ["lantern", "cat", "basket", "lantern"], tarn: ["lantern", "barrel", "cat", "pot"],
  stones: ["lantern", "urn", "cat", "urn"], kiln: ["sack", "barrel", "lantern", "cat"], ropebridge: ["crate", "lantern", "sack", "cat"], frosthollow: ["lantern", "crate", "cat", "pot"], cuckoo: ["gear", "lantern", "cat", "gear"],
  // levels 91 to 105 (map 7)
  ballroom: ["chair", "urn", "lantern", "chair", "cat"], silverhall: ["urn", "chair", "lantern", "urn", "cat"], albertina: ["urn", "lantern", "crate", "pot", "cat"], operaroof: ["chimney", "lantern", "cat", "chimney", "pot"], fiddler: ["pot", "lantern", "urn", "balloon", "cat"],
  concerthouse: ["paper", "chair", "lantern", "paper", "cat"], schubert: ["pot", "barrel", "lantern", "basket", "cat"], haydn: ["paper", "chair", "lantern", "gear", "cat"], papageno: ["paper", "lantern", "balloon", "crate", "cat"], goldenhall: ["chair", "urn", "lantern", "paper", "cat"],
  steamer: ["crate", "barrel", "sack", "lantern", "cat"], greifenstein: ["barrel", "lantern", "crate", "urn", "cat"], krems: ["barrel", "basket", "lantern", "pot", "cat"], orchard: ["basket", "crate", "lantern", "sack", "cat"], bluetower: ["lantern", "urn", "pot", "basket", "cat"],
};
// Feux follets' night marsh (marsh.js): what lies on its ledges
Object.assign(THINGS, THINGS_M);
// and down the Danube, levels 106 to 120 (danube.js)
Object.assign(THINGS, THINGS_D);
// the bosses of Claude's Für Elise: a giant music box (bosses/music-box.js, toys-music-box.js), and a cuckoo clock (bosses/cuckoo.js, toys-cuckoo.js)
KIND.musicbox = { col: "#ffc2e0", deep: "#9a3a6c", rgb: "255,194,224", tall: 470 * FIG, wide: 330 * FIG, grand: true };
KIND.cuckoo = { col: "#ffd8a0", deep: "#6a3a1c", rgb: "255,216,160", tall: 560 * FIG, wide: 300 * FIG, grand: true };
// and of Feux follets: the little will-o'-the-wisp (toys-marsh-figures.js), and the great wisps who are its bosses
KIND.wisp = { col: "#b8ffd0", deep: "#2a8a6a", rgb: "184,255,208", tall: 150 * FIG, wide: 96 * FIG };
KIND.lantern = { col: "#d8ffb0", deep: "#4a6a2a", rgb: "216,255,176", tall: 500 * FIG, wide: 260 * FIG, grand: true };
KIND.candle = { col: "#fff2b0", deep: "#8a6a2a", rgb: "255,242,176", tall: 480 * FIG, wide: 260 * FIG, grand: true };
KIND.wheel = { col: "#c8ffd8", deep: "#3a6a4a", rgb: "200,255,216", tall: 440 * FIG, wide: 420 * FIG, grand: true };
KIND.queen = { col: "#ffd8f0", deep: "#6a3a6a", rgb: "255,216,240", tall: 520 * FIG, wide: 280 * FIG, grand: true };
KIND.greatwisp = { col: "#b8ffd0", deep: "#2a8a6a", rgb: "184,255,208", tall: 520 * FIG, wide: 320 * FIG, grand: true };
export const resolvePlace = (place) => {
  if (place && CONFIG.ledges?.places?.[place] && CONFIG.lamps?.[place]) return place;
  if (place && place !== "street") console.error(`Unknown place "${place}", falling back to "street"`);
  return "street";
};
export function propsOf(place) {
  place = resolvePlace(place);
  const q = maker({
    lusthaus: 353, chestnuts: 359, liliput: 367, ghosttrain: 373, augarten: 379, hietzing: 383, zoo: 389, obelisk: 397, ruin: 401, neptune: 409, coaches: 419, orangery: 421, courttheatre: 431, mirrorroom: 433, composers: 439,
    votive: 443, university: 449, cityhall: 457, burgtheater: 461, parliament: 463, heroes: 467, mariatheresa: 479, dinosaurs: 487, butterflies: 491, dollhospital: 499, trebleclef: 503, cabbage: 509, pavilions: 521, stcharles: 523, tallfountain: 541,
    vineyard: 41, gate: 97, street: 13, alley: 29, market: 53, kaffeehaus: 67, fair: 71, workshop: 89, rooftops: 101, clocktower: 113, snow: 131, river: 137, cemetery: 149, maze: 157, opera: 163,
    library: 179, gloriette: 181, catacombs: 191, naschmarkt: 193, carousel: 197, harbor: 199, ridinghall: 211, palmhouse: 223, belvedere: 227, organloft: 229, tramdepot: 233, theatre: 239, observatory: 241, canal: 251, citadel: 257,
    ballroom: 263, silverhall: 269, albertina: 271, operaroof: 277, fiddler: 281, concerthouse: 283, schubert: 293, haydn: 307, papageno: 311, goldenhall: 313, steamer: 317, greifenstein: 331, krems: 337, orchard: 347, bluetower: 349,
    ...SEEDS_M, ...SEEDS_D,
  }[place] || 13), out = [], T = THINGS[place] || THINGS.street;
  let k = 0;
  for (const l of CONFIG.ledges.places[place] || []) {
    if (place === "alley") out.push({ x: l.x0 + (l.x1 - l.x0) * (0.3 + q() * 0.4), h: l.h, y: CONFIG.ledges.heights[l.h], type: "cat", seed: Math.floor(q() * 999), flip: q() < 0.5 ? -1 : 1 });      // a cat on every ledge
    const n = Math.max(2, Math.round((l.x1 - l.x0) / 128)), gap = (l.x1 - l.x0 - 90) / n;
    for (let i = 0; i < n; i++) { k += 1 + (q() < 0.4 ? 1 : 0); out.push({ x: l.x0 + 45 + (i + 0.25 + q() * 0.5) * gap, h: l.h, y: CONFIG.ledges.heights[l.h], type: T[k % T.length], seed: Math.floor(q() * 999), flip: q() < 0.5 ? -1 : 1 }); }
  }
  return out;
}
// the street's lamps stand where no ledge is
export const LAMPX = CONFIG.lamps;
export function lampsBetween(place, a, b) {
  place = resolvePlace(place);
  const P = CONFIG.ledges.period, out = [];
  for (let k = Math.floor(a / P) - 1; k * P <= b; k++) for (const x of LAMPX[place] || []) { const X = x + k * P; if (X >= a && X <= b) out.push({ x: X, i: Math.round(X / 10) }); }
  return out;
}
