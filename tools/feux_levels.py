"""Feux follets, the plan of its fifty levels: what each one plays, and who carries it (tools/feux_phrases.py reads it).

A level is one or more takes, each from bars of one hand (a stretch of them, or a list of stretches) (a second take in the other hand is the level's one switch of
hands, as in Für Elise), each with its waves: a wave is one phrase of the score, carried by the creatures named. The
tool picks as many phrases as there are waves, spread evenly over the bars named, of the length asked (len: shortest
and longest, in the score's notes or chords) and the kind asked: single notes, some (single notes with a double here
and there), double (two keys at once, the piece's chromatic double notes), or chords. top and bottom keep a level's
notes within reach of the hand on the keys it shows.

The way in is gentle and the way out is the piece: single notes, a few at a time and slowly, from the opening's runs
and the left hand's leaps (1 to 9); the first double notes after the first boss (11 on); the middle in three sharps,
and the longer runs and double notes after the second; and at the end whole passages of the double-note chromatic
runs. The right hand plays about three levels in four.
"""

# the parts of the piece, for the map's colours: where in the score a level's music is from
SECTION_NAMES = {
    "A": "The opening runs",          # bars 1 to 17, and the runs they come back as (113 to 116)
    "B": "The double notes",          # bars 18 to 41, 92 to 101, 128 to 133: the chromatic double notes and what is under them
    "C": "Leaps and runs",            # bars 42 to 61, 109 to 112, 117 to 127: the arpeggios and the left hand's runs
    "D": "Three sharps",              # bars 62 to 91, the middle
}

R, L = "r", "l"


def take(hand, bars, length, waves, kind="single", **o):
    return {"hand": hand, "bars": bars, "len": length, "kind": kind, "waves": waves, **o}


LEVELS = [
    # ---------------------------------------------------------------- map 1: the marsh edge (1 to 15)
    {
        "n": 1, "name": "The Bog Gate", "setting": "boggate", "section": "A", "pace": 0.9, "letters": True, "whole": False,
        "idea": "The opening's flicker, four notes at a time: a note, the key beside it, back, and on",
        "take": [take(R, (1, 6), (3, 4), [
            ("The gate creaks open", ["mouse", "mouse", "mouse"]),
            ("Mice on the boards", ["mouse", "mouse", "hedgehog"]),
            ("A light where no lamp is", ["wisp", "mouse"]),
            ("Hedgehogs in the sedge", ["hedgehog", "mouse", "hedgehog"]),
            ("It winks, and goes out", ["wisp", "hedgehog"]),
            ("Bats from under the gate", ["bat", "mouse", "bat"]),
            ("Onto the marsh", ["hedgehog", "wisp", "mouse"]),
        ], top=84)],
    },
    {
        "n": 2, "name": "Reed Bed Path", "setting": "reedbed", "section": "B", "pace": 0.9, "whole": False,
        "idea": "The left hand's leaps: a low note, a little one, a high one",
        "take": [take(L, (30, 37), (3, 3), [
            ("Something in the reeds", ["mouse", "mouse", "mouse"]),
            ("The reeds bow", ["hedgehog", "mouse", "hedgehog"]),
            ("Bats over the rushes", ["bat", "mouse", "bat"]),
            ("Hedgehogs on the path", ["hedgehog", "mouse", "hedgehog"]),
            ("Rats in the rushes", ["bluerat", "mouse"]),
            ("Where the path goes soft", ["bat", "hedgehog", "mouse"]),
        ])],
    },
    {
        "n": 3, "name": "The Boardwalk", "setting": "boardwalk", "section": "A", "pace": 0.92,
        "idea": "The opening's runs, four to six notes, and the trill of bar 16",
        "take": [take(R, (1, 17), (4, 6), [
            ("Planks over the water", ["mouse", "hedgehog"]),
            ("Something under the boards", ["mouse", "mouse"]),
            ("A frog on the rail", ["frog", "mouse"]),
            ("A light ahead", ["wisp", "hedgehog"]),
            ("The boards creak", ["hedgehog", "mouse"]),
            ("Bats round the post lamps", ["bat", "mouse"]),
            ("Two lights now", ["wisp", "wisp"]),
            ("The end of the boards", ["scarecrow", "hedgehog"]),
        ], top=86)],
    },
    {
        "n": 4, "name": "Cattail Creek", "setting": "cattail", "section": "A", "pace": 0.94,
        "idea": "The runs climbing back up near the end, by half steps, three to five notes",
        "take": [take(R, (113, 116), (3, 5), [
            ("Cattails nod", ["mouse", "hedgehog", "mouse"]),
            ("A rat along the creek", ["bluerat", "mouse"]),
            ("A wisp on the water", ["wisp", "bat"]),
            ("A frog in the shallows", ["frog", "mouse"]),
            ("Over the stepping stones", ["hedgehog", "wisp"]),
            ("A crow in the cattails", ["crow", "mouse"]),
            ("Downstream", ["scarecrow", "wisp"]),
        ], top=88)],
    },
    {
        "n": 5, "name": "The Peat Cuttings", "setting": "peat", "section": "C", "pace": 0.95,
        "idea": "The left hand's runs, three or four notes at a time",
        # level 1: its fragments are four notes or fewer, the right hand's
        "recruit": {"phrasesOf": 1, "who": ["swordsman", "archer"]},
        "take": [take(L, (53, 68), (3, 4), [
            ("Spades left in the peat", ["mouse", "hedgehog", "mouse"]),
            ("Stacks of turf", ["hedgehog", "hedgehog"]),
            ("A light on the stack", ["wisp", "bat"]),
            ("Down in the cutting", ["frog", "mouse"]),
            ("Wet black walls", ["bat", "hedgehog"]),
            ("The cutters' barrow", ["scarecrow", "mouse"]),
            ("Out of the trench", ["wisp", "hedgehog"]),
        ])],
    },
    {
        "n": 6, "name": "Heron Pool", "setting": "heron", "section": "A", "pace": 0.97,
        "idea": "The opening's runs, five to seven notes, up and down the keys",
        "take": [take(R, (1, 6), (5, 7), [
            ("The heron does not move", ["mouse", "hedgehog"]),
            ("Rings on the water", ["frog", "mouse"]),
            ("Wisps over the pool", ["wisp", "mouse"]),
            ("A crow on the dead tree", ["crow", "hedgehog"]),
            ("Mice under the reeds", ["mouse", "mouse"]),
            ("The heron looks", ["bat", "wisp"]),
            ("Round the far side", ["hedgehog", "wisp"]),
        ], top=88)],
    },
    {
        "n": 7, "name": "The Lantern Ferry", "setting": "ferry", "section": "C", "pace": 0.98,
        "idea": "Arpeggios falling and rising, four to six notes",
        "take": [take(R, [(43, 61), (122, 127)], (4, 6), [
            ("The ferry bell rings", ["bat", "hedgehog"]),
            ("Rats on the landing", ["bluerat", "mouse"]),
            ("A wisp at the lantern", ["wisp", "crow"]),
            ("Frogs on the rope", ["frog", "hedgehog"]),
            ("Halfway over", ["crow", "wisp"]),
            ("Bats round the lantern", ["bat", "mouse"]),
            ("The far landing", ["frog", "wisp"]),
        ], top=88)],
    },
    {
        "n": 8, "name": "Toad Hollow", "setting": "toadhollow", "section": "C", "pace": 1.0,
        "idea": "The left hand's half steps, rising and falling, four to six",
        "take": [take(L, (109, 120), (4, 6), [
            ("The toads begin", ["frog", "mouse"]),
            ("Something croaks back", ["hedgehog", "mouse"]),
            ("A wisp in the hollow", ["wisp", "hedgehog"]),
            ("A crow in the alders", ["crow", "mouse"]),
            ("The chorus swells", ["frog", "wisp"]),
            ("A rat among the roots", ["bluerat", "hedgehog"]),
            ("The hollow goes quiet", ["bat", "mouse"]),
        ])],
    },
    {
        "n": 9, "name": "The Rush Hut", "setting": "rushhut", "section": "A", "pace": 1.0,
        "idea": "Runs and arpeggios, six to nine notes, climbing and falling",
        "take": [take(R, [(43, 61), (113, 116), (122, 127)], (6, 9), [
            ("A hut on stilts", ["hedgehog", "mouse"]),
            ("Lights in the thatch", ["wisp", "mouse"]),
            ("A scarecrow by the door", ["scarecrow", "bluerat"]),
            ("Up the ladder", ["frog", "hedgehog"]),
            ("Eels drying on the rack", ["bat", "mouse"]),
            ("Something taller in the dark", ["scarecrow", "wisp"]),
            ("The hut's lamp goes out", ["crow", "mouse"]),
        ], top=88)],
    },
    # 10: the boss (BOSSES)
    {
        "n": 11, "name": "The Eel Weir", "setting": "eelweir", "section": "B", "pace": 1.0,
        "idea": "The first double notes: four at a time, two keys together",
        "take": [take(R, (18, 28), (3, 4), [
            ("The weir hums", ["frog", "bat"]),
            ("Two keys at once", ["hedgehog", "hedgehog"]),
            ("Eels in the traps", ["bluerat", "frog", "bluerat"]),
            ("Wisps on the sluice", ["wisp", "wisp"]),
            ("Crows on the poles", ["crow", "bat", "crow"]),
            ("Over the weir", ["frog", "wisp"]),
            ("The water roars", ["scarecrow", "frog"]),
            ("Below the weir", ["bat", "wisp", "bat"]),
        ], kind="double", top=86)],
    },
    {
        "n": 12, "name": "Osier Island", "setting": "osier", "section": "B", "pace": 1.02,
        "idea": "The left hand's octaves and trills, under the return",
        "take": [take(L, (92, 101), (3, 5), [
            ("Withies cut and bundled", ["hedgehog", "frog"]),
            ("Baskets on the bank", ["bluerat", "bat", "bluerat"]),
            ("A light in the willows", ["wisp", "crow"]),
            ("The island's low end", ["frog", "frog"]),
            ("Skeletons in the withies", ["skeleton", "bat"]),
            ("The basket maker's fire", ["crow", "wisp", "crow"]),
            ("Off the island", ["frog", "skeleton"]),
        ], kind="some")],
    },
    {
        "n": 13, "name": "The Stilt Mill", "setting": "stiltmill", "section": "A", "pace": 1.04,
        "idea": "The opening's runs, eight to twelve notes, the whole rise and fall",
        "take": [take(R, (1, 6), (8, 12), [
            ("The sails turn by themselves", ["bat", "wisp"]),
            ("The pump creaks", ["scarecrow", "mouse"]),
            ("Up on the stilts", ["crow", "hedgehog"]),
            ("Lights in the sails", ["wisp", "mouse"]),
            ("The miller's scarecrow", ["scarecrow", "bluerat"]),
            ("Down the ladder", ["frog", "hedgehog"]),
        ], top=91)],
    },
    {
        "n": 14, "name": "Moss Hummocks", "setting": "hummocks", "section": "B", "pace": 1.04,
        "idea": "Double notes again, four to six at a time",
        "take": [take(R, (30, 38), (4, 6), [
            ("Soft green humps", ["hedgehog", "frog"]),
            ("Hop from one to the next", ["frog", "frog"]),
            ("Wisps between them", ["wisp", "bat"]),
            ("Something sinks", ["skeleton", "crow"]),
            ("Crows on the hummocks", ["crow", "crow"]),
            ("A ghost in the moss", ["operaghost", "wisp"]),
            ("Firm ground", ["scarecrow", "frog"]),
        ], kind="double", top=86)],
    },
    {
        "n": 15, "name": "The Firefly Fair", "setting": "fireflyfair", "section": "C", "pace": 1.06,
        "idea": "Runs and arpeggios from all over the piece, seven to ten notes",
        # level 5: the left hand's fragments, three and four notes
        "recruit": {"phrasesOf": 5, "who": ["archer", "knight"]},
        "take": [take(R, [(1, 6), (43, 61), (113, 116), (122, 127)], (7, 10), [
            ("Lanterns on strings", ["wisp", "bat"]),
            ("A jack in a booth", ["jack", "mouse"]),
            ("The fireflies dance", ["wisp", "hedgehog"]),
            ("A skeleton at the fiddle", ["skeleton", "mouse"]),
            ("The ghost train", ["operaghost", "hedgehog"]),
            ("Prizes for everybody", ["frog", "wisp"]),
            ("The fair closes", ["scarecrow", "bat"]),
        ], top=89)],
    },
    # ---------------------------------------------------------------- map 2: the deep fen (16 to 30)
    {
        "n": 16, "name": "The Sunken Chapel", "setting": "sunkenchapel", "section": "A", "pace": 1.0,
        "idea": "The opening's runs, nine to twelve notes, from the top of the keys down",
        "take": [take(R, [(1, 17), (113, 116)], (9, 12), [
            ("A bell under the water", ["wisp", "frog"]),
            ("The chapel leans", ["skeleton", "mouse"]),
            ("Lights in the windows", ["wisp", "crow"]),
            ("The drowned choir", ["mummy", "frog"]),
            ("A ghost in the porch", ["operaghost", "mouse"]),
            ("The bell answers", ["wisp", "hedgehog"]),
        ], least=9, top=91)],
    },
    {
        "n": 17, "name": "The Bog Oak", "setting": "bogoak", "section": "C", "pace": 1.08,
        "idea": "The left hand's runs, six to nine notes, under the leaps",
        "take": [take(L, [(53, 61), (109, 121)], (6, 9), [
            ("A black oak in the bog", ["frog", "bat"]),
            ("Roots like ribs", ["skeleton", "hedgehog"]),
            ("Something in the branches", ["crow", "wisp", "crow"]),
            ("Bog bodies wake", ["mummy", "bat"]),
            ("The oak creaks", ["frog", "wisp"]),
            ("Under the roots", ["mummy", "hedgehog", "bat"]),
        ], least=6)],
    },
    {
        "n": 18, "name": "Mist Pools", "setting": "mistpools", "section": "B", "pace": 1.08,
        "idea": "The chromatic double notes, four to six at a time",
        "take": [take(R, (18, 29), (4, 6), [
            ("Mist on the water", ["wisp", "frog"]),
            ("Shapes in the mist", ["operaghost", "bat"]),
            ("Two lights, then four", ["wisp", "wisp", "crow"]),
            ("A frog chorus", ["frog", "frog"]),
            ("Skeletons wading", ["skeleton", "bluerat"]),
            ("The mist thickens", ["crow", "wisp"]),
            ("The far bank", ["scarecrow", "frog", "bat"]),
        ], kind="double", least=4, top=88)],
    },
    {
        "n": 19, "name": "The Cranberry Bog", "setting": "cranberry", "section": "C", "pace": 1.04,
        "idea": "Runs and leaps from all over the piece, eight to twelve notes",
        "take": [take(R, [(1, 17), (43, 61), (113, 127)], (8, 12), [
            ("Red berries on the water", ["frog", "bat"]),
            ("The pickers' rakes", ["scarecrow", "wisp"]),
            ("Crows on the dykes", ["crow", "hedgehog"]),
            ("A jack in a barrel", ["jack", "mouse"]),
            ("Wisps among the berries", ["wisp", "bat"]),
            ("Flooded at night", ["frog", "wisp"]),
        ], least=8, top=93)],
    },
    # 20: the boss (BOSSES)
    {
        "n": 21, "name": "The Duck Decoys", "setting": "decoys", "section": "B", "pace": 1.1,
        "idea": "The left hand's leaps with their grace notes, six to nine",
        "take": [take(L, [(30, 41), (109, 121)], (6, 9), [
            ("Wooden ducks on the pond", ["frog", "bat"]),
            ("One of them moves", ["jack", "crow"]),
            ("The decoy man's dog", ["hedgehog", "wisp", "hedgehog"]),
            ("Ducks that are not ducks", ["mummy", "bat"]),
            ("The pipe of the trap", ["skeleton", "frog"]),
            ("Wings over the pond", ["crow", "crow", "wisp"]),
        ], least=6)],
    },
    {
        "n": 22, "name": "The Smokehouse", "setting": "smokehouse", "section": "B", "pace": 1.12,
        "idea": "The double notes again, six to eight at a time",
        "take": [take(R, (30, 41), (6, 8), [
            ("Smoke through the thatch", ["bat", "wisp"]),
            ("Eels on the racks", ["bluerat", "frog", "bluerat"]),
            ("The smoker's ghost", ["operaghost", "crow"]),
            ("Embers in the pit", ["wisp", "jack"]),
            ("Rats at the door", ["bluerat", "skeleton"]),
            ("The roof catches", ["crow", "wisp", "bat"]),
            ("Out into the cold", ["mummy", "frog"]),
        ], kind="double", least=6, top=88)],
    },
    {
        "n": 23, "name": "The Quaking Bog", "setting": "quaking", "section": "D", "pace": 1.12,
        "idea": "The middle in three sharps: a single line with a double note here and there",
        "take": [take(R, (62, 91), (6, 9), [
            ("The ground shivers", ["frog", "bat"]),
            ("Step lightly", ["wisp", "hedgehog", "wisp"]),
            ("Something under the moss", ["mummy", "crow"]),
            ("Bubbles rise", ["frog", "skeleton"]),
            ("The moss tears", ["bigmummy", "bat"]),
            ("Wisps over the soft place", ["wisp", "wisp", "crow"]),
            ("Solid ground", ["operaghost", "frog"]),
        ], kind="some", least=6, top=91)],
    },
    {
        "n": 24, "name": "The Fowler's Hide", "setting": "fowlershide", "section": "C", "pace": 1.14,
        "idea": "Leaps and runs, six to nine, a double note now and then",
        "take": [take(R, [(43, 61), (117, 127)], (6, 9), [
            ("A hut of reeds", ["crow", "frog"]),
            ("The fowler's nets", ["skeleton", "bat", "skeleton"]),
            ("Birds that are bones", ["crow", "wisp"]),
            ("A jack on the roof", ["jack", "bluerat"]),
            ("The fowler's lantern", ["wisp", "operaghost"]),
            ("Geese in the dark", ["crow", "crow", "frog"]),
        ], kind="some", least=6, top=91)],
    },
    {
        "n": 25, "name": "The Old Sluice", "setting": "sluice", "section": "A", "pace": 1.08,
        "idea": "The opening's runs, ten to fourteen notes: whole flights of them",
        # level 7: five of its seven are short enough to sing
        "recruit": {"phrasesOf": 7, "who": ["archer", "knight"]},
        "take": [take(R, [(1, 17), (113, 116)], (10, 14), [
            ("The gates are rotten", ["frog", "wisp"]),
            ("Water through the boards", ["bluerat", "mouse"]),
            ("The keeper's skeleton", ["skeleton", "hedgehog"]),
            ("A wheel nobody turns", ["jack", "wisp"]),
            ("The sluice opens", ["mummy", "mouse"]),
            ("Lights in the race", ["wisp", "frog"]),
        ], least=10, top=93)],
    },
    {
        "n": 26, "name": "Bittern Reeds", "setting": "bittern", "section": "B", "pace": 1.16,
        "idea": "The return's double notes, six to eight",
        "take": [take(R, (92, 101), (6, 8), [
            ("A boom in the reeds", ["frog", "bat"]),
            ("The bittern stands still", ["scarecrow", "wisp"]),
            ("Reeds that walk", ["skeleton", "crow", "skeleton"]),
            ("The boom again, nearer", ["bigmummy", "bat"]),
            ("Lights in the stems", ["wisp", "frog", "wisp"]),
            ("Out of the reeds", ["operaghost", "crow"]),
        ], kind="double", least=6, top=90)],
    },
    {
        "n": 27, "name": "The Log Bridge", "setting": "logbridge", "section": "C", "pace": 1.16,
        "idea": "The left hand's runs and double notes, eight to twelve",
        "take": [take(L, [(42, 61), (109, 121)], (8, 12), [
            ("One log over the dyke", ["frog", "bat"]),
            ("It rolls", ["hedgehog", "wisp", "hedgehog"]),
            ("Something under it", ["mummy", "crow"]),
            ("Halfway over", ["skeleton", "frog"]),
            ("The far end sinks", ["bigmummy", "wisp"]),
            ("Across", ["operaghost", "bat", "crow"]),
        ], kind="some", least=8)],
    },
    {
        "n": 28, "name": "The Hag Stones", "setting": "hagstones", "section": "D", "pace": 1.18,
        "idea": "The middle in three sharps, eight to twelve",
        "take": [take(R, (62, 91), (8, 12), [
            ("Stones with holes in them", ["wisp", "crow"]),
            ("Look through one", ["operaghost", "frog"]),
            ("Something looks back", ["skeleton", "bat", "skeleton"]),
            ("The stones lean in", ["bigmummy", "wisp"]),
            ("A jack among them", ["jack", "crow"]),
            ("Run for the causeway", ["mummy", "wisp", "frog"]),
        ], kind="some", least=8, top=93)],
    },
    {
        "n": 29, "name": "The Lantern Buoys", "setting": "buoys", "section": "B", "pace": 1.18,
        "idea": "Double notes, eight to ten at a time: the chromatic runs growing",
        "take": [take(R, (18, 41), (8, 10), [
            ("Buoys with lamps on them", ["wisp", "frog"]),
            ("The chains clank", ["skeleton", "bat"]),
            ("One lamp is not a lamp", ["operaghost", "wisp", "crow"]),
            ("Eels round the chains", ["bluerat", "frog", "bluerat"]),
            ("The buoys drift", ["mummy", "wisp"]),
            ("Toward the mill", ["jack", "crow", "bat"]),
        ], kind="double", least=8, top=90)],
    },
    # 30: the boss (BOSSES)
    # ---------------------------------------------------------------- map 3: the drowned country (31 to 45)
    {
        "n": 31, "name": "The Drowned Village", "setting": "drownedvillage", "section": "A", "pace": 1.12,
        "idea": "The opening's runs whole: twelve to sixteen notes, a bar at a time",
        "take": [take(R, [(1, 17), (113, 116)], (12, 16), [
            ("Roofs under the water", ["wisp", "frog"]),
            ("A street of reeds", ["skeleton", "bat"]),
            ("Windows lit below", ["operaghost", "wisp"]),
            ("The well is full", ["mummy", "hedgehog"]),
            ("Doors that open", ["jack", "bat"]),
            ("The church tower's top", ["bigmummy", "wisp"]),
        ], least=12, top=96)],
    },
    {
        "n": 32, "name": "The Bell in the Mere", "setting": "bellmere", "section": "C", "pace": 1.14,
        "idea": "The left hand's half steps and leaps, ten to fourteen",
        "take": [take(L, [(42, 61), (109, 121)], (10, 14), [
            ("A bell rings under the water", ["wisp", "bat"]),
            ("Ripples from nowhere", ["frog", "crow"]),
            ("The bell rope floats", ["skeleton", "wisp"]),
            ("Ringers come up", ["mummy", "bat"]),
            ("The bell rings again", ["operaghost", "frog"]),
            ("The mere goes still", ["bigmummy", "crow"]),
        ], kind="some", least=10)],
    },
    {
        "n": 33, "name": "Glowworm Grotto", "setting": "glowworm", "section": "D", "pace": 1.22,
        "idea": "The middle in three sharps, ten to fourteen, the double notes coming in",
        "take": [take(R, (62, 91), (10, 14), [
            ("Green stars on the roof", ["wisp", "bat"]),
            ("Drip, drip", ["frog", "crow", "frog"]),
            ("Bones in the shallows", ["skeleton", "wisp"]),
            ("A jack in a niche", ["jack", "bat"]),
            ("The glow goes out", ["operaghost", "mummy"]),
            ("Back to the moon", ["bigmummy", "wisp", "crow"]),
        ], kind="some", least=10, top=93)],
    },
    {
        "n": 34, "name": "The Peat Barge", "setting": "peatbarge", "section": "B", "pace": 1.22,
        "idea": "Double notes, eight to twelve, from the return and the last page",
        "take": [take(R, [(92, 101), (128, 133)], (8, 12), [
            ("A barge stacked with turf", ["frog", "bat"]),
            ("The bargeman's pole", ["skeleton", "wisp", "skeleton"]),
            ("Rats in the cargo", ["bluerat", "crow", "bluerat"]),
            ("The barge turns", ["mummy", "wisp"]),
            ("Fire in the turf", ["jack", "operaghost"]),
            ("Run aground", ["bigmummy", "frog", "bat"]),
        ], kind="double", least=8, top=96)],
    },
    {
        "n": 35, "name": "Lychgate Mound", "setting": "lychgate", "section": "B", "pace": 1.24,
        "idea": "The left hand's leaps and grace notes, nine to twelve",
        # level 5: the left hand's fragments, three and four notes
        "recruit": {"phrasesOf": 5, "who": ["knight", "mage"]},
        "take": [take(L, [(30, 41), (109, 121)], (9, 12), [
            ("A gate with a roof", ["wisp", "bat"]),
            ("The mound behind it", ["mummy", "frog"]),
            ("Coffins on the path", ["skeleton", "crow", "skeleton"]),
            ("The bearers", ["bigmummy", "wisp"]),
            ("Lights on the mound", ["operaghost", "wisp", "bat"]),
            ("Through the gate", ["jack", "frog"]),
        ], kind="some", least=9)],
    },
    {
        "n": 36, "name": "Frogspawn Shallows", "setting": "frogspawn", "section": "C", "pace": 1.24,
        "idea": "Arpeggios and runs, twelve to sixteen, all over the keys",
        "take": [take(R, [(43, 61), (122, 127)], (12, 16), [
            ("The shallows are thick with it", ["frog", "frog"]),
            ("A hundred eyes", ["wisp", "bat", "wisp"]),
            ("The old frogs", ["frog", "skeleton"]),
            ("Crows come to feed", ["crow", "crow", "jack"]),
            ("Something big wades in", ["bigmummy", "frog"]),
            ("Spawn on the boots", ["operaghost", "mummy"]),
        ], kind="some", least=12, top=96)],
    },
    {
        "n": 37, "name": "The Rush Weavers", "setting": "rushweavers", "section": "B", "pace": 1.26,
        "idea": "The chromatic double notes, ten to twelve at a time",
        "take": [take(R, (18, 41), (10, 12), [
            ("Mats on the frames", ["wisp", "bat"]),
            ("The weavers are bones", ["skeleton", "skeleton", "crow"]),
            ("A loom that runs alone", ["jack", "wisp"]),
            ("Bundles of rush", ["mummy", "frog"]),
            ("The weavers' fire", ["operaghost", "wisp", "bat"]),
            ("Off the frames", ["bigmummy", "crow"]),
        ], kind="double", least=10, top=93)],
    },
    {
        "n": 38, "name": "The Salt Pans", "setting": "saltpans", "section": "C", "pace": 1.26,
        "idea": "Leaps and runs, ten to fourteen, double notes among them",
        "take": [take(R, [(43, 61), (117, 127)], (10, 14), [
            ("White pans under the moon", ["wisp", "frog"]),
            ("Salt on the wind", ["crow", "bat", "crow"]),
            ("The rakers", ["skeleton", "scarecrow"]),
            ("A heap that moves", ["bigmummy", "wisp"]),
            ("Brine and bones", ["mummy", "skeleton"]),
            ("To the sea wall", ["operaghost", "jack", "bat"]),
        ], kind="some", least=10, top=96)],
    },
    {
        "n": 39, "name": "The Moth Fen", "setting": "mothfen", "section": "D", "pace": 1.28,
        "idea": "The middle in three sharps, twelve to sixteen: whole bars nearly",
        "take": [take(R, (62, 91), (12, 16), [
            ("Moths round the wisps", ["wisp", "bat", "wisp"]),
            ("A trap with a lamp", ["jack", "crow"]),
            ("Wings like leaves", ["bat", "bat", "frog"]),
            ("The moth catcher", ["skeleton", "operaghost"]),
            ("Lamps in the sedge", ["wisp", "mummy"]),
            ("Toward the court", ["bigmummy", "crow", "bat"]),
        ], kind="some", least=12, top=96)],
    },
    # 40: the boss (BOSSES)
    {
        "n": 41, "name": "The Otter Holt", "setting": "otterholt", "section": "B", "pace": 1.28,
        "idea": "Double notes, twelve to sixteen at a time",
        "take": [take(R, [(92, 101), (128, 133)], (12, 16), [
            ("A holt in the bank", ["frog", "bat"]),
            ("Fish bones at the door", ["skeleton", "wisp", "skeleton"]),
            ("The otters are out", ["bluerat", "bluerat", "crow"]),
            ("Something else is in", ["bigmummy", "wisp"]),
            ("Down the slide", ["mummy", "frog", "bat"]),
            ("Into the river", ["operaghost", "jack"]),
        ], kind="double", least=12, top=96)],
    },
    {
        "n": 42, "name": "The Fen Orchard", "setting": "fenorchard", "section": "C", "pace": 1.3,
        "idea": "The left hand's runs, twelve to sixteen",
        "take": [take(L, [(42, 61), (109, 121)], (12, 16), [
            ("Apple trees in the water", ["wisp", "bat"]),
            ("Windfalls floating", ["hedgehog", "frog", "hedgehog"]),
            ("A scarecrow in the boughs", ["scarecrow", "wisp"]),
            ("The pickers' ladders", ["skeleton", "crow", "skeleton"]),
            ("Lights in the blossom", ["operaghost", "wisp"]),
            ("The old tree", ["bigmummy", "jack"]),
        ], kind="some", least=12)],
    },
    {
        "n": 43, "name": "Kingfisher Bank", "setting": "kingfisher", "section": "A", "pace": 1.18,
        "idea": "The opening's runs, fourteen to sixteen: a whole bar of them",
        "take": [take(R, [(1, 17), (113, 116)], (14, 16), [
            ("Holes in the bank", ["wisp", "frog"]),
            ("A flash of blue", ["crow", "bat"]),
            ("The bank gives way", ["mummy", "wisp"]),
            ("Bones in the clay", ["skeleton", "hedgehog"]),
            ("A blue light now", ["operaghost", "bat"]),
            ("Along the top", ["bigmummy", "wisp"]),
        ], least=14, top=96)],
    },
    {
        "n": 44, "name": "The Floating Island", "setting": "floatisle", "section": "B", "pace": 1.32,
        "idea": "The chromatic double notes, twelve to sixteen",
        "take": [take(R, (18, 41), (12, 16), [
            ("An island that drifts", ["wisp", "frog"]),
            ("Its trees sway", ["scarecrow", "bat", "crow"]),
            ("It bumps the bank", ["bigmummy", "wisp"]),
            ("Jump aboard", ["skeleton", "frog", "skeleton"]),
            ("It turns", ["operaghost", "jack"]),
            ("Jump off", ["mummy", "wisp", "bat"]),
        ], kind="double", least=12, top=96)],
    },
    {
        "n": 45, "name": "The Starlit Mere", "setting": "starlit", "section": "D", "pace": 1.32,
        "idea": "The middle in three sharps, fourteen to sixteen: the whole bar",
        # level 1: its fragments are four notes or fewer, the right hand's
        "recruit": {"phrasesOf": 1, "who": ["mage", "cannon"]},
        "take": [take(R, (62, 91), (14, 16), [
            ("Stars in the water", ["wisp", "bat"]),
            ("And stars over it", ["wisp", "crow", "wisp"]),
            ("A boat of bones", ["skeleton", "frog"]),
            ("The ferryman's ghost", ["operaghost", "bat"]),
            ("The mere is deep here", ["bigmummy", "mummy"]),
            ("The far shore glows", ["jack", "wisp", "crow"]),
        ], kind="some", least=14, top=96)],
    },
    # ---------------------------------------------------------------- map 4: the wisps' heart (46 to 50)
    {
        "n": 46, "name": "The Spiral Causeway", "setting": "causeway", "section": "B", "pace": 1.34,
        "idea": "The chromatic double notes, fourteen to twenty: the runs whole",
        "take": [take(R, (18, 41), (14, 20), [
            ("A causeway that winds in", ["wisp", "bat"]),
            ("Lights on every stone", ["wisp", "wisp", "crow"]),
            ("Round and round", ["skeleton", "frog"]),
            ("The middle comes no nearer", ["operaghost", "jack"]),
            ("Bones on the stones", ["skeleton", "bigmummy"]),
            ("The last turn", ["mummy", "wisp", "bat"]),
        ], kind="double", least=14, top=96)],
    },
    {
        "n": 47, "name": "The Ring of Lights", "setting": "ringlights", "section": "C", "pace": 1.34,
        "idea": "The left hand's runs and leaps, twelve to sixteen",
        "take": [take(L, [(30, 41), (42, 61), (109, 121)], (12, 16), [
            ("A ring of little lights", ["wisp", "wisp", "bat"]),
            ("They dance", ["wisp", "frog"]),
            ("They will not let you out", ["operaghost", "crow"]),
            ("Bigger ones come", ["bigmummy", "wisp"]),
            ("The ring closes", ["skeleton", "wisp", "skeleton"]),
            ("Break through", ["jack", "mummy"]),
        ], kind="some", least=12)],
    },
    {
        "n": 48, "name": "The Wisp Nursery", "setting": "nursery", "section": "B", "pace": 1.36,
        "idea": "Double notes, sixteen to twenty-four: two bars of the chromatic runs",
        "take": [take(R, [(18, 41), (92, 101)], (16, 24), [
            ("Cradles of moss", ["wisp", "wisp", "bat"]),
            ("Little lights asleep", ["wisp", "frog"]),
            ("They wake", ["wisp", "wisp", "crow"]),
            ("Their nurses", ["operaghost", "mummy"]),
            ("Their keepers", ["bigmummy", "skeleton"]),
            ("All of them at once", ["wisp", "jack", "wisp"]),
        ], kind="double", least=16, top=96)],
    },
    {
        "n": 49, "name": "The Last Island", "setting": "lastisland", "section": "B", "pace": 1.38,
        "idea": "Whole passages: the double-note runs, sixteen to thirty-two",
        "take": [take(R, [(18, 41), (74, 91), (92, 101)], (16, 32), [
            ("The last dry ground", ["wisp", "frog"]),
            ("Everything that was left", ["skeleton", "bat", "skeleton"]),
            ("Lights all round", ["wisp", "operaghost", "wisp"]),
            ("The great ones' guard", ["bigmummy", "crow"]),
            ("The shore of the heart", ["mummy", "jack", "bat"]),
            ("One more step", ["bigmummy", "wisp"]),
        ], kind="double", least=16, top=96)],
    },
    # 50: the boss (BOSSES)
]

# the bosses: each plays whole bars at a time (bars), in any order, a hand at a time, a whole passage giving its mana
# back, as the Music Box does. Each passage never crosses a rest, every note of the hand in it. Each stronger than the last
BOSSES = [
    {
        "n": 10, "name": "The Wisp Hollow", "setting": "wisphollow", "section": "X", "kind": "lantern", "title": "The Hollow Lantern",
        "idea": "A bar at a time, out of order: the right hand's runs, then the left's, turning every four or five",
        "passages": [(R, 2), (R, 5), (R, 6), (R, 17), (R, 114), (L, 110), (L, 118)],
        "bars": 1, "most": 16, "mana": 0.5, "r": {"kind": "single"}, "l": {"kind": "single"},
        "recruit": {"phrasesOf": 7, "who": ["swordsman", "archer"]},     # (the ferry's: five of its seven are short enough to sing)
    },
    {
        "n": 20, "name": "The Wax Mere", "setting": "waxmere", "section": "Y", "kind": "candle", "title": "The Fen Candle",
        "idea": "A bar at a time: the opening's runs and the first double notes, then the left hand's leaps",
        "passages": [(R, 16), (R, 17), (R, 18), (R, 22), (R, 113), (R, 114), (L, 30), (L, 31), (L, 32), (L, 110)],
        "bars": 1, "most": 32, "mana": 0.5, "r": {"kind": "some"}, "l": {"kind": "some"},
        "recruit": {"phrasesOf": 7, "who": ["archer", "knight"]},
    },
    {
        "n": 30, "name": "The Drowned Mill", "setting": "drownedmill", "section": "Z", "kind": "wheel", "title": "The Wisp Wheel",
        "idea": "A bar at a time: the chromatic double notes and the middle's runs, then the left hand's",
        "passages": [(R, 19), (R, 21), (R, 23), (R, 25), (R, 86), (R, 88), (L, 33), (L, 54), (L, 60), (L, 118)],
        "bars": 1, "most": 32, "mana": 0.5, "r": {"kind": "some"}, "l": {"kind": "some"},
        "recruit": {"phrasesOf": 2, "who": ["knight", "mage"]},
    },
    {
        "n": 40, "name": "The Lantern Court", "setting": "lanterncourt", "section": "V", "kind": "queen", "title": "The Lantern Queen",
        "idea": "A bar at a time: the middle's double notes in three sharps, then the left hand's",
        "passages": [(R, 74), (R, 76), (R, 78), (R, 80), (R, 84), (R, 90), (L, 58), (L, 61), (L, 121), (L, 123)],
        "bars": 1, "most": 32, "mana": 0.5, "r": {"kind": "some"}, "l": {"kind": "some"},
        "recruit": {"phrasesOf": 7, "who": ["mage", "cannon"]},
    },
    {
        "n": 50, "name": "The Heart of the Lights", "setting": "heartlights", "section": "W", "kind": "greatwisp", "title": "The Great Wisp",
        "idea": "Two bars at a time: the double-note runs whole, then the left hand's",
        "passages": [(R, 18), (R, 20), (R, 30), (R, 32), (R, 92), (R, 94), (L, 30), (L, 32), (L, 60)],
        "bars": 2, "most": 64, "mana": 0.5, "r": {"kind": "some"}, "l": {"kind": "some"},
        "recruit": {"phrasesOf": 5, "who": ["knight", "cannon"]},
    },
]
