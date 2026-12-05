// The seven new bosses' numbers (Lionel, #3808: "build those and just insert them into unnumbered boss levels").
// config.js keeps every other number of the game; these are merged into it there (CONFIG.enemies and CONFIG.boss),
// so a change here is a change there. Their rules are in this folder, one file each; their looks in art/toys-bosses*.js.
//
// Every phase has the same few words:
//   keep, speed     how near the boss comes, and how quickly it walks or glides there
//   act             what it does, in this order, over and over ("rest": nothing, for `rest` seconds)
//   pause           seconds between two acts
//   windup          the moment before a blow, when it is seen coming; its warning on the ground lasts as long
//   hit             what a blow does before the shield (it grows with the level, as every blow does)
//   depth, near     how near a line or a spot one must stand to be hit
//   take            what a fireball does to it while it is open (winding its key, holding out its tray, arguing,
//                   holding a pause): so many times as much
// Noted things (blocks, snowballs, lights, cups, roses, notes) carry a note of their own: play it and a fireball
// meets them; or step off their line.
export const FOES = {
  governess: { name: "The Wind-up Governess", hp: 1250, speed: 0, reach: 120, hit: 17, every: 3, windup: 0.9, depth: 0.1, exp: 440, coins: [30, 30], boss: true, body: 70 },
  snowmummy: { name: "The Great Snow Mummy", hp: 1500, speed: 0, reach: 130, hit: 18, every: 3, windup: 0.9, depth: 0.1, exp: 520, coins: [36, 36], boss: true, body: 80 },
  ferryman: { name: "The Fog Ferryman", hp: 400, speed: 0, reach: 120, hit: 15, every: 3, windup: 0.9, depth: 0.1, exp: 300, coins: [22, 22], boss: true, body: 70 },
  waiter: { name: "The Phantom Waiter", hp: 380, speed: 0, reach: 120, hit: 15, every: 3, windup: 0.9, depth: 0.1, exp: 300, coins: [22, 22], boss: true, body: 60 },
  countess: { name: "The Countess of the Maze", hp: 420, speed: 0, reach: 120, hit: 15, every: 3, windup: 0.9, depth: 0.1, exp: 300, coins: [22, 22], boss: true, body: 70 },
  quartet: { name: "The Skeleton Quartet", hp: 440, speed: 0, reach: 120, hit: 15, every: 3, windup: 0.9, depth: 0.1, exp: 300, coins: [22, 22], boss: true, body: 110 },
  conductor: { name: "The Silent Conductor", hp: 420, speed: 0, reach: 120, hit: 15, every: 3, windup: 0.9, depth: 0.1, exp: 300, coins: [22, 22], boss: true, body: 60 },
  // down the Danube (map 8): each a numbered level's own boss and nowhere else, so their numbers are that level's
  tollknight: { name: "The Toll Knight", hp: 4800, speed: 0, reach: 120, hit: 16, every: 3, windup: 0.9, depth: 0.1, exp: 1000, coins: [72, 72], boss: true, body: 80 },
  serpent: { name: "The Lake Serpent", hp: 5400, speed: 0, reach: 130, hit: 17, every: 3, windup: 0.9, depth: 0.1, exp: 1080, coins: [78, 78], boss: true, body: 100 },
};

export const NUMBERS = {
  // the Wind-up Governess: her spring runs down in `spring` seconds; then she must stop and wind her key for `wind`,
  // and is open. A lesson: she scolds, a primer flies along your line (no note meets it) and alphabet blocks along
  // the lines beside it (blocks: so many lines in all), one behind the other (apart); rap: too near her (near) and the
  // ruler comes down in front of her; glide: to another line.
  // soldiers: seconds between two pairs of wind-up soldiers (0: none)
  governess: { phases: [
    { keep: 470, speed: 46, act: ["lesson", "glide", "rap", "lesson", "glide", "rest"], pause: 0.7, rest: 1.1, spring: 14, wind: 3.6, take: 1.7, soldiers: 0,
      lesson: { windup: 1.05, blocks: 2, apart: 110, block: { speed: 205, hit: 15, depth: 0.13, life: 1200 }, primer: { speed: 230, hit: 17, depth: 0.13, life: 1200 } },
      rap: { near: 330, windup: 0.85, reach: 200, depth: 0.22, hit: 19 }, glide: { time: 1.0 } },
    { keep: 450, speed: 58, act: ["lesson", "glide", "rap", "lesson", "lesson", "glide", "rest"], pause: 0.55, rest: 0.9, spring: 12, wind: 3.0, take: 1.7, soldiers: 15,
      lesson: { windup: 0.85, blocks: 3, apart: 100, block: { speed: 240, hit: 15, depth: 0.13, life: 1200 }, primer: { speed: 260, hit: 17, depth: 0.13, life: 1200 } },
      rap: { near: 330, windup: 0.75, reach: 200, depth: 0.22, hit: 19 }, glide: { time: 0.85 } },
  ], soldier: "soldier" },
  // the Great Snow Mummy: lob, so many snowballs (balls) high over onto marked spots (near, depth) round where you
  // stand, `time` in the air; roll, along your line past you (past) at `speed`. Halved, it falls into three balls; the
  // hat hops from one to another every `hop` seconds (it wobbles `wobble` before), and only the one in the hat is hurt;
  // the two without it roll at you in turn
  snowmummy: { phases: [
    { keep: 480, speed: 36, act: ["lob", "roll", "lob", "rest"], pause: 0.8, rest: 1.2,
      lob: { windup: 0.95, balls: 2, time: 1.15, high: 420, near: 100, depth: 0.17, hit: 15, spread: 0.26 },
      roll: { windup: 1.2, speed: 560, past: 300, depth: 0.16, hit: 18, back: 0.9 } },
    { keep: 470, speed: 40, act: ["lob", "rest"], pause: 0.6, rest: 1.0, hop: 6.5, wobble: 0.8, apart: 230, every: 4.4,
      lob: { windup: 0.85, balls: 2, time: 1.05, high: 380, near: 100, depth: 0.17, hit: 15, spread: 0.26 },
      roll: { windup: 1.15, speed: 520, past: 300, depth: 0.15, hit: 16, back: 1.0 } },
  ] },
  // the Fog Ferryman: lamp, he hangs his lamp out over your line, and long after (windup) poles his boat along it past
  // you (speed, past); lamps: two lines, one after the other. wisps: so many lights, slow and swaying.
  // These are his boss stop's numbers (as strong as level 16). levels: where he is a numbered level's own boss, his
  // health, what beating him is worth and his phases there, in place of the stop's (boss.js, core.js)
  ferryman: { phases: [
    { keep: 480, speed: 40, act: ["lamp", "wisps", "lamp", "rest"], pause: 0.8, rest: 1.3,
      lamp: { windup: 2.0, speed: 620, past: 320, depth: 0.15, hit: 18, lines: 1, back: 1.1 },
      wisps: { windup: 0.9, n: 2, wisp: { speed: 150, hit: 14, depth: 0.12, life: 1400, sway: 0.12 } } },
    { keep: 460, speed: 48, act: ["lamp", "wisps", "lamp", "wisps", "rest"], pause: 0.6, rest: 1.0,
      lamp: { windup: 1.7, speed: 680, past: 320, depth: 0.15, hit: 18, lines: 2, back: 1.0 },
      wisps: { windup: 0.8, n: 3, wisp: { speed: 175, hit: 14, depth: 0.12, life: 1400, sway: 0.14 } } },
  ], levels: {
    // level 60, the river bridge in fog: more than the Great Snow Mummy of level 50 to wear down, three
    // wisps from the start, his lamps out sooner and his boat quicker; in his second phase two lamps, and a third pass
    60: { hp: 1800, exp: 600, coins: [42, 42], phases: [
      { keep: 470, speed: 46, act: ["lamp", "wisps", "lamp", "wisps", "rest"], pause: 0.65, rest: 1.1,
        lamp: { windup: 1.75, speed: 680, past: 330, depth: 0.15, hit: 18, lines: 1, back: 1.0 },
        wisps: { windup: 0.85, n: 3, wisp: { speed: 165, hit: 14, depth: 0.12, life: 1400, sway: 0.13 } } },
      { keep: 450, speed: 54, act: ["lamp", "wisps", "lamp", "wisps", "lamp", "rest"], pause: 0.5, rest: 0.9,
        lamp: { windup: 1.5, speed: 740, past: 340, depth: 0.15, hit: 18, lines: 2, back: 0.9 },
        wisps: { windup: 0.75, n: 3, wisp: { speed: 190, hit: 14, depth: 0.12, life: 1400, sway: 0.15 } } },
    ] },
  } },
  // the Phantom Waiter: serve, he lifts the cloche and cups slide out along so many lines; tip, he holds out his tray
  // for `time` and is open: tipped `want` or more, he bows and rests (thanks); else he throws the tray along your
  // line, out `out` and back (trays: so many). cups: seconds between two coffee cups of his own (0: none).
  // These are his boss stop's numbers (as strong as level 16); levels: as the Ferryman's, where he is a level's own boss
  waiter: { phases: [
    { keep: 460, speed: 50, act: ["serve", "tip", "serve", "rest"], pause: 0.7, rest: 1.1, cups: 0,
      serve: { windup: 0.95, n: 2, cup: { speed: 200, hit: 14, depth: 0.12, life: 1200 } },
      tip: { time: 2.8, take: 2, want: 55, thanks: 1.4, windup: 0.9, trays: 1, tray: { speed: 470, hit: 17, depth: 0.14, out: 860 } } },
    { keep: 450, speed: 60, act: ["serve", "tip", "serve", "serve", "tip", "rest"], pause: 0.55, rest: 0.9, cups: 14,
      serve: { windup: 0.8, n: 3, cup: { speed: 230, hit: 14, depth: 0.12, life: 1200 } },
      tip: { time: 2.4, take: 2, want: 65, thanks: 1.2, windup: 0.8, trays: 2, tray: { speed: 520, hit: 17, depth: 0.14, out: 860 } } },
  ], cup: "cup", levels: {
    // level 70, last orders at the Kaffeehaus: more than the Ferryman of level 60 to wear down, three cups from the
    // start, his cloche lifted sooner and his own coffee cups sooner in his second phase; he wants a bigger tip
    // (fireballs hit harder by 70), and a mean one gets two trays from the start
    70: { hp: 2200, exp: 680, coins: [48, 48], phases: [
      { keep: 450, speed: 56, act: ["serve", "tip", "serve", "rest"], pause: 0.65, rest: 1.0, cups: 0,
        serve: { windup: 0.85, n: 3, cup: { speed: 215, hit: 14, depth: 0.12, life: 1200 } },
        tip: { time: 2.6, take: 2, want: 150, thanks: 1.2, windup: 0.8, trays: 2, tray: { speed: 500, hit: 17, depth: 0.14, out: 880 } } },
      { keep: 440, speed: 66, act: ["serve", "tip", "serve", "serve", "tip", "rest"], pause: 0.5, rest: 0.85, cups: 12,
        serve: { windup: 0.72, n: 3, cup: { speed: 245, hit: 14, depth: 0.12, life: 1200 } },
        tip: { time: 2.2, take: 2, want: 180, thanks: 1.0, windup: 0.72, trays: 2, tray: { speed: 560, hit: 17, depth: 0.14, out: 900 } } },
    ] },
  } },
  // the Countess of the Maze: hedge, a wall of hedge grows behind you (from, windup) and comes on at `speed`; where it
  // bows to her there is a way through (gap, as wide as `wide`) and it
  // withers `past` beyond where you stood; n: 2, one from behind and one from in front.
  // roses: so many, swaying.
  // These are her boss stop's numbers (as strong as level 16); levels: as the Ferryman's, where she is a level's own boss
  countess: { phases: [
    { keep: 470, speed: 44, act: ["hedge", "roses", "hedge", "rest"], pause: 0.8, rest: 1.2,
      hedge: { windup: 1.1, from: 400, past: 520, speed: 250, wide: 0.26, thick: 34, hit: 17, n: 1 },
      roses: { windup: 0.9, n: 2, rose: { speed: 205, hit: 14, depth: 0.12, life: 1200, sway: 0.1 } } },
    { keep: 460, speed: 52, act: ["hedge", "roses", "hedge", "roses", "rest"], pause: 0.6, rest: 1.0,
      hedge: { windup: 1.0, from: 400, past: 520, speed: 270, wide: 0.24, thick: 34, hit: 17, n: 2 },
      roses: { windup: 0.8, n: 3, rose: { speed: 230, hit: 14, depth: 0.12, life: 1200, sway: 0.12 } } },
  ], levels: {
    // level 80, the hedges close in: more than the Phantom Waiter of level 70 to wear down, three roses from the start
    // and roses between every two walls, her walls grown sooner and coming on quicker; in her second phase a wall from
    // in front as well as behind, and a narrower way through
    80: { hp: 2600, exp: 760, coins: [54, 54], phases: [
      { keep: 460, speed: 50, act: ["hedge", "roses", "hedge", "roses", "rest"], pause: 0.7, rest: 1.1,
        hedge: { windup: 1.0, from: 400, past: 520, speed: 265, wide: 0.25, thick: 34, hit: 17, n: 1 },
        roses: { windup: 0.82, n: 3, rose: { speed: 220, hit: 14, depth: 0.12, life: 1200, sway: 0.11 } } },
      { keep: 450, speed: 58, act: ["hedge", "roses", "hedge", "roses", "hedge", "rest"], pause: 0.55, rest: 0.9,
        hedge: { windup: 0.92, from: 400, past: 520, speed: 285, wide: 0.23, thick: 34, hit: 17, n: 2 },
        roses: { windup: 0.72, n: 3, rose: { speed: 245, hit: 14, depth: 0.12, life: 1200, sway: 0.13 } } },
    ] },
  } },
  // the Skeleton Quartet: four players, one health. violin: bow strokes aimed at you; viola: notes that sway; cello: a
  // long low note along your line; bass: thumps on marked spots. Two at once in the second phase. argue: between
  // pieces they argue for `argue` seconds, and are open.
  // These are their boss stop's numbers (as strong as level 16); levels: as the Ferryman's, where they are a level's own boss
  quartet: { phases: [
    { keep: 480, speed: 30, act: ["violin", "cello", "argue", "viola", "bass", "argue"], pause: 0.6, argue: 2.6, take: 1.6,
      violin: { windup: 0.85, n: 2, stroke: { speed: 290, hit: 14, depth: 0.12, life: 1100 } },
      viola: { windup: 0.85, n: 2, note: { speed: 190, hit: 14, depth: 0.12, life: 1200, sway: 0.13 } },
      cello: { windup: 1.1, wave: { speed: 620, hit: 17, depth: 0.15, life: 1100 } },
      bass: { windup: 1.0, n: 2, near: 105, depth: 0.19, hit: 18 } },
    { keep: 470, speed: 36, act: ["violin+cello", "argue", "viola+bass", "argue"], pause: 0.6, argue: 1.9, take: 1.6,
      violin: { windup: 0.8, n: 2, stroke: { speed: 310, hit: 14, depth: 0.12, life: 1100 } },
      viola: { windup: 0.8, n: 2, note: { speed: 210, hit: 14, depth: 0.12, life: 1200, sway: 0.14 } },
      cello: { windup: 1.1, wave: { speed: 640, hit: 17, depth: 0.15, life: 1100 } },
      bass: { windup: 1.0, n: 2, near: 105, depth: 0.19, hit: 18 } },
  ], levels: {
    // level 90, again from the top: more than the Countess of level 80 to wear down; three bow strokes and three notes
    // at a time from the start, the viola and the bass together, every part wound up sooner and played quicker, and
    // shorter quarrels (less time open); in their second phase a third piece, the cello and the bass at once
    90: { hp: 3400, exp: 840, coins: [60, 60], phases: [
      { keep: 470, speed: 34, act: ["violin", "cello", "argue", "viola+bass", "argue"], pause: 0.55, argue: 2.1, take: 1.6,
        violin: { windup: 0.78, n: 3, stroke: { speed: 310, hit: 14, depth: 0.12, life: 1100 } },
        viola: { windup: 0.78, n: 3, note: { speed: 205, hit: 14, depth: 0.12, life: 1200, sway: 0.14 } },
        cello: { windup: 1.0, wave: { speed: 660, hit: 17, depth: 0.15, life: 1100 } },
        bass: { windup: 0.92, n: 2, near: 105, depth: 0.19, hit: 18 } },
      { keep: 460, speed: 40, act: ["violin+cello", "argue", "viola+bass", "cello+bass", "argue"], pause: 0.5, argue: 1.6, take: 1.6,
        violin: { windup: 0.72, n: 3, stroke: { speed: 330, hit: 14, depth: 0.12, life: 1100 } },
        viola: { windup: 0.72, n: 3, note: { speed: 225, hit: 14, depth: 0.12, life: 1200, sway: 0.15 } },
        cello: { windup: 1.0, wave: { speed: 680, hit: 17, depth: 0.15, life: 1100 } },
        bass: { windup: 0.92, n: 2, near: 105, depth: 0.19, hit: 18 } },
    ] },
  } },
  // the Silent Conductor: he beats time at `bpm`. cue: he points at your line and counts it in (count beats), and on
  // the last the whole house plays it (blast); lines: two at once in the second phase. horde: so many of the opera's own come on (most at a
  // time). hold: he holds a pause for `time`, arms up, and is open
  conductor: { phases: [
    { keep: 480, speed: 40, bpm: 96, act: ["cue", "horde", "cue", "hold", "rest"], pause: 0.6, rest: 1.0, take: 1.6,
      cue: { count: 4, lines: 1, blast: { speed: 900, hit: 18, depth: 0.15, life: 1100 } },
      horde: { n: 2, most: 2 }, hold: { time: 2.6 } },
    { keep: 470, speed: 48, bpm: 120, act: ["cue", "horde", "cue", "hold"], pause: 0.45, rest: 0.8, take: 1.6,
      cue: { count: 4, lines: 2, blast: { speed: 960, hit: 18, depth: 0.15, life: 1100 } },
      horde: { n: 2, most: 3 }, hold: { time: 2.2 } },
  ], horde: "operaghost", levels: {
    // level 100, the Golden Hall: more than the Skeleton Quartet of level 90 to wear down; a quicker tempo and three
    // beats counted in, not four (less time to step off his line), three of the house at a time and a third cue before
    // he rests, shorter pauses (less time open); in his second phase quicker again, the house on twice, four of it at
    // most. (Two lines from the start, or wider ones, and the fair test player lost half his runs: he could not step
    // clear of both in three beats)
    100: { hp: 4200, exp: 920, coins: [66, 66], phases: [
      { keep: 470, speed: 44, bpm: 120, act: ["cue", "horde", "cue", "cue", "hold", "rest"], pause: 0.5, rest: 0.9, take: 1.6,
        cue: { count: 3, lines: 1, blast: { speed: 960, hit: 18, depth: 0.15, life: 1100 } },
        horde: { n: 3, most: 3 }, hold: { time: 2.0 } },
      { keep: 460, speed: 52, bpm: 132, act: ["cue", "horde", "cue", "horde", "cue", "hold"], pause: 0.4, rest: 0.7, take: 1.6,
        cue: { count: 3, lines: 2, blast: { speed: 1020, hit: 18, depth: 0.15, life: 1100 } },
        horde: { n: 3, most: 4 }, hold: { time: 1.6 } },
    ] },
  } },
  // the Toll Knight, level 110 (Aggstein Castle): more to wear down than the Silent Conductor of 100 and harder blows.
  // toll: three coins rolled at you (n, `apart` behind one another), each with its note; all three paid and he counts
  // them for `count` seconds, open (take); short, and his lance comes next. lance: a line marked for `windup`, then he
  // rides it past you (speed, past); lines: in his second phase back along a second, `turn` after. bar: his toll bar
  // down across the street behind you (from) and on at `speed`, raised only where it is `wide`; n: 2, one from in front
  tollknight: { phases: [
    { keep: 470, speed: 46, act: ["toll", "bar", "lance", "toll", "lance", "rest"], pause: 0.55, rest: 0.9, take: 1.7,
      toll: { windup: 0.7, n: 3, apart: 50, count: 2.0, coin: { speed: 230, hit: 15, depth: 0.12, life: 1300 } },
      lance: { windup: 1.0, speed: 820, past: 330, depth: 0.16, hit: 19, lines: 1, turn: 0.6 },
      bar: { windup: 0.9, from: 400, past: 520, speed: 290, wide: 0.22, thick: 34, hit: 18, n: 1 } },
    { keep: 460, speed: 54, act: ["toll", "lance", "bar", "toll", "lance", "bar"], pause: 0.45, rest: 0.8, take: 1.7,
      toll: { windup: 0.6, n: 4, apart: 45, count: 1.6, coin: { speed: 245, hit: 15, depth: 0.12, life: 1300 } },
      lance: { windup: 0.95, speed: 860, past: 330, depth: 0.16, hit: 19, lines: 2, turn: 0.55 },
      bar: { windup: 0.85, from: 400, past: 520, speed: 300, wide: 0.21, thick: 34, hit: 18, n: 2 } },
  ] },
  // the Lake Serpent, level 120 (the Lake Castle): more again than the Toll Knight. rise: it dives, and its coils come up
  // through the planks on marked rings (n of them, `gap` apart in time, `apart` along the street), one where you stand;
  // wake: its paddle wheels send a wake along your line (lines: two in its second phase); fish: so many painted fish,
  // each with its note, swaying; steam: it stops for `time` and blows off steam, open (take)
  serpent: { phases: [
    { keep: 480, speed: 40, act: ["rise", "fish", "wake", "rise", "steam", "fish", "wake", "rest"], pause: 0.55, rest: 0.9, take: 1.7,
      rise: { windup: 1.05, n: 2, gap: 0.35, apart: 130, near: 110, depth: 0.19, hit: 20 },
      wake: { windup: 1.0, lines: 1, gap: 0.6, wave: { speed: 700, hit: 19, depth: 0.15, life: 1100 } },
      fish: { windup: 0.8, n: 3, one: { speed: 215, hit: 15, depth: 0.12, life: 1250, sway: 0.13 } },
      steam: { time: 2.3 } },
    { keep: 470, speed: 48, act: ["rise", "wake", "fish", "rise", "wake", "steam"], pause: 0.45, rest: 0.8, take: 1.7,
      rise: { windup: 0.95, n: 3, gap: 0.3, apart: 130, near: 110, depth: 0.19, hit: 20 },
      wake: { windup: 0.92, lines: 2, gap: 0.7, wave: { speed: 740, hit: 19, depth: 0.15, life: 1100 } },
      fish: { windup: 0.72, n: 4, one: { speed: 235, hit: 15, depth: 0.12, life: 1250, sway: 0.15 } },
      steam: { time: 1.8 } },
  ] },
};
