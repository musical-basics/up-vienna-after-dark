// The screens of a campaign: the wizards, the street map, the cards after a level,
// recruitment, the shop. The rules are in campaign.js and convert.js; here they get a face.
import * as camp from "./campaign.js";
import * as con from "./convert.js";
import { words, nameOfCard, levelOfCard, powersOf, stepsAt, ghostOf } from "./powers.js";
import { engrave, paint } from "./notation.js";
import { letterOf, nameOf } from "./phrases.js";
import { CARD, SPELL, PLACE, HAT, SHOP, GHOST } from "./icons.js";
import { KIND, clamp, TAU, smooth } from "./art/kit.js";
import { createStreetMaps, mapOf } from "./street-maps.js";
import { isStop, stopsOpen, beaten } from "./boss-stops.js";
import { hasProgress } from "./saves.js";
import { isPiece } from "./campaigns.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Vienna's street maps, one for every fifteen levels, are drawn in street-maps.js; a piece's map in piece-map.js (elise-map.js, feux-map.js)

export function createCampaignUI(X) {
  const { G, CONFIG, sfx, show } = X;
  const U = { pick: 1, mapSel: 1, deal: null, rec: null };
  const levelOf = (n) => CONFIG.levels.find((l) => l.n === n) || (CONFIG.stops || []).find((l) => l.n === n);   // or a boss stop (boss-stops.js)
  const run = () => X.run();

  /* ------------------------------------------------------- one note, engraved -- */
  const single = (midi, hand) => {                            // (a bell's note: one note; green notes are a passage now)
    const L = CONFIG.levels.find((l) => l.hand === hand);
    if (L?.extra?.["bell:" + midi]) return L.extra["bell:" + midi];
    const alt = CONFIG.levels.find((l) => l.extras?.[hand]?.["bell:" + midi]);
    return alt ? alt.extras[hand]["bell:" + midi] : CONFIG.levels[0]?.extra?.["bell:" + midi];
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
  // every character is his own (2026-12-04): the shelf shows how far each one is, and one who has not been played yet is
  // asked about once, here in the page: he starts at level 1 with nothing carried over (X.switchTo, saves.js)
  U.openWizards = (back, opts = {}) => {
    U.back = back; U.wzNew = !!opts.fresh; U.pick = run().wizard;
    closeAsk(true);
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
    const mine = (X.roster?.() || {})[U.pick], played = hasProgress(mine);
    $("wz-save").textContent = played ? `Level ${mine.xp?.level || 1} reached · ${mine.won.length} ${mine.won.length === 1 ? "level" : "levels"} won` : "New: starts at level 1";
    $("wz-save").classList.toggle("new", !played);
    $("wz-line").textContent = D.line + ".";
    $("wz-spell").innerHTML = `${SPELL[Z.spell]}<span><b>${S.name}</b>${S.says}</span>`;
    $("wz-stats").innerHTML = STATS.map(([k, name, lo, hi]) => { const v = Z[k], f = clamp((v - lo) / (hi - lo)), e = clamp((1 - lo) / (hi - lo)), say = k === "damage" && Z.priest ? "Conversion" : name; return `<div class="st ${v > 1 ? "up" : v < 1 ? "dn" : ""}"><span>${say}</span><i><u style="width:${Math.round(f * 100)}%"></u><em style="left:${Math.round(e * 100)}%"></em></i></div>`; }).join("");      // (the priest's notes turn, they do not burn)
    const M = CONFIG.hands.r.move;
    $("wz-hint").textContent = `${nameOf(M.left)} and ${nameOf(M.right)} or the arrows to look, middle C to choose`;
    $("wz-ok").classList.toggle("is", U.pick === run().wizard);
  }
  U.lookWizard = (d) => { if (U.asking) return; const n = Object.keys(CONFIG.wizards).length; U.pick = ((U.pick - 1 + d + n) % n) + 1; sfx.tick(); paintWizards(); };
  U.setWizard = (n) => { if (U.asking || !CONFIG.wizards[n] || n === U.pick) return; U.pick = n; sfx.tick(); paintWizards(); };
  U.okWizard = (sure = false) => {
    const fresh = U.wzNew, n = U.pick, all = X.roster?.() || {};
    // one not played yet, while another one has been: said first, once
    if (!sure && n !== run().wizard && !hasProgress(all[n]) && Object.values(all).some(hasProgress)) return ask(n);
    closeAsk(true);
    X.switchTo(n); X.setWizard(n); sfx.levelup();
    if (fresh) return X.go();                // the one who began again at level 1, another one where he is
    (U.back || X.toTitle)();
  };
  U.leaveWizards = () => { if (U.asking) return closeAsk(); (U.back || X.toTitle)(); };
  // while it asks, the piano and the arrows move between its two buttons only
  const behind = () => [$("wz-wheel"), $("wz-l"), $("wz-r"), document.querySelector("#wizards .wz")];
  function ask(n) {
    U.asking = true;
    $("wz-ask-t").textContent = `${CONFIG.wizards[n].name} starts at level 1 with nothing carried over. Your other characters keep theirs.`;
    $("wz-ask").hidden = false;
    for (const el of behind()) el?.setAttribute("data-nonav", "");
    X.nav?.().refresh($("wz-yes"));
    sfx.tick();
  }
  function closeAsk(quiet = false) {
    U.asking = false;
    $("wz-ask").hidden = true;
    for (const el of behind()) el?.removeAttribute("data-nonav");
    if (!quiet) { X.nav?.().refresh($("wz-wheel")); sfx.tick(); }
  }

  /* ---------------------------------------------------------------- the street map -- */
  U.openMap = (sel) => {
    const r = run();
    U.mapSel = levelOf(sel || 0) && (!isStop(sel) || stopsOpen(r)) ? sel : r.reached;
    X.leavePlay();
    show("map");
    X.startGalop();
    paintMap();
  };
  U.paintMap = paintMap;
  const placeOfLevel = (n) => (levelOf(n) || CONFIG.levels[0]).setting;
  const streets = createStreetMaps(X, U);
  // Vienna's street maps (street-maps.js), then the bar below them. Für Elise's forest map is elise-map.js
  function paintMap() {
    const r = run();
    $("map").classList.add("streets");
    streets.paint();
    const L = levelOf(U.mapSel) || CONFIG.levels[0], H = CONFIG.hands[L.hand], best = r.best[L.n];
    $("mp-hand").textContent = L.stop ? `Boss stop, ${H.name.toLowerCase()}, ${beaten(r, L.n) ? "beaten" : `as strong as level ${L.strength}`}` : `Level ${L.n}, ${H.name.toLowerCase()}${L.boss ? ", with a boss" : ""}`;
    $("mp-name").textContent = L.name;
    // every level is one hand at a time, so a piece's "hands together" is dropped here as on its cards
    const pieces = [...new Set((L.names && L.names.length ? L.names : L.idea ? [L.idea] : []).map((s) => s.replace(/,\s*(both hands|hands together)(?=[:,]|$)/gi, "")))];
    $("mp-notes").innerHTML = `${esc(pieces.slice(0, 4).join(" · "))}${best ? `<br><small>Best: ${Math.round(best.acc * 100)}% right</small>` : ""}`;
    $("mp-line").innerHTML = `<b>${esc(CONFIG.wizards[r.wizard].name)}</b>, level ${r.xp.level} <span>${r.gold} coins</span>${r.allies.length ? `<span class="al">${r.allies.length > CONFIG.allies.chips ? `${r.allies.length} soldiers` : r.allies.map((a) => esc(a.name)).join(", ")}</span>` : ""}${r.staff ? `<span>staff +${r.staff}</span>` : ""}`;
    $("mp-cards").innerHTML = kitRow(r.cards) || `<em>No cards yet: three to choose from after every level</em>`;
    noteInto($("mp-note"), goNote(L.hand), L.hand, 54);
    X.layFor(L);
    X.nav().refresh(document.querySelector("#map-sheet .pl.sel, #map-sheet .lv.sel, #map-sheet .bs.sel"));
  }
  // left by the shop's Exit run with something still to do after a level (a recruitment, a ghost's screen): that comes
  // first the next time he begins, as from the title's Play; a level won before it would pass it over for good
  U.okMap = () => {
    if (isStop(U.mapSel) && !stopsOpen(run())) return;
    if (G.todoFirst) { G.todoFirst = false; if (!G.loose && camp.nextTodo(run())) { sfx.tick(); return X.proceed(); } }
    sfx.wave(); X.play(U.mapSel);
  };
  // every card he has, with its level once it is more than 1 (a card has no last level)
  const kitRow = (cards) => Object.keys(CONFIG.cards.list).filter((id) => levelOfCard(CONFIG, cards, id)).map((id) => { const n = levelOfCard(CONFIG, cards, id); return `<span class="k" title="${esc(nameOfCard(CONFIG, id, many()))}, level ${n}">${CARD[id]}${n > 1 ? `<b>${n}</b>` : ""}</span>`; }).join("");
  U.kitRow = kitRow;
  const many = () => CONFIG.spells[CONFIG.wizards[run().wizard].spell].many, spellNow = () => CONFIG.wizards[run().wizard].spell;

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
    // each card says the level it comes to when it is taken: a card has no last level, so no row of pips "of" one
    $("cd-row").innerHTML = ids.map((id, i) => { const K = CONFIG.cards.list[id], lv = levelOfCard(CONFIG, r.cards, id) + 1; return `<button type="button" class="card ${K.kind}" data-i="${i}" data-note="${notes[i]}" ${i === 1 ? "data-first" : ""}><span class="num">${i + 1}</span><span class="nc"></span><span class="ico">${CARD[id]}</span><b>${esc(cap(nameOfCard(CONFIG, id, many())))}</b><span class="lvl${lv > 1 ? " up" : ""}">Level ${lv}</span><p>${esc(words(CONFIG, id, lv, many(), spellNow()))}</p></button>`; }).join("");
    for (const b of document.querySelectorAll("#cd-row .card")) { const i = +b.dataset.i; b.onclick = () => U.take(i); noteInto(b.querySelector(".nc"), notes[i], hand, 88); }
    $("cd-row").dataset.n = ids.length;
    sfx.deal();
    // no card to give (it cannot happen now that a card has no last level, but a screen with nothing to take would
    // keep him there): the level counts as chosen, and the way on is open at once
    if (!ids.length) {
      U.deal.done = true; U.deal.pickedAt = performance.now() - 1000;
      r.todo = r.todo.filter((t) => t !== "cards:" + level);
      if (!loose) X.saveRun();
      $("cards").classList.add("chosen");
      for (const btn of document.querySelectorAll("#cd-nav button")) btn.disabled = false;
      if (hint) hint.textContent = "No card this time. Choose next: Continue, Shop, or Map";
      X.nav().refresh($("cd-next"));
    }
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
      else if (!isPiece(X.campaignId?.()) && mapOf(run().reached) > streets.seenOf(run())) U.openMap(run().reached);   // a new map: its page turns first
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
    // two come along at a time (campaign.js along): with him, or waiting to be picked in the shop
    const on = camp.along(CONFIG, run()), along = on.includes(who), names = on.map((k) => CONFIG.ghosts[k].short).join(" and ");
    const come = along ? (on.length > 1 ? `He comes along with you, and so does ${CONFIG.ghosts[on.find((k) => k !== who)].short}. Kasimir Kreisel's shop has more of him.` : "He comes along with you. Kasimir Kreisel's shop has more of him.")
      : `Two ghosts come along at a time, and yours are ${names}. To take him instead, pick him in Kasimir Kreisel's shop.`;
    $("gw-lead").innerHTML = `He was watching, and he liked it. Play his notes and he comes: <b>${K.says.charAt(0).toLowerCase() + K.says.slice(1)}</b>. Then he rests ${K.again} seconds before he comes again: his portrait counts them down, and shows his notes. While somebody near begins on the same note, he waits. ${come}`;
    engrave(p).then((e) => $("gw-notes").replaceChildren(X.notesOn(e, 92)));
    sfx.ghost(); (HELLO[who] || HELLO.mozart)();
    X.showGhost(who);
  };
  // what he sounds like when he comes, on his screen: the game's own sounds
  const later = (ms, f) => setTimeout(f, ms);
  const HELLO = {
    beethoven: () => { for (let i = 0; i < 4; i++) later(900 + i * 420, () => sfx.knock(i + 1, 4)); },
    mozart: () => later(900, () => sfx.ghostheal()),
    chopin: () => later(900, () => sfx.nocturne()),
    liszt: () => { for (let i = 0; i < 6; i++) later(900 + i * 150, () => sfx.ding(Math.sin(i) * 0.5)); },
    bach: () => later(900, () => sfx.pipes(0)),
    rachmaninoff: () => { for (let i = 0; i < 3; i++) later(900 + i * 900, () => sfx.greatbell(i)); },
  };
  U.goGhost = () => { const o = U.ghost; if (!o || performance.now() - o.at < 500) return; U.ghost = null; const r = run(); r.todo = r.todo.filter((t) => t !== "ghost:" + o.who); X.saveRun(); X.proceed(); };
  /* ------------------------------------------------- recruitment, a conversion -- */
  const portrait = (kind) => SHOP[kind] || SHOP.swordsman;
  U.openRecruit = (level, loose = null) => {
    const R = loose || run(), L = levelOf(level), F = con.recruitSource(CONFIG, CONFIG.levels, level) || levelOf(level), kinds = camp.callers(CONFIG, level, Math.max(1, camp.places(CONFIG, R, level)));
    let r;
    try { r = con.createConversion({ cfg: CONFIG, phrases: F.set, hand: F.hand, seed: (R.seed + (X.seed() || R.falls * 7)) | 0, kinds, chant: R.shop.chant | 0 }); }
    catch (e) {
      // never stand still on the screen before (#4009): without phrases to sing, this recruitment is passed over
      console.warn("recruitment passed over:", e.message);
      if (!loose) { R.todo = R.todo.filter((t) => t !== "recruit:" + level); X.saveRun(); }
      return loose ? X.toTitle() : X.proceed();
    }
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
  // THE WIZARD'S KIT (Lionel's pick of six designs, Dec 4 2026): everything sits where it goes on him. The staff, sword
  // and shield in his hands, the charms about him, the ghosts at his shoulders (one not won yet on show, dimmed), the
  // potions in his bag, his army behind him. In the middle a mirror shows him as he is now, drawn by the game's own art
  // (its snap), and what is bought flies into it. Upright on a phone: the mirror first, then the bag, then the rest in one
  // column. What things cost, their steps and limits, and why one cannot be bought are campaign.js's; this is their face
  const SAYS = { hello: ["Everything in here winds up. Most of it winds down again, too.", "Mind the train. It does not mind you.", "Coins, please. Buttons I have enough of."], buy: ["A fine piece. It squeaks, but only on Thursdays.", "Wound and oiled. Off it goes!", "You will not regret it before level ten."], coins: ["Not for that many coins, my dear.", "Come back with a heavier purse."], full: ["Your bag is full of those."], all: ["Every recruitment brings you a whole army already."], party: ["That is an army already. Any more and they would trip over one another."], unit: ["There you are. He does as he is told, mostly.", "Feed him, oil him, and he will not leave your side."], level: ["Those came in on the carousel. Stop it, and they are yours."], ghost: ["He is not mine to sell. Win him first, then come back."],
    along: ["He will come along. Mind your manners around him.", "Off he goes with you. Ghosts travel light."], stays: ["He will wait here with me. I will dust him."], swap: ["One goes, one comes. They will not mind. They are ghosts."] };
  const pickOf = (l) => l[Math.floor(Math.random() * l.length)];
  // the groups, as they read; a ware config.js adds later goes where its shelf says (kit)
  const KIT = { hands: ["staff", "sword", "shield"], charms: ["purse", "chant", "heal"], ghosts: ["beethoven", "mozart", "chopin", "liszt", "bach", "rachmaninoff"], bag: ["health", "mana", "grenade", "revive"], army: ["budget", "swordsman", "archer", "knight", "mage", "cannon"] };
  function kit() {
    const out = {}, known = new Set(Object.values(KIT).flat());
    for (const [g, l] of Object.entries(KIT)) out[g] = l.filter((id) => camp.thing(CONFIG, id));
    for (const k of camp.SHELVES) for (const [id, t] of Object.entries(CONFIG.shop[k])) if (!known.has(id)) out[k === "items" ? "bag" : k === "barracks" ? "army" : t.ghost ? "ghosts" : "charms"].push(id);
    return out;
  }
  const HEAD = { hands: (h) => `In ${h.his} hands`, charms: (h) => `Charms about ${h.him}`, ghosts: (h) => `Ghosts at ${h.his} shoulders`, bag: (h) => `In ${h.his} bag`, army: (h) => `Behind ${h.him}, ${h.his} army` };
  // (no "3 steps each": an upgrade has no last step)
  const SUB = { hands: "kept for good", charms: "kept for good", ghosts: "won from bosses", bag: "used up in a fight" };
  // (the ghosts: how many of them come along, once there are more than that)
  const sub = (k, ids = []) => (SUB[k] || "") + (k === "ghosts" && ids.length > CONFIG.along ? `, ${["", "one", "two", "three"][CONFIG.along] || CONFIG.along} come along` : "");
  // what he has now and what the next step makes of it: its words (in his spell's own, when it has some: the priest's
  // notes turn), and how its number is shown ("+": an amount, "%": a share); the numbers are what n steps come to
  // (powers.js stepsAt, as in a fight; the barracks: soldiers a recruitment)
  const NOW = {
    staff: [{ says: "Bolts hit", hymn: "Notes turn" }, "+"], sword: ["Sword cuts", "+"], shield: ["Shield takes", "%"],
    purse: ["Coin reach", "+"], chant: ["Recruits slower", "%"], heal: ["Green notes heal", "+"], budget: ["Each recruitment", ""],
  };
  function parts(id) {
    const r = run(), t = camp.thing(CONFIG, id), n = camp.owned(CONFIG, r, id), end = camp.refused(CONFIG, r, id) === "all";
    if (t.unit) return [["With you", `${n}`, null]];
    if (t.shelf === "items") return [["In your bag", Number.isFinite(t.most) ? `${n} of ${t.most}` : `${n}`, null]];
    // a ghost: each {key} in his steps' words, the words before it its label and those after it its unit ("back in
    // {again} s": back in 60 s → 50 s)
    if (t.ghost) {
      const now = ghostOf(CONFIG, t.ghost, n), next = ghostOf(CONFIG, t.ghost, n + 1);
      return [...t.says.matchAll(/([^{}]*?)\{(\w+)\}([^{},]*)/g)].filter(([, , key]) => typeof now[key] === "number").map(([, before, key, after], i) => {
        const lab = before.replace(/^[\s,;:]+|[\s,;:]+$/g, "") || (i ? "" : "Blows"), unit = after.trim() ? ` ${after.trim()}` : "", [a, b] = camp.twoOf(now[key], next[key]);
        return [lab, a + unit, b + unit];
      });
    }
    const N = NOW[id], Z = CONFIG.wizards[r.wizard] || CONFIG.wizards[1];
    if (!N) return [];
    const lab = typeof N[0] === "string" ? N[0] : N[0][Z.spell] || N[0].says, how = N[1];
    const worth = (k) => (id === "budget" ? camp.soldiersOf(CONFIG, { shop: { budget: k } }) : stepsAt(CONFIG, id, k)), [a, b] = camp.twoOf(worth(n), worth(n + 1), how === "%");
    const show = (s) => (how === "+" ? `+${s}` : how === "%" ? `${s}%` : s);
    return [[lab, show(a), end ? null : show(b)]];
  }
  // why not, in a few words on the thing itself, and in a line under its words
  function why(id, no) {
    const r = run(), t = camp.thing(CONFIG, id);
    return { coins: `${camp.priceOf(CONFIG, r, id) - r.gold} coins short`, all: "A whole army", full: t.most === 1 ? "In your bag" : "Your bag is full", party: "Your army is full",
      level: `Comes after level ${t.level}`, ghost: t.ghost && `Win ${CONFIG.ghosts[t.ghost].short}'s ghost first` }[no] || "";
  }
  const whyLine = (id, no) => { const t = camp.thing(CONFIG, id), K = t.ghost && CONFIG.ghosts[t.ghost]; return no === "ghost" ? `${why(id, no)}: he comes with level ${K.level}` : no === "party" ? `${run().allies.length} of ${CONFIG.recruit.party} walk with you` : why(id, no); };
  const LOCK = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="4.5" y="11" width="15" height="10" rx="2.5" fill="currentColor"/></svg>`;
  // the step he is on, beside its name as a card shows its level ("Step 5"); none before the first (no pips: there is
  // no last step)
  const stepOf = (id) => { const t = camp.thing(CONFIG, id), n = camp.owned(CONFIG, run(), id); return !t.unit && t.shelf !== "items" && n > 0 ? ` <span class="st${U.fresh === id ? " new" : ""}">Step ${n}</span>` : ""; };
  function plate(id, no, key) {
    const t = camp.thing(CONFIG, id);
    if (no === "all" || no === "full") return `<span class="plate done"><i>✓</i>${esc(why(id, no))}</span>`;
    if (no === "party") return `<span class="plate done">${esc(why(id, no))}</span>`;
    if (no === "level" || no === "ghost") return `<span class="plate lock">${LOCK}<span>${no === "ghost" ? "Not won yet" : `After level ${t.level}`}</span></span>`;
    return `<span class="plate${no === "coins" ? " short" : ""}"><span class="pr"><u></u>${camp.priceOf(CONFIG, run(), id)}</span>${key ? `<kbd class="p-badge">${nameOf(key)}</kbd>` : ""}${no === "coins" ? `<small class="why">${esc(why(id, no))}</small>` : ""}</span>`;
  }
  function ware(id, look, keys) {
    const r = run(), t = camp.thing(CONFIG, id), no = camp.refused(CONFIG, r, id), key = keys[id], locked = no === "level" || no === "ghost";
    const cls = no === "coins" ? "is-short" : no === "all" || no === "full" || no === "party" ? "is-done" : locked ? "is-locked" : "";
    const says = t.ghost ? CONFIG.ghosts[t.ghost].says : camp.saysOf(CONFIG, r, id);
    const line = locked ? `<span class="nx why">${esc(whyLine(id, no))}</span>` : `<span class="nx">${parts(id).map(([lab, now, next]) => `<span class="nn"><span class="lab">${esc(lab)}</span> <em>${esc(now)}</em>${next ? ` <i>→</i> <strong>${esc(next)}</strong>` : ""}</span>`).join(" ")}${no === "party" ? ` <span class="nn why">${esc(whyLine(id, no))}</span>` : ""}</span>`;
    return `<button type="button" class="ware ${look} ${cls}" data-id="${id}"${key ? ` data-note="${key}"` : ""}><span class="ico">${SHOP[id] || GHOST[t.ghost] || ""}</span><b class="nm">${esc(t.name)}${stepOf(id)}</b><span class="says">${esc(says)}</span>${line}${plate(id, no, key)}</button>`;
  }
  // the mirror: him (the art draws him into #sh-fig), his ghosts at his shoulders, a few of his soldiers behind him and
  // how many more, and his bag at his feet
  const MEN = 8;
  function mirror() {
    const r = run(), Z = CONFIG.wizards[r.wizard] || CONFIG.wizards[1], g = kit(), fresh = U.fresh, F = fresh && camp.thing(CONFIG, fresh);
    const by = Object.keys(CONFIG.allies.kinds).map((k) => r.allies.filter((a) => a.kind === k && !a.convert).length), men = [];
    for (let left = by.reduce((a, b) => a + b, 0), i = 0; left > 0 && men.length < MEN; i++) { const k = i % by.length; if (by[k] > 0) { by[k]--; left--; men.push(Object.keys(CONFIG.allies.kinds)[k]); } }
    const all = r.allies.filter((a) => !a.convert).length, newAt = F?.unit ? men.lastIndexOf(F.unit) : -1;
    const man = (k, i) => `<i class="${i === newAt ? "new" : ""}" data-kind="${k}">${SHOP[k] || ""}</i>`;
    const L = men.map((k, i) => [k, i]).filter(([, i]) => i % 2 === 0), R = men.map((k, i) => [k, i]).filter(([, i]) => i % 2 === 1);
    // at his shoulders: the two who come along, as the two places on the shelf say (one not won yet, dimmed; a free place)
    const sg = (who, i) => (who ? `<span class="sg ${i % 2 ? "r" : "l"} ${r.ghosts[who] ? "won" : "not"}${F?.ghost === who ? " new" : ""}" data-ghost="${who}">${GHOST[who] || ""}<small>${r.ghosts[who] ? esc(CONFIG.ghosts[who].short) : "not won"}</small></span>` : `<span class="sg ${i % 2 ? "r" : "l"} free"><small>free</small></span>`);
    $("sh-on").innerHTML = `<div class="men l">${L.map(([k, i]) => man(k, i)).join("")}</div><div class="men r">${R.map(([k, i]) => man(k, i)).join("")}</div>${all > men.length ? `<b class="more">+${all - men.length}</b>` : ""}`
      + places(g.ghosts).map(sg).join("")
      + `<div class="belt">${g.bag.map((id) => { const n = camp.owned(CONFIG, r, id); return `<span class="${n ? "" : "zero"}${fresh === id ? " new" : ""}" data-bag="${id}" title="${esc(camp.thing(CONFIG, id).name)}">${SHOP[id] || ""}${n}</span>`; }).join("")}</div>`;
    $("sh-name").textContent = `${Z.name}, as ${Z.she ? "she" : "he"} is now`;
    $("sh-alt").innerHTML = SPELL[Z.spell] || "";
    // him, drawn again when it is somebody else
    const cv = $("sh-fig"), m = $("sh-mirror"), n = r.wizard;
    m.dataset.wizard = n;
    if (U.figOf === n) return;
    U.figOf = n; m.classList.remove("drawn");
    // (if the art could not draw him, the spell stands in, and the next painting asks again)
    X.snap?.(cv, { kind: "wizard", n, done: (ok) => { if (U.figOf !== n) return; if (ok) m.classList.add("drawn"); else U.figOf = null; } });
  }
  function army() {
    const r = run(), own = r.allies.filter((a) => !a.convert), kinds = Object.keys(CONFIG.allies.kinds).map((k) => [k, own.filter((a) => a.kind === k).length]).filter(([, n]) => n);
    $("sh-party").innerHTML = `<span class="lab">With you</span>${kinds.map(([k, n]) => `<span class="ros on" title="${esc(CONFIG.allies.kinds[k].name)}">${SHOP[k] || ""}<b>${n}</b></span>`).join("") || `<span class="lab dim">nobody yet</span>`}<span class="cap" id="sh-cap"><b>${own.length}</b> of ${CONFIG.recruit.party}</span><span class="rec">Each recruitment brings <b>${camp.soldiersOf(CONFIG, r)}</b> soldiers</span>`;
  }
  function paintShop(keep) {
    const r = run(), g = kit(), keys = camp.shopKeys(CONFIG, X.hand?.() || "r"), Z = CONFIG.wizards[r.wizard] || CONFIG.wizards[1], h = Z.she ? { his: "her", him: "her" } : { his: "his", him: "him" };
    $("sh-coins").textContent = r.gold;
    for (const k of Object.keys(HEAD)) { const head = $("sh-h-" + k); head.innerHTML = `${HEAD[k](h)} <small>${k === "army" ? "" : sub(k, g[k])}</small>`; head.hidden = !g[k].length; }
    $("sh-hands").innerHTML = g.hands.map((id) => ware(id, "w-row c-blue", keys)).join("");
    $("sh-charms").innerHTML = g.charms.map((id) => ware(id, "w-row c-blue", keys)).join("");
    $("sh-ghosts").innerHTML = bench(g.ghosts) + places(g.ghosts).map((who) => (who ? ware(idOf(who), "w-row c-blue w-ghost", keys) : FREE)).join("");
    $("sh-bag").innerHTML = g.bag.map((id) => ware(id, "w-tile c-brown", keys)).join("");
    $("sh-troops").innerHTML = g.army.map((id) => ware(id, "w-row c-green", keys)).join("");
    army();
    mirror();
    // middle C presses the highlight, as everywhere: Go on wears its badge while the highlight is on it
    $("sh-out").querySelector("kbd").textContent = nameOf(camp.PRESS_NOTE);
    for (const b of document.querySelectorAll("#shop .ware")) b.onclick = () => U.buy(b.dataset.id);
    for (const b of document.querySelectorAll("#sh-ghosts .gb")) b.onclick = () => U.pickGhost(b.dataset.pick);
    if (keep) X.nav().refresh(document.querySelector(`#shop .ware[data-id="${keep}"]`) || document.querySelector(`#sh-ghosts .gb[data-pick="${keep}"]`));
  }
  /* --------------------------------------------- the ghosts' bench: two come along -- */
  // Every ghost on a bench at the top of his shelf: those he has won lit (the two who come along in gold, marked with
  // their place), the others dimmed with the level they come with. A tap or a ghost's key (camp.PICK_KEYS) takes one
  // along into a free place, or sends one who was along home; with both places taken, the shop asks in the page who
  // stays home. Under the bench the two places: each one's steps, a free place, or the next ghost to be won, dimmed
  const ghostsOf = (ids) => ids.map((id) => camp.thing(CONFIG, id).ghost).filter((who, i, l) => who && l.indexOf(who) === i);
  const idOf = (who) => kit().ghosts.find((id) => camp.thing(CONFIG, id).ghost === who) || who;
  function places(ids) {
    const r = run(), on = camp.along(CONFIG, r), all = ghostsOf(ids), home = all.some((w) => r.ghosts[w] && !on.includes(w));
    const next = all.filter((w) => !r.ghosts[w]).sort((a, b) => CONFIG.ghosts[a].level - CONFIG.ghosts[b].level);
    return Array.from({ length: CONFIG.along }, (_, i) => on[i] || (home ? null : next.shift() || null)).filter((w) => w || home);
  }
  const FREE = `<div class="sh-free"><span class="ico"></span><b>A free place</b><span>Pick a ghost above, and he comes along.</span></div>`;
  function bench(ids) {
    const r = run(), on = camp.along(CONFIG, r), all = ghostsOf(ids);
    if (!all.some((w) => r.ghosts[w])) return "";
    return `<div class="gbench" role="group" aria-label="Who comes along">${all.map((who) => {
      const K = CONFIG.ghosts[who], won = !!r.ghosts[who], i = on.indexOf(who), key = camp.PICK_KEYS[who];
      const tag = !won ? `${LOCK}Level ${K.level}` : i >= 0 ? `Along <i>${i + 1}</i>` : "At home";
      return `<button type="button" class="gb ${!won ? "not" : i >= 0 ? "on" : "home"}${K.short.length > 8 ? " long" : ""}" data-pick="${who}"${won && key ? ` data-note="${key}"` : ""} aria-pressed="${i >= 0}" title="${esc(K.name)}: ${esc(K.does || "")}"><span class="gb-face">${GHOST[who] || ""}</span><b>${esc(K.short)}</b><small>${tag}</small>${won && key ? `<kbd class="p-badge">${nameOf(key)}</kbd>` : ""}</button>`;
    }).join("")}</div>`;
  }
  const chip = (who) => document.querySelector(`#sh-ghosts .gb[data-pick="${who}"]`);
  U.pickGhost = (who) => {
    if (U.picking) return;
    const r = run(), res = camp.takeAlong(CONFIG, r, who);
    if (res === "ghost") { sfx.refuse(); X.shopMood("no"); say("ghost"); again(chip(who), "no"); X.nav().refresh(chip(who)); return; }
    if (res === "full") return askPick(who);
    X.saveRun(); sfx.tick(); say(res === "home" ? "stays" : "along");
    U.fresh = res === "along" ? idOf(who) : null; paintShop(); U.fresh = null;
    X.nav().refresh(chip(who)); again(chip(who), "bought");
  };
  // both places are taken: who stays home? In the page, never a browser dialog. His own button (he stays home himself)
  // changes nothing, and the highlight starts there
  const shelves = () => $("sh-shelves");
  function askPick(who) {
    const r = run(), on = camp.along(CONFIG, r), K = CONFIG.ghosts[who];
    U.picking = who;
    $("sh-pick-t").textContent = `Only ${["", "one", "two", "three"][CONFIG.along] || CONFIG.along} come along. Who stays home?`;
    $("sh-pick-l").textContent = `${K.short} can take the place of one of them.`;
    $("sh-pick-go").innerHTML = [...on, who].map((w) => { const key = camp.PICK_KEYS[w], me = w === who; return `<button type="button" class="pk${me ? " keep" : ""}" data-out="${w}"${key ? ` data-note="${key}"` : ""}><span class="gb-face">${GHOST[w] || ""}</span><b>${esc(CONFIG.ghosts[w].short)} stays home</b><small>${me ? "Nothing changes" : `${esc(K.short)} comes instead`}</small>${key ? `<kbd class="p-badge">${nameOf(key)}</kbd>` : ""}</button>`; }).join("");
    for (const b of $("sh-pick-go").querySelectorAll(".pk")) b.onclick = () => U.choosePick(b.dataset.out);
    $("sh-pick").hidden = false;
    shelves().setAttribute("data-nonav", ""); shelves().inert = true;
    X.nav().refresh($("sh-pick-go").querySelector(".keep"));
    sfx.tick();
  }
  U.closePick = (quiet = false) => {
    const who = U.picking;
    if (!who) return false;
    U.picking = null;
    $("sh-pick").hidden = true;
    shelves().removeAttribute("data-nonav"); shelves().inert = false;
    if (!quiet) { sfx.tick(); X.nav().refresh(chip(who)); }
    return true;
  };
  U.choosePick = (out) => {
    const who = U.picking;
    if (!who) return;
    if (out === who || !camp.swapAlong(CONFIG, run(), out, who)) return U.closePick();
    U.closePick(true);
    X.saveRun(); sfx.tick(); say("swap");
    U.fresh = idOf(who); paintShop(); U.fresh = null;
    X.nav().refresh(chip(who)); again(chip(who), "bought");
  };
  U.openShop = (then) => {
    U.closePick(true);
    U.shopThen = then || (() => U.openMap()); U.shopAt = null; U.fresh = null;
    X.leavePlay(); show("shop"); X.startGalop();
    $("sh-shelves").scrollTop = 0;
    say("hello");
    paintShop();
    // Kasimir's face, once: the art draws it from his shop
    if (!U.kas) X.snap?.($("sh-kas"), { kind: "keeper", done: (ok) => { if (ok) { U.kas = true; $("sh-kas-w").classList.add("drawn"); } } });
    X.nav().refresh($("sh-out"));
  };
  function say(kind) { const el = $("sh-says"); el.textContent = pickOf(SAYS[kind] || SAYS.coins); again(el, "pop"); }
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const again = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  U.buy = (id) => {
    const r = run(), no = camp.refused(CONFIG, r, id), el = () => document.querySelector(`#shop .ware[data-id="${id}"]`);
    if (no) {
      sfx.refuse(); X.shopMood("no"); say(no);
      again(el(), "no");
      X.nav().refresh(el());
      return;
    }
    const before = r.gold;
    camp.buy(CONFIG, r, id); X.saveRun(); sfx.buy(); X.shopMood("buy");
    say(camp.thing(CONFIG, id).unit ? "unit" : "buy");
    U.fresh = id; paintShop(id); U.fresh = null;
    bought(id, el(), before, r.gold);
  };
  // the bought moment: the coins leave the purse for it, the purse counts down, and the thing flies into the mirror,
  // to where it goes on him. Held still for those who ask for less motion: then only the numbers change
  function bought(id, el, from, to) {
    const coins = $("sh-coins"), t = camp.thing(CONFIG, id);
    again(el, "bought"); again($("sh-kas-w"), "hop");
    if (still() || !el) { coins.textContent = to; return; }
    fly($("sh-purse"), el.querySelector(".plate") || el, { n: 5 });
    countTo(coins, from, to);
    const at = t.unit ? $("sh-on").querySelector(".men i.new") || $("sh-on").querySelector(".more") : t.shelf === "items" ? $("sh-on").querySelector(`.belt [data-bag="${id}"]`) : t.ghost ? $("sh-on").querySelector(`.sg[data-ghost="${t.ghost}"]`) : $("sh-fig");
    setTimeout(() => { fly(el.querySelector(".ico") || el, at || $("sh-mirror"), { n: 1, icon: SHOP[id] || GHOST[t.ghost] || "", lift: 60, ms: 650 }); setTimeout(() => again($("sh-mirror"), "flash"), 600); }, 220);
  }
  const mid = (el) => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  function fly(a, b, { n = 5, icon = "", lift = 90, ms = 560 } = {}) {
    if (!a || !b || !a.animate) return;
    const [x0, y0] = mid(a), [x1, y1] = mid(b), host = $("shop");
    for (let i = 0; i < n; i++) {
      const d = document.createElement("i");
      d.className = icon ? "sh-fly ic" : "sh-fly"; if (icon) d.innerHTML = icon; host.append(d);
      const mx = (x0 + x1) / 2 + (i - n / 2) * 18, my = Math.min(y0, y1) - lift - (i % 3) * 16;
      const go = d.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(.5)`, opacity: 0 },
        { transform: `translate(${x0}px, ${y0}px) scale(1)`, opacity: 1, offset: 0.12 },
        { transform: `translate(${mx}px, ${my}px) scale(1.1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x1}px, ${y1}px) scale(.55)`, opacity: 0.9 },
      ], { duration: ms + i * 40, delay: i * 45, easing: "cubic-bezier(.35,.1,.35,1)", fill: "forwards" });
      go.onfinish = go.oncancel = () => d.remove();
    }
  }
  function countTo(el, from, to, ms = 480) {
    const me = (U.counting = {}), t0 = performance.now(), step = (t) => { if (U.counting !== me) return; const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(from + (to - from) * e); if (k < 1 && $("shop").classList.contains("show")) requestAnimationFrame(step); else el.textContent = run().gold; };
    requestAnimationFrame(step);
  }
  U.leaveShop = () => { U.closePick(true); const t = U.shopThen; U.shopThen = null; (t || (() => U.openMap()))(); };
  U.clearShop = () => { U.shopThen = null; };
  return U;
}
