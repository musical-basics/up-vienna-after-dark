// Web MIDI input. Emits noteOn(pitch, velocity) / noteOff(pitch) /
// pedal(down) callbacks.
//
// Two sources feed the same message handler: the browser's Web MIDI inputs,
// and Bluetooth keyboards this page speaks to directly over Web Bluetooth
// (ble-midi.js). A BLE keyboard therefore inherits everything the rest of
// this module does — the input picker, the ghost-retrigger filter, pedal
// collapsing — instead of being a second, thinner path.

import { bleMidi } from "./ble-midi.js";

// Enumerate MIDI inputs without assuming a spec-compliant MIDIInputMap.
// Shims (e.g. the Web MIDI Browser iOS app) return maps whose values() is an
// iterator-like object missing Symbol.iterator, which breaks spread syntax.
function listInputs(inputs) {
  if (!inputs) return [];
  if (typeof inputs.forEach === "function") {
    const out = [];
    inputs.forEach((input) => out.push(input));
    return out;
  }
  const vals = typeof inputs.values === "function" ? inputs.values() : inputs;
  if (Array.isArray(vals)) return vals;
  if (vals && typeof vals[Symbol.iterator] === "function") return [...vals];
  if (vals && typeof vals.next === "function") {
    const out = [];
    for (let r = vals.next(); !r.done; r = vals.next()) out.push(r.value);
    return out;
  }
  return [];
}

// Ghost-retrigger filter: some keyboards (Kawai) occasionally re-send a held
// note as off+on with zero gap mid-hold. A genuine repeated note needs a
// physical lift-and-press (>50ms in measured recordings), so a note-on landing
// within GHOST_MS of the same pitch's note-off is the bug — swallow both
// events and the note continues as if the key never lifted.
const GHOST_MS = 20;

// iPadOS 13+ reports itself as a Mac, hence the touch-point check (same rule
// as analytics.js's detectDevice, kept local so midi.js stays dependency-free)
const isMobile = () =>
  /iPad|iPhone|iPod|Android/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export const midi = {
  onNoteOn: null,
  onNoteOff: null,
  onPedal: null,     // (down) on sustain-pedal transitions only
  onSoftPedal: null, // (down) una corda (CC67) transitions — Expert Mode's soft addon
  onStatus: null,
  onDevices: null,   // (list of {id, name}) whenever devices change
  onActivity: null,  // (id) note-on from ANY input, selected or not — lets the
                     // input picker flash the connection a key press came from
  deviceName: null,
  selectedId: "all", // input id or "all"
  // the input the player SAVED but that is not plugged in right now. main.js
  // sets it when it falls back to listening to everything, so the status line
  // can name the keyboard it is still waiting for instead of quietly passing
  // off the eight IAC buses it found as the player's piano.
  missingName: null,
  filterGhosts: true, // console kill switch: midi.filterGhosts = false
  _inputs: [],
  _ble: [],    // Bluetooth inputs, shaped like Web MIDI ones ({id, name})
  _active: [], // names of the inputs currently feeding the game
  _access: null,
  _bleInitialized: false,
  _pendingOff: new Map(), // pitch -> {t, timer} for a briefly-held note-off
  _pedalDown: false,
  _ucDown: false,

  // Every input the game can listen to, whatever carried it here.
  get allInputs() { return [...this._inputs, ...this._ble]; },

  // Can this device open a Bluetooth pairing dialog at all?
  //   "native"  — the iOS shell's CoreMIDI bridge (the ONLY route on iPad,
  //               where iOS offers no system BLE-MIDI pairing screen and
  //               Safari has neither Web MIDI nor Web Bluetooth)
  //   "web"     — Web Bluetooth (Chrome/Edge desktop, Android, Chrome OS)
  //   null      — no route; do not offer it
  get btMode() {
    if (typeof window !== "undefined" && window.__nativeMIDI?.pairBluetooth) return "native";
    return bleMidi.supported ? "web" : null;
  },

  // Opens the pairing chooser. MUST be called straight from a click: Web
  // Bluetooth rejects a request that isn't inside a user gesture.
  async pairBluetooth() {
    if (this.btMode === "native") {
      window.__nativeMIDI.pairBluetooth();
      return null; // the sheet is native; devices arrive through onstatechange
    }
    const dev = await bleMidi.pair();
    this._syncBle();
    return dev;
  },

  _syncBle() {
    this._ble = bleMidi.list();
    this._wire();
    this.onDevices?.(this.allInputs.map((i) => ({ id: i.id, name: i.name })));
  },

  _initBle() {
    if (!bleMidi.supported || this._bleInitialized) return;
    this._bleInitialized = true;
    bleMidi.onDevices = () => this._syncBle();
    bleMidi.onMessage = (id, bytes, timeStamp) => {
      const use = this.selectedId === "all" || id === this.selectedId;
      this._message({ data: bytes, timeStamp }, use, id);
    };
    // a keyboard the player already granted us reconnects itself
    bleMidi.restore();
  },

  async init() {
    this._initBle();
    if (!navigator.requestMIDIAccess) {
      // On phones and tablets, say NOTHING. "Use Chrome or Edge" is actively
      // wrong on iOS (every browser there is WebKit underneath, so none has
      // Web MIDI), and even a correctly worded "not supported" is a dead-end
      // error about a feature the player cannot obtain — on a device where
      // the microphone and the on-screen keys both work fine. The mobile UI
      // leads with those instead; see NO_MIDI_MOBILE in main.js.
      if (!isMobile()) this._status("Web MIDI not supported. Use Chrome or Edge", false);
      this.onDevices?.(this.allInputs.map((i) => ({ id: i.id, name: i.name })));
      return;
    }
    try {
      if (this._access) this._access.onstatechange = null;
      const access = await navigator.requestMIDIAccess({ sysex: false });
      this._access = access;
      const update = () => {
        this._inputs = listInputs(access.inputs);
        this._wire();
        this.onDevices?.(this.allInputs.map((i) => ({ id: i.id, name: i.name })));
      };
      access.onstatechange = update;
      update();
    } catch (err) {
      // drop any previously-enumerated devices — they are no longer reachable,
      // and leaving them cached makes the UI claim a keyboard is still connected
      this._inputs = [];
      this._access = null;
      this.deviceName = null;
      // status first: listeners paint from the failure reason it reports
      this._status("MIDI access denied: " + err.message, false);
      // a Bluetooth keyboard is not reached through Web MIDI, so it survives
      // a denied permission — don't report it gone
      this.onDevices?.(this._ble.map((i) => ({ id: i.id, name: i.name })));
    }
  },

  async refresh() {
    return this.init();
  },

  select(id) {
    this.selectedId = id || "all";
    this._wire();
  },

  _wire() {
    const active = [];
    for (const input of this._inputs) {
      const use = this.selectedId === "all" || input.id === this.selectedId;
      // unselected inputs stay wired for onActivity only, so the picker can
      // show which physical connection a key press arrives on
      input.onmidimessage = (e) => this._message(e, use, input.id);
      if (use) active.push(input.name);
    }
    // BLE inputs have no per-input handler to attach — one callback delivers
    // them all and checks the selection itself (see _initBle)
    for (const input of this._ble) {
      if (this.selectedId === "all" || input.id === this.selectedId) active.push(input.name);
    }
    this._active = active;
    this.deviceName = active.length ? active.join(", ") : null;
    this.reportStatus();
  },

  // The menu's status pill. Split out of _wire() because the input-source
  // switch repaints it too, and because the wording is a decision rather than
  // a join(): listening to EVERY input is the first-run state, not a
  // description of the player's piano, so once there is more than one
  // connection the pill counts them and points at the picker instead of
  // reciting ten IAC bus names.
  reportStatus() {
    const active = this._active || [];
    if (!active.length) {
      this._status(this.allInputs.length
        ? "Selected MIDI input unavailable. Press ✏️ to pick another"
        : "No MIDI keyboard found. Plug one in, or use mouse/demo", false);
      return;
    }
    // a saved keyboard that is not plugged in: input still works (everything
    // is listened to meanwhile) but the pill names the one that is missing,
    // and it re-selects itself the moment that device comes back
    if (this.missingName) {
      this._status(`🎹 ${this.missingName} not connected. Listening to all inputs`, true);
      return;
    }
    this._status(active.length > 1
      ? `🎹 ${active.length} MIDI devices. Press ✏️ to pick yours`
      : "🎹 " + active[0], true);
  },

  _message(e, use, id) {
    const [status, d1, d2] = e.data;
    const cmd = status & 0xf0;
    if (cmd === 0x90 && d2 > 0) this.onActivity?.(id, d1, d2 / 127, use);
    if (!use) return;
    if (cmd === 0x90 && d2 > 0) {
      const pend = this._pendingOff.get(d1);
      if (pend) {
        clearTimeout(pend.timer);
        this._pendingOff.delete(d1);
        // classify by the events' OS receipt timestamps, never by timer
        // scheduling — a main-thread stall delivers messages in a burst AND
        // delays the flush timer, which would misread a genuine repeat
        // (>=50ms apart at the keyboard) as a ghost and swallow it
        if (e.timeStamp - pend.t <= GHOST_MS) {
          return; // ghost retrigger — the key never lifted, keep it held
        }
        this.onNoteOff?.(d1); // genuine repeat arriving late: off, then on
      }
      this.onNoteOn?.(d1, d2 / 127);
    } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
      if (!this.filterGhosts) { this.onNoteOff?.(d1); return; }
      if (this._pendingOff.has(d1)) return; // duplicate off
      this._pendingOff.set(d1, {
        t: e.timeStamp,
        timer: setTimeout(() => {
          this._pendingOff.delete(d1);
          this.onNoteOff?.(d1);
        }, GHOST_MS),
      });
    } else if (cmd === 0xb0 && d1 === 64) {
      // sustain pedal (CC64). Continuous pedals stream every value change;
      // the game's damper is binary, so collapse to down/up transitions at
      // the MIDI-standard ≥64 threshold — this also keeps replays compact.
      const down = d2 >= 64;
      if (down !== this._pedalDown) {
        this._pedalDown = down;
        this.onPedal?.(down);
      }
    } else if (cmd === 0xb0 && d1 === 67) {
      const down = d2 >= 64;
      if (down !== this._ucDown) {
        this._ucDown = down;
        this.onSoftPedal?.(down);
      }
    }
  },

  _status(text, ok) {
    this.onStatus?.(text, ok);
  },
};
