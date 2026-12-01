// ART 1, VIENNA BY NIGHT: the main menu's own look (piano-game's
// vienna-menu-scene.js and its buildings, copied and adapted), darker, with
// figures big enough to fight.
import { KIND, WIZ, TAU, PI, clamp, lerp, smooth, maker, flick, canvas, glowSprite, softSprite, rgba, mix, Bits, hash, outBack, propsOf, lampsBetween } from "./kit.js";
import { Pen } from "./vec.js";
import { wizard, figure } from "./night-figures.js";

const RGB = { warm: "255,207,122", gold: "255,215,94", cyan: "52,211,255", cyan2: "155,234,255", violet: "195,166,255", rose: "255,156,192", red: "255,107,129", green: "164,221,85", white: "255,250,235", amber: "255,170,48", fire: "255,120,40", moon: "255,240,190", teal: "143,230,220" };
const WALL = "#10152e", WALL2 = "#161d3e", EDGE = "#232c58";
const V = (s) => s.replaceAll("var(--v-edge)", EDGE).replaceAll("var(--v-wall2)", WALL2).replaceAll("var(--v-wall)", WALL).replaceAll("var(--v-cyan2)", "#9beaff").replaceAll("var(--v-cyan)", "#34d3ff").replaceAll("var(--v-gold)", "#ffd75e").replaceAll("var(--v-warm)", "#ffcf7a").replaceAll("var(--v-violet)", "#c3a6ff").replaceAll("var(--v-red)", "#ff6b81");

// the menu's buildings (vienna-menu.js), as they are there
const BUILD = {
  gate: [160, 300, `<rect x="8" y="70" width="46" height="230" fill="var(--v-wall2)"/><rect x="106" y="70" width="46" height="230" fill="var(--v-wall2)"/>
    <path d="M8 70h46v-12h-8v8h-7v-8h-8v8h-7v-8h-8v8h-8z" fill="var(--v-edge)"/><path d="M106 70h46v-12h-8v8h-7v-8h-8v8h-7v-8h-8v8h-8z" fill="var(--v-edge)"/>
    <rect x="40" y="120" width="80" height="180" fill="var(--v-wall)"/>
    <path d="M52 300v-96a28 28 0 0 1 56 0v96z" fill="#2a1f08"/>
    <path d="M56 300v-94a24 24 0 0 1 48 0v94z" fill="var(--v-gold)" opacity=".6"/>
    <g stroke="#2a1f08" stroke-width="2.4" opacity=".85"><path d="M64 188v112M72 183v117M80 181v119M88 183v117M96 188v112M56 206h48M56 226h48M56 246h48M56 266h48M56 286h48"/></g>
    <rect x="24" y="110" width="12" height="20" rx="6" fill="var(--v-warm)" opacity=".6"/><rect x="124" y="110" width="12" height="20" rx="6" fill="var(--v-warm)" opacity=".6"/>
    <path d="M31 58V30" stroke="var(--v-edge)" stroke-width="2"/><path d="M32 31l16 5-16 6z" fill="#8a6a20"/>`],
  cons: [200, 270, `<path d="M6 96L100 40l94 56z" fill="var(--v-edge)"/><path d="M26 92L100 50l74 42z" fill="var(--v-wall2)"/>
    <circle cx="100" cy="76" r="10" fill="none" stroke="var(--v-cyan2)" stroke-width="2" opacity=".6"/>
    <rect x="10" y="96" width="180" height="16" fill="var(--v-edge)"/><rect x="14" y="112" width="172" height="140" fill="var(--v-wall)"/>
    <g fill="var(--v-wall2)"><rect x="20" y="112" width="12" height="140"/><rect x="58" y="112" width="12" height="140"/><rect x="94" y="112" width="12" height="140"/><rect x="130" y="112" width="12" height="140"/><rect x="168" y="112" width="12" height="140"/></g>
    <g fill="var(--v-cyan2)" opacity=".4"><rect x="38" y="126" width="14" height="34" rx="7"/><rect x="112" y="126" width="14" height="34" rx="7"/><rect x="148" y="180" width="14" height="30" rx="2"/></g>
    <g fill="#0b1027"><rect x="74" y="126" width="14" height="34" rx="7"/><rect x="148" y="126" width="14" height="34" rx="7"/><rect x="38" y="180" width="14" height="30" rx="2"/></g>
    <rect x="80" y="196" width="40" height="56" rx="20" fill="#0d2330"/><rect x="85" y="201" width="30" height="51" rx="15" fill="var(--v-cyan)" opacity=".28"/>
    <rect x="4" y="252" width="192" height="8" fill="var(--v-edge)"/><rect x="0" y="260" width="200" height="10" fill="var(--v-wall2)"/>`],
  wheel: [200, 300, `<g stroke="var(--v-edge)" stroke-width="5" fill="none"><path d="M100 120L40 296M100 120l60 176"/></g>
    <rect x="62" y="248" width="76" height="52" fill="var(--v-wall2)"/><path d="M56 248h88l-8-14H64z" fill="var(--v-edge)"/>
    <rect x="74" y="260" width="52" height="22" rx="3" fill="var(--v-violet)" opacity=".38"/>`],
  hall: [360, 440, `<g fill="var(--v-edge)"><rect x="40" y="58" width="14" height="22"/><rect x="306" y="58" width="14" height="22"/><circle cx="47" cy="52" r="7"/><circle cx="313" cy="52" r="7"/>
      <rect x="120" y="46" width="12" height="20"/><rect x="228" y="46" width="12" height="20"/><circle cx="126" cy="41" r="6"/><circle cx="234" cy="41" r="6"/></g>
    <path d="M110 68L180 22l70 46z" fill="var(--v-edge)"/><path d="M130 66l50-32 50 32z" fill="var(--v-wall2)"/>
    <circle cx="180" cy="52" r="8" fill="none" stroke="var(--v-gold)" stroke-width="2" opacity=".6"/>
    <rect x="20" y="78" width="320" height="16" fill="var(--v-edge)"/><g fill="#cfd6ff" opacity=".16"><rect x="24" y="94" width="312" height="3"/></g>
    <rect x="20" y="94" width="320" height="346" fill="var(--v-wall)"/><rect x="100" y="94" width="160" height="346" fill="var(--v-wall2)"/>
    <g fill="#0b1027"><path d="M74 180v-52a12 12 0 0 1 24 0v52z"/><path d="M262 180v-52a12 12 0 0 1 24 0v52z"/><path d="M118 176v-56a14 14 0 0 1 28 0v56z"/><path d="M214 176v-56a14 14 0 0 1 28 0v56z"/><rect x="74" y="320" width="24" height="44" rx="2"/><rect x="262" y="320" width="24" height="44" rx="2"/></g>
    <g fill="var(--v-warm)" opacity=".55"><path d="M38 180v-52a12 12 0 0 1 24 0v52z"/><path d="M298 180v-52a12 12 0 0 1 24 0v52z"/><path d="M166 176v-56a14 14 0 0 1 28 0v56z"/><rect x="38" y="320" width="24" height="44" rx="2"/><rect x="298" y="320" width="24" height="44" rx="2"/></g>
    <rect x="112" y="206" width="136" height="54" rx="6" fill="#0a0d20" stroke="#34d3ff" stroke-opacity=".5" stroke-width="3"/>
    <g fill="var(--v-edge)"><rect x="104" y="300" width="10" height="140"/><rect x="246" y="300" width="10" height="140"/><rect x="146" y="300" width="10" height="140"/><rect x="204" y="300" width="10" height="140"/></g>
    <path d="M156 440v-74a24 24 0 0 1 48 0v74z" fill="#2a1f08"/><path d="M160 440v-72a20 20 0 0 1 40 0v72z" fill="var(--v-warm)" opacity=".55"/>
    <path d="M118 440v-58a14 14 0 0 1 28 0v58zM214 440v-58a14 14 0 0 1 28 0v58z" fill="#2a1f08"/><path d="M121 440v-56a11 11 0 0 1 22 0v56zM217 440v-56a11 11 0 0 1 22 0v56z" fill="var(--v-warm)" opacity=".4"/>`],
  arena: [200, 300, `<path d="M100 16v18" stroke="var(--v-edge)" stroke-width="3"/><rect x="88" y="34" width="24" height="20" fill="var(--v-edge)"/>
    <path d="M40 120a60 66 0 0 1 120 0z" fill="var(--v-wall2)"/><g stroke="var(--v-edge)" stroke-width="2" fill="none"><path d="M100 54v66M70 64q-12 26-14 56M130 64q12 26 14 56"/></g>
    <rect x="34" y="118" width="132" height="12" fill="var(--v-edge)"/><rect x="10" y="130" width="180" height="170" fill="var(--v-wall)"/>
    <g fill="var(--v-red)" opacity=".35"><path d="M30 200v-40a10 10 0 0 1 20 0v40z"/><path d="M150 200v-40a10 10 0 0 1 20 0v40z"/></g>
    <g fill="var(--v-warm)" opacity=".5"><path d="M72 196v-46a10 10 0 0 1 20 0v46z"/></g><g fill="#0b1027"><path d="M108 196v-46a10 10 0 0 1 20 0v46z"/></g>
    <path d="M30 140h-4v54h4zM174 140h-4v54h4z" fill="var(--v-edge)"/><path d="M24 218h26v52l-13-9-13 9zM150 218h26v52l-13-9-13 9z" fill="#5a1f33"/>
    <path d="M76 300v-54a24 24 0 0 1 48 0v54z" fill="#2a1f08"/><path d="M80 300v-52a20 20 0 0 1 40 0v52z" fill="var(--v-warm)" opacity=".42"/>`],
  comp: [120, 340, `<rect x="84" y="24" width="14" height="40" fill="var(--v-edge)"/><path d="M4 90L60 20l56 70z" fill="var(--v-edge)"/>
    <rect x="50" y="54" width="20" height="24" rx="10" fill="var(--v-gold)" opacity=".75"/><rect x="8" y="90" width="104" height="250" fill="var(--v-wall2)"/>
    <g fill="#0b1027"><rect x="22" y="110" width="22" height="34"/><rect x="76" y="110" width="22" height="34"/><rect x="22" y="170" width="22" height="34"/><rect x="76" y="230" width="22" height="34"/></g>
    <g fill="var(--v-warm)" opacity=".5"><rect x="76" y="170" width="22" height="34"/></g><rect x="22" y="230" width="22" height="34" fill="#0b1027"/><path d="M40 340v-46a20 20 0 0 1 40 0v46z" fill="#0b1027"/>`],
  cafe: [190, 250, `<path d="M8 62L30 22h130l22 40z" fill="var(--v-edge)"/><rect x="12" y="62" width="166" height="188" fill="var(--v-wall)"/>
    <g fill="var(--v-warm)" opacity=".4"><rect x="26" y="78" width="26" height="30" rx="2"/><rect x="138" y="78" width="26" height="30" rx="2"/></g><rect x="82" y="78" width="26" height="30" rx="2" fill="#0b1027"/>
    <path d="M6 128h178l-10 26H16z" fill="#541c30"/><g fill="#b7a0a8" opacity=".7"><path d="M24 128h14l-3 26H22zM58 128h14l-2 26H56zM92 128h14l-1 26H91zM126 128h14v26h-14zM160 128h14l1 26h-13z"/></g>
    <rect x="22" y="160" width="146" height="70" rx="3" fill="var(--v-warm)" opacity=".55"/><g fill="#2a1a12"><path d="M50 230v-22a9 9 0 1 1 16 0v22zM118 230v-18a8 8 0 1 1 15 0v18zM84 230v-14h18v14z"/></g><rect x="10" y="230" width="170" height="20" fill="var(--v-wall2)"/>`],
  column: [92, 200, `<path d="M14 34a32 10 0 0 1 64 0z" fill="var(--v-edge)"/><path d="M46 6v14" stroke="var(--v-edge)" stroke-width="3"/><circle cx="46" cy="6" r="4" fill="var(--v-edge)"/>
    <rect x="8" y="30" width="76" height="8" rx="3" fill="var(--v-edge)"/><rect x="12" y="38" width="68" height="146" fill="#2c2844"/><rect x="22" y="54" width="46" height="62" fill="#b9ad8c"/><path d="M28 64h34M28 74h34M28 84h24" stroke="#4a3f2a" stroke-width="3"/><rect x="26" y="124" width="22" height="46" fill="#5c2438"/><rect x="50" y="122" width="24" height="40" fill="#27486a"/><rect x="8" y="184" width="76" height="16" rx="3" fill="var(--v-edge)"/>`],
  heuriger: [300, 210, `<path d="M0 96L40 34h220l40 62z" fill="#1d2550"/><path d="M14 92L48 42h204l34 50z" fill="#171e42"/><rect x="60" y="14" width="18" height="36" fill="#1d2550"/>
    <rect x="18" y="96" width="264" height="114" fill="${WALL2}"/><rect x="18" y="96" width="264" height="10" fill="#1d2550"/>
    <g fill="var(--v-warm)" opacity=".62"><rect x="40" y="124" width="34" height="40" rx="3"/><rect x="92" y="124" width="34" height="40" rx="3"/><rect x="222" y="124" width="34" height="40" rx="3"/></g><g stroke="#171e42" stroke-width="3"><path d="M57 124v40M40 144h34M109 124v40M92 144h34M239 124v40M222 144h34"/></g>
    <path d="M152 210v-58a22 22 0 0 1 44 0v58z" fill="#2a1f08"/><path d="M157 210v-56a17 17 0 0 1 34 0v56z" fill="var(--v-warm)" opacity=".5"/>
    <path d="M206 108h30" stroke="#3a3f6b" stroke-width="4"/><circle cx="234" cy="116" r="10" fill="#2f5a33"/>`],
};
const FAR = "M0 420V300h60v-30h50v20h40v-40h70v50h30v-90h20v-30h6v30h20v90h40v-60a70 70 0 0 1 120 0v-20h10v-80h18v80h10v20v80h40v-50h60v30h50v-60h40v60h40v-20h50v-40h40v40h20l45-45 45 45v-10h14l18-200 18 200h14v10l40-40 40 40v40h50v-30h60v50h40v-70h30l30-30 30 30v70h50v-40h60v60h40v220z";

export async function create({ cfg }) {
  const G = {}, SOFT = softSprite("255,255,255");
  for (const [k, v] of Object.entries(RGB)) G[k] = glowSprite(v);
  const pool = {}; for (const k of ["warm", "gold", "cyan", "fire", "teal"]) pool[k] = softSprite(RGB[k], 128, [[0, 0.7], [0.45, 0.28], [1, 0]]);
  const imgs = {};
  await Promise.all(Object.entries(BUILD).map(([k, [w, h, svg]]) => new Promise((res, rej) => {
    const im = new Image(); im.onload = res; im.onerror = rej; im.width = w * 2; im.height = h * 2;
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${V(svg)}</svg>`);
    imgs[k] = im;
  })));
  const pen = new Pen();
  const sparks = new Bits(460), smokes = new Bits(80), trails = new Bits(300), chaff = new Bits(160), rings = new Bits(12);
  let view = null, place = "street", baked = null, bakeKey = "", clouds = [];
  const add = (c) => { c.globalCompositeOperation = "lighter"; }, over = (c) => { c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; };
  function glow(c, k, x, y, r, a) { if (a <= 0.004) return; c.globalAlpha = Math.min(1, a); c.drawImage(G[k], x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 7; i++) clouds.push({ u: i / 7 + hash(i) * 0.1, y: 0.06 + hash(i + 9) * 0.34, s: 0.8 + hash(i + 3) * 0.8, v: 3 + hash(i + 5) * 5, a: 0.5 + hash(i + 7) * 0.45, k: i % 4 });
  const CLOUD = [0, 1, 2, 3].map((n) => {
    const q = maker(50 + n), c = canvas(460, 130), x = c.getContext("2d");
    for (let i = 0; i < 18; i++) { const u = i / 17, px = 60 + u * 340, py = 72 - Math.sin(u * PI) * q() * 26 + q() * 12 - 6, r = (24 + q() * 30) * (0.5 + Math.sin(u * PI) * 0.6), g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, "rgba(92,104,172,.2)"); g.addColorStop(1, "rgba(70,82,150,0)"); x.fillStyle = g; x.save(); x.translate(0, py * 0.45); x.scale(1, 0.55); x.fillRect(px - r, py - r, r * 2, r * 2); x.restore(); }
    return c;
  });

  /* ------------------------------------------------------------- the baking -- */
  // strips as wide as they repeat; drawn at the pace of their depth
  function bake() {
    const key = `${place}|${Math.round(view.h)}|${Math.round(view.w)}|${(view.dpr * view.S).toFixed(2)}`;
    if (key === bakeKey) return;
    bakeKey = key;
    const d = Math.min(1.5, view.dpr * view.S), hz = view.horizon, q = maker(place === "vineyard" ? 5 : place === "gate" ? 23 : 71);
    const strip = (w, h, draw) => { const c = canvas(w * d, h * d), x = c.getContext("2d"); x.scale(d, d); draw(x, w, h); return { c, w, h }; };
    baked = { d };
    // the sky: one picture, still
    baked.sky = strip(view.w, hz + 10, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      for (const [o, c] of place === "vineyard" ? [[0, "#03051a"], [0.45, "#090e30"], [0.78, "#161b48"], [1, "#322a5c"]] : place === "gate" ? [[0, "#030417"], [0.45, "#0a0e30"], [0.8, "#1b1d4a"], [1, "#3a2450"]] : [[0, "#020314"], [0.45, "#070b28"], [0.8, "#14183c"], [1, "#241d40"]]) g.addColorStop(o, c);
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 170; i++) { x.globalAlpha = 0.25 + q() * 0.5; x.fillStyle = q() < 0.25 ? "#cfeaff" : "#fff"; x.beginPath(); x.arc(q() * w, Math.pow(q(), 1.3) * h * 0.86, 0.5 + q() * q() * 1.1, 0, TAU); x.fill(); }
      x.globalAlpha = 1;
    });
    baked.stars = Array.from({ length: 34 }, () => ({ x: q() * view.w, y: Math.pow(q(), 1.3) * hz * 0.7, r: 0.9 + q() * 0.9, p: q() * 20, f: 0.5 + q() * 1.4 }));
    // the city, far off
    const S2 = place === "vineyard" ? 0.8 : 0.95;
    baked.far = strip(1440 * S2 * 1.0, 420 * S2, (x) => {
      x.scale(S2, S2);
      x.fillStyle = place === "vineyard" ? "#1b2256" : "#10153a"; x.fill(new Path2D(FAR)); x.fill(new Path2D("M440 230a60 60 0 0 1 120 0z")); x.fillRect(496, 152, 8, 18); x.fillRect(1030, 92, 8, 2); x.fillRect(1033, 86, 1.6, 12);
      for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,207,122,${(place === "vineyard" ? 0.35 : 0.18) + q() * 0.4})`; x.fillRect(10 + q() * 1420, (place === "vineyard" ? 246 : 300) + q() * (place === "vineyard" ? 70 : 100), 3 + q() * 2, 5 + q() * 4); }
      const g = x.createLinearGradient(0, 200, 0, 420); g.addColorStop(0, "rgba(120,80,150,0)"); g.addColorStop(1, "rgba(120,84,140,.28)"); x.globalCompositeOperation = "source-atop"; x.fillStyle = g; x.fillRect(0, 0, 1440, 420);
    });
    if (place === "vineyard") {
      baked.mid = strip(1800, 260, (x, w, h) => {      // hills in rows of vines
        for (let L = 0; L < 3; L++) {
          const base = 60 + L * 56, col = ["#12183c", "#0e1433", "#0b102b"][L], top = (u) => base + Math.sin(u * TAU + L * 2.1) * 30 + Math.sin(u * TAU * 2 + L) * 13;
          x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 90; i++) x.lineTo((i / 90) * w, top(i / 90)); x.lineTo(w, h); x.closePath(); x.fillStyle = col; x.fill();
          x.save(); x.clip();
          // the vines stand in rows along the slope, nearer ones bigger
          for (let r = 0; r < 9; r++) for (let i = -1; i < 190; i++) {
            const sz = 2.2 + r * 0.55 + L * 0.8, px = i * (9.4 + L) + (r % 2) * 5, py = top(px / w) + 9 + r * (7.5 + L * 2.2) + r * r * 0.7;
            x.fillStyle = [["rgba(58,84,140,.5)", "rgba(44,66,120,.5)"], ["rgba(46,86,118,.5)", "rgba(34,64,100,.55)"], ["rgba(40,88,96,.55)", "rgba(28,62,78,.6)"]][L][(i + r) & 1];
            x.beginPath(); x.ellipse(px, py, sz * 1.25, sz * 0.8, 0, 0, TAU); x.fill();
          }
          x.strokeStyle = "rgba(170,190,255,.16)"; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 90; i++) x[i ? "lineTo" : "moveTo"]((i / 90) * w, top(i / 90)); x.stroke();
          x.restore();
        }
      });
    } else {
      baked.mid = strip(1700, 300, (x, w, h) => {       // the near roofs
        let px = 0; x.fillStyle = "#0b0f26";
        while (px < w - 40) {
          const bw = 54 + q() * 62, bh = 90 + q() * 96, yy = h - bh, kind = q();
          x.fillStyle = "#0b0f26"; x.fillRect(px, yy, bw + 1, bh);
          if (kind < 0.55) { const rh = 18 + q() * 30; x.beginPath(); x.moveTo(px - 4, yy); x.lineTo(px + bw / 2, yy - rh); x.lineTo(px + bw + 4, yy); x.fill(); if (q() < 0.8) x.fillRect(px + bw * 0.2, yy - rh * 0.95, 8, rh); }
          else if (kind < 0.8) { x.beginPath(); x.moveTo(px - 3, yy); x.lineTo(px + 9, yy - 20); x.lineTo(px + bw - 9, yy - 20); x.lineTo(px + bw + 3, yy); x.fill(); x.fillRect(px + bw * 0.7, yy - 32, 9, 14); }
          else x.fillRect(px - 2, yy - 5, bw + 4, 6);
          for (let wx = px + 10; wx < px + bw - 12; wx += 17) for (let wy = yy + 12; wy < h - 14; wy += 24) if (q() < 0.2) { x.fillStyle = `rgba(255,207,122,${0.16 + q() * 0.22})`; x.fillRect(wx, wy, 6, 10); }
          px += bw;
        }
      });
    }
    // what stands at the back of the street
    const row = [];
    let at = 0;
    const put = (k, s = 1, gap = 30, o = {}) => { const [w, h] = k === "none" ? [o.w || 100, 0] : BUILD[k]; row.push({ k, x: at, s, w: w * s, h: h * s, ...o }); at += w * s + gap; };
    if (place === "vineyard") { at = 40; put("heuriger", 1.12, 560); put("none", 1, 260); put("heuriger", 0.78, 620); }
    else if (place === "gate") { put("none", 1, 0, { w: 160 }); put("gate", 1.75, 0); put("none", 1, 0, { w: 420 }); put("comp", 1.0, 0); put("none", 1, 0, { w: 260 }); put("gate", 1.35, 0); put("none", 1, 0, { w: 330 }); }
    else { put("hall", 1.02, 26); put("comp", 1.0, 22); put("cafe", 1.16, 30); put("column", 0.6, 24); put("cons", 1.14, 26); put("wheel", 1.16, 22); put("arena", 1.14, 26); put("comp", 0.92, 26); put("cafe", 1.0, 34); }
    baked.row = row; baked.rowW = Math.ceil(at);
    baked.rowStrip = strip(baked.rowW, Math.min(560, hz), (x, w, h) => {
      if (place === "gate") wall(x, w, h, q);
      for (const b of row) if (b.k !== "none") {
        x.drawImage(imgs[b.k], b.x, h - b.h, b.w, b.h);
        if (b.k === "wheel") { x.strokeStyle = EDGE; x.lineWidth = 3; }
      }
      // it is darker than the menu: the ground's haze climbs the walls
      const g = x.createLinearGradient(0, h - 180, 0, h); g.addColorStop(0, "rgba(5,7,24,0)"); g.addColorStop(1, "rgba(5,7,24,.55)"); x.globalCompositeOperation = "source-atop"; x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.globalCompositeOperation = "source-over";
      if (place === "vineyard") vines(x, w, h, q, row.filter((b) => b.k !== "none"));
    });
    bakeLedges(d, q);
    bakeGround(d, q);
  }
  /* ----------------------------------------------------------------- ledges -- */
  const LZ = cfg.ledges.z, LK = 0.94 + 0.12 * LZ, LH = 300;
  function bakeLedges(d, q) {
    const W = Math.round(cfg.ledges.period * LK), c = canvas(W * d, LH * d), x = c.getContext("2d");
    x.scale(d, d);
    baked.ledges = { c, w: W, h: LH };
    const base = LH - 4, X = (u) => u * LK, Y = (h) => base - cfg.ledges.heights[h] * LK * 0.97;
    const list = (cfg.ledges.places[place] || cfg.ledges.places.street);
    const STONE = place === "vineyard" ? ["#151c3e", "#1d2650", "#28335f"] : place === "gate" ? ["#171c40", "#20264f", "#2c3462"] : ["#161b3c", "#1f254c", "#2d3460"];
    const edge = (x0, x1, y, col = "#4a5896") => { x.fillStyle = "#0a0e26"; x.fillRect(x0, y - 2, x1 - x0, 12); x.fillStyle = STONE[2]; x.fillRect(x0, y - 9, x1 - x0, 10); x.fillStyle = col; x.fillRect(x0, y - 9, x1 - x0, 2.4); x.fillStyle = "rgba(255,207,122,.10)"; x.fillRect(x0, y - 7, x1 - x0, 5); };
    const stones = (x0, x1, y0, y1) => { x.fillStyle = STONE[0]; x.fillRect(x0, y0, x1 - x0, y1 - y0); let r = 0; for (let y = y0 + 4; y < y1 - 3; y += 15, r++) for (let u = x0 - (r % 2) * 16; u < x1; ) { const w = 20 + q() * 22, a = Math.max(u + 1, x0 + 1), b = Math.min(u + w - 1, x1 - 1); if (b > a) { x.fillStyle = q() < 0.5 ? STONE[1] : mix(STONE[0], STONE[1], q()); x.beginPath(); x.roundRect(a, y, b - a, Math.min(13, y1 - y - 2), 4); x.fill(); } u += w; } };
    const steps = (x0, yTop, yBot, run, n) => { for (let i = 0; i < n; i++) { const u = x0 - (run * (i + 1)) / n, y = yTop + ((yBot - yTop) * (i + 1)) / n; x.fillStyle = STONE[0]; x.fillRect(u, y - (yBot - yTop) / n, run / n + 1, yBot - y + (yBot - yTop) / n); x.fillStyle = STONE[2]; x.fillRect(u, y - (yBot - yTop) / n - 4, run / n + 1, 6); x.fillStyle = "#4a5896"; x.fillRect(u, y - (yBot - yTop) / n - 4, run / n + 1, 1.6); } };
    const ladder = (u, yTop, yBot) => { x.strokeStyle = "#0a0e26"; x.lineWidth = 8; const L = (w) => { x.lineWidth = w; x.beginPath(); x.moveTo(u + 4, yTop - 12); x.lineTo(u - 14, yBot); x.moveTo(u + 22, yTop - 12); x.lineTo(u + 6, yBot); for (let k = 1; k < 8; k++) { const t = k / 8, y = lerp(yTop - 12, yBot, t); x.moveTo(lerp(u + 4, u - 14, t), y); x.lineTo(lerp(u + 22, u + 6, t), y); } x.stroke(); }; x.lineCap = "round"; L(7); x.strokeStyle = "#6a4c38"; L(3.4); };
    const plank = (x0, yTop, yBot, run) => { x.lineCap = "butt"; x.strokeStyle = "#0a0e26"; x.lineWidth = 12; x.beginPath(); x.moveTo(x0 + 6, yTop - 4); x.lineTo(x0 - run, yBot); x.stroke(); x.strokeStyle = "#5c4232"; x.lineWidth = 8; x.stroke(); x.strokeStyle = "#8a6446"; x.lineWidth = 1.6; x.beginPath(); x.moveTo(x0 + 6, yTop - 8); x.lineTo(x0 - run, yBot - 4); x.stroke(); };
    // the first height, then the second on it
    for (const h of [1, 2]) for (const l of list) if (l.h === h) {
      const a = X(l.x0), b = X(l.x1), y = Y(h), y0 = h === 2 ? Y(1) - 8 : base, w = b - a, k = list.indexOf(l);
      const over = h === 2 ? list.find((m) => m.h === 1 && m.x0 < l.x0 && m.x1 > l.x1) : null;
      if (place === "vineyard") {
        if (h === 1) for (let u = a + 30; u < b - 20; u += 42) { x.fillStyle = "#1e1726"; x.fillRect(u, y - 46, 3.4, 40); for (let j = 0; j < 6; j++) { x.fillStyle = ["#12302f", "#16392f", "#1a4236"][Math.floor(q() * 3)]; x.beginPath(); x.ellipse(u + q() * 42 - 16, y - 20 - q() * 28, 7 + q() * 5, 5 + q() * 4, q() * 3, 0, TAU); x.fill(); } }
        stones(a, b, y, y0); edge(a, b, y, "#4f7a6a");
        for (let u = a; u < b; u += 7) { x.strokeStyle = q() < 0.5 ? "#2c5a4e" : "#234a48"; x.lineWidth = 1.6; x.beginPath(); x.moveTo(u, y - 1); x.lineTo(u + q() * 5 - 2.5, y - 8 - q() * 6); x.stroke(); }
      } else if (place === "gate") {
        if (h === 2) { x.fillStyle = "#1d2450"; for (let u = a; u < b - 10; u += 46) x.fillRect(u, y - 46, 28, 40); x.fillRect(a, y - 26, w, 20); x.fillStyle = "#2a3366"; for (let u = a; u < b - 10; u += 46) x.fillRect(u, y - 46, 28, 3); }
        stones(a, b, y, y0);
        if (h === 1) for (let u = a + 46; u < b - 60; u += 104) { x.fillStyle = "#070a1c"; x.beginPath(); x.moveTo(u, y0); x.lineTo(u, y + 46); x.arc(u + 26, y + 46, 26, PI, 0); x.lineTo(u + 52, y0); x.fill(); if (q() < 0.5) { x.fillStyle = "rgba(255,180,90,.16)"; x.beginPath(); x.moveTo(u + 6, y0); x.lineTo(u + 6, y + 48); x.arc(u + 26, y + 48, 20, PI, 0); x.lineTo(u + 46, y0); x.fill(); } }
        edge(a, b, y);
      } else {
        if (h === 1 && k === 3) {           // a low arcade with a tiled roof
          stones(a, b, y + 14, y0); for (let u = a + 30; u < b - 60; u += 96) { x.fillStyle = "#070a1c"; x.beginPath(); x.moveTo(u, y0); x.lineTo(u, y + 52); x.arc(u + 28, y + 52, 28, PI, 0); x.lineTo(u + 56, y0); x.fill(); x.fillStyle = "rgba(255,196,110,.2)"; x.beginPath(); x.moveTo(u + 7, y0); x.lineTo(u + 7, y + 54); x.arc(u + 28, y + 54, 21, PI, 0); x.lineTo(u + 49, y0); x.fill(); }
          x.fillStyle = "#3a1f33"; x.fillRect(a - 4, y - 6, w + 8, 24); for (let u = a - 4; u < b; u += 13) { x.fillStyle = q() < 0.5 ? "#4a2740" : "#412238"; x.beginPath(); x.arc(u + 6.5, y + 8, 7, 0, PI); x.arc(u + 12, y + 17, 7, 0, PI); x.fill(); } edge(a - 4, b + 4, y, "#8a5a78");
        } else if (h === 1) {               // stalls under striped awnings
          for (let u = a + 8; u < b - 6; u += (w - 16) / Math.max(2, Math.round(w / 150))) { x.fillStyle = "#2a2036"; x.fillRect(u - 3, y, 6, y0 - y); }
          x.fillStyle = "#0c1026"; x.fillRect(a + 10, y + 26, w - 20, y0 - y - 26); x.fillStyle = "#33263a"; x.fillRect(a + 4, y0 - 36, w - 8, 8); x.fillStyle = "#241b2e"; x.fillRect(a + 8, y0 - 28, w - 16, 28);
          for (let u = a + 22; u < b - 30; u += 30) { const cc = ["#7a3a3a", "#5a6a2f", "#8a6a2a", "#6a3a6a"][Math.floor(q() * 4)]; for (let j = 0; j < 4; j++) { x.fillStyle = cc; x.beginPath(); x.arc(u + (j % 2) * 9 + 4, y0 - 41 - Math.floor(j / 2) * 7, 5, 0, TAU); x.fill(); } }
          const s = 22, cols = [["#5a1f33", "#8d8094"], ["#1f3f5c", "#8d94a4"]][k % 2]; for (let u = a - 8, i = 0; u < b + 8; u += s, i++) { x.fillStyle = cols[i % 2]; x.beginPath(); x.moveTo(u, y - 4); x.lineTo(u + s, y - 4); x.lineTo(u + s, y + 18); x.quadraticCurveTo(u + s / 2, y + 30, u, y + 18); x.fill(); } edge(a - 8, b + 8, y, "#c0a0b4");
        } else {                            // balconies
          x.fillStyle = "#141936"; x.fillRect(a, y - 92, w, y0 - y + 92); for (let u = a + 24; u < b - 40; u += 74) { x.fillStyle = q() < 0.45 ? "rgba(255,200,116,.5)" : "#0a0e22"; x.beginPath(); x.moveTo(u, y - 8); x.lineTo(u, y - 60); x.arc(u + 16, y - 60, 16, PI, 0); x.lineTo(u + 32, y - 8); x.fill(); x.strokeStyle = "#2b3566"; x.lineWidth = 3; x.stroke(); }
          x.strokeStyle = "#39447c"; x.lineWidth = 1.8; for (let u = a + 4; u < b; u += 12) { x.beginPath(); x.moveTo(u, y - 30); x.lineTo(u, y - 6); x.stroke(); } x.lineWidth = 3; x.beginPath(); x.moveTo(a, y - 31); x.lineTo(b, y - 31); x.stroke();
          x.fillStyle = "#1b2148"; x.fillRect(a - 6, y, w + 12, 12); for (let u = a + 16; u < b; u += 90) { x.beginPath(); x.moveTo(u, y + 10); x.lineTo(u + 22, y + 10); x.lineTo(u, y + 34); x.fill(); } edge(a - 6, b + 6, y);
        }
      }
      const W0 = cfg.ledges.ways[l.down], yB = h === 2 && over ? Y(1) - 5 : base;
      if (l.down === "steps") steps(a + 2, y, yB, W0.run * LK, h === 1 ? 6 : 5); else if (l.down === "ladder") ladder(a - 2, y, yB); else plank(a, y, yB, W0.run * LK);
    }
    // what lives up there
    baked.props = propsOf(place);
    for (const p of baked.props) if (p.type !== "cat") { x.save(); x.translate(X(p.x), Y(p.h) - 5); x.scale(p.flip, 1); thing(x, p.type, q); x.restore(); }
    if (place !== "gate") { // washing, or garlands of leaves, between the heights
      for (const l of list) if (l.h === 2) { const a = X(l.x0) - 130, b = X(l.x0) - 10, y = Y(2) - 40; x.strokeStyle = "#39447c"; x.lineWidth = 1.4; x.beginPath(); x.moveTo(a, y + 26); x.quadraticCurveTo((a + b) / 2, y + 34, b, y); x.stroke(); if (place === "street") for (let i = 0; i < 5; i++) { const u = a + 16 + i * 21, v = y + 27 + Math.sin((i / 5) * PI) * 4 - i * 3.6; x.fillStyle = ["#4a4468", "#3a5670", "#5a3a4e", "#4c4c74", "#36506a"][i]; x.beginPath(); x.moveTo(u, v); x.lineTo(u + 15, v - 2); x.lineTo(u + 14, v + 22); x.lineTo(u + 1, v + 23); x.fill(); } }
    }
    // it is all quieter than what can be fought
    x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(6,8,30,.2)"; x.fillRect(0, 0, W, LH);
  }
  function thing(x, t, q) {
    const O = "#080b20";
    x.lineJoin = "round"; x.strokeStyle = O; x.lineWidth = 2.6;
    if (t === "barrel") { x.fillStyle = "#4a3234"; x.beginPath(); x.moveTo(-11, 0); x.quadraticCurveTo(-15, -15, -11, -30); x.lineTo(11, -30); x.quadraticCurveTo(15, -15, 11, 0); x.closePath(); x.stroke(); x.fill(); x.fillStyle = "#2c3566"; x.fillRect(-13, -10, 26, 3); x.fillRect(-13, -23, 26, 3); }
    else if (t === "crate") { x.fillStyle = "#43323a"; x.beginPath(); x.rect(-13, -25, 26, 25); x.stroke(); x.fill(); x.strokeStyle = "#2c2028"; x.lineWidth = 2; x.beginPath(); x.moveTo(-13, -25); x.lineTo(13, 0); x.moveTo(13, -25); x.lineTo(-13, 0); x.stroke(); }
    else if (t === "basket") { x.fillStyle = "#4a3830"; x.beginPath(); x.moveTo(-14, -14); x.lineTo(14, -14); x.lineTo(10, 0); x.lineTo(-10, 0); x.closePath(); x.stroke(); x.fill(); for (let i = 0; i < 7; i++) { x.fillStyle = i % 2 ? "#5c3a86" : "#4a2f72"; x.beginPath(); x.arc(-9 + i * 3.1, -16 - (i % 3) * 3, 4, 0, TAU); x.fill(); } }
    else if (t === "sack") { x.fillStyle = "#4a4450"; x.beginPath(); x.moveTo(-12, 0); x.quadraticCurveTo(-17, -18, -5, -24); x.lineTo(-8, -31); x.lineTo(8, -31); x.lineTo(5, -24); x.quadraticCurveTo(17, -18, 12, 0); x.closePath(); x.stroke(); x.fill(); }
    else if (t === "pot") { x.fillStyle = "#5a3540"; x.beginPath(); x.moveTo(-9, -13); x.lineTo(9, -13); x.lineTo(6, 0); x.lineTo(-6, 0); x.closePath(); x.stroke(); x.fill(); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? "#23514a" : "#1c443f"; x.beginPath(); x.ellipse(-8 + i * 3.2, -18 - (i % 3) * 4, 5, 4, i, 0, TAU); x.fill(); } x.fillStyle = "#8a4a66"; for (const u of [-5, 3, 8]) { x.beginPath(); x.arc(u, -23 - (u & 3), 3, 0, TAU); x.fill(); } }
    else if (t === "lantern") { x.fillStyle = "#1d2450"; x.fillRect(-2, -38, 4, 38); x.beginPath(); x.moveTo(-9, -38); x.lineTo(0, -48); x.lineTo(9, -38); x.fill(); x.fillStyle = "#ffdf9c"; x.fillRect(-6, -38, 12, 13); x.fillStyle = "#1d2450"; x.fillRect(-8, -26, 16, 3); }
  }
  // the lanterns' light and the cats, over the strip
  function ledgeLife(c, f) {
    const t = f.t, P = cfg.ledges.period;
    for (const p of baked.props) if (p.type === "lantern" || p.type === "cat") for (let k = Math.floor(f.cam / P) - 1; k * P < f.cam + view.w + 200; k++) {
      const o = project(p.x + k * P, LZ, p.y, f);
      if (o.x < -80 || o.x > view.w + 80) continue;
      if (p.type === "lantern") { const v = 0.85 + flick(t, p.seed) * 0.15; add(c); glow(c, "warm", o.x, o.y - 36, 62, 0.3 * v); glow(c, "warm", o.x, o.y - 36, 18, 0.55 * v); over(c); }
      else cat(c, o.x, o.y - 4, p, t);
    }
  }
  function cat(c, x, y, p, t) {
    const b = (t * 0.7 + p.seed) % 5 < 0.15, s = Math.sin(t * 1.6 + p.seed);
    c.save(); c.translate(x, y); c.scale(p.flip * 0.92, 0.92); c.fillStyle = c.strokeStyle = "#070a1d"; c.lineCap = "round"; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-9, -2); c.quadraticCurveTo(-21, -3, -20, -14 - s * 4); c.stroke();
    c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(-13, -15, -1, -21); c.quadraticCurveTo(9, -21, 9, -9); c.lineTo(10, 0); c.fill();
    c.beginPath(); c.arc(5, -26, 7.6, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-2, -28); c.lineTo(-1, -38); c.lineTo(5, -32); c.moveTo(12, -28); c.lineTo(11.4, -38); c.lineTo(5, -32); c.fill();
    c.strokeStyle = "rgba(150,170,240,.5)"; c.lineWidth = 1.3; c.beginPath(); c.arc(5, -26, 8, -2.6, -0.6); c.stroke(); c.beginPath(); c.moveTo(-11, -4); c.quadraticCurveTo(-12, -15, -2, -21); c.stroke();
    c.fillStyle = "#ffd75e"; if (!b) { c.beginPath(); c.arc(2.4, -26.5, 1.9, 0, TAU); c.arc(8.4, -26.5, 1.9, 0, TAU); c.fill(); }
    c.restore();
  }
  function wall(x, w, h, q) {
    const top = h - 190;
    x.fillStyle = "#12173a"; x.fillRect(0, top, w, 190);
    x.fillStyle = "#1a2150"; for (let i = 0; i < w; i += 44) x.fillRect(i, top - 20, 26, 22); x.fillRect(0, top, w, 8);
    x.strokeStyle = "rgba(60,72,140,.28)"; x.lineWidth = 1.5;
    for (let y = top + 30; y < h; y += 26) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); for (let i = (y % 52) * 1.1; i < w; i += 62) { x.beginPath(); x.moveTo(i, y); x.lineTo(i, y + 26); x.stroke(); } }
    x.fillStyle = "#080b1e"; for (let i = 90; i < w; i += 210) { x.fillRect(i, top + 50, 8, 40); x.fillRect(i - 8, top + 64, 24, 7); }
    // ivy
    for (let i = 0; i < 260; i++) { const cx = Math.floor(q() * 9) * (w / 9) + q() * 70, y = top - 6 + q() * q() * 150; x.fillStyle = q() < 0.5 ? "#142f2c" : "#1b3d33"; x.beginPath(); x.ellipse(cx, y, 4 + q() * 5, 3 + q() * 3, q() * 3, 0, TAU); x.fill(); }
  }
  function vines(x, w, h, q, houses) {
    for (const b of houses) {         // tables before the tavern, a string of lanterns
      for (let k = 0; k < 2; k++) { const tx = b.x + b.w * (0.2 + k * 0.5); x.fillStyle = "#2b2338"; x.fillRect(tx, h - 30, 62, 6); x.fillRect(tx + 8, h - 25, 5, 25); x.fillRect(tx + 48, h - 25, 5, 25); x.fillStyle = "#e9c98a"; x.fillRect(tx + 27, h - 41, 5, 11); x.fillStyle = "#7a2f3c"; x.fillRect(tx + 40, h - 38, 7, 8); }
    }
    for (let i = 0; i < w; i += 46) {
      if (houses.some((b) => i > b.x - 30 && i < b.x + b.w)) continue;
      x.fillStyle = "#2a1c24"; x.fillRect(i, h - 84, 4, 84);
      for (let k = 0; k < 9; k++) { x.fillStyle = ["#12302f", "#18402f", "#1d4c38"][Math.floor(q() * 3)]; x.beginPath(); x.ellipse(i + q() * 46 - 14, h - 30 - q() * 52, 8 + q() * 8, 6 + q() * 6, q() * 3, 0, TAU); x.fill(); }
      if (q() < 0.5) { x.fillStyle = "#5c3a86"; const gx = i + q() * 20, gy = h - 34 - q() * 14; for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(gx + (k % 3) * 5, gy + Math.floor(k / 3) * 5, 3, 0, TAU); x.fill(); } }
    }
    x.strokeStyle = "rgba(90,100,160,.35)"; x.lineWidth = 1.4; for (const y of [h - 70, h - 46]) { x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
  }
  // the ground is drawn in rows, each at its own pace: you look slightly down on it
  function bakeGround(d, q) {
    const H = cfg.look.ground + 8, W = 1200, rows = 26;
    baked.rows = [];
    baked.groundH = H;
    let y = 0;
    for (let i = 0; i < rows; i++) {
      const rh = 4.5 + (i / rows) * 10.2, c = canvas(W * d, Math.ceil(rh * d) + 2), x = c.getContext("2d"), u = y / H;
      x.scale(d, d);
      const base = place === "vineyard" ? [mix("#1a1f3e", "#0c1122", u), mix("#20274a", "#10162c", u)] : place === "gate" ? [mix("#222748", "#0e1226", u), mix("#2a2f56", "#131833", u)] : [mix("#20264a", "#0c1024", u), mix("#2a3158", "#12172f", u)];
      x.fillStyle = base[0]; x.fillRect(0, 0, W, rh + 2);
      if (place === "vineyard") {
        for (let k = 0; k < 46; k++) { x.fillStyle = q() < 0.5 ? "rgba(52,64,108,.4)" : "rgba(8,11,28,.5)"; x.beginPath(); x.ellipse(q() * W, q() * rh, 6 + q() * 26, 1 + q() * 2.4, 0, 0, TAU); x.fill(); }
        if (u < 0.3 || u > 0.82) for (let k = 0; k < 60; k++) { x.strokeStyle = q() < 0.5 ? "rgba(34,84,66,.75)" : "rgba(24,60,58,.8)"; x.lineWidth = 1.6; const gx = q() * W; x.beginPath(); x.moveTo(gx, rh + 1); x.quadraticCurveTo(gx + 2, rh * 0.5, gx + q() * 8 - 4, -2); x.stroke(); }
        // the cart's two ruts
        if (u > 0.34 && u < 0.42 || u > 0.6 && u < 0.69) { x.fillStyle = "rgba(6,8,22,.4)"; x.fillRect(0, 0, W, rh + 2); }
      } else {
        const bw = 26 + u * 22, n = Math.ceil(W / bw), off = (i % 2) * bw * 0.5, real = W / n;
        for (let k = -1; k <= n; k++) { const b = q(); x.fillStyle = b < 0.28 ? base[1] : b < 0.5 ? mix(base[0], "#05070f", 0.16) : base[0]; x.beginPath(); x.roundRect(k * real + off + 1, 0.8, real - 2, rh - 1, Math.min(4, rh * 0.4)); x.fill(); x.fillStyle = `rgba(190,200,255,${0.05 + b * 0.05})`; x.fillRect(k * real + off + 4, 1.2, real - 8, 1); }
      }
      baked.rows.push({ c, y, h: rh, w: W });
      y += rh;
      if (y > H) break;
    }
  }

  const depth = (z) => 0.94 + 0.12 * z;
  const zOf = (y) => (y - view.lane(0)) / cfg.look.laneDepth;
  function project(x, z, h, f) {
    const k = depth(z);
    return { x: (x - (f.cam + view.x0) - 720) * k + 720 + view.x0 + f.sx, y: view.lane(z) - h * k * 0.97 + f.sy, k };
  }

  /* --------------------------------------------------------------- the frame -- */
  function tile(c, s, off, y, alpha = 1) {
    c.globalAlpha = alpha;
    let x = -(((off % s.w) + s.w) % s.w);
    for (; x < view.w; x += s.w) c.drawImage(s.c, x, y, s.w + 0.6, s.h);
    c.globalAlpha = 1;
  }
  function moon(c, f) {
    const x = view.w * (place === "vineyard" ? 0.66 : 0.6) - f.cam * 0.012, y = place === "vineyard" ? 150 : 132, r = place === "vineyard" ? 58 : 42, t = f.t;
    add(c); glow(c, "moon", x, y, r * 4.6, 0.3); glow(c, "moon", x, y, r * 2.2, 0.35); over(c);
    const g = c.createRadialGradient(x - r * 0.24, y - r * 0.24, 0, x, y, r); g.addColorStop(0, "#fffbe8"); g.addColorStop(0.6, "#efe3b8"); g.addColorStop(1, "#cdbf90"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.fillStyle = "rgba(180,164,112,.22)"; for (const [u, v, s] of [[-0.5, -0.42, 0.16], [0.46, -0.5, 0.11], [-0.2, 0.62, 0.13], [0.62, 0.3, 0.1], [-0.7, 0.18, 0.08]]) { c.beginPath(); c.arc(x + u * r, y + v * r, s * r, 0, TAU); c.fill(); }
    // it is awake tonight, and worried
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.5) * 0.05); c.strokeStyle = c.fillStyle = "rgba(122,102,52,.85)"; c.lineCap = "round"; c.lineWidth = r * 0.055;
    const blink = t % 5.3 < 0.14, look = Math.sin(t * 0.35) * r * 0.05;
    for (const k of [-1, 1]) {
      const ex = k * r * 0.32, ey = -r * 0.08;
      if (blink) { c.beginPath(); c.arc(ex, ey, r * 0.12, PI * 0.15, PI * 0.85); c.stroke(); } else { c.beginPath(); c.ellipse(ex + look, ey, r * 0.07, r * 0.11, 0, 0, TAU); c.fill(); }
      c.beginPath(); c.moveTo(ex - k * r * 0.16, ey - r * 0.3); c.lineTo(ex + k * r * 0.12, ey - r * 0.24); c.stroke();
    }
    c.beginPath(); c.ellipse(0, r * 0.36, r * 0.1, r * 0.12, 0, 0, TAU); c.fill(); c.restore();
  }
  const lampsOf = (f) => lampsBetween(place, f.cam - 300, f.cam + view.w + 300);

  function draw(c, f) {
    view = f.view;
    place = f.place === "alley" ? "street" : f.place;
    bake();
    sparks.step(f.dt, (o, dt) => { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += (o.g ?? 320) * dt; o.vx *= 1 - dt * (o.drag || 1.4); });
    smokes.step(f.dt, (o, dt) => { o.x += o.vx * dt; o.y += o.vy * dt; o.r += o.gr * dt; });
    chaff.step(f.dt, (o, dt) => { o.x += o.vx * dt; o.h += o.vh * dt; o.vh -= 420 * dt; o.r += o.vr * dt; if (o.h < 0) { o.h = 0; o.vh *= -0.2; o.vx *= 0.6; o.vr *= 0.5; } });
    rings.step(f.dt, () => {});
    trails.step(f.dt, (o, dt) => { o.x += o.vx * dt; o.y += o.vy * dt; });

    const t = f.t, hz = view.horizon;
    c.fillStyle = "#05071a"; c.fillRect(0, 0, view.w, view.h);
    c.drawImage(baked.sky.c, 0, 0, view.w, hz + 10);
    add(c); for (const s of baked.stars) { const k = 0.5 + 0.5 * Math.sin(t * s.f * 2 + s.p); glow(c, "white", s.x, s.y, s.r * (2.4 + k * 1.8), 0.2 + k * 0.6); } over(c);
    moon(c, f);
    for (const q of clouds) { const u = (q.u + (t * q.v) / (view.w + 560)) % 1; c.globalAlpha = q.a * 0.62; c.drawImage(CLOUD[q.k], -500 + u * (view.w + 1000), q.y * view.h * 0.6 - 40, 460 * q.s, 130 * q.s); }
    c.globalAlpha = 1;
    tile(c, baked.far, f.cam * 0.07, hz - baked.far.h + (place === "vineyard" ? -60 : 6) + f.sy * 0.2);
    if (place !== "vineyard") beams(c, f);
    tile(c, baked.mid, f.cam * (place === "vineyard" ? 0.2 : 0.3), hz - baked.mid.h + (place === "vineyard" ? 26 : 8) + f.sy * 0.4);
    const pk = depth(zOf(hz + 6));
    const roff = f.cam * pk;
    tile(c, baked.rowStrip, roff, hz - baked.rowStrip.h + 4 + f.sy * 0.7);
    rowLife(c, f, roff, hz + 4 + f.sy * 0.7);
    ground(c, f);
    // light on the ground
    add(c);
    for (const l of lampsOf(f)) { const p = project(l.x, -0.32, 0, f), v = 0.9 + flick(t, l.i) * 0.07; c.globalAlpha = (place === "vineyard" ? 0.26 : 0.36) * v; c.drawImage(pool.warm, p.x - 190, p.y - 24, 380, 120); }
    over(c);
    for (const l of lampsOf(f)) lamp(c, l, f);
    // the ledges, sliding with the back of the ground
    { const S = baked.ledges, y = view.lane(LZ) - LH + 4 + f.sy; let x = -(((((f.cam + view.x0) + 720) * LK - 720 - view.x0 - f.sx) % S.w + S.w) % S.w); for (; x < view.w; x += S.w) c.drawImage(S.c, x, y, S.w + 0.4, S.h); }
    ledgeLife(c, f);
    rangeMark(c, f);
    // fog along the ground
    c.globalAlpha = 0.1; for (let i = 0; i < 5; i++) { const x = ((i * 420 - f.cam * 0.9 + t * 12) % (view.w + 900) + view.w + 900) % (view.w + 900) - 450; c.drawImage(SOFT, x - 380, hz - 40 + i * 9, 760, 110); }
    c.globalAlpha = 1;
    // everybody, the far ones first
    const list = [...f.stage.actors.values()].filter((a) => a.x > f.cam - 200 && a.x < f.cam + view.w + 260);
    list.push(f.stage.wiz);
    list.sort((a, b) => a.z - b.z || a.x - b.x);
    for (const a of list) shadow(c, a, f);
    for (const a of list) if (a === f.stage.wiz) drawWizard(c, a, f); else drawEnemy(c, a, f);
    drawChaff(c, f);
    bolts(c, f);
    bits(c, f);
    front(c, f);
    if (f.stage.hurtFlash > 0) { const g = c.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.35, view.w / 2, view.h / 2, view.w * 0.62); g.addColorStop(0, "rgba(255,60,90,0)"); g.addColorStop(1, `rgba(255,60,90,${0.34 * f.stage.hurtFlash})`); c.fillStyle = g; c.fillRect(0, 0, view.w, view.h); }
  }
  function beams(c, f) {
    add(c);
    for (const [u, dir, o] of [[0.28, -1, 0], [0.74, 1, 2]]) {
      const bx = view.w * u - f.cam * 0.05 % 200, by = view.horizon - 150, a = dir * (0.26 + Math.sin(f.t * 0.23 + o) * 0.24), len = 520, g = c.createLinearGradient(bx, by, bx + Math.sin(a) * len, by - Math.cos(a) * len);
      g.addColorStop(0, "rgba(255,236,190,.06)"); g.addColorStop(1, "rgba(255,236,190,0)"); c.fillStyle = g; c.globalAlpha = 1;
      for (let k = 1; k <= 3; k++) { const sp = 0.04 * k; c.beginPath(); c.moveTo(bx - 2, by); c.lineTo(bx + Math.sin(a - sp) * len, by - Math.cos(a - sp) * len); c.lineTo(bx + Math.sin(a + sp) * len, by - Math.cos(a + sp) * len); c.lineTo(bx + 2, by); c.fill(); }
    }
    over(c);
  }
  // the wheel turns, garlands glow, windows waver
  function rowLife(c, f, off, ground) {
    const W = baked.rowW, t = f.t;
    for (let base = -(((off % W) + W) % W); base < view.w + 200; base += W) {
      let prev = null;
      for (const b of baked.row) {
        const x = base + b.x;
        if (x > view.w + 300 || x + b.w < -300) { prev = null; if (b.k !== "none") prev = [x + b.w * 0.5, ground - b.h * 0.9]; continue; }
        if (b.k === "wheel") {
          const cx = x + 100 * b.s, cy = ground - b.h + 120 * b.s, R = 92 * b.s, a0 = t * 0.12;
          c.strokeStyle = EDGE; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, R * 0.9, 0, TAU); for (let i = 0; i < 10; i++) { const a = a0 + (i / 10) * TAU; c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); } c.stroke();
          add(c); for (let i = 0; i < 40; i++) { const a = a0 + (i / 40) * TAU, on = (i + Math.floor(t * 5)) % 4 ? 0.22 : 0.6; glow(c, "violet", cx + Math.cos(a) * R, cy + Math.sin(a) * R, 6, on); } over(c);
          for (let i = 0; i < 8; i++) { const a = a0 + (i / 8) * TAU, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; c.fillStyle = ["#7a6030", "#2c6a80", "#7a4460"][i % 3]; c.beginPath(); c.roundRect(px - 9, py + 1, 18, 13, 3); c.fill(); c.fillStyle = "rgba(255,236,190,.5)"; c.fillRect(px - 6, py + 4, 4.6, 5); c.fillRect(px + 1.4, py + 4, 4.6, 5); }
        }
        if (b.k === "hall") { add(c); for (let i = 0; i < 26; i++) { const u = i / 26, per = 2 * (136 + 54), s = u * per; let px, py; if (s < 136) { px = 112 + s; py = 206; } else if (s < 190) { px = 248; py = 206 + (s - 136); } else if (s < 326) { px = 248 - (s - 190); py = 260; } else { px = 112; py = 260 - (s - 326); } glow(c, "warm", x + px * b.s, ground - b.h + py * b.s, 7, (i + Math.floor(t * 4)) % 3 ? 0.25 : 0.7); } over(c);
          c.font = `italic 800 ${30 * b.s}px "Barlow Condensed", sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "rgba(155,234,255,.8)"; c.fillText("CLOSED", x + 180 * b.s, ground - b.h + 234 * b.s); }
        if (b.k === "gate") for (const u of [46, 114]) { const px = x + u * b.s, py = ground - b.h + 214 * b.s, v = 0.8 + flick(t, u + b.x) * 0.2; add(c); glow(c, "amber", px, py - 8, 54, 0.4 * v); glow(c, "warm", px, py - 8, 18, 0.7 * v); over(c); c.fillStyle = "#3a2a1a"; c.fillRect(px - 2, py, 4, 18); c.fillStyle = "#ffcf7a"; c.beginPath(); c.moveTo(px - 5, py); c.quadraticCurveTo(px - 6, py - 12, px + flick(t * 1.3, u) * 3, py - 20); c.quadraticCurveTo(px + 6, py - 10, px + 5, py); c.fill(); }
        if (b.k === "heuriger" || b.k === "cafe") { add(c); glow(c, "warm", x + b.w * 0.5, ground - b.h * 0.28, b.w * 0.5, 0.16 + flick(t, b.x) * 0.02); over(c); }
        if (b.k !== "none" && place === "street") { const here = [x + b.w * 0.5, ground - b.h * 0.93]; if (prev && here[0] - prev[0] < 620) strand(c, prev, here, t, Math.round(b.x)); prev = here; }
      }
    }
  }
  const BULB = ["rose", "gold", "cyan", "violet", "red"];
  function strand(c, a, b, t, seed) {
    const n = Math.max(6, Math.round((b[0] - a[0]) / 30)), sag = 34;
    c.strokeStyle = "rgba(120,130,190,.35)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag * 2, b[0], b[1]); c.stroke();
    add(c);
    for (let i = 1; i < n; i++) { const u = i / n, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) + Math.sin(u * PI) * sag * 1.02 + 4, k = BULB[(i + seed) % 5], v = 0.5 + 0.2 * Math.sin(t * 2 + i * 1.7 + seed); glow(c, k, x, y, 10, v * 0.6); glow(c, "white", x, y, 3, v * 0.6); }
    over(c);
  }
  function ground(c, f) {
    const hz = view.horizon;
    c.fillStyle = "#0b0f24"; c.fillRect(0, hz + f.sy, view.w, view.h - hz);
    for (const r of baked.rows) {
      const y = hz + r.y, k = depth(zOf(y + r.h / 2));
      let x = -(((((f.cam + view.x0) + 720) * k - 720 - view.x0 - f.sx) % r.w + r.w) % r.w);
      for (; x < view.w; x += r.w) c.drawImage(r.c, x, y + f.sy, r.w + 0.5, r.h + 0.8);
    }
    c.fillStyle = "#0a0d22"; c.fillRect(0, hz + f.sy - 1, view.w, 3);
    c.fillStyle = "rgba(150,164,230,.16)"; c.fillRect(0, hz + 5 + f.sy, view.w, 1.6);
    const g = c.createLinearGradient(0, hz, 0, view.base); g.addColorStop(0, "rgba(255,207,122,.07)"); g.addColorStop(0.35, "rgba(20,26,66,0)"); g.addColorStop(1, "rgba(3,4,14,.62)"); c.fillStyle = g; c.fillRect(0, hz, view.w, view.h - hz);
  }
  // how far the staff reaches, softly on the ground
  function rangeMark(c, f) {
    if (f.title) return;
    const w = f.wiz, p = project(w.x, 0.5, 0, f), R = f.range, ry = cfg.look.laneDepth * 0.86;
    c.save();
    c.beginPath(); c.rect(0, view.horizon + 8, view.w, view.base - view.horizon); c.clip();
    c.translate(p.x, p.y); c.scale(1, ry / R);
    add(c);
    const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R); g.addColorStop(0, "rgba(90,120,255,.02)"); g.addColorStop(0.82, "rgba(90,140,255,.05)"); g.addColorStop(0.985, "rgba(120,200,255,.2)"); g.addColorStop(1, "rgba(120,200,255,0)");
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
    c.restore(); over(c);
    c.save(); c.beginPath(); c.rect(0, view.horizon + 8, view.w, view.base - view.horizon); c.clip();
    c.strokeStyle = "rgba(155,234,255,.5)"; c.lineWidth = 2.4; c.setLineDash([3, 15]); c.lineCap = "round"; c.lineDashOffset = -f.t * 10;
    c.beginPath(); c.ellipse(p.x, p.y, R, ry, 0, 0, TAU); c.stroke(); c.restore();
  }
  function lamp(c, l, f) {
    const p = project(l.x, -0.36, 0, f), t = f.t, v = 0.92 + flick(t, l.i + 90) * 0.08;
    if (p.x < -140 || p.x > view.w + 140) return;
    if (place === "vineyard") {
      c.fillStyle = "#2a2036"; c.fillRect(p.x - 3, p.y - 96, 6, 96); c.fillRect(p.x - 3, p.y - 96, 26, 4);
      const hx = p.x + 20, hy = p.y - 72; c.fillStyle = "#17122e"; c.fillRect(hx - 8, hy - 14, 16, 4); c.fillStyle = "rgba(255,227,166,.95)"; c.beginPath(); c.roundRect(hx - 6, hy - 10, 12, 16, 3); c.fill();
      add(c); glow(c, "warm", hx, hy, 86, 0.3 * v); glow(c, "warm", hx, hy, 26, 0.6 * v); over(c);
      return;
    }
    const H = 186;
    c.fillStyle = "#1a2148"; c.fillRect(p.x - 2.6, p.y - H, 5.2, H); c.beginPath(); c.moveTo(p.x - 10, p.y); c.lineTo(p.x - 4, p.y - 22); c.lineTo(p.x + 4, p.y - 22); c.lineTo(p.x + 10, p.y); c.fill();
    c.fillStyle = "#2b3566"; c.fillRect(p.x - 14, p.y - H + 24, 28, 3); c.beginPath(); c.moveTo(p.x - 15, p.y - H - 2); c.lineTo(p.x + 15, p.y - H - 2); c.lineTo(p.x + 10, p.y - H - 18); c.lineTo(p.x - 10, p.y - H - 18); c.closePath(); c.fill();
    c.fillStyle = "#ffe3a6"; c.globalAlpha = 0.9 * v; c.beginPath(); c.moveTo(p.x - 12, p.y - H - 2); c.lineTo(p.x + 12, p.y - H - 2); c.lineTo(p.x + 8, p.y - H + 24); c.lineTo(p.x - 8, p.y - H + 24); c.closePath(); c.fill(); c.globalAlpha = 1;
    add(c); glow(c, "warm", p.x, p.y - H + 10, 120, 0.28 * v); glow(c, "warm", p.x, p.y - H + 10, 36, 0.6 * v); over(c);
  }
  function shadow(c, a, f) {
    const up = a.y || 0, p = project(a.x, a.z, a.drop ? 0 : up, f), gone = (a.dead >= 0 ? clamp(1 - a.dead / 0.5) : 1) * (a.drop ? 0.4 : 1), w = a === f.stage.wiz ? 32 : a.K.wide * 0.42;
    c.globalAlpha = 0.5 * gone; c.fillStyle = "#02030c"; c.beginPath(); c.ellipse(p.x, p.y + 1, w, w * 0.24, 0, 0, TAU); c.fill();
    if (a.lit > 0.02 && gone > 0.9) { add(c); c.globalAlpha = 0.6 * a.lit; c.drawImage(pool.gold, p.x - 80, p.y - 24, 160, 48); over(c); }
    c.globalAlpha = 1;
  }
  function paintFigure(c, rim, rimW, a) {
    const calm = a && a.calm > 0.05 ? a.calm : 0;                 // waiting its turn: quieter
    pen.hull(c, rim, 4.2 + rimW * 1.3 * (1 - calm * 0.5));
    pen.hull(c, "#060818", 4.2);
    const hot = a && a.hurt > 0.55;
    pen.ink(c, "#0b0e22", 2.5, hot ? () => "#fff6e0" : calm ? (col) => (col[0] === "#" ? (col.length === 4 ? "#3a3f66" : mix(col, "#1a2050", calm * 0.5)) : col) : null);
  }
  function drawWizard(c, w, f) {
    const p = project(w.x, w.z, 0, f), s = p.k * WIZ.scale;
    c.save(); c.translate(p.x, p.y); const tx = Math.abs(w.turn) < 0.16 ? 0.16 * Math.sign(w.turn || 1) : w.turn; c.scale(s * tx, s);
    pen.clear(); wizard(pen, w, f.t);
    paintFigure(c, w.hurt > 0.5 ? "#ff6b81" : "rgba(155,200,255,.9)", 1.8, w.hurt > 0.6 ? { hurt: 1, calm: 0 } : null);
    c.restore();
    // the star's light, and what is gathered on it
    const st = f.stage.staff(), q = project(st.x, st.z, st.h, f);
    if (w.fall < 0.5) { add(c); glow(c, "gold", q.x, q.y, 38 + w.lights * 8 + w.cast * 40, 0.34 + w.lights * 0.07 + w.cast * 0.4); glow(c, "white", q.x, q.y, 16 + w.cast * 18, 0.6); over(c); }
    for (let i = 0; i < w.lights; i++) { const a = f.t * 3.2 + (i / Math.max(1, w.lights)) * TAU, r = 20 + w.lights * 2, x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r * 0.62; add(c); glow(c, "amber", x, y, 24, 0.85); glow(c, "white", x, y, 8, 1); over(c); }
    if (w.slash < 0.24) { const k = w.slash / 0.24, dir = Math.sign(w.turn) || 1; c.save(); c.translate(p.x + dir * 24, p.y - 54); c.scale(dir * 0.7, 0.7); add(c); c.globalAlpha = 1 - k; c.strokeStyle = "#dff3ff"; c.lineCap = "round"; for (let i = 0; i < 3; i++) { c.lineWidth = 9 - i * 2.6; c.beginPath(); c.arc(0, 0, 66 - i * 9, -1.5 + k * 1.2, -0.7 + k * 2.2); c.stroke(); } c.restore(); over(c); }
  }
  function drawEnemy(c, a, f) {
    const p = project(a.x, a.z, a.y, f), K = a.K;
    c.save();
    if (a.dead >= 0) {
      const k = a.dead / 0.62;
      if (k >= 1) { c.restore(); return; }
      const fly = smooth(k);
      c.translate(p.x + a.deadDir * fly * 70, p.y - Math.sin(Math.min(1, k * 1.1) * PI) * 60 + a.y * fly * 0.6 - 6);
      c.globalAlpha = k < 0.25 ? 1 : 1 - (k - 0.25) / 0.75;
      c.translate(0, -a.tall * 0.45); c.rotate(a.deadDir * fly * (a.tall > 100 ? 0.9 : 2.4)); c.scale(1 - fly * 0.35, 1 - fly * 0.35); c.translate(0, a.tall * 0.45);
    } else {
      const born = smooth(a.age / 0.3), jit = a.hurt > 0 ? Math.sin(f.t * 70) * 5 * a.hurt : 0;
      c.translate(p.x + jit, p.y); c.globalAlpha = born;
      if (a.hurt > 0) c.scale(1 + a.hurt * 0.06, 1 - a.hurt * 0.07);
    }
    c.scale(p.k * a.face * WIZ.fig, p.k * WIZ.fig);
    pen.clear();
    (figure[a.kind] || figure.scarecrow)(pen, a, f.t);
    if (a.dead >= 0 && a.dead < 0.1) { pen.hull(c, "#fff6e0", 10); }
    else paintFigure(c, a.lit > 0.5 ? "#ffe9a0" : rgba(K.col, 0.95 - a.calm * 0.6), 1.8 + a.lit * 2.4, a);
    c.restore();
    c.globalAlpha = 1;
    if (a.wind > 0.15 && a.dead < 0) { const h = project(a.x, a.z, a.y + a.tall * 0.8, f); add(c); glow(c, "red", h.x, h.y, 32 * a.wind, 0.5 * a.wind); over(c); }
  }
  /* ------------------------------------------------------------ the fireball -- */
  function bolts(c, f) {
    for (const B of f.stage.bolts.values()) {
      const p = project(B.at.x, B.at.z, B.at.h, f), born = clamp((f.t - B.born) / 0.08);
      if (f.dt > 0) {
        const dx = p.x - (B.px ?? p.x - 10), dy = p.y - (B.py ?? p.y);
        for (let i = 0; i < 2; i++) trails.add({ x: p.x - dx * Math.random(), y: p.y - dy * Math.random(), vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40 - 14, life: 0.3 + Math.random() * 0.25, r: 11 + Math.random() * 10, k: Math.random() < 0.6 ? "fire" : "amber" });
        if (Math.random() < 0.18) trails.add({ x: p.x, y: p.y, vx: -20, vy: -30 - Math.random() * 30, life: 0.75, r: 8, note: true, k: "gold" });
        B.px = p.x; B.py = p.y; B.ang = Math.atan2(dy, dx || 1);
      }
      c.save(); c.translate(p.x, p.y); c.rotate(B.ang || 0); c.scale(born * 0.86, born * 0.86);
      add(c); glow(c, "fire", 0, 0, 66, 0.55); glow(c, "amber", 0, 0, 34, 0.85); over(c);
      const w = Math.sin(f.t * 40 + B.id) * 3;
      c.fillStyle = "#ff6a2a"; c.strokeStyle = "#060818"; c.lineWidth = 3; c.beginPath(); c.moveTo(16, 0); c.bezierCurveTo(16, -15, -8, -18, -44, -6 + w); c.quadraticCurveTo(-24, -2, -38, 5 - w); c.bezierCurveTo(-12, 18, 16, 15, 16, 0); c.stroke(); c.fill();
      c.fillStyle = "#ffc23c"; c.beginPath(); c.moveTo(12, 0); c.bezierCurveTo(12, -10, -6, -11, -24, -2 - w); c.bezierCurveTo(-8, 10, 12, 10, 12, 0); c.fill();
      c.fillStyle = "#fffbe6"; c.beginPath(); c.arc(3, 0, 6.5, 0, TAU); c.fill();
      c.restore();
    }
  }
  function noteGlyph(c, x, y, s, col) { c.fillStyle = c.strokeStyle = col; c.lineWidth = s * 0.2; c.beginPath(); c.ellipse(x, y, s * 0.62, s * 0.46, -0.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x + s * 0.56, y - s * 0.1); c.lineTo(x + s * 0.56, y - s * 1.9); c.quadraticCurveTo(x + s * 1.2, y - s * 1.6, x + s * 1.2, y - s * 0.9); c.stroke(); }
  function bits(c, f) {
    add(c);
    for (const o of trails.a) { const k = 1 - o.t / o.life; if (o.note) { c.globalAlpha = k; noteGlyph(c, o.x, o.y, o.r, "#ffd75e"); } else glow(c, o.k, o.x, o.y, o.r * (0.5 + k), k * 0.6); }
    for (const o of sparks.a) { const k = 1 - o.t / o.life; if (o.note) { c.globalAlpha = k; noteGlyph(c, o.x, o.y, o.r, o.col || "#ffd75e"); } else { glow(c, o.k, o.x, o.y, o.r * (0.4 + k * 0.8), k * 0.9); } }
    for (const o of rings.a) { const k = o.t / o.life, e = 1 - (1 - k) ** 3; c.globalAlpha = 1 - k; c.strokeStyle = `rgba(${o.col},1)`; c.lineWidth = 10 * (1 - k) + 1; c.beginPath(); c.arc(o.x, o.y, o.r * e, 0, TAU); c.stroke(); c.lineWidth = 5 * (1 - k) + 1; c.strokeStyle = "#fff"; for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.3; c.beginPath(); c.moveTo(o.x + Math.cos(a) * o.r * e * 0.75, o.y + Math.sin(a) * o.r * e * 0.75); c.lineTo(o.x + Math.cos(a) * o.r * e * 1.1, o.y + Math.sin(a) * o.r * e * 1.1); c.stroke(); } }
    over(c);
    for (const o of smokes.a) { const k = 1 - o.t / o.life; c.globalAlpha = k * 0.34; c.drawImage(SOFT, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2); }
    c.globalAlpha = 1;
  }
  // straw, quills, wheat, bandage: what they leave behind
  function drawChaff(c, f) {
    for (const o of chaff.a) {
      const p = project(o.x, o.z, o.h, f);
      c.save(); c.globalAlpha = clamp((o.life - o.t) / 0.4); c.translate(p.x, p.y); c.rotate(o.r);
      c.lineCap = "round"; c.strokeStyle = "#060818"; c.lineWidth = o.w + 3; c.beginPath(); c.moveTo(-o.l, 0); if (o.curl) c.quadraticCurveTo(0, o.curl, o.l, 0); else c.lineTo(o.l, 0); c.stroke(); c.strokeStyle = o.col; c.lineWidth = o.w; c.stroke(); c.restore();
    }
    c.globalAlpha = 1;
  }
  function front(c, f) {
    // things so near that they are only shapes
    const gap = 620, k = 1.2, off = f.cam * k;
    c.fillStyle = "#03040d";
    for (let i = Math.floor(off / gap) - 1; i * gap - off < view.w + 200; i++) {
      const x = i * gap - off + hash(i * 3 + 1) * 240, y = view.base + 4;
      if (place === "vineyard") { for (let j = 0; j < 7; j++) { const gx = x + j * 13; c.beginPath(); c.moveTo(gx - 6, y); c.quadraticCurveTo(gx + (j - 3) * 2, y - 22 - hash(i + j) * 22, gx + (j - 3) * 7 + Math.sin(f.t * 1.6 + j) * 3, y - 34 - hash(i + j) * 26); c.quadraticCurveTo(gx + 4, y - 18, gx + 6, y); c.fill(); } }
      else { c.fillRect(x, y - 40, 9, 40); c.beginPath(); c.arc(x + 4.5, y - 43, 8, 0, TAU); c.fill(); if (hash(i) < 0.5) { c.fillRect(x + 92, y - 40, 9, 40); c.beginPath(); c.arc(x + 96.5, y - 43, 8, 0, TAU); c.fill(); c.lineWidth = 4; c.strokeStyle = "#03040d"; c.beginPath(); c.moveTo(x + 4, y - 32); c.quadraticCurveTo(x + 50, y - 10, x + 96, y - 32); c.stroke(); } }
    }
    const g = c.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, "rgba(2,3,12,.66)"); g.addColorStop(1, "rgba(2,3,12,0)"); c.fillStyle = g; c.fillRect(0, 0, view.w, 150);
    if (place === "vineyard") { add(c); for (let i = 0; i < 14; i++) { const x = ((hash(i) * 2000 - f.cam * (0.8 + hash(i + 4) * 0.3) + Math.sin(f.t * 0.5 + i) * 40) % (view.w + 100) + view.w + 100) % (view.w + 100) - 50, y = view.horizon - 30 + hash(i + 2) * 190 + Math.sin(f.t * 0.9 + i * 2) * 16, v = Math.max(0, Math.sin(f.t * (1 + hash(i)) + i)); glow(c, "green", x, y, 12, v * 0.7); glow(c, "white", x, y, 3, v); } over(c); }
  }

  /* ------------------------------------------------------------- the rules say -- */
  function burst(f, x, z, h, n, ks, sp, o = {}) { const p = project(x, z, h, f); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random() * 0.8); sparks.add({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.25, life: 0.35 + Math.random() * 0.45, r: 5 + Math.random() * 9, k: ks[i % ks.length], ...o }); } return p; }
  function event(ev, f, a) {
    if (!f) return;
    if (ev.type === "hit" && a) { const p = burst(f, a.x, a.z, a.y + a.tall * 0.55, 14, ["amber", "fire", "gold"], 330); sparks.add({ x: p.x, y: p.y, vx: 0, vy: 0, g: 0, life: 0.2, r: 62, k: "warm" }); sparks.add({ x: p.x + 10, y: p.y - 10, vx: 60, vy: -160, life: 0.8, r: 9, note: true, g: 120 }); }
    if (ev.type === "kill" && a) {
      const kc = { mouse: "rose", hedgehog: "amber", scarecrow: "green", mummy: "teal", bigmummy: "teal" }[a.kind] || "violet", p = burst(f, a.x, a.z, a.y + a.tall * 0.5, a.tall > 100 ? 50 : 34, [kc, "white", kc, "gold"], a.tall > 100 ? 480 : 380);
      rings.add({ x: p.x, y: p.y, life: 0.5, r: a.tall > 100 ? 130 : 96, col: KIND[a.kind].rgb });
      for (let i = 0; i < 5; i++) sparks.add({ x: p.x, y: p.y, vx: (i - 2) * 80, vy: -230 - i * 30, life: 1.1, r: 10, note: true, g: 160, col: ["#ffd75e", "#9beaff", "#ff9cc0"][i % 3] });
      for (let i = 0; i < 4; i++) smokes.add({ x: p.x + (Math.random() - 0.5) * 50, y: p.y + 20, vx: (Math.random() - 0.5) * 30, vy: -26 - Math.random() * 24, r: 18, gr: 46, life: 0.9 });
      const kind = a.kind === "jack" ? "scarecrow" : a.kind, n = { mouse: 4, hedgehog: 12, scarecrow: 18, mummy: 8, bigmummy: 11 }[kind];
      for (let i = 0; i < n; i++) chaff.add({ x: a.x + (Math.random() - 0.5) * 40, z: a.z + (Math.random() - 0.5) * 0.2, h: a.y + a.tall * (0.25 + Math.random() * 0.5), vx: a.deadDir * 60 + (Math.random() - 0.5) * 260, vh: 120 + Math.random() * 220, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 18, life: 1.1 + Math.random() * 0.7, l: /mummy/.test(kind) ? 17 : kind === "mouse" ? 8 : 10, w: /mummy/.test(kind) ? 6 : 3.4, curl: /mummy/.test(kind) ? 14 : 0, col: { mouse: "#f0cf6e", hedgehog: "#e8843a", scarecrow: "#ecc65c", mummy: "#e9f4e6", bigmummy: "#e9f4e6" }[kind] });
    }
    if (ev.type === "slash" && a) burst(f, a.x, a.z, a.y + a.tall * 0.5, 6, ["cyan2", "white"], 200);
    if (ev.type === "hurt") burst(f, f.wiz.x + f.wiz.face * 26, 0.5, 50, 9, ["cyan", "cyan2"], 240);
    if (ev.type === "complete" && ev.clean) burst(f, f.wiz.x, 0.5, 110, 8, ["cyan2", "gold"], 150, { g: -60 });
    if (ev.type === "lost-attack" && ev.at > 0) { const s = f.stage.staff(), p = project(s.x, s.z, s.h, f); for (let i = 0; i < 3 + ev.at; i++) smokes.add({ x: p.x + (Math.random() - 0.5) * 34, y: p.y + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 50, vy: -40 - Math.random() * 40, r: 12, gr: 34, life: 0.8 }); }
    if (ev.type === "fizzle") burst(f, f.wiz.x + f.wiz.face * 46, 0.5, 80, 8, ["white", "violet"], 90, { g: -20 });
  }

  /* --------------------------------------------------------------- the cards -- */
  const ink = { note: "#14122c", line: "#4c4868", letter: "#3b3760", done: "#e2431e", doneGlow: "rgba(255,176,60,.55)", next: "#0b5f96", nextGlow: "rgba(70,200,255,.42)", flash: "#ff9a3c" };
  function thread(c, k, f) {
    if (k.gone || k.done > 0.8) return;
    const K = KIND[k.kind];
    c.strokeStyle = rgba(K.col, 0.75); c.lineWidth = 2.6; c.beginPath(); c.moveTo(k.x + clamp(k.hx - k.x, -k.w / 2 + 16, k.w / 2 - 16), k.y - 2); c.lineTo(k.hx, k.hy - 2); c.stroke();
    c.fillStyle = K.col; c.beginPath(); c.arc(k.hx, k.hy - 1, 3.6, 0, TAU); c.fill();
  }
  function plate(c, k) {
    const K = KIND[k.kind], x = -k.w / 2, y = -k.h;
    if (k.lit > 0.02) { add(c); c.globalAlpha = 0.8 * k.lit; c.drawImage(G.gold, x - 46, y - 40, k.w + 92, k.h + 80); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
    c.shadowColor = k.wrong > 0 ? "#ff3b5c" : k.active ? "#ffcf4a" : K.col; c.shadowBlur = k.active || k.wrong ? 26 : 13;
    c.fillStyle = "#0b0f28"; c.beginPath(); c.roundRect(x, y, k.w, k.h, 12); c.fill();
    c.shadowBlur = 0;
    c.fillStyle = k.wrong > 0.05 ? mix("#fff6df", "#ff9db0", clamp(k.wrong)) : k.active ? "#fffdf2" : k.far ? "#efe6d2" : "#fff6df";
    c.beginPath(); c.roundRect(x + 4, y + 4, k.w - 8, k.h - k.strip - 4, [9, 9, 3, 3]); c.fill();
    c.strokeStyle = k.wrong > 0 ? "#ff3b5c" : k.active ? "#ffc23c" : K.col; c.lineWidth = k.target ? 5.5 : k.active ? 4 : 3; c.beginPath(); c.roundRect(x, y, k.w, k.h, 12); c.stroke();
  }
  function chip(c, k, f) { c.font = `800 italic 18px "Barlow Condensed", sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; const y = k.hy - 22 + Math.sin(f.t * 6) * 2; c.fillStyle = "#0b0f28"; c.strokeStyle = "#ffc23c"; c.lineWidth = 2.4; c.beginPath(); c.roundRect(k.hx - 52, y - 14, 104, 28, 9); c.fill(); c.stroke(); c.fillStyle = "#ffd75e"; c.fillText("ON ITS WAY", k.hx, y + 1); }
  function strip(c, k) {
    const K = KIND[k.kind], n = Math.ceil(k.maxHp / 5), y = -k.strip / 2 + 0.5, x0 = -k.w / 2 + 12;
    c.font = `800 19px "Barlow Condensed", sans-serif`; c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = K.col; c.fillText(Math.ceil(k.hpTo), x0, y + 1);
    const tw = k.maxHp > 9 ? 26 : 18, room = k.w - 24 - tw, step = Math.min(19, room / n), r = Math.min(6.4, step * 0.4);
    for (let i = 0; i < n; i++) { const px = x0 + tw + step * (i + 0.5), fill = clamp(k.hp / 5 - i); c.fillStyle = "#262c55"; c.beginPath(); c.arc(px, y, r, 0, TAU); c.fill(); if (fill > 0.03) { c.save(); c.beginPath(); c.rect(px - r, y - r, r * 2 * fill, r * 2); c.clip(); c.fillStyle = K.col; c.beginPath(); c.arc(px, y, r, 0, TAU); c.fill(); c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.arc(px - r * 0.3, y - r * 0.35, r * 0.36, 0, TAU); c.fill(); c.restore(); } }
    if (k.queued) { c.fillStyle = "#ffcf4a"; c.textAlign = "right"; c.font = `800 italic 16px "Barlow Condensed", sans-serif`; c.fillText("ON ITS WAY", k.w / 2 - 12, y + 1); }
  }
  function floatText(c, o, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
    const big = o.kind === "hit" ? 40 : o.kind === "ko" ? 38 : o.kind === "hurt" ? 34 : 22;
    c.font = `800 italic ${big}px "Barlow Condensed", sans-serif`; c.lineWidth = 7; c.strokeStyle = "#05071a"; c.fillStyle = o.col || { hit: "#ffd75e", hurt: "#ff6b81", sword: "#dff3ff", clean: "#9beaff" }[o.kind] || "#fff";
    const tx = o.kind === "clean" ? "+ MANA" : o.text; c.strokeText(tx, 0, 0); c.fillText(tx, 0, 0); c.restore();
  }
  function mote(c, x, y, k) { add(c); glow(c, "amber", x, y, 26 - k * 8, 0.9); glow(c, "white", x, y, 9, 1); over(c); }

  return {
    n: 1, name: "Vienna by Night", usesGL: false, ink, letterFont: '700 SIZEpx Barlow, sans-serif',
    project, draw, event, thread, plate, strip, chip, floatText, mote,
    resize(v) { view = v; }, enter(p) { place = /^(vineyard|gate|street)$/.test(p) ? p : "street"; sparks.clear(); smokes.clear(); trails.clear(); chaff.clear(); }, leave() {},
  };
}
