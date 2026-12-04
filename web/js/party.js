// Who and what helps the wizard: allies with swords, the tin bird, falling
// stars, the small cloud, the tin cat; and what beaten enemies now and then leave
// behind. The rules of it; core.js calls in here. Pure.
import { say, alive, onScreen, spoken, harm, find, dist, clamp, inStreet, gainNotes, inRange } from "./core.js";

/* ------------------------------------------------------------------ allies -- */
export function makeAllies(g, list) {
  const C = g.cfg.allies, many = (list || []).length, share = many > C.crowd ? Math.pow(C.crowd / many, C.crowding) : 1;
  const up = g.late;                                         // past level 10 they keep pace with the enemies
  return (list || []).map((a, i) => {
    const K = C.kinds[a.kind];
    const hp = Math.round(K.hp * C.health * a.power * up.hp);
    const at = placeOf(g, !!K.dart, (list || []).slice(0, i).filter((b) => !!C.kinds[b.kind].dart === !!K.dart).length);       // he begins in his place by the wizard
    return { id: a.id, ally: true, kind: a.kind, name: a.name, power: a.power, K, i, hp, maxHp: hp, damage: Math.round(K.damage * (1 + (a.power - 1) * 0.6) * share * up.hit * 10) / 10, x: at.x, run: null, z: at.z, y: 0, up: 0, face: 1, vx: 0, vz: 0, cd: 0.6 + (i % 12) * 0.2, wind: -1, at: 0, phrase: null, hurt: 0, prey: 0 };
  });
}
// his place in the escort: the n-th of those who shoot (behind the wizard) or of those who fight hand to hand (before
// him, the way the enemies come). Against the edge of the street he stands on the wizard's other side
function placeOf(g, shoots, n) {
  const E = g.cfg.allies.escort, list = shoots ? E.behind : E.before, [dx, dz] = list[n % list.length], w = g.wizard;
  let z = w.z + dz;
  if (z < g.edge[0] + 0.02 || z > g.edge[1] - 0.02) z = w.z - dz;
  return { x: w.x + dx + Math.sign(dx) * E.row * Math.floor(n / list.length), z: clamp(z, g.edge[0], g.edge[1]) };
}
export const allyAlive = (a) => a.hp > 0;
export const findAlly = (g, id) => g.allies.find((a) => a.id === id && a.hp > 0) || null;
export const isHeal = (id) => typeof id === "string" && id.startsWith("heal:");
// who carries green notes: the worst hurt
export const patients = (g, id) => g.allies.filter((a) => a.hp > 0 && a.phrase === id).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);

// green notes over the hurt: never a note an enemy's music (or a bell) begins with
export function greenNotes(g, h = 0) {
  const half = (a) => a.hp < a.maxHp * g.cfg.allies.below;
  g.healT = Math.max(0, g.healT - h);
  if (g.healT > 0) {                                          // after a heal there are none for a while, over anybody
    for (const a of g.allies) a.phrase = null;
    if (g.attack && g.attack.heal) { const A = g.attack; g.attack = null; say(g, "lost-attack", { phrase: A.phrase, at: A.i, gone: true }); }
    return;
  }
  for (const a of g.allies) if (a.phrase && (a.hp <= 0 || !half(a))) a.phrase = null;
  if (g.phase !== "fight" && g.phase !== "between" && g.phase !== "intro") { for (const a of g.allies) a.phrase = null; return; }
  const hurt = g.allies.filter((a) => a.hp > 0 && half(a) && onScreen(g, a)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.i - b.i);
  const first = hurt.slice(0, g.cfg.allies.cards), busy = g.attack && isHeal(g.attack.phrase) ? g.attack.phrase : null;
  // the two worst; but notes that stand there stay until the next one is much worse
  for (const a of g.allies) if (a.phrase && a.phrase !== busy && !first.includes(a)) { const worst = first.find((b) => !b.phrase); if (!worst || a.hp / a.maxHp - worst.hp / worst.maxHp > 0.12) a.phrase = null; }
  let n = g.allies.filter((a) => a.phrase).length;
  for (const a of first) {
    if (a.phrase || n >= g.cfg.allies.cards) continue;
    const id = gainNotes(g, "heal:", a);
    if (!id) continue;
    a.phrase = id;
    n++;
    say(g, "green", { ally: a.id, phrase: id });
  }
}
export function healAlly(g, id) {
  const a = patients(g, id)[0];
  if (!a) return null;
  const n = Math.min(a.maxHp - a.hp, Math.round(g.P.heal * g.late.hp));
  a.hp += n;
  a.phrase = null;
  g.stats.healed += n;
  g.healT = g.P.healEvery;
  say(g, "heal", { ally: a.id, n, hp: a.hp, wait: g.healT });
  return a;
}
export function hurtAlly(g, a, n, data) {
  if (a.hp <= 0) return;
  a.hp = Math.max(0, a.hp - n);
  a.hurt = 0.25;
  if (a.hp > 0) { say(g, "allyhurt", { ally: a.id, n, hp: a.hp, ...data }); return; }
  a.phrase = null;
  g.stats.allyDown++;
  say(g, "allydown", { ally: a.id, name: a.name, x: a.x, z: a.z });
}
// soldiers walk with him (Lionel, #3799, after a while in which they charged on to the next enemy from the start):
// each keeps his place in a loose escort around him (placeOf). As soon as an enemy is on the screen they go for it,
// those who fight hand to hand only for whom they can reach; when nobody is on the screen any more they come back to
// his side. (blows fall in the fight alone)
export function moveAllies(g, h) {
  const C = g.cfg.allies, w = g.wizard, fight = g.phase === "fight", rank = { true: 0, false: 0 };
  // how many soldiers are after each enemy now, kept up to date as they choose (counting them again for every soldier and
  // every enemy was the one thing that grew with the square of the army)
  const hunters = new Map();
  for (const b of g.allies) if (b.hp > 0 && b.prey) hunters.set(b.prey, (hunters.get(b.prey) || 0) + 1);
  g.allies.forEach((a, k) => {
    if (a.hp <= 0) { a.vx = 0; return; }
    const K = a.K, n = rank[!!K.dart]++;
    a.hurt = Math.max(0, a.hurt - h);
    a.cd = Math.max(0, a.cd - h);
    if (a.run) return ride(g, a, h);
    let foe = null, at = Infinity;
    if (fight) for (const e of g.enemies) {
      if (!alive(e) || e.safe || !onScreen(g, e) || !(K.dart || inStreet(e))) continue;
      const d = Math.abs(e.x - a.x) + (a.prey && a.prey !== e.id ? 40 : 0) + (K.dart ? 0 : ((hunters.get(e.id) || 0) - (a.prey === e.id ? 1 : 0)) * 90);
      if (d < at) { at = d; foe = e; }
    }
    const was = a.prey;
    a.prey = foe ? foe.id : 0;
    if (was !== a.prey) { if (was) hunters.set(was, (hunters.get(was) || 1) - 1); if (a.prey) hunters.set(a.prey, (hunters.get(a.prey) || 0) + 1); }
    let tx = a.x, tz = a.z, still = 3;
    if (foe && K.dart) {
      const side = a.x <= foe.x ? -1 : 1, d = Math.abs(foe.x - a.x);
      tx = d > K.reach * 0.9 ? foe.x + side * K.reach * 0.8 : a.x;      // near enough; he does not run away
      tz = clamp(0.5 + [0.3, -0.3, 0.16, -0.16, 0.4, -0.4][n % 6], g.edge[0], g.edge[1]);
    } else if (foe) {
      const side = a.x <= foe.x ? -1 : 1;
      tx = foe.x + side * (K.charge ? (a.cd > 0 ? 190 : K.reach * 0.75) : K.reach * (0.55 + 0.4 * ((n * 2) % 3) / 2) + (foe.K.body || 0) * 0.6);
      tz = clamp(Math.max(0, foe.z) + (K.charge ? 0 : [0.06, -0.06, 0.13, -0.13, 0.18, -0.18][n % 6]), g.edge[0], g.edge[1]);
    } else {
      const p = placeOf(g, !!K.dart, n);
      tx = p.x; tz = p.z; still = C.escort.loose;
    }
    const far = Math.abs(tx - a.x), v = Math.max(K.speed * (far > 220 ? C.catchUp : 1), foe ? 0 : Math.abs(w.vx) * 1.1);
    if (a.wind < 0) {
      const dx = far < still ? 0 : clamp(tx - a.x, -v * h, v * h), dz = !foe && Math.abs(tz - a.z) < 0.04 ? 0 : clamp(tz - a.z, -K.depth * h, K.depth * h);
      a.x += dx;
      a.z += dz;
      a.vx = dx / h;
      a.vz = dz / h;
    } else { a.vx = a.vz = 0; }
    a.face = foe ? (foe.x >= a.x ? 1 : -1) : Math.abs(a.vx) > 20 ? Math.sign(a.vx) : w.face;
    if (a.wind >= 0) {
      a.wind -= h;
      if (a.wind < 0) {
        a.wind = -1;
        a.cd = K.every - K.windup;
        const e = find(g, a.at);
        if (K.cork) { if (e) { g.falls.push({ id: g.nextId++, what: "cork", target: e.id, x: e.x, z: clamp(e.z, g.edge[0], g.edge[1]), x0: a.x + a.face * 40, z0: a.z, t: 0, dur: K.cork.flight, n: a.damage, r: K.cork.radius }); say(g, "allyshot", { ally: a.id, enemy: e.id }); } }
        else if (K.star) { if (e) { const b = { id: g.nextId++, target: e.id, phrase: null, by: "mage", dmg: a.damage, x0: a.x, z0: a.z, from: a.id, t: 0, dur: Math.max(0.25, Math.abs(e.x - a.x) / K.dart), left: 0, fire: null, star: K.star }; g.bolts.push(b); say(g, "allystar", { ally: a.id, enemy: e.id, bolt: b.id }); } }
        else if (K.dart) { if (e) { const b = { id: g.nextId++, target: e.id, phrase: null, by: "dart", dmg: a.damage, x0: a.x, z0: a.z, from: a.id, t: 0, dur: Math.max(0.12, Math.abs(e.x - a.x) / K.dart), left: 0, fire: null }; g.bolts.push(b); say(g, "allydart", { ally: a.id, enemy: e.id, bolt: b.id }); } }
        else if (K.charge) { if (e) { a.run = { dir: e.x >= a.x ? 1 : -1, stop: e.x + (e.x >= a.x ? 1 : -1) * K.charge.past, hit: new Set() }; say(g, "allycharge", { ally: a.id }); } }
        else if (e && Math.abs(e.x - a.x) <= K.reach + 30 + (e.K.body || 0) && Math.abs(e.z - a.z) <= g.cfg.street.hitDepth + 0.06) { say(g, "allyhit", { ally: a.id, enemy: e.id }); harm(g, e, a.damage, "ally"); }
      }
    } else if (fight && foe && a.cd <= 0 && (K.dart || inStreet(foe)) && Math.abs(foe.x - a.x) <= K.reach + (foe.K.body || 0) && (K.dart || Math.abs(foe.z - a.z) <= (K.charge ? K.charge.depth : g.cfg.street.hitDepth))) { a.wind = K.windup; a.at = foe.id; }
  });
}
// a knight runs through whoever stands on his line, once each
function ride(g, a, h) {
  const R = a.run, C = a.K.charge, was = a.x;
  a.x += R.dir * C.speed * h;
  a.vx = R.dir * C.speed; a.vz = 0; a.face = R.dir;
  for (const e of [...g.enemies]) if (alive(e) && inStreet(e) && !R.hit.has(e.id) && (was - e.x) * (a.x - e.x) <= 0 && Math.abs(e.z - a.z) <= C.depth + 0.05) { R.hit.add(e.id); say(g, "allyhit", { ally: a.id, enemy: e.id }); harm(g, e, a.damage, "ally"); }
  if ((a.x - R.stop) * R.dir >= 0 || g.phase !== "fight") { a.run = null; a.cd = a.K.every; }
}

/* ------------------------------------------- what shoots, falls and pounces -- */
// they would rather leave alone whoever the wizard is just playing
const free = (g, list) => { const A = g.attack && g.attack.phrase, l = list.filter((e) => e.phrase !== A || !A); return l.length ? l : list; };
const seen = (g) => g.enemies.filter((e) => alive(e) && onScreen(g, e) && !e.safe && (e.phrase || !e.up));
export function friends(g, h) {
  const P = g.P, w = g.wizard, F = g.friends;
  if (P.bird) bird(g, h);
  if (P.cloud) cloud(g, h);
  if (g.phase !== "fight") { if (P.cat) catHome(g, h); return; }
  if (P.star) {
    F.star -= h;
    if (F.star <= 0) {
      const list = free(g, seen(g));
      if (list.length) {
        F.star = P.star.every;
        for (let i = 0; i < P.star.n; i++) { const e = list[Math.floor(g.luck() * list.length)]; g.falls.push({ id: g.nextId++, what: "star", target: e.id, x: e.x + (g.luck() - 0.5) * 60, z: e.z, t: -i * 0.16, dur: 0.6, n: P.star.damage, r: P.star.radius }); }
        say(g, "starfall", { n: P.star.n });
      } else F.star = 0.4;
    }
  }
  if (P.cat) {
    const c = F.cat;
    c.cd = Math.max(0, c.cd - h);
    let foe = null, at = Infinity;
    for (const e of free(g, seen(g).filter((e) => inStreet(e) && dist(g, e) <= P.cat.near))) { const d = Math.hypot(e.x - c.x, (e.z - c.z) * g.cfg.street.depth); if (d < at) { at = d; foe = e; } }
    if (!foe) return catHome(g, h);
    const side = c.x <= foe.x ? -1 : 1;
    catGo(g, c, foe.x + side * 34, clamp(foe.z + 0.03, g.edge[0], g.edge[1]), h);
    c.face = foe.x >= c.x ? 1 : -1;
    if (c.cd <= 0 && Math.abs(foe.x - c.x) <= P.cat.reach + (foe.K.body || 0) * 0.5 && Math.abs(foe.z - c.z) < 0.15) { c.cd = P.cat.every; c.pounce = 0.3; say(g, "pounce", { enemy: foe.id }); harm(g, foe, P.cat.damage, "cat"); }
  }
}
function catGo(g, c, tx, tz, h) {
  const v = g.P.cat.speed * (Math.abs(tx - c.x) > 400 ? 2 : 1), was = c.x;
  if (Math.abs(tx - c.x) > 4) c.x += clamp(tx - c.x, -v * h, v * h);
  c.z += clamp(tz - c.z, -0.8 * h, 0.8 * h);
  c.vx = (c.x - was) / h;
  c.pounce = Math.max(0, c.pounce - h);
}
// the cloud goes ahead, over whoever is coming, one after the other; never over him
function cloud(g, h) {
  const c = g.friends.cloud, P = g.P.cloud, w = g.wizard, fight = g.phase === "fight";
  c.cd = Math.max(0, c.cd - h);
  const list = fight ? free(g, seen(g)).sort((a, b) => dist(g, a) - dist(g, b)) : [];
  if (list.length && list.every((e) => c.hit.has(e.id))) c.hit.clear();
  let foe = find(g, c.foe);
  if (!foe || !list.includes(foe) || c.hit.has(foe.id)) foe = list.find((e) => !c.hit.has(e.id)) || null;
  c.foe = foe ? foe.id : 0;
  let tx = foe ? foe.x : w.x + w.face * 300;
  const side = Math.abs(tx - w.x) > 20 ? Math.sign(tx - w.x) : w.face;
  if (Math.abs(tx - w.x) < P.off) tx = w.x + side * P.off;
  const was = c.x, v = P.speed * (Math.abs(tx - c.x) > 500 ? 2 : 1);
  c.x += clamp(tx - c.x, -v * h, v * h);
  if ((c.x - w.x) * side < P.off) { if ((c.x - w.x) * side < 0) say(g, "cloudhop", { x: c.x, z: c.z }); c.x = w.x + side * P.off; }      // to his other side: it is gone, and there
  c.z += clamp((foe ? Math.max(0, foe.z) - 0.05 : 0.4) - c.z, -0.5 * h, 0.5 * h);
  c.vx = (c.x - was) / h;
  if (!foe || c.cd > 0 || Math.abs(foe.x - c.x) > P.near) return;
  c.cd = P.every;
  for (const e of [foe, ...list.filter((o) => o !== foe && Math.abs(o.x - c.x) <= P.near)].slice(0, P.n)) { c.hit.add(e.id); say(g, "zap", { enemy: e.id, x: e.x, z: e.z, y: e.y }); harm(g, e, P.damage, "cloud"); }
  c.foe = 0;
}
// the bird flies ahead and shoots at whoever is nearest to it. Nothing can touch it, nor the cat
function bird(g, h) {
  const b = g.friends.bird, P = g.P.bird, w = g.wizard;
  let foe = null, at = Infinity;
  b.cd = Math.max(0, b.cd - h);
  if (g.phase === "fight") for (const e of free(g, seen(g).filter((e) => !spoken(g, e) && dist(g, e) < g.cfg.allies.near))) { const d = Math.abs(e.x - b.x); if (d < at) { at = d; foe = e; } }
  const tx = foe ? clamp(foe.x - Math.sign(foe.x - w.x) * 150, w.x - 420, w.x + 420) : /intro|fight/.test(g.phase) ? w.x + w.face * 250 : w.x - w.face * 46, tz = clamp(foe ? foe.z - 0.1 : w.z - 0.05, g.edge[0], g.edge[1]), v = Math.abs(tx - b.x) > 300 ? 560 : 300, was = b.x;
  if (Math.abs(tx - b.x) > 3) b.x += clamp(tx - b.x, -v * h, v * h);
  b.z += clamp(tz - b.z, -0.7 * h, 0.7 * h);
  b.vx = (b.x - was) / h;
  b.face = foe ? (foe.x >= b.x ? 1 : -1) : Math.abs(b.vx) > 12 ? Math.sign(b.vx) : w.face;
  if (foe && b.cd <= 0 && at < 420) {
    b.cd = P.every;
    const s = { id: g.nextId++, target: foe.id, phrase: null, by: "bird", dmg: P.damage, x0: b.x, z0: b.z, t: 0, dur: 0.2 + at / 1300, left: 0, fire: null };
    g.bolts.push(s);
    say(g, "bird", { bolt: s.id, enemy: foe.id });
  }
}
function catHome(g, h) {
  const c = g.friends.cat, w = g.wizard;
  catGo(g, c, w.x + w.face * (/intro|fight/.test(g.phase) ? g.cfg.allies.ahead - 40 : 58), clamp(w.z + 0.26, g.edge[0], g.edge[1]), h);
  if (Math.abs(c.vx) > 10) c.face = Math.sign(c.vx); else c.face = w.face;
}
export function landings(g, h) {
  for (let i = g.falls.length - 1; i >= 0; i--) {
    const s = g.falls[i];
    s.t += h;
    const e = s.target ? find(g, s.target) : null;
    if (e && s.t < s.dur * 0.6) { s.x = e.x; s.z = e.z; }
    if (s.t < s.dur) continue;
    g.falls.splice(i, 1);
    say(g, s.what === "star" ? "star" : s.what === "cork" ? "cork" : "boom", { x: s.x, z: s.z, r: s.r });
    if (g.phase === "fight") around(g, s.x, s.z, s.r, (o) => { if (s.what === "grenade") g.stats.lobHits++; harm(g, o, s.n, s.what); });
  }
}
export function around(g, x, z, r, f, but = 0) {
  for (const e of [...g.enemies]) if (alive(e) && e.id !== but && !e.safe && Math.hypot(e.x - x, (Math.max(0, e.z) - z) * g.cfg.street.depth) <= r) f(e);
}

/* ------------------------------------------------------------------- drops -- */
export function maybeDrop(g, e) {
  const D = g.cfg.drops;
  if (e.K.boss || (g.L.n === 1 && g.wave === 0) || g.L.drops === false) return;
  if (g.luck() >= D.chance * (e.golden ? 2 : 1)) return;
  const W = { ...D.weights };
  if (g.grenades >= D.grenade.most) W.grenade = 0;
  if (g.P.staff >= D.staff.most || g.drops.some((d) => d.kind === "staff")) W.staff = 0;
  let r = g.luck() * Object.values(W).reduce((a, b) => a + b, 0), kind = "splash";
  for (const [k, w] of Object.entries(W)) { if ((r -= w) < 0) { kind = k; break; } }
  leave(g, kind, e.x, e.up || e.z < g.edge[0] ? g.edge[0] + 0.1 : e.z);
}
export function leave(g, kind, x, z) {
  const d = { id: g.nextId++, kind, x, z: clamp(z, g.edge[0], g.edge[1]), t: 0 };
  g.drops.push(d);
  say(g, "left", { drop: d.id, kind, x, z });
  return d;
}
export function moveDrops(g, h) {
  const D = g.cfg.drops, w = g.wizard;
  for (let i = g.drops.length - 1; i >= 0; i--) {
    const d = g.drops[i];
    d.t += h;
    if (d.t > 0.5 && Math.hypot(d.x - w.x, (d.z - w.z) * g.cfg.street.depth) <= g.cfg.coins.near) { g.drops.splice(i, 1); take(g, d.kind); continue; }
    if (d.t > D.life) { g.drops.splice(i, 1); say(g, "leftgone", { drop: d.id }); }
  }
  g.buffs.splash = Math.max(0, g.buffs.splash - h);
}
export function take(g, kind) {
  const D = g.cfg.drops;
  if (kind === "splash") g.buffs.splash = D.splash.time;
  else if (kind === "grenade") g.grenades = Math.min(D.grenade.most, g.grenades + 1);
  else if (kind === "staff" && g.P.staff < D.staff.most) { g.P.staff++; g.P.damage += D.staff.damage; }
  g.stats.drops++;
  say(g, "take", { kind });
}
