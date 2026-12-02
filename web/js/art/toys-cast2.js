// LAMPLIT TOYS, the fourth box: how each of them moves, as in toys-cast.js.
import { PI, TAU, smooth, clamp, lerp, hash } from "./kit.js";

const walkLegs = (J, q, k = 0.8) => { J.legL.rotation.z = Math.sin(q) * k; J.legR.rotation.z = -Math.sin(q) * k; };
const rest = (j) => j.userData.rest;
export const SCALE2 = { snowman: 1.04, frog: 1.16, skeleton: 1.02, hedge: 1.02, operaghost: 1.06, baron: 1.22, king: 1.16, maestro: 1.18, mage: 1.12, wildmage: 1.12, cannon: 1.12, wildcannon: 1.12 };
export const GHOSTLY = { operaghost: 0.9, beethoven: 0.82, mozart: 0.84 };
export const CAST2 = {
  snowman(a, t, J, f, M) {
    const q = a.walk, w = a.wind, s = a.strike, tt = f.t;
    if (a.mode === "heap") {
      // three balls and a hat, each rolling about its own business; then one on the other
      a.heapT = (a.heapT || 0) + f.dt;
      const k = a.heapT, up = smooth(clamp((k - 1.15) / 0.6)), fall = smooth(clamp(k / 0.35));
      const roll = (j, x, y, z, r) => { const R = rest(j); j.position.set(lerp(R.x + x * fall, R.x, up), lerp(lerp(R.y, y, fall), R.y, up) + Math.sin(up * PI) * 0.5, lerp(R.z + z * fall, R.z, up)); j.rotation.z = -(Math.sin(k * 4 + r) * 1.6 + k * r) * (1 - up) * fall; };
      roll(J.base, Math.sin(k * 3) * 0.14, 0.38, -0.35, 1); roll(J.mid, -1.3 + Math.sin(k * 3.6 + 1) * 0.16, 0.3, 0.3, 2.4); roll(J.head, 1.05 + Math.sin(k * 4.2) * 0.16, 0.25, -0.5, 3.2); roll(J.hat, -0.2, 0.02, 0.75, 0);
      for (const n of ["armF", "armB", "key"]) roll(J[n], n === "armF" ? -0.6 : n === "armB" ? 0.45 : 0.1, 0.06, n === "armF" ? 0.55 : n === "armB" ? 0.6 : 0.5, 1.5);
      if (f.dt > 0 && up > 0.1 && up < 0.95) for (let i = 0; i < 2; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 0.9, 0.2 + Math.random() * 0.8, M.wz(a.z) + 0.2, { vy: 1 + Math.random(), s: 0.3, col: "#ffffff", life: 0.5 });
      return;
    }
    if (a.heapT) { a.heapT = 0; for (const n of ["base", "mid", "head", "hat", "armF", "armB", "key"]) { J[n].position.copy(rest(J[n])); J[n].rotation.set(0, 0, 0); } }
    // it shuffles: the lowest ball rolls, the others ride
    const hop = Math.abs(Math.sin(q * 0.9));
    J.base.rotation.z = -q * 0.7; t.root.position.y = hop * 0.04; J.mid.position.x = Math.sin(q * 0.9) * 0.05; J.head.position.x = Math.sin(q * 0.9 + 0.6) * 0.07 - w * 0.08 + s * 0.12; J.head.rotation.set(0, Math.sin(tt * 0.9 + a.seed) * 0.16, w * 0.14 - s * 0.2); J.hat.position.x = J.head.position.x; J.hat.position.y = rest(J.hat).y + hop * 0.05 + s * 0.1; J.hat.rotation.z = Math.sin(q * 0.9 + 1) * 0.08 - s * 0.2;
    J.armF.rotation.z = 0.2 + Math.sin(tt * 2 + a.seed) * 0.1 + w * 1.0 - s * 1.3; J.armB.rotation.z = 0.2 - Math.sin(tt * 2 + a.seed) * 0.1 + w * 0.8 - s * 1.0;
  },
  frog(a, t, J, f) {
    const air = a.mode === "hop", tt = f.t, w = a.wind, s = a.strike, k = air ? clamp(a.y / 60) : 0;
    const sq = air ? 1 + k * 0.16 : 1 - Math.max(0, Math.sin(tt * 3 + a.seed)) * 0.05 - w * 0.12;
    J.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); J.body.rotation.z = air ? 0.2 : 0; J.head.rotation.z = (air ? 0.16 : Math.sin(tt * 1.3 + a.seed) * 0.05) + w * 0.14 - s * 0.16; J.head.position.y = rest(J.head).y * (0.6 + 0.4 * sq);
    J.legL.rotation.z = J.legR.rotation.z = air ? -0.9 : 0; J.lamp.rotation.z = Math.sin(tt * 2.2 + a.seed) * 0.08 - (air ? 0.3 : 0) + w * 0.2;
    J.tongue.visible = s > 0.05; J.tongue.scale.set(0.2 + Math.sin(clamp(s) * PI) * 1.3, 1, 1);
  },
  skeleton(a, t, J, f, M) {
    const q = a.walk, tt = f.t, w = a.wind, s = a.strike, k = a.casting ? a.cast : 0, mv = Math.abs(a.vx) > 4, play = a.casting ? 0 : Math.sin(tt * 5 + a.seed);
    walkLegs(J, mv ? q : 0, 0.6); t.root.position.y = mv ? Math.abs(Math.sin(q)) * 0.05 : 0; t.root.rotation.z = Math.sin(tt * 2.5 + a.seed) * 0.05 - k * 0.1 + s * 0.12;
    J.body.rotation.x = Math.sin(tt * 2.5 + a.seed) * 0.06; J.head.rotation.set(0.24 + play * 0.05, Math.sin(tt * 1.3 + a.seed) * 0.12, Math.sin(tt * 2.5) * 0.08 + w * 0.14 - s * 0.2); J.head.position.y = rest(J.head).y + (Math.sin(tt * 7 + a.seed) > 0.96 ? 0.06 : 0);
    J.armF.rotation.set(play * 0.3, 0, k > 0 ? 1.5 * smooth(k * 1.6) : w * 0.9 - s * 1.3); J.armF.position.z = rest(J.armF).z + play * 0.1;
    J.fiddle.rotation.z = Math.sin(tt * 2.5 + a.seed) * 0.06 - k * 0.2;
    if (f.dt > 0 && k > 0.2 && Math.random() < 0.6) { J.armF.getWorldPosition(M.tmp); M.dust(M.tmp.x + a.face * 0.2, M.tmp.y + 0.4, M.tmp.z + (Math.random() - 0.5) * 0.4, { vy: 0.6, s: 0.22, col: Math.random() < 0.5 ? "#ffe6b0" : "#ff9a6a", life: 0.4 }); }
    if (f.dt > 0 && !a.casting && Math.random() < 0.02) M.dust(M.wx(a.x) + a.face * 0.3, a.y * 0.01 + 1.0, M.wz(a.z) + 0.2, { vy: 0.5, vx: a.face * 0.2, s: 0.2, col: "#c9a0ff", life: 1 });
  },
  hedge(a, t, J, f, M) {
    const still = a.mode === "still" || a.mode === "wait", q = f.t * 9 + a.seed, w = a.wind, s = a.strike, mv = !still && Math.abs(a.vx) > 4;
    a.shy = (a.shy || 0) + ((still ? 1 : 0) - (a.shy || 0)) * Math.min(1, f.dt * 12); const k = 1 - a.shy;
    J.feet.position.y = rest(J.feet).y - a.shy * 0.22 + (mv ? Math.max(0, Math.sin(q)) * 0.1 : 0); J.feet2.position.y = rest(J.feet2).y - a.shy * 0.22 + (mv ? Math.max(0, -Math.sin(q)) * 0.1 : 0);
    J.body.position.y = rest(J.body).y - a.shy * 0.16; t.root.position.y = mv ? Math.abs(Math.sin(q)) * 0.06 : 0; t.root.rotation.z = mv ? Math.sin(q) * 0.06 : 0; t.root.rotation.z += (w * 0.1 - s * 0.16) * k;
    J.lids.visible = a.shy > 0.5; J.face.position.y = rest(J.face).y - a.shy * 0.16; J.lids.position.y = rest(J.lids).y - 0.16 * a.shy; J.face.rotation.x = still ? 0 : Math.sin(f.t * 2 + a.seed) * 0.1; J.bird.position.y = rest(J.bird).y - a.shy * 0.16 + (mv ? Math.abs(Math.sin(q)) * 0.05 : 0);
    for (const [n, d] of [["armF", 1], ["armB", -1]]) { J[n].scale.setScalar(0.12 + 0.88 * k); J[n].rotation.z = (mv ? Math.sin(q) * 0.3 * d : 0) + w * 0.9 - s * 1.2; J[n].rotation.y = -0.2 * d; }
    if (f.dt > 0 && mv && Math.random() < 0.2) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 0.6, 0.1 + Math.random() * 1.2, M.wz(a.z) + 0.3, { vy: 0.2, vx: -a.face * 0.5, g: 1, s: 0.18, col: "#58b56a", life: 0.6 });
  },
  operaghost(a, t, J, f, M) {
    const tt = f.t + a.seed, w = a.wind, s = a.strike;
    a.faint = (a.faint || 0) + ((a.mode === "gone" ? 1 : 0) - (a.faint || 0)) * Math.min(1, f.dt * 9);
    t.alpha = 1 - a.faint * 0.9; t.root.position.y = Math.sin(tt * 2.1) * 0.05; t.root.rotation.z = clamp(-a.vx * 0.0016 * (a.face || 1), -0.2, 0.2) + Math.sin(tt * 1.6) * 0.04;
    J.tail.rotation.z = Math.sin(tt * 3) * 0.1; J.tail.scale.set(1, 1 + Math.sin(tt * 4) * 0.06, 1); J.coat.rotation.x = Math.sin(tt * 2) * 0.04;
    J.head.rotation.set(Math.sin(tt * 1.4) * 0.08, Math.sin(tt * 0.9) * 0.16, w * 0.16 - s * 0.24); J.hat.position.y = rest(J.hat).y + Math.sin(tt * 3.1) * 0.02 + s * 0.18 + a.faint * 0.2; J.hat.rotation.z = Math.sin(tt * 1.4) * 0.06;
    J.armF.rotation.z = Math.sin(tt * 2.4) * 0.1 + w * 1.0 - s * 1.3; J.armB.rotation.z = Math.sin(tt * 2.1 + 1) * 0.12 + w * 0.9 - s * 1.1;
    if (f.dt > 0 && a.faint > 0.1 && a.faint < 0.9) for (let i = 0; i < 2; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 0.7, a.y * 0.01 + Math.random() * 1.3, M.wz(a.z) + 0.2, { vy: 0.5, s: 0.26, col: "#c9b8ff", life: 0.6 });
  },
  baron(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, R = a.rage, rearing = B && B.rearT >= 0, end = a.dead >= 0 ? a.dead : 0, run = end ? Math.max(0, 1 - end / 1.8) : 1;
    a.spin = (a.spin || 0) + f.dt * (2.4 + R * 2) * run; J.disc.rotation.y = a.spin; J.roof.rotation.y = -a.spin * 1.2;
    const gal = end ? Math.sin(tt * 5) * run : Math.sin(tt * (7 + R * 3)), ride = 0.12 * gal;
    for (const n of ["horse", "legs", "neck", "rider", "head", "lance", "arm", "key"]) J[n].position.y = rest(J[n]).y + ride;
    J.horse.rotation.z = gal * 0.06 + (rearing ? 0.3 : 0); J.legs.rotation.z = -gal * 0.18 + (rearing ? 0.3 : 0); J.neck.rotation.z = -gal * 0.1 + (rearing ? 0.4 : 0); J.rider.rotation.z = -gal * 0.08 + (rearing ? 0.2 : 0);
    J.head.rotation.set(Math.sin(tt * 2) * 0.1, Math.sin(tt * 1.1) * 0.3, -gal * 0.06); J.lance.rotation.z = 0.2 + gal * 0.06 - p * 0.3; J.arm.rotation.z = 0.2 + p * 1.6 + Math.sin(tt * 12) * 0.1 * p;
    t.root.rotation.z = Math.sin(tt * 1.7) * 0.02;
    t.body.emissive.add(M.col("#ff3a7a").multiplyScalar(R * (0.06 + Math.sin(tt * 6) * 0.03)));
    if (f.dt > 0 && !end && Math.random() < 0.6) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.6, 0.14, M.wz(a.z) + (Math.random() - 0.5) * 0.8, { vx: -Math.sign(a.vx) * 1.2, vy: 0.6 + Math.random(), g: 2, s: 0.32, col: Math.random() < 0.4 ? "#ffd27a" : "#a89ab8", life: 0.5 });
    if (f.dt > 0 && R > 0.5 && Math.random() < 0.4) { const an = Math.random() * TAU; M.dust(M.wx(a.x) + Math.cos(an) * 1.1, 4.0, M.wz(a.z) + Math.sin(an) * 0.6, { vy: 1, s: 0.3, col: ["#ff8fc0", "#ffd27a", "#8fe0ff"][Math.floor(Math.random() * 3)], life: 0.7 }); }
    if (end) {                                                  // for the first time in his life it stands still. He does not
      J.head.rotation.y = Math.sin(end * 9) * Math.max(0, 1 - end / 3); const off = smooth(clamp((end - 1.8) / 0.9));
      for (const n of ["rider", "head", "lance", "arm"]) { J[n].position.z = rest(J[n]).z + off * 1.0; J[n].position.y = lerp(rest(J[n]).y, rest(J[n]).y - 0.9, off); J[n].rotation.x = off * 1.0; }
      if (f.dt > 0 && end > 1.2) for (let i = 0; i < 2; i++) { const an = tt * 5 + i * PI; M.dust(M.wx(a.x) + Math.cos(an) * 0.5, 3.2 - off, M.wz(a.z) + Math.sin(an) * 0.3 + off, { s: 0.3, col: "#ffd86a", life: 0.2 }); }
    }
  },
  king(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, R = a.rage, air = a.y > 4, enter = B && B.state === "enter", up = enter ? smooth(B.up || 0) : 1, mark = B && B.mark && !air ? 1 - clamp(B.mark.t / 1) : 0, end = a.dead >= 0 ? a.dead : 0, straw = B && B.doing === "straw" ? p : 0, crows = B && B.doing === "crows" ? p : 0;
    t.root.scale.multiplyScalar(enter ? 0.52 + 0.48 * up : 1); t.root.position.y = enter ? -0.5 * (1 - up) + Math.sin(up * PI) * 0.5 : 0;
    t.root.scale.y *= 1 - mark * 0.22 + (air ? 0.06 : 0);
    const sway = Math.sin(tt * (1.7 + R)) * (0.05 + R * 0.03); t.root.rotation.z = sway + (air ? -0.1 : 0);
    J.coat.rotation.x = Math.sin(tt * 1.7) * 0.04; J.cape.rotation.z = -0.1 - (air ? 0.7 : 0) + Math.sin(tt * 2.2) * 0.08;
    J.armF.rotation.set(Math.sin(tt * 1.6) * 0.14 - crows * 1.1 - (air ? 0.7 : 0), straw * 1.5, 0); J.armB.rotation.set(-Math.sin(tt * 1.6 + 0.5) * 0.14 + crows * 1.1 + (air ? 0.7 : 0), -straw * 0.4, 0);
    if (straw > 0) t.yaw += Math.sin(straw * 3) * 0.02;
    J.head.visible = R < 0.5; J.pumpkin.visible = !J.head.visible; for (const n of ["head", "pumpkin"]) J[n].rotation.set(Math.sin(tt * 1.3) * 0.12, Math.sin(tt * 0.8) * 0.22, crows * 0.3 - straw * 0.2);
    J.crown.rotation.z = Math.sin(tt * 2.6) * 0.06; J.crown.position.y = rest(J.crown).y + (air ? 0.16 : 0) + Math.abs(Math.sin(tt * 2.6)) * 0.02 + mark * -0.1;
    t.body.emissive.add(M.col("#ff6a1e").multiplyScalar(R * (0.08 + Math.sin(tt * 6) * 0.04)));
    if (f.dt > 0 && enter && up > 0.02 && up < 0.98) for (let i = 0; i < 3; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.4, 0.1, M.wz(a.z) + 0.3, { vy: 2 + Math.random() * 2, vx: (Math.random() - 0.5) * 2, g: 5, s: 0.4, col: i ? "#6b4a30" : "#f0c84e", life: 0.7 });
    if (f.dt > 0 && (crows > 0.1 || R > 0.5) && Math.random() < 0.3) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.8, a.y * 0.01 + 1 + Math.random() * 2, M.wz(a.z) + 0.4, { vy: -0.3, vx: (Math.random() - 0.5), g: 0.6, s: 0.26, col: Math.random() < 0.5 ? "#f0c84e" : "#ff8a2a", life: 1 });
    if (end) {                                                  // his crows carry him off, a piece at a time
      const u = (d) => smooth(clamp((end - d) / 1.3)); J.crown.position.y = rest(J.crown).y + u(0.3) * 5; J.crown.position.x = rest(J.crown).x + u(0.3) * 1.2; J.pumpkin.position.y = rest(J.pumpkin).y + u(0.9) * 5.4; J.pumpkin.position.x = rest(J.pumpkin).x - u(0.9); J.cape.position.y = rest(J.cape).y + u(1.3) * 5; J.coat.rotation.z = Math.sin(end * 8) * 0.08 * (1 - u(1.5));
      J.armF.rotation.x = -1.0 + Math.sin(end * 12) * 0.3; J.armB.rotation.x = 1.0 - Math.sin(end * 12) * 0.3;
      if (f.dt > 0) for (let i = 0; i < 3; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 2.4, 1 + Math.random() * 3, M.wz(a.z) + 0.3, { vx: (Math.random() - 0.5) * 2, vy: 1.4, s: 0.34, col: ["#2b2f64", "#f0c84e", "#3a4080"][i], life: 0.9 });
    }
  },
  mage(a, t, J, f, M) {
    const q = a.walk, w = a.wind, s = a.strike, mv = Math.abs(a.vx) > 8, hurt = 1 - clamp(a.hp / a.maxHp);
    J.legL.position.y = 0.1 + (mv ? Math.max(0, Math.sin(q)) * 0.06 : 0); J.legR.position.y = 0.1 + (mv ? Math.max(0, -Math.sin(q)) * 0.06 : 0); t.root.position.y = mv ? Math.abs(Math.sin(q)) * 0.05 : 0; t.root.rotation.z = -hurt * 0.1 - w * 0.08 + s * 0.12;
    J.armF.rotation.z = Math.sin(f.t * 2 + a.seed) * 0.06 + w * 1.0 - s * 0.9; J.armB.rotation.z = w * 0.7 - s * 0.4; J.head.rotation.set(0, Math.sin(f.t * 1.1 + a.seed) * 0.1, -hurt * 0.2 - w * 0.1); J.body.rotation.x = Math.sin(q) * 0.05;
    if (f.dt > 0 && w > 0.2) { const an = Math.random() * TAU; M.dust(M.wx(a.x) + a.face * 0.3 + Math.cos(an) * 0.4, 1.1 + Math.sin(an) * 0.4, M.wz(a.z) + 0.2, { vx: -Math.cos(an) * 1.2, vy: -Math.sin(an) * 1.2, s: 0.24, col: "#8ff0ff", life: 0.35 }); }
  },
  cannon(a, t, J, f, M) {
    const mv = Math.abs(a.vx) > 4, w = a.wind, s = a.strike; a.roll2 = (a.roll2 || 0) + a.vx * a.face * f.dt * 0.03;
    J.wheelF.rotation.z = J.wheelB.rotation.z = -a.roll2; t.root.position.y = mv ? Math.abs(Math.sin(f.t * 14)) * 0.02 : 0; t.root.position.x -= s * a.face * 0.14;
    J.barrel.rotation.z = 0.1 + w * 0.34 + s * 0.1; J.barrel.scale.x = 1 - w * 0.1 + s * 0.16; J.man.rotation.z = (mv ? Math.sin(f.t * 8) * 0.06 : 0) - w * 0.2 + s * 0.3; J.man.position.y = mv ? Math.abs(Math.sin(f.t * 8)) * 0.05 : 0;
    if (f.dt > 0 && w > 0.1) M.dust(M.wx(a.x) - a.face * 0.35, 0.85, M.wz(a.z) + 0.1, { vy: 0.8, vx: (Math.random() - 0.5), s: 0.2, col: "#ffb03a", life: 0.3 });
  },
  maestro(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, R = a.rage, enter = B && B.state === "enter", end = a.dead >= 0 ? a.dead : 0;
    const hover = Math.sin(tt * 2.2) * 0.08 + (enter ? Math.sin((B.t / 4.2) * PI) * 0.8 : 0);
    t.root.position.y += hover;
    t.root.rotation.z = Math.sin(tt * 1.6) * 0.04;
    J.cape.rotation.z = -0.14 + Math.sin(tt * 2.6) * 0.1;
    J.halo.rotation.y = tt * (1.4 + R * 1.4);
    J.halo.position.y = rest(J.halo).y + Math.sin(tt * 3) * 0.06;
    J.armF.rotation.z = Math.sin(tt * (4.2 + R * 2.2)) * 0.35 + p * 0.9;
    J.armB.rotation.z = Math.cos(tt * (3.6 + R * 1.8)) * 0.25 - p * 0.4;
    J.head.rotation.set(Math.sin(tt * 1.4) * 0.09, Math.sin(tt * 0.9) * 0.2, Math.sin(tt * 2.1) * 0.08);
    t.body.emissive.add(M.col("#6a4ac8").multiplyScalar(R * (0.08 + Math.sin(tt * 5) * 0.04)));
    if (f.dt > 0 && Math.random() < (R > 0.5 ? 0.36 : 0.16)) {
      M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.4, 0.8 + Math.random() * 2.4, M.wz(a.z) + 0.3, { vy: 0.7, s: 0.28, col: Math.random() < 0.5 ? "#ffe88a" : "#b8a8ff", life: 0.7 });
    }
    if (end) {
      J.halo.position.y = rest(J.halo).y + end * 1.8;
      J.coat.rotation.z = Math.sin(end * 10) * 0.1;
    }
  },
};
for (const k of ["mage", "cannon"]) CAST2["wild" + k] = CAST2[k];
