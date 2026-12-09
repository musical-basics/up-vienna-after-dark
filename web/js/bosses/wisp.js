// THE BOSSES OF THE NIGHT MARSH, at the end of every ten levels of Feux follets (levels 10, 20, 30, 40 and 50): great
// will-o'-the-wisps. Each plays the piece as the Music Box does (bosses/music-box.js): whole bars at a time, in any
// order, a hand at a time, turning to the other hand after a few, a passage played to its end giving its mana back;
// and each sends sparks rolling along the ground at you (step off their line), and has a blow for whoever comes near.
// Each is stronger than the last and brings more of its own, as its numbers say (config.boss[kind]):
//   drops   embers fall on marked rings where you stand, as the Cuckoo Clock's cones do: step out of the ring
//   blink   it goes out, and lights again on the other side of you
//   calls   little wisps come to it, each with a note of its own: play it, or be bitten
// Pure, like core.js; boss.js calls in here, game.js asks it for its words and sounds. Its pictures: art/toys-marsh-bosses.js.
import { say, clamp, alive, gainNotes, spawnOne, widthOf } from "../core.js";
import * as box from "./music-box.js";
import { warn, unwarn, strike, grown, rate, bossArena } from "./kit.js";

export const KINDS = ["lantern", "candle", "wheel", "queen", "greatwisp"];
const C_ = (g, e) => g.cfg.boss[e.kind];
const F_ = (g, e) => C_(g, e).phases[e.boss.phase - 1];

export function start(g, e) {
  const F = C_(g, e).phases[0];
  return { ...box.start(g, e), side: 1, warn: [], drops: [], dropIn: F.drops ? F.drops.first : Infinity, blinkIn: F.blink ? F.blink.every : Infinity, gone: -1, callIn: F.calls ? F.calls.first : Infinity, called: 0 };
}
// it drifts in over the water from the far side, stops, and brightens
export function enter(g, e, h) { return box.enter(g, e, h); }

// the second half: it flares, what was on its way is gone, and it is quicker after
export function rage(g, e, h) {
  box.rage(g, e, h);
  const B = e.boss, F = F_(g, e);
  if (B.warn.length) { for (const Z of B.warn) say(g, "wl-gone", { enemy: e.id, kind: e.kind, x: Z.x, z: Z.z }); B.warn = []; }
  B.dropIn = F.drops ? F.drops.first : Infinity;
  B.blinkIn = F.blink ? F.blink.every * 0.6 : Infinity;
  B.callIn = F.calls ? F.calls.first : Infinity;
  B.gone = -1; B.ghost = 0; B.side = 1;
}

export function fight(g, e, h, F) {
  const B = e.boss, hand = g.hand;
  if (B.gone >= 0) { out(g, e, h, F.blink); return; }
  box.fight(g, e, h, F);
  if (g.hand !== hand) for (const o of g.enemies) if (o.adds && alive(o)) { o.phrase = null; o.pool = bells(g); }      // (its little wisps sing the other hand's notes now)
  if (F.drops) drops(g, e, h, F.drops);
  if (F.blink) blinks(g, e, h, F.blink);
  if (F.calls) calls(g, e, h, F.calls);
}

/* ------------------------------------------------------------------------------- embers on marked rings -- */
function drops(g, e, h, K) {
  const B = e.boss, w = g.wizard, ar = rate(g);
  for (const Z of [...B.warn]) {
    if (Z.kind !== "ember") continue;
    Z.t -= h * ar;
    if (Z.t > 0) continue;
    unwarn(B, Z);
    const hit = strike(g, e, Z, K.hit * grown(e), "ember");
    B.drops.push({ x: Z.x, z: Z.z, t: 0 });
    say(g, "wl-ember", { enemy: e.id, kind: e.kind, x: Z.x, z: Z.z, hit });
  }
  for (const d of B.drops) d.t += h;
  B.drops = B.drops.filter((d) => d.t < 1.2);
  // none while it rewinds after a turn of hands, and none while its sparks are being wound up: one thing at a time
  if (B.rest > 0 || B.wind >= 0 || g.phase !== "fight") return;
  if ((B.dropIn -= h * ar) > 0) return;
  B.dropIn = K.every * (0.85 + 0.3 * g.rng());
  const z0 = clamp(w.z, g.edge[0], g.edge[1]);
  for (let i = 0; i < K.n; i++) {
    const side = i % 2 ? 1 : -1, x = w.x + (i ? side * K.apart * Math.ceil(i / 2) : 0), z = i ? clamp(z0 + (g.rng() - 0.5) * 0.3, g.edge[0], g.edge[1]) : z0;
    warn(B, { shape: "spot", kind: "ember", x, z, near: K.near, depth: K.depth, t: K.mark });
  }
  say(g, "wl-mark", { enemy: e.id, kind: e.kind, n: K.n, secs: K.mark });
}
export const embersOf = (e) => (e && e.hp > 0 && e.boss ? e.boss.warn.filter((Z) => Z.kind === "ember") : []);

/* --------------------------------------------------------------- out, and lit again on the other side -- */
function blinks(g, e, h, K) {
  const B = e.boss;
  if (B.rest > 0 || B.wind >= 0 || B.tunes.length || g.phase !== "fight") return;
  if ((B.blinkIn -= h * rate(g)) > 0) return;
  B.gone = K.time; B.ghost = 0;
  say(g, "wl-out", { enemy: e.id, kind: e.kind, x: e.x, z: e.z });
}
function out(g, e, h, K) {
  const B = e.boss, w = g.wizard;
  B.gone -= h * rate(g);
  e.vx = 0;
  if (B.gone > 0) return;
  // lit again: the other side of him if the arena has room there, else ahead in the open arena
  const A = bossArena(g), keep = F_(g, e).keep * K.side;
  const side = e.x >= w.x && w.x - A.lo >= 200 ? -1 : 1;
  e.x = clamp(w.x + side * keep, A.lo, A.hi);
  if (Math.abs(e.x - w.x) < 180) e.x = clamp(w.x + keep, A.lo, A.hi);
  B.side = e.x >= w.x ? 1 : -1;
  e.face = e.x >= w.x ? -1 : 1;
  B.gone = -1; B.blinkIn = K.every * (0.85 + 0.3 * g.rng());
  say(g, "wl-in", { enemy: e.id, kind: e.kind, x: e.x, z: e.z });
}

/* ------------------------------------------------------------------------- little wisps, called to it -- */
// what a little wisp sings: a single note of the hand being played (a bell's, as the game gives them)
const bells = (g) => Object.keys(g.phrases).filter((id) => id.startsWith("bell:"));
function calls(g, e, h, K) {
  const B = e.boss;
  if (B.rest > 0 || g.phase !== "fight") return;
  if ((B.callIn -= h * rate(g)) > 0) return;
  B.callIn = K.every * (0.85 + 0.3 * g.rng());
  const now = g.enemies.filter((o) => o.adds && alive(o)).length, n = Math.min(K.n, K.most - now);
  if (n <= 0 || !gainNotes(g, "bell:", null)) return;
  for (let k = 0; k < n; k++) spawnOne(g, { kind: K.kind || "wisp", at: e.x - g.wizard.x + (k ? 90 : -60) * (k % 2 ? 1 : -1), notes: bells(g), plain: true, adds: true }, k + 1);
  B.called += n;
  say(g, "wl-call", { enemy: e.id, kind: e.kind, n });
}

/* ------------------------------------------------------------------------------ words and sounds -- */
export const WORDS = {
  lantern: {
    enter: "A light is coming over the water",
    tip: "A bar at a time, out of order. <span>Step off the line</span> a spark rolls along",
    rage: ["The lantern flares", "Two sparks at a time"],
    end: "It gutters, and goes out",
  },
  candle: {
    enter: "Something tall is burning on the water",
    tip: "A bar at a time. <span>Step off the line</span>, and <span>out of the ring</span> where its wax will fall",
    rage: ["The candle roars up", "Two sparks, and more wax"],
    end: "It burns down to nothing",
  },
  wheel: {
    enter: "The mill's wheel comes rolling",
    tip: "A bar at a time. It goes out, and <span>lights again on your other side</span>",
    rage: ["The wheel spins faster", "Three sparks at a time"],
    end: "It rolls into the mere, and sinks",
  },
  queen: {
    enter: "The court bows: the Lantern Queen",
    tip: "A bar at a time. <span>Play a little wisp's note</span> before it reaches you",
    rage: ["Her crown flares", "Three sparks, and more of hers"],
    end: "Her lanterns go out one by one",
  },
  greatwisp: {
    enter: "Every light in the marsh is turning toward you",
    tip: "Everything at once: <span>step off the lines, out of the rings</span>, and sing to the little ones",
    rage: ["The Great Wisp blazes", "All of the marsh's light at once"],
    end: "The lights go home",
  },
};
// game.js asks here first: true when the event was a marsh boss's and has been heard
export function heard(ev, { sfx, banner, toast, pan = 0, name, G, letEverythingGo }) {
  const W = WORDS[ev.kind];
  if (!W) return false;
  switch (ev.type) {
    case "boss-enter": for (let i = 0; i < 5; i++) sfx.bell(0.2 * (i - 2), 3.4 - i * 0.18, 0.3 + i * 0.22); letEverythingGo(); banner(W.enter, name, 3.8, "bossin"); return true;
    case "boss-land": sfx.thump(0.9); sfx.twinkle(0); return true;
    case "boss-fight": sfx.twinkle(0); toast(W.tip, "soft", 6); return true;
    case "boss-rage": sfx.rage(); banner(W.rage[0], W.rage[1], 2.4, "bossin"); return true;
    case "windup": sfx.tick(); return true;
    case "kill": sfx.unwind(); banner(W.end, name, 3, "bossin"); G.hold = performance.now() + 3000; G.stage.shake = 1.0; if (ev.by === "fire") G.kills++; return true;
    case "mb-wind": sfx.tick(); sfx.ding(pan); return true;
    case "mb-throw": sfx.pop(pan * 0.6); sfx.bell(pan, 3.6 + Math.random() * 0.6); return true;
    case "mb-hit": sfx.spell(0); return true;
    case "mb-burst": sfx.pop(pan * 0.5); return true;
    case "mb-snap": sfx.thump(0.8); return true;
    case "mb-passage": sfx.sparkle(); if (ev.mana && !G.toldBoxMana) { G.toldBoxMana = true; toast("A whole passage: <span>its mana back</span>", "soft", 2.4); } return true;
    case "wl-mark": for (let i = 0; i < ev.n; i++) sfx.ding(pan); return true;
    case "wl-ember": sfx.thump(0.6); if (ev.hit) sfx.spell(0); return true;
    case "wl-gone": sfx.pop(pan * 0.5); return true;
    case "wl-out": sfx.pop(pan); return true;
    case "wl-in": sfx.twinkle(pan); return true;
    case "wl-call": sfx.twinkle(pan); return true;
    default: return false;
  }
}
