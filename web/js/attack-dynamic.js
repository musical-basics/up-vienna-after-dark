// THE DYNAMIC BARS (2026-10-02). Lionel: "if a student doesn't do well on a partial (aka gets hit by a soldier from
// one of the partial's notes) then the game records that in a separate 'hit rate' value for that partial ... if a
// student's hit rate falls below 80% then the game starts surfacing that particular partial for the 'dynamic'
// partial generation for each student, until the student's hit rate goes above 80% again. therefore every level is
// somewhat dynamic in this manner: 90% static (meaning pre-planned), 10% dynamic (the last 10% is partials that the
// student has a low hit rate in). this means that a specific level (e.g. level 27) looks different for player A vs
// player B depending on which partials they are doing worse in."
//
// The server keeps the hit rate (app.attack_partial_stats, the last few plays of each partial) and hands the page
// the WEAK list, weakest first (attack_state.weak). dynamicOf() writes those partials into a tenth of a mission's
// REVIEW bars (never a bar that teaches the mission's new thing, never the first bar, never a bar of rest, and
// never a boss's or a skip boss's mission, whose hp and crates are the file's), the same bars every time for the
// same mission and the same list, so a retry is the same flight. A partial of several bars takes that many bars in
// a row where it can and is cut to what it finds; one that does not fit the mission's hands or its key signature is
// passed over. The crates of the bars it replaces move onto its notes, so the mission's bullets are what the
// generator supplied. The stage writes the bar's name in red (plan.dyn), and the skills count it as any play.
import { parseHand, barBeats, hashOf, rngOf, armorOf } from "./attack-core.js";

export const DYNAMIC_SHARE = 0.1;
export const WEAK_RATE = 0.8;

const VALUES = [["w", 4], ["h", 2], ["q", 1], ["e", 0.5], ["s", 0.25], ["t", 0.125]];
// a rest of so many beats, as tokens (a dotted value where it fits: three beats is one dotted half)
export function restOf(beats) {
  const out = [];
  let left = beats;
  for (const [v, n] of VALUES) {
    if (v !== "t" && left >= n * 1.5 - 1e-9 && left < n * 2 - 1e-9) { out.push(`r${v}.`); left -= n * 1.5; }
    while (left >= n - 1e-9) { out.push(`r${v}`); left -= n; }
  }
  return out.join(" ");
}
// a hand's tokens cut into bars of `beats` each
export function splitBars(text, beats) {
  const bars = [];
  let cur = [], at = 0;
  for (const tok of String(text || "").trim().split(/\s+/).filter(Boolean)) {
    const [ev] = parseHand(tok);
    cur.push(tok); at += ev.beats;
    if (at >= beats - 1e-9) { bars.push(cur.join(" ")); cur = []; at = 0; }
  }
  if (cur.length) bars.push(cur.join(" ") + " " + restOf(beats - at));          // a short last bar is filled with rest
  return bars;
}
// a partial's bars as the game's { r, l, time? }, written for a mission of `hands`
export function barsOfPartial(p, hands) {
  const beats = barBeats({}, { time: p.time }), r = p.r ? splitBars(p.r, beats) : [], l = p.l ? splitBars(p.l, beats) : [];
  const n = Math.max(r.length, l.length, 1), rest = restOf(beats), out = [];
  for (let i = 0; i < n; i++) {
    const b = { r: hands === "l" ? "" : r[i] || (hands === "rl" || hands === "r" ? rest : ""), l: hands === "r" ? "" : l[i] || (hands === "rl" || hands === "l" ? rest : "") };
    if (p.time && String(p.time) !== "4/4") b.time = p.time;
    out.push(b);
  }
  return out;
}
// does this partial fit a mission's hands and key signature
export function fits(p, mission) {
  if (!p || !(p.r || p.l)) return false;
  const h = p.hands || (p.r && p.l ? "rl" : p.l ? "l" : "r");
  if (mission.hands === "r" && h !== "r") return false;
  if (mission.hands === "l" && h !== "l") return false;
  if ((mission.key | 0) !== 0 && (p.key | 0) !== (mission.key | 0)) return false;
  return true;
}
// the bullets a bar costs a new plane: a bullet a point of armor, a crate's note none
function needOf(bar, bi, crates) {
  let n = 0;
  for (const [hand, staff] of [["r", 1], ["l", 2]]) parseHand(bar[hand] || "").forEach((e, ei) => {
    if (e.rest) return;
    e.notes.forEach((_, k) => { if (!crates[k ? `pa-${bi}-${staff}-${ei}_${k}` : `pa-${bi}-${staff}-${ei}`]) n += armorOf(e.beats); });     // a chord's file: the lowest note may be the crate, the others stand
  });
  return n;
}
// a bar that costs more bullets than the one it replaces is supplied: its earliest notes become ammo crates until
// the difference is within a few bullets (the generator supplied the mission for the bars it wrote). A chord's
// lowest note may be the crate (its id is the event's own, the others carry the suffix): a bar of held triads is
// eighteen bullets, and nothing else in the bar would pay for it.
function supply(bar, bi, crates, was) {
  let extra = needOf(bar, bi, crates) - was;
  for (const [hand, staff] of [["r", 1], ["l", 2]]) {
    const evs = parseHand(bar[hand] || "");
    for (let ei = 0; ei < evs.length && extra > 0; ei++) {
      const id = `pa-${bi}-${staff}-${ei}`;
      if (evs[ei].rest || crates[id]) continue;
      crates[id] = "ammo"; extra -= 10 + armorOf(evs[ei].beats);
    }
  }
  return extra;
}
// what is still short after that (a bar of two held triads has only two notes to crate) comes from the bars
// before it: the nearest earlier bar the file wrote gives up one soldier for an ammo crate, as many bars back as it
// takes. The generator supplied the mission for the bars it wrote, "held at every note on the way", so a bullet
// short in bar 11 is a plane dry in bar 15.
function supplyBefore(bars, bi, crates, dynSet, extra) {
  for (let b = bi - 1; b >= 1 && extra > 0; b--) {
    if (dynSet.has(b)) continue;
    for (const [hand, staff] of [["r", 1], ["l", 2]]) {
      const evs = parseHand(bars[b][hand] || "");
      for (let ei = 0; ei < evs.length && extra > 0; ei++) {
        const id = `pa-${b}-${staff}-${ei}`;
        if (evs[ei].rest || crates[id] || evs[ei].notes.length > 1) continue;
        crates[id] = "ammo"; extra -= 10 + armorOf(evs[ei].beats);
      }
    }
  }
  return extra;
}
// the notes of a bar in time: [{ t, id }], a chord by its lowest note's id, either hand
function notesOf(bar, bi) {
  const out = [];
  for (const [hand, staff] of [["r", 1], ["l", 2]]) { let at = 0; parseHand(bar[hand] || "").forEach((e, ei) => { if (!e.rest) out.push({ t: at, id: `pa-${bi}-${staff}-${ei}` }); at += e.beats; }); }
  return out.sort((a, b) => a.t - b.t);
}
// the crates of a bar, moved onto the notes that replace it: each onto the nearest note in time still free,
// whichever hand it is in (a crate in a left hand the new bar leaves empty goes to the right hand)
function moveCrates(crates, bi, oldBar, newBar) {
  const out = {}, olds = notesOf(oldBar, bi).filter((n) => crates[n.id]), news = notesOf(newBar, bi), used = new Set();
  for (const o of olds) {
    let best = null;
    for (const n of news) if (!used.has(n.id) && (!best || Math.abs(n.t - o.t) < Math.abs(best.t - o.t))) best = n;
    if (!best) break;
    used.add(best.id); out[best.id] = crates[o.id];
  }
  return out;
}
export function dynamicOf(mission, weak, partialOf, { share = DYNAMIC_SHARE, seed = null } = {}) {
  const list = (weak || []).map((id) => (typeof id === "string" ? partialOf(id) : id)).filter((p) => p && fits(p, mission));
  if (!mission || !list.length || mission.boss || mission.bonus || !Array.isArray(mission.from) || mission.from.length !== mission.bars.length) return mission;
  const want = Math.round(share * mission.bars.length);
  if (want < 1) return mission;
  const fresh = new Set(mission.new || []);
  const free = mission.bars.map((b, i) => i > 0 && mission.from[i] >= 0 && !fresh.has(mission.partials[mission.from[i]]) && !(mission.dyn || []).includes(i));
  const rng = rngOf(hashOf(`${seed ?? mission.id}|${list.map((p) => p.id).join(",")}`));
  const bars = mission.bars.map((b) => ({ ...b })), from = mission.from.slice(), partials = mission.partials.slice(), crates = { ...(mission.crates || {}) }, dyn = [];
  let left = want, k = 0;
  // each weak partial in turn, the weakest first, round and round until the tenth is written
  const runsOf = (n) => { const out = []; for (let i = 1; i + n <= bars.length; i++) { let ok = true; for (let j = 0; j < n; j++) if (!free[i + j]) { ok = false; break; } if (ok) out.push(i); } return out; };
  for (let guard = 0; left > 0 && guard < list.length * 3; guard++, k++) {
    const p = list[k % list.length], pb = barsOfPartial(p, mission.hands);
    // a run of as many free bars as the partial has, chosen among those there are; cut to one bar when no run is free
    let take = Math.min(pb.length, left), runs = runsOf(take);
    if (!runs.length && take > 1) { take = 1; runs = runsOf(1); }
    if (!runs.length) break;
    const at = runs[Math.floor(rng() * runs.length)];
    let pi = partials.indexOf(p.id); if (pi < 0) { partials.push(p.id); pi = partials.length - 1; }
    for (let j = 0; j < take; j++) {
      const bi = at + j, nb = pb[j], was = needOf(mission.bars[bi], bi, mission.crates || {});
      for (const id of Object.keys(crates)) if (id.startsWith(`pa-${bi}-`)) delete crates[id];
      Object.assign(crates, moveCrates(mission.crates || {}, bi, mission.bars[bi], nb));
      bars[bi] = nb; from[bi] = pi; free[bi] = false; dyn.push(bi);
      supplyBefore(bars, bi, crates, new Set(dyn), supply(nb, bi, crates, was));
    }
    left -= take;
  }
  if (!dyn.length) return mission;
  return { ...mission, bars, from, partials, crates, dyn: dyn.sort((a, b) => a - b) };
}
