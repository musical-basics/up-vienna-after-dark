// The campaign: a run through the levels that is kept. Plain data in, plain data
// out (it is stored as JSON); no page, no clock and no chance of its own.
import { rngOf } from "./core.js";
import { levelOfCard, valueAt, stepsAt, ghostOf } from "./powers.js";
import { shareOf } from "./party.js";
import { campaignOf } from "./campaigns.js";

// the soldiers' names: twelve to begin with (the first twelve stay as they were), and as many in all as the army may be
// large (CONFIG.recruit.party), so that no two who walk with him share one (seven letters at most: they have to fit on a chip)
export const NAMES = ["Anton", "Ferdl", "Poldi", "Schani", "Xaver", "Gustl", "Franzl", "Pepi", "Wenzel", "Toni", "Vinzenz", "Alois",
  "Sepp", "Hansi", "Fritzl", "Lois", "Rudi", "Girgl", "Karli", "Nandl", "Burli", "Mitzi", "Liesl", "Gretl",
  "Vroni", "Wastl", "Hias", "Jackl", "Luggi", "Seppl", "Ferry", "Heini", "Ossi", "Erni", "Bertl", "Edi"];

export function newRun(seed = 1) {
  return { v: 1, seed, wizard: 1, reached: 1, won: [], cards: {}, offers: {}, picked: [], staff: 0, allies: [], nextAlly: 1, fallen: 0, recruited: {}, gold: 0, spent: 0, shop: {}, bag: { mana: 0, health: 0, grenade: 0, revive: 0 }, bought: {}, ghosts: {}, xp: { level: 1, have: 0 }, best: {}, falls: 0, todo: [], forest: FOREST };
}

// FÜR ELISE'S LEVELS AS THEY ARE NUMBERED NOW (2026-12-05). Its eleven levels became twenty, the bosses at 10 and 20
// (Lionel: "make the boss levels level 10 and level 20? Whatever is level 10 right now, make that level 11"): the Music
// Box was 11 and is 10, the Last Lantern was 10 and is 11. A run kept from before numbers the two the old way round.
// `forest` says which way a run numbers them: a run made now says FOREST; one without it is from before, and its 10 and
// 11 change places everywhere a level is named (what it won, its best, its cards dealt and picked, its recruitments,
// what it has still to do), once: the run says FOREST after, so it is never turned back. Nothing it won is lost. A run
// that had won the old 10 but not the box finds the box open, and the Last Lantern it won open too (a won stop is open
// on the forest map), and it is the box it goes on to; once the box is won, the road goes on at 12
export const FOREST = 2;
const swap = (n) => (n === 10 ? 11 : n === 11 ? 10 : n);
const swapKeys = (o) => (o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [/^\d+$/.test(k) ? String(swap(+k)) : k, v])) : o);
export function forestRun(r) {
  if (!r || r.forest === FOREST) return r;
  r.won = r.won.map((n) => swap(n));
  r.best = swapKeys(r.best); r.offers = swapKeys(r.offers); r.recruited = swapKeys(r.recruited);
  if (Array.isArray(r.picked)) r.picked = r.picked.map((p) => (Array.isArray(p) ? [swap(p[0]), ...p.slice(1)] : p));
  r.todo = r.todo.map((t) => (typeof t === "string" ? t.replace(/^(cards|recruit):(\d+)$/, (m, what, n) => `${what}:${swap(+n)}`) : t));
  // where he had got to: the old 10 or 11 without the box won is the box now; anywhere else, as it was
  if ((r.reached | 0) >= 10 && !r.won.includes(10)) r.reached = 10;
  r.forest = FOREST;
  return r;
}
// a new campaign: what the shop calls "for good" stays (its upgrades, the barracks), and so do the purse, the bag and the
// wizard's own level; the cards, the allies and the road begin again
export function again(old, seed = 1) {
  const r = newRun(seed), keep = (o) => JSON.parse(JSON.stringify(o));
  if (!old) return r;
  r.wizard = old.wizard; r.gold = old.gold | 0; r.shop = keep(old.shop); r.bought = keep(old.bought); r.bag = keep(old.bag); r.xp = keep(old.xp);
  return r;
}
// a run as it was stored: whatever is missing or wrong is as in a new one. campaign: whose run it is (a Für Elise run from
// before its twenty levels is numbered as they are now, forestRun)
export function revive(data, cfg, campaign) {
  const fresh = newRun((data && data.seed) || 1);
  if (!data || data.v !== 1) return null;
  const r = { ...fresh, ...data, forest: data.forest };
  if (!Array.isArray(r.allies) || !Array.isArray(r.won) || !Array.isArray(r.todo) || typeof r.cards !== "object") return null;
  if (campaign === "elise") forestRun(r);
  r.forest = FOREST;
  if (r.cards.fairy) { r.cards.bird = r.cards.fairy; delete r.cards.fairy; }      // the lamp fairy became a bird of tin
  for (const id of Object.keys(r.offers)) r.offers[id] = r.offers[id].map((c) => (c === "fairy" ? "bird" : c));
  r.bag = { ...fresh.bag, ...r.bag }; r.shop = { ...r.shop }; r.bought = { ...r.bought }; r.ghosts = Object.fromEntries(Object.keys(cfg.ghosts).filter((k) => r.ghosts && r.ghosts[k]).map((k) => [k, true]));
  // the two who come along, first to last as the run stored them: a run from before there were more than two has every
  // ghost it won (Beethoven and Mozart)
  r.along = along(cfg, r);
  // a ghost who came after the run was past his level (config.ghosts owed): his, and his screen first, as if his level had
  // just been won (afterLevel), in the order of their levels; he takes a free place along if there is one. Unlike one won
  // in a level, he does not push the first one home: four given at once would send home the two a returning player
  // took along, without his seeing it. Only what the run itself says it won counts, and only a level of these streets
  // (not a stop in the forest of another campaign)
  const owed = Object.keys(cfg.ghosts).filter((who) => { const K = cfg.ghosts[who]; return K.owed && !r.ghosts[who] && r.won.includes(K.level) && cfg.levels.some((l) => l.n === K.level && !l.section); }).sort((a, b) => cfg.ghosts[a].level - cfg.ghosts[b].level);
  for (const who of owed) { r.ghosts[who] = true; if (r.along.length < cfg.along) r.along = [...r.along, who]; }
  if (owed.length) r.todo = [...owed.filter((who) => !r.todo.includes("ghost:" + who)).map((who) => "ghost:" + who), ...r.todo];
  delete r.roster; delete r.drink;                           // (units are bought one by one now: what opening them cost comes back)
  for (const [k, price] of [["archer", 120], ["knight", 210]]) if (r.shop[k]) { r.gold += price; delete r.shop[k]; delete r.bought[k]; }
  for (const id of Object.keys(r.cards)) if (!cfg.cards.list[id]) delete r.cards[id];
  const last = Math.max(...cfg.levels.map((l) => l.n));
  r.reached = Math.min(last, Math.max(1, r.reached | 0));
  // a level won opens the one after it, as afterLevel does: a run that won the last level there was (50) before the
  // next ones were made (51) finds the next one open. In a piece's country (campaigns.js gate), never past a boss not
  // beaten yet (a Für Elise run from before its twenty levels may have the Last Lantern won and not the box before it: forestRun)
  const gate = !campaignOf(campaign).gate ? Infinity : Math.min(Infinity, ...cfg.levels.filter((l) => l.boss && !r.won.includes(l.n)).map((l) => l.n));
  for (const n of r.won) { const next = cfg.levels.find((l) => l.n > n); if (next) r.reached = Math.max(r.reached, Math.min(next.n, gate)); }
  if (!cfg.wizards[r.wizard]) r.wizard = 1;
  r.allies = r.allies.filter((a) => a && cfg.allies.kinds[a.kind]);
  for (const a of r.allies) if (!(typeof a.hp === "number" && a.hp > 0 && a.hp < 1)) delete a.hp;      // (a save from before: full)
  r.converts = Array.isArray(r.converts) ? r.converts.filter((c) => c && cfg.enemies[c.kind] && !cfg.enemies[c.kind].boss).slice(0, cfg.priest.most) : [];
  for (const c of r.converts) if (!(typeof c.hp === "number" && c.hp > 0 && c.hp <= 1)) c.hp = 1;
  if (!r.converts.length) delete r.converts;
  return r;
}

/* -------------------------------------------------------------------- cards -- */
// the three cards of a level: always the same ones for a run, so reloading the
// page is no second throw; one of them is always a way to hit harder. Every card can
// come again, however often it was taken (no card has a last level: powers.js), so
// there are always three; only those for soldiers wait until he has some, and those for
// grenades until grenades are his (grenadesOf). A deal has one grenade card at most, so
// the two never crowd it. (A run kept from when cards could run out may hold a short
// deal, or an empty one: it is dealt again)
export function offer(cfg, run, level) {
  const L = cfg.cards.list, nades = grenadesOf(cfg, run), open = Object.keys(L).filter((id) => (!L[id].allies || run.allies.length) && (!L[id].grenades || nades));
  if (run.offers[level] && run.offers[level].length >= Math.min(cfg.cards.offer, open.length)) return run.offers[level];
  const rng = rngOf(run.seed * 7919 + level * 104729 + 3);
  const out = [], take = (list) => { const l = list.filter((id) => !out.includes(id) && !(L[id].grenades && out.some((o) => L[o].grenades))); if (!l.length) return false; out.push(l[Math.floor(rng() * l.length)]); return true; };
  take(open.filter((id) => /fire|friend/.test(L[id].kind) && !L[id].allies));
  while (out.length < cfg.cards.offer && out.length < open.length) if (!take(open)) break;
  // not always in the same place
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return (run.offers[level] = out);
}
// are grenades his, so that their cards can matter: a grenade in his bag, one bought in this run (a new campaign keeps
// what was bought), or a grenade card taken already (he goes on with what he began)
export const grenadesOf = (cfg, run) => (run.bag && run.bag.grenade | 0) > 0 || (run.bought && run.bought.grenade | 0) > 0 || Object.keys(cfg.cards.list).some((id) => cfg.cards.list[id].grenades && (run.cards && run.cards[id] | 0) > 0);
export function pick(cfg, run, level, id) {
  if (!run.todo.includes("cards:" + level) || !(run.offers[level] || []).includes(id)) return false;
  const was = levelOfCard(cfg, run.cards, id);
  run.cards[id] = was + 1;
  if (id === "hardy") hardier(cfg, run, was, was + 1);
  run.picked.push([level, id]);
  run.todo = run.todo.filter((t) => t !== "cards:" + level);
  delete run.offers[level];
  return true;
}

// his soldiers' health card, picked: each soldier who lives has as much more health at once as his whole health grew
// (nothing refills them between levels, so the pick is felt in the next level, not some day). Their kept health is a
// share of the whole (keepSide), so the share is worked out again against the new whole; one who was whole stays whole.
// The card has no last level: its share is read as every card's is, powers.js valueAt (its list ran out at 4 and gave a
// kept health of NaN at 5, which was saved)
function hardier(cfg, run, from, to) {
  const at = (n) => (n > 0 ? valueAt(cfg, "hardy", "share", n) : 0), m0 = 1 + at(from), m1 = 1 + at(to);
  if (!(Number.isFinite(m0) && Number.isFinite(m1) && m1 > 0)) return;
  for (const a of run.allies) {
    if (!(typeof a.hp === "number" && a.hp > 0 && a.hp < 1)) continue;
    const k = (a.hp * m0 + (m1 - m0)) / m1;
    if (k >= 0.9995) delete a.hp; else a.hp = Math.round(k * 1000) / 1000;
  }
}

/* ------------------------------------------------------------ after a level -- */
// his side as a level leaves it, won or lost, is how the next one finds it (Lionel, 2026-12-04: "make the soldiers also
// not regenerate their health between rounds"; "The creatures should stay converted with you through the levels").
// Each soldier who lived keeps the share of his health he has (hp, to three places; full: none kept, as a save from
// before has it), and the priest's converts who lived are kept as they are: { kind, hp: the share of its health,
// golden }. A level left half way writes nothing: the next try begins as that level did. Plain data: the score's
// (core.js score) allies and converts
export function keepSide(cfg, run, s) {
  const left = new Map((s.allies || []).map((a) => [a.id, a]));
  for (const a of run.allies) {
    const o = left.get(a.id);
    if (!o || !(o.maxHp > 0)) continue;
    const k = shareOf(o);
    if (k < 1) a.hp = k; else delete a.hp;
  }
  if (!Array.isArray(s.converts)) return;
  run.converts = s.converts.slice(0, cfg.priest.most).map((c) => ({ ...c }));
  if (!run.converts.length) delete run.converts;
}
export function afterLevel(cfg, run, level, s) {
  // the next one he has not won (a Für Elise run from before has its Last Lantern won, after the box: forestRun)
  const L = cfg.levels.find((l) => l.n === level), next = cfg.levels.find((l) => l.n > level && !run.won.includes(l.n)) || cfg.levels.find((l) => l.n > level);
  run.xp = { ...s.xp };
  if (s.bag) run.bag = { ...run.bag, ...s.bag };             // what was drunk or thrown is gone, won or lost
  if (s.won || cfg.allies.goneOnFall) {
    const lived = new Set(s.allies.map((a) => a.id));
    run.fallen += run.allies.filter((a) => !lived.has(a.id)).length;
    run.allies = run.allies.filter((a) => lived.has(a.id));
  }
  keepSide(cfg, run, s);                                     // won or lost
  if (!s.won) { run.falls++; return; }
  const first = !run.won.includes(level);
  run.staff = s.staff;
  run.gold += s.gold.total;
  const b = run.best[level];
  if (!b || s.accuracy > b.acc) run.best[level] = { acc: s.accuracy, time: s.time };
  run.todo = run.todo.filter((t) => !/^(cards|recruit):/.test(t));
  // a ghost is won on the streets; the forest (a level that plays a part of Für Elise, its section) has none, at 20 either
  // (and comes along at once: campaign.js joinAlong; who went home for him is his screen's to say, run.went)
  if (!L.section) for (const [who, K] of Object.entries(cfg.ghosts)) if (K.level === level && !run.ghosts[who]) {
    run.ghosts[who] = true; run.todo.unshift("ghost:" + who);
    const out = joinAlong(cfg, run, who);
    if (out) run.went = { ...run.went, [who]: out };
  }
  if (first) { run.won.push(level); run.todo.push("cards:" + level); offer(cfg, run, level); }
  if (next) run.reached = Math.max(run.reached, next.n);
  if (L.recruit && places(cfg, run, level) > 0) run.todo.push("recruit:" + level);
}
// how many soldiers a recruitment brings: two, and one more for every bigger barracks (it has no last step), never more
// than a whole army; when the level is played again, only as many as are missing from what could have come by now
export const soldiersOf = (cfg, run) => Math.min(cfg.recruit.party, cfg.recruit.soldiers + stepsAt(cfg, "budget", run.shop && run.shop.budget));
export function places(cfg, run, level) {
  const each = soldiersOf(cfg, run), rounds = cfg.levels.filter((l) => l.recruit && (run.won.includes(l.n) || l.n === level)).length;
  return Math.max(0, Math.min(each, rounds * each - run.allies.filter((a) => !a.paid).length, cfg.recruit.party - run.allies.length));
}
// who comes after this level: the pair it names, in turn
export const callers = (cfg, level, n) => { const who = cfg.levels.find((l) => l.n === level).recruit.who; return Array.from({ length: n }, (_, i) => who[i % who.length]); };
// the next name in turn that nobody who walks with him has (when every name is taken, the one in turn)
export function nameFor(run) {
  const used = new Set(run.allies.map((a) => a.name));
  for (let i = 0; i < NAMES.length; i++) { const n = NAMES[(run.nextAlly - 1 + i) % NAMES.length]; if (!used.has(n)) return n; }
  return NAMES[(run.nextAlly - 1) % NAMES.length];
}
function soldier(cfg, run, kind, o = {}) {
  const s = { id: "a" + run.nextAlly, kind, name: nameFor(run), power: cfg.recruit.power, ...o };
  run.nextAlly++;
  return s;
}
// after recruitment: those who were converted
export function enlist(cfg, run, level, kinds) {
  const came = [];
  for (const kind of kinds.slice(0, places(cfg, run, level))) { const s = soldier(cfg, run, kind); run.allies.push(s); came.push(s); }
  run.recruited[level] = Math.max(run.recruited[level] || 0, kinds.length);
  run.todo = run.todo.filter((t) => t !== "recruit:" + level);
  return came;
}

/* ------------------------------------------------------------------- the ghosts -- */
// Two of the ghosts he has won come with him into a level (cfg.along); the others wait at home. run.along: their names,
// first to last, and that is how they stand everywhere: on the left of the screen in a level, Along 1 in the shop, at
// his left shoulder in the mirror. A run that has never said (it is from before) takes the first he won, in the order
// of their levels. The places are a queue (Lionel, 2026-12-05: "it swaps out Beethoven first. Mozart becomes number one
// and Chopin becomes number two"): one who joins takes the last place, and when every place is taken the first goes
// home and the others move up one. Nobody is asked who stays home
export function along(cfg, run) {
  const won = (who) => !!(run.ghosts && run.ghosts[who] && cfg.ghosts[who]);
  const l = Array.isArray(run.along) ? run.along : Object.keys(cfg.ghosts);
  return [...new Set(l)].filter(won).slice(0, cfg.along);
}
// for the level: { who: true } for those who come along, first to last, as createGame takes them
export const alongOf = (cfg, run) => Object.fromEntries(along(cfg, run).map((who) => [who, true]));
// he joins at the end of the queue (one along already moves there from his place); the one who went home, or null
export function joinAlong(cfg, run, who) {
  const now = along(cfg, run).filter((k) => k !== who), out = now.length >= cfg.along ? now.shift() : null;
  run.along = [...now, who];
  return out;
}
// a ghost picked on the shop's bench: "along" (he takes a free place), "swap" (both places were taken: the first went
// home, the second moved up, he is second now), "moved" (he was first: now he is last, the newest), "same" (he is the
// last already: nothing changes), or why not ("ghost": he is not won)
export function takeAlong(cfg, run, who) {
  if (!cfg.ghosts[who] || !(run.ghosts && run.ghosts[who])) return "ghost";
  const now = along(cfg, run), i = now.indexOf(who);
  if (i >= 0 && i === now.length - 1) { run.along = now; return "same"; }
  const out = joinAlong(cfg, run, who);
  return i >= 0 ? "moved" : out ? "swap" : "along";
}

/* --------------------------------------------------------------------- the shop -- */
export const SHELVES = ["items", "upgrades", "barracks"];
export const thing = (cfg, id) => { for (const k of SHELVES) if (cfg.shop[k][id]) return { ...cfg.shop[k][id], id, shelf: k }; return null; };
// how many of it he has: items in the bag, upgrades and the barracks for good (the steps he is on), soldiers who walk
// with him
export const owned = (cfg, run, id) => { const t = thing(cfg, id); return t.unit ? run.allies.filter((a) => a.kind === t.unit).length : t.shelf === "items" ? run.bag[id] | 0 : run.shop[id] | 0; };
// what the next one costs: price, then `more` times the one before. An upgrade has no last step: past its first
// shop.first steps (today's prices) each costs shop.past of the third one's price more than the one before (config.js)
export function priceOf(cfg, run, id) {
  const t = thing(cfg, id), k = Math.max(0, run.bought[id] | 0), S = cfg.shop;
  if (t.unit || t.shelf === "items" || k < S.first) return Math.round(t.price * Math.pow(t.more, k));
  return Math.round(t.price * Math.pow(t.more, S.first - 1) * (1 + S.past * (k - S.first + 1)));
}
// why it cannot be bought now, or null. An upgrade is never "all": it has no last step. Only the bigger barracks stops
// selling, once a recruitment brings a whole army
export function refused(cfg, run, id) {
  const t = thing(cfg, id);
  if (!t) return "nothing";
  if (t.level && !run.won.includes(t.level)) return "level";
  if (t.ghost && !(run.ghosts && run.ghosts[t.ghost])) return "ghost";      // a ghost's steps: not before he has that ghost
  if (t.unit) return run.allies.length >= cfg.recruit.party ? "party" : run.gold < priceOf(cfg, run, id) ? "coins" : null;
  if (t.shelf === "items" && owned(cfg, run, id) >= t.most) return "full";
  if (id === "budget" && soldiersOf(cfg, run) >= cfg.recruit.party) return "all";
  return run.gold < priceOf(cfg, run, id) ? "coins" : null;
}
export function buy(cfg, run, id) {
  if (refused(cfg, run, id)) return false;
  const t = thing(cfg, id), p = priceOf(cfg, run, id);
  run.gold -= p;
  run.spent += p;
  run.bought[id] = (run.bought[id] | 0) + 1;
  if (t.unit) run.allies.push(soldier(cfg, run, t.unit, { paid: true })); else if (t.shelf === "items") run.bag[id]++; else run.shop[id] = (run.shop[id] | 0) + 1;
  return true;
}
// what it says on the shelf: in the words of his spell when it has some (the priest's notes turn instead of hitting);
// {gives} is what the next step adds. A ghost's steps say what he has now and what the next step makes of it
// ("3.2 → 3.8"): there is always a next one
export function saysOf(cfg, run, id) {
  const t = thing(cfg, id), Z = cfg.wizards[run.wizard] || cfg.wizards[1], n = (run.shop && run.shop[id]) | 0;
  if (!t.ghost) return ((Z.spell && t[Z.spell]) || t.says).replace("{gives}", () => twoOf(stepsAt(cfg, id, n + 1) - stepsAt(cfg, id, n), 0)[0]);
  const now = ghostOf(cfg, t.ghost, n), next = ghostOf(cfg, t.ghost, n + 1);
  return t.says.replace(/\{(\w+)\}/g, (m, key) => (typeof now[key] === "number" ? twoOf(now[key], next[key]).join(" → ") : m));
}
// what he has and what the next step makes of it, as the shop shows them: to one place (a share in whole percent), or
// to as many more as it takes to tell them apart, two at most (far past step 3 a share or a rest moves by little)
export function twoOf(a, b, pc = false) {
  for (let d = pc ? 0 : 1; ; d++) {
    const f = (v) => String(Math.round(v * (pc ? 100 : 1) * 10 ** d) / 10 ** d);
    if (f(a) !== f(b) || d >= 2) return [f(a), f(b)];
  }
}
// the note that buys each thing on the shelf (its badge), for the hand the keys are laid for. The bag is on the keys that
// use it in a fight (config hands: health, mana, a grenade) and the spring on the G beside them; the ghosts, his hands and
// the bigger barracks keep their keys in either hand; the charms and the soldiers go with the hand, the charms swapping
// octaves with the bag. None is a key that moves the highlight (either hand's, with B or with C down), opens the menu, or
// is middle C, which presses the highlight as in every menu (PRESS_NOTE; the highlight starts on Go on, so at first it
// goes on). A thing with no key here is bought with the highlight, as before
export const PRESS_NOTE = 60;
const SHOP_KEYS = {
  both: { beethoven: 57, mozart: 59, chopin: 56, liszt: 58, bach: 61, rachmaninoff: 63, staff: 62, sword: 64, shield: 65, budget: 67 },
  r: { revive: 55, purse: 76, chant: 77, heal: 79, swordsman: 81, archer: 83, knight: 84, mage: 86, cannon: 88 },
  l: { revive: 79, purse: 52, chant: 53, heal: 55, swordsman: 36, archer: 38, knight: 40, mage: 41, cannon: 43 },
};
export function shopKeys(cfg, hand = "r") {
  const h = hand === "l" ? "l" : "r", H = cfg.hands[h];
  return { ...SHOP_KEYS.both, ...SHOP_KEYS[h], health: H.health, mana: H.mana, grenade: H.grenade };
}
// the keys that pick who comes along on the ghosts' bench: six black keys in a row from F sharp 5 up, the same in either
// hand, none a ware's, a moving key, a menu key or middle C
export const PICK_KEYS = { beethoven: 78, mozart: 80, chopin: 82, liszt: 85, bach: 87, rachmaninoff: 90 };
// what everything there is would cost: once each item, every upgrade to step shop.first (3, where the steps used to
// end; past it they have no end); soldiers apart. Finite, whatever is added to the shelves
export function everything(cfg) { let sum = 0; for (const k of SHELVES) for (const t of Object.values(cfg.shop[k])) if (!t.unit) for (let i = 0; i < (k === "items" ? 1 : cfg.shop.first); i++) sum += Math.round(t.price * Math.pow(t.more, i)); return sum; }
export const nextTodo = (run) => { const t = run.todo[0]; if (!t) return null; const [what, n] = t.split(":"); return what === "ghost" ? { what, who: n } : { what, level: +n }; };

export function postCardAction(midi) {
  if (typeof midi !== "number" || !Number.isFinite(midi)) return null;
  if (midi > 60) return "next";
  if (midi <= 60 && ((midi % 12) + 12) % 12 === 6) return "shop";
  if (midi <= 60 && ((midi % 12) + 12) % 12 === 5) return "map";
  return null;
}
