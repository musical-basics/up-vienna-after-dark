// Three ways in, all the same to the game: a MIDI keyboard, the computer's
// letters (Piano Attack's: A is middle C) and the on-screen keys. Arrow keys
// walk. A key that walks never sounds a note.
import { midi } from "./midi.js";
import { isWhite, letterOf } from "./phrases.js";

export const QWERTY = { KeyZ: 48, KeyX: 50, KeyC: 52, KeyV: 53, KeyB: 55, KeyN: 57, KeyM: 59, KeyA: 60, KeyW: 61, KeyS: 62, KeyE: 63, KeyD: 64, KeyF: 65, KeyT: 66, KeyG: 67, KeyY: 68,
  KeyH: 69, KeyU: 70, KeyJ: 71, KeyK: 72, KeyO: 73, KeyL: 74, KeyP: 75, Semicolon: 76, Quote: 77, BracketRight: 78, Backslash: 79, Comma: 58, Period: 54, Slash: 56 };
const LETTER = Object.fromEntries(Object.entries(QWERTY).map(([c, p]) => [p, c.replace("Key", "").replace("Semicolon", ";").replace("Quote", "'").replace("BracketRight", "]").replace("Backslash", "\\").replace("Comma", ",").replace("Period", ".").replace("Slash", "/")]));
// the computer's letter for a note of this hand (a left-hand level has them an octave lower), or ""
export const letterKey = (p, H) => LETTER[p - H.letters] || "";
const ARROW = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
const WASD = { KeyW: "up", KeyA: "left", KeyS: "down", KeyD: "right" };

// on: { down(midi, vel, from), up(midi, from), arrow(dir, down), command(code) -> true when used }
export function createInput(on) {
  const held = new Map();
  let shift = 0;                                             // the letters, some octaves away (a left-hand level)
  let mode = "piano";
  let status = { text: "", ok: false, devices: [] }, live = false;

  const walkDirOf = (code) => ARROW[code] || (mode === "mouse" ? WASD[code] : null);

  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.code !== "Escape") return;
    const walkDir = walkDirOf(e.code);
    if (walkDir) { if (on.arrow(walkDir, true, e.repeat)) e.preventDefault(); return; }
    if (e.repeat) { if (mode === "piano" && QWERTY[e.code] != null && on.playing()) e.preventDefault(); return; }
    if (on.command(e.code, e)) { e.preventDefault(); return; }
    if (mode !== "piano" || QWERTY[e.code] == null) return;
    const p = QWERTY[e.code] + shift;
    e.preventDefault();
    held.set(e.code, p);
    on.down(p, 0.66, "computer");
  });
  addEventListener("keyup", (e) => {
    const walkDir = walkDirOf(e.code);
    if (walkDir) { on.arrow(walkDir, false); return; }
    on.commandUp?.(e.code);
    if (!held.has(e.code)) return;
    on.up(held.get(e.code), "computer");
    held.delete(e.code);
  });
  addEventListener("blur", () => {
    for (const p of held.values()) on.up(p, "computer");
    held.clear();
    for (const d of Object.values(ARROW)) on.arrow(d, false);
  });

  midi.onNoteOn = (p, v) => on.down(p, v, "midi");
  midi.onNoteOff = (p) => on.up(p, "midi");
  midi.onPedal = (d) => on.pedal?.(d);
  midi.onActivity = (id, pitch, velocity, accepted) => {
    const dev = midi.allInputs.find((i) => i.id === id);
    on.midiActivity?.({ id, name: dev?.name || "MIDI", pitch, velocity, accepted });
  };
  midi.onStatus = (text, ok) => {
    const n = midi.allInputs?.length || 0;
    const unsupported = !navigator.requestMIDIAccess && !midi.btMode;
    const active = midi._active || [];
    const label = ok
      ? (active.length === 1 ? active[0] : `${active.length} MIDI inputs`)
      : unsupported
        ? "Web MIDI not supported in this browser"
        : n
          ? "Chosen MIDI input is not connected"
          : /denied/i.test(text || "")
            ? text
            : "No MIDI keyboard found";
    status = { ...status, ok, unsupported, text: label, raw: text || "" };
    on.status?.(status);
  };
  midi.onDevices = (devices) => { status = { ...status, devices }; on.status?.(status); };

  return {
    get status() { return status; },
    get midi() { return midi; },
    // ask for MIDI (Chrome shows its own question the first time)
    async connect() { if (live) return; live = true; await midi.init().catch(() => {}); },
    // force a fresh scan / reconnect (e.g. from Settings -> Refresh MIDI)
    async refresh() { live = true; await midi.refresh().catch(() => {}); },
    // connect only if that cannot raise a question
    async quiet() { try { const s = await navigator.permissions.query({ name: "midi" }); if (s.state === "granted") await this.connect(); } catch { /* not a Chromium browser */ } },
    select(id) { midi.select(id); },
    setLetters(semitones) { for (const p of held.values()) on.up(p, "computer"); held.clear(); shift = semitones; },
    setMode(m) {
      const next = m === "mouse" ? "mouse" : "piano";
      if (next === mode) return;
      for (const p of held.values()) on.up(p, "computer");
      held.clear();
      for (const d of Object.values(ARROW)) on.arrow(d, false);
      mode = next;
    },
  };
}

/* -------------------------------------------------------- the on-screen keys -- */
export const ARROWS = { left: "M15 4l-8 8 8 8", right: "M9 4l8 8-8 8", up: "M4 15l8-8 8 8", down: "M4 9l8 8 8-8" };
const arrowSvg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROWS[d]}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// H: the hand (config.hands); notes: the notes of the level, a Set
export function buildKeys(el, H, notes, on) {
  el.innerHTML = "";
  // as many keys as the hand has, and as many more as the level's notes ask for
  const lo = Math.min(H.keys[0], ...notes), hi = Math.max(H.keys[1], ...notes), from = isWhite(lo) ? lo : lo - 1, to = isWhite(hi) ? hi : hi + 1, bed = document.createElement("div"), whites = [], map = new Map();
  bed.className = "bed";
  for (let p = from; p <= to; p++) if (isWhite(p)) whites.push(p);
  const ww = 100 / whites.length, dirOf = (p) => Object.keys(H.move).find((d) => H.move[d] === p);
  const make = (p, white) => {
    const k = document.createElement("button"), dir = dirOf(p), mute = !dir && (p < H.low || p > H.high);
    k.type = "button";
    k.tabIndex = -1;
    k.className = (white ? "wk" : "bk") + (dir ? ` mv d-${dir}` : mute ? " mute" : notes.has(p) ? " lvl" : "");
    k.dataset.p = p;
    k.style.left = `${white ? whites.indexOf(p) * ww : (whites.indexOf(p - 1) + 1) * ww - ww * 0.3}%`;
    k.style.width = `${white ? ww : ww * 0.6}%`;
    const let_ = LETTER[p - H.letters] && !dir && !mute ? `<kbd>${LETTER[p - H.letters]}</kbd>` : "";
    k.innerHTML = dir ? `${arrowSvg(dir)}${white ? `<span class="nm">${letterOf(p)}<i>${Math.floor(p / 12) - 1}</i></span>` : ""}` : mute ? "" : white ? `<span class="nm">${letterOf(p)}${p % 12 === 0 ? `<i>${p / 12 - 1}</i>` : ""}</span>${let_}` : let_;
    map.set(p, k);
    return k;
  };
  for (const p of whites) bed.append(make(p, true));
  for (let p = from; p <= to; p++) if (!isWhite(p)) bed.append(make(p, false));
  el.append(bed);
  // the pointer plays; sliding from key to key plays each
  const at = new Map();
  const keyAt = (x, y) => document.elementFromPoint(x, y)?.closest?.("#keys button") || null;
  const press = (id, t, e) => {
    const was = at.get(id);
    if (was === t) return;
    if (was) release(id);
    if (!t) return;
    at.set(id, t);
    const r = t.getBoundingClientRect(), v = 0.5 + 0.35 * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    on.down(+t.dataset.p, v, "screen");
  };
  const release = (id) => { const t = at.get(id); if (!t) return; at.delete(id); on.up(+t.dataset.p, "screen"); };
  el.onpointerdown = (e) => { const t = keyAt(e.clientX, e.clientY); if (!t) return; e.preventDefault(); el.setPointerCapture?.(e.pointerId); press(e.pointerId, t, e); };
  el.onpointermove = (e) => { if (at.has(e.pointerId)) press(e.pointerId, keyAt(e.clientX, e.clientY), e); };
  el.onpointerup = el.onpointercancel = (e) => release(e.pointerId);
  el.oncontextmenu = (e) => e.preventDefault();
  return { map };
}

// the small picture of the four keys and what they do
export function teachPicture(H, done = {}) {
  const M = H.move, right = M.left < H.low, lo = right ? M.left : 64, hi = right ? 60 : Math.max(H.menu, H.health, H.mana), whites = [];
  for (let p = lo; p <= hi; p++) if (isWhite(p)) whites.push(p);
  const w = 64, W = whites.length * w, dirOf = (p) => Object.keys(M).find((d) => M[d] === p);
  let s = `<svg viewBox="-6 -8 ${W + 12} 232" class="tp">`;
  const key = (p, white) => {
    const dir = dirOf(p), mute = !dir && (p < H.low || p > H.high), i = whites.indexOf(white ? p : p - 1);
    const x = white ? i * w + 1 : (i + 1) * w - w * 0.31, ww = white ? w - 2 : w * 0.62, h = white ? 208 : 126;
    s += `<g class="${white ? "w" : "b"} ${dir ? "mv " + dir : mute ? "mute" : "note"} ${dir && done[dir] ? "done" : ""}"><rect x="${x}" y="0" width="${ww}" height="${h}" rx="7"/>`;
    if (dir) s += `<g transform="translate(${x + ww / 2 - 20} ${white ? 138 : 62}) scale(1.66)"><path d="${ARROWS[dir]}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g><text x="${x + ww / 2}" y="${white ? 198 : 52}" text-anchor="middle">${letterOf(p).replace("♯", "♯")}${Math.floor(p / 12) - 1}</text>`;
    else if (p === H.menu) s += `<g transform="translate(${x + ww / 2 - 14} ${white ? 168 : 80})"><path d="M0 4h28M0 13h28M0 22h28" stroke="#ffe1a0" stroke-width="5" stroke-linecap="round"/></g>`;
    else if (p === H.health || p === H.mana) s += `<g transform="translate(${x + ww / 2 - 17} ${white ? 148 : 70}) scale(.72)"><path d="M18 8h12v6l8 14a10 10 0 0 1-9 14H19a10 10 0 0 1-9-14l8-14z" fill="#fff4e8" stroke="#14060c" stroke-width="2"/><path d="M13 28h22a8 8 0 0 1-7 12H20a8 8 0 0 1-7-12z" fill="${p === H.health ? "#e0424e" : "#3f8dee"}"/><path d="M16 8h16" stroke="#f2bd3f" stroke-width="5" stroke-linecap="round"/></g>`;
    else if (p === H.grenade) s += `<g transform="translate(${x + ww / 2} ${white ? 180 : 92})"><circle r="13" fill="#3a3f70" stroke="#ffe1a0" stroke-width="3"/><path d="M6-12q4-8 10-6" stroke="#ffe1a0" stroke-width="3" fill="none"/><circle cx="18" cy="-18" r="4" fill="#ffcf4a"/></g>`;
    else if (!mute && white) s += `<text x="${x + ww / 2}" y="198" text-anchor="middle">${letterOf(p)}${Math.floor(p / 12) - 1}</text>`;
    s += "</g>";
  };
  for (const p of whites) key(p, true);
  for (let p = lo; p <= hi; p++) if (!isWhite(p)) key(p, false);
  return s + "</svg>";
}
