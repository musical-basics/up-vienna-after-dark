// Product telemetry for Vienna After Dark -> Supabase `analytics` schema (2026-12-03).
//
// The light version of piano-attack's web/js/analytics.js, on the SAME wire: the visitor row (visitor_ensure), the
// session row (analytics.sessions), the heartbeat (session_heartbeat) and the events (analytics.events: session_id,
// visitor_id, profile_id, name, props, at). Nothing about accounts or profiles lives here: Vienna has no sign-in of
// its own, so profile_id is always null and no visitor is ever linked to an account from this page.
//
// THE VISITOR. One person is one visitor across the website, the game and every other game on the domain, by the
// UUID in localStorage under "up-vid" (piano-game web/js/analytics.js). It is read, and made only when it is missing.
// NEVER rename this key: nothing errors, every visitor just becomes two.
//
// WHAT IT SAYS. The device row and the session_start event say `app: "vienna-after-dark"` and the host, so a session
// here is told from every other game's. The game's own events (game.js): vad_level_start, vad_level_end, vad_boss_win.
//
// WRITES ONLY. The anon key can insert and call these functions; nothing here reads analytics back.
//
// NEVER IN THE WAY. Every call is fire and forget behind a try/catch: a refused write, no network, or a blocked
// request is dropped and the game goes on. The last flush on hide / unload is `keepalive`.
//
// ONLY THE REAL ADDRESSES SEND. The game's own (ultimatepianist.com, app. and www.) and this project's production
// address; on any other host nothing is sent, and nothing is made: not localhost, not a preview, and not a made-up
// public name a test serves the game under (tests/release_check_test.mjs does, and an "everything but localhost"
// rule wrote a test row to the production database on 2026-12-03). localStorage "vad-analytics" = "on" turns it on
// anywhere (the analytics test, with every request intercepted), "off" turns it off everywhere.
//
// The URL and the key are the game's (piano-game web/config.js). The key is public by design: row level security
// lets anyone insert and only admins read.
const URL_ = "https://pvcnemlbbmuzynslfhcx.supabase.co";
const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2Y25lbWxiYm11enluc2xmaGN4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYxMTkyMDMsImV4cCI6MjEwMTY5NTIwM30.l0oBJkO6PbbATgHYrZFtnH7EdeXZzSiKjWcJiGHpmOA";
const APP = "vienna-after-dark";
// the same project and public key, for the saves (saves.js)
export const SUPABASE = { url: URL_, anon: ANON };

const referrer = () => document.referrer || null;

const uuid = () =>
  crypto.randomUUID?.() ||
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

function writeHeaders() {
  return {
    apikey: ANON,
    Authorization: `Bearer ${ANON}`,
    "Content-Type": "application/json",
    "Content-Profile": "analytics",
    Prefer: "return=minimal",
  };
}

// keepalive lets the final flush survive the page unloading
function post(path, body, keepalive = false) {
  return fetch(`${URL_}/rest/v1/${path}`, {
    method: "POST", headers: writeHeaders(),
    body: JSON.stringify(body), keepalive,
  });
}
// session/visitor updates go through SECURITY DEFINER functions (one row by unguessable uuid)
function rpc(fn, args, keepalive = false) {
  return fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST", headers: writeHeaders(),
    body: JSON.stringify(args), keepalive,
  });
}
async function rpcValue(fn, args) {
  const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST", headers: writeHeaders(), body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${fn} ${res.status}`);
  return res.json();
}

const REAL_HOST = /^((app|www)\.)?ultimatepianist\.com$|^up-vienna-after-dark\.vercel\.app$/;
function wanted() {
  let f = null;
  try { f = localStorage.getItem("vad-analytics"); } catch { /* private mode */ }
  return f === "on" ? true : f === "off" ? false : REAL_HOST.test(location.hostname);
}

// ------------------------------------------------------- device fingerprint
function detectDevice() {
  const ua = navigator.userAgent;
  const isIpad = /iPad/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const platform =
    isIpad ? "ipad"
    : /iPhone|iPod/.test(ua) ? "iphone"
    : /Android/.test(ua) ? "android"
    : /Windows/.test(ua) ? "windows"
    : /Mac/.test(ua) ? "mac"
    : /Linux|CrOS/.test(ua) ? "linux"
    : "other";
  const browser =
    /PianoHeroShell/i.test(ua) ? "native-shell"
    : /Web MIDI Browser/i.test(ua) ? "web-midi-browser"
    : /Edg\//.test(ua) ? "edge"
    : /OPR\//.test(ua) ? "opera"
    : /Chrome\//.test(ua) ? "chrome"
    : /Safari\//.test(ua) && !/Chrome/.test(ua) ? "safari"
    : /Firefox\//.test(ua) ? "firefox"
    : "other";
  return {
    platform, browser, ua: ua.slice(0, 300),
    screen: `${screen.width}x${screen.height}`,
    touch: navigator.maxTouchPoints > 0,
    lang: navigator.language,
    midi_capable: !!navigator.requestMIDIAccess,
    shell: !!window.__NATIVE_SHELL,
    app: APP,
  };
}

export const track = {
  visitorId: null,
  sessionId: null,
  device: null,
  enabled: false,

  _queue: [],
  _flushTimer: 0,
  _startedAt: 0,
  _clicks: 0,

  // async because the visitor row MUST exist before the session row is inserted (analytics.sessions.visitor_id is
  // a foreign key). The caller does not await it, and it never throws.
  async start() {
    try {
      if (this.sessionId || !wanted()) return;
      this.enabled = true;
      this.device = detectDevice();
      let vid = null;
      try { vid = localStorage.getItem("up-vid"); } catch { /* private mode */ }
      if (!vid) {
        vid = uuid();
        try { localStorage.setItem("up-vid", vid); } catch { /* private mode */ }
      }
      this.visitorId = vid;
      this.sessionId = uuid();
      this._startedAt = Date.now();

      // the server decides new-vs-returning; awaited so the session insert below never races the visitor's
      let isNew = false;
      try {
        isNew = await rpcValue("visitor_ensure", {
          p_id: vid, p_device: this.device,
          p_ab_variant: null, p_ab_experiment: null,       // no experiments here: out of every cohort
          p_referrer: referrer(),
          p_landing: location.pathname + location.search,
        }) === true;
      } catch { /* offline: still record the session attempt below */ }

      post("sessions", {
        id: this.sessionId, visitor_id: vid,
        device: this.device,
        referrer: referrer(),
        landing: location.pathname + location.search,
      }).catch(() => {});

      this.event("session_start", {
        new_visitor: isNew, app: APP, host: location.host,
        referrer: referrer(), landing: location.search || null,
      });

      document.addEventListener("click", () => { this._clicks++; }, { capture: true, passive: true });

      // heartbeat while the tab is visible; the final flush on hide/unload
      setTimeout(() => this._heartbeat(), 5000);
      setInterval(() => { if (document.visibilityState === "visible") this._heartbeat(); }, 20000);
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") this._finalFlush(); });
      window.addEventListener("pagehide", () => this._finalFlush());
    } catch (e) {
      this.enabled = false;
    }
  },

  event(name, props = null) {
    try {
      if (!this.enabled || !this.sessionId) return;
      this._queue.push({
        session_id: this.sessionId,
        visitor_id: this.visitorId,
        profile_id: null,
        name, props,
        at: new Date().toISOString(),
      });
      clearTimeout(this._flushTimer);
      if (this._queue.length >= 12) this._flush();
      else this._flushTimer = setTimeout(() => this._flush(), 3000);
    } catch { /* never in the game's way */ }
  },

  _flush(keepalive = false) {
    try {
      if (!this._queue.length) return;
      const batch = this._queue.splice(0);
      post("events", batch, keepalive).catch(() => {});
    } catch { /* never in the game's way */ }
  },

  _heartbeat(keepalive = false) {
    try {
      if (!this.enabled || !this.sessionId) return;
      rpc("session_heartbeat", {
        p_id: this.sessionId,
        p_duration: Math.round((Date.now() - this._startedAt) / 1000),
        p_screens: 0,
        p_clicks: this._clicks,
        p_runs_started: 0,
        p_runs_completed: 0,
        p_profile_id: null,
        p_midi: null,
      }, keepalive).catch(() => {});
    } catch { /* never in the game's way */ }
  },

  _finalFlush() {
    this._flush(true);
    this._heartbeat(true);
  },
};
