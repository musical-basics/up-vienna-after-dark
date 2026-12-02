// Campaign definitions: Vienna After Dark (50-level main campaign) and
// Für Elise: The Enchanted Forest (10 woodland levels + Maestro Boss).
export const CAMPAIGNS = {
  vienna: {
    id: "vienna",
    name: "Vienna After Dark",
    short: "Vienna (50)",
    title: "<span>Vienna</span><em>After Dark</em>",
    tag: "The city is asleep. Something is walking in from the fields.",
    mapLabel: "Street map",
    levelsUrl: "data/levels.json",
    runKey: "vienna-after-dark-run",
  },
  furelise: {
    id: "furelise",
    name: "Für Elise: Enchanted Forest",
    short: "Für Elise (10 + Boss)",
    title: "<span>Für Elise</span><em>Enchanted Forest</em>",
    tag: "Beethoven's woodland nocturne. Master every theme, run, and bass pulse.",
    mapLabel: "Forest map",
    levelsUrl: "data/furelise-levels.json",
    runKey: "vienna-after-dark-furelise-run",
  },
};
