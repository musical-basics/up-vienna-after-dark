// The forest map: Für Elise's way through the woods beyond the city gate, drawn from
// above at night. Ten stops and the clearing, each coloured by the part of the piece it
// plays; the wizard's hat stands on the one you have chosen. It uses the map screen the
// street map uses (the bar below it, its buttons, the keys), so the two work alike.
import { STOPS, SECTIONS } from "./elise.js";
import { HAT } from "./icons.js";
import { engrave, paint } from "./notation.js";
import { buildPhrase } from "./phrases.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const W = 1440, H = 640;

// the road from stop to stop, a little curved, like a path walked into a wood
function road(pts) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    d += ` Q${((ax + bx) / 2 + (by - ay) * 0.28).toFixed(1)} ${((ay + by) / 2 - (bx - ax) * 0.2).toFixed(1)} ${bx} ${by}`;
  }
  return d;
}
const near = (x, y, pts, r) => pts.some(([px, py]) => Math.hypot(px - x, py - y) < r);

// a tree seen from above: a dark rim, its crown, a lamplit edge
const crown = (x, y, r, c, rim) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><circle r="${(r + 3).toFixed(1)}" fill="#04100a" opacity=".55" cx="4" cy="6"/><circle r="${r.toFixed(1)}" fill="${c}"/><circle r="${(r * 0.62).toFixed(1)}" cx="${(-r * 0.22).toFixed(1)}" cy="${(-r * 0.24).toFixed(1)}" fill="${rim}" opacity=".55"/></g>`;
const pine = (x, y, r, c) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><path d="M0 ${-r}L${r * 0.8} ${r * 0.7}L${-r * 0.8} ${r * 0.7}Z" fill="#04100a" opacity=".5" transform="translate(4 6)"/><path d="M0 ${-r}L${r * 0.8} ${r * 0.7}L${-r * 0.8} ${r * 0.7}Z" fill="${c}"/><path d="M0 ${-r * 0.5}L${r * 0.5} ${r * 0.35}L${-r * 0.5} ${r * 0.35}Z" fill="#ffffff" opacity=".06"/></g>`;
const willow = (x, y, r) => {
  // a round crown with its long strands hanging down over the water
  let s = `<g transform="translate(${x} ${y})"><ellipse rx="${r + 3}" ry="${r * 0.8}" fill="#04100a" opacity=".45" cx="4" cy="${r * 0.9}"/><circle r="${r * 0.85}" fill="#2f6a46"/>`;
  for (let i = 0; i < 11; i++) { const dx = (i / 10 - 0.5) * r * 1.7, top = -Math.sqrt(Math.max(0, (r * 0.85) ** 2 - dx * dx)) * 0.7; s += `<path d="M${dx.toFixed(1)} ${top.toFixed(1)}Q${(dx * 1.15).toFixed(1)} ${(r * 0.3).toFixed(1)} ${(dx * 1.05).toFixed(1)} ${(r * (1 + (i % 3) * 0.08)).toFixed(1)}" stroke="#6fae6c" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".7"/>`; }
  return s + "</g>";
};
const lantern = (x, y, on) => `<g transform="translate(${x} ${y})">${on ? `<circle r="26" fill="url(#fm-glow)"/>` : ""}<path d="M0 -14v-8" stroke="#2a1a10" stroke-width="2"/><rect x="-5" y="-14" width="10" height="13" rx="2" fill="${on ? "#ffd27a" : "#4a4a3a"}" stroke="#2a1a10" stroke-width="2"/><path d="M-6 -14h12" stroke="#2a1a10" stroke-width="2.4"/></g>`;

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
  10: `<path d="M0-2v-10" stroke="#3a2a1a" stroke-width="2.4"/><rect x="-6" y="-2" width="12" height="14" rx="2" fill="#ffd27a" stroke="#3a2a1a" stroke-width="2"/>`,
  11: `<rect x="-16" y="-4" width="32" height="16" rx="3" fill="#a0522d" stroke="#3a1a10" stroke-width="2"/><path d="M-16 0h32" stroke="#ffd27a" stroke-width="2"/><path d="M0-4v-7" stroke="#3a1a10" stroke-width="2"/><circle cx="0" cy="-14" r="4" fill="#ffd8e0"/><path d="M-6-9q6-4 12 0" stroke="#ffd8e0" stroke-width="2" fill="none"/><path d="M18 2h5" stroke="#d9a441" stroke-width="3" stroke-linecap="round"/>`,
};

// the wood itself: drawn once, the same every time
let woods = null;
function drawWoods() {
  if (woods) return woods;
  let q = 11;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const pts = STOPS.map((s) => s.at);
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
  for (let i = 1; i < pts.length; i++) s += `<path d="${road([pts[i - 1], pts[i]])}" fill="none" stroke="${SECTIONS[STOPS[i].section].colour}" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" opacity=".85"/>`;
  // fireflies
  for (let i = 0; i < 46; i++) s += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H).toFixed(0)}" r="${(1 + rnd() * 1.6).toFixed(1)}" fill="#fff3a0" opacity="${(0.3 + rnd() * 0.5).toFixed(2)}"/>`;
  woods = { s, path, pts };
  return woods;
}

export function createForestMap(X) {
  const { CONFIG, sfx } = X;
  const levelOf = (n) => CONFIG.levels.find((l) => l.n === n);
  const M = { sel: 1 };
  // a narrow screen (a phone held upright) sees the stretch of the path round the chosen stop, nearer
  addEventListener("resize", () => { if ($("map-sheet")?.dataset.map === "forest" && document.getElementById("map")?.classList.contains("show")) paintMap(); });

  function open(sel) {
    const r = X.run();
    X.UI().mapSel = M.sel = levelOf(sel || 0) ? sel : r.reached;
    X.leavePlay();
    X.show("map");
    X.startGalop();
    paintMap();
  }

  function paintMap() {
    const r = X.run(), U = X.UI(), sel = (M.sel = U.mapSel), { s: base, pts } = drawWoods();
    const walked = Math.max(1, Math.min(STOPS.length, r.reached));
    const box = $("map-sheet").getBoundingClientRect(), aspect = box.height > 0 ? box.width / box.height : W / H, near = aspect < 1.35;
    const vw = near ? Math.max(560, Math.round(H * aspect * 1.05)) : W, chosen = (STOPS.find((t) => t.n === sel) || STOPS[0]).at;
    const x0 = near ? Math.round(Math.min(W - vw, Math.max(0, chosen[0] - vw / 2))) : 0;
    let s = `<svg viewBox="${x0} 0 ${vw} ${H}" preserveAspectRatio="xMidYMid ${near ? "slice" : "meet"}" class="${near ? "fm-near" : ""}">${base}`;
    s += `<path d="${road(pts.slice(0, walked))}" fill="none" stroke="#f2b632" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;
    // the parts of the piece, beside the path
    const parts = Object.entries(SECTIONS), step = near ? [0, 128, 256, 384] : [0, 156, 300, 444];
    const key = parts.map(([k, S], i) => `<g transform="translate(${x0 + 38 + step[i]} 34)"><circle r="10" fill="${S.deep}" stroke="${S.colour}" stroke-width="3"/><text class="fm-key" x="18" y="5">${k === "X" ? "Boss" : k}: ${esc(near ? S.name.replace("The ", "") : S.name)}</text></g>`).join("");
    s += `<g class="fm-legend"><rect x="${x0 + 14}" y="10" width="${near ? 540 : 680}" height="48" rx="12" fill="#06140ccc" stroke="#d9a44166"/>${key}</g>`;
    for (const stop of STOPS) {
      const [x, y] = stop.at, L = levelOf(stop.n), open = !!L && stop.n <= r.reached, won = r.won.includes(stop.n), me = stop.n === sel, S = SECTIONS[stop.section];
      const R = (stop.boss ? 40 : 30) + (me ? 5 : 0);
      s += lantern(x + (stop.boss ? 52 : 40), y - 8, open);
      s += `<g class="pl fm-stop ${open ? "open" : L ? "lit" : "dark"} ${me ? "sel" : ""}" data-n="${open ? stop.n : ""}" ${open ? 'data-nav="pick"' : ""} ${me ? "data-first" : ""} data-section="${stop.section}" transform="translate(${x} ${y})">`;
      if (open) s += `<circle r="${R + 34}" fill="url(#fm-glow)" opacity=".75"/>`;
      s += `<circle r="${R + 4}" fill="#04100a"/><circle class="disc" r="${R}" fill="${open ? S.deep : "#16261c"}" stroke="${me ? "#ffe9b0" : open ? S.colour : L ? "#5a6a4a" : S.colour + "66"}" stroke-width="${me ? 5 : 3.5}"/>`;
      s += `<g opacity="${open ? 1 : 0.4}" transform="scale(${(R / 30).toFixed(2)})">${MARK[stop.n] || ""}</g>`;
      s += `<text class="nm" y="${R + 21}" text-anchor="middle">${esc(stop.name)}</text>`;
      if (!stop.boss) s += `<circle cx="${-R * 0.8}" cy="${-R * 0.74}" r="12" fill="${open ? S.colour : "#2a3a2a"}" stroke="#04100a" stroke-width="2.5"/><text class="no" x="${-R * 0.8}" y="${-R * 0.74 + 5}" text-anchor="middle">${stop.n}</text>`;
      if (won) s += `<g transform="translate(${R * 0.8} ${-R * 0.72})"><circle r="12" fill="#1f9a58" stroke="#04100a" stroke-width="2.5"/><path d="M-5 0l3.5 4.5 6.5-8" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      if (!L) s += `<text class="fm-soon" y="${R + 39}" text-anchor="middle">soon</text>`;
      s += "</g>";
    }
    const at = (STOPS.find((t) => t.n === sel) || STOPS[0]).at;
    s += `<g id="map-hat" transform="translate(${at[0]} ${at[1] - 46})"><g class="bobhat">${HAT}</g></g></svg>`;
    $("map-sheet").innerHTML = s;
    $("map-sheet").dataset.map = "forest";
    $("map").classList.remove("streets");              // the street maps' own layout (claude/maps) is not the forest's
    for (const g of document.querySelectorAll("#map-sheet .pl.open")) {
      const n = +g.dataset.n;
      g.addEventListener("click", () => { if (n === U.mapSel) U.okMap(); else { U.mapSel = n; sfx.tick(); paintMap(); } });
      g.addEventListener("navpick", () => { if (n !== U.mapSel) { U.mapSel = n; paintMap(); } });
      g.addEventListener("navpress", () => { U.mapSel = n; U.okMap(); });
    }
    const L = levelOf(sel) || CONFIG.levels[0], Hd = CONFIG.hands[L.hand], best = r.best[L.n], S = SECTIONS[L.section] || SECTIONS.A;
    const both = L.waves.some((w) => w.hand && w.hand !== L.hand);
    $("mp-hand").textContent = `Level ${L.n}, ${both ? "both hands" : Hd.name.toLowerCase()}, ${S.name.toLowerCase()}`;
    $("mp-name").textContent = L.name;
    $("mp-notes").innerHTML = `${esc(L.idea || "")}${L.names && L.names.length ? `<br><small>${esc(L.names.slice(0, 4).join(" · "))}</small>` : ""}${best ? `<br><small>Best: ${Math.round(best.acc * 100)}% right</small>` : ""}`;
    $("mp-line").innerHTML = `<b>${esc(CONFIG.wizards[r.wizard].name)}</b>, level ${r.xp.level} <span>${r.gold} coins</span>${r.allies.length ? `<span class="al">${r.allies.length > CONFIG.allies.chips ? `${r.allies.length} soldiers` : r.allies.map((a) => esc(a.name)).join(", ")}</span>` : ""}${r.staff ? `<span>staff +${r.staff}</span>` : ""}`;
    $("mp-cards").innerHTML = U.kitRow(r.cards) || `<em>No cards yet: three to choose from after every level</em>`;
    goNote($("mp-note"));
    X.layFor(L);
    X.nav().refresh(document.querySelector("#map-sheet .pl.sel"));
  }

  // middle C begins, on the forest map as on the street map
  let go = null;
  async function goNote(el) {
    if (!el) return;
    if (!go) go = engrave(buildPhrase("go-c4", { text: "C4q", hand: "r", name: "Middle C" }));
    const e = await go, h = 54, k = h / 9.4, c = document.createElement("canvas"), d = Math.min(2, devicePixelRatio || 1) * 1.5;
    c.width = Math.ceil(e.w * k * d); c.height = Math.ceil(h * d); c.style.cssText = `width:${e.w * k}px;height:${h}px`;
    const x = c.getContext("2d"); x.scale(k * d, k * d); x.translate(0, 2.5); paint(x, e, "#1a1220", () => "#1a1220", "#5c4a52");
    el.replaceChildren(c);
  }

  return { open, paint: paintMap };
}
