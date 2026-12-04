import test from "node:test";
import assert from "node:assert/strict";
import { keyOf, better, hasProgress, wonOf, createSaves, charsOf, mergeStores, isStore } from "../web/js/saves.js";
import { accountWanted } from "../web/js/account.js";
import { CAMPAIGNS } from "../web/js/elise.js";
import { CONFIG } from "../web/js/config.js";

// The run follows the account (2026-12-03): the key a run is kept under, the rule of which run wins, and the sync with
// the server, here with a server of the test's own (nothing leaves this process). The browser's side:
// tests/account_saves_test.mjs. The server's own rule: piano-game tools/vad-saves-db-test.sql.
// Every character is his own (2026-12-04): a store per campaign and player with a run for each character; the old
// single run moves into it, a copy kept, here and on the server.

const run = (o = {}) => ({ v: 1, seed: 42, wizard: 1, reached: 1, won: [], gold: 0, spent: 0, falls: 0, xp: { level: 1, have: 0 }, cards: {}, allies: [], todo: [], ...o });

// app.vad_save's rule, written out the way the SQL has it (and not with better()), so the two are checked against each other
const sqlTakes = (inc, old) => {
  const n = (x) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0);
  const bi = n(inc.began), bo = n(old.began), wi = inc.won.length, wo = old.won.length;
  return bi > bo || (bi === bo && (wi > wo || (wi === wo && n(inc.at) >= n(old.at))));
};

function world({ uid = null, db = new Map() } = {}) {
  const store = new Map(), calls = [];
  const w = {
    store, db, calls, mode: "ok",
    storage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    account: { uid, token: async () => (w.account.uid ? `tok-${w.account.uid}` : null) },
    async fetch(url, opts) {
      const fn = url.split("/rpc/")[1], auth = opts.headers.Authorization.replace("Bearer ", ""), body = JSON.parse(opts.body);
      calls.push({ fn, auth, body });
      if (w.mode === "down") throw new TypeError("Failed to fetch");
      const who = /^tok-/.test(auth) ? auth.slice(4) : null;
      const answer = (status, data) => ({ ok: status < 300, status, text: async () => JSON.stringify(data) });
      if (!who) return answer(400, { code: "P1930", message: "Sign in first." });
      if (fn === "vad_saves_mine") {
        const out = {};
        for (const [k, v] of db) { const [u, c] = k.split("|"); if (u === who) out[c] = { run: v }; }
        return answer(200, out);
      }
      const k = `${who}|${body.p_campaign}`, old = db.get(k);
      if (!old) { db.set(k, body.p_run); return answer(200, { kept: true, run: body.p_run }); }
      if (!body.p_only_new && sqlTakes(body.p_run, old)) { db.set(k, body.p_run); return answer(200, { kept: true, run: body.p_run }); }
      return answer(200, { kept: false, run: old });
    },
  };
  w.saves = createSaves({ campaigns: CAMPAIGNS, account: w.account, storage: w.storage, fetch: (u, o) => w.fetch(u, o), url: "https://db.test", anon: "anon", wait: 5, retry: 30, ...charsOf(CONFIG.wizards) });
  w.adopted = [];
  w.saves.onAdopt = (cid) => w.adopted.push(cid);
  const key = (cid, uid, end = "") => keyOf(CAMPAIGNS[cid].runKey + end, uid);
  // this browser's store, and the run of the character played now in it
  w.store = (cid, uid) => { const v = store.get(key(cid, uid, "-chars")); return v ? JSON.parse(v) : null; };
  w.local = (cid, uid) => { const s = w.store(cid, uid); return s ? s.chars[s.current] || null : null; };
  w.old = (cid, uid) => { const v = store.get(key(cid, uid)); return v ? JSON.parse(v) : null; };
  w.backup = (cid, uid) => { const v = store.get(key(cid, uid, "-backup")); return v ? JSON.parse(v) : null; };
  // a run as the game before characters kept it (one key, one run)
  w.seedOld = (cid, uid, r) => store.set(key(cid, uid), JSON.stringify(r));
  // a store holding this one run, played now
  w.seed = (cid, uid, r) => { const id = CONFIG.wizards[r.wizard].id; store.set(key(cid, uid, "-chars"), JSON.stringify({ v: 1, chars: { [id]: r }, current: id, won: r.won.map((n) => `${id}:${n}`), began: r.began || 0, at: r.at || 0 })); };
  // the server's row: the run of the character played now in its store
  w.srv = (cid, u = "user_A") => { const s = db.get(`${u}|${cid}`); return s && s.chars ? s.chars[s.current] : s || null; };
  return w;
}
const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));

test("each player has a key of their own; a guest's is where it always was", () => {
  assert.equal(keyOf("vienna-after-dark-run", null), "vienna-after-dark-run");
  assert.equal(keyOf("vienna-after-dark-run", "user_A"), "vienna-after-dark-run@user_A");
  assert.notEqual(keyOf("vienna-after-dark-run", "user_A"), keyOf("vienna-after-dark-run", "user_B"));
  assert.equal(keyOf(CAMPAIGNS.elise.runKey, "user_A"), "vienna-after-dark-elise-run@user_A");
});

test("Clerk is asked only on the game's domain under /vienna-after-dark/, or when a test says so", () => {
  assert.equal(accountWanted({ host: "app.ultimatepianist.com", path: "/vienna-after-dark/" }), true);
  assert.equal(accountWanted({ host: "app.ultimatepianist.com", path: "/vienna-after-dark/index.html" }), true);
  assert.equal(accountWanted({ host: "app.ultimatepianist.com", path: "/" }), false);
  assert.equal(accountWanted({ host: "up-vienna-after-dark.vercel.app", path: "/" }), false);
  assert.equal(accountWanted({ host: "localhost", path: "/vienna-after-dark/" }), false);
  assert.equal(accountWanted({ host: "localhost", path: "/", flag: "on" }), true);
  assert.equal(accountWanted({ host: "app.ultimatepianist.com", path: "/vienna-after-dark/", flag: "off" }), false);
});

test("the further run wins: a campaign begun later, then more levels won, then the later save; a tie keeps the first", () => {
  const a = run({ won: [1, 2], at: 100 }), b = run({ won: [1], at: 900 });
  assert.equal(better(a, b), a, "more won beats a later save");
  assert.equal(better(b, a), a);
  const c = run({ won: [1, 2], at: 200 });
  assert.equal(better(a, c), c, "as many won: the later save");
  assert.equal(better(a, run({ won: [1, 2], at: 100 })), a, "a tie keeps the first");
  const fresh = run({ won: [], began: 5000, at: 1 });
  assert.equal(better(a, fresh), fresh, "New campaign: begun later, nothing won, still the one");
  assert.equal(better(fresh, run({ won: [1, 2, 3, 4], at: 99999 })), fresh, "the old campaign does not come back over it");
  assert.equal(better(null, a), a); assert.equal(better(a, null), a); assert.equal(better(null, null), null);
  assert.equal(better(run({ won: [1], began: "soon" }), run({ won: [1, 2] })).won.length, 2, "a stamp that is not a number is 0");
  // the game's rule and the server's are one rule
  const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
  for (let i = 0; i < 3000; i++) {
    const x = run({ began: pick([undefined, 0, 10, 20, "x"]), won: Array(pick([0, 1, 2, 3])).fill(1), at: pick([undefined, 0, 5, 9, -3, 7.5]) });
    const y = run({ began: pick([undefined, 0, 10, 20, "x"]), won: Array(pick([0, 1, 2, 3])).fill(1), at: pick([undefined, 0, 5, 9, -3, 7.5]) });
    assert.equal(better(x, y) === x, sqlTakes(x, y), JSON.stringify([x.began, x.won.length, x.at, y.began, y.won.length, y.at]));
  }
});

test("progress worth a row: a level won or reached, a fall, coins, experience; not a fresh run", () => {
  assert.equal(hasProgress(null), false);
  assert.equal(hasProgress(run()), false);
  assert.equal(hasProgress(run({ wizard: 4 })), false, "a wizard chosen and nothing played");
  for (const o of [{ won: [1] }, { reached: 2 }, { falls: 1 }, { gold: 5 }, { xp: { level: 1, have: 3 } }, { xp: { level: 2, have: 0 } }]) assert.equal(hasProgress(run(o)), true, JSON.stringify(o));
});

test("a guest's run moves into a fresh account once; the next account gets nothing of it", async () => {
  const w = world({ uid: "user_A" });
  w.seed("vienna", null, run({ won: [1, 2], reached: 3, gold: 140 }));
  w.saves.setOwner("user_A");
  const out = await w.saves.sync();
  assert.equal(out.vienna, "moved");
  assert.equal(w.srv("vienna").gold, 140, "the account has it on the server");
  assert.equal(w.local("vienna", "user_A").gold, 140, "and on this browser, under its own key");
  assert.equal(w.store("vienna", null), null, "the guest's key is empty: it moved");
  assert.deepEqual(w.adopted, ["vienna"]);
  assert.equal(w.calls.find((c) => c.fn === "vad_save").body.p_only_new, true, "only where the account has none");

  w.account.uid = "user_B"; w.saves.setOwner("user_B");
  const outB = await w.saves.sync();
  assert.equal(outB.vienna, "none");
  assert.equal(w.saves.read("vienna"), null, "B starts fresh");
  assert.equal(w.db.has("user_B|vienna"), false);
  assert.ok(w.calls.every((c) => c.auth !== "tok-user_B" || c.fn !== "vad_save"), "nothing of A's was sent as B");
});

test("an account that has a run keeps it, and the guest's stays the guest's", async () => {
  const w = world({ uid: "user_A" });
  w.db.set("user_A|vienna", run({ won: [1], reached: 2, gold: 30, at: 10 }));
  w.seed("vienna", null, run({ won: [1, 2, 3], reached: 4, gold: 400 }));
  w.saves.setOwner("user_A");
  const out = await w.saves.sync();
  assert.equal(out.vienna, "both", "the account's run comes here, and goes back to the server as a store");
  assert.equal(w.saves.read("vienna").gold, 30, "the account's run");
  assert.equal(w.local("vienna", null).gold, 400, "the guest's is untouched");
  assert.equal(w.srv("vienna").gold, 30, "and the server's too");
});

test("a save is sent a moment later; one the server has a further run against is refused, and the further run is kept here", async () => {
  const w = world({ uid: "user_A" });
  w.saves.setOwner("user_A");
  await w.saves.sync();
  const r = run({ won: [1], reached: 2, gold: 20 });
  w.saves.write("vienna", r);
  assert.equal(w.local("vienna", "user_A").gold, 20, "kept on this browser at once");
  assert.ok(r.at > 0, "stamped");
  await settle();
  assert.equal(w.srv("vienna").gold, 20, "and on the server a moment later");

  // another device won three more with the same character
  const other = structuredClone(w.db.get("user_A|vienna"));
  other.chars.edward = run({ won: [1, 2, 3, 4], reached: 5, gold: 600, at: 1 });
  other.won = [...new Set([...other.won, "edward:1", "edward:2", "edward:3", "edward:4"])];
  w.db.set("user_A|vienna", other);
  w.saves.write("vienna", run({ won: [1], reached: 2, gold: 25 }));
  await settle();
  assert.equal(w.srv("vienna").gold, 600, "the won levels are not written away");
  assert.equal(w.local("vienna", "user_A").gold, 600, "the further run is kept here");
  assert.deepEqual(w.adopted, ["vienna"]);
});

test("the server away: the run plays on here and is sent when it is back", async () => {
  const w = world({ uid: "user_A" });
  w.db.set("user_A|vienna", run({ won: [1], reached: 2, gold: 30, at: 10 }));
  w.mode = "down";
  w.saves.setOwner("user_A");
  assert.equal(await w.saves.sync(), "offline");
  w.seed("vienna", "user_A", run({ won: [1], reached: 2, gold: 30, at: 10 }));
  w.saves.write("vienna", run({ won: [1, 2], reached: 3, gold: 90 }));
  await settle();
  assert.equal(w.srv("vienna").gold, 30, "not sent: no server");
  assert.ok(w.saves.dirty.has("vienna"), "still to send");
  w.mode = "ok";
  await settle(90);
  assert.equal(w.srv("vienna").gold, 90, "sent on the retry");
  assert.equal(w.db.get("user_A|vienna-backup").gold, 30, "the account's old run copied before it was written over");

  // and a browser that is further when the page opens sends it then
  w.seed("vienna", "user_A", run({ won: [1, 2, 3], reached: 4, gold: 150, at: Date.now() + 5 }));
  w.saves.setOwner(null); w.saves.setOwner("user_A");
  const out = await w.saves.sync();
  assert.equal(out.vienna, "local");
  assert.equal(w.srv("vienna").gold, 150);
});

test("a run is never sent with another account's token", async () => {
  const w = world({ uid: "user_A" });
  w.saves.setOwner("user_A");
  await w.saves.sync();
  w.account.uid = "user_B";                         // B signed in elsewhere; this page still holds A's run (a level in hand)
  w.saves.write("vienna", run({ won: [1, 2], reached: 3, gold: 77 }));
  await w.saves.flush();
  await settle();
  assert.equal(w.db.has("user_B|vienna"), false, "nothing reached B");
  assert.equal(w.db.has("user_A|vienna"), false, "nor A (not signed in here now)");
  assert.equal(w.local("vienna", "user_A").gold, 77, "kept for A on this browser");
  assert.ok(w.calls.every((c) => c.fn !== "vad_save"));
  // A back: sent
  w.account.uid = "user_A"; w.saves.setOwner(null); w.saves.setOwner("user_A");
  await w.saves.sync();
  assert.equal(w.srv("vienna").gold, 77);
});

test("a guest's saves stay on this browser; a fresh run of an account's is not worth a row", async () => {
  const w = world();
  w.saves.setOwner(null);
  w.saves.write("vienna", run({ won: [1], reached: 2 }));
  await settle();
  assert.equal(w.calls.length, 0, "a guest sends nothing");
  assert.equal(w.local("vienna", null).won.length, 1);

  const a = world({ uid: "user_A" });
  a.saves.setOwner("user_A");
  await a.saves.sync();
  a.saves.write("vienna", run({ wizard: 3 }));
  await settle();
  assert.equal(a.db.size, 0, "a wizard chosen, nothing played: no row");
  a.saves.write("vienna", run({ wizard: 3, falls: 1, xp: { level: 1, have: 4 } }));
  await settle();
  assert.equal(a.srv("vienna").falls, 1, "a level played: a row");
  assert.equal(wonOf(a.srv("vienna")), 0);
});

/* ------------------------------------------------------------ every character is his own (2026-12-04) -- */
const sixty = (o = {}) => run({ wizard: 1, reached: 61, won: Array.from({ length: 60 }, (_, i) => i + 1), gold: 2400, xp: { level: 60, have: 10 }, shop: { boots: 2 }, bag: { mana: 3, health: 2 }, allies: [{ id: "a1", kind: "swordsman", name: "Vroni", power: 1.3 }], ghosts: { mozart: true }, at: 1000, ...o });

test("an old single run moves to the character it was played with, and a copy of it is kept", () => {
  for (const uid of [null, "user_A"]) {
    const w = world({ uid });
    w.saves.setOwner(uid);
    const old = sixty({ wizard: 3 });
    w.seedOld("vienna", uid, old);
    const r = w.saves.read("vienna");
    assert.equal(r.wizard, 3, "Bartl Docht's, as it said");
    assert.equal(r.xp.level, 60);
    assert.deepEqual(Object.keys(w.store("vienna", uid).chars), ["docht"]);
    assert.equal(w.store("vienna", uid).current, "docht");
    assert.deepEqual(w.backup("vienna", uid), old, "the copy, as it was");
    assert.equal(w.old("vienna", uid), null, "the old key is gone (it moved)");
    assert.deepEqual(w.saves.read("vienna"), r, "once: read again, the same");
    assert.equal(w.saves.read("vienna", 8), null, "the priest has nothing");
    // a tab still open on the old game writes the old key again: what it played comes in too, and the copy stays the first
    w.seedOld("vienna", uid, sixty({ wizard: 3, won: [...old.won, 61], reached: 62, at: 2000 }));
    assert.equal(w.saves.read("vienna").won.length, 61);
    assert.deepEqual(w.backup("vienna", uid), old);
  }
  // Für Elise too, on its own key
  const e = world();
  e.seedOld("elise", null, run({ wizard: 2, won: [1, 2], reached: 3, gold: 9 }));
  assert.equal(e.saves.read("elise").wizard, 2);
  assert.equal(e.saves.read("vienna"), null);
});

test("an old run that says the priest is Edward's: a level 60 is never a priest's", () => {
  const w = world();
  w.seedOld("vienna", null, sixty({ wizard: 8 }));
  const r = w.saves.read("vienna");
  assert.equal(r.wizard, 1, "Edward");
  assert.equal(r.xp.level, 60);
  assert.equal(w.store("vienna", null).chars.edward.wizard, 1, "filed as him");
  assert.equal(w.saves.read("vienna", 8), null, "Brother Anselm is new");
  assert.equal(w.saves.current("vienna"), 1);
  assert.equal(w.backup("vienna", null).wizard, 8, "the copy says what it said");
});

test("a new character starts at level 1 with nothing carried over; switching back restores the first exactly", () => {
  const w = world();
  w.saves.write("vienna", sixty());
  const edward = w.saves.read("vienna");
  // the game makes the new one (game.js switchTo: readRun(n) || freshRun(n)); here as it would
  assert.equal(w.saves.read("vienna", 8), null);
  const anselm = run({ wizard: 8 });
  w.saves.write("vienna", anselm);
  assert.equal(w.saves.current("vienna"), 8, "the priest is played now");
  const now = w.saves.read("vienna");
  assert.equal(now.wizard, 8);
  assert.equal(now.xp.level, 1); assert.equal(now.gold, 0); assert.equal(now.won.length, 0);
  assert.deepEqual(now.allies, []); assert.equal(now.reached, 1);
  anselm.won.push(1); anselm.reached = 2; anselm.gold = 12; w.saves.write("vienna", anselm);
  // back to Edward: his own run, as he left it
  const back = w.saves.read("vienna", 1);
  assert.deepEqual(back, edward);
  w.saves.write("vienna", back);
  assert.equal(w.saves.current("vienna"), 1);
  assert.equal(w.saves.read("vienna", 8).gold, 12, "and the priest keeps his");
  assert.deepEqual(Object.keys(w.saves.roster("vienna")).sort(), ["1", "8"]);
  assert.deepEqual(w.store("vienna", null).won.sort(), [...edward.won.map((n) => `edward:${n}`), "priest:1"].sort(), "every character's won levels");
});

test("the account's old run is copied to a row of its own, once; then the account holds every character", async () => {
  const db = new Map(), old = sixty({ wizard: 8, at: 50 });
  db.set("user_A|vienna", structuredClone(old));
  const a = world({ uid: "user_A", db });
  a.saves.setOwner("user_A");
  assert.equal((await a.saves.sync()).vienna, "both");
  assert.deepEqual(db.get("user_A|vienna-backup"), old, "copied first, as it was");
  assert.ok(isStore(db.get("user_A|vienna")), "the row is a store now");
  assert.equal(a.saves.read("vienna").wizard, 1, "Edward's, level 60");
  const backups = () => a.calls.filter((c) => c.body?.p_campaign === "vienna-backup").length;
  assert.equal(backups(), 1);
  // the priest begun on this device
  a.saves.write("vienna", run({ wizard: 8, won: [1], reached: 2, gold: 7, xp: { level: 2, have: 0 } }));
  await settle();
  const row = db.get("user_A|vienna");
  assert.deepEqual(Object.keys(row.chars).sort(), ["edward", "priest"]);
  assert.equal(row.current, "priest");
  // another device: both of them, and the one played last
  const b = world({ uid: "user_A", db });
  b.saves.setOwner("user_A");
  assert.equal((await b.saves.sync()).vienna, "server");
  assert.equal(b.saves.read("vienna").wizard, 8);
  assert.equal(b.saves.read("vienna", 1).xp.level, 60);
  assert.equal(b.saves.read("vienna", 8).gold, 7);
  a.saves.setOwner(null); a.saves.setOwner("user_A"); await a.saves.sync();
  assert.equal(backups(), 1, "the copy is made once");
});

test("two devices, two characters at once: each keeps the other's, nothing is written away", async () => {
  const db = new Map(), a = world({ uid: "user_A", db }), b = world({ uid: "user_A", db });
  a.saves.setOwner("user_A"); b.saves.setOwner("user_A");
  a.saves.write("vienna", sixty());
  await settle();
  await b.saves.sync();
  // A plays Edward on, B plays the priest, neither has heard of the other since
  a.saves.write("vienna", sixty({ won: [...sixty().won, 61], reached: 62, gold: 2500 }));
  b.saves.write("vienna", run({ wizard: 8, won: [1, 2], reached: 3, gold: 40, xp: { level: 3, have: 0 } }));
  await settle(120);
  await a.saves.sync(); await b.saves.sync();
  for (const w of [a, b]) {
    assert.equal(w.saves.read("vienna", 1).won.length, 61, "Edward's 61st");
    assert.equal(w.saves.read("vienna", 8).won.length, 2, "the priest's two");
  }
  const row = db.get("user_A|vienna");
  assert.equal(row.chars.edward.won.length, 61); assert.equal(row.chars.priest.won.length, 2);
});

test("a run behind the one the server has for its character (another tab's, older) is not sent: the further one comes back", async () => {
  const w = world({ uid: "user_A" });
  w.saves.setOwner("user_A");
  await w.saves.sync();
  w.saves.write("vienna", sixty());
  await settle();
  assert.equal(w.srv("vienna").won.length, 60);
  const at = w.local("vienna", "user_A").at;
  w.adopted.length = 0;
  w.saves.write("vienna", run({ won: [1, 2, 3], reached: 4, gold: 99 }));          // a stale tab saves, same campaign, fewer won
  await settle();
  assert.equal(w.srv("vienna").won.length, 60, "the server keeps the further run (its tops alone would have taken it)");
  assert.equal(w.local("vienna", "user_A").won.length, 60, "and it is the one here again");
  assert.equal(w.local("vienna", "user_A").at, at);
  assert.deepEqual(w.adopted, ["vienna"], "the game is told to take it");
  // the same campaign as far: the later save, even on a clock behind
  const same = sixty({ gold: 2600 });
  w.saves.write("vienna", same);
  assert.ok(same.at > at, "stamped after the one it follows");
  await settle();
  assert.equal(w.srv("vienna").gold, 2600);
  // a campaign begun later (New campaign): kept, though nothing is won in it yet
  w.saves.write("vienna", run({ began: Date.now(), gold: 2600, xp: { level: 60, have: 0 } }));
  await settle();
  assert.equal(w.srv("vienna").won.length, 0, "the server took it");
  assert.equal(w.srv("vienna").xp.level, 60);
});

test("the server takes a merged store over either of the two (its rule, the tops only grow)", () => {
  const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];
  const some = () => {
    const chars = {};
    for (const id of ["edward", "priest", "knopf"]) if (Math.random() < 0.7) chars[id] = run({ began: pick([0, 10, 20]), won: Array.from({ length: pick([0, 1, 3, 5]) }, (_, i) => i + 1), at: pick([0, 5, 9]) });
    const s = { v: 1, chars, current: "edward", won: [], began: 0, at: pick([0, 5, 9]) };
    return mergeStores(s, null);
  };
  for (let i = 0; i < 2000; i++) {
    const x = some(), y = some(), m = mergeStores(x, y);
    if (!m) continue;
    assert.ok(sqlTakes(m, y) && sqlTakes(m, x), JSON.stringify([x, y]));
    for (const id of Object.keys(m.chars)) assert.equal(m.chars[id], better(x.chars[id] || null, y.chars[id] || null));
  }
});
