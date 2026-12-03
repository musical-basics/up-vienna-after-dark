// The music over the heads: where each card goes so that none covers another,
// and how it is painted. The plate round it is the art direction's.
import { paint } from "./notation.js";
import { alive, onScreen, spoken, rangeOf } from "./core.js";
import { wants } from "./phrases.js";
import { clamp, TAU } from "./art/kit.js";

export function createCards(cfg) {
  const C = new Map(), prevOrder = new Map(), pairLead = new Map();
  let sp = cfg.look.staffSpace, z = 1; // staff space and camera card zoom factor
  const api = { list: [] };
  api.reset = () => { C.clear(); prevOrder.clear(); pairLead.clear(); api.list = []; };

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

  // Hysteresis on front-to-back creature order so minor bobbing or hopping never flips cards back and forth.
  function sortWithHysteresis(cards, dt) {
    const HYST_GAP = 54;
    const SWAP_HOLD = 0.32;
    const activeIds = new Set(cards.map((c) => c.id));
    for (const id of prevOrder.keys()) if (!activeIds.has(id)) prevOrder.delete(id);
    for (const key of pairLead.keys()) {
      const [a, b] = key.split("|").map(Number);
      if (!activeIds.has(a) || !activeIds.has(b)) pairLead.delete(key);
    }
    const ordered = [...cards].sort((a, b) => {
      const oa = prevOrder.has(a.id) ? prevOrder.get(a.id) : 1e6;
      const ob = prevOrder.has(b.id) ? prevOrder.get(b.id) : 1e6;
      return oa - ob || a.frontScore - b.frontScore;
    });
    for (let pass = 0; pass < ordered.length; pass++) {
      let swapped = false;
      for (let i = 0; i < ordered.length - 1; i++) {
        const a = ordered[i], b = ordered[i + 1];
        const key = `${a.id}|${b.id}`;
        const aWasTracked = prevOrder.has(a.id), bWasTracked = prevOrder.has(b.id);
        if (!aWasTracked && bWasTracked) {
          if (b.frontScore < a.frontScore) { ordered[i] = b; ordered[i + 1] = a; swapped = true; }
          continue;
        }
        if (b.frontScore + HYST_GAP < a.frontScore) {
          const held = (pairLead.get(key) || 0) + dt;
          pairLead.set(key, held);
          if (held >= SWAP_HOLD || (!aWasTracked && !bWasTracked)) {
            ordered[i] = b; ordered[i + 1] = a;
            pairLead.delete(key);
            swapped = true;
          }
        } else {
          pairLead.delete(key);
        }
      }
      if (!swapped) break;
    }
    ordered.forEach((c, idx) => prevOrder.set(c.id, idx));
    return ordered;
  }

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
    // a card goes where its creature goes, at once: the anchor is held only within a small band, so a
    // jitter or a hop does not shake it, but walking (or the camera panning) never leaves it behind
    const bandX = 8 * z, bandY = 8 * z;
    const anchorTo = (c, x, y) => {
      if (c.ax == null || c.fresh) { c.ax = x; c.ay = y; return; }
      c.ax = clamp(c.ax, x - bandX, x + bandX);
      c.ay = clamp(c.ay, y - bandY, y + bandY);
    };

    for (const e of g.enemies) {
      if (!alive(e) || !e.phrase || !onScreen(g, e)) continue;
      const a = stage.actors.get(e.id), eng = engraved.get(g.phrases[e.phrase].sheet);
      if (!a || !eng) continue;
      let c = C.get(e.id);
      if (!c) { c = { id: e.id, born: 0, x: 0, y: 0, fresh: true, done: 0, wrong: 0, flashes: [], hp: e.hp }; C.set(e.id, c); }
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

      const head = c.still ? P(c.still.cx + 40, 0.5, a.tall * 0.86) : P(a.x, a.z, a.y * (e.K.boss ? 0.25 : 1) + a.tall);
      // Stabilized layout anchor dampens hops/bobs while thread remains attached to the live head.
      const layoutY = (!e.up && !e.K.fly && !e.K.boss) ? a.y * 0.2 : a.y * (e.K.boss ? 0.25 : 1);
      const anchor = c.still ? head : P(a.x, a.z, layoutY + a.tall);
      c.hx = head.x; c.hy = head.y;
      anchorTo(c, anchor.x, anchor.y);
      c.tip = c.still ? P(a.x, a.z, a.tall * 0.95) : null;
      c.gap = Math.abs(e.x - g.wizard.x);
      c.gz = a.z;
      c.frontScore = c.gap - (a.z || 0.5) * 140;
      if (c.spoken) { c.gone2 = (c.gone2 || 0) + dt; } else { c.gone2 = 0; wanted.push(c); }
    }

    // the green notes of the hurt, and a bell's own note
    const small = (id, role, phrase, x, zLane, h, o) => {
      const eng = engraved.get(g.phrases[phrase].sheet);
      if (!eng) return;
      let c = C.get(id);
      if (!c || c.phrase !== phrase) { c = { id, born: 0, x: 0, y: 0, fresh: true, done: 0, wrong: 0, flashes: [], hp: o.hp || 0 }; C.set(id, c); }
      Object.assign(c, { keep: true, role, eng, kind: "swordsman", phrase, letters, golden: false, spoken: false, far: false, queued: false, met: !!o.met, maxHp: o.maxHp || 1, boss: false }, sizeOf(eng, letters, role, V.w * 0.9), { k: z });
      c.born += dt;
      c.hp += ((o.hp || 0) - c.hp) * Math.min(1, dt * 12);
      c.active = o.active; c.target = false; c.play = c.active ? marks(g, g.phrases[phrase]) : null;
      c.lit = (c.lit || 0) + ((c.active ? 1 : 0) - (c.lit || 0)) * Math.min(1, dt * 14);
      c.wrong = Math.max(0, c.wrong - dt * 1.6);
      for (let i = c.flashes.length - 1; i >= 0; i--) { c.flashes[i].t += dt; if (c.flashes[i].t > 0.5) c.flashes.splice(i, 1); }
      const head = P(x, zLane, h);
      c.tip = o.tip || null;
      c.hx = head.x; c.hy = head.y;
      anchorTo(c, head.x, head.y);
      c.gap = Math.abs(x - g.wizard.x) + (role === "bell" ? -2000 : 0);
      c.gz = zLane;
      c.frontScore = c.gap - (zLane || 0.5) * 140;
      wanted.push(c);
    };
    for (const e of g.allies) { if (e.hp <= 0 || !e.phrase || !onScreen(g, e)) continue; const a = stage.actors.get(e.id); if (a) small(e.id, "ally", e.phrase, a.x, a.z, a.tall, { hp: e.hp, maxHp: e.maxHp, active: !!g.attack && g.attack.phrase === e.phrase }); }
    let nth = 0;
    for (const s of g.spells) if (s.phrase && (s.loop || onScreen(g, s))) { if (s.loop) small("s" + s.id, "bell", s.phrase, s.cx + (nth++ ? 130 : -60), 0.2, 250, { active: false, met: s.met != null, tip: P(s.x, s.z, 96) }); else small("s" + s.id, "bell", s.phrase, s.x, s.z, 96, { active: false, met: s.met != null }); }
    for (const [id, c] of C) if (!c.keep) { c.gone = (c.gone || 0) + dt; c.done = 1; if (c.gone > 0.25) C.delete(id); }

    const topLimit = f.cardTop, M = 10 * z;
    const box = (c, x, y) => ({ l: x - c.w / 2, r: x + c.w / 2, t: y - c.h, b: y, y, id: c.id });
    const covered = (b) => (f.block || []).some((k) => b.l < k.r && b.r > k.l && b.t < k.b && b.b > k.t);
    const hits = (p, q) => p.l < q.r + M && p.r > q.l - M && p.t < q.b + M && p.b > q.t - M;

    const heads = [];
    for (const a of stage.actors.values()) if (a.dead < 0 && a.seen) {
      const h = P(a.x, a.z, a.y + a.tall);
      heads.push({ id: a.id, l: h.x - a.K.wide * 0.45, r: h.x + a.K.wide * 0.45, t: h.y, b: h.y + a.tall * 0.85, w: 0.05 });
    }
    {
      const w = P(g.wizard.x, g.wizard.z, stage.wiz.tall);
      heads.push({ id: 0, l: w.x - 50, r: w.x + 80, t: w.y, b: w.y + stage.wiz.tall * 0.9, w: 0.07 });
    }
    const cover = (b) => {
      let s = 0;
      for (const h of heads) {
        const ow = Math.min(b.r, h.r) - Math.max(b.l, h.l), oh = Math.min(b.b, h.b) - Math.max(b.t, h.t);
        if (ow > 0 && oh > 0) s += ow * oh * h.w;
      }
      return s;
    };

    const tries = [0, 36, -36, 72, -72, 112, -112, 160, -160, 210, -210, 270, -270, 340, -340, 420, -420];
    const ordered = sortWithHysteresis(wanted, Math.max(0, dt));

    function arrange(order) {
      const placed = [], at = new Map();
      let total = 0, jam = 0;
      for (const c of order) {
        let best = null;
        const base = c.ay - 16, lo = c.w / 2 + 8, hi = V.w - c.w / 2 - 8;
        // where it stood last time, measured from its creature (so the place walks with it)
        const keepX = c.tdx != null && !c.fresh ? c.ax + c.tdx : null, keepY = c.tdy != null && !c.fresh ? c.ay + c.tdy : null;
        const candX = [];
        if (keepX != null) candX.push(clamp(keepX, lo, hi));
        for (const dx of tries) candX.push(clamp(c.ax + dx, lo, hi));

        for (const x of candX) {
          const ys = [];
          if (keepY != null) ys.push(clamp(keepY, topLimit + c.h, V.base - 6));
          ys.push(base, base - 38, base - 78, base - 120, base - 166, base - 218, base - 276, base - 340, base + 56, base + 120, base + 190);
          for (const p of placed) if (p.l < x + c.w / 2 + M && p.r > x - c.w / 2 - M) ys.push(p.t - M, p.b + M + c.h);

          for (const y of ys) {
            const b = box(c, x, y);
            if (y > V.base - 6 || b.t < topLimit - 0.5 || covered(b)) continue;
            if (placed.some((p) => hits(b, p))) continue;
            let cost = Math.abs(x - c.ax) * 0.95 + (y > base ? (y - base) * 3.8 + 130 : base - y) + cover(b);
            // Smoothness continuity: favor keeping near previous collision-free target
            if (keepX != null) cost += (Math.abs(x - keepX) + Math.abs(y - keepY)) * 0.72;
            // Front-to-back correspondence: avoid stacking a back card lower (more forward) than an overlapping front card
            for (const p of placed) {
              if (b.l < p.r + 12 && b.r > p.l - 12 && y > p.y + 8) cost += 260;
            }
            if (!best || cost < best.cost) best = { cost, x, y, b };
          }
        }
        if (!best) {
          const x = clamp(c.ax, lo, hi), y = clamp(Math.max(base - 64, topLimit + c.h), topLimit + c.h, V.base - 6);
          best = { cost: 5000, x, y, b: box(c, x, y) };
          jam++;
        }
        placed.push(best.b);
        at.set(c, best);
        total += best.cost;
      }
      return { at, total, jam };
    }

    const plan = arrange(ordered);

    // Critically damped, velocity-capped glide toward non-overlapping targets (zero sudden teleports).
    // What glides is the card's place relative to its creature (gx, gy); the creature itself is
    // followed at once, so a card re-sorts smoothly but never trails behind a walking creature.
    for (const c of ordered) {
      const best = plan.at.get(c), lo = c.w / 2 + 8, hi = V.w - c.w / 2 - 8;
      c.tdx = best.x - c.ax;
      c.tdy = best.y - c.ay;
      if (c.fresh || c.gx == null) {
        c.gx = c.tdx;
        c.gy = c.tdy;
        c.fresh = false;
      } else if (dt > 0) {
        const tau = c.target ? 0.20 : 0.34;
        const alpha = 1 - Math.exp(-dt / tau);
        let dx = (c.tdx - c.gx) * alpha;
        let dy = (c.tdy - c.gy) * alpha;
        const stepLen = Math.hypot(dx, dy);
        const cap = (c.target ? 340 : 220) * dt;
        if (stepLen > cap && stepLen > 1e-6) {
          const s = cap / stepLen;
          dx *= s;
          dy *= s;
        }
        c.gx += dx;
        c.gy += dy;
      }
      c.x = clamp(c.ax + c.gx, lo, hi);
      c.y = clamp(c.ay + c.gy, topLimit + c.h, V.base - 6);
    }

    // Soft post-glide non-overlap enforcement preserving front-to-back priority:
    // ordered[i] (front) holds priority over ordered[j] (back) when nudging apart.
    const SEP_GAP = 6 * z;
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < ordered.length - 1; i++) {
        const a = ordered[i];
        for (let j = i + 1; j < ordered.length; j++) {
          const b = ordered[j];
          const ox = (a.w + b.w) / 2 + SEP_GAP - Math.abs(a.x - b.x);
          const oy = Math.min(a.y, b.y) - Math.max(a.y - a.h, b.y - b.h) + SEP_GAP;
          if (ox <= 0 || oy <= 0) continue;
          const bLo = b.w / 2 + 8, bHi = V.w - b.w / 2 - 8;
          const upTarget = b.y - oy;
          const sideDir = b.x >= a.x ? 1 : -1;
          const sideTarget = b.x + sideDir * ox;
          if (upTarget - b.h >= topLimit - 0.5 && oy <= ox * 1.15) {
            b.y = upTarget;
          } else if (sideTarget >= bLo && sideTarget <= bHi) {
            b.x = sideTarget;
          } else if (upTarget - b.h >= topLimit - 0.5) {
            b.y = upTarget;
          } else {
            const downTarget = b.y + oy;
            if (downTarget <= V.base - 6) b.y = downTarget;
            else {
              b.x = clamp(sideTarget, bLo, bHi);
              const remX = (a.w + b.w) / 2 + SEP_GAP - Math.abs(a.x - b.x);
              if (remX > 0) a.x = clamp(a.x - sideDir * remX, a.w / 2 + 8, V.w - a.w / 2 - 8);
            }
          }
        }
      }
    }

    for (const c of ordered) {
      c.gx = c.x - c.ax;                                     // a nudge apart is kept, as a place relative to its creature
      c.gy = c.y - c.ay;
      c.ox = c.x - c.hx;
      c.oy = c.y - c.hy;
      c.hush = Math.max(0, (c.hush || 0) - dt);
      if (c.role) c.done = c.hush > 0 ? 1 : 0;
    }

    // Back-to-front paint order: frontmost creatures (lowest frontScore) paint last (on top)
    api.list = [...C.values()]
      .filter((c) => c.eng)
      .sort((a, b) => (b.spoken || b.gone ? 1 : 0) - (a.spoken || a.gone ? 1 : 0) || (a.lit || 0) - (b.lit || 0) || (b.frontScore ?? b.gap) - (a.frontScore ?? a.gap));
  };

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
