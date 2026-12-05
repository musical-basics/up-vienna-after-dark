// Between the rules and the pictures: for everybody in the street a "pose"
// (walking, hurt, winding up, falling) that all three art directions read.
import { KIND, WIZ, clamp, lerp, boltAt } from "./art/kit.js";
import { alive, onScreen, spoken } from "./core.js";

const KO = ["Bravo!", "Encore!", "Brava!", "Presto!"];      // what the street calls out
export function createStage() {
  const S = {
    actors: new Map(), wiz: null, bolts: new Map(), motes: [], floats: [], rings: [],
    shake: 0, hurtFlash: 0, t: 0, wrongT: 9, activePhrase: null, won: 0, lost: 0, alias: null, cloudH: 226, zaps: [], booms: [],
  };
  S.reset = (g) => {
    S.cloudH = 226;
    S.actors.clear(); S.bolts.clear(); S.motes.length = S.floats.length = S.rings.length = S.zaps.length = 0;
    S.shake = S.hurtFlash = 0; S.won = S.lost = 0; S.activePhrase = null;
    S.wiz = { x: g.wizard.x, z: g.wizard.z, face: 1, walk: 0, vx: 0, vz: 0, level: g.wizard.level, up: 0, got: 0, cast: 0, hurt: 0, slash: 9, block: 0, gather: 0, lights: 0, fall: 0, joy: 0, tall: WIZ.tall, turn: 1, lean: 0 };
  };
  S.cloudAt = () => { const c = S.cloud || { x: S.wiz.x + 300, z: 0.4 }; return { x: c.x, z: c.z, h: S.cloudH + Math.sin(S.t * 1.1) * 6 }; };
  // the cloud floats above the cards, so that it is seen: list is the cards there are
  S.liftCloud = (f, list, dt) => {
    const c = S.cloud; if (!c) return;
    const p = f.project(c.x, c.z, 226), per = (f.project(c.x, c.z, 326).y - p.y) / 100;   // the screen's units for each unit of height (upward is less)
    let y = p.y;
    for (const k of [...list].sort((a, b) => b.y - a.y)) if (!k.gone && Math.abs(k.x - p.x) < k.w / 2 + 46 && k.y > y - 40 && k.y - k.h < y + 34) y = Math.min(y, k.y - k.h - 34);
    const h = 226 + (Math.max(132, y) - p.y) / per;
    S.cloudH += (h - S.cloudH) * Math.min(1, dt * 7);
  };
  S.staff = () => ({ x: S.wiz.x + S.wiz.turn * WIZ.staffX, z: S.wiz.z, h: WIZ.staffH });
  // time passes for the poses. g may be null (the title's street)
  S.step = (g, dt) => {
    S.t += dt;
    S.shake = Math.max(0, S.shake - dt * 3.2);
    S.hurtFlash = Math.max(0, S.hurtFlash - dt * 2);
    S.wrongT += dt;
    const w = S.wiz;
    if (!w) return;
    if (g) {
      w.x = g.wizard.x;
      w.z = g.wizard.z;
      w.vx = g.wizard.vx;
      w.vz = g.wizard.vz;
      w.face = g.wizard.face;
      const A = g.attack;
      S.activePhrase = A ? A.phrase : null;
      S.cloud = g.friends.cloud;
      w.lights = A && g.fire === "charge" ? A.i - A.sent : Math.min(7, g.queue.reduce((n, q) => n + (q.each ? q.left : 0), 0));
      if (g.phase === "lost") S.lost += dt; else S.lost = 0;
      if (g.phase === "outro" || g.phase === "won") S.won += dt; else S.won = 0;
    }
    if (g) w.face = g.wizard.aimAt || g.wizard.face;            // he turns to whom he fires at, and back
    w.turn += (w.face - w.turn) * Math.min(1, dt * 14);
    w.lean += (clamp(w.vx / 260, -1, 1) - w.lean) * Math.min(1, dt * 8);
    w.walk += Math.hypot(w.vx, w.vz * 230) * dt * 0.07;
    w.up = Math.max(0, w.up - dt * 0.8);
    w.got = Math.max(0, w.got - dt * 5);
    w.cast = Math.max(0, w.cast - dt * 4.2);
    w.hurt = Math.max(0, w.hurt - dt * 3.2);
    w.block = Math.max(0, w.block - dt * 3);
    w.slash += dt;
    w.gather = Math.max(0, w.gather - dt * 5);
    w.fall = clamp(S.lost / 0.9);
    w.joy = clamp(S.won / 0.5);
    if (g) { syncEnemies(g, dt); syncAllies(g, dt); }
    for (const a of S.actors.values()) {
      if (a.dead >= 0) { a.dead += dt; if (a.dead > (a.boss ? 5 : 1.5)) S.actors.delete(a.id); continue; }
      a.walk += Math.abs(a.vx) * dt * a.step;
      a.hurt = Math.max(0, a.hurt - dt * 4);
      a.strike = Math.max(0, a.strike - dt * 3.4);
      a.age += dt;
      a.rollA += a.vx * dt / 24;
      a.roll += ((a.mode === "roll" || a.mode === "bounce" ? 1 : 0) - a.roll) * Math.min(1, dt * 9);
      a.lit += (a.litTo - a.lit) * Math.min(1, dt * 10);
    }
    for (const list of [S.motes, S.floats, S.rings, S.zaps]) for (let i = list.length - 1; i >= 0; i--) { list[i].t += dt; if (list[i].t >= list[i].life) list.splice(i, 1); }
    if (g) syncBolts(g, dt);
  };
  function syncEnemies(g, dt) {
    for (const e of g.enemies) {
      if (e.turned) continue;                                  // the priest's now: syncAllies has it
      let a = S.actors.get(e.id);
      if (!a) {
        const kind = (S.alias && S.alias[e.kind]) || e.kind, K = KIND[kind];
        a = { id: e.id, kind, K, boss: e.K.boss ? e.boss : null, fly: !!e.K.fly, tall: K.tall, x: e.x, z: e.z, face: -1, vx: 0, walk: e.id * 1.7, step: { mouse: 0.15, hedgehog: 0.12, scarecrow: 0.085, mummy: 0.08, bigmummy: 0.07, jack: 0.1, cabbage: 0.11, cup: 0.16, horse: 0.06, soldier: 0.075, crow: 0.05, bat: 0.06, bellringer: 0.04, snowman: 0.09, frog: 0.1, skeleton: 0.085, hedge: 0.08, operaghost: 0.05 }[e.kind] || 0.09, y: e.y, up: e.up, drop: null, hurt: 0, wind: 0, strike: 0, roll: 0, rollA: 0, mode: "walk", dead: -1, age: 0, calm: e.phrase || e.K.boss ? 0 : 1, golden: e.golden, cast: 0, slow: 0, burn: 0, marks: 0, rage: 0, lit: 0, litTo: 0, seed: e.id, hp: e.hp, maxHp: e.maxHp };
        S.actors.set(e.id, a);
      }
      if (a.dead >= 0) continue;
      a.x = e.x; a.vx = e.vx; a.face = e.face; a.mode = e.mode; a.hp = e.hp;
      a.y = e.y; a.up = e.up; a.drop = e.drop ? e.drop.way : null;
      a.calm += ((e.phrase || e.K.boss ? 0 : 1) - a.calm) * Math.min(1, dt * 5);      // waiting its turn: quieter
      a.wind = e.wind >= 0 && e.K.windup ? 1 - clamp(e.wind / e.K.windup) : Math.max(0, a.wind - dt * 5);
      a.z = e.z;
      const T = e.K.throw || e.K.charge;
      a.cast = e.cast >= 0 && T ? 1 - clamp(e.cast / T.windup) : Math.max(0, a.cast - dt * 4);
      a.casting = e.cast >= 0;
      a.faith = e.faith > 0 ? clamp(e.faith / Math.max(0.01, e.hp)) : 0;
      a.burn = e.burnT > 0 && !g.P.priest ? 1 : 0; a.slow += ((e.slowT > 0 ? 1 : 0) - a.slow) * Math.min(1, dt * 8); a.marks = e.marks; a.dive = e.mode === "dive" ? 1 : 0;
      if (e.K.boss) { const B = e.boss; a.boss = B; a.pull = B && B.pull >= 0 ? 1 - clamp(B.pull / B.windup) : Math.max(0, (a.pull || 0) - dt * 5); a.rage += (((B && B.phase === 2) ? 1 : 0) - a.rage) * Math.min(1, dt * 2); a.age = Math.max(a.age, 0.36); }
      const P = e.phrase && S.activePhrase === e.phrase && !spoken(g, e);
      a.litTo = P ? 1 : 0;
      a.phrase = e.phrase;
      a.seen = onScreen(g, e);
    }
  }
  // those who walk with him, in the same clothes as everybody else
  function syncAllies(g, dt) {
    for (const e of g.allies) {
      let a = S.actors.get(e.id);
      if (!a) {
        if (e.hp <= 0) continue;
        const kind = (S.alias && S.alias[e.kind]) || e.kind, K = KIND[kind];
        a = { id: e.id, kind, ally: true, K, tall: K.tall, x: e.x, z: e.z, face: 1, vx: 0, walk: e.i * 1.7, step: 0.075, y: 0, up: 0, drop: null, hurt: 0, wind: 0, strike: 0, roll: 0, rollA: 0, mode: "walk", dead: -1, age: 0, calm: 0, golden: false, cast: 0, slow: 0, burn: 0, marks: 0, rage: 0, lit: 0, litTo: 0, seed: e.i + 3, hp: e.hp, maxHp: e.maxHp, heal: 0, name: e.name };
        S.actors.set(e.id, a);
      }
      if (a.dead >= 0) continue;
      a.x = e.x; a.z = e.z; a.vx = e.vx || (Math.abs(e.vz) > 0.05 ? 60 : 0); a.face = e.face; a.hp = e.hp; a.maxHp = e.maxHp; a.phrase = e.phrase;
      a.wind = e.wind >= 0 ? 1 - clamp(e.wind / e.K.windup) : Math.max(0, a.wind - dt * 6);
      a.heal = Math.max(0, a.heal - dt * 0.9);
      a.litTo = e.phrase && S.activePhrase === e.phrase ? 1 : 0;
      a.seen = onScreen(g, e);
      if (e.convert) {                                         // a creature the priest turned: its own pose, on our side
        a.ally = true; a.convert = true; a.calm = 0; a.golden = !!e.golden; a.y = e.y || 0; a.up = 0; a.drop = null; a.burn = 0; a.slow = 0; a.marks = 0; a.casting = false; a.cast = 0;
        a.mode = e.run ? (e.K.charge && e.K.charge.roll ? "roll" : "charge") : e.leap ? "hop" : e.dive && !e.dive.up ? "dive" : "walk";
        a.dive = a.mode === "dive" ? 1 : 0;
        a.turned = Math.max(0, (a.turned || 0) - dt * 0.7);
      }
    }
    for (const e of g.leaving || []) {                         // thanked, and off home
      const a = S.actors.get(e.id);
      if (!a || a.dead >= 0) continue;
      a.ally = true; a.convert = true; a.calm = 0.3; a.x = e.x; a.z = e.z; a.y = e.y; a.vx = e.vx; a.face = e.face; a.mode = "walk"; a.wind = 0; a.cast = 0; a.casting = false; a.dive = 0; a.phrase = null; a.litTo = 0;
      a.turned = Math.max(0, (a.turned || 0) - dt * 0.7);
    }
  }
  function syncBolts(g) {
    const live = new Set();
    for (const b of g.bolts) {
      live.add(b.id);
      let B = S.bolts.get(b.id);
      const a = S.actors.get(b.target);
      if (!B) { const al = b.by === "dart" || b.by === "mage" ? S.actors.get(b.from) : null, s = b.by === "bird" ? { x: g.friends.bird.x + g.friends.bird.face * 20, z: g.friends.bird.z, h: 128 } : b.by === "mozart" ? { x: b.x0, z: b.z0, h: 165 } : b.by === "liszt" ? { x: b.x0, z: b.z0, h: b.h0 ?? 200 } : al ? { x: al.x + al.face * 46, z: al.z, h: al.tall * 0.72 } : S.staff(); B = { id: b.id, by: b.by, fire: b.fire, spell: b.spell || "fire", x0: s.x, z0: s.z, h0: s.h, trail: [], x1: b.x0 + 300, z1: 0.5, h1: 60, born: S.t }; S.bolts.set(b.id, B); }
      if (a) { B.x1 = a.x; B.z1 = a.z; B.h1 = a.y + a.tall * 0.52; }
      else if (b.by === "stray") { B.x1 = b.x1; B.z1 = b.z1; B.h1 = 6; }
      else if (b.by === "aim") { B.x1 = b.x1; B.z1 = b.z1; B.h1 = b.h1 ?? 56; }
      B.p = clamp(b.t / b.dur);
      B.at = boltAt(b, B.p, B);
      B.last = b.left;
    }
    for (const id of [...S.bolts.keys()]) if (!live.has(id)) S.bolts.delete(id);
  }
  S.float = (text, x, z, h, o = {}) => S.floats.push({ text, x, z, h, t: 0, life: 0.95, ...o });
  // what the rules said, as poses
  S.event = (g, ev) => {
    const w = S.wiz, a = ev.enemy ? S.actors.get(ev.enemy) : null, al = ev.ally ? S.actors.get(ev.ally) : null;
    const num = (n) => String(Math.round(n * 10) / 10);
    switch (ev.type) {
      case "fire": w.cast = 1; break;
      case "right": w.gather = 1; break;
      case "wrong": S.wrongT = 0; S.wrongPhrase = ev.phrase; break;
      case "hit": if (a && ev.by === "liszt") { a.hurt = 1; break; }      // (his little bells: the harm says how much)
        if (a && ev.by !== "dart" && ev.by !== "mage") { a.hurt = ev.spell === "hymn" ? 0.4 : 1; S.float(ev.spell === "hymn" ? "+" + num(ev.n) : num(ev.n), a.x + (ev.bolt % 3 - 1) * 20, a.z, a.y + a.tall * 0.8, { kind: ev.by === "fire" ? "hit" : "help", col: ev.by === "mozart" ? "#ffe86a" : ev.by === "bird" ? "#aef0ff" : ev.by === "dart" ? "#8ff0b8" : ev.spell === "hymn" ? "#fff3c0" : { red: "#ff8a6a", blue: "#8fd0ff", purple: "#d9a6ff" }[ev.fire] || { frost: "#bfe9ff", lightning: "#fff2a0" }[ev.spell] }); if (ev.by === "fire" && ev.spell !== "hymn") S.shake = Math.max(S.shake, 0.16); } break;
      case "harm": if (a && ev.by !== "fire" && ev.by !== "bird") { a.hurt = ev.by === "burn" ? Math.max(a.hurt, 0.4) : 1; S.float(num(ev.n), a.x + ((a.id * 7) % 3 - 1) * 16, a.z, a.y + a.tall * 0.8, { kind: ev.by === "sword" ? "sword" : "help", col: { ally: "#8ff0b8", convert: "#ffe9a8", cat: "#dfe6f4", cloud: "#bfd6ff", star: "#fff2a0", grenade: "#ffb06a", splash: "#ffb06a", burn: "#ff8a5a", leap: "#fff2a0", mage: "#8ff0ff", cork: "#ffd27a", ghost: "#cfe0ff" }[ev.by] }); } break;
      case "kill": if (a && a.K.grand) { a.dead = 0; a.deadBy = ev.by; a.deadDir = Math.sign(a.x - w.x) || 1; S.shake = 1.1; } else if (a) { a.dead = 0; S.float(KO[(a.id * 7) % KO.length], a.x, a.z, a.y + a.tall * 0.9, { kind: "ko", life: 1.1, col: a.K.col }); a.deadBy = ev.by; a.deadDir = Math.sign(a.x - w.x) || 1; S.shake = Math.max(S.shake, a.tall > 100 ? 0.5 : 0.26); } break;
      case "slash": w.slash = 0; break;
      case "allyhit": if (al) al.strike = 1; break;
      case "allyhurt": if (al) { al.hurt = 1; S.float("-" + num(ev.n), al.x, al.z, al.tall * 0.9, { kind: "help", col: "#ff9d86" }); } if (a) a.strike = 1; break;
      case "allydart": case "allystar": case "allyshot": if (al) al.strike = 1; break;
      case "heap": if (a) { a.hurt = 1; a.heapT = 0; S.float("Poof!", ev.x, ev.z, ev.y + a.tall * 0.9, { kind: "ko", life: 1, col: "#dff0ff" }); } break;
      case "again": if (a) S.float("Again!", a.x, a.z, a.y + a.tall, { kind: "take", life: 1.2, col: "#bfe0ff" }); break;
      case "ghost": S.float(g.cfg.ghosts[ev.who] ? g.cfg.ghosts[ev.who].name + "!" : "", w.x, w.z, w.tall * 1.2, { kind: "level", life: 2, col: "#cfe0ff" }); w.up = 1; w.cast = 1; break;
      case "nocturne": if (ev.n >= 0.5) S.float("+" + Math.round(ev.n) + " HP", w.x, w.z, w.tall * 1.12, { kind: "heal", life: 1.2 }); break;
      case "organ": S.shake = Math.max(S.shake, 0.7); break;
      case "voice": S.shake = Math.max(S.shake, 0.45); break;
      case "bellstroke": S.shake = Math.max(S.shake, ev.n === ev.of ? 1.6 : 1.1); break;
      case "knock": S.shake = 1.5; break;
      case "ghostheal": w.up = 1; if (ev.n >= 0.5) S.float("+" + Math.round(ev.n) + " HP", w.x, w.z, w.tall * 1.12, { kind: "heal", life: 1.6 }); if (ev.mana >= 0.5) S.float("+" + Math.round(ev.mana) + " MP", w.x + 24, w.z, w.tall * 0.94, { kind: "clean", life: 1.5, col: "#9fe8ff" }); break;
      case "mozart": S.shake = Math.max(S.shake, 0.25); break;
      case "taunt": if (a) S.float(ev.text, a.x, a.z, a.y + a.tall * 1.14, { kind: "taunt", life: 1.45 }); break;
      case "boss-thump": S.shake = Math.max(S.shake, ev.big ? 1.1 : 0.4); break;
      case "boss-ram": S.shake = Math.max(S.shake, 0.6); break;
      case "stray": case "empty": case "lob": w.cast = 1; break;
      case "drink": S.float(ev.what === "health" ? "Health!" : "Mana!", w.x, w.z, w.tall * 1.12, { kind: "take", life: 1.3, col: ev.what === "health" ? "#ff9aa4" : "#9fd0ff" }); w.up = Math.max(w.up, 0.3); break;
      case "revive": S.float("Wound up again!", w.x, w.z, w.tall * 1.15, { kind: "level", life: 2 }); w.up = 1; S.shake = 0.6; break;
      case "allydown": if (al) { al.dead = 0; al.deadDir = -1; S.float(`${ev.name} is gone`, al.x, al.z, (al.y || 0) + al.tall * 1.05, { kind: "gone", life: ev.convert ? 1.6 : 2.6 }); S.shake = Math.max(S.shake, ev.convert ? 0.2 : 0.4); } if (a) a.strike = 1; break;
      // the priest's: a creature turned (its word in his side's green, as in the recruitment), one that cannot be, his side
      // mended, a convert called
      case "converted": if (al) { al.ally = true; al.convert = true; al.turned = 1; al.calm = 0; al.hurt = 0; al.lit = al.litTo = 0; S.float(ev.home ? "Converted! Off home" : "Converted!", al.x, al.z, (ev.y || 0) + al.tall * 1.1, { kind: "level", life: 1.9, col: "#8ff0b8" }); } w.cast = 1; w.up = Math.max(w.up, 0.35); S.shake = Math.max(S.shake, 0.2); break;
      case "unconvertible": if (a) S.float("Cannot be converted", a.x, a.z, (ev.y || 0) + a.tall * 0.62, { kind: "level", life: 2.6, col: "#ffd0d0" }); break;
      case "mend": if (ev.n >= 0.5) S.float("+" + num(ev.n), w.x, w.z, w.tall * 1.1, { kind: "heal", life: 1.5 }); w.up = Math.max(w.up, 0.25); break;
      case "call": if (al) { al.strike = 1; al.turned = Math.max(al.turned || 0, 0.6); } w.cast = 1; break;      // (set on; it heals nothing)
      case "allyleap": case "dive": if (al) al.strike = 1; break;
      case "gonehome": S.actors.delete(ev.ally); break;
      case "heal": if (al) { al.heal = 1; if (ev.n >= 0.5 && !ev.soft) S.float("+" + num(ev.n), al.x, al.z, (al.y || 0) + al.tall * 1.1, { kind: "heal", life: 1.5 }); } break;
      case "zap": { const c = S.cloudAt(); S.zaps.push({ x0: c.x, z0: c.z, h0: c.h - 14, x1: ev.x, z1: ev.z, h1: (a ? a.y + a.tall * 0.5 : 40), t: 0, life: 0.28, seed: ev.enemy, col: "#cfe0ff" }); if (a) a.hurt = 1; } break;
      case "leap": { const b = S.actors.get(ev.to); if (a && b) { S.zaps.push({ x0: a.x, z0: a.z, h0: a.y + a.tall * 0.5, x1: b.x, z1: b.z, h1: b.y + b.tall * 0.5, t: 0, life: 0.24, seed: ev.to, col: "#fff2a0" }); b.hurt = 1; } } break;
      case "boss-land": S.shake = 1.2; break;
      case "boss-rage": S.shake = 0.9; break;
      case "boom": S.shake = Math.max(S.shake, 0.8); break;
      case "star": S.shake = Math.max(S.shake, 0.2); break;
      case "take": { const t = { splash: "Splash!", grenade: "Grenade", staff: "A better staff" }[ev.kind]; S.float(t, w.x, w.z, w.tall * 1.12, { kind: "take", life: 1.6 }); w.up = Math.max(w.up, 0.35); } break;
      case "counter": w.cast = 1; w.gather = 1; break;
      case "bellmet": S.float("Ding!", ev.x, ev.z, 92, { kind: "ko", life: 1, col: "#ffd86a" }); break;
      case "hurt": if (a) a.strike = 1; w.hurt = 1; w.block = 1; S.hurtFlash = 1; S.shake = Math.max(S.shake, 0.55); S.float(`-${Math.round(ev.taken * 10) / 10}`, w.x, w.z, w.tall * 0.86, { kind: "hurt" }); break;
      case "exp": if (a) S.float(`+${ev.n} EXP`, ev.x, ev.z, ev.y + a.tall * 1.12, { kind: "exp", life: 1.5 }); break;
      case "coin": w.got = 1; if (ev.chest) S.float(`+${ev.chest} coins!`, w.x, w.z, w.tall * 1.18, { kind: "level", life: 1.9, col: "#ffd46a" }); else if ((ev.value || 1) > 1) S.float(`+${ev.value}`, w.x + ((ev.coin % 3) - 1) * 18, w.z, w.tall * 1.04, { kind: "take", life: 1.0, col: ev.kind === "diamond" ? "#9ef6ff" : ev.kind === "gem" ? "#6cf0a4" : "#ffd46a" }); break;
      case "chest": S.float("Treasure!", ev.x, ev.z, 76, { kind: "level", life: 1.8, col: "#ffd46a" }); break;
      case "hand-switch": S.float("Left hand!", w.x, w.z, w.tall * 1.18, { kind: "level", life: 1.8, col: "#9fe8ff" }); break;
      case "levelup": w.up = 1; S.float(`Level ${ev.level}! HP & Mana Full`, w.x, w.z, w.tall * 1.15, { kind: "level", life: 1.9 }); break;
      case "throw": if (a) a.strike = 1; break;
      case "dodged": if (ev.by === "spell" || ev.by === "charge" || ev.by === "leap") S.float("dodged!", w.x, w.z, w.tall * 1.1, { kind: "dodge", life: 1.1 }); break;
      case "complete": if (ev.clean && !ev.heal && ev.n > 2 && g.wizard.mana < g.wizard.maxMana - 2) S.float("clean", w.x - w.face * 30, w.z, w.tall * 1.08, { kind: "clean" }); break;
    }
  };
  return S;
}

export const livingCards = (g) => g.enemies.filter((e) => alive(e) && e.phrase && onScreen(g, e));
