// The two campaigns on the title: Vienna's fifty levels, and Für Elise in the forest
// beyond the city gate. Each keeps its own run (where you are, your coins, your cards);
// the wizards, the shop and the cards are the same game's.
export const CAMPAIGNS = {
  vienna: {
    id: "vienna", name: "Vienna", levels: "data/levels.json", run: "vienna-after-dark-run", runKey: "vienna-after-dark-run",
    tag: "The city is asleep. Something is walking in from the fields.", map: "Street map",
  },
  elise: {
    id: "elise", name: "Für Elise", levels: "data/elise-levels.json", run: "vienna-after-dark-elise-run", runKey: "vienna-after-dark-elise-run",
    tag: "Past the city gate, the forest is humming a tune you know.", map: "Forest map",
  },
};
export const campaignOf = (id) => CAMPAIGNS[id] || CAMPAIGNS.vienna;

// The forest path: ten stops and the clearing, in the order you walk them, coloured by
// the part of the piece each one plays. Where a stop's level is not made yet, it waits
// on the map, dark.
export const SECTIONS = {
  A: { name: "The theme", colour: "#7fd39a", deep: "#2f7a4c" },
  B: { name: "F major", colour: "#f0b04a", deep: "#9a6418" },
  C: { name: "A minor", colour: "#c48ae6", deep: "#6a3a8c" },
  X: { name: "The music box", colour: "#ff7a6a", deep: "#a3322d" },
};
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
  { n: 10, name: "The Last Lantern", section: "B", at: [1290, 190] },
  { n: 11, name: "The Music Box Clearing", section: "X", at: [1135, 85], boss: true },
];
