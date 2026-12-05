// The marsh map: Feux follets' way across the night marsh, drawn from above, on four pages (feux.js): the marsh edge
// (1 to 15), the deep fen (16 to 30), the drowned country (31 to 45) and the wisps' heart (46 to 50), with tabs at
// the top as the street maps have. A book of piece-map.js, which draws its stops, the hat, the tabs and the bar
// below, as it does every piece's map. The way is a boardwalk of old planks between the pools; the little green
// lights over the water are the wisps.
import { STOPS, SECTIONS, PAGES, pageOfStop } from "./feux.js";
import { createPieceMap, road, near, signpost, W, H } from "./piece-map.js";

const f0 = (v) => v.toFixed(0), f1 = (v) => v.toFixed(1);
// a clump of reeds seen from above and a little to the side: blades, and a cattail or two
const reeds = (x, y, r, k) => {
  let s = `<g transform="translate(${f0(x)} ${f0(y)})"><ellipse rx="${f1(r * 0.9)}" ry="${f1(r * 0.35)}" cy="${f1(r * 0.2)}" fill="#04100a" opacity=".5"/>`;
  for (let i = 0; i < 7; i++) { const dx = (i / 6 - 0.5) * r * 1.4, h = r * (0.9 + ((i * 7 + k * 13) % 5) * 0.12), lean = (i - 3) * 0.9; s += `<path d="M${f1(dx)} 0q${f1(lean)} ${f1(-h * 0.5)} ${f1(lean * 2)} ${f1(-h)}" stroke="${i % 2 ? "#3f6a3a" : "#557f45"}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`; }
  if (k > 0.4) for (const dx of [-r * 0.25, r * 0.3]) s += `<rect x="${f1(dx - 1.6)}" y="${f1(-r * 1.05)}" width="3.2" height="${f1(r * 0.36)}" rx="1.5" fill="#6a4228"/>`;
  return s + "</g>";
};
// an alder seen from above: a dark rim, its crown, a lamplit edge
const alder = (x, y, r, c) => `<g transform="translate(${f0(x)} ${f0(y)})"><circle r="${f1(r + 3)}" fill="#04100a" opacity=".5" cx="4" cy="6"/><circle r="${f1(r)}" fill="${c}"/><circle r="${f1(r * 0.6)}" cx="${f1(-r * 0.22)}" cy="${f1(-r * 0.24)}" fill="#5a8a5a" opacity=".45"/></g>`;
// a pool: a lumpy round of dark water, a lighter middle, ripples
const pool = (x, y, rx, ry, q) => {
  let d = "";
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, w = 1 + Math.sin(a * 3 + q) * 0.08 + Math.sin(a * 5 + q * 2) * 0.05; d += `${i ? "L" : "M"}${f1(x + Math.cos(a) * rx * w)} ${f1(y + Math.sin(a) * ry * w)}`; }
  let s = `<path d="${d}Z" fill="#0a1c28" stroke="#06120c" stroke-width="6"/><path d="${d}Z" fill="#163a52" transform="translate(${f1(x * 0.12)} ${f1(y * 0.12)}) scale(.88)"/>`;
  for (let i = 0; i < 3; i++) s += `<path d="M${f1(x - rx * 0.5 + i * rx * 0.3)} ${f1(y - ry * 0.3 + i * ry * 0.28)}h${f1(rx * 0.22)}" stroke="#5a98c8" stroke-width="1.6" opacity=".55" stroke-linecap="round"/>`;
  return s;
};
// a will-o'-the-wisp over the water: a green light, its glow, a tiny face if it is near
const wisp = (x, y, r, o) => `<g transform="translate(${f0(x)} ${f0(y)})" opacity="${o.toFixed(2)}"><circle r="${f1(r * 4)}" fill="url(#fm-wisp)"/><path d="M0 ${f1(-r * 1.8)}Q${f1(r)} ${f1(-r * 0.4)} 0 ${f1(r)}Q${f1(-r)} ${f1(-r * 0.4)} 0 ${f1(-r * 1.8)}Z" fill="#c8ffd8"/></g>`;

// what stands at each stop: a little picture of its place
const MARK = {
  1: `<path d="M-15 10V-8M15 10V-8" stroke="#5a3a22" stroke-width="4.6" stroke-linecap="round"/><path d="M-13-4h26M-13 3h26M-13-4l26 7" stroke="#8a6440" stroke-width="3"/><rect x="-9" y="-17" width="18" height="9" rx="1.5" fill="#d8c890" stroke="#3a2a12" stroke-width="1.6"/><path d="M0-15v5" stroke="#a02a1a" stroke-width="2"/>`,
  2: `<path d="M-10 12V-8M-3 12V-12M4 12V-6M11 12V-10" stroke="#7aa85a" stroke-width="2.4" stroke-linecap="round"/><rect x="-5" y="-14" width="4" height="9" rx="2" fill="#7a4a2a"/><rect x="9" y="-12" width="4" height="8" rx="2" fill="#7a4a2a"/>`,
  3: `<path d="M-16 4L16-4" stroke="#3a2412" stroke-width="12" stroke-linecap="round"/><path d="M-16 4L16-4" stroke="#9a7448" stroke-width="9"/><path d="M-10 2.5l1-6M-4 1l1-6M2-0.5l1-6M8-2l1-6" stroke="#3a2412" stroke-width="1.6"/><path d="M-12 8v6M12 0v8" stroke="#3a2412" stroke-width="2.4"/>`,
  4: `<path d="M-18 9q9-6 18 0t18 0" stroke="#6ab0e0" stroke-width="3.4" fill="none"/><path d="M-6 6V-12M4 6V-8" stroke="#6a9a4a" stroke-width="2.2"/><rect x="-8" y="-13" width="4" height="10" rx="2" fill="#7a4a2a"/><rect x="2" y="-10" width="4" height="9" rx="2" fill="#7a4a2a"/>`,
  5: `<rect x="-15" y="0" width="10" height="7" fill="#5a3a24" stroke="#22140a" stroke-width="1.6"/><rect x="-4" y="0" width="10" height="7" fill="#6a4428" stroke="#22140a" stroke-width="1.6"/><rect x="-9" y="-7" width="10" height="7" fill="#4a3020" stroke="#22140a" stroke-width="1.6"/><path d="M11 10V-12M8-12h6" stroke="#8a6440" stroke-width="2.6" stroke-linecap="round"/>`,
  6: `<path d="M-4 12V2M1 12V2" stroke="#b8b0a0" stroke-width="1.6"/><ellipse cx="-1" cy="-2" rx="8" ry="5" fill="#a8b0c0"/><path d="M5-4Q8-12 4-15" stroke="#a8b0c0" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4-15l9 1" stroke="#e0b040" stroke-width="2" stroke-linecap="round"/><path d="M-9 12h18" stroke="#6ab0e0" stroke-width="2"/>`,
  7: `<path d="M-16 4h32l-5 7h-22Z" fill="#6a4a2c" stroke="#22140a" stroke-width="1.8"/><path d="M8 4V-12" stroke="#3a2a1a" stroke-width="2"/><rect x="4" y="-14" width="8" height="9" rx="1.5" fill="#d8ff9a" stroke="#22140a" stroke-width="1.6"/><path d="M-18 14q9-4 18 0t18 0" stroke="#6ab0e0" stroke-width="2" fill="none"/>`,
  8: `<ellipse cy="3" rx="13" ry="9" fill="#6a8a3a" stroke="#22300f" stroke-width="2"/><circle cx="-6" cy="-5" r="4" fill="#6a8a3a" stroke="#22300f" stroke-width="2"/><circle cx="6" cy="-5" r="4" fill="#6a8a3a" stroke="#22300f" stroke-width="2"/><circle cx="-6" cy="-5" r="1.8" fill="#ffd040"/><circle cx="6" cy="-5" r="1.8" fill="#ffd040"/><path d="M-5 5q5 3 10 0" stroke="#22300f" stroke-width="1.6" fill="none"/>`,
  9: `<path d="M-13 2L0-12 13 2Z" fill="#b8a060" stroke="#3a2a12" stroke-width="1.8"/><rect x="-10" y="2" width="20" height="8" fill="#8a6a3a" stroke="#3a2a12" stroke-width="1.8"/><path d="M-8 10v5M8 10v5" stroke="#3a2a12" stroke-width="2.2"/><rect x="-2" y="4" width="5" height="5" fill="#ffd27a"/>`,
  10: `<path d="M-9 16l3-10M9 16l-3-10" stroke="#2c3328" stroke-width="2.6" stroke-linecap="round"/><path d="M-11-14L0-21 11-14Z" fill="#565e6e" stroke="#1a1e24" stroke-width="1.8"/><rect x="-10" y="-14" width="20" height="20" fill="#0d1a14" stroke="#565e6e" stroke-width="2.4"/><path d="M0 3Q7-3 0-12Q-7-3 0 3Z" fill="#b8ffd0"/><circle cx="-2" cy="-4" r="1.3" fill="#06281c"/><circle cx="2" cy="-4" r="1.3" fill="#06281c"/><circle cy="-25" r="3" fill="none" stroke="#565e6e" stroke-width="1.8"/>`,
  11: `<path d="M-16 8q8-4 16 0t16 0" stroke="#6ab0e0" stroke-width="2.6" fill="none"/><path d="M-12 10V-10M-6 10V-10M0 10V-10M6 10V-10M12 10V-10" stroke="#8a6440" stroke-width="2.4" stroke-linecap="round"/><path d="M-14-4h28" stroke="#c8a878" stroke-width="1.8"/><path d="M-10 0q5-4 10 0t10 0" stroke="#4a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  12: `<path d="M-14 8a14 7 0 0 0 28 0Z" fill="#a88a50" stroke="#3a2a12" stroke-width="1.8"/><path d="M-10 8l3-6M-3 8l2-7M4 8l1-7M10 8l-2-6" stroke="#6a5028" stroke-width="1.4"/><path d="M-6 0Q-10-10-4-16M2 0Q4-10 10-14M-1 0V-14" stroke="#9ac070" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  13: `<path d="M-6 14L0-6 6 14" stroke="#6a4a2c" stroke-width="2.4" fill="none"/><path d="M-4 6h8" stroke="#6a4a2c" stroke-width="1.8"/><g transform="translate(0 -8)"><path d="M0 0L-12-6M0 0L12-4M0 0L-3 12M0 0L4-12" stroke="#d8c890" stroke-width="3" stroke-linecap="round"/><circle r="2.6" fill="#3a2a12"/></g>`,
  14: `<path d="M-17 10Q-13-4-6 2Q0-10 6 2Q12-6 17 10Z" fill="#4f7a3a" stroke="#1a2a12" stroke-width="1.8"/><circle cx="-8" cy="-6" r="2.4" fill="#f4f4ec"/><circle cx="2" cy="-10" r="2.6" fill="#f4f4ec"/><circle cx="10" cy="-4" r="2.2" fill="#f4f4ec"/><path d="M-8-4v5M2-8v6M10-2v4" stroke="#8aa070" stroke-width="1.2"/>`,
  15: `<path d="M-14 12V-4L0-14 14-4V12Z" fill="#8a3a5a" stroke="#2a0a1a" stroke-width="1.8"/><path d="M-14-4L0-14 14-4" stroke="#ffd27a" stroke-width="2" fill="none"/><path d="M-5 12V2h10v10" fill="#ffd27a"/><circle cx="-12" cy="-14" r="2" fill="#fff3a0"/><circle cx="12" cy="-16" r="2" fill="#fff3a0"/><circle cx="0" cy="-20" r="1.6" fill="#d8ffb0"/>`,  // the deep fen
  16: `<path d="M-12 12V-2L0-12 12-2V12Z" fill="#7a7e8c" stroke="#1a1e24" stroke-width="1.8" transform="rotate(8)"/><path d="M-3 12V4h6v8" fill="#ffd27a" transform="rotate(8)"/><path d="M0-12v-6M-3-15h6" stroke="#c8c8d8" stroke-width="1.8" transform="rotate(8)"/><path d="M-18 13q9-4 18 0t18 0" stroke="#6ab0e0" stroke-width="2" fill="none"/>`,
  17: `<path d="M-2 14C0 4-5 0-2-6S2-10 0-15" stroke="#24201e" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-1-4l-9-6M0-8l9-5M-1 0l8 2M-2 10l-9 4M-2 10l8 4" stroke="#24201e" stroke-width="2.6" stroke-linecap="round"/><rect x="7" y="-10" width="5" height="6" rx="1" fill="#d8ffb0"/>`,
  18: `<ellipse cy="6" rx="15" ry="6" fill="#2f6aa0"/><path d="M-16-2q6-4 12 0t12 0t12 0M-14-9q6-4 12 0t12 0" stroke="#d8e4ec" stroke-width="2.4" fill="none" opacity=".85" stroke-linecap="round"/>`,
  19: `<rect x="-14" y="-10" width="28" height="20" rx="2" fill="#3a2030" stroke="#5a8a4a" stroke-width="2.4"/><circle cx="-7" cy="-4" r="2.6" fill="#e84a5a"/><circle cx="1" cy="2" r="2.6" fill="#c8283a"/><circle cx="7" cy="-5" r="2.6" fill="#e84a5a"/><circle cx="-4" cy="5" r="2.6" fill="#c8283a"/><circle cx="8" cy="5" r="2.2" fill="#e84a5a"/>`,
  20: `<ellipse cy="13" rx="15" ry="4" fill="#3f7a44" stroke="#1e3a24" stroke-width="1.8"/><rect x="-7" y="-6" width="14" height="19" rx="2" fill="#f2ead2" stroke="#8a7a5a" stroke-width="1.6"/><path d="M-5-6v7M2-6v4M5-6v9" stroke="#e4d8b8" stroke-width="2.4" stroke-linecap="round"/><path d="M0-8Q6-14 0-22Q-6-14 0-8Z" fill="#fff2b0"/><circle cx="-1.5" cy="-14" r="1.1" fill="#06281c"/><circle cx="1.5" cy="-14" r="1.1" fill="#06281c"/>`,
  21: `<path d="M-14 8q9-4 18 0t18 0" stroke="#6ab0e0" stroke-width="2" fill="none"/><ellipse cx="-2" cy="2" rx="10" ry="5" fill="#8a6a4a" stroke="#3a2a1a" stroke-width="1.6"/><circle cx="8" cy="-5" r="4" fill="#3a5a3a" stroke="#1a2a1a" stroke-width="1.4"/><path d="M11-5h5" stroke="#d8a040" stroke-width="2.6" stroke-linecap="round"/>`,
  22: `<path d="M-12 12V0L0-8 12 0V12Z" fill="#5a4030" stroke="#22140a" stroke-width="1.8"/><path d="M-12 0L0-8 12 0" stroke="#8a7a4a" stroke-width="3" fill="none"/><rect x="-3" y="4" width="6" height="8" fill="#ffb060"/><path d="M5-8q-4-4 0-8t0-8" stroke="#a0a0a8" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  23: `<path d="M-16 10Q-8-4 0 4T16 10Z" fill="#4f7a3a" stroke="#1a2a12" stroke-width="1.8"/><circle cx="-6" cy="-6" r="2.2" fill="none" stroke="#a8d0e8" stroke-width="1.4"/><circle cx="3" cy="-10" r="2.8" fill="none" stroke="#a8d0e8" stroke-width="1.4"/><circle cx="8" cy="-3" r="1.8" fill="none" stroke="#a8d0e8" stroke-width="1.4"/>`,
  24: `<path d="M-13 12Q-13-12 0-14Q13-12 13 12Z" fill="#a8945a" stroke="#4a3a1a" stroke-width="1.8"/><path d="M-8 12Q-8-6 0-12M8 12Q8-6 0-12M0 12V-12" stroke="#7a6a3a" stroke-width="1.4" fill="none"/><path d="M-5 0h10" stroke="#140e08" stroke-width="2.4"/>`,
  25: `<rect x="-15" y="-10" width="7" height="22" fill="#6a6e7c" stroke="#1a1e24" stroke-width="1.6"/><rect x="8" y="-10" width="7" height="22" fill="#6a6e7c" stroke="#1a1e24" stroke-width="1.6"/><path d="M-8-4h16M-8 1h16M-8 6h16" stroke="#8a6440" stroke-width="3.6"/><circle cy="-14" r="4" fill="none" stroke="#2a2230" stroke-width="2"/>`,
  26: `<path d="M-4 14V4M1 14V4" stroke="#a89060" stroke-width="1.6"/><ellipse cx="-1" cy="-1" rx="6" ry="8" fill="#8a6a40" stroke="#3a2a14" stroke-width="1.4"/><path d="M0-8V-14l2-6" stroke="#8a6a40" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M2-20l2-3" stroke="#d8b040" stroke-width="2.4" stroke-linecap="round"/><path d="M-12 14V-6M12 14V-8" stroke="#7aa85a" stroke-width="2"/>`,
  27: `<path d="M-18 6q9-4 18 0t18 0" stroke="#6ab0e0" stroke-width="2.4" fill="none"/><rect x="-16" y="-6" width="32" height="8" rx="4" fill="#5a3a22" stroke="#22140a" stroke-width="1.6"/><path d="M-14 2v10M14 2v10" stroke="#4f3a28" stroke-width="2.4"/><path d="M-14-10Q0-4 14-10" stroke="#c8a878" stroke-width="1.6" fill="none"/>`,
  28: `<rect x="-8" y="-14" width="16" height="28" rx="3" fill="#7a7e8c" stroke="#1a1e24" stroke-width="1.8"/><circle cy="-3" r="4" fill="#14121e"/><circle cx="14" cy="-8" r="2" fill="#d0c8ff"/>`,
  29: `<path d="M-18 10q9-4 18 0t18 0" stroke="#6ab0e0" stroke-width="2" fill="none"/><path d="M-8 8L0-4 8 8Z" fill="#c8415a" stroke="#3a0a14" stroke-width="1.6"/><path d="M0-4v-5" stroke="#2a2230" stroke-width="1.8"/><rect x="-3" y="-15" width="6" height="7" rx="1" fill="#ffe6a0"/>`,
  30: `<circle r="14" fill="none" stroke="#6a4a2e" stroke-width="3.4"/><circle r="4.5" fill="#b8ffd0" stroke="#3a6a4a" stroke-width="1.4"/><path d="M0-14V14M-14 0H14M-10-10L10 10M10-10L-10 10" stroke="#5a3e26" stroke-width="2"/><circle cx="-1.5" cy="-1" r="1" fill="#06281c"/><circle cx="1.5" cy="-1" r="1" fill="#06281c"/>`,
  // the drowned country
  31: `<path d="M-16 6L-9-4-2 6ZM-1 6L6-6 13 6Z" fill="#4a3a50" stroke="#1a1020" stroke-width="1.6"/><rect x="7" y="-9" width="3" height="5" fill="#5a4a44"/><path d="M-18 7h36" stroke="#2f6aa0" stroke-width="5"/><path d="M-14 10h8M2 10h9" stroke="#7ab8e8" stroke-width="1.4"/>`,
  32: `<path d="M-12 12V-12M12 12V-12M-14-12h28" stroke="#4a3a30" stroke-width="2.6"/><path d="M-6 6Q-6-6 0-7Q6-6 6 6Z" fill="#c8a040" stroke="#5a4010" stroke-width="1.6"/><circle cy="8" r="1.8" fill="#5a4010"/>`,
  33: `<path d="M-16 12Q-16-14 0-14Q16-14 16 12H9Q9-6 0-6Q-9-6-9 12Z" fill="#6a6e7c" stroke="#1a1e24" stroke-width="1.6"/><circle cx="-5" cy="-9" r="1.4" fill="#9affb0"/><circle cx="3" cy="-11" r="1.4" fill="#9affb0"/><circle cx="10" cy="-6" r="1.4" fill="#9affb0"/><circle cx="-11" cy="-3" r="1.4" fill="#9affb0"/>`,
  34: `<path d="M-17 4h34l-4 7h-26Z" fill="#4a3424" stroke="#1a0e06" stroke-width="1.6"/><rect x="-11" y="-3" width="7" height="7" fill="#5a4030"/><rect x="-3" y="-3" width="7" height="7" fill="#4a3020"/><rect x="5" y="-3" width="7" height="7" fill="#5a4030"/><rect x="-7" y="-9" width="7" height="6" fill="#4a3020"/><path d="M13 4L8-14" stroke="#4f3a28" stroke-width="1.8"/>`,
  35: `<path d="M-14-2L0-12 14-2Z" fill="#3a3a50" stroke="#14142a" stroke-width="1.6"/><path d="M-9-2V12M9-2V12" stroke="#4a3a30" stroke-width="3"/><path d="M-18 12h9M9 12h9" stroke="#6a6e7c" stroke-width="5"/>`,
  36: `<g fill="#d8e8e0" stroke="#4a6a5a" stroke-width="1"><circle cx="-6" cy="-3" r="4"/><circle cx="2" cy="-6" r="4"/><circle cx="7" cy="1" r="4"/><circle cx="-2" cy="4" r="4"/><circle cx="-9" cy="5" r="3.4"/></g><g fill="#1a1a1a"><circle cx="-6" cy="-3" r="1.2"/><circle cx="2" cy="-6" r="1.2"/><circle cx="7" cy="1" r="1.2"/><circle cx="-2" cy="4" r="1.2"/><circle cx="-9" cy="5" r="1"/></g>`,
  37: `<path d="M-12 12V-12M12 12V-12M-12-12h24" stroke="#4f3a28" stroke-width="2.4"/><path d="M-10-8h20M-10-4h20M-10 0h20M-10 4h20" stroke="#c8b070" stroke-width="3"/>`,
  38: `<rect x="-17" y="-2" width="15" height="10" fill="#e8ecf4" stroke="#6a6e7c" stroke-width="1.4"/><rect x="1" y="-2" width="15" height="10" fill="#d8dce8" stroke="#6a6e7c" stroke-width="1.4"/><path d="M-6-4L0-15 6-4Z" fill="#f4f4fa" stroke="#8a8a9a" stroke-width="1.2"/>`,
  39: `<path d="M0-2C-6-14-16-10-14-2S-6 6 0 2C6 6 16 6 14-2S6-14 0-2Z" fill="#a89068" stroke="#3a2a14" stroke-width="1.4"/><path d="M0-6V8" stroke="#3a2a14" stroke-width="2.4"/><path d="M-1-6l-3-5M1-6l3-5" stroke="#3a2a14" stroke-width="1.2"/>`,
  40: `<path d="M-10 14Q-8 0-4-4H4Q8 0 10 14Z" fill="#2a3a4a" stroke="#0e1620" stroke-width="1.6"/><rect x="-5" y="-15" width="10" height="11" rx="1.5" fill="#0e1a14" stroke="#565e6e" stroke-width="1.8"/><path d="M0-6Q4-9 0-13Q-4-9 0-6Z" fill="#d8ffe0"/><path d="M-5-15l2-4 3 3 3-3 2 4" stroke="#ffd8f0" stroke-width="1.8" fill="none"/><path d="M-10 0l-5 6M10 0l5 6" stroke="#3a4a5a" stroke-width="2"/><rect x="-17" y="6" width="4" height="5" fill="#ffd8f0"/><rect x="13" y="6" width="4" height="5" fill="#d8ffe0"/>`,
  41: `<path d="M-17 12Q-14-8 0-8T17 12Z" fill="#6a5034" stroke="#2a1a0a" stroke-width="1.6"/><ellipse cy="5" rx="6" ry="4.5" fill="#0c0806"/><path d="M-10-6l-3-6M-4-8l-1-6M6-8l2-6" stroke="#4a3a30" stroke-width="2" stroke-linecap="round"/>`,
  42: `<path d="M0 14V0" stroke="#4a3a30" stroke-width="3.4"/><circle cy="-6" r="10" fill="#2f6a3c" stroke="#14301c" stroke-width="1.6"/><circle cx="-4" cy="-8" r="2.2" fill="#d8402a"/><circle cx="4" cy="-4" r="2.2" fill="#e8c040"/><circle cx="3" cy="-11" r="2.2" fill="#d8402a"/><path d="M-16 13h32" stroke="#2f6aa0" stroke-width="3"/>`,
  43: `<path d="M-16-2Q0-8 16-6" stroke="#4a3a30" stroke-width="2.6" fill="none"/><ellipse cx="0" cy="-10" rx="7" ry="4.6" fill="#2a8ad0" stroke="#0a3a6a" stroke-width="1.4"/><ellipse cx="0" cy="-7" rx="5" ry="2.4" fill="#e8803a"/><path d="M6-11h7" stroke="#1a1a1a" stroke-width="2" stroke-linecap="round"/><path d="M-16 12h32" stroke="#6ab0e0" stroke-width="2"/>`,
  44: `<ellipse cy="8" rx="16" ry="5" fill="#4f7a44" stroke="#1a2a12" stroke-width="1.6"/><path d="M-5 6V-4" stroke="#4a3a30" stroke-width="2"/><circle cx="-5" cy="-8" r="6" fill="#2e5a3c"/><rect x="2" y="-1" width="8" height="7" fill="#7a5a3a"/><path d="M1-1l5-5 5 5" fill="#a8945a"/>`,
  45: `<path d="M0-15l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#fff2b0"/><path d="M-16 12h32" stroke="#2a5a90" stroke-width="5"/><circle cx="-8" cy="12" r="1.4" fill="#e8f0ff"/><circle cx="6" cy="12" r="1.4" fill="#e8f0ff"/>`,
  // the wisps' heart
  46: `<path d="M0 0a3 3 0 0 1 6 0a6 6 0 0 1-12 0a9 9 0 0 1 18 0a12 12 0 0 1-24 0" stroke="#9a9cb0" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="3" cy="0" r="2" fill="#d8ffcf"/>`,
  47: `<g fill="#c8ffd8"><circle cx="0" cy="-12" r="2.6"/><circle cx="10" cy="-6" r="2.6" fill="#fff2b0"/><circle cx="10" cy="6" r="2.6"/><circle cx="0" cy="12" r="2.6" fill="#a8f0ff"/><circle cx="-10" cy="6" r="2.6"/><circle cx="-10" cy="-6" r="2.6" fill="#d0c8ff"/></g>`,
  48: `<path d="M-12 2Q-12 12 0 12Q12 12 12 2Z" fill="#5f8a4a" stroke="#1a2a12" stroke-width="1.6"/><path d="M-6 6v8M6 6v8" stroke="#4a3a30" stroke-width="2.4"/><circle cy="-3" r="5" fill="#c8ffd8"/><circle cx="-1.6" cy="-3.6" r="0.9" fill="#06281c"/><circle cx="1.6" cy="-3.6" r="0.9" fill="#06281c"/>`,
  49: `<ellipse cy="9" rx="15" ry="5" fill="#3a3024" stroke="#140c06" stroke-width="1.6"/><path d="M-3 8V-14M-3-6l-7-5M-3-10l6-4" stroke="#8a8a94" stroke-width="2.4" stroke-linecap="round"/><path d="M3-10v3" stroke="#2a2230" stroke-width="1.4"/><rect x="1" y="-7" width="5" height="6" rx="1" fill="#d8ffb0"/>`,
  50: `<path d="M0 14Q14 4 0-18Q-14 4 0 14Z" fill="#b8ffd0" stroke="#1c6a4a" stroke-width="1.6"/><circle cx="-3.5" cy="2" r="2" fill="#06281c"/><circle cx="3.5" cy="2" r="2" fill="#06281c"/><path d="M-3 8q3 2 6 0" stroke="#06281c" stroke-width="1.4" fill="none"/><g fill="#fff2b0"><circle cx="-16" cy="0" r="1.8"/><circle cx="16" cy="-2" r="1.8"/><circle cx="-11" cy="-12" r="1.6" fill="#a8f0ff"/><circle cx="11" cy="12" r="1.6" fill="#d0c8ff"/></g>`,
};

const stopsOn = (p) => STOPS.filter((S) => S.page === p);
const defs = (ground) => `<defs>
    <radialGradient id="fm-ground" cx=".46" cy=".55" r=".85"><stop offset="0" stop-color="${ground[0]}"/><stop offset=".6" stop-color="${ground[1]}"/><stop offset="1" stop-color="${ground[2]}"/></radialGradient>
    <radialGradient id="fm-glow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".8"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-wisp"><stop offset="0" stop-color="#9affc0" stop-opacity=".7"/><stop offset="1" stop-color="#9affc0" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-mist" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c8e0d8" stop-opacity=".22"/><stop offset="1" stop-color="#c8e0d8" stop-opacity="0"/></radialGradient>
    <radialGradient id="fm-hollow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8aff9a" stop-opacity=".32"/><stop offset=".6" stop-color="#3a8a5a" stop-opacity=".18"/><stop offset="1" stop-color="#3a8a5a" stop-opacity="0"/></radialGradient>
  </defs>`;
// the boardwalk: old planks on posts, the stretch into each stop marked in its part's colour
function boardwalk(pts, stops) {
  const path = road(pts);
  let s = `<path d="${path}" fill="none" stroke="#120c06" stroke-width="22" stroke-linecap="round" opacity=".85"/><path d="${path}" fill="none" stroke="#7a5a38" stroke-width="14" stroke-linecap="round"/><path d="${path}" fill="none" stroke="#2a1a0a" stroke-width="14" stroke-dasharray="1.6 7" opacity=".75"/>`;
  for (let i = 1; i < pts.length; i++) s += `<path d="${road([pts[i - 1], pts[i]])}" fill="none" stroke="${SECTIONS[stops[i].section].colour}" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round" opacity=".85"/>`;
  return { s, path };
}
// reeds and alders everywhere but on the way, the stops and the water
function growth(rnd, pts, n, keep) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const x = -60 + rnd() * 1560, y = -40 + rnd() * 720, r = 10 + rnd() * 12;
    if (near(x, y, pts, 62) || keep(x, y, r)) continue;
    let ok = true;
    for (let k = 0; k <= 60 && ok; k++) { const t = k / 60, a = Math.floor(t * (pts.length - 1)), b = Math.min(pts.length - 1, a + 1), u = t * (pts.length - 1) - a; if (Math.hypot(pts[a][0] + (pts[b][0] - pts[a][0]) * u - x, pts[a][1] + (pts[b][1] - pts[a][1]) * u - y) < r + 20) ok = false; }
    if (ok) out.push([x, y, r, rnd()]);
  }
  return out.sort((a, b) => a[1] - b[1]).map(([x, y, r, k]) => (k < 0.16 ? alder(x, y, r * 1.5, k < 0.08 ? "#1f4630" : "#26503a") : reeds(x, y, r, k))).join("");
}

// the marsh edge: the bog gate at the bottom left where the lane from the fields runs out; the reed beds, the
// boardwalk and the creek; the peat cuttings and the heron's pool; the ferry over the wide channel; the toads'
// hollow and the rush hut; the wisps' hollow in its ring of stones; the eel weir, the osier island, the stilt mill,
// the hummocks, and the fair at the top, where the way goes on into the fen
function drawEdge() {
  let q = 17;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const stops = stopsOn(0), pts = stops.map((t) => t.at), at = (n) => STOPS.find((S) => S.n === n).at;
  let s = defs(["#1a3a34", "#10261f", "#06120e"]);
  s += `<rect x="-900" y="-500" width="3240" height="1640" fill="#06120e"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#fm-ground)"/>`;
  // the fields behind the gate: a lane coming in from the left
  s += `<path d="M-40 620Q40 590 ${pts[0][0]} ${pts[0][1]}" fill="none" stroke="#5a4a30" stroke-width="10" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>`;
  for (let i = 0; i < 40; i++) { const x = rnd() * 90 - 20, y = 590 + rnd() * 60; s += `<path d="M${f0(x)} ${f0(y)}l2-6 2 6" stroke="#6a8a4a" stroke-width="1.4" fill="none" opacity=".6"/>`; }
  // the water: pools between the stops, the creek by 4, the wide channel the ferry crosses (6 to 7), the hollow's mere
  const pools = [[240, 600, 90, 34], [480, 420, 110, 46], [720, 430, 80, 38], [980, 430, 120, 40], [1260, 600, 120, 40], [1390, 300, 90, 60], [760, 225, 90, 34], [250, 230, 70, 30], [1010, 230, 90, 34], [500, 40, 120, 30], [1300, 140, 70, 40], [60, 400, 70, 50]];
  for (const [x, y, rx, ry] of pools) s += pool(x, y, rx, ry, x * 0.01);
  const creek = "M700 680C740 620 800 560 830 520S900 430 980 430";
  s += `<path d="${creek}" fill="none" stroke="#06120c" stroke-width="30" stroke-linecap="round"/><path d="${creek}" fill="none" stroke="#163a52" stroke-width="20" stroke-linecap="round"/><path d="${creek}" fill="none" stroke="#5a98c8" stroke-width="2" stroke-dasharray="14 22" opacity=".6"/>`;
  const [ax, ay] = at(6), [bx, by] = at(7);
  const chan = `M1480 ${ay - 160}C1300 ${ay - 120} 1240 ${by + 90} 1180 ${by + 60}S980 260 900 250`;
  s += `<path d="${chan}" fill="none" stroke="#06120c" stroke-width="62" stroke-linecap="round"/><path d="${chan}" fill="none" stroke="#173e58" stroke-width="50" stroke-linecap="round"/><path d="${chan}" fill="none" stroke="#5a98c8" stroke-width="2.4" stroke-dasharray="16 28" opacity=".6"/>`;
  // the ferry on its rope across the channel
  const fx = (ax + bx) / 2 + 30, fy = (ay + by) / 2 + 10;
  s += `<path d="M${ax - 40} ${ay - 60}L${bx + 60} ${by + 40}" stroke="#c8a878" stroke-width="1.6" opacity=".8"/><g transform="translate(${fx} ${fy}) rotate(-35)"><rect x="-26" y="-11" width="52" height="22" rx="7" fill="#5a3a20" stroke="#1a0e06" stroke-width="2.4"/><path d="M-18 0h36" stroke="#8a6440" stroke-width="2"/><circle cx="14" cy="-2" r="5" fill="#d8ff9a"/><circle cx="14" cy="-2" r="14" fill="url(#fm-wisp)"/></g>`;
  // the peat cuttings by 5: dark trenches in rows, and stacks of turf
  const [px, py] = at(5);
  for (let i = 0; i < 4; i++) s += `<rect x="${px - 120 + i * 26}" y="${py - 90}" width="14" height="52" fill="#1a0e08" stroke="#3a2414" stroke-width="2"/>`;
  for (const [dx, dy] of [[70, -70], [96, -58], [82, -44]]) s += `<rect x="${px + dx}" y="${py + dy}" width="18" height="11" fill="#4a3020" stroke="#1a0e08" stroke-width="1.6"/>`;
  // the wisps' hollow (10): a ring of standing stones round a mere, and the green light in it
  const [hx, hy] = at(10);
  s += `<ellipse cx="${hx}" cy="${hy}" rx="150" ry="100" fill="url(#fm-hollow)"/>`;
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2 + 0.2; s += `<ellipse cx="${f0(hx + Math.cos(a) * 108)}" cy="${f0(hy + Math.sin(a) * 70)}" rx="6" ry="9" fill="#7a8a84" stroke="#1a2420" stroke-width="1.6"/>`; }
  // the stilt mill (13), the fair's lights (15), the hut's lamp (9)
  const [mx, my] = at(13), [ex, ey] = at(15), [ux, uy] = at(9);
  s += `<g transform="translate(${mx + 70} ${my - 40})"><path d="M-8 30L0-6 8 30" stroke="#5a3a20" stroke-width="3" fill="none"/><path d="M0-6L-22-14M0-6L20-18M0-6L-4 16M0-6L6-28" stroke="#c8b880" stroke-width="5" stroke-linecap="round"/><circle cy="-6" r="4" fill="#3a2412"/></g>`;
  for (let i = 0; i < 9; i++) { const t = i / 8; s += `<circle cx="${f0(ex - 90 + t * 180)}" cy="${f0(ey - 62 + Math.sin(t * Math.PI) * 18)}" r="3.2" fill="${["#ffd27a", "#d8ffb0", "#ff9ac0"][i % 3]}"/>`; }
  s += `<path d="M${ex - 90} ${ey - 62}Q${ex} ${ey - 30} ${ex + 90} ${ey - 62}" stroke="#3a2a1a" stroke-width="1.2" fill="none"/><circle cx="${ux + 34}" cy="${uy - 34}" r="16" fill="url(#fm-glow)"/>`;
  // mist lying over the water
  for (const [x, y, rx, ry] of [[600, 470, 220, 70], [1150, 260, 240, 80], [300, 160, 200, 60], [1300, 560, 160, 60]]) s += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#fm-mist)"/>`;
  // reeds and alders
  const keep = (x, y, r) => pools.some(([px2, py2, rx, ry]) => ((x - px2) / (rx + r)) ** 2 + ((y - py2) / (ry + r)) ** 2 < 1) || Math.hypot(x - hx, y - hy) < 120 || (x < 40 && y > 560) || Math.hypot(x - fx, y - fy) < 50;
  s += growth(rnd, pts, 700, keep);
  // the boardwalk, and on past the fair into the fen (the second page)
  const B = boardwalk(pts, stops);
  s += B.s;
  s += `<path d="M${ex + 30} ${ey - 10}Q1260 90 1300 70T1480 40" fill="none" stroke="#7a5a38" stroke-width="8" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>` + signpost(1290, 116, "Deep Fen");
  // the wisps over the water, and the fireflies
  for (let i = 0; i < 22; i++) { const [x, y, rx, ry] = pools[i % pools.length]; s += wisp(x + (rnd() - 0.5) * rx, y + (rnd() - 0.5) * ry - 8, 2.4 + rnd() * 1.6, 0.5 + rnd() * 0.5); }
  for (let i = 0; i < 40; i++) s += `<circle cx="${f0(rnd() * W)}" cy="${f0(rnd() * H)}" r="${f1(1 + rnd() * 1.4)}" fill="#fff3a0" opacity="${(0.25 + rnd() * 0.45).toFixed(2)}"/>`;
  return { s, path: B.path, pts, stops };
}


// a mere: a big sheet of dark water of a lumpy outline, its moonlit ripples
const meres = (list, q) => list.map(([x, y, rx, ry]) => pool(x, y, rx, ry, q + x * 0.01)).join("");
const glowAt = (x, y, r, id = "fm-wisp", o = 0.8) => `<circle cx="${f0(x)}" cy="${f0(y)}" r="${f0(r)}" fill="url(#${id})" opacity="${o}"/>`;
const stopAt = (n) => STOPS.find((S) => S.n === n).at;
const sprinkle = (rnd, waters, n) => { let s = ""; for (let i = 0; i < n; i++) { const [x, y, rx, ry] = waters[i % waters.length]; s += wisp(x + (rnd() - 0.5) * rx, y + (rnd() - 0.5) * ry - 8, 2.4 + rnd() * 1.6, 0.5 + rnd() * 0.5); } return s; };
const fireflies = (rnd, n) => { let s = ""; for (let i = 0; i < n; i++) s += `<circle cx="${f0(rnd() * W)}" cy="${f0(rnd() * H)}" r="${f1(1 + rnd() * 1.4)}" fill="#fff3a0" opacity="${(0.25 + rnd() * 0.45).toFixed(2)}"/>`; return s; };
const inWater = (waters) => (x, y, r) => waters.some(([px, py, rx, ry]) => ((x - px) / (rx + r)) ** 2 + ((y - py) / (ry + r)) ** 2 < 1);

// the deep fen: in from the fair at the top left, the sunken chapel; the black oak, the mist on the pools, the
// cranberry beds and the wax mere where the Fen Candle burns; down by the decoy pond to the smokehouse, the quaking
// bog, the fowler's hide and the old sluice; the bittern's reeds, the log bridge, the hag stones, the buoys on the
// channel, and the drowned mill at the bottom right, where the way goes on into the drowned country
function drawFen() {
  let q = 23;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const stops = stopsOn(1), pts = stops.map((t) => t.at), at = stopAt;
  let s = defs(["#16342c", "#0e241c", "#05100c"]);
  s += `<rect x="-900" y="-500" width="3240" height="1640" fill="#05100c"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#fm-ground)"/>`;
  const [cx, cy] = at(16), [wx, wy] = at(20), [mx, my] = at(30);
  const waters = [[cx + 30, cy + 95, 70, 36], [wx - 20, wy + 105, 130, 50], [250, 250, 90, 40], [740, 250, 110, 44], [1000, 260, 80, 36], [470, 430, 90, 40], [980, 440, 110, 40], [230, 610, 110, 34], [720, 620, 120, 30], [1330, 600, 90, 50], [1360, 150, 70, 50]];
  s += meres(waters, 1);
  // the channel the buoys ride on, running down to the mill race
  const chan = `M600 680C700 640 820 610 900 600S1060 560 1120 500S1260 420 1480 440`;
  s += `<path d="${chan}" fill="none" stroke="#06120c" stroke-width="44" stroke-linecap="round"/><path d="${chan}" fill="none" stroke="#173e58" stroke-width="32" stroke-linecap="round"/><path d="${chan}" fill="none" stroke="#5a98c8" stroke-width="2.2" stroke-dasharray="16 26" opacity=".6"/>`;
  // what stands by the stops: the chapel's yard stones, the wax mere's candles, cranberry squares, the hag stones, buoys, the mill's wheel
  for (let i = 0; i < 7; i++) s += `<rect x="${f0(cx - 70 + i * 22)}" y="${f0(cy + 52 + (i % 2) * 8)}" width="7" height="11" rx="2" fill="#7a7e8c" stroke="#1a1e24" stroke-width="1.4" transform="rotate(${(i % 3) * 8 - 8} ${f0(cx - 66 + i * 22)} ${f0(cy + 58)})"/>`;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, x = wx - 20 + Math.cos(a) * 140, y = wy + 105 + Math.sin(a) * 58; s += `<rect x="${f0(x - 3)}" y="${f0(y - 8)}" width="6" height="10" rx="1.5" fill="#f2ead2"/><circle cx="${f0(x)}" cy="${f0(y - 11)}" r="3" fill="#ffe6a0"/>` + glowAt(x, y - 11, 12, "fm-glow", 0.6); }
  const [rx_, ry_] = at(19);
  for (let k = 0; k < 3; k++) s += `<rect x="${rx_ - 70 + k * 48}" y="${ry_ + 58}" width="40" height="30" fill="#3a1828" stroke="#5a8a4a" stroke-width="3"/>` + Array.from({ length: 8 }, () => `<circle cx="${f0(rx_ - 64 + k * 48 + rnd() * 30)}" cy="${f0(ry_ + 62 + rnd() * 22)}" r="2" fill="#e84a5a"/>`).join("");
  const [hx, hy] = at(28);
  for (let i = 0; i < 4; i++) s += `<rect x="${hx + 50 + i * 20}" y="${hy - 70 + (i % 2) * 10}" width="13" height="30" rx="3" fill="#7a7e8c" stroke="#1a1e24" stroke-width="1.6"/><circle cx="${hx + 56.5 + i * 20}" cy="${hy - 58 + (i % 2) * 10}" r="3" fill="#14121e"/>`;
  for (const [x, y] of [[760, 625], [930, 590], [1040, 545]]) s += `<path d="M${x - 7} ${y + 6}L${x} ${y - 6}L${x + 7} ${y + 6}Z" fill="#c8415a"/><circle cx="${x}" cy="${y - 10}" r="3" fill="#ffe6a0"/>` + glowAt(x, y - 10, 12, "fm-glow", 0.6);
  s += `<g transform="translate(${mx + 80} ${my - 50})"><circle r="26" fill="none" stroke="#6a4a2e" stroke-width="5"/><path d="M0-26V26M-26 0H26M-18-18L18 18M18-18L-18 18" stroke="#5a3e26" stroke-width="3"/></g>`;
  // mist over the pools by 18
  const [px, py] = at(18);
  for (const [dx, dy, r] of [[-60, 70, 90], [70, 80, 110], [0, -60, 80]]) s += `<ellipse cx="${px + dx}" cy="${py + dy}" rx="${r}" ry="${r * 0.35}" fill="url(#fm-mist)"/>`;
  for (const [x, y, rx, ry] of [[600, 470, 220, 70], [1150, 300, 220, 80], [300, 160, 200, 60]]) s += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#fm-mist)"/>`;
  const keep = (x, y, r) => inWater(waters)(x, y, r) || (x > 640 && y > 560 && y < 700 && x < 1300 && Math.abs(y - (640 - (x - 600) * 0.2)) < 40);
  s += growth(rnd, pts, 700, keep);
  const B = boardwalk(pts, stops);
  s += B.s;
  // in from the fair (back), and on into the drowned country
  s += `<path d="M-40 90Q40 120 ${pts[0][0]} ${pts[0][1]}" fill="none" stroke="#7a5a38" stroke-width="8" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>` + signpost(40, 250, "Marsh Edge", true);
  s += `<path d="M${mx + 30} ${my + 20}Q1300 560 1340 600T1480 660" fill="none" stroke="#7a5a38" stroke-width="8" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>` + signpost(1280, 640, "Drowned Country");
  s += sprinkle(rnd, waters, 24) + fireflies(rnd, 36);
  return { s, path: B.path, pts, stops };
}

// the drowned country: along the bottom from the fen, past the drowned village and the bell in the mere, the glowworms'
// grotto, the peat barge and the lychgate; up by the frogspawn and the rush weavers; back along the top by the salt
// pans and the moth fen to the Lantern Queen's court; down by the otters and the flooded orchard, and in along the
// middle, the kingfishers' bank, the floating island, to the starlit mere, where the way goes on to the wisps' heart
function drawDrowned() {
  let q = 37;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const stops = stopsOn(2), pts = stops.map((t) => t.at), at = stopAt;
  let s = defs(["#14304a", "#0c2032", "#050e18"]);
  s += `<rect x="-900" y="-500" width="3240" height="1640" fill="#050e18"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#fm-ground)"/>`;
  const waters = [[250, 440, 140, 50], [740, 440, 180, 56], [1150, 330, 120, 70], [480, 245, 110, 40], [960, 260, 90, 40], [80, 120, 90, 50], [1380, 560, 70, 40], [600, 640, 150, 30], [1050, 640, 120, 30]];
  s += meres(waters, 2);
  // the drowned village's roofs in the water by 31, the bell by 32, the salt pans by 38, the starlit mere's stars by 45
  const [vx, vy] = at(31);
  for (let i = 0; i < 4; i++) s += `<path d="M${vx + 40 + i * 26} ${vy - 70}l11-14 11 14Z" fill="#4a3a50" stroke="#1a1020" stroke-width="1.6"/>`;
  s += `<path d="M${vx + 30} ${vy - 68}h120" stroke="#2f6aa0" stroke-width="4"/>`;
  const [bx, by] = at(32);
  s += `<g transform="translate(${bx + 70} ${by - 60})"><path d="M-14 16V-14M14 16V-14M-16-14h32" stroke="#4a3a30" stroke-width="3"/><path d="M-7 8Q-7-6 0-7Q7-6 7 8Z" fill="#c8a040"/></g>`;
  const [sx, sy] = at(38);
  for (let k = 0; k < 4; k++) s += `<rect x="${sx - 60 + k * 32}" y="${sy + 56}" width="28" height="18" fill="#e8ecf4" stroke="#6a6e7c" stroke-width="1.4"/>`;
  s += `<path d="M${sx + 80} ${sy + 74}l14-26 14 26Z" fill="#f4f4fa" stroke="#8a8a9a" stroke-width="1.2"/>`;
  const [qx, qy] = at(40);
  s += glowAt(qx, qy, 150, "fm-hollow", 1);
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI, x = qx + Math.cos(a) * 120, y = qy + 20 + Math.sin(a) * -60; s += `<path d="M${f0(x)} ${f0(y + 14)}v-14" stroke="#2a1a10" stroke-width="2"/><rect x="${f0(x - 4)}" y="${f0(y - 10)}" width="8" height="9" rx="1.5" fill="${["#ffd8f0", "#d8ffe0", "#fff2b0"][i % 3]}"/>` + glowAt(x, y - 6, 12, "fm-glow", 0.5); }
  const [tx, ty] = at(45);
  for (let i = 0; i < 26; i++) s += `<circle cx="${f0(tx + 140 + (rnd() - 0.5) * 220)}" cy="${f0(ty + (rnd() - 0.5) * 110)}" r="${f1(1 + rnd() * 1.2)}" fill="#e8f0ff" opacity=".85"/>`;
  s += `<ellipse cx="${tx + 140}" cy="${ty}" rx="130" ry="60" fill="#1a3a64" opacity=".55"/>`;
  for (const [x, y, rx, ry] of [[700, 450, 260, 80], [250, 300, 180, 60], [1150, 200, 200, 70]]) s += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#fm-mist)"/>`;
  const keep = (x, y, r) => inWater(waters)(x, y, r) || Math.hypot(x - qx, y - qy) < 110 || Math.hypot(x - tx - 140, y - ty) < 130;
  s += growth(rnd, pts, 620, keep);
  const B = boardwalk(pts, stops);
  s += B.s;
  s += `<path d="M-40 640Q60 610 ${pts[0][0]} ${pts[0][1]}" fill="none" stroke="#7a5a38" stroke-width="8" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>` + signpost(30, 470, "Deep Fen", true);
  const [ex, ey] = at(45);
  // on by stepping stones over the mere toward the heart
  s += `<path d="M${ex + 34} ${ey - 6}Q1000 330 1070 330" fill="none" stroke="#7a5a38" stroke-width="8" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>` + [0, 1, 2, 3].map((i) => `<ellipse cx="${1090 + i * 22}" cy="${328 - i * 6}" rx="7" ry="4.5" fill="#6a6e7c" stroke="#1a1e24" stroke-width="1.4"/>`).join("") + signpost(1010, 300, "Wisps' Heart");
  s += sprinkle(rnd, waters, 26) + fireflies(rnd, 30);
  return { s, path: B.path, pts, stops };
}

// the wisps' heart: one great black mere, the spiral causeway winding in from the drowned country over it, the ring
// of lights, the wisps' nursery, the last island; and at the middle the heart of all the lights
function drawHeart() {
  let q = 53;
  const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647);
  const stops = stopsOn(3), pts = stops.map((t) => t.at), at = stopAt;
  let s = defs(["#123a36", "#0a221e", "#030c0a"]);
  s += `<rect x="-900" y="-500" width="3240" height="1640" fill="#030c0a"/><rect x="-200" y="-200" width="1840" height="1040" fill="url(#fm-ground)"/>`;
  const [hx, hy] = at(50);
  // the great mere, and the heart's light over it
  let d = "";
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, w = 1 + Math.sin(a * 3) * 0.06 + Math.sin(a * 5 + 1) * 0.04; d += `${i ? "L" : "M"}${f1(hx + Math.cos(a) * 560 * w)} ${f1(hy + 30 + Math.sin(a) * 230 * w)}`; }
  s += `<path d="${d}Z" fill="#081a26" stroke="#04100c" stroke-width="10"/><path d="${d}Z" fill="#0e2a3c" transform="translate(${f1(hx * 0.08)} ${f1((hy + 30) * 0.08)}) scale(.92)"/>`;
  s += glowAt(hx, hy, 260, "fm-hollow", 1) + glowAt(hx, hy, 140, "fm-wisp", 0.9);
  // the spiral of stones out over the water, winding in
  for (let i = 0; i < 90; i++) { const a = i * 0.21, r = 420 - i * 4.3, x = hx + Math.cos(a) * r * 1.15, y = hy + 20 + Math.sin(a) * r * 0.48; s += `<ellipse cx="${f0(x)}" cy="${f0(y)}" rx="6" ry="4" fill="#5a5e6a" stroke="#1a1e24" stroke-width="1.2"/>`; if (i % 6 === 0) s += wisp(x, y - 10, 2.6, 0.9); }
  // the ring of lights by 47, the nursery's cradles by 48, the last island by 49
  const [rx, ry] = at(47);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; s += wisp(rx + 10 + Math.cos(a) * 60, ry - 80 + Math.sin(a) * 22, 3, 0.95); }
  const [nx, ny] = at(48);
  for (let i = 0; i < 5; i++) s += `<path d="M${nx + 50 + i * 24} ${ny + 50}q10 10 20 0Z" fill="#5f8a4a" stroke="#1a2a12" stroke-width="1.2"/>` + wisp(nx + 60 + i * 24, ny + 50, 2.2, 0.9);
  const [lx, ly] = at(49);
  s += `<ellipse cx="${lx + 80}" cy="${ly - 50}" rx="50" ry="18" fill="#3a3024" stroke="#140c06" stroke-width="2"/><path d="M${lx + 80} ${ly - 52}v-40M${lx + 80} ${ly - 80}l-12-8M${lx + 80} ${ly - 70}l12-8" stroke="#8a8a94" stroke-width="3" stroke-linecap="round"/>`;
  for (let i = 0; i < 40; i++) { const a = rnd() * Math.PI * 2, r = 60 + rnd() * 200; s += wisp(hx + Math.cos(a) * r * 1.6, hy + Math.sin(a) * r * 0.6, 2 + rnd() * 2, 0.4 + rnd() * 0.6); }
  const keep = (x, y, r) => ((x - hx) / 580) ** 2 + ((y - hy - 30) / 250) ** 2 < 1;
  s += growth(rnd, pts, 520, keep);
  const B = boardwalk(pts, stops);
  s += B.s;
  s += `<path d="M-40 600Q60 560 ${pts[0][0]} ${pts[0][1]}" fill="none" stroke="#7a5a38" stroke-width="8" stroke-linecap="round" stroke-dasharray="3 10" opacity=".8"/>` + signpost(30, 430, "Drowned Country", true);
  s += fireflies(rnd, 50);
  return { s, path: B.path, pts, stops };
}

const PAGES_DRAWN = [drawEdge, drawFen, drawDrowned, drawHeart];
// the marsh's book (piece-map.js)
export const MARSH = { id: "marsh", word: "Marsh map", STOPS, SECTIONS, PAGES, pageOfStop, MARK, draw: (p) => (PAGES_DRAWN[p] || drawEdge)(), legendFill: "#06140ecc" };
export const createMarshMap = (X) => createPieceMap(X, MARSH);
