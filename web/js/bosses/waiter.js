// The Phantom Waiter (a boss stop by the Kaffeehaus, the left hand): a waiter long since passed on, in his tailcoat
// and apron, a napkin over his arm and a silver tray held high. He serves spells on a tray: he lifts the cloche and
// cups slide out at you, each with a note of its own. And he expects a tip: he holds out his tray, and for a moment
// he is open. Tip him well (hit him hard while the tray is out) and he bows; too little, and the tray comes spinning
// along your line, out and back. In his second phase coffee cups of his own scuttle in.
import { acts, keepNear, warn, send, clearOwn, call, adds, pull, fresh, slideIn, speak, rate, grown, sideOf, room, laneNear, pick, clamp, say } from "./kit.js";

const SERVE = ["Your order.", "Mind, it's hot.", "Compliments of the house.", "Coffee, black.", "A little something."];

const ACTS = {
  // the cloche lifted: cups slide out along his line and those beside it
  serve: {
    begin(g, e, F) {
      const S = F.serve, B = e.boss, w = g.wizard, side = sideOf(g, e), z = clamp(w.z, g.edge[0], g.edge[1]), d = pick(g, [-0.24, 0.24]);
      if (!room(g, S.n)) return false;
      B.rows = [z, laneNear(g, z, d), laneNear(g, z, -d)].slice(0, S.n);
      B.marks = B.rows.map((zz) => warn(B, { shape: "lane", x0: e.x - side * 50, x1: e.x - side * 1150, z: zz, depth: S.cup.depth, t: S.windup, kind: "serve" }));
      pull(B, S.windup);
      speak(g, e, SERVE[B.said++ % SERVE.length]);
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "serve", lines: [...B.rows], secs: S.windup });
    },
    step(g, e, h, F) {
      const S = F.serve, B = e.boss, side = sideOf(g, e);
      B.pull -= h * rate(g);
      for (const m of B.marks) { m.t = B.pull; m.x0 = e.x - side * 50; m.x1 = e.x - side * 1150; }
      if (B.pull > 0) return false;
      B.rows.forEach((z, k) => send(g, e, { x: e.x - side * (60 + k * 50), z, dir: -side, hit: S.cup.hit * grown(e), K: S.cup, look: "cup" }));
      B.warn = B.warn.filter((m) => !B.marks.includes(m)); B.marks = []; B.rows = [];
      return true;
    },
  },
  // the tray held out, for a tip: open. Enough, and he bows; too little, and the tray comes back at you
  tip: {
    begin(g, e, F) { const B = e.boss; B.tipping = F.tip.time; B.take = F.tip.take; B.tipped = 0; B.hp0 = e.hp; B.toss = null; speak(g, e, "A little something for the waiter?"); say(g, "boss-tip", { enemy: e.id, kind: e.kind, secs: F.tip.time }); },
    step(g, e, h, F) {
      const T = F.tip, B = e.boss, w = g.wizard, side = sideOf(g, e);
      if (B.tipping > 0) {
        B.tipping -= h * rate(g); B.tipped = Math.max(0, B.hp0 - e.hp);
        if (B.tipping > 0) return false;
        B.tipping = 0; B.take = 1;
        if (B.tipped >= T.want) { speak(g, e, "Much obliged."); say(g, "boss-bow", { enemy: e.id, kind: e.kind }); B.bow = T.thanks; B.waitNext = T.thanks; return true; }
        speak(g, e, pick(g, ["Hmph!", "Is that all?", "How generous.", "Keep the change, then."]));
        const z = clamp(w.z, g.edge[0], g.edge[1]), lines = [z]; if (T.trays > 1) lines.push(laneNear(g, z, pick(g, [-0.3, 0.3])));
        B.toss = lines.map((zz, i) => ({ z: zz, mark: warn(B, { shape: "lane", x0: e.x - side * 40, x1: e.x - side * (T.tray.out + 40), z: zz, depth: T.tray.depth, t: T.windup + i * 0.5, kind: "tray" }), at: T.windup + i * 0.5, gone: false }));
        pull(B, T.windup + (lines.length - 1) * 0.5); B.tossT = 0;
        say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "tray", lines, secs: T.windup });
        return false;
      }
      B.tossT += h * rate(g); B.pull = Math.max(0, B.pull - h * rate(g));
      for (const t of B.toss) {
        t.mark.t = t.at - B.tossT;
        if (t.gone || B.tossT < t.at) continue;
        t.gone = true; B.warn = B.warn.filter((m) => m !== t.mark);
        send(g, e, { x: e.x - side * 50, z: t.z, dir: -side, hit: T.tray.hit * grown(e), K: { ...T.tray, life: 1e9 }, look: "tray", noted: false, more: { fly: "boomerang", out: T.tray.out, home: e.id } });
      }
      return B.toss.every((t) => t.gone);
    },
  },
};

export const waiter = {
  start: () => fresh({ said: 0, marks: [], lines: [], tipping: 0, tipped: 0, bow: 0, cupsIn: 5 }),
  enter(g, e, h) { slideIn(g, e, h, g.cfg.boss, { share: 0.6, line: "A table for one?" }); },
  rage(g, e, h) {
    const B = e.boss;
    if (B.raged) return;
    B.raged = true; clearOwn(g, e); B.doing = null; B.act = 0; B.wait = 0.9; B.tipping = 0; B.take = 1; B.toss = null; B.marks = [];
    speak(g, e, "The kitchen is closing.");
  },
  fight(g, e, h, F) {
    const B = e.boss;
    B.bow = Math.max(0, B.bow - h);
    keepNear(g, e, h, F, B.tipping > 0 ? 0.3 : 1);
    if (F.cups && (B.cupsIn -= h * rate(g)) <= 0 && !adds(g)) { B.cupsIn = F.cups; call(g, e, g.cfg.boss.waiter.cup, 2); speak(g, e, "More coffee!"); }
    acts(g, e, h, F, ACTS);
  },
};
