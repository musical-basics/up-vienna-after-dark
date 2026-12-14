// the letters of js/input.js, read from its text (the module itself wants a page)
import fs from "node:fs";
const m = /export const QWERTY = (\{[^}]+\})/.exec(fs.readFileSync(new URL("../js/input.js", import.meta.url), "utf8"));
export const QWERTY = Object.fromEntries([...m[1].matchAll(/(\w+): (\d+)/g)].map(([, k, v]) => [k, +v]));
