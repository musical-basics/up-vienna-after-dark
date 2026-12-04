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
// EVERY CHARACTER IS HIS OWN (2026-12-04). Lionel: "you're not supposed to be able to change your level 60 wizard into
// a level 60 priest just like that ... when you start a new priest or another character, they start at level 1 ... like
// World of Warcraft, where you start an alt". What is kept per campaign and player is a STORE, one run for each of the
// eight characters: { v: 1, chars: { edward: <run>, priest: <run>, ... }, current: "edward", won, began, at }. The game
// still reads and writes one plain run (read, write): the run of the character played now, filed under its own wizard.
// Only the options stay the browser's (game.js opt). The store is what the server keeps in the campaign's row, so the
// SQL is unchanged; its rule judges the store by the top three: began (the latest "New campaign" of any of them), won
// (every character's won levels as "edward:5", and never fewer: a union) and at. Two stores are merged character by
// character, each the further run (better), and the tops only ever grow, so the merged store is always further than
// either: a browser that was behind is answered with the server's store, merges, and sends it again.
//
// THE OLD SINGLE RUN (before 2026-12-04) goes to the character it was played with; one that says the priest goes to
// Edward (the priest came the same day: what it holds was earned by a wizard, and kept when he was switched). A copy of
// it is kept first: this browser's under <runKey>-backup, the account's in the server row "<campaign>-backup" (written
// once, never read by the game), then it is merged in.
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

/* ---------------------------------------------------------------- the store, a run for each character -- */
export const isStore = (x) => !!x && typeof x === "object" && !!x.chars && typeof x.chars === "object" && !Array.isArray(x.chars);
const tagged = (id, r) => (Array.isArray(r?.won) ? r.won.map((n) => `${id}:${n}`) : []);
export const storeHasProgress = (st) => isStore(st) && Object.values(st.chars).some(hasProgress);
// the same runs, character by character
export const sameChars = (a, b) => {
  const A = isStore(a) ? a.chars : {}, B = isStore(b) ? b.chars : {};
  for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) if (A[id] ? !sameRun(A[id], B[id]) : !!B[id]) return false;
  return true;
};
// two stores of one player and campaign as one: each character's further run, the tops grown to cover both
export function mergeStores(a, b) {
  a = isStore(a) ? a : null; b = isStore(b) ? b : null;
  if (!a && !b) return null;
  const out = { v: 1, chars: {}, current: a?.current || b?.current || null, won: [], began: 0, at: 0 };
  for (const id of new Set([...Object.keys(a?.chars || {}), ...Object.keys(b?.chars || {})])) {
    const r = better(a?.chars[id] || null, b?.chars[id] || null);
    if (r) out.chars[id] = r;
  }
  const won = new Set([...(Array.isArray(a?.won) ? a.won : []), ...(Array.isArray(b?.won) ? b.won : [])]);
  for (const [id, r] of Object.entries(out.chars)) for (const w of tagged(id, r)) won.add(w);
  out.won = [...won];
  out.began = Math.max(stamp(a?.began), stamp(b?.began), ...Object.values(out.chars).map((r) => stamp(r.began)));
  out.at = Math.max(stamp(a?.at), stamp(b?.at));
  return out;
}

// the characters out of CONFIG.wizards, as createSaves takes them: their ids by wizard number, and whose an old single run
// is (the wizard it says; the priest's, Edward's: see above)
export const charsOf = (wizards) => ({
  chars: Object.fromEntries(Object.entries(wizards).map(([n, w]) => [n, w.id])),
  legacy: (r) => (wizards[r.wizard] && !wizards[r.wizard].priest ? +r.wizard : +Object.keys(wizards)[0]),
});

// chars: the wizard numbers and their ids ({ 1: "edward", ..., 8: "priest" }); legacy(run): whose an old single run is
export function createSaves({ campaigns, account, storage, fetch: get, url, anon, chars = { 1: "edward" }, legacy = (r) => r.wizard, now = () => Date.now(), wait = 1500, retry = 30000, log = () => {} }) {
  let timer = 0, flushing = null, again = false, syncing = null;
  const runKeyOf = (cid) => (campaigns[cid] || campaigns.vienna).runKey;
  const first = +Object.keys(chars)[0];
  const idOf = (n) => chars[n] || chars[first];
  const numOf = (id) => +(Object.keys(chars).find((n) => chars[n] === id) || first);
  // the store's key, the old single run's, and the copy kept of that
  const keys = (cid, uid) => ({ store: keyOf(runKeyOf(cid) + "-chars", uid), old: keyOf(runKeyOf(cid), uid), backup: keyOf(runKeyOf(cid) + "-backup", uid) });
  const load = (k) => { try { const r = JSON.parse(storage.getItem(k)); return r && typeof r === "object" ? r : null; } catch { return null; } };
  const keep = (k, r) => { try { storage.setItem(k, JSON.stringify(r)); return true; } catch { return false; /* a private window, or full */ } };
  const lose = (k) => { try { storage.removeItem(k); } catch { /* a private window */ } };
  // an old single run as a store: filed under its character, as that character
  const fromRun = (r) => {
    if (!r || r.v !== 1 || !Array.isArray(r.won)) return null;
    const id = idOf(legacy(r)), run = { ...r, wizard: numOf(id) };
    return { v: 1, chars: { [id]: run }, current: id, won: tagged(id, run), began: stamp(run.began), at: stamp(run.at) };
  };
  const asStore = (x) => (isStore(x) ? x : fromRun(x));
  // this browser's store of a player's campaign. An old single run here moves into it (once: its key goes; a copy stays)
  function readAs(cid, uid) {
    const k = keys(cid, uid), st = load(k.store), old = load(k.old);
    if (!old) return isStore(st) ? st : null;
    if (!load(k.backup)) keep(k.backup, old);
    const both = mergeStores(isStore(st) ? st : null, asStore(old));
    if (keep(k.store, both)) lose(k.old);
    return both;
  }
  const put = (cid, uid, st) => keep(keys(cid, uid).store, st);
  const drop = (cid, uid) => lose(keys(cid, uid).store);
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

    synced: false,         // the owner's runs were read from the server once (an old one there is copied first): sent only after
    hold: new Set(),       // the owner's campaigns whose old run on the server could not be copied yet: not written over
    seen: {},              // the owner's store of each campaign as the server was last known to have it

    setOwner(uid) {
      uid = uid || null;
      if (uid === S.owner) return;
      S.owner = uid; S.dirty.clear(); S.has = {}; S.synced = false; S.hold.clear(); S.seen = {}; clearTimeout(timer);
    },
    // the run of the character played now, or of wizard n; null when there is none
    read(cid, n) {
      const st = readAs(cid, S.owner), id = n ? idOf(n) : st?.current;
      const r = (id && st?.chars[id]) || null;
      return r && { ...r, wizard: numOf(id) };
    },
    // the wizard played now (the first, Edward, for nobody yet)
    current(cid) { const st = readAs(cid, S.owner); return st?.current ? numOf(st.current) : first; },
    // every character's run: { wizard number: run }
    roster(cid) { const st = readAs(cid, S.owner); return Object.fromEntries(Object.entries(st?.chars || {}).map(([id, r]) => [numOf(id), r])); },
    // a run saved by the game, under its wizard, who is the one played now: kept here now, and sent to the account soon
    write(cid, run) {
      if (!run) return;
      const id = idOf(run.wizard), st = readAs(cid, S.owner) || { v: 1, chars: {}, current: null, won: [], began: 0, at: 0 }, had = st.chars[id];
      run.at = Math.max(now(), had ? stamp(had.at) + 1 : 0);       // later than the one it follows, whatever this clock says
      st.chars[id] = run; st.current = id;
      st.won = [...new Set([...(Array.isArray(st.won) ? st.won : []), ...tagged(id, run)])];
      st.began = Math.max(stamp(st.began), stamp(run.began));
      st.at = Math.max(stamp(st.at), run.at);
      put(cid, S.owner, st);
      if (S.owner) { S.dirty.add(cid); schedule(wait); }
    },

    // the account's stores on the server against this browser's, for every campaign. Resolves with what was done with
    // each ("moved", "server", "local", "both", "same", "none") or a word for why nothing could be ("guest", "no token",
    // "offline").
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
          const raw = mine[cid]?.run || null;
          if (raw) S.has[cid] = true;
          if (raw && !isStore(raw) && !mine[`${cid}-backup`]) {
            // the account's single run from before the characters: copied first, into a row of its own, once
            try { await rpc("vad_save", { p_campaign: `${cid}-backup`, p_run: raw, p_only_new: true }, token); } catch (e) { log("backup", cid, e.message); S.hold.add(cid); out[cid] = "offline"; continue; }
            if (S.owner !== uid) return "moved on";
          }
          S.hold.delete(cid);
          let server = asStore(raw);
          const local = readAs(cid, uid), guest = readAs(cid, null);
          if (!server && !storeHasProgress(local) && storeHasProgress(guest)) {
            let ans = null;
            try { ans = await rpc("vad_save", { p_campaign: cid, p_run: guest, p_only_new: true }, token); } catch (e) { log("move", e.message); out[cid] = "offline"; continue; }
            if (S.owner !== uid) return "moved on";
            S.has[cid] = true;
            if (ans?.kept) { put(cid, uid, guest); drop(cid, null); S.seen[cid] = guest; out[cid] = "moved"; S.onAdopt?.(cid); continue; }
            server = asStore(ans?.run);          // the account got one meanwhile (another device): the guest's stays the guest's
          }
          // character by character, the further run: what the server has that is further comes here, and the other way
          S.seen[cid] = isStore(raw) ? server : null;          // (an old run there is sent over as a store, whatever)
          const both = mergeStores(local, server);
          if (!both) { out[cid] = "none"; continue; }
          const here = !sameChars(both, local) || (!local?.current && !!both.current), there = !isStore(raw) || !sameChars(both, server);
          if (here) { put(cid, uid, both); S.onAdopt?.(cid); }
          if (there) S.dirty.add(cid);
          out[cid] = here ? (there ? "both" : "server") : there ? "local" : "same";
        }
        S.synced = true;
        if (S.dirty.size) await S.flush();
        log("sync", out);
        return out;
      })().finally(() => { syncing = null; });
      return syncing;
    },

    // send what the server has not had yet (keepalive: the page is going away). Only after the server was read once (sync),
    // so an old run there is copied before anything is written over it.
    flush(keepalive = false) {
      clearTimeout(timer);
      if (S.owner && !S.synced && S.dirty.size) {
        if (keepalive) return Promise.resolve();          // kept here: sent on the next visit
        return S.sync().then((r) => { if (r === "offline" || S.hold.size) schedule(retry); });
      }
      if (flushing) { again = true; return flushing; }
      flushing = (async () => {
        const uid = S.owner;
        if (!uid || !S.dirty.size) return;
        const token = await tokenFor(uid);
        if (!token) return;                       // signed out, or another account: it waits for its own (sync on its next visit)
        let failed = false;
        for (const cid of [...S.dirty]) {
          if (S.owner !== uid) return;
          if (S.hold.has(cid)) continue;          // its old run on the server is copied first (the next sync)
          S.dirty.delete(cid);
          let st = readAs(cid, uid);
          if (!st || (!S.has[cid] && !storeHasProgress(st))) continue;      // nothing worth a row yet
          // a character here behind what the server has (another tab's older run saved over his): the server's, here too.
          // The store's won levels never shrink, so the server could not tell; this is where a won level is kept
          const was = S.seen[cid], ahead = was && mergeStores(st, was);
          if (ahead && !sameChars(ahead, st)) { put(cid, uid, ahead); S.onAdopt?.(cid); st = ahead; }
          if (was && sameChars(st, was)) continue;                          // nothing the server has not
          try {
            for (let tries = 0; st && tries < 3; tries++) {
              const ans = await rpc("vad_save", { p_campaign: cid, p_run: st, p_only_new: false }, token, keepalive);
              if (S.owner !== uid) return;
              S.has[cid] = true;
              if (ans?.kept) S.seen[cid] = st;
              if (!ans || ans.kept || !ans.run) break;
              S.seen[cid] = asStore(ans.run);
              // the account is further somewhere else (another device): its characters and these, each the further run;
              // here at once, and to the server again, which takes the merged store (its tops only grew)
              const mine = readAs(cid, uid), both = mergeStores(mine, asStore(ans.run));
              if (!both) break;
              if (!sameChars(both, mine)) { put(cid, uid, both); S.onAdopt?.(cid); }
              st = isStore(ans.run) && sameChars(both, ans.run) ? null : both;
            }
          } catch (e) {
            log("flush", cid, e.message);
            S.dirty.add(cid);
            if (e.code === "P1930") return;       // no account row (the main game makes it): kept here, sent on a later visit
            failed = true;
          }
        }
        if (S.hold.size) S.synced = false;        // read the server again, to copy that old run
        if (failed || S.hold.size) schedule(retry);
      })().finally(() => {
        flushing = null;
        if (again) { again = false; if (S.dirty.size) schedule(0); }
      });
      return flushing;
    },
  };
  return S;
}
