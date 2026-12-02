// LAMPLIT TOYS, the second box: how each of them moves. One function a kind; it
// is handed the toy's joints and the pose stage.js worked out.
import { TAU, PI, smooth, clamp, lerp } from "./kit.js";
import { CAST2, SCALE2 } from "./toys-cast2.js";

export const SCALE = { mouse: 1.12, hedgehog: 1.02, scarecrow: 0.98, mummy: 1, bigmummy: 1.08, jack: 0.96, cabbage: 1.06, cup: 1.12, horse: 1.0, soldier: 0.98, crow: 1.05, bat: 1.08, bellringer: 1.34, swordsman: 1.1, wildswordsman: 1.1, archer: 1.06, wildarcher: 1.06, knight: 0.98, wildknight: 0.98, bluerat: 1.12 };

const walkLegs = (J, q, k = 0.8) => { J.legL.rotation.z = Math.sin(q) * k; J.legR.rotation.z = -Math.sin(q) * k; };
export const CAST = {
  cabbage(a, t, J, f, M) {
    const q = a.walk, w = a.wind, s = a.strike, roll = a.roll > 0.45;
    J.ball.visible = roll; for (const k of ["legL", "legR", "body", "key"]) J[k].visible = !roll;
    if (roll) {
      J.ball.rotation.z = -Math.abs(a.rollA) * 0.9; t.root.position.y = Math.abs(Math.sin(a.rollA * 0.45)) * 0.22;
      if (f.dt > 0 && Math.random() < 0.6) M.dust(M.wx(a.x) - a.face * 0.3, 0.1, M.wz(a.z), { vx: -a.face * 0.8, vy: 0.6 + Math.random(), g: 2, s: 0.24, col: Math.random() < 0.4 ? "#b9d95a" : "#8a7a9a", life: 0.5 });
    } else { walkLegs(J, q); t.root.position.y = Math.abs(Math.sin(q)) * 0.07; J.body.rotation.set(Math.sin(q) * 0.1, 0, Math.sin(q * 2) * 0.04 + w * 0.16 - s * 0.22); J.body.position.x = -w * 0.08 + s * 0.18; }
  },
  cup(a, t, J, f, M) {
    const run = Math.abs(a.vx) > 60, q = a.walk * 1.2, w = a.wind, s = a.strike, tt = f.t;
    J.feet.rotation.z = run ? Math.sin(q * 1.4) * 0.5 : 0; J.feet2.rotation.z = run ? -Math.sin(q * 1.4) * 0.5 : 0;
    t.root.position.y = run ? Math.abs(Math.sin(q * 1.4)) * 0.06 : 0;
    const look = run ? 0 : Math.sin(tt * 2.2 + a.seed) * 0.4;
    J.body.rotation.set(Math.sin(q) * 0.06 * (run ? 1 : 0), look, (run ? -0.16 : Math.sin(tt * 3 + a.seed) * 0.02) + w * 0.2 - s * 0.45);
    J.spoon.rotation.z = -0.1 + (run ? Math.sin(q * 1.4) * 0.5 : 0) + w * 0.9 - s * 1.1; J.arm.rotation.z = run ? Math.cos(q * 1.4) * 0.4 : 0.1;
    if (f.dt > 0 && Math.random() < 0.18) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 0.2, 0.75, M.wz(a.z), { vx: (Math.random() - 0.5) * 0.2, vy: 0.5, s: 0.3, col: "#4a4458", life: 1, drag: 0.2 });
    if (f.dt > 0 && run && Math.random() < 0.2) M.dust(M.wx(a.x), 0.6, M.wz(a.z) + 0.2, { vx: -a.face * 1.2, vy: 1.4, g: 5, s: 0.16, col: "#a8642c", life: 0.6 });
  },
  horse(a, t, J, f, M) {
    const tt = f.t, w = a.wind, s = a.strike, run = a.mode === "charge", rear = a.casting ? smooth(Math.min(1, a.cast * 1.6)) : 0, rock = run ? Math.sin(tt * 17) * 0.2 : Math.sin(a.walk * 1.3 + tt * 1.6) * 0.13;
    t.root.rotation.z = rock * (1 - rear) + rear * (0.44 + Math.sin(tt * 26) * 0.03) + w * 0.22 - s * 0.2;
    t.root.position.y = run ? Math.abs(Math.sin(tt * 17)) * 0.06 : 0;
    J.head.rotation.z = Math.sin(tt * 1.3 + a.seed) * 0.08 - rear * 0.2 + (run ? -0.12 : 0); J.head.rotation.x = Math.sin(tt * 0.9 + a.seed) * 0.1;
    if (f.dt > 0 && run) for (let i = 0; i < 2; i++) M.dust(M.wx(a.x) - a.face * 0.8, 0.12, M.wz(a.z) + (Math.random() - 0.5) * 0.5, { vx: -a.face * 1.6, vy: 0.8 + Math.random(), g: 2.4, s: 0.34, col: "#a89ab8", life: 0.5 });
    if (f.dt > 0 && rear > 0.3 && Math.random() < 0.5) { J.head.getWorldPosition(M.tmp); M.dust(M.tmp.x + a.face * 0.35, M.tmp.y + 0.1, M.tmp.z + 0.1, { vx: a.face * 1.2, vy: 0.2, s: 0.28, col: "#e8e0f0", life: 0.4 }); }
  },
  soldier(a, t, J, f) {
    const step = Math.abs(a.vx) > 1, q = a.walk * 1.05, w = a.wind, s = a.strike;
    const k = step ? Math.sin(q) : 0; J.legL.rotation.z = k * 0.75; J.legR.rotation.z = -k * 0.75;
    t.root.position.y = step ? Math.abs(Math.cos(q)) * 0.05 : 0; t.root.rotation.z = k * 0.05 + w * 0.12 - s * 0.16;
    J.armB.rotation.z = -k * 0.8; J.armF.rotation.z = k * 0.1 + w * 0.8 - s * 1.3; J.head.rotation.y = k * 0.16; J.head.rotation.z = Math.sin(f.t * 2 + a.seed) * 0.03;
  },
  crow(a, t, J, f) {
    const tt = f.t + a.seed, d = a.dive, flap = d ? -0.7 + Math.sin(tt * 30) * 0.1 : Math.sin(tt * 9) * 0.75;
    J.wingF.rotation.x = -flap; J.wingB.rotation.x = flap; J.wingF.rotation.y = d * -0.5; J.wingB.rotation.y = d * 0.5;
    J.body.rotation.z = d * -0.7 + Math.sin(tt * 9 + 1) * 0.06 + a.wind * 0.4; J.head.rotation.z = d * -0.4 + Math.sin(tt * 2.4) * 0.16 + a.wind * 0.3 - a.strike * 0.5; J.head.rotation.y = Math.sin(tt * 1.1) * 0.3 * (1 - d); J.head.position.y = 0.18 + a.wind * 0.06;
    J.spoon.rotation.z = Math.sin(tt * 4) * 0.2; t.root.rotation.z = -d * 0.25;
  },
  bat(a, t, J, f, M) {
    const tt = f.t + a.seed * 0.7, d = a.dive, flap = d ? -0.5 : Math.sin(tt * 14) * 0.9;
    J.wingF.rotation.x = -flap; J.wingB.rotation.x = flap; J.body.rotation.set(0, 0, Math.sin(tt * 14 + 1) * 0.1 - d * 0.6 + a.wind * 0.3);
    t.root.rotation.x = Math.sin(tt * 2.1) * 0.2; t.root.rotation.z = Math.sin(tt * 3.3) * 0.12;
    if (f.dt > 0 && Math.random() < 0.06) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 0.8, a.y * 0.01, M.wz(a.z), { vy: 0.3, s: 0.16, col: "#ffd86a", life: 0.5 });
  },
  swordsman(a, t, J, f, M) {
    const q = a.walk, w = a.wind, s = a.strike, mv = Math.abs(a.vx) > 8, hurt = 1 - clamp(a.hp / a.maxHp);
    walkLegs(J, mv ? q : 0, 0.75); t.root.position.y = mv ? Math.abs(Math.sin(q)) * 0.06 : 0; t.root.rotation.z = -hurt * 0.1 + w * 0.12 - s * 0.14;
    J.armF.rotation.z = (mv ? Math.sin(q) * 0.2 : Math.sin(f.t * 2 + a.seed) * 0.06) + w * 1.0 - s * 1.7; J.armB.rotation.z = mv ? -Math.sin(q) * 0.2 : 0; J.head.rotation.z = -hurt * 0.2 + Math.sin(f.t * 2.2 + a.seed) * 0.05; J.cape.rotation.z = -0.2 - (mv ? 0.3 + Math.sin(q * 2) * 0.1 : Math.sin(f.t * 1.8) * 0.06);
    if (f.dt > 0 && a.heal > 0.05) { for (let i = 0; i < 2; i++) { const an = Math.random() * TAU; M.dust(M.wx(a.x) + Math.cos(an) * 0.4, 0.1, M.wz(a.z) + Math.sin(an) * 0.3, { vy: 1.8 + Math.random(), s: 0.26, col: i ? "#46e08a" : "#d6ffe4", life: 0.7, drag: 0.5 }); } }
  },
  bellringer(a, t, J, f, M) {
    const B = a.boss, tt = f.t, enter = !!B && B.state === "enter", rage = !!B && B.state === "rage", p = a.pull || 0, w = a.wind, s = a.strike, q = a.walk, R = a.rage;
    const down = a.dead >= 0 ? a.dead : 0, spin = smooth(clamp(down / 0.6)) * (1 - smooth(clamp((down - 2.6) / 0.6)));
    const air = enter && !B.landed, thump = enter && B.landed ? Math.max(0, 1 - (B.t - 2.1) * 3) : 0, roar = rage ? Math.sin(clamp(B.t / 2.4) * PI) : 0, sway = Math.sin(tt * 1.6);
    t.root.scale.multiplyScalar(1); t.root.scale.y *= 1 - thump * 0.22; t.root.scale.x *= 1 + thump * 0.1;
    t.root.rotation.z = air ? -0.24 + sway * 0.1 : Math.sin(q) * 0.05 + sway * 0.015 + roar * Math.sin(tt * 40) * 0.03;
    walkLegs(J, air ? tt * 9 : q, air ? 0.5 : 0.35);
    J.body.rotation.set(Math.sin(q) * 0.05, 0, -0.04 + w * 0.12 - s * 0.16 - p * 0.14); J.body.scale.y = 1 + Math.sin(tt * 2) * 0.012;
    J.head.rotation.set(Math.sin(q + 0.6) * 0.06, Math.sin(tt * 0.8) * 0.12, w * 0.12 - s * 0.2 - p * 0.2 + roar * 0.3);
    J.bigbell.rotation.z = Math.sin(tt * (p > 0 || roar > 0 ? 13 : 2.4)) * (0.16 + p * 0.5 + roar * 0.7); J.bigbell.rotation.x = Math.cos(tt * 3) * 0.1;
    J.armF.rotation.z = air ? 0.9 : 0.5 + Math.sin(tt * 1.9) * 0.05 - p * 0.95 + (p <= 0 ? 0 : Math.sin(tt * 30) * 0.02) + roar * 0.6;
    J.rope.visible = air || p > 0.02 || roar > 0; J.rope.position.y = 1.92 + (air ? 0.5 : 0.5 - p * 0.7); J.rope.rotation.z = -t.root.rotation.z;
    J.armB.rotation.z = -0.06 + Math.sin(tt * 2.1) * 0.07 + w * 1.1 - s * 1.2 + roar * 0.9;
    t.body.emissive.add(M.col("#ff4a1e").multiplyScalar(R * (0.07 + Math.sin(tt * 6) * 0.03)));
    if (f.dt > 0 && R > 0.5 && Math.random() < 0.3) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.4, 1 + Math.random() * 2, M.wz(a.z) + 0.4, { vy: 1.4, s: 0.3, col: "#ff7a2a", life: 0.7 });
    if (f.dt > 0 && roar > 0.1) for (let i = 0; i < 3; i++) { const an = Math.random() * TAU; M.dust(M.wx(a.x) + Math.cos(an) * 0.6, 2.4 + Math.random(), M.wz(a.z) + 0.4, { vx: Math.cos(an) * 3, vy: Math.sin(an) * 2, s: 0.4, col: i ? "#ffd24a" : "#ff6a3a", life: 0.6 }); }
    if (down > 0) {                                             // he comes undone: round and round, and the rope with him
      t.yaw = (t.yaw || 0) + spin * f.dt * 22; t.root.rotation.y = t.yaw; t.root.rotation.z = Math.sin(tt * 7) * 0.12 * spin; const k = smooth(clamp((down - 0.5) / 2.4)); t.root.scale.x *= 1 - k * 0.62; t.root.scale.z *= 1 - k * 0.62; t.root.scale.y *= 1 - k * 0.2;
      J.armF.rotation.z = 1.2 * spin; J.armB.rotation.z = 1.2 * spin; J.rope.visible = false;
      if (f.dt > 0 && spin > 0.2) for (let i = 0; i < 4; i++) { const an = Math.random() * TAU; M.dust(M.wx(a.x) + Math.cos(an) * 0.7, 0.5 + Math.random() * 2.6, M.wz(a.z) + 0.2, { vx: -Math.sin(an) * 4, vz: Math.cos(an) * 2, vy: (Math.random() - 0.4) * 2, g: 2, s: 0.34, col: ["#f4ead0", "#e9dcc0", "#ffd86a", "#b98a4a"][i % 4], life: 0.9 }); }
    }
  },
  bluerat(a, t, J, f, M) {
    const r = a.walk * 1.1, k = a.casting ? smooth(Math.min(1, a.cast * 2)) : 0, s = a.strike;
    t.root.position.y = Math.abs(Math.sin(r)) * 0.09 * (1 - k); J.legL.rotation.z = Math.sin(r) * 0.9; J.legR.rotation.z = -Math.sin(r) * 0.9; J.body.rotation.z = -k * 0.14 + s * 0.2; J.body.scale.set(1 + k * 0.1, 1 + k * 0.06, 1 + k * 0.1);
    J.head.rotation.set(Math.sin(r) * 0.06, 0, Math.sin(r * 2) * 0.05 * (1 - k) + k * 0.12 - s * 0.3); J.arm.position.set(0.14 + s * 0.1, 0.44 + k * 0.1, 0.16 - k * 0.1); J.arm.rotation.z = -0.4 + k * 0.4 - s * 0.1; J.beret.rotation.z = 0.1 + Math.sin(f.t * 3 + a.seed) * 0.05;
    if (f.dt > 0 && k > 0.4 && Math.random() < 0.4) { J.arm.getWorldPosition(M.tmp); M.dust(M.tmp.x + a.face * 0.55, M.tmp.y, M.tmp.z, { vx: -a.face * 0.5, vy: (Math.random() - 0.5), s: 0.2, col: "#bfe0ff", life: 0.3 }); }
  },
  archer(a, t, J, f) {
    const q = a.walk, w = a.wind, s = a.strike, mv = Math.abs(a.vx) > 8, hurt = 1 - clamp(a.hp / a.maxHp);
    walkLegs(J, mv ? q : 0, 0.75); t.root.position.y = mv ? Math.abs(Math.sin(q)) * 0.07 : 0; t.root.rotation.z = -hurt * 0.1 - w * 0.1 + s * 0.1; J.body.rotation.y = Math.sin(q) * 0.08;
    const up = Math.max(w, s * 0.8); J.flute.position.set(0.2, 1.0 + up * 0.06, 0.02); J.flute.rotation.z = -0.5 + up * 0.5 + Math.sin(f.t * 2 + a.seed) * 0.03; J.armF.rotation.z = -0.1 + up * 0.36; J.armB.rotation.z = -0.1 + up * 0.36; J.head.rotation.set(0, Math.sin(f.t * 1.3 + a.seed) * 0.1 * (1 - up), -hurt * 0.2 - w * 0.12);
  },
  knight(a, t, J, f, M) {
    const run = Math.abs(a.vx) > 300, mv = Math.abs(a.vx) > 8, q = f.t * (run ? 18 : mv ? 8 : 2.4), w = a.wind, s = a.strike;
    J.wheels.children[0] && (J.wheels.rotation.z = 0); t.root.position.y = mv ? Math.abs(Math.sin(q)) * (run ? 0.08 : 0.04) : 0; t.root.rotation.z = (mv ? Math.sin(q) * 0.05 : 0) + w * 0.26 - (run ? 0.06 : 0);
    J.neck.rotation.z = Math.sin(q + 0.6) * 0.08 + w * 0.2; J.rider.rotation.z = Math.sin(q) * 0.05 - (run ? 0.16 : 0); J.head.rotation.z = Math.sin(q + 1) * 0.05; J.lance.rotation.z = run ? -0.04 : 0.5 + Math.sin(f.t * 1.6 + a.seed) * 0.04 - w * 0.4 - s * 0.4;
    if (f.dt > 0 && run) M.dust(M.wx(a.x) - a.face * 0.6, 0.1, M.wz(a.z) + (Math.random() - 0.5) * 0.4, { vx: -a.face * 1.4, vy: 0.8, g: 2.4, s: 0.3, col: "#a89ab8", life: 0.45 });
  },
};
for (const k of ["swordsman", "archer", "knight"]) CAST["wild" + k] = CAST[k];
Object.assign(CAST, CAST2);
Object.assign(SCALE, SCALE2);
