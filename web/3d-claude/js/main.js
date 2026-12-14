// The evening itself: loads the town, shows the title over it, runs the clock, and passes notes and steps to the rules.
import { createEngine, U } from "./engine.js";
import { layMaps, layGround } from "./stones.js";
import { buildWorld } from "./world.js";
import { createFx } from "./fx.js";
import { createFigures, WHO } from "./figures.js";
import { createCards } from "./cards.js";
import { createStage } from "./stage.js";
import { createHud, STAR } from "./hud.js";
import { createAudio } from "./audio.js";
import { createInput, buildKeys, HANDS, nameOf, letterFor } from "./input.js";
import { Game, SKILLS } from "./rules.js";
import { SETS, PACE, loadSet } from "./sets.js";
import { AREAS } from "./map.js";
import { clamp, damp, dist, R2 } from "./util.js";

const $ = (q) => document.querySelector(q), body = document.body, LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), touch = matchMedia("(pointer: coarse)").matches;
const KEY = "vad3d-prefs", prefs = { set: "songs", hand: "r", piano: 0.9, music: 0.55, sfx: 0.7, names: "auto", best: {}, device: null };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch { /* private windows keep nothing */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* the same */ } };
if (!SETS.some((s) => s.id === prefs.set)) prefs.set = "songs"; if (!HANDS[prefs.hand]) prefs.hand = "r";

/* ------------------------------------------------------------------------------------------------- the town -- */
const engine = createEngine($("#view")), { view, look } = engine, veil = $("#veil"); const audio = createAudio(prefs); let state = "load", G = null, cards = null, T0 = performance.now();
engine.size(innerWidth, innerHeight);
const fx = createFx(engine), figures = createFigures(engine, fx), over = createCards($("#over"), engine), stage = createStage({ engine, fx, figures, cards: over, audio }), hud = createHud({ figures, engine, audio, onSkill: (id) => { if (state === "play") G.cast(id, "button"); } });
const go = (s) => { state = s; body.dataset.state = s; };
const held = new Set(), walking = new Set(); let keysEl = null, keyMap = null, letters = 0, hushed = 1;
let pointer = null, clicked = 0, follow = { x: 0, z: 0, dist: 27 };

async function open() {
  await new Promise((r) => setTimeout(r, 0)); layMaps(engine); engine.scene.add(layGround(engine, stage.keysTex)); await new Promise((r) => setTimeout(r, 0)); const w = buildWorld(engine); engine.scene.add(w.root); town = w; fx.place(w); figures.warm(Object.keys(WHO)); hud.portraits(); rehearse(); resize(); titleScene(); go("title"); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); veil.classList.add("off"); buildTitle(); ready = performance.now() - T0; input.quiet();
}
let town = null, ready = 0;
// everybody and every effect once, behind the curtain, so nothing has to be made ready in the middle of a fight
function rehearse() {
  resize(); const h = { x: 0, z: -8 }, list = Object.keys(WHO).map((kind, i) => ({ id: `r${i}`, kind, x: h.x + (i % 4) * 1.6 - 3, z: h.z + (i >> 2) * 1.6, yaw: 0, vx: 0, vz: 0, hp: 1, maxHp: 1, seed: 1, age: 1, walk: 0, boss: kind === "conductor" ? { state: "fight", doing: null, holding: 0, beat: 0, beatK: 0 } : null }));
  view.x = h.x; view.z = h.z; view.place(0); const f = { t: 1, dt: 0.016, raw: 0.016 }; for (let i = 0; i < 2; i++) { fx.begin(0.016); figures.sync(list, f); fx.dome.visible = true; fx.dome.position.set(0, 0, -8); fx.zap(0, 1, -8, 2, 1, -8); fx.burst(0, 1, -8, 20, ["#fff"], 2); fx.puff(0, 0, -8, 4); for (let k = 0; k < 11; k++) fx.D(k, 0, -8, 2, 2, 0, 0.5, "#fff", 1, [0.5, 0]); fx.coins([{ id: 1, x: 0, y: 0, z: -8 }], 0); fx.step(0.016, 0.016, view); engine.render(); } figures.shatter("r3", { x: 0, z: 0 }); figures.sync([], f); engine.render(); figures.clear(); fx.clear();
}
function resize() { const w = innerWidth, h = innerHeight; engine.size(w, h); fx.resize(); over.size(); hud.size(); const kh = $("#keys").offsetHeight || 92; view.free.bottom = state === "play" || state === "pause" || state === "lost" ? kh : 0; view.free.top = 0; narrow = w < 900 || h < 520; if (G && cards) setKeys(); }
let narrow = false; addEventListener("resize", resize);

/* ------------------------------------------------------------------------------------------------ the title -- */
// the three of them stand by the fountain while the eye wanders; mice run their rounds
function titleScene() {
  G = new Game({ cards: { tiers: { t1: ["-"] }, phrases: { "-": { label: "", notes: [60], chords: [[0]] } } }, seed: 4, area: 1 }); G.room = null; G.state = "title"; const h = G.hero; h.x = 1.4; h.z = -11.9; h.yaw = 0.8; const [b, m] = G.ghosts; b.x = -0.5; b.z = -10.3; m.x = 3.1; m.z = -13.6; b.yaw = 0.5; m.yaw = 1.1; stage.reset(); over.clear(); figures.clear();
  for (let i = 0; i < 4; i++) { const f = G.spawn(i === 3 ? "bat" : "mouse", { x: 0, z: -20 }); f.round = i; } G.drain();
}
const eyeAt = { yaw: 0, pitch: 0.5, dist: 31, x: 4.6, z: -12.6, y: 1.8 };
function titleStep(dt, t) { const h = G.hero; G.t += dt; h.cast = Math.max(0, Math.sin(t * 0.9) - 0.75) * 2.2; for (const g of G.ghosts) { g.cast = 0; g.fade = 1; } const E = eyeAt; view.yaw = Math.PI / 4 + E.yaw + Math.sin(t * 0.09) * 0.07; view.pitch = E.pitch + Math.sin(t * 0.07 + 1) * 0.02; view.dist = E.dist; view.x = E.x + Math.sin(t * 0.06) * 0.8; view.z = E.z + Math.cos(t * 0.05) * 0.6; view.y = E.y; if (Math.random() < dt * 5) stage.rise(h.x, h.z, 2.5, 1, ["#ffd27a", "#8ab0ff"]);
  for (const f of G.foes) { const bat = f.kind === "bat", w = bat ? -0.5 : 0.34, a = t * w + (bat ? 2 : f.round * 0.32 + 3.4), R = bat ? 6.8 : 4.0 + Math.sin(t * 0.7 + f.round) * 0.15; f.age += dt; f.state = "walk"; f.x = -0.5 + Math.cos(a) * R; f.z = -16.5 + Math.sin(a) * R; f.vx = -Math.sin(a) * R * w; f.vz = Math.cos(a) * R * w; f.yaw = Math.atan2(f.vz, f.vx); f.walk += Math.hypot(f.vx, f.vz) * dt * 3.1; } }
async function buildTitle() {
  const box = $("#sets"); box.innerHTML = ""; for (const s of SETS) { const b = document.createElement("button"); b.className = "set"; b.type = "button"; b.setAttribute("role", "radio"); b.dataset.id = s.id; b.innerHTML = `<canvas></canvas><b>${s.name}</b><span>${s.sub}</span><em>${s.who}</em>${prefs.best[`${s.id}-${prefs.hand}`] ? `<i class="best">${prefs.best[`${s.id}-${prefs.hand}`]}%</i>` : ""}`; b.onclick = () => { choose(s.id); }; b.ondblclick = () => begin(); box.append(b); }
  const hand = $("#hand"); hand.innerHTML = ""; for (const k of ["l", "r"]) { const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "radio"); b.dataset.k = k; b.textContent = HANDS[k].name; b.onclick = () => { prefs.hand = k; save(); mark(); preview(); fetchSet(); }; hand.append(b); } mark(); await fetchSet(); preview();
}
function mark() { for (const b of document.querySelectorAll(".set")) { const on = b.dataset.id === prefs.set; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); } for (const b of document.querySelectorAll("#hand button")) { const on = b.dataset.k === prefs.hand; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); } }
function choose(id) { prefs.set = id; save(); mark(); fetchSet(); }
async function fetchSet() { const b = $("#begin"), want = `${prefs.set}-${prefs.hand}`; b.disabled = true; try { const c = await loadSet(prefs.set, prefs.hand); if (want !== `${prefs.set}-${prefs.hand}`) return; cards = c; b.disabled = false; b.querySelector("span").textContent = "Begin the evening"; } catch { b.querySelector("span").textContent = "Try again"; b.disabled = false; cards = null; } }
// a line of each set's own music on its tile
async function preview() { const hand = prefs.hand; for (const s of SETS) { let d; try { d = await loadSet(s.id, hand); } catch { continue; } if (hand !== prefs.hand) return; const c = $(`.set[data-id=${s.id}] canvas`); if (!c) return; const k = Math.min(2, devicePixelRatio || 1), w = c.clientWidth * k, h = c.clientHeight * k; c.width = w; c.height = h; const x = c.getContext("2d"), P = d.phrases[d.tiers[s.id === "first" ? "t3" : "boss"][0]], u = Math.min(w / (P.w + 2), h / (Math.max(P.box[3], 4.6) - Math.min(P.box[2], -0.6) + 1)); x.translate((w - P.w * u) / 2, (h - (Math.max(P.box[3], 4.6) + Math.min(P.box[2], -0.6)) * u) / 2); x.scale(u, u); x.strokeStyle = "#57433c"; x.lineWidth = 0.14; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0, i); x.lineTo(P.w, i); x.stroke(); } x.fillStyle = x.strokeStyle = "#1c1014"; for (const o of P.ops) { if (o.fill) x.fill(o.path); if (o.width) { x.lineWidth = o.width; x.stroke(o.path); } } } }

/* ------------------------------------------------------------------------------------------- the evening's turns -- */
async function begin(area = 0) {
  if (state === "wait") return; audio.start(); input.connect(); if (!cards) { await fetchSet(); if (!cards) return; } go("wait"); veil.classList.remove("off"); const lo = Math.min(cards.lo, 55), hi = Math.max(cards.hi, 76); audio.want(prefs.hand === "l" ? Math.min(cards.lo, 43) : lo, prefs.hand === "l" ? Math.max(cards.hi, 62) : hi); await new Promise((r) => setTimeout(r, 620)); const P = PACE[prefs.set]; seed = (Date.now() % 1e6) | 0; if (forced != null) seed = forced; stage.reset(); over.clear(); figures.clear(); fx.clear(); hud.reset(); G = new Game({ cards, seed, pace: P.pace, hard: P.hard, area, most: over.small ? 3 : 5 }); learned.clear(); setKeys(); follow.x = G.hero.x; follow.z = G.hero.z; view.yaw = Math.PI / 4; view.pitch = 0.66; follow.dist = 37; view.y = 0.6; walking.clear(); pointer = null; go("play"); resize(); won = 0; veil.classList.add("off");
}
let seed = 1, forced = null, won = 0, shows = 0; const learned = new Set();
const showNames = () => (prefs.names === "auto" ? !!cards?.letters : prefs.names === "on");
function pause() { if (state !== "play" || G.state === "won" || G.state === "lost") return; go("pause"); fill(); } function resume() { if (state !== "pause") return; go("play"); last = performance.now(); }
function retry() { G.retry(); over.clear(); figures.clear(); stage.reset(); hud.reset(); follow.x = G.hero.x; follow.z = G.hero.z; look.dim = 0; go("play"); }
function home() { go("wait"); veil.classList.remove("off"); setTimeout(() => { hud.reset(); look.dim = 0; titleScene(); fx.clear(); go("title"); resize(); buildTitle(); veil.classList.add("off"); audio.music("lamplighters-galop", { k: 0.8 }); }, 650); }
function finish() {
  const s = G.stat, all = s.right + s.wrong, acc = Math.round((100 * s.right) / Math.max(1, all)), k = `${prefs.set}-${prefs.hand}`, first = !(prefs.best[k] >= acc); if (first) { prefs.best[k] = acc; save(); } const stars = 1 + (acc >= 85 ? 1 : 0) + (acc >= 95 && s.falls === 0 ? 1 : 0);
  $("#grade").textContent = ["Bravo", "Encore", "Standing ovation"][stars - 1]; $("#stars").innerHTML = [0, 1, 2].map((i) => `${STAR} ${i < stars ? `fill="#f3c24a"` : `fill="#3a1a24"`}/></svg>`).join(""); [...$("#stars").children].forEach((e, i) => { if (i < stars) { e.classList.add("on"); e.style.animationDelay = `${0.5 + i * 0.28}s`; } });
  const m = Math.floor(s.time / 60), q = String(Math.floor(s.time % 60)).padStart(2, "0"); $("#sum").innerHTML = [["Accuracy", `${acc}%`], ["Notes right", s.right], ["Phrases without a slip", `${s.clean} of ${s.phrases}`], ["Longest run", s.best], ["Creatures sent home", s.kills], ["Coins", s.coins], ["Time", `${m}:${q}`]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(""); go("won"); audio.fx("kaching");
}
function setKeys() { const H = HANDS[prefs.hand], notes = new Set(); for (const p of Object.values(cards.phrases)) for (const n of p.notes) notes.add(n); const lo = Math.min(...notes), hi = Math.max(...notes); letters = prefs.hand === "l" ? -12 : hi > 79 ? 12 : 0; input.letters(letters); let span = [Math.min(H.keys[0], lo), Math.max(H.keys[1], hi)], move = H.move; if (narrow) { move = {}; span = [Math.min(lo, prefs.hand === "l" ? 48 : 60), Math.max(hi, prefs.hand === "l" ? 60 : 72)]; if (innerWidth > 700) span = [Math.min(span[0], prefs.hand === "l" ? 43 : 55), Math.max(span[1], prefs.hand === "l" ? 64 : 76)]; } keysEl = buildKeys($("#keys"), { span, move, notes, shift: letters }, { down: (p, v, f) => note(p, v, f), up: (p) => lift(p) }); keyMap = keysEl.map; }

/* ---------------------------------------------------------------------------------------------- hands and feet -- */
const dirOf = (p) => { const m = HANDS[prefs.hand].move; return Object.keys(m).find((d) => m[d] === p); };
function note(p, v = 0.7, from = "") {
  audio.start(); const d = state === "play" ? dirOf(p) : null; if (d && from !== "computer") { walking.add(`k${d}`); keyMap?.get(p)?.classList.add("down"); return; }
  held.add(p); audio.down(p, v); const k = keyMap?.get(p); k?.classList.add("down"); if (state !== "play") return; const r = G.note(p); if (k && r !== "free") { const c = r === "other" ? null : "right"; if (c) { k.classList.add(c); setTimeout(() => k.classList.remove(c), 220); } } events();
}
function lift(p) { const d = dirOf(p); if (d) walking.delete(`k${d}`); held.delete(p); audio.up(p); keyMap?.get(p)?.classList.remove("down"); }
const input = createInput({
  down: note, up: lift, playing: () => state === "play", pedal: (d) => audio.pedal(d), heard() { for (const q of ["#sign", "#plug"]) { const e = $(q); e.classList.add("beat"); clearTimeout(e.t_); e.t_ = setTimeout(() => e.classList.remove("beat"), 120); } },
  walk(dir, on) { if (on) walking.add(`a${dir}`); else walking.delete(`a${dir}`); return state === "play"; },
  blur() { walking.clear(); pointer = null; },
  command(code) {
    if (code === "Escape" || (code === "Space" && state !== "title")) { if (state === "play") pause(); else if (state === "pause") resume(); return state === "play" || state === "pause"; }
    if (code === "Enter") { if (document.activeElement?.tagName === "BUTTON" && state !== "title") return false; if (state === "title" && !$("#begin").disabled) { begin(); return true; } if (state === "lost") { retry(); return true; } if (state === "pause") { resume(); return true; } return false; }
    const n = /^(?:Digit|Numpad)([1-5])$/.exec(code); if (n && state === "play") { G.cast(SKILLS[n[1] - 1].id, "button"); events(); return true; } return false;
  },
  status(s) { const t = s.ok ? s.text : s.text || "Connect your piano"; for (const q of ["#sign", "#plug"]) { $(q).classList.toggle("ok", !!s.ok); $(`${q} span`).textContent = s.ok ? `${t} is connected` : q === "#plug" ? "Connect your piano" : "Letters play too. Connect a piano"; $(q).title = t; } if (state === "pause") fill(); },
});
$("#sign span").textContent = "Letters play too. Connect a piano"; $("#sign").onclick = $("#plug").onclick = () => { audio.start(); input.refresh(); };
// the pointer on the stones: go there; held down, keep going
const eye = $("#view"); const aimAt = (e) => { const g = engine.toGround(e.clientX, e.clientY, 0); pointer = { ...pointer, x: e.clientX, y: e.clientY, id: e.pointerId }; return g; };
eye.addEventListener("pointerdown", (e) => { if (e.button > 0 || state !== "play") return; audio.start(); const g = aimAt(e); pointer.t = 0; pointer.held = true; try { eye.setPointerCapture(e.pointerId); } catch { /* gone */ } G.setGoal(g.x, g.z); clicked = 0.16; const q = G.goal || g; fx.last(6, q.x, q.z, 0.5, "#ffe0a0", (k) => ({ s: 1.5 - k * 0.7, a: 1 - k })); });
eye.addEventListener("pointermove", (e) => { if (pointer?.held && pointer.id === e.pointerId) aimAt(e); }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) eye.addEventListener(n, (e) => { if (pointer && pointer.id === e.pointerId) pointer = null; }); eye.addEventListener("contextmenu", (e) => e.preventDefault());
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
// a page may only sound after a touch: the first one on the title starts its music
$("#title").addEventListener("pointerdown", (e) => { if (state !== "title" || e.target.closest("#begin")) return; audio.start(); audio.music("lamplighters-galop", { k: 0.8 }); });
$("#begin").onclick = () => begin(); $("#stop").onclick = pause; $("#resume").onclick = resume; $("#again").onclick = retry; $("#retry").onclick = retry; $("#replay").onclick = () => { look.dim = 0; begin(); }; for (const q of ["#home", "#lhome", "#whome"]) $(q).onclick = home;
for (const k of ["piano", "music", "sfx"]) { const r = $(`#v-${k}`), show = () => r.style.setProperty("--p", `${r.value * 100}%`); r.value = prefs[k]; show(); r.oninput = () => { prefs[k] = +r.value; show(); audio.volumes(); save(); }; }
function fill() { const n = $("#names"); n.innerHTML = ""; for (const [k, t] of [["auto", "As the music asks"], ["on", "On"], ["off", "Off"]]) { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.classList.toggle("on", prefs.names === k); b.onclick = () => { prefs.names = k; save(); over.size(); fill(); }; n.append(b); } const box = $("#pianos"), s = input.status; box.innerHTML = ""; const list = s.devices?.length ? s.devices : []; for (const d of list) { const b = document.createElement("button"), id = typeof d === "string" ? d : d.id, name = typeof d === "string" ? d : d.name || "Piano"; b.type = "button"; b.textContent = name; b.classList.toggle("on", !!(d.active ?? d.selected ?? (s.ok && list.length === 1))); b.onclick = () => { input.select(id); setTimeout(fill, 60); }; box.append(b); } const b = document.createElement("button"); b.type = "button"; b.textContent = list.length ? "Look again" : "Look for a piano"; b.onclick = async () => { await input.refresh(); fill(); }; box.append(b); }

/* ---------------------------------------------------------------------------------------------- lessons, in a line -- */
const N = (p) => `<em>${p}</em>`;
function teach(what) {
  const first = G.foes.find((f) => f.open) || G.foes[0];
  if (what === "walk") hud.lesson(touch || narrow ? "Tap the stones to walk there. Hold to keep walking." : `Walk with the ${N("arrows")}, the ${N("gold keys")} of the piano, or a ${N("click")} on the stones`, touch || narrow ? [] : ["left", "up", "down", "right"], 60, "walk");
  else if (what === "note") teachNote(first); else if (what === "cards") hud.lesson(`Play ${N("any card")} you like. A finished phrase strikes hardest`, [], 9, "cards");
  else if (what === "fate") { hud.lead("beethoven", true); hud.lesson(`Too many? Wake Beethoven: play ${N("G G G E♭")} or press ${N("1")}`, [], 40, "fate"); }
  else if (what === "lane") hud.lesson(`${N("Orange stones")} are a warning. Walk off them in time`, [], 11, "lane"); else if (what === "star") { hud.lead("mozart", true); hud.lesson(`Hurt? Mozart heals you: ${N("G D G B D")} or ${N("2")}`, [], 12, "star"); } else if (what === "dome") { hud.lead("dome", true); hud.lesson(`Nowhere to run? ${N("C G C")} or ${N("5")} raises a shelter`, [], 12, "dome"); }
}
function teachNote(f) { if (!f?.card) { wantNote = true; return; } wantNote = false; const c = f.card.p, p = c.notes[c.chords[0][0]], l = letterFor(p, letters); hud.lesson(`${c.notes.length > 1 ? "Play the notes on its card, from" : "Play the note on its card,"} ${N(nameOf(p))}${l && !touch ? ` (the letter ${N(l)})` : ""}. Every one is a bolt`, [], 40, "note"); }
let wantNote = false;

/* ------------------------------------------------------------------------------------------------ what happened -- */
function events() {
  for (const e of G.drain()) {
    stage.on(e);
    if (e.type === "area") { hud.say(e.name, e.line, { T: 3.2 }); audio.music(AREAS[e.i].music); }
    else if (e.type === "wave") { if (!e.boss && e.i > 0) hud.say(e.say, "", { small: true, T: 1.7 }); } else if (e.type === "teach") teach(e.what); else if (e.type === "card" && wantNote) teachNote(e.foe);
    else if (e.type === "land" && e.by === "note") { hud.learned("note"); if (e.last) hud.learned("cards"); } else if (e.type === "cast") { hud.flash(e.id); hud.lead(e.id, false); hud.learned({ beethoven: "fate", mozart: "star", dome: "dome" }[e.id]); learned.add(e.id); const S = SKILLS.find((s) => s.id === e.id); hud.say(S.name, S.by === "Yours" ? S.tune : `${S.by}, ${S.tune}`, { small: true, T: 1.8 }); } else if (e.type === "hurt") hud.hit(e.who);
    else if (e.type === "wrong") { const k = keyMap?.get(e.p); if (k) { k.classList.add("wrong"); setTimeout(() => k.classList.remove("wrong"), 240); } } else if (e.type === "clear") { hud.lesson(null); hud.say("The lamps burn again", "The gate is open", { T: 2.8 }); } else if (e.type === "spawn" && e.foe.kind === "conductor") hud.say("The Silent Conductor", "he has kept this house dark for a hundred years", { T: 3.0, high: true }); else if (e.type === "phase") hud.say(e.n === 2 ? "Second movement" : "Last movement", "", { small: true, T: 2 }); else if (e.type === "lost") { $("#lostline").textContent = `${AREAS[G.area].name} is still waiting. Your coins are safe.`; setTimeout(() => { if (G.state === "lost" && state === "play") go("lost"); }, 1700); } else if (e.type === "bossdown") { hud.lesson(null); hud.say("Bravo", "The Silent Conductor has laid down his baton", { T: 4 }); audio.music("lamplighters-galop", { fade: 3 }); } else if (e.type === "won") { won = 0.01; shows = 0; import("../../js/sfx-recordings.js").then((m) => m.loadSfxRecording(m.SFX_RECORDINGS.applause)).then((b) => { const c = audio.ctx; if (!c) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 0.5 * prefs.sfx; s.connect(g); g.connect(c.destination); s.start(); }).catch(() => {}); setTimeout(() => { if (G.state === "won" && state === "play") finish(); }, 1500); }
  }
  if (hud.lessonIs === "walk" && G.walked > 3) hud.learned("walk");
}

/* ----------------------------------------------------------------------------------------------------- the clock -- */
let last = performance.now(), slow = 0, fast = 0, warm = 0; const times = [];
function quality(raw) { if (document.hidden || state === "load" || !auto) return; if (warm < 2.5) { warm += raw; return; } if (raw > 1 / 48) { slow += raw; fast = 0; } else { fast += raw; slow = Math.max(0, slow - raw * 2); } if (slow > 1.6 && engine.quality < engine.levels - 1) { engine.setQuality(engine.quality + 1); fx.resize(); slow = 0; warm = 1; } }
let auto = true;
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; times.push(raw); if (times.length > 600) times.shift(); tick(raw);
}
function tick(raw) {
  if (state === "load" || !town) return; quality(raw); const S = stage.state; let k = 1; if (S.freeze > 0) { S.freeze -= raw; k = 0.04; } else if (S.slow > 0) { S.slow -= raw; k = 0.35 + 0.65 * clamp(1 - S.slow); } const stop = state === "pause", dt = stop ? 0 : Math.min(raw, 0.05) * k; U.uTime.value += stop ? 0 : raw * (k < 0.5 ? 0.4 : 1); const t = U.uTime.value, f = { t, dt, raw: stop ? 0 : raw };
  const title = G.room == null, play = state === "play" || state === "pause" || state === "lost" || state === "won"; let first = null;
  if (title) titleStep(dt, t);
  else if (!stop) {
    let sx = 0, sy = 0; if (state === "play") { for (const p of ["a", "k"]) { if (walking.has(`${p}left`)) sx -= 1; if (walking.has(`${p}right`)) sx += 1; if (walking.has(`${p}up`)) sy -= 1; if (walking.has(`${p}down`)) sy += 1; } const l = Math.hypot(sx, sy) || 1; G.setMove(((sx + sy) * R2) / l, ((sy - sx) * R2) / l); if (pointer?.held) { pointer.t += raw; if (pointer.t > 0.12) { pointer.t = 0; const g = engine.toGround(pointer.x, pointer.y, 0); if (dist(g, G.hero) > 0.7) G.setGoal(g.x, g.z); } } }
    let left = dt; while (left > 1e-5) { const d = Math.min(left, 1 / 50); G.step(d); left -= d; } events();
  }
  if (!title) { const h = G.hero; first = G.target?.open ? G.target : G.foes.filter((e) => e.open && !e.spent).sort((a, b) => dist(a, h) - dist(b, h))[0] || null; camera(dt, raw, first); }
  if (won && !stop) { won += raw; if (won > shows * 0.42 + 0.1 && shows < 60) { shows++; const u = (Math.random() - 0.5) * 17, d = 4 + Math.random() * 5; stage.firework(view.x + u * R2 - d * R2, 4.5 + Math.random() * 4.5, view.z - u * R2 - d * R2); } }
  look.dim = damp(look.dim, state === "lost" ? 0.45 : 0, 2.5, raw); U.uLampK.value = damp(U.uLampK.value, won ? 1.5 : 1, 1.2, raw); hushed = damp(hushed, state === "pause" ? 0.35 : state === "lost" ? 0.5 : 1, 4, raw); if (audio.ctx) audio.step(raw, hushed);
  view.place(raw); town.tick(dt, title ? [false, false, false] : G.gates); const H = engine.H, kh = view.free.bottom; stage.draw(G, f, { first, down: held, lo: prefs.hand === "l" ? 36 : 48, empty: false, ring: false });
  hole(); cutaway(raw); engine.render();
  if (play) { const a = over.small; over.draw(G, f, { on: state !== "won", letters: showNames(), tall: stage.tall, first, safe: { x0: 10, x1: engine.W - 10, y0: 10, y1: H - kh - (a ? 64 : 96) }, avoid: avoidNow(raw) }); hud.update(G, f); } else over.draw(G, f, { on: false }); hintKeys(first);
}
let avoidT = 0, avoidL = []; const avoidNow = (raw) => { avoidT -= raw; if (avoidT <= 0) { avoidT = 0.25; avoidL = hud.avoid(); } return avoidL; };
let hinted = []; function hintKeys(first) { const n = state === "play" && first?.card && G.state === "play" ? G.wants(first.card).map((i) => first.card.p.notes[i]) : [], helps = showNames(); if (hinted.join() === n.join()) return; for (const p of hinted) keyMap?.get(p)?.classList.remove("next"); hinted = n; if (helps) for (const p of n) keyMap?.get(p)?.classList.add("next"); }
// the eye follows him, leans a little the way he walks and toward the fight, and steps back for the boss
function camera(dt, raw, first) {
  const h = G.hero; let ax = h.vx * 0.22, az = h.vz * 0.22, n = 0, cx = 0, cz = 0; for (const e of G.foes) { const d = dist(e, h); if (d < 11) { cx += e.x - h.x; cz += e.z - h.z; n++; } } if (n) { ax += clamp((cx / n) * 0.3, -2, 2); az += clamp((cz / n) * 0.3, -2, 2); } const B = G.boss; if (B) { const q = B.state === "enter" ? 0.8 : 0.5, m = B.state === "enter" ? 6 : 3.6; ax = h.vx * 0.15 + clamp((B.x - h.x) * q, -m, m); az = h.vz * 0.15 + clamp((B.z - h.z) * q, -m, m); } const over_ = G.state === "won" || G.state === "ending", tx = over_ ? h.x - 3.2 + (narrow ? 0 : 2.9) : h.x + ax - 0.5 - (B ? 0.5 : 0), tz = over_ ? h.z - 3.2 - (narrow ? 0 : 2.9) : h.z + az - 0.5 - (B ? 0.5 : 0); const sp = over_ ? 1.1 : 3.6; follow.x = damp(follow.x, tx, sp, raw); follow.z = damp(follow.z, tz, sp, raw); const enter = B && (B.state === "enter" || B.state === "turn"); const want = G.state === "won" || G.state === "ending" ? 31 : enter ? 33 : B ? 31 : n > 3 ? 27.6 : 26.4; follow.dist = damp(follow.dist, want, 1.4, raw); view.x = follow.x; view.z = follow.z; view.dist = follow.dist - 0.75 * stage.state.punch ** 2;      // (a finished phrase pulls the eye in for a moment)
  view.y = 0.6; view.pitch = damp(view.pitch, G.state === "won" || G.state === "ending" ? 0.54 : enter ? 0.68 : B ? 0.82 : 0.89, enter ? 1.6 : 1.1, raw);
}
// whatever stands between the eye and him opens a little round window
const hp = {}; function hole() { const h = G.hero, on = G.room != null; if (!on) { U.uHole.value.set(0, 0, 0, 0); return; } engine.toScreen(h.x, 1.0, h.z, hp); const d = engine.dpr, dx = engine.cam.position.x - h.x, dy = engine.cam.position.y - 1, dz = engine.cam.position.z - h.z; U.uHole.value.set(hp.x * d, (engine.H - hp.y) * d, (engine.H / 900) * 118 * d, Math.hypot(dx, dy, dz) - 1.4); }

// the houses that stand between the eye and the graves (or the great roof, from the Opera) step aside while he is there
const CUTS = { 2: [-19.6, -12.9, -44, 2, 0.95], 3: [-19, 40, -60, -30, 1.2] }; let cutAt = 0; function cutaway(raw) { const h = G.hero, want = G.room == null ? 0 : h.z < -37 ? 3 : h.x < -15.5 ? 2 : 0, k = U.uCutK.value; if (cutAt !== want && k.y > 0.02 && cutAt) k.y = Math.max(0, k.y - raw * 3); else { cutAt = want; if (want) { const c = CUTS[want]; U.uCut.value.set(c[0], c[1], c[2], c[3]); k.x = c[4]; k.y = Math.min(1, k.y + raw * 2.4); } else k.y = 0; } }

if (LOCAL) window.__vad3d = { get state() { return state; }, get G() { return G; }, get ready() { return ready; }, engine, view, look, audio, over, hud, stage, figures, fx, prefs, begin, tick, times, get letters() { return letters; }, eyeAt, set seed(v) { forced = v; }, set auto(v) { auto = v; }, get first() { return G.target?.open ? G.target : G.foes.filter((e) => e.open && !e.spent).sort((a, b) => dist(a, G.hero) - dist(b, G.hero))[0]; }, HANDS, SKILLS };
requestAnimationFrame(frame); open().catch((e) => { console.error(e); const b = $("#begin span"); go("title"); veil.classList.add("off"); if (b) b.textContent = "This browser cannot draw the town"; });
