// What the seven new bosses share: their clock of acts, where they stand, the warnings they lay on the ground, the
// things they send, and who is hit. Pure, like core.js and boss.js; every number is in numbers.js.
//
// A warning (B.warn) is where a blow will land and how long till it does; the pictures draw it, and the tests'
// player reads it. Its shapes:
//   lane   along the street, from x0 to x1, at depth z, `depth` either side
//   spot   an oval round x, z: `near` along the street, `depth` across it
//   wall   across the whole street at x, `w` thick, but for a way through between gap[0] and gap[1]
import { say, clamp, alive, gainNotes, hurtPrey, onScreen, widthOf, rangeOf, spawnOne } from "../core.js";

export { clamp, alive, say, hurtPrey };
export const rate = (g) => (g.diff ? g.diff.attackRate : 1);
export const pace = (g) => (g.diff ? g.diff.moveSpeed : 1);
export const grown = (e) => e.hit / e.K.hit;                 // the level's strength and the difficulty, as in every blow
export const noted = (g) => g.spells.filter((s) => s.note != null).length;
export const room = (g, n) => noted(g) + n <= g.cfg.boss.most;
export const prey = (g) => [g.wizard, ...g.allies.filter((a) => a.hp > 0)];
export const sideOf = (g, e) => (e.x >= g.wizard.x ? 1 : -1);  // he is to the right of the wizard (1) or left
export const phaseOf = (g, e) => { const C = g.cfg.boss[e.kind]; return (C.levels?.[g.L.n]?.phases || C.phases)[e.boss.phase - 1]; };
export const pick = (g, list) => list[Math.floor(g.rng() * list.length) % list.length];
// a line near his, but on the street
export const laneNear = (g, z, d) => { const v = z + d; return clamp(v < g.edge[0] + 0.04 || v > g.edge[1] - 0.04 ? z - d : v, g.edge[0], g.edge[1]); };

/* ---------------------------------------------------------------------------------------------- warnings -- */
export function warn(B, o) { const w = { id: (B.warnN = (B.warnN || 0) + 1), t: o.t, of: o.t, ...o }; B.warn.push(w); return w; }
export const unwarn = (B, w) => { B.warn = B.warn.filter((o) => o !== w); };
export function inside(o, Z) {
  if (Z.shape === "lane") return o.x >= Math.min(Z.x0, Z.x1) - 10 && o.x <= Math.max(Z.x0, Z.x1) + 10 && Math.abs(o.z - Z.z) <= Z.depth;
  if (Z.shape === "spot") return ((o.x - Z.x) / Z.near) ** 2 + ((o.z - Z.z) / Z.depth) ** 2 <= 1;
  if (Z.shape === "wall") return Math.abs(o.x - Z.x) <= Z.w && (o.z < Z.gap[0] || o.z > Z.gap[1]);
  return false;
}
// a blow on a place: everybody in it is hit; nobody, and he dodged it
export function strike(g, e, Z, hit, by = "leap") {
  let any = false;
  for (const o of prey(g)) if (inside(o, Z)) { if (!o.ally) any = true; hurtPrey(g, e, o, hit); }
  if (!any) { g.stats.dodged++; say(g, "dodged", { enemy: e.id, by }); }
  return any;
}

/* ------------------------------------------------------------------------------------------ things sent -- */
// one thing on its way: `look` says what it is to the pictures; noted, it carries a note of its own (a bell, to the
// rules: play its note and a fireball meets it). Without `fly` it goes straight, as every spell does in core.js
export function send(g, e, o) {
  const id = o.noted === false ? null : gainNotes(g, "bell:", null);
  const s = { id: g.nextId++, from: e.id, x: o.x, z: o.z, dir: o.dir, went: 0, hit: o.hit, K: o.K, look: o.look, bell: !!id, phrase: id, note: id ? g.phrases[id].notes[0] : null, ...(o.more || {}) };
  if (o.sway) { s.z0 = s.z; s.sway = o.sway; s.swing = o.swing || 0; }
  g.spells.push(s);
  say(g, "bell", { enemy: e.id, spell: s.id, note: s.note, kind: e.kind, look: o.look });
  return s;
}
// his own things, gone (between his two phases)
export function clearOwn(g, e) {
  for (const s of [...g.spells]) if (s.from === e.id) { g.spells.splice(g.spells.indexOf(s), 1); say(g, "spellgone", { spell: s.id, x: s.x, z: s.z, bell: !!s.bell }); }
  e.boss.warn = [];
}
// some of the place's own, called in from the right; plain and his
export function call(g, e, kind, n) {
  const out = [];
  for (let k = 0; k < n; k++) out.push(spawnOne(g, { kind, at: g.cam + widthOf(g) + 50 + k * 110 - g.wizard.x, notes: e.pool, plain: true, adds: true }, k + 1));
  say(g, "boss-bats", { enemy: e.id, kind: e.kind });
  return out;
}
export const adds = (g) => g.enemies.filter((o) => alive(o) && o.adds).length;

/* -------------------------------------------------------------------------------------- where he stands -- */
// the visible fight arena inside the viewport and playable range: every fighting boss stays within [lo, hi]
// so it never drifts off-screen left/right and its notes stay visible and playable on desktop and phone alike
export function bossArena(g) {
  const w = widthOf(g), pad = Math.max(64, Math.min(72, w * 0.06));
  const reach = Math.max(260, rangeOf(g) - 20);
  const lo = Math.max(g.cam + pad, g.wizard.x - reach);
  const hi = Math.max(lo, Math.min(g.cam + w - pad, g.wizard.x + reach));
  return { lo, hi, pad };
}
export function clampBoss(g, e) {
  const A = bossArena(g);
  e.x = clamp(e.x, A.lo, A.hi);
}
// The camera places the wizard near the left (wizardAt = 0.27), leaving 73% of the street ahead (+x) and only
// 27% behind (-x). Every boss therefore holds its engagement band [bandLo, bandHi] on the open side ahead of
// the wizard inside the visible arena. If the wizard walks past a boss, it never backpedals off-screen left:
// it smoothly repositions back into the open arena ahead of the wizard.
export function keepNear(g, e, h, F, k = 1, o = {}) {
  const w = g.wizard, A = bossArena(g), mv = pace(g) * k;
  const side = o.side ?? 1, slack = o.slack ?? 140, back = o.back ?? 0.8;
  const zGoal = o.zGoal != null ? o.zGoal : clamp(w.z, 0.22, 0.78), zSpeed = o.zSpeed != null ? o.zSpeed : 0.1 * mv;
  e.z += clamp(zGoal - e.z, -zSpeed * h, zSpeed * h);
  const far = clamp(w.x + side * F.keep, A.lo, A.hi);
  const near = clamp(w.x + side * Math.max(0, F.keep - slack), A.lo, A.hi);
  const bandLo = Math.min(near, far), bandHi = Math.max(near, far);
  const was = e.x;
  if (e.x > bandHi) {
    const v = (side < 0 ? Math.max(F.speed * back, (e.x - (w.x - 120)) * 1.4) : F.speed) * mv;
    e.x = Math.max(bandHi, e.x - v * h);
  } else if (e.x < bandLo) {
    const v = (side > 0 ? Math.max(F.speed * back, (w.x + 120 - e.x) * 1.4) : F.speed) * mv;
    e.x = Math.min(bandLo, e.x + v * h);
  }
  clampBoss(g, e);
  e.vx = h > 0 ? (e.x - was) / h : 0;
  e.face = e.x >= w.x ? -1 : 1;
}
// glide to (x, z) in `time`, eased; true once there
export function glide(e, B, h, x, z, time) {
  if (B.gx0 == null) { B.gx0 = e.x; B.gz0 = e.z; B.gt = 0; }
  B.gt += h;
  const k = clamp(B.gt / time, 0, 1), u = k * k * (3 - 2 * k), was = e.x;
  e.x = B.gx0 + (x - B.gx0) * u; e.z = B.gz0 + (z - B.gz0) * u; e.vx = (e.x - was) / Math.max(h, 1e-6);
  if (k >= 1) { B.gx0 = B.gz0 = null; return true; }
  return false;
}

/* ---------------------------------------------------------------------------------------------- the clock -- */
// his acts in turn (F.act), each with a begin and a step that says when it is done; "rest" waits F.rest
export function acts(g, e, h, F, ACTS) {
  const B = e.boss;
  if (!B.doing) {
    if ((B.wait -= h * rate(g)) > 0) return null;
    const name = F.act[B.act++ % F.act.length], A = ACTS[name];
    if (!A) { B.wait = F.rest ?? 1; return null; }
    B.doing = name; B.dt = 0;
    if (A.begin && A.begin(g, e, F) === false) { B.doing = null; B.wait = 0.3; }
    return B.doing;
  }
  B.dt += h * rate(g);
  if (ACTS[B.doing].step(g, e, h, F)) { B.doing = null; B.pull = -1; B.wait = B.waitNext ?? F.pause; B.waitNext = null; }
  return B.doing;
}
// a windup that the pictures show as his pull (a.pull in stage.js)
export function pull(B, secs) { B.pull = B.windup = secs; }
export function pulling(B, h) { if (B.pull >= 0) B.pull = Math.max(0, B.pull - h); }
// what every one of them starts with, on top of boss.js's own
export const fresh = (o = {}) => ({ act: 0, wait: 1.2, doing: null, dt: 0, warn: [], take: 1, ...o });
// the entrance: in from the right, slowing, and landing on its mark half way through
export function slideIn(g, e, h, C, o = {}) {
  const B = e.boss, k = clamp(B.t / (C.enter * (o.share ?? 0.55)), 0, 1), was = e.x;
  e.x = B.from + (B.to - B.from) * (1 - (1 - k) ** 3);
  e.z += (0.5 - e.z) * Math.min(1, h * 3);
  e.vx = (e.x - was) / Math.max(h, 1e-6);
  e.face = -1;
  if (k >= 1 && !B.landed) { B.landed = true; e.vx = 0; say(g, "boss-land", { enemy: e.id, kind: e.kind, x: e.x, z: e.z }); if (o.line) say(g, "taunt", { enemy: e.id, kind: e.kind, text: o.line, x: e.x, z: e.z, y: e.y }); }
  return k;
}
export const speak = (g, e, text) => say(g, "taunt", { enemy: e.id, kind: e.kind, text, x: e.x, z: e.z, y: e.y });
export const seen = (g, e) => onScreen(g, e);
