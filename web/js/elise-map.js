// The forest map: Für Elise's way through the woods beyond the city gate, drawn from
// above at night, on two pages: the forest path from the gate to the Music Box (1 to 10),
// and the deep wood beyond it to the Cuckoo Clock (11 to 20), with tabs at the top as the
// street maps have. A book of piece-map.js, which draws its stops, the hat, the tabs and
// the bar below, as it does every piece's map.
import { STOPS, SECTIONS, PAGES, pageOfStop } from "./elise.js";
import { createPieceMap, road, near, lantern, signpost, W, H } from "./piece-map.js";

// a tree seen from above: a dark rim, its crown, a lamplit edge
const crown = (x, y, r, c, rim) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><circle r="${(r + 3).toFixed(1)}" fill="#04100a" opacity=".55" cx="4" cy="6"/><circle r="${r.toFixed(1)}" fill="${c}"/><circle r="${(r * 0.62).toFixed(1)}" cx="${(-r * 0.22).toFixed(1)}" cy="${(-r * 0.24).toFixed(1)}" fill="${rim}" opacity=".55"/></g>`;
const pine = (x, y, r, c) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><path d="M0 ${-r}L${r * 0.8} ${r * 0.7}L${-r * 0.8} ${r * 0.7}Z" fill="#04100a" opacity=".5" transform="translate(4 6)"/><path d="M0 ${-r}L${r * 0.8} ${r * 0.7}L${-r * 0.8} ${r * 0.7}Z" fill="${c}"/><path d="M0 ${-r * 0.5}L${r * 0.5} ${r * 0.35}L${-r * 0.5} ${r * 0.35}Z" fill="#ffffff" opacity=".06"/></g>`;
const willow = (x, y, r) => {
  // a round crown with its long strands hanging down over the water
  let s = `<g transform="translate(${x} ${y})"><ellipse rx="${r + 3}" ry="${r * 0.8}" fill="#04100a" opacity=".45" cx="4" cy="${r * 0.9}"/><circle r="${r * 0.85}" fill="#2f6a46"/>`;
  for (let i = 0; i < 11; i++) { const dx = (i / 10 - 0.5) * r * 1.7, top = -Math.sqrt(Math.max(0, (r * 0.85) ** 2 - dx * dx)) * 0.7; s += `<path d="M${dx.toFixed(1)} ${top.toFixed(1)}Q${(dx * 1.15).toFixed(1)} ${(r * 0.3).toFixed(1)} ${(dx * 1.05).toFixed(1)} ${(r * (1 + (i % 3) * 0.08)).toFixed(1)}" stroke="#6fae6c" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/>`; }
  return s + "</g>";
};

// what stands at each stop: a little picture of its place
const MARK = {
  1: `<path d="M-15 8V-10M15 8V-10" stroke="#5a3a22" stroke-width="5" stroke-linecap="round"/><path d="M-15-10Q0-22 15-10" stroke="#5a3a22" stroke-width="4" fill="none"/><path d="M-13 -2h26M-13 5h26" stroke="#8a6440" stroke-width="3"/>`,
  2: `<path d="M-20 6q10-10 20 0t20 0" stroke="#8ad0ff" stroke-width="4" fill="none"/><circle cx="-6" cy="-5" r="4" fill="#8a8aa0"/><circle cx="7" cy="-3" r="3.4" fill="#8a8aa0"/>`,
  3: `<path d="M-14 9C-14-2-8-14 0-14S14-2 14 9" stroke="#8fcf8a" stroke-width="3" fill="none"/><path d="M-8 9C-8 0-5-8 0-9M8 9C8 0 5-8 0-9" stroke="#8fcf8a" stroke-width="2.4" fill="none"/>`,
  4: `<path d="M0 10V-6M0-2l-10-8M0 3l11-7M0 7l-9-3" stroke="#9adf7a" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  5: `<circle r="12" fill="none" stroke="#c9a46a" stroke-width="3"/><path d="M0-12V12M-12 0H12M-8-8L8 8M8-8L-8 8" stroke="#c9a46a" stroke-width="2.2"/>`,
  6: `<path d="M-14 6C-8-12 8-12 14 6" stroke="#6a3a5a" stroke-width="4" fill="none"/><circle cx="-6" cy="-3" r="2.6" fill="#d24a6a"/><circle cx="5" cy="-6" r="2.6" fill="#d24a6a"/><circle cx="9" cy="1" r="2.2" fill="#d24a6a"/>`,
  7: `<ellipse rx="10" ry="12" fill="#8a6a4a"/><circle cx="-4" cy="-3" r="3.6" fill="#ffe08a"/><circle cx="4" cy="-3" r="3.6" fill="#ffe08a"/><path d="M-2 3l2 3 2-3z" fill="#e0a040"/>`,
  8: `<path d="M-13 9V-2L0-13 13-2V9Z" fill="#8a5a34" stroke="#3a2010" stroke-width="2"/><rect x="-4" y="1" width="8" height="8" fill="#ffd27a"/>`,
  9: `<path d="M-14 10h8v-6h8v-6h8v-6h6" stroke="#b8c4d8" stroke-width="3.4" fill="none"/>`,
  10: `<rect x="-16" y="-4" width="32" height="16" rx="3" fill="#a0522d" stroke="#3a1a10" stroke-width="2"/><path d="M-16 0h32" stroke="#ffd27a" stroke-width="2"/><path d="M0-4v-7" stroke="#3a1a10" stroke-width="2"/><circle cx="0" cy="-14" r="4" fill="#ffd8e0"/><path d="M-6-9q6-4 12 0" stroke="#ffd8e0" stroke-width="2" fill="none"/><path d="M18 2h5" stroke="#d9a441" stroke-width="3" stroke-linecap="round"/>`,
  11: `<path d="M0-2v-10" stroke="#3a2a1a" stroke-width="2.4"/><rect x="-6" y="-2" width="12" height="14" rx="2" fill="#ffd27a" stroke="#3a2a1a" stroke-width="2"/>`,
  12: `<path d="M0 12V-12" stroke="#4f8a48" stroke-width="2.4"/><path d="M0-10l5 3M0-5l-5 3M0 0l6 3M0 5l-6 3" stroke="#d07ae0" stroke-width="4.4" stroke-linecap="round"/>`,
  13: `<path d="M-16 10Q-14-10 0-10T16 10Z" fill="#6a5034" stroke="#2a1a0a" stroke-width="2"/><ellipse cy="3" rx="7" ry="6" fill="#0c0806"/><circle cx="-2.6" cy="2" r="1.6" fill="#ffe08a"/><circle cx="2.6" cy="2" r="1.6" fill="#ffe08a"/>`,
  14: `<path d="M-9 12V-2Q-12-12 0-14Q12-12 9-2V12Z" fill="#6a4a30" stroke="#2a1a0a" stroke-width="2"/><ellipse cy="2" rx="4" ry="6" fill="#ffb060"/>`,
  15: `<ellipse rx="16" ry="9" fill="#2f6aa0" stroke="#0d2a3a" stroke-width="2"/><circle cx="4" cy="-1" r="3.6" fill="#f4f0dc"/><path d="M-10 4h7M-6 -3h5" stroke="#7ab8e8" stroke-width="1.6"/>`,
  16: `<rect x="-14" y="-6" width="7" height="18" rx="1.5" fill="#9a9cb0" stroke="#2a2a3a" stroke-width="1.6"/><rect x="7" y="-6" width="7" height="18" rx="1.5" fill="#9a9cb0" stroke="#2a2a3a" stroke-width="1.6"/><rect x="-16" y="-12" width="32" height="6" rx="1.5" fill="#b8bacb" stroke="#2a2a3a" stroke-width="1.6"/>`,
  17: `<path d="M-15 10Q-12-6 0-6T15 10Z" fill="#3a3028" stroke="#1a120a" stroke-width="2"/><circle cx="-6" cy="6" r="2" fill="#ff8a3a"/><circle cx="5" cy="5" r="2" fill="#ff8a3a"/><path d="M0-6q-5-5 0-9t0-8" stroke="#c8c0c8" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  18: `<path d="M-15 10V-8M15 10V-8" stroke="#5a3a22" stroke-width="3.4" stroke-linecap="round"/><path d="M-15-6Q0 6 15-6" stroke="#c8a878" stroke-width="2" fill="none"/><path d="M-10-1v3M-5 2v3M0 3v3M5 2v3M10-1v3" stroke="#8a6440" stroke-width="3"/>`,
  19: `<path d="M0-13V13M-11-6.5 11 6.5M-11 6.5 11-6.5" stroke="#e8f4ff" stroke-width="3" stroke-linecap="round"/><path d="M-3-10 0-7 3-10M-3 10 0 7 3 10" stroke="#e8f4ff" stroke-width="2" fill="none"/>`,
  20: `<path d="M-15-4L0-17 15-4Z" fill="#5a3418" stroke="#1a0a04" stroke-width="2"/><rect x="-12" y="-4" width="24" height="18" fill="#7a4a24" stroke="#1a0a04" stroke-width="2"/><circle cy="6" r="6" fill="#f4e6c8"/><path d="M0 6V2M0 6h3" stroke="#1a0a04" stroke-width="1.6"/><circle cx="-3" cy="-7" r="2.6" fill="#c8403a"/><path d="M-0.6-7.4h3" stroke="#e0a040" stroke-width="1.6"/>`,
};

const stopsOn = (p) => STOPS.filter((S) => S.page === p);

function drawPath() {
  let q = 11;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const stops = stopsOn(0), pts = stops.map((s) => s.at);
  const path = road(pts);
  let s = `<defs>
    <radialGradient id="fm-ground" cx=".42" cy=".62" r=".85"><stop offset="0" stop-color="#1d4a33"/><stop offset=".6" stop-color="#11301f"/><stop offset="1" stop-color="#071a10"/></radialGradient>
    <radialGradient id="fm-glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".8"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-clear" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3b6a3a"/><stop offset="1" stop-color="#3b6a3a" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-meadow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4a7a3a"/><stop offset=".7" stop-color="#3a6a34" stop-opacity=".8"/><stop offset="1" stop-color="#3a6a34" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-mist" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c8d4e8" stop-opacity=".28"/><stop offset="1" stop-color="#c8d4e8" stop-opacity="0"/></radialGradient>
  </defs>`;
  s += `<rect x="-900" y="-500" width="3240" height="1640" fill="#071a10"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#fm-ground)"/>`;
  // the meadow by the gate, the clearing at the end, mist on the stair
  s += `<ellipse cx="170" cy="545" rx="210" ry="120" fill="url(#fm-meadow)"/><ellipse cx="1150" cy="80" rx="190" ry="110" fill="url(#fm-clear)"/><ellipse cx="1230" cy="300" rx="150" ry="80" fill="url(#fm-mist)"/>`;
  for (let i = 0; i < 70; i++) { const x = 40 + rnd() * 330, y = 460 + rnd() * 170; s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l2-7 2 7" stroke="#6aa25a" stroke-width="1.6" fill="none" opacity=".7"/>`; }
  // the city wall at the bottom left, its gate open: where the way into the wood begins
  s += `<path d="M-60 660V604h18v-10h14v10h18v-10h14v10h18v-10h14v10h12V660Z" fill="#3a3870" stroke="#14123a" stroke-width="3"/><path d="M14 660v-42a14 14 0 0 1 28 0v42" fill="#ffcf7a" opacity=".85"/><path d="M14 660v-42a14 14 0 0 1 28 0v42" fill="none" stroke="#14123a" stroke-width="3"/>`;
  // the brook: from the hills at the top left, past Brookside, through the ford, on to the mill
  const brook = "M-40 150C80 190 210 300 270 360S340 470 420 520 520 600 600 570 700 470 760 470 860 560 980 600 1200 660 1480 620";
  s += `<path d="${brook}" fill="none" stroke="#0d2a3a" stroke-width="34" stroke-linecap="round"/><path d="${brook}" fill="none" stroke="#2f6aa0" stroke-width="22" stroke-linecap="round"/><path d="${brook}" fill="none" stroke="#7ab8e8" stroke-width="2.4" stroke-dasharray="18 26" opacity=".7"/>`;
  // stepping stones at the ford
  for (const [x, y] of [[434, 514], [452, 526], [470, 512], [446, 500]]) s += `<ellipse cx="${x}" cy="${y}" rx="7" ry="5" fill="#9a9ab0" stroke="#2a2a3a" stroke-width="1.5"/>`;
  // the trees: thick at the edges, never on the path, never on a stop
  const trees = [];
  for (let i = 0; i < 520; i++) {
    const x = -60 + rnd() * 1560, y = -40 + rnd() * 720, r = 13 + rnd() * 17;
    if (near(x, y, pts, 66) || (x < 380 && y > 470) || Math.hypot(x - 1150, y - 80) < 120) continue;
    let ok = true;
    for (let k = 0; k <= 40 && ok; k++) { const t = k / 40, a = Math.floor(t * (pts.length - 1)), b = Math.min(pts.length - 1, a + 1), u = t * (pts.length - 1) - a; if (Math.hypot(pts[a][0] + (pts[b][0] - pts[a][0]) * u - x, pts[a][1] + (pts[b][1] - pts[a][1]) * u - y) < r + 22) ok = false; }
    if (ok) trees.push([x, y, r, rnd()]);
  }
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r, k] of trees) s += k < 0.32 ? pine(x, y, r * 1.1, k < 0.16 ? "#1d4a34" : "#224f3a") : crown(x, y, r, ["#1f4d33", "#245a3a", "#1a432d", "#2a5f3c"][Math.floor(k * 4)], "#4f8a5a");
  // the willows at the ford
  for (const [x, y, r] of [[378, 556, 20], [520, 448, 18], [542, 556, 19]]) s += willow(x, y, r);
  // the path: a worn line of earth, lamplit
  s += `<path d="${path}" fill="none" stroke="#1a120a" stroke-width="20" stroke-linecap="round" opacity=".8"/><path d="${path}" fill="none" stroke="#6a5034" stroke-width="13" stroke-linecap="round"/>`;
  // the stretch into each stop is marked in its part's colour
  for (let i = 1; i < pts.length; i++) s += `<path d="${road([pts[i - 1], pts[i]])}" fill="none" stroke="${SECTIONS[stops[i].section].colour}" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" opacity=".85"/>`;
  // past the clearing the way goes on, into the deep wood (the second page)
  s += `<path d="M1180 70Q1260 40 1300 64T1470 30" fill="none" stroke="#6a5034" stroke-width="7" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>` + signpost(1300, 112, "Deep Wood");
  // fireflies
  for (let i = 0; i < 46; i++) s += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H).toFixed(0)}" r="${(1 + rnd() * 1.6).toFixed(1)}" fill="#fff3a0" opacity="${(0.3 + rnd() * 0.5).toFixed(2)}"/>`;
  return { s, path, pts, stops };
}

// the deep wood, past the Music Box: the last lantern by the old wall, a bank of foxgloves, the badgers' hill,
// the hollow oak, the tarn with the moon in it, the ring of stones, the charcoal burners' mounds, the gorge and
// its rope bridge, the frost, and at the top the glade where the Cuckoo Clock stands
function drawDeep() {
  let q = 29;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const stops = stopsOn(1), pts = stops.map((s) => s.at);
  const path = road(pts);
  const at = (n) => STOPS.find((S) => S.n === n).at;
  const [bx, by] = at(18), [cx, cy] = at(20), [tx, ty] = at(15), [fx, fy] = at(19);
  // the gorge: a crack from the top of the sheet to the bottom, just east of the bridge
  const gorge = [[bx + 70, -30], [bx + 40, 120], [bx + 48, by + 20], [bx + 20, 380], [bx + 60, 520], [bx + 30, 680]];
  const gx = (y) => { for (let i = 1; i < gorge.length; i++) if (y <= gorge[i][1]) { const [x0, y0] = gorge[i - 1], [x1, y1] = gorge[i]; return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0); } return gorge.at(-1)[0]; };
  let s = `<defs>
    <radialGradient id="fm-ground" cx=".5" cy=".55" r=".85"><stop offset="0" stop-color="#173f32"/><stop offset=".6" stop-color="#0e2a22"/><stop offset="1" stop-color="#061510"/></radialGradient>
    <radialGradient id="fm-glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".8"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-clear" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#4a6a3a"/><stop offset="1" stop-color="#4a6a3a" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-frost" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#dce8f8" stop-opacity=".55"/><stop offset=".7" stop-color="#b8c8e0" stop-opacity=".3"/><stop offset="1" stop-color="#b8c8e0" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-ring" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#a0c8ff" stop-opacity=".35"/><stop offset="1" stop-color="#a0c8ff" stop-opacity="0"/></radialGradient>
  </defs>`;
  s += `<rect x="-900" y="-500" width="3240" height="1640" fill="#061510"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#fm-ground)"/>`;
  // the glade at the top, the frost on the right, the tarn below the path
  s += `<ellipse cx="${cx + 5}" cy="${cy - 5}" rx="200" ry="115" fill="url(#fm-clear)"/><ellipse cx="${fx + 20}" cy="${fy + 20}" rx="190" ry="130" fill="url(#fm-frost)"/>`;
  const tarn = [tx + 40, ty + 95, 165, 62];
  s += `<ellipse cx="${tarn[0]}" cy="${tarn[1]}" rx="${tarn[2] + 10}" ry="${tarn[3] + 8}" fill="#0d2a3a"/><ellipse cx="${tarn[0]}" cy="${tarn[1]}" rx="${tarn[2]}" ry="${tarn[3]}" fill="#2a5a90"/><ellipse cx="${tarn[0] + 40}" cy="${tarn[1] + 6}" rx="16" ry="9" fill="#f4f0dc" opacity=".85"/>`;
  for (let i = 0; i < 9; i++) s += `<path d="M${(tarn[0] - 120 + i * 30).toFixed(0)} ${(tarn[1] - 30 + (i % 3) * 22).toFixed(0)}h${(10 + (i % 4) * 6).toFixed(0)}" stroke="#7ab8e8" stroke-width="1.8" opacity=".6"/>`;
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; s += `<circle cx="${(tarn[0] + Math.cos(a) * (tarn[2] - 20) * 0.9).toFixed(0)}" cy="${(tarn[1] + Math.sin(a) * (tarn[3] - 12) * 0.8).toFixed(0)}" r="5" fill="#3a7a48" opacity="${i % 3 ? 0.8 : 0}"/>`; }
  // the gorge, dark, the river far down in it
  const gd = `M${gorge.map(([x, y]) => `${x} ${y}`).join("L")}`;
  s += `<path d="${gd}" fill="none" stroke="#020806" stroke-width="58" stroke-linejoin="round"/><path d="${gd}" fill="none" stroke="#1a2a2a" stroke-width="44" stroke-linejoin="round"/><path d="${gd}" fill="none" stroke="#2f6aa0" stroke-width="5" stroke-dasharray="14 18" opacity=".7"/>`;
  // the way in from the clearing, through a gap in an old dry-stone wall, at the bottom left where the last lantern hangs
  s += `<path d="M40 700Q50 620 ${pts[0][0]} ${pts[0][1]}" fill="none" stroke="#6a5034" stroke-width="9" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>`;
  for (let row = 0; row < 2; row++) for (let x = -70 + row * 8; x < 160; x += 16) if (Math.abs(x - 58) > 22) s += `<ellipse cx="${x}" cy="${642 - row * 11 - x * 0.06}" rx="${9 - row * 1.5}" ry="${7 - row}" fill="${row ? "#7a7c70" : "#64665c"}" stroke="#1a1a16" stroke-width="2"/>`;
  // the trees: thick everywhere but the path, the stops, the water, the glade and the gorge
  const trees = [];
  for (let i = 0; i < 560; i++) {
    const x = -60 + rnd() * 1560, y = -40 + rnd() * 720, r = 13 + rnd() * 17;
    if (near(x, y, pts, 66) || Math.hypot(x - cx, y - cy) < 125 || ((x - tarn[0]) / (tarn[2] + 26)) ** 2 + ((y - tarn[1]) / (tarn[3] + 26)) ** 2 < 1 || Math.abs(x - gx(y)) < 44 + r || (x < 240 && y > 560)) continue;
    let ok = true;
    for (let k = 0; k <= 40 && ok; k++) { const t = k / 40, a = Math.floor(t * (pts.length - 1)), b = Math.min(pts.length - 1, a + 1), u = t * (pts.length - 1) - a; if (Math.hypot(pts[a][0] + (pts[b][0] - pts[a][0]) * u - x, pts[a][1] + (pts[b][1] - pts[a][1]) * u - y) < r + 22) ok = false; }
    if (ok) trees.push([x, y, r, rnd()]);
  }
  trees.sort((a, b) => a[1] - b[1]);
  for (const [x, y, r, k] of trees) {
    const snowy = Math.hypot(x - fx - 20, y - fy - 20) < 170;
    if (snowy) s += pine(x, y, r * 1.05, "#2a4a4a") + `<path d="M${x.toFixed(0)} ${(y - r).toFixed(0)}l${(r * 0.4).toFixed(1)} ${(r * 0.7).toFixed(1)}h${(-r * 0.8).toFixed(1)}Z" fill="#eef4ff" opacity=".85"/>`;
    else s += k < 0.4 ? pine(x, y, r * 1.1, k < 0.2 ? "#1a4234" : "#1f4a3a") : crown(x, y, r, ["#1c4530", "#215036", "#173c2a", "#265a3a"][Math.floor(k * 4)], "#4a8058");
  }
  // what stands by each stop: foxgloves on the bank, the badgers' mounds, the hollow oak, the ring of stones, the kiln's smoke
  const [ax, ay] = at(12);
  for (let i = 0; i < 26; i++) s += `<circle cx="${(ax - 70 + rnd() * 140).toFixed(0)}" cy="${(ay - 70 + rnd() * 40).toFixed(0)}" r="${(2 + rnd() * 2).toFixed(1)}" fill="${["#d07ae0", "#e8a0c8", "#f0e0f0"][i % 3]}" opacity=".85"/>`;
  const [sx, sy] = at(13);
  for (const [dx, dy] of [[-62, 52], [48, 60], [70, -10]]) s += `<ellipse cx="${sx + dx}" cy="${sy + dy}" rx="20" ry="12" fill="#5a4430" stroke="#1a120a" stroke-width="2"/><ellipse cx="${sx + dx}" cy="${sy + dy + 2}" rx="6" ry="5" fill="#0c0806"/>`;
  const [ox, oy] = at(14);
  s += crown(ox + 62, oy - 70, 40, "#2a5a3a", "#6a9a5a") + `<circle cx="${ox + 58}" cy="${oy - 74}" r="9" fill="#ffb060" opacity=".9"/>`;
  const [rx, ry] = at(16);
  s += `<ellipse cx="${rx - 80}" cy="${ry - 60}" rx="56" ry="34" fill="url(#fm-ring)"/>`;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; s += `<ellipse cx="${(rx - 80 + Math.cos(a) * 44).toFixed(0)}" cy="${(ry - 60 + Math.sin(a) * 26).toFixed(0)}" rx="6" ry="8" fill="#9a9cb0" stroke="#2a2a3a" stroke-width="1.6"/>`; }
  const [kx, ky] = at(17);
  for (const [dx, dy] of [[70, 40], [-60, 62]]) s += `<ellipse cx="${kx + dx}" cy="${ky + dy}" rx="22" ry="13" fill="#2a2420" stroke="#120c08" stroke-width="2"/><circle cx="${kx + dx - 6}" cy="${ky + dy + 3}" r="2.4" fill="#ff8a3a"/><path d="M${kx + dx} ${ky + dy - 12}q-6-8 0-14t0-14" stroke="#c8c0c8" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>`;
  // the path: a worn line of earth, lamplit; the rope bridge where it crosses the gorge
  s += `<path d="${path}" fill="none" stroke="#1a120a" stroke-width="20" stroke-linecap="round" opacity=".8"/><path d="${path}" fill="none" stroke="#6a5034" stroke-width="13" stroke-linecap="round"/>`;
  const bm = [bx + 32, by + 12], bn = [bx + 92, by + 34], ang = (Math.atan2(bn[1] - bm[1], bn[0] - bm[0]) * 180) / Math.PI;
  s += `<g transform="translate(${(bm[0] + bn[0]) / 2} ${(bm[1] + bn[1]) / 2}) rotate(${ang.toFixed(1)})"><rect x="-44" y="-9" width="88" height="18" fill="#2a1a0a"/>`;
  for (let i = 0; i < 11; i++) s += `<rect x="${-42 + i * 8}" y="-8" width="5" height="16" fill="#8a6440"/>`;
  s += `<path d="M-46-10Q0-4 46-10M-46 10Q0 16 46 10" stroke="#c8a878" stroke-width="2.4" fill="none"/></g>`;
  for (let i = 1; i < pts.length; i++) s += `<path d="${road([pts[i - 1], pts[i]])}" fill="none" stroke="${SECTIONS[stops[i].section].colour}" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" opacity=".85"/>`;
  s += signpost(92, 616, "Clearing", true);
  // fireflies, and snow over the frost
  for (let i = 0; i < 40; i++) s += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H).toFixed(0)}" r="${(1 + rnd() * 1.6).toFixed(1)}" fill="#fff3a0" opacity="${(0.3 + rnd() * 0.5).toFixed(2)}"/>`;
  for (let i = 0; i < 30; i++) s += `<circle cx="${(fx - 150 + rnd() * 340).toFixed(0)}" cy="${(fy - 110 + rnd() * 260).toFixed(0)}" r="${(1 + rnd() * 1.4).toFixed(1)}" fill="#ffffff" opacity="${(0.4 + rnd() * 0.4).toFixed(2)}"/>`;
  return { s, path, pts, stops };
}

// the forest's book (piece-map.js): the key's four entries where they always stood
export const FOREST = { id: "forest", word: "Forest map", STOPS, SECTIONS, PAGES, pageOfStop, MARK, draw: (p) => (p === 0 ? drawPath() : drawDeep()), legend: { at: [0, 156, 300, 444], w: 700 } };
export const createForestMap = (X) => createPieceMap(X, FOREST);
