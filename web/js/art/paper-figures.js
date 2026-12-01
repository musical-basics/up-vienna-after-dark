// PAPER THEATRE: the puppets. Every one is a few pieces of printed card, cut out
// with a white edge and pinned together with brads; the pieces are told here,
// each round the pin it turns on. Looking to the right, feet on (0,0).
import { PI, TAU } from "./kit.js";

const INK = "#241612", CREAM = "#fbf1d9", SKIN = "#f2d0ab";
const star = (p, x, y, r, n = 5, q = 0.45, a0 = -PI / 2) => { for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? r * q : r, a = a0 + (i / (n * 2)) * TAU; p[i ? "lineTo" : "moveTo"](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } p.closePath(); };
const brad = (P, x, y, r = 3.4) => { P.mdot("#c9a24a", x, y, r); P.mdot("#fff1c0", x - r * 0.3, y - r * 0.35, r * 0.38); };

/* ------------------------------------------------------------- the wizard -- */
export const WIZARD = {
  cape(P) {
    P.fill("#2f3f7a", (p) => { p.moveTo(-10, -98); p.bezierCurveTo(-44, -84, -50, -40, -54, -6); p.lineTo(-38, -14); p.lineTo(-30, -2); p.lineTo(-18, -12); p.lineTo(-6, -4); p.lineTo(8, -94); p.closePath(); });
    P.mark("hatch", (p) => { p.moveTo(-10, -98); p.bezierCurveTo(-44, -84, -50, -40, -54, -6); p.lineTo(-38, -14); p.quadraticCurveTo(-34, -60, -10, -98); });
    for (const [x, y, r] of [[-32, -34, 5], [-22, -62, 4], [-40, -18, 3.4]]) P.mark("#e8b84a", (p) => star(p, x, y, r));
  },
  body(P) {
    // boots
    P.fill("#3c2a24", (p) => { p.moveTo(-16, -12); p.lineTo(-2, -12); p.lineTo(0, -5); p.quadraticCurveTo(10, -4, 11, 0); p.lineTo(-17, 0); p.closePath(); });
    P.fill("#3c2a24", (p) => { p.moveTo(4, -12); p.lineTo(18, -12); p.lineTo(20, -5); p.quadraticCurveTo(32, -4, 33, 0); p.lineTo(3, 0); p.closePath(); });
    // robe
    P.fill("#b8402e", (p) => { p.moveTo(-18, -100); p.quadraticCurveTo(2, -108, 20, -100); p.bezierCurveTo(26, -70, 30, -40, 37, -12); p.quadraticCurveTo(4, -2, -31, -12); p.bezierCurveTo(-24, -42, -24, -70, -18, -100); });
    P.mark("#cf5a40", (p) => { p.moveTo(4, -104); p.quadraticCurveTo(14, -103, 20, -100); p.bezierCurveTo(26, -70, 30, -40, 37, -12); p.quadraticCurveTo(28, -9, 18, -7.6); p.bezierCurveTo(16, -50, 12, -80, 4, -104); });
    P.mark("hatch", (p) => { p.moveTo(-18, -100); p.lineTo(-8, -103); p.bezierCurveTo(-14, -70, -14, -40, -16, -8); p.quadraticCurveTo(-24, -9, -31, -12); p.bezierCurveTo(-24, -42, -24, -70, -18, -100); });
    // hem and a stole of piano keys down the front
    P.mark("#e8b84a", (p) => { p.moveTo(-30, -18); p.quadraticCurveTo(4, -8, 35.5, -18); p.lineTo(37, -12); p.quadraticCurveTo(4, -2, -31, -12); p.closePath(); });
    P.fill(CREAM, (p) => { p.moveTo(0, -98); p.lineTo(13, -98); p.lineTo(18, -16); p.lineTo(2, -15); p.closePath(); });
    for (let i = 0; i < 10; i++) { P.pen(INK, 1.3, (p) => { p.moveTo(0.4 + i * 0.2, -90 + i * 7.6); p.lineTo(13.5 + i * 0.5, -90 + i * 7.6); }); if (i % 7 !== 2 && i % 7 !== 6) P.mark(INK, (p) => p.rect(0.6 + i * 0.2, -92 + i * 7.6, 8, 4)); }
    P.line("#e8b84a", 5, (p) => { p.moveTo(-23, -62); p.quadraticCurveTo(2, -56, 26, -62); });
    for (const [x, y, r] of [[-12, -40, 5], [27, -40, 4.4], [-16, -78, 3.6]]) P.mark("#f2cf6a", (p) => star(p, x, y, r));
  },
  head(P) {    // round the neck pin
    // hair, face in three-quarter
    P.fill("#f4ecd8", (p) => { p.moveTo(-16, -44); p.bezierCurveTo(-40, -36, -40, 6, -26, 16); p.lineTo(-8, 4); p.lineTo(-2, -40); p.closePath(); });
    P.pen("#a89c84", 1.6, (p) => { for (let i = 0; i < 4; i++) { p.moveTo(-18 - i * 3, -36 + i * 4); p.quadraticCurveTo(-30 - i * 2, -14 + i * 5, -24, 8 + i * 2); } });
    P.fill(SKIN, (p) => { p.moveTo(-18, -40); p.bezierCurveTo(-24, -14, -18, 4, 2, 6); p.bezierCurveTo(20, 6, 28, -8, 28, -20); p.lineTo(28, -42); p.closePath(); });
    P.oval(SKIN, -17, -18, 6, 8);
    P.mark("rgba(206,92,70,.42)", (p) => p.ellipse(-2, -12, 7, 5, 0, 0, TAU));
    // beard, down to the belt
    P.fill("#f8f1df", (p) => { p.moveTo(-14, -10); p.bezierCurveTo(-18, 24, -2, 46, 12, 60); p.bezierCurveTo(22, 44, 34, 20, 28, -12); p.quadraticCurveTo(20, -2, 12, -5); p.quadraticCurveTo(0, -1, -14, -10); });
    P.pen("#a89c84", 1.6, (p) => { for (let i = 0; i < 5; i++) { p.moveTo(-8 + i * 8, -2); p.quadraticCurveTo(-6 + i * 7, 22, 8 + i * 1.6, 48 - Math.abs(i - 2) * 6); } });
    P.mark("hatch", (p) => { p.moveTo(-14, -10); p.bezierCurveTo(-18, 24, -2, 46, 12, 60); p.quadraticCurveTo(-4, 26, -4, -4); p.closePath(); });
    // nose and moustache
    P.fill("#e9b98f", (p) => { p.moveTo(17, -28); p.bezierCurveTo(26, -24, 41, -20, 38, -11); p.bezierCurveTo(36, -4, 24, -6, 18, -10); p.closePath(); });
    P.fill("#f8f1df", (p) => { p.moveTo(20, -8); p.bezierCurveTo(10, -14, -4, -4, -10, 4); p.bezierCurveTo(2, 2, 14, 4, 20, -2); p.bezierCurveTo(28, 4, 38, 2, 44, -2); p.bezierCurveTo(38, -8, 28, -14, 20, -8); });
    // glasses, eyes, brows
    for (const [x, r] of [[2, 8.5], [23, 7]]) { P.moval("#fffdf4", x, -24, r, r * 0.96); P.pen("#7a5a1e", 2.2, (p) => p.ellipse(x, -24, r, r * 0.96, 0, 0, TAU)); P.mdot(INK, x + 2.4, -23, 3.2); P.mdot("#fff", x + 3.4, -24.4, 1.1); }
    P.pen("#7a5a1e", 2, (p) => { p.moveTo(10, -25); p.lineTo(16, -25); p.moveTo(-6, -25); p.lineTo(-16, -22); });
    P.mark("#f8f1df", (p) => { p.moveTo(-9, -35); p.quadraticCurveTo(4, -44, 12, -34); p.quadraticCurveTo(2, -37, -9, -35); }); P.mark("#f8f1df", (p) => { p.moveTo(16, -34); p.quadraticCurveTo(24, -42, 33, -33); p.quadraticCurveTo(25, -36, 16, -34); });
    P.pen(INK, 1.4, (p) => { p.moveTo(-9, -35); p.quadraticCurveTo(4, -44, 12, -34); p.moveTo(16, -34); p.quadraticCurveTo(24, -42, 33, -33); });
    // the hat
    P.fill("#2f3f7a", (p) => { p.moveTo(-24, -42); p.quadraticCurveTo(-12, -78, -10, -100); p.bezierCurveTo(-12, -112, -26, -112, -30, -106); p.bezierCurveTo(-24, -124, 2, -124, 8, -104); p.quadraticCurveTo(18, -72, 31, -42); p.quadraticCurveTo(4, -32, -24, -42); });
    P.mark("hatch", (p) => { p.moveTo(-24, -42); p.quadraticCurveTo(-12, -78, -10, -100); p.lineTo(0, -108); p.quadraticCurveTo(-4, -74, -8, -38); p.closePath(); });
    P.mark("#e8b84a", (p) => { p.arc(5, -66, 9, 0.6, 5.2); p.arc(8.5, -67, 7, 5.0, 0.8, true); p.closePath(); });
    for (const [x, y, r] of [[-2, -88, 4], [17, -56, 3.4], [-9, -54, 3]]) P.mark("#f2cf6a", (p) => star(p, x, y, r));
    P.mark("#b8402e", (p) => { p.moveTo(-23, -46); p.quadraticCurveTo(4, -36, 30, -46); p.lineTo(31, -40); p.quadraticCurveTo(4, -30, -25, -40); p.closePath(); });
    P.fill("#26346a", (p) => { p.moveTo(-46, -40); p.quadraticCurveTo(-30, -50, -22, -43); p.quadraticCurveTo(4, -32, 28, -43); p.quadraticCurveTo(40, -50, 54, -38); p.quadraticCurveTo(30, -26, 4, -27); p.quadraticCurveTo(-26, -27, -46, -40); });
  },
  staff(P) {   // the keytar, along +x, round the hand
    P.line("#6b4424", 8, (p) => { p.moveTo(24, 0); p.lineTo(78, 0); });
    P.pen("#8f6238", 2, (p) => { p.moveTo(26, -1.6); p.lineTo(76, -1.6); });
    P.fill("#8f2f24", (p) => { p.moveTo(-36, -15); p.lineTo(30, -13); p.quadraticCurveTo(42, 0, 30, 13); p.lineTo(-36, 16); p.quadraticCurveTo(-46, 0, -36, -15); });
    P.mark("hatch", (p) => { p.moveTo(-36, 16); p.lineTo(30, 13); p.lineTo(30, 9); p.lineTo(-36, 11); p.closePath(); });
    P.mark(CREAM, (p) => p.rect(-33, -10, 62, 20));
    for (let i = 1; i < 9; i++) P.mark(INK, (p) => p.rect(-33 + i * 6.9, -10, 1, 20));
    for (const i of [1, 2, 4, 5, 6, 8]) P.mark(INK, (p) => p.rect(-33 + i * 6.9 - 2.1, -10, 4.2, 11.5));
    P.mark("#e8b84a", (p) => p.rect(-34, -14, 64, 2.4));
    // a lyre at the end, with a lamp in it
    P.fill("#e8b84a", (p) => { p.moveTo(74, -5); p.bezierCurveTo(82, -22, 100, -24, 106, -14); p.bezierCurveTo(98, -14, 92, -8, 92, 0); p.bezierCurveTo(92, 8, 98, 14, 106, 14); p.bezierCurveTo(100, 24, 82, 22, 74, 5); p.closePath(); });
    P.fill("#fff0b4", (p) => star(p, 90, 0, 9, 8, 0.6));
    P.dot(SKIN, 50, 1, 7.5);
  },
  sleeve(P) {   // an arm, 46 long, from the shoulder
    P.fill("#c94d36", (p) => { p.moveTo(-8, -8); p.quadraticCurveTo(18, -11, 40, -9); p.lineTo(40, 9); p.quadraticCurveTo(14, 10, -8, 8); p.quadraticCurveTo(-12, 0, -8, -8); });
    P.mark("#e8b84a", (p) => p.rect(34, -9, 6, 18));
    P.mark("hatch", (p) => { p.moveTo(-9, 2); p.lineTo(40, 3); p.lineTo(40, 9); p.quadraticCurveTo(14, 10, -8, 8); p.closePath(); });
    P.dot(SKIN, 46, 0, 7.5); brad(P, 0, 0);
  },
  shield(P) {
    P.fill("#3f7f86", (p) => { p.moveTo(-22, -32); p.quadraticCurveTo(0, -40, 22, -32); p.quadraticCurveTo(27, 8, 0, 36); p.quadraticCurveTo(-27, 8, -22, -32); });
    P.mark("#e8b84a", (p) => { p.moveTo(-16, -26); p.quadraticCurveTo(0, -32, 16, -26); p.quadraticCurveTo(20, 6, 0, 28); p.quadraticCurveTo(-20, 6, -16, -26); });
    P.mark("#2c5f66", (p) => { p.moveTo(-13, -23); p.quadraticCurveTo(0, -28, 13, -23); p.quadraticCurveTo(16, 5, 0, 23); p.quadraticCurveTo(-16, 5, -13, -23); });
    P.pen("#f2cf6a", 3, (p) => { p.moveTo(2, 13); p.bezierCurveTo(-11, 8, -8, -5, 2, -4); p.bezierCurveTo(9, -2, 6, 7, 0, 5); p.moveTo(2, 13); p.lineTo(-2, -16); p.quadraticCurveTo(6, -18, 3, -10); });
  },
  sword(P) {
    P.fill("#e8e4d4", (p) => { p.moveTo(8, -4.4); p.lineTo(70, -3.4); p.lineTo(80, 0); p.lineTo(70, 3.4); p.lineTo(8, 4.4); p.closePath(); });
    P.pen("#8f8a78", 1.4, (p) => { p.moveTo(10, 0); p.lineTo(74, 0); });
    P.fill("#e8b84a", (p) => p.roundRect(3, -12, 6, 24, 3)); P.fill("#6b4424", (p) => p.roundRect(-11, -3.4, 14, 7, 3));
  },
};

/* -------------------------------------------------------------- the enemies -- */
export const MOUSE = {
  body(P) {
    P.line("#d97a96", 5, (p) => { p.moveTo(-20, -14); p.bezierCurveTo(-48, -4, -40, -40, -60, -44); });
    P.fill("#c9637f", (p) => { p.moveTo(-20, -4); p.bezierCurveTo(-30, -30, -20, -56, 2, -58); p.bezierCurveTo(26, -56, 30, -24, 22, -4); p.closePath(); });
    P.fill("#f7dfe0", (p) => { p.moveTo(4, -48); p.bezierCurveTo(26, -44, 28, -18, 16, -5); p.lineTo(0, -5); p.bezierCurveTo(10, -18, 10, -36, 4, -48); });
    P.mark("hatch", (p) => { p.moveTo(-20, -4); p.bezierCurveTo(-30, -30, -20, -56, 2, -58); p.bezierCurveTo(-10, -40, -10, -18, -6, -4); p.closePath(); });
    P.fill("#7a3148", (p) => { p.moveTo(-18, 0); p.quadraticCurveTo(-10, -9, 2, 0); p.closePath(); }); P.fill("#7a3148", (p) => { p.moveTo(6, 0); p.quadraticCurveTo(16, -9, 28, 0); p.closePath(); });
    // a kerchief
    P.fill("#e8b84a", (p) => { p.moveTo(-16, -56); p.quadraticCurveTo(4, -46, 24, -55); p.lineTo(16, -42); p.lineTo(4, -34); p.lineTo(-8, -44); p.closePath(); });
  },
  head(P) {
    for (const [x, y, r] of [[-20, -32, 21], [20, -36, 19]]) { P.oval("#c9637f", x, y, r, r * 1.04, 0.2); P.moval("#f4a9bb", x + 1, y + 1, r * 0.66, r * 0.7, 0.2); P.mark("hatch", (p) => p.ellipse(x - r * 0.3, y + r * 0.2, r * 0.6, r * 0.75, 0.2, 0, TAU)); }
    P.fill("#ee8fa6", (p) => { p.moveTo(-26, -8); p.bezierCurveTo(-28, -34, 14, -38, 26, -18); p.bezierCurveTo(34, -8, 50, -4, 52, 4); p.bezierCurveTo(50, 14, 24, 20, 4, 18); p.bezierCurveTo(-16, 16, -26, 8, -26, -8); });
    P.mark("#f6b3c2", (p) => p.ellipse(8, -16, 18, 8, 0.25, 0, TAU));
    P.mark("hatch", (p) => { p.moveTo(-26, -8); p.bezierCurveTo(-26, 8, -16, 16, 4, 18); p.bezierCurveTo(-8, 8, -14, -2, -14, -18); p.closePath(); });
    P.dot("#4a1a2a", 51, 2, 6);
    for (const [x, r] of [[2, 8.4], [24, 7.4]]) { P.mdot("#fffaf0", x, -8, r); P.pen(INK, 1.8, (p) => p.arc(x, -8, r, 0, TAU)); P.mdot(INK, x + 2.4, -7, r * 0.52); }
    P.mark(INK, (p) => { p.moveTo(-9, -22); p.lineTo(12, -14); p.lineTo(10, -10.6); p.closePath(); p.moveTo(34, -20); p.lineTo(17, -13); p.lineTo(19, -10); p.closePath(); });
    P.pen(INK, 1.6, (p) => { p.moveTo(34, 8); p.quadraticCurveTo(26, 14, 18, 12); p.moveTo(40, 6); p.lineTo(58, 12); p.moveTo(40, 8); p.lineTo(54, 18); });
    P.fill("#fffaf0", (p) => { p.moveTo(28, 11); p.lineTo(35, 9); p.lineTo(32, 20); p.closePath(); });
  },
  arm(P) {
    P.line("#9a6a32", 4.6, (p) => { p.moveTo(-26, 2); p.lineTo(52, -4); });
    for (const d of [-9, 0, 9]) P.line("#cfc7b4", 3.4, (p) => { p.moveTo(52, -4); p.lineTo(58, -4 + d); p.lineTo(74, -5 + d); });
    P.line("#ee8fa6", 11, (p) => { p.moveTo(-8, -6); p.quadraticCurveTo(0, 4, 8, 1); });
    P.dot("#f6b3c2", 10, 0, 6.4); brad(P, -8, -6, 3);
  },
};
export const HEDGEHOG = {
  body(P) {
    for (const [r, n, col, o] of [[58, 12, "#7a3f1c", 0], [50, 11, "#b8622a", 0.12], [41, 10, "#e08a3c", 0.02]]) {
      P.fill(col, (p) => { p.moveTo(8, -8); for (let i = 0; i <= n; i++) { const a = PI * 0.82 + (i / n) * PI * 1.16 + o * 0.3, b = PI * 0.82 + ((i + 0.5) / n) * PI * 1.16 + o * 0.3; p.lineTo(-4 + Math.cos(a) * r * 0.72, -30 + Math.sin(a) * r * 0.72); if (i < n) p.lineTo(-4 + Math.cos(b) * r, -30 + Math.sin(b) * r); } p.closePath(); });
    }
    P.mark("hatch", (p) => { p.moveTo(-40, -10); p.quadraticCurveTo(-44, -50, -10, -62); p.quadraticCurveTo(-26, -36, -14, -8); p.closePath(); });
    P.fill("#f5cf98", (p) => { p.moveTo(-26, -10); p.bezierCurveTo(-20, 2, 18, 2, 26, -6); p.bezierCurveTo(38, -12, 56, -18, 58, -28); p.bezierCurveTo(58, -38, 44, -42, 36, -50); p.bezierCurveTo(26, -60, 4, -58, 2, -44); p.bezierCurveTo(0, -30, -18, -30, -26, -10); });
    P.mark("hatch", (p) => { p.moveTo(-26, -10); p.bezierCurveTo(-20, 2, 18, 2, 26, -6); p.quadraticCurveTo(0, -8, -12, -22); p.closePath(); });
    P.dot(INK, 58, -30, 6);
    for (const [x, r] of [[20, 8], [40, 7]]) { P.mdot("#fffaf0", x, -40, r); P.pen(INK, 1.8, (p) => p.arc(x, -40, r, 0, TAU)); P.mdot(INK, x + 2.2, -39, r * 0.52); }
    P.mark(INK, (p) => { p.moveTo(8, -56); p.lineTo(30, -46); p.lineTo(28, -42); p.closePath(); p.moveTo(52, -52); p.lineTo(34, -45); p.lineTo(36, -42); p.closePath(); });
    P.pen(INK, 2, (p) => { p.moveTo(34, -16); p.quadraticCurveTo(44, -18, 50, -24); });
    P.fill("#fffaf0", (p) => { p.moveTo(39, -18); p.lineTo(45, -20); p.lineTo(43, -11); p.closePath(); });
    for (const x of [-12, 18]) P.fill("#8a5426", (p) => { p.moveTo(x - 11, 0); p.quadraticCurveTo(x, -12, x + 12, 0); p.closePath(); });
  },
  ball(P) {
    for (const [r, n, col, o] of [[54, 14, "#7a3f1c", 0], [46, 13, "#b8622a", 0.2], [36, 12, "#e08a3c", 0.1]]) P.fill(col, (p) => { for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU + o, q = i % 2 ? r * 0.74 : r; p[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } p.closePath(); });
    P.dot("#f5cf98", 0, 0, 17); P.pen(INK, 3, (p) => p.arc(0, 0, 10, 0.4, 5)); P.mark("hatch", (p) => p.arc(-4, 4, 24, 1, 3.4));
  },
};
export const SCARECROW = {
  pole(P) {
    P.line("#7a4f2a", 12, (p) => { p.moveTo(0, -4); p.lineTo(0, -120); }); P.pen("#5c3a1c", 1.6, (p) => { p.moveTo(-2, -8); p.lineTo(-3, -90); p.moveTo(3, -14); p.lineTo(2, -70); });
    P.fill("#5c3a1c", (p) => { p.moveTo(-14, 0); p.lineTo(14, 0); p.lineTo(9, -9); p.lineTo(-9, -9); p.closePath(); });
  },
  coat(P) {
    P.fill("#6f9a3a", (p) => { p.moveTo(-26, -72); p.quadraticCurveTo(0, -82, 26, -72); p.lineTo(36, 6); p.lineTo(24, -2); p.lineTo(14, 14); p.lineTo(4, 0); p.lineTo(-6, 16); p.lineTo(-16, 2); p.lineTo(-34, 10); p.closePath(); });
    P.mark("#8fbf4c", (p) => { p.moveTo(6, -77); p.quadraticCurveTo(18, -76, 26, -72); p.lineTo(34, -6); p.lineTo(24, -2); p.lineTo(16, 8); p.closePath(); });
    P.mark("hatch", (p) => { p.moveTo(-26, -72); p.lineTo(-12, -76); p.lineTo(-16, 2); p.lineTo(-34, 10); p.closePath(); });
    P.fill("#b8402e", (p) => p.rect(8, -42, 18, 17)); P.pen(CREAM, 1.8, (p) => { for (let i = 0; i < 3; i++) { p.moveTo(6, -38 + i * 5); p.lineTo(11, -38 + i * 5); p.moveTo(23, -38 + i * 5); p.lineTo(28, -38 + i * 5); } });
    P.fill("#4a6fa0", (p) => p.rect(-24, -24, 15, 14)); P.pen(CREAM, 1.6, (p) => { p.moveTo(-22, -27); p.lineTo(-22, -21); p.moveTo(-14, -27); p.lineTo(-14, -21); });
    for (let i = 0; i < 3; i++) { P.mdot("#e8b84a", 0, -62 + i * 16, 3.6); P.pen(INK, 1.2, (p) => p.arc(0, -62 + i * 16, 3.6, 0, TAU)); }
    P.line("#c9a24a", 5, (p) => { p.moveTo(-29, -12); p.quadraticCurveTo(2, -4, 31, -14); });
  },
  arm(P) {
    for (let i = -2; i <= 2; i++) P.line("#e3b84e", 4, (p) => { p.moveTo(48, 1); p.lineTo(70 - Math.abs(i) * 3, i * 8); });
    P.fill("#7da944", (p) => { p.moveTo(-6, -12); p.lineTo(50, -11); p.lineTo(56, 13); p.lineTo(-6, 13); p.quadraticCurveTo(-12, 0, -6, -12); });
    P.mark("hatch", (p) => { p.moveTo(-6, 13); p.lineTo(56, 13); p.lineTo(54, 5); p.lineTo(-8, 4); p.closePath(); }); brad(P, 0, 0);
  },
  head(P) {   // a turnip lantern
    P.fill("#e3b84e", (p) => { for (let i = -4; i <= 4; i++) { p.moveTo(i * 3 - 2, 6); p.lineTo(i * 8, 24 - Math.abs(i)); p.lineTo(i * 3 + 3, 6); } p.closePath(); });
    P.fill("#e09a3a", (p) => { p.moveTo(0, -46); p.bezierCurveTo(-46, -54, -50, 4, -20, 10); p.bezierCurveTo(-8, 13, 10, 13, 22, 10); p.bezierCurveTo(50, 2, 46, -54, 0, -46); });
    P.mark("#f0b65a", (p) => p.ellipse(16, -24, 16, 22, 0.15, 0, TAU));
    P.pen("#a8641e", 2, (p) => { p.moveTo(0, -46); p.bezierCurveTo(-14, -30, -14, -6, -6, 11); p.moveTo(2, -46); p.bezierCurveTo(18, -30, 18, -6, 8, 11); p.moveTo(-12, -47); p.bezierCurveTo(-36, -30, -34, -4, -20, 9); });
    P.mark("hatch", (p) => { p.moveTo(-14, -47); p.bezierCurveTo(-46, -48, -50, 4, -20, 10); p.quadraticCurveTo(-30, -18, -14, -47); });
    P.mark("#3a1408", (p) => { p.moveTo(-18, -28); p.lineTo(4, -20); p.lineTo(-12, -12); p.closePath(); p.moveTo(38, -28); p.lineTo(16, -20); p.lineTo(32, -12); p.closePath(); p.moveTo(8, -16); p.lineTo(14, -16); p.lineTo(11, -10); p.closePath(); });
    P.mark("#3a1408", (p) => { p.moveTo(-18, -6); p.lineTo(-8, -3); p.lineTo(-4, -8); p.lineTo(4, -2); p.lineTo(10, -7); p.lineTo(16, -2); p.lineTo(24, -8); p.lineTo(28, -3); p.lineTo(36, -7); p.quadraticCurveTo(26, 8, 8, 8); p.quadraticCurveTo(-10, 8, -18, -6); });
    P.mark("#ffd66a", (p) => { p.moveTo(-12, -24); p.lineTo(0, -20); p.lineTo(-9, -15.6); p.closePath(); p.moveTo(33, -24); p.lineTo(20, -20); p.lineTo(29, -15.6); p.closePath(); });
    P.mark("#ffd66a", (p) => { p.moveTo(-10, -1); p.quadraticCurveTo(8, 5, 28, -1); p.quadraticCurveTo(18, 6, 8, 6); p.quadraticCurveTo(-4, 6, -10, -1); });
    P.fill("#5c3a24", (p) => { p.moveTo(-44, -42); p.quadraticCurveTo(0, -58, 48, -42); p.quadraticCurveTo(24, -34, 2, -36); p.quadraticCurveTo(-22, -34, -44, -42); });
    P.fill("#6f482c", (p) => { p.moveTo(-24, -46); p.lineTo(-14, -74); p.quadraticCurveTo(2, -80, 14, -70); p.lineTo(28, -46); p.quadraticCurveTo(2, -54, -24, -46); });
    P.mark("hatch", (p) => { p.moveTo(-24, -46); p.lineTo(-14, -74); p.lineTo(-2, -78); p.lineTo(-4, -50); p.closePath(); });
    P.mark("#b8402e", (p) => { p.moveTo(-24, -46); p.quadraticCurveTo(2, -54, 28, -46); p.lineTo(25.6, -53); p.quadraticCurveTo(2, -61, -21.4, -53); p.closePath(); });
    P.line("#e3b84e", 3.6, (p) => { p.moveTo(18, -54); p.lineTo(32, -68); });
  },
};
export const MUMMY = {
  body(P) {
    P.line("#cfe2d6", 7, (p) => { p.moveTo(-20, -86); p.bezierCurveTo(-44, -80, -36, -60, -60, -58); }); P.line("#cfe2d6", 7, (p) => { p.moveTo(-16, -40); p.bezierCurveTo(-34, -34, -32, -18, -52, -16); });
    P.fill("#d6e8db", (p) => { p.moveTo(-20, -56); p.lineTo(-17, -10); p.quadraticCurveTo(-18, 0, -10, 0); p.lineTo(8, 0); p.quadraticCurveTo(6, -8, 0, -9); p.lineTo(2, -56); p.closePath(); });
    P.fill("#eaf4e6", (p) => { p.moveTo(0, -56); p.lineTo(6, -10); p.quadraticCurveTo(6, 0, 12, 0); p.lineTo(32, 0); p.quadraticCurveTo(30, -8, 23, -9); p.lineTo(22, -56); p.closePath(); });
    P.fill("#eaf4e6", (p) => { p.moveTo(-26, -122); p.quadraticCurveTo(0, -130, 26, -122); p.bezierCurveTo(34, -96, 28, -70, 24, -50); p.quadraticCurveTo(0, -42, -23, -50); p.bezierCurveTo(-32, -74, -32, -98, -26, -122); });
    P.mark("hatch", (p) => { p.moveTo(-26, -122); p.lineTo(-12, -127); p.bezierCurveTo(-16, -100, -14, -70, -10, -46); p.lineTo(-23, -50); p.bezierCurveTo(-32, -74, -32, -98, -26, -122); });
    P.pen("#2f7d7a", 2.2, (p) => { for (let i = 0; i < 6; i++) { p.moveTo(-29, -112 + i * 12); p.bezierCurveTo(-10, -100 + i * 12, 12, -118 + i * 12, 29, -108 + i * 11); } for (let i = 0; i < 4; i++) { p.moveTo(-18, -42 + i * 10); p.lineTo(1, -46 + i * 10); p.moveTo(4, -45 + i * 10); p.lineTo(23, -41 + i * 10); } });
    P.fill("#8fd0c6", (p) => { p.moveTo(-27, -104); p.bezierCurveTo(-8, -92, 12, -110, 30, -98); p.lineTo(29, -88); p.bezierCurveTo(12, -98, -8, -82, -29, -94); p.closePath(); });
  },
  arms(P) {
    P.line("#cfe2d6", 17, (p) => { p.moveTo(-8, 2); p.lineTo(26, 10); p.lineTo(54, 4); }); P.fill("#cfe2d6", (p) => { p.moveTo(52, -6); p.lineTo(66, -8); p.lineTo(70, 2); p.lineTo(66, 12); p.lineTo(54, 13); p.closePath(); });
    P.line("#eaf4e6", 18, (p) => { p.moveTo(4, 4); p.lineTo(36, 20); p.lineTo(64, 14); });
    P.pen("#2f7d7a", 2.2, (p) => { for (let i = 0; i < 5; i++) { p.moveTo(12 + i * 10.5, -1 + i * 3.2 + (i > 3 ? -6 : 0)); p.lineTo(10 + i * 11, 18 + i * 3 + (i > 3 ? -6 : 0)); } });
    P.fill("#eaf4e6", (p) => { p.moveTo(62, 4); p.lineTo(78, 1); p.lineTo(80, 8); p.lineTo(84, 13); p.lineTo(79, 18); p.lineTo(80, 25); p.lineTo(66, 24); p.closePath(); });
    P.line("#cfe2d6", 6, (p) => { p.moveTo(66, 22); p.bezierCurveTo(58, 36, 70, 42, 62, 56); }); brad(P, 4, 4);
  },
  head(P) {
    P.line("#cfe2d6", 7, (p) => { p.moveTo(-26, -34); p.bezierCurveTo(-46, -40, -44, -18, -58, -22); });
    P.fill("#eaf4e6", (p) => { p.moveTo(-32, -26); p.bezierCurveTo(-34, -62, 34, -66, 36, -28); p.bezierCurveTo(36, -2, 18, 8, 2, 8); p.bezierCurveTo(-18, 8, -32, -2, -32, -26); });
    P.mark("hatch", (p) => { p.moveTo(-14, -56); p.bezierCurveTo(-34, -48, -38, 0, 2, 8); p.bezierCurveTo(-14, -6, -20, -30, -14, -56); });
    P.pen("#2f7d7a", 2.2, (p) => { p.moveTo(-28, -42); p.bezierCurveTo(-6, -30, 14, -52, 33, -44); p.moveTo(-20, -50); p.bezierCurveTo(0, -42, 14, -58, 24, -54); p.moveTo(-32, -10); p.bezierCurveTo(-10, 2, 16, -14, 34, -8); p.moveTo(-24, 1); p.bezierCurveTo(-6, 8, 14, -2, 28, 0); });
    P.fill("#1f3a3c", (p) => { p.moveTo(-20, -32); p.quadraticCurveTo(8, -38, 36, -31); p.quadraticCurveTo(37, -20, 34, -13); p.quadraticCurveTo(6, -18, -20, -14); p.closePath(); });
    for (const [x, r] of [[-2, 8.6], [21, 7.8]]) { P.mdot("#ffe28a", x, -24, r); P.mdot("#b8402e", x + 2, -23.4, r * 0.5); P.mdot(INK, x + 2, -23.4, r * 0.24); }
    P.pen(INK, 2, (p) => { p.moveTo(6, -1); p.lineTo(24, -3); p.moveTo(10, -4); p.lineTo(10, 2); p.moveTo(16, -4.6); p.lineTo(16, 1.4); p.moveTo(21, -5); p.lineTo(21, 1); });
  },
  hat(P) {    // the tall one was somebody once
    P.fill("#26203a", (p) => { p.moveTo(-24, -52); p.lineTo(-29, -96); p.quadraticCurveTo(2, -104, 33, -96); p.lineTo(28, -52); p.quadraticCurveTo(2, -60, -24, -52); });
    P.mark("hatch", (p) => { p.moveTo(-24, -52); p.lineTo(-29, -96); p.lineTo(-16, -99); p.lineTo(-12, -55); p.closePath(); });
    P.mark("#b8402e", (p) => { p.moveTo(-24, -54); p.quadraticCurveTo(2, -62, 28, -54); p.lineTo(29, -65); p.quadraticCurveTo(2, -73, -25.4, -65); p.closePath(); });
    P.fill("#1c172c", (p) => { p.moveTo(-42, -48); p.quadraticCurveTo(2, -64, 46, -48); p.quadraticCurveTo(44, -40, 34, -42); p.quadraticCurveTo(2, -52, -30, -42); p.quadraticCurveTo(-40, -40, -42, -48); });
    P.pen("#e8b84a", 2.4, (p) => { p.arc(21, -24, 10.5, 0, TAU); p.moveTo(30, -18); p.quadraticCurveTo(36, -2, 26, 12); });
  },
  bow(P) { P.fill("#b8402e", (p) => { p.moveTo(0, 0); p.lineTo(-18, -11); p.lineTo(-18, 11); p.closePath(); p.moveTo(4, 0); p.lineTo(22, -11); p.lineTo(22, 11); p.closePath(); }); P.dot("#d9604a", 2, 0, 5.5); },
  cape(P) {
    P.fill("#7a2436", (p) => { p.moveTo(-22, -122); p.bezierCurveTo(-58, -96, -56, -40, -62, -2); p.lineTo(-46, -10); p.lineTo(-34, 0); p.lineTo(-22, -10); p.lineTo(-10, -2); p.lineTo(0, -118); p.closePath(); });
    P.mark("hatch", (p) => { p.moveTo(-22, -122); p.bezierCurveTo(-58, -96, -56, -40, -62, -2); p.lineTo(-46, -10); p.quadraticCurveTo(-42, -70, -22, -122); });
  },
};
