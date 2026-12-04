// The music over the heads: where each card goes so that none covers another,
// and how it is painted. The plate round it is the art direction's.
import { paint } from "./notation.js";
import { alive, onScreen, spoken, rangeOf } from "./core.js";
import { wants } from "./phrases.js";
import { clamp, TAU } from "./art/kit.js";

export function createCards(cfg) {
  const C = new Map();
  let sp = cfg.look.staffSpace, z = 1; // staff space and camera card zoom factor
  let planner = null, planT = 0;       // the layout being worked out for the cards (see place), and the time since one was begun
  let clock = 0;                       // the game's time, to tell how long ago a creature struck at him (see choose)
  const had = new Set(), struck = new Map();
  const api = { list: [], cap: 0 };
  api.reset = () => { C.clear(); api.list = []; planner = null; had.clear(); struck.clear(); };

  // Size a card from the true rendered bounding box (including beams, stems, clefs, and ledger lines),
  // shrinking proportionally whenever width or tall vertical beaming would exceed the inner cream window.
  function sizeOf(e, letters, role, maxW = Infinity) {
    const rawSp = sp;
    const padLeftSp = e.padLeft || 0;
    const padRightSp = e.padRight || 0;
    const eHigh = e.high != null ? e.high : -0.6;
    const eLow = e.low != null ? e.low : 4.6;
    const sidePad = 11 * z;
    const frameTop = (role === "bell" ? 6 : 10) * z;
    const frameBot = (role === "bell" ? 2.5 : 4.5) * z;
    const rawContentW = (e.w + padLeftSp + padRightSp) * rawSp;
    const rawSpanY = Math.max(4.6, eLow) - Math.min(0, eHigh);
    const maxSpanY = role === "bell" ? 5.6 : 6.7;
    const fitX = rawContentW + sidePad * 2 > maxW ? Math.max(0.45, (maxW - sidePad * 2) / Math.max(1, rawContentW)) : 1;
    const fitY = rawSpanY > maxSpanY ? Math.max(0.56, maxSpanY / rawSpanY) : 1;
    const cs = rawSp * Math.min(fitX, fitY);

    const top = Math.max(1.15 * cs, (-eHigh + 0.38) * cs) + frameTop;
    const low = Math.max((role === "bell" ? 4.6 : 5.0) * cs, (eLow + 0.38) * cs);
    const below = (letters ? 2.0 * cs : 0) + frameBot;
    const strip = (role === "bell" ? 9 : 26) * z;
    const staffW = e.w * cs;
    const contentW = (e.w + padLeftSp + padRightSp) * cs;
    const w = Math.max((role === "bell" ? 84 : 112) * z, contentW + sidePad * 2);
    const staffOffX = -contentW / 2 + padLeftSp * cs;
    return {
      w,
      h: top + low + below + strip,
      top,
      staffW,
      staffOffX,
      low,
      strip,
      sp: cs,
      clipX: 8.5 * z,
      clipTop: 8.5 * z,
    };
  }

  // which notes have been played, and which may come now
  const marks = (g, p) => {
    const A = g.attack, next = A.chord < p.chords.length ? wants(p, A) : [];
    return { next, done: p.notes.map((_, i) => (p.chords.findIndex((k) => k.includes(i)) < A.chord || A.got.includes(i))) };
  };

  api.step = (g, stage, f, engraved, letters, dt) => {
    const V = f.view, P = f.project;
    z = V.card || 1; sp = cfg.look.staffSpace * z;
    for (const c of C.values()) c.keep = false;
    const wanted = [];
    let nearestActive = null;
    if (g.attack) {
      let at = Infinity;
      for (const e of g.enemies) if (alive(e) && e.phrase === g.attack.phrase && onScreen(g, e) && !spoken(g, e)) {
        const d = Math.abs(e.x - g.wizard.x);
        if (d < at) { at = d; nearestActive = e.id; }
      }
    }
    clock = g.t ?? clock + (dt || 0);
    api.cap = capOf(g, V, engraved, letters);
    const show = choose(g, stage, engraved, nearestActive);

    for (const e of g.enemies) {
      if (!alive(e) || !e.phrase || !onScreen(g, e) || !show.has(e.id)) continue;
      const a = stage.actors.get(e.id), eng = engraved.get(g.phrases[e.phrase].sheet);
      if (!a || !eng) continue;
      let c = C.get(e.id);
      if (!c) { c = { id: e.id, born: 0, x: 0, y: 0, done: 0, wrong: 0, flashes: [], hp: e.hp }; C.set(e.id, c); }
      if (c.gone) c.born = 0;                                  // (back from among those with none: it comes as any card does)
      c.keep = true; c.gone = 0;
      c.born += dt;
      c.eng = eng;
      c.kind = a.kind;
      c.unit = g.P.damage; c.boss = !!e.K.boss;
      c.golden = e.golden;
      c.phrase = e.phrase;
      c.still = e.kind === "baron" ? e.boss : null;
      c.letters = letters;
      Object.assign(c, sizeOf(eng, letters, null, V.w * 0.9), { k: z });
      c.hpTo = Math.max(0, e.hp - (e.faith || 0)); c.maxHp = e.maxHp;      // (the priest's: what is still to turn)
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
      c.hx = head.x; c.hy = head.y;                          // the thread goes to the head itself, hops and all
      c.tip = c.still ? P(a.x, a.z, a.tall * 0.95) : null;
      if (c.still) follow(c, c.still.cx + 40, 0.5, a.tall * 0.86, dt);
      else follow(c, a.x, a.z, (a.mode === "hop" ? 0 : a.y) * (e.K.boss ? 0.25 : 1) + a.tall, dt);
      c.home = P(c.wx, c.wz, c.wh);
      c.depth = c.still ? 1 : a.z;
      c.gap = Math.abs(e.x - g.wizard.x);
      c.rank = e.K.boss ? 1 : 2;
      c.gone2 = c.spoken ? (c.gone2 || 0) + dt : 0;
      wanted.push(c);                                       // (one that is spoken stays where it is while it fades)
    }

    // the green notes of the hurt, and a bell's own note
    const small = (id, role, phrase, x, zLane, h, o) => {
      const eng = engraved.get(g.phrases[phrase].sheet);
      if (!eng) return;
      let c = C.get(id);
      if (!c || c.phrase !== phrase) { c = { id, born: 0, x: 0, y: 0, done: 0, wrong: 0, flashes: [], hp: o.hp || 0 }; C.set(id, c); }
      Object.assign(c, { keep: true, role, eng, kind: "swordsman", phrase, letters, golden: false, spoken: false, far: false, queued: false, met: !!o.met, maxHp: o.maxHp || 1, boss: false, call: !!o.call }, sizeOf(eng, letters, role, V.w * 0.9), { k: z });
      c.born += dt;
      c.hp += ((o.hp || 0) - c.hp) * Math.min(1, dt * 12);
      c.active = o.active; c.target = false; c.play = c.active ? marks(g, g.phrases[phrase]) : null;
      c.done = Math.max(0, c.done - dt * 7);
      c.lit = (c.lit || 0) + ((c.active ? 1 : 0) - (c.lit || 0)) * Math.min(1, dt * 14);
      c.wrong = Math.max(0, c.wrong - dt * 1.6);
      for (let i = c.flashes.length - 1; i >= 0; i--) { c.flashes[i].t += dt; if (c.flashes[i].t > 0.5) c.flashes.splice(i, 1); }
      const head = P(x, zLane, h);
      c.tip = o.tip || null;
      c.hx = head.x; c.hy = head.y;
      follow(c, x, zLane, h, dt);
      c.home = P(c.wx, c.wz, c.wh);
      c.depth = zLane;
      c.gap = Math.abs(x - g.wizard.x);
      c.rank = role === "bell" ? 0 : 3;                       // a bell's note first, a friend's last
      wanted.push(c);
    };
    for (const e of g.allies) { if (e.hp <= 0 || !e.phrase || !onScreen(g, e)) continue; const a = stage.actors.get(e.id); if (a) small(e.convert ? "v" + e.id : e.id, "ally", e.phrase, a.x, a.z, (e.convert ? a.y || 0 : 0) + a.tall, { hp: e.hp, maxHp: e.maxHp, active: !!g.attack && g.attack.phrase === e.phrase, call: !!e.convert }); }      // (a priest's convert: its own card)
    // (a ring circles; its note stays over the spot it circles)
    let nth = 0;
    for (const s of g.spells) if (s.phrase && (s.loop || onScreen(g, s))) { if (s.loop) small("s" + s.id, "bell", s.phrase, s.cx + (nth++ ? 130 : -60), 0.2, 250, { active: false, met: s.met != null, tip: P(s.x, s.z, 96) }); else small("s" + s.id, "bell", s.phrase, s.x, s.z, 96, { active: false, met: s.met != null }); }
    for (const [id, c] of C) if (!c.keep) { c.gone = (c.gone || 0) + dt; c.done = 1; c.ref = null; if (c.gone > 0.25) C.delete(id); }

    place(wanted, g, stage, f, Math.max(0, dt || 0));

    // painted from the back of the street to the front, so a nearer creature's card is in front;
    // the one being played on top, and one that is going under everything
    api.list = [...C.values()]
      .filter((c) => c.eng)
      .sort((a, b) => (b.spoken || b.gone ? 1 : 0) - (a.spoken || a.gone ? 1 : 0) || (a.lit > 0.05 ? 1 : 0) - (b.lit > 0.05 ? 1 : 0) || (a.depth ?? 0) - (b.depth ?? 0) || b.gap - a.gap);
  };

  /* ------------------------------------------------------------------ how many --
     No more creatures have their music up than cards stand side by side in one row over the street
     where they would sit (api.cap of them: from a card's width behind him, where the camera keeps him,
     to the right edge of the screen, over the width of this level's cards at this size), so that none
     need stand on another. The creatures nearest him have theirs; those further back (to the right, as
     they come) have none, and no thread, till one before them falls or they come nearer: then theirs
     comes as any card comes. Whoever he is playing keeps its card, and so does whoever is striking at
     him or could now (winding up a blow, a throw or a charge, diving or charging, or at arm's length),
     for HOLD seconds after: he is never hit by something he cannot play against. Should more than
     api.cap of them be able to, they all have theirs. One further back takes the card of one nearer only
     when it is clearly the nearer (by SWAP), so no card comes and goes as two creatures pass each other.
     A boss's card, a friend's and a bell's are not counted: they are there as always. */
  const HOLD = 0.5, SWAP = 110;
  const away = (g, e) => Math.hypot(Math.abs(e.x - g.wizard.x), e.y || 0);     // (one up on a ledge is farther)
  function capOf(g, V, engraved, letters) {
    const ws = [];
    for (const [id, p] of Object.entries(g.phrases || {})) {
      const eng = !id.includes(":") && engraved.get(p.sheet);          // (an enemy's music: not a friend's, a bell's or a ghost's)
      if (eng) ws.push(sizeOf(eng, letters, null, V.w * 0.9).w);
    }
    ws.sort((a, b) => a - b);
    const w = ws.length ? ws[ws.length >> 1] : 200 * z, M = 10 * z, row = V.w * (1 - g.cfg.screen.wizardAt) + w - 8;
    return Math.max(2, Math.floor((row + M) / (w + M)));
  }
  // striking at him, or able to now (see moveEnemy, flying, charging and throwing in core.js)
  function threat(g, e) {
    const K = e.K || {}, w = g.wizard;
    if (e.cast >= 0 || e.mode === "charge" || e.mode === "dive" || (e.wind >= 0 && !e.prey)) return true;
    if (e.up || e.drop || !(K.reach > 0)) return false;
    const gap = Math.abs(e.x - w.x), more = g.cfg.crowd.grace;
    if (K.fly) return gap <= K.reach + 92 + more;                    // (hovering beside him, each at a distance of its own)
    return gap <= K.reach + more && Math.abs(e.z - w.z) <= g.cfg.street.hitDepth + 0.04;
  }
  function choose(g, stage, engraved, target) {
    const show = new Set(), must = [], spare = [], A = g.attack;
    for (const e of g.enemies) {
      if (!alive(e) || !e.phrase || !onScreen(g, e)) continue;
      if (e.K.boss) { show.add(e.id); continue; }
      if (!stage.actors.get(e.id) || !engraved.get(g.phrases[e.phrase]?.sheet)) continue;
      if (threat(g, e)) struck.set(e.id, clock);
      const was = had.has(e.id);
      if (spoken(g, e)) { if (was) show.add(e.id); continue; }                         // its end in the air: as it was
      const played = e.id === target || (A && A.target === e.id) || (A && A.phrase === e.phrase && was);
      (played || clock - (struck.get(e.id) ?? -Infinity) <= HOLD ? must : spare).push(e);
    }
    const near = (a, b) => away(g, a) - away(g, b);
    spare.sort(near);
    const slots = Math.max(0, api.cap - must.length);
    const keep = spare.filter((e) => had.has(e.id)).slice(0, slots), rest = spare.filter((e) => !keep.includes(e));
    while (keep.length < slots && rest.length) keep.push(rest.shift());
    keep.sort(near);
    while (rest.length && keep.length && away(g, rest[0]) < away(g, keep[keep.length - 1]) - SWAP) {
      rest.push(keep.pop()); keep.push(rest.shift()); keep.sort(near); rest.sort(near);
    }
    for (const e of [...must, ...keep]) show.add(e.id);
    had.clear(); for (const id of show) had.add(id);
    for (const id of [...struck.keys()]) if (clock - struck.get(id) > HOLD) struck.delete(id);
    return show;
  }

  /* ------------------------------------------------------------------ the places --
     Where each card goes, so that every creature's music is over it and no card ever covers another.
     1. Its home is right over its creature's head. The creature is followed in the world (eased by a
        few hundredths of a second, and not up and down with a hop) and put on the screen with this
        frame's camera, so a card never trails a walking creature or a panning camera.
     2. The cards are layered like the street: of two cards one over the other, the nearer creature's
        is always the lower one (and painted in front), and a card from further back is always higher.
     3. The place it would rather be is kept as an offset from that home. It is chosen when the card
        comes, and chosen again only when it must: when a card before it is given a place that meets
        it or is the wrong way round with it, or when it has been held off its place for a while. Then
        it is the free place nearest its home: up rather than aside, and not one it could reach only by
        passing through another card (two the wrong way round part sideways first). The cards choose in
        turn: a bell's note, a boss, then the creatures from the front of the street to the back. A card
        that is coming may take a place near its creature from one or two others, who go elsewhere.
        Whenever a card comes, and every half second, a layout for them all is worked out afresh, the
        threads as short as can be, and taken if they are clearly shorter than now and it still fits;
        and one card at a time that is far from its creature takes a clearly nearer free place. So the
        threads stay short where there is room, and none changes its mind from one frame to the next.
     4. Every frame each card is carried along with its creature and glides a little toward that place
        (critically damped, at a speed an eye can follow). Then no two may meet: for each two, the way
        they are apart now (side by side, or one over the other) is kept, so they slide round each
        other's edges and never through, and the way changes only while they are apart both ways at
        once. Two that are the wrong way round (a creature came forward) slide apart sideways, and the
        card from further back goes up past the other. Should the street be too full for them to part so
        within UNTANGLE seconds, one of the two (the card from further back first; never the one being
        played), or else both, fade where they are and come back where they are the right way round with
        every card, as a card that comes does: only to a place free now (one the others are on their way
        to, at a pinch, and they choose again; at a greater pinch one only just clear of them, and they
        part gently), which is kept for it meanwhile. With no such place they keep trying. Should its
        place be gone once it has faded, it comes back within BACK seconds wherever there is room (its
        music matters more), and goes aside no more for COOL seconds. The cards are moved the least they
        must to keep apart, never more than the frame's own walk and glide: no card jumps, and none is
        pushed to and fro.
     With no room on the whole screen for a new card, the creature farthest from him waits for its
     music (a small tag over its head says so) and gets it as soon as there is room. */
  const GLIDE = 0.42, FAST = 240, KEEP = 90, AT = 16, MEND = 150, DEEP = 0.03, UNTANGLE = 0.8, BACK = 0.3, COOL = 3;
  const DX = [0, 30, -30, 60, -60, 95, -95, 135, -135, 180, -180, 230, -230, 290, -290, 360, -360, 440, -440, 540, -540, 660, -660];

  // critically damped: toward the target, quickly at first, then gently, and never past it
  function ease(cur, vel, to, time, dt) {
    const w = 2 / time, k = w * dt, d = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
    const ch = cur - to, tmp = (vel + w * ch) * dt;
    return [to + (ch + tmp) * d, (vel - w * tmp) * d];
  }
  function follow(c, x, zz, h, dt) {
    if (c.wx == null) { c.wx = x; c.wz = zz; c.wh = h; c.vwx = c.vwz = c.vwh = 0; return; }
    if (!(dt > 0)) return;
    [c.wx, c.vwx] = ease(c.wx, c.vwx, x, 0.05, dt);
    [c.wz, c.vwz] = ease(c.wz, c.vwz, zz, 0.12, dt);
    [c.wh, c.vwh] = ease(c.wh, c.vwh, h, 0.22, dt);
  }

  function place(cards, g, stage, f, dt) {
    const V = f.view, P = f.project, topLimit = f.cardTop, floor = V.base - 6, M = 10 * z;
    const box = (c, x, y) => ({ l: x - c.w / 2, r: x + c.w / 2, t: y - c.h, b: y, x, y });
    const hits = (p, q, m = M) => p.l < q.r + m && p.r > q.l - m && p.t < q.b + m && p.b > q.t - m;
    const overlap = (p, q) => p.l < q.r && p.r > q.l && p.t < q.b && p.b > q.t;
    // what stands on the glass (the plates at the top, his friends, the ghosts' portraits) is no place for a card
    const covered = (b) => (f.block || []).some((k) => b.l < k.r && b.r > k.l && b.t < k.b && b.b > k.t);
    // heads are worth seeing: a card may cover one, but it would rather not
    const heads = [];
    for (const a of stage.actors.values()) if (a.dead < 0 && a.seen) { const h = P(a.x, a.z, a.y + a.tall); heads.push({ l: h.x - a.K.wide * 0.45, r: h.x + a.K.wide * 0.45, t: h.y, b: h.y + a.tall * 0.85, w: 0.05 }); }
    { const w = P(g.wizard.x, g.wizard.z, stage.wiz.tall); heads.push({ l: w.x - 50, r: w.x + 80, t: w.y, b: w.y + stage.wiz.tall * 0.9, w: 0.07 }); }
    // the street's order: a is further back than b; and two boxes that are the wrong way round (one over the
    // other, the card from further back the lower; t: how near they may come before it counts)
    const behind = (a, b) => a.depth < b.depth - DEEP;
    const wrong = (c, b, o, q, t = 0.5) => b.l < q.r && b.r > q.l && (behind(c, o) ? b.y > q.t - M + t : behind(o, c) ? q.y > b.t - M + t : false);
    // a place that would have two cards pass through each other on their way: side by side now and side by
    // side there, but the other way round; or one over the other now and there, the other way up. Two that
    // are the wrong way round now must first part sideways: their places are side by side, as they are now
    const flip = (c, b, o, q) => {
      if (!c.now || !o.now) return false;
      const n = c.now, m = o.now;
      if (wrong(c, n, o, m)) return (b.l < q.r + M && b.r > q.l - M) || (b.x - q.x) * (n.x - m.x) < 0;
      if (n.t < m.b + M && n.b > m.t - M && b.t < q.b + M && b.b > q.t - M) return (b.x - q.x) * (n.x - m.x) < 0;
      return n.l < m.r + M && n.r > m.l - M && b.l < q.r + M && b.r > q.l - M && (b.y - q.y) * (n.y - m.y) < 0;
    };
    const cover = (b) => { let s = 0; for (const h of heads) { const ow = Math.min(b.r, h.r) - Math.max(b.l, h.l), oh = Math.min(b.b, h.b) - Math.max(b.t, h.t); if (ow > 0 && oh > 0) s += ow * oh * h.w; } return s; };

    for (const c of cards) {
      c.lo = c.w / 2 + 8; c.hi = Math.max(c.lo, V.w - c.w / 2 - 8);
      c.minY = topLimit + c.h; c.maxY = Math.max(c.minY, floor);
      c.base = clamp(c.home.y - AT, c.minY, c.maxY);            // its bottom edge, right over the head
      // where it is: where it was, carried along with its creature since (null: not on the screen)
      c.qx = c.ref ? c.ref.x + c.home.x - c.ref.hx : null; c.qy = c.ref ? c.ref.y + c.home.y - c.ref.hy : null;
      c.now = c.ref ? box(c, clamp(c.qx, c.lo, c.hi), clamp(c.qy, c.minY, c.maxY)) : null;
      c.moved = (c.moved || 0) + dt;
      c.cool = Math.max(0, (c.cool || 0) - dt);
    }
    const live = cards.filter((c) => !c.spoken);
    const order = [...live].sort((a, b) => a.rank - b.rank || b.depth - a.depth || a.gap - b.gap || (String(a.id) > String(b.id) ? 1 : -1));
    const pref = (c) => box(c, clamp(c.home.x + c.px, c.lo, c.hi), clamp(c.base + c.py, c.minY, c.maxY));

    // what a place costs c: the way from its home (up is cheaper than aside, under its head dear), the
    // heads it covers, and a little of the way from where it is now
    const costOf = (c, b, travel = 0.3) => {
      let k = Math.abs(b.x - c.home.x) + (b.y <= c.base ? (c.base - b.y) * 0.75 : (b.y - c.base) * 4 + 160) + cover(b);
      if (c.now) k += travel * (Math.abs(b.x - c.now.x) + Math.abs(b.y - c.now.y));
      return k;
    };
    // can it glide there in a straight line, past every card as it is now?
    const clear = (c, b) => {
      if (!c.now) return true;
      const n = Math.ceil(Math.hypot(b.x - c.now.x, b.y - c.now.y) / (Math.min(c.w, c.h) * 0.3));
      for (let i = 1; i < n; i++) {
        const q = box(c, c.now.x + ((b.x - c.now.x) * i) / n, c.now.y + ((b.y - c.now.y) * i) / n);
        for (const o of cards) if (o !== c && o.now && overlap(q, o.now)) return false;
      }
      return true;
    };
    // the best free place for c, the others' places being taken (and, for a card that is coming, where
    // the others are now as well: a card never comes on top of another, nor the wrong way round with it).
    // Not one it would reach only by passing through another card, unless there is no other (loose). With
    // skip, a card that is going too: where it is now does not count; m: how near the others as they are
    // now it may be
    function find(c, taken, coming, travel, loose = false, skip = null, m = M) {
      let best = null;
      const tryAt = (x0, y) => {
        const x = clamp(x0, c.lo, c.hi);
        if (y > c.maxY + 0.5 || y < c.minY - 0.5) return;
        const b = box(c, x, y);
        if (covered(b) || taken.some((o) => o.c !== c && (hits(b, o.b) || wrong(c, b, o.c, o.b) || (!loose && flip(c, b, o.c, o.b))))) return;
        if (coming && cards.some((o) => o !== c && o !== skip && o.now && (hits(b, o.now, m) || wrong(c, b, o, o.now)))) return;
        let k = costOf(c, b, travel);
        if (best && k >= best.cost) return;
        if (!clear(c, b)) k += 250;                            // a way round another card is longer
        if (!best || k < best.cost) best = { cost: k, b };
      };
      for (const dx of DX) {
        const x = clamp(c.home.x + dx, c.lo, c.hi), ys = [c.base];
        for (const o of taken) if (o.b.l < x + c.w / 2 + M && o.b.r > x - c.w / 2 - M) ys.push(o.b.t - M);       // just over one already there
        for (let k = 1; k <= 8; k++) ys.push(c.base - k * 48);
        ys.push(c.base + 64, c.base + 128);                     // lower than its head only when there is no other room
        for (const y of ys) tryAt(x, y);
      }
      if (!best) for (let x = c.lo; x <= c.hi + 0.5; x += 36) for (let y = c.maxY; y >= c.minY - 0.5; y -= 24) tryAt(x, y);       // anywhere free
      if (!best && !loose && c.now) return find(c, taken, coming, travel, true, skip, m);
      return best;
    }

    // where a card that is coming can be put now when its place is not free yet: clear of every card as it
    // is now, as near its place as can be (and no further from it than `far`), and it glides there. The
    // right way round with each card if it can be, and then rather not on the far side of a card it would
    // have to pass on its way (T: where the others are going); after a quarter of a second with no such
    // room, anywhere clear (its music matters more). One that went aside to be the right way round comes
    // back only so, for as long as it goes aside (see BACK)
    function door(c, b, T = null, far = Infinity) {
      let best = null, any = null, good = null;
      const pass = (q) => T && cards.some((o) => { const t = o !== c && o.now && T.get(o); return t && q.t < o.now.b + M && q.b > o.now.t - M && b.t < t.b + M && b.b > t.t - M && (q.x - o.now.x) * (b.x - t.x) < 0; });
      for (let x = c.lo; x <= c.hi + 0.5; x += 24) for (let y = c.maxY; y >= c.minY - 0.5; y -= 16) {
        const q = box(c, x, y), k = Math.abs(x - b.x) + Math.abs(y - b.y);
        if (Math.hypot(x - b.x, y - b.y) > far) continue;
        if ((good && k >= good.k) || covered(q) || cards.some((o) => o !== c && o.now && hits(q, o.now))) continue;
        if (!any || k < any.k) any = { k, x, y };
        if (cards.some((o) => o !== c && o.now && wrong(c, q, o, o.now))) continue;
        if (!best || k < best.k) best = { k, x, y };
        if (!pass(q)) good = { k, x, y };
      }
      return good || best || (c.waitT >= 0.25 && !c.aside ? any : null);
    }

    // the places they would rather be: kept while no card before them is given a place that meets
    // them (a little, as creatures jostle, does not count), chosen again when they must
    const taken = [], redo = [], waits = new Set();
    // one that goes aside, to be the right way round, fades first (unless it is now being played), and the
    // place it is to come back to is kept for it before any other card's: none goes there meanwhile. One
    // that has found no place the right way round within BACK seconds comes back wherever there is room
    // (and sends no other away for it), and goes aside no more for a while
    const kept = (c) => box(c, clamp(c.home.x + c.asideTo.px, c.lo, c.hi), clamp(c.base + c.asideTo.py, c.minY, c.maxY));
    for (const c of order) {
      if (c.aside && (c.target || c.lit > 0.3)) c.aside = false;
      if (c.aside && c.waitT > BACK) { c.aside = false; c.cool = COOL; c.back = true; }
      if (!c.aside) c.asideTo = null;
      else if (c.ref && c.asideTo) taken.push({ c, b: kept(c) });
    }
    for (const c of order) {
      // one that waits, waits until its card has gone from where it was, and a moment more if it was sent
      if (c.waitT > 0 && (c.ref || (c.sent && c.waitT < 0.6))) { waits.add(c); continue; }
      if (c.aside && c.ref) { waits.add(c); continue; }
      if (c.px == null || !c.ref || c.held > 1.5) { c.held = 0; redo.push(c); continue; }
      const b = pref(c), slack = -Math.min(c.w, c.h) * 0.25;
      if (covered(b) || taken.some((o) => hits(b, o.b, slack) || wrong(c, b, o.c, o.b))) { redo.push(c); continue; }
      taken.push({ c, b });
    }
    // a card that is coming may take a place near its creature from one or two cards that chose after it
    // (further back in the street, none being played; with `any`, nearer ones too), who go to the best free
    // places left. The nearest places first, and only the first few that would move others are worked out
    function claim(c, taken, bound, any = false) {
      let best = null, tries = 0;
      const idx = order.indexOf(c);
      const movable = (q) => (any || order.indexOf(q.c) > idx) && !(q.c.lit > 0.3) && !q.c.target && q.c.ref && !q.c.aside && q.c.rank >= c.rank;
      const cand = [];
      for (const dx of DX) {
        const x = clamp(c.home.x + dx, c.lo, c.hi);
        for (let k = 0; k <= 6; k++) {
          const y = c.base - k * 48;
          if (y < c.minY - 0.5 || y > c.maxY + 0.5) continue;
          const b = box(c, x, y), cost = costOf(c, b, 0);
          if (cost < bound && !covered(b)) cand.push({ cost, b });
        }
      }
      cand.sort((p, q) => p.cost - q.cost);
      for (const { cost, b } of cand) {
        if ((best && cost >= best.cost) || tries >= 6) break;
        const hit = taken.filter((q) => hits(b, q.b) || wrong(c, b, q.c, q.b));
        if (!hit.length || hit.length > 2 || !hit.every(movable)) continue;
        tries++;
        const rest = taken.filter((q) => !hit.includes(q)); rest.push({ c, b });
        let tot = cost, ok = true; const moves = [];
        for (const q of hit) { const f = find(q.c, rest, false, 0.3); if (!f) { ok = false; break; } tot += f.cost - costOf(q.c, q.b, 0.3); rest.push({ c: q.c, b: f.b }); moves.push([q, f.b]); }
        if (ok && (!best || tot < best.cost)) best = { cost: tot, b, moves };
      }
      return best;
    }
    let sent = 0;
    for (const c of redo) {
      // (one that went aside comes back to the place kept for it, if no card is on it and it is still the right
      // way round with them all)
      const k = c.aside && c.asideTo && !c.ref ? kept(c) : null;
      let best = k && !covered(k) && !taken.some((o) => o.c !== c && !o.c.ref && (hits(k, o.b) || wrong(c, k, o.c, o.b))) && !cards.some((o) => o !== c && o.now && (overlap(k, o.now) || wrong(c, k, o, o.now))) ? { b: k, cost: costOf(c, k) } : find(c, taken, !c.ref);
      if (!c.ref && !c.role && !c.aside) {
        let cl = claim(c, taken, best ? best.cost - 120 : Infinity);
        // (with no room for it anywhere near its creature, from nearer creatures' cards too: a creature far
        // back that comes late would otherwise find the room over it all taken by the cards in front)
        if (!cl && !best) { const to = find(c, taken, false); if (!to || to.cost > 400) cl = claim(c, taken, to ? to.cost - 120 : Infinity, true); }
        if (cl && (!best || cl.cost < best.cost - 120)) {
          // (it comes in where there is room, not far from that place, if that place is not free yet)
          const free = !cards.some((o) => o !== c && o.now && (hits(cl.b, o.now) || wrong(c, cl.b, o, o.now)));
          const at = free ? null : door(c, cl.b, null, c.w * 2);
          if (free || at) {
            for (const [q, b] of cl.moves) { q.c.px = b.x - q.c.home.x; q.c.py = b.y - q.c.base; q.c.moved = 0; q.c.held = 0; q.b = b; }
            c.px = cl.b.x - c.home.x; c.py = cl.b.y - c.base; c.moved = 0; c.enter = at; c.aside = c.back = false;
            taken.push({ c, b: cl.b });
            continue;
          }
        }
      }
      // (one that must choose again and finds only a much worse place stays where it is, if that is free)
      if (best && c.ref && costOf(c, best.b, 0) > costOf(c, c.now, 0) + 100 && !covered(c.now) && !taken.some((o) => hits(c.now, o.b) || wrong(c, c.now, o.c, o.b))) best = null;
      if (!best && c.ref) best = { b: c.now };                // nowhere better: it stays where it is, and the others make way
      if (!best) {
        const to = find(c, taken, false), at = to ? door(c, to.b) : c.back ? door(c, box(c, c.home.x, c.base)) : null;
        if (at) { best = to || { b: box(c, at.x, at.y) }; c.enter = at; }
      }
      if (!best) {
        // a card that is coming waits for room; with none on the whole screen, a friend's notes step
        // back, or else the creature farthest from him waits instead (never the one being played; and
        // none for one that went aside: it only waits)
        if (!sent && !c.role && !c.aside && !c.back && !find(c, taken, false)) {
          const far = taken
            .filter((o) => !o.c.aside && (o.c.rank === 3 || (o.c.rank === 2 && !c.role && o.c.gap > c.gap + 60 && !(o.c.lit > 0.3) && !o.c.target)))
            .sort((a, b) => b.c.rank - a.c.rank || b.c.gap - a.c.gap)[0];
          if (far) { taken.splice(taken.indexOf(far), 1); waits.add(far.c); far.c.sent = true; sent++; }
        }
        waits.add(c);
        continue;
      }
      c.px = best.b.x - c.home.x; c.py = best.b.y - c.base; c.moved = 0; c.aside = c.back = false;
      taken.push({ c, b: best.b });
    }
    // one card at a time that is far from its creature takes a clearly nearer free place
    for (const o of taken) {
      const c = o.c;
      if (c.moved < 1 || !c.ref || waits.has(c)) continue;
      const others = taken.filter((p) => p !== o), cur = costOf(c, o.b, 0);
      c.moved = 0.6;                                           // (it looks again a little later)
      if (cur < KEEP) continue;
      const best = find(c, others, false, 0);
      if (best && best.cost < cur - KEEP) { c.px = best.b.x - c.home.x; c.py = best.b.y - c.base; c.moved = 0; o.b = best.b; }
      break;
    }

    // whenever a card has come, and every half second while none waits, a new layout for them all is
    // worked out (see plan). For a card that is coming it is worked out at once, so that the card comes
    // to its new place; otherwise for a millisecond and a half a frame, over as many frames as it takes
    planT += dt;
    const fresh = taken.some((o) => !o.c.ref);
    if (taken.length > 1 && !waits.size && (fresh || (!planner && planT >= 0.5))) { planT = 0; planner = { gen: plan(), fresh, ids: new Set(taken.map((o) => o.c.id)) }; }
    if (planner) {
      const t0 = performance.now();
      let r;
      do r = planner.gen.next(); while (!r.done && (planner.fresh || performance.now() - t0 <= 1.5));
      if (r.done) {
        const Pn = r.value, { fresh: fr, ids } = planner;
        planner = null;
        // taken only if its threads are clearly shorter, and only if it still fits the street as it is now
        if (Pn && Pn.tot < Pn.now - (fr ? 60 : Math.max(150, Pn.now * 0.1)) && taken.every((o) => ids.has(o.c.id) && !o.c.aside)) {
          const nb = new Map();
          for (const { s: q, b } of Pn.L) {
            const o = taken.find((t) => t.c === q.c);
            if (!o || o.c.lit > 0.3 || o.c.target) continue;
            const c = o.c;
            nb.set(o, box(c, clamp(c.home.x + b.x - q.home.x, c.lo, c.hi), clamp(c.base + b.y - q.base, c.minY, c.maxY)));
          }
          const at = (o) => nb.get(o) || o.b;
          // (as loosely as places are kept: the creatures have jostled a little since)
          let ok = taken.every((o) => !nb.has(o) || (!covered(at(o)) && taken.every((p) => p === o || !(hits(at(o), at(p), -Math.min(o.c.w, o.c.h) * 0.25) || wrong(o.c, at(o), p.c, at(p), 6)))));
          // (one that is only coming now comes in where there is room, if its new place is not free yet)
          const enter = new Map(), T = new Map(taken.map((t) => [t.c, at(t)]));
          for (const [o, b] of nb) {
            if (!ok || o.c.ref || !cards.some((p) => p !== o.c && p.now && (hits(b, p.now) || wrong(o.c, b, p, p.now)))) continue;
            const e = door(o.c, b, T, o.c.w * 2);
            if (e) enter.set(o.c, e); else ok = false;
          }
          if (ok) for (const [o, b] of nb) { const c = o.c; c.px = b.x - c.home.x; c.py = b.y - c.base; c.moved = 0; c.held = 0; o.b = b; if (enter.has(c)) c.enter = enter.get(c); else if (!c.ref) c.enter = null; }
        }
      }
    }
    // A layout for them all, as the cards were when it was begun, with the threads as short as can be.
    // The cards are put one at a time, each in the free place nearest its creature (the front of the
    // street first; and three times more in an order a little shuffled, the best of the four kept); each
    // is then moved, twice over, to the best place left it by the others; and the three farthest from their
    // creatures each try a place nearer, the one or two cards there going to the best places left them.
    // No card is planned to pass through another on its way, and a little of the way counts against a place.
    // It yields after each place it works out, so that it can be spread over frames
    function* plan() {
      const S = taken.map((o) => ({ c: o.c, b: o.b, home: { x: o.c.home.x, y: o.c.home.y }, base: o.c.base, now: o.c.ref ? o.c.now : null, w: o.c.w, h: o.c.h, lo: o.c.lo, hi: o.c.hi, minY: o.c.minY, maxY: o.c.maxY, depth: o.c.depth, rank: o.c.rank, fixed: o.c.lit > 0.3 || !!o.c.target }));
      let seed = 12345; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      // its thread (the card's bottom edge may be anywhere over the head), and dearly under the head
      const thread = (c, x, y) => Math.hypot(Math.max(0, Math.abs(x - c.home.x) - (c.w / 2 - 20)), Math.max(0, c.home.y - y + 3)) + (y > c.base ? (y - c.base) * 1.5 + 40 : 0);
      const lb = (c, x, y) => thread(c, x, y) + (c.now ? 0.07 * Math.hypot(x - c.now.x, y - c.now.y) : 0);
      const pc = (c, b) => lb(c, b.x, b.y) + cover(b);
      const lead = (c, b) => thread(c, b.x, b.y) + cover(b);
      const okAt = (c, b, list) => !covered(b) && !list.some((o) => o.s !== c && (hits(b, o.b) || wrong(c, b, o.s, o.b) || flip(c, b, o.s, o.b)));
      // the best free place for c, the others in list being where they are, tried on a grid
      const grid = (c, list) => {
        let best = null;
        const tryAt = (x0, y0) => {
          const x = clamp(x0, c.lo, c.hi), y = clamp(y0, c.minY, c.maxY), l = lb(c, x, y);
          if (best && l >= best.k) return;
          const b = box(c, x, y), k = l + cover(b);
          if (best && k >= best.k) return;
          if (okAt(c, b, list)) best = { k, b };
        };
        const xs = [c.home.x]; for (const d of DX) xs.push(c.home.x + d);
        for (const o of list) xs.push(o.b.r + M + c.w / 2, o.b.l - M - c.w / 2);
        const ys = [c.base]; for (let y = c.base - 24; y >= c.minY; y -= 24) ys.push(y);
        for (let y = c.base + 40; y <= c.maxY; y += 40) ys.push(y);
        ys.push(c.minY); for (const o of list) ys.push(o.b.t - M, o.b.b + M + c.h);
        for (const x of xs) for (const y of ys) tryAt(x, y);
        return best;
      };
      // the same, quicker: for each way aside, the heights that are free there are worked out from the
      // others (what they cover, the street's order, and the way each is passed), and only the best of
      // those heights is tried (should that miss by a hair, the grid)
      const best1 = (c, list) => {
        const n = c.now, hw = c.w / 2, H = c.h;
        const xs = [];
        const add = (x0) => { const x = clamp(x0, c.lo, c.hi), ax = Math.max(0, Math.abs(x - c.home.x) - (hw - 20)); xs.push([Math.hypot(ax, Math.max(0, c.home.y - c.base + 3)) + (n ? 0.07 * Math.abs(x - n.x) : 0), x]); };
        add(c.home.x); for (const d of DX) add(c.home.x + d);
        for (const o of list) { add(o.b.r + M + hw); add(o.b.l - M - hw); }
        xs.sort((a, b) => a[0] - b[0]);
        let best = null, last = NaN;
        const F = [];
        for (const [lx, x] of xs) {
          if (best && lx >= best.k) break;
          if (x === last) continue;
          last = x;
          const l = x - hw, r = x + hw;
          F.length = 0;
          for (const o of list) {
            const q = o.b, s = o.s;
            if (s === c) continue;
            const hx = l < q.r + M && r > q.l - M;
            if (hx) F.push(q.t - M, q.b + M + H);
            if (l < q.r && r > q.l) { if (behind(c, s)) F.push(q.t - M + 0.5, Infinity); else if (behind(s, c)) F.push(-Infinity, q.y + H + M - 0.5); }
            if (n && s.now) {
              const m = s.now;
              if (wrong(c, n, s, m)) { if (hx || (x - q.x) * (n.x - m.x) < 0) F.push(-Infinity, Infinity); continue; }
              if (n.t < m.b + M && n.b > m.t - M && (x - q.x) * (n.x - m.x) < 0) F.push(q.t - M, q.b + M + H);
              if (hx && n.l < m.r + M && n.r > m.l - M && n.y !== m.y) { if (n.y < m.y) F.push(q.y, Infinity); else F.push(-Infinity, q.y); }
            }
          }
          for (const k of f.block || []) if (l < k.r && r > k.l) F.push(k.t, k.b + H);
          // the free heights: what is left of the screen's own once the spans above are taken out
          const I = []; for (let i = 0; i < F.length; i += 2) I.push([F[i], F[i + 1]]);
          I.sort((a, b) => a[0] - b[0]);
          let y0 = c.minY;
          const segs = [];
          for (const [a, b] of I) {
            if (a >= y0 + 2e-6 && y0 <= c.maxY) segs.push([y0 + 1e-6, Math.min(a - 1e-6, c.maxY)]);
            if (b > y0) y0 = b;
            if (y0 > c.maxY) break;
          }
          if (y0 <= c.maxY) segs.push([Math.min(y0 + 1e-6, c.maxY), c.maxY]);
          for (const [a, b] of segs) {
            const ys = [clamp(c.base, a, b), a, b];
            if (n) ys.push(clamp(n.y, a, b), clamp(c.b.y, a, b));
            for (const hd of heads) if (l < hd.r && r > hd.l) for (const y of [hd.t, hd.b, hd.t + H, hd.b + H]) if (y > a && y < b) ys.push(y);
            for (const y of ys) {
              const k0 = lb(c, x, y);
              if (best && k0 >= best.k) continue;
              const bx = box(c, x, y), k = k0 + cover(bx);
              if (!best || k < best.k) best = { k, b: bx };
            }
          }
        }
        return best && !okAt(c, best.b, list) ? grid(c, list) : best;
      };
      const now = S.reduce((t, q) => t + pc(q, q.b), 0);
      let bestPlan = null;
      for (let it = 0; it < 4; it++) {
        const jit = S.map(() => rnd());
        const L = S.filter((q) => q.fixed).map((q) => ({ s: q, b: q.b }));
        const ord = S.filter((q) => !q.fixed).sort((a, b) => a.rank - b.rank || (b.depth - a.depth) + (it ? (jit[S.indexOf(a)] - jit[S.indexOf(b)]) * 0.2 : 0));
        let ok = true;
        for (const q of ord) { const f = best1(q, L); yield; if (!f) { ok = false; break; } L.push({ s: q, b: f.b }); }
        if (!ok) continue;
        for (let pass = 0; pass < 2; pass++) for (const o of L) { if (o.s.fixed) continue; const f = best1(o.s, L.filter((q) => q !== o)); yield; if (f && f.k < pc(o.s, o.b) - 1) o.b = f.b; }
        for (const o of [...L].filter((q) => !q.s.fixed && lead(q.s, q.b) > 90).sort((p, q) => lead(q.s, q.b) - lead(p.s, p.b)).slice(0, 3)) {
          const c = o.s;
          let bestE = null;
          for (const dx of [0, -c.w / 2, c.w / 2, -c.w, c.w]) for (const dy of [0, -(c.h + M), -2 * (c.h + M)]) {
            const b = box(c, clamp(c.home.x + dx, c.lo, c.hi), clamp(c.base + dy, c.minY, c.maxY));
            if (covered(b)) continue;
            const k0 = pc(c, b), cur = pc(c, o.b);
            if (k0 >= cur - 40) continue;
            const hit = L.filter((q) => q !== o && (hits(b, q.b) || wrong(c, b, q.s, q.b) || flip(c, b, q.s, q.b)));
            if (hit.some((q) => q.s.fixed || flip(c, b, q.s, q.b)) || hit.length > 3) continue;
            const rest = L.filter((q) => q !== o && !hit.includes(q)); rest.push({ s: c, b });
            let d = k0 - cur, ok2 = true; const mv = [];
            for (const q of hit) { const f = best1(q.s, rest); yield; if (!f) { ok2 = false; break; } d += f.k - pc(q.s, q.b); rest.push({ s: q.s, b: f.b }); mv.push([q, f.b]); }
            if (ok2 && d < -40 && (!bestE || d < bestE.d)) bestE = { d, b, mv };
          }
          if (bestE) { o.b = bestE.b; for (const [q, b] of bestE.mv) q.b = b; }
        }
        const tot = L.reduce((t, o) => t + pc(o.s, o.b), 0);
        if (!bestPlan || tot < bestPlan.tot) bestPlan = { tot, L };
      }
      return bestPlan && { ...bestPlan, now };
    }
    for (const c of live) {
      if (!waits.has(c)) { c.waitT = 0; c.sent = false; continue; }
      c.waitT = (c.waitT || 0) + Math.max(dt, 1e-3);
      c.done = c.ref ? Math.max(c.done, Math.min(1, c.waitT * (c.aside ? 12 : 6))) : 1;    // it fades where it is (one not yet shown is not shown)
      c.px = c.py = null;
    }

    // where each one is: carried along, a little of the glide, and then the least move that keeps them apart
    const K = cards.filter((c) => c.ref || (c.px != null && !waits.has(c)));
    const n = K.length, X = new Float64Array(n), Y = new Float64Array(n), RX = new Float64Array(n), RY = new Float64Array(n);
    const TX = new Float64Array(n), TY = new Float64Array(n), WX = new Float64Array(n), WY = new Float64Array(n), mass = new Float64Array(n);
    const lo = new Float64Array(n), hi = new Float64Array(n), top = new Float64Array(n), bot = new Float64Array(n);
    K.forEach((c, i) => {
      mass[i] = 1 + 3 * (c.lit || 0);                          // the one being played gives way the least
      if (!c.ref) {                                            // it comes: in its place, or where there is room now
        TX[i] = clamp(c.home.x + c.px, c.lo, c.hi); TY[i] = clamp(c.base + c.py, c.minY, c.maxY);
        X[i] = RX[i] = c.enter ? c.enter.x : TX[i]; Y[i] = RY[i] = c.enter ? c.enter.y : TY[i];
        c.gvx = c.gvy = 0; c.qx = X[i]; c.qy = Y[i]; c.enter = null;
      } else {
        RX[i] = c.ref.x; RY[i] = c.ref.y;
        let x = c.qx, y = c.qy;
        if (c.px == null || c.spoken) { TX[i] = x; TY[i] = y; c.gvx = c.gvy = 0; }     // going: it only goes along with its creature
        else {
          TX[i] = clamp(c.home.x + c.px, c.lo, c.hi); TY[i] = clamp(c.base + c.py, c.minY, c.maxY);
          let vx, vy;
          [x, vx] = ease(c.qx, c.gvx || 0, TX[i], GLIDE, dt);
          [y, vy] = ease(c.qy, c.gvy || 0, TY[i], GLIDE, dt);
          const mx = x - c.qx, my = y - c.qy, d = Math.hypot(mx, my), cap = FAST * dt;
          if (d > cap) { x = c.qx + (mx * cap) / d; y = c.qy + (my * cap) / d; vx *= cap / d; vy *= cap / d; }
          c.gvx = vx; c.gvy = vy;
        }
        X[i] = x; Y[i] = y;
      }
      WX[i] = X[i]; WY[i] = Y[i];
      // the edges of the screen; a card that is outside them (the screen changed) comes in gently
      lo[i] = Math.min(c.lo, RX[i] + MEND * dt); hi[i] = Math.max(c.hi, RX[i] - MEND * dt);
      top[i] = Math.min(c.minY, RY[i] + MEND * dt); bot[i] = Math.max(c.maxY, RY[i] - MEND * dt);
    });
    // for each two, the way they are apart now, which they keep: side by side, or one over the other
    const cons = [], stuck = [];
    for (const c of K) { c.way = new Map(); c.passNow = null; }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = K[i], b = K[j];
      const sx = RX[j] >= RX[i] ? 1 : -1, nx = (a.w + b.w) / 2 + M, cx = sx * (RX[j] - RX[i]);
      const sy = RY[j] - b.h / 2 >= RY[i] - a.h / 2 ? 1 : -1, ny = (sy > 0 ? b.h : a.h) + M, cy = sy * (RY[j] - RY[i]);
      // one over the other the wrong way round is no way for them to stay: the card from further back goes up
      const bad = behind(a, b) ? -1 : behind(b, a) ? 1 : 0, okx = cx >= nx - 0.5, held = cy >= ny - 0.5, oky = held && sy !== bad;
      // apart both ways: the way their places will be apart, or the way they were
      const tx = sx * (TX[j] - TX[i]) >= nx - 0.5, ty = sy * (TY[j] - TY[i]) >= ny - 0.5, was = a.prevWay?.get(b.id);
      const way = okx && oky ? (tx !== ty ? (tx ? "x" : "y") : was || (cx - nx >= cy - ny ? "x" : "y")) : okx ? "x" : oky ? "y" : cx - nx >= cy - ny ? "x" : "y";
      a.way.set(b.id, way); b.way.set(a.id, way);
      if (!okx && !oky && held) {
        // the wrong way round: still apart one over the other, they slide apart sideways, gently, till
        // the one from further back can go up past the other. They part the way there is room: not toward
        // an edge the card from further back is at, and the other way should half a second bring no room.
        // Still one over the other after UNTANGLE seconds of it, one goes aside (below)
        const far = bad === sy ? (sy > 0 ? b : a) : sy > 0 ? a : b, fi = far === a ? i : j;
        let st = a.pass?.get(b.id);
        if (!st) {
          const s0 = fi === j ? sx : -sx, edge = s0 > 0 ? RX[fi] >= far.hi - 1 : RX[fi] <= far.lo + 1;
          st = { s: edge ? -sx : sx, since: 0, at: -Infinity, age: 0, look: UNTANGLE };
        }
        let d = st.s * (RX[j] - RX[i]);
        st.since += dt; st.age += dt;
        if (st.age > st.look && cx < (a.w + b.w) / 2) { st.look = st.age + 0.1; stuck.push([far, far === a ? b : a]); }     // (looked at ten times a second)
        if (d > st.at + 4) { st.at = d; st.since = 0; } else if (st.since > 0.5) { st.s = -st.s; st.since = 0; st.at = -Infinity; d = -d; }   // (measured the new way)
        (a.passNow || (a.passNow = new Map())).set(b.id, st);
        cons.push({ i, j, y: true, s: sy, need: ny }, { i, j, y: false, s: st.s, need: Math.min(nx, d + MEND * dt), soft: true });
        continue;
      }
      const [s, need, cur] = way === "x" ? [sx, nx, cx] : [sy, ny, cy];
      cons.push({ i, j, y: way === "y", s, need: Math.min(need, cur + MEND * dt) });       // (two that meet now part gently)
    }
    for (const c of K) { c.prevWay = c.way; c.pass = c.passNow; }
    // two the wrong way round that the street has had no room to part: one of them fades where it is and
    // comes back where it is the right way round, or else both do (see 4 above). Only to a place free now:
    // with none, they keep trying
    for (const [far, near] of stuck) {
      if (far.aside || near.aside || far.cool > 0 || near.cool > 0) continue;
      const may = (c) => c.ref && !c.spoken && !c.target && !(c.lit > 0.3);
      const send = (c, b) => { c.aside = true; c.asideTo = { px: b.x - c.home.x, py: b.y - c.base }; };
      // (one alone, or else both, should there be places for the two once both have gone. A place the others
      // are on their way to, at a pinch: it is clear now, and they choose again; and at a greater pinch one
      // only just clear: they part gently)
      const both = may(far) && may(near);
      for (const [T, m] of [[taken, M], [[], M], [[], 2]]) {
        let fd = null;
        const go = [far, near].find((c) => may(c) && (fd = find(c, T, true, 0.3, false, null, m)));
        if (go) { send(go, fd.b); break; }
        if (!both) continue;
        const fF = find(far, T.filter((o) => o.c !== near), true, 0.3, false, near, m);
        const fN = fF && find(near, [...T.filter((o) => o.c !== far), { c: far, b: fF.b }], true, 0.3, false, far, m);
        if (fN) { send(far, fF.b); send(near, fN.b); break; }
      }
    }
    // the least move (each two in turn, again and again, and the edges of the screen) that keeps them apart
    for (let it = 0; it < 60; it++) {
      let worst = 0;
      for (const k of cons) {
        const A = k.y ? Y : X, d = k.s * (A[k.j] - A[k.i]);
        if (d >= k.need) continue;
        const e = k.need - d, mi = mass[k.i], mj = mass[k.j];
        A[k.i] -= (k.s * e * mj) / (mi + mj); A[k.j] += (k.s * e * mi) / (mi + mj);
        worst = Math.max(worst, e);
      }
      for (let i = 0; i < n; i++) { X[i] = clamp(X[i], lo[i], hi[i]); Y[i] = clamp(Y[i], top[i], bot[i]); }
      if (worst < 0.02) break;
    }
    // (should that not have settled, they go only as far toward it as keeps them apart)
    let t = 1;
    for (const k of cons) {
      const A = k.y ? Y : X, R = k.y ? RY : RX, d1 = k.s * (A[k.j] - A[k.i]), d0 = k.s * (R[k.j] - R[k.i]);
      if (!k.soft && d1 < k.need - 0.25 && d0 > d1) t = Math.min(t, Math.max(0, (d0 - k.need + 0.25) / (d0 - d1)));
    }
    if (t < 1) for (let i = 0; i < n; i++) { X[i] = RX[i] + (X[i] - RX[i]) * t; Y[i] = RY[i] + (Y[i] - RY[i]) * t; }

    K.forEach((c, i) => {
      if (c.ref && dt > 0) {
        // the speed it really had: one that is held back gathers no speed against the other
        const rx = (X[i] - c.qx) / dt, ry = (Y[i] - c.qy) / dt;
        c.gvx = rx * c.gvx > 0 ? Math.sign(c.gvx) * Math.min(Math.abs(c.gvx), Math.abs(rx)) : 0;
        c.gvy = ry * c.gvy > 0 ? Math.sign(c.gvy) * Math.min(Math.abs(c.gvy), Math.abs(ry)) : 0;
        // held off its place for a while: it will choose another
        const held = Math.hypot(X[i] - WX[i], Y[i] - WY[i]) > 0.5 && Math.hypot(X[i] - TX[i], Y[i] - TY[i]) > 24;
        c.held = held ? (c.held || 0) + dt : 0;
      }
      c.x = X[i]; c.y = Y[i];
      c.ref = c.done >= 1 && (waits.has(c) || c.spoken) ? null : { x: c.x, y: c.y, hx: c.home.x, hy: c.home.y };
    });
    for (const c of cards) if (!K.includes(c)) c.ref = null;
  }

  api.wrong = (phrase, at = -1) => { for (const c of C.values()) if (c.phrase === phrase) { c.wrong = 1; if (at >= 0) c.flashes.push({ i: at, t: 0, bad: true }); } };
  api.flash = (phrase, i) => { for (const c of C.values()) if (c.phrase === phrase) c.flashes.push({ i, t: 0 }); };
  api.get = (id) => C.get(id);

  // where note i of an enemy's card is on the screen
  api.noteAt = (id, i) => {
    const c = C.get(id);
    if (!c || !c.eng || !c.eng.notes[i]) return null;
    const cs = c.sp || sp;
    return { x: c.x + c.staffOffX + c.eng.notes[i].x * cs, y: c.y - c.h + c.top + c.eng.notes[i].y * cs };
  };

  // Screen-space frame and true notation bounds for layout geometry checks
  api.contentBounds = (id) => {
    const c = C.get(id);
    if (!c || !c.eng || !c.eng.box) return null;
    const cs = c.sp || sp, b = c.eng.box;
    const left = c.x + c.staffOffX, topY = c.y - c.h + c.top;
    return {
      frame: { l: c.x - c.w / 2 + c.clipX, r: c.x + c.w / 2 - c.clipX, t: c.y - c.h + c.clipTop, b: c.y - c.strip },
      card: { l: c.x - c.w / 2, r: c.x + c.w / 2, t: c.y - c.h, b: c.y },
      notation: { l: left + b.x0 * cs, r: left + b.x1 * cs, t: topY + b.y0 * cs, b: topY + b.y1 * cs },
    };
  };

  // threads first, then plates: no thread ever crosses a card
  api.draw = (c2, f, art) => {
    for (const c of api.list) art.thread(c2, c, f);
    for (const c of api.list) drawCard(c2, c, f, art);
    for (const c of api.list) if (c.waitT > 0 && !c.role && !c.gone && !c.spoken) waiting(c2, c);
  };
  // no room for its card just now: a small tag over its head says its music is coming
  function waiting(x, c) {
    const w = 34 * z, h = 18 * z, px = c.hx, py = c.hy - 22 * z;
    x.save();
    x.globalAlpha = 0.9 * Math.min(1, c.waitT * 4);
    x.fillStyle = "#0b0f28"; x.strokeStyle = "#fff6df"; x.lineWidth = 2;
    x.beginPath(); x.roundRect(px - w / 2, py - h / 2, w, h, h / 2); x.fill(); x.stroke();
    x.fillStyle = "#fff6df";
    for (const d of [-9, 0, 9]) { x.beginPath(); x.arc(px + d * z, py, 2.4 * z, 0, TAU); x.fill(); }
    x.restore();
  }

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
    const I = art.ink, left = c.staffOffX, topY = -c.h + c.top;

    // Clip all interior glows, engraved notation, letters, and flashes cleanly inside the cream window
    x.save();
    x.beginPath();
    x.rect(-c.w / 2 + c.clipX, -c.h + c.clipTop, c.w - c.clipX * 2, c.h - c.strip - c.clipTop);
    x.clip();

    if (c.active) c.eng.notes.forEach((n, i) => {
      const nx = left + n.x * cs, ny = topY + n.y * cs;
      if (c.play.done[i]) { x.fillStyle = I.doneGlow; x.beginPath(); x.arc(nx, ny, cs * 1.12, 0, TAU); x.fill(); }
      else if (c.play.next[0] === i) {
        const k = 0.5 + 0.5 * Math.sin(f.t * 7);
        const hiY = Math.min(-0.9, c.eng.high ?? -0.6) * cs - cs * 0.2;
        x.fillStyle = I.nextGlow; x.beginPath(); x.roundRect(nx - cs * 1.1, topY + hiY, cs * 2.2, c.low - hiY + cs * 0.25, cs * 0.5);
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
      // the letters fit the narrowest gap between two notes (a chord's notes stand one above the other: no gap)
      const gaps = c.eng.notes.slice(1).map((n, i) => n.x - c.eng.notes[i].x).filter((d) => d > 0.6), widest = Math.max(...c.eng.notes.map((n) => x.measureText(n.name).width));
      const fitted = gaps.length ? Math.min(1, (Math.min(...gaps) * cs) / Math.max(cfg.look.letterSize * z * (cs / sp) * 0.95, widest * 1.08)) : 1;
      const letterBaseY = topY + Math.max(4.4, c.eng.low || 4.6) * cs + cs * 1.55;
      c.eng.notes.forEach((n, i) => {
        x.fillStyle = c.play && c.play.done[i] ? I.done : c.play && c.play.next.includes(i) ? I.next : I.letter;
        const mate = c.eng.notes.findIndex((o, j) => j !== i && Math.abs(o.x - n.x) < 0.6);
        x.save(); x.translate(left + n.x * cs + (mate < 0 ? 0 : (mate > i ? -1 : 1) * cs * 0.56), letterBaseY); x.scale(fitted, 1); x.fillText(n.name, 0, 0); x.restore();
      });
    }
    for (const fl of c.flashes) {
      const n = c.eng.notes[fl.i];
      if (!n) continue;
      const k = fl.t / 0.5, r = cs * (0.8 + k * 2.4);
      x.strokeStyle = fl.bad ? "#e03a3a" : I.flash; x.globalAlpha = alpha * (1 - k); x.lineWidth = 4 * (1 - k) + 0.5;
      x.beginPath(); x.arc(left + n.x * cs, topY + n.y * cs, r, 0, TAU); x.stroke(); x.globalAlpha = alpha;
    }
    x.restore();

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
