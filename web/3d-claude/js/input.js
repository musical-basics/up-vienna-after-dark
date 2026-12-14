// Three ways to play, all the same to the game: a MIDI keyboard, the computer's letters and the keys on the screen.
// Three ways to walk: the arrows, four keys of the piano at the far end of the playing hand, and the pointer on the stones.
import { midi } from "../../js/midi.js";
import { clamp } from "./util.js";

export const isWhite = (p) => [0, 2, 4, 5, 7, 9, 11].includes(((p % 12) + 12) % 12);
const NAMES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
export const nameOf = (p) => NAMES[((p % 12) + 12) % 12];
export const QWERTY = { KeyZ: 48, KeyQ: 49, KeyX: 50, KeyR: 51, KeyC: 52, KeyV: 53, Period: 54, KeyB: 55, Slash: 56, KeyN: 57, Comma: 58, KeyM: 59, KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68, KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76, Quote: 77, BracketRight: 78, Backslash: 79 };
const FACE = { Semicolon: ";", Quote: "'", BracketRight: "]", Backslash: "\\", Comma: ",", Period: ".", Slash: "/" };
const LETTER = Object.fromEntries(Object.entries(QWERTY).map(([c, p]) => [p, FACE[c] || c.slice(3)]));
export const letterFor = (p, shift) => LETTER[p - shift] || "";
const ARROW = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
// which keys walk for each hand, where its notes may lie, and which keys the picture shows
export const HANDS = {
  r: { name: "Right hand", low: 55, high: 96, keys: [45, 79], move: { left: 45, down: 47, up: 46, right: 48 } },
  l: { name: "Left hand", low: 28, high: 69, keys: [40, 75], move: { left: 71, down: 72, up: 73, right: 74 } },
};

// on: { down(midi, vel, from), up(midi, from), walk(dir, held), command(code, e) -> used, playing() }
export function createInput(on) {
  const held = new Map(); let shift = 0, live = false, status = { ok: false, text: "", devices: [] };
  const letGo = () => { for (const p of held.values()) on.up(p, "computer"); held.clear(); };
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.code !== "Escape") return;
    if (ARROW[e.code]) { if (on.walk(ARROW[e.code], true)) e.preventDefault(); return; }
    if (e.repeat) { if (QWERTY[e.code] != null && on.playing()) e.preventDefault(); return; }
    if (on.command(e.code, e)) { e.preventDefault(); return; }
    if (QWERTY[e.code] == null || !on.playing()) return; const p = QWERTY[e.code] + shift; e.preventDefault(); held.set(e.code, p); on.down(p, 0.68, "computer");
  });
  addEventListener("keyup", (e) => { if (ARROW[e.code]) { on.walk(ARROW[e.code], false); return; } if (!held.has(e.code)) return; on.up(held.get(e.code), "computer"); held.delete(e.code); });
  addEventListener("blur", () => { letGo(); on.blur?.(); });
  midi.onNoteOn = (p, v) => on.down(p, v, "midi"); midi.onNoteOff = (p) => on.up(p, "midi"); midi.onPedal = (d) => on.pedal?.(d);
  midi.onActivity = () => on.heard?.();
  const tell = () => on.status?.(status);
  midi.onStatus = (text, ok) => { const a = midi._active || [], n = midi.allInputs?.length || 0; status = { ...status, ok, text: ok ? (a.length === 1 ? a[0] : `${a.length} pianos`) : !navigator.requestMIDIAccess ? "This browser has no MIDI" : /denied/i.test(text || "") ? "MIDI was not allowed" : n ? "The chosen piano is off" : "No piano found" }; tell(); };
  midi.onDevices = (devices) => { status = { ...status, devices: devices || [] }; tell(); };
  return {
    get status() { return status; },
    async connect() { if (live) return; live = true; await midi.init().catch(() => {}); },
    async refresh() { live = true; await midi.refresh().catch(() => {}); },
    async quiet() { try { const s = await navigator.permissions.query({ name: "midi" }); if (s.state === "granted") await this.connect(); } catch { /* a browser without it */ } },
    select(id) { midi.select(id); }, letters(n) { letGo(); shift = n; }, get shift() { return shift; },
  };
}

const PATH = { left: "M15 4l-8 8 8 8", right: "M9 4l8 8-8 8", up: "M4 15l8-8 8 8", down: "M4 9l8 8 8-8" };
export const arrow = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATH[d]}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// the keys on the screen. span: [lowest, highest]; notes: the ones tonight's cards use
export function buildKeys(el, { span, move, notes, shift }, on) {
  el.innerHTML = ""; const from = isWhite(span[0]) ? span[0] : span[0] - 1, to = isWhite(span[1]) ? span[1] : span[1] + 1, whites = [], map = new Map(), bed = document.createElement("div"); bed.className = "bed"; for (let p = from; p <= to; p++) if (isWhite(p)) whites.push(p); const ww = 100 / whites.length, dirOf = (p) => Object.keys(move).find((d) => move[d] === p);
  const make = (p, white) => { const k = document.createElement("button"), dir = dirOf(p); k.type = "button"; k.tabIndex = -1; k.className = (white ? "wk" : "bk") + (dir ? ` mv d-${dir}` : notes.has(p) ? " lvl" : ""); k.dataset.p = p; k.style.left = `${white ? whites.indexOf(p) * ww : (whites.indexOf(p - 1) + 1) * ww - ww * 0.3}%`; k.style.width = `${white ? ww : ww * 0.6}%`; const l = letterFor(p, shift); k.innerHTML = dir ? arrow(dir) : `${l ? `<kbd>${l}</kbd>` : ""}${white ? `<span class="nm">${nameOf(p)}${p % 12 === 0 ? `<i>${p / 12 - 1}</i>` : ""}</span>` : ""}`; map.set(p, k); return k; };
  for (const p of whites) bed.append(make(p, true)); for (let p = from; p <= to; p++) if (!isWhite(p)) bed.append(make(p, false)); el.append(bed);
  const at = new Map(), keyAt = (x, y) => { const k = document.elementFromPoint(x, y)?.closest?.("button"); return k && el.contains(k) ? k : null; };
  const let_ = (id) => { const t = at.get(id); if (!t) return; at.delete(id); on.up(+t.dataset.p, "screen"); };
  const press = (id, t, e) => { if (at.get(id) === t) return; let_(id); if (!t) return; at.set(id, t); const r = t.getBoundingClientRect(); on.down(+t.dataset.p, 0.5 + 0.35 * clamp((e.clientY - r.top) / r.height), "screen"); };
  el.onpointerdown = (e) => { const t = keyAt(e.clientX, e.clientY); if (!t) return; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ } press(e.pointerId, t, e); };
  el.onpointermove = (e) => { if (at.has(e.pointerId)) press(e.pointerId, keyAt(e.clientX, e.clientY), e); };
  el.onpointerup = el.onpointercancel = (e) => let_(e.pointerId); el.oncontextmenu = (e) => e.preventDefault();
  return { map, dirOf, span: [from, to] };
}
