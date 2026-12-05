// The map of a piece campaign (campaigns.js): its way through a country of its own, drawn from above at night, a
// page for every stretch of it with a tab each, as the street maps have. Each stop is coloured by the part of the
// piece it plays; the wizard's hat stands on the one you have chosen. It uses the map screen the street map uses
// (the bar below it, its buttons, the keys), so the maps work alike. What a map looks like is its BOOK:
//
//   id        the sheet's data-map ("forest", "marsh"), word: what the map is called ("Forest map")
//   STOPS     [{ n, name, section, at: [x, y] on its page's 1440 by 640 sheet, page, boss }], one a level
//   SECTIONS  { key: { name, colour, deep, boss } }, PAGES [{ name, short, from, to }], pageOfStop(n)
//   MARK      { n: svg }: the little picture of a stop's place
//   draw(p)   the page itself, drawn once: { s: its svg, path, pts, stops }
//   legend    where the key's entries stand on a wide screen ({ at: [x...], w }), else spaced by their words
//
// Für Elise's forest (elise-map.js) and Feux follets' marsh (feux-map.js) are books of it.
import { HAT } from "./icons.js";
import { engrave, paint } from "./notation.js";
import { buildPhrase } from "./phrases.js";

const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
export const W = 1440, H = 640;

// the road from stop to stop, a little curved, like a path walked into a wood
export function road(pts) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    d += ` Q${((ax + bx) / 2 + (by - ay) * 0.28).toFixed(1)} ${((ay + by) / 2 - (bx - ax) * 0.2).toFixed(1)} ${bx} ${by}`;
  }
  return d;
}
export const near = (x, y, pts, r) => pts.some(([px, py]) => Math.hypot(px - x, py - y) < r);
// a lantern on a hook by each stop: lit once the stop is open
export const lantern = (x, y, on) => `<g transform="translate(${x} ${y})">${on ? `<circle r="26" fill="url(#fm-glow)"/>` : ""}<path d="M0 -14v-8" stroke="#2a1a10" stroke-width="2"/><rect x="-5" y="-14" width="10" height="13" rx="2" fill="${on ? "#ffd27a" : "#4a4a3a"}" stroke="#2a1a10" stroke-width="2"/><path d="M-6 -14h12" stroke="#2a1a10" stroke-width="2.4"/></g>`;
// a signpost on its post, pointing on along the way (or back the way he came)
export const signpost = (x, y, text, back) => `<g transform="translate(${x} ${y})"><path d="M${back ? 72 : 0} 22V-14" stroke="#3a2412" stroke-width="5" stroke-linecap="round"/><path d="${back ? "M84-26h-78l-12 9 12 9h78Z" : "M-6-26h78l12 9-12 9h-78Z"}" fill="#8a6440" stroke="#2a1a0a" stroke-width="2.4"/><text class="fm-sign" x="${back ? 39 : 33}" y="-12" text-anchor="middle">${esc(text)}</text></g>`;
const LOCK = `<svg class="lk" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="8" rx="2" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;

export function createPieceMap(X, book) {
  const { CONFIG, sfx } = X, { STOPS, SECTIONS, PAGES, pageOfStop, MARK } = book;
  const levelOf = (n) => CONFIG.levels.find((l) => l.n === n);
  const M = { sel: 1 }, told = new Set(), pages = [];
  const drawn = (p) => pages[p] || (pages[p] = book.draw(p));
  // a narrow screen (a phone held upright) sees the stretch of the path round the chosen stop, nearer
  addEventListener("resize", () => { if ($("map-sheet")?.dataset.map === book.id && document.getElementById("map")?.classList.contains("show")) paintMap(); });

  function open(sel) {
    const r = X.run();
    X.UI().mapSel = M.sel = levelOf(sel || 0) ? sel : r.reached;
    X.leavePlay();
    X.show("map");
    X.startGalop();
    paintMap();
  }
  // a page is open once its first stop has been walked to
  // (or one of its stops won: a run from before Für Elise's twenty levels may have the Last Lantern won and the box still to beat)
  const opened = (r, k) => (r.reached >= PAGES[k].from || r.won.some((n) => n >= PAGES[k].from && n <= PAGES[k].to)) && CONFIG.levels.some((l) => l.n >= PAGES[k].from && l.n <= PAGES[k].to);
  // to another page by its tab: the stop he reached last on it
  function turnTo(k) {
    const r = X.run(), U = X.UI();
    if (k === pageOfStop(U.mapSel) || !PAGES[k] || !opened(r, k)) return;
    U.mapSel = M.sel = Math.max(PAGES[k].from, Math.min(r.reached, PAGES[k].to));
    sfx.deal?.();
    paintMap();
    X.nav().refresh(document.querySelector(`#map-sheet .mp-tab[data-page="${k}"]`));
  }
  // the key on a wide screen: the book's own places for its entries, or each after the words of the one before
  function legend(parts) {
    const L = book.legend;
    const at = L && L.at ? L.at : parts.reduce((a, [k, S], i) => { a.push(i ? a[i - 1] + 44 + ((S.boss ? "Boss" : parts[i - 1][0]) + ": " + parts[i - 1][1].name).length * 7.6 : 0); return a; }, []);
    const w = L && L.w ? L.w : Math.ceil(at.at(-1) + 60 + ((parts.at(-1)[1].boss ? "Boss" : parts.at(-1)[0]) + ": " + parts.at(-1)[1].name).length * 7.6);
    const key = parts.map(([k, S], i) => `<g transform="translate(${38 + at[i]} 34)"><circle r="10" fill="${S.deep}" stroke="${S.colour}" stroke-width="3"/><text class="fm-key" x="18" y="5">${S.boss ? "Boss" : k}: ${esc(S.name)}</text></g>`).join("");
    return `<g class="fm-legend"><rect x="14" y="10" width="${w}" height="48" rx="12" fill="${book.legendFill || "#06140ccc"}" stroke="#d9a44166"/>${key}</g>`;
  }

  function paintMap() {
    const r = X.run(), U = X.UI(), sel = (M.sel = U.mapSel), page = pageOfStop(sel), { s: base, pts, stops } = drawn(page), P = PAGES[page];
    const walked = stops.filter((t) => t.n <= r.reached).length, sheet = $("map-sheet");
    // where he had scrolled the near country to, on this page, kept while the chosen stop is still in sight
    const was = sheet.querySelector(":scope > .fm-scroll"), keep = was && sheet.dataset.map === book.id && +sheet.dataset.page === page ? [was.scrollLeft, was.scrollTop] : null;
    // the bar under the map first: how tall it is decides how much room the map has
    const L = levelOf(sel) || CONFIG.levels[0];
    paintBar(r, U, L);
    sheet.dataset.map = book.id;
    sheet.dataset.piece = "1";
    sheet.dataset.page = page;
    $("map").classList.remove("streets");              // the street maps' own layout (claude/maps) is not a piece's
    // a narrow screen (a phone) sees the country nearer, scrolling under the tabs as the street maps do, and the key goes up by them
    const room = sheet.getBoundingClientRect(), near = room.width < 1000 || room.width / Math.max(1, room.height - 60) < 1.35;
    // the parts of the piece, and this page's boss
    const parts = Object.entries(SECTIONS).filter(([, S]) => !S.boss || stops.some((t) => t.boss && SECTIONS[t.section] === S));
    // the tabs: the page's name, and one tab a page; a page not walked to yet is locked
    let tabs = `<div class="mp-tabs fm-tabs" role="tablist" aria-label="${esc(book.word)}s"><span class="mp-mapname"><small>${esc(book.word)} ${page + 1}</small>${esc(P.name)}</span>`;
    tabs += PAGES.map((Q, k) => { const ok = opened(r, k); return `<button type="button" class="mp-tab ${k === page ? "on" : ""} ${ok ? "" : "locked"}" data-page="${k}" role="tab" aria-selected="${k === page}" ${ok ? "" : "disabled"} title="${esc(Q.name)}${ok ? "" : ": not reached yet"}">${ok ? "" : LOCK}<b>${Q.from} to ${Q.to}</b></button>`; }).join("");
    if (near) tabs += `<span class="fm-keys">${parts.map(([k, S]) => `<span><i style="background:${S.deep};border-color:${S.colour}"></i>${S.boss ? "Boss" : k}: ${esc(S.name.replace("The ", ""))}</span>`).join("")}</span>`;
    sheet.innerHTML = tabs + "</div>";
    // all the country on a wide screen; on a narrow one the whole height of the row, or nearer if that is too small to
    // read, scrolled to the chosen stop
    const w = room.width, h = Math.max(1, room.height - sheet.firstElementChild.getBoundingClientRect().height), chosen = (stops.find((t) => t.n === sel) || stops[0]).at;
    const k = Math.max(h / H, 0.62);
    let s = near ? `<div class="fm-scroll"><svg viewBox="0 0 ${W} ${H}" class="fm-near" style="width:${Math.round(W * k)}px;height:${Math.round(H * k)}px">` : `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">`;
    s += base;
    if (walked > 1) s += `<path d="${road(pts.slice(0, walked))}" fill="none" stroke="#f2b632" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;
    if (!near) s += legend(parts);
    for (const stop of stops) {
      const [x, y] = stop.at, L = levelOf(stop.n), won = r.won.includes(stop.n), open = !!L && (stop.n <= r.reached || won), me = stop.n === sel, S = SECTIONS[stop.section];
      const R = (stop.boss ? 40 : 30) + (me ? 5 : 0);
      s += lantern(x + (stop.boss ? 52 : 40), y - 8, open);
      s += `<g class="pl fm-stop ${open ? "open" : L ? "lit" : "dark"} ${me ? "sel" : ""} ${stop.boss ? "boss" : ""}" data-n="${open ? stop.n : ""}" data-stop="${stop.n}" ${open ? 'data-nav="pick"' : ""} ${me ? "data-first" : ""} data-section="${stop.section}" transform="translate(${x} ${y})">`;
      if (open) s += `<circle r="${R + 34}" fill="url(#fm-glow)" opacity=".75"/>`;
      s += `<circle r="${R + 4}" fill="#04100a"/><circle class="disc" r="${R}" fill="${open ? S.deep : "#16261c"}" stroke="${me ? "#ffe9b0" : open ? S.colour : L ? "#5a6a4a" : S.colour + "66"}" stroke-width="${me ? 5 : 3.5}"/>`;
      s += `<g opacity="${open ? 1 : 0.4}" transform="scale(${(R / 30).toFixed(2)})">${MARK[stop.n] || ""}</g>`;
      s += `<text class="nm" y="${R + 21}" text-anchor="middle">${esc(stop.name)}</text>`;
      // its number; a boss's in its own colour, and "Boss" under its name
      s += `<circle cx="${-R * 0.8}" cy="${-R * 0.74}" r="${stop.boss ? 14 : 12}" fill="${open ? S.colour : "#2a3a2a"}" stroke="#04100a" stroke-width="2.5"/><text class="no" x="${-R * 0.8}" y="${-R * 0.74 + 5}" text-anchor="middle">${stop.n}</text>`;
      if (stop.boss) s += `<text class="fm-boss" y="${R + 40}" text-anchor="middle" fill="${S.colour}">Boss</text>`;
      if (won) s += `<g transform="translate(${R * 0.8} ${-R * 0.72})"><circle r="12" fill="#1f9a58" stroke="#04100a" stroke-width="2.5"/><path d="M-5 0l3.5 4.5 6.5-8" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      if (!L) s += `<text class="fm-soon" y="${R + (stop.boss ? 58 : 39)}" text-anchor="middle">soon</text>`;
      s += "</g>";
    }
    const at = (stops.find((t) => t.n === sel) || stops[0]).at;
    s += `<g id="map-hat" transform="translate(${at[0]} ${at[1] - 46})"><g class="bobhat">${HAT}</g></g></svg>${near ? "</div>" : ""}`;
    // the first time he comes to a page past the first, its name comes up, a new chapter
    const fresh = page > 0 && sel === P.from && r.reached === P.from && !r.won.includes(P.from) && !told.has(page);
    if (fresh) { told.add(page); s += `<div class="mp-chapter fm-chapter" data-nonav role="status"><small>${esc(book.word)} ${page + 1} · levels ${P.from} to ${P.to}</small><b>${esc(P.name)}</b><span>${esc(P.short)}</span></div>`; }
    sheet.insertAdjacentHTML("beforeend", s);
    const sc = sheet.querySelector(":scope > .fm-scroll");
    if (sc) {
      const cx = chosen[0] * k, cy = chosen[1] * k, seen = keep && cx - keep[0] > 50 && cx - keep[0] < w - 50 && cy - keep[1] > 50 && cy - keep[1] < h - 50;
      if (seen) [sc.scrollLeft, sc.scrollTop] = keep;
      else { sc.scrollLeft = cx - w / 2; sc.scrollTop = cy - h * 0.45; }
    }
    if (fresh) setTimeout(() => sheet.querySelector(":scope > .fm-chapter")?.remove(), 4200);
    for (const b of sheet.querySelectorAll(".fm-tabs .mp-tab:not([disabled])")) b.onclick = () => turnTo(+b.dataset.page);
    for (const g of document.querySelectorAll("#map-sheet .pl.open")) {
      const n = +g.dataset.n;
      g.addEventListener("click", () => { if (n === U.mapSel) U.okMap(); else { U.mapSel = n; sfx.tick(); paintMap(); } });
      g.addEventListener("navpick", () => { if (n !== U.mapSel) { U.mapSel = n; paintMap(); } });
      g.addEventListener("navpress", () => { U.mapSel = n; U.okMap(); });
    }
    goNote($("mp-note"));
    X.layFor(L);
    X.nav().refresh(document.querySelector("#map-sheet .pl.sel"));
  }
  // the bar under the map: the chosen level, the wizard, his kit
  function paintBar(r, U, L) {
    const Hd = CONFIG.hands[L.hand], best = r.best[L.n], S = SECTIONS[L.section] || Object.values(SECTIONS)[0];
    const both = L.waves.some((w) => w.hand && w.hand !== L.hand) || (L.boss && Object.keys(L.sets || {}).length > 1);
    $("mp-hand").textContent = `Level ${L.n}, ${both ? "both hands" : Hd.name.toLowerCase()}, ${S.name.toLowerCase()}${S.boss ? ", the boss" : ""}`;
    $("mp-name").textContent = L.name;
    $("mp-notes").innerHTML = `${esc(L.idea || "")}${L.names && L.names.length ? `<br><small>${esc(L.names.slice(0, 4).join(" · "))}</small>` : ""}${best ? `<br><small>Best: ${Math.round(best.acc * 100)}% right</small>` : ""}`;
    $("mp-line").innerHTML = `<b>${esc(CONFIG.wizards[r.wizard].name)}</b>, level ${r.xp.level} <span>${r.gold} coins</span>${r.allies.length ? `<span class="al">${r.allies.length > CONFIG.allies.chips ? `${r.allies.length} soldiers` : r.allies.map((a) => esc(a.name)).join(", ")}</span>` : ""}${r.staff ? `<span>staff +${r.staff}</span>` : ""}`;
    $("mp-cards").innerHTML = U.kitRow(r.cards) || `<em>No cards yet: three to choose from after every level</em>`;
  }

  // middle C begins, on a piece's map as on the street map
  let go = null;
  async function goNote(el) {
    if (!el) return;
    if (!go) go = engrave(buildPhrase("go-c4", { text: "C4q", hand: "r", name: "Middle C" }));
    const e = await go, h = 54, k = h / 9.4, c = document.createElement("canvas"), d = Math.min(2, devicePixelRatio || 1) * 1.5;
    c.width = Math.ceil(e.w * k * d); c.height = Math.ceil(h * d); c.style.cssText = `width:${e.w * k}px;height:${h}px`;
    const x = c.getContext("2d"); x.scale(k * d, k * d); x.translate(0, 2.5); paint(x, e, "#1a1220", () => "#1a1220", "#5c4a52");
    el.replaceChildren(c);
  }

  return { open, paint: paintMap, turnTo, book };
}
