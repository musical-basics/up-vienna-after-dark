// The levels, read from web/data/levels.json. Pure: the page and the tests hand
// in what they have read.
import { buildPhrases } from "./phrases.js";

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

// { n, name, setting, hand, idea, letters, pace, phrases, waves } made ready to play
export function compileLevel(cfg, L, partials, settings = {}) {
  const hand = L.hand || "r", H = cfg.hands[hand];
  if (!H) throw new Error(`level ${L.n}: no hand called ${hand}`);
  const set = buildPhrases(L.phrases, partials, hand);
  for (const p of Object.values(set)) {
    if (p.hand !== hand) throw new Error(`level ${L.n}: ${p.id} is for the other hand`);
    for (const n of p.notes) if (n < H.low || n > H.high) throw new Error(`level ${L.n}: ${p.id} has a note (${n}) outside the ${H.name.toLowerCase()}'s range`);
  }
  // the notes that are nobody's own: the green ones that heal, and the Bellringer's bells
  const extra = {};
  for (const spec of cfg.allies.notes[hand]) { const p = buildPhrases({ x: spec }, partials, hand).x, id = "heal:" + p.notes[0]; extra[id] = { ...p, id, heal: true }; extra["bell:" + p.notes[0]] = { ...p, id: "bell:" + p.notes[0], bell: true }; }
  for (const [who, G] of Object.entries(cfg.ghosts)) extra["ghost:" + who] = { ...buildPhrases({ x: { text: G.phrase[hand], name: G.name, key: G.key } }, partials, hand).x, id: "ghost:" + who, ghost: who };
  const S = settings[L.setting] || { place: L.setting, name: L.name, music: null };
  const waves = L.waves.map((w) => ({ ...w, foes: w.foes.map((f) => {
    if (!cfg.enemies[f.kind]) throw new Error(`level ${L.n}: no enemy called ${f.kind}`);
    const notes = f.notes && f.notes.length ? f.notes : Object.keys(set);
    for (const id of notes) if (!set[id]) throw new Error(`level ${L.n}: no phrase called ${id}`);
    return { ...f, notes };
  }) }));
  const every = cfg.recruit?.everyLevels || 5;
  const boss = L.boss || waves.some((w) => w.foes.some((f) => cfg.enemies[f.kind].boss));
  const recruit = (L.n % every === 0) ? (L.recruit || { phrasesOf: boss ? Math.max(1, L.n - 1) : L.n, who: ["swordsman", "archer"] }) : null;
  return { pace: 1, letters: false, ...L, hand, set, extra, waves, boss, recruit, weather: L.weather || null, place: cfg.ledges.places[S.place] ? S.place : "street", settingName: S.name, music: S.music || null };
}
export function compileLevels(cfg, data, partials, settings) {
  return (data.levels || data).map((L) => compileLevel(cfg, L, partials, settings)).sort((a, b) => a.n - b.n);
}
