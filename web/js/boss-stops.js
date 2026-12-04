// The boss stops (Lionel, #3808: "build those and just insert them into unnumbered boss levels for now"): five of
// the seven new bosses, each a crowned stop with no number beside its own place on the first street map. They open
// once level 15 is won and are as strong as level 16. A stop is a boss level in its place's scene: a short street
// first, then the boss. Winning one pays as a boss does and marks it beaten on the map; it never changes which
// numbered level comes next. They are numbered 901 to 905 inside the game only, so a stop is never taken for a level.
// Pure: the page and the tests hand in what they have read. The bosses themselves: bosses/.
import { keepSide } from "./campaign.js";

export const OPENS = 15;                                   // the level whose win opens them
export const STRENGTH = 16;                                // and how strong they are: as level 16
export const isStop = (n) => (n | 0) > 900;

// one stop: who, where (beside its place on map 1, its name below it or, where the road is, to one side; low enough that the
// hat over him stays on the map, and out of the way of the hat over his neighbour), which hand, whose phrases (the place's own level, or the left
// hand's levels before it), the short street before him, and what he carries
export const STOPS = [
  {
    n: 901, kind: "waiter", setting: "kaffeehaus", at: [410, 95], side: "left", hand: "l", from: [12, 8], weather: null,
    name: "The Phantom Waiter's table", idea: "Left hand: skips, steps and the first chord", short: "Waiter",
    names: ["Skips, left hand", "C major five-finger (LH)", "C major triad (LH)"],
    warm: { name: "Last orders", foes: [["cup", ["CE", "C-D-E", "EDF"]], ["mouse", ["E-F-G", "CCC", "DF"]], ["cup", ["FEG", "G-F-E", "DDD"]], ["bluerat", ["CEDF", "F-E-D", "CE"]], ["cup", ["DFEG", "triad", "C-D-E"]]] },
    boss: ["CEDF", "C-D-E", "DFEG", "E-F-G", "CCCC", "G-F-E", "FEG", "triads"],
  },
  {
    n: 902, kind: "ferryman", setting: "river", at: [1200, 95], hand: "r", from: [9, 11], weather: "fog",
    name: "The crossing in the fog", idea: "Fourths, fifths and Jingle Bells", short: "Ferryman",
    names: ["Perfect 4th (melodic)", "Perfect 5th (melodic)", "G pentascale", "Deck the Halls"],
    warm: { name: "Something on the water", foes: [["frog", ["CF", "FCF", "GAB"]], ["frog", ["GCG", "EEE", "CDE"]], ["bat", ["CG", "DCB", "FC"]], ["frog", ["CGCG", "GFED", "EDC"]], ["operaghost", ["GABCD", "CFCF", "GC"]]] },
    boss: ["FCF", "GABCD", "CGCG", "EGCDE", "DCBAG", "CFCF", "GFED", "CDEC"],
  },
  {
    n: 903, kind: "quartet", setting: "cemetery", at: [1390, 92], side: "left", hand: "r", from: [13], weather: "fog",
    name: "The quartet behind the chapel", idea: "Minor: A and D, played four ways at once", short: "Quartet",
    names: ["Minor 3rd (melodic)", "A minor five-finger", "D minor five-finger"],
    warm: { name: "Tuning up", foes: [["skeleton", ["DF", "ABC", "DEF"]], ["mummy", ["FDF", "CDE", "FGA"]], ["skeleton", ["EDCB", "AGFE", "DF"]], ["bat", ["ABC", "FGA", "CDE"]], ["skeleton", ["DEFGA", "ABCDE", "FDF"]]] },
    boss: ["ABCDE", "DFDF", "DEFGA", "EDCB", "AGFE", "FDF", "ABC", "FGA"],
  },
  {
    n: 904, kind: "countess", setting: "maze", at: [1140, 535], hand: "r", from: [14], weather: null,
    name: "The Countess's own garden", idea: "Five fingers on G and F, the C major scale", short: "Countess",
    names: ["G major five-finger", "F major five-finger", "C major scale"],
    warm: { name: "Mind the topiary", foes: [["hedgehog", ["GAB", "FGA", "CDEF"]], ["soldier", ["EFG", "EDC", "GAB"]], ["hedgehog", ["DCBA", "CBAG", "FGA"]], ["mouse", ["CDEF", "GAB", "EDC"]], ["soldier", ["GABCD", "FGABC", "EFG"]]] },
    boss: ["GABCD", "FGABC", "scale", "DCBA", "CBAG", "down", "CDEF", "EFG"],
  },
  {
    n: 905, kind: "conductor", setting: "opera", at: [1385, 383], side: "left", hand: "r", from: [15], weather: null,
    name: "The silent performance", idea: "Ode to Joy, octaves and a chord, in time", short: "Conductor",
    names: ["Ode to Joy", "Octave (melodic)", "C major triad"],
    warm: { name: "Overture", foes: [["operaghost", ["EEF", "GFE", "CC"]], ["operaghost", ["CCDE", "DEE", "FED"]], ["skeleton", ["EEFG", "cCc", "GFED"]], ["operaghost", ["FGGF", "triad", "EEF"]], ["bat", ["CC", "DEE", "GFE"]]] },
    boss: ["EEFG", "GFED", "CCDE", "cCc", "FGGF", "EEFGGFED", "triads", "DEE"],
  },
];
const AT = [880, 1030, 1180, 1330, 1480];                  // where the street's five stand

// the stops as levels, ready to play: compiled as any level is (levels.js), from the phrases of the levels they borrow
export function compileStops(cfg, data, partials, settings, compileLevel) {
  const levels = data.levels || data;
  return STOPS.map((S) => {
    const phrases = {};
    for (const n of S.from) Object.assign(phrases, levels.find((l) => l.n === n).phrases);
    const raw = {
      n: S.n, name: S.name, setting: S.setting, hand: S.hand, idea: S.idea, names: S.names, letters: false, pace: 1.14, weather: S.weather,
      boss: cfg.enemies[S.kind].name, strength: STRENGTH, stop: true, kind: S.kind, phrases,
      waves: [
        { name: S.warm.name, foes: S.warm.foes.map(([kind, notes], i) => ({ kind, at: AT[i], notes })) },
        { name: cfg.enemies[S.kind].name, foes: [{ kind: S.kind, at: 1300, notes: S.boss, plain: true }] },
      ],
    };
    return { ...compileLevel(cfg, raw, partials, settings), recruit: null };
  });
}

/* ------------------------------------------------------------------------------------------ the run -- */
export const stopsOpen = (run) => !!run && Array.isArray(run.won) && run.won.includes(OPENS);
export const beaten = (run, n) => !!run && Array.isArray(run.bosses) && run.bosses.includes(n);
// after a stop: what afterLevel keeps (experience, the bag, who came back, coins, the staff, the best), the stop
// marked beaten, a card the first time; never the levels won or reached
export function afterStop(cfg, run, n, s, offer) {
  run.xp = { ...s.xp };
  if (s.bag) run.bag = { ...run.bag, ...s.bag };
  if (s.won || cfg.allies.goneOnFall) {
    const lived = new Set(s.allies.map((a) => a.id));
    run.fallen += run.allies.filter((a) => !lived.has(a.id)).length;
    run.allies = run.allies.filter((a) => lived.has(a.id));
  }
  keepSide(cfg, run, s);                                     // his side as it leaves the stop, won or lost (campaign.js)
  if (!s.won) { run.falls++; return; }
  const first = !beaten(run, n);
  run.staff = s.staff;
  run.gold += s.gold.total;
  const b = run.best[n];
  if (!b || s.accuracy > b.acc) run.best[n] = { acc: s.accuracy, time: s.time };
  run.todo = run.todo.filter((t) => !/^(cards|recruit):/.test(t));
  run.bosses = [...(run.bosses || []), ...(first ? [n] : [])];
  if (first) { run.todo.push("cards:" + n); offer(cfg, run, n); }
}

/* ------------------------------------------------------------------------------------------ the map -- */
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
// a small picture of each of them, in the round window of his stop
const EMBLEM = {
  waiter: `<ellipse cy="12" rx="22" ry="6" fill="#c9d2e4" stroke="#080a24" stroke-width="2.5"/><path d="M-9-6h18l-3 15h-12z" fill="#fff6e0" stroke="#080a24" stroke-width="2.5"/><path d="M9-2q8 0 6 7-1 3-5 3" fill="none" stroke="#080a24" stroke-width="2.5"/><path d="M-4-10q-4-6 0-10M3-11q-4-6 0-10" fill="none" stroke="#e8dcc8" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`,
  ferryman: `<path d="M-16 22L10-20" stroke="#6b4a2a" stroke-width="4" stroke-linecap="round"/><path d="M10-20h10v6" fill="none" stroke="#080a24" stroke-width="2.5"/><circle cx="20" cy="2" r="16" fill="#ffd27a" opacity=".22"/><rect x="13" y="-8" width="14" height="18" rx="3" fill="#ffe6a0" stroke="#080a24" stroke-width="2.5"/><path d="M12-10h16" stroke="#080a24" stroke-width="3"/><path d="M-26 16q10-5 20 0t20 0" fill="none" stroke="#c9d2e4" stroke-width="2.4" opacity=".7"/>`,
  quartet: `<g transform="rotate(-30)"><ellipse cy="8" rx="11" ry="13" fill="#b0562a" stroke="#080a24" stroke-width="2.5"/><ellipse cy="-8" rx="8" ry="9" fill="#b0562a" stroke="#080a24" stroke-width="2.5"/><path d="M0-16v-14" stroke="#3a2010" stroke-width="4" stroke-linecap="round"/><path d="M-3 2h6" stroke="#080a24" stroke-width="2"/></g><path d="M-22-14L20 18" stroke="#fff6e0" stroke-width="2.4" stroke-linecap="round"/>`,
  countess: `<path d="M0-24c14 8 20 30 16 40h-32c-4-10 2-32 16-40z" fill="#3f9256" stroke="#080a24" stroke-width="2.5"/><circle cx="-6" cy="-4" r="4" fill="#58b56a"/><circle cx="6" cy="6" r="4" fill="#58b56a"/><circle cx="-2" cy="12" r="3" fill="#ff8fb1"/><path d="M4-6l18-12a22 22 0 0 1 2 22z" fill="#ffd9e6" stroke="#080a24" stroke-width="2.2"/><path d="M4-6l20 0M4-6l16 8" stroke="#c8415a" stroke-width="1.4"/>`,
  conductor: `<path d="M-20 18L16-18" stroke="#fff6e0" stroke-width="3" stroke-linecap="round"/><circle cx="-14" cy="12" r="8" fill="#ffffff" stroke="#080a24" stroke-width="2.5"/><path d="M8 6v14M8 6l8-3v14" fill="none" stroke="#d0c4ff" stroke-width="2.6"/><ellipse cx="5" cy="20" rx="4" ry="3" fill="#d0c4ff"/><ellipse cx="13" cy="17" rx="4" ry="3" fill="#d0c4ff"/>`,
};
const CROWN = `<path d="M-15-2l4-13 6 7 5-11 5 11 6-7 4 13z" fill="#f2bd3f" stroke="#080a24" stroke-width="2.5" stroke-linejoin="round"/><circle cy="-15" r="2.6" fill="#ff6b81"/>`;
const PADLOCK = `<rect x="-9" y="-3" width="18" height="14" rx="3" fill="#8a7a5a" stroke="#080a24" stroke-width="2.5"/><path d="M-5-3v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#080a24" stroke-width="2.5"/>`;
const TICK = `<circle r="14" fill="#1f9a58" stroke="#080a24" stroke-width="3"/><path d="M-6 0l4 5 8-10" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`;
// the stops on the first map: crowned, no number; dim and locked until level 15 is won, a tick once beaten
export function stopMarks(run, sel, pre = "") {
  const open = stopsOpen(run);
  return STOPS.map(({ n, kind, at: [x, y], short, side }) => {
    const me = open && n === sel, done = beaten(run, n), R = me ? 40 : 34;
    let s = `<g class="bs ${open ? "open" : "shut"} ${me ? "sel" : ""}" data-n="${open ? n : ""}" data-kind="${kind}" ${open ? 'data-nav="pick"' : ""} ${me ? "data-first" : ""} transform="translate(${x} ${y})">`;
    if (open) s += `<circle r="86" fill="url(#${pre}ml)" opacity=".8"/>`;
    s += `<circle r="${R + 5}" fill="#080a24"/><circle class="ring" r="${R}" fill="${open ? "#5a1a2c" : "#2a1a2a"}" stroke="${me ? "#ffe9b0" : open ? "#d9a441" : "#6a5a4a"}" stroke-width="${me ? 6 : 4}"/>`;
    s += `<g transform="scale(${R / 34})" opacity="${open ? 1 : 0.4}">${EMBLEM[kind]}</g>`;
    s += `<g transform="translate(0 ${-R - 2})">${CROWN}</g>`;
    s += side === "left" ? `<text class="nm bsn" x="${-R - 12}" y="7" text-anchor="end">${esc(short)}</text>` : `<text class="nm bsn" y="${R + 22}" text-anchor="middle">${esc(short)}</text>`;
    if (!open) s += `<g transform="translate(${-R * 0.74} ${-R * 0.7})">${PADLOCK}</g>`;
    if (done) s += `<g transform="translate(${R * 0.78} ${-R * 0.7})">${TICK}</g>`;
    return s + "</g>";
  }).join("");
}
export const stopAt = (n) => STOPS.find((S) => S.n === n) || null;
