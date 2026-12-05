// Recruitment is a conversion. For one round the wizard is a priest: he moves up and
// down, and units walk at him, quicker and quicker, and stop for nothing. Each carries
// three or four phrases, one at a time; sung over, it changes sides. The round ends as
// soon as he has his soldiers; or at once, at the first wrong note, or when one of them
// reaches him and hits him. Pure, like core.js.
import { rngOf, clamp } from "./core.js";
import { firsts, wants } from "./phrases.js";
import { stepsAt } from "./powers.js";

// a phrase a unit may carry: a few single notes, no chords
export const shortEnough = (cfg, P) => !!P && P.notes.length <= cfg.recruit.most && P.chords.every((c) => c.length === 1);
const shortIn = (cfg, F) => (F && F.set ? Object.values(F.set).filter((P) => shortEnough(cfg, P)).length : 0);
// the level whose phrases a recruitment uses: the one its level names (recruit.phrasesOf), else the nearest level
// before it with three or more short enough, else with one. Für Elise's 5 and 10 named level 4, whose runs are all six
// or seven notes long, and recruitment never began: the game stood still on the cards (Lionel, #4009, Dec 5 2026)
export function recruitSource(cfg, levels, level) {
  const at = (n) => levels.find((l) => l.n === n), L = at(level), named = at(L && L.recruit ? L.recruit.phrasesOf : level);
  if (shortIn(cfg, named) >= 3) return named;
  for (const least of [3, 1]) for (let n = level; n >= 1; n--) if (shortIn(cfg, at(n)) >= least) return at(n);
  return named;
}

// phrases: the ones it may use, by id; kinds: who comes, one after the other, and that is
// how many; chant: steps of the priest's chant (any number: they slow the units toward a ceiling, never to a stop)
export function createConversion({ cfg, phrases, hand = "r", seed = 1, kinds = ["swordsman", "swordsman"], chant = 0 }) {
  const R = cfg.recruit, H = cfg.hands[hand];
  const ids = Object.keys(phrases).filter((id) => shortEnough(cfg, phrases[id]));
  if (!ids.length) throw new Error("recruitment: no phrase short enough");
  return { cfg, hand, H, phrases, ids, kinds, want: kinds.length, slow: 1 - stepsAt(cfg, "chant", chant), rng: rngOf(seed * 131 + 7), t: 0, acc: 0, phase: "ready", phaseT: 0, units: [], made: 0, wait: R.first, nextId: 1, attack: null, right: 0, wrong: 0, converted: [], priest: { z: 0.5, vz: 0 }, walk: { up: false, down: false }, edge: cfg.street.edge.any, why: null, out: [] };
}
const say = (r, type, o) => r.out.push({ type, t: r.t, ...o });
export const drainConversion = (r) => { const o = r.out; r.out = []; return o; };
export const begin = (r) => { if (r.phase === "ready") { r.phase = "run"; r.phaseT = 0; say(r, "begin", {}); } };
export const speedOf = (r, n) => r.cfg.recruit.speed * Math.pow(r.cfg.recruit.faster, n) * r.slow;
export const gapOf = (r, n) => Math.max(r.cfg.recruit.least, r.cfg.recruit.every * Math.pow(r.cfg.recruit.quicker, n));
export const seen = (r, u) => u.x < r.cfg.screen.width - 40;
export const wild = (u) => !u.turned;
export const leave = (r) => over(r, "left");
function over(r, why, o = {}) { if (r.phase === "over") return; r.phase = "over"; r.phaseT = 0; r.why = why; r.attack = null; say(r, "over", { why, secs: r.t, n: r.converted.length, ...o }); }
/* ------------------------------------------------------------------- the units -- */
function come(r) {
  const R = r.cfg.recruit, [a, b] = R.phrases, n = r.made++, kind = r.kinds[n];
  const u = { id: "u" + r.nextId++, kind, x: R.from, z: clamp([0.5, 0.2, 0.8, 0.35, 0.65][n % 5], r.edge[0], r.edge[1]), speed: speedOf(r, n), left: a + Math.floor(r.rng() * (b - a + 1)), phrase: null, last: null, wind: -1, turned: false, gone: 0, n };
  u.of = u.left;
  r.units.push(u);
  say(r, "come", { unit: u.id, kind, of: u.of });
}
// music for one of them: never a first note another one's music has
function give(r, u) {
  const used = new Set(r.units.filter((o) => o !== u && wild(o) && o.phrase).flatMap((o) => firsts(r.phrases[o.phrase])));
  const few = r.converted.length < 1 ? 2 : r.converted.length < 3 ? 3 : r.cfg.recruit.most;
  const fit = (list) => list.filter((id) => !firsts(r.phrases[id]).some((n) => used.has(n)) && id !== u.last);
  let pool = fit(r.ids.filter((id) => r.phrases[id].notes.length <= few));
  if (!pool.length) pool = fit(r.ids);
  if (!pool.length) pool = r.ids.filter((id) => !firsts(r.phrases[id]).some((n) => used.has(n)));
  if (!pool.length) return;                                  // it must wait until a first note is free
  u.phrase = pool[Math.floor(r.rng() * pool.length)];
  u.last = u.phrase;
  say(r, "card", { unit: u.id, phrase: u.phrase });
}
export function stepConversion(r, dt) {
  r.acc += Math.min(dt, 0.25);
  const h = r.cfg.tick;
  while (r.acc >= h - 1e-12) { r.acc -= h; tick(r, h); }
}
function tick(r, h) {
  const R = r.cfg.recruit, P = r.priest;
  r.phaseT += h;
  for (const u of r.units) if (u.turned) { u.gone += h; }
  if (r.phase !== "run") { P.vz = 0; return; }
  const dir = (r.walk.down ? 1 : 0) - (r.walk.up ? 1 : 0), z = clamp(P.z + dir * R.walk * h, r.edge[0], r.edge[1]);
  P.vz = (z - P.z) / h; P.z = z;
  if (r.phaseT < R.start) return;
  r.t += h;
  r.wait -= h;
  if (r.wait <= 0 && r.made < r.want && r.units.filter(wild).length < R.units) { come(r); r.wait = gapOf(r, r.made); }
  for (const u of r.units) {
    if (u.turned) continue;
    const gap = u.x - R.at;
    if (u.wind < 0) {
      if (gap > R.reach) { const v = Math.min(u.speed * h, gap - R.reach); u.x -= v; u.vx = -v / h; } else u.vx = 0;
      if (gap < 640) u.z += clamp(P.z - u.z, -R.drift * (u.speed / R.speed) * h, R.drift * (u.speed / R.speed) * h);
      if (gap < R.reach + 60) u.z += clamp(P.z - u.z, -R.line * h, R.line * h);
      if (gap <= R.reach + 1 && Math.abs(u.z - P.z) <= R.depth) { u.wind = R.windup; say(r, "windup", { unit: u.id }); }
    } else { u.vx = 0; if (u.wind >= 0) { u.wind -= h; if (u.wind <= 0) { u.wind = -1; if (Math.abs(u.z - P.z) <= R.depth + 0.05) { say(r, "hit", { unit: u.id }); over(r, "hit", { unit: u.id }); return; } } } }
    if (!u.phrase && seen(r, u)) give(r, u);
  }
  if (r.t >= R.longest) over(r, "all");
}
/* ------------------------------------------------------------------- the notes -- */
const open = (r) => { const m = new Map(); for (const u of [...r.units].sort((a, b) => b.x - a.x)) if (wild(u) && u.phrase && seen(r, u)) for (const n of firsts(r.phrases[u.phrase])) m.set(n, u); return m; };
const of = (r, id) => r.units.find((u) => u.id === id && wild(u));
// the note a player would want to play next: of what he has begun, or of the nearest
export function want(r) {
  if (r.phase !== "run") return null;
  const A = r.attack, u = A && of(r, A.unit);
  if (u) { const p = r.phrases[u.phrase]; return p.notes[wants(p, A)[0]]; }
  const list = r.units.filter((o) => wild(o) && o.phrase && seen(r, o)).sort((a, b) => a.x - b.x);
  return list.length ? r.phrases[list[0].phrase].notes[0] : null;
}
export function noteConversion(r, midi) {
  if (r.phase !== "run") return "free";
  const A = r.attack, u = A && of(r, A.unit);
  if (u) {
    const p = r.phrases[u.phrase];
    if (wants(p, A).some((i) => p.notes[i] === midi)) return sing(r, u, midi);
    const o = open(r).get(midi);
    r.attack = null;
    // what begins any card on the screen is not wrong, not even his own from the start
    if (o) { r.attack = { unit: o.id, chord: 0, got: [], i: 0 }; say(r, "switch", { from: u.id, to: o.id }); return sing(r, o, midi); }
    return wrong(r, midi, u, p, A.i);
  }
  const o = open(r).get(midi);
  if (o) { r.attack = { unit: o.id, chord: 0, got: [], i: 0 }; return sing(r, o, midi); }
  if (!r.units.some((v) => wild(v) && v.phrase && seen(r, v))) return "free";
  return wrong(r, midi, null, null, 0);
}
// and that is the end of it
function wrong(r, midi, u, p, at) {
  r.wrong++;
  say(r, "wrong", { midi, unit: u ? u.id : null, phrase: u ? u.phrase : null, at });
  over(r, "wrong", { midi });
  return "wrong";
}
function sing(r, u, midi) {
  const A = r.attack, p = r.phrases[u.phrase], at = wants(p, A).find((i) => p.notes[i] === midi);
  A.got.push(at); A.i++;
  if (A.got.length >= p.chords[A.chord].length) { A.chord++; A.got = []; }
  r.right++;
  say(r, "right", { midi, unit: u.id, phrase: u.phrase, at });
  if (A.i >= p.notes.length) {
    r.attack = null;
    u.left--;
    const was = u.phrase;
    u.phrase = null;
    if (u.left > 0) { say(r, "sung", { unit: u.id, phrase: was, left: u.left }); give(r, u); }
    else { u.turned = true; u.wind = -1; r.converted.push(u.kind); say(r, "converted", { unit: u.id, kind: u.kind, n: r.converted.length, of: r.want }); if (r.converted.length >= r.want) over(r, "all"); }
  }
  return "right";
}
// the four keys: only two of them do anything
export function walkConversion(r, dir, on) { if (dir === "up" || dir === "down") r.walk[dir] = on; }
