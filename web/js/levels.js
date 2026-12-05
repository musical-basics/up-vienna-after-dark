// The levels, read from web/data/levels.json. Pure: the page and the tests hand
// in what they have read.
import { buildPhrases } from "./phrases.js";
import { labelOf } from "./phrase-names.js";

// what settings.json may look like: { settings: { id: {...} } }, or the map or a
// list alone; a setting may be just the name of its music
export function settingsOf(data) {
  const src = (data && (data.settings || data)) || {}, out = {};
  const list = Array.isArray(src) ? src.map((s) => [s.id || s.setting, s]) : Object.entries(src);
  for (const [id, s] of list) {
    if (!id || s == null || id === "v") continue;
    const o = typeof s === "string" ? { music: s } : { ...s };
    const music = o.music || o.file || null;
    out[id] = { id, name: o.name || id, place: o.place || id, music: music ? (music.includes("/") ? music : "music/" + music) : null, borrowed: o.borrowed || null };
  }
  return out;
}

// how many notes of a green passage a level plays: one fewer than its usual enemy card (the median), never one note
// and never more than the passages have (config.js allies.passages). Where the usual card is two notes: two
export const healLength = (cfg, usual) => { const P = cfg.allies.passages; return Math.max(P.least, Math.min(P.most, usual - 1)); };
export const usualOf = (lengths) => { const s = [...lengths].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : Infinity; };

function buildExtras(cfg, partials, hand, len = cfg.allies.passages.most) {
  const extra = {};
  for (const spec of cfg.allies.notes[hand]) { const p = buildPhrases({ x: spec }, partials, hand).x; extra["bell:" + p.notes[0]] = { ...p, id: "bell:" + p.notes[0], bell: true }; extra["call:" + p.notes[0]] = { ...p, id: "call:" + p.notes[0], call: true }; }      // (call: a priest's convert's card)
  for (const words of cfg.allies.passages[hand]) {
    const text = words.split(" ").slice(0, len).map((w) => w + "q").join(" "), p = buildPhrases({ x: { text, name: "Green notes" } }, partials, hand).x, id = "heal:" + p.notes.join("-");
    extra[id] = { ...p, id, heal: true };
  }
  for (const [who, G] of Object.entries(cfg.ghosts)) extra["ghost:" + who] = { ...buildPhrases({ x: { text: G.phrase[hand], name: G.name, key: G.key, label: G.tune } }, partials, hand).x, id: "ghost:" + who, ghost: who };
  return extra;
}

// moved by whole octaves into the hand's range. What the card draws moves with it: the
// written-out text and, for a phrase drawn with its rests, renderText (left behind once,
// so a left-hand card showed the right hand's octave, his #3968)
function fitToHand(p, H) {
  let notes = [...p.notes], shift = 0;
  while (Math.max(...notes) > H.high && shift > -3) { shift--; notes = notes.map((n) => n - 12); }
  while (Math.min(...notes) < H.low && shift < 3) { shift++; notes = notes.map((n) => n + 12); }
  if (!shift) return p;
  const move = (s) => s.replace(/([A-G][#b]?)(\d)/g, (_, st, oct) => st + (+oct + shift));
  const q = { ...p, notes, text: move(p.text) };
  if (p.renderText) q.renderText = move(p.renderText);
  delete q.xml; delete q.src;      // a score's own notation would draw the old octave
  q.sheet = `${q.hand}|${q.key}|${q.renderText || q.text}${q.beams ? "|" + JSON.stringify(q.beams) : ""}`;
  if (p.about) { Object.defineProperty(q, "about", { value: p.about }); q.label = labelOf(q, p.about); }      // (an octave away: the same words, but for middle C)
  return q;
}

// { n, name, setting, hand, idea, letters, pace, phrases, waves } made ready to play
// ctx.piece: the score the level's written-out passages are from (Für Elise), for their labels
export function compileLevel(cfg, L, partials, settings = {}, ctx = {}) {
  const hand = L.hand || "r", H = cfg.hands[hand];
  if (!H) throw new Error(`level ${L.n}: no hand called ${hand}`);
  const handsUsed = new Set([hand]);
  for (const spec of Object.values(L.phrases || {})) if (spec && typeof spec === "object" && spec.hand) handsUsed.add(spec.hand);
  for (const w of L.waves || []) if (w.hand) handsUsed.add(w.hand);

  const sets = {}, extras = {};
  for (const h of handsUsed) {
    const Hh = cfg.hands[h];
    if (!Hh) throw new Error(`level ${L.n}: no hand called ${h}`);
    const bucket = {};
    for (const [id, spec] of Object.entries(L.phrases || {})) {
      const sh = (spec && typeof spec === "object" && spec.hand) || hand;
      if (sh === h) bucket[id] = spec;
    }
    const built = buildPhrases(bucket, partials, h, ctx);
    for (const p of Object.values(built)) {
      if (p.hand !== h) throw new Error(`level ${L.n}: ${p.id} is for the other hand`);
      for (const n of p.notes) if (n < Hh.low || n > Hh.high) throw new Error(`level ${L.n}: ${p.id} has a note (${n}) outside the ${Hh.name.toLowerCase()}'s range`);
    }
    sets[h] = built;
    extras[h] = null;                                         // (below, when the waves are known)
  }
  const set = sets[hand];
  let switchHand = null, switchSet = null, switchExtra = null;
  if (L.handSwitchAt > 0) {
    switchHand = hand === "r" ? "l" : "r";
    const SH = cfg.hands[switchHand];
    const raw = buildPhrases(L.phrases, partials, switchHand, ctx);
    switchSet = {};
    for (const [id, p] of Object.entries(raw)) {
      const fitted = fitToHand(p, SH);
      for (const n of fitted.notes) if (n < SH.low || n > SH.high) throw new Error(`level ${L.n} switchSet: ${id} note (${n}) outside ${SH.name}`);
      switchSet[id] = fitted;
    }
    sets[switchHand] = { ...(sets[switchHand] || {}), ...switchSet };
    extras[switchHand] = null;
  }
  const S = settings[L.setting] || { place: L.setting, name: L.name, music: null };
  const rawWaves = L.waves.map((w) => {
    const wh = w.hand || hand, wSet = sets[wh] || set;
    return {
      ...w,
      hand: wh,
      foes: w.foes.map((f) => {
        if (!cfg.enemies[f.kind]) throw new Error(`level ${L.n}: no enemy called ${f.kind}`);
        const notes = f.notes && f.notes.length ? f.notes : Object.keys(wSet);
        for (const id of notes) if (!wSet[id]) throw new Error(`level ${L.n}: no phrase called ${id} for hand ${wh}`);
        return { ...f, notes };
      }),
    };
  });
  // the green notes of each hand: shorter than the usual enemy card in that hand (the level's, when no wave is in it),
  // each creature's music counted as often as it may carry it
  const lengths = (h) => rawWaves.filter((w) => !h || w.hand === h).flatMap((w) => w.foes.flatMap((f) => f.notes.map((id) => (sets[w.hand] || set)[id].notes.length)));
  for (const h of Object.keys(extras)) { const n = lengths(h); extras[h] = buildExtras(cfg, partials, h, healLength(cfg, usualOf(n.length ? n : lengths(null)))); }
  if (switchHand) switchExtra = extras[switchHand];
  const extra = extras[hand];
  // Group same-hand waves together so a round performs at most one clean hand switch.
  const firstWaveHand = rawWaves[0]?.hand || hand;
  const waves = [
    ...rawWaves.filter((w) => w.hand === firstWaveHand),
    ...rawWaves.filter((w) => w.hand !== firstWaveHand),
  ];
  const startHand = waves[0]?.hand || hand;
  const every = cfg.recruit?.everyLevels || 5;
  const boss = L.boss || waves.some((w) => w.foes.some((f) => cfg.enemies[f.kind].boss));
  // after every fifth level, and only there, unless the level says none (false); or after a level that moved off the fifth
  // and kept its own (`kept`: Für Elise's Last Lantern, level 10 before the twenty and 11 now)
  const recruit = L.recruit === false ? null : (L.n % every === 0) ? (L.recruit || { phrasesOf: boss ? Math.max(1, L.n - 1) : L.n, who: ["swordsman", "archer"] }) : L.recruit?.kept ? L.recruit : null;
  return { pace: 1, letters: false, ...L, hand: startHand, set: sets[startHand] || set, extra: extras[startHand] || extra, sets, extras, switchHand, switchSet, switchExtra, handSwitchAt: L.handSwitchAt || 0, waves, boss, recruit, weather: L.weather || null, place: cfg.ledges.places[S.place] ? S.place : "street", settingName: S.name, music: S.music || null };
}
export function compileLevels(cfg, data, partials, settings) {
  return (data.levels || data).map((L) => compileLevel(cfg, L, partials, settings, { piece: data.piece || null })).sort((a, b) => a.n - b.n);
}
