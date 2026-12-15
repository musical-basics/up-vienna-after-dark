# Vienna After Dark (Production Static Release)

Static deployment of Vienna After Dark (Claude Code version, `stage2c` / `26c732a`, levels 1 to 10) for Ultimate Pianist.

- Vercel project: `up-vienna-after-dark` (`https://up-vienna-after-dark.vercel.app`)
- Public address: `https://app.ultimatepianist.com/vienna-after-dark/` (via `piano-game/vercel.json` rewrite)
- Output directory: `web/` (vanilla ES modules, no build step)

## The domain's play clock and the game's analytics (2026-12-03)

- **The 30-minute play clock** (no account): `web/js/play-clock.js` loads the main game's `/js/playwall.js` only when the
  page is served under `/vienna-after-dark/`; on this project's own address nothing is counted or asked. Only a level
  being played counts. The wall comes at a door that starts a level (`play()`, restart, play again, try again, each asks
  `mayPlay("level")`); the level in hand finishes and its result is read; the cards, the map, the shop and the settings
  stay open. The wall's buttons go to the main game's account panel and come back here
  (`ACCOUNT_BACK_OK` in piano-game `web/js/main.js` names this game). Test: `tests/play_clock_test.mjs`.
- **Analytics** (`web/js/analytics.js`, writes only, on the same wire as the main game and Piano Attack): the shared visitor
  id in localStorage `up-vid` (never rename it), `visitor_ensure`, a session row with `app: "vienna-after-dark"`, the heartbeat,
  and the events `vad_lesson`, `vad_level_start`, `vad_level_end`, `vad_boss_win` and `vad_steam` in `analytics.events`. On localhost it sends nothing
  unless localStorage `vad-analytics` is `on`; `off` turns it off anywhere. Test: `tests/analytics_test.mjs` (every request
  to the database is intercepted in the browser; nothing is written).
- Tests: `node --test tests/*.mjs`. The two above serve piano-game's clock files from the checkout beside this repository
  (`PIANO_GAME=<folder>` to say where).
- **The run follows the account** (2026-12-03; Lionel: another account on the same browser saw the first one's
  stats). `web/js/account.js` loads Clerk (only under `app.ultimatepianist.com/vienna-after-dark/`, the main game's
  session; localStorage `vad-account` = `on` / `off` forces it) and `web/js/saves.js` keeps the run: a guest's in the old
  key, an account's under `<runKey>@<clerk user id>` and on the server (`app.vad_saves`, one row per account and
  campaign, written only by `app.vad_save`: piano-game `tools/migrations/2026-12-03-vienna-after-dark-saves.sql`). The
  further run wins (a campaign begun later, else more levels won, else the later save), in `better()` and on the server
  alike. A guest's run moves into an account that has none, once. A Clerk or a server that is away: the game plays on
  from this browser's copy. The options stay per browser. Note: piano-game `docs/notes/vienna-after-dark-saves-follow-the-account.md`.
  Tests: `tests/saves_test.mjs`, `tests/account_saves_test.mjs` (Clerk and the server stubbed; nothing is written).
- **Test visitors to leave out of any Vienna count** (written while the analytics were built, 2026-12-03; kept, not deleted:
  `analytics` is the game's schema): `a19899d6-b590-48b9-aa23-0ff38af3a7d3` (host `public.vienna.local`, from a test run before
  the host guard) and `cb6b7ac6-ed79-459e-9904-bedf61d50497` (the live check, one level, lost after 99 s).


## Phones and tablets are led to the Steam wishlist (2026-12-14)

The game is made for a computer with a digital piano or MIDI keyboard. A phone or a tablet (a touch screen with nothing
finer to point with, an iPhone, iPad or Android, or an iPad that says it is a Mac; a laptop with a touch screen has its
trackpad and never sees it) is shown, before the game starts, that line, that a new 3D Vienna After Dark is coming to
Steam, a "Wishlist on Steam" button and, small, "Play here anyway", which goes on into the game and is not asked again
in that tab. **To switch it on, paste the Steam store address (`https://store.steampowered.com/app/<id>/`) into
`STEAM_URL` at the top of `web/js/steam.js`**; the button adds `?utm_source=vienna-browser&utm_medium=web&utm_campaign=phone`
itself. While `STEAM_URL` is empty, every device gets the game exactly as before. Analytics: `vad_steam`, with `step`
(shown, wishlist, anyway) and `where: "phone"`. Test: `tests/steam_phone_test.mjs` (it serves `steam.js` with a test address, so it covers the
screen before the real one is pasted, and fails if what is pasted is not a store page).

**The same switch shows a computer one line under its results** (2026-12-14, Lionel's #2728: "Add it to the results").
A computer (the phone test above, the other way round) that wins a level, in any campaign, boss levels too, sees on the
empty left of the results' hint row: "The new 3D Vienna After Dark is coming to Steam." and a small "Wishlist on Steam"
button, which opens the store page in a new tab with `utm_campaign=results`. Not after a level lost (that screen is for
trying again), never on a phone or tablet, nothing while `STEAM_URL` is empty. A results screen only comes once a level
is over, so it never interrupts a fight, a Für Elise boss's included. It moves nothing: the row is no taller than the
hint alone, so the results' buttons stand where they stood; the button is a link the menu's highlight never lands on
and the Tab key skips, and it hands the focus back when clicked, so the piano's keys, Enter and Space go on pressing
the results' own buttons. Analytics: `vad_steam` with `where: "results"`, `step` "shown" (once a page at most) and
"wishlist" (every click). Code: `steamLine` in `steam.js`, `#res-steam` in `index.html`, `.res-foot` in `game.css`.
Test: `tests/steam_results_test.mjs` (a test address again: absent with none and on a phone; on a computer at 1440 by
900, 1280 by 720 and a laptop with a touch screen it is whole and moves nothing; the click, a piano key and Enter).

## Level 1 teaches the keys one at a time (2026-12-14)

Somebody new no longer meets the panel with the four moving keys first. Level 1 of every campaign begins in an empty
street with a lesson of five short steps (`web/js/lesson.js`): walk, step across the street, one creature and its card,
two more, the coins. Nothing moves and nothing strikes until it is over; then the level's own first wave stands ahead.

- The card names the key the player has: arrows and letters on a computer, the lit key on a touch screen, the piano's
  key once a piano is connected or played. Whatever was pressed last decides (`deviceNow` in `game.js`).
- It is shown while `opt.taught` has not the level's hand, and never with mouse controls. Done or skipped, it is not
  shown again. The old panel stays for a hand first met later, and for "Show them" in the settings.
- The rules' side is three functions in `core.js`: `beginLesson`, `lessonFoe`, `endLesson`; `g.lesson` holds the phase
  at "intro". The music on the cards is the level's own shortest.
- The key to press stays lit all through level 1 until that level has been won once.
- Analytics: `vad_lesson`, with `step` (walk, sides, first, more, coins, done, skipped) and `with` (midi, computer, touch).
- On localhost `?level=1` skips it, `?lesson=1` asks for it. Test: `tests/first_lesson_test.mjs`.

## The two ghosts along are a queue: nobody is asked who stays home (2026-12-05)

Lionel: "If you get a new composer like Chopin, it swaps out Beethoven first. Mozart becomes number one and Chopin
becomes number two ... That way you don't have to actually choose which one comes out."

- `run.along` is first to last, and that is the order everywhere: the portraits in a level (first on the left),
  "Along 1" and "Along 2" on the shop's bench, his left and right shoulder in the mirror (`ghosts.js` `makeGhosts` keeps
  the order it is given; it used to sort them by level).
- **A ghost won** (`campaign.js` `afterLevel`, `joinAlong`) comes along at once: into a free place on the right, or,
  with both places taken, the first goes home, the second moves over to the left and he takes the right. Who went home
  is kept in `run.went` until his screen is seen, so the screen says it ("Beethoven goes home, Mozart moves over to the
  left, and Chopin takes the right").
- **A pick on the bench** (`takeAlong`) does the same, with no question (the "Who stays home?" dialog is gone). Picking
  the first moves him to the right; picking the second changes nothing.
- **Runs from before** keep their two in the order stored. Ghosts given on load (`revive`, `owed`) still take only a free
  place: four given at once would otherwise send home, unseen, the two a returning player had along. Their screens say
  how to take them along in the shop.
- Test: `tests/four_ghosts_test.mjs`.

## Levels 31 to 45 each have a place of their own: map 3 is the Ring (2026-12-05)

Lionel: "Every level should be a new part of the map." The next map of the approved 500-level plan to be re-placed:
levels 31 to 45 played again the places of 1 to 30 with weather added; now each is a place of its own on the Ring.

- **The places** (`web/js/art/toys-places10.js`, `toys-places11.js`, each with its own landmark in the lamplit toy
  style): 31 The Votive Church (its two lace spires, pigeons asleep in the niches), 32 The University Arcades (a marble
  professor in every arch), 33 City Hall Square (the iron knight on the tower, his pennant flying), 34 The Burgtheater
  (the grand staircases under their painted ceiling), 35 The Parliament Steps (the horse-tamers, Athena on her
  fountain), 36 Heroes' Square (the two riders before the Hofburg's curve), 37 Maria Theresa Place (the empress
  between the two domed museums), 38 The Dinosaur Hall (the long neck's bones, the meteorite in its case), 39 The
  Butterfly House (butterflies asleep on the lamps, opening and shutting their wings), 40 The Doll Hospital (mended dolls
  in little beds, the nurse's bell), 41 The Treble Clef Bed (Mozart behind his clef of red flowers), 42 The Golden
  Cabbage (its dome of gilded leaves glinting), 43 The Station Pavilions (a train goes by below), 44 St. Charles's Dome
  (between its spiral columns, the pond before it), 45 The Tall Fountain (its jet rising and falling, the sparks in its
  spray). No other level and no boss stop is set in any of them. Each one's geometry (`chunk(place)`) is 5.5 to 12.5
  MB; the things on their ledges are light ones (a pot is eight balls, a cat seven), so the room goes to the places.
- **What did not change:** the levels' numbers, phrases, hands, waves, creatures, the Wind-up Governess at 40, the
  soldiers recruited at 35, 40 and 45, each level's weather and the background track it played. Each new place stands
  on the ledges and by the lamps of the place its level was played in before, as narrow (`config.js` `STANDS_ON`), so
  every level plays exactly as it did; the test pins everything each level is but its names as it was. Saved runs are
  kept by number: a save with 30 won opens map 3 with 31 open, now the Votive Church. The waves' names that read wrong
  in the new places were rewritten (no ice on the river inside a theatre).
- **The rooms keep their weather outside** (`dry: true`): 34 The Burgtheater and 39 The Butterfly House have their snow
  falling beyond the windows and the glass (`snowBeyond`, new), 38 The Dinosaur Hall its rain running down the
  windows, and the power cut of 40 works as before. And the rooms that had fireworks inside them now keep them outside
  too: 25 The Grand Organ Loft (each burst lights its rose windows in its own colour, the sparks behind the tracery), 91
  The Hofburg Ballroom (in the high windows, and seen in the tall mirrors across from them) and 96 The Concert House
  (its tall panels are windows now, the fireworks beyond them). A room's weather at its windows shows only on a night
  of that weather: the organ loft is played in the fog on 47, with nothing at its windows. 46, 52 and 64 are as they
  were; their maps are re-placed later.
- **Map 3** keeps its name, "Storm on the Ring", with "The Ring" under it, and its road, and is redrawn: the Ring's
  avenue of trees, the Votive Church, the University round its court, City Hall and its knight, the Burgtheater, the
  Parliament, Heroes' Square, the two museums, the dinosaur, the Butterfly House, the doll hospital, Mozart's flower
  bed, the Golden Cabbage, the station pavilions, St. Charles's and the tall fountain, under the storm. Fifteen stops,
  fifteen places (`web/js/street-maps.js`), each with its own picture (`icons.js`).
- Tests: `tests/levels_31_45_test.mjs` (each place its own and no other level's or stop's, built and pictured, standing
  where its level stood before, under 25 MB, everything else as it was; the rooms and their windows; a save with 30 won;
  map 3; each level played on a computer and a phone, the Governess beaten in the Doll Hospital; through 31 to 45 and
  back, never more than two places built).

## Two cards for the grenades (2026-12-05)

Lionel: "We can also have upgrades in the cards for the grenades so you can upgrade the grenade damage. Each upgrade is
an increase in damage of, let's just say, 20% or an increase in the range by 10%."

- **Stronger grenades** (`config.js` `cards.list.blast`): "Grenades hit 20% harder: 14 to 16.8", then 40% (19.6), 60%
  (22.4), 80% (25.2), 100% (28) and on, 20% of the grenade's own 14 a level.
- **Longer throw** (`cards.list.fling`): "Grenades fly 10% farther", 20%, 30% and on, 10% of the grenade's own range (900,
  how far it can be thrown when its key is held all the way) a level. The blast's size (`radius`, 360) stays. At level 6
  a full throw is 1440, a whole screen.
- Linear, no ceiling (`grow: { share: { step } }`). Worked out in one place, `powers.js` `grenadeOf`, given to the fight
  as `P.grenade`; `core.js` `aimOf` and `throwGrenade` read it, so the dotted aim, where it comes down (keys and mouse)
  and what the blast takes all follow the cards.
- His own cards (`kind: "you"`, blue), a picture each in `icons.js`. Offered only once grenades are his (`campaign.js`
  `grenadesOf`: a grenade in the bag, one bought in this run, or one of these cards taken already), and never both in one
  deal. With grenades each is in about 11% of deals, as each of his other blue cards is (the fire and friends' cards,
  one of which every deal has, about 20%), and one of the two in about 22% (18% with soldiers). A run without grenades
  is dealt exactly what it was dealt before. All three campaigns share the cards.
- Test: `tests/grenade_cards_test.mjs`; `tests/cards_no_cap_test.mjs` deals with grenades and without.

## Feux follets, a piece campaign on the night marsh (2026-12-05, levels 1 to 50)

Lionel: "okay let's go ahead and build 50 levels for this piece and put it into a new piece campaign into Vienna After
Dark."

- The campaigns are one list now, `web/js/campaigns.js`: name, levels file, run key, the line under the title, map,
  `piece` (a piece's map and layout) and `gate` (never past a boss not beaten). The title's campaign buttons are made
  from it; `?campaign=feux` opens the marsh. Vienna and Für Elise are word for word as they were, their saves untouched.
  Feux follets keeps its own run, coins, cards and account save under `vienna-after-dark-feux-run` (the server's
  `app.vad_saves` takes the name as it is: no SQL change).
- `tools/feux_phrases.py` cuts Lionel's MusicXML (Liszt, Transcendental Etude No. 5, `scores/to-sort-2026-12-05`,
  sha256 `08e70f43...`) into `web/data/feux-levels.json` by the plan in `tools/feux_levels.py` (which bars each level
  plays, how long, which creatures carry them). Never edited by hand: `tests/feux_score_test.mjs` runs the tool again
  and checks every note against the score.
- 1 to 15, the marsh edge: one hand at a time, the right hand in 11 of the 15; three or four notes at first and slowly,
  single notes until the first boss, the first double notes at 11. Recruitment after every fifth level, 5 to 50.
- Out: all fifty. 16 to 30 went out first (2026-12-05); 31 to 50 followed on Lionel's word (2026-12-06, "Good, release
  31 to 50"). The switch stays for a later batch: `open` on the feux entry of `campaigns.js` (the game sees the levels
  file only up to it, so the map's later pages stay locked and no run gets past it); `?open=all` shows everything made
  on this machine.
- 16 to 50, the deep fen, the drowned country and the wisps' heart: still one hand at a time (the right hand in 39 of
  the 50), the phrases growing from a bar to whole passages, and the double-note chromatic runs (bars 18 to 41, 92 to
  101) coming back longer each time until The Last Island (49) plays four of them through.
- Every level is a place of its own (`marsh.js`; drawn in `art/toys-marsh.js` from one marsh kit, `art/toys-marsh-kit.js`,
  and a landmark each): The Bog Gate, Reed Bed Path, The Boardwalk, Cattail Creek, The Peat Cuttings, Heron Pool, The
  Lantern Ferry, Toad Hollow, The Rush Hut, The Wisp Hollow, The Eel Weir, Osier Island, The Stilt Mill, Moss Hummocks,
  The Firefly Fair; and 16 to 50 in `art/toys-marsh2.js`, from The Sunken Chapel to The Heart of the Lights. Each under
  25 MB of geometry, freed when left; the music is the existing track nearest in mood (`settings.json`, `borrowed`).
- The marsh's own creature, the will-o'-the-wisp (`config.enemies.wisp`, `art/toys-marsh-figures.js`): a little flame
  with a face that floats, goes out, and lights again nearer.
- 10, The Wisp Hollow: the Hollow Lantern (`bosses/wisp.js`, `config.boss.lantern`), an old tin lantern on a heron's
  legs with a wisp for its face. It plays as the Music Box does, a bar at a time, a hand at a time; it sends sparks
  rolling along the ground (step off their line) and stamps at whoever comes near.
- The later bosses (`bosses/wisp.js`, `config.boss.candle/wheel/queen/greatwisp`), each with more health, harder hits,
  more sparks and more of the marsh's own moves: 20, the Fen Candle (The Wax Mere), embers falling on marked rings; 30,
  the Wisp Wheel (The Drowned Mill), embers and going out to light again on the other side; 40, the Lantern Queen (The
  Lantern Court), embers and little wisps called in; 50, the Great Wisp (The Heart of the Lights), all three.
- The marsh map (`feux.js`, `feux-map.js`; a book of `piece-map.js`, as Für Elise's forest map is now too): four pages,
  1 to 15 (The Marsh Edge), 16 to 30 (The Deep Fen), 31 to 45 (The Drowned Country) and 46 to 50 (The Wisps' Heart),
  their tabs in one row on a phone.
- Balance (`node tools/level_balance.mjs 1 50 --seeds 4 --feux`): the fair test player wins all fifty on every seed;
  health left 93%, 82%, 84%, 74% and 79% by tens. The bosses hurt even him, more each time: 100% left on the Hollow
  Lantern, 93% on the Fen Candle, 78% on the Wisp Wheel, 67% on the Lantern Queen, 40% on the Great Wisp (6 seeds). The
  slow one (a key every 0.6 s) wins 199 of 200 (one seed of Kingfisher Bank, 43, lost), and the Great Wisp 4 times in 6.
- Tests: `tests/feux_test.mjs`, `tests/feux_score_test.mjs`; the hand range and recruitment tests read the marsh too.

## A treasure chest is 5 seconds of chords and scales, a step more coins for each (2026-12-05)

Lionel: "instead of having the one with one piece of sheet music appear, it should be like you have different scales
and different chords appear. Every one increases with every successful play. 1. 1x coins 2. 2x coins 3. 3x coins", and
then: "We want to keep the same 5-second timer that we had before but now instead of showing the same one, we show
different ones. If you get a wrong, it's okay. It doesn't have to end immediately but the point is you want to knock
out as many of these chords as you can within the set time limit of 5 seconds."

- **The run** (`web/js/treasure.js`, `config.js` `chests`): one clock for the whole chest, 5 seconds after its 3-2-1
  (the first card is there to read in the 3-2-1), on the piano and with the mouse alike. The chest deals one task at a
  time, a card with its name over its music ("C major chord", "A minor scale") and its keys lit, the next the moment
  one is played, always the same ladder from the top: C major chord, A minor chord, C major scale, A minor scale
  (natural), then G and E minor, F and D minor, on round the circle of fifths with arpeggios later (54 tasks). Every
  task played right banks a step: 1x the base (30 coins) after the first, 2x after the second, and so on. When the 5
  seconds are up the chest pays the step reached, nothing if none was played.
- **Notes**: a wrong key never ends the run and costs nothing; it does not count (its key is lit red on the chest). A
  chord's notes count together on a piano, within 220 ms (struck apart, strike it again); a scale goes on from the
  next note it still needs. Letters count in any octave, so a left-hand chest takes right-hand notes too; the moving,
  menu, potion and grenade keys do nothing. Each task lies in its hand's reach (left at or below G4, right at or above
  G3), in the octave the level plays.
- **Mouse mode** plays the same ladder by clicking the chest's keys, a chord's notes one by one, and pays the same for
  the same step; a click on them fires no bolt.
- **The look**: the multiplier on the chest grows (0x, 1x, 2x...), a row of steps under it (banked gold, the one being
  played for outlined) sparkles as a step is banked, with three rising bells a half step higher each step
  (`sfx.climb`); the bar is the chest's 5 seconds.
- **What it pays** (`node tools/chest_pay.mjs`, simulated players on the real chest code; the first card read in the
  3-2-1, every other in 0.8 s or 1.6 s). The fair player (3.5 notes a second, 2% of white and 6% of black keys wrong)
  plays the two chords and the C major scale: 3.0x on average, 89 coins a chest (29 before #4066, 269 with c473b5c's
  runs). The slow one (2 notes a second) plays the two chords: 1.9x, 58 coins (14 before). With the mouse (2.5 and 1.5
  clicks a second) 2.0x, 60 coins (18 before) and 1.5x, 46 (11 before): the 8-note scale does not fit in 5 seconds of
  clicking. A chest comes every 3.5 levels: for the fair player chests add 25 coins a level (8 before #4066, 76 with
  the runs), 3% more coins a level over Vienna's 105 (13% in levels 1 to 15), 13% in Für Elise, 18% in Feux follets.
- Tests: `tests/chests_test.mjs`, `tests/drop2_test.mjs`.

## Levels 106 to 120 go down the Danube: map 8, the Toll Knight and the Lake Serpent (2026-12-05)

Lionel: "Let's now build levels 106 to 120 and this time it should be based off of the 500-level plan that we've
created. I think a new zone is needed because I think we're done with the Vienna zone."

- The plan's Danube Valley (`plan500.json` in the monorepo), fifteen new places, each in no other level: 106 The
  Minstrel's Ruin, 107 Weissenkirchen Terraces, 108 Thousand Buckets, 109 The Cable Ferry, 110 Aggstein Castle, 111 Melk
  Abbey, 112 Melk's River Terrace, 113 The White Prow Castle, 114 Whirlpool Narrows, 115 Grein's Tiny Theatre (a room,
  rain on its windows), 116 Linz Main Square, 117 The Dragon Grotto Train, 118 St. Florian's Organ (a room, snow
  outside), 119 The Green Pottery Town and 120 The Lake Castle. Each is in `danube.js` (ledges, lamps, weather),
  `data/settings.json` (the existing track nearest in mood, `borrowed`), `icons.js` (its stop) and is drawn in
  `art/toys-danube2.js` to `toys-danube4.js` with one landmark of its own (a minstrel on his ruin, a church over the
  vines, a hill of buckets, a cable ferry, a robber castle with a toll bar, a twin-towered abbey, a pavilion, a white
  castle on its prow, a whirlpool, a tiny stage, a plague column, a dragon train, an organ with angels, giant green
  jugs, a castle on the lake). Each place's geometry is 4 to 13 MB, and a place he has left is freed as before.
  108 and 114 are "The Thousand-Bucket Hill" and "The Whirlpool Narrows" in the plan, shortened to fit a phone's title.
- Music: 106 to 120 play the top of the ladder, a little longer and quicker than 101 to 105, one hand at a time; no
  two levels have the same five pieces and no piece leads three in a row. Left hand on 108 and 114 (half way) and all
  of 120. Recruits on 110, 115 and 120.
- 110 is the Toll Knight (`bosses/tollknight.js`): three coins roll at you with a note each; play all three and he
  counts the toll, open; pay short and his lance comes down your line. His toll bar sweeps the street, raised in one
  place. In his second phase the toll is four coins and he rides there and back.
- 120 is the Lake Serpent (`bosses/serpent.js`), a wooden paddle steamer of a serpent: its coils burst up where the
  ripples ring, its wheels churn a wake along your line, it spits painted fish with notes, and it is open while it
  blows off steam. Both are drawn in `art/toys-bosses-danube.js`.
- Map 8, Down the Danube (`street-maps.js`): an eighth tab, 106 to 120, one road that follows the river. The eight
  tabs wrap in two rows on a phone, upright or on its side.
- Balance (tools/level_balance.mjs, 4 seeds): the fair test player wins all 60 runs with 87% of his health left on
  average (the hardest, 109, 65%); the slow one wins 53 of 60, each level at least twice, with 44% left (101 to 105:
  16 of 20, 39%). Alone with the boss, the fair player keeps 97% against the Silent Conductor, 88% against the Toll
  Knight and 81% against the Lake Serpent, hurt on every seed by both.
- Tests: `tests/levels_106_120_test.mjs`.

## Levels 91 to 105, every level a place of its own (2026-12-05)

Lionel: "let's go ahead and build levels 91 to 105." and, of 76 to 90: "Every level should be a new part of the map."

- Fifteen new places, none of them a place of 1 to 90 or of another level: The Hofburg Ballroom, The Court Silver Hall,
  The Albertina Bastion, The Opera Roof, The Golden Fiddler, The Concert House, Schubert's Birth House, Haydn's House,
  The Papageno Gate, The Golden Hall, and up the Danube The Steamer Quay, Greifenstein Rock, The Krems Gate, The Apricot
  Orchards and The Blue Tower. Each is in `data/settings.json` (the existing track nearest in mood, `borrowed`),
  `config.js` (`lamps`, `ledges.places`), `art/kit.js` (props), `icons.js` (its stop's picture) and is drawn in
  `art/toys-places5.js` (91 to 95), `toys-places6.js` (96 to 100) and `toys-places7.js` (101 to 105): the lamplit toy
  pieces and one landmark of its own (three chandeliers, a silver tower, a hare in a palace window, bronze winged
  horses, a golden fiddler, a concert organ, a galleried courtyard, a parrot by a square piano, a bird-catcher with pan
  pipes, golden maidens, a paddle steamer, a castle on its rock, a crooked clock, apricot trees with ladders, a blue
  tower).
- 91 to 100 play the approved plan's phrases (`levels100.json` in the monorepo); 101 to 105 the hardest of its ladder,
  one hand at a time. The hand changes half way on 92, 95, 98, 102 and 105. Recruits on 95, 100 and 105.
- Level 100 is the Silent Conductor as the level's own boss (`bosses/numbers.js` `conductor.levels[100]`), stronger
  than the Skeleton Quartet of 90; his boss stop (905) is as it was.
- Map 7, The last waltz (`street-maps.js`): a seventh tab, 91 to 105, one road round the city and up the river, a stop
  for every level. On an upright phone the seven tabs sit in two rows.
- A place he has left is freed (`art/toys.js` `use()`), all but the one before, so a sitting through fifteen new places
  keeps about one place in memory: 91 to 105 twice over, the JS heap stays about 240 MB (515 MB and growing before).
- Balance, with enemies hitting 20% harder and bolts at 1.2 mana: the fair test player wins every level on every seed
  with 85% of his health left on average (76 to 90: 83%); the slow one wins 47 of 60 (76 to 90: 50).
- Tests: `tests/levels_91_105_test.mjs`.

## Für Elise has twenty levels, the bosses at 10 and 20 (2026-12-05)

Lionel: "can we add another 9 levels to Furlease and just make the boss levels level 10 and level 20? Whatever is level
10 right now, make that level 11."

- `tools/elise_phrases.py` writes all twenty into `web/data/elise-levels.json` (run it again after any change; every
  note is the score's, `tests/elise_score_test.mjs`). The Music Box Clearing is 10, grown as it was at 11 (`strength`),
  the Last Lantern 11 (its recruitment kept, `recruit.kept`), then the deep wood: 12 Foxglove Bank (the theme again,
  a breath after the box), 13 The Badger Sett, 14 Hollow Oak, 15 Moonlit Tarn, 16 The Standing Stones, 17 The Charcoal
  Kiln, 18 The Rope Bridge, 19 Frost Hollow, longer phrases and quicker each, a hand at a time, more right than left.
- 20 is the Cuckoo Clock Glade: the Cuckoo Clock (`bosses/cuckoo.js`, `art/toys-cuckoo.js`, `config.boss.cuckoo`)
  plays as the box does, four bars at a time, with longer passages and more turns of hands; its cuckoo sends carved
  birds along the ground, its pendulum swings at whoever comes near, and its pine-cone weights drop on a marked ring.
- Recruitment after 5, 11 and 15 (archer and knight, singing level 12's short fragments); none after a boss.
- The forest map has two pages with tabs, 1 to 10 and 11 to 20 (`elise-map.js`); on a phone the wood is nearer and
  scrolls under the tabs.
- A run kept from before numbers 10 and 11 the other way round: `campaign.js` `forestRun` swaps them once, everywhere a
  level is named, and the run says `forest: 2` after (a run made now says so from the start). A run that had won the
  old 10 but not the box finds the box open and next; 12 opens once the box is won.
- Tests: `tests/elise_20_test.mjs`, `tests/elise_play_test.mjs`.

## Enemies hit 20% harder, and a bolt costs 20% more mana (2026-12-05)

Lionel: "let's make enemies deal 20% more damage per hit and then let's make the fireball spells cost 20% more mana.
Base, and this is, of course, base level for the mana cost of the fireball."

- **Hits** (config `hits: 1.2`, `web/js/core.js` `diffOf`): every blow a creature or a boss lands on him or on his
  soldiers is 1.2 times its number, in both campaigns, on Normal and on Hard (Hard is still twice Normal). It goes in with
  the difficulty's damage, which every enemy blow passes through: a field mouse at level 1 hits 4.8 (its 4), a
  scarecrow at level 3 11.2 (9.4 before), 6.7 of it through the shield.
- **Mana** (config `fireball.mana: 1.2`, it was 1; `core.js` `pay`): what every wizard's bolt costs, the fireball, the
  lightning, frost and ember and the priest's hymn. Für Elise's per-level share is a share of 1.2. No card or shop step
  changes what a bolt costs; the cards, the lamps and the potion give mana, as before. The bar still shows whole
  numbers, and a full bar fires every bolt it pays for (36 mana is 30 bolts).
- **What it does** (tools/level_balance.mjs, 4 seeds a level, health left on average). The fair test player (a key
  every 0.42 s): 1-15 100% (was 100), 16-30 93% (98), 31-45 88% (94), 46-60 73% (89), 61-75 83% (91), 76-90 83% (86); he
  now loses 4 runs of 360, once on 24, twice on 55, once on 58 and once on 64, where he runs out of mana (with the
  harder hits alone he wins every one). The slow one (0.6 s): 97% (98), 68% (85), 66% (73), 48% (56), 33% (45), 27%
  (39); 319 runs won of 360 (347 before), and level 24 lost every time. Für Elise: the fair player wins every level, the
  slow one loses level 8 once in 4. On Für Elise 1 to 3, which have no share of their own (a note costs the whole 1.2),
  a quick player now runs out of mana now and then: the fair one 8 times a run on level 2 and 26 on level 3, never
  before. He still wins them.
- Tests: `tests/harder_hits_test.mjs` (both factors, every blow and every boss, and the test players on 1 to 50), and
  the balance tests of 51 to 90 say what holds now.
- (2026-12-08) The browser part of `tests/elise_play_test.mjs` keeps its player's mana full, as its rules part already
  did. Its player (a note every 0.18 s of the game's time, no cards picked) empties his bar on level 3 and lived only if
  a level up refilled him in the middle of it, which hung on the seeds the clock gave levels 1 and 2: he lost level 3
  about one run in five (simulated, 62 of 300; 0 of 300 before the dearer bolt), on the commit before the title Settings
  as well as after it. His health is still his own. The fair player of `tools/level_balance.mjs` still wins level 3 on
  20 seeds of 20, lowest health 18% (8% at a key every 0.6 s).

## Levels 76 to 90 each have a place of their own: map 6 is the Prater and Schonbrunn (2026-12-05)

Lionel: "levels 76 to 90 repeat the same zones compared to before. We really need to have different zones. Every level
should be a new part of the map." From the approved 500-level plan, re-placed together with the new 91 to 105.

- **The places** (`web/js/art/toys-places8.js`, `toys-places9.js`, each with its own landmark in the lamplit toy style):
  76 The Lusthaus, 77 The Chestnut Avenue, 78 The Liliput Railway (its little train runs past), 79 The Prater Ghost
  Train (skeletons on springs), 80 The Augarten Hedges, 81 The Hietzing Pavilion, 82 The Imperial Zoo (the giraffe
  nods), 83 The Obelisk Fountain, 84 The Make-believe Ruin, 85 The Neptune Fountain, 86 The Golden Coaches, 87 The
  Orangery, 88 The Court Theatre, 89 The Mirror Room, 90 The Composers' Graves. No other level is set in any of them.
  Each place's geometry (what `chunk(place)` builds) is 6 to 22 MB, under the median place's.
- **What did not change:** the levels' numbers, music, phrases, hands, waves, creatures, bosses (the Countess still
  ends 80, the Quartet 90), recruits and the background track each played. Each new place stands on the ledges and by
  the lamps of the place its level was played in before, as narrow (`config.js` `STANDS_ON`), so every level plays
  exactly as it did. Saved runs are kept by number: a run with 80 won opens 81 on map 6, now the Hietzing Pavilion.
  The waves' names were rewritten for the new places (a rain on the drawbridge was no longer at a drawbridge).
- **The halls keep their weather outside** (86 The Golden Coaches, 88 The Court Theatre, 89 The Mirror Room: a
  place's `dry: true`, `toys-weather.js` `keptOutside`): no rain falls and no fireworks burst in the room. The rain runs
  down the windows' glass and the fireworks open beyond the windows; the room still darkens in the rain and flickers
  with the fireworks' light. The level's weather is the same, and the power cut of 88 works as before (its lamps and
  their mana). Halls of earlier maps (the Riding Hall's rain, the fireworks in the opera, the organ loft and the
  marionette theatre) are as they were: one word each (`dry: true`) would give them the same.
- **Map 6** keeps its name, "The small hours", and is redrawn as the Prater and Schonbrunn: the avenue, the little
  railway's loop, the big wheel, the Augarten's alleys over the canal, the river, the zoo's paddocks, the Gloriette's
  hill, the palace with its parterre and orangery, the cemetery's church. Fifteen stops, fifteen places, on the same
  road as before (`web/js/street-maps.js`).
- Like every place, each is freed when he has left it (`toys.js` `free`, all but the one before); freeing now also lets
  go of a place's instanced meshes (the halls' weather at their windows).
- Tests: `tests/levels_76_90_test.mjs` (each place its own and no other level's, built and pictured, standing where
  its level stood before, under 25 MB; the halls; through 76 to 90 and back, never more than two places built; the
  map's fifteen places).

## Every character has 30% less health (2026-12-04)

Lionel: "Reduce the base health of every character by 30%, including reducing their base by 30%. That will affect all
their future levels as well because their increase in health should be a percentage-based increase for each level
gained."

- **Before:** health = round(100 x his own hp) + 4 for every character level past the first, whoever he was, + cards.
- **Now** (`web/js/core.js` `healthAt`, config `wizard.hp: 70`, `exp.hp: 0.04`): health = round(70 x his own hp x
  (1 + 0.04 x (level - 1))) + cards. A level adds 4% of his own base, never compounding, so a frail character gains less
  than a sturdy one. A level gained in the middle of a fight adds the same as the next fight starts with.
- Edward (and the Count and Zofia, whose own hp is 1): 70 at level 1, 95 at 10, 207 at 50, 319 at 90, 70% of before at
  every level. Madame Holunder (0.8): 56, 76, 166, 255 (58.5% of the old 436 at 90). Brother Anselm (1.05): 74, 100,
  218, 335.
- Unchanged: the Stout heart card's health, the shop (nothing in it gives health), the potion (half of whatever his
  health is), mana, the creatures and bosses. Für Elise uses the same rules.
- The slow test player (a key every 0.6 s) now loses a run now and then from level 45 on; the fair one still wins
  every level. Tests: `tests/less_health_test.mjs`, and the balance tests of 51 to 90 say what holds now.

## The priest sings, and his converts wear his side's green (2026-12-04)

Lionel, after playing Brother Anselm: "The priest is for some reason still shooting fireballs ... when you convert one
of the enemies, like the pink rat, they should switch colors so that they look like they're on your side ... I think
it's green."

- **Why he still looked like fire:** his notes were drawn as Edward's burning marble in gold, and a colour card (red,
  blue, purple) took the marble over: a priest with "Red hymns" threw red fireballs, with fire bursts where they landed.
  The splash card's ring was orange fire, a bell he met was met by orange sparks, and after a reload the title showed
  Edward in his place (the art began with the seven wizards only).
- **Now** (`web/js/art/toys.js` `sing`): a note of gold light (an eighth note) in rings of its own sound, leaving light
  that floats up; where it lands, a soft ring and rising light. A colour card tints the light round it, never the note.
  In a boss fight the same note in the green of healing flies to whoever of his side it mends. His gathered lights are
  pale gold, not orange. Splash, a note that lands on nobody, a bell met: light, never smoke or fire.
- **His side's colour** is his soldiers' green (`kit.js` `TEAM`: the soldiers' outline, chips and cards). A convert is
  repainted in it (`teamTint`: every coloured part to the soldiers' green at its own lightness; white, black, grey,
  steel, gold and skin stay), with the soldiers' outline; it glows gold as it turns, and the gold fades into the green.
  Its card and the converts' line in the corner are green like the soldiers'. Creatures that are green already (frogs,
  hedges) change least: their outline and the side they walk on tell them apart.
- Tests: `tests/priest_test.mjs` (the paint, the hymn whatever the card, and in the page on desk and phone).

## Converts stay; soldiers keep their wounds (2026-12-04, brief #3965)

Lionel: "The creatures should stay converted with you through the levels. However, converted creatures take two times
the damage ... you cannot heal the converted creatures ... when the creature is converted, it maintains whatever health
it had ... make the soldiers also not regenerate their health between rounds. However, you can heal your soldiers via the
healing spells."

- **Converts stay** (`campaign.js` `keepSide`, `party.js` `carryConverts`): the priest's living converts are kept in his
  run as `converts: [{ kind, hp, golden }]` (hp: the share of its health) and walk into the next level, boss levels and
  stops too, in his escort. The cap is still `priest.most` (10) at once; they are never in the army nor count toward it.
  One that falls is gone.
- **Twice the damage** (`config.js` `priest.hurt: 2`, in `party.js` `hurtAlly`, where every blow on his side lands).
- **Nothing heals a convert**: its own card only sets it on (`priest.call.heal` is gone), his boss notes (`mend`), green
  notes and Mozart pass converts by.
- **Health at conversion is kept**: a convert joins with the creature's hp / max hp at the moment it turned.
- **Soldiers keep their health** between levels: `hp` on each soldier in the run, a share of his health (none: full,
  as every save from before has it). New soldiers come full. In a level green notes, the priest's boss notes and
  Mozart still heal them.
- **When it is written**: at the end of a level, won or lost (`afterLevel`, `afterStop`). A level left half way writes
  nothing, so the next try begins as that level did.
- **The corner list**: the converts' line has a small bar for each convert with its own health.
- From level 51 a creature has 20% more health (main's `grow.deep`): the share a convert keeps is of that deeper
  health, and a convert's own health (the priest's rule, `party.js` `makeConvert`) has no deep in it, so nothing is
  counted twice.
- Test: `tests/converts_stay_test.mjs`.

## Two cards for the soldiers (2026-12-04, brief #3967)

Lionel: "one of the other upgrades should be attack damage for the soldiers or health for the soldiers. These are upgrade
cards that should also come in."

- **Drilled soldiers** (`config.js` `cards.list.drill`): "Your soldiers hit 15% / 30% / 45% / 60% harder".
- **Hardy soldiers** (`cards.list.hardy`): "Your soldiers have 20% / 40% / 60% / 80% more health". Since soldiers no
  longer heal between levels, a pick gives every living soldier as much more health at once as his whole health grew
  (`campaign.js` `hardier`); a whole one stays whole. New soldiers have the bonus too.
- Both are friends' cards with `allies: true` (offered only once he has soldiers), applied in `party.js` `makeAllies`
  (`powers.js` `drill`, `hardy`). Soldiers only: the priest's converts are untouched.
- Offer odds with soldiers (2000 runs, a card picked at random after each of levels 1 to 50): each new card is in about
  11% of offers; every other card is offered about 1 to 2 points less often than before (force 23.3% to 21.7%, the
  "you" cards about 13% to 11.5%).
- No last level (since main's d4f05f0): past their lists they go on by the same step, 15 and 20 points a level, no
  ceiling (`grow: { share: { step } }`), as the wizard's force and health do: "Your soldiers hit 150% harder" at
  level 10. Hardy's pick reads its share through `powers.js` `valueAt` (`campaign.js` `hardier`), so a kept health
  is a number at every level of it.
- Test: `tests/soldier_cards_test.mjs` (also: each taken twelve times, saved and loaded).

## Green notes are a short passage (2026-12-04, brief #3969)

Lionel: "also the healing passages are too easy. It shouldn't just be one note to heal your ally. The healing passages
should take from a smaller subsection of passages that are shorter than the usual ones from the enemies but still
longer than just one note."

- A soldier's green card is now a passage from a few of its own (`config.js` `allies.passages`): eight per hand, bits
  of scales and broken chords on white keys, right hand G3 to F5, left hand G2 to G4 (within the keys on the screen).
- How many notes: one fewer than the level's usual enemy card in that hand (the median, each creature's music counted
  as often as it may carry it), at least 2 and at most 4 (`levels.js` `healLength`, `usualOf`). In Vienna that is 2
  notes in 41 level-hands, 3 in 19 and 4 in 51 (levels 51 to 90 all 4); levels 11 to 50 are 18 at 3 and 27 at 2, the
  2 where the usual card there is 3 notes. Für Elise: 2 in 2, 3 in 1, 4 in 11. Where the usual card is 2 notes or 1
  (levels 1, 5, 6, 8, 9) they are 2.
- The passages come in turn (`core.js` `greenFor`). A passage never begins on a note any enemy's music begins with, a
  bell's, another card's, a boss's or one in the music being played; its later notes may be anything, since halfway
  through a passage the next note is its own, as the next note of any music being played is (`note()`). So halfway
  through a passage an enemy's note goes to the enemy, unless it is the passage's own next note; halfway through an
  enemy's music its next note is the enemy's, and a green note begins its passage, as any music does (one note used to
  heal at once without losing the attack; a convert's card, still one note, still does). Nothing is healed till the
  last note. Over every level a soldier who needs green notes always has some; the fewest different passages a level
  showed in a 150 s run was 2 (level 44), most show 5 to 8.
- A passage heals 12% more for every note past the first (`allies.healMore`): 10 was one note's, now 11, 12 or 14
  (times the level's growth, Green song and the shop's Healing included). A longer passage takes longer to play, so
  per minute they heal about what one note did.
- Bells and a priest's convert's card stay one note (`allies.notes`).
- Each passage is labelled over its card from its notes (`phrase-names.js`): "Whole step up: C to D", "Steps up: G A B",
  "C major broken chord", "G major scale, 4 notes", "G7 broken chord, descending"; on a phone the shorter forms.
- Test: `tests/heal_passages_test.mjs`.

## Every character is his own, like an alt (2026-12-04)

Lionel: "you're not supposed to be able to change your level 60 wizard into a level 60 priest just like that ... when you
start a new priest or another character, they start at level 1 and they don't have any of the shared items. It's like
World of Warcraft, where you start an alt."

- **Why it happened:** there was one run per campaign, and choosing a wizard only changed the name on it
  (`campaign-ui.js` `okWizard` set `run.wizard`), so the level, the coins, the shop, the army and the ghosts went with him.
- **Now** (`web/js/saves.js`): per campaign and player one store, a run for each of the eight characters:
  `{ v: 1, chars: { edward: <run>, priest: <run>, ... }, current, won, began, at }`. The game still reads and writes one
  plain run, the character's played now (`read`, `write`), so nothing else changed shape. Per character: the levels open
  and won and their scores, his level and experience, coins, the shop's upgrades and the bag, the army, the ghosts, and
  his Für Elise run (its own store). Shared: only the options (sound, piano, hands, controls, analytics), as before.
- **Another character** (`game.js` `switchTo`, from the title's and the map's Wizard button and after New campaign) is his
  own run, or a new one at level 1 with nothing. The shelf says how far each one is ("Level 60 reached · 60 levels won",
  or "New: starts at level 1"), and one not played yet, while another one has been, is asked about once in the page
  (never `confirm()`): "Brother Anselm starts at level 1 with nothing carried over. Your other characters keep theirs."
  Start or Back; the piano's keys and middle C, Enter and Escape move in it.
- **The old save** moves to the character it was played with; one that says the priest goes to **Edward** (the priest
  came the same day: what it holds was earned by a wizard and kept when he was switched, the level 60 priest Lionel saw).
  A copy is kept first: this browser's under `vienna-after-dark-run-backup` (`-elise-run-backup`), an account's in the
  server row `vienna-backup` (`elise-backup`), written once and never read by the game. Then the old key goes; a tab
  still open on the old game that writes it again is merged in at the next load.
- **The account** keeps the whole store in its campaign's row of `app.vad_saves` (no SQL changed). Two stores are
  merged character by character (each the further run, `better()`), and the store's tops only grow (`won` is every
  character's won levels as `edward:5`), so the server's rule takes a merged store over either. A run behind the one kept
  for its character (an older tab) is not kept on this browser: that is where a won level is kept from being written away
  now. Nothing is sent before the server was read once (`sync`), so an old run there is copied before it is written over.
- Analytics: `vad_level_start` and `vad_level_end` say which character played (`character`: `edward`, `priest`, ...).
- Tests: `tests/saves_test.mjs`, `tests/characters_test.mjs` (in the page: the move, the shelf, the question, level 1
  with nothing, back to the first exactly, the map, New campaign, an account on two devices, no `confirm()`),
  `tests/account_saves_test.mjs`.

## An army above twelve (2026-12-04)

Lionel: "I should be able to have an army that's above 12. Why is there a limit on the army size?"

- **Why twelve:** no reason was written down. `recruit.party: 12` has been in `config.js` since the first public release
  (b2a959a), and so were exactly twelve soldier names (`campaign.js` `NAMES`) and the joke in the shop ("Twelve is a crowd.
  A thirteenth would be a riot."). The soldiers' escort has fourteen places (7 + 7), the corner list of names fitted twelve.
  It looks like a size picked for a small army, not a measured limit.
- **Now 36** (`config.js` `recruit.party`, a ceiling for safety). Measured in Chrome on `?level=41&seed=7&chest=0&party=...`
  at 390x844 (isMobile, x2), frames running free of vsync, median of three runs, against 12 soldiers on the old code: p95
  frame time 24 soldiers 1.2x, 36 soldiers 1.1x, 48 soldiers 1.35x; CPU per frame 1.2x, 1.3x, 1.5x. At 60 fps (vsync) all
  four sizes hold 16.7 ms on this Mac at both screen sizes, with no errors. The cost is the renderer, about 0.06 ms a frame
  for every soldier (draw calls); 36 is the largest that stays within about 1.3x on both. Re-measure before raising it.
- **What had to follow:** names for all of them (36, none shared by two who walk with him: `nameFor`); the corner list of
  chips (`allies.chips: 12`) becomes a small bar each over twelve; the map line says "N soldiers" over twelve; the
  recruitment scene shows the first twelve; rows of the escort 70 apart (at 60 the 15th of a side stood on the 8th);
  the lanes of a fight by rank among their own kind; the first blows 0.2 s apart for twelve, not for all of them; Mozart's
  heal chimes once, not once for each; the shopkeeper's refusal has no number in it.
- A bigger army is not much stronger: each soldier strikes `(3 / how many) ^ 0.75` as hard (`allies.crowd`), so 36 hit
  about 1.3 times as hard as 12 together, but they carry three times the health. Green notes heal one soldier every 5 s
  and show two cards at most whatever the size of the army.
- Test: `tests/army_size_test.mjs`.

## Soldiers walk with him; the ghosts rest and can be bought up (2026-12-03, brief #3799)

- **Soldiers** (`web/js/party.js` `moveAllies`, numbers in `config.js` `allies.escort`): each keeps a place in a loose escort
  around the wizard, those who fight hand to hand before him, those who shoot behind him. As soon as an enemy is on the
  screen they go for it (hand to hand only for whom they can reach), and when nobody is on the screen they come back to
  his side. (They had charged on to the next enemy from the start of a level.)
- **The ghosts rest** after a summon (`config.js` `ghosts.*.again`, 90 s) and come again; the seconds are counted down on
  their portraits (piano and mouse mode) and on the mouse mode's E slot. **Mozart** hits harder: 6 a golden bolt (was 4.5).
- **Their steps in the shop** ("For good", `shop.upgrades.beethoven` / `.mozart`, only once that ghost is won): three
  each, 90, 140 and 216 coins; each makes his blows harder and brings him back sooner. Kept in `run.shop`.
- Test: `tests/allies_ghosts_test.mjs`.
