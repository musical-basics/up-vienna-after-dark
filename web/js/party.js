// Who and what helps the wizard: allies with swords, the tin bird, falling
// stars, the small cloud, the tin cat; and what beaten enemies now and then leave
// behind. The rules of it; core.js calls in here. Pure.
import { say, alive, onScreen, spoken, harm, find, dist, clamp, inStreet, gainNotes, inRange, spawnOne, widthOf } from "./core.js";

/* ------------------------------------------------------------------ allies -- */
// each soldier begins with the share of his health he ended the last level with (a.hp, kept in the run: campaign.js
// keepSide); none kept, full. Nothing refills it between levels (Lionel, 2026-12-04)
export function makeAllies(g, list) {
  const C = g.cfg.allies, many = (list || []).length, share = many > C.crowd ? Math.pow(C.crowd / many, C.crowding) : 1;
  const up = g.late;                                         // past level 10 they keep pace with the enemies
  return (list || []).map((a, i) => {
    const K = C.kinds[a.kind];
    const full = Math.round(K.hp * C.health * a.power * up.hp * (1 + (g.P.hardy || 0))), hp = partOf(full, a.hp);      // (hardy, drill: his cards for them)
    const at = placeOf(g, !!K.dart, (list || []).slice(0, i).filter((b) => !!C.kinds[b.kind].dart === !!K.dart).length);       // he begins in his place by the wizard
    return { id: a.id, ally: true, kind: a.kind, name: a.name, power: a.power, K, i, hp, maxHp: full, damage: Math.round(K.damage * (1 + (a.power - 1) * 0.6) * share * up.hit * (1 + (g.P.drill || 0)) * 10) / 10, x: at.x, run: null, z: at.z, y: 0, up: 0, face: 1, vx: 0, vz: 0, cd: 0.6 + (i % 12) * 0.2, wind: -1, at: 0, phrase: null, hurt: 0, prey: 0 };
  });
}
// so much of a full health: a share kept in the run (0 to 1; none, or anything else, is full). Never nothing: one who
// was kept was alive
export const partOf = (full, part) => (typeof part === "number" && part > 0 && part < 1 ? Math.min(full, Math.max(0.1, Math.round(full * part * 10) / 10)) : full);
// what is kept of one of his: the share of his health he has now, to three places (a sliver is still a sliver)
export const shareOf = (a) => Math.max(0.001, Math.min(1, Math.round((a.hp / a.maxHp) * 1000) / 1000));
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
export const isCall = (id) => typeof id === "string" && id.startsWith("call:");      // a priest's convert's card
export const isFriend = (id) => isHeal(id) || isCall(id);
// who carries green notes: the worst hurt
export const patients = (g, id) => g.allies.filter((a) => a.hp > 0 && a.phrase === id).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);

// green notes over the hurt: a short passage (config.js allies.passages) that begins on no note an enemy's music (or a bell) begins with
// (a priest's converts carry no green notes: nothing heals a convert. Their own card only sets them on, callNotes)
export function greenNotes(g, h = 0) {
  const half = (a) => a.hp < a.maxHp * g.cfg.allies.below, mine = g.allies.filter((a) => !a.convert);
  g.healT = Math.max(0, g.healT - h);
  if (g.healT > 0) {                                          // after a heal there are none for a while, over anybody
    for (const a of mine) a.phrase = null;
    if (g.attack && g.attack.heal && !g.attack.call) { const A = g.attack; g.attack = null; say(g, "lost-attack", { phrase: A.phrase, at: A.i, gone: true }); }
    return;
  }
  for (const a of mine) if (a.phrase && (a.hp <= 0 || !half(a))) a.phrase = null;
  if (g.phase !== "fight" && g.phase !== "between" && g.phase !== "intro") { for (const a of mine) a.phrase = null; return; }
  const hurt = mine.filter((a) => a.hp > 0 && half(a) && onScreen(g, a)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.i - b.i);
  const first = hurt.slice(0, g.cfg.allies.cards), busy = g.attack && isHeal(g.attack.phrase) ? g.attack.phrase : null;
  // the two worst; but notes that stand there stay until the next one is much worse
  for (const a of mine) if (a.phrase && a.phrase !== busy && !first.includes(a)) { const worst = first.find((b) => !b.phrase); if (!worst || a.hp / a.maxHp - worst.hp / worst.maxHp > 0.12) a.phrase = null; }
  let n = mine.filter((a) => a.phrase).length;
  for (const a of first) {
    if (a.phrase || n >= g.cfg.allies.cards) continue;
    const id = gainNotes(g, "heal:", a);
    if (!id) continue;
    a.phrase = id;
    n++;
    say(g, "green", { ally: a.id, phrase: id });
  }
  // a passage begun whose card is gone (he is past half again, or fell): it is let go, no harm done
  const A = g.attack;
  if (A && A.heal && !A.call && !mine.some((a) => a.hp > 0 && a.phrase === A.phrase)) { g.attack = null; say(g, "lost-attack", { phrase: A.phrase, at: A.i, gone: true }); }
}
export function healAlly(g, id) {
  const a = patients(g, id).find((o) => !o.convert);
  if (!a) return null;
  const len = g.phrases[id]?.notes.length || 1, n = Math.min(a.maxHp - a.hp, Math.round(g.P.heal * g.late.hp * (1 + (g.cfg.allies.healMore || 0) * (len - 1))));
  a.hp += n;
  a.phrase = null;
  g.stats.healed += n;
  g.healT = g.P.healEvery;
  say(g, "heal", { ally: a.id, n, hp: a.hp, wait: g.healT });
  return a;
}
// every blow on his side comes here, whoever and whatever it is from: a convert takes `priest.hurt` (two) times what a
// soldier would (Lionel, 2026-12-04: "converted creatures take two times the damage that everyone else takes")
export function hurtAlly(g, a, n, data) {
  if (a.hp <= 0) return;
  if (a.convert) n *= g.cfg.priest.hurt;
  a.hp = Math.max(0, a.hp - n);
  a.hurt = 0.25;
  if (a.hp > 0) { say(g, "allyhurt", { ally: a.id, n, hp: a.hp, ...data }); return; }
  a.phrase = null;
  a.run = a.leap = a.dive = null;
  if (a.convert) g.stats.convertsDown++; else g.stats.allyDown++;      // (a convert that falls is gone for good, as a soldier is)
  say(g, "allydown", { ally: a.id, name: a.name, x: a.x, z: a.z, convert: !!a.convert });
}
// soldiers walk with him (Lionel, #3799, after a while in which they charged on to the next enemy from the start):
// each keeps his place in a loose escort around him (placeOf). As soon as an enemy is on the screen they go for it,
// those who fight hand to hand only for whom they can reach; when nobody is on the screen any more they come back to
// his side. (blows fall in the fight alone)
export function moveAllies(g, h) {
  const C = g.cfg.allies, w = g.wizard, fight = g.phase === "fight", rank = { true: 0, false: 0 };
  moveLeaving(g, h);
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
    if (a.leap) return leap(g, a, h);
    if (a.dive) return dive(g, a, h);
    if (a.convert) a.y += ((K.fly ? K.fly.height + Math.sin(g.t * 3 + a.i) * K.fly.bob : 0) - a.y) * Math.min(1, h * 5);      // down from a ledge; a bird keeps to the air
    let foe = null, at = Infinity;
    if (fight) for (const e of g.enemies) {
      if (!alive(e) || e.safe || !onScreen(g, e) || !reaches(K, e)) continue;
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
        else if (K.fly) { if (e) signature(g, a, e, 1); }
        else if (e && Math.abs(e.x - a.x) <= K.reach + 30 + (e.K.body || 0) && Math.abs(e.z - a.z) <= g.cfg.street.hitDepth + 0.06) { say(g, "allyhit", { ally: a.id, enemy: e.id }); harm(g, e, a.damage, a.by || "ally"); }
      }
    } else if (fight && foe && a.cd <= 0 && reaches(K, foe) && Math.abs(foe.x - a.x) <= K.reach + (foe.K.body || 0) && (K.dart || Math.abs(foe.z - a.z) <= (K.charge ? K.charge.depth : K.fly ? 0.3 : g.cfg.street.hitDepth))) { a.wind = K.windup; a.at = foe.id; }
  });
}
// whom one of his can go for: who shoots, anybody; who flies, anybody not up on a ledge; the rest, who is down in the street
const reaches = (K, e) => !e.follower && (!!K.dart || (K.fly ? !e.up && !e.drop && !e.safe : inStreet(e)));      // (a boss's follower comes to be turned: nobody of his hurts it)
// a knight runs through whoever stands on his line, once each (and a convert's horse or hedgehog, called, on the line of
// whom it was called at)
function ride(g, a, h) {
  const R = a.run, C = a.K.charge, was = a.x;
  a.x += R.dir * C.speed * h;
  a.vx = R.dir * C.speed; a.vz = 0; a.face = R.dir;
  if (R.z != null) a.z += clamp(R.z - a.z, -1.4 * h, 1.4 * h);
  for (const e of [...g.enemies]) if (alive(e) && inStreet(e) && !R.hit.has(e.id) && (was - e.x) * (a.x - e.x) <= 0 && Math.abs(e.z - a.z) <= C.depth + 0.05) { R.hit.add(e.id); say(g, "allyhit", { ally: a.id, enemy: e.id }); harm(g, e, Math.round(a.damage * (R.power || 1) * 10) / 10, a.by || "ally"); }
  if ((a.x - R.stop) * R.dir >= 0 || g.phase !== "fight") { a.run = null; a.cd = a.K.every; }
}

/* ---------------------------------------------------------- the priest's converts -- */
// what a creature turned by the priest's notes fights with: its own way of fighting, the other way round. Who threw,
// throws; who charged or rolled, charges; who flew, dives; the rest strike where they stand (config.js, priest)
export function convertKind(cfg, K) {
  const P = cfg.priest, hit = (n) => Math.round(n * P.hit * 10) / 10;
  const base = { name: K.name, hp: K.hp, every: Math.max(1.2, K.every), windup: Math.min(0.45, K.windup), reach: Math.max(62, Math.min(K.reach, 90)), speed: P.speed, depth: 0.55, damage: hit(K.hit) };
  if (K.throw) return { ...base, dart: Math.max(520, K.throw.speed * 1.6), reach: 400, every: Math.max(1.6, K.throw.every * 0.7), windup: 0.5, damage: hit(K.throw.hit), way: "throw" };
  if (K.charge) return { ...base, reach: 320, every: K.charge.every, charge: { speed: K.charge.speed, past: 160, depth: K.charge.depth + 0.03 }, damage: hit(K.charge.hit), way: "charge" };
  if (K.rollFrom) return { ...base, reach: 280, every: 2.6, charge: { speed: K.rollSpeed * 2.4, past: 90, depth: 0.13, roll: true }, way: "roll" };
  if (K.fly) return { ...base, reach: 80, fly: { height: K.fly.height, bob: Math.min(12, K.fly.bob), dive: K.fly.dive, rise: K.fly.rise }, way: "dive" };
  return { ...base, way: "strike" };
}
// a creature that was his enemy fights for him from now on, in this level and the ones after it, until it falls: its
// health and its blows grow as the enemies' do, so it lasts as many blows and gives as many at level 30 as at level 1.
// part: the share of its health it has (as it was when it turned: core.js convert; kept between levels: carryConverts)
export function makeConvert(g, e, part = 1) {
  const P = g.cfg.priest, K = convertKind(g.cfg, e.K), gold = e.golden ? 1.5 : 1, full = Math.round((P.hp.base + e.K.hp * P.hp.per) * g.more.hit * gold), hp = partOf(full, part);
  const a = { id: e.id, ally: true, convert: true, kind: e.kind, name: e.K.name, power: 1, K, i: g.allies.length, hp, maxHp: full, damage: Math.round(K.damage * g.more.hp * gold * 10) / 10, by: "convert", golden: !!e.golden,
    x: e.x, z: e.z, y: e.y || 0, up: 0, face: e.x >= g.wizard.x ? 1 : -1, vx: 0, vz: 0, cd: 0.8, wind: -1, at: 0, phrase: null, hurt: 0, prey: 0, run: null, leap: null, dive: null, callCd: P.call.every * 0.4 };
  g.allies.push(a);
  return a;
}
// those he turned in the levels before (kept in his run, campaign.js keepSide: { kind, hp: the share of its health,
// golden }), in his escort as the level begins, each with the health it had when the last level ended
export function carryConverts(g, list) {
  for (const c of Array.isArray(list) ? list : []) {
    const K = c && g.cfg.enemies[c.kind];
    if (!K || K.boss || g.allies.filter((a) => a.convert).length >= g.cfg.priest.most) continue;
    const dart = !!convertKind(g.cfg, K).dart, at = placeOf(g, dart, g.allies.filter((a) => !!a.K.dart === dart).length);
    makeConvert(g, { id: g.nextId++, kind: c.kind, K, golden: !!c.golden, x: at.x, z: at.z, y: K.fly ? K.fly.height : 0 }, c.hp);
  }
}
// one more than he may have is thanked, and walks off home the way he came
function moveLeaving(g, h) {
  for (let i = g.leaving.length - 1; i >= 0; i--) {
    const o = g.leaving[i];
    o.t += h; o.vx = -230; o.x += o.vx * h; o.face = -1; o.y = Math.max(0, o.y - 160 * h);
    if (o.x < g.cam - 220 || o.t > 6) { g.leaving.splice(i, 1); say(g, "gonehome", { ally: o.id }); }
  }
}
// his own attack, now (its card was played; or a bird's every dive)
export function signature(g, a, e, power = 1) {
  const K = a.K, side = e.x >= a.x ? 1 : -1;
  a.face = side; a.wind = -1; a.cd = K.every;
  if (K.dart) { const b = { id: g.nextId++, target: e.id, phrase: null, by: "dart", dmg: Math.round(a.damage * power * 10) / 10, x0: a.x, z0: a.z, from: a.id, t: 0, dur: Math.max(0.12, Math.abs(e.x - a.x) / K.dart), left: 0, fire: null, convert: true }; g.bolts.push(b); say(g, "allydart", { ally: a.id, enemy: e.id, bolt: b.id }); return; }
  if (K.charge) { a.run = { dir: side, stop: e.x + side * K.charge.past, hit: new Set(), power, z: clamp(Math.max(0, e.z), g.edge[0], g.edge[1]) }; say(g, "allycharge", { ally: a.id, roll: !!K.charge.roll }); return; }
  if (K.fly) { a.dive = { t: 0, x0: a.x, z0: a.z, y0: a.y, id: e.id, power, dur: Math.max(K.fly.dive, Math.abs(e.x - a.x) / 650) }; say(g, "dive", { ally: a.id, enemy: e.id }); return; }
  a.leap = { t: 0, x0: a.x, z0: a.z, id: e.id, power, dur: clamp(Math.abs(e.x - a.x) / 700, 0.4, 0.8) }; say(g, "allyleap", { ally: a.id, enemy: e.id });
}
// a leap at whom it was called at, and a blow as it lands
function leap(g, a, h) {
  const L = a.leap, e = find(g, L.id);
  L.t += h;
  if (e) { const s = e.x >= L.x0 ? 1 : -1; L.x1 = e.x - s * (a.K.reach * 0.6 + (e.K.body || 0) * 0.4); L.z1 = clamp(Math.max(0, e.z), g.edge[0], g.edge[1]); }
  const k = Math.min(1, L.t / L.dur), x1 = L.x1 ?? L.x0, z1 = L.z1 ?? L.z0;
  a.x = L.x0 + (x1 - L.x0) * k; a.z = L.z0 + (z1 - L.z0) * k; a.y = Math.sin(k * Math.PI) * 74; a.vx = (x1 - L.x0) / L.dur; a.vz = 0;
  if (Math.abs(x1 - L.x0) > 4) a.face = Math.sign(x1 - L.x0);
  if (k < 1) return;
  a.leap = null; a.y = 0; a.cd = a.K.every;
  if (e && alive(e) && Math.abs(e.x - a.x) <= a.K.reach + 70 + (e.K.body || 0)) { say(g, "allyhit", { ally: a.id, enemy: e.id }); harm(g, e, Math.round(a.damage * L.power * 10) / 10, a.by || "ally"); }
}
// a bird comes down on whom it was set on, and up again
function dive(g, a, h) {
  const D = a.dive, F = a.K.fly, e = find(g, D.id);
  D.t += h;
  if (!D.up) {
    if (e) { const s = e.x >= D.x0 ? 1 : -1; D.x1 = e.x - s * 18; D.z1 = clamp(Math.max(0, e.z), g.edge[0], g.edge[1]); D.y1 = Math.max(14, (e.y || 0) + 12); }
    const k = Math.min(1, D.t / D.dur), x1 = D.x1 ?? D.x0, z1 = D.z1 ?? D.z0;
    a.x = D.x0 + (x1 - D.x0) * k; a.z = D.z0 + (z1 - D.z0) * k; a.y = D.y0 + ((D.y1 ?? 14) - D.y0) * k * k; a.vx = (x1 - D.x0) / D.dur;
    if (Math.abs(x1 - D.x0) > 4) a.face = Math.sign(x1 - D.x0);
    if (k < 1) return;
    if (e && alive(e) && Math.abs(e.x - a.x) <= 70 + (e.K.body || 0) && Math.abs(Math.max(0, e.z) - a.z) <= 0.22) { say(g, "allyhit", { ally: a.id, enemy: e.id }); harm(g, e, Math.round(a.damage * D.power * 10) / 10, a.by || "ally"); }
    D.up = true; D.t = 0; D.ya = a.y; a.cd = a.K.every;
    return;
  }
  const k = Math.min(1, D.t / F.rise);
  a.y = D.ya + (F.height - D.ya) * k; a.vx = 0;
  if (k >= 1) a.dive = null;
}
// whom a convert goes for when its card is played: the nearest it can reach, rather the one it is at already
function foeFor(g, a) {
  let best = null, at = Infinity;
  for (const e of g.enemies) {
    if (!alive(e) || e.safe || !onScreen(g, e) || !reaches(a.K, e)) continue;
    const d = Math.abs(e.x - a.x) + Math.abs(Math.max(0, e.z) - a.z) * 200 - (a.prey === e.id ? 120 : 0);
    if (d < at) { at = d; best = e; }
  }
  return best;
}
// the converts' cards: one note over each who is ready, `cards` at once, while there is somebody to go for
export function callNotes(g, h) {
  if (!g.P.priest || g.control === "mouse") return;            // (with the mouse there are no cards to play: they fight on their own)
  const C = g.cfg.priest.call, busy = g.attack && isCall(g.attack.phrase) ? g.attack.phrase : null;
  const foes = g.phase === "fight" && g.enemies.some((e) => alive(e) && !e.safe && onScreen(g, e));
  let n = 0;
  for (const a of g.allies) {
    if (!a.convert) continue;
    a.callCd = Math.max(0, (a.callCd || 0) - h);
    if (a.phrase && a.phrase !== busy && (a.hp <= 0 || !foes || !onScreen(g, a))) a.phrase = null;
    if (a.phrase) n++;
  }
  if (!foes || n >= C.cards) return;
  const w = g.wizard, ready = g.allies.filter((a) => a.convert && a.hp > 0 && !a.phrase && a.callCd <= 0 && onScreen(g, a)).sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x));
  for (const a of ready) {
    if (n >= C.cards) break;
    const id = gainNotes(g, "call:", a);
    if (!id) continue;
    a.phrase = id;
    n++;
    say(g, "callcard", { ally: a.id, phrase: id });
  }
}
// its card is played: it does what it does best, at once and harder. It heals nothing (Lionel, 2026-12-04: "you cannot
// heal the converted creatures")
export function callAlly(g, id) {
  const a = patients(g, id)[0];
  if (!a) return null;
  const C = g.cfg.priest.call;
  a.phrase = null;
  a.callCd = C.every;
  const e = foeFor(g, a);
  if (e && !a.run && !a.leap && !a.dive) signature(g, a, e, C.power);
  say(g, "call", { ally: a.id, kind: a.kind, n: 0, hp: a.hp, enemy: e ? e.id : 0 });
  return a;
}
// a boss fight, and his side is thin: one of the street's own wanders in, to be turned
export function followers(g, h) {
  const F = g.cfg.priest.boss.followers;
  if (!g.P.priest || g.phase !== "fight") return;
  const boss = g.enemies.find((e) => alive(e) && e.K.boss && e.boss && e.boss.state === "fight");
  if (!boss) return;
  g.followT = (g.followT ?? F.every * 0.5) - h;
  if (g.followT > 0) return;
  if (g.allies.filter((a) => a.convert && a.hp > 0).length >= F.want || g.enemies.filter((e) => alive(e) && e.follower).length >= F.most) return;
  g.followT = F.every;
  const own = [...new Set(g.L.waves.flatMap((w) => w.foes.map((f) => f.kind)))].filter((k) => !g.cfg.enemies[k].boss && !g.cfg.enemies[k].fly);
  const kinds = own.length ? own : F.kinds, kind = kinds[Math.floor(g.rng() * kinds.length)];
  const notes = boss.pool.filter((id) => g.phrases[id]).sort((a, b) => g.phrases[a].notes.length - g.phrases[b].notes.length).slice(0, 3);      // the shortest of the boss's music
  const e = spawnOne(g, { kind, at: g.cam + widthOf(g) + 50 - g.wizard.x, notes: notes.length ? notes : boss.pool, plain: true, adds: true }, (g.followN = (g.followN || 0) + 1));
  e.follower = true;
  say(g, "follower", { enemy: e.id, kind });
}
// a follower walks up to him, and waits to be turned
export function wander(g, e, h) {
  const F = g.cfg.priest.boss.followers, w = g.wizard, gap = e.x - w.x, side = gap >= 0 ? 1 : -1, v = Math.max(60, e.K.speed * 1.4) * (g.diff ? g.diff.moveSpeed : 1);
  e.face = -side; e.mode = "walk"; e.wind = -1; e.cast = -1; e.y = 0; e.up = 0;
  const go = Math.max(0, Math.min(v * h, Math.abs(gap) - F.near));
  e.x -= side * go; e.vx = go > 0 ? -side * v : 0;
  e.z += clamp(clamp(w.z + (e.slot || 0) * 2, g.edge[0], g.edge[1]) - e.z, -0.3 * h, 0.3 * h);
}

/* ------------------------------------------- what shoots, falls and pounces -- */
// they would rather leave alone whoever the wizard is just playing
const free = (g, list) => { const A = g.attack && g.attack.phrase, l = list.filter((e) => e.phrase !== A || !A); return l.length ? l : list; };
const seen = (g) => g.enemies.filter((e) => alive(e) && onScreen(g, e) && !e.safe && !e.follower && (e.phrase || !e.up));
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
