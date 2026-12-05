// The campaigns on the title: Vienna's levels, and the piece campaigns, each one piece of music played through a
// country of its own beyond the city (Für Elise in the forest, Feux follets on the night marsh). Each keeps its own
// run (where you are, your coins, your cards) under its own key, on this browser and on the account (saves.js); the
// wizards, the shop and the cards are the same game's.
//
// A piece campaign is one entry here: its levels file (written by its tool from the score, tools/<piece>_phrases.py),
// its run key, the word for its map and the line under the title, and `piece: true`. Its map is a book of
// piece-map.js (elise-map.js, feux-map.js), named in game.js by the campaign's id; its places are drawn in
// art/toys-*.js like any place. `gate`: the road never goes past a boss not beaten yet (campaign.js revive).
export const CAMPAIGNS = {
  vienna: {
    id: "vienna", name: "Vienna", levels: "data/levels.json", run: "vienna-after-dark-run", runKey: "vienna-after-dark-run",
    tag: "The city is asleep. Something is walking in from the fields.", map: "Street map",
  },
  elise: {
    id: "elise", name: "Für Elise", levels: "data/elise-levels.json", run: "vienna-after-dark-elise-run", runKey: "vienna-after-dark-elise-run",
    tag: "Past the city gate, the forest is humming a tune you know.", map: "Forest map", piece: true, gate: true,
  },
  feux: {
    id: "feux", name: "Feux follets", levels: "data/feux-levels.json", run: "vienna-after-dark-feux-run", runKey: "vienna-after-dark-feux-run",
    tag: "Out on the night marsh, little lights are dancing. They want to be followed.", map: "Marsh map", piece: true, gate: true,
  },
};
export const campaignOf = (id) => CAMPAIGNS[id] || CAMPAIGNS.vienna;
// a campaign that plays one piece through a map of its own (not Vienna's streets)
export const isPiece = (id) => !!(CAMPAIGNS[id] && CAMPAIGNS[id].piece);
