// The Toll Knight (level 110, Aggstein Castle): a tin robber knight on a tin horse that rolls on wheels, his visor
// down, a lance under his arm and a striped toll bar for a gate. Nobody passes his castle without paying. He holds
// up three fingers and three coins roll at you along your line and the lines beside it, each with a note of its own:
// pay the toll (play all three) and he lifts his visor to count it, and while he counts he is open. Pay short and he
// lowers his lance and rides at you along your line. Between times his toll bar swings down across the street and
// comes on, raised in one place only. In his second phase the toll is dearer and he rides there and back.
import { acts, keepNear, bossArena, warn, send, clearOwn, pull, fresh, slideIn, speak, rate, pace, grown, sideOf, room, laneNear, pick, clamp, say, prey, hurtPrey } from "./kit.js";

const DEMAND = ["Three notes, or no passage.", "The toll, traveller.", "Pay, or turn back.", "Nobody passes free."];

// a way through the bar, somewhere on the street, and not where the last one was (as the Countess's hedges)
function gapOf(g, wide, not = null) {
  const lo = g.edge[0] + wide / 2 + 0.06, hi = g.edge[1] - wide / 2 - 0.06;
  for (let i = 0; i < 8; i++) { const c = lo + (hi - lo) * g.rng(); if (not == null || Math.abs(c - not) > 0.32) return c; }
  return not < 0.5 ? hi : lo;
}

const ACTS = {
  // three coins rolled at you; all three paid and he counts them, open; short, and his lance is next
  toll: {
    begin(g, e, F) {
      const T = F.toll, B = e.boss;
      if (!room(g, T.n)) return false;
      pull(B, T.windup); B.coins = null; B.counting = 0;
      speak(g, e, DEMAND[B.said++ % DEMAND.length]);
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "toll", lines: [], secs: T.windup });
    },
    step(g, e, h, F) {
      const T = F.toll, B = e.boss, w = g.wizard, side = sideOf(g, e);
      if (B.counting > 0) { B.counting -= h * rate(g); if (B.counting > 0) return false; B.counting = 0; B.take = 1; return true; }
      if (!B.coins) {
        B.pull -= h * rate(g);
        if (B.pull > 0) return false;
        const z = clamp(w.z, g.edge[0], g.edge[1]);
        B.coins = Array.from({ length: T.n }, (_, i) => send(g, e, { x: e.x - side * (50 + i * T.apart), z: laneNear(g, z, [0, 0.2, -0.2][i % 3]), dir: -side, hit: T.coin.hit * grown(e), K: T.coin, look: "coin" }));
        say(g, "boss-toll", { enemy: e.id, kind: e.kind, n: T.n });
        return false;
      }
      // until every coin is paid or gone by
      if (B.coins.some((s) => g.spells.includes(s) && s.met == null)) return false;
      const paid = B.coins.filter((s) => s.met != null).length;
      B.coins = null;
      say(g, "boss-paid", { enemy: e.id, kind: e.kind, paid, of: T.n });
      if (paid >= T.n) { speak(g, e, "Paid in full. One, two..."); B.counting = T.count; B.take = F.take; return false; }
      speak(g, e, pick(g, ["Short!", "That is not three.", "Thief!"]));
      B.force = "lance"; B.waitNext = 0.1;
      return true;
    },
  },
  // the lance lowered: a line marked along the street, and he rides it; in his second phase back along another
  lance: {
    begin(g, e, F) {
      const C = F.lance, B = e.boss, w = g.wizard, side = sideOf(g, e), z = clamp(w.z, g.edge[0] + 0.04, g.edge[1] - 0.04);
      const lines = [z]; if (C.lines > 1) lines.push(laneNear(g, z, pick(g, [-0.3, 0.3])));
      B.side0 = side;
      const span = (zz, t) => warn(B, { shape: "lane", x0: w.x - side * (C.past + 60), x1: e.x + side * 60, z: zz, depth: C.depth, t, kind: "lance" });
      B.ride = { i: 0, s: "aim", lines, hit: [], marks: lines.map((zz, i) => span(zz, C.windup + i * (C.turn + 0.8))) };
      pull(B, C.windup);
      speak(g, e, pick(g, ["Have at you!", "Lances down!", "For the toll!"]));
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "lance", lines: [...lines], secs: C.windup });
    },
    step(g, e, h, F) {
      const C = F.lance, B = e.boss, w = g.wizard, R = B.ride, ar = rate(g);
      if (!R) return true;
      const z = R.lines[R.i];
      if (R.s === "aim" || R.s === "turn") {
        if (R.s === "aim") { B.pull -= h * ar; R.marks.forEach((m, i) => { m.t = B.pull + i * (C.turn + 0.8); }); }
        else { R.t -= h * ar; R.marks[R.i].t = R.t; }
        e.z += clamp(z - e.z, -1.4 * h, 1.4 * h);
        if ((R.s === "aim" ? B.pull : R.t) > 0) return false;
        const A = bossArena(g);
        e.z = z; R.s = "go"; R.hit = [];
        R.dir = R.i % 2 ? B.side0 : -B.side0;
        R.x1 = clamp(R.i % 2 ? w.x + F.keep : w.x - B.side0 * C.past, A.lo, A.hi);
        say(g, "boss-charge", { enemy: e.id, kind: e.kind });
        return false;
      }
      if (R.s === "go") {
        const A = bossArena(g), x1 = clamp(R.x1, A.lo, A.hi);
        const was = e.x, dir = R.dir;
        e.x += dir * C.speed * pace(g) * h; e.vx = dir * C.speed; e.face = dir;
        for (const p of prey(g)) if (!R.hit.includes(p) && (was - p.x) * (e.x - p.x) <= 0 && Math.abs(p.z - z) <= C.depth) { R.hit.push(p); hurtPrey(g, e, p, C.hit * grown(e)); say(g, "boss-ram", { enemy: e.id }); }
        if ((was - w.x) * (e.x - w.x) <= 0 && !R.hit.includes(w)) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "charge" }); }
        if ((x1 - e.x) * dir > 0) return false;
        e.x = x1; e.vx = 0;
        B.warn = B.warn.filter((m) => m !== R.marks[R.i]);
        if (R.i + 1 < R.lines.length) {                       // wheel round, and the other line, back
          R.i++; R.s = "turn"; R.t = C.turn;
          const m = R.marks[R.i]; m.x0 = w.x + B.side0 * (F.keep + 60); m.x1 = e.x - B.side0 * 60; m.t = C.turn;
          return false;
        }
        if (R.dir === -B.side0) { R.s = "back"; R.zb = w.z < 0.5 ? g.edge[1] - 0.02 : g.edge[0] + 0.02; return false; }
        B.ride = null; return true;
      }
      if (R.s === "back") {                                     // home along the far side of the street, at a trot
        const A = bossArena(g), to = clamp(w.x + F.keep, A.lo, A.hi), dir = Math.sign(to - e.x) || 1;
        e.z += clamp(R.zb - e.z, -2 * h, 2 * h);
        e.x += dir * C.speed * 0.55 * pace(g) * h; e.vx = dir * C.speed * 0.55; e.face = dir;
        if ((to - e.x) * dir > 0) return false;
        e.vx = 0; B.ride = null; return true;
      }
      return true;
    },
  },
  // the toll bar: down across the street behind you, and on it comes; raised in one place only
  bar: {
    begin(g, e, F) {
      const H = F.bar, B = e.boss, w = g.wizard, side = sideOf(g, e);
      pull(B, H.windup);
      speak(g, e, pick(g, ["The bar comes down.", "Toll gate!", "Bar the way!"]));
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "bar", lines: [], secs: H.windup });
      const bar = (x, dir, wait, gap, until) => send(g, e, { x, z: 0.5, dir, hit: H.hit * grown(e), K: { speed: H.speed, depth: 0.5, life: 1e9 }, look: "tollbar", noted: false, more: { fly: "wall", grow: H.windup, of: H.windup, wait, gap: [gap - H.wide / 2, gap + H.wide / 2], thick: H.thick, until, hits: [] } });
      const c0 = gapOf(g, H.wide, clamp(w.z, 0, 1));
      bar(w.x - side * H.from, side, 0, c0, w.x + side * H.past);
      if (H.n > 1) bar(w.x + side * H.from, -side, 1.5, gapOf(g, H.wide, c0), w.x - side * H.past);
    },
    step(g, e, h, F) { const B = e.boss; B.pull -= h * rate(g); return B.pull <= 0; },
  },
};

export const tollknight = {
  start: () => fresh({ said: 0, coins: null, counting: 0, ride: null, force: null }),
  enter(g, e, h) { slideIn(g, e, h, g.cfg.boss, { share: 0.6, line: "Halt! This road is mine." }); },
  rage(g, e, h) {
    const B = e.boss;
    if (B.raged) return;
    B.raged = true; clearOwn(g, e); B.doing = null; B.act = 0; B.wait = 0.9; B.coins = null; B.counting = 0; B.take = 1; B.ride = null; B.force = null;
    if (Math.abs(e.x - g.wizard.x) < 300 || e.x < g.wizard.x) e.x = g.wizard.x + 470;
    speak(g, e, "The toll is doubled!");
  },
  fight(g, e, h, F) {
    const B = e.boss;
    if (B.force && !B.doing) { const name = B.force; B.force = null; B.doing = name; B.dt = 0; if (ACTS[name].begin(g, e, F) === false) { B.doing = null; B.wait = 0.3; } }
    if (B.doing !== "lance") keepNear(g, e, h, F, B.counting > 0 ? 0.2 : 1);
    acts(g, e, h, F, ACTS);
  },
};
