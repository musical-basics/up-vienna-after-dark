// Bluetooth LE MIDI, spoken directly by the browser (Web Bluetooth).
//
// WHY this exists rather than "just pair it in the OS". Web MIDI only ever
// sees what the operating system has already paired and exposed, and the two
// places players actually get stuck are exactly the two places that fails:
//
//   * Android / Chrome OS — Chrome's Web MIDI does not enumerate BLE
//     keyboards at all, paired or not. Web Bluetooth is the only route.
//   * iPad / iPhone — iOS has NO system screen for pairing a Bluetooth MIDI
//     keyboard (macOS has Audio MIDI Setup; iOS has nothing in Settings; the
//     Bluetooth pane deliberately ignores BLE-MIDI peripherals). An app has
//     to present CABTMIDICentralViewController. Safari has neither Web MIDI
//     nor Web Bluetooth, so on iPad *in a browser* this is unreachable and
//     the native shell's bridge is the answer — see midi.pairBluetooth().
//
// On desktop Chrome/Edge, where Web MIDI does see an OS-paired keyboard, this
// is still the shorter road: no trip through system settings, and the device
// arrives named and selected.
//
// The wire format (BLE-MIDI 1.0) is NOT raw MIDI. Every packet opens with a
// header byte carrying the top 6 bits of a 13-bit millisecond timestamp, and
// each MIDI message inside is preceded by a low-timestamp byte. Both marker
// bytes have bit 7 set, exactly like a status byte, so a parser that just
// strips high bits or hands the buffer to a MIDI reader produces garbage
// notes. Several messages may share a packet, running status is allowed, and
// SysEx may straddle packets (we drop it — nothing here consumes it).

const MIDI_SERVICE = "03b80e5a-ede8-4b33-a751-6ce34ec4c700";
const MIDI_CHAR = "7772e5db-3868-4112-a1a9-f2669d106bf3";

// how many data bytes follow a status byte
function dataLen(status) {
  if (status >= 0xf8) return 0;             // system real-time
  switch (status & 0xf0) {
    case 0x80: case 0x90: case 0xa0: case 0xb0: case 0xe0: return 2;
    case 0xc0: case 0xd0: return 1;
    case 0xf0:
      if (status === 0xf1 || status === 0xf3) return 1;
      if (status === 0xf2) return 2;
      return 0;
    default: return 0;
  }
}

export const bleMidi = {
  // Web Bluetooth is Chromium-only, and it is absent on iOS in every browser
  // (they are all WebKit underneath). Nothing here should be shown when this
  // is false — an offer to pair that cannot pair is worse than no offer.
  get supported() {
    return typeof navigator !== "undefined" && !!navigator.bluetooth;
  },

  onMessage: null,   // (deviceId, Uint8Array bytes, timeStampMs)
  onDevices: null,   // (list of {id, name}) whenever a device connects/drops
  onStatus: null,    // (text, ok)

  _devices: new Map(), // id -> {device, char, name}

  list() {
    return [...this._devices.values()].map((d) => ({ id: d.id, name: d.name }));
  },

  // Opens the browser's own device chooser — must be called from a user
  // gesture or Chrome rejects it outright.
  async pair() {
    if (!this.supported) throw new Error("This browser has no Web Bluetooth");
    const device = await navigator.bluetooth.requestDevice({
      filters: [{ services: [MIDI_SERVICE] }],
      optionalServices: [MIDI_SERVICE],
    });
    await this._connect(device);
    return { id: device.id, name: device.name || "Bluetooth MIDI" };
  },

  // Devices the player has already granted us. Chrome keeps that grant across
  // sessions but will NOT reconnect on its own, so this is what makes a
  // keyboard paired last week simply work today. getDevices() is behind a flag
  // in some builds, hence the guard: no permission API, no silent reconnect,
  // and the player pairs again — never an error.
  async restore() {
    if (!this.supported || !navigator.bluetooth.getDevices) return;
    let known = [];
    try { known = await navigator.bluetooth.getDevices(); }
    catch { return; }
    for (const device of known) {
      // don't hold the caller up: a powered-off keyboard never resolves
      this._connect(device).catch(() => { /* not switched on — ignore */ });
    }
  },

  async _connect(device) {
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(MIDI_SERVICE);
    const char = await service.getCharacteristic(MIDI_CHAR);
    const id = "ble:" + device.id;
    const name = (device.name || "Bluetooth MIDI") + " (Bluetooth)";
    const state = { id, name, device, char, base: 0, lastTs: -1, wraps: 0, run: 0 };
    char.addEventListener("characteristicvaluechanged", (e) => {
      this._packet(state, new Uint8Array(e.target.value.buffer));
    });
    await char.startNotifications();
    device.addEventListener("gattserverdisconnected", () => {
      this._devices.delete(id);
      this.onDevices?.(this.list());
      this.onStatus?.(`🎹 ${device.name || "Bluetooth keyboard"} disconnected`, false);
      // a BLE keyboard drops constantly (sleep, range, a passing microwave);
      // reconnecting quietly is the difference between "flaky" and "fine"
      this._retry(device, 0);
    });
    this._devices.set(id, state);
    this.onDevices?.(this.list());
    this.onStatus?.("🎹 " + name, true);
  },

  _retry(device, attempt) {
    if (attempt > 6) return; // ~2 minutes of trying, then let it be
    const wait = Math.min(30000, 1000 * Math.pow(2, attempt));
    setTimeout(() => {
      if (this._devices.has("ble:" + device.id)) return; // came back another way
      this._connect(device).catch(() => this._retry(device, attempt + 1));
    }, wait);
  },

  // Reconstruct a monotonic millisecond clock from the packet's 13-bit
  // timestamps. This matters: midi.js's ghost-note filter classifies an
  // off/on pair by the GAP between their timestamps, and BLE delivers several
  // messages in one notification — stamping them all with performance.now()
  // would collapse every gap to zero and make the filter swallow genuine
  // repeated notes. The device's own timestamps keep the spacing; the arrival
  // time only anchors it.
  _stamp(st, ts) {
    if (st.lastTs >= 0 && ts < st.lastTs) st.wraps++;   // 13 bits ⇒ wraps at 8.192s
    st.lastTs = ts;
    const dev = st.wraps * 8192 + ts;
    const now = performance.now();
    if (st.base === 0) st.base = now - dev;
    // drift correction: BLE clocks and performance.now() disagree over time,
    // and a stamp in the future would backdate a note the game has not seen
    const t = st.base + dev;
    if (t > now || now - t > 1000) { st.base = now - dev; return now; }
    return t;
  },

  _packet(st, buf) {
    if (buf.length < 3 || !(buf[0] & 0x80)) return;
    const tsHigh = (buf[0] & 0x3f) << 7;
    let i = 1;
    let stamp = performance.now();
    while (i < buf.length) {
      // a timestamp-low byte introduces a message; running status may follow
      // the previous message directly, with no timestamp of its own
      if (buf[i] & 0x80) {
        stamp = this._stamp(st, tsHigh | (buf[i] & 0x7f));
        i++;
        if (i >= buf.length) break;
      }
      let status;
      if (buf[i] & 0x80) { status = buf[i]; i++; } else { status = st.run; }
      if (!status) return;                       // no running status to fall back on
      if (status === 0xf0) {                     // SysEx: skip to its end byte
        while (i < buf.length && buf[i] !== 0xf7) i++;
        i++;
        st.run = 0;
        continue;
      }
      if (status < 0xf0) st.run = status;        // real-time never sets it
      const need = dataLen(status);
      if (i + need > buf.length) return;         // truncated packet
      const msg = new Uint8Array(1 + need);
      msg[0] = status;
      for (let k = 0; k < need; k++) msg[1 + k] = buf[i + k] & 0x7f;
      i += need;
      this.onMessage?.(st.id, msg, stamp);
    }
  },
};
