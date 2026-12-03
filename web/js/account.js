// Who is playing: the Ultimate Pianist account signed in on this browser, or a guest (2026-12-03).
//
// Vienna After Dark has no sign-in of its own. On the game's domain it is served under
// app.ultimatepianist.com/vienna-after-dark/ (piano-game's vercel.json rewrite): the same origin as the main game, so the
// main game's Clerk session is here too. This file loads Clerk the way Piano Attack does (piano-attack web/js/auth.js),
// reads who is signed in, and hands saves.js that account's Supabase token (Clerk's "supabase" template). It signs nobody
// in or out: the main game's account panel does that, and a change made there (or in another tab) reaches this page
// through Clerk's listener.
//
// ONLY ON THE GAME'S DOMAIN, under /vienna-after-dark/, where the live Clerk instance and its cookies are. Anywhere else
// (this project's own Vercel address, localhost, a preview) nobody is signed in and the game plays as a guest, as it
// always did. localStorage "vad-account" = "on" loads it anywhere (the tests, with Clerk and the server intercepted),
// "off" nowhere.
//
// NEVER IN THE WAY. A Clerk that does not load, or does not answer, is a guest. Nothing here throws.
import { diag } from "./diag.js";

const LIVE_HOSTS = ["app.ultimatepianist.com", "ultimatepianist.com", "www.ultimatepianist.com"];
// Clerk publishable keys (public by design; the same as piano-game and piano-attack web/config.js)
const PK_LIVE = "pk_live_Y2xlcmsudWx0aW1hdGVwaWFuaXN0LmNvbSQ";
const PK_DEV = "pk_test_Y29oZXJlbnQtc29sZS01Mi5jbGVyay5hY2NvdW50cy5kZXYk";
const CLERK_JS = "https://cdn.jsdelivr.net/npm/@clerk/clerk-js@5/dist/clerk.browser.js";

// is Clerk to be asked at all, here?
export function accountWanted({ host = "", path = "", flag = null } = {}) {
  if (flag === "off") return false;
  if (flag === "on") return true;
  return LIVE_HOSTS.includes(host) && /^\/vienna-after-dark\//.test(path);
}

let clerk = null, started = null;
const listeners = new Set();
function set(uid) {
  uid = uid || null;
  if (uid === account.uid) return;
  diag("info", "account", uid ? "signed in" : "signed out");
  account.uid = uid;
  for (const f of listeners) { try { f(uid); } catch (e) { diag("error", "account listener", e); } }
}

export const account = {
  uid: null,            // the signed-in Clerk user id; null is a guest
  answered: false,      // Clerk has said who is here (or failed, or is not asked here)

  // starts once; resolves with the user id (or null), never rejects
  start() {
    if (started) return started;
    let flag = null;
    try { flag = localStorage.getItem("vad-account"); } catch { /* private mode */ }
    if (!accountWanted({ host: location.hostname, path: location.pathname, flag })) {
      this.answered = true;
      return (started = Promise.resolve(null));
    }
    started = (async () => {
      try {
        if (!window.Clerk) {
          await new Promise((resolve, reject) => {
            const s = document.createElement("script");
            s.src = CLERK_JS;
            s.crossOrigin = "anonymous";
            s.async = true;
            s.dataset.clerkPublishableKey = LIVE_HOSTS.includes(location.hostname) ? PK_LIVE : PK_DEV;
            s.onload = resolve;
            s.onerror = () => reject(new Error("Clerk did not load"));
            document.head.appendChild(s);
          });
        }
        clerk = window.Clerk;
        await clerk.load();
        set(clerk.user?.id);
        clerk.addListener((r) => { if (r && r.user !== undefined) set(r.user?.id); });      // undefined: Clerk between two answers
      } catch (e) {
        clerk = null;
        diag("info", "account: playing as a guest", e?.message || e);
      }
      this.answered = true;
      return this.uid;
    })();
    return started;
  },

  // who is here, waiting for Clerk at most `ms`; a Clerk that answers later is a change (onChange)
  known(ms) {
    return Promise.race([this.start(), new Promise((r) => setTimeout(() => r(this.uid), ms))]);
  },

  // fn(uid) on every change of account after the first answer
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  // the signed-in account's token for Supabase (RLS "own rows"), or null
  async token() {
    try {
      if (!clerk?.session || !this.uid) return null;
      return (await clerk.session.getToken({ template: "supabase" })) || null;
    } catch (e) {
      diag("info", "account: no token", e?.message || e);
      return null;
    }
  },
};
