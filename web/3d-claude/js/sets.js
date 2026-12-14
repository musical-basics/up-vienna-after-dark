// The sets of music one may choose, and how the evening's pace fits each.
export const SETS = [
  { id: "first", name: "First three notes", sub: "C, D and E", who: "Never played before" },
  { id: "songs", name: "Songs everyone knows", sub: "Ode to Joy, Twinkle, Frère Jacques", who: "A few months in" },
  { id: "masters", name: "Mozart, Beethoven, Joplin", sub: "Sonatas, a rag, a study or two", who: "Reads easily" },
  { id: "elise", name: "Für Elise", sub: "The theme, the runs, the storm", who: "Plays it, or will" },
  { id: "feux", name: "Feux follets", sub: "Liszt, Transcendental Étude No. 5", who: "Concert pianists" },
];
// pace: how quickly the creatures come and strike; hard: how much the Conductor can take; letters: the computer keyboard, so many half steps up
export const PACE = { first: { pace: 1.08, hard: 1.3 }, songs: { pace: 1.04, hard: 1.3 }, masters: { pace: 1.1, hard: 1.4 }, elise: { pace: 1.15, hard: 1.55 }, feux: { pace: 1.22, hard: 1.9 } };
const cache = new Map();
export function loadSet(id, hand) {
  const k = `${id}-${hand}`; if (!cache.has(k)) cache.set(k, fetch(new URL(`../data/cards-${k}.json`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`cards ${k}: ${r.status}`); return r.json(); }).then(ready)); return cache.get(k);
}
// the shapes on file become paths that a card can be painted with
function ready(d) {
  const G = d.glyphs.map((g) => new Path2D(g)); let lo = 127, hi = 0;
  for (const p of Object.values(d.phrases)) { p.ops = p.ops.map(([g, m, fill, width, note, ledger]) => { const q = new Path2D(); q.addPath(G[g], new DOMMatrix(m)); return { path: q, fill, width, note, ledger }; }); for (const n of p.notes) { lo = Math.min(lo, n); hi = Math.max(hi, n); } }
  d.lo = lo; d.hi = hi; return d;
}
