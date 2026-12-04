// What the wizard's cards come to: one plain list of numbers, worked out before a
// level begins. Pure; every number is in config.js.
export const levelOfCard = (cfg, cards, id) => Math.max(0, Math.min(cfg.cards.list[id] ? mostOf(cfg, id) : 0, (cards && cards[id]) | 0));
// a card has as many levels as its longest list of numbers
export const mostOf = (cfg, id) => Math.max(...Object.values(cfg.cards.list[id]).map((v) => (Array.isArray(v) ? v.length : 0)));

export const wizardOf = (cfg, n) => cfg.wizards[n] || cfg.wizards[1];
export function powersOf(cfg, cards = {}, staff = 0, shoes = null, wizard = 1, shop = {}) {
  const Z = wizardOf(cfg, wizard), tenth = (v) => Math.round(v * 10) / 10;
  const U = cfg.shop.upgrades, own = (id) => Math.min(U[id].most, (shop && shop[id]) | 0) * U[id].gives, C = cfg.cards.list, lv = (id) => levelOfCard(cfg, cards, id);
  const at = (id, key, base) => { const n = lv(id), v = C[id][key]; return n ? (Array.isArray(v) ? v[n - 1] : v) : base; };
  const D = cfg.drops.staff, better = Math.min(D.most, staff | 0);
  return {
    cards: { ...cards }, staff: better, wizard: cfg.wizards[wizard] ? +wizard : 1, body: Z, spell: Z.spell, S: cfg.spells[Z.spell], priest: !!Z.priest,
    damage: tenth(cfg.fireball.damage * Z.damage + at("force", "damage", 0) + better * D.damage + own("staff")),
    attack: Z.attack, exp: Z.exp, life: Z.hp,
    range: cfg.wizard.range * (1 + at("reach", "range", 0)),
    splash: lv("splash") ? { share: at("splash", "share", 0), radius: at("splash", "radius", 0) } : null,
    red: lv("red") ? { burn: at("red", "burn", 0), time: C.red.time } : null,
    blue: lv("blue") ? { slow: at("blue", "slow", 0), time: C.blue.time } : null,
    purple: lv("purple") ? { per: at("purple", "per", 0), most: at("purple", "most", 0), time: C.purple.time } : null,
    fires: ["red", "blue", "purple"].filter((id) => lv(id)),
    hp: at("health", "hp", 0), mana: at("mana", "max", 0), trickle: at("well", "trickle", 0),
    sword: { damage: cfg.sword.damage + at("sword", "damage", 0) + own("sword"), every: at("sword", "every", cfg.sword.every) },
    shield: Math.min(0.85, cfg.shield + at("shield", "share", 0) + own("shield")),
    quick: Z.walk * (1 + (shoes != null && shoes > 0 ? cfg.shoes.step * Math.min(cfg.shoes.most, shoes) : at("shoes", "quick", 0))),
    near: own("purse") + Math.max(cfg.coins.near * Z.pickup, at("magnet", "near", 0) * Math.max(1, Z.pickup * 0.8)), sip: at("magnet", "mana", 0),
    bird: lv("bird") ? { damage: at("bird", "damage"), every: at("bird", "every") } : null,
    star: lv("star") ? { n: at("star", "n"), damage: at("star", "damage"), every: at("star", "every"), radius: C.star.radius } : null,
    cloud: lv("cloud") ? { n: at("cloud", "n"), damage: at("cloud", "damage"), every: at("cloud", "every"), near: C.cloud.near, speed: C.cloud.speed, off: C.cloud.off } : null,
    cat: lv("cat") ? { damage: at("cat", "damage"), every: at("cat", "every"), speed: C.cat.speed, near: C.cat.near, reach: C.cat.reach } : null,
    healEvery: at("balm", "secs", cfg.allies.healEvery),
    heal: cfg.allies.heal + at("chorus", "heal", 0) + own("heal"),
    ghosts: Object.fromEntries(Object.keys(cfg.ghosts).map((who) => [who, ghostOf(cfg, who, shop && shop[who])])),
  };
}
// a ghost after so many of his steps in the shop: what a knock (a golden bolt) is worth, and the seconds before he can
// be called again
export function ghostOf(cfg, who, steps = 0) {
  const K = cfg.ghosts[who], U = cfg.shop.upgrades[who], n = U ? Math.max(0, Math.min(U.most, steps | 0)) : 0;
  return { damage: n ? U.damage[n - 1] : K.damage, again: n ? U.again[n - 1] : K.again, steps: n };
}

// a card's words at a level: {damage} is that level's number, {share%} as a share
// (the priest's notes turn instead of burning: a card may say so in words of its own, under the name of his spell)
export function words(cfg, id, level, many = "fireballs", spell = null) {
  const K = cfg.cards.list[id];
  return ((spell && K[spell]) || K.says).replace("{bolts}", many).replace(/\{(\w+)(%?)\}/g, (m, key, pc) => {
    const v = cfg.cards.list[id][key], n = Array.isArray(v) ? v[Math.min(v.length, level) - 1] : v;
    return pc ? Math.round(n * 100) + "%" : String(n);
  });
}
export const nameOfCard = (cfg, id, many = "fireballs") => cfg.cards.list[id].name.replace("{bolts}", many);
