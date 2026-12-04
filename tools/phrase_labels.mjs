// Every distinct card of music in both campaigns with the words over it (web/js/phrase-names.js), to read through:
// one line each, the levels it is in, its ids, where it is cut from, its notes and its label.
//
//   node tools/phrase_labels.mjs > labels.txt
//
// tests/phrase_names_test.mjs imports allCards() from here.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CONFIG } from "../web/js/config.js";
import { compileLevels, compileLevel, settingsOf } from "../web/js/levels.js";
import { compileStops } from "../web/js/boss-stops.js";

const WEB = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "web");
const read = (p) => JSON.parse(fs.readFileSync(path.join(WEB, p), "utf8"));

// a note's name with its octave, spelled as the card spells it (C♭5 is the B below C5)
const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const spelled = (p, i) => { const n = p.names[i], alt = n.includes("♯") ? 1 : n.includes("♭") ? -1 : 0; return n + (Math.round((p.notes[i] - LETTER[n[0]] - alt) / 12) - 1); };
export const notesOf = (p) => p.chords.map((k) => k.map((i) => spelled(p, i)).join("+")).join(" ");

// { key, p, where: Set of "V14", "E3", "V41 other hand", "heal", ..., ids: Set } for each distinct card
export function allCards() {
  const partials = read("attack/partials.json"), settings = settingsOf(read("data/settings.json"));
  const out = new Map();
  const add = (where, id, p) => {
    const key = `${p.hand}|${notesOf(p)}|${p.label.text}`;
    let o = out.get(key);
    if (!o) out.set(key, (o = { key, p, where: new Set(), ids: new Set() }));
    o.where.add(where); o.ids.add(id);
  };
  for (const [tag, file] of [["V", "data/levels.json"], ["E", "data/elise-levels.json"]]) {
    const data = read(file), levels = compileLevels(CONFIG, data, partials, settings);
    const all = levels.map((L) => [tag + L.n, L]);
    if (tag === "V") for (const s of compileStops({ ...CONFIG, levels }, data, partials, settings, compileLevel)) all.push([`V${s.n} (boss stop)`, s]);
    for (const [n, L] of all) {
      for (const set of Object.values(L.sets || {})) for (const [id, p] of Object.entries(set)) add(n, id, p);
      if (L.switchSet) for (const [id, p] of Object.entries(L.switchSet)) add(`${n} other hand`, id, p);
      for (const ex of Object.values(L.extras || {})) for (const [id, p] of Object.entries(ex)) {
        const kind = id.split(":")[0];
        if (kind === "bell" || kind === "call") continue;          // (the same notes and words as the heal cards)
        add(kind === "heal" ? "heal, bell and convert notes" : "ghost", id, p);
      }
    }
  }
  return [...out.values()];
}

const from = (p) => { const a = p.about || {}; if (!a.partial) return a.src ? "score" : a.label ? "written out" : "written out"; return `${p.from}${a.whole ? "" : " (part)"}${a.other ? " (other hand's notes)" : ""}`; };

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cards = allCards();
  const order = (o) => { const w = [...o.where][0]; const m = /^([VE])(\d+)/.exec(w); return m ? (m[1] === "V" ? 0 : 1e4) + +m[2] : -1; };
  cards.sort((a, b) => order(a) - order(b));
  const lines = cards.map((o) => `${[...o.where].join(", ")} | ${[...o.ids].join(", ")} | ${from(o.p)} | ${o.p.hand === "l" ? "LH" : "RH"} ${notesOf(o.p)} | ${o.p.label.text}`);
  console.log(`# ${cards.length} distinct cards, both campaigns. Columns: levels | phrase ids | cut from | hand and notes | label`);
  console.log(lines.join("\n"));
}
