// The Countess of the Maze (a boss stop by the palace garden maze): a great lady whose gown is a clipped hedge,
// her wig a tower with a little topiary on top, a fan in her hand. The hedges bow to her and close behind you: at a
// flick of her fan a wall of hedge grows across the street behind you and comes on, and only where it bows to her
// is there a way through. Between walls she throws roses, each with a note of its own. In her second phase a second
// wall comes from in front of her as well.
import { acts, keepNear, send, clearOwn, pull, fresh, slideIn, speak, rate, grown, sideOf, room, laneNear, pick, clamp, say } from "./kit.js";

const LINES = ["Bow.", "This way, I think not.", "My garden, my rules.", "Lost, darling?", "Mind the roses.", "Curtsey, then."];

// a way through, somewhere on the street, and not where the last one was
function gapOf(g, wide, not = null) {
  const lo = g.edge[0] + wide / 2 + 0.06, hi = g.edge[1] - wide / 2 - 0.06;
  for (let i = 0; i < 8; i++) { const c = lo + (hi - lo) * g.rng(); if (not == null || Math.abs(c - not) > 0.32) return c; }
  return not < 0.5 ? hi : lo;
}
const ACTS = {
  hedge: {
    begin(g, e, F) {
      const H = F.hedge, B = e.boss, w = g.wizard, side = sideOf(g, e);
      pull(B, H.windup);
      speak(g, e, LINES[B.said++ % LINES.length]);
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "hedge", lines: [], secs: H.windup });
      const c0 = gapOf(g, H.wide, clamp(w.z, 0, 1));
      send(g, e, { x: w.x - side * H.from, z: 0.5, dir: side, hit: H.hit * grown(e), K: { speed: H.speed, depth: 0.5, life: 1e9 }, look: "hedge", noted: false, more: { fly: "wall", grow: H.windup, of: H.windup, wait: 0, gap: [c0 - H.wide / 2, c0 + H.wide / 2], thick: H.thick, until: w.x + side * H.past, hits: [] } });
      if (H.n > 1) { const c1 = gapOf(g, H.wide, c0); send(g, e, { x: w.x + side * H.from, z: 0.5, dir: -side, hit: H.hit * grown(e), K: { speed: H.speed, depth: 0.5, life: 1e9 }, look: "hedge", noted: false, more: { fly: "wall", grow: H.windup, of: H.windup, wait: 1.5, gap: [c1 - H.wide / 2, c1 + H.wide / 2], thick: H.thick, until: w.x - side * H.past, hits: [] } }); }
    },
    step(g, e, h, F) { const B = e.boss; B.pull -= h * rate(g); return B.pull <= 0; },
  },
  roses: {
    begin(g, e, F) { if (!room(g, F.roses.n)) return false; pull(e.boss, F.roses.windup); say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "roses", lines: [], secs: F.roses.windup }); },
    step(g, e, h, F) {
      const R = F.roses, B = e.boss, w = g.wizard, side = sideOf(g, e);
      B.pull -= h * rate(g);
      if (B.pull > 0) return false;
      for (let i = 0; i < R.n; i++) send(g, e, { x: e.x - side * (40 + i * 70), z: laneNear(g, clamp(w.z, g.edge[0], g.edge[1]), [0, -0.24, 0.24][i % 3]), dir: -side, hit: R.rose.hit * grown(e), K: R.rose, look: "rose", sway: R.rose.sway, swing: i * 1.7 });
      return true;
    },
  },
};

export const countess = {
  start: () => fresh({ said: 0 }),
  enter(g, e, h) { slideIn(g, e, h, g.cfg.boss, { share: 0.6, line: "You may approach." }); },
  rage(g, e, h) { const B = e.boss; if (B.raged) return; B.raged = true; clearOwn(g, e); B.doing = null; B.act = 0; B.wait = 1.0; speak(g, e, "Close the gates!"); },
  fight(g, e, h, F) { keepNear(g, e, h, F); acts(g, e, h, F, ACTS); },
};
