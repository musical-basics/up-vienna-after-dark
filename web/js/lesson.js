// The first lesson: level 1 teaches the keys one at a time, in the street, before anything walks. Each step names the key
// the player really has: the arrows and letters of a computer, the lit key on the screen, or the key of a piano;
// whatever was pressed last decides.
//
//   walk    on, a few steps                   nobody is there
//   sides   up the street and down it
//   first   one creature stands still: its card, its note (or its notes, left to right)
//   more    two more, each with its own card
//   coins   over the coins they dropped
// and then the level begins as it always did. The rules' side is core.js (beginLesson, lessonFoe, endLesson).
import * as core from "./core.js";
import { letterKey } from "./input.js";

export const STEPS = ["walk", "sides", "first", "more", "coins"];
const ARROW = { left: "←", right: "→", up: "↑", down: "↓" };
const WALK = 230, FIRST = 0.62, MORE = [0.5, 0.8];             // how far the first steps go; where they stand, as a share of his reach

// the level's shortest music, each beginning on another note: what the creatures of the lesson carry
export function lessonMusic(g) {
  const ids = [...new Set(g.L.waves.flatMap((w) => w.foes.flatMap((f) => f.notes)))].filter((id) => g.phrases[id]), out = [];
  ids.sort((a, b) => g.phrases[a].notes.length - g.phrases[b].notes.length);
  for (const id of ids) if (out.length < 3 && !out.some((o) => g.phrases[o].notes[0] === g.phrases[id].notes[0])) out.push(id);
  return out;
}

export function createLesson({ g, el, kind = "mouse", nameOf, device, onStep = () => {}, onEnd = () => {} }) {
  const music = lessonMusic(g), L = { step: "", i: -1, t: 0, over: false, did: {}, x0: 0, foes: [] };
  const H = g.H, cap = (s, cls = "") => `<kbd class="${cls}">${s}</kbd>`;
  let painted = "";
  core.beginLesson(g);

  const walkCap = (d) => cap(L.dev === "midi" ? nameOf(H.move[d]) : ARROW[d], `d-${d}`);
  const noteCap = (p) => cap(L.dev === "computer" && letterKey(p, H) ? letterKey(p, H) : L.dev === "touch" ? noteName(p) : nameOf(p), "n");
  const noteName = (p) => nameOf(p).replace(/-?\d+$/, "");
  const wantsNow = () => {
    const A = g.attack && g.phrases[g.attack.phrase];
    if (A) return A.notes[core.wants(A, g.attack)[0]];
    const e = L.foes.filter((f) => core.alive(f) && f.phrase && !core.spoken(g, f)).sort((a, b) => core.dist(g, a) - core.dist(g, b))[0];
    return e ? g.phrases[e.phrase].notes[0] : null;
  };
  // what is said: the words, and a smaller line under them
  function words() {
    const touch = L.dev === "touch", midi = L.dev === "midi";
    if (L.step === "walk") return [touch ? `Hold the lit key ${walkCap("right")} to walk` : `Hold ${walkCap("right")} to walk`,
      touch ? "It is at the bottom left" : midi ? "The blue key, at the left of your piano" : "Got a piano? Plug it in: its keys work too"];
    if (L.step === "sides") return [`${walkCap("up")} ${walkCap("down")} step across the street`, "That is how you dodge. Try both"];
    if (L.step === "first") {
      const P = g.phrases[music[0]], p = wantsNow();
      if (p == null) return ["Got it!", "Every right note hits"];
      if (P.notes.length === 1) return [`Its card says ${noteName(p)}. Play it: ${noteCap(p)}`, touch ? "Tap the lit key" : midi ? "The lit key on the screen is the one on your piano" : "The letters are on the keys below"];
      return [`Play its card, left to right: ${noteCap(p)}`, "The lit key is always the next note"];
    }
    if (L.step === "more") { const p = wantsNow(); return p == null ? ["Got them!", "The nearest one first is a good habit"] : [`Two more. Read their cards: ${noteCap(p)}`, "The nearest one first is a good habit"]; }
    if (L.step === "coins") return ["Walk over the coins to pick them up", `${walkCap("left")} ${walkCap("right")} ${walkCap("up")} ${walkCap("down")}`];
    return ["", ""];
  }
  function paint() {
    L.dev = device();
    const [big, small] = words(), html = `<div class="ls-dots">${STEPS.map((_, i) => `<i class="${i < L.i ? "done" : i === L.i ? "on" : ""}"></i>`).join("")}</div><p>${big}</p><small>${small}</small>`;
    if (html !== painted) { painted = html; el.querySelector(".ls-words").innerHTML = html; }
  }
  function stand(id, share) {
    const n = g.phrases[id].notes.length, e = core.lessonFoe(g, { kind, notes: [id] }, core.rangeOf(g) * share);
    e.hp = e.maxHp = g.P.damage * n;                                                // it falls with the last note of its card
    L.foes.push(e);
  }
  function go(step) {
    L.step = step; L.i = STEPS.indexOf(step); L.t = 0; L.did = {}; L.x0 = g.wizard.x; L.foes = [];
    if (step === "first") stand(music[0], FIRST);
    if (step === "more") music.slice(1, 3).forEach((id, i) => stand(id, MORE[i]));
    onStep(step);
    paint();
  }
  function next() {
    const n = STEPS[L.i + 1];
    if (!n || (n === "more" && music.length < 2)) return end(true);
    go(n);
  }
  function end(done) {
    if (L.over) return;
    L.over = true;
    el.classList.remove("show");
    core.endLesson(g);
    onEnd(done, L.step);
  }
  go("walk");
  el.classList.add("show");
  return {
    get step() { return L.step; }, get over() { return L.over; },
    skip() { end(false); },
    // the keys to light: the moving ones, and the note that is wanted
    lit() {
      if (L.over) return { move: [], note: null };
      return { move: L.step === "walk" ? ["right"] : L.step === "sides" ? ["up", "down"].filter((d) => !L.did[d]) : [], note: /^(first|more)$/.test(L.step) ? wantsNow() : null };
    },
    tick(dt) {
      if (L.over) return;
      L.t += dt;
      paint();
      const w = g.wizard, fallen = L.foes.length && !L.foes.some(core.alive);
      if (fallen) L.did.rest = (L.did.rest || 0) + dt;
      if (L.step === "walk" && w.x - L.x0 > WALK) next();
      else if (L.step === "sides") {
        for (const d of ["up", "down"]) if (g.walk[d].size) L.did[d] = true;
        if (L.did.up && L.did.down) { L.did.rest = (L.did.rest || 0) + dt; if (L.did.rest > 0.35) next(); }
      } else if (L.step === "first" && L.did.rest > 1.1) next();
      else if (L.step === "more" && L.did.rest > 0.9) { if (g.coins.length) next(); else end(true); }
      else if (L.step === "coins" && ((!g.coins.length && L.t > 0.4) || L.t > 12)) end(true);
    },
  };
}
