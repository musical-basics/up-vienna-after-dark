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
  Y: { name: "The Fen Candle", colour: "#ffc46a", deep: "#8a4a1c", boss: true },
  Z: { name: "The Wisp Wheel", colour: "#8af0ff", deep: "#1c5a6a", boss: true },
  V: { name: "The Lantern Queen", colour: "#ff9ad8", deep: "#7a2a5a", boss: true },
  W: { name: "The Great Wisp", colour: "#b8ffd0", deep: "#1c6a4a", boss: true },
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
  // the deep fen: in along the top from the fair, down past the Fen Candle's mere, back along the middle, and along the
  // bottom to the drowned mill, where the way goes on into the drowned country
  { n: 16, name: "The Sunken Chapel", section: "A", at: [120, 160] },
  { n: 17, name: "The Bog Oak", section: "C", at: [370, 120] },
  { n: 18, name: "Mist Pools", section: "B", at: [620, 165] },
  { n: 19, name: "The Cranberry Bog", section: "C", at: [870, 120] },
  { n: 20, name: "The Wax Mere", section: "Y", at: [1130, 160], boss: true },
  { n: 21, name: "The Duck Decoys", section: "B", at: [1320, 320] },
  { n: 22, name: "The Smokehouse", section: "B", at: [1090, 345] },
  { n: 23, name: "The Quaking Bog", section: "D", at: [840, 360] },
  { n: 24, name: "The Fowler's Hide", section: "C", at: [590, 315] },
  { n: 25, name: "The Old Sluice", section: "A", at: [345, 345] },
  { n: 26, name: "Bittern Reeds", section: "B", at: [120, 470] },
  { n: 27, name: "The Log Bridge", section: "C", at: [355, 545] },
  { n: 28, name: "The Hag Stones", section: "D", at: [600, 500] },
  { n: 29, name: "The Lantern Buoys", section: "B", at: [850, 550] },
  { n: 30, name: "The Drowned Mill", section: "Z", at: [1120, 500], boss: true },
  // the drowned country: along the bottom, up the far side, back along the top past the Lantern Court, and in along
  // the middle to the starlit mere
  { n: 31, name: "The Drowned Village", section: "A", at: [140, 550] },
  { n: 32, name: "The Bell in the Mere", section: "C", at: [385, 515] },
  { n: 33, name: "Glowworm Grotto", section: "D", at: [625, 560] },
  { n: 34, name: "The Peat Barge", section: "B", at: [870, 515] },
  { n: 35, name: "Lychgate Mound", section: "B", at: [1110, 555] },
  { n: 36, name: "Frogspawn Shallows", section: "C", at: [1310, 420] },
  { n: 37, name: "The Rush Weavers", section: "B", at: [1300, 205] },
  { n: 38, name: "The Salt Pans", section: "C", at: [1065, 130] },
  { n: 39, name: "The Moth Fen", section: "D", at: [825, 170] },
  { n: 40, name: "The Lantern Court", section: "V", at: [565, 135], boss: true },
  { n: 41, name: "The Otter Holt", section: "B", at: [310, 175] },
  { n: 42, name: "The Fen Orchard", section: "C", at: [115, 290] },
  { n: 43, name: "Kingfisher Bank", section: "A", at: [360, 355] },
  { n: 44, name: "The Floating Island", section: "B", at: [620, 340] },
  { n: 45, name: "The Starlit Mere", section: "D", at: [885, 355] },
  // the wisps' heart: the spiral causeway winding in, and at its middle the heart of the lights
  { n: 46, name: "The Spiral Causeway", section: "B", at: [170, 515] },
  { n: 47, name: "The Ring of Lights", section: "C", at: [500, 545] },
  { n: 48, name: "The Wisp Nursery", section: "B", at: [860, 480] },
  { n: 49, name: "The Last Island", section: "B", at: [1010, 260] },
  { n: 50, name: "The Heart of the Lights", section: "W", at: [640, 290], boss: true },
].map((S) => ({ ...S, page: PAGES.findIndex((P) => S.n >= P.from && S.n <= P.to) }));
export const pageOfStop = (n) => Math.max(0, PAGES.findIndex((P) => n >= P.from && n <= P.to));
