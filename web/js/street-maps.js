// The street maps: one map for every fifteen levels (Lionel, #2328: "keep the original street map that was for
// 15 levels but just make a new map for the next 15 and then the next 15 and so on").
//   Map 1, levels 1 to 15: Claude's own map of its fifteen places along the way through the city (stage 2c), as drawn.
//   Map 2, levels 16 to 30: Imperial Vienna, the palaces and gardens, the Danube and the fields beyond.
//   Map 3, levels 31 to 45: the storm on the Ring, the road round it past its churches, halls, squares and museums and
//   in to Karlsplatz at its heart, every level a place of its own.
//   Map 4, levels 46 to 60: beyond the walls, out of the city's gate past the Citadel, through the outer wall to the
//   village, over the hills of the Vienna Woods and down to the river, drawn whole for its fifteen levels.
//   Map 5, levels 61 to 75: midnight in the city, down from the vineyards and round to the maze at its heart, drawn
//   whole for its fifteen levels.
//   Map 6, levels 76 to 90: the small hours, the Prater and Schonbrunn, to and fro three times, every level a place of
//   its own, to the composers' graves where the Skeleton Quartet plays, drawn whole for its fifteen levels.
//   Map 7, levels 91 to 105: the last waltz, round the palaces, the concert halls and the musicians' houses to the
//   Golden Hall where the Silent Conductor waits, over the Danube and up the river to the Blue Tower, every level a
//   place of its own (Lionel: "Every level should be a new part of the map").
//   Map 8, levels 106 to 120: down the Danube, out of the Wachau past Melk and the narrows to Linz and the lakes, the
//   Toll Knight at Aggstein and the Lake Serpent at the Lake Castle, every level a place of its own.
// A place played again within one map is a small lamp on the rim of its stop, never a second stop on top of it, unless
// the map gives that level a stop of its own (map 4: the gate at 53, the fair at 58; map 5: the vineyards at 65 and
// 68, the fair at 67, the workshop at 73). On map 3 and from map 6 on no level comes back to a place: every one is its own.
// Finishing the last level of a map turns the page to the next one; tabs at the top go to any map reached.
import { PLACE, HAT } from "./icons.js";
import { isStop, stopAt, stopMarks } from "./boss-stops.js";

export const PER = 15;                                                 // levels on one map
export const pageOf = (n) => Math.max(0, Math.floor(((n | 0) - 1) / PER));
export const rangeOf = (p) => [p * PER + 1, (p + 1) * PER];
// a phone, held upright or on its side: the map keeps the full height of its row and scrolls sideways (as in game.css)
export const SIDEWAYS_Q = "(orientation: portrait) and (max-width: 600px), (orientation: landscape) and (max-height: 500px)";
// and there the map is cut at its edges, so it has this much room above the drawing: the crown on a boss stop near the
// top of map 1, and the hat over it, are never cut off under the tabs
export const ROOM = 22;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const f = (v) => Math.round(v * 10) / 10;
const rngOf = (seed) => { let q = seed; return () => (q = (q * 16807) % 2147483647) / 2147483647; };

/* -------------------------------------------------------------------------------------- the six maps -- */
export const MAPS = [
  {
    name: "Vienna by night", short: "Through the city",
    // where each place lies, along the way through the city (1440 x 640), as on the original map; the rooftops, the snow,
    // the river and the cemetery a step from where they were, so no name runs into a number, and the boss stops beside
    // them have room clear of the hat over a picked place
    at: { vineyard: [128, 168], gate: [288, 296], street: [150, 452], alley: [352, 520], market: [520, 392], kaffeehaus: [470, 196], fair: [690, 130], workshop: [720, 330], rooftops: [660, 526], clocktower: [888, 470], snow: [906, 240], river: [1085, 110], cemetery: [1300, 220], maze: [1148, 350], opera: [1300, 500] },
    sky: ["#27316e", "#151a48", "#0b0e2c", "#141846"], first: true,
    draw: drawFirst,
  },
  {
    name: "Imperial Vienna", short: "Palaces and gardens",
    at: { library: [150, 185], gloriette: [335, 318], catacombs: [165, 490], naschmarkt: [405, 548], carousel: [585, 392], harbor: [480, 150], ridinghall: [720, 180], palmhouse: [850, 360], belvedere: [690, 548], organloft: [950, 540], tramdepot: [1080, 380], theatre: [960, 170], observatory: [1200, 130], canal: [1310, 320], citadel: [1220, 520] },
    sky: ["#25366c", "#132047", "#0a0f2a", "#111a43"],
    draw: drawImperial,
  },
  {
    name: "Storm on the Ring", short: "The Ring",
    // one road round the Ring and in to its heart, every level a place of its own (Lionel: "every level should be a new
    // part of the map"): up from the Votive Church past the University (31, 32), along the top past City Hall, the
    // Burgtheater, the Parliament and Heroes' Square (33 to 36), down between the two museums (37, 38), back along the
    // bottom past the Butterfly House, the doll hospital, Mozart's flower bed and the Golden Cabbage (39 to 42), and in
    // over Karlsplatz, past the station pavilions and St. Charles's dome, to the tall fountain (43 to 45)
    at: { votive: [156, 398], university: [220, 214], cityhall: [428, 138], burgtheater: [650, 112], parliament: [872, 118], heroes: [1092, 160], mariatheresa: [1284, 268],
      dinosaurs: [1222, 450], butterflies: [1012, 524], dollhospital: [790, 548], trebleclef: [566, 542], cabbage: [368, 506], pavilions: [478, 330], stcharles: [720, 322], tallfountain: [962, 332] },
    sky: ["#2a2d5e", "#16173c", "#0a0a22", "#121233"],
    draw: drawStorm,
  },
  {
    name: "Beyond the walls", short: "Out to the Citadel",
    // one road over the whole map, down and up in five turns: down through the old city to its gate (46 to 48); up past
    // the observatory and the Citadel to the fair (49 to 51), between the two walls; along to the workshop and down
    // through the gate in the outer wall to the dark alley (52 to 54); up through the village to the vineyard (55 to 57);
    // over the hills to the winter fair and down the lamplit street to the river (58 to 60)
    at: { ridinghall: [140, 150], organloft: [196, 345], gate: [150, 535], observatory: [430, 522], citadel: [505, 318], fair: [470, 132],
      workshop: [748, 150], alley: [748, 535], cemetery: [1010, 525], kaffeehaus: [962, 330], vineyard: [1030, 138], street: [1232, 340], river: [1286, 532] },
    // a place he comes back to on this map has a stop of its own, as on a later map: the gate in the outer wall, the fair
    // in the snow over the hills
    back: { 53: [690, 345], 58: [1272, 150] },
    sky: ["#1f2b62", "#111843", "#070a22", "#0d1336"],
    draw: drawBeyond,
  },
  {
    name: "Midnight in the city", short: "Down from the vineyards",
    // one road over the whole map, round the city the way the clock goes and in to its heart, three stops to every fifth
    // of its width: along the top from the vineyard on the hill, down the lamplit street, past the big wheel and the
    // opera to the vineyard on the far hill (61 to 65); down over the snowy rooftops to the fair at the city's far end and
    // back along the bottom, past the frosty vines on the south hill, the toymaker's yard and the Kaffeehaus square, to
    // the cemetery (66 to 71); up to the night market and in past the workshop, over the canal bridge, to the palace
    // garden maze at the heart (72 to 75)
    at: { vineyard: [140, 148], street: [420, 118], fair: [705, 160], opera: [985, 116], rooftops: [1270, 345], workshop: [735, 540],
      kaffeehaus: [455, 525], cemetery: [150, 532], market: [180, 345], river: [712, 345], maze: [985, 330] },
    // the places he comes back to on this map have stops of their own, as on a later map: the vineyards on the far hill
    // (65) and the south hill (68), the fair at the far end (67), the workshop in the old city (73)
    back: { 65: [1290, 150], 67: [1282, 535], 68: [1010, 515], 73: [450, 330] },
    sky: ["#262f6c", "#131a4a", "#080b26", "#10163c"],
    draw: drawMidnight,
  },
  {
    name: "The small hours", short: "The Prater and Schönbrunn",
    // one road over the whole map, to and fro three times, three stops to every fifth of its width, and every level a
    // place of its own (Lionel: "every level should be a new part of the map"): along the top, the Prater, from the
    // Lusthaus up the chestnut avenue, past the little railway and the ghost train, over the canal to the Augarten (76 to
    // 80); back along the middle through Schonbrunn's park, from the emperor's station to the Neptune fountain (81 to 85);
    // along the bottom past the palace, its coaches, orangery, theatre and mirror room, to the composers' graves (86 to 90)
    at: { lusthaus: [140, 150], chestnuts: [420, 118], liliput: [705, 158], ghosttrain: [985, 112], augarten: [1288, 150],
      hietzing: [1276, 350], zoo: [1000, 328], obelisk: [716, 350], ruin: [436, 326], neptune: [158, 345],
      coaches: [150, 538], orangery: [440, 522], courttheatre: [728, 540], mirrorroom: [1008, 518], composers: [1288, 532] },
    sky: ["#1f2a62", "#101645", "#060820", "#0c1234"],
    draw: drawSmallHours,
  },
  {
    name: "The last waltz", short: "Round the city, up the river",
    // one road over the whole map, every level a place of its own: along the middle, from the Hofburg's ballroom and its
    // silver hall past the Albertina on its bastion and the opera's roof to the golden fiddler in the park (91 to 95);
    // back along the bottom, the concert house, Schubert's and Haydn's houses, the Papageno gate, to the Golden Hall
    // where the Silent Conductor waits (96 to 100); then over the Danube on the bridge at the right and up the river
    // along the top, from the steamer quay past Greifenstein's rock, the gate of Krems and the apricot orchards to the
    // Blue Tower (101 to 105)
    at: { ballroom: [1110, 335], silverhall: [862, 372], albertina: [618, 332], operaroof: [362, 372], fiddler: [140, 348],
      concerthouse: [150, 540], schubert: [470, 512], haydn: [730, 552], papageno: [1006, 512], goldenhall: [1290, 540],
      steamer: [1290, 150], greifenstein: [1004, 112], krems: [718, 160], orchard: [434, 118], bluetower: [150, 146] },
    sky: ["#2a2c6a", "#151a4c", "#070924", "#0e1338"],
    draw: drawLastWaltz,
  },
  {
    name: "Down the Danube", short: "Melk, Linz and the lakes",
    // one road down the river: along the top, the Wachau, from the minstrel's ruin past the vine terraces, the bucket
    // hill and the cable ferry to Aggstein where the Toll Knight waits (106 to 110); over the river on the bridge at the
    // right and back along it, Melk's abbey and its terrace, the white prow castle, the whirlpool narrows, Grein's tiny
    // theatre (111 to 115); then along the bottom, Linz's square and its hill with the dragon train, St. Florian's organ,
    // the pottery town and the castle on the lake, where the Lake Serpent rises (116 to 120)
    at: { minstrel: [150, 140], weissenkirchen: [420, 168], buckets: [690, 126], cableferry: [960, 168], aggstein: [1250, 132],
      melk: [1290, 352], melkterrace: [1016, 372], prow: [740, 336], narrows: [466, 372], greintheatre: [186, 340],
      linz: [150, 540], grotto: [430, 508], florian: [710, 550], gmunden: [990, 512], lakecastle: [1286, 545] },
    sky: ["#232a62", "#141a48", "#070a22", "#0d1236"],
    draw: drawDanube,
  },
];
const LAST = MAPS.length - 1;
export const mapOf = (n) => Math.min(LAST, pageOf(n));

// the stops of one map, in the order of its levels: one for each place, the place's later levels on its rim, unless the
// map gives a later level a stop of its own (back); a level not made yet has a dim stop of its own where the map keeps
// room for it
export function stopsOf(p, levels) {
  const M = MAPS[p], [a, b] = rangeOf(p), out = [], first = {};
  for (let n = a; n <= b; n++) {
    const L = levels.find((l) => l.n === n) || null, id = L ? L.setting : null, own = L && M.back && M.back[n];
    if (L && first[id] && !own) { first[id].again.push(L); continue; }
    const at = own || (id && M.at[id]) || (M.slot && M.slot[n - a]);
    if (!at) continue;
    const st = { n, L, id, x: at[0], y: at[1], again: [] };
    if (L) first[id] = st;
    out.push(st);
  }
  return out;
}

/* ------------------------------------------------------------------------------------------ helpers -- */
// the road between two stops bends a little, always the same way
const bend = (pts, k = 0.16) => { let d = `M${pts[0][0]} ${pts[0][1]}`; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i]; d += `Q${f((ax + bx) / 2 + (by - ay) * k)} ${f((ay + by) / 2 - (bx - ax) * k)} ${bx} ${by}`; } return d; };
const onBend = (a, b, t, k = 0.16) => { const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * k, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * k, u = 1 - t; return [u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]]; };
const water = (d, w, op = 0.75) => `<path d="${d}" fill="none" stroke="#2f5a9a" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${op}"/><path d="${d}" fill="none" stroke="#5a8ac8" stroke-width="3" stroke-dasharray="26 34" opacity=".5"/>`;
const tree = (x, y, r, c = "#1d4f44", hi = "#2f6e5a") => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}"/><circle cx="${f(x - r * 0.3)}" cy="${f(y - r * 0.32)}" r="${f(r * 0.42)}" fill="${hi}" opacity=".75"/>`;
const treesAlong = (pts, r, c) => pts.map(([x, y]) => tree(x, y, r, c)).join("");
const line = (x0, y0, x1, y1, n) => Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * i) / Math.max(1, n - 1), y0 + ((y1 - y0) * i) / Math.max(1, n - 1)]);
const windows = (x0, x1, y, step = 11, op = 0.72) => { let s = ""; for (let x = x0; x <= x1; x += step) { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, u = h - Math.floor(h); if (u < 0.45) continue; s += `<rect x="${f(x)}" y="${f(y)}" width="4" height="4" fill="#ffca70" opacity="${f(op * (0.5 + u * 0.5))}"/>`; } return s; };
// toy blocks seen from above, as on the first map: a lit window in some; never on water, a garden or a stop
function blocks(seed, count, keep, cols = ["#1e2560", "#232b6a", "#1a2054"], lit = 0.3, light = "#ffca70") {
  const rnd = rngOf(seed); let s = "";
  for (let i = 0; i < count; i++) {
    const x = -160 + rnd() * 1760, y = -60 + rnd() * 760, w = 22 + rnd() * 44, h = 16 + rnd() * 30, a = (rnd() - 0.5) * 24, on = rnd() < lit;
    if (!keep(x + w / 2, y + h / 2)) continue;
    s += `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" rx="3" fill="${cols[i % cols.length]}" transform="rotate(${Math.round(a)} ${Math.round(x)} ${Math.round(y)})"/>`;
    if (on) s += `<rect x="${Math.round(x + 6)}" y="${Math.round(y + 5)}" width="4" height="5" fill="${light}" opacity=".7"/>`;
  }
  return s;
}
const near = (zones) => (x, y) => !zones.some(([zx, zy, rx, ry]) => ((x - zx) / rx) ** 2 + ((y - zy) / ry) ** 2 < 1);
const stars = (seed, n, box, op = 0.8) => { const r = rngOf(seed); let s = ""; for (let i = 0; i < n; i++) { const x = box[0] + r() * box[2], y = box[1] + r() * box[3], k = 0.8 + r() * 1.6; s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(k)}" fill="#fff6e0" opacity="${f(op * (0.4 + r() * 0.6))}"/>`; } return s; };

// the landmarks, small and seen from above, with a lit window or two: toys laid out on a table at night
function palace(x, y, w, h, rot, courts, domes = []) {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4" fill="#28327a" stroke="#10143e" stroke-width="2.5"/>`;
  const g = Math.min(18, h / 4), cw = (w - g * (courts + 1)) / courts;
  for (let i = 0; i < courts; i++) s += `<rect x="${f(-w / 2 + g + i * (cw + g))}" y="${f(-h / 2 + g)}" width="${f(cw)}" height="${f(h - 2 * g)}" rx="2" fill="#1c2456"/><path d="M${f(-w / 2 + g + i * (cw + g) + 4)} ${f(-h / 2 + g / 2)}h${f(cw - 8)}" stroke="#36418e" stroke-width="2"/>`;
  s += windows(-w / 2 + 7, w / 2 - 10, -h / 2 + 4) + windows(-w / 2 + 12, w / 2 - 10, h / 2 - 8, 13, 0.5);
  for (const [dx, dy, r] of domes) s += `<circle cx="${dx}" cy="${dy}" r="${r}" fill="#3a8a78" stroke="#0e1238" stroke-width="2.5"/><circle cx="${f(dx - r * 0.3)}" cy="${f(dy - r * 0.3)}" r="${f(r * 0.38)}" fill="#86d6bf" opacity=".55"/>`;
  return s + "</g>";
}
function parterre(x, y, w, h, rot = 0) {
  const g = 9, bw = (w - 3 * g) / 2, bh = (h - 3 * g) / 2;
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="6" fill="#40488a"/>`;
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const bx = -w / 2 + g + i * (bw + g), by = -h / 2 + g + j * (bh + g); s += `<rect x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${f(bh)}" rx="4" fill="#1d5446"/><path d="M${f(bx + 6)} ${f(by + (j ? bh - 6 : 6))}Q${f(bx + bw / 2)} ${f(by + (j ? 2 : bh - 2))} ${f(bx + bw - 6)} ${f(by + (j ? bh - 6 : 6))}" fill="none" stroke="#3f8a6e" stroke-width="3"/>`; }
  return s + `<circle r="${f(Math.min(w, h) * 0.12)}" fill="#2f5a9a" stroke="#40488a" stroke-width="3"/><circle r="2.6" fill="#bfe3ff"/></g>`;
}
const hill = (x, y, rx, ry, c = "#1c4a44") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity=".85"/><ellipse cx="${x}" cy="${y + ry * 0.12}" rx="${f(rx * 0.72)}" ry="${f(ry * 0.62)}" fill="none" stroke="#2c6457" stroke-width="2" opacity=".7"/><ellipse cx="${x}" cy="${y + ry * 0.2}" rx="${f(rx * 0.42)}" ry="${f(ry * 0.34)}" fill="none" stroke="#2c6457" stroke-width="2" opacity=".6"/>`;
function cathedral(x, y, rot) {
  // St Stephen's from above: the tiled roof in its zigzags of gold and green, the west front, the tall south tower
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-74" y="-21" width="148" height="42" rx="3" fill="#33285a" stroke="#0e1238" stroke-width="3"/>`;
  for (let i = 0; i < 4; i++) { const yy = -13 + i * 8.5; let d = `M-68 ${yy}`; for (let k = 0; k < 17; k++) d += `L${-68 + (k + 1) * 8} ${f(yy + (k % 2 ? 0 : 5))}`; s += `<path d="${d}" fill="none" stroke="${i % 2 ? "#3f8f7f" : "#d9a441"}" stroke-width="2.4" opacity=".85"/>`; }
  s += `<rect x="-100" y="-15" width="28" height="30" fill="#29316c" stroke="#0e1238" stroke-width="3"/><path d="M-86-12l9 12-9 12-9-12z" fill="#4a5296"/>`;
  return s + `<circle cx="10" cy="33" r="13" fill="#29316c" stroke="#0e1238" stroke-width="3"/><path d="M10 21l5 12-5 12-5-12z" fill="#d9a441"/></g>`;
}
function stalls(x, y, n, rot) {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})">`;
  for (let i = 0; i < n; i++) { const sx = -n * 13 + i * 26; s += `<rect x="${sx}" y="-8" width="22" height="16" rx="2" fill="#c8415a" stroke="#0e1238" stroke-width="2"/><path d="M${sx + 5}-8v16M${sx + 11}-8v16M${sx + 17}-8v16" stroke="#f0e2c8" stroke-width="2.4" opacity=".85"/><circle cx="${sx + 11}" cy="12" r="2.4" fill="#ffcf5a"/>`; }
  return s + "</g>";
}
function fairground(x, y, r) {
  let s = `<circle cx="${x}" cy="${y}" r="${r}" fill="#3a2a5c" opacity=".9"/><circle cx="${x}" cy="${y}" r="${r - 10}" fill="none" stroke="#6a4a8c" stroke-width="3" stroke-dasharray="4 7"/>`;
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; s += `<circle cx="${f(x + Math.cos(a) * (r - 4))}" cy="${f(y + Math.sin(a) * (r - 4))}" r="3" fill="${["#ffcf5a", "#ff7ab0", "#8fe3ff"][i % 3]}"/>`; }
  return s;
}
// the toymaker's workshop, from above: a long roof with its lit skylight, a great cogwheel by the door,
// toy blocks left in the yard
function workshopYard(x, y) {
  let s = `<g transform="translate(${x} ${y}) rotate(-4)"><rect x="-104" y="-44" width="160" height="88" rx="4" fill="#4a2f2a" stroke="#0e1238" stroke-width="3"/><path d="M-104 0h160" stroke="#6a4434" stroke-width="3"/><rect x="-66" y="-14" width="80" height="28" rx="3" fill="#ffcf7a" opacity=".3"/>${windows(-96, 48, -40, 13, 0.6)}`;
  let d = ""; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, k = i % 2 ? 20 : 27; d += `${i ? "L" : "M"}${f(84 + Math.cos(a) * k)} ${f(-10 + Math.sin(a) * k)}`; }
  s += `<path d="${d}z" fill="#b08a3a" stroke="#0e1238" stroke-width="2.5"/><circle cx="84" cy="-10" r="7" fill="#4a2f2a" stroke="#0e1238" stroke-width="2"/>`;
  for (const [bx, by, c] of [[72, 30, "#c8415a"], [92, 26, "#3d63d8"], [84, 44, "#f2bd3f"]]) s += `<rect x="${bx - 7}" y="${by - 7}" width="14" height="14" rx="2" fill="${c}" stroke="#0e1238" stroke-width="2"/>`;
  return s + "</g>";
}
function pier(x, y, len, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-9" y="${-len}" width="18" height="${len}" fill="#6b4a2a" stroke="#0e1238" stroke-width="2.5"/>${Array.from({ length: Math.floor(len / 14) }, (_, i) => `<path d="M-9 ${-i * 14 - 7}h18" stroke="#4a3018" stroke-width="2"/>`).join("")}<circle cx="-14" cy="${-len + 6}" r="3" fill="#4a3018"/><circle cx="14" cy="${-len + 6}" r="3" fill="#4a3018"/></g>`;
}
const boat = (x, y, rot, c = "#c8415a") => `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-18 0q18-10 36 0q-18 10-36 0z" fill="${c}" stroke="#0e1238" stroke-width="2"/><circle r="3" fill="#ffd77a"/><circle r="9" fill="#ffd77a" opacity=".18"/></g>`;
function arena(x, y, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-82" y="-44" width="164" height="88" rx="6" fill="#2b3680" stroke="#0e1238" stroke-width="3"/><rect x="-66" y="-30" width="132" height="60" rx="26" fill="#7a6648"/><rect x="-56" y="-21" width="112" height="42" rx="19" fill="none" stroke="#a88a5e" stroke-width="2" stroke-dasharray="6 6"/>${windows(-76, 74, -41)}${windows(-70, 74, 36, 13, 0.5)}</g>`;
}
function glasshouse(x, y, rot) {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-90" y="-24" width="180" height="48" rx="24" fill="#9fd8e8" opacity=".28"/><rect x="-90" y="-24" width="180" height="48" rx="24" fill="none" stroke="#bfe9f4" stroke-width="2.5" opacity=".7"/>`;
  for (let i = -70; i <= 70; i += 14) s += `<path d="M${i}-22v44" stroke="#bfe9f4" stroke-width="1.2" opacity=".45"/>`;
  return s + `<circle r="22" fill="#9fd8e8" opacity=".3"/><circle r="22" fill="none" stroke="#bfe9f4" stroke-width="2.5" opacity=".75"/></g>`;
}
const palm = (x, y, r) => { let s = ""; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; s += `<path d="M${x} ${y}Q${f(x + Math.cos(a + 0.4) * r * 0.6)} ${f(y + Math.sin(a + 0.4) * r * 0.6)} ${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}" fill="none" stroke="#2f7a5c" stroke-width="4" stroke-linecap="round"/>`; } return s + `<circle cx="${x}" cy="${y}" r="3" fill="#6b4a2a"/>`; };
function pool(x, y, w, h, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4" fill="#40488a"/><rect x="${-w / 2 + 8}" y="${-h / 2 + 8}" width="${w - 16}" height="${h - 16}" rx="3" fill="#2f5a9a"/><path d="M${-w / 2 + 20} 0h${w - 40}" stroke="#8fc0f0" stroke-width="2" stroke-dasharray="14 18" opacity=".6"/></g>`;
}
function domeChurch(x, y, rot) {
  // a church with a great dome and two columns before it (the Karlskirche), from above
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-64" y="-26" width="128" height="52" rx="4" fill="#2b3680" stroke="#0e1238" stroke-width="3"/><circle r="34" fill="#3a8a78" stroke="#0e1238" stroke-width="3"/><circle cx="-9" cy="-9" r="12" fill="#86d6bf" opacity=".5"/><circle cx="-78" cy="-30" r="10" fill="#4a5296" stroke="#0e1238" stroke-width="2.5"/><circle cx="-78" cy="30" r="10" fill="#4a5296" stroke="#0e1238" stroke-width="2.5"/>${windows(-58, 58, -23)}</g>`;
}
// tram rails: two thin lines over their sleepers, along a path
const rails = (d) => `<path d="${d}" fill="none" stroke="#141a46" stroke-width="16" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#3b4282" stroke-width="12" stroke-dasharray="2 7"/><path d="${d}" fill="none" stroke="#8a92c8" stroke-width="7" opacity=".9"/><path d="${d}" fill="none" stroke="#141a46" stroke-width="3.6"/>`;
function shed(x, y, w, h, rot) {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3" fill="#3a2f56" stroke="#0e1238" stroke-width="3"/>`;
  for (let i = 1; i < 4; i++) s += `<path d="M${-w / 2 + 6} ${f(-h / 2 + (h * i) / 4)}h${w - 12}" stroke="#5a4a7a" stroke-width="2"/>`;
  return s + windows(-w / 2 + 8, w / 2 - 8, -h / 2 - 7, 14, 0.6) + "</g>";
}
function theatreHouse(x, y, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-64 6a64 52 0 0 1 128 0z" fill="#5a2340" stroke="#0e1238" stroke-width="3"/><path d="M-44 6a44 34 0 0 1 88 0" fill="none" stroke="#8a3a5a" stroke-width="3"/><rect x="-60" y="6" width="120" height="30" rx="3" fill="#2b3680" stroke="#0e1238" stroke-width="3"/>${Array.from({ length: 11 }, (_, i) => `<circle cx="${-50 + i * 10}" cy="40" r="2.6" fill="${i % 2 ? "#ffcf5a" : "#ff7ab0"}"/>`).join("")}</g>`;
}
// a narrow lane between tall houses, one lamp in it
const alleyway = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-96" y="-58" width="78" height="116" rx="3" fill="#20265e" stroke="#10143e" stroke-width="2.5"/><rect x="18" y="-58" width="78" height="116" rx="3" fill="#232a66" stroke="#10143e" stroke-width="2.5"/><path d="M0-64V64" stroke="#141846" stroke-width="30"/>${windows(-90, -26, -50, 12)}${windows(24, 88, 46, 12)}<circle cy="-40" r="16" fill="#ffcf7a" opacity=".22"/><circle cy="-40" r="3.4" fill="#ffd77a"/></g>`;
const sparkle = (x, y, r, c = "#fff6e0") => `<path d="M${x} ${f(y - r)}L${f(x + r * 0.22)} ${f(y - r * 0.22)}L${f(x + r)} ${y}L${f(x + r * 0.22)} ${f(y + r * 0.22)}L${x} ${f(y + r)}L${f(x - r * 0.22)} ${f(y + r * 0.22)}L${f(x - r)} ${y}L${f(x - r * 0.22)} ${f(y - r * 0.22)}z" fill="${c}" opacity=".85"/>`;
function observatory(x, y) {
  return `<circle cx="${x}" cy="${y}" r="30" fill="#2b3680" stroke="#0e1238" stroke-width="3"/><circle cx="${x}" cy="${y}" r="22" fill="#8a92c8"/><path d="M${x - 4} ${y - 22}h8v44h-8z" fill="#141a46"/>`;
}
function ice(d, w) {
  return `<path d="${d}" fill="none" stroke="#2f5a9a" stroke-width="${w + 8}" stroke-linecap="round" opacity=".7"/><path d="${d}" fill="none" stroke="#cfe3f5" stroke-width="${w}" stroke-linecap="round" opacity=".55"/><path d="${d}" fill="none" stroke="#f4fbff" stroke-width="2" stroke-dasharray="3 22 9 30" opacity=".75"/>`;
}
function fields(x, y, w, h, rot, seed) {
  const r = rngOf(seed); let s = `<g transform="translate(${x} ${y}) rotate(${rot})">`;
  const cols = ["#1c2236", "#232839", "#1a1f33", "#272b3e"];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const fw = w / 4, fh = h / 3, fx = -w / 2 + i * fw, fy = -h / 2 + j * fh; s += `<rect x="${f(fx + 2)}" y="${f(fy + 2)}" width="${f(fw - 4)}" height="${f(fh - 4)}" rx="3" fill="${cols[(i + j * 2) % 4]}"/>`;
    const across = r() < 0.5; for (let k = 6; k < (across ? fh : fw) - 4; k += 7) s += across ? `<path d="M${f(fx + 6)} ${f(fy + k)}h${f(fw - 12)}" stroke="#363c5a" stroke-width="1.6" opacity=".8"/>` : `<path d="M${f(fx + k)} ${f(fy + 6)}v${f(fh - 12)}" stroke="#363c5a" stroke-width="1.6" opacity=".8"/>`;
  }
  return s + "</g>";
}
const scarecrow = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 10V-10M-9-3h18" stroke="#8a6a3a" stroke-width="3" stroke-linecap="round"/><circle cy="-12" r="4" fill="#d9b46a"/><path d="M-7-14h14l-7-7z" fill="#3a2a1a"/></g>`;
function starFort(x, y, r, rot) {
  // a star fort from above: five bastions about a keep, the Scarecrow King's citadel
  let d = ""; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + (rot * Math.PI) / 180 - Math.PI / 2, k = i % 2 ? r * 0.62 : r; d += `${i ? "L" : "M"}${f(x + Math.cos(a) * k)} ${f(y + Math.sin(a) * k)}`; }
  return `<path d="${d}z" fill="#2a2a48" stroke="#0e1238" stroke-width="4" stroke-linejoin="round"/><path d="${d}z" fill="none" stroke="#4a4a72" stroke-width="2" transform="translate(${x} ${y}) scale(.82) translate(${-x} ${-y})"/>`;
}
const wallLine = (d) => `<path d="${d}" fill="none" stroke="#0e1238" stroke-width="30" stroke-linecap="round" transform="translate(4 0)"/><path d="${d}" fill="none" stroke="#4a4f86" stroke-width="20" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#6a70a8" stroke-width="7" stroke-dasharray="7 6" transform="translate(11 0)"/><path d="${d}" fill="none" stroke="#2e3368" stroke-width="4"/>`;
const cloud = (x, y, k, c = "#3a3c6e", op = 0.85) => `<g transform="translate(${x} ${y}) scale(${k})" opacity="${op}"><path d="M-60 10a24 24 0 0 1 8-36 34 34 0 0 1 62-8 28 28 0 0 1 46 16 22 22 0 0 1 4 28z" fill="${c}"/></g>`;
const bolt = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0l-12 26h10l-8 24 24-32H4l8-18z" fill="#ffe27a" opacity=".9"/>`;

/* ---------------------------------------------------------------------- the weather of a level, at its stop -- */
function weather(kind, x, y, seed, pre) {
  const r = rngOf(seed * 31 + 7); let s = "";
  if (kind === "snow") {
    for (let i = 0; i < 16; i++) { const a = r() * Math.PI * 2, d = 62 + r() * 46; s += `<circle cx="${f(x + Math.cos(a) * d * 1.25)}" cy="${f(y - 14 + Math.sin(a) * d * 0.8)}" r="${f(1.6 + r() * 2.2)}" fill="#f4fbff" opacity=".85"/>`; }
    s += sparkle(x - 76, y - 40, 7, "#f4fbff") + sparkle(x + 78, y - 22, 6, "#f4fbff");
  } else if (kind === "rain") {
    s += cloud(x - 66, y - 62, 0.55, "#4a4c80", 0.8);
    for (let i = 0; i < 13; i++) { const dx = -110 + r() * 80, dy = -48 + r() * 60; s += `<path d="M${f(x + dx)} ${f(y + dy)}l-6 14" stroke="#8fb3e8" stroke-width="2" stroke-linecap="round" opacity=".7"/>`; }
  } else if (kind === "fog") {
    for (let i = 0; i < 4; i++) s += `<ellipse cx="${f(x - 50 + i * 34 + r() * 20)}" cy="${f(y - 44 + i * 26)}" rx="${f(110 + r() * 40)}" ry="${f(22 + r() * 8)}" fill="url(#${pre}fg)"/>`;
  } else if (kind === "dark") {
    s += `<circle cx="${x}" cy="${y}" r="100" fill="#03041a" opacity=".3"/><path d="M${x + 86} ${y - 70}a16 16 0 1 0 14 22 12 12 0 1 1-14-22z" fill="#fff2c0" opacity=".85"/>`;
  } else if (kind === "fireworks") {
    for (const [dx, dy, c, k] of [[-74, -64, "#ffcf5a", 1], [70, -76, "#ff7ab0", 0.8], [4, -108, "#8fe3ff", 0.7]]) {
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; s += `<path d="M${f(x + dx + Math.cos(a) * 6 * k)} ${f(y + dy + Math.sin(a) * 6 * k)}L${f(x + dx + Math.cos(a) * 22 * k)} ${f(y + dy + Math.sin(a) * 22 * k)}" stroke="${c}" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>`; }
      s += `<circle cx="${x + dx}" cy="${y + dy}" r="${f(3 * k)}" fill="#fff6e0"/>`;
    }
  }
  return s;
}

/* ------------------------------------------------------------------------------------ the seven drawings -- */
// map 1, Claude's original: the city seen from above, blocks, a ring of streets, the river, the hills (stage 2c)
function drawFirst() {
  let s = "";
  let q = 7; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) { const x = -160 + rnd() * 1760, y = -60 + rnd() * 760, w = 22 + rnd() * 44, h = 16 + rnd() * 30; s += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="3" fill="${["#1e2560", "#232b6a", "#1a2054"][i % 3]}" transform="rotate(${((rnd() - 0.5) * 24).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; if (rnd() < 0.3) s += `<rect x="${(x + 6).toFixed(0)}" y="${(y + 5).toFixed(0)}" width="4" height="5" fill="#ffca70" opacity=".7"/>`; }
  s += `<path d="M-20 70C70 20 190 40 250 110 190 120 120 250 -20 260Z" fill="#1c4a44" opacity=".8"/><path d="M1010-20C1030 60 1180 40 1210 130 1240 220 1400 250 1470 330" fill="none" stroke="#2f5a9a" stroke-width="46" stroke-linecap="round" opacity=".75"/><path d="M1010-20C1030 60 1180 40 1210 130 1240 220 1400 250 1470 330" fill="none" stroke="#5a8ac8" stroke-width="3" stroke-dasharray="26 34" opacity=".5"/><ellipse cx="640" cy="330" rx="430" ry="246" fill="none" stroke="#3a448c" stroke-width="20" opacity=".55"/><ellipse cx="640" cy="330" rx="430" ry="246" fill="none" stroke="#151a48" stroke-width="2" stroke-dasharray="10 12" opacity=".8"/>`;
  return s;
}

// map 2, Imperial Vienna: the Hofburg, Schonbrunn's hill and parterre, St Stephen's, the Naschmarkt by the Wien,
// the Prater, the Danube and its pier, the Riding Hall, the Palm House, the Belvedere's pool, the Karlskirche,
// the tram lines, the puppet theatre, the observatory's hill, the frozen canal and the fields of the Citadel
function drawImperial() {
  const danube = "M-40 34C160 70 300 20 470 46S760 76 900 38 1120 20 1250 60 1400 40 1500 30";
  const canal = "M1236 52C1250 160 1330 220 1310 320S1360 470 1480 540";
  const wien = "M-40 616C120 600 260 640 420 616S620 596 760 620 960 640 1120 612";
  const keep = near([[150, 185, 130, 110], [335, 318, 140, 110], [325, 440, 80, 50], [165, 490, 120, 70], [405, 548, 150, 60], [585, 392, 110, 110], [480, 150, 70, 80], [720, 180, 110, 70], [850, 360, 150, 80], [690, 548, 90, 70], [700, 440, 60, 50], [950, 540, 100, 70], [1080, 380, 130, 80], [960, 170, 90, 70], [1200, 130, 110, 100], [1240, 560, 170, 90], [1220, 520, 100, 100]]);
  const dry = (x, y) => Math.abs(y - 46) > 58 && Math.abs(y - 614) > 24 && !(x > 1200 && Math.abs(y - 320) < 260 && Math.abs(x - 1300) < 50);
  let s = blocks(11, 230, (x, y) => keep(x, y) && dry(x, y));
  // the water: the Danube along the top, the canal down the right (frozen by its stop), the little Wien below
  s += `<path d="${danube}" fill="none" stroke="#2f5a9a" stroke-width="54" stroke-linecap="round" opacity=".72"/><path d="${danube}" fill="none" stroke="#5a8ac8" stroke-width="3" stroke-dasharray="26 34" opacity=".5"/>`;
  s += water(canal, 24) + ice("M1298 250C1316 290 1314 350 1318 384", 18) + water(wien, 16, 0.6);
  // the Hofburg, round the Imperial Library
  s += palace(150, 190, 236, 152, -6, 3, [[-72, -50, 14], [66, -48, 11], [0, 54, 12]]);
  // Schonbrunn: the Gloriette's hill and the parterre below it, between two avenues of trees
  s += hill(335, 306, 150, 100) + parterre(325, 444, 120, 62, -4) + treesAlong(line(250, 410, 250, 500, 4), 9) + treesAlong(line(410, 404, 416, 470, 3), 9);
  // St Stephen's over the catacombs
  s += cathedral(165, 490, -9);
  // the Naschmarkt's stalls along the Wien
  s += stalls(285, 548, 3, -4) + stalls(528, 520, 3, 6);
  // the Prater: the fairground round the carousel, the chestnut avenues
  s += fairground(585, 392, 86) + treesAlong(line(500, 292, 670, 284, 6), 10) + treesAlong(line(500, 506, 625, 506, 4), 10);
  // the Danube pier, boats
  s += pier(480, 118, 70, 0) + boat(370, 40, -8) + boat(620, 54, 6, "#3f8f7f") + boat(860, 42, -4, "#d9a441") + boat(1120, 28, 4);
  // the Riding Hall, its sand ring
  s += arena(720, 186, 3);
  // the Palm House and its palms
  s += glasshouse(850, 360, -4) + palm(752, 414, 14) + palm(944, 304, 13) + palm(958, 410, 12);
  // the Belvedere: the upper palace and the long pool below it
  s += palace(700, 424, 96, 28, 0, 1) + pool(700, 474, 30, 64, 0) + treesAlong(line(664, 446, 664, 496, 3), 7) + treesAlong(line(736, 446, 736, 496, 3), 7);
  // the Karlskirche, its organ loft
  s += domeChurch(950, 540, -4);
  // the tram lines into the depot
  s += rails("M900 300C960 330 1010 360 1080 380") + rails("M960 470C1000 430 1040 400 1080 380") + rails("M1080 380C1130 360 1180 340 1262 326") + shed(1080, 380, 150, 70, -8);
  // the marionette theatre, with its lights
  s += theatreHouse(960, 180, 0);
  // the observatory on its hill, under the stars
  s += hill(1200, 140, 118, 82, "#1b3a4a") + observatory(1200, 130) + sparkle(1124, 72, 6) + sparkle(1290, 82, 5) + sparkle(1270, 214, 4) + sparkle(1130, 200, 4);
  // past the canal and down by the river: the fields, and the Scarecrow King's star fort
  s += fields(1240, 560, 300, 150, -6, 5) + starFort(1220, 520, 82, 8) + scarecrow(1112, 612) + scarecrow(1384, 470) + scarecrow(1400, 612);
  return s;
}

// map 3's own landmarks, the Ring's, small and seen from above: the Votive Church's two lace spires, the University round
// its court of arches, City Hall with the iron knight on its tower, the Burgtheater's curved front, the Parliament's
// portico, ramps and Athena, the two riders of Heroes' Square before the Hofburg's curve, the two domed museums, a
// dinosaur's bones, the Butterfly House, a doll hospital in a lane, Mozart's treble clef in flowers, the Golden Cabbage,
// the two station pavilions, St. Charles's dome between its columns, and the tall fountain
const INK = `stroke="#0e1238" stroke-width="2.4" stroke-linejoin="round"`;
function twinSpires(x, y) {
  // nave and transept in pale stone, the apse; the two openwork spires at the front, gold at their tips; pigeons
  const spire = (sx) => `<rect x="${sx - 8}" y="-38" width="16" height="16" rx="2" fill="#a8a4c8" ${INK}/><path d="M${sx} -46l3 7 7 1-6 5 2 7-6-4-6 4 2-7-6-5 7-1z" fill="#d8d4ec" stroke="#0e1238" stroke-width="1.6"/><circle cx="${sx}" cy="-38" r="2.2" fill="#f2bd3f"/>`;
  return `<g transform="translate(${x} ${y})"><rect x="-12" y="-26" width="24" height="58" rx="2" fill="#8a88b4" ${INK}/><rect x="-28" y="2" width="56" height="15" rx="2" fill="#8a88b4" ${INK}/><circle cy="32" r="12" fill="#8a88b4" ${INK}/><path d="M0-24V40" stroke="#a8a4c8" stroke-width="3"/>${spire(-12)}${spire(12)}<circle cy="-18" r="4.4" fill="#ffd27a"/><ellipse cx="-24" cy="22" rx="3" ry="2" fill="#c8cce0"/><ellipse cx="22" cy="-20" rx="3" ry="2" fill="#c8cce0"/></g>`;
}
function arcadeCourt(x, y) {
  // the University: four wings round a square court, its arcades lit, a marble professor at every corner
  let s = `<g transform="translate(${x} ${y})"><rect x="-38" y="-30" width="76" height="60" rx="3" fill="#6a5e8a" ${INK}/><rect x="-24" y="-17" width="48" height="34" rx="2" fill="#2f6a52"/>`;
  for (let k = -20; k <= 20; k += 8) s += `<circle cx="${k}" cy="-17" r="2.4" fill="#ffd27a"/><circle cx="${k}" cy="17" r="2.4" fill="#ffd27a"/>`;
  for (let k = -9; k <= 9; k += 9) s += `<circle cx="-24" cy="${k}" r="2.4" fill="#ffd27a"/><circle cx="24" cy="${k}" r="2.4" fill="#ffd27a"/>`;
  for (const [a, b] of [[-19, -12], [19, -12], [-19, 12], [19, 12]]) s += `<circle cx="${a}" cy="${b}" r="2.6" fill="#f4f0e6"/>`;
  return s + `<circle r="5" fill="#2f5a9a" stroke="#c8c0ae" stroke-width="1.6"/>${windows(-34, 30, -28, 9, 0.7)}</g>`;
}
function townHall(x, y) {
  // City Hall: a long gothic front of five courts, a turret at each corner, the tall tower in the middle and its iron
  // knight on top, a scrap of red pennant on his lance; the park before it
  let s = `<g transform="translate(${x} ${y})">${tree(-40, 30, 9)}${tree(-20, 36, 8)}${tree(20, 36, 8)}${tree(40, 30, 9)}<rect x="-56" y="-18" width="112" height="34" rx="3" fill="#4a4c8a" ${INK}/>`;
  for (let k = -44; k <= 44; k += 22) s += `<rect x="${k - 7}" y="-11" width="14" height="20" rx="2" fill="#2a2c62"/>`;
  for (const [a, b] of [[-56, -18], [56, -18], [-56, 16], [56, 16]]) s += `<circle cx="${a}" cy="${b}" r="5" fill="#6a6ca8" stroke="#0e1238" stroke-width="2"/>`;
  s += `<rect x="-11" y="-30" width="22" height="22" rx="2" fill="#6a6ca8" ${INK}/><path d="M0-30V-62" stroke="#0e1238" stroke-width="7" stroke-linecap="round"/><path d="M0-30V-62" stroke="#8a8cc4" stroke-width="4" stroke-linecap="round"/><circle cy="-19" r="5" fill="#ffd27a"/>`;
  return s + `<circle cy="-66" r="3.2" fill="#3a3a52" stroke="#0e1238" stroke-width="1.4"/><path d="M4-70V-56" stroke="#3a3a52" stroke-width="1.6"/><path d="M4-70l8 2-8 3z" fill="#c8415a"/>${windows(-52, 48, 10, 8, 0.8)}</g>`;
}
function curvedTheatre(x, y) {
  // the Burgtheater: its curved front on the Ring, the two wings of its grand staircases, the roof's gold figures
  return `<g transform="translate(${x} ${y})"><rect x="-50" y="-22" width="22" height="34" rx="3" fill="#5a3a5a" ${INK}/><rect x="28" y="-22" width="22" height="34" rx="3" fill="#5a3a5a" ${INK}/><path d="M-30-24h60v26q-30 22-60 0z" fill="#6a4466" ${INK}/><path d="M-26 4q26 18 52 0" fill="none" stroke="#ffd27a" stroke-width="3" stroke-dasharray="4 4"/><circle cy="-10" r="9" fill="#3f8a74" stroke="#0e1238" stroke-width="2"/>${[-20, 0, 20].map((d) => `<circle cx="${d}" cy="-22" r="2.4" fill="#f2bd3f"/>`).join("")}<path d="M-46-16h14M32-16h14" stroke="#a8243a" stroke-width="5"/></g>`;
}
function athenaParliament(x, y) {
  // the Parliament: its long front, the temple portico, the two ramps curving down, and Athena's fountain before it
  return `<g transform="translate(${x} ${y})"><rect x="-56" y="-26" width="112" height="28" rx="3" fill="#7a7494" ${INK}/><rect x="-18" y="-30" width="36" height="34" rx="2" fill="#d8d2c4" ${INK}/>${[-12, -6, 0, 6, 12].map((d) => `<circle cx="${d}" cy="4" r="1.8" fill="#9a927e"/>`).join("")}<path d="M-18 6Q-40 10-54 30M18 6Q40 10 54 30" fill="none" stroke="#0e1238" stroke-width="10" stroke-linecap="round"/><path d="M-18 6Q-40 10-54 30M18 6Q40 10 54 30" fill="none" stroke="#c8c0ae" stroke-width="6" stroke-linecap="round"/><circle cx="-46" cy="20" r="4" fill="#6a5434"/><circle cx="46" cy="20" r="4" fill="#6a5434"/><ellipse cy="28" rx="16" ry="7" fill="#2f5a9a" stroke="#c8c0ae" stroke-width="2.4"/><circle cy="27" r="4" fill="#f2bd3f" stroke="#0e1238" stroke-width="1.4"/>${windows(-52, 48, -22, 9, 0.75)}</g>`;
}
function heroesSquare(x, y) {
  // the Hofburg's great curve behind a square so wide the wind gets lost, two bronze riders facing over it
  const rider = (rx, f) => `<g transform="translate(${rx} 16) scale(${f} 1)"><rect x="-9" y="-3" width="18" height="10" rx="2" fill="#a8a094" stroke="#0e1238" stroke-width="1.6"/><path d="M-6-3q-2-10 6-14l4-6 3 2-2 5 3 3-4 10z" fill="#3f7a66" stroke="#0e1238" stroke-width="1.4"/></g>`;
  return `<g transform="translate(${x} ${y})"><rect x="-62" y="-8" width="124" height="46" rx="6" fill="#3a4280" opacity=".7"/><path d="M-60-12q60-40 120 0" fill="none" stroke="#0e1238" stroke-width="14" stroke-linecap="round"/><path d="M-60-12q60-40 120 0" fill="none" stroke="#c8c0ae" stroke-width="9" stroke-linecap="round"/><path d="M-56-14q56-36 112 0" fill="none" stroke="#9a927e" stroke-width="2" stroke-dasharray="2 5"/>${rider(-34, 1)}${rider(34, -1)}<path d="M38-6V-22l9 3-9 4" fill="#c8415a"/></g>`;
}
function domedMuseum(x, y, flip = 1) {
  // a museum on Maria Theresa's square: a long block round its courts, a green dome in the middle
  return `<g transform="translate(${x} ${y})"><rect x="-26" y="-22" width="52" height="44" rx="3" fill="#6a5e8a" ${INK}/><rect x="-18" y="-14" width="14" height="28" rx="2" fill="#2a2c62"/><rect x="4" y="-14" width="14" height="28" rx="2" fill="#2a2c62"/><circle cx="${f(-1 * flip)}" r="9" fill="#3f8a74" stroke="#0e1238" stroke-width="2"/><circle cx="${f(-4 * flip)}" cy="-3" r="3.4" fill="#86d6bf" opacity=".55"/><circle cx="${f(-1 * flip)}" cy="-10" r="1.8" fill="#f2bd3f"/>${windows(-22, 20, -20, 8, 0.8)}</g>`;
}
function bones(x, y) {
  // a long-necked dinosaur's bones, seen from the side as on a museum's poster, on their plinth
  let s = `<g transform="translate(${x} ${y})"><rect x="-34" y="18" width="68" height="7" rx="2" fill="#6a5e50" ${INK}/><path d="M-40 6Q-26-6-6 2T30-22" fill="none" stroke="#0e1238" stroke-width="6" stroke-linecap="round"/><path d="M-40 6Q-26-6-6 2T30-22" fill="none" stroke="#efe6d0" stroke-width="3" stroke-linecap="round"/>`;
  for (const d of [-20, -14, -8, -2]) s += `<path d="M${d} ${d > -10 ? 1 : -1}v8" stroke="#efe6d0" stroke-width="2"/>`;
  return s + `<path d="M-18 4l-4 14M-12 4l2 14M2 4l-2 14M8 2l3 16" stroke="#efe6d0" stroke-width="2.6" stroke-linecap="round"/><path d="M30-22l7-1-2 5z" fill="#efe6d0" stroke="#0e1238" stroke-width="1"/></g>`;
}
function butterflyHouse(x, y) {
  // the glasshouse in the palace garden: a long vault of glass, a taller bay in the middle, snow on its ribs
  let s = `<g transform="translate(${x} ${y})"><rect x="-54" y="-14" width="108" height="28" rx="14" fill="#9fd8e8" opacity=".3"/><rect x="-54" y="-14" width="108" height="28" rx="14" fill="none" stroke="#bfe9f4" stroke-width="2.4" opacity=".75"/>`;
  for (let k = -44; k <= 44; k += 11) s += `<path d="M${k}-13v26" stroke="#eef4ff" stroke-width="1.4" opacity=".6"/>`;
  return s + `<circle r="16" fill="#9fd8e8" opacity=".35"/><circle r="16" fill="none" stroke="#bfe9f4" stroke-width="2.4"/><circle cx="-30" cy="2" r="5" fill="#2f7a5c"/><circle cx="30" cy="-2" r="5" fill="#2f7a5c"/><path d="M-4-2l-5-4 1 6zM-4-2l5-4-1 6z" fill="#ff8ab0"/><path d="M14 4l-4-3 1 5zM14 4l4-3-1 5z" fill="#ffd84a"/></g>`;
}
function dollShop(x, y) {
  // the doll hospital: a narrow house in a lane of the old city, its shop window lit, a doll looking out, a heart on the sign
  return `<g transform="translate(${x} ${y})"><rect x="-30" y="-20" width="60" height="40" rx="3" fill="#20265e" opacity=".9"/><rect x="-18" y="-16" width="36" height="30" rx="2" fill="#6a3a5a" ${INK}/><rect x="-12" y="-4" width="24" height="12" rx="2" fill="#ffd27a"/><circle cx="-4" cy="2" r="3.2" fill="#f4d8c4"/><path d="M-7 8h6l-1-3h-4z" fill="#c8607a"/><rect x="3" y="0" width="7" height="5" rx="1" fill="#efe6f0"/><path d="M0-12l2-2a1.4 1.4 0 0 1 2 2l-4 4-4-4a1.4 1.4 0 0 1 2-2z" fill="#ff8ab0"/>${windows(-26, 22, -18, 9, 0.6)}</g>`;
}
function trebleBed(x, y) {
  // the lawn before Mozart's white statue, the treble clef planted in red flowers
  return `<g transform="translate(${x} ${y})"><ellipse rx="40" ry="26" fill="#245a40" stroke="#0e1238" stroke-width="2.4"/><rect x="-6" y="-30" width="12" height="10" rx="2" fill="#efece4" stroke="#0e1238" stroke-width="1.6"/><circle cy="-34" r="4" fill="#f6f4ee" stroke="#0e1238" stroke-width="1.4"/><path d="M-2 18q-5 1-5-3t5-3q3 1 2 5L1-14q6 4 1 10Q-10 4-7 10q3 6 11 3q5-3 2-8q-3-4-8-1q-3 2-1 5" fill="none" stroke="#e8304a" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>${tree(-34, -18, 7)}${tree(34, -18, 7)}</g>`;
}
function goldenCabbage(x, y) {
  // the Secession: a white hall, square and plain, under its dome of gilded leaves
  let s = `<g transform="translate(${x} ${y})"><rect x="-26" y="-18" width="52" height="40" rx="2" fill="#e8e2d6" ${INK}/><rect x="-26" y="-18" width="10" height="10" fill="#d0c8b8"/><rect x="16" y="-18" width="10" height="10" fill="#d0c8b8"/><circle cy="-6" r="15" fill="#d8962a" stroke="#0e1238" stroke-width="2.4"/>`;
  for (const [a, b] of [[-8, -12], [0, -15], [8, -12], [-11, -4], [-3, -6], [5, -6], [11, -2], [-6, 2], [2, 1], [9, 5], [-1, -11]]) s += `<ellipse cx="${a}" cy="${b}" rx="3" ry="1.8" fill="#ffd860" transform="rotate(${a * 4} ${a} ${b})"/>`;
  return s + `<rect x="-5" y="12" width="10" height="10" fill="#2a2a44"/></g>`;
}
function stationPavilions(x, y) {
  // two little station houses, green and gold, either side of the line that runs below them
  const house = (hx) => `<g transform="translate(${hx} 0)"><rect x="-16" y="-12" width="32" height="24" rx="3" fill="#e8e2cc" ${INK}/><path d="M-16-12q16-10 32 0" fill="#3f8a6a" stroke="#0e1238" stroke-width="2"/><rect x="-6" y="-2" width="12" height="14" rx="5" fill="#ffd27a"/><circle cy="-8" r="2.4" fill="#f2bd3f"/><circle cx="-11" cy="-4" r="1.8" fill="#f2bd3f"/><circle cx="11" cy="-4" r="1.8" fill="#f2bd3f"/></g>`;
  return `<g transform="translate(${x} ${y})">${rails("M-60 22H60")}${house(-24)}${house(24)}</g>`;
}
function stCharles(x, y) {
  // St. Charles's: the green dome, the portico, a spiral column either side, the long pond before it
  return `<g transform="translate(${x} ${y})"><rect x="-42" y="14" width="84" height="16" rx="5" fill="#2f5a9a" stroke="#c8c0ae" stroke-width="2.4"/><path d="M-30 22h60" stroke="#8fc0f0" stroke-width="1.6" stroke-dasharray="6 7" opacity=".7"/><rect x="-26" y="-20" width="52" height="30" rx="3" fill="#2b3680" ${INK}/><circle cy="-6" r="17" fill="#3a8a78" stroke="#0e1238" stroke-width="2.4"/><circle cx="-5" cy="-11" r="6" fill="#86d6bf" opacity=".5"/><circle cy="-6" r="3" fill="#f2bd3f"/>${[-38, 38].map((d) => `<circle cx="${d}" cy="2" r="7" fill="#c8c0ae" stroke="#0e1238" stroke-width="2"/><path d="M${d - 5} -1q5 6 10 0M${d - 5} 4q5 6 10 0" fill="none" stroke="#8a8270" stroke-width="1.4"/><circle cx="${d}" cy="2" r="2" fill="#f2bd3f"/>`).join("")}</g>`;
}
function tallFountain(x, y) {
  // the great fountain lit from below: its round basin, the coloured lamps in the water, the jets and their spray
  let s = `<g transform="translate(${x} ${y})"><circle r="28" fill="#2f5a9a" stroke="#c8c0ae" stroke-width="3.4"/><circle r="28" fill="none" stroke="#0e1238" stroke-width="1.4"/>`;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s += `<path d="M${f(Math.cos(a) * 8)} ${f(Math.sin(a) * 8)}L${f(Math.cos(a) * 20)} ${f(Math.sin(a) * 20)}" stroke="#bfe3ff" stroke-width="2" stroke-linecap="round" opacity=".8"/><circle cx="${f(Math.cos(a) * 23)}" cy="${f(Math.sin(a) * 23)}" r="2.4" fill="${["#ff7ab0", "#ffd24a", "#7be3ff", "#a4dd55"][i % 4]}"/>`; }
  return s + `<circle r="7" fill="#e8f6ff"/><circle r="12" fill="#bfe3ff" opacity=".35"/></g>`;
}

// map 3, the storm on the Ring: the road goes round the Ring through the weather and in to Karlsplatz at its heart,
// every level a place of its own. Up from the Votive Church past the University, along the top past City Hall and its
// knight, the Burgtheater, the Parliament and Heroes' Square; down between the museums to the dinosaurs' hall; back along
// the bottom past the Butterfly House, the doll hospital, Mozart's flower bed and the Golden Cabbage; and in past the
// station pavilions and St. Charles's dome to the tall fountain. The Vienna Woods to the west, the Danube canal in the
// corner, a storm front over the top
function drawStorm() {
  const canal = "M1170-40C1240 14 1360 34 1500 22";
  const L = { votive: [272, 478], university: [86, 292], cityhall: [300, 94], burgtheater: [548, 236], parliament: [966, 48], heroes: [1236, 114], museumA: [1189, 268], museumB: [1379, 268],
    bones: [1372, 486], butterflies: [1176, 598], doll: [905, 434], clef: [662, 458], cabbage: [236, 594], pavilions: [318, 372], stcharles: [748, 224], fountain: [1100, 352] };
  const stops = MAPS[2].at, keep = near([...Object.values(stops).map(([x, y]) => [x, y + 20, 104, 84]), ...Object.values(L).map(([x, y]) => [x, y, 76, 52]), [40, 360, 120, 300]]);
  let s = blocks(23, 300, (x, y) => keep(x, y) && !(x > 1160 && y < 40), ["#1c2052", "#20255c", "#181c48"], 0.22, "#ffc66a");
  // the Ringstrasse under the road, its avenue of trees along both edges, and the city's inner streets
  s += `<ellipse cx="720" cy="330" rx="590" ry="222" fill="none" stroke="#343c80" stroke-width="30" opacity=".5"/><ellipse cx="720" cy="330" rx="590" ry="222" fill="none" stroke="#141846" stroke-width="2" stroke-dasharray="10 12" opacity=".8"/><ellipse cx="720" cy="330" rx="330" ry="104" fill="none" stroke="#2c3470" stroke-width="12" opacity=".45"/>`;
  { const clear = (x, y) => Object.values(stops).every(([sx, sy]) => Math.hypot(sx - x, sy - y) > 72 && !(Math.abs(sx - x) < 110 && y > sy + 40 && y < sy + 96)) && Object.values(L).every(([lx, ly]) => Math.hypot(lx - x, ly - y) > 62);
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; for (const k of [-20, 20]) { const x = 720 + Math.cos(a) * (590 + k), y = 330 + Math.sin(a) * (222 + k); if (clear(x, y) && x > 40 && y > -10 && y < 650) s += tree(x, y, 5.4, "#1a4a40", "#2a6a58"); } } }
  // the Vienna Woods on the hills to the west, the Danube canal across the corner
  s += `<path d="M-80 160C20 200 60 300 40 380S80 560 -80 640Z" fill="#183c38" opacity=".9"/>` + treesAlong([[-6, 230], [22, 290], [6, 350], [30, 420], [0, 480], [26, 540], [-10, 590]], 16, "#14342f");
  s += water(canal, 40);
  // the places, each by its stop
  s += twinSpires(...L.votive) + arcadeCourt(...L.university) + townHall(...L.cityhall) + curvedTheatre(...L.burgtheater) + athenaParliament(...L.parliament) + heroesSquare(...L.heroes);
  s += domedMuseum(...L.museumA, 1) + domedMuseum(...L.museumB, -1) + bones(...L.bones) + butterflyHouse(...L.butterflies) + dollShop(...L.doll) + trebleBed(...L.clef);
  s += goldenCabbage(...L.cabbage) + stationPavilions(...L.pavilions) + stCharles(...L.stcharles) + tallFountain(...L.fountain);
  // the storm front over the top, a bolt or two
  s += cloud(150, 30, 1.4, "#2c2e5c", 0.9) + cloud(470, 4, 1.5, "#2a2c58", 0.9) + cloud(760, 20, 1.4, "#2c2e5c", 0.85) + cloud(1110, -14, 1.5, "#2a2c58", 0.9) + cloud(1380, 46, 1.3, "#2c2e5c", 0.9);
  s += bolt(196, 40, 1.0) + bolt(1180, 14, 0.9) + bolt(820, -10, 0.8);
  // rain swept across the night in long lines
  const r = rngOf(91); for (let i = 0; i < 70; i++) { const x = -60 + r() * 1560, y = -40 + r() * 720; s += `<path d="M${f(x)} ${f(y)}l-10 26" stroke="#8fb3e8" stroke-width="1.6" stroke-linecap="round" opacity=".22"/>`; }
  return s;
}

// map 4, beyond the walls: the old city in its wall and out of its gate; the open ground between the two walls, the
// observatory's hill, the Citadel among its fields, the fair, the toymaker's yard; the gate in the outer wall and the
// village beyond it, the dark alley, the cemetery, the Kaffeehaus square; the vineyards and the winter fair on the hills
// of the Vienna Woods; the lamplit street down to the Danube and its bridge in the fog
function drawBeyond() {
  // map 4's own lines and pieces, kept inside it
  const W4 = {
    inner: "M352 -60C346 80 366 220 350 320S270 490 150 535S50 640 20 720",
    outer: "M598 720C612 600 650 420 690 345C712 304 830 232 900 215C940 205 916 70 912 -60",
    danube: "M1110 720C1180 640 1236 590 1296 538S1420 448 1520 418",
  };
  // the same lines as points, to keep the drawing on its own side of each
  const IN4 = [[352, -60], [350, 100], [360, 220], [350, 320], [312, 400], [262, 470], [150, 535], [70, 620], [20, 720]];
  const OUT4 = [[912, -60], [916, 36], [922, 122], [916, 185], [900, 215], [800, 262], [720, 315], [690, 345], [662, 420], [632, 520], [606, 640], [598, 720]];
  const DAN4 = [[1110, 720], [1180, 646], [1240, 588], [1296, 538], [1372, 482], [1450, 440], [1520, 418]];
  const xOn = (pts, y) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; if (y >= y0 && y <= y1) return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0); } return pts[y < pts[0][1] ? 0 : pts.length - 1][0]; };
  const off = (pts, x, y) => Math.min(...pts.slice(1).map(([bx, by], i) => { const [ax, ay] = pts[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); }));
  // a bastion on the city wall, pointing out; a round tower by a gate, its red roof seen from above
  const bastion = (x, y, rot) => `<path transform="translate(${x} ${y}) rotate(${rot})" d="M-10-24h18l26 24-26 24h-18z" fill="#4a4f86" stroke="#0e1238" stroke-width="3" stroke-linejoin="round"/>`;
  const tower = (x, y, r = 15) => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="#4a4f86" stroke="#0e1238" stroke-width="3"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r * 0.6)}" fill="#a8434e"/><circle cx="${f(x - r * 0.22)}" cy="${f(y - r * 0.22)}" r="${f(r * 0.2)}" fill="#e07a84"/>`;
  // the outer wall: a bank of earth over its ditch, a row of posts along the top
  const earthWall = (d) => `<path d="${d}" fill="none" stroke="#0a1030" stroke-width="40" stroke-linecap="round" transform="translate(8 5)"/><path d="${d}" fill="none" stroke="#2a4640" stroke-width="28" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#3f6a58" stroke-width="14" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#1d3530" stroke-width="2" transform="translate(-9 -3)"/><path d="${d}" fill="none" stroke="#b08a4e" stroke-width="6.5" stroke-dasharray="0 13" stroke-linecap="round"/>`;
  // the cemetery outside the outer wall: its low wall, rows of stones and crosses, cypresses, a chapel
  function graves(x, y) {
    let s = `<g transform="translate(${x} ${y}) rotate(-3)"><rect x="-128" y="-62" width="256" height="124" rx="8" fill="#16243a" stroke="#0e1238" stroke-width="3"/><rect x="-120" y="-54" width="240" height="108" rx="5" fill="none" stroke="#2c3e5e" stroke-width="3"/>`;
    for (let j = 0; j < 3; j++) for (let i = 0; i < 10; i++) {
      const gx = -106 + i * 23.5, gy = -34 + j * 32;
      if (Math.hypot(gx, gy) < 66) continue;
      s += (i + j) % 3 === 1 ? `<path d="M${f(gx)} ${gy - 8}v15M${f(gx - 5)} ${gy - 3}h10" stroke="#9aa2cc" stroke-width="3" stroke-linecap="round"/>` : `<rect x="${f(gx - 4.5)}" y="${gy - 7}" width="9" height="12" rx="4" fill="#6a72a8" stroke="#0e1238" stroke-width="1.6"/>`;
    }
    for (const [cx, cy] of [[-118, -48], [118, -48], [-118, 48], [118, 48]]) s += `<ellipse cx="${cx}" cy="${cy}" rx="8" ry="15" fill="#10302a" stroke="#0a1c1a" stroke-width="2"/>`;
    return s + `<rect x="78" y="-30" width="30" height="26" rx="2" fill="#3a3f7a" stroke="#0e1238" stroke-width="2.5"/><path d="M93-44v12M88-39h10" stroke="#d9a441" stroke-width="2.6" stroke-linecap="round"/></g>`;
  }
  // the village square: its paving, the Kaffeehaus along one side, little tables under red and white umbrellas
  function cafeSquare(x, y) {
    let s = `<g transform="translate(${x} ${y})"><rect x="-116" y="-74" width="232" height="148" rx="10" fill="#2e3574" stroke="#141a46" stroke-width="3"/><rect x="-104" y="-62" width="208" height="124" rx="6" fill="none" stroke="#3c4488" stroke-width="2" stroke-dasharray="6 6"/>`;
    s += `<rect x="-112" y="-104" width="224" height="34" rx="3" fill="#5a2340" stroke="#0e1238" stroke-width="3"/>${windows(-104, 100, -98, 12, 0.8)}<path d="M-100-70h200" stroke="#c8415a" stroke-width="6" stroke-dasharray="10 6"/>`;
    for (const [tx, ty] of [[-92, -40], [92, -40], [-96, 30], [96, 30], [-70, 58], [70, 58]]) {
      s += `<circle cx="${tx + 12}" cy="${ty + 7}" r="2.6" fill="#d9a441"/><circle cx="${tx - 12}" cy="${ty + 7}" r="2.6" fill="#d9a441"/><circle cx="${tx}" cy="${ty}" r="11" fill="#f0e2c8" stroke="#0e1238" stroke-width="2"/>`;
      for (let k = 0; k < 8; k += 2) { const a0 = (k / 8) * Math.PI * 2, a1 = ((k + 1) / 8) * Math.PI * 2; s += `<path d="M${tx} ${ty}L${f(tx + Math.cos(a0) * 10)} ${f(ty + Math.sin(a0) * 10)}A10 10 0 0 1 ${f(tx + Math.cos(a1) * 10)} ${f(ty + Math.sin(a1) * 10)}z" fill="#c8415a"/>`; }
    }
    return s + "</g>";
  }
  // the vineyards on the hills: rows of vines along the slope, grapes dark among the leaves
  function vines(x, y, w, h, rot, seed) {
    const r = rngOf(seed); let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="14" fill="#1b3a34" opacity=".9"/>`;
    for (let yy = -h / 2 + 12; yy < h / 2 - 6; yy += 15) {
      s += `<path d="M${-w / 2 + 10} ${yy}h${w - 20}" stroke="#14302a" stroke-width="7" stroke-linecap="round"/>`;
      for (let xx = -w / 2 + 14; xx < w / 2 - 10; xx += 11) s += `<circle cx="${f(xx + r() * 3)}" cy="${f(yy - 1 + r() * 2)}" r="${f(3 + r() * 1.4)}" fill="${r() < 0.3 ? "#6a3f8a" : "#3f7a4a"}"/>`;
    }
    return s + "</g>";
  }
  // houses along a street, both sides, lamps lit down the middle
  function lampStreet(x, y, len, rot, seed) {
    const r = rngOf(seed); let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-len / 2}" y="-15" width="${len}" height="30" rx="8" fill="#2a3070"/>`;
    for (const side of [-1, 1]) for (let hx = -len / 2; hx < len / 2 - 20;) {
      const w = 26 + r() * 22, hy = side < 0 ? -15 - 8 - 34 : 15 + 8;
      s += `<rect x="${f(hx)}" y="${hy}" width="${f(w)}" height="34" rx="3" fill="${["#20265e", "#262d6a", "#1d2358"][Math.floor(r() * 3)]}" stroke="#10143e" stroke-width="2"/>`;
      if (r() < 0.7) s += `<rect x="${f(hx + 7)}" y="${side < 0 ? hy + 24 : hy + 5}" width="5" height="5" fill="#ffca70" opacity=".85"/>`;
      hx += w + 5;
    }
    for (let lx = -len / 2 + 22; lx < len / 2; lx += 46) s += `<circle cx="${lx}" r="13" fill="#ffcf7a" opacity=".2"/><circle cx="${lx}" r="3.4" fill="#ffd77a"/>`;
    return s + "</g>";
  }
  // a stone bridge across the river, its piers and its lamps
  function bridge(x, y, len, rot) {
    let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-len / 2}" y="-15" width="${len}" height="30" rx="4" fill="#4a4f86" stroke="#0e1238" stroke-width="3"/><path d="M${-len / 2 + 6}-8h${len - 12}M${-len / 2 + 6} 8h${len - 12}" stroke="#6a70a8" stroke-width="2"/>`;
    for (const px of [-len / 2 + 20, len / 2 - 20]) s += `<circle cx="${px}" cy="-17" r="3.6" fill="#ffd77a"/><circle cx="${px}" cy="-17" r="11" fill="#ffcf7a" opacity=".2"/><circle cx="${px}" cy="17" r="3.6" fill="#ffd77a"/><circle cx="${px}" cy="17" r="11" fill="#ffcf7a" opacity=".2"/>`;
    return s + "</g>";
  }
  const A = MAPS[3].at, B = MAPS[3].back, ALL = [...Object.values(A), ...Object.values(B)];
  const inCity = (x, y) => x < xOn(IN4, y) && off(IN4, x, y) > 34, beyond = (x, y) => x > xOn(OUT4, y) && off(OUT4, x, y) > 34;
  const clearOf = (pad) => (x, y) => ALL.every(([sx, sy]) => Math.hypot(sx - x, sy - y) > pad && !(Math.abs(sx - x) < 120 && y > sy + 40 && y < sy + 100));
  // the ground: the open country outside the city wall, the land beyond the outer wall a shade greener, the glacis
  // bare along the city wall
  let s = `<path d="${W4.inner}H1600V-60Z" fill="#141d48" opacity=".9"/><path d="${W4.outer}H1600V720Z" fill="#13243f" opacity=".75"/>`;
  s += `<path d="${W4.inner}" fill="none" stroke="#1c2858" stroke-width="120" opacity=".55" transform="translate(48 18)"/>`;
  s += stars(41, 90, [380, -40, 1100, 260], 0.85) + `<circle cx="612" cy="50" r="26" fill="#fff2c0" opacity=".9"/><circle cx="612" cy="50" r="54" fill="#fff2c0" opacity=".08"/>`;
  // the old city: its last blocks inside the wall, the Riding Hall, the organ loft's church
  s += blocks(57, 300, (x, y) => inCity(x, y) && clearOf(78)(x, y));
  s += arena(A.ridinghall[0], A.ridinghall[1] + 4, -4) + domeChurch(A.organloft[0], A.organloft[1], 6);
  // the city wall, its bastions, the gate's two towers
  s += bastion(362, 30, 0) + bastion(366, 200, 0) + bastion(268, 462, 43) + bastion(62, 630, 50) + wallLine(W4.inner);
  s += tower(A.gate[0] + 58, A.gate[1] - 46) + tower(A.gate[0] - 56, A.gate[1] + 44);
  // between the walls: the observatory's hill, the Citadel among its fields and scarecrows, the fair, the toymaker's yard,
  // and the snow lying on all of it
  const [ox, oy] = A.observatory, [cx, cy] = A.citadel, [fx, fy] = A.fair, [wx, wy] = A.workshop;
  s += hill(ox, oy + 12, 150, 86, "#1b3a4a") + observatory(ox, oy) + sparkle(ox - 92, oy - 72, 5) + sparkle(ox - 120, oy + 20, 4);
  s += fields(cx, cy + 4, 280, 176, 4, 9) + hill(cx, cy + 2, 118, 90, "#2a2a40") + starFort(cx, cy, 94, -6) + scarecrow(cx - 110, cy - 50) + scarecrow(cx + 122, cy - 72) + scarecrow(cx - 116, cy + 74) + scarecrow(cx + 96, cy + 92);
  s += fairground(fx, fy, 84) + stalls(fx - 2, fy + 106, 3, 2) + workshopYard(wx, wy);
  const sn = rngOf(400); for (let i = 0; i < 70; i++) { const x = 340 + sn() * 600, y = sn() * 640, k = 1.3 + sn() * 1.8; if (!inCity(x, y) && !beyond(x, y)) s += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(k)}" fill="#f4fbff" opacity=".5"/>`; }
  // the outer wall and the posts of its gate
  s += earthWall(W4.outer);
  const [gx, gy] = B[53]; s += tower(gx + 34, gy - 66, 13) + tower(gx - 30, gy + 68, 13);
  // beyond it: the village, its dark alley, the cemetery, the Kaffeehaus square, the lamplit street down to the river
  const [ax, ay] = A.alley, [kx, ky] = A.kaffeehaus, [gvx, gvy] = A.cemetery, [lx, ly] = A.street, [vx, vy] = A.vineyard, [wfx, wfy] = B[58], [rx, ry] = A.river;
  const village = (x, y) => ((x - 930) / 330) ** 2 + ((y - 440) / 200) ** 2 < 1 || ((x - 1210) / 150) ** 2 + ((y - 330) / 120) ** 2 < 1;
  s += blocks(83, 420, (x, y) => beyond(x, y) && village(x, y) && clearOf(84)(x, y) && off(DAN4, x, y) > 60 && near([[gvx, gvy, 150, 80], [kx, ky, 140, 120]])(x, y), ["#1e2560", "#232b6a", "#1a2054"], 0.32);
  s += alleyway(ax, ay, -6) + graves(gvx, gvy) + cafeSquare(kx, ky) + lampStreet(lx - 20, ly - 6, 300, 62, 7);
  // the hills of the Vienna Woods along the top, the vineyards on them, the winter fair on the far hill
  s += `<path d="M930 -60C944 40 1010 20 1080 50S1210 10 1300 30 1420 60 1520 40V-60Z" fill="#14302c" opacity=".9"/>`;
  s += vines(vx - 12, vy - 70, 150, 64, -6, 31) + vines(vx + 100, vy + 4, 92, 150, 4, 37) + vines(vx - 52, vy + 34, 56, 92, -4, 43);
  s += `<circle cx="${wfx}" cy="${wfy}" r="104" fill="#dfe8ff" opacity=".1"/>` + fairground(wfx, wfy, 84) + `<circle cx="${wfx}" cy="${wfy}" r="84" fill="#f4fbff" opacity=".12"/>`;
  // the Danube, its bridge, and a boat with a lamp waiting by it in the fog
  s += water(W4.danube, 66) + `<path d="M1300 720C1340 640 1420 600 1520 560V720Z" fill="#12302a" opacity=".85"/>` + bridge(rx, ry, 220, 49) + boat(rx + 94, ry - 58, -30, "#3a3a5a");
  // the trees of the woods: clear of every stop and its name, the river and the vines
  const r = rngOf(73); let woods = "";
  const wood = (x, y) => (y < 54 && x > 1180) || (x > 1350 && y > 236 && y < 470) || (x > 1158 && x < 1196 && y < 200) || (x > 1340 && y > 560) || (x > 1120 && x < 1200 && y > 600);
  for (let i = 0; i < 260; i++) { const x = 900 + r() * 580, y = -30 + r() * 700, k = 12 + r() * 10; if (!wood(x, y) || !clearOf(78)(x, y) || off(DAN4, x, y) < 50) continue; woods += tree(x, y, k, i % 3 ? "#12302c" : "#0f2824", "#1b443b"); }
  return s + woods;
}

// map 5's own landmarks: rows of vines on a hill, the big wheel, snowy roofs and their chimneys, the Kaffeehaus's
// tables, the cemetery's rows, a hedge maze, a bridge over the canal, the clock at midnight
const vineRows = (x, y, w, h, rot, frost = false) => { let s = `<g transform="translate(${x} ${y}) rotate(${rot})">`; for (let j = 0; j * 14 <= h; j++) s += `<path d="M${-w / 2 + (j % 2) * 6} ${f(-h / 2 + j * 14)}h${w}" stroke="${frost ? "#9fc8b8" : "#3a7a4e"}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 10" opacity=".9"/>`; return s + "</g>"; };
function bigWheel(x, y, r) {
  let s = `<path d="M${f(x - r * 0.55)} ${f(y + r + 16)}L${x} ${y}L${f(x + r * 0.55)} ${f(y + r + 16)}" fill="none" stroke="#5a4a7a" stroke-width="5" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#c9b8ff" stroke-width="3" opacity=".75"/>`;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r; s += `<path d="M${x} ${y}L${f(cx)} ${f(cy)}" stroke="#8a7ac8" stroke-width="1.6" opacity=".7"/><circle cx="${f(cx)}" cy="${f(cy + 5)}" r="5" fill="${["#ff7ab0", "#ffcf5a", "#8fe3ff"][i % 3]}" stroke="#0e1238" stroke-width="1.6"/>`; }
  return s + `<circle cx="${x}" cy="${y}" r="5" fill="#ffd77a"/>`;
}
function roofs(x, y, n, rot) {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})">`;
  for (let i = 0; i < n; i++) { const rx = -n * 21 + i * 42, h = 36 + (i % 2) * 10; s += `<rect x="${rx}" y="${-h / 2}" width="38" height="${h}" rx="2" fill="${i % 2 ? "#5a2f3a" : "#6a3a40"}" stroke="#0e1238" stroke-width="2.5"/><path d="M${rx + 2} 0h34" stroke="#8a4a4a" stroke-width="2.5"/><path d="M${rx + 4} ${-h / 2 + 4}h30M${rx + 4} ${h / 2 - 4}h30" stroke="#e8f2ff" stroke-width="3.4" stroke-linecap="round" opacity=".7"/><rect x="${rx + 25}" y="${-h / 2 + 7}" width="7" height="9" fill="#3a2a2a" stroke="#0e1238" stroke-width="1.6"/><circle cx="${rx + 28.5}" cy="${-h / 2 + 2}" r="4" fill="#c9cff0" opacity=".25"/>`; }
  return s + "</g>";
}
function cafeTables(x, y) {
  let s = `<rect x="${x - 118}" y="${y - 70}" width="236" height="140" rx="12" fill="#2c2a5a" opacity=".8"/><rect x="${x - 118}" y="${y - 70}" width="236" height="140" rx="12" fill="none" stroke="#4a4a86" stroke-width="2" stroke-dasharray="6 8"/>`;
  for (const [dx, dy] of [[-90, -44], [90, -46], [-94, 38], [92, 40], [-52, 56], [54, -56], [0, 60]]) s += [0, 2.1, 4.2].map((a) => `<circle cx="${f(x + dx + Math.cos(a) * 15)}" cy="${f(y + dy + Math.sin(a) * 15)}" r="4" fill="#6b4a2a" stroke="#0e1238" stroke-width="1.4"/>`).join("") + `<circle cx="${x + dx}" cy="${y + dy}" r="9" fill="#e8dcc8" stroke="#0e1238" stroke-width="2"/><circle cx="${x + dx}" cy="${y + dy}" r="2.6" fill="#ffd77a"/>`;
  return s;
}
function graveRows(x, y, cols, rows, rot) {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-cols * 13 - 10}" y="${-rows * 13 - 10}" width="${cols * 26 + 20}" height="${rows * 26 + 20}" rx="8" fill="#16283a" opacity=".9"/>`;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const gx = -cols * 13 + i * 26 + 8, gy = -rows * 13 + j * 26 + 5; s += (i * 3 + j) % 4 ? `<rect x="${gx}" y="${gy}" width="10" height="15" rx="5" fill="#6a7090" stroke="#0e1238" stroke-width="1.6"/>` : `<path d="M${gx + 5} ${gy}v16M${gx} ${gy + 5}h10" stroke="#8a90b0" stroke-width="3" stroke-linecap="round"/>`; }
  return s + "</g>";
}
const cypress = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="20" fill="#12302c"/><ellipse cx="${x - 2}" cy="${y - 6}" rx="3" ry="9" fill="#1d4a3f"/>`;
function hedgeMaze(x, y, w, h) {
  let s = `<rect x="${x - w / 2 - 12}" y="${y - h / 2 - 12}" width="${w + 24}" height="${h + 24}" rx="12" fill="#12332c"/>`;
  for (let i = 0; i < 4; i++) { const iw = w - i * (w / 4.4), ih = h - i * (h / 4.4), run = 2 * (iw + ih); s += `<rect x="${f(x - iw / 2)}" y="${f(y - ih / 2)}" width="${f(iw)}" height="${f(ih)}" rx="6" fill="none" stroke="#2f7a5c" stroke-width="9" stroke-dasharray="${f(run * [0.62, 0.12, 0.4, 0.86][i])} 28 ${f(run)}"/>`; }
  return s;
}
function canalBridge(x, y, len, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-len / 2}" y="-15" width="${len}" height="30" rx="4" fill="#5a5a7a" stroke="#0e1238" stroke-width="3"/><path d="M${-len / 2 + 6}-11h${len - 12}M${-len / 2 + 6} 11h${len - 12}" stroke="#8a8aa8" stroke-width="2.4" stroke-dasharray="4 6"/>${[-0.42, 0.42].map((k) => `<circle cx="${f(len * k)}" cy="-15" r="4" fill="#ffd77a"/><circle cx="${f(len * k)}" cy="-15" r="12" fill="#ffd77a" opacity=".18"/><circle cx="${f(len * k)}" cy="15" r="4" fill="#ffd77a"/>`).join("")}</g>`;
}
function midnightClock(x, y, r) {
  let s = `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="#2b3680" stroke="#0e1238" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r}" fill="#f0e2c8"/><circle cx="${x}" cy="${y}" r="${r + 22}" fill="#ffcf7a" opacity=".1"/>`;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; s += `<path d="M${f(x + Math.cos(a) * r * 0.78)} ${f(y + Math.sin(a) * r * 0.78)}L${f(x + Math.cos(a) * r * 0.92)} ${f(y + Math.sin(a) * r * 0.92)}" stroke="#2a2440" stroke-width="${i % 3 ? 2 : 3.4}"/>`; }
  return s + `<path d="M${x} ${y}V${f(y - r * 0.72)}M${x} ${y}V${f(y - r * 0.5)}" stroke="#2a2440" stroke-width="4" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="3.4" fill="#c8415a"/>`;
}

// map 5, midnight in the city, levels 61 to 75: the road goes round the city the way the clock goes and in to its heart.
// Along the top, the vineyard on the hill, the lamplit street, the fair with its big wheel, the opera and the vineyard on
// the far hill; down the right, the snowy rooftops; along the bottom, the fair at the city's far end, the frosty vines
// on the south hill, the toymaker's yard, the Kaffeehaus square and the cemetery; up the left, the night market, where
// the clock over the old city strikes twelve; and in, past the workshop and over the bridge on the canal that runs
// through the middle of the city, to the palace garden maze at the heart
function drawMidnight() {
  const { at: A, back: B } = MAPS[4], ALL = [...Object.values(A), ...Object.values(B)];
  const canal = [[905, -40], [860, 80], [812, 200], [752, 290], [712, 345], [668, 410], [620, 490], [592, 580], [580, 700]];
  const off = (pts, x, y) => Math.min(...pts.slice(1).map(([bx, by], i) => { const [ax, ay] = pts[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); }));
  // clear of every stop and of the name under it
  const clearOf = (pad) => (x, y) => ALL.every(([sx, sy]) => Math.hypot(sx - x, sy - y) > pad && !(Math.abs(sx - x) < 120 && y > sy + 40 && y < sy + 100));
  const [vx, vy] = A.vineyard, [v2x, v2y] = B[65], [v3x, v3y] = B[68], [fx, fy] = A.fair, [f2x, f2y] = B[67], [ox, oy] = A.opera, [rx, ry] = A.rooftops;
  const [wx, wy] = A.workshop, [w2x, w2y] = B[73], [kx, ky] = A.kaffeehaus, [gx, gy] = A.cemetery, [mx, my] = A.market, [bx, by] = A.river, [zx, zy] = A.maze;
  const CLOCK = [300, 228];
  const open = near([[vx - 10, vy, 190, 150], [v2x + 10, v2y, 180, 145], [v3x, v3y + 25, 190, 110], [fx, fy, 104, 104], [f2x, f2y, 104, 104], [782, 66, 52, 66],
    [zx, zy, 152, 116], [CLOCK[0], CLOCK[1], 54, 54], [gx, gy + 6, 160, 84], [kx, ky, 128, 80], [565, 40, 46, 46]]);
  let s = blocks(61, 340, (x, y) => open(x, y) && clearOf(80)(x, y) && off(canal, x, y) > 48, ["#1d2360", "#222a68", "#192052"], 0.34);
  // the sky over the hills: stars along the top, the moon
  s += stars(83, 60, [0, -30, 1440, 70], 0.85) + `<circle cx="565" cy="40" r="26" fill="#fff2c0" opacity=".92"/><circle cx="565" cy="40" r="54" fill="#fff2c0" opacity=".07"/>`;
  // the vineyards: on the hill where the road begins, on the far hill, and in the frost on the south hill; woods behind
  s += hill(vx - 10, vy + 10, 180, 135, "#1a4436") + vineRows(vx - 6, vy + 14, 260, 168, -8);
  s += treesAlong([[-12, 30], [24, 2], [80, 14], [-16, 118], [-10, 240], [26, 262], [238, 8], [282, 30]], 15, "#12302c");
  s += hill(v2x + 14, v2y + 8, 170, 132, "#1a4436") + vineRows(v2x + 10, v2y + 12, 246, 160, 7);
  s += treesAlong([[1428, 228], [1404, 252], [1436, 300], [1190, 12], [1160, 34]], 14, "#12302c");
  s += hill(v3x, v3y + 30, 186, 108, "#1d4040") + vineRows(v3x, v3y + 26, 280, 120, -3, true) + sparkle(v3x - 150, v3y - 20, 5) + sparkle(v3x + 146, v3y + 64, 4);
  // the canal through the middle of the city, its bridges where the road crosses it, boats with their lanterns
  s += water(bend(canal, 0.04), 46) + canalBridge(843, 114, 92, -9) + canalBridge(598, 556, 92, 3) + canalBridge(bx, by, 214, 1);
  s += boat(798, 232, 60) + boat(642, 452, 62, "#3f8f7f") + boat(872, 26, 68, "#d9a441");
  // the lamplit street, a gas lamp at every door
  s += `<path d="M296 98L548 142" stroke="#2e3470" stroke-width="28" stroke-linecap="round"/>` + line(306, 82, 540, 124, 6).map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="13" fill="#ffcf7a" opacity=".2"/><circle cx="${f(x)}" cy="${f(y)}" r="3" fill="#ffd77a"/>`).join("");
  // the fair with its big wheel; and the fair at the city's far end, its stalls out
  s += fairground(fx, fy, 92) + bigWheel(782, 66, 36);
  s += fairground(f2x, f2y, 92) + stalls(1160, 470, 3, 6) + stalls(1400, 446, 2, 84);
  // the opera house, its stage house and the lit front
  s += palace(ox, oy + 4, 214, 98, -3, 2) + `<rect x="${ox - 34}" y="${oy - 26}" width="68" height="60" rx="4" fill="#3a2f6a" stroke="#0e1238" stroke-width="3" transform="rotate(-3 ${ox} ${oy})"/>`;
  // the rooftops in the snow, chimneys smoking
  s += roofs(rx - 6, ry + 4, 6, -5) + roofs(1392, 290, 2, 10) + roofs(1388, 410, 2, -6);
  // the toymaker's yard on the bottom road, and the workshop in the old city
  s += workshopYard(wx, wy) + workshopYard(w2x, w2y);
  // the Kaffeehaus square, its tables out under the lamps
  s += cafeTables(kx - 10, ky);
  // the cemetery, its rows and its cypresses
  s += graveRows(gx, gy + 8, 10, 4, -2) + cypress(22, 470) + cypress(28, 600) + cypress(282, 486) + cypress(290, 598);
  // the night market's stalls
  s += stalls(mx - 86, my - 64, 3, -4) + stalls(mx + 86, my - 58, 3, 6) + stalls(40, 380, 2, 84);
  // the clock over the old city, at midnight
  s += midnightClock(CLOCK[0], CLOCK[1], 30);
  // the palace garden maze at the heart, an avenue of trees either side of it
  s += hedgeMaze(zx, zy, 250, 180) + treesAlong(line(840, 250, 840, 420, 4), 9) + treesAlong(line(1132, 250, 1132, 420, 4), 9);
  return s;
}

// map 6's own landmarks: the Prater's avenue under its chestnuts, a little railway, the Augarten's alleys of clipped
// trees, the river between them and the palace park; and in the park the zoo's paddocks round their pavilion, the
// obelisk over its grotto, the ruin, the hill with the Gloriette, the palace, its parterre and its orangery, and the
// graves of the composers by the great cemetery's church
function avenue(a, b, clear) {
  // a straight avenue, pale gravel, a chestnut every few steps on both sides and a lamp between them
  const [ax, ay] = a, [bx, by] = b, len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
  let s = `<path d="M${ax} ${ay}L${bx} ${by}" stroke="#4a4e6a" stroke-width="26" stroke-linecap="round" opacity=".85"/><path d="M${ax} ${ay}L${bx} ${by}" stroke="#8a8aa4" stroke-width="3" stroke-dasharray="2 12" opacity=".6"/>`;
  for (let d = 18; d < len; d += 28) for (const k of [-1, 1]) { const x = ax + ((bx - ax) * d) / len + nx * 22 * k, y = ay + ((by - ay) * d) / len + ny * 22 * k; if (clear(x, y)) s += tree(x, y, 10, "#1f4a3c", "#2f6a54"); if (Math.round(d / 28) % 2 && clear(x - nx * 11 * k, y - ny * 11 * k)) s += `<circle cx="${f(x - nx * 11 * k)}" cy="${f(y - ny * 11 * k)}" r="2.4" fill="#ffd77a"/>`; }
  return s;
}
function smallRails(d) {
  return `<path d="${d}" fill="none" stroke="#141a46" stroke-width="10" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#6a5a4a" stroke-width="8" stroke-dasharray="2 5"/><path d="${d}" fill="none" stroke="#9aa2d0" stroke-width="1.6" transform="translate(0 -2.4)"/><path d="${d}" fill="none" stroke="#9aa2d0" stroke-width="1.6" transform="translate(0 2.4)"/>`;
}
function littleTrain(x, y, rot) {
  // seen from above: the engine with its funnel, two open carriages behind it
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="6" y="-6" width="18" height="12" rx="3" fill="#2f6a4a" stroke="#0e1238" stroke-width="2"/><circle cx="20" cy="0" r="3" fill="#2a2638"/><rect x="-14" y="-6" width="16" height="12" rx="2" fill="#c8415a" stroke="#0e1238" stroke-width="2"/><rect x="-34" y="-6" width="16" height="12" rx="2" fill="#3a7fae" stroke="#0e1238" stroke-width="2"/><circle cx="28" cy="0" r="3" fill="#ffd77a"/><circle cx="28" cy="0" r="9" fill="#ffd77a" opacity=".2"/></g>`;
}
function alleyStar(x, y, r0, r1, clear) {
  // the Augarten's alleys going out from one point between walls of clipped trees
  let s = "";
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, c = Math.cos(a), sn = Math.sin(a);
    s += `<path d="M${f(x + c * r0)} ${f(y + sn * r0)}L${f(x + c * r1)} ${f(y + sn * r1)}" stroke="#4a4e6a" stroke-width="12" stroke-linecap="round" opacity=".7"/>`;
    for (let d = r0; d <= r1; d += 18) for (const k of [-1, 1]) { const px = x + c * d - sn * 11 * k, py = y + sn * d + c * 11 * k; if (clear(px, py)) s += `<rect x="${f(px - 6)}" y="${f(py - 6)}" width="12" height="12" rx="2" fill="#24543c" stroke="#0e1238" stroke-width="1.4"/>`; }
  }
  return s;
}
function whitePalace(x, y, w, h, rot) {
  // the porcelain works: white, every window lit
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3" fill="#d8d2ea" stroke="#0e1238" stroke-width="2.5"/><rect x="${-w / 6}" y="${-h / 2 - 6}" width="${w / 3}" height="${h + 12}" rx="3" fill="#e8e2f4" stroke="#0e1238" stroke-width="2.5"/>${windows(-w / 2 + 5, w / 2 - 8, -h / 2 + 4, 9, 0.9)}${windows(-w / 2 + 5, w / 2 - 8, h / 2 - 8, 9, 0.9)}</g>`;
}
function paddocks(x, y, r) {
  // the zoo: paddocks in slices round the emperor's pavilion, a pool in one of them
  const fills = ["#5a5034", "#2f4a34", "#2f5a9a", "#5a5034", "#3a5a3a", "#4a4630"];
  let s = "";
  for (let i = 0; i < 6; i++) { const a0 = (i / 6) * Math.PI * 2 - Math.PI / 2, a1 = a0 + (Math.PI * 2) / 6; s += `<path d="M${x} ${y}L${f(x + Math.cos(a0) * r)} ${f(y + Math.sin(a0) * r)}A${r} ${r} 0 0 1 ${f(x + Math.cos(a1) * r)} ${f(y + Math.sin(a1) * r)}z" fill="${fills[i]}" opacity=".8" stroke="#e6bf52" stroke-width="3"/>`; }
  return s + `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#e6bf52" stroke-width="4"/>`;
}
function grottoObelisk(x, y) {
  // from above, a little askew: the grotto's rocks, the pool before them, the obelisk's long shadow and its gold point
  return `<ellipse cx="${x}" cy="${y + 14}" rx="38" ry="16" fill="#2f5a9a" stroke="#6a6c82" stroke-width="4"/><path d="M${x - 34} ${y + 6}q8-22 34-24q26 2 34 24z" fill="#5a5c70" stroke="#0e1238" stroke-width="2.5"/><path d="M${x - 4} ${y - 16}l4-54 4 54z" fill="#b48a8e" stroke="#0e1238" stroke-width="2"/><circle cx="${x}" cy="${y - 72}" r="3.4" fill="#f2bd3f"/>${[-14, 14].map((d) => `<ellipse cx="${x + d}" cy="${y - 14}" rx="6" ry="3.4" fill="#f2bd3f"/>`).join("")}`;
}
function brokenArch(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M-34 24V-8h12v32zM22 24V-8h12v32z" fill="#b4aa98" stroke="#0e1238" stroke-width="2.5"/><path d="M-22-2a22 22 0 0 1 44 0" fill="none" stroke="#c4baa6" stroke-width="8"/><path d="M-38-10h52l-6-10h-46z" fill="#a49a88" stroke="#0e1238" stroke-width="2"/><path d="M-54 24V2M50 24V8M62 24v-10" stroke="#c4baa6" stroke-width="6" stroke-linecap="round"/><ellipse cx="0" cy="34" rx="44" ry="7" fill="#2f5a9a" opacity=".85"/><circle cx="-28" cy="-6" r="4" fill="#346a42"/><circle cx="30" cy="4" r="4" fill="#2a5a3a"/></g>`;
}
function basin(x, y, w) {
  return `<rect x="${x - w / 2}" y="${y - 12}" width="${w}" height="24" rx="12" fill="#2f5a9a" stroke="#c8c0ae" stroke-width="4"/><path d="M${x - w / 2 + 14} ${y}h${w - 28}" stroke="#8fc0f0" stroke-width="2" stroke-dasharray="8 10" opacity=".7"/><circle cx="${x}" cy="${y}" r="7" fill="#ddd6c6" stroke="#0e1238" stroke-width="2"/><path d="M${x + 4} ${y - 4}l6-10" stroke="#f2bd3f" stroke-width="2.4"/>`;
}
function gloriette(x, y) {
  // on its hill: a long colonnade, its arches lit, the eagle over the middle
  let s = `<rect x="${x - 50}" y="${y - 9}" width="100" height="18" rx="3" fill="#e8e0cc" stroke="#0e1238" stroke-width="2.5"/>`;
  for (let i = 0; i < 9; i++) s += `<rect x="${x - 44 + i * 10.5}" y="${y - 4}" width="6" height="8" rx="3" fill="#ffd27a" opacity=".85"/>`;
  return s + `<rect x="${x - 12}" y="${y - 15}" width="24" height="8" fill="#e8e0cc" stroke="#0e1238" stroke-width="2"/><path d="M${x - 6} ${y - 17}l6-5 6 5" stroke="#f2bd3f" stroke-width="2.4" fill="none"/>`;
}
function yellowPalace(x, y, w, h) {
  // Schonbrunn from above: the long yellow wings round the court of honour, the grey-green roof
  let s = `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3" fill="#c8a040" stroke="#0e1238" stroke-width="2.5"/><rect x="${-w / 2 + 8}" y="${-h / 2 + 6}" width="${w - 16}" height="${h / 2 - 8}" rx="2" fill="#5a7a74"/>`;
  s += `<rect x="${-w / 2 + 22}" y="${-2}" width="${w - 44}" height="${h / 2 - 4}" rx="2" fill="#2a2f6c" opacity=".8"/>`;
  return s + windows(-w / 2 + 6, w / 2 - 8, h / 2 - 7, 10, 0.85) + "</g>";
}
function glassHouse(x, y, w) {
  return `<g transform="translate(${x} ${y})"><rect x="${-w / 2}" y="-13" width="${w}" height="26" rx="3" fill="#c8a040" stroke="#0e1238" stroke-width="2.5"/><rect x="${-w / 2 + 5}" y="-8" width="${w - 10}" height="12" rx="2" fill="#ffcf86" opacity=".8"/>${Array.from({ length: Math.floor(w / 12) }, (_, i) => `<path d="M${-w / 2 + 10 + i * 12}-8v12" stroke="#f0e6c8" stroke-width="1.4"/><circle cx="${-w / 2 + 16 + i * 12}" cy="8" r="2.4" fill="#ffd84a"/>`).join("")}</g>`;
}
function coachHall(x, y) {
  return `<g transform="translate(${x} ${y})"><rect x="-46" y="-15" width="92" height="30" rx="3" fill="#4a3a44" stroke="#0e1238" stroke-width="2.5"/>${windows(-40, 36, -11, 10, 0.8)}<rect x="-20" y="-6" width="40" height="14" rx="5" fill="#f2bd3f" stroke="#0e1238" stroke-width="2"/><circle cx="-12" cy="10" r="4" fill="#9a2234"/><circle cx="12" cy="10" r="4" fill="#9a2234"/></g>`;
}
function cemeteryChurch(x, y) {
  return `<circle cx="${x}" cy="${y}" r="40" fill="#ffcf7a" opacity=".08"/><rect x="${x - 30}" y="${y - 10}" width="60" height="38" rx="3" fill="#2b3680" stroke="#0e1238" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="22" fill="#3f8a74" stroke="#0e1238" stroke-width="3"/><circle cx="${x - 7}" cy="${y - 7}" r="8" fill="#86d6bf" opacity=".5"/><path d="M${x} ${y - 30}v14M${x - 5} ${y - 25}h10" stroke="#f2bd3f" stroke-width="2.6" stroke-linecap="round"/>`;
}
function quartetChairs(x, y) {
  let s = `<circle cx="${x}" cy="${y}" r="16" fill="#ffcf7a" opacity=".16"/><circle cx="${x}" cy="${y}" r="3" fill="#ffd77a"/>`;
  for (let i = 0; i < 4; i++) { const t = Math.PI * (0.15 + i * 0.233), cx = x + Math.cos(t) * 34, cy = y + Math.sin(t) * 26; s += `<rect x="${f(cx - 6)}" y="${f(cy - 6)}" width="12" height="12" rx="2" fill="#6b4a2a" stroke="#0e1238" stroke-width="2"/><path d="M${f(cx - (cx - x) * 0.45 - 5)} ${f(cy - (cy - y) * 0.45)}h10" stroke="#c9cff0" stroke-width="2.4" stroke-linecap="round"/>`; }
  return s;
}

// map 6, the small hours, levels 76 to 90: the Prater and Schonbrunn, every level a place of its own. Along the top, the
// Prater: from the Lusthaus at the end of the chestnut avenue, up the avenue, round the little railway's loop, past the
// ghost train under the big wheel, over the Danube canal to the Augarten's alleys (76 to 80). Over the river and back
// along the middle, through Schonbrunn's park: the emperor's station at Hietzing, the zoo, the obelisk on its grotto,
// the ruin, the Neptune fountain at the foot of the Gloriette's hill (81 to 85). And along the bottom, past the palace
// itself: the coach hall, the orangery, the court theatre, the mirror room, and out to the great cemetery, where the
// Skeleton Quartet's four chairs are set out by the composers' graves (86 to 90). A thin moon going down over it all
function drawSmallHours() {
  const A = MAPS[5].at, ALL = Object.values(A);
  // clear of every stop and of the name under it
  const clearOf = (pad) => (x, y) => ALL.every(([sx, sy]) => Math.hypot(sx - x, sy - y) > pad && !(Math.abs(sx - x) < 120 && y > sy + 40 && y < sy + 100));
  const clear = clearOf(72), RIVER = [[-40, 262], [200, 250], [460, 258], [760, 248], [1060, 258], [1200, 252], [1480, 258]], CANAL = [[1188, -40], [1176, 90], [1192, 200], [1200, 252]];
  const WHEEL = [870, 62], MOON = [600, 36], GLOR = [296, 452], PART = [868, 440], PAL = [868, 548], ORANGE = [584, 586], HALL = [292, 602], CHURCH = [1162, 458];
  const off = (pts, x, y) => Math.min(...pts.slice(1).map(([bx, by], i) => { const [ax, ay] = pts[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); }));
  const open = near([[WHEEL[0], WHEEL[1], 60, 60], [MOON[0], MOON[1], 46, 46], [GLOR[0], GLOR[1], 84, 52], [PART[0], PART[1], 80, 44], [PAL[0], PAL[1], 92, 44], [ORANGE[0], ORANGE[1], 74, 26], [HALL[0], HALL[1], 58, 26],
    [CHURCH[0], CHURCH[1], 44, 44], [1000, 340, 92, 92], [850, 300, 50, 84], [575, 300, 70, 50], [296, 330, 66, 22], [1395, 470, 44, 64], [705, 112, 180, 90], [1288, 150, 170, 150]]);
  // the parks: the Prater's meadows on top, the palace park below the river; trees everywhere there is room
  let s = `<rect x="-200" y="-200" width="1840" height="455" fill="#16304a" opacity=".55"/><rect x="-200" y="258" width="1840" height="600" fill="#1a3a3a" opacity=".45"/>`;
  { const r = rngOf(76); for (let i = 0; i < 520; i++) { const x = -40 + r() * 1520, y = -40 + r() * 720, k = 9 + r() * 7; if (!open(x, y) || !clearOf(78)(x, y) || off(RIVER, x, y) < 26 || off(CANAL, x, y) < 24 || (y > 470 && y < 640 && x > 790 && x < 950)) continue; s += tree(x, y, k, i % 3 ? "#14342e" : "#112c28", "#1e4a3e"); } }
  // the sky: stars along the top, a thin old moon going down
  s += stars(91, 60, [0, -30, 1440, 60], 0.9) + `<circle cx="${MOON[0]}" cy="${MOON[1]}" r="40" fill="#fff2c0" opacity=".06"/><path d="M${MOON[0] + 8} ${MOON[1] - 20}a21 21 0 1 0 0 40 16 16 0 1 1 0-40z" fill="#fff2c0" opacity=".9"/>`;
  // the river between the Prater and the park, the Danube canal between the Prater and the Augarten, bridges over both
  s += water(bend(RIVER, 0.04), 22) + water(bend(CANAL, 0.04), 20) + canalBridge(1300, 254, 64, 90) + canalBridge(1180, 114, 62, 12);
  // the chestnut avenue, from the Lusthaus at its end up to the fair
  s += avenue([170, 168], [940, 44], clearOf(66));
  // the little railway's loop through the woods, its train on it
  s += smallRails(`M548 236C556 40 860 34 868 236`) + littleTrain(700, 82, 0);
  // the big wheel over the fairground, its stalls
  s += bigWheel(WHEEL[0], WHEEL[1], 34) + stalls(1080, 46, 2, -4);
  // the Augarten: its alleys out from the middle, the porcelain works lit at the top
  s += alleyStar(A.augarten[0], A.augarten[1], 74, 150, (x, y) => clearOf(66)(x, y) && off(CANAL, x, y) > 22 && off(RIVER, x, y) > 22 && x < 1432 && y > -20) + whitePalace(1392, 46, 74, 30, 4);
  // the emperor's railway at Hietzing, past his station
  s += rails(`M1462 262Q1376 336 1404 430T1462 650`);
  // the zoo's paddocks round its pavilion, the obelisk on its grotto, the make-believe ruin by its pool
  s += paddocks(1000, 340, 84) + grottoObelisk(850, 312) + brokenArch(575, 296);
  // the Neptune fountain's basin and the hill behind it with the Gloriette along its top
  s += basin(296, 330, 110) + hill(GLOR[0], GLOR[1] + 10, 92, 44, "#1d4a40") + gloriette(GLOR[0], GLOR[1]);
  // the palace, its parterre, its orangery and the hall of its coaches
  s += parterre(PART[0], PART[1], 140, 66) + yellowPalace(PAL[0], PAL[1], 160, 56) + glassHouse(ORANGE[0], ORANGE[1], 128) + coachHall(HALL[0], HALL[1]);
  // the great cemetery: its church with the green dome, rows of graves, the Quartet's chairs set out
  s += cemeteryChurch(CHURCH[0], CHURCH[1]) + graveRows(1396, 470, 2, 3, 0) + cypress(1426, 600) + cypress(1172, 610) + quartetChairs(1392, 612);
  return s;
}

// map 7's own landmarks, small and seen from above: the Hofburg's ballroom and silver table, the Albertina on its
// bastion, the opera's roof with its two winged horses, the fiddler in the park, a concert hall's organ, a galleried
// courtyard, the Golden Hall, a paddle steamer, a castle on its rock, a painted town gate, apricot trees, the blue tower
function hofburg(x, y, rot) {
  // the palace's ballroom, its parquet under three chandeliers, and beside it the silver hall's long table
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-84" y="-32" width="168" height="64" rx="5" fill="#e8dcc0" stroke="#0e1238" stroke-width="3"/><rect x="-74" y="-23" width="104" height="46" rx="3" fill="#a87a48"/>`;
  for (let i = -68; i <= 24; i += 12) s += `<path d="M${i}-23l6 46" stroke="#8a5e34" stroke-width="2" opacity=".7"/>`;
  for (const cx of [-56, -22, 12]) s += `<circle cx="${cx}" r="14" fill="#ffe9a0" opacity=".25"/><circle cx="${cx}" r="6" fill="#fff4c8" stroke="#d9a441" stroke-width="2.2"/>`;
  s += `<rect x="38" y="-23" width="38" height="46" rx="3" fill="#2c4a46"/><rect x="51" y="-18" width="12" height="36" rx="2" fill="#f4f0e4"/>`;
  for (let j = -12; j <= 12; j += 8) s += `<circle cx="57" cy="${j}" r="2.4" fill="#c9d2e6"/>`;
  return s + "</g>";
}
function bastion(x, y, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-80 18L-58-22H58L80 18z" fill="#4a4f86" stroke="#0e1238" stroke-width="3" stroke-linejoin="round"/><rect x="-50" y="-30" width="100" height="30" rx="3" fill="#d8b878" stroke="#0e1238" stroke-width="3"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${-44 + i * 16}" y="-36" width="6" height="8" fill="#f0e6d0" stroke="#0e1238" stroke-width="1.4"/>`).join("")}<rect x="-6" y="-24" width="12" height="14" fill="#ffd77a"/><circle cy="-17" r="14" fill="#ffd77a" opacity=".18"/></g>`;
}
function operaRoof(x, y, rot) {
  const horse = (hx, k) => `<g transform="translate(${hx} -4) scale(${k} 1)"><path d="M-10 6q2-12 12-12l6-6 2 6q4 2 2 8l-6 4h-14z" fill="#7a6a3a" stroke="#0e1238" stroke-width="1.8"/><path d="M-2-6l-10-10 4 12z" fill="#a8925a" stroke="#0e1238" stroke-width="1.4"/></g>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M-82 24L-70-14H70L82 24z" fill="#3e7a6a" stroke="#0e1238" stroke-width="3" stroke-linejoin="round"/><path d="M-70-14H70" stroke="#86d6bf" stroke-width="3" opacity=".6"/>${[-40, 0, 40].map((cx) => `<rect x="${cx - 5}" y="2" width="10" height="12" rx="2" fill="#ffca70" opacity=".8"/>`).join("")}${horse(-56, 1)}${horse(56, -1)}</g>`;
}
function fiddlerPark(x, y) {
  let s = `<ellipse cx="${x}" cy="${y}" rx="84" ry="48" fill="#1d4a3e" opacity=".9"/><ellipse cx="${x + 34}" cy="${y + 12}" rx="34" ry="16" fill="#2f5a9a"/><path d="M${x + 16} ${y + 12}h36" stroke="#8fc0f0" stroke-width="2" stroke-dasharray="8 8" opacity=".6"/>`;
  s += tree(x - 58, y - 18, 12) + tree(x - 40, y + 26, 10) + tree(x + 64, y - 22, 11);
  return s + `<path d="M${x - 30} ${y + 6}a18 18 0 0 1 36 0" fill="none" stroke="#f0ecf8" stroke-width="5"/><circle cx="${x - 12}" cy="${y - 2}" r="7" fill="#f2bd3f" stroke="#0e1238" stroke-width="2"/><circle cx="${x - 12}" cy="${y - 2}" r="18" fill="#ffd77a" opacity=".2"/>`;
}
function concertHall(x, y, rot) {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-64" y="-30" width="128" height="60" rx="4" fill="#2b3680" stroke="#0e1238" stroke-width="3"/><rect x="-54" y="-22" width="108" height="16" rx="2" fill="#e8e0d0" stroke="#0e1238" stroke-width="2"/>`;
  for (let i = -48; i <= 48; i += 8) s += `<rect x="${i - 2}" y="-21" width="4" height="${10 + (Math.abs(i) % 16 ? 3 : 0)}" fill="#c9d2e6"/>`;
  for (let r = 0; r < 3; r++) s += `<path d="M-46 ${4 + r * 8}h92" stroke="#a8323f" stroke-width="5" stroke-dasharray="6 3" opacity=".9"/>`;
  return s + "</g>";
}
function courtyard(x, y, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-56" y="-40" width="112" height="80" rx="4" fill="#b8884a" stroke="#0e1238" stroke-width="3"/><rect x="-36" y="-22" width="72" height="44" rx="2" fill="#5a4a3a"/><rect x="-36" y="-22" width="72" height="44" rx="2" fill="none" stroke="#6b4a2a" stroke-width="5" stroke-dasharray="4 4"/>${[[-26, -12], [22, 10], [-8, 14]].map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="#d84a5e"/>`).join("")}<rect x="40" y="-30" width="10" height="14" fill="#ffca70"/></g>`;
}
function goldenHall(x, y, rot) {
  let s = `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-74" y="-36" width="148" height="72" rx="5" fill="#8a5a24" stroke="#0e1238" stroke-width="3"/><rect x="-62" y="-26" width="124" height="52" rx="3" fill="#f2bd3f"/>`;
  for (let i = -54; i <= 54; i += 12) s += `<path d="M${i}-26v52" stroke="#c08a2c" stroke-width="2.4"/>`;
  return s + `<rect x="-62" y="-26" width="124" height="52" rx="3" fill="#ffe9a0" opacity=".2"/><circle r="30" fill="#ffd77a" opacity=".16"/></g>`;
}
function steamerBoat(x, y, rot, k = 1) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="M-62 0q4-14 20-14h82q22 0 26 14q-4 14-26 14h-82q-16 0-20-14z" fill="#f0ecf8" stroke="#0e1238" stroke-width="3"/><rect x="-36" y="-8" width="60" height="16" rx="3" fill="#2b3680"/>${[-28, -16, -4, 8].map((wx) => `<rect x="${wx}" y="-5" width="7" height="10" fill="#ffd77a"/>`).join("")}<path d="M-14-14a14 10 0 0 1 28 0zM-14 14a14 10 0 0 0 28 0z" fill="#c8323f" stroke="#0e1238" stroke-width="2"/><circle cx="36" r="8" fill="#e8e0d0" stroke="#0e1238" stroke-width="2.5"/><circle cx="36" r="3.4" fill="#2a2440"/></g>`;
}
function rockCastle(x, y) {
  return hill(x, y + 8, 92, 40, "#2a3040") + `<g transform="translate(${x} ${y - 6})"><rect x="-40" y="-14" width="80" height="28" rx="3" fill="#c8c0b0" stroke="#0e1238" stroke-width="3"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${-38 + i * 14}" y="-19" width="7" height="6" fill="#e0d8c8" stroke="#0e1238" stroke-width="1.4"/>`).join("")}<circle cx="28" cy="-2" r="16" fill="#d8d0c0" stroke="#0e1238" stroke-width="3"/><circle cx="28" cy="-2" r="9" fill="#a8434e"/><path d="M28-20l9 4-9 4z" fill="#f2bd3f"/><rect x="-24" y="-4" width="10" height="10" fill="#ffd77a"/><circle cx="-19" cy="1" r="14" fill="#ffd77a" opacity=".18"/></g>`;
}
function townGate(x, y, rot) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-90" y="-10" width="180" height="20" fill="#c89a5a" stroke="#0e1238" stroke-width="3"/><rect x="-26" y="-28" width="52" height="56" rx="3" fill="#e8c890" stroke="#0e1238" stroke-width="3"/><path d="M-30-28h60l-8-12h-44z" fill="#3e7a6a" stroke="#0e1238" stroke-width="2.5" stroke-linejoin="round"/><g transform="rotate(-9)"><circle cy="-4" r="13" fill="#f0e2c8" stroke="#2b5aa0" stroke-width="3"/><path d="M0-4v-9M0-4l6 4" stroke="#2a2440" stroke-width="2.4" stroke-linecap="round"/></g><rect x="-9" y="12" width="18" height="16" rx="8" fill="#ffd77a" opacity=".8"/>${[-70, -50, 50, 70].map((vx) => `<circle cx="${vx}" cy="-12" r="5" fill="#3a7a4e"/><circle cx="${vx + 3}" cy="-9" r="2.4" fill="#7a4a9a"/>`).join("")}</g>`;
}
function apricots(x, y, w, h, rot) {
  const r = rngOf(x * 7 + y); let s = `<g transform="translate(${x} ${y}) rotate(${rot})">`;
  for (let j = 0; j * 28 <= h; j++) for (let i = 0; i * 30 <= w; i++) {
    const tx = -w / 2 + i * 30 + (j % 2) * 14, ty = -h / 2 + j * 28;
    s += `<circle cx="${f(tx)}" cy="${f(ty)}" r="11" fill="#2a5a3a"/><circle cx="${f(tx - 3)}" cy="${f(ty - 4)}" r="5" fill="#3a7a4e"/>`;
    for (let k = 0; k < 3; k++) s += `<circle cx="${f(tx - 6 + r() * 12)}" cy="${f(ty - 6 + r() * 12)}" r="2.6" fill="#ff9a32"/>`;
  }
  return s + "</g>";
}
function blueTower(x, y) {
  return `<g transform="translate(${x} ${y})"><rect x="-44" y="-10" width="70" height="26" rx="3" fill="#e8e4f0" stroke="#0e1238" stroke-width="3"/><circle cx="36" r="17" fill="#5aa0e0" stroke="#0e1238" stroke-width="3"/><circle cx="36" r="11" fill="#f0f4fa"/><circle cx="36" r="6" fill="#3a6ab8"/><path d="M36-6v-12" stroke="#f2bd3f" stroke-width="3"/><circle cx="36" cy="-20" r="3" fill="#f2bd3f"/><circle cx="36" r="30" fill="#bfe3ff" opacity=".12"/></g>`;
}
function ruin(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M-30 10V-8h12v-8h10v8h8V4h10V-12h12v22z" fill="#5a5470" stroke="#0e1238" stroke-width="2.5" stroke-linejoin="round"/><rect x="-14" y="-2" width="6" height="7" fill="#1a1630"/></g>`;
}

// map 7, the last waltz, levels 91 to 105: the city's palaces and concert halls on the night of the last ball, then up
// the Danube. Along the middle: the Hofburg's ballroom under its chandeliers and its silver table, the Albertina's
// palace on the bastion, the opera's roof and its winged horses, the golden fiddler in the park by its pond. Along the
// bottom: the concert house's organ and red seats, Schubert's galleried courtyard, Haydn's house with the parrot's cage,
// the Papageno gate, the Golden Hall all in gold. The Danube runs across the map above the city, a bridge over it at the
// right; along its far bank, the steamer at its quay, the castle on Greifenstein's rock, the painted gate of Krems with
// its crooked clock, the apricot orchards and the blue tower at the water's edge, a castle ruin on the hill above it,
// and the vine hills of the valley over them all
function drawLastWaltz() {
  const { at: A } = MAPS[6], ALL = Object.values(A);
  const clearOf = (pad) => (x, y) => ALL.every(([sx, sy]) => Math.hypot(sx - x, sy - y) > pad && !(Math.abs(sx - x) < 130 && y > sy + 40 && y < sy + 100));
  const R = (id, dx, dy) => [A[id][0] + dx, A[id][1] + dy];
  // one landmark in each gap between two stops, over the road: the Hofburg (91, 92), the Albertina (93), the opera (94),
  // the park (95); the concert house (96), Schubert's courtyard (97), the theatre of the Papageno gate (98, 99), the Golden
  // Hall (100); along the river the steamer, the castle, the gate, the orchards, the tower and the ruin above it
  const HOF = [986, 292], ALB = [740, 288], OPE = [490, 300], PARK = [258, 296], CON = [310, 470], SCH = [600, 478], PAP = [868, 478], GOLD = [1148, 472];
  const BOAT = [1166, 240], CASTLE = [1140, 60], GATE = [861, 70], ORCH = [576, 58], TOWER = [300, 262], RUIN = [270, 88];
  const RIVER = "M-60 268C120 238 300 280 520 254S880 232 1060 258S1330 262 1500 236", BRIDGE = [1264, 252];
  const city = near([[HOF[0], HOF[1], 100, 46], [ALB[0], ALB[1], 96, 50], [OPE[0], OPE[1], 100, 48], [PARK[0], PARK[1], 96, 58], [CON[0], CON[1], 84, 46],
    [SCH[0], SCH[1], 72, 54], [PAP[0], PAP[1], 78, 54], [GOLD[0], GOLD[1], 92, 50], [BRIDGE[0], BRIDGE[1], 40, 70]]);
  // the city below the river: its blocks, clear of every stop, its name and the landmarks
  let s = blocks(97, 420, (x, y) => y > 290 && city(x, y) && clearOf(82)(x, y), ["#1d2360", "#222a68", "#191f50"], 0.26);
  // the valley above it: the sky, stars, the vine hills along the top, a few trees between the stops
  s += stars(105, 56, [0, -30, 1440, 70], 0.85);
  for (const [hx, hy, rx, ry, c] of [[60, 40, 220, 80, "#1a3a40"], [330, 26, 200, 70, "#1c4044"], [600, 50, 190, 70, "#1a3a40"], [880, 30, 210, 74, "#1c4044"], [1170, 44, 200, 70, "#1a3a40"], [1420, 30, 160, 64, "#1c4044"]]) s += hill(hx, hy, rx, ry, c);
  s += vineRows(560, 70, 150, 56, -6) + vineRows(860, 50, 140, 44, 5) + vineRows(268, 54, 130, 42, 4);
  // the Danube, the bridge over it at the right, the steamer at its quay
  s += water(RIVER, 46, 0.85) + canalBridge(BRIDGE[0], BRIDGE[1], 96, -81) + steamerBoat(BOAT[0], BOAT[1], -3, 0.72);
  // up the river: the castle on its rock, the painted gate, the orchards, the blue tower, the ruin above it
  s += rockCastle(CASTLE[0], CASTLE[1]) + townGate(GATE[0], GATE[1], 4) + apricots(ORCH[0], ORCH[1], 110, 64, -4) + blueTower(TOWER[0], TOWER[1]) + hill(RUIN[0], RUIN[1] + 8, 60, 26, "#26303e") + ruin(RUIN[0], RUIN[1]);
  const trees = rngOf(41);
  for (let i = 0; i < 70; i++) { const x = trees() * 1440, y = 70 + trees() * 150; if (clearOf(84)(x, y) && Math.hypot(x - CASTLE[0], y - CASTLE[1]) > 110 && Math.hypot(x - GATE[0], y - GATE[1]) > 100 && Math.hypot(x - ORCH[0], y - ORCH[1]) > 80 && Math.hypot(x - TOWER[0], y - TOWER[1]) > 60 && Math.abs(x - BOAT[0]) > 70) s += tree(x, y, 8 + trees() * 5, "#173f38", "#24584a"); }
  // the city's landmarks, each by its stop
  s += hofburg(HOF[0], HOF[1], -3) + bastion(ALB[0], ALB[1], -4) + operaRoof(OPE[0], OPE[1], 3) + fiddlerPark(PARK[0], PARK[1]);
  s += concertHall(CON[0], CON[1], -3) + courtyard(SCH[0], SCH[1], 5) + theatreHouse(PAP[0], PAP[1], 4) + goldenHall(GOLD[0], GOLD[1], -2);
  return s;
}

// map 8's landmarks, small, with a lit window or two
function minstrelRuin(x, y) {
  return hill(x, y + 10, 70, 26, "#26303e") + ruin(x, y) + `<g transform="translate(${x + 34} ${y - 22})"><path d="M0 0v-14l9-3v14" stroke="#fff4dc" stroke-width="2.4" fill="none"/><circle cx="-2.4" cy="0" r="3.2" fill="#fff4dc"/><circle cx="6.6" cy="-3" r="3.2" fill="#fff4dc"/></g>`;
}
function terraceChurch(x, y) {
  return vineRows(x, y + 6, 150, 50, -4) + `<g transform="translate(${x + 58} ${y - 18})"><rect x="-22" y="-10" width="40" height="20" rx="2" fill="#d8ccb4" stroke="#0e1238" stroke-width="2.5"/><rect x="12" y="-18" width="14" height="30" rx="2" fill="#e8e0cc" stroke="#0e1238" stroke-width="2.5"/><path d="M10-18l9-12 9 12z" fill="#6a4040" stroke="#0e1238" stroke-width="2"/><rect x="16" y="-10" width="6" height="7" fill="#ffca70"/></g>`;
}
function bucketHill(x, y) {
  let s = hill(x, y + 12, 86, 34, "#22463e") + vineRows(x, y + 14, 120, 30, 3);
  for (const [n, yy] of [[4, 8], [3, -4], [2, -16], [1, -28]]) for (let i = 0; i < n; i++) { const bx = x - n * 7 + i * 14; s += `<path d="M${bx} ${y + yy}h12l-2 11h-8z" fill="#9a6a38" stroke="#0e1238" stroke-width="1.8"/>`; }
  return s + `<path d="M${x + 1} ${y - 28}v-14" stroke="#2a2230" stroke-width="2"/><path d="M${x + 1} ${y - 42}h11l-3 4 3 4h-11z" fill="#b8323c"/>`;
}
function cableFerry(x, y) {
  return `<path d="M${x - 20} ${y - 42}L${x + 26} ${y + 40}" stroke="#c8ccd8" stroke-width="2" opacity=".9"/><circle cx="${x - 20}" cy="${y - 42}" r="5" fill="#6a4a30" stroke="#0e1238" stroke-width="2"/><circle cx="${x + 26}" cy="${y + 40}" r="5" fill="#6a4a30" stroke="#0e1238" stroke-width="2"/><g transform="translate(${x} ${y - 6}) rotate(-28)"><rect x="-20" y="-9" width="40" height="18" rx="5" fill="#7a4a2a" stroke="#0e1238" stroke-width="2.5"/><rect x="-8" y="-6" width="16" height="12" fill="#d8c8a8"/><rect x="-4" y="-3" width="5" height="5" fill="#ffca70"/></g>`;
}
function robberCastle(x, y) {
  return `<path d="M${x - 120} ${y + 26}l40-22 30 6 30-22h40l26 18 24-8 30 28z" fill="#2a3040" stroke="#0e1238" stroke-width="3"/><g transform="translate(${x} ${y})"><rect x="-70" y="-8" width="140" height="16" fill="#b0a898" stroke="#0e1238" stroke-width="2.5"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${-68 + i * 16}" y="-14" width="8" height="7" fill="#c8c0b0" stroke="#0e1238" stroke-width="1.6"/>`).join("")}<rect x="-34" y="-40" width="24" height="34" fill="#a8a090" stroke="#0e1238" stroke-width="2.5"/><rect x="18" y="-30" width="18" height="24" fill="#9a9284" stroke="#0e1238" stroke-width="2.5"/><rect x="-27" y="-32" width="8" height="10" fill="#ffca70"/><path d="M-22-40v-14" stroke="#2a2230" stroke-width="2"/><path d="M-22-54h12l-3 4 3 4h-12z" fill="#c8323a"/><path d="M48 2l44 -8" stroke="#fff4dc" stroke-width="6"/><path d="M48 2l44 -8" stroke="#c8323a" stroke-width="6" stroke-dasharray="6 6"/></g>`;
}
function longAbbey(x, y) {
  return `<g transform="translate(${x} ${y}) rotate(-2)"><rect x="-96" y="-14" width="192" height="28" rx="3" fill="#e8bc52" stroke="#0e1238" stroke-width="3"/><path d="M-96 0h192" stroke="#c89a3a" stroke-width="2"/>${windows(-90, 86, -9, 10)}${windows(-90, 86, 3, 10)}<circle cx="0" cy="0" r="16" fill="#4a8a78" stroke="#0e1238" stroke-width="3"/><circle cx="-4" cy="-4" r="6" fill="#86d6bf" opacity=".6"/><circle cx="-26" cy="-16" r="9" fill="#4a8a78" stroke="#0e1238" stroke-width="2.5"/><circle cx="26" cy="-16" r="9" fill="#4a8a78" stroke="#0e1238" stroke-width="2.5"/><circle cx="-26" cy="-16" r="2.6" fill="#f2bd3f"/><circle cx="26" cy="-16" r="2.6" fill="#f2bd3f"/></g>`;
}
function riverTerrace(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M-78 10h156" stroke="#e8e0cc" stroke-width="5"/>${Array.from({ length: 14 }, (_, i) => `<circle cx="${-74 + i * 11.4}" cy="10" r="2.6" fill="#d8d0bc"/>`).join("")}<path d="M10-20l14-8 16 0 14 8 0 16-14 8h-16l-14-8z" fill="#e8d0a0" stroke="#0e1238" stroke-width="2.5"/><circle cx="32" cy="-12" r="8" fill="#4a8a78" stroke="#0e1238" stroke-width="2"/><circle cx="32" cy="-12" r="2.4" fill="#f2bd3f"/><circle cx="-40" cy="-6" r="7" fill="#e8862c"/><circle cx="-22" cy="-6" r="7" fill="#e8862c"/><circle cx="-58" cy="-6" r="7" fill="#e8862c"/></g>`;
}
function prowCastle(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M-70 18q22-34 60-38h56l8 38z" fill="#5c6070" stroke="#0e1238" stroke-width="3"/><rect x="-20" y="-34" width="56" height="20" rx="2" fill="#f2eee4" stroke="#0e1238" stroke-width="2.5"/><path d="M-22-34l30-10 30 10z" fill="#8a3a38" stroke="#0e1238" stroke-width="2"/><rect x="20" y="-52" width="14" height="22" fill="#f2eee4" stroke="#0e1238" stroke-width="2.5"/><path d="M18-52l9-10 9 10z" fill="#b8323c" stroke="#0e1238" stroke-width="2"/><rect x="-12" y="-28" width="5" height="6" fill="#ffca70"/><rect x="0" y="-28" width="5" height="6" fill="#ffca70"/><rect x="24" y="-46" width="5" height="6" fill="#ffca70"/></g>`;
}
function whirlpool(x, y) {
  return `<g transform="translate(${x} ${y})"><ellipse rx="44" ry="14" fill="none" stroke="#8ab8e8" stroke-width="3" opacity=".8"/><ellipse rx="28" ry="9" fill="none" stroke="#b8d8ff" stroke-width="2.6"/><ellipse rx="12" ry="4" fill="#0e1e3a"/><ellipse cx="18" cy="-4" rx="6" ry="4" fill="#8a5a30" stroke="#0e1238" stroke-width="1.6"/><path d="M50-26l14-6 12 14-6 16h-18z" fill="#5c6070" stroke="#0e1238" stroke-width="2.5"/><rect x="58" y="-46" width="12" height="16" fill="#d8d0bc" stroke="#0e1238" stroke-width="2"/><path d="M56-46l8-8 8 8z" fill="#4a4a5a" stroke="#0e1238" stroke-width="1.8"/><path d="M60.5-33q3.5-9 7 0z" fill="#f2bd3f"/></g>`;
}
function tinyTheatre(x, y) {
  return `<g transform="translate(${x} ${y})"><rect x="-34" y="-20" width="68" height="40" rx="3" fill="#d8c0a0" stroke="#0e1238" stroke-width="3"/><path d="M-38-20l38-16 38 16z" fill="#6a3a3a" stroke="#0e1238" stroke-width="2.5"/><path d="M-20 20v-18a20 16 0 0 1 40 0v18z" fill="#1a1020"/><path d="M-20 20v-18q8 2 12 18zM20 20v-18q-8 2-12 18z" fill="#b8323c"/><circle cx="0" cy="-26" r="3" fill="#f2bd3f"/><path d="M-18 16h36" stroke="#ffca70" stroke-width="2.4" stroke-dasharray="2 4"/></g>`;
}
function trinityColumn(x, y) {
  let s = `<g transform="translate(${x} ${y})"><rect x="-62" y="-24" width="124" height="48" rx="4" fill="#3a3c5a" stroke="#0e1238" stroke-width="3"/><path d="M-62-24h124M-62 24h124" stroke="#8a8680" stroke-width="2"/>${windows(-56, 54, -20, 9)}<rect x="-14" y="-4" width="28" height="22" rx="2" fill="#ece6d6" stroke="#0e1238" stroke-width="2"/><rect x="-5" y="-44" width="10" height="44" fill="#f4f0e4" stroke="#0e1238" stroke-width="2"/>`;
  for (const [dx, dy] of [[-6, -14], [6, -24], [-6, -34]]) s += `<circle cx="${dx}" cy="${dy}" r="6" fill="#ffffff" stroke="#0e1238" stroke-width="1.4"/>`;
  s += `<circle cx="0" cy="-52" r="7" fill="#f2bd3f" stroke="#0e1238" stroke-width="1.6"/>`;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; s += `<path d="M${f(Math.cos(a) * 9)} ${f(-52 + Math.sin(a) * 9)}L${f(Math.cos(a) * 14)} ${f(-52 + Math.sin(a) * 14)}" stroke="#f2bd3f" stroke-width="2"/>`; }
  return s + "</g>";
}
function grottoHill(x, y) {
  return hill(x, y + 6, 84, 34, "#2e2a44") + smallRails(`M${x - 140} ${y + 40}Q${x - 70} ${y + 30} ${x - 18} ${y + 8}`) + littleTrain(x - 70, y + 30, -14) + `<g transform="translate(${x + 8} ${y - 4})"><path d="M-22 14v-10a22 20 0 0 1 44 0v10z" fill="#0a0814" stroke="#8a7aa0" stroke-width="3.4"/><circle cx="-8" cy="4" r="3" fill="#ff5a6a"/><circle cx="4" cy="-2" r="3" fill="#5aff9a"/><circle cx="10" cy="8" r="3" fill="#6a8aff"/></g>`;
}
function organAbbey(x, y) {
  let s = `<g transform="translate(${x} ${y})"><rect x="-74" y="-18" width="148" height="36" rx="3" fill="#e8dcc4" stroke="#0e1238" stroke-width="3"/>${windows(-68, 0, -12, 10)}<rect x="10" y="-40" width="56" height="44" rx="3" fill="#3a2418" stroke="#0e1238" stroke-width="2.5"/>`;
  for (let i = 0; i < 9; i++) { const h = 14 + Math.abs(4 - i) * -2 + 12; s += `<rect x="${14 + i * 5.6}" y="${-2 - h}" width="4" height="${h}" rx="1.5" fill="${i % 2 ? "#c8ccd8" : "#e2e6f2"}"/>`; }
  return s + `<path d="M10-40h56" stroke="#f2bd3f" stroke-width="3"/><circle cx="38" cy="-46" r="4" fill="#f2bd3f"/><circle cx="-50" cy="-24" r="9" fill="#9a3a3a" stroke="#0e1238" stroke-width="2"/></g>`;
}
function potteryJug(x, y) {
  return `<g transform="translate(${x} ${y})"><path d="M-12 26q-12-16 2-28l2-8h16l2 8q14 12 2 28z" fill="#f2eee4" stroke="#0e1238" stroke-width="2.5"/><path d="M-18 6h36M-18 14h36M-14 21h28" stroke="#2f8a5a" stroke-width="3.4"/><path d="M14 0q12 4 4 16" stroke="#2f8a5a" stroke-width="3" fill="none"/><circle cx="-44" cy="10" r="10" fill="#f2eee4" stroke="#0e1238" stroke-width="2"/><circle cx="-44" cy="10" r="6" fill="none" stroke="#2f8a5a" stroke-width="2"/><circle cx="44" cy="14" r="9" fill="#f2eee4" stroke="#0e1238" stroke-width="2"/><circle cx="44" cy="14" r="5" fill="none" stroke="#2f8a5a" stroke-width="2"/></g>`;
}
function islandCastle(x, y) {
  return `<path d="M${x - 130} ${y + 34}L${x - 30} ${y + 6}" stroke="#8a6a48" stroke-width="7"/><path d="M${x - 130} ${y + 34}L${x - 30} ${y + 6}" stroke="#5a4430" stroke-width="7" stroke-dasharray="2 8"/><g transform="translate(${x} ${y})"><ellipse cx="0" cy="8" rx="44" ry="16" fill="#3a3e4a" stroke="#0e1238" stroke-width="3"/><rect x="-24" y="-16" width="44" height="22" rx="2" fill="#f2eee4" stroke="#0e1238" stroke-width="2.5"/><path d="M-26-16l24-10 24 10z" fill="#4a4a5a" stroke="#0e1238" stroke-width="2"/><rect x="-36" y="-30" width="13" height="36" fill="#f2eee4" stroke="#0e1238" stroke-width="2.5"/><path d="M-38-29q8.5-18 17 0z" fill="#3a4a6a" stroke="#0e1238" stroke-width="2"/><circle cx="-29.5" cy="-18" r="3.4" fill="#f6f2e6"/><rect x="-12" y="-10" width="5" height="6" fill="#ffca70"/><rect x="2" y="-10" width="5" height="6" fill="#ffca70"/></g>`;
}

// map 8, down the Danube, levels 106 to 120: the river across the top of the map, the Wachau's vine hills along its far
// bank (the minstrel's ruin, the terraces and their church, the thousand-bucket hill, the cable ferry, Aggstein on its
// ridge); a bridge at the right, and along its near bank Melk's long yellow abbey, its terrace and pavilion, the white
// castle on its prow of rock, the whirlpool and its bell, Grein's tiny theatre; along the bottom Linz's square and its
// column, the tram and the dragon train up the hill, St. Florian's organ, the pottery town's jug, and the lake at the
// bottom right with its castle on an island and the long bridge out to it
function drawDanube() {
  const { at: A } = MAPS[7], ALL = Object.values(A);
  const clearOf = (pad) => (x, y) => ALL.every(([sx, sy]) => Math.hypot(sx - x, sy - y) > pad && !(Math.abs(sx - x) < 130 && y > sy + 40 && y < sy + 100));
  const RUIN = [290, 60], TERR = [556, 56], BUCK = [826, 56], AGG = [1110, 58], FERRY = [1112, 252];
  const MELK = [1153, 292], TERRACE = [878, 296], PROW = [603, 292], WHIRL = [330, 252], THEATRE = [326, 300];
  const COL = [290, 452], GROT = [574, 452], ORG = [850, 460], JUG = [1138, 450], ISLE = [1400, 610];
  const RIVER = "M-60 252C160 228 340 274 560 250S900 230 1080 256S1330 264 1500 242", BRIDGE = [1272, 252];
  const LAKE = "M860 700C900 610 1040 590 1180 600S1420 580 1500 620V700z";
  const land = near([[MELK[0], MELK[1], 120, 40], [TERRACE[0], TERRACE[1], 90, 40], [PROW[0], PROW[1], 80, 50], [THEATRE[0], THEATRE[1], 50, 40], [COL[0], COL[1], 76, 60], [GROT[0], GROT[1], 160, 54], [ORG[0], ORG[1], 84, 56], [JUG[0], JUG[1], 64, 40], [BRIDGE[0], BRIDGE[1], 40, 70]]);
  // the towns along the near bank and down to Linz, clear of every stop and landmark, off the river and the lake
  let s = blocks(108, 360, (x, y) => y > 286 && y < 600 && land(x, y) && clearOf(82)(x, y) && !(x > 880 && y > 580), ["#1d2360", "#222a68", "#191f50"], 0.26);
  // the sky over the Wachau, its vine hills, the river, the bridge, the lake
  s += stars(118, 60, [0, -30, 1440, 70], 0.85);
  for (const [hx, hy, rx, ry, c] of [[40, 36, 200, 76, "#1a3a40"], [300, 22, 190, 66, "#1c4044"], [600, 40, 200, 70, "#1a3a40"], [900, 26, 200, 70, "#1c4044"], [1180, 40, 200, 70, "#1a3a40"], [1420, 30, 160, 64, "#1c4044"]]) s += hill(hx, hy, rx, ry, c);
  s += hill(1420, 430, 90, 70, "#1e2a3e") + `<path d="M1384 400l36-50 36 50-36 10z" fill="#e8eef8" opacity=".55"/>`;
  s += water(RIVER, 46, 0.85) + canalBridge(BRIDGE[0], BRIDGE[1], 96, -80) + `<path d="${LAKE}" fill="#1f3f72" opacity=".9"/><path d="M940 650q120-20 240-6t260-10" stroke="#5a8ac8" stroke-width="3" stroke-dasharray="26 34" fill="none" opacity=".5"/>`;
  // the far bank's landmarks, the ferry and the whirlpool on the river
  s += minstrelRuin(RUIN[0], RUIN[1]) + terraceChurch(TERR[0], TERR[1]) + bucketHill(BUCK[0], BUCK[1]) + robberCastle(AGG[0], AGG[1]) + cableFerry(FERRY[0], FERRY[1]) + whirlpool(WHIRL[0], WHIRL[1]);
  const trees = rngOf(43);
  for (let i = 0; i < 60; i++) { const x = trees() * 1440, y = 70 + trees() * 140; if (clearOf(84)(x, y) && [RUIN, TERR, BUCK, AGG].every(([lx, ly]) => Math.hypot(x - lx, y - ly) > 96)) s += tree(x, y, 8 + trees() * 6, "#1a4a3c"); }
  // the near bank and the bottom: the abbey, the terrace, the prow, the theatre; the column, the hill, the organ, the jug, the castle
  s += longAbbey(MELK[0], MELK[1]) + riverTerrace(TERRACE[0], TERRACE[1]) + prowCastle(PROW[0], PROW[1]) + tinyTheatre(THEATRE[0], THEATRE[1]);
  s += trinityColumn(COL[0], COL[1]) + grottoHill(GROT[0], GROT[1]) + organAbbey(ORG[0], ORG[1]) + potteryJug(JUG[0], JUG[1]) + islandCastle(ISLE[0], ISLE[1]);
  return s;
}

/* ------------------------------------------------------------------------------------------- one map -- */
// the whole drawing of map p as he stands on it: the road, its lamps, the weather, the stops, the hat; pre keeps the
// ids of a second copy (the page turning away) apart from the first
export function drawMap(p, ctx) {
  const { r, sel, levels, settings, pre = "", lamps = true } = ctx, M = MAPS[p], stops = stopsOf(p, levels), mains = stops.filter((st) => st.L);
  // the stop he stands on: the level picked, or the place whose rim holds it (a place with two stops lights only the one)
  const selSt = stops.find((st) => st.L && (st.n === sel || st.again.some((l) => l.n === sel))) || null;
  const [s0, s1, s2, out] = M.sky;
  const top = ctx.slice ? ROOM : 0;
  let s = `<svg class="street m${p + 1}" viewBox="0 ${-top} 1440 ${640 + top}" style="aspect-ratio: 1440 / ${640 + top}" preserveAspectRatio="xMidYMid ${ctx.slice ? "slice" : "meet"}"><defs><radialGradient id="${pre}mg" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="${s0}"/><stop offset=".7" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></radialGradient><radialGradient id="${pre}ml"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient><radialGradient id="${pre}fg"><stop offset="0" stop-color="#d4d9f6" stop-opacity=".34"/><stop offset=".6" stop-color="#c9cff0" stop-opacity=".14"/><stop offset="1" stop-color="#c9cff0" stop-opacity="0"/></radialGradient></defs><rect x="-900" y="-500" width="3240" height="1640" fill="${out}"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#${pre}mg)"/>`;
  s += bgOf(p);
  // the road: all of it, dotted; what he has walked of it, in gold; past the levels made, only a faint track
  const pts = mains.map((st) => [st.x, st.y]), walked = Math.max(1, mains.filter((st) => st.n <= r.reached).length);
  s += `<path d="${bend(pts)}" fill="none" stroke="#080a24" stroke-width="13" stroke-linecap="round"/><path d="${bend(pts)}" fill="none" stroke="#5a64a8" stroke-width="5" stroke-dasharray="3 15" stroke-linecap="round"/><path d="${bend(pts.slice(0, walked))}" fill="none" stroke="#f2b632" stroke-width="7" stroke-linecap="round"/>`;
  const coming = stops.filter((st) => !st.L);
  if (coming.length && pts.length) { const tr = [pts[pts.length - 1], ...coming.map((st) => [st.x, st.y])]; s += `<path d="${bend(tr)}" fill="none" stroke="#080a24" stroke-width="9" stroke-linecap="round" opacity=".6"/><path d="${bend(tr)}" fill="none" stroke="#3a4380" stroke-width="4" stroke-dasharray="3 13" stroke-linecap="round"/>`; }
  if (!M.first && lamps) s += lampsAlong(pts, stops, mains.filter((st) => st.n <= r.reached).length, pre);
  if (!M.first) for (const st of stops) if (st.L && st.L.weather) s += weather(st.L.weather, st.x, st.y, st.n, pre);
  for (const st of stops) s += st.L ? stopOf(st, { r, sel, here: st === selSt, settings, pre }) : comingOf(st);
  if (p === 0) s += stopMarks(r, sel, pre);                         // the five boss stops (boss-stops.js)
  if (coming.length) { const xs = coming.map((st) => st.x), ys = coming.map((st) => st.y); s += `<text class="cm" x="${f((Math.min(...xs) + Math.max(...xs)) / 2)}" y="${Math.min(...ys) - 58}" text-anchor="middle">Levels ${coming[0].n} to ${coming[coming.length - 1].n}: coming</text>`; }
  const bs = p === 0 && isStop(sel) ? stopAt(sel) : null;
  const hat = bs ? { x: bs.at[0], y: bs.at[1] - 6 } : selSt || mains[mains.length - 1];
  if (hat && !ctx.noHat) s += `<g id="${pre}map-hat" transform="translate(${hat.x} ${hat.y - 62})"><g class="bobhat">${HAT}</g></g>`;
  return s + "</svg>";
}
const BG = {};
const bgOf = (p) => (BG[p] ??= MAPS[p].draw());

// a stop as the first map draws it (stage 2c): the lamp's glow, the place in a round window, its name, its number,
// a tick once won, the boss or recruitment beside it; the place's later levels on this map along its rim
function stopOf(st, { r, sel, here, settings, pre }) {
  const { n, L, id, x, y, again } = st, open = n <= r.reached, won = r.won.includes(n), isSel = n === sel;
  const nm = ((settings[id] || { name: id }).name || id).replace(/^The /, ""), R = here ? 56 : 47;
  let s = `<g class="pl ${open ? "open" : "lit"} ${isSel ? "sel" : ""}" data-n="${open ? n : ""}" ${open ? 'data-nav="pick"' : ""} ${isSel ? "data-first" : ""} transform="translate(${x} ${y})">`;
  s += `<circle r="${open ? 112 : 78}" fill="url(#${pre}ml)" opacity="${open ? 1 : 0.5}"/>`;
  s += `<circle r="${R + 5}" fill="#080a24"/><circle r="${R}" fill="${open ? "#2c3a8a" : "#222a60"}" stroke="${here ? "#ffe9b0" : open ? "#d9a441" : "#7a6a4a"}" stroke-width="${here ? 6 : 4}"/><g transform="scale(${(R * 1.5) / 100}) translate(-50 -52)" opacity="${open ? 1 : 0.72}"><clipPath id="${pre}cp${n}"><circle cx="50" cy="52" r="64"/></clipPath><g clip-path="url(#${pre}cp${n})">${PLACE[id] || ""}</g></g>`;
  s += `<g transform="translate(0 ${R + 20})"><text class="nm" y="4" text-anchor="middle">${esc(nm.charAt(0).toUpperCase() + nm.slice(1))}</text></g>`;
  s += `<circle cx="${-R * 0.78}" cy="${-R * 0.72}" r="17" fill="${open ? "#f2b632" : "#5a4a2a"}" stroke="#080a24" stroke-width="3"/><text class="no" x="${-R * 0.78}" y="${-R * 0.72 + 7}" text-anchor="middle">${n}</text>`;
  if (won) s += `<g transform="translate(${R * 0.78} ${-R * 0.7})"><circle r="16" fill="#1f9a58" stroke="#080a24" stroke-width="3"/><path d="M-7 0l5 6 9-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  if (L.boss) s += `<g transform="translate(${-R * 0.8} ${R * 0.66})"><circle r="17" fill="#a81c2c" stroke="#080a24" stroke-width="3"/><path d="M-8 6a8 9 0 0 1 16 0l2 4h-20zM-2-6a2 2 0 0 1 4 0" fill="#ffe08a"/></g>`;
  if (L.recruit) s += `<g transform="translate(${-R * 0.8} ${R * 0.66})"><circle r="16" fill="#2fae6a" stroke="#080a24" stroke-width="3"/><path d="M-6 7L6-7M2-9l6 6M-8 3l6 6" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></g>`;
  s += "</g>";
  again.forEach((l, k) => { const on = l.n <= r.reached, a = RIM[k % RIM.length] * (Math.PI / 180), px = x + Math.cos(a) * (R + 9), py = y + Math.sin(a) * (R + 9), me = l.n === sel, done = r.won.includes(l.n); s += `<g class="lv ${on ? "open" : "dark"} ${me ? "sel" : ""}" data-n="${on ? l.n : ""}" ${on ? 'data-nav="pick"' : ""} ${me ? "data-first" : ""} transform="translate(${f(px)} ${f(py)})"><circle r="${me ? 23 : 19}" fill="#080a24"/><circle class="disc" r="${me ? 20 : 16}" fill="${!on ? "#2c3468" : l.boss ? "#c8323f" : done ? "#1f9a58" : "#d9a6ff"}" stroke="${me ? "#ffe9b0" : on ? "#ffffff66" : "#4a5494"}" stroke-width="${me ? 4 : 2}"/><text class="no" y="7" text-anchor="middle" fill="${on ? "#fff" : "#8a92c8"}">${l.n}</text></g>`; });
  return s;
}
// where a place's later levels sit on its rim (degrees, clockwise from the right): far enough apart that no lamp covers
// another, clear of the name below
const RIM = [-12, 38, -62, 88];
// a level still to come: a dim stop, its number, no place yet
function comingOf({ n, x, y }) {
  return `<g class="pl coming dark" data-n="" transform="translate(${x} ${y})"><circle r="35" fill="#080a24" opacity=".8"/><circle r="30" fill="#161a40" stroke="#2c3468" stroke-width="3" stroke-dasharray="5 5"/><circle r="9" fill="#ffcf7a" opacity=".12"/><circle cx="-22" cy="-22" r="14" fill="#3a3420" stroke="#080a24" stroke-width="2.5"/><text class="no" x="-22" y="-16.5" text-anchor="middle">${n}</text></g>`;
}
// street lamps along the road, lit as far as he has walked
function lampsAlong(pts, stops, walked, pre) {
  let s = "", side = 1;
  const clear = (x, y) => stops.every((st) => Math.hypot(st.x - x, st.y - y) > 78 && !(Math.abs(st.x - x) < 120 && y > st.y + 40 && y < st.y + 96));
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(len / 70)), lit = i < walked;
    for (let j = 1; j < k; j++) {
      const t = j / k, [x, y] = onBend(a, b, t), [x2, y2] = onBend(a, b, Math.min(1, t + 0.02)), d = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / d, ny = (x2 - x) / d;
      side = -side; const lx = x + nx * 15 * side, ly = y + ny * 15 * side;
      if (!clear(lx, ly)) continue;
      s += `<g class="lamp${lit ? " on" : ""}" transform="translate(${f(lx)} ${f(ly)})">${lit ? `<circle r="18" fill="url(#${pre}ml)"/>` : ""}<path d="M0 3V-9" stroke="#080a24" stroke-width="3.4" stroke-linecap="round"/><circle cy="-11" r="3.6" fill="${lit ? "#ffd77a" : "#3a4070"}" stroke="#080a24" stroke-width="1.6"/></g>`;
    }
  }
  return s;
}

/* ------------------------------------------------------------------------------------------ the screen -- */
// the street map's screen, on the sheet of the map screen: the tabs, the map (on a phone it scrolls sideways), the
// page turned when a new map is reached. U is the campaign's screens (mapSel, okMap, paintMap).
export function createStreetMaps(X, U) {
  const { CONFIG, sfx } = X, $ = (id) => document.getElementById(id), run = () => X.run();
  const SIDEWAYS = typeof matchMedia === "function" ? matchMedia(SIDEWAYS_Q) : null, sideways = () => !!SIDEWAYS?.matches;
  // the phone turned (or the window made narrow) while the map is open: drawn again for the new shape
  SIDEWAYS?.addEventListener?.("change", () => { if ($("map")?.matches(".show.streets")) U.paintMap(); });
  const made = (p) => CONFIG.levels.some((l) => mapOf(l.n) === p);
  const lastN = () => Math.max(...CONFIG.levels.map((l) => l.n));
  const ctxOf = (r, sel, extra = {}) => ({ r, sel, levels: CONFIG.levels, settings: X.settings() || {}, slice: sideways(), ...extra });
  // the map he has reached the most of, as far as it shows; an old run that never said starts from its last level's map
  const seenOf = (r) => (Number.isInteger(r.mapPage) ? r.mapPage : mapOf(Math.max(1, r.reached - 1)));

  function paint() {
    const r = run(), sel = U.mapSel, p = isStop(sel) ? 0 : mapOf(sel), sheet = $("map-sheet");
    let scroll = sheet.querySelector(":scope > .mp-scroll"), tabs = sheet.querySelector(":scope > .mp-tabs");
    if (!scroll || !tabs) { sheet.innerHTML = `<div class="mp-tabs" role="tablist" aria-label="Maps"></div><div class="mp-scroll"></div>`; scroll = sheet.querySelector(".mp-scroll"); tabs = sheet.querySelector(".mp-tabs"); }
    const samePage = scroll.dataset.page === String(p), keep = scroll.scrollLeft;
    if (!samePage) sheet.querySelectorAll(":scope > .mp-leaf, :scope > .mp-chapter").forEach((el) => el.remove());   // a turn still showing belongs to the map he left
    const top = mapOf(r.reached);
    tabs.innerHTML = `<span class="mp-mapname"><small>Map ${p + 1}</small>${esc(MAPS[p].name)}</span>` + MAPS.map((M, k) => { const [a, b] = rangeOf(k), open = k <= top && made(k); return `<button type="button" class="mp-tab ${k === p ? "on" : ""} ${open ? "" : "locked"}" data-page="${k}" role="tab" aria-selected="${k === p}" ${open ? "" : "disabled"} title="${esc(M.name)}${open ? "" : ": not reached yet"}">${open ? "" : LOCK}<b>${a} to ${b}</b></button>`; }).join("");
    scroll.innerHTML = drawMap(p, ctxOf(r, sel));
    scroll.dataset.page = p;
    for (const g of scroll.querySelectorAll(".pl.open, .lv.open, .bs.open")) { const n = +g.dataset.n; g.addEventListener("click", () => { if (n === U.mapSel) U.okMap(); else { U.mapSel = n; sfx.tick(); U.paintMap(); } }); g.addEventListener("navpick", () => { if (n !== U.mapSel) { U.mapSel = n; U.paintMap(); } }); g.addEventListener("navpress", () => { U.mapSel = n; U.okMap(); }); }
    for (const b of tabs.querySelectorAll(".mp-tab:not([disabled])")) b.onclick = () => turnTo(+b.dataset.page);
    // on a phone, the map is wider than the screen: it stays where he left it, or comes to the stop he is on
    if (samePage) { scroll.scrollLeft = keep; toHat(scroll); } else centre(scroll);
    // a new map reached: the page turns to it
    const seen = seenOf(r);
    if (p > seen) { r.mapPage = p; X.saveRun(); turn(p - 1, p, r); } else if (r.mapPage !== Math.max(seen, p)) r.mapPage = Math.max(seen, p);
  }
  // to another map by its tab: the stop he reached last on it
  function turnTo(k) {
    const r = run(), p = isStop(U.mapSel) ? 0 : mapOf(U.mapSel);
    if (k === p || k > mapOf(r.reached) || !made(k)) return;
    U.mapSel = Math.min(r.reached, rangeOf(k)[1], lastN());
    sfx.deal?.();
    U.paintMap();
    X.nav().refresh(document.querySelector(`#map-sheet .mp-tab[data-page="${k}"]`));
  }
  function centre(scroll) {
    if (scroll.scrollWidth <= scroll.clientWidth + 2) return;
    const hat = scroll.querySelector("[id='map-hat']"), svg = scroll.querySelector("svg");
    if (!hat || !svg) return;
    const k = svg.getBoundingClientRect().width / 1440, x = hat.transform.baseVal.consolidate()?.matrix.e ?? 720;
    scroll.scrollLeft = Math.max(0, x * k - scroll.clientWidth / 2);
  }
  // the hat in view as well as the stop picked: a lamp on a place's rim (a place played again) has its hat over the place,
  // so coming to the lamp from the far side the hat would be past the edge of the screen
  function toHat(scroll) {
    if (scroll.scrollWidth <= scroll.clientWidth + 2) return;
    const hat = scroll.querySelector("[id='map-hat']"), svg = scroll.querySelector("svg");
    if (!hat || !svg) return;
    const k = svg.getBoundingClientRect().width / 1440, x = (hat.transform.baseVal.consolidate()?.matrix.e ?? 720) * k, pad = 90 * k;
    if (x - pad < scroll.scrollLeft) scroll.scrollLeft = Math.max(0, x - pad);
    else if (x + pad > scroll.scrollLeft + scroll.clientWidth) scroll.scrollLeft = x + pad - scroll.clientWidth;
  }
  // the page turning: the old map lifts away like a leaf of a book, and the new one's name comes up, a new chapter
  function turn(from, to, r) {
    const sheet = $("map-sheet");
    sheet.querySelectorAll(":scope > .mp-leaf, :scope > .mp-chapter").forEach((el) => el.remove());
    const leaf = document.createElement("div"), [a, b] = rangeOf(to);
    leaf.className = "mp-leaf"; leaf.setAttribute("data-nonav", ""); leaf.setAttribute("aria-hidden", "true");
    leaf.innerHTML = drawMap(from, ctxOf(r, rangeOf(from)[1], { pre: "lf", noHat: true }));
    const card = document.createElement("div");
    card.className = "mp-chapter"; card.setAttribute("data-nonav", ""); card.setAttribute("role", "status");
    card.innerHTML = `<small>Map ${to + 1} · levels ${a} to ${b}</small><b>${esc(MAPS[to].name)}</b><span>${esc(MAPS[to].short)}</span>`;
    sheet.append(leaf, card);
    sfx.deal?.();
    setTimeout(() => leaf.remove(), 1700);
    setTimeout(() => card.remove(), 4200);
  }
  return { paint, turnTo, seenOf };
}
const LOCK = `<svg class="lk" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="2" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
