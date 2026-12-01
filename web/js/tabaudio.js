// One tab at a time makes a sound.
//
// Web MIDI delivers a key press to EVERY tab of this origin that holds
// access, and every one of them has its own piano — so five Ultimate Pianist
// tabs meant five voices per note stacked into one pair of speakers, at five
// times the level, well past the master limiter's ceiling. Nothing in the
// audio graph could fix that: each tab was correct on its own.
//
// So the tabs elect ONE of them to be audible, and the others take their
// master gain to zero. The rule is "the tab you are looking at": the one with
// focus wins, then any visible one, then whichever was visible most recently
// (so a listening tab left playing in the background keeps playing while you
// work in another app, and stops the moment you open a second game tab).
// Coming back to a muted tab un-mutes it before the next note — a click gives
// it focus, which is the top of the order.
//
// Three things this is built on, each of which breaks it if undone:
//
//   - ONLY TABS WITH AN AUDIO GRAPH VOTE. A tab that has never made a sound
//     has nothing to mute and no business silencing one that is playing.
//     `join()` is called from Audio_.ensure(), never at module load.
//   - THE ELECTION IS MESSAGE-DRIVEN, not timer-driven. A background tab's
//     timers are throttled to a minute or worse by Chrome, so a heartbeat
//     clock alone would have every hidden tab presume every other one dead
//     and un-mute itself — exactly the case this exists for. A peer's state
//     message is answered at once (BroadcastChannel delivery is not
//     throttled); the timer is only a backstop and the death window is long.
//   - GAIN, NEVER suspend(). A suspended context stops ctx.currentTime, which
//     is the clock the run schedules and the mic backdates against. A muted
//     tab must still be a working tab — you may be playing in it a second
//     from now.
//
// `localStorage["up-tab-audio"] = "off"` turns the whole thing off for this
// browser (two windows deliberately sounding at once, the lesson dev wire's
// two tabs, a headless recipe that drives two pages of one context).

const CHANNEL = "up-audio-lease";
const OFF_KEY = "up-tab-audio";
const BEAT_MS = 4000;    // backstop heartbeat
const GONE_MS = 30000;   // a peer unheard this long is presumed gone
const REPLY_MS = 1000;   // don't answer a peer more often than this

const ME = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

let ch = null;
let joined = false;
let rank = 0, mark = 0, lastSay = 0;
let audible = true;
// This tab has been taken out of the running altogether — js/onetab.js parks
// a second game tab, and a parked tab the player clicks back into would
// otherwise win the lease on focus and sound every MIDI note under the card.
// A blocked tab still takes part (it says so, at rank -1) so the others can
// see it is not a candidate.
let blocked = false;
const peers = new Map();     // id -> { rank, mark, at }
const subs = new Set();      // fn(audible)

function disabled() {
  try { return localStorage.getItem(OFF_KEY) === "off"; } catch { return false; }
}

// 2 = this tab has focus · 1 = visible · 0 = hidden
function rankNow() {
  if (blocked) return -1;
  if (typeof document === "undefined") return 1;
  if (document.visibilityState === "hidden") return 0;
  try { return document.hasFocus() ? 2 : 1; } catch { return 1; }
}

// highest rank; ties to the most recently visible; then to the lower id, so
// every tab computes the same winner from the same table.
function winner() {
  let bid = ME, br = rank, bm = mark;
  const now = Date.now();
  for (const [pid, p] of [...peers]) {
    if (now - p.at > GONE_MS) { peers.delete(pid); continue; }
    if (p.rank > br || (p.rank === br && (p.mark > bm || (p.mark === bm && pid < bid)))) {
      bid = pid; br = p.rank; bm = p.mark;
    }
  }
  return bid;
}

function settle() {
  const on = !blocked && winner() === ME;
  if (on === audible) return;
  audible = on;
  for (const fn of subs) { try { fn(on); } catch { /* a listener must not stop the lease */ } }
}

function say() {
  lastSay = Date.now();
  try { ch?.postMessage({ t: "s", id: ME, rank, mark }); } catch { /* channel closed */ }
}

// re-read where this tab stands. `mark` is stamped when the rank CHANGES, in
// either direction, and never while it holds — so among tabs of equal rank
// the most recently promoted wins, stably. (Refreshing the mark of every
// visible tab on every heartbeat instead makes two side-by-side windows
// swap the lease every heartbeat, each one's mark newer than the other's in
// turn.) Stamping it on the way DOWN too is what makes "the tab you were on
// last" beat "the tab you were on an hour ago" once you leave the browser.
function bump(force) {
  const r = rankNow();
  if (r !== rank) { rank = r; mark = Date.now(); settle(); say(); return; }
  settle();
  if (force) say();
}

/**
 * Take part in the election. Idempotent; safe to call from every Audio_
 * instance in the tab (the lab pages build a second one) — they all follow
 * the one lease.
 *
 * @param {(audible: boolean) => void} fn  called on every change, and once now
 * @returns {() => void} unsubscribe
 */
export function joinAudioLease(fn) {
  if (typeof fn === "function") { subs.add(fn); try { fn(audible); } catch { /* ignore */ } }
  start();
  return () => subs.delete(fn);
}

export function audioLeaseHeld() { return audible; }

/**
 * Take this tab out of the election, or put it back (js/onetab.js). Safe
 * before `join()` — a tab with no audio graph simply has nothing to mute,
 * and the flag is waiting when one is built.
 */
export function blockAudioLease(on) {
  on = !!on;
  if (on === blocked) return;
  blocked = on;
  bump(true);
}

// what this tab thinks the room looks like — the headless recipe's window on
// an election that is otherwise invisible
export function audioLeaseDebug() {
  return { me: ME, rank, mark, audible, joined, peers: [...peers].map(([id, p]) => ({ id, ...p })) };
}

function start() {
  if (joined) return;
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return;
  if (disabled()) return;
  joined = true;

  try { ch = new BroadcastChannel(CHANNEL); } catch { joined = false; return; }
  ch.onmessage = (e) => {
    const m = e.data;
    if (!m || m.id === ME) return;
    if (m.t === "bye") { peers.delete(m.id); settle(); return; }
    if (m.t !== "s") return;
    const known = peers.has(m.id);
    peers.set(m.id, { rank: m.rank | 0, mark: +m.mark || 0, at: Date.now() });
    settle();
    // Answer, so the peer learns about us at once instead of waiting out a
    // heartbeat this tab may be too throttled to fire. A tab we have NEVER
    // heard from is always answered — rate-limiting that reply is what left
    // a newly opened tab believing it was alone (and audible) for four
    // seconds, which is most of the window this whole thing exists for.
    if (!known || Date.now() - lastSay > REPLY_MS) say();
  };

  rank = rankNow();
  mark = rank >= 1 ? Date.now() : 0;
  say();
  settle();

  const wake = () => bump(false);
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("focus", wake);
  window.addEventListener("blur", wake);
  window.addEventListener("pageshow", () => bump(true));
  const leave = () => { try { ch.postMessage({ t: "bye", id: ME }); } catch { /* gone */ } };
  window.addEventListener("pagehide", leave);
  setInterval(() => bump(true), BEAT_MS);
}
