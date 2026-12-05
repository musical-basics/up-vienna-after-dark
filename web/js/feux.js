// Feux follets on the night marsh: its stops, the parts of the piece they play and the pages of its map
// (feux-map.js draws them). The campaign itself (levels file, run key, title words) is in campaigns.js; its levels
// are made from the score by tools/feux_phrases.py, its places are in marsh.js and art/toys-marsh*.js.
//
// The way across the marsh: fifty stops in the order you walk them, coloured by the part of the piece each one plays,
// on four pages of fifteen, fifteen, fifteen and five: the marsh edge, from the bog gate to the firefly fair (1 to
// 15); the deep fen (16 to 30); the drowned country (31 to 45); and the wisps' heart (46 to 50). Each page is drawn on
// its own 1440 by 640 sheet; `at` is where a stop stands on its page. A stop whose level is not made yet waits on the
// map, dark.
export const SECTIONS = {
  A: { name: "The opening runs", colour: "#7fe0b0", deep: "#2a7a5a" },
  B: { name: "The double notes", colour: "#f0b04a", deep: "#9a6418" },
  C: { name: "Leaps and runs", colour: "#c48ae6", deep: "#6a3a8c" },
  D: { name: "Three sharps", colour: "#6ab8ff", deep: "#24508a" },
  X: { name: "The Hollow Lantern", colour: "#e8ff7a", deep: "#5a6a1c", boss: true },
};
export const PAGES = [
  { name: "The Marsh Edge", short: "From the bog gate to the firefly fair", from: 1, to: 15 },
  { name: "The Deep Fen", short: "Past the sunken chapel, deeper in", from: 16, to: 30 },
  { name: "The Drowned Country", short: "Where the old villages went under", from: 31, to: 45 },
  { name: "The Wisps' Heart", short: "Where the little lights come from", from: 46, to: 50 },
];
// the marsh edge: along the bottom from the gate, up by the ferry, back along the middle to the wisps' hollow, and
// along the top to the fair, where the way goes on into the fen
export const STOPS = [
  { n: 1, name: "The Bog Gate", section: "A", at: [120, 548] },
  { n: 2, name: "Reed Bed Path", section: "B", at: [355, 500] },
  { n: 3, name: "The Boardwalk", section: "A", at: [590, 558] },
  { n: 4, name: "Cattail Creek", section: "A", at: [830, 510] },
  { n: 5, name: "The Peat Cuttings", section: "C", at: [1070, 556] },
  { n: 6, name: "Heron Pool", section: "A", at: [1310, 470] },
  { n: 7, name: "The Lantern Ferry", section: "C", at: [1110, 330] },
  { n: 8, name: "Toad Hollow", section: "C", at: [870, 330] },
  { n: 9, name: "The Rush Hut", section: "A", at: [625, 300] },
  { n: 10, name: "The Wisp Hollow", section: "X", at: [355, 318], boss: true },
  { n: 11, name: "The Eel Weir", section: "B", at: [120, 190] },
  { n: 12, name: "Osier Island", section: "B", at: [370, 125] },
  { n: 13, name: "The Stilt Mill", section: "A", at: [620, 150] },
  { n: 14, name: "Moss Hummocks", section: "B", at: [870, 110] },
  { n: 15, name: "The Firefly Fair", section: "C", at: [1120, 140] },
].map((S) => ({ ...S, page: PAGES.findIndex((P) => S.n >= P.from && S.n <= P.to) }));
export const pageOfStop = (n) => Math.max(0, PAGES.findIndex((P) => n >= P.from && n <= P.to));
