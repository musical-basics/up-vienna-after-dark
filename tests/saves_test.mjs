import test from "node:test";
import assert from "node:assert/strict";
import { keyOf, better, hasProgress, wonOf, createSaves } from "../web/js/saves.js";
import { accountWanted } from "../web/js/account.js";
import { CAMPAIGNS } from "../web/js/campaigns.js";

// The run follows the account (2026-12-03): the key a run is kept under, the rule of which run wins, and the sync with
// the server, here with a server of the test's own (nothing leaves this process). The browser's side:
// tests/account_saves_test.mjs. The server's own rule: piano-game tools/vad-saves-db-test.sql.

const run = (o = {}) => ({ v: 1, seed: 42, wizard: 1, reached: 1, won: [], gold: 0, spent: 0, falls: 0, xp: { level: 1, have: 0 }, cards: {}, allies: [], todo: [], ...o });

// app.vad_save's rule, written out the way the SQL has it (and not with better()), so the two are checked against each other
const sqlTakes = (inc, old) => {
  const n = (x) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0);
  const bi = n(inc.began), bo = n(old.began), wi = inc.won.length, wo = old.won.length;
  return bi > bo || (bi === bo && (wi > wo || (wi === wo && n(inc.at) >= n(old.at))));
};

function world({ uid = null } = {}) {
  const store = new Map(), db = new Map(), calls = [];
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
  w.saves = createSaves({ campaigns: CAMPAIGNS, account: w.account, storage: w.storage, fetch: (u, o) => w.fetch(u, o), url: "https://db.test", anon: "anon", wait: 5, retry: 30 });
  w.adopted = [];
  w.saves.onAdopt = (cid) => w.adopted.push(cid);
  w.local = (cid, uid) => { const v = store.get(keyOf(CAMPAIGNS[cid].runKey, uid)); return v ? JSON.parse(v) : null; };
  w.seed = (cid, uid, r) => store.set(keyOf(CAMPAIGNS[cid].runKey, uid), JSON.stringify(r));
  return w;
}
const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms));

test("each player has a key of their own; a guest's is where it always was", () => {
  assert.equal(keyOf("vienna-after-dark-run", null), "vienna-after-dark-run");
  assert.equal(keyOf("vienna-after-dark-run", "user_A"), "vienna-after-dark-run@user_A");
  assert.notEqual(keyOf("vienna-after-dark-run", "user_A"), keyOf("vienna-after-dark-run", "user_B"));
  assert.equal(keyOf(CAMPAIGNS.furelise.runKey, "user_A"), "vienna-after-dark-furelise-run@user_A");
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
  assert.equal(w.db.get("user_A|vienna").gold, 140, "the account has it on the server");
  assert.equal(w.local("vienna", "user_A").gold, 140, "and on this browser, under its own key");
  assert.equal(w.local("vienna", null), null, "the guest's key is empty: it moved");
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
  assert.equal(out.vienna, "server");
  assert.equal(w.saves.read("vienna").gold, 30, "the account's run");
  assert.equal(w.local("vienna", null).gold, 400, "the guest's is untouched");
  assert.equal(w.db.get("user_A|vienna").gold, 30, "and the server's too");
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
  assert.equal(w.db.get("user_A|vienna").gold, 20, "and on the server a moment later");

  // another device won three more
  w.db.set("user_A|vienna", run({ won: [1, 2, 3, 4], reached: 5, gold: 600, at: 1 }));
  w.saves.write("vienna", run({ won: [1], reached: 2, gold: 25 }));
  await settle();
  assert.equal(w.db.get("user_A|vienna").gold, 600, "the won levels are not written away");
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
  assert.equal(w.db.get("user_A|vienna").gold, 30, "not sent: no server");
  assert.ok(w.saves.dirty.has("vienna"), "still to send");
  w.mode = "ok";
  await settle(60);
  assert.equal(w.db.get("user_A|vienna").gold, 90, "sent on the retry");

  // and a browser that is further when the page opens sends it then
  w.seed("vienna", "user_A", run({ won: [1, 2, 3], reached: 4, gold: 150, at: Date.now() + 5 }));
  w.saves.setOwner(null); w.saves.setOwner("user_A");
  const out = await w.saves.sync();
  assert.equal(out.vienna, "local");
  assert.equal(w.db.get("user_A|vienna").gold, 150);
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
  assert.equal(w.db.get("user_A|vienna").gold, 77);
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
  assert.equal(a.db.get("user_A|vienna").falls, 1, "a level played: a row");
  assert.equal(wonOf(a.db.get("user_A|vienna")), 0);
});
