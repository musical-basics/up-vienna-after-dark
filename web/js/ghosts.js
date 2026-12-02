// The two ghosts, won from a boss: once a level, their notes call them. Beethoven knocks
// four times, and every knock hits everybody on the screen; Mozart's run heals the wizard
// and all who walk with him. Pure; core.js calls in here. Numbers: config.ghosts.
import { say, alive, onScreen, harm, firsts } from "./core.js";

export const isGhost = (id) => typeof id === "string" && id.startsWith("ghost:");
export const whoOf = (id) => id.slice(6);
export function makeGhosts(g, won) { const out = {}; for (const who of Object.keys(g.cfg.ghosts)) if (won && won[who] && g.phrases["ghost:" + who]) out[who] = { used: false }; return out; }
// the notes something on the screen begins with, or is met with, just now
function taken(g) {
  const s = new Set();
  for (const e of g.enemies) if (alive(e) && e.phrase && onScreen(g, e)) for (const n of firsts(g.phrases[e.phrase])) s.add(n);
  for (const a of g.allies) if (a.hp > 0 && a.phrase) for (const n of firsts(g.phrases[a.phrase])) s.add(n);
  for (const k of g.spells) if (k.note != null && k.met == null) s.add(k.note);
  return s;
}
// for the portraits: { who, phrase, used, ready }: ready when its first note is nobody else's
export function ghostState(g) {
  const list = Object.entries(g.ghosts);
  if (!list.length) return [];
  const no = taken(g);
  return list.map(([who, o]) => ({ who, phrase: "ghost:" + who, used: o.used, ready: !o.used && g.phase === "fight" && (g.attack?.phrase === "ghost:" + who || !firsts(g.phrases["ghost:" + who]).some((n) => no.has(n))) }));
}
export const ghostsOpen = (g) => (g.phase === "fight" ? ghostState(g).filter((o) => o.ready).map((o) => o.phrase) : []);
// phrases that leave a waiting ghost its first note, if there are any
export function spared(g, ids) {
  if (!ids.length) return ids;
  const wait = new Set(Object.entries(g.ghosts).filter(([, o]) => !o.used).flatMap(([who]) => firsts(g.phrases["ghost:" + who])));
  if (!wait.size) return ids;
  const l = ids.filter((id) => !firsts(g.phrases[id]).some((n) => wait.has(n)));
  return l.length ? l : ids;
}
export function callGhost(g, who) {
  const o = g.ghosts[who];
  if (!o || o.used) return false;
  o.used = true;
  g.stats.ghosts++;
  g.haunts.push({ who, t: 0, n: 0 });
  say(g, "ghost", { who });
  return true;
}
export function haunt(g, h) {
  for (let i = g.haunts.length - 1; i >= 0; i--) {
    const H = g.haunts[i], K = g.cfg.ghosts[H.who];
    H.t += h;
    if (H.who === "beethoven") while (H.n < K.knocks && H.t >= K.first + H.n * K.gap) {
      H.n++;
      say(g, "knock", { n: H.n, of: K.knocks });
      const d = Math.round(K.damage * (1 + K.grow * g.grow) * 10) / 10;
      if (g.phase === "fight") for (const e of [...g.enemies]) if (alive(e) && !e.safe && onScreen(g, e)) harm(g, e, d, "ghost");
    }
    else if (H.who === "mozart" && !H.n && H.t >= K.first) {
      H.n = 1;
      const w = g.wizard, n = Math.min(w.maxHp - w.hp, w.maxHp * K.heal);
      w.hp += n;
      let all = n;
      for (const a of g.allies) if (a.hp > 0) { const m = Math.min(a.maxHp - a.hp, a.maxHp * K.party); a.hp += m; all += m; if (a.hp >= a.maxHp) a.phrase = null; say(g, "heal", { ally: a.id, n: m, hp: a.hp, ghost: true }); }
      g.stats.healed += all;
      say(g, "ghostheal", { n, all });
    }
    if (H.t >= K.stay) g.haunts.splice(i, 1);
  }
}
