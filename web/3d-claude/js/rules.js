// The rules of the evening: who walks where, whose music is open, what a note does, who strikes and what it costs.
// No pictures and no page in it: it is stepped at a fixed rate, takes notes and steps in, and hands out events. The
// tests play it without a browser.
import { AREAS, PASSAGES, areaAt, passageAt, settle, wayOut, flowTo, downhill, clear, free, cellOf, centre, WALK, GW, GH, inRect } from "./map.js";
import { clamp, lerp, maker, turn, dist, TAU, PI } from "./util.js";

export const DT = 1 / 60;
export const R2 = Math.SQRT1_2;
// seconds, metres, and health in points. wind: how long the warning stands on the stones before the blow
export const FOES = {
  mouse:    { name: "Clockwork mouse", hp: 14, r: 0.36, speed: 2.5, tier: "t1", near: 1.25, wind: 1.15, rest: 2.2, hit: 7, coins: 2, mass: 0.6 },
  bat:      { name: "Belfry bat", hp: 14, r: 0.36, speed: 2.9, tier: "t1", near: 2.6, wind: 1.1, rest: 2.4, hit: 7, coins: 2, mass: 0.5, air: true },
  hedgehog: { name: "Hedgehog", hp: 34, r: 0.5, speed: 1.35, tier: "t2", near: 6.2, wind: 1.45, rest: 2.9, hit: 13, coins: 4, mass: 1 },
  archer:   { name: "Flute player", hp: 30, r: 0.42, speed: 1.5, tier: "t2", near: 8.0, keep: 5.2, wind: 1.6, rest: 2.8, hit: 9, coins: 4, mass: 0.9 },
  skeleton: { name: "Bone fiddler", hp: 42, r: 0.42, speed: 1.2, tier: "t2", near: 10, keep: 6.4, wind: 2.2, rest: 7.0, hit: 0, coins: 6, mass: 0.9 },
  ghost:    { name: "Opera ghost", hp: 44, r: 0.42, speed: 1.6, tier: "t3", near: 3.4, wind: 1.5, rest: 3.0, hit: 14, coins: 6, mass: 0.9 },
  mummy:    { name: "The great mummy", hp: 92, r: 0.8, speed: 0.95, tier: "t3", near: 2.5, wind: 1.9, rest: 3.2, hit: 17, coins: 12, mass: 3 },
  conductor:{ name: "The Silent Conductor", hp: 680, r: 1.1, speed: 1.5, tier: "boss", near: 99, wind: 1.5, rest: 3, hit: 13, coins: 40, mass: 99 },
};
// motif: played anywhere on the piano, in any octave. Their first notes are famous for a reason
export const SKILLS = [
  { id: "beethoven", name: "Knocks of Fate", by: "Beethoven", motif: [67, 67, 67, 63], names: ["G", "G", "G", "E♭"], tune: "Symphony No. 5", cd: 34, mana: 0, says: "Four knocks shake every creature on the square" },
  { id: "mozart", name: "A Little Night Music", by: "Mozart", motif: [67, 62, 67, 71, 74], names: ["G", "D", "G", "B", "D"], tune: "Eine kleine Nachtmusik", cd: 38, mana: 0, says: "A golden star heals the three of you and burns the rest" },
  { id: "storm", name: "Bells of Moscow", by: "Yours", motif: [69, 68, 61], names: ["A", "G♯", "C♯"], tune: "Rachmaninoff, Prelude in C♯ minor", cd: 12, mana: 11, says: "Lightning leaps from creature to creature" },
  { id: "fire", name: "Toccata of Fire", by: "Yours", motif: [69, 67, 69], names: ["A", "G", "A"], tune: "Bach, Toccata in D minor", cd: 15, mana: 13, says: "Rings of fire run out from your feet" },
  { id: "dome", name: "Shelter in C", by: "Yours", motif: [60, 67, 72], names: ["C", "G", "C"], tune: "an open fifth and an octave", cd: 17, mana: 9, says: "Nothing reaches you under the dome" },
];
// who comes, and when. At most `at` at once; the next wave waits until `left` of the last one are still standing
const W = (say, foes, o = {}) => ({ say, foes, at: 5, left: 0, ...o });
export const WAVES = [
  [W("A mouse in the vines", { mouse: 1 }, { teach: "note" }), W("And its cousins", { mouse: 4 }, { at: 3, teach: "cards" }), W("The whole nest", { mouse: 7 }, { teach: "fate" }), W("Something rolls", { hedgehog: 1, mouse: 3 }, { left: 1, teach: "lane" }), W("Two of them", { hedgehog: 2, mouse: 4 })],
  [W("A flute in the dark", { archer: 1, mouse: 4 }, { left: 1, teach: "star" }), W("They roll in pairs", { hedgehog: 2, mouse: 4 }, { left: 1 }), W("The serenade", { archer: 2, hedgehog: 1, mouse: 4 }, { left: 1 }), W("The court is full", { hedgehog: 2, mouse: 6 }, { left: 1 }), W("Until the bell rings", { archer: 2, hedgehog: 2, mouse: 4 })],
  [W("Bats from the belfry", { bat: 5 }, { left: 1 }), W("Somebody very heavy", { mummy: 1, bat: 4 }, { left: 1, teach: "dome" }), W("The bone fiddler calls", { skeleton: 1, hedgehog: 1, bat: 3 }, { left: 1 }), W("The box at the Opera", { ghost: 2, mouse: 4 }, { left: 1 }), W("All the dead of St. Marx", { mummy: 1, skeleton: 1, ghost: 1, bat: 4 })],
  [W("The Silent Conductor", { conductor: 1 }, { boss: true })],
];
export const ARENA = { x: -34, z: -58.6, r: 9.6 };
const sx = (a, b) => (a.x - b.x - a.z + b.z) * R2, sy = (a, b) => (a.x - b.x + a.z - b.z) * R2;      // right and down on the screen, in metres

export class Game {
  constructor({ cards, seed = 1, pace = 1, hard = 1, area = 0, most = 5 }) {
    this.most = most;                                        // cards open at once
    this.cards = cards; this.rnd = maker(seed); this.pace0 = pace; this.hard0 = hard; this.mercy = 0; /* each fall in a room makes its next try a little kinder */ this.t = 0; this.id = 1; this.ev = [];
    this.gates = PASSAGES.map(() => false); this.hero = { id: "hero", kind: "wizard", x: 0, z: 0, vx: 0, vz: 0, yaw: -PI / 2, r: 0.42, hp: 100, maxHp: 100, mana: 30, maxMana: 30, walk: 0, speed: 4.5, hurt: 0, safe: 0, push: { x: 0, z: 0 }, joy: 0 };
    this.ghosts = ["beethoven", "mozart"].map((who, i) => ({ id: who, kind: who, who, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, r: 0.36, hp: 60, maxHp: 60, cd: 2 + i * 1.3, cast: 0, down: 0, hurt: 0, seed: i * 3 + 1, side: i ? 1 : -1, push: { x: 0, z: 0 } }));
    this.foes = []; this.bolts = []; this.shots = []; this.zones = []; this.coins = []; this.tasks = []; this.fields = []; this.move = { x: 0, z: 0 }; this.goal = null; this.hist = []; this.down = new Set(); this.cool = Object.fromEntries(SKILLS.map((s) => [s.id, 0])); this.cool.mozart = 6;
    this.stat = { right: 0, wrong: 0, streak: 0, best: 0, kills: 0, coins: 0, phrases: 0, clean: 0, time: 0, falls: 0, casts: {} }; this.flow = new Uint16Array(GW * GH); this.goalFlow = null; this.flowT = 0; this.state = "play"; this.target = null; this.walked = 0; this.boss = null; this.star = null; this.dome = null; this.fires = []; this.lull = 0; this.owe = [];
    this.enterAt(area);
  }
  // how quickly they come, and what they can take: kinder after a fall, and while he is nearly down
  get pace() { const h = this.hero; return this.pace0 * (1 - 0.1 * this.mercy) * (h.hp < 40 ? 0.82 : 1); }
  set pace(v) { this.pace0 = v; }
  get hard() { return this.hard0 * (1 - 0.09 * this.mercy); }
  emit(type, o = {}) { this.ev.push({ type, ...o }); }
  drain() { const e = this.ev; this.ev = []; return e; }
  after(t, f) { this.tasks.push({ t, f }); }
  party() { return [this.hero, ...this.ghosts.filter((g) => !g.down)]; }

  /* ------------------------------------------------------------------------------------- from room to room -- */
  enterAt(i) { const s = AREAS[i].start, h = this.hero; if (i !== this.area) this.mercy = 0; this.area = i; this.room = null; this.gates = PASSAGES.map((_, k) => k < i - 1); h.x = s.x; h.z = s.z; h.vx = h.vz = 0; h.yaw = i === 1 || i === 3 ? -PI / 2 : i === 2 ? PI : -PI / 2; this.ghosts.forEach((g) => { g.x = h.x + g.side * 1.1 + 0.6; g.z = h.z + 1.2; settle(g, g.r, this.gates); }); this.begin(i); }
  begin(i) { if (this.area !== i) this.mercy = 0; this.area = i; this.room = { i, wave: -1, t: 0, state: i === 0 ? "walk" : "wait", queue: [], live: 0 }; if (i > 0) this.gates[i - 1] = false; this.emit("area", { i, name: AREAS[i].name, line: AREAS[i].line }); if (i === 0) this.emit("teach", { what: "walk" }); }
  retry() { const i = this.room ? this.room.i : this.area, h = this.hero; this.foes.length = this.bolts.length = this.shots.length = this.zones.length = this.tasks.length = this.fires.length = 0; this.star = this.dome = this.boss = null; this.target = null; this.goal = null; h.hp = h.maxHp; h.mana = h.maxMana; h.safe = 2; h.fall = 0; h.push = { x: 0, z: 0 }; for (const g of this.ghosts) { g.hp = g.maxHp; g.down = 0; } for (const s of SKILLS) this.cool[s.id] = 0; this.state = "play"; this.emit("retry"); this.enterAt(i); }
  director(dt) {
    const Rm = this.room, h = this.hero; if (!Rm) return; Rm.t += dt;
    if (Rm.state === "clear") { const n = PASSAGES[Rm.i], a = areaAt(h.x, h.z); if (n && a === n.to && passageAt(h.x, h.z) < 0) { const g = n.gate, d = g.along === "x" ? Math.abs(h.z - g.z) : Math.abs(h.x - g.x); if (d > 4.4) this.begin(n.to); } return; }
    if (Rm.state === "walk") { if (this.walked > 3.2 || Rm.t > 14) { Rm.state = "wait"; Rm.t = 0.6; } return; }
    if (Rm.state === "wait") { if (Rm.t > 1.5 && (Rm.i < 3 || Math.hypot(h.x - ARENA.x, h.z - ARENA.z) < 8.6)) this.nextWave(); return; }
    // the wave: its creatures arrive a few at a time
    const w = WAVES[Rm.i][Rm.wave]; Rm.next -= dt; const live = this.foes.length;
    if (Rm.queue.length && live < w.at && Rm.next <= 0) { const k = Rm.queue.shift(); this.spawn(k); Rm.next = 0.55; }
    if (!Rm.queue.length && live <= (Rm.wave < WAVES[Rm.i].length - 1 ? w.left : 0)) { Rm.calm += dt; if (Rm.calm > 0.9) { if (Rm.wave < WAVES[Rm.i].length - 1) { h.hp = Math.min(h.maxHp, h.hp + 8); this.nextWave(); } else this.clearRoom(); } } else Rm.calm = 0;
  }
  nextWave() { const Rm = this.room; Rm.wave++; Rm.state = "fight"; Rm.calm = 0; Rm.next = 0.1; const w = WAVES[Rm.i][Rm.wave]; Rm.queue = []; const left = { ...w.foes }; while (Object.values(left).some((n) => n > 0)) for (const k of Object.keys(left)) if (left[k]-- > 0) Rm.queue.push(k); this.emit("wave", { i: Rm.wave, of: WAVES[Rm.i].length, say: w.say, boss: !!w.boss }); if (w.teach) this.emit("teach", { what: w.teach }); }
  clearRoom() { const Rm = this.room, h = this.hero; if (Rm.state === "clear") return; Rm.state = "clear"; this.zones.length = this.shots.length = 0; for (const c of this.coins) c.fly = true; if (Rm.i < PASSAGES.length) { this.after(0.7, () => { this.gates[Rm.i] = true; this.emit("gate", { i: Rm.i }); this.refresh(); }); h.hp = Math.min(h.maxHp, h.hp + 55); h.mana = h.maxMana; for (const g of this.ghosts) { g.hp = g.maxHp; g.down = 0; } h.joy = 1.6; this.emit("clear", { i: Rm.i }); } }
  refresh() { this.flowT = 0; }

  /* ---------------------------------------------------------------------------------------------- creatures -- */
  place(kind) {                                              // somewhere he can see it arrive: not on top of him, not far off
    const h = this.hero, A = AREAS[this.room.i]; if (kind === "conductor") return { x: ARENA.x, z: ARENA.z - 2 };
    let best = null, bs = -1e9; for (let k = 0; k < 60; k++) { const q = A.rects[Math.floor(this.rnd() * A.rects.length)], x = lerp(q.x0 + 0.9, q.x1 - 0.9, this.rnd()), z = lerp(q.z0 + 0.9, q.z1 - 0.9, this.rnd()), c = cellOf(x, z); if (!free(c, this.gates) || this.flow[c] === 65535) continue; const d = Math.hypot(x - h.x, z - h.z), X = Math.abs(sx({ x, z }, h)), Y = sy({ x, z }, h); let s = -Math.abs(d - 7.2) - (X > 8 ? (X - 8) * 2 : 0) - (Y > 4.6 ? (Y - 4.6) * 2 : 0) - (Y < -7 ? (-7 - Y) * 2 : 0) - (d < 5 ? 9 : 0); for (const f of this.foes) if (Math.hypot(f.x - x, f.z - z) < 2.2) s -= 3; s += this.rnd() * 1.5; if (s > bs) { bs = s; best = { x, z }; } }
    return best || { x: A.start.x, z: A.start.z };
  }
  spawn(kind, at, o = {}) {
    const K = FOES[kind], p = at || this.place(kind), f = { id: this.id++, kind, K, x: p.x, z: p.z, vx: 0, vz: 0, yaw: 0, r: K.r, hp: K.hp * this.hard, maxHp: K.hp * this.hard, age: 0, walk: this.rnd() * 6, seed: this.rnd() * 9, state: "born", t: 0, cd: 0.9 + this.rnd() * 1.4, wind: 0, strike: 0, hurt: 0, flash: 0, stun: 0, burn: 0, squash: 0, push: { x: 0, z: 0 }, card: null, open: false, bias: this.rnd() * TAU, ...o };
    f.yaw = Math.atan2(this.hero.z - f.z, this.hero.x - f.x); this.deal(f); this.foes.push(f); if (kind === "conductor") { this.boss = f; f.phase = 1; f.beat = 0; f.pose = { state: "enter", doing: null, holding: 0, beat: 0, beatK: 0 }; f.state = "enter"; f.plan = []; f.boss = f.pose; } this.emit("spawn", { foe: f }); return f;
  }
  // its next music: not the phrase it had, and not one that starts as an open card does, when there is a choice
  deal(f) {
    const T = this.cards.tiers[f.K.tier], firsts = new Set(this.foes.filter((o) => o !== f && o.open && o.card).map((o) => o.card.p.notes[o.card.p.chords[0][0]])); let pick = null, bs = -1;
    for (const id of T) { const p = this.cards.phrases[id]; let s = this.rnd(); if (f.card && f.card.p === p) s -= 2; if (firsts.has(p.notes[p.chords[0][0]])) s -= 0.8; if (this.foes.some((o) => o !== f && o.card && o.card.p === p)) s -= 0.6; if (s > bs || !pick) { bs = s; pick = p; } }
    f.card = { p: pick, chord: 0, got: [], done: pick.notes.map(() => false), slip: 0, born: this.t };
  }
  power(p) { return 15 + 2.1 * p.chords.length; }
  hurtFoe(f, dmg, o = {}) {
    if (f.hp <= 0 || f.gone) return; if (f.kind === "conductor") { if (f.state === "enter" || f.state === "turn") { this.emit("shrug", { foe: f }); return; } if (f.open2 > 0) dmg *= 1.4; const floor = f.phase === 1 ? f.maxHp * 0.66 : f.phase === 2 ? f.maxHp * 0.33 : 0; if (f.hp - dmg <= floor && f.phase < 3) { f.hp = floor; this.emit("hit", { foe: f, dmg, big: true, by: o.by }); this.bossTurn(f); return; } }
    // the ghosts leave him what he is playing for
    if (o.by === "ghost" && f.card && f.card.chord > 0 && f.hp - dmg < 1) dmg = Math.max(0, f.hp - 1);
    f.hp -= dmg; f.hurt = 1; f.flash = 1; f.squash = o.big ? 1 : 0.5; if (o.push) { const m = f.K.mass; f.push.x += (o.push.x * (o.force || 3)) / m; f.push.z += (o.push.z * (o.force || 3)) / m; } if (o.stun && f.kind !== "conductor") { f.stun = Math.max(f.stun, o.stun); this.cancel(f); } if (o.burn) f.burn = Math.max(f.burn, o.burn);
    this.emit("hit", { foe: f, dmg, big: !!o.big, by: o.by, dir: o.push }); if (f.hp <= 0) this.kill(f, o);
  }
  cancel(f) { if (f.state === "wind" || f.state === "act") { f.state = "rest"; f.t = 0; f.cd = 1.2; f.wind = 0; f.rolling = false; this.zones = this.zones.filter((z) => z.foe !== f.id); } }
  kill(f, o = {}) {
    f.hp = 0; this.zones = this.zones.filter((z) => z.foe !== f.id); this.foes = this.foes.filter((x) => x !== f); if (this.target === f) this.target = null; this.stat.kills++; const d = o.push || { x: Math.cos(f.yaw + PI), z: Math.sin(f.yaw + PI) }; this.emit("die", { foe: f, dir: d, by: o.by }); this.hero.mana = Math.min(this.hero.maxMana, this.hero.mana + 1.5);
    for (let i = 0; i < f.K.coins; i++) { const a = this.rnd() * TAU, v = 1 + this.rnd() * 2.2; this.coins.push({ id: this.id++, x: f.x, z: f.z, y: 0.6, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 3 + this.rnd() * 2, t: -this.rnd() * 0.25, fly: false, big: i % 7 === 6 }); }
    if (f.kind === "conductor") { this.boss = null; for (const q of [...this.foes]) this.kill(q, {}); this.zones.length = this.shots.length = 0; this.state = "ending"; for (const c of this.coins) c.fly = true; this.hero.joy = 99; this.emit("bossdown", { foe: f }); this.after(4.2, () => { this.state = "won"; this.emit("won"); }); }
  }
  // the warnings on the stones. who stands in one when its time is up is struck
  warn(f, shape, o) { const z = { id: this.id++, shape, t: 0, foe: f.id, hit: f.K.hit, ...o }; this.zones.push(z); this.emit("warn", { zone: z }); return z; }
  inside(z, p, pad = 0.25) { const dx = p.x - z.x, dz = p.z - z.z; if (z.shape === "circle") return Math.hypot(dx, dz) < z.r + pad * 0.4; const c = Math.cos(z.yaw), s = Math.sin(z.yaw), a = dx * c + dz * s, b = -dx * s + dz * c; if (z.shape === "lane") return a > -0.2 && a < z.len + pad && Math.abs(b) < z.w / 2 + pad; return Math.hypot(a, b) < z.r + pad && Math.abs(Math.atan2(b, a)) < z.arc + 0.06; }
  sheltered(p) { return this.dome && Math.hypot(p.x - this.dome.x, p.z - this.dome.z) < this.dome.r; }
  hurtParty(p, dmg, from) {
    if (this.state !== "play" || p.safe > 0 || p.down) return false; if (this.sheltered(p)) { this.emit("block", { x: p.x, z: p.z, from }); return false; }
    dmg = Math.max(1, Math.round(dmg * (p === this.hero ? (1 - 0.13 * this.mercy) * (p.hp < 30 ? 0.75 : 1) : 1.1))); p.hp -= dmg; p.hurt = 1; p.safe = p === this.hero ? 1.1 : 0.6; if (from) { const d = Math.hypot(p.x - from.x, p.z - from.z) || 1; p.push.x += ((p.x - from.x) / d) * 3.4; p.push.z += ((p.z - from.z) / d) * 3.4; }
    this.emit("hurt", { who: p.id, dmg, x: p.x, z: p.z }); if (p.hp <= 0) { p.hp = 0; if (p === this.hero) { this.state = "lost"; this.stat.falls++; this.mercy = Math.min(5, this.mercy + 1); this.foes.forEach((f) => this.cancel(f)); this.zones.length = 0; this.emit("lost"); } else { p.down = 11; this.emit("ghostdown", { who: p.id, x: p.x, z: p.z }); } } return true;
  }

  steer(f, tx, tz, speed, dt, o = {}) {                      // toward a point, round the walls, not through each other
    let dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz) || 1; const see = f.K?.air || clear(f.x, f.z, tx, tz, this.gates, 0.25); if (!see && o.field) { const q = downhill(o.field, f.x, f.z, this.gates); if (q) { dx = q.x; dz = q.z; d = 1; } } let ux = dx / d, uz = dz / d;
    for (const g of this.foes) { if (g === f) continue; const a = f.x - g.x, b = f.z - g.z, q = Math.hypot(a, b) || 0.01, m = f.r + g.r + 0.55; if (q < m) { const k = ((m - q) / m) * 1.7; ux += (a / q) * k; uz += (b / q) * k; } }
    const l = Math.hypot(ux, uz) || 1, v = speed * Math.min(1, l); f.vx += ((ux / l) * v - f.vx) * Math.min(1, dt * 6); f.vz += ((uz / l) * v - f.vz) * Math.min(1, dt * 6);
  }
  advance(p, dt) {
    const out = wayOut(p.x, p.z, p.stray); p.stray = !!out;
    if (out) { const d = Math.hypot(out.x - p.x, out.z - p.z) || 1, m = Math.min(d, dt * 5 + 0.02); p.x += ((out.x - p.x) / d) * m; p.z += ((out.z - p.z) / d) * m; } else { p.x += (p.vx + p.push.x) * dt; p.z += (p.vz + p.push.z) * dt; settle(p, p.r, this.gates); }
    const k = Math.exp(-dt * 5.5); p.push.x *= k; p.push.z *= k; p.walk += Math.hypot(p.vx, p.vz) * dt * 3.1;
  }

  stepFoe(f, dt) {
    f.age += dt; f.t += dt; f.hurt = Math.max(0, f.hurt - dt * 5); f.flash = Math.max(0, f.flash - dt * 7); f.squash = Math.max(0, f.squash - dt * 5); f.strike = Math.max(0, f.strike - dt * 3.5); if (f.burn > 0) { f.burn -= dt; f.hot = (f.hot || 0) + dt; if (f.hot > 0.5) { f.hot = 0; this.hurtFoe(f, 2, { by: "fire" }); if (f.hp <= 0) return; } }
    if (f.kind === "conductor") return this.stepBoss(f, dt);
    const h = this.hero, K = f.K, P = this.pace; f.vx *= 0.999;
    if (f.stun > 0) { f.stun -= dt; f.vx *= 0.8; f.vz *= 0.8; this.advance(f, dt); return; }
    // whom it is after: him, or a ghost who stands much nearer
    let who = h; if (f.seed > 6) for (const g of this.ghosts) if (!g.down && dist(f, g) < dist(f, h) * 0.62) who = g;
    const d = dist(f, who), ang = Math.atan2(who.z - f.z, who.x - f.x); f.cd -= dt * P;
    if (f.state === "born") { if (f.t > 0.65) { f.state = "walk"; f.t = 0; } }
    else if (f.state === "walk") {
      f.yaw += turn(f.yaw, ang) * Math.min(1, dt * 6); const see = clear(f.x, f.z, who.x, who.z, this.gates, 0.2); let sp = K.speed * P;
      if (this.dome && Math.hypot(f.x - this.dome.x, f.z - this.dome.z) < this.dome.r + 1 && !K.keep) { const a = Math.atan2(f.z - this.dome.z, f.x - this.dome.x) + 0.5; this.steer(f, this.dome.x + Math.cos(a) * (this.dome.r + 1.6), this.dome.z + Math.sin(a) * (this.dome.r + 1.6), sp, dt); }
      else if (K.keep) { if (d < K.keep - 0.8) this.steer(f, f.x + (f.x - who.x), f.z + (f.z - who.z), sp * 0.9, dt); else if (d > K.keep + 1.4 || !see) this.steer(f, who.x, who.z, sp, dt, { field: this.flow }); else { const a = ang + PI / 2; this.steer(f, f.x + Math.cos(a) * Math.sin(this.t * 0.5 + f.seed) * 2, f.z + Math.sin(a) * Math.sin(this.t * 0.5 + f.seed) * 2, sp * 0.4, dt); } }
      else if (d > (f.kind === "hedgehog" ? 4.4 : K.near * 0.82) || !see) { const ring = f.kind === "mouse" || f.kind === "bat" ? 1 : 0, a = ang + PI + Math.sin(f.bias) * 1.1 * ring; const gx = who.x + Math.cos(a) * ring * Math.min(1, d * 0.25), gz = who.z + Math.sin(a) * ring * Math.min(1, d * 0.25); if (f.cd > 0.6 && d < 3.4 && ring) this.steer(f, who.x + Math.cos(f.bias + this.t * 0.35) * 2.9, who.z + Math.sin(f.bias + this.t * 0.35) * 2.9, sp * 0.8, dt); else this.steer(f, gx, gz, sp, dt, { field: this.flow }); }
      else { f.vx *= 0.86; f.vz *= 0.86; }
      const busy = this.foes.filter((o) => o !== f && (o.state === "wind" || o.state === "act")).length, most = h.hp < 35 ? 1 : this.room.i === 0 ? (this.room.wave > 2 ? 2 : 1) : this.room.i === 2 ? 3 : 2;
      if (f.cd <= 0 && see && d < K.near && busy < most && this.state === "play" && Math.abs(sx(f, h)) < 9.5 && this.lull <= 0) this.windUp(f, who, ang);
    } else if (f.state === "wind") {
      f.vx *= 0.8; f.vz *= 0.8; f.wind = clamp(f.t / f.windT); if (f.kind === "skeleton") f.casting = f.wind; if (f.t >= f.windT) { f.wind = 0; f.casting = 0; f.strike = 1; f.state = "act"; f.t = 0; this.act(f); }
    } else if (f.state === "act") {
      if (f.kind === "hedgehog") { f.rolling = true; f.rollA = (f.rollA || 0) + dt * 17; f.vx = Math.cos(f.yaw) * 9; f.vz = Math.sin(f.yaw) * 9; for (const p of this.party()) if (dist(p, f) < f.r + p.r + 0.12 && !f.bit?.includes(p.id)) { (f.bit ||= []).push(p.id); this.hurtParty(p, K.hit, f); } const x = f.x, z = f.z; this.advance(f, dt); const went = Math.hypot(f.x - x, f.z - z); f.gone2 = (f.gone2 || 0) + 9 * dt; if (f.gone2 > f.far || went < 9 * dt * 0.3 || (this.dome && Math.hypot(f.x - this.dome.x, f.z - this.dome.z) < this.dome.r + 0.4)) { f.rolling = false; f.gone2 = 0; f.bit = null; f.state = "rest"; f.t = 0; f.cd = K.rest; f.dizzy = 1.3; f.vx = f.vz = 0; this.emit("bump", { x: f.x, z: f.z }); } return; }
      if (f.kind === "bat") { f.dive = Math.max(0, 1 - f.t * 2.4); }
      if (f.t > 0.45) { f.state = "rest"; f.t = 0; f.cd = K.rest * (0.85 + this.rnd() * 0.5); f.dive = 0; }
    } else if (f.state === "rest") { f.dizzy = Math.max(0, (f.dizzy || 0) - dt); f.vx *= 0.85; f.vz *= 0.85; if (f.t > (f.kind === "hedgehog" ? 1.3 : 0.7)) { f.state = "walk"; f.t = 0; if (f.kind === "ghost" && this.rnd() < 0.9) this.blink(f); } }
    this.advance(f, dt);
    if (this.dome) { const a = f.x - this.dome.x, b = f.z - this.dome.z, q = Math.hypot(a, b) || 0.01, m = this.dome.r + f.r; if (q < m) { f.x = this.dome.x + (a / q) * m; f.z = this.dome.z + (b / q) * m; } }
  }
  windUp(f, who, ang) {
    const K = f.K; f.state = "wind"; f.t = 0; f.windT = K.wind / Math.sqrt(this.pace); f.yaw = ang; const T = f.windT;
    if (f.kind === "mouse") this.warn(f, "cone", { x: f.x, z: f.z, yaw: ang, r: 1.9, arc: 0.62, T });
    else if (f.kind === "bat") { f.aim = { x: who.x, z: who.z }; this.warn(f, "circle", { x: who.x, z: who.z, r: 1.05, T }); }
    else if (f.kind === "hedgehog") { f.far = Math.min(9, dist(f, who) + 3.2); this.warn(f, "lane", { x: f.x, z: f.z, yaw: ang, len: f.far, w: 1.2, T, hit: 0 }); }
    else if (f.kind === "archer") { this.warn(f, "lane", { x: f.x, z: f.z, yaw: ang, len: 12, w: 0.62, T, hit: 0 }); }
    else if (f.kind === "ghost") this.warn(f, "cone", { x: f.x, z: f.z, yaw: ang, r: 4.2, arc: 0.48, T });
    else if (f.kind === "mummy") this.warn(f, "circle", { x: f.x + Math.cos(ang) * 1.3, z: f.z + Math.sin(ang) * 1.3, r: 2.7, T });
    else if (f.kind === "skeleton") this.emit("call", { foe: f, T });
  }
  act(f) {
    if (f.kind === "archer") { this.shots.push({ id: this.id++, x: f.x + Math.cos(f.yaw) * 0.6, z: f.z + Math.sin(f.yaw) * 0.6, vx: Math.cos(f.yaw) * 10, vz: Math.sin(f.yaw) * 10, t: 0, life: 1.25, hit: f.K.hit, from: { x: f.x, z: f.z } }); this.emit("shoot", { foe: f }); }
    else if (f.kind === "bat") { if (f.aim) { f.x = lerp(f.x, f.aim.x, 0.8); f.z = lerp(f.z, f.aim.z, 0.8); f.dive = 1; } }
    else if (f.kind === "skeleton") { const n = this.foes.filter((o) => o.kind === "bat").length; if (n < 3) for (let i = 0; i < 2 - (n > 1 ? 1 : 0); i++) { const a = this.rnd() * TAU, p = { x: f.x + Math.cos(a) * 1.6, z: f.z + Math.sin(a) * 1.6 }; if (free(cellOf(p.x, p.z), this.gates)) this.spawn("bat", p, { called: true }); } this.emit("called", { foe: f }); }
  }
  blink(f) { const h = this.hero; for (let k = 0; k < 14; k++) { const a = this.rnd() * TAU, r = 2.6 + this.rnd() * 1.6, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (free(cellOf(x, z), this.gates) && clear(x, z, h.x, h.z, this.gates) && !this.sheltered({ x, z })) { this.emit("blink", { foe: f, x0: f.x, z0: f.z, x1: x, z1: z }); f.x = x; f.z = z; f.yaw = a + PI; f.cd = Math.min(f.cd, 1.4); f.age = 0.12; return; } } }

  /* --------------------------------------------------------------------------------- the Silent Conductor -- */
  bossTurn(f) { f.phase++; f.state = "turn"; f.t = 0; f.plan = []; f.wind = 0; f.open2 = 0; this.zones = this.zones.filter((z) => z.foe !== f.id); this.deal(f); f.pose.holding = 2.4; f.pose.doing = null; const h = this.hero, d = Math.hypot(h.x - f.x, h.z - f.z) || 1; if (d < 8) { h.push.x += ((h.x - f.x) / d) * 11; h.push.z += ((h.z - f.z) / d) * 11; } this.emit("phase", { n: f.phase, foe: f }); }
  stepBoss(f, dt) {
    const h = this.hero, B = f.pose, P = this.pace, hurry = [1, 1.08, 1.2][f.phase - 1]; f.beat = (f.beat || 0) + dt * (1.4 + f.phase * 0.25); B.beat = Math.floor(f.beat); B.beatK = f.beat % 1; B.holding = Math.max(0, B.holding - dt); f.rage = (f.phase - 1) / 2; f.open2 = Math.max(0, (f.open2 || 0) - dt);
    const ang = Math.atan2(h.z - f.z, h.x - f.x); if (f.state !== "wind") f.yaw += turn(f.yaw, ang) * Math.min(1, dt * 3);
    if (f.state === "enter") { if (f.t > 3.4) { f.state = "walk"; f.t = 0; B.state = "fight"; f.cd = 1.4; this.emit("bossready", { foe: f }); } return; }
    if (f.state === "turn") { if (f.t > 2.6) { f.state = "walk"; f.t = 0; f.cd = 0.6; const n = f.phase === 2 ? ["bat", "mouse", "mouse"] : ["skeleton", "bat", "bat"]; for (const k of n) this.spawn(k, null, { called: true }); } return; }
    if (f.state === "walk") {                                // he drifts to where he can see him, never out of his ring
      const d = dist(f, h); let gx = f.x, gz = f.z; if (d > 6.6 || d < 3.4) { const k = d > 6.6 ? 5 : 4.8; gx = h.x - Math.cos(ang) * k; gz = h.z - Math.sin(ang) * k; } const q = Math.hypot(gx - ARENA.x, gz - ARENA.z); const far = Math.hypot(h.x - ARENA.x, h.z - ARENA.z) > 9 ? 8.6 : 6.2; if (q > far) { gx = ARENA.x + ((gx - ARENA.x) / q) * far; gz = ARENA.z + ((gz - ARENA.z) / q) * far; } this.steer(f, gx, gz, Math.hypot(gx - f.x, gz - f.z) > 0.4 && f.open2 <= 0 ? f.K.speed : 0, dt); this.advance(f, dt);
      f.cd -= dt * P * hurry; if (f.cd <= 0 && this.state === "play") { if (!f.plan.length) f.plan = [["beat", "circles", "beat", "hold"], ["cones", "circles", "call", "beat", "hold"], ["cross", "circles", "cones", "hold", "call", "beat"]][f.phase - 1].slice(); this.bossMove(f, f.plan.shift()); }
    } else if (f.state === "wind") { f.vx = f.vz = 0; f.wind = clamp(f.t / f.windT); if (f.t >= f.windT) { f.state = "walk"; f.t = 0; f.wind = 0; f.strike = 1; B.doing = null; f.cd = f.rest; f.open2 = f.rest * 0.85; this.emit("open", { foe: f, T: f.open2 }); } }
  }
  bossMove(f, what) {
    const h = this.hero, B = f.pose, ph = f.phase, a0 = Math.atan2(h.z - f.z, h.x - f.x), P = Math.sqrt(this.pace); f.state = "wind"; f.t = 0; f.rest = [3.4, 3.0, 2.6][ph - 1] / P; let T = 1.5 / P; this.emit("bossmove", { what, foe: f });
    if (what === "beat") { const n = 4; for (let i = 0; i < n; i++) this.warn(f, "lane", { x: f.x, z: f.z, yaw: a0 + (i * TAU) / n, len: 15, w: 1.9, T: T + i * 0.42, hit: 15, from: f, beat: i }); T += (n - 1) * 0.42; f.yaw = a0; }
    else if (what === "cross") { for (let i = 0; i < 8; i++) this.warn(f, "lane", { x: f.x, z: f.z, yaw: a0 + (i * TAU) / 8, len: 15, w: 1.5, T: T + (i % 2) * 1.05, hit: 15, from: f, beat: i % 2 }); T += 1.05; }
    else if (what === "circles") { const n = 3 + ph * 2; for (let i = 0; i < n; i++) { const who = i % 3 === 2 ? this.ghosts[i % 2] : h, r = i === 0 ? 0 : 0.6 + this.rnd() * 2.6, a = this.rnd() * TAU; let x = who.x + Math.cos(a) * r, z = who.z + Math.sin(a) * r; const q = Math.hypot(x - ARENA.x, z - ARENA.z); if (q > ARENA.r) { x = ARENA.x + ((x - ARENA.x) / q) * ARENA.r; z = ARENA.z + ((z - ARENA.z) / q) * ARENA.r; } this.warn(f, "circle", { x, z, r: 1.55, T: T + i * 0.34, hit: 13, note: true }); } T += (n - 1) * 0.34; }
    else if (what === "cones") { for (const k of [-1, 0, 1]) this.warn(f, "cone", { x: f.x, z: f.z, yaw: a0 + k * 0.95, r: 12, arc: 0.28, T: T + 0.25 + Math.abs(k) * 0.35, hit: 16, from: f }); T += 0.6; }
    else if (what === "hold") { T = 2.6 / P; this.warn(f, "circle", { x: f.x, z: f.z, r: 5.6, T, hit: 24, from: f, big: true }); B.holding = T; f.rest += 1.4; }
    else if (what === "call") { B.doing = "horde"; T = 1.4; this.after(1.2, () => { if (this.boss === f) for (const k of ph === 2 ? ["mouse", "bat"] : ["bat", "mouse", "hedgehog"]) if (this.foes.length < 5) this.spawn(k, null, { called: true }); }); f.rest = 1.2; }
    f.windT = T;
  }

  /* --------------------------------------------------------------------------------------------- his piano -- */
  openCards() {
    const h = this.hero; for (const f of this.foes) { const X = Math.abs(sx(f, h)), Y = sy(f, h), k = f.open ? 1.22 : 1; f.sees = f.state !== "born" && !f.gone && X < 8.6 * k && Y > -7.6 * k && Y < 5.4 * k; if (f.kind === "conductor") f.sees = f.state !== "enter" && f.state !== "turn" && X < 11.5 && Y > -9.5 && Y < 7; if (f.open && !f.sees) { f.open = false; if (this.target === f) this.target = null; } }
    let n = this.foes.filter((f) => f.open).length; if (n < this.most) for (const f of this.foes.filter((o) => !o.open && o.sees).sort((a, b) => dist(a, h) - dist(b, h))) { if (n++ >= this.most) break; f.open = true; const used = new Set(this.foes.filter((o) => o.open && o !== f).map((o) => o.hue)); f.hue = [0, 1, 2, 3, 4].find((i) => !used.has(i)) ?? 0; f.card.born = this.t; this.emit("card", { foe: f }); }
  }
  wants(c) { return (c.p.chords[c.chord] || []).filter((i) => !c.got.includes(i)); }
  // the notes of every motif he is part way through: how many of it the last keys have been
  motif(S) { const H = this.hist, n = S.motif.length; for (let k = Math.min(n, H.length); k > 0; k--) { let ok = true; const off = H[H.length - k].p - S.motif[0]; if (off % 12) continue; for (let i = 0; i < k && ok; i++) if (H[H.length - k + i].p - S.motif[i] !== off) ok = false; if (ok) return k; } return 0; }
  note(p) {
    if (this.state !== "play") return "free"; this.hist.push({ p, t: this.t }); if (this.hist.length > 8) this.hist.shift(); let cast = null, going = false, begins = false;
    for (const S of SKILLS) { const k = this.motif(S); if (k === S.motif.length) { if (this.ready(S)) cast = S; } else if (k >= 1 && this.ready(S)) { if (k > 1) going = true; else begins = true; } }
    // a note that begins a motif is only a slip if the motif does not go on
    if (this.maybe) { if (!cast && !going) { this.maybe.card.slip++; this.stat.wrong++; } this.maybe = null; }
    const open = this.foes.filter((f) => f.open && f.hp > 0 && !f.spent), h = this.hero; open.sort((a, b) => (a === this.target ? -1 : b === this.target ? 1 : b.card.chord - a.card.chord || dist(a, h) - dist(b, h)));
    let got = null; for (const f of open) { const i = this.wants(f.card).find((q) => f.card.p.notes[q] === p); if (i != null) { got = { f, i }; break; } }
    if (got) this.strike(got.f, got.i); else if (!cast && !going && begins && open.length) { this.maybe = this.target || open[0]; this.emit("loose", { p }); } else if (!cast && !going && open.length) { const T = this.target || open[0]; T.card.slip++; this.stat.wrong++; this.stat.streak = 0; this.emit("wrong", { p, foe: T }); } else if (!cast) this.emit("loose", { p });
    if (cast) { this.hist.length = 0; this.cast(cast.id, "motif"); return "cast"; } return got ? "right" : "other";
  }
  strike(f, i) {
    const c = f.card, p = c.p; this.target = f; c.got.push(i); c.done[i] = true; this.stat.right++; this.stat.streak++; this.stat.best = Math.max(this.stat.best, this.stat.streak); const full = !this.wants(c).length; if (full) { c.chord++; c.got = []; } const last = c.chord >= p.chords.length, n = p.notes.length, pow = this.power(p) * (1 + Math.min(0.3, this.stat.streak * 0.01)), h = this.hero;
    h.cast = 1; h.look = Math.atan2(f.z - h.z, f.x - h.x); h.lookT = 0.9; const d = dist(f, h), T = 0.13 + d * 0.017; let dmg = (pow * 0.55) / n; if (last) dmg += pow * 0.45 * (c.slip ? 1 : 1.18);
    this.bolts.push({ id: this.id++, foe: f, t: 0, T: T + (last ? 0.05 : 0), x0: h.x, z0: h.z, dmg, last, pitch: p.notes[i], clean: !c.slip, side: this.rnd() - 0.5 }); this.emit("play", { foe: f, i, last, pitch: p.notes[i], clean: !c.slip });
    if (last) { this.stat.phrases++; if (!c.slip) this.stat.clean++; h.hp = Math.min(h.maxHp, h.hp + (c.slip ? 1 : 2)); h.mana = Math.min(h.maxMana, h.mana + (c.slip ? 1.5 : 3)); f.spent = true; }
  }
  ready(S) { return this.cool[S.id] <= 0 && this.hero.mana >= S.mana; }
  cast(id, how = "button") {
    const S = SKILLS.find((s) => s.id === id), h = this.hero; if (this.state !== "play" || !S) return false; if (!this.ready(S)) { this.emit("refuse", { id, why: this.cool[id] > 0 ? "wait" : "mana" }); return false; }
    this.cool[id] = S.cd; h.mana -= S.mana; h.cast = 1; this.stat.casts[id] = (this.stat.casts[id] || 0) + 1; const x = h.x, z = h.z; this.emit("cast", { id, how, x, z }); const all = () => [...this.foes];
    if (id === "beethoven") [[0.55, 6, 7], [1.0, 8, 7], [1.45, 10, 7], [2.2, 16, 22]].forEach(([t, R, d], i) => this.after(t, () => { const g = this.ghosts[0]; this.emit("knock", { i, x: g.x, z: g.z, R }); for (const f of all()) { const q = dist(f, g); if (q < R) this.hurtFoe(f, d, { by: "skill", big: i === 3, push: { x: (f.x - g.x) / (q || 1), z: (f.z - g.z) / (q || 1) }, force: i === 3 ? 8 : 3, stun: i === 3 ? 1.8 : 0.5 }); } }));
    else if (id === "mozart") { this.star = { x, z, r: 4.4, t: 0, T: 7, tick: 0, n: 0 }; }
    else if (id === "storm") { let from = { x, z }, left = all().filter((f) => dist(f, h) < 12), k = 0; while (left.length && k < 8) { left.sort((a, b) => dist(a, from) - dist(b, from)); const f = left.shift(); if (k && dist(f, from) > 7) break; const a = { x: from.x, z: from.z, hero: k === 0 }; this.after(0.06 + k * 0.1, () => { if (f.hp <= 0) return; this.emit("bolt", { a, f, k }); this.hurtFoe(f, 24, { by: "skill", big: true, stun: 1.1 }); }); from = f; k++; } if (!k) this.emit("bolt", { a: { x, z, hero: true }, f: { x: x + Math.cos(h.yaw) * 5, z: z + Math.sin(h.yaw) * 5 }, k: 0 }); }
    else if (id === "fire") { const burnt = new Set(); [[0.12, 2.1], [0.38, 3.8], [0.64, 5.6]].forEach(([t, R], i) => this.after(t, () => { this.emit("fire", { x, z, R, i }); this.fires.push({ x, z, R, t: 0, T: 1.2 }); for (const f of all()) { const q = Math.hypot(f.x - x, f.z - z); if (q < R + 0.7 && !burnt.has(f.id)) { burnt.add(f.id); this.hurtFoe(f, 20, { by: "skill", big: true, burn: 3, push: { x: (f.x - x) / (q || 1), z: (f.z - z) / (q || 1) }, force: 4 }); } } })); }
    else if (id === "dome") { this.dome = { x, z, r: 3.1, t: 0, T: 6.5 }; for (const f of all()) if (Math.hypot(f.x - x, f.z - z) < 4) { this.cancel(f); } }
    return true;
  }

  /* ---------------------------------------------------------------------------------------------- the step -- */
  setMove(x, z) { this.move.x = x; this.move.z = z; if (x || z) this.goal = null; }
  setGoal(x, z) { if (this.state !== "play") return; const c = cellOf(x, z); if (!free(c, this.gates)) { let best = null, b = 1e9; const i0 = c % GW, j0 = Math.floor(c / GW); for (let j = j0 - 5; j <= j0 + 5; j++) for (let i = i0 - 5; i <= i0 + 5; i++) { const q = j * GW + i; if (q < 0 || q >= WALK.length || !free(q, this.gates)) continue; const p = centre(q), d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; best = p; } } if (!best) { this.goal = { x: this.hero.x + clamp(x - this.hero.x, -2, 2), z: this.hero.z + clamp(z - this.hero.z, -2, 2), straight: true, t: 0 }; return; } x = best.x; z = best.z; } const h = this.hero, straight = clear(h.x, h.z, x, z, this.gates, 0.35); if (!straight) { this.goalFlow ||= new Uint16Array(GW * GH); flowTo(x, z, this.gates, this.goalFlow, 60); } this.goal = { x, z, straight, t: 0 }; }
  stepHero(dt) {
    const h = this.hero; let mx = this.move.x, mz = this.move.z; h.cast = Math.max(0, (h.cast || 0) - dt * 4.5); h.hurt = Math.max(0, h.hurt - dt * 3); h.safe = Math.max(0, h.safe - dt); h.joy = Math.max(0, h.joy - dt); h.lookT = Math.max(0, (h.lookT || 0) - dt);
    if (this.state === "lost") { h.fall = Math.min(1, (h.fall || 0) + dt * 2.4); h.vx = h.vz = 0; return; }
    if (this.goal && !mx && !mz) { const g = this.goal, dx = g.x - h.x, dz = g.z - h.z, d = Math.hypot(dx, dz); g.t += dt; if (d < 0.16 || g.t > 14 || (g.stuck || 0) > 0.5) this.goal = null; else { if (!g.straight && clear(h.x, h.z, g.x, g.z, this.gates, 0.35)) g.straight = true; let u = { x: dx / d, z: dz / d }; if (!g.straight) u = downhill(this.goalFlow, h.x, h.z, this.gates) || u; mx = u.x; mz = u.z; if (d < 0.5) { mx *= d / 0.5 + 0.2; mz *= d / 0.5 + 0.2; } } }
    const m = Math.hypot(mx, mz), k = m > 1 ? 1 / m : 1, tv = this.state === "play" ? h.speed : 0; h.vx += (mx * k * tv - h.vx) * Math.min(1, dt * 13); h.vz += (mz * k * tv - h.vz) * Math.min(1, dt * 13); const x = h.x, z = h.z; this.advance(h, dt); const went = Math.hypot(h.x - x, h.z - z); this.walked += went; if (this.goal && went < h.speed * dt * 0.12) this.goal.stuck = (this.goal.stuck || 0) + dt; else if (this.goal) this.goal.stuck = 0;
    const v = Math.hypot(h.vx, h.vz); if (this.state === "ending" || this.state === "won") h.yaw = PI / 4; else if (h.lookT > 0) h.yaw = h.look; else if (v > 0.5) h.yaw = Math.atan2(h.vz, h.vx); h.mana = Math.min(h.maxMana, h.mana + dt * 0.45);
    for (const f of this.foes) { const a = h.x - f.x, b = h.z - f.z, q = Math.hypot(a, b) || 0.01, n = h.r + f.r * 0.8; if (q < n && !f.K.air) { h.x += (a / q) * (n - q) * 0.5; h.z += (b / q) * (n - q) * 0.5; } } if (!h.stray) settle(h, h.r, this.gates);
    // once a room has begun, the way he came by is behind him
    const back = this.room && this.room.i > 0 ? PASSAGES[this.room.i - 1] : null; if (back) { const q = back.rect; if (back.gate.along === "x") { if (h.x > q.x0 - 0.5 && h.x < q.x1 + 0.5) h.z = Math.min(h.z, q.z0 - 0.1); } else if (h.z > q.z0 - 0.5 && h.z < q.z1 + 0.5) h.x = Math.min(h.x, q.x0 - 0.1); }
  }
  stepGhost(g, i, dt) {
    const h = this.hero; g.cast = Math.max(0, g.cast - dt * 2.2); g.hurt = Math.max(0, g.hurt - dt * 3); g.safe = Math.max(0, (g.safe || 0) - dt); g.flash = g.hurt * 0.8; if (g.down) { g.down -= dt; g.fade = Math.max(0, (g.fade ?? 1) - dt * 2); g.x = lerp(g.x, h.x + g.side, dt); g.z = lerp(g.z, h.z + 1, dt); if (g.down <= 0) { g.down = 0; g.hp = g.maxHp * 0.6; this.emit("ghostback", { who: g.id, x: g.x, z: g.z }); } return; } g.fade = Math.min(1, (g.fade ?? 0) + dt * 2);
    const want = { x: h.x + (g.side * 1.6 - 0.45) * R2 - h.vx * 0.22, z: h.z + (-g.side * 1.6 - 0.45) * R2 - h.vz * 0.22 }; { const z = this.zones.find((q) => q.hit !== 0 || q.shape === "lane" ? q.t > 0.55 + i * 0.2 && this.inside(q, g, 0.3) : false); if (z) { let ax, az; if (z.shape === "circle") { ax = g.x - z.x; az = g.z - z.z; } else { const s = -(g.x - z.x) * Math.sin(z.yaw) + (g.z - z.z) * Math.cos(z.yaw) >= 0 ? 1 : -1; ax = -Math.sin(z.yaw) * s; az = Math.cos(z.yaw) * s; } const l = Math.hypot(ax, az) || 1; want.x = g.x + (ax / l) * 2; want.z = g.z + (az / l) * 2; } } const d = dist(g, want); const v = Math.min(5.6, d * 2.6); const ux = (want.x - g.x) / (d || 1), uz = (want.z - g.z) / (d || 1); g.vx += (ux * (d > 0.3 ? v : 0) - g.vx) * Math.min(1, dt * 5); g.vz += (uz * (d > 0.3 ? v : 0) - g.vz) * Math.min(1, dt * 5); const o = this.ghosts[1 - i], q = dist(g, o); if (q < 1 && q > 0.01) { g.x += ((g.x - o.x) / q) * dt; g.z += ((g.z - o.z) / q) * dt; } this.advance(g, dt); if (d > 9) { g.x = want.x; g.z = want.z; settle(g, g.r, this.gates); }
    let foe = null, b = 8.5; for (const f of this.foes) { const q = dist(f, g); if (q < b && f.state !== "born" && f.state !== "enter" && f.state !== "turn" && clear(g.x, g.z, f.x, f.z, this.gates, 0.1)) { b = q; foe = f; } } g.cd -= dt; if (foe) g.yaw = Math.atan2(foe.z - g.z, foe.x - g.x); else if (Math.hypot(g.vx, g.vz) > 0.7) g.yaw = Math.atan2(g.vz, g.vx); else g.yaw += turn(g.yaw, h.yaw) * Math.min(1, dt * 2);
    if (foe && g.cd <= 0 && this.state === "play" && !(this.room.i === 0 && this.room.wave === 0)) { g.cd = i ? 2.7 : 3.9; g.cast = 1; const dmg = (i ? 2 : 3.5) * (foe.kind === "conductor" ? 0.6 : 1); this.bolts.push({ id: this.id++, foe, t: -0.12, T: 0.34 + b * 0.03, x0: g.x, z0: g.z, dmg, by: "ghost", who: g.who, side: (this.rnd() - 0.5) * 1.6 }); this.emit("ghostshot", { who: g.who, foe }); }
  }
  step(dt = DT) {
    this.t += dt; if (this.state === "play") this.stat.time += dt; const h = this.hero; this.lull = Math.max(0, this.lull - dt); while (this.hist.length && this.t - this.hist[0].t > 4.5) this.hist.shift();
    this.flowT -= dt; if (this.flowT <= 0) { this.flowT = 0.28; flowTo(h.x, h.z, this.gates, this.flow, 26); }
    for (let i = this.tasks.length - 1; i >= 0; i--) { const k = this.tasks[i]; k.t -= dt; if (k.t <= 0) { this.tasks.splice(i, 1); if (this.state !== "lost") k.f(); } }
    for (const s of SKILLS) if (this.cool[s.id] > 0) { this.cool[s.id] -= dt; if (this.cool[s.id] <= 0) { this.cool[s.id] = 0; this.emit("ready", { id: s.id }); } }
    this.stepHero(dt); this.ghosts.forEach((g, i) => this.stepGhost(g, i, dt));
    if (this.state === "play") { this.director(dt); for (const f of [...this.foes]) if (f.hp > 0) this.stepFoe(f, dt); this.openCards(); } else for (const f of this.foes) { f.age += dt; f.vx *= 0.9; f.vz *= 0.9; }
    // the warnings come due
    for (const z of [...this.zones]) { z.t += dt; const f = z.from || (z.foe && this.foes.find((q) => q.id === z.foe)); if (z.t >= z.T) { this.zones.splice(this.zones.indexOf(z), 1); this.emit("strike", { zone: z }); if (z.hit && this.state === "play") for (const p of this.party()) if (this.inside(z, p, 0.15)) this.hurtParty(p, z.hit, f || z); } }
    for (const s of [...this.shots]) { s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt; let end = s.t > s.life; if (this.dome && Math.hypot(s.x - this.dome.x, s.z - this.dome.z) < this.dome.r) { end = true; this.emit("block", { x: s.x, z: s.z, from: s.from }); } else if (!free(cellOf(s.x, s.z), this.gates) && s.t > 0.1) { end = true; this.emit("pop", { x: s.x, z: s.z }); } else for (const p of this.party()) if (Math.hypot(p.x - s.x, p.z - s.z) < p.r + 0.28) { end = true; this.hurtParty(p, s.hit, s.from); this.emit("pop", { x: s.x, z: s.z }); break; } if (end) this.shots.splice(this.shots.indexOf(s), 1); }
    for (const b of [...this.bolts]) { b.t += dt; const f = b.foe; if (f.hp <= 0) { if (b.t > 0) { this.bolts.splice(this.bolts.indexOf(b), 1); this.emit("pop", { x: f.x, z: f.z, soft: true }); } continue; } if (b.t >= b.T) { this.bolts.splice(this.bolts.indexOf(b), 1); const dx = f.x - b.x0, dz = f.z - b.z0, d = Math.hypot(dx, dz) || 1; this.emit("land", { foe: f, last: !!b.last, by: b.by || "note", who: b.who, pitch: b.pitch, clean: b.clean }); this.hurtFoe(f, b.dmg, { by: b.by || "note", big: !!b.last, push: { x: dx / d, z: dz / d }, force: b.last ? 5.5 : b.by ? 0.6 : 1 }); if (b.last && f.hp > 0) { f.spent = false; this.deal(f); this.emit("newcard", { foe: f }); if (this.target === f) this.target = null; if (f.state === "wind" && f.kind !== "conductor" && f.kind !== "mummy") this.cancel(f); } } }
    if (this.star) { const S = this.star; S.t += dt; S.tick -= dt; if (S.tick <= 0) { S.tick = 0.5; for (const p of this.party()) { p.hp = Math.min(p.maxHp, p.hp + 3.4); } for (const g of this.ghosts) if (g.down) g.down = Math.min(g.down, 0.6); h.mana = Math.min(h.maxMana, h.mana + 1); this.emit("heal", { x: S.x, z: S.z }); const near = this.foes.filter((f) => Math.hypot(f.x - S.x, f.z - S.z) < S.r + 3); for (const f of near.slice(0, 3)) { this.emit("starshot", { foe: f, x: S.x, z: S.z }); this.after(0.22, () => this.hurtFoe(f, 5, { by: "skill" })); } } if (S.t > S.T) { this.star = null; this.emit("starend"); } }
    if (this.dome) { this.dome.t += dt; if (this.dome.t > this.dome.T) { this.emit("domeend", { x: this.dome.x, z: this.dome.z }); this.dome = null; } }
    for (const c of [...this.coins]) { c.t += dt; const dx = h.x - c.x, dz = h.z - c.z, d = Math.hypot(dx, dz) || 0.01; if (c.t > 0.55 && (d < 3.6 || c.fly || c.t > 6)) { c.fly = true; c.sp = (c.sp || 2) + dt * 26; c.x += (dx / d) * c.sp * dt; c.z += (dz / d) * c.sp * dt; c.y += (0.9 - c.y) * dt * 5; if (d < 0.5) { this.coins.splice(this.coins.indexOf(c), 1); this.stat.coins += c.big ? 5 : 1; this.emit("coin", { big: c.big }); } } else { c.vy -= 13 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; if (c.y < 0.02) { c.y = 0.02; c.vy *= -0.4; c.vx *= 0.6; c.vz *= 0.6; } } }
    this.fires = this.fires.filter((f) => (f.t += dt) < f.T);
  }
}
export { inRect };
