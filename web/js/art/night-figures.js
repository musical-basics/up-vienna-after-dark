// VIENNA BY NIGHT: everybody in the street, in the flat lamplit shapes of the
// menu, with the big heads and outlines a fight needs. Each is told standing on
// (0,0), looking to the right.
import { PI, TAU, clamp, lerp, smooth, outBack } from "./kit.js";

const SKIN = "#f0cfae", NAVY = "#0a0d20";

// keytar: a slab of keys on a long neck, a lantern star at its end. Told along +x.
function keytar(P, t, lights, cast, gather, dryness) {
  P.line("#6b3b1f", 7, (p) => { p.moveTo(24, 0); p.lineTo(66, 0); });
  P.fill("#c9a64a", (p) => p.roundRect(58, -5.5, 9, 11, 3));
  P.fill("#2a1a4f", (p) => { p.moveTo(-30, -13); p.lineTo(30, -11); p.quadraticCurveTo(36, 0, 30, 11); p.lineTo(-30, 14); p.quadraticCurveTo(-38, 0, -30, -13); });
  P.mark("#ffd75e", (p) => p.rect(-29, -12.6, 58, 2.2));
  P.mark("#f7f2e2", (p) => p.rect(-27, -8.6, 53, 17.2));
  for (let i = 1; i < 8; i++) P.mark("#3a3550", (p) => p.rect(-27 + i * 6.62, -8.6, 0.9, 17.2));
  for (const i of [1, 2, 4, 5, 6]) P.mark("#17122e", (p) => p.rect(-27 + i * 6.62 - 1.9, -8.6, 3.8, 10));
  if (gather > 0) P.mark("#ffcf5e", (p) => p.rect(-27 + ((lights * 2) % 8) * 6.62, -8.6, 6.4, 17.2), { a: gather });
  // the star
  const k = 1 + cast * 0.35 + Math.min(lights, 7) * 0.05;
  P.save().tr(74, 0).rot(t * 0.9).sc(k);
  P.fill(cast > 0.1 || lights ? "#fff3b0" : "#ffd75e", (p) => { for (let i = 0; i < 10; i++) { const r = i % 2 ? 4.6 : 11, a = (i / 10) * TAU; p[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); });
  P.restore();
}

export function wizard(P, w, t) {
  const st = Math.abs(w.vx) > 8, ph = w.walk, bob = st ? -Math.abs(Math.sin(ph)) * 5 : Math.sin(t * 2.1) * 1.5;
  const cast = w.cast, hurt = w.hurt, fall = smooth(w.fall), joy = w.joy;
  P.save();
  if (fall > 0) { P.tr(-18 * fall, -8 * fall).rot(-1.45 * fall); }
  P.tr(0, bob - Math.abs(Math.sin(t * 7)) * 16 * joy);
  P.rot(w.lean * w.turn * 0.07 * Math.sign(w.turn || 1) - cast * 0.06 - hurt * 0.16);
  // legs
  for (let k = 0; k < 2; k++) {
    const a = st ? Math.sin(ph + k * PI) * 15 : k ? 8 : -8, up = st ? Math.max(0, Math.cos(ph + k * PI)) * 9 : 0;
    P.line("#23294c", 12, (p) => { p.moveTo(k ? 5 : -5, -34); p.lineTo(a * 0.7, -14 - up); });
    P.fill("#4a2c18", (p) => { p.moveTo(a * 0.75 - 8, -14 - up); p.quadraticCurveTo(a - 9, 0 - up - bob, a - 4, -bob * 0.2 - up); p.lineTo(a + 14, -bob * 0.2 - up); p.quadraticCurveTo(a + 15, -8 - up, a + 5, -10 - up); p.lineTo(a * 0.75 + 7, -15 - up); p.closePath(); });
  }
  // the scarf of piano keys, blowing behind
  const sw = Math.sin(t * 3.2) * 5 + w.vx * 0.02, sx = -20;
  const ribbon = (u) => [sx - u * 52, -84 + u * 14 + Math.sin(t * 4.2 - u * 4) * 5 * u - Math.abs(w.vx) * 0.04 * u + sw * u * 0.4];
  P.fill("#f7f2e2", (p) => {
    for (let i = 0; i <= 8; i++) { const [x, y] = ribbon(i / 8); p[i ? "lineTo" : "moveTo"](x, y - 8); }
    for (let i = 8; i >= 0; i--) { const [x, y] = ribbon(i / 8); p.lineTo(x, y + 8); }
    p.closePath();
  });
  for (let i = 1; i < 8; i++) { const [x, y] = ribbon(i / 8); P.mark("#1b1638", (p) => p.rect(x - 0.6, y - 8, 1.2, 16)); if (i % 7 !== 3 && i % 7 !== 0) P.mark("#1b1638", (p) => p.rect(x - 1.8, y - 8, 3.8, 9)); }
  // shield arm (behind), and the shield when a blow comes
  // coat: tails and body
  const sway = st ? Math.sin(ph) * 5 : Math.sin(t * 1.8) * 2;
  P.fill("#2c2370", (p) => { p.moveTo(-18, -60); p.quadraticCurveTo(-34, -40, -40 - sway - Math.abs(w.vx) * 0.03, -12); p.lineTo(-26 - sway * 0.6, -15); p.lineTo(-21 - sway, -6); p.lineTo(-6, -30); p.closePath(); });
  P.fill("#4a3cb0", (p) => { p.moveTo(-21, -92); p.quadraticCurveTo(0, -101, 21, -92); p.quadraticCurveTo(25, -62, 29, -30); p.quadraticCurveTo(4, -22, -25, -30); p.quadraticCurveTo(-25, -66, -21, -92); });
  P.mark("#6554d8", (p) => { p.moveTo(13, -93); p.quadraticCurveTo(22, -70, 27, -33); p.quadraticCurveTo(20, -30, 14, -30); p.quadraticCurveTo(14, -64, 5, -95); p.closePath(); });
  P.mark("#ffd75e", (p) => { p.moveTo(-25, -35); p.quadraticCurveTo(4, -27, 28.5, -35); p.lineTo(29, -30); p.quadraticCurveTo(4, -22, -25, -30); p.closePath(); });
  for (let i = 0; i < 3; i++) P.mdot("#ffd75e", 6, -80 + i * 15, 2.6);
  P.fill("#ff5f7d", (p) => { p.moveTo(-20, -93); p.quadraticCurveTo(0, -84, 22, -94); p.lineTo(20, -84); p.quadraticCurveTo(0, -75, -20, -84); p.closePath(); });
  // the head
  P.save().tr(5, -120).rot(hurt * -0.12 + cast * 0.05);
  P.fill("#3a2030", (p) => { p.arc(-8, 4, 30, 1.9, 5.3); p.bezierCurveTo(6, -26, 2, 0, -6, 14); p.bezierCurveTo(-10, 26, -22, 30, -31, 22); p.closePath(); });
  for (const [x, y, r] of [[-30, 14, 9], [-34, 0, 9], [-24, 24, 8], [-33, -13, 8]]) P.dot("#3a2030", x, y, r, { noInk: true });
  P.oval(SKIN, 2, 2, 29, 27.5);
  P.mark("rgba(255,150,120,.4)", (p) => p.ellipse(18, 12, 6, 4, 0, 0, TAU));
  P.mark("rgba(255,150,120,.4)", (p) => p.ellipse(-8, 13, 6, 4, 0, 0, TAU));
  P.oval(SKIN, 30, 5, 6, 5);
  const blink = (t % 3.7) < 0.12;
  if (hurt > 0.25 || fall > 0.4) {
    for (const x of [2, 20]) { P.pen("#1d1526", 3, (p) => { p.moveTo(x - 5, -8); p.lineTo(x + 3, -3); p.lineTo(x - 5, 3); }); }
    P.moval("#7a2f3c", 16, 17, 5, 6);
  } else {
    for (const x of [4, 21]) {
      if (blink) P.pen("#1d1526", 2.6, (p) => { p.moveTo(x - 5, -2); p.quadraticCurveTo(x, 1, x + 5, -2); });
      else { P.moval("#fff", x, -3, 7, 9.5); P.moval("#1d1526", x + 2, -2.5, 4, 6); P.mdot("#fff", x + 3.4, -5, 1.6); }
    }
    P.pen("#2a1620", 3.2, (p) => { p.moveTo(-4, -15 + cast * 4); p.quadraticCurveTo(4, -19, 10, -15 + cast * 3); });
    P.pen("#2a1620", 3.2, (p) => { p.moveTo(16, -15 + cast * 3); p.quadraticCurveTo(22, -19, 28, -14 + cast * 4); });
    if (cast > 0.3 || joy) P.moval("#7a2f3c", 15, 16, 7, 5 + cast * 2); else P.pen("#7a3b34", 2.6, (p) => { p.moveTo(7, 15); p.quadraticCurveTo(15, 21, 22, 14); });
  }
  P.fill("#3a2030", (p) => { p.moveTo(-20, -14); p.quadraticCurveTo(-4, -22, 12, -18); p.quadraticCurveTo(2, -10, -8, -9); p.quadraticCurveTo(-10, 0, -18, 6); p.closePath(); }, { noInk: true });
  // the hat
  const tip = Math.sin(t * 2.4) * 3 - w.vx * 0.035;
  P.save().tr(-2, -11).rot(-0.05);
  P.fill("#4a3cb0", (p) => { p.moveTo(-30, -17); p.quadraticCurveTo(-14, -52, -22 + tip * 0.6, -78); p.quadraticCurveTo(-26 + tip, -90, -42 + tip, -84); p.quadraticCurveTo(-22 + tip, -100, -6 + tip * 0.5, -84); p.quadraticCurveTo(14, -56, 30, -19); p.quadraticCurveTo(0, -8, -30, -17); });
  P.mark("#6554d8", (p) => { p.moveTo(-6 + tip * 0.5, -84); p.quadraticCurveTo(14, -56, 30, -19); p.quadraticCurveTo(22, -15.5, 14, -14); p.quadraticCurveTo(8, -54, -10 + tip * 0.5, -84); p.closePath(); });
  P.fill("#ffd75e", (p) => { p.moveTo(-27, -23); p.quadraticCurveTo(0, -13, 27.5, -25); p.lineTo(30, -17); p.quadraticCurveTo(0, -5, -30, -15); p.closePath(); });
  P.fill("#4a3cb0", (p) => { p.moveTo(-42, -9); p.quadraticCurveTo(-30, -22, -22, -15); p.quadraticCurveTo(2, -4, 25, -16); p.quadraticCurveTo(40, -23, 46, -11); p.quadraticCurveTo(26, 0, 0, 0); p.quadraticCurveTo(-28, 0, -42, -9); });
  for (const [x, y, r] of [[-2, -44, 4], [-13, -64, 2.6], [10, -33, 2.4]]) P.mark("#ffd75e", (p) => { for (let i = 0; i < 10; i++) { const q = i % 2 ? r * 0.45 : r, a = (i / 10) * TAU - 0.3; p[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q * 1.3); } p.closePath(); });
  P.dot("#ff9cc0", -42 + tip, -84, 5.5);
  P.restore();
  P.restore();
  // the keytar and the arms that hold it
  const aim = -0.74 + cast * 0.5 + (st ? Math.sin(ph * 2) * 0.03 : 0) - joy * 0.5, kx = 17 + cast * 11, ky = -62;
  P.save().tr(kx, ky).rot(aim).sc(1.22);
  keytar(P, t, w.lights, cast, w.gather);
  P.restore();
  const c = Math.cos(aim), s = Math.sin(aim), at = (d) => [kx + c * d, ky + s * d];
  const [h1x, h1y] = at(50), [h2x, h2y] = at(-14 + Math.sin(t * 14) * 4 * Math.max(cast, w.gather));
  P.line("#4a3cb0", 12, (p) => { p.moveTo(14, -86); p.quadraticCurveTo(34, -82, h1x - 4, h1y + 6); });
  P.dot(SKIN, h1x, h1y + 2, 6.5);
  P.line("#5a4bc8", 12, (p) => { p.moveTo(-14, -84); p.quadraticCurveTo(-22, -64, h2x - 4, h2y + 2); });
  P.dot(SKIN, h2x, h2y - 2, 7);
  // the shield takes its part
  if (w.block > 0) {
    const k = smooth(w.block * 1.6);
    P.save().tr(40, -62).sc(k).rot(-0.1);
    P.fill("#34d3ff", (p) => { p.moveTo(-18, -26); p.quadraticCurveTo(0, -32, 18, -26); p.quadraticCurveTo(22, 8, 0, 30); p.quadraticCurveTo(-22, 8, -18, -26); });
    P.mark("#0e3f66", (p) => { p.moveTo(-12, -20); p.quadraticCurveTo(0, -25, 12, -20); p.quadraticCurveTo(15, 6, 0, 22); p.quadraticCurveTo(-15, 6, -12, -20); });
    P.pen("#9beaff", 3, (p) => { p.moveTo(2, 14); p.bezierCurveTo(-12, 8, -8, -6, 3, -4); p.bezierCurveTo(10, -2, 6, 8, 0, 5); p.moveTo(2, 14); p.lineTo(-2, -16); p.quadraticCurveTo(6, -18, 3, -10); });
    P.restore();
  }
  if (w.slash < 0.3) {
    const k = w.slash / 0.3, a = lerp(-1.9, 0.9, smooth(k));
    P.save().tr(24, -74).rot(a);
    P.line("#c9a64a", 5, (p) => { p.moveTo(6, -8); p.lineTo(6, 8); });
    P.fill("#e9f2ff", (p) => { p.moveTo(6, -4); p.lineTo(58, -3); p.lineTo(66, 0); p.lineTo(58, 3); p.lineTo(6, 4); p.closePath(); });
    P.restore();
  }
  P.restore();
}

function eyesMad(P, xs, y, r, col, look, t, seed, hurt) {
  if (hurt > 0.3) { for (const x of xs) P.pen("#120a18", 3, (p) => { p.moveTo(x - r * 0.7, y - r * 0.6); p.lineTo(x + r * 0.7, y + r * 0.6); p.moveTo(x + r * 0.7, y - r * 0.6); p.lineTo(x - r * 0.7, y + r * 0.6); }); return; }
  for (const x of xs) { P.mdot("#fff", x, y, r); P.mdot(col, x + look, y + 0.5, r * 0.56); P.mdot("#fff", x + look + r * 0.2, y - r * 0.25, r * 0.2); }
}

export function mouse(P, a, t) {
  const run = a.walk * 1.2, hop = Math.abs(Math.sin(run)) * 7, w = a.wind, s = a.strike;
  P.save().tr(-w * 8 + s * 16, -hop * 0.9);
  P.rot(-w * 0.18 + s * 0.2);
  // tail
  P.pen; P.line("#ff8fb1", 4, (p) => { p.moveTo(-18, -16); p.bezierCurveTo(-46, -8, -42, -44 + Math.sin(t * 5 + a.seed) * 7, -58, -38 + Math.sin(t * 5 + a.seed) * 9); });
  for (let k = 0; k < 2; k++) { const q = Math.sin(run + k * PI) * 10; P.oval("#b4486f", q + (k ? 8 : -6), -3 + hop * 0.5 * (k ? 1 : 0.2), 9, 5); }
  P.oval("#c65a86", -2, -27, 25, 25);
  P.moval("#ffd0de", 7, -24, 14, 16);
  // ears behind, then the head
  const er = Math.sin(t * 6 + a.seed) * 0.06;
  P.save().tr(-9, -74).rot(-0.25 + er); P.oval("#c65a86", -4, -8, 17, 19); P.moval("#ff9cc0", -3, -7, 11, 13); P.restore();
  P.save().tr(22, -78).rot(0.25 - er); P.oval("#c65a86", 4, -8, 16, 18); P.moval("#ff9cc0", 4, -7, 10, 12); P.restore();
  P.fill("#ff8fb1", (p) => { p.moveTo(-20, -60); p.bezierCurveTo(-20, -86, 14, -90, 26, -74); p.bezierCurveTo(34, -64, 46, -60, 46, -53); p.bezierCurveTo(46, -44, 22, -36, 6, -37); p.bezierCurveTo(-10, -38, -20, -46, -20, -60); });
  P.dot("#5a1f3d", 45, -55, 5);
  eyesMad(P, [4, 23], -62, 8.4, "#3a0f26", 2, t, a.seed, a.hurt);
  P.pen("#5a1f3d", 3.6, (p) => { p.moveTo(-5, -74); p.lineTo(9, -68); p.moveTo(32, -73); p.lineTo(20, -68); });
  P.mark("#fff", (p) => { p.moveTo(30, -44); p.lineTo(35, -45); p.lineTo(33.5, -38); p.closePath(); });
  P.pen("#5a1f3d", 1.4, (p) => { p.moveTo(36, -51); p.lineTo(50, -47); p.moveTo(36, -49); p.lineTo(48, -41); });
  // an ear of wheat, carried like a lance
  P.save().tr(16, -26).rot(0.1 - w * 0.9 + s * 0.5);
  P.line("#d8b45a", 3.4, (p) => { p.moveTo(-18, 5); p.lineTo(40, -6); });
  for (let i = 0; i < 4; i++) { P.oval("#f0cf6e", 40 + i * 6, -8 - i * 1.4, 5, 2.8, -0.6, { noInk: true }); P.oval("#f0cf6e", 41 + i * 6, -3.5 - i * 1.4, 5, 2.8, 0.4, { noInk: true }); }
  P.restore();
  P.dot("#ffb3c9", 17, -27, 6);
  P.restore();
}

function spikes(P, n, r0, r1, col, rot = 0, from = 0, to = TAU, squash = 1) {
  P.fill(col, (p) => {
    for (let i = 0; i <= n * 2; i++) { const a = from + ((to - from) * i) / (n * 2) + rot, r = i % 2 ? r1 : r0; p[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r * squash); }
    p.closePath();
  });
}
export function hedgehog(P, a, t) {
  const R = a.roll, w = a.wind, s = a.strike;
  if (R > 0.45) {
    const hop = Math.abs(Math.sin(a.rollA * 0.8)) * 5;
    P.save().tr(0, -38 - hop).rot(-a.rollA * 0.9 * 1);
    spikes(P, 15, 37, 51, "#a8541a", 0);
    spikes(P, 15, 30, 42, "#e8843a", 0.2);
    P.mdot("#ffc98a", 0, 0, 20);
    P.pen("#a8541a", 4, (p) => { p.arc(0, 0, 12, 0.4, 5.1); });
    P.restore();
    for (let i = 0; i < 3; i++) P.pen("#ffc98a", 3, (p) => { const y = -18 - i * 22; p.moveTo(48 + i * 4, y); p.lineTo(64 + i * 10 + Math.sin(t * 30 + i) * 6, y); }, { a: 0.6, ghost: true });
    return;
  }
  const q = a.walk, bob = Math.abs(Math.sin(q)) * 3;
  P.save().tr(-w * 9 + s * 16, -bob).rot(w * -0.1 + s * 0.12);
  for (let k = 0; k < 2; k++) P.oval("#8a4a1c", Math.sin(q + k * PI) * 9 + (k ? 12 : -10), -3 + bob, 9, 5.4);
  P.save().tr(-5, -34);
  spikes(P, 11, 38, 54, "#a8541a", 0, PI * 0.78, PI * 2.02);
  spikes(P, 10, 32, 45, "#e8843a", 0.06, PI * 0.84, PI * 1.98);
  P.restore();
  P.fill("#ffc98a", (p) => { p.moveTo(-28, -18); p.bezierCurveTo(-24, -2, 14, 0, 24, -8); p.bezierCurveTo(34, -14, 52, -22, 55, -30); p.bezierCurveTo(56, -38, 44, -42, 36, -50); p.bezierCurveTo(26, -62, 6, -62, 0, -48); p.bezierCurveTo(-6, -36, -24, -38, -28, -18); });
  P.dot("#3a1a0a", 55, -33, 6);
  P.oval("#ffa245", 8, -60, 9, 10, -0.3); P.moval("#ffc98a", 8, -59, 5, 6, -0.3);
  eyesMad(P, [20, 38], -42, 7.6, "#3a1a0a", 2, t, a.seed, a.hurt);
  P.pen("#6b3010", 4, (p) => { p.moveTo(12, -56); p.lineTo(25, -49); p.moveTo(47, -54); p.lineTo(36, -49); });
  P.pen("#6b3010", 2.4, (p) => { p.moveTo(34, -20); p.quadraticCurveTo(42, -22, 46, -26); });
  P.mark("#fff", (p) => { p.moveTo(38, -22); p.lineTo(43, -24); p.lineTo(42, -17); p.closePath(); });
  P.restore();
}

export function scarecrow(P, a, t) {
  const q = a.walk * 1.4, hop = Math.abs(Math.sin(q)) * 13, w = a.wind, s = a.strike, sway = Math.sin(q) * 0.07 + Math.sin(t * 1.6 + a.seed) * 0.02;
  P.save().tr(0, -hop).rot(sway - w * 0.16 + s * 0.2);
  P.line("#7a4f28", 11, (p) => { p.moveTo(0, -6); p.lineTo(0, -96); });
  P.line("#5c3a1c", 7, (p) => { p.moveTo(-8, -2); p.lineTo(8, -2); });
  // arms on their bar, gloves of straw
  const arm = -0.05 + Math.sin(q + 1) * 0.08;
  P.save().tr(0, -132).rot(arm);
  const bar = (dir) => {
    P.save().sc(dir, 1).rot(dir > 0 ? w * -0.9 + s * 1.0 : w * 0.4);
    for (let i = -2; i <= 2; i++) P.line("#ecc65c", 3.4, (p) => { p.moveTo(50, 0); p.lineTo(70 + Math.abs(i) * -3, i * 7 + Math.sin(t * 7 + i) * 1.5); }, { noInk: false });
    P.fill("#6f9f34", (p) => { p.moveTo(8, -15); p.lineTo(52, -11); p.lineTo(56, 12); p.lineTo(8, 14); p.closePath(); });
    P.mark("#4f7f22", (p) => { p.moveTo(48, -11); p.lineTo(53, -11); p.lineTo(57, 12); p.lineTo(50, 12); p.closePath(); });
    P.restore();
  };
  bar(-1); bar(1);
  P.restore();
  P.fill("#8fc844", (p) => { p.moveTo(-24, -150); p.quadraticCurveTo(0, -158, 24, -150); p.lineTo(31, -80); p.lineTo(20, -86); p.lineTo(12, -74); p.lineTo(2, -84); p.lineTo(-8, -72); p.lineTo(-17, -84); p.lineTo(-31, -78); p.closePath(); });
  P.mark("#a4dd55", (p) => { p.moveTo(8, -153); p.lineTo(24, -150); p.lineTo(30, -84); p.lineTo(20, -86); p.closePath(); });
  P.mark("#c9492f", (p) => p.rect(-18, -116, 15, 15)); P.pen("#2c4a12", 1.6, (p) => { p.rect(-18, -116, 15, 15); p.moveTo(-14, -120); p.lineTo(-14, -112); p.moveTo(-7, -120); p.lineTo(-7, -112); });
  for (let i = 0; i < 2; i++) P.mdot("#2c4a12", 8, -134 + i * 18, 3);
  P.line("#7a4f28", 4, (p) => { p.moveTo(-27, -98); p.quadraticCurveTo(0, -92, 28, -98); });
  // neck straw, sack head
  for (let i = -3; i <= 3; i++) P.line("#ecc65c", 3.4, (p) => { p.moveTo(i * 4, -148); p.lineTo(i * 8, -139 + Math.abs(i)); });
  P.save().tr(2, -176).rot(Math.sin(t * 2 + a.seed) * 0.05 + s * 0.1);
  P.fill("#e3bf7c", (p) => { p.moveTo(-14, 26); p.bezierCurveTo(-36, 20, -38, -24, -18, -30); p.bezierCurveTo(-4, -35, 18, -34, 26, -26); p.bezierCurveTo(40, -10, 34, 20, 15, 27); p.quadraticCurveTo(0, 32, -14, 26); });
  P.mark("#f1d79c", (p) => p.ellipse(10, -8, 18, 16, 0.3, 0, TAU));
  const glow = a.hurt > 0.3 ? "#fff" : "#ff7a2f";
  for (const x of [-4, 18]) { P.mark("#2a1408", (p) => { p.moveTo(x - 9, -8); p.lineTo(x + 8, -3); p.quadraticCurveTo(x + 6, 7, x - 2, 6); p.quadraticCurveTo(x - 9, 4, x - 9, -8); }); P.mdot(glow, x, 0, 3.6); }
  P.pen("#2a1408", 2.6, (p) => { p.moveTo(-10, 15); p.quadraticCurveTo(8, 22, 25, 13); });
  for (let i = 0; i < 5; i++) P.pen("#2a1408", 2, (p) => { const x = -6 + i * 7; p.moveTo(x, 13); p.lineTo(x + 1, 21); });
  P.fill("#7a4f28", (p) => { p.moveTo(-40, -20); p.quadraticCurveTo(-20, -30, 0, -29); p.quadraticCurveTo(28, -30, 44, -18); p.quadraticCurveTo(20, -14, 0, -15); p.quadraticCurveTo(-24, -14, -40, -20); });
  P.fill("#8a5c30", (p) => { p.moveTo(-22, -27); p.quadraticCurveTo(-14, -52, 6, -56); p.quadraticCurveTo(22, -50, 26, -27); p.quadraticCurveTo(0, -21, -22, -27); });
  P.mark("#c9492f", (p) => { p.moveTo(-22, -27); p.quadraticCurveTo(0, -21, 26, -27); p.lineTo(24.5, -35); p.quadraticCurveTo(0, -29, -20, -35); p.closePath(); });
  P.line("#ecc65c", 3, (p) => { p.moveTo(-18, -32); p.lineTo(-26, -44); });
  P.restore();
  P.restore();
}

export function mummy(P, a, t, big = false) {
  const q = a.walk, w = a.wind, s = a.strike, K = big ? 1.12 : 1, sh = Math.sin(q) * 0.06;
  const WR = "#e9f4e6", SH = "#b5d4cc", LN = "#5f9a96";
  P.save().sc(K).rot(sh - w * 0.14 + s * 0.18).tr(0, -Math.abs(Math.sin(q)) * 3);
  // loose ends
  const tail = (x, y, n, len, o) => P.line(SH, 7, (p) => { p.moveTo(x, y); for (let i = 1; i <= 5; i++) p.lineTo(x - n * i * len / 5, y + i * 3 + Math.sin(t * 4 + o - i * 0.9) * 5); });
  tail(-16, -92, 1, 44, a.seed); tail(-10, -44, 1, 32, a.seed + 2);
  for (let k = 0; k < 2; k++) {
    const d = Math.sin(q + k * PI) * 13, up = Math.max(0, Math.cos(q + k * PI)) * 7;
    P.line(k ? WR : SH, 19, (p) => { p.moveTo(k ? 8 : -8, -58); p.lineTo(d * 0.6 + (k ? 7 : -7), -30 - up * 0.5); p.lineTo(d + (k ? 7 : -7), -9 - up); });
    P.pen(LN, 1.8, (p) => { const x = d * 0.8 + (k ? 7 : -7); for (let i = 0; i < 3; i++) { p.moveTo(x - 9, -14 - up - i * 11); p.lineTo(x + 9, -18 - up - i * 11); } });
    P.oval(k ? WR : SH, d + (k ? 12 : -2), -5 - up, 14, 7);
  }
  P.fill(WR, (p) => { p.moveTo(-25, -116); p.quadraticCurveTo(0, -126, 25, -116); p.quadraticCurveTo(30, -84, 24, -52); p.quadraticCurveTo(0, -44, -24, -52); p.quadraticCurveTo(-30, -84, -25, -116); });
  P.mark(SH, (p) => { p.moveTo(-25, -116); p.quadraticCurveTo(-30, -84, -24, -52); p.quadraticCurveTo(-16, -49, -8, -48); p.quadraticCurveTo(-16, -84, -12, -120); p.closePath(); });
  P.pen(LN, 2, (p) => { for (let i = 0; i < 5; i++) { p.moveTo(-27, -104 + i * 13); p.quadraticCurveTo(0, -94 + i * 13, 27, -109 + i * 13); } });
  // arms out in front
  const ar = Math.sin(t * 2.2 + a.seed) * 3 - w * 26 + s * 18;
  P.line(SH, 16, (p) => { p.moveTo(-10, -106); p.lineTo(22, -98 + ar); p.lineTo(50, -100 + ar * 1.3); });
  P.oval(SH, 56, -101 + ar * 1.3, 9, 8);
  P.line(WR, 17, (p) => { p.moveTo(14, -104); p.lineTo(40, -88 + ar); p.lineTo(64, -92 + ar * 1.2); });
  P.pen(LN, 2, (p) => { for (let i = 0; i < 4; i++) { p.moveTo(24 + i * 11, -104 + ar * 0.9 + (i > 1 ? 4 : 8)); p.lineTo(27 + i * 11, -84 + ar * 0.9 + (i > 1 ? 1 : 4)); } });
  P.oval(WR, 70, -93 + ar * 1.2, 10, 9);
  P.line(SH, 5, (p) => { p.moveTo(62, -86 + ar * 1.2); p.quadraticCurveTo(58, -72 + ar, 62 + Math.sin(t * 5) * 4, -60 + ar); });
  // the head
  P.save().tr(4, -149).rot(sh * 1.5 + s * 0.1);
  P.oval(WR, 0, 0, 32, 32);
  P.mark(SH, (p) => { p.arc(0, 0, 31, 1.7, 4.4); p.quadraticCurveTo(-10, 0, -4, 31); p.closePath(); });
  P.mark("#123636", (p) => { p.moveTo(-12, -9); p.quadraticCurveTo(10, -14, 31, -8); p.quadraticCurveTo(32, 4, 29, 9); p.quadraticCurveTo(8, 4, -12, 8); p.closePath(); });
  const ey = a.hurt > 0.3 ? "#fff" : "#ffd75e";
  P.mdot(ey, 4, -1, 6.4); P.mdot(ey, 22, -1, 5.6); P.mdot("#7a2f00", 5.5, -0.5, 2.8); P.mdot("#7a2f00", 23.4, -0.5, 2.5);
  P.pen(LN, 2, (p) => { p.moveTo(-30, -12); p.quadraticCurveTo(0, -24, 30, -13); p.moveTo(-31, 9); p.quadraticCurveTo(0, 20, 31, 8); p.moveTo(-26, 18); p.quadraticCurveTo(2, 28, 26, 18); p.moveTo(-20, -25); p.quadraticCurveTo(2, -33, 22, -23); });
  P.pen("#2f6a68", 3, (p) => { p.moveTo(8, 17); p.lineTo(24, 15); });
  P.line(SH, 6, (p) => { p.moveTo(-26, -8); p.quadraticCurveTo(-42, -10, -46 + Math.sin(t * 3 + a.seed) * 4, 2); });
  if (big) {
    // a gentleman once: top hat, monocle
    P.fill("#16122e", (p) => { p.moveTo(-40, -24); p.quadraticCurveTo(0, -38, 40, -24); p.quadraticCurveTo(38, -17, 30, -18); p.quadraticCurveTo(0, -28, -30, -18); p.quadraticCurveTo(-38, -17, -40, -24); });
    P.fill("#221b44", (p) => { p.moveTo(-23, -29); p.lineTo(-27, -68); p.quadraticCurveTo(0, -76, 27, -68); p.lineTo(23, -29); p.quadraticCurveTo(0, -36, -23, -29); });
    P.mark("#c73a5c", (p) => { p.moveTo(-23.4, -33); p.quadraticCurveTo(0, -40, 23.4, -33); p.lineTo(24.2, -43); p.quadraticCurveTo(0, -50, -24.2, -43); p.closePath(); });
    P.pen("#ffd75e", 2.4, (p) => { p.arc(22, -1, 9.5, 0, TAU); p.moveTo(29, 6); p.quadraticCurveTo(34, 20, 26, 30); });
  }
  P.restore();
  if (big) { P.fill("#c73a5c", (p) => { p.moveTo(2, -117); p.lineTo(-13, -126); p.lineTo(-13, -108); p.closePath(); p.moveTo(8, -117); p.lineTo(23, -126); p.lineTo(23, -108); p.closePath(); }); P.dot("#ff5f7d", 5, -117, 4.5); }
  P.restore();
}
export const figure = { mouse, hedgehog, scarecrow, mummy, bigmummy: (P, a, t) => mummy(P, a, t, true) };
