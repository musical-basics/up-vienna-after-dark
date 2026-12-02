#!/usr/bin/env python3
"""Generate web/data/furelise-levels.json directly from Lionel's MusicXML score.

Every phrase text across all 10 Forest levels and the Level 11 Maestro Boss
is extracted verbatim as a contiguous event slice from Staff 1 (RH) or
Staff 2 (LH) of fur-elise-beethoven.mxl — zero hand-typed or padded notes.
"""

from __future__ import annotations

import json
import sys
import xml.etree.ElementTree as ET
import zipfile
from collections import Counter
from pathlib import Path

DEFAULT_MXL = Path(
    "/Users/lionelyu/Documents/New Version/Ultimate Pianist Master Folder/"
    "piano-adventure/scores/to-sort-2026-12-02/fur-elise-beethoven.mxl"
)
REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_JSON = REPO_ROOT / "web" / "data" / "furelise-levels.json"

SEMI = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
DUR_MAP = {
    0.125: "t",
    0.25: "s",
    0.375: "s.",
    0.5: "e",
    0.75: "e.",
    1.0: "q",
    1.5: "q.",
    2.0: "h",
    3.0: "h.",
    4.0: "w",
}
HAND_RANGE = {"r": (55, 127), "l": (0, 67)}


def parse_mxl(mxl_path: Path) -> dict[int, list[dict]]:
    """Parse Staff 1 (RH) and Staff 2 (LH) onset events in chronological order."""
    with zipfile.ZipFile(mxl_path) as z:
        container = ET.fromstring(z.read("META-INF/container.xml"))
        rootfile = container.find(".//{*}rootfile").attrib["full-path"]
        root = ET.fromstring(z.read(rootfile))

    divs = 1
    staves: dict[int, list[dict]] = {1: [], 2: []}
    for meas in root.findall(".//part/measure"):
        m_num = int(meas.attrib["number"])
        attr = meas.find("attributes")
        if attr is not None and attr.find("divisions") is not None:
            divs = int(attr.findtext("divisions"))
        t = 0
        last_t = 0
        evs: dict[int, dict[int, list[tuple[int, str, float]]]] = {1: {}, 2: {}}
        for ch in meas:
            if ch.tag == "backup":
                t -= int(ch.findtext("duration"))
            elif ch.tag == "forward":
                t += int(ch.findtext("duration"))
            elif ch.tag == "note":
                is_chord = ch.find("chord") is not None
                dur = int(ch.findtext("duration") or 0)
                onset = last_t if is_chord else t
                if not is_chord:
                    last_t = t
                    t += dur
                if ch.find("rest") is not None or ch.find("grace") is not None:
                    continue
                ties = [el.attrib.get("type") for el in ch.findall("tie")]
                if "stop" in ties and "start" not in ties:
                    continue
                st = int(ch.findtext("staff") or 1)
                step = ch.findtext("pitch/step")
                alt = int(ch.findtext("pitch/alter") or 0)
                octv = int(ch.findtext("pitch/octave"))
                acc = {0: "", 1: "#", -1: "b"}.get(alt)
                if acc is None:
                    raise ValueError(f"Unsupported alter={alt} in m.{m_num}")
                midi = (octv + 1) * 12 + SEMI[step] + alt
                evs[st].setdefault(onset, []).append(
                    (midi, f"{step}{acc}{octv}", dur / divs)
                )
        for st in (1, 2):
            for onset in sorted(evs[st]):
                notes = sorted(evs[st][onset], key=lambda item: item[0])
                beats = round(notes[0][2], 6)
                dur_tok = DUR_MAP.get(beats)
                if dur_tok is None:
                    staves[st].append(
                        {
                            "idx": len(staves[st]),
                            "m": m_num,
                            "midis": [n[0] for n in notes],
                            "beats": beats,
                            "tok": None,
                        }
                    )
                else:
                    tok = "+".join(n[1] for n in notes) + dur_tok
                    staves[st].append(
                        {
                            "idx": len(staves[st]),
                            "m": m_num,
                            "midis": [n[0] for n in notes],
                            "beats": beats,
                            "tok": tok,
                        }
                    )
    return staves


def slice_phrase(staves: dict[int, list[dict]], hand: str, start: int, count: int, name: str) -> dict:
    """Extract a validated contiguous onset slice from Staff 1 (r) or Staff 2 (l)."""
    staff = 1 if hand == "r" else 2
    chunk = staves[staff][start : start + count]
    if len(chunk) != count or count <= 0:
        raise ValueError(f"{name}: slice {staff}[{start}:{start+count}] out of bounds")
    if any(ev["tok"] is None for ev in chunk):
        raise ValueError(f"{name}: slice includes unsupported tuplet in m.{chunk[0]['m']}-{chunk[-1]['m']}")
    total_beats = round(sum(ev["beats"] for ev in chunk), 6)
    if abs(total_beats * 2 - round(total_beats * 2)) > 1e-6:
        raise ValueError(f"{name}: total beats {total_beats} is not an integer multiple of 0.5")
    lo, hi = HAND_RANGE[hand]
    all_midis = [m for ev in chunk for m in ev["midis"]]
    if min(all_midis) < lo or max(all_midis) > hi:
        raise ValueError(
            f"{name}: pitch range {min(all_midis)}..{max(all_midis)} outside {hand} range {lo}..{hi}"
        )
    return {
        "hand": hand,
        "name": name,
        "key": 0,
        "text": " ".join(ev["tok"] for ev in chunk),
        "_first": tuple(chunk[0]["midis"]),
        "_midis": tuple(all_midis),
        "_measures": (chunk[0]["m"], chunk[-1]["m"]),
    }


def make_single_hand_waves(
    wave_defs: list[tuple[str, str, list[tuple[str, int, int | None, str]]]]
) -> list[dict]:
    """Build wave JSON objects from (wave_name, hand, [(kind, at, up, pid), ...])."""
    waves = []
    for w_name, hand, entries in wave_defs:
        foes = []
        for kind, at, up, pid in entries:
            foe: dict = {"kind": kind, "at": at, "notes": [pid]}
            if up is not None:
                foe["up"] = up
            foes.append(foe)
        waves.append({"name": w_name, "hand": hand, "foes": foes})
    return waves


def build_campaign(staves: dict[int, list[dict]]) -> dict:
    """Build all 11 Fur Elise forest levels with validated verbatim MusicXML phrases."""
    specs = [
        # Level 1: Main Theme RH (m.0-12) — 6 phrases x 3 creatures each = 18 foes
        {
            "n": 1,
            "name": "Emerald Meadow",
            "setting": "meadow",
            "hand": "r",
            "idea": "Fur Elise Main Theme, right hand only (m.0-12)",
            "letters": True,
            "pace": 0.9,
            "phrases": {
                "a-open": ("r", 0, 8, "Motif I (m.0-1)"),
                "a-am":   ("r", 8, 8, "Am Arpeggio (m.2-3)"),
                "a-e7":   ("r", 12, 6, "E7 Climb (m.3-4)"),
                "a-ans":  ("r", 47, 4, "C Reply (m.12)"),
                "a-desc": ("r", 43, 4, "D Descent (m.11)"),
                "a-lead": ("r", 40, 4, "High Turn (m.10-11)"),
            },
            "waves": [
                ("The First Notes", "r", [
                    ("mouse", 460, None, "a-open"),
                    ("mouse", 690, None, "a-am"),
                    ("hedgehog", 910, None, "a-e7"),
                    ("mouse", 1120, None, "a-ans"),
                    ("mouse", 1320, None, "a-desc"),
                    ("hedgehog", 1510, None, "a-lead"),
                ]),
                ("Echoes in the Grass", "r", [
                    ("mouse", 440, None, "a-open"),
                    ("hedgehog", 680, None, "a-am"),
                    ("mouse", 900, None, "a-e7"),
                    ("hedgehog", 1110, None, "a-ans"),
                    ("mouse", 1310, 1, "a-desc"),
                    ("mouse", 1500, None, "a-lead"),
                ]),
                ("Sunlight Clearing", "r", [
                    ("hedgehog", 450, None, "a-open"),
                    ("mouse", 680, None, "a-am"),
                    ("hedgehog", 910, None, "a-e7"),
                    ("mouse", 1120, None, "a-ans"),
                    ("hedgehog", 1320, None, "a-desc"),
                    ("mouse", 1520, 1, "a-lead"),
                ]),
            ],
        },
        # Level 2: Main Theme LH (m.2-12) — 6 phrases x 3 creatures each = 18 foes
        {
            "n": 2,
            "name": "Whispering Birch Grove",
            "setting": "birchgrove",
            "hand": "l",
            "idea": "Fur Elise Main Theme, left hand broken-chord arpeggios (m.2-12)",
            "letters": True,
            "pace": 0.92,
            "phrases": {
                "lh-am": ("l", 0, 6, "Am-E7 Waltz (m.2-3)"),
                "lh-e7": ("l", 3, 6, "E7-Am Waltz (m.3-4)"),
                "lh-c":  ("l", 21, 6, "C-G Waltz (m.10-11)"),
                "lh-g":  ("l", 24, 6, "G-Am Waltz (m.11-12)"),
                "lh-e3": ("l", 1, 4, "E3 Crossover (m.2-3)"),
                "lh-g3": ("l", 22, 4, "G3 Crossover (m.10-11)"),
            },
            "waves": [
                ("Birch Shadows", "l", [
                    ("mouse", 450, None, "lh-am"),
                    ("hedgehog", 690, None, "lh-e7"),
                    ("mouse", 920, None, "lh-c"),
                    ("hedgehog", 1140, None, "lh-g"),
                    ("mouse", 1340, None, "lh-e3"),
                    ("mouse", 1530, None, "lh-g3"),
                ]),
                ("Waltz of Roots", "l", [
                    ("hedgehog", 450, None, "lh-am"),
                    ("cabbage", 700, None, "lh-e7"),
                    ("bat", 910, None, "lh-c"),
                    ("hedgehog", 1130, None, "lh-g"),
                    ("frog", 1340, None, "lh-e3"),
                    ("mouse", 1530, 1, "lh-g3"),
                ]),
                ("Deep Canopy", "l", [
                    ("cabbage", 460, None, "lh-am"),
                    ("hedgehog", 710, None, "lh-e7"),
                    ("frog", 940, None, "lh-c"),
                    ("bat", 1150, None, "lh-g"),
                    ("hedgehog", 1360, None, "lh-e3"),
                    ("frog", 1550, None, "lh-g3"),
                ]),
            ],
        },
        # Level 3: Main Theme Both Hands alternating r->l->r->l — 10 phrases, 2-3x each = 24 foes
        {
            "n": 3,
            "name": "The Mossy Bridge",
            "setting": "mossbridge",
            "hand": "r",
            "idea": "Fur Elise Main Theme, alternating right hand and left hand waves (m.0-13)",
            "letters": False,
            "pace": 0.96,
            "phrases": {
                "r-open": ("r", 0, 8, "Motif I (m.0-1)"),
                "r-am":   ("r", 8, 8, "Am Climb (m.2-3)"),
                "r-e":    ("r", 12, 6, "E7 Climb (m.3-4)"),
                "r-c":    ("r", 47, 7, "Answer Line (m.12-13)"),
                "r-d":    ("r", 43, 4, "D Descent (m.11)"),
                "l-am":   ("l", 0, 6, "Am-E7 Bass (m.2-3)"),
                "l-e":    ("l", 3, 6, "E7-Am Bass (m.3-4)"),
                "l-c":    ("l", 21, 6, "C-G Bass (m.10-11)"),
                "l-g":    ("l", 24, 6, "G-Am Bass (m.11-12)"),
                "l-lead": ("l", 2, 4, "Upper Bass (m.2-3)"),
            },
            "waves": [
                ("Right Hand Across the Brook", "r", [
                    ("mouse", 450, None, "r-open"),
                    ("frog", 680, None, "r-am"),
                    ("bat", 890, None, "r-e"),
                    ("hedgehog", 1110, None, "r-c"),
                    ("mouse", 1320, None, "r-d"),
                    ("crow", 1520, None, "r-open"),
                ]),
                ("Left Hand Under the Arch", "l", [
                    ("frog", 460, None, "l-am"),
                    ("cabbage", 690, None, "l-e"),
                    ("bat", 910, None, "l-c"),
                    ("scarecrow", 1130, None, "l-g"),
                    ("hedgehog", 1340, None, "l-lead"),
                    ("frog", 1540, None, "l-am"),
                ]),
                ("Right Hand Returns", "r", [
                    ("frog", 460, None, "r-am"),
                    ("crow", 690, None, "r-e"),
                    ("soldier", 910, None, "r-c"),
                    ("scarecrow", 1130, None, "r-d"),
                    ("hedgehog", 1340, 1, "r-open"),
                    ("crow", 1540, None, "r-am"),
                ]),
                ("Left Hand Cadence", "l", [
                    ("cabbage", 460, None, "l-e"),
                    ("scarecrow", 690, None, "l-c"),
                    ("soldier", 920, None, "l-g"),
                    ("bat", 1140, None, "l-lead"),
                    ("hedgehog", 1350, None, "l-c"),
                    ("crow", 1550, None, "l-g"),
                ]),
            ],
        },
        # Level 4: F Major B-Section RH + 4/8-note fast-run chunks (m.25-33) — 6 phrases x 3x = 18 foes
        {
            "n": 4,
            "name": "Wildflower Glade",
            "setting": "wildflower",
            "hand": "r",
            "idea": "F Major B-section right hand melody + 4-note and 8-note C-major run chunks (m.25-33)",
            "letters": False,
            "pace": 1.0,
            "phrases": {
                "b-song": ("r", 101, 4, "F Song (m.25-26)"),
                "b-leap": ("r", 104, 4, "Bb Leap (m.26)"),
                "b-fall": ("r", 108, 6, "Scale Fall (m.27)"),
                "b-turn": ("r", 114, 6, "Turnback (m.28)"),
                "b-run4": ("r", 132, 4, "4-Note Run (m.32)"),
                "b-run8": ("r", 144, 8, "8-Note Cascade (m.33)"),
            },
            "waves": [
                ("F Major Meadow", "r", [
                    ("cabbage", 450, None, "b-song"),
                    ("frog", 690, None, "b-leap"),
                    ("hedgehog", 920, None, "b-fall"),
                    ("bat", 1140, None, "b-turn"),
                    ("cup", 1350, None, "b-run4"),
                    ("crow", 1540, None, "b-run8"),
                ]),
                ("Cascading Petals", "r", [
                    ("frog", 450, None, "b-song"),
                    ("horse", 700, None, "b-leap"),
                    ("crow", 930, None, "b-fall"),
                    ("scarecrow", 1150, None, "b-turn"),
                    ("cup", 1360, 1, "b-run4"),
                    ("hedge", 1560, None, "b-run8"),
                ]),
                ("Sunlit Breeze", "r", [
                    ("scarecrow", 460, None, "b-song"),
                    ("cup", 700, None, "b-leap"),
                    ("horse", 940, None, "b-fall"),
                    ("frog", 1160, None, "b-turn"),
                    ("bat", 1360, None, "b-run4"),
                    ("crow", 1560, 1, "b-run8"),
                ]),
            ],
        },
        # Level 5: F Major B-Section LH Alberti + 4/8-note chunks (m.25-31) — 6 phrases x 3x = 18 foes
        {
            "n": 5,
            "name": "The Hollow Oak",
            "setting": "hollowoak",
            "hand": "l",
            "idea": "F Major B-section left hand Alberti patterns + 4-note and 8-note chunks (m.25-31)",
            "letters": False,
            "pace": 1.02,
            "phrases": {
                "blh-f":  ("l", 63, 6, "F Alberti (m.25)"),
                "blh-bb": ("l", 70, 4, "Bb Ripple (m.26)"),
                "blh-e":  ("l", 93, 4, "Am Pivot (m.30)"),
                "blh-g":  ("l", 99, 4, "C7 Bounce (m.31)"),
                "blh-c":  ("l", 83, 4, "C4 Pulse (m.28)"),
                "blh-a8": ("l", 64, 8, "8-Note Roll (m.25-26)"),
            },
            "waves": [
                ("Oak Hollow Patterns", "l", [
                    ("cabbage", 460, None, "blh-f"),
                    ("jack", 700, None, "blh-bb"),
                    ("frog", 930, None, "blh-e"),
                    ("soldier", 1150, None, "blh-g"),
                    ("horse", 1360, None, "blh-c"),
                    ("mummy", 1560, None, "blh-a8"),
                ]),
                ("Deep Root Cadence", "l", [
                    ("frog", 450, None, "blh-f"),
                    ("crow", 690, None, "blh-bb"),
                    ("skeleton", 920, None, "blh-e"),
                    ("jack", 1150, 1, "blh-g"),
                    ("cabbage", 1350, None, "blh-c"),
                    ("hedge", 1560, None, "blh-a8"),
                ]),
                ("Ancient Trunk", "l", [
                    ("mummy", 460, None, "blh-f"),
                    ("horse", 710, None, "blh-bb"),
                    ("crow", 940, None, "blh-e"),
                    ("skeleton", 1160, None, "blh-g"),
                    ("soldier", 1360, None, "blh-c"),
                    ("mummy", 1570, None, "blh-a8"),
                ]),
            ],
        },
        # Level 6: Stormy C-Section & Repeated A2 Bass, l->r->l->r (m.61-79) — 9 phrases x 2-3x = 20 foes
        {
            "n": 6,
            "name": "Dark Pine Ravine",
            "setting": "pineravine",
            "hand": "l",
            "idea": "Stormy A Minor C-section: pulsing A2 pedal + dramatic right hand chords (m.61-79)",
            "letters": False,
            "pace": 1.05,
            "phrases": {
                "clh-a4": ("l", 171, 6, "A Pedal (m.61)"),
                "clh-eg": ("l", 217, 6, "E7 Turn (m.68-69)"),
                "clh-bb": ("l", 243, 6, "Bb Pedal (m.73)"),
                "clh-b":  ("l", 261, 6, "B Pedal (m.76)"),
                "clh-c":  ("l", 267, 4, "C Cadence (m.77-79)"),
                "crh-1":  ("r", 294, 3, "Storm Rise (m.61-63)"),
                "crh-2":  ("r", 297, 4, "G#7 Clash (m.63-64)"),
                "crh-3":  ("r", 318, 3, "Neapolitan (m.74)"),
                "crh-4":  ("r", 323, 4, "Am Resolve (m.76-78)"),
            },
            "waves": [
                ("Pulsing A Pedal (Left Hand)", "l", [
                    ("soldier", 450, None, "clh-a4"),
                    ("skeleton", 690, None, "clh-eg"),
                    ("horse", 930, None, "clh-bb"),
                    ("jack", 1160, None, "clh-b"),
                    ("mummy", 1380, None, "clh-c"),
                ]),
                ("Storm Chords (Right Hand)", "r", [
                    ("mummy", 460, None, "crh-1"),
                    ("horse", 700, None, "crh-2"),
                    ("crow", 940, None, "crh-3"),
                    ("skeleton", 1160, None, "crh-4"),
                    ("operaghost", 1380, None, "crh-1"),
                ]),
                ("Bass Drumroll (Left Hand)", "l", [
                    ("hedge", 460, None, "clh-a4"),
                    ("skeleton", 710, None, "clh-eg"),
                    ("bigmummy", 950, None, "clh-bb"),
                    ("operaghost", 1180, 2, "clh-b"),
                    ("horse", 1400, None, "clh-c"),
                ]),
                ("Ravine Echoes (Right Hand)", "r", [
                    ("crow", 460, None, "crh-2"),
                    ("bigmummy", 710, None, "crh-3"),
                    ("hedge", 960, None, "crh-4"),
                    ("soldier", 1190, None, "crh-1"),
                    ("horse", 1410, 1, "crh-3"),
                ]),
            ],
        },
        # Level 7: Stormy C-Section & Repeated Bass Octave Chords, r->l->r->l — 9 phrases x 2-3x = 20 foes
        {
            "n": 7,
            "name": "Firefly Brook",
            "setting": "fireflybrook",
            "hand": "r",
            "idea": "Stormy A Minor C-section: full treble chords & repeated bass octaves (m.62-80)",
            "letters": False,
            "pace": 1.08,
            "phrases": {
                "c7r-1": ("r", 295, 4, "Dim Burst (m.62-63)"),
                "c7r-2": ("r", 299, 4, "Storm Peak (m.64-66)"),
                "c7r-3": ("r", 301, 4, "Chord Fall (m.65-66)"),
                "c7r-4": ("r", 309, 3, "Dark Turn (m.68-70)"),
                "c7l-1": ("l", 201, 6, "D-A Pulse (m.66)"),
                "c7l-2": ("l", 217, 6, "E-A Turn (m.68-69)"),
                "c7l-3": ("l", 243, 6, "Bb Pulse (m.73)"),
                "c7l-4": ("l", 261, 6, "B Pulse (m.76)"),
                "c7l-5": ("l", 269, 4, "Am Sweep Bass (m.79-80)"),
            },
            "waves": [
                ("Dramatic Treble (Right Hand)", "r", [
                    ("frog", 450, None, "c7r-1"),
                    ("operaghost", 690, None, "c7r-2"),
                    ("horse", 930, None, "c7r-3"),
                    ("hedge", 1170, None, "c7r-4"),
                    ("crow", 1390, 1, "c7r-1"),
                ]),
                ("Brook Pedal (Left Hand)", "l", [
                    ("frog", 460, None, "c7l-1"),
                    ("skeleton", 700, None, "c7l-2"),
                    ("mummy", 940, None, "c7l-3"),
                    ("operaghost", 1180, None, "c7l-4"),
                    ("horse", 1400, None, "c7l-5"),
                ]),
                ("Final Flare (Right Hand)", "r", [
                    ("bigmummy", 460, None, "c7r-2"),
                    ("operaghost", 710, None, "c7r-3"),
                    ("horse", 950, None, "c7r-4"),
                    ("hedge", 1190, 2, "c7r-1"),
                    ("crow", 1410, None, "c7r-3"),
                ]),
                ("Shadow Bass (Left Hand)", "l", [
                    ("skeleton", 460, None, "c7l-1"),
                    ("bigmummy", 710, None, "c7l-2"),
                    ("hedge", 960, None, "c7l-3"),
                    ("operaghost", 1200, None, "c7l-4"),
                    ("crow", 1420, 1, "c7l-5"),
                ]),
            ],
        },
        # Level 8: Fast Runs B-section 4/8-note chunks, r->l->r->l (m.25-33) — 9 phrases x 2-3x = 22 foes
        {
            "n": 8,
            "name": "Crumbling Ruins",
            "setting": "ruinglade",
            "hand": "r",
            "idea": "Fast runs (m.25-33) in 4-note and 8-note contiguous chunks, both hands",
            "letters": False,
            "pace": 1.1,
            "phrases": {
                "fr-r1": ("r", 130, 4, "Leap 4 (m.32)"),
                "fr-r2": ("r", 134, 4, "Climb 4 (m.32)"),
                "fr-r3": ("r", 140, 4, "Turn 4 (m.32-33)"),
                "fr-r4": ("r", 142, 8, "Cascade 8 (m.33)"),
                "fr-r5": ("r", 144, 8, "Top Drop 8 (m.33)"),
                "fr-l1": ("l", 63, 4, "F Drive 4 (m.25)"),
                "fr-l2": ("l", 70, 4, "Bb Drive 4 (m.26)"),
                "fr-l3": ("l", 93, 8, "Dm Roll 8 (m.30-31)"),
                "fr-l4": ("l", 99, 4, "C7 Turn 4 (m.31)"),
            },
            "waves": [
                ("Broken Octaves (Right Hand)", "r", [
                    ("soldier", 450, None, "fr-r1"),
                    ("horse", 690, None, "fr-r2"),
                    ("crow", 920, None, "fr-r3"),
                    ("operaghost", 1150, None, "fr-r4"),
                    ("skeleton", 1370, 1, "fr-r5"),
                    ("horse", 1580, None, "fr-r1"),
                ]),
                ("Driving Bass (Left Hand)", "l", [
                    ("bigmummy", 460, None, "fr-l1"),
                    ("horse", 700, None, "fr-l2"),
                    ("hedge", 940, None, "fr-l3"),
                    ("jack", 1180, None, "fr-l4"),
                    ("skeleton", 1400, None, "fr-l1"),
                ]),
                ("Double Cascade (Right Hand)", "r", [
                    ("operaghost", 460, None, "fr-r2"),
                    ("bigmummy", 710, None, "fr-r3"),
                    ("hedge", 950, None, "fr-r4"),
                    ("crow", 1180, 2, "fr-r5"),
                    ("soldier", 1400, None, "fr-r2"),
                    ("skeleton", 1610, None, "fr-r3"),
                ]),
                ("Alberti Sprint (Left Hand)", "l", [
                    ("horse", 460, None, "fr-l2"),
                    ("hedge", 710, None, "fr-l3"),
                    ("bigmummy", 950, None, "fr-l4"),
                    ("crow", 1180, None, "fr-l2"),
                    ("operaghost", 1410, 1, "fr-l3"),
                ]),
            ],
        },
        # Level 9: Chromatic & Repeated Bass Chunks, l->r->l->r (m.32-36 & m.61-79) — 10 phrases x 2-3x = 22 foes
        {
            "n": 9,
            "name": "Moonlight Clearing",
            "setting": "moonravine",
            "hand": "l",
            "idea": "Fast repeated-bass 8-note patterns & 32nd-note chromatic runs (m.32-36 & m.61-79)",
            "letters": False,
            "pace": 1.14,
            "phrases": {
                "mr-l1": ("l", 171, 8, "A2 Roll 8 (m.61-62)"),
                "mr-l2": ("l", 217, 8, "E7 Turn 8 (m.68-69)"),
                "mr-l3": ("l", 243, 8, "Bb Roll 8 (m.73-74)"),
                "mr-l4": ("l", 261, 4, "B Pulse 4 (m.76)"),
                "mr-l5": ("l", 267, 4, "C Cadence (m.77-79)"),
                "mr-r1": ("r", 132, 8, "G-Climb 8 (m.32)"),
                "mr-r2": ("r", 136, 4, "B-C Run 4 (m.32)"),
                "mr-r3": ("r", 146, 8, "A5 Cascade 8 (m.33)"),
                "mr-r4": ("r", 145, 4, "Top 4 (m.33)"),
                "mr-r5": ("r", 181, 8, "D#5 Pedal 8 (m.36)"),
            },
            "waves": [
                ("Moonlit Pedal (Left Hand)", "l", [
                    ("skeleton", 450, None, "mr-l1"),
                    ("horse", 700, None, "mr-l2"),
                    ("operaghost", 940, None, "mr-l3"),
                    ("bigmummy", 1180, None, "mr-l4"),
                    ("hedge", 1410, None, "mr-l5"),
                ]),
                ("32nd-Note Flight (Right Hand)", "r", [
                    ("crow", 450, None, "mr-r1"),
                    ("operaghost", 690, None, "mr-r2"),
                    ("horse", 930, None, "mr-r3"),
                    ("hedge", 1170, None, "mr-r4"),
                    ("bigmummy", 1400, None, "mr-r5"),
                    ("crow", 1620, 1, "mr-r1"),
                ]),
                ("Twin Moon Surge (Left Hand)", "l", [
                    ("hedge", 460, None, "mr-l1"),
                    ("operaghost", 710, None, "mr-l2"),
                    ("bigmummy", 950, None, "mr-l3"),
                    ("horse", 1190, 2, "mr-l4"),
                    ("skeleton", 1420, None, "mr-l5"),
                ]),
                ("Silver Turnaround (Right Hand)", "r", [
                    ("operaghost", 460, None, "mr-r2"),
                    ("horse", 700, None, "mr-r3"),
                    ("crow", 940, None, "mr-r4"),
                    ("hedge", 1180, None, "mr-r5"),
                    ("bigmummy", 1410, None, "mr-r3"),
                    ("horse", 1630, None, "mr-r4"),
                ]),
            ],
        },
        # Level 10: Full Fast-Run Gauntlet, r->l->r->l (m.26-36 & m.66-74) — 9 phrases x 2-3x = 22 foes
        {
            "n": 10,
            "name": "The Thornwood Edge",
            "setting": "thornwood",
            "hand": "r",
            "idea": "Full fast-run gauntlet: B-section & C-section 8-note chunks across both hands (m.26-74)",
            "letters": False,
            "pace": 1.18,
            "phrases": {
                "tw-r1": ("r", 130, 8, "Alberti Rush 8 (m.32)"),
                "tw-r2": ("r", 142, 8, "High C6 Rush 8 (m.33)"),
                "tw-r3": ("r", 148, 8, "Scale Drop 8 (m.33-34)"),
                "tw-r4": ("r", 147, 8, "G5 Turn 8 (m.33-34)"),
                "tw-r5": ("r", 106, 8, "Bb5 Cascade 8 (m.26-27)"),
                "tw-l1": ("l", 201, 8, "D-Dim Roll 8 (m.66-67)"),
                "tw-l2": ("l", 243, 8, "Bb Roll 8 (m.73-74)"),
                "tw-l3": ("l", 75, 4, "F-E Bounce 4 (m.27)"),
                "tw-l4": ("l", 116, 4, "Cadence Chords 4 (m.35-36)"),
            },
            "waves": [
                ("Brambles of Speed (Right Hand)", "r", [
                    ("horse", 450, None, "tw-r1"),
                    ("operaghost", 690, None, "tw-r2"),
                    ("crow", 930, None, "tw-r3"),
                    ("hedge", 1170, None, "tw-r4"),
                    ("skeleton", 1400, 2, "tw-r5"),
                    ("horse", 1620, None, "tw-r1"),
                ]),
                ("Thorns Below (Left Hand)", "l", [
                    ("bigmummy", 460, None, "tw-l1"),
                    ("hedge", 710, None, "tw-l2"),
                    ("horse", 950, None, "tw-l3"),
                    ("operaghost", 1190, None, "tw-l4"),
                    ("bigmummy", 1420, None, "tw-l1"),
                ]),
                ("Gate to the Glade (Right Hand)", "r", [
                    ("operaghost", 460, None, "tw-r2"),
                    ("bigmummy", 710, None, "tw-r3"),
                    ("hedge", 960, None, "tw-r4"),
                    ("horse", 1200, 1, "tw-r5"),
                    ("crow", 1420, None, "tw-r2"),
                    ("operaghost", 1640, None, "tw-r3"),
                ]),
                ("Root Storm (Left Hand)", "l", [
                    ("hedge", 460, None, "tw-l2"),
                    ("operaghost", 710, None, "tw-l3"),
                    ("bigmummy", 960, None, "tw-l4"),
                    ("horse", 1200, None, "tw-l2"),
                    ("skeleton", 1420, 1, "tw-l3"),
                ]),
            ],
        },
    ]

    levels = []
    for sp in specs:
        built_phrases: dict[str, dict] = {}
        for pid, (hand, start, count, pname) in sp["phrases"].items():
            built_phrases[pid] = slice_phrase(staves, hand, start, count, pname)

        # Verify distinct phrases within this level never duplicate the same MIDI sequence
        seen_midis = {}
        for pid, ph in built_phrases.items():
            key = (ph["hand"], ph["_midis"])
            if key in seen_midis:
                raise ValueError(f"L{sp['n']}: duplicate note sequence between {seen_midis[key]} and {pid}")
            seen_midis[key] = pid

        waves = make_single_hand_waves(sp["waves"])

        # Verify wave hand matching & Rule 3 pairwise disjointness of `firsts`
        phrase_counts = Counter()
        for wi, w in enumerate(waves):
            wave_firsts: dict[int, str] = {}
            for foe in w["foes"]:
                pid = foe["notes"][0]
                ph = built_phrases[pid]
                if ph["hand"] != w["hand"]:
                    raise ValueError(f"L{sp['n']} wave {wi}: phrase {pid} hand {ph['hand']} != {w['hand']}")
                phrase_counts[pid] += 1
                for midi in ph["_first"]:
                    if midi in wave_firsts and wave_firsts[midi] != pid:
                        raise ValueError(
                            f"L{sp['n']} wave {wi} ('{w['name']}'): "
                            f"{pid} and {wave_firsts[midi]} collide on first note MIDI {midi}"
                        )
                    wave_firsts[midi] = pid

        # Verify every distinct phrase appears 2-3+ times across the level's creatures
        for pid in built_phrases:
            c = phrase_counts[pid]
            if c < 2:
                raise ValueError(f"L{sp['n']} phrase {pid} only appeared {c} time(s); expected >= 2")

        clean_phrases = {
            pid: {k: v for k, v in ph.items() if not k.startswith("_")}
            for pid, ph in built_phrases.items()
        }
        levels.append(
            {
                "n": sp["n"],
                "name": sp["name"],
                "setting": sp["setting"],
                "hand": sp["hand"],
                "idea": sp["idea"],
                "letters": sp["letters"],
                "pace": sp["pace"],
                "phrases": clean_phrases,
                "waves": waves,
                "_counts": dict(phrase_counts),
            }
        )

    # Stage 11: Boss Fight — 6 RH and 6 LH genuine contiguous 4-measure blocks
    boss_specs = {
        "m-rh-1": ("r", 0, 16, "Theme Opening (m.0-3)"),
        "m-rh-2": ("r", 20, 15, "Theme Cadence (m.5-8)"),
        "m-rh-3": ("r", 39, 15, "Theme Echo (m.10-13)"),
        "m-rh-4": ("r", 114, 16, "F Major Cantabile (m.28-31)"),
        "m-rh-5": ("r", 294, 7, "Stormy C-Section I (m.61-64)"),
        "m-rh-6": ("r", 301, 9, "Stormy C-Section II (m.65-68)"),
        "m-lh-1": ("l", 15, 12, "Main Waltz Bass I (m.8-11)"),
        "m-lh-2": ("l", 18, 12, "Main Waltz Bass II (m.9-12)"),
        "m-lh-3": ("l", 57, 24, "F Major Alberti I (m.24-27)"),
        "m-lh-4": ("l", 81, 24, "F Major Alberti II (m.28-31)"),
        "m-lh-5": ("l", 105, 14, "B-Section Drive Bass (m.32-35)"),
        "m-lh-6": ("l", 255, 14, "C-Section Finale Bass (m.75-78)"),
    }
    boss_phrases = {}
    for pid, (hand, start, count, pname) in boss_specs.items():
        ph = slice_phrase(staves, hand, start, count, pname)
        m0, m1 = ph["_measures"]
        if m1 - m0 != 3:
            raise ValueError(f"Boss {pid}: m.{m0}-{m1} does not span 4 measures!")
        if len(ph["_midis"]) < 10:
            raise ValueError(f"Boss {pid}: only {len(ph['_midis'])} notes (<10)")
        boss_phrases[pid] = {k: v for k, v in ph.items() if not k.startswith("_")}

    levels.append(
        {
            "n": 11,
            "name": "The Maestro's Glade",
            "setting": "maestroglade",
            "hand": "r",
            "idea": "Boss Fight: Shuffled 4-measure Fur Elise passages, switching hands every 4 passages",
            "letters": False,
            "pace": 1.15,
            "boss": True,
            "recruit": {"phrasesOf": 10, "who": ["swordsman", "archer"]},
            "phrases": boss_phrases,
            "bossDeck": [
                {"id": pid, "hand": boss_phrases[pid]["hand"]} for pid in boss_specs
            ],
            "waves": [
                {
                    "name": "The Maestro's Shadow",
                    "hand": "r",
                    "foes": [{"kind": "maestro", "at": 920, "notes": ["m-rh-1"]}],
                }
            ],
        }
    )

    # Print summary audit before stripping _counts
    for L in levels:
        counts = L.pop("_counts", None)
        if counts:
            total = sum(counts.values())
            print(f"L{L['n']:>2} ({L['setting']:<12}): {len(L['phrases'])} phrases, {total} foes, min/max rep = {min(counts.values())}..{max(counts.values())} -> {counts}")
        else:
            print(f"L{L['n']:>2} ({L['setting']:<12}): BOSS {len(L['bossDeck'])} 4-measure passages")

    return {
        "v": 1,
        "campaign": "furelise",
        "title": "Für Elise: The Enchanted Forest",
        "about": "10 Woodland Levels + Maestro Boss Clearing, extracted verbatim from fur-elise-beethoven.mxl.",
        "levels": levels,
    }


def main() -> int:
    mxl_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_MXL
    staves = parse_mxl(mxl_path)
    out = build_campaign(staves)
    text = json.dumps(out, indent=2, ensure_ascii=False) + "\n"
    if "\u2014" in text:
        raise ValueError("Disallowed em dash detected in output!")
    OUT_JSON.write_text(text, encoding="utf8")
    print(f"Wrote {OUT_JSON} cleanly from {mxl_path.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
