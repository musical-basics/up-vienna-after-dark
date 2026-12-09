// The Great Snow Mummy (level 50, the Citadel in the snow): three snowballs, one hat, all of them angry, and
// bandaged like the snow mummies of the street, only very much bigger (the creature is the Snow mummy; this is
// the great one). Stacked, it lobs snowballs onto marked spots round you, each with a note of its own, and rolls
// along your line and bounces back. Halved, it falls into its three balls: the hat hops from one to another, only
// the one in the hat can be hurt, and the two without it roll at you in turn.
import { acts, keepNear, bossArena, warn, send, clearOwn, pull, fresh, slideIn, speak, rate, pace, grown, sideOf, room, laneNear, pick, clamp, say, prey, hurtPrey } from "./kit.js";

// the three balls, largest first; the hat begins on the smallest, the head
export const BALLS = [1, 0.8, 0.62];
const SNARL = ["Cold, isn't it?", "Hats off!", "Brrr!", "Snow day!", "Not that one!", "Over here!"];

// a snowball, lobbed high onto its spot
function lob(g, e, F) {
  const L = F.lob, B = e.boss, w = g.wizard, side = sideOf(g, e), spots = [{ x: w.x, z: clamp(w.z, g.edge[0], g.edge[1]) }];
  const d = pick(g, [-1, 1]);
  spots.push({ x: w.x - side * 110, z: laneNear(g, spots[0].z, d * L.spread) });
  if (L.balls > 2) spots.push({ x: w.x + side * 120, z: laneNear(g, spots[0].z, -d * L.spread) });
  for (const p of spots.slice(0, L.balls)) {
    const Z = warn(B, { shape: "spot", x: p.x, z: p.z, near: L.near, depth: L.depth, t: L.time, kind: "snowball" });
    send(g, e, { x: e.x - side * 40, z: e.z, dir: -side, hit: L.hit * grown(e), K: { speed: 0, depth: L.depth, life: 1e9 }, look: "snowball", more: { fly: "lob", x0: e.x - side * 40, z0: e.z, x1: p.x, z1: p.z, t: 0, time: L.time, high: L.high, y: 0, Z, size: 1 } });
  }
}
// a roll along his line: `o` is whoever rolls (the whole of it, or one ball) and what it is doing
function rolling(g, e, o, h, R, keep) {
  const w = g.wizard;
  if (o.rs === "wind") {
    o.rt -= h * rate(g); o.mark.t = o.rt;
    o.z += clamp(o.mark.z - o.z, -1.6 * h, 1.6 * h);
    if (o.rt <= 0) { o.rs = "go"; o.x0 = o.x; o.struck = []; o.lz = o.mark.z; say(g, "boss-roll", { enemy: e.id, kind: e.kind }); }
    return false;
  }
  if (o.rs === "go") {
    const A = bossArena(g), x1 = clamp(o.x1, A.lo, A.hi);
    const was = o.x, dir = Math.sign(x1 - o.x) || -1;
    o.x += dir * R.speed * pace(g) * h; o.vx = dir * R.speed;
    for (const p of prey(g)) if (!o.struck.includes(p) && (was - p.x) * (o.x - p.x) <= 0 && Math.abs(p.z - o.lz) <= R.depth) { o.struck.push(p); hurtPrey(g, e, p, R.hit * grown(e)); }
    if ((was - w.x) * (o.x - w.x) <= 0 && !o.struck.includes(w)) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "charge" }); }
    if ((x1 - o.x) * dir <= 0) { o.x = x1; o.rs = "back"; o.rt = 0; o.bx0 = o.x; o.bz0 = o.z; o.vx = 0; o.warnGone = true; say(g, "boss-thump", { enemy: e.id, x: o.x, z: o.z }); }
    return false;
  }
  if (o.rs === "back") {                                      // it bounces back over him, to his other side
    o.rt += h * pace(g);
    const k = clamp(o.rt / R.back, 0, 1), to = keep();
    o.x = o.bx0 + (to.x - o.bx0) * k; o.z = o.bz0 + (to.z - o.bz0) * k; o.y = Math.sin(k * Math.PI) * 300; o.vx = (to.x - o.bx0) / R.back;
    if (k >= 1) { o.y = 0; o.rs = null; o.vx = 0; say(g, "boss-thump", { enemy: e.id, x: o.x, z: o.z, big: true }); return true; }
  }
  return false;
}
function startRoll(g, e, o, R) {
  const A = bossArena(g), B = e.boss, w = g.wizard, side = o.x >= w.x ? 1 : -1, z = clamp(w.z, g.edge[0] + 0.04, g.edge[1] - 0.04);
  o.rs = "wind"; o.rt = R.windup; o.side = side; o.x1 = clamp(w.x - side * R.past, A.lo, A.hi);
  o.mark = warn(B, { shape: "lane", x0: o.x, x1: o.x1, z, depth: R.depth, t: R.windup, kind: "roll" });
}

const ACTS = {
  lob: {
    begin(g, e, F) { if (!room(g, F.lob.balls)) return false; pull(e.boss, F.lob.windup); say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "lob", lines: [], secs: F.lob.windup }); },
    step(g, e, h, F) { const B = e.boss; B.pull -= h * rate(g); if (B.pull > 0) return false; lob(g, e, F); if (g.rng() < 0.4) speak(g, e, SNARL[B.said++ % SNARL.length]); return true; },
  },
  // the whole of it, rolling: phase 1 only
  roll: {
    begin(g, e, F) { const B = e.boss; startRoll(g, e, e, F.roll); B.side0 = sideOf(g, e); pull(B, F.roll.windup); speak(g, e, "Mind your toes!"); say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "roll", lines: [e.mark.z], secs: F.roll.windup }); },
    step(g, e, h, F) {
      const B = e.boss, w = g.wizard;
      B.pull = e.rs === "wind" ? e.rt : -1;
      const done = rolling(g, e, e, h, F.roll, () => { const A = bossArena(g); return { x: clamp(w.x + F.keep, A.lo, A.hi), z: clamp(w.z, 0.25, 0.75) }; });
      if (e.rs !== "wind" && e.mark) { B.warn = B.warn.filter((m) => m !== e.mark); e.mark = null; }
      if (done) { e.face = -B.side0; return true; }
      return false;
    },
  },
};

// the halves: where the two without the hat wait, round the one in it
const homeOf = (g, e, i, F) => ({ x: clamp(e.x + (i ? 1 : -1) * 40 + 130, g.cam + 120, g.cam + g.view - 120), z: clamp(e.z + (i ? 0.3 : -0.3), g.edge[0] + 0.06, g.edge[1] - 0.06) });

export const snowmummy = {
  start: () => fresh({ said: 0, size: 0, balls: null }),
  enter(g, e, h) {
    // it rolls in from the right as one great ball, and stands up
    const B = e.boss, k = slideIn(g, e, h, g.cfg.boss, { share: 0.6, line: "Who ordered snow?" });
    B.up = clamp((B.t / g.cfg.boss.enter - 0.45) / 0.35, 0, 1);
    B.spin = (B.spin || 0) + (k < 1 ? h * 6 : 0);
  },
  rage(g, e, h) {
    const B = e.boss;
    if (B.raged) return;
    B.raged = true; clearOwn(g, e); B.doing = null; B.act = 0; B.wait = 1.0; e.y = 0; e.rs = null; e.mark = null;
    // it falls into three: the hat stays on the smallest, which is this one now
    const F = g.cfg.boss.snowmummy.phases[1];
    B.size = 2; B.hopT = F.hop; B.wobble = 0; B.rollIn = F.every * 0.6; B.next = 0;
    B.balls = [0, 1].map((i) => ({ i, size: i, x: e.x, z: e.z, y: 0, vx: 0, rs: null }));
    B.split = 0;
    speak(g, e, "All of us, then!");
    say(g, "boss-split", { enemy: e.id, kind: e.kind, x: e.x, z: e.z });
  },
  fight(g, e, h, F) {
    const B = e.boss, ar = rate(g);
    for (const m of B.warn) if (m.kind === "snowball") m.t -= h * ar;
    if (!B.balls) {
      if (B.doing !== "roll") keepNear(g, e, h, F);
      acts(g, e, h, F, ACTS);
      return;
    }
    // three balls. The one in the hat keeps near, lobs, and now and then the hat hops to another
    B.split = Math.min(1, B.split + h * 1.5);
    keepNear(g, e, h, F, 0.9);
    B.balls.forEach((o, i) => {
      if (o.rs) { if (rolling(g, e, o, h, F.roll, () => homeOf(g, e, i, F))) o.rs = null; if (o.rs !== "wind" && o.mark) { B.warn = B.warn.filter((m) => m !== o.mark); o.mark = null; } return; }
      const H = homeOf(g, e, i, F), mv = pace(g);
      o.vx = clamp((H.x - o.x) * 3, -160, 160) * mv; o.x += o.vx * h; o.z += clamp(H.z - o.z, -0.3 * h, 0.3 * h);
    });
    if ((B.rollIn -= h * ar) <= 0) {
      const free = B.balls.filter((o) => !o.rs);
      if (free.length === 2) { const o = free[B.next++ % 2]; startRoll(g, e, o, F.roll); B.rollIn = F.every; speak(g, e, o.size ? "Middle one, go!" : "Big one, go!"); say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "roll", lines: [o.mark.z], secs: F.roll.windup }); }
      else B.rollIn = 0.5;
    }
    // the hat
    B.hopT -= h * ar;
    B.wobble = clamp(1 - B.hopT / F.wobble, 0, 1);
    if (B.hopT <= 0) {
      const free = B.balls.filter((o) => !o.rs && Math.abs(o.x - g.wizard.x) < 640);
      if (free.length) {
        const o = free[Math.floor(g.rng() * free.length) % free.length], at = { x: e.x, z: e.z, size: B.size };
        say(g, "boss-hat", { enemy: e.id, kind: e.kind, from: { x: e.x, z: e.z }, to: { x: o.x, z: o.z } });
        e.x = o.x; e.z = o.z; B.size = o.size; o.x = at.x; o.z = at.z; o.size = at.size;
        speak(g, e, "Not that one!");
      }
      B.hopT = F.hop; B.wobble = 0;
    }
    if (B.doing || !B.balls.some((o) => o.rs === "go")) acts(g, e, h, F, ACTS);
  },
};
