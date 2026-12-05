// VIENNA AFTER DARK: every number of the game, in this ONE file.
//
// Distances are in "steps of the screen": the screen is always 1440 units wide
// (screen.width), whatever the window, so the game is the same game for
// everybody. Times are seconds. Change a number here, reload, and it is so.
// core.js reads this file and nothing else; the pictures read `look` at the end. The seven new bosses' numbers
// are in bosses/numbers.js and merged in here (enemies and boss).
import { FOES, NUMBERS } from "./bosses/numbers.js";
import { LAMPS_M, LEDGES_M } from "./marsh.js";
import { LAMPS_D, LEDGES_D } from "./danube.js";

export const CONFIG = {
  /* ---------------------------------------------------------------- the clock */
  tick: 1 / 120,          // the rules are worked out this often, so a run is the same run at any frame rate

  /* --------------------------------------------------------------- the screen */
  screen: {
    width: 1440,          // how much of the street is in view
    wizardAt: 0.27,       // where in the screen the wizard stands (0 left edge, 1 right edge)
    follow: 4.5,          // how quickly the camera follows him (bigger is stiffer)
    cardMargin: 20,       // how far inside the edge an enemy must be before its notes appear and can be played
  },

  /* ---------------------------------------------------------------- fireballs */
  fireball: {
    damage: 5,            // rule 1: one note is one fireball, one fireball is this much
    // rule 8: what one costs, every wizard's bolt (Edward's fireball, the lightning, frost and ember, the priest's
    // hymn), aimed, stray or on a boss's music. 1.2 since 2026-12-05 (Lionel: "make the fireball spells cost 20% more
    // mana. Base"; it was 1). A level's own share (Für Elise's L.mana) is a share of this, and what the Music Box gives
    // back for a whole passage is what it cost, so they follow
    mana: 1.2,
    gap: 0.085,           // between two fireballs of one phrase
    flightBase: 0.15,     // time in the air, before the distance is added
    flightPerUnit: 1 / 1650, // and for each unit of distance
  },
  fire: "each",           // rule 2, when nothing else is chosen: "each" (one a note; Lionel, #2062) or "charge" (all at the last note)
  controls: {
    piano: { label: "Piano" },
    mouse: { label: "Keyboard + Mouse" },
  },
  // every blow a creature or a boss lands on him or on his side is this many times its number in this file (and in
  // bosses/numbers.js), in both campaigns and at every difficulty: 1.2 since 2026-12-05 (Lionel: "make enemies deal
  // 20% more damage per hit"). It goes in with the difficulty's damage below (core.js diffOf), which every enemy blow
  // passes through: a melee blow, a thrown spell, a charge, every boss's attacks. Hard is still twice Normal
  hits: 1.2,
  difficulty: {
    normal: { label: "Normal", attackRate: 1, damage: 1, moveSpeed: 1, hp: 1 },
    hard:   { label: "Hard",   attackRate: 2, damage: 2, moveSpeed: 2, hp: 1 },
  },
  // a note that is over nobody's head fires all the same: with nobody in range the way he
  // faces, with somebody in range anywhere; from..to: how far, as a share of his range;
  // near, depth: how near it must land to somebody to hit him
  stray: { from: 0.12, to: 1, near: 44, depth: 0.12 },
  slack: 90,              // music begun within range may be finished this far beyond it
  owedAfter: 3,           // while he plays a creature's music, other blows leave it its last sliver; quiet this many seconds, and they land

  /* --------------------------------------------------------------- the wizard */
  wizard: {
    hp: 70,               // health at character level 1, refilled after every level: Edward's, and each wizard's own hp
                          // below is a share of it (Lionel, 2026-12-04: every character 30% less, it was 100). What a
                          // character level adds is exp.hp, a share of this base, so it is cut with it
    speed: 235,           // walking, while a moving key is held: the ONE number a pair of shoes raises
    depthSpeed: 0.95,     // walking up and down the street, in streets a second (0 the far edge, 1 the near one); raised by the same shoes
    range: 0.45,          // how far the staff reaches, as a share of the screen at zoom 1
    backRoom: 460,        // how far back from where a wave began he can go
    onRoom: 2600,         // how far on
    body: 42,             // he cannot push closer than this to an enemy in his way
  },
  // the seven wizards (the toys of wizards.html), each against Edward: 1 is as he is.
  // attack: how quickly bolts leave and fly; pickup: how far coins jump from
  wizards: {
    // she: the shop says "her" (her hands, her bag, as she is now in the mirror)
    1: { id: "edward",    name: "Edward",            spell: "fire",      hp: 1,    damage: 1,    attack: 1,    walk: 1,    pickup: 1,   exp: 1 },
    2: { id: "holunder",  name: "Madame Holunder",   spell: "lightning", hp: 0.8,  damage: 1.2,  attack: 1,    walk: 1,    pickup: 1,   exp: 1.2, she: true },
    3: { id: "docht",     name: "Bartl Docht",       spell: "ember",     hp: 1.03, damage: 1,    attack: 1,    walk: 0.84, pickup: 1.4, exp: 1 },
    4: { id: "knopf",     name: "Mimi Knopf",        spell: "frost",     hp: 0.85, damage: 1,    attack: 1,    walk: 1.22, pickup: 2.4, exp: 1, she: true },
    5: { id: "metronome", name: "Father Metronome",  spell: "lightning", hp: 1.03, damage: 1,    attack: 1.3,   walk: 0.84, pickup: 1,   exp: 1 },
    6: { id: "nachtfalter", name: "Count Nachtfalter", spell: "frost",   hp: 1,    damage: 0.9,  attack: 1.25, walk: 1.16, pickup: 1,   exp: 1 },
    7: { id: "sternfeld", name: "Zofia Sternfeld",   spell: "lightning", hp: 1,    damage: 1,    attack: 0.76, walk: 1,    pickup: 1.6, exp: 1.3, she: true },
    // the priest (Lionel, Vienna's priest class): his notes turn creatures to his side instead of burning them. Its
    // numbers are in `priest` below; damage here is how much each note turns
    8: { id: "priest",    name: "Brother Anselm",    spell: "hymn",      hp: 1.05, damage: 1,    attack: 0.95, walk: 0.95, pickup: 1,   exp: 1, priest: true },
  },
  // what a bolt does besides its damage. ember: burns on; frost: slows; lightning: jumps
  // on to the next nearest
  spells: {
    fire:      { name: "Fireball", many: "fireballs", says: "One note, five damage" },
    ember:     { name: "Ember ball", many: "ember balls", says: "Burns on for a little", burn: 1, time: 1.05 },
    frost:     { name: "Frost bolt", many: "frost bolts", says: "Slows what it hits for a moment", slow: 0.24, time: 1.3 },
    lightning: { name: "Lightning", many: "lightning bolts", says: "Jumps on to the next nearest", jump: 0.15, near: 210 },
    hymn:      { name: "Hymn", many: "hymns", says: "Each note turns a creature a little more; turned, it fights for you from level to level until it falls, with the health it had, and nothing heals it. A boss cannot be turned: there your notes heal your side" },
  },
  // the priest (wizard 8). A note of his is worth what a fireball would do, as faith: when a creature's faith reaches
  // its health it changes sides, and walks with him from level to level until it falls (Lionel, 2026-12-04: "The
  // creatures should stay converted with you through the levels"). It is kept in his run (campaign.js keepSide), never
  // in the army he keeps, nor counted toward its limit.
  //   most      so many converts fight for him at once; one more than that is thanked and goes home (counted, and paid)
  //   hp        a convert's health at its fullest: base, and so much of its health as an enemy, grown as the enemies
  //             grow. It joins with the share of its health it had as an enemy, and nothing ever heals it
  //   hurt      a convert takes this many times what a soldier takes from the same blow, whatever the blow
  //   hit       its blows: what they did to him, times this, grown as his soldiers grow
  //   speed     how quickly it keeps up with him
  //   call      its card: one note, `cards` at once, back `every` seconds after it was played; playing it makes it do
  //             its own attack at once, `power` times as hard (it heals nothing)
  //   boss      a boss cannot be turned; a note on its music heals his side instead: `heal` times a green note (the
  //             worst hurt first, and him when nobody is). helped: what his side does to a boss (others' is
  //             boss.helped). followers: while fewer than `want` converts fight for him, one of the street's creatures
  //             wanders in every `every` seconds (at most `most` at once). It comes to be turned: it walks up to `near`
  //             of him and waits there, hurts nobody, and nobody of his hurts it
  priest: {
    most: 10,
    hp: { base: 30, per: 1.5 },
    hurt: 2,
    hit: 0.3,
    speed: 175,
    call: { every: 7, cards: 2, power: 2 },
    boss: { heal: 0.5, helped: 0.8, followers: { every: 6, want: 5, most: 2, near: 300, kinds: ["mouse", "hedgehog", "bluerat", "scarecrow", "frog", "soldier"] } },
  },
  shoes: { step: 0.12, most: 5 }, // each pair of shoes (0 to 5) walks this much faster: an upgrade card, later; ?shoes=1..5 now
  street: {
    depth: 300,           // how many units of the street its depth is worth, when a distance on the ground counts
    edge: { any: [0.03, 0.97], alley: [0.12, 0.9], rooftops: [0.08, 0.92], river: [0.08, 0.94] }, // how far up and down he can go; a narrow place says its own
    hitDepth: 0.2,        // as near in depth as this, a blow lands, and the sword too
    body: 0.13,           // and as near as this they are in each other's way
    alignFrom: 620,       // this close, an enemy begins to line up with his depth
    slots: [0, -0.1, 0.1, -0.05, 0.13, -0.14, 0.06], // a little to either side, so they do not stand in one another
  },
  mana: {
    max: 30,              // refilled after every level
    trickle: 0.55,        // comes back every second, whatever happens
    clean: 1,             // and this much for a phrase with no wrong note in it
  },
  sword: {                // rule 9: by itself, nothing to do with the piano
    reach: 98,            // how close an enemy must be
    damage: 1,            // per slash
    every: 1.35,          // seconds between slashes
  },
  shield: 0.4,            // the share of every blow the shield takes

  /* -------------------------------------------------------------- the enemies */
  // hp        health (5 a fireball)
  // speed     walking toward the player, units a second
  // reach     arm's length: where it stops to hit
  // hit       what a blow does, before the shield
  // every     seconds between blows
  // windup    the moment before a blow lands, when you see it coming
  // depth     how quickly it lines up with his depth, streets a second
  // exp       what beating it is worth, about; coins: what it drops, from and to
  // throw     (jack in the box) from: how near it must be; keep: where it stops;
  //           every, windup; speed of the spell, units a second; hit; depth: how
  //           near its line one must stand to be hit; life: how far it flies
  // scuttle   (cup) runs for `go` seconds, rests for `rest`, swaying in depth
  // charge    (rocking horse) from: how near; windup: it rears, its line lights up;
  //           then it runs along that line at `speed`, `past` beyond him; hit; depth
  // march     (soldier) everybody steps on the same beat, for `step` of it
  // fly       height it flies at, bob; dive, rise: seconds down and up; near, depth:
  //           how near one must be to be hit; high: only fireballs reach it
  // rollFrom  (hedgehog) from this close it curls up and rolls
  // rollSpeed how quickly; bounce, bounceSpeed: how far and how fast it bounces
  //           off after a hit; rest: the share of `every` before it rolls again
  enemies: {
    bluerat:   { name: "Blue rat", hp: 5, speed: 42, reach: 60, hit: 4, every: 1.6, windup: 0.35, depth: 0.4, exp: 6, coins: [1, 1],
      throw: { from: 600, keep: 420, every: 3.6, windup: 0.9, speed: 400, hit: 7, depth: 0.1, life: 820, dart: true } },
    mouse:     { name: "Field mouse", hp: 5,  speed: 40, reach: 60,  hit: 4,  every: 1.5, windup: 0.35, depth: 0.34, exp: 4, coins: [1, 1] },
    hedgehog:  { name: "Hedgehog",    hp: 10, speed: 44, reach: 66,  hit: 7,  every: 1.9, windup: 0.3, depth: 0.22, exp: 8, coins: [2, 2], rollFrom: 560, rollSpeed: 128, bounce: 110, bounceSpeed: 180, rest: 0.45 },
    scarecrow: { name: "Scarecrow",   hp: 15, speed: 27, reach: 80,  hit: 9,  every: 2.2, windup: 0.55, depth: 0.2, exp: 12, coins: [2, 3] },
    mummy:     { name: "Mummy",       hp: 25, speed: 29, reach: 78,  hit: 11, every: 2.2, windup: 0.6, depth: 0.16, exp: 20, coins: [2, 3] },
    bigmummy:  { name: "Tall mummy",  hp: 35, speed: 26, reach: 86,  hit: 13, every: 2.4, windup: 0.65, depth: 0.14, exp: 28, coins: [3, 3] },
    cup:       { name: "Coffee cup", hp: 15, speed: 30, reach: 60, hit: 8, every: 1.8, windup: 0.3, depth: 0.3, exp: 13, coins: [2, 2], scuttle: { go: 0.5, rest: 0.75, speed: 168, sway: 0.24 } },
    horse:     { name: "Rocking horse", hp: 20, speed: 32, reach: 70, hit: 9, every: 2.4, windup: 0.4, depth: 0.2, exp: 18, coins: [2, 3],
      charge: { from: 610, windup: 1.15, speed: 440, past: 260, hit: 15, depth: 0.12, every: 3.2, turn: 0.9 } },
    soldier:   { name: "Wind-up soldier", hp: 10, speed: 64, reach: 70, hit: 8, every: 1.9, windup: 0.4, depth: 0.16, exp: 10, coins: [2, 2], march: { beat: 0.52, step: 0.5 } },
    crow:      { name: "Crow", hp: 15, speed: 74, reach: 150, hit: 8, every: 3.4, windup: 0.75, depth: 0.5, exp: 15, coins: [2, 2], fly: { high: true, height: 118, bob: 10, dive: 0.4, rise: 0.8, near: 64, depth: 0.15 } },
    bat:       { name: "Bat with bells on", hp: 10, speed: 92, reach: 120, hit: 6, every: 2.6, windup: 0.45, depth: 0.7, exp: 11, coins: [2, 2], fly: { high: false, height: 74, bob: 30, dive: 0.32, rise: 0.6, near: 56, depth: 0.15 } },
    bellringer: { name: "The Bellringer", hp: 200, speed: 26, reach: 120, hit: 13, every: 3, windup: 0.9, depth: 0.1, exp: 160, coins: [16, 16], boss: true, body: 70 },
    // again     (snow mummy) beaten, it falls into three snowballs, which roll themselves together once:
    //           after `time` it stands there with that share of its health
    // hop       (frog) jumps `far` along and `side` in depth, `time` in the air, `rest` between, `high`
    // throw.stroke (skeleton) a bow stroke, aimed from its own depth at where he stands as it winds up
    // float, blink (opera ghost) floats at a height; every so often it is gone for `time`, and
    //           back `far` nearer and at another depth. From the boxes it glides down
    snowman:   { name: "Snow mummy", hp: 20, speed: 30, reach: 78, hit: 10, every: 2.2, windup: 0.55, depth: 0.18, exp: 20, coins: [2, 3], again: { share: 0.5, time: 1.8 } },
    frog:      { name: "Lantern frog", hp: 20, speed: 60, reach: 82, hit: 11, every: 2.1, windup: 0.42, depth: 0.3, exp: 20, coins: [2, 3], hop: { time: 0.55, rest: 0.95, far: 135, side: 0.34, high: 64 } },
    skeleton:  { name: "Fiddling skeleton", hp: 25, speed: 32, reach: 70, hit: 9, every: 2.4, windup: 0.5, depth: 0.2, exp: 24, coins: [2, 3],
      throw: { from: 690, keep: 480, every: 4.4, windup: 1.1, speed: 330, hit: 13, depth: 0.12, life: 1000, stroke: true } },
    // the boss of Claude's Für Elise (bosses/music-box.js): it does not walk, it rolls to keep its distance
    musicbox:  { name: "The Music Box", hp: 960, speed: 0, reach: 120, hit: 16, every: 3, windup: 0.9, depth: 0.1, exp: 380, coins: [28, 28], boss: true, body: 80 },
    // and its last (bosses/cuckoo.js, level 20): it walks on carved feet to keep its distance, as the box rolls
    cuckoo:    { name: "The Cuckoo Clock", hp: 1900, speed: 0, reach: 120, hit: 16, every: 3, windup: 0.9, depth: 0.1, exp: 520, coins: [36, 36], boss: true, body: 80 },
    // Feux follets, on the night marsh: the will-o'-the-wisp, a little flame with a face that floats and is gone, and
    // comes again nearer (as an opera ghost does); and the marsh's bosses (bosses/wisp.js), who play the piece as the
    // Music Box does, a bar at a time, each with more of its own. lantern: the Hollow Lantern, level 10
    wisp:      { name: "Will-o'-the-wisp", hp: 10, speed: 52, reach: 78, hit: 7, every: 2.4, windup: 0.45, depth: 0.3, exp: 17, coins: [2, 3], float: { height: 58, bob: 14, glide: 470 }, blink: { every: 3.0, time: 0.55, far: 140, side: 0.4 } },
    lantern:   { name: "The Hollow Lantern", hp: 900, speed: 0, reach: 120, hit: 15, every: 3, windup: 0.9, depth: 0.1, exp: 380, coins: [28, 28], boss: true, body: 80 },
    // and the four after it, each stronger: the Fen Candle (20), the Wisp Wheel (30), the Lantern Queen (40), the Great Wisp (50)
    candle:    { name: "The Fen Candle", hp: 1500, speed: 0, reach: 120, hit: 16, every: 3, windup: 0.9, depth: 0.1, exp: 460, coins: [32, 32], boss: true, body: 80 },
    wheel:     { name: "The Wisp Wheel", hp: 3200, speed: 0, reach: 120, hit: 17, every: 3, windup: 0.9, depth: 0.1, exp: 540, coins: [36, 36], boss: true, body: 90 },
    queen:     { name: "The Lantern Queen", hp: 4200, speed: 0, reach: 120, hit: 18, every: 3, windup: 0.9, depth: 0.1, exp: 620, coins: [40, 40], boss: true, body: 80 },
    greatwisp: { name: "The Great Wisp", hp: 6000, speed: 0, reach: 130, hit: 19, every: 3, windup: 0.9, depth: 0.1, exp: 760, coins: [48, 48], boss: true, body: 90 },
    operaghost: { name: "Opera ghost", hp: 25, speed: 46, reach: 80, hit: 12, every: 2.6, windup: 0.5, depth: 0.3, exp: 26, coins: [2, 3], float: { height: 26, bob: 9, glide: 470 }, blink: { every: 3.4, time: 0.6, far: 120, side: 0.36 } },
    baron:     { name: "The Carousel Baron", hp: 430, speed: 0, reach: 120, hit: 17, every: 3, windup: 0.9, depth: 0.1, exp: 320, coins: [24, 24], boss: true, body: 70 },
    king:      { name: "The Scarecrow King", hp: 1120, speed: 0, reach: 130, hit: 18, every: 3, windup: 0.9, depth: 0.1, exp: 480, coins: [32, 32], boss: true, body: 70 },
    jack:      { name: "Jack in the box", hp: 20, speed: 34, reach: 66, hit: 8, every: 2.4, windup: 0.5, depth: 0.2, exp: 18, coins: [2, 3],
      throw: { from: 660, keep: 430, every: 4.6, windup: 1.15, speed: 215, hit: 14, depth: 0.14, life: 1000 } },
    ...FOES,
  },
  crowd: {
    grace: 16,            // a blow still lands this much beyond arm's length
    onScreen: 6,          // no more than this many with notes; the next wait on their ledge, or just off the screen
    apart: 50,            // enemies walking one behind the other keep this far apart
    waitAt: 46,           // the next ones wait this far outside the screen's right edge
    waitGap: 24,          // and this far behind one another
    knock: 5,             // a fireball pushes an enemy back this far
    stagger: 0.12,        // and delays a blow it was winding up by this many seconds
  },

  // stronger every level: so much of the first level's health and blow is added for each.
  // after level `from` there is more of it: by then he has cards, a shield and a shop
  // deep: from level `from` on, every creature has `hp` more health again, on top of the above (a level's own boss
  // too: his numbers in bosses/numbers.js times the same; the boss stops are as strong as level 16 and stay as they
  // were). No card has a last level (2026-12-04), so a deck goes on growing past level 50, where it used to stop when
  // the cards ran out. 0.2: the most the slow test player (tests/levels_61_75_test.mjs) still wins every one of 61 to
  // 75 with, on every seed; 0.25 and more, he falls on level 73. 76 to 90 were made at 0.2 (tests/levels_76_90_test.mjs),
  // and 91 to 105 too (tests/levels_91_105_test.mjs)
  grow: { hp: 0.04, hit: 0.02, from: 10, late: { hp: 0.02, hit: 0.09 }, deep: { from: 51, hp: 0.2 } },

  /* ----------------------------------------------------------- the Bellringer */
  // one entry a phase. keep: how near he comes; ring: seconds between two pulls of
  // his rope; windup: the pull; bells: how many fly; speed, hit, depth, life: of a
  // bell; bats: seconds between two pairs of bats (0: none)
  boss: {
    enter: 4.2,           // seconds of his entrance: nothing can hurt him, nothing is played yet
    rage: 2.4,            // seconds between the two phases
    half: 0.5,            // the second phase begins at this share of his health
    end: 4.4,             // seconds of his end, before the coins are counted
    helped: 0.45,          // what allies, pets and drops do to him: his wrappings are thick, only fireballs go all the way in
    most: 4,              // so many bells in the air at once
    counterFlight: 0.24,  // seconds your fireball takes to meet a bell
    phases: [
      { keep: 470, speed: 24, ring: 3.1, windup: 1.05, bells: 1, bell: { speed: 195, hit: 16, depth: 0.14, life: 1100 }, bats: 0 },
      { keep: 430, speed: 34, ring: 2.4, windup: 0.75, bells: 2, bell: { speed: 255, hit: 16, depth: 0.14, life: 1100 }, bats: 13 },
    ],
    // the Music Box (Claude's Für Elise): every: passages it plays in one hand before it turns to the other, in turn;
    // rest: seconds it rewinds after it turns. A phase: keep, speed: how far ahead of you it stays, and how quickly it
    // rolls there; every few seconds the dancer winds up (windup) and throws notes (notes: how many, spread: lanes apart,
    // most: in the air at once) that roll along the ground (note). snap: its lid, when you come too near
    musicbox: { every: [4, 5], rest: 2.2, snap: { near: 150, depth: 0.3, windup: 0.7, every: 2.4, hit: 16 }, phases: [
      { keep: 520, speed: 40, every: 3.8, windup: 1.15, notes: 1, spread: 0.3, most: 3, note: { speed: 235, hit: 13, depth: 0.12, life: 1250 } },
      { keep: 500, speed: 52, every: 3.2, windup: 0.95, notes: 2, spread: 0.3, most: 4, note: { speed: 280, hit: 13, depth: 0.12, life: 1250 } },
    ] },
    // the Cuckoo Clock (level 20) plays as the box does (every, rest, snap: its pendulum; a phase: keep, speed, every,
    // windup, notes, spread, most, note: the birds it sends along the ground), and drops its pine-cone weights: cones.
    // first: seconds to the first, every: between two, n: how many at once, mark: seconds a ring is on the ground before
    // the cone lands in it, near and depth: its size, apart: how far along the street the second is from the first
    // the bosses of the night marsh (Feux follets, bosses/wisp.js) play as the box does (every, rest, snap: what they do
    // to whoever comes near; a phase: keep, speed, every, windup, notes, spread, most, note: the sparks they send along
    // the ground). Each is stronger than the last and brings more of its own: drops (as the Cuckoo Clock's cones: first,
    // every, n, mark, near, depth, apart, hit), blink (gone, and back on the other side of him: every, time, side),
    // calls (little wisps come to it: every, n, most)
    lantern: { every: [4, 5], rest: 2.2, snap: { near: 150, depth: 0.3, windup: 0.7, every: 2.4, hit: 15 }, phases: [
      { keep: 520, speed: 40, every: 3.8, windup: 1.15, notes: 1, spread: 0.3, most: 3, note: { speed: 230, hit: 12, depth: 0.12, life: 1250 } },
      { keep: 500, speed: 50, every: 3.2, windup: 0.95, notes: 2, spread: 0.3, most: 4, note: { speed: 270, hit: 12, depth: 0.12, life: 1250 } },
    ] },
    // the Fen Candle (20): its wax drips, and where a drop will fall a ring is marked round you (drops)
    candle: { every: [3, 4], rest: 2.0, snap: { near: 150, depth: 0.3, windup: 0.65, every: 2.2, hit: 16 }, phases: [
      { keep: 520, speed: 44, every: 3.0, windup: 1.0, notes: 1, spread: 0.3, most: 3, note: { speed: 280, hit: 13, depth: 0.12, life: 1250 },
        drops: { first: 4.0, every: 5.0, n: 2, mark: 0.95, near: 95, depth: 0.17, apart: 190, hit: 13 } },
      { keep: 500, speed: 54, every: 2.6, windup: 0.9, notes: 2, spread: 0.3, most: 4, note: { speed: 320, hit: 13, depth: 0.12, life: 1250 },
        drops: { first: 3.0, every: 4.2, n: 3, mark: 0.85, near: 95, depth: 0.17, apart: 190, hit: 14 } },
    ] },
    // the Wisp Wheel (30): drops too, and it goes out and lights again on the other side of you (blink)
    wheel: { every: [3, 4], rest: 1.9, snap: { near: 160, depth: 0.32, windup: 0.6, every: 2.0, hit: 17 }, phases: [
      { keep: 520, speed: 48, every: 3.2, windup: 0.95, notes: 2, spread: 0.3, most: 4, note: { speed: 290, hit: 14, depth: 0.12, life: 1250 },
        drops: { first: 4.5, every: 5.0, n: 2, mark: 0.85, near: 95, depth: 0.17, apart: 180, hit: 14 }, blink: { every: 9, time: 1.1, side: 0.85 } },
      { keep: 500, speed: 58, every: 2.7, windup: 0.85, notes: 3, spread: 0.34, most: 6, note: { speed: 330, hit: 14, depth: 0.12, life: 1250 },
        drops: { first: 3.0, every: 4.0, n: 3, mark: 0.8, near: 95, depth: 0.17, apart: 180, hit: 15 }, blink: { every: 7, time: 0.9, side: 0.8 } },
    ] },
    // the Lantern Queen (40): drops, and little wisps called to her, each singing a note of its own (calls)
    queen: { every: [3, 4], rest: 1.8, snap: { near: 160, depth: 0.32, windup: 0.6, every: 2.0, hit: 18 }, phases: [
      { keep: 520, speed: 50, every: 3.0, windup: 0.9, notes: 2, spread: 0.3, most: 4, note: { speed: 310, hit: 15, depth: 0.12, life: 1250 },
        drops: { first: 5.0, every: 5.0, n: 2, mark: 0.8, near: 95, depth: 0.17, apart: 180, hit: 15 }, calls: { first: 6, every: 10, n: 2, most: 3 } },
      { keep: 500, speed: 60, every: 2.6, windup: 0.8, notes: 3, spread: 0.3, most: 5, note: { speed: 340, hit: 15, depth: 0.12, life: 1250 },
        drops: { first: 3.0, every: 4.0, n: 3, mark: 0.75, near: 95, depth: 0.17, apart: 180, hit: 16 }, calls: { first: 3, every: 8, n: 2, most: 4 } },
    ] },
    // the Great Wisp (50): all of it, more often
    greatwisp: { every: [3, 4], rest: 1.7, snap: { near: 170, depth: 0.34, windup: 0.55, every: 1.9, hit: 19 }, phases: [
      { keep: 520, speed: 52, every: 2.8, windup: 0.85, notes: 2, spread: 0.3, most: 5, note: { speed: 330, hit: 14, depth: 0.12, life: 1250 },
        drops: { first: 4.0, every: 4.5, n: 3, mark: 0.8, near: 95, depth: 0.17, apart: 170, hit: 16 }, blink: { every: 9, time: 1.0, side: 0.85 }, calls: { first: 7, every: 11, n: 2, most: 3 } },
      { keep: 500, speed: 62, every: 2.6, windup: 0.75, notes: 3, spread: 0.32, most: 6, note: { speed: 360, hit: 13, depth: 0.12, life: 1250 },
        drops: { first: 2.5, every: 3.6, n: 3, mark: 0.72, near: 100, depth: 0.17, apart: 170, hit: 17 }, blink: { every: 7, time: 0.8, side: 0.8 }, calls: { first: 3, every: 8, n: 3, most: 4 } },
    ] },
    cuckoo: { every: [3, 4], rest: 2.0, snap: { near: 150, depth: 0.3, windup: 0.65, every: 2.2, hit: 16 }, phases: [
      { keep: 520, speed: 44, every: 3.5, windup: 1.05, notes: 1, spread: 0.3, most: 3, note: { speed: 260, hit: 13, depth: 0.12, life: 1250 },
        cones: { first: 4.5, every: 6.0, n: 1, mark: 1.25, near: 95, depth: 0.17, apart: 220, hit: 14 } },
      { keep: 500, speed: 56, every: 2.9, windup: 0.9, notes: 2, spread: 0.3, most: 4, note: { speed: 310, hit: 13, depth: 0.12, life: 1250 },
        cones: { first: 3.5, every: 4.8, n: 2, mark: 1.1, near: 95, depth: 0.17, apart: 220, hit: 14 } },
    ] },
    // the Carousel Baron rides round and round, out into the street and back: round: seconds a turn;
    // far, out, wide, deep: where the middle of his turn is from you, and how wide and deep it is; he rides down
    // whoever stands there (near, depth). turn: seconds between two times he turns his horse about (0: never), rear: the
    // sign of it. His brass rings circle whoever he throws them at, and close in: from, close: how far out they begin, and
    // how quickly they come; spin: how quickly they circle; high: half as far in depth. foals: seconds between two of them
    baron: { phases: [
      { round: 8.4, far: 300, wide: 285, deep: 0.36, near: 62, depth: 0.15, hit: 15, every: 1.4, turn: 0, rear: 0.9, ring: 4.2, windup: 1.0, rings: 1, loop: { from: 430, close: 66, spin: 1.5, hit: 15, near: 44, depth: 0.15, life: 9 }, foals: 0 },
      { round: 6.2, far: 290, wide: 300, deep: 0.4, near: 62, depth: 0.15, hit: 15, every: 1.4, turn: 7.5, rear: 0.8, ring: 3.4, windup: 0.8, rings: 2, loop: { from: 430, close: 78, spin: 1.9, hit: 15, near: 44, depth: 0.15, life: 8 }, foals: 16 },
    ], foal: "horse" },
    // the Scarecrow King on his pole: what he does, in this order, over and over. crows: how many, each with its own
    // note, swaying as they come; straw: so many whirls along the street; hop: a hop to his place; leap: high up, and
    // down on the marked spot where you stood. pause: between two of them
    king: { phases: [
      { act: ["crows", "hop", "straw", "hop", "hop", "leap", "back", "rest"], pause: 0.75, rest: 1.5, keep: 450, hop: { time: 0.5, far: 150, high: 70 }, leap: { mark: 1.0, time: 0.75, high: 420, near: 105, depth: 0.2, hit: 20 }, crows: 2, windup: 0.95, crow: { speed: 190, hit: 14, depth: 0.12, life: 1200, sway: 0.13 }, straw: 1, whirl: { speed: 300, hit: 15, depth: 0.15, life: 1200 }, behind: 0 },
      { act: ["crows", "hop", "leap", "back", "straw", "hop", "crows", "hop", "leap", "back", "rest"], pause: 0.5, rest: 1.2, keep: 420, hop: { time: 0.42, far: 170, high: 90 }, leap: { mark: 0.85, time: 0.62, high: 460, near: 105, depth: 0.2, hit: 20 }, crows: 3, windup: 0.75, crow: { speed: 230, hit: 14, depth: 0.12, life: 1200, sway: 0.15 }, straw: 2, whirl: { speed: 350, hit: 15, depth: 0.15, life: 1200 }, behind: 1 },
    ] },
    ...NUMBERS,
  },

  /* ------------------------------------------------------------------ the ghosts */
  // won from a boss, for good (the campaign): their notes call them, and then they rest `again` seconds before
  // they can be called again (the clock is on their portraits; Lionel, #3799). The shop's steps for them are in
  // shop.upgrades. Beethoven knocks: every knock hits everybody on the screen. Mozart's run heals and sends
  // golden bolts, at most `bolts` a burst.
  // A summon, before the level's growth: Beethoven 8 knocks x 3.2 = 25.6 into every enemy on the screen (76.8 with
  // three of them, 128 with five). Mozart 5 bursts x 3 bolts x 6 = 90 with three or more on the screen, 30 into a
  // lone one (it was 4.5 a bolt: 67.5 and 22.5, below Beethoven's three-enemy 76.8 although he is won ten levels
  // later; now he passes Beethoven on a few enemies and heals, and Beethoven still wins a crowd)
  // FOUR MORE (Lionel, 2026-12-04: "let's also add in Chopin, Liszt, Rachmaninoff, and Bach ghosts but you can only have
  // two ghosts active at one time and you set this in the shop"), each won from the boss of his level, each a little
  // stronger than the ones before in his own way, and none the pick for every fight. Before the level's growth:
  //   Chopin (40) hardly hits. His nocturne slows everything on the screen to half speed for 9 s from 0.5 (a boss to
  //     three quarters, and the enemies' shots in the air too), the longest any ghost stands by him, and every second
  //     heals 3% of his health (27% in all, Mozart's 65% comes at once) and 4% of each soldier's (36%), and stings every
  //     enemy on the screen 0.8 (7.2 a head, Beethoven 25.6: his steps grow the sting, as every ghost's grow his blows).
  //     Against a crowd that hits hard he saves more than Mozart heals; against a lone slow one he does little.
  //   Liszt (50): 16 little bells x 2.4, each leaping on to 2 more enemies: 38.4 into a lone one (Mozart 30, Beethoven
  //     25.6), 76.8 into two, 115.2 spread over three or more (Mozart 90, Beethoven 76.8). Beethoven still wins five and
  //     more (128), and Liszt heals nobody.
  //   Bach (60): organ pipes rise 150 in front of him (on the side the nearest enemy is) for 7.5 s: they stop every shot,
  //     hold the creatures 40 beyond them, and 4 voices x 7 = 28 hit everyone within 480 beyond them as each enters, with
  //     a shove back of 70. 28 a head is Beethoven's 25.6 and more, but only on one side; the wall is his own.
  //   Rachmaninoff (70): 3 bells x 30 = 90 into one enemy, the strongest (the boss if there is one): the heaviest single
  //     blows of any ghost. A boss takes 0.45 of what is not a fireball (boss.helped): 40.5, where Liszt does 17.3,
  //     Mozart 13.5 and Beethoven 11.5; into a crowd he still does 90 to one of them only.
  // owed: he came after runs that are past his level already; such a run is given him when it is read (campaign.js revive),
  // with the screen that says so, as if his level had just been won.
  // Their summons begin on notes of their own in each hand (none shares a first note with another ghost, so any two can
  // come along), inside the hand's range and on the keys the page draws and the letters play (G3 to F5 in the right hand,
  // G2 to G4 in the left: four_ghosts_test). So Chopin's nocturne is an octave lower in the right hand, and the two that
  // begin on A where Mozart already does, Bach's Toccata (A G A, D C sharp D) and Rachmaninoff's three bells (A, G sharp,
  // C sharp), are a semitone away: the Toccata a semitone higher (B flat, A flat, B flat, E flat, D, E flat), the bells a
  // semitone lower (A flat, G, C)
  ghosts: {
    beethoven: { name: "Beethoven's ghost", short: "Beethoven", level: 20, phrase: { r: "G4e G4e G4e Eb4h", l: "G3e G3e G3e Eb3h" }, tune: "Beethoven's Fifth, the opening", key: 0, first: 0.75, gap: 0.5, knocks: 8, damage: 3.2, grow: 0.04, stay: 6.8, again: 90, says: "His eight knocks shake the whole street: everybody on the screen is hit", does: "Knocks hit the whole street" },
    mozart: { name: "Mozart's ghost", short: "Mozart", level: 30, phrase: { r: "A4s B4s C5s D5s E5q", l: "A3s B3s C4s D4s E4q" }, key: 0, first: 0.55, gap: 0.48, bursts: 5, bolts: 3, heal: 0.65, party: 1.0, mana: 8, damage: 6, grow: 0.04, stay: 4.6, again: 90, says: "Heals you and your party, restores mana, and sends golden bolts into every enemy", does: "Heals, mana, golden bolts" },
    chopin: { name: "Chopin's ghost", short: "Chopin", level: 40, phrase: { r: "Bb3e G4q. F4e G4q F4e Eb4h", l: "Bb2e G3q. F3e G3q F3e Eb3h" }, tune: "Chopin's Nocturne in E flat, the opening", key: 0, first: 0.5, every: 1, slow: 0.5, boss: 0.5, heal: 0.03, party: 0.04, damage: 0.8, grow: 0.04, stay: 9.5, again: 90, owed: true, says: "His nocturne slows the whole street for nine seconds, heals you and your party a little every second, and stings every enemy", does: "Slows the street, heals" },
    liszt: { name: "Liszt's ghost", short: "Liszt", level: 50, phrase: { r: "D#4s D#5s C#4s D#5s B3s D#5s", l: "D#3s D#4s C#3s D#4s B2s D#4s" }, tune: "La Campanella, the little bell", key: 0, first: 0.6, gap: 0.2, bells: 16, chain: 2, flight: 0.3, leap: 0.14, damage: 2.4, grow: 0.04, stay: 4.2, again: 90, owed: true, says: "Sixteen little bells fly from his hands, and each one leaps on to two more enemies", does: "Bells that leap on" },
    bach: { name: "Bach's ghost", short: "Bach", level: 60, phrase: { r: "Bb4s Ab4s Bb4q Eb4s D4s Eb4h", l: "Bb3s Ab3s Bb3q Eb3s D3s Eb3h" }, tune: "Bach's Toccata in D minor, the opening", key: 0, first: 0.7, gap: 1.1, voices: 4, damage: 7, grow: 0.04, ahead: 150, hold: 40, reach: 480, back: 70, shove: 900, band: 36, stay: 7.5, again: 90, owed: true, says: "Organ pipes rise in front of you: they stop enemy shots, hold creatures back, and every voice of his fugue hits them", does: "An organ wall" },
    rachmaninoff: { name: "Rachmaninoff's ghost", short: "Rachmaninoff", level: 70, phrase: { r: "Ab4h G4h C4w", l: "Ab3h G3h C3w" }, tune: "Rachmaninoff's Prelude, the three bells", key: 0, first: 0.9, gap: 1.15, bells: 3, damage: 30, grow: 0.04, stun: 0.6, stay: 4.4, again: 90, owed: true, says: "Three great bells fall on the strongest enemy, the boss if there is one: the heaviest blows of any ghost", does: "Three great bells" },
  },
  along: 2,               // so many of the ghosts he has won come with him into a level; he picks them in the shop

  taunts: {
    chance: 0.28,
    cooldown: 4.5,
    deathSfxChance: 0.42,
    lines: [
      "Flat!",
      "Sharp!",
      "Out of tune!",
      "Too slow!",
      "Wrong tempo!",
      "My turn!",
      "Mind your fingers!",
      "Watch the beat!",
      "Off key!",
      "Encore, wizard!",
    ],
  },

  /* ------------------------------------------------------- the weather, the lamps */
  // a place met again: fog, rain, snow, fireworks, or dark (a power cut: only the lamps
  // he walks past are lit; each gives a little mana)
  weather: { dark: { near: 150, mana: 1 } },
  lamps: {
    vineyard: [70, 1090, 1840, 2580], gate: [20, 560, 1560, 2560], street: [40, 760, 1430, 2440], alley: [1660], market: [60, 840, 1600, 2460], kaffeehaus: [80, 1290, 2420], fair: [20, 700, 1720, 2560], workshop: [60, 980, 1740, 2560], rooftops: [110, 1040, 1760], clocktower: [60, 860, 1400, 2330],
    snow: [60, 800, 1480, 2420], river: [120, 980, 1760, 2500], cemetery: [90, 1010, 1700, 2500], maze: [60, 900, 1660, 2500], opera: [80, 900, 1600, 2500],
    library: [60, 860, 1680, 2540], gloriette: [80, 940, 1720, 2520], catacombs: [70, 880, 1660, 2540], naschmarkt: [60, 880, 1680, 2520], carousel: [80, 920, 1700, 2540],
    harbor: [60, 860, 1680, 2540], ridinghall: [70, 900, 1700, 2540], palmhouse: [80, 900, 1680, 2540], belvedere: [70, 920, 1700, 2540], organloft: [60, 880, 1680, 2540],
    tramdepot: [70, 900, 1700, 2540], theatre: [80, 920, 1700, 2540], observatory: [60, 880, 1680, 2540], canal: [80, 900, 1700, 2540], citadel: [70, 900, 1700, 2540],
    meadowgate: [40, 980, 1600, 2520], brook: [80, 940, 1780, 2560], willowford: [40, 920, 1800, 2580],      // Für Elise's forest: lanterns on posts
    fernhollow: [60, 940, 1720, 2540], millrace: [40, 900, 1760, 2560], bramble: [80, 960, 1700, 2520], owlswatch: [60, 920, 1740, 2560],
    woodcutter: [40, 980, 1680, 2540], mistystair: [80, 900, 1760, 2520], lastlantern: [60, 920, 1720, 2560], musicbox: [120, 1000, 1760, 2560],
    foxglove: [60, 960, 1740, 2540], badgersett: [40, 920, 1780, 2560], hollowoak: [80, 980, 1700, 2520], tarn: [60, 900, 1760, 2560],      // beyond the clearing
    stones: [40, 940, 1720, 2540], kiln: [80, 960, 1760, 2560], ropebridge: [60, 920, 1700, 2540], frosthollow: [40, 980, 1760, 2560], cuckoo: [120, 1000, 1760, 2560],
    // levels 91 to 105 (map 7, the last waltz): every level a place of its own
    ballroom: [80, 900, 1740, 2540], silverhall: [60, 870, 1740, 2540], albertina: [60, 960, 1740, 2560], operaroof: [80, 990, 1730, 2560], fiddler: [80, 920, 1770, 2540],
    concerthouse: [60, 900, 1710, 2540], schubert: [80, 920, 1740, 2540], haydn: [80, 930, 1740, 2520], papageno: [80, 920, 1750, 2540], goldenhall: [60, 900, 1660, 2500],
    steamer: [80, 910, 1730, 2540], greifenstein: [60, 940, 1760, 2560], krems: [80, 910, 1730, 2540], orchard: [60, 950, 1780, 2580], bluetower: [80, 930, 1750, 2540],
    ...LAMPS_M,       // Feux follets' night marsh (marsh.js): lanterns on poles, clear of the ledges
    ...LAMPS_D,       // levels 106 to 120, down the Danube (danube.js): every level a place of its own
  },

  /* ------------------------------------------------------------------ the pace */
  // somebody who reads quickly gets more of them at once: with so many left of a wave
  // (as many as his pace is worth, up to `most`), the next one comes already, and everybody
  // walks up to `haste` quicker (those that fly: `fly` of that). pace: seconds for a right note; at `slow` none of it, at `quick` all
  pace: { slow: 1.95, quick: 0.95, most: 8, haste: 0.6, fly: 0.35, learn: 0.16, after: 5 },

  /* ------------------------------------------------------------------ the cards */
  // three after every level, for the whole campaign. Every list is one number a
  // level of the card; {name} in its words is that number ({name%} as a share).
  // A card can be taken any number of times: past the end of a list its number goes on (powers.js valueAt: an amount
  // by its last step, a share toward a ceiling, a time that falls toward a floor, neither ever reached). `grow` names
  // a key that rule would get wrong: a number is its ceiling (or floor), "stay" keeps the last number, { most } an
  // amount that goes no further (a count of things on the screen at once), { step } another step.
  cards: {
    offer: 3,
    list: {
      force:  { name: "Stronger {bolts}", kind: "fire", says: "Every bolt hits {damage} harder", hymn: "Every note turns {damage} more, and heals more in a boss fight", damage: [1, 2, 3, 4, 5] },
      reach:  { name: "Long arm", kind: "fire", says: "Your {bolts} reach {range%} farther", range: [0.14, 0.28, 0.42], grow: { range: 0.6 } },        // at 60% farther he reaches the edge of the screen
      splash: { name: "Splashing {bolts}", kind: "fire", says: "{share%} of every hit splashes on whoever is near", hymn: "{share%} of every note turns whoever is near as well", share: [0.3, 0.45, 0.6], radius: [115, 135, 160], grow: { share: 0.9, radius: 260 } },
      red:    { name: "Red {bolts}", kind: "fire", says: "Burns on: {burn} a second, for a while", hymn: "Goes on turning it: {burn} a second, for a while", burn: [1, 2, 3], time: 3 },
      blue:   { name: "Blue {bolts}", kind: "fire", says: "Slows whoever it hits by {slow%}", slow: [0.3, 0.42, 0.54], time: 2.6, grow: { slow: 0.75 } },   // never frozen still
      purple: { name: "Purple {bolts}", kind: "fire", says: "Each hit makes the next {per} harder", hymn: "Each note makes the next turn {per} more", per: [1, 1.5, 2], most: [3, 4, 5], time: 5, grow: { most: { most: 6 } } },   // no more than 6 marks: what each is worth goes on
      health: { name: "Stout heart", kind: "you", says: "{hp} more health", hp: [20, 40, 60, 80, 100] },
      mana:   { name: "Deep well", kind: "you", says: "{max} more mana", max: [8, 16, 24, 32, 40] },
      well:   { name: "Quick well", kind: "you", says: "Mana comes back {trickle} a second quicker", trickle: [0.25, 0.5, 0.75, 1] },
      sword:  { name: "Sharper sword", kind: "you", says: "The sword cuts {damage} deeper, and quicker", damage: [2, 4, 6, 9], every: [1.2, 1.05, 0.9, 0.75], grow: { every: 0.4 } },
      shield: { name: "Heavier shield", kind: "you", says: "The shield takes {share%} more of every blow", share: [0.08, 0.16, 0.23, 0.3], grow: { share: 0.45 } },   // and the whole shield stops at 85% (powers.js)
      shoes:  { name: "Faster shoes", kind: "you", says: "You walk {quick%} faster", quick: [0.12, 0.24, 0.36, 0.48, 0.6], grow: { quick: 1 } },   // never twice as fast
      magnet: { name: "Coin magnet", kind: "you", says: "Coins fly to you, each with {mana} mana", near: [210, 420, 2000], mana: [0.3, 0.5, 0.8], grow: { near: "stay" } },   // 2000: the whole screen
      bird:   { name: "Tin bird", kind: "friend", says: "Flies ahead and shoots: {damage}, every {every} seconds", damage: [2, 2, 3, 4], every: [4, 3.2, 2.9, 2.5], grow: { every: 1.2 } },
      star:   { name: "Starfall", kind: "friend", says: "{n} stars fall on them every {every} seconds", n: [2, 3, 4, 5], damage: [4, 5, 5.5, 6], every: [12, 11.2, 10.5, 10], radius: 60, grow: { n: { most: 8 }, damage: { step: 1 }, every: 6 } },   // no more than 8 at once: each hits harder instead
      cloud:  { name: "Small thundercloud", kind: "friend", says: "Goes ahead: lightning, {damage}, every {every} seconds", n: [1, 1, 2, 2], damage: [5, 6, 6, 7], every: [7.4, 6.6, 6, 5.2], speed: 300, off: 150, near: 240, grow: { n: { most: 5 }, every: 2.5 } },
      cat:    { name: "Tin cat", kind: "friend", says: "Runs ahead and pounces for {damage}", damage: [1, 1, 1.5, 2], every: [2, 1.5, 1.5, 1.3], speed: 290, near: 760, reach: 46, grow: { every: 0.6 } },
      balm:   { name: "Quicker healing", kind: "friend", says: "Green notes are back {secs} seconds after a heal", secs: [4, 3, 2], allies: true, grow: { secs: 1 } },
      chorus: { name: "Green song", kind: "friend", says: "Green notes heal {heal} more", heal: [6, 12, 18], allies: true },
      // his soldiers' own (Lionel, #3967: "attack damage for the soldiers or health for the soldiers"), offered only
      // once he has soldiers: their blows, and their health, so much more for every level of the card. Soldiers only,
      // never the priest's converts. Health picked is health had at once: each soldier who lives gets as much more
      // as his whole health grew (campaign.js pick), since nothing refills them between levels
      // they go on as the wizard's own force and health do, the same step every level, with no ceiling (Lionel: no limits)
      drill:  { name: "Drilled soldiers", kind: "friend", says: "Your soldiers hit {share%} harder", share: [0.15, 0.3, 0.45, 0.6], allies: true, grow: { share: { step: 0.15 } } },
      hardy:  { name: "Hardy soldiers", kind: "friend", says: "Your soldiers have {share%} more health", share: [0.2, 0.4, 0.6, 0.8], allies: true, grow: { share: { step: 0.2 } } },
      // his grenades' own (Lionel, 2026-12-05: "upgrades in the cards for the grenades ... an increase in damage of,
      // let's just say, 20% or an increase in the range by 10%"), offered only once grenades are his (a grenade in the
      // bag, one bought in this run, or one of these taken: campaign.js offer), and never both in one deal. Each level
      // is so much of the grenade's own number more (drops.grenade: damage, and range, how far it can be thrown; the
      // blast's size stays), on and on with no ceiling (powers.js grenadeOf). `grenade`: the number the share is of;
      // {base} and {now} in the words are that number before any card and at this level of the card
      blast:  { name: "Stronger grenades", kind: "you", says: "Grenades hit {share%} harder: {base} to {now}", share: [0.2, 0.4, 0.6, 0.8], grenades: true, grenade: "damage", grow: { share: { step: 0.2 } } },
      fling:  { name: "Longer throw", kind: "you", says: "Grenades fly {share%} farther", share: [0.1, 0.2, 0.3, 0.4], grenades: true, grenade: "range", grow: { share: { step: 0.1 } } },
    },
  },

  /* ------------------------------------------------------------------- drops */
  drops: {
    chance: 0.055,        // for every enemy beaten, but never in level 1's first wave
    weights: { splash: 5, grenade: 5, staff: 1 },
    splash: { time: 15, share: 0.5, radius: 145 },                             // a splash fireball, for a while
    // kept; thrown the way he faces, as far as its key is held: tap: less than this is at his feet; full: this long is as far as it goes.
    // damage and range before his cards: Stronger grenades and Longer throw add to them (cards.list blast, fling)
    grenade: { most: Infinity, damage: 14, radius: 360, range: 900, tap: 0.1, full: 1.0, flight: 0.5, more: 0.4 },
    staff: { damage: 1, most: 3 },                                             // a better staff: for the campaign
    life: 26,             // seconds it lies there
  },

  /* ------------------------------------------------------ recruitment, allies */
  // recruitment is a conversion: for one round he is a priest, who moves up and down and
  // no more; units walk at him, and each must be sung over three or four times. It ends as
  // soon as he has his soldiers, or at the first wrong note, or when one of them hits him
  recruit: {
    everyLevels: 5,       // recruitment runs after every 5th level (5, 10, 15, 20, 25, 30, ...)
    soldiers: 2,          // so many to begin with; every bigger barracks is one more
    party: 36,            // no more than this many walk with him (was 12). Measured on a phone-sized screen: 36 soldiers cost about 1.3 times the frame time of 12, 48 about 1.5. One name each: keep campaign.js NAMES at least this long
    start: 1.6,           // seconds before the first
    anyKeyAfterBegin: 600, anyKeyAfterEnd: 900,          // ms: from then on any key goes on from the box before and after the round
    first: 0.05, every: 4.75, quicker: 0.9, least: 1.1,   // seconds to the first unit, then between two, each time that much quicker
    speed: 84, faster: 1.11,                              // how quickly they walk, units a second, and how much quicker each is than the one before
    phrases: [3, 4],      // so many phrases over each, one at a time
    from: 1500,           // where they come from, and where he stands, from the left
    at: 250, reach: 58, depth: 0.14, line: 0.07, drift: 0.04, windup: 0.35,
    power: 1.1,           // how strong soldiers are
    most: 4,              // notes in a phrase at most
    units: 4,             // no more than this many on their way at once
    walk: 0.75,           // how quickly he moves up and down
    longest: 120,
  },
  allies: {
    health: 0.6,          // every soldier's health is this much of what its line says: the one number to change
    // a soldier keeps the share of his health he ended a level with, won or lost, into the next one: nothing refills it
    // between levels (Lionel, 2026-12-04). In a level green notes heal him, and so do the priest's boss notes and Mozart.
    // Kept in the run as `hp` on the soldier, a share of his health (none: full); one recruited or bought comes full
    kinds: {
      swordsman: { name: "Swordsman", hp: 90, damage: 1.8, every: 1.6, windup: 0.25, reach: 62, speed: 165, depth: 0.5 },
      archer:    { name: "Flute archer", hp: 40, damage: 1.5, every: 2.3, windup: 0.4, reach: 380, speed: 160, depth: 0.5, dart: 620 },
      knight:    { name: "Knight", hp: 132, damage: 3.6, every: 3.4, windup: 0.5, reach: 300, speed: 175, depth: 0.6, charge: { speed: 430, past: 120, depth: 0.13 } },
      // a mage's star hits whoever it lands on and everybody near, and slows them; a cannon's cork hits a whole heap
      mage:      { name: "Mage", hp: 44, damage: 2.6, every: 4.2, windup: 0.8, reach: 430, speed: 155, depth: 0.5, dart: 420, star: { radius: 130, slow: 0.35, time: 1.8 } },
      cannon:    { name: "Cannon", hp: 96, damage: 6, every: 5.6, windup: 0.9, reach: 560, speed: 120, depth: 0.3, dart: 480, cork: { radius: 150, flight: 0.9 } },
    },
    gang: 2,              // no more than so many enemies set on one of them; the rest come on at the wizard
    crowd: 3, crowding: 0.75, // more than so many are in one another's way: each strikes (crowd / how many) to that power as hard
    heal: 10,             // what their green notes give back (when they were one note); a passage gives `healMore` of it more
    healMore: 0.12,       // for every note past the first: a longer one takes longer to play, and per minute they heal about as much as before
    healEvery: 5,         // seconds after a heal in which nobody carries any
    below: 0.5,           // and only who has less than this share of his health does
    cards: 2,             // so many show their notes at once, the worst hurt
    chips: 12,            // up to so many soldiers each have a chip with his name in the corner; a bigger army, a small bar each
    ahead: 250,           // the cat and the bird go this far ahead of him
    near: 720,            // the bird goes for whoever is this near to him
    // soldiers walk with him (Lionel, #3799): each has his own place in a loose escort around him, [how far along the
    // street from him, how much deeper in it]; those who fight hand to hand go before him, the way the enemies come,
    // those who shoot behind him; more than there are places stand a row further out. As soon as an enemy is on the
    // screen they go for it (whom they can reach), and when nobody is on the screen any more they come back
    escort: {
      before: [[125, 0.2], [125, -0.2], [175, 0.04], [190, 0.32], [190, -0.3], [235, -0.13], [240, 0.18]],
      behind: [[-110, 0.22], [-110, -0.22], [-160, 0.05], [-175, 0.33], [-175, -0.3], [-220, -0.13], [-225, 0.18]],
      row: 70,            // a row further out is this much further along (at 60 the 15th of a side stood on the 8th: from fifteen on they stood in one another)
      loose: 30,          // this near his place a soldier stands still: they keep with him, not in step with every footstep
    },
    catchUp: 1.7,         // a soldier this far (220) from where he wants to be runs this much quicker; walking with him, never slower than he walks
    goneOnFall: true,     // an ally that dies is gone for good, also when the wizard falls in the same fight
    // the green notes are a short passage, never one note (Lionel, 2026-12-04: "It shouldn't just be one note to heal
    // your ally. The healing passages should take from a smaller subsection of passages that are shorter than the usual
    // ones from the enemies but still longer than just one note"). These few, by hand, on white keys only and within the
    // keys the hand has on the screen (right G3 to F5, left G2 to G4): bits of scales and broken chords. A level plays the first notes of each,
    // one fewer than its usual enemy card (the median), at least `least` and at most `most` (levels.js healLength); they come in turn
    passages: {
      least: 2, most: 4,
      r: ["C5 D5 E5 F5", "E5 D5 C5 B4", "G3 A3 B3 C4", "A4 G4 F4 E4", "C4 E4 G4 C5", "F5 D5 B4 G4", "A3 C4 E4 A4", "F4 A4 C5 F5"],
      l: ["D3 E3 F3 G3", "G4 F4 E4 D4", "G2 A2 B2 C3", "A3 G3 F3 E3", "C3 E3 G3 C4", "F4 D4 B3 G3", "A2 C3 E3 A3", "F3 A3 C4 F4"],
    },
    // a bell's note and a priest's convert's card, by hand: one note each, whichever fits just now
    notes: {
      r: [{ from: "int-6th-mel", start: 1, count: 1 }, { from: "int-7th-mel", start: 1, count: 1 }, { from: "int-8ve-mel", start: 1, count: 1 }, "note-G4", "note-F4", "note-D4", "note-E4", "note-C4"],
      l: [{ from: "broken-F-lh", start: 1, count: 1 }, { from: "broken-G-lh", start: 1, count: 1 }, { from: "broken-F-lh", start: 2, count: 1 }, "note-G3", "note-F3", "note-D3", "note-E3", "note-C3"],
    },
  },

  /* -------------------------------------------------------------------- the shop */
  // coins buy items (used up), upgrades (kept) and what the barracks may do. price: the
  // first one's; more: each further one costs that many times the one before; most: so
  // many (an item in the bag; an upgrade has no most); gives: what one step of it is worth
  shop: {
    // No upgrade has a last step (Lionel, 2026-12-04: "remove the limit from the upgrades in the shop"), as no card has
    // a last level: the staff, the sword, the shield, the charms, every ghost's steps and the bigger barracks can be
    // bought again and again (powers.js stepsAt says what n steps come to). The bag and the soldiers keep their limits.
    // What the next step costs (campaign.js priceOf): price, then `more` times the one before for the first `first`
    // steps, today's prices (3: where the steps used to end); past them each step costs `past` of the third step's
    // price more than the one before, a straight line, so the next step is never out of reach.
    // The arithmetic. A fair player (tools/level_balance.mjs, 3 seeds a level, every level won, no chests, no shop)
    // brings home after a level: about 190 coins at levels 51 to 60, 290 at 61 to 70, 840 at 71 to 80, 950 at 81 to 90.
    // Step 3 costs 135 to 228 (sword to barracks; the staff 204). At past 0.35 a step goes up by a third of that each
    // time, as step 3 went up from step 2 (1.5 and 1.55 make that 0.33 and 0.35). The staff: step 4 276, step 5 347
    // (1.5 and 2 levels' coins at 51 to 60), step 10 705 (2.5 levels at 61 to 70), step 20 1419 (1.5 levels at 81 to 90).
    // The barracks, the dearest: 308, 388, 787, 1586. With soldiers and potions to buy too, a step past 3 is a few
    // levels' savings, never dozens. Going on at 1.55 instead, step 10 of the staff would be 4391 and step 20 350,925
    first: 3, past: 0.35,
    // every ghost's steps past their lists, as a card's grow (a ghost's own grow wins): his rest (`again`, 60 s at step
    // 3) falls toward half a minute and never reaches it (45 s at step 5, 37 at 10, 33 at 20), so a ghost bought to any
    // step is still a summon for the hard moment, not a spell for every fight. A ghost added later goes the same way
    ghostGrow: { again: 30 },
    items: {
      mana:    { name: "Mana potion", price: 30, more: 1.15, most: Infinity, says: "Full mana, drunk in the fight with its key" },
      health:  { name: "Health potion", price: 38, more: 1.15, most: Infinity, says: "Half his health, drunk in the fight with its key", share: 0.5 },
      grenade: { name: "Grenade", price: 34, more: 1.15, most: Infinity, says: "Hold its key: the longer, the farther" },
      revive:  { name: "Spare spring", price: 140, more: 1.6, most: 1, says: "When he falls it winds him up again, once", share: 0.5, safe: 2 },
    },
    upgrades: {
      // a wizard whose spell has words of its own says them (the priest: hymn), as the cards do. An amount (gives: one
      // number) goes on by it at every step. A share is a list of what its steps come to (today's three), and past them
      // goes toward the ceiling in its grow, as a card's share does, never there
      staff:  { name: "A better staff", price: 85, more: 1.55, gives: 1, says: "Every bolt hits {gives} harder", hymn: "Every note turns {gives} more, and heals more in a boss fight" },
      sword:  { name: "Longer sword", price: 60, more: 1.5, gives: 2, says: "The sword cuts {gives} deeper" },
      // his own shield takes 40% (shield above): with the shop's it comes near 80% and never gets there, so a card
      // still adds something before the whole shield stops at 85% (powers.js). 24% at step 4, 27 at 5, 34 at 10, 37 at 20
      shield: { name: "Bigger shield", price: 65, more: 1.5, gives: [0.06, 0.12, 0.18], grow: { gives: 0.4 }, says: "Takes more of every blow" },
      purse:  { name: "Purse magnet", price: 50, more: 1.5, gives: 70, says: "Coins come from farther off" },
      // recruits walk at no less than 40% of their pace however long he chants: they still come, and the round still
      // ends. 40% slower at step 4, 45 at 5, 53 at 10, 57 at 20
      chant:  { name: "The priest's chant", price: 70, more: 1.5, gives: [0.1, 0.2, 0.3], grow: { gives: 0.6 }, says: "Recruits walk slower, never to a stop" },
      heal:   { name: "Healing", price: 60, more: 1.5, gives: 6, says: "Green notes heal {gives} more" },
      // a ghost's steps, on the shelf once he has won that ghost (Lionel, #3799): each makes his blows harder and brings
      // him back sooner. damage: a knock (a golden bolt) after each step; again: seconds before he can be called again.
      // Past the lists his damage goes on by its last step and his rest toward the shop's ghostGrow (above).
      // In its words {damage} and {again} are what he has now and what the next step makes of it. Every ghost's steps have
      // the same shape (a damage list, an again list); the later ones cost more: they are won later, when a level brings
      // more coins. Chopin's steps grow his sting, not his heal (that stays 3% a second at every step)
      beethoven: { name: "Beethoven's ghost", ghost: "beethoven", price: 90, more: 1.55, damage: [3.8, 4.4, 5], again: [80, 70, 60], says: "Knocks {damage}, back in {again} s" },
      mozart:    { name: "Mozart's ghost", ghost: "mozart", price: 90, more: 1.55, damage: [7, 8, 9], again: [80, 70, 60], says: "Golden bolts {damage}, back in {again} s" },
      chopin:    { name: "Chopin's ghost", ghost: "chopin", price: 110, more: 1.55, damage: [1, 1.2, 1.4], again: [80, 70, 60], says: "Stings {damage} a second, back in {again} s" },
      liszt:     { name: "Liszt's ghost", ghost: "liszt", price: 130, more: 1.55, damage: [2.8, 3.2, 3.6], again: [80, 70, 60], says: "Little bells {damage}, back in {again} s" },
      bach:      { name: "Bach's ghost", ghost: "bach", price: 150, more: 1.55, damage: [8.2, 9.4, 10.6], again: [80, 70, 60], says: "Each voice {damage}, back in {again} s" },
      rachmaninoff: { name: "Rachmaninoff's ghost", ghost: "rachmaninoff", price: 170, more: 1.55, damage: [35, 40, 45], again: [80, 70, 60], says: "Each bell {damage}, back in {again} s" },
    },
    barracks: {
      // one more soldier a recruitment at every step, until a recruitment brings a whole army (recruit.party): no step
      // after that is sold, and no recruitment ever takes the army past its limit (campaign.js soldiersOf, places)
      budget:    { name: "Bigger barracks", price: 95, more: 1.55, gives: 1, says: "One more soldier in every recruitment" },
      // a soldier bought costs 15% more each time, as the potions do (Lionel, 2026-12-05: "The soldiers should also go
      // up in price as you buy more of them, just like the potions"); each kind counts its own (run.bought, campaign.js
      // priceOf), and recruits who join for free leave the price where it was
      swordsman: { name: "Swordsman", price: 100, more: 1.15, most: 99, unit: "swordsman", says: "Joins you at once" },
      archer:    { name: "Flute archer", price: 125, more: 1.15, most: 99, unit: "archer", says: "Shoots darts from afar" },
      knight:    { name: "Knight", price: 175, more: 1.15, most: 99, unit: "knight", says: "Charges through a whole line" },
      mage:      { name: "Mage", price: 200, more: 1.15, most: 99, unit: "mage", level: 20, says: "His stars slow a whole crowd" },
      cannon:    { name: "Cannon", price: 250, more: 1.15, most: 99, unit: "cannon", level: 20, says: "Corks, with a bang" },
    },
  },

  /* ------------------------------------------------------------------- ledges */
  // Two heights above the street, at its back. Enemies walk along a ledge toward
  // the wizard and come down before they reach him; he stays on the ground. The
  // three looks draw the very same ledges. x0, x1: along the street, which
  // repeats every `period`; h: which height; down: how its left end comes down.
  ledges: {
    heights: [0, 96, 184], // how high the ground and the two heights are
    z: -0.34,              // how far back they stand (the walking lanes are 0 to 1)
    pace: 0.62,            // how quickly they walk up there, as a share of their walk on the street
    margin: 26,            // nobody starts closer than this to an end
    dropAt: 190,           // this close to the wizard, whoever is still up hops down
    //     seconds it takes, and how far along the street it leads
    ways: { steps: { time: 1.5, run: 112 }, ladder: { time: 1.0, run: 12 }, plank: { time: 1.2, run: 128 }, hop: { time: 0.5, run: 46 }, glide: { time: 1.5, run: 190 } },
    settle: 2.4,           // how quickly somebody who came down walks out to his own lane
    period: 2640,
    places: {
      vineyard: [            // terraces and dry stone walls
        { x0: 160, x1: 980, h: 1, down: "steps" }, { x0: 430, x1: 800, h: 2, down: "ladder" },
        { x0: 1200, x1: 1720, h: 1, down: "plank" },
        { x0: 1960, x1: 2520, h: 1, down: "steps" }, { x0: 2100, x1: 2430, h: 2, down: "ladder" },
        { x0: 1350, x1: 1640, h: 2, down: "ladder" } ],
      gate: [                // the landing of the steps, and the wall walk
        { x0: 760, x1: 1420, h: 1, down: "steps" }, { x0: 950, x1: 1330, h: 2, down: "steps" },
        { x0: 1700, x1: 2440, h: 1, down: "ladder" }, { x0: 1900, x1: 2330, h: 2, down: "ladder" } ],
      street: [              // stalls and awnings, balconies and a low roof
        { x0: 150, x1: 640, h: 1, down: "ladder" }, { x0: 290, x1: 590, h: 2, down: "ladder" },
        { x0: 880, x1: 1300, h: 1, down: "plank" },
        { x0: 1560, x1: 2260, h: 1, down: "steps" }, { x0: 1740, x1: 2140, h: 2, down: "ladder" },
        { x0: 990, x1: 1240, h: 2, down: "ladder" } ],
      alley: [               // steps up to a door, gangways, a low shed
        { x0: 470, x1: 900, h: 1, down: "steps" }, { x0: 580, x1: 850, h: 2, down: "ladder" },
        { x0: 1120, x1: 1500, h: 1, down: "ladder" },
        { x0: 1780, x1: 2330, h: 1, down: "plank" }, { x0: 1930, x1: 2250, h: 2, down: "ladder" } ],
      market: [              // the roofs of the stalls, a loft over the scales
        { x0: 180, x1: 720, h: 1, down: "ladder" }, { x0: 330, x1: 640, h: 2, down: "ladder" },
        { x0: 960, x1: 1480, h: 1, down: "plank" },
        { x0: 1700, x1: 2300, h: 1, down: "ladder" }, { x0: 1850, x1: 2180, h: 2, down: "ladder" } ],
      kaffeehaus: [          // the terrace, the balcony over it
        { x0: 300, x1: 1120, h: 1, down: "steps" }, { x0: 500, x1: 980, h: 2, down: "ladder" },
        { x0: 1520, x1: 2240, h: 1, down: "steps" }, { x0: 1700, x1: 2120, h: 2, down: "ladder" } ],
      fair: [                // the stage, the carousel's deck, the ticket booth
        { x0: 140, x1: 560, h: 1, down: "ladder" },
        { x0: 860, x1: 1560, h: 1, down: "steps" }, { x0: 1020, x1: 1430, h: 2, down: "ladder" },
        { x0: 1900, x1: 2440, h: 1, down: "plank" }, { x0: 2040, x1: 2360, h: 2, down: "ladder" } ],
      workshop: [            // workbenches and shelves
        { x0: 160, x1: 840, h: 1, down: "ladder" }, { x0: 300, x1: 760, h: 2, down: "ladder" },
        { x0: 1120, x1: 1620, h: 1, down: "plank" },
        { x0: 1860, x1: 2500, h: 1, down: "ladder" }, { x0: 2000, x1: 2420, h: 2, down: "ladder" } ],
      rooftops: [            // a higher roof, and a higher one
        { x0: 220, x1: 900, h: 1, down: "plank" }, { x0: 380, x1: 800, h: 2, down: "ladder" },
        { x0: 1180, x1: 1640, h: 1, down: "ladder" },
        { x0: 1900, x1: 2480, h: 1, down: "plank" }, { x0: 2060, x1: 2400, h: 2, down: "ladder" } ],
      clocktower: [          // the beams the bells hang from
        { x0: 160, x1: 700, h: 1, down: "ladder" }, { x0: 300, x1: 620, h: 2, down: "ladder" },
        { x0: 1500, x1: 2180, h: 1, down: "ladder" }, { x0: 1660, x1: 2080, h: 2, down: "ladder" } ],
      snow: [                // the steps of the frozen fountain, a stall, a low roof
        { x0: 200, x1: 700, h: 1, down: "steps" }, { x0: 320, x1: 620, h: 2, down: "ladder" },
        { x0: 1560, x1: 2300, h: 1, down: "ladder" }, { x0: 1740, x1: 2180, h: 2, down: "ladder" } ],
      river: [               // the parapet, the toll house in the middle of the bridge
        { x0: 240, x1: 900, h: 1, down: "steps" },
        { x0: 1120, x1: 1680, h: 1, down: "steps" }, { x0: 1230, x1: 1580, h: 2, down: "ladder" },
        { x0: 1900, x1: 2460, h: 1, down: "steps" } ],
      cemetery: [            // the vaults, the chapel's low roof
        { x0: 200, x1: 760, h: 1, down: "steps" }, { x0: 320, x1: 660, h: 2, down: "ladder" },
        { x0: 1140, x1: 1560, h: 1, down: "ladder" },
        { x0: 1820, x1: 2420, h: 1, down: "steps" }, { x0: 1960, x1: 2320, h: 2, down: "ladder" } ],
      maze: [                // clipped hedges with walks along their tops, the summer house
        { x0: 180, x1: 820, h: 1, down: "ladder" }, { x0: 320, x1: 700, h: 2, down: "ladder" },
        { x0: 1040, x1: 1580, h: 1, down: "steps" }, { x0: 1180, x1: 1460, h: 2, down: "steps" },
        { x0: 1780, x1: 2420, h: 1, down: "ladder" } ],
      opera: [               // the boxes, one above the other
        { x0: 180, x1: 800, h: 1, down: "ladder" }, { x0: 220, x1: 760, h: 2, down: "ladder" },
        { x0: 1000, x1: 1500, h: 1, down: "steps" }, { x0: 1040, x1: 1460, h: 2, down: "ladder" },
        { x0: 1700, x1: 2400, h: 1, down: "ladder" }, { x0: 1760, x1: 2340, h: 2, down: "ladder" } ],
      library: [             // bookcases and upper reading galleries
        { x0: 200, x1: 760, h: 1, down: "ladder" }, { x0: 280, x1: 680, h: 2, down: "ladder" },
        { x0: 1020, x1: 1580, h: 1, down: "steps" }, { x0: 1120, x1: 1480, h: 2, down: "ladder" },
        { x0: 1840, x1: 2420, h: 1, down: "ladder" }, { x0: 1940, x1: 2320, h: 2, down: "ladder" } ],
      gloriette: [           // sandstone terraces and columned loggia
        { x0: 240, x1: 820, h: 1, down: "steps" }, { x0: 360, x1: 720, h: 2, down: "steps" },
        { x0: 1100, x1: 1620, h: 1, down: "steps" },
        { x0: 1860, x1: 2420, h: 1, down: "steps" }, { x0: 1980, x1: 2320, h: 2, down: "ladder" } ],
      catacombs: [           // burial vaults and iron catwalks
        { x0: 210, x1: 770, h: 1, down: "steps" }, { x0: 320, x1: 670, h: 2, down: "ladder" },
        { x0: 1030, x1: 1560, h: 1, down: "plank" },
        { x0: 1820, x1: 2420, h: 1, down: "steps" }, { x0: 1950, x1: 2320, h: 2, down: "ladder" } ],
      naschmarkt: [          // spice stalls and pavilion catwalks
        { x0: 200, x1: 740, h: 1, down: "ladder" }, { x0: 300, x1: 650, h: 2, down: "ladder" },
        { x0: 1040, x1: 1580, h: 1, down: "plank" },
        { x0: 1820, x1: 2380, h: 1, down: "ladder" }, { x0: 1940, x1: 2280, h: 2, down: "ladder" } ],
      carousel: [            // carnival booths and carousel balconies
        { x0: 220, x1: 780, h: 1, down: "steps" }, { x0: 340, x1: 690, h: 2, down: "ladder" },
        { x0: 1060, x1: 1590, h: 1, down: "steps" }, { x0: 1160, x1: 1480, h: 2, down: "ladder" },
        { x0: 1840, x1: 2420, h: 1, down: "ladder" } ],
      harbor: [              // timber pier decks and crane bridges
        { x0: 220, x1: 760, h: 1, down: "plank" }, { x0: 340, x1: 660, h: 2, down: "ladder" },
        { x0: 1020, x1: 1560, h: 1, down: "steps" },
        { x0: 1840, x1: 2400, h: 1, down: "plank" }, { x0: 1960, x1: 2300, h: 2, down: "ladder" } ],
      ridinghall: [          // baroque arcades and royal spectator boxes
        { x0: 200, x1: 780, h: 1, down: "steps" }, { x0: 300, x1: 680, h: 2, down: "ladder" },
        { x0: 1040, x1: 1580, h: 1, down: "steps" }, { x0: 1140, x1: 1480, h: 2, down: "ladder" },
        { x0: 1840, x1: 2420, h: 1, down: "steps" } ],
      palmhouse: [           // conservatory terraces and glasshouse walkways
        { x0: 220, x1: 780, h: 1, down: "ladder" }, { x0: 320, x1: 680, h: 2, down: "ladder" },
        { x0: 1040, x1: 1560, h: 1, down: "steps" },
        { x0: 1820, x1: 2400, h: 1, down: "ladder" }, { x0: 1940, x1: 2300, h: 2, down: "ladder" } ],
      belvedere: [           // terraced palace gardens and balustrade loggias
        { x0: 220, x1: 800, h: 1, down: "steps" }, { x0: 340, x1: 700, h: 2, down: "steps" },
        { x0: 1060, x1: 1580, h: 1, down: "steps" },
        { x0: 1840, x1: 2420, h: 1, down: "steps" }, { x0: 1960, x1: 2320, h: 2, down: "ladder" } ],
      organloft: [           // carved oak choir stalls and organ catwalks
        { x0: 200, x1: 760, h: 1, down: "steps" }, { x0: 280, x1: 680, h: 2, down: "ladder" },
        { x0: 1040, x1: 1580, h: 1, down: "ladder" }, { x0: 1140, x1: 1480, h: 2, down: "ladder" },
        { x0: 1820, x1: 2420, h: 1, down: "steps" } ],
      tramdepot: [           // brick inspection bays and signal bridges
        { x0: 220, x1: 780, h: 1, down: "ladder" }, { x0: 320, x1: 680, h: 2, down: "ladder" },
        { x0: 1060, x1: 1580, h: 1, down: "plank" },
        { x0: 1840, x1: 2400, h: 1, down: "ladder" }, { x0: 1940, x1: 2300, h: 2, down: "ladder" } ],
      theatre: [             // stage platforms and fly-gallery catwalks
        { x0: 220, x1: 780, h: 1, down: "steps" }, { x0: 320, x1: 680, h: 2, down: "ladder" },
        { x0: 1060, x1: 1600, h: 1, down: "ladder" }, { x0: 1160, x1: 1500, h: 2, down: "ladder" },
        { x0: 1840, x1: 2420, h: 1, down: "steps" } ],
      observatory: [         // zodiac stone terraces and iron astronomical catwalks
        { x0: 200, x1: 760, h: 1, down: "steps" }, { x0: 300, x1: 660, h: 2, down: "ladder" },
        { x0: 1040, x1: 1560, h: 1, down: "ladder" },
        { x0: 1820, x1: 2420, h: 1, down: "steps" }, { x0: 1940, x1: 2320, h: 2, down: "ladder" } ],
      canal: [               // frosted embankment arches and iron footbridges
        { x0: 220, x1: 780, h: 1, down: "steps" }, { x0: 340, x1: 680, h: 2, down: "steps" },
        { x0: 1060, x1: 1580, h: 1, down: "plank" },
        { x0: 1840, x1: 2400, h: 1, down: "steps" }, { x0: 1960, x1: 2300, h: 2, down: "ladder" } ],
      citadel: [             // gothic stone battlements and rampart walkways
        { x0: 220, x1: 780, h: 1, down: "steps" }, { x0: 300, x1: 700, h: 2, down: "ladder" },
        { x0: 1040, x1: 1580, h: 1, down: "steps" }, { x0: 1140, x1: 1480, h: 2, down: "ladder" },
        { x0: 1840, x1: 2420, h: 1, down: "steps" }, { x0: 1940, x1: 2320, h: 2, down: "ladder" } ],
      meadowgate: [          // Für Elise: a dry stone wall with a haystack's loft on it (the gate itself stands clear)
        { x0: 180, x1: 760, h: 1, down: "steps" }, { x0: 300, x1: 640, h: 2, down: "ladder" },
        { x0: 1760, x1: 2380, h: 1, down: "steps" }, { x0: 1900, x1: 2240, h: 2, down: "ladder" } ],
      brook: [               // mossy boulders on the bank, a fallen alder across two of them
        { x0: 240, x1: 880, h: 1, down: "steps" },
        { x0: 1100, x1: 1640, h: 1, down: "plank" }, { x0: 1220, x1: 1520, h: 2, down: "ladder" },
        { x0: 1920, x1: 2480, h: 1, down: "steps" } ],
      willowford: [          // flat stones in the willows' roots, a platform in a willow's arms
        { x0: 160, x1: 720, h: 1, down: "steps" }, { x0: 300, x1: 620, h: 2, down: "ladder" },
        { x0: 1200, x1: 1700, h: 1, down: "plank" },
        { x0: 1960, x1: 2500, h: 1, down: "steps" }, { x0: 2080, x1: 2400, h: 2, down: "ladder" } ],
      fernhollow: [          // Für Elise, stage 2: mossy banks of the hollow, a root bridge over them
        { x0: 200, x1: 780, h: 1, down: "steps" }, { x0: 320, x1: 660, h: 2, down: "ladder" },
        { x0: 1180, x1: 1700, h: 1, down: "plank" },
        { x0: 1940, x1: 2480, h: 1, down: "steps" } ],
      millrace: [            // the mill's stone sluice wall, its wooden gantry
        { x0: 160, x1: 720, h: 1, down: "steps" },
        { x0: 1060, x1: 1640, h: 1, down: "ladder" }, { x0: 1180, x1: 1520, h: 2, down: "ladder" },
        { x0: 1900, x1: 2460, h: 1, down: "steps" } ],
      bramble: [             // a hedge bank of thorns, a stile with a lookout over it
        { x0: 220, x1: 800, h: 1, down: "steps" }, { x0: 340, x1: 680, h: 2, down: "ladder" },
        { x0: 1220, x1: 1720, h: 1, down: "plank" },
        { x0: 1960, x1: 2500, h: 1, down: "steps" } ],
      owlswatch: [           // the great oak's roots, a platform in its branches
        { x0: 180, x1: 740, h: 1, down: "steps" },
        { x0: 1080, x1: 1620, h: 1, down: "steps" }, { x0: 1200, x1: 1520, h: 2, down: "ladder" },
        { x0: 1920, x1: 2480, h: 1, down: "plank" } ],
      woodcutter: [          // stacked logs, the hut's porch roof
        { x0: 200, x1: 760, h: 1, down: "steps" }, { x0: 300, x1: 640, h: 2, down: "ladder" },
        { x0: 1180, x1: 1660, h: 1, down: "plank" },
        { x0: 1900, x1: 2460, h: 1, down: "steps" }, { x0: 2020, x1: 2360, h: 2, down: "ladder" } ],
      mistystair: [          // the stair's own landings, one above the other
        { x0: 160, x1: 720, h: 1, down: "steps" }, { x0: 280, x1: 600, h: 2, down: "steps" },
        { x0: 1100, x1: 1640, h: 1, down: "steps" },
        { x0: 1920, x1: 2480, h: 1, down: "steps" }, { x0: 2040, x1: 2360, h: 2, down: "steps" } ],
      lastlantern: [         // the old wall the last lantern hangs from, its gatehouse
        { x0: 220, x1: 780, h: 1, down: "steps" },
        { x0: 1120, x1: 1660, h: 1, down: "ladder" }, { x0: 1240, x1: 1540, h: 2, down: "ladder" },
        { x0: 1940, x1: 2500, h: 1, down: "steps" } ],
      musicbox: [            // the clearing's edge: toy blocks left lying, a stack of two
        { x0: 200, x1: 700, h: 1, down: "steps" },
        { x0: 1900, x1: 2460, h: 1, down: "steps" }, { x0: 2020, x1: 2340, h: 2, down: "ladder" } ],
      foxglove: [            // Für Elise, stage 3: shoulders of the bank, grass on top
        { x0: 200, x1: 780, h: 1, down: "steps" }, { x0: 320, x1: 660, h: 2, down: "ladder" },
        { x0: 1180, x1: 1700, h: 1, down: "steps" },
        { x0: 1940, x1: 2480, h: 1, down: "steps" } ],
      badgersett: [          // the sett's mounds, a trunk laid over one
        { x0: 160, x1: 740, h: 1, down: "steps" },
        { x0: 1080, x1: 1640, h: 1, down: "steps" }, { x0: 1200, x1: 1520, h: 2, down: "ladder" },
        { x0: 1920, x1: 2480, h: 1, down: "steps" } ],
      hollowoak: [           // the oak's great roots, a platform in its branches
        { x0: 220, x1: 780, h: 1, down: "steps" },
        { x0: 1120, x1: 1660, h: 1, down: "steps" }, { x0: 1240, x1: 1540, h: 2, down: "ladder" },
        { x0: 1940, x1: 2500, h: 1, down: "plank" } ],
      tarn: [                // a landing stage, the boathouse roof over it
        { x0: 200, x1: 760, h: 1, down: "ladder" }, { x0: 300, x1: 640, h: 2, down: "ladder" },
        { x0: 1180, x1: 1700, h: 1, down: "plank" },
        { x0: 1940, x1: 2480, h: 1, down: "ladder" } ],
      stones: [              // fallen stones laid one on another
        { x0: 180, x1: 740, h: 1, down: "steps" }, { x0: 300, x1: 620, h: 2, down: "steps" },
        { x0: 1100, x1: 1640, h: 1, down: "steps" },
        { x0: 1920, x1: 2480, h: 1, down: "steps" }, { x0: 2040, x1: 2360, h: 2, down: "steps" } ],
      kiln: [                // billets stacked crosswise, a bark roof over them
        { x0: 200, x1: 760, h: 1, down: "steps" },
        { x0: 1100, x1: 1660, h: 1, down: "ladder" }, { x0: 1220, x1: 1540, h: 2, down: "ladder" },
        { x0: 1940, x1: 2500, h: 1, down: "steps" } ],
      ropebridge: [          // a shelf of rock at the gorge's edge, a lookout on poles
        { x0: 160, x1: 720, h: 1, down: "steps" }, { x0: 280, x1: 600, h: 2, down: "ladder" },
        { x0: 1220, x1: 1720, h: 1, down: "steps" },
        { x0: 1960, x1: 2500, h: 1, down: "steps" }, { x0: 2080, x1: 2400, h: 2, down: "ladder" } ],
      frosthollow: [         // rocks under snow, icicles on them
        { x0: 220, x1: 780, h: 1, down: "steps" },
        { x0: 1120, x1: 1660, h: 1, down: "steps" }, { x0: 1240, x1: 1540, h: 2, down: "steps" },
        { x0: 1940, x1: 2480, h: 1, down: "steps" } ],
      cuckoo: [              // the glade's edge: carved blocks, a stack of two
        { x0: 200, x1: 700, h: 1, down: "steps" },
        { x0: 1900, x1: 2460, h: 1, down: "steps" }, { x0: 2020, x1: 2340, h: 2, down: "ladder" } ],
      ballroom: [            // levels 91 to 105, map 7: the ballroom's gilt balconies and the musicians' gallery
        { x0: 200, x1: 760, h: 1, down: "steps" }, { x0: 300, x1: 660, h: 2, down: "ladder" },
        { x0: 1060, x1: 1600, h: 1, down: "steps" }, { x0: 1160, x1: 1500, h: 2, down: "steps" },
        { x0: 1880, x1: 2440, h: 1, down: "steps" } ],
      silverhall: [          // sideboards, and the dais at the long table's head
        { x0: 180, x1: 740, h: 1, down: "steps" },
        { x0: 1000, x1: 1640, h: 1, down: "ladder" }, { x0: 1120, x1: 1520, h: 2, down: "ladder" },
        { x0: 1860, x1: 2420, h: 1, down: "steps" }, { x0: 1980, x1: 2300, h: 2, down: "ladder" } ],
      albertina: [           // the bastion's ramparts and the palace terrace on top
        { x0: 160, x1: 820, h: 1, down: "steps" }, { x0: 280, x1: 700, h: 2, down: "steps" },
        { x0: 1100, x1: 1620, h: 1, down: "steps" },
        { x0: 1880, x1: 2460, h: 1, down: "plank" }, { x0: 2000, x1: 2360, h: 2, down: "ladder" } ],
      operaroof: [           // the opera's roof ridges and its cornice
        { x0: 200, x1: 860, h: 1, down: "ladder" }, { x0: 340, x1: 760, h: 2, down: "ladder" },
        { x0: 1120, x1: 1600, h: 1, down: "plank" },
        { x0: 1860, x1: 2480, h: 1, down: "ladder" }, { x0: 2000, x1: 2380, h: 2, down: "ladder" } ],
      fiddler: [             // the park's terraces and the steps of the marble arch
        { x0: 220, x1: 800, h: 1, down: "steps" },
        { x0: 1040, x1: 1640, h: 1, down: "steps" }, { x0: 1160, x1: 1520, h: 2, down: "steps" },
        { x0: 1900, x1: 2440, h: 1, down: "steps" }, { x0: 2020, x1: 2320, h: 2, down: "ladder" } ],
      concerthouse: [        // the choir's tiers and the organ gallery
        { x0: 180, x1: 780, h: 1, down: "steps" }, { x0: 280, x1: 700, h: 2, down: "steps" },
        { x0: 1020, x1: 1580, h: 1, down: "ladder" }, { x0: 1120, x1: 1480, h: 2, down: "ladder" },
        { x0: 1840, x1: 2420, h: 1, down: "steps" } ],
      schubert: [            // the wooden galleries round the courtyard
        { x0: 200, x1: 760, h: 1, down: "ladder" }, { x0: 300, x1: 700, h: 2, down: "ladder" },
        { x0: 1080, x1: 1620, h: 1, down: "ladder" },
        { x0: 1860, x1: 2440, h: 1, down: "ladder" }, { x0: 1960, x1: 2360, h: 2, down: "ladder" } ],
      haydn: [               // the music room's cabinets, the tiled stove
        { x0: 220, x1: 760, h: 1, down: "steps" }, { x0: 320, x1: 660, h: 2, down: "ladder" },
        { x0: 1100, x1: 1600, h: 1, down: "plank" },
        { x0: 1880, x1: 2420, h: 1, down: "steps" }, { x0: 1980, x1: 2320, h: 2, down: "ladder" } ],
      papageno: [            // the theatre's steps and the balcony over its gate
        { x0: 200, x1: 780, h: 1, down: "steps" },
        { x0: 1060, x1: 1620, h: 1, down: "steps" }, { x0: 1140, x1: 1540, h: 2, down: "ladder" },
        { x0: 1880, x1: 2440, h: 1, down: "steps" }, { x0: 2000, x1: 2340, h: 2, down: "ladder" } ],
      goldenhall: [          // the balcony the golden maidens hold up, one above the other
        { x0: 180, x1: 800, h: 1, down: "steps" }, { x0: 240, x1: 740, h: 2, down: "ladder" },
        { x0: 1020, x1: 1560, h: 1, down: "steps" }, { x0: 1080, x1: 1500, h: 2, down: "ladder" },
        { x0: 1780, x1: 2400, h: 1, down: "steps" }, { x0: 1840, x1: 2340, h: 2, down: "ladder" } ],
      steamer: [             // the quay's landing stages and the steamer's gangway
        { x0: 220, x1: 780, h: 1, down: "plank" },
        { x0: 1040, x1: 1600, h: 1, down: "steps" }, { x0: 1140, x1: 1500, h: 2, down: "ladder" },
        { x0: 1860, x1: 2420, h: 1, down: "plank" }, { x0: 1980, x1: 2320, h: 2, down: "ladder" } ],
      greifenstein: [        // shelves of the rock, the castle's wall above them
        { x0: 180, x1: 760, h: 1, down: "steps" }, { x0: 300, x1: 680, h: 2, down: "steps" },
        { x0: 1120, x1: 1640, h: 1, down: "steps" },
        { x0: 1880, x1: 2460, h: 1, down: "steps" }, { x0: 2000, x1: 2360, h: 2, down: "ladder" } ],
      krems: [               // the town wall, the wine press's loft
        { x0: 200, x1: 760, h: 1, down: "steps" },
        { x0: 1060, x1: 1600, h: 1, down: "ladder" }, { x0: 1160, x1: 1500, h: 2, down: "ladder" },
        { x0: 1860, x1: 2420, h: 1, down: "steps" }, { x0: 1980, x1: 2320, h: 2, down: "ladder" } ],
      orchard: [             // terraces among the apricot trees, a picking platform
        { x0: 160, x1: 800, h: 1, down: "steps" }, { x0: 320, x1: 700, h: 2, down: "ladder" },
        { x0: 1100, x1: 1660, h: 1, down: "plank" },
        { x0: 1900, x1: 2480, h: 1, down: "steps" }, { x0: 2040, x1: 2380, h: 2, down: "ladder" } ],
      bluetower: [           // the abbey's terraces over the water
        { x0: 200, x1: 780, h: 1, down: "steps" }, { x0: 300, x1: 680, h: 2, down: "steps" },
        { x0: 1080, x1: 1620, h: 1, down: "steps" },
        { x0: 1880, x1: 2440, h: 1, down: "steps" }, { x0: 1980, x1: 2340, h: 2, down: "ladder" } ],
      ...LEDGES_M,           // Feux follets' night marsh (marsh.js): boardwalks on stilts, peat banks, huts' roofs
      ...LEDGES_D,           // levels 106 to 120, down the Danube (danube.js): terraces, landing stages, a theatre's boxes
    },
  },

  /* ------------------------------------------------------------------- levels */
  // The levels are data: web/data/levels.json, read by js/levels.js.
  levels: [],
  between: 2.6,           // seconds between two waves (a right note starts the fight at once)
  ahead: 120,             // the next wave stands this much farther off than a level's first
  intro: 1.6,             // seconds before the first wave moves
  outro: 1.4,             // seconds between the gathering and the score

  /* ----------------------------------------------------------- loot, experience */
  golden: {
    chance: 1 / 13,       // one enemy in so many glows golden; never two in one wave, nor in the very first
    hp: 1.5, hit: 1.5,    // that much stronger
    coins: 2, exp: 1.5,   // that many times the coins, and the experience
  },
  exp: {
    spread: 0.15,         // either way
    first: 45, more: 25,  // to the second level, and how much more for every one after
    // what a level gives. hp: a share of the character's own base health (wizard.hp times his hp), the same share
    // every level, never compounding: Edward's 70 gains 2.8 a level, Madame Holunder's 56 gains 2.24 (Lionel,
    // 2026-12-04: "their increase in health should be a percentage-based increase for each level gained"; it was a
    // flat 4, whoever he was). mana: an amount
    hp: 0.04, mana: 1,
  },
  coins: {
    near: 82,             // this close on the ground, a coin jumps to him
    jump: 0.26,           // seconds in the air
    wait: 0.35,           // and not before it has fallen this long
    scatter: 55, pop: 190, gravity: 620, // how they spring out of a fallen enemy
    roll: 0.5,            // from a ledge they roll out, streets a second
    scalePerLevel: 0.08,  // +8% gold value per level past level 1, matching potion inflation across 50 levels
    tiers: [
      { id: "mini_chest", name: "Small treasure chest", value: 25, col: "#ffd86a", glow: "#ffcf5e" },
      { id: "diamond",    name: "Diamond",              value: 15, col: "#aef8ff", glow: "#8ff0ff" },
      { id: "gem",        name: "Gem",                  value: 8,  col: "#5af0a0", glow: "#46e08a" },
      { id: "bag",        name: "Money bag",            value: 5,  col: "#d8a45a", glow: "#ffbe5a" },
      { id: "stack_lg",   name: "Large coin stack",     value: 3,  col: "#ffd24a", glow: "#ffcf5e" },
      { id: "stack_sm",   name: "Small coin stack",     value: 2,  col: "#ffcf4a", glow: "#ffcf5e" },
      { id: "coin",       name: "Gold coin",            value: 1,  col: "#e8a92c", glow: "#ffcf5e" },
    ],
  },
  gather: 7,              // seconds to gather what is left after the last enemy; over at once when all is gathered
  gold: {                 // gold after a level: the coins gathered, and
    accuracy: 20,         // times the share of right notes
    health: 20,           // times the share of health left
    par: [
      75, 100, 130, 130, 140, 140, 150, 110, 130, 170,
      150, 140, 160, 160, 170, 160, 150, 170, 160, 220,
      160, 150, 180, 170, 180, 160, 180, 180, 170, 260,
      170, 170, 180, 175, 185, 180, 185, 185, 180, 250,
      185, 185, 190, 185, 195, 190, 195, 190, 200, 280,
      195, 200, 200, 195, 205, 200, 210, 205, 210, 300,
      205, 205, 210, 200, 210, 200, 215, 215, 205, 310,
      220, 210, 220, 215, 225, 225, 225, 220, 225, 320,
      220, 215, 215, 210, 215, 220, 220, 225, 215, 330,
      225, 220, 225, 220, 230, 225, 230, 225, 230, 340,
      230, 225, 230, 235, 230,
      235, 230, 235, 230, 350, 235, 230, 240, 235, 240,
      240, 235, 240, 240, 360,
    ],  // a quick evening, in seconds, for the bar on the score
  },

  chests: {
    gapMin: 2,            // chest spawns every 2 to 5 levels per run
    gapMax: 5,
    countdown: 3,         // 3 -> 2 -> 1 -> GO!
    // A chest is a run of tasks, one at a time, always this ladder from the top (treasure.js), the next dealt the
    // moment one is played. Every task played right banks one step more: 1x the base after the first, 2x after the
    // second, and so on; a wrong key does not count and costs nothing. When the chest's 5 seconds are up it pays the
    // step reached (Lionel, Dec 5 2026: "knock out as many of these chords as you can within the set time limit of 5
    // seconds").
    duration: 5,          // seconds, after the 3-2-1, for the whole run: the old chest's, on the piano and with the mouse
    base: 30,             // coins a step: what a fair player's chest paid before (29 on average, tools/chest_pay.mjs)
    chordWindowMs: 220,   // a chord's notes struck within this of each other are together (on a piano; a mouse clicks them)
    // the ladder: the key of C and its minor, then G and E minor, F and D minor (each: the two chords, then the two
    // scales), then on round the circle of fifths, with the arpeggios of the keys met so far between them. A minor
    // scale is the natural minor. Labelled as the cards label their music
    ladder: [
      "C major chord", "A minor chord", "C major scale", "A minor scale",
      "G major chord", "E minor chord", "G major scale", "E minor scale",
      "F major chord", "D minor chord", "F major scale", "D minor scale",
      "D major chord", "B minor chord", "D major scale", "B minor scale",
      "B♭ major chord", "G minor chord", "B♭ major scale", "G minor scale",
      "C major arpeggio", "A minor arpeggio", "G major arpeggio", "E minor arpeggio", "F major arpeggio", "D minor arpeggio",
      "A major chord", "F♯ minor chord", "A major scale", "F♯ minor scale",
      "E♭ major chord", "C minor chord", "E♭ major scale", "C minor scale",
      "D major arpeggio", "B minor arpeggio", "B♭ major arpeggio", "G minor arpeggio",
      "E major chord", "C♯ minor chord", "E major scale", "C♯ minor scale",
      "A♭ major chord", "F minor chord", "A♭ major scale", "F minor scale",
      "A major arpeggio", "F♯ minor arpeggio", "E♭ major arpeggio", "C minor arpeggio",
      "E major arpeggio", "C♯ minor arpeggio", "A♭ major arpeggio", "F minor arpeggio",
    ],
  },

  /* ------------------------------------------------------------------ hands */
  // a level trains one hand. Four keys in the other hand's reach move the wizard;
  // from the last of them to the first note nothing sounds and nothing counts.
  hands: {
    // menu, health, mana, grenade: one key each, silent, on the moving keys' side of the notes (E flat, E, F; F sharp or A flat)
    r: { name: "Right hand", clef: "treble", low: 55, high: 127, move: { left: 45, down: 47, up: 46, right: 48 }, menu: 51, health: 52, mana: 53, grenade: 54, letters: 0, keys: [45, 77] },
    l: { name: "Left hand", clef: "bass", low: 0, high: 67, move: { left: 71, down: 72, up: 73, right: 74 }, menu: 75, health: 76, mana: 77, grenade: 68, letters: -12, keys: [43, 77] },
  },
  // two sets of moving keys, the player's choice, one for each hand: `move` above is always the one in use.
  // c: C is down (B C C# D). b: B is down (A Bb B C). In right-hand levels B is down to begin with, in left-hand ones C.
  moves: {
    c: { r: { move: { left: 47, down: 48, up: 49, right: 50 }, keys: [47, 79] }, l: { move: { left: 71, down: 72, up: 73, right: 74 }, keys: [43, 77] } },
    b: { r: { move: { left: 45, down: 47, up: 46, right: 48 }, keys: [45, 77] }, l: { move: { left: 69, down: 71, up: 70, right: 72 }, keys: [43, 77] } },
    first: { r: "b", l: "c" },
  },
  zoom: { most: 1.5, card: 0.8 },   // the view goes out to this many times; the cards keep at least this share of their size

  /* ------------------------------------------------------------------ music */
  music: {
    under: 11.6,          // decibels its loudest half second is made to lie under a medium piano note, with the slider at the
                          // top, before the output stage (which lifts quiet sounds: about 8.6 are left of it)
    note: 0.13,           // how loud a medium piano note is (its effective value over the first half second, measured)
    dip: 0.62,            // while notes are played it dips to this share
    dipDown: 0.06, dipUp: 0.9, // how quickly down, and back
    fade: 1.4,            // between levels
    cross: 1.5,           // the end of the piece is laid over its beginning for this long
  },

  /* ----------------------------------------------------------------- the look */
  look: {
    keysHeight: 92,       // the on-screen piano
    upright: 900,         // a phone held upright: this much of the street is in view (all that is in range), not the whole width
    ground: 282,          // how deep the ground you look down on is (tilted 2.5D arena)
    horizon: 34,          // how far up it the walking lanes begin
    laneDepth: 170,       // how far apart on the screen the farthest and the nearest lane are
    figure: 0.66,         // how big everybody is drawn: the view is wide, the wizard about a fifth of the screen high
    staffSpace: 16,       // a staff space on the cards: the size of the printed music
    letterSize: 25,       // the letter names under the notes
    labelSize: 14,        // what the music is, in words, over the staff ("C major scale, 5 notes"): this big on a desk,
    labelLeast: 9,        // and never smaller than this many CSS pixels on the glass (a phone draws the street smaller)
    hintKills: 3,         // level 1: the on-screen key to press glows until this many are beaten
  },
};

// map 6's places (levels 76 to 90, the Prater and Schonbrunn, toys-places8.js and 9) and map 3's (levels 31 to 45, the
// Ring, toys-places10.js and 11) stand on the ledges and by the lamps of the place each level was played in before, as
// narrow as it was: the creatures come the same way, the lamps of a power cut give the same mana, and the level plays as
// it did, among things of its own
export const STANDS_ON = {
  lusthaus: "gate", chestnuts: "market", liliput: "workshop", ghosttrain: "clocktower", augarten: "maze",
  hietzing: "alley", zoo: "gate", obelisk: "cemetery", ruin: "clocktower", neptune: "market",
  coaches: "alley", orangery: "gate", courttheatre: "opera", mirrorroom: "market", composers: "cemetery",
  // map 3, the Ring (levels 31 to 45)
  votive: "gloriette", university: "kaffeehaus", cityhall: "naschmarkt", burgtheater: "clocktower", parliament: "catacombs",
  heroes: "rooftops", mariatheresa: "harbor", dinosaurs: "palmhouse", butterflies: "canal", dollhospital: "workshop",
  trebleclef: "alley", cabbage: "tramdepot", pavilions: "belvedere", stcharles: "library", tallfountain: "theatre",
};
for (const [id, was] of Object.entries(STANDS_ON)) {
  CONFIG.ledges.places[id] = CONFIG.ledges.places[was];
  CONFIG.lamps[id] = CONFIG.lamps[was];
  if (CONFIG.street.edge[was]) CONFIG.street.edge[id] = CONFIG.street.edge[was];
}
