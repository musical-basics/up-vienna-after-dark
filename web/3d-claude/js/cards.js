// The sheet music each creature carries, and all that is drawn flat over the picture: the cards, the threads that tie
// them to their creatures, health over the heads, the numbers that fly off. One canvas; a card is painted once, and
// again only when one of its notes has been played.
import { clamp, lerp, smooth, outBack, outCubic, TAU } from "./util.js";

export const HUES = ["#ff5fa2", "#4fb4ff", "#5fd06a", "#ffa32e", "#b08aff"];
const DARK = ["#7d1f4a", "#1c4a86", "#1f5c2e", "#85480c", "#49308a"];
const INK = "#1c1014", GOLD = "#d08a12", MUTE = "#8d7a64";
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };

export function createCards(canvas, engine) {
  const X = canvas.getContext("2d"), made = new Map(), numbers = [], words = []; let dpr = 1, W = 1, H = 1, unit = 8.4, small = false; const p = {};
  function size() { W = engine.W; H = engine.H; dpr = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); small = Math.min(W, H) < 560 || W < 620; unit = small ? 5.6 : clamp(H / 900, 0.9, 1.3) * 8.6; for (const c of made.values()) c.pic = null; }
  // one card, painted in its own small canvas
  function paint(c, foe, letters) {
    const P = foe.card.p, u = unit * c.big * dpr, pad = 1.5, top = 2.9, b = P.box, y0 = Math.min(b[2], -0.8), y1 = Math.max(b[3], 4.8), lab = letters ? 2.5 : 0, w = (P.w + pad * 2) * u, h = (y1 - y0 + top + 0.9 + lab) * u, g = 10 * dpr; const q = (c.pic = document.createElement("canvas")); q.width = Math.ceil(w + g * 2); q.height = Math.ceil(h + g * 2); const x = q.getContext("2d"), hue = HUES[c.hue], dark = DARK[c.hue]; x.translate(g, g);
    x.save(); x.shadowColor = "rgba(6,2,10,.75)"; x.shadowBlur = 9 * dpr; x.shadowOffsetY = 4 * dpr; rr(x, 0, 0, w, h, 0.95 * u); x.fillStyle = "#14060c"; x.fill(); x.restore();
    const e = 0.16 * u, m = 0.5 * u; let gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, hue); gr.addColorStop(1, dark); rr(x, e, e, w - e * 2, h - e * 2, 0.85 * u); x.fillStyle = gr; x.fill(); rr(x, e * 1.9, e * 1.9, w - e * 3.8, h - e * 3.8, 0.75 * u); x.strokeStyle = "rgba(255,236,190,.55)"; x.lineWidth = Math.max(1, 0.06 * u); x.stroke();
    gr = x.createLinearGradient(0, m, 0, h - m); gr.addColorStop(0, "#fffaf0"); gr.addColorStop(0.6, "#fbefd6"); gr.addColorStop(1, "#ecd9b4"); rr(x, m, m, w - m * 2, h - m * 2, 0.5 * u); x.fillStyle = gr; x.fill();
    x.textAlign = "center"; x.textBaseline = "middle"; const fs = small ? 1.75 : 1.42, room = w - m * 2 - 0.9 * u, font = (k) => { x.font = `700 ${fs * u * k}px "Barlow Condensed", sans-serif`; }; let t = P.label; font(1); for (const f of [(q) => q.replace(/^From /, ""), (q) => q.replace(/, (right|left) hand$/, ""), (q) => q.replace(/ \([^)]*\)/, ""), (q) => q.replace(/,.*$/, "")]) if (x.measureText(t).width * 0.82 > room) t = f(t); if (x.measureText(t).width > room) font(Math.max(0.74, (room / x.measureText(t).width) * 0.985)); while (x.measureText(t).width > room && t.length > 6) t = t.slice(0, -2).trimEnd() + "…"; x.fillStyle = "#6a3a24"; x.fillText(t, w / 2, m + 1.15 * u);
    x.save(); x.translate(pad * u, (top - y0) * u); x.scale(u, u);
    // the next notes stand in a light of their own
    const next = foe.card.chord < P.chords.length ? P.chords[foe.card.chord].filter((i) => !foe.card.got.includes(i)) : []; if (next.length) { const ax = next.reduce((s, i) => s + P.at[i][0], 0) / next.length, gl = x.createLinearGradient(ax - 1.5, 0, ax + 1.9, 0); gl.addColorStop(0, "rgba(255,190,60,0)"); gl.addColorStop(0.3, `rgba(255,190,60,${c.main ? 0.62 : 0.3})`); gl.addColorStop(0.7, `rgba(255,190,60,${c.main ? 0.62 : 0.3})`); gl.addColorStop(1, "rgba(255,190,60,0)"); x.fillStyle = gl; x.fillRect(ax - 1.5, y0 + 0.1, 3.4, y1 - y0 + (letters ? lab - 0.3 : 0)); }
    x.strokeStyle = "#57433c"; x.lineWidth = 0.125; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0.1, i); x.lineTo(P.w - 0.1, i); x.stroke(); }
    const done = foe.card.done; for (const o of P.ops) { const on = o.note >= 0 && done[o.note]; x.fillStyle = x.strokeStyle = on ? GOLD : INK; if (o.fill) x.fill(o.path); if (o.width) { x.lineWidth = o.width; x.stroke(o.path); } }
    if (letters) { x.textAlign = "center"; x.textBaseline = "middle"; P.chords.forEach((ch, k) => { const on = ch.every((i) => done[i]); x.font = `700 ${1.95}px "Cinzel", serif`; x.fillStyle = on ? GOLD : k === foe.card.chord ? "#b3202c" : MUTE; x.fillText(ch.map((i) => P.names[i]).join(" "), P.at[ch[0]][0] + 0.55, y1 + 1.25); }); }
    x.restore();
    c.w = w / dpr; c.h = h / dpr; c.g = g / dpr; c.key = key(foe, c);
  }
  const key = (f, c) => `${f.card.p.label}|${f.card.chord}|${f.card.got.length}|${f.card.born}|${c.main}|${c.hue}|${c.big}`;

  // where each card would like to hang: close by its creature, on nobody, inside the picture. It keeps its place until
  // another is clearly better, so cards do not jump about
  const SPOTS = [[0, -1, 0], [-0.55, -1, 0.5], [0.55, -1, 0.5], [-1.05, -0.7, 1.4], [1.05, -0.7, 1.4], [-1.15, -0.1, 2.2], [1.15, -0.1, 2.2], [0, -1.7, 1.8], [-0.8, -1.7, 2.4], [0.8, -1.7, 2.4], [0, -2.4, 3.6], [-1.1, -2.3, 4], [1.1, -2.3, 4], [-1.1, 0.55, 3.4], [1.1, 0.55, 3.4], [0, 1.1, 4.2], [-2.1, -0.6, 4.6], [2.1, -0.6, 4.6], [-2.1, 0.6, 5.4], [2.1, 0.6, 5.4]];
  const cut = (a, b, m = 0) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + m) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + m);
  function place(list, avoid, safe, dt) {
    const taken = []; for (const c of list) {
      const area = c.w * c.h; let best = null, bs = 1e9; for (let i = 0; i < SPOTS.length; i++) {
        const [a, b, far] = SPOTS[i]; const cx = c.hx + a * (c.w / 2 + 16), y = b === -1 ? c.hy - c.h - 12 : b < 0 ? c.hy + (b + 1) * (c.h + 12) - c.h - 12 : c.fy + (b - 0.55) * c.h + (b > 1 ? 10 : -c.h * 0.5), r = { x: clamp(cx - c.w / 2, safe.x0, Math.max(safe.x0, safe.x1 - c.w)), y: clamp(y, safe.y0, Math.max(safe.y0, safe.y1 - c.h)), w: c.w, h: c.h };
        let s = far * 0.07 + (i === c.spot ? -0.22 : 0) + Math.hypot(r.x + c.w / 2 - cx, r.y - y) / 260; for (const t of taken) s += (cut(r, t, 8) / area) * 9; for (const t of avoid) s += (cut(r, t.r, t.pad || 0) / area) * t.k; s += (cut(r, { x: c.hx - 16, y: c.hy, w: 32, h: Math.max(10, c.fy - c.hy) }) / area) * 2.5; if (s < bs) { bs = s; best = r; c.next = i; }
      }
      c.spot = c.next; taken.push(best); if (c.x == null) { c.x = best.x; c.y = best.y + 14; } const k = 1 - Math.exp(-dt * 9); c.x += (best.x - c.x) * k; c.y += (best.y - c.y) * k;
    }
    // while they glide they still make room for each other
    for (let n = 0; n < 2; n++) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j], ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (ox <= 0 || oy <= 0) continue; if (ox < oy) { const s = (a.x + a.w / 2 < b.x + b.w / 2 ? -1 : 1) * ox * 0.5; a.x += s; b.x -= s; } else { const s = (a.y + a.h / 2 < b.y + b.h / 2 ? -1 : 1) * oy * 0.5; a.y += s; b.y -= s; } }
  }

  // G: the rules; show: { letters, tall(kind), safe, avoid, on }
  function draw(G, f, o) {
    X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, canvas.width, canvas.height); X.setTransform(dpr, 0, 0, dpr, 0, 0); if (!o.on) { made.clear(); return; } const dt = f.dt, t = f.t, live = new Set();
    const head = (a, k = 1) => { engine.toScreen(a.x, o.tall(a.kind) * k, a.z, p); return { x: p.x, y: p.y }; }, foot = (a) => { engine.toScreen(a.x, 0.05, a.z, p); return { x: p.x, y: p.y }; };
    const hh = head(G.hero), hf = foot(G.hero), hw = small ? 22 : 40, avoid = [...o.avoid, { r: { x: hf.x - hw, y: hh.y - 8, w: hw * 2, h: hf.y - hh.y + 24 }, k: 14, pad: 6 }];
    for (const g of [...G.ghosts, ...G.foes]) { if (g.down) continue; const a = head(g), b = foot(g), q = (small ? 12 : 24) * ((g.r || 0.4) / 0.4); avoid.push({ r: { x: b.x - q, y: a.y + 6, w: q * 2, h: Math.max(8, b.y - a.y) }, k: g.K ? 2.4 : 1.6 }); }
    const list = []; for (const e of G.foes) { if (!e.open || !e.card) continue; live.add(e.id); let c = made.get(e.id); if (!c) { c = { hue: e.hue, spot: -1, t: 0, big: 1, shake: 0, gone: 0 }; made.set(e.id, c); } c.hue = e.hue; c.foe = e; c.main = G.target === e || (!G.target && e === o.first); c.big = (e.kind === "conductor" ? 1.12 : 1) * (c.main && !small ? 1.16 : 1); /* the one being read is a size larger */ const a = head(e), b = foot(e); c.hx = a.x; c.hy = a.y; c.fy = b.y; c.t += dt; if (!c.pic || c.key !== key(e, c)) paint(c, e, o.letters); list.push(c); }
    for (const [id, c] of made) if (!live.has(id)) { c.gone += dt; if (c.gone > 0.22 || !c.pic) made.delete(id); else { X.globalAlpha = 1 - c.gone / 0.22; const s = 1 + c.gone; X.drawImage(c.pic, c.x - c.g - (c.w * (s - 1)) / 2, c.y - c.g - (c.h * (s - 1)) / 2 - c.gone * 40, (c.w + c.g * 2) * s, (c.h + c.g * 2) * s); X.globalAlpha = 1; } } else c.gone = 0;
    list.sort((a, b) => (a.foe.kind === "conductor" ? -1 : 0) - (b.foe.kind === "conductor" ? -1 : 0) || a.foe.id - b.foe.id); place(list, avoid, o.safe, dt);
    // health over every head that has lost some, and over those whose music is open
    const bar = (a, k, col, w) => { const q = head(a, 1), y = q.y + 3, x = q.x - w / 2; X.fillStyle = "rgba(12,4,10,.82)"; rr(X, x - 1.5, y - 1.5, w + 3, 7, 3.5); X.fill(); if (k > 0) { X.fillStyle = col; rr(X, x, y, Math.max(3, w * clamp(k)), 4, 2); X.fill(); } };
    for (const e of G.foes) if (e.state !== "born" && e.kind !== "conductor") bar(e, e.hp / e.maxHp, e.open ? HUES[e.hue] : "#ff6a5a", clamp(20 + e.maxHp * 0.36, 26, 62) * (small ? 0.7 : 1)); for (const g of G.ghosts) if (!g.down && G.foes.length) bar(g, g.hp / g.maxHp, "#7fe07a", small ? 22 : 32);
    // threads first, so no card hides behind one
    for (const c of list) { const x = clamp(c.hx, c.x + 14, c.x + c.w - 14), below = c.y > c.hy, y = below ? c.y + 2 : c.y + c.h - 2, tx = c.hx, ty = below ? c.fy : Math.max(c.hy + 4, y); X.lineCap = "round"; for (const [w, col] of [[5, "rgba(10,4,14,.6)"], [2.4, HUES[c.hue]]]) { X.beginPath(); X.moveTo(x, y); X.quadraticCurveTo((x + tx) / 2 + (c.hx - x) * 0.2, (y + ty) / 2 + 5, tx, ty); X.lineWidth = w; X.strokeStyle = col; X.stroke(); } X.beginPath(); X.arc(tx, ty, 4.2, 0, TAU); X.fillStyle = HUES[c.hue]; X.fill(); X.lineWidth = 1.5; X.strokeStyle = "#14060c"; X.stroke(); }
    for (const c of [...list].reverse()) { const k = outBack(clamp(c.t / 0.24)), s = 0.6 + 0.4 * k; c.shake = Math.max(0, c.shake - dt * 4); c.bump = Math.max(0, (c.bump || 0) - dt * 6); const dx = Math.sin(t * 60) * 5 * c.shake, q = s * (1 + c.bump * 0.05); X.globalAlpha = clamp(c.t / 0.12); const cx = c.x + c.w / 2, cy = c.y + c.h / 2; if (c.main) { X.save(); X.shadowColor = "rgba(255,196,80,.9)"; X.shadowBlur = 16; rr(X, c.x + dx + 1, c.y + 1, c.w - 2, c.h - 2, 8); X.fillStyle = "#ffc850"; X.fill(); X.restore(); } X.drawImage(c.pic, cx + dx - (c.w / 2 + c.g) * q, cy - (c.h / 2 + c.g) * q, (c.w + c.g * 2) * q, (c.h + c.g * 2) * q); X.globalAlpha = 1; }
    // whoever is out of the picture: a small arrow at its edge
    const S = o.safe, mx = (S.x0 + S.x1) / 2, my = (S.y0 + S.y1) / 2, rx = (S.x1 - S.x0) / 2 - 16, ry = (S.y1 - S.y0) / 2 - 6; for (const e of G.foes) { if (e.state === "born") continue; engine.toScreen(e.x, 0.8, e.z, p); if (p.x > -10 && p.x < W + 10 && p.y > -10 && p.y < S.y1 + 60) continue; const dx = p.x - mx, dy = p.y - my, k = 1 / Math.max(Math.abs(dx) / rx, Math.abs(dy) / ry), x = mx + dx * k, y = my + dy * k, a = Math.atan2(dy, dx), b = 1 + 0.14 * Math.sin(t * 6); X.save(); X.translate(x, y); X.rotate(a); X.scale(b, b); X.beginPath(); X.moveTo(13, 0); X.lineTo(-8, 9.5); X.lineTo(-3.5, 0); X.lineTo(-8, -9.5); X.closePath(); X.lineWidth = 4; X.lineJoin = "round"; X.strokeStyle = "#14060c"; X.stroke(); X.fillStyle = e.kind === "conductor" ? "#c090ff" : "#ff6a5a"; X.fill(); X.restore(); }
    for (let i = numbers.length - 1; i >= 0; i--) { const n = numbers[i]; n.t += dt; const k = n.t / n.life; if (k >= 1) { numbers.splice(i, 1); continue; } engine.toScreen(n.x, n.y, n.z, p); const s = n.s * (k < 0.14 ? lerp(0.4, 1.25, k / 0.14) : lerp(1.25, 1, clamp((k - 0.14) / 0.12))), y = p.y - outCubic(k) * n.rise, x = p.x + n.dx * outCubic(k); X.globalAlpha = 1 - smooth((k - 0.6) / 0.4); X.font = `800 ${s}px "Barlow Condensed", sans-serif`; X.textAlign = "center"; X.textBaseline = "middle"; X.lineJoin = "round"; X.lineWidth = s * 0.22; X.strokeStyle = "rgba(20,6,12,.92)"; X.strokeText(n.txt, x, y); X.fillStyle = n.col; X.fillText(n.txt, x, y); } X.globalAlpha = 1;
  }
  return {
    size, draw, clear() { made.clear(); numbers.length = words.length = 0; }, get small() { return small; },
    number(x, y, z, txt, col, s = 22, o = {}) { if (numbers.length > 46) numbers.shift(); numbers.push({ x, y, z, txt: String(txt), col, s: s * (small ? 0.75 : 1), t: 0, life: o.life || 0.95, rise: o.rise || 44, dx: o.dx ?? (Math.random() - 0.5) * 44 }); },
    wrong(foe) { const c = made.get(foe.id); if (c) c.shake = 1; }, bump(foe) { const c = made.get(foe.id); if (c) c.bump = 1; },
    // for the proofs: where every card lies now
    rects() { return [...made.values()].filter((c) => !c.gone && c.pic).map((c) => ({ id: c.foe.id, x: c.x, y: c.y, w: c.w, h: c.h, t: c.t })); },
  };
}
