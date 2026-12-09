// The Wind-up Governess (level 40, the Doll Hospital, the left hand). She glides on little wheels under her
// skirt, a ruler in one hand and a great key in her back. Her key must be wound: when her spring runs down she has to
// stop and wind it herself, and while she does she is open. She scolds in spells: every lesson is a word of scolding,
// a heavy primer along your line that no note can meet (step off it), and alphabet blocks along the lines beside it,
// each with a note of its own. Come too near and the ruler comes down in front of her. In her second phase wind-up
// soldiers line up for her.
import { acts, keepNear, bossArena, glide, warn, strike, send, clearOwn, call, adds, pull, fresh, slideIn, speak, rate, pace, grown, sideOf, room, laneNear, pick, clamp, say } from "./kit.js";

const SCOLD = ["Posture!", "Wrists up!", "Again, slowly!", "Count aloud!", "Elbows in!", "From the top!", "Mind the rests!", "Neatly, please!", "Curved fingers!", "Not so loud!"];

const ACTS = {
  // a scolding: the primer along his line, the blocks beside it
  lesson: {
    begin(g, e, F) {
      const L = F.lesson, B = e.boss, w = g.wizard, side = sideOf(g, e);
      if (!room(g, L.blocks)) return false;
      const z = clamp(w.z, g.edge[0], g.edge[1]), d = pick(g, [-0.26, 0.26]);
      B.rows = [z, laneNear(g, z, d), laneNear(g, z, -d)].slice(0, L.blocks);
      B.marks = B.rows.map((zz) => warn(B, { shape: "lane", x0: e.x - side * 60, x1: e.x - side * 1200, z: zz, depth: L.block.depth, t: L.windup, kind: "lesson" }));
      pull(B, L.windup);
      speak(g, e, SCOLD[B.said++ % SCOLD.length]);
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "lesson", lines: [...B.rows], secs: L.windup });
    },
    step(g, e, h, F) {
      const L = F.lesson, B = e.boss, side = sideOf(g, e);
      B.pull -= h * rate(g);
      for (const m of B.marks) { m.t = B.pull; m.x0 = e.x - side * 60; m.x1 = e.x - side * 1200; }
      if (B.pull > 0) return false;
      B.rows.forEach((z, k) => send(g, e, { x: e.x - side * (70 - k * L.apart), z, dir: -side, hit: (k ? L.block : L.primer).hit * grown(e), K: k ? L.block : L.primer, look: k ? "block" : "primer", noted: k > 0, more: { tint: (B.said + k) % 4 } }));
      B.warn = B.warn.filter((m) => !B.marks.includes(m)); B.marks = []; B.rows = [];
      return true;
    },
  },
  // too near her: the ruler, on the floor in front of her
  rap: {
    begin(g, e, F) {
      const R = F.rap, B = e.boss, side = sideOf(g, e);
      if (Math.abs(e.x - g.wizard.x) > R.near) return false;
      B.mark1 = warn(B, { shape: "spot", x: e.x - side * R.reach * 0.55, z: e.z, near: R.reach * 0.6, depth: R.depth, t: R.windup, kind: "rap" });
      pull(B, R.windup);
      speak(g, e, "Hands!");
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "rap", lines: [], secs: R.windup });
    },
    step(g, e, h, F) {
      const R = F.rap, B = e.boss;
      B.pull -= h * rate(g); B.mark1.t = B.pull;
      if (B.pull > 0) return false;
      strike(g, e, B.mark1, R.hit * grown(e));
      say(g, "boss-thump", { enemy: e.id, x: B.mark1.x, z: B.mark1.z });
      B.warn = B.warn.filter((m) => m !== B.mark1);
      return true;
    },
  },
  // to the line beside his
  glide: {
    begin(g, e, F) { const B = e.boss; B.goal = laneNear(g, clamp(g.wizard.z, 0.22, 0.78), pick(g, [-0.3, 0.3])); B.gx0 = null; },
    step(g, e, h, F) { const B = e.boss, w = g.wizard, A = bossArena(g); return glide(e, B, h * pace(g), clamp(w.x + F.keep, A.lo, A.hi), B.goal, F.glide.time); },
  },
};

export const governess = {
  start: () => fresh({ spring: 1, winding: 0, said: 0, marks: [], soldiersIn: 6 }),
  enter(g, e, h) { slideIn(g, e, h, g.cfg.boss, { line: "Sit up straight." }); },
  rage(g, e, h) {
    const B = e.boss;
    if (B.raged) return;
    B.raged = true; clearOwn(g, e); B.doing = null; B.winding = 0; B.take = 1; B.spring = 1; B.wait = 0.9; B.act = 0; B.marks = [];
    speak(g, e, "Now we practise properly.");
  },
  fight(g, e, h, F) {
    const B = e.boss, ar = rate(g);
    // winding her key: she stands still and is open
    if (B.winding > 0) {
      B.winding -= h * ar; e.vx = 0;
      B.spring = clamp(1 - B.winding / F.wind, 0, 1);
      if (B.winding <= 0) { B.winding = 0; B.take = 1; B.spring = 1; B.wait = 0.5; say(g, "boss-wound", { enemy: e.id, kind: e.kind }); }
      return;
    }
    B.spring = Math.max(0, B.spring - (h * ar) / F.spring);
    if (B.spring <= 0 && !B.doing) {
      B.winding = F.wind; B.take = F.take; B.warn = []; B.pull = -1;
      speak(g, e, "Excuse me.");
      say(g, "boss-wind", { enemy: e.id, kind: e.kind, secs: F.wind });
      return;
    }
    // her spring running down, she slows
    const slow = B.spring < 0.2 ? 0.45 + B.spring * 2.75 : 1;
    if (B.doing !== "glide") keepNear(g, e, h, F, slow);
    if (F.soldiers && (B.soldiersIn -= h * ar) <= 0 && !adds(g)) { B.soldiersIn = F.soldiers; call(g, e, g.cfg.boss.governess.soldier, 2); speak(g, e, "Line up!"); }
    acts(g, e, h * slow, F, ACTS);
  },
};
