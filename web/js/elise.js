// Für Elise in the forest beyond the city gate: its stops, the parts of the piece they play and the pages of its map.
// The campaigns themselves (Vienna, Für Elise, Feux follets: levels file, run key, title words) are in campaigns.js,
// and are named here too, as they always were.
export { CAMPAIGNS, campaignOf } from "./campaigns.js";

// The forest path: twenty stops in the order you walk them, coloured by the part of the piece each
// one plays, on two pages: the way from the city gate to the Music Box clearing (1 to 10), and the
// deep wood beyond it, from the last lantern to the Cuckoo Clock's glade (11 to 20). Each page is
// drawn on its own 1440 by 640 sheet; `at` is where a stop stands on its page. Where a stop's
// level is not made yet, it waits on the map, dark.
export const SECTIONS = {
  A: { name: "The theme", colour: "#7fd39a", deep: "#2f7a4c" },
  B: { name: "F major", colour: "#f0b04a", deep: "#9a6418" },
  C: { name: "A minor", colour: "#c48ae6", deep: "#6a3a8c" },
  X: { name: "The music box", colour: "#ff7a6a", deep: "#a3322d", boss: true },
  Y: { name: "The cuckoo clock", colour: "#ffc46a", deep: "#8a4a1c", boss: true },
};
export const PAGES = [
  { name: "The Forest Path", short: "From the city gate to the Music Box", from: 1, to: 10 },
  { name: "The Deep Wood", short: "From the last lantern to the Cuckoo Clock", from: 11, to: 20 },
];
export const STOPS = [
  { n: 1, name: "Meadow Gate", section: "A", at: [150, 520] },
  { n: 2, name: "Brookside", section: "A", at: [300, 410] },
  { n: 3, name: "Willow Ford", section: "A", at: [450, 500] },
  { n: 4, name: "Fern Hollow", section: "B", at: [590, 380] },
  { n: 5, name: "The Mill Race", section: "B", at: [740, 455] },
  { n: 6, name: "The Bramble Hedge", section: "C", at: [835, 315] },
  { n: 7, name: "Owl's Watch", section: "C", at: [985, 380] },
  { n: 8, name: "The Woodcutter's Hut", section: "B", at: [1075, 245] },
  { n: 9, name: "Misty Stair", section: "C", at: [1215, 300] },
  { n: 10, name: "The Music Box Clearing", section: "X", at: [1135, 85], boss: true },
  { n: 11, name: "The Last Lantern", section: "B", at: [150, 520] },
  { n: 12, name: "Foxglove Bank", section: "A", at: [295, 410] },
  { n: 13, name: "The Badger Sett", section: "B", at: [455, 505] },
  { n: 14, name: "Hollow Oak", section: "C", at: [600, 370] },
  { n: 15, name: "Moonlit Tarn", section: "B", at: [765, 470] },
  { n: 16, name: "The Standing Stones", section: "C", at: [855, 300] },
  { n: 17, name: "The Charcoal Kiln", section: "C", at: [1005, 395] },
  { n: 18, name: "The Rope Bridge", section: "B", at: [1090, 240] },
  { n: 19, name: "Frost Hollow", section: "C", at: [1245, 315] },
  { n: 20, name: "Cuckoo Clock Glade", section: "Y", at: [1165, 90], boss: true },
].map((S) => ({ ...S, page: PAGES.findIndex((P) => S.n >= P.from && S.n <= P.to) }));
export const pageOfStop = (n) => Math.max(0, PAGES.findIndex((P) => n >= P.from && n <= P.to));
