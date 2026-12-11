// The music over the heads: where each card goes so that none covers another,
// and how it is painted. The plate round it is the art direction's.
import { paint } from "./notation.js";
import { alive, onScreen, bossFighting, spoken, rangeOf } from "./core.js";
import { wants } from "./phrases.js";
import { clamp, TAU } from "./art/kit.js";

export function createCards(cfg) {
  const C = new Map();
  let sp = cfg.look.staffSpace, z = 1; // staff space and camera card zoom factor
  let planner = null, planT = 0;       // the layout being worked out for the cards (see place), and the time since one was begun
  let clock = 0;                       // the game's time, to tell how long ago a creature struck at him (see choose)
  const had = new Set(), struck = new Map(), musts = new Set();
  const api = { list: [], cap: 0 };
  api.reset = () => { C.clear(); api.list = []; planner = null; had.clear(); struck.clear(); musts.clear(); };

  // what the music is, in words, over the staff (phrase-names.js): as big as cfg.look.labelSize on a desk, and never
  // smaller on the glass than cfg.look.labelLeast CSS pixels (S: CSS pixels to the street's). Of the label's forms the
  // first that fits between the frame's sides is shown, never cut off; should not even the shortest fit, the card is
  // made as wide as it
  const LABEL_FONT = "700 SIZEpx 'Barlow Condensed', Barlow, sans-serif";
  const labelFont = (px) => LABEL_FONT.replace("SIZE", px.toFixed(2));
  const widths = new Map();
  let meter = null, measured = 0;
  function textW(text, px) {
    const k = `${px.toFixed(2)}|${text}`;
    let w = widths.get(k);
    if (w == null) {
      if (!meter) meter = document.createElement("canvas").getContext("2d");
      meter.font = labelFont(px);
      w = meter.measureText(text).width;
      if (widths.size > 4000) { widths.clear(); measured++; }
      widths.set(k, w);
    }
    return w;
  }
  const labelPx = (S) => Math.max(cfg.look.labelSize * z, cfg.look.labelLeast / (S > 0 ? S : 1));

  // Size a card from the true rendered bounding box (including beams, stems, clefs, and ledger lines),
  // shrinking proportionally whenever width or tall vertical beaming would exceed the inner cream window.
  // With a label (forms of it, longest first), a line of words over the staff.
  // (#3973: worked out once for each card's music, and again only when something it depends on changes)
  const sized = new WeakMap();
  function sizeOf(e, letters, role, maxW = Infinity, label = null, S = 1) {
    let m = sized.get(e);
    if (!m) sized.set(e, (m = []));
    for (const o of m) if (o.letters === letters && o.role === role && o.maxW === maxW && o.label === label && o.S === S && o.sp === sp && o.z === z && o.measured === measured) return o.out;
    const out = sizeOf_(e, letters, role, maxW, label, S);
    if (m.length >= 8) m.shift();
    m.push({ letters, role, maxW, label, S, sp, z, measured, out });
    return out;
  }
  function sizeOf_(e, letters, role, maxW, label, S) {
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

    // the words over the staff: a line of their own (the staff's headroom above it is what the music itself needs)
    const forms = label && label.forms && label.forms.length ? label.forms : null;
    const lpx = forms ? labelPx(S) : 0, band = forms ? lpx * 1.08 : 0, clipX = 8.5 * z, inset = clipX + 3 * z;
    const top = forms ? frameTop + band + Math.max(0.45 * cs, (-eHigh + 0.25) * cs) : Math.max(1.15 * cs, (-eHigh + 0.38) * cs) + frameTop;
    const low = Math.max((role === "bell" ? 4.6 : 5.0) * cs, (eLow + 0.38) * cs);
    const below = (letters ? 2.0 * cs : 0) + frameBot;
    const strip = (role === "bell" ? 9 : 26) * z;
    const staffW = e.w * cs;
    const contentW = (e.w + padLeftSp + padRightSp) * cs;
    let w = Math.max((role === "bell" ? 84 : 112) * z, contentW + sidePad * 2);
    let text = null, textWidth = 0;
    if (forms) {
      text = forms.find((t) => textW(t, lpx) <= w - inset * 2) || forms[forms.length - 1];
      textWidth = textW(text, lpx);
      w = Math.max(w, textWidth + inset * 2);
    }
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
      clipX,
      clipTop: 8.5 * z,
      label: text, labelPx: lpx, labelW: textWidth, labelY: frameTop + band / 2,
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
      if (!alive(e) || !e.phrase || (!onScreen(g, e) && !bossFighting(e)) || !show.has(e.id)) continue;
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
      Object.assign(c, sizeOf(eng, letters, null, V.w * 0.9, g.phrases[e.phrase].label, V.S), { k: z });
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
      c.must = !!e.K.boss || musts.has(e.id);                // (never without its card: see choose)
      c.away = away(g, e);
      c.gone2 = c.spoken ? (c.gone2 || 0) + dt : 0;
      wanted.push(c);                                       // (one that is spoken stays where it is while it fades)
    }

    // the green notes of the hurt, and a bell's own note
    const small = (id, role, phrase, x, zLane, h, o) => {
      const eng = engraved.get(g.phrases[phrase].sheet);
      if (!eng) return;
      let c = C.get(id);
      if (!c || c.phrase !== phrase) { c = { id, born: 0, x: 0, y: 0, done: 0, wrong: 0, flashes: [], hp: o.hp || 0 }; C.set(id, c); }
      Object.assign(c, { keep: true, role, eng, kind: "swordsman", phrase, letters, golden: false, spoken: false, far: false, queued: false, met: !!o.met, maxHp: o.maxHp || 1, boss: false, call: !!o.call }, sizeOf(eng, letters, role, V.w * 0.9, g.phrases[phrase].label, V.S), { k: z });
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
      // a bell's note is always there (it is met by its note, or it strikes him), and so is a friend's while it is played
      c.must = role === "bell" || !!o.active; c.away = Infinity;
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
     A boss's card, a friend's and a bell's are not counted. And a card is only ever over its own
     creature (#2387, see the places): one with no place over it has no card, and takes up no room among
     these, so the next one has its card if there is a place over that one. api.cap stays the most there
     are: without it a crowd bunched together would have two and three rows of cards stacked over it. */
  const HOLD = 0.5, SWAP = 110;
  const away = (g, e) => Math.hypot(Math.abs(e.x - g.wizard.x), e.y || 0);     // (one up on a ledge is farther)
  function capOf(g, V, engraved, letters) {
    const ws = [];
    for (const [id, p] of Object.entries(g.phrases || {})) {
      const eng = !id.includes(":") && engraved.get(p.sheet);          // (an enemy's music: not a friend's, a bell's or a ghost's)
      if (eng) ws.push(sizeOf(eng, letters, null, V.w * 0.9, p.label, V.S).w);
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
    musts.clear();
    for (const e of g.enemies) {
      if (!alive(e) || !e.phrase || (!onScreen(g, e) && !bossFighting(e))) continue;
      if (e.K.boss) { show.add(e.id); continue; }
      if (!stage.actors.get(e.id) || !engraved.get(g.phrases[e.phrase]?.sheet)) continue;
      if (threat(g, e)) struck.set(e.id, clock);
      const was = had.has(e.id);
      if (spoken(g, e)) { if (was) show.add(e.id); continue; }                         // its end in the air: as it was
      const played = e.id === target || (A && A.target === e.id) || (A && A.phrase === e.phrase && was);
      if (played || clock - (struck.get(e.id) ?? -Infinity) <= HOLD) { must.push(e); musts.add(e.id); } else spare.push(e);
    }
    const near = (a, b) => away(g, a) - away(g, b);
    // (one that has no card for want of a place over it takes up no room among them: the next one has its card, if
    // there is a place over that one; it stays among those who may have one, and has its own back when there is a
    // place over it, if it is still among the nearest)
    const cramped = spare.filter((e) => C.get(e.id)?.cramp > 0).sort(near), free = spare.filter((e) => !cramped.includes(e)).sort(near);
    const slots = Math.max(0, api.cap - must.length);
    const keep = free.filter((e) => had.has(e.id)).slice(0, slots), rest = free.filter((e) => !keep.includes(e));
    while (keep.length < slots && rest.length) keep.push(rest.shift());
    keep.sort(near);
    while (rest.length && keep.length && away(g, rest[0]) < away(g, keep[keep.length - 1]) - SWAP) {
      rest.push(keep.pop()); keep.push(rest.shift()); keep.sort(near); rest.sort(near);
    }
    const last = keep.length < slots ? Infinity : keep.length ? away(g, keep[keep.length - 1]) : -Infinity;
    for (const e of [...must, ...keep, ...cramped.filter((e) => away(g, e) < last)]) show.add(e.id);
    had.clear(); for (const id of show) had.add(id);
    for (const id of [...struck.keys()]) if (clock - struck.get(id) > HOLD) struck.delete(id);
    return show;
  }

  /* ------------------------------------------------------------------ the places --
     Where each card goes, so that every creature's music is over it and no card ever covers another.
     0. A card is over its own creature, never away from it (Lionel, #2387: the music of creatures far
        on the right was over the empty street on the left, at the end of long threads). Its span takes
        in its creature, or comes within BAND of it, wherever it is put; cards stand one over another
        over their creatures, never aside from them. One with no such place has no card and no thread,
        till one is clearly free (CLEAR), RETURN seconds have gone by and its creature is not running
        about (CALM); it fades, as cards do. The places are chosen in turn: a bell's note, the one he
        plays, a boss, whoever could hurt him (none of these is ever without its card: another makes
        way, or goes without), then the creatures nearest him, and his friends last; one of the first
        four that is kept waiting for its place chooses before the others of them, and those standing
        there make way (fading, and coming back over their own creatures). As it is carried along and
        pushed it is never let past OVER: should the cards be pushed past it, or held back past it as
        their creatures go on, one at a time the one that comes last has no card for now (or, if none
        of them may be without, it goes aside: see 4) till the rest fit.
     1. Its home is right over its creature's head. The creature is followed in the world (eased by a
        few hundredths of a second, and not up and down with a hop) and put on the screen with this
        frame's camera, so a card never trails a walking creature or a panning camera.
     2. The cards are layered like the street: of two cards one over the other, the nearer creature's
        is always the lower one (and painted in front), and a card from further back is always higher.
     3. The place it would rather be is kept as an offset from that home. It is chosen when the card
        comes, and chosen again only when it must: when a card before it is given a place that meets
        it or is the wrong way round with it, or when it has been held off its place for a while, or
        pushed out of the band its places are in. Then it is the free place nearest its home: up
        rather than aside, and not one it could reach only by passing through another card (two the
        wrong way round part sideways first). The cards choose in turn, as in 0. A card that is coming
        (or has no place left) may take a place over its creature from one or two that chose after it,
        who go elsewhere over their own; with no free place over it at all, from one it comes before
        (see outranks), which then has none.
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
        within UNTANGLE seconds (or their bands leave them no room to part sideways at all: then at once),
        one of the two (the card from further back first; never the one being played), or else both, fade
        where they are and come back where they are the right way round with every card (and with every card
        that comes back with them), as a card that comes does: only to a place free now (one the others are
        on their way to, at a pinch, and they choose again; at a greater pinch one only just clear of them,
        and they part gently), which is kept for it meanwhile. With no such place they keep trying. Should
        its place be gone once it has faded, it comes back within BACK seconds wherever there is room (its
        music matters more), and goes aside no more for COOL seconds. The cards are moved the least they
        must to keep apart, never more than the frame's own walk and glide: no card jumps, and none is
        pushed to and fro.
     One that may never be without its card and has no place free over its creature just now waits a
     moment for one (a small tag over its head says so), and others make way for it. */
  const GLIDE = 0.42, FAST = 240, KEEP = 90, AT = 16, MEND = 150, DEEP = 0.03, UNTANGLE = 0.8, BACK = 0.3, COOL = 3;
  // over its own creature: a card's places are chosen with its span reaching to within BAND of the creature (times the
  // cards' size), and as it is carried and pushed it never goes past OVER; one with no place so returns, when its
  // place is gone, only to one CLEAR of every card by that much more, RETURN seconds after it went at the soonest, and
  // once its creature goes no faster than CALM (in the street's units a second: every creature walks slower, his
  // friends run faster)
  const BAND = 26, OVER = 40, CLEAR = 24, RETURN = 1, CALM = 110;
  // who comes first for a place: a bell's note, the one he plays, a boss, whoever could hurt him, the other creatures,
  // his friends. The first four are never without their cards; of the others, one has a card in place of another
  // only when it is clearly the nearer (by SWAP), and any creature's before a friend's
  const prio = (c) => (c.role === "bell" ? 0 : c.target || c.lit > 0.3 ? 1 : c.boss ? 2 : c.must ? 3 : c.role ? 5 : 4);
  const hideable = (c) => !c.must && !c.spoken && !c.target && !(c.lit > 0.3) && c.role !== "bell";
  const outranks = (a, b) => hideable(b) && (!hideable(a) || (!a.role && (!!b.role || a.away < b.away - SWAP)));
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
    const cover = (b, hs = heads) => { let s = 0; for (const h of hs) { const ow = Math.min(b.r, h.r) - Math.max(b.l, h.l), oh = Math.min(b.b, h.b) - Math.max(b.t, h.t); if (ow > 0 && oh > 0) s += ow * oh * h.w; } return s; };

    for (const c of cards) {
      c.lo = c.w / 2 + 8; c.hi = Math.max(c.lo, V.w - c.w / 2 - 8);
      // the band its middle may be in: its span over its creature (or within BAND of it), and on the screen. A fighting
      // boss's is measured from the nearest a card's middle on the screen can be to it, so one at or past the edge keeps
      // its card in view; every other card's from its own creature, so the card of one at the edge never slides off it
      // toward the middle (#2387)
      const hx = c.boss ? clamp(c.home.x, c.lo, c.hi) : c.home.x;
      c.bl = clamp(hx - c.w / 2 - BAND * z, c.lo, c.hi); c.br = clamp(hx + c.w / 2 + BAND * z, c.lo, c.hi);
      c.ol = clamp(hx - c.w / 2 - OVER * z, c.lo, c.hi); c.or = clamp(hx + c.w / 2 + OVER * z, c.lo, c.hi);
      if (c.cramp > 0 && !hideable(c)) { c.cramp = 0; c.waitT = 0; }      // (one that now may not be without it has it at once)
      c.minY = topLimit + c.h; c.maxY = Math.max(c.minY, floor);
      c.base = clamp(c.home.y - AT, c.minY, c.maxY);            // its bottom edge, right over the head
      // where it is: where it was, carried along with its creature since (null: not on the screen)
      c.qx = c.ref ? c.ref.x + c.home.x - c.ref.hx : null; c.qy = c.ref ? c.ref.y + c.home.y - c.ref.hy : null;
      c.now = c.ref ? box(c, clamp(c.qx, c.lo, c.hi), clamp(c.qy, c.minY, c.maxY)) : null;
      c.moved = (c.moved || 0) + dt;
      c.cool = Math.max(0, (c.cool || 0) - dt);
    }
    const live = cards.filter((c) => !c.spoken);
    // who chooses first: a bell's note, the one he plays, a boss, whoever could hurt him, then the creatures nearest
    // him, and his friends last
    const urgent = (c) => !!c.urgent && !hideable(c);
    const order = [...live].sort((a, b) => prio(a) - prio(b) || urgent(b) - urgent(a) || a.away - b.away || a.gap - b.gap || b.depth - a.depth || (String(a.id) > String(b.id) ? 1 : -1));
    const rankOf = new Map(order.map((c, i) => [c, i]));
    const pref = (c) => box(c, clamp(c.home.x + c.px, c.bl, c.br), clamp(c.base + c.py, c.minY, c.maxY));
    const within = (c, x) => x >= c.ol - 0.5 && x <= c.or + 0.5;
    // where the cards that come this frame appear: none comes on top of another that comes with it, nor the wrong way
    // round with it (w)
    const arriving = [], arrive = (c, b) => { for (let i = arriving.length - 1; i >= 0; i--) if (arriving[i].c === c) arriving.splice(i, 1); arriving.push({ c, b }); };
    const meetsArriving = (c, b, m = M, w = true) => arriving.some((a) => a.c !== c && (hits(b, a.b, m) || (w && wrong(c, b, a.c, a.b))));
    // one that has no place over its creature has no card, and no thread, till there is one (it fades where it is;
    // one that was not on the screen yet may have its card as soon as there is one: it has not come and gone)
    const hide = (c) => { c.cramp = c.cramp || (c.ref ? 1e-3 : RETURN); c.waitT = c.waitT || 1e-3; c.aside = false; c.asideTo = null; c.enter = null; waits.add(c); };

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
    // the ways aside a card may go and still be over its creature: right over it, a little either way, to either end
    // of its band, and just beside each card already placed (as near as mt)
    const xsOf = (c, taken, mt = M) => {
      const xs = [clamp(c.home.x, c.bl, c.br), c.bl, c.br];
      for (const dx of DX) if (c.home.x + dx > c.bl && c.home.x + dx < c.br) xs.push(c.home.x + dx);
      for (const o of taken) for (const x of [o.b.r + mt + c.w / 2 + 0.5, o.b.l - mt - c.w / 2 - 0.5]) if (x > c.bl && x < c.br) xs.push(x);
      return xs;
    };
    // the best free place for c over its creature, the others' places being taken (and, for a card that is coming,
    // where the others are now as well: a card never comes on top of another, nor the wrong way round with it). Not
    // one it would reach only by passing through another card, unless there is no other (loose). With skip, a card
    // that is going too: where it is now does not count; m: how near the others as they are now it may be, and mt
    // how near their places
    // (#3973, the same place found sooner: a place is weighed first by what it costs before the heads it covers, which
    // it costs at least, and one no cheaper than the best so far is not looked at further; and down each way aside,
    // the heights surely not free are worked out once from the others (inside what one covers or must stay clear of,
    // by more than a hair), and not tried. Every other height is tried as before, in the same order)
    const E = 1e-6;
    function notFree(c, x, taken, coming, skip, m, mt) {
      const l = x - c.w / 2, r = x + c.w / 2, h = c.h, no = [];
      const near = (q, mm, o) => {
        if (l < q.r + mm && r > q.l - mm) no.push(q.t - mm + E, q.b + mm + h - E);
        if (l < q.r && r > q.l) { if (behind(c, o)) no.push(q.t - M + 0.5 + E, Infinity); else if (behind(o, c)) no.push(-Infinity, q.y + h + M - 0.5 - E); }
      };
      for (const k of f.block || []) if (l < k.r && r > k.l) no.push(k.t + E, k.b + h - E);
      for (const o of taken) if (o.c !== c) near(o.b, mt, o.c);
      if (coming) {
        for (const a of arriving) if (a.c !== c) near(a.b, m, a.c);
        for (const o of cards) if (o !== c && o !== skip && o.now) near(o.now, m, o);
      }
      // (in order, and those that overlap made one)
      const n = no.length >> 1, at = Array.from({ length: n }, (_, i) => i).sort((i, j) => no[2 * i] - no[2 * j]), out = [];
      for (const i of at) { const a = no[2 * i], b = no[2 * i + 1], k = out.length; if (k && a < out[k - 1]) { if (b > out[k - 1]) out[k - 1] = b; } else out.push(a, b); }
      return out;
    }
    const inside = (no, y) => {
      let lo = 0, hi = (no.length >> 1) - 1, i = -1;
      while (lo <= hi) { const mid = (lo + hi) >> 1; if (no[2 * mid] < y) { i = mid; lo = mid + 1; } else hi = mid - 1; }
      return i >= 0 && y < no[2 * i + 1];
    };
    function find(c, taken, coming, travel, loose = false, skip = null, m = M, mt = M) {
      let best = null, colX = NaN, no = null, flipped = false;
      const tryAt = (x0, y) => {
        const x = clamp(x0, c.bl, c.br);
        if (y > c.maxY + 0.5 || y < c.minY - 0.5) return;
        let k0 = Math.abs(x - c.home.x) + (y <= c.base ? (c.base - y) * 0.75 : (y - c.base) * 4 + 160);
        if (c.now) k0 += travel * (Math.abs(x - c.now.x) + Math.abs(y - c.now.y));
        if (best && k0 >= best.cost) return;
        if (x !== colX) { colX = x; no = notFree(c, x, taken, coming, skip, m, mt); }
        if (inside(no, y)) return;
        const b = box(c, x, y);
        if (covered(b) || taken.some((o) => o.c !== c && (hits(b, o.b, mt) || wrong(c, b, o.c, o.b)))) return;
        if (!loose && taken.some((o) => o.c !== c && flip(c, b, o.c, o.b))) { flipped = true; return; }
        if (coming && (meetsArriving(c, b, m) || cards.some((o) => o !== c && o !== skip && o.now && (hits(b, o.now, m) || wrong(c, b, o, o.now))))) return;
        let k = costOf(c, b, travel);
        if (best && k >= best.cost) return;
        if (!clear(c, b)) k += 250;                            // a way round another card is longer
        if (!best || k < best.cost) best = { cost: k, b };
      };
      for (const x of xsOf(c, taken, mt)) {
        const ys = [c.base];
        for (const o of taken) if (o.b.l < x + c.w / 2 + mt && o.b.r > x - c.w / 2 - mt) ys.push(o.b.t - mt);       // just over one already there
        for (let k = 1; k <= 8; k++) ys.push(c.base - k * 48);
        ys.push(c.base + 64, c.base + 128);                     // lower than its head only when there is no other room
        for (const y of ys) tryAt(x, y);
      }
      if (!best) for (let x = c.bl; x <= c.br + 0.5; x += 12) {       // anywhere free over it
        const cx = clamp(x, c.bl, c.br);
        if (cx !== colX) { colX = cx; no = notFree(c, cx, taken, coming, skip, m, mt); }
        // (down the heights, the spans not free that start above each are passed by once: one inside one is not tried)
        let i = (no.length >> 1) - 1;
        for (let y = c.maxY; y >= c.minY - 0.5; y -= 24) {
          while (i >= 0 && no[2 * i] >= y) i--;
          if (!(i >= 0 && y < no[2 * i + 1])) tryAt(x, y);
        }
      }
      // (loosely only if a place was turned down for that alone: else it would find none again)
      if (!best && !loose && c.now && flipped) return find(c, taken, coming, travel, true, skip, m, mt);
      return best;
    }

    // where a card that is coming can be put now when its place is not free yet: over its creature, clear of every
    // card as it is now, as near its place as can be (and no further from it than `far`), and it glides there. The
    // right way round with each card if it can be, and then rather not on the far side of a card it would
    // have to pass on its way (T: where the others are going); after a quarter of a second with no such
    // room, anywhere clear (its music matters more). One that went aside to be the right way round comes
    // back only so, for as long as it goes aside (see BACK)
    function door(c, b, T = null, far = Infinity) {
      let best = null, any = null, good = null;
      const pass = (q) => T && cards.some((o) => { const t = o !== c && o.now && T.get(o); return t && q.t < o.now.b + M && q.b > o.now.t - M && b.t < t.b + M && b.b > t.t - M && (q.x - o.now.x) * (b.x - t.x) < 0; });
      for (let x = c.bl; x <= c.br + 0.5; x += 12) for (let y = c.maxY; y >= c.minY - 0.5; y -= 16) {
        const q = box(c, x, y), k = Math.abs(x - b.x) + Math.abs(y - b.y);
        if (Math.hypot(x - b.x, y - b.y) > far) continue;
        if ((good && k >= good.k) || covered(q) || meetsArriving(c, q, M, false) || cards.some((o) => o !== c && o.now && hits(q, o.now))) continue;
        if (!any || k < any.k) any = { k, x, y };
        if (meetsArriving(c, q) || cards.some((o) => o !== c && o.now && wrong(c, q, o, o.now))) continue;
        if (!best || k < best.k) best = { k, x, y };
        if (!pass(q)) good = { k, x, y };
      }
      return good || best || (c.waitT >= 0.25 && !c.aside && !hideable(c) ? any : null);
    }

    // the places they would rather be: kept while no card before them is given a place that meets
    // them (a little, as creatures jostle, does not count), chosen again when they must
    const taken = [], redo = [], waits = new Set(), restack = new Set();
    // one that goes aside, to be the right way round, fades first (unless it is now being played), and the
    // place it is to come back to is kept for it before any other card's: none goes there meanwhile. One
    // that has found no place the right way round within BACK seconds comes back wherever there is room
    // (and sends no other away for it), and goes aside no more for a while
    const kept = (c) => box(c, clamp(c.home.x + c.asideTo.px, c.bl, c.br), clamp(c.base + c.asideTo.py, c.minY, c.maxY));
    for (const c of order) {
      if (c.aside && (c.target || c.lit > 0.3)) c.aside = false;
      if (c.aside && c.waitT > BACK) { c.aside = false; c.cool = COOL; c.back = true; }
      if (!c.aside) c.asideTo = null;
      else if (c.ref && c.asideTo) taken.push({ c, b: kept(c) });
    }
    for (const c of order) {
      // one that waits, waits until its card has gone from where it was
      if (c.waitT > 0 && c.ref) { waits.add(c); continue; }
      if (c.aside && c.ref) { waits.add(c); continue; }
      if (c.px == null || !c.ref || c.held > 1.5) { c.held = 0; redo.push(c); continue; }
      const b = pref(c), slack = -Math.min(c.w, c.h) * 0.25;
      if (covered(b) || taken.some((o) => hits(b, o.b, slack) || wrong(c, b, o.c, o.b))) { redo.push(c); continue; }
      taken.push({ c, b });
    }
    // a card that is coming, or that has no place left over its creature, may take a place over its creature from
    // one or two cards that chose after it (none being played, and no boss's or bell's unless it may not be without
    // its own: one being played, one that can hurt him, a friend being healed), who go to the best free
    // places left over their own creatures; with none, one it outranks has no card (with `hideOk`, when there is no
    // free place over it at all). The nearest places first, and only the first few that would move others are
    // worked out
    function claim(c, taken, bound, hideOk = false) {
      let best = null, tries = 0;
      const idx = rankOf.get(c);
      const movable = (q) => rankOf.get(q.c) > idx && !(q.c.lit > 0.3) && !q.c.target && q.c.ref && !q.c.aside && (q.c.rank >= c.rank || !hideable(c));
      const cand = [];
      for (const x of xsOf(c, taken)) {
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
        for (const q of hit) {
          const f = find(q.c, rest, false, 0.3);
          if (f) { tot += f.cost - costOf(q.c, q.b, 0.3); rest.push({ c: q.c, b: f.b }); moves.push([q, f.b]); continue; }
          if (hideOk && outranks(c, q.c)) { tot += 300; moves.push([q, null]); continue; }
          ok = false; break;
        }
        if (ok && (!best || tot < best.cost)) best = { cost: tot, b, moves };
      }
      return best;
    }
    const apply = (cl) => {
      for (const [q, b] of cl.moves) {
        if (!b) { taken.splice(taken.indexOf(q), 1); hide(q.c); continue; }
        q.c.px = b.x - q.c.home.x; q.c.py = b.y - q.c.base; q.c.moved = 0; q.c.held = 0; q.b = b;
      }
    };
    // one that may not be without its card and has been kept waiting: those that stand where it would go, and may be
    // without theirs, make way, fading where they are, so that it comes in a moment; after a quarter of a second
    // those that choose after it and may not be without theirs go aside too, as two the wrong way round do: they
    // fade where they are and come back over their own creatures, to the places they had chosen
    const makeWay = (c, b) => {
      if (c.waitT < 0.15) return;
      const inWay = cards.filter((o) => o !== c && o.now && (hits(b, o.now) || wrong(c, b, o, o.now)));
      const aside = (o) => c.waitT >= 0.25 && !!o.ref && !o.target && !(o.lit > 0.3) && !o.spoken && !o.aside && !o.boss && o.role !== "bell" && rankOf.get(o) > rankOf.get(c);
      if (!inWay.length || !inWay.every((o) => outranks(c, o) || aside(o))) return;
      for (const o of inWay) {
        const i = taken.findIndex((q) => q.c === o);
        if (hideable(o)) { if (i >= 0) taken.splice(i, 1); hide(o); continue; }
        o.aside = true; o.asideTo = i >= 0 ? { px: taken[i].b.x - o.home.x, py: taken[i].b.y - o.base } : null; o.enter = null; waits.add(o);
      }
    };
    const freeOf = (c, b) => !covered(b) && !taken.some((o) => o.c !== c && (hits(b, o.b) || wrong(c, b, o.c, o.b)));
    for (const c of redo) {
      // (one that went aside comes back to the place kept for it, if no card is on it and it is still the right
      // way round with them all)
      const k = c.aside && c.asideTo && !c.ref ? kept(c) : null;
      // one that has no card for want of a place over its creature has it back only once there is one clearly
      // free, and not at once, and not while its creature hurries about (a friend running to a fight)
      const back = c.cramp > 0;
      if (back && (c.cramp < RETURN || Math.abs(c.vwx || 0) > CALM)) { waits.add(c); continue; }
      const m = back ? M + CLEAR * z : M;
      let best = k && !covered(k) && !meetsArriving(c, k) && !taken.some((o) => o.c !== c && (hits(k, o.b) || wrong(c, k, o.c, o.b))) && !cards.some((o) => o !== c && o.now && (overlap(k, o.now) || wrong(c, k, o, o.now))) ? { b: k, cost: costOf(c, k) } : find(c, taken, !c.ref, 0.3, false, null, m, m);
      // is there a place over it at all, the others' places being taken (where they are now aside)?
      const room = best || find(c, taken, false, 0.3, false, null, M, m);
      // (one that stays where it is, if that is over its creature and no card is to come there)
      const stay = c.ref && within(c, c.now.x) && freeOf(c, c.now);
      if ((!c.aside || (c.must && !best)) && (!c.role || c.must) && (!c.ref || !(best || stay))) {
        const cl = claim(c, taken, best ? best.cost - 120 : Infinity, !room && !stay);
        if (cl && (!best || cl.cost < best.cost - 120)) {
          // (one that comes, comes in where there is room, not far from that place, if that place is not free yet:
          // else it waits for it, and those that make way for it go meanwhile. One back from having none comes only
          // where it is clearly free now, and one that may be without its card waits for it only a moment)
          const free = !!c.ref || (!meetsArriving(c, cl.b, m) && !cards.some((o) => o !== c && o.now && (hits(cl.b, o.now, m) || wrong(c, cl.b, o, o.now))));
          const at = free || back ? null : door(c, cl.b, null, c.w * 2);
          // (else it takes the free place it found, if it found one)
          if (!free && !at && (back || (hideable(c) && c.waitT >= 0.25))) { if (!best) { if (back) waits.add(c); else hide(c); continue; } }
          else {
            apply(cl);
            if (back) { c.cramp = 0; c.born = 0; c.waitT = 0; }    // (back from among those with none: it comes as any card does)
            if (free || at) {
              c.px = cl.b.x - c.home.x; c.py = cl.b.y - c.base; c.moved = 0; c.enter = at; c.fromAside = !!c.aside && !c.ref; c.aside = c.back = false;
              if (!c.ref) arrive(c, at ? box(c, at.x, at.y) : cl.b);
              taken.push({ c, b: cl.b });
            } else { taken.push({ c, b: cl.b }); waits.add(c); c.urgent = true; if (!hideable(c)) makeWay(c, cl.b); }
            continue;
          }
        }
      }
      // (one that must choose again and finds only a much worse place stays where it is, if that is free)
      if (best && stay && costOf(c, best.b, 0) > costOf(c, c.now, 0) + 100) best = null;
      if (!best && stay) best = { b: c.now };
      if (!best && c.ref && !hideable(c)) best = { b: c.now };          // nowhere better: it stays where it is, and the others make way
      if (!best && !c.ref && !back) {
        const at = room ? door(c, room.b) : c.back || !hideable(c) ? door(c, box(c, clamp(c.home.x, c.bl, c.br), c.base)) : null;
        if (at) { best = room || { b: box(c, at.x, at.y) }; c.enter = at; }
        else if (room && !hideable(c)) makeWay(c, room.b);
        // (its place is kept for it meanwhile: those that choose after it go elsewhere)
        if (!at && room && !hideable(c)) taken.push({ c, b: room.b });
        // (and with no place over its creature at all, the cards whose places are over it choose again: one that went
        // up over a card that has since gone comes down, and leaves room over it)
        else if (!room && !hideable(c) && c.waitT >= 0.15) for (const q of taken) if (q.c !== c && q.c.ref && !q.c.aside && q.b.l < c.br + c.w / 2 && q.b.r > c.bl - c.w / 2) restack.add(q.c);
      }
      if (!best && c.boss) {
        // a fighting boss's card is never hidden off-screen: widen across the viewport if its local band is full
        const prevBl = c.bl, prevBr = c.br;
        c.bl = c.lo; c.br = c.hi;
        best = find(c, taken, !c.ref, 0.3, true) || { b: box(c, clamp(c.home.x, c.lo, c.hi), c.base) };
        c.bl = prevBl; c.br = prevBr;
      }
      if (!best) {
        // with no place over its creature (or none it can have now: it has gone from the place it had) it has no
        // card till there is one; one whose place is there but not free yet waits a moment for it (and so does
        // one that may never be without its card)
        if (hideable(c) && (!room || c.ref || back || c.waitT >= 0.25)) hide(c); else { waits.add(c); if (!c.ref) c.urgent = true; }
        continue;
      }
      c.px = best.b.x - c.home.x; c.py = best.b.y - c.base; c.moved = 0; c.fromAside = !!c.aside && !c.ref; c.aside = c.back = false;
      if (back) { c.cramp = 0; c.born = 0; c.waitT = 0; }
      if (!c.ref) arrive(c, c.enter ? box(c, c.enter.x, c.enter.y) : best.b);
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
    const fresh = taken.some((o) => !o.c.ref), waiting = [...waits].some((c) => !(c.cramp > 0));
    if (taken.length > 1 && !waiting && (fresh || (!planner && planT >= 0.5))) { planT = 0; planner = { gen: plan(), fresh, ids: new Set(taken.map((o) => o.c.id)) }; }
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
            nb.set(o, box(c, clamp(c.home.x + b.x - q.home.x, c.bl, c.br), clamp(c.base + b.y - q.base, c.minY, c.maxY)));
          }
          const at = (o) => nb.get(o) || o.b;
          // (as loosely as places are kept: the creatures have jostled a little since)
          let ok = taken.every((o) => !nb.has(o) || (!covered(at(o)) && taken.every((p) => p === o || !(hits(at(o), at(p), -Math.min(o.c.w, o.c.h) * 0.25) || wrong(o.c, at(o), p.c, at(p), 6)))));
          // (one that is only coming now comes in where there is room, if its new place is not free yet)
          const enter = new Map(), T = new Map(taken.map((t) => [t.c, at(t)]));
          for (const [o, b] of nb) {
            if (!ok || o.c.ref) continue;
            if (!meetsArriving(o.c, b) && !cards.some((p) => p !== o.c && p.now && (hits(b, p.now) || wrong(o.c, b, p, p.now)))) { arrive(o.c, b); continue; }
            const e = door(o.c, b, T, o.c.w * 2);
            if (e) { enter.set(o.c, e); arrive(o.c, box(o.c, e.x, e.y)); } else ok = false;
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
      const S = taken.map((o) => ({ c: o.c, b: o.b, home: { x: o.c.home.x, y: o.c.home.y }, base: o.c.base, now: o.c.ref ? o.c.now : null, w: o.c.w, h: o.c.h, lo: o.c.bl, hi: o.c.br, minY: o.c.minY, maxY: o.c.maxY, depth: o.c.depth, rank: o.c.rank, fixed: o.c.lit > 0.3 || !!o.c.target }));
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
        const add = (xs, x0) => { const x = clamp(x0, c.lo, c.hi), ax = Math.max(0, Math.abs(x - c.home.x) - (hw - 20)); xs.push([Math.hypot(ax, Math.max(0, c.home.y - c.base + 3)) + (n ? 0.07 * Math.abs(x - n.x) : 0), x]); };
        // (#3973: right over its home and the steps aside from it are the same all through the plan, and worked out
        // once; then those beside each of the others, and the two put in one order, as one sort of them all would)
        let own = c.own;
        if (!own) { own = c.own = []; add(own, c.home.x); for (const d of DX) add(own, c.home.x + d); own.sort((a, b) => a[0] - b[0]); }
        const more = [];
        for (const o of list) { add(more, o.b.r + M + hw); add(more, o.b.l - M - hw); }
        more.sort((a, b) => a[0] - b[0]);
        const xs = [];
        for (let i = 0, j = 0; i < own.length || j < more.length; ) xs.push(j >= more.length || (i < own.length && own[i][0] <= more[j][0]) ? own[i++] : more[j++]);
        let best = null, last = NaN;
        const F = [];
        for (const [lx, x] of xs) {
          if (best && lx >= best.k) break;
          if (x === last) continue;
          last = x;
          const l = x - hw, r = x + hw, hs = heads.filter((hd) => l < hd.r && r > hd.l);      // (the heads it could cover)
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
            for (const hd of hs) { if (hd.t > a && hd.t < b) ys.push(hd.t); if (hd.b > a && hd.b < b) ys.push(hd.b); const t2 = hd.t + H, b2 = hd.b + H; if (t2 > a && t2 < b) ys.push(t2); if (b2 > a && b2 < b) ys.push(b2); }
            for (const y of ys) {
              const k0 = lb(c, x, y);
              if (best && k0 >= best.k) continue;
              const bx = box(c, x, y), k = k0 + cover(bx, hs);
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
      if (!waits.has(c)) { c.waitT = 0; c.cramp = 0; c.urgent = false; continue; }
      c.waitT = (c.waitT || 0) + Math.max(dt, 1e-3);
      if (c.cramp > 0) c.cramp += Math.max(dt, 1e-3);
      c.done = c.ref ? Math.max(c.done, Math.min(1, c.waitT * (c.aside || c.cramp ? 12 : 6))) : 1;    // it fades where it is (one not yet shown is not shown)
      c.px = c.py = null;
    }

    // where each one is: carried along, a little of the glide, and then the least move that keeps them apart
    const K = cards.filter((c) => c.ref || (c.px != null && !waits.has(c)));
    const n = K.length, X = new Float64Array(n), Y = new Float64Array(n), RX = new Float64Array(n), RY = new Float64Array(n);
    const TX = new Float64Array(n), TY = new Float64Array(n), WX = new Float64Array(n), WY = new Float64Array(n), mass = new Float64Array(n);
    const lo = new Float64Array(n), hi = new Float64Array(n), top = new Float64Array(n), bot = new Float64Array(n), slo = new Float64Array(n), shi = new Float64Array(n);
    K.forEach((c, i) => {
      mass[i] = 1 + 3 * (c.lit || 0);                          // the one being played gives way the least
      if (!c.ref) {                                            // it comes: in its place, or where there is room now
        if (!c.fromAside) c.born = 0;                         // (it comes as any card comes, however long it waited)
        c.fromAside = false;
        TX[i] = clamp(c.home.x + c.px, c.bl, c.br); TY[i] = clamp(c.base + c.py, c.minY, c.maxY);
        X[i] = RX[i] = c.enter ? c.enter.x : TX[i]; Y[i] = RY[i] = c.enter ? c.enter.y : TY[i];
        c.gvx = c.gvy = 0; c.qx = X[i]; c.qy = Y[i]; c.enter = null;
      } else {
        RX[i] = c.ref.x; RY[i] = c.ref.y;
        let x = c.qx, y = c.qy;
        if (c.px == null || c.spoken) { TX[i] = x; TY[i] = y; c.gvx = c.gvy = 0; }     // going: it only goes along with its creature
        else {
          TX[i] = clamp(c.home.x + c.px, c.bl, c.br); TY[i] = clamp(c.base + c.py, c.minY, c.maxY);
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
      lo[i] = slo[i] = Math.min(c.lo, RX[i] + MEND * dt); hi[i] = shi[i] = Math.max(c.hi, RX[i] - MEND * dt);
      top[i] = Math.min(c.minY, RY[i] + MEND * dt); bot[i] = Math.max(c.maxY, RY[i] - MEND * dt);
      // and over its creature, never past OVER (one that is going is let go: it fades where it is). One that is
      // outside (its creature turned, the screen changed) comes back gently, as it is carried along
      if (!(waits.has(c) || c.spoken || c.px == null)) {
        const q = c.ref ? c.qx : X[i];
        lo[i] = Math.max(lo[i], Math.min(c.ol, q + MEND * dt)); hi[i] = Math.min(hi[i], Math.max(c.or, q - MEND * dt));
      }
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
        // (and should their bands leave them no room to part sideways at all, there is nothing to wait for: it is
        // looked at at once)
        const room = Math.max(hi[j] - lo[i], hi[i] - lo[j]) >= nx - 0.5;
        if ((st.age > st.look || (!room && st.look === UNTANGLE)) && cx < (a.w + b.w) / 2) { st.look = st.age + 0.1; stuck.push([far, far === a ? b : a]); }     // (looked at ten times a second)
        if (d > st.at + 4) { st.at = d; st.since = 0; } else if (st.since > 0.5) { st.s = -st.s; st.since = 0; st.at = -Infinity; d = -d; }   // (measured the new way)
        (a.passNow || (a.passNow = new Map())).set(b.id, st);
        cons.push({ i, j, y: true, s: sy, need: ny }, { i, j, y: false, s: st.s, need: Math.min(nx, d + MEND * dt), soft: true });
        continue;
      }
      const [s, need, cur] = way === "x" ? [sx, nx, cx] : [sy, ny, cy];
      cons.push({ i, j, y: way === "y", s, need: Math.min(need, cur + MEND * dt) });       // (two that meet now part gently)
    }
    for (const c of K) { c.prevWay = c.way; c.pass = c.passNow; }
    // (the places those that go aside this frame are to come back to: kept for them as any card's place is)
    const sentTo = [];
    for (const c of K) if (c.aside && c.asideTo && c.ref) sentTo.push({ c, b: kept(c) });
    // two the wrong way round that the street has had no room to part: one of them fades where it is and
    // comes back where it is the right way round, or else both do (see 4 above). Only to a place free now:
    // with none, they keep trying
    for (const [far, near] of stuck) {
      if (far.aside || near.aside || far.cool > 0 || near.cool > 0 || waits.has(far) || waits.has(near)) continue;
      const may = (c) => c.ref && !c.spoken && !c.target && !(c.lit > 0.3);
      const send = (c, b) => { c.aside = true; c.asideTo = { px: b.x - c.home.x, py: b.y - c.base }; sentTo.push({ c, b }); };
      // (one alone, or else both, should there be places for the two once both have gone. A place the others
      // are on their way to, at a pinch: it is clear now, and they choose again; and at a greater pinch one
      // only just clear: they part gently)
      const both = may(far) && may(near);
      for (const [T, m] of [[taken.concat(sentTo), M], [sentTo, M], [sentTo, 2]]) {
        let fd = null;
        const go = [far, near].find((c) => may(c) && (fd = find(c, T, true, 0.3, false, null, m)));
        if (go) { send(go, fd.b); break; }
        if (!both) continue;
        const fF = find(far, T.filter((o) => o.c !== near), true, 0.3, false, near, m);
        const fN = fF && find(near, [...T.filter((o) => o.c !== far), { c: far, b: fF.b }], true, 0.3, false, far, m);
        if (fN) { send(far, fF.b); send(near, fN.b); break; }
      }
      // (with no place over its creature for either, the one of the two that comes after the other has no card for
      // now, if it may be without one)
      if (!far.aside && !near.aside) { const h = [far, near].filter(hideable).sort((a, b) => rankOf.get(b) - rankOf.get(a))[0]; if (h) { h.cramp = 1e-3; h.waitT = 1e-3; } }
    }
    // the least move (each two in turn, again and again, and the edges of the screen and of each one's band) that
    // keeps them apart
    const solve = () => {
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
    };
    solve();
    // two side by side that cannot be kept apart, each over its own creature: the one that comes after the other
    // has no card for now, if it may be without one (it fades where it is, let go of its band meanwhile); if neither
    // may, the one that comes after goes aside (it fades where it is and comes back over its creature, as one does
    // that is the wrong way round with another), or else, being played, is let go of its band and chooses again
    const bound = (i) => lo[i] > slo[i] + 0.5 || hi[i] < shi[i] - 0.5, again = new Set();
    const mayHide = (c) => hideable(c) && !!c.ref && !waits.has(c) && !(c.cramp > 0);
    const letGo = (c) => {
      if (mayHide(c)) { c.cramp = 1e-3; c.waitT = 1e-3; }
      else if (!c.target && !(c.lit > 0.3) && !c.spoken && !c.aside && !waits.has(c)) {
        const fd = find(c, taken.concat(sentTo), true, 0.3);
        c.aside = true; c.asideTo = fd ? { px: fd.b.x - c.home.x, py: fd.b.y - c.base } : null; c.waitT = 1e-3;
        if (fd) sentTo.push({ c, b: fd.b });
      }
      else again.add(c);
    };
    // (one card at a time, of all the two that cannot be kept apart: the last of those that may be without their cards,
    // else the last of them all; and the rest are tried again without it)
    for (let pass = 0; pass < 6; pass++) {
      let i = -1, hid = false;
      for (const k of cons) {
        if (k.y || k.soft || k.s * (X[k.j] - X[k.i]) >= k.need - 0.25) continue;
        for (const q of [k.i, k.j]) {
          if (!bound(q)) continue;
          const h = mayHide(K[q]);
          if (i < 0 || (h && !hid) || (h === hid && (rankOf.get(K[q]) ?? -1) > (rankOf.get(K[i]) ?? -1))) { i = q; hid = h; }
        }
      }
      if (i < 0) break;
      letGo(K[i]);
      lo[i] = slo[i]; hi[i] = shi[i];
      X.set(WX); Y.set(WY); solve();
    }
    // (should that not have settled, they go only as far toward it as keeps them apart: the two that could not be kept
    // apart, and whoever they would then meet, and so on; the rest go all the way, so a card that has nothing to do
    // with them is not held off its creature)
    let t = 1;
    const stop = new Set();
    for (const k of cons) {
      const A = k.y ? Y : X, R = k.y ? RY : RX, d1 = k.s * (A[k.j] - A[k.i]), d0 = k.s * (R[k.j] - R[k.i]);
      if (!k.soft && d1 < k.need - 0.25 && d0 > d1) { t = Math.min(t, Math.max(0, (d0 - k.need + 0.25) / (d0 - d1))); stop.add(k.i); stop.add(k.j); }
    }
    if (t < 1) {
      const at = (i, A, R) => (stop.has(i) ? R[i] + (A[i] - R[i]) * t : A[i]);
      for (let more = true; more; ) {
        more = false;
        for (const k of cons) {
          if (k.soft || stop.has(k.i) === stop.has(k.j)) continue;
          const A = k.y ? Y : X, R = k.y ? RY : RX;
          if (k.s * (at(k.j, A, R) - at(k.i, A, R)) < Math.min(k.need, k.s * (A[k.j] - A[k.i])) - 0.25) { stop.add(stop.has(k.i) ? k.j : k.i); more = true; }
        }
      }
      for (const i of stop) { X[i] = RX[i] + (X[i] - RX[i]) * t; Y[i] = RY[i] + (Y[i] - RY[i]) * t; }
      // (one held back so while its creature goes on, past OVER, lets go as above: it never stays past OVER)
      for (const i of stop) { const c = K[i]; if (!(waits.has(c) || c.spoken || c.px == null || c.cramp > 0 || c.aside) && (X[i] < lo[i] - 0.5 || X[i] > hi[i] + 0.5)) letGo(c); }
    }

    K.forEach((c, i) => {
      if (c.ref && dt > 0) {
        // the speed it really had: one that is held back gathers no speed against the other
        const rx = (X[i] - c.qx) / dt, ry = (Y[i] - c.qy) / dt;
        c.gvx = rx * c.gvx > 0 ? Math.sign(c.gvx) * Math.min(Math.abs(c.gvx), Math.abs(rx)) : 0;
        c.gvy = ry * c.gvy > 0 ? Math.sign(c.gvy) * Math.min(Math.abs(c.gvy), Math.abs(ry)) : 0;
        // held off its place for a while: it will choose another
        const held = Math.hypot(X[i] - WX[i], Y[i] - WY[i]) > 0.5 && Math.hypot(X[i] - TX[i], Y[i] - TY[i]) > 24;
        c.held = held ? (c.held || 0) + dt : 0;
        // (pushed past the band its places are in, or against an end of the band it is kept in: it chooses again at
        // once, while there is still a little room to go up or aside before it is pushed out of its place)
        const past = c.px != null && !waits.has(c) && ((X[i] < c.bl - 0.5 && X[i] < WX[i] - 0.5) || (X[i] > c.br + 0.5 && X[i] > WX[i] + 0.5));
        if (again.has(c) || restack.has(c) || past || (X[i] <= lo[i] + 0.5 && lo[i] > slo[i] + 0.5 && X[i] < WX[i] - 0.5) || (X[i] >= hi[i] - 0.5 && hi[i] < shi[i] - 0.5 && X[i] > WX[i] + 0.5)) c.held = 2;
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

  // Screen-space frame and true notation bounds for layout geometry checks (and the words over the staff: the
  // form shown, its box, and how big)
  api.contentBounds = (id) => {
    const c = C.get(id);
    if (!c || !c.eng || !c.eng.box) return null;
    const cs = c.sp || sp, b = c.eng.box;
    const left = c.x + c.staffOffX, topY = c.y - c.h + c.top;
    const ly = c.y - c.h + c.labelY;
    return {
      frame: { l: c.x - c.w / 2 + c.clipX, r: c.x + c.w / 2 - c.clipX, t: c.y - c.h + c.clipTop, b: c.y - c.strip },
      card: { l: c.x - c.w / 2, r: c.x + c.w / 2, t: c.y - c.h, b: c.y },
      notation: { l: left + b.x0 * cs, r: left + b.x1 * cs, t: topY + b.y0 * cs, b: topY + b.y1 * cs },
      label: c.label ? { text: c.label, px: c.labelPx, l: c.x - c.labelW / 2, r: c.x + c.labelW / 2, t: ly - c.labelPx * 0.5, b: ly + c.labelPx * 0.5 } : null,
    };
  };

  // threads first, then plates: no thread ever crosses a card
  api.draw = (c2, f, art) => {
    for (const c of api.list) art.thread(c2, c, f);
    for (const c of api.list) drawCard(c2, c, f, art);
    for (const c of api.list) if (c.waitT > 0 && !c.role && !c.gone && !c.spoken && !(c.cramp > 0)) waiting(c2, c);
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
    const pop = c.born < 0.28 ? 0.6 + 0.4 * (1 - (1 - c.born / 0.28) ** 3) + Math.sin(Math.min(1, c.born / 0.28) * Math.PI) * 0.08 : 1;
    const alpha = Math.min(1, c.born / 0.12) * (1 - c.done) * (c.gone ? Math.max(0, 1 - c.gone / 0.2) : 1);
    if (c.done > 0.6 && !c.gone && c.queued) art.chip(x, c, f);
    if (alpha <= 0.02) return;
    if (still(c) && fromPicture(x, c, f, art)) return;
    const shake = c.wrong > 0 ? Math.sin(f.t * 62) * 9 * c.wrong : 0;
    x.save();
    x.globalAlpha = alpha;
    x.translate(c.x + shake, c.y);
    const s = pop * (1 + c.lit * (c.target ? 0.03 : 0.0)) * (1 - c.done * 0.25);
    x.scale(s, s);
    face(x, c, f, art, alpha);
    if (c.target) flame(x, 0, -c.h - 1, f.t);
    x.restore();
  }

  // (#3973) A card that only waits (not played, not lit, no wrong note and no flash, wholly come and at its own size)
  // looks the same from one frame to the next. It is painted once into a picture of its own, at the glass's own
  // pixels, and the picture is put on the glass each frame, to the pixel; whatever it shows that changes paints it again
  const pictures = new WeakMap();
  let fontsNow = 0;
  if (typeof document !== "undefined") document.fonts?.addEventListener?.("loadingdone", () => fontsNow++);
  const still = (c) => !c.active && !c.target && !(c.lit > 0.02) && !(c.wrong > 0) && !c.golden && !c.flashes.length && c.born >= 0.28 && c.done === 0 && !c.gone;
  function fromPicture(x, c, f, art) {
    const T = x.getTransform(), k = T.a;
    if (!(k > 0) || T.b !== 0 || T.c !== 0 || T.d !== k) return false;
    const pad = 6 + 30 / k, ox = (pad + c.w / 2) * k, oy = (pad + c.h) * k;        // (room round it for its shadow)
    const pw = Math.ceil((c.w + pad * 2) * k), ph = Math.ceil((c.h + pad * 2) * k);
    if (!(pw > 0 && ph > 0) || pw * ph > 4e6) return false;
    const key = [k, z, sp, fontsNow, c.w, c.h, c.strip, c.k, c.sp, c.top, c.low, c.staffOffX, c.clipX, c.clipTop, c.letters, c.label, c.labelPx, c.labelY, c.kind, c.role, c.met, c.far, c.queued, c.boss, c.hpTo, c.maxHp, c.unit, Math.round(c.hp * 1000)].join("|");
    let p = pictures.get(c);
    if (!p || p.key !== key || p.eng !== c.eng || p.art !== art) {
      if (!p) { p = { cv: document.createElement("canvas") }; pictures.set(c, p); }
      if (p.cv.width !== pw || p.cv.height !== ph) { p.cv.width = pw; p.cv.height = ph; }
      const o = p.cv.getContext("2d");
      o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, pw, ph);
      o.setTransform(k, 0, 0, k, ox, oy);
      face(o, c, f, art, 1);
      Object.assign(p, { key, eng: c.eng, art });
    }
    x.save();
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalAlpha = 1;
    x.drawImage(p.cv, Math.round(T.a * c.x + T.e - ox), Math.round(T.d * c.y + T.f - oy));
    x.restore();
    return true;
  }

  // the card itself, round (0, 0) at the middle of its bottom edge: the plate, the music in the window, and the strip
  function face(x, c, f, art, alpha) {
    const cs = c.sp || sp;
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
    // what it is, in words, over the staff
    if (c.label) {
      x.font = labelFont(c.labelPx); x.textAlign = "center"; x.textBaseline = "middle";
      x.fillStyle = I.label || I.letter;
      x.fillText(c.label, 0, -c.h + c.labelY);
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
