import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { createPauseState, transitionOnBack, transitionOnResume } from "../web/js/pause-flow.js";

const PW_PATH = "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/ultimatepianist-monorepo/node_modules/.pnpm/playwright@1.62.1/node_modules/playwright/index.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT || PW_PATH);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB = path.join(ROOT, "web");

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function startServer(port) {
  const child = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return { child, url };
    } catch { /* retry */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error("Static server failed to start");
}

test("Title Settings pause-flow: Esc and Done return to title; Esc on title stays screen-back", () => {
  const escOnTitle = transitionOnBack({ screen: "title", pause: createPauseState() });
  assert.equal(escOnTitle.action, "screen-back");

  const fromTitle = { from: "title", confirmExit: false };
  const escInSettings = transitionOnBack({ screen: "pause", pause: fromTitle });
  assert.equal(escInSettings.action, "resume");
  assert.equal(escInSettings.targetScreen, "title");

  const doneInSettings = transitionOnResume(fromTitle);
  assert.equal(doneInSettings.action, "resume");
  assert.equal(doneInSettings.targetScreen, "title");
});

test("E2E: Title Settings button, MIDI device filtering & live test, volume mixer live gain + persistence, and dismissal", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    // Install a mock Web MIDI provider so we can test enumeration, device filtering, refresh, and live note flashes
    await context.addInitScript(() => {
      const makePort = (id, name) => ({ id, name, onmidimessage: null });
      const state = {
        ports: [makePort("kawai-1", "Kawai ES120"), makePort("roland-2", "Roland FP-30X")],
        access: null,
      };
      window.__mockMidi = {
        state,
        addPort(id, name) {
          state.ports.push(makePort(id, name));
        },
        sendNoteOn(id, pitch, vel = 96) {
          const port = state.ports.find((p) => p.id === id);
          if (!port || !port.onmidimessage) return false;
          port.onmidimessage({ data: new Uint8Array([0x90, pitch, vel]), timeStamp: performance.now() });
          return true;
        },
        sendNoteOff(id, pitch) {
          const port = state.ports.find((p) => p.id === id);
          if (!port || !port.onmidimessage) return false;
          port.onmidimessage({ data: new Uint8Array([0x80, pitch, 0]), timeStamp: performance.now() });
          return true;
        },
      };
      navigator.requestMIDIAccess = async () => {
        const inputs = new Map(state.ports.map((p) => [p.id, p]));
        state.access = { inputs, onstatechange: null };
        return state.access;
      };
    });

    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });

    await page.goto(url);
    await page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading").classList.contains("gone"), null, { timeout: 30000 });

    // 1. Title Settings button is visible and clear of back-link & title panel
    const layout = await page.evaluate(() => {
      const r = (sel) => {
        const b = document.querySelector(sel).getBoundingClientRect();
        return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height };
      };
      return {
        btn: r("#btn-title-settings"),
        back: r(".back-link"),
        panel: r("#title .panel"),
        label: document.querySelector("#btn-title-settings").textContent.trim(),
      };
    });
    const overlaps = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
    assert.equal(layout.label, "Settings");
    assert.ok(layout.btn.w > 70 && layout.btn.h > 28, "Settings button must have visible label and hit area");
    assert.ok(!overlaps(layout.btn, layout.back), "Settings button must not overlap Back link");
    assert.ok(!overlaps(layout.btn, layout.panel), "Settings button must not overlap Title panel on desktop");

    // 2. Clicking Settings opens the modal from Title, keeps Title visible behind it
    await page.click("#btn-title-settings");
    await page.waitForSelector("#pause.show");
    const opened = await page.evaluate(() => ({
      screen: __vad.G.screen,
      from: __vad.G.pauseState.from,
      head: document.getElementById("pause-head").textContent,
      resumeText: document.getElementById("btn-resume").textContent,
      linksHidden: document.getElementById("pause-links").hidden,
      titleVisible: document.getElementById("title").classList.contains("show"),
      midiRowVisible: !document.getElementById("opt-midi-row").hidden,
    }));
    assert.deepEqual(opened, {
      screen: "pause",
      from: "title",
      head: "Settings",
      resumeText: "Done",
      linksHidden: true,
      titleVisible: true,
      midiRowVisible: true,
    });

    // 3. MIDI device list, Refresh MIDI, device filtering ("all" vs specific ID), and live note flash
    await page.waitForFunction(() => document.querySelectorAll("#opt-midi option").length === 3);
    const initialOptions = await page.evaluate(() => [...document.querySelectorAll("#opt-midi option")].map((o) => ({ v: o.value, t: o.textContent })));
    assert.deepEqual(initialOptions, [
      { v: "all", t: "All MIDI inputs" },
      { v: "kawai-1", t: "Kawai ES120" },
      { v: "roland-2", t: "Roland FP-30X" },
    ]);

    // Add a 3rd MIDI port and click Refresh MIDI
    await page.evaluate(() => window.__mockMidi.addPort("yamaha-3", "Yamaha P-125"));
    await page.click("#btn-midi-refresh");
    await page.waitForFunction(() => document.querySelectorAll("#opt-midi option").length === 4);

    // With "all" selected, both kawai-1 and roland-2 pass through to onNoteOn and flash live readout
    const allMidiTest = await page.evaluate(() => {
      const seen = [];
      const orig = __vad.input.midi.onNoteOn;
      __vad.input.midi.onNoteOn = (p, v) => { seen.push(p); orig?.(p, v); };
      window.__mockMidi.sendNoteOn("kawai-1", 60, 100);
      const pill1 = document.getElementById("midi-test-note").textContent;
      window.__mockMidi.sendNoteOn("roland-2", 64, 100);
      const pill2 = document.getElementById("midi-test-note").textContent;
      __vad.input.midi.onNoteOn = orig;
      return { seen, pill1, pill2, screen: __vad.G.screen };
    });
    assert.deepEqual(allMidiTest.seen, [60, 64], "All MIDI inputs accepts notes from every device");
    assert.match(allMidiTest.pill1, /C4.*Kawai ES120/);
    assert.match(allMidiTest.pill2, /E4.*Roland FP-30X/);
    assert.equal(allMidiTest.screen, "pause", "Playing C4 in Title Settings must NOT dismiss Settings");

    // Select specific device "kawai-1" -> roland-2 is ignored while kawai-1 passes through
    await page.selectOption("#opt-midi", "kawai-1");
    const filteredTest = await page.evaluate(() => {
      const seen = [];
      const orig = __vad.input.midi.onNoteOn;
      __vad.input.midi.onNoteOn = (p, v) => { seen.push(p); orig?.(p, v); };
      window.__mockMidi.sendNoteOn("roland-2", 67, 100);
      const ignoredPill = document.getElementById("midi-test-note").textContent;
      const ignoredCls = document.getElementById("midi-test-note").classList.contains("ignored");
      window.__mockMidi.sendNoteOn("kawai-1", 69, 100);
      const okPill = document.getElementById("midi-test-note").textContent;
      const okCls = document.getElementById("midi-test-note").classList.contains("flash");
      __vad.input.midi.onNoteOn = orig;
      return {
        seen,
        ignoredPill,
        ignoredCls,
        okPill,
        okCls,
        storedMidi: JSON.parse(localStorage.getItem("vienna-after-dark-cc")).midi,
        selectedId: __vad.input.midi.selectedId,
      };
    });
    assert.deepEqual(filteredTest.seen, [69], "Unselected MIDI port must be ignored");
    assert.match(filteredTest.ignoredPill, /Ignored:.*G4.*Roland FP-30X/);
    assert.equal(filteredTest.ignoredCls, true);
    assert.match(filteredTest.okPill, /A4.*Kawai ES120/);
    assert.equal(filteredTest.okCls, true);
    assert.equal(filteredTest.storedMidi, "kawai-1");
    assert.equal(filteredTest.selectedId, "kawai-1");

    // 4. Every volume slider updates live gain, numeric readout, mute toggle, and persists across reload & in-game pause
    const setSlider = async (sel, val) => {
      await page.locator(sel).evaluate((el, v) => {
        el.value = String(v);
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }, val);
    };
    await setSlider("#vol-master", 80);
    await setSlider("#vol-title-music", 40);
    await setSlider("#vol-music", 55);
    await setSlider("#vol-piano", 65);
    await setSlider("#vol-sfx", 30);

    const liveAudio = await page.evaluate(() => ({
      masterOut: document.getElementById("vol-master-n").textContent,
      titleOut: document.getElementById("vol-title-music-n").textContent,
      musicOut: document.getElementById("vol-music-n").textContent,
      pianoOut: document.getElementById("vol-piano-n").textContent,
      sfxOut: document.getElementById("vol-sfx-n").textContent,
      masterVol: __vad.audio.masterVol,
      galopVol: __vad.galop.volume,
      musicVol: __vad.music.volume,
      pianoMix: __vad.audio.mix.player,
      sfxVol: __vad.sfx.volume,
      stored: JSON.parse(localStorage.getItem("vienna-after-dark-cc")),
    }));
    assert.equal(liveAudio.masterOut, "80%");
    assert.equal(liveAudio.titleOut, "40%");
    assert.equal(liveAudio.musicOut, "55%");
    assert.equal(liveAudio.pianoOut, "65%");
    assert.equal(liveAudio.sfxOut, "30%");
    assert.ok(Math.abs(liveAudio.masterVol - 0.8) < 1e-6);
    assert.ok(liveAudio.galopVol > 0 && liveAudio.galopVol < 0.2, `expected lowered live galop volume, got ${liveAudio.galopVol}`);
    assert.ok(Math.abs(liveAudio.musicVol - 0.55) < 1e-6);
    assert.ok(Math.abs(liveAudio.pianoMix - 0.65 * 1.15) < 1e-4);
    assert.ok(Math.abs(liveAudio.sfxVol - 0.3) < 1e-6);
    assert.equal(liveAudio.stored.master, 80);
    assert.equal(liveAudio.stored.titleMusic, 40);
    assert.equal(liveAudio.stored.music, 55);
    assert.equal(liveAudio.stored.piano, 65);
    assert.equal(liveAudio.stored.sfx, 30);

    // Quick mute toggle mutes to 0% and unmutes back to 40%
    await page.click('.vol-mute[data-mute="titleMusic"]');
    const mutedState = await page.evaluate(() => ({ opt: __vad.opt.titleMusic, galop: __vad.galop.volume, out: document.getElementById("vol-title-music-n").textContent }));
    assert.deepEqual(mutedState, { opt: 0, galop: 0, out: "0%" });
    await page.click('.vol-mute[data-mute="titleMusic"]');
    const unmutedState = await page.evaluate(() => ({ opt: __vad.opt.titleMusic, out: document.getElementById("vol-title-music-n").textContent }));
    assert.deepEqual(unmutedState, { opt: 40, out: "40%" });

    // 5. Dismissal paths: Esc, Close button (✕), backdrop click, and Done button
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => __vad.G.screen === "title" && !document.getElementById("pause").classList.contains("show"));

    await page.click("#btn-title-settings");
    await page.waitForSelector("#pause.show");
    await page.click("#btn-pause-close");
    await page.waitForFunction(() => __vad.G.screen === "title");

    await page.click("#btn-title-settings");
    await page.waitForSelector("#pause.show");
    await page.mouse.click(12, 12); // dimmed backdrop outside panel
    await page.waitForFunction(() => __vad.G.screen === "title");

    await page.click("#btn-title-settings");
    await page.waitForSelector("#pause.show");
    await page.click("#btn-resume");
    await page.waitForFunction(() => __vad.G.screen === "title");

    // 6. Reload preserves every setting and syncs into in-game Pause menu
    await page.reload();
    await page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading").classList.contains("gone"), null, { timeout: 30000 });
    await page.evaluate(() => { __vad.opt.taught.r = true; __vad.play(1); });
    await page.waitForFunction(() => __vad.G.screen === "play");
    await page.keyboard.press("Escape");
    await page.waitForSelector("#pause.show");

    const inGameSync = await page.evaluate(() => ({
      head: document.getElementById("pause-head").textContent,
      resumeText: document.getElementById("btn-resume").textContent,
      linksHidden: document.getElementById("pause-links").hidden,
      master: document.getElementById("vol-master").value,
      titleMusic: document.getElementById("vol-title-music").value,
      music: document.getElementById("vol-music").value,
      piano: document.getElementById("vol-piano").value,
      sfx: document.getElementById("vol-sfx").value,
      midi: __vad.opt.midi,
      masterVol: __vad.audio.masterVol,
      sfxVol: __vad.sfx.volume,
    }));
    assert.deepEqual(inGameSync, {
      head: "Paused",
      resumeText: "Go on",
      linksHidden: false,
      master: "80",
      titleMusic: "40",
      music: "55",
      piano: "65",
      sfx: "30",
      midi: "kawai-1",
      masterVol: 0.8,
      sfxVol: 0.3,
    });

    assert.deepEqual(errors, [], `Unexpected browser errors: ${errors.join(" | ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});

test("Phone portrait (390x844): Title Settings button and modal fit with zero overlap or horizontal clipping", async () => {
  const port = await freePort();
  const { child: server, url } = await startServer(port);
  const browser = await chromium.launch({ channel: "chrome", headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error") errors.push(`console.error: ${m.text()}`); });

    await page.goto(url);
    await page.waitForFunction(() => window.__vad?.ready && document.getElementById("loading").classList.contains("gone"), null, { timeout: 30000 });

    const mobileTitle = await page.evaluate(() => {
      const r = (sel) => {
        const b = document.querySelector(sel).getBoundingClientRect();
        return { l: b.left, t: b.top, r: b.right, b: b.bottom };
      };
      return { btn: r("#btn-title-settings"), back: r(".back-link"), h1: r("#title h1") };
    });
    const overlaps = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
    assert.ok(mobileTitle.btn.r <= 390 && mobileTitle.btn.l >= 0, "Settings button stays within viewport on phone");
    assert.ok(!overlaps(mobileTitle.btn, mobileTitle.back), "Settings button must not overlap Back link on phone");
    assert.ok(!overlaps(mobileTitle.btn, mobileTitle.h1), "Settings button must not overlap title heading on phone");

    await page.click("#btn-title-settings");
    await page.waitForSelector("#pause.show");
    const mobileModal = await page.evaluate(() => {
      const panel = document.querySelector("#pause .panel");
      const b = panel.getBoundingClientRect();
      return { l: b.left, r: b.right, t: b.top, b: b.bottom, scrollW: panel.scrollWidth, clientW: panel.clientWidth };
    });
    assert.ok(mobileModal.l >= 0 && mobileModal.r <= 390, `Modal must fit horizontally on phone: ${JSON.stringify(mobileModal)}`);
    assert.ok(mobileModal.scrollW <= mobileModal.clientW + 2, `Modal must not overflow horizontally: ${JSON.stringify(mobileModal)}`);
    assert.deepEqual(errors, [], `Unexpected phone errors: ${errors.join(" | ")}`);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});
