// The ghosts, won from a boss: their notes call them, and then each rests a while (config.ghosts `again`, shorter with
// his steps in the shop) before he can be called again; his portrait counts it down. Only the two he took along in the
// shop come into a level (campaign.js along): a level knows no others. Beethoven knocks eight times, and every knock hits
// everybody on the screen; Mozart heals you and your allies, restores mana, and sends bursts of golden bolts into
// enemies; Chopin's nocturne slows the street and heals a little every second; Liszt's little bells leap from enemy to
// enemy; Bach's organ pipes rise as a wall in front of the wizard, stop shots, hold creatures back, and each voice of
// his fugue hits them as it enters; Rachmaninoff's three great bells fall on the strongest enemy.
import { say, alive, onScreen, harm, firsts, inStreet } from "./core.js";
import { pop } from "./boss.js";

export const isGhost = (id) => typeof id === "string" && id.startsWith("ghost:");
export const whoOf = (id) => id.slice(6);
// used: he was called and rests; wait: the seconds before he can be called again, of: out of how many. In the order he
// was given them (campaign.js alongOf: the first along on the left of the screen, the second on the right)
export function makeGhosts(g, won) { const out = {}; for (const who of Object.keys(won || {})) if (won[who] && g.cfg.ghosts[who] && g.phrases["ghost:" + who]) out[who] = { used: false, wait: 0, of: 0 }; return out; }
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
// mouse mode's key (E): the one asked for, or the healer when he is hurt, or the first who is ready
export function useGhost(g, who = null) {
  if (g.phase !== "fight") return false;
  const open = ghostState(g).filter((o) => o.ready).map((o) => o.who);
  if (!open.length) return false;
  const hurt = g.wizard.hp < g.wizard.maxHp * 0.65, healer = ["mozart", "chopin"].find((k) => open.includes(k));
  const pick = who && open.includes(who) ? who : hurt && healer ? healer : open[0];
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
const grown = (g, K) => Math.round(K.damage * (1 + (K.grow || 0) * g.grow) * 10) / 10;
const foesOnScreen = (g) => g.enemies.filter((e) => alive(e) && !e.safe && onScreen(g, e));

/* ------------------------------------------------------------- what each one does -- */
const POWERS = {
  // eight knocks, each into everybody on the screen
  beethoven(g, H, K) {
    while (H.n < K.knocks && H.t >= K.first + H.n * K.gap) {
      H.n++;
      say(g, "knock", { n: H.n, of: K.knocks });
      const d = grown(g, K);
      if (g.phase === "fight") for (const e of [...g.enemies]) if (alive(e) && !e.safe && onScreen(g, e)) harm(g, e, d, "ghost");
    }
  },
  // a run across the street: the first burst heals, every burst sends golden bolts
  mozart(g, H, K) {
    while (H.n < (K.bursts || 1) && H.t >= K.first + H.n * (K.gap || 0.5)) {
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
        const foes = foesOnScreen(g);
        if (foes.length) {
          const d = grown(g, K);
          for (let k = 0; k < Math.min(K.bolts || 3, foes.length); k++) {
            const e = foes[(H.n - 1 + k) % foes.length];
            const b = { id: g.nextId++, target: e.id, phrase: null, by: "mozart", burst: H.n, dmg: d, x0: g.cam + 260 + H.n * 190, z0: 0.25, t: 0, dur: 0.24 + k * 0.06, left: 0, fire: null };
            g.bolts.push(b);
          }
        }
      }
    }
  },
  // a nocturne: everything on the screen at half speed while he plays (a boss less), the shots in the air too (core.js
  // flies them at g.rubato), and every second a little of his health back, and of his soldiers', and a sting for every
  // enemy on the screen
  chopin(g, H, K) {
    if (g.phase !== "fight") return true;      // (the street is won or lost: he stops)
    if (H.t < K.first) return;
    if (!H.n) { H.n = 1; H.heals = 0; say(g, "rubato", { stay: K.stay - K.first }); }
    if (g.phase === "fight") {
      g.rubato = Math.min(g.rubato, 1 - K.slow);
      for (const e of g.enemies) if (alive(e) && onScreen(g, e)) { const s = K.slow * (e.K.boss ? K.boss : 1); e.slow = Math.max(e.slowT > 0 ? e.slow : 0, s); e.slowT = Math.max(e.slowT, 0.1); }
    }
    while (H.heals < Math.floor((H.t - K.first) / K.every + 1e-9) && K.first + (H.heals + 1) * K.every <= K.stay + 1e-9) {
      H.heals++;
      const w = g.wizard, n = Math.min(w.maxHp - w.hp, w.maxHp * K.heal);
      w.hp += n;
      let all = n;
      for (const a of g.allies) if (a.hp > 0 && !a.convert) { const m = Math.min(a.maxHp - a.hp, a.maxHp * K.party); if (m <= 0) continue; a.hp += m; all += m; if (a.hp >= a.maxHp) a.phrase = null; say(g, "heal", { ally: a.id, n: m, hp: a.hp, ghost: true, soft: true }); }
      g.stats.healed += all;
      say(g, "nocturne", { n, all, k: H.heals });
      const d = grown(g, K);
      if (d > 0) for (const e of foesOnScreen(g)) harm(g, e, d, "ghost");      // and a sting for every enemy on the screen
    }
  },
  // La Campanella: little bells, one after another, each at somebody on the screen and leaping on from him (bellOn)
  liszt(g, H, K) {
    while (H.n < K.bells && H.t >= K.first + H.n * K.gap) {
      H.n++;
      say(g, "campanella", { n: H.n, of: K.bells });
      if (g.phase !== "fight") continue;
      const foes = foesOnScreen(g);
      if (!foes.length) continue;
      const e = foes[(H.n - 1) % foes.length];
      g.bolts.push({ id: g.nextId++, target: e.id, phrase: null, by: "liszt", dmg: grown(g, K), chain: K.chain, hit: [], x0: g.cam + 300 + (H.n % 4) * 60, z0: 0.2, h0: 230, t: 0, dur: K.flight, left: 0, fire: null });
    }
  },
  // the Toccata: the pipes rise between him and the nearest enemy and stand there; each voice of the fugue as it
  // enters hits everybody close beyond them and shoves them back
  bach(g, H, K) {
    if (g.phase !== "fight") return true;
    if (H.t < K.first) return;
    const w = g.wizard;
    if (!H.wall) {
      const near = foesOnScreen(g).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0], side = near ? (near.x >= w.x ? 1 : -1) : w.face || 1;
      H.wall = { x: w.x + side * K.ahead, side };
      say(g, "organ", { x: H.wall.x, z: w.z, side, stay: K.stay - K.first });
    }
    const { x: X, side } = H.wall;
    while (H.n < K.voices && H.t >= K.first + H.n * K.gap) {
      H.n++;
      say(g, "voice", { n: H.n, of: K.voices, x: X, side });
      if (g.phase !== "fight") continue;
      const d = grown(g, K);
      for (const e of [...g.enemies]) {
        if (!alive(e) || e.safe || !onScreen(g, e)) continue;
        const past = (e.x - X) * side;
        if (past < -K.band || past > K.reach) continue;
        harm(g, e, d, "ghost");
        if (alive(e) && held(e)) e.shoved = (e.shoved || 0) + K.back;
      }
    }
    for (const s of [...g.spells]) if (s.met == null && Math.abs(s.x - X) <= K.band) { pop(g, s, "gone"); say(g, "blocked", { x: X, z: s.z, spell: s.id }); }
    if ((w.x - X) * side > -20) return;      // (he walked through his own wall: it holds nobody now)
    for (const e of g.enemies) {
      if (!alive(e) || !held(e) || (e.x - w.x) * side < 0) continue;      // (not those behind him)
      const past = (e.x - X) * side;
      let go = past < K.hold ? K.hold - past : 0;
      if (e.shoved > 0) go = Math.max(go, Math.min(e.shoved, K.shove * g.cfg.tick));
      if (go <= 0) continue;
      const step = Math.min(go, K.shove * g.cfg.tick);
      e.x += side * step;
      if (e.shoved > 0) e.shoved = Math.max(0, e.shoved - step);
    }
  },
  // three great bells, one after another, on the strongest enemy (the boss when there is one): the first finds him, the
  // others fall on him too while he is there (else on the strongest then). A bell stuns: a blow it was winding up comes later
  rachmaninoff(g, H, K) {
    while (H.n < K.bells && H.t >= K.first + H.n * K.gap) {
      H.n++;
      const was = H.target && g.enemies.find((o) => o.id === H.target && alive(o) && !o.safe && onScreen(g, o)), e = g.phase === "fight" ? was || strongest(g) : null;
      if (e) H.target = e.id;
      say(g, "bellstroke", { n: H.n, of: K.bells, enemy: e ? e.id : 0, x: e ? e.x : g.wizard.x + 300, z: e ? e.z : 0.5, y: e ? e.y || 0 : 0 });
      if (!e) continue;
      harm(g, e, grown(g, K), "ghost");
      if (alive(e) && !e.K.boss) { if (e.wind > 0) e.wind = Math.min(e.K.windup, e.wind + K.stun); if (e.cast > 0 && e.K.throw) e.cast = Math.min(e.K.throw.windup, e.cast + K.stun); }
    }
  },
};
// who the organ holds: those on the street, as a fireball's knock does (not a boss, a flyer, one on a ledge or charging)
const held = (e) => inStreet(e) && !e.K.boss && !e.K.fly && e.mode !== "charge";
// the strongest enemy just now: a boss in the fight, else whoever on the screen has the most health
export function strongest(g) {
  const foes = foesOnScreen(g);
  return foes.find((e) => e.K.boss) || foes.sort((a, b) => b.hp - a.hp || Math.abs(a.x - g.wizard.x) - Math.abs(b.x - g.wizard.x))[0] || null;
}
// one of Liszt's little bells lands (core.js land): it rings on this one, and leaps on to the nearest on the screen it
// has not rung on yet, so many times
export function bellOn(g, b, e) {
  harm(g, e, b.dmg, "ghost");
  say(g, "hit", { bolt: b.id, enemy: e.id, n: b.dmg, by: "liszt", chain: b.hit.length });
  if (!(b.chain > 0) || g.phase !== "fight") return;
  const hit = [...b.hit, e.id], next = foesOnScreen(g).filter((o) => !hit.includes(o.id)).sort((p, q) => Math.abs(p.x - e.x) - Math.abs(q.x - e.x))[0];
  if (!next) return;
  const K = ghostK(g, "liszt");
  g.bolts.push({ id: g.nextId++, target: next.id, phrase: null, by: "liszt", dmg: b.dmg, chain: b.chain - 1, hit, x0: e.x, z0: e.z, h0: (e.y || 0) + 70, t: 0, dur: K.leap || 0.14, left: 0, fire: null });
}
export function haunt(g, h) {
  for (const [who, o] of Object.entries(g.ghosts)) if (o.used && (o.wait = Math.max(0, (o.wait || 0) - h)) <= 0) { o.used = false; say(g, "ghostback", { who }); }      // rested: he can be called again
  g.rubato = 1;
  for (let i = g.haunts.length - 1; i >= 0; i--) {
    const H = g.haunts[i], K = ghostK(g, H.who);
    H.t += h;
    const done = POWERS[H.who]?.(g, H, K, h);      // (true: he is done early)
    if (done || H.t >= K.stay) { g.haunts.splice(i, 1); say(g, "ghostgone", { who: H.who }); }
  }
}
