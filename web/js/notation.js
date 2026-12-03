// The music on the cards, engraved by Verovio (a local copy, web/vendor/verovio)
// through Piano Attack's own score model and MusicXML writer, the road Piano
// Shooter takes (shooter-notation.js). Verovio's SVG is read once into a list of
// shapes, so a card can be painted on a canvas at any size, each note in its own
// colour.
import { scoreOf } from "./attack-core.js";
import { toMusicXML } from "./score/musicxml.js";
import { ENGRAVE_OPTIONS } from "./score/verovio.js";

const VEROVIO = "vendor/verovio/verovio-toolkit-wasm.js";
let kit = null;

export function loadVerovio() {
  if (!kit) kit = new Promise((resolve, reject) => {
    const boot = () => {
      const mod = window.verovio && window.verovio.module;
      if (!mod) return reject(new Error("Verovio did not load"));
      const make = () => { try { resolve(new window.verovio.toolkit()); } catch (e) { reject(e); } };
      if (mod.calledRun) make(); else mod.onRuntimeInitialized = make;
    };
    const s = document.createElement("script");
    s.src = VEROVIO;
    s.onload = boot;
    s.onerror = () => reject(new Error("could not read " + VEROVIO));
    document.head.appendChild(s);
  });
  return kit;
}

const OPTIONS = {
  ...ENGRAVE_OPTIONS, font: "Leipzig", spacingLinear: 0.44, spacingNonLinear: 0.42, measureMinWidth: 1,
  pageMarginTop: 0, pageMarginBottom: 0, pageMarginLeft: 0, pageMarginRight: 0,
  staffLineWidth: 0.17, stemWidth: 0.24, ledgerLineThickness: 0.28,
};

// a phrase in the score's own notation: its runs of sixteenths a little roomier, so a letter fits under each note
const SCORED = { ...OPTIONS, spacingLinear: 0.54, spacingNonLinear: 0.5 };

export function xmlOf(p) {
  const beatsArr = p.renderBeats || p.beats;
  const beats = beatsArr.reduce((a, b) => a + b, 0);
  const time = Number.isInteger(beats) ? [beats, 4]
    : Number.isInteger(beats * 2) ? [beats * 2, 8]
    : Number.isInteger(beats * 4) ? [beats * 4, 16]
    : [Math.round(beats * 8), 32];
  const l = p.hand === "l", text = p.renderText || p.text;
  const mission = { hands: l ? "l" : "r", key: p.key, time, bars: [{ r: l ? "" : text, l: l ? text : "", time }] };
  const sc = scoreOf(mission, { staves: 1 });
  if (Array.isArray(p.beams) && sc.measures[0]?.voices?.[1]) {
    let bi = 0;
    for (const ev of sc.measures[0].voices[1]) {
      if (!ev.rest && bi < p.beams.length) ev.beams = p.beams[bi++];
    }
  }
  return toMusicXML(sc)
    .replace("<part-name>Piano</part-name>", '<part-name print-object="no">Piano</part-name>')
    .replace(/<time>/g, '<time print-object="no">')
    .replace(/<\/measure>/g, '<barline location="right"><bar-style>none</bar-style></barline></measure>');
}

/* ------------------------------------------------- reading Verovio's picture -- */
const num = (s, d = 0) => (s == null ? d : parseFloat(s));
function matrixOf(text) {
  let m = [1, 0, 0, 1, 0, 0];
  for (const t of (text || "").matchAll(/(\w+)\(([^)]*)\)/g)) {
    const v = t[2].split(/[\s,]+/).filter(Boolean).map(Number);
    const n = t[1] === "translate" ? [1, 0, 0, 1, v[0], v[1] || 0] : t[1] === "scale" ? [v[0], 0, 0, v[1] ?? v[0], 0, 0] : t[1] === "matrix" ? v : [1, 0, 0, 1, 0, 0];
    m = mul(m, n);
  }
  return m;
}
const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];

function read(svgText) {
  const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
  const svg = doc.documentElement, defs = new Map();
  for (const n of svg.querySelectorAll("defs > *")) defs.set(n.getAttribute("id"), n);
  const inner = svg.querySelector("svg.definition-scale") || svg;
  const ops = [];
  const walk = (node, m, note, kind) => {
    for (const el of node.children) {
      const name = el.localName;
      if (name === "defs" || name === "style" || name === "title" || name === "desc") continue;
      const cls = el.getAttribute("class") || "";
      const mm = mul(m, matrixOf(el.getAttribute("transform")));
      const nn = /\bnote\b/.test(cls) && el.getAttribute("id") ? el.getAttribute("id") : note;
      const kk = /\bclef\b/.test(cls) ? "clef"
        : /\bbeam\b/.test(cls) ? "beam"
        : /\bflag\b/.test(cls) ? "flag"
        : /\baccid\b/.test(cls) ? "accid"
        : /\brest\b/.test(cls) ? "rest"
        : /\bdots?\b/.test(cls) ? "dot"
        : /\bstem\b/.test(cls) ? "stem"
        : /\bledgerLines\b/.test(cls) ? "ledger"
        : /\bnotehead\b/.test(cls) ? "head"
        : /\bstaff\b/.test(cls) ? "staff"
        : kind;
      if (name === "use") {
        const id = (el.getAttribute("href") || el.getAttributeNS("http://www.w3.org/1999/xlink", "href") || "").slice(1), def = defs.get(id);
        if (!def) continue;
        const own = mul(mm, [1, 0, 0, 1, num(el.getAttribute("x")), num(el.getAttribute("y"))]);
        const vb = (def.getAttribute("viewBox") || "").split(/\s+/).map(Number);
        const w = num(el.getAttribute("width"), 0), s = vb.length === 4 && w ? w / vb[2] : 1;
        const at = mul(own, vb.length === 4 ? [s, 0, 0, s, -vb[0] * s, -vb[1] * s] : [1, 0, 0, 1, 0, 0]);
        for (const p of def.localName === "path" ? [def] : def.querySelectorAll("path")) ops.push({ d: p.getAttribute("d"), m: mul(at, matrixOf(p.getAttribute("transform"))), fill: true, note: nn, kind: kk });
      } else if (name === "path") {
        const d = el.getAttribute("d"), sw = num(el.getAttribute("stroke-width"), 0);
        const filled = (el.getAttribute("fill") || "") !== "none" && /z/i.test(d);
        ops.push({ d, m: mm, fill: filled, width: sw, note: nn, kind: kk });
      } else if (name === "rect") {
        const x = num(el.getAttribute("x")), y = num(el.getAttribute("y")), w = num(el.getAttribute("width")), h = num(el.getAttribute("height"));
        ops.push({ d: `M${x} ${y}h${w}v${h}h${-w}z`, m: mm, fill: true, note: nn, kind: kk });
      } else if (name === "polygon") ops.push({ d: "M" + el.getAttribute("points").trim().replace(/\s+/g, "L") + "z", m: mm, fill: true, note: nn, kind: kk });
      else walk(el, mm, nn, kk);
    }
  };
  walk(inner, [1, 0, 0, 1, 0, 0], null, "");
  return ops;
}

/* ------------------------------------------------------------- one phrase ---- */
const cache = new Map();
// { w, h, top, staff0, notes: [{ x, y }], ops } in STAFF SPACES: y 0 is the top
// line of the staff and 4 the bottom one, x 0 the left edge of the staff.
export async function engrave(p) {
  const key = p.sheet;
  if (cache.has(key)) return cache.get(key);
  const tk = await loadVerovio();
  tk.setOptions(p.xml ? SCORED : OPTIONS);
  if (!tk.loadData(p.xml || xmlOf(p))) throw new Error(`Verovio could not read ${p.id}`);
  const ops = read(tk.renderToSVG(1));
  // the five lines give the scale (a phrase of several bars has them once a bar: one line for each height)
  const drawn = ops.filter((o) => o.kind === "staff" && !o.note && !o.fill && /^M[\d.\s-]+[ ,][\d.-]+\s*L/.test(o.d))
    .map((o) => ({ o, n: o.d.match(/-?[\d.]+/g).map(Number) }))
    .filter((l) => l.n.length === 4 && l.n[1] === l.n[3])
    .map((l) => ({ ...l, y: l.n[1] * l.o.m[3] + l.o.m[5], x0: l.n[0] * l.o.m[0] + l.o.m[4], x1: l.n[2] * l.o.m[0] + l.o.m[4] }))
    .sort((a, b) => a.y - b.y);
  const staffOps = new Set(drawn.map((l) => l.o)), lines = [];
  for (const l of drawn) { const same = lines.find((m) => Math.abs(m.y - l.y) < 0.5); if (same) { same.x0 = Math.min(same.x0, l.x0); same.x1 = Math.max(same.x1, l.x1); } else lines.push({ ...l }); }
  if (lines.length < 5) throw new Error(`no staff in ${p.id}`);
  const sp = (lines[4].y - lines[0].y) / 4, y0 = lines[0].y, x0 = Math.min(...lines.map((l) => l.x0)), x1 = Math.max(...lines.map((l) => l.x1));
  const order = [], out = [];
  const to = [1 / sp, 0, 0, 1 / sp, -x0 / sp, -y0 / sp];
  for (const o of ops) {
    if (staffOps.has(o)) continue;
    if (o.note && !order.includes(o.note)) order.push(o.note);
    const m = mul(to, o.m);
    out.push({ path: pathOf(o.d, m), fill: o.fill, width: o.width ? (o.width * Math.hypot(o.m[0], o.m[1])) / sp : 0, note: o.note, kind: o.kind });
  }
  if (order.length !== p.notes.length) throw new Error(`${p.id}: ${order.length} notes engraved, ${p.notes.length} expected`);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const pathEl = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.style.cssText = "position:absolute;width:0;height:0;visibility:hidden;pointer-events:none";
  svg.appendChild(pathEl);
  document.body.appendChild(svg);
  let notes, box;
  try {
    notes = order.map((id, i) => {
      const heads = ops.filter((o) => o.note === id && o.fill && o.kind === "head");
      const use = heads[0] || ops.find((o) => o.note === id && o.fill);
      const b = boundsIn(use.d, mul(to, use.m), pathEl, 0);
      return { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, midi: p.notes[i], name: p.names[i] };
    });
    const staffW = (x1 - x0) / sp;
    box = { x0: 0, x1: staffW, y0: -0.065, y1: 4.065 };
    for (const o of ops) {
      if (staffOps.has(o) || !o.d) continue;
      const strokeSp = o.width ? (o.width * Math.hypot(o.m[0], o.m[1])) / sp : 0;
      const b = boundsIn(o.d, mul(to, o.m), pathEl, strokeSp * 0.55);
      box.x0 = Math.min(box.x0, b.x0);
      box.x1 = Math.max(box.x1, b.x1);
      box.y0 = Math.min(box.y0, b.y0);
      box.y1 = Math.max(box.y1, b.y1);
    }
  } finally {
    svg.remove();
  }
  const e = {
    w: (x1 - x0) / sp,
    notes,
    box,
    padLeft: Math.max(0, -box.x0),
    padRight: Math.max(0, box.x1 - (x1 - x0) / sp),
    ops: out.map((o) => ({ ...o, note: o.note ? order.indexOf(o.note) : -1 })),
    phrase: p,
  };
  // actual bounding box above and below the staff (including stems, beams, clefs, and ledger lines)
  e.low = Math.max(4, box.y1, ...notes.map((n) => n.y + 0.6));
  e.high = Math.min(0, box.y0, ...notes.map((n) => n.y - 0.6));
  cache.set(key, e);
  return e;
}
function pathOf(d, m) {
  const p = new Path2D();
  p.addPath(new Path2D(d), new DOMMatrix(m));
  return p;
}
function boundsIn(d, m, el, pad = 0) {
  el.setAttribute("d", d);
  const b = el.getBBox();
  const corners = [
    [b.x, b.y],
    [b.x + b.width, b.y],
    [b.x, b.y + b.height],
    [b.x + b.width, b.y + b.height],
  ].map(([x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]);
  return {
    x0: Math.min(...corners.map((p) => p[0])) - pad,
    x1: Math.max(...corners.map((p) => p[0])) + pad,
    y0: Math.min(...corners.map((p) => p[1])) - pad,
    y1: Math.max(...corners.map((p) => p[1])) + pad,
  };
}

// paint it: the context's unit is a staff space, its origin the staff's top left
// ink: the colour of everything; noteInk(i): of note i
export function paint(c, e, ink, noteInk, lineInk = ink) {
  c.lineCap = "butt";
  c.strokeStyle = lineInk;
  c.lineWidth = 0.13;
  c.beginPath();
  for (let i = 0; i < 5; i++) { c.moveTo(0, i); c.lineTo(e.w, i); }
  c.stroke();
  for (const o of e.ops) {
    const col = o.note >= 0 ? noteInk(o.note) : o.kind === "ledger" ? lineInk : ink;
    if (o.fill) { c.fillStyle = col; c.fill(o.path); }
    if (o.width) { c.strokeStyle = col; c.lineWidth = o.width; c.stroke(o.path); }
  }
}
