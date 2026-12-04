// The two ghosts, won from a boss: their notes call them, and then each rests a while
// (config.ghosts `again`, shorter with his steps in the shop) before he can be called again;
// his portrait counts it down. Beethoven knocks eight times, and every knock hits everybody
// on the screen; Mozart heals you and your allies, restores mana, and sends bursts of golden
// bolts into enemies.
import { say, alive, onScreen, harm, firsts } from "./core.js";

export const isGhost = (id) => typeof id === "string" && id.startsWith("ghost:");
export const whoOf = (id) => id.slice(6);
// used: he was called and rests; wait: the seconds before he can be called again, of: out of how many
export function makeGhosts(g, won) { const out = {}; for (const who of Object.keys(g.cfg.ghosts)) if (won && won[who] && g.phrases["ghost:" + who]) out[who] = { used: false, wait: 0, of: 0 }; return out; }
// his numbers in this level: config.ghosts, and what his steps in the shop make of them
export const ghostK = (g, who) => ({ ...g.cfg.ghosts[who], ...(g.P.ghosts && g.P.ghosts[who]) });
// the notes something on the screen begins with, or is met with, just now
function taken(g) {
  const s = new Set();
  for (const e of g.enemies) if (alive(e) && e.phrase && onScreen(g, e)) for (const n of firsts(g.phrases[e.phrase])) s.add(n);
  for (const a of g.allies) if (a.hp > 0 && a.phrase) for (const n of firsts(g.phrases[a.phrase])) s.add(n);
  for (const k of g.spells) if (k.note != null && k.met == null) s.add(k.note);
  return s;
}
// for the portraits: { who, phrase, used, ready, wait, of }: ready when he has rested and his first note is nobody
// else's (or any time in mouse mode); wait: the seconds still to rest
export function ghostState(g) {
  const list = Object.entries(g.ghosts);
  if (!list.length) return [];
  const no = g.control === "mouse" ? null : taken(g);
  return list.map(([who, o]) => ({ who, phrase: "ghost:" + who, used: o.used, wait: o.used ? o.wait || 0 : 0, of: o.of || 0, ready: !o.used && g.phase === "fight" && (g.control === "mouse" || g.attack?.phrase === "ghost:" + who || !firsts(g.phrases["ghost:" + who]).some((n) => no.has(n))) }));
}
export const ghostsOpen = (g) => (g.phase === "fight" ? ghostState(g).filter((o) => o.ready).map((o) => o.phrase) : []);
export function useGhost(g, who = null) {
  if (g.phase !== "fight") return false;
  const open = ghostState(g).filter((o) => o.ready).map((o) => o.who);
  if (!open.length) return false;
  const pick = who && open.includes(who) ? who : (open.includes("mozart") && g.wizard.hp < g.wizard.maxHp * 0.65 ? "mozart" : open[0]);
  return callGhost(g, pick);
}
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
  o.wait = o.of = ghostK(g, who).again || 0;
  g.stats.ghosts++;
  g.haunts.push({ who, t: 0, n: 0 });
  say(g, "ghost", { who, stay: g.cfg.ghosts[who]?.stay, again: o.wait });
  return true;
}
export function haunt(g, h) {
  for (const [who, o] of Object.entries(g.ghosts)) if (o.used && (o.wait = Math.max(0, (o.wait || 0) - h)) <= 0) { o.used = false; say(g, "ghostback", { who }); }      // rested: he can be called again
  for (let i = g.haunts.length - 1; i >= 0; i--) {
    const H = g.haunts[i], K = ghostK(g, H.who);
    H.t += h;
    if (H.who === "beethoven") while (H.n < K.knocks && H.t >= K.first + H.n * K.gap) {
      H.n++;
      say(g, "knock", { n: H.n, of: K.knocks });
      const d = Math.round(K.damage * (1 + K.grow * g.grow) * 10) / 10;
      if (g.phase === "fight") for (const e of [...g.enemies]) if (alive(e) && !e.safe && onScreen(g, e)) harm(g, e, d, "ghost");
    }
    else if (H.who === "mozart") while (H.n < (K.bursts || 1) && H.t >= K.first + H.n * (K.gap || 0.5)) {
      H.n++;
      if (H.n === 1) {
        const w = g.wizard, n = Math.min(w.maxHp - w.hp, w.maxHp * K.heal);
        const mana = Math.min(w.maxMana - w.mana, K.mana || 0);
        w.hp += n;
        w.mana += mana;
        let all = n;
        for (const a of g.allies) if (a.hp > 0 && !a.convert) { const m = Math.min(a.maxHp - a.hp, a.maxHp * K.party); a.hp += m; all += m; if (a.hp >= a.maxHp) a.phrase = null; say(g, "heal", { ally: a.id, n: m, hp: a.hp, ghost: true }); }      // (his soldiers; nothing heals a convert)
        g.stats.healed += all;
        say(g, "ghostheal", { n, mana, all });
      }
      say(g, "mozart", { burst: H.n, of: K.bursts || 1 });
      if (g.phase === "fight" && K.damage > 0) {
        const foes = g.enemies.filter((e) => alive(e) && !e.safe && onScreen(g, e));
        if (foes.length) {
          const d = Math.round(K.damage * (1 + (K.grow || 0) * g.grow) * 10) / 10;
          for (let k = 0; k < Math.min(K.bolts || 3, foes.length); k++) {
            const e = foes[(H.n - 1 + k) % foes.length];
            const b = { id: g.nextId++, target: e.id, phrase: null, by: "mozart", burst: H.n, dmg: d, x0: g.cam + 260 + H.n * 190, z0: 0.25, t: 0, dur: 0.24 + k * 0.06, left: 0, fire: null };
            g.bolts.push(b);
          }
        }
      }
    }
    if (H.t >= K.stay) g.haunts.splice(i, 1);
  }
}
