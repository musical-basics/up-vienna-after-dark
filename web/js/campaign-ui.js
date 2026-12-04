// The screens of a campaign: the wizards, the street map, the cards after a level,
// recruitment, the shop. The rules are in campaign.js and convert.js; here they get a face.
import * as camp from "./campaign.js";
import * as con from "./convert.js";
import { words, nameOfCard, mostOf, levelOfCard, powersOf } from "./powers.js";
import { engrave, paint } from "./notation.js";
import { letterOf, nameOf } from "./phrases.js";
import { CARD, SPELL, PLACE, HAT, SHOP, GHOST } from "./icons.js";
import { KIND, clamp, TAU, smooth } from "./art/kit.js";
import { createStreetMaps, mapOf } from "./street-maps.js";
import { isStop, stopsOpen, beaten } from "./boss-stops.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// Vienna's street maps, one for every fifteen levels, are drawn in street-maps.js; Für Elise's forest map in elise-map.js

export function createCampaignUI(X) {
  const { G, CONFIG, sfx, show } = X;
  const U = { pick: 1, mapSel: 1, deal: null, rec: null };
  const levelOf = (n) => CONFIG.levels.find((l) => l.n === n) || (CONFIG.stops || []).find((l) => l.n === n);   // or a boss stop (boss-stops.js)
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
    $("wz-stats").innerHTML = STATS.map(([k, name, lo, hi]) => { const v = Z[k], f = clamp((v - lo) / (hi - lo)), e = clamp((1 - lo) / (hi - lo)), say = k === "damage" && Z.priest ? "Conversion" : name; return `<div class="st ${v > 1 ? "up" : v < 1 ? "dn" : ""}"><span>${say}</span><i><u style="width:${Math.round(f * 100)}%"></u><em style="left:${Math.round(e * 100)}%"></em></i></div>`; }).join("");      // (the priest's notes turn, they do not burn)
    const M = CONFIG.hands.r.move;
    $("wz-hint").textContent = `${nameOf(M.left)} and ${nameOf(M.right)} or the arrows to look, middle C to choose`;
    $("wz-ok").classList.toggle("is", U.pick === run().wizard);
  }
  U.lookWizard = (d) => { const n = Object.keys(CONFIG.wizards).length; U.pick = ((U.pick - 1 + d + n) % n) + 1; sfx.tick(); paintWizards(); };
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
    $("mp-notes").innerHTML = `${esc(((L.names && L.names.length ? L.names : L.idea ? [L.idea] : [])).slice(0, 4).join(" · "))}${best ? `<br><small>Best: ${Math.round(best.acc * 100)}% right</small>` : ""}`;
    $("mp-line").innerHTML = `<b>${esc(CONFIG.wizards[r.wizard].name)}</b>, level ${r.xp.level} <span>${r.gold} coins</span>${r.allies.length ? `<span class="al">${r.allies.length > CONFIG.allies.chips ? `${r.allies.length} soldiers` : r.allies.map((a) => esc(a.name)).join(", ")}</span>` : ""}${r.staff ? `<span>staff +${r.staff}</span>` : ""}`;
    $("mp-cards").innerHTML = kitRow(r.cards) || `<em>No cards yet: three to choose from after every level</em>`;
    noteInto($("mp-note"), goNote(L.hand), L.hand, 54);
    X.layFor(L);
    X.nav().refresh(document.querySelector("#map-sheet .pl.sel, #map-sheet .lv.sel, #map-sheet .bs.sel"));
  }
  U.okMap = () => { if (isStop(U.mapSel) && !stopsOpen(run())) return; sfx.wave(); X.play(U.mapSel); };
  const kitRow = (cards) => Object.keys(CONFIG.cards.list).filter((id) => cards[id]).map((id) => `<span class="k" title="${esc(nameOfCard(CONFIG, id, many()))}">${CARD[id]}${cards[id] > 1 ? `<b>${Math.min(cards[id], mostOf(CONFIG, id))}</b>` : ""}</span>`).join("");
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
    $("cd-row").innerHTML = ids.map((id, i) => { const K = CONFIG.cards.list[id], lv = levelOfCard(CONFIG, r.cards, id) + 1, max = mostOf(CONFIG, id); return `<button type="button" class="card ${K.kind}" data-i="${i}" data-note="${notes[i]}" ${i === 1 ? "data-first" : ""}><span class="num">${i + 1}</span><span class="nc"></span><span class="ico">${CARD[id]}</span><b>${esc(cap(nameOfCard(CONFIG, id, many())))}</b><span class="pips">${Array.from({ length: max }, (_, k) => `<i class="${k < lv - 1 ? "had" : k === lv - 1 ? "now" : ""}"></i>`).join("")}</span><p>${esc(words(CONFIG, id, lv, many(), spellNow()))}</p></button>`; }).join("");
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
      else if (X.campaignId?.() !== "elise" && mapOf(run().reached) > streets.seenOf(run())) U.openMap(run().reached);   // a new map: its page turns first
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
  const SAYS = { hello: ["Everything in here winds up. Most of it winds down again, too.", "Mind the train. It does not mind you.", "Coins, please. Buttons I have enough of."], buy: ["A fine piece. It squeaks, but only on Thursdays.", "Wound and oiled. Off it goes!", "You will not regret it before level ten."], coins: ["Not for that many coins, my dear.", "Come back with a heavier purse."], full: ["Your bag is full of those."], all: ["That is the last of them, and you have it."], party: ["That is an army already. Any more and they would trip over one another."], unit: ["There you are. He does as he is told, mostly.", "Feed him, oil him, and he will not leave your side."], level: ["Those came in on the carousel. Stop it, and they are yours."] };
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
