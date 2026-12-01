// The three art directions, loaded when first looked at.
export const ARTS = [
  { n: 1, name: "Vienna by Night", load: async (o) => (await import("./night.js")).create(o) },
  { n: 2, name: "Paper Theatre", load: async (o) => (await import("./paper.js")).create(o) },
  { n: 3, name: "Lamplit Toys", load: async (o) => (await import("./toys.js")).create(o) },
];
