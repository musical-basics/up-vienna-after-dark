// The Fog Ferryman (a boss stop by the river bridge, in fog): a hooded boatman standing in his skiff, a long oar, a
// lamp on a pole at the prow. You see his lamp long before his oar: the lamp drifts out over your line and hangs
// there, and only a good while later does he pole his boat along it, past you, and fade back into the fog. Between
// times, will-o'-the-wisps with notes of their own drift at you. In his second phase two lamps go out, and he comes
// along one line and back along the other.
import { acts, keepNear, bossArena, warn, send, clearOwn, pull, fresh, slideIn, speak, rate, pace, grown, sideOf, room, laneNear, pick, clamp, say, prey, hurtPrey } from "./kit.js";

const MUTTER = ["Mind the fog.", "Fares, please.", "Row, row...", "Over the water.", "Nobody crosses free."];

const ACTS = {
  // the lamp: out over his line, then, much later, the oar
  lamp: {
    begin(g, e, F) {
      const L = F.lamp, B = e.boss, w = g.wizard, side = sideOf(g, e), z = clamp(w.z, g.edge[0] + 0.04, g.edge[1] - 0.04);
      const lines = [z]; if (L.lines > 1) lines.push(laneNear(g, z, pick(g, [-0.32, 0.32])));
      B.side0 = side;
      B.lamps = lines.map((zz, i) => ({ z: zz, x: e.x - side * 60, y: 150, tx: w.x + side * (170 + i * 120), out: 0, mark: warn(B, { shape: "lane", x0: w.x - side * (L.past + 60), x1: e.x + side * 80, z: zz, depth: L.depth, t: L.windup, kind: "lamp" }) }));
      B.sw = { i: 0, s: "wind", hit: [] };
      pull(B, L.windup);
      speak(g, e, pick(g, MUTTER));
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "lamp", lines: [...lines], secs: L.windup });
    },
    step(g, e, h, F) {
      const L = F.lamp, B = e.boss, w = g.wizard, S = B.sw, ar = rate(g), lamp = B.lamps[S.i];
      for (const p of B.lamps) { p.out = Math.min(1, p.out + h * 1.6); p.x += (p.tx - p.x) * Math.min(1, h * 2.2); }
      if (S.s === "wind") {
        B.pull -= h * ar;
        for (const p of B.lamps) p.mark.t = B.pull + B.lamps.indexOf(p) * 0.9;
        if (B.pull < L.windup * 0.35) e.z += clamp(lamp.z - e.z, -1.4 * h, 1.4 * h);
        if (B.pull > 0) return false;
        const A = bossArena(g);
        e.z = lamp.z; S.s = "go"; S.x1 = clamp(S.i === 0 ? w.x - B.side0 * L.past : w.x + F.keep, A.lo, A.hi); S.hit = [];
        say(g, "boss-oar", { enemy: e.id, kind: e.kind });
        return false;
      }
      if (S.s === "go") {
        const A = bossArena(g), x1 = clamp(S.x1, A.lo, A.hi);
        const was = e.x, dir = Math.sign(x1 - e.x) || -1;
        e.x += dir * L.speed * pace(g) * h; e.vx = dir * L.speed; e.face = dir;
        for (const p of prey(g)) if (!S.hit.includes(p) && (was - p.x) * (e.x - p.x) <= 0 && Math.abs(p.z - lamp.z) <= L.depth) { S.hit.push(p); hurtPrey(g, e, p, L.hit * grown(e)); say(g, "boss-ram", { enemy: e.id }); }
        if ((was - w.x) * (e.x - w.x) <= 0 && !S.hit.includes(w)) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by: "charge" }); }
        if ((x1 - e.x) * dir > 0) return false;
        e.x = x1; e.vx = 0;
        B.warn = B.warn.filter((m) => m !== lamp.mark); lamp.gone = true;
        if (S.i + 1 < B.lamps.length) { S.i++; S.s = "turn"; S.t = 0.35; return false; }
        if (S.i === 0) { S.s = "fade"; S.t = 0; return false; }       // gone into the fog, and back where he was
        B.lamps = []; return true;
      }
      if (S.s === "turn") { S.t -= h * ar; e.z += clamp(B.lamps[S.i].z - e.z, -1.6 * h, 1.6 * h); if (S.t <= 0) { B.pull = 0; S.s = "wind"; } return false; }
      if (S.s === "fade") {
        S.t += h * pace(g);
        B.fade = clamp(S.t < L.back / 2 ? S.t / (L.back / 2) : 2 - S.t / (L.back / 2), 0, 1);
        e.safe = B.fade > 0.6;
        if (S.t >= L.back / 2 && !S.over) { const A = bossArena(g); S.over = true; e.x = clamp(w.x + F.keep, A.lo, A.hi); e.z = clamp(w.z + pick(g, [-0.2, 0.2]), 0.25, 0.75); }
        if (S.t < L.back) return false;
        B.fade = 0; e.safe = false; S.over = false; B.lamps = []; return true;
      }
      return true;
    },
  },
  // will-o'-the-wisps, slow, swaying, each with its note
  wisps: {
    begin(g, e, F) { if (!room(g, F.wisps.n)) return false; pull(e.boss, F.wisps.windup); say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "wisps", lines: [], secs: F.wisps.windup }); },
    step(g, e, h, F) {
      const W = F.wisps, B = e.boss, w = g.wizard, side = sideOf(g, e);
      B.pull -= h * rate(g);
      if (B.pull > 0) return false;
      for (let i = 0; i < W.n; i++) send(g, e, { x: e.x - side * (50 + i * 60), z: laneNear(g, clamp(w.z, g.edge[0], g.edge[1]), [0, 0.22, -0.22][i % 3]), dir: -side, hit: W.wisp.hit * grown(e), K: W.wisp, look: "wisp", sway: W.wisp.sway, swing: i * 2.1 });
      return true;
    },
  },
};

export const ferryman = {
  start: () => fresh({ lamps: [], fade: 0, sw: null }),
  enter(g, e, h) { slideIn(g, e, h, g.cfg.boss, { share: 0.7, line: "One way only." }); },
  rage(g, e, h) {
    const B = e.boss;
    if (B.raged) return;
    B.raged = true; clearOwn(g, e); B.doing = null; B.act = 0; B.wait = 0.9; B.lamps = []; B.fade = 0; B.sw = null;
    if (Math.abs(e.x - g.wizard.x) < 300 || e.x < g.wizard.x) { e.x = g.wizard.x + 470; }
    speak(g, e, "Two lamps tonight.");
  },
  fight(g, e, h, F) {
    const B = e.boss;
    if (B.doing !== "lamp") keepNear(g, e, h, F);
    acts(g, e, h, F, ACTS);
  },
};
