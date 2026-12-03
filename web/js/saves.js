// Where a run is kept (2026-12-03). Lionel: "the save progression is saved to the browser storage rather than to the
// account. When I sign out of one account and then log into another, I still see the same stats on my characters."
//
// THE BROWSER'S COPY IS FILED UNDER WHO PLAYS IT. A guest's run is where it always was (the campaign's runKey in
// campaigns.js); a signed-in account's is that key with "@" and its Clerk user id. So another account signed in on this
// browser reads another key, and never sees the first one's run.
//
// THE ACCOUNT'S RUN IS KEPT ON THE SERVER (piano-game tools/migrations/2026-12-03-vienna-after-dark-saves.sql: the table
// app.vad_saves, one row per account and campaign, read with app.vad_saves_mine and written only with app.vad_save).
// Every save is written here at once and sent a moment later (one request for a burst of them). Read when the page
// opens and when the account changes.
//
// THE FURTHER RUN WINS, here (better) and on the server (app.vad_save), the same rule: a campaign begun later ("New
// campaign"), else more levels won, else the later save. A won level is never written away by a browser that was behind:
// the server refuses it and answers with its run, which this browser then keeps. A server that cannot be reached loses
// nothing: the run plays on from this browser's copy, which is further, so it is sent at the next chance.
//
// A GUEST'S RUN MOVES INTO THE ACCOUNT, ONCE: signed in, with no run of the account's for that campaign anywhere (not on
// the server, nothing of note on this browser), a guest's run with something in it goes to the account and leaves the
// guest's key. If the account has one already, the account's is played and the guest's stays the guest's.
//
// NEVER WITH ANOTHER ACCOUNT'S TOKEN: a run is sent only while the account that owns it is the one signed in.
//
// Plain logic, no page: game.js gives it the storage, fetch and the account (account.js); tests/saves_test.mjs drives it.

export const keyOf = (runKey, uid) => (uid ? `${runKey}@${uid}` : runKey);
export const wonOf = (r) => (r && Array.isArray(r.won) ? r.won.length : 0);
const stamp = (x) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.floor(x)) : 0);
// something played in it (a fresh run, or one where only a wizard was chosen, has nothing to keep)
export const hasProgress = (r) => !!r && (wonOf(r) > 0 || (r.reached | 0) > 1 || (r.falls | 0) > 0 || (r.gold | 0) > 0 || (r.spent | 0) > 0
  || !!(r.xp && ((r.xp.level | 0) > 1 || (r.xp.have | 0) > 0)));
// which of two runs of one campaign to keep: `a`, unless `b` is further. THE SERVER'S RULE TOO (app.vad_save): change both.
export function better(a, b) {
  if (!a || !b) return a || b || null;
  const ba = stamp(a.began), bb = stamp(b.began);
  if (ba !== bb) return ba > bb ? a : b;
  const wa = wonOf(a), wb = wonOf(b);
  if (wa !== wb) return wa > wb ? a : b;
  return stamp(b.at) > stamp(a.at) ? b : a;
}
const sameRun = (a, b) => !!a && !!b && stamp(a.began) === stamp(b.began) && wonOf(a) === wonOf(b) && stamp(a.at) === stamp(b.at);

export function createSaves({ campaigns, account, storage, fetch: get, url, anon, now = () => Date.now(), wait = 1500, retry = 30000, log = () => {} }) {
  let timer = 0, flushing = null, again = false, syncing = null;
  const runKeyOf = (cid) => (campaigns[cid] || campaigns.vienna).runKey;
  const readAs = (cid, uid) => { try { const r = JSON.parse(storage.getItem(keyOf(runKeyOf(cid), uid))); return r && typeof r === "object" ? r : null; } catch { return null; } };
  const put = (cid, uid, r) => { try { storage.setItem(keyOf(runKeyOf(cid), uid), JSON.stringify(r)); } catch { /* a private window */ } };
  const drop = (cid, uid) => { try { storage.removeItem(keyOf(runKeyOf(cid), uid)); } catch { /* a private window */ } };
  // the owner's token, only while the owner is the account signed in
  async function tokenFor(uid) {
    if (!uid || account.uid !== uid) return null;
    const t = await account.token();
    return t && account.uid === uid ? t : null;
  }
  async function rpc(fn, body, token, keepalive = false) {
    const res = await get(`${url}/rest/v1/rpc/${fn}`, {
      method: "POST", keepalive,
      headers: { apikey: anon, Authorization: `Bearer ${token}`, "Content-Type": "application/json", "Content-Profile": "app" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    if (!res.ok) { const e = new Error(`${fn} ${res.status}`); e.status = res.status; try { e.code = JSON.parse(text).code; } catch { /* not json */ } throw e; }
    return text ? JSON.parse(text) : null;
  }
  const schedule = (ms) => { clearTimeout(timer); timer = setTimeout(() => S.flush(), ms); };

  const S = {
    owner: null,           // whose runs this page reads and writes: a Clerk user id, or null for a guest
    dirty: new Set(),      // the owner's campaigns whose run here the server has not been sent yet
    has: {},               // the owner's campaigns the server is known to have a run of
    onAdopt: null,         // (campaign): the owner's run of it here was replaced (the server's, or the guest's moved in)

    setOwner(uid) {
      uid = uid || null;
      if (uid === S.owner) return;
      S.owner = uid; S.dirty.clear(); S.has = {}; clearTimeout(timer);
    },
    read(cid) { return readAs(cid, S.owner); },
    // a run saved by the game: kept here now, and sent to the account soon
    write(cid, run) {
      if (!run) return;
      run.at = now();
      put(cid, S.owner, run);
      if (S.owner) { S.dirty.add(cid); schedule(wait); }
    },

    // the account's runs on the server against this browser's, for every campaign. Resolves with what was done with each
    // ("moved", "server", "local", "same", "none") or a word for why nothing could be ("guest", "no token", "offline").
    sync() {
      if (syncing) return syncing;
      syncing = (async () => {
        const uid = S.owner;
        if (!uid) return "guest";
        const token = await tokenFor(uid);
        if (!token) return "no token";
        let mine;
        try { mine = (await rpc("vad_saves_mine", {}, token)) || {}; } catch (e) { log("sync", e.message); return "offline"; }
        if (S.owner !== uid) return "moved on";
        const out = {};
        for (const cid of Object.keys(campaigns)) {
          let server = mine[cid]?.run || null;
          if (server) S.has[cid] = true;
          const local = readAs(cid, uid), guest = readAs(cid, null);
          if (!server && !hasProgress(local) && hasProgress(guest)) {
            let ans = null;
            try { ans = await rpc("vad_save", { p_campaign: cid, p_run: guest, p_only_new: true }, token); } catch (e) { log("move", e.message); out[cid] = "offline"; continue; }
            if (S.owner !== uid) return "moved on";
            S.has[cid] = true;
            if (ans?.kept) { put(cid, uid, guest); drop(cid, null); out[cid] = "moved"; S.onAdopt?.(cid); continue; }
            server = ans?.run || null;           // the account got one meanwhile (another device): the guest's stays the guest's
          }
          const pick = better(local, server);
          if (!pick) out[cid] = "none";
          else if (sameRun(local, server)) out[cid] = "same";
          else if (pick === server) { put(cid, uid, server); out[cid] = "server"; S.onAdopt?.(cid); }
          else { S.dirty.add(cid); out[cid] = "local"; }
        }
        if (S.dirty.size) await S.flush();
        log("sync", out);
        return out;
      })().finally(() => { syncing = null; });
      return syncing;
    },

    // send what the server has not had yet (keepalive: the page is going away)
    flush(keepalive = false) {
      clearTimeout(timer);
      if (flushing) { again = true; return flushing; }
      flushing = (async () => {
        const uid = S.owner;
        if (!uid || !S.dirty.size) return;
        const token = await tokenFor(uid);
        if (!token) return;                       // signed out, or another account: it waits for its own (sync on its next visit)
        let failed = false;
        for (const cid of [...S.dirty]) {
          if (S.owner !== uid) return;
          S.dirty.delete(cid);
          const run = readAs(cid, uid);
          if (!run || (!S.has[cid] && !hasProgress(run))) continue;      // nothing worth a row yet
          try {
            const ans = await rpc("vad_save", { p_campaign: cid, p_run: run, p_only_new: false }, token, keepalive);
            if (S.owner !== uid) return;
            S.has[cid] = true;
            if (ans && !ans.kept && ans.run) {
              // the account is further somewhere else: that run is the one kept, here too (unless this one moved on since)
              const mine = readAs(cid, uid);
              if (better(mine, ans.run) === ans.run && !sameRun(mine, ans.run)) { put(cid, uid, ans.run); S.onAdopt?.(cid); }
            }
          } catch (e) {
            log("flush", cid, e.message);
            S.dirty.add(cid);
            if (e.code === "P1930") return;       // no account row (the main game makes it): kept here, sent on a later visit
            failed = true;
          }
        }
        if (failed) schedule(retry);
      })().finally(() => {
        flushing = null;
        if (again) { again = false; if (S.dirty.size) schedule(0); }
      });
      return flushing;
    },
  };
  return S;
}
