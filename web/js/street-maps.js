// The street maps: one map for every fifteen levels (Lionel, #2328: "keep the original street map that was for
// 15 levels but just make a new map for the next 15 and then the next 15 and so on").
//   Map 1, levels 1 to 15: Claude's own map of its fifteen places along the way through the city (stage 2c), as drawn.
//   Map 2, levels 16 to 30: Imperial Vienna, the palaces and gardens, the Danube and the fields beyond.
//   Map 3, levels 31 to 45: the storm, the road round the Ring and in to the heart of the city.
//   Map 4, levels 46 to 60: beyond the walls, out of the gate to the Citadel and on into the woods.
// A place played again within one map is a small lamp on the rim of its stop, never a second stop on top of it.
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

/* ------------------------------------------------------------------------------------- the four maps -- */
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
    name: "Storm on the Ring", short: "Round the Ring",
    at: { gloriette: [156, 398], kaffeehaus: [220, 214], naschmarkt: [428, 138], clocktower: [650, 112], catacombs: [872, 118], rooftops: [1092, 160], harbor: [1284, 268], palmhouse: [1222, 450], canal: [1012, 524], workshop: [790, 548], alley: [566, 542], tramdepot: [368, 506], belvedere: [478, 330], library: [720, 322], theatre: [962, 332] },
    sky: ["#2a2d5e", "#16173c", "#0a0a22", "#121233"],
    draw: drawStorm,
  },
  {
    name: "Beyond the walls", short: "Out to the Citadel",
    at: { ridinghall: [156, 196], organloft: [326, 452], gate: [520, 246], observatory: [700, 452], citadel: [884, 248],
      // 51 to 60, the road into the woods: down from the Citadel to the fair, along the bottom, up the far side and
      // back over the top, then in to the river at the heart of the fog. The long names lie where nothing is below them
      fair: [990, 500], workshop: [1190, 545], alley: [1360, 500], cemetery: [1350, 310], kaffeehaus: [1180, 355], vineyard: [990, 110], street: [1130, 165], river: [1310, 115] },
    sky: ["#1f2b62", "#111843", "#070a22", "#0d1336"],
    draw: drawBeyond,
  },
];
const LAST = MAPS.length - 1;
export const mapOf = (n) => Math.min(LAST, pageOf(n));

// the stops of one map, in the order of its levels: one for each place, the place's later levels on its rim;
// a level not made yet has a dim stop of its own where the map keeps room for it
export function stopsOf(p, levels) {
  const M = MAPS[p], [a, b] = rangeOf(p), out = [], first = {};
  for (let n = a; n <= b; n++) {
    const L = levels.find((l) => l.n === n) || null, id = L ? L.setting : null;
    if (L && first[id]) { first[id].again.push(L); continue; }
    const at = (id && M.at[id]) || (M.slot && M.slot[n - a]);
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
// the toymaker's workshop (level 40), from above: a long roof with its lit skylight, a great cogwheel by the door,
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

/* ------------------------------------------------------------------------------------- the four drawings -- */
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

// map 3, the storm: the road goes round the Ring through the weather and in to the heart of the city, where the
// fireworks are; the Vienna Woods to the west, the Danube to the east, a storm front over the top
function drawStorm() {
  const danube = "M1500 120C1400 170 1380 260 1420 330S1500 460 1520 520";
  const canal = "M1440 300C1320 330 1220 380 1130 470S980 600 900 700";
  const keep = near([[156, 398, 120, 90], [220, 214, 100, 80], [428, 138, 120, 70], [650, 112, 90, 70], [872, 118, 100, 70], [1092, 160, 90, 70], [1284, 268, 90, 80], [1222, 450, 130, 80], [1012, 524, 90, 70], [790, 548, 120, 70], [566, 542, 90, 70], [368, 506, 120, 70], [478, 330, 110, 80], [720, 322, 120, 80], [962, 332, 110, 80], [40, 360, 120, 300]]);
  let s = blocks(23, 300, (x, y) => keep(x, y) && !(x > 1360 && y > 120 && y < 520), ["#1c2052", "#20255c", "#181c48"], 0.22, "#ffc66a");
  // the Ringstrasse under the road, and the city's inner streets
  s += `<ellipse cx="720" cy="330" rx="590" ry="222" fill="none" stroke="#343c80" stroke-width="30" opacity=".5"/><ellipse cx="720" cy="330" rx="590" ry="222" fill="none" stroke="#141846" stroke-width="2" stroke-dasharray="10 12" opacity=".8"/><ellipse cx="720" cy="330" rx="330" ry="104" fill="none" stroke="#2c3470" stroke-width="12" opacity=".45"/>`;
  // the Vienna Woods on the hills to the west
  s += `<path d="M-80 160C20 200 60 300 40 380S80 560 -80 640Z" fill="#183c38" opacity=".9"/>` + treesAlong([[-6, 230], [22, 290], [6, 350], [30, 420], [0, 480], [26, 540], [-10, 590]], 16, "#14342f");
  // the Danube and the canal to the east, the canal frozen by its stop
  s += water(danube, 60) + water(canal, 24, 0.7) + ice("M1090 498C1060 520 1030 548 1000 570", 18);
  // a few of the places' own shapes: Schonbrunn's hill, the Naschmarkt, the clock tower's square, St Stephen's, the pier,
  // the Palm House, the toymaker's workshop, the tram lines, the Belvedere's pool, the Hofburg, the theatre
  s += hill(156, 410, 120, 78) + stalls(292, 116, 4, -6) + `<circle cx="650" cy="112" r="64" fill="#3a448c" opacity=".5"/>` + cathedral(872, 120, 6) + pier(1300, 300, 56, -70);
  s += glasshouse(1222, 452, 8) + workshopYard(790, 548) + rails("M200 560C260 532 304 516 368 506") + rails("M368 506C394 474 426 450 470 440") + shed(368, 506, 130, 60, -12);
  s += pool(478, 330, 150, 34, 0) + palace(720, 322, 220, 110, 2, 3, [[-80, -30, 12], [70, 28, 10]]) + theatreHouse(962, 344, 0) + alleyway(566, 542, -6);
  // the storm front over the top, a bolt or two
  s += cloud(150, 40, 1.4, "#2c2e5c", 0.9) + cloud(420, 10, 1.6, "#2a2c58", 0.9) + cloud(760, 24, 1.5, "#2c2e5c", 0.85) + cloud(1080, 6, 1.7, "#2a2c58", 0.9) + cloud(1360, 40, 1.4, "#2c2e5c", 0.9);
  s += bolt(300, 28, 1.1) + bolt(1220, 30, 0.9) + bolt(980, -30, 0.8);
  // rain swept across the night in long lines
  const r = rngOf(91); for (let i = 0; i < 70; i++) { const x = -60 + r() * 1560, y = -40 + r() * 720; s += `<path d="M${f(x)} ${f(y)}l-10 26" stroke="#8fb3e8" stroke-width="1.6" stroke-linecap="round" opacity=".22"/>`; }
  return s;
}

// map 4, beyond the walls: the last streets, the city wall and its gate, the open country in the snow, the
// observatory's hill, the Citadel among its fields, and the road on into the Vienna Woods, levels 51 to 60
function drawBeyond() {
  // the open country: rolling ground under the stars, dusted with snow toward the wall
  let s = `<path d="M460 -60C540 120 520 300 560 700H1600V-60Z" fill="#141d48" opacity=".9"/>` + stars(41, 120, [540, -40, 900, 300], 0.9) + `<circle cx="640" cy="66" r="26" fill="#fff2c0" opacity=".9"/><circle cx="640" cy="66" r="54" fill="#fff2c0" opacity=".08"/>`;
  s += `<path d="M520 120C640 90 760 160 900 120S1180 160 1500 110" fill="none" stroke="#1d2a5c" stroke-width="60" opacity=".55"/>`;
  const sn = rngOf(400); s += `<path d="M520 380C620 340 720 360 820 330" fill="none" stroke="#dfe8ff" stroke-width="30" opacity=".07"/>` + Array.from({ length: 40 }, () => `<circle cx="${f(560 + sn() * 420)}" cy="${f(40 + sn() * 560)}" r="${f(1.4 + sn() * 1.8)}" fill="#f4fbff" opacity=".5"/>`).join("");
  // the city: its last blocks, the Riding Hall, the organ loft's church
  s += blocks(57, 210, (x, y) => x < 470 + (y > 320 ? 20 : 0) && near([[156, 196, 130, 90], [326, 452, 110, 80], [0, 0, 1, 1]])(x, y));
  s += arena(156, 200, -4) + domeChurch(326, 452, 6);
  // the wall and the gate in it, bastions
  s += [[508, 96], [494, 420], [520, 600]].map(([x, y]) => `<path d="M${x - 10} ${y - 24}h18l26 24-26 24h-18z" fill="#4a4f86" stroke="#0e1238" stroke-width="3" stroke-linejoin="round"/>`).join("") + wallLine("M500 -60C480 80 540 160 520 246S470 420 500 520 540 640 520 720") + `<rect x="490" y="214" width="60" height="64" rx="5" fill="#5a3a5a" stroke="#0e1238" stroke-width="3"/>`;
  // the observatory's hill
  s += hill(700, 462, 140, 92, "#1b3a4a") + observatory(700, 452) + sparkle(620, 360, 5) + sparkle(792, 380, 5);
  // the Citadel on its crag among the fields and scarecrows
  s += fields(880, 250, 320, 190, 4, 9) + hill(884, 252, 120, 92, "#2a2a40") + starFort(884, 248, 96, -6) + scarecrow(760, 170) + scarecrow(1032, 244) + scarecrow(780, 330) + scarecrow(1000, 340);
  // the Vienna Woods, where the road goes on: clear round each of its stops
  const WOODS = ["fair", "workshop", "alley", "cemetery", "kaffeehaus", "vineyard", "street", "river"].map((id) => MAPS[3].at[id]);
  const r = rngOf(73); let woods = "";
  for (let i = 0; i < 120; i++) { const x = 960 + r() * 520, y = -20 + r() * 680; if (WOODS.some(([a, b]) => Math.hypot(a - x, b - y) < 52)) continue; woods += tree(x, y, 13 + r() * 10, i % 3 ? "#12302c" : "#0f2824", "#1b443b"); }
  s += woods + `<path d="M1180 640C1240 560 1330 600 1460 520V700H1160Z" fill="#0e2422" opacity=".8"/>`;
  return s;
}

/* ------------------------------------------------------------------------------------------- one map -- */
// the whole drawing of map p as he stands on it: the road, its lamps, the weather, the stops, the hat; pre keeps the
// ids of a second copy (the page turning away) apart from the first
export function drawMap(p, ctx) {
  const { r, sel, levels, settings, pre = "", lamps = true } = ctx, M = MAPS[p], stops = stopsOf(p, levels), mains = stops.filter((st) => st.L);
  const selL = levels.find((l) => l.n === sel), selPlace = selL && pageOf(sel) === p ? selL.setting : null;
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
  for (const st of stops) s += st.L ? stopOf(st, { r, sel, selPlace, settings, pre }) : comingOf(st);
  if (p === 0) s += stopMarks(r, sel, pre);                         // the five boss stops (boss-stops.js)
  if (coming.length) { const xs = coming.map((st) => st.x), ys = coming.map((st) => st.y); s += `<text class="cm" x="${f((Math.min(...xs) + Math.max(...xs)) / 2)}" y="${Math.min(...ys) - 58}" text-anchor="middle">Levels ${coming[0].n} to ${coming[coming.length - 1].n}: coming</text>`; }
  const bs = p === 0 && isStop(sel) ? stopAt(sel) : null;
  const hat = bs ? { x: bs.at[0], y: bs.at[1] - 6 } : stops.find((st) => st.L && st.id === selPlace) || mains[mains.length - 1];
  if (hat && !ctx.noHat) s += `<g id="${pre}map-hat" transform="translate(${hat.x} ${hat.y - 62})"><g class="bobhat">${HAT}</g></g>`;
  return s + "</svg>";
}
const BG = {};
const bgOf = (p) => (BG[p] ??= MAPS[p].draw());

// a stop as the first map draws it (stage 2c): the lamp's glow, the place in a round window, its name, its number,
// a tick once won, the boss or recruitment beside it; the place's later levels on this map along its rim
function stopOf(st, { r, sel, selPlace, settings, pre }) {
  const { n, L, id, x, y, again } = st, open = n <= r.reached, won = r.won.includes(n), here = selPlace === id, isSel = n === sel;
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
