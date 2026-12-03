// The screens of a campaign: the wizards, the street map, the cards after a level,
// recruitment, the shop. The rules are in campaign.js and convert.js; here they get a face.
import * as camp from "./campaign.js";
import * as con from "./convert.js";
import { words, nameOfCard, mostOf, levelOfCard, powersOf } from "./powers.js";
import { engrave, paint } from "./notation.js";
import { letterOf, nameOf } from "./phrases.js";
import { CARD, SPELL, PLACE, HAT, SHOP, GHOST } from "./icons.js";
import { KIND, clamp, TAU, smooth } from "./art/kit.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// where each place lies on the map, along the way through the city (1440 x 640)
export const ORDER = [
  "vineyard", "gate", "street", "alley", "market", "kaffeehaus", "fair", "workshop", "rooftops", "clocktower", "snow", "river", "cemetery", "maze", "opera",
  "library", "gloriette", "catacombs", "naschmarkt", "carousel", "harbor", "ridinghall", "palmhouse", "belvedere", "organloft", "tramdepot", "theatre", "observatory", "canal", "citadel",
];
export const FOREST_ORDER = [
  "meadow", "birchgrove", "mossbridge", "wildflower", "hollowoak",
  "pineravine", "fireflybrook", "ruinglade", "moonravine", "thornwood", "maestroglade",
];
const AT = {
  vineyard: [108, 92], gate: [348, 82], street: [596, 94], alley: [840, 82], market: [1086, 94], kaffeehaus: [1328, 84],
  fair: [1322, 204], workshop: [1084, 198], rooftops: [842, 208], clocktower: [598, 198], snow: [350, 208], river: [112, 202],
  cemetery: [110, 322], maze: [352, 314], opera: [598, 324], library: [842, 314], gloriette: [1086, 324], catacombs: [1326, 316],
  naschmarkt: [1324, 436], carousel: [1084, 430], harbor: [840, 442], ridinghall: [596, 432], palmhouse: [352, 442], belvedere: [110, 434],
  organloft: [112, 554], tramdepot: [352, 548], theatre: [598, 558], observatory: [842, 548], canal: [1086, 558], citadel: [1326, 548],
};
const FOREST_AT = {
  meadow: [132, 138], birchgrove: [396, 92], mossbridge: [668, 146], wildflower: [940, 92], hollowoak: [1252, 134],
  pineravine: [1292, 338], fireflybrook: [1004, 386], ruinglade: [722, 326], moonravine: [436, 382], thornwood: [164, 340],
  maestroglade: [720, 526],
};

export function createCampaignUI(X) {
  const { G, CONFIG, sfx, show } = X;
  const U = { pick: 1, mapSel: 1, deal: null, rec: null };
  const levelOf = (n) => CONFIG.levels.find((l) => l.n === n);
  const run = () => X.run();

  /* ------------------------------------------------------- one note, engraved -- */
  const single = (midi, hand) => {
    const L = CONFIG.levels.find((l) => l.hand === hand);
    if (L?.extra?.["heal:" + midi]) return L.extra["heal:" + midi];
    const alt = CONFIG.levels.find((l) => l.extras?.[hand]?.["heal:" + midi]);
    return alt ? alt.extras[hand]["heal:" + midi] : CONFIG.levels[0]?.extra?.["heal:" + midi];
  };
  async function noteInto(el, midi, hand, h = 64) {
    const p = single(midi, hand);
    if (!p || !el) return;
    const e = await engrave(p), k = h / 9.4, top = 2.5, c = document.createElement("canvas"), d = Math.min(2, devicePixelRatio || 1) * 1.5;
    c.width = Math.ceil(e.w * k * d); c.height = Math.ceil(h * d); c.style.cssText = `width:${e.w * k}px;height:${h}px`;
    const x = c.getContext("2d"); x.scale(k * d, k * d); x.translate(0, top); paint(x, e, "#1a1220", () => "#1a1220", "#5c4a52");
    el.replaceChildren(c);
  }
  // the note that begins things on the map and the shelf of wizards
  const goNote = () => 60;                                    // middle C presses, whatever the hand

  /* --------------------------------------------------------------- the wizards -- */
  const STATS = [["hp", "Health", 0.6, 1.4], ["damage", "Damage", 0.7, 1.3], ["attack", "Attack speed", 0.6, 1.45], ["walk", "Walking", 0.7, 1.35], ["pickup", "Coin pickup", 0.4, 2.4], ["exp", "Experience", 0.6, 1.5]];
  U.openWizards = (back, opts = {}) => {
    U.back = back; U.wzNew = !!opts.fresh; U.pick = run().wizard;
    show("wizards");
    X.startGalop();
    paintWizards();
    noteInto($("wz-note"), 60, "r", 54);
    $("wz-ok-t").textContent = opts.fresh ? "Begin" : "This one";
    $("wz-back").textContent = "Back";
  };
  function paintWizards() {
    const Z = CONFIG.wizards[U.pick], S = CONFIG.spells[Z.spell], D = X.wizards()[U.pick];
    $("wz-name").textContent = Z.name;
    $("wz-line").textContent = D.line + ".";
    $("wz-spell").innerHTML = `${SPELL[Z.spell]}<span><b>${S.name}</b>${S.says}</span>`;
    $("wz-stats").innerHTML = STATS.map(([k, name, lo, hi]) => { const v = Z[k], f = clamp((v - lo) / (hi - lo)), e = clamp((1 - lo) / (hi - lo)); return `<div class="st ${v > 1 ? "up" : v < 1 ? "dn" : ""}"><span>${name}</span><i><u style="width:${Math.round(f * 100)}%"></u><em style="left:${Math.round(e * 100)}%"></em></i></div>`; }).join("");
    const M = CONFIG.hands.r.move;
    $("wz-hint").textContent = `${nameOf(M.left)} and ${nameOf(M.right)} or the arrows to look, middle C to choose`;
    $("wz-ok").classList.toggle("is", U.pick === run().wizard);
  }
  U.lookWizard = (d) => { U.pick = ((U.pick - 1 + d + 7) % 7) + 1; sfx.tick(); paintWizards(); };
  U.setWizard = (n) => { if (!CONFIG.wizards[n] || n === U.pick) return; U.pick = n; sfx.tick(); paintWizards(); };
  U.okWizard = () => {
    const fresh = U.wzNew;
    run().wizard = U.pick; X.saveRun(); X.setWizard(U.pick); sfx.levelup();
    if (fresh) return X.play(1);
    (U.back || X.toTitle)();
  };

  /* ---------------------------------------------------------------- the street map -- */
  U.openMap = (sel) => {
    const r = run();
    U.mapSel = levelOf(sel || 0) ? sel : r.reached;
    X.leavePlay();
    show("map");
    X.startGalop();
    paintMap();
  };
  U.paintMap = paintMap;
  const placeOfLevel = (n) => (levelOf(n) || CONFIG.levels[0]).setting;
  function paintMap() {
    const r = run(), isForest = X.campaignId?.() === "furelise";
    const order = isForest ? FOREST_ORDER : ORDER;
    const coords = isForest ? FOREST_AT : AT;
    const pts = order.map((id) => coords[id]), path = (to) => { let d = `M${pts[0]}`; for (let i = 1; i < to; i++) { const a = pts[i - 1], b = pts[i], mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.16, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.16; d += `Q${mx} ${my} ${b}`; } return d; };
    let s = isForest
      ? `<svg viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="mg" cx=".5" cy=".48" r=".78"><stop offset="0" stop-color="#1d5646"/><stop offset=".68" stop-color="#10362e"/><stop offset="1" stop-color="#071d1a"/></radialGradient><radialGradient id="ml"><stop offset="0" stop-color="#ffe680" stop-opacity=".75"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient></defs><rect x="-900" y="-500" width="3240" height="1640" fill="#09201c"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#mg)"/>`
      : `<svg viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="mg" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#27316e"/><stop offset=".7" stop-color="#151a48"/><stop offset="1" stop-color="#0b0e2c"/></radialGradient><radialGradient id="ml"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient></defs><rect x="-900" y="-500" width="3240" height="1640" fill="#141846"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#mg)"/>`;
    let q = 7; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
    if (isForest) {
      // enchanted forest clearing: wooded canopy rings, fireflies, meandering woodland brook
      for (let i = 0; i < 150; i++) {
        const x = -120 + rnd() * 1680, y = -40 + rnd() * 720, rad = 18 + rnd() * 34;
        s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad.toFixed(0)}" fill="${["#164438", "#1d5240", "#11362c"][i % 3]}" opacity=".68"/>`;
        if (rnd() < 0.24) s += `<circle cx="${(x + 8).toFixed(0)}" cy="${(y - 6).toFixed(0)}" r="3.2" fill="#ffe87a" opacity=".7"/>`;
      }
      s += `<path d="M-80 260C180 220 340 300 620 265 920 230 1120 310 1520 245" fill="none" stroke="#225f82" stroke-width="34" stroke-linecap="round" opacity=".68"/><path d="M-80 260C180 220 340 300 620 265 920 230 1120 310 1520 245" fill="none" stroke="#76c6e8" stroke-width="2.5" stroke-dasharray="22 30" opacity=".45"/>`;
      s += `<path d="${path(order.length)}" fill="none" stroke="#081a14" stroke-width="12" stroke-linecap="round"/><path d="${path(order.length)}" fill="none" stroke="#4a8a68" stroke-width="4" stroke-dasharray="4 14" stroke-linecap="round"/><path d="${path(Math.max(1, Math.min(order.length, r.reached)))}" fill="none" stroke="#f2b632" stroke-width="6" stroke-linecap="round"/>`;
    } else {
      // the city seen from above: blocks, a ring of streets, the river, the hills
      for (let i = 0; i < 260; i++) { const x = -160 + rnd() * 1760, y = -60 + rnd() * 760, w = 22 + rnd() * 44, h = 16 + rnd() * 30; s += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="3" fill="${["#1e2560", "#232b6a", "#1a2054"][i % 3]}" transform="rotate(${((rnd() - 0.5) * 24).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; if (rnd() < 0.3) s += `<rect x="${(x + 6).toFixed(0)}" y="${(y + 5).toFixed(0)}" width="4" height="5" fill="#ffca70" opacity=".7"/>`; }
      s += `<path d="M-20 70C70 20 190 40 250 110 190 120 120 250 -20 260Z" fill="#1c4a44" opacity=".8"/><path d="M1010-20C1030 60 1180 40 1210 130 1240 220 1400 250 1470 330" fill="none" stroke="#2f5a9a" stroke-width="46" stroke-linecap="round" opacity=".75"/><path d="M1010-20C1030 60 1180 40 1210 130 1240 220 1400 250 1470 330" fill="none" stroke="#5a8ac8" stroke-width="3" stroke-dasharray="26 34" opacity=".5"/><ellipse cx="640" cy="330" rx="430" ry="246" fill="none" stroke="#3a448c" stroke-width="20" opacity=".55"/><ellipse cx="640" cy="330" rx="430" ry="246" fill="none" stroke="#151a48" stroke-width="2" stroke-dasharray="10 12" opacity=".8"/>`;
      s += `<path d="${path(order.length)}" fill="none" stroke="#080a24" stroke-width="11" stroke-linecap="round"/><path d="${path(order.length)}" fill="none" stroke="#5a64a8" stroke-width="4" stroke-dasharray="3 14" stroke-linecap="round"/><path d="${path(Math.max(1, Math.min(order.length, r.reached)))}" fill="none" stroke="#f2b632" stroke-width="6" stroke-linecap="round"/>`;
      for (let n = order.length; n < Math.min(CONFIG.levels.length, r.reached + 1); n++) { const a = coords[placeOfLevel(n)], b = coords[placeOfLevel(n + 1)]; if (!a || !b || a === b) continue; const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * (n % 2 ? 0.16 : -0.16), my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * (n % 2 ? 0.16 : -0.16), on = n < r.reached; s += `<path d="M${a}Q${mx} ${my} ${b}" fill="none" stroke="#080a24" stroke-width="7" stroke-linecap="round" opacity=".55"/><path d="M${a}Q${mx} ${my} ${b}" fill="none" stroke="${on ? "#d9a6ff" : "#7a80c8"}" stroke-width="${n > r.reached - 3 ? 4 : 2.5}" opacity="${n > r.reached - 3 ? 0.95 : 0.35}" stroke-dasharray="${on ? "10 6" : "2 10"}" stroke-linecap="round"/>`; }
    }
    order.forEach((id, i) => {
      const n = i + 1, [x, y] = coords[id], L = levelOf(n), open = L && n <= r.reached, won = r.won.includes(n), here = placeOfLevel(U.mapSel) === id, sel = n === U.mapSel, again = isForest ? [] : CONFIG.levels.filter((l) => l.setting === id && l.n !== n), name = (X.settings()[id] || { name: id }).name.replace(/^The /, "");
      const R = here ? (isForest ? 38 : 35) : (isForest ? 33 : 29);
      s += `<g class="pl ${open ? "open" : L ? "lit" : "dark"} ${sel ? "sel" : ""}" data-n="${open ? n : ""}" ${open ? 'data-nav="pick"' : ""} ${sel ? "data-first" : ""} transform="translate(${x} ${y})">`;
      if (L) s += `<circle r="${open ? 68 : 48}" fill="url(#ml)" opacity="${open ? 0.95 : 0.45}"/>`;
      s += `<circle r="${R + 4}" fill="#080a24"/><circle r="${R}" fill="${open ? (isForest ? "#1f5a46" : "#2c3a8a") : L ? "#222a60" : "#161a40"}" stroke="${here ? "#ffe9b0" : open ? "#d9a441" : L ? "#7a6a4a" : "#2c3468"}" stroke-width="${here ? 5 : 3}"/><g transform="scale(${(R * 1.48) / 100}) translate(-50 -52)" opacity="${open ? 1 : L ? 0.72 : 0.22}"><clipPath id="cp${n}"><circle cx="50" cy="52" r="64"/></clipPath><g clip-path="url(#cp${n})">${PLACE[id]}</g></g>`;
      s += `<g transform="translate(0 ${R + 17})"><text class="nm" y="4" text-anchor="middle">${esc(name.charAt(0).toUpperCase() + name.slice(1))}</text></g>`;
      if (L) s += `<circle cx="${-R * 0.78}" cy="${-R * 0.72}" r="13" fill="${open ? "#f2b632" : "#5a4a2a"}" stroke="#080a24" stroke-width="2.5"/><text class="no" x="${-R * 0.78}" y="${-R * 0.72 + 5}" text-anchor="middle">${n}</text>`;
      if (won) s += `<g transform="translate(${R * 0.78} ${-R * 0.7})"><circle r="12" fill="#1f9a58" stroke="#080a24" stroke-width="2.5"/><path d="M-5 0l3.5 4.5 6.5-8" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
      if (L && L.boss) s += `<g transform="translate(${-R * 0.8} ${R * 0.66})"><circle r="12" fill="#a81c2c" stroke="#080a24" stroke-width="2.5"/><path d="M-6 4a6 7 0 0 1 12 0l1.5 3h-15zM-1.5-4a1.5 1.5 0 0 1 3 0" fill="#ffe08a"/></g>`;
      if (L && L.recruit) s += `<g transform="translate(${-R * 0.8} ${R * 0.66})"><circle r="12" fill="#2fae6a" stroke="#080a24" stroke-width="2.5"/><path d="M-4.5 5L4.5-5M1.5-6.5l4.5 4.5M-6 2l4.5 4.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>`;
      s += "</g>";
      again.forEach((l, k) => {
        const on = l.n <= r.reached;
        const step = again.length >= 2 ? 36 : 30, start = again.length >= 2 ? -24 : -8;
        const a = (start + k * step) * (Math.PI / 180), rad = R + 10;
        const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad, me = l.n === U.mapSel, done = r.won.includes(l.n);
        s += `<g class="lv ${on ? "open" : "dark"} ${me ? "sel" : ""}" data-n="${on ? l.n : ""}" ${on ? 'data-nav="pick"' : ""} ${me ? "data-first" : ""} transform="translate(${px.toFixed(1)} ${py.toFixed(1)})"><circle r="${me ? 15 : 12.5}" fill="#080a24"/><circle class="disc" r="${me ? 13 : 10.5}" fill="${!on ? "#2c3468" : l.boss ? "#c8323f" : done ? "#1f9a58" : "#d9a6ff"}" stroke="${me ? "#ffe9b0" : on ? "#ffffff66" : "#4a5494"}" stroke-width="${me ? 3 : 2}"/><text class="no" y="4.5" text-anchor="middle" fill="${on ? "#fff" : "#8a92c8"}">${l.n}</text></g>`;
      });
    });
    const [tx, ty] = coords[placeOfLevel(U.mapSel)] || pts[0];
    s += `<g id="map-hat" transform="translate(${tx} ${ty - 42})"><g class="bobhat">${HAT}</g></g></svg>`;
    $("map-sheet").innerHTML = s;
    for (const g of document.querySelectorAll("#map-sheet .pl.open, #map-sheet .lv.open")) { const n = +g.dataset.n; g.addEventListener("click", () => { if (n === U.mapSel) U.okMap(); else { U.mapSel = n; sfx.tick(); paintMap(); } }); g.addEventListener("navpick", () => { if (n !== U.mapSel) { U.mapSel = n; paintMap(); } }); g.addEventListener("navpress", () => { U.mapSel = n; U.okMap(); }); }
    const L = levelOf(U.mapSel) || CONFIG.levels[0], H = CONFIG.hands[L.hand], best = r.best[L.n];
    $("mp-hand").textContent = `Level ${L.n}, ${H.name.toLowerCase()}${L.boss ? ", with a boss" : ""}`;
    $("mp-name").textContent = L.name;
    $("mp-notes").innerHTML = `${esc(((L.names && L.names.length ? L.names : L.idea ? [L.idea] : [])).slice(0, 4).join(" · "))}${best ? `<br><small>Best: ${Math.round(best.acc * 100)}% right</small>` : ""}`;
    $("mp-line").innerHTML = `<b>${esc(CONFIG.wizards[r.wizard].name)}</b>, level ${r.xp.level} <span>${r.gold} coins</span>${r.allies.length ? `<span class="al">${r.allies.map((a) => esc(a.name)).join(", ")}</span>` : ""}${r.staff ? `<span>staff +${r.staff}</span>` : ""}`;
    $("mp-cards").innerHTML = kitRow(r.cards) || `<em>No cards yet: three to choose from after every level</em>`;
    noteInto($("mp-note"), goNote(L.hand), L.hand, 54);
    X.layFor(L);
    X.nav().refresh(document.querySelector("#map-sheet .pl.sel, #map-sheet .lv.sel"));
  }
  U.okMap = () => { sfx.wave(); X.play(U.mapSel); };
  const kitRow = (cards) => Object.keys(CONFIG.cards.list).filter((id) => cards[id]).map((id) => `<span class="k" title="${esc(nameOfCard(CONFIG, id, many()))}">${CARD[id]}${cards[id] > 1 ? `<b>${Math.min(cards[id], mostOf(CONFIG, id))}</b>` : ""}</span>`).join("");
  U.kitRow = kitRow;
  const many = () => CONFIG.spells[CONFIG.wizards[run().wizard].spell].many;

  /* ---------------------------------------------------------------- the cards -- */
  U.openCards = (level, loose = null) => {
    const r = loose || run(), ids = camp.offer(CONFIG, r, level), L = levelOf(level), hand = L.hand, notes = hand === "l" ? [53, 55, 57] : [62, 65, 67];
    U.deal = { level, ids, notes, hand, at: performance.now(), done: false, pickedAt: 0, loose, run: r };
    X.letGo(); X.layFor(L);
    show("cards");
    $("cards").classList.remove("chosen");
    for (const btn of document.querySelectorAll("#cd-nav button")) btn.disabled = true;
    const hint = $("cd-hint");
    if (hint) hint.textContent = X.controlMode?.() === "mouse" ? "Click a card or press 1, 2 or 3" : "Play its note, press 1, 2 or 3, or click";
    $("cd-lead").textContent = `${L.name.replace(/^The/, "the").replace(/^./, (c) => c.toUpperCase())} is yours. It lasts for the whole campaign.`;
    $("cd-row").innerHTML = ids.map((id, i) => { const K = CONFIG.cards.list[id], lv = levelOfCard(CONFIG, r.cards, id) + 1, max = mostOf(CONFIG, id); return `<button type="button" class="card ${K.kind}" data-i="${i}" data-note="${notes[i]}" ${i === 1 ? "data-first" : ""}><span class="num">${i + 1}</span><span class="nc"></span><span class="ico">${CARD[id]}</span><b>${esc(cap(nameOfCard(CONFIG, id, many())))}</b><span class="pips">${Array.from({ length: max }, (_, k) => `<i class="${k < lv - 1 ? "had" : k === lv - 1 ? "now" : ""}"></i>`).join("")}</span><p>${esc(words(CONFIG, id, lv, many()))}</p></button>`; }).join("");
    for (const b of document.querySelectorAll("#cd-row .card")) { const i = +b.dataset.i; b.onclick = () => U.take(i); noteInto(b.querySelector(".nc"), notes[i], hand, 88); }
    sfx.deal();
  };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  U.take = (i) => {
    const D = U.deal;
    if (!D || D.done || !D.ids[i] || performance.now() - D.at < 350) return;
    D.done = true;
    D.pickedAt = performance.now();
    const b = document.querySelectorAll("#cd-row .card");
    b.forEach((x, k) => x.classList.add(k === i ? "won" : "lost"));
    sfx.levelup();
    if (!D.run.todo.includes("cards:" + D.level)) D.run.todo.push("cards:" + D.level);
    camp.pick(CONFIG, D.run, D.level, D.ids[i]);
    if (!D.loose) X.saveRun();
    $("cards").classList.add("chosen");
    for (const btn of document.querySelectorAll("#cd-nav button")) btn.disabled = false;
    const hint = $("cd-hint");
    if (hint) hint.textContent = X.controlMode?.() === "mouse"
      ? "Choose next: Continue (Enter), Shop (S), or Map (M)"
      : "Choose next: press any key above C4 to Continue, F#3 for Shop, or F3 for Map";
    X.nav().refresh($("cd-next"));
  };
  U.cardsReady = () => !!(U.deal && U.deal.done && performance.now() - U.deal.pickedAt > 350);
  U.postCard = (action, { force = false } = {}) => {
    const D = U.deal;
    if (!D || !D.done) return false;
    if (!force && performance.now() - D.pickedAt <= 350) return false;
    U.deal = null;
    X.letGo();
    X.clearShopDue?.();
    if (action === "shop") {
      sfx.tick();
      U.openShop(() => (D.loose ? X.toTitle() : X.nextThing?.()));
      return true;
    }
    if (action === "map") {
      sfx.tick();
      U.openMap(D.loose ? D.level : run().reached);
      return true;
    }
    if (action === "next") {
      sfx.wave();
      if (D.loose) { X.playNextLoose?.(D.level); return true; }
      if (camp.nextTodo(run())) X.proceed();
      else X.play(run().reached);
      return true;
    }
    return false;
  };
  /* ------------------------------------------------------- a ghost, won from a boss -- */
  U.openGhost = (who) => {
    const K = CONFIG.ghosts[who], L = levelOf(K.level), p = L.extra["ghost:" + who];
    X.letGo(); U.ghost = { who, at: performance.now() };
    show("ghost");
    $("gw-face").innerHTML = GHOST[who]; $("gw-head").textContent = K.name;
    $("gw-lead").innerHTML = `He was watching, and he liked it. Play his notes and he comes: <b>${K.says.charAt(0).toLowerCase() + K.says.slice(1)}</b>. Then he rests ${K.again} seconds before he comes again: his portrait counts them down, and shows his notes. While somebody near begins on the same note, he waits. Kasimir Kreisel's shop has more of him.`;
    engrave(p).then((e) => $("gw-notes").replaceChildren(X.notesOn(e, 92)));
    sfx.ghost(); if (who === "beethoven") for (let i = 0; i < 4; i++) setTimeout(() => sfx.knock(i + 1, 4), 900 + i * 420); else setTimeout(() => sfx.ghostheal(), 900);
    X.showGhost(who);
  };
  U.goGhost = () => { const o = U.ghost; if (!o || performance.now() - o.at < 500) return; U.ghost = null; const r = run(); r.todo = r.todo.filter((t) => t !== "ghost:" + o.who); X.saveRun(); X.proceed(); };
  /* ------------------------------------------------- recruitment, a conversion -- */
  const portrait = (kind) => SHOP[kind] || SHOP.swordsman;
  U.openRecruit = (level, loose = null) => {
    const R = loose || run(), L = levelOf(level), F = levelOf(L.recruit ? L.recruit.phrasesOf : level), kinds = camp.callers(CONFIG, level, Math.max(1, camp.places(CONFIG, R, level)));
    const r = con.createConversion({ cfg: CONFIG, phrases: F.set, hand: F.hand, seed: (R.seed + (X.seed() || R.falls * 7)) | 0, kinds, chant: R.shop.chant | 0 });
    U.rec = { r, level, L, F, loose, run: R, done: false, paused: false, t: 0, floats: [] };
    X.leavePlay(); X.layFor(F);
    show("recruit");
    X.stopGalop();
    X.recruitScene(L, R, F);
    box("Recruitment", `${CONFIG.hands[F.hand].name}. For one round you are a priest. They walk at you, faster and faster, and stop for nothing. <b>Play what is over one of them, three or four times over, and it changes sides.</b> You can step up and down. <b>A wrong note ends it, and so does the first one that hits you.</b> ${cap(many_(kinds))} can be yours.`, "Begin", false);
    paintTop();
  };
  function box(head, lead, go, end) { $("rc-head").textContent = head; $("rc-lead").innerHTML = lead; $("rc-go").textContent = go; $("rc-end").hidden = !end; $("rc-came").innerHTML = ""; $("rc-box").classList.add("show"); if (U.rec) U.rec.boxAt = performance.now(); X.nav().refresh($("rc-go")); }
  // "a swordsman and a flute archer", "two swordsmen"
  const ONE = { swordsman: "a swordsman", archer: "a flute archer", knight: "a knight" }, MANY = { swordsman: "swordsmen", archer: "flute archers", knight: "knights" };
  const many_ = (kinds) => { const n = {}; for (const k of kinds) n[k] = (n[k] || 0) + 1; return Object.entries(n).map(([k, v]) => (v === 1 ? ONE[k] || "a " + CONFIG.allies.kinds[k].name.toLowerCase() : `${["", "", "two", "three", "four", "five"][v] || v} ${MANY[k] || CONFIG.allies.kinds[k].name.toLowerCase() + "s"}`)).join(" and "); };
  function paintTop() {
    const { r } = U.rec, key = `${r.converted.length}/${r.want}`;
    if (U.rec.key === key) return;
    U.rec.key = key;
    $("rc-n").textContent = r.converted.length;
    $("rc-of").textContent = `of ${r.want}`;
    document.querySelector(".rc-bar i").style.transform = `scaleX(${clamp(r.converted.length / r.want)})`;
    document.querySelector(".rc-bar u").innerHTML = `<s>${r.converted.length} of ${r.want} soldiers</s>`;
    $("rc-who").innerHTML = r.kinds.map((k, i) => `<span class="${i < r.converted.length ? "on" : ""}">${portrait(k)}</span>`).join("");
  }
  U.goRecruit = () => {
    const Q = U.rec;
    if (!Q) return;
    if (Q.paused) { Q.paused = false; $("rc-box").classList.remove("show"); return; }
    if (Q.r.phase === "ready") { $("rc-box").classList.remove("show"); con.begin(Q.r); sfx.wave(); return; }
    if (Q.done && performance.now() - Q.doneAt > 500) { const loose = Q.loose; U.rec = null; X.unpriest(); loose ? X.toTitle() : X.proceed(); }
  };
  U.running = () => !!U.rec && U.rec.r.phase === "run" && !U.rec.paused;
  // the box before the round (Begin) and the one after it: any key goes on, like its button. A short wait first, so
  // the note just played (the one that opened it, or the last one of the round) does not skip it. "go", "wait", or null
  // when no such box is up (the pause box keeps its two buttons and the usual keys).
  U.recAny = () => {
    const Q = U.rec;
    if (!Q || Q.paused || !$("rc-box").classList.contains("show")) return null;
    const done = Q.done;
    if (!done && Q.r.phase !== "ready") return null;
    if (performance.now() - (Q.boxAt || 0) < (done ? CONFIG.recruit.anyKeyAfterEnd : CONFIG.recruit.anyKeyAfterBegin)) return "wait";
    U.goRecruit();
    return "go";
  };
  // the menu key: a pause, with a way out
  U.leaveRecruit = () => { const Q = U.rec; if (!Q) return; if (Q.r.phase === "run") { if (Q.paused) return U.goRecruit(); Q.paused = true; Q.r.walk.up = Q.r.walk.down = false; box("Paused", "Those you have converted stay yours.", "Go on", true); } else if (Q.done) U.goRecruit(); else { U.rec = null; X.unpriest(); X.toTitle(); } };
  U.endRecruit = () => { const Q = U.rec; if (!Q) return; Q.paused = false; $("rc-box").classList.remove("show"); con.leave(Q.r); events(); };
  U.recNote = (p) => { const Q = U.rec; if (!U.running()) return "free"; const r = con.noteConversion(Q.r, p); events(); return r; };
  U.recClick = () => {
    const Q = U.rec;
    if (!U.running()) return "free";
    const u = (Q.r.attack && Q.r.units.find((x) => !x.turned && x.id === Q.r.attack.unit)) || Q.r.units.find((x) => !x.turned && x.phrase);
    if (!u || !u.phrase) return "free";
    const p = Q.r.phrases[u.phrase], idx = Q.r.attack && Q.r.attack.unit === u.id ? Q.r.attack.i : 0;
    const r = con.noteConversion(Q.r, p.notes[idx]);
    events();
    return r;
  };
  U.recWalk = (dir, on) => { if (U.rec) con.walkConversion(U.rec.r, dir, on); };
  U.stepRecruit = (dt) => { const Q = U.rec; if (!Q || Q.paused) return; Q.t += dt; con.stepConversion(Q.r, dt); events(); paintTop(); };
  function events() {
    const Q = U.rec;
    if (!Q) return;
    for (const ev of con.drainConversion(Q.r)) {
      X.recruitEvent(ev, Q);
      if (ev.type === "right") sfx.gather(ev.at);
      else if (ev.type === "wrong") { sfx.wrong(); sfx.hurt(); sfx.knockout(); }
      else if (ev.type === "sung") sfx.chant(Q.r.right % 3);
      else if (ev.type === "converted") { sfx.chant(2); sfx.converted(); if (ev.n >= ev.of) sfx.recruit(); }
      else if (ev.type === "hit") { sfx.hurt(); sfx.knockout(); }
      else if (ev.type === "over") { Q.why = ev.why; setTimeout(() => finish(Q), /hit|wrong/.test(ev.why) ? 2400 : ev.why === "all" ? 1600 : 700); }
    }
  }
  function finish(Q) {
    if (U.rec !== Q || Q.done) return;
    Q.done = true; Q.doneAt = performance.now();
    const came = camp.enlist(CONFIG, Q.run, Q.level, Q.r.converted);
    if (!Q.loose) X.saveRun();
    const w = Q.why === "all" ? "You have your soldiers." : Q.why === "left" ? "You let it be." : Q.why === "wrong" ? "A wrong note, and down you go." : "One of them got to you.";
    box(came.length === 0 ? "Not this time" : came.length === 1 ? "One joins you" : `${["", "", "Two", "Three", "Four", "Five"][came.length] || came.length} join you`, `${w} ${Q.r.converted.length} converted in ${Math.round(Q.r.t)} seconds.` + (came.length ? ` ${came.map((a) => `<b>${esc(a.name)}</b>`).join(", ")} will walk with you, and fight whoever comes on the screen.` : " Soldiers can be bought, too."), "Go on", false);
    $("rc-came").innerHTML = came.map((a) => `<span class="on">${portrait(a.kind)}<em>${esc(a.name)}</em></span>`).join("");
    if (came.length) sfx.levelup();
  }

  /* -------------------------------------------------------------------- the shop -- */
  const SAYS = { hello: ["Everything in here winds up. Most of it winds down again, too.", "Mind the train. It does not mind you.", "Coins, please. Buttons I have enough of."], buy: ["A fine piece. It squeaks, but only on Thursdays.", "Wound and oiled. Off it goes!", "You will not regret it before level ten."], coins: ["Not for that many coins, my dear.", "Come back with a heavier purse."], full: ["Your bag is full of those."], all: ["That is the last of them, and you have it."], party: ["Twelve is a crowd. A thirteenth would be a riot."], unit: ["There you are. He does as he is told, mostly.", "Feed him, oil him, and he will not leave your side."], level: ["Those came in on the carousel. Stop it, and they are yours."] };
  const pickOf = (l) => l[Math.floor(Math.random() * l.length)];
  U.openShop = (then) => { U.shopThen = then || (() => U.openMap()); U.shopAt = null; X.leavePlay(); show("shop"); X.startGalop(); $("sh-says").textContent = pickOf(SAYS.hello); paintShop(); X.nav().refresh($("sh-out")); };
  function paintShop(keep) {
    const r = run(), S = CONFIG.shop, names = { items: "To take along", upgrades: "For good", barracks: "The barracks" };
    $("sh-coins").textContent = r.gold;
    const on = (k) => Object.entries(S[k]).filter(([, t]) => !t.ghost || r.ghosts[t.ghost]);      // a ghost's steps once he has that ghost
    $("sh-shelves").innerHTML = camp.SHELVES.map((k) => `<div class="shelf"><h3>${names[k]}</h3><div class="row" style="--n:${Math.max(k === "items" ? 4 : 6, on(k).length)}">${on(k).map(([id, t]) => { const no = camp.refused(CONFIG, r, id), n = camp.owned(CONFIG, r, id), end = no === "all" || no === "full", pips = t.unit ? `<em>${n ? `${n} with you` : ""}</em>` : !Number.isFinite(t.most) ? `<em>${n ? `${n} in bag` : "no limit"}</em>` : Array.from({ length: t.most }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join(""); return `<button type="button" class="ware ${no || ""}" data-id="${id}"><span class="ico">${SHOP[id] || GHOST[t.ghost]}</span><b>${t.name}</b><p>${esc(camp.saysOf(CONFIG, r, id))}</p><span class="own">${pips}</span><span class="price">${end ? (k === "items" ? "full" : "all yours") : `<u></u>${camp.priceOf(CONFIG, r, id)}`}</span></button>`; }).join("")}</div></div>`).join("");
    for (const b of document.querySelectorAll("#sh-shelves .ware")) b.onclick = () => U.buy(b.dataset.id);
    $("sh-party").innerHTML = `<span class="lab">With you</span>${Object.keys(CONFIG.allies.kinds).map((k) => [k, r.allies.filter((a) => a.kind === k).length]).filter(([, n]) => n).map(([k, n]) => `<span class="ros on">${SHOP[k]}<b>${n}</b></span>`).join("") || `<span class="lab dim">nobody</span>`}<span class="lab">${r.allies.length} of ${CONFIG.recruit.party}</span>`;
    if (keep) X.nav().refresh(document.querySelector(`#sh-shelves [data-id="${keep}"]`));
  }
  U.buy = (id) => {
    const no = camp.refused(CONFIG, run(), id);
    if (no) { sfx.refuse(); X.shopMood("no"); $("sh-says").textContent = pickOf(SAYS[no] || SAYS.coins); }
    else { camp.buy(CONFIG, run(), id); X.saveRun(); sfx.buy(); X.shopMood("buy"); $("sh-says").textContent = pickOf(camp.thing(CONFIG, id).unit ? SAYS.unit : SAYS.buy); }
    paintShop(id);
  };
  U.leaveShop = () => { const t = U.shopThen; U.shopThen = null; (t || (() => U.openMap()))(); };
  U.clearShop = () => { U.shopThen = null; };
  return U;
}
