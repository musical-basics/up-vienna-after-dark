// Verovio in the browser, pinned to the pipeline's engraver.
//
// piano-fingering's build_sheet.py engraves with the Python package
// (venv: 6.2.1). npm has no 6.2.1, so the page loads 6.2.0 — measured
// 2026-08-30 on the golden Twinkle and a marks score: the two produce
// byte-identical SVG geometry (only Verovio's random element ids differ).
// tools/score_verovio_lock.mjs re-checks that; bump both together.
//
// ENGRAVE_OPTIONS are build_sheet.py's, verbatim: one endless strip
// (breaks none, pageWidth 60000, scale 40, spacingNonLinear 0.70), which is
// exactly the strip the game scrolls under the falling notes. What the
// composer sees IS the sheet the pianist reads.

export const VEROVIO_VERSION = "6.2.0";
export const VEROVIO_URL = `https://cdn.jsdelivr.net/npm/verovio@${VEROVIO_VERSION}/dist/verovio-toolkit-wasm.js`;

export const ENGRAVE_OPTIONS = {
  breaks: "none",
  adjustPageWidth: true,
  adjustPageHeight: true,
  header: "none",
  footer: "none",
  scale: 40,
  pageMarginTop: 30,
  pageMarginBottom: 30,
  pageMarginLeft: 30,
  pageMarginRight: 30,
  pageWidth: 60000,
  condense: "none",
  spacingNonLinear: 0.70,
};

let _tk = null;
let _loading = null;

// resolves to a ready toolkit (one per page)
export function loadVerovio() {
  if (_tk) return Promise.resolve(_tk);
  if (_loading) return _loading;
  _loading = new Promise((resolve, reject) => {
    const boot = () => {
      const mod = window.verovio && window.verovio.module;
      const make = () => {
        try {
          _tk = new window.verovio.toolkit();
          _tk.setOptions(ENGRAVE_OPTIONS);
          resolve(_tk);
        } catch (e) { reject(e); }
      };
      if (!mod) { reject(new Error("verovio failed to load")); return; }
      if (mod.calledRun) make();
      else mod.onRuntimeInitialized = make;
    };
    if (window.verovio) { boot(); return; }
    const s = document.createElement("script");
    s.src = VEROVIO_URL;
    s.onload = boot;
    s.onerror = () => reject(new Error("could not fetch Verovio from " + VEROVIO_URL));
    document.head.appendChild(s);
  });
  return _loading;
}

// Page layout for the desk's PAGE VIEW (the pipeline's strip is what the game
// reads; a page is how a composer proofreads). Verovio's page sizes are MEI
// units at scale 100: a tenth of a millimetre.
export const PAPERS = {
  letter: { id: "letter", name: "US Letter", w: 2159, h: 2794 },
  a4:     { id: "a4",     name: "A4",        w: 2100, h: 2970 },
};
export function pageOptions(paper = "letter", staffSize = 40, spacingStaff = 12) {
  const P = PAPERS[paper] || PAPERS.letter;
  return { ...ENGRAVE_OPTIONS, breaks: "auto", pageWidth: P.w, pageHeight: P.h, adjustPageWidth: false, adjustPageHeight: false,
           header: "auto", footer: "none", scale: staffSize, spacingStaff,
           spacingNonLinear: 0.6,   // the strip's 0.70 is for an endless line; a page reads at Verovio's book spacing
           pageMarginTop: 120, pageMarginBottom: 120, pageMarginLeft: 120, pageMarginRight: 120 };
}
// every page of a score → [svg, ...]
export function engravePages(tk, xml, options) {
  tk.setOptions(options);
  if (!tk.loadData(xml)) throw new Error("Verovio could not read the score");
  const n = tk.getPageCount();
  const out = [];
  for (let i = 1; i <= n; i++) out.push(tk.renderToSVG(i));
  return out;
}

// engrave MusicXML → { svg, width, height } (viewBox units) with the pipeline's options
export function engrave(tk, xml, extraOptions = null) {
  if (extraOptions) tk.setOptions({ ...ENGRAVE_OPTIONS, ...extraOptions });
  const ok = tk.loadData(xml);
  if (!ok) throw new Error("Verovio could not read the score");
  const svg = tk.renderToSVG(1);
  const vb = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  return { svg, width: vb ? Number(vb[1]) : 0, height: vb ? Number(vb[2]) : 0, pages: tk.getPageCount() };
}
