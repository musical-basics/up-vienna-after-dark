// Engraves every card of the game once, ahead of time, so the page carries no engraver: Verovio reads the phrases (the
// live game's own data and notation code) in a browser, and the shapes it draws are written to data/cards-<set>-<hand>.json.
//   PLAYWRIGHT=<path to playwright's index.mjs> node tools/engrave.mjs http://localhost:8793
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SETS } from "./sets.mjs";
import { buildPhrases } from "../../js/phrases.js";

const here = path.dirname(fileURLToPath(import.meta.url)), web = path.join(here, "../.."), base = process.argv[2] || "http://localhost:8793";
const { default: pw } = await import(process.env.PLAYWRIGHT || "playwright");
const json = (f) => JSON.parse(fs.readFileSync(path.join(web, f), "utf8"));
const partials = json("attack/partials.json"), files = {};
const phraseOf = (file, ref, hand) => {
  const at = ref.indexOf(":"), n = +ref.slice(0, at), id = ref.slice(at + 1), F = (files[file] ||= json(`data/${file}.json`));
  const L = F.levels.find((l) => l.n === n), own = L.hand || "r", spec = L.phrases[id];
  if (!spec) throw new Error(`${file} ${ref}: no such phrase`);
  let p = buildPhrases({ [id]: spec }, partials, (spec.hand) || own, { piece: F.piece || null })[id];
  if (p.hand !== hand) {                                     // the other hand's: the same notes an octave lower, written out
    const down = (s) => s.replace(/([A-G][#b]?)(\d)/g, (_, st, o) => st + (+o - 1));
    const label = p.label;
    p = buildPhrases({ [id]: { text: down(p.renderText || p.text), name: p.name, key: p.key } }, partials, hand)[id];
    p.label = label;
  }
  return { ...p, id: ref };
};

const b = await pw.chromium.launch({ channel: "chrome" }), page = await b.newPage();
await page.route("**/engrave-blank.html", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><body></body>" }));
await page.goto(base + "/engrave-blank.html");
await page.evaluate(() => { window.Path2D = class { constructor(d) { this.parts = d ? [{ d }] : []; } addPath(p, m) { this.parts.push({ d: p.parts[0].d, m: [m.a, m.b, m.c, m.d, m.e, m.f] }); } }; });
const r3 = (v) => Math.round(v * 1000) / 1000, r5 = (v) => Math.round(v * 1e6) / 1e6;
for (const S of SETS) for (const hand of ["r", "l"]) {
  const T = S[hand] || S.r, glyphs = [], at = new Map(), out = { set: S.id, hand, letters: !!S.letters, glyphs, tiers: {}, phrases: {} };
  for (const [tier, refs] of Object.entries(T)) {
    out.tiers[tier] = refs.split(" ");
    for (const ref of out.tiers[tier]) {
      if (out.phrases[ref]) continue;
      const p = phraseOf(S.file, ref, hand), { label, about, ...send } = p;
      const e = await page.evaluate(async (p) => { const { engrave } = await import("/js/notation.js"); const e = await engrave(p); return { w: e.w, low: e.low, high: e.high, box: e.box, notes: e.notes, ops: e.ops.map((o) => ({ p: o.path.parts[0], f: o.fill ? 1 : 0, w: o.width, n: o.note, k: o.kind })) }; }, send);
      const ops = e.ops.map((o) => { if (!at.has(o.p.d)) { at.set(o.p.d, glyphs.length); glyphs.push(o.p.d); } return [at.get(o.p.d), o.p.m.map(r5), o.f, r3(o.w), o.n, o.k === "ledger" ? 1 : 0]; });
      out.phrases[ref] = { label: p.label?.text || p.name || "", notes: p.notes, names: p.names, chords: p.chords, w: r3(e.w), low: r3(e.low), high: r3(e.high), box: [e.box.x0, e.box.x1, e.box.y0, e.box.y1].map(r3), at: e.notes.map((n) => [r3(n.x), r3(n.y)]), ops };
    }
  }
  const file = path.join(here, `../data/cards-${S.id}-${hand}.json`);
  fs.writeFileSync(file, JSON.stringify(out));
  console.log(S.id, hand, Object.keys(out.phrases).length, "phrases", Math.round(fs.statSync(file).size / 1024), "KB", "range", Math.min(...Object.values(out.phrases).flatMap((p) => p.notes)), Math.max(...Object.values(out.phrases).flatMap((p) => p.notes)));
}
await b.close();
