// VIENNA AFTER DARK, the page: screens, input, sound, and the loop that feeds
// the rules (core.js) and shows them in the toy town.
import { CONFIG } from "./config.js";
import { letterOf, nameOf, buildPhrase } from "./phrases.js";
import { compileLevels, compileLevel, settingsOf } from "./levels.js";
import * as core from "./core.js";
import { engrave, paint } from "./notation.js";
import { createStage } from "./stage.js";
import { createCards } from "./cards.js";
import { createInput, buildKeys, teachPicture } from "./input.js";
import { createLesson } from "./lesson.js";
import { createSfx } from "./sfx.js";
import { createMusic } from "./music.js";
import { audio } from "./audio.js";
import * as camp from "./campaign.js";
import { nameOfCard } from "./powers.js";
import { createCampaignUI } from "./campaign-ui.js";
import { createNav } from "./nav.js";
import { createPauseState, transitionOnBack, transitionOnResume, transitionOnCancelExit, transitionOnConfirmExit } from "./pause-flow.js";
import { isChestLevel, createTreasureRun, stepTreasure, treasureNoteOn, treasureKeyboardSvg, chestCoins } from "./treasure.js";
import * as con from "./convert.js";
import { SHELF as WIZARDS } from "./art/toys-figures3.js";      // the seven wizards, and the priest
import { CARD, DROP, SPELL, SHOP as SHOPI, GHOST } from "./icons.js";
import { ARTS } from "./art/index.js";
import { diag } from "./diag.js";
import { KIND, clamp, TAU } from "./art/kit.js";
import { startPlayClock, mayPlay, playTouch } from "./play-clock.js";
import { track, SUPABASE } from "./analytics.js";
import { CAMPAIGNS, campaignOf, isPiece, released } from "./campaigns.js";
import { createForestMap } from "./elise-map.js";
import { createMarshMap } from "./feux-map.js";
import { WORDS as MUSIC_BOX, heard as musicBoxHeard } from "./bosses/music-box.js";
import { WORDS as CUCKOO, heard as cuckooHeard } from "./bosses/cuckoo.js";
import { WORDS as WISPS, heard as wispHeard } from "./bosses/wisp.js";
import { account } from "./account.js";
import { createSaves, charsOf } from "./saves.js";
import { compileStops, afterStop } from "./boss-stops.js";
import { WORDS as BOSS_WORDS, bellOf } from "./bosses/words.js";
import { steamGate, steamLine, demoLine } from "./steam.js";

const $ = (id) => document.getElementById(id);
const Q = new URLSearchParams(location.search);
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const body = document.body;
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const UPRIGHT = matchMedia("(orientation: portrait) and (max-width: 600px)");      // a phone held upright (the same query as in game.css)
const VAD_BUILD = "2026-12-03-saves-1";
window.addEventListener("error", (e) => diag("info", "window.error", e.message, e.filename, e.lineno, e.error?.stack));      // the browser prints these itself; with ?diag=1, with more
window.addEventListener("unhandledrejection", (e) => diag("info", "unhandledrejection", e.reason?.stack || e.reason));

/* ------------------------------------------------------------ what is kept -- */
const KEY = "vienna-after-dark-cc";
const kept = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
const clampPct = (v, fallback) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback; };
const opt = { fire: CONFIG.fire, letters: "auto", keys: "on", fps: "on", moves: null, zoom: 1, taught: {}, master: 100, titleMusic: null, piano: 85, sfx: 70, music: 85, midi: "all", tips: [], toldCoins: false, told: {}, difficulty: "normal", control: "piano", ...kept };
opt.master = clampPct(opt.master, 100);
opt.music = clampPct(opt.music, 85);
opt.titleMusic = kept.titleMusic != null ? clampPct(opt.titleMusic, opt.music) : opt.music;
opt.piano = clampPct(opt.piano, 85);
opt.sfx = clampPct(opt.sfx, 70);
if (opt.fireSet !== 2) { opt.fire = CONFIG.fire; opt.fireSet = 2; }      // the default changed to each note (#2062): a charge kept from before it goes with it, once
if (Q.get("fire") === "each" || Q.get("fire") === "charge") opt.fire = Q.get("fire");
if (LOCAL && CONFIG.difficulty?.[Q.get("difficulty")]) opt.difficulty = Q.get("difficulty");
if (LOCAL && CONFIG.controls?.[Q.get("control")]) opt.control = Q.get("control");
if (!CONFIG.difficulty?.[opt.difficulty]) opt.difficulty = "normal";
if (!CONFIG.controls?.[opt.control]) opt.control = "piano";
if (CAMPAIGNS[Q.get("campaign")]) opt.campaign = Q.get("campaign");
if (!CAMPAIGNS[opt.campaign]) opt.campaign = "vienna";
// the moving keys are chosen for each hand. A choice made before that he never touched ("c") goes with the new
// defaults; one he made himself ("b", or an answer for one hand) stays
opt.moves = opt.moves === "b" ? { r: "b", l: "b" } : { ...CONFIG.moves.first, ...(opt.moves && typeof opt.moves === "object" ? opt.moves : {}) };
for (const h of ["r", "l"]) if (!CONFIG.moves[opt.moves[h]] || opt.moves[h] === "first") opt.moves[h] = CONFIG.moves.first[h];
if (Q.get("moves") === "b" || Q.get("moves") === "c") opt.moves = { r: Q.get("moves"), l: Q.get("moves") };
if (Q.has("zoom")) opt.zoom = +Q.get("zoom");
opt.zoom = Math.min(CONFIG.zoom.most, Math.max(1, +opt.zoom || 1));
const ART = LOCAL && /^[123]$/.test(Q.get("art") || "") ? +Q.get("art") : 3;                     // one look; the others only on localhost
const SHOES = LOCAL && /^[1-5]$/.test(Q.get("shoes") || "") ? +Q.get("shoes") : 0;
const WIZARD = LOCAL && /^[1-8]$/.test(Q.get("wizard") || "") ? +Q.get("wizard") : 0;                // 0: the campaign's own
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(opt)); } catch { /* a private window */ } };

/* ------------------------------------------------------------ the campaign -- */
// what is kept of a run through the levels, per campaign (Vienna, Für Elise, Feux follets: campaigns.js) and per player (2026-12-03): a signed-in
// account's on the server and in this browser under that account's own key, a guest's in this browser (saves.js; who is
// signed in: account.js). Every character has a run of his own, like an alt (2026-12-04): another one picked is his own
// run, or a new one at level 1 with nothing carried over (switchTo). The options (opt, above) stay this browser's. A level
// asked for by its address (?level=) is played outside of it, with the cards, allies and staff the address gives
let CAMPAIGN = opt.campaign;
const campaignId = () => (CAMPAIGNS[CAMPAIGN] ? CAMPAIGN : "vienna");
let run = null;
account.start();                                                                        // asked while the levels load
const saves = createSaves({
  campaigns: CAMPAIGNS, account, url: SUPABASE.url, anon: SUPABASE.anon, fetch: (...a) => fetch(...a),
  ...charsOf(CONFIG.wizards),                         // a run for each character; an old single run goes to its own (saves.js)
  storage: (() => { try { return localStorage; } catch { return null; } })(),
  log: (...a) => diag("info", "saves", ...a),
});
const readRun = (id = campaignId(), n = 0) => { try { return camp.revive(saves.read(id, n), CONFIG, id); } catch { return null; } };
const saveRun = (id = campaignId()) => { if (G.loose) return; saves.write(id, run); };
const freshRun = (n = saves.current(campaignId())) => { const r = camp.newRun((Math.floor(Math.random() * 1e6) + 1) | 0); r.wizard = CONFIG.wizards[n] ? n : 1; return r; };
// another character: his own run, or a new one at level 1 with nothing carried over; the one left keeps his
function switchTo(n) {
  if (!CONFIG.wizards[n] || !run || run.wizard === n) return;
  if (G.loose) { run.wizard = n; return; }
  saveRun();
  run = readRun(campaignId(), n) || freshRun(n);
  saveRun();
  G.level = run.reached;
  diag("info", "character", { wizard: CONFIG.wizards[n].id, level: run.xp.level, reached: run.reached });
}
// every character's run in this campaign, for the shelf of wizards: { wizard number: run }
const roster = () => { const all = saves.roster(campaignId()); if (run && !G.loose) all[run.wizard] = run; return all; };
const begun = () => run.won.length > 0 || run.reached > 1;
function looseRun(level) {
  const r = camp.newRun(+Q.get("seed") || 5);
  for (const part of (Q.get("cards") || "").split(",")) { const [id, n] = part.split(":"); if (CONFIG.cards.list[id]) r.cards[id] = +n || 1; }
  const upTo = levelOf(level)?.strength ?? level;            // a boss stop: as strong as its strength
  if (Q.get("kit")) for (let n = 1; n < upTo; n++) { const o = camp.offer(CONFIG, r, n); r.todo = ["cards:" + n]; camp.pick(CONFIG, r, n, o[0]); if (levelOf(n).recruit) { r.won.push(n); camp.enlist(CONFIG, r, n, ["swordsman", "swordsman"]); } r.xp.level += 1; }
  const a = +Q.get("allies") || 0;
  for (let i = 0; i < a; i++) r.allies.push({ id: "a" + r.nextAlly, kind: "swordsman", name: camp.NAMES[(r.nextAlly++ - 1) % camp.NAMES.length], power: 1.4 });
  for (const part of (Q.get("shop") || "").split(",")) { const [id, n] = part.split(":"), t = camp.thing(CONFIG, id); if (t) { if (t.shelf === "items") r.bag[id] = +n || 1; else if (!t.unit) r.shop[id] = +n || 1; } }
  for (const part of (Q.get("party") || "").split(",")) if (CONFIG.allies.kinds[part]) r.allies.push({ id: "a" + r.nextAlly, kind: part, name: camp.NAMES[(r.nextAlly++ - 1) % camp.NAMES.length], power: 1.3 });
  for (const who of (Q.get("ghosts") || "").split(",")) if (CONFIG.ghosts[who]) r.ghosts[who] = true;
  if (Q.get("kit")) for (const [who, K] of Object.entries(CONFIG.ghosts)) if (K.level < upTo) r.ghosts[who] = true;
  if (Q.get("along") != null) r.along = Q.get("along").split(",").filter((who) => r.ghosts[who]);      // who comes along (else the first two)
  r.gold = +Q.get("coins") || 0;
  r.staff = Math.min(3, +Q.get("staff") || 0);
  r.reached = level;
  return r;
}
const wizardNow = () => WIZARD || (run ? run.wizard : 1);

/* --------------------------------------------------------------- the state -- */
const G = {
  screen: "load", game: null, level: 1, art: null, arts: new Map(), engraved: new Map(),
  stage: createStage(), cards: createCards(CONFIG), view: null, t: 0, last: 0, down: new Map(),
  toastT: 0, bannerT: 0, kills: 0, fps: 60, frames: 0, slow: 0, quality: 1, pressed: false, seed: 0, endShown: false, shownAt: 0, tips: [], loose: false,
  pauseState: createPauseState(),
  mouse: { lx: 0, ly: 0, ax: 0, az: 0.5, ah: 0, active: false, hover: null },
  handSwitchOpen: 0,
  treasure: null,
};
const sfx = createSfx(audio);
const music = createMusic(audio, CONFIG.music);                                        // the settings' music
const galop = new Audio("music/lamplighters-galop.mp3");                              // the title's
galop.loop = true; galop.preload = "auto"; galop.volume = 0;
let galopTo = 0;
const levelOf = (n) => CONFIG.levels.find((l) => l.n === n) || (CONFIG.stops || []).find((l) => l.n === n);     // or a boss stop (boss-stops.js)
const nextOf = (n) => CONFIG.levels.find((l) => l.n > n) || null;

/* ------------------------------------------------------------------- sound -- */
const VOL_ON_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4.5v14l-5-4.5H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const VOL_OFF_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h4l5-4.5v14l-5-4.5H4z" fill="currentColor"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
const mutePrev = {};
const galopScreen = () => /^(title|shop|map|wizards)$/.test(G.screen) || (G.screen === "pause" && (G.pauseState.from === "shop" || G.pauseState.from === "title"));
const galopVol = () => 0.42 * (opt.titleMusic / 85) ** 1.2 * (opt.master / 100);
function syncGalopVolume({ immediate = false } = {}) {
  if (galopTo > 0 || (galopScreen() && G.pressed)) {
    galopTo = clamp(galopVol());
    if (galopTo > 0 && galop.paused && G.pressed) galop.play().catch(() => {});
    if (immediate) galop.volume = galopTo;
  }
}
const AUDIO_CHANNELS = {
  master:     { slider: "vol-master",      out: "vol-master-n",      def: 100, apply: (v, opts) => { audio.setMaster(v / 100); syncGalopVolume(opts); } },
  titleMusic: { slider: "vol-title-music", out: "vol-title-music-n", def: 85,  apply: (_v, opts) => { syncGalopVolume(opts); } },
  music:      { slider: "vol-music",       out: "vol-music-n",       def: 85,  apply: (v) => { music.setVolume(v / 100); if ($("title-vol-music")) $("title-vol-music").value = v; } },
  piano:      { slider: "vol-piano",       out: "vol-piano-n",       def: 85,  apply: (v) => { audio.setMix("player", (v / 100) * 1.15); } },
  sfx:        { slider: "vol-sfx",         out: "vol-sfx-n",         def: 70,  apply: (v) => { sfx.setVolume(v / 100); } },
};
function paintVolumeControls() {
  for (const [key, ch] of Object.entries(AUDIO_CHANNELS)) {
    const val = opt[key];
    const sl = $(ch.slider), out = $(ch.out), btn = document.querySelector(`.vol-mute[data-mute="${key}"]`);
    if (sl) sl.value = val;
    if (out) out.textContent = `${val}%`;
    if (btn) {
      const muted = val === 0;
      const keyState = muted ? "1" : "0";
      btn.classList.toggle("muted", muted);
      btn.setAttribute("aria-pressed", muted ? "true" : "false");
      if (btn.dataset.muted !== keyState) {
        btn.dataset.muted = keyState;
        btn.innerHTML = muted ? VOL_OFF_SVG : VOL_ON_SVG;
      }
    }
  }
  if ($("title-vol-music")) $("title-vol-music").value = opt.music;
}
function setChannelVolume(key, val, { immediate = false, persist = true } = {}) {
  const ch = AUDIO_CHANNELS[key];
  if (!ch) return;
  opt[key] = clampPct(val, ch.def);
  if (opt[key] > 0) mutePrev[key] = opt[key];
  ch.apply(opt[key], { immediate });
  paintVolumeControls();
  if (persist) save();
}
function toggleChannelMute(key) {
  const ch = AUDIO_CHANNELS[key];
  if (!ch) return;
  if (opt[key] > 0) {
    mutePrev[key] = opt[key];
    setChannelVolume(key, 0, { immediate: true });
  } else {
    setChannelVolume(key, mutePrev[key] || ch.def, { immediate: true });
  }
}
function applyAllAudio() {
  for (const [key, ch] of Object.entries(AUDIO_CHANNELS)) ch.apply(opt[key], { immediate: false });
  paintVolumeControls();
}
let soundBlocked = false;
function soundOn(real) {
  audio.ensure();
  if (real) audio.resume();
  applyAllAudio();
  soundBlocked = audio.ctx.state !== "running";
  if (soundBlocked) audio.ctx.resume?.().then(() => { soundBlocked = audio.ctx.state !== "running"; hint(); }).catch(() => {});
  hint();
}
const hint = () => $("soundhint").classList.toggle("show", soundBlocked && G.screen === "play");
function firstPress(real) {
  soundOn(real);
  if (!real || G.pressed) return;
  G.pressed = true;
  if (G.screen === "title" || (G.screen === "pause" && G.pauseState.from === "title")) startGalop();
  else if (G.screen === "play") music.play(levelOf(G.level)?.music || null);
}
function startGalop() { if (!G.pressed) return; galopTo = clamp(galopVol()); galop.play().catch(() => {}); }
function stopGalop() { galopTo = 0; }
addEventListener("pointerdown", () => firstPress(true), true);
addEventListener("keydown", (e) => { if (!/^(Shift|Meta|Control|Alt)/.test(e.key)) firstPress(true); }, true);

/* ------------------------------------------------------------------- input -- */
const NAMES = { left: "left", right: "right", up: "up", down: "down" };
const input = createInput({
  playing: () => G.screen === "play" || G.screen === "teach",
  down: (p, v, from) => press(p, v, from),
  up: (p) => lift(p),
  pedal: (d) => audio.pedal(d),
  arrow: (dir, down, repeat) => {
    if (G.screen === "teach") { if (down && !repeat) taught(dir); return true; }
    if (G.screen === "recruit" && UI.running()) { if (!repeat) UI.recWalk(dir, down); return true; }
    if (!down) UI.recWalk(dir, false);
    if (G.screen === "recruit" && down && !repeat && UI.recAny()) return true;
    if (menu()) { if (down) nav.move(dir); return true; }
    if (G.screen !== "play" || !G.game) { if (!down && G.game) core.move(G.game, dir, false); return false; }
    if (down) G.lastFrom = "computer";
    if (!repeat) { core.move(G.game, dir, down); moveLit(dir, down); }
    return true;
  },
  command: (code) => {
    if (G.handSwitchOpen) {
      if (code === "Enter" || code === "Space" || code === "Escape") { closeHandSwitch({ force: true }); return true; }
      return false;
    }
    if (G.treasure) {
      if (G.treasure.phase === "done" && (code === "Enter" || code === "Space" || code === "Escape")) {
        closeTreasure(); return true;
      }
      if (code === "Escape") return true;
      return false;
    }
    if (code === "Escape") return back();
    if (G.screen === "recruit" && !/^(Shift|Meta|Control|Alt|CapsLock|Tab)/.test(code) && UI.recAny()) return true;
    if (G.screen === "play" && G.game) {
      if (code === "KeyQ") { core.holdGrenade(G.game, opt.control === "mouse" && G.mouse.active ? { x: G.mouse.ax, z: G.mouse.az } : null); keyLit(G.game.H.grenade, "down"); return true; }
      if (opt.control === "mouse" && code === "KeyE") { core.useGhost(G.game); handle(); return true; }
      if (opt.control === "mouse" && code === "Space") { const pt = G.mouse.active ? { x: G.mouse.ax, z: G.mouse.az, h: G.mouse.ah } : null; core.fireAimed(G.game, pt?.x ?? null, pt?.z ?? null, pt?.h ?? null); handle(); return true; }
      if (/^(Digit|Numpad)1$/.test(code)) { core.drink(G.game, "health"); handle(); return true; }
      if (/^(Digit|Numpad)2$/.test(code)) { core.drink(G.game, "mana"); handle(); return true; }
      if (opt.control === "mouse" && /^(Digit|Numpad)3$/.test(code)) { core.instantGrenade(G.game, G.mouse.active ? { x: G.mouse.ax, z: G.mouse.az } : null); handle(); return true; }
      if (opt.control === "mouse" && /^(Digit|Numpad)4$/.test(code)) { toast(G.game.bag.revive ? `<span>Spare spring (${G.game.bag.revive})</span>: revives you if you fall` : "No spare springs in bag", "soft", 1.8); return true; }
    }
    if (G.screen === "recruit" && UI.running() && opt.control === "mouse" && code === "Space") { UI.recClick(); return true; }
    if (G.screen === "cards") {
      if (!UI.deal?.done && /^(Digit|Numpad)[123]$/.test(code)) { UI.take(+code.slice(-1) - 1); return true; }
      if (UI.cardsReady()) {
        if (code === "KeyS") { UI.postCard("shop"); return true; }
        if (code === "KeyM") { UI.postCard("map"); return true; }
      }
    }
    // Lionel: "in the shop the Go On button should be the space bar": wherever the highlight or the focus is (the key's
    // own click on a focused button is held back: input.js), but not while it asks who stays home; Enter and middle C
    // still press the highlight. The settings over the shop are another screen (pause), where Space is as it was
    if (code === "Space" && G.screen === "shop" && !UI.picking) { $("sh-out").click(); return true; }
    if (code === "Enter" || (code === "Space" && G.screen !== "play")) {
      if (G.screen === "teach") { endTeach(); return true; }
      if (menu()) { nav.press(); return true; }
    }
    return false;
  },
  commandUp: (code) => { if (code === "KeyQ" && G.game) { core.throwGrenade(G.game, opt.control === "mouse" && G.mouse.active ? { x: G.mouse.ax, z: G.mouse.az } : null); unlit(G.game.H.grenade); handle(); } },
  status: () => paintMidi(),
  midiActivity: (ev) => onMidiActivity(ev),
});

// every menu from the piano alone (nav.js): the moving keys of both hands, middle C, and the two menu keys
const menu = () => G.screen !== "play" && G.screen !== "teach" && G.screen !== "load" && !(G.screen === "recruit" && UI.running());
const nav = createNav({ root: () => (G.screen === "pause" && G.pauseState.confirmExit ? $("confirm-exit") : $(G.screen)), onMove: () => sfx.tick(), onPress: () => sfx.tick() });
const dirOf = (p) => { for (const h of [laid || "r", laid === "l" ? "r" : "l"]) for (const d of Object.keys(NAMES)) if (CONFIG.hands[h].move[d] === p) return d; return null; };
const isMenu = (p) => p === CONFIG.hands.r.menu || p === CONFIG.hands.l.menu;
const SCREEN_BACK = {
  teach: () => endTeach(),
  result: () => toTitle(),
  map: () => toTitle(),
  wizards: () => $("wz-back").click(),
  ghost: () => UI.goGhost(),
  recruit: () => UI.leaveRecruit(),
};
function back() {
  const next = transitionOnBack({ screen: G.screen, pause: G.pauseState });
  switch (next.action) {
    case "open-pause": pause(next.pause); return true;
    case "open-confirm": openConfirmExit(next.pause); return true;
    case "close-confirm": closeConfirmExit(next.pause); return true;
    case "resume": resume(next); return true;
    default: {
      const fn = SCREEN_BACK[G.screen];
      if (!fn) return false;
      fn();
      return true;
    }
  }
}
document.addEventListener("focusin", (e) => { if (menu() && nav.items().includes(e.target)) nav.set(e.target); });
function press(p, v, from) {
  playTouch();                                                                       // a MIDI note is no DOM event: the clock hears the player here
  soundOn(from !== "midi");
  G.lastFrom = from;
  if (G.handSwitchOpen) {
    if (performance.now() - G.handSwitchOpen > 400) { audio.noteOn(p, v); G.down.set(p, true); closeHandSwitch(); }
    return;
  }
  if (G.treasure) {
    // the keys that move him, the menu's, the potions' and the grenade's do nothing in a chest: a hand resting on
    // them is no wrong note. Every other key plays, in any octave (a left-hand chest takes right-hand notes too)
    if (G.game && !/^(note|silent)$/.test(core.zoneOf(G.game, p))) return;
    audio.noteOn(p, v); G.down.set(p, true);
    chestNote(p);
    return;
  }
  if (G.screen === "teach") {
    const H = CONFIG.hands[G.teach.hand], dir = Object.keys(H.move).find((d) => H.move[d] === p), b = document.querySelector(`#teach [data-note="${p}"]`);
    if (dir) { taught(dir); G.down.set(p, dir); moveLit(dir, true); return; }
    if (p === H.menu) return endTeach();
    if (b && performance.now() - G.shownAt > 300) return b.click();
    if (p < H.low || p > H.high) return;
    audio.noteOn(p, v); G.down.set(p, true); keyLit(p, "down");
    return;
  }
  const g = G.game;
  if (G.screen === "play" && g) {
    const z = core.zoneOf(g, p);
    if (z === "silent") return;                                                       // neither sounds nor counts
    if (z === "menu") return pause();
    if (z === "grenade") { core.keyDown(g, p); keyLit(p, "down"); G.down.set(p, "grenade"); return; }
    if (z === "health" || z === "mana") { core.keyDown(g, p); keyLit(p, "down"); G.down.set(p, z); handle(); return; }
    if (z !== "note") { core.keyDown(g, p); G.down.set(p, z); moveLit(z, true); return; }   // it moves: no note
    audio.noteOn(p, v);
    music.note();
    const r = core.keyDown(g, p);
    G.down.set(p, true);
    keyLit(p, r === "right" ? "right" : r === "wrong" ? "wrong" : "down");
    handle();
    return;
  }
  const since = performance.now() - G.shownAt;
  if (G.screen === "recruit" && UI.running()) {
    const H = CONFIG.hands[laid], dir = Object.keys(H.move).find((d) => H.move[d] === p);
    if (dir) { UI.recWalk(dir, true); G.down.set(p, dir); moveLit(dir, true); return; }
    if (p === H.menu) return UI.leaveRecruit();
    if (p < H.low || p > H.high) return;
    audio.noteOn(p, v); G.down.set(p, true);
    const r = UI.recNote(p);
    keyLit(p, r === "right" ? "right" : r === "wrong" ? "wrong" : "down");
    return;
  }
  if (G.screen === "recruit" && !isMenu(p)) {
    const a = UI.recAny();
    if (a === "go" && !dirOf(p)) { audio.noteOn(p, v); G.down.set(p, true); keyLit(p, "down"); }
    if (a) return;
  }
  if (G.screen === "result") {
    if (since > 350) {
      if (G.last_score && !G.last_score.won) {
        const act = camp.postCardAction(p);
        if (!act) return;
        audio.noteOn(p, v); G.down.set(p, true); keyLit(p, "down");
        if (act === "shop") $("res-shop").click();
        else if (act === "map") $("res-map").click();
        else $("res-next").click();
        return;
      }
      audio.noteOn(p, v); G.down.set(p, true); keyLit(p, "down"); $("res-next").click();
    }
    return;
  }
  if (G.screen === "cards") {
    if (UI.cardsReady()) {
      const act = camp.postCardAction(p);
      if (act) { audio.noteOn(p, v); G.down.set(p, true); UI.postCard(act); return; }
    }
    const d = dirOf(p);
    if (d) { if (since > 200) nav.move(d); G.down.set(p, "menu"); return; }
    if (isMenu(p) && since > 300) { back(); return; }
    if (!UI.deal?.done && since > 350) {
      if (nav.items().some((el) => el.dataset.note === String(p))) { audio.noteOn(p, v); G.down.set(p, true); nav.note(p); return; }
    }
    if (p === 60 && since > 350) { nav.press(); }
    return;
  }
  // Settings opened from Title: let MIDI (or computer piano keys) audition the piano & live MIDI tester without navigating away
  if (G.screen === "pause" && G.pauseState.from === "title") {
    audio.noteOn(p, v);
    G.down.set(p, true);
    if (from !== "midi") flashMidiNote(nameOf(p), "Keyboard", true);
    return;
  }
  // a menu
  if (menu()) {
    if (G.screen === "title" && from === "midi" && !G.pressed) startGalop();
    const d = dirOf(p);
    if (d) { if (since > 200) nav.move(d); G.down.set(p, "menu"); return; }
    if (isMenu(p) && since > 300) { back(); return; }
    if (since > 700) {
      if (nav.items().some((el) => el.dataset.note === String(p))) { audio.noteOn(p, v); G.down.set(p, true); nav.note(p); return; }
      if (p === 60) { if (G.screen === "title" && !G.pressed) firstPress(false); nav.press(); return; }
    }
  }
  if (G.screen !== "pause") { audio.noteOn(p, v); G.down.set(p, true); keyLit(p, "down"); }
}
function lift(p) {
  const how = G.down.get(p);
  if (how === undefined) return;
  G.down.delete(p);
  if (typeof how === "string") { if (G.game) core.keyUp(G.game, p); if (NAMES[how]) { UI.recWalk(how, false); moveLit(how, false); } unlit(p); return; }
  audio.noteOff(p);
  unlit(p);
}
function letEverythingGo() {
  if (G.game) G.game.hold = -1;                              // a grenade still held is not thrown
  for (const p of [...G.down.keys()]) lift(p);
  if (G.game) core.letGo(G.game);
  for (const d of Object.keys(NAMES)) moveLit(d, false);
}

/* ------------------------------------------------------- the on-screen keys -- */
// which four keys move him: C is down, or B is down (config.moves). Both hands at once; a game under way goes on with the new ones
function setMoves(v, hand) {
  for (const h of ["r", "l"]) if (!hand || h === hand) opt.moves[h] = CONFIG.moves[v] && v !== "first" ? v : CONFIG.moves.first[h];
  for (const p of [...G.down.keys()]) lift(p);
  for (const h of ["r", "l"]) Object.assign(CONFIG.hands[h], CONFIG.moves[opt.moves[h]][h]);
}
const MOVE_ORDER = ["left", "down", "up", "right"];
const movesOf = (v, hand) => { const M = CONFIG.moves[v][hand].move; return MOVE_ORDER.map((d) => M[d]).sort((a, b) => a - b).map(nameOf).join(" "); };
function paintMoves(el, hand) {
  for (const b of el.querySelectorAll("button[data-v]")) b.innerHTML = `${nameOf(CONFIG.moves[b.dataset.v][hand].move.down)} is down<small>${movesOf(b.dataset.v, hand)}</small>`;
  seg(el, opt.moves[hand]);
}
let keys = null, laid = null;
function layKeys(hand, notes) {
  laid = hand;
  input.setLetters(CONFIG.hands[hand].letters);
  keys = buildKeys($("keys"), CONFIG.hands[hand], notes || new Set(), { down: (p, v, from) => press(p, v, from), up: (p) => lift(p) });
  hintKey = null;
  dressKeys();
  paintKeysVisible();
}
const CLS = ["down", "right", "wrong"];
function keyLit(p, cls) { const k = keys?.map.get(p); if (!k) return; k.classList.remove(...CLS); void k.offsetWidth; k.classList.add(cls); }
function unlit(p) { const k = keys?.map.get(p); if (k) k.classList.remove("down", "right"), setTimeout(() => k.classList.remove("wrong"), 260); }
function moveLit(dir, on) { const H = CONFIG.hands[laid || "r"], k = keys?.map.get(H.move[dir]); k?.classList.toggle("on", on); }
let hintKey = null;
function hintTo(p) {
  if (p === hintKey) return;
  if (hintKey != null) keys?.map.get(hintKey)?.classList.remove("hint");
  hintKey = p;
  if (p != null) keys?.map.get(p)?.classList.add("hint");
}

/* ------------------------------------------------------------------ screens -- */
function syncScreens() {
  const pausedFromShop = G.screen === "pause" && G.pauseState.from === "shop";
  const pausedFromTitle = G.screen === "pause" && G.pauseState.from === "title";
  const confirmingExit = G.screen === "pause" && G.pauseState.confirmExit;
  body.dataset.screen = G.screen;
  body.dataset.pauseFrom = G.screen === "pause" ? (G.pauseState.from || "play") : "";
  body.dataset.confirmExit = confirmingExit ? "true" : "false";
  for (const s of document.querySelectorAll(".screen")) {
    const visible = s.id === G.screen
      || (pausedFromShop && s.id === "shop")
      || (pausedFromTitle && s.id === "title")
      || (confirmingExit && s.id === "confirm-exit")
      || (!!G.handSwitchOpen && s.id === "hand-switch")
      || (!!G.treasure && s.id === "treasure");
    s.classList.toggle("show", visible);
  }
}
function show(name) {
  if (name !== "pause" && !(name === "teach" && G.teach?.then === "pause")) {
    G.pauseState = createPauseState();
  }
  G.screen = name;
  G.shownAt = performance.now();
  syncScreens();
  nav.clear();
  music.hush(name === "pause" || name === "result" || name === "cards");
  hint();
  paintKeysVisible();
  size();
  if (menu()) nav.refresh();
}
// the four keys between the moving keys and the notes: the menu, health, mana, a grenade, each with how many there are
function dressKeys() {
  const H = CONFIG.hands[laid || "r"], g = G.game, n = { health: g ? g.bag.health : null, mana: g ? g.bag.mana : null, grenade: g ? g.grenades : null }, pic = { health: SHOPI.health, mana: SHOPI.mana, grenade: DROP.grenade };
  for (const id of Object.keys(pic)) { const k = keys?.map.get(H[id]); if (!k) continue; k.classList.remove("mute"); k.classList.add("gren", "k-" + id); k.classList.toggle("none", !n[id]); k.innerHTML = `${pic[id]}<b>${n[id] ?? ""}</b>`; }
  const m = keys?.map.get(H.menu);
  if (m) { m.classList.remove("mute"); m.classList.add("menuk"); m.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`; }
}
function paintKeysVisible() { body.classList.toggle("keys-off", (opt.keys === "off" || opt.control === "mouse") && G.screen !== "teach"); }

function toTitle() {
  bankBag();
  letEverythingGo();
  G.handSwitchOpen = 0;
  G.treasure = null;
  G.frozen = false;
  G.game = null;
  UI.rec = UI.deal = null;
  music.stop();
  if (!G.loose) G.level = run.reached;
  show("title");
  paintTitle();
  startAttract();
  startGalop();
}
function paintTitle() {
  const l = levelOf(G.level) || CONFIG.levels[0], Z = CONFIG.wizards[wizardNow()];
  $("play-sub").textContent = `Level ${l.n}, ${l.name.replace(/^The/, "the")}`;
  $("wiz-name").textContent = Z.name;
  $("wiz-mark").innerHTML = SPELL[Z.spell];
  $("map-name").textContent = `${run.won.length} of ${CONFIG.levels.length}`;
  $("map-door").textContent = campaignOf(CAMPAIGN).map;
  $("title-tag").textContent = campaignOf(CAMPAIGN).tag;
  demoLine($("title-demo"), { say: (step) => track.event("vad_3d_demo", { step, where: "title" }) });
  if ($("title-opt-campaign")) { seg($("title-opt-campaign"), CAMPAIGN); for (const b of $("title-opt-campaign").querySelectorAll("button")) b.hidden = !G.books?.[b.dataset.v]; }
  $("btn-map").hidden = !begun();
  $("btn-new").hidden = !begun();
  $("btn-shop").hidden = !begun();
  nav.refresh();
  $("who").textContent = begun() ? `Level ${run.xp.level}, ${run.gold} coins${run.allies.length ? `, ${run.allies.length} ${run.allies.length === 1 ? "ally" : "allies"}` : ""}` : "";
  if ($("title-vol-music")) $("title-vol-music").value = opt.music;
  if ($("title-opt-control")) seg($("title-opt-control"), opt.control);
  if ($("title-opt-difficulty")) seg($("title-opt-difficulty"), opt.difficulty);
  paintMidi();
}
let midiFlashTimer = null;
function flashMidiNote(noteLabel, deviceName = "", accepted = true) {
  const pill = $("midi-test-note");
  if (!pill) return;
  clearTimeout(midiFlashTimer);
  pill.textContent = accepted
    ? (deviceName ? `${noteLabel} · ${deviceName}` : noteLabel)
    : `Ignored: ${noteLabel}${deviceName ? ` (${deviceName})` : ""}`;
  pill.classList.remove("flash", "ignored");
  void pill.offsetWidth;
  pill.classList.add(accepted ? "flash" : "ignored");
  midiFlashTimer = setTimeout(() => {
    pill.classList.remove("flash", "ignored");
  }, 1100);
}
function onMidiActivity({ name, pitch, accepted }) {
  flashMidiNote(nameOf(pitch), name, accepted);
}
function paintMidi() {
  const s = input.status;
  const devices = s.devices || [];
  $("midi-line").textContent = s.ok ? s.text : "";
  if (G.screen === "title" && CONFIG.levels.length) $("play-key").textContent = opt.control === "mouse" ? "Keyboard + Mouse" : s.ok ? "or press middle C" : "";
  const sel = $("opt-midi");
  const hasSaved = opt.midi === "all" || devices.some((d) => d.id === opt.midi);
  sel.innerHTML = `<option value="all">All MIDI inputs</option>`
    + devices.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join("")
    + (!hasSaved ? `<option value="${esc(opt.midi)}">Saved device (not connected)</option>` : "");
  sel.value = opt.midi;
  $("opt-midi-row").hidden = false;
  if ($("btn-midi-bt")) $("btn-midi-bt").hidden = !input.midi.btMode;
  const dot = $("midi-test-dot"), st = $("midi-test-status");
  if (dot && st) {
    dot.classList.toggle("ok", !!s.ok);
    dot.classList.toggle("warn", !s.ok && !s.unsupported);
    if (s.ok) {
      st.textContent = opt.midi === "all" && devices.length > 1
        ? `Connected: All MIDI inputs (${devices.length} devices)`
        : `Connected: ${s.text}`;
    } else if (s.unsupported) {
      st.textContent = "Web MIDI not supported in this browser";
    } else if (devices.length) {
      st.textContent = `Selected input disconnected (${devices.length} other available)`;
    } else if (/denied/i.test(s.raw || "")) {
      st.textContent = s.raw;
    } else {
      st.textContent = "No MIDI keyboard detected. Plug one in or click Refresh MIDI";
    }
  }
}

// the title's street: the wizard, and who is coming
const TITLE_X = 860;
function startAttract() {
  const l = levelOf(begun() ? G.level : 3) || CONFIG.levels[0];
  G.stage.reset(core.createGame({ cfg: CONFIG, level: l.n, seed: 3 }));
  G.cards.reset();
  G.attract = { t: 0 };
  const order = ["frog", "snowman", "skeleton", "operaghost", "wisp", "mouse", "cup", "hedgehog", "bat", "crow", "jack", "soldier", "scarecrow", "horse", "mummy", "bigmummy"];
  const foesOf = (L) => [...new Set((L ? L.waves : []).flatMap((w) => w.foes.map((f) => f.kind)))].filter((k) => KIND[k] && !CONFIG.enemies[k]?.boss);
  // a boss is never on the title: a level with nobody else brings the ones from the levels before it
  let all = foesOf(l);
  for (let n = l.n - 1; !all.length && n >= 1; n--) all = foesOf(levelOf(n));
  let kinds = order.filter((k) => all.includes(k));
  if (!kinds.length) kinds = all;
  if (!kinds.length) kinds = ["mouse", "hedgehog", "bat", "crow"];
  kinds = kinds.slice(-6);
  while (kinds.length < 4) kinds.push(kinds[0]);
  diag("info", "startAttract", { level: l.n, place: l.place, kinds });
  const actor = (id, kind, o) => {
    const K = KIND[kind];
    if (!K) { diag("error", "startAttract missing KIND", kind); return; }
    G.stage.actors.set(id, { id, kind, K, tall: K.tall, y: CONFIG.enemies[kind].fly ? CONFIG.enemies[kind].fly.height : CONFIG.enemies[kind].float ? CONFIG.enemies[kind].float.height : 0, up: 0, slow: 0, burn: 0, marks: 0, rage: 0, drop: null, calm: 0, face: -1, vx: 0, walk: id, step: 0.08, hurt: 0, wind: 0, strike: 0, roll: 0, rollA: 0, cast: 0, golden: false, mode: "walk", dead: -1, age: 1, lit: 0, litTo: 0, seed: id, hp: 5, maxHp: 5, ...o });
  };
  kinds.forEach((kind, i) => actor(1000 + i, kind, { x: TITLE_X + 1010 + i * 84, z: [0.72, 0.2, 0.5, 0.05, 0.42, 0.8][i], vx: -22 }));
  // and two of them up on the ledges
  for (const [i, kind, h] of [[8, "mouse", 1], [9, all.includes("scarecrow") ? "scarecrow" : "mouse", 2]]) {
    const L = CONFIG.ledges, e = core.ledgesBetween(CONFIG, l.place, TITLE_X + 900, TITLE_X + 1300).find((k) => k.h === h);
    if (e) actor(1000 + i, kind, { x: Math.min(e.x1 - 30, Math.max(e.x0 + 30, TITLE_X + (h === 1 ? 1030 : 1130))), y: e.y, up: h, ledge: e, z: L.z });
  }
  Object.assign(G.stage.wiz, { x: TITLE_X + 752, z: 0.5, face: 1, turn: 1 });
  G.place = l.place; G.weather = l.weather;
  G.art?.enter(G.place, G.weather);
}

/* ------------------------------------------------- the four keys, once a hand -- */
function openTeach(hand, then) {
  G.teach = { hand, done: {}, then };
  layKeys(hand, new Set(Object.values((CONFIG.levels.find((l) => l.hand === hand) || CONFIG.levels[0]).set).flatMap((p) => p.notes)));
  show("teach");
  input.connect();
  paintTeach();
}
function paintTeach() {
  const T = G.teach, H = CONFIG.hands[T.hand], n = Object.keys(T.done).length;
  $("teach-head").textContent = "Four keys move you";
  $("teach-keys").innerHTML = teachPicture(H, T.done);
  $("teach-man").innerHTML = teachMan(T.done);
  const other = T.hand === "r" ? "left" : "right";
  $("teach-lead").innerHTML = `${H.name} level. Your ${other} hand walks: hold a key, or two. Your ${T.hand === "r" ? "right" : "left"} hand plays, <b>${T.hand === "r" ? nameOf(H.low) + " and up" : nameOf(H.high) + " and down"}</b>: every note ${CONFIG.wizards[wizardNow()]?.priest ? "is sung" : "fires"}. The keys between are silent; four of them do something.${input.status.ok ? "" : " On a computer keyboard the arrow keys walk, and the letters on the keys play."}`;
  paintMoves($("teach-moves"), T.hand);
  const tn = T.hand === "r" ? [62, 64] : [53, 55];
  document.querySelectorAll("#teach-moves button").forEach((b, i) => { b.dataset.note = tn[i]; b.querySelector("small").textContent += `, or ${nameOf(tn[i])}`; });
  $("teach-how").innerHTML = `${nameOf(H.menu)} menu, ${nameOf(H.health)} health, ${nameOf(H.mana)} mana, ${nameOf(H.grenade)} grenade`;
  $("teach-count").textContent = n < 4 ? `Press each once, or ${nameOf(H.menu)} to skip` : "Here we go";
}
function teachMan(done) {
  const a = (d, x, y, r) => `<g class="${d} ${done[d] ? "done" : ""}" transform="translate(${x} ${y}) rotate(${r})"><path d="M-26 -14h26v-18l34 32-34 32v-18h-26z"/></g>`;
  return `<svg viewBox="0 0 260 220"><ellipse cx="130" cy="126" rx="118" ry="58" class="st"/>${a("left", 52, 126, 180)}${a("right", 208, 126, 0)}${a("up", 130, 62, -90)}${a("down", 130, 190, 90)}<g class="hat"><path d="M130 84l-24 46q24 11 48 0z"/><ellipse cx="130" cy="132" rx="36" ry="10"/><circle cx="130" cy="84" r="6"/></g></svg>`;
}
function taught(dir) {
  const T = G.teach;
  if (!T || T.done[dir]) return;
  T.done[dir] = true;
  sfx.tick();
  moveLit(dir, true);
  setTimeout(() => moveLit(dir, false), 180);
  paintTeach();
  if (Object.keys(T.done).length === 4) setTimeout(() => { if (G.teach === T && G.screen === "teach") endTeach(); }, 650);
}
function endTeach() {
  const T = G.teach;
  if (!T) return;
  G.teach = null;
  opt.taught[T.hand] = true;
  save();
  for (const p of [...G.down.keys()]) lift(p);
  if (T.then === "pause") { layLevelKeys(); show("pause"); paintPause(); } else play(T.then);
}

/* --------------------------------------------------------------------- play -- */
// from the title: on with the campaign, or into it
function go() { if (G.loose) return play(G.level); if (begun()) return nextThing(); play(1); }
function nextThing() { if (run.todo.length) proceed(); else UI.openMap(run.reached); }
// after a level: its cards, recruitment, and then the street map
function proceed() {
  const t = camp.nextTodo(run);
  if (!t) { if (G.shopDue) { G.shopDue = false; return UI.openShop(() => UI.openMap(run.reached)); } return UI.openMap(run.reached); }
  if (t.what === "ghost") UI.openGhost(t.who);
  else if (t.what === "cards") UI.openCards(t.level); else UI.openRecruit(t.level);
}
const unpriest = () => G.art?.setWizard?.(wizardNow());
// a level left half way: what was drunk or thrown in it is gone
function bankBag() { const g = G.game; if (!g || G.loose || /won|lost/.test(g.phase)) return; for (const k of ["mana", "health", "revive"]) run.bag[k] = Math.min(run.bag[k], g.bag[k]); run.bag.grenade = Math.min(run.bag.grenade, g.grenades); saveRun(); }
function leavePlay() { bankBag(); letEverythingGo(); G.handSwitchOpen = 0; G.treasure = null; G.frozen = false; G.lesson = null; $("lesson").classList.remove("show"); G.game = null; music.stop(); G.attract = null; }
// somebody new begins in level 1 itself, where the keys are taught one at a time (lesson.js); the panel with the four
// keys is for a hand first met later, and for "Show them" in the settings
const lessonFor = (L) => !!L && L.n === 1 && !L.stop && opt.control !== "mouse" && (LOCAL && Q.has("lesson") ? Q.get("lesson") === "1" && !G.lessonDone : !opt.taught[L.hand] && !(LOCAL && Q.has("level")));
// what he plays with: whatever was pressed last; before that, a piano that is connected, a finger, or a computer's keys
const deviceNow = () => ({ midi: "midi", computer: "computer", screen: matchMedia("(pointer: coarse)").matches ? "touch" : "computer" })[G.lastFrom] || (input.status.ok ? "midi" : matchMedia("(pointer: coarse)").matches ? "touch" : "computer");
function startLesson(L) {
  G.lastFrom = null;
  input.connect();
  G.lesson = createLesson({ g: G.game, el: $("lesson"), kind: L.waves[0].foes[0].kind, nameOf, device: deviceNow,
    onStep: (step) => { if (step !== "walk") sfx.tick(); track.event("vad_lesson", { campaign: CAMPAIGN, step, with: deviceNow() }); },
    onEnd: (done, at) => {
      G.lesson = null; G.lessonDone = true;
      lessonKeys();
      opt.taught[L.hand] = true;
      save();
      track.event("vad_lesson", { campaign: CAMPAIGN, step: done ? "done" : "skipped", at, with: deviceNow() });
      toast("Now they come to you. <span>Keep your distance, and play</span>", "soft", 3.4);
    } });
}
function lessonKeys() { const on = G.lesson ? G.lesson.lit().move : [], M = G.game?.H.move; if (M && keys) for (const d of Object.keys(M)) keys.map.get(M[d])?.classList.toggle("hint", on.includes(d)); }
function play(level, opts = {}) {
  if (!mayPlay("level")) return;                                                     // the 30-minute play clock: the wall, at a door that starts a level
  G.level = level;
  const L = levelOf(level);
  if (!opt.taught[L.hand] && !lessonFor(L) && opt.control !== "mouse" && !(LOCAL && Q.has("level"))) return openTeach(L.hand, level);
  G.attract = null;
  stopGalop();
  beginLevel(level, opts);
  show("play");
}
// the music of a level that is not engraved yet; the rest is engraved while nobody is playing
const sheetsOf = (n) => {
  const l = levelOf(n), seen = new Set();
  if (!l) return [];
  // each hand's music on its own: a level that changes hands names its phrases the same in both
  // (p0_a is the right hand's and the left hand's), so merged by name one hand would never be engraved
  const all = [l.extra, l.set, l.sets?.r, l.sets?.l, l.extras?.r, l.extras?.l].flatMap((s) => Object.values(s || {}));
  return all.filter((p) => !G.engraved.has(p.sheet) && !seen.has(p.sheet) && seen.add(p.sheet));
};
async function idleEngrave() {
  for (const l of [...CONFIG.levels].sort((a, b) => Math.abs(a.n - G.level) - Math.abs(b.n - G.level))) for (const p of sheetsOf(l.n)) {
    while (/^(play|recruit)$/.test(G.screen)) await new Promise((r) => setTimeout(r, 1000));
    if (!G.engraved.has(p.sheet)) G.engraved.set(p.sheet, await engrave(p));
    await new Promise((r) => setTimeout(r, 24));
  }
}
function layLevelKeys() { const L = levelOf(G.level); layKeys(L.hand, new Set(Object.values(L.set).flatMap((p) => p.notes))); }
function beginLevel(level, opts = {}) {
  bankBag();
  letEverythingGo();
  G.handSwitchOpen = 0;
  G.treasure = null;
  G.frozen = false;
  G.lesson = null;
  $("lesson").classList.remove("show");
  G.level = level;
  const L = levelOf(level);
  G.seed = Q.has("seed") ? +Q.get("seed") : (Math.floor(performance.now()) % 99991) + 1;
  layLevelKeys();
  saveRun();
  const hasChest = L.stop || lessonFor(L) ? false : opts.chest != null ? !!opts.chest : (LOCAL && Q.has("chest") ? Q.get("chest") === "1" : isChestLevel(run.seed, level, CONFIG.levels.length, CONFIG));
  G.game = core.createGame({ cfg: CONFIG, level, seed: G.seed, fire: opt.fire, shoes: SHOES, xp: run.xp, cards: run.cards, staff: run.staff, allies: run.allies, converts: run.converts, wizard: wizardNow(), shop: run.shop, bag: run.bag, ghosts: camp.alongOf(CONFIG, run), view: CONFIG.screen.width * opt.zoom, difficulty: opt.difficulty, control: opt.control, chest: hasChest });
  G.art.setWizard?.(wizardNow());
  G.stage.alias = G.art.n === 3 ? null : ALIAS;
  G.stage.reset(G.game);
  G.cards.reset();
  G.kills = 0;
  G.endShown = false;
  G.first = G.told = false;
  G.empty = 0;
  G.walkPromptWave = -1;
  G.attract = null;
  for (const p of sheetsOf(level)) engrave(p).then((e) => G.engraved.set(p.sheet, e)).catch(oops);
  G.place = L.place; G.weather = L.weather;
  track.event("vad_level_start", { campaign: CAMPAIGN, level, hand: L.hand, control: opt.control, difficulty: opt.difficulty, character: CONFIG.wizards[wizardNow()]?.id });
  diag("info", "beginLevel", { level, place: L.place, hand: L.hand, waves: L.waves.length, wizard: wizardNow(), control: opt.control, fire: opt.fire, glSize: [gl.width, gl.height] });
  G.art.enter(G.place, G.weather);
  $("toast").className = "play-only";
  $("gather").className = "play-only";
  banner(`${L.stop ? "Boss stop" : `Level ${level}`}, ${CONFIG.hands[L.hand].name.toLowerCase()}`, L.name, 1.7);
  $("hud-level").innerHTML = `<b>${L.stop ? `<svg viewBox="-16 -18 32 18" width="24" height="14" aria-label="Boss stop"><path d="M-15-2l4-13 6 7 5-11 5 11 6-7 4 13z" fill="currentColor"/></svg>` : level}</b>${L.name}`;
  if (G.pressed) music.play(L.music);
  $("boss").className = "play-only";
  dressKeys();
  hud(true);
  if (lessonFor(L)) startLesson(L);
}
// the two looks that were not chosen know only the first five
const ALIAS = { cup: "mouse", horse: "scarecrow", soldier: "scarecrow", crow: "mouse", bat: "mouse", bellringer: "bigmummy", bluerat: "mouse", swordsman: "scarecrow", archer: "scarecrow", knight: "scarecrow", wildswordsman: "scarecrow", wildarcher: "scarecrow", wildknight: "scarecrow", mage: "scarecrow", cannon: "scarecrow", wildmage: "scarecrow", wildcannon: "scarecrow", snowman: "mummy", frog: "hedgehog", skeleton: "mummy", operaghost: "mummy", baron: "bigmummy", king: "bigmummy", governess: "bigmummy", snowmummy: "bigmummy", ferryman: "bigmummy", waiter: "bigmummy", countess: "bigmummy", quartet: "bigmummy", conductor: "bigmummy", tollknight: "bigmummy", serpent: "bigmummy" };
function pause(nextPause) {
  if (G.screen !== "play" && G.screen !== "shop" && G.screen !== "title") return;
  if (G.screen === "shop") G.shopAt = nav.at;                                         // the settings over the shop: back to where he was
  if (G.screen === "title") { G.titleAt = nav.at; input.connect(); }
  G.pauseState = nextPause || { from: G.screen, confirmExit: false };
  letEverythingGo();
  show("pause");
  paintPause();
  audio.allNotesOff();
}
function resume(next) {
  const step = next || transitionOnResume(G.pauseState);
  G.pauseState = step.pause;
  show(step.targetScreen);
  if (step.targetScreen === "shop") { nav.refresh(G.shopAt || $("sh-out")); G.shopAt = null; }
  else if (step.targetScreen === "title") { paintTitle(); nav.refresh(G.titleAt || $("btn-play")); G.titleAt = null; }
  G.last = performance.now();
}
function openConfirmExit(nextPause) {
  G.pauseState = nextPause || { from: G.pauseState.from, confirmExit: true };
  G.shownAt = performance.now();
  document.activeElement?.blur?.();
  syncScreens();
  nav.clear();
  nav.refresh($("btn-exit-no"));
  $("btn-exit-no")?.focus?.({ preventScroll: true });
}
function closeConfirmExit(nextPause) {
  G.pauseState = nextPause || transitionOnCancelExit(G.pauseState).pause;
  G.shownAt = performance.now();
  syncScreens();
  nav.clear();
  nav.refresh($("btn-resume"));
  $("btn-resume")?.focus?.({ preventScroll: true });
}
function exitGame() {
  G.pauseState = transitionOnConfirmExit().pause;
  stopGalop();
  letEverythingGo();
  audio.allNotesOff();
  location.assign("/");
}
function paintPause() {
  const from = G.pauseState.from;
  const isTitle = from === "title";
  if ($("opt-control")) seg($("opt-control"), opt.control);
  if ($("opt-difficulty")) seg($("opt-difficulty"), opt.difficulty);
  seg($("opt-fire"), opt.fire); seg($("opt-letters"), opt.letters); seg($("opt-keys"), opt.keys); seg($("opt-fps"), opt.fps === "off" ? "off" : "on");
  paintVolumeControls();
  paintMoves($("opt-moves"), (levelOf(G.level) || CONFIG.levels[0]).hand);
  $("opt-zoom").value = Math.round(opt.zoom * 100); $("zoom-n").textContent = opt.zoom > 1 ? `${opt.zoom.toFixed(2).replace(/0$/, "")} times out` : "near";
  $("btn-restart").hidden = from !== "play";
  if ($("pause-links")) $("pause-links").hidden = isTitle;
  $("pause-head").textContent = from === "play" ? "Paused" : "Settings";              // nothing is paused on the title or in the shop
  $("btn-resume").textContent = isTitle ? "Done" : "Go on";
  nav.refresh();
  $("opt-teach").textContent = "Show them";
  paintMidi();
}
const seg = (el, v) => { for (const b of el.querySelectorAll("button")) b.classList.toggle("sel", b.dataset.v === v); };
function wireSeg(id, set) { $(id).addEventListener("click", (e) => { const b = e.target.closest("button[data-v]"); if (b) { sfx.tick(); set(b.dataset.v); save(); paintPause(); } }); }

function result() {
  const g = G.game, r = core.score(g), L = levelOf(G.level), next = nextOf(G.level);
  G.last_score = r;
  track.event("vad_level_end", { campaign: CAMPAIGN, level: G.level, won: r.won, seconds: Math.round(r.time), wizard_level: r.xp.level, character: CONFIG.wizards[wizardNow()]?.id });
  if (r.won && L.boss) track.event("vad_boss_win", { campaign: CAMPAIGN, level: G.level });
  if (!G.loose) { if (L.stop) afterStop(CONFIG, run, G.level, r, camp.offer); else camp.afterLevel(CONFIG, run, G.level, r); G.shopDue = r.won; saveRun(); } else run.bag = { ...run.bag, ...r.bag };
  // experience stays, won or lost; so do losses
  save();
  $("res-head").textContent = r.won ? `${L.name.replace(/, .*/, "")} is ${L.hand === "l" ? "done" : "safe"}` : "The wizard falls";
  if (r.won && L.boss) $("res-head").textContent = (campaignOf(CAMPAIGN).beaten || { 10: "The bells are quiet", 20: "The carousel stands still", 30: "The fields are quiet" })[L.n] || (typeof L.boss === "string" ? `${L.boss} is beaten` : "The boss is beaten");
  const gone = r.allyDown ? ` ${r.allyDown === 1 ? "One of your friends" : `${r.allyDown} of your friends`} did not come back.` : "";
  const turned = r.converted ? ` ${r.converted === 1 ? "One creature" : `${r.converted} creatures`} changed sides.` : "";      // (the priest's)
  $("res-lead").textContent = r.won ? `${L.idea}. ${r.exp} experience.${turned}${gone}` : `${r.killed} of ${r.total} sent home, ${r.exp} experience kept.${turned} Your cards stay; health and mana are full again.${gone}`;
  const row = (k, v, f) => `<div class="sum"><span>${k}</span><b>${v}</b><i><u style="width:${Math.round(clamp(f) * 100)}%"></u></i></div>`;
  const par = CONFIG.gold.par[CONFIG.levels.indexOf(L)] || 120;
  $("res-sums").innerHTML = row("Enemies beaten", `${r.killed} / ${r.total}`, r.killed / r.total)
    + row("Right notes", `${Math.round(r.accuracy * 100)}%`, r.accuracy)
    + row("Health left", `${Math.round(r.health * 100)}%`, r.health)
    + row("Time", `${Math.floor(r.time / 60)}:${String(Math.floor(r.time % 60)).padStart(2, "0")}`, clamp(2 - r.time / par, 0, 1));
  const gd = r.gold;
  $("res-gold").innerHTML = r.won ? `<b>${gd.total}</b><span>coins</span><small>${gd.coins} gathered${r.lostCoins ? ` (${r.lostCoins} left behind)` : ""}, accuracy ${gd.accuracy}, health ${gd.health}</small>` : `<b>0</b><span>coins</span><small>coins are counted when the level is won</small>`;
  const tip = nextTip();
  $("res-tip").innerHTML = tip ? `<b>Practice tip</b><p>${esc(tip.tip)}</p>${tip.lesson ? `<small>From the masterclass: ${esc(tip.lesson)}</small>` : ""}` : "";
  $("res-tip").hidden = !tip;
  const todo = G.loose ? null : camp.nextTodo(run);
  $("res-map").hidden = r.won;
  $("res-shop").hidden = r.won;
  if (r.won) {
    $("res-next").textContent = G.loose ? (next ? `Level ${next.n}` : "Title") : todo ? ({ cards: "Choose a card", ghost: "Somebody is there" }[todo.what] || "Recruitment") : "To the shop";
    if ($("res-hint")) $("res-hint").textContent = opt.control === "mouse" ? "Click or press Enter to continue" : "Press any piano key or click to continue";
  } else {
    $("res-next").innerHTML = `<kbd class="p-badge">Above C4</kbd><span>Try again</span>`;
    if ($("res-hint")) $("res-hint").textContent = opt.control === "mouse" ? "Try Again (Enter), Visit Shop, or Look at Map" : "Press any key above C4 to Try Again, F#3 for Shop, or F3 for Map";
  }
  $("res-again").hidden = !r.won || (!G.loose && !!todo);
  // a computer's win: the new 3D game is coming to Steam, one quiet line by the hint (steam.js; nothing while its address is empty)
  steamLine($("res-steam"), r.won, { say: (step) => track.event("vad_steam", { step, where: "results" }) });
  letEverythingGo();
  show("result");
  if (r.won) for (let i = 0; i < Math.min(5, gd.total); i++) setTimeout(() => sfx.kaching(), 250 + i * 160);
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// a tip, never the same twice until all have been seen
function nextTip() {
  const all = G.tips;
  if (!all.length) return null;
  let left = all.filter((t) => !opt.tips.includes(t.id));
  if (!left.length) { const last = opt.tips[opt.tips.length - 1]; opt.tips = []; left = all.length > 1 ? all.filter((t) => t.id !== last) : all; }
  const tip = left[Math.floor(Math.random() * left.length)];
  opt.tips.push(tip.id);
  save();
  return tip;
}

/* --------------------------------------------------------- what just happened -- */
const spell = (phrase) => G.game.phrases[phrase].names.join(" ");
function toast(html, cls = "", secs = 1.9) { const t = $("toast"); t.innerHTML = html; t.className = "play-only"; void t.offsetWidth; t.className = `play-only show ${cls}`; G.toastT = secs; }
function banner(small, big, secs, cls = "") { const b = $("banner"); b.innerHTML = `<small>${small}</small><b>${big}</b>`; b.className = "play-only"; void b.offsetWidth; b.className = `play-only show ${cls}`; G.bannerT = secs; }

function handle() {
  const g = G.game, S = G.stage;
  let ghostHealed = false;
  for (const ev of core.drain(g)) {
    const a = ev.enemy ? S.actors.get(ev.enemy) : null;
    S.event(g, ev);
    const pan = a ? clamp((a.x - g.cam - 720) / 720, -1, 1) : 0;
    const sfx = bellOf(loud, ev, ev.kind || a?.kind, pan) ? hush : loud;       // the seven new bosses sound as bosses/words.js says
    if (WISPS[ev.kind] && wispHeard(ev, { sfx, banner, toast, pan, G, letEverythingGo, name: CONFIG.enemies[ev.kind].name })) { G.art.event(ev, G.fr, a); continue; }
    if (cuckooHeard(ev, { sfx, banner, toast, pan, G, letEverythingGo, name: CONFIG.enemies.cuckoo.name })) { G.art.event(ev, G.fr, a); continue; }
    if (musicBoxHeard(ev, { sfx, banner, toast, pan, G, letEverythingGo, name: CONFIG.enemies.musicbox.name })) { G.art.event(ev, G.fr, a); continue; }
    switch (ev.type) {
      case "right": {
        G.cards.flash(ev.phrase, ev.at);
        if (ev.heal) { sfx.gather(ev.at); break; }
        if (g.fire === "charge") sfx.gather(ev.at);
        const t = S.lastTarget, from = t && G.cards.noteAt(t, ev.at);
        if (from && G.fr) S.motes.push({ x: from.x, y: from.y, t: 0, life: 0.34, seed: ev.at });
        break;
      }
      case "begin": S.lastTarget = ev.enemy; break;
      case "fire": if (ev.spell === "hymn") sfx.chant(g.stats.right % 3, pan * 0.5); else if (ev.spell === "balm") sfx.twinkle(0); else if (ev.spell === "frost") sfx.frost(pan * 0.5); else if (ev.spell === "lightning") sfx.spark(pan * 0.5); else sfx.fire(ev.left, pan * 0.5); break;
      // the priest's: a creature turned (and one too many goes home), a boss that cannot be, his side healed, a convert called
      case "converted": sfx.chant(2, pan); sfx.converted(); G.kills++; if (ev.home) { if (!opt.told.home) { opt.told.home = true; save(); toast(`${CONFIG.priest.most} fight for you already: <span>this one goes home</span>`, "soft", 3); } } else if (!opt.told.converted) { opt.told.converted = true; save(); toast("<span>Converted</span>: it fights for you from level to level, until it falls. Nothing heals it", "soft", 3.8); } break;
      case "unconvertible": sfx.refuse(); toast("A boss <span>cannot be converted</span>: every note on its music heals your side", "soft", 4.2); break;
      case "callcard": if (!opt.told.call) { opt.told.call = true; save(); toast("Play a convert's <span>green card</span>: it attacks at once", "soft", 3.2); } break;
      case "call": sfx.chant(1, pan); break;
      case "mend": if (ev.n > 0) sfx.heal(); break;
      case "allyleap": sfx.hop(pan); break;
      case "heap": sfx.poof(pan); if (!opt.told.heap) { opt.told.heap = true; save(); toast("It rolls itself together again, <span>once</span>", "soft", 3); } break;
      case "again": sfx.rollup(pan); break;
      case "hop": sfx.hop(pan); break;
      case "land": if (Math.random() < 0.35) sfx.ribbit(pan); break;
      case "gone": case "back": sfx.woo(pan); break;
      case "lamp": sfx.lamp(clamp((ev.x - g.cam - 720) / 720, -1, 1)); if (ev.n === 1) toast("Every lamp you pass is lit, and gives you <span>a little mana</span>", "soft", 3); break;
      case "ghost": sfx.ghost(); break;
      case "ghostback": sfx.twinkle(0); break;                                     // rested: his portrait says ready
      case "knock": sfx.knock(ev.n, ev.of); break;
      case "ghostheal": sfx.ghostheal(); break;
      case "mozart": sfx.twinkle(0); sfx.star(0); break;
      case "rubato": sfx.nocturne(); break;                                          // Chopin's nocturne begins
      case "nocturne": if (ev.k % 3 === 1) sfx.twinkle(-0.2); break;
      case "campanella": sfx.ding(((ev.n % 5) - 2) * 0.25); break;                   // Liszt's little bells, one by one
      case "organ": sfx.pipes(0); break;                                             // Bach's pipes rise
      case "voice": sfx.pipes(ev.n); break;
      case "blocked": sfx.block(); break;
      case "bellstroke": sfx.greatbell(ev.n - 1); break;                             // Rachmaninoff's three great bells
      case "allystar": sfx.twinkle(pan); break;
      case "allyshot": sfx.pop(0); break;
      case "cork": sfx.boom(); break;
      case "starburst": sfx.frosthit(clamp((ev.x - g.cam - 720) / 720, -1, 1)); break;
      case "boss-rear": sfx.whip(pan); break;
      case "boss-about": sfx.rear(pan); break;
      case "boss-ram": sfx.gallop(pan); sfx.thump(1); break;
      case "boss-crouch": sfx.rattle(); break;
      case "boss-hop": sfx.hop(pan); break;
      case "boss-thump": sfx.thump(ev.big ? 1.4 : 0.7); break;
      case "straw": sfx.straw(pan); break;
      case "hit": if (ev.by === "mozart") { sfx.ding(pan); break; } if (ev.by === "liszt") { sfx.twinkle(pan); break; } if (ev.spell === "hymn") { sfx.twinkle(pan); break; } if (ev.by !== "fire") { if (ev.by === "dart") sfx.dart(pan); break; } if (ev.spell === "frost") sfx.frosthit(pan); else if (ev.spell === "lightning") sfx.sparkhit(pan); else sfx.hit(pan); break;
      case "splash": if (ev.spell === "hymn") sfx.twinkle(pan); else sfx.splash(pan); break;
      case "leap": sfx.spark(pan); break;
      case "bird": sfx.bird(0.1); break;
      case "zap": sfx.zap(pan); break;
      case "star": sfx.star(clamp((ev.x - g.cam - 720) / 720, -1, 1)); break;
      case "pounce": sfx.pounce(pan); break;
      case "lob": sfx.lob(); break;
      case "boom": sfx.boom(); break;
      case "heal": if (ev.soft) break; if (!ev.ghost || !ghostHealed) { ghostHealed ||= !!ev.ghost; sfx.heal(); } break;      // a ghost heals the whole army at once: one chime, not one for each
      case "allyhit": sfx.clank(pan); break;
      case "allyhurt": sfx.clank(pan); break;
      case "allydown": sfx.allydown(pan); if (!ev.convert) toast(`<b>${ev.name}</b> has fallen`, "bad", 2.6); break;
      case "green": if (!opt.told.green) { opt.told.green = true; save(); toast(`Play a friend's <span>green notes</span> through to heal him`, "soft", 3.4); } break;
      case "left": sfx.take(); if (!opt.told.drop) { opt.told.drop = true; save(); toast("Something was left behind: <span>walk to it</span>", "soft", 3); } break;
      case "take": sfx.take(); toast({ splash: g.P.priest ? "<span>Splash</span>: every note turns whoever is near, for a while" : "<span>Splash</span>: every bolt splashes for a while", grenade: `<span>A grenade</span>: hold ${nameOf(g.H.grenade)}, the longer, the farther`, staff: g.P.priest ? "<span>A better staff</span>: every note turns more, for good" : "<span>A better staff</span>: every bolt hits harder, for good" }[ev.kind], "soft", 2.4); break;
      case "rear": sfx.rear(pan); if (!opt.told.horse) { opt.told.horse = true; save(); toast("It will run along that line: <span>step aside</span>", "soft", 2.8); } break;
      case "charge": sfx.gallop(pan); break;
      case "stray": case "empty": if (ev.bolt) { if (g.P.spell === "hymn") sfx.chant(g.stats.right % 3, 0); else if (g.P.spell === "frost") sfx.frost(0); else if (g.P.spell === "lightning") sfx.spark(0); else sfx.fire(1, 0); } break;
      case "puff": sfx.puff(clamp((ev.x - g.cam - 720) / 720, -1, 1)); break;
      case "allydart": sfx.dart(pan); break;
      case "allycharge": sfx.gallop(0); break;
      case "revive": sfx.revive(); toast("The <span>spare spring</span> winds him up again", "soft", 2.6); break;
      case "drink": sfx.drink(); sfx.sparkle(); hud(); break;
      case "full": sfx.empty(); toast(ev.what === "health" ? "Health is full: <span>kept</span>" : "Mana is full: <span>kept</span>", "soft", 1.4); break;
      case "nopotion": sfx.empty(); toast(`No ${ev.what} potion`, "soft", 1.1); break;
      case "nogrenade": sfx.empty(); if (!ev.left) toast("No grenades", "soft", 1.1); break;
      case "windup": if (ev.kind === "crow") sfx.caw(pan); else if (ev.kind === "bat") sfx.ding(pan); break;
      case "dive": sfx.flap(pan); break;
      case "scuttle": sfx.scuttle(pan); break;
      case "boss-enter": if (ev.kind === "baron") sfx.organ(); else if (ev.kind === "king") sfx.rattle(); else sfx.toll(); letEverythingGo(); banner(BOSS[ev.kind].enter, CONFIG.enemies[ev.kind].name, 3.8, "bossin"); break;
      case "boss-land": if (ev.kind === "bellringer") sfx.land(); else if (ev.kind === "baron") { sfx.whip(0); sfx.organ(); } else { sfx.thump(1.4); sfx.caw(0.3); } break;
      case "boss-fight": if (ev.kind === "bellringer") sfx.bell(0, 0.7); toast(BOSS[ev.kind].tip, "soft", 5); break;
      case "boss-pull": if (ev.kind === "bellringer") sfx.bell(pan, 0.9); else if (ev.kind === "baron") sfx.brass(pan); else if (ev.what === "crows") sfx.caw(pan); else sfx.straw(pan); break;
      case "bell": if (ev.kind === "baron") sfx.brass(pan); else if (ev.kind === "king") { sfx.caw(pan); sfx.flap(pan); } else sfx.bell(pan, 1.3); break;
      case "counter": sfx.fire(0, 0); G.kills++; break;
      case "bellmet": sfx.ding(0); sfx.hit(0); break;
      case "boss-rage": if (ev.kind === "bellringer") sfx.rage(); else if (ev.kind === "baron") { sfx.whip(0); sfx.organ(); } else { sfx.rattle(); sfx.caw(-0.4); sfx.caw(0.5); } banner(BOSS[ev.kind].rage[0], BOSS[ev.kind].rage[1], 2.4, "bossin"); break;
      case "boss-bats": sfx.flap(0.6); break;
      case "kill": if (BOSS[ev.kind]) { if (ev.kind === "bellringer") sfx.unwind(); else if (ev.kind === "baron") { sfx.organ(); sfx.thump(1.4); } else for (let i = 0; i < 6; i++) setTimeout(() => sfx.caw(Math.sin(i * 2) * 0.7), i * 260); banner(BOSS[ev.kind].end, CONFIG.enemies[ev.kind].name, 3, "bossin"); G.hold = performance.now() + 3000; G.stage.shake = 1.2; } else sfx.kill(ev.kind, pan, ev.yelp); if (ev.by === "fire") G.kills++; break;
      case "taunt": sfx.taunt(ev.text, ev.kind || a?.kind, pan); break;
      case "roll": sfx.roll(pan); break;
      case "slash": sfx.slash(); break;
      case "hurt": sfx.hurt(); sfx.block(); break;
      case "casting": if (a?.kind === "bluerat") sfx.blow(pan); else if (a?.kind === "skeleton") sfx.bow(pan); else sfx.spellcast(pan); if (!G.toldSpell) { G.toldSpell = true; toast("It throws along your line: <span>step aside</span>", "soft", 2.6); } break;
      case "throw": if (a?.kind === "bluerat") sfx.dart(pan); else if (a?.kind === "skeleton") sfx.stroke(pan); else sfx.fire(1, pan); break;
      case "spellhit": sfx.spell(0); break;
      case "dodged": if (/spell|charge|leap/.test(ev.by)) sfx.dodge(); break;
      case "coin": sfx.kaching(); break;
      case "drop": if (!opt.toldCoins && g.phase === "fight") { opt.toldCoins = true; save(); toast("Walk to a <span>coin</span> and it is yours", "soft", 3); } break;
      case "levelup": sfx.levelup(); hud(true); if (!(G.hold > performance.now())) banner("Your wizard is", `Level ${ev.level} · HP & Mana Full`, 1.8, "lvlup"); break;
      case "gather": if (ev.n && !g.L.boss) banner("The street is quiet", "Gather the coins", 1.6); break;
      case "coinslost": toast(`${ev.n} left behind`, "soft", 1.4); break;
      case "wrong": {
        sfx.wrong();
        if (ev.phrase && g.phrases[ev.phrase]) {
          G.cards.wrong(ev.phrase, ev.at);
          toast(
            ev.stayed && ev.want != null
              ? `<b>${letterOf(ev.midi)}</b> is not it. Play <span>${nameOf(ev.want)}</span> to continue`
              : `<b>${letterOf(ev.midi)}</b> is not it. <span>${spell(ev.phrase)}</span>`,
            "bad"
          );
        } else if (ev.octave != null) toast(`Right letter, wrong octave: try ${nameOf(ev.octave)}`, "bad");
        else toast(`Nobody in reach begins on <b>${letterOf(ev.midi)}</b>`, "bad", 1.1);
        break;
      }
      case "switch": toast(`Left <span>${spell(ev.from)}</span>, now <span>${spell(ev.to)}</span>`, "soft", 1.3); break;
      case "fizzle": sfx.fizzle(); break;
      case "dry": { if (!(G.dryAt > performance.now())) { G.dryAt = performance.now() + 2500; toast("Out of mana: it is coming back", "soft", 1.6); } }; break;
      case "card": if (a?.golden) sfx.golden(); if (G.level === 1 && g.wave === 0 && !G.first && !G.lesson) { G.first = true; toast("Play the note it carries", "soft", 3.4); } break;
      case "wave": if (ev.rush) { toast(`And more of them: <span>${ev.name}</span>`, "soft", 2); sfx.wave(); } else if (!ev.boss) { banner(`Wave ${ev.wave + 1} of ${ev.of}`, ev.name, 1.9); sfx.wave(); } break;
      case "cleared": sfx.clear(); if (!ev.last) banner("All clear", ev.walkTo ? "Walk forward -> to the next encounter" : "On to the next", 1.8); break;
      case "won": banner("All clear", "The night is quiet", 1.6); break;
      case "lost": sfx.fall(); letEverythingGo(); break;
      case "hand-switch": {
        letEverythingGo();
        layKeys(g.hand, new Set(Object.values(g.phrases).flatMap((p) => p.notes)));
        G.cards.reset();
        for (const p of Object.values(g.phrases)) if (p.sheet && !G.engraved.has(p.sheet)) engrave(p).then((e) => G.engraved.set(p.sheet, e)).catch(oops);
        hud(true);
        if (opt.control !== "mouse") openHandSwitch(ev.hand);
        break;
      }
      case "chest": openChest(); break;
    }
    G.art.event(ev, G.fr, a);
  }
}

// what is said of the bosses (and of the seven new ones, bosses/words.js)
const loud = sfx, hush = new Proxy({}, { get: () => () => {} });
const BOSS = {
  bellringer: { enter: "Midnight strikes", tip: "New notes after every hit. <span>Play a bell's note</span>, or step off its line", rage: ["He has had enough", "Twice as fast"], end: "He comes undone" },
  baron: { enter: "Somebody has wound the carousel", tip: "He rides where the dashes are: <span>step out of his way</span>. Play a ring's note, or leave its middle", rage: ["He turns his horse about", "Twice as many rings"], end: "It stands still at last" },
  king: { enter: "That one was not there before", tip: "<span>Play a crow's note</span>, or dodge it. Off the straw's line, out of the red circle", rage: ["He has changed his head", "And called more crows"], end: "His crows take him home" },
  ...BOSS_WORDS,
};
BOSS.musicbox = MUSIC_BOX; ALIAS.musicbox = "bigmummy";       // Claude's Für Elise: its sounds are in bosses/music-box.js (heard)
BOSS.cuckoo = CUCKOO; ALIAS.cuckoo = "bigmummy";               // and its Cuckoo Clock (bosses/cuckoo.js)
for (const k of Object.keys(WISPS)) { BOSS[k] = WISPS[k]; ALIAS[k] = "bigmummy"; }      // Feux follets' great wisps (bosses/wisp.js)
ALIAS.wisp = "mummy";                                           // and its little ones, in the two other looks
/* --------------------------------------------------------------------- HUD -- */
const H = {};
function set(id, k, v, f) { if (H[k] === v) return; H[k] = v; f($(id), v); }
function hud(all) {
  const g = G.game;
  if (!g) return;
  if (all) for (const k of Object.keys(H)) delete H[k];
  const w = g.wizard, need = core.needFor(CONFIG, w.level);
  set("hud", "hp", Math.ceil(w.hp) + "/" + w.maxHp, (el) => { const v = Math.ceil(w.hp), k = clamp(w.hp / w.maxHp); el.querySelector(".hp i").style.transform = `scaleX(${k})`; el.querySelector(".hp b").style.transform = `scaleX(${k})`; $("hp-n").textContent = v; el.classList.toggle("low", k < 0.3); });
  set("hud", "mp", Math.floor(w.mana * 4) / 4 + "/" + w.maxMana, (el) => { el.querySelector(".mp i").style.transform = `scaleX(${clamp(w.mana / w.maxMana)})`; $("mp-n").textContent = Math.floor(w.mana); el.classList.toggle("dry", w.mana < 3); });
  set("hud", "xp", w.level + ":" + w.xp, (el) => { $("xp-l").textContent = w.level; el.querySelector(".xp i").style.transform = `scaleX(${clamp(w.xp / need)})`; });
  const waves = g.L.waves.map((_, i) => (i < g.wave || (i === g.wave && /gather|outro|won/.test(g.phase)) ? "done" : i === g.wave ? "now" : "")).join();
  set("hud-waves", "waves", waves, (el) => { el.innerHTML = waves.split(",").map((c) => `<i class="${c}"></i>`).join(""); });
  set("hud-coins", "coins", g.stats.coins, (el, v) => { el.textContent = v; const p = el.parentElement; if (v) { p.classList.remove("got"); void p.offsetWidth; p.classList.add("got"); } });
  set("hud-foes", "foes", Math.max(0, g.stats.total - g.stats.killed), (el, v) => { el.textContent = v; });
  const n = g.stats.right + g.stats.wrong;
  set("hud-acc", "acc", n ? Math.round(core.accuracyOf(g) * 100) + "%" : "100%", (el, v) => { el.textContent = v; });
  const kit = Object.keys(run.cards).map((id) => id + g.P.cards[id]).join() + "|" + JSON.stringify(g.bag) + "|" + g.P.staff + "|" + Math.ceil(g.buffs.splash);
  set("kit", "kit", kit, (el) => { el.innerHTML = UI.kitRow(run.cards) + (g.P.staff ? `<span class="k d">${DROP.staff}<b>${g.P.staff}</b></span>` : "") + ["health", "mana", "revive"].filter((k) => g.bag[k] > 0).map((k) => `<span class="k d">${SHOPI[k]}<b>${g.bag[k]}</b></span>`).join("") + (g.buffs.splash > 0 ? `<span class="k d on">${DROP.splash}<b>${Math.ceil(g.buffs.splash)}</b></span>` : ""); });
  set("keys", "gren", `${g.grenades}/${g.bag.health}/${g.bag.mana}`, () => dressKeys());
  // (the priest's converts are one line, not his army: how many, and a small bar for each with its own health, which
  // it keeps from level to level and nothing heals)
  const own = g.allies.filter((a) => !a.convert), turned = g.allies.filter((a) => a.convert && a.hp > 0);
  set("friends", "friends", own.map((a) => `${a.id}:${Math.ceil(a.hp)}`).join() + "|" + turned.map((a) => `${a.id}:${Math.ceil(a.hp)}`).join(), (el) => {
    const state = (a) => (a.hp <= 0 ? "gone" : a.hp < a.maxHp * 0.5 ? "weak" : ""), pct = (a) => Math.round(clamp(a.hp / a.maxHp) * 100);
    // up to CONFIG.allies.chips each has a chip with his name; a bigger army is a bar apiece, so that it stays in its corner
    const small = own.length > CONFIG.allies.chips;
    el.classList.toggle("many", small);
    const converts = turned.length ? `<span class="fr cv"><em>${turned.length} converted</em><span class="cvs">${turned.map((a) => `<b class="cvp ${state(a)}" title="${a.name}"><u style="height:${pct(a)}%"></u></b>`).join("")}</span></span>${small ? '<b class="br"></b>' : ""}` : "";
    el.innerHTML = own.map((a) => (small ? `<span class="fr pip ${state(a)}" title="${a.name}"><u style="height:${pct(a)}%"></u></span>` : `<span class="fr ${state(a)}"><em>${a.name}</em><i><u style="width:${pct(a)}%"></u></i></span>`)).join("") + converts;
  });
  const gh = core.ghosts(g), A = g.attack;
  set("ghosts", "ghosts", gh.map((o) => o.who + (o.used ? "u" : A && A.phrase === o.phrase ? "a" + A.i : o.ready ? "r" : "w")).join(), (el) => paintGhosts(el, g, gh));
  const bo = g.enemies.find((e) => e.K.boss && e.boss && e.hp > 0);
  if (bo) set("boss", "bossname", bo.K.name, (el, v) => { el.querySelector("b").textContent = v; });
  $("boss").classList.toggle("show", !!bo && bo.boss.state !== "enter" || !!(bo && bo.boss.landed));
  if (bo) set("boss", "boss", Math.ceil(bo.hp) + ":" + bo.boss.phase, (el) => { const k = clamp(bo.hp / bo.maxHp); el.querySelector("i").style.transform = el.querySelector("u").style.transform = `scaleX(${k})`; el.classList.toggle("two", bo.boss.phase === 2); });
  $("hud-diff").hidden = g.difficulty !== "hard";
  const multiHand = !!(g.L.handSwitchAt > 0 || g.L.waves?.some((w) => w.hand && w.hand !== g.L.hand));
  const handEl = $("hud-hand");
  handEl.hidden = g.hand !== "l" && !multiHand;
  handEl.textContent = g.hand === "l" ? "LEFT HAND" : "RIGHT HAND";
  handEl.classList.toggle("right", g.hand !== "l");
  const gather = g.phase === "gather" && g.coins.length > 0;
  $("gather").classList.toggle("show", gather);
  if (gather) { const left = Math.max(0, CONFIG.gather - g.phaseT), el = $("gather"); el.firstElementChild.textContent = g.coins.length; el.children[1].textContent = g.coins.length === 1 ? "coin left" : "coins left"; el.querySelector("u").style.transform = `scaleX(${left / CONFIG.gather})`; }
  const actKey = g.control === "mouse" ? `${g.bag.health}/${g.bag.mana}/${g.grenades}/${g.bag.revive}/${gh.map((o) => o.who + (o.used ? "u" : o.ready ? "r" : "w")).join(",")}` : "piano";
  set("action-bar", "act", actKey, (el) => {
    if (g.control !== "mouse") { el.innerHTML = ""; return; }
    const ghOpen = gh.find((o) => o.ready), ghAny = gh.length > 0, soon = soonest(gh);
    const ghLabel = ghOpen ? `${CONFIG.ghosts[ghOpen.who].short} <i class="ok">ready</i>` : soon ? `${CONFIG.ghosts[soon.who].short} <i class="cd" data-who="${soon.who}"></i>` : ghAny ? "Wait" : "None";
    const ghSvg = ghOpen ? GHOST[ghOpen.who] : soon ? GHOST[soon.who] : ghAny ? GHOST[gh[0].who] : GHOST.beethoven;
    el.innerHTML = [
      `<button type="button" class="act-slot ${g.bag.health ? "" : "empty"}" data-act="health"><kbd>1</kbd>${SHOPI.health}<b>${g.bag.health}</b></button>`,
      `<button type="button" class="act-slot ${g.bag.mana ? "" : "empty"}" data-act="mana"><kbd>2</kbd>${SHOPI.mana}<b>${g.bag.mana}</b></button>`,
      `<button type="button" class="act-slot ${g.grenades ? "" : "empty"}" data-act="grenade"><kbd>Q/3</kbd>${DROP.grenade}<b>${g.grenades}</b></button>`,
      `<button type="button" class="act-slot ${g.bag.revive ? "" : "empty"}" data-act="revive"><kbd>4</kbd>${SHOPI.revive}<b>${g.bag.revive}</b></button>`,
      `<button type="button" class="act-slot ${ghOpen ? "ready" : "empty"}" data-act="ghost"><kbd>E</kbd>${ghSvg}<span>${ghLabel}</span></button>`,
      `<span class="act-tip">WASD Move · Click / Space Fire</span>`,
    ].join("");
  });
  ghostClocks(gh);
}

// the ghosts he may call: a small portrait each, with its notes. Called, he rests: the seconds before he can be called
// again are on his face, counting down (ghostClocks), and his notes stay, dimmed, so nothing moves; rested, he is ready
function paintGhosts(el, g, list) {
  el.replaceChildren(...list.map((o) => {
    const d = document.createElement("div"), on = g.attack && g.attack.phrase === o.phrase, e = G.engraved.get(g.phrases[o.phrase].sheet);
    d.className = `gh ${o.used ? "used" : on ? "on" : o.ready ? "ready" : "wait"}`;
    d.dataset.who = o.who;
    d.innerHTML = `<span class="face">${GHOST[o.who]}<span class="cd"></span><b class="sec"></b></span><span class="tag">${o.used ? "back in" : o.ready || on ? "ready" : "wait"}</span><span class="nt"><em class="left"></em></span>`;
    const nt = d.lastElementChild;
    if (e) nt.append(notesOn(e, 62, (i) => (on && i < g.attack.i ? "#d63a12" : on && i === g.attack.i ? "#1a4fa0" : "#1a1220")));
    return d;
  }));
  ghostClocks(list, true);
}
// the ghost who is back soonest, of those who rest
const soonest = (list) => list.filter((o) => o.used).sort((a, b) => a.wait - b.wait)[0] || null;
// the clocks on the portraits and on the action bar: whole seconds, written only when they change, and a ring that
// fills while he rests
function ghostClocks(list, all = false) {
  for (const o of list) {
    const d = $("ghosts").querySelector(`.gh[data-who="${o.who}"]`);
    if (!d) continue;
    const s = o.used ? String(Math.max(1, Math.ceil(o.wait))) : "", k = o.used && o.of > 0 ? (1 - o.wait / o.of).toFixed(3) : "1", cd = d.querySelector(".cd"), sec = d.querySelector(".sec");
    if (all || sec.textContent !== s) { sec.textContent = s; sec.classList.toggle("on", !!s); cd.classList.toggle("on", !!s); d.querySelector(".left").textContent = s ? s + "s" : ""; }
    if (all || cd.dataset.k !== k) { cd.dataset.k = k; cd.style.setProperty("--k", k); }
  }
  const b = $("action-bar").querySelector(".cd[data-who]"), o = b && list.find((x) => x.who === b.dataset.who);
  if (o) { const s = Math.max(1, Math.ceil(o.wait)) + "s"; if (b.textContent !== s) b.textContent = s; }
}
// a phrase on a small canvas, so many pixels high
function notesOn(e, h, col = () => "#1a1220") {
  const k = h / 9.4, d = Math.min(2, devicePixelRatio || 1) * 1.5, c = document.createElement("canvas");
  c.width = Math.ceil(e.w * k * d); c.height = Math.ceil(h * d); c.style.cssText = `width:${e.w * k}px;height:${h}px`;
  const x = c.getContext("2d"); x.scale(k * d, k * d); x.translate(0, 2.5); paint(x, e, "#1a1220", col, "#5c4a52");
  return c;
}
// the places on the glass that the cards leave free
let blocks = [], blockAt = 0;
function blocked() {
  if (performance.now() < blockAt) return blocks;
  blockAt = performance.now() + 300;
  blocks = [...["friends", "kit", "ghosts"].map($), ...document.querySelectorAll("#hud .plate")].filter((el) => el.childElementCount && G.screen === "play").map((el) => { const b = el.getBoundingClientRect(), S = G.view.S; return { l: b.left / S - 4, r: b.right / S + 4, t: b.top / S - 4, b: b.bottom / S + 4 }; });
  return blocks;
}

/* ---------------------------------------------------------------- the frame -- */
const cv = $("cv"), gl = $("gl"), c2 = cv.getContext("2d");
const frameErrs = new Set();
function guardFrame(tag, fn) {
  try { return fn(); }
  catch (err) {
    if (!frameErrs.has(tag)) { frameErrs.add(tag); diag("error", `frame:${tag}`, err, err?.stack); }
    return undefined;
  }
}
let lastDiagSize = "";
function size() {
  const pausedFromTitle = G.screen === "pause" && G.pauseState.from === "title";
  const W = Math.max(1, innerWidth || 1280), H_ = Math.max(1, innerHeight || 720), minH = 700, near = !G.game && (G.screen === "title" || G.screen === "teach" || pausedFromTitle) ? 1.22 : 1;   // the title stands closer
  const inPlayLook = G.screen === "pause" && G.pauseState.from === "play";
  // held upright, a phone sees less of the street, nearer, so the street is not a thin strip along the bottom
  const playLook = /^(play|result|cards|ghost)$/.test(G.screen) || inPlayLook, up = UPRIGHT.matches;
  const zoom = playLook ? opt.zoom * (up ? CONFIG.look.upright / CONFIG.screen.width : 1) : 1, S = (Math.min(W / 1440, H_ / minH) * near) / zoom;
  const dpr = Math.min(devicePixelRatio || 1, 2) * G.quality;
  const cap = Math.min(dpr, Math.sqrt(5.2e6 / (W * H_)));
  const pw = Math.round(W * cap), ph = Math.round(H_ * cap);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; }
  const keysH = /^(play|result|cards|recruit|ghost)$/.test(G.screen) || inPlayLook ? (opt.keys === "off" ? 0 : CONFIG.look.keysHeight) : 0;
  document.documentElement.style.setProperty("--S", S * zoom);
  document.documentElement.style.setProperty("--keys", CONFIG.look.keysHeight + "px");
  const w = W / S, h = H_ / S;
  G.view = { W, H: H_, S, w, h, dpr: cap, zoom, card: Math.max(1, CONFIG.zoom.card * zoom), x0: (w - 1440 * zoom) / 2, keysH: keysH / S, base: h - keysH / S, horizon: h - keysH / S - CONFIG.look.ground };
  // the cards stay below the top of the screen's plates: upright, those are two rows high
  const hudB = up ? Math.round($("hud").getBoundingClientRect().bottom) : 0;
  if (up) document.documentElement.style.setProperty("--hud-b", hudB + "px"); else document.documentElement.style.removeProperty("--hud-b");
  G.view.top = up ? Math.max(88, hudB + 8) : 88;
  G.view.cardTop = G.view.top / S;
  if (G.game) core.setView(G.game, CONFIG.screen.width * zoom);
  const laneFar = G.view.horizon + CONFIG.look.horizon + 26;
  G.view.lane = (z) => laneFar + z * CONFIG.look.laneDepth;
  G.art?.resize(G.view);
  const sig = `${W}x${H_}:${gl.width}x${gl.height}:${cv.width}x${cv.height}:${G.screen}`;
  if (sig !== lastDiagSize) {
    lastDiagSize = sig;
    diag("info", "size", { W, H: H_, S: +S.toFixed(4), glSize: [gl.width, gl.height], cvSize: [cv.width, cv.height], screen: G.screen });
  }
}
addEventListener("resize", size);
function setZoom(v) { const z = Math.min(CONFIG.zoom.most, Math.max(1, v)); if (Math.abs(z - opt.zoom) < 1e-4) return; opt.zoom = z; save(); size(); if (G.screen === "pause") paintPause(); }
// the wheel, and two fingers (a trackpad's pinch comes as a wheel with the control key)
addEventListener("wheel", (e) => { if (!(G.screen === "play" || (G.screen === "pause" && G.pauseState.from === "play")) || e.target.closest?.(".panel")) return; e.preventDefault(); setZoom(opt.zoom * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.006 : 0.0012))); }, { passive: false });
let pinch = null;
const gap = (e) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
addEventListener("touchstart", (e) => { pinch = e.touches.length === 2 && G.screen === "play" && !e.target.closest?.("#keys") ? { d: gap(e), z: opt.zoom } : null; }, { passive: true });
addEventListener("touchmove", (e) => { if (pinch && e.touches.length === 2) { e.preventDefault(); setZoom((pinch.z * pinch.d) / Math.max(20, gap(e))); } }, { passive: false });
addEventListener("touchend", () => { pinch = null; });

function frame(now) {
  requestAnimationFrame(frame);
  // (a frame's stamp is when the frame began: the first one after a long load can be from before the
  // clock was set, and a frame that went back in time shook the screen hard for a second)
  const raw = Math.min(0.1, Math.max(0, (now - G.last) / 1000) || 0.016);
  G.last = now;
  watchSpeed(raw);
  tickAudio(raw);
  if (swapNow()) swapRun();
  if (!G.art || !G.view) return;
  if (G.art.usesGL && (!gl.width || !gl.height)) size();
  const live = G.screen === "play";
  const dt = G.frozen ? 0 : raw;
  if (G.screen === "map") return;
  if ((G.screen === "shop" || (G.screen === "pause" && G.pauseState.from === "shop")) && G.art.shop) { const V = G.view, k = V.dpr * V.S, shopDt = G.screen === "pause" ? 0 : dt; G.t += shopDt; c2.setTransform(k, 0, 0, k, 0, 0); c2.globalAlpha = 1; c2.globalCompositeOperation = "source-over"; guardFrame("shop", () => G.art.shop(c2, { view: V, t: G.t, dt: shopDt })); return; }
  if (G.screen === "wizards" && G.art.gallery) { const V = G.view, k = V.dpr * V.S; G.t += dt; c2.setTransform(k, 0, 0, k, 0, 0); c2.globalAlpha = 1; c2.globalCompositeOperation = "source-over"; guardFrame("gallery", () => G.art.gallery(c2, { view: V, t: G.t, dt, sel: UI.pick })); return; }
  if (G.screen === "recruit" && !G.frozen) guardFrame("recruit", () => UI.stepRecruit(dt * (G.speed || 1)));
  if (G.treasure && G.screen === "play") {
    guardFrame("treasure", () => {
      const prev = G.treasure.phase;
      stepTreasure(G.treasure, raw);
      if (prev === "countdown" && G.treasure.phase === "active") sfx.wave();
      if (prev === "active" && G.treasure.phase === "done" && !G.treasure.step) sfx.fizzle();      // (with coins: the till's ring)
      claimChest();
      paintTreasure();
    });
  }
  if (live && G.game && !G.frozen) guardFrame("core", () => { core.step(G.game, dt * (G.speed || 1)); handle(); G.lesson?.tick(dt * (G.speed || 1)); });
  guardFrame("draw", () => draw(live || /^(title|result|teach|cards|recruit|wizards|shop|ghost)$/.test(G.screen) ? dt * (live ? G.speed || 1 : 1) : 0));
  if (live && G.game) {
    guardFrame("hud", () => hud());
    if (G.toastT > 0 && (G.toastT -= dt) <= 0) $("toast").className = "play-only";
    if (G.bannerT > 0 && (G.bannerT -= dt) <= 0) $("banner").className = "play-only";
    const g = G.game;
    if (g.phase === "won" && !G.endShown) { G.endShown = true; result(); }
    else if (g.phase === "lost" && !G.endShown && G.stage.lost > 1.6) { G.endShown = true; result(); }
    guardFrame("hints", () => { steps(g); hints(g); });
  }
  countFrame(now);              // (last: its words are written after the frame has read the screen, see blocked)
}
let stepAt = 0;
function steps() { const w = G.stage.wiz; const n = Math.floor(w.walk / Math.PI); if (n !== stepAt && Math.hypot(w.vx, w.vz * 200) > 10) sfx.step(-0.3); stepAt = n; }
function hints(g) {
  const seen = g.enemies.some((e) => core.alive(e) && core.onScreen(g, e) && core.inRange(g, e)), more = g.enemies.some(core.alive);
  const nextWave = g.L.waves[g.wave + 1];
  const waitCheckpoint = g.phase === "between" && !more && nextWave?.at != null && g.wizard.x < nextWave.at;
  const idle = (g.phase === "fight" && more && !seen) || waitCheckpoint;
  G.empty = idle ? (G.empty || 0) + 1 / 60 : 0;
  if (waitCheckpoint && G.empty > 2.0 && G.walkPromptWave !== g.wave) {
    G.walkPromptWave = g.wave;
    toast(g.control === "mouse" ? "Walk right <span>-> / D</span> to reach the next encounter" : `Walk right with <span>${nameOf(g.H.move.right)}</span> or <span>-></span> to continue`, "soft", 3.2);
  }
  if (g.control === "mouse") { hintTo(null); return; }
  let p = null;
  const firstTime = G.level === 1 && !G.loose && !run.won.includes(1);                 // the key to press stays lit until level 1 has been won once
  if (g.L.letters && (firstTime || G.kills < CONFIG.look.hintKills) && g.phase === "fight") {
    if (g.attack) { const P = g.phrases[g.attack.phrase]; p = P.notes[core.wants(P, g.attack)[0]]; }
    else { let at = Infinity; for (const e of g.enemies) if (core.alive(e) && e.phrase && core.onScreen(g, e) && core.inRange(g, e) && !core.spoken(g, e) && Math.abs(e.x - g.wizard.x) < at) { at = Math.abs(e.x - g.wizard.x); p = g.phrases[e.phrase].notes[0]; } }
  }
  if (G.lesson) { hintTo(G.lesson.lit().note); lessonKeys(); return; }
  hintTo(p);
  // nobody left on the screen, somebody still on the way or ahead at a checkpoint: the moving key says so
  keys?.map.get(g.H.move.right)?.classList.toggle("hint", G.empty > (waitCheckpoint ? 0.25 : 0.5));
  if (G.empty > 0.5 && !waitCheckpoint && G.level === 1 && !G.told) { G.told = true; toast(`Walk to them with <span>${nameOf(g.H.move.right)}</span>: you reach as far as the ring`, "soft", 3.2); }
}

function draw(dt) {
  const g = G.game, V = G.view, S = G.stage;
  G.t += dt;
  let cam;
  if (g) cam = g.cam;
  else {
    // the title: the camera drifts, the horde keeps coming
    const A = G.attract;
    if (!A) return;
    A.t += dt;
    cam = TITLE_X;
    if (A.recruit) conversionScene(A, dt);
    else for (const a of S.actors.values()) { a.x += a.vx * dt; a.hurt = 0; if (a.up) { a.vx = Math.sin(A.t * 0.5 + a.id) > 0 ? -14 : 14; a.face = Math.sign(a.vx); a.x = Math.min(a.ledge.x1 - 20, Math.max(a.ledge.x0 + 20, a.x)); } else if (a.x < TITLE_X + 900) a.x += 420; }
    S.wiz.vx = 0;
    if (!A.recruit) { if (Math.sin(A.t * 0.9) > 0.985) S.wiz.cast = 1; S.wiz.lights = Math.floor((A.t * 0.8) % 6); }
  }
  S.step(g, dt);
  const shake = CALM ? 0 : S.shake * S.shake * 9;
  const f = {
    view: V, t: G.t, dt, cam: cam - V.x0, place: G.place, weather: G.weather || null, stage: S, wiz: S.wiz, game: g, wizard: wizardNow(),
    title: !g, range: core.rangeOf(g || { cfg: CONFIG }), sx: Math.sin(G.t * 71) * shake, sy: Math.cos(G.t * 83) * shake, phase: g ? g.phase : "title",
  };
  f.cardTop = ($("boss").classList.contains("show") ? V.top + 94 : V.top) / V.S;      // below his bar, when there is one
  f.block = g ? blocked() : null;
  f.project = (x, z, h) => G.art.project(x, z, h, f);
  G.fr = f;
  const k = V.dpr * V.S;
  c2.setTransform(k, 0, 0, k, 0, 0);
  c2.globalAlpha = 1;
  c2.globalCompositeOperation = "source-over";
  G.art.draw(c2, f);
  c2.setTransform(k, 0, 0, k, 0, 0);
  if (g) {
    if (!G.art.loot) guardFrame("plainLoot", () => plainLoot(c2, f, g));
    if (g.control !== "mouse") {
      const letters = opt.letters === "on" || (opt.letters === "auto" && g.L.letters);
      guardFrame("cardsStep", () => { G.cards.step(g, S, f, G.engraved, letters, dt); if (g.P.cloud) S.liftCloud(f, G.cards.list, dt); });
      guardFrame("floatsBack", () => drawFloats(c2, f, true));        // words go behind the music
      guardFrame("cardsDraw", () => G.cards.draw(c2, f, G.art));
    } else {
      guardFrame("floatsBack", () => drawFloats(c2, f, true));
      guardFrame("mouseUI", () => drawMouseUI(c2, f, g));
    }
    guardFrame("floatsFront", () => {
      drawFloats(c2, f, false);
      drawMotes(c2, f);
      drawRest(c2, f, g);
      drawAim(c2, f, g);
      if (g.phase === "gather") pointers(c2, f, g);
    });
  }
  if (A_(G) && opt.control !== "mouse") { const Z = UI.rec; guardFrame("recruitCards", () => { G.cards.step(conversionGame(Z.r), S, f, G.engraved, Z.F.letters && opt.letters !== "off", dt); drawFloats(c2, f, true); G.cards.draw(c2, f, G.art); drawFloats(c2, f, false); }); }
  else if (A_(G)) { drawFloats(c2, f, true); drawFloats(c2, f, false); }
  guardFrame("artAfter", () => G.art.after?.(c2, f));
}
const A_ = (G) => G.screen === "recruit" && UI.rec && G.attract?.recruit;
// the conversion's stage: the priest at the left, his people behind him, and whoever is walking at him
const PRIEST = 8, KINDS = { swordsman: "wildswordsman", archer: "wildarcher", knight: "wildknight", mage: "wildmage", cannon: "wildcannon" };
function recruitScene(L, R, F) {
  const h = core.createGame({ cfg: CONFIG, level: L.n, seed: 3, wizard: wizardNow() });
  G.stage.alias = G.art.n === 3 ? null : ALIAS;
  G.stage.reset(h);
  G.cards.reset();
  G.attract = { t: 0, recruit: true, ko: 0 };
  G.art.setWizard?.(PRIEST);
  Object.assign(G.stage.wiz, { x: TITLE_X + CONFIG.recruit.at, z: 0.5, face: 1, turn: 1, vx: 0, vz: 0 });
  R.allies.slice(0, CONFIG.allies.chips).forEach((a, i) => person(a.id, a.kind, TITLE_X + 130 - (i % 3) * 62, [0.2, 0.8, 0.5, 0.05, 0.95, 0.35][i % 6], 1));
  G.place = L.place; G.weather = L.weather;
  diag("info", "recruitScene", { level: L.n, place: L.place, glSize: [gl.width, gl.height] });
  G.art.enter(G.place, G.weather);
  for (const id of UI.rec.r.ids) { const p = F.set[id]; if (!G.engraved.has(p.sheet)) engrave(p).then((e) => G.engraved.set(p.sheet, e)); }
  if (G.pressed) music.play(L.music);
}
const aliased = (k) => (G.stage.alias && G.stage.alias[k]) || k;
function person(id, kind, x, z, face) { const k = aliased(kind), K = KIND[k], a = { id, kind: k, K, ally: true, tall: K.tall, y: 0, up: 0, drop: null, calm: 0, face, vx: 0, walk: 1, step: 0.075, hurt: 0, wind: 0, strike: 0, roll: 0, rollA: 0, cast: 0, golden: false, mode: "walk", dead: -1, age: 0, lit: 0, litTo: 0, seed: String(id).length + z * 9, hp: 1, maxHp: 1, slow: 0, burn: 0, marks: 0, rage: 0, heal: 0, seen: true, x, z }; G.stage.actors.set(id, a); return a; }
function conversionScene(A, dt) {
  const Z = UI.rec, S = G.stage, w = S.wiz;
  if (!Z) return;
  const r = Z.r;
  w.z = r.priest.z; w.vz = r.priest.vz; w.vx = 0; w.face = 1;
  w.lights = r.attack ? r.attack.i : 0;
  w.joy = r.phase === "over" && !/hit|wrong/.test(r.why) && r.converted.length ? 1 : 0;
  A.ko = /hit|wrong/.test(r.why || "") && r.phase === "over" ? A.ko + dt : 0;
  S.lost = A.ko;
  for (const u of r.units) {
    let a = S.actors.get(u.id);
    if (!a) { if (u.turned && u.gone > 6) continue; a = person(u.id, KINDS[u.kind], TITLE_X + u.x, u.z, -1); a.wild = true; a.kindAfter = u.kind; a.step = 0.085; }
    if (u.turned) {
      // it spins, cheers, and walks over to him
      if (a.wild && u.gone > 0.16) { const b = person(u.id, a.kindAfter, a.x, a.z, 1); b.age = 1; b.wild = false; b.at = r.converted.length; G.art.event({ type: "heal", ally: u.id }, G.fr, b); }
      else if (!a.wild) { const b = a, to = u.gone < 1.1 ? b.x : b.at > 5 ? TITLE_X - 300 : TITLE_X + 120 - ((b.at * 53) % 150), d = to - b.x; b.heal = u.gone < 1.1 ? 1 : Math.max(0, b.heal - dt); b.vx = Math.abs(d) < 5 ? 0 : Math.sign(d) * Math.min(300, 80 + Math.abs(d)); b.x += b.vx * dt; b.face = b.vx < 0 ? -1 : 1; b.strike = u.gone < 1.1 ? Math.abs(Math.sin(u.gone * 9)) : 0; b.y = u.gone < 1.1 ? Math.abs(Math.sin(u.gone * 9)) * 26 : 0; if (!b.vx && u.gone > 1.5) b.face = 1; if (Math.abs(d) > 5) b.z += clamp(([0.15, 0.85, 0.5][b.at % 3]) - b.z, -0.3 * dt, 0.3 * dt); }
    } else { a.x = TITLE_X + u.x; a.z = u.z; a.vx = u.vx || 0; a.face = -1; a.wind = u.wind >= 0 ? 1 - u.wind / CONFIG.recruit.windup : 0; a.phrase = u.phrase; a.litTo = r.attack && r.attack.unit === u.id ? 1 : 0; a.hurt = Math.max(0, a.hurt - dt * 4); }
  }
}
function recruitEvent(ev, Z) {
  const S = G.stage, w = S.wiz, a = ev.unit ? S.actors.get(ev.unit) : null;
  if (ev.type === "right") { w.gather = 1; G.cards.flash(ev.phrase, ev.at); }
  else if (ev.type === "sung") { w.cast = 1; if (a) { a.hurt = 0.6; S.float(ev.left === 1 ? "once more" : `${ev.left} more`, a.x, a.z, a.tall * 1.05, { kind: "clean2", life: 0.9, col: "#d9b8ff" }); } }
  else if (ev.type === "wrong") { if (ev.phrase) G.cards.wrong(ev.phrase); S.wrongT = 0; w.hurt = 1; S.hurtFlash = 0.8; S.shake = 0.9; S.float("Wrong note!", w.x, w.z, w.tall * 1.1, { kind: "hurt", life: 1.8 }); }
  else if (ev.type === "converted") { w.cast = 1; w.up = 0.4; if (a) S.float("Converted!", a.x, a.z, a.tall * 1.15, { kind: "take", life: 1.8, col: "#8ff0b8" }); }
  else if (ev.type === "hit") { if (a) a.strike = 1; w.hurt = 1; S.hurtFlash = 0.8; S.shake = 0.9; S.float("Oof!", w.x, w.z, w.tall * 1.1, { kind: "hurt", life: 1.6 }); }
}
// what the cards need to know of a conversion
function conversionGame(r) {
  return { cfg: CONFIG, phrases: r.phrases, P: { damage: 1, range: 9 }, view: 1440, cam: 0, phase: "fight", bolts: [], queue: [], spells: [], allies: [], wizard: { x: CONFIG.recruit.at, z: r.priest.z }, attack: r.attack ? { ...r.attack, phrase: r.units.find((u) => u.id === r.attack.unit)?.phrase, target: r.attack.unit } : null, enemies: r.units.filter((u) => !u.turned).map((u) => ({ id: u.id, kind: u.kind, K: {}, hp: u.left, maxHp: u.of, phrase: r.phase === "run" ? u.phrase : null, x: u.x, z: u.z, y: 0, up: 0, golden: false })) };
}
function aimPoint(clientX, clientY) {
  const V = G.view, g = G.game, f = G.fr;
  if (!V || !g || !f) return null;
  const lx = clientX / V.S, ly = clientY / V.S;
  let pt = G.art?.unproject
    ? G.art.unproject(lx, ly, f, 0)
    : { x: g.cam + (lx / V.w) * core.widthOf(g), z: 0.5, h: Math.max(0, (0.5 - ly / V.h) * 420) };
  let hover = null, best = 52;
  for (const e of g.enemies) {
    if (!core.alive(e) || e.safe || !core.onScreen(g, e)) continue;
    const ch = e.y + (e.K.fly ? 44 : e.K.boss ? 90 : 48);
    const p = f.project(e.x, Math.max(0, e.z), ch);
    const d = Math.hypot(p.x - lx, p.y - ly);
    if (d < best) { best = d; hover = e; }
  }
  if (hover) pt = { x: hover.x, z: Math.max(0, hover.z), h: hover.y + (hover.K.fly ? 44 : hover.K.boss ? 90 : 48) };
  G.mouse = { lx, ly, ax: pt.x, az: pt.z, ah: pt.h ?? 0, active: true, hover: hover ? hover.id : null };
  g.aimTarget = { x: pt.x, z: pt.z, h: pt.h ?? 0 };
  return pt;
}
function drawMouseUI(c, f, g) {
  for (const e of g.enemies) {
    if (!core.alive(e) || e.safe || e.K.boss || !core.onScreen(g, e)) continue;
    const a = f.stage.actors.get(e.id), h = (a ? a.tall : 90) + 18;
    const p = f.project(e.x, Math.max(0, e.z), e.y + h);
    const w = e.maxHp > 20 ? 64 : 48, barH = 8, x = p.x - w / 2, y = p.y - 12;
    c.save();
    c.fillStyle = "#14060c"; c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, barH + 4, 5); c.fill();
    c.fillStyle = "#4a222a"; c.beginPath(); c.roundRect(x, y, w, barH, 4); c.fill();
    c.fillStyle = e.golden ? "#ffd46a" : "#ff5a6a";
    c.beginPath(); c.roundRect(x, y, Math.max(3, w * clamp(e.hp / e.maxHp)), barH, 4); c.fill();
    if (G.mouse.hover === e.id) { c.strokeStyle = "#ffe08a"; c.lineWidth = 2; c.beginPath(); c.arc(p.x, p.y + 34, 24, 0, TAU); c.stroke(); }
    c.restore();
  }
  if (G.screen !== "play" || !G.mouse.active || g.phase === "won" || g.phase === "lost") return;
  const from = f.project(g.wizard.x, g.wizard.z, f.wiz.tall * 0.56);
  const to = f.project(G.mouse.ax, G.mouse.az, G.mouse.ah ?? 0);
  c.save();
  c.strokeStyle = "rgba(255, 224, 138, 0.32)"; c.lineWidth = 2; c.setLineDash([7, 7]);
  c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(to.x, to.y); c.stroke(); c.setLineDash([]);
  c.strokeStyle = "#14060c"; c.lineWidth = 4.5; c.beginPath(); c.arc(to.x, to.y, 13, 0, TAU); c.stroke();
  c.strokeStyle = "#ffe08a"; c.lineWidth = 2.2; c.beginPath(); c.arc(to.x, to.y, 13, 0, TAU); c.stroke();
  c.fillStyle = "#ff8a3d"; c.beginPath(); c.arc(to.x, to.y, 3.5, 0, TAU); c.fill();
  c.restore();
}

function drawFloats(c, f, words) {
  for (const o of f.stage.floats) {
    if (/^(ko|clean|clean2|exp|level|dodge|take|gone)$/.test(o.kind) !== words) continue;
    const p = f.project(o.x, o.z, o.h), k = o.t / o.life, up = ({ ko: 74, hit: 26, exp: 92, level: 50, heal: 60, take: 60 }[o.kind] || 34) * (1 - (1 - k) ** 3);
    c.globalAlpha = 1 - Math.max(0, k - 0.55) / 0.45;
    const half = Math.min(260, 16 + String(o.text).length * 12), x = p.x > 0 && p.x < f.view.w ? Math.max(half, Math.min(f.view.w - half, p.x)) : p.x;   // all of it on the screen
    G.art.floatText(c, o, x, p.y - up, 1 + 0.5 * Math.max(0, 1 - k * 7), f);
  }
  c.globalAlpha = 1;
}
// a right note's light, from the card to the staff
function drawMotes(c, f) {
  const s = f.stage.staff(), to = f.project(s.x, s.z, s.h);
  for (const m of f.stage.motes) {
    const k = m.t / m.life, e = k * k * (3 - 2 * k), x = m.x + (to.x - m.x) * e, y = m.y + (to.y - m.y) * e - Math.sin(k * Math.PI) * (50 + m.seed * 12);
    G.art.mote(c, x, y, k, f);
  }
}
// after a heal: a small ring by him that fills till there are green notes again
function drawRest(c, f, g) {
  if (g.healT <= 0 || !g.allies.some((a) => a.hp > 0) || /won|lost/.test(g.phase)) return;
  const p = f.project(g.wizard.x, g.wizard.z, f.wiz.tall * 0.62), x = p.x - 66, y = p.y, k = 1 - g.healT / g.P.healEvery;
  c.save();
  c.fillStyle = "#04140c"; c.beginPath(); c.arc(x, y, 21, 0, TAU); c.fill(); c.lineCap = "round"; c.lineWidth = 6; c.strokeStyle = "#1c4a34"; c.beginPath(); c.arc(x, y, 15, 0, TAU); c.stroke(); c.strokeStyle = "#46e08a"; c.beginPath(); c.arc(x, y, 15, -TAU / 4, -TAU / 4 + TAU * Math.max(0.02, k)); c.stroke();
  c.fillStyle = "#b8ffd6"; c.beginPath(); c.ellipse(x - 2, y + 5, 4.4, 3.4, -0.3, 0, TAU); c.fill(); c.fillRect(x + 1.2, y - 8, 2, 13);
  c.restore();
}
// a grenade, held: the dotted way it would go, the ring of its splash, and how far it has been wound up
function drawAim(c, f, g) {
  if (g.hold < 0 || g.phase !== "fight") return;
  const A = core.aimOf(g), D = CONFIG.drops.grenade, w = S_(f), hand = { h: 110 };
  // the ring on the ground, as wide and as deep as the splash
  const ring = (k) => { c.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, p = f.project(A.x + Math.cos(a) * A.r * k, A.z + (Math.sin(a) * A.r * k) / CONFIG.street.depth, 2); c[i ? "lineTo" : "moveTo"](p.x, p.y); } c.closePath(); };
  c.save();
  ring(1); c.fillStyle = "rgba(255,140,40,.2)"; c.fill(); c.lineWidth = 8; c.strokeStyle = "#14060c"; c.stroke(); c.lineWidth = 4.5; c.strokeStyle = "#ffb04a"; c.setLineDash([16, 9]); c.lineDashOffset = -f.t * 30; c.stroke(); c.setLineDash([]);
  // its way: dots, big and round, gold on black
  const n = 14, top = 70 + 150 * A.k;
  for (let i = 1; i <= n; i++) { const u = i / n, p = f.project(A.x0 + (A.x - A.x0) * u, A.z, hand.h * (1 - u) + Math.sin(u * Math.PI) * top), r = 6.5 - u * 1.5; c.fillStyle = "#14060c"; c.beginPath(); c.arc(p.x, p.y, r + 2.5, 0, TAU); c.fill(); c.fillStyle = i === n ? "#ff7a20" : "#ffe08a"; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); }
  { const p = f.project(A.x, A.z, 2); c.lineWidth = 7; for (const [col, lw] of [["#14060c", 9], ["#ff7a20", 5]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(p.x - 11, p.y - 6); c.lineTo(p.x + 11, p.y + 6); c.moveTo(p.x + 11, p.y - 6); c.lineTo(p.x - 11, p.y + 6); c.stroke(); } }
  // the bar by him: a wooden frame, brass at its corners, a fuse burning along it
  const h = f.project(g.wizard.x, g.wizard.z, w.tall + 30), W = 132, H = 22, x = Math.min(f.view.w - W / 2 - 10, Math.max(W / 2 + 10, h.x)), y = h.y - 20;
  c.fillStyle = "#14060c"; c.beginPath(); c.roundRect(x - W / 2 - 4, y - H / 2 - 4, W + 8, H + 8, 11); c.fill(); c.fillStyle = "#8a5630"; c.beginPath(); c.roundRect(x - W / 2, y - H / 2, W, H, 8); c.fill(); c.fillStyle = "#2a1410"; c.beginPath(); c.roundRect(x - W / 2 + 5, y - H / 2 + 5, W - 10, H - 10, 5); c.fill();
  const full = A.k >= 1, gr = c.createLinearGradient(x - W / 2, 0, x + W / 2, 0); gr.addColorStop(0, "#ffe08a"); gr.addColorStop(0.6, "#ff9a3c"); gr.addColorStop(1, "#e0302a"); c.fillStyle = full && Math.sin(f.t * 22) > 0 ? "#fff6e0" : gr; c.beginPath(); c.roundRect(x - W / 2 + 6, y - H / 2 + 6, Math.max(6, (W - 12) * A.k), H - 12, 4); c.fill();
  for (const t of [1 / 3, 2 / 3]) { c.fillStyle = "#14060c"; c.fillRect(x - W / 2 + 6 + (W - 12) * t - 1.5, y - H / 2 + 5, 3, H - 10); }
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { c.fillStyle = "#e3b04a"; c.beginPath(); c.arc(x + sx * (W / 2 - 3), y + sy * (H / 2 - 3), 4, 0, TAU); c.fill(); }
  const fx = x - W / 2 + 6 + (W - 12) * A.k; c.fillStyle = "#fff2a0"; c.beginPath(); c.arc(fx, y, 6 + Math.sin(f.t * 30) * 2, 0, TAU); c.fill();
  c.restore();
}
const S_ = (f) => f.stage.wiz;
// coins that lie beyond the edge of the screen while they can still be gathered
function pointers(c, f, g) {
  let l = 0, r = 0;
  for (const k of g.coins) { if (k.x < g.cam + 10) l++; else if (k.x > g.cam + core.widthOf(g) - 10) r++; }
  for (const [n, x, d] of [[l, 34, -1], [r, f.view.w - 34, 1]]) {
    if (!n) continue;
    const y = f.view.lane(0.5) - 60, b = Math.sin(f.t * 6) * 5 * d;
    c.save(); c.translate(x + b, y);
    c.fillStyle = "#14060c"; c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.fill(); c.fillStyle = "#f2b632"; c.beginPath(); c.arc(0, 0, 21.5, 0, TAU); c.fill();
    c.fillStyle = "#4a1a10"; c.font = "700 21px Cinzel, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n, 0, 1);
    c.beginPath(); c.moveTo(d * 30, -11); c.lineTo(d * 46, 0); c.lineTo(d * 30, 11); c.closePath(); c.fillStyle = "#f2b632"; c.fill();
    c.restore();
  }
}
// the two looks that are no longer drawn for: coins and spells, plainly
function plainLoot(c, f, g) {
  const col = { coin: "#ffd24a", stack_sm: "#ffd24a", stack_lg: "#ffe07a", bag: "#d8a45a", gem: "#46e08a", diamond: "#8ff6ff", mini_chest: "#ffcf5e" };
  for (const k of g.coins) { const p = f.project(k.x, k.z, k.y + 8), r = k.kind === "mini_chest" ? 11 : k.kind === "diamond" || k.kind === "gem" ? 10 : 8; c.fillStyle = "#5a3408"; c.beginPath(); c.arc(p.x, p.y, r + 2, 0, TAU); c.fill(); c.fillStyle = col[k.kind] || "#ffd24a"; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); }
  for (const k of g.drops) { const p = f.project(k.x, k.z, 20); c.fillStyle = "#14060c"; c.beginPath(); c.arc(p.x, p.y, 15, 0, TAU); c.fill(); c.fillStyle = { splash: "#ff9a3c", grenade: "#5a6094", staff: "#ffe08a" }[k.kind]; c.beginPath(); c.arc(p.x, p.y, 11, 0, TAU); c.fill(); }
  for (const k of g.spells) { const p = f.project(k.x, k.z, 46); c.fillStyle = "#2a0a4a"; c.beginPath(); c.arc(p.x, p.y, 17, 0, TAU); c.fill(); c.fillStyle = "#c08bff"; c.beginPath(); c.arc(p.x, p.y, 13, 0, TAU); c.fill(); }
}
function tickAudio(dt) {
  const v = galop.volume + (galopTo - galop.volume) * Math.min(1, dt * (galopTo ? 1.2 : 2.6));
  if (v !== galop.volume) galop.volume = v < 0.004 ? 0 : clamp(v);
  if (!galopTo && galop.volume < 0.01 && !galop.paused) { galop.pause(); }
}
// a machine that cannot keep up draws fewer pixels
function watchSpeed(dt) {
  if (document.hidden) return;
  G.fps += (1 / Math.max(dt, 0.004) - G.fps) * 0.05;
  G.frames++;
  if (dt > 0.024) G.slow += 1; else G.slow = Math.max(0, G.slow - 0.25);
  if (G.slow > 90 && G.quality > 0.55) { G.quality = Math.max(0.55, G.quality - 0.15); G.slow = 0; size(); }
}

// The frame rate in the top right corner while he plays (#3975): the frames of the last half second over the time
// they took, put up four times a second, green at 55 and over, amber from 30, red under that. Only the words and
// their colour are written, and only when they change. Off in the pause menu (Frame rate), or with ?fps=0
const fpsTag = $("fps"), FPS_URL = Q.get("fps");
const fpsNow = { t0: 0, n: 0, lastN: 0, lastT: 0, seen: 0, text: "", k: "" };
function countFrame(now) {
  const on = G.screen === "play" && (FPS_URL === "0" ? false : FPS_URL === "1" || opt.fps !== "off");
  if (fpsTag.hidden === (on && !!fpsNow.text)) fpsTag.hidden = !(on && fpsNow.text);       // (from its first count on)
  const gap = now - fpsNow.seen;
  fpsNow.seen = now;
  // (counted afresh after a pause, another screen or a hidden tab)
  if (!on || document.hidden || gap > 500) { fpsNow.t0 = 0; fpsNow.lastN = fpsNow.lastT = 0; if (!on || document.hidden) return; }
  if (!fpsNow.t0) { fpsNow.t0 = now; fpsNow.n = 0; return; }
  fpsNow.n++;
  const t = now - fpsNow.t0;
  if (t < 250) return;
  const rate = Math.round(((fpsNow.n + fpsNow.lastN) * 1000) / (t + fpsNow.lastT));
  fpsNow.lastN = fpsNow.n; fpsNow.lastT = t; fpsNow.n = 0; fpsNow.t0 = now;
  const text = `${rate} fps`, k = rate >= 55 ? "ok" : rate >= 30 ? "mid" : "low";
  if (text !== fpsNow.text) fpsTag.textContent = fpsNow.text = text;
  if (k !== fpsNow.k) fpsTag.dataset.k = fpsNow.k = k;
}

/* ------------------------------------------------------------------ the art -- */
async function setArt(n) {
  let a = G.arts.get(n);
  if (!a) {
    body.classList.add("art-loading");
    a = await ARTS[n - 1].load({
      cfg: CONFIG,
      gl,
      wizard: wizardNow(),
      onContextRestored: () => {
        if (G.arts.get(n) === a) G.arts.delete(n);
        a?.dispose?.();
        if (G.art === a) setArt(n).catch(oops);
      },
    });
    G.arts.set(n, a);
    body.classList.remove("art-loading");
  }
  G.art?.leave?.();
  G.art = a;
  body.dataset.art = n;
  gl.style.display = a.usesGL ? "block" : "none";
  c2.setTransform(1, 0, 0, 1, 0, 0);
  c2.clearRect(0, 0, cv.width, cv.height);
  size();
  a.enter(G.place || "street", G.weather);
}

/* ---------------------------------------------------- the run follows the account -- */
// Another account signed in (or out) while the page is open, or a further run of this account's from the server
// (another device): the run on screen is swapped, on the title or the map only. Never in the middle of a level, its
// result, its cards or the shop: a level in hand finishes on the run it began with, and is kept for the account that
// was playing it (saves.js sends it only while that account is the one signed in).
let swapDue = false, adoptDue = false;
account.onChange(() => { swapDue = true; });
saves.onAdopt = (cid) => { if (cid === campaignId()) adoptDue = true; };
const swapNow = () => (swapDue || adoptDue) && !G.loose && !!run && (G.screen === "title" || G.screen === "map");
function swapRun() {
  const moved = account.uid !== saves.owner;
  swapDue = false;
  if (!moved && !adoptDue) return;
  adoptDue = false;
  if (moved) { saves.setOwner(account.uid); saves.sync().catch(oops); }
  run = readRun() || freshRun();
  G.level = run.reached;
  unpriest();                                         // (whose character is played now may be another)
  if (G.screen === "map") { UI.mapSel = run.reached; UI.paintMap?.(); }
  else { paintTitle(); startAttract(); }
  diag("info", "swapRun", { who: saves.owner ? "account" : "guest", reached: run.reached, won: run.won.length });
}
document.addEventListener("visibilitychange", () => { if (document.hidden) saves.flush(true); });
addEventListener("pagehide", () => saves.flush(true));
addEventListener("online", () => saves.flush());

/* --------------------------------------------------------------------- boot -- */
function oops(e) { diag("error", "oops", e, e?.stack); }
const UI = createCampaignUI({
  G, CONFIG, sfx, show, run: () => run, saveRun, switchTo, roster, go: () => go(), play: (n) => play(n), toTitle: () => toTitle(), proceed: () => proceed(), leavePlay: () => leavePlay(), letGo: () => letEverythingGo(), startGalop, stopGalop,
  wizards: () => WIZARDS, setWizard: (n) => { if (!WIZARD) G.art.setWizard?.(n); }, settings: () => G.settings, layFor: (L) => layKeys(L.hand, new Set(Object.values(L.set).flatMap((p) => p.notes))),
  notesOn, engraved: (p) => G.engraved.get(p.sheet), showGhost: (who) => G.art?.event({ type: "ghost", who, stay: CONFIG.ghosts[who]?.stay }, G.fr, null),
  recruitScene: (L, R, F) => recruitScene(L, R, F), recruitEvent: (e, Z) => recruitEvent(e, Z), unpriest: () => unpriest(), nav: () => nav, shopMood: (k) => G.art.shopMood?.(k), seed: () => +Q.get("seed") || 0,
  // the shop: the hand the keys are laid for (its key badges go with it), and its two small pictures from the art (Kasimir, the mirror)
  hand: () => laid || "r", snap: (cv, o) => { if (!G.art?.snap) return false; G.art.snap(cv, o); return true; },
  controlMode: () => opt.control, clearShopDue: () => { G.shopDue = false; }, nextThing: () => nextThing(),
  playNextLoose: (lvl) => { const next = nextOf(lvl); if (next) play(next.n); else toTitle(); },
  campaignId: () => CAMPAIGN,
});
$("btn-play").onclick = () => go();
$("btn-wizard").onclick = () => UI.openWizards(() => toTitle());
// a piece campaign walks its own map, on the same screen as the street map (piece-map.js): Für Elise's forest,
// Feux follets' marsh. A new piece's map is one more book here, by its campaign's id
const mapX = { CONFIG, sfx, run: () => run, UI: () => UI, show, leavePlay: () => leavePlay(), startGalop, layFor: (L) => layKeys(L.hand, new Set(Object.values(L.set).flatMap((p) => p.notes))), nav: () => nav };
const pieceMaps = { elise: createForestMap(mapX), feux: createMarshMap(mapX) }, forest = pieceMaps.elise;
const streetMap = UI.openMap;
UI.openMap = (sel) => { if (pieceMaps[CAMPAIGN]) return pieceMaps[CAMPAIGN].open(sel); delete $("map-sheet").dataset.map; delete $("map-sheet").dataset.piece; return streetMap(sel); };
// the other campaign: its own levels, its own run, from the title
function useCampaign(id) {
  if (!G.books?.[id] || id === CAMPAIGN || G.loose) return;
  CAMPAIGN = opt.campaign = id;
  save();
  CONFIG.levels = G.books[id];
  const n = run?.wizard;                              // the same character, in the other campaign
  run = readRun(id, n) || freshRun(n);
  saveRun();
  markCampaign();
  diag("info", "campaign", { campaign: id, reached: run.reached });
  toTitle();
  idleEngrave();
}
$("btn-map").onclick = () => UI.openMap(run.reached);
$("btn-new").onclick = () => { const b = $("btn-new"); if (b.dataset.sure) { delete b.dataset.sure; b.textContent = "New campaign"; run = camp.again(run, (Math.floor(Math.random() * 1e6) + 1) | 0); run.began = Date.now(); saveRun(); G.level = 1; UI.openWizards(() => toTitle(), { fresh: true }); } else { b.dataset.sure = 1; b.textContent = "Really begin again? Cards and allies go; the shop's things stay"; setTimeout(() => { delete b.dataset.sure; b.textContent = "New campaign"; }, 3500); } };
$("wz-l").onclick = () => UI.lookWizard(-1);
$("wz-r").onclick = () => UI.lookWizard(1);
$("wz-ok").onclick = () => UI.okWizard();
$("wz-back").onclick = () => UI.leaveWizards();
$("wz-yes").onclick = () => UI.okWizard(true);
$("wz-no").onclick = () => UI.leaveWizards();
$("wizards").addEventListener("pointerdown", (e) => { if (e.target.closest("button,.wz,.wz-ask") || UI.asking) return; const n = G.art.galleryHit?.(e.clientX / innerWidth, e.clientY / innerHeight); if (n) UI.setWizard(n); });
$("mp-ok").onclick = () => UI.okMap();
$("mp-wiz").onclick = () => { const at = UI.mapSel, was = run.wizard; UI.openWizards(() => UI.openMap(run.wizard === was ? at : run.reached)); };
$("mp-title").onclick = () => toTitle();
$("wz-wheel").addEventListener("navwheel", (e) => UI.lookWizard(e.detail));
$("wz-wheel").addEventListener("navpress", () => UI.okWizard());
$("mp-shop").onclick = () => { const at = UI.mapSel; UI.openShop(() => UI.openMap(at)); };
$("btn-shop").onclick = () => UI.openShop(() => toTitle());
$("sh-out").onclick = () => UI.leaveShop();
$("rc-end").onclick = () => UI.endRecruit();
// to the street map (Für Elise: its forest map): from a level, its place; from the shop, where the run has reached
function toStreetMap(fromShop) { UI.clearShop(); if (G.loose) toTitle(); else UI.openMap(fromShop ? run.reached : G.level); }
$("btn-street").onclick = () => toStreetMap(G.pauseState.from === "shop");
// The shop's own three (Lionel: "The shop needs an exit run and a Back to Main Menu button when you're in the shop. And
// also a settings button."): the pause menu's Street map and Title, and its settings over the shop. Exit run loses
// nothing: the coins and what was bought are saved as they happen, and what is still to do after a level (a
// recruitment, a ghost's screen) stays to do, and comes first the next time he goes on (the map's Begin: UI.okMap; the
// title's Play: go)
$("sh-exit").onclick = () => { G.shopDue = false; G.todoFirst = !G.loose && !!camp.nextTodo(run); saveRun(); toStreetMap(true); };
$("sh-title").onclick = () => { UI.clearShop(); saveRun(); save(); toTitle(); };
$("sh-settings").onclick = () => { nav.set($("sh-settings"), true); pause(); for (const el of [$("pause"), $("pause").querySelector(".panel")]) el.scrollTop = 0; };   // from its top on a phone
$("btn-title-settings").onclick = () => { firstPress(true); nav.set($("btn-title-settings"), true); pause({ from: "title", confirmExit: false }); for (const el of [$("pause"), $("pause").querySelector(".panel")]) el.scrollTop = 0; };
$("btn-pause-close").onclick = () => resume();
$("pause").addEventListener("click", (e) => { if (e.target === $("pause") && !G.pauseState.confirmExit) resume(); });
$("btn-midi-refresh").onclick = async () => {
  firstPress(true);
  if ($("midi-test-status")) $("midi-test-status").textContent = "Scanning MIDI devices…";
  await input.refresh();
  input.select(opt.midi);
  paintMidi();
};
$("btn-midi-bt").onclick = () => {
  firstPress(true);
  input.midi.pairBluetooth().then(() => paintMidi()).catch(() => {});
};
$("opt-zoom").oninput = (e) => setZoom(+e.target.value / 100);
$("rc-go").onclick = () => UI.goRecruit();
$("gw-go").onclick = () => UI.goGhost();
$("teach-skip").onclick = () => endTeach();
$("lesson-skip").onclick = (e) => { e.currentTarget.blur(); G.lesson?.skip(); };
$("btn-pause").onclick = () => pause();
$("btn-resume").onclick = () => resume();
$("btn-restart").onclick = () => { if (!mayPlay("level")) return; beginLevel(G.level); show("play"); };
$("btn-quit").onclick = () => { UI.clearShop(); toTitle(); };
$("btn-exit-no").onclick = () => closeConfirmExit();
$("btn-exit-yes").onclick = () => exitGame();
$("hs-go").onclick = () => closeHandSwitch({ force: true });
$("tr-go").onclick = () => closeTreasure();
// the chest's keyboard plays when clicked or touched: mouse mode plays the chest this way
$("tr-board").addEventListener("pointerdown", (e) => {
  const k = e.target.closest("[data-p]");
  if (!k || !G.treasure) return;
  e.preventDefault();
  e.stopPropagation();          // the key is drawn again at once: detached, it would no longer say it was in the chest, and fire a bolt
  const p = +k.dataset.p;
  audio.noteOn(p, 0.7);
  chestNote(p);
  setTimeout(() => audio.noteOff(p), 260);
});

function openHandSwitch(hand = "l") {
  const isLeft = hand === "l";
  if ($("hs-head")) $("hs-head").textContent = isLeft ? "Switch to left hand now!" : "Switch to right hand now!";
  if ($("hs-lead")) $("hs-lead").textContent = isLeft
    ? "Bass clef / left-hand notes now fire your staff, and your right hand moves."
    : "Treble clef / right-hand notes now fire your staff, and your left hand moves.";
  G.handSwitchOpen = performance.now();
  G.frozen = true;
  sfx.wave();
  syncScreens();
  $("hs-go")?.focus?.({ preventScroll: true });
}
function closeHandSwitch({ force = false } = {}) {
  if (!G.handSwitchOpen) return;
  if (!force && performance.now() - G.handSwitchOpen <= 400) return;
  G.handSwitchOpen = 0;
  G.frozen = false;
  G.last = performance.now();
  sfx.tick();
  syncScreens();
}
function openChest() {
  // the hand that is playing now (a level can switch hands): a left-hand chest asks for the left hand, in the octave
  // of the keys its level gives that hand
  const g = G.game, hand = g?.hand || levelOf(G.level)?.hand || "r";
  const keys = Object.values(g?.sets?.[hand] || {}).flatMap((p) => p.notes);
  const ch = createTreasureRun(CONFIG, { control: opt.control, hand, keys });
  G.treasure = ch;
  G.frozen = true;
  letEverythingGo();
  sfx.take();
  const tag = document.querySelector("#treasure .tr-tag");
  if (tag) tag.textContent = ch.hand === "l" ? "Treasure Chest · Left hand" : "Treasure Chest";
  $("tr-steps").replaceChildren(); $("tr-steps").dataset.key = ""; $("tr-steps").dataset.spark = ""; $("tr-rate").dataset.spark = "";
  const icon = document.querySelector("#treasure .tr-icon");
  if (icon && !icon.firstChild) icon.innerHTML = CHEST_ICON;
  syncScreens();
  paintTreasure();
}
// a key played in the chest, from the piano, the screen's keys or the chest's own
function chestNote(p) {
  const ch = G.treasure;
  if (!ch) return;
  const r = treasureNoteOn(ch, p).result;
  if (r === "idle") { keyLit(p, "down"); return; }
  keyLit(p, r === "miss" ? "wrong" : "right");                                       // a miss costs nothing: lit, no more
  if (r === "right") sfx.gather(ch.task.kind === "chord" ? ch.got.length : ch.i);
  if (r === "step") { sfx.climb(ch.step); ch.sparkle = ch.step; }
  claimChest();
  paintTreasure();
}
// the run is over: the chest pays the step it reached, once, and closes a moment later
function claimChest() {
  const ch = G.treasure;
  if (!ch || ch.phase !== "done" || ch.claimed) return;
  ch.claimed = true;
  if (ch.coins > 0) { core.awardChestCoins(G.game, ch.coins); handle(); hud(true); sfx.kaching(); }
  else if (G.game?.chest) G.game.chest.done = true;
  setTimeout(() => { if (G.treasure === ch) closeTreasure(); }, 2600);         // (1.6 s before: a moment more to read what it paid)
}
const CHEST_ICON = `<svg viewBox="0 0 40 32"><path d="M4 14h32v15H4z" fill="#8a4a1c" stroke="#3a1a08" stroke-width="2"/><path d="M4 14c0-8 6-11 16-11s16 3 16 11z" fill="#b8682a" stroke="#3a1a08" stroke-width="2"/><path d="M4 14h32M17 12h6v8h-6z" fill="#ffd46a" stroke="#3a1a08" stroke-width="1.6"/><path d="M8 3v26M32 3v26" stroke="#ffd46a" stroke-width="2.4" opacity=".85"/></svg>`;
// the chest's steps, as a row of multipliers: those banked gold, the one being played for outlined, a few more to come
function paintSteps(ch) {
  const el = $("tr-steps"), playing = ch.phase !== "done" ? ch.step + 1 : 0;
  const last = Math.min(ch.ladder, Math.max(5, (playing || ch.step) + 2)), first = Math.max(1, last - 6);
  const key = `${first}|${last}|${ch.step}|${playing}|${ch.sparkle || 0}`;
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.replaceChildren(...Array.from({ length: last - first + 1 }, (_, i) => {
    const n = first + i, li = document.createElement("li");
    li.textContent = `${n}x`;
    li.className = n <= ch.step ? "got" : n === playing ? "now" : "";
    if (n === ch.sparkle && el.dataset.spark !== String(n)) { li.classList.add("spark"); el.dataset.spark = String(n); }
    return li;
  }));
}
function paintTreasure() {
  const ch = G.treasure;
  if (!ch) return;
  const T = ch.task;
  // a new task: its card (what it is, over its music), its words, its keys
  if (ch.shown !== T.index) {
    ch.shown = T.index;
    $("tr-label").textContent = T.label;
    $("tr-lesson").textContent = T.lesson;
    $("tr-staff").replaceChildren();
    const card = document.querySelector("#treasure .tr-card");
    card.classList.remove("deal"); void card.offsetWidth; card.classList.add("deal");
    engrave(buildPhrase("tr", { hand: ch.hand, key: 0, text: T.text })).then((e) => { if (G.treasure === ch && ch.shown === T.index) $("tr-staff").replaceChildren(notesOn(e, innerWidth < 600 ? 84 : 100)); }).catch(oops);
  }
  const svg = treasureKeyboardSvg(ch), board = $("tr-board");
  if (board.dataset.svg !== svg) { board.dataset.svg = svg; board.innerHTML = svg; }       // (only when it changes: a key clicked stays put)
  const rate = $("tr-rate"), coins = $("tr-coins");
  rate.textContent = `${ch.step}x`;
  rate.dataset.rate = String(Math.min(ch.step, 6));
  if (ch.sparkle && rate.dataset.spark !== String(ch.sparkle)) { rate.dataset.spark = String(ch.sparkle); rate.classList.remove("pop"); void rate.offsetWidth; rate.classList.add("pop"); }
  coins.textContent = `${ch.coins} coins`;
  paintSteps(ch);
  const cnt = $("tr-count"), bar = document.querySelector(".tr-bar i"), next = $("tr-next");
  const forNext = `${ch.step + 1}x: ${chestCoins(CONFIG, ch.step + 1)} coins`;
  if (ch.phase === "countdown") {
    cnt.textContent = Math.max(1, Math.ceil(ch.countdown));
    bar.style.transform = `scaleX(${clamp(ch.countdown / ch.countdownTotal)})`;
    next.textContent = `${ch.duration} seconds: play as many as you can. Each one is a step more (1x: ${chestCoins(CONFIG, 1)} coins)`;
  } else if (ch.phase === "active") {
    cnt.textContent = ch.timeLeft > ch.duration - 0.5 ? `GO! (${ch.timeLeft.toFixed(1)}s)` : `${ch.timeLeft.toFixed(1)}s`;
    bar.style.transform = `scaleX(${clamp(ch.timeLeft / ch.duration)})`;
    next.textContent = ch.step ? `${ch.step}x is yours. Next: ${forNext}` : `Play it for ${forNext}`;
  } else {
    cnt.textContent = ch.why === "all" ? "You emptied the chest!" : "Time's up!";
    bar.style.transform = "scaleX(0)";
    next.textContent = ch.step ? `The chest pays ${ch.step}x: +${ch.coins} coins` : "No coins this time. Every chest starts again at the C major chord.";
  }
  $("treasure").dataset.phase = ch.phase;
  $("tr-go").hidden = ch.phase !== "done";
}
function closeTreasure() {
  if (!G.treasure) return;
  G.treasure = null;
  G.frozen = false;
  G.last = performance.now();
  syncScreens();
}
$("opt-teach").onclick = () => openTeach((levelOf(G.level) || CONFIG.levels[0]).hand, "pause");
$("res-again").onclick = () => { if (!mayPlay("level")) return; beginLevel(G.level); show("play"); };
$("res-title").onclick = () => toTitle();
$("res-map").onclick = () => { sfx.tick(); UI.openMap(G.level); };
$("res-shop").onclick = () => { sfx.tick(); UI.openShop(() => UI.openMap(G.level)); };
$("res-next").onclick = () => {
  const r = G.last_score, next = nextOf(G.level);
  if (!r.won) { if (!mayPlay("level")) return; beginLevel(G.level); show("play"); }
  else if (!G.loose) proceed();
  else { Object.assign(run, { xp: r.xp, staff: r.staff, allies: run.allies.filter((a) => r.allies.some((b) => b.id === a.id)) }); camp.keepSide(CONFIG, run, r); if (next) play(next.n); else toTitle(); }
};
wireSeg("opt-fire", (v) => { opt.fire = v; if (G.game) G.game.fire = v; });
wireSeg("opt-letters", (v) => { opt.letters = v; });
wireSeg("opt-moves", (v) => { setMoves(v, levelOf(G.level).hand); layLevelKeys(); });
$("teach-moves").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-v]"), T = G.teach;
  if (!b || !T || b.dataset.v === opt.moves[T.hand]) return;
  sfx.tick(); setMoves(b.dataset.v, T.hand); save();
  T.done = {};
  layKeys(T.hand, new Set(Object.values((CONFIG.levels.find((l) => l.hand === T.hand) || CONFIG.levels[0]).set).flatMap((p) => p.notes)));
  paintTeach();
});
wireSeg("opt-keys", (v) => { opt.keys = v; paintKeysVisible(); size(); });
wireSeg("opt-fps", (v) => { opt.fps = v; });
function setControl(v) {
  opt.control = CONFIG.controls?.[v] ? v : "piano";
  body.dataset.control = opt.control;
  input.setMode(opt.control);
  if (G.game) G.game.control = opt.control;
  if (opt.control === "mouse") G.cards.reset();
  paintKeysVisible();
  size();
  if ($("opt-control")) seg($("opt-control"), opt.control);
  if ($("title-opt-control")) seg($("title-opt-control"), opt.control);
  if (G.screen === "title") paintTitle();
  save();
}
function setDifficulty(v) {
  opt.difficulty = CONFIG.difficulty?.[v] ? v : "normal";
  body.dataset.difficulty = opt.difficulty;
  if (G.game) { core.setDifficulty(G.game, opt.difficulty); hud(true); }
  if ($("opt-difficulty")) seg($("opt-difficulty"), opt.difficulty);
  if ($("title-opt-difficulty")) seg($("title-opt-difficulty"), opt.difficulty);
  save();
}
for (const id of ["opt-control", "title-opt-control"]) wireSeg(id, (v) => setControl(v));
wireSeg("title-opt-campaign", (v) => useCampaign(v));
for (const id of ["opt-difficulty", "title-opt-difficulty"]) wireSeg(id, (v) => setDifficulty(v));
for (const btn of document.querySelectorAll("#cd-nav button")) btn.onclick = () => UI.postCard(btn.dataset.act, { force: true });
$("ghosts").addEventListener("click", (e) => {
  if (opt.control !== "mouse" || G.screen !== "play" || !G.game) return;
  const card = e.target.closest(".gh[data-who]");
  if (!card) return;
  core.useGhost(G.game, card.dataset.who);
  handle();
});
$("action-bar").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b || !G.game || G.screen !== "play") return;
  const act = b.dataset.act;
  if (act === "health" || act === "mana") core.drink(G.game, act);
  else if (act === "grenade") core.instantGrenade(G.game, G.mouse.active ? { x: G.mouse.ax, z: G.mouse.az } : null);
  else if (act === "revive") toast(G.game.bag.revive ? `<span>Spare spring (${G.game.bag.revive})</span>: revives you if you fall` : "No spare springs in bag", "soft", 1.8);
  else if (act === "ghost") core.useGhost(G.game);
  handle();
});
$("game").addEventListener("pointermove", (e) => {
  if (opt.control !== "mouse" || G.screen !== "play") return;
  aimPoint(e.clientX, e.clientY);
});
$("game").addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || opt.control !== "mouse") return;
  if (G.screen === "recruit" && UI.running() && !e.target.closest("#rc-box, .screen button")) { firstPress(true); UI.recClick(); return; }
  if (G.screen !== "play" || !G.game) return;
  if (e.target.closest("#hud, #action-bar, #ghosts, .screen, #keys, button, a, input, select")) return;
  firstPress(true);
  const pt = aimPoint(e.clientX, e.clientY);
  core.fireAimed(G.game, pt?.x ?? null, pt?.z ?? null, pt?.h ?? null);
  handle();
});
for (const [key, ch] of Object.entries(AUDIO_CHANNELS)) {
  const sl = $(ch.slider);
  if (sl) sl.oninput = (e) => setChannelVolume(key, e.target.value, { immediate: true });
}
for (const btn of document.querySelectorAll(".vol-mute[data-mute]")) {
  btn.onclick = () => { firstPress(true); toggleChannelMute(btn.dataset.mute); };
}
if ($("title-vol-music")) $("title-vol-music").oninput = (e) => {
  setChannelVolume("music", e.target.value, { immediate: true, persist: false });
  setChannelVolume("titleMusic", e.target.value, { immediate: true, persist: true });
};
$("opt-midi").onchange = (e) => { opt.midi = e.target.value; input.select(opt.midi); save(); paintMidi(); };
document.addEventListener("visibilitychange", () => { if (document.hidden && G.screen === "play") pause(); if (document.hidden) galop.pause(); else if ((G.screen === "title" || (G.screen === "pause" && G.pauseState.from === "title")) && galopTo) galop.play().catch(() => {}); });

// The domain's 30-minute play clock (play-clock.js; on this game's own address nothing is counted or asked).
// Only a level being played counts. Everything else the player does in the game is "hold": the clock does not
// count it, and the wall never comes over it. That is Lionel's rule: the level in hand finishes, its result is read,
// the cards, the map, the shop and the settings stay open, and the wall comes only at a door that starts a level
// (mayPlay: play(), restart, play again, try again). Were the menus left as "" the shared wall would also come up,
// by itself and with no way back into the game, on the cards screen right after the last result.
startPlayClock({ game: "vienna-after-dark", probe: () => (G.screen === "play" && G.game ? "play" : G.screen !== "load" ? "hold" : "") });
track.start();
// a phone or a tablet is shown the way to the 3D game on Steam first (steam.js); nothing while its address is empty
const steam = steamGate({ say: (step) => track.event("vad_steam", { step, where: "phone" }) });

const maybe = (url) => fetch(url, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
// the body says whose campaign it is, and whether it is a piece's (its map's own layout, game.css)
function markCampaign() { body.dataset.campaign = CAMPAIGN; if (isPiece(CAMPAIGN)) body.dataset.piece = CAMPAIGN; else delete body.dataset.piece; }
// the title's choice of campaigns, one button for each in campaigns.js (a piece whose levels did not load is hidden: paintTitle)
$("title-opt-campaign").innerHTML = Object.values(CAMPAIGNS).map((c) => `<button type="button" data-v="${c.id}">${c.name}</button>`).join("");
(async () => {
  const pieces = Object.keys(CAMPAIGNS).filter(isPiece);
  const [partials, levels, settings, tips, ...more] = await Promise.all([
    fetch("attack/partials.json", { cache: "no-cache" }).then((r) => r.json()),
    fetch("data/levels.json", { cache: "no-cache" }).then((r) => r.json()),
    maybe("data/settings.json"), maybe("data/tips.json"), ...pieces.map((id) => maybe(CAMPAIGNS[id].levels)),
    ...["700 20px Barlow", "700 20px Cinzel", "800 italic 30px 'Barlow Condensed'", "700 20px 'Barlow Condensed'"].map((x) => document.fonts.load(x).catch(() => {})),      // (the last: the cards' labels, cards.js)
  ]);
  G.settings = settingsOf(settings);
  G.books = { vienna: compileLevels(CONFIG, levels, partials, G.settings) };
  CONFIG.stops = compileStops(CONFIG, levels, partials, G.settings, compileLevel);
  // a piece's levels as far as they are out (campaigns.js open); on this machine ?open=all (or a level) shows the rest, for the tests
  const upTo = LOCAL && Q.has("open") ? +Q.get("open") || Infinity : undefined;
  pieces.forEach((id, i) => { if (more[i]) G.books[id] = compileLevels(CONFIG, released(id, more[i], upTo), partials, G.settings); });
  if (!G.books[CAMPAIGN]) CAMPAIGN = opt.campaign = "vienna";
  CONFIG.levels = G.books[CAMPAIGN];
  markCampaign();
  const list = Array.isArray(tips) ? tips : (tips && tips.tips) || [];
  G.tips = list.filter((t) => t && t.tip).map((t, i) => ({ ...t, id: t.id ?? `tip-${i}` }));
  // whose run it is: Clerk (account.js) was asked while the levels loaded and is waited for a little more here, so no run
  // is shown before that is known; then the account's runs on the server (saves.js), a little longer. A Clerk or a
  // server that answers later swaps the run on the title (swapRun).
  const who = await account.known(4000);
  saves.setOwner(who);
  if (who) await Promise.race([saves.sync(), new Promise((r) => setTimeout(r, 3000))]).catch(oops);
  adoptDue = false;
  const asked = +Q.get("level");
  const canOpenAsked = !!levelOf(asked) && (LOCAL || asked <= (readRun()?.reached || 1));
  G.loose = LOCAL && !!levelOf(asked);
  run = G.loose ? looseRun(asked) : readRun() || freshRun();
  if (WIZARD && G.loose) run.wizard = WIZARD;
  G.level = canOpenAsked ? asked : run.reached;
  diag("info", "boot", { version: VAD_BUILD, account: who ? "signed in" : "guest", campaign: CAMPAIGN, level: G.level, levels: CONFIG.levels.length, local: LOCAL, viewport: [innerWidth, innerHeight], dpr: devicePixelRatio });
  for (const p of sheetsOf(G.level)) G.engraved.set(p.sheet, await engrave(p));
  idleEngrave();
  setMoves(opt.moves.r, "r"); setMoves(opt.moves.l, "l");
  setControl(opt.control);
  setDifficulty(opt.difficulty);
  applyAllAudio();
  if (canOpenAsked) {
    const L = levelOf(G.level);
    G.place = L.place;
    G.weather = L.weather || null;
  }
  layLevelKeys();
  size();
  await setArt(ART);
  input.select(opt.midi);
  input.quiet();
  G.last = performance.now();
  // the Steam screen is answered before the game starts; its tap is not the title's first (that one starts the title music)
  if (steam) { await steam; G.pressed = false; }
  $("loading").classList.add("gone");
  if (canOpenAsked) { show("title"); play(G.level); } else { show("title"); paintTitle(); startAttract(); }
  requestAnimationFrame(frame);
  if (LOCAL) window.__vad = {
    G, core, camp, con, UI, nav, setZoom, CONFIG, opt, audio, input, go, proceed, get run() { return run; }, set run(v) { run = v; saveRun(); }, saves, account, sfx, play, setArt, pause, resume, toTitle, press, lift, music, galop, nextTip, toast, setControl, setDifficulty, setChannelVolume, toggleChannelMute, paintMidi,
    get campaign() { return CAMPAIGN; }, useCampaign, forest, maps: pieceMaps,
    setFire(v) { opt.fire = v; if (G.game) G.game.fire = v; },
    get ready() { return true; },
    get want() { const g = G.game; if (!g || g.phase !== "fight") return null; const A = g.attack, P = A && g.phrases[A.phrase], bell = g.spells.filter((s) => s.note != null && !s.met && Math.abs(s.x - g.wizard.x) < 560).sort((a, b) => Math.abs(a.x - g.wizard.x) - Math.abs(b.x - g.wizard.x))[0]; if (bell && !(A && core.wants(P, A).some((i) => P.notes[i] === bell.note))) return bell.note; if (A) return P.notes[core.wants(P, A)[0]]; const gh = core.ghosts(g).find((o) => o.ready && (o.who === "beethoven" ? g.enemies.filter((e) => e.hp > 0 && !e.safe && core.onScreen(g, e)).length >= 5 || g.enemies.some((e) => e.boss && e.boss.state === "fight") : g.wizard.hp < g.wizard.maxHp * 0.5)); if (gh) return g.phrases[gh.phrase].notes[0]; const weak = g.allies.find((a) => a.hp > 0 && a.phrase && a.hp < a.maxHp * 0.6); if (weak) return g.phrases[weak.phrase].notes[0]; let best = null, at = Infinity; for (const e of g.enemies) { if (!core.alive(e) || !e.phrase || !core.onScreen(g, e) || core.spoken(g, e) || !core.inRange(g, e)) continue; const d = Math.abs(e.x - g.wizard.x); if (d < at) { at = d; best = e; } } return best ? g.phrases[best.phrase].notes[0] : null; },
  };
})().catch((e) => { oops(e); window.vadBootFailed?.(e); });      // on the screen, even when the lamps were already lit (#loading hidden)
