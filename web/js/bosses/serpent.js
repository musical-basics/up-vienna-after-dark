// The Lake Serpent (level 120, the Lake Castle): a wooden serpent built like a paddle steamer, painted green and
// gold, a paddle wheel turning on either side of it and a funnel behind its head. It dives under the bridge and its
// coils burst up through the planks where the ripples ring (step out of the rings); its wheels churn a wake that rolls
// along your line; it spits painted wooden fish, each with a note of its own, that swim at you in curves. And now and
// then it must stop and blow off steam, its whistle shrieking, and while it does it is open. In its second phase its
// wheels turn faster: two wakes, three coils, more fish, less steam.
import { acts, keepNear, warn, strike, send, clearOwn, pull, fresh, slideIn, speak, rate, grown, sideOf, room, laneNear, pick, clamp, say } from "./kit.js";

const HISS = ["Ssss...", "Down we go.", "Mind the water.", "Full steam!", "Deep, deep..."];

const ACTS = {
  // ripples where you stand and round it; then its coils, up through the planks
  rise: {
    begin(g, e, F) {
      const R = F.rise, B = e.boss, w = g.wizard, z = clamp(w.z, g.edge[0], g.edge[1]), d = pick(g, [-1, 1]);
      const at = [{ x: w.x, z }, { x: w.x + d * R.apart, z: laneNear(g, z, pick(g, [-0.28, 0.28])) }, { x: w.x - d * R.apart, z: laneNear(g, z, pick(g, [-0.28, 0.28])) }].slice(0, R.n);
      B.coils = at.map((p, i) => warn(B, { shape: "spot", x: p.x, z: p.z, near: R.near, depth: R.depth, t: R.windup + i * R.gap, kind: "ripple" }));
      B.diving = 1;
      pull(B, R.windup + (R.n - 1) * R.gap);
      speak(g, e, HISS[B.said++ % HISS.length]);
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "rise", lines: [], secs: R.windup });
    },
    step(g, e, h, F) {
      const R = F.rise, B = e.boss;
      B.pull -= h * rate(g);
      for (const Z of [...B.coils]) {
        Z.t -= h * rate(g);
        if (Z.t > 0) continue;
        strike(g, e, Z, R.hit * grown(e), "leap");
        say(g, "boss-rise", { enemy: e.id, kind: e.kind, x: Z.x, z: Z.z });
        B.coils = B.coils.filter((o) => o !== Z); B.warn = B.warn.filter((o) => o !== Z);
      }
      if (B.coils.length) return false;
      B.diving = 0; return true;
    },
  },
  // the paddle wheels churn: a wake rolls along your line (in the second phase, two)
  wake: {
    begin(g, e, F) {
      const W = F.wake, B = e.boss, w = g.wizard, side = sideOf(g, e), z = clamp(w.z, g.edge[0] + 0.04, g.edge[1] - 0.04);
      const lines = [z]; if (W.lines > 1) lines.push(laneNear(g, z, pick(g, [-0.32, 0.32])));
      B.wakes = lines.map((zz, i) => ({ z: zz, at: W.windup + i * W.gap, mark: warn(B, { shape: "lane", x0: e.x - side * 40, x1: e.x - side * (W.wave.life + 40), z: zz, depth: W.wave.depth, t: W.windup + i * W.gap, kind: "wake" }) }));
      B.churn = 0;
      pull(B, W.windup + (lines.length - 1) * W.gap);
      say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "wake", lines: [...lines], secs: W.windup });
    },
    step(g, e, h, F) {
      const W = F.wake, B = e.boss, side = sideOf(g, e);
      B.churn += h * rate(g); B.pull = Math.max(0, B.pull - h * rate(g));
      for (const k of B.wakes) {
        k.mark.t = k.at - B.churn; k.mark.x0 = e.x - side * 40; k.mark.x1 = e.x - side * (W.wave.life + 40);
        if (k.gone || B.churn < k.at) continue;
        k.gone = true; B.warn = B.warn.filter((m) => m !== k.mark);
        send(g, e, { x: e.x - side * 60, z: k.z, dir: -side, hit: W.wave.hit * grown(e), K: W.wave, look: "wake", noted: false });
        say(g, "boss-wake", { enemy: e.id, kind: e.kind, z: k.z });
      }
      if (!B.wakes.every((k) => k.gone)) return false;
      B.wakes = []; return true;
    },
  },
  // painted wooden fish, each with its note, swimming at you in curves
  fish: {
    begin(g, e, F) { if (!room(g, F.fish.n)) return false; pull(e.boss, F.fish.windup); say(g, "boss-pull", { enemy: e.id, kind: e.kind, what: "fish", lines: [], secs: F.fish.windup }); },
    step(g, e, h, F) {
      const S = F.fish, B = e.boss, w = g.wizard, side = sideOf(g, e);
      B.pull -= h * rate(g);
      if (B.pull > 0) return false;
      for (let i = 0; i < S.n; i++) send(g, e, { x: e.x - side * (40 + i * 70), z: laneNear(g, clamp(w.z, g.edge[0], g.edge[1]), [0, 0.22, -0.22, 0.34][i % 4]), dir: -side, hit: S.one.hit * grown(e), K: S.one, look: "fish", sway: S.one.sway, swing: i * 1.9 });
      return true;
    },
  },
  // it stops and blows off steam: open
  steam: {
    begin(g, e, F) { const B = e.boss; B.steaming = F.steam.time; B.take = F.take; speak(g, e, "Hooo-ooo!"); say(g, "boss-steam", { enemy: e.id, kind: e.kind, secs: F.steam.time }); },
    step(g, e, h, F) { const B = e.boss; B.steaming -= h * rate(g); if (B.steaming > 0) return false; B.steaming = 0; B.take = 1; return true; },
  },
};

export const serpent = {
  start: () => fresh({ said: 0, coils: [], wakes: [], churn: 0, diving: 0, steaming: 0 }),
  enter(g, e, h) { slideIn(g, e, h, g.cfg.boss, { share: 0.65, line: "Who crosses my lake?" }); },
  rage(g, e, h) {
    const B = e.boss;
    if (B.raged) return;
    B.raged = true; clearOwn(g, e); B.doing = null; B.act = 0; B.wait = 0.9; B.coils = []; B.wakes = []; B.diving = 0; B.steaming = 0; B.take = 1;
    speak(g, e, "More steam!");
  },
  fight(g, e, h, F) { keepNear(g, e, h, F, e.boss.steaming > 0 ? 0.2 : 1); acts(g, e, h, F, ACTS); },
};
