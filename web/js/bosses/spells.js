// The things the new bosses send that do not simply fly straight (those core.js moves as it moves every spell): a
// snowball lobbed onto its spot, a tray that goes out and comes back, a wall of hedge that comes on with one way
// through. core.js hands them here, one step at a time.
import { say, clamp, hitSpellTarget } from "../core.js";
import { prey, strike } from "./kit.js";

const gone = (g, s) => { const i = g.spells.indexOf(s); if (i >= 0) g.spells.splice(i, 1); say(g, "spellgone", { spell: s.id, x: s.x, z: s.z, bell: !!s.bell }); };
const bossOf = (g, s) => g.enemies.find((e) => e.id === s.from && e.hp > 0) || null;
const over = (g) => g.phase === "won" || g.phase === "lost";

export const FLY = {
  // high over, and down on its spot; met on the way, it is gone in the air
  lob(g, s, h) {
    s.t += h;
    const k = clamp(s.t / s.time, 0, 1), e = bossOf(g, s);
    s.x = s.x0 + (s.x1 - s.x0) * k; s.z = s.z0 + (s.z1 - s.z0) * k; s.y = Math.sin(k * Math.PI) * s.high + (1 - k) * 160;
    if (k < 1 && !over(g)) return;
    if (e) e.boss.warn = e.boss.warn.filter((m) => m !== s.Z);
    gone(g, s);
    if (s.met != null || !e || g.phase !== "fight") return;
    strike(g, e, s.Z, s.hit, "spell");
    say(g, "boss-splat", { enemy: e.id, x: s.x1, z: s.z1, look: s.look });
  },
  // out along his line, and back along it to whoever threw it
  boomerang(g, s, h) {
    const was = s.x, w = g.wizard;
    s.x += s.dir * s.K.speed * h; s.went += s.K.speed * h;
    if (!s.back && s.went >= s.out) { s.back = true; s.dir = -s.dir; say(g, "boss-back", { spell: s.id, x: s.x, z: s.z }); }
    if (g.phase === "fight") {
      const hit = prey(g).find((o) => (was - o.x) * (s.x - o.x) <= 0 && Math.abs(s.z - o.z) <= s.K.depth + (o.ally ? 0.06 : 0));
      if (hit) { gone(g, s); hitSpellTarget(g, s, hit); return; }
      if ((was - w.x) * (s.x - w.x) <= 0) { g.stats.dodged++; say(g, "dodged", { enemy: s.from, by: "spell" }); }
    }
    if ((s.back && s.went >= s.out * 2) || over(g)) gone(g, s);
  },
  // a wall of hedge: it grows, then comes on; only where it bows is there a way through
  wall(g, s, h) {
    if (s.wait > 0) { s.wait -= h; return; }
    if (s.grow > 0) { s.grow -= h; return; }
    const was = s.x;
    s.x += s.dir * s.K.speed * h; s.went += s.K.speed * h;
    if (g.phase === "fight") for (const o of prey(g)) {
      if (s.hits.includes(o) || !((was - o.x) * (s.x - o.x) <= 0 || Math.abs(s.x - o.x) <= s.thick)) continue;
      if (o.z < s.gap[0] || o.z > s.gap[1]) { s.hits.push(o); hitSpellTarget(g, s, o); }
      else if (o === g.wizard && !s.through) { s.through = true; g.stats.dodged++; say(g, "dodged", { enemy: s.from, by: "spell" }); }
    }
    if ((s.until - s.x) * s.dir <= 0 || over(g)) gone(g, s);
  },
};
