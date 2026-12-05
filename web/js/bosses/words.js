// What is said of the seven new bosses (the banner when each comes, the tip, the turn, the end) and what each of
// them sounds like. game.js shows the words as it shows the Baron's and the King's, and hands each event here first:
// for these seven, the sounds are these, and none of game.js's own (bellOf answers true when game.js should keep
// quiet).
import { BOSSES } from "./index.js";

export const WORDS = {
  governess: { enter: "Somebody has wound her up", tip: "Off her primer's line; <span>play a block's note</span>. Hit her hard while she <span>winds her key</span>", rage: ["Her spring is tighter", "Three blocks, and soldiers"], end: "Her spring runs down for good" },
  snowmummy: { enter: "It is snowing indoors", tip: "Out of the marked circles, off the line it rolls along. <span>Play a snowball's note</span> to melt it", rage: ["It falls into three", "Hit the one in the hat"], end: "Only a hat is left" },
  ferryman: { enter: "A lamp out on the water", tip: "Where his lamp hangs, <span>he will pole along</span>: step off that line. Play a light's note", rage: ["Two lamps tonight", "And more lights"], end: "His lamp goes out" },
  waiter: { enter: "Somebody wants your order", tip: "<span>Play a cup's note</span>. When he holds out his tray, <span>tip him well</span>: hit him hard", rage: ["The kitchen is closing", "Coffee for everyone"], end: "He takes his leave" },
  countess: { enter: "The hedges bow to her", tip: "A hedge comes on: <span>find where it bows</span> and stand there. Play a rose's note", rage: ["Close the gates", "Hedges from both sides"], end: "Her garden lets you go" },
  quartet: { enter: "They are tuning up", tip: "Off the cello's line, out of the bass's circles. <span>Hit them while they argue</span>", rage: ["Double time", "Two of them at once"], end: "The last chord, at last" },
  conductor: { enter: "Three taps on the stand", tip: "He counts your line in: <span>leave it before the last beat</span>. Hit him while he <span>holds a pause</span>", rage: ["Faster", "Two lines at once"], end: "The house is quiet" },
  tollknight: { enter: "A toll bar across the road", tip: "<span>Play all three coins</span> to pay, then hit him while he counts. Off his lance's line", rage: ["The toll is doubled", "There and back"], end: "His visor rattles shut for good" },
  serpent: { enter: "Ripples under the bridge", tip: "Out of the rings, off the wake. <span>Play a fish's note</span>. Hit it while it <span>blows off steam</span>", rage: ["Full steam ahead", "Two wakes at once"], end: "It sinks with a last hoot" },
};
export const MINE = new Set(Object.keys(BOSSES));

// his sounds, made of the game's own (sfx.js); a step to the right of the screen is heard to the right
const SOUND = {
  governess: {
    "boss-enter": (s) => { s.rattle(); s.ding(0); }, "boss-land": (s) => { s.thump(0.9); s.tick(); },
    "boss-pull": (s, ev, p) => (ev.what === "rap" ? s.whip(p) : s.knock(1, 3)), bell: (s, ev, p) => s.clank(p),
    "boss-wind": (s) => s.rattle(), "boss-wound": (s) => s.ding(0), "boss-rage": (s) => { s.rattle(); s.whip(0); },
    "boss-bats": (s) => s.clank(0.6), kill: (s) => s.unwind(),
  },
  snowmummy: {
    "boss-enter": (s) => s.rollup(0), "boss-land": (s) => s.thump(1.4), "boss-pull": (s, ev, p) => (ev.what === "roll" ? s.roll(p) : s.puff(p)),
    bell: () => {}, "boss-splat": (s, ev, p) => s.frosthit(p), "boss-roll": (s, ev, p) => s.roll(p), "boss-split": (s) => { s.poof(0); s.rollup(0); },
    "boss-hat": (s, ev, p) => s.hop(p), "boss-rage": (s) => s.poof(0), kill: (s) => { s.poof(0); s.frosthit(0); },
  },
  ferryman: {
    "boss-enter": (s) => s.woo(0), "boss-land": (s, ev, p) => s.splash(p), "boss-pull": (s, ev, p) => (ev.what === "lamp" ? s.twinkle(p) : s.woo(p)),
    bell: (s, ev, p) => s.puff(p), "boss-oar": (s, ev, p) => { s.splash(p); s.whip(p); }, "boss-rage": (s) => s.toll(), kill: (s) => { s.woo(0); s.splash(0); },
  },
  waiter: {
    "boss-enter": (s) => s.ding(0), "boss-land": (s) => s.tick(), "boss-pull": (s, ev, p) => (ev.what === "tray" ? s.whip(p) : s.ding(p)),
    bell: (s, ev, p) => s.pop(p), "boss-tip": (s) => s.ding(0.2), "boss-bow": (s) => s.twinkle(0), "boss-back": (s, ev, p) => s.whip(p),
    "boss-rage": (s) => { s.clank(0); s.rattle(); }, "boss-bats": (s) => s.clank(0.6), kill: (s) => { s.clank(0); s.cracker(0.2); },
  },
  countess: {
    "boss-enter": (s) => { s.rustle(0); s.twinkle(0); }, "boss-land": (s) => s.rustle(0), "boss-pull": (s, ev, p) => (ev.what === "hedge" ? s.rustle(p) : s.whip(p)),
    bell: (s, ev, p) => s.twinkle(p), "boss-rage": (s) => { s.rustle(0); s.whip(0); }, kill: (s) => { s.rustle(0); s.sparkle(); },
  },
  quartet: {
    "boss-enter": (s) => s.bow(0), "boss-land": (s) => s.bones(0), "boss-pull": (s, ev, p) => (/bass/.test(ev.what) ? s.thump(0.6) : s.bow(p)),
    bell: (s, ev, p) => s.stroke(p), "boss-play": (s, ev, p) => (ev.who === "bass" ? s.thump(0.8) : ev.who === "cello" ? s.bow(p) : s.stroke(p)),
    "boss-argue": (s) => s.bones(0), "boss-rage": (s) => { s.bow(0); s.bones(0); }, kill: (s) => { s.bones(0); s.bow(0); },
  },
  tollknight: {
    "boss-enter": (s) => { s.clank(0); s.rattle(); }, "boss-land": (s) => { s.thump(1.0); s.clank(0); }, "boss-pull": (s, ev, p) => (ev.what === "lance" ? s.whip(p) : ev.what === "bar" ? s.knock(1, 2) : s.ding(p)),
    bell: (s, ev, p) => s.pop(p), "boss-toll": (s) => s.ding(0.3), "boss-paid": (s, ev) => (ev.paid >= ev.of ? s.twinkle(0) : s.clank(0)), "boss-charge": (s, ev, p) => { s.roll(p); s.whip(p); },
    "boss-ram": (s) => s.thump(0.9), "boss-rage": (s) => { s.clank(0); s.thump(1.2); }, kill: (s) => { s.clank(0); s.rattle(); s.sparkle(); },
  },
  serpent: {
    "boss-enter": (s) => s.splash(0), "boss-land": (s, ev, p) => s.splash(p), "boss-pull": (s, ev, p) => (ev.what === "rise" ? s.woo(p) : ev.what === "wake" ? s.splash(p) : s.puff(p)),
    bell: (s, ev, p) => s.pop(p), "boss-rise": (s, ev, p) => { s.splash(p); s.thump(1.1); }, "boss-wake": (s, ev, p) => s.splash(p), "boss-steam": (s) => s.brass(0),
    "boss-rage": (s) => { s.brass(0); s.splash(0); }, kill: (s) => { s.brass(0); s.splash(0); s.sparkle(); },
  },
  conductor: {
    "boss-enter": () => {}, "boss-land": () => {}, "boss-pull": (s) => s.tick(), bell: () => {},
    "boss-count": (s, ev) => (ev.tap ? s.knock(ev.n, ev.of) : s.tick()), "boss-tutti": (s, ev, p) => { s.brass(p); s.thump(0.9); },
    "boss-hold": () => {}, "boss-rage": (s) => { s.brass(0); s.thump(1.2); }, "boss-bats": (s) => s.woo(0.6), kill: (s) => { s.brass(0); s.sparkle(); },
  },
};
// the kinds of game.js's own boss sounds that these seven replace
const OWN = new Set(["boss-enter", "boss-land", "boss-fight", "boss-pull", "bell", "boss-rage", "boss-bats", "kill"]);
export function bellOf(sfx, ev, kind, pan) {
  if (!MINE.has(kind)) return false;
  const f = SOUND[kind][ev.type];
  if (f) f(sfx, ev, pan);
  return OWN.has(ev.type);
}
