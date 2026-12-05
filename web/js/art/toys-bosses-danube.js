// LAMPLIT TOYS, the bosses down the Danube: the Toll Knight of Aggstein (level 110) and the Lake Serpent of the Lake
// Castle (level 120), made and moved as in toys-bosses.js (looking along +x, standing on y = 0, one unit = 100 of the
// game's); and what they send: the Knight's coins and his striped toll bar, the Serpent's wakes, its painted fish and
// its coils coming up through the planks. Their rules are in bosses/tollknight.js and bosses/serpent.js; the
// warnings on the ground are drawn with every boss's (toys-bosses-things.js).
import { TAU, PI, smooth, clamp } from "./kit.js";
import { T, Solid, weld, toon, outline } from "./toys-kit.js";
import { WHITE, BLACK, GOLD } from "./toys-figures.js";

const rest = (j) => j.userData.rest;
const TIN = "#c4c8d8", TIN2 = "#9ea4ba", TIN3 = "#e2e6f2", RED = "#c8323a", RIVET = "#6e7490";
const GREEN = "#2f9a5c", GREEN2 = "#1f6a40", BELLY = "#e8d08a", WOODEN = "#7a4a2a";
const wheel = (s, r, w, col, spokes = 6) => { s.cyl(col, [0, 0, -w / 2], [0, 0, w / 2], r, r, { seg: 18 }); s.ring(RIVET, 0, 0, w / 2 + 0.005, r * 0.92, 0.02); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * TAU; s.box(RIVET, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, w / 2 + 0.01, r * 0.9, 0.035, 0.02, { r: [0, 0, a] }); } s.ball(GOLD, 0, 0, w / 2 + 0.02, 0.05); };

export const PLANS7 = {
  /* ------------------------------------------------------------------------------------- the Toll Knight -- */
  // a robber knight of painted tin on a tin horse that rolls on four wheels: a great helm with a visor and a red plume,
  // a tabard striped like his toll bar, a long lance with a pennant, a shield with a coin on it, a purse at his belt
  tollknight: {
    w1: { at: [0.55, 0.2, 0.3], make(s) { wheel(s, 0.2, 0.08, TIN2); } },
    w2: { at: [-0.55, 0.2, 0.3], make(s) { wheel(s, 0.2, 0.08, TIN2); } },
    w3: { at: [0.55, 0.2, -0.3], make(s) { wheel(s, 0.2, 0.08, TIN2); } },
    w4: { at: [-0.55, 0.2, -0.3], make(s) { wheel(s, 0.2, 0.08, TIN2); } },
    horse: { at: [0, 0.34, 0], make(s) {
      s.box(TIN2, 0, 0.02, 0, 1.4, 0.06, 0.56);                                           // the board it rolls on
      for (const [x, z] of [[0.45, 0.16], [0.45, -0.16], [-0.45, 0.16], [-0.45, -0.16]]) s.cyl(TIN, [x, 0.05, z], [x * 0.9, 0.5, z], 0.06, 0.07, { seg: 8 });
      s.pill(TIN, [-0.5, 0.66, 0], [0.5, 0.66, 0], 0.27);                                // its barrel of a body
      s.pill(TIN, [0.5, 0.74, 0], [0.82, 1.18, 0], 0.15);                                 // neck
      s.pill(TIN, [0.8, 1.22, 0], [1.12, 1.1, 0], 0.13);                                  // head
      s.ball(TIN3, 1.14, 1.08, 0, [0.09, 0.08, 0.1]); for (const k of [-1, 1]) { s.cone(TIN, [0.82, 1.34, 0.07 * k], [0.78, 1.5, 0.08 * k], 0.04, { seg: 6 }); s.ball(BLACK, 0.96, 1.26, 0.1 * k, 0.03); s.ball(WHITE, 0.975, 1.27, 0.115 * k, 0.01); }
      for (let i = 0; i < 6; i++) s.box(RED, 0.56 + i * 0.05, 0.86 + i * 0.07, 0, 0.06, 0.12, 0.05, { r: [0, 0, -0.6] });     // a red mane
      s.tube(RED, [[-0.72, 0.7, 0], [-0.9, 0.6, 0], [-0.96, 0.36, 0]], 0.05, { seg: 8 });
      // the caparison: the toll bar's stripes, hanging either side, a gold edge
      for (const k of [-1, 1]) { for (let i = 0; i < 7; i++) s.box(i % 2 ? WHITE : RED, -0.42 + i * 0.14, 0.52, 0.28 * k, 0.14, 0.34, 0.02); s.box(GOLD, 0, 0.35, 0.285 * k, 1.0, 0.03, 0.02); }
      s.box("#5a2a2a", -0.06, 0.94, 0, 0.42, 0.06, 0.46); s.box(GOLD, -0.06, 0.97, 0, 0.44, 0.02, 0.48);     // saddle
      for (let i = 0; i < 8; i++) s.ball(RIVET, -0.4 + i * 0.11, 0.9, 0.0, 0.018);
    } },
    body: { at: [-0.06, 1.3, 0], make(s) {
      s.lathe(TIN, [[0.001, 0], [0.3, 0], [0.32, 0.18], [0.36, 0.52], [0.32, 0.72], [0.2, 0.8], [0.001, 0.82]], { seg: 20 });
      for (let i = 0; i < 6; i++) s.box(i % 2 ? WHITE : RED, 0.3, 0.12 + i * 0.1, 0, 0.04, 0.1, 0.42);           // the tabard, striped
      s.ring("#5a3a2a", 0, 0.12, 0, 0.31, 0.03, { r: [PI / 2, 0, 0] }); s.ball(GOLD, 0.3, 0.12, 0, 0.04);
      s.ball("#8a5a2a", 0.18, 0.02, 0.26, [0.09, 0.11, 0.08]); s.ball(GOLD, 0.22, 0.12, 0.27, 0.025);       // the purse
      for (const k of [-1, 1]) { s.ball(TIN3, 0, 0.74, 0.34 * k, [0.17, 0.12, 0.15]); s.ring(RIVET, 0, 0.7, 0.34 * k, 0.15, 0.015, { r: [0, 0, 0] }); }
      for (const k of [-1, 1]) s.pill(TIN, [0.04, -0.1, 0.18 * k], [0.36, -0.36, 0.34 * k], 0.07);           // his legs astride
    } },
    head: { at: [-0.04, 2.14, 0], make(s) {
      s.cyl(TIN, [0, 0, 0], [0, 0.44, 0], 0.22, 0.24, { seg: 18 }); s.cyl(TIN3, [0, 0.44, 0], [0, 0.48, 0], 0.22, 0.22, { seg: 18 });
      s.box(RIVET, 0.2, 0.22, 0, 0.06, 0.48, 0.05);
      for (let i = 0; i < 7; i++) s.ball(i % 2 ? "#ff5a5a" : RED, -0.06 - i * 0.05, 0.56 + Math.sin(i * 0.5) * 0.12, 0, [0.08, 0.05, 0.05]);    // the plume
      s.ball("#ffe08a", 0.2, 0.28, 0.07, 0.03, { glow: true }); s.ball("#ffe08a", 0.2, 0.28, -0.07, 0.03, { glow: true });
    } },
    visor: { at: [0.2, 0.3, 0], parent: "head", make(s) {
      s.box(TIN3, 0.03, -0.02, 0, 0.05, 0.22, 0.4); s.box(BLACK, 0.06, 0.0, 0, 0.012, 0.035, 0.32);
      for (let i = 0; i < 4; i++) s.ball(BLACK, 0.06, -0.08, -0.12 + i * 0.08, 0.012);
    } },
    // the lance under his arm, its pennant; down for a charge
    armF: { at: [0.02, 1.98, 0.36], make(s) {
      s.pill(TIN, [0, 0, 0], [0.24, -0.26, 0.04], 0.07); s.ball(TIN3, 0.26, -0.3, 0.04, 0.08);
      s.cyl(WOODEN, [-0.7, -0.3, 0.06], [1.2, -0.3, 0.06], 0.04, 0.05, { seg: 8 }); s.cone(TIN3, [1.2, -0.3, 0.06], [2.2, -0.3, 0.06], 0.1, { seg: 10 }); s.cone(TIN, [0.05, -0.3, 0.06], [-0.2, -0.3, 0.06], 0.12, { seg: 10 });
      for (let i = 0; i < 4; i++) s.box(i % 2 ? WHITE : RED, 1.6 + i * 0.1, -0.18, 0.06, 0.1, 0.14, 0.01);
    } },
    // the toll hand: up with three fingers for the toll; a shield on the arm with a gold coin on it
    armB: { at: [0.02, 1.98, -0.36], make(s) {
      s.pill(TIN, [0, 0, 0], [0.28, -0.1, -0.06], 0.07); s.ball(TIN3, 0.36, -0.1, -0.06, [0.08, 0.08, 0.07]);
      for (let i = 0; i < 3; i++) s.pill(TIN3, [0.38, -0.06, -0.1 + i * 0.04], [0.48, 0.08, -0.1 + i * 0.04], 0.018);
      s.lathe(RED, [[0.001, 0], [0.3, 0], [0.28, 0.06], [0.001, 0.08]], { p: [0.06, -0.28, -0.14], r: [PI / 2, 0, 0], s: [1, 1, 1.3] });
      s.cyl(GOLD, [0.06, -0.28, -0.2], [0.06, -0.28, -0.22], 0.12, 0.12, { seg: 16 }); s.ring("#c9962c", 0.06, -0.28, -0.225, 0.09, 0.015);
    } },
  },

  /* ------------------------------------------------------------------------------------ the Lake Serpent -- */
  // a wooden serpent built like a paddle steamer: a long green hull with a gold rail, a funnel with a red band, a paddle
  // wheel in its housing on either side, its neck rising from the bow to a carved head with lamp eyes, its tail behind
  serpent: {
    hull: { at: [0, 0.12, 0], make(s) {
      s.lathe(GREEN, [[0.001, -0.1], [0.24, -0.06], [0.42, 0.1], [0.5, 0.32], [0.5, 0.46], [0.001, 0.46]], { s: [3.2, 1, 1.1], seg: 26 });
      s.ring(GOLD, 0, 0.46, 0, 0.5, 0.03, { r: [PI / 2, 0, 0], s: [3.2, 1.1, 1] }); s.ring(BELLY, 0, 0.12, 0, 0.44, 0.04, { r: [PI / 2, 0, 0], s: [3.2, 1.1, 1] });
      for (let i = 0; i < 9; i++) { const x = -1.2 + i * 0.3; for (const k of [-1, 1]) s.ball(i % 2 ? GREEN2 : "#3fb06a", x, 0.28, 0.5 * k * Math.sqrt(Math.max(0.05, 1 - (x / 1.6) ** 2)), [0.1, 0.08, 0.03]); }   // painted scales
      s.box("#8a6a48", -0.1, 0.48, 0, 2.2, 0.04, 0.72);                                    // the deck
      for (let i = 0; i < 6; i++) s.box("#6a4a30", -1.1 + i * 0.42, 0.51, 0, 0.03, 0.02, 0.72);
      // the funnel, the whistle
      s.cyl("#1c1a24", [-0.4, 0.5, 0], [-0.4, 1.5, 0], 0.17, 0.2, { seg: 14 }); s.cyl(RED, [-0.4, 1.22, 0], [-0.4, 1.36, 0], 0.18, 0.18, { seg: 14 }); s.ring(GOLD, -0.4, 1.5, 0, 0.18, 0.03, { r: [PI / 2, 0, 0] });
      s.cyl(GOLD, [-0.1, 0.5, 0], [-0.1, 1.0, 0], 0.03, 0.03, { seg: 6 }); s.cone(GOLD, [-0.1, 1.0, 0], [-0.1, 1.14, 0], 0.05, { seg: 8 });
      // the paddle-wheel housings, half drums with a sunburst painted on
      for (const k of [-1, 1]) { s.add(new T.CylinderGeometry(0.56, 0.56, 0.2, 20, 1, false, 0, PI), WOODEN, { p: [-0.2, 0.46, 0.62 * k], r: [PI / 2, PI / 2, 0] }); s.add(new T.CircleGeometry(0.4, 16, 0, PI), GOLD, { p: [-0.2, 0.47, 0.725 * k], r: [0, k < 0 ? PI : 0, 0] }); }
      // lamps along the rail, a little flag at the stern
      for (const x of [-1.2, 0.5, 1.1]) s.ball("#ffe08a", x, 0.62, 0.4, 0.05, { glow: true });
      s.cyl(BLACK, [-1.5, 0.46, 0], [-1.5, 1.0, 0], 0.015, 0.015, { seg: 4 }); s.box(RED, -1.38, 0.92, 0, 0.22, 0.12, 0.01);
      // humps of it behind, in the water
      for (const [x, r] of [[-2.2, 0.36], [-2.9, 0.28]]) s.add(new T.TorusGeometry(r, 0.13, 8, 16, PI), GREEN, { p: [x, 0.0, 0] });
    } },
    wheelF: { at: [-0.2, 0.58, 0.74], make(s) { s.ring(WOODEN, 0, 0, 0, 0.46, 0.03); s.ring(WOODEN, 0, 0, 0, 0.2, 0.025); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; s.box(WOODEN, Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0, 0.48, 0.03, 0.03, { r: [0, 0, a] }); s.box(i % 2 ? RED : "#e8d08a", Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0, 0.05, 0.14, 0.12, { r: [0, 0, a] }); } s.ball(GOLD, 0, 0, 0.04, 0.06); } },
    wheelB: { at: [-0.2, 0.58, -0.74], make(s) { s.ring(WOODEN, 0, 0, 0, 0.46, 0.03); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; s.box(WOODEN, Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0, 0.48, 0.03, 0.03, { r: [0, 0, a] }); s.box(i % 2 ? RED : "#e8d08a", Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0, 0.05, 0.14, 0.12, { r: [0, 0, a] }); } } },
    neck: { at: [1.3, 0.5, 0], make(s) {
      const P = [[0, 0, 0], [0.3, 0.5, 0], [0.24, 1.1, 0], [0.4, 1.6, 0]];
      s.tube(GREEN, P, 0.2, { seg: 20 }); s.tube(BELLY, P.map(([x, y, z]) => [x + 0.08, y, z]), 0.15, { seg: 20 });
      for (let i = 0; i < 7; i++) s.cone(GOLD, [0.02 + Math.sin(i) * 0.04, 0.2 + i * 0.22, 0], [-0.14, 0.32 + i * 0.22, 0], 0.06, { seg: 4 });   // a crest of gold fins
    } },
    head: { at: [1.72, 2.12, 0], make(s) {
      s.box(GREEN, 0.1, 0.06, 0, 0.5, 0.3, 0.36); s.box(GREEN, 0.42, 0.04, 0, 0.36, 0.18, 0.28);          // a carved head, a long snout
      s.box(BELLY, 0.44, -0.06, 0, 0.34, 0.04, 0.26);
      for (const k of [-1, 1]) { s.ball("#ffe08a", 0.24, 0.18, 0.17 * k, 0.07, { glow: true }); s.ball(BLACK, 0.29, 0.18, 0.2 * k, 0.03); s.cone(GOLD, [0.0, 0.2, 0.12 * k], [-0.3, 0.42, 0.2 * k], 0.06, { seg: 5 }); s.ball(RED, 0.6, 0.1, 0.1 * k, 0.03); }
      for (let i = 0; i < 4; i++) s.cone(WHITE, [0.3 + i * 0.08, -0.04, 0.12], [0.3 + i * 0.08, -0.12, 0.12], 0.02, { seg: 4 });
    } },
    jaw: { at: [0.2, -0.1, 0], parent: "head", make(s) { s.box(GREEN2, 0.2, -0.04, 0, 0.5, 0.08, 0.26); for (let i = 0; i < 4; i++) s.cone(WHITE, [0.12 + i * 0.09, 0.0, 0.1], [0.12 + i * 0.09, 0.08, 0.1], 0.02, { seg: 4 }); } },
    tail: { at: [-1.55, 0.3, 0], make(s) { s.tube(GREEN, [[0, 0, 0], [-0.4, 0.1, 0], [-0.7, 0.5, 0], [-0.8, 0.9, 0]], 0.12, { seg: 14 }); s.cone(GOLD, [-0.8, 0.9, 0], [-0.84, 1.3, 0], 0.18, { seg: 4 }); } },
  },
};

export const SCALE7 = { tollknight: 1.35, serpent: 1.15 };
export const GHOSTLY7 = {};
export const TURN7 = { serpent: 0.62 };

const tintBy = (t, M, col, k) => t.body.emissive.add(M.col(col).multiplyScalar(k));
function open(a, t, f, M) {
  const B = a.boss;
  if (!B || !(B.take > 1) || a.dead >= 0) return;
  t.edge.uniforms.col.value.set("#ffd86a"); t.edge.uniforms.w.value = 0.075 + Math.sin(f.t * 9) * 0.02;
  tintBy(t, M, "#ffcf5a", 0.08 + Math.sin(f.t * 9) * 0.04);
  if (f.dt > 0 && Math.random() < 0.5) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.8, 0.4 + Math.random() * a.tall * 0.01, M.wz(a.z) + 0.4, { vy: 1.2, s: 0.3, col: Math.random() < 0.5 ? "#ffd86a" : "#fff3c0", life: 0.7 });
}

export const CAST7 = {
  tollknight(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, end = a.dead >= 0 ? a.dead : 0, doing = B && B.doing, fast = Math.abs(a.vx) > 300, mv = Math.abs(a.vx) > 20;
    const count = !!(B && B.counting > 0), aim = doing === "lance" ? (fast ? 1 : clamp(1 - (B.pull || 0) / 1.2, 0.3, 1)) : 0, toll = doing === "toll" && !count ? 1 : 0;
    a.roll = (a.roll || 0) + f.dt * a.vx * 0.02 * Math.sign(a.face || 1);
    for (const w of ["w1", "w2", "w3", "w4"]) J[w].rotation.z = -a.roll;
    t.root.position.y = fast ? Math.abs(Math.sin(tt * 18)) * 0.04 : 0;
    J.horse.rotation.z = (fast ? -0.06 : 0) + Math.sin(tt * (mv ? 6 : 1.5)) * (mv ? 0.03 : 0.012);
    J.body.rotation.z = (fast ? -0.14 : 0) - aim * 0.06 + Math.sin(tt * 1.3) * 0.02;
    J.head.rotation.set(Math.sin(tt * 0.9) * 0.05, (count ? Math.sin(tt * 6) * 0.25 : Math.sin(tt * 0.6) * 0.15), count ? -0.25 : 0);
    // the visor: up while he counts his toll
    a.visK = (a.visK || 0) + ((count ? 1 : 0) - (a.visK || 0)) * Math.min(1, f.dt * 6);
    J.visor.rotation.z = a.visK * 1.5; J.visor.position.y = rest(J.visor).y + a.visK * 0.08;
    // the lance: up and resting, lowered to charge
    J.armF.rotation.set(0, 0, 0.95 * (1 - aim) + Math.sin(tt * 1.1) * 0.03 * (1 - aim));
    // three fingers for the toll; the shield up while he rides
    J.armB.rotation.set(0, 0, toll ? 1.1 + Math.sin(tt * 4) * 0.08 : fast ? 0.3 : count ? 0.6 + Math.sin(tt * 8) * 0.15 : 0.1);
    if (B) tintBy(t, M, "#ff6a5a", a.rage * (0.05 + Math.sin(tt * 5) * 0.03));
    if (f.dt > 0 && fast) for (let i = 0; i < 2; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.6, 0.1, M.wz(a.z) + (Math.random() - 0.5) * 0.6, { vx: -Math.sign(a.vx) * 2, vy: 0.5, s: 0.4, col: Math.random() < 0.5 ? "#9a8a7a" : "#c8b8a0", life: 0.6, drag: 0.6 });
    if (f.dt > 0 && count && Math.random() < 0.4) { J.armB.getWorldPosition(M.tmp); M.dust(M.tmp.x, M.tmp.y + 0.3, M.tmp.z + 0.2, { vy: 1, s: 0.24, col: "#ffd86a", life: 0.5 }); }
    open(a, t, f, M);
    if (end) {                                                // his visor rattles shut: he topples off, the horse rolls away
      const k = smooth(clamp(end / 2.2));
      J.body.rotation.z = k * 1.3; J.body.position.y = rest(J.body).y - k * 0.9; J.head.position.y = rest(J.head).y - k * 1.6; J.head.position.x = rest(J.head).x - k * 0.8; J.head.rotation.z = k * 2.4;
      J.armF.position.y = rest(J.armF).y - k * 1.5; J.armB.position.y = rest(J.armB).y - k * 1.5; J.horse.rotation.z = -k * 0.2;
    }
  },
  serpent(a, t, J, f, M) {
    const B = a.boss, tt = f.t, p = a.pull || 0, end = a.dead >= 0 ? a.dead : 0, doing = B && B.doing;
    const steam = !!(B && B.steaming > 0), dive = !!(B && B.diving), churn = doing === "wake" ? 1 : 0, spit = doing === "fish" ? p : 0;
    a.diveK = (a.diveK || 0) + ((dive ? 1 : 0) - (a.diveK || 0)) * Math.min(1, f.dt * 3);
    a.spin = (a.spin || 0) + f.dt * (steam ? 0.4 : churn ? 9 : 2.2 + Math.abs(a.vx) * 0.01);
    J.wheelF.rotation.z = -a.spin; J.wheelB.rotation.z = -a.spin;
    t.root.position.y = Math.sin(tt * 1.2) * 0.06 - a.diveK * 2.6;
    t.root.rotation.z = Math.sin(tt * 0.9) * 0.03 - a.diveK * 0.2;
    J.neck.rotation.z = Math.sin(tt * 1.1) * 0.06 + (steam ? 0.15 : 0) - spit * 0.12;
    J.head.rotation.set(Math.sin(tt * 1.3) * 0.08, Math.sin(tt * 0.7) * 0.2, (steam ? 0.35 : 0) - spit * 0.2 + Math.sin(tt * 1.6) * 0.05);
    J.head.position.y = rest(J.head).y + Math.sin(tt * 1.1) * 0.08 + (steam ? 0.2 : 0);
    J.jaw.rotation.z = -(spit * 0.7 + (steam ? 0.5 + Math.sin(tt * 20) * 0.1 : 0) + Math.max(0, Math.sin(tt * 0.8)) * 0.08);
    J.tail.rotation.z = Math.sin(tt * 2) * 0.2;
    if (B) tintBy(t, M, "#5affb0", a.rage * (0.05 + Math.sin(tt * 5) * 0.03));
    const sc = 0.01 * (t.root.scale.x || 1) * 100;
    if (f.dt > 0) {
      const fx = M.wx(a.x) - 0.4 * sc * (a.face || -1) * -1, n = steam ? 4 : Math.random() < 0.3 ? 1 : 0;
      for (let i = 0; i < n; i++) M.dust(fx + (Math.random() - 0.5) * 0.3, 1.8 * sc + t.root.position.y, M.wz(a.z), { vy: steam ? 2.4 : 0.9, vx: (Math.random() - 0.5) * 0.6, s: steam ? 0.7 : 0.45, col: steam ? "#ffffff" : "#c8c8d8", life: steam ? 1.2 : 1.0, drag: 0.5 });
      if (churn || Math.random() < 0.25) for (let i = 0; i < (churn ? 3 : 1); i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 1.4, 0.1, M.wz(a.z) + (Math.random() < 0.5 ? 0.9 : -0.9), { vy: 1.2, vx: (Math.random() - 0.5), g: 3, s: 0.32, col: "#cfe8ff", life: 0.5 });
      if (a.diveK > 0.1 && a.diveK < 0.9) for (let i = 0; i < 3; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 3, 0.15, M.wz(a.z) + (Math.random() - 0.5) * 1.2, { vy: 1.6, g: 3, s: 0.36, col: "#dff0ff", life: 0.6 });
    }
    open(a, t, f, M);
    if (end) {                                                // it sinks with a last hoot, bow first
      const k = smooth(clamp(end / 2.6)); t.root.position.y -= k * 2.4; t.root.rotation.z = -k * 0.5; J.jaw.rotation.z = -0.8;
      if (f.dt > 0) for (let i = 0; i < 3; i++) M.dust(M.wx(a.x) + (Math.random() - 0.5) * 3, 0.2, M.wz(a.z) + (Math.random() - 0.5), { vy: 1.4, g: 2, s: 0.5, col: i ? "#dff0ff" : "#ffffff", life: 0.9 });
    }
  },
};

/* ---------------------------------------------------------------------------------- what they send -- */
const made = (make) => { const s = new Solid(); make(s); return { geo: s.l.length ? weld(s.l) : null, glow: s.glow.length ? weld(s.glow) : null }; };

export function createDanubeThings({ scene, dust, burst, flash, wave, wx, wz, dotTex, glowM, LANES }) {
  const U = 0.01, body = toon(), ink = outline("#04050d", 0.018, 0.02);
  const halo = (col, s, o = 0.6) => { const h = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color: col, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false })); h.scale.setScalar(s); return h; };
  const thing = (m, col, hs, rim) => { const g = new T.Group(); if (m.geo) { const me = new T.Mesh(m.geo, body); me.castShadow = true; g.add(me, new T.Mesh(m.geo, ink)); if (rim) g.add(new T.Mesh(m.geo, outline(rim, 0.05, 0.1))); } if (m.glow) g.add(new T.Mesh(m.glow, glowM)); if (col) { const h = halo(col, hs); g.add(h); g.userData.h = h; } g.visible = false; scene.add(g); return g; };
  const all = [];
  const P = (n, make) => { const l = Array.from({ length: n }, make); let i = 0; const p = { l, clear() { i = 0; for (const o of l) o.visible = false; }, next() { const o = l[i++]; if (o) o.visible = true; return o; } }; all.push(p); return p; };

  // a gold coin rolling on its edge, a crown stamped on it
  const coinG = made((s) => { s.cyl(GOLD, [0, 0, -0.04], [0, 0, 0.04], 0.26, 0.26, { seg: 22 }); s.ring("#c9962c", 0, 0, 0.042, 0.22, 0.02); s.ring("#c9962c", 0, 0, -0.042, 0.22, 0.02); for (let i = 0; i < 3; i++) s.cone("#c9962c", [-0.08 + i * 0.08, 0.0, 0.045], [-0.08 + i * 0.08, 0.1, 0.045], 0.03, { seg: 4 }); s.box("#c9962c", 0, -0.03, 0.045, 0.22, 0.04, 0.01); });
  const coins = P(5, () => thing(coinG, "#ffcf6a", 1.6, "#ffcf6a"));
  // the toll bar: a pole in red and white across the street, on low posts; raised where there is a way through
  const poleG = made((s) => { s.box(RED, 0, 0, 0, 0.12, 0.12, 0.5); s.box(WHITE, 0, 0, 0.25, 0.122, 0.122, 0.5); });
  const postG = made((s) => { s.cyl("#3a2a20", [0, 0, 0], [0, 0.8, 0], 0.06, 0.07, { seg: 8 }); s.ball(GOLD, 0, 0.84, 0, 0.07); });
  const armG = made((s) => { for (let i = 0; i < 4; i++) s.box(i % 2 ? WHITE : RED, 0, 0.15 + i * 0.3, 0, 0.1, 0.3, 0.1); s.ball("#ffe08a", 0, 1.32, 0, 0.07, { glow: true }); });
  const poles = P(40, () => thing(poleG)), posts = P(8, () => thing(postG)), arms = P(4, () => thing(armG, "#ffe08a", 1.2));
  const gapGlow = P(2, () => { const m = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({ color: "#ffe08a", transparent: true, opacity: 0.3, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = -PI / 2; m.renderOrder = 1; m.visible = false; scene.add(m); return m; });
  // a wake: a curl of water and foam
  const wakeG = made((s) => { s.add(new T.TorusGeometry(0.5, 0.11, 8, 20, PI), "#7ab8e8", { r: [0, PI / 2, 0], s: [1, 1, 1.6] }); s.add(new T.TorusGeometry(0.34, 0.07, 8, 16, PI), "#e8f4ff", { p: [0.1, 0.05, 0], r: [0, PI / 2, 0], s: [1, 1, 1.6] }); });
  const wakes = P(4, () => thing(wakeG, "#9ad8ff", 2.2));
  // a painted wooden fish
  const fishG = made((s) => { s.ball("#f08a3a", 0, 0, 0, [0.26, 0.15, 0.08]); s.ball("#ffd27a", 0.02, -0.05, 0, [0.2, 0.07, 0.085]); s.cone("#3a6ac8", [-0.22, 0, 0], [-0.42, 0, 0], 0.13, { seg: 4 }); s.box("#3a6ac8", 0.0, 0.14, 0, 0.16, 0.06, 0.02, { r: [0, 0, -0.3] }); s.ball(WHITE, 0.16, 0.04, 0.06, 0.035); s.ball(BLACK, 0.175, 0.04, 0.075, 0.018); for (let i = 0; i < 3; i++) s.ring("#3a6ac8", -0.06 + i * 0.07, 0, 0, 0.13 - i * 0.02, 0.012, { r: [0, PI / 2, 0] }); });
  const fish = P(6, () => thing(fishG, "#ffcf6a", 1.6, "#ffcf6a"));
  // the coils that come up through the planks
  const coilG = made((s) => { s.add(new T.TorusGeometry(0.6, 0.22, 10, 22, PI), GREEN, {}); for (let i = 0; i < 6; i++) { const an = 0.25 + (i / 5) * (PI - 0.5); s.cone(GOLD, [Math.cos(an) * 0.6, Math.sin(an) * 0.6 + 0.2, 0], [Math.cos(an) * 0.6, Math.sin(an) * 0.6 + 0.4, 0], 0.07, { seg: 4 }); } s.add(new T.TorusGeometry(0.6, 0.12, 8, 22, PI), BELLY, { p: [0, -0.02, 0.1], s: [1, 1, 1] }); });
  const coils = P(4, () => thing(coilG)), rises = [];

  function draw(f) {
    for (const p of all) p.clear();
    const g = f.game;
    if (!g) return;
    for (const k of g.spells) {
      if (!k.look) continue;
      const x = wx(k.x), z = wz(k.z), dir = k.dir || 1, met = k.met != null ? clamp(k.met / (g.cfg.boss.counterFlight || 0.4)) : 1;
      let o = null;
      if (k.look === "coin") { o = coins.next(); if (o) { o.position.set(x, 0.36 + Math.abs(Math.sin(f.t * 9 + k.id)) * 0.04, z); o.rotation.set(0, 0.5 * dir, -dir * f.t * 9); o.scale.setScalar(1.3 * met); } if (f.dt > 0 && Math.random() < 0.3) dust(x, 0.1, z, { vy: 0.4, s: 0.22, col: "#ffd86a", life: 0.4 }); }
      else if (k.look === "wake") { o = wakes.next(); if (o) { o.position.set(x, 0.12 + Math.sin(f.t * 10) * 0.04, z); o.rotation.set(0, dir > 0 ? 0 : PI, 0); o.scale.setScalar(1.25); } if (f.dt > 0) for (let i = 0; i < 2; i++) dust(x - dir * 0.3, 0.3, z + (Math.random() - 0.5) * 0.6, { vx: -dir * 1.4, vy: 1.4, g: 3, s: 0.36, col: i ? "#e8f4ff" : "#9ad8ff", life: 0.5 }); }
      else if (k.look === "fish") { o = fish.next(); if (o) { o.position.set(x, 0.62 + Math.sin(f.t * 4 + k.id) * 0.1, z); o.rotation.set(0, dir > 0 ? 0 : PI, Math.sin(f.t * 12 + k.id) * 0.25); o.scale.setScalar(1.45 * met); } if (f.dt > 0 && Math.random() < 0.3) dust(x, 0.62, z, { vx: -dir * 0.4, vy: 0.4, s: 0.2, col: "#cfe8ff", life: 0.5 }); }
      else if (k.look === "tollbar") bar(k, g, f);
      if (o && o.userData.h) o.userData.h.scale.setScalar((k.note != null ? 1.9 : 1.4) * (1 + Math.sin(f.t * 10 + k.id) * 0.1));
    }
    for (let i = rises.length - 1; i >= 0; i--) {
      const r = rises[i]; r.t += f.dt;
      if (r.t > 1.1) { rises.splice(i, 1); continue; }
      const o = coils.next(); if (!o) continue;
      const k = r.t < 0.25 ? smooth(r.t / 0.25) : 1 - smooth(clamp((r.t - 0.6) / 0.5));
      o.position.set(wx(r.x), -0.7 + k * 0.7, wz(r.z)); o.rotation.set(0, 0.3, 0); o.scale.setScalar(1.2 * Math.max(0.05, k));
    }
  }
  function bar(k, g, f) {
    const of = k.of || 1, grow = k.wait > 0 ? 0 : k.grow > 0 ? 1 - k.grow / of : 1, H = smooth(grow), x = wx(k.x), lo = g.edge[0], hi = g.edge[1], step = 0.06;
    if (k.wait > 0 && f.dt > 0 && Math.random() < 0.3) dust(x, 0.1, wz(lo + Math.random() * (hi - lo)), { vy: 0.6, s: 0.22, col: "#c8b8a0", life: 0.4 });
    for (let zc = lo + step / 2; zc < hi; zc += step) {
      if (zc > k.gap[0] && zc < k.gap[1]) continue;
      const o = poles.next(); if (!o) continue;
      o.position.set(x, 0.85 * H, wz(zc)); o.scale.set(1.4, 1.4, step * LANES * 2.05);
    }
    for (const zz of [lo, hi, k.gap[0], k.gap[1]]) { const p = posts.next(); if (p) { p.position.set(x, 0, wz(zz)); p.scale.setScalar(Math.max(0.02, H) * 1.1); } }
    const a = arms.next(); if (a) { a.position.set(x, 0.85 * H, wz(k.gap[0])); a.rotation.set(-0.15, 0, 0); a.scale.setScalar(Math.max(0.02, H)); }
    const gl = gapGlow.next(); if (gl) { gl.position.set(x, 0.03, wz((k.gap[0] + k.gap[1]) / 2)); gl.scale.set(0.6, (k.gap[1] - k.gap[0]) * LANES * 0.5, 1); gl.material.opacity = 0.22 + Math.sin(f.t * 6) * 0.08; }
  }
  function event(ev, f) {
    const at = (id) => f.stage.actors.get(id);
    if (ev.type === "boss-rise") { rises.push({ x: ev.x, z: ev.z, t: 0 }); const x = wx(ev.x), z = wz(ev.z); burst(x, 0.3, z, 40, ["#ffffff", "#cfe8ff", "#7ab8e8", "#3fb06a"], 4.5, { s: 0.42 }); wave(ev.x, ev.z, 160, "#9ad8ff", 0.5); }
    if (ev.type === "boss-wake") { const a = at(ev.enemy); if (a) wave(a.x, ev.z, 200, "#9ad8ff", 0.4); }
    if (ev.type === "boss-steam") { const a = at(ev.enemy); if (a) { wave(a.x, a.z, 240, "#ffffff", 0.6); flash(wx(a.x), (a.y + a.tall * 0.7) * U, wz(a.z), 2.2, "#ffffff"); } }
    if (ev.type === "boss-toll") { const a = at(ev.enemy); if (a) flash(wx(a.x), (a.y + a.tall * 0.6) * U, wz(a.z), 1.4, "#ffd86a"); }
    if (ev.type === "boss-paid") { const a = at(ev.enemy); if (a) { const x = wx(a.x), y = (a.y + a.tall * 0.8) * U, z = wz(a.z) + 0.3; if (ev.paid >= ev.of) { burst(x, y, z, 50, ["#ffd86a", "#fff3c0", "#ffffff"], 4, { s: 0.36 }); flash(x, y, z, 2.2, "#ffd86a"); } else burst(x, y, z, 14, ["#9ea4ba", "#c4c8d8"], 2.4); } }
    if (ev.type === "boss-charge") { const a = at(ev.enemy); if (a) wave(a.x, a.z, 220, "#ff8a5a", 0.5); }
  }
  function leave() { for (const p of all) p.clear(); rises.length = 0; }
  return { draw, event, leave };
}
