// The seven bosses Lionel approved from the plan (docs/vienna-after-dark/plan100.html; Brief #3808, "just put them
// all in"). boss.js takes each one's entrance, phases and end from here, as it has the Bellringer's, the Baron's and
// the King's; core.js hands their own flights (bosses/spells.js) here. Numbers: numbers.js. Looks: art/toys-bosses*.js.
// Where they are: the Governess is level 40, the Great Snow Mummy level 50, the other five boss stops on the first
// street map (boss-stops.js). Down the Danube (map 8) adds two of its own: the Toll Knight, level 110, and the Lake
// Serpent, level 120.
import { governess } from "./governess.js";
import { snowmummy } from "./snowmummy.js";
import { ferryman } from "./ferryman.js";
import { waiter } from "./waiter.js";
import { countess } from "./countess.js";
import { quartet } from "./quartet.js";
import { conductor } from "./conductor.js";
import { tollknight } from "./tollknight.js";
import { serpent } from "./serpent.js";
import { FLY } from "./spells.js";

export const BOSSES = { governess, snowmummy, ferryman, waiter, countess, quartet, conductor, tollknight, serpent };
export function flyOwn(g, s, h) {
  if (FLY[s.fly]) return FLY[s.fly](g, s, h);
  const i = g.spells.indexOf(s);
  if (i >= 0) g.spells.splice(i, 1);
}
