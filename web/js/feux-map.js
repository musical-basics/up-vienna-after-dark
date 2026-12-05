// The marsh map: Feux follets' way across the night marsh, drawn from above, on four pages (feux.js): the marsh edge
// (1 to 15), the deep fen (16 to 30), the drowned country (31 to 45) and the wisps' heart (46 to 50), with tabs at
// the top as the street maps have. A book of piece-map.js, which draws its stops, the hat, the tabs and the bar
// below, as it does every piece's map. The way is a boardwalk of old planks between the pools; the little green
// lights over the water are the wisps.
import { STOPS, SECTIONS, PAGES, pageOfStop } from "./feux.js";
import { createPieceMap, road, near, signpost, W, H } from "./piece-map.js";

const f0 = (v) => v.toFixed(0), f1 = (v) => v.toFixed(1);
// a clump of reeds seen from above and a little to the side: blades, and a cattail or two
const reeds = (x, y, r, k) => {
  let s = `<g transform="translate(${f0(x)} ${f0(y)})"><ellipse rx="${f1(r * 0.9)}" ry="${f1(r * 0.35)}" cy="${f1(r * 0.2)}" fill="#04100a" opacity=".5"/>`;
  for (let i = 0; i < 7; i++) { const dx = (i / 6 - 0.5) * r * 1.4, h = r * (0.9 + ((i * 7 + k * 13) % 5) * 0.12), lean = (i - 3) * 0.9; s += `<path d="M${f1(dx)} 0q${f1(lean)} ${f1(-h * 0.5)} ${f1(lean * 2)} ${f1(-h)}" stroke="${i % 2 ? "#3f6a3a" : "#557f45"}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`; }
  if (k > 0.4) for (const dx of [-r * 0.25, r * 0.3]) s += `<rect x="${f1(dx - 1.6)}" y="${f1(-r * 1.05)}" width="3.2" height="${f1(r * 0.36)}" rx="1.5" fill="#6a4228"/>`;
  return s + "</g>";
};
// an alder seen from above: a dark rim, its crown, a lamplit edge
const alder = (x, y, r, c) => `<g transform="translate(${f0(x)} ${f0(y)})"><circle r="${f1(r + 3)}" fill="#04100a" opacity=".5" cx="4" cy="6"/><circle r="${f1(r)}" fill="${c}"/><circle r="${f1(r * 0.6)}" cx="${f1(-r * 0.22)}" cy="${f1(-r * 0.24)}" fill="#5a8a5a" opacity=".45"/></g>`;
// a pool: a lumpy round of dark water, a lighter middle, ripples
const pool = (x, y, rx, ry, q) => {
  let d = "";
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, w = 1 + Math.sin(a * 3 + q) * 0.08 + Math.sin(a * 5 + q * 2) * 0.05; d += `${i ? "L" : "M"}${f1(x + Math.cos(a) * rx * w)} ${f1(y + Math.sin(a) * ry * w)}`; }
  let s = `<path d="${d}Z" fill="#0a1c28" stroke="#06120c" stroke-width="6"/><path d="${d}Z" fill="#163a52" transform="translate(${f1(x * 0.12)} ${f1(y * 0.12)}) scale(.88)"/>`;
  for (let i = 0; i < 3; i++) s += `<path d="M${f1(x - rx * 0.5 + i * rx * 0.3)} ${f1(y - ry * 0.3 + i * ry * 0.28)}h${f1(rx * 0.22)}" stroke="#5a98c8" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>`;
  return s;
};
// a will-o'-the-wisp over the water: a green light, its glow, a tiny face if it is near
const wisp = (x, y, r, o) => `<g transform="translate(${f0(x)} ${f0(y)})" opacity="${o.toFixed(2)}"><circle r="${f1(r * 4)}" fill="url(#fm-wisp)"/><path d="M0 ${f1(-r * 1.8)}Q${f1(r)} ${f1(-r * 0.4)} 0 ${f1(r)}Q${f1(-r)} ${f1(-r * 0.4)} 0 ${f1(-r * 1.8)}Z" fill="#c8ffd8"/></g>`;

// what stands at each stop: a little picture of its place
const MARK = {
  1: `<path d="M-15 10V-8M15 10V-8" stroke="#5a3a22" stroke-width="4.6" stroke-linecap="round"/><path d="M-13-4h26M-13 3h26M-13-4l26 7" stroke="#8a6440" stroke-width="3"/><rect x="-9" y="-17" width="18" height="9" rx="1.5" fill="#d8c890" stroke="#3a2a12" stroke-width="1.6"/><path d="M0-15v5" stroke="#a02a1a" stroke-width="2"/>`,
  2: `<path d="M-10 12V-8M-3 12V-12M4 12V-6M11 12V-10" stroke="#7aa85a" stroke-width="2.4" stroke-linecap="round"/><rect x="-5" y="-14" width="4" height="9" rx="2" fill="#7a4a2a"/><rect x="9" y="-12" width="4" height="8" rx="2" fill="#7a4a2a"/>`,
  3: `<path d="M-16 4L16-4" stroke="#3a2412" stroke-width="12" stroke-linecap="round"/><path d="M-16 4L16-4" stroke="#9a7448" stroke-width="9"/><path d="M-10 2.5l1-6M-4 1l1-6M2-0.5l1-6M8-2l1-6" stroke="#3a2412" stroke-width="1.6"/><path d="M-12 8v6M12 0v8" stroke="#3a2412" stroke-width="2.4"/>`,
  4: `<path d="M-18 9q9-6 18 0t18 0" stroke="#6ab0e0" stroke-width="3.4" fill="none"/><path d="M-6 6V-12M4 6V-8" stroke="#6a9a4a" stroke-width="2.2"/><rect x="-8" y="-13" width="4" height="10" rx="2" fill="#7a4a2a"/><rect x="2" y="-10" width="4" height="9" rx="2" fill="#7a4a2a"/>`,
  5: `<rect x="-15" y="0" width="10" height="7" fill="#5a3a24" stroke="#22140a" stroke-width="1.6"/><rect x="-4" y="0" width="10" height="7" fill="#6a4428" stroke="#22140a" stroke-width="1.6"/><rect x="-9" y="-7" width="10" height="7" fill="#4a3020" stroke="#22140a" stroke-width="1.6"/><path d="M11 10V-12M8-12h6" stroke="#8a6440" stroke-width="2.6" stroke-linecap="round"/>`,
  6: `<path d="M-4 12V2M1 12V2" stroke="#b8b0a0" stroke-width="1.6"/><ellipse cx="-1" cy="-2" rx="8" ry="5" fill="#a8b0c0"/><path d="M5-4Q8-12 4-15" stroke="#a8b0c0" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4-15l9 1" stroke="#e0b040" stroke-width="2" stroke-linecap="round"/><path d="M-9 12h18" stroke="#6ab0e0" stroke-width="2"/>`,
  7: `<path d="M-16 4h32l-5 7h-22Z" fill="#6a4a2c" stroke="#22140a" stroke-width="1.8"/><path d="M8 4V-12" stroke="#3a2a1a" stroke-width="2"/><rect x="4" y="-14" width="8" height="9" rx="1.5" fill="#d8ff9a" stroke="#22140a" stroke-width="1.6"/><path d="M-18 14q9-4 18 0t18 0" stroke="#6ab0e0" stroke-width="2" fill="none"/>`,
  8: `<ellipse cy="3" rx="13" ry="9" fill="#6a8a3a" stroke="#22300f" stroke-width="2"/><circle cx="-6" cy="-5" r="4" fill="#6a8a3a" stroke="#22300f" stroke-width="2"/><circle cx="6" cy="-5" r="4" fill="#6a8a3a" stroke="#22300f" stroke-width="2"/><circle cx="-6" cy="-5" r="1.8" fill="#ffd040"/><circle cx="6" cy="-5" r="1.8" fill="#ffd040"/><path d="M-5 5q5 3 10 0" stroke="#22300f" stroke-width="1.6" fill="none"/>`,
  9: `<path d="M-13 2L0-12 13 2Z" fill="#b8a060" stroke="#3a2a12" stroke-width="1.8"/><rect x="-10" y="2" width="20" height="8" fill="#8a6a3a" stroke="#3a2a12" stroke-width="1.8"/><path d="M-8 10v5M8 10v5" stroke="#3a2a12" stroke-width="2.2"/><rect x="-2" y="4" width="5" height="5" fill="#ffd27a"/>`,
  10: `<path d="M-9 16l3-10M9 16l-3-10" stroke="#2c3328" stroke-width="2.6" stroke-linecap="round"/><path d="M-11-14L0-21 11-14Z" fill="#565e6e" stroke="#1a1e24" stroke-width="1.8"/><rect x="-10" y="-14" width="20" height="20" fill="#0d1a14" stroke="#565e6e" stroke-width="2.4"/><path d="M0 3Q7-3 0-12Q-7-3 0 3Z" fill="#b8ffd0"/><circle cx="-2" cy="-4" r="1.3" fill="#06281c"/><circle cx="2" cy="-4" r="1.3" fill="#06281c"/><circle cy="-25" r="3" fill="none" stroke="#565e6e" stroke-width="1.8"/>`,
  11: `<path d="M-16 8q8-4 16 0t16 0" stroke="#6ab0e0" stroke-width="2.6" fill="none"/><path d="M-12 10V-10M-6 10V-10M0 10V-10M6 10V-10M12 10V-10" stroke="#8a6440" stroke-width="2.4" stroke-linecap="round"/><path d="M-14-4h28" stroke="#c8a878" stroke-width="1.8"/><path d="M-10 0q5-4 10 0t10 0" stroke="#4a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  12: `<path d="M-14 8a14 7 0 0 0 28 0Z" fill="#a88a50" stroke="#3a2a12" stroke-width="1.8"/><path d="M-10 8l3-6M-3 8l2-7M4 8l1-7M10 8l-2-6" stroke="#6a5028" stroke-width="1.4"/><path d="M-6 0Q-10-10-4-16M2 0Q4-10 10-14M-1 0V-14" stroke="#9ac070" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  13: `<path d="M-6 14L0-6 6 14" stroke="#6a4a2c" stroke-width="2.4" fill="none"/><path d="M-4 6h8" stroke="#6a4a2c" stroke-width="1.8"/><g transform="translate(0 -8)"><path d="M0 0L-12-6M0 0L12-4M0 0L-3 12M0 0L4-12" stroke="#d8c890" stroke-width="3" stroke-linecap="round"/><circle r="2.6" fill="#3a2a12"/></g>`,
  14: `<path d="M-17 10Q-13-4-6 2Q0-10 6 2Q12-6 17 10Z" fill="#4f7a3a" stroke="#1a2a12" stroke-width="1.8"/><circle cx="-8" cy="-6" r="2.4" fill="#f4f4ec"/><circle cx="2" cy="-10" r="2.6" fill="#f4f4ec"/><circle cx="10" cy="-4" r="2.2" fill="#f4f4ec"/><path d="M-8-4v5M2-8v6M10-2v4" stroke="#8aa070" stroke-width="1.2"/>`,
  15: `<path d="M-14 12V-4L0-14 14-4V12Z" fill="#8a3a5a" stroke="#2a0a1a" stroke-width="1.8"/><path d="M-14-4L0-14 14-4" stroke="#ffd27a" stroke-width="2" fill="none"/><path d="M-5 12V2h10v10" fill="#ffd27a"/><circle cx="-12" cy="-14" r="2" fill="#fff3a0"/><circle cx="12" cy="-16" r="2" fill="#fff3a0"/><circle cx="0" cy="-20" r="1.6" fill="#d8ffb0"/>`,
};

const stopsOn = (p) => STOPS.filter((S) => S.page === p);
const defs = (ground) => `<defs>
    <radialGradient id="fm-ground" cx=".46" cy=".55" r=".85"><stop offset="0" stop-color="${ground[0]}"/><stop offset=".6" stop-color="${ground[1]}"/><stop offset="1" stop-color="${ground[2]}"/></radialGradient>
    <radialGradient id="fm-glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".8"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-wisp"><stop offset="0" stop-color="#9affc0" stop-opacity=".7"/><stop offset="1" stop-color="#9affc0" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-mist" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c8e0d8" stop-opacity=".22"/><stop offset="1" stop-color="#c8e0d8" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-hollow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8aff9a" stop-opacity=".32"/><stop offset=".6" stop-color="#3a8a5a" stop-opacity=".18"/><stop offset="1" stop-color="#3a8a5a" stop-opacity="0"/></radialGradient>
  </defs>`;
// the boardwalk: old planks on posts, the stretch into each stop marked in its part's colour
function boardwalk(pts, stops) {
  const path = road(pts);
  let s = `<path d="${path}" fill="none" stroke="#120c06" stroke-width="22" stroke-linecap="round" opacity=".85"/><path d="${path}" fill="none" stroke="#7a5a38" stroke-width="14" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#2a1a0a" stroke-width="14" stroke-dasharray="1.6 7" opacity=".75"/>`;
  for (let i = 1; i < pts.length; i++) s += `<path d="${road([pts[i - 1], pts[i]])}" fill="none" stroke="${SECTIONS[stops[i].section].colour}" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" opacity=".85"/>`;
  return { s, path };
}
// reeds and alders everywhere but on the way, the stops and the water
function growth(rnd, pts, n, keep) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = -60 + rnd() * 1560, y = -40 + rnd() * 720, r = 10 + rnd() * 12;
    if (near(x, y, pts, 62) || keep(x, y, r)) continue;
    let ok = true;
    for (let k = 0; k <= 60 && ok; k++) { const t = k / 60, a = Math.floor(t * (pts.length - 1)), b = Math.min(pts.length - 1, a + 1), u = t * (pts.length - 1) - a; if (Math.hypot(pts[a][0] + (pts[b][0] - pts[a][0]) * u - x, pts[a][1] + (pts[b][1] - pts[a][1]) * u - y) < r + 20) ok = false; }
    if (ok) out.push([x, y, r, rnd()]);
  }
  return out.sort((a, b) => a[1] - b[1]).map(([x, y, r, k]) => (k < 0.16 ? alder(x, y, r * 1.5, k < 0.08 ? "#1f4630" : "#26503a") : reeds(x, y, r, k))).join("");
}

// the marsh edge: the bog gate at the bottom left where the lane from the fields runs out; the reed beds, the
// boardwalk and the creek; the peat cuttings and the heron's pool; the ferry over the wide channel; the toads'
// hollow and the rush hut; the wisps' hollow in its ring of stones; the eel weir, the osier island, the stilt mill,
// the hummocks, and the fair at the top, where the way goes on into the fen
function drawEdge() {
  let q = 17;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const stops = stopsOn(0), pts = stops.map((t) => t.at), at = (n) => STOPS.find((S) => S.n === n).at;
  let s = defs(["#1a3a34", "#10261f", "#06120e"]);
  s += `<rect x="-900" y="-500" width="3240" height="1640" fill="#06120e"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#fm-ground)"/>`;
  // the fields behind the gate: a lane coming in from the left
  s += `<path d="M-40 620Q40 590 ${pts[0][0]} ${pts[0][1]}" fill="none" stroke="#5a4a30" stroke-width="10" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>`;
  for (let i = 0; i < 40; i++) { const x = rnd() * 90 - 20, y = 590 + rnd() * 60; s += `<path d="M${f0(x)} ${f0(y)}l2-6 2 6" stroke="#6a8a4a" stroke-width="1.4" fill="none" opacity=".6"/>`; }
  // the water: pools between the stops, the creek by 4, the wide channel the ferry crosses (6 to 7), the hollow's mere
  const pools = [[240, 600, 90, 34], [480, 420, 110, 46], [720, 430, 80, 38], [980, 430, 120, 40], [1260, 600, 120, 40], [1390, 300, 90, 60], [760, 225, 90, 34], [250, 230, 70, 30], [1010, 230, 90, 34], [500, 40, 120, 30], [1300, 140, 70, 40], [60, 400, 70, 50]];
  for (const [x, y, rx, ry] of pools) s += pool(x, y, rx, ry, x * 0.01);
  const creek = "M700 680C740 620 800 560 830 520S900 430 980 430";
  s += `<path d="${creek}" fill="none" stroke="#06120c" stroke-width="30" stroke-linecap="round"/><path d="${creek}" fill="none" stroke="#163a52" stroke-width="20" stroke-linecap="round"/><path d="${creek}" fill="none" stroke="#5a98c8" stroke-width="2" stroke-dasharray="14 22" opacity=".6"/>`;
  const [ax, ay] = at(6), [bx, by] = at(7);
  const chan = `M1480 ${ay - 160}C1300 ${ay - 120} 1240 ${by + 90} 1180 ${by + 60}S980 260 900 250`;
  s += `<path d="${chan}" fill="none" stroke="#06120c" stroke-width="62" stroke-linecap="round"/><path d="${chan}" fill="none" stroke="#173e58" stroke-width="50" stroke-linecap="round"/><path d="${chan}" fill="none" stroke="#5a98c8" stroke-width="2.4" stroke-dasharray="16 28" opacity=".6"/>`;
  // the ferry on its rope across the channel
  const fx = (ax + bx) / 2 + 30, fy = (ay + by) / 2 + 10;
  s += `<path d="M${ax - 40} ${ay - 60}L${bx + 60} ${by + 40}" stroke="#c8a878" stroke-width="1.6" opacity=".8"/><g transform="translate(${fx} ${fy}) rotate(-35)"><rect x="-26" y="-11" width="52" height="22" rx="7" fill="#5a3a20" stroke="#1a0e06" stroke-width="2.4"/><path d="M-18 0h36" stroke="#8a6440" stroke-width="2"/><circle cx="14" cy="-2" r="5" fill="#d8ff9a"/><circle cx="14" cy="-2" r="14" fill="url(#fm-wisp)"/></g>`;
  // the peat cuttings by 5: dark trenches in rows, and stacks of turf
  const [px, py] = at(5);
  for (let i = 0; i < 4; i++) s += `<rect x="${px - 120 + i * 26}" y="${py - 90}" width="14" height="52" fill="#1a0e08" stroke="#3a2414" stroke-width="2"/>`;
  for (const [dx, dy] of [[70, -70], [96, -58], [82, -44]]) s += `<rect x="${px + dx}" y="${py + dy}" width="18" height="11" fill="#4a3020" stroke="#1a0e08" stroke-width="1.6"/>`;
  // the wisps' hollow (10): a ring of standing stones round a mere, and the green light in it
  const [hx, hy] = at(10);
  s += `<ellipse cx="${hx}" cy="${hy}" rx="150" ry="100" fill="url(#fm-hollow)"/>`;
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + 0.2; s += `<ellipse cx="${f0(hx + Math.cos(a) * 108)}" cy="${f0(hy + Math.sin(a) * 70)}" rx="6" ry="9" fill="#7a8a84" stroke="#1a2420" stroke-width="1.6"/>`; }
  // the stilt mill (13), the fair's lights (15), the hut's lamp (9)
  const [mx, my] = at(13), [ex, ey] = at(15), [ux, uy] = at(9);
  s += `<g transform="translate(${mx + 70} ${my - 40})"><path d="M-8 30L0-6 8 30" stroke="#5a3a20" stroke-width="3" fill="none"/><path d="M0-6L-22-14M0-6L20-18M0-6L-4 16M0-6L6-28" stroke="#c8b880" stroke-width="5" stroke-linecap="round"/><circle cy="-6" r="4" fill="#3a2412"/></g>`;
  for (let i = 0; i < 9; i++) { const t = i / 8; s += `<circle cx="${f0(ex - 90 + t * 180)}" cy="${f0(ey - 62 + Math.sin(t * Math.PI) * 18)}" r="3.2" fill="${["#ffd27a", "#d8ffb0", "#ff9ac0"][i % 3]}"/>`; }
  s += `<path d="M${ex - 90} ${ey - 62}Q${ex} ${ey - 30} ${ex + 90} ${ey - 62}" stroke="#3a2a1a" stroke-width="1.2" fill="none"/><circle cx="${ux + 34}" cy="${uy - 34}" r="16" fill="url(#fm-glow)"/>`;
  // mist lying over the water
  for (const [x, y, rx, ry] of [[600, 470, 220, 70], [1150, 260, 240, 80], [300, 160, 200, 60], [1300, 560, 160, 60]]) s += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#fm-mist)"/>`;
  // reeds and alders
  const keep = (x, y, r) => pools.some(([px2, py2, rx, ry]) => ((x - px2) / (rx + r)) ** 2 + ((y - py2) / (ry + r)) ** 2 < 1) || Math.hypot(x - hx, y - hy) < 120 || (x < 40 && y > 560) || Math.hypot(x - fx, y - fy) < 50;
  s += growth(rnd, pts, 700, keep);
  // the boardwalk, and on past the fair into the fen (the second page)
  const B = boardwalk(pts, stops);
  s += B.s;
  s += `<path d="M${ex + 30} ${ey - 10}Q1260 90 1300 70T1480 40" fill="none" stroke="#7a5a38" stroke-width="8" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>` + signpost(1290, 116, "Deep Fen");
  // the wisps over the water, and the fireflies
  for (let i = 0; i < 22; i++) { const [x, y, rx, ry] = pools[i % pools.length]; s += wisp(x + (rnd() - 0.5) * rx, y + (rnd() - 0.5) * ry - 8, 2.4 + rnd() * 1.6, 0.5 + rnd() * 0.5); }
  for (let i = 0; i < 40; i++) s += `<circle cx="${f0(rnd() * W)}" cy="${f0(rnd() * H)}" r="${f1(1 + rnd() * 1.4)}" fill="#fff3a0" opacity="${(0.25 + rnd() * 0.45).toFixed(2)}"/>`;
  return { s, path: B.path, pts, stops };
}

const PAGES_DRAWN = [drawEdge];
// the marsh's book (piece-map.js)
export const MARSH = { id: "marsh", word: "Marsh map", STOPS, SECTIONS, PAGES, pageOfStop, MARK, draw: (p) => (PAGES_DRAWN[p] || drawEdge)(), legendFill: "#06140ecc" };
export const createMarshMap = (X) => createPieceMap(X, MARSH);
