// The Silent Conductor (a boss stop by the opera house): a tailcoat with no face, white gloves and a baton, who leads
// the whole horde and never says a word. He beats time, always. He points his baton at your line and counts it in,
// and on the last beat the whole house plays it at once. He brings the opera's ghosts on, and now and then holds a
// pause, arms up, everybody frozen, and is open. In his second phase the tempo is quicker and he cues two lines.
import { acts, keepNear, warn, send, clearOwn, call, adds, fresh, slideIn, speak, rate, grown, sideOf, laneNear, pick, clamp, say, alive } from "./kit.js";

const ACTS = {
  // counted in on his line; the house plays on the last beat
  cue: {
    begin(g, e, F) {
      const C = F.cue, B = e.boss, w = g.wizard, side = sideOf(g, e), z = clamp(w.z, g.edge[0] + 0.04, g.edge[1] - 0.04), beat = 60 / F.bpm;
      const lines = [z]; if (C.lines > 1) lines.push(laneNear(g, z, pick(g, [-0.34, 0.34])));
      B.cue = { lines, t: C.count * beat, of: C.count * beat, n: 0, marks: lines.map((zz) => warn(B, { shape: "lane", x0: e.x - side * 40, x1: e.x - side * (C.blast.life + 40), z: zz, depth: C.blast.depth, t: C.count * beat, kind: "cue", beats: C.count })) };
      B.pull = B.windup = C.count * beat;
      speak(g, e, "...");
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "cue", lines: [...lines], secs: B.windup });
    },
    step(g, e, h, F) {
      const C = F.cue, B = e.boss, Q = B.cue, side = sideOf(g, e), beat = 60 / F.bpm;
      Q.t -= h * rate(g); B.pull = Math.max(0, Q.t);
      for (const m of Q.marks) { m.t = Q.t; m.x0 = e.x - side * 40; m.x1 = e.x - side * (C.blast.life + 40); }
      const n = Math.min(C.count, C.count - Math.ceil(Q.t / beat - 1e-6));
      if (n > Q.n) { Q.n = n; say(g, "boss-count", { enemy: e.id, kind: e.kind, n, of: C.count }); }
      if (Q.t > 0) return false;
      B.warn = B.warn.filter((m) => !Q.marks.includes(m));
      for (const z of Q.lines) send(g, e, { x: e.x - side * 50, z, dir: -side, hit: C.blast.hit * grown(e), K: C.blast, look: "blast", noted: false });
      say(g, "boss-tutti", { enemy: e.id, kind: e.kind });
      B.cue = null; return true;
    },
  },
  // the house comes on
  horde: {
    begin(g, e, F) { const H = F.horde, B = e.boss; if (adds(g) >= H.most) return false; B.sweep = 1; call(g, e, g.cfg.boss.conductor.horde, Math.min(H.n, H.most - adds(g))); },
    step(g, e, h, F) { const B = e.boss; B.sweep = Math.max(0, B.sweep - h * 1.2); return B.sweep <= 0; },
  },
  // a pause, held: everybody stands still, and he is open
  hold: {
    begin(g, e, F) {
      const B = e.boss, T = F.hold;
      B.holding = T.time; B.take = F.take;
      for (const o of g.enemies) if (alive(o) && o.adds) { o.slow = 0.94; o.slowT = T.time; }
      speak(g, e, "Shh.");
      say(g, "boss-hold", { enemy: e.id, kind: e.kind, secs: T.time });
    },
    step(g, e, h, F) { const B = e.boss; B.holding -= h * rate(g); if (B.holding > 0) return false; B.holding = 0; B.take = 1; return true; },
  },
};

export const conductor = {
  start: () => fresh({ beat: 0, beatT: 0, sweep: 0, holding: 0, cue: null }),
  enter(g, e, h) {
    const B = e.boss, k = slideIn(g, e, h, g.cfg.boss, { share: 0.5 });
    // three taps on the stand before anything begins
    const taps = Math.floor(clamp((B.t / g.cfg.boss.enter - 0.55) / 0.36, 0, 1) * 3 + 1e-6);
    if (k >= 1 && taps > (B.taps || 0)) { B.taps = taps; say(g, "boss-count", { enemy: e.id, kind: e.kind, n: taps, of: 3, tap: true }); if (taps === 1) speak(g, e, "Tap. Tap. Tap."); }
  },
  rage(g, e, h) {
    const B = e.boss;
    if (B.raged) return;
    B.raged = true; clearOwn(g, e); B.doing = null; B.act = 0; B.wait = 0.8; B.cue = null; B.holding = 0; B.take = 1;
    for (const o of g.enemies) if (alive(o) && o.adds) o.slowT = 0;
    speak(g, e, "...!");
  },
  fight(g, e, h, F) {
    const B = e.boss;
    // he never stops beating time, except in a pause
    if (!B.holding) { B.beatT -= h * rate(g); if (B.beatT <= 0) { B.beatT += 60 / F.bpm; B.beat++; } }
    B.beatK = 1 - clamp(B.beatT / (60 / F.bpm), 0, 1);
    if (!B.holding) keepNear(g, e, h, F);
    acts(g, e, h, F, ACTS);
  },
};
