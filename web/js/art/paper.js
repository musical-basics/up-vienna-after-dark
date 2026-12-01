// ART 2, PAPER THEATRE: a toy theatre of printed, cut-out card, lit by candles.
// Flats slide in their grooves, puppets rock along on wires, fireballs are
// tissue paper, and whoever is beaten is torn in two.
import { KIND, WIZ, TAU, PI, clamp, lerp, smooth, maker, flick, canvas, softSprite, rgba, mix, Bits, hash, outBack, outCubic, propsOf, lampsBetween } from "./kit.js";
import { Pen } from "./vec.js";
import { WIZARD, MOUSE, HEDGEHOG, SCARECROW, MUMMY } from "./paper-figures.js";

const INK = "#241612", CREAM = "#fbf1d9", EDGE = "#f3e6c8";
const K_STRIP = { mouse: "#b34a66", hedgehog: "#b8622a", scarecrow: "#56812c", mummy: "#2f7d7a", bigmummy: "#2f7d7a", jack: "#5b2f9a" };

export async function create({ cfg }) {
  const pen = new Pen();
  const scraps = new Bits(420), pows = new Bits(24), halves = new Bits(14), curls = new Bits(120);
  let view = null, place = "street", baked = null, bakeKey = "", sprites = null, spriteKey = 0;
  const warm = softSprite("255,196,110", 128, [[0, 0.85], [0.4, 0.3], [1, 0]]), dark = softSprite("8,4,16", 128, [[0, 0.8], [0.55, 0.42], [1, 0]]);

  /* ---------------------------------------------------------------- the paper -- */
  const grain = (() => { const c = canvas(256, 256), x = c.getContext("2d"), d = x.createImageData(256, 256), q = maker(3); for (let i = 0; i < d.data.length; i += 4) { const v = q(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v < 0.5 ? 0 : 255; d.data[i + 3] = v < 0.08 || v > 0.92 ? 42 : Math.abs(v - 0.5) * 22; } x.putImageData(d, 0, 0); x.strokeStyle = "rgba(255,255,255,.10)"; for (let i = 0; i < 60; i++) { const a = q() * TAU, px = q() * 256, py = q() * 256; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 14, py + Math.sin(a) * 14); x.stroke(); } return c; })();
  const hatchTile = (() => { const c = canvas(7, 7), x = c.getContext("2d"); x.strokeStyle = "rgba(36,18,14,.5)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-1, 8); x.lineTo(8, -1); x.moveTo(-4, 4); x.lineTo(4, -4); x.moveTo(3, 11); x.lineTo(11, 3); x.stroke(); return c; })();
  function texture(x, w, h, a = 0.5) { x.save(); x.globalCompositeOperation = "source-atop"; x.globalAlpha = a; x.fillStyle = x.createPattern(grain, "repeat"); x.fillRect(0, 0, w, h); x.restore(); }

  // print a piece, cut it out with a white edge
  function cut(fn, { border = 5.5, s = 1.6, light = true } = {}) {
    const U = 520, o = 260, c = canvas(U * s, U * s), x = c.getContext("2d");
    x.scale(s, s); x.translate(o, o + 60);
    pen.clear(); fn(pen);
    pen.hull(x, "rgba(60,36,26,.55)", border + 0.9);
    pen.hull(x, EDGE, border);
    const hp = x.createPattern(hatchTile, "repeat");
    pen.ink(x, INK, 2.6, (col) => (col === "hatch" ? hp : col));
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (light) {
      x.globalCompositeOperation = "source-atop";
      x.globalAlpha = 0.55; x.fillStyle = x.createPattern(grain, "repeat"); x.fillRect(0, 0, c.width, c.height); x.globalAlpha = 1;
    }
    // trim
    const d = x.getImageData(0, 0, c.width, c.height).data; let l = c.width, r = 0, t = c.height, b = 0;
    for (let yy = 0; yy < c.height; yy += 2) for (let xx = 0; xx < c.width; xx += 2) if (d[(yy * c.width + xx) * 4 + 3] > 8) { if (xx < l) l = xx; if (xx > r) r = xx; if (yy < t) t = yy; if (yy > b) b = yy; }
    l = Math.max(0, l - 3); t = Math.max(0, t - 3); r = Math.min(c.width, r + 4); b = Math.min(c.height, b + 4);
    const k = canvas(r - l, b - t), kx = k.getContext("2d"); kx.drawImage(c, -l, -t);
    const sh = canvas(r - l, b - t), sx = sh.getContext("2d"); sx.drawImage(k, 0, 0); sx.globalCompositeOperation = "source-in"; sx.fillStyle = "#07030c"; sx.fillRect(0, 0, sh.width, sh.height);
    const hot = canvas(r - l, b - t), hx = hot.getContext("2d"); hx.drawImage(k, 0, 0); hx.globalCompositeOperation = "source-in"; hx.fillStyle = "#fff3cf"; hx.fillRect(0, 0, hot.width, hot.height);
    const gold = canvas(r - l, b - t), gx = gold.getContext("2d"); gx.drawImage(k, 0, 0); gx.globalCompositeOperation = "source-in"; gx.fillStyle = "#ffcf4a"; gx.fillRect(0, 0, gold.width, gold.height);
    return { c: k, sh, hot, gold, x: l / s - o, y: t / s - o - 60, w: (r - l) / s, h: (b - t) / s };
  }
  function bakeSprites() {
    const s = Math.min(3, Math.max(1.2, view.dpr * view.S * 1.2));
    if (sprites && Math.abs(s - spriteKey) < 0.15) return;
    spriteKey = s;
    const all = (o) => Object.fromEntries(Object.entries(o).map(([k, f]) => [k, cut(f, { s })]));
    sprites = { wiz: all(WIZARD), mouse: all(MOUSE), hedgehog: all(HEDGEHOG), scarecrow: all(SCARECROW), mummy: all(MUMMY) };
    // tissue flames, one over the other
    const flame = (col, r, k) => cut((P) => P.fill(col, (p) => { const n = 9; for (let i = 0; i <= n; i++) { const a = -PI * 0.5 + (i / n) * PI, rr = r * (1 + Math.sin(i * 2.4 + k) * 0.08); p[i ? "lineTo" : "moveTo"](Math.cos(a) * rr, Math.sin(a) * rr); } p.quadraticCurveTo(-r * 0.8, r * 0.9, -r * 2.2, r * 0.45 + k * 2); p.quadraticCurveTo(-r * 1.3, r * 0.2, -r * 2.9, -k); p.quadraticCurveTo(-r * 1.4, -r * 0.3, -r * 2, -r * 0.7 - k); p.quadraticCurveTo(-r * 0.7, -r * 0.9, 0, -r); p.closePath(); }), { s, border: 2.6 });
    sprites.flame = [flame("#c5382a", 21, 0), flame("#ee7d2c", 15.5, 2), flame("#f8c74a", 10.5, 1)];
    sprites.pow = [["#c5382a", 62, 13], ["#f0902f", 48, 11], ["#ffe08a", 31, 9]].map(([col, r, n]) => cut((P) => P.fill(col, (p) => { for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, q = i % 2 ? r * 0.62 : r * (0.86 + hash(i * 3 + n) * 0.28); p[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); }), { s, border: 3 }));
    sprites.cloud = [0, 1, 2].map((n) => cut((P) => { P.fill(["#4a5590", "#3f4a84", "#555f9c"][n], (p) => { p.moveTo(-110, 20); p.bezierCurveTo(-140, 0, -110, -34, -74, -22); p.bezierCurveTo(-60, -60, 0, -60, 10, -28); p.bezierCurveTo(40, -54, 92, -40, 88, -10); p.bezierCurveTo(130, -8, 126, 24, 96, 22); p.closePath(); }); P.pen("rgba(24,20,60,.55)", 2, (p) => { p.arc(-40, -8, 22, 2.6, 5.2); p.moveTo(40, -14); p.arc(26, -14, 20, 3.2, 5.4); p.moveTo(-90, 8); p.lineTo(80, 8); p.moveTo(-60, 14); p.lineTo(60, 14); }); }, { s, border: 4 }));
    sprites.cat = [0, 1].map((shut) => cut((P) => {
      P.line("#2a2030", 7, (p) => { p.moveTo(-16, -6); p.bezierCurveTo(-40, -4, -36, -28, -46, -34); });
      P.fill("#2a2030", (p) => { p.moveTo(-20, 0); p.quadraticCurveTo(-24, -28, -4, -38); p.quadraticCurveTo(16, -38, 16, -16); p.lineTo(18, 0); p.closePath(); });
      P.fill("#2a2030", (p) => { p.moveTo(-6, -42); p.lineTo(-5, -64); p.lineTo(6, -55); p.lineTo(13, -55); p.lineTo(24, -64); p.lineTo(24, -42); p.quadraticCurveTo(22, -30, 9, -30); p.quadraticCurveTo(-4, -30, -6, -42); });
      if (shut) P.pen("#e8b84a", 2, (p) => { p.moveTo(0, -46); p.lineTo(7, -46); p.moveTo(13, -46); p.lineTo(20, -46); }); else { P.mdot("#e8b84a", 4, -46, 4); P.mdot("#e8b84a", 16, -46, 4); P.mdot(INK, 4.6, -46, 1.8); P.mdot(INK, 16.6, -46, 1.8); }
      P.pen("#8a7a6a", 1.4, (p) => { p.moveTo(10, -39); p.lineTo(10, -37); p.moveTo(18, -38); p.lineTo(30, -40); p.moveTo(18, -36); p.lineTo(29, -34); });
    }, { s, border: 4 }));
    sprites.moon = cut((P) => {
      P.dot("#f1dfae", 0, 0, 62);
      P.mark("hatch", (p) => { p.arc(0, 0, 61, 0.5, 2.9); p.quadraticCurveTo(-20, 34, 0, 20); p.closePath(); });
      for (let i = 0; i < 24; i++) P.pen("rgba(90,60,30,.45)", 1.4, (p) => { const a = (i / 24) * TAU; p.moveTo(Math.cos(a) * 54, Math.sin(a) * 54); p.lineTo(Math.cos(a) * 60, Math.sin(a) * 60); });
      for (const x of [-21, 21]) { P.moval("#fffaf0", x, -10, 11, 9); P.pen(INK, 2, (p) => p.ellipse(x, -10, 11, 9, 0, 0, TAU)); P.mdot(INK, x + 3, -9, 4.4); P.pen(INK, 2.6, (p) => { p.moveTo(x - 14, -24 - Math.sign(x) * -4); p.quadraticCurveTo(x, -31, x + 14, -24 + Math.sign(x) * -4); }); }
      P.pen(INK, 2, (p) => { p.moveTo(0, -8); p.quadraticCurveTo(10, 8, 2, 14); p.lineTo(-4, 13); });
      P.moval("#8a3a2a", 2, 30, 8, 9); P.pen(INK, 2, (p) => p.ellipse(2, 30, 8, 9, 0, 0, TAU));
      P.moval("rgba(206,92,70,.35)", -34, 12, 10, 7); P.moval("rgba(206,92,70,.35)", 36, 12, 10, 7);
    }, { s, border: 6 });
  }

  /* --------------------------------------------------------------- the flats -- */
  const COL = { plum: "#4d3d68", blue: "#3c5478", ochre: "#6a543c", teal: "#33595c", brick: "#6e3f48", slate: "#3d4262", olive: "#4b5536" };
  // a lit window is a hole with the candle behind it
  function hole(x, px, py, w, h, lit, round) {
    x.save();
    const p = new Path2D(); if (round) { p.moveTo(px, py + h); p.lineTo(px, py + w / 2); p.arc(px + w / 2, py + w / 2, w / 2, PI, 0); p.lineTo(px + w, py + h); p.closePath(); } else p.rect(px, py, w, h);
    if (lit) { x.shadowColor = "rgba(255,190,90,.9)"; x.shadowBlur = 18; }
    x.fillStyle = lit ? "#ffc766" : "#171a30"; x.fill(p); x.shadowBlur = 0;
    if (lit) { x.clip(p); const g = x.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, "#e8963c"); g.addColorStop(1, "#ffdf95"); x.fillStyle = g; x.fill(p); x.restore(); x.save(); }
    x.strokeStyle = INK; x.lineWidth = 2; x.stroke(p); x.lineWidth = 1.4; x.beginPath(); x.moveTo(px + w / 2, py); x.lineTo(px + w / 2, py + h); x.moveTo(px, py + h * 0.45); x.lineTo(px + w, py + h * 0.45); x.stroke();
    x.restore();
  }
  function flat(x, path, col, { edge = 3.4, ink = true, sh = 16 } = {}) {
    x.save(); x.shadowColor = "rgba(4,2,12,.75)"; x.shadowBlur = sh; x.shadowOffsetX = 5; x.shadowOffsetY = 4; x.lineJoin = "round"; x.strokeStyle = "#cfc0a0"; x.lineWidth = edge * 2; x.stroke(path); x.restore();
    x.fillStyle = col; x.fill(path);
    if (ink) { x.strokeStyle = INK; x.lineWidth = 1.8; x.lineJoin = "round"; x.stroke(path); }
  }
  function hatchIn(x, path, a = 0.5) { x.save(); x.clip(path); x.globalAlpha = a; x.fillStyle = x.createPattern(hatchTile, "repeat"); x.fillRect(-50, -50, 4000, 1400); x.restore(); }
  function facade(x, q, px, base, w, h, col, kind) {
    const top = base - h, roof = 40 + q() * 40, p = new Path2D();
    if (kind === 0) { p.moveTo(px, base); p.lineTo(px, top); p.lineTo(px - 7, top); p.lineTo(px + w / 2, top - roof); p.lineTo(px + w + 7, top); p.lineTo(px + w, top); p.lineTo(px + w, base); }
    else if (kind === 1) { p.moveTo(px, base); p.lineTo(px, top); p.lineTo(px - 6, top); p.lineTo(px + 14, top - roof); p.lineTo(px + w - 14, top - roof); p.lineTo(px + w + 6, top); p.lineTo(px + w, top); p.lineTo(px + w, base); }
    else { p.moveTo(px, base); p.lineTo(px, top); p.bezierCurveTo(px + 6, top - 22, px + w * 0.22, top - 12, px + w * 0.25, top - 34); p.bezierCurveTo(px + w * 0.32, top - 66, px + w * 0.68, top - 66, px + w * 0.75, top - 34); p.bezierCurveTo(px + w * 0.78, top - 12, px + w - 6, top - 22, px + w, top); p.lineTo(px + w, base); }
    p.closePath();
    flat(x, p, col);
    x.save(); x.clip(p);
    x.fillStyle = mix(col, "#0d0a1c", 0.3); if (kind < 2) { x.beginPath(); x.moveTo(px - 8, top); x.lineTo(px + (kind ? 14 : w / 2), top - roof); x.lineTo(px + w - (kind ? 14 : w / 2), top - roof); x.lineTo(px + w + 8, top); x.fill(); x.strokeStyle = "rgba(20,10,20,.5)"; x.lineWidth = 1.3; for (let r = 0; r < roof; r += 9) { x.beginPath(); x.moveTo(px, top - r); x.lineTo(px + w, top - r); x.stroke(); for (let t = px + (r % 18); t < px + w; t += 16) { x.beginPath(); x.arc(t, top - r, 5, 0, PI); x.stroke(); } } }
    x.globalAlpha = 0.4; x.fillStyle = x.createPattern(hatchTile, "repeat"); x.fillRect(px, top, w * 0.24, h); x.globalAlpha = 1;
    x.fillStyle = mix(col, "#f3e6c8", 0.16); x.fillRect(px - 4, top - 1, w + 8, 7); x.fillRect(px, base - 108, w, 5);
    x.strokeStyle = INK; x.lineWidth = 1.4; x.strokeRect(px - 4, top - 1, w + 8, 7); x.strokeRect(px, base - 108, w, 5);
    x.restore();
    const n = Math.max(2, Math.floor(w / 52)), gw = w / n;
    for (let r = 0, y = top + 26; y < base - 140; y += 66, r++) for (let i = 0; i < n; i++) { const wx = px + gw * (i + 0.5) - 12; x.fillStyle = mix(col, "#f3e6c8", 0.22); x.fillRect(wx - 4, y - 5, 32, 4); x.strokeStyle = INK; x.lineWidth = 1.2; x.strokeRect(wx - 4, y - 5, 32, 4); hole(x, wx, y, 24, 40, q() < 0.3, r % 2 === 0 && kind === 2); }
    if (kind === 2) hole(x, px + w / 2 - 12, top - 42, 24, 34, true, true);
    // the ground floor
    const door = px + w * (0.2 + q() * 0.4);
    x.fillStyle = "#20142a"; x.beginPath(); x.moveTo(door, base); x.lineTo(door, base - 62); x.arc(door + 18, base - 62, 18, PI, 0); x.lineTo(door + 36, base); x.fill(); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(); x.fillStyle = "#e8b84a"; x.beginPath(); x.arc(door + 30, base - 34, 2.6, 0, TAU); x.fill();
    const shop = door - px > w / 2 ? px + 12 : door + 50, sw = door - px > w / 2 ? door - px - 26 : px + w - door - 62;
    if (sw > 40) { hole(x, shop, base - 66, sw, 44, q() < 0.6, false); x.fillStyle = ["#8a3030", "#2f5f66", "#8a6a2a"][Math.floor(q() * 3)]; x.beginPath(); x.moveTo(shop - 6, base - 90); x.lineTo(shop + sw + 6, base - 90); x.lineTo(shop + sw + 12, base - 70); x.lineTo(shop - 12, base - 70); x.fill(); x.fillStyle = "rgba(243,230,200,.65)"; const sn = Math.floor(sw / 14); for (let i = 0; i < sn; i += 2) x.fillRect(shop - 6 + i * ((sw + 12) / sn), base - 90, (sw + 12) / sn, 20); x.strokeStyle = INK; x.lineWidth = 1.6; x.strokeRect(shop - 8, base - 90, sw + 16, 20); }
  }
  function tower(x, px, base, w, h, col, q) {
    const p = new Path2D(), top = base - h, n = 4, cw = (w + 16) / (n * 2 - 1);
    p.moveTo(px, base); p.lineTo(px, top + 16); p.lineTo(px - 8, top + 16); for (let i = 0; i < n * 2 - 1; i++) { const a = px - 8 + i * cw; p.lineTo(a, i % 2 ? top : top - 16); p.lineTo(a + cw, i % 2 ? top : top - 16); } p.lineTo(px + w + 8, top + 16); p.lineTo(px + w, top + 16); p.lineTo(px + w, base); p.closePath();
    flat(x, p, col); x.save(); x.clip(p); bricks(x, px - 10, top, w + 20, h, 0.3, q); x.globalAlpha = 0.5; x.fillStyle = x.createPattern(hatchTile, "repeat"); x.fillRect(px - 8, top - 20, w * 0.3, h + 20); x.restore();
    hole(x, px + w / 2 - 11, top + 46, 22, 40, true, true); hole(x, px + w / 2 - 9, top + 138, 18, 34, false, true);
  }
  function bricks(x, px, py, w, h, a, q) { x.strokeStyle = `rgba(22,14,30,${a})`; x.lineWidth = 1.3; for (let y = py, r = 0; y < py + h; y += 17, r++) { x.beginPath(); x.moveTo(px, y); x.lineTo(px + w, y); x.stroke(); for (let t = px + (r % 2) * 17; t < px + w; t += 34) if (q() < 0.75) { x.beginPath(); x.moveTo(t, y); x.lineTo(t, y + 17); x.stroke(); } } }

  function bake() {
    const key = `${place}|${Math.round(view.h)}|${Math.round(view.w)}|${view.keysH}|${(view.dpr * view.S).toFixed(2)}`;
    if (key === bakeKey) return;
    bakeKey = key;
    bakeSprites();
    const d = Math.min(1.5, view.dpr * view.S), hz = view.horizon, q = maker(place === "vineyard" ? 15 : place === "gate" ? 27 : 41);
    const strip = (w, h, draw) => { const c = canvas(w * d, h * d), x = c.getContext("2d"); x.scale(d, d); draw(x, w, h); texture2(x, c); return { c, w, h }; };
    const texture2 = (x, c) => { x.setTransform(1, 0, 0, 1, 0, 0); texture(x, c.width, c.height, 0.42); };
    baked = { d };
    baked.sky = strip(view.w, hz + 12, (x, w, h) => {
      const bands = place === "vineyard" ? ["#0f1534", "#161d47", "#20275a", "#31306c", "#50407a"] : place === "gate" ? ["#10122f", "#191a42", "#272253", "#402a5e", "#633862"] : ["#0b0f26", "#121736", "#1b2048", "#292652", "#3c2c57"];
      x.fillStyle = bands[0]; x.fillRect(0, 0, w, h);
      for (let b = 1; b < 5; b++) {      // torn strips, each a little warmer
        const y = h * (0.16 + b * 0.175), p = new Path2D(); p.moveTo(-20, h + 20); p.lineTo(-20, y); for (let i = 0; i <= 60; i++) p.lineTo((i / 60) * (w + 40) - 20, y + Math.sin(i * 0.5 + b * 2) * 9 + (q() - 0.5) * 6); p.lineTo(w + 20, h + 20); p.closePath();
        x.save(); x.shadowColor = "rgba(2,2,14,.7)"; x.shadowBlur = 20; x.shadowOffsetY = -4; x.fillStyle = bands[b]; x.fill(p); x.restore(); x.strokeStyle = "rgba(243,230,200,.16)"; x.lineWidth = 2; x.stroke(p);
      }
      for (let i = 0; i < 90; i++) { const sx = q() * w, sy = Math.pow(q(), 1.2) * h * 0.72, r = 1.4 + q() * q() * 4.4; x.fillStyle = `rgba(251,241,217,${0.35 + q() * 0.5})`; x.beginPath(); if (r > 3) for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, rr = k % 2 ? r * 0.36 : r; x[k ? "lineTo" : "moveTo"](sx + Math.cos(a) * rr, sy + Math.sin(a) * rr); } else x.arc(sx, sy, r * 0.6, 0, TAU); x.fill(); }
    });
    const city = (x, w, h, col, litN, spire) => {
      const p = new Path2D(); let px = 0; p.moveTo(-10, h + 10); p.lineTo(-10, h - 60);
      while (px < w + 10) { const bw = 34 + q() * 54, bh = 46 + q() * 74, k = q(); p.lineTo(px, h - bh); if (k < 0.45) p.lineTo(px + bw / 2, h - bh - 24 - q() * 18); else if (k < 0.62) p.quadraticCurveTo(px + bw / 2, h - bh - 46, px + bw, h - bh); else if (k < 0.7) { p.lineTo(px + bw * 0.42, h - bh); p.lineTo(px + bw * 0.46, h - bh - 52); p.lineTo(px + bw * 0.54, h - bh - 52); p.lineTo(px + bw * 0.58, h - bh); } p.lineTo(px + bw, h - bh); px += bw; }
      p.lineTo(w + 10, h + 10); p.closePath(); flat(x, p, col, { edge: 2, ink: false, sh: 12 });
      if (spire) { const s = new Path2D(), sx = w * 0.46; s.moveTo(sx - 44, h); s.lineTo(sx - 44, h - 130); s.lineTo(sx - 30, h - 152); s.lineTo(sx - 12, h - 160); s.lineTo(sx, h - 330); s.lineTo(sx + 12, h - 160); s.lineTo(sx + 30, h - 152); s.lineTo(sx + 44, h - 130); s.lineTo(sx + 44, h); s.closePath(); flat(x, s, mix(col, "#f3e6c8", 0.06), { edge: 2, ink: false, sh: 12 }); hatchIn(x, s, 0.4); hole(x, sx - 7, h - 126, 14, 30, true, true); const dm = new Path2D(); dm.moveTo(w * 0.7 - 60, h); dm.lineTo(w * 0.7 - 60, h - 90); dm.bezierCurveTo(w * 0.7 - 60, h - 190, w * 0.7 + 60, h - 190, w * 0.7 + 60, h - 90); dm.lineTo(w * 0.7 + 60, h); flat(x, dm, mix(col, "#f3e6c8", 0.04), { edge: 2, ink: false, sh: 12 }); }
      x.fillStyle = "#ffc766"; for (let i = 0; i < litN; i++) x.fillRect(q() * w, h - 14 - q() * 60, 4, 7);
    };
    baked.far = strip(1600, 350, (x, w, h) => city(x, w, h, place === "vineyard" ? "#2c2f66" : "#211f4a", 60, true));
    if (place === "vineyard") baked.mid = strip(1900, 290, (x, w, h) => {
      for (let L = 0; L < 3; L++) {
        const base = 66 + L * 64, top = (u) => base + Math.sin(u * TAU + L * 2.1) * 32 + Math.sin(u * TAU * 2 + L) * 14, p = new Path2D();
        p.moveTo(-10, h + 10); for (let i = 0; i <= 80; i++) p.lineTo((i / 80) * w, top(i / 80)); p.lineTo(w + 10, h + 10); p.closePath(); flat(x, p, ["#24475c", "#22504e", "#21463a"][L], { edge: 2.6 });
        x.save(); x.clip(p); x.lineWidth = 2; for (let r = 1; r < 8; r++) { x.strokeStyle = "rgba(20,14,24,.5)"; x.beginPath(); for (let i = 0; i <= 120; i++) x[i ? "lineTo" : "moveTo"]((i / 120) * w, top(i / 120) + r * (13 + L * 3)); x.stroke(); for (let i = 0; i < 120; i++) { const u = i / 120, yy = top(u) + r * (13 + L * 3); x.fillStyle = i % 3 ? "rgba(134,170,92,.36)" : "rgba(40,80,60,.6)"; x.beginPath(); x.ellipse(u * w, yy - 4, 5 + L, 3.6 + L * 0.6, 0.4, 0, TAU); x.fill(); } } x.restore();
      }
    });
    else baked.mid = strip(1700, 330, (x, w, h) => {
      if (place === "gate") { for (let i = 0; i < 22; i++) { const px = i * 78 + q() * 30, th = 150 + q() * 110, p = new Path2D(); p.moveTo(px - 5, h); p.lineTo(px - 4, h - 40); p.bezierCurveTo(px - 44, h - 60, px - 28, h - th, px, h - th - 30); p.bezierCurveTo(px + 28, h - th, px + 44, h - 60, px + 4, h - 40); p.lineTo(px + 5, h); p.closePath(); flat(x, p, ["#1f3f4c", "#23364f", "#1c4542"][i % 3], { edge: 2.2, sh: 10 }); hatchIn(x, p, 0.45); } }
      else { let px = -10, i = 0; while (px < w) { const bw = 96 + q() * 70; facadeBack(x, q, px, h, bw, 170 + q() * 110, ["#2c2748", "#283252", "#33284a", "#263a4a"][i++ % 4]); px += bw + 2; } }
    });
    function facadeBack(x, q, px, base, w, h, col) { const p = new Path2D(), top = base - h; p.moveTo(px, base); p.lineTo(px, top); p.lineTo(px + w / 2, top - 30 - q() * 34); p.lineTo(px + w, top); p.lineTo(px + w, base); p.closePath(); flat(x, p, col, { edge: 2, sh: 10 }); for (let wx = px + 14; wx < px + w - 22; wx += 30) for (let y = top + 18; y < base - 60; y += 44) if (q() < 0.8) hole(x, wx, y, 13, 22, q() < 0.16, false); }
    // the row at the back of the street
    const W = place === "street" ? 2240 : place === "gate" ? 2300 : 2000, H = Math.min(540, hz - 10);
    baked.rowW = W;
    baked.row = strip(W, H, (x, w, h) => {
      if (place === "street") {
        const list = [[190, 330, "plum", 0], [150, 270, "ochre", 1], [230, 390, "blue", 2], [170, 300, "brick", 0], [260, 350, "teal", 1], [160, 280, "slate", 0], [220, 400, "plum", 2], [180, 310, "ochre", 1], [240, 340, "blue", 0], [200, 290, "brick", 1], [180, 370, "teal", 2]];
        let px = 14; for (const [bw, bh, c, k] of list) { facade(x, q, px, h, bw, Math.min(bh * 0.84, h - 90), COL[c], k); px += bw + 9; }
      } else if (place === "gate") {
        const p = new Path2D(), top = h - 196; p.moveTo(-10, h + 8); p.lineTo(-10, top); for (let i = 0; i < w + 40; i += 52) { p.lineTo(i, top); p.lineTo(i, top - 24); p.lineTo(i + 28, top - 24); p.lineTo(i + 28, top); } p.lineTo(w + 10, h + 8); p.closePath(); flat(x, p, "#4a4862"); x.save(); x.clip(p); bricks(x, 0, top - 24, w, 230, 0.34, q); x.restore();
        for (const [gx, s] of [[180, 1], [1260, 0.86]]) {
          const tw = 104 * s, gap = 190 * s, th = 372 * s, p2 = new Path2D(); p2.rect(gx + tw - 8, h - 268 * s, gap + 16, 268 * s);
          flat(x, p2, "#54506e"); x.save(); x.clip(p2); bricks(x, gx + tw, h - 270, gap, 270, 0.32, q); x.restore();
          const ax = gx + tw + gap / 2, aw = 66 * s, ah = 178 * s; x.save(); x.fillStyle = "#ffcf70"; x.shadowColor = "rgba(255,180,80,.8)"; x.shadowBlur = 34; x.beginPath(); x.moveTo(ax - aw, h); x.lineTo(ax - aw, h - ah + aw); x.arc(ax, h - ah + aw, aw, PI, 0); x.lineTo(ax + aw, h); x.fill(); x.restore(); x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.moveTo(ax - aw, h); x.lineTo(ax - aw, h - ah + aw); x.arc(ax, h - ah + aw, aw, PI, 0); x.lineTo(ax + aw, h); x.stroke(); x.lineWidth = 4.4; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(ax + i * aw * 0.28, h); x.lineTo(ax + i * aw * 0.28, h - ah * (0.98 - Math.abs(i) * 0.08)); x.stroke(); } for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(ax - aw, h - i * 30 * s); x.lineTo(ax + aw, h - i * 30 * s); x.stroke(); }
          tower(x, gx, h, tw, th, "#5a5574", q); tower(x, gx + tw + gap, h, tw, th, "#5a5574", q);
          for (const k of [0, 1]) { const fx = gx + tw / 2 + k * (tw + gap), fy = h - th - 16; x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx, fy - 54); x.stroke(); const fp = new Path2D(); fp.moveTo(fx, fy - 54); fp.lineTo(fx + 48, fy - 46); fp.lineTo(fx + 34, fy - 36); fp.lineTo(fx + 48, fy - 25); fp.lineTo(fx, fy - 28); fp.closePath(); flat(x, fp, k ? "#b8402e" : "#e8b84a", { edge: 2, sh: 6 }); }
          const sh = new Path2D(); sh.moveTo(ax - 26, h - 256 * s); sh.lineTo(ax + 26, h - 256 * s); sh.quadraticCurveTo(ax + 28, h - 216 * s, ax, h - 200 * s); sh.quadraticCurveTo(ax - 28, h - 216 * s, ax - 26, h - 256 * s); flat(x, sh, "#b8402e", { edge: 2.4, sh: 6 }); x.fillStyle = CREAM; x.fillRect(ax - 25, h - 238 * s, 50, 11);
        }
        facade(x, q, 800, h, 170, 250, COL.ochre, 0); facade(x, q, 980, h, 140, 210, COL.teal, 1); facade(x, q, 1990, h, 190, 260, COL.brick, 0);
      } else {
        for (const [gx, gw, gh, c] of [[90, 320, 190, "ochre"], [1150, 280, 168, "brick"]]) {
          const p = new Path2D(); p.moveTo(gx, h + 4); p.lineTo(gx, h - gh * 0.55); p.lineTo(gx - 24, h - gh * 0.55); p.lineTo(gx + 40, h - gh - 34); p.lineTo(gx + gw - 40, h - gh - 34); p.lineTo(gx + gw + 24, h - gh * 0.55); p.lineTo(gx + gw, h - gh * 0.55); p.lineTo(gx + gw, h + 4); p.closePath(); flat(x, p, COL[c]);
          x.save(); x.clip(p); x.fillStyle = "#7a3a30"; x.fillRect(gx - 30, h - gh - 40, gw + 60, gh * 0.45 + 40); x.strokeStyle = "rgba(30,12,14,.55)"; x.lineWidth = 1.4; for (let r = 0; r < 12; r++) for (let t = gx - 30 + (r % 2) * 9; t < gx + gw + 30; t += 18) { x.beginPath(); x.arc(t, h - gh - 34 + r * 11, 9, 0, PI); x.stroke(); } x.restore();
          for (let i = 0; i < 4; i++) if (i !== 2) hole(x, gx + 24 + i * (gw - 70) / 3, h - 82, 36, 42, true, false);
          const dx = gx + 24 + 2 * (gw - 70) / 3; hole(x, dx - 2, h - 90, 42, 90, true, true);
          const b = new Path2D(); b.arc(dx + 66, h - 112, 15, 0, TAU); flat(x, b, "#5f8a3a", { edge: 2, sh: 5 }); x.strokeStyle = INK; x.lineWidth = 3; x.beginPath(); x.moveTo(dx + 20, h - 130); x.lineTo(dx + 66, h - 130); x.stroke();
        }
        // trellises, leaf by leaf
        for (let i = 470; i < 1960; i += 58) { if (i > 1100 && i < 1470) continue; x.strokeStyle = "#5c3a24"; x.lineWidth = 6; x.beginPath(); x.moveTo(i, h + 4); x.lineTo(i, h - 96); x.stroke(); x.strokeStyle = INK; x.lineWidth = 1.4; x.strokeRect(i - 3, h - 96, 6, 100);
          for (let k = 0; k < 11; k++) { const lx = i + q() * 58 - 22, ly = h - 24 - q() * 74, r = 10 + q() * 7, p = new Path2D(); for (let j = 0; j <= 10; j++) { const a = (j / 10) * TAU, rr = j % 2 ? r : r * 0.66; p[j ? "lineTo" : "moveTo"](lx + Math.cos(a) * rr, ly + Math.sin(a) * rr * 0.9); } p.closePath(); flat(x, p, ["#4f7a3a", "#3f6a3c", "#648a3e"][k % 3], { edge: 1.6, sh: 4 }); }
          if (q() < 0.6) { const gx = i + 12, gy = h - 44; for (let k = 0; k < 8; k++) { const p = new Path2D(); p.arc(gx + (k % 3) * 7 + (k > 5 ? 4 : 0), gy + Math.floor(k / 3) * 7, 4.6, 0, TAU); x.fillStyle = "#7a4a96"; x.fill(p); x.strokeStyle = INK; x.lineWidth = 1.2; x.stroke(p); } } }
      }
      const g = x.createLinearGradient(0, h - 200, 0, h); g.addColorStop(0, "rgba(10,6,24,.0)"); g.addColorStop(1, "rgba(10,6,24,.42)"); x.globalCompositeOperation = "source-atop"; x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = "rgba(14,12,44,.26)"; x.fillRect(0, 0, w, h);
    });
    bakeLedges(d, q);
    bakeGround(d, q);
    bakeFront(d, q);
  }
  /* ----------------------------------------------------------------- ledges -- */
  // set pieces of card, one before the other, each with its white edge
  const LZ = cfg.ledges.z, LK = 0.94 + 0.12 * LZ, LH = 330;
  function bakeLedges(d, q) {
    const W = Math.round(cfg.ledges.period * LK), c = canvas(W * d, LH * d), x = c.getContext("2d");
    x.scale(d, d);
    baked.ledges = { c, w: W, h: LH };
    const base = LH - 6, X = (u) => u * LK, Y = (h) => base - cfg.ledges.heights[h] * LK * 0.97, list = cfg.ledges.places[place];
    const R = (a, b, w, h) => { const p = new Path2D(); p.rect(a, b, w, h); return p; };
    const tex = (p, a = 0.45) => { x.save(); x.clip(p); x.globalAlpha = a; x.fillStyle = x.createPattern(hatchTile, "repeat"); x.fillRect(0, 0, W, LH); x.restore(); };
    const top = (a, b, y, col) => { flat(x, R(a, y - 9, b - a, 12), col, { edge: 2, sh: 8 }); x.fillStyle = "rgba(255,240,210,.22)"; x.fillRect(a + 1, y - 8.4, b - a - 2, 2.4); };
    const stones = (a, b, y0, y1, col) => { const p = R(a, y0, b - a, y1 - y0 + 8); flat(x, p, col, { edge: 2.4, sh: 12 }); x.save(); x.clip(p); x.strokeStyle = "rgba(24,14,26,.5)"; x.lineWidth = 1.5; let r = 0; for (let y = y0 + 3; y < y1; y += 16, r++) for (let u = a - (r % 2) * 18; u < b; ) { const w = 22 + q() * 22; x.fillStyle = q() < 0.4 ? "rgba(243,230,200,.07)" : "rgba(20,10,26,.12)"; x.beginPath(); x.roundRect(u + 1, y, w - 2, 14, 5); x.fill(); x.stroke(); u += w; } x.restore(); x.save(); x.clip(p); x.globalAlpha = 0.5; x.fillStyle = x.createPattern(hatchTile, "repeat"); x.fillRect(a, y1 - 26, b - a, 40); x.fillRect(a, y0, 20, y1 - y0); x.restore(); };
    const steps = (x0, yT, yB, run, n, col) => { const p = new Path2D(); p.moveTo(x0, yB + 6); p.lineTo(x0, yT); for (let i = 0; i < n; i++) { const u = x0 - (run * (i + 1)) / n; p.lineTo(u, yT + ((yB - yT) * i) / n); p.lineTo(u, yT + ((yB - yT) * (i + 1)) / n); } p.lineTo(x0 - run, yB + 6); p.closePath(); flat(x, p, col, { edge: 2.2, sh: 8 }); tex(p, 0.35); };
    const wood = (pts, w) => { x.lineCap = "round"; x.lineJoin = "round"; for (const [col, lw] of [["rgba(0,0,0,.5)", w + 8], ["#cfc0a0", w + 5], [INK, w + 2], ["#7a5230", w]]) { x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); for (const s of pts) { x.moveTo(s[0], s[1]); x.lineTo(s[2], s[3]); } x.stroke(); } };
    const ladder = (u, yT, yB) => { const L = []; for (let k = 1; k < 8; k++) { const t = k / 8, y = lerp(yT - 14, yB, t); L.push([lerp(u + 4, u - 14, t), y, lerp(u + 22, u + 6, t), y]); } wood([[u + 4, yT - 14, u - 14, yB], [u + 22, yT - 14, u + 6, yB], ...L], 3); };
    const SC = place === "vineyard" ? "#4c5560" : place === "gate" ? "#55506c" : "#4a4460";
    for (const h of [2, 1]) for (const l of list) if (l.h === h) {     // the upper ones stand behind
      const a = X(l.x0), b = X(l.x1), y = Y(h), y0 = h === 2 ? Y(1) : base, k = list.indexOf(l), w = b - a;
      if (place === "vineyard") {
        if (h === 1) for (let u = a + 24; u < b - 16; u += 52) { x.fillStyle = "#4a2f22"; x.fillRect(u, y - 44, 4, 40); for (let j = 0; j < 4; j++) { const lx = u + q() * 46 - 18, ly = y - 18 - q() * 24, r = 7 + q() * 5, p = new Path2D(); for (let m = 0; m <= 10; m++) { const t = (m / 10) * TAU, rr = m % 2 ? r : r * 0.66; p[m ? "lineTo" : "moveTo"](lx + Math.cos(t) * rr, ly + Math.sin(t) * rr * 0.9); } p.closePath(); flat(x, p, ["#34562f", "#2c4d33", "#42602f"][j % 3], { edge: 1.1, sh: 3 }); } }
        stones(a, b, y, y0, SC); top(a, b, y, "#5a7040"); for (let u = a + 4; u < b - 4; u += 9) { x.strokeStyle = q() < 0.5 ? "#86a052" : "#5f7a40"; x.lineWidth = 2; x.beginPath(); x.moveTo(u, y - 7); x.lineTo(u + q() * 6 - 3, y - 14 - q() * 5); x.stroke(); }
      } else if (place === "gate") {
        if (h === 2) { const p = new Path2D(); p.moveTo(a, y); p.lineTo(a, y - 24); for (let u = a; u < b - 4; u += 50) { const e = Math.min(u + 30, b); p.lineTo(u, y - 24); p.lineTo(u, y - 48); p.lineTo(e, y - 48); p.lineTo(e, y - 24); } p.lineTo(b, y - 24); p.lineTo(b, y); p.closePath(); flat(x, p, "#474360", { edge: 2.2, sh: 8 }); tex(p, 0.35); }
        stones(a, b, y, y0, SC);
        if (h === 1) for (let u = a + 40; u < b - 60; u += 104) { const p = new Path2D(); p.moveTo(u, y0 + 4); p.lineTo(u, y + 48); p.arc(u + 27, y + 48, 27, PI, 0); p.lineTo(u + 54, y0 + 4); p.closePath(); x.fillStyle = q() < 0.45 ? "#7a5a34" : "#15101f"; x.fill(p); x.strokeStyle = EDGE; x.globalAlpha = 0.5; x.lineWidth = 3; x.stroke(p); x.globalAlpha = 1; x.strokeStyle = INK; x.lineWidth = 1.8; x.stroke(p); }
        top(a, b, y, "#6f6a86");
      } else if (h === 1 && k === 3) {
        stones(a, b, y + 10, y0, "#5a4452"); for (let u = a + 26; u < b - 60; u += 98) { const p = new Path2D(); p.moveTo(u, y0 + 4); p.lineTo(u, y + 54); p.arc(u + 29, y + 54, 29, PI, 0); p.lineTo(u + 58, y0 + 4); p.closePath(); x.fillStyle = q() < 0.6 ? "#8a6636" : "#1a1220"; x.fill(p); x.strokeStyle = INK; x.lineWidth = 2; x.stroke(p); }
        const p = R(a - 6, y - 6, w + 12, 26); flat(x, p, "#7a3a34", { edge: 2.2, sh: 8 }); x.save(); x.clip(p); x.strokeStyle = "rgba(30,12,14,.6)"; x.lineWidth = 1.4; for (let r = 0; r < 3; r++) for (let u = a - 10 + (r % 2) * 7; u < b + 10; u += 14) { x.beginPath(); x.arc(u, y - 2 + r * 9, 8, 0, PI); x.stroke(); } x.restore(); top(a - 6, b + 6, y, "#94564a");
      } else if (h === 1) {
        const n = Math.max(2, Math.round(w / 150)); for (let i = 0; i <= n; i++) { x.fillStyle = "#4a3222"; x.fillRect(a + 8 + ((w - 20) * i) / n, y, 6, y0 - y + 4); }
        const back = R(a + 10, y + 22, w - 20, y0 - y - 18); x.fillStyle = "#1c1322"; x.fill(back);
        const cnt = R(a + 2, y0 - 36, w - 4, 40); flat(x, cnt, "#5c4030", { edge: 2, sh: 8 }); tex(cnt, 0.4);
        for (let u = a + 24; u < b - 26; u += 34) { const cc = ["#a04a3a", "#7d8a3a", "#b8862f", "#7a4a86"][Math.floor(q() * 4)]; for (let j = 0; j < 3; j++) { const p = new Path2D(); p.arc(u + (j % 2) * 10 + 2, y0 - 41 - Math.floor(j / 2) * 8, 6, 0, TAU); x.fillStyle = cc; x.fill(p); x.strokeStyle = INK; x.lineWidth = 1.3; x.stroke(p); } }
        const s = 24, cols = [["#8a3030", "#c9b998"], ["#2f5f66", "#c9b998"]][k % 2], m = Math.round((w + 20) / s), p = new Path2D(); p.moveTo(a - 10, y - 4); p.lineTo(b + 10, y - 4); for (let i = m; i > 0; i--) { const u1 = a - 10 + (i * (w + 20)) / m, u0 = a - 10 + ((i - 1) * (w + 20)) / m; if (i === m) p.lineTo(u1, y + 18); p.quadraticCurveTo((u0 + u1) / 2, y + 34, u0, y + 18); } p.closePath(); flat(x, p, cols[0], { edge: 2.2, sh: 8 }); x.save(); x.clip(p); x.fillStyle = cols[1]; for (let i = 0; i < m; i += 2) x.fillRect(a - 10 + (i * (w + 20)) / m, y - 6, (w + 20) / m, 44); x.restore(); x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke(p); top(a - 10, b + 10, y, "#b8a07a");
      } else {
        const back = R(a, y - 96, w, y0 - y + 100); flat(x, back, "#3f4a70", { edge: 2.2, sh: 10 }); tex(back, 0.3); for (let u = a + 22; u < b - 40; u += 74) hole(x, u, y - 78, 32, 70, q() < 0.4, true);
        x.strokeStyle = "#cfc0a0"; x.lineWidth = 4; const rail = () => { x.beginPath(); x.moveTo(a, y - 32); x.lineTo(b, y - 32); for (let u = a + 4; u < b; u += 14) { x.moveTo(u, y - 32); x.lineTo(u, y - 8); } x.stroke(); }; rail(); x.strokeStyle = "#241c30"; x.lineWidth = 2; rail();
        for (let u = a + 14; u < b - 20; u += 90) { const p = new Path2D(); p.moveTo(u, y + 4); p.lineTo(u + 24, y + 4); p.lineTo(u, y + 34); p.closePath(); flat(x, p, "#2f3858", { edge: 1.6, sh: 4 }); } top(a - 8, b + 8, y, "#6a7090");
      }
    }
    for (const l of list) { const a = X(l.x0), y = Y(l.h), yB = l.h === 2 ? Y(1) - 4 : base, run = cfg.ledges.ways[l.down].run * LK; if (l.down === "steps") steps(a + 3, y, yB, run, l.h === 1 ? 6 : 5, SC); else if (l.down === "ladder") ladder(a - 2, y, yB); else wood([[a + 6, y - 4, a - run, yB]], 8); }
    baked.props = propsOf(place);
    for (const p of baked.props) if (p.type !== "cat") { x.save(); x.translate(X(p.x), Y(p.h) - 3); x.scale(p.flip, 1); thing(x, p.type); x.restore(); }
    if (place === "street") for (const l of list) if (l.h === 2) { const a = X(l.x0) - 140, b = X(l.x0) - 8, y = Y(2) - 44; x.strokeStyle = "#cfc0a0"; x.lineWidth = 1.6; x.beginPath(); x.moveTo(a, y + 26); x.quadraticCurveTo((a + b) / 2, y + 36, b, y); x.stroke(); for (let i = 0; i < 5; i++) { const u = a + 18 + i * 22, v = y + 28 + Math.sin((i / 5) * PI) * 4 - i * 3.8, p = new Path2D(); p.moveTo(u, v); p.lineTo(u + 16, v - 2); p.lineTo(u + 15, v + 22); p.lineTo(u + 1, v + 23); p.closePath(); flat(x, p, ["#9a9078", "#6a7f94", "#94687a", "#8a86a4", "#6f8a86"][i], { edge: 1.4, sh: 4 }); } }
    x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(12,8,30,.34)"; x.fillRect(0, 0, W, LH);      // quieter than what can be fought
    x.setTransform(1, 0, 0, 1, 0, 0); texture(x, c.width, c.height, 0.36);
  }
  function thing(x, t) {
    const F = (col, fn) => { const p = new Path2D(); fn(p); flat(x, p, col, { edge: 1.8, sh: 5 }); return p; };
    if (t === "barrel") { F("#7a5230", (p) => { p.moveTo(-11, 0); p.quadraticCurveTo(-15, -15, -11, -30); p.lineTo(11, -30); p.quadraticCurveTo(15, -15, 11, 0); p.closePath(); }); x.fillStyle = "#3a3a44"; x.fillRect(-13, -10, 26, 3); x.fillRect(-13, -23, 26, 3); }
    else if (t === "crate") { F("#8a6a42", (p) => p.rect(-13, -26, 26, 26)); x.strokeStyle = INK; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-13, -26); x.lineTo(13, 0); x.moveTo(13, -26); x.lineTo(-13, 0); x.stroke(); }
    else if (t === "basket") { for (let i = 0; i < 7; i++) F(i % 2 ? "#7a4a96" : "#6a3f86", (p) => p.arc(-9 + i * 3.1, -17 - (i % 3) * 3, 4.6, 0, TAU)); F("#8a6a3a", (p) => { p.moveTo(-14, -14); p.lineTo(14, -14); p.lineTo(10, 0); p.lineTo(-10, 0); p.closePath(); }); }
    else if (t === "sack") F("#8f8268", (p) => { p.moveTo(-12, 0); p.quadraticCurveTo(-17, -18, -5, -24); p.lineTo(-8, -31); p.lineTo(8, -31); p.lineTo(5, -24); p.quadraticCurveTo(17, -18, 12, 0); p.closePath(); });
    else if (t === "pot") { for (let i = 0; i < 5; i++) F(i % 2 ? "#4f7a3a" : "#3f6a3c", (p) => p.ellipse(-7 + i * 3.6, -18 - (i % 3) * 4, 5.4, 4.2, i, 0, TAU)); F("#a04a3a", (p) => { p.moveTo(-9, -13); p.lineTo(9, -13); p.lineTo(6, 0); p.lineTo(-6, 0); p.closePath(); }); for (const u of [-5, 3, 8]) { x.fillStyle = "#c9768a"; x.beginPath(); x.arc(u, -24, 3, 0, TAU); x.fill(); } }
    else if (t === "lantern") { F("#3a3350", (p) => p.rect(-2, -28, 4, 28)); F("#ffd27a", (p) => p.rect(-7, -42, 14, 15)); F("#3a3350", (p) => { p.moveTo(-10, -42); p.lineTo(0, -53); p.lineTo(10, -42); p.closePath(); }); }
  }
  function ledgeLife(c, f) {
    const t = f.t, P = cfg.ledges.period;
    for (const p of baked.props) if (p.type === "lantern" || p.type === "cat") for (let k = Math.floor(f.cam / P) - 1; k * P < f.cam + view.w + 200; k++) {
      const o = project(p.x + k * P, LZ, p.y, f);
      if (o.x < -80 || o.x > view.w + 80) continue;
      if (p.type === "lantern") { const v = 0.85 + flick(t, p.seed) * 0.15; c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.5 * v; c.drawImage(warm, o.x - 60, o.y - 98, 120, 120); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; }
      else { c.save(); c.translate(o.x, o.y - 3); c.scale(p.flip * 0.62, 0.62); c.rotate(Math.sin(t * 1.3 + p.seed) * 0.05); spr(c, sprites.cat[(t * 0.7 + p.seed) % 5 < 0.2 ? 1 : 0], { drop: [3, 4] }); c.restore(); }
    }
  }
  // stage boards, each sliding at its own pace
  function bakeGround(d, q) {
    const H = cfg.look.ground + 10, W = 1300;
    baked.rows = []; let y = 0, i = 0;
    while (y < H) {
      const rh = 15 + (y / H) * 19, u = y / H, c = canvas(W * d, Math.ceil(rh * d) + 2), x = c.getContext("2d"); x.scale(d, d);
      const tone = place === "vineyard" ? ["#3a4034", "#23261f"] : place === "gate" ? ["#4a4048", "#2b2430"] : ["#4b3c46", "#291f2c"], base = mix(tone[0], tone[1], u * 0.8 + q() * 0.14);
      x.fillStyle = base; x.fillRect(0, 0, W, rh + 2);
      x.strokeStyle = "rgba(20,10,14,.35)"; x.lineWidth = 1.2; for (let k = 0; k < 10; k++) { const yy = q() * rh, a = q() * W; x.beginPath(); x.moveTo(a, yy); x.bezierCurveTo(a + 90, yy + q() * 4 - 2, a + 180, yy + q() * 4 - 2, a + 300, yy); x.stroke(); }
      for (let k = 0; k < 4; k++) { x.strokeStyle = "rgba(20,10,14,.4)"; x.beginPath(); x.ellipse(q() * W, rh * 0.5, 9, rh * 0.18, 0, 0, TAU); x.stroke(); }
      for (let t = (i % 3) * 190 + q() * 60; t < W; t += 430) { x.fillStyle = "rgba(10,5,10,.65)"; x.fillRect(t, 0, 2.2, rh); for (const s of [-7, 9]) { x.fillStyle = "rgba(12,6,10,.7)"; x.beginPath(); x.arc(t + s, rh * 0.5, 2, 0, TAU); x.fill(); } }
      // painted on the boards: cobbles, or grass
      if (place === "vineyard") { if (u < 0.22 || u > 0.8) for (let k = 0; k < 30; k++) { const gx = q() * W; x.strokeStyle = q() < 0.5 ? "rgba(96,134,64,.75)" : "rgba(60,96,52,.8)"; x.lineWidth = 2.4; x.beginPath(); x.moveTo(gx, rh); x.quadraticCurveTo(gx + 3, rh * 0.5, gx + q() * 12 - 6, 1); x.stroke(); } }
      else { x.strokeStyle = "rgba(160,150,176,.17)"; x.lineWidth = 1.6; const bw = 46 + u * 26; for (let t = (i % 2) * bw * 0.5; t < W; t += bw) { x.beginPath(); x.roundRect(t + 3, 3, bw - 8, rh - 6, 6); x.stroke(); } }
      x.fillStyle = "rgba(255,240,210,.09)"; x.fillRect(0, 0, W, 1.4); x.fillStyle = "rgba(6,2,8,.75)"; x.fillRect(0, rh - 1.8, W, 2.4);
      x.setTransform(1, 0, 0, 1, 0, 0); texture(x, c.width, c.height, 0.3);
      baked.rows.push({ c, y, h: rh, w: W }); y += rh; i++;
    }
  }
  // the proscenium: a valance of red paper, two drapes, the footlights
  function bakeFront(d, q) {
    const w = view.w, n = Math.round(w / 122), vh = 92;
    const c = canvas(w * d, (vh + 20) * d), x = c.getContext("2d"); x.scale(d, d);
    const p = new Path2D(); p.moveTo(-10, -20); p.lineTo(-10, vh * 0.6); for (let i = 0; i < n; i++) { const a = (i / n) * w, b = ((i + 1) / n) * w; p.quadraticCurveTo((a + b) / 2, vh * 1.18, b, vh * 0.6); } p.lineTo(w + 10, -20); p.closePath();
    x.save(); x.shadowColor = "rgba(0,0,0,.8)"; x.shadowBlur = 18; x.shadowOffsetY = 5; x.fillStyle = "#7a1f24"; x.fill(p); x.restore(); x.save(); x.clip(p);
    for (let i = 0; i < n; i++) { const a = (i / n) * w, b = w / n, g = x.createLinearGradient(a, 0, a + b, 0); g.addColorStop(0, "rgba(30,4,10,.62)"); g.addColorStop(0.5, "rgba(200,60,50,.22)"); g.addColorStop(1, "rgba(30,4,10,.62)"); x.fillStyle = g; x.fillRect(a, -10, b, vh + 20); x.strokeStyle = "rgba(40,6,12,.7)"; x.lineWidth = 1.6; for (let k = 1; k < 5; k++) { x.beginPath(); x.moveTo(a + b * k / 5, -10); x.quadraticCurveTo(a + b * k / 5, vh * 0.5, a + b * (0.5 + (k / 5 - 0.5) * 0.5), vh); x.stroke(); } }
    x.strokeStyle = "#d8a53c"; x.lineWidth = 12; x.stroke(p); x.strokeStyle = INK; x.lineWidth = 1.4; x.setLineDash([3, 4]); x.stroke(p); x.restore(); x.setLineDash([]); x.strokeStyle = EDGE; x.lineWidth = 2; x.stroke(p);
    for (let i = 1; i < n; i++) { const a = (i / n) * w; x.fillStyle = "#d8a53c"; x.beginPath(); x.moveTo(a, vh * 0.56); x.lineTo(a - 7, vh * 0.6 + 26); x.lineTo(a + 7, vh * 0.6 + 26); x.fill(); x.beginPath(); x.arc(a, vh * 0.58, 6, 0, TAU); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.2; x.stroke(); }
    x.setTransform(1, 0, 0, 1, 0, 0); texture(x, c.width, c.height, 0.4); baked.valance = { c, w, h: vh + 20 };
    const dh = view.base, dw = 58, e = canvas(dw * d, dh * d), z = e.getContext("2d"); z.scale(d, d);
    const r = new Path2D(); r.moveTo(-10, -10); r.lineTo(dw * 0.75, -10); for (let i = 0; i <= 10; i++) r.lineTo(dw * 0.62 + Math.sin(i * 1.1) * 7 - (i === 7 ? 13 : 0), (i / 10) * dh); r.lineTo(-10, dh + 10); r.closePath();
    z.save(); z.shadowColor = "rgba(0,0,0,.85)"; z.shadowBlur = 16; z.shadowOffsetX = 4; z.fillStyle = "#6d1b20"; z.fill(r); z.restore(); z.save(); z.clip(r); for (let k = 0; k < 4; k++) { const g = z.createLinearGradient(k * 12, 0, k * 12 + 12, 0); g.addColorStop(0, "rgba(24,2,8,.6)"); g.addColorStop(0.5, "rgba(190,56,48,.2)"); g.addColorStop(1, "rgba(24,2,8,.6)"); z.fillStyle = g; z.fillRect(k * 12, 0, 12, dh); } z.fillStyle = "#d8a53c"; z.fillRect(0, dh * 0.7 - 6, dw, 12); z.restore(); z.strokeStyle = "#d8a53c"; z.lineWidth = 3; z.stroke(r);
    z.setTransform(1, 0, 0, 1, 0, 0); texture(z, e.width, e.height, 0.4); baked.drape = { c: e, w: dw, h: dh };
  }

  /* ------------------------------------------------------------------ places -- */
  const depth = (z) => 0.94 + 0.12 * z;
  const zOf = (y) => (y - view.lane(0)) / cfg.look.laneDepth;
  function project(x, z, h, f) { const k = depth(z); return { x: (x - (f.cam + view.x0) - 720) * k + 720 + view.x0 + f.sx, y: view.lane(z) - h * k * 0.97 + f.sy, k }; }
  function tile(c, s, off, y) { let x = -(((off % s.w) + s.w) % s.w); for (; x < view.w; x += s.w) c.drawImage(s.c, x, y, s.w + 0.6, s.h); }
  function spr(c, s, o = {}) {
    if (o.drop) { c.globalAlpha = (o.a ?? 1) * 0.36; c.drawImage(s.sh, s.x + o.drop[0], s.y + o.drop[1], s.w, s.h); c.globalAlpha = o.a ?? 1; }
    c.drawImage(o.hot ? s.hot : s.c, s.x, s.y, s.w, s.h);
  }
  // a puppet: pieces, each [sprite, x, y, angle, sx]
  function puppet(c, pieces, o) {
    if (o.lit > 0.02) { c.globalAlpha = o.lit * (o.a ?? 1); for (const [s, x, y, a, sc = 1] of pieces) { c.save(); c.translate(x, y); c.rotate(a); c.scale(sc, 1); const g = 5; c.drawImage(s.gold, s.x - g, s.y - g, s.w + g * 2, s.h + g * 2); c.restore(); } }
    c.globalAlpha = 0.34 * (o.a ?? 1);
    for (const [s, x, y, a, sc = 1] of pieces) { c.save(); c.translate(x + (o.flip ? -8 : 8), y + 7); c.rotate(a); c.scale(sc, 1); c.drawImage(s.sh, s.x, s.y, s.w, s.h); c.restore(); }
    c.globalAlpha = o.a ?? 1;
    for (const [s, x, y, a, sc = 1] of pieces) { c.save(); c.translate(x, y); c.rotate(a); c.scale(sc, 1); spr(c, s, { drop: [1.5, 2.5], hot: o.hot, a: o.a ?? 1 }); c.restore(); }
    if (o.calm > 0.05) { c.globalAlpha = 0.5 * o.calm; for (const [s, x, y, a, sc = 1] of pieces) { c.save(); c.translate(x, y); c.rotate(a); c.scale(sc, 1); c.drawImage(s.sh, s.x, s.y, s.w, s.h); c.restore(); } }
    c.globalAlpha = 1;
  }
  const rock = (walk, amt) => Math.sin(walk) * amt;

  function piecesOf(a, t) {
    const S = sprites, w = a.wind, s = a.strike;
    if (a.kind === "mouse") { const r = rock(a.walk * 1.1, 0.11) - w * 0.2 + s * 0.22; return { rot: r, hop: Math.abs(Math.sin(a.walk * 1.1)) * 8, list: [[S.mouse.body, 0, 0, 0], [S.mouse.head, 4, -56, Math.sin(a.walk * 1.1 + 1) * 0.1 + w * 0.1], [S.mouse.arm, 8, -32, -0.06 - w * 0.8 + s * 0.6 + Math.sin(t * 5 + a.seed) * 0.05]] }; }
    if (a.kind === "hedgehog") { if (a.roll > 0.45) return { rot: 0, hop: Math.abs(Math.sin(a.rollA * 0.8)) * 7, list: [[S.hedgehog.ball, 0, -42, -a.rollA]] }; return { rot: rock(a.walk, 0.09) - w * 0.14 + s * 0.16, hop: Math.abs(Math.sin(a.walk)) * 5, list: [[S.hedgehog.body, 0, 0, 0]] }; }
    if (a.kind === "scarecrow" || a.kind === "jack") { const q = a.walk * 1.3; return { rot: rock(q, 0.1) - w * 0.16 + s * 0.18, hop: Math.abs(Math.sin(q)) * 15, list: [[S.scarecrow.pole, 0, 0, 0], [S.scarecrow.arm, -8, -136, PI + 0.12 + Math.sin(q + 1) * 0.2 - w * 0.4, 1], [S.scarecrow.coat, 0, -78, 0], [S.scarecrow.arm, 10, -136, 0.06 + Math.sin(q) * 0.2 - w * 1.1 + s * 1.2], [S.scarecrow.head, 2, -152, Math.sin(q + 0.6) * 0.14 + Math.sin(t * 1.7 + a.seed) * 0.04]] }; }
    const big = a.kind === "bigmummy", q = a.walk * 1.1, list = [];
    if (big) list.push([S.mummy.cape, -4, 0, rock(q, 0.05)]);
    list.push([S.mummy.body, 0, 0, 0], [S.mummy.arms, 0, -110, Math.sin(t * 2 + a.seed) * 0.06 - w * 0.5 + s * 0.45]);
    if (big) list.push([S.mummy.bow, 4, -122, 0]);
    list.push([S.mummy.head, 3, -128, Math.sin(q + 0.8) * 0.12 + s * 0.12]);
    if (big) list.push([S.mummy.hat, 3, -128, Math.sin(q + 0.8) * 0.12 + s * 0.12]);
    return { rot: rock(q, 0.085) - w * 0.12 + s * 0.16, hop: Math.abs(Math.sin(q)) * 5, list, k: big ? 1.1 : 0.98 };
  }
  function drawEnemy(c, a, f) {
    if (a.dead >= 0) return;
    const p = project(a.x, a.z, a.y, f), P = piecesOf(a, f.t), born = outBack(a.age / 0.35);
    // the wire that pushes it in from the wings
    c.strokeStyle = "rgba(12,6,10,.55)"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(p.x, p.y + 1); c.lineTo(view.w + 20, p.y + 5); c.stroke(); c.strokeStyle = "rgba(255,226,170,.14)"; c.lineWidth = 1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(view.w + 20, p.y + 4); c.stroke();
    if (!a.drop) base(c, p, a.K.wide * 0.34);
    c.save(); c.translate(p.x + (a.hurt > 0 ? Math.sin(f.t * 60) * 4 * a.hurt : 0), p.y - P.hop);
    // struck, it spins like a card on its wire
    const turn = a.hurt > 0 ? Math.cos(a.hurt * PI * 2) : 1;
    c.scale(p.k * WIZ.fig * a.face * (Math.abs(turn) < 0.12 ? 0.12 : turn) * (P.k || 1), p.k * WIZ.fig * born * (P.k || 1)); c.rotate(P.rot + (a.drop === "hop" ? 0.2 : 0));
    puppet(c, P.list, { lit: a.lit, hot: a.hurt > 0.72, flip: a.face < 0, calm: a.calm });
    c.restore();
  }
  function base(c, p, w) { c.globalAlpha = 0.55; c.drawImage(dark, p.x - w * 1.7, p.y - w * 0.34, w * 3.4, w * 0.8); c.globalAlpha = 1; c.fillStyle = "#5c3a22"; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.roundRect(p.x - w, p.y - 4, w * 2, 8, 3); c.fill(); c.stroke(); c.fillStyle = "rgba(255,230,180,.25)"; c.fillRect(p.x - w + 3, p.y - 3, w * 2 - 6, 2); }
  function drawWizard(c, w, f) {
    const p = project(w.x, w.z, 0, f), S = sprites.wiz, t = f.t, st = Math.abs(w.vx) > 8, q = w.walk * 0.9, s = p.k * WIZ.scale;
    c.strokeStyle = "rgba(12,6,10,.5)"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(p.x, p.y + 1); c.lineTo(-20, p.y + 5); c.stroke();
    base(c, p, 28);
    const tx = Math.abs(w.turn) < 0.14 ? 0.14 * (Math.sign(w.turn) || 1) : w.turn, fall = smooth(w.fall);
    c.save(); c.translate(p.x, p.y - (st ? Math.abs(Math.sin(q)) * 7 : 0) - Math.abs(Math.sin(t * 7)) * 18 * w.joy); c.scale(s * tx, s);
    c.rotate((st ? Math.sin(q) * 0.085 : Math.sin(t * 1.7) * 0.016) - w.hurt * 0.2 - w.cast * 0.06 - fall * 1.5);
    const aim = -0.74 + w.cast * 0.55 + Math.sin(t * 1.9) * 0.02 - w.joy * 0.5, sx = 20 + w.cast * 12, sy = -56, list = [[S.cape, 0, 0, st ? Math.sin(q + 1) * 0.07 : Math.sin(t * 1.4) * 0.03]];
    const arm = (x, y, d) => { const hx = sx + Math.cos(aim) * d, hy = sy + Math.sin(aim) * d; return [S.sleeve, x, y, Math.atan2(hy - y, hx - x), clamp(Math.hypot(hx - x, hy - y) / 46, 0.6, 1.5)]; };
    list.push([S.body, 0, 0, 0], [S.head, 3, -98, Math.sin(t * 1.7 + 1) * 0.03 + w.cast * 0.08 - w.hurt * 0.15], arm(12, -86, 44), [S.staff, sx, sy, aim], arm(-14, -84, -24 + Math.sin(t * 15) * 5 * Math.max(w.cast, w.gather)));
    if (w.block > 0) list.push([S.shield, 42, -58, -0.1]);
    if (w.slash < 0.28) list.push([S.sword, 26, -70, lerp(-1.9, 0.9, smooth(w.slash / 0.28))]);
    puppet(c, list, { hot: w.hurt > 0.75, flip: w.turn < 0 });
    c.restore();
    const sp = f.stage.staff(), o = project(sp.x, sp.z, sp.h, f);
    if (w.fall < 0.5) { c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, 0.4 + w.cast * 0.5 + w.lights * 0.08); const r = 38 + w.cast * 34 + w.lights * 7; c.drawImage(warm, o.x - r, o.y - r, r * 2, r * 2); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; }
    for (let i = 0; i < w.lights; i++) { const a = t * 2.6 + (i / Math.max(1, w.lights)) * TAU; lantern(c, o.x + Math.cos(a) * (24 + w.lights), o.y + Math.sin(a) * (17 + w.lights), t + i); }
  }
  // a gathered note: a little paper lantern
  function lantern(c, x, y, t) {
    c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.75; c.drawImage(warm, x - 22, y - 22, 44, 44); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    c.fillStyle = EDGE; c.beginPath(); c.ellipse(x, y, 10, 11.4, 0, 0, TAU); c.fill(); c.fillStyle = "#f08a2c"; c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.ellipse(x, y, 7.6, 9, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = "#ffe08a"; c.beginPath(); c.ellipse(x, y + 1, 3.6, 5.4, 0, 0, TAU); c.fill();
  }

  function draw(c, f) {
    view = f.view; place = f.place === "alley" ? "street" : f.place;
    bake();
    stepBits(f);
    const t = f.t, hz = view.horizon;
    c.drawImage(baked.sky.c, 0, 0, view.w, hz + 12);
    // the moon and the clouds hang on strings
    const mx = view.w * (place === "vineyard" ? 0.64 : 0.57) - f.cam * 0.012, my = (place === "vineyard" ? 190 : 176) + Math.sin(t * 0.7) * 5, sw = Math.sin(t * 0.6) * 0.05;
    c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.4; c.drawImage(warm, mx - 190, my - 190, 380, 380); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    c.strokeStyle = "rgba(243,230,200,.4)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(mx + 6, -10); c.lineTo(mx, my - 60); c.stroke();
    c.save(); c.translate(mx, my); c.rotate(sw); spr(c, sprites.moon, { drop: [7, 9] }); c.restore();
    for (let i = 0; i < 5; i++) { const u = (((hash(i + 2) * 1800 + t * (5 + i * 1.6) - f.cam * 0.05) % (view.w + 420)) + view.w + 420) % (view.w + 420) - 210, y = 112 + hash(i * 7) * 170 + Math.sin(t * 0.8 + i) * 4; c.strokeStyle = "rgba(243,230,200,.25)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(u - 40, -10); c.lineTo(u - 40, y - 10); c.moveTo(u + 40, -10); c.lineTo(u + 40, y - 10); c.stroke(); c.save(); c.translate(u, y); c.rotate(Math.sin(t * 0.9 + i) * 0.03); c.scale(0.75 + hash(i) * 0.5, 0.75 + hash(i) * 0.5); spr(c, sprites.cloud[i % 3], { drop: [6, 8] }); c.restore(); }
    tile(c, baked.far, f.cam * 0.08, hz - baked.far.h + (place === "vineyard" ? -70 : 4) + f.sy * 0.2);
    tile(c, baked.mid, f.cam * (place === "vineyard" ? 0.22 : 0.34), hz - baked.mid.h + 8 + f.sy * 0.4);
    const pk = depth(zOf(hz + 6)), roff = f.cam * pk;
    tile(c, baked.row, roff, hz - baked.row.h + 5 + f.sy * 0.7);
    // boards
    c.fillStyle = "#1b1420"; c.fillRect(0, hz, view.w, view.h - hz);
    for (const r of baked.rows) { const y = hz + r.y, k = depth(zOf(y + r.h / 2)); let x = -(((((f.cam + view.x0) + 720) * k - 720 - view.x0 - f.sx) % r.w + r.w) % r.w); for (; x < view.w; x += r.w) c.drawImage(r.c, x, y + f.sy, r.w + 0.5, r.h + 0.8); }
    // the slot the flats stand in
    c.fillStyle = "#0c0710"; c.fillRect(0, hz + 2 + f.sy, view.w, 5); c.fillStyle = "rgba(255,226,170,.2)"; c.fillRect(0, hz + 7.4 + f.sy, view.w, 1.4);
    lamps(c, f);
    { const S = baked.ledges, y = view.lane(LZ) - LH + 6 + f.sy; let x = -(((((f.cam + view.x0) + 720) * LK - 720 - view.x0 - f.sx) % S.w + S.w) % S.w); for (; x < view.w; x += S.w) c.drawImage(S.c, x, y, S.w + 0.4, S.h); }
    ledgeLife(c, f);
    const g = c.createLinearGradient(0, hz, 0, view.base); g.addColorStop(0, "rgba(8,4,20,.35)"); g.addColorStop(0.5, "rgba(8,4,20,.05)"); g.addColorStop(0.82, "rgba(255,170,80,.05)"); g.addColorStop(1, "rgba(255,170,80,.2)"); c.fillStyle = g; c.fillRect(0, hz, view.w, view.base - hz);
    rangeMark(c, f);
    const list = [...f.stage.actors.values()].filter((a) => a.x > f.cam - 220 && a.x < f.cam + view.w + 280); list.push(f.stage.wiz);
    list.sort((a, b) => a.z - b.z || a.x - b.x);
    for (const a of list) if (a === f.stage.wiz) drawWizard(c, a, f); else drawEnemy(c, a, f);
    drawHalves(c, f); bolts(c, f); drawPows(c, f); drawScraps(c, f);
    front(c, f);
    if (f.stage.hurtFlash > 0) { const r = c.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.35, view.w / 2, view.h / 2, view.w * 0.62); r.addColorStop(0, "rgba(190,30,30,0)"); r.addColorStop(1, `rgba(190,30,30,${0.42 * f.stage.hurtFlash})`); c.fillStyle = r; c.fillRect(0, 0, view.w, view.h); }
  }
  function lamps(c, f) {
    for (const { x: lx, i } of lampsBetween(place, f.cam - 300, f.cam + view.w + 300)) {
      const p = project(lx, -0.36, 0, f), v = 0.9 + flick(f.t, i) * 0.1, H = place === "vineyard" ? 104 : 178;
      if (p.x < -160 || p.x > view.w + 160) continue;
      c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.3 * v; c.drawImage(warm, p.x - 180, p.y - 26, 360, 120); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      c.lineJoin = "round"; c.lineWidth = 12; c.strokeStyle = EDGE; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, p.y - H + 18); c.stroke(); c.lineWidth = 6; c.strokeStyle = "#2a2436"; c.stroke();
      const L = new Path2D(); L.moveTo(p.x - 15, p.y - H - 8); L.lineTo(p.x + 15, p.y - H - 8); L.lineTo(p.x + 11, p.y - H + 24); L.lineTo(p.x - 11, p.y - H + 24); L.closePath();
      const T = new Path2D(); T.moveTo(p.x - 19, p.y - H - 8); T.lineTo(p.x, p.y - H - 26); T.lineTo(p.x + 19, p.y - H - 8); T.closePath();
      for (const s of [L, T]) { c.strokeStyle = EDGE; c.lineWidth = 8; c.stroke(s); } c.fillStyle = "#ffd98a"; c.fill(L); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(L); c.fillStyle = "#2a2436"; c.fill(T); c.stroke(T); c.beginPath(); c.moveTo(p.x, p.y - H - 8); c.lineTo(p.x, p.y - H + 24); c.stroke();
      c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.6 * v; c.drawImage(warm, p.x - 90, p.y - H - 82, 180, 180); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    }
  }
  function rangeMark(c, f) {
    if (f.title) return;
    const p = project(f.wiz.x, 0.5, 0, f), R = f.range, ry = cfg.look.laneDepth * 0.86;
    c.save(); c.beginPath(); c.rect(0, view.horizon + 10, view.w, view.base - view.horizon); c.clip();
    c.save(); c.translate(p.x, p.y); c.scale(1, ry / R); c.globalCompositeOperation = "lighter"; const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R); g.addColorStop(0, "rgba(255,200,110,.07)"); g.addColorStop(0.9, "rgba(255,200,110,.07)"); g.addColorStop(1, "rgba(255,200,110,0)"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill(); c.restore();
    // a chalk line, with little chalk stars
    c.strokeStyle = "rgba(251,241,217,.5)"; c.lineWidth = 3; c.lineCap = "round"; c.setLineDash([16, 9, 3, 9]); c.beginPath(); c.ellipse(p.x, p.y, R, ry, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    c.restore();
  }
  /* ------------------------------------------------------- tissue and confetti -- */
  const CONF = ["#f3e6c8", "#e8b84a", "#c5382a", "#3f7f86", "#cf6f86", "#f08a2c"];
  function stepBits(f) {
    scraps.step(f.dt, (o, dt) => { o.vy += (o.g ?? 520) * dt; o.vx *= 1 - dt * 1.6; o.vy *= 1 - dt * 1.2; o.x += (o.vx + Math.sin(o.t * 7 + o.s) * 40) * dt; o.y += o.vy * dt; o.r += o.vr * dt; });
    pows.step(f.dt, () => {}); curls.step(f.dt, (o, dt) => { o.x += o.vx * dt; o.y += o.vy * dt; o.r += dt * 6; });
    halves.step(f.dt, (o, dt) => { o.x += o.vx * dt; o.h += o.vh * dt; o.vh -= 760 * dt; o.r += o.vr * dt; if (o.h < 0) { o.h = 0; o.vh = 0; o.vx *= 1 - dt * 6; o.vr *= 1 - dt * 8; } });
  }
  function confetti(x, y, n, sp, cols = CONF) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random() * 0.8); scraps.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.5, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, s: Math.random() * 9, life: 0.9 + Math.random() * 0.8, w: 5 + Math.random() * 8, h: 4 + Math.random() * 6, col: cols[i % cols.length] }); } }
  function drawScraps(c) {
    for (const o of scraps.a) { c.save(); c.globalAlpha = clamp((o.life - o.t) / 0.35); c.translate(o.x, o.y); c.rotate(o.r); c.scale(1, Math.cos(o.t * 9 + o.s)); c.fillStyle = o.col; c.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); c.restore(); }
    for (const o of curls.a) { const k = 1 - o.t / o.life; c.save(); c.globalAlpha = k; c.translate(o.x, o.y); c.rotate(o.r); c.strokeStyle = o.col; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 5 + 5 * (1 - k), 0, 4); c.stroke(); c.restore(); }
    c.globalAlpha = 1;
  }
  function bolts(c, f) {
    for (const B of f.stage.bolts.values()) {
      const p = project(B.at.x, B.at.z, B.at.h, f), dx = p.x - (B.px ?? p.x - 10), dy = p.y - (B.py ?? p.y);
      if (f.dt > 0) { if (Math.random() < 0.7) curls.add({ x: p.x - dx, y: p.y - dy, vx: -30, vy: (Math.random() - 0.5) * 50, r: Math.random() * 6, life: 0.4, col: Math.random() < 0.5 ? "#f08a2c" : "#ffe08a" }); if (Math.random() < 0.3) scraps.add({ x: p.x, y: p.y, vx: -60, vy: -40, g: 260, r: 0, vr: 9, s: 1, life: 0.6, w: 6, h: 5, col: "#f8c74a" }); B.px = p.x; B.py = p.y; B.ang = Math.atan2(dy, dx || 1); }
      c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.6; c.drawImage(warm, p.x - 70, p.y - 70, 140, 140); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
      c.save(); c.translate(p.x, p.y); c.rotate(B.ang || 0); const fl = Math.floor(f.t * 16 + B.id) % 2 ? 1 : -1;
      c.scale(0.85, 0.85 * fl); sprites.flame.forEach((s, i) => { c.save(); c.rotate(Math.sin(f.t * 22 + i * 2 + B.id) * 0.1); spr(c, s, { drop: [2, 3] }); c.restore(); });
      c.restore();
    }
  }
  function drawPows(c, f) {
    for (const o of pows.a) { const k = o.t / o.life, s = outBack(Math.min(1, k * 3)) * (1 - inC(k)) * o.s; c.save(); c.translate(o.x, o.y); sprites.pow.forEach((p, i) => { c.save(); c.rotate(o.r + i * 0.4 + k * (i - 1)); c.scale(s, s); spr(c, p, { drop: [3, 4] }); c.restore(); }); c.restore(); }
  }
  const inC = (k) => Math.max(0, (k - 0.5) * 2) ** 2;
  // torn in two: the same picture twice, each with its side of the tear
  function drawHalves(c, f) {
    for (const o of halves.a) {
      const p = project(o.x, o.z, o.h, f); c.save(); c.globalAlpha = clamp((o.life - o.t) / 0.4); c.translate(p.x, p.y); c.rotate(o.r); c.scale(p.k * WIZ.fig * o.face * (o.k || 1), p.k * WIZ.fig * (o.k || 1));
      const cut = (o.tall / WIZ.fig) * 0.5; c.translate(0, o.top ? cut : cut * 0.3);
      c.beginPath(); const W = 170; c.moveTo(-W, o.top ? -600 : 60); c.lineTo(W, o.top ? -600 : 60); for (let i = 14; i >= 0; i--) c.lineTo(-W + (i / 14) * 2 * W, -cut + (i % 2 ? 12 : -10) + (hash(i + o.seed) - 0.5) * 12); c.closePath(); c.clip();
      puppet(c, o.pieces, { a: clamp((o.life - o.t) / 0.4), flip: o.face < 0, hot: o.t < 0.08 }); c.restore();
    }
    c.globalAlpha = 1;
  }
  function nearPieces() {
    const D = (fn) => cut(fn, { s: spriteKey, border: 4 });
    sprites.near = place === "vineyard" ? [0, 1].map((n) => D((P) => { for (let i = 0; i < 7; i++) P.fill(["#1d2c22", "#22362a"][(i + n) % 2], (p) => { const x = -54 + i * 18, b = (i - 3) * 7; p.moveTo(x - 10, 8); p.quadraticCurveTo(x + b * 0.4 - 6, -22, x + b, -40 - ((i * 7 + n * 5) % 4) * 6); p.quadraticCurveTo(x + b * 0.5 + 8, -18, x + 11, 8); p.closePath(); }); }))
      : [0, 1].map((n) => D((P) => { P.line("#1f1a2c", 8, (p) => { p.moveTo(-70, 10); p.lineTo(-70, -30); p.moveTo(70, 10); p.lineTo(70, -30); }); P.dot("#2a2440", -70, -36, 9); P.dot("#2a2440", 70, -36, 9); P.line("#1f1a2c", 5, (p) => { p.moveTo(-70, -24); p.quadraticCurveTo(0, 6 + n * 4, 70, -24); }); if (n) P.fill("#241f34", (p) => { p.moveTo(96, 10); p.lineTo(92, -22); p.quadraticCurveTo(110, -30, 128, -22); p.lineTo(124, 10); p.closePath(); }); }));
    sprites.nearOf = place;
  }
  function front(c, f) {
    const t = f.t;
    if (sprites.nearOf !== place) nearPieces();
    for (let i = Math.floor((f.cam * 1.24) / 560) - 1; i * 560 - f.cam * 1.24 < view.w + 260; i++) { c.save(); c.translate(i * 560 - f.cam * 1.24 + hash(i * 5 + 2) * 240, view.base + 2); const n = sprites.near[((i % 2) + 2) % 2]; spr(c, n, { drop: [5, 4] }); c.globalAlpha = 0.72; c.drawImage(n.sh, n.x, n.y, n.w, n.h); c.globalAlpha = 1; c.restore(); }
    // the footlights
    for (let i = 0, n = Math.round(view.w / 150); i < n; i++) { const x = (i + 0.5) * (view.w / n), y = view.base + 3, v = 0.85 + flick(t, i * 3) * 0.15; c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.5 * v; c.drawImage(warm, x - 100, y - 86, 200, 130); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.fillStyle = "#b98a34"; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 22, y); for (let k = 0; k <= 6; k++) { const a = PI + (k / 6) * PI; c.lineTo(x + Math.cos(a) * 22, y + Math.sin(a) * 21 - (k % 2) * 2); } c.closePath(); c.fill(); c.stroke(); c.beginPath(); for (let k = 1; k < 6; k++) { const a = PI + (k / 6) * PI; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 21, y + Math.sin(a) * 20); } c.lineWidth = 1.2; c.stroke(); }
    const D = baked.drape; c.drawImage(D.c, 0, 0, D.w, D.h); c.save(); c.translate(view.w, 0); c.scale(-1, 1); c.drawImage(D.c, 0, 0, D.w, D.h); c.restore();
    c.drawImage(baked.valance.c, 0, 0, baked.valance.w, baked.valance.h);
  }
  function event(ev, f, a) {
    if (!f || !sprites) return;
    if (ev.type === "hit" && a) { const p = project(a.x, a.z, a.y + a.tall * 0.55, f); pows.add({ x: p.x + (Math.random() - 0.5) * 20, y: p.y + (Math.random() - 0.5) * 20, r: Math.random() * 6, s: 0.7, life: 0.36 }); confetti(p.x, p.y, 9, 300, ["#f08a2c", "#ffe08a", "#c5382a"]); }
    if (ev.type === "kill" && a) {
      const p = project(a.x, a.z, a.y + a.tall * 0.5, f), P = piecesOf(a, f.t), k = { mouse: ["#ee8fa6", "#c9637f", CREAM], hedgehog: ["#e08a3c", "#b8622a", CREAM], scarecrow: ["#8fbf4c", "#e3b84e", CREAM], mummy: ["#eaf4e6", "#8fd0c6", "#2f7d7a"], bigmummy: ["#eaf4e6", "#8fd0c6", "#7a2436"] }[a.kind] || ["#c69bff", "#5b2f9a", CREAM];
      for (const top of [true, false]) halves.add({ x: a.x, z: a.z, h: a.y + (top ? a.tall * 0.5 : a.tall * 0.16), vx: a.deadDir * (top ? 150 : 40) + (top ? 0 : -30), vh: top ? 330 : 110, r: 0, vr: a.deadDir * (top ? 4.4 : -1.4), life: top ? 1.25 : 1.0, top, pieces: P.list, face: a.face, k: P.k, tall: a.tall, seed: a.seed });
      pows.add({ x: p.x, y: p.y, r: Math.random() * 6, s: a.tall > 100 ? 1.7 : 1.3, life: 0.5 }); confetti(p.x, p.y, a.tall > 100 ? 54 : 38, a.tall > 100 ? 580 : 480, [...k, ...k, ...CONF]);
    }
    if (ev.type === "lost-attack" && ev.at > 0) { const s = f.stage.staff(), p = project(s.x, s.z, s.h, f); confetti(p.x, p.y, 5 + ev.at * 2, 180, ["#5a4a44", "#8a7a6a", "#3a2a26"]); }
    if (ev.type === "slash" && a) { const p = project(a.x, a.z, a.y + a.tall * 0.5, f); confetti(p.x, p.y, 5, 220, [CREAM, "#cfc7b4"]); }
    if (ev.type === "hurt") { const p = project(f.wiz.x + f.wiz.face * 30, 0.5, 56, f); confetti(p.x, p.y, 8, 260, ["#3f7f86", "#e8b84a"]); }
    if (ev.type === "complete" && ev.clean && ev.n > 2) { const p = project(f.wiz.x, 0.5, 150, f); confetti(p.x, p.y, 7, 170, ["#e8b84a", CREAM]); }
    if (ev.type === "cleared") { for (let i = 0; i < 70; i++) scraps.add({ x: Math.random() * view.w, y: 60 + Math.random() * 30, vx: 0, vy: 20, g: 130, r: Math.random() * 6, vr: (Math.random() - 0.5) * 9, s: Math.random() * 9, life: 2.4 + Math.random(), w: 7 + Math.random() * 7, h: 5 + Math.random() * 5, col: CONF[i % CONF.length] }); }
  }

  /* ------------------------------------------------------------------- cards -- */
  const ink = { note: "#1c120e", line: "#6f5d4a", letter: "#7a2a20", done: "#c5271a", doneGlow: "rgba(248,178,60,.6)", next: "#17506b", nextGlow: "rgba(232,184,74,.5)", flash: "#c5271a" };
  function thread(c, k) {
    if (k.gone || k.done > 0.8) return;
    const ax = k.x + clamp(k.hx - k.x, -k.w / 2 + 18, k.w / 2 - 18);
    c.strokeStyle = "rgba(10,5,8,.5)"; c.lineWidth = 4; c.beginPath(); c.moveTo(ax + 2, k.y); c.lineTo(k.hx + 2, k.hy + 2); c.stroke(); c.strokeStyle = EDGE; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, k.y - 2); c.lineTo(k.hx, k.hy); c.stroke();
  }
  function ticket(p, x, y, w, h, r) { p.moveTo(x + r, y); p.lineTo(x + w - r, y); p.arc(x + w, y, r, PI, PI / 2, true); p.lineTo(x + w, y + h - r); p.arc(x + w, y + h, r, -PI / 2, PI, true); p.lineTo(x + r, y + h); p.arc(x, y + h, r, 0, -PI / 2, true); p.lineTo(x, y + r); p.arc(x, y, r, PI / 2, 0, true); p.closePath(); return p; }
  function plate(c, k) {
    const x = -k.w / 2, y = -k.h, col = K_STRIP[k.kind];
    if (k.lit > 0.02) { c.globalCompositeOperation = "lighter"; const a = c.globalAlpha; c.globalAlpha = 0.7 * k.lit * a; c.drawImage(warm, x - 70, y - 60, k.w + 140, k.h + 120); c.globalAlpha = a; c.globalCompositeOperation = "source-over"; }
    c.save(); c.shadowColor = "rgba(2,0,6,.75)"; c.shadowBlur = 16; c.shadowOffsetX = 5; c.shadowOffsetY = 8;
    c.fillStyle = k.wrong > 0.05 ? mix("#fbf1d9", "#f08a78", clamp(k.wrong)) : k.active ? "#fffaea" : k.far ? "#e9dcbd" : "#fbf1d9"; c.fill(ticket(new Path2D(), x, y, k.w, k.h, 9)); c.restore();
    const b = c.globalAlpha; c.globalAlpha = b * 0.28; c.fillStyle = c.createPattern(grain, "repeat"); c.fill(ticket(new Path2D(), x, y, k.w, k.h, 9)); c.globalAlpha = b;
    c.strokeStyle = k.wrong > 0 ? "#c5271a" : k.active ? "#d88a1c" : col; c.lineWidth = k.target ? 5 : k.active ? 4 : 2.6; c.stroke(ticket(new Path2D(), x + 3.5, y + 3.5, k.w - 7, k.h - 7, 9)); c.lineWidth = 1; c.stroke(ticket(new Path2D(), x + 8, y + 8, k.w - 16, k.h - 16, 8));
  }
  function chip(c, k, f) { c.font = `italic 700 19px "EB Garamond", serif`; c.textAlign = "center"; c.textBaseline = "middle"; const y = k.hy - 24 + Math.sin(f.t * 6) * 2; c.fillStyle = CREAM; c.strokeStyle = "#d88a1c"; c.lineWidth = 3; c.beginPath(); c.roundRect(k.hx - 52, y - 15, 104, 30, 4); c.fill(); c.stroke(); c.fillStyle = "#7a2a20"; c.fillText("on its way", k.hx, y); }
  function strip(c, k) {
    const col = K_STRIP[k.kind], n = Math.ceil(k.maxHp / 5), y = -k.strip / 2 - 3, x0 = -k.w / 2 + 14;
    c.fillStyle = col; c.beginPath(); c.roundRect(-k.w / 2 + 9, y - 10, k.w - 18, 20, 3); c.fill();
    c.font = `700 18px Alegreya, serif`; c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = CREAM; c.fillText(Math.ceil(k.hpTo), x0, y + 1.5);
    const tw = k.maxHp > 9 ? 25 : 16, room = k.w - 30 - tw, step = Math.min(19, room / n);
    for (let i = 0; i < n; i++) { const px = x0 + tw + step * (i + 0.5), fill = clamp(k.hp / 5 - i), s = Math.min(7, step * 0.42); const heart = new Path2D(); heart.moveTo(px, y + s); heart.bezierCurveTo(px - s * 1.5, y, px - s, y - s * 1.2, px, y - s * 0.4); heart.bezierCurveTo(px + s, y - s * 1.2, px + s * 1.5, y, px, y + s); c.fillStyle = "rgba(20,10,14,.5)"; c.fill(heart); if (fill > 0.03) { c.save(); c.beginPath(); c.rect(px - s * 1.3, y - s * 1.3, s * 2.6 * fill, s * 2.6); c.clip(); c.fillStyle = CREAM; c.fill(heart); c.restore(); } }
    if (k.queued) { c.fillStyle = "#ffe08a"; c.textAlign = "right"; c.font = `italic 700 16px "EB Garamond", serif`; c.fillText("on its way", k.w / 2 - 14, y + 1); }
  }
  function floatText(c, o, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(((o.x * 7) % 5 - 2.5) * 0.04); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; const big = o.kind === "hit" ? 42 : o.kind === "ko" ? 40 : o.kind === "hurt" ? 34 : 22; c.font = `700 ${big}px Alegreya, serif`; c.lineWidth = 8; c.strokeStyle = EDGE; c.fillStyle = o.kind === "ko" ? K_STRIP[Object.keys(KIND).find((k) => KIND[k].col === o.col)] || INK : { hit: "#b8301f", hurt: "#b8301f", sword: "#3a3040", clean: "#1f5f66" }[o.kind] || INK; const tx = o.kind === "clean" ? "+ mana" : o.text; c.strokeText(tx, 0, 0); c.fillText(tx, 0, 0); c.restore();
  }
  function mote(c, x, y, k, f) { lantern(c, x, y, f.t); }

  return { n: 2, name: "Paper Theatre", usesGL: false, ink, letterFont: '700 SIZEpx Alegreya, serif', project, draw, event, thread, plate, strip, chip, floatText, mote, resize(v) { view = v; }, enter(p) { place = /^(vineyard|gate|street)$/.test(p) ? p : "street"; scraps.clear(); pows.clear(); halves.clear(); curls.clear(); }, leave() {} };
}
