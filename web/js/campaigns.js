// The campaigns on the title: Vienna's levels, and the piece campaigns, each one piece of music played through a
// country of its own beyond the city (Für Elise in the forest, Feux follets on the night marsh). Each keeps its own
// run (where you are, your coins, your cards) under its own key, on this browser and on the account (saves.js); the
// wizards, the shop and the cards are the same game's.
//
// A piece campaign is one entry here: its levels file (written by its tool from the score, tools/<piece>_phrases.py),
// its run key, the word for its map and the line under the title, and `piece: true`. Its map is a book of
// piece-map.js (elise-map.js, feux-map.js), named in game.js by the campaign's id; its places are drawn in
// art/toys-*.js like any place. `gate`: the road never goes past a boss not beaten yet (campaign.js revive).
// `beaten`: the head of the page after each boss, by level (without it, Vienna's).
// `open`: the last level that is out. The levels after it are made and tested (their data, places and bosses are all
// here) but held back: the game never sees them, so its map, its last level and every run end there, as if the file
// stopped at `open`. Raised (or taken away), they are out, with nothing else to change.
export const CAMPAIGNS = {
  vienna: {
    id: "vienna", name: "Vienna", levels: "data/levels.json", run: "vienna-after-dark-run", runKey: "vienna-after-dark-run",
    tag: "The city is asleep. Something is walking in from the fields.", map: "Street map",
  },
  elise: {
    id: "elise", name: "Für Elise", levels: "data/elise-levels.json", run: "vienna-after-dark-elise-run", runKey: "vienna-after-dark-elise-run",
    tag: "Past the city gate, the forest is humming a tune you know.", map: "Forest map", piece: true, gate: true,
    // the head of the page after its bosses (it showed Vienna's bells and carousel until Dec 5 2026)
    beaten: { 10: "The music box winds down", 20: "The cuckoo is still" },
  },
  feux: {
    id: "feux", name: "Feux follets", levels: "data/feux-levels.json", run: "vienna-after-dark-feux-run", runKey: "vienna-after-dark-feux-run",
    tag: "Out on the night marsh, little lights are dancing. They want to be followed.", map: "Marsh map", piece: true, gate: true,
    open: 50,                                         // all fifty out (Dec 6 2026, his "Good, release 31 to 50" on #2309); 16 to 30 went first (#4135)
    // the head of the page after a boss is beaten (Vienna's lines are the street's: the bells, the carousel, the fields)
    beaten: { 10: "The lantern is out", 20: "The candle is snuffed", 30: "The wheel stands still", 40: "The queen's lamps are out", 50: "The lights go home" },
  },
};
export const campaignOf = (id) => CAMPAIGNS[id] || CAMPAIGNS.vienna;
// a campaign that plays one piece through a map of its own (not Vienna's streets)
export const isPiece = (id) => !!(CAMPAIGNS[id] && CAMPAIGNS[id].piece);
// a campaign's levels file as the game is to see it: only its levels up to `open` (to `upTo`, if given)
export const released = (id, data, upTo = CAMPAIGNS[id]?.open) => (data && upTo ? { ...data, levels: data.levels.filter((l) => l.n <= upTo) } : data);
