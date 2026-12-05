// What the wizard's cards come to: one plain list of numbers, worked out before a
// level begins. Pure; every number is in config.js.

// A card has no last level (Lionel: "we shouldn't have any limits on the number of upgrades that you can put to any
// particular card because otherwise it runs out of cards and then the game gets bugs out"): its level is how many times
// it was taken, and its numbers go on past the end of its lists (valueAt)
export const levelOfCard = (cfg, cards, id) => (cfg.cards.list[id] ? Math.max(0, (cards && cards[id]) | 0) : 0);
// the levels a card's lists spell out (its longest list); past them valueAt goes on
export const mostOf = (cfg, id) => Math.max(...Object.values(cfg.cards.list[id]).map((v) => (Array.isArray(v) ? v.length : 0)));

// A key its words show as a share ({key%}): a range, a slow, a splash, a shield, a pace
const shareKey = (K, key) => Object.values(K).some((s) => typeof s === "string" && s.includes("{" + key + "%}"));
// from `last` toward `limit`, `k` levels past the list, never there: the first level on goes as far as the list's own
// last step (or 3/5 of the way left, when that step is more), and every level after it less (the way left over 1 + s k)
function toward(last, limit, step, k) {
  const gap = limit - last, g = Math.abs(gap), d = Math.abs(step);
  if (!g || Math.sign(gap) !== Math.sign(step)) return last;
  const s = d < g ? Math.min(1.5, Math.max(0.1, d / (g - d))) : 1.5;
  return limit - gap / (1 + s * k);
}
// A card's number for `key` at a level (1 is its first): THE ONE PLACE a card's lists are read. Within its list it is
// the list's number; past the end it goes on:
//   a plain amount (damage, health, mana, burn, stars) by the list's last step, or its average step when the last is
//     none; a list of whole numbers stays whole (a count goes up by one once it has earned one);
//   a share (shown as {key%}) toward a ceiling it never reaches, each level less: halfway from its last to all of it,
//     unless the card's `grow` says another;
//   a number that falls (seconds between two strikes) toward a floor it never reaches, each level less: half its last,
//     unless `grow` says another.
// A card's `grow` (config.js) names the keys the rule would get wrong: a number is the ceiling (or floor) to go toward;
// "stay" keeps the last number (it is everything already); { most } goes on as an amount but no further than most (a
// count of things on the screen at once); { step } goes on by that step, a share too (a boost with no natural ceiling,
// as "hit {share%} harder"). A key that is no list (a radius, a time) is the same at every level.
export function valueAt(cfg, id, key, level) {
  const K = cfg.cards.list[id], v = K && K[key];
  if (!Array.isArray(v) || !v.length) return v;
  const n = Math.max(1, Math.floor(level) || 1), len = v.length, last = v[len - 1];
  if (n <= len) return v[n - 1];
  const hint = K.grow && K.grow[key], k = n - len;
  if (hint === "stay" || len < 2) return last;
  const step = (hint && hint.step) || last - v[len - 2] || (last - v[0]) / (len - 1);
  if (!step) return last;
  const limit = typeof hint === "number" ? hint : hint && typeof hint === "object" ? null : step < 0 ? last / 2 : shareKey(K, key) && last < 1 ? (1 + last) / 2 : null;
  if (limit != null) return toward(last, limit, step, k);
  let x = last + step * k;
  if (hint && hint.most != null) x = step > 0 ? Math.min(hint.most, x) : Math.max(hint.most, x);
  return v.every(Number.isInteger) ? Math.floor(x + 1e-9) : Math.round(x * 1000) / 1000;
}

export const wizardOf = (cfg, n) => cfg.wizards[n] || cfg.wizards[1];
export function powersOf(cfg, cards = {}, staff = 0, shoes = null, wizard = 1, shop = {}) {
  const Z = wizardOf(cfg, wizard), tenth = (v) => Math.round(v * 10) / 10;
  const U = cfg.shop.upgrades, own = (id) => Math.min(U[id].most, (shop && shop[id]) | 0) * U[id].gives, lv = (id) => levelOfCard(cfg, cards, id);
  const at = (id, key, base) => { const n = lv(id); return n ? valueAt(cfg, id, key, n) : base; };
  const D = cfg.drops.staff, better = Math.min(D.most, staff | 0);
  return {
    cards: { ...cards }, staff: better, wizard: cfg.wizards[wizard] ? +wizard : 1, body: Z, spell: Z.spell, S: cfg.spells[Z.spell], priest: !!Z.priest,
    damage: tenth(cfg.fireball.damage * Z.damage + at("force", "damage", 0) + better * D.damage + own("staff")),
    attack: Z.attack, exp: Z.exp, life: Z.hp,
    range: cfg.wizard.range * (1 + at("reach", "range", 0)),
    splash: lv("splash") ? { share: at("splash", "share", 0), radius: at("splash", "radius", 0) } : null,
    red: lv("red") ? { burn: at("red", "burn", 0), time: at("red", "time") } : null,
    blue: lv("blue") ? { slow: at("blue", "slow", 0), time: at("blue", "time") } : null,
    purple: lv("purple") ? { per: at("purple", "per", 0), most: at("purple", "most", 0), time: at("purple", "time") } : null,
    fires: ["red", "blue", "purple"].filter((id) => lv(id)),
    hp: at("health", "hp", 0), mana: at("mana", "max", 0), trickle: at("well", "trickle", 0),
    sword: { damage: cfg.sword.damage + at("sword", "damage", 0) + own("sword"), every: at("sword", "every", cfg.sword.every) },
    shield: Math.min(0.85, cfg.shield + at("shield", "share", 0) + own("shield")),
    quick: Z.walk * (1 + (shoes != null && shoes > 0 ? cfg.shoes.step * Math.min(cfg.shoes.most, shoes) : at("shoes", "quick", 0))),
    near: own("purse") + Math.max(cfg.coins.near * Z.pickup, at("magnet", "near", 0) * Math.max(1, Z.pickup * 0.8)), sip: at("magnet", "mana", 0),
    bird: lv("bird") ? { damage: at("bird", "damage"), every: at("bird", "every") } : null,
    star: lv("star") ? { n: at("star", "n"), damage: at("star", "damage"), every: at("star", "every"), radius: at("star", "radius") } : null,
    cloud: lv("cloud") ? { n: at("cloud", "n"), damage: at("cloud", "damage"), every: at("cloud", "every"), near: at("cloud", "near"), speed: at("cloud", "speed"), off: at("cloud", "off") } : null,
    cat: lv("cat") ? { damage: at("cat", "damage"), every: at("cat", "every"), speed: at("cat", "speed"), near: at("cat", "near"), reach: at("cat", "reach") } : null,
    healEvery: at("balm", "secs", cfg.allies.healEvery),
    heal: cfg.allies.heal + at("chorus", "heal", 0) + own("heal"),
    drill: at("drill", "share", 0), hardy: at("hardy", "share", 0),      // his soldiers hit so much harder, and have so much more health (not converts)
    ghosts: Object.fromEntries(Object.keys(cfg.ghosts).map((who) => [who, ghostOf(cfg, who, shop && shop[who])])),
  };
}
// a ghost after so many of his steps in the shop: what a knock (a golden bolt) is worth, and the seconds before he can
// be called again
export function ghostOf(cfg, who, steps = 0) {
  const K = cfg.ghosts[who], U = cfg.shop.upgrades[who], n = U ? Math.max(0, Math.min(U.most, steps | 0)) : 0, key = (U && U.grows) || "damage";
  const out = { again: n ? U.again[n - 1] : K.again, steps: n };
  if (K[key] != null) out[key] = n ? U[key][n - 1] : K[key];      // (Chopin hits nobody: his steps grow his heal)
  return out;
}

// a card's words at a level: {damage} is that level's number, {share%} as a share
// (the priest's notes turn instead of burning: a card may say so in words of its own, under the name of his spell).
// Past its lists a number may have more decimals than a list's: two at most are shown
export function words(cfg, id, level, many = "fireballs", spell = null) {
  const K = cfg.cards.list[id];
  return ((spell && K[spell]) || K.says).replace("{bolts}", many).replace(/\{(\w+)(%?)\}/g, (m, key, pc) => {
    const n = valueAt(cfg, id, key, level);
    if (typeof n !== "number") return m;
    return pc ? Math.round(n * 100) + "%" : String(Math.round(n * 100) / 100);
  });
}
export const nameOfCard = (cfg, id, many = "fireballs") => cfg.cards.list[id].name.replace("{bolts}", many);
