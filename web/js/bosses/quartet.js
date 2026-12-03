// The Skeleton Quartet (a boss stop by the cemetery): four players, one health bar, always arguing. The first violin
// sends bow strokes at you, the viola notes that sway, the cello a long low note along your line, the double bass
// thumps on marked spots. Each of them carries notes of its own where it flies. Between pieces they argue, and while
// they argue they are open. In their second phase two of them play at once.
import { acts, keepNear, warn, strike, send, clearOwn, pull, fresh, slideIn, speak, rate, grown, sideOf, room, laneNear, pick, clamp, say } from "./kit.js";

// where each of them sits, from the middle of the four: along the street, and across it
export const SEATS = { violin: [-70, -0.17], viola: [-55, 0.17], cello: [60, -0.2], bass: [80, 0.2] };
const QUARREL = [["violin", "You rushed!"], ["cello", "I did not!"], ["viola", "Nobody counts but me."], ["bass", "Who tuned this?"], ["violin", "From bar nine!"], ["bass", "There is no bar nine."], ["viola", "Again, together."], ["cello", "Together? Him?"]];
const seat = (g, e, who) => ({ x: e.x + sideOf(g, e) * SEATS[who][0], z: clamp(e.z + SEATS[who][1], g.edge[0], g.edge[1]) });

const PART = {
  violin: {
    begin(g, e, F) { return room(g, F.violin.n) ? F.violin.windup : false; },
    end(g, e, F) {
      const V = F.violin, w = g.wizard, from = seat(g, e, "violin"), side = sideOf(g, e);
      for (let i = 0; i < V.n; i++) {
        const z = laneNear(g, clamp(w.z, g.edge[0], g.edge[1]), [0, 0.2, -0.2][i % 3]), x = from.x - side * (30 + i * 90), far = Math.max(200, Math.abs(x - w.x)), t = far / V.stroke.speed;
        send(g, e, { x, z: from.z, dir: -side, hit: V.stroke.hit * grown(e), K: V.stroke, look: "stroke", more: { vz: (z - from.z) / t } });
      }
    },
  },
  viola: {
    begin(g, e, F) { return room(g, F.viola.n) ? F.viola.windup : false; },
    end(g, e, F) { const V = F.viola, w = g.wizard, from = seat(g, e, "viola"), side = sideOf(g, e); for (let i = 0; i < V.n; i++) send(g, e, { x: from.x - side * (30 + i * 80), z: laneNear(g, clamp(w.z, g.edge[0], g.edge[1]), [0.12, -0.12, 0.3][i % 3]), dir: -side, hit: V.note.hit * grown(e), K: V.note, look: "quaver", sway: V.note.sway, swing: i * 2.4 }); },
  },
  cello: {
    begin(g, e, F, B) { const C = F.cello, w = g.wizard, from = seat(g, e, "cello"), side = sideOf(g, e), z = clamp(w.z, g.edge[0] + 0.04, g.edge[1] - 0.04); B.celloAt = z; B.celloMark = warn(B, { shape: "lane", x0: from.x, x1: from.x - side * C.wave.life, z, depth: C.wave.depth, t: C.windup, kind: "cello" }); return C.windup; },
    end(g, e, F, B) { const C = F.cello, from = seat(g, e, "cello"), side = sideOf(g, e); B.warn = B.warn.filter((m) => m !== B.celloMark); send(g, e, { x: from.x - side * 40, z: B.celloAt, dir: -side, hit: C.wave.hit * grown(e), K: C.wave, look: "drone", noted: false }); },
    tick(B, left) { if (B.celloMark) B.celloMark.t = left; },
  },
  bass: {
    begin(g, e, F, B) {
      const S = F.bass, w = g.wizard, z = clamp(w.z, g.edge[0], g.edge[1]);
      B.thumps = [{ x: w.x, z }, { x: w.x + pick(g, [-1, 1]) * 120, z: laneNear(g, z, pick(g, [-0.3, 0.3])) }].slice(0, S.n).map((p) => warn(B, { shape: "spot", x: p.x, z: p.z, near: S.near, depth: S.depth, t: S.windup, kind: "bass" }));
      return S.windup;
    },
    end(g, e, F, B) { for (const Z of B.thumps) { strike(g, e, Z, F.bass.hit * grown(e)); say(g, "boss-thump", { enemy: e.id, x: Z.x, z: Z.z }); } B.warn = B.warn.filter((m) => !B.thumps.includes(m)); B.thumps = []; },
    tick(B, left) { for (const m of B.thumps || []) m.t = left; },
  },
};
// one piece: one part, or two at once ("violin+cello")
const piece = {
  begin(g, e, F) {
    const B = e.boss, who = B.doing.split("+");
    B.parts = [];
    for (const k of who) { const t = PART[k].begin(g, e, F, B); if (t !== false) B.parts.push({ k, t }); }
    if (!B.parts.length) return false;
    B.playing = B.parts.map((p) => p.k);
    pull(B, Math.max(...B.parts.map((p) => p.t)));
    say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: B.playing.join("+"), lines: [], secs: B.windup });
  },
  step(g, e, h, F) {
    const B = e.boss;
    B.pull -= h * rate(g);
    for (const p of B.parts) { if (p.done) continue; p.t -= h * rate(g); PART[p.k].tick?.(B, p.t); if (p.t <= 0) { p.done = true; PART[p.k].end(g, e, F, B); say(g, "boss-play", { enemy: e.id, kind: e.kind, who: p.k }); } }
    if (B.parts.some((p) => !p.done)) return false;
    B.playing = []; return true;
  },
};
const ACTS = {
  argue: {
    begin(g, e, F) { const B = e.boss; B.arguing = F.argue; B.take = F.take; B.line = 0; B.lineT = 0; say(g, "boss-argue", { enemy: e.id, kind: e.kind, secs: F.argue }); },
    step(g, e, h, F) {
      const B = e.boss;
      B.arguing -= h * rate(g); B.lineT -= h;
      if (B.lineT <= 0) { const [who, text] = QUARREL[B.said++ % QUARREL.length]; B.who = who; B.lineT = 1.1; speak(g, e, text); }
      if (B.arguing > 0) return false;
      B.arguing = 0; B.take = 1; B.who = null; return true;
    },
  },
};
for (const name of ["violin", "viola", "cello", "bass", "violin+cello", "viola+bass", "cello+bass", "violin+viola"]) ACTS[name] = piece;

export const quartet = {
  start: () => fresh({ said: 0, playing: [], parts: [], arguing: 0, thumps: [] }),
  enter(g, e, h) { const B = e.boss; slideIn(g, e, h, g.cfg.boss, { share: 0.5, line: "A one, a two..." }); B.tuning = clamp(B.t / g.cfg.boss.enter, 0, 1); },
  rage(g, e, h) { const B = e.boss; if (B.raged) return; B.raged = true; clearOwn(g, e); B.doing = null; B.act = 0; B.wait = 0.9; B.playing = []; B.arguing = 0; B.take = 1; B.thumps = []; speak(g, e, "Double time!"); },
  fight(g, e, h, F) { keepNear(g, e, h, F); acts(g, e, h, F, ACTS); },
};
