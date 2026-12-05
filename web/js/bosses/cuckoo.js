// THE CUCKOO CLOCK, at the end of Claude's Für Elise, level 20: a carved forest clock as tall as a
// cottage, that walks on wooden feet. It plays as the Music Box does (bosses/music-box.js): four bars
// at a time, in any order, a hand at a time, a whole passage giving its mana back; but its passages
// are longer, the runs among them, and it turns hands more often. Its cuckoo darts out of the little
// door and sends carved birds along the ground (step off their line); come too near and the pendulum
// swings at you. And it has what the box has not: its pine-cone weights. When it strikes, a cone
// drops from the chains on a marked ring where you stand; step out of the ring. Pure, like core.js;
// boss.js calls in here, game.js asks it for its words and sounds. Numbers: config.boss.cuckoo.
import { say, clamp } from "../core.js";
import * as box from "./music-box.js";
import { warn, unwarn, strike, grown, rate } from "./kit.js";

const C_ = (g) => g.cfg.boss.cuckoo;

export function start(g, e) {
  return { ...box.start(g, e), warn: [], coneIn: C_(g).phases[0].cones.first, drops: [] };
}
// it walks in from the far side of the glade on its carved feet, stops, and its little door opens
// (a function, not a copy of box.enter: boss.js may read this before this file has run, in the circle of imports)
export function enter(g, e, h) { return box.enter(g, e, h); }

// the second half: it strikes, the birds in the air and the cones on their way are gone, and it plays faster after
export function rage(g, e, h) {
  box.rage(g, e, h);
  const B = e.boss;
  if (B.warn.length) { for (const Z of B.warn) say(g, "ck-gone", { enemy: e.id, kind: e.kind, x: Z.x, z: Z.z }); B.warn = []; }
  B.coneIn = C_(g).phases[B.phase - 1].cones.first;
}

export function fight(g, e, h, F) {
  box.fight(g, e, h, F);
  cones(g, e, h, F.cones);
}

// a cone on its way down: its ring shrinks to nothing, then it lands; whoever is inside is hit
function cones(g, e, h, K) {
  const B = e.boss, w = g.wizard, ar = rate(g);
  for (const Z of [...B.warn]) {
    Z.t -= h * ar;
    if (Z.t > 0) continue;
    unwarn(B, Z);
    const hit = strike(g, e, Z, K.hit * grown(e), "cone");
    B.drops.push({ x: Z.x, z: Z.z, t: 0 });
    say(g, "ck-cone", { enemy: e.id, kind: e.kind, x: Z.x, z: Z.z, hit });
  }
  for (const d of B.drops) d.t += h;
  B.drops = B.drops.filter((d) => d.t < 1.2);
  // none while it rewinds after a turn of hands, and none while the cuckoo is out: one thing to watch at a time
  if (B.rest > 0 || B.wind >= 0 || g.phase !== "fight") return;
  if ((B.coneIn -= h * ar) > 0) return;
  B.coneIn = K.every * (0.85 + 0.3 * g.rng());
  // the first on where he stands; the others beside it, along the street, where there is room
  const z0 = clamp(w.z, g.edge[0], g.edge[1]);
  for (let i = 0; i < K.n; i++) {
    const side = i % 2 ? 1 : -1, x = w.x + (i ? side * K.apart * Math.ceil(i / 2) : 0), z = i ? clamp(z0 + (g.rng() - 0.5) * 0.3, g.edge[0], g.edge[1]) : z0;
    warn(B, { shape: "spot", kind: "cone", x, z, near: K.near, depth: K.depth, t: K.mark });
  }
  say(g, "ck-strike", { enemy: e.id, kind: e.kind, n: K.n, secs: K.mark });
}
export const conesOf = (e) => (e && e.hp > 0 && e.boss ? e.boss.warn : []);

/* ------------------------------------------------------------- words and sounds -- */
export const WORDS = {
  enter: "Something in the glade is striking the hour",
  tip: "Four bars at a time. <span>Step off the line</span> a bird flies along, and <span>out of the ring</span> where a cone will fall",
  rage: ["It strikes thirteen", "Two birds, two cones"],
  end: "Its pendulum stops",
};
// its call: two notes, a third apart, falling
const call = (sfx, pan, at = 0) => { sfx.bell(pan, 2.9, at); sfx.bell(pan, 2.32, at + 0.24); };
// game.js asks here first: true when the event was the clock's and has been heard
export function heard(ev, { sfx, banner, toast, pan = 0, name = "The Cuckoo Clock", G, letEverythingGo }) {
  if (ev.kind !== "cuckoo") return false;
  switch (ev.type) {
    case "boss-enter": for (let i = 0; i < 4; i++) sfx.knock(i + 1, 4); call(sfx, 0, 1.2); letEverythingGo(); banner(WORDS.enter, name, 3.8, "bossin"); return true;
    case "boss-land": sfx.thump(1.2); sfx.tick(); return true;
    case "boss-fight": call(sfx, 0); toast(WORDS.tip, "soft", 6); return true;
    case "boss-rage": sfx.rage(); call(sfx, -0.3, 0.5); call(sfx, 0.3, 1.1); banner(WORDS.rage[0], WORDS.rage[1], 2.4, "bossin"); return true;
    case "windup": sfx.tick(); return true;
    case "kill": sfx.unwind(); banner(WORDS.end, name, 3, "bossin"); G.hold = performance.now() + 3000; G.stage.shake = 1.2; if (ev.by === "fire") G.kills++; return true;
    case "mb-wind": sfx.tick(); call(sfx, pan); return true;
    case "mb-throw": sfx.whip(pan); return true;
    case "mb-hit": sfx.spell(0); return true;
    case "mb-burst": sfx.pop(pan * 0.5); return true;
    case "mb-snap": sfx.thump(0.9); return true;
    case "mb-passage": sfx.sparkle(); if (ev.mana && !G.toldBoxMana) { G.toldBoxMana = true; toast("A whole passage: <span>its mana back</span>", "soft", 2.4); } return true;
    case "ck-strike": for (let i = 0; i < ev.n; i++) sfx.ding(pan); sfx.tick(); return true;
    case "ck-cone": sfx.thump(0.7); if (ev.hit) sfx.spell(0); return true;
    case "ck-gone": sfx.pop(pan * 0.5); return true;
    default: return false;
  }
}
