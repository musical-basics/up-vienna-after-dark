// The music over the heads: where each card goes so that none covers another,
// and how it is painted. The plate round it is the art direction's.
import { paint } from "./notation.js";
import { alive, onScreen, spoken, rangeOf } from "./core.js";
import { wants } from "./phrases.js";
import { clamp, TAU } from "./art/kit.js";

export function createCards(cfg) {
  const C = new Map(), touch = new Map();
  let sp = cfg.look.staffSpace, z = 1;                       // a staff space, and how much bigger than life everything on a card is (zoomed out)
  const api = { list: [] };
  api.reset = () => { C.clear(); touch.clear(); api.list = []; };

  // sizes, in screen units (wide 4-measure boss passages scale gently to stay inside the viewport)
  function sizeOf(e, letters, role, maxW = Infinity) {
    const rawSp = sp;
    const padX = 11 * z;
    const rawStaff = e.w * rawSp;
    const fit = rawStaff + padX * 2 > maxW ? Math.max(0.45, (maxW - padX * 2) / Math.max(1, rawStaff)) : 1;
    const cs = rawSp * fit;
    const top = Math.max(1.75, 0.9 - e.high) * cs, below = letters ? 2.0 * cs : 0.35 * cs, strip = (role === "bell" ? 9 : 26) * z;
    const staffW = e.w * cs, low = Math.max(role === "bell" ? 5 : 5.65, e.low) * cs;
    return { w: Math.max((role === "bell" ? 84 : 112) * z, staffW + padX * 2), h: top + low + below + strip, top, staffW, low, strip, sp: cs };
  }
  // which notes have been played, and which may come now
  const marks = (g, p) => { const A = g.attack, next = A.chord < p.chords.length ? wants(p, A) : []; return { next, done: p.notes.map((_, i) => (p.chords.findIndex((k) => k.includes(i)) < A.chord || A.got.includes(i))) }; };

  api.step = (g, stage, f, engraved, letters, dt) => {
    const V = f.view, P = f.project;
    z = V.card || 1; sp = cfg.look.staffSpace * z;
    for (const c of C.values()) c.keep = false;
    const wanted = [];
    let nearestActive = null;
    if (g.attack) {
      let at = Infinity;
      for (const e of g.enemies) if (alive(e) && e.phrase === g.attack.phrase && onScreen(g, e) && !spoken(g, e)) { const d = Math.abs(e.x - g.wizard.x); if (d < at) { at = d; nearestActive = e.id; } }
    }
    for (const e of g.enemies) {
      if (!alive(e) || !e.phrase || !onScreen(g, e)) continue;
      const a = stage.actors.get(e.id), eng = engraved.get(g.phrases[e.phrase].sheet);
      if (!a || !eng) continue;
      let c = C.get(e.id);
      if (!c) { c = { id: e.id, born: 0, x: 0, y: 0, fresh: true, done: 0, dx: 0, wrong: 0, flashes: [], hp: e.hp }; C.set(e.id, c); }
      c.keep = true;
      c.born += dt;
      c.eng = eng;
      c.kind = a.kind;
      c.unit = g.P.damage; c.boss = !!e.K.boss;
      c.golden = e.golden;
      c.phrase = e.phrase;
      c.still = e.kind === "baron" ? e.boss : null;
      c.letters = letters;
      Object.assign(c, sizeOf(eng, letters, null, V.w * 0.9), { k: z });
      c.hpTo = Math.max(0, e.hp); c.maxHp = e.maxHp;
      c.hp += (c.hpTo - c.hp) * Math.min(1, dt * 12);
      c.active = !!g.attack && g.attack.phrase === e.phrase && !spoken(g, e);
      c.target = c.active && e.id === nearestActive;
      c.play = c.active ? marks(g, g.phrases[e.phrase]) : null;
      c.spoken = spoken(g, e);
      c.far = Math.abs(e.x - g.wizard.x) > rangeOf(g);
      c.queued = g.queue.some((q) => q.target === e.id);
      c.done = c.spoken ? Math.min(1, c.done + dt * 13) : Math.max(0, c.done - dt * 7);
      c.lit = (c.lit || 0) + ((c.active ? 1 : 0) - (c.lit || 0)) * Math.min(1, dt * 14);
      c.wrong = Math.max(0, c.wrong - dt * 1.6);
      for (let i = c.flashes.length - 1; i >= 0; i--) { c.flashes[i].t += dt; if (c.flashes[i].t > 0.5) c.flashes.splice(i, 1); }
      // (the Baron rides round and round: his music stays over the middle of it, where it can be read)
      const head = c.still ? P(c.still.cx + 40, 0.5, a.tall * 0.86) : P(a.x, a.z, a.y * (e.K.boss ? 0.25 : 1) + a.tall);
      c.hx = head.x; c.hy = head.y;
      c.tip = c.still ? P(a.x, a.z, a.tall * 0.95) : null;
      c.gap = Math.abs(e.x - g.wizard.x);
      if (c.spoken) { c.gone2 = (c.gone2 || 0) + dt; } else { c.gone2 = 0; wanted.push(c); }
    }
    // the green notes of the hurt, and a bell's own note
    const small = (id, role, phrase, x, z, h, o) => {
      const eng = engraved.get(g.phrases[phrase].sheet);
      if (!eng) return;
      let c = C.get(id);
      if (!c || c.phrase !== phrase) { c = { id, born: 0, x: 0, y: 0, fresh: true, done: 0, dx: 0, wrong: 0, flashes: [], hp: o.hp || 0 }; C.set(id, c); }
      Object.assign(c, { keep: true, role, eng, kind: "swordsman", phrase, letters, golden: false, spoken: false, far: false, queued: false, met: !!o.met, maxHp: o.maxHp || 1, boss: false }, sizeOf(eng, letters, role, V.w * 0.9), { k: z });
      c.born += dt;
      c.hp += ((o.hp || 0) - c.hp) * Math.min(1, dt * 12);
      c.active = o.active; c.target = false; c.play = c.active ? marks(g, g.phrases[phrase]) : null;
      c.lit = (c.lit || 0) + ((c.active ? 1 : 0) - (c.lit || 0)) * Math.min(1, dt * 14);
      c.wrong = Math.max(0, c.wrong - dt * 1.6);
      for (let i = c.flashes.length - 1; i >= 0; i--) { c.flashes[i].t += dt; if (c.flashes[i].t > 0.5) c.flashes.splice(i, 1); }
      const head = P(x, z, h);
      c.tip = o.tip || null;
      c.hx = head.x; c.hy = head.y; c.gap = Math.abs(x - g.wizard.x) + (role === "bell" ? -2000 : 0);
      wanted.push(c);
    };
    for (const e of g.allies) { if (e.hp <= 0 || !e.phrase || !onScreen(g, e)) continue; const a = stage.actors.get(e.id); if (a) small(e.id, "ally", e.phrase, a.x, a.z, a.tall, { hp: e.hp, maxHp: e.maxHp, active: !!g.attack && g.attack.phrase === e.phrase }); }
    // (a ring circles; its note stays over the spot it circles)
    let nth = 0;
    for (const s of g.spells) if (s.phrase && (s.loop || onScreen(g, s))) { if (s.loop) small("s" + s.id, "bell", s.phrase, s.cx + (nth++ ? 130 : -60), 0.2, 250, { active: false, met: s.met != null, tip: P(s.x, s.z, 96) }); else small("s" + s.id, "bell", s.phrase, s.x, s.z, 96, { active: false, met: s.met != null }); }
    for (const [id, c] of C) if (!c.keep) { c.gone = (c.gone || 0) + dt; c.done = 1; if (c.gone > 0.25) C.delete(id); }

    // nearest first: it gets the place right over its head. When somebody finds no
    // room that way, the farthest first, then the widest first; the best is kept.
    const topLimit = f.cardTop, M = 10 * z;
    const box = (c, x, y) => ({ l: x - c.w / 2, r: x + c.w / 2, t: y - c.h, b: y });
    // what stands on the glass (his friends, the ghosts' portraits) is no place for a card
    const covered = (b) => (f.block || []).some((k) => b.l < k.r && b.r > k.l && b.t < k.b && b.b > k.t);
    const hits = (p, q) => p.l < q.r + M && p.r > q.l - M && p.t < q.b + M && p.b > q.t - M;
    // heads are worth seeing: a card may cover one, but it would rather not
    const heads = [];
    for (const a of stage.actors.values()) if (a.dead < 0 && a.seen) { const h = P(a.x, a.z, a.y + a.tall); heads.push({ id: a.id, l: h.x - a.K.wide * 0.45, r: h.x + a.K.wide * 0.45, t: h.y, b: h.y + a.tall * 0.85, w: 0.05 }); }
    { const w = P(g.wizard.x, g.wizard.z, stage.wiz.tall); heads.push({ id: 0, l: w.x - 50, r: w.x + 80, t: w.y, b: w.y + stage.wiz.tall * 0.9, w: 0.07 }); }
    const cover = (b) => { let s = 0; for (const h of heads) { const ow = Math.min(b.r, h.r) - Math.max(b.l, h.l), oh = Math.min(b.b, h.b) - Math.max(b.t, h.t); if (ow > 0 && oh > 0) s += ow * oh * h.w; } return s; };
    const tries = [0, 40, -40, 80, -80, 120, -120, 160, -160, 210, -210, 260, -260, 320, -320, 400, -400, 480, -480];
    function arrange(order) {
      const placed = [], at = new Map();
      let total = 0, jam = 0;
      for (const c of order) {
        let best = null;
        const base = c.hy - 16, lo = c.w / 2 + 8, hi = V.w - c.w / 2 - 8;
        for (const dx of tries) {
          const x = clamp(c.hx + dx, lo, hi);
          const ys = [base, base - 46, base - 92, base - 138, base - 190, base - 250, base - 320, base - 400, base + 70, base + 140, base + 210];
          for (const p of placed) if (p.l < x + c.w / 2 + M && p.r > x - c.w / 2 - M) ys.push(p.t - M, p.b + M + c.h);
          for (const y of ys) {
            const b = box(c, x, y);
            if (y > V.base - 6 || b.t < topLimit - 0.5 || covered(b)) continue;        // lower than its head only when there is no other room
            if (placed.some((p) => hits(b, p))) continue;
            let cost = Math.abs(x - c.hx) * 0.95 + (y > base ? (y - base) * 3.4 + 110 : base - y) + cover(b);
            if (c.dxAt === dx && Math.abs(base - y - (c.upAt || 0)) < 24) cost -= 46;
            if (!best || cost < best.cost) best = { cost, x, y, dx, b, up: base - y };
          }
        }
        if (!best) { const x = clamp(c.hx, lo, hi), y = Math.max(base - 60, topLimit + c.h); best = { cost: 5000, x, y, dx: 0, b: box(c, x, y), up: base - y }; jam++; }
        placed.push(best.b);
        at.set(c, best);
        total += best.cost;
      }
      return { at, total, jam };
    }
    wanted.sort((a, b) => a.gap - b.gap);
    // where they all are now, when that still holds: cards do not shuffle for a little gain
    function keepAll() {
      const placed = [], at = new Map();
      let total = 0;
      for (const c of wanted) {
        if (c.fresh || c.dxAt == null) return null;
        const base = c.hy - 16, x = clamp(c.hx + c.dxAt, c.w / 2 + 8, V.w - c.w / 2 - 8), y = base - c.upAt, b = box(c, x, y);
        if (y > V.base - 6 || b.t < topLimit - 0.5 || covered(b) || placed.some((p) => hits(b, p))) return null;
        const cost = Math.abs(x - c.hx) * 0.95 + (y > base ? (y - base) * 3.4 + 110 : base - y) + cover(b) - 46;
        placed.push(b);
        at.set(c, { cost, x, y, dx: c.dxAt, b, up: c.upAt });
        total += cost;
      }
      return { at, total, jam: 0 };
    }
    const kept = keepAll();
    let plan = arrange(wanted);
    if (kept && (plan.jam || plan.total > kept.total - 170)) plan = kept;
    if (plan.jam) for (const order of [[...wanted].reverse(), [...wanted].sort((a, b) => b.w - a.w), [...wanted].sort((a, b) => b.hx - a.hx)]) { const q = arrange(order); if (q.total < plan.total) plan = q; if (!plan.jam) break; }
    for (const c of wanted) {
      const best = plan.at.get(c), lo = c.w / 2 + 8, hi = V.w - c.w / 2 - 8;
      c.dxAt = best.dx;
      c.upAt = best.up || 0;
      if (c.fresh) { c.x = best.x; c.y = best.y; c.fresh = false; c.ox = best.x - c.hx; c.oy = best.y - c.hy; }
      // the offset from the head glides; the head itself is followed exactly
      const k = c.snap ? 1 : c.hurry ? 0.34 : Math.min(1, dt * 11);
      c.ox += (best.x - c.hx - c.ox) * k;
      c.oy += (best.y - c.hy - c.oy) * k;
      c.x = clamp(c.hx + c.ox, lo, hi); c.y = c.boss ? Math.max(c.hy + c.oy, topLimit + c.h) : c.hy + c.oy;
    }
    // two that meet on the way to their places hurry through; with no free place for
    // everybody, the farther one gives way
    // (and two that have been in one another for a moment stand where they belong at once)
    for (const c of wanted) { c.hurry = false; c.snap = false; }
    for (let i = 1; i < wanted.length; i++) for (let j = 0; j < i; j++) {
      const c = wanted[i], o = wanted[j], key = `${c.id}|${o.id}`;
      if ((c.w + o.w) / 2 + 2 > Math.abs(c.x - o.x) && Math.min(c.y, o.y) + 2 > Math.max(c.y - c.h, o.y - o.h)) { c.hurry = o.hurry = true; const t = (touch.get(key) || 0) + dt; touch.set(key, t); if (t > 0.03) c.snap = o.snap = true; const a = c.role === "ally" ? c : o.role === "ally" ? o : null; if (a && t > 0.065) a.hush = 0.35; } else touch.delete(key);
    }
    for (let n = 0; n < 3 && plan.jam; n++) for (let i = 1; i < wanted.length; i++) {
      const c = wanted[i];
      for (let j = 0; j < i; j++) {
        const o = wanted[j], dx = (c.w + o.w) / 2 + 5 - Math.abs(c.x - o.x), dy = Math.min(c.y, o.y) - Math.max(c.y - c.h, o.y - o.h) + 5;
        if (dx <= 0 || dy <= 0) continue;
        const sx = c.x >= o.x ? 1 : -1, up = c.y - (o.y - o.h - 5), down = o.y + c.h + 5 - c.y, side = c.x + sx * dx;
        const opts = [];
        if (side - c.w / 2 > 4 && side + c.w / 2 < V.w - 4) opts.push([dx, () => { c.x = side; }]);
        if (c.y - up - c.h > topLimit - 6) opts.push([up, () => { c.y -= up; }]);
        if (c.y + down < V.base - 6) opts.push([down * 1.5 + 20, () => { c.y += down; }]);
        const room = o.hy - 12 - o.y;                          // the near one may come down to its own head
        if (o.y >= c.y && room >= dy) opts.push([dy * 0.8, () => { o.y += dy; o.oy = o.y - o.hy; }]);
        opts.sort((a, b) => a[0] - b[0]);
        if (opts.length) { opts[0][1](); c.ox = c.x - c.hx; c.oy = c.y - c.hy; }
      }
    }
    // a friend's notes that find no room step back for a moment
    for (const c of wanted) { c.hush = Math.max(0, (c.hush || 0) - dt); if (c.role) c.done = c.hush > 0 ? 1 : 0; }
    api.list = [...C.values()].filter((c) => c.eng).sort((a, b) => (b.spoken || b.gone ? 1 : 0) - (a.spoken || a.gone ? 1 : 0) || (a.lit || 0) - (b.lit || 0) || b.gap - a.gap);      // one that is going lies under the others
  };
  api.wrong = (phrase) => { for (const c of C.values()) if (c.phrase === phrase) c.wrong = 1; };
  api.flash = (phrase, i) => { for (const c of C.values()) if (c.phrase === phrase) c.flashes.push({ i, t: 0 }); };
  api.get = (id) => C.get(id);
  // where note i of an enemy's card is on the screen
  api.noteAt = (id, i) => {
    const c = C.get(id);
    if (!c || !c.eng || !c.eng.notes[i]) return null;
    const cs = c.sp || sp;
    return { x: c.x - c.staffW / 2 + c.eng.notes[i].x * cs, y: c.y - c.h + c.top + c.eng.notes[i].y * cs };
  };

  // threads first, then plates: no thread ever crosses a card
  api.draw = (c2, f, art) => {
    for (const c of api.list) art.thread(c2, c, f);
    for (const c of api.list) drawCard(c2, c, f, art);
  };
  function drawCard(x, c, f, art) {
    const cs = c.sp || sp;
    const pop = c.born < 0.28 ? 0.6 + 0.4 * (1 - (1 - c.born / 0.28) ** 3) + Math.sin(Math.min(1, c.born / 0.28) * Math.PI) * 0.08 : 1;
    const alpha = Math.min(1, c.born / 0.12) * (1 - c.done) * (c.gone ? Math.max(0, 1 - c.gone / 0.2) : 1);
    if (c.done > 0.6 && !c.gone && c.queued) art.chip(x, c, f);
    if (alpha <= 0.02) return;
    const shake = c.wrong > 0 ? Math.sin(f.t * 62) * 9 * c.wrong : 0;
    x.save();
    x.globalAlpha = alpha;
    x.translate(c.x + shake, c.y);
    const s = pop * (1 + c.lit * (c.target ? 0.03 : 0.0)) * (1 - c.done * 0.25);
    x.scale(s, s);
    art.plate(x, c, f);
    const I = art.ink, left = -c.staffW / 2, topY = -c.h + c.top;
    // the marks behind the notes: a halo on the next one, a light on the played
    if (c.active) c.eng.notes.forEach((n, i) => {
      const nx = left + n.x * cs, ny = topY + n.y * cs;
      if (c.play.done[i]) { x.fillStyle = I.doneGlow; x.beginPath(); x.arc(nx, ny, cs * 1.12, 0, TAU); x.fill(); }
      else if (c.play.next[0] === i) {
        const k = 0.5 + 0.5 * Math.sin(f.t * 7);
        x.fillStyle = I.nextGlow; x.beginPath(); x.roundRect(nx - cs * 1.1, topY - cs * 0.9, cs * 2.2, c.low + cs * 1.2, cs * 0.5);
        x.globalAlpha = alpha * (0.55 + 0.35 * k); x.fill(); x.globalAlpha = alpha;
      }
    });
    x.save();
    x.translate(left, topY);
    x.scale(cs, cs);
    paint(x, c.eng, I.note, (i) => (c.play && c.play.done[i] ? I.done : c.play && c.play.next.includes(i) ? I.next : I.note), I.line);
    x.restore();
    if (c.letters) {
      x.textAlign = "center"; x.textBaseline = "alphabetic";
      x.font = `${art.letterFont.replace("SIZE", cfg.look.letterSize * z * (cs / sp))}`;
      const fitted = c.eng.notes.length > 1 ? Math.min(1, ((c.eng.notes[1].x - c.eng.notes[0].x) * cs) / (cfg.look.letterSize * z * (cs / sp) * 0.95)) : 1;
      c.eng.notes.forEach((n, i) => {
        x.fillStyle = c.play && c.play.done[i] ? I.done : c.play && c.play.next.includes(i) ? I.next : I.letter;
        const mate = c.eng.notes.findIndex((o, j) => j !== i && Math.abs(o.x - n.x) < 0.6);      // two notes of one chord: side by side
        x.save(); x.translate(left + n.x * cs + (mate < 0 ? 0 : (mate > i ? -1 : 1) * cs * 0.56), topY + c.low + cs * 1.62); x.scale(fitted, 1); x.fillText(n.name, 0, 0); x.restore();
      });
    }
    for (const fl of c.flashes) {
      const n = c.eng.notes[fl.i];
      if (!n) continue;
      const k = fl.t / 0.5, r = cs * (0.8 + k * 2.4);
      x.strokeStyle = I.flash; x.globalAlpha = alpha * (1 - k); x.lineWidth = 4 * (1 - k) + 0.5;
      x.beginPath(); x.arc(left + n.x * cs, topY + n.y * cs, r, 0, TAU); x.stroke(); x.globalAlpha = alpha;
    }
    art.strip(x, c, f);
    if (c.target) flame(x, 0, -c.h - 1, f.t);
    x.restore();
  }
  // whoever takes the attack wears a flame
  function flame(x, px, py, t) {
    const w = Math.sin(t * 11) * 1.6;
    x.fillStyle = "#14060c"; x.beginPath(); x.arc(px, py, 17, 0, TAU); x.fill();
    x.fillStyle = "#ffc23c"; x.beginPath(); x.arc(px, py, 14.2, 0, TAU); x.fill();
    x.fillStyle = "#d63a12"; x.beginPath(); x.moveTo(px + w * 0.6, py - 12); x.bezierCurveTo(px + 11, py - 3, px + 8, py + 10, px, py + 10); x.bezierCurveTo(px - 8, py + 10, px - 10, py, px - 4, py - 4); x.bezierCurveTo(px - 3, py, px, py - 4, px + w * 0.6, py - 12); x.fill();
    x.fillStyle = "#ffe9a0"; x.beginPath(); x.ellipse(px, py + 5.5, 3.2, 4.2, 0, 0, TAU); x.fill();
  }
  return api;
}
