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
]
